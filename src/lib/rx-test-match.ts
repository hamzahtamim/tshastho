export type CatalogTest = { id: string; name: string; price: number; code?: string | null };
export type MatchRow = {
  wanted: string;
  status: "exact" | "suggest" | "none";
  test: CatalogTest | null;
  score: number;
};

const ALIAS: Record<string, string> = {
  cbc: "complete blood count",
  "blood sugar f": "fasting blood glucose",
  fbs: "fasting blood glucose",
  rbs: "random blood glucose",
  "blood sugar pp": "postprandial blood glucose",
  "2habf": "postprandial blood glucose",
  usg: "ultrasonography",
  ecg: "electrocardiogram",
  lft: "liver function test",
  rft: "renal function test",
  tsh: "thyroid stimulating hormone",
  cxr: "x ray chest",
  "urine rme": "urine routine examination",
  "urine re": "urine routine examination",
};

export function norm(s: string): string {
  let t = s.toLowerCase().replace(/[().,/_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (ALIAS[t]) t = ALIAS[t];
  return t;
}

export function splitInvestigations(text: string): string[] {
  return Array.from(
    new Set(text.split(/[,;\n|+]+/).map((x) => x.trim()).filter(Boolean))
  );
}

function tokens(s: string): Set<string> {
  return new Set(norm(s).split(" ").filter((w) => w.length > 1));
}

export function matchTests(wanted: string[], catalog: CatalogTest[]): MatchRow[] {
  return wanted.map((w) => {
    const nw = norm(w);
    const tw = tokens(w);
    let best: CatalogTest | null = null;
    let bestScore = 0;
    for (const t of catalog) {
      const nt = norm(t.name);
      let sc = 0;
      if (nt === nw || (t.code && norm(t.code) === nw)) sc = 1;
      else if (nt.includes(nw) || nw.includes(nt)) sc = 0.8;
      else {
        const tt = tokens(t.name);
        let inter = 0;
        tw.forEach((x) => { if (tt.has(x)) inter++; });
        const uni = tw.size + tt.size - inter;
        sc = uni ? inter / uni : 0;
      }
      if (sc > bestScore) { bestScore = sc; best = t; }
    }
    const status = bestScore >= 1 ? "exact" : bestScore >= 0.5 ? "suggest" : "none";
    return { wanted: w, status, test: status === "none" ? null : best, score: Number(bestScore.toFixed(2)) };
  });
}
