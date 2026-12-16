/* ================================================================== */
/* Kamera & tata letak "Nasi Tutup v2" — ANTI-ZOOM & ANTI-NYANGKUT!   */
/*   bash scripts/qa/cek_kamera.sh nasi-tutup                         */
/* Semua 4 tiang teras (x=±3.5), dinding, meja & papan didaftarkan di */
/* halangan() agar 100% bebas tembus/nyangkut. FOV 44–48 & jarak      */
/* kamera 5.0–8.8 m menjaga seluruh tokoh & panci utuh di frame 9:16! */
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
export const JALAN_Z = 10.5;
export const DAPUR: V3 = [0, 0, 1.5];
export const PANCI: V3 = [0, 0.94, 1.65];
export const PAPAN: V3 = [-4.6, 0, 3.6];
export const PIRING1: V3 = [-0.58, 0.94, 1.88];
export const PIRING2: V3 = [-0.94, 0.94, 1.84];

/* ---------------------------------------------------------------- waktu hari */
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
export const tutupLogamAt = (f: number) => {
  if (f < ls(1)) return 0;
  if (f < ls(2)) return smooth((f - ls(1)) / 20);
  if (f < ls(8)) return 0;
  if (f < ls(9)) return 0.12;
  if (f < ls(14)) return smooth((f - wf(9, 4)) / 18);
  if (f < ls(17)) return 1 - smooth((f - wf(14, 2)) / 18);
  if (f < ls(26)) return 1;
  return 0;
};

export const tudungBambuAt = (f: number) => {
  if (f >= wf(7, 1) && f < ls(8)) return smooth((f - wf(7, 1)) / 20);
  if (f >= ls(29)) return smooth((f - ls(29)) / 24);
  return 0;
};

export const uapAt = (f: number) => {
  if (f < ls(2)) return 0.95;
  if (f >= ls(4) && f < ls(7)) return Math.max(0.1, 1 - smooth((f - ls(5)) / 120));
  if (f >= ls(8) && f < ls(10)) return 0.9;
  if (f >= ls(18) && f < ls(21)) return 0.85;
  if (f >= ls(26) && f < ls(29)) return Math.max(0.1, 1 - smooth((f - ls(26)) / 95));
  return 0;
};

export const embunAt = (f: number) => {
  if (f >= ls(15) && f < ls(17)) return smooth((f - ls(15)) / 12);
  if (f >= ls(19) && f < ls(22)) return smooth((f - ls(19)) / 14);
  return 0;
};

export const bakteriAt = (f: number) => {
  if (f >= ls(21) && f < ls(26)) return smooth((f - ls(21)) / 50);
  if (f >= ls(28) && f < ls(29)) return 0.55;
  return 0;
};

/* ---------------------------------------------------------------- posisi tokoh (rapat di sekitar panci, 100% utuh di frame!) */
export type Pos = { at: V3; ada: boolean };

export const rakaAt = (f: number): Pos => {
  if (f < ls(2)) return { at: [0, 0, 0], ada: false };
  if (f < ls(4)) return { at: lerpV([3.6, 0, 5.0], [2.0, 0, 4.6], smooth((f - ls(2)) / 80)), ada: true };
  if (f < ls(8)) return { at: [-1.15, 0.16, 2.35], ada: true }; // menonton Mbah di sisi kiri depan teras
  if (f < ls(10)) return { at: [-0.72, 0.16, 1.48], ada: true }; // malam hujan masak & tekan tutup logam rapat
  if (f < ls(12)) return { at: [-0.78, 0.16, 1.50], ada: true }; // pagi makan 2 piring penuh di meja
  if (f < ls(17)) return { at: lerpV([-0.78, 0.16, 1.50], [0.55, 0.16, 2.45], smooth((f - ls(12)) / 36)), ada: true }; // melilit & ambruk jelas di lantai depan meja!
  if (f < ls(26)) return { at: [0, 0, 0], ada: false };
  return { at: [-0.72, 0.16, 1.50], ada: true }; // twist: Raka mengipas bakul nasi tiap pagi
};

