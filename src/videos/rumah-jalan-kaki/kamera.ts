/* ================================================================== */
/* Kamera & tata letak "Rumah Jalan Kaki" (murni, tanpa React) — dicek: */
/*   bash scripts/qa/cek_kamera.sh rumah-jalan-kaki                      */
/* Dunia: kampung Bugis, jalan tanah di sepanjang sumbu x (z = 0).       */
/* Rumah panggung berjalan dari tanah lama (x = -12) ke tanah baru       */
/* (x = +12) di atas 16 pemikul (4 bambu melintang di sumbu z).          */
/* Hook (baris 0–2) = kilas-depan: rumah sudah berjalan di tengah jalan. */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, di, akhir } = L;
export const TOTAL: number = TIMING.total;
const FPS = 30;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const antara = (f: number, a: number, b: number) => f >= a && f < b;

/* ---------------------------------------------------------------- ukuran rumah panggung (m) */
export const X0 = -12, X1 = 12;
export const HW = 3.2, HD = 2.3;           // setengah lebar (x) & setengah dalam (z) badan rumah
export const LANTAI = 1.9, DINDING = 2.5, PUNCAK = 6.6;
export const TIANG_X = [-3, -1, 1, 3], TIANG_Z = [-2.1, 0, 2.1];
export const TANGGA_X = 1.95;               // tangga depan (z 2.3 → 3.7)
/** bambu melintang (sumbu z) di bawah lantai, diikat ke balok; ujungnya ditumpu bambu memanjang (sumbu x) di bahu pemikul */
export const BAMBU_X = [-2.4, -0.8, 0.8, 2.4];
export const BAMBU_PJ = 3.35;                 // setengah panjang bambu melintang (z)
export const BAHU_Z = 3.0, BAHU_PJ = 4.6;     // bambu memanjang di z = ±3,0, setengah panjang 4,6 m
export const TOKOH_T = 1.7;                   // tinggi kartu pemikul
export const PIKUL_Y = 0.74;                  // tinggi bambu di bahu (bahu kartu 1,7 m ≈ 0,45–0,5 × tinggi)
export const ANGKAT_TINGGI = 0.16;
export const BAMBU_Y = PIKUL_Y - ANGKAT_TINGGI; // tinggi bambu saat rumah belum diangkat (pemikul jongkok)
export const TIANG_IBU: V3 = [X0 - 3, 0, 2.1]; // tiang berbekas ukuran tinggi badan anak
export const TIANG_TALI: V3 = [X0 - 1, 0, 2.1];
export const KURSI_TETUA: V3 = [X0 - 4.7, 0, 4.1];
export const TIKAR: V3 = [X1 + 0.6, 0, 6.1];

/* ---------------------------------------------------------------- waktu kejadian */
export const HOOK_AKHIR = ls(3);
export const ANGKAT = wf(9, 2);
export const JALAN_MULAI = wf(11, 6);
export const TIBA = wf(16, 3);
export const TURUN_AKHIR = wf(16, 6) + 8;
export const BAMBU_MASUK = wf(7, 5);
export const WARGA_DATANG = ls(8);
export const POSISI = wf(8, 4);
export const JONGKOK = wf(8, 6);
export const MIRING = wf(12, 13), MIRING_PULIH = wf(12, 17) + 14;
export const XRAY: [number, number, number, number] = [wf(4, 1) - 6, wf(4, 3), wf(4, 9), ls(5) + 6];

/** faktor laju (gerak lambat di baris 13 "waktu melambat") */
const laju = (f: number) => (antara(f, ls(13) - 6, ls(14) + 6) ? 0.3 + 0.7 * (1 - Math.min(smooth((f - ls(13) + 6) / 14), smooth((ls(14) + 6 - f) / 14))) : 1);
/** fase langkah kumulatif (1 = satu langkah) — ritme serempak 1,6 langkah/dtk, ikut gerak lambat */
const FASE: number[] = [];
{
  let acc = 0;
  for (let f = 0; f <= TOTAL + 1; f++) { FASE.push(acc); acc += (1.6 / FPS) * laju(f); }
}
export const faseAt = (f: number) => FASE[Math.max(0, Math.min(FASE.length - 1, Math.round(f)))];
export const laju01 = laju;

