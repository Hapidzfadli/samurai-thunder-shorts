"""Latar "3.000 Tarantula di Kaus Kaki" (Bandara Jorge Chavez, Lima, Nov 2026) -> GLB untuk Remotion.
L1 aula check-in, L2 pemeriksaan X-ray, L3 ruang inspeksi bea cukai, L4 penampang koper (cutaway), L5 gerbang keberangkatan + landasan.
Fungsi bantu + material dari build_terowongan_glb.py (bagian sebelum build_L1), tekstur scripts/tex_tarantula.py.

Pakai:
  blender -b -noaudio --python scripts/build_tarantula_glb.py -- public/models/tarantula.glb [L1,L2]
  BAKE=1 BAKE_SAMPLES=160 blender -b -noaudio --python scripts/build_tarantula_glb.py -- public/models/tarantula.glb
Koordinat Blender -> Three.js: X=X, Y(tinggi)=Z, Z=-Y. OX: L1 0, L2 400, L3 800, L4 1200, L5 1600. Ruang terbuka ke -Y.
"""
import os, sys, math, random

_HERE = os.path.dirname(os.path.abspath(__file__))
_SRC = open(os.path.join(_HERE, "build_terowongan_glb.py")).read()
_A = _SRC.index("# ====================================================================== L1 ")
_B = _SRC.index("def merge_for_export():")
exec(compile(_SRC[:_A], "terowongan_helpers", "exec"))
_TAIL = _SRC[_B:]

TEX4 = os.path.join(ROOT, "blender", "tex_tarantula")


def TIMG4(f):
    im = bpy.data.images.load(os.path.join(TEX4, f + ".png"))
    im.pack()
    return im


TM4 = lambda name, f, uv=1.0, rough=0.85, metal=0.0: M(name, (1, 1, 1), roughness=rough, metallic=metal, image=TIMG4(f), uv_scale=uv)
TM4("Lantai_Bandara", "lantai_bandara", 0.25, 0.3)
TM4("Dinding_Ubin", "dinding_ubin", 0.4, 0.5)
TM4("Karpet_Biru", "karpet_biru", 0.3, 0.95)
TM4("Dinding_KremT", "dinding_krem", 0.3, 0.9)
TM4("Beton_AbuT", "beton_abu", 0.3, 0.9)
TM4("Papan_Keberangkatan", "papan_keberangkatan", 1.0, 0.3)
TM4("Layar_Xray", "layar_xray", 1.0, 0.3)
TM4("Poster_Fauna", "poster_fauna", 1.0, 0.7)
for nm in ("lh", "aduanas", "control", "gate", "jorge"):
    TM4("Tanda_" + nm.capitalize(), "tanda_" + nm, 1.0, 0.5)
for nm, col, kw in [
    ("Koper_Merah", "#b8302a", dict(roughness=0.4)), ("Koper_Biru", "#2a4a8a", dict(roughness=0.4)), ("Koper_Hitam", "#24242a", dict(roughness=0.5)),
    ("Koper_Hijau", "#3a6a4a", dict(roughness=0.4)), ("Kaus_Putih", "#ece8e0", dict(roughness=1.0)), ("Kaus_Abu", "#8a8a8a", dict(roughness=1.0)),
    ("Kaus_Belang", "#c8a040", dict(roughness=1.0)), ("Plastik_Abu", "#a8acb0", dict(roughness=0.5)), ("Karet_Hitam", "#18181a", dict(roughness=0.8)),
    ("Tirai_Timbal", "#3a3e44", dict(roughness=0.6)), ("Logam_Meja", "#b8bcc2", dict(roughness=0.25, metallic=0.8)),
    ("Pesawat_Putih", "#f2f2f4", dict(roughness=0.35)), ("Pesawat_Biru", "#1e3a6a", dict(roughness=0.35)), ("Kaca_Langit", "#a8c8e8", dict(roughness=0.05, metallic=0.1)),
    ("Langit_Biru", "#8ab8e8", dict(roughness=1.0)), ("Rumput_Landasan", "#7a9a5a", dict(roughness=1.0)), ("Kursi_Biru", "#2a5a9a", dict(roughness=0.5)),
    ("Plafon_Bandara", "#e8e8ea", dict(roughness=0.8)), ("Lampu_Panel", "#ffffff", dict(roughness=0.3, emission=lin("#f4f8ff"), emission_strength=5.0)),
    ("Lampu_Hangat", "#fff0d0", dict(roughness=0.3, emission=lin("#ffe6b0"), emission_strength=6.0)), ("Kardus", "#b8905a", dict(roughness=0.9)),
    ("Sarung_Tangan", "#5ab0e8", dict(roughness=0.6)), ("Layar_Monitor", "#2a4a6a", dict(roughness=0.2, emission=lin("#4a8ac8"), emission_strength=1.5)),
    ("Hijau_Tanaman", "#3a7a3a", dict(roughness=0.9)), ("Kuning_Garis", "#f0c040", dict(roughness=0.6)), ("Garis_Putih", "#f4f4f4", dict(roughness=0.6)),
]:
    M(nm, lin(col), **kw)


