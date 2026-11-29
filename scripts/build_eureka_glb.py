"""Latar "EUREKA!" (Sirakusa ±250 SM) di Blender headless -> GLB untuk Remotion.
L1 aula takhta Hieron, L2 bengkel pandai emas, L3 ruang kerja Archimedes (malam), L4 pemandian bundar (tholos),
L5 jalan kota & agora + kuil, L6 penampang bejana (cutaway, uji mahkota).
Fungsi bantu + material dari build_terowongan_glb.py (bagian sebelum build_L1), tekstur scripts/tex_eureka.py.

Pakai:
  blender -b -noaudio --python scripts/build_eureka_glb.py -- public/models/eureka.glb [L1,L2]
  BAKE=1 BAKE_SAMPLES=160 blender -b -noaudio --python scripts/build_eureka_glb.py -- public/models/eureka.glb
Koordinat Blender -> Three.js: X=X, Y(tinggi)=Z, Z=-Y. OX: L1 0, L2 400, L3 800, L4 1200, L5 1600, L6 2000.
Ruang dalam terbuka ke arah -Y (kamera berdiri di sisi -Y menghadap +Y).
"""
import os, sys, math, random

_HERE = os.path.dirname(os.path.abspath(__file__))
_SRC = open(os.path.join(_HERE, "build_terowongan_glb.py")).read()
_A = _SRC.index("# ====================================================================== L1 ")
_B = _SRC.index("def merge_for_export():")
exec(compile(_SRC[:_A], "terowongan_helpers", "exec"))
_TAIL = _SRC[_B:]

TEX3 = os.path.join(ROOT, "blender", "tex_eureka")


def TIMG3(f):
    im = bpy.data.images.load(os.path.join(TEX3, f + ".png"))
    im.pack()
    return im


TM3 = lambda name, f, uv=1.0, rough=0.85, metal=0.0: M(name, (1, 1, 1), roughness=rough, metallic=metal, image=TIMG3(f), uv_scale=uv)
TM3("Marmer_Krem", "marmer_krem", 0.4, 0.45)
TM3("Marmer_Putih", "marmer_putih", 0.4, 0.4)
TM3("Mozaik_Istana", "mozaik_istana", 1 / 12.0, 0.6)
TM3("Mozaik_Ikan", "mozaik_ikan", 1 / 10.0, 0.35)
TM3("Fresko", "fresko", 0.18, 0.9)
TM3("Plester_KremE", "plester_krem", 0.35, 0.92)
TM3("Plester_OkerE", "plester_oker", 0.35, 0.92)
TM3("Plester_PutihE", "plester_putih", 0.35, 0.92)
TM3("Batu_Blok", "batu_blok", 0.45, 0.9)
TM3("Bata_Tungku", "bata_tungku", 0.9, 0.9)
TM3("Jalan_BatuE", "jalan_batu", 0.6, 0.95)
TM3("Terakota", "terakota", 0.8, 0.85)
TM3("Genteng", "genteng", 0.6, 0.85)
TM3("Kayu_TuaE", "kayu_tua", 0.7, 0.85)
TM3("Kayu_GelapE", "kayu_gelap", 0.7, 0.85)
TM3("Baki_Pasir", "baki_pasir", 1.0, 1.0)
TM3("Papirus", "papirus", 1.0, 0.9)
TM3("Kain_Ungu", "kain_ungu", 0.5, 0.9)
TM3("Kain_MerahE", "kain_merah", 0.5, 0.9)
TM3("Laut_E", "laut", 0.05, 0.2)
for nm in ("ikan", "elaia", "balaneion", "agora", "khrysos"):
    TM3("Papan_" + nm.capitalize(), "papan_" + nm, 1.0, 0.7)
for nm, col, kw in [
    ("Perunggu", "#a8742e", dict(roughness=0.35, metallic=0.8)), ("Perak", "#c8ccd2", dict(roughness=0.25, metallic=0.9)),
    ("Air", "#4a9ac8", dict(roughness=0.04)), ("Air_Gelap", "#2a6a8a", dict(roughness=0.06)),
    ("Api", "#ffb040", dict(roughness=0.5, emission=lin("#ff8a20"), emission_strength=8.0)),
    ("Api_Inti", "#fff0a0", dict(roughness=0.5, emission=lin("#ffd870"), emission_strength=12.0)),
    ("Bara", "#a83a1a", dict(roughness=0.7, emission=lin("#ff4a10"), emission_strength=2.5)), ("Arang", "#1c1612", dict(roughness=1.0)),
    ("Jelaga", "#2a2420", dict(roughness=1.0)), ("Daun_Zaitun", "#6a8a4a", dict(roughness=0.95)), ("Cemara", "#2e5a34", dict(roughness=0.95)),
    ("Batang_Pohon", "#5a3e2a", dict(roughness=1.0)), ("Ikan", "#c86a3a", dict(roughness=0.4)), ("Ikan_Perak", "#a8b4c0", dict(roughness=0.3, metallic=0.5)),
    ("Zaitun", "#3a4a2a", dict(roughness=0.5)), ("Keledai", "#8a8078", dict(roughness=0.9)), ("Keledai_Gelap", "#4a4440", dict(roughness=0.9)),
    ("Kain_Krem", "#e8dcc0", dict(roughness=1.0)), ("Kain_Biru", "#3a6a9a", dict(roughness=1.0)), ("Kain_Kuning", "#d8b040", dict(roughness=1.0)),
    ("Handuk", "#f2ece0", dict(roughness=1.0)), ("Lilin_Kuning", "#ffe0a0", dict(roughness=0.3, emission=lin("#ffb860"), emission_strength=5.0)),
    ("Bulan", "#f4f0dc", dict(roughness=0.5, emission=lin("#f0f0ff"), emission_strength=3.0)), ("Langit_Malam", "#1a2a4a", dict(roughness=1.0)),
    ("Kulit_Ububan", "#6a4426", dict(roughness=0.7)), ("Bukit_Jauh", "#8aa070", dict(roughness=1.0)), ("Bukit_Biru", "#7a8ab0", dict(roughness=1.0)),
    ("Plafon_KayuE", "#7a5a3a", dict(roughness=0.9)), ("Kubah_Tholos", "#e8dcc4", dict(roughness=0.9)), ("Tali", "#b89a66", dict(roughness=1.0)), ("Plafon_Bengkel", "#4a3a2a", dict(roughness=0.95)),
    ("Plafon_Ruang", "#6a5038", dict(roughness=0.9)), ("Kucing", "#d8883a", dict(roughness=0.9)), ("Roti", "#c8904a", dict(roughness=0.9)),
    ("Anggur", "#5a2a5a", dict(roughness=0.4)), ("Buah_Merah", "#c83a2a", dict(roughness=0.5)), ("Lilin_Tablet", "#3a3026", dict(roughness=0.6)),
]:
    M(nm, lin(col), **kw)


