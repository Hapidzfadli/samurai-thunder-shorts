"""Bangkitkan tekstur lukis PBR kalibrasi Segment-Zero untuk dunia Kereta Pasir:
- Ballast abu-abu dingin biru-ungu (#50515C-#605E67) dengan butiran kerikil tajam
- Ballast basah + daun musim gugur merah/kuning/cokelat rapat
- Papan kayu stasiun detail halus
- Rumput bervariasi zaitun/hijau kusam (#606556-#6B7667)
"""
import os
import random
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "tex_kp")
os.makedirs(OUT, exist_ok=True)


def save(im: Image.Image, name: str):
    im.save(os.path.join(OUT, name), quality=92)


def make_gravel(name: str, base=(84, 85, 96), wet=False):
    rng = random.Random(42 if not wet else 99)
    im = Image.new("RGB", (512, 512), base)
    dr = ImageDraw.Draw(im)
    # 7.000+ butiran kerikil kontras tinggi (gelap & terang, nada dingin biru-ungu #50515C-#605E67)
    for _ in range(7200):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(1, 5)
        d = rng.randint(-46, 52)
        b_shift = rng.randint(-4, 8)
        c = (
            max(18, min(230, base[0] + d - 2)),
            max(18, min(230, base[1] + d - 1)),
            max(22, min(240, base[2] + d + b_shift)),
        )
        dr.ellipse((x - r, y - r, x + r, y + r), fill=c)
    # Highlight kerikil putih-perak tipis
    for _ in range(900):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(1, 3)
        c = (rng.randint(135, 175), rng.randint(138, 178), rng.randint(150, 192))
        dr.ellipse((x - r, y - r, x + r, y + r), fill=c)
    if wet:
        # Daun musim gugur merah, kuning, jingga, & cokelat tersebar jelas di rel (Panel 6 & 7!)
        leaf_cols = [
            (192, 46, 26),   # merah tua
            (222, 134, 24),  # oranye hangat
            (232, 182, 38),  # kuning emas
            (142, 42, 22),   # merah bata
            (126, 68, 30),   # cokelat daun
            (176, 64, 24),   # merah-jingga
        ]
        for _ in range(380):
            x, y = rng.randrange(512), rng.randrange(512)
            rx, ry = rng.randint(5, 14), rng.randint(3, 8)
            col = rng.choice(leaf_cols)
            dr.ellipse((x - rx, y - ry, x + rx, y + ry), fill=col, outline=(52, 22, 14))
    save(im, name)


def make_wood_planks(name: str, base=(128, 92, 62)):
    rng = random.Random(17)
    im = Image.new("RGB", (512, 512), base)
    dr = ImageDraw.Draw(im)
    plank_h = 32  # Papan kayu lebih rapat & detail!
    for row in range(16):
        y0 = row * plank_h
        d = rng.randint(-18, 16)
        col = tuple(max(20, min(230, b + d)) for b in base)
        dr.rectangle((0, y0, 512, y0 + plank_h - 2), fill=col)
        for _ in range(16):
            gy = y0 + rng.randint(3, plank_h - 4)
            gc = tuple(max(12, c - rng.randint(8, 22)) for c in col)
            dr.line((0, gy, 512, gy + rng.randint(-1, 1)), fill=gc, width=1)
        # Sambungan vertikal antar papan
        jx = rng.randrange(60, 450)
        dr.line((jx, y0, jx, y0 + plank_h), fill=(42, 28, 18), width=2)
        dr.rectangle((0, y0 + plank_h - 2, 512, y0 + plank_h), fill=(42, 28, 18))
    save(im, name)


def make_grass(name: str, base=(96, 108, 78)):
    """Rumput zaitun & hijau kusam natural (#606556-#6B7667) dengan variasi rumpun & pucuk terang (#8F9571)."""
    rng = random.Random(55)
    im = Image.new("RGB", (512, 512), base)
    dr = ImageDraw.Draw(im)
    # Bercak tanah & bayangan rumpun
    for _ in range(280):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(10, 32)
        d = rng.randint(-22, 18)
        c = (max(30, min(190, base[0] + d)), max(35, min(195, base[1] + d)), max(25, min(160, base[2] + d - 4)))
        dr.ellipse((x - r, y - r, x + r, y + r), fill=c)
    # Helai rumput halus
    for _ in range(6500):
        x, y = rng.randrange(512), rng.randrange(512)
        pick = rng.random()
        if pick < 0.25:
            col = (143, 149, 113)  # #8F9571 pucuk terang
        elif pick < 0.65:
            col = (107, 118, 103)  # #6B7667 hijau kusam
        else:
            col = (76, 84, 66)     # bayangan gelap
        dr.line((x, y, x + rng.randint(-3, 3), y - rng.randint(6, 16)), fill=col, width=2)
    save(im, name)


def make_autumn_ground(name: str):
    rng = random.Random(77)
    im = Image.new("RGB", (512, 512), (76, 70, 62))
    dr = ImageDraw.Draw(im)
    cols = [
        (114, 82, 46), (146, 74, 32), (182, 92, 28),
        (198, 138, 34), (148, 44, 24), (72, 66, 56), (92, 76, 54),
    ]
    for _ in range(3600):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(3, 10)
        dr.ellipse((x - r, y - r // 2, x + r, y + r // 2), fill=rng.choice(cols))
    save(im, name)


def make_kitchen_tiles(name: str):
    im = Image.new("RGB", (512, 512), (246, 248, 244))
    dr = ImageDraw.Draw(im)
    n = 4
    step = 512 // n
    for iy in range(n):
        for ix in range(n):
            col = (24, 146, 142) if (ix + iy) % 2 == 0 else (246, 244, 236)
            dr.rectangle((ix * step, iy * step, (ix + 1) * step, (iy + 1) * step), fill=col, outline=(210, 214, 212), width=3)
    save(im, name)


def make_station_sign(name: str):
    im = Image.new("RGB", (512, 144), (240, 228, 200))
    dr = ImageDraw.Draw(im)
    dr.rectangle((6, 6, 505, 137), outline=(58, 38, 22), width=10)
    dr.rectangle((18, 18, 493, 125), outline=(146, 98, 48), width=4)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 50)
    except Exception:
        font = ImageFont.load_default()
    txt = "STASIUN PASIR"
    bb = dr.textbbox((0, 0), txt, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    dr.text(((512 - tw) / 2, (144 - th) / 2 - 5), txt, fill=(44, 28, 16), font=font)
    save(im, name)


if __name__ == "__main__":
    make_gravel("gravel_dry.jpg", (84, 85, 96), wet=False)
    make_gravel("gravel_wet_leaves.jpg", (68, 70, 82), wet=True)
    make_wood_planks("wood_station.jpg", (130, 92, 60))
    make_wood_planks("wood_dark.jpg", (72, 48, 32))
    make_grass("grass_summer.jpg", (96, 108, 78))
    make_autumn_ground("ground_autumn.jpg")
    make_kitchen_tiles("kitchen_tiles.jpg")
    make_station_sign("sign_stasiun.jpg")
    print("Generated calibrated textures in", OUT)
