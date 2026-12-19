// Single source of truth for doctor SEO text, fee display, canonical
// specialty/district slugs, KYC bookability and profile strength.
// Used by: profile metadata/JSON-LD (doctors/[id]/layout), sitemap,
// specialty/district landing pages, public doctors APIs, doctor panel.
//
// KYC RULE (one rule everywhere): a claimed doctor is publicly bookable
// ONLY when verificationStatus === "VERIFIED" (KYC approved by admin).
// PENDING / UNDER_REVIEW / REJECTED claimed doctors stay visible as a
// directory-style profile but expose no fee, no booking phone, no slots,
// no ReserveAction and no new reviews. Unclaimed listings likewise.
// Fee rule (mirrors /api/appointments/book, minus per-slot override):
//   online = onlineFee || consultationFee
//   inPerson = primary chamber defaultFee || offlineFee || consultationFee
export const SITE_BASE = "https://tshastho.com";
export const HOTLINE = process.env.NEXT_PUBLIC_HOTLINE || "01737326555";

export const PUBLIC_DOCTOR_WHERE = {
  OR: [
    { claimStatus: { in: ["UNCLAIMED", "PENDING"] as any } },
    { user: { isActive: true, role: "DOCTOR" as any } },
  ],
};

export function isClaimedDoctor(d: any): boolean {
  return d?.claimStatus === "CLAIMED" && !!d?.userId;
}

/** Publicly bookable = claimed AND KYC approved. Nothing else books. */
export function isBookableDoctor(d: any): boolean {
  return isClaimedDoctor(d) && d?.verificationStatus === "VERIFIED";
}

export function kycStatus(d: any): string {
  return String(d?.verificationStatus || "PENDING").toUpperCase();
}

export function cleanDoctorName(raw: string | null | undefined): string {
  let n = String(raw || "").replace(/\s+/g, " ").trim();
  // Strip repeated honorifics: "Dr. Dr. X" / "Prof. Dr. X" -> "X"
  // (display adds exactly one "Dr. " back; no more "Dr. Dr.").
  for (let i = 0; i < 4; i++) {
    const next = n.replace(/^(prof\.?|dr\.?|professor|অধ্যাপক|ডা\.?|ডাক্তার)\s+/i, "").trim();
    if (next === n) break;
    n = next;
  }
  return n || "Doctor";
}

const JUNK_NAME = /^(doctor|test|demo|sample|dummy|fake|unknown|admin|user|patient|asdf|xyz|lorem|name|none|na|n\/a)$/i;
export function isJunkDoctorName(d: any): boolean {
  const n = cleanDoctorName(d?.user?.name || d?.fullName || d?.displayName);
  return JUNK_NAME.test(n) || /\b(test|demo|dummy|sample)\b/i.test(n);
}

export function doctorDisplayName(d: any): string {
  return "Dr. " + cleanDoctorName(d?.user?.name || d?.fullName || d?.displayName);
}

