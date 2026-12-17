/* ================================================================== */
/* Kamera INTERAKTIF "Indonesia Menjajah Belanda" v3                  */
/* Drone crane (y = 11–14 m), swoop-dive FPV (roll ±10–14°), orbit    */
/* dinamis, impact shake, + nol tabrakan & nol over-zoom!             */
/*   bash scripts/qa/cek_kamera.sh indo-belanda                       */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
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

/* ---------------------------------------------------------------- kehadiran properti per babak */
export const koperasiOnAt = (f: number) => (f < ls(5) - 10 ? 0 : smooth((f - (ls(5) - 10)) / 14));
export const tulipOnAt = (f: number) => (f < ls(7) - 10 ? 0 : smooth((f - (ls(7) - 10)) / 14));
export const rondaOnAt = (f: number) => (f < ls(10) - 10 ? 0 : smooth((f - (ls(10) - 10)) / 14));
export const warungOnAt = (f: number) => (f < ls(11) - 10 ? 0 : smooth((f - (ls(11) - 10)) / 14));
export const demoOnAt = (f: number) => (f < ls(16) - 8 ? 0 : smooth((f - (ls(16) - 8)) / 12));

/* ---------------------------------------------------------------- posisi 3 tokoh utama bergerak aktif di kota pelabuhan luas */
export type Pos = { at: V3; ada: boolean };

export const laksamanaAt = (f: number): Pos => {
  if (f < ls(3)) return { at: lerpV([-3.2, 0.29, 1.5], [-0.8, 0.29, 1.5], smooth(f / ls(3))), ada: true };
  if (f < ls(5)) return { at: [-2.0, 0.29, 1.5], ada: true };
  if (f < ls(7)) return { at: [-6.1, 0.29, 1.5], ada: true }; // S2b: di Koperasi Rempah Nusantara (x = -7.5)
  if (f < ls(10)) return { at: [6.8, 0.29, 1.8], ada: true }; // S3: mengawasi Ladang Tanam Paksa Tulip & Keju
  if (f < ls(11)) return { at: [15.8, 0.29, 1.6], ada: true }; // S4a: melambai di depan Pos Ronda & Kincir Angin
  if (f < ls(14)) return { at: [-15.2, 0.29, 1.7], ada: true }; // S4b: mengaduk soto di Warung Pecel Lele Van Amsterdam
  return { at: [-1.45, 0.29, 1.9], ada: true }; // S5-S6: panggung demo rendang & selebrasi!
};

export const janAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [2.8, 0.29, 1.6], ada: true };
  if (f < ls(5)) return { at: lerpV([0.8, 0.29, 1.7], [1.6, 0.29, 2.3], smooth((f - ls(3)) / 24)), ada: true }; // mundur kaget saat kapal bersandar!
  if (f < ls(7)) return { at: [-4.6, 0.29, 1.8], ada: true }; // terheran di Koperasi Rempah
  if (f < ls(10)) return { at: [8.4, 0.29, 1.85], ada: true }; // mencangkul ladang tulip
  if (f < ls(11)) return { at: [18.4, 0.29, 1.8], ada: true }; // di samping Pos Ronda
  if (f < ls(14)) return { at: lerpV([-12.5, 0.29, 2.2], [-14.0, 0.29, 2.0], smooth((f - ls(11)) / 42)), ada: true }; // berjalan semangat ke warung Pecel Lele!
  return { at: [0.15, 0.29, 2.0], ada: true }; // S5-S6: memimpin demo resep rendang!
};

export const pieterAt = (f: number): Pos => {
  if (f < ls(3)) return { at: [4.3, 0.29, 1.7], ada: true };
  if (f < ls(5)) return { at: lerpV([2.2, 0.29, 1.8], [3.0, 0.29, 2.4], smooth((f - ls(3)) / 26)), ada: true }; // lompat mundur kaget!
  if (f < ls(7)) return { at: [-3.4, 0.29, 1.9], ada: true };
  if (f < ls(10)) return { at: lerpV([11.8, 0.29, 1.7], [10.4, 0.29, 1.7], smooth((f - ls(9)) / 36)), ada: true }; // angkut peti keju ke kapal
  if (f < ls(14)) return { at: [-18.2, 0.29, 2.1], ada: true }; // antre soto di warung
  return { at: [1.75, 0.29, 2.0], ada: true }; // S5-S6: ketagihan rendang & lompat selebrasi!
};

