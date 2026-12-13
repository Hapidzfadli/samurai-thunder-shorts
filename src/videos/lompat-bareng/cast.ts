/* ================================================================== */
/* PEMERAN "GIMANA KALO SEMUA ORANG INDONESIA LOMPAT BARENG?"          */
/* Gaya Hacker Gagal (drawRetro), rules/character-action.md §0.        */
/* Semua tokoh fiktif.                                                  */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import type { Hewan } from "../uji-acuan/hewan2d";

/** Bayu — "kamu" di naskah: kaus kuning cerah, celana pendek biru dongker, rambut belah samping */
export const BAYU: RetroParams = {
  build: "sedang", shirt: "#f2c230", pants: "#26365a", pantsFrac: 0.3,
  hair: "side", hairColor: "#1a1412", pocket: false, collar: false, expr: "senang",
};
/** Pak RT — kemeja batik cokelat, kumis, rambut klimis */
export const PAKRT: RetroParams = {
  build: "gendut", shirt: "#8a4a26", lapel: "#e8c890", pants: "#2a2a30", pantsFrac: 0.34,
  hair: "flat", hairColor: "#141210", mustache: true, buttons: true, expr: "datar",
};
/** Petugas BMKG — rompi oranye, topi biru, papan nama */
export const BMKG: RetroParams = {
  build: "kurus", shirt: "#e8762a", lapel: "#f4f0e8", pants: "#2c3a5a", pantsFrac: 0.33,
  hair: "bob", hairColor: "#20160f", hat: "cap", hatColor: "#1f4a8a", nametag: true, glasses: "round", expr: "datar",
};
/** warga & penumpang figuran (variasi warna kaus / topi) */
export const WARGA: RetroParams[] = [
  { build: "kurus", shirt: "#c9577f", pants: "#3a3a52", pantsFrac: 0.3, hair: "bob", hairColor: "#2a1c14", expr: "senang" },
  { build: "sedang", shirt: "#4aa07a", pants: "#3a3a52", pantsFrac: 0.3, hair: "flat", hairColor: "#1c1a1a", hat: "cap", hatColor: "#2f6db5", expr: "senang" },
  { build: "gendut", shirt: "#e05a3a", pants: "#5a4a32", pantsFrac: 0.3, hair: "flat", hairColor: "#1c1a1a", mustache: true, expr: "nyengir" },
  { build: "kurus", shirt: "#5a7ad8", pants: "#2a2a30", pantsFrac: 0.32, hair: "side", hairColor: "#20160f", expr: "senang" },
  { build: "sedang", shirt: "#f4f0e8", pants: "#7a4a62", pantsFrac: 0.25, hair: "bun", hairColor: "#2a1c14", apron: "#e8b23a", expr: "senang" },
  { build: "sedang", shirt: "#8a5ac8", pants: "#3a5a8c", pantsFrac: 0.3, hair: "bald", hairColor: "#20160f", glasses: "round", expr: "nyengir" },
  { build: "kurus", shirt: "#2f8a8a", pants: "#2a2a30", pantsFrac: 0.3, hair: "cap", hairColor: "#1a1412", hat: "caping", hatColor: "#d8b66a", expr: "senang" },
  { build: "gendut", shirt: "#d8a23a", pants: "#3a3a52", pantsFrac: 0.28, hair: "bun", hairColor: "#3a2a1c", expr: "nyengir" },
];
/** ayam tetangga yang tidak pernah ikut lompat (running gag) */
export const AYAM: Hewan = { jenis: "ayam", warna: "#c8682a" };
