"""Tekstur latar "Kurir Paket Terakhir". Hasil: blender/tex_kurir/*.png"""
import os, random, math
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_terowongan.py")).read()
exec(SRC[: SRC.index('\nbricks("bata_merah"')])
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "blender", "tex_kurir")
os.makedirs(OUT, exist_ok=True)
R = random.Random(77)


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))


def tiles(name, base, grout, n=8, W=512):
    im = Image.new("RGB", (W, W), hx(grout))
    d = ImageDraw.Draw(im)
    s = W // n
    for i in range(n):
        for j in range(n):
            d.rectangle([i * s + 2, j * s + 2, i * s + s - 3, j * s + s - 3], fill=hx(base, R.uniform(0.92, 1.05)))
    save(speck(grime(im, 40, (60, 50, 40), (8, 30)), 3000, ((100, 100, 100),), 0.1), name)


def paving(name, W=512):
    im = Image.new("RGB", (W, W), hx("#8a8780"))
    d = ImageDraw.Draw(im)
    for r in range(8):
        for c in range(8):
            x, y = c * 64 + (r % 2) * 32, r * 64
            d.rectangle([x + 3, y + 3, x + 61, y + 61], fill=hx(R.choice(["#b8b4aa", "#a8a49a", "#c4c0b4"]), R.uniform(0.9, 1.05)))
    save(speck(grime(im, 50, (50, 44, 36), (10, 40)), 3000), name)


def seng(name, W=512):
    im = Image.new("RGB", (W, W), hx("#9aa4a8"))
    d = ImageDraw.Draw(im)
    for x in range(0, W, 32):
        d.line([x, 0, x, W], fill=hx("#6a7478"), width=3)
        d.line([x + 4, 0, x + 4, W], fill=hx("#c4ced2"), width=2)
    save(grime(im, 40, (110, 60, 30), (10, 40)), name)


def water(name, W=512):
    im = Image.new("RGB", (W, W), hx("#3a7a8a"))
    d = ImageDraw.Draw(im)
    for _ in range(60):
        x, y = R.randint(0, W), R.randint(0, W)
        d.arc([x, y, x + R.randint(30, 90), y + 24], 0, 180, fill=hx("#7ac0ca"), width=2)
    save(im, name)


def poster_kurir(name, W=512, H=768):
    im = Image.new("RGB", (W, H), hx("#f4eee0"))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 130], fill=hx("#e8702a"))
    d.text((30, 28), "PAKET KILAT", fill=(255, 255, 255), font=font(FS, 70))
    d.rectangle([60, 220, W - 60, 520], fill=hx("#c8a070"), outline=hx("#5a3a22"), width=8)
    d.line([W // 2, 220, W // 2, 520], fill=hx("#e8d8a8"), width=26)
    d.text((70, 580), "ANTAR CEPAT", fill=hx("#2a2a30"), font=font(FS, 60))
    d.text((70, 660), "TERLAMBAT? SALAHKAN TANGGA", fill=hx("#a8302a"), font=font(FS, 30))
    save(grime(im, 20, (60, 50, 30), (10, 30)), name)


tiles("keramik_teras", "#e8d8b8", "#b8a888", n=6)
paving("paving")
seng("seng")
water("air_kolam")
poster_kurir("poster_kurir")
plaster("tembok_cat", "#e8d4a0", cracks=3, stains=30)
plaster("tembok_hijau", "#9ab88a", cracks=3, stains=30)
plaster("tembok_biru", "#8aa8c8", cracks=3, stains=30)
planks("lantai_kayu_k", "#a8744a", n=7) if False else None
for nm, text, fg, bg, sz in [("tanda_ekspedisi", "EKSPEDISI KILAT", "#ffffff", "#2a4a8a", 96), ("tanda_warung", "WARUNG BU SITI", "#fff4d8", "#3a6a3a", 90),
                              ("tanda_pasar", "PASAR PAGI", "#fff4d8", "#8a2a22", 110), ("tanda_beras", "BERAS BU HAJI", "#2a1a10", "#f0d888", 90),
                              ("tanda_rumah", "NO. 7", "#e8d8a0", "#2a3a5a", 150), ("tanda_kolam", "KOLAM LELE", "#ffffff", "#2a6a8a", 100),
                              ("tanda_bayar", "GALON AIR", "#ffffff", "#2a5a9a", 110)]:
    sign(nm, text, fg, bg, size=sz, border=fg)
print("selesai", sorted(os.listdir(OUT)))
