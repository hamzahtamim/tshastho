
import { db,ok,err,setup,ensureSeed,fareRuleFor } from '@/lib/ambulance-api';
import { fareEstimate,validateBooking,normalizePhone,bookingCode,validLatLng,haversineKm,vehicleDocsValid } from '@/lib/ambulance';
const ACTIVE=['SEARCHING','ASSIGNED','ON_THE_WAY','ARRIVED','PATIENT_ONBOARD','REACHED','HANDOVER'];
export async function GET(req:Request){try{
 const u=new URL(req.url);const district=u.searchParams.get('district')||undefined;const type=u.searchParams.get('type')||undefined;
 const phone=u.searchParams.get('phone');
 await ensureSeed();
 if(phone){const history=await db.ambulanceRequest.findMany({where:{phone:normalizePhone(phone)},orderBy:{createdAt:'desc'},take:10});
  return ok({history:history.map((r:any)=>({...r,shareToken:undefined,code:bookingCode(r.id)}))});}
 const vehicles=await db.ambulanceVehicle.findMany({where:{isActive:true,isOnline:true,status:'AVAILABLE',...(district?{district}:{}),...(type?{type}:{})},orderBy:{qualityScore:'desc'},take:50});
 // Sudhu APPROVED provider-er vehicle-i public-e dekhabe
 const approved=await db.ambulanceProvider.findMany({where:{status:'APPROVED'},select:{id:true}});
 const approvedIds=new Set(approved.map((p:any)=>p.id));
 const pub=vehicles.filter((v:any)=>(!v.providerId||approvedIds.has(v.providerId))&&vehicleDocsValid(v)); // fitness/insurance expired hole public-e na
 const rules=await db.ambulanceFareRule.findMany({where:{isActive:true}});
 const km=Number(u.searchParams.get('km')||0);
 const estimate=type?fareEstimate(await fareRuleFor(type,district),km,type):null;
 return ok({vehicles:pub,rules,estimate,onlineCount:pub.length});
}catch(e){return setup(e);}}
export async function POST(req:Request){try{
 const b=await req.json().catch(()=>({}));
 const errors=validateBooking(b);
 if(Object.keys(errors).length)return err('তথ্য ঠিক করুন / Please fix the highlighted fields',422,{errors});
 const phone=normalizePhone(b.phone);
 // Duplicate guard: ek-i phone-e active booking thakle notun na baniye otai ferot
 const existing=await db.ambulanceRequest.findFirst({where:{phone,status:{in:ACTIVE}},orderBy:{createdAt:'desc'}});
 if(existing)return err('এই মোবাইলে একটি সক্রিয় বুকিং আছে / An active booking already exists for this mobile',409,{request:{...existing,code:bookingCode(existing.id)},duplicate:true});
 const rule=await fareRuleFor(b.type,b.pickupDistrict);
 const est=fareEstimate(rule,Number(b.distanceKm),b.type);
 // Auto-dispatch: same district + exact type, verified provider, online available
 const approved=await db.ambulanceProvider.findMany({where:{status:'APPROVED'},select:{id:true}});
 const approvedIds=new Set(approved.map((p:any)=>p.id));
 const candidates=await db.ambulanceVehicle.findMany({where:{isActive:true,isOnline:true,status:'AVAILABLE',district:b.pickupDistrict,type:b.type},orderBy:{qualityScore:'desc'},take:20});
 const eligible=candidates.filter((v:any)=>(!v.providerId||approvedIds.has(v.providerId))&&vehicleDocsValid(v));
 // GPS থাকলে সবচেয়ে কাছের ambulance আগে (quality tie-break)
 // Scheduled booking 1 ghontar beshi pore hole ekhon-i vehicle BUSY kora jabe na — somoy kache ele control room assign korbe
 const scheduledMs=b.scheduledAt?new Date(b.scheduledAt).getTime():0;
 const dispatchNow=!scheduledMs||scheduledMs<=Date.now()+60*60000;
 const vehicle=!dispatchNow?null:(validLatLng(b.pickupLat,b.pickupLng)?[...eligible].sort((x:any,y:any)=>{
   const dx=x.lat&&x.lng?haversineKm(Number(b.pickupLat),Number(b.pickupLng),x.lat,x.lng):1e9;
   const dy=y.lat&&y.lng?haversineKm(Number(b.pickupLat),Number(b.pickupLng),y.lat,y.lng):1e9;
   return dx-dy||(y.qualityScore||0)-(x.qualityScore||0);})[0]:eligible[0])||null;
 const r=await db.ambulanceRequest.create({data:{
  patientName:String(b.patientName).trim(),phone,pickupDistrict:b.pickupDistrict,pickupAddress:String(b.pickupAddress).trim(),
  pickupLat:validLatLng(b.pickupLat,b.pickupLng)?Number(b.pickupLat):null,pickupLng:validLatLng(b.pickupLat,b.pickupLng)?Number(b.pickupLng):null,destination:String(b.destination).trim(),destinationDistrict:b.destinationDistrict||null,
  type:b.type,conditionNote:b.conditionNote||null,scheduledAt:b.scheduledAt?new Date(b.scheduledAt):null,
  distanceKm:Number(b.distanceKm),estimatedFare:est.total,
  status:vehicle?'ASSIGNED':'SEARCHING',vehicleId:vehicle?.id||null,providerId:vehicle?.providerId||null,driverId:vehicle?.driverName||null,
  shareToken:Math.random().toString(36).slice(2)+Date.now().toString(36)}});
 await db.ambulanceTripLog.create({data:{requestId:r.id,status:r.status,note:vehicle?`Auto-assigned ${vehicle.regNo}`:!dispatchNow?`Scheduled booking ${new Date(scheduledMs).toLocaleString('en-GB')} — control room somoy moto assign korbe`:'Request created — control room searching'}});
 if(vehicle)await db.ambulanceVehicle.update({where:{id:vehicle.id},data:{status:'BUSY'}});
 return ok({request:{...r,code:bookingCode(r.id)},estimate:est,vehicle:vehicle?{regNo:vehicle.regNo,type:vehicle.type,driverName:vehicle.driverName,driverPhone:vehicle.driverPhone,equipment:vehicle.equipment}:null},201);
}catch(e){return setup(e);}}
