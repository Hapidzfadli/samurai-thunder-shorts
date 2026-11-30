"""Tekstur latar "3.000 Tarantula" (Bandara Lima). Hasil: blender/tex_tarantula/*.png"""
import os, random, math
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_terowongan.py")).read()
exec(SRC[: SRC.index('\nbricks("bata_merah"')])
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "blender", "tex_tarantula")
os.makedirs(OUT, exist_ok=True)
R = random.Random(41)


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))


def tiles(name, base, grout, n=8, W=512):
    im = Image.new("RGB", (W, W), hx(grout))
    d = ImageDraw.Draw(im)
    s = W // n
    for i in range(n):
        for j in range(n):
            d.rectangle([i * s + 2, j * s + 2, i * s + s - 3, j * s + s - 3], fill=hx(base, R.uniform(0.94, 1.04)))
    im = grime(im, 40, (80, 80, 80), (8, 25))
    save(speck(im, 3000, ((120, 120, 120),), 0.1), name)


def carpet(name, base, W=512):
    im = Image.new("RGB", (W, W), hx(base))
    d = ImageDraw.Draw(im)
    for _ in range(9000):
        x, y = R.randint(0, W), R.randint(0, W)
        d.point((x, y), fill=hx(base, R.uniform(0.75, 1.2)))
    for k in range(0, W, 64):
        d.line([0, k, W, k + 30], fill=hx(base, 1.25), width=3)
    save(grime(im, 30, (40, 30, 30), (8, 25)), name)


def board(name, W=1024, H=512):
    """papan keberangkatan"""
    im = Image.new("RGB", (W, H), (14, 18, 30))
    d = ImageDraw.Draw(im)
    f = font(FS, 34)
    fy = font(FS, 40)
    d.rectangle([0, 0, W, 70], fill=(240, 190, 40))
    d.text((20, 14), "SALIDAS  ·  DEPARTURES", fill=(14, 18, 30), font=fy)
    rows = [("08:15", "FRANKFURT", "LH 541", "ABORDANDO", (90, 220, 120)), ("08:40", "MADRID", "IB 6650", "A TIEMPO", (240, 240, 240)),
            ("09:05", "CUSCO", "LA 2021", "A TIEMPO", (240, 240, 240)), ("09:30", "AMSTERDAM", "KL 744", "DEMORADO", (240, 90, 80)),
            ("10:10", "MIAMI", "AA 918", "A TIEMPO", (240, 240, 240)), ("10:45", "BOGOTA", "AV 50", "A TIEMPO", (240, 240, 240))]
    for i, (t, city, fl, st, col) in enumerate(rows):
        y = 95 + i * 66
        d.text((20, y), t, fill=(240, 190, 40), font=f)
        d.text((160, y), city, fill=(240, 240, 240), font=f)
        d.text((520, y), fl, fill=(150, 190, 240), font=f)
        d.text((740, y), st, fill=col, font=f)
    save(im, name)


def xray(name, W=768, H=512):
    """layar X-ray: siluet koper + gulungan kaus kaki + bintik kaki laba-laba"""
    im = Image.new("RGB", (W, H), (10, 20, 40))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([60, 60, W - 60, H - 60], 30, outline=(80, 160, 240), width=8, fill=(20, 50, 90))
    for k in range(14):
        cx, cy = R.randint(130, W - 130), R.randint(120, H - 120)
        d.ellipse([cx - 45, cy - 26, cx + 45, cy + 26], fill=(230, 140, 40), outline=(255, 200, 90), width=3)
        for j in range(8):
            a = j * math.pi / 4 + R.uniform(-0.2, 0.2)
            d.line([cx, cy, cx + math.cos(a) * 28, cy + math.sin(a) * 18], fill=(255, 230, 150), width=2)
    d.text((80, H - 52), "ORGANICO  ?", fill=(255, 90, 80), font=font(FS, 34))
    save(im, name)


def sign(name, text, fg, bg, W=1024, H=256, size=120):
    im = Image.new("RGB", (W, H), hx(bg))
    d = ImageDraw.Draw(im)
    f = font(FS, size)
    bb = d.textbbox((0, 0), text, font=f)
    d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], (H - (bb[3] - bb[1])) / 2 - bb[1]), text, fill=hx(fg), font=f)
    save(im, name)


def poster(name, W=512, H=768):
    im = Image.new("RGB", (W, H), hx("#f2efe8"))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 140], fill=hx("#c8302a"))
    d.text((30, 30), "PROHIBIDO", fill=(255, 255, 255), font=font(FS, 80))
    cx, cy = W // 2, 420
    d.ellipse([cx - 90, cy - 60, cx + 90, cy + 60], fill=(60, 40, 30))
    for j in range(8):
        a = j * math.pi / 4 + 0.2
        d.line([cx, cy, cx + math.cos(a) * 180, cy + math.sin(a) * 150], fill=(60, 40, 30), width=14)
    d.ellipse([cx - 210, cy - 210, cx + 210, cy + 210], outline=(200, 40, 40), width=24)
    d.line([cx - 150, cy - 150, cx + 150, cy + 150], fill=(200, 40, 40), width=24)
    d.text((40, 660), "FAUNA SILVESTRE", fill=(30, 30, 30), font=font(FS, 50))
    save(im, name)


tiles("lantai_bandara", "#e4e2dc", "#a8a49c", n=6)
tiles("dinding_ubin", "#f2f2ee", "#c8c8c0", n=10)
carpet("karpet_biru", "#3a5a8a")
plaster("dinding_krem", "#e8e0d0", cracks=2, stains=25)
plaster("beton_abu", "#9a9a9a", cracks=4, stains=40)
board("papan_keberangkatan")
xray("layar_xray")
poster("poster_fauna")
for nm, text, fg, bg in [("tanda_lh", "LIMA → FRANKFURT", "#ffffff", "#1e3a6a"), ("tanda_aduanas", "ADUANAS · SUNAT", "#ffffff", "#8a2a2a"),
                          ("tanda_control", "CONTROL DE SEGURIDAD", "#1e2840", "#f0c040"), ("tanda_gate", "PUERTA 14", "#1e2840", "#f0c040"),
                          ("tanda_jorge", "AEROPUERTO JORGE CHAVEZ", "#ffffff", "#1e3a6a")]:
    sign(nm, text, fg, bg, size=100)
print("selesai", sorted(os.listdir(OUT)))
