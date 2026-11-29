"""Tekstur latar "Tebusan Kepala Suku Merah" (Summit, Alabama ±1900). Hasil: blender/tex_redchief/*.png
Pakai: python3 scripts/tex_redchief.py  (memakai fungsi bantu dari tex_terowongan.py tanpa menjalankan bagian pembuatnya)
"""
import os, random
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex_terowongan.py")).read()
exec(SRC[: SRC.index('\nbricks("bata_merah"')])
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "blender", "tex_redchief")
os.makedirs(OUT, exist_ok=True)
R = random.Random(23)


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))


def planks(name, base, W=512, H=512, n=8, vertical=True, paint=None):
    """papan kayu lapuk (vertikal/horizontal), serat, paku, cat mengelupas"""
    im = Image.new("RGB", (W, H), hx(base, 0.55))
    d = ImageDraw.Draw(im)
    w = W // n
    for i in range(n):
        k = R.uniform(0.8, 1.12)
        x0 = i * w
        d.rectangle([x0 + 2, 0, x0 + w - 3, H], fill=hx(base, k))
        for _ in range(9):  # serat
            gx = x0 + R.randint(6, w - 6)
            d.line([gx, 0, gx + R.randint(-6, 6), H], fill=hx(base, k * 0.82), width=1)
        for _ in range(2):  # mata kayu
            cx, cy = x0 + R.randint(10, w - 10), R.randint(0, H)
            d.ellipse([cx - 6, cy - 12, cx + 6, cy + 12], outline=hx(base, k * 0.6), width=2)
        for yy in (20, H - 20):
            d.ellipse([x0 + w // 2 - 3, yy - 3, x0 + w // 2 + 3, yy + 3], fill=(50, 40, 36))
    if paint:  # cat mengelupas
        ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
        dd = ImageDraw.Draw(ov)
        for i in range(n):
            x0 = i * w
            dd.rectangle([x0 + 2, 0, x0 + w - 3, H], fill=(*hx(paint, R.uniform(0.94, 1.02)), 235))
        for _ in range(70):
            x, y, r = R.randint(0, W), R.randint(0, H), R.randint(4, 22)
            dd.ellipse([x - r, y - r * 0.5, x + r, y + r * 0.5], fill=(0, 0, 0, 0))
        im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
        d = ImageDraw.Draw(im)
        for i in range(n):
            d.line([i * w + 1, 0, i * w + 1, H], fill=hx(paint, 0.55), width=3)
    im = grime(im, 45, (50, 36, 24), (15, 50))
    if not vertical:
        im = im.rotate(90)
    save(speck(im, 3000), name)


def ground(name, base, cols, ruts=False, grass=False, W=512, H=512):
    im = Image.new("RGB", (W, H), hx(base))
    im = grime(im, 120, hx(base, 0.7), (30, 80), (20, 90))
    d = ImageDraw.Draw(im)
    for _ in range(500):
        x, y, r = R.randint(0, W), R.randint(0, H), R.randint(1, 4)
        d.ellipse([x - r, y - r, x + r, y + r], fill=hx(R.choice(cols), R.uniform(0.85, 1.1)))
    if ruts:  # bekas roda
        for xr in (W * 0.3, W * 0.7):
            for y in range(0, H, 3):
                d.line([xr - 10, y, xr + 10, y], fill=hx(base, 0.78), width=2)
    if grass:
        for _ in range(900):
            x, y = R.randint(0, W), R.randint(0, H)
            d.line([x, y, x + R.randint(-3, 3), y - R.randint(4, 10)], fill=hx(R.choice(["#5a8a3a", "#6e9a44", "#4a7a30", "#8aa850"])), width=2)
    save(speck(im, 5000, ((0, 0, 0), (255, 240, 210))), name)


def rock(name, base, W=512, H=512, moss=0):
    im = Image.new("RGB", (W, H), hx(base))
    d = ImageDraw.Draw(im)
    for _ in range(70):
        x, y, r = R.randint(0, W), R.randint(0, H), R.randint(20, 70)
        d.polygon([(x + R.randint(-r, r), y + R.randint(-r, r)) for _ in range(6)], fill=hx(base, R.uniform(0.75, 1.15)))
    for _ in range(25):  # retak
        x, y = R.randint(0, W), R.randint(0, H)
        for _ in range(6):
            nx, ny = x + R.randint(-25, 25), y + R.randint(-25, 25)
            d.line([x, y, nx, ny], fill=hx(base, 0.45), width=2)
            x, y = nx, ny
    im = im.filter(ImageFilter.GaussianBlur(1.2))
    if moss:
        ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
        dd = ImageDraw.Draw(ov)
        for _ in range(moss):
            x, y, r = R.randint(0, W), R.randint(0, H), R.randint(8, 40)
            dd.ellipse([x - r, y - r, x + r, y + r], fill=(80, 112, 52, R.randint(70, 160)))
        im = Image.alpha_composite(im.convert("RGBA"), ov.filter(ImageFilter.GaussianBlur(5))).convert("RGB")
    save(speck(grime(im, 50, (30, 24, 20), (20, 60)), 5000), name)


def victorian(name, W=512, H=512):
    im = Image.new("RGB", (W, H), hx("#7a3a34"))
    d = ImageDraw.Draw(im)
    for x in range(0, W, 64):
        d.rectangle([x, 0, x + 6, H], fill=hx("#8e4a40"))
        for y in range(0, H, 64):
            cx, cy = x + 32 + (16 if (y // 64) % 2 else 0), y + 32
            d.ellipse([cx - 12, cy - 18, cx + 12, cy + 18], outline=hx("#d8b060"), width=3)
            d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=hx("#d8b060"))
    save(speck(grime(im, 30, (40, 20, 16), (10, 40)), 3000), name)


def sign2(name, text, fg, bg, W=1024, H=256, size=140, border=None, sub=None):
    im = Image.new("RGB", (W, H), hx(bg))
    d = ImageDraw.Draw(im)
    f = font(FB, size)
    bb = d.textbbox((0, 0), text, font=f)
    ty = (H - (bb[3] - bb[1])) / 2 - bb[1] - (22 if sub else 0)
    d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], ty), text, fill=hx(fg), font=f)
    if sub:
        f2 = font(FS, size // 3)
        b2 = d.textbbox((0, 0), sub, font=f2)
        d.text(((W - (b2[2] - b2[0])) / 2 - b2[0], H - (b2[3] - b2[1]) - 26), sub, fill=hx(fg), font=f2)
    if border:
        d.rectangle([8, 8, W - 9, H - 9], outline=hx(border), width=10)
    im = grime(im, 40, (40, 30, 20), (10, 45))
    save(speck(im, 4000, ((0, 0, 0), (255, 255, 255)), 0.2), name)


def portrait(name, W=256, H=320):
    im = Image.new("RGB", (W, H), hx("#c8b08a"))
    d = ImageDraw.Draw(im)
    d.ellipse([78, 60, 178, 170], fill=hx("#e8c8a8"), outline=hx("#3a2a20"), width=4)
    d.rectangle([60, 170, 196, 320], fill=hx("#2a2a30"))
    d.polygon([(110, 170), (146, 170), (128, 230)], fill=hx("#f0ece0"))
    d.rectangle([92, 30, 164, 66], fill=hx("#1c1c22"))
    d.line([100, 140, 156, 140], fill=hx("#5a4030"), width=6)
    save(grime(im, 30, (80, 60, 40), (20, 60)), name)


def poster(name, W=384, H=512):
    im = Image.new("RGB", (W, H), hx("#e8dcb8"))
    d = ImageDraw.Draw(im)
    for i, (t, s) in enumerate([("CIRCUS", 70), ("SAT. NIGHT", 40), ("★ ★ ★", 50), ("5 CENTS", 44)]):
        f = font(FB, s)
        bb = d.textbbox((0, 0), t, font=f)
        d.text(((W - bb[2]) / 2, 40 + i * 110), t, fill=hx(["#a8282a", "#2a2a30", "#c88a2a", "#2a4a8a"][i]), font=f)
    save(speck(grime(im, 60, (120, 90, 50), (20, 70)), 3000), name)


planks("papan_lapuk", "#9a7a54")
planks("papan_gelap", "#6a4a30")
planks("papan_putih", "#b8a080", paint="#efeadc", vertical=False)
planks("papan_merah", "#8a6a4a", paint="#a8483a")
planks("papan_hijau", "#8a6a4a", paint="#5e7e5a")
planks("lantai_papan", "#a07a50", vertical=False)
ground("jalan_tanah", "#c8a06a", ["#a88050", "#dcb884", "#8a6a44", "#b0a090"], ruts=True)
ground("rumput", "#6a8a40", ["#4a6a2a", "#8aa850"], grass=True)
ground("tanah_hutan", "#7a5a38", ["#5a4028", "#9a7a50", "#6a8a40"], grass=False)
rock("batu_gua", "#8a7e72", moss=50)
rock("batu_gelap", "#5a524c", moss=20)
victorian("wallpaper_victoria")
sign2("papan_store", "GENERAL STORE", "#f4e8c8", "#2e3a2a", border="#c8a04a")
sign2("papan_barber", "BARBER", "#2a2a30", "#e8dcc0", border="#a8282a")
sign2("papan_post", "POST OFFICE", "#f4e8c8", "#7a2a24", border="#e8c060")
sign2("papan_summit", "SUMMIT", "#2a1e14", "#d8c090", sub="ALABAMA · POP. 1,200", border="#5a3a24")
sign2("papan_saloon", "HOTEL", "#f0d890", "#3a2418", border="#c8a04a")
portrait("potret")
poster("poster")
print("tekstur redchief:", len(os.listdir(OUT)))
