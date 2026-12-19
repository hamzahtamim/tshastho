import { db,ok,err,setup } from '@/lib/home-care-api';
import { bookingCode,normalizePhone } from '@/lib/home-care';
async function find(id:string){return db.homeCareBooking.findFirst({where:{OR:[{id},{shareToken:id}]}});}
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){try{
 const {id}=await params;const r=await find(id);if(!r)return err('Booking not found',404);
 const u=new URL(req.url);const phone=u.searchParams.get('phone');const token=u.searchParams.get('token');
 const authed=(phone&&normalizePhone(phone)===r.phone)||(token&&token===r.shareToken)||id===r.shareToken;
 if(!authed)return err('Mobile number ba share link diye verify korun / Verify with mobile number or share link',403);
 const [logs,provider]=await Promise.all([
  db.homeCareVisitLog.findMany({where:{bookingId:r.id},orderBy:{createdAt:'asc'}}),
  r.providerId?db.homeCareProvider.findUnique({where:{id:r.providerId}}):null]);
 const hideOtp=['IN_CARE','COMPLETED','CANCELLED','NO_PROVIDER'].includes(r.status);
 return ok({booking:{...r,checkInOtp:hideOtp?undefined:r.checkInOtp,code:bookingCode(r.id)},logs,provider:provider?{name:provider.name,role:provider.role,phone:provider.phone,district:provider.district,experienceYears:provider.experienceYears,rating:provider.rating}:null});
}catch(e){return setup(e);}}
export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){try{
 const {id}=await params;const b=await req.json().catch(()=>({}));
 const r=await find(id);if(!r)return err('Booking not found',404);
 const authed=(b.phone&&normalizePhone(b.phone)===r.phone)||(b.token&&b.token===r.shareToken)||id===r.shareToken;
 if(!authed)return err('Verify korun / Verification required',403);
 if(b.action==='cancel'){
  if(['COMPLETED','CANCELLED'].includes(r.status))return err('Ei booking cancel kora jabe na / This booking cannot be cancelled');
  const refund=r.status==='SEARCHING'||r.status==='ASSESSMENT'?r.total:Math.round(r.total*0.5);
  const updated=await db.homeCareBooking.update({where:{id:r.id},data:{status:'CANCELLED',refundAmount:refund,cancelReason:b.reason||null}});
  await db.homeCareVisitLog.create({data:{bookingId:r.id,status:'CANCELLED',note:`Cancelled by family. Refund due ৳${refund} (provider rowna howar age full, pore 50%)`}});
  return ok({booking:{...updated,code:bookingCode(r.id)},refund});
 }
 if(b.action==='rate'){
  if(r.status!=='COMPLETED')return err('Seba sesh hole rating dewa jabe / Rating after completion');
  const rating=Math.min(5,Math.max(1,Number(b.rating||0)));if(!rating)return err('Rating din');
  const updated=await db.homeCareBooking.update({where:{id:r.id},data:{rating,review:b.review||null}});
  if(r.providerId){const done=await db.homeCareBooking.findMany({where:{providerId:r.providerId,rating:{not:null}},select:{rating:true}});
   const avg=done.reduce((s:any,x:any)=>s+x.rating,0)/Math.max(1,done.length);
   await db.homeCareProvider.update({where:{id:r.providerId},data:{rating:Math.round(avg*10)/10,completedVisits:{increment:0}}});}
  return ok({booking:{...updated,code:bookingCode(r.id)}});
 }
 if(b.action==='incident'){
  if(String(b.note||'').trim().length<5)return err('Incident/complaint bistarito likhun / Describe the incident/complaint');
  const inc=await db.homeCareIncident.create({data:{bookingId:r.id,providerId:r.providerId,type:b.type||'COMPLAINT',severity:b.severity||'NORMAL',note:String(b.note).trim(),reportedBy:'FAMILY'}});
  await db.homeCareVisitLog.create({data:{bookingId:r.id,status:r.status,note:`Incident/complaint reported (${inc.severity}) — control room review`}});
  return ok({incident:inc,message:'Report poucheche. Safety complaint hole sathe sathe, onno complaint 24 ghontar moddhe prothom uttor.'},201);
 }
 return err('Unknown action');
}catch(e){return setup(e);}}
