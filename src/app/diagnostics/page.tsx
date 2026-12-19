import { getDiagnosticFilterOptions, searchDiagnosticsView } from '@/lib/diagnostic-view';
import DiagnosticsList from '@/components/diagnostics/DiagnosticsList';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Diagnostic Centres', description: 'Find verified diagnostic centers in Bangladesh, compare tests and book online.' };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => x.trim()).filter(Boolean);

export default async function DiagnosticsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const flag = ['top', 'home', '24x7', 'open', 'intl'].includes(one(sp.flag)) ? (one(sp.flag) as 'top' | 'home' | '24x7' | 'open' | 'intl') : '';
  const nm = /^(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(one(sp.near));
  const near = nm && Math.abs(+nm[1]) <= 90 && Math.abs(+nm[2]) <= 180 ? { lat: +nm[1], lng: +nm[2] } : null;
  const sort = ['popular', 'tests', 'price', 'name', ...(near ? ['nearest'] : [])].includes(one(sp.sort)) ? one(sp.sort) : near ? 'nearest' : 'popular';
  const minRating = 0; // rating filter hidden until real reviews exist
  const opts = await getDiagnosticFilterOptions();
  const price = Number(one(sp.price)) || 0;
  const maxPrice = price > 0 && price < opts.priceMax ? Math.round(price) : 0;
  const pm = Number(one(sp.pmin)) || 0;
  const minPrice = pm > 0 && pm < opts.priceMax ? Math.round(pm) : 0;
  const home = one(sp.home) === '1';
  const open = one(sp.open) === '1';
  const q = one(sp.q).trim().slice(0, 80);
  const city = one(sp.city).trim().slice(0, 60);
  const cats = many(sp.cat).slice(0, 8);
  const res = await searchDiagnosticsView({ q, city, cats, minRating, maxPrice, minPrice, home, open, flag, sort, page: parseInt(one(sp.page), 10) || 1, near });
  return <DiagnosticsList {...res} q={q} city={city} cats={cats} minRating={minRating} maxPrice={maxPrice} minPrice={minPrice} home={home} open={open} flag={flag} sort={sort} near={near ? `${near.lat},${near.lng}` : ''} opts={opts} hotline={process.env.NEXT_PUBLIC_SUPPORT_PHONE || '01737326555'} />;
}
