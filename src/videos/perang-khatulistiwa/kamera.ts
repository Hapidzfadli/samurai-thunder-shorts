/* ================================================================== */
/* Kamera, tata letak & lintasan "Perang Khatulistiwa" (murni, tanpa     */
/* React) — dicek: bash scripts/qa/cek_kamera.sh perang-khatulistiwa     */
/*                                                                      */
/* 3 DUNIA (rules/camera.md §2b, maks 3):                               */
/*  "luar"    — Nusantara: pantai (0,0,0), gunung-hanggar G (z=+1500),   */
/*              sawah di antaranya, laut ke -z, langit pertempuran      */
/*              (jangkar formasi A(f) di ketinggian 480 m), kapal perang */
/*              di KAPAL, Jakarta di JKT.                               */
/*  "komando" — ruang komando bawah tanah (lantai y = 0).               */
/*  "dasar"   — dasar Laut Banda: kuil + mata raksasa (lantai y = 0).   */
/* Antar dunia/lokasi = potongan (kunci berjarak 1 frame).              */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, di, akhir } = L;
export const TOTAL: number = TIMING.total;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const antara = (f: number, a: number, b: number) => f >= a && f < b;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ---------------------------------------------------------------- dunia aktif */
export type Dunia = "luar" | "komando" | "dasar";
export const KOMANDO_1: [number, number] = [ls(2), ls(4)];
export const KOMANDO_2: [number, number] = [ls(14), ls(16)];
export const DASAR_MULAI = wf(20, 4) + 6;
export const HITAM = wf(20, 6) + 30; // potong ke hitam
export const duniaAt = (f: number): Dunia => (f >= DASAR_MULAI ? "dasar" : antara(f, ...KOMANDO_1) || antara(f, ...KOMANDO_2) ? "komando" : "luar");

/* ---------------------------------------------------------------- lokasi dunia luar */
export const G = 1500;                    // muka tebing hanggar di z = G (menghadap -z)
export const TEROWONG = { lebar: 70, tinggi: 46, dalam: 150 };
export const TEBING = { lebar: 320, tinggi: 120, dalam: 230 };
export const JKT: V3 = [-3200, 0, 1800];   // Jakarta (Monas di pusat)
export const KAPAL_C: V3 = [2600, 0, -2400];
export const KRAK: V3 = [0, 0, -3960];      // pusat retakan Arunika di Laut Banda
export const ANAK_AT: V3 = [0, 0, 0];
/** posisi anak di hook: mundur selangkah saat kaget, lalu lari ke arah laut mengejar armada (shot 3) */
export const ANAK_LARI = [wf(1, 4) + 4, wf(1, 8) + 2] as const;
export const anakAt = (f: number): V3 => {
  const m = Math.max(0, Math.min(1, (f - 24) / 8)); // loncat mundur kaget
  const u = Math.max(0, Math.min(1, (f - ANAK_LARI[0]) / (ANAK_LARI[1] - ANAK_LARI[0])));
  const lari = u * u * (3 - 2 * u) * 0.35 + u * 0.65; // cepat lepas landas, lalu laju rata
  return [-0.25 * lari, 0, 0.35 * m * (m * (3 - 2 * m)) - 4.2 * lari];
};
/* hook: armada Aegis dari laut (-z) menuju daratan (+z) */
export const HOOK_SUN: V3 = [0.25, 0.14, 0.96];
const INDUK: V3[] = [[-260, 520, 300], [340, 650, -900], [-760, 780, -2000]];
export const INDUK_N = INDUK.length;
export const indukAt = (f: number, i: number): V3 => [INDUK[i][0], INDUK[i][1], INDUK[i][2] + 1.6 * f];
export const LINTAS_N = 6;
export const lintasAt = (f: number, i: number): V3 => [-30 + (i % 3) * 22 - (i >= 3 ? 16 : 0), 55 + (i % 2) * 16 + i * 3 - (i >= 3 ? 34 : 0), 4.5 * (f - 100) - (i % 3) * 30 - Math.floor(i / 3) * 230];

