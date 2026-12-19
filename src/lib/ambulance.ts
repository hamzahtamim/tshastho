
export const BD_DISTRICTS=["Bagerhat","Bandarban","Barguna","Barishal","Bhola","Bogura","Brahmanbaria","Chandpur","Chapainawabganj","Chattogram","Chuadanga","Cox's Bazar","Cumilla","Dhaka","Dinajpur","Faridpur","Feni","Gaibandha","Gazipur","Gopalganj","Habiganj","Jamalpur","Jashore","Jhalokathi","Jhenaidah","Joypurhat","Khagrachhari","Khulna","Kishoreganj","Kurigram","Kushtia","Lakshmipur","Lalmonirhat","Madaripur","Magura","Manikganj","Meherpur","Moulvibazar","Munshiganj","Mymensingh","Naogaon","Narail","Narayanganj","Narsingdi","Natore","Netrokona","Nilphamari","Noakhali","Pabna","Panchagarh","Patuakhali","Pirojpur","Rajbari","Rajshahi","Rangamati","Rangpur","Satkhira","Shariatpur","Sherpur","Sirajganj","Sunamganj","Sylhet","Tangail","Thakurgaon"];
export const AMB_TYPES=[
 {id:"BASIC",bn:"বেসিক / নন-এসি",en:"Basic / Non-AC",forBn:"স্থিতিশীল রোগী, কাছের যাত্রা",forEn:"Stable patient, short trip",equip:"Stretcher, first aid"},
 {id:"AC",bn:"এসি অ্যাম্বুলেন্স",en:"AC Ambulance",forBn:"স্থিতিশীল রোগী, গরম/লম্বা যাত্রা",forEn:"Stable patient, long/hot trip",equip:"AC, stretcher, oxygen"},
 {id:"OXYGEN",bn:"অক্সিজেন সাপোর্ট",en:"Oxygen Support",forBn:"শ্বাসকষ্ট, অক্সিজেন লাগবে",forEn:"Breathing difficulty, needs oxygen",equip:"Oxygen, pulse oximeter, attendant"},
 {id:"ALS",bn:"ALS",en:"ALS",forBn:"গুরুতর রোগী, মনিটরিং লাগবে",forEn:"Serious patient, monitoring needed",equip:"Cardiac monitor, suction, paramedic"},
 {id:"ICU",bn:"ICU / CCU",en:"ICU/CCU",forBn:"ক্রিটিক্যাল/হার্ট রোগী",forEn:"Critical / cardiac patient",equip:"Ventilator, monitor/defibrillator, trained crew"},
 {id:"NICU",bn:"NICU / PICU",en:"NICU/PICU",forBn:"নবজাতক/শিশু ক্রিটিক্যাল",forEn:"Newborn / critical child",equip:"Incubator, neonatal crew"},
 {id:"FREEZER",bn:"ফ্রিজার ভ্যান",en:"Freezer Van",forBn:"মরদেহ পরিবহন",forEn:"Deceased transport",equip:"Refrigeration"}];
export const TRIP_FLOW=["SEARCHING","ASSIGNED","ON_THE_WAY","ARRIVED","PATIENT_ONBOARD","REACHED","HANDOVER","COMPLETED"];
export const STATUS_LABEL:any={
 SEARCHING:{bn:"অ্যাম্বুলেন্স খোঁজা হচ্ছে",en:"Searching for ambulance"},
 ASSIGNED:{bn:"অ্যাম্বুলেন্স নিশ্চিত হয়েছে",en:"Ambulance confirmed"},
 ON_THE_WAY:{bn:"অ্যাম্বুলেন্স আসছে",en:"Ambulance on the way"},
 ARRIVED:{bn:"অ্যাম্বুলেন্স পৌঁছেছে",en:"Ambulance arrived"},
 PATIENT_ONBOARD:{bn:"রোগী তোলা হয়েছে",en:"Patient onboard"},
 REACHED:{bn:"গন্তব্যে পৌঁছেছে",en:"Reached destination"},
 HANDOVER:{bn:"হ্যান্ডওভার চলছে",en:"Handover in progress"},
 COMPLETED:{bn:"সম্পন্ন",en:"Completed"},
 CANCELLED:{bn:"বাতিল",en:"Cancelled"},
 NO_PROVIDER:{bn:"এখনো অ্যাম্বুলেন্স পাওয়া যায়নি",en:"No ambulance found yet"}};
