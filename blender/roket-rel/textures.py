"""Bangkitkan tekstur lukis PBR tajam untuk dunia & aset beranimasi Blender 4.x:
'ROKET REL 1.017 KM/JAM' (Kolonel John Paul Stapp, Holloman AFB 1954).
Jalankan memakai Python sistem (Pillow 13.0.0) -> `blender/roket-rel/tex_rr/`.
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "tex_rr")
os.makedirs(OUT, exist_ok=True)


def font(size: int):
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def save(im: Image.Image, name: str):
    p = os.path.join(OUT, name)
    if name.lower().endswith(".jpg"):
        im.convert("RGB").save(p, quality=90)
    else:
        im.save(p)


def make_desert_sand():
    rng = random.Random(101)
    im = Image.new("RGB", (512, 512), (206, 146, 94))
    dr = ImageDraw.Draw(im)
    # Riak angin gurun New Mexico horizontal lembut
    for y in range(0, 512, 6):
        wave = int(14 * math.sin(y * 0.14))
        col = (
            max(140, min(238, 204 + wave)),
            max(100, min(195, 144 + int(wave * 0.8))),
            max(65, min(145, 92 + int(wave * 0.5))),
        )
        dr.line((0, y, 512, y + rng.randint(-2, 2)), fill=col, width=4)
    for _ in range(5500):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(1, 3)
        d = rng.randint(-28, 26)
        dr.ellipse(
            (x - r, y - r, x + r, y + r),
            fill=(max(90, min(242, 200 + d)), max(65, min(200, 140 + d)), max(42, min(155, 88 + d))),
        )
    save(im, "desert_sand.jpg")


def make_desert_ballast():
    rng = random.Random(202)
    im = Image.new("RGB", (512, 512), (108, 102, 96))
    dr = ImageDraw.Draw(im)
    for _ in range(7200):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(1, 5)
        d = rng.randint(-42, 46)
        dr.ellipse(
            (x - r, y - r, x + r, y + r),
            fill=(max(30, min(220, 108 + d)), max(28, min(210, 100 + d)), max(26, min(205, 94 + d))),
        )
    for _ in range(700):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(1, 3)
        v = rng.randint(145, 185)
        dr.ellipse((x - r, y - r, x + r, y + r), fill=(v, v - 5, v - 10))
    save(im, "desert_ballast.jpg")


def make_concrete_pad():
    rng = random.Random(303)
    im = Image.new("RGB", (512, 512), (146, 144, 138))
    dr = ImageDraw.Draw(im)
    for _ in range(3800):
        x, y = rng.randrange(512), rng.randrange(512)
        r = rng.randint(1, 3)
        d = rng.randint(-20, 18)
        v = max(80, min(205, 146 + d))
        dr.ellipse((x - r, y - r, x + r, y + r), fill=(v, v - 2, v - 6))
    # Sambungan lempeng beton & noda oli tipis
    for g in (128, 256, 384):
        dr.line((g, 0, g, 512), fill=(86, 84, 80), width=4)
        dr.line((0, g, 512, g), fill=(86, 84, 80), width=4)
    for _ in range(10):
        ox, oy = rng.randrange(40, 472), rng.randrange(40, 472)
        rx, ry = rng.randint(14, 34), rng.randint(8, 22)
        dr.ellipse((ox - rx, oy - ry, ox + rx, oy + ry), fill=(112, 106, 98))
    save(im, "concrete_pad.jpg")


def make_water_trough():
    rng = random.Random(404)
    im = Image.new("RGB", (512, 512), (16, 118, 146))
    dr = ImageDraw.Draw(im)
    for y in range(0, 512, 10):
        sh = int(18 * math.sin(y * 0.16))
        dr.rectangle((0, y, 512, y + 6), fill=(max(8, 16 + sh), min(210, 128 + sh), min(230, 162 + sh)))
    for _ in range(420):
        x, y = rng.randrange(512), rng.randrange(512)
        w = rng.randint(18, 64)
        dr.line((x, y, x + w, y + rng.randint(-2, 2)), fill=(164, 236, 250), width=2)
    save(im, "water_trough.jpg")


def make_hazard_stripe():
    im = Image.new("RGB", (512, 512), (245, 194, 24))
    dr = ImageDraw.Draw(im)
    for x in range(-512, 1024, 96):
        dr.polygon([(x, 0), (x + 48, 0), (x - 464, 512), (x - 512, 512)], fill=(20, 22, 26))
    save(im, "hazard_stripe.png")


def make_sign(filename: str, title: str, sub: str, bg, border, fg=(248, 250, 252), accent=(250, 204, 21)):
    im = Image.new("RGB", (512, 256), bg)
    dr = ImageDraw.Draw(im)
    dr.rectangle((10, 10, 502, 246), outline=border, width=10)
    f_t = font(44 if len(title) <= 18 else 34)
    f_s = font(26)
    dr.text((256, 96), title, fill=fg, font=f_t, anchor="mm")
    dr.text((256, 174), sub, fill=accent, font=f_s, anchor="mm")
    save(im, filename)


def make_gauge(filename: str, title: str, labels, red_start_deg: float):
    im = Image.new("RGB", (512, 512), (244, 246, 248))
    dr = ImageDraw.Draw(im)
    dr.ellipse((14, 14, 498, 498), fill=(250, 251, 253), outline=(30, 41, 59), width=18)
    # Zona bahaya merah
    dr.pieslice((48, 48, 464, 464), start=int(red_start_deg), end=45, fill=(254, 202, 202), outline=(220, 38, 38), width=4)
    dr.ellipse((96, 96, 416, 416), fill=(250, 251, 253))
    cx, cy = 256, 256
    n = len(labels)
    for i, lbl in enumerate(labels):
        ang_deg = 135 + (270.0 * i / max(1, n - 1))
        rad = math.radians(ang_deg)
        x0, y0 = cx + math.cos(rad) * 168, cy + math.sin(rad) * 168
        x1, y1 = cx + math.cos(rad) * 204, cy + math.sin(rad) * 204
        dr.line((x0, y0, x1, y1), fill=(15, 23, 42), width=7)
        tx, ty = cx + math.cos(rad) * 130, cy + math.sin(rad) * 130
        dr.text((tx, ty), lbl, fill=(15, 23, 42), font=font(32), anchor="mm")
    dr.text((256, 376), title, fill=(185, 28, 28), font=font(34), anchor="mm")
    save(im, filename)


def make_dummy_torso():
    im = Image.new("RGB", (512, 512), (244, 196, 36))
    dr = ImageDraw.Draw(im)
    dr.rectangle((0, 0, 512, 512), outline=(24, 24, 27), width=16)
    cx, cy = 256, 256
    dr.ellipse((128, 128, 384, 384), fill=(250, 204, 21), outline=(17, 24, 39), width=12)
    dr.pieslice((128, 128, 384, 384), start=0, end=90, fill=(17, 24, 39))
    dr.pieslice((128, 128, 384, 384), start=180, end=270, fill=(17, 24, 39))
    dr.text((256, 74), "TEST DUMMY", fill=(17, 24, 39), font=font(36), anchor="mm")
    dr.text((256, 444), "MAX 18G", fill=(185, 28, 28), font=font(38), anchor="mm")
    save(im, "dummy_torso.png")


def make_studio_checker():
    im = Image.new("RGB", (512, 512), (226, 240, 252))
    dr = ImageDraw.Draw(im)
    tile = 64
    for iy in range(8):
        for ix in range(8):
            col = (242, 248, 255) if (ix + iy) % 2 == 0 else (196, 224, 246)
            dr.rectangle((ix * tile, iy * tile, (ix + 1) * tile, (iy + 1) * tile), fill=col, outline=(176, 208, 232))
    save(im, "studio_checker.jpg")


def make_corrugated_hangar():
    im = Image.new("RGB", (512, 512), (118, 128, 138))
    dr = ImageDraw.Draw(im)
    for x in range(0, 512, 16):
        dr.rectangle((x, 0, x + 7, 512), fill=(138, 148, 158))
        dr.rectangle((x + 8, 0, x + 15, 512), fill=(88, 96, 106))
    save(im, "corrugated_hangar.jpg")


def main():
    make_desert_sand()
    make_desert_ballast()
    make_concrete_pad()
    make_water_trough()
    make_hazard_stripe()
    make_sign("sign_holloman.png", "HOLLOMAN AFB · 1954", "ROCKET SLED TRACK #1", (15, 23, 42), (56, 189, 248))
    make_sign("sign_sonic.png", "SONIC WIND #1", "9 ROCKETS · USAF", (127, 29, 29), (250, 204, 21))
    make_sign("sign_seatbelt.png", "SABUK PENGAMAN WAJIB", "STANDAR KESELAMATAN 1966", (20, 83, 45), (134, 239, 172))
    make_gauge("gauge_speed.png", "KM/JAM", ["0", "300", "600", "900", "1200"], -35)
    make_gauge("gauge_gforce.png", "SKALA G", ["0", "15", "30", "45", "60"], -15)
    make_dummy_torso()
    make_studio_checker()
    make_corrugated_hangar()
    print(f"Generated {len(os.listdir(OUT))} textures in {OUT}")


if __name__ == "__main__":
    main()
