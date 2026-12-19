import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEFAULT_PRICE_RULES } from '@/lib/home-care';
export const db:any=prisma;
export const ok=(d:any,s=200)=>NextResponse.json({success:true,...d},{status:s});
export const err=(m:string,s=400,extra:any={})=>NextResponse.json({error:m,...extra},{status:s});
export function setup(e:any){if(e?.code==='P2021'||e?.code==='P2022'||/does not exist/i.test(String(e?.message)))return NextResponse.json({error:'Home Care tables not set up. Run merge-home-care-schema.mjs, prisma generate, prisma db push.',setupRequired:true},{status:503});console.error(e);return err('Server error',500);}
/** Seed: price rules (sob service). Fake provider seed hoy na — available list-e sudhu real verified online provider-i dekhabe. */
let seeded=false;
export async function ensureSeed(){
 if(seeded)return;
 try{
  const count=await db.homeCarePriceRule.count({where:{isActive:true}});
  if(count===0){for(const r of DEFAULT_PRICE_RULES){await db.homeCarePriceRule.create({data:{...r,district:null,isActive:true}});}}
  seeded=true;
 }catch(e){/* table na thakle setup() handle korbe */}
}
export async function priceRuleFor(service:string,district?:string){
 await ensureSeed();
 return db.homeCarePriceRule.findFirst({where:{service,isActive:true,OR:[...(district?[{district}]:[]),{district:null}]},orderBy:{district:'desc'}});
}
export async function requireAdmin(){
 try{const {requireAuth}=await import('@/lib/auth/guards');const a:any=await requireAuth();
  if(a.error||!a.user)return null;const role=a.user.role||a.user.userRole;
  return ['SUPER_ADMIN','ADMIN'].includes(role)?a.user:null;}catch{return null;}
}
