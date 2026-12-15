#!/usr/bin/env python3
"""Generate all crisp 2D textures (signs, banners, shirt logo, night window, bedroom poster) for nyamuk_hilang_full_3d.py."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/nh3d_tex"
os.makedirs(OUT, exist_ok=True)
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def fnt(sz):
    return ImageFont.truetype(FONT_BOLD, sz)

def save_sign(fname, title, sub, bg, border, title_col, sub_col="#1e1814", w=768, h=384):
    im = Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(im)
    d.rectangle([10, 10, w-10, h-10], outline=border, width=16)
    d.text((w//2, int(h*0.38)), title, fill=title_col, font=fnt(64), anchor="mm")
    d.text((w//2, int(h*0.72)), sub, fill=sub_col, font=fnt(38), anchor="mm")
    im.save(os.path.join(OUT, fname))

# 1. Shirt logo TIM TIDUR
im = Image.new("RGBA", (512, 256), (22, 92, 128, 255))
d = ImageDraw.Draw(im)
d.rounded_rectangle([14, 14, 498, 242], radius=32, fill=(18, 70, 102, 255), outline=(255, 224, 72, 255), width=10)
d.text((256, 84), "TIM", fill=(255, 232, 82, 255), font=fnt(76), anchor="mm")
d.text((256, 174), "TIDUR", fill=(255, 232, 82, 255), font=fnt(76), anchor="mm")
im.save(os.path.join(OUT, "tim_tidur_logo.png"))

# 2. Diegetic 3D signs
save_sign("papan_dbd.png", "DBD & MALARIA", "KASUS: 0 • 700.000 SELAMAT", "#f5f2e6", "#1d854a", "#1d854a")
save_sign("papan_data.png", "3.500 JENIS", "YANG BERBAHAYA CUMA 40", "#eef4fc", "#2158a6", "#2158a6")
save_sign("papan_lowong.png", "LOWONGAN ALAM", "PENGHISAP DARAH: TERISI!", "#fff0cc", "#c82d22", "#c82d22")
save_sign("papan_kolam.png", "KANTIN IKAN", "STOK JENTIK HABIS", "#eaf6fa", "#1c6a8a", "#1c6a8a")

# 3. Warung banners (closed vs reopened!)
save_sign("spanduk_tutup.png", "OBAT NYAMUK 99% OFF", "TUTUP TOTAL", "#ffd21e", "#b8241c", "#b8241c", "#1e1610", w=896, h=300)
save_sign("spanduk_buka.png", "OBAT NYAMUK 99% OFF", "BUKA LAGI • STOK PENUH!", "#ffd21e", "#1d854a", "#b8241c", "#145e34", w=896, h=300)

# 4. Night starry window with crescent moon
im = Image.new("RGB", (512, 384), "#0b1430")
d = ImageDraw.Draw(im)
for y in range(384):
    r = int(11 + (y/384)*18); g = int(20 + (y/384)*28); b = int(48 + (y/384)*44)
    d.line([(0, y), (512, y)], fill=(r, g, b))
d.ellipse([330, 52, 416, 138], fill="#ffe89a")
d.ellipse([352, 44, 434, 126], fill="#122048")
for i in range(48):
    x = ((i * 89 + 23) % 480) + 16
    y = ((i * 61 + 17) % 260) + 14
    rad = 3 if i % 5 == 0 else 2
    d.ellipse([x-rad, y-rad, x+rad, y+rad], fill="#fff9e2")
d.rectangle([0, 305, 512, 384], fill="#09101f")
d.polygon([(35, 305), (130, 225), (225, 305)], fill="#09101f")
d.ellipse([325, 240, 440, 345], fill="#09101f")
im.save(os.path.join(OUT, "jendela_malam.png"))

# 5. Bedroom poster
im = Image.new("RGB", (320, 420), "#1b2e4d")
d = ImageDraw.Draw(im)
d.rectangle([10, 10, 310, 410], outline="#f5cf58", width=8)
d.ellipse([104, 72, 216, 184], fill="#f7d463")
d.ellipse([130, 62, 232, 166], fill="#1b2e4d")
d.text((160, 278), "TIM TIDUR", fill="#ffffff", font=fnt(42), anchor="mm")
d.text((160, 340), "8 JAM / MALAM", fill="#9ad2ff", font=fnt(24), anchor="mm")
im.save(os.path.join(OUT, "poster_kamar.png"))

print("ALL_9_TEXTURES_OK:", sorted(os.listdir(OUT)))
