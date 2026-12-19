import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireHospitalAccess } from '@/lib/hospital-access';
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params; const access=await requireHospitalAccess(id,{roles:['OWNER','ADMIN']}); if(access.error)return access.error;
 const logs=await prisma.hospitalAuditLog.findMany({where:{hospitalId:id},orderBy:{createdAt:'desc'},take:100,select:{id:true,action:true,resource:true,resourceId:true,ipAddress:true,createdAt:true,userId:true}});
 return NextResponse.json({logs,role:access.member.role});
}
