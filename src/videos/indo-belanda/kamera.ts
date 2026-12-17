/* ================================================================== */
/* Kamera MULTI-LOKASI INTERAKTIF "Indonesia Menjajah Belanda" v4     */
/* 6 Lokasi Luas Berbeda dengan potongan 1-frame yang disengaja:      */
/*   0: Samudra Luas   1: Pelabuhan Mendarat   2: Ladang Tulip Polder */
/*   3: Pos Ronda Kincir   4: Jalan Kuliner    5: Alun-Alun Merdeka   */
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

/** Indeks lokasi aktif per frame (0..5) */
export const lokasiAt = (f: number): 0 | 1 | 2 | 3 | 4 | 5 => {
  if (f < ls(3)) return 0; // Samudra Luas Abad 16
  if (f < ls(7)) return 1; // Pelabuhan Amsterdam (Jong mendarat!)
  if (f < ls(10)) return 2; // Perkebunan Polder Tulip & Keju
  if (f < ls(11)) return 3; // Taman Kincir Angin & Pos Ronda
  if (f < ls(14)) return 4; // Jalan Kuliner Senja Pecel Lele Van Amsterdam
  return 5; // Alun-Alun Merdeka Dam Square
};

export const koperasiOnAt = (f: number) => (f < ls(5) - 6 ? 0 : smooth((f - (ls(5) - 6)) / 14));
export const demoOnAt = (f: number) => (f < ls(16) - 6 ? 0 : smooth((f - (ls(16) - 6)) / 12));

/* ---------------------------------------------------------------- posisi 3 tokoh utama per lokasi */
export type Pos = { at: V3; ada: boolean };

export const laksamanaAt = (f: number): Pos => {
  const loc = lokasiAt(f);
  if (loc === 0) {
    // Berdiri gagah di dek haluan Kapal Jong yang MELAJU CEPAT di samudra!
    const prog = Math.min(1, Math.max(0, f / Math.max(1, ls(3))));
    const heroX = -11.0 + prog * 17.5;
    return { at: [heroX + 3.4, 2.35 + Math.sin(f * 0.09) * 0.16, -1.5], ada: true };
  }
  if (loc === 1) {
    // Turun dari jembatan kapal mendarat -> jalan gagah ke markas Koperasi Rempah Nusantara!
    const walkT = smooth((f - (ls(3) + 42)) / 60);
    if (f < ls(5)) return { at: lerpV([-0.6, 1.35, -2.8], [-1.2, 0.29, 1.2], walkT), ada: true };
    return { at: [-5.2, 0.29, 1.6], ada: true };
  }
  if (loc === 2) return { at: [-3.4, 0.05, 1.8], ada: true }; // Mengawasi ladang tulip
  if (loc === 3) return { at: [-1.4, 0.05, 2.1], ada: true }; // Melambai di depan Pos Ronda & Kincir raksasa
  if (loc === 4) return { at: [-0.8, 0.05, 1.5], ada: true }; // Mengaduk wajan di Warung Pecel Lele
  return { at: [-1.7, 0.06, 2.1], ada: true }; // Alun-Alun Merdeka Dam Square!
};

export const janAt = (f: number): Pos => {
  const loc = lokasiAt(f);
  if (loc === 0) return { at: [0, 0, 0], ada: false }; // Di laut fokus Armada Jong + Laksamana
  if (loc === 1) {
    if (f < ls(5)) return { at: lerpV([1.2, 0.29, 1.6], [2.1, 0.29, 2.5], smooth((f - (ls(3) + 26)) / 24)), ada: true };
    return { at: [-3.2, 0.29, 2.0], ada: true };
  }
  if (loc === 2) return { at: [0.8, 0.05, 1.8], ada: true }; // Mencangkul ladang tulip luas!
  if (loc === 3) return { at: [1.4, 0.05, 2.2], ada: true }; // Di samping Pos Ronda
  if (loc === 4) return { at: lerpV([4.2, 0.05, 2.8], [1.4, 0.05, 2.2], smooth((f - ls(11)) / 48)), ada: true }; // Jalan semangat ke warung beli soto!
  return { at: [0.0, 0.06, 2.2], ada: true }; // Memimpin demo rendang di Dam Square!
};