export function slugify(s: string | null | undefined): string {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const normKey = (s: string | null | undefined) =>
  String(s || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

// ---------------------------------------------------------------------
// Canonical specialties. Raw DB values are messy ("Medicine Specialist",
// "Internal Medicine", "Cardiologist", "Skin & VD"...). Every alias maps
// to ONE slug so /doctors/specialty/medicine is the only medicine page
// (medicine-specialist / internal-medicine resolve to it, counts merge,
// sitemap emits it once).
// slug -> [English label, Bangla label, ...aliases]
const SPECIALTIES: Record<string, [string, string, ...string[]]> = {
  medicine: ["Medicine", "মেডিসিন", "medicine specialist", "internal medicine", "general medicine", "physician", "medicine doctor"],
  cardiology: ["Cardiology", "কার্ডিওলজি (হৃদরোগ)", "cardiologist", "heart specialist", "cardiac specialist"],
  "cardiovascular-surgery": ["Cardiovascular Surgery", "কার্ডিওভাসকুলার সার্জারি", "cardiac surgery", "cardiothoracic surgery"],
  dermatology: ["Dermatology", "চর্ম ও যৌন রোগ", "dermatologist", "skin and vd", "skin specialist", "skin"],
  gynecology: ["Gynecology & Obstetrics", "গাইনী ও প্রসূতি", "gynaecology", "gynecologist", "gynaecologist", "gynaecology and obstetrics", "gynecology and obstetrics", "obstetrics and gynecology", "obstetrics", "obs and gynae", "gynae"],
  pediatrics: ["Pediatrics", "শিশু রোগ", "paediatrics", "pediatrician", "paediatrician", "child specialist", "child"],
  orthopedics: ["Orthopedics", "অর্থোপেডিকস (হাড় ও জোড়া)", "orthopaedics", "orthopedic surgeon", "orthopaedic surgeon", "orthopedic", "orthopaedic"],
  neurology: ["Neurology", "নিউরোলজি (স্নায়ু রোগ)", "neurologist"],
  neurosurgery: ["Neurosurgery", "নিউরোসার্জারি", "neurosurgeon"],
  gastroenterology: ["Gastroenterology", "গ্যাস্ট্রোএন্টারোলজি (পরিপাকতন্ত্র)", "gastroenterologist"],
  hepatology: ["Hepatology", "হেপাটোলজি (লিভার)", "hepatologist", "liver specialist"],
  nephrology: ["Nephrology", "নেফ্রোলজি (কিডনি)", "nephrologist", "kidney specialist"],
  urology: ["Urology", "ইউরোলজি", "urologist"],
  endocrinology: ["Endocrinology", "এন্ডোক্রিনোলজি (হরমোন ও ডায়াবেটিস)", "endocrinologist", "hormone specialist"],
  diabetology: ["Diabetology", "ডায়াবেটিস", "diabetologist", "diabetes specialist", "diabetes"],
  psychiatry: ["Psychiatry", "মানসিক রোগ", "psychiatrist", "mental health"],
  ophthalmology: ["Ophthalmology", "চক্ষু রোগ", "ophthalmologist", "eye specialist", "eye"],
  ent: ["ENT", "নাক-কান-গলা (ENT)", "ear nose throat", "ent specialist", "otolaryngology"],
  dentistry: ["Dentistry", "দন্ত চিকিৎসা", "dental", "dentist", "dental surgeon", "dental surgery"],
  "general-surgery": ["General Surgery", "জেনারেল সার্জারি", "surgery", "surgeon", "general surgeon"],
  oncology: ["Oncology", "ক্যান্সার (অনকোলজি)", "oncologist", "cancer specialist"],
  pulmonology: ["Pulmonology", "বক্ষব্যাধি (ফুসফুস)", "respiratory medicine", "pulmonologist", "chest specialist", "chest medicine"],
  rheumatology: ["Rheumatology", "বাত রোগ (রিউমাটোলজি)", "rheumatologist"],
  hematology: ["Hematology", "হেমাটোলজি (রক্ত রোগ)", "haematology", "hematologist", "haematologist"],
  radiology: ["Radiology", "রেডিওলজি", "radiologist", "imaging"],
  anesthesia: ["Anesthesia", "অ্যানেস্থেশিয়া", "anaesthesia", "anesthesiologist", "anaesthetist"],
  physiotherapy: ["Physiotherapy", "ফিজিওথেরাপি", "physiotherapist", "physical therapy"],
  nutrition: ["Nutrition", "পুষ্টি", "nutritionist", "dietitian", "dietician"],
  "physical-medicine": ["Physical Medicine", "ফিজিক্যাল মেডিসিন", "physical medicine and rehabilitation", "pmr"],
  "family-medicine": ["Family Medicine", "ফ্যামিলি মেডিসিন", "general physician", "gp", "general practitioner"],
  "emergency-medicine": ["Emergency Medicine", "জরুরি চিকিৎসা", "emergency"],
  pathology: ["Pathology", "প্যাথলজি", "pathologist"],
  microbiology: ["Microbiology", "মাইক্রোবায়োলজি", "microbiologist"],
  biochemistry: ["Biochemistry", "বায়োকেমিস্ট্রি", "biochemist"],
  pharmacology: ["Pharmacology", "ফার্মাকোলজি", "pharmacologist"],
  "community-medicine": ["Community Medicine", "কমিউনিটি মেডিসিন", "public health"],
  "forensic-medicine": ["Forensic Medicine", "ফরেনসিক মেডিসিন", "forensic"],
  "plastic-surgery": ["Plastic Surgery", "প্লাস্টিক সার্জারি", "plastic surgeon"],
  "pediatric-surgery": ["Pediatric Surgery", "শিশু সার্জারি", "paediatric surgery", "child surgeon"],
  "colorectal-surgery": ["Colorectal Surgery", "কোলোরেক্টাল সার্জারি", "colorectal surgeon"],
  "vascular-surgery": ["Vascular Surgery", "ভাস্কুলার সার্জারি", "vascular surgeon"],
  "thoracic-surgery": ["Thoracic Surgery", "থোরাসিক সার্জারি", "thoracic surgeon"],
  "laparoscopic-surgery": ["Laparoscopic Surgery", "ল্যাপারোস্কোপিক সার্জারি", "general laparoscopic surgery", "laparoscopic surgeon"],
  "breast-surgery": ["Breast Surgery", "ব্রেস্ট সার্জারি", "breast specialist"],
  "burn-plastic-surgery": ["Burn & Plastic Surgery", "বার্ন ও প্লাস্টিক সার্জারি", "burn and plastic surgery"],
  "hand-surgery": ["Hand Surgery", "হ্যান্ড সার্জারি"],
  "spine-surgery": ["Spine Surgery", "স্পাইন সার্জারি", "spine specialist"],
  "infertility": ["Infertility", "বন্ধ্যাত্ব", "fertility specialist", "ivf"],
  "sexual-medicine": ["Sexual Medicine", "যৌন রোগ", "sex specialist"],
  "geriatrics": ["Geriatrics", "বার্ধক্য রোগ", "geriatrician"],
  "palliative-care": ["Palliative Care", "প্যালিয়েটিভ কেয়ার"],
  "sports-medicine": ["Sports Medicine", "স্পোর্টস মেডিসিন"],
  "sleep-medicine": ["Sleep Medicine", "স্লিপ মেডিসিন"],
  "pain-medicine": ["Pain Medicine", "ব্যথা চিকিৎসা", "pain specialist"],
  "allergy": ["Allergy", "অ্যালার্জি", "allergist", "asthma specialist"],
  "infectious-disease": ["Infectious Disease", "সংক্রামক রোগ", "infectious diseases"],
  "medical-oncology": ["Medical Oncology", "মেডিকেল অনকোলজি"],
  "surgical-oncology": ["Surgical Oncology", "সার্জিক্যাল অনকোলজি"],
  "gynecologic-oncology": ["Gynecologic Oncology", "গাইনী অনকোলজি"],
  "neonatology": ["Neonatology", "নবজাতক", "neonatologist", "newborn specialist"],
  "pediatric-cardiology": ["Pediatric Cardiology", "শিশু কার্ডিওলজি"],
  "pediatric-neurology": ["Pediatric Neurology", "শিশু নিউরোলজি"],
  "pediatric-nephrology": ["Pediatric Nephrology", "শিশু নেফ্রোলজি"],
  "interventional-cardiology": ["Interventional Cardiology", "ইন্টারভেনশনাল কার্ডিওলজি"],
  "electrophysiology": ["Electrophysiology", "ইলেক্ট্রোফিজিওলজি"],
  "nuclear-medicine": ["Nuclear Medicine", "নিউক্লিয়ার মেডিসিন"],
  "transfusion-medicine": ["Transfusion Medicine", "ট্রান্সফিউশন মেডিসিন"],
  "oral-maxillofacial-surgery": ["Oral & Maxillofacial Surgery", "ওরাল সার্জারি", "oral and maxillofacial surgery", "maxillofacial surgeon"],
  "orthodontics": ["Orthodontics", "অর্থোডন্টিকস", "orthodontist"],
  "prosthodontics": ["Prosthodontics", "প্রস্থোডন্টিকস"],
  "conservative-dentistry": ["Conservative Dentistry", "কনজারভেটিভ ডেন্টিস্ট্রি"],
  "homeopathy": ["Homeopathy", "হোমিওপ্যাথি", "homeopath"],
  "ayurveda": ["Ayurveda", "আয়ুর্বেদ", "ayurvedic"],
  "unani": ["Unani", "ইউনানি"],
  "acupuncture": ["Acupuncture", "আকুপাংচার"],
};

const SPECIALTY_ALIAS = new Map<string, string>();
for (const [slug, [label, , ...aliases]] of Object.entries(SPECIALTIES)) {
  SPECIALTY_ALIAS.set(normKey(label), slug);
  SPECIALTY_ALIAS.set(normKey(slug), slug);
  for (const a of aliases) SPECIALTY_ALIAS.set(normKey(a), slug);
}

const JUNK_SPECIALTY = new Set([
  "doctor", "specialist", "general", "test", "demo", "sample", "dummy",
  "fake", "unknown", "na", "n a", "none", "other", "misc", "xyz", "asdf",
  "doctor specialist", "medical", "health", "clinic", "hospital",
  "patient", "admin", "user", "name", "lorem", "specialty", "department",
  "not specified", "specialty not specified", "specialty not confirmed",
  "not confirmed", "unspecified", "unknown specialty", "no specialty",
  "general doctor", "mbbs", "bds", "fcps", "md", "ms", "consultant",
  "senior consultant", "assistant professor", "associate professor",
  "professor", "registrar", "medical officer", "resident", "trainee",
]);

export interface CanonicalTerm { slug: string; label: string; bn: string; junk: boolean }

export function canonicalSpecialty(raw: string | null | undefined): CanonicalTerm {
  const key = normKey(raw);
  const junk =
    !key || key.length < 3 || JUNK_SPECIALTY.has(key) ||
    /\b(test|demo|dummy|sample|fake|lorem)\b/.test(key) ||
    !/[a-z]/.test(key) || /^(.)\1+$/.test(key.replace(/ /g, ""));
  const slug = SPECIALTY_ALIAS.get(key);
  if (slug) {
    const [label, bn] = SPECIALTIES[slug];
    return { slug, label, bn, junk: false };
  }
  const label = String(raw || "").trim().replace(/\s+/g, " ");
  // Whitelist: canonical map-e na thaka specialty taxonomy page/sitemap-e
  // jabe na (junk/typo/degree/designation alada page hoye jeto). Profile-e
  // label dekhano jabe, kintu indexable landing hobe na.
  return { slug: slugify(label), label, bn: label, junk: true };
}

/** All raw spellings that mean this canonical specialty (for DB matching). */
export function specialtyVariants(slug: string): string[] {
  const entry = SPECIALTIES[slug];
  if (!entry) return [];
  const [label, , ...aliases] = entry;
  return Array.from(new Set([label, slug.replace(/-/g, " "), ...aliases]));
}

// Canonical districts (old/new spellings merge to one slug).
const DISTRICT_ALIAS: Record<string, [string, string]> = {
  chittagong: ["chattogram", "Chattogram"], barisal: ["barishal", "Barishal"],
  comilla: ["cumilla", "Cumilla"], bogra: ["bogura", "Bogura"],
  jessore: ["jashore", "Jashore"], "cox bazar": ["coxs-bazar", "Cox's Bazar"],
  "coxs bazar": ["coxs-bazar", "Cox's Bazar"], "cox s bazar": ["coxs-bazar", "Cox's Bazar"],
};
const DISTRICT_BN: Record<string, string> = {
  dhaka: "ঢাকা", chattogram: "চট্টগ্রাম", khulna: "খুলনা", rajshahi: "রাজশাহী",
  sylhet: "সিলেট", barishal: "বরিশাল", rangpur: "রংপুর", mymensingh: "ময়মনসিংহ",
  cumilla: "কুমিল্লা", narayanganj: "নারায়ণগঞ্জ", gazipur: "গাজীপুর",
  bogura: "বগুড়া", jashore: "যশোর", "coxs-bazar": "কক্সবাজার", tangail: "টাঙ্গাইল",
  pabna: "পাবনা", dinajpur: "দিনাজপুর", kushtia: "কুষ্টিয়া", faridpur: "ফরিদপুর",
  noakhali: "নোয়াখালী", feni: "ফেনী", brahmanbaria: "ব্রাহ্মণবাড়িয়া",
  jhenaidah: "ঝিনাইদহ", sirajganj: "সিরাজগঞ্জ", jamalpur: "জামালপুর",
  naogaon: "নওগাঁ", satkhira: "সাতক্ষীরা", sherpur: "শেরপুর",
};

export function canonicalDistrict(raw: string | null | undefined): CanonicalTerm {
  const key = normKey(raw);
  const junk =
    !key || key.length < 3 || JUNK_SPECIALTY.has(key) ||
    /\b(test|demo|dummy|sample|fake|lorem|division|not specified|unknown)\b/.test(key) || !/[a-z]/.test(key);
  const alias = DISTRICT_ALIAS[key];
  const slug = alias ? alias[0] : slugify(raw);
  const label = alias ? alias[1] : String(raw || "").trim().replace(/\s+/g, " ");
  return { slug, label, bn: DISTRICT_BN[slug] || label, junk: junk || !slug };
}

export function districtVariants(slug: string): string[] {
  const out = new Set<string>([slug.replace(/-/g, " ")]);
  for (const [k, [s, label]] of Object.entries(DISTRICT_ALIAS)) {
    if (s === slug) { out.add(k); out.add(label); }
  }
  return Array.from(out);
}

export function specialtyBn(specialty: string | null | undefined): string {
  if (!specialty) return "";
  return canonicalSpecialty(specialty).bn;
}
export function districtBn(district: string | null | undefined): string {
  if (!district) return "";
  return canonicalDistrict(district).bn;
}

/**
 * A doctor's district for SEO landing pages: the profile district when it
 * is a real place, otherwise the city of the primary active chamber
 * (then any active chamber). Directory rows often have district = null
 * while their chamber city is filled in; without this fallback those
 * doctors vanish from /doctors/district/<slug> even though the
 * /doctors?city= filter (which also matches chambers) finds them.
 * Returns null when neither source names a real district. A valid
 * profile district always wins — chambers in other districts do not
 * pull the doctor into extra district pages.
 */
export function doctorDistrictTerm(d: any): CanonicalTerm | null {
  const own = canonicalDistrict(d?.district);
  if (!own.junk && own.slug) return own;
  const chambers: any[] = (Array.isArray(d?.chambers) ? d.chambers : [])
    .filter((c: any) => c?.isActive !== false);
  const ordered = [
    ...chambers.filter((c: any) => c?.isPrimary),
    ...chambers.filter((c: any) => !c?.isPrimary),
  ];
  for (const c of ordered) {
    const term = canonicalDistrict(c?.city || c?.district || c?.area);
    if (!term.junk && term.slug) return term;
  }
  return null;
}

/** True when the district above came from a chamber, not the profile. */
export function districtIsChamberFallback(d: any): boolean {
  const own = canonicalDistrict(d?.district);
  return (own.junk || !own.slug) && !!doctorDistrictTerm(d);
}

export type DoctorLandingKind = "specialty" | "district";

/**
 * Append/replace ?page= on a path while preserving every other query
 * param already there (utm_*, ref, filter params...). Page 1 is the
 * bare canonical URL — no ?page=1 duplicate.
 */
export function withPageQuery(
  path: string,
  query?: string | URLSearchParams | Record<string, string | string[] | undefined>,
  page?: number,
): string {
  const params = new URLSearchParams();
  if (typeof query === "string") {
    for (const [k, v] of new URLSearchParams(query.replace(/^\?/, ""))) params.append(k, v);
  } else if (query instanceof URLSearchParams) {
    for (const [k, v] of query) params.append(k, v);
  } else if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined) continue;
      for (const one of Array.isArray(v) ? v : [v]) params.append(k, one);
    }
  }
  params.delete("page");
  const n = Math.floor(Number(page)) || 1;
  if (n > 1) params.set("page", String(n));
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