/** sedang berjalan? (kaki pemikul melangkah) */
export const berjalan = (f: number) => f < HOOK_AKHIR || antara(f, JALAN_MULAI, TIBA);

/** posisi x pusat rumah */
export const hxAt = (f: number): number => {
  if (f < HOOK_AKHIR) return lerp(-6, 1.5, f / HOOK_AKHIR);
  if (f < JALAN_MULAI) return X0;
  if (f >= TIBA) return X1;
  const a = faseAt(JALAN_MULAI), b = faseAt(TIBA), u = (faseAt(f) - a) / (b - a);
  // mulai & berhenti pelan (8 % pertama dan terakhir)
  const e = u < 0.08 ? (u * u) / 0.16 : u > 0.92 ? 1 - ((1 - u) * (1 - u)) / 0.16 : u;
  return lerp(X0, X1, (e - 0.04) / 0.92);
};
/** tinggi angkat rumah (m) */
export const angkatAt = (f: number): number => {
  if (f < HOOK_AKHIR) return ANGKAT_TINGGI;
  if (f < ANGKAT) return 0;
  if (f < TIBA) {
    const u = (f - ANGKAT) / FPS;
    return ANGKAT_TINGGI * (1 - Math.exp(-u * 5) * Math.cos(u * 11));
  }
  return ANGKAT_TINGGI * (1 - smooth((f - TIBA) / (TURUN_AKHIR - TIBA)));
};
/** lendutan bambu (m) saat menahan beban: hentakan di "ANGKAT!" lalu ikut langkah */
export const lendutAt = (f: number): number => {
  const ang = angkatAt(f) > 0.02 ? 0.05 : 0;
  const kejut = f >= ANGKAT && f < ANGKAT + 40 ? 0.09 * Math.exp(-(f - ANGKAT) / 9) : 0;
  return ang + kejut + (berjalan(f) ? 0.015 * Math.abs(Math.sin(faseAt(f) * Math.PI)) : 0);
};
/** miring rumah (radian, poros z; + = sisi kiri turun) — satu sisi telat (baris 12) */
export const miringAt = (f: number): number => {
  let m = 0;
  if (antara(f, MIRING, MIRING_PULIH + 30)) m = 0.07 * smooth((f - MIRING) / 12) * (1 - smooth((f - MIRING_PULIH) / 26));
  // getaran kecil saat diangkat/berjalan (struktur kokoh, bukan jeli)
  if (angkatAt(f) > 0.02) m += 0.006 * Math.sin(faseAt(f) * Math.PI * 2) + (f >= ANGKAT && f < ANGKAT + 50 ? 0.02 * Math.exp(-(f - ANGKAT) / 12) * Math.sin((f - ANGKAT) * 0.9) : 0);
  return m;
};
/** naik-turun badan rumah per langkah */
export const ayunAt = (f: number) => (berjalan(f) && angkatAt(f) > 0.02 ? 0.035 * Math.abs(Math.sin(faseAt(f) * Math.PI)) : 0);
/** dinding depan transparan (kamera "menembus dinding" baris 4) */
export const xrayAt = (_f: number) => 0;
const _xrayLama = (f: number) => (f < XRAY[0] || f >= XRAY[3] ? 0 : Math.min(smooth((f - XRAY[0]) / (XRAY[1] - XRAY[0])), 1 - smooth((f - XRAY[2]) / (XRAY[3] - XRAY[2]))));
/** bambu melintang terpasang? geser masuk (z) dari depan, tiap batang bergiliran; dilepas sesudah rumah turun */
export const LEPAS = TURUN_AKHIR + 30;
export const bambuAt = (f: number, i: number): { ada: boolean; dz: number } => {
  if (f < HOOK_AKHIR) return { ada: true, dz: 0 };
  if (f >= LEPAS) return { ada: false, dz: 0 };
  const t0 = BAMBU_MASUK + i * 6;
  if (f < t0 - 2) return { ada: false, dz: 0 };
  return { ada: true, dz: 8 * (1 - smooth((f - t0) / 28)) };
};
/** bambu memanjang di bahu: masuk saat warga mengambil posisi (geser x dari samping) */
export const bahuAt = (f: number, s: number): { ada: boolean; dx: number } => {
  if (f < HOOK_AKHIR) return { ada: true, dx: 0 };
  if (f >= LEPAS || f < WARGA_DATANG) return { ada: false, dx: 0 };
  return { ada: true, dx: s * 10 * (1 - smooth((f - WARGA_DATANG - 10) / 40)) };
};
/** tangga depan dilepas selama bambu terpasang (bambu memanjang melintasi tangga) */
export const tanggaAda = (f: number) => f >= HOOK_AKHIR && (f < BAMBU_MASUK || f >= LEPAS);