export const DEFAULT_FARE_RULES=[
 {type:"BASIC",baseFare:800,includedKm:5,perKm:60,commissionRate:10},
 {type:"AC",baseFare:1200,includedKm:5,perKm:80,commissionRate:10},
 {type:"OXYGEN",baseFare:1500,includedKm:5,perKm:90,commissionRate:10},
 {type:"ALS",baseFare:3000,includedKm:5,perKm:130,commissionRate:10},
 {type:"ICU",baseFare:5000,includedKm:5,perKm:180,commissionRate:10},
 {type:"NICU",baseFare:5000,includedKm:5,perKm:180,commissionRate:10},
 {type:"FREEZER",baseFare:2000,includedKm:10,perKm:70,commissionRate:10}];
export function defaultRule(type:string){return DEFAULT_FARE_RULES.find(r=>r.type===type)||DEFAULT_FARE_RULES[0];}
export function fareEstimate(rule:any,km:number,type="BASIC"){
 const d=defaultRule(type);
 const base=Number(rule?.baseFare)>0?Number(rule.baseFare):d.baseFare;
 const inc=rule?.includedKm!=null&&Number(rule.includedKm)>=0?Number(rule.includedKm):d.includedKm;
 const per=Number(rule?.perKm)>0?Number(rule.perKm):d.perKm;
 const dist=Math.max(0,Number(km)||0);
 const extra=Math.max(0,dist-inc);
 let total=Math.round(base+extra*per);
 const cap=Number(rule?.govCap)||0; if(cap>0)total=Math.min(total,cap);
 return{baseFare:base,includedKm:inc,perKm:per,extraKm:Math.round(extra*10)/10,distanceKm:dist,total:Math.max(total,base),commissionRate:Number(rule?.commissionRate??d.commissionRate)};
}
export const bdt=(n:number)=>"\u2066\u09F3"+Math.round(n||0).toLocaleString("en-IN")+"\u2069";
export const normalizePhone=(p:any)=>{let s=String(p||"").replace(/[\s-]/g,"");if(s.startsWith("+880"))s="0"+s.slice(4);else if(s.startsWith("880"))s="0"+s.slice(3);return s;};
export const validBdPhone=(p:any)=>/^01[3-9]\d{8}$/.test(normalizePhone(p));
export const validName=(n:any)=>{const s=String(n||"").trim();return s.length>=3&&s.length<=80&&/[A-Za-z\u0980-\u09FF]/.test(s)&&!/^\d+$/.test(s);};
export function validateBooking(b:any){
 const errors:Record<string,string>={};
 if(!validName(b?.patientName))errors.patientName="সঠিক রোগীর নাম দিন (অন্তত ৩ অক্ষর) / Enter a valid patient name";
 if(!validBdPhone(b?.phone))errors.phone="সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ ডিজিট) / Enter a valid 11-digit mobile";
 if(!BD_DISTRICTS.includes(b?.pickupDistrict))errors.pickupDistrict="জেলা বাছাই করুন / Select district";
 if(String(b?.pickupAddress||"").trim().length<8)errors.pickupAddress="Pickup ঠিকানা বিস্তারিত দিন / Enter detailed pickup address";
 if(String(b?.destination||"").trim().length<3)errors.destination="কোন হাসপাতালে / গন্তব্য দিন / Enter destination hospital";
 if(b?.destinationDistrict&&!BD_DISTRICTS.includes(b.destinationDistrict))errors.destinationDistrict="সঠিক গন্তব্য জেলা বাছাই করুন";
 if(!AMB_TYPES.some(t=>t.id===b?.type))errors.type="অ্যাম্বুলেন্সের ধরন বাছাই করুন / Select ambulance type";
 const km=Number(b?.distanceKm);
 if(!Number.isFinite(km)||km<0.5||km>600)errors.distanceKm="আনুমানিক দূরত্ব দিন (0.5-600 km) / Enter distance 0.5-600 km";
 if(b?.scheduledAt){const t=new Date(b.scheduledAt).getTime();
  if(!Number.isFinite(t)||t<Date.now()-5*60000)errors.scheduledAt="সময় অতীতে হতে পারবে না / Time cannot be in the past";
  else if(t>Date.now()+30*86400000)errors.scheduledAt="৩০ দিনের বেশি আগাম বুকিং নয় / Booking max 30 days ahead";}
 // Onno jelay gele obastob kom distance diye fare komano jabe na
 if(!errors.distanceKm&&b?.destinationDistrict&&b.destinationDistrict!==b.pickupDistrict){
  const a=DISTRICT_COORDS[b.pickupDistrict],c=DISTRICT_COORDS[b.destinationDistrict];
  if(a&&c){const approx=roadKm(a[0],a[1],c[0],c[1]);if(km<approx*0.6)errors.distanceKm=`${b.pickupDistrict} → ${b.destinationDistrict} আনুমানিক ${approx} km — সঠিক দূরত্ব দিন / Approx ${approx} km — enter a realistic distance`;}}
 return errors;
}
/** Expiry date-er din shesh porjonto valid. */
export const expiryPassed=(d:any)=>{if(!d)return true;const t=new Date(d).getTime();return !Number.isFinite(t)||t+86400000<=Date.now();};
export const vehicleDocsValid=(v:any)=>!expiryPassed(v?.fitnessExpiry)&&!expiryPassed(v?.insuranceExpiry);
export const bookingCode=(id:string)=>"AMB-"+String(id||"").slice(-6).toUpperCase();
export const SEARCH_ESCALATE_SEC=60;
export const SEARCH_TIMEOUT_MIN=10;

