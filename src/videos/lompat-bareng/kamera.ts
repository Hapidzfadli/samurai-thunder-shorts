/* ================================================================== */
/* Kamera "Lompat Bareng" (murni, tanpa React) — dicek sebelum render: */
/*   bash scripts/qa/cek_kamera.sh lompat-bareng                         */
/* Waktu relatif kalimat lewat `di()` (src/engine/linimasa.ts).         */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganRumah, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, di } = L;
export const TOTAL: number = TIMING.total;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const GELAS: V3 = [10.0, 0.72, 1.78];
export const SAINS: V3 = [3.7, 0, 1.6];
export const PL_Y = 30, PL_Z = -28;
export const PESAWAT_R = 1.9, PESAWAT_L = 26;

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
export const PLX = (f: number) => (f < ls(12) ? -90 : f < ls(13) - 4 ? lerp(-70, 0, smooth((f - ls(12)) / (ls(13) - 4 - ls(12)))) : f < ls(15) ? 0 : (f - ls(15)) * 0.9);
export const KUNCI: KunciKamera[] = [
  [0, 1.7, 0.85, 10.6, 0, 1.25, 6.6, 40, 3],
  [40, 1.1, 1.0, 10.1, 0, 1.3, 6.6, 40, 0],
  [ls(1), 0.9, 1.4, 11.0, 0, 1.35, 5.6, 42, -2],
  [wf(1, 5) - 4, 2.0, 3.0, 12.6, 0, 1.4, 3.6, 50, 0],
  [wf(1, 5) + 6, 2.2, 3.2, 12.7, 0, 1.4, 3.4, 50, -12],
  [ls(2) - 6, 2.4, 3.6, 12.8, 0, 1.3, 3.2, 50, -6],
    [ls(2) + 20, -5, 9.5, 16, 0, 1.2, 2.5, 48, 8],
  [ls(3) - 4, 5, 10, 16.5, 1, 1.2, 1, 48, 0],
  [di(3, 0.60), 2, 21, 30, 0, 1.5, -7, 50, -5],
  [ls(4) - 8, 0, 23, 33, 0, 3.0, -9, 50, 0],
    [ls(4) + 14, -2.4, 1.65, 8.6, 8.85, 1.2, 1.55, 42, 6],
  [ls(5) - 4, -2.0, 1.6, 8.3, 8.85, 1.2, 1.55, 40, 0],
    [ls(5) + 8, 8.4, 1.4, 3.6, 8.85, 1.26, 1.55, 40, 0],
  [wf(5, 3) - 6, 8.5, 1.38, 3.3, 8.85, 1.26, 1.55, 38, 0],
  [wf(5, 3) + 4, -1.0, 1.2, 11.2, 0, 1.3, 5.2, 46, -8],
  [ls(6) - 4, -0.6, 1.3, 11.4, 0, 1.4, 5.0, 46, 0],
    [ls(6) + 18, 10.6, 2.0, 7.6, 12.9, 1.95, 1.5, 42, 7],
  [ls(7) - 6, 11.0, 1.98, 6.9, 12.9, 1.95, 1.5, 40, 0],
    [ls(7) + 10, 19.5, 2.0, 11.2, 23.2, 1.4, 4.6, 44, -6],
  [wf(7, 3) - 8, 20.5, 1.8, 11.0, 23.2, 1.3, 4.6, 44, 0],
  [wf(7, 3) + 10, 10.9, 1.45, 4.2, 10.2, 1.0, 0.95, 42, 5],
  [ls(8) - 4, 10.6, 1.4, 3.8, 10.2, 1.0, 0.95, 42, 0],
    [ls(8) + 14, 9.7, 1.5, 5.0, 9.4, 1.15, 1.3, 44, 0],
  [ls(9) - 4, 9.5, 1.45, 4.6, 9.3, 1.15, 1.3, 44, 0],
    [ls(9) + 10, 8.85, 1.3, 3.2, 8.85, 1.26, 1.55, 40, 0],
  [ls(10) - 4, 8.85, 1.29, 3.0, 8.85, 1.26, 1.55, 38, 0],
    [ls(10) + 14, -7, 1.4, 10.6, -4, 1.2, 4.6, 44, -8],
  [ls(11) - 10, 5, 1.5, 10.6, 8, 1.2, 4.6, 44, 0],
    [ls(11) + 16, -5.3, 1.75, 6.5, -8.2, 1.9, 2.5, 44, 6],
  [wf(11, 5), -5.6, 1.8, 6.2, -8.0, 2.2, 2.5, 44, 0],
  [ls(12) - 4, -6.0, 1.7, 6.4, -7.7, 3.0, 2.5, 46, 0],
    [ls(12) + 16, -5.4, 1.5, 6.6, -20, 26, PL_Z, 52, -6],
  [di(12, 0.54), -2, 12, -6, -6, PL_Y, PL_Z, 50, -10],
  // naik lewat ATAS sayap kanan (sayap: y 28,5–29,5, z −27…−14), baru turun ke jendela
  [ls(13) - 16, 0.2, 31.8, -17.5, 0, PL_Y, PL_Z, 48, -4],
  [ls(13) - 4, 0.6, 30.4, -21.5, 0, PL_Y + 0.3, PL_Z, 46, 0],
    [ls(13) + 5, 0.6, 30.4, -24.2, 1, PL_Y + 0.3, PL_Z - 1, 48, 0],
  // potong cepat ke dalam kabin (jangan menembus dinding badan pesawat)
    [ls(13) + 6, 6.2, 30.45, PL_Z, -4, PL_Y + 0.2, PL_Z, 58, 0],
  [ls(14) - 2, 5.2, 30.45, PL_Z, -4, PL_Y + 0.2, PL_Z, 56, 0],
  // potong keluar: pesawat dari samping, lalu menukik ke kampung
  [ls(14) - 1, -7, 31.5, -15.5, 0, PL_Y, PL_Z, 50, -8],
    [ls(14) + 12, -2, 24, -10, 1.2, 1.0, 8.0, 50, 8],
  [di(14, 0.41), 2.4, 0.7, 11.4, 1.3, 0.38, 8.0, 40, 0],
  [ls(15) - 4, 2.2, 0.65, 11.0, 1.3, 0.38, 8.0, 40, 0],
    [ls(15) + 16, 3, 9.5, 12, 0.6, 0.6, 2, 48, -4],
  [di(15, 0.63), 7, 21, 30, 0, 0.5, 0, 48, -6],
  [ls(16) - 4, 7.5, 23, 31, 0, 0.5, 0, 48, 0],
  [di(16, 0.39), SAINS[0], 1.55, 4.3, SAINS[0], 1.5, SAINS[2], 44, 0],
  [ls(17) - 6, 4.1, 1.17, 2.75, 4.1, 1.14, SAINS[2], 30, 0],
    [ls(17) + 10, -2.2, 2.3, 12.6, 0, 1.2, 4.5, 48, -5],
  [ls(19) - 6, 0, 1.8, 12.4, 0, 1.2, 4.5, 46, 0],
    [ls(19) + 14, GELAS[0] + 0.05, 0.98, 2.55, GELAS[0], 0.8, GELAS[2], 32, 0],
  [wf(19, 6) - 4, GELAS[0] + 0.05, 0.95, 2.4, GELAS[0], 0.8, GELAS[2], 30, 0],
    [ls(20) + 10, 10.5, 1.4, 3.9, 10.2, 1.05, 0.95, 42, -3],
  [ls(22) - 6, 10.4, 1.4, 3.6, 10.2, 1.05, 0.95, 42, 0],
    // sapuan warung → BMKG melengkung naik & menjauh dari spanduk (z 1,7): v3 lewat 1,3 m di depannya, layar kuning penuh 10 frame
    [ls(22) + 4, 4.2, 3.0, 7.4, 0.5, 1.5, 1.2, 46, 4],
    // di DEPAN barisan warga (z ≥ 3), bukan di sela-selanya: kepala warga tak menutup layar
    [ls(22) + 16, -2.6, 1.6, 2.3, -3.6, 1.2, 0.3, 46, 6],
  [ls(23) - 4, -2.8, 1.55, 2.1, -3.7, 1.2, 0.2, 46, 0],
    [ls(23) + 14, -4.15, 1.25, 0.85, -4.35, 1.18, -0.47, 40, 0],
  [ls(24) - 6, -4.2, 1.22, 0.6, -4.35, 1.18, -0.47, 38, 0],
    [ls(24) + 16, -2.8, 2.2, 12.6, 0, 1.8, 3.5, 46, -7],
  [ls(25) - 8, 2.8, 2.3, 12.4, 0, 1.8, 3.5, 46, 4],
    [ls(25) + 10, 2.3, 0.62, 10.7, 1.3, 0.38, 8.0, 40, 0],
  [ls(26) - 4, 2.1, 0.6, 10.4, 1.3, 0.38, 8.0, 38, 0],
    [ls(26) + 14, 0.5, 1.45, 9.7, 0, 1.25, 6.6, 42, 0],
  [di(26, 0.49), 0.4, 1.5, 9.9, 0, 1.25, 6.6, 42, 0],
  [TOTAL, 0.9, 2.5, 12.6, 0.3, 1.0, 6.4, 46, 0],
];
export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Posisi kerumunan dekat & zona WIT [x, z] (dipakai index.tsx dan QA kamera). */
export const NEAR: [number, number][] = [[-5.6, 4.6], [-3.7, 4.4], [-1.9, 4.7], [1.9, 4.5], [3.7, 4.7], [5.6, 4.4], [-4.7, 3.1], [-2.7, 3.0], [2.7, 3.1], [4.7, 3.0], [-7.6, 5.7], [-6.6, 5.9]];
export const WIT: [number, number][] = [[21, 5.0], [22.6, 4.5], [24.1, 5.3], [25.6, 4.7]];

