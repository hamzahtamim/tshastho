#!/usr/bin/env python3
"""Collect ONLY the diagnostic page files Muse needs to patch profit/date/
loading/Reception exactly. Run from the repo root in Codespaces:
    python3 collect-diagnostic-pages.py
Creates diagnostic-pages-for-muse.zip + DIAGNOSTIC-FINDINGS.txt
No .env, no keys: files containing secret-looking values are skipped.
Nothing in your project is changed."""
import os, re, zipfile, pathlib

ROOT = pathlib.Path.cwd()
SRC = ROOT / "src" if (ROOT / "src").exists() else ROOT
KEYS = re.compile(r"profit|margin|commission|reception|no active tests|"
                  r"net profit|monthly net|order commission", re.I)
SECRET = re.compile(r"(service_role|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|"
                    r"-----BEGIN|password\s*[:=]\s*['\"][^'\"]{6,})", re.I)
EXT = {".ts", ".tsx", ".js", ".jsx"}
SKIP_DIRS = {"node_modules", ".next", ".git", "diag-fix-v2", "diag-fix-v3"}

picked, findings, skipped = [], [], []
total = 0
for dirpath, dirnames, filenames in os.walk(SRC):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
    for name in filenames:
        p = pathlib.Path(dirpath) / name
        if p.suffix not in EXT or p.stat().st_size > 500_000:
            continue
        try:
            text = p.read_text(errors="ignore")
        except Exception:
            continue
        rel = str(p.relative_to(ROOT))
        path_hit = "diagnostic" in rel.lower()
        hits = [(i + 1, ln.strip()[:160]) for i, ln in enumerate(text.splitlines())
                if KEYS.search(ln)]
        if not (path_hit or hits):
            continue
        if SECRET.search(text):
            skipped.append(rel + " (secret-looking value, skipped for safety)")
            continue
        if total + p.stat().st_size > 5_000_000:
            skipped.append(rel + " (size limit)")
            continue
        picked.append((p, rel)); total += p.stat().st_size
        for ln_no, ln in hits[:12]:
            findings.append(f"{rel}:{ln_no}: {ln}")

with zipfile.ZipFile(ROOT / "diagnostic-pages-for-muse.zip", "w",
                     zipfile.ZIP_DEFLATED) as z:
    for p, rel in picked:
        z.write(p, rel)
    z.writestr("DIAGNOSTIC-FINDINGS.txt",
               "Files collected: %d\nSkipped:\n%s\n\nKeyword lines:\n%s\n" % (
                   len(picked), "\n".join(skipped) or "(none)",
                   "\n".join(findings) or "(none)"))
(ROOT / "DIAGNOSTIC-FINDINGS.txt").write_text(
    "Files collected: %d\n\n" % len(picked) + "\n".join(findings[:80]))
print(f"Done bhai: {len(picked)} file collect hoyeche.")
print("Ekhon diagnostic-pages-for-muse.zip file ta chat e upload kore dao.")
print("Ami exact page gulo patch kore ferot dibo, guide dekhe import bosate hobe na.")
if skipped:
    print("Skipped:", *skipped, sep="\n  ")
