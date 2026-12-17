export type SignerGroup = "LAB" | "IMAGING" | "OTHER" | "TECH";
export type SignerRoleMeta = { key: string; label: string; group: SignerGroup; grad: string; pill: string };

export const SIGNER_ROLES: SignerRoleMeta[] = [
  { key: "PATHOLOGIST", label: "Pathologist", group: "LAB", grad: "from-blue-600 to-cyan-500", pill: "bg-blue-50 text-blue-700" },
  { key: "MICROBIOLOGIST", label: "Microbiologist", group: "LAB", grad: "from-emerald-600 to-teal-500", pill: "bg-emerald-50 text-emerald-700" },
  { key: "BIOCHEMIST", label: "Biochemist", group: "LAB", grad: "from-amber-500 to-orange-500", pill: "bg-amber-50 text-amber-700" },
  { key: "HAEMATOLOGIST", label: "Haematologist", group: "LAB", grad: "from-rose-600 to-pink-500", pill: "bg-rose-50 text-rose-700" },
  { key: "RADIOLOGIST", label: "Radiologist", group: "IMAGING", grad: "from-indigo-600 to-violet-500", pill: "bg-indigo-50 text-indigo-700" },
  { key: "SONOLOGIST", label: "Sonologist", group: "IMAGING", grad: "from-sky-600 to-blue-500", pill: "bg-sky-50 text-sky-700" },
  { key: "CARDIOLOGIST", label: "Cardiologist", group: "IMAGING", grad: "from-red-600 to-rose-500", pill: "bg-red-50 text-red-700" },
  { key: "MEDICAL_OFFICER", label: "Medical Officer", group: "OTHER", grad: "from-slate-600 to-slate-500", pill: "bg-slate-100 text-slate-700" },
  { key: "TECHNOLOGIST", label: "Technologist", group: "TECH", grad: "from-teal-600 to-emerald-500", pill: "bg-teal-50 text-teal-700" },
  { key: "OPERATOR", label: "Operator / Printer", group: "TECH", grad: "from-slate-500 to-slate-400", pill: "bg-slate-50 text-slate-600" },
];
export const ROLE_KEYS: string[] = SIGNER_ROLES.map((r) => r.key);
export const isTechRole = (k: string) => k === "TECHNOLOGIST" || k === "OPERATOR";
export function roleMeta(k: string): SignerRoleMeta {
  return SIGNER_ROLES.find((r) => r.key === k) || { key: k, label: k, group: "OTHER", grad: "from-slate-600 to-slate-500", pill: "bg-slate-100 text-slate-700" };
}