/**
 * Canonical SEO landing URL for a raw specialty/district filter value
 * ("Medicine Specialist" -> /doctors/specialty/medicine, "Chittagong"
 * -> /doctors/district/chattogram), preserving the pagination query.
 * Null for junk/empty values, which must never get a landing link.
 */
export function doctorLandingPath(
  kind: DoctorLandingKind,
  raw: string | null | undefined,
  opts: { page?: number; query?: string | URLSearchParams } = {},
): string | null {
  const term = kind === "specialty" ? canonicalSpecialty(raw) : canonicalDistrict(raw);
  if (term.junk || !term.slug) return null;
  return withPageQuery(`/doctors/${kind}/${term.slug}`, opts.query, opts.page);
}

export function specialtyLandingPath(
  raw: string | null | undefined,
  opts: { page?: number; query?: string | URLSearchParams } = {},
): string | null {
  return doctorLandingPath("specialty", raw, opts);
}

export function districtLandingPath(
  raw: string | null | undefined,
  opts: { page?: number; query?: string | URLSearchParams } = {},
): string | null {
  return doctorLandingPath("district", raw, opts);
}

export interface DoctorFees {
  online: number | null;
  inPerson: number | null;
  display: number | null;
  label: string | null;
}

const pos = (v: any): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

export function resolveDoctorFees(d: any): DoctorFees {
  // Fee is a booking promise: only KYC-approved bookable doctors show one.
  if (!isBookableDoctor(d)) return { online: null, inPerson: null, display: null, label: null };
  const base = pos(d?.consultationFee);
  const chambers: any[] = Array.isArray(d?.chambers) ? d.chambers : [];
  const primary = chambers.find((c) => c?.isPrimary && c?.isActive !== false) || chambers[0];
  const online = d?.onlineAvailable === false ? null : pos(d?.onlineFee) ?? base;
  const inPerson =
    d?.inPersonAvailable === false
      ? null
      : pos(primary?.defaultFee) ?? pos(d?.offlineFee) ?? base;
  const display = inPerson ?? online;
  const label =
    inPerson && online && inPerson !== online
      ? `৳${inPerson} (চেম্বার) · ৳${online} (ভিডিও)`
      : display
        ? `৳${display}`
        : null;
  return { online, inPerson, display, label };
}

