/* ================================================================== */
/* Kamera & tata letak "Nasi Tutup" (murni, tanpa React) — dicek:     */
/*   bash scripts/qa/cek_kamera.sh nasi-tutup                         */
/* Waktu relatif kalimat lewat ls/wf/di (src/engine/linimasa.ts).     */
/* Dunia: Teras Dapur Kampung di (0,0,1.5), meja makan & panci nasi   */
/* di (0, 0.94, 1.65), papan aturan di (-3.6, 0, 4.8), jalan z = 10.  */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganRumah, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, di } = L;
export const TOTAL: number = TIMING.total;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------------------------------------------------------------- tata letak */
export const JALAN_Z = 10;
export const DAPUR: V3 = [0, 0, 1.5];
export const PANCI: V3 = [0, 0.94, 1.65];
export const PAPAN: V3 = [-3.6, 0, 4.8];
export const PIRING: V3 = [-0.62, 0.94, 1.85];

/* ---------------------------------------------------------------- waktu hari: malam hujan (baris 8-9) & sains */
export const NIGHT: number[][] = [
  [0, 0.12],
  [ls(8) - 12, 0.0],
  [ls(8) + 6, 0.95],
  [ls(10) - 10, 0.95],
  [ls(10) + 6, 0.0],
  [ls(17) - 8, 0.0],
  [ls(17) + 8, 0.25],
  [ls(26) - 10, 0.25],
  [ls(26) + 8, 0.0],
  [TOTAL, 0.0],
];
export const nightAt = (f: number) => Math.min(1, Math.max(0, splinePchip(NIGHT, f)[0]));

/* ---------------------------------------------------------------- status panci, uap, embun & bakteri */
/** 1 = tutup logam menutup rapat panci, 0 = terbuka/tersisih */
export const tutupLogamAt = (f: number) => {
  if (f < ls(1)) return 0;
  if (f < ls(2)) return smooth((f - ls(1)) / 20);
  if (f < ls(8)) return 0;
  if (f < ls(9)) return 0.15;
  if (f < ls(14)) return smooth((f - wf(9, 4)) / 18);
  if (f < ls(17)) return 1 - smooth((f - wf(14, 2)) / 18);
  if (f < ls(26)) return 1; // babak sains: tutup logam X-ray rapat di atas panci!
  return 0;
};

/** 1 = tudung anyaman bambu menutup bakul (ritual Mbah & ending Raka) */
export const tudungBambuAt = (f: number) => {
  if (f >= wf(7, 1) && f < ls(8)) return smooth((f - wf(7, 1)) / 20);
  if (f >= ls(29)) return smooth((f - ls(29)) / 24);
  return 0;
};

/** 0..1 intensitas uap panas mengepul */
export const uapAt = (f: number) => {
  if (f < ls(2)) return 1.0;
  if (f >= ls(4) && f < ls(7)) return Math.max(0.1, 1 - smooth((f - ls(5)) / 120));
  if (f >= ls(8) && f < ls(10)) return 0.95;
  if (f >= ls(18) && f < ls(21)) return 0.9;
  if (f >= ls(26) && f < ls(29)) return Math.max(0.1, 1 - smooth((f - ls(26)) / 95));
  return 0;
};

/** 0..1 intensitas tetesan embun kondensasi */
export const embunAt = (f: number) => {
  if (f >= ls(15) && f < ls(17)) return smooth((f - ls(15)) / 12);
  if (f >= ls(19) && f < ls(22)) return smooth((f - ls(19)) / 14);
  return 0;
};

/** 0..1 koloni bakteri Bacillus cereus di atas nasi */
export const bakteriAt = (f: number) => {
  if (f >= ls(21) && f < ls(26)) return smooth((f - ls(21)) / 50);
  if (f >= ls(28) && f < ls(29)) return 0.65;
  return 0;
};

/* ---------------------------------------------------------------- posisi tokoh */
export type Pos = { at: V3; ada: boolean };