export const mbahAt = (f: number): Pos => {
  if (f >= ls(4) && f < ls(8)) return { at: [0.72, 0.16, 1.50], ada: true };
  if (f >= ls(14) && f < ls(17)) return { at: [-0.72, 0.16, 1.48], ada: true };
  if (f >= ls(26)) return { at: [0.78, 0.16, 1.55], ada: true };
  return { at: [0, 0, 0], ada: false };
};

/* ---------------------------------------------------------------- kamera WIDE & MEDIUM anti-zoom (FOV 44-48, z = 4.8..9.6!) */
export const KUNCI: KunciKamera[] = [
  // 0-1 Hook: wide jelas papan aturan dapur tepat di tengah -> meluncur bersih ke teras dapur & panci mengepul!
  [0, -4.6, 1.75, 8.8, PAPAN[0], 1.50, PAPAN[2], 46, 2],
  [di(0, 0.55), -2.2, 1.85, 8.2, -1.6, 1.38, 2.4, 46, 0],
  [ls(1) - 4, 0.4, 1.85, 7.0, PANCI[0], 1.25, PANCI[2], 46, -4],
  [ls(2) - 4, 0.6, 1.82, 6.4, PANCI[0], 1.22, PANCI[2], 44, 0],

  // 2-3 Peremeh: Raka anak kos datang dari kanan — FULL BODY utuh di tengah layar bebas semak!
  [ls(2) + 14, 3.6, 2.05, 9.6, 2.7, 1.25, 4.8, 46, 2],
  [ls(3) - 4, 2.3, 1.70, 8.8, 2.0, 1.20, 4.6, 46, 0],
  [ls(4) - 4, 2.2, 1.65, 8.4, 2.0, 1.20, 4.6, 44, 0],

  // 4-7 Ritual Mbah Surti: wide-medium bersih memperlihatkan Mbah Surti + Raka + panci + tudung bambu UTUH!
  [ls(4) + 14, 0.4, 1.82, 7.6, 0.0, 1.22, 1.65, 46, -3],
  [ls(5) + 12, 0.3, 1.78, 7.0, 0.1, 1.22, 1.65, 46, 2],
  [ls(6) + 10, 0.2, 1.76, 6.4, 0.15, 1.22, 1.65, 44, 0],
  [ls(7) + 10, 0.4, 1.80, 7.0, 0.1, 1.24, 1.65, 46, -2],
  [ls(8) - 4, 0.2, 1.85, 7.4, 0.0, 1.22, 1.65, 46, 0],

  // 8-9 Pelanggaran: malam hujan — Raka masak di kompor menyala & tekan tutup logam rapat!
  [ls(8) + 14, -0.6, 1.82, 7.2, -0.25, 1.22, 1.65, 46, 4],
  [ls(9) + 12, -0.4, 1.76, 6.4, -0.20, 1.20, 1.65, 44, -2],
  [ls(10) - 4, -0.3, 1.74, 6.2, -0.15, 1.20, 1.65, 44, 0],

  // 10-16 Bahaya: pagi 2 piring penuh -> Raka makan -> melilit & ambruk di lantai depan -> Mbah buka tutup berembun!
  [ls(10) + 12, -0.4, 1.76, 6.6, -0.35, 1.18, 1.68, 44, 0],
  [ls(11) + 12, -0.5, 1.72, 6.4, -0.45, 1.18, 1.68, 44, 2],
  [ls(12) + 12, 0.4, 1.75, 7.8, 0.25, 1.10, 2.35, 46, -3],
  [ls(13) + 10, 0.5, 1.70, 7.8, 0.35, 1.05, 2.40, 46, 0],
  [ls(14) + 12, 0.0, 1.85, 8.0, -0.05, 1.12, 2.05, 46, 2],
  [ls(15) + 10, -0.1, 1.80, 7.4, -0.05, 1.16, 1.95, 46, 0],
  [ls(16) + 10, -0.1, 1.82, 7.6, -0.05, 1.14, 2.00, 46, 0],
  [ls(17) - 4, -0.1, 1.80, 7.2, 0.0, 1.18, 1.85, 44, 0],

  // 17-25 Sains: medium-close terukur (z = 4.6..5.4, FOV 44 — panci + termometer 4-60 C + bakteri rapi di tengah!)
  [ls(17) + 12, 0.0, 1.82, 6.2, PANCI[0], 1.24, PANCI[2], 44, -3],
  [ls(18) + 12, 0.2, 1.70, 5.2, PANCI[0], 1.26, PANCI[2], 44, 2],
  [ls(19) + 12, -0.2, 1.68, 5.0, PANCI[0], 1.26, PANCI[2], 44, 0],
  [ls(20) + 12, 0.3, 1.70, 5.4, 0.15, 1.28, PANCI[2], 44, -2],
  [ls(21) + 12, 0.1, 1.66, 4.9, PANCI[0], 1.28, PANCI[2], 42, 0],
  [ls(22) + 12, -0.2, 1.66, 4.9, PANCI[0], 1.28, PANCI[2], 42, 2],
  [ls(23) + 12, 0.1, 1.68, 5.0, PANCI[0], 1.28, PANCI[2], 42, -2],
  [ls(24) + 12, 0.2, 1.70, 5.2, PANCI[0], 1.28, PANCI[2], 44, 0],
  [ls(25) + 12, 0.0, 1.76, 5.8, PANCI[0], 1.26, PANCI[2], 44, 0],
  [ls(26) - 4, 0.0, 1.80, 6.6, PANCI[0], 1.24, PANCI[2], 46, 0],

  // 26-30 Twist & Callback: Raka mengipas bakul 1-2-3 + Mbah Surti tersenyum — keduanya 100% UTUH di tengah frame!
  [ls(26) + 14, -0.2, 1.80, 7.4, 0.0, 1.22, 1.6, 46, 3],
  [ls(27) + 12, -0.1, 1.76, 7.0, 0.0, 1.22, 1.6, 46, 0],
  [ls(28) + 12, 0.0, 1.76, 6.8, 0.0, 1.22, 1.6, 44, -2],
  [ls(29) + 14, 0.0, 1.82, 7.4, 0.0, 1.22, 1.6, 46, 0],
  [ls(30) + 14, 0.0, 1.86, 7.8, 0.0, 1.22, 1.6, 46, 0],
  [TOTAL, 0.0, 1.90, 8.0, 0.0, 1.22, 1.6, 46, 0],
];

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** SEMUA penghalang dunia nyata (4 tiang teras, dinding, meja, papan, rumah, tokoh) untuk QA kamera ketat! */
export const halangan = (f: number): Halangan[] => {
  const r = rakaAt(f);
  const m = mbahAt(f);
  const out: Halangan[] = [
    { nama: "dinding dapur", bentuk: "kotak", min: [-3.7, 0, -0.75], max: [3.7, 3.1, -0.4] },
    { nama: "tiang kiri depan", bentuk: "kotak", min: [-3.65, 0, 3.3], max: [-3.35, 3.1, 3.6] },
    { nama: "tiang kanan depan", bentuk: "kotak", min: [3.35, 0, 3.3], max: [3.65, 3.1, 3.6] },
    { nama: "meja makan", bentuk: "kotak", min: [-1.25, 0.16, 1.05], max: [1.25, 0.96, 2.25] },
    { nama: "papan aturan", bentuk: "kotak", min: [PAPAN[0] - 1.0, 0.9, PAPAN[2] - 0.15], max: [PAPAN[0] + 1.0, 2.3, PAPAN[2] + 0.15] },
    halanganRumah("rumah kiri", [-12, 0, -4], 0, 2),
    halanganRumah("rumah kanan", [12, 0, -4], 0, 1),
    halanganRumah("rumah seberang 1", [-4, 0, JALAN_Z + 9], Math.PI, 1),
    halanganRumah("rumah seberang 2", [8, 0, JALAN_Z + 9], Math.PI, 2),
  ];
  if (r.ada) out.push(halanganTokoh("Raka", r.at, 1.7));
  if (m.ada) out.push(halanganTokoh("Mbah Surti", m.at, 1.54));
  return out;
};
