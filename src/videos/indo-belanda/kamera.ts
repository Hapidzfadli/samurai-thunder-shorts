/* ================================================================== */
/* Kamera RICKS CLIPS STYLE "Indonesia Menjajah Belanda" v5.1         */
/* - Semua 7 perbaikan visual pratinjau 25-frame diterapkan:          */
/*   1) Jan & Pieter tinggi & jelas di atas pagar dek hook (0-2.4s)   */
/*   2) Laksamana di anjungan depan 100% bebas layar/tiang Jong       */
/*   3) Badge 80M vs 40M utuh masuk bingkai tanpa terpotong           */
/*   4) Semua papan teks (Koperasi, Tanam Paksa, Pos Ronda, Pecel     */
/*      Lele, Kamus Belanda) 100% utuh terbaca + tokoh besar ~40%     */
/*   5) Shot 4C fokus tepat ke Jan + meja soto mengepul               */
/*   6) Crowd Pelabuhan & Demo berada di belakang/samping hero (NOL   */
/*      photobomb menghalangi kamera!)                                */
/*   QA: bash scripts/qa/cek_kamera.sh indo-belanda                   */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls } = L;
export const TOTAL: number = TIMING.total;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Indeks lokasi aktif per frame (0..5) */
export const lokasiAt = (f: number): 0 | 1 | 2 | 3 | 4 | 5 => {
  if (f < ls(3)) return 0; // Samudra Biru Cerah Abad 16 (Hook 4-shot!)
  if (f < ls(7)) return 1; // Pelabuhan Amsterdam (Jong mendarat + Koperasi!)
  if (f < ls(10)) return 2; // Perkebunan Polder Tulip & Keju
  if (f < ls(11)) return 3; // Taman Kincir Angin & Pos Ronda
  if (f < ls(14)) return 4; // Jalan Kuliner Senja Pecel Lele Van Amsterdam
  return 5; // Alun-Alun Merdeka Dam Square
};

/** Sub-shot hook di Lokasi 0: 0=Dek Belanda (0-72), 1=Anjungan Jong (73-129), 2=Perbandingan 80m vs 40m (130-193), 3=Hero Armada (194-276) */
export const hookShotAt = (f: number): 0 | 1 | 2 | 3 => {
  if (f < 73) return 0;
  if (f < ls(1)) return 1;
  if (f < ls(2)) return 2;
  return 3;
};

/** Posisi X dasar Kapal Jong hero di Lokasi 0 */
export const heroJongXAt = (f: number): number => {
  const hs = hookShotAt(f);
  if (hs === 0) return lerp(-1.8, 0.4, f / 72);
  if (hs === 1) return lerp(-0.5, 0.4, (f - 73) / Math.max(1, ls(1) - 73));
  if (hs === 2) return lerp(-3.4, -2.6, (f - ls(1)) / Math.max(1, ls(2) - ls(1)));
  return lerp(-0.6, 0.6, (f - ls(2)) / Math.max(1, ls(3) - ls(2)));
};

export const koperasiOnAt = (f: number) => (f < ls(5) - 4 ? 0 : smooth((f - (ls(5) - 4)) / 10));
export const demoOnAt = (f: number) => (f < ls(16) - 4 ? 0 : smooth((f - (ls(16) - 4)) / 10));

/* ---------------------------------------------------------------- posisi 3 tokoh utama per lokasi */
export type Pos = { at: V3; ada: boolean };

export const laksamanaAt = (f: number): Pos => {
  const loc = lokasiAt(f);
  if (loc === 0) {
    const hs = hookShotAt(f);
    const hx = heroJongXAt(f);
    const bob = Math.sin(f * 0.09) * 0.08;
    // Anjungan Haluan berada di z = -7.0 (100% di depan semua layar & tiang Jong!)
    if (hs === 2) return { at: [hx + 1.8, 3.65 + bob, -6.5], ada: true };
    return { at: [hx + 2.4, 3.85 + bob, -7.0], ada: true };
  }
  if (loc === 1) {
    if (f < ls(4)) {
      const walkT = smooth((f - (ls(3) + 34)) / 42);
      return { at: lerpV([-0.6, 1.35, -2.6], [-1.0, 0.29, 1.3], walkT), ada: true };
    }
    if (f < ls(5)) return { at: [-1.2, 0.29, 1.4], ada: true };
    return { at: [-6.1, 0.29, 1.65], ada: true };
  }
  if (loc === 2) return { at: [-2.1, 0.05, 1.65], ada: true }; // Mengawasi ladang tulip
  if (loc === 3) return { at: [-1.2, 0.05, 2.35], ada: true }; // Melambai di depan Pos Ronda & Kincir raksasa
  if (loc === 4) return { at: [-1.6, 0.05, 1.45], ada: true }; // Memasak di Warung Pecel Lele
  return { at: [-1.35, 0.06, 2.15], ada: true }; // Alun-Alun Merdeka Dam Square!
};

