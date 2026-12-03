"""Generator tekstur lukis bergaya 2.5D/Retro untuk dunia Blender Lubang Nasi 15 cm.
Hasil: blender/tex_lubang_nasi/*.png (akan di-pack langsung ke public/models/lubang_nasi_world.glb).
"""
import math
import os
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "blender" / "tex_lubang_nasi"
OUT.mkdir(parents=True, exist_ok=True)


def font(size: int, bold: bool = True):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def add_grain(img: Image.Image, amp: int = 8, seed: int = 1):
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


def save_beton_sel():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (138, 146, 156))
    dr = ImageDraw.Draw(im)
    rng = random.Random(91)
    # blok beton dengan variasi warna tiap blok
    bh, bw = 64, 128
    for row in range(h // bh):
        off = (row % 2) * (bw // 2)
        for col in range(-1, w // bw + 2):
            x0, y0 = col * bw + off, row * bh
            v = rng.randint(-12, 12)
            col_rgb = (138 + v, 146 + v, 156 + v)
            dr.rectangle([x0, y0, x0 + bw, y0 + bh], fill=col_rgb, outline=(52, 58, 68), width=3)
    # noda lembap & retakan beton
    for _ in range(9):
        x, y = rng.randint(20, w - 20), rng.randint(20, h - 20)
        pts = [(x, y)]
        for _ in range(5):
            x += rng.randint(-36, 36)
            y += rng.randint(8, 30)
            pts.append((x, y))
        dr.line(pts, fill=(44, 48, 56), width=3)
    add_grain(im, 7, 13)
    im.save(OUT / "beton_sel.png")


def save_ubin_polisi():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (154, 148, 138))
    dr = ImageDraw.Draw(im)
    rng = random.Random(19)
    step = 64
    for y in range(0, h, step):
        for x in range(0, w, step):
            v = rng.randint(-9, 9)
            dr.rectangle([x, y, x + step, y + step], fill=(154 + v, 148 + v, 138 + v), outline=(72, 68, 62), width=2)
    add_grain(im, 6, 19)
    im.save(OUT / "ubin_polisi.png")


def save_dinding_jaga():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (206, 198, 180))
    dr = ImageDraw.Draw(im)
    # Cat tembok krim hangat penuh dengan panel bawah biru-abu (di bagian bawah UV)
    # Catatan: di Blender set_box_uv menggunakan v = world_z * uv_scale (v=0 di lantai, v=1 di plafon)
    # PIL y=0 adalah atas gambar (v=1), y=h adalah bawah gambar (v=0).
    # Karena box3 berpusat di y=1.85m (v lokal -1.9..+1.9), buat dinding polos krim hangat
    # dan wainscoting fisik 3D di Blender agar posisi selalu tepat di lantai!
    for y in range(0, h, 32):
        shade = int(4 * math.sin(y * 0.08))
        dr.line([(0, y), (w, y)], fill=(204 + shade, 196 + shade, 178 + shade), width=32)
    add_grain(im, 6, 23)
    im.save(OUT / "dinding_jaga.png")


def save_papan_kayu():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (152, 104, 62))
    dr = ImageDraw.Draw(im)
    rng = random.Random(42)
    ph = 64
    for i in range(h // ph):
        y0 = i * ph
        v = rng.randint(-14, 14)
        base = (152 + v, 104 + int(v * 0.8), 62 + int(v * 0.6))
        dr.rectangle([0, y0, w, y0 + ph], fill=base)
        for s in range(6):
            yy = y0 + 8 + s * 9
            dr.line([(0, yy), (w, yy + rng.randint(-3, 3))], fill=(122 + v, 80 + int(v * 0.7), 44), width=2)
        dr.line([(0, y0), (w, y0)], fill=(54, 34, 20), width=4)
        jx = (i * 173 + 90) % (w - 80) + 40
        dr.line([(jx, y0), (jx, y0 + ph)], fill=(54, 34, 20), width=3)
        for dy in (14, ph - 14):
            dr.ellipse([jx - 11, y0 + dy - 3, jx - 5, y0 + dy + 3], fill=(42, 26, 16))
            dr.ellipse([jx + 6, y0 + dy - 3, jx + 12, y0 + dy + 3], fill=(42, 26, 16))
    add_grain(im, 6, 42)
    im.save(OUT / "papan_kayu.png")


def save_beton_atap():
    w, h = 512, 512
    im = Image.new("RGB", (w, h), (168, 164, 156))
    dr = ImageDraw.Draw(im)
    rng = random.Random(71)
    for y in range(0, h, 128):
        for x in range(0, w, 128):
            v = rng.randint(-8, 8)
            dr.rectangle([x, y, x + 128, y + 128], fill=(168 + v, 164 + v, 156 + v), outline=(88, 86, 82), width=3)
    add_grain(im, 8, 71)
    im.save(OUT / "beton_atap.png")


def save_sign(filename: str, text: str, bg, fg, border=(232, 188, 72), size=(512, 128), fsize=44):
    im = Image.new("RGB", size, bg)
    dr = ImageDraw.Draw(im)
    dr.rectangle([6, 6, size[0] - 7, size[1] - 7], outline=border, width=8)
    f = font(fsize, True)
    bbox = dr.textbbox((0, 0), text, font=f)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    dr.text(((size[0] - tw) / 2, (size[1] - th) / 2 - 4), text, fill=fg, font=f)
    im.save(OUT / filename)


def save_clock_05():
    s = 256
    im = Image.new("RGB", (s, s), (246, 240, 220))
    dr = ImageDraw.Draw(im)
    dr.ellipse([10, 10, s - 10, s - 10], fill=(248, 243, 226), outline=(34, 22, 15), width=10)
    f = font(20, True)
    for i in range(1, 13):
        a = (i / 12) * math.pi * 2 - math.pi / 2
        tx = s / 2 + math.cos(a) * s * 0.34
        ty = s / 2 + math.sin(a) * s * 0.34
        dr.text((tx - 7, ty - 11), str(i), fill=(34, 22, 15), font=f)
    # 05:00 subuh
    dr.line([(s / 2, s / 2), (s / 2, s * 0.20)], fill=(34, 22, 15), width=7)
    ha = (5 / 12) * math.pi * 2 - math.pi / 2
    dr.line([(s / 2, s / 2), (s / 2 + math.cos(ha) * s * 0.24, s / 2 + math.sin(ha) * s * 0.24)], fill=(34, 22, 15), width=10)
    dr.ellipse([s / 2 - 8, s / 2 - 8, s / 2 + 8, s / 2 + 8], fill=(34, 22, 15))
    im.save(OUT / "jam_05.png")


def save_cctv():
    w, h = 256, 192
    im = Image.new("RGB", (w, h), (14, 34, 20))
    dr = ImageDraw.Draw(im)
    dr.rectangle([8, 8, w - 9, h - 9], outline=(54, 216, 104), width=3)
    for x in range(44, w - 30, 28):
        dr.line([(x, 36), (x, h - 38)], fill=(48, 180, 92), width=3)
    dr.ellipse([w // 2 - 24, h // 2 - 10, w // 2 + 24, h // 2 + 38], outline=(84, 240, 128), width=3)
    f = font(18, True)
    dr.text((16, 14), "CAM-04 SEL", fill=(96, 250, 140), font=f)
    dr.text((16, h - 32), "05:00:12", fill=(96, 250, 140), font=f)
    for y in range(0, h, 6):
        dr.line([(0, y), (w, y)], fill=(8, 18, 10), width=1)
    im.save(OUT / "cctv_screen.png")


def save_bulletin():
    w, h = 384, 256
    im = Image.new("RGB", (w, h), (168, 122, 74))
    dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, w - 1, h - 1], outline=(78, 50, 28), width=12)
    # 3 lembar pengumuman + pin merah
    papers = [
        (26, 26, 124, 150, (246, 240, 220), "JADWAL"),
        (144, 34, 246, 170, (252, 232, 188), "SHIFT 05"),
        (262, 28, 356, 146, (238, 244, 250), "DAEGU"),
    ]
    f = font(15, True)
    for x0, y0, x1, y1, col, lbl in papers:
        dr.rectangle([x0, y0, x1, y1], fill=col, outline=(50, 42, 36), width=2)
        dr.text((x0 + 10, y0 + 18), lbl, fill=(38, 32, 28), font=f)
        for ly in range(y0 + 46, y1 - 16, 14):
            dr.line([(x0 + 10, ly), (x1 - 12, ly)], fill=(120, 114, 104), width=3)
        dr.ellipse([(x0 + x1) // 2 - 6, y0 + 2, (x0 + x1) // 2 + 6, y0 + 14], fill=(214, 46, 36))
    # memo kuning bawah
    dr.rectangle([80, 178, 200, 230], fill=(252, 228, 104), outline=(64, 52, 24), width=2)
    dr.text((92, 194), "JAGA KETAT!", fill=(180, 32, 24), font=f)
    add_grain(im, 5, 61)
    im.save(OUT / "papan_pengumuman.png")


def save_kalender():
    w, h = 256, 340
    im = Image.new("RGB", (w, h), (247, 240, 220))
    dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, w, 86], fill=(200, 56, 44))
    dr.text((34, 24), "SEPT 2012", fill=(255, 248, 232), font=font(34, True))
    f = font(20, True)
    for r in range(4):
        for c in range(7):
            d = r * 7 + c + 1
            if d > 28:
                continue
            dr.text((16 + c * 33, 110 + r * 52), str(d), fill=(44, 34, 24), font=f)
    dr.ellipse([16 + 5 * 33 - 6, 110 + 2 * 52 - 5, 16 + 5 * 33 + 30, 110 + 2 * 52 + 28], outline=(200, 56, 44), width=4)
    im.save(OUT / "kalender_2012.png")


def main():
    save_beton_sel()
    save_ubin_polisi()
    save_dinding_jaga()
    save_papan_kayu()
    save_beton_atap()
    save_sign("papan_sel04.png", "SEL 04 · DAEGU", (30, 45, 68), (242, 216, 136), fsize=46)
    save_sign("papan_posjaga.png", "POS JAGA · DAEGU", (30, 50, 84), (246, 216, 128), fsize=42)
    save_sign("papan_gubuk.png", "GUBUK PAK LEE", (74, 52, 30), (246, 224, 154), fsize=46)
    save_sign("papan_sel11.png", "SEL KHUSUS · 11 CM", (200, 48, 36), (255, 246, 216), border=(244, 200, 72), fsize=40)
    save_sign("papan_15cm.png", "15 CM", (244, 196, 48), (28, 20, 16), border=(34, 24, 18), size=(256, 96), fsize=54)
    save_sign("papan_11cm.png", "11 CM", (244, 196, 48), (28, 20, 16), border=(34, 24, 18), size=(256, 96), fsize=54)
    save_clock_05()
    save_cctv()
    save_bulletin()
    save_kalender()
    print("Tekstur Blender siap di:", OUT, f"({len(list(OUT.glob('*.png')))} file)")


if __name__ == "__main__":
    main()