/* ---------------------------------------------------------------- tokoh */
export type Pos = { at: V3; ada: boolean; jalan?: boolean };
const NO: Pos = { at: [0, 0, 0], ada: false };

/** 16 pemikul: 8 di bambu depan (z = +3), 8 di bambu belakang (z = -3) */
export const PEMIKUL: { x: number; z: number }[] = [-3.95, -2.85, -1.75, -0.6, 0.6, 1.75, 2.85, 3.95].flatMap((x, i) => [
  { x: x + (i % 2 ? 0.05 : -0.04), z: BAHU_Z + 0.02 }, { x: x + (i % 2 ? -0.05 : 0.04), z: -BAHU_Z - 0.02 },
]);
export const pemikulAt = (f: number, k: number): Pos => {
  const p = PEMIKUL[k], hx = hxAt(f);
  const at: V3 = [hx + p.x, 0, p.z];
  if (f < HOOK_AKHIR) return { at, ada: true, jalan: true };
  if (f < WARGA_DATANG) return NO;
  if (f < POSISI) {
    // berdatangan dari kiri/kanan jalan
    const u = smooth((f - WARGA_DATANG - (k % 5) * 4) / (POSISI - WARGA_DATANG - 16));
    const dari: V3 = [hx + (k % 2 ? 9 : -9) + (k % 4) * 0.8, 0, p.z * 1.7];
    return { at: [lerp(dari[0], at[0], u), 0, lerp(dari[2], at[2], u)], ada: true, jalan: u < 1 };
  }
  if (f >= ls(17)) return NO; // istirahat → duduk makan di tikar
  return { at, ada: true, jalan: berjalan(f) };
};
export const tetuaAt = (f: number): Pos & { naik?: boolean } => {
  if (f < HOOK_AKHIR) return NO;
  if (antara(f, WARGA_DATANG, ANGKAT + 30)) return { at: [KURSI_TETUA[0], 0.46, KURSI_TETUA[2]], ada: true, naik: true };
  if (antara(f, ANGKAT + 30, ls(17))) return { at: [hxAt(f) + 4.7, 0, 3.7], ada: true, jalan: berjalan(f) };
  return NO;
};
export const ibuAt = (f: number): Pos => {
  if (antara(f, ls(5) - 4, ls(6))) return { at: [TIANG_IBU[0] + 0.48, 0, TIANG_IBU[2] + 0.45], ada: true };
  if (antara(f, ls(16), ls(17))) return { at: [X1 + 4.4, 0, 3.4], ada: true };
  return NO;
};
/** anak-anak bersorak mengikuti di belakang rumah */
export const ANAK_OFS: V3[] = [[-5.0, 0, 2.6], [-5.7, 0, 1.3], [-4.5, 0, 3.5]];
export const anakAt = (f: number, i: number): Pos => {
  const ada = f < HOOK_AKHIR || antara(f, JALAN_MULAI, ls(17));
  if (!ada) return NO;
  const o = ANAK_OFS[i];
  return { at: [hxAt(f) + o[0] + Math.sin(f * 0.07 + i) * 0.25, 0, o[2]], ada: true, jalan: true };
};
/** montase baris 7: dua warga menurunkan TV lewat tangga, satu mengikat tali */
export const tvAt = (f: number, i: number): Pos & { y: number } => {
  const a = ls(7) - 6, b = wf(7, 2) + 6;
  if (!antara(f, a, b)) return { ...NO, y: 0 };
  const u = smooth((f - a) / (b - a));
  return { at: [X0 + TANGGA_X + (i ? 0.45 : -0.45), 0, lerp(2.45, 4.2, u) + i * 0.15], ada: true, y: Math.max(0, lerp(LANTAI, -0.1, u)), jalan: true };
};
export const pengikatAt = (f: number): Pos => (antara(f, wf(7, 2) - 4, wf(7, 5)) ? { at: [TIANG_TALI[0] + 0.42, 0, TIANG_TALI[2] + 0.42], ada: true } : NO);
/** penonton tetap di pinggir jalan */
export const PENONTON: V3[] = [[-17, 0, -6.4], [-8.6, 0, -6.6], [-2.4, 0, -6.2], [4.6, 0, -6.5], [9.4, 0, -6.3], [16.5, 0, -6.6], [-16.6, 0, 6.6], [-5.6, 0, 6.8], [3.6, 0, 7.4], [18, 0, 6.4]];
export const penontonAt = (f: number, i: number): Pos => (f < ls(16) ? { at: PENONTON[i], ada: true } : NO);
/** makan bersama di tikar: 6 duduk menghadap kamera (baris belakang), 5 membelakangi (depan) */
export const MAKAN: { at: V3; hadap: "depan" | "belakang" }[] = [
  ...[-1.6, -0.6, 0.4, 1.4, 2.4, 3.2].map((dx) => ({ at: [TIKAR[0] + dx - 0.6, 0, TIKAR[2] - 0.75] as V3, hadap: "depan" as const })),
  ...[-1.2, -0.2, 0.8, 1.8, 2.8].map((dx) => ({ at: [TIKAR[0] + dx - 0.6, 0, TIKAR[2] + 0.85] as V3, hadap: "belakang" as const })),
];
export const makanAda = (f: number) => f >= ls(17);
/** ayam kabur di depan rumah (hook) */
export const ayamAt = (f: number, i: number): Pos => {
  if (f >= HOOK_AKHIR) return NO;
  const hx = hxAt(f), t = f / FPS;
  return { at: [hx + 5.6 + i * 0.9 + t * (1.1 + i * 0.3), 0, 1.4 - i * 1.1 + Math.sin(t * 3 + i) * 0.3], ada: true, jalan: true };
};

