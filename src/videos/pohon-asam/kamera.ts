/* ================================================================== */
/* Kamera & tata letak "Pohon Asam" (murni, tanpa React) — dicek dulu: */
/*   bash scripts/qa/cek_kamera.sh pohon-asam                            */
/* Waktu relatif kalimat lewat ls/wf/di (src/engine/linimasa.ts).       */
/* Dunia: pohon asam di (0,0,0), tikar di bawah dahan lapuk (+x), pos   */
/* ronda di barat (-7,0,3), jalan kampung di z = 9.                     */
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
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------------------------------------------------------------- tata letak */
export const JALAN_Z = 9;
export const POS: V3 = [-7, 0, 3];            // pos ronda (bale bambu 2,4 × 1,6, atap 2,6 m)
export const BALE_Y = 0.5;
export const PAPAN: V3 = [-2.4, 0, 3.7];       // papan aturan
export const TIKAR_Z = 2.0;
export const TIKAR0 = 4.0, TIKAR1 = 2.1;       // pusat x tikar Bagas sebelum/sesudah ditarik
export const BANTAL: V3 = [4.78, 0, TIKAR_Z];  // bantal TIDAK ikut tertarik (dahan jatuh tepat di bantal)
export const GALAH_POS: V3 = [1.8, 0, 3.2];    // berdiri memukul dahan
export const TAG: V3 = [-2.7, 4.25, 1.3];      // label "PENUNGGU" di dahan lapuk kedua
/** dahan lapuk utama: pangkal (patah) → ujung; jatuh ke tanah tepat di atas bantal */
export const DAHAN_A: V3 = [2.7, 4.65, 1.95], DAHAN_B: V3 = [6.5, 5.15, 2.1];
export const DAHAN_JATUH_A: V3 = [3.0, 0.16, 2.0], DAHAN_JATUH_B: V3 = [6.7, 0.16, 2.15];

/** tikar Bagas: pusat x (ditarik Pak Darto tepat di kata "tarik") */
export const tikarX = (f: number) => (f < wf(15, 2) ? TIKAR0 : lerp(TIKAR0, TIKAR1, smooth((f - wf(15, 2)) / 22)));
/** tikar ronda (sore): digeser ke pos di kata "digeser" */
export const tikarRondaX = (f: number) => lerp(3.4, 1.2, smooth((f - wf(7, 7)) / 30));
/** dahan jatuh: 0 = masih di pohon, 1 = di tanah (mendarat tepat di kata "jatuh") */
export const JATUH = wf(16, 3);
export const jatuhAt = (f: number) => { const t = (f - (JATUH - 9)) / 9; return t <= 0 ? 0 : t >= 1 ? 1 : t * t; };
/** retakan dahan: "krek" sore (baris 7), "krek" malam (baris 13–14) → miring sedikit */
export const retakAt = (f: number) => (f < wf(13, 4) ? 0 : f < ls(14) ? 0.04 : f < JATUH - 9 ? 0.09 : 0.09);

/* ---------------------------------------------------------------- waktu hari: malam 0..1, magrib (hook), kilas balik */
export const NIGHT: number[][] = [[0, 0.45], [ls(3) - 12, 0.45], [ls(3) + 4, 0], [ls(9) - 14, 0], [ls(9) + 4, 1], [ls(25) - 12, 1], [ls(25) + 4, 0], [ls(30) - 12, 0], [ls(30) + 4, 1], [TOTAL, 1]];
export const nightAt = (f: number) => Math.min(1, Math.max(0, splinePchip(NIGHT, f)[0]));
/** angin kencang (0..1): jam satu (baris 11) → dahan jatuh */
export const anginAt = (f: number) => (f < ls(11) ? 0.12 : f < ls(17) ? smooth((f - ls(11)) / 30) : Math.max(0.12, 1 - smooth((f - ls(17)) / 60)));