/**
 * Normalise a doctor row for public APIs so every surface reads the same
 * numbers and the same bookability. NOTE: `isClaimed` is deliberately set
 * to the BOOKABLE value for public payloads — existing list/profile UI
 * keys its booking CTA, fee and review button off isClaimed, so a claimed
 * but KYC-unapproved doctor must read false there or patients get a
 * booking button that cannot book. The true claim state stays available
 * as `isClaimedReal` + `claimStatus`, bookability as `isBookable`.
 * Internal verificationStatus is not exposed publicly.
 */
export function withConsistentFees<T extends Record<string, any>>(d: T): T {
  const fees = resolveDoctorFees(d);
  const bookable = isBookableDoctor(d);
  const { verificationStatus: _hidden, ...rest } = d as any;
  return {
    ...rest,
    consultationFee: fees.display,
    onlineFee: fees.online,
    offlineFee: fees.inPerson,
    fees,
    feeLabel: fees.label,
    isBookable: bookable,
    isClaimedReal: isClaimedDoctor(d),
    isClaimed: bookable,
    bookingStatus: bookable ? "BOOKABLE" : isClaimedDoctor(d) ? "UNAVAILABLE" : "DIRECTORY",
  };
}

export function doctorArea(d: any): string {
  const chambers: any[] = Array.isArray(d?.chambers) ? d.chambers : [];
  const primary = chambers.find((c) => c?.isPrimary && c?.isActive !== false) || chambers[0];
  return String(primary?.area || primary?.city || d?.district || "").trim();
}