/** Posisi kerumunan warga Belanda & Nusantara yang ikut bereaksi & lompat merdeka! */
export const CROWD_DEMO: [number, number][] = [
  [-4.4, 2.5], [-3.0, 2.8], [-1.9, 3.2], [2.9, 2.8], [4.3, 2.5],
  [-3.8, 4.1], [-1.0, 4.2], [1.4, 4.2], [3.6, 4.0],
];

/** Jadwal guncangan kamera saat benturan (kapal bersandar & demo rendang meledak!) */
export const SHAKE_AT = [ls(3) + 12, ls(15) + 4, ls(16) + 8];
export const shakeAt = (f: number): V3 => {
  let a = 0;
  for (const t of SHAKE_AT) {
    const u = f - t;
    if (u >= 0 && u < 16) a = Math.max(a, (1 - u / 16) * 0.11);
  }
  return [Math.sin(f * 2.3) * a, Math.cos(f * 2.9) * a, 0];
};

/* ---------------------------------------------------------------- kamera INTERAKTIF: Drone Crane + Swoop-Dive + Orbit! */
export const KUNCI: KunciKamera[] = [
  // 0-2 HOOK: low-angle dinamis menyapu kapal Jong berlayar masuk -> whip-pan ke kapal Belanda kecil -> DRONE CRANE NAIK memperlihatkan seluruh pelabuhan luas!
  [0, -4.6, 1.55, 8.2, -3.5, 2.2, -5.8, 46, 10],
  [di(0, 0.65), 1.8, 2.1, 8.6, -2.2, 2.1, -5.8, 46, 4],
  [ls(1) + 4, 6.2, 2.2, 8.2, 4.8, 1.6, -5.2, 46, -10],
  [ls(2) - 4, 3.6, 4.6, 11.2, 0.5, 1.8, -4.5, 48, -6],
  [di(2, 0.72), -0.5, 11.2, 13.4, -0.5, 1.6, -6.5, 50, 5],

  // 3-4 PENDARATAN: SWOOP-DIVE cepat dari langit turun ke dermaga tepat saat Jong bersandar -> dorong masuk ke Jan & Pieter melongo!
  [ls(3) + 10, 3.6, 3.2, 9.2, 0.8, 1.6, -1.5, 46, 12],
  [ls(4) - 2, 3.2, 1.65, 6.2, 2.1, 1.35, 1.8, 44, -3],
  [di(4, 0.75), 1.4, 1.55, 5.8, 2.2, 1.35, 2.1, 42, 0],

  // 5-6 KOPERASI REMPAH: sapuan FPV miring kiri menuju alun-alun Koperasi Rempah Nusantara (-7.5) & orbit santai saat karung pala melayang!
  [ls(5) + 10, -4.2, 2.6, 7.6, -7.2, 1.6, 0.2, 46, 11],
  [ls(6) - 2, -8.8, 1.95, 6.6, -6.8, 1.45, 0.6, 44, -4],
  [ls(7) - 4, -5.4, 2.4, 7.2, -6.2, 1.4, 0.8, 45, 0],

  // 7-9 TANAM PAKSA TULIP & KEJU: TERBANG MELINTASI PELABUHAN (naik ke y=6.5, banking -13°) lalu menukik mulus ke ladang tulip (+9.2) & orbit keju terbang!
  [di(7, 0.35), 2.5, 6.8, 11.5, 8.2, 1.6, 0.4, 48, -13],
  [ls(8) + 6, 7.2, 2.2, 7.6, 9.4, 1.35, 0.8, 45, 6],
  [ls(9) + 6, 12.2, 2.1, 7.4, 10.2, 1.4, 0.7, 45, -5],
  [ls(10) - 4, 13.0, 2.8, 8.6, 11.5, 1.5, 0.2, 46, 0],

  // 10 POS RONDA & KINCIR ANGIN (+17.2): sudut rendah heroik menengadah memperlihatkan Pos Ronda + Kincir raksasa + langit golden hour!
  [ls(10) + 10, 14.2, 1.75, 8.2, 17.8, 2.35, -0.8, 48, -9],
  [di(10, 0.62), 15.8, 2.6, 8.8, 18.0, 2.4, -1.2, 48, 0],

  // 11-13 WARUNG PECEL LELE VAN AMSTERDAM (-16.8): DRONE ARCH TINGGI mulus menyapu kota pelabuhan (y=11 m!) lalu menukik ke warung penuh uap!
  [ls(11) - 4, 6.0, 9.8, 12.8, -4.0, 2.2, -1.5, 50, 12],
  [ls(11) + 18, -7.5, 8.2, 11.8, -15.5, 1.8, 0.4, 48, 10],
  [ls(11) + 38, -14.0, 2.4, 8.6, -16.4, 1.6, 0.6, 46, 5],
  [ls(12) + 8, -15.8, 1.9, 7.8, -16.2, 1.5, 0.8, 44, -4],
  [ls(13) + 8, -14.2, 1.75, 7.2, -15.2, 1.45, 1.2, 44, 0],

  // 14-16 PEMBALIKAN RENDANG & DEMO MERDEKA: sapuan cepat balik ke alun-alun tengah (x=0) -> close-medium Pieter kepedasan -> tarik rendah menampakkan kerumunan demo!
  [ls(14) + 14, -4.5, 4.2, 10.2, 0.6, 1.5, 1.5, 46, -11],
  [ls(15) + 8, 2.4, 1.65, 6.0, 1.6, 1.35, 1.9, 43, 4],
  [ls(16) + 8, -1.8, 1.55, 7.6, 0.15, 1.75, 1.4, 46, -6],
  [ls(17) - 4, 2.2, 2.2, 9.2, 0.15, 1.7, 1.4, 46, 4],

  // 17-19 PAYOFF & GRAND FINALE: CRANE-ORBIT EPIK naik tinggi ke y=13 m menampakkan kerumunan lompat + konfeti + 3 Jong + kanal reflektif + 3 kincir + seluruh kota!
  [ls(17) + 12, -2.5, 3.2, 10.4, 0.1, 1.8, 0.5, 48, 7],
  [ls(18) + 8, 1.8, 8.2, 13.2, 0.0, 1.9, -2.5, 48, -5],
  [TOTAL, 0.0, 13.2, 14.5, 0.0, 1.6, -5.5, 50, 0],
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
    { nama: "kapal belanda kanan", bentuk: "kotak", min: [3.4, 0, -7.2], max: [7.4, 3.8, -4.4] },
    { nama: "kincir kanan", bentuk: "kotak", min: [17.0, 0, -5.8], max: [22.0, 8.6, -1.2] },
    { nama: "papan koperasi", bentuk: "kotak", min: [-9.0, 0, -0.8], max: [-6.0, 2.8, 0.6] },
    { nama: "pos ronda", bentuk: "kotak", min: [15.8, 0, -1.4], max: [18.7, 3.3, 1.4] },
    { nama: "warung pecel", bentuk: "kotak", min: [-19.4, 0, -1.4], max: [-14.2, 3.1, 1.8] },
    { nama: "ladang tulip", bentuk: "kotak", min: [6.4, 0, -0.8], max: [12.8, 2.0, 1.6] },
    { nama: "rumah belakang 1", bentuk: "kotak", min: [-22, 0, 14.5], max: [-14, 7.5, 20.5] },
    { nama: "rumah belakang 2", bentuk: "kotak", min: [-10, 0, 14.5], max: [-2, 5.5, 20.5] },
    { nama: "rumah belakang 3", bentuk: "kotak", min: [3, 0, 14.5], max: [11, 7.5, 20.5] },
    { nama: "rumah belakang 4", bentuk: "kotak", min: [15, 0, 14.5], max: [23, 5.5, 20.5] },
  ];
  if (l.ada) out.push(halanganTokoh("Laksamana", l.at, 1.68));
  if (j.ada) out.push(halanganTokoh("Jan", j.at, 1.66));
  if (p.ada) out.push(halanganTokoh("Pieter", p.at, 1.64));
  return out;
};
