/* ================================================================== */
/* Kamera & tata letak "Mobil Jemuran" (murni, tanpa React) — dicek:   */
/*   bash scripts/qa/cek_kamera.sh mobil-jemuran                        */
/* Dunia: gang perumahan, jalan di sepanjang sumbu x (z = 0, lebar 5). */
/* Sisi utara (z < 0): rumah "gue" (x = 0), rumah tetangga (x = 9),    */
/* rumah kiri (x = -9); pagar di z = -4,3. Sisi selatan (z > 0): tiga  */
/* rumah seberang menghadap -z. Garasi sewaan di ujung gang (x = -18). */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganRumah, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import { ikut, serah } from "../../camera/ikutSubjek";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, di, akhir } = L;
export const TOTAL: number = TIMING.total;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------------------------------------------------------------- tata letak */
export const RUMAH_GUE: V3 = [0, 0, -8], RUMAH_TET: V3 = [9, 0, -8], RUMAH_KIRI: V3 = [-9, 0, -8];
export const SEBERANG: V3[] = [[-5, 0, 8.6], [4, 0, 8.6], [13, 0, 8.6]];
/** papan "FASILITAS UMUM" di trotoar kanan gerbang */
export const PAPAN: V3 = [2.3, 0, -3.45];
export const PAGAR_Z = -4.3;
/** mobil tetangga: Volvo S90 BlenderKit ×0,92 (4,6 × 1,85 × 1,32 m), sumbu panjang di x, moncong ke +x — pas depan gerbang */
export const MOBIL: V3 = [0.2, 0, -1.45];
export const MOBIL_SKALA = 0.92; // model asli 5,0 m → 4,6 m (sedan nyata di samping tokoh 1,6 m)
export const MOBIL_GLB = "models/kit/blendkit/mobil/volvo-s90.glb";
export const MOBIL_PJ = 2.3, MOBIL_LB = 0.93; // setengah panjang & setengah lebar (m)
export const MOBIL_ATAP_Y = 1.33, MOBIL_KAP: V3 = [1.55, 0.86, -1.45];
/** titik tengah atap (kaca depan–belakang), sedikit ke belakang dari pusat */
export const MOBIL_ATAP_X = MOBIL[0] - 0.38;
export const MOTOR: V3 = [0, 0, -5.55]; // skuter 1,85 m, moncong +z; ujung depan ±0,3 m dari gerbang
export const KURSI_TERAS: V3 = [-2.3, 0, -5.4];
export const LAMPU: V3 = [3.9, 0, -3.8];
export const GARASI_SEWA: V3 = [-18, 0, -7.6];
export const MOBIL_SEWA: V3 = [-18, 0, -7.5];

/* ---------------------------------------------------------------- waktu hari & kejadian */
/** malam 0..1: baris 0–1 (mobil diparkir malam), pagi mulai baris 2 */
export const NIGHT: number[][] = [[0, 1], [ls(2) - 14, 1], [ls(2) + 4, 0], [TOTAL, 0]];
export const nightAt = (f: number) => Math.min(1, Math.max(0, splinePchip(NIGHT, f)[0]));
/** benda "fasilitas umum" muncul tepat di kata kerjanya */
export const SANGKAR_T = wf(12, 5);   // "gantung"
export const TAMPAH_T = wf(13, 3);    // "jemur"
export const KELERENG_T = wf(14, 4);  // "buat main"
export const PAPAN_T = wf(11, 7);     // "Gratis" → kertas di kaca mobil
/** mobil di depan gerbang sampai baris 22; sesudahnya di garasi sewaan */
export const mobilDiGerbang = (f: number) => f < ls(22);
/** baris 2: gue dorong motor, mentok gerbang 3× (tepat SFX "kekunci", "di", "pagar") */
export const MOTOR_TABRAK = [wf(2, 3), wf(2, 4), wf(2, 6) + 7];
export const motorDz = (f: number) => {
  if (f < ls(2) || f >= ls(3)) return 0;
  let dz = 0;
  for (const h of MOTOR_TABRAK) {
    if (f >= h - 14 && f < h) dz = Math.max(dz, 0.28 * Math.pow((f - (h - 14)) / 14, 2));
    else if (f >= h && f < h + 9) dz = Math.max(dz, 0.28 - 0.24 * smooth((f - h) / 9));
  }
  return dz;
};
/** getaran gerbang sesudah tiap tabrakan (radian kecil) */
export const gerbangGetar = (f: number) => {
  for (const h of MOTOR_TABRAK) if (f >= h && f < h + 12) return Math.sin((f - h) * 2.4) * 0.05 * (1 - (f - h) / 12);
  return 0;
};
/** daun & debu menumpuk selama "tiga hari" (baris 7) */
export const debuAt = (f: number) => (f < ls(22) ? smooth((f - ls(7)) / Math.max(20, akhir(7) - ls(7))) : 0);

