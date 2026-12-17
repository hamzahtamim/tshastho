#!/usr/bin/env python3
"""Tee widget installer for tshastho.com (Next.js App Router).
Run from repo root:  python3 tee-package/install-tee.py
- Copies nothing itself; COMMANDS.txt copies the files first.
- Patches src/app/layout.tsx: adds the TeeWidget import + <TeeWidget />.
- Makes a .bak backup, is idempotent, never touches anything else.
"""
import pathlib, shutil, sys

root = pathlib.Path.cwd()
layout = root / "src/app/layout.tsx"
if not layout.exists():
    sys.exit("src/app/layout.tsx paini — repo root theke run korun.")
for needed in ["src/components/TeeWidget.tsx", "public/tee/tee-wave.png", "public/tee/tee.glb"]:
    if not (root / needed).exists():
        sys.exit(f"{needed} nai — age COMMANDS.txt er copy step gulo korun.")

src = layout.read_text()
if "TeeWidget" in src:
    print("Tee age thekei bosano ache — kichu change korlam na.")
    sys.exit(0)

shutil.copy(layout, layout.with_suffix(".tsx.bak"))
lines = src.splitlines(keepends=True)
# insert import after the last top-level import line
last_import = max((i for i, l in enumerate(lines) if l.startswith("import ")), default=-1)
lines.insert(last_import + 1, 'import TeeWidget from "@/components/TeeWidget";\n')
src = "".join(lines)
if "</body>" not in src:
    sys.exit("</body> paini layout e — backup theke restore kore manual bosan.")
src = src.replace("</body>", "        <TeeWidget />\n      </body>", 1)
layout.write_text(src)
print("Tee bosano hoyeche src/app/layout.tsx e (backup: layout.tsx.bak)")
print("Ekhon run korun: npx tsc --noEmit  tarpor npm run dev diye dekhe nin.")
