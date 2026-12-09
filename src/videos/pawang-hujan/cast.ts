/* ================================================================== */
/* PEMERAN "PAWANG HUJAN MOTOR" — gaya Hacker Gagal (drawRetro)        */
/* Standar tokoh default (rules/character-action.md §0). Semua tokoh   */
/* karikatur fiktif.                                                   */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";

/** "Kamu" — tokoh utama, kaus biru, topi pet, selalu serba salah */
export const KAMU: RetroParams = {
  build: "sedang", shirt: "#3b82c4", pants: "#394a62", pantsFrac: 0.3,
  hair: "cap", hairColor: "#2a1c14", hat: "cap", hatColor: "#d6492f", collar: false, pocket: true, expr: "datar",
};
/** Ibu tetangga — daster merah muda, sanggul */
export const IBU: RetroParams = {
  build: "gendut", shirt: "#c9577f", pants: "#7a4a62", pantsFrac: 0.2,
  hair: "bun", hairColor: "#2a1c14", apron: "#f3e3b4", expr: "senang",
};
/** Bapak petani — caping, kumis, kaus kuning kusam */
export const PETANI: RetroParams = {
  build: "kurus", shirt: "#a89a45", pants: "#5a4a32", pantsFrac: 0.35,
  hair: "flat", hairColor: "#3a2a1c", hat: "caping", hatColor: "#d8b66a", mustache: true, expr: "datar",
};
/** Petugas BMKG — seragam biru, kacamata bundar, lencana */
export const BMKG: RetroParams = {
  build: "sedang", shirt: "#2f6db5", lapel: "#e8eef7", pants: "#27324a", pantsFrac: 0.26,
  hair: "side", hairColor: "#1c1a1a", glasses: "round", tie: "#e9b422", collar: true, badge: "#f2c24a", nametag: true, buttons: true, pocket: true, pen: "#d6492f", expr: "datar",
};
/** Pawang hujan — serba hitam, ikat pinggang merah, sanggul, kumis tipis */
export const PAWANG: RetroParams = {
  build: "kurus", shirt: "#1c1b22", lapel: "#d9b44a", pants: "#1c1b22", pantsFrac: 0.3,
  hair: "bun", hairColor: "#4a4a50", mustache: true, belt: "#c0392b", collar: true, expr: "datar",
};
/** Pengantin pria — beskap emas */
export const MEMPELAI_PRIA: RetroParams = {
  build: "sedang", shirt: "#c9a227", lapel: "#f2e6c0", pants: "#4a2a2a", pantsFrac: 0.26,
  hair: "side", hairColor: "#1c1a1a", collar: true, buttons: true, expr: "sedih",
};
/** Pengantin wanita — kebaya krem, sanggul */
export const MEMPELAI_WANITA: RetroParams = {
  build: "kurus", shirt: "#efe3cf", lapel: "#c9577f", pants: "#8a2f4a", pantsFrac: 0.3,
  hair: "bun", hairColor: "#1c1a1a", expr: "sedih",
};
/** Warga figuran (variasi baju & bentuk) */
export const WARGA: RetroParams[] = [
  { build: "pir", shirt: "#4aa07a", pants: "#3a3a52", pantsFrac: 0.3, hair: "bob", hairColor: "#2a1c14", expr: "senang" },
  { build: "kekar", shirt: "#d98a3a", pants: "#2e3a52", pantsFrac: 0.3, hair: "flat", hairColor: "#1c1a1a", hat: "cap", hatColor: "#2f6db5", expr: "senang" },
  { build: "gendut", shirt: "#8a62b8", pants: "#3a4a3a", pantsFrac: 0.3, hair: "bun", hairColor: "#3a2a1c", expr: "senang" },
  { build: "kurus", shirt: "#6aaed6", pants: "#5a3a3a", pantsFrac: 0.3, hair: "side", hairColor: "#2a1c14", mustache: true, expr: "senang" },
  { build: "sedang", shirt: "#c0504a", pants: "#2f3a4a", pantsFrac: 0.3, hair: "bob", hairColor: "#1c1a1a", expr: "senang" },
];