/* ---------------------------------------------------------------- kunci kamera */
const hx = hxAt;
const T = (f: number) => Math.round(f);
// [frame, pos x,y,z, look x,y,z, fov, roll]
export const KUNCI: KunciKamera[] = [
  // 0 hook: kamera sejajar tanah di jalur depan rumah — puluhan kaki muncul dari debu, rumah bergerak ke arah kamera
  [0, hx(0) + 6.6, 0.3, 5.0, hx(0) + 2.0, 0.75, 2.5, 46, 5],
  [di(0, 0.6), hx(di(0, 0.6)) + 5.9, 0.32, 5.2, hx(di(0, 0.6)) + 1.6, 0.95, 2.3, 46, 3],
  [akhir(0) - 4, hx(akhir(0)) + 5.5, 0.36, 5.4, hx(akhir(0)) + 1.2, 1.25, 2.0, 46, 0],
  // 1 mendongak cepat: rumah utuh berjalan
  [ls(1) + 6, hx(ls(1)) + 6.6, 0.7, 6.6, hx(ls(1)) + 0.8, 3.4, 0.4, 54, -6],
  [akhir(1) - 4, hx(akhir(1)) + 7.4, 1.1, 7.8, hx(akhir(1)) + 0.4, 3.6, 0.0, 56, -2],
  // 2 wide: warga memikul rumah, kampung di belakang
  [ls(2) + 6, hx(ls(2)) + 6.0, 3.2, 13.5, hx(ls(2)), 2.6, 0, 48, 0],
  [akhir(2) - 2, hx(akhir(2)) + 3.6, 3.8, 14.5, hx(akhir(2)) - 0.4, 2.6, 0, 46, 0],
  // 3 kembali ke rumah sebelum dipindahkan (tanah lama) — judul
  [ls(3) - 1, hx(akhir(2)) + 3.6, 3.8, 14.5, hx(akhir(2)) - 0.4, 2.6, 0, 46, 0],
  [ls(3), X0 + 5.0, 2.0, 12.5, X0, 3.0, 0, 46, 0],
  [akhir(3) - 4, X0 + 3.4, 2.2, 10.2, X0, 3.1, 0, 44, 0],
  // 4 menembus dinding: sambungan tiang–balok terlihat (dinding depan memudar)
  [ls(4) + 6, X0 + HW + 2.6, 1.5, HD + 3.4, X0 + 2.6, 1.9, 1.4, 42, 0],
  [wf(4, 3), X0 + HW + 2.0, 1.55, HD + 2.6, X0 + 2.7, 1.95, 1.6, 38, 0],
  [akhir(4) - 4, X0 + HW + 1.7, 1.6, HD + 2.2, X0 + 2.8, 2.0, 1.7, 36, 0],
  // 5 ibu mengusap tiang berbekas ukuran tinggi anak
  [ls(5) + 2, X0 - 1.6, 1.25, 4.7, TIANG_IBU[0] + 0.2, 1.1, TIANG_IBU[2], 38, 0],
  [akhir(5) - 4, X0 - 2.0, 1.2, 4.3, TIANG_IBU[0] + 0.2, 1.05, TIANG_IBU[2], 34, 0],
  // 6 extreme wide: rumah vs manusia
  [ls(6) - 1, X0 - 2.0, 1.2, 4.3, TIANG_IBU[0] + 0.2, 1.05, TIANG_IBU[2], 34, 0],
  [ls(6), X0 + 8.4, 5.8, 18.4, X0, 2.4, 0, 46, 0],
  [ls(6) + 4, X0 + 8, 6.2, 19, X0, 2.4, 0, 46, 0],
  [akhir(6) - 2, X0 + 6, 7.2, 21, X0, 2.4, 0, 46, 0],
  // 7 montase: TV lewat tangga → tali di tiang → bambu masuk ke bawah lantai
  [ls(7) - 1, X0 + 6, 7.2, 21, X0, 2.4, 0, 46, 0],
  [ls(7), X0 + 4.6, 1.7, 6.6, X0 + TANGGA_X, 1.3, 3.0, 42, 0],
  [wf(7, 2) - 1, X0 + 4.4, 1.6, 6.4, X0 + TANGGA_X, 1.0, 3.4, 42, 0],
  [wf(7, 2), TIANG_TALI[0] + 0.9, 1.35, 4.5, TIANG_TALI[0], 1.25, TIANG_TALI[2], 36, 0],
  [wf(7, 5) - 1, TIANG_TALI[0] + 0.8, 1.3, 4.3, TIANG_TALI[0], 1.25, TIANG_TALI[2], 34, 0],
  [wf(7, 5), X0 + 0.0, 0.75, 8.4, X0, 1.1, 0, 44, 0],
  [akhir(7) - 2, X0 + 0.0, 0.85, 8.8, X0, 1.15, 0, 44, 0],
  // 8 warga berdatangan (udara) → close-up pundak & tangan → Pak Tetua bersiap
  [ls(8) - 1, X0 + 0.0, 0.85, 8.8, X0, 1.15, 0, 44, 0],
  [ls(8), X0 + 9.0, 4.6, 13.0, X0, 0.8, 1.5, 50, -4],
  [ls(8) + 4, X0 + 8.8, 4.7, 12.8, X0, 0.8, 1.5, 50, -4],
  [POSISI - 1, X0 + 6.5, 4.0, 11.5, X0, 0.9, 1.5, 48, 0],
  [POSISI, X0 + 3.6, 0.9, 6.1, X0 + 2.4, 0.7, 3.0, 36, 0],
  [wf(8, 6) - 1, X0 + 3.4, 0.88, 5.9, X0 + 2.4, 0.68, 3.0, 34, 0],
  [wf(8, 6), KURSI_TETUA[0] + 1.6, 1.3, KURSI_TETUA[2] + 3.6, KURSI_TETUA[0], 1.45, KURSI_TETUA[2], 40, 0],
  [akhir(8) - 2, KURSI_TETUA[0] + 1.4, 1.3, KURSI_TETUA[2] + 3.2, KURSI_TETUA[0], 1.5, KURSI_TETUA[2], 38, 0],
  // 9 "Satu... dua... ANGKAT!" — rendah & lebar, rumah terangkat
  [ls(9) - 1, KURSI_TETUA[0] + 1.4, 1.3, KURSI_TETUA[2] + 3.2, KURSI_TETUA[0], 1.5, KURSI_TETUA[2], 38, 0],
  [ls(9), X0 + 6.2, 0.7, 9.2, X0, 1.9, 0, 46, 0],
  [ANGKAT, X0 + 5.8, 0.7, 8.8, X0, 2.0, 0, 46, 0],
  [akhir(9) - 2, X0 + 5.6, 0.75, 8.6, X0, 2.2, 0, 48, 0],
  // 10 close-up tiang menjauh dari tanah, kayu berderit
  [ls(10) - 1, X0 + 5.6, 0.75, 8.6, X0, 2.2, 0, 48, 0],
  [ls(10), TIANG_IBU[0] - 1.7, 0.42, 2.7, TIANG_IBU[0], 0.35, TIANG_IBU[2], 36, 0],
  [wf(10, 4), TIANG_IBU[0] - 1.5, 0.5, 2.6, TIANG_IBU[0], 0.45, TIANG_IBU[2], 36, 0],
  [di(10, 0.72) - 1, TIANG_IBU[0] - 1.45, 0.52, 2.58, TIANG_IBU[0], 0.47, TIANG_IBU[2], 36, 0],
  [di(10, 0.72), X0 + 5.6, 1.8, 10.4, X0, 2.5, 0, 46, 0],
  [akhir(10) - 2, X0 + 5.2, 2.0, 10, X0, 2.6, 0, 46, 0],
  // 11 mulai berjalan: tracking samping → berputar ke depan
  [ls(11) + 4, X0 + 1, 1.8, 11, X0, 2.4, 0, 46, 0],
  [JALAN_MULAI, hx(JALAN_MULAI) + 1, 1.7, 10.5, hx(JALAN_MULAI), 2.4, 0, 46, 0],
  [akhir(11) - 2, hx(akhir(11)) + 8.5, 2.0, 5.4, hx(akhir(11)), 2.5, 0, 46, -5],
  // 12 tidak kompak → rumah miring → Pak Tetua memberi aba-aba
  [ls(12) + 6, hx(ls(12) + 6) + 9.6, 2.3, 6.4, hx(ls(12) + 6), 2.6, 0, 46, -3],
  [MIRING - 4, hx(MIRING) + 9.8, 2.2, 7.8, hx(MIRING), 2.5, 0.4, 44, 0],
  [MIRING_PULIH - 10, hx(MIRING_PULIH) + 8.2, 1.9, 6.6, hx(MIRING_PULIH) + 4.7, 1.8, 3.7, 40, 0],
  [akhir(12) - 2, hx(akhir(12)) + 8.6, 2.0, 7.2, hx(akhir(12)) + 2.4, 2.2, 2.0, 42, 0],
  // 13 waktu melambat: kamera berputar, panah beban
  [ls(13), hx(ls(13)) + 7.4, 3.2, 8.4, hx(ls(13)), 2.4, 0, 46, 0],
  [di(13, 0.5), hx(di(13, 0.5)) + 1.6, 4.2, 11.2, hx(di(13, 0.5)), 2.3, 0, 46, 0],
  [akhir(13) - 2, hx(akhir(13)) - 5.0, 4.0, 10.0, hx(akhir(13)), 2.2, 0, 46, 0],
  // 14 beban terbagi ke banyak pundak (depan, sedikit tinggi)
  [ls(14) + 4, hx(ls(14)) - 1.0, 2.7, 10.2, hx(ls(14)), 1.8, 2.4, 44, 0],
  [akhir(14) - 2, hx(akhir(14)) + 1.0, 2.5, 9.6, hx(akhir(14)), 1.7, 2.4, 44, 0],
  // 15 close-up langkah serempak → udara: rombongan
  [ls(15) + 4, hx(ls(15)) + 1.4, 0.42, 6.2, hx(ls(15)) + 1.2, 0.4, 3.0, 42, 0],
  [wf(15, 8) - 1, hx(wf(15, 8)) + 1.4, 0.45, 6.2, hx(wf(15, 8)) + 1.2, 0.45, 3.0, 42, 0],
  [wf(15, 8), hx(wf(15, 8)) - 6, 14, 12, hx(wf(15, 8)) + 2, 0, 0, 50, -6],
  [akhir(15) - 2, hx(akhir(15)) - 4, 17, 14, hx(akhir(15)) + 2, 0, 0, 50, 0],
  // 16 tiba di tanah baru: diturunkan perlahan di atas umpak batu, pemilik lega
  [ls(16) - 1, hx(akhir(15)) - 4, 17, 14, hx(akhir(15)) + 2, 0, 0, 50, 0],
  [ls(16), X1 + 7.4, 1.8, 9.6, X1 + 0.5, 1.8, 0.5, 44, 0],
  [ls(16) + 4, X1 + 7.2, 1.7, 9.4, X1 + 0.5, 1.8, 0.5, 44, 0],
  [TURUN_AKHIR, X1 + 6.6, 1.6, 8.6, X1 + 2.4, 1.6, 1.8, 40, 0],
  [akhir(16) - 2, X1 + 6.4, 1.6, 8.2, X1 + 3.4, 1.55, 2.8, 38, 0],
  // 17 makan bersama di tikar
  [ls(17) + 2, X1 + 1.8, 2.6, 11.4, TIKAR[0], 0.4, TIKAR[2], 42, 0],
  [akhir(17) - 2, X1 + 1.4, 2.5, 10.9, TIKAR[0], 0.45, TIKAR[2], 40, 0],
  // 18 kamera menjauh perlahan ke langit jingga
  [ls(18) + 2, X1 + 1.2, 2.6, 11.4, TIKAR[0], 0.7, TIKAR[2] - 0.5, 42, 0],
  [di(18, 0.5), X1 - 1, 8, 20, X1, 3.0, -2, 46, 0],
  [TOTAL, X1 - 4, 15, 30, X1, 6.0, -12, 50, 0],
].map((k) => [T(k[0]), ...k.slice(1)]);

