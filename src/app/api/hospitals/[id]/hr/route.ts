import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
const ROLES = ['OWNER','ADMIN','BRANCH_MANAGER'] as const;
const db = () => prisma as any;
const setup = (e:any)=>['P2021','P2022'].includes(e?.code) || /does not exist|Unknown model|Cannot read/i.test(String(e?.message||''));
const needSetup=()=>NextResponse.json({setupRequired:true,error:'HR tables not set up. Run: node merge-hospital-hr-schema.mjs && npx prisma generate && npx prisma db push'},{status:503});
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params; const access=await requireHospitalAccess(id,{roles:[...ROLES]}); if(access.error)return access.error;
 try{
  const month=new URL(req.url).searchParams.get('month')||new Date().toISOString().slice(0,7);
  const [members,profiles,attendance,roster,leaves,payroll]=await Promise.all([
   prisma.hospitalMember.findMany({where:{hospitalId:id,status:{not:'REMOVED'}},orderBy:{createdAt:'asc'},select:{id:true,role:true,status:true,branchIds:true,user:{select:{id:true,name:true,email:true,phone:true}}}}),
   db().hospitalStaffProfile.findMany({where:{hospitalId:id}}),
   db().hospitalAttendance.findMany({where:{hospitalId:id,date:{startsWith:month}},orderBy:{date:'desc'},take:500}),
   db().hospitalRosterShift.findMany({where:{hospitalId:id,date:{startsWith:month}},orderBy:{date:'asc'},take:500}),
   db().hospitalLeaveRequest.findMany({where:{hospitalId:id},orderBy:{createdAt:'desc'},take:200}),
   db().hospitalPayrollRecord.findMany({where:{hospitalId:id,month},orderBy:{createdAt:'desc'},take:300}),
  ]);
  return NextResponse.json({members,profiles,attendance,roster,leaves,payroll,month});
 }catch(e:any){ if(setup(e))return needSetup(); console.error('[HOSPITAL_HR]',e); return errorResponse(ErrorCodes.INTERNAL_ERROR,'Could not load HR',500); }
}
const bodySchema=z.object({kind:z.enum(['profile','attendance','roster','leave','payroll','leave-status','payroll-status']),memberId:z.string().optional(),id:z.string().optional(),designation:z.string().max(100).optional(),salary:z.number().min(0).max(10000000).optional(),joinedAt:z.string().optional(),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),status:z.string().max(30).optional(),checkIn:z.string().max(10).optional(),checkOut:z.string().max(10).optional(),startTime:z.string().max(10).optional(),endTime:z.string().max(10).optional(),fromDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),toDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),reason:z.string().max(500).optional(),month:z.string().regex(/^\d{4}-\d{2}$/).optional(),gross:z.number().min(0).optional(),deduction:z.number().min(0).optional(),bonus:z.number().min(0).optional()});
export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params; const access=await requireHospitalAccess(id,{roles:[...ROLES]}); if(access.error)return access.error;
 try{
  const b=bodySchema.parse(await req.json());
  let row:any;
  if(b.kind==='leave-status'||b.kind==='payroll-status'){
   if(!b.id||!b.status)return errorResponse(ErrorCodes.VALIDATION_ERROR,'id and status required',400);
   const model=b.kind==='leave-status'?db().hospitalLeaveRequest:db().hospitalPayrollRecord;
   row=await model.updateMany({where:{id:b.id,hospitalId:id},data:{status:b.status,...(b.kind==='payroll-status'&&b.status==='PAID'?{paidAt:new Date()}:{})}});
  }else{
   if(!b.memberId)return errorResponse(ErrorCodes.VALIDATION_ERROR,'Staff required',400);
   const member=await prisma.hospitalMember.findFirst({where:{id:b.memberId,hospitalId:id},select:{id:true}});
   if(!member)return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND,'Staff not found',404);
   if(b.kind==='profile')row=await db().hospitalStaffProfile.upsert({where:{hospitalId_memberId:{hospitalId:id,memberId:b.memberId}},create:{hospitalId:id,memberId:b.memberId,designation:b.designation||null,salary:b.salary??0,joinedAt:b.joinedAt||null},update:{designation:b.designation||null,salary:b.salary??0,joinedAt:b.joinedAt||null}});
   else if(b.kind==='attendance'){if(!b.date)return errorResponse(ErrorCodes.VALIDATION_ERROR,'Date required',400);row=await db().hospitalAttendance.upsert({where:{hospitalId_memberId_date:{hospitalId:id,memberId:b.memberId,date:b.date}},create:{hospitalId:id,memberId:b.memberId,date:b.date,status:b.status||'PRESENT',checkIn:b.checkIn||null,checkOut:b.checkOut||null},update:{status:b.status||'PRESENT',checkIn:b.checkIn||null,checkOut:b.checkOut||null}});}
   else if(b.kind==='roster'){if(!b.date||!b.startTime||!b.endTime)return errorResponse(ErrorCodes.VALIDATION_ERROR,'Date and shift time required',400);row=await db().hospitalRosterShift.create({data:{hospitalId:id,memberId:b.memberId,date:b.date,startTime:b.startTime,endTime:b.endTime}});}
   else if(b.kind==='leave'){if(!b.fromDate||!b.toDate)return errorResponse(ErrorCodes.VALIDATION_ERROR,'Leave dates required',400);row=await db().hospitalLeaveRequest.create({data:{hospitalId:id,memberId:b.memberId,fromDate:b.fromDate,toDate:b.toDate,reason:b.reason||null,status:'PENDING'}});}
   else{if(!b.month)return errorResponse(ErrorCodes.VALIDATION_ERROR,'Month required',400);const gross=b.gross??0,ded=b.deduction??0,bonus=b.bonus??0;row=await db().hospitalPayrollRecord.upsert({where:{hospitalId_memberId_month:{hospitalId:id,memberId:b.memberId,month:b.month}},create:{hospitalId:id,memberId:b.memberId,month:b.month,gross,deduction:ded,bonus,net:Math.max(gross+bonus-ded,0),status:'DRAFT'},update:{gross,deduction:ded,bonus,net:Math.max(gross+bonus-ded,0)}});}
  }
  await logHospitalAudit({hospitalId:id,userId:access.user.id,action:'HR_'+b.kind.toUpperCase(),resource:'HospitalHR',ipAddress:getClientIp(req),details:{memberId:b.memberId}});
  return NextResponse.json({success:true,row},{status:201});
 }catch(e:any){ if(setup(e))return needSetup(); if(e instanceof z.ZodError)return errorResponse(ErrorCodes.VALIDATION_ERROR,e.issues[0].message,400); console.error('[HOSPITAL_HR_POST]',e); return errorResponse(ErrorCodes.INTERNAL_ERROR,'HR save failed',500); }
}
