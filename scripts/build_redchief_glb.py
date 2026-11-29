"""Latar "Tebusan Kepala Suku Merah" (Summit, Alabama ±1900) di Blender headless -> GLB untuk Remotion.
L1 jalan utama Summit, L2 rumah Dorset (luar + ruang tamu di ox+60), L3 gua di bukit (malam, api unggun),
L4 bukit & hutan pinus, L5 penampang gua (cutaway).
Memakai fungsi bantu + material dari build_terowongan_glb.py (bagian sebelum build_L1) dan tekstur
scripts/tex_redchief.py (blender/tex_redchief/*.png, di-pack ke GLB).

Pakai:
  blender -b -noaudio --python scripts/build_redchief_glb.py -- public/models/redchief.glb [L1,L2]
  BAKE=1 BAKE_SAMPLES=160 blender -b -noaudio --python scripts/build_redchief_glb.py -- public/models/redchief.glb
Koordinat Blender -> Three.js: X=X, Y(tinggi)=Z, Z=-Y. OX: L1 0, L2 400, L3 800, L4 1200, L5 1600.
"""
import os, sys, math, random

_HERE = os.path.dirname(os.path.abspath(__file__))
_SRC = open(os.path.join(_HERE, "build_terowongan_glb.py")).read()
_A = _SRC.index("# ====================================================================== L1 ")
_B = _SRC.index("def merge_for_export():")
exec(compile(_SRC[:_A], "terowongan_helpers", "exec"))  # material, B/CY/BALL/Q/WIN/TABLE/CHAIR/PLANT/...
_TAIL = _SRC[_B:]  # merge_for_export + bake (diolah di bawah)

TEX2 = os.path.join(ROOT, "blender", "tex_redchief")


def TIMG2(f):
    im = bpy.data.images.load(os.path.join(TEX2, f + ".png"))
    im.pack()
    return im


TM2 = lambda name, f, uv=1.0, rough=0.85: M(name, (1, 1, 1), roughness=rough, image=TIMG2(f), uv_scale=uv)
TM2("Papan_Lapuk", "papan_lapuk", 0.6)
TM2("Papan_Gelap", "papan_gelap", 0.6)
TM2("Papan_Putih", "papan_putih", 0.5)
TM2("Papan_Merah", "papan_merah", 0.5)
TM2("Papan_Hijau", "papan_hijau", 0.5)
TM2("Lantai_Papan", "lantai_papan", 0.5)
TM2("Jalan_Tanah", "jalan_tanah", 0.25, 1.0)
TM2("Rumput", "rumput", 0.3, 1.0)
TM2("Tanah_Hutan", "tanah_hutan", 0.3, 1.0)
TM2("Batu_Gua", "batu_gua", 0.5, 0.95)
TM2("Batu_Gelap", "batu_gelap", 0.5, 0.95)
TM2("Wallpaper_Victoria", "wallpaper_victoria", 0.7, 0.9)
for nm in ("store", "barber", "post", "summit", "saloon"):
    TM2("Papan_" + nm.capitalize(), "papan_" + nm, 1.0, 0.7)
TM2("Potret", "potret", 1.0, 0.6)
TM2("Poster", "poster", 1.0, 0.8)
for nm, col, kw in [
    ("Kuda_Cokelat", "#8a5a34", dict(roughness=0.8)), ("Kuda_Gelap", "#3a2618", dict(roughness=0.8)), ("Kulit_Pelana", "#5a3420", dict(roughness=0.6)),
    ("Daun_Pinus", "#2e5a34", dict(roughness=0.95)), ("Daun_Ek", "#4e7e3a", dict(roughness=0.95)), ("Daun_Poplar", "#6a9a44", dict(roughness=0.95)),
    ("Batang_Pohon", "#5a3e2a", dict(roughness=1.0)), ("Bunga_Merah", "#c83a3a", dict(roughness=0.8)), ("Bunga_Kuning", "#e8c040", dict(roughness=0.8)),
    ("Bunga_Ungu", "#8a5ab0", dict(roughness=0.8)), ("Api", "#ffb040", dict(roughness=0.5, emission=lin("#ff8a20"), emission_strength=8.0)),
    ("Api_Inti", "#fff0a0", dict(roughness=0.5, emission=lin("#ffd870"), emission_strength=12.0)), ("Bara", "#a83a1a", dict(roughness=0.7, emission=lin("#ff4a10"), emission_strength=2.5)),
    ("Arang", "#1c1612", dict(roughness=1.0)), ("Kentang", "#b8905a", dict(roughness=0.9)), ("Wol_Merah", "#8e2e2a", dict(roughness=1.0)),
    ("Wol_Kotak", "#5a6a8a", dict(roughness=1.0)), ("Tali", "#b89a66", dict(roughness=1.0)), ("Ayam", "#f0e8d8", dict(roughness=0.9)),
    ("Jengger", "#d02a2a", dict(roughness=0.7)), ("Bulu_Merah", "#d84a2a", dict(roughness=0.8)), ("Kaca_Jendela", "#9ab8c8", dict(roughness=0.08, metallic=0.2)),
    ("Kaca_Hangat", "#ffd890", dict(roughness=0.2, emission=lin("#ffc060"), emission_strength=2.0)), ("Bulan", "#f4f0dc", dict(roughness=0.5, emission=lin("#f0f0ff"), emission_strength=3.0)),
    ("Kelelawar", "#1a1418", dict(roughness=0.9)), ("Akar", "#6a4a2e", dict(roughness=1.0)), ("Seng", "#8a8e8a", dict(roughness=0.55, metallic=0.6)),
    ("Bukit_Jauh", "#7a9a6a", dict(roughness=1.0)), ("Bukit_Biru", "#6a7aa0", dict(roughness=1.0)), ("Cat_Putih", "#f0ece2", dict(roughness=0.8)),
    ("Plafon_Kayu", "#8a6a48", dict(roughness=0.9)), ("Bata_Perapian", "#9a4a34", dict(roughness=0.9)),
]:
    M(nm, lin(col), **kw)


# ---------------------------------------------------------------- objek bantu era 1900
def BARREL(name, x, y, z, col, s=1.0):
    CY(name, (x, y, z + 0.45 * s), 0.3 * s, 0.9 * s, "Papan_Gelap", col, segs=14, r2=0.3 * s)
    CY(name + "_perut", (x, y, z + 0.45 * s), 0.34 * s, 0.5 * s, "Papan_Gelap", col, segs=14)
    for h in (0.12, 0.78):
        CY(f"{name}_ring{h}", (x, y, z + h * s), 0.335 * s, 0.05 * s, "Besi_Hitam", col, segs=14)


def SACK(name, x, y, z, col, s=1.0, seed=1):
    BALL(name, (x, y, z + 0.28 * s), 0.3 * s, "Karung", col, scale=(1.0, 0.85, 1.1), jit=0.12, seed=seed, sub=2)
    CY(name + "_ikat", (x, y, z + 0.62 * s), 0.08 * s, 0.12 * s, "Tali", col, segs=8)