def SUITCASE(name, x, y, z, col, mat="Koper_Merah", w=0.55, d=0.25, h=0.75, rot=0.0, lying=False):
    if lying:
        B(name, (x, y, z + d / 2), (w, h, d), mat, col, rot=(0, 0, rot), bevel=0.04)
    else:
        B(name, (x, y, z + h / 2 + 0.05), (w, d, h), mat, col, rot=(0, 0, rot), bevel=0.04)
        B(name + "_gagang", (x, y, z + h + 0.2), (0.25, 0.04, 0.06), "Karet_Hitam", col, rot=(0, 0, rot))
        for sx in (-1, 1):
            CY(f"{name}_roda{sx}", (x + sx * w * 0.35, y, z + 0.03), 0.03, 0.04, "Karet_Hitam", col, rot=(PI / 2, 0, rot), segs=8)


def STANCHION(name, x0, x1, y, col, n=4):
    for k in range(n):
        x = x0 + (x1 - x0) * k / (n - 1)
        CY(f"{name}_t{k}", (x, y, 0.5), 0.03, 1.0, "Krom", col, segs=8)
        CY(f"{name}_a{k}", (x, y, 0.02), 0.16, 0.04, "Krom", col, segs=12)
        if k < n - 1:
            B(f"{name}_pita{k}", (x + (x1 - x0) / (n - 1) / 2, y, 0.92), ((x1 - x0) / (n - 1), 0.01, 0.05), "Bendera_Biru", col)


def PLANT2(name, x, y, col, s=1.0, seed=2):
    CY(name + "_pot", (x, y, 0.3 * s), 0.25 * s, 0.6 * s, "Plastik_Abu", col, segs=12)
    r = random.Random(seed)
    for k in range(7):
        BALL(f"{name}_d{k}", (x + r.uniform(-0.25, 0.25) * s, y + r.uniform(-0.25, 0.25) * s, (0.9 + r.uniform(0, 0.7)) * s), 0.25 * s, "Hijau_Tanaman", col, jit=0.25, seed=seed + k, sub=1)


def LIGHTPANELS(name, x0, x1, y0, y1, z, col, nx=4, ny=3):
    for i in range(nx):
        for j in range(ny):
            B(f"{name}{i}{j}", (x0 + (x1 - x0) * (i + 0.5) / nx, y0 + (y1 - y0) * (j + 0.5) / ny, z), (1.2, 0.6, 0.04), "Lampu_Panel", col)


