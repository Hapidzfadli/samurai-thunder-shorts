"""Bangkitkan tekstur PBR tajam untuk 7 aset Blender beranimasi episode 'baterai-bantal'.
Jalankan memakai Python sistem -> `blender/baterai-bantal/tex_bb/`.
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "tex_bb")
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


def make_phone_screen_game():
    im = Image.new("RGB", (512, 1024), (14, 24, 52))
    dr = ImageDraw.Draw(im)
    # Latar arena mabar neon
    for y in range(0, 1024, 16):
        c = 18 + int(12 * math.sin(y * 0.04))
        dr.rectangle((0, y, 512, y + 14), fill=(c, c + 14, c + 46))
    for x in range(0, 512, 64):
        dr.line((x, 120, x, 900), fill=(30, 58, 118), width=2)
    for y in range(120, 900, 64):
        dr.line((0, y, 512, y), fill=(30, 58, 118), width=2)
    # Bilah aksi game
    dr.rounded_rectangle((36, 170, 476, 260), radius=18, fill=(22, 42, 86), outline=(56, 189, 248), width=4)
    dr.rounded_rectangle((52, 192, 340, 238), radius=10, fill=(34, 197, 94))
    dr.text((405, 215), "HP 98%", fill=(248, 250, 252), font=font(28), anchor="mm")
    # Arena pertarungan tengah
    dr.ellipse((116, 330, 396, 610), fill=(26, 62, 120), outline=(250, 204, 21), width=6)
    dr.polygon([(256, 370), (318, 470), (256, 560), (194, 470)], fill=(251, 146, 60), outline=(254, 240, 138))
    # Kontrol joystick & tombol mabar bawah
    dr.ellipse((56, 680, 196, 820), fill=(30, 41, 59), outline=(148, 163, 184), width=5)
    dr.ellipse((96, 720, 156, 780), fill=(56, 189, 248))
    dr.ellipse((326, 670, 446, 790), fill=(220, 38, 38), outline=(254, 202, 202), width=5)
    dr.text((386, 730), "ATK!", fill=(255, 255, 255), font=font(34), anchor="mm")
    # Banner alert fast charge & suhu
    dr.rounded_rectangle((28, 38, 484, 130), radius=20, fill=(185, 28, 28), outline=(250, 204, 21), width=5)
    dr.text((256, 84), "FAST CHARGE · 55°C", fill=(254, 240, 138), font=font(34), anchor="mm")
    dr.rounded_rectangle((46, 880, 466, 976), radius=16, fill=(15, 23, 42), outline=(251, 146, 60), width=4)
    dr.text((256, 928), "GAME + CAS PANAS!", fill=(251, 146, 60), font=font(30), anchor="mm")
    save(im, "phone_screen_game.png")


def make_phone_screen_crack():
    im = Image.new("RGB", (512, 1024), (48, 10, 14))
    dr = ImageDraw.Draw(im)
    for y in range(0, 1024, 12):
        g = int(28 * abs(math.sin(y * 0.03)))
        dr.rectangle((0, y, 512, y + 10), fill=(95 + g, 16, 18))
    # Peringatan suhu ekstrem
    dr.rounded_rectangle((36, 140, 476, 320), radius=22, fill=(153, 27, 27), outline=(254, 202, 202), width=6)
    dr.text((256, 204), "SUHU BAHAYA!", fill=(254, 240, 138), font=font(44), anchor="mm")
    dr.text((256, 268), "85°C · GAS TERJEBAK", fill=(255, 255, 255), font=font(30), anchor="mm")
    # Retakan kaca menyebar dari tengah-bawah
    cx, cy = 256, 540
    rng = random.Random(77)
    for i in range(18):
        ang = (i / 18.0) * math.tau + rng.uniform(-0.12, 0.12)
        px, py = cx, cy
        for step in range(5):
            r = 55 + step * 58
            nx = int(cx + math.cos(ang + rng.uniform(-0.22, 0.22)) * r)
            ny = int(cy + math.sin(ang + rng.uniform(-0.22, 0.22)) * r * 1.35)
            dr.line((px, py, nx, ny), fill=(254, 240, 138), width=5 if step < 2 else 3)
            dr.line((px + 2, py + 2, nx + 2, ny + 2), fill=(255, 255, 255), width=2)
            px, py = nx, ny
    dr.ellipse((cx - 32, cy - 32, cx + 32, cy + 32), fill=(254, 249, 195), outline=(249, 115, 22), width=6)
    save(im, "phone_screen_crack.png")


def make_battery_pouch_foil():
    im = Image.new("RGB", (512, 512), (186, 194, 206))
    dr = ImageDraw.Draw(im)
    for y in range(0, 512, 4):
        s = int(8 * math.sin(y * 0.25))
        dr.line((0, y, 512, y), fill=(184 + s, 192 + s, 204 + s), width=3)
    dr.rectangle((24, 24, 488, 488), outline=(71, 85, 105), width=10)
    dr.rectangle((36, 40, 476, 130), fill=(15, 23, 42))
    dr.text((256, 85), "LI-ION 5000 mAh", fill=(56, 189, 248), font=font(42), anchor="mm")
    # Segitiga bahaya kuning
    dr.polygon([(256, 168), (344, 326), (168, 326)], fill=(250, 204, 21), outline=(24, 24, 27))
    dr.text((256, 266), "!", fill=(24, 24, 27), font=font(92), anchor="mm")
    dr.rectangle((48, 360, 464, 444), fill=(185, 28, 28))
    dr.text((256, 402), "AWAS GAS & API!", fill=(255, 255, 255), font=font(34), anchor="mm")
    save(im, "battery_pouch_foil.png")


def make_pcb_bms_board():
    im = Image.new("RGB", (512, 512), (14, 92, 56))
    dr = ImageDraw.Draw(im)
    # Jalur tembaga emas
    for y in range(48, 480, 48):
        dr.line((24, y, 160, y), fill=(234, 179, 8), width=6)
        dr.line((352, y, 488, y), fill=(234, 179, 8), width=6)
        dr.ellipse((150, y - 8, 168, y + 8), fill=(250, 204, 21))
        dr.ellipse((344, y - 8, 362, y + 8), fill=(250, 204, 21))
    dr.rectangle((14, 14, 498, 498), outline=(234, 179, 8), width=8)
    dr.rounded_rectangle((110, 60, 402, 150), radius=12, fill=(6, 48, 32), outline=(134, 239, 172), width=4)
    dr.text((256, 105), "CHIP BMS", fill=(254, 249, 195), font=font(44), anchor="mm")
    dr.rounded_rectangle((96, 368, 416, 444), radius=10, fill=(15, 23, 42), outline=(234, 179, 8), width=3)
    dr.text((256, 406), "AUTO CUT-OFF 130°C", fill=(74, 222, 128), font=font(28), anchor="mm")
    save(im, "pcb_bms_board.png")


def make_snack_bag_foil():
    im = Image.new("RGB", (512, 512), (220, 38, 38))
    dr = ImageDraw.Draw(im)
    # Garis foil reflektif oranye-merah
    for y in range(0, 512, 16):
        c = 195 + int(28 * math.sin(y * 0.1))
        dr.rectangle((0, y, 512, y + 12), fill=(c, 42, 24))
    # Sunburst kuning tengah
    dr.ellipse((56, 92, 456, 420), fill=(250, 204, 21), outline=(124, 45, 18), width=10)
    dr.rectangle((0, 0, 512, 42), fill=(180, 188, 200))
    dr.rectangle((0, 470, 512, 512), fill=(180, 188, 200))
    dr.text((256, 195), "KERIPIK", fill=(153, 27, 27), font=font(76), anchor="mm")
    dr.text((256, 275), "PEDAS!", fill=(124, 45, 18), font=font(56), anchor="mm")
    dr.rounded_rectangle((112, 330, 400, 392), radius=14, fill=(15, 23, 42))
    dr.text((256, 361), "SEGEL RAPAT!", fill=(254, 240, 138), font=font(30), anchor="mm")
    save(im, "snack_bag_foil.png")


def make_electrodes():
    rng = random.Random(33)
    # Anoda grafit gelap berbutir
    a = Image.new("RGB", (256, 256), (42, 48, 58))
    da = ImageDraw.Draw(a)
    for _ in range(1800):
        x, y = rng.randrange(256), rng.randrange(256)
        v = rng.randint(28, 76)
        da.rectangle((x, y, x + 3, y + 3), fill=(v, v + 4, v + 10))
    save(a, "anode_graphite.jpg")

    # Katoda kobalt-oksida biru metalik
    k = Image.new("RGB", (256, 256), (29, 78, 152))
    dk = ImageDraw.Draw(k)
    for y in range(0, 256, 24):
        dk.line((0, y, 256, y), fill=(56, 132, 224), width=3)
    for x in range(0, 256, 24):
        dk.line((x, 0, x, 256), fill=(56, 132, 224), width=3)
    for _ in range(900):
        x, y = rng.randrange(256), rng.randrange(256)
        dk.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(96, 165, 250))
    save(k, "cathode_cobalt.jpg")


def main():
    make_phone_screen_game()
    make_phone_screen_crack()
    make_battery_pouch_foil()
    make_pcb_bms_board()
    make_snack_bag_foil()
    make_electrodes()
    print(f"Generated {len(os.listdir(OUT))} textures in {OUT}")


if __name__ == "__main__":
    main()