/* ---------------------------------------------------------------- waktu kejadian */
export const PINTU_BUKA = wf(4, 7) - 6;            // tebing terbelah
export const MELUNCUR = ls(6) - 2;                  // Garuda-X keluar
export const TUTUP_TRANSMISI = wf(3, 1) + 14;       // Raka memutus → layar gelap
export const PETIR_1 = wf(8, 0) + 4;
export const MASUK_AWAN = wf(9, 2) + 10, KELUAR_AWAN = wf(9, 4) - 2;
export const PADAM = wf(11, 1) - 2;
export const TITAN_MUNCUL = wf(13, 1);
export const LAYAR_MATI = wf(14, 2);
export const PUTAR_BALIK = wf(17, 7);
export const MENYALA = wf(18, 6) - 4;
export const MESIN_MATI = wf(19, 1) + 6;
export const MATA_BUKA = wf(20, 5);

/* ---------------------------------------------------------------- jangkar formasi di langit */
export const ALT = 480;
export const V = 2.2; // m/frame (≈ 240 km/j terasa cepat terhadap awan)
export const A = (f: number): V3 => [0, ALT, -800 - V * (f - ls(7))];
/** jangkar akhir (dua armada berhadapan di atas Laut Banda), bergerak lambat */
export const A2 = (f: number): V3 => [0, ALT, -3500 - 0.9 * (f - ls(18))];

/* ---- lintasan peluncuran (baris 5–6): terowong → air terjun → sawah → naik menembus awan */
const LUNCUR: number[][] = [
  [0, 0, 2.6, G + 60],
  [MELUNCUR, 0, 2.6, G + 60],
  [MELUNCUR + 22, 0, 3.4, G - 30],
  [MELUNCUR + 40, 0, 14, G - 140],
  [MELUNCUR + 60, 0, 22, G - 280],
  [MELUNCUR + 78, 0, 110, G - 420],
  [MELUNCUR + 96, 0, 260, G - 520],
  [MELUNCUR + 120, 0, 420, G - 600],
];
export const SKUADRON: V3[] = [[0, 0, 0], [-22, 0, 26], [22, 0, 26], [-44, 0, 52], [44, 0, 52], [0, 0, 64]];
export const luncurAt = (f: number, i: number): V3 => {
  const tunda = i === 0 ? 0 : 3 + (i % 3) * 4 + Math.floor(i / 3) * 6;
  const [x, y, z] = splinePchip(LUNCUR, f - tunda);
  const o = SKUADRON[i];
  const sebar = smooth((f - tunda - MELUNCUR - 30) / 40); // menyebar ke formasi setelah keluar
  return [x + o[0] * (i ? 0.45 + 0.55 * sebar : 1), y + o[1] - (i ? 0 : 0), z + o[2] * (0.4 + 0.6 * sebar)];
};

/* ---- Arga di langit: offset dari A(f) */
const OFF_ARGA: number[][] = [
  [ls(7), 0, 0, 0],
  [wf(9, 2) - 8, 4, 2, -6],
  [MASUK_AWAN, 0, 46, -40],
  [KELUAR_AWAN, 0, 26, 150],
  [ls(10), 0, -24, 120],
  [ls(13), 0, 0, 0],
  [PUTAR_BALIK - 10, 0, 0, 0],
  [PUTAR_BALIK + 30, 70, -6, -40],
  [PUTAR_BALIK + 60, 150, -10, 40],
  [ls(18), 160, -12, 360],
];
export const argaAt = (f: number): V3 => {
  const o = splinePchip(OFF_ARGA, f);
  const redam = 1 - smooth((f - ls(9) + 40) / 40); // goyang berhenti sebelum dialog kokpit
  const w = antara(f, ls(7), ls(9)) ? [14 * Math.sin((f - ls(7)) * 0.035) * redam, 4 * Math.sin((f - ls(7)) * 0.05) * redam, 0] : [0, 0, 0];
  return add(A(f), [o[0] + w[0], o[1] + w[1], o[2] + w[2]]);
};
export const argaTersembunyi = (f: number) => antara(f, MASUK_AWAN + 4, KELUAR_AWAN - 2);

/* ---- wingman Garuda (offset dari Arga), absen saat "pertahanan runtuh" lalu bergabung kembali */
export const WING: V3[] = [[-26, -5, 28], [26, -5, 28], [-52, -10, 56], [52, -10, 56], [0, -9, 66]];
export const wingAt = (f: number, i: number): { at: V3; ada: boolean } => {
  if (antara(f, ls(9), ls(13))) return { at: [0, 0, 0], ada: false };
  if (antara(f, ls(14), PUTAR_BALIK + 50)) return { at: [0, 0, 0], ada: false };
  const g = argaAt(f), o = WING[i];
  const masuk = f >= PUTAR_BALIK + 50 && f < ls(18) ? 1 - smooth((f - PUTAR_BALIK - 50 - i * 6) / 50) : 0; // menukik bergabung dari atas-samping
  return { at: add(g, [o[0] * (1 + masuk * 2), o[1] + masuk * 90, o[2] + masuk * 120]), ada: true };
};