def AIRPLANE(name, x, y, z, col, s=1.0):
    CY(name + "_badan", (x, y, z + 2.2 * s), 1.5 * s, 22 * s, "Pesawat_Putih", col, rot=(0, PI / 2, 0), segs=20)
    BALL(name + "_hidung", (x + 11 * s, y, z + 2.2 * s), 1.5 * s, "Pesawat_Putih", col, scale=(1.6, 1, 1), sub=2)
    B(name + "_sayap", (x, y, z + 1.6 * s), (5 * s, 26 * s, 0.25 * s), "Pesawat_Putih", col, rot=(0, 0, 0.1))
    B(name + "_ekor", (x - 10 * s, y, z + 5 * s), (3 * s, 0.25 * s, 5 * s), "Pesawat_Biru", col, rot=(0, -0.4, 0))
    B(name + "_garis", (x, y - 1.48 * s, z + 2.0 * s), (20 * s, 0.05, 0.35 * s), "Pesawat_Biru", col)
    for k in range(14):
        B(f"{name}_jendela{k}", (x - 8 * s + k * 1.2 * s, y - 1.47 * s, z + 2.7 * s), (0.35 * s, 0.05, 0.4 * s), "Kaca_Gelap", col)
    for sy in (-1, 1):
        CY(f"{name}_mesin{sy}", (x + 1.5 * s, y + sy * 5 * s, z + 1.0 * s), 0.8 * s, 2.6 * s, "Pesawat_Putih", col, rot=(0, PI / 2, 0), segs=16)


# ====================================================================== L1 · aula check-in
def build_L1(ox):
    c = "L1_Checkin"
    r = random.Random(11)
    B("LantaiCheckin", (ox, 0, -0.1), (30, 24, 0.2), "Lantai_Bandara", c, uv=0.25)
    B("DindingBlkC", (ox, 9, 4.5), (30, 0.4, 9), "Dinding_KremT", c, uv=0.3)
    B("Plafon_Checkin", (ox, 0, 8.0), (30, 24, 0.2), "Plafon_Bandara", c)
    LIGHTPANELS("PanelC", ox - 12, ox + 12, -8, 8, 7.85, c, nx=6, ny=4)
    B("PapanBerangkat", (ox - 4, 8.75, 5.0), (6.0, 0.1, 3.0), "Papan_Keberangkatan", c)
    B("PapanBingkai", (ox - 4, 8.8, 5.0), (6.3, 0.1, 3.3), "Besi_Hitam", c)
    B("TandaJorge", (ox + 6, 8.75, 6.6), (7.0, 0.1, 1.2), "Tanda_Jorge", c)
    # deretan konter check-in
    for k in range(3):
        x = ox - 4 + k * 4.0
        B(f"Konter{k}", (x, 4.6, 0.55), (2.4, 0.9, 1.1), "Plastik_Abu", c, bevel=0.05)
        B(f"KonterAtas{k}", (x, 4.6, 1.12), (2.5, 1.0, 0.06), "Logam_Meja", c)
        B(f"Timbangan{k}", (x + 1.6, 4.3, 0.25), (0.9, 1.1, 0.5), "Karet_Hitam", c)
        B(f"Monitor{k}", (x - 0.4, 4.75, 1.45), (0.55, 0.05, 0.4), "Layar_Monitor", c)
        B(f"TandaLH{k}", (x, 5.2, 2.6), (2.4, 0.08, 0.6), "Tanda_Lh", c)
        CY(f"TiangTanda{k}", (x, 5.2, 1.9), 0.04, 1.4, "Krom", c, segs=8)
    B("SabukBagasi", (ox, 5.6, 0.4), (14, 0.9, 0.3), "Karet_Hitam", c)
    B("TirisBagasi", (ox + 7.4, 6.4, 1.2), (0.8, 0.9, 2.0), "Tirai_Timbal", c)
    STANCHION("AntreA", ox - 6, ox + 2, 1.8, c, n=5)
    STANCHION("AntreB", ox - 6, ox + 2, 0.4, c, n=5)
    # koper & troli penumpang
    for k in range(7):
        SUITCASE(f"Koper{k}", ox + r.uniform(-6, 6), r.uniform(-3, 3.5), 0, c, mat=r.choice(("Koper_Merah", "Koper_Biru", "Koper_Hitam", "Koper_Hijau")), rot=r.uniform(-0.5, 0.5))
    for k in range(2):
        x = ox + 6 + k * 1.6
        B(f"Troli{k}", (x, -2.0, 0.35), (0.7, 1.2, 0.06), "Krom", c)
        for sx in (-1, 1):
            B(f"TroliTiang{k}{sx}", (x + sx * 0.33, -2.55, 0.65), (0.04, 0.04, 1.2), "Krom", c)
        SUITCASE(f"KoperTroli{k}", x, -2.0, 0.38, c, mat="Koper_Biru", lying=True)
    for k, x in enumerate((-11, 11)):
        PLANT2(f"Tanaman{k}", ox + x, 7.5, c, s=1.4, seed=k)
    for k in range(4):
        CY(f"Pilar{k}", (ox - 9 + k * 6, -5, 4), 0.45, 8, "Dinding_KremT", c, segs=16)
    for k in range(4):
        B(f"BenderaPeru{k}", (ox - 10 + k * 0.9, 8.7, 3.0), (0.35, 0.05, 0.9), "Bendera_Merah" if k % 2 == 0 else "Bendera_Putih", c)


