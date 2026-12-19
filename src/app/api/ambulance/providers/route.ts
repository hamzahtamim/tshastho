import { db,ok,err,setup,ensureSeed } from '@/lib/ambulance-api';
import { BD_DISTRICTS,normalizePhone,validBdPhone,validName } from '@/lib/ambulance';
export async function GET(){try{await ensureSeed();return ok({providers:await db.ambulanceProvider.findMany({orderBy:{createdAt:'desc'},take:100})});}catch(e){return setup(e);}}
export async function POST(req:Request){try{
 const b=await req.json().catch(()=>({}));
 if(!validName(b.name))return err('Company / Hospital-এর সঠিক নাম দিন',422);
 if(!validBdPhone(b.phone))return err('সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ ডিজিট)',422);
 if(!BD_DISTRICTS.includes(b.district))return err('জেলা বাছাই করুন',422);
 if(!['MARKETPLACE','HOSPITAL','TSHASTHO_OWN'].includes(b.source||'MARKETPLACE'))return err('সঠিক ধরন বাছাই করুন',422);
 if((b.source||'MARKETPLACE')!=='HOSPITAL'&&String(b.tradeLicence||'').trim().length<4)return err('Trade licence নম্বর দিন — verification-এর জন্য লাগবে',422);
 const phone=normalizePhone(b.phone);
 const dup=await db.ambulanceProvider.findFirst({where:{phone,status:{in:['PENDING','APPROVED']}}});
 if(dup)return err('এই মোবাইলে provider registration আগেই আছে',409,{provider:dup});
 const p=await db.ambulanceProvider.create({data:{name:String(b.name).trim(),ownerName:b.ownerName||null,email:b.email||null,phone,district:b.district,address:b.address||null,tradeLicence:b.tradeLicence||null,source:b.source||'MARKETPLACE',hospitalId:b.hospitalId||null,status:'PENDING'}});
 return ok({provider:p,message:'Registration পেয়েছি — admin licence verify করলে live হবে। Provider ID সংরক্ষণ করুন।'},201);
}catch(e){return setup(e);}}
