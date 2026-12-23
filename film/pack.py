"""Turn rendered JPG frames into the web frames in assets/film (d = wide, m = phone)."""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent; A = R.parent / "assets/film"
def one(p):
    k = {"f": "d", "m": "m"}[p.name[0]]; o = A / k / (p.stem[1:] + ".webp"); o.parent.mkdir(parents=True, exist_ok=True)
    if not o.exists() or o.stat().st_mtime < p.stat().st_mtime: Image.open(p).save(o, quality=70 if k == "d" else 66, method=5)
    return k, o.stat().st_size
with ThreadPoolExecutor(3) as ex: r = list(ex.map(one, sorted(R.glob("out/[fm][0-9]*.jpg"))))
for k in "dm": z = [s for a, s in r if a == k]; print(k, len(z), "frames", sum(z) // 1024, "KB")