# ---------------------------------------------------------------- objek bantu Yunani
def COLUMN(name, x, y, z, h, col, r=0.38, mat="Marmer_Krem"):
    """tiang Doric: alas, batang beralur (16 sisi, meruncing), echinus, abakus"""
    B(name + "_alas", (x, y, z + 0.08), (r * 2.6, r * 2.6, 0.16), mat, col)
    CY(name + "_batang", (x, y, z + 0.16 + (h - 0.6) / 2), r, h - 0.6, mat, col, segs=16, r2=r * 0.82)
    CY(name + "_echinus", (x, y, z + h - 0.34), r * 1.25, 0.16, mat, col, segs=16, r2=r * 0.85)
    B(name + "_abakus", (x, y, z + h - 0.13), (r * 2.9, r * 2.9, 0.26), mat, col)


def AMPHORA(name, x, y, z, col, s=1.0, mat="Terakota", rot=0.0):
    CY(name + "_kaki", (x, y, z + 0.08 * s), 0.07 * s, 0.16 * s, mat, col, segs=10, r2=0.12 * s)
    BALL(name + "_badan", (x, y, z + 0.5 * s), 0.26 * s, mat, col, scale=(1, 1, 1.45), sub=2)
    CY(name + "_leher", (x, y, z + 0.95 * s), 0.09 * s, 0.24 * s, mat, col, segs=10, r2=0.07 * s)
    CY(name + "_bibir", (x, y, z + 1.08 * s), 0.12 * s, 0.05 * s, mat, col, segs=10)
    for k in (-1, 1):
        B(f"{name}_pegangan{k}", (x + k * 0.15 * s, y, z + 0.92 * s), (0.04 * s, 0.05 * s, 0.22 * s), mat, col, rot=(0, k * 0.4, 0))


def BRAZIER(name, x, y, z, col, h=1.1, fire=True):
    for k in range(3):
        a = k * 2 * PI / 3
        B(f"{name}_kaki{k}", (x + math.cos(a) * 0.18, y + math.sin(a) * 0.18, z + h / 2), (0.05, 0.05, h), "Perunggu", col, rot=(math.sin(a) * 0.2, -math.cos(a) * 0.2, 0))
    CY(name + "_mangkuk", (x, y, z + h + 0.08), 0.42, 0.18, "Perunggu", col, segs=16, r2=0.28)
    if fire:
        FIRE(name + "_api", x, y, z + h + 0.15, col, s=0.6)


def FIRE(name, x, y, z, col, s=1.0):
    BALL(name + "_bara", (x, y, z + 0.05 * s), 0.3 * s, "Bara", col, scale=(1, 1, 0.3), jit=0.2, seed=3, sub=1)
    for k in range(5):
        a = k * 2 * PI / 5
        BALL(f"{name}_lidah{k}", (x + math.cos(a) * 0.1 * s, y + math.sin(a) * 0.1 * s, z + 0.28 * s), 0.13 * s, "Api", col, scale=(0.8, 0.8, 2.2), jit=0.2, seed=k, sub=1)
    BALL(name + "_inti", (x, y, z + 0.22 * s), 0.12 * s, "Api_Inti", col, scale=(1, 1, 1.8), sub=1)


def OIL_LAMP(name, x, y, z, col, s=1.0):
    BALL(name + "_badan", (x, y, z + 0.04 * s), 0.09 * s, "Terakota", col, scale=(1.6, 1.0, 0.5), sub=1)
    BALL(name + "_api", (x + 0.13 * s, y, z + 0.11 * s), 0.035 * s, "Api_Inti", col, scale=(0.8, 0.8, 1.8), sub=1)


def SCALE(name, x, y, z, col, s=1.0):
    """timbangan neraca: tiang, lengan, dua piring bertali"""
    B(name + "_alas", (x, y, z + 0.03 * s), (0.4 * s, 0.25 * s, 0.06 * s), "Perunggu", col)
    CY(name + "_tiang", (x, y, z + 0.4 * s), 0.025 * s, 0.75 * s, "Perunggu", col, segs=8)
    B(name + "_lengan", (x, y, z + 0.78 * s), (0.9 * s, 0.03 * s, 0.03 * s), "Perunggu", col)
    for k in (-1, 1):
        for j in (-1, 1):
            CY(f"{name}_tali{k}{j}", (x + k * 0.45 * s + j * 0.06 * s, y, z + 0.6 * s), 0.004 * s, 0.36 * s, "Tali", col, segs=4, rot=(0, -j * 0.17, 0))
        CY(f"{name}_piring{k}", (x + k * 0.45 * s, y, z + 0.42 * s), 0.15 * s, 0.025 * s, "Perunggu", col, segs=14)


def SCROLL(name, x, y, z, col, l=0.35, rot=0.0, open_=False):
    CY(name, (x, y, z + 0.045), 0.045, l, "Papirus", col, rot=(0, PI / 2, rot), segs=10)
    if open_:
        B(name + "_lembar", (x + math.sin(rot) * 0.2, y + math.cos(rot) * 0.2, z + 0.005), (l * 0.9, 0.4, 0.01), "Papirus", col, rot=(0, 0, rot))


def CYPRESS(name, x, y, z, col, h=7.0, seed=1):
    CY(name + "_batang", (x, y, z + 0.6), 0.12, 1.2, "Batang_Pohon", col, segs=8)
    BALL(name + "_daun", (x, y, z + h * 0.55), h * 0.16, "Cemara", col, scale=(1, 1, 3.0), jit=0.12, seed=seed, sub=2)


def OLIVE(name, x, y, z, col, s=1.0, seed=2):
    CY(name + "_batang", (x, y, z + 0.9 * s), 0.16 * s, 1.8 * s, "Batang_Pohon", col, segs=8, rot=(0.15, 0.1, 0))
    r = random.Random(seed)
    for k in range(5):
        BALL(f"{name}_d{k}", (x + r.uniform(-1, 1) * s, y + r.uniform(-1, 1) * s, z + (2.0 + r.uniform(0, 0.8)) * s), 0.9 * s, "Daun_Zaitun", col, jit=0.25, seed=seed + k, sub=2)


