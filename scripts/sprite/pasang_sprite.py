"""Pasang frame sprite hasil upscale ke public/ + tulis metadata skala (sprite.json).

  python3 scripts/sprite/pasang_sprite.py out/sprite/besar DIR_PUBLIK SPRITE_JSON "awalan=frame:tinggi_m" ...
  contoh: python3 scripts/sprite/pasang_sprite.py out/sprite/besar public/sprites/dimas-genteng \
            src/videos/dimas-genteng/data/sprite.json "dimas_putar=1:1.74" "dimas_lari_depan=1:1.67"

Skala per LEMBAR (tiap gambar Gemini punya ukuran beda): pilih satu frame acuan di lembar itu dan tinggi
nyatanya (meter, termasuk rambut/peci/tanduk). Patokan: berdiri = tinggi tokoh; jalan ≈ 0,99; lari ≈ 0,96;
duduk ≈ 0,6; tampak samping kambing (frame 3 putar) = 0,98. Cek deret skala nyata sebelum dipakai.
Ditulis: w, h, kakiX, kakiY (titik injak), px (tinggi isi), mpp (meter per piksel); gambar disimpan .webp.
"""
import glob
import json
import os
import sys

import numpy as np
from PIL import Image

src, dst, pj, *acuan = sys.argv[1:]
REF = {k: (int(v.split(":")[0]), float(v.split(":")[1])) for k, v in (x.split("=") for x in acuan)}
info = json.load(open(pj)) if os.path.exists(pj) else {}
baru = {}
for f in sorted(glob.glob(f"{src}/*.png")):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert("RGBA"); a = np.asarray(im)[..., 3]
    rows = np.where((a > 128).any(1))[0]; h = rows.max() - rows.min() + 1; bot = rows.max()
    xs = np.where((a[int(bot - 0.1 * h): bot + 1] > 128).any(0))[0]
    baru[n] = dict(w=im.width, h=im.height, kakiX=round(float(xs.mean()) / im.width, 4), kakiY=round(1 - (bot + 1) / im.height, 4), px=int(h))
    im.save(f"{dst}/{n}.webp", "WEBP", quality=90, method=4)
for n, v in baru.items():
    s = n.rstrip("0123456789")
    if s not in REF:
        sys.exit(f"tak ada acuan skala untuk {s}")
    i, m = REF[s]; v["mpp"] = round(m / baru[f"{s}{i}"]["px"], 6); info[n] = v
json.dump(info, open(pj, "w"), indent=0)
print(len(baru), "frame dipasang;", len(info), "total")
