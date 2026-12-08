"""Generator tekstur lukis bergaya 2.5D/Retro untuk dunia Blender:
"TERBANG 4.900 M PAKAI KURSI TAMAN" (Lawnchair Larry, California 1982).
Hasil: blender/tex_kursi_balon/*.png (di-pack langsung ke public/models/kursi_balon_world.glb).
"""
import math
import os
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "blender" / "tex_kursi_balon"
OUT.mkdir(parents=True, exist_ok=True)


def font(size: int, bold: bool = True):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def add_grain(img: Image.Image, amp: int = 7, seed: int = 1):
    rng = random.Random(seed)
    px = img.load()
    w, h = img.size
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            d = rng.randint(-amp, amp)
            r, g, b = px[x, y]
            c = (max(0, min(255, r + d)), max(0, min(255, g + d)), max(0, min(255, b + d)))
            px[x, y] = c
            if x + 1 < w:
                px[x + 1, y] = c
            if y + 1 < h:
                px[x, y + 1] = c
            if x + 1 < w and y + 1 < h:
                px[x + 1, y + 1] = c


def save_rumput():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (104, 158, 76))
    dr = ImageDraw.Draw(im)
    rng = random.Random(11)
    for _ in range(900):
        x, y = rng.randint(0, w), rng.randint(0, h)
        col = rng.choice([(88, 142, 62), (120, 174, 88), (94, 150, 70)])
        dr.line([(x, y), (x + rng.randint(-5, 5), y - rng.randint(6, 14))], fill=col, width=2)
    add_grain(im, 6, 11)
    im.save(OUT / "rumput.png")


def save_pagar_kayu():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (176, 128, 82))
    dr = ImageDraw.Draw(im)
    rng = random.Random(17)
    pw = 64
    for i in range(w // pw):
        v = rng.randint(-14, 14)
        dr.rectangle([i * pw, 0, (i + 1) * pw, h], fill=(176 + v, 128 + v // 2, 82 + v // 3), outline=(84, 54, 30), width=3)
        for _ in range(5):
            y = rng.randint(10, h - 10)
            dr.line([(i * pw + 6, y), ((i + 1) * pw - 6, y + rng.randint(-6, 6))], fill=(120, 82, 48), width=2)
    add_grain(im, 7, 17)
    im.save(OUT / "pagar_kayu.png")


def save_stucco():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (236, 218, 188))
    dr = ImageDraw.Draw(im)
    for y in range(0, h, 24):
        s = int(4 * math.sin(y * 0.08))
        dr.line([(0, y), (w, y)], fill=(234 + s, 216 + s, 186 + s), width=24)
    add_grain(im, 8, 23)
    im.save(OUT / "stucco.png")


def save_aspal():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (74, 78, 86))
    dr = ImageDraw.Draw(im)
    rng = random.Random(31)
    for _ in range(400):
        x, y = rng.randint(0, w), rng.randint(0, h)
        r = rng.randint(2, 6)
        v = rng.randint(-12, 12)
        dr.ellipse([x - r, y - r, x + r, y + r], fill=(74 + v, 78 + v, 86 + v))
    # garis tepi & retakan tipis
    for _ in range(6):
        x, y = rng.randint(30, w - 30), rng.randint(30, h - 30)
        pts = [(x, y)]
        for _ in range(4):
            x += rng.randint(-40, 40)
            y += rng.randint(-30, 30)
            pts.append((x, y))
        dr.line(pts, fill=(46, 48, 54), width=2)
    add_grain(im, 7, 31)
    im.save(OUT / "aspal.png")


def save_teraso_museum():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (232, 224, 208))
    dr = ImageDraw.Draw(im)
    step = 128
    for y in range(0, h, step):
        for x in range(0, w, step):
            col = (236, 228, 212) if ((x // step + y // step) % 2 == 0) else (222, 214, 198)
            dr.rectangle([x, y, x + step, y + step], fill=col, outline=(168, 158, 140), width=3)
    add_grain(im, 5, 41)
    im.save(OUT / "teraso_museum.png")


def save_sign(filename: str, lines: list[str], bg, fg, border, size=(768, 256), fsize=54):
    w, h = size
    im = Image.new("RGB", (w, h), bg)
    dr = ImageDraw.Draw(im)
    dr.rectangle([8, 8, w - 9, h - 9], outline=border, width=10)
    f = font(fsize, True)
    lh = int(fsize * 1.25)
    y0 = (h - lh * len(lines)) // 2
    for i, txt in enumerate(lines):
        bb = dr.textbbox((0, 0), txt, font=f)
        tw = bb[2] - bb[0]
        dr.text(((w - tw) // 2, y0 + i * lh), txt, fill=fg, font=f)
    add_grain(im, 5, 55)
    im.save(OUT / filename)


def save_gedung_kota():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (214, 206, 192))
    dr = ImageDraw.Draw(im)
    cols, rows = 8, 12
    cw, ch = w // cols, h // rows
    rng = random.Random(77)
    for r in range(rows):
        for c in range(cols):
            x0, y0 = c * cw + 8, r * ch + 7
            x1, y1 = (c + 1) * cw - 8, (r + 1) * ch - 7
            lit = rng.random() > 0.35
            win_col = (116, 176, 218) if lit else (72, 106, 142)
            dr.rectangle([x0, y0, x1, y1], fill=win_col, outline=(88, 82, 74), width=2)
        dr.line([(0, r * ch), (w, r * ch)], fill=(178, 168, 152), width=3)
    add_grain(im, 5, 77)
    im.save(OUT / "gedung_kota.png")


def main():
    save_rumput()
    save_pagar_kayu()
    save_stucco()
    save_aspal()
    save_teraso_museum()
    save_gedung_kota()
    save_sign(
        "papan_helium.png",
        ["HELIUM CUACA", "HATI-HATI!"],
        bg=(238, 196, 56),
        fg=(28, 22, 18),
        border=(34, 24, 18),
        size=(768, 280),
        fsize=64,
    )
    save_sign(
        "papan_jalan_lb.png",
        ["LONG BEACH", "44TH WAY"],
        bg=(32, 118, 68),
        fg=(248, 248, 240),
        border=(244, 240, 224),
        size=(768, 256),
        fsize=58,
    )
    save_sign(
        "papan_museum.png",
        ["MUSEUM DIRGANTARA", "SMITHSONIAN"],
        bg=(28, 42, 68),
        fg=(244, 212, 112),
        border=(218, 178, 78),
        size=(1024, 280),
        fsize=60,
    )
    save_sign(
        "plakat_kursi.png",
        ["INSPIRATION I · 1982", "KURSI TAMAN 4.900 M"],
        bg=(44, 32, 22),
        fg=(248, 216, 116),
        border=(214, 172, 68),
        size=(1024, 256),
        fsize=54,
    )
    print(f"Tekstur selesai di: {OUT}")


if __name__ == "__main__":
    main()