/* ---- Aegis: berpapasan (baris 7) & enam pengejar (baris 8–9) */
export const aegisPapasAt = (f: number, i: number): V3 => {
  const a = A(f);
  const k = f - ls(7);
  return [a[0] + (i - 3.5) * 24 + (i % 2) * 6, a[1] + 10 + (i % 3) * 7, a[2] - 700 + k * 6.4 + (i % 4) * 16];
};
export const PENGEJAR = [0, 1, 2, 3, 4, 5];
export const pengejarAt = (f: number, i: number): V3 => {
  const a = A(f);
  const lag = 18 + (i % 3) * 6;
  const w = [14 * Math.sin((f - lag - ls(7)) * 0.035), 4 * Math.sin((f - lag - ls(7)) * 0.05)];
  const masuk = smooth((f - wf(8, 5) + 30) / 50); // menyusul dari belakang
  return [a[0] + (i - 2.5) * 13 + w[0], a[1] + (i % 2 ? 6 : -4) + w[1], a[2] + 50 + (i % 3) * 16 + (1 - masuk) * 220];
};
export const pengejarAda = (f: number) => antara(f, wf(8, 5) - 30, ls(10));

/* ---- drone (baris 7–8) berjatuhan */
export const DRONE_N = 9;
export const droneAt = (f: number, i: number): { at: V3; jatuh: number } => {
  const a = A(f);
  const t0 = wf(8, 2) + i * 5 - 6;
  const jatuh = Math.max(0, f - t0);
  return { at: [a[0] + (i - 4) * 30 + Math.sin(i) * 8, a[1] + 28 - (i % 3) * 14 - 0.03 * jatuh * jatuh, a[2] - 180 + i * 22 + jatuh * 2.0], jatuh };
};

/* ---- Aegis Titan */
export const titanAt = (f: number): V3 => {
  if (f < ls(18)) { const a = A(f); return [a[0] + 40, a[1] + 210, a[2] - 760 + 4.2 * Math.max(0, f - ls(13))]; }
  const b = A2(f); return [b[0], b[1] + 330, b[2] - 1500];
};

/* ---- dua armada berhadapan (baris 18–19) */
export const GARUDA_AKHIR: V3[] = Array.from({ length: 9 }, (_, i) => [(i - 4) * 34 + (i % 2) * 8, (i % 3) * 10 - 10, Math.abs(i - 4) * 14] as V3);
export const AEGIS_AKHIR: V3[] = Array.from({ length: 14 }, (_, i) => [(i - 6.5) * 34, (i % 3) * 14 - 6, -820 - Math.abs(i - 6.5) * 16] as V3);
/** kejatuhan setelah mesin mati (lambat melayang, lalu turun) */
export const jatuhAt = (f: number, i = 0) => { const t = Math.max(0, f - MESIN_MATI - (i % 4) * 3); return 0.006 * t * t; };
export const mesinAt = (f: number, i = 0) => (f < MESIN_MATI + (i % 5) * 2 ? 1 : Math.max(0, 1 - (f - MESIN_MATI - (i % 5) * 2) / 6));
export const garudaAkhirAt = (f: number, i: number): V3 => { const b = A2(f), o = GARUDA_AKHIR[i]; return [b[0] + o[0], b[1] + o[1] - jatuhAt(f, i), b[2] + o[2]]; };
export const aegisAkhirAt = (f: number, i: number): V3 => { const b = A2(f), o = AEGIS_AKHIR[i]; const maju = Math.min(f, MESIN_MATI) - ls(18); return [b[0] + o[0], b[1] + o[1] - jatuhAt(f, i + 2), b[2] + o[2] + maju * 1.6 + Math.max(0, f - MESIN_MATI) * 0.6]; };
/** dua kokpit berdampingan (saling pandang): Arga = Garuda 4, lawan = jet Aegis yang terbawa mendekat */
export const LAWAN_OFS: V3 = [15, 1.5, -3];
export const DUA_KOKPIT = wf(19, 3) - 4;

