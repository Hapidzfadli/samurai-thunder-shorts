/* ================================================================== */
/* PEMERAN "PERANG KHATULISTIWA: LANGIT NUSANTARA" — fiksi sejarah     */
/* alternatif 2047. Gaya kacang + baju 3D (lapis 1) + relief (lapis 2), */
/* disetujui pengguna untuk video ini. Kepala putih khas. Tanpa lambang */
/* militer nyata. Palet: Indonesia biru tua/emas/sedikit merah-putih;   */
/* Aegis abu baja/putih dingin/merah alarm.                             */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";

const K = { build: "kacang", gaya: "kacang", baju3d: true } as Partial<RetroParams>;

/** Kapten Arga — pilot Garuda-X: baju terbang biru tua, helm hitam bergaris emas, visor */
export const ARGA: RetroParams = {
  ...K, shirt: "#1f2c4a", pants: "#1a2440", pantsFrac: 0.5, hat: "helm", hatColor: "#17171c", helmGaris: "#e8b440",
  collar: true, belt: "#121218", aksesori: ["kantongDada", "taliSilang", "benderaLengan", { jenis: "sepatuBot", warna: "#151518" }],
} as unknown as RetroParams;

/** Laksamana Raka — bunker komando: seragam biru tua bertopi pet, garis emas, kumis */
export const RAKA: RetroParams = {
  ...K, shirt: "#1c2a48", pants: "#16203a", pantsFrac: 0.42, hat: "police", hatColor: "#141c30", mustache: true,
  collar: true, buttons: true, belt: "#c89a30", badge: "#e8b440", aksesori: ["benderaLengan", { jenis: "sepatuBot", warna: "#121216" }],
} as unknown as RetroParams;

/** Komandan Hale (Aegis) — tampil sebagai hologram: seragam abu baja, topi pet, tenang & profesional */
export const HALE: RetroParams = {
  ...K, shirt: "#7c8794", pants: "#5d6772", pantsFrac: 0.42, hat: "police", hatColor: "#3d454e", collar: true, buttons: true,
  tie: "#2a3038", belt: "#2a3038",
} as unknown as RetroParams;

/** Nara — ilmuwan energi: jas lab, hijab teal, kacamata bulat */
export const NARA: RetroParams = {
  ...K, shirt: "#e9edf2", pants: "#2c3a52", pantsFrac: 0.34, hat: "hijab", hatColor: "#2a8a8c", glasses: "round", bintik: true,
  aksesori: ["jasLab", "idKantor"],
} as unknown as RetroParams;

/** kru ruang komando (operator konsol) */
export const KRU: RetroParams[] = [
  { ...K, shirt: "#263a5c", pants: "#1c2a44", hair: "side", hairColor: "#1a1412", collar: true, aksesori: ["idKantor"] },
  { ...K, shirt: "#263a5c", pants: "#1c2a44", hat: "hijab", hatColor: "#1e2e4c", collar: true, aksesori: ["idKantor"] },
  { ...K, shirt: "#2e4266", pants: "#1c2a44", hair: "cap", hairColor: "#2a1a10", collar: true, glasses: "round" },
  { ...K, shirt: "#263a5c", pants: "#1c2a44", hair: "flat", hairColor: "#141010", collar: true, bintik: true },
] as unknown as RetroParams[];

/** anak di pantai (hook) — kaos merah, celana pendek */
export const ANAK: RetroParams = {
  gaya: "kacang", baju3d: true, umur: "anak", build: "sedang", shirt: "#d83a34", pants: "#e9dfc6", pantsFrac: 0.3,
  hair: "cap", hairColor: "#1a120c", bintik: true, aksesori: ["sandal", "tasSelempang", { jenis: "syal", warna: "#c8343a" }],
} as unknown as RetroParams;

/** pilot Aegis (akhir: saling pandang saat semua mesin mati) — helm putih bergaris merah */
export const PILOT_AEGIS: RetroParams = {
  ...K, shirt: "#5a636e", pants: "#4a525c", pantsFrac: 0.5, hat: "helm", hatColor: "#dfe3e8", helmGaris: "#c8343a",
  collar: true, aksesori: ["taliSilang"],
} as unknown as RetroParams;

/** pilot Garuda lain (wingman) */
export const PILOT_GARUDA: RetroParams = { ...ARGA, helmGaris: "#d8d8d8" } as RetroParams;

/** pasukan bertahan di Jakarta (hujan): jas hujan gelap di atas seragam */
export const PASUKAN: RetroParams[] = [0, 1, 2].map((i) => ({
  ...K, shirt: ["#3c4a3a", "#34423a", "#404c3c"][i], motif: "loreng", motifWarna: "#26301f", pants: "#2c3428", pantsFrac: 0.36,
  hat: "helm", hatColor: "#3e4a36", belt: "#1c1a18", kondisi: { basah: 0.8 },
  aksesori: ["kantongDada", "taliSilang", "kantongPeluru", { jenis: "sepatuBot", warna: "#1e1c1a" }],
})) as unknown as RetroParams[];
