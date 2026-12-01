"""Latar "Kurir Paket Terakhir" -> GLB untuk Remotion. L1 gudang ekspedisi + tangga, L2 gang, L3 pasar, L4 kolam + tiang listrik, L5 teras rumah.
  blender -b -noaudio --python scripts/build_kurir_glb.py -- public/models/kurir.glb [L1,L2]
  BAKE=1 BAKE_SAMPLES=128 blender -b -noaudio --python scripts/build_kurir_glb.py -- public/models/kurir.glb
Koordinat Blender -> Three.js: X=X, Y(tinggi)=Z, Z=-Y. OX: L1 0, L2 400, L3 800, L4 1200, L5 1600. Ruang terbuka ke -Y."""
import os, sys, math, random

_HERE = os.path.dirname(os.path.abspath(__file__))
_SRC = open(os.path.join(_HERE, "build_terowongan_glb.py")).read()
_A = _SRC.index("# ====================================================================== L1 ")
_B = _SRC.index("def merge_for_export():")
exec(compile(_SRC[:_A], "terowongan_helpers", "exec"))
_TAIL = _SRC[_B:]

TEXK = os.path.join(ROOT, "blender", "tex_kurir")


def TIMGK(f):
    im = bpy.data.images.load(os.path.join(TEXK, f + ".png"))
    im.pack()
    return im


TMK = lambda name, f, uv=1.0, rough=0.85, metal=0.0: M(name, (1, 1, 1), roughness=rough, metallic=metal, image=TIMGK(f), uv_scale=uv)
TMK("Keramik_Teras", "keramik_teras", 0.3, 0.4)
TMK("Paving", "paving", 0.25, 0.9)
TMK("Seng", "seng", 0.4, 0.5, 0.3)
TMK("Air_Kolam", "air_kolam", 0.2, 0.15)
TMK("Poster_Kurir", "poster_kurir", 1.0, 0.7)
TMK("Tembok_Cat", "tembok_cat", 0.3, 0.9)
TMK("Tembok_Hijau", "tembok_hijau", 0.3, 0.9)
TMK("Tembok_Biru", "tembok_biru", 0.3, 0.9)
for nm in ("ekspedisi", "warung", "pasar", "beras", "rumah", "kolam", "bayar"):
    TMK("Tanda_" + nm.capitalize(), "tanda_" + nm, 1.0, 0.5)
for nm, col, kw in [
    ("Langit_Biru", "#8ab8e8", dict(roughness=1.0)), ("Karet_Hitam", "#18181a", dict(roughness=0.8)),
    ("Kardus", "#c8a070", dict(roughness=0.9)), ("Selotip", "#e8d8a8", dict(roughness=0.5)), ("Rumput_K", "#5a8a3a", dict(roughness=1.0)),
    ("Galon_Biru", "#4a8ac8", dict(roughness=0.2)), ("Karung_Putih", "#e8e0c8", dict(roughness=1.0)), ("Beras", "#f4f0e4", dict(roughness=1.0)),
    ("Sayur_Hijau", "#4a9a3a", dict(roughness=0.9)), ("Sayur_Merah", "#c8302a", dict(roughness=0.9)), ("Becak_Merah", "#b8302a", dict(roughness=0.5)),
    ("Becak_Kuning", "#e8b83a", dict(roughness=0.5)), ("Kabel", "#1a1a1e", dict(roughness=0.6)), ("Pagar_Hijau", "#2a6a3a", dict(roughness=0.6, metallic=0.3)),
    ("Sepeda_Biru", "#2a5a9a", dict(roughness=0.4, metallic=0.4)), ("Rotan", "#b88a4a", dict(roughness=0.9)), ("Keset", "#8a5a3a", dict(roughness=1.0)),
    ("Lampu_Teras", "#fff0d0", dict(roughness=0.3, emission=lin("#ffe0a0"), emission_strength=5.0)), ("Batu_Kolam", "#8a8a84", dict(roughness=0.95)),
    ("Daun_K", "#3e7a34", dict(roughness=0.9)), ("Bunga_Pink", "#e870a0", dict(roughness=0.9)), ("Jemuran_Kain", "#f0e8d8", dict(roughness=1.0)),
    ("Jemuran_Merah", "#c84a3a", dict(roughness=1.0)), ("Jemuran_Biru", "#4a7ac8", dict(roughness=1.0)),
]:
    M(nm, lin(col), **kw)