/* ---------------------------------------------------------------- komando (dunia 2) */
export const RAKA_AT: V3 = [0, 0, 1.6];
export const HALE_AT: V3 = [0, 0.55, -2.6];   // di atas meja proyektor bundar
export const KRU_AT: V3[] = [[-4.2, 0, -0.6], [-2.6, 0, -3.4], [2.6, 0, -3.4], [4.2, 0, -0.6]];
export const NARA_AT: V3 = [3.3, 0, 2.2];
export const LAYAR_Z = -6.6;

/* ---------------------------------------------------------------- kunci kamera */
const T = (f: number) => f;
type Basis = (f: number) => V3;
const BASIS = new Map<number, Basis>(); // frame kunci → jangkar bergeraknya
const rel = (f: number, o: number[], basis: Basis = A): number[] => {
  const a = basis(f);
  BASIS.set(f, basis);
  return [f, a[0] + o[0], a[1] + o[1], a[2] + o[2], a[0] + o[3], a[1] + o[4], a[2] + o[5], o[6], o[7] ?? 0];
};
const relArga = (f: number, o: number[]) => rel(f, o, argaAt);

export const KUNCI: KunciKamera[] = [
  /* 0 "Tahun 2047." — sudut rendah 30 cm dari pasir, anak di sepertiga kiri, dolly mundur lalu tilt-up */
  [0, -0.5, 0.35, -1.6, 0.45, 2.0, 6, 60, 0],
  [40, -0.6, 0.38, -2.4, 0.5, 3.4, 6, 60, 0],
  [akhir(0) - 1, -0.7, 0.42, -3.1, 0.6, 9, 6, 62, 0],
  /* 1a "Ketika dunia kehabisan energi," — jet Aegis melintas rendah tepat di atas kamera */
  [akhir(0), 3, 0.7, -2, -6, 34, -70, 56, 0],
  [wf(1, 4) - 1, 2.6, 0.75, -2.2, -3, 75, -30, 54, 4],
  /* 1b "langit Indonesia tiba-tiba dipenuhi" — extreme wide, cakrawala rendah, anak kecil di bawah; crane naik */
  rel(wf(1, 4), [0.6, 0.8, 1.9, -6, 22, -140, 76, 10], anakAt),
  rel(wf(1, 4) + 35, [0.8, 1.1, 2.6, -8, 40, -150, 80, 7], anakAt),
  rel(wf(1, 8) - 1, [1.2, 1.8, 4.0, -10, 34, -160, 82, 4], anakAt),
  /* 1c "armada terbesar yang pernah" — di antara armada, kapal induk memotong bingkai atas */
  rel(wf(1, 8), [130, -170, 420, 0, -10, -80, 56, -6], (f) => indukAt(f, 1)),
  rel(wf(1, 11) - 1, [110, -150, 360, 0, -5, -80, 56, -3], (f) => indukAt(f, 1)),
  /* 1d "melintasi khatulistiwa." — sangat lebar dari atas garis pantai */
  [wf(1, 11), 150, 720, -1450, 0, 300, 700, 50, 0],
  [akhir(1) - 1, 130, 700, -1300, 0, 290, 700, 48, -3],
  /* 2 komando: dari balik bahu Raka ke hologram Hale + peta → close-up peta memerah */
  [akhir(1), 1.3, 1.85, 4.6, 0, 1.75, -2.6, 42, 0],
  [wf(2, 3) - 1, 0.9, 1.8, 3.7, 0, 1.75, -2.6, 40, 0],
  [wf(2, 3), 2.6, 3.6, -0.4, 3.3, 4.0, LAYAR_Z, 48, 0],
  [akhir(2) - 1, 3.0, 3.8, -1.4, 3.6, 4.1, LAYAR_Z, 44, 0],
  /* 3 "Indonesia menolak." — close-up Raka dari depan, ia menekan tombol putus */
  [akhir(2), 0.5, 1.25, -0.15, 0, 1.1, RAKA_AT[2], 34, 0],
  [akhir(3) - 1, 0.4, 1.22, 0.05, 0, 1.1, RAKA_AT[2], 32, 0],
  /* 4 armada mendekat (dari punggung gunung) → muka tebing terbelah di balik air terjun */
  [akhir(3), 60, 210, G + 60, 0, 120, -1400, 46, 0],
  [wf(4, 4) - 1, 40, 205, G + 30, 0, 120, -1400, 44, 0],
  [wf(4, 4), 70, 22, G - 230, 0, 50, G, 46, 0],
  [akhir(4) - 1, 50, 18, G - 190, 0, 44, G, 44, 3],
  /* 5 hanggar: sudut rendah roda di lantai basah, nyala mesin biru (hening sesaat sebelum meluncur) */
  [akhir(4), 7.5, 0.5, G + 46, 0, 2.0, G + 58, 38, 0],
  [wf(5, 2), 6.6, 0.55, G + 50, 0, 2.2, G + 60, 36, 0],
  [MELUNCUR - 1, 6.2, 0.6, G + 51, 0, 2.2, G + 60, 36, 0],
  /* 6 melesat menembus air terjun (kamera di kolam) → kejar di atas sawah → naik menembus awan */
  [MELUNCUR, 30, 6, G - 70, 0, 14, G - 6, 50, 0],
  [MELUNCUR + 26, 26, 8, G - 90, 0, 8, G - 70, 52, 4],
  [MELUNCUR + 27, 8, 10, G - 70, 0, 5, G - 240, 54, -6],
  [MELUNCUR + 58, 10, 30, G - 230, 0, 30, G - 420, 56, -8],
  [MELUNCUR + 80, 6, 120, G - 360, 0, 200, G - 520, 58, -4],
  [akhir(6) - 1, 4, 300, G - 470, 0, 440, G - 620, 60, 0],
  /* 7 badai: kamera di antara pesawat, formasi Aegis datang berhadapan */
  rel(ls(7), [-14, 6, 34, 0, 6, -400, 52, -10]),
  rel(di(7, 0.5), [-12, 4, 30, 0, 10, -300, 50, -12]),
  rel(akhir(7) - 1, [-9, 3, 26, 0, 12, -200, 50, -8]),
  /* 8 petir, drone jatuh → kamera di depan Arga menoleh ke belakang: enam pengejar */
  rel(ls(8), [40, 20, -80, 0, 20, -200, 48, 6]),
  rel(wf(8, 4), [30, 14, -60, 0, 0, 40, 46, 8]),
  rel(wf(8, 5), [6, 4, -24, 0, 2, 40, 46, 0]),
  rel(akhir(8) - 1, [5, 4, -20, 0, 1, 50, 44, 0]),
  /* 9 kokpit Arga "Bukan mengejar…" → lebar: Arga masuk awan & muncul di belakang lawan */
  relArga(ls(9), [-0.9, 0.95, -5.6, 0, 0.75, -2.55, 34, 0]),
  relArga(wf(9, 2) - 8, [-0.8, 0.92, -5.2, 0, 0.75, -2.55, 32, 0]),
  rel(wf(9, 2) - 7, [-110, 40, 60, 0, 30, 60, 48, 0]),
  rel(akhir(9) - 1, [-120, 30, 120, 0, 20, 110, 46, 0]),
  /* 10 potong-cocok ke kapal perang di tengah ombak */
  [akhir(9), KAPAL_C[0] - 20, 14, KAPAL_C[2] + 150, KAPAL_C[0] - 10, 10, KAPAL_C[2] - 200, 48, 0],
  [di(10, 0.5), KAPAL_C[0] - 30, 10, KAPAL_C[2] + 122, KAPAL_C[0] - 12, 12, KAPAL_C[2] - 220, 46, -4],
  [akhir(10) - 1, KAPAL_C[0] - 38, 16, KAPAL_C[2] + 98, KAPAL_C[0] - 20, 12, KAPAL_C[2] - 260, 46, -6],
  /* 11 "Jakarta padam." — siluet Monas di hujan, gedung padam berantai */
  [akhir(10), JKT[0] + 60, 18, JKT[2] + 240, JKT[0], 55, JKT[2], 44, 0],
  [akhir(11) - 1, JKT[0] + 52, 20, JKT[2] + 220, JKT[0], 58, JKT[2], 42, 0],
  /* 12 pasukan bertahan di balik karung pasir, gedung terbakar, drone & helikopter */
  [akhir(11), JKT[0] + 165.5, 1.7, JKT[2] + 133.5, JKT[0] + 140, 4, JKT[2] + 60, 40, 0],
  [akhir(12) - 1, JKT[0] + 163.6, 1.9, JKT[2] + 132.2, JKT[0] + 140, 10, JKT[2] + 40, 42, 0],
  /* 13 Aegis Titan muncul → tarik mundur: Garuda-X mungil di bawahnya */
  rel(ls(13), [-10, 4, 26, 0, 40, -300, 52, 0]),
  rel(wf(13, 4) - 1, [-10, 2, 28, 0, 120, -300, 56, 0]),
  rel(wf(13, 4), [260, 120, 420, 0, 190, -280, 50, 0]),
  rel(akhir(13) - 1, [420, 170, 640, 0, 200, -320, 48, 0]),
  /* 14 komando: layar mati satu per satu, alarm merah */
  [akhir(13), -5.2, 2.8, 4.6, 0.4, 1.8, -3.2, 46, 0],
  [akhir(14) - 1, -4.6, 2.6, 3.8, 0.4, 1.7, -3.4, 44, 0],
  /* 15 "Arga, kembali!" — Raka berteriak ke mikrofon */
  [akhir(14), -0.5, 1.25, -0.1, 0, 1.1, RAKA_AT[2], 32, 0],
  [akhir(15) - 1, -0.4, 1.22, 0.1, 0, 1.1, RAKA_AT[2], 30, 0],
  /* 16 kokpit Arga, HUD merah KEMBALI */
  relArga(akhir(15), [0.9, 0.95, -5.5, 0, 0.75, -2.55, 34, 0]),
  relArga(akhir(16) - 1, [0.8, 0.92, -5.1, 0, 0.75, -2.55, 32, 0]),
  /* 17 mata Arga → ia memutar balik, rumah di cakrawala, pilot yang hilang bergabung */
  relArga(akhir(16), [0.3, 0.85, -4.1, 0, 0.78, -2.55, 26, 0]),
  relArga(wf(17, 7) - 1, [0.26, 0.84, -4.0, 0, 0.78, -2.55, 24, 0]),
  relArga(wf(17, 7), [-40, 14, 60, 0, 0, 0, 46, 0]),
  relArga(wf(17, 13), [-70, 30, -60, 0, -6, 40, 48, 0]),
  relArga(akhir(17) - 1, [-60, 24, -90, 0, -4, 60, 48, 0]),
  /* 18 dua armada berhadapan di atas Laut Banda → laut menyala */
  rel(ls(18), [420, 60, -300, 0, -10, -420, 46, 0], A2),
  rel(MENYALA - 1, [380, 70, -340, 0, -40, -440, 46, 0], A2),
  rel(MENYALA, [260, 260, -200, 0, -420, -460, 52, 0], A2),
  rel(akhir(18) - 1, [240, 300, -160, 0, -440, -460, 54, 0], A2),
  /* 19 mesin mati, pesawat melayang jatuh → dua kokpit saling pandang */
  rel(ls(19), [120, 30, 80, 0, -20, -60, 46, 0], A2),
  rel(DUA_KOKPIT - 1, [110, 10, 70, 0, -50, -60, 46, 0], A2),
  rel(DUA_KOKPIT, [-3.2, 1.25, -1.8, 15, 1.2, -8, 34, 0], (f) => garudaAkhirAt(f, 4)),
  rel(wf(19, 5) - 1, [-3.0, 1.22, -2.0, 15, 1.2, -8, 32, 0], (f) => garudaAkhirAt(f, 4)),
  rel(wf(19, 5), [4.4, 1.12, -4.0, 0, 0.8, -2.55, 28, 0], (f) => garudaAkhirAt(f, 4)),
  rel(akhir(19) - 1, [4.1, 1.1, -3.9, 0, 0.8, -2.55, 26, 0], (f) => garudaAkhirAt(f, 4)),
  /* 20 kamera menukik ke laut yang menyala → dasar laut: kuil, mata raksasa terbuka */
  [akhir(19), 120, 380, -3700, KRAK[0], 0, KRAK[2], 50, 0],
  [DASAR_MULAI - 1, 20, 8, -3920, KRAK[0], -40, KRAK[2] - 20, 60, 0],
  [DASAR_MULAI, 0, 46, 120, 0, 24, 0, 50, 0],
  [MATA_BUKA, 0, 26, 72, 0, 22, 0, 42, 0],
  [TOTAL, 0, 23, 58, 0, 22, 0, 38, 0],
].map((k) => [T(k[0]), ...k.slice(1)]);