/**
 * The specialty a profile is titled/linked by: the primary `specialty`
 * column when usable, otherwise the specialties relation (isPrimary
 * first, then first non-junk). Without this, a doctor whose specialty
 * lives only in the relation got a title with NO specialty and no
 * specialty breadcrumb/nav link, while the landing pages counted them.
 */
export function doctorPrimarySpecialty(d: any): CanonicalTerm {
  const main = canonicalSpecialty(d?.specialty);
  if (!main.junk) return main;
  const rel: any[] = Array.isArray(d?.specialties) ? d.specialties : [];
  const ordered = [...rel].sort(
    (a, b) => Number(b?.isPrimary === true) - Number(a?.isPrimary === true)
  );
  for (const s of ordered) {
    const term = canonicalSpecialty(s?.name);
    if (!term.junk) return term;
  }
  return main;
}

/**
 * Title place segment: chamber area/city AND district when they differ
 * ("Dhanmondi, ঢাকা (Dhaka)"), district alone as "ঢাকা, Dhaka", area
 * alone when there is no usable district. doctorArea() alone dropped
 * the district whenever an area existed, so "…doctor in Dhaka" searches
 * never matched the title. District falls back to the primary chamber
 * city via doctorDistrictTerm. `label` is the English place for
 * description/keywords ("Dhanmondi, Dhaka"); `segment` is the
 * Bangla+English title form. Both empty when no real place is known —
 * never invented.
 */