export const rakaAt = (f: number): Pos => {
  if (f < ls(2)) return { at: [0, 0, 0], ada: false };
  if (f < ls(4)) return { at: lerpV([5.4, 0, 6.2], [2.4, 0, 5.0], smooth((f - ls(2)) / 85)), ada: true };
  if (f < ls(8)) return { at: [2.4, 0, 4.8], ada: true };
  if (f < ls(10)) return { at: [-0.95, 0.16, 1.45], ada: true }; // malam hujan di samping meja panci
  if (f < ls(12)) return { at: [-1.15, 0.16, 1.65], ada: true }; // pagi makan 2 piring di meja
  if (f < ls(17)) return { at: lerpV([-1.15, 0.16, 1.65], [1.25, 0.16, 2.75], smooth((f - ls(12)) / 42)), ada: true }; // ambruk pegang perut di teras depan
  if (f < ls(26)) return { at: [0, 0, 0], ada: false };
  return { at: [-0.92, 0.16, 1.55], ada: true }; // twist: Raka mengipas bakul nasi tiap pagi
};

export const mbahAt = (f: number): Pos => {
  if (f >= ls(4) && f < ls(8)) return { at: [0.95, 0.16, 1.50], ada: true };
  if (f >= ls(14) && f < ls(17)) return { at: [-0.85, 0.16, 1.45], ada: true };
  if (f >= ls(26)) return { at: [1.15, 0.16, 1.95], ada: true };
  return { at: [0, 0, 0], ada: false };
};