/* ---------------------------------------------------------------- posisi tokoh (dipakai index.tsx & QA kamera) */
export type Pos = { at: V3; ada: boolean; jalan?: number };
const NO: Pos = { at: [0, 0, 0], ada: false };
const antara = (f: number, a: number, b: number) => f >= a && f < b;
/** jalur jalan bertitik + fase jalan (0 = diam) */
const jalur = (f: number, a: number, b: number, pts: V3[]): Pos => {
  const t = Math.min(1, Math.max(0, (f - a) / Math.max(1, b - a)));
  const n = pts.length - 1, k = Math.min(n - 1, Math.floor(t * n)), u = t * n - k;
  return { at: lerpV(pts[k], pts[k + 1], u), ada: true, jalan: t > 0 && t < 1 ? 1 : 0 };
};

export const TET_TEGUR: V3 = [1.1, 0, 0.6], GUE_TEGUR: V3 = [-0.9, 0, 0.6];
export const TET_JALAN_KONDANGAN = wf(15, 8); // tiba di mobil saat "buru-buru"
export const tetAt = (f: number): Pos => {
  if (f < ls(1) + 10) return jalur(f, 0, ls(1) + 6, [[2.6, 0, 0.4], [6.0, 0, 0.2], [6.8, 0, -3.6]]);
  if (antara(f, ls(3), ls(8))) return { at: TET_TEGUR, ada: true };
  if (antara(f, ls(15), ls(21))) return jalur(f, ls(15), TET_JALAN_KONDANGAN, [[6.7, 0, -6.9], [6.8, 0, -3.6], [6.0, 0, 0.6], [2.5, 0, 0.6]]);
  if (antara(f, ls(21), ls(22))) return { at: [4.4, 0, -3.15], ada: true };
  if (antara(f, ls(22), ls(23))) return { at: [-16.2, 0, -2.4], ada: true };
  return NO;
};
export const gueAt = (f: number): Pos => {
  if (antara(f, ls(2), ls(3))) return { at: [MOTOR[0] - 0.6, 0, MOTOR[2] + 0.35 + motorDz(f)], ada: true };
  if (antara(f, ls(3), ls(8))) return { at: GUE_TEGUR, ada: true };
  if (antara(f, ls(8), ls(12))) return { at: [KURSI_TERAS[0], 0, KURSI_TERAS[2] + 0.1], ada: true };
  if (antara(f, ls(12), ls(22))) return { at: [-2.5, 0, -4.85], ada: true };
  if (f >= ls(23)) return { at: [KURSI_TERAS[0], 0, KURSI_TERAS[2] + 0.1], ada: true };
  return NO;
};
export const DARTO_DI: V3 = [-1.35, 0, 0.35];
export const dartoAt = (f: number): Pos => {
  if (antara(f, ls(12) - 90, ls(22))) return jalur(f, ls(12) - 90, SANGKAR_T - 4, [[-7.6, 0, 1.9], [-3.4, 0, 1.9], DARTO_DI]);
  return NO;
};
export const RATMI_DI: V3 = [2.85, 0, -0.2];
export const ratmiAt = (f: number): Pos => {
  if (antara(f, ls(12) + 20, ls(22))) return jalur(f, ls(12) + 20, TAMPAH_T - 4, [[6.8, 0, -3.6], [4.6, 0, -2.4], RATMI_DI]);
  return NO;
};
/** warga satu gang menonton di trotoar selatan (baris 16–21) */
export const WARGA_DI: V3[] = [[-3.4, 0, 3.1], [-2.2, 0, 3.35], [-4.6, 0, 2.9], [6.3, 0, 3.2], [7.5, 0, 3.0]];
export const wargaAt = (f: number, i: number): Pos => (antara(f, ls(16), ls(22)) ? { at: WARGA_DI[i], ada: true } : NO);
export const ANAK_DI: V3[] = [[-0.55, 0, 0.7], [0.35, 0, 1.0], [1.15, 0, 0.75]];
export const anakAt = (f: number, i: number): Pos => (antara(f, ls(14) - 6, ls(22)) ? { at: ANAK_DI[i], ada: true } : NO);