/** Penghalang dunia untuk QA kamera (benda besar di dekat jalur kamera). */
export const halangan = (f: number): Halangan[] => [
  halanganRumah("rumah -14,-6", [-14, 0, -6], 0, 2),
  halanganRumah("rumah 16,-6", [16, 0, -6], 0, 1),
  halanganRumah("rumah depan -8", [-8, 0, 15], Math.PI, 2),
  halanganRumah("rumah depan 1", [1, 0, 15], Math.PI, 1),
  halanganRumah("rumah depan 10", [10, 0, 15], Math.PI, 2),
  { nama: "spanduk lompat serentak", bentuk: "kotak", min: [-2.8, 1.3, 1.55], max: [2.8, 2.7, 1.85] },
  { nama: "deret rumah jauh belakang", bentuk: "kotak", min: [-42, 0, -20.5], max: [42, 8, -13.5] },
  { nama: "deret rumah jauh depan", bentuk: "kotak", min: [-42, 0, 24.5], max: [42, 8, 31.5] },
  { nama: "kabin pesawat", bentuk: "silinderX", pusat: [PLX(f), PL_Y, PL_Z], r: PESAWAT_R, panjang: PESAWAT_L, ruang: true },
  // sayap (kotak pembungkus, sudah termasuk sapuan 0,35 rad) + mesin + sirip ekor
  ...[-1, 1].flatMap((s): Halangan[] => [
    { nama: `sayap ${s > 0 ? "kanan" : "kiri"}`, bentuk: "kotak", min: [PLX(f) + 0.5 - 4.1, PL_Y - 1.5, PL_Z + s * 7.5 - 6.4], max: [PLX(f) + 0.5 + 4.1, PL_Y - 0.5, PL_Z + s * 7.5 + 6.4] },
    { nama: `mesin ${s > 0 ? "kanan" : "kiri"}`, bentuk: "kotak", min: [PLX(f) + 1.0, PL_Y - 2.7, PL_Z + s * 5.2 - 0.85], max: [PLX(f) + 4.2, PL_Y - 1.0, PL_Z + s * 5.2 + 0.85] },
  ]),
  // tokoh kerumunan (muncul mulai ls(1)-4): kamera tak boleh menembus/terlalu dekat
  ...(f >= L.ls(1) - 4 ? [...NEAR, ...WIT].map(([x, z], i) => halanganTokoh(`warga ${i}`, [x, 0, z], 1.62)) : []),
  { nama: "sirip ekor", bentuk: "kotak", min: [PLX(f) - PESAWAT_L / 2 - 4.6, PL_Y + 1.0, PL_Z - 0.2], max: [PLX(f) - PESAWAT_L / 2 - 0.6, PL_Y + 5.3, PL_Z + 0.2] },
];
