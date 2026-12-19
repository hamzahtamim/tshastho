import { db,ok,err,setup } from '@/lib/ambulance-api';
import { AMB_TYPES,BD_DISTRICTS,normalizePhone,validBdPhone,validLatLng,expiryPassed } from '@/lib/ambulance';
export async function GET(req:Request){try{
 const u=new URL(req.url);
 const where:any={};
 if(u.searchParams.get('district'))where.district=u.searchParams.get('district');
 if(u.searchParams.get('providerId'))where.providerId=u.searchParams.get('providerId');
 return ok({vehicles:await db.ambulanceVehicle.findMany({where,orderBy:{createdAt:'desc'},take:100})});
}catch(e){return setup(e);}}
export async function POST(req:Request){try{
 const b=await req.json().catch(()=>({}));
 if(!b.providerId)return err('আগে provider registration করুন, তারপর Provider ID দিন',422);
 const provider=await db.ambulanceProvider.findUnique({where:{id:b.providerId}});
 if(!provider)return err('Provider ID পাওয়া যায়নি',404);
 if(String(b.regNo||'').trim().length<4)return err('Registration নম্বর সঠিক দিন',422);
 if(!AMB_TYPES.some(t=>t.id===b.type))return err('অ্যাম্বুলেন্সের ধরন বাছাই করুন',422);
 if(!BD_DISTRICTS.includes(b.district))return err('জেলা বাছাই করুন',422);
 if(String(b.driverName||'').trim().length<3)return err('Driver-এর নাম দিন',422);
 if(!validBdPhone(b.driverPhone))return err('Driver-এর সঠিক মোবাইল নম্বর দিন',422);
 if(expiryPassed(b.fitnessExpiry))return err('Fitness expiry ভবিষ্যতের তারিখ দিন — expired fitness-e ambulance add হবে না',422);
 if(expiryPassed(b.insuranceExpiry))return err('Insurance expiry ভবিষ্যতের তারিখ দিন — expired insurance-e ambulance add হবে না',422);
 const v=await db.ambulanceVehicle.create({data:{
  providerId:b.providerId,hospitalId:b.hospitalId||provider.hospitalId||null,source:provider.source,
  regNo:String(b.regNo).trim().toUpperCase(),type:b.type,district:b.district,baseAddress:b.baseAddress||null,
  equipment:b.equipment||null,driverName:b.driverName||null,driverPhone:b.driverPhone?normalizePhone(b.driverPhone):null,
  fitnessExpiry:b.fitnessExpiry?new Date(b.fitnessExpiry):null,insuranceExpiry:b.insuranceExpiry?new Date(b.insuranceExpiry):null,
  status:'OFFLINE',isOnline:false}});
 return ok({vehicle:v,message:provider.status==='APPROVED'?'Ambulance add হয়েছে — online করুন।':'Ambulance add হয়েছে — provider verified হলে online করা যাবে।'},201);
}catch(e:any){if(e?.code==='P2002')return err('এই registration নম্বর আগেই আছে',409);return setup(e);}}
export async function PATCH(req:Request){try{
 const b=await req.json().catch(()=>({}));if(!b.id)return err('id required');
 const cur=await db.ambulanceVehicle.findUnique({where:{id:b.id}});if(!cur)return err('Vehicle not found',404);
 if(b.renewDocs){ // fitness/insurance renew — nijer provider-er vehicle-i
  if(!b.providerId||cur.providerId!==b.providerId)return err('Vehicle verify করা যায়নি',403);
  if(b.fitnessExpiry&&expiryPassed(b.fitnessExpiry))return err('Fitness expiry ভবিষ্যতের তারিখ দিন',422);
  if(b.insuranceExpiry&&expiryPassed(b.insuranceExpiry))return err('Insurance expiry ভবিষ্যতের তারিখ দিন',422);
  if(!b.fitnessExpiry&&!b.insuranceExpiry)return err('নতুন expiry তারিখ দিন',422);
  const v=await db.ambulanceVehicle.update({where:{id:b.id},data:{
   ...(b.fitnessExpiry?{fitnessExpiry:new Date(b.fitnessExpiry)}:{}),
   ...(b.insuranceExpiry?{insuranceExpiry:new Date(b.insuranceExpiry)}:{})}});
  return ok({vehicle:v,message:'Document expiry update হয়েছে'});}
 if(b.locationOnly){if(!validLatLng(b.lat,b.lng))return err('সঠিক GPS location দিন',422);
  const v=await db.ambulanceVehicle.update({where:{id:b.id},data:{lat:Number(b.lat),lng:Number(b.lng),lastLocationAt:new Date()}});
  return ok({vehicle:v,message:'Live location updated'});}
 if(b.isOnline){
  const provider=cur.providerId?await db.ambulanceProvider.findUnique({where:{id:cur.providerId}}):null;
  if(provider&&provider.status!=='APPROVED')return err('Provider এখনো verified নয় — admin approval লাগবে',403);
  const expired=expiryPassed;
  if(expired(cur.fitnessExpiry)||expired(cur.insuranceExpiry))return err('Fitness/insurance expiry date দিন বা renew করুন — তারপর online হবে',403);
  if(!cur.driverName||!cur.driverPhone)return err('Driver নাম ও মোবাইল দিন — তারপর online হবে',422);
 }
 const v=await db.ambulanceVehicle.update({where:{id:b.id},data:{isOnline:!!b.isOnline,status:b.isOnline?'AVAILABLE':'OFFLINE',lat:b.lat??cur.lat,lng:b.lng??cur.lng,lastLocationAt:new Date()}});
 return ok({vehicle:v});
}catch(e){return setup(e);}}