/* Kunci relatif diinterpolasi di ruang jangkarnya (offset), lalu jangkar ditambahkan
   kembali. Interpolasi posisi absolut objek yang melaju 2 m/frame membuat PCHIP
   melenceng puluhan meter di dekat potongan (turunan ≈ 2× laju). */
const nol: Basis = () => [0, 0, 0];
const basisKe = (i: number): Basis => BASIS.get(KUNCI[i][0]) ?? nol;
const OFS: KunciKamera[] = KUNCI.map((k, i) => {
  const a = basisKe(i)(k[0]);
  return [k[0], k[1] - a[0], k[2] - a[1], k[3] - a[2], k[4] - a[0], k[5] - a[1], k[6] - a[2], k[7], k[8]];
});
export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(OFS, f);
  let i = 0;
  while (i < KUNCI.length - 2 && KUNCI[i + 1][0] <= f) i++;
  const f0 = KUNCI[i][0], f1 = KUNCI[i + 1][0];
  const t = Math.min(1, Math.max(0, (f - f0) / Math.max(1, f1 - f0)));
  const b0 = basisKe(i)(f), b1 = basisKe(i + 1)(f);
  const b: V3 = [b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t, b0[2] + (b1[2] - b0[2]) * t];
  return { pos: [px + b[0], py + b[1], pz + b[2]], look: [lx + b[0], ly + b[1], lz + b[2]], fov, roll };
};
/** guncangan hanya saat benturan: ledakan, petir, peluncuran, Titan, mesin mati */
export const guncangAt = (f: number): V3 => {
  let a = 0;
  const hit = (t: number, amp: number, d = 18) => { if (f >= t && f < t + d) a = Math.max(a, amp * Math.exp(-(f - t) / (d / 3))); };
  hit(TUTUP_TRANSMISI + 12, 0.025);
  hit(PINTU_BUKA, 0.4, 40);
  hit(MELUNCUR + 18, 0.5, 20);
  hit(wf(7, 6), 0.35);
  hit(PETIR_1, 0.45);
  hit(wf(8, 3), 0.3);
  hit(PADAM, 0.5);
  hit(LAYAR_MATI, 0.02);
  hit(TITAN_MUNCUL + 10, 0.4, 40);
  hit(MENYALA, 1.2, 40);
  return [a * Math.sin(f * 2.9), a * 0.7 * Math.sin(f * 3.7 + 1), 0];
};