export const janAt = (f: number): Pos => {
  const loc = lokasiAt(f);
  if (loc === 0) {
    const hs = hookShotAt(f);
    const bobNL = Math.sin(f * 0.13) * 0.06;
    // Berdiri lebih tinggi (y=0.78) di atas geladak sehingga badan & tangan panik tampak utuh di atas pagar!
    if (hs === 0) return { at: [-0.66, 0.78 + bobNL, 0.45], ada: true };
    if (hs === 2) return { at: [1.0, 0.92 + bobNL, 0.45], ada: true };
    return { at: [0, 0, 0], ada: false };
  }
  if (loc === 1) {
    if (f < ls(5)) return { at: lerpV([1.05, 0.29, 1.65], [1.45, 0.29, 2.1], smooth((f - (ls(3) + 22)) / 24)), ada: true };
    return { at: [-4.5, 0.29, 1.85], ada: true };
  }
  if (loc === 2) return { at: [0.35, 0.05, 1.75], ada: true }; // Mencangkul ladang tulip di depan papan Tanam Paksa!
  if (loc === 3) return { at: [0.75, 0.05, 2.35], ada: true }; // Di samping Pos Ronda
  if (loc === 4) {
    if (f < ls(12)) return { at: [0.5, 0.05, 1.95], ada: true };
    if (f < ls(13)) return { at: [3.2, 0.05, 1.65], ada: true }; // Membaca Papan Kamus Belanda Baru!
    return { at: lerpV([1.15, 0.05, 1.85], [0.15, 0.05, 1.75], smooth((f - ls(13)) / 36)), ada: true }; // Jalan riang ke meja soto!
  }
  return { at: [0.0, 0.06, 2.2], ada: true }; // Memimpin demo rendang di Dam Square!
};

export const pieterAt = (f: number): Pos => {
  const loc = lokasiAt(f);
  if (loc === 0) {
    const hs = hookShotAt(f);
    const bobNL = Math.sin(f * 0.13 + 0.7) * 0.06;
    if (hs === 0) return { at: [0.66, 0.78 + bobNL, 0.45], ada: true };
    if (hs === 2) return { at: [1.95, 0.92 + bobNL, 0.45], ada: true };
    return { at: [0, 0, 0], ada: false };
  }
  if (loc === 1) {
    if (f < ls(5)) return { at: lerpV([2.25, 0.29, 1.8], [2.65, 0.29, 2.2], smooth((f - (ls(3) + 24)) / 24)), ada: true };
    return { at: [-3.1, 0.29, 2.0], ada: true };
  }
  if (loc === 2) return { at: lerpV([4.6, 0.05, 2.15], [3.6, 0.05, 2.15], smooth((f - ls(9)) / 36)), ada: true };
  if (loc === 3) return { at: [0, 0, 0], ada: false };
  if (loc === 4) return { at: [-3.9, 0.05, 1.95], ada: true };
  return { at: [1.4, 0.06, 2.2], ada: true }; // Kepedasan makan rendang lalu lompat merdeka!
};

/** Kerumunan warga Pelabuhan — di belakang/samping hero (NOL photobomb depan kamera!) */
export const CROWD_PELABUHAN: [number, number][] = [
  [-5.2, 0.9], [-3.2, 0.8], [3.6, 1.1], [5.2, 1.2], [4.5, 2.0], [-7.8, 1.5],
];

/** Kerumunan Demo Dam Square — semua di belakang/samping baris hero (z <= 1.6, NOL photobomb!) */
export const CROWD_DEMO: [number, number][] = [
  [-4.6, 1.4], [-3.1, 1.1], [-1.8, 0.6], [1.8, 0.6], [3.2, 1.1], [4.7, 1.4],
  [-5.6, -0.4], [-3.8, -0.8], [-1.6, -1.2], [1.6, -1.2], [3.8, -0.8], [5.6, -0.4],
  [-3.4, -2.6], [0.0, -2.8], [3.4, -2.6],
];

/** Guncangan kamera saat benturan kapal mendarat, hook punch, & ledakan demo rendang */
export const SHAKE_AT = [16, ls(3) + 32, ls(15) + 4, ls(16) + 8];
export const shakeAt = (f: number): V3 => {
  let a = 0;
  for (const t of SHAKE_AT) {
    const u = f - t;
    if (u >= 0 && u < 14) a = Math.max(a, (1 - u / 14) * 0.11);
  }
  return [Math.sin(f * 2.3) * a, Math.cos(f * 2.9) * a, 0];
};

