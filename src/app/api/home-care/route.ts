import { db,ok,err,setup,ensureSeed,priceRuleFor } from '@/lib/home-care-api';
import { HC_SERVICES,HC_SHIFTS,HC_PACKAGES,RED_FLAGS,priceEstimate,validateBooking,normalizePhone,bookingCode,serviceOf,providerEligible,isNightTime } from '@/lib/home-care';
const ACTIVE=['SEARCHING','ASSESSMENT','ASSIGNED','ON_THE_WAY','ARRIVED','IN_CARE'];
export async function GET(req:Request){try{
 const u=new URL(req.url);const district=u.searchParams.get('district')||undefined;
 const service=u.searchParams.get('service')||undefined;const shift=u.searchParams.get('shift')||'SHIFT12';
 const phone=u.searchParams.get('phone');
 await ensureSeed();
 if(phone){const history=await db.homeCareBooking.findMany({where:{phone:normalizePhone(phone)},orderBy:{createdAt:'desc'},take:10});
  return ok({history:history.map((r:any)=>({id:r.id,code:bookingCode(r.id),service:r.service,status:r.status,date:r.date,total:r.total,district:r.district}))});} // phone-only lookup: address/condition/OTP kokhono na
 const svc=service?serviceOf(service):undefined;
 const providers=await db.homeCareProvider.findMany({where:{status:'APPROVED',isOnline:true,...(district?{district}:{}),...(svc?{role:svc.role}:{})},orderBy:[{qualityScore:'desc'},{rating:'desc'}],take:50});
 const pub=providers.filter(providerEligible).map((p:any)=>({id:p.id,name:p.name,role:p.role,district:p.district,upazila:p.upazila,experienceYears:p.experienceYears,rating:p.rating,qualityScore:p.qualityScore,gender:p.gender,skills:p.skills,source:p.source}));
 const rules=await db.homeCarePriceRule.findMany({where:{isActive:true}});
 const estimate=service?priceEstimate(await priceRuleFor(service,district),service,shift,{night:u.searchParams.get('night')==='1'}):null;
 return ok({services:HC_SERVICES,shifts:HC_SHIFTS,packages:HC_PACKAGES,redFlags:RED_FLAGS,providers:pub,onlineCount:pub.length,rules,estimate});
}catch(e){return setup(e);}}
export async function POST(req:Request){try{
 const b=await req.json().catch(()=>({}));
 const errors=validateBooking(b);
 if(Object.keys(errors).length)return err('তথ্য ঠিক করুন / Please fix the highlighted fields',422,{errors});
 const phone=normalizePhone(b.phone);
 const existing=await db.homeCareBooking.findFirst({where:{phone,service:b.service,status:{in:ACTIVE}},orderBy:{createdAt:'desc'}});
 if(existing)return err('এই মোবাইলে একই সেবার সক্রিয় বুকিং আছে / An active booking for this service exists for this mobile',409,{booking:{...existing,checkInOtp:undefined,code:bookingCode(existing.id)},duplicate:true});
 const rule=await priceRuleFor(b.service,b.district);
 const night=b.timeSlot?isNightTime(b.timeSlot):!!b.night; // somoy dile night surcharge auto — checkbox diye lukano jabe na
 const est=priceEstimate(rule,b.service,b.shift,{night,equipmentFee:Number(b.equipmentFee||0)});
 const svc=serviceOf(b.service)!;
 // Matching: same district + sothik role/scope, verified, online, document expiry na
 const candidates=await db.homeCareProvider.findMany({where:{status:'APPROVED',isOnline:true,district:b.district,role:svc.role},orderBy:[{qualityScore:'desc'},{rating:'desc'}],take:20});
 let eligible=candidates.filter(providerEligible);
 if(b.genderPreference&&b.genderPreference!=='ANY'){const g=eligible.filter((p:any)=>p.gender===b.genderPreference);if(g.length)eligible=g;}
 const provider=eligible[0]||null;
 const highRisk=['STROKE','PALLIATIVE','MOTHER_BABY'].includes(b.service)||(Array.isArray(b.redFlags)&&b.redFlags.length>0);
 const status=provider?(highRisk?'ASSESSMENT':'ASSIGNED'):'SEARCHING';
 const r=await db.homeCareBooking.create({data:{
  patientName:String(b.patientName).trim(),phone,relation:b.relation||null,service:b.service,shift:b.shift,
  district:b.district,upazila:b.upazila||null,address:String(b.address).trim(),landmark:b.landmark||null,
  date:new Date(b.date),timeSlot:b.timeSlot||null,night,genderPreference:b.genderPreference||null,
  conditionNote:b.conditionNote||null,redFlags:Array.isArray(b.redFlags)?b.redFlags.join(','):null,
  carePlan:b.carePlan||null,packageId:b.packageId||null,
  serviceFee:est.serviceFee,travelFee:est.travelFee,nightSurcharge:est.nightSurcharge,equipmentFee:est.equipmentFee,
  total:est.total,commission:est.commission,providerPayable:est.providerPayable,
  status,providerId:provider?.id||null,
  checkInOtp:String(Math.floor(1000+Math.random()*9000)),
  shareToken:Math.random().toString(36).slice(2)+Date.now().toString(36)}});
 await db.homeCareVisitLog.create({data:{bookingId:r.id,status,note:provider?`Matched verified provider ${provider.name}${highRisk?' — supervisor assessment required (high-risk)':''}`:'Booking created — control room searching verified provider'}});
 return ok({booking:{...r,code:bookingCode(r.id)},estimate:est,provider:provider?{name:provider.name,role:provider.role,district:provider.district,experienceYears:provider.experienceYears,rating:provider.rating}:null},201);
}catch(e){return setup(e);}}
