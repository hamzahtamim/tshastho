import { db,ok,err,setup } from '@/lib/home-care-api';
import { validateProvider,normalizePhone,bookingCode,docExpired,docExpiringSoon,normalizeOtp } from '@/lib/home-care';
export async function GET(req:Request){try{
 const u=new URL(req.url);const id=u.searchParams.get('id');const phone=u.searchParams.get('phone');
 if(!id&&!phone)return err('Provider ID ba mobile din');
 const p=id?await db.homeCareProvider.findUnique({where:{id}}):await db.homeCareProvider.findFirst({where:{phone:normalizePhone(phone)}});
 if(!p)return err('Provider pawa jayni / Provider not found',404);
 const [bookings,payments,incidents]=await Promise.all([
  db.homeCareBooking.findMany({where:{providerId:p.id},orderBy:{createdAt:'desc'},take:30}),
  db.homeCarePayment.findMany({where:{providerId:p.id},orderBy:{createdAt:'desc'},take:100}),
  db.homeCareIncident.findMany({where:{providerId:p.id},orderBy:{createdAt:'desc'},take:20})]);
 const earned=bookings.filter((x:any)=>x.status==='COMPLETED').reduce((s:any,x:any)=>s+x.providerPayable,0);
 const paid=payments.filter((x:any)=>x.status==='PAID').reduce((s:any,x:any)=>s+x.providerPayable,0);
 return ok({provider:{...p,nid:undefined},bookings:bookings.map((x:any)=>({...x,shareToken:undefined,checkInOtp:undefined,code:bookingCode(x.id)})),
  earnings:{earned,paid,due:earned-paid,completed:bookings.filter((x:any)=>x.status==='COMPLETED').length},
  payments,incidents,documentExpired:docExpired(p),documentExpiringSoon:docExpiringSoon(p)});
}catch(e){return setup(e);}}
export async function POST(req:Request){try{
 const b=await req.json().catch(()=>({}));
 if(b.action==='register'){
  const errors=validateProvider(b);
  if(Object.keys(errors).length)return err('তথ্য ঠিক করুন / Please fix the highlighted fields',422,{errors});
  const phone=normalizePhone(b.phone);
  const dup=await db.homeCareProvider.findFirst({where:{phone}});
  if(dup)return err('Ei mobile-e provider account ache / Provider account exists for this mobile',409,{providerId:dup.id,status:dup.status});
  const p=await db.homeCareProvider.create({data:{
   name:String(b.name).trim(),phone,email:b.email||null,role:b.role,district:b.district,upazila:b.upazila||null,
   address:b.address||null,nid:String(b.nid).replace(/\D/g,''),registrationNo:b.registrationNo||null,tradeLicence:b.tradeLicence||null,
   experienceYears:Number(b.experienceYears||0),gender:b.gender||null,skills:b.skills||null,languages:b.languages||'Bangla',
   source:b.source||'MARKETPLACE',status:'PENDING',isOnline:false,
   documentExpiry:b.documentExpiry?new Date(b.documentExpiry):null,registrationExpiry:b.registrationExpiry?new Date(b.registrationExpiry):null}});
  return ok({provider:{id:p.id,name:p.name,status:p.status},message:'Registration poucheche. NID/registration jachai hole super admin approve korben, tarpor online hote parben.'},201);
 }
 const p=b.providerId?await db.homeCareProvider.findUnique({where:{id:b.providerId}}):null;
 if(!p)return err('Provider not found',404);
 if(b.action==='documents'){
  const future=(d:any)=>{const t=Date.parse(d||'');return Number.isFinite(t)&&t+86400000>Date.now();};
  if(b.documentExpiry&&!future(b.documentExpiry))return err('Document expiry bhabishyater tarikh din / Future document expiry required',422);
  if(b.registrationExpiry&&!future(b.registrationExpiry))return err('Registration expiry bhabishyater tarikh din / Future registration expiry required',422);
  if(!b.documentExpiry&&!b.registrationExpiry)return err('Notun expiry tarikh din / Enter the renewed expiry date',422);
  const upd=await db.homeCareProvider.update({where:{id:p.id},data:{
   ...(b.documentExpiry?{documentExpiry:new Date(b.documentExpiry)}:{}),
   ...(b.registrationExpiry?{registrationExpiry:new Date(b.registrationExpiry)}:{})}});
  return ok({provider:{...upd,nid:undefined},documentExpired:docExpired(upd),message:'Document expiry update hoyeche / Document expiry updated'});
 }
 if(b.action==='online'){
  if(p.status!=='APPROVED')return err('Approve na hole online howa jabe na / Approval required before going online',403);
  if(docExpired(p))return err('Document/registration expiry hoye geche — renew kore admin-ke janan / Document expired — renew first',403);
  return ok({provider:await db.homeCareProvider.update({where:{id:p.id},data:{isOnline:!!b.isOnline}})});
 }
 if(b.action==='availability'){
  return ok({provider:await db.homeCareProvider.update({where:{id:p.id},data:{availability:b.availability||null,weeklyOff:b.weeklyOff||null}})});
 }
 if(b.action==='visit'){
  const bk=await db.homeCareBooking.findUnique({where:{id:b.bookingId||''}});
  if(!bk||bk.providerId!==p.id)return err('Booking apnar na / Booking not assigned to you',403);
  const flow:Record<string,string[]>={ASSIGNED:['ON_THE_WAY','ARRIVED'],ASSESSMENT:['ASSIGNED'],ON_THE_WAY:['ARRIVED'],ARRIVED:['IN_CARE'],IN_CARE:['COMPLETED']};
  if(!(flow[bk.status]||[]).includes(b.status))return err(`Status ${bk.status} theke ${b.status} newa jabe na`);
  if(b.status==='IN_CARE'&&docExpired(p))return err('Document expiry hoye geche — renew na kore care shuru kora jabe na / Documents expired — renew before starting care',403);
  if(b.status==='IN_CARE'&&normalizeOtp(b.otp)!==String(bk.checkInOtp))return err('Familyr check-in OTP milche na / Check-in OTP does not match',403);
  const data:any={status:b.status};
  if(b.status==='IN_CARE')data.checkedInAt=new Date();
  if(b.status==='COMPLETED'){data.checkedOutAt=new Date();data.visitNote=b.note||null;data.vitals=b.vitals||null;data.checklist=b.checklist||null;data.familyReport=b.familyReport||null;}
  const updated=await db.homeCareBooking.update({where:{id:bk.id},data});
  await db.homeCareVisitLog.create({data:{bookingId:bk.id,status:b.status,note:b.note||`Provider status: ${b.status}`,vitals:b.vitals||null,lat:b.lat?Number(b.lat):null,lng:b.lng?Number(b.lng):null}});
  if(b.status==='COMPLETED'){
   await db.homeCarePayment.create({data:{bookingId:bk.id,providerId:p.id,gross:bk.total,commission:bk.commission,providerPayable:bk.providerPayable,method:b.method||'CASH',status:'PENDING'}});
   await db.homeCareProvider.update({where:{id:p.id},data:{completedVisits:{increment:1}}});
  }
  return ok({booking:{...updated,shareToken:undefined,checkInOtp:undefined,code:bookingCode(bk.id)}});
 }
 if(b.action==='incident'){
  if(String(b.note||'').trim().length<5)return err('Incident bistarito likhun');
  const inc=await db.homeCareIncident.create({data:{bookingId:b.bookingId||null,providerId:p.id,type:b.type||'SAFETY',severity:b.severity||'NORMAL',note:String(b.note).trim(),reportedBy:'PROVIDER'}});
  return ok({incident:inc},201);
 }
 return err('Unknown action');
}catch(e){return setup(e);}}
