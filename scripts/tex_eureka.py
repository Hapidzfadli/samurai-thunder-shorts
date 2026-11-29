"""Tekstur latar "EUREKA!" (Sirakusa ±250 SM). Hasil: blender/tex_eureka/*.png
Pakai: python3 scripts/tex_eureka.py  (fungsi bantu dari tex_terowongan.py tanpa menjalankan bagian pembuatnya)
"""
import os, random, math
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_terowongan.py")).read()
exec(SRC[: SRC.index('\nbricks("bata_merah"')])
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "blender", "tex_eureka")
os.makedirs(OUT, exist_ok=True)
R = random.Random(37)


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))


def marble(name, base, vein, W=512, H=512):
    im = Image.new("RGB", (W, H), hx(base))
    im = grime(im, 40, hx(base, 0.8), (10, 40), (30, 100))
    d = ImageDraw.Draw(im)
    for _ in range(9):
        x, y = R.randint(-50, W), R.randint(0, H)
        pts = [(x, y)]
        for _ in range(16):
            x += R.randint(10, 40)
            y += R.randint(-25, 25)
            pts.append((x, y))
        d.line(pts, fill=hx(vein, R.uniform(0.9, 1.1)), width=R.choice((1, 2, 2, 3)))
    im = im.filter(ImageFilter.GaussianBlur(0.8))
    im = grime(im, 30, (90, 70, 50), (10, 35))
    save(speck(im, 3000, ((70, 60, 50),), 0.12), name)