export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};
/** guncangan kamera hanya saat benturan: "ANGKAT!" & rumah miring */
export const guncangAt = (f: number): V3 => {
  let a = 0;
  if (f >= ANGKAT && f < ANGKAT + 24) a = 0.06 * Math.exp(-(f - ANGKAT) / 7);
  if (f >= ls(10) && f < ls(10) + 18) a = Math.max(a, 0.02);
  if (f >= MIRING && f < MIRING + 14) a = Math.max(a, 0.025 * (1 - (f - MIRING) / 14));
  return [a * Math.sin(f * 2.9), a * 0.7 * Math.sin(f * 3.7 + 1), 0];
};

/* ---------------------------------------------------------------- rumah lain di kampung (statis) */
export const RUMAH_LAIN: { at: V3; rotY: number; warna: number }[] = [
  { at: [-22, 0, -11], rotY: 0, warna: 1 }, { at: [-10.5, 0, -12.5], rotY: 0, warna: 2 }, { at: [0.5, 0, -11.5], rotY: 0, warna: 3 },
  { at: [11.5, 0, -12.5], rotY: 0, warna: 1 }, { at: [23, 0, -11.5], rotY: 0, warna: 2 },
  { at: [-26, 0, 11.5], rotY: Math.PI, warna: 3 }, { at: [27, 0, 12.5], rotY: Math.PI, warna: 1 },
];

