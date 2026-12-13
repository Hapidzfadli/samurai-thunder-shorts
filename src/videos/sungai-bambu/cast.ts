/* ================================================================== */
/* PEMERAN "BAMBU DI TEPI SUNGAI" — gaya Hacker Gagal (drawRetro).     */
/* Tokoh fiktif; standar tokoh rules/character-action.md §0.          */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
export { WARGA } from "../lele-sumur/cast";

/** Mbah Darmi (72) — penjaga aturan sungai: kebaya hijau lumut, jarik cokelat, sanggul uban, badan kurus */
export const MBAH: RetroParams = {
  build: "kurus", shirt: "#5f6e3c", lapel: "#e8dcc0", pants: "#6a4a2c", pantsFrac: 0.44,
  hair: "bun", hairColor: "#dcd8d0", apron: "#8a5a32", expr: "datar",
};
/** Dika (23) — konten kreator dari kota: kaus oranye, topi hitam, celana kargo, tas selempang (badge = lensa) */
export const DIKA: RetroParams = {
  build: "sedang", shirt: "#e8742a", pants: "#4a5240", pantsFrac: 0.33,
  hair: "side", hairColor: "#1a1412", hat: "cap", hatColor: "#1c1b22", belt: "#2a2a2a", badge: "#3a3a44", expr: "nyengir",
};
/** Laras — cucu Mbah Darmi, sebaya Dika: kerudung biru, baju krem, rok cokelat */
export const LARAS: RetroParams = {
  build: "kurus", shirt: "#efe2c6", pants: "#7a5a3c", pantsFrac: 0.4,
  hair: "bob", hairColor: "#2a1c14", hat: "hood", hatColor: "#3a6ea8", expr: "datar",
};