def mosaic(name, W=1024, H=1024, fish=False):
    """lantai mozaik: tesera kecil, pola meander di tepi, panel tengah (kotak-kotak / ikan & ombak)"""
    t = 16
    im = Image.new("RGB", (W, H), (70, 60, 50))
    d = ImageDraw.Draw(im)
    cream, terra, black, blue, ochre = "#e8dcc0", "#b0583a", "#2a2420", "#3a6a9a", "#c89a3a"
    for gy in range(H // t):
        for gx in range(W // t):
            x, y = gx * t, gy * t
            border = min(gx, gy, W // t - 1 - gx, H // t - 1 - gy)
            col = cream
            if border < 2:
                col = black
            elif border < 6:
                # meander sederhana
                u = (gx + gy) % 8
                col = terra if u in (0, 1, 2, 5) else cream
            elif border < 7:
                col = black
            else:
                if fish:
                    col = blue if ((gx * 3 + int(4 * math.sin(gy * 0.5))) % 11) < 2 else "#d8e4e0"
                else:
                    col = ochre if (gx // 3 + gy // 3) % 2 == 0 else cream
            d.rectangle([x + 1, y + 1, x + t - 2, y + t - 2], fill=hx(col, R.uniform(0.88, 1.06)))
    if fish:
        for k in range(5):
            cx, cy = R.randint(220, W - 220), R.randint(220, H - 220)
            d.ellipse([cx - 60, cy - 26, cx + 60, cy + 26], fill=hx("#c86a3a"))
            d.polygon([(cx + 55, cy), (cx + 100, cy - 30), (cx + 100, cy + 30)], fill=hx("#c86a3a"))
            d.ellipse([cx - 40, cy - 8, cx - 28, cy + 4], fill=(30, 30, 30))
    for _ in range(6):  # retak
        x, y = R.randint(0, W), R.randint(0, H)
        for _ in range(14):
            nx, ny = x + R.randint(-24, 24), y + R.randint(-24, 24)
            d.line([x, y, nx, ny], fill=(50, 40, 34), width=2)
            x, y = nx, ny
    im = grime(im, 80, (60, 44, 30), (15, 50))
    save(speck(im, 6000, ((40, 30, 20),), 0.15), name)


def fresco(name, W=1024, H=512):
    """dinding fresko gaya Pompeii: kaki merah tua, panel oker dengan bingkai, sabuk meander"""
    im = Image.new("RGB", (W, H), hx("#c89a5a"))
    d = ImageDraw.Draw(im)
    d.rectangle([0, int(H * 0.72), W, H], fill=hx("#7a2a22"))
    d.rectangle([0, int(H * 0.68), W, int(H * 0.72)], fill=hx("#2a2420"))
    for k in range(4):
        x0 = k * W // 4 + 24
        d.rectangle([x0, 40, x0 + W // 4 - 48, int(H * 0.62)], fill=hx("#b8342a"), outline=hx("#2a2420"), width=6)
        cx = x0 + (W // 4 - 48) // 2
        # vas / burung / daun sederhana di tengah panel
        if k % 2 == 0:
            d.ellipse([cx - 40, 150, cx + 40, 250], fill=hx("#e0b040"))
            d.rectangle([cx - 14, 120, cx + 14, 155], fill=hx("#e0b040"))
        else:
            for j in range(5):
                d.ellipse([cx - 60 + j * 24, 170 - (j % 2) * 30, cx - 36 + j * 24, 210 - (j % 2) * 30], fill=hx("#4a7a3a"))
    for x in range(0, W, 32):
        d.line([x, 18, x + 16, 18, x + 16, 30, x + 8, 30], fill=hx("#2a2420"), width=3)
    im = grime(im, 90, (70, 50, 30), (15, 55), (20, 80))
    for _ in range(5):
        x, y = R.randint(0, W), R.randint(0, H)
        for _ in range(10):
            nx, ny = x + R.randint(-18, 18), y + R.randint(4, 20)
            d = ImageDraw.Draw(im)
            d.line([x, y, nx, ny], fill=(80, 60, 40), width=2)
            x, y = nx, ny
    save(speck(im, 6000, ((255, 255, 255), (0, 0, 0)), 0.1), name)


def terracotta(name, base="#b8643a"):
    im = Image.new("RGB", (512, 512), hx(base))
    im = grime(im, 90, hx(base, 0.65), (15, 60), (10, 70))
    d = ImageDraw.Draw(im)
    for y in range(0, 512, 40):
        d.line([0, y, 512, y + R.randint(-3, 3)], fill=hx(base, 0.82), width=2)
    save(speck(im, 6000, ((60, 30, 20), (230, 200, 170)), 0.15), name)


def wood(name, base, W=512, H=512, n=6):
    im = Image.new("RGB", (W, H), hx(base, 0.6))
    d = ImageDraw.Draw(im)
    w = W // n
    for i in range(n):
        k = R.uniform(0.85, 1.1)
        d.rectangle([i * w + 2, 0, i * w + w - 3, H], fill=hx(base, k))
        for _ in range(8):
            gx = i * w + R.randint(4, w - 4)
            d.line([gx, 0, gx + R.randint(-8, 8), H], fill=hx(base, k * 0.8), width=1)
    im = grime(im, 50, (40, 28, 18), (15, 50))
    save(speck(im, 3000), name)


def sand_tray(name, W=1024, H=768):
    """baki pasir Archimedes: lingkaran, segitiga, angka Yunani tergores"""
    im = Image.new("RGB", (W, H), hx("#d8c08a"))
    im = speck(im, 40000, ((150, 120, 70), (250, 235, 200)), 0.35)
    d = ImageDraw.Draw(im)
    gc = hx("#8a6a3a")
    for (cx, cy, r) in ((260, 300, 160), (300, 280, 90), (700, 380, 200), (760, 300, 60)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=gc, width=5)
    d.polygon([(560, 600), (900, 600), (720, 220)], outline=gc)
    d.line([(560, 600), (900, 600), (720, 220), (560, 600)], fill=gc, width=5)
    d.line([(120, 640), (460, 520)], fill=gc, width=5)
    f = font("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 64)
    d.text((80, 40), "π  ≈ 3,14   Α Β Γ", fill=gc, font=f)
    d.text((560, 650), "V = ?", fill=hx("#6a3a1a"), font=f)
    save(grime(im, 40, (120, 90, 50), (10, 40)), name)


def papyrus(name, W=512, H=512):
    im = Image.new("RGB", (W, H), hx("#e8d6a8"))
    d = ImageDraw.Draw(im)
    for y in range(0, H, 6):
        d.line([0, y, W, y], fill=hx("#e8d6a8", R.uniform(0.9, 1.04)), width=3)
    for y in range(60, H - 40, 34):
        x = 40
        while x < W - 60:
            ww = R.randint(20, 70)
            d.line([x, y, x + ww, y], fill=(60, 44, 30), width=4)
            x += ww + 14
    d.ellipse([300, 300, 440, 440], outline=(60, 44, 30), width=4)
    save(grime(im, 40, (120, 90, 50), (10, 50)), name)


def fabric(name, base, trim):
    im = Image.new("RGB", (512, 512), hx(base))
    d = ImageDraw.Draw(im)
    for x in range(0, 512, 4):
        d.line([x, 0, x, 512], fill=hx(base, R.uniform(0.9, 1.06)), width=2)
    for y0 in (20, 470):
        d.rectangle([0, y0, 512, y0 + 22], fill=hx(trim))
        for x in range(0, 512, 32):
            d.line([x, y0 + 4, x + 16, y0 + 4, x + 16, y0 + 18, x + 8, y0 + 18], fill=hx(base, 0.6), width=3)
    save(grime(im, 40, (30, 20, 30), (10, 40)), name)


def sea(name):
    im = Image.new("RGB", (512, 512), hx("#2e7aa8"))
    d = ImageDraw.Draw(im)
    for _ in range(300):
        x, y = R.randint(0, 512), R.randint(0, 512)
        d.arc([x - 20, y - 6, x + 20, y + 6], 200, 340, fill=hx("#8ac8e8"), width=2)
    save(im, name)


marble("marmer_krem", "#ece2cc", "#b8a890")
marble("marmer_putih", "#f2eee6", "#c0b8b0")
mosaic("mozaik_istana")
mosaic("mozaik_ikan", fish=True)
fresco("fresko")
plaster("plester_krem", "#e4d4b0", cracks=6, stains=60)
plaster("plester_oker", "#d0a060", cracks=6, stains=70)
plaster("plester_putih", "#ece4d4", cracks=5, stains=50)
ashlar("batu_blok", "#d8c49a")
bricks("bata_tungku", "#9a4a2a", "#5a3a2a")
cobble("jalan_batu")
terracotta("terakota")
terracotta("genteng", "#a8502e")
wood("kayu_tua", "#7a5232")
wood("kayu_gelap", "#4a3220")
sand_tray("baki_pasir")
papyrus("papirus")
fabric("kain_ungu", "#5a2a6a", "#d8aa3a")
fabric("kain_merah", "#9a2a26", "#e0c070")
sea("laut")
for nm, text, fg, bg in [
    ("papan_ikan", "ΙΧΘΥΕΣ", "#f4ecd8", "#2a5a8a"), ("papan_elaia", "ΕΛΑΙΑ", "#2a2420", "#d8c070"),
    ("papan_balaneion", "ΒΑΛΑΝΕΙΟΝ", "#2a2420", "#e8dcc0"), ("papan_agora", "ΑΓΟΡΑ", "#f4ecd8", "#7a2a22"),
    ("papan_khrysos", "ΧΡΥΣΟΧΟΟΣ", "#f0c040", "#3a2418"),
]:
    sign(nm, text, fg, bg, fp=FS, size=130, border=fg)
print("selesai", sorted(os.listdir(OUT)))