export function doctorPlace(d: any): { segment: string; label: string; area: string; district: CanonicalTerm | null } {
  const chambers: any[] = Array.isArray(d?.chambers) ? d.chambers : [];
  const primary = chambers.find((c) => c?.isPrimary && c?.isActive !== false) || chambers[0];
  const area = String(primary?.area || primary?.city || "").trim();
  const district = doctorDistrictTerm(d);
  const areaTerm = area ? canonicalDistrict(area) : null;
  const areaUsable = !!area && !(areaTerm && areaTerm.junk);
  const areaIsDistrict =
    !!district && !!areaTerm &&
    (areaTerm.slug === district.slug || normKey(area) === normKey(district.label));
  if (district && areaUsable && !areaIsDistrict) {
    const bnPart = district.bn !== district.label ? `${district.bn} (${district.label})` : district.label;
    return { segment: `${area}, ${bnPart}`, label: `${area}, ${district.label}`, area, district };
  }
  if (district) {
    return {
      segment: district.bn !== district.label ? `${district.bn}, ${district.label}` : district.label,
      label: district.label,
      area: areaUsable ? area : "",
      district,
    };
  }
  if (areaUsable) return { segment: area, label: area, area, district: null };
  return { segment: "", label: "", area: "", district: null };
}

// Join title segments dropping exact/parenthetical duplicates
// ("ENT — নাক-কান-গলা (ENT)", "Medicine — Medicine", "Dhaka, Dhaka").
function dedupeSegments(parts: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of parts) {
    const part = raw.replace(/\s+/g, " ").trim();
    if (!part) continue;
    const key = part.toLowerCase().replace(/\([^)]*\)/g, "").replace(/[^a-z0-9\u0980-\u09ff]+/g, " ").trim();
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    out.push(part);
  }
  return out;
}

