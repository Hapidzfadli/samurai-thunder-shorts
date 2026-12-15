/* ================================================================== */
/* Kamera & tata letak "Nyamuk Hilang" v2 (murni, tanpa React)        */
/* Dicek sebelum render: bash scripts/qa/cek_kamera.sh nyamuk-hilang  */
/*                                                                    */
/* Perbaikan v2:                                                      */
/*  1. Interior Kamar Tidur terpisah di KAMAR_ORIGIN (-48, 0, 0)      */
/*     dengan cut 1-frame bersih (tidur di DALAM kamar, bukan luar!). */
/*  2. Semua kamera luar dimundurkan lega (wide / medium-wide) agar   */
/*     seluruh aksi, properti, papan, & interaksi tokoh terbaca utuh. */
/*  3. Monster Serangga RAKSASA (4-5 m) jelas & utuh di baris 16-20.  */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganRumah, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, akhir } = L;
export const TOTAL: number = TIMING.total;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------------------------------------------------------------- tata letak */
export const KAMAR_ORIGIN: V3 = [-48, 0, 0];
export const JALAN_Z = 7.4;
export const RUMAH_HERO: V3 = [-5.5, 0, -6.2];
export const TONG_AT: V3 = [-1.4, 0, -0.6];
export const WARUNG_AT: V3 = [6.8, 0, -2.8];
export const PAPAN_DBD: V3 = [2.2, 0, -2.2];
export const PAPAN_DATA: V3 = [1.8, 0, -1.8];
export const PAPAN_LOWONG: V3 = [0.6, 0, -1.9];
export const KOLAM_AT: V3 = [16.2, 0, -2.2];
export const PAPAN_KOLAM: V3 = [17.4, 0, -4.8];
export const BURUNG_AT: V3 = [14.0, 0, -4.6];
export const BUNGA_AT: V3 = [20.2, 0, -0.4];

/* ---------------------------------------------------------------- status kamar & tidur */
/** Apakah adegan sedang di dalam KamarTidur (hook baris 0 & tidur nyenyak baris 3) */
export const diKamar = (f: number) => f < ls(1) || (f >= ls(3) && f < ls(4));

/** Frame tepukan hook & sengatan monster (untuk ImpactBurst + tremor kamera) */
export const TEPUK_AT = wf(0, 1);
export const SENGAT_AT = wf(17, 5);

/** Apakah Kamu sedang benar-benar BERBARING TIDUR di atas kasur di dalam kamar */
export const sedangTidur = (f: number) => f < TEPUK_AT - 6 || (f >= ls(3) && f < ls(4));

/** Mood malam (kamar malam di baris 0 & baris 3) */
export const nightAt = (f: number) => (diKamar(f) ? 1 : 0);

