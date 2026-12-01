"""Latar "Lomba Punya Anak" (Toronto 1926-1936) -> GLB untuk Remotion.
L1 kantor notaris, L2 jalan Toronto, L3 rumah sempit keluarga, L4 ruang sidang 1936, L5 makam Millar (senja).
Helper + material dari build_terowongan_glb.py, tekstur scripts/tex_stork.py.
  blender -b -noaudio --python scripts/build_stork_glb.py -- public/models/stork.glb [L1,L2]
  BAKE=1 BAKE_SAMPLES=160 blender -b -noaudio --python scripts/build_stork_glb.py -- public/models/stork.glb
Koordinat Blender -> Three.js: X=X, Y(tinggi)=Z, Z=-Y. OX: L1 0, L2 400, L3 800, L4 1200, L5 1600. Ruang terbuka ke -Y."""
import os, sys, math, random

_HERE = os.path.dirname(os.path.abspath(__file__))
_SRC = open(os.path.join(_HERE, "build_terowongan_glb.py")).read()
_A = _SRC.index("# ====================================================================== L1 ")
_B = _SRC.index("def merge_for_export():")
exec(compile(_SRC[:_A], "terowongan_helpers", "exec"))
_TAIL = _SRC[_B:]

TEX5 = os.path.join(ROOT, "blender", "tex_stork")


def TIMG5(f):
    im = bpy.data.images.load(os.path.join(TEX5, f + ".png"))
    im.pack()
    return im


TM5 = lambda name, f, uv=1.0, rough=0.85, metal=0.0: M(name, (1, 1, 1), roughness=rough, metallic=metal, image=TIMG5(f), uv_scale=uv)
TM5("Lantai_Kayu", "lantai_kayu", 0.25, 0.55)
TM5("Lantai_KayuG", "lantai_kayu_gelap", 0.25, 0.6)
TM5("Panel_Kayu", "panel_kayu", 0.3, 0.6)
TM5("Wall_Hijau", "wallpaper_hijau", 0.35, 0.9)
TM5("Wall_Krem", "wallpaper_krem", 0.35, 0.9)
TM5("Rak_Berkas", "rak_berkas", 1.0, 0.8)
TM5("Potret_Millar", "potret_millar", 1.0, 0.5)
TM5("Wasiat_Kertas", "wasiat", 1.0, 0.9)
TM5("Kalender_Dinding", "kalender", 1.0, 0.9)
TM5("Koran_Papan", "koran", 1.0, 0.9)
TM5("Nisan_Batu", "nisan", 1.0, 0.95)
TM5("Langit_Jendela", "langit_jendela", 1.0, 0.2)
TM5("Bata_Toronto", "bata_toronto", 1.0, 0.95)
for nm in ("notaris", "toko", "mahkamah", "apotek", "bayi", "bank"):
    TM5("Tanda_" + nm.capitalize(), "tanda_" + nm, 1.0, 0.5)
for nm, col, kw in [
    ("Langit_Biru", "#8ab8e8", dict(roughness=1.0)), ("Karet_Hitam", "#18181a", dict(roughness=0.8)), ("Bayi_Pink", "#f0b8c0", dict(roughness=0.9)), ("Bayi_Biru", "#a8c8e8", dict(roughness=0.9)), ("Popok", "#f6f4ee", dict(roughness=1.0)),
    ("Pram_Hitam", "#22222a", dict(roughness=0.4, metallic=0.2)), ("Pram_Krem", "#d8c8a0", dict(roughness=0.7)), ("Pram_Hijau", "#3a6a4a", dict(roughness=0.6)),
    ("Rumput_Makam", "#4a6a3a", dict(roughness=1.0)), ("Kabut", "#e8d0b0", dict(roughness=1.0)), ("Granit", "#9a9a9e", dict(roughness=0.7)),
    ("Bunga_Merah", "#c8302a", dict(roughness=0.9)), ("Bunga_Kuning", "#f0c030", dict(roughness=0.9)), ("Tali", "#b8a078", dict(roughness=1.0)),
    ("Kain_Biru", "#2a4a8a", dict(roughness=0.95)), ("Trem_Merah", "#a8322a", dict(roughness=0.4)), ("Trem_Krem", "#e8d8a8", dict(roughness=0.4)),
    ("Lampu_Hijau", "#2a7a4a", dict(roughness=0.3, emission=lin("#40c070"), emission_strength=1.5)), ("Pohon_Daun", "#3e6a2e", dict(roughness=0.95)),
    ("Hangat_Lampu", "#fff0d0", dict(roughness=0.3, emission=lin("#ffe0a0"), emission_strength=6.0)),
]:
    M(nm, lin(col), **kw)