def CRATE(name, x, y, z, col, s=0.6):
    B(name, (x, y, z + s / 2), (s, s, s), "Papan_Lapuk", col, uv=0.8)
    for k in (-1, 1):
        B(f"{name}_x{k}", (x, y - s / 2 - 0.01, z + s / 2), (s * 1.3, 0.03, 0.08), "Papan_Gelap", col, rot=(0, k * 0.78, 0))


def PINE(name, x, y, z, col, h=7.0, seed=1):
    r = random.Random(seed)
    CY(name + "_btg", (x, y, z + h * 0.18), 0.22 * h / 7, h * 0.36, "Batang_Pohon", col, segs=8)
    for i in range(5):
        hh = h * (0.28 + i * 0.15)
        rr = h * (0.3 - i * 0.05) * r.uniform(0.9, 1.1)
        CY(f"{name}_d{i}", (x, y, z + hh), rr, h * 0.26, "Daun_Pinus", col, segs=9, r2=0.02)


def POPLAR(name, x, y, z, col, h=8.0, seed=2):
    CY(name + "_btg", (x, y, z + h * 0.2), 0.16, h * 0.4, "Batang_Pohon", col, segs=8)
    BALL(name + "_daun", (x, y, z + h * 0.62), h * 0.17, "Daun_Poplar", col, scale=(1, 1, 2.4), jit=0.18, seed=seed, sub=2)


def OAK(name, x, y, z, col, s=1.0, seed=3):
    r = random.Random(seed)
    CY(name + "_btg", (x, y, z + 1.6 * s), 0.45 * s, 3.2 * s, "Batang_Pohon", col, segs=12, r2=0.32 * s)
    for k in range(3):
        a = k * 2.1 + 0.4
        B(f"{name}_dahan{k}", (x + math.cos(a) * 0.9 * s, y + math.sin(a) * 0.9 * s, z + 3.4 * s), (2.0 * s, 0.22 * s, 0.22 * s), "Batang_Pohon", col, rot=(0, -0.5, a))
    for k in range(9):
        BALL(f"{name}_daun{k}", (x + r.uniform(-2.2, 2.2) * s, y + r.uniform(-2.0, 2.0) * s, z + (4.2 + r.uniform(-0.6, 1.2)) * s), r.uniform(1.4, 2.0) * s, "Daun_Ek", col, jit=0.2, seed=seed + k, sub=2)


def BUSH(name, x, y, z, col, s=1.0, seed=4, mat="Daun_Ek"):
    r = random.Random(seed)
    for k in range(4):
        BALL(f"{name}{k}", (x + r.uniform(-0.5, 0.5) * s, y + r.uniform(-0.4, 0.4) * s, z + 0.35 * s), r.uniform(0.4, 0.6) * s, mat, col, jit=0.2, seed=seed + k, sub=1)


def ROCK(name, x, y, z, r, col, seed=5, mat="Batu_Gua", sc=(1, 1, 0.7)):
    BALL(name, (x, y, z), r, mat, col, scale=sc, jit=0.25, seed=seed, sub=2)