/** Lintasan raket nyamuk: di tangan (bangun di kamar + halaman) → dilempar ke tong (baris 4) → dikorek lagi (baris 18-20) */
export const raketAt = (f: number): { at: V3; rot: V3; daun: boolean; ada: boolean } => {
  const fLempar = wf(4, 3);
  const fKorek = wf(18, 2);
  // Di kamar tidur baris 0: tergeletak/dipegang saat bangun tepuk nyamuk
  if (f < ls(1)) {
    if (f < TEPUK_AT - 6) return { at: [KAMAR_ORIGIN[0] + 1.1, 0.72, -1.45], rot: [0.3, 0.2, 0.9], daun: false, ada: true };
    const ayun = f < TEPUK_AT + 8 ? Math.sin((f - (TEPUK_AT - 6)) * 0.65) * 0.9 : -0.35;
    return { at: [KAMAR_ORIGIN[0] + 1.55, 1.15, -0.15], rot: [0.15, 0.2, ayun], daun: false, ada: true };
  }
  if (f < ls(3)) return { at: [-4.45, 1.08, -0.45], rot: [0.1, 0.2, -0.35], daun: false, ada: true };
  if (f < ls(4)) return { at: [KAMAR_ORIGIN[0] + 1.5, 0.72, -1.55], rot: [0.3, 0.2, 1.1], daun: false, ada: false };
  if (f < fLempar) return { at: [-3.7, 1.08, -0.45], rot: [0.1, 0.2, -0.25], daun: false, ada: true };
  if (f < fLempar + 18) {
    const t = (f - fLempar) / 18;
    return {
      at: [lerp(-3.7, TONG_AT[0], t), lerp(1.18, 0.85, t) + Math.sin(t * Math.PI) * 1.35, lerp(-0.45, TONG_AT[2], t)],
      rot: [0.2, t * 4.5, t * 6.0],
      daun: false,
      ada: true,
    };
  }
  if (f < fKorek) return { at: [TONG_AT[0] + 0.05, 0.56, TONG_AT[2]], rot: [0.25, 0.4, 0.55], daun: false, ada: true };
  if (f < ls(19)) {
    const t = smooth((f - fKorek) / 14);
    return {
      at: [lerp(TONG_AT[0], -2.05, t), lerp(0.56, 1.22, t), lerp(TONG_AT[2], 0.05, t)],
      rot: [0.1, 0.3, lerp(0.55, -0.4, t)],
      daun: true,
      ada: true,
    };
  }
  const kp = kamuAt(f).at;
  const ayun = f < ls(20) ? Math.sin(f * 0.7) * 0.65 : -0.25;
  return { at: [kp[0] + 0.52, 1.2, kp[2] + 0.14], rot: [0.15, 0.2, ayun], daun: true, ada: true };
};

/* ---------------------------------------------------------------- posisi tokoh */
export type Pos = { at: V3; ada: boolean };
const NO: Pos = { at: [0, 0, 0], ada: false };
const di_antara = (f: number, a: number, b: number) => f >= a && f < b;

export const kamuAt = (f: number): Pos => {
  // Baris 0: di dalam kamar tidur (berbaring di kasur lalu bangun kaget di samping kasur)
  if (f < ls(1)) {
    if (f < TEPUK_AT - 6) return { at: [KAMAR_ORIGIN[0] - 0.35, 0.78, -1.2], ada: true };
    return { at: [KAMAR_ORIGIN[0] + 1.0, 0.08, -0.25], ada: true };
  }
  // Baris 1-2: di halaman rumah pagi golden hour
  if (f < ls(3)) return { at: [-4.9, 0, -0.7], ada: true };
  // Baris 3: kembali tidur nyenyak berbaring di kasur dalam kamar tidur!
  if (f < ls(4)) return { at: [KAMAR_ORIGIN[0] - 0.35, 0.78, -1.2], ada: true };
  // Baris 4: lempar raket nyamuk ke tong sampah
  if (f < ls(5)) return { at: lerpV([-4.4, 0, -0.6], [-4.0, 0, -0.6], smooth((f - ls(4)) / 18)), ada: true };
  // Baris 6-7: merayakan DBD tamat & 700 ribu nyawa selamat
  if (di_antara(f, ls(6), ls(8))) return { at: [0.95, 0, 0.45], ada: true };
  // Baris 13-17: pinggir jalan bersama Ilmuwan lalu disergap Monster Raksasa
  if (di_antara(f, ls(13), ls(18))) return { at: [0.7, 0, 1.1], ada: true };
  // Baris 18: korek tong sampah cari raket lagi
  if (di_antara(f, ls(18), ls(19))) {
    return { at: lerpV([-0.4, 0, 0.4], [-2.25, 0, -0.45], smooth((f - ls(18)) / 14)), ada: true };
  }
  // Baris 19: lari panik dikejar Monster Raksasa di jalan kampung
  if (di_antara(f, ls(19), ls(20))) {
    const t = smooth((f - ls(19)) / Math.max(12, ls(20) - ls(19)));
    return { at: lerpV([-1.2, 0, 2.0], [5.4, 0, 2.0], t), ada: true };
  }
  // Baris 20: penutup debat komentar (dengan Monster Raksasa di belakang!)
  if (f >= ls(20)) return { at: [5.4, 0, 2.0], ada: true };
  return NO;
};