def BOXPKT(name, x, y, z, col, s=0.4):
    B(name, (x, y, z + s / 2), (s, s, s), "Kardus", col, bevel=0.01)
    B(name + "_tape", (x, y, z + s + 0.003), (s * 0.18, s, 0.01), "Selotip", col)


def STAIRS(name, x, y_top, z_top, w, n, rise, run, col):
    for k in range(n):
        B(f"{name}{k}", (x, y_top - run * (k + 0.5), z_top - rise * (k + 1) + rise / 2), (w, run, rise), "Beton", col, uv=0.3)


def KARUNG(name, x, y, z, col, s=1.0):
    B(name, (x, y, z + 0.3 * s), (0.5 * s, 0.35 * s, 0.6 * s), "Karung_Putih", col, bevel=0.06)


def GALON(name, x, y, z, col):
    CY(name, (x, y, z + 0.25), 0.18, 0.5, "Galon_Biru", col, segs=14)
    CY(name + "_leher", (x, y, z + 0.55), 0.07, 0.12, "Galon_Biru", col, segs=10)


def POLE(name, x, y, h, col):
    CY(name, (x, y, h / 2), 0.1, h, "Kayu_Tua", col, segs=8)
    B(name + "_palang", (x, y, h - 0.4), (1.4, 0.1, 0.1), "Kayu_Tua", col)


def BECAK(name, x, y, col, rot=0.0):
    B(name + "_alas", (x, y, 0.55), (1.0, 1.7, 0.1), "Becak_Merah", col, rot=(0, 0, rot))
    B(name + "_sandar", (x, y + 0.5, 0.95), (0.9, 0.1, 0.7), "Becak_Merah", col, rot=(0, 0, rot))
    B(name + "_atap", (x, y + 0.1, 1.55), (1.1, 1.2, 0.08), "Becak_Kuning", col, rot=(0, 0, rot))
    for sx in (-1, 1):
        CY(f"{name}_roda{sx}", (x + sx * 0.55, y + 0.2, 0.32), 0.32, 0.05, "Besi_Hitam", col, rot=(0, PI / 2, rot), segs=16)
    CY(name + "_roda_d", (x, y - 1.0, 0.28), 0.28, 0.05, "Besi_Hitam", col, rot=(0, PI / 2, rot), segs=16)
    B(name + "_jok", (x, y - 0.9, 0.7), (0.3, 0.5, 0.08), "Kulit", col)


