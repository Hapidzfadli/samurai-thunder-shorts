"""Potong lembar sprite PNG transparan (1 baris = 1 gerakan) menjadi frame terpisah.

  python3 -I scripts/sprite/potong_sprite.py LEMBAR.png nama_gerakan [jumlah_frame=8] [--keluar out/sprite/bersih]

Cara kerja (teruji di 300+ frame "Kambing Pak RT Kabur"):
- tiap frame = komponen alfa terbesar (N terbesar, urut kiri->kanan); serpihan kecil (bulu, tetesan, bintang)
  ditempelkan ke frame terdekat (< 40 px) — tetap aman bila frame bersentuhan/tumpang-tindih di sumbu X;
- garis tipis vertikal panjang (tiang/pembatas gambar) & elips bayangan abu terang di bawah kaki dibuang;
- angka/teks di bawah garis kaki dibuang;
- piksel transparan diisi warna tinta (21,16,12) supaya tidak muncul tepi putih saat diperbesar.
Hasil: <keluar>/<nama_gerakan><1..N>.png  (lanjut: upscale_colab.py lalu pasang_sprite.py)
"""
import argparse
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ap = argparse.ArgumentParser()
ap.add_argument("lembar"); ap.add_argument("nama"); ap.add_argument("n", nargs="?", type=int, default=8)
ap.add_argument("--keluar", default="out/sprite/bersih")
ap.add_argument("--tanpa-buang-bayangan", action="store_true", help="lewati buang elips abu (kumis/gigi putih ikut terhapus)")
a = ap.parse_args()
os.makedirs(a.keluar, exist_ok=True)

A = np.asarray(Image.open(a.lembar).convert("RGBA")).copy()
m = A[..., 3] > 100
# garis tipis vertikal panjang -> buang
tipis = m & ~nd.binary_opening(m, structure=np.ones((1, 9)))
lt, _ = nd.label(tipis)
for i, o in enumerate(nd.find_objects(lt)):
    if o[0].stop - o[0].start > 250 and o[1].stop - o[1].start < 14:
        A[..., 3][o][lt[o] == i + 1] = 0
# elips bayangan abu terang (pipih, saturasi rendah) -> buang
rgb = A[..., :3].astype(int); m = A[..., 3] > 100
abu = (rgb.max(-1) > 165) & (rgb.max(-1) - rgb.min(-1) < 24) & m
la, _ = nd.label(abu)
for i, o in enumerate(nd.find_objects(la)):
    h, w = o[0].stop - o[0].start, o[1].stop - o[1].start
    if w > 60 and h < w * 0.45 and not a.tanpa_buang_bayangan:
        A[..., 3][o][la[o] == i + 1] = 0
m = A[..., 3] > 100
lab, n = nd.label(m); ob = nd.find_objects(lab); sz = nd.sum(m, lab, range(1, n + 1))
utama = sorted(list(np.argsort(sz)[::-1][: a.n]), key=lambda i: (ob[i][1].start + ob[i][1].stop) / 2)
kaki = np.percentile([ob[i][0].stop for i in utama], 75)
milik = {i: [i] for i in utama}
for i in range(n):
    if i in utama or sz[i] < 20 or ob[i][0].start > kaki + 8:  # teks/angka di bawah kaki
        continue
    o = ob[i]; cy = (o[0].start + o[0].stop) / 2; cx = (o[1].start + o[1].stop) / 2
    d = {j: np.hypot(max(ob[j][1].start - cx, 0, cx - ob[j][1].stop), max(ob[j][0].start - cy, 0, cy - ob[j][0].stop)) for j in utama}
    j = min(d, key=d.get)
    if d[j] < 40:
        milik[j].append(i)
for ci, j in enumerate(utama):
    sel = nd.binary_dilation(np.isin(lab, [q + 1 for q in milik[j]]), iterations=2) & (A[..., 3] > 0)
    ys, xs = np.where(sel)
    c = A[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1].copy()
    c[..., 3] = np.where(sel[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1], c[..., 3], 0)
    c[c[..., 3] < 8, :3] = (21, 16, 12)
    Image.fromarray(c).save(f"{a.keluar}/{a.nama}{ci + 1}.png")
print(a.nama, len(utama), "frame ->", a.keluar)