def DONKEY(name, x, y, z, col, face=1):
    B(name + "_badan", (x, y, z + 0.85), (1.1, 0.42, 0.45), "Keledai", col, bevel=0.15)
    B(name + "_leher", (x + face * 0.62, y, z + 1.12), (0.25, 0.22, 0.5), "Keledai", col, rot=(0, -face * 0.6, 0), bevel=0.08)
    B(name + "_kepala", (x + face * 0.86, y, z + 1.32), (0.42, 0.2, 0.22), "Keledai", col, bevel=0.07)
    for k in (-1, 1):
        B(f"{name}_telinga{k}", (x + face * 0.78, y + k * 0.07, z + 1.55), (0.06, 0.04, 0.26), "Keledai_Gelap", col, rot=(k * 0.2, 0, 0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            CY(f"{name}_kaki{sx}{sy}", (x + sx * 0.4, y + sy * 0.14, z + 0.32), 0.05, 0.64, "Keledai", col, segs=6)
    B(name + "_ekor", (x - face * 0.6, y, z + 0.8), (0.04, 0.04, 0.4), "Keledai_Gelap", col, rot=(0, face * 0.3, 0))
    # pelana beban dengan dua amfora
    B(name + "_pelana", (x, y, z + 1.1), (0.5, 0.5, 0.06), "Kain_MerahE", col)
    for k in (-1, 1):
        AMPHORA(f"{name}_amf{k}", x, y + k * 0.35, z + 0.6, col, s=0.6)


def CART(name, x, y, z, col):
    B(name + "_bak", (x, y, z + 0.75), (1.6, 1.0, 0.3), "Kayu_TuaE", col)
    for sy in (-1, 1):
        CY(f"{name}_roda{sy}", (x, y + sy * 0.58, z + 0.45), 0.45, 0.08, "Kayu_GelapE", col, rot=(PI / 2, 0, 0), segs=12)
    B(name + "_tarik", (x + 1.4, y, z + 0.6), (1.4, 0.06, 0.06), "Kayu_GelapE", col, rot=(0, 0.2, 0))
    for k in range(4):
        SACK_(f"{name}_isi{k}", x - 0.5 + k * 0.35, y + (k % 2) * 0.2 - 0.1, z + 0.9, col, s=0.45, seed=k)


def SACK_(name, x, y, z, col, s=1.0, seed=1):
    BALL(name, (x, y, z + 0.28 * s), 0.3 * s, "Karung", col, scale=(1.0, 0.85, 1.1), jit=0.12, seed=seed, sub=2)
    CY(name + "_ikat", (x, y, z + 0.62 * s), 0.08 * s, 0.12 * s, "Tali", col, segs=8)


def STOOL(name, x, y, z, col, h=0.45):
    CY(name + "_duduk", (x, y, z + h), 0.22, 0.05, "Kayu_TuaE", col, segs=12)
    for k in range(3):
        a = k * 2 * PI / 3
        B(f"{name}_k{k}", (x + math.cos(a) * 0.14, y + math.sin(a) * 0.14, z + h / 2), (0.04, 0.04, h), "Kayu_GelapE", col)


def CLOTHLINE(name, x0, x1, y, z, col, seed=4):
    CY(name + "_tali", ((x0 + x1) / 2, y, z), 0.01, x1 - x0, "Tali", col, rot=(0, PI / 2, 0), segs=4)
    r = random.Random(seed)
    x = x0 + 0.4
    while x < x1 - 0.5:
        w = r.uniform(0.5, 0.9)
        B(f"{name}_kain{x:.1f}", (x + w / 2, y, z - 0.35), (w, 0.02, 0.7), r.choice(("Kain_Krem", "Kain_Biru", "Kain_Kuning", "Kain_MerahE")), col)
        x += w + r.uniform(0.2, 0.6)


def HOUSE(name, x, y, w, d, h, col, wall="Plester_KremE", face=1, door=True, sign=None, awning=None):
    """rumah/toko kota: kotak plester, atap genteng, pintu, jendela kecil berdaun, papan nama (sisi menghadap jalan = arah face pada X)"""
    B(name + "_dinding", (x, y, h / 2), (w, d, h), wall, col, uv=0.5)
    S.add_hip_roof(name + "_atap", (x, y, h), w + 0.5, d + 0.5, 1.1, 0.0, "Genteng", col)
    fx = x - face * (w / 2 + 0.03)
    if door:
        B(name + "_pintu", (fx, y, 1.1), (0.08, 1.2, 2.2), "Kayu_GelapE", col)
        B(name + "_ambang", (fx - face * 0.02, y, 2.3), (0.12, 1.5, 0.18), "Batu_Blok", col)
    for k in (-1, 1):
        yy = y + k * d * 0.3
        B(f"{name}_jendela{k}", (fx, yy, h * 0.7), (0.06, 0.6, 0.7), "Kaca_Gelap", col)
        B(f"{name}_daun{k}", (fx - face * 0.03, yy + 0.45, h * 0.7), (0.04, 0.3, 0.72), "Jendela_Biru", col)
    if sign:
        B(name + "_papan", (fx - face * 0.05, y, 2.75), (0.05, 1.8, 0.45), sign, col)
    if awning:
        B(name + "_tenda", (fx - face * 0.8, y, 2.45), (1.6, d * 0.8, 0.05), awning, col, rot=(0, -face * 0.25, 0))
        for k in (-1, 1):
            CY(f"{name}_tiangtenda{k}", (fx - face * 1.5, y + k * d * 0.38, 1.15), 0.04, 2.3, "Kayu_GelapE", col, segs=6)


def STALL(name, x, y, col, goods="ikan", face=1):
    TABLE(name + "_meja", x, y, 0, 1.8, 0.8, 0.85, "Kayu_TuaE", col, leg="Kayu_GelapE")
    r = random.Random(len(name))
    if goods == "ikan":
        for k in range(7):
            BALL(f"{name}_ikan{k}", (x - 0.7 + k * 0.22, y + r.uniform(-0.2, 0.2), 0.93), 0.09, r.choice(("Ikan", "Ikan_Perak")), col, scale=(2.6, 0.9, 0.6), sub=1)
        B(name + "_es", (x, y, 0.9), (1.7, 0.7, 0.02), "Air", col)
        CY(name + "_keranjang", (x + 1.2, y + 0.2, 0.25), 0.3, 0.5, "Karung", col, segs=12, r2=0.35)
    elif goods == "zaitun":
        for k in range(4):
            CY(f"{name}_mangkuk{k}", (x - 0.6 + k * 0.4, y, 0.95), 0.15, 0.12, "Terakota", col, segs=12, r2=0.1)
            BALL(f"{name}_isi{k}", (x - 0.6 + k * 0.4, y, 1.02), 0.12, "Zaitun", col, scale=(1, 1, 0.4), jit=0.3, seed=k, sub=1)
        for k in range(3):
            AMPHORA(f"{name}_amf{k}", x - 0.5 + k * 0.5, y + 0.8, 0, col, s=0.8)
    else:  # buah & roti
        for k in range(6):
            BALL(f"{name}_buah{k}", (x - 0.6 + k * 0.25, y + r.uniform(-0.2, 0.2), 0.95), 0.1, r.choice(("Buah_Merah", "Anggur", "Roti")), col, jit=0.2, seed=k, sub=1)
    # kanopi kain
    for sx in (-1, 1):
        for sy in (-1, 1):
            CY(f"{name}_tiang{sx}{sy}", (x + sx * 0.9, y + sy * 0.45, 1.1), 0.035, 2.2, "Kayu_GelapE", col, segs=6)
    B(name + "_atap", (x, y, 2.22), (2.0, 1.1, 0.04), r.choice(("Kain_MerahE", "Kain_Biru", "Kain_Krem")), col, rot=(0.08, 0, 0))


def HIP_BATH(name, x, y, z, col, rot=0.0, water=True):
    """bak duduk terakota Yunani: mangkuk berpunggung tinggi"""
    t = CY(name, (x, y, z + 0.3), 0.55, 0.6, "Terakota", col, segs=24, r2=0.5)
    k = CY(name + "_k", (x, y, z + 0.4), 0.47, 0.6, "Terakota", col, segs=24, r2=0.43)
    CUT(t, [k])
    bk = B(name + "_punggung", (x + math.sin(rot) * 0.42, y + math.cos(rot) * 0.42, z + 0.75), (0.85, 0.16, 0.6), "Terakota", col, rot=(0, 0, -rot), bevel=0.06)
    if water:
        CY(name + "_air", (x, y, z + 0.5), 0.46, 0.02, "Air", col, segs=24)
    return t


def VESSEL_CUT(name, x, y, z, col, r=0.45, h=1.0):
    """bejana perunggu diiris setengah (muka irisan menghadap -Y)"""
    v = CY(name, (x, y, z + h / 2), r, h, "Perunggu", col, segs=32)
    k = CY(name + "_k", (x, y, z + h / 2 + 0.06), r - 0.05, h, "Perunggu", col, segs=32)
    sl = B(name + "_iris", (x, y - r, z + h / 2), (r * 2.4, r * 2.0, h * 1.4), "Perunggu", col)
    CUT(v, [k, sl])


# ====================================================================== L1 · aula takhta Hieron (siang)
def build_L1(ox):
    c = "L1_Istana"
    r = random.Random(11)
    B("LantaiAula", (ox, 0, -0.1), (18, 16, 0.2), "Mozaik_Istana", c, uv=0.08)
    B("DindingBlk", (ox, 7.2, 3.6), (18, 0.4, 7.2), "Fresko", c, uv=0.18)
    for sx in (-1, 1):
        w = B(f"DindingSisi{sx}", (ox + sx * 8.6, 0, 3.6), (0.4, 16, 7.2), "Fresko", c, uv=0.18)
        if sx < 0:  # jendela tinggi kiri (sumber cahaya utama)
            cut = [B(f"LubangJendela{k}", (ox - 8.6, -3 + k * 3.2, 4.9), (1.0, 1.3, 2.2), "Fresko", c) for k in range(3)]
            CUT(w, cut)
            for k in range(3):
                for j in range(3):
                    CY(f"JerujiJendela{k}{j}", (ox - 8.55, -3 + k * 3.2 - 0.4 + j * 0.4, 4.9), 0.025, 2.2, "Perunggu", c, segs=6)
    B("Plafon_Aula", (ox, 0, 7.3), (18, 16, 0.2), "Plafon_KayuE", c)
    for k in range(7):
        B(f"BalokPlafon{k}", (ox - 7.5 + k * 2.5, 0, 7.0), (0.3, 16, 0.4), "Kayu_GelapE", c)
    B("ListDinding", (ox, 6.95, 6.6), (17.2, 0.12, 0.3), "Marmer_Krem", c)
    # dua baris tiang Doric
    for sx in (-1, 1):
        for k in range(4):
            COLUMN(f"Tiang{sx}{k}", ox + sx * 5.0, -4.5 + k * 3.3, 0, 6.8, c)
    # panggung + takhta
    B("Panggung1", (ox, 5.2, 0.15), (7, 3.6, 0.3), "Marmer_Putih", c)
    B("Panggung2", (ox, 5.7, 0.45), (4.4, 2.6, 0.3), "Marmer_Putih", c)
    B("KarpetMerah", (ox, 1.0, 0.012), (2.2, 9.0, 0.02), "Kain_MerahE", c, uv=0.6)
    B("TakhtaDuduk", (ox, 5.8, 1.0), (1.5, 1.0, 0.5), "Marmer_Krem", c)
    B("TakhtaSandar", (ox, 6.3, 1.85), (1.5, 0.22, 1.9), "Marmer_Krem", c)
    B("TakhtaMahkota", (ox, 6.3, 2.85), (1.8, 0.26, 0.18), "Emas", c)
    for sx in (-1, 1):
        B(f"TakhtaLengan{sx}", (ox + sx * 0.82, 5.8, 1.45), (0.18, 1.0, 0.4), "Emas", c)
        CY(f"TakhtaKaki{sx}", (ox + sx * 0.75, 5.35, 0.85), 0.09, 0.35, "Emas", c, segs=10)
    B("BantalUngu", (ox, 5.75, 1.3), (1.3, 0.85, 0.14), "Kain_Ungu", c)
    B("BantalSandar", (ox, 6.15, 1.75), (1.2, 0.12, 0.9), "Kain_Ungu", c)
    # tirai ungu di belakang takhta
    for sx in (-1, 1):
        for k in range(4):
            B(f"Tirai{sx}{k}", (ox + sx * (1.4 + k * 0.38), 6.95 - (k % 2) * 0.1, 3.4), (0.4, 0.06, 6.6), "Kain_Ungu", c, uv=0.5)
    B("TiraiAtas", (ox, 6.9, 6.6), (5.6, 0.2, 0.5), "Kain_Ungu", c)
    # anglo api di kiri-kanan panggung
    for sx in (-1, 1):
        BRAZIER(f"Anglo{sx}", ox + sx * 2.9, 4.6, 0.3, c, h=1.0)
    # amfora, patung, perisai di dinding, tanaman
    for k, (x, y) in enumerate(((-7.6, 6.4), (-7.0, 6.6), (7.3, 6.4), (7.7, 5.6), (-7.7, -5.5))):
        AMPHORA(f"Amfora{k}", ox + x, y, 0, c, s=1.0 + 0.2 * (k % 2), mat="Terakota" if k % 2 else "Perunggu")
    B("PatungAlas", (ox + 6.8, 2.0, 0.6), (0.9, 0.9, 1.2), "Marmer_Krem", c)
    BALL("PatungBadan", (ox + 6.8, 2.0, 1.9), 0.35, "Marmer_Putih", c, scale=(1, 0.8, 2.0), sub=2)
    BALL("PatungKepala", (ox + 6.8, 2.0, 2.85), 0.2, "Marmer_Putih", c, sub=2)
    CY("PatungTombak", (ox + 7.1, 2.0, 2.2), 0.025, 2.4, "Perunggu", c, segs=6)
    for k in range(3):
        CY(f"Perisai{k}", (ox - 3 + k * 3, 6.98, 4.4), 0.5, 0.06, "Perunggu", c, rot=(PI / 2, 0, 0), segs=24)
        BALL(f"PerisaiPusat{k}", (ox - 3 + k * 3, 6.92, 4.4), 0.12, "Emas", c, scale=(1, 0.4, 1), sub=1)
    for k, (x, y) in enumerate(((-6.5, -6.5), (6.5, -6.5))):
        PLANT(f"Tanaman{k}", ox + x, y, 0, c, s=1.6, seed=k + 3)
    # meja batu + timbangan (uji mahkota)
    TABLE("MejaBatu", ox + 2.6, 1.2, 0, 1.6, 0.8, 0.95, "Marmer_Putih", c, leg="Marmer_Krem")
    SCALE("Timbangan", ox + 2.6, 1.2, 1.0, c)
    # gulungan & bangku tamu
    for k in range(2):
        B(f"BangkuTamu{k}", (ox - 6.6, -1 + k * 3.2, 0.25), (0.8, 2.2, 0.5), "Marmer_Krem", c)
    for k in range(6):
        B(f"Daun{k}", (ox + r.uniform(-4, 4), r.uniform(-6, 3), 0.005), (0.12, 0.06, 0.01), "Daun_Zaitun", c, rot=(0, 0, r.uniform(0, PI)))
    # pintu besar kanan + langit di luar jendela
    B("PintuKanan", (ox + 8.38, -4.5, 1.8), (0.08, 2.4, 3.6), "Kayu_GelapE", c)
    B("KusenPintu", (ox + 8.36, -4.5, 3.75), (0.14, 2.9, 0.3), "Marmer_Krem", c)
    for i in range(4):
        BALL(f"BukitIstana{i}", (ox - 60, -30 + i * 20, -6), 18, "Bukit_Jauh", "Langit", scale=(1.0, 1.6, 0.6), sub=2)


# ====================================================================== L2 · bengkel pandai emas (tungku menyala)
def build_L2(ox):
    c = "L2_Bengkel"
    r = random.Random(21)
    B("LantaiBengkel", (ox, 0, -0.1), (12, 10, 0.2), "Tanah", c, uv=0.35)
    B("DindingBlkB", (ox, 4.6, 2.4), (12, 0.35, 4.8), "Plester_OkerE", c, uv=0.4)
    for sx in (-1, 1):
        w = B(f"DindingSisiB{sx}", (ox + sx * 5.6, 0, 2.4), (0.35, 10, 4.8), "Plester_OkerE", c, uv=0.4)
        if sx > 0:
            CUT(w, [B("JendelaB", (ox + 5.6, 1.0, 2.6), (0.8, 1.4, 1.2), "Plester_OkerE", c)])
            for j in range(3):
                CY(f"JerujiB{j}", (ox + 5.55, 0.5 + j * 0.5, 2.6), 0.025, 1.2, "Kayu_GelapE", c, segs=6)
    B("Plafon_Bengkel", (ox, 0, 4.9), (12, 10, 0.2), "Plafon_Bengkel", c)
    for k in range(5):
        B(f"BalokB{k}", (ox - 4.8 + k * 2.4, 0, 4.6), (0.25, 10, 0.3), "Kayu_GelapE", c)
    # jelaga di dinding atas tungku
    BALL("Jelaga", (ox - 3.2, 4.4, 3.6), 1.4, "Jelaga", c, scale=(1.2, 0.08, 1.0), sub=2)
    # tungku bata berlubang lengkung + cerobong
    tg = B("Tungku", (ox - 3.2, 3.6, 0.9), (2.2, 1.6, 1.8), "Bata_Tungku", c, uv=0.9)
    lub = CY("TungkuLubang", (ox - 3.2, 2.6, 0.7), 0.5, 1.4, "Bata_Tungku", c, rot=(PI / 2, 0, 0), segs=16)
    CUT(tg, [lub])
    FIRE("ApiTungku", ox - 3.2, 3.4, 0.25, c, s=1.0)
    B("Cerobong", (ox - 3.2, 4.0, 3.2), (1.0, 0.8, 2.8), "Bata_Tungku", c, uv=0.9)
    CY("Kowi", (ox - 3.2, 3.3, 1.85), 0.25, 0.3, "Terakota", c, segs=12, r2=0.18)
    BALL("EmasCair", (ox - 3.2, 3.3, 1.98), 0.2, "Api_Inti", c, scale=(1, 1, 0.2), sub=1)
    # ububan (bellows) kulit
    B("Ububan", (ox - 1.7, 3.0, 0.45), (0.9, 0.6, 0.35), "Kulit_Ububan", c, rot=(0, 0.25, 0.4), bevel=0.1)
    CY("UbubanPipa", (ox - 2.2, 3.2, 0.55), 0.05, 0.7, "Perunggu", c, rot=(0, PI / 2, 0.4), segs=8)
    # landasan di atas tunggul
    CY("Tunggul", (ox - 0.6, 1.4, 0.35), 0.4, 0.7, "Kayu_GelapE", c, segs=14)
    B("Landasan", (ox - 0.6, 1.4, 0.85), (0.7, 0.3, 0.3), "Besi_Hitam", c)
    B("LandasanTanduk", (ox - 0.15, 1.4, 0.9), (0.3, 0.15, 0.15), "Besi_Hitam", c, rot=(0, 0.3, 0))
    # meja kerja: batang emas, cetakan, perkakas
    TABLE("MejaKerja", ox + 2.4, 2.8, 0, 2.6, 1.0, 0.95, "Kayu_TuaE", c, leg="Kayu_GelapE")
    for k in range(5):
        B(f"BatangEmas{k}", (ox + 1.7 + k * 0.2, 2.6, 1.02), (0.12, 0.3, 0.07), "Emas", c, bevel=0.01)
    for k in range(3):
        B(f"Cetakan{k}", (ox + 2.9 + k * 0.35, 3.0, 1.01), (0.28, 0.28, 0.06), "Terakota", c)
    CY("PaluGagang", (ox + 3.3, 2.5, 1.02), 0.025, 0.4, "Kayu_GelapE", c, rot=(0, PI / 2, 0.3), segs=6)
    B("PaluKepala", (ox + 3.5, 2.56, 1.04), (0.08, 0.14, 0.08), "Besi_Hitam", c, rot=(0, 0, 0.3))
    CY("Tang", (ox + 2.0, 3.15, 1.01), 0.015, 0.4, "Besi_Hitam", c, rot=(0, PI / 2, -0.4), segs=6)
    SCALE("TimbanganB", ox + 3.4, 3.1, 0.98, c, s=0.7)
    # karung berisi batang perak (disembunyikan di bawah meja)
    SACK_("KarungPerak", ox + 1.6, 3.3, 0, c, s=0.7, seed=3)
    for k in range(3):
        B(f"BatangPerak{k}", (ox + 1.6 + k * 0.12, 3.0, 0.42 + k * 0.03), (0.1, 0.25, 0.06), "Perak", c, rot=(0, 0.2, 0.3))
    # rak pot & perkakas di dinding
    for k in range(3):
        B(f"RakB{k}", (ox + 3.6, 4.25, 1.4 + k * 0.7), (2.4, 0.4, 0.05), "Kayu_TuaE", c)
        for j in range(5):
            CY(f"PotB{k}{j}", (ox + 2.6 + j * 0.48, 4.25, 1.55 + k * 0.7), 0.11 + 0.03 * (j % 2), 0.26, "Terakota", c, segs=10, r2=0.07)
    for k in range(4):
        CY(f"PerkakasDinding{k}", (ox + 0.4 + k * 0.4, 4.4, 2.4), 0.025, 0.8, "Kayu_GelapE", c, segs=6)
        B(f"PerkakasKepala{k}", (ox + 0.4 + k * 0.4, 4.4, 2.85), (0.16, 0.06, 0.1), "Besi_Hitam", c)
    # ember air pendingin, arang, kayu bakar
    CY("EmberAir", (ox - 1.8, 1.6, 0.25), 0.3, 0.5, "Kayu_TuaE", c, segs=14)
    CY("EmberAirIsi", (ox - 1.8, 1.6, 0.48), 0.27, 0.02, "Air_Gelap", c, segs=14)
    for k in range(6):
        CY(f"KayuBakar{k}", (ox - 4.8, 2.6 + (k % 3) * 0.25, 0.12 + (k // 3) * 0.22), 0.1, 0.9, "Kayu_GelapE", c, rot=(PI / 2, 0, 0), segs=8)
    RUBBLE("Arang", ox - 2.2, 2.6, 0, 18, c, spread=0.6, size=0.1, seed=4, mat="Arang")
    # papan nama + lampu minyak
    B("PapanKhrysos", (ox, 4.4, 3.9), (2.4, 0.06, 0.6), "Papan_Khrysos", c)
    OIL_LAMP("LampuB", ox + 2.0, 2.6, 0.98, c)
    for k in range(10):
        B(f"SerpihanEmas{k}", (ox + r.uniform(-1, 3), r.uniform(1, 3), 0.005), (0.03, 0.03, 0.01), "Emas", c)


# ====================================================================== L3 · ruang kerja Archimedes (malam)
def build_L3(ox):
    c = "L3_Ruang"
    r = random.Random(31)
    B("LantaiRuang", (ox, 0, -0.1), (11, 10, 0.2), "Terakota", c, uv=0.5)
    B("DindingBlkR", (ox, 4.4, 2.3), (11, 0.35, 4.6), "Plester_PutihE", c, uv=0.4)
    for sx in (-1, 1):
        w = B(f"DindingSisiR{sx}", (ox + sx * 5.3, 0, 2.3), (0.35, 10, 4.6), "Plester_PutihE", c, uv=0.4)
        if sx < 0:
            CUT(w, [B("JendelaR", (ox - 5.3, 1.5, 2.5), (0.8, 1.2, 1.4), "Plester_PutihE", c)])
    B("LangitMalamJendela", (ox - 6.5, 1.5, 2.5), (0.05, 3.0, 3.0), "Langit_Malam", c)
    DISC("BulanJendela", (ox - 6.4, 1.8, 2.8), 0.25, "Bulan", c, axis="-Y")
    B("Plafon_Ruang", (ox, 0, 4.7), (11, 10, 0.2), "Plafon_Ruang", c)
    for k in range(5):
        B(f"BalokR{k}", (ox - 4.4 + k * 2.2, 0, 4.45), (0.22, 10, 0.28), "Kayu_GelapE", c)
    # meja baki pasir di tengah
    TABLE("MejaPasir", ox, 1.6, 0, 2.2, 1.4, 0.85, "Kayu_TuaE", c, leg="Kayu_GelapE")
    B("BakiPasir", (ox, 1.6, 0.93), (2.0, 1.25, 0.08), "Baki_Pasir", c, uv=1.0)
    B("BakiTepi", (ox, 1.6, 0.9), (2.1, 1.35, 0.06), "Kayu_GelapE", c)
    CY("Tongkat", (ox + 0.8, 1.2, 1.0), 0.015, 0.6, "Kayu_GelapE", c, rot=(0, PI / 2, 0.5), segs=6)
    # jangka besar
    for k in (-1, 1):
        B(f"Jangka{k}", (ox - 0.7, 1.9 + k * 0.08, 1.12), (0.02, 0.02, 0.4), "Perunggu", c, rot=(k * 0.35, 0, 0))
    # rak gulungan (kubus berlubang berisi gulungan)
    for row in range(4):
        B(f"RakR{row}", (ox + 3.4, 4.0, 0.6 + row * 0.75), (3.0, 0.6, 0.05), "Kayu_TuaE", c)
        for j in range(9):
            CY(f"GulRak{row}{j}", (ox + 2.1 + j * 0.32, 4.0, 0.72 + row * 0.75), 0.07, 0.5, "Papirus", c, rot=(PI / 2, 0, 0), segs=8)
    for sx in (-1, 1):
        B(f"RakSisi{sx}", (ox + 3.4 + sx * 1.5, 4.0, 1.7), (0.06, 0.6, 3.2), "Kayu_TuaE", c)
    # gulungan berserakan, tablet lilin
    for k in range(9):
        SCROLL(f"GulLantai{k}", ox + r.uniform(-3, 3), r.uniform(-1.5, 3), 0, c, l=r.uniform(0.3, 0.5), rot=r.uniform(0, PI), open_=k % 3 == 0)
    for k in range(3):
        B(f"Tablet{k}", (ox - 0.6 + k * 0.35, 2.15, 0.9), (0.3, 0.22, 0.02), "Lilin_Tablet", c, rot=(0, 0, r.uniform(-0.3, 0.3)))
    # model sekrup air (tabung miring dengan cincin) & tuas
    CY("SekrupTabung", (ox - 3.4, 3.2, 0.9), 0.22, 1.8, "Kayu_TuaE", c, rot=(0, 0.9, 0), segs=14)
    for k in range(6):
        CY(f"SekrupCincin{k}", (ox - 3.4 - 0.6 + k * 0.24, 3.2, 0.9 - 0.45 + k * 0.18), 0.25, 0.04, "Perunggu", c, rot=(0, 0.9, 0), segs=14)
    B("TuasBalok", (ox - 2.0, 3.5, 0.55), (1.8, 0.1, 0.08), "Kayu_GelapE", c, rot=(0, 0.15, 0))
    BALL("TuasTumpu", (ox - 1.9, 3.5, 0.25), 0.25, "Batu_Blok", c, scale=(1, 1, 1.2), sub=1)
    BALL("TuasBeban", (ox - 2.8, 3.5, 0.7), 0.18, "Batu_Blok", c, jit=0.2, sub=1)
    # kursi, kendi, lampu minyak, kucing
    STOOL("KursiR", ox + 1.4, 0.6, 0, c)
    AMPHORA("KendiR", ox + 4.4, 1.0, 0, c, s=0.8)
    for k, (x, y, z) in enumerate(((-0.8, 1.3, 0.93), (0.9, 2.1, 0.93), (3.4, 4.0, 3.05), (-4.9, 3.0, 1.6))):
        OIL_LAMP(f"LampuR{k}", ox + x, y, z, c)
    B("NisLampu", (ox - 5.05, 3.0, 1.55), (0.25, 0.4, 0.05), "Kayu_TuaE", c)
    BALL("KucingBadan", (ox + 4.2, -0.5, 0.18), 0.22, "Kucing", c, scale=(1.4, 1, 0.7), sub=2)
    BALL("KucingKepala", (ox + 4.5, -0.5, 0.28), 0.12, "Kucing", c, sub=2)
    B("Tikar", (ox + 4.2, -0.5, 0.01), (1.0, 0.8, 0.02), "Kain_MerahE", c)
    # gambar lingkaran di dinding (arang)
    for k in range(3):
        CY(f"GambarDinding{k}", (ox - 1.5 + k * 1.2, 4.21, 2.6 + (k % 2) * 0.4), 0.35, 0.01, "Jelaga", c, rot=(PI / 2, 0, 0), segs=24)
        CY(f"GambarDindingK{k}", (ox - 1.5 + k * 1.2, 4.2, 2.6 + (k % 2) * 0.4), 0.31, 0.02, "Plester_PutihE", c, rot=(PI / 2, 0, 0), segs=24)


# ====================================================================== L4 · pemandian bundar (tholos)
def build_L4(ox):
    c = "L4_Pemandian"
    r = random.Random(41)
    R0 = 6.5
    DISC("LantaiTholos", (ox, 0, 0.0), R0 + 0.3, "Mozaik_Ikan", c, axis="Z")
    B("LantaiBawah", (ox, 0, -0.12), (20, 20, 0.2), "Batu_Blok", c)
    wall = CY("DindingTholos", (ox, 0, 2.6), R0 + 0.35, 5.2, "Plester_KremE", c, segs=48)
    inner = CY("DindingTholosK", (ox, 0, 2.6), R0, 5.6, "Plester_KremE", c, segs=48)
    door = B("PintuTholos", (ox, R0, 1.3), (1.8, 2.0, 2.6), "Plester_KremE", c)
    front = B("BukaDepan", (ox, -R0 - 2.0, 2.6), (9.0, 6.0, 6.0), "Plester_KremE", c)  # sisi kamera terbuka
    CUT(wall, [inner, door, front])
    B("LuarPintu", (ox, R0 + 2.5, 1.5), (4, 0.2, 3), "Plester_PutihE", c)  # dinding terang di balik pintu
    B("PapanBalaneion", (ox, R0 - 0.05, 2.95), (2.4, 0.06, 0.5), "Papan_Balaneion", c)
    # kubah dengan oculus (sumber cahaya utama dari atas)
    dome = BALL("KubahTholos", (ox, 0, 5.2), R0 + 0.35, "Kubah_Tholos", c, scale=(1, 1, 0.55), sub=3)
    dk = BALL("KubahK", (ox, 0, 5.2), R0, "Kubah_Tholos", c, scale=(1, 1, 0.52), sub=3)
    ocu = CY("Oculus", (ox, 0.8, 8.4), 1.0, 3.0, "Kubah_Tholos", c, segs=24)
    bawah = B("KubahBawah", (ox, 0, 2.6), (20, 20, 5.2), "Kubah_Tholos", c)
    fr2 = B("KubahDepan", (ox, -R0 - 2.4, 5.5), (16, 6.0, 8.0), "Kubah_Tholos", c)
    CUT(dome, [dk, ocu, bawah, fr2])
    # pilaster & ceruk handuk sepanjang dinding
    for k in range(10):
        a = PI * 0.15 + k * PI * 0.7 / 9
        x, y = math.cos(a) * (R0 - 0.15), math.sin(a) * (R0 - 0.15)
        if abs(x) < 1.3 and y > 0:
            continue
        B(f"Pilaster{k}", (ox + x, y, 2.6), (0.4, 0.3, 5.2), "Marmer_Krem", c, rot=(0, 0, a - PI / 2))
    for side in (-1, 1):
        a = PI / 2 + side * 0.65
        x, y = math.cos(a) * (R0 - 0.05), math.sin(a) * (R0 - 0.05)
        for j in range(3):
            CY(f"Pasak{side}{j}", (ox + x + side * j * 0.6 * math.sin(a), y - j * 0.0, 2.2), 0.04, 0.25, "Kayu_GelapE", c, rot=(PI / 2, 0, a), segs=6)
            B(f"Handuk{side}{j}", (ox + x + side * j * 0.6 * math.sin(a) - math.cos(a) * 0.15, y - math.sin(a) * 0.15, 1.75), (0.45, 0.04, 0.85), "Handuk", c, rot=(0, 0, a - PI / 2))
    # bak-bak duduk di keliling dinding + bak utama di depan-tengah
    for k in range(6):
        a = PI * 0.12 + k * PI * 0.76 / 5
        if abs(math.cos(a)) < 0.25:
            continue
        x, y = math.cos(a) * (R0 - 1.0), math.sin(a) * (R0 - 1.0)
        HIP_BATH(f"Bak{k}", ox + x, y, 0, c, rot=a - PI / 2)
    HIP_BATH("BakUtama", ox + 0.3, 1.2, 0, c, rot=0.0)
    for k in range(3):
        BALL(f"Genangan{k}", (ox + 0.3 + r.uniform(-1, 1), 0.3 + r.uniform(-0.5, 0.3), 0.005), 0.4, "Air", c, scale=(1.4, 1, 0.02), sub=1)
    # kendi air, ember, bangku batu, minyak & strigil
    for k, (x, y) in enumerate(((-1.4, 2.4), (1.8, 2.6), (-3.8, 0.4))):
        AMPHORA(f"KendiT{k}", ox + x, y, 0, c, s=0.75)
    CY("EmberT", (ox + 1.6, 0.6, 0.2), 0.25, 0.4, "Kayu_TuaE", c, segs=12)
    CY("EmberTIsi", (ox + 1.6, 0.6, 0.38), 0.22, 0.02, "Air", c, segs=12)
    for side in (-1, 1):
        B(f"BangkuT{side}", (ox + side * 4.2, -1.8, 0.25), (0.6, 2.2, 0.5), "Marmer_Krem", c, rot=(0, 0, side * 0.5))
    B("BotolMinyak", (ox + 4.0, -1.5, 0.6), (0.1, 0.1, 0.2), "Kaca_Hangat" if "Kaca_Hangat" in MATS else "Terakota", c)
    # tangga air: saluran & pancuran kepala singa di dinding belakang
    B("SaluranAir", (ox - 2.6, 5.7, 0.4), (1.6, 0.5, 0.8), "Marmer_Putih", c)
    B("SaluranIsi", (ox - 2.6, 5.7, 0.79), (1.5, 0.42, 0.02), "Air", c)
    BALL("KepalaSinga", (ox - 2.6, 6.2, 1.5), 0.25, "Perunggu", c, scale=(1, 0.6, 1), sub=2)
    B("Pancuran", (ox - 2.6, 5.95, 1.15), (0.06, 0.06, 0.7), "Air", c)
    for k in range(8):
        B(f"DaunT{k}", (ox + r.uniform(-3, 3), r.uniform(-2, 3), 0.004), (0.1, 0.05, 0.005), "Daun_Zaitun", c, rot=(0, 0, r.uniform(0, PI)))


# ====================================================================== L5 · jalan kota & agora + kuil Athena (siang)
def build_L5(ox):
    c = "L5_Agora"
    r = random.Random(51)
    B("JalanAgora", (ox, 25, -0.05), (8, 80, 0.1), "Jalan_BatuE", c, uv=0.5)
    B("TanahAgora", (ox, 25, -0.15), (90, 110, 0.1), "Tanah", c, uv=0.3)
    # deretan rumah/toko di dua sisi jalan (jalan sepanjang +Y)
    for sx in (-1, 1):
        y = -6
        k = 0
        while y < 40:
            w = r.uniform(4, 6)
            d = r.uniform(4.5, 6.5)
            h = r.uniform(3.2, 4.6)
            wall = r.choice(("Plester_KremE", "Plester_OkerE", "Plester_PutihE", "Batu_Blok"))
            sign = None
            aw = None
            if sx < 0 and k == 1:
                sign, aw = "Papan_Ikan", "Kain_Biru"
            elif sx > 0 and k == 1:
                sign, aw = "Papan_Elaia", "Kain_MerahE"
            elif sx > 0 and k == 3:
                sign = "Papan_Agora"
            HOUSE(f"Rumah{sx}{k}", ox + sx * (4 + w / 2), y + d / 2, w, d, h, c, wall=wall, face=sx, sign=sign, awning=aw)
            y += d + 0.3
            k += 1
    # kios pasar di pinggir jalan
    STALL("KiosIkan", ox - 2.6, 4.0, c, goods="ikan")
    STALL("KiosZaitun", ox + 2.7, 6.5, c, goods="zaitun")
    STALL("KiosBuah", ox - 2.7, 13.5, c, goods="buah")
    for k in range(5):
        AMPHORA(f"AmforaJalan{k}", ox + 3.3 + (k % 2) * 0.4, 10 + k * 0.5, 0, c, s=0.9)
    DONKEY("Keledai", ox + 2.4, 17.0, 0, c, face=-1)
    CART("Gerobak", ox - 2.4, 20.0, 0, c)
    CLOTHLINE("Jemuran", ox - 3.8, ox + 3.8, 9.0, 4.0, c)
    CLOTHLINE("Jemuran2", ox - 3.8, ox + 3.8, 26.0, 3.8, c, seed=7)
    for k in range(6):
        CY(f"Keranjang{k}", (ox + r.choice((-3.3, 3.3)), r.uniform(0, 30), 0.2), 0.25, 0.4, "Karung", c, segs=12, r2=0.3)
    for k, (x, y) in enumerate(((-3.6, 1.0), (3.6, 22.0), (-3.6, 30.0))):
        OLIVE(f"Zaitun{k}", ox + x, y, 0, c, s=0.8, seed=k)
    # kuil Athena di ujung jalan
    ty = 52
    for k, (w, d, h) in enumerate(((22, 12, 0.4), (21, 11, 0.4), (20, 10, 0.4))):
        B(f"Stilobat{k}", (ox, ty, 0.2 + k * 0.4), (w, d, h), "Marmer_Krem", c)
    for k in range(8):
        COLUMN(f"TiangKuil{k}", ox - 8.4 + k * 2.4, ty - 4.3, 1.2, 7.5, c, r=0.55)
    B("Cella", (ox, ty + 0.8, 4.9), (15, 7, 7.4), "Marmer_Krem", c)
    B("Entablatur", (ox, ty, 9.1), (20.4, 10.4, 1.0), "Marmer_Krem", c)
    for k in range(10):
        B(f"Triglif{k}", (ox - 9 + k * 2, ty - 5.22, 9.15), (0.5, 0.05, 0.8), "Kain_Biru", c)
    S.add_hip_roof("AtapKuil", (ox, ty, 9.6), 20.6, 10.6, 2.6, 0.0, "Genteng", c)
    B("Pedimen", (ox, ty - 5.25, 10.4), (14, 0.1, 1.2), "Kain_MerahE", c)
    for k, x in enumerate((-12, 12, -14, 14)):
        CYPRESS(f"Cemara{k}", ox + x, ty - 2 + (k // 2) * 5, 0, c, h=8, seed=k)
    # laut di kejauhan + bukit
    B("Laut", (ox, 130, -0.4), (400, 120, 0.1), "Laut_E", "Langit", uv=0.05)
    for i in range(5):
        BALL(f"BukitAgora{i}", (ox - 120 + i * 60, 95, -8), 30, "Bukit_Biru", "Langit", scale=(1.6, 1.0, 0.5), sub=2)


# ====================================================================== L6 · penampang bejana (cutaway, uji mahkota)
def build_L6(ox):
    c = "L6_Bejana"
    B("LantaiBejana", (ox, 0, -0.1), (12, 10, 0.2), "Mozaik_Istana", c, uv=0.1)
    B("DindingBejana", (ox, 3.5, 2.5), (12, 0.3, 5.0), "Fresko", c, uv=0.2)
    B("MejaBatuBesar", (ox, 0.6, 0.25), (3.6, 1.6, 0.5), "Marmer_Putih", c)
    B("MejaBatuList", (ox, 0.6, 0.52), (3.8, 1.7, 0.06), "Marmer_Krem", c)
    for k, x in enumerate((-0.85, 0.85)):
        B(f"Baskom{k}", (ox + x, 0.6, 0.59), (1.25, 1.25, 0.08), "Perunggu", c)
        bk = B(f"BaskomTepi{k}", (ox + x, 0.6, 0.67), (1.25, 1.25, 0.1), "Perunggu", c)
        CUT(bk, [B(f"BaskomK{k}", (ox + x, 0.6, 0.7), (1.13, 1.13, 0.2), "Perunggu", c)])
        VESSEL_CUT(f"Bejana{k}", ox + x, 0.6, 0.63, c, r=0.42, h=0.8)
        for j in range(6):  # garis takar di dinding dalam bejana
            B(f"Takar{k}{j}", (ox + x - 0.2, 0.98, 0.8 + j * 0.11), (0.15, 0.012, 0.012), "Besi_Hitam", c)
    for sx in (-1, 1):
        COLUMN(f"TiangB{sx}", ox + sx * 4.4, 2.8, 0, 5.0, c, r=0.32)
        BRAZIER(f"AngloB{sx}", ox + sx * 3.0, 2.4, 0, c, h=1.0)
    B("PapanTakar", (ox, 3.33, 2.6), (2.6, 0.04, 0.9), "Papirus", c)


OX = {"L1": 0, "L2": 400, "L3": 800, "L4": 1200, "L5": 1600, "L6": 2000}
BUILD = {"L1": build_L1, "L2": build_L2, "L3": build_L3, "L4": build_L4, "L5": build_L5, "L6": build_L6}
for k, fn in BUILD.items():
    if ONLY and k not in ONLY:
        continue
    fn(OX[k])
    print("selesai", k, flush=True)

_TAIL = (_TAIL.replace('terowongan_lm_', 'eureka_lm_')
         .replace('BUILD_COL = {"L1": "L1_Jalan", "L2": "L2_Studio", "L3": "L3_Got", "L4": "L4_Penampang", "L5": "L5_Brankas", "L6": "L6_Hakim"}',
                  'BUILD_COL = {"L1": "L1_Istana", "L2": "L2_Bengkel", "L3": "L3_Ruang", "L4": "L4_Pemandian", "L5": "L5_Agora", "L6": "L6_Bejana"}'))
SUN_DIR_E = {"L1": (-30, -6, 22), "L2": (30, 4, 18), "L3": (-30, 6, 16), "L4": (2, 4, 60), "L5": (26, -20, 42), "L6": (-10, -20, 40)}
SUN_E_E = {"L1": 3.6, "L2": 1.4, "L3": 0.08, "L4": 4.0, "L5": 3.5, "L6": 2.2}
POINTS_E = {
    "L1": [(sx * 2.9, 4.6, 1.8, 150) for sx in (-1, 1)],
    "L2": [(-3.2, 3.2, 0.7, 500), (-3.2, 3.3, 2.0, 120), (2.0, 2.6, 1.2, 40)],
    "L3": [(-0.8, 1.3, 1.2, 60), (0.9, 2.1, 1.2, 60), (3.4, 4.0, 3.3, 40), (-4.9, 3.0, 1.9, 40)],
    "L6": [(sx * 3.0, 2.4, 1.6, 120) for sx in (-1, 1)],
}
LM_RES_E = {"L1": 2048, "L2": 1024, "L3": 1024, "L4": 2048, "L5": 2048, "L6": 1024}
_TAIL = _TAIL.replace("SUN_DIR = {", "SUN_DIR_OLD = {").replace("SUN_E = {", "SUN_E_OLD = {").replace("POINTS = {", "POINTS_OLD = {").replace("LM_RES = {", "LM_RES_OLD = {")
_TAIL = _TAIL.replace("def bake_latar(L, outdir):", "SUN_DIR, SUN_E, POINTS, LM_RES = SUN_DIR_E, SUN_E_E, POINTS_E, LM_RES_E\n\n\ndef bake_latar(L, outdir):")
exec(compile(_TAIL, "terowongan_tail", "exec"))
