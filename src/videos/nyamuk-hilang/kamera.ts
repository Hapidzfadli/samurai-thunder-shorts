/* ================================================================== */
/* Kamera & tata letak "Nyamuk Hilang" (murni, tanpa React) — dicek:  */
/*   bash scripts/qa/cek_kamera.sh nyamuk-hilang                      */
/* Satu dunia kampung modern bersambung (menghadap -z, jalan z = 6.8):*/
/*   Zona A (x=-5.5): Rumah hero + teras + Dipan + TongSampah (-1.5)  */
/*   Zona B (x=6.5) : Warung obat nyamuk + Papan DBD/Data             */
/*   Zona C (x=16.0): Kolam ikan + Pemancing + Burung + Bunga liar    */
/*   Zona D (x=-1..6, z=1..5): Jalan modern, Ilmuwan, kejaran monster */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganRumah, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, di, akhir } = L;
export const TOTAL: number = TIMING.total;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------------------------------------------------------------- tata letak */
export const JALAN_Z = 7.4;
export const RUMAH_HERO: V3 = [-5.5, 0, -6.2];
export const DIPAN_AT: V3 = [-6.8, 0, -1.6];
export const TONG_AT: V3 = [-1.4, 0, -0.6];
export const WARUNG_AT: V3 = [6.8, 0, -2.8];
export const PAPAN_DBD: V3 = [2.2, 0, -2.2];
export const PAPAN_DATA: V3 = [2.6, 0, -1.6];
export const PAPAN_LOWONG: V3 = [-0.6, 0, -1.9];
export const KOLAM_AT: V3 = [16.2, 0, -2.2];
export const PAPAN_KOLAM: V3 = [17.4, 0, -4.8];
export const BURUNG_AT: V3 = [14.0, 0, -4.6];
export const BUNGA_AT: V3 = [20.2, 0, -0.4];

/* ---------------------------------------------------------------- mood waktu & kejadian */
/** Malam hangat di baris 3 ("Malam pertama, kamu tidur paling nyenyak") */
export const NIGHT: number[][] = [
  [0, 0],
  [ls(3) - 8, 0],
  [ls(3) + 6, 1],
  [ls(4) - 8, 1],
  [ls(4) + 6, 0],
  [TOTAL, 0],
];
export const nightAt = (f: number) => Math.min(1, Math.max(0, splinePchip(NIGHT, f)[0]));

/** Frame tepukan hook & sengatan monster (untuk ImpactBurst + tremor kamera) */
export const TEPUK_AT = wf(0, 1);
export const SENGAT_AT = wf(17, 5);

/** Lintasan raket nyamuk: di tangan (0..lempar) → terbang masuk tong (baris 4) → diam di tong → diambil lagi (baris 18) */
export const raketAt = (f: number): { at: V3; rot: V3; daun: boolean; ada: boolean } => {
  const fLempar = wf(4, 3);
  const fKorek = wf(18, 2);
  if (f < ls(4)) return { at: [-4.45, 1.05, -0.45], rot: [0.1, 0.2, -0.35], daun: false, ada: f < ls(3) };
  if (f < fLempar) return { at: [-3.9, 1.05, -0.45], rot: [0.1, 0.2, -0.25], daun: false, ada: true };
  if (f < fLempar + 18) {
    const t = (f - fLempar) / 18;
    return {
      at: [lerp(-3.9, TONG_AT[0], t), lerp(1.15, 0.85, t) + Math.sin(t * Math.PI) * 1.15, lerp(-0.45, TONG_AT[2], t)],
      rot: [0.2, t * 4.5, t * 6.0],
      daun: false,
      ada: true,
    };
  }
  if (f < fKorek) return { at: [TONG_AT[0] + 0.05, 0.56, TONG_AT[2]], rot: [0.25, 0.4, 0.55], daun: false, ada: true };
  if (f < ls(19)) {
    const t = smooth((f - fKorek) / 14);
    return {
      at: [lerp(TONG_AT[0], -2.05, t), lerp(0.56, 1.18, t), lerp(TONG_AT[2], 0.1, t)],
      rot: [0.1, 0.3, lerp(0.55, -0.4, t)],
      daun: true,
      ada: true,
    };
  }
  const kp = kamuAt(f).at;
  const ayun = f < ls(20) ? Math.sin(f * 0.7) * 0.65 : -0.3;
  return { at: [kp[0] + 0.48, 1.18, kp[2] + 0.12], rot: [0.15, 0.2, ayun], daun: true, ada: true };
};

