import zipfile, pathlib
root = pathlib.Path.cwd()
out = root / "pharmacy-hr-for-muse.zip"
dirs = [
    "src/app/pharmacy",
    "src/app/api/pharmacy",
    "src/components/pharmacy",
    "src/lib/pharmacy",
    "src/app/diagnostic/hr",
    "src/app/diagnostic/my-hr",
    "src/app/diagnostic/staff",
    "src/app/api/diagnostic/hr",
    "src/app/api/diagnostic/staff",
    "src/components/diagnostic",
    "src/lib/diagnostic",
]
count = 0
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for d in dirs:
        p = root / d
        n = 0
        if p.exists():
            for f in sorted(p.rglob("*")):
                if f.is_file() and f.suffix in (".ts", ".tsx", ".css") and ".env" not in f.name:
                    z.write(f, f.relative_to(root)); n += 1
        print(f"{d}: {n} files")
        count += n
print(f"Done: {count} files -> pharmacy-hr-for-muse.zip")
print("Ei zip ta chat e upload kore dao.")
