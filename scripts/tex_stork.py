"""Tekstur latar "Lomba Punya Anak" (Toronto 1926-1936). Hasil: blender/tex_stork/*.png"""
import os, random, math
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_terowongan.py")).read()
exec(SRC[: SRC.index('\nbricks("bata_merah"')])
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "blender", "tex_stork")
os.makedirs(OUT, exist_ok=True)
R = random.Random(26)


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))


def planks(name, base, W=512, n=8, vertical=False):
    im = Image.new("RGB", (W, W), hx(base, 0.6))
    d = ImageDraw.Draw(im)
    s = W // n
    for i in range(n):
        c = hx(base, R.uniform(0.82, 1.1))
        if vertical:
            d.rectangle([i * s + 2, 0, i * s + s - 3, W], fill=c)
        else:
            d.rectangle([0, i * s + 2, W, i * s + s - 3], fill=c)
        for _ in range(16):
            a = R.randint(0, W)
            b = R.randint(i * s + 4, i * s + s - 5)
            ln = R.randint(40, 200)
            col = hx(base, R.uniform(0.7, 0.92))
            if vertical:
                d.line([b, a, b, a + ln], fill=col, width=1)
            else:
                d.line([a, b, a + ln, b], fill=col, width=1)
    save(speck(grime(im, 35, (30, 18, 10), (10, 35)), 3000), name)


def stripes(name, a, b, W=512):
    im = Image.new("RGB", (W, W), hx(a))
    d = ImageDraw.Draw(im)
    for x in range(0, W, 64):
        d.rectangle([x, 0, x + 31, W], fill=hx(b))
        for y in range(16, W, 64):
            d.ellipse([x + 38, y - 4, x + 50, y + 8], fill=hx(b, 0.85))
    save(grime(im, 40, (60, 40, 20), (10, 40)), name)