def PRAM(name, x, y, z, col, mat="Pram_Hitam", rot=0.0, hood=True):
    B(name + "_badan", (x, y, z + 0.55), (0.62, 1.05, 0.38), mat, col, rot=(0, 0, rot), bevel=0.06)
    B(name + "_kasur", (x, y, z + 0.76), (0.54, 0.95, 0.06), "Popok", col, rot=(0, 0, rot))
    for sx in (-1, 1):
        for sy in (-1, 1):
            CY(f"{name}_roda{sx}{sy}", (x + math.cos(rot) * sx * 0.34 - math.sin(rot) * sy * 0.35, y + math.sin(rot) * sx * 0.34 + math.cos(rot) * sy * 0.35, z + 0.2), 0.2, 0.05, "Karet_Hitam" if False else "Besi_Hitam", col, rot=(0, PI / 2, rot), segs=14)
    if hood:
        B(name + "_tudung", (x, y + math.cos(rot) * 0.32, z + 0.98), (0.6, 0.4, 0.5), mat, col, rot=(0.5, 0, rot))
    for sx in (-1, 1):
        B(f"{name}_gagang{sx}", (x + sx * 0.26, y - 0.5, z + 1.05), (0.04, 0.5, 0.04), "Krom", col, rot=(0.2, 0, 0))


def BOOKSHELF(name, x, y, w, h, col, rot_y=0.0):
    B(name, (x, y, h / 2), (w, 0.5, h), "Rak_Berkas", col, uv=1.0)


def LAMP_BANKER(name, x, y, z, col):
    B(name + "_alas", (x, y, z + 0.03), (0.28, 0.2, 0.06), "Kuningan", col)
    CY(name + "_tiang", (x, y, z + 0.2), 0.02, 0.36, "Kuningan", col, segs=8)
    B(name + "_kap", (x, y - 0.02, z + 0.4), (0.4, 0.18, 0.12), "Lampu_Hijau", col, rot=(0.15, 0, 0))


def TYPEWRITER(name, x, y, z, col):
    B(name, (x, y, z + 0.1), (0.4, 0.34, 0.2), "Besi_Hitam", col, bevel=0.03)
    B(name + "_roll", (x, y + 0.12, z + 0.25), (0.42, 0.06, 0.06), "Karet_Hitam" if False else "Plastik_Hitam", col)
    B(name + "_kertas", (x, y + 0.14, z + 0.38), (0.26, 0.01, 0.3), "Kertas", col)


