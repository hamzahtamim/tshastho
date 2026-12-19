import { db,ok,err,setup,ensureSeed } from '@/lib/ambulance-api';
import { requireAuth } from '@/lib/auth/guards';
import { AMB_TYPES,bookingCode } from '@/lib/ambulance';
async function admin(){try{const a:any=await requireAuth();if(a.error||!a.user)return null;const role=a.user.role||a.user.userRole;return ['SUPER_ADMIN','ADMIN'].includes(role)?a.user:null;}catch{return null;}}
export async function GET(){try{
 if(!await admin())return err('Admin only — super admin login করুন',403);
 await ensureSeed();
 const [providers,vehicles,requests,payments,rules]=await Promise.all([
  db.ambulanceProvider.findMany({orderBy:{createdAt:'desc'},take:100}),
  db.ambulanceVehicle.findMany({orderBy:{createdAt:'desc'},take:200}),
  db.ambulanceRequest.findMany({orderBy:{createdAt:'desc'},take:100}),
  db.ambulancePayment.findMany({take:500}),
  db.ambulanceFareRule.findMany({where:{isActive:true},orderBy:{type:'asc'}})]);
 const gross=payments.reduce((s:any,p:any)=>s+p.gross,0),commission=payments.reduce((s:any,p:any)=>s+p.commission,0);
 return ok({providers,vehicles,requests:requests.map((r:any)=>({...r,code:bookingCode(r.id)})),rules,
  summary:{gross,commission,net:gross-commission,online:vehicles.filter((v:any)=>v.isOnline).length,
   searching:requests.filter((r:any)=>r.status==='SEARCHING').length,
   pendingProviders:providers.filter((p:any)=>p.status==='PENDING').length,
   completed:requests.filter((r:any)=>r.status==='COMPLETED').length}});
}catch(e){return setup(e);}}
export async function POST(req:Request){try{
 if(!await admin())return err('Admin only',403);
 const b=await req.json().catch(()=>({}));
 if(b.action==='seed'){await ensureSeed();return ok({message:'Fare rules + control room seed done'});}
 if(b.action==='providerStatus'){
  if(!['APPROVED','REJECTED','PENDING','SUSPENDED'].includes(b.status))return err('Invalid status');
  return ok({provider:await db.ambulanceProvider.update({where:{id:b.id},data:{status:b.status,verifiedAt:b.status==='APPROVED'?new Date():null}})});
 }
 if(b.action==='fareRule'){
  if(!AMB_TYPES.some(t=>t.id===b.type))return err('Invalid type');
  const baseFare=Number(b.baseFare),perKm=Number(b.perKm);
  if(!(baseFare>0)||!(perKm>0))return err('Base fare ও per-km 0-এর বেশি হতে হবে');
  await db.ambulanceFareRule.updateMany({where:{type:b.type,district:b.district||null,isActive:true},data:{isActive:false}});
  return ok({rule:await db.ambulanceFareRule.create({data:{type:b.type,district:b.district||null,baseFare,includedKm:Number(b.includedKm||0),perKm,commissionRate:Number(b.commissionRate??10),govCap:b.govCap?Number(b.govCap):null,isActive:true}})});
 }
 if(b.action==='assign'){
  const v=await db.ambulanceVehicle.findUnique({where:{id:b.vehicleId||''}});if(!v)return err('Vehicle not found',404);
  const r=await db.ambulanceRequest.update({where:{id:b.requestId},data:{status:'ASSIGNED',vehicleId:v.id,providerId:v.providerId,driverId:v.driverName||null}});
  await db.ambulanceVehicle.update({where:{id:v.id},data:{status:'BUSY',isOnline:true}});
  await db.ambulanceTripLog.create({data:{requestId:b.requestId,status:'ASSIGNED',note:`Control room assigned ${v.regNo}`}});
  return ok({request:r});
 }
 if(b.action==='cancelRequest'){
  const cur=await db.ambulanceRequest.findUnique({where:{id:b.requestId}});if(!cur)return err('Not found',404);
  const r=await db.ambulanceRequest.update({where:{id:b.requestId},data:{status:'CANCELLED',cancelReason:b.reason||'Control room cancelled'}});
  await db.ambulanceTripLog.create({data:{requestId:b.requestId,status:'CANCELLED',note:r.cancelReason}});
  if(cur.vehicleId)await db.ambulanceVehicle.update({where:{id:cur.vehicleId},data:{status:'AVAILABLE'}}).catch(()=>{});
  return ok({request:r});
 }
 if(b.action==='vehicleOnline'){
  const v=await db.ambulanceVehicle.update({where:{id:b.id},data:{isOnline:!!b.isOnline,status:b.isOnline?'AVAILABLE':'OFFLINE'}});
  return ok({vehicle:v});
 }
 return err('Unknown action');
}catch(e){return setup(e);}}
