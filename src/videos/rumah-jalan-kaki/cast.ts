/* ================================================================== */
/* PEMERAN "RUMAH JALAN KAKI" — gaya Hacker Gagal (drawRetro), kepala  */
/* putih khas (aturan §6c). Semua tokoh fiktif (dramatisasi tradisi).   */
/* Rambut detail (rambutDetail) + lengan lentur (lentur) dipakai sesuai */
/* permintaan pengguna untuk video ini.                                 */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import { wargaAcak, type Warga } from "../../characters/warga";

const DETAIL = { rambutDetail: true, lentur: 0.55 } as Partial<RetroParams>;

/** Pak Tetua: lansia berpeci hitam, baju koko krem, sarung kotak Bugis — pemberi aba-aba */
export const TETUA: RetroParams = {
  build: "kurus", umur: "lansia", shirt: "#e9dfc6", pants: "#7a2a2a", pantsFrac: 0.42, motif: "kotak", motifWarna: "#c8a040",
  hair: "flat", hairColor: "#d8d4cc", hat: "peci", hatColor: "#18161a", mustache: true, collar: true, buttons: true, expr: "senang", ...DETAIL,
} as unknown as RetroParams;

/** Ibu pemilik rumah: hijab ungu, baju bodo/daster cokelat-emas */
export const IBU: RetroParams = {
  build: "sedang", shirt: "#b8503a", motif: "bunga", motifWarna: "#f2c060", pants: "#3a2a3a", pantsFrac: 0.4,
  hat: "hijab", hatColor: "#6a3a8a", expr: "senang", ...DETAIL,
} as unknown as RetroParams;

/** 16 pemikul: laki-laki dewasa beragam (kaos, sebagian peci/caping, handuk di bahu) */
export const PEMIKUL_W: Warga[] = Array.from({ length: 16 }, (_, i) => {
  const w = wargaAcak(300 + i * 7, { umur: "dewasa", jk: "l" });
  const aks = (w.aksesori ?? []).filter((a) => !/masker|kacamata/i.test(typeof a === "string" ? a : a.jenis));
  return { ...w, aksesori: aks, glasses: undefined, ...DETAIL } as Warga;
});
/** anak-anak bersorak */
export const ANAK_W: Warga[] = [wargaAcak(411, { umur: "anak", jk: "l" }), wargaAcak(422, { umur: "anak", jk: "p" }), wargaAcak(433, { umur: "anak", jk: "l" })].map((w) => ({ ...w, ...DETAIL }) as Warga);
/** penonton di pinggir jalan */
export const PENONTON_W: Warga[] = Array.from({ length: 10 }, (_, i) => ({ ...wargaAcak(500 + i * 11, { pAnak: 0.15 }), ...DETAIL }) as Warga);
/** warga yang menurunkan TV & mengikat tali (montase) */
export const BANTU_W: Warga[] = [wargaAcak(611, { umur: "dewasa", jk: "l" }), wargaAcak(622, { umur: "dewasa", jk: "l" }), wargaAcak(633, { umur: "dewasa", jk: "l" })].map((w) => ({ ...w, ...DETAIL }) as Warga);
/** yang makan bersama (11 orang, campur) */
export const MAKAN_W: Warga[] = Array.from({ length: 11 }, (_, i) => ({ ...wargaAcak(700 + i * 13, { pAnak: 0.1, pLansia: 0.2 }), ...DETAIL }) as Warga);