/* ---------------------------------------------------------------- kunci kamera */
const MOB_TENGAH: V3 = [MOBIL[0], 0.9, MOBIL[2]];
export const KUNCI: KunciKamera[] = [
  // 0 malam: tetangga baru turun dari mobil, kamera rendah menyusuri bodi (in medias res)
  [0, -3.8, 1.15, 2.9, 1.6, 0.95, -1.0, 44, 6],
  [akhir(0) - 4, -1.6, 1.45, 3.4, 4.2, 1.0, -1.6, 42, 0],
  // 1 mobil baru mengilap, tanpa garasi
  [ls(1) + 8, 4.6, 0.75, 1.9, 0.0, 0.8, -1.5, 40, -5],
  [akhir(1) - 14, 3.6, 0.95, 2.4, -0.6, 0.85, -1.5, 40, 0],
  // 2 pagi: crane tinggi dari teras — gue dorong motor mentok gerbang, mobil menghalang di balik pagar
  [ls(2) - 1, 3.5, 0.97, 2.45, -0.6, 0.85, -1.5, 40, 0],
  [ls(2), -0.8, 3.7, -6.95, 0.0, 0.2, -3.9, 58, 0],
  [akhir(2) - 4, -0.75, 3.4, -6.95, -0.2, 0.4, -3.7, 56, 0],
  // 3–4 tegur → "Santai, Mas" (naik lewat atas mobil ke jalan)
  [ls(3) - 1, -0.75, 3.4, -6.95, -0.2, 0.4, -3.7, 56, 0],
  [ls(3), 0.1, 1.5, 5.7, 0.1, 1.15, 0.6, 50, 0],
  [ls(3) + 10, 0.1, 1.5, 5.4, 0.1, 1.15, 0.6, 50, 4],
  [akhir(3) - 4, 0.1, 1.45, 4.9, 0.1, 1.15, 0.6, 48, 0],
  [ls(4) + 8, 0.6, 1.5, 3.6, 1.1, 1.3, 0.6, 38, -3],
  [akhir(4) - 4, 0.65, 1.5, 3.3, 1.1, 1.32, 0.6, 36, 0],
  // 5 Perda: gue
  [ls(5) + 10, -0.3, 1.5, 3.5, -0.9, 1.3, 0.6, 38, 3],
  [akhir(5) - 4, -0.35, 1.5, 3.2, -0.9, 1.32, 0.6, 36, 0],
  // 6 tetangga ketawa
  [ls(6) + 8, 0.6, 1.42, 3.1, 1.1, 1.35, 0.6, 36, -3],
  [akhir(6) - 4, 0.65, 1.42, 2.9, 1.1, 1.35, 0.6, 34, 0],
  // 7 tiga hari: crane tinggi di atas mobil
  [ls(7) + 10, 3.2, 6.6, 6.4, 0.2, 0.5, -1.5, 46, -6],
  [akhir(7) - 3, -2.6, 6.2, 6.2, 0.2, 0.5, -1.6, 46, 0],
  // 8–9 "Oke." — gue di teras, mikir licik
  [ls(8) + 10, -0.85, 1.6, -4.75, -2.3, 0.95, -5.3, 40, 4],
  [akhir(9) - 4, -1.05, 1.55, -4.85, -2.3, 0.95, -5.3, 36, 0],
  // 10–11 grup WhatsApp RT
  [ls(10) + 8, -0.95, 1.6, -4.8, -2.3, 1.0, -5.35, 40, -3],
  [akhir(11) - 4, -1.0, 1.4, -4.9, -2.3, 1.0, -5.35, 36, 0],
  // 12 Pak Darto + sangkar burung di atap (naik lewat atas pagar kiri)
  [ls(12) - 2, -3.9, 2.4, -3.4, -1.6, 1.2, -1.0, 44, 0],
  [ls(12) + 10, -5.2, 1.8, 3.8, -1.0, 1.3, -0.8, 44, -4],
  [akhir(12) - 4, -3.0, 2.1, 3.2, -0.6, 1.5, -1.0, 42, 0],
  // 13 Bu Ratmi + tampah kerupuk di kap mesin
  [ls(13) + 8, 5.9, 1.8, 1.8, 2.2, 1.05, -1.3, 42, 5],
  [akhir(13) - 4, 5.4, 1.85, 1.5, 2.2, 1.05, -1.3, 40, 0],
  // 14 anak-anak main kelereng di bayangan mobil (kamera rendah)
  [ls(14) + 6, 0.3, 0.62, 3.6, 0.3, 0.45, 0.4, 42, 0],
  [akhir(14) - 3, 0.0, 0.7, 3.3, 0.3, 0.5, 0.2, 40, 0],
  // 15 tetangga keluar pakai batik, buru-buru
  [ls(15) + 8, 6.4, 1.6, 3.4, 8.6, 1.2, -4.8, 44, -4],
  [TET_JALAN_KONDANGAN - 6, 5.6, 1.6, 3.9, 3.8, 1.2, 0.2, 44, 0],
  [akhir(15) - 3, 4.8, 1.6, 3.6, 2.6, 1.3, 0.4, 42, 0],
  // 16 mukanya pucat (close-up)
  [ls(16) + 6, 2.75, 1.35, 2.45, 2.5, 1.2, 0.6, 38, 0],
  [akhir(16) - 3, 2.7, 1.35, 2.3, 2.5, 1.2, 0.6, 36, 0],
  // 17 "Ini mobil saya!" — mundur memperlihatkan mobil jadi pasar
  [ls(17) + 6, 0.8, 2.4, 5.6, 1.5, 1.0, -0.6, 46, -4],
  [akhir(17) - 3, 0.8, 2.7, 6.1, 1.5, 1.0, -0.7, 48, 0],
  // 18 Bu Ratmi: "Sabar, Pak…"
  [ls(18) - 1, 0.8, 2.7, 6.1, 1.5, 1.0, -0.7, 48, 0],
  [ls(18), 4.9, 1.45, 1.0, 2.85, 1.25, -0.2, 38, 3],
  [akhir(18) - 4, 4.7, 1.45, 0.85, 2.85, 1.25, -0.2, 36, 0],
  // 19 Pak Darto: "Kan jalan milik negara."
  [ls(19) + 1, 3.4, 2.4, 3.2, 0.5, 1.3, 0.3, 42, 0],
  [ls(19) + 8, -1.9, 1.45, 2.7, -1.35, 1.3, 0.35, 38, -3],
  [akhir(19) - 4, -1.8, 1.45, 2.5, -1.35, 1.3, 0.35, 36, 0],
  // 20 satu gang ketawa (lebar, dari celah rumah seberang)
  [ls(20) + 4, -0.5, 3.4, 6.0, 0.4, 0.9, -1.4, 50, 0],
  [akhir(20) - 2, -0.5, 3.6, 6.1, 0.4, 0.9, -1.5, 52, 0],
  // 21 nunggu kerupuk kering, duduk di trotoar
  [ls(21) + 8, 6.4, 1.3, -0.8, 4.4, 0.8, -3.15, 40, 4],
  [akhir(21) - 8, 6.0, 1.3, -1.0, 4.4, 0.8, -3.15, 36, 0],
  // 22 terbang ke ujung gang: garasi sewaan
  [ls(22) + 4, 1.0, 3.4, 3.4, -6.0, 1.4, -2.0, 48, -8],
  [di(22, 0.45), -11.0, 2.6, 2.6, -18.0, 1.3, -4.6, 46, -4],
  [akhir(22) - 4, -13.4, 2.2, 2.4, -18.0, 1.2, -4.8, 44, 0],
  // 23 balik ke teras, ngopi santai
  [ls(23) - 1, -13.4, 2.2, 2.4, -18.0, 1.2, -4.8, 44, 0],
  [ls(23), -0.85, 1.55, -4.75, -2.3, 0.95, -5.3, 40, 0],
  [ls(23) + 16, -0.9, 1.55, -4.8, -2.3, 0.95, -5.3, 40, 4],
  [akhir(23) - 4, -1.0, 1.5, -4.85, -2.3, 0.95, -5.3, 38, 0],
  [ls(24) - 1, -1.0, 1.5, -4.85, -2.3, 0.95, -5.3, 38, 0],
  // 24–25 crane naik di atas gang: pesan moral
  [ls(24), -0.5, 3.2, 5.6, 0, 0.8, -3.0, 50, 0],
  [akhir(25) - 4, -0.5, 9.2, 8.6, 0, 0.5, -3.4, 54, 0],
  // 26 ajakan: gue menunjuk kamera
  [ls(26) - 1, -0.5, 9.2, 8.6, 0, 0.5, -3.4, 54, 0],
  [ls(26), -1.1, 1.4, -5.0, -2.3, 1.05, -5.35, 40, 0],
  [TOTAL, -1.2, 1.4, -5.05, -2.3, 1.05, -5.35, 36, 0],
];