/* ---------------------------------------------------------------- posisi tokoh (dipakai index.tsx & QA kamera) */
export type Pos = { at: V3; ada: boolean };
const NO: Pos = { at: [0, 0, 0], ada: false };
const di_antara = (f: number, a: number, b: number) => f >= a && f < b;

export const kamuAt = (f: number): Pos => {
  if (f < ls(4)) return { at: [-5.0, 0, -0.7], ada: true };
  if (f < ls(5)) return { at: lerpV([-5.0, 0, -0.7], [-4.2, 0, -0.6], smooth((f - ls(4)) / 18)), ada: true };
  if (di_antara(f, ls(7), ls(8))) return { at: [1.2, 0, 1.0], ada: true };
  if (di_antara(f, ls(13), ls(18))) return { at: [0.8, 0, 1.1], ada: true };
  if (di_antara(f, ls(18), ls(19))) {
    return { at: lerpV([0.4, 0, 0.8], [-2.2, 0, -0.4], smooth((f - ls(18)) / 16)), ada: true };
  }
  if (di_antara(f, ls(19), ls(20))) {
    const t = smooth((f - ls(19)) / Math.max(12, ls(20) - ls(19)));
    return { at: lerpV([-1.6, 0, 2.2], [4.8, 0, 2.2], t), ada: true };
  }
  if (f >= ls(20)) return { at: [4.8, 0, 2.2], ada: true };
  return NO;
};

export const pedagangAt = (f: number): Pos => {
  if (di_antara(f, ls(5), ls(9)) || f >= ls(19)) return { at: [6.4, 0, -0.5], ada: true };
  return NO;
};

export const pemancingAt = (f: number): Pos => {
  if (di_antara(f, ls(8), ls(13))) return { at: [14.4, 0, -1.5], ada: true };
  return NO;
};

export const ilmuwanAt = (f: number): Pos => {
  if (di_antara(f, ls(14), ls(18))) {
    const t = smooth((f - ls(14)) / 18);
    return { at: lerpV([5.0, 0, 1.1], [2.9, 0, 1.1], t), ada: true };
  }
  return NO;
};

