// Honest profile completeness. Audit: profile said "100% complete"
// with a 3-letter address fragment and missing DOB/gender/emergency
// contact. Count real fields and list what is missing.

export type PatientProfile = {
  fullName?: string; email?: string; phone?: string; photoUrl?: string;
  bloodGroup?: string; dateOfBirth?: string; gender?: string;
  district?: string; upazila?: string; addressLine?: string; postcode?: string;
  emergencyContactName?: string; emergencyContactPhone?: string;
  heightCm?: number; weightKg?: number;
  emailVerified?: boolean; phoneVerified?: boolean;
};

const FIELDS: [keyof PatientProfile, string][] = [
  ["fullName", "পুরো নাম"], ["phone", "মোবাইল নম্বর"], ["photoUrl", "ছবি"],
  ["bloodGroup", "রক্তের গ্রুপ"], ["dateOfBirth", "জন্ম তারিখ"], ["gender", "লিঙ্গ"],
  ["district", "জেলা"], ["upazila", "উপজেলা"], ["addressLine", "ঠিকানা"],
  ["emergencyContactName", "জরুরি যোগাযোগের নাম"],
  ["emergencyContactPhone", "জরুরি যোগাযোগের নম্বর"],
  ["heightCm", "উচ্চতা"], ["weightKg", "ওজন"],
];

export function profileCompleteness(p: PatientProfile) {
  const missing = FIELDS.filter(([k]) => {
    const v = p[k];
    return v === undefined || v === null || String(v).trim().length < 2;
  }).map(([, label]) => label);
  const percent = Math.round(((FIELDS.length - missing.length) / FIELDS.length) * 100);
  return { percent, missing, complete: missing.length === 0 };
}