def HORSE(name, x, y, z, col, face=1, mat="Kuda_Cokelat"):
    """kuda sederhana menghadap +X (face=1) / -X"""
    f = face
    BALL(name + "_badan", (x, y, z + 1.35), 0.55, mat, col, scale=(1.75, 0.8, 0.85), sub=2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            CY(f"{name}_kaki{sx}{sy}", (x + sx * 0.62, y + sy * 0.22, z + 0.55), 0.08, 1.1, mat, col, segs=8, r2=0.07)
            CY(f"{name}_kuku{sx}{sy}", (x + sx * 0.62, y + sy * 0.22, z + 0.05), 0.1, 0.1, "Kuda_Gelap", col, segs=8)
    B(name + "_leher", (x + f * 0.95, y, z + 1.85), (0.36, 0.34, 0.95), mat, col, rot=(0, f * 0.55, 0))
    BALL(name + "_kepala", (x + f * 1.32, y, z + 2.2), 0.24, mat, col, scale=(1.7, 0.75, 0.8), sub=2)
    B(name + "_surai", (x + f * 0.88, y, z + 2.0), (0.12, 0.1, 0.95), "Kuda_Gelap", col, rot=(0, f * 0.55, 0))
    B(name + "_ekor", (x - f * 1.05, y, z + 1.1), (0.1, 0.12, 0.8), "Kuda_Gelap", col, rot=(0, -f * 0.3, 0))
    for sy in (-1, 1):
        B(f"{name}_telinga{sy}", (x + f * 1.18, y + sy * 0.08, z + 2.45), (0.06, 0.05, 0.16), mat, col)
    B(name + "_pelana", (x - f * 0.05, y, z + 1.82), (0.7, 0.92, 0.1), "Kulit_Pelana", col)


def WHEEL(name, x, y, z, r, col, axis_y=True):
    rot = (PI / 2, 0, 0) if axis_y else (0, PI / 2, 0)
    RING(name, (x, y, z), r, r - 0.06, 0.06, "Papan_Gelap", col, rot=rot, segs=24)
    CY(name + "_as", (x, y, z), 0.07, 0.12, "Besi_Hitam", col, rot=rot, segs=10)
    for k in range(6):
        a = k * PI / 6
        B(f"{name}_jari{k}", (x, y, z), (2 * r - 0.1, 0.03, 0.03) if axis_y else (0.03, 2 * r - 0.1, 0.03), "Papan_Gelap", col, rot=(0, a, 0) if axis_y else (a, 0, 0))


def BUGGY(name, x, y, z, col):
    B(name + "_bak", (x, y, z + 0.95), (1.8, 1.1, 0.45), "Papan_Hijau", col, bevel=0.03)
    B(name + "_kursi", (x - 0.2, y, z + 1.3), (0.6, 1.0, 0.25), "Kulit_Pelana", col)
    B(name + "_sandar", (x - 0.5, y, z + 1.55), (0.08, 1.0, 0.5), "Kulit_Pelana", col)
    for sx, r in ((-0.6, 0.6), (0.65, 0.45)):
        for sy in (-1, 1):
            WHEEL(f"{name}_roda{sx}{sy}", x + sx, y + sy * 0.62, z + r, r, col)
    for sy in (-1, 1):
        B(f"{name}_galah{sy}", (x + 1.9, y + sy * 0.35, z + 0.85), (2.2, 0.05, 0.05), "Papan_Gelap", col)


def LAMP_OIL(name, x, y, col, h=3.2):
    CY(name + "_tiang", (x, y, h / 2), 0.07, h, "Papan_Gelap", col, segs=8)
    B(name + "_kotak", (x, y, h + 0.22), (0.3, 0.3, 0.42), "Kaca_Hangat", col)
    S.add_hip_roof(name + "_atap", (x, y, h + 0.43), 0.42, 0.42, 0.2, 0.0, "Besi_Hitam", col)


def PICKET(name, x0, x1, y, col, h=1.0, mat="Cat_Putih"):
    n = int(abs(x1 - x0) / 0.22)
    for k in range(n):
        x = x0 + (x1 - x0) * k / max(1, n - 1)
        B(f"{name}{k}", (x, y, h / 2), (0.1, 0.04, h), mat, col)
        S.add_hip_roof(f"{name}u{k}", (x, y, h), 0.1, 0.04, 0.08, 0.0, mat, col)
    for zz in (0.3, h - 0.2):
        B(f"{name}_rel{zz}", (0.5 * (x0 + x1), y + 0.04, zz), (abs(x1 - x0), 0.04, 0.08), mat, col)


def RAILFENCE(name, x0, x1, y, col):
    n = int(abs(x1 - x0) / 2.4) + 1
    for k in range(n):
        x = x0 + (x1 - x0) * k / max(1, n - 1)
        CY(f"{name}_p{k}", (x, y, 0.6), 0.08, 1.2, "Batang_Pohon", col, segs=7)
    for zz in (0.45, 0.95):
        B(f"{name}_r{zz}", (0.5 * (x0 + x1), y, zz), (abs(x1 - x0), 0.09, 0.09), "Batang_Pohon", col, rot=(0.0, 0.02, 0))


def CHICKEN(name, x, y, col, rot=0.0):
    BALL(name, (x, y, 0.2), 0.14, "Ayam", col, scale=(1.3, 0.9, 1.0), sub=1)
    BALL(name + "_k", (x + 0.15 * math.cos(rot), y + 0.15 * math.sin(rot), 0.36), 0.07, "Ayam", col, sub=1)
    B(name + "_j", (x + 0.15 * math.cos(rot), y + 0.15 * math.sin(rot), 0.44), (0.05, 0.02, 0.05), "Jengger", col)


def FIRE(name, x, y, z, col, s=1.0):
    for k in range(9):
        a = 2 * PI * k / 9
        ROCK(f"{name}_batu{k}", x + math.cos(a) * 0.55 * s, y + math.sin(a) * 0.55 * s, z + 0.08, 0.16 * s, col, seed=k + 40, mat="Batu_Gelap")
    for k in range(4):
        a = k * PI / 4
        B(f"{name}_kayu{k}", (x, y, z + 0.12), (0.85 * s, 0.11 * s, 0.11 * s), "Arang", col, rot=(0, 0.2, a))
    DISC(name + "_bara", (x, y, z + 0.03), 0.4 * s, "Bara", col, axis="Z")
    for k, (dx, dy, h) in enumerate(((0, 0, 0.75), (0.15, 0.08, 0.5), (-0.14, -0.06, 0.55), (0.05, -0.15, 0.45))):
        CY(f"{name}_api{k}", (x + dx * s, y + dy * s, z + 0.12 + h * s / 2), 0.17 * s, h * s, "Api", col, segs=8, r2=0.01)
    CY(name + "_inti", (x, y, z + 0.3 * s), 0.1 * s, 0.4 * s, "Api_Inti", col, segs=8, r2=0.01)


# ====================================================================== L1 · jalan utama Summit (siang)
def STORE(name, x, w, h, wall, sign, col, y0=6.0, d=7.0):
    B(name + "_badan", (x, y0 + d / 2, h / 2), (w, d, h), wall, col, uv=0.5)
    S.add_hip_roof(name + "_atap", (x, y0 + d / 2, h), w + 0.2, d + 0.2, 1.1, 1.0, "Seng", col)
    B(name + "_muka", (x, y0 - 0.05, (h + 1.4) / 2), (w + 0.1, 0.2, h + 1.4), wall, col, uv=0.5)  # false front
    B(name + "_lisMuka", (x, y0 - 0.2, h + 1.42), (w + 0.4, 0.3, 0.14), "Papan_Gelap", col)
    Q(name + "_papan", (x, y0 - 0.17, h + 0.55), w * 0.8, w * 0.8 / 4, "-Y", sign, col)
    B(name + "_pintu", (x, y0 - 0.17, 1.15), (1.1, 0.06, 2.3), "Papan_Gelap", col)
    B(name + "_gagang", (x + 0.38, y0 - 0.23, 1.1), (0.06, 0.06, 0.1), "Kuningan", col)
    for sx in (-1, 1):
        WIN(f"{name}_jdl{sx}", x + sx * (w * 0.3), y0 - 0.15, 1.55, 1.1, 1.4, col, shutter=None)
        WIN(f"{name}_jdlA{sx}", x + sx * (w * 0.25), y0 - 0.15, h - 0.6, 0.8, 1.0, col, shutter="Jendela_Hijau")
    # teras papan + atap teras bertiang
    B(name + "_teras", (x, y0 - 1.25, 0.15), (w, 2.4, 0.3), "Lantai_Papan", col, uv=0.5)
    B(name + "_atapTeras", (x, y0 - 1.35, 2.85), (w + 0.2, 2.7, 0.08), "Seng", col, rot=(-0.12, 0, 0))
    for sx in (-1, 0, 1):
        CY(f"{name}_tiang{sx}", (x + sx * (w / 2 - 0.15), y0 - 2.35, 1.45), 0.07, 2.6, "Papan_Lapuk", col, segs=8)


def build_L1(ox):
    c = "L1_Kota"
    B("Jalan", (ox, 0, -0.1), (140, 9, 0.2), "Jalan_Tanah", c, uv=1.0)
    B("Tanah", (ox, 0, -0.3), (320, 320, 0.2), "Rumput", c, uv=0.25)
    B("Bahu", (ox, -6.5, -0.06), (140, 4, 0.2), "Tanah_Hutan", c, uv=0.5)
    xs = [(-17.5, 7.0, 5.2, "Papan_Merah", "Papan_Hotel"), (-9.6, 7.6, 4.6, "Papan_Lapuk", "Papan_Store"),
          (-2.2, 6.0, 4.2, "Papan_Putih", "Papan_Barber"), (4.6, 6.6, 4.6, "Papan_Hijau", "Papan_Post"), (12.0, 7.4, 5.0, "Papan_Lapuk", "Papan_Saloon")]
    for i, (x, w, h, wall, sign) in enumerate(xs):
        STORE(f"Toko{i}", ox + x, w, h, wall, sign.replace("Papan_Hotel", "Papan_Saloon"), c)
    # isi teras: tong, karung, peti, bangku, poster, sapu
    BARREL("Tong0", ox - 12.4, 4.2, 0.3, c)
    BARREL("Tong1", ox - 11.7, 4.5, 0.3, c, s=0.9)
    for k in range(4):
        SACK(f"Karung{k}", ox - 8.3 + k * 0.55, 4.3 + (k % 2) * 0.25, 0.3, c, s=0.8, seed=k)
    CRATE("Peti0", ox - 6.9, 4.6, 0.3, c)
    CRATE("Peti1", ox - 6.9, 4.6, 0.9, c, s=0.45)
    B("Bangku", (ox - 3.5, 5.3, 0.75), (2.0, 0.45, 0.08), "Papan_Gelap", c)
    for sx in (-1, 1):
        B(f"BangkuKaki{sx}", (ox - 3.5 + sx * 0.85, 5.3, 0.52), (0.08, 0.4, 0.45), "Papan_Gelap", c)
    CY("TiangCukur", (ox - 0.6, 4.0, 1.4), 0.12, 1.6, "Cat_Putih", c, segs=12)
    for k in range(4):
        B(f"GarisCukur{k}", (ox - 0.6, 3.88, 0.8 + k * 0.38), (0.25, 0.02, 0.1), "Bendera_Merah", c, rot=(0, 0.5, 0))
    Q("Poster0", (ox + 2.3, 5.83, 1.6), 0.75, 1.0, "-Y", "Poster", c)
    Q("Poster1", (ox + 8.0, 5.83, 1.5), 0.75, 1.0, "-Y", "Poster", c)
    B("KotakSurat", (ox + 6.2, 4.4, 0.95), (0.5, 0.4, 0.6), "Bendera_Biru", c)
    BARREL("Tong2", ox + 14.8, 4.3, 0.3, c)
    CRATE("Peti2", ox + 9.6, 4.4, 0.3, c)
    # tiang tambat + kuda + kereta + pompa + lampu minyak + palung air
    B("TambatRel", (ox - 9.6, 2.2, 0.95), (4.4, 0.1, 0.1), "Papan_Gelap", c)
    for sx in (-1, 1):
        CY(f"TambatTiang{sx}", (ox - 9.6 + sx * 2.1, 2.2, 0.5), 0.07, 1.0, "Papan_Gelap", c, segs=8)
    HORSE("Kuda0", ox - 10.4, 1.5, 0, c, face=1)
    HORSE("Kuda1", ox - 8.6, 1.4, 0, c, face=1, mat="Kuda_Gelap")
    B("Palung", (ox - 13.5, 2.4, 0.3), (1.8, 0.6, 0.5), "Papan_Lapuk", c)
    B("PalungAir", (ox - 13.5, 2.4, 0.5), (1.6, 0.45, 0.04), "Air_Got", c)
    BUGGY("Kereta", ox + 7.5, -1.5, 0, c)
    HORSE("KudaKereta", ox + 10.3, -1.5, 0, c, face=1)
    CY("Pompa", (ox + 1.5, 2.0, 0.6), 0.1, 1.2, "Besi_Hitam", c, segs=8)
    B("PompaLengan", (ox + 1.5, 1.8, 1.25), (0.05, 0.6, 0.05), "Besi_Hitam", c, rot=(0.4, 0, 0))
    B("PompaCerat", (ox + 1.5, 1.85, 0.85), (0.08, 0.25, 0.08), "Besi_Hitam", c)
    for k, x in enumerate((-14.0, -5.8, 1.0, 8.4, 16.0)):
        LAMP_OIL(f"LampuJalan{k}", ox + x, 3.1, c)
    for k in range(6):
        CHICKEN(f"Ayam{k}", ox - 4 + k * 1.3 + (k % 2) * 0.4, -1.0 - (k % 3) * 0.6, c, rot=k * 1.1)
    # sisi selatan jauh: pagar, papan "SUMMIT", pohon
    Q("PapanSummit", (ox - 20.5, -5.6, 1.8), 2.6, 0.95, "-Y", "Papan_Summit", c)
    Q("PapanSummitB", (ox - 20.5, -5.62, 1.8), 2.6, 0.95, "Y", "Papan_Summit", c)
    for sx in (-1, 1):
        CY(f"TiangSummit{sx}", (ox - 20.5 + sx * 1.15, -5.6, 1.0), 0.08, 2.0, "Papan_Gelap", c, segs=8)
    RAILFENCE("PagarSelatan", ox - 30, ox + 30, -7.5, c)
    for k, x in enumerate((-26, -14, 3, 18, 27)):
        OAK(f"Ek{k}", ox + x, -11 - (k % 2) * 3, 0, c, s=0.9, seed=k + 3)
    for k, x in enumerate((-24, 22, 30)):
        OAK(f"EkB{k}", ox + x, 14 + k, 0, c, s=1.1, seed=k + 20)
    for k in range(10):
        PINE(f"PinusB{k}", ox - 40 + k * 9, 24 + (k % 3) * 4, 0, c, h=9 + (k % 3), seed=k)
    for i in range(6):
        BALL(f"BukitJauh{i}", (ox - 150 + i * 60, 160, -10), 55, "Bukit_Jauh", "Langit", scale=(1.6, 1.0, 0.55), sub=2)


# ====================================================================== L2 · rumah Dorset (luar) + ruang tamu (ox+60)
def build_L2(ox):
    c = "L2_Dorset"
    B("Halaman", (ox, 0, -0.1), (120, 120, 0.2), "Rumput", c, uv=0.3)
    B("JalanDepan", (ox, -6.5, -0.04), (120, 5, 0.12), "Jalan_Tanah", c, uv=0.6)
    B("JalanSetapak", (ox, 1.5, -0.03), (1.4, 9, 0.1), "Jalan_Tanah", c, uv=0.6)
    hy, W, D, H = 9.0, 11.0, 7.5, 6.6
    rumah = B("Rumah", (ox, hy + D / 2, H / 2), (W, D, H), "Papan_Putih", c, uv=0.45)
    S.add_hip_roof("AtapRumah", (ox, hy + D / 2, H), W + 0.8, D + 0.8, 2.4, 0.55, "Atap_Genteng", c)
    B("Cerobong", (ox + 3.2, hy + D / 2 + 1, H + 1.6), (0.8, 0.8, 3.0), "Bata_Perapian", c)
    for k, x in enumerate((-3.8, -1.6, 1.6, 3.8)):
        WIN(f"JdlAtas{k}", ox + x, hy - 0.02, 4.9, 1.0, 1.5, c, shutter="Jendela_Hijau")
    for k, x in enumerate((-3.6, 3.6)):
        WIN(f"JdlBawah{k}", ox + x, hy - 0.02, 1.9, 1.2, 1.7, c, shutter="Jendela_Hijau")
    B("Pintu", (ox, hy - 0.05, 1.2), (1.1, 0.08, 2.4), "Papan_Hijau", c)
    B("KusenPintu", (ox, hy - 0.08, 2.5), (1.4, 0.12, 0.14), "Cat_Putih", c)
    B("GagangPintu", (ox + 0.38, hy - 0.12, 1.15), (0.06, 0.06, 0.1), "Kuningan", c)
    # teras depan: lantai, tangga, tiang, pagar, atap, kursi goyang, pot
    B("Teras", (ox, hy - 1.4, 0.3), (W, 2.8, 0.6), "Lantai_Papan", c, uv=0.5)
    for k in range(3):
        B(f"Tangga{k}", (ox, hy - 3.0 - k * 0.3 + 0.3, 0.1 + k * 0.0 + (2 - k) * 0.2 - 0.2), (2.0, 0.3, 0.2 + (2 - k) * 0.2), "Lantai_Papan", c)
    B("AtapTeras", (ox, hy - 1.5, 3.25), (W + 0.3, 3.2, 0.1), "Atap_Genteng", c, rot=(-0.15, 0, 0))
    for k, x in enumerate((-5.3, -2.7, -1.0, 1.0, 2.7, 5.3)):
        CY(f"TiangTeras{k}", (ox + x, hy - 2.7, 1.9), 0.09, 2.6, "Cat_Putih", c, segs=10)
    for sx in (-1, 1):
        B(f"PagarTeras{sx}", (ox + sx * 3.4, hy - 2.7, 1.25), (3.6, 0.06, 0.06), "Cat_Putih", c)
        for k in range(12):
            B(f"JerujiTeras{sx}{k}", (ox + sx * (1.8 + k * 0.28), hy - 2.7, 0.95), (0.04, 0.04, 0.6), "Cat_Putih", c)
    # kursi goyang di teras
    B("KursiGoyang", (ox - 3.0, hy - 1.2, 1.05), (0.55, 0.5, 0.06), "Papan_Gelap", c)
    B("KursiGoyangSandar", (ox - 3.0, hy - 0.95, 1.45), (0.55, 0.05, 0.8), "Papan_Gelap", c, rot=(-0.15, 0, 0))
    for sx in (-1, 1):
        B(f"KursiGoyangLengkung{sx}", (ox - 3.0 + sx * 0.25, hy - 1.2, 0.68), (0.04, 0.9, 0.06), "Papan_Gelap", c, rot=(0.12, 0, 0))
        B(f"KursiGoyangKaki{sx}", (ox - 3.0 + sx * 0.25, hy - 1.2, 0.85), (0.04, 0.04, 0.35), "Papan_Gelap", c)
    for k, x in enumerate((-4.9, 4.9)):
        PLANT(f"PotTeras{k}", ox + x, hy - 0.7, 0.6, c, s=0.8, seed=k + 11)
    B("KesetPintu", (ox, hy - 0.5, 0.61), (1.0, 0.6, 0.01), "Kain_Merah", c)
    # pagar piket + gerbang + kotak surat + bunga
    PICKET("Piket0", ox - 12, ox - 0.9, 0.0, c)
    PICKET("Piket1", ox + 0.9, ox + 12, 0.0, c)
    CY("TiangSurat", (ox + 1.6, -0.5, 0.6), 0.06, 1.2, "Papan_Gelap", c, segs=8)
    B("KotakSuratD", (ox + 1.6, -0.5, 1.3), (0.5, 0.3, 0.3), "Seng", c, bevel=0.06)
    B("BenderaSurat", (ox + 1.88, -0.5, 1.45), (0.03, 0.05, 0.25), "Bendera_Merah", c)
    r = random.Random(7)
    for k in range(26):
        x = ox + (-11 + k * 0.85 if k < 13 else 1.5 + (k - 13) * 0.8)
        BALL(f"Bunga{k}", (x, 0.7 + r.uniform(0, 0.3), 0.3), 0.16, ["Bunga_Merah", "Bunga_Kuning", "Bunga_Ungu"][k % 3], c, sub=1)
        BALL(f"DaunBunga{k}", (x, 0.75, 0.15), 0.22, "Daun", c, scale=(1, 1, 0.6), sub=1)
    for k, x in enumerate((-5.0, 5.0)):
        BUSH(f"SemakRumah{k}", ox + x, hy - 3.6, 0, c, s=1.1, seed=k + 30)
    # pohon ek + ayunan ban
    OAK("EkBesar", ox - 9, 4.5, 0, c, s=1.3, seed=9)
    B("CabangAyun", (ox - 7.6, 4.5, 4.4), (2.8, 0.25, 0.25), "Batang_Pohon", c)
    for sy in (-1, 1):
        B(f"TaliAyun{sy}", (ox - 6.6, 4.5 + sy * 0.05, 3.05), (0.03, 0.03, 2.6), "Tali", c)
    RING("BanAyun", (ox - 6.6, 4.5, 1.45), 0.45, 0.26, 0.2, "Ban", c, rot=(0, 0, 0))
    OAK("EkKanan", ox + 10, 7, 0, c, s=1.0, seed=17)
    for k in range(8):
        PINE(f"PinusBlk{k}", ox - 24 + k * 7, 22 + (k % 2) * 4, 0, c, h=10, seed=k + 50)
    for i in range(5):
        BALL(f"BukitDorset{i}", (ox - 120 + i * 60, 150, -10), 55, "Bukit_Jauh", "Langit", scale=(1.6, 1.0, 0.55), sub=2)
    build_L2_ruang(ox + 60)


def build_L2_ruang(ox):
    """ruang tamu Dorset: perapian, jam lemari, potret, meja tulis, kursi goyang, karpet, lampu minyak"""
    c = "L2_Dorset"
    W, D, H = 7.0, 6.0, 3.4
    B("RLantai", (ox, 0, -0.05), (W, D, 0.1), "Lantai_Papan", c, uv=0.6)
    B("RDindingBlk", (ox, D / 2, H / 2), (W, 0.2, H), "Wallpaper_Victoria", c, uv=0.6)
    kiri = B("RDindingKiri", (ox - W / 2, 0, H / 2), (0.2, D, H), "Wallpaper_Victoria", c, uv=0.6)
    CUT(kiri, [B("RJdlCut", (ox - W / 2, 0.0, 1.8), (1.0, 1.4, 1.8), "Wallpaper_Victoria", c)])
    B("RDindingKanan", (ox + W / 2, 0, H / 2), (0.2, D, H), "Wallpaper_Victoria", c, uv=0.6)
    for nm, (x, y, sx, sy) in {"B": (0, D / 2 - 0.12, W, 0.06), "Ki": (-W / 2 + 0.12, 0, 0.06, D), "Ka": (W / 2 - 0.12, 0, 0.06, D)}.items():
        B(f"RLambris{nm}", (ox + x, y, 0.5), (sx, sy, 1.0), "Papan_Gelap", c)
        B(f"RList{nm}", (ox + x, y, 1.02), (sx, sy + 0.04, 0.06), "Wood_Trim", c)
        B(f"RPlint{nm}", (ox + x, y, H - 0.1), (sx, sy + 0.06, 0.2), "Cat_Putih", c)
    # jendela kiri + tirai
    B("RKacaJdl", (ox - W / 2, 0.0, 1.8), (0.04, 1.4, 1.8), "Kaca_Jendela", c)
    B("RPalangJdl", (ox - W / 2 + 0.05, 0.0, 1.8), (0.05, 1.4, 0.05), "Cat_Putih", c)
    for sy in (-1, 1):
        B(f"RTirai{sy}", (ox - W / 2 + 0.22, sy * 0.95, 1.9), (0.08, 0.45, 2.4), "Kain_Hijau", c)
    B("RRelTirai", (ox - W / 2 + 0.25, 0, 3.15), (0.05, 2.6, 0.05), "Kuningan", c)
    # perapian di dinding belakang + api + rak perapian + jam + potret
    px = ox + 0.6
    per = B("Perapian", (px, D / 2 - 0.35, 0.75), (2.0, 0.6, 1.5), "Bata_Perapian", c)
    CUT(per, [B("PerapianCut", (px, D / 2 - 0.6, 0.45), (1.1, 0.7, 0.85), "Bata_Perapian", c)])
    B("LubangPerapian", (px, D / 2 - 0.14, 0.45), (1.1, 0.04, 0.85), "Arang", c)
    FIRE("ApiPerapian", px, D / 2 - 0.4, 0.02, c, s=0.45)
    B("RakPerapian", (px, D / 2 - 0.62, 1.55), (2.3, 0.4, 0.1), "Papan_Gelap", c)
    DISC("JamRak", (px, D / 2 - 0.55, 1.82), 0.18, "Clock_Face", c)
    B("JamRakBadan", (px, D / 2 - 0.5, 1.8), (0.45, 0.15, 0.48), "Papan_Gelap", c)
    for sx in (-1, 1):
        CY(f"LilinRak{sx}", (px + sx * 0.8, D / 2 - 0.55, 1.72), 0.04, 0.24, "Cat_Putih", c, segs=8)
        BALL(f"ApiLilin{sx}", (px + sx * 0.8, D / 2 - 0.55, 1.88), 0.035, "Api_Inti", c, scale=(1, 1, 1.8), sub=1)
    Q("PotretDorset", (px, D / 2 - 0.12, 2.5), 0.8, 1.0, "-Y", "Potret", c)
    B("BingkaiPotret", (px, D / 2 - 0.1, 2.5), (0.95, 0.04, 1.15), "Emas", c)
    # jam lemari (grandfather clock)
    B("JamLemari", (ox - 2.6, D / 2 - 0.35, 1.05), (0.6, 0.45, 2.1), "Papan_Gelap", c)
    DISC("JamLemariMuka", (ox - 2.6, D / 2 - 0.59, 1.75), 0.2, "Clock_Face", c)
    B("JamLemariKaca", (ox - 2.6, D / 2 - 0.59, 0.9), (0.3, 0.02, 0.8), "Kaca_Gelap", c)
    CY("Bandul", (ox - 2.6, D / 2 - 0.62, 0.75), 0.08, 0.03, "Kuningan", c, rot=(PI / 2, 0, 0), segs=12)
    # meja tulis + kursi + lampu minyak + kertas + pena
    TABLE("MejaTulis", ox + 2.4, 1.2, 0, 1.5, 0.8, 0.78, "Wood_Desk", c)
    B("LaciMejaTulis", (ox + 2.4, 0.78, 0.62), (1.4, 0.04, 0.26), "Wood_Desk_Dark", c)
    CHAIR("KursiTulis", ox + 2.4, 0.4, 0, c, face=-1)
    CY("LampuMinyakKaki", (ox + 2.9, 1.35, 0.86), 0.09, 0.12, "Kuningan", c, segs=12)
    CY("LampuMinyakKaca", (ox + 2.9, 1.35, 1.08), 0.07, 0.3, "Kaca_Hangat", c, segs=12, r2=0.05)
    for k in range(3):
        B(f"KertasTulis{k}", (ox + 2.2 + k * 0.1, 1.1 - k * 0.05, 0.825 + k * 0.003), (0.3, 0.4, 0.003), "Kertas", c, rot=(0, 0, 0.2 * k))
    CY("Tinta", (ox + 1.9, 1.4, 0.86), 0.05, 0.08, "Kaca_Gelap", c, segs=10)
    # kursi goyang + karpet + rak buku + tanaman + lampu gantung
    B("RKursiGoyang", (ox - 1.0, 0.6, 0.48), (0.6, 0.55, 0.06), "Papan_Gelap", c)
    B("RKursiGoyangSandar", (ox - 1.0, 0.88, 0.95), (0.6, 0.05, 0.9), "Papan_Gelap", c, rot=(-0.15, 0, 0))
    for sx in (-1, 1):
        B(f"RKursiGoyangLengkung{sx}", (ox - 1.0 + sx * 0.28, 0.6, 0.08), (0.04, 0.95, 0.06), "Papan_Gelap", c, rot=(0.12, 0, 0))
        B(f"RKursiGoyangKaki{sx}", (ox - 1.0 + sx * 0.28, 0.6, 0.27), (0.04, 0.04, 0.4), "Papan_Gelap", c)
    B("Karpet", (ox - 0.3, 0.8, 0.005), (3.4, 2.4, 0.01), "Kain_Merah", c)
    B("KarpetTepi", (ox - 0.3, 0.8, 0.004), (3.6, 2.6, 0.01), "Emas", c)
    B("RakBuku", (ox + W / 2 - 0.3, -1.2, 1.1), (0.4, 1.5, 2.2), "Papan_Gelap", c)
    Q("RakBukuIsi", (ox + W / 2 - 0.51, -1.2, 1.1), 1.4, 2.0, "-X", "Rak_Buku", c)
    PLANT("RTanaman", ox - W / 2 + 0.5, 2.3, 0, c, s=1.2, seed=21)
    CY("RTaliLampu", (ox, 0.6, H - 0.25), 0.012, 0.5, "Selang", c, segs=6)
    CY("RLampuGantung", (ox, 0.6, H - 0.65), 0.28, 0.35, "Kaca_Hangat", c, segs=14, r2=0.12)
    B("RPlafon", (ox, 0.3, H + 0.1), (W, D + 0.6, 0.2), "Plafon_Krem", c)


# ====================================================================== L3 · gua di bukit (malam, api unggun)
def build_L3(ox):
    c = "L3_Gua"
    r = random.Random(31)
    B("LantaiGua", (ox, 0, -0.05), (14, 14, 0.1), "Tanah_Hutan", c, uv=0.5)
    B("TanahLuar", (ox, -16, -0.12), (80, 22, 0.2), "Tanah_Hutan", c, uv=0.4)
    # dinding gua: cincin batu besar (terbuka ke -Y), langit-langit batu pipih
    for k in range(15):
        a = PI * 0.08 + (PI * 1.84) * k / 14  # 0..~PI: dari kanan memutar lewat belakang ke kiri
        ang = -PI * 0.08 + a
        rr = 4.6 + r.uniform(-0.3, 0.4)
        x, y = math.cos(ang) * rr, math.sin(ang) * rr + 0.8
        if y < -1.2:
            continue
        ROCK(f"DindingGua{k}", ox + x, y, 1.3, r.uniform(1.5, 2.0), c, seed=k, sc=(1.0, 1.0, 1.25))
        ROCK(f"DindingGuaA{k}", ox + x * 0.92, y * 0.92 + 0.1, 3.2, r.uniform(1.3, 1.7), c, seed=k + 60, sc=(1.1, 1.1, 0.8))
    for k in range(7):
        ROCK(f"Atap{k}", ox + r.uniform(-2.6, 2.6), r.uniform(0.2, 3.6), 4.6 + r.uniform(0, 0.4), r.uniform(1.8, 2.4), c, seed=k + 80, sc=(1.2, 1.2, 0.55), mat="Batu_Gelap")
    for sx in (-1, 1):  # bibir mulut gua
        ROCK(f"Bibir{sx}", ox + sx * 3.9, -1.6, 1.8, 1.7, c, seed=90 + sx, sc=(0.8, 1.0, 1.5))
    ROCK("BibirAtas", ox, -1.4, 4.4, 2.6, c, seed=95, sc=(1.6, 0.8, 0.5), mat="Batu_Gelap")
    # akar menjuntai + kelelawar
    for k in range(10):
        x, y = ox + r.uniform(-2.5, 2.5), r.uniform(-1.0, 3.0)
        CY(f"Akar{k}", (x, y, 3.6 - k % 3 * 0.2), 0.02, r.uniform(0.6, 1.4), "Akar", c, segs=5, rot=(r.uniform(-0.2, 0.2), r.uniform(-0.2, 0.2), 0))
    for k in range(3):
        x, y = ox + 1.6 - k * 1.2, 3.2 - k * 0.3
        BALL(f"Kelelawar{k}", (x, y, 3.55), 0.08, "Kelelawar", c, scale=(0.7, 0.7, 1.4), sub=1)
        for sx in (-1, 1):
            B(f"SayapKel{k}{sx}", (x + sx * 0.08, y, 3.55), (0.12, 0.02, 0.18), "Kelelawar", c, rot=(0, sx * 0.3, 0))
    # api unggun + tripod + panci + kentang
    FIRE("Unggun", ox, 0.4, 0, c)
    for k in range(3):
        a = k * 2 * PI / 3 + 0.3
        B(f"Tripod{k}", (ox + math.cos(a) * 0.45, 0.4 + math.sin(a) * 0.45, 0.75), (0.05, 0.05, 1.6), "Batang_Pohon", c, rot=(-math.sin(a) * 0.3, math.cos(a) * 0.3, 0))
    CY("TaliPanci", (ox, 0.4, 1.32), 0.01, 0.4, "Besi_Hitam", c, segs=5)
    CY("Panci", (ox, 0.4, 1.0), 0.24, 0.3, "Besi_Hitam", c, segs=16, r2=0.2)
    for k in range(6):
        BALL(f"Kentang{k}", (ox + 0.75 + (k % 3) * 0.14, -0.15 + (k // 3) * 0.15, 0.05), 0.07, "Kentang", c, scale=(1.3, 1, 0.9), jit=0.2, seed=k, sub=1)
    # alas tidur: selimut wol, gulungan, karung bekal
    B("Selimut0", (ox - 2.0, 1.4, 0.04), (1.0, 2.0, 0.08), "Wol_Merah", c, rot=(0, 0, 0.3))
    BALL("Bantal0", (ox - 2.35, 2.3, 0.15), 0.22, "Karung", c, scale=(1.4, 0.8, 0.6), sub=1)
    B("Selimut1", (ox + 2.1, 1.6, 0.04), (1.0, 2.0, 0.08), "Wol_Kotak", c, rot=(0, 0, -0.25))
    CY("GulunganSelimut", (ox + 2.4, 2.6, 0.18), 0.18, 1.0, "Wol_Merah", c, rot=(0, PI / 2, -0.25), segs=12)
    B("Selimut2", (ox - 0.4, 2.9, 0.04), (0.8, 1.3, 0.08), "Kain_Hijau", c)
    for k in range(3):
        SACK(f"KarungBekal{k}", ox + 2.9 - k * 0.5, 3.4, 0, c, s=0.75, seed=k + 3)
    # lentera, kapak, tali, kayu bakar, kaleng kopi, tombak ranting, bulu
    CY("Lentera", (ox + 1.4, 3.0, 0.2), 0.12, 0.35, "Kaca_Hangat", c, segs=10)
    CY("LenteraTutup", (ox + 1.4, 3.0, 0.42), 0.13, 0.08, "Besi_Hitam", c, segs=10, r2=0.05)
    B("KapakGagang", (ox - 3.0, -0.2, 0.06), (0.8, 0.05, 0.05), "Batang_Pohon", c, rot=(0, 0, 0.6))
    B("KapakMata", (ox - 2.7, 0.05, 0.06), (0.12, 0.25, 0.04), "Baja", c, rot=(0, 0, 0.6))
    RING("GulunganTali", (ox - 2.6, 2.8, 0.05), 0.3, 0.18, 0.08, "Tali", c, rot=(0, 0, 0))
    for k in range(7):
        B(f"KayuBakar{k}", (ox + 3.0, 0.0 + (k % 3) * 0.2, 0.1 + (k // 3) * 0.17), (0.9, 0.15, 0.15), "Batang_Pohon", c, rot=(0, 0, 1.4))
    CY("KalengKopi", (ox - 0.9, -0.2, 0.1), 0.08, 0.18, "Baja", c, segs=10)
    for k in range(2):
        B(f"Tombak{k}", (ox - 3.2 + k * 0.25, 1.0, 0.9), (0.04, 0.04, 1.8), "Batang_Pohon", c, rot=(0.1, -0.15 + k * 0.1, 0))
    for k in range(4):
        B(f"Bulu{k}", (ox - 3.1 + k * 0.08, 1.05, 1.82), (0.02, 0.05, 0.35), "Bulu_Merah", c, rot=(0, -0.3 + k * 0.2, 0))
    B("TaliJemuran", (ox, 3.4, 2.1), (4.0, 0.015, 0.015), "Tali", c)
    B("KausJemur", (ox - 0.8, 3.4, 1.8), (0.6, 0.03, 0.5), "Bendera_Biru", c)
    B("KaosKakiJemur", (ox + 0.6, 3.4, 1.85), (0.15, 0.03, 0.35), "Kain_Merah", c)
    # luar gua: pinus, batu, semak
    for k in range(9):
        PINE(f"PinusGua{k}", ox - 16 + k * 4 + r.uniform(-1, 1), -9 - (k % 3) * 3, 0, c, h=7 + (k % 3), seed=k + 70)
    for k in range(6):
        ROCK(f"BatuLuar{k}", ox + r.uniform(-9, 9), r.uniform(-7, -3), 0.2, r.uniform(0.4, 0.9), c, seed=k + 100)
        BUSH(f"SemakGua{k}", ox + r.uniform(-10, 10), r.uniform(-8, -3), 0, c, s=0.8, seed=k + 110, mat="Daun_Pinus")
    BALL("BukitBlkGua", (ox, 15.5, 0), 9, "Tanah_Hutan", c, scale=(1.6, 1.0, 0.75), sub=3)
    DISC("BulanGua", (ox - 18, -80, 28), 3.5, "Bulan", "Langit", axis="-Y")


# ====================================================================== L4 · bukit & hutan pinus (siang)
def build_L4(ox):
    c = "L4_Bukit"
    r = random.Random(41)
    B("TanahBukit", (ox, 0, -0.1), (160, 160, 0.2), "Rumput", c, uv=0.3)
    B("Setapak", (ox, 0, -0.03), (60, 2.0, 0.1), "Jalan_Tanah", c, uv=0.5, rot=(0, 0, 0.08))
    for k in range(7):
        BALL(f"Gundukan{k}", (ox - 30 + k * 10, 18 + (k % 2) * 6, -2.5), 6, "Rumput", c, scale=(1.6, 1.2, 0.6), sub=2)
    # tanah lapang (tempat Bill jadi kuda) dikelilingi pinus & poplar
    for k in range(18):
        a = r.uniform(0, 2 * PI)
        d = r.uniform(8, 20)
        x, y = math.cos(a) * d, math.sin(a) * d + 4
        if y < -3 and abs(x) < 8:
            continue
        PINE(f"Pinus{k}", ox + x, y, 0, c, h=r.uniform(7, 11), seed=k)
    for k, (x, y) in enumerate(((-7, 6), (6.5, 7), (9, 2), (-10, 1.5))):
        POPLAR(f"Poplar{k}", ox + x, y, 0, c, h=9, seed=k + 5)
    # pohon berlubang (tempat surat)
    CY("PohonLubang", (ox + 3.2, 3.2, 1.8), 0.7, 3.6, "Batang_Pohon", c, segs=14, r2=0.55)
    BALL("LubangSurat", (ox + 3.2, 2.52, 1.35), 0.22, "Arang", c, scale=(0.8, 0.35, 1.3), sub=2)
    for k in range(5):
        BALL(f"DaunLubang{k}", (ox + 3.2 + r.uniform(-1.5, 1.5), 3.2 + r.uniform(-1.2, 1.2), 4.2 + r.uniform(0, 1.2)), r.uniform(1.2, 1.7), "Daun_Ek", c, jit=0.2, seed=k + 20, sub=2)
    for k in range(4):
        a = k * PI / 2 + 0.4
        B(f"AkarPohon{k}", (ox + 3.2 + math.cos(a) * 0.8, 3.2 + math.sin(a) * 0.8, 0.12), (0.9, 0.22, 0.2), "Batang_Pohon", c, rot=(0, 0.15, a))
    RAILFENCE("PagarBukit", ox - 14, ox - 2, -2.8, c)
    for k in range(9):
        ROCK(f"BatuBukit{k}", ox + r.uniform(-12, 12), r.uniform(-6, 10), 0.15, r.uniform(0.3, 1.0), c, seed=k + 30, mat="Batu_Gua")
        BUSH(f"SemakBukit{k}", ox + r.uniform(-13, 13), r.uniform(-5, 12), 0, c, s=r.uniform(0.7, 1.2), seed=k + 40)
    for k in range(5):
        B(f"Ranting{k}", (ox + r.uniform(-5, 5), r.uniform(-2, 4), 0.04), (r.uniform(0.6, 1.2), 0.05, 0.05), "Batang_Pohon", c, rot=(0, 0, r.uniform(0, PI)))
    for i in range(6):
        BALL(f"BukitBiru{i}", (ox - 160 + i * 64, 170, -14), 60, "Bukit_Biru", "Langit", scale=(1.7, 1.0, 0.5), sub=2)


# ====================================================================== L5 · penampang gua (cutaway, malam)
def build_L5(ox):
    c = "L5_Penampang"
    r = random.Random(51)
    B("TanahDepan", (ox, -8, -0.1), (80, 16, 0.2), "Rumput", c, uv=0.3)
    # bongkah bukit diiris di bidang y=0: muka irisan memperlihatkan lapisan tanah + rongga gua
    bukit = B("Bukit", (ox, 6, 3.5), (26, 12, 7.0), "Tanah", c, uv=0.35)
    rongga = BALL("RonggaCut", (ox, 2.0, 1.3), 3.0, "Tanah", c, scale=(1.5, 1.4, 0.75), sub=3)
    CUT(bukit, [rongga])
    B("LantaiRongga", (ox, 2.2, 0.02), (8.6, 7.0, 0.04), "Tanah_Hutan", c, uv=0.5)
    B("RumputAtas", (ox, 6, 7.05), (26.2, 12.2, 0.12), "Rumput", c, uv=0.3)
    for k in range(6):
        PINE(f"PinusAtas{k}", ox - 11 + k * 4.4, 7 + (k % 2) * 3, 7.0, c, h=6 + (k % 2), seed=k + 120)
    for k in range(8):  # batu & akar menempel di muka irisan
        ROCK(f"BatuIrisan{k}", ox + r.uniform(-12, 12), 0.05, r.uniform(0.6, 6.4), r.uniform(0.25, 0.5), c, seed=k + 130, sc=(1, 0.4, 1))
    for k in range(6):
        CY(f"AkarIrisan{k}", (ox + r.uniform(-4, 4), 0.1, 5.2), 0.03, r.uniform(0.6, 1.2), "Akar", c, segs=5, rot=(0, r.uniform(-0.3, 0.3), 0))
    # isi gua kecil: api unggun, selimut, karung
    FIRE("UnggunIris", ox + 0.2, 2.0, 0.04, c, s=0.7)
    B("SelimutIris0", (ox - 2.2, 2.4, 0.08), (1.1, 1.8, 0.08), "Wol_Merah", c, rot=(0, 0, PI / 2))
    B("SelimutIris1", (ox + 2.4, 2.4, 0.08), (1.1, 1.8, 0.08), "Wol_Kotak", c, rot=(0, 0, PI / 2))
    for k in range(2):
        SACK(f"KarungIris{k}", ox + 3.6, 3.2 + k * 0.5, 0.04, c, s=0.7, seed=k + 8)
    CY("LenteraIris", (ox - 3.4, 3.0, 0.24), 0.11, 0.32, "Kaca_Hangat", c, segs=10)
    # mulut gua di kanan irisan (lorong ke luar)
    lorong = B("Lorong", (ox + 5.2, 3.2, 1.0), (3.6, 1.8, 2.0), "Tanah", c)
    CUT(bukit, [lorong])
    for k in range(10):
        PINE(f"PinusJauh{k}", ox - 30 + k * 6.5, 26 + (k % 3) * 5, 0, c, h=9, seed=k + 140)
    DISC("Bulan", (ox + 9, 70, 26), 4.0, "Bulan", "Langit", axis="-Y")


OX = {"L1": 0, "L2": 400, "L3": 800, "L4": 1200, "L5": 1600}
BUILD = {"L1": build_L1, "L2": build_L2, "L3": build_L3, "L4": build_L4, "L5": build_L5}
for k, fn in BUILD.items():
    if ONLY and k not in ONLY:
        continue
    fn(OX[k])
    print("selesai", k, flush=True)

# merge + bake dari skrip terowongan, disesuaikan untuk latar ini
_TAIL = (_TAIL.replace('terowongan_lm_', 'redchief_lm_')
         .replace('BUILD_COL = {"L1": "L1_Jalan", "L2": "L2_Studio", "L3": "L3_Got", "L4": "L4_Penampang", "L5": "L5_Brankas", "L6": "L6_Hakim"}',
                  'BUILD_COL = {"L1": "L1_Kota", "L2": "L2_Dorset", "L3": "L3_Gua", "L4": "L4_Bukit", "L5": "L5_Penampang"}'))
SUN_DIR_RC = {"L1": (26, -20, 42), "L2": (-22, -26, 34), "L3": (-20, -18, 40), "L4": (26, -20, 42), "L5": (-20, -18, 40)}
SUN_E_RC = {"L1": 3.5, "L2": 3.2, "L3": 0.12, "L4": 3.5, "L5": 0.25}
POINTS_RC = {"L2": [(60.6, 2.6, 0.5, 120), (62.9, 1.35, 1.1, 40), (60, 0.6, 2.7, 80)], "L3": [(0, 0.4, 0.7, 400), (1.4, 3.0, 0.3, 40)], "L5": [(0.2, 2.0, 0.6, 250)]}
LM_RES_RC = {"L1": 2048, "L2": 2048, "L3": 1024, "L4": 2048, "L5": 1024}
_TAIL = _TAIL.replace("SUN_DIR = {", "SUN_DIR_OLD = {").replace("SUN_E = {", "SUN_E_OLD = {").replace("POINTS = {", "POINTS_OLD = {").replace("LM_RES = {", "LM_RES_OLD = {")
_TAIL = _TAIL.replace("def bake_latar(L, outdir):", "SUN_DIR, SUN_E, POINTS, LM_RES = SUN_DIR_RC, SUN_E_RC, POINTS_RC, LM_RES_RC\n\n\ndef bake_latar(L, outdir):")
exec(compile(_TAIL, "terowongan_tail", "exec"))
