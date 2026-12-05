/* ================================================================== */
/* PEMERAN "DIA TERSAMBAR PETIR 7 KALI" (Roy Sullivan, kisah nyata)    */
/* Gaya Retro (drawRetro, res=2). Atasan = tokoh pendukung (wajah      */
/* fiktif, kejadian nyata: kepala jagawana menjauh saat petir).        */
/* ================================================================== */
import { RetroParams } from "../../characters/drawRetro";

/** Roy Sullivan — kekar, wajah lebar, topi ranger cokelat muda, seragam abu-hijau, lencana */
export const ROY: RetroParams = {
  build: "kekar",
  shirt: "#8f9a78",
  lapel: "#d8d0b0",
  pants: "#3f5236",
  pantsFrac: 0.3,
  hat: "ranger",
  hatColor: "#c9a86a",
  hair: "flat",
  hairColor: "#4a3426",
  badge: "#e8c050",
  pocket: true,
  collar: true,
  belt: "#4a3020",
  expr: "datar",
};

/** Kepala jagawana (atasan) — kurus, kumis, topi ranger lebih gelap, seragam sama */
export const ATASAN: RetroParams = {
  build: "kurus",
  shirt: "#8f9a78",
  lapel: "#d8d0b0",
  pants: "#3f5236",
  pantsFrac: 0.28,
  hat: "ranger",
  hatColor: "#9a7a48",
  hair: "side",
  hairColor: "#c8c0b0",
  mustache: true,
  badge: "#e8c050",
  collar: true,
  belt: "#2a1e16",
  expr: "takut",
};
