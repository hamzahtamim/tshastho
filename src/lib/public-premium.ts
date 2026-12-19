// Public premium helpers: junk specialty hide, Rx-required detection, copy spacing.
const JUNK=/^(test|demo|sample|unknown|n\/?a|none|other|general|doctor|specialist|inferred|provisional|verify|unverified|pending|xxx+|asdf|abc|xyz|tbd|-+|\.+)$/i;
export function isJunkSpecialty(s?:string|null){const v=(s||"").trim();return !v||v.length<3||JUNK.test(v)||/inferred|provisional|verify/i.test(v)||!/[a-zA-Z\u0980-\u09FF]{3,}/.test(v);}
export function cleanSpecialty(s?:string|null){return isJunkSpecialty(s)?"":fixSpacing(String(s));}
export function fixSpacing(s:string){return s.replace(/\s+/g," ").replace(/\s+([,.;:!?])/g,"$1").replace(/([a-z])([A-Z])/g,"$1 $2").trim();}
const RX=/tramadol|tapentadol|codeine|morphine|pethidine|fentanyl|oxycodone|diazepam|clonazepam|alprazolam|lorazepam|zolpidem|pregabalin|gabapentin|amoxicillin|ampicillin|azithromycin|cefadroxil|cefaclor|cefdinir|cefpodoxime|ceftazidime|cefepime|cefixime|ceftriaxone|cefuroxime|cephalexin|ciprofloxacin|levofloxacin|moxifloxacin|metronidazole|doxycycline|tetracycline|clarithromycin|erythromycin|gentamicin|amikacin|meropenem|imipenem|vancomycin|linezolid|nitrofurantoin|co-?amoxiclav|flucloxacillin|cloxacillin|penicillin|sulfamethoxazole|trimethoprim|isoniazid|rifampicin|ethambutol|pyrazinamide|antibiotic/i;
export function needsRx(name?:string|null,generic?:string|null,flag?:boolean|null){return !!flag||RX.test(`${name||""} ${generic||""}`);}

export function cleanText(s?:string|null){return fixSpacing(String(s||"").replace(/Â+/g," ").replace(/Ã¢/g,"").replace(/â€™/g,"’").replace(/â€“/g,"–").replace(/\s*\+\s*/g," + "));}
export function rxLabel(bn=false){return bn?"প্রেসক্রিপশন লাগবে":"Rx required";}
export function isTestRecord(name?:string|null){return /^(dr\.?\s*)?(doctor|test|demo|sample)\b/i.test(String(name||"").trim());}
