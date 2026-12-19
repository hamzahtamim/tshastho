
import { db,ok,err,setup,fareRuleFor } from '@/lib/ambulance-api';
import { bookingCode,normalizePhone,SEARCH_TIMEOUT_MIN,TRIP_FLOW,vehicleDocsValid } from '@/lib/ambulance';
async function withVehicle(r:any){
 if(!r?.vehicleId)return{...r,code:bookingCode(r.id),vehicle:null};
 const v=await db.ambulanceVehicle.findUnique({where:{id:r.vehicleId}});
 return{...r,code:bookingCode(r.id),vehicle:v?{regNo:v.regNo,type:v.type,driverName:v.driverName,driverPhone:v.driverPhone,equipment:v.equipment,lat:v.lat,lng:v.lng,lastLocationAt:v.lastLocationAt}:null};
}
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{
 const{id}=await params;let r=await db.ambulanceRequest.findUnique({where:{id}});if(!r)return err('Not found',404);
 // SEARCHING timeout: 10 min provider na pele NO_PROVIDER (999 escalation client-e 60s thekei)
 const searchDeadline=Math.max(new Date(r.createdAt).getTime(),r.scheduledAt?new Date(r.scheduledAt).getTime():0)+SEARCH_TIMEOUT_MIN*60000;
 if(r.status==='SEARCHING'&&Date.now()>searchDeadline){
  r=await db.ambulanceRequest.update({where:{id},data:{status:'NO_PROVIDER'}});
  await db.ambulanceTripLog.create({data:{requestId:id,status:'NO_PROVIDER',note:'No provider found in time — control room callback / call 999'}});
 }
 const logs=await db.ambulanceTripLog.findMany({where:{requestId:id},orderBy:{createdAt:'asc'}});
 return ok({request:await withVehicle(r),logs});
}catch(e){return setup(e);}}
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){try{
 const{id}=await params;const b=await req.json().catch(()=>({}));
 const cur=await db.ambulanceRequest.findUnique({where:{id}});if(!cur)return err('Not found',404);
 const isOwner=b.shareToken&&b.shareToken===cur.shareToken||b.phone&&normalizePhone(b.phone)===cur.phone;
 // Patient cancel / rating — phone ba shareToken lagbe
 if(b.action==='cancel'){
  if(!isOwner)return err('Booking verify করা যায়নি / Could not verify booking',403);
  if(['COMPLETED','CANCELLED','PATIENT_ONBOARD','REACHED','HANDOVER'].includes(cur.status))return err('এই পর্যায়ে বাতিল করা যাবে না / Cannot cancel at this stage',409);
  const r=await db.ambulanceRequest.update({where:{id},data:{status:'CANCELLED',cancelReason:String(b.cancelReason||'Patient cancelled').slice(0,200)}});
  await db.ambulanceTripLog.create({data:{requestId:id,status:'CANCELLED',note:r.cancelReason}});
  if(cur.vehicleId)await db.ambulanceVehicle.update({where:{id:cur.vehicleId},data:{status:'AVAILABLE'}}).catch(()=>{});
  return ok({request:await withVehicle(r)});
 }
 if(b.action==='rate'){
  if(!isOwner)return err('Booking verify করা যায়নি',403);
  const rating=Number(b.rating);if(!(rating>=1&&rating<=5))return err('Rating 1-5 দিন');
  const r=await db.ambulanceRequest.update({where:{id},data:{rating}});
  return ok({request:await withVehicle(r)});
 }
 // Provider accept: nijer verified vehicle diyei assign hobe
 if(b.action==='accept'){
  if(cur.status!=='SEARCHING')return err('Request আর available নেই',409);
  const v=await db.ambulanceVehicle.findUnique({where:{id:b.vehicleId||''}});
  if(!v||v.providerId!==b.providerId)return err('Vehicle verify করা যায়নি',403);
  const p=await db.ambulanceProvider.findUnique({where:{id:b.providerId}});
  if(p?.status!=='APPROVED')return err('Provider এখনো verified নয়',403);
  if(!v.isOnline||v.status!=='AVAILABLE')return err('Vehicle online/available নয়',409);
  if(!vehicleDocsValid(v))return err('Fitness/insurance expiry hoye geche — renew kore accept korun',403);
  if(cur.scheduledAt&&new Date(cur.scheduledAt).getTime()>Date.now()+60*60000)return err('Scheduled booking — pickup-er 1 ghonta age theke accept kora jabe',409);
  const r=await db.ambulanceRequest.update({where:{id},data:{status:'ASSIGNED',vehicleId:v.id,providerId:p.id,driverId:v.driverName||null}});
  await db.ambulanceVehicle.update({where:{id:v.id},data:{status:'BUSY'}});
  await db.ambulanceTripLog.create({data:{requestId:id,status:'ASSIGNED',note:`Accepted by ${p.name} (${v.regNo})`}});
  return ok({request:await withVehicle(r)});
 }
 // Baki status change: admin ba assigned provider
 let isAdmin=false;
 try{const{requireAuth}=await import('@/lib/auth/guards');const a:any=await requireAuth();const role=a?.user?.role||a?.user?.userRole;isAdmin=['SUPER_ADMIN','ADMIN'].includes(role);}catch{}
 const isProvider=b.providerId&&cur.providerId&&b.providerId===cur.providerId;
 if(!isAdmin&&!isProvider)return err('Permission নেই / Not permitted',403);
 const next=b.status;
 if(next&&![...TRIP_FLOW,'CANCELLED','NO_PROVIDER'].includes(next))return err('Invalid status');
 if(next&&TRIP_FLOW.includes(next)&&TRIP_FLOW.includes(cur.status)&&TRIP_FLOW.indexOf(next)<TRIP_FLOW.indexOf(cur.status))return err('Status পেছনে নেওয়া যাবে না',409);
 const data:any={};if(next)data.status=next;
 if(b.actualFare!=null){const f=Number(b.actualFare);if(!(f>0))return err('Actual fare সঠিক দিন');data.actualFare=f;}
 if(b.paymentStatus)data.paymentStatus=b.paymentStatus;
 const r=await db.ambulanceRequest.update({where:{id},data});
 if(next)await db.ambulanceTripLog.create({data:{requestId:id,status:next,note:b.note||null,lat:b.lat||null,lng:b.lng||null}});
 if(['COMPLETED','CANCELLED','NO_PROVIDER'].includes(next)&&r.vehicleId)await db.ambulanceVehicle.update({where:{id:r.vehicleId},data:{status:'AVAILABLE'}}).catch(()=>{});
 if(next==='COMPLETED'&&cur.status!=='COMPLETED'){
  const gross=r.actualFare||r.estimatedFare||0;const rule=await fareRuleFor(r.type,r.pickupDistrict);const rate=rule?.commissionRate??10;
  const commission=Math.round(gross*rate/100);
  await db.ambulancePayment.create({data:{requestId:id,gross,commissionRate:rate,commission,net:gross-commission,method:b.method||'CASH',status:'PAID'}});
 }
 return ok({request:await withVehicle(r)});
}catch(e){return setup(e);}}