# ====================================================================== L1 · gudang ekspedisi + tangga
def build_L1(ox):
    c = "L1_Gudang"
    r = random.Random(11)
    B("LantaiG", (ox, 0, -0.1), (22, 16, 0.2), "Paving", c, uv=0.25)
    B("DindingBlkG", (ox, 6.0, 3.0), (22, 0.4, 6.0), "Tembok_Cat", c, uv=0.3)
    B("DindingKiriG", (ox - 10.8, 0, 3.0), (0.4, 16, 6.0), "Seng", c, uv=0.3)
    B("DindingKananG", (ox + 10.8, 0, 3.0), (0.4, 16, 6.0), "Tembok_Cat", c, uv=0.3)
    # peron atas + tangga panjang turun ke -Y
    B("PeronAtas", (ox, 4.2, 3.4), (22, 3.6, 0.4), "Beton", c, uv=0.3)
    STAIRS("Tangga", ox, 2.4, 3.6, 5.0, 12, 0.3, 0.5, c)
    for sx in (-1, 1):
        B(f"PegangTangga{sx}", (ox + sx * 2.6, -0.3, 2.3), (0.08, 6.4, 0.08), "Pagar_Hijau", c, rot=(0.5, 0, 0))
        for k in range(7):
            CY(f"TiangPegang{sx}{k}", (ox + sx * 2.6, 2.2 - k * 0.9, 1.6 + (3 - k) * 0.0 - k * 0.04 + 0.7 - k * 0.2), 0.03, 1.0, "Pagar_Hijau", c, segs=6)
    # fasad ekspedisi di belakang peron
    B("TandaEkspedisi", (ox, 5.78, 5.0), (7.0, 0.1, 1.1), "Tanda_Ekspedisi", c) if False else Q("TandaEkspedisi", (ox, 5.76, 5.0), 7.0, 1.1, "-Y", "Tanda_Ekspedisi", c)
    B("PintuGulung", (ox - 5.0, 5.78, 5.2), (5.0, 0.12, 3.0), "Seng", c, uv=0.3) if False else None
    B("PintuGulungBlk", (ox - 5.2, 5.74, 5.4), (4.2, 0.1, 3.4), "Seng", c, uv=0.3)
    B("PintuKantor", (ox + 4.4, 5.74, 5.0), (1.4, 0.1, 2.6), "Kayu_Tua", c)
    Q("PosterKurir", (ox + 7.2, 5.76, 5.1), 1.4, 2.1, "-Y", "Poster_Kurir", c)
    for k in range(3):
        WIN(f"JendelaG{k}", ox - 8.0 + k * 3.0, 5.8, 6.6, 1.1, 1.0, c, shutter="Jendela_Biru")
    # tumpukan paket, troli, rak
    for k in range(14):
        BOXPKT(f"PaketPeron{k}", ox - 9.0 + (k % 7) * 0.5 + r.uniform(-0.05, 0.05), 5.2 - (k // 7) * 0.5, 3.6, c, s=r.uniform(0.35, 0.5))
    B("TroliPaket", (ox + 6.5, 4.0, 3.9), (1.2, 0.8, 0.08), "Krom", c)
    BOXPKT("PaketTroli", ox + 6.5, 4.0, 3.95, c, s=0.5)
    for sx in (-1, 1):
        CY(f"RodaTroli{sx}", (ox + 6.5 + sx * 0.5, 4.0, 3.65), 0.1, 0.04, "Besi_Hitam", c, rot=(0, PI / 2, 0), segs=10)
    for k in range(2):
        B(f"RakG{k}", (ox + 9.4, 4.8, 4.3 + k * 1.0), (1.2, 0.8, 0.06), "Krom", c)
    # lantai bawah: motor kurir, tong, pot
    B("MotorBadan", (ox - 7.0, -1.5, 0.7), (0.5, 1.6, 0.5), "Becak_Kuning", c, bevel=0.1)
    for sy in (-1, 1):
        CY(f"MotorRoda{sy}", (ox - 7.0, -1.5 + sy * 0.7, 0.3), 0.3, 0.1, "Besi_Hitam", c, rot=(0, PI / 2, 0), segs=14)
    B("BoxMotor", (ox - 7.0, -2.2, 1.1), (0.5, 0.5, 0.45), "Poster_Kurir" if False else "Becak_Merah", c)
    for k in range(2):
        CY(f"TongG{k}", (ox + 8.0 + k * 0.7, -1.0, 0.45), 0.3, 0.9, "Besi_Hitam", c, segs=12)
    PLANT("TanamanG", ox + 8.6, 3.0, 3.6, c, s=1.2, seed=4)
    B("BenderaMerah", (ox - 1.0, 5.6, 6.6), (0.3, 0.04, 0.9), "Bendera_Merah", c)
    B("LangitG", (ox, 60, 20), (200, 1, 80), "Langit_Biru", "Langit")


# ====================================================================== L2 · gang perkampungan
def build_L2(ox):
    c = "L2_Gang"
    r = random.Random(22)
    B("JalanGang", (ox, 0, -0.1), (60, 12, 0.2), "Paving", c, uv=0.25)
    B("SelokanGang", (ox, -5.6, -0.15), (60, 0.8, 0.2), "Beton", c)
    mats = ["Tembok_Cat", "Tembok_Hijau", "Bata_Merah", "Tembok_Biru", "Tembok_Cat"]
    for k in range(6):
        x = ox - 14 + k * 5.6
        B(f"RumahG{k}", (x, 11.0, 3.2), (5.4, 6.0, 6.4), mats[k % 5], c, uv=0.3)
        B(f"AtapSeng{k}", (x, 8.6, 6.6), (5.8, 3.6, 0.15), "Seng", c, rot=(-0.35, 0, 0), uv=0.3)
        B(f"PintuG{k}", (x - 1.1, 7.98, 1.2), (1.0, 0.1, 2.4), "Kayu_Tua", c)
        WIN(f"JendelaGang{k}", x + 1.2, 8.0, 2.4, 1.0, 1.1, c, shutter="Jendela_Hijau")
        B(f"TeratasG{k}", (x, 7.6, 0.1), (5.0, 0.9, 0.2), "Beton", c)
    # warung
    B("WarungKios", (ox + 3.0, 7.2, 1.2), (3.2, 1.4, 2.4), "Kayu_Penyangga", c)
    Q("TandaWarung", (ox + 3.0, 6.46, 2.7), 3.0, 0.7, "-Y", "Tanda_Warung", c)
    B("TendaWarung", (ox + 3.0, 6.3, 2.5), (3.4, 1.2, 0.08), "Tenda_Merah", c, rot=(0.2, 0, 0))
    for k in range(8):
        B(f"DagangWarung{k}", (ox + 1.9 + (k % 4) * 0.6, 6.55, 1.0 + (k // 4) * 0.5), (0.4, 0.25, 0.4), ("Sayur_Merah", "Sayur_Hijau", "Kardus", "Galon_Biru")[k % 4], c)
    # jemuran melintang (kain warna-warni) antar rumah & tiang
    for k in range(3):
        POLE(f"TiangJemur{k}", ox - 10 + k * 10, -3.0, 5.0, c)
    B("TaliJemur1", (ox, 2.5, 4.6), (30, 0.02, 0.02), "Kabel", c, rot=(0, 0, 0))
    for k in range(10):
        B(f"KainJemur{k}", (ox - 12 + k * 2.7, 2.5, 4.2), (0.7, 0.03, 0.8), ("Jemuran_Kain", "Jemuran_Merah", "Jemuran_Biru")[k % 3], c, rot=(0, 0, r.uniform(-0.1, 0.1)))
    # becak parkir, rumah anjing, tong, pot
    BECAK("BecakParkir", ox - 4.0, 5.0, c, rot=0.1)
    B("RumahAnjing", (ox + 9.0, 6.0, 0.4), (1.1, 1.0, 0.8), "Kayu_Penyangga", c)
    B("AtapAnjing", (ox + 9.0, 6.0, 0.95), (1.3, 1.2, 0.1), "Seng", c, rot=(0.2, 0, 0))
    for k in range(3):
        CY(f"TongGang{k}", (ox - 8.0 + k * 0.7, 7.2, 0.45), 0.3, 0.9, "Besi_Hitam", c, segs=12)
    for k in range(5):
        PLANT(f"PotG{k}", ox - 11.5 + k * 6.0, 7.4, 0.2, c, s=0.9, seed=k)
    for k in range(6):
        BOXPKT(f"PaketGang{k}", ox - 6.0 + k * 3.2, 7.5, 0.2, c, s=0.35)
    B("LangitGang", (ox, 80, 25), (300, 1, 100), "Langit_Biru", "Langit")


# ====================================================================== L3 · pinggir pasar
def build_L3(ox):
    c = "L3_Pasar"
    r = random.Random(33)
    B("JalanPasar", (ox, 0, -0.1), (60, 14, 0.2), "Beton", c, uv=0.3)
    B("TrotoarPasar", (ox, 8.5, 0.08), (60, 3.0, 0.36), "Paving", c, uv=0.25)
    # los pasar dengan atap seng
    B("LosPasar", (ox, 12.5, 3.5), (40, 5.0, 7.0), "Tembok_Cat", c, uv=0.3)
    B("AtapLos", (ox, 9.5, 5.6), (30, 5.0, 0.15), "Seng", c, rot=(-0.25, 0, 0), uv=0.3)
    Q("TandaPasar", (ox - 4.0, 9.98, 5.8), 4.2, 0.9, "-Y", "Tanda_Pasar", c)
    # kios beras Bu Haji
    B("KiosBeras", (ox + 3.0, 10.3, 1.2), (4.6, 1.6, 2.4), "Kayu_Penyangga", c)
    Q("TandaBeras", (ox + 3.0, 9.46, 2.8), 4.0, 0.7, "-Y", "Tanda_Beras", c)
    B("TendaBeras", (ox + 3.0, 9.1, 2.6), (5.0, 1.6, 0.08), "Tenda_Merah", c, rot=(0.2, 0, 0))
    for k in range(10):
        KARUNG(f"KarungBeras{k}", ox + 1.6 + (k % 5) * 0.62, 9.5 - (k // 5) * 0.4, 0.2 + (k // 5) * 0.62, c)
    B("TimbanganB", (ox + 4.8, 9.4, 0.7), (0.5, 0.4, 0.5), "Krom", c)
    # lapak sayur
    for k in range(3):
        B(f"MejaSayur{k}", (ox - 9.0 + k * 2.2, 8.9, 0.45), (1.8, 0.9, 0.9), "Kayu_Tua", c)
        for j in range(5):
            BALL(f"Sayur{k}{j}", (ox - 9.6 + k * 2.2 + j * 0.3, 8.9, 1.0), 0.14, ("Sayur_Hijau", "Sayur_Merah", "Daun_K")[(j + k) % 3], c, jit=0.2, seed=k * 5 + j, sub=1)
    B("TendaSayur", (ox - 7.8, 8.4, 2.6), (6.8, 1.6, 0.08), "Tenda_Putih", c, rot=(0.2, 0, 0))
    # tumpukan galon dan gerobak galon
    Q("TandaGalon", (ox + 11.0, 9.98, 3.2), 2.6, 0.8, "-Y", "Tanda_Bayar", c)
    for k in range(9):
        GALON(f"GalonTumpuk{k}", ox + 10.0 + (k % 3) * 0.5, 9.6 - (k // 3) * 0.1, (k // 3) * 0.55 + 0.0, c)
    B("GerobakGalon", (ox - 2.0, 6.4, 0.5), (1.8, 0.9, 0.12), "Kayu_Tua", c)
    for sx in (-1, 1):
        CY(f"RodaGerobak{sx}", (ox - 2.0 + sx * 0.8, 6.4, 0.3), 0.3, 0.06, "Besi_Hitam", c, rot=(0, PI / 2, 0), segs=14)
    for k in range(6):
        GALON(f"GalonGerobak{k}", ox - 2.6 + (k % 3) * 0.55, 6.4 + (k // 3 - 0.5) * 0.4, 0.55, c)
    # tiang, bendera, kabel, kardus, ember
    POLE("TiangPasar", ox - 12.5, 6.8, 6.0, c)
    B("KabelPasar", (ox - 6, 6.8, 5.8), (14, 0.02, 0.02), "Kabel", c)
    for k in range(4):
        CY(f"EmberP{k}", (ox + 6.5 + k * 0.5, 7.0, 0.25), 0.22, 0.5, "Tabung_Merah", c, segs=10)
    for k in range(4):
        FLAG(f"BenderaP{k}", ox - 13 + k * 8, 8.2, 5.0, c, size=0.6)
    B("LangitPasar", (ox, 80, 25), (300, 1, 100), "Langit_Biru", "Langit")


# ====================================================================== L4 · kolam ikan + tiang listrik
def build_L4(ox):
    c = "L4_Kolam"
    r = random.Random(44)
    B("RumputKolam", (ox, 10, -0.15), (80, 50, 0.3), "Rumput_K", c, uv=0.08)
    B("JalanSetapakK", (ox, -3, -0.1), (60, 4.0, 0.12), "Paving", c, uv=0.25)
    # kolam: dasar, air, tepi batu
    B("DasarKolam", (ox, 5.0, -0.6), (9.0, 7.0, 0.1), "Beton", c)
    B("AirKolam", (ox, 5.0, 0.0), (8.4, 6.4, 0.05), "Air_Kolam", c, uv=0.2)
    for sx in (-1, 1):
        B(f"TepiKolamX{sx}", (ox + sx * 4.5, 5.0, 0.15), (0.6, 7.6, 0.45), "Batu_Kolam", c, bevel=0.05)
    for sy in (-1, 1):
        B(f"TepiKolamY{sy}", (ox, 5.0 + sy * 3.7, 0.15), (9.6, 0.6, 0.45), "Batu_Kolam", c, bevel=0.05)
    Q("TandaKolam", (ox - 3.0, 0.9, 1.4), 2.4, 0.7, "-Y", "Tanda_Kolam", c)
    B("TiangTandaKolam", (ox - 3.0, 1.0, 0.7), (0.08, 0.08, 1.4), "Kayu_Tua", c)
    for k in range(6):
        B(f"LeleBayang{k}", (ox - 2.5 + k * 1.0 + r.uniform(-0.2, 0.2), 4.5 + r.uniform(-1.5, 1.5), -0.05), (0.5, 0.18, 0.03), "Besi_Hitam", c, rot=(0, 0, r.uniform(0, 6)))
    for k in range(5):
        BALL(f"Teratai{k}", (ox - 3 + k * 1.5, 4 + (k % 2) * 1.2, 0.04), 0.35, "Daun_K", c, scale=(1, 1, 0.1), sub=1)
    # tiang listrik tinggi + kabel + trafo
    POLE("TiangListrik", ox + 7.0, 1.0, 9.0, c)
    B("TiangListrikPalang2", (ox + 7.0, 1.0, 7.0), (1.6, 0.1, 0.1), "Kayu_Tua", c)
    B("KabelListrik1", (ox - 5, 1.0, 8.6), (24, 0.03, 0.03), "Kabel", c)
    B("KabelListrik2", (ox - 5, 1.0, 7.0), (24, 0.03, 0.03), "Kabel", c)
    CY("Trafo", (ox + 7.6, 1.0, 7.8), 0.4, 0.9, "Baja_Gelap", c, segs=12)
    # pagar, bangku, pohon, semak, burung hantu patung
    for k in range(14):
        B(f"PagarK{k}", (ox - 12 + k * 1.8, 14.0, 0.7), (0.12, 0.12, 1.4), "Pagar_Hijau", c)
    B("PagarKAtas", (ox, 14.0, 1.3), (26, 0.1, 0.1), "Pagar_Hijau", c)
    B("BangkuK", (ox - 8.0, 3.0, 0.45), (1.6, 0.5, 0.08), "Kayu_Penyangga", c)
    B("BangkuKSandar", (ox - 8.0, 3.25, 0.75), (1.6, 0.06, 0.5), "Kayu_Penyangga", c)
    for k, (x, y) in enumerate(((-10, 10), (11, 11), (-4, 16), (4, 18))):
        CY(f"BatangK{k}", (ox + x, y, 3.0), 0.3, 6.0, "Batang_Palem", c, segs=10)
        for j in range(5):
            BALL(f"DaunK{k}{j}", (ox + x + r.uniform(-1.4, 1.4), y + r.uniform(-1, 1), 6.2 + r.uniform(-0.4, 1.4)), 2.0, "Pohon_Daun" if False else "Daun_K", c, jit=0.25, seed=k * 7 + j, sub=2)
    for k in range(6):
        BALL(f"SemakK{k}", (ox - 11 + k * 4.5, 12.5, 0.4), 0.7, "Daun_K", c, scale=(1.3, 0.9, 0.8), jit=0.2, seed=k, sub=1)
        BALL(f"BungaK{k}", (ox - 11 + k * 4.5 + 0.3, 12.2, 0.9), 0.12, "Bunga_Pink", c, sub=1)
    B("LangitKolam", (ox, 90, 30), (300, 1, 100), "Langit_Biru", "Langit")


# ====================================================================== L5 · teras rumah Bu Tina
def build_L5(ox):
    c = "L5_Teras"
    B("HalamanT", (ox, -3.0, -0.1), (30, 10, 0.2), "Paving", c, uv=0.25)
    B("TerasLantai", (ox, 2.0, 0.1), (11, 5.0, 0.3), "Keramik_Teras", c, uv=0.3)
    B("TembokRumah", (ox, 5.0, 3.0), (11, 0.4, 6.0), "Tembok_Hijau", c, uv=0.3)
    B("TembokRumahKiri", (ox - 5.5, 2.5, 3.0), (0.4, 5.4, 6.0), "Tembok_Hijau", c, uv=0.3)
    B("TembokRumahKanan", (ox + 5.5, 2.5, 3.0), (0.4, 5.4, 6.0), "Tembok_Hijau", c, uv=0.3)
    B("AtapTeras", (ox, 2.4, 4.6), (12, 6.0, 0.25), "Atap_Genteng", c)
    for sx in (-1, 1):
        CY(f"TiangTeras{sx}", (ox + sx * 4.8, -0.4, 2.4), 0.14, 4.4, "Kusen_Putih", c, segs=10)
    B("PintuRumah", (ox, 4.78, 1.4), (1.6, 0.12, 2.6), "Kayu_Tua", c)
    Q("NomorRumah", (ox + 1.9, 4.74, 3.3), 0.9, 0.5, "-Y", "Tanda_Rumah", c)
    for sx in (-1, 1):
        WIN(f"JendelaT{sx}", ox + sx * 3.3, 4.8, 2.4, 1.4, 1.5, c, shutter="Jendela_Hijau")
    B("Keset", (ox, 4.0, 0.27), (1.4, 0.8, 0.04), "Keset", c)
    B("LampuTeras", (ox - 1.6, 4.5, 3.8), (0.4, 0.3, 0.4), "Lampu_Teras", c)
    # kursi rotan + meja, sepeda, pot, rak sepatu
    CHAIR("KursiRotan1", ox - 3.2, 2.2, 0.25, c, mat="Rotan", face=-1)
    CHAIR("KursiRotan2", ox - 2.2, 2.4, 0.25, c, mat="Rotan", face=-1)
    TABLE("MejaRotan", ox - 2.7, 3.0, 0.25, 1.2, 0.7, 0.5, "Rotan", c)
    for sy in (-1, 1):
        CY(f"RodaSepeda{sy}", (ox + 3.6, 0.8 + sy * 0.6, 0.5), 0.36, 0.05, "Besi_Hitam", c, rot=(0, PI / 2, 0), segs=16)
    B("RangkaSepeda", (ox + 3.6, 0.8, 0.8), (0.08, 1.4, 0.08), "Sepeda_Biru", c, rot=(0.2, 0, 0))
    for k in range(4):
        PLANT(f"PotT{k}", ox - 4.7 + k * 3.1, 0.5, 0.25, c, s=1.1, seed=k)
    B("RakSepatu", (ox + 4.6, 3.6, 0.7), (0.9, 0.5, 0.8), "Kayu_Penyangga", c)
    for k in range(5):
        B(f"Sandal{k}", (ox + 4.4 + (k % 3) * 0.2, 3.5, 0.37 + (k // 3) * 0.35), (0.15, 0.25, 0.04), "Karet_Hitam" if False else "Bendera_Merah", c, rot=(0, 0, k))
    # pagar rumah + gerbang terbuka di depan
    for k in range(10):
        B(f"PagarT{k}", (ox - 9.0 + k * 2.0, -6.0, 0.6), (0.1, 0.1, 1.2), "Pagar_Hijau", c)
    B("PagarTAtas", (ox, -6.0, 1.1), (20, 0.08, 0.08), "Pagar_Hijau", c)
    B("PagarTBawah", (ox, -6.0, 0.3), (20, 0.08, 0.08), "Pagar_Hijau", c)
    B("LangitTeras", (ox, 60, 20), (200, 1, 80), "Langit_Biru", "Langit")
    BOXPKT("PaketBaru", ox - 3.0, 3.0, 0.75, c, s=0.3)


OX = {"L1": 0, "L2": 400, "L3": 800, "L4": 1200, "L5": 1600}
BUILD = {"L1": build_L1, "L2": build_L2, "L3": build_L3, "L4": build_L4, "L5": build_L5}
for k, fn in BUILD.items():
    if ONLY and k not in ONLY:
        continue
    fn(OX[k])
    print("selesai", k, flush=True)

_TAIL = (_TAIL.replace('terowongan_lm_', 'kurir_lm_')
         .replace('BUILD_COL = {"L1": "L1_Jalan", "L2": "L2_Studio", "L3": "L3_Got", "L4": "L4_Penampang", "L5": "L5_Brankas", "L6": "L6_Hakim"}',
                  'BUILD_COL = {"L1": "L1_Gudang", "L2": "L2_Gang", "L3": "L3_Pasar", "L4": "L4_Kolam", "L5": "L5_Teras"}'))
SUN_DIR_T = {"L1": (24, -14, 40), "L2": (22, -20, 42), "L3": (-20, -18, 40), "L4": (24, -10, 44), "L5": (-26, -14, 36)}
SUN_E_T = {"L1": 3.4, "L2": 3.4, "L3": 3.2, "L4": 3.6, "L5": 3.0}
POINTS_T = {"L5": [(-1.6, 4.0, 3.5, 60)]}
LM_RES_T = {"L1": 2048, "L2": 2048, "L3": 2048, "L4": 1024, "L5": 1024}
_TAIL = _TAIL.replace("SUN_DIR = {", "SUN_DIR_OLD = {").replace("SUN_E = {", "SUN_E_OLD = {").replace("POINTS = {", "POINTS_OLD = {").replace("LM_RES = {", "LM_RES_OLD = {")
_TAIL = _TAIL.replace("def bake_latar(L, outdir):", "SUN_DIR, SUN_E, POINTS, LM_RES = SUN_DIR_T, SUN_E_T, POINTS_T, LM_RES_T\n\n\ndef bake_latar(L, outdir):")
exec(compile(_TAIL, "terowongan_tail", "exec"))
