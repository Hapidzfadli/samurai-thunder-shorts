/* ================================================================== */
/* PEMERAN "MOBIL JEMURAN" — gaya Hacker Gagal (drawRetro), kepala putih */
/* khas (aturan §6c). Semua tokoh fiktif.                               */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import { pakaiKostum } from "../../characters/kostum";
import { wargaAcak, type Warga } from "../../characters/warga";

/** "gue" — narator: cowok muda, kaos santai, sarung di teras */
export const GUE: RetroParams = {
  build: "sedang", shirt: "#2f6db5", pants: "#2a2e36", pantsFrac: 0.32, hair: "side", hairColor: "#1a1412", expr: "senang",
  teksKaos: "SANTAI\nAJA", teksKaosWarna: "#f4f0e4",
} as RetroParams;

/** tetangga pemilik mobil: kumis, gendut, kemeja kotak biasa */
export const TETANGGA: RetroParams = {
  build: "gendut", shirt: "#e8e2d4", motif: "kotak", motifWarna: "#8a6a4a", pants: "#3a3a40", pantsFrac: 0.3,
  hair: "flat", hairColor: "#141210", mustache: true, expr: "senang", collar: true, buttons: true,
} as unknown as RetroParams;
/** tetangga siap kondangan: batik cokelat-emas, celana bahan, peci hitam */
export const TETANGGA_BATIK: RetroParams = {
  ...TETANGGA, shirt: "#7a3e1e", motif: "batik", motifWarna: "#e8c070", pants: "#1e1e24", hat: "peci", hatColor: "#141418",
} as RetroParams;

/** Pak Darto: lansia, peci, sarung, penghobi burung */
export const DARTO: RetroParams = pakaiKostum({
  build: "kurus", hair: "flat", hairColor: "#c8c4bc", mustache: true, umur: "lansia", expr: "senang",
} as RetroParams, "santri");
Object.assign(DARTO, { shirt: "#e8e4d8" });

/** Bu Ratmi: hijab, daster bunga, juragan kerupuk */
export const RATMI: RetroParams = pakaiKostum({
  build: "gendut", hair: "bun", expr: "senang",
} as RetroParams, "ibuRumah");
Object.assign(RATMI, { hat: "hijab", hatColor: "#3a8a6a", shirt: "#e8a23a", motif: "bunga", motifWarna: "#c0392b" });

/** tiga anak main kelereng */
export const ANAK: Warga[] = [
  wargaAcak(61, { umur: "anak", jk: "l" }),
  wargaAcak(72, { umur: "anak", jk: "p" }),
  wargaAcak(83, { umur: "anak", jk: "l" }),
];

/** warga satu gang yang ikut menonton & tertawa (baris 16–21) */
export const WARGA: Warga[] = [
  wargaAcak(101, { umur: "dewasa", jk: "p" }),
  wargaAcak(112, { umur: "dewasa", jk: "l" }),
  wargaAcak(127, { umur: "lansia" }),
  wargaAcak(139, { umur: "dewasa", jk: "l", kostum: "ojol" }),
  wargaAcak(144, { umur: "dewasa", jk: "p" }),
];
/** pejalan latar */
export const LEWAT: Warga[] = [wargaAcak(151, { umur: "dewasa" }), wargaAcak(163, { umur: "dewasa", jk: "p" })];
