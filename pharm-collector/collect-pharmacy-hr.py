import zipfile, pathlib
root=pathlib.Path.cwd()
out=root/"pharmacy-hr-for-muse.zip"
dirs=["src/app/pharmacy","src/app/api/pharmacy","src/app/diagnostic/hr","src/components/pharmacy","src/lib/pharmacy"]
count=0
with zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED) as z:
    for d in dirs:
        p=root/d
        if not p.exists(): continue
        for f in p.rglob("*"):
            if f.is_file() and f.suffix in (".ts",".tsx",".css") and ".env" not in f.name:
                z.write(f, f.relative_to(root)); count+=1
print(f"Done: {count} files -> pharmacy-hr-for-muse.zip")
print("Ei zip ta chat e upload kore dao.")
