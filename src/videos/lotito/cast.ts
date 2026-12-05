/* ================================================================== */
/* PEMERAN "DIA MAKAN SATU PESAWAT" (Michel Lotito, kisah nyata)       */
/* Gaya Retro (drawRetro, res=2). Tokoh pendukung FIKTIF.              */
/* ================================================================== */
import { RetroParams } from "../../characters/drawRetro";

/** Michel Lotito — "Monsieur Mangetout": pir, baret biru tua, kumis tipis, kemeja merah, serbet krem di leher */
export const MICHEL: RetroParams = {
  build: "pir",
  shirt: "#c8453a",
  lapel: "#f4ead4",
  pants: "#3a3f58",
  pantsFrac: 0.24,
  hat: "cap",
  hatColor: "#2c3a63",
  hair: "flat",
  hairColor: "#2a1c14",
  mustache: true,
  apron: "#f4efe0",      // serbet makan
  belt: "#3a2a1c",
  buttons: true,
  expr: "senang",
};

/** Dokter perempuan (fiktif) — kurus, bob gelap, kacamata bundar, jas putih, papan nama */
export const DOKTER: RetroParams = {
  build: "kurus",
  shirt: "#f2f2ee",
  lapel: "#7fb39a",
  pants: "#46505e",
  pantsFrac: 0.26,
  hair: "bob",
  hairColor: "#1e1a22",
  glasses: "round",
  collar: true,
  buttons: true,
  pocket: true,
  pen: "#2e8a6a",
  nametag: true,
  expr: "datar",
};

/** Tukang potong (fiktif) — kekar, topi pelindung kelabu, celemek kulit */
export const TUKANG: RetroParams = {
  build: "kekar",
  shirt: "#6a7078",
  lapel: "#d6ceb4",
  pants: "#3a3a40",
  pantsFrac: 0.3,
  hat: "cap",
  hatColor: "#8a8f98",
  hair: "bald",
  apron: "#7a5a34",
  belt: "#2a1e16",
  expr: "datar",
};

/** Penonton A (fiktif) — gendut, topi fedora krem */
export const PENONTON_A: RetroParams = {
  build: "gendut",
  shirt: "#4a7a5e",
  lapel: "#e8dcb0",
  pants: "#5a4a3a",
  pantsFrac: 0.22,
  hat: "fedora",
  hatColor: "#c8b88a",
  hair: "side",
  hairColor: "#4a3224",
  collar: true,
  buttons: true,
  expr: "kaget",
};

/** Penonton B (fiktif) — sedang, rambut sanggul, gaun mustard */
export const PENONTON_B: RetroParams = {
  build: "sedang",
  shirt: "#d0a03a",
  lapel: "#f6ead0",
  pants: "#6a3a4a",
  pantsFrac: 0.22,
  hair: "bun",
  hairColor: "#2a1a1a",
  buttons: true,
  expr: "senang",
};