export const pieterAt = (f: number): Pos => {
  const loc = lokasiAt(f);
  if (loc === 0) return { at: [0, 0, 0], ada: false };
  if (loc === 1) {
    if (f < ls(5)) return { at: lerpV([2.7, 0.29, 1.8], [3.6, 0.29, 2.7], smooth((f - (ls(3) + 28)) / 24)), ada: true };
    return { at: [-1.8, 0.29, 2.2], ada: true };
  }
  if (loc === 2) return { at: lerpV([5.4, 0.05, 2.4], [3.6, 0.05, 2.4], smooth((f - ls(9)) / 36)), ada: true }; // Angkut peti keju Gouda!
  if (loc === 3) return { at: [0, 0, 0], ada: false };
  if (loc === 4) return { at: [-4.2, 0.05, 2.2], ada: true }; // Ikut antre di Warung Pecel Lele
  return { at: [1.65, 0.06, 2.25], ada: true }; // Kepedasan makan rendang lalu lompat merdeka!
};

/** Kerumunan warga di Pelabuhan (Lokasi 1) & Alun-Alun Merdeka (Lokasi 5) */
export const CROWD_PELABUHAN: [number, number][] = [
  [-4.5, 2.6], [-2.8, 3.2], [4.8, 2.8], [6.4, 2.4], [3.2, 4.2], [-6.2, 3.8],
];
export const CROWD_DEMO: [number, number][] = [
  [-5.2, 2.6], [-3.6, 2.8], [-2.4, 3.6], [3.0, 2.8], [4.8, 2.6],
  [-4.6, 4.6], [-1.8, 4.9], [0.6, 5.0], [2.8, 4.8], [5.2, 4.4],
  [-6.8, 3.8], [6.8, 3.8], [-3.2, 6.2], [0.0, 6.4], [3.4, 6.2],
];

/** Guncangan kamera saat benturan kapal mendarat & ledakan demo rendang */
export const SHAKE_AT = [ls(3) + 32, ls(15) + 4, ls(16) + 8];
export const shakeAt = (f: number): V3 => {
  let a = 0;
  for (const t of SHAKE_AT) {
    const u = f - t;
    if (u >= 0 && u < 16) a = Math.max(a, (1 - u / 16) * 0.12);
  }
  return [Math.sin(f * 2.3) * a, Math.cos(f * 2.9) * a, 0];
};

