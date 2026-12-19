import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';

// Premium medicine autocomplete for e-prescription.
// GET /api/doctor/medicines/search?q=na&limit=20
// - Works from 1 character (prefix match), 2+ chars also match inside
//   name / brand / generic / company.
// - Ranked prefix-first: name prefix > brand prefix > generic prefix >
//   name contains > generic/company contains; shorter names first.
// - Searches MasterMedicine (the ~21,571 catalogue), NOT per-pharmacy
//   Medicine rows (those duplicate the same drug per pharmacy/stock).
// - Minimal select only, hard limit 20 -> fast enough per keystroke.

const SELECT = {
  id: true,
  name: true,
  brand: true,
  genericName: true,
  strength: true,
  category: true, // dosage form in this schema (Tablet/Capsule/Syrup...)
  manufacturer: true,
  sellingPrice: true,
  description: true,
} as const;

type Row = {
  id: string;
  name: string;
  brand: string | null;
  genericName: string | null;
  strength: string | null;
  category: string | null;
  manufacturer: string | null;
  sellingPrice: number;
  description?: string | null;
};

// Common BD brand jeno prefix-e age ashe (na -> Napa, pa -> Pantonix).
// Catalogue-e popularity field nai, tai porichito brand-er choto boost.
const COMMON_BRANDS = ['napa','pantonix','seclo','monas','ace','alatrol','fexo','omep','maxpro','sergel','calbo','ostocal','neurobion','histacin','tufnil','renova','aristovit','becosules','zinco','cevit','amodis','flagyl','ciprocin','azithrocin','moxacil','cef-3','histal','deslor','montair','singulair','ecosprin','clopid','atorva','rosuva','losartan','amlodipine','metformin','glimepiride','insulin','salbutamol','ventolin','brodil','ambroxol','ambrodil','tusca','adryl','chlorpheniramine','paracetamol','ibuprofen','diclofenac','naproxen','etoricoxib','pregabalin','gabapentin','amitriptyline','sertraline','escitalopram','clonazepam','diazepam','lorazepam','omeprazole','esomeprazole','pantoprazole','rabeprazole','lansoprazole','domperidone','ondansetron','metoclopramide','loperamide','ors','zinc','calcium','vitamin','ferrous','folic'];

function score(m: Row, q: string): number {
  const name = m.name.toLowerCase();
  const brand = (m.brand || '').toLowerCase();
  const generic = (m.genericName || '').toLowerCase();
  const company = (m.manufacturer || '').toLowerCase();
  const firstWord = name.split(/[\s\-/]+/)[0];
  if (name === q || firstWord === q) return 0;          // exact brand word
  if (name.startsWith(q)) return 1;                     // name prefix
  if (brand.startsWith(q)) return 2;                    // brand prefix
  if (generic.startsWith(q)) return 3;                  // generic prefix
  if (name.includes(' ' + q)) return 4;                 // word-start inside
  if (name.includes(q)) return 5;
  if (brand.includes(q)) return 6;
  if (generic.includes(q)) return 7;
  if (company.includes(q)) return 8;
  return 9;
}

function commonBoost(m: Row, q: string): number {
  const name = m.name.toLowerCase();
  const brand = (m.brand || '').toLowerCase();
  if (!name.startsWith(q) && !brand.startsWith(q)) return 0;
  const hit = COMMON_BRANDS.some((b) => b.startsWith(q) && (name.startsWith(b) || brand.startsWith(b)));
  return hit ? -100 : 0;
}

// Catalogue row-te strength khali thakle naam thekei ber koro
// ("Napa 500mg Tablet" -> 500mg) jeno select-e strength fill hoy.
function parseStrength(m: Row): string | null {
  if (m.strength && m.strength.trim()) return m.strength.trim();
  const hit = m.name.match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)(?:\s*\/\s*\d+(?:\.\d+)?\s*(?:ml|g|mg))?)/i);
  return hit ? hit[1].replace(/\s+/g, '') : null;
}

// Pack size naam/description-e thakle ("10s", "30 pcs", "1x10") dekhabe.
function parsePack(m: Row): string | null {
  const text = `${m.name} ${(m as any).description || ''}`;
  const hit = text.match(/\b(\d+)\s*(?:s|pcs|pieces|tablets|capsules|strips?)\b/i) ||
    text.match(/\b(\d+)\s*x\s*(\d+)\b/i);
  if (!hit) return null;
  return hit[2] ? `${hit[1]}x${hit[2]}` : `${hit[1]} pcs`;
}

export async function GET(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;

  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || url.searchParams.get('query') || '').trim();
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 20) || 20, 1), 20);

  if (q.length < 1) {
    return NextResponse.json({ success: true, medicines: [] });
  }

  try {
    const prefixWhere = {
      OR: [
        { name: { startsWith: q, mode: 'insensitive' as const } },
        { brand: { startsWith: q, mode: 'insensitive' as const } },
        { genericName: { startsWith: q, mode: 'insensitive' as const } },
      ],
    };

    // 1 char: prefix only (contains would scan/match half the catalogue).
    // 2+ chars: prefix pool + contains pool, merged + ranked in memory.
    const [prefixRows, containsRows] = await Promise.all([
      prisma.masterMedicine.findMany({
        where: prefixWhere,
        select: SELECT,
        orderBy: { name: 'asc' },
        take: 300,
      }),
      q.length >= 2
        ? prisma.masterMedicine.findMany({
            where: {
              OR: [
                { name: { contains: q, mode: 'insensitive' as const } },
                { brand: { contains: q, mode: 'insensitive' as const } },
                { genericName: { contains: q, mode: 'insensitive' as const } },
                { manufacturer: { contains: q, mode: 'insensitive' as const } },
              ],
            },
            select: SELECT,
            orderBy: { name: 'asc' },
            take: 120,
          })
        : Promise.resolve([] as Row[]),
    ]);

    const byId = new Map<string, Row>();
    for (const r of [...prefixRows, ...containsRows] as Row[]) {
      if (!byId.has(r.id)) byId.set(r.id, r);
    }

    const ql = q.toLowerCase();
    const medicines = Array.from(byId.values())
      .sort((a, b) => (score(a, ql) + commonBoost(a, ql)) - (score(b, ql) + commonBoost(b, ql)) || a.name.length - b.name.length || a.name.localeCompare(b.name))
      .slice(0, limit)
      .map((m) => ({
        id: m.id,
        name: m.name,
        strength: parseStrength(m),
        pack: parsePack(m),
        generic: m.genericName,
        genericName: m.genericName,
        form: m.category,
        category: m.category,
        company: m.manufacturer,
        manufacturer: m.manufacturer,
        brand: m.brand,
        price: m.sellingPrice > 0 ? Math.round(m.sellingPrice * 100) / 100 : null,
      }));

    return NextResponse.json(
      { success: true, medicines },
      { headers: { 'Cache-Control': 'private, max-age=60' } }
    );
  } catch (error) {
    console.error('[MEDICINE_SEARCH_ERROR]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Medicine search failed', 500);
  }
}