/* ---------------------------------------------------------------- kamera fly-through: [frame, pos xyz, look xyz, fov, roll] */
export const KUNCI: KunciKamera[] = [
  // 0-1 Hook: langsung bergerak dari papan aturan dapur -> meluncur ke panci nasi mengepul
  [0, -2.5, 1.75, 8.6, PAPAN[0], 1.55, PAPAN[2], 42, 4],
  [di(0, 0.55), -1.6, 1.85, 7.6, -1.6, 1.45, 3.4, 42, 0],
  [ls(1) - 4, 0.8, 1.95, 5.4, PANCI[0], 1.25, PANCI[2], 40, -5],
  [ls(2) - 4, 0.5, 1.80, 4.6, PANCI[0], 1.20, PANCI[2], 38, 0],

  // 2-3 Peremeh: Raka anak kos baru mudik ketawa meremehkan
  [ls(2) + 14, 5.2, 1.65, 9.4, 3.8, 1.15, 5.6, 42, 5],
  [ls(3) - 4, 3.4, 1.55, 8.4, 2.4, 1.15, 5.0, 40, 0],
  [ls(4) - 4, 3.1, 1.50, 7.8, 2.4, 1.18, 4.9, 38, 0],

  // 4-7 Ritual Mbah Surti: buka bakul, kipas 1-2-3, tutup tudung anyaman
  [ls(4) + 14, 1.3, 1.88, 6.4, 0.45, 1.24, 1.6, 42, -4],
  [ls(5) + 12, 0.7, 1.78, 5.8, 0.40, 1.22, 1.6, 40, 3],
  [ls(6) + 10, 0.3, 1.72, 4.9, 0.20, 1.22, 1.65, 38, 0],
  [ls(7) + 10, 0.8, 1.85, 5.8, 0.25, 1.24, 1.65, 40, -3],
  [ls(8) - 4, 1.0, 1.90, 6.0, 0.25, 1.22, 1.6, 40, 0],

  // 8-9 Pelanggaran: malam hujan, Raka masak & menekan tutup logam rapat!
  [ls(8) + 14, -1.8, 1.85, 6.4, -0.4, 1.20, 1.6, 42, 5],
  [ls(9) + 12, -1.0, 1.78, 5.2, -0.3, 1.20, 1.65, 40, -3],
  [ls(10) - 4, -0.5, 1.68, 4.5, PANCI[0], 1.18, PANCI[2], 38, 0],

  // 10-16 Bahaya: pagi nasi putih normal -> makan 2 piring -> melilit & ambruk -> Mbah buka tutup berembun!
  [ls(10) + 12, -0.5, 1.66, 4.6, PANCI[0], 1.18, PANCI[2], 38, 0],
  [ls(11) + 12, -1.3, 1.62, 5.6, -0.75, 1.18, 1.7, 40, 3],
  [ls(12) + 12, 0.9, 1.52, 6.0, 0.5, 1.05, 2.4, 40, -5],
  [ls(13) + 10, 1.7, 1.38, 6.0, 1.2, 0.95, 2.75, 38, 0],
  [ls(14) + 12, -0.2, 1.78, 6.0, -0.35, 1.22, 1.6, 42, 4],
  [ls(15) + 10, 0.1, 1.66, 4.6, -0.15, 1.25, 1.65, 36, 0],
  [ls(16) + 10, -0.4, 1.60, 5.6, -0.45, 1.18, 1.6, 38, 0],
  [ls(17) - 4, -0.3, 1.60, 5.4, -0.35, 1.18, 1.6, 38, 0],

  // 17-25 Sains: X-ray kondensasi -> zona bahaya 4-60 C -> spora Bacillus cereus meledak -> Fried Rice Syndrome!
  [ls(17) + 12, 0.0, 1.95, 5.6, PANCI[0], 1.28, PANCI[2], 42, -4],
  [ls(18) + 12, 0.4, 1.68, 3.8, PANCI[0], 1.28, PANCI[2], 36, 3],
  [ls(19) + 12, -0.4, 1.64, 3.6, PANCI[0], 1.26, PANCI[2], 34, 0],
  [ls(20) + 12, 0.5, 1.66, 3.7, PANCI[0], 1.28, PANCI[2], 34, -3],
  [ls(21) + 12, 0.1, 1.58, 3.2, PANCI[0], 1.28, PANCI[2], 32, 0],
  [ls(22) + 12, -0.3, 1.56, 3.1, PANCI[0], 1.28, PANCI[2], 32, 3],
  [ls(23) + 12, 0.2, 1.60, 3.2, PANCI[0], 1.30, PANCI[2], 32, -3],
  [ls(24) + 12, 0.4, 1.66, 3.6, PANCI[0], 1.28, PANCI[2], 34, 0],
  [ls(25) + 12, 0.0, 1.78, 4.4, PANCI[0], 1.25, PANCI[2], 38, 0],
  [ls(26) - 4, -0.3, 1.82, 5.2, PANCI[0], 1.22, PANCI[2], 40, 0],

  // 26-30 Twist & Callback: Raka yang mengipas bakul 1-2-3 tiap pagi + Mbah senyum + pertanyaan komentar
  [ls(26) + 14, -0.8, 1.80, 6.2, -0.3, 1.22, 1.6, 42, 4],
  [ls(27) + 12, -0.4, 1.74, 5.4, -0.25, 1.22, 1.6, 40, 0],
  [ls(28) + 12, 0.2, 1.68, 4.8, PANCI[0], 1.25, PANCI[2], 38, -3],
  [ls(29) + 14, 0.2, 1.88, 6.6, 0.1, 1.24, 1.7, 42, 0],
  [ls(30) + 14, 0.1, 1.96, 7.2, 0.1, 1.24, 1.7, 44, 0],
  [TOTAL, 0.0, 2.02, 7.5, 0.1, 1.24, 1.7, 44, 0],
];

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Penghalang dunia untuk QA kamera (cek_kamera.sh). */
export const halangan = (f: number): Halangan[] => {
  const r = rakaAt(f);
  const m = mbahAt(f);
  const out: Halangan[] = [
    { nama: "dinding dapur", bentuk: "kotak", min: [-2.8, 0, -0.7], max: [2.8, 3.1, -0.3] },
    { nama: "papan aturan", bentuk: "kotak", min: [PAPAN[0] - 1.0, 0.9, PAPAN[2] - 0.15], max: [PAPAN[0] + 1.0, 2.3, PAPAN[2] + 0.15] },
    halanganRumah("rumah kiri", [-12, 0, -4], 0, 2),
    halanganRumah("rumah kanan", [12, 0, -4], 0, 1),
    halanganRumah("rumah seberang 1", [-4, 0, JALAN_Z + 9], Math.PI, 1),
    halanganRumah("rumah seberang 2", [8, 0, JALAN_Z + 9], Math.PI, 2),
  ];
  if (r.ada) out.push(halanganTokoh("Raka", r.at, 1.7, { closeUp: f >= ls(11) && f < ls(17) }));
  if (m.ada) out.push(halanganTokoh("Mbah Surti", m.at, 1.54, { closeUp: f >= ls(14) && f < ls(17) }));
  return out;
};