/** 3 monster serangga penggigit: muncul di baris 17 → mengejar Kamu di baris 19–20 */
export const monsterAt = (f: number, idx: number): { at: V3; rotY: number; ada: boolean } => {
  if (f < ls(17)) return { at: [0, 0, 0], rotY: 0, ada: false };
  if (f < ls(19)) {
    const t = smooth((f - ls(17)) / 24);
    const kp = kamuAt(f).at;
    return {
      at: [lerp(kp[0] + 3.2, kp[0] + 0.95 + idx * 0.65, t), lerp(2.8, 1.45 + idx * 0.25, t), kp[2] + 0.35 - idx * 0.45],
      rotY: Math.PI,
      ada: idx === 0 || f >= ls(18),
    };
  }
  const kp = kamuAt(f).at;
  const off = [[-1.7, 1.55, -0.15], [-2.55, 1.9, 0.55], [-2.25, 1.35, -0.75]][idx] as V3;
  return {
    at: [kp[0] + off[0], off[1] + Math.sin(f * 0.25 + idx) * 0.14, kp[2] + off[2]],
    rotY: 0,
    ada: f < ls(20) + 12,
  };
};

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
export const KUNCI: KunciKamera[] = [
  // 0 hook: close-up Kamu menepuk nyamuk di teras (wajah di atas zona subtitle!)
  [0, -4.3, 1.32, 2.75, -4.95, 1.0, -0.7, 42, 4],
  [TEPUK_AT + 4, -4.65, 1.28, 2.45, -4.95, 1.02, -0.7, 40, 0],
  // 1 semua musnah: orbit melebar memperlihatkan halaman rumah
  [ls(1) + 8, -3.2, 1.55, 3.6, -5.0, 0.98, -0.7, 46, -6],
  [akhir(1) - 4, -2.5, 1.9, 4.3, -4.8, 0.98, -0.8, 48, 0],
  // 2 "Gimana kalo semua nyamuk hilang sedetik?": crane naik melihat kampung + pegunungan
  [ls(2) + 10, 0.5, 6.2, 11.5, 1.5, 1.4, -2.5, 52, 9],
  [akhir(2) - 4, -2.0, 4.8, 9.2, -4.8, 1.15, -1.2, 50, 0],
  // 3 malam pertama tidur nyenyak di teras hangat
  [ls(3) + 10, -4.5, 1.35, 3.5, -5.25, 0.96, -0.9, 44, -3],
  [akhir(3) - 4, -4.8, 1.32, 3.2, -5.2, 0.96, -0.9, 42, 0],
  // 4 raket nyamuk dilempar masuk tong sampah (Kamu + lintasan + Tong utuh di bingkai!)
  [ls(4) + 8, -2.7, 1.45, 4.7, -2.9, 0.92, -0.6, 48, 4],
  [akhir(4) - 4, -2.1, 1.38, 4.1, -2.2, 0.88, -0.6, 46, 0],
  // 5 warung obat nyamuk tutup total + spanduk diegetik utuh
  [ls(5) + 10, 6.4, 1.55, 5.4, 6.6, 1.28, -0.9, 48, -5],
  [akhir(5) - 4, 6.6, 1.58, 5.1, 6.6, 1.3, -1.0, 46, 0],
  // 6 DBD & malaria tamat: dorong ke papan grafik 3D (penuh tanpa terpotong!)
  [ls(6) + 10, 2.2, 1.48, 3.6, PAPAN_DBD[0], 1.42, PAPAN_DBD[2], 44, 3],
  [akhir(6) - 4, 2.2, 1.48, 3.1, PAPAN_DBD[0], 1.45, PAPAN_DBD[2], 42, 0],
  // 7 700 ribu nyawa selamat: crane lebar jalan kampung ramai + pegunungan
  [ls(7) + 12, 1.5, 3.2, 9.2, 1.5, 1.4, 0.2, 52, -8],
  [akhir(7) - 4, 5.5, 3.6, 9.6, 5.5, 1.3, -0.5, 52, 0],
  // 8 dua minggu kemudian kolam sepi: fly-through ke Zona C (kolam + pemancing + papan)
  [ls(8) + 12, 14.5, 2.2, 5.4, 15.8, 0.9, KOLAM_AT[2], 48, 8],
  [akhir(8) - 4, 15.1, 1.8, 4.3, 15.7, 0.85, KOLAM_AT[2], 46, 0],
  // 9 jentik pakan ikan & katak: sudut rendah tepi kolam + pemancing
  [ls(9) + 10, 14.6, 1.15, 2.9, 15.4, 0.72, -1.9, 46, 0],
  [akhir(9) - 4, 15.2, 1.1, 2.4, 15.8, 0.65, -2.0, 44, 0],
  // 10 burung & kelelawar kelaparan: tilt naik tepat ke 3 burung di tiang
  [ls(10) + 10, 14.0, 2.1, 0.6, BURUNG_AT[0], 2.55, BURUNG_AT[2], 42, -4],
  [akhir(10) - 4, 14.0, 2.2, 0.1, BURUNG_AT[0], 2.58, BURUNG_AT[2], 38, 0],
  // 11 nyamuk jantan minum nektar: makro dekat rumpun bunga liar
  [ls(11) + 10, 19.6, 0.95, 2.1, BUNGA_AT[0], 0.65, BUNGA_AT[2], 38, 4],
  [akhir(11) - 4, 20.0, 0.88, 1.65, BUNGA_AT[0], 0.68, BUNGA_AT[2], 34, 0],
  // 12 bunga liar kehilangan tukang kawinnya: orbit pelan saat bunga layu
  [ls(12) + 10, 21.0, 1.05, 1.9, BUNGA_AT[0], 0.55, BUNGA_AT[2], 40, -3],
  [akhir(12) - 4, 18.8, 1.35, 3.0, BUNGA_AT[0], 0.55, BUNGA_AT[2], 44, 0],
  // 13 kamu mikir masih untung besar: fly-through balik ke Kamu di pinggir jalan
  [ls(13) + 14, 0.9, 1.35, 4.6, 0.8, 1.0, 1.1, 42, 7],
  [akhir(13) - 4, 0.85, 1.32, 4.2, 0.8, 1.0, 1.1, 40, 0],
  // 14 ilmuwan dateng bawa kabar ngeselin: geser melebar ke Kamu + Ilmuwan
  [ls(14) + 10, 2.0, 1.4, 5.2, 1.9, 1.05, 1.1, 46, -4],
  [akhir(14) - 4, 2.2, 1.4, 4.9, 2.1, 1.05, 1.1, 44, 0],
  // 15 3500 jenis vs 40: dorong ke Ilmuwan + papan data 3D
  [ls(15) + 10, 2.6, 1.48, 4.8, 2.6, 1.25, -0.4, 44, 3],
  [akhir(15) - 4, 2.6, 1.5, 4.3, 2.6, 1.28, -1.2, 42, 0],
  // 16 kursi alam kosong: geser ke papan lowongan + Kamu di bawahnya
  [ls(16) + 10, 0.0, 1.45, 4.6, PAPAN_LOWONG[0] + 0.3, 1.2, PAPAN_LOWONG[2], 46, -5],
  [akhir(16) - 4, 0.4, 1.42, 4.5, 0.6, 1.1, 0.4, 44, 0],
  // 17 bisa lebih gede gigitannya lebih perih: Kamu + monster jelas di atas zona subtitle
  [ls(17) + 8, 1.3, 1.35, 4.7, 1.15, 1.05, 1.1, 46, 5],
  [SENGAT_AT + 4, 1.15, 1.32, 4.4, 1.1, 1.05, 1.1, 44, 0],
  // 18 korek sampah cari raket lagi: Kamu + tong sampah utuh di tengah
  [ls(18) + 10, -1.7, 1.38, 3.8, -1.75, 0.85, -0.5, 46, -5],
  [akhir(18) - 4, -1.6, 1.35, 3.6, -1.75, 0.88, -0.5, 44, 0],
  // 19 selamat kamu tuker nyamuk sama monster baru: tracking lari di jalan
  [ls(19) + 10, 0.6, 1.55, 6.6, 0.5, 1.05, 2.2, 48, 8],
  [akhir(19) - 4, 4.4, 1.55, 6.4, 4.2, 1.05, 2.2, 46, 0],
  // 20 penutup debat komentar: Kamu rapi di tengah antara kartu debat atas & subtitle bawah!
  [ls(20) + 10, 4.8, 1.32, 5.9, 4.8, 0.96, 2.2, 42, 0],
  [TOTAL, 4.8, 1.32, 5.5, 4.8, 0.98, 2.2, 40, 0],
];

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Penghalang dunia untuk QA kamera (scripts/qa/cek_kamera.sh nyamuk-hilang). */
export const halangan = (f: number): Halangan[] => {
  const out: Halangan[] = [
    halanganRumah("rumah hero", RUMAH_HERO, 0, 1),
    { nama: "warung obat nyamuk", bentuk: "kotak", min: [WARUNG_AT[0] - 2.4, 0, WARUNG_AT[2] - 1.7], max: [WARUNG_AT[0] + 2.4, 3.2, WARUNG_AT[2] + 1.6] },
    { nama: "papan DBD", bentuk: "kotak", min: [PAPAN_DBD[0] - 1.15, 0, PAPAN_DBD[2] - 0.15], max: [PAPAN_DBD[0] + 1.15, 2.2, PAPAN_DBD[2] + 0.15] },
    { nama: "papan data", bentuk: "kotak", min: [PAPAN_DATA[0] - 1.2, 0, PAPAN_DATA[2] - 0.15], max: [PAPAN_DATA[0] + 1.2, 2.2, PAPAN_DATA[2] + 0.15] },
    { nama: "papan lowongan", bentuk: "kotak", min: [PAPAN_LOWONG[0] - 1.2, 0, PAPAN_LOWONG[2] - 0.15], max: [PAPAN_LOWONG[0] + 1.2, 2.2, PAPAN_LOWONG[2] + 0.15] },
    { nama: "tong sampah", bentuk: "kotak", min: [TONG_AT[0] - 0.35, 0, TONG_AT[2] - 0.35], max: [TONG_AT[0] + 0.35, 1.0, TONG_AT[2] + 0.35] },
  ];
  const tokoh: [string, Pos, number, boolean][] = [
    ["Kamu", kamuAt(f), 1.72, f < ls(2) || f >= ls(20)],
    ["Pedagang", pedagangAt(f), 1.7, false],
    ["Pemancing", pemancingAt(f), 1.7, false],
    ["Ilmuwan", ilmuwanAt(f), 1.68, f >= ls(14) && f < ls(16)],
  ];
  for (const [n, p, h, cu] of tokoh) if (p.ada) out.push(halanganTokoh(n, p.at, h, { closeUp: cu }));
  return out;
};