/** District centroid (approx) — GPS nearest-district + distance estimate er jonno. */
export const DISTRICT_COORDS:Record<string,[number,number]>={Bagerhat:[22.65,89.79],Bandarban:[22.20,92.22],Barguna:[22.15,90.13],Barishal:[22.70,90.35],Bhola:[22.69,90.65],Bogura:[24.85,89.37],Brahmanbaria:[23.96,91.11],Chandpur:[23.23,90.66],Chapainawabganj:[24.60,88.28],Chattogram:[22.36,91.78],Chuadanga:[23.64,88.84],"Cox's Bazar":[21.45,91.97],Cumilla:[23.46,91.18],Dhaka:[23.81,90.41],Dinajpur:[25.63,88.64],Faridpur:[23.61,89.84],Feni:[23.02,91.40],Gaibandha:[25.33,89.54],Gazipur:[23.99,90.42],Gopalganj:[23.01,89.83],Habiganj:[24.37,91.42],Jamalpur:[24.94,89.94],Jashore:[23.17,89.21],Jhalokathi:[22.64,90.20],Jhenaidah:[23.54,89.17],Joypurhat:[25.10,89.03],Khagrachhari:[23.12,91.98],Khulna:[22.85,89.54],Kishoreganj:[24.43,90.78],Kurigram:[25.81,89.64],Kushtia:[23.90,89.12],Lakshmipur:[22.94,90.84],Lalmonirhat:[25.92,89.45],Madaripur:[23.16,90.19],Magura:[23.49,89.42],Manikganj:[23.86,90.01],Meherpur:[23.76,88.63],Moulvibazar:[24.48,91.78],Munshiganj:[23.54,90.53],Mymensingh:[24.75,90.40],Naogaon:[24.79,88.95],Narail:[23.17,89.51],Narayanganj:[23.62,90.50],Narsingdi:[23.92,90.72],Natore:[24.41,88.98],Netrokona:[24.88,90.73],Nilphamari:[25.93,88.86],Noakhali:[22.87,91.10],Pabna:[24.01,89.24],Panchagarh:[26.34,88.55],Patuakhali:[22.36,90.33],Pirojpur:[22.58,89.97],Rajbari:[23.76,89.64],Rajshahi:[24.37,88.60],Rangamati:[22.65,92.18],Rangpur:[25.74,89.28],Satkhira:[22.72,89.07],Shariatpur:[23.24,90.43],Sherpur:[25.02,90.02],Sirajganj:[24.45,89.71],Sunamganj:[25.07,91.40],Sylhet:[24.90,91.87],Tangail:[24.25,89.92],Thakurgaon:[26.03,88.46]};
export function haversineKm(aLat:number,aLng:number,bLat:number,bLng:number){const R=6371,dLa=(bLat-aLat)*Math.PI/180,dLo=(bLng-aLng)*Math.PI/180;const s=Math.sin(dLa/2)**2+Math.cos(aLat*Math.PI/180)*Math.cos(bLat*Math.PI/180)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(s));}
/** Road distance approx = straight line x 1.35 (Bangladesh road factor), min 0.5km. */
export function roadKm(aLat:number,aLng:number,bLat:number,bLng:number){return Math.max(0.5,Math.round(haversineKm(aLat,aLng,bLat,bLng)*1.35*10)/10);}
export function nearestDistrict(lat:number,lng:number){let best="",bd=1e9;for(const[d,[la,lo]]of Object.entries(DISTRICT_COORDS)){const km=haversineKm(lat,lng,la,lo);if(km<bd){bd=km;best=d;}}return{district:best,km:Math.round(bd)};}
export function etaMinutes(km:number){return Math.max(5,Math.round(km/28*60)+5);} // avg 28km/h + dispatch buffer
export const validLatLng=(lat:any,lng:any)=>Number.isFinite(Number(lat))&&Number.isFinite(Number(lng))&&Number(lat)>=20.5&&Number(lat)<=26.7&&Number(lng)>=88&&Number(lng)<=92.8;
export const mapsLink=(lat:any,lng:any)=>`https://www.google.com/maps?q=${lat},${lng}`;