export function doctorTitle(d: any): string {
  // Title contract: Name | Specialty (Bangla — English) | Place | tail.
  // Name, specialty and place are never dropped to fit a length budget —
  // they are what patients search ("Dr. X cardiologist Dhanmondi Dhaka").
  const name = doctorDisplayName(d);
  const spec = doctorPrimarySpecialty(d);
  const place = doctorPlace(d);
  const bookable = isBookableDoctor(d);
  const specFull = spec.junk
    ? ""
    : spec.bn !== spec.label && !spec.bn.includes(spec.label)
      ? `${spec.bn} — ${spec.label}`
      : spec.bn;
  const build = (specPart: string, tail: string) =>
    `${dedupeSegments([name, specPart, place.segment]).join(" | ")} | ${tail}`;
  let title = build(specFull, bookable ? "অ্যাপয়েন্টমেন্ট বুক করুন | Tshastho" : "Tshastho");
  if (title.length > 115 && bookable) {
    // Drop the booking tail first — the English specialty label is worth
    // more in search than the tail. Name/specialty/place/brand stay.
    title = build(specFull, "Tshastho");
  }
  if (title.length > 115 && specFull && spec.bn !== specFull) {
    // Still long: shorten the specialty to its Bangla label, never place.
    title = build(spec.bn, "Tshastho");
  }
  return title;
}

export function doctorDescription(d: any): string {
  const name = doctorDisplayName(d);
  const spec = doctorPrimarySpecialty(d);
  const place = doctorPlace(d);
  const area = place.label;
  const bookable = isBookableDoctor(d);
  const fees = resolveDoctorFees(d);
  const bits: string[] = [];
  const specText = spec.junk ? "ডাক্তার" : `${spec.bn}${spec.bn !== spec.label ? ` (${spec.label})` : ""} বিশেষজ্ঞ`;
  bits.push(
    `${name}${d?.degrees ? ` (${String(d.degrees).trim()})` : ""} — ${specText}${place.segment ? `, ${place.segment}` : ""}।`
  );
  if (Number(d?.experience) > 0) bits.push(`${Number(d.experience)} বছরের অভিজ্ঞতা।`);
  if (d?.hospitalAffiliation) bits.push(String(d.hospitalAffiliation).trim() + "।");
  if (bookable && fees.label) bits.push(`ভিজিট ফি ${fees.label}।`);
  bits.push(
    bookable
      ? `Tshastho-তে অনলাইনে অ্যাপয়েন্টমেন্ট বুক করুন — ভিডিও ও চেম্বার দুটোই। Book an appointment with ${name}${spec.junk ? "" : `, ${spec.label}`}${area ? ` in ${area}` : ""}, on Tshastho. হটলাইন: ${HOTLINE}`
      : `${name}${spec.junk ? "" : `, ${spec.label}`}${area ? ` in ${area}` : ""} — profile on Tshastho. হটলাইন: ${HOTLINE}`
  );
  const text = bits.join(" ").replace(/\s+/g, " ").trim();
  // Trim on a word boundary — never cut the hotline/brand mid-token.
  return text.length > 320 ? text.slice(0, 320).replace(/\s+\S*$/, "").trim() : text;
}

