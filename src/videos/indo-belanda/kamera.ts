/* ================================================================== */
/* Kamera & tata letak "Indonesia Menjajah Belanda" — ANTI-ZOOM!      */
/*   bash scripts/qa/cek_kamera.sh indo-belanda                       */
/* FOV 44–48 & jarak kamera 5.6–11.2 m di ruang terbuka dermaga       */
/* (z >= 5.6) agar semua tokoh & landmark 100% utuh dan anti-nyangkut */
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
export const jongHadirAt = (f: number) => (f < ls(3) ? 1 : 1);
export const koperasiOnAt = (f: number) => (f < ls(5) - 6 ? 0 : smooth((f - (ls(5) - 6)) / 14));
export const tulipOnAt = (f: number) => (f < ls(7) - 6 ? 0 : smooth((f - (ls(7) - 6)) / 14));
export const rondaOnAt = (f: number) => (f < ls(10) - 6 ? 0 : smooth((f - (ls(10) - 6)) / 14));
export const warungOnAt = (f: number) => (f < ls(11) - 6 ? 0 : smooth((f - (ls(11) - 6)) / 14));
export const demoOnAt = (f: number) => (f < ls(16) - 6 ? 0 : smooth((f - (ls(16) - 6)) / 14));

/* ---------------------------------------------------------------- posisi 3 tokoh utama (utuh di bingkai 9:16!) */
export type Pos = { at: V3; ada: boolean };

export const laksamanaAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [-0.8, 0.04, 1.8], ada: true }; // Hook: menunjuk Kapal Jong raksasa
  if (f < ls(7)) return { at: [-2.1, 0.04, 1.5], ada: true }; // S2: di sebelah papan Koperasi Rempah Nusantara
  if (f < ls(10)) return { at: [-0.4, 0.04, 1.6], ada: true }; // S3: mengawasi Tanam Paksa Tulip & Keju
  if (f < ls(11)) return { at: [3.8, 0.04, 1.6], ada: true }; // S4a: melambai di depan Pos Ronda & Kincir Angin
  if (f < ls(14)) return { at: [-5.3, 0.04, 1.7], ada: true }; // S4b: mengaduk wajan di Warung Pecel Lele Van Amsterdam
  return { at: [-1.4, 0.04, 1.7], ada: true }; // S5-S6: pembalikan rendang & payoff selebrasi!
};

export const janAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [2.2, 0.04, 1.9], ada: true };
  if (f < ls(7)) return { at: [0.3, 0.04, 1.8], ada: true }; // S2: melongo lihat Kapal Jong
  if (f < ls(10)) return { at: [1.1, 0.04, 1.8], ada: true }; // S3: mencangkul kebun tulip
  if (f < ls(11)) return { at: [5.9, 0.04, 1.8], ada: true }; // S4a: di samping Pos Ronda
  if (f < ls(14)) return { at: lerpV([-2.6, 0.04, 2.0], [-3.7, 0.04, 2.0], smooth((f - ls(11)) / 40)), ada: true }; // S4b: datang ke Warung Pecel Lele beli soto
  return { at: [0.1, 0.04, 1.9], ada: true }; // S5-S6: demo resep rendang & selebrasi!
};

export const pieterAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [3.6, 0.04, 2.0], ada: true };
  if (f < ls(7)) return { at: [1.6, 0.04, 1.85], ada: true }; // S2: ikut melongo lihat kapal setinggi gedung
  if (f < ls(10)) return { at: lerpV([3.0, 0.04, 1.75], [2.2, 0.04, 1.75], smooth((f - ls(9)) / 35)), ada: true }; // S3: angkut peti keju ke Batavia
  if (f < ls(14)) return { at: [-6.7, 0.04, 1.9], ada: true }; // S4b: ikut antre di warung Pecel Lele
  return { at: [1.5, 0.04, 1.9], ada: true }; // S5-S6: mengunyah rendang ketagihan & selebrasi!
};