/* ---------------------------------------------------------------- uji standar v2 (hook 0 – ls(2)) */
/** true = hook memakai kamera ikut-subjek v2 (komposisi HookMobilJemuranV2). Diset oleh komponen sebelum render frame. */
export let HOOK_V2 = false;
export const setHookV2 = (b: boolean) => { HOOK_V2 = b; };
const tetJalur = (f: number): V3 => tetAt(Math.max(0, f)).at;
/** kamera hook v2: ikut tetangga (lensa lebar, ±2 m, tokoh ±45% layar) lalu serah ke mobil baru tanpa potongan */
export const camHookV2 = (f: number): Cam => {
  const A = (g: number) => ikut(tetJalur, g, { offset: [-1.9, 1.05, 2.3], bidik: [-0.7, 0.8, -0.5], fov: 64, lag: 7, roll: 4 * Math.cos(g / 40) });
  const B = (g: number): Cam => {
    const k = smooth((g - 96) / 90);
    return { pos: lerpV([3.3, 0.85, 1.9], [2.2, 0.72, 0.75], k), look: lerpV([0.9, 0.85, -1.4], [0.4, 0.8, -1.45], k), fov: 62 - 4 * k, roll: -3 * (1 - k) };
  };
  return serah(f, 78, 112, A, B);
};
export const camAt = (f: number): Cam => {
  if (HOOK_V2 && f < ls(2)) return camHookV2(f);
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/* ---------------------------------------------------------------- halangan untuk QA kamera */
export const halangan = (f: number): Halangan[] => {
  const out: Halangan[] = [
    halanganRumah("rumah gue", RUMAH_GUE, 0, 1),
    halanganRumah("rumah tetangga", RUMAH_TET, 0, 1),
    halanganRumah("rumah kiri", RUMAH_KIRI, 0, 1),
    ...SEBERANG.map((p, i) => halanganRumah(`rumah seberang ${i}`, p, Math.PI, 1)),
    { nama: "pagar gue kiri", bentuk: "kotak", min: [-3.6, 0, PAGAR_Z - 0.15], max: [-1.2, 1.3, PAGAR_Z + 0.15] },
    { nama: "pagar gue kanan", bentuk: "kotak", min: [1.2, 0, PAGAR_Z - 0.15], max: [3.6, 1.3, PAGAR_Z + 0.15] },
    { nama: "gerbang gue", bentuk: "kotak", min: [-1.2, 0, PAGAR_Z - 0.1], max: [1.2, 1.3, PAGAR_Z + 0.1] },
    { nama: "motor", bentuk: "kotak", min: [MOTOR[0] - 0.4, 0, MOTOR[2] - 0.95], max: [MOTOR[0] + 0.4, 1.2, MOTOR[2] + 0.95] },
    { nama: "lampu jalan", bentuk: "kotak", min: [LAMPU[0] - 0.15, 0, LAMPU[2] - 0.15], max: [LAMPU[0] + 1.2, 5.1, LAMPU[2] + 0.15] },
    { nama: "papan fasilitas", bentuk: "kotak", min: [PAPAN[0] - 0.7, 0, PAPAN[2] - 0.1], max: [PAPAN[0] + 0.7, 1.9, PAPAN[2] + 0.1] },
    { nama: "garasi sewaan", bentuk: "kotak", min: [GARASI_SEWA[0] - 2.5, 0, GARASI_SEWA[2] - 3.2], max: [GARASI_SEWA[0] + 2.5, 3.4, GARASI_SEWA[2] + 3.2] },
  ];
  if (mobilDiGerbang(f)) out.push({ nama: "mobil tetangga", bentuk: "kotak", min: [MOBIL[0] - MOBIL_PJ, 0, MOBIL[2] - MOBIL_LB], max: [MOBIL[0] + MOBIL_PJ, 1.4, MOBIL[2] + MOBIL_LB] });
  else out.push({ nama: "mobil di garasi sewaan", bentuk: "kotak", min: [MOBIL_SEWA[0] - MOBIL_LB, 0, MOBIL_SEWA[2] - MOBIL_PJ], max: [MOBIL_SEWA[0] + MOBIL_LB, 1.4, MOBIL_SEWA[2] + MOBIL_PJ] });
  const tokoh: [string, Pos, number, boolean][] = [
    ["Gue", gueAt(f), 1.7, (f >= ls(8) && f < ls(12)) || f >= ls(23)],
    ["Tetangga", tetAt(f), 1.72, (f >= ls(3) && f < ls(8)) || (f >= ls(16) && f < ls(17))],
    ["Pak Darto", dartoAt(f), 1.62, f >= ls(19) && f < ls(20)],
    ["Bu Ratmi", ratmiAt(f), 1.6, f >= ls(18) && f < ls(19)],
    ...WARGA_DI.map((_, i) => [`Warga ${i}`, wargaAt(f, i), 1.68, false] as [string, Pos, number, boolean]),
    ...[0, 1, 2].map((i) => [`Anak ${i}`, anakAt(f, i), 0.9, f >= ls(14) && f < ls(15)] as [string, Pos, number, boolean]),
  ];
  for (const [n, p, h, cu] of tokoh) if (p.ada) out.push(halanganTokoh(n, p.at, h, { closeUp: cu }));
  return out;
};

/** dipakai index.tsx: titik tengah mobil (fokus DoF) */
export const MOBIL_TENGAH = MOB_TENGAH;