def files_shelf(name, W=512, H=512):
    im = Image.new("RGB", (W, H), hx("#4a2e1a"))
    d = ImageDraw.Draw(im)
    for r in range(4):
        y0 = r * (H // 4)
        d.rectangle([0, y0 + H // 4 - 10, W, y0 + H // 4], fill=hx("#2a1a0e"))
        x = 8
        while x < W - 20:
            w = R.randint(16, 34)
            h = R.randint(70, H // 4 - 22)
            col = R.choice(["#7a2a24", "#2a4a6a", "#c8b070", "#3a5a3a", "#8a6a3a", "#e8e0c8", "#5a3a5a"])
            d.rectangle([x, y0 + H // 4 - 10 - h, x + w, y0 + H // 4 - 10], fill=hx(col, R.uniform(0.8, 1.05)), outline=hx("#1a1008"))
            d.rectangle([x + 3, y0 + H // 4 - 10 - h + 12, x + w - 3, y0 + H // 4 - 10 - h + 24], fill=hx("#f0e8d0"))
            x += w + 2
    save(grime(im, 25, (20, 12, 6), (10, 30)), name)


def portrait(name, W=512, H=640):
    """potret Millar: bingkai emas, wajah kartun berkacamata + kumis, seringai licik"""
    im = Image.new("RGB", (W, H), hx("#b8943a"))
    d = ImageDraw.Draw(im)
    d.rectangle([34, 34, W - 34, H - 34], fill=hx("#6a5a4a"))
    d.rectangle([60, 60, W - 60, H - 60], fill=hx("#3a4a5a"))
    cx, cy = W // 2, 290
    d.ellipse([cx - 120, 150, cx + 120, 430], fill=hx("#f0e4d4"), outline=hx("#2a1a10"), width=6)
    d.rectangle([cx - 150, 400, cx + 150, H - 60], fill=hx("#2a2a30"))
    d.polygon([(cx - 30, 410), (cx + 30, 410), (cx, 520)], fill=hx("#f4f0e8"))
    for sx in (-1, 1):
        d.ellipse([cx + sx * 55 - 34, 250, cx + sx * 55 + 34, 318], outline=hx("#2a1a10"), width=7, fill=hx("#ffffff"))
        d.ellipse([cx + sx * 55 - 8 + sx * 4, 276, cx + sx * 55 + 8 + sx * 4, 294], fill=hx("#2a1a10"))
    d.line([cx - 21, 280, cx + 21, 280], fill=hx("#2a1a10"), width=6)
    d.arc([cx - 70, 330, cx + 70, 400], 20, 160, fill=hx("#2a1a10"), width=8)
    d.polygon([(cx - 70, 345), (cx - 10, 335), (cx - 10, 350), (cx - 70, 362)], fill=hx("#2a1a10"))
    d.polygon([(cx + 70, 345), (cx + 10, 335), (cx + 10, 350), (cx + 70, 362)], fill=hx("#2a1a10"))
    d.text((cx - 130, H - 100), "C. V. MILLAR  1853-1926", fill=hx("#e8d8a0"), font=font(FB, 28))
    save(im, name)


def wasiat(name, W=640, H=900):
    im = Image.new("RGB", (W, H), hx("#efe3c0"))
    d = ImageDraw.Draw(im)
    d.text((70, 60), "WASIAT TERAKHIR", fill=hx("#2a1a10"), font=font(FB, 54))
    for k in range(18):
        d.line([70, 170 + k * 38, W - 70 - R.randint(0, 120), 170 + k * 38 + R.randint(-2, 2)], fill=hx("#4a3a2a"), width=3)
    d.ellipse([W - 190, H - 200, W - 80, H - 90], fill=hx("#9a1c20"), outline=hx("#5a0c10"), width=6)
    d.text((W - 160, H - 170), "CVM", fill=hx("#e8c8a0"), font=font(FB, 30))
    save(grime(im, 30, (90, 60, 20), (10, 40)), name)


def kalender(name, W=768, H=768):
    im = Image.new("RGB", (W, H), hx("#f4eee0"))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 110], fill=hx("#b8302a"))
    d.text((40, 20), "1926  →  1936", fill=hx("#ffffff"), font=font(FB, 70))
    for r in range(10):
        for c in range(12):
            x, y = 24 + c * 60, 130 + r * 62
            d.rectangle([x, y, x + 54, y + 54], outline=hx("#8a7a6a"), width=2)
            if r * 12 + c < 54:
                d.line([x + 6, y + 6, x + 48, y + 48], fill=hx("#b8302a"), width=5)
                d.line([x + 48, y + 6, x + 6, y + 48], fill=hx("#b8302a"), width=5)
    save(grime(im, 20, (60, 40, 20), (10, 30)), name)


def koran(name, W=768, H=512):
    im = Image.new("RGB", (W, H), hx("#e4dcc4"))
    d = ImageDraw.Draw(im)
    d.text((26, 14), "THE TORONTO DAILY", fill=hx("#1a1a1a"), font=font(FB, 58))
    d.line([20, 88, W - 20, 88], fill=hx("#1a1a1a"), width=5)
    d.text((26, 104), "STORK DERBY!", fill=hx("#9a1c20"), font=font(FS, 112))
    d.text((26, 236), "Babies wanted: $$$", fill=hx("#1a1a1a"), font=font(FS, 44))
    for k in range(7):
        d.line([26, 310 + k * 26, W - 26 - R.randint(0, 200), 310 + k * 26], fill=hx("#6a6458"), width=3)
    save(grime(im, 25, (60, 50, 30), (10, 30)), name)


def nisan(name, W=512, H=768):
    im = Image.new("RGB", (W, H), hx("#8a8c90"))
    im = speck(grime(im, 90, (40, 50, 30), (15, 60), (12, 60)), 7000, ((20, 20, 20), (210, 210, 210)), 0.12)
    d = ImageDraw.Draw(im)
    d.text((70, 150), "CHARLES", fill=hx("#2a2c30"), font=font(FB, 66))
    d.text((70, 240), "VANCE", fill=hx("#2a2c30"), font=font(FB, 66))
    d.text((70, 330), "MILLAR", fill=hx("#2a2c30"), font=font(FB, 66))
    d.text((70, 470), "1853 - 1926", fill=hx("#3a3c40"), font=font(FS, 48))
    d.text((70, 560), "HA HA HA", fill=hx("#4a4c50"), font=font(FS, 40))
    save(im, name)


def street_sign(name, text, fg, bg, size=110):
    sign(name, text, fg, bg, size=size, border=fg)


def sky_window(name, W=512, H=768):
    im = Image.new("RGB", (W, H), hx("#bfe0f4"))
    d = ImageDraw.Draw(im)
    for k in range(5):
        cx, cy = R.randint(60, W - 60), R.randint(60, H - 260)
        for j in range(4):
            d.ellipse([cx - 70 + j * 36, cy - 26, cx - 10 + j * 36, cy + 24], fill=(250, 252, 255))
    save(im, name)


def bata_toronto(name):
    bricks(name, "#8a3e2c", "#b8a890")


planks("lantai_kayu", "#a8743c", n=8)
planks("lantai_kayu_gelap", "#6a4426", n=6)
planks("panel_kayu", "#7a4a26", n=5, vertical=True)
stripes("wallpaper_hijau", "#8aa688", "#a4bc9e")
stripes("wallpaper_krem", "#e6d6b0", "#d8c498")
files_shelf("rak_berkas")
portrait("potret_millar")
wasiat("wasiat")
kalender("kalender")
koran("koran")
nisan("nisan")
sky_window("langit_jendela")
bata_toronto("bata_toronto")
for nm, text, fg, bg in [("tanda_notaris", "HADI & REKAN · NOTARIS", "#e8d8a0", "#1e2a3a"), ("tanda_toko", "BAKERY · 5¢", "#fff4d8", "#7a2a22"),
                          ("tanda_mahkamah", "MAHKAMAH TORONTO 1936", "#e8d8a0", "#2a2218"), ("tanda_apotek", "DRUG STORE", "#f4f0e8", "#2a5a3a"),
                          ("tanda_bayi", "BAJU BAYI · BABY WEAR", "#fff4d8", "#3a5a8a"), ("tanda_bank", "BANK OF TORONTO", "#e8d8a0", "#1e3a2a")]:
    street_sign(nm, text, fg, bg, size=84)
print("selesai", sorted(os.listdir(OUT)))