export const pedagangAt = (f: number): Pos => {
  if (di_antara(f, ls(5), ls(9)) || f >= ls(19)) return { at: [6.4, 0, -0.4], ada: true };
  return NO;
};

export const pemancingAt = (f: number): Pos => {
  if (di_antara(f, ls(8), ls(13))) return { at: [13.7, 0, -1.5], ada: true };
  return NO;
};

export const ilmuwanAt = (f: number): Pos => {
  if (di_antara(f, ls(14), ls(17))) {
    const t = smooth((f - ls(14)) / 18);
    return { at: lerpV([4.6, 0, 1.0], [2.75, 0, 1.0], t), ada: true };
  }
  return NO;
};

/** MONSTER SERANGGA RAKSASA (idx=0 bos raksasa ~4m, idx=1..2 pengawal 2.2m)
 *  Mulai turun menebar bayangan di baris 16 → menukik menyengat di baris 17 →
 *  mengintai di baris 18 → mengejar habis-habisan di baris 19 → mengintai di ending baris 20! */
export const monsterAt = (f: number, idx: number): { at: V3; rotY: number; scale: number; ada: boolean } => {
  if (f < ls(16) + 12) return { at: [0, 0, 0], rotY: 0, scale: 1, ada: false };
  // Baris 16 akhir: Bos Raksasa mulai meluncur turun dari langit kanan belakang!
  if (f < ls(17)) {
    if (idx > 0) return { at: [0, 0, 0], rotY: 0, scale: 1, ada: false };
    const t = smooth((f - (ls(16) + 12)) / Math.max(14, ls(17) - (ls(16) + 12)));
    return {
      at: [lerp(4.4, 2.3, t), lerp(6.6, 3.25, t), lerp(-2.2, 0.2, t)],
      rotY: Math.PI,
      scale: 1.45,
      ada: true,
    };
  }
  // Baris 17: HERO SHOT Monster Raksasa menukik menyengat Kamu (utuh 100% dari moncong sampai ekor!)
  if (f < ls(18)) {
    if (idx > 0) return { at: [0, 0, 0], rotY: 0, scale: 1, ada: false };
    const t = smooth((f - ls(17)) / 20);
    return {
      at: [lerp(2.45, 1.9, t), lerp(3.2, 2.65, t), lerp(0.15, 0.45, t)],
      rotY: Math.PI,
      scale: 1.42,
      ada: true,
    };
  }
  // Baris 18: Kamu korek tong sampah, Monster Raksasa mengintai besar & utuh di kanan belakang!
  if (f < ls(19)) {
    if (idx > 0) return { at: [0, 0, 0], rotY: 0, scale: 1, ada: false };
    const t = smooth((f - ls(18)) / 26);
    return {
      at: [lerp(0.6, -0.35, t), 2.75 + Math.sin(f * 0.2) * 0.12, lerp(-0.1, -0.8, t)],
      rotY: Math.PI,
      scale: 1.35,
      ada: true,
    };
  }
  // Baris 19: KEJARAN EPIK — Bos Raksasa + 2 Monster Pengawal mengejar Kamu!
  if (f < ls(20)) {
    const kp = kamuAt(f).at;
    const specs: [V3, number][] = [
      [[-2.4, 2.6, -0.45], 1.38],
      [[-3.8, 3.75, -1.55], 0.78],
      [[-3.5, 2.05, 0.95], 0.72],
    ];
    const [off, sc] = specs[idx];
    return {
      at: [kp[0] + off[0], off[1] + Math.sin(f * 0.24 + idx * 1.8) * 0.16, kp[2] + off[2]],
      rotY: 0,
      scale: sc,
      ada: true,
    };
  }
  // Baris 20: ENDING IKONIK — Bos Monster Raksasa melayang mengintai besar tepat di belakang Kamu!
  if (idx === 0) {
    const t = smooth((f - ls(20)) / 18);
    return {
      at: [lerp(3.6, 5.4, t), 2.95 + Math.sin(f * 0.2) * 0.1, lerp(0.8, -1.3, t)],
      rotY: lerp(0, -Math.PI / 2 + 0.28, t),
      scale: 1.42,
      ada: true,
    };
  }
  return { at: [0, 0, 0], rotY: 0, scale: 1, ada: false };
};

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll]
 *  Catatan: 2 kunci berjarak 1 frame = potongan (cut) disengaja (kamar <-> kampung).
 *  Semua jarak luar dibuat LEGA (wide / medium-wide) agar tidak ada shot yang terlalu ngezoom! */