# ====================================================================== L2 · pemeriksaan X-ray
def build_L2(ox):
    c = "L2_Xray"
    B("LantaiXray", (ox, 0, -0.1), (16, 14, 0.2), "Lantai_Bandara", c, uv=0.25)
    B("DindingBlkX", (ox, 5, 3.0), (16, 0.3, 6), "Dinding_Ubin", c, uv=0.35)
    for sx in (-1, 1):
        B(f"DindingSisiX{sx}", (ox + sx * 7.8, 0, 3.0), (0.3, 14, 6), "Dinding_Ubin", c, uv=0.35)
    B("Plafon_Xray", (ox, 0, 6.1), (16, 14, 0.2), "Plafon_Bandara", c)
    LIGHTPANELS("PanelX", ox - 6, ox + 6, -5, 4, 5.95, c, nx=4, ny=3)
    B("TandaControl", (ox, 4.8, 4.4), (6.0, 0.08, 1.0), "Tanda_Control", c)
    # mesin X-ray: badan + terowongan + tirai timbal
    mx = B("MesinXray", (ox, 1.5, 0.95), (2.4, 1.3, 1.5), "Plastik_Abu", c, bevel=0.06)
    CUT(mx, [B("TerowonganX", (ox, 1.5, 0.95), (2.8, 0.9, 0.75), "Plastik_Abu", c)])
    for sx in (-1, 1):
        for k in range(6):
            B(f"Tirai{sx}{k}", (ox + sx * 1.21, 1.18 + k * 0.13, 0.95), (0.02, 0.12, 0.72), "Tirai_Timbal", c)
    B("LabelBahaya", (ox, 0.84, 1.45), (0.5, 0.02, 0.3), "Kuning_Garis", c)
    # sabuk & rol masuk-keluar
    for side, x0 in ((-1, ox - 3.4), (1, ox + 3.4)):
        B(f"Konveyor{side}", (x0, 1.5, 0.65), (2.2, 0.9, 0.1), "Logam_Meja", c)
        for k in range(10):
            CY(f"Rol{side}{k}", (x0 - 1.0 + k * 0.22, 1.5, 0.72), 0.04, 0.85, "Krom", c, rot=(PI / 2, 0, 0), segs=8)
        for sy in (-1, 1):
            B(f"KakiKonv{side}{sy}", (x0, 1.5 + sy * 0.4, 0.32), (2.0, 0.05, 0.64), "Besi_Hitam", c)
    for k in range(5):
        B(f"Nampan{k}", (ox - 4.2 + k * 0.4, 1.5, 0.8 + k * 0.02), (0.6, 0.45, 0.08), "Plastik_Abu", c)
    # meja operator + monitor X-ray
    B("MejaOperator", (ox + 2.2, -0.3, 0.45), (1.4, 0.8, 0.9), "Plastik_Abu", c)
    B("MonitorXray", (ox + 2.2, -0.05, 1.35), (1.0, 0.06, 0.7), "Layar_Xray", c)
    B("MonitorBingkai", (ox + 2.2, -0.02, 1.35), (1.1, 0.05, 0.8), "Besi_Hitam", c)
    CHAIR("KursiOp", ox + 2.2, -1.0, 0, c, mat="Karet_Hitam", face=-1)
    # gerbang detektor logam
    for sx in (-1, 1):
        B(f"Detektor{sx}", (ox - 3.0 + sx * 0.5, -1.6, 1.1), (0.15, 0.6, 2.2), "Plastik_Abu", c)
    B("DetektorAtas", (ox - 3.0, -1.6, 2.25), (1.15, 0.6, 0.2), "Plastik_Abu", c)
    STANCHION("AntreX", ox - 6.5, ox - 3.8, -2.6, c, n=4)
    for k in range(3):
        CY(f"TongSampah{k}", (ox + 5.5, 3.8 - k * 0.7, 0.4), 0.25, 0.8, "Besi_Hitam", c, segs=12)
    B("PosterX", (ox - 6, 4.83, 2.2), (1.0, 0.05, 1.5), "Poster_Fauna", c)


