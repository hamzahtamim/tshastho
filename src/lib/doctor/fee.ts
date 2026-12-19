// fee.ts — Doctor fee-r SINGLE SOURCE OF TRUTH (ek jayga thekei hisab).
//
// Age fee 4 jaygay chhilo ar prottek jayga alada niyome portho:
//   Doctor.consultationFee (list/profile headline), Doctor.onlineFee,
//   Doctor.offlineFee, DoctorChamber.defaultFee, DoctorSchedule.consultationFee
// Tai list-e ৳500, profile-e ৳500–700, booking-e ৳700/৳500 — tin rokom dekhato.
//
// Ekhon niyom (shob jayga — slot list, booking, reception, UI — ei function):
//   ONLINE    : onlineFee > 0 ? onlineFee : consultationFee
//   IN_PERSON : schedule.consultationFee > 0 ? sheta          (oi session-er fee)
//               : chamber.defaultFee > 0 ? sheta              (oi chamber-er fee)
//               : offlineFee > 0 ? offlineFee                 (profile in-person fee)
//               : consultationFee                             (headline fallback)
//   BOTH      : in-person niyom (chamber-e bosha session).
// 0 / null mane "set kora nei — porer source theke nao", kokhonoi "free" na.
// Doctor.consultationFee = headline fee; profile save-e offlineFee thakle
// consultationFee automatic offlineFee hoye jay (update-profile route), tai
// list-er fee ar in-person booking fee kokhono alada hobe na.

export type FeeSource = "SCHEDULE" | "CHAMBER" | "ONLINE" | "OFFLINE" | "HEADLINE" | "NONE";

export type DoctorFees = {
  consultationFee?: unknown;
  onlineFee?: unknown;
  offlineFee?: unknown;
};

const pos = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100000) : 0; // bhul kore 500000 bosale rogi theke kata jabe na
};

export function resolveDoctorFee(opts: {
  doctor: DoctorFees | null | undefined;
  slotType?: string | null;
  scheduleFee?: unknown;
  chamberFee?: unknown;
}): { fee: number; source: FeeSource } {
  const d = opts.doctor || {};
  if (opts.slotType === "ONLINE") {
    const on = pos(d.onlineFee);
    if (on) return { fee: on, source: "ONLINE" };
    const head = pos(d.consultationFee);
    return head ? { fee: head, source: "HEADLINE" } : { fee: 0, source: "NONE" };
  }
  const sched = pos(opts.scheduleFee);
  if (sched) return { fee: sched, source: "SCHEDULE" };
  const chamber = pos(opts.chamberFee);
  if (chamber) return { fee: chamber, source: "CHAMBER" };
  const off = pos(d.offlineFee);
  if (off) return { fee: off, source: "OFFLINE" };
  const head = pos(d.consultationFee);
  return head ? { fee: head, source: "HEADLINE" } : { fee: 0, source: "NONE" };
}

/** Bangla label — UI-te "fee kotha theke elo" bojhate. */
export const FEE_SOURCE_BN: Record<FeeSource, string> = {
  SCHEDULE: "এই সেশনের ফি (Schedule)",
  CHAMBER: "চেম্বারের ফি",
  ONLINE: "প্রোফাইলের অনলাইন ফি",
  OFFLINE: "প্রোফাইলের চেম্বার ফি",
  HEADLINE: "প্রোফাইলের মূল ফি",
  NONE: "ফি সেট করা নেই",
};
