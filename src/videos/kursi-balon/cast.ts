/* ================================================================== */
/* PEMERAN "TERBANG 4.900 M PAKAI KURSI TAMAN" (California 1982)      */
/* Gaya Retro (drawRetro, res=2) dengan bentuk tubuh & kostum beragam */
/* ================================================================== */
import { RetroParams } from "../../characters/drawRetro";

/** Larry Walters — sopir truk 33 th, jaket denim + rompi pelampung oranye cerah + kacamata bulat */
export const LARRY: RetroParams = {
  build: "kurus",
  shirt: "#e66e2c",     // rompi pelampung oranye khas penerbangan daruratnya
  lapel: "#2c5a8a",     // jaket denim biru di balik rompi
  pants: "#2e4666",
  pantsFrac: 0.2,
  hair: "side",
  hairColor: "#5a3a22",
  mustache: true,
  glasses: "round",
  collar: true,
  buttons: true,
  belt: "#2e1e14",
  expr: "nyengir",
};

/** Carol (rekan darat di halaman belakang) — blus kuning retro 80-an + rambut bob + topi bundar */
export const CAROL: RetroParams = {
  build: "pir",
  shirt: "#e8b43a",
  lapel: "#fff3d0",
  pants: "#4e6a7a",
  pantsFrac: 0.22,
  hair: "bob",
  hairColor: "#3a2218",
  hat: "bowler",
  hatColor: "#d85a4a",
  collar: true,
  buttons: true,
  belt: "#6a3a20",
  expr: "takut",
};

/** Pilot Pesawat Komersial — seragam putih kapten + dasi biru tua + topi kapten + lencana emas */
export const PILOT: RetroParams = {
  build: "kekar",
  shirt: "#eef2f8",
  lapel: "#d8e4f2",
  tie: "#1c2e4a",
  tieStripe: "#d8a83a",
  pants: "#1e2a3c",
  pantsFrac: 0.16,
  hat: "police",
  hatColor: "#1b2840",
  hair: "flat",
  hairColor: "#32261e",
  collar: true,
  buttons: true,
  badge: "#f0c848",
  expr: "kaget",
};

/** Kopilot Pesawat — seragam putih + kacamata bulat */
export const KOPILOT: RetroParams = {
  build: "sedang",
  shirt: "#e8eef6",
  lapel: "#d2deee",
  tie: "#223858",
  pants: "#1e2a3c",
  pantsFrac: 0.16,
  hat: "police",
  hatColor: "#22324c",
  hair: "side",
  hairColor: "#4a3624",
  glasses: "round",
  collar: true,
  badge: "#e8be40",
  expr: "kaget",
};

/** Polisi Long Beach — gendut, seragam polisi California biru tua, kumis, topi polisi, lencana */
export const POLISI: RetroParams = {
  build: "gendut",
  shirt: "#223654",
  lapel: "#e6eef8",
  tie: "#152034",
  pants: "#19263c",
  pantsFrac: 0.16,
  hat: "police",
  hatColor: "#1a2b46",
  hair: "bald",
  hairColor: "#2e241e",
  mustache: true,
  collar: true,
  buttons: true,
  badge: "#f2c848",
  nametag: true,
  belt: "#1c1612",
  expr: "kaget",
};

/** Wartawan TV 1982 — blazer merah karang, rambut bob, kartu pers, pena di saku */
export const WARTAWAN: RetroParams = {
  build: "pir",
  shirt: "#cf4a3e",
  lapel: "#fbeee0",
  pants: "#3a3240",
  pantsFrac: 0.2,
  hair: "bob",
  hairColor: "#241814",
  collar: true,
  buttons: true,
  nametag: true,
  pocket: true,
  pen: "#2e5cb8",
  expr: "senang",
};

/** Pengunjung Museum Smithsonian — sweter toska + kacamata bulat */
export const PENGUNJUNG: RetroParams = {
  build: "sedang",
  shirt: "#2f8a82",
  lapel: "#f4ead2",
  pants: "#4c4036",
  pantsFrac: 0.18,
  hair: "side",
  hairColor: "#784828",
  glasses: "round",
  collar: true,
  expr: "kaget",
};