export function doctorKeywords(d: any): string[] {
  const name = doctorDisplayName(d);
  const spec = doctorPrimarySpecialty(d);
  const place = doctorPlace(d);
  return Array.from(
    new Set(
      [
        name,
        !spec.junk && `${name} ${spec.label}`,
        !spec.junk && `${spec.label} doctor Bangladesh`,
        !spec.junk && `${spec.bn} ডাক্তার`,
        place.area && !spec.junk && `${spec.label} doctor in ${place.area}`,
        place.district && !spec.junk && `${spec.label} doctor in ${place.district.label}`,
        place.district && `ডাক্তার ${place.district.bn}`,
        place.area && `ডাক্তার ${place.area}`,
        "online doctor Bangladesh",
        "অনলাইন ডাক্তার",
        "Tshastho",
      ].filter(Boolean) as string[]
    )
  );
}

// ---------------------------------------------------------------------
// Profile strength: ONE weighted checklist (sums to 100) shared by the
// doctor profile page and /api/doctor/update-profile, so the % can never
// differ between surfaces. Points only for real, usable data: a "0" fee,
// whitespace bio, junk specialty or a REJECTED document earns nothing,
// and KYC approval itself is part of strength (100% is impossible while
// KYC is pending/rejected — that was the old calc's lie).
export interface ProfileStrengthItem { key: string; label: string; points: number; done: boolean }
export function profileStrength(d: any, counts: {
  qualifications?: number; experiences?: number; specialties?: number;
  documents?: { type?: string; status?: string }[];
} = {}): { percent: number; earned: number; items: ProfileStrengthItem[]; missing: ProfileStrengthItem[] } {
  const text = (v: any, min = 2) => String(v || "").trim().length >= min;
  const docs = counts.documents || (Array.isArray(d?.documents) ? d.documents : []);
  const hasKycDoc = docs.some(
    (x: any) => ["LICENSE", "NID"].includes(String(x?.type || "").toUpperCase()) &&
      String(x?.status || "").toUpperCase() !== "REJECTED"
  );
  const fee = pos(d?.offlineFee) ?? pos(d?.onlineFee) ?? pos(d?.consultationFee);
  const items: ProfileStrengthItem[] = [
    { key: "photo", label: "প্রোফাইল ছবি", points: 10, done: !!(d?.photoUrl || d?.user?.avatarUrl || d?.avatarUrl) },
    { key: "specialty", label: "সঠিক Specialty", points: 8, done: !doctorPrimarySpecialty(d).junk },
    { key: "degrees", label: "Degree / Qualification", points: 10, done: text(d?.degrees) || (counts.qualifications || 0) > 0 },
    { key: "experience", label: "অভিজ্ঞতা (বছর)", points: 6, done: Number(d?.experience) > 0 },
    { key: "bio", label: "Bio (কমপক্ষে ৪০ অক্ষর)", points: 8, done: text(d?.bio, 40) },
    { key: "chamber", label: "Chamber ঠিকানা / জেলা", points: 8, done: text(d?.chamberAddress) || text(d?.district) },
    { key: "fee", label: "ভিজিট ফি", points: 8, done: !!fee },
    { key: "services", label: "Services", points: 5, done: text(d?.services) },
    { key: "hospital", label: "Hospital affiliation", points: 5, done: text(d?.hospitalAffiliation) },
    { key: "languages", label: "ভাষা", points: 4, done: text(d?.languages) },
    { key: "signature", label: "Digital signature", points: 5, done: !!d?.signatureUrl },
    { key: "subspecialty", label: "Sub-specialty", points: 5, done: text(d?.subSpecialties) || (counts.specialties || 0) > 0 },
    { key: "kycdoc", label: "BMDC License / NID document", points: 8, done: hasKycDoc },
    { key: "kyc", label: "KYC Verified (admin approved)", points: 10, done: kycStatus(d) === "VERIFIED" },
  ];
  const earned = items.filter((i) => i.done).reduce((s, i) => s + i.points, 0);
  return { percent: earned, earned, items, missing: items.filter((i) => !i.done) };
}