export const KUNCI: KunciKamera[] = [
  // 0 hook (DI DALAM KAMAR TIDUR MALAM): ranjang + Kamu berbaring jelas lalu lompat bangun tepuk nyamuk!
  [0, KAMAR_ORIGIN[0] + 0.35, 2.08, 2.55, KAMAR_ORIGIN[0] - 0.35, 0.95, -1.2, 52, 0],
  [TEPUK_AT - 8, KAMAR_ORIGIN[0] + 0.3, 2.04, 2.48, KAMAR_ORIGIN[0] - 0.3, 0.95, -1.2, 52, 0],
  [TEPUK_AT + 6, KAMAR_ORIGIN[0] + 0.7, 1.82, 2.85, KAMAR_ORIGIN[0] + 0.35, 1.12, -0.75, 54, -2],
  [ls(1) - 1, KAMAR_ORIGIN[0] + 0.75, 1.84, 2.88, KAMAR_ORIGIN[0] + 0.35, 1.12, -0.75, 54, 0],

  // 1 CUT ke halaman rumah pagi golden hour (medium-wide lega!)
  [ls(1), -3.2, 1.8, 5.4, -4.7, 1.05, -0.7, 50, -3],
  [akhir(1) - 4, -2.5, 2.0, 5.8, -4.6, 1.05, -0.8, 50, 0],

  // 2 "Gimana kalo semua nyamuk hilang sedetik?": crane wide melihat kampung + pegunungan
  [ls(2) + 8, 1.2, 6.4, 13.4, 1.5, 1.4, -2.5, 52, 5],
  [ls(3) - 1, -0.8, 5.4, 11.4, -3.0, 1.2, -1.6, 52, 0],

  // 3 CUT ke DALAM KAMAR TIDUR MALAM: Kamu BERBARING TIDUR NYENYAK di atas kasur berselimut!
  [ls(3), KAMAR_ORIGIN[0] + 0.35, 2.15, 2.48, KAMAR_ORIGIN[0] - 0.45, 0.96, -1.25, 50, 0],
  [ls(4) - 1, KAMAR_ORIGIN[0] + 0.1, 2.06, 2.28, KAMAR_ORIGIN[0] - 0.48, 0.94, -1.25, 48, 0],

  // 4 CUT ke halaman luar: wide lega (Kamu kiri + lemparan raket + Tong Sampah kanan UTUH!)
  [ls(4), -2.6, 1.85, 7.6, -2.7, 1.0, -0.6, 52, 2],
  [akhir(4) - 4, -2.5, 1.8, 7.2, -2.6, 0.98, -0.6, 52, 0],

  // 5 warung obat nyamuk tutup total: wide lega (WARUNG + spanduk + kardus + pedagang UTUH!)
  [ls(5) + 10, 6.2, 1.92, 9.0, 6.3, 1.45, -1.2, 52, -3],
  [akhir(5) - 4, 6.4, 1.9, 8.6, 6.3, 1.45, -1.2, 52, 0],

  // 6 DBD & malaria tamat: medium-wide (papan DBD utuh + Kamu merayakan di kiri depan!)
  [ls(6) + 10, 1.85, 1.72, 6.4, 1.85, 1.38, -1.4, 50, 2],
  [akhir(6) - 4, 1.9, 1.7, 6.0, 1.85, 1.38, -1.4, 48, 0],

  // 7 700 ribu nyawa selamat: crane lebar jalan kampung ramai + pegunungan
  [ls(7) + 12, 1.8, 3.6, 11.6, 1.8, 1.4, 0.0, 52, -5],
  [akhir(7) - 4, 5.5, 3.8, 11.8, 5.5, 1.3, -0.5, 52, 0],

  // 8-9 dua minggu kemudian kolam sepi + jentik pakan ikan & katak: wide 3/4 lega seimbang (pemancing + kolam + ikan + katak + papan!)
  [ls(8) + 12, 15.0, 3.3, 7.5, 15.3, 0.85, -2.2, 52, 4],
  [akhir(8) - 4, 15.2, 2.8, 6.6, 15.3, 0.8, -2.2, 52, 0],
  [ls(9) + 10, 15.2, 2.3, 5.8, 15.4, 0.72, -2.1, 50, 0],
  [akhir(9) - 4, 15.5, 2.2, 5.4, 15.6, 0.68, -2.1, 50, 0],

  // 10 burung & kelelawar kelaparan: bersih ke tiang + 3 burung + 2 kelelawar (tanpa kepala pemancing di pojok bawah!)
  [ls(10) + 10, 14.1, 2.75, 2.2, BURUNG_AT[0], 2.62, BURUNG_AT[2], 46, -2],
  [akhir(10) - 4, 14.1, 2.75, 1.8, BURUNG_AT[0], 2.62, BURUNG_AT[2], 44, 0],

  // 11-12 nyamuk jantan minum nektar & bunga layu: medium lega (seluruh rumpun bunga + nyamuk utuh!)
  [ls(11) + 10, 19.7, 1.38, 3.5, BUNGA_AT[0], 0.68, BUNGA_AT[2], 44, 2],
  [akhir(11) - 4, 20.1, 1.32, 3.1, BUNGA_AT[0], 0.68, BUNGA_AT[2], 42, 0],
  [ls(12) + 10, 20.9, 1.42, 3.4, BUNGA_AT[0], 0.58, BUNGA_AT[2], 44, -2],
  [akhir(12) - 4, 19.2, 1.55, 4.1, BUNGA_AT[0], 0.58, BUNGA_AT[2], 46, 0],

  // 13 kamu mikir masih untung besar: medium shot lega (badan Kamu utuh + kampung!)
  [ls(13) + 14, 0.85, 1.58, 6.4, 0.75, 1.05, 1.1, 48, 3],
  [akhir(13) - 4, 0.85, 1.55, 6.0, 0.75, 1.05, 1.1, 48, 0],

  // 14-15 ilmuwan dateng + 3500 jenis vs 40: TWO-SHOT WIDE LEGA (Kamu kiri + Ilmuwan kanan + Papan Data utuh!)
  [ls(14) + 10, 1.8, 1.68, 8.2, 1.8, 1.25, -0.1, 50, -2],
  [akhir(14) - 4, 1.8, 1.68, 7.9, 1.8, 1.25, -0.2, 50, 0],
  [ls(15) + 10, 1.8, 1.7, 7.6, 1.8, 1.32, -0.6, 50, 2],
  [akhir(15) - 4, 1.8, 1.7, 7.3, 1.8, 1.35, -0.8, 48, 0],

  // 16 kursi alam kosong: wide lega (Papan Lowongan utuh + Kamu di bawah + Monster Raksasa turun dari atas!)
  [ls(16) + 10, 1.1, 1.8, 9.4, 1.1, 1.85, -0.6, 52, -3],
  [akhir(16) - 4, 1.4, 1.72, 11.2, 1.5, 2.2, 0.0, 54, 0],

  // 17 BISA LEBIH GEDE GIGITANNYA LEBIH PERIH: WIDE LOW-ANGLE HERO SHOT MONSTER RAKSASA UTUH 100%!
  [ls(17) + 8, 1.55, 1.55, 12.6, 1.55, 2.2, 0.45, 56, 3],
  [SENGAT_AT + 4, 1.55, 1.52, 12.3, 1.55, 2.15, 0.5, 56, 0],

  // 18 korek sampah cari raket lagi: wide lega (Kamu + Tong Sampah + Monster Raksasa UTUH mengintai di belakang!)
  [ls(18) + 10, -1.1, 1.78, 9.2, -1.0, 1.5, -0.5, 54, -3],
  [akhir(18) - 4, -1.0, 1.78, 9.0, -0.95, 1.5, -0.5, 54, 0],

  // 19 SELAMAT KAMU TUKER NYAMUK SAMA MONSTER BARU: WIDE EPIC CHASE TRACKING SHOT (100% BEBAS HALANGAN!)
  [ls(19) + 10, 0.2, 2.25, 13.0, 0.0, 1.85, 1.6, 56, 4],
  [akhir(19) - 4, 4.4, 2.25, 12.8, 4.1, 1.85, 1.6, 56, 0],

  // 20 penutup debat komentar: medium-wide ikonik (Kamu depan + Monster Raksasa UTUH mengintai di belakang!)
  [ls(20) + 10, 5.4, 1.82, 10.2, 5.4, 1.82, 0.6, 52, 0],
  [TOTAL, 5.4, 1.82, 9.6, 5.4, 1.82, 0.6, 52, 0],
];

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Penghalang dunia untuk QA kamera (scripts/qa/cek_kamera.sh nyamuk-hilang). */
export const halangan = (f: number): Halangan[] => {
  const out: Halangan[] = [
    // Ruang kamar tidur (ruang:true → kamera boleh di dalam, cut 1-frame untuk keluar/masuk)
    {
      nama: "kamar tidur",
      bentuk: "kotak",
      min: [KAMAR_ORIGIN[0] - 3.3, 0, -3.0],
      max: [KAMAR_ORIGIN[0] + 3.3, 3.45, 3.5],
      ruang: true,
    },
    halanganRumah("rumah hero", RUMAH_HERO, 0, 2),
    { nama: "warung obat nyamuk", bentuk: "kotak", min: [WARUNG_AT[0] - 2.4, 0, WARUNG_AT[2] - 1.7], max: [WARUNG_AT[0] + 2.4, 3.2, WARUNG_AT[2] + 1.6] },
    { nama: "papan DBD", bentuk: "kotak", min: [PAPAN_DBD[0] - 1.15, 0, PAPAN_DBD[2] - 0.15], max: [PAPAN_DBD[0] + 1.15, 2.2, PAPAN_DBD[2] + 0.15] },
    { nama: "papan data", bentuk: "kotak", min: [PAPAN_DATA[0] - 1.2, 0, PAPAN_DATA[2] - 0.15], max: [PAPAN_DATA[0] + 1.2, 2.2, PAPAN_DATA[2] + 0.15] },
    { nama: "papan lowongan", bentuk: "kotak", min: [PAPAN_LOWONG[0] - 1.2, 0, PAPAN_LOWONG[2] - 0.15], max: [PAPAN_LOWONG[0] + 1.2, 2.2, PAPAN_LOWONG[2] + 0.15] },
    { nama: "tong sampah", bentuk: "kotak", min: [TONG_AT[0] - 0.35, 0, TONG_AT[2] - 0.35], max: [TONG_AT[0] + 0.35, 1.0, TONG_AT[2] + 0.35] },
  ];
  const tokoh: [string, Pos, number, boolean][] = [
    ["Kamu", kamuAt(f), 1.72, false],
    ["Pedagang", pedagangAt(f), 1.7, false],
    ["Pemancing", pemancingAt(f), 1.7, false],
    ["Ilmuwan", ilmuwanAt(f), 1.68, false],
  ];
  for (const [n, p, h, cu] of tokoh) if (p.ada) out.push(halanganTokoh(n, p.at, h, { closeUp: cu }));
  return out;
};