# ====================================================================== L3 · ruang inspeksi bea cukai
def build_L3(ox):
    c = "L3_Inspeksi"
    B("LantaiInsp", (ox, 0, -0.1), (12, 10, 0.2), "Beton_AbuT", c, uv=0.4)
    B("DindingBlkI", (ox, 4.0, 2.6), (12, 0.3, 5.2), "Dinding_Ubin", c, uv=0.35)
    for sx in (-1, 1):
        B(f"DindingSisiI{sx}", (ox + sx * 5.8, 0, 2.6), (0.3, 10, 5.2), "Dinding_Ubin", c, uv=0.35)
    B("Plafon_Insp", (ox, 0, 5.3), (12, 10, 0.2), "Plafon_Bandara", c)
    B("LampuGantung", (ox, 1.2, 3.0), (1.6, 0.5, 0.08), "Lampu_Panel", c)
    for sx in (-1, 1):
        CY(f"KabelLampu{sx}", (ox + sx * 0.7, 1.2, 4.1), 0.01, 2.2, "Besi_Hitam", c, segs=4)
    # meja inspeksi baja
    B("MejaInsp", (ox, 1.2, 0.88), (2.6, 1.2, 0.06), "Logam_Meja", c)
    for sx in (-1, 1):
        for sy in (-1, 1):
            B(f"KakiMeja{sx}{sy}", (ox + sx * 1.2, 1.2 + sy * 0.5, 0.44), (0.06, 0.06, 0.88), "Logam_Meja", c)
    B("RakBawahMeja", (ox, 1.2, 0.25), (2.4, 1.0, 0.04), "Logam_Meja", c)
    B("KotakSarung", (ox + 1.0, 1.55, 0.97), (0.25, 0.14, 0.12), "Sarung_Tangan", c)
    # rak barang sitaan berlabel
    for row in range(3):
        B(f"Rak{row}", (ox - 3.6, 3.6, 0.5 + row * 0.8), (2.2, 0.5, 0.05), "Logam_Meja", c)
        for k in range(4):
            B(f"Kardus{row}{k}", (ox - 4.5 + k * 0.55, 3.6, 0.72 + row * 0.8), (0.45, 0.4, 0.4), "Kardus", c)
    for sx in (-1, 1):
        B(f"RakTiang{sx}", (ox - 3.6 + sx * 1.1, 3.6, 1.3), (0.05, 0.5, 2.6), "Logam_Meja", c)
    B("TandaAduanas", (ox + 1.2, 3.83, 3.6), (4.0, 0.06, 0.8), "Tanda_Aduanas", c)
    B("PosterFaunaI", (ox + 3.6, 3.83, 2.0), (1.0, 0.05, 1.5), "Poster_Fauna", c)
    # cermin satu arah + pintu
    B("CerminSatuArah", (ox + 5.62, 0.5, 1.8), (0.06, 2.4, 1.2), "Kaca_Gelap", c)
    B("PintuInsp", (ox - 5.62, -1.5, 1.05), (0.08, 1.0, 2.1), "Baja_Gelap", c)
    # kamera tripod bukti
    for k in range(3):
        a = k * 2 * PI / 3
        B(f"Tripod{k}", (ox + 2.6 + math.cos(a) * 0.2, -0.4 + math.sin(a) * 0.2, 0.7), (0.03, 0.03, 1.4), "Besi_Hitam", c, rot=(math.sin(a) * 0.2, -math.cos(a) * 0.2, 0))
    B("Kamera", (ox + 2.6, -0.4, 1.45), (0.3, 0.2, 0.2), "Plastik_Hitam", c)
    # dua koper sitaan lain di lantai
    SUITCASE("KoperSita1", ox - 1.8, 2.6, 0, c, mat="Koper_Hitam", rot=0.3)
    SUITCASE("KoperSita2", ox - 2.5, 2.2, 0, c, mat="Koper_Hijau", rot=-0.2)