/* ---------------------------------------------------------------- kamera fly-through WIDE & MEDIUM anti-zoom */
export const KUNCI: KunciKamera[] = [
  // 0-2 Hook: wide epik memperlihatkan Kapal Jong Raksasa (kiri) vs Kapal Belanda Kecil (kanan) + Laksamana!
  [0, -1.2, 2.6, 10.6, -1.2, 2.1, -3.5, 48, 3],
  [ls(1) - 4, 2.2, 2.5, 10.2, 2.8, 1.8, -3.5, 48, -3],
  [ls(2) - 4, 0.8, 2.4, 9.8, 0.5, 1.7, -2.5, 46, 0],

  // 3-6 Pendaratan & Koperasi Rempah Nusantara: wide-medium bersih kapal Jong + Jan/Pieter melongo + papan Koperasi!
  [ls(3) + 8, 0.6, 2.2, 8.8, 0.4, 1.5, 0.2, 46, 4],
  [ls(4) + 8, 1.1, 1.9, 7.4, 0.9, 1.35, 1.2, 46, -2],
  [ls(5) + 8, -2.8, 2.0, 7.2, -2.8, 1.55, 0.2, 46, 2],
  [ls(6) + 8, -2.4, 1.95, 7.0, -2.4, 1.45, 0.4, 46, 0],

  // 7-9 Tanam Paksa Tulip & Keju: geser mulus ke kebun tulip + peti keju "KE BATAVIA" + Jan mencangkul + Pieter angkut peti!
  [ls(7) + 8, 1.5, 2.0, 7.8, 1.5, 1.2, 1.1, 46, -3],
  [ls(8) + 8, 1.7, 1.9, 7.4, 1.7, 1.15, 1.2, 46, 2],
  [ls(9) + 8, 2.1, 1.9, 7.6, 2.1, 1.2, 1.2, 46, 0],

  // 10 Pos Ronda di sebelah Kincir Angin Belanda yang berputar!
  [ls(10) + 10, 5.4, 2.35, 8.8, 5.8, 1.85, -0.5, 48, -4],
  [di(10, 0.85), 5.2, 2.30, 8.6, 5.6, 1.80, -0.5, 46, 0],

  // 11-13 Warung Pecel Lele Van Amsterdam + spanduk kuning-merah UTUH di tengah + Jan beli soto!
  [ls(11) + 12, -5.4, 2.05, 8.2, -5.4, 1.45, 0.7, 46, 3],
  [ls(12) + 8, -5.3, 2.0, 8.0, -5.3, 1.42, 0.8, 46, -2],
  [ls(13) + 8, -5.1, 2.0, 8.0, -5.1, 1.38, 1.0, 46, 0],

  // 14-16 Pembalikan: Pieter ketagihan rendang -> spanduk "BEBASIN RESEP RENDANG & SAMBAL!" naik di tengah!
  [ls(14) + 10, 0.2, 2.0, 7.8, 0.2, 1.35, 1.5, 46, -3],
  [ls(15) + 8, 0.6, 1.9, 7.2, 0.7, 1.35, 1.6, 46, 2],
  [ls(16) + 10, 0.1, 2.1, 8.0, 0.1, 1.55, 1.3, 46, 0],

  // 17-19 Payoff & CTA: tarik wide epik menampilkan 3 tokoh + spanduk + Kapal Jong + Kincir Angin utuh!
  [ls(17) + 10, 0.1, 2.35, 9.6, 0.1, 1.75, 0.2, 48, 2],
  [ls(18) + 8, 0.0, 2.45, 10.4, 0.0, 1.85, -0.5, 48, 0],
  [TOTAL, 0.0, 2.55, 11.0, 0.0, 1.90, -1.0, 48, 0],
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
    { nama: "kapal jong", bentuk: "kotak", min: [-6.8, 0, -6.5], max: [2.2, 7.2, -3.2] },
    { nama: "kapal belanda", bentuk: "kotak", min: [4.2, 0, -5.4], max: [7.0, 2.8, -3.8] },
    { nama: "kincir angin", bentuk: "kotak", min: [6.4, 0, -4.0], max: [10.4, 6.2, -0.2] },
    { nama: "papan koperasi", bentuk: "kotak", min: [-4.8, 0, -0.7], max: [-2.0, 2.7, -0.1] },
    { nama: "pos ronda", bentuk: "kotak", min: [3.8, 0, -1.0], max: [6.0, 3.3, 0.8] },
    { nama: "warung pecel", bentuk: "kotak", min: [-6.9, 0, -0.6], max: [-3.9, 2.6, 1.5] },
    { nama: "kebun tulip", bentuk: "kotak", min: [-0.2, 0, 0.2], max: [3.7, 1.1, 1.6] },
  ];
  if (l.ada) out.push(halanganTokoh("Laksamana", l.at, 1.68));
  if (j.ada) out.push(halanganTokoh("Jan", j.at, 1.68));
  if (p.ada) out.push(halanganTokoh("Pieter", p.at, 1.68));
  return out;
};