/* ---------------------------------------------------------------- halangan untuk QA kamera */
export const halangan = (f: number): Halangan[] => {
  const d = duniaAt(f);
  const out: Halangan[] = [];
  if (d === "komando") {
    out.push(halanganTokoh("Raka", RAKA_AT, 1.75, { closeUp: true }));
    KRU_AT.forEach((k, i) => out.push(halanganTokoh(`kru ${i}`, k, 1.3)));
    out.push(halanganTokoh("Nara", NARA_AT, 1.65));
    out.push({ nama: "dinding layar", bentuk: "kotak", min: [-12, 0, LAYAR_Z - 2], max: [12, 7, LAYAR_Z - 0.2] });
    out.push({ nama: "meja proyektor", bentuk: "kotak", min: [-1.1, 0, HALE_AT[2] - 1.1], max: [1.1, 0.55, HALE_AT[2] + 1.1] });
  } else if (d === "luar") {
    if (f < ls(2)) out.push(halanganTokoh("anak", anakAt(f), 1.1, { closeUp: true }));
    const { lebar, tinggi, dalam } = TEROWONG;
    out.push({ nama: "blok tebing kiri", bentuk: "kotak", min: [-TEBING.lebar / 2, 0, G], max: [-lebar / 2, TEBING.tinggi, G + TEBING.dalam] });
    out.push({ nama: "blok tebing kanan", bentuk: "kotak", min: [lebar / 2, 0, G], max: [TEBING.lebar / 2, TEBING.tinggi, G + TEBING.dalam] });
    out.push({ nama: "atap terowong", bentuk: "kotak", min: [-lebar / 2, tinggi, G], max: [lebar / 2, TEBING.tinggi, G + dalam] });
  } else {
    out.push({ nama: "kuil", bentuk: "kotak", min: [-34, 0, -34], max: [34, 40, 18] });
  }
  return out;
};
