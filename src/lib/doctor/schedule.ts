import { prisma } from '@/lib/prisma';
import { resolveDoctorFee, type FeeSource } from '@/lib/doctor/fee';
import { dhakaDateKey, dhakaHHMM } from '@/lib/doctor/tz';

// Caller date hote pare 'YYYY-MM-DD' (Dhaka calendar date) ba full ISO
// instant. ISO hole slice(0,10) UTC date dito — Dhaka-te raat 12ta-6tay
// weekday ek din pichiye jeto (Friday slot Thursday-te dekhato). Tai
// instant-ke age Asia/Dhaka date-e convert kori; plain date jemon ache temon.
export function normalizeSlotDate(input: string): string | null {
  const s = String(input || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(s + 'T00:00:00.000Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : null; // 2026-02-31 reject
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : dhakaDateKey(d);
}

const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;

function timeToMinutes(time: string): number {
    if (!time || typeof time !== 'string') return NaN;
    const [h, m] = time.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return NaN;
    return h * 60 + m;
  }

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export type SlotInfo = {
  startTime: string;
  endTime: string;
  slotType: string;
  chamberAddress: string;
  chamberId?: string;
  chamberName?: string;
  consultationFee?: number;
  feeSource?: FeeSource;
  bookedCount: number;
  maxPatients: number;
  isAvailable: boolean;
  scheduleId?: string;
  overrideId?: string;
  bookingMode?: string;
  nextSerial?: number;
  estimatedTime?: string;
};

export async function getAvailableSlots(doctorId: string, dateStr: string): Promise<SlotInfo[]> {
  // Doctor-er nijer on/off switch + fee ekhanei pori — age profile-e
  // inPersonAvailable=false korleo in-person slot dekhato (ar ultotao),
  // ar slot fee-te profile fee fallback chhilo na bole fee faka asto.
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { consultationFee: true, onlineFee: true, offlineFee: true, onlineAvailable: true, inPersonAvailable: true },
  });
  if (!doctor) return [];
  const dateKey = normalizeSlotDate(dateStr);
  if (!dateKey) return [];
  dateStr = dateKey;
  const date = new Date(dateKey + 'T00:00:00.000Z');
  const nextDay = new Date(date);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  const leave = await prisma.doctorLeave.findFirst({
    where: {
      doctorId,
      status: 'APPROVED',
      startDate: { lte: date },
      endDate: { gte: date },
    },
  });
  if (leave) return [];

  const overrides = await prisma.doctorSlotOverride.findMany({
    where: { doctorId, date: { gte: date, lt: nextDay } },
  });

  if (overrides.some(o => o.isBlocked)) return [];

  const appointments = await prisma.appointment.findMany({
    where: {
      doctorId,
      date: dateStr,
      status: { in: ['REQUESTED', 'CONFIRMED', 'PATIENT_CONFIRMED', 'RESCHEDULED'] as any },
    },
    select: { time: true, scheduleId: true },
  });
  const bookedTimes = appointments.map(a => a.time);

  const dayOfWeek = DAY_NAMES[date.getUTCDay()];
  const schedules = await prisma.doctorSchedule.findMany({
    where: { doctorId, dayOfWeek, isActive: true, OR: [{ chamberId: null }, { chamber: { isActive: true } }] },
    include: { chamber: true }
  });

  const typeAllowed = (t: string) =>
    t === 'ONLINE' ? doctor.onlineAvailable !== false
    : t === 'IN_PERSON' ? doctor.inPersonAvailable !== false
    : doctor.onlineAvailable !== false || doctor.inPersonAvailable !== false; // BOTH
  const sources: any[] = [
    ...schedules.map(s => ({ ...s, source: 'schedule' })),
    ...overrides.filter(o => !o.isBlocked).map(o => ({ ...o, source: 'override' })),
  ].filter(src => typeAllowed(src.slotType || 'IN_PERSON'));

  // Ajker (Asia/Dhaka) par hoye jawa somoyer slot bookable na.
  const todayStr = dhakaDateKey(new Date());
  const [nh, nm] = dhakaHHMM().split(':').map(Number);
  const nowMins = nh * 60 + nm;
  const isToday = dateStr.slice(0, 10) === todayStr;
  const isPastDay = dateStr.slice(0, 10) < todayStr;
  if (isPastDay) return [];

  const slots: SlotInfo[] = [];

  for (const src of sources) {
      const startMins = timeToMinutes(src.startTime);
      const endMins = timeToMinutes(src.endTime);
      if (isNaN(startMins) || isNaN(endMins) || startMins >= endMins) continue;

      let duration = Number(src.slotDuration) || 30;
      if (duration <= 0) duration = 30;
      const maxPatients = Math.min(200, Math.max(1, Number(src.maxPatients) || 10));
      const feeInfo = resolveDoctorFee({ doctor, slotType: src.slotType, scheduleFee: src.consultationFee, chamberFee: src.chamber?.defaultFee });

      if (src.source === 'schedule' && src.bookingMode === 'SERIAL') {
      const cap = Math.min(500, Number(src.maxSerials) || Math.max(1, Math.floor((endMins - startMins) / duration)));
      const activeCount = appointments.filter((a: any) => a.scheduleId === src.id).length;
      const agg = await prisma.appointment.aggregate({
        where: { doctorId, date: dateStr, scheduleId: src.id },
        _max: { serialNo: true },
      });
      const nextSerial = (agg._max.serialNo || 0) + 1;
      slots.push({
        startTime: minutesToTime(startMins),
        endTime: minutesToTime(endMins),
        slotType: src.slotType || 'IN_PERSON',
        chamberAddress: src.chamberAddress || src.chamber?.address || '',
        chamberId: src.chamberId || undefined,
        chamberName: src.chamber?.name || undefined,
        consultationFee: feeInfo.fee || undefined,
        feeSource: feeInfo.source,
        bookedCount: activeCount,
        maxPatients: cap,
        isAvailable: nextSerial <= cap && !(isToday && endMins <= nowMins),
        scheduleId: src.id,
        bookingMode: 'SERIAL',
        nextSerial,
        estimatedTime: minutesToTime(startMins + (nextSerial - 1) * duration),
      });
      continue;
    }
    for (let t = startMins; t + duration <= endMins; t += duration) {
      const slotStart = minutesToTime(t);
      const slotEnd = minutesToTime(t + duration);
      const bookedCount = src.source === 'schedule'
        ? appointments.filter((a: any) => a.time === slotStart && (a.scheduleId === src.id || !a.scheduleId)).length
        : bookedTimes.filter(bt => bt === slotStart).length;

      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        slotType: src.slotType || 'IN_PERSON',
        chamberAddress: src.chamberAddress || src.chamber?.address || '',
        chamberId: src.chamberId || undefined,
        chamberName: src.chamber?.name || undefined,
        consultationFee: feeInfo.fee || undefined,
        feeSource: feeInfo.source,
        bookedCount,
        maxPatients,
        isAvailable: bookedCount < maxPatients && !(isToday && t <= nowMins),
        scheduleId: src.source === 'schedule' ? src.id : undefined,
        overrideId: src.source === 'override' ? src.id : undefined,
      });
    }
  }

  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime) || String(a.slotType).localeCompare(String(b.slotType)));
}

export async function isSlotAvailable(doctorId: string, dateStr: string, time: string, scheduleId?: string): Promise<boolean> {
  const slots = await getAvailableSlots(doctorId, dateStr);
  const target = slots.find(s => s.startTime === time && (!scheduleId || !s.scheduleId || s.scheduleId === scheduleId));
  return !!target && target.isAvailable;
}