/* ---------------------------------------------------------------- KUNCI KAMERA 6 LOKASI (dengan potongan 1-frame bersih!) */
export const KUNCI: KunciKamera[] = [
  // ================= LOKASI 0: SAMUDRA LUAS ABAD 16 (Armada 5 Jong melaju cepat!) =================
  [0, -9.5, 2.6, 10.5, -9.0, 3.4, -1.5, 48, 9],
  [ls(1) - 4, 2.0, 3.2, 11.2, 0.0, 3.2, -1.5, 48, 3],
  [ls(1) + 12, 8.8, 2.8, 10.8, 7.2, 1.8, 1.2, 46, -9],
  [ls(2) + 8, 6.5, 7.5, 16.5, 1.5, 2.4, -6.5, 50, -5],
  [ls(3) - 1, 2.5, 13.5, 23.0, 0.0, 2.0, -10.0, 52, 0],

  // ================= LOKASI 1: PELABUHAN AMSTERDAM (Jong berlayar masuk & mendarat!) =================
  [ls(3), 5.8, 2.8, 9.6, -2.5, 2.4, -12.0, 48, 8],
  [ls(3) + 34, 4.2, 2.5, 8.6, -0.5, 2.0, -3.2, 46, -4],
  [ls(4) + 6, 3.4, 1.65, 6.8, 2.4, 1.4, 2.2, 44, 0],
  [ls(5) + 8, -4.4, 2.3, 9.2, -6.5, 1.6, 0.8, 46, 8],
  [ls(6) + 8, -6.2, 2.0, 8.8, -6.4, 1.5, 1.0, 46, -3],
  [ls(7) - 1, -5.6, 2.5, 9.2, -6.0, 1.5, 1.0, 46, 0],

  // ================= LOKASI 2: PERKEBUNAN POLDER TULIP & KEJU BELANDA (Luas tak berujung!) =================
  [ls(7), -7.5, 6.8, 13.5, 0.0, 1.4, -3.5, 50, -10],
  [ls(8) + 8, -2.4, 2.1, 7.6, 0.2, 1.25, 0.6, 46, 6],
  [ls(9) + 6, 5.2, 2.2, 8.2, 4.2, 1.35, 1.6, 46, -5],
  [ls(10) - 1, 8.4, 3.2, 10.2, 3.5, 1.4, 1.2, 48, 0],

  // ================= LOKASI 3: TAMAN KINCIR ANGIN & POS RONDA AMSTERDAM =================
  [ls(10), -4.2, 1.55, 8.6, -0.6, 2.5, -0.8, 48, 7],
  [di(10, 0.55), 0.2, 2.2, 9.2, -0.4, 2.6, -1.0, 48, -4],
  [ls(11) - 1, 2.2, 3.0, 10.2, -0.2, 2.7, -1.2, 48, 0],

  // ================= LOKASI 4: JALAN KULINER SENJA "PECEL LELE VAN AMSTERDAM" =================
  [ls(11), -6.5, 2.5, 9.4, -2.0, 1.7, 0.4, 48, 8],
  [ls(12) + 8, -1.8, 1.95, 8.2, -1.6, 1.55, 0.6, 45, -3],
  [ls(13) + 6, 4.2, 1.95, 8.6, 3.6, 1.55, 0.6, 46, 3],
  [ls(14) - 1, 5.0, 2.3, 9.0, 3.8, 1.55, 0.5, 46, 0],

  // ================= LOKASI 5: ALUN-ALUN MERDEKA DAM SQUARE AMSTERDAM (Grand Finale!) =================
  [ls(14), 4.4, 1.85, 6.8, 1.8, 1.4, 2.2, 44, -6],
  [ls(15) + 6, 2.4, 1.55, 5.8, 1.7, 1.35, 2.2, 42, 4],
  [ls(16) + 8, -2.4, 1.75, 8.8, 0.0, 1.85, 1.2, 48, -7],
  [ls(17) + 8, 2.8, 3.0, 11.4, 0.0, 1.9, 0.6, 48, 6],
  [ls(18) + 8, -1.5, 8.2, 17.5, 0.0, 2.1, -3.5, 50, -4],
  [TOTAL, 0.0, 14.5, 24.5, 0.0, 2.0, -7.0, 52, 0],
];

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Halangan aktif menyesuaikan lokasi saat frame f (0 tabrakan lintas lokasi!) */
export const halangan = (f: number): Halangan[] => {
  const loc = lokasiAt(f);
  const l = laksamanaAt(f);
  const j = janAt(f);
  const p = pieterAt(f);
  const out: Halangan[] = [];

  if (loc === 1) {
    out.push(
      { nama: "papan koperasi", bentuk: "kotak", min: [-8.4, 0, -0.2], max: [-5.2, 2.9, 1.3] },
      { nama: "rumah kiri 1", bentuk: "kotak", min: [-23, 0, -3.5], max: [-15, 8, 4] },
      { nama: "rumah kanan 1", bentuk: "kotak", min: [15, 0, -3.5], max: [23, 8, 4] },
    );
  } else if (loc === 2) {
    out.push({ nama: "papan tanam paksa", bentuk: "kotak", min: [-2.8, 0, -1.2], max: [0.4, 2.7, -0.4] });
  } else if (loc === 3) {
    out.push(
      { nama: "pos ronda", bentuk: "kotak", min: [-3.0, 0, -1.0], max: [0.2, 3.2, 1.6] },
      { nama: "kincir hero", bentuk: "kotak", min: [0.0, 0, -7.2], max: [5.4, 9.5, -2.0] },
    );
  } else if (loc === 4) {
    out.push(
      { nama: "warung pecel", bentuk: "kotak", min: [-4.6, 0, -2.0], max: [0.4, 3.2, 1.2] },
      { nama: "papan kamus", bentuk: "kotak", min: [2.6, 0, -0.4], max: [5.8, 2.8, 0.8] },
    );
  } else if (loc === 5) {
    out.push({ nama: "istana dam square", bentuk: "kotak", min: [-13, 0, -20.5], max: [13, 14, -12.5] });
  }

  if (l.ada) out.push(halanganTokoh("Laksamana", l.at, 1.68));
  if (j.ada) out.push(halanganTokoh("Jan", j.at, 1.66));
  if (p.ada) out.push(halanganTokoh("Pieter", p.at, 1.64));
  return out;
};
