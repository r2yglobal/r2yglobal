"""Turn rendered JPG frames into the web film in assets/film.

A film is a few .bin packs instead of hundreds of images: pack 0 holds every 8th frame, and
each later pack fills the gaps. Layout: uint32 header length, JSON [[frame, bytes], ...], images.
d = wide (computers), m = tall (phones). A few stills stay as .webp for the poster and no-motion layout.
"""
import io, json, struct
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent; A = R.parent / "assets/film"
LAST, STILLS = 343, (0, 62, 140, 176, 244, 342)
SETS = {"d": ("f", (1440, 810), 62, 1), "m": ("m", (720, 1280), 62, 2)}
def enc(job):
    k, f = job; pre, size, q, _ = SETS[k]
    im = Image.open(R / f"out/{pre}{f:04d}.jpg")
    if im.size != size: im = im.resize(size, Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=4); return job, b.getvalue()
jobs = [(k, f) for k, s in SETS.items() for f in range(0, LAST + 1, s[3])]
with ThreadPoolExecutor(4) as ex: data = dict(ex.map(enc, jobs))
for k, s in SETS.items():
    done = set()
    for n, step in enumerate(x for x in (8, 4, 2, 1) if x >= s[3]):
        fs = [f for f in range(0, LAST + 1, step) if f not in done]; done |= set(fs)
        head = json.dumps([[f, len(data[k, f])] for f in fs], separators=(",", ":")).encode()
        out = struct.pack("<I", len(head)) + head + b"".join(data[k, f] for f in fs)
        (A / f"{k}{n}.bin").write_bytes(out); print(f"{k}{n}.bin", len(fs), "frames", len(out) // 1024, "KB")
    for f in STILLS: (A / k).mkdir(parents=True, exist_ok=True); (A / k / f"{f:04d}.webp").write_bytes(data[k, f])
