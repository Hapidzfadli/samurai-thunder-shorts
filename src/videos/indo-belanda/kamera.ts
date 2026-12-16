/* ================================================================== */
/* Kamera 3/4 Sinematik "Indonesia Menjajah Belanda" v2               */
/* Gaya Tank Doormat: sudut diagonal 3/4 menyapu air kanal reflektif  */
/* + langit golden hour + tokoh penuh 35-45% tinggi layar (anti-zoom) */
/*   bash scripts/qa/cek_kamera.sh indo-belanda                       */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, di } = L;
export const TOTAL: number = TIMING.total;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------------------------------------------------------------- kehadiran properti per babak */
export const koperasiOnAt = (f: number) => (f < ls(5) - 6 ? 0 : smooth((f - (ls(5) - 6)) / 14));
export const tulipOnAt = (f: number) => (f < ls(7) - 6 ? 0 : smooth((f - (ls(7) - 6)) / 14));
export const rondaOnAt = (f: number) => (f < ls(10) - 6 ? 0 : smooth((f - (ls(10) - 6)) / 14));
export const warungOnAt = (f: number) => (f < ls(11) - 6 ? 0 : smooth((f - (ls(11) - 6)) / 14));
export const demoOnAt = (f: number) => (f < ls(16) - 6 ? 0 : smooth((f - (ls(16) - 6)) / 14));

/* ---------------------------------------------------------------- posisi 3 tokoh utama (di atas dermaga paving y=0.05) */
export type Pos = { at: V3; ada: boolean };

export const laksamanaAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [-0.8, 0.29, 1.4], ada: true }; // Hook: di tepi dermaga menunjuk Kapal Jong 80m
  if (f < ls(7)) return { at: [-2.1, 0.29, 1.3], ada: true }; // S2: di sebelah papan Koperasi Rempah Nusantara
  if (f < ls(10)) return { at: [0.0, 0.29, 1.5], ada: true }; // S3: mengawasi Tanam Paksa Tulip & Keju
  if (f < ls(11)) return { at: [5.4, 0.29, 1.5], ada: true }; // S4a: melambai di depan Pos Ronda & Kincir Angin
  if (f < ls(14)) return { at: [-6.6, 0.29, 1.6], ada: true }; // S4b: mengaduk soto di Warung Pecel Lele Van Amsterdam
  return { at: [-1.35, 0.29, 1.75], ada: true }; // S5-S6: pembalikan rendang & selebrasi!
};

export const janAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [2.6, 0.29, 1.5], ada: true };
  if (f < ls(7)) return { at: [0.25, 0.29, 1.6], ada: true }; // S2: melongo lihat Kapal Jong raksasa
  if (f < ls(10)) return { at: [1.45, 0.29, 1.65], ada: true }; // S3: mencangkul bedengan bunga tulip
  if (f < ls(11)) return { at: [7.6, 0.29, 1.7], ada: true }; // S4a: di samping Pos Ronda Amsterdam
  if (f < ls(14)) return { at: lerpV([-4.8, 0.29, 2.0], [-5.6, 0.29, 1.9], smooth((f - ls(11)) / 40)), ada: true }; // S4b: ke warung beli soto
  return { at: [0.15, 0.29, 1.9], ada: true }; // S5-S6: demo resep rendang & selebrasi!
};

export const pieterAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [4.1, 0.29, 1.6], ada: true };
  if (f < ls(7)) return { at: [1.55, 0.29, 1.7], ada: true }; // S2: ikut melongo
  if (f < ls(10)) return { at: lerpV([3.5, 0.29, 1.6], [2.75, 0.29, 1.6], smooth((f - ls(9)) / 35)), ada: true }; // S3: angkut peti keju
  if (f < ls(14)) return { at: [-9.0, 0.29, 2.0], ada: true }; // S4b: ikut antre di warung Pecel Lele
  return { at: [1.55, 0.29, 1.85], ada: true }; // S5-S6: ketagihan rendang & selebrasi!
};