# ====================================================================== L1 · kantor notaris 1926
def build_L1(ox):
    c = "L1_Kantor"
    r = random.Random(11)
    B("LantaiK", (ox, 0, -0.1), (14, 10, 0.2), "Lantai_Kayu", c, uv=0.25)
    B("DindingBlkK", (ox, 4.6, 2.7), (14, 0.3, 5.4), "Wall_Hijau", c, uv=0.3)
    for sx in (-1, 1):
        B(f"DindingSisiK{sx}", (ox + sx * 6.9, 0, 2.7), (0.3, 10, 5.4), "Wall_Hijau", c, uv=0.3)
    B("PlafonK", (ox, 0, 5.5), (14, 10, 0.2), "Plafon_Krem", c)
    B("BalokK1", (ox, -1.5, 5.3), (14, 0.35, 0.3), "Kayu_Tua", c)
    B("BalokK2", (ox, 2.2, 5.3), (14, 0.35, 0.3), "Kayu_Tua", c)
    # panel kayu bawah dinding
    B("PanelBlk", (ox, 4.4, 0.8), (14, 0.15, 1.6), "Panel_Kayu", c, uv=0.4)
    for sx in (-1, 1):
        B(f"PanelSisi{sx}", (ox + sx * 6.75, 0, 0.8), (0.15, 10, 1.6), "Panel_Kayu", c, uv=0.4)
    B("LisPanel", (ox, 4.3, 1.62), (14, 0.2, 0.08), "Kayu_Penyangga", c)
    # jendela besar di sisi kiri (cahaya utama), langit di luar
    Q("JendelaKaca", (ox - 6.7, 0.5, 2.6), 2.6, 2.8, "+X", "Langit_Jendela", c)
    for k in range(3):
        B(f"JendelaKusenV{k}", (ox - 6.68, -0.8 + k * 1.3, 2.6), (0.12, 0.1, 3.0), "Kusen_Putih", c)
    for k in range(3):
        B(f"JendelaKusenH{k}", (ox - 6.68, 0.5, 1.4 + k * 1.2), (0.12, 2.8, 0.1), "Kusen_Putih", c)
    for sy in (-1, 1):
        B(f"Tirai{sy}", (ox - 6.55, 0.5 + sy * 1.55, 2.5), (0.1, 0.55, 3.2), "Kain_Merah", c)
    B("TirainBatang", (ox - 6.55, 0.5, 4.2), (0.08, 4.0, 0.08), "Kuningan", c)
    # rak berkas besar di dinding belakang + tangga rak
    BOOKSHELF("RakBerkas1", ox - 4.2, 4.2, 3.0, 4.2, c)
    BOOKSHELF("RakBerkas2", ox + 4.3, 4.2, 3.0, 4.2, c)
    # potret Millar + jam + tanda
    B("PotretBingkai", (ox, 4.4, 3.6), (1.7, 0.06, 2.1), "Kayu_Tua", c)
    Q("PotretMillar", (ox, 4.36, 3.6), 1.5, 1.9, "-Y", "Potret_Millar", c)
    Q("TandaNotaris", (ox, 4.36, 5.0), 3.6, 0.55, "-Y", "Tanda_Notaris", c)
    CY("JamDinding", (ox + 2.4, 4.35, 3.6), 0.38, 0.08, "Kuningan", c, rot=(PI / 2, 0, 0), segs=24)
    CY("JamMuka", (ox + 2.4, 4.3, 3.6), 0.32, 0.03, "Kertas", c, rot=(PI / 2, 0, 0), segs=24)
    # meja besar notaris + kursi + benda di meja
    B("MejaBesar", (ox, 2.2, 0.85), (3.4, 1.5, 0.1), "Kayu_Penyangga", c, bevel=0.03)
    B("MejaLaci", (ox + 1.0, 2.2, 0.42), (1.0, 1.3, 0.8), "Kayu_Tua", c)
    B("MejaLaci2", (ox - 1.0, 2.2, 0.42), (1.0, 1.3, 0.8), "Kayu_Tua", c)
    B("AlasMeja", (ox, 2.05, 0.92), (1.9, 0.9, 0.02), "Kain_Hijau", c)
    LAMP_BANKER("LampuMeja", ox - 1.3, 2.5, 0.9, c)
    TYPEWRITER("MesinTik", ox + 1.2, 2.45, 0.9, c)
    CY("TintaBotol", (ox + 0.5, 2.5, 0.99), 0.07, 0.16, "Kaca_Gelap", c, segs=10)
    B("KertasTumpuk", (ox - 0.4, 2.4, 0.97), (0.5, 0.36, 0.1), "Kertas", c)
    CY("GulunganWasiat", (ox, 1.95, 0.99), 0.07, 0.8, "Kertas", c, rot=(0, PI / 2, 0.15), segs=12)
    CY("PitaWasiat", (ox + 0.1, 1.95, 0.99), 0.075, 0.08, "Kain_Merah", c, rot=(0, PI / 2, 0.15), segs=12)
    CHAIR("KursiNotaris", ox, 3.3, 0, c, mat="Kulit", face=-1)
    for sx in (-1, 1):
        CHAIR(f"KursiTamu{sx}", ox + sx * 1.4, 0.8, 0, c, mat="Kayu_Tua", face=1)
    # kabinet, tiang topi, karpet, tanaman, tangga rak
    B("Karpet", (ox, 0.6, 0.01), (6.0, 4.0, 0.02), "Kain_Merah", c)
    B("KarpetTepi", (ox, 0.6, 0.015), (5.6, 3.6, 0.02), "Kain_Hijau", c)
    CY("TiangTopi", (ox + 6.0, -2.0, 1.0), 0.04, 2.0, "Kuningan", c, segs=8)
    for k in range(4):
        B(f"TopiGantung{k}", (ox + 6.0 + math.cos(k * PI / 2) * 0.2, -2.0 + math.sin(k * PI / 2) * 0.2, 1.9), (0.3, 0.3, 0.1), "Besi_Hitam", c)
    PLANT("TanamanK", ox + 6.0, 3.6, 0, c, s=1.6, seed=5)
    CY("KipasLangit", (ox, 1.5, 5.0), 0.03, 0.6, "Besi_Hitam", c, segs=6)
    for k in range(4):
        B(f"BilahKipas{k}", (ox + math.cos(k * PI / 2) * 0.6, 1.5 + math.sin(k * PI / 2) * 0.6, 4.7), (0.8 if k % 2 == 0 else 0.12, 0.12 if k % 2 == 0 else 0.8, 0.02), "Kayu_Tua", c)
    for k in range(6):
        B(f"KertasLantai{k}", (ox + r.uniform(-4, 4), r.uniform(-2, 1.5), 0.012), (0.3, 0.4, 0.01), "Kertas", c, rot=(0, 0, r.uniform(0, 3)))
    for k in range(5):
        B(f"KoperArsip{k}", (ox + 5.2, 1.5 + k * 0.01, 0.2 + k * 0.4), (0.9, 0.5, 0.35), "Kardus" if False else "Kulit", c)
    # dinding depan (untuk shot berbalik): pintu, jendela, tiang topi
    B("DindingDepanK", (ox, -8.4, 2.7), (14, 0.3, 5.4), "Wall_Hijau", c, uv=0.3)
    B("PanelDepanK", (ox, -8.2, 0.8), (14, 0.15, 1.6), "Panel_Kayu", c, uv=0.4)
    B("PintuDepanK", (ox - 3.0, -8.2, 1.4), (1.6, 0.12, 2.8), "Kayu_Tua", c)
    B("GagangPintuK", (ox - 2.4, -8.1, 1.3), (0.1, 0.08, 0.1), "Kuningan", c)
    Q("JendelaDepanK", (ox + 2.5, -8.2, 2.6), 2.4, 2.6, "+Y", "Langit_Jendela", c)
    B("KusenDepanK", (ox + 2.5, -8.15, 2.6), (2.6, 0.1, 0.1), "Kusen_Putih", c)
    B("BangkuTunggu", (ox + 5.0, -7.6, 0.45), (1.8, 0.5, 0.1), "Kayu_Penyangga", c)
    B("LuarLangit", (ox - 30, 0.5, 8.0), (1, 40, 20), "Langit_Biru", "Langit")


