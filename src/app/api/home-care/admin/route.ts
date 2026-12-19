import { db,ok,err,setup,ensureSeed,requireAdmin } from '@/lib/home-care-api';
import { HC_SERVICES,bookingCode,docExpired } from '@/lib/home-care';
export async function GET(){try{
 if(!await requireAdmin())return err('Admin only — super admin login করুন',403);
 await ensureSeed();
 const [providers,bookings,payments,rules,incidents]=await Promise.all([
  db.homeCareProvider.findMany({orderBy:{createdAt:'desc'},take:200}),
  db.homeCareBooking.findMany({orderBy:{createdAt:'desc'},take:100}),
  db.homeCarePayment.findMany({orderBy:{createdAt:'desc'},take:500}),
  db.homeCarePriceRule.findMany({where:{isActive:true},orderBy:{service:'asc'}}),
  db.homeCareIncident.findMany({orderBy:{createdAt:'desc'},take:100})]);
 const gross=payments.reduce((s:any,p:any)=>s+p.gross,0),commission=payments.reduce((s:any,p:any)=>s+p.commission,0);
 const providerPayable=payments.reduce((s:any,p:any)=>s+p.providerPayable,0);
 const paidOut=payments.filter((p:any)=>p.status==='PAID').reduce((s:any,p:any)=>s+p.providerPayable,0);
 const refunds=bookings.reduce((s:any,x:any)=>s+(x.refundAmount||0),0);
 const byDistrict:Record<string,number>={};bookings.forEach((x:any)=>{byDistrict[x.district]=(byDistrict[x.district]||0)+1;});
 return ok({providers:providers.map((p:any)=>({...p,documentExpired:docExpired(p)})),bookings:bookings.map((x:any)=>({...x,code:bookingCode(x.id)})),payments,rules,incidents,
  summary:{gross,commission,providerPayable,paidOut,payoutDue:providerPayable-paidOut,refunds,net:commission-refunds,
   online:providers.filter((p:any)=>p.isOnline&&p.status==='APPROVED').length,
   searching:bookings.filter((x:any)=>x.status==='SEARCHING').length,
   assessment:bookings.filter((x:any)=>x.status==='ASSESSMENT').length,
   inCare:bookings.filter((x:any)=>x.status==='IN_CARE').length,
   completed:bookings.filter((x:any)=>x.status==='COMPLETED').length,
   pendingProviders:providers.filter((p:any)=>p.status==='PENDING').length,
   openIncidents:incidents.filter((i:any)=>i.status==='OPEN').length,
   expiredDocs:providers.filter(docExpired).length,byDistrict}});
}catch(e){return setup(e);}}
export async function POST(req:Request){try{
 const adminUser=await requireAdmin();if(!adminUser)return err('Admin only',403);
 const b=await req.json().catch(()=>({}));
 if(b.action==='seed'){await ensureSeed();return ok({message:'Price rules seed done'});}
 if(b.action==='providerStatus'){
  if(!['APPROVED','REJECTED','PENDING','SUSPENDED'].includes(b.status))return err('Invalid status');
  if(['REJECTED','SUSPENDED'].includes(b.status)&&String(b.reason||'').trim().length<3)return err('Reject/suspend-er karon likhun / Reason required');
  return ok({provider:await db.homeCareProvider.update({where:{id:b.id},data:{status:b.status,isOnline:b.status==='APPROVED'?undefined:false,verifiedAt:b.status==='APPROVED'?new Date():null,statusReason:b.reason||null}})});
 }
 if(b.action==='providerDelete'){
  if(String(b.reason||'').trim().length<3)return err('Delete-er karon likhun / Reason required');
  const active=await db.homeCareBooking.count({where:{providerId:b.id,status:{in:['ASSIGNED','ON_THE_WAY','ARRIVED','IN_CARE']}}});
  if(active)return err('Active booking ache — age sesh/assign korun / Active bookings exist',409);
  await db.homeCareProvider.delete({where:{id:b.id}});
  return ok({message:'Provider deleted. Karon: '+b.reason});
 }
 if(b.action==='priceRule'){
  if(!HC_SERVICES.some(s=>s.id===b.service))return err('Invalid service');
  const basePrice=Number(b.basePrice),travelFee=Number(b.travelFee??150),commissionRate=Number(b.commissionRate??12);
  if(!(basePrice>0)||travelFee<0||commissionRate<0||commissionRate>50)return err('Base price 0-er beshi, commission 0-50% hote hobe');
  await db.homeCarePriceRule.updateMany({where:{service:b.service,district:b.district||null,isActive:true},data:{isActive:false}});
  return ok({rule:await db.homeCarePriceRule.create({data:{service:b.service,district:b.district||null,basePrice,travelFee,commissionRate,isActive:true}})});
 }
 if(b.action==='assign'){
  const p=await db.homeCareProvider.findUnique({where:{id:b.providerId||''}});if(!p)return err('Provider not found',404);
  if(p.status!=='APPROVED')return err('Sudhu approved provider assign kora jabe',403);
  if(docExpired(p))return err('Provider document expired',403);
  const bk=await db.homeCareBooking.update({where:{id:b.bookingId},data:{status:'ASSIGNED',providerId:p.id}});
  await db.homeCareVisitLog.create({data:{bookingId:b.bookingId,status:'ASSIGNED',note:`Control room assigned ${p.name} (${p.role})`}});
  return ok({booking:{...bk,code:bookingCode(bk.id)}});
 }
 if(b.action==='bookingStatus'){
  if(!['SEARCHING','ASSESSMENT','ASSIGNED','ON_THE_WAY','ARRIVED','IN_CARE','COMPLETED','CANCELLED','NO_PROVIDER'].includes(b.status))return err('Invalid status');
  const bk=await db.homeCareBooking.update({where:{id:b.bookingId},data:{status:b.status,carePlan:b.carePlan||undefined,refundAmount:b.refundAmount!=null?Number(b.refundAmount):undefined}});
  await db.homeCareVisitLog.create({data:{bookingId:b.bookingId,status:b.status,note:b.note||`Control room status: ${b.status}`}});
  return ok({booking:{...bk,code:bookingCode(bk.id)}});
 }
 if(b.action==='payout'){
  const pay=await db.homeCarePayment.update({where:{id:b.paymentId},data:{status:'PAID',paidAt:new Date(),method:b.method||undefined}});
  return ok({payment:pay});
 }
 if(b.action==='incidentResolve'){
  return ok({incident:await db.homeCareIncident.update({where:{id:b.id},data:{status:b.status||'RESOLVED',resolution:b.resolution||null,resolvedAt:new Date()}})});
 }
 return err('Unknown action');
}catch(e){return setup(e);}}