/* ---------------------------------------------------------------- KUNCI KAMERA RICKS CLIPS STYLE v5.1 */
export const KUNCI: KunciKamera[] = [
  // ================= LOKASI 0: SAMUDRA BIRU CERAH — 4 HARD-CUT HOOK RICKS CLIPS! =================
  // Shot 0A (0..72, 2.4s): Jan & Pieter utuh badan & wajah panik di atas pagar dek depan + Jong raksasa menjulang!
  [0, 0.0, 2.05, 5.25, 0.0, 2.15, -2.5, 47, 2],
  [72, 0.16, 1.98, 4.75, 0.0, 2.30, -3.0, 47, -2],

  // Shot 0B (73..129, 1.9s): HARD CUT ke Anjungan Haluan (100% bebas layar!) — Laksamana 45% layar menunjuk gagah!
  [73, 2.15, 4.95, -2.25, 1.95, 4.72, -7.0, 46, -3],
  [ls(1) - 1, 2.95, 4.88, -2.45, 2.75, 4.72, -7.0, 46, 2],

  // Shot 0C (130..193, 2.1s): HARD CUT perbandingan 80M vs 40M — KEDUA BADGE & KEDUA KAPAL 100% UTUH DALAM BINGKAI!
  [ls(1), 0.1, 2.85, 10.6, -0.4, 2.55, -4.2, 50, 2],
  [ls(2) - 1, -0.25, 2.75, 9.9, -0.35, 2.50, -4.2, 49, -2],

  // Shot 0D (194..276, 2.7s): HARD CUT hero push-in ke Laksamana nyengir (46% layar) + Armada 5 Jong melaju!
  [ls(2), 2.05, 4.90, -2.15, 1.85, 4.72, -7.0, 46, 3],
  [ls(3) - 1, 3.15, 4.84, -2.65, 2.95, 4.68, -7.0, 45, -2],

  // ================= LOKASI 1: PELABUHAN AMSTERDAM — 4 HARD-CUT CEPAT! =================
  // Shot 1A (277..370, 3.1s): Kapal Jong berlayar masuk + cipratan putih + Jan & Pieter loncat kaget (tanpa photobomb!)
  [ls(3), 4.2, 2.55, 8.6, -0.2, 2.10, -5.0, 48, 4],
  [ls(4) - 1, 3.2, 2.20, 7.6, 0.7, 1.90, -1.5, 46, -3],

  // Shot 1B (371..462, 3.1s): HARD CUT warga lokal (Jan & Pieter 44% layar!) melongo lihat kapal setinggi gedung!
  [ls(4), 2.0, 1.62, 6.8, 1.95, 1.62, 2.0, 46, -2],
  [ls(5) - 1, 2.35, 1.58, 6.35, 1.95, 1.75, 1.8, 46, 2],

  // Shot 1C (463..570, 3.6s): HARD CUT Papan KOPERASI REMPAH NUSANTARA 100% UTUH + Laksamana, Jan & Pieter!
  [ls(5), -5.6, 2.05, 8.8, -5.9, 1.75, 0.9, 48, 3],
  [ls(6) - 1, -5.85, 1.98, 8.35, -5.95, 1.72, 0.9, 48, -2],

  // Shot 1D (571..672, 3.4s): HARD CUT transaksi 1 karung pala melayang antara Laksamana vs Jan & Pieter!
  [ls(6), -4.5, 1.85, 8.2, -4.7, 1.60, 1.5, 47, -3],
  [ls(7) - 1, -4.9, 1.88, 7.7, -4.8, 1.58, 1.5, 47, 2],

  // ================= LOKASI 2: PERKEBUNAN POLDER TULIP & KEJU — 3 HARD-CUT CEPAT! =================
  // Shot 2A (673..765, 3.1s): Laksamana + papan TANAM PAKSA UTUH + hamparan tulip & kincir angin biru cerah!
  [ls(7), -1.4, 1.95, 8.2, -1.25, 1.52, 0.0, 48, -3],
  [ls(8) - 1, -1.1, 1.88, 7.7, -1.1, 1.50, 0.0, 48, 2],

  // Shot 2B (766..846, 2.7s): HARD CUT Jan mencangkul di depan papan TANAM PAKSA UTUH (nol keju menutupi Jan!)
  [ls(8), -0.35, 1.78, 7.8, -0.45, 1.48, 0.2, 47, 3],
  [ls(9) - 1, -0.05, 1.74, 7.35, -0.35, 1.46, 0.2, 47, -2],

  // Shot 2C (847..933, 2.9s): HARD CUT Pieter angkut peti keju + roda keju Gouda melayang ke gerobak!
  [ls(9), 4.4, 1.82, 7.6, 4.1, 1.40, 2.0, 47, -3],
  [ls(10) - 1, 3.85, 1.78, 7.15, 3.8, 1.38, 2.0, 47, 2],

  // ================= LOKASI 3: TAMAN KINCIR ANGIN & POS RONDA AMSTERDAM =================
  // Shot 3A (934..1026, 3.1s): Spanduk POS RONDA AMSTERDAM 100% UTUH + Laksamana & Jan + Kincir Raksasa!
  [ls(10), -1.0, 1.78, 8.9, -0.8, 2.10, 0.2, 48, 3],
  [ls(11) - 1, -0.4, 1.85, 8.4, -0.7, 2.18, 0.0, 48, -2],

  // ================= LOKASI 4: JALAN KULINER SENJA "PECEL LELE VAN AMSTERDAM" — 3 HARD-CUT! =================
  // Shot 4A (1027..1114, 2.9s): Spanduk PECEL LELE VAN AMSTERDAM 100% UTUH + Laksamana memasak + motor melintas!
  [ls(11), -2.0, 1.98, 9.4, -1.95, 1.80, 0.4, 48, 3],
  [ls(12) - 1, -1.6, 1.92, 8.9, -1.85, 1.75, 0.4, 48, -2],

  // Shot 4B (1115..1215, 3.3s): HARD CUT Papan KAMUS BELANDA BARU 100% UTUH + Jan membaca!
  [ls(12), 4.0, 1.82, 7.9, 3.95, 1.58, 0.6, 47, -2],
  [ls(13) - 1, 3.75, 1.78, 7.5, 3.9, 1.56, 0.6, 47, 2],

  // Shot 4C (1216..1278, 2.1s): HARD CUT Jan (44% layar!) riang tepat di samping meja soto mengepul & warung!
  [ls(13), 0.75, 1.65, 6.75, 0.4, 1.38, 1.6, 46, 2],
  [ls(14) - 1, 0.15, 1.60, 6.35, 0.1, 1.38, 1.5, 46, -2],

  // ================= LOKASI 5: ALUN-ALUN MERDEKA DAM SQUARE — 5 HARD-CUT GRAND FINALE! =================
  // Shot 5A (1279..1366, 2.9s): Pieter (45% layar) terbelalak melihat rendang mengepul (NOL photobomb!)
  [ls(14), 1.85, 1.65, 6.65, 1.65, 1.35, 2.2, 45, -3],
  [ls(15) - 1, 1.65, 1.58, 6.15, 1.6, 1.35, 2.2, 44, 2],

  // Shot 5B (1367..1455, 2.9s): HARD CUT komedi Pieter & Jan (46% layar!) ketagihan kepedasan + "PEDAS!"
  [ls(15), 0.85, 1.58, 6.25, 0.8, 1.35, 2.2, 45, 3],
  [ls(16) - 1, 0.65, 1.55, 5.95, 0.75, 1.35, 2.2, 45, -2],

  // Shot 5C (1456..1580, 4.1s): HARD CUT revolusi demo menuntut resep rendang — 3 hero + spanduk UTUH + massa di belakang!
  [ls(16), -0.4, 1.90, 8.4, 0.0, 1.82, 1.0, 48, -4],
  [ls(17) - 1, 0.6, 2.05, 8.9, 0.0, 1.88, 0.8, 48, 3],

  // Shot 5D (1581..1688, 3.6s): HARD CUT perayaan hero Laksamana, Jan & Pieter (43% layar) lompat di hujan konfeti!
  [ls(17), -0.25, 1.78, 7.2, 0.0, 1.62, 2.0, 46, 3],
  [ls(18) - 1, 0.35, 1.88, 7.6, 0.0, 1.68, 1.8, 46, -2],

  // Shot 5E (1689..1840, 5.0s): HARD CUT CTA finale — mulai dari Laksamana melambai (43% layar) lalu tarik epik ke seluruh Alun-Alun!
  [ls(18), -1.05, 1.72, 6.8, -0.95, 1.55, 2.0, 46, -2],
  [TOTAL, 0.0, 6.8, 15.8, 0.0, 1.85, -2.5, 50, 0],
];

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Halangan aktif menyesuaikan lokasi saat frame f */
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
