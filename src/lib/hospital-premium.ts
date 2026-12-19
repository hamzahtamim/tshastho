export const fmtBDT=(n:number)=>'\u09F3'+Math.round(n||0).toLocaleString('en-IN');
export const billingLabel=(s:string)=>({PAID:'Paid',DUE:'Due',PARTIAL:'Partial',REFUNDED:'Refunded'} as any)[s]||s;
export const validPhone=(s:string)=>/^01[3-9]\d{8}$/.test((s||'').replace(/\D/g,'').slice(-11));
export const csv=(rows:any[][])=>rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');
export const kpi=(a:number,b:number)=>b?Math.round(a/b*100):0;
