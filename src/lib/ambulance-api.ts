
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEFAULT_FARE_RULES } from '@/lib/ambulance';
export const db:any=prisma;
export const ok=(d:any,s=200)=>NextResponse.json({success:true,...d},{status:s});
export const err=(m:string,s=400,extra:any={})=>NextResponse.json({error:m,...extra},{status:s});
export function setup(e:any){if(e?.code==='P2021'||e?.code==='P2022'||/does not exist/i.test(String(e?.message)))return NextResponse.json({error:'Ambulance tables not set up. Run merge-ambulance-schema.mjs, prisma generate, prisma db push.',setupRequired:true},{status:503});console.error(e);return err('Server error',500);}
/** Seed: fare rules (sob type) + Tshastho Control Room provider. Fake vehicle seed hoy na — available list-e sudhu real verified online ambulance-i dekhabe. */
let seeded=false;
export async function ensureSeed(){
 if(seeded)return;
 try{
  const count=await db.ambulanceFareRule.count({where:{isActive:true}});
  if(count===0){for(const r of DEFAULT_FARE_RULES){await db.ambulanceFareRule.create({data:{...r,district:null,isActive:true}});}}
  const ctrl=await db.ambulanceProvider.findFirst({where:{source:'TSHASTHO_OWN'}});
  if(!ctrl)await db.ambulanceProvider.create({data:{name:'Tshastho Control Room',phone:'999',district:'Dhaka',source:'TSHASTHO_OWN',status:'APPROVED',verifiedAt:new Date()}});
  seeded=true;
 }catch(e){/* table na thakle setup() handle korbe */}
}
export async function fareRuleFor(type:string,district?:string){
 await ensureSeed();
 const rule=await db.ambulanceFareRule.findFirst({where:{type,isActive:true,OR:[...(district?[{district}]:[]),{district:null}]},orderBy:{district:'desc'}});
 return rule;
}