/* ---------------------------------------------------------------- posisi tokoh (dipakai index.tsx & QA kamera) */
export type Pos = { at: V3; ada: boolean };
export const bagasAt = (f: number): Pos => {
  if (f >= ls(3) && f < ls(5)) return { at: lerpV([8.6, 0, 7.3], [4.0, 0, 5.3], smooth((f - ls(3)) / 110)), ada: true };
  if (f >= ls(5) && f < ls(9)) return { at: [4.6, 0, 4.9], ada: true };
  if (f >= ls(9) && f < ls(10)) return { at: [POS[0] + 0.75, BALE_Y, POS[2] + 0.35], ada: true };
  if (f >= ls(10) && f < ls(18)) return { at: [tikarX(f) - 0.25, 0.03, TIKAR_Z + 0.05], ada: true };
  if (f >= ls(25) && f < ls(29)) return { at: GALAH_POS, ada: true };
  if (f >= ls(30)) return { at: [TIKAR0 - 0.25, 0.03, TIKAR_Z + 0.05], ada: true };
  return { at: [0, 0, 0], ada: false };
};
export const dartoAt = (f: number): Pos => {
  if (f >= ls(5) && f < ls(7) + 20) return { at: GALAH_POS, ada: true };
  if (f >= ls(7) + 20 && f < ls(9)) {
    const jalan = smooth((f - ls(7) - 20) / 30), tarik = smooth((f - wf(7, 7)) / 30);
    return { at: [lerp(GALAH_POS[0], 2.4, jalan) - 2.2 * tarik, 0, lerp(GALAH_POS[2], 2.8, jalan)], ada: true };
  }
  if (f >= ls(9) && f < ls(10)) return { at: [POS[0] - 0.7, BALE_Y, POS[2] + 0.35], ada: true };
  if (f >= ls(14) - 10 && f < ls(18)) {
    const lari = smooth((f - ls(14) + 10) / 36), tarik = smooth((f - wf(15, 2)) / 22);
    return { at: [lerp(-1.6, 2.7, lari) - (TIKAR0 - TIKAR1) * tarik, 0, lerp(3.4, 2.75, lari)], ada: true };
  }
  if (f >= ls(25) && f < ls(29)) return { at: [0.1, 0, 4.3], ada: true };
  if (f >= ls(29) && f < ls(30)) return { at: GALAH_POS, ada: true };
  if (f >= ls(30)) return { at: [POS[0] + 0.6, BALE_Y, POS[2] + 0.72], ada: true };
  return { at: [0, 0, 0], ada: false };
};

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
const DH: V3 = [3.4, 4.75, 2.0]; // titik pukul di dahan lapuk
export const KUNCI: KunciKamera[] = [
  // 0 hook (magrib): kamera sudah bergerak, papan aturan → naik memperlihatkan pohon raksasa bergoyang
  [0, -1.4, 1.75, 8.4, -2.3, 1.75, 3.7, 42, 4],
  [di(0, 0.4), -0.6, 1.9, 8.9, -2.1, 1.85, 3.7, 42, 0],
  [ls(1) - 4, 7.0, 3.4, 11.5, 0, 4.8, 0, 46, -6],
  // 1 penunggu: masuk ke bawah kanopi, kalong bergantungan
  [ls(1) + 18, 3.8, 2.2, 6.6, 1.2, 5.2, 2.0, 46, 4],
  [ls(2) - 4, 3.2, 2.4, 6.0, 1.0, 5.4, 2.0, 44, 0],
  // 2 hukuman ronda: sapuan ke pos ronda
  [ls(2) + 16, -4.4, 2.1, 8.2, -7, 1.3, 3, 44, -6],
  [ls(3) - 4, -4.9, 1.9, 7.6, -7, 1.3, 3, 42, 0],
  // 3 Bagas datang (sore)
  [ls(3) + 14, 9.8, 1.6, 11.4, 8.4, 1.1, 7.2, 42, 6],
  [ls(3) + 60, 7.4, 1.6, 10.4, 6.0, 1.1, 6.2, 42, 2],
  [ls(4) - 4, 5.4, 1.6, 9.5, 4.0, 1.1, 5.3, 42, 0],
  // 4 "paling juga kalong": dari belakang Bagas mendongak ke kanopi
  [ls(4) + 12, 5.6, 1.1, 8.2, 2.0, 5.4, 1.0, 46, -5],
  [ls(5) - 4, 5.8, 1.2, 8.4, 2.0, 6.0, 1.0, 48, 0],
  // 5 Pak Darto memukul dahan dengan bambu
  [ls(5) + 14, 2.2, 1.6, 9.9, 2.4, 2.4, 3.0, 44, 4],
  [ls(6) - 4, 2.6, 1.9, 9.3, 2.6, 2.7, 3.0, 44, 0],
  // 6 satu–dua–tiga: dekat dahan
  [ls(6) + 10, 4.9, 3.2, 6.6, DH[0], DH[1], DH[2], 40, 0],
  [ls(7) - 4, 4.6, 3.4, 6.1, DH[0], DH[1], DH[2], 38, 0],
  // 7 krek → tikar ronda digeser ke pos
  [ls(7) + 14, 3.6, 2.4, 9.4, 2.0, 1.4, 2.6, 46, -5],
  [ls(8) - 4, 2.6, 1.8, 8.6, 1.3, 0.9, 2.6, 44, 0],
  // 8 Pak Darto tak pernah menjelaskan (close-up)
  [ls(8) + 12, 1.4, 1.3, 5.6, 0.2, 1.0, 2.8, 36, 0],
  [ls(9) - 4, 1.3, 1.3, 5.4, 0.2, 1.0, 2.8, 34, 0],
  // 9 malam: pos ronda panas, nyamuk
  [ls(9) + 12, -4.4, 1.7, 7.2, -6.8, 1.1, 3.2, 42, 5],
  [ls(10) - 4, -5.0, 1.5, 6.6, -6.8, 1.1, 3.2, 40, 0],
  // 10 Bagas gelar tikar di bawah pohon
  [ls(10) + 12, 4.6, 1.4, 6.8, 4.0, 0.7, 2.0, 42, -4],
  [ls(11) - 4, 4.3, 1.5, 6.2, 3.9, 0.8, 2.0, 40, 0],
  // 11 jam satu, angin kencang: lebar, pohon meliuk
  [ls(11) + 14, 9.5, 3.6, 12.5, 0, 4.6, 0, 48, -7],
  [ls(12) - 4, 10.4, 4.2, 13.4, 0, 5.0, 0.5, 50, -2],
  // 12 kaki bentol (rendah)
  [ls(12) + 12, 5.6, 0.75, 4.9, 3.9, 0.45, 2.0, 38, 0],
  [ls(13) - 4, 5.4, 0.75, 4.6, 3.9, 0.5, 2.0, 36, 0],
  // 13 di atas kepalanya: krek (mendongak)
  [ls(13) + 10, 5.0, 0.9, 4.0, 4.4, 4.8, 2.0, 50, 0],
  [ls(14) - 2, 4.9, 1.0, 3.7, 4.2, 4.9, 2.0, 44, 0],
  // 14 KREK: tusuk ke retakan
  [ls(14) + 6, 4.4, 3.7, 3.9, 3.0, 4.7, 1.95, 34, 0],
  [ls(15) - 2, 4.4, 3.75, 3.8, 3.0, 4.7, 1.95, 32, 0],
  // 15 Pak Darto tarik tikar
  [ls(15) + 8, 2.4, 2.0, 9.6, 2.3, 0.8, 2.2, 46, -5],
  [ls(16) - 4, 3.0, 2.0, 9.8, 3.0, 0.9, 2.1, 46, 0],
  // 16 dahan jatuh tepat di bantal
  [JATUH - 6, 3.1, 2.1, 9.9, 3.1, 1.2, 2.0, 46, 0],
  [JATUH + 14, 3.2, 1.8, 9.0, 3.1, 0.7, 2.0, 46, 3],
  [ls(17) - 4, 3.2, 1.7, 8.8, 3.1, 0.6, 2.0, 46, 0],
  // 17 "penunggunya baru aja lewat, Gas"
  [ls(17) + 12, 1.5, 1.5, 7.0, 1.2, 0.95, 2.4, 42, 3],
  [ls(18) - 4, 1.6, 1.5, 6.7, 1.3, 0.9, 2.4, 40, 0],
  // 18 ternyata bukan setan: naik di atas pohon
  [ls(18) + 14, 4.6, 2.6, 13.0, 2.0, 3.6, 1.0, 50, -5],
  [ls(19) - 4, 5.0, 3.4, 13.6, 1.5, 4.6, 0.5, 50, 0],
  // 19 CO2 malam hari: tepi kanopi
  [ls(19) + 12, 7.5, 5.0, 12.5, 0.5, 7.4, 0.5, 50, 4],
  [ls(20) - 4, 8.2, 5.4, 12.8, 0.5, 7.6, 0.5, 50, 0],
  // 20 kecil, udara terbuka: mundur lebar
  [ls(20) + 14, 11, 6.0, 15, 0, 6.2, 0, 50, -4],
  [ls(21) - 4, 13, 7.0, 13.5, 0, 6.2, 0, 52, 0],
  // 21 bahayanya di atas kepala: dari tikar mendongak
  [ls(21) + 12, 4.8, 1.2, 5.8, 2.7, 4.6, 1.95, 48, 0],
  [ls(22) - 4, 4.6, 1.3, 5.5, 2.7, 4.7, 1.95, 46, 0],
  // 22 dahan lapuk: pangkal patah busuk di tanah
  [ls(22) + 12, 3.0, 0.75, 4.0, 3.1, 0.2, 2.0, 38, 0],
  [ls(23) - 4, 2.7, 0.7, 3.8, 3.1, 0.2, 2.0, 36, 0],
  // 23 petir + BMKG: lebar, badai
  [ls(23) + 14, 15, 4.2, 12.5, 0, 6.0, 0, 46, -6],
  [wf(23, 5) + 20, 13, 3.6, 11.5, 0, 5.6, 0, 46, 0],
  [ls(24) - 4, 9.5, 2.6, 10.5, 0, 4.0, 0, 44, 0],
  // 24 nyamuk malaria & kelabang (makro di tikar)
  [ls(24) + 12, 3.0, 0.55, 3.6, 2.3, 0.1, 2.1, 36, 0],
  [ls(25) - 4, 2.8, 0.5, 3.3, 2.2, 0.1, 2.1, 34, 0],
  // 25 sekarang Bagas yang memukul dahan (sore)
  [ls(25) + 14, 1.6, 1.7, 11.0, 1.7, 2.4, 3.2, 46, -4],
  [ls(26) - 4, 1.9, 1.9, 10.6, 1.9, 2.6, 3.2, 46, 0],
  // 26 satu–dua–tiga
  [ls(26) + 10, 4.9, 3.2, 6.6, DH[0], DH[1], DH[2], 40, 0],
  [ls(27) - 4, 4.6, 3.4, 6.1, DH[0], DH[1], DH[2], 38, 0],
  // 27–28 "penunggu" = label di dahan lapuk lain
  [ls(27) + 12, -0.6, 3.9, 5.0, TAG[0], TAG[1], TAG[2], 38, 4],
  [ls(28) - 4, -0.9, 4.0, 4.6, TAG[0], TAG[1], TAG[2], 36, 0],
  [di(28, 0.5), -1.0, 4.0, 4.4, TAG[0], TAG[1] - 0.1, TAG[2], 34, 0],
  [ls(29) - 4, 0.2, 3.4, 6.4, -2.2, 4.0, 1.6, 42, 0],
  // 29 kilas balik sore: Pak Darto mendengar "krek" sendirian
  [ls(29) + 12, 3.0, 1.8, 9.6, 2.4, 2.4, 3.0, 44, 4],
  [wf(29, 8) - 6, 2.7, 1.35, 6.4, 1.9, 1.15, 3.2, 36, 0],
  [ls(30) - 4, 2.6, 1.35, 6.2, 1.9, 1.15, 3.2, 34, 0],
  // 30 malam itu Pak Darto tak tidur: dari belakang bahunya di pos ronda ke Bagas tidur di bawah pohon
  [ls(30) + 14, -9.9, 1.85, 5.6, 2.0, 1.0, 1.4, 42, 3],
  [di(30, 0.6), -10.1, 1.8, 5.5, 2.0, 0.9, 1.3, 40, 0],
  [TOTAL, -10.2, 1.75, 5.5, 2.2, 0.85, 1.4, 38, 0],
];
export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Penghalang dunia untuk QA kamera. */
export const halangan = (f: number): Halangan[] => {
  const b = bagasAt(f), d = dartoAt(f);
  const closeB = (f >= ls(12) && f < ls(14)) || (f >= ls(15) && f < ls(18));
  const out: Halangan[] = [
    { nama: "batang pohon asam", bentuk: "kotak", min: [-0.75, 0, -0.75], max: [0.75, 4.6, 0.75] },
    { nama: "inti kanopi", bentuk: "kotak", min: [-4.6, 5.8, -4.6], max: [4.6, 9.8, 4.6] },
    { nama: "pos ronda", bentuk: "kotak", min: [POS[0] - 1.4, 0, POS[2] - 1.0], max: [POS[0] + 1.4, 2.9, POS[2] + 1.0] },
    { nama: "papan aturan", bentuk: "kotak", min: [PAPAN[0] - 1.0, 1.0, PAPAN[2] - 0.15], max: [PAPAN[0] + 1.0, 2.3, PAPAN[2] + 0.15] },
    halanganRumah("rumah -14,-6", [-14, 0, -6], 0, 2),
    halanganRumah("rumah 16,-6", [16, 0, -6], 0, 1),
    halanganRumah("rumah depan 1", [1, 0, JALAN_Z + 9], Math.PI, 1),
    halanganRumah("rumah depan 10", [10, 0, JALAN_Z + 9], Math.PI, 2),
  ];
  if (jatuhAt(f) === 0) out.push({ nama: "dahan lapuk", bentuk: "kotak", min: [DAHAN_A[0], DAHAN_A[1] - 0.2, 1.75], max: [DAHAN_B[0], DAHAN_B[1] + 0.2, 2.3] });
  if (b.ada) out.push(halanganTokoh("Bagas", b.at, 1.72, { closeUp: closeB }));
  if (d.ada) out.push(halanganTokoh("Pak Darto", d.at, 1.55, { closeUp: f >= ls(8) && f < ls(9) }));
  return out;
};