/* ---------------------------------------------------------------- halangan untuk QA kamera */
export const halangan = (f: number): Halangan[] => {
  const h = hxAt(f), y = angkatAt(f);
  const out: Halangan[] = [
    { nama: "badan rumah berjalan", bentuk: "kotak", min: [h - HW - 0.3, LANTAI - 0.3 + y, -HD - 0.4], max: [h + HW + 0.3, PUNCAK + y, HD + 0.4], ruang: xrayAt(f) > 0.5 },
    ...TIANG_X.flatMap((tx) => TIANG_Z.map((tz) => ({ nama: `tiang ${tx},${tz}`, bentuk: "kotak" as const, min: [h + tx - 0.15, y, tz - 0.15] as V3, max: [h + tx + 0.15, LANTAI + y, tz + 0.15] as V3 }))),
    ...RUMAH_LAIN.map((r, i) => ({ nama: `rumah lain ${i}`, bentuk: "kotak" as const, min: [r.at[0] - HW - 0.3, 0, r.at[2] - HD - 1.6] as V3, max: [r.at[0] + HW + 0.3, PUNCAK, r.at[2] + HD + 1.6] as V3 })),
  ];
  if (tanggaAda(f)) out.push({ nama: "tangga", bentuk: "kotak", min: [h + TANGGA_X - 0.5, 0, HD], max: [h + TANGGA_X + 0.5, LANTAI + y, HD + 1.4] });
  const tokoh: [string, Pos, number, boolean][] = [
    ...PEMIKUL.map((_, k) => [`pemikul ${k}`, pemikulAt(f, k), 1.65, (f >= POSISI && f < JONGKOK) || (f >= ls(15) && f < wf(15, 8))] as [string, Pos, number, boolean]),
    ["Pak Tetua", tetuaAt(f), 1.6, f >= wf(8, 6) && f < ls(9)],
    ["Ibu", ibuAt(f), 1.6, f >= ls(5) && f < ls(6)],
    ["TV 0", tvAt(f, 0), 1.65, false], ["TV 1", tvAt(f, 1), 1.65, false],
    ["pengikat", pengikatAt(f), 1.65, true],
    ...[0, 1, 2].map((i) => [`anak ${i}`, anakAt(f, i), 1.05, false] as [string, Pos, number, boolean]),
    ...PENONTON.map((_, i) => [`penonton ${i}`, penontonAt(f, i), 1.65, false] as [string, Pos, number, boolean]),
  ];
  for (const [n, p, t, cu] of tokoh) if (p.ada) out.push(halanganTokoh(n, p.at, t, { closeUp: cu }));
  if (makanAda(f)) MAKAN.forEach((m, i) => out.push(halanganTokoh(`makan ${i}`, m.at, 1.0, { closeUp: true })));
  return out;
};