# ====================================================================== L2 · jalan Toronto
def build_L2(ox):
    c = "L2_Jalan"
    r = random.Random(22)
    B("JalanT", (ox, 0, -0.1), (140, 14, 0.2), "Batu_Jalan", c, uv=1.0)
    for sy in (-1, 1):
        B(f"TrotoarT{sy}", (ox, sy * 9.0, 0.08), (140, 4.0, 0.36), "Plester_Krem", c, uv=0.5)
        B(f"KanstinT{sy}", (ox, sy * 7.0, 0.12), (140, 0.12, 0.42), "Fasad_Batu", c)
    for k in range(12):
        B(f"RelTrem{k}", (ox - 55 + k * 10, 1.4, 0.01), (10.0, 0.08, 0.02), "Baja", c)
    for k in range(12):
        B(f"RelTrem2{k}", (ox - 55 + k * 10, 2.9, 0.01), (10.0, 0.08, 0.02), "Baja", c)
    # deretan toko kanan (y=+12) dan kiri (y=-12 tidak dipakai kamera biasa)
    mats = ["Bata_Toronto", "Plester_Oker", "Bata_Toronto", "Plester_Merah", "Bata_Toronto"]
    signs = ["Tanda_Toko", "Tanda_Bayi", "Tanda_Apotek", "Tanda_Bank", "Tanda_Toko"]
    for k in range(5):
        x = ox - 14 + k * 7.2
        B(f"Toko{k}", (x, 13.0, 4.5), (7.0, 8.0, 9.0), mats[k], c, uv=0.3)
        B(f"TokoEtalase{k}", (x, 9.05, 1.5), (4.4, 0.15, 2.2), "Kayu_Tua", c)
        B(f"TokoBingkai{k}", (x, 9.15, 1.5), (4.8, 0.2, 2.6), "Kusen_Putih", c)
        for j in range(5):
            B(f"Dagangan{k}{j}", (x - 1.6 + j * 0.8, 8.9, 0.9), (0.5, 0.4, 0.5 + 0.1 * (j % 3)), ("Kardus" if False else "Kulit", "Pram_Krem", "Bayi_Pink", "Bayi_Biru", "Popok")[j], c)
        Q(f"TokoTanda{k}", (x, 8.9, 3.5), 4.6, 0.95, "-Y", signs[k], c)
        B(f"TokoKanopi{k}", (x, 8.4, 2.9), (5.0, 1.4, 0.1), "Tenda_Merah" if k % 2 else "Kain_Hijau", c, rot=(0.25, 0, 0))
        for j in range(3):
            WIN(f"JendelaToko{k}{j}", x - 2.0 + j * 2.0, 9.0, 6.2, 1.1, 1.8, c, shutter="Jendela_Biru")
        B(f"PintuToko{k}", (x + 2.4, 9.0, 1.1), (0.9, 0.12, 2.2), "Kayu_Tua", c)
    for k in range(3):
        LAMPPOST(f"TiangLampu{k}", ox - 12 + k * 12, 6.4, c, h=4.5)
    # tiang listrik + kabel trem
    for k in range(3):
        CY(f"TiangTrem{k}", (ox - 14 + k * 14, -6.6, 3.5), 0.1, 7.0, "Kayu_Tua", c, segs=8)
    B("KabelTrem", (ox, 2.15, 6.6), (60, 0.03, 0.03), "Besi_Hitam", c)
    # trem tua di latar (kanan jauh)
    B("TremBadan", (ox + 16, 2.15, 1.7), (7.0, 2.4, 2.4), "Trem_Merah", c, bevel=0.12)
    B("TremStrip", (ox + 16, 0.93, 1.4), (7.0, 0.05, 0.4), "Trem_Krem", c)
    for k in range(5):
        B(f"TremJendela{k}", (ox + 13.2 + k * 1.4, 0.92, 2.2), (1.0, 0.05, 0.9), "Kaca_Gelap", c)
    Q("TremTanda", (ox + 16, 0.9, 3.1), 2.0, 0.3, "-Y", "Tanda_Mahkamah", c)
    B("TremTiang", (ox + 16, 2.15, 3.3), (0.05, 0.05, 2.6), "Besi_Hitam", c)
    # kios koran + papan "STORK DERBY"
    B("KiosKoran", (ox - 5.0, 7.8, 1.1), (2.4, 1.4, 2.2), "Kayu_Tua", c)
    B("KiosAtap", (ox - 5.0, 7.5, 2.35), (2.9, 1.9, 0.12), "Tenda_Merah", c, rot=(0.15, 0, 0))
    Q("PapanKoran", (ox - 5.0, 6.7, 1.2), 1.8, 1.2, "-Y", "Koran_Papan", c)
    Q("PapanKoranBesar", (ox + 3.0, 6.7, 1.6), 1.6, 1.0, "-Y", "Koran_Papan", c)
    # gerobak bayi berbaris di trotoar
    for k in range(6):
        PRAM(f"PramJalan{k}", ox - 8 + k * 2.2, 8.2 - (k % 2) * 0.8, 0.0, c, mat=("Pram_Hitam", "Pram_Krem", "Pram_Hijau")[k % 3], rot=0.15 * (k - 3))
    # hidran, tong, bangku, burung, bendera
    CY("Hidran", (ox + 7.0, 6.6, 0.4), 0.14, 0.8, "Tabung_Merah", c, segs=10)
    CY("TongSampahJ", (ox + 10.0, 6.6, 0.45), 0.28, 0.9, "Besi_Hitam", c, segs=12)
    B("BangkuTaman", (ox + 2.0, 8.4, 0.45), (1.6, 0.5, 0.08), "Kayu_Penyangga", c)
    B("BangkuSandar", (ox + 2.0, 8.65, 0.75), (1.6, 0.06, 0.5), "Kayu_Penyangga", c)
    for k in range(5):
        FLAG(f"BenderaT{k}", ox - 12 + k * 6, 8.7, 4.8, c, size=0.7)
    B("LangitJ", (ox, 140, 30), (500, 1, 120), "Langit_Biru", "Langit")