# ====================================================================== L4 · penampang koper raksasa (cutaway)
def build_L4(ox):
    c = "L4_Penampang"
    B("LantaiPen", (ox, 0, -0.1), (20, 16, 0.2), "Karpet_Biru", c, uv=0.3)
    B("LatarPen", (ox, 6, 4), (20, 0.3, 8), "Pesawat_Biru", c)
    # koper raksasa terbuka, sisi depan diiris
    shell = B("KoperBesar", (ox, 1.5, 1.6), (5.0, 2.4, 3.2), "Koper_Merah", c, bevel=0.15)
    inner = B("KoperDalam", (ox, 1.5, 1.6), (4.6, 2.0, 2.8), "Koper_Merah", c)
    depan = B("IrisDepan", (ox, 0.0, 1.6), (5.4, 1.6, 3.6), "Koper_Merah", c)
    CUT(shell, [inner, depan])
    B("LapisanDalam", (ox, 2.45, 1.6), (4.6, 0.05, 2.8), "Kain_Merah", c)
    r = random.Random(41)
    mats = ("Kaus_Putih", "Kaus_Abu", "Kaus_Belang")
    for k in range(34):
        x = ox - 2.0 + (k % 9) * 0.5 + r.uniform(-0.1, 0.1)
        z = 0.45 + (k // 9) * 0.65 + r.uniform(-0.05, 0.05)
        CY(f"KausGulung{k}", (x, 1.6 + r.uniform(-0.4, 0.5), z), 0.22, 0.5, r.choice(mats), c, rot=(PI / 2, 0, r.uniform(-0.3, 0.3)), segs=12)
    for sx in (-1, 1):
        B(f"Resleting{sx}", (ox + sx * 2.5, 1.5, 1.6), (0.08, 2.5, 3.2), "Krom", c)
    B("GagangBesar", (ox, 1.5, 3.4), (1.2, 0.3, 0.25), "Karet_Hitam", c)


# ====================================================================== L5 · gerbang keberangkatan + landasan
def build_L5(ox):
    c = "L5_Gerbang"
    B("LantaiGerbang", (ox, 0, -0.1), (24, 16, 0.2), "Karpet_Biru", c, uv=0.3)
    B("Plafon_Gerbang", (ox, 0, 6.0), (24, 16, 0.2), "Plafon_Bandara", c)
    LIGHTPANELS("PanelG", ox - 10, ox + 10, -6, 5, 5.85, c, nx=5, ny=3)
    # dinding kaca menghadap landasan
    for k in range(9):
        B(f"KusenKaca{k}", (ox - 10 + k * 2.5, 6.5, 3.0), (0.12, 0.2, 6.0), "Besi_Hitam", c)
    B("TandaGate", (ox - 6, 6.3, 5.2), (3.0, 0.08, 0.7), "Tanda_Gate", c)
    # deretan kursi tunggu
    for row in range(3):
        for k in range(6):
            x = ox - 5 + k * 0.65
            y = 2.5 - row * 1.8
            B(f"KursiDuduk{row}{k}", (x, y, 0.45), (0.55, 0.5, 0.08), "Kursi_Biru", c)
            B(f"KursiSandar{row}{k}", (x, y + 0.25, 0.75), (0.55, 0.06, 0.55), "Kursi_Biru", c)
        B(f"KursiRangka{row}", (ox - 5 + 2.5 * 0.65, 2.5 - row * 1.8, 0.22), (4.0, 0.1, 0.44), "Krom", c)
    B("MejaGate", (ox + 5, 3.5, 0.55), (2.2, 0.8, 1.1), "Plastik_Abu", c)
    B("MonitorGate", (ox + 5, 3.85, 1.6), (1.2, 0.05, 0.6), "Layar_Monitor", c)
    for k in range(4):
        SUITCASE(f"KoperGate{k}", ox - 5 + k * 1.4, 0.0 + (k % 2) * 1.8, 0, c, mat=("Koper_Biru", "Koper_Hitam", "Koper_Merah", "Koper_Hijau")[k], rot=0.3 * k)
    PLANT2("TanamanG", ox + 9, 4.5, c, s=1.3, seed=7)
    # landasan di luar kaca
    B("Landasan", (ox, 40, -0.2), (200, 60, 0.1), "Aspal", "Langit", uv=0.05)
    B("Rumput", (ox, 80, -0.25), (300, 40, 0.1), "Rumput_Landasan", "Langit")
    for k in range(8):
        B(f"GarisLandasan{k}", (ox - 30 + k * 8, 30, -0.14), (4.0, 0.4, 0.02), "Garis_Putih", "Langit")
    AIRPLANE("Pesawat", ox + 2, 22, 0, "Langit", s=1.0)
    B("Langit", (ox, 140, 30), (500, 1, 120), "Langit_Biru", "Langit")
    for i in range(5):
        BALL(f"Bukit{i}", (ox - 120 + i * 60, 120, -6), 26, "Bukit", "Langit", scale=(1.8, 1.0, 0.45), sub=2)


OX = {"L1": 0, "L2": 400, "L3": 800, "L4": 1200, "L5": 1600}
BUILD = {"L1": build_L1, "L2": build_L2, "L3": build_L3, "L4": build_L4, "L5": build_L5}
for k, fn in BUILD.items():
    if ONLY and k not in ONLY:
        continue
    fn(OX[k])
    print("selesai", k, flush=True)

_TAIL = (_TAIL.replace('terowongan_lm_', 'tarantula_lm_')
         .replace('BUILD_COL = {"L1": "L1_Jalan", "L2": "L2_Studio", "L3": "L3_Got", "L4": "L4_Penampang", "L5": "L5_Brankas", "L6": "L6_Hakim"}',
                  'BUILD_COL = {"L1": "L1_Checkin", "L2": "L2_Xray", "L3": "L3_Inspeksi", "L4": "L4_Penampang", "L5": "L5_Gerbang"}'))
SUN_DIR_T = {"L1": (26, -20, 42), "L2": (-20, -26, 30), "L3": (20, -10, 30), "L4": (-15, -25, 40), "L5": (10, 30, 25)}
SUN_E_T = {"L1": 3.0, "L2": 2.4, "L3": 0.8, "L4": 2.6, "L5": 3.4}
POINTS_T = {"L3": [(0, 1.2, 2.8, 200)], "L2": [(0, 1.5, 4.5, 120)]}
LM_RES_T = {"L1": 2048, "L2": 1024, "L3": 1024, "L4": 1024, "L5": 2048}
_TAIL = _TAIL.replace("SUN_DIR = {", "SUN_DIR_OLD = {").replace("SUN_E = {", "SUN_E_OLD = {").replace("POINTS = {", "POINTS_OLD = {").replace("LM_RES = {", "LM_RES_OLD = {")
_TAIL = _TAIL.replace("def bake_latar(L, outdir):", "SUN_DIR, SUN_E, POINTS, LM_RES = SUN_DIR_T, SUN_E_T, POINTS_T, LM_RES_T\n\n\ndef bake_latar(L, outdir):")
exec(compile(_TAIL, "terowongan_tail", "exec"))
