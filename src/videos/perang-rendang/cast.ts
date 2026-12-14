/* ================================================================== */
/* PEMERAN "GIMANA KALO INDONESIA PERANG LAWAN MALAYSIA?" (Perang Rendang) */
/* Gaya Hacker Gagal (drawRetro), kepala putih khas (aturan §6c).      */
/* Semua tokoh fiktif; dua pihak digambar setara (tanpa pemenang).     */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import { pakaiKostum } from "../../characters/kostum";
import { wargaAcak, type Warga } from "../../characters/warga";

/** loreng pihak Indonesia (hijau) & pihak Malaysia (hijau-cokelat zaitun) — fiksi, hanya pembeda warna */
const ID_LORENG: Partial<RetroParams> = { shirt: "#5e6e3e", pants: "#4c5634", hatColor: "#55663a" };
const MY_LORENG: Partial<RetroParams> = { shirt: "#7a7048", pants: "#5a5236", hatColor: "#6e6642", motifWarna: "#3a2e1e" };

/** Raka — "kamu" di naskah: prajurit muda Indonesia, helm loreng, badge merah-putih */
export const RAKA: RetroParams = pakaiKostum({
  build: "sedang", hair: "side", hairColor: "#1a1412", expr: "senang", pantsFrac: 0.34,
} as RetroParams, "tentara", ["jamTangan"]);
Object.assign(RAKA, ID_LORENG, { teksKaos: undefined, badge: "#d8342a" });

/** Komandan pihak Indonesia: baret hijau, kumis, badan kekar */
export const KOMANDAN: RetroParams = pakaiKostum({
  build: "kekar", hair: "flat", hairColor: "#141210", mustache: true, expr: "marah",
} as RetroParams, "komandan");
Object.assign(KOMANDAN, ID_LORENG, { hatColor: "#2f5a2a", hatBadge: "#f2c230" });

/** Amin — prajurit Malaysia: loreng zaitun, helm, ramah */
export const AMIN: RetroParams = pakaiKostum({
  build: "kurus", hair: "cap", hairColor: "#1a1412", expr: "senang",
} as RetroParams, "tentara");
Object.assign(AMIN, MY_LORENG, { badge: "#2a3a8a" });

/** sepupu "kamu": tukang bangunan yang membangun benteng seberang */
export const SEPUPU: RetroParams = pakaiKostum({
  build: "gendut", hair: "cap", hairColor: "#1a1412", mustache: false, expr: "tertawa", teksKaos: "MUDIK\nLEBARAN", teksKaosWarna: "#2a1c10",
} as RetroParams, "tukang");

/** dua jenderal: baret, kumis, bintang (setara) */
export const JENDERAL_A: RetroParams = pakaiKostum({ build: "gendut", hair: "flat", hairColor: "#9a968e", mustache: true, expr: "marah", umur: "dewasa" } as RetroParams, "komandan", ["kacamataBaca"]);
Object.assign(JENDERAL_A, ID_LORENG, { hatColor: "#2f5a2a", motif: "polos", shirt: "#4e5e36", hatBadge: "#f2c230" });
export const JENDERAL_B: RetroParams = pakaiKostum({ build: "kekar", hair: "bald", hairColor: "#2a2420", mustache: true, expr: "marah" } as RetroParams, "komandan");
Object.assign(JENDERAL_B, MY_LORENG, { hatColor: "#3a2a5a", motif: "polos", shirt: "#6a6040", hatBadge: "#f2c230" });

/** pasukan figuran tiap pihak (seed tetap, dewasa, sebagian berhijab) */
const pasukan = (n: number, seed0: number, lor: Partial<RetroParams>): Warga[] =>
  Array.from({ length: n }, (_, i) => {
    const w = wargaAcak(seed0 + i, { umur: "dewasa" });
    const k = pakaiKostum(w, "tentara");
    return { ...k, ...lor, ...(w.hat === "hijab" ? { hat: "hijab" as const, hatColor: "#4a5232" } : {}), expr: "datar" } as Warga;
  });
export const PASUKAN_ID: Warga[] = pasukan(6, 210, ID_LORENG);
export const PASUKAN_MY: Warga[] = pasukan(6, 520, MY_LORENG);

/** dua tetangga rebutan pagar (hook) */
export const TETANGGA: Warga[] = [wargaAcak(31, { umur: "dewasa", jk: "l" }), wargaAcak(44, { umur: "dewasa", jk: "p" })];
