/* ================================================================== */
/* PEMERAN "JEMBATAN INI MENARI SAMPAI RUNTUH" (Tacoma Narrows 1940)   */
/* Gaya Retro (drawRetro, res=2), bentuk tubuh & kostum 1940 beragam   */
/* Semua tokoh FIKTIF. Warna palet: hijau-abu "Narrows Green" + hangat */
/* ================================================================== */
import { RetroParams } from "../../characters/drawRetro";

/** Pak Darmo — insinyur kepala, pir, fedora krem, jas wol cokelat + rompi + dasi bergaris, kacamata bundar, pena di saku */
export const DARMO: RetroParams = {
  build: "pir",
  shirt: "#7a5638",      // jas wol cokelat
  lapel: "#d8c8a4",      // rompi krem di balik jas
  tie: "#8a2a24",
  tieStripe: "#e8d8a8",
  pants: "#4a3a2e",
  pantsFrac: 0.2,
  hat: "fedora",         // fedora krem (kubah cubitan + pita + pinggiran lebar)
  hatColor: "#d9c79a",
  hair: "flat",
  hairColor: "#3a2a20",
  glasses: "round",
  collar: true,
  buttons: true,
  pocket: true,
  pen: "#2e5cb8",
  belt: "#2a1e16",
  expr: "licik",
};

/** Dewi — peneliti muda terowongan angin, kurus, bob gelap, blazer abu + rok panjang, kacamata, papan klip */
export const DEWI: RetroParams = {
  build: "kurus",
  shirt: "#7c8794",      // blazer abu kebiruan
  lapel: "#f2ead8",      // blus krem
  pants: "#46404a",      // rok panjang gelap
  pantsFrac: 0.3,
  hair: "bob",
  hairColor: "#2a1c1e",
  glasses: "round",
  collar: true,
  buttons: true,
  pocket: true,
  pen: "#c43a2c",
  expr: "datar",
};

/** Bowo — pekerja jembatan, kekar, overall denim, cap pekerja kuning pucat, sabuk perkakas */
export const BOWO: RetroParams = {
  build: "kekar",
  shirt: "#3f6a96",      // overall denim biru
  lapel: "#e8dcc0",      // kaus dalam krem
  pants: "#355880",
  pantsFrac: 0.2,
  hat: "cap",
  hatColor: "#e2c44e",
  hair: "cap",
  hairColor: "#4a3020",
  belt: "#6a4a2a",
  buttons: true,
  expr: "senang",
};

/** Wartawan — gendut, fedora abu, mantel panjang, kamera pers dibawa (prop 3D) */
export const WARTAWAN: RetroParams = {
  build: "gendut",
  shirt: "#6c6a62",      // mantel abu-hijau
  lapel: "#efe6d0",
  tie: "#2a3c58",
  pants: "#3a3630",
  pantsFrac: 0.16,
  hat: "fedora",
  hatColor: "#8b8676",
  hair: "bald",
  hairColor: "#3a2a22",
  collar: true,
  buttons: true,
  nametag: true,        // kartu pers di mantel
  pocket: true,
  pen: "#2a2a2a",
  expr: "senang",
};

/** Pengemudi — sedang, topi cap (cap) hijau tua, jas tweed, wajah mual */
export const PENGEMUDI: RetroParams = {
  build: "sedang",
  shirt: "#5a6a4a",
  lapel: "#ece0c4",
  tie: "#5a3a2a",
  pants: "#4a4034",
  pantsFrac: 0.18,
  hat: "cap",
  hatColor: "#5c5a46",
  hair: "side",
  hairColor: "#5a3a22",
  collar: true,
  buttons: true,
  expr: "meringis",
};

/** Petugas tol — sedang, seragam biru tua + topi pet, lencana */
export const PETUGAS_TOL: RetroParams = {
  build: "sedang",
  shirt: "#2e4a70",
  lapel: "#dce6f2",
  tie: "#152034",
  pants: "#1e2c44",
  pantsFrac: 0.16,
  hat: "police",
  hatColor: "#243a5a",
  hair: "flat",
  hairColor: "#3a2a20",
  collar: true,
  buttons: true,
  badge: "#e8be40",
  nametag: true,
  belt: "#1c1612",
  expr: "kaget",
};

/** Anak — sedang, kecil (height kartu 0,75), kaos belang merah + celana pendek, rambut cap */
export const ANAK_AYUNAN: RetroParams = {
  build: "kurus",
  shirt: "#d4503c",
  lapel: "#f8e8c8",
  pants: "#3a4e78",
  pantsFrac: 0.4,
  hair: "cap",
  hairColor: "#6a4020",
  expr: "senang",
};