/* ---------------------------------------------------------------- kamera fly-through 3/4 sinematik Tank Doormat */
export const KUNCI: KunciKamera[] = [
  // 0-2 Hook (3/4 diagonal golden hour): menyapu dari sisi kanan-depan memperlihatkan Jong Jawa 80m di air reflektif vs kapal Belanda kecil!
  [0, 3.2, 2.9, 9.6, -1.6, 2.1, -4.6, 46, 5],
  [ls(1) - 4, 5.2, 2.7, 9.4, 2.8, 1.8, -4.2, 46, -4],
  [ls(2) - 4, 1.6, 2.5, 8.8, -0.4, 1.8, -2.6, 45, 0],

  // 3-6 Pendaratan & Koperasi Rempah Nusantara: sudut 3/4 diagonal memperlihatkan Jan & Pieter melongo -> meluncur ke Papan Koperasi + karung pala!
  [ls(3) + 8, 2.4, 2.3, 7.6, 0.5, 1.55, 0.4, 45, 4],
  [ls(4) + 8, 2.2, 2.1, 6.6, 0.85, 1.45, 1.2, 44, -2],
  [ls(5) + 8, -1.4, 2.2, 6.8, -3.0, 1.65, 0.1, 45, 3],
  [ls(6) + 8, -1.9, 2.1, 6.6, -2.9, 1.55, 0.2, 44, 0],

  // 7-9 Tanam Paksa Tulip & Keju: 3/4 dari kiri-depan menyapu kebun tulip 3D + peti keju Gouda + kincir angin di latar!
  [ls(7) + 8, 0.2, 2.35, 7.2, 2.1, 1.35, 0.8, 45, -4],
  [ls(8) + 8, 0.6, 2.2, 6.8, 2.2, 1.3, 0.9, 44, 2],
  [ls(9) + 8, 1.4, 2.2, 7.0, 2.6, 1.35, 0.9, 44, 0],

  // 10 Pos Ronda asli di sebelah Kincir Angin Belanda berputar (sudut hero 3/4 memperlihatkan langit golden hour!)
  [ls(10) + 10, 4.0, 2.55, 8.8, 7.5, 2.1, -0.8, 46, -5],
  [di(10, 0.85), 4.4, 2.45, 8.4, 7.3, 2.05, -0.6, 45, 0],

  // 11-13 Warung Pecel Lele Van Amsterdam (spanduk 100% utuh di tengah + kit Warung + MotorMatic + Jan datang beli soto!)
  [ls(11) + 12, -6.8, 2.35, 9.2, -7.8, 1.7, 0.5, 46, 4],
  [ls(12) + 8, -7.0, 2.25, 8.8, -7.7, 1.65, 0.6, 46, -2],
  [ls(13) + 8, -6.6, 2.2, 8.6, -7.4, 1.6, 0.8, 45, 0],

  // 14-16 Pembalikan: Pieter ketagihan rendang -> spanduk "BEBASIN RESEP RENDANG & SAMBAL!" naik di tengah dermaga!
  [ls(14) + 10, 1.8, 2.25, 7.4, 0.2, 1.55, 1.4, 45, -3],
  [ls(15) + 8, 2.0, 2.1, 6.8, 0.8, 1.5, 1.6, 44, 2],
  [ls(16) + 10, -1.2, 2.35, 7.8, 0.15, 1.75, 1.2, 45, 0],

  // 17-19 Payoff & CTA: crane-pullback epik memperlihatkan 3 tokoh + konfeti + Kapal Jong + air reflektif + Kincir Angin + langit emas!
  [ls(17) + 10, -1.0, 2.7, 9.2, 0.2, 1.9, 0.0, 46, 3],
  [ls(18) + 8, -0.4, 3.0, 10.2, 0.2, 2.0, -1.0, 46, 0],
  [TOTAL, 0.0, 3.2, 10.8, 0.2, 2.1, -1.5, 46, 0],
];

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** SEMUA penghalang dunia nyata didaftarkan untuk QA kamera ketat */
export const halangan = (f: number): Halangan[] => {
  const l = laksamanaAt(f);
  const j = janAt(f);
  const p = pieterAt(f);
  const out: Halangan[] = [
    { nama: "kapal jong", bentuk: "kotak", min: [-8.0, 0, -8.2], max: [2.8, 7.8, -4.2] },
    { nama: "kapal belanda", bentuk: "kotak", min: [2.5, 0, -6.8], max: [6.7, 3.8, -4.4] },
    { nama: "kincir angin", bentuk: "kotak", min: [8.0, 0, -5.6], max: [12.8, 8.2, -0.8] },
    { nama: "papan koperasi", bentuk: "kotak", min: [-4.9, 0, -0.8], max: [-1.9, 2.7, 0.6] },
    { nama: "pos ronda", bentuk: "kotak", min: [5.5, 0, -1.4], max: [8.4, 3.3, 1.4] },
    { nama: "warung pecel", bentuk: "kotak", min: [-10.8, 0, -1.4], max: [-5.6, 3.0, 1.8] },
    { nama: "kebun tulip", bentuk: "kotak", min: [0.3, 0, -0.6], max: [4.6, 1.8, 1.4] },
    { nama: "lampu kiri", bentuk: "kotak", min: [-5.5, 0, -1.5], max: [-4.9, 5.2, -1.0] },
    { nama: "lampu kanan", bentuk: "kotak", min: [4.1, 0, -1.5], max: [4.7, 5.2, -1.0] },
  ];
  if (l.ada) out.push(halanganTokoh("Laksamana", l.at, 1.68));
  if (j.ada) out.push(halanganTokoh("Jan", j.at, 1.66));
  if (p.ada) out.push(halanganTokoh("Pieter", p.at, 1.64));
  return out;
};
