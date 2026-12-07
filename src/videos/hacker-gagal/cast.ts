/* ================================================================== */
/* PEMERAN "HACKER INI GAGAL 47 KALI" (fiksi komedi, semua tokoh rekaan) */
/* Gaya Retro (drawRetro, res=2). Standar gerakan hidup: faceAt+bodyAt.   */
/* ================================================================== */
import { RetroParams } from "../../characters/drawRetro";

/** Dimas — hacker amatir: hoodie gelap bertudung, kacamata bundar, SARUNG TINJU merah (hook) */
export const DIMAS: RetroParams = {
  build: "sedang",
  shirt: "#262836",
  lapel: "#3c3f52",
  pants: "#2c3144",
  pantsFrac: 0.24,
  hat: "hood",
  hatColor: "#2d3042",
  hair: "flat",
  hairColor: "#241810",
  glasses: "round",
  gloves: "#d4262c",
  pocket: true,
  expr: "datar",
};
/** Dimas tanpa sarung tinju (setelah hook) */
export const DIMAS_POLOS: RetroParams = { ...DIMAS, gloves: undefined };

/** Bu Tini — tetangga: gendut, sanggul abu, kebaya merah muda, celemek krem; santai & tahu segalanya */
export const BU_TINI: RetroParams = {
  build: "gendut",
  shirt: "#cf6580",
  lapel: "#f6e8c8",
  pants: "#5c3a4c",
  pantsFrac: 0.2,
  hair: "bun",
  hairColor: "#a4a4ac",
  glasses: "round",
  apron: "#f2e8c6",
  buttons: true,
  expr: "senang",
};

/** Tukang bakso (latar) — kekar, topi merah, kaos putih, celemek */
export const TUKANG_BAKSO: RetroParams = {
  build: "kekar",
  shirt: "#f2eee4",
  lapel: "#dcd6c4",
  pants: "#3a4a6c",
  pantsFrac: 0.3,
  hat: "cap",
  hatColor: "#c8453a",
  hair: "flat",
  hairColor: "#2a1c14",
  apron: "#e6e0d0",
  mustache: true,
  expr: "senang",
};