# ====================================================================== L3 · rumah sempit keluarga
def build_L3(ox):
    c = "L3_Rumah"
    r = random.Random(33)
    B("LantaiR", (ox, 0, -0.1), (11, 9, 0.2), "Lantai_KayuG", c, uv=0.25)
    B("DindingBlkR", (ox, 4.0, 2.4), (11, 0.3, 4.8), "Wall_Krem", c, uv=0.3)
    for sx in (-1, 1):
        B(f"DindingSisiR{sx}", (ox + sx * 5.4, 0, 2.4), (0.3, 9, 4.8), "Wall_Krem", c, uv=0.3)
    B("PlafonR", (ox, 0, 4.9), (11, 9, 0.2), "Plafon_Krem", c)
    B("PanelRBlk", (ox, 3.85, 0.55), (11, 0.12, 1.1), "Panel_Kayu", c, uv=0.4)
    # jendela kanan: cahaya hangat
    Q("JendelaR", (ox + 5.2, 0.5, 2.4), 2.0, 2.0, "-X", "Langit_Jendela", c)
    for k in range(2):
        B(f"JKusenR{k}", (ox + 5.18, 0.5, 1.4 + k * 2.0), (0.12, 2.2, 0.1), "Kusen_Putih", c)
    for k in range(3):
        B(f"JKusenRV{k}", (ox + 5.18, -0.5 + k * 1.0, 2.4), (0.12, 0.1, 2.1), "Kusen_Putih", c)
    B("TirainR", (ox + 5.1, 1.7, 2.4), (0.08, 0.5, 2.4), "Kain_Biru", c)
    # kasur tingkat besar + kasur bayi
    for lvl, z in enumerate((0.35, 1.5)):
        B(f"KasurTingkat{lvl}", (ox - 3.6, 2.6, z), (2.0, 3.0, 0.22), "Popok", c, bevel=0.05)
        B(f"RangkaTingkat{lvl}", (ox - 3.6, 2.6, z - 0.2), (2.1, 3.1, 0.12), "Kayu_Tua", c)
    for sx in (-1, 1):
        for sy in (-1, 1):
            B(f"TiangKasur{sx}{sy}", (ox - 3.6 + sx * 1.0, 2.6 + sy * 1.5, 1.1), (0.08, 0.08, 2.2), "Kayu_Tua", c)
    for k in range(4):
        BALL(f"Bantal{k}", (ox - 3.6 + (k % 2) * 0.9 - 0.4, 3.7 - (k // 2) * 0.1, 0.55 + (k // 2) * 1.15), 0.28, "Bayi_Biru" if k % 2 else "Bayi_Pink", c, scale=(1.5, 0.9, 0.6), sub=2)
    # buaian + gerobak bayi di dalam rumah
    B("BuaianAlas", (ox + 2.4, 2.8, 0.32), (1.0, 0.6, 0.06), "Kayu_Penyangga", c)
    B("BuaianSisi1", (ox + 2.4, 2.52, 0.5), (1.0, 0.04, 0.36), "Kayu_Penyangga", c)
    B("BuaianSisi2", (ox + 2.4, 3.08, 0.5), (1.0, 0.04, 0.36), "Kayu_Penyangga", c)
    for sx in (-1, 1):
        B(f"BuaianPeg{sx}", (ox + 2.4 + sx * 0.5, 2.8, 0.5), (0.04, 0.6, 0.4), "Kayu_Penyangga", c)
        B(f"BuaianKaki{sx}", (ox + 2.4 + sx * 0.5, 2.8, 0.1), (0.08, 0.9, 0.08), "Kayu_Tua", c)
    PRAM("PramRumah", ox + 3.8, 1.2, 0, c, mat="Pram_Krem", rot=0.6)
    PRAM("PramRumah2", ox + 1.0, 3.0, 0, c, mat="Pram_Hijau", rot=-0.4)
    # kalender 1926-1936 + foto + jam
    Q("KalenderR", (ox + 0.4, 3.79, 2.8), 1.9, 1.9, "-Y", "Kalender_Dinding", c)
    B("KalenderBingkai", (ox + 0.4, 3.78, 2.8), (2.05, 0.05, 2.05), "Kayu_Tua", c)
    for k in range(3):
        Q(f"FotoKeluarga{k}", (ox - 1.2 + k * 0.5, 3.83, 3.8), 0.4, 0.5, "-Y", "Potret_Millar", c)
    # tali jemuran + popok
    B("TaliJemur", (ox, 0.6, 4.1), (9.0, 0.02, 0.02), "Tali", c)
    for k in range(10):
        B(f"PopokJemur{k}", (ox - 4.0 + k * 0.85, 0.6, 3.82), (0.45, 0.02, 0.5), "Popok" if k % 3 else "Bayi_Biru", c, rot=(0, 0, r.uniform(-0.1, 0.1)))
    # meja makan, kompor, bangku, keranjang cucian, mainan
    TABLE("MejaMakan", ox + 0.8, -1.8, 0, 2.4, 1.2, 0.85, "Kayu_Penyangga", c)
    for k in range(4):
        CHAIR(f"KursiMakan{k}", ox - 0.2 + (k % 2) * 2.0, -2.9 + (k // 2) * 2.2, 0, c, mat="Kayu_Tua", face=1 if k >= 2 else -1)
    for k in range(5):
        CY(f"Piring{k}", (ox + 0.2 + k * 0.4, -1.8, 0.92), 0.13, 0.02, "Kertas", c, segs=14)
    B("Kompor", (ox + 4.4, 3.6, 0.5), (1.0, 0.8, 1.0), "Besi_Hitam", c)
    B("PanciKompor", (ox + 4.4, 3.6, 1.15), (0.5, 0.5, 0.3), "Krom", c)
    B("KeranjangCuci", (ox - 1.5, 2.2, 0.3), (0.8, 0.6, 0.6), "Tali", c)
    for k in range(4):
        BALL(f"Mainan{k}", (ox - 1.0 + k * 0.5, 0.6 - (k % 2) * 0.4, 0.15), 0.15, ("Bendera_Merah", "Bendera_Biru", "Bunga_Kuning", "Daun")[k], c, sub=1)
    B("RakDapur", (ox + 1.4, 3.7, 2.6), (2.0, 0.3, 0.06), "Kayu_Tua", c)
    for k in range(5):
        CY(f"PanciRak{k}", (ox + 0.7 + k * 0.35, 3.7, 2.78), 0.11, 0.2, "Krom", c, segs=10)
    B("Lampu_GantungR", (ox, 1.2, 4.4), (0.5, 0.5, 0.3), "Hangat_Lampu", c)
    CY("KabelGantungR", (ox, 1.2, 4.65), 0.01, 0.5, "Besi_Hitam", c, segs=4)
    for k in range(8):
        B(f"SepatuKecil{k}", (ox - 5.0 + (k % 4) * 0.3, -1.0 - (k // 4) * 0.2, 0.05), (0.14, 0.24, 0.1), "Kulit", c, rot=(0, 0, r.uniform(0, 3)))


# ====================================================================== L4 · ruang sidang 1936
def build_L4(ox):
    c = "L4_Sidang"
    r = random.Random(44)
    B("LantaiS", (ox, 0, -0.1), (16, 12, 0.2), "Lantai_KayuG", c, uv=0.25)
    B("DindingBlkS", (ox, 5.0, 3.5), (16, 0.3, 7.0), "Wall_Krem", c, uv=0.3)
    B("PanelBlkS", (ox, 4.82, 1.3), (16, 0.15, 2.6), "Panel_Kayu", c, uv=0.4)
    for k in range(4):
        B(f"LukisanS{k}", (ox - 6.0 + k * 4.0, 4.82, 4.0), (1.2, 0.05, 1.6), "Kayu_Tua", c)
    for sx in (-1, 1):
        B(f"DindingSisiS{sx}", (ox + sx * 7.9, 0, 3.5), (0.3, 12, 7.0), "Wall_Krem", c, uv=0.3)
        B(f"PanelSisiS{sx}", (ox + sx * 7.75, 0, 1.2), (0.15, 12, 2.4), "Panel_Kayu", c, uv=0.4)
    B("PlafonS", (ox, 0, 7.1), (16, 12, 0.2), "Plafon_Krem", c)
    # jendela tinggi kiri: cahaya dingin
    for k in range(3):
        Q(f"JendelaS{k}", (ox - 7.7, -2.0 + k * 3.0, 4.2), 1.4, 3.4, "+X", "Langit_Jendela", c)
        B(f"JKusenS{k}", (ox - 7.68, -2.0 + k * 3.0, 4.2), (0.12, 1.6, 0.1), "Kusen_Putih", c)
        B(f"JKusenSV{k}", (ox - 7.68, -2.0 + k * 3.0, 5.9), (0.12, 1.6, 0.14), "Kusen_Putih", c)
    # panggung hakim + mimbar tinggi
    B("PanggungHakim", (ox, 3.4, 0.35), (7.0, 2.4, 0.7), "Kayu_Penyangga", c, bevel=0.03)
    B("MimbarHakim", (ox, 3.0, 1.35), (4.6, 0.9, 1.3), "Panel_Kayu", c, uv=0.4, bevel=0.03)
    B("MimbarAtas", (ox, 2.95, 2.03), (4.9, 1.1, 0.1), "Kayu_Tua", c)
    CHAIR("KursiHakim", ox, 3.9, 0.7, c, mat="Kulit", face=-1)
    B("SandarTinggi", (ox, 4.2, 2.2), (0.9, 0.12, 1.8), "Kulit", c)
    B("PaluHakimDasar", (ox + 1.5, 2.95, 2.1), (0.3, 0.3, 0.05), "Kayu_Tua", c)
    # bendera di belakang hakim + lambang
    for sx in (-1, 1):
        CY(f"TiangBendera{sx}", (ox + sx * 3.6, 4.4, 3.0), 0.04, 5.0, "Kuningan", c, segs=8)
        B(f"BenderaMerahA{sx}", (ox + sx * 3.6 + sx * 0.5, 4.4, 4.9), (0.5, 0.03, 1.1), "Bendera_Merah", c)
        B(f"BenderaPutih{sx}", (ox + sx * 3.6 + sx * 1.0, 4.4, 4.9), (0.5, 0.03, 1.1), "Bendera_Putih", c)
        B(f"BenderaMerahB{sx}", (ox + sx * 3.6 + sx * 1.5, 4.4, 4.9), (0.5, 0.03, 1.1), "Bendera_Merah", c)
    Q("TandaMahkamah", (ox, 4.84, 5.8), 4.4, 0.7, "-Y", "Tanda_Mahkamah", c)
    # meja saksi + panitera + deretan bangku pengunjung
    B("MejaPanitera", (ox - 3.2, 0.4, 0.5), (2.0, 1.0, 1.0), "Kayu_Tua", c)
    B("MejaPaniteraAtas", (ox - 3.2, 0.4, 1.02), (2.2, 1.1, 0.06), "Kayu_Penyangga", c)
    B("MejaPenggugat", (ox + 3.0, -1.0, 0.45), (2.2, 1.0, 0.9), "Kayu_Tua", c)
    CHAIR("KursiPenggugat", ox + 3.0, -2.0, 0, c, mat="Kayu_Penyangga", face=1)
    B("DindingDepanS", (ox, -9.8, 3.5), (16, 0.3, 7.0), "Panel_Kayu", c, uv=0.4)
    for sx in (-1, 1):
        B(f"PintuDepanS{sx}", (ox + sx * 0.8, -9.6, 1.5), (1.5, 0.12, 3.0), "Kayu_Tua", c)
        B(f"GagangDepanS{sx}", (ox + sx * 0.2, -9.5, 1.4), (0.1, 0.08, 0.3), "Kuningan", c)
    for row in range(4):
        for sx in (-1, 1):
            B(f"BangkuP{row}{sx}", (ox + sx * 3.4, -3.0 - row * 1.4, 0.45), (5.0, 0.55, 0.1), "Kayu_Penyangga", c)
            B(f"BangkuSandarP{row}{sx}", (ox + sx * 3.4, -3.25 - row * 1.4, 0.85), (5.0, 0.08, 0.8), "Kayu_Penyangga", c)
            B(f"BangkuKakiP{row}{sx}", (ox + sx * 3.4, -3.0 - row * 1.4, 0.2), (4.8, 0.4, 0.4), "Kayu_Tua", c)
    # tumpukan akta lahir, lampu gantung, timbangan keadilan
    for k in range(6):
        B(f"AktaTumpuk{k}", (ox - 3.2 + (k % 3) * 0.3 - 0.3, 0.3 + (k // 3) * 0.3, 1.15 + (k // 3) * 0.05 + (k % 2) * 0.12), (0.4, 0.3, 0.12), "Kertas", c, rot=(0, 0, r.uniform(-0.2, 0.2)))
    B("TimbanganTiang", (ox + 5.0, 3.0, 1.4), (0.08, 0.08, 1.6), "Kuningan", c)
    B("TimbanganLengan", (ox + 5.0, 3.0, 2.25), (1.2, 0.05, 0.05), "Kuningan", c)
    for sx in (-1, 1):
        CY(f"TimbanganPiring{sx}", (ox + 5.0 + sx * 0.6, 3.0, 1.95), 0.22, 0.04, "Kuningan", c, segs=14)
    for k in range(3):
        B(f"LampuGantungS{k}", (ox - 4 + k * 4, 1.0, 5.4), (0.9, 0.9, 0.4), "Hangat_Lampu", c)
        CY(f"KabelS{k}", (ox - 4 + k * 4, 1.0, 6.3), 0.01, 1.6, "Besi_Hitam", c, segs=4)
    for k in range(10):
        B(f"KertasLantaiS{k}", (ox + r.uniform(-4, 4), r.uniform(-2, 2), 0.012), (0.3, 0.4, 0.01), "Kertas", c, rot=(0, 0, r.uniform(0, 3)))
    B("JamS", (ox + 6.2, 4.82, 4.4), (0.9, 0.08, 0.9), "Kuningan", c)
    B("JamSMuka", (ox + 6.2, 4.76, 4.4), (0.76, 0.04, 0.76), "Kertas", c)


# ====================================================================== L5 · makam Millar (senja)
def build_L5(ox):
    c = "L5_Makam"
    r = random.Random(55)
    B("RumputM", (ox, 20, -0.15), (200, 90, 0.3), "Rumput_Makam", c, uv=0.05)
    B("JalanSetapak", (ox, -3, -0.12), (3.0, 40, 0.1), "Kerikil", c, uv=0.4)
    # nisan Millar besar (granit bertulisan) + alas
    B("AlasNisan", (ox, 6.0, 0.3), (3.6, 1.2, 0.6), "Granit", c, bevel=0.05)
    B("Nisan", (ox, 6.0, 2.0), (2.4, 0.5, 3.0), "Granit", c, bevel=0.06)
    S.add_hip_roof("NisanAtap", (ox, 6.0, 3.5), 2.6, 0.7, 0.4, 0.3, "Granit", c)
    Q("NisanTeks", (ox, 5.74, 2.0), 2.2, 2.9, "-Y", "Nisan_Batu", c)
    # nisan-nisan kecil, pagar besi, pohon, bunga
    for k in range(12):
        x = ox - 14 + (k % 6) * 5.4 + r.uniform(-0.5, 0.5)
        y = 10 + (k // 6) * 6
        B(f"NisanKecil{k}", (x, y, 0.7), (0.9, 0.2, 1.4), "Granit", c, bevel=0.04, rot=(0, 0, r.uniform(-0.1, 0.1)))
        BALL(f"NisanKecilTop{k}", (x, y, 1.45), 0.45, "Granit", c, scale=(1, 0.3, 0.6), sub=1)
    for k in range(17):
        CY(f"PagarT{k}", (ox - 16 + k * 2.0, 3.5, 0.6), 0.04, 1.2, "Besi_Hitam", c, segs=6)
    B("PagarAtas", (ox, 3.5, 1.15), (34, 0.04, 0.06), "Besi_Hitam", c)
    B("PagarBawah", (ox, 3.5, 0.3), (34, 0.04, 0.05), "Besi_Hitam", c)
    for k, (x, y) in enumerate(((-9, 12), (10, 14), (-14, 20), (15, 22), (3, 28))):
        CY(f"BatangPohon{k}", (ox + x, y, 3.0), 0.35, 6.0, "Batang_Palem", c, segs=10)
        for j in range(5):
            BALL(f"DaunPohon{k}{j}", (ox + x + r.uniform(-1.4, 1.4), y + r.uniform(-1.0, 1.0), 6.2 + r.uniform(-0.4, 1.4)), 2.1, "Pohon_Daun", c, jit=0.25, seed=k * 7 + j, sub=2)
    for k in range(14):
        BALL(f"Bunga{k}", (ox - 1.5 + (k % 7) * 0.5, 5.2 - (k // 7) * 0.3, 0.7), 0.1, "Bunga_Merah" if k % 2 else "Bunga_Kuning", c, sub=1)
    for k in range(5):
        BALL(f"Semak{k}", (ox - 8 + k * 4, 4.5, 0.35), 0.6, "Daun", c, scale=(1.4, 0.8, 0.8), jit=0.2, seed=k, sub=1)
    B("LangitM", (ox, 140, 30), (500, 1, 120), "Langit_Biru", "Langit")
    for i in range(6):
        BALL(f"BukitM{i}", (ox - 120 + i * 50, 120, -6), 26, "Bukit", "Langit", scale=(1.8, 1.0, 0.45), sub=2)


OX = {"L1": 0, "L2": 400, "L3": 800, "L4": 1200, "L5": 1600}
BUILD = {"L1": build_L1, "L2": build_L2, "L3": build_L3, "L4": build_L4, "L5": build_L5}
for k, fn in BUILD.items():
    if ONLY and k not in ONLY:
        continue
    fn(OX[k])
    print("selesai", k, flush=True)

_TAIL = (_TAIL.replace('terowongan_lm_', 'stork_lm_')
         .replace('BUILD_COL = {"L1": "L1_Jalan", "L2": "L2_Studio", "L3": "L3_Got", "L4": "L4_Penampang", "L5": "L5_Brankas", "L6": "L6_Hakim"}',
                  'BUILD_COL = {"L1": "L1_Kantor", "L2": "L2_Jalan", "L3": "L3_Rumah", "L4": "L4_Sidang", "L5": "L5_Makam"}'))
SUN_DIR_T = {"L1": (-30, -8, 38), "L2": (22, -20, 42), "L3": (30, -6, 26), "L4": (-26, -10, 36), "L5": (-10, 28, 8)}
SUN_E_T = {"L1": 3.2, "L2": 3.4, "L3": 2.0, "L4": 2.0, "L5": 2.4}
POINTS_T = {"L1": [(-1.3, 2.5, 1.3, 40)], "L3": [(0, 1.2, 4.2, 200)], "L4": [(-4, 1, 5.2, 200), (0, 1, 5.2, 200), (4, 1, 5.2, 200)]}
LM_RES_T = {"L1": 1024, "L2": 2048, "L3": 1024, "L4": 1024, "L5": 1024}
_TAIL = _TAIL.replace("SUN_DIR = {", "SUN_DIR_OLD = {").replace("SUN_E = {", "SUN_E_OLD = {").replace("POINTS = {", "POINTS_OLD = {").replace("LM_RES = {", "LM_RES_OLD = {")
_TAIL = _TAIL.replace("def bake_latar(L, outdir):", "SUN_DIR, SUN_E, POINTS, LM_RES = SUN_DIR_T, SUN_E_T, POINTS_T, LM_RES_T\n\n\ndef bake_latar(L, outdir):")
exec(compile(_TAIL, "terowongan_tail", "exec"))
