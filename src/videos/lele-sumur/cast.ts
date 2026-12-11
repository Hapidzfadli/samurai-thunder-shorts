/* ================================================================== */
/* PEMERAN "LELE PENJAGA SUMUR" — gaya Hacker Gagal (drawRetro)        */
/* Standar tokoh default (rules/character-action.md §0). Tokoh fiktif. */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";

/** Raka — anak kota yang baru pindah: kaus hitam bergambar, celana jins, rambut belah samping */
export const RAKA: RetroParams = {
  build: "sedang", shirt: "#26262e", pants: "#3a5a8c", pantsFrac: 0.32,
  hair: "side", hairColor: "#1a1412", pocket: false, collar: false, belt: "#8a6a3a", expr: "nyengir",
};
/** Mbah Sumi — penjaga adat sumur: kebaya cokelat, kain jarik (celemek batik), sanggul uban */
export const MBAH: RetroParams = {
  build: "kurus", shirt: "#8a5a3c", lapel: "#e8d8b8", pants: "#5a3a26", pantsFrac: 0.42,
  hair: "bun", hairColor: "#d8d4cc", apron: "#b8873e", expr: "datar",
};
/** Adik Raka — kaus kuning, rambut bob */
export const ADIK: RetroParams = {
  build: "kurus", shirt: "#e8b23a", pants: "#3a6a8a", pantsFrac: 0.35,
  hair: "bob", hairColor: "#2a1c14", expr: "senang",
};
/** Warga figuran */
export const WARGA: RetroParams[] = [
  { build: "kurus", shirt: "#a89a45", pants: "#5a4a32", pantsFrac: 0.35, hair: "flat", hairColor: "#3a2a1c", hat: "caping", hatColor: "#d8b66a", mustache: true, expr: "datar" },
  { build: "gendut", shirt: "#c9577f", pants: "#7a4a62", pantsFrac: 0.22, hair: "bun", hairColor: "#2a1c14", apron: "#f3e3b4", expr: "datar" },
  { build: "sedang", shirt: "#4aa07a", pants: "#3a3a52", pantsFrac: 0.3, hair: "flat", hairColor: "#1c1a1a", hat: "cap", hatColor: "#2f6db5", expr: "datar" },
];
