/* ================================================================== */
/* Pemeran video 60 fps "ROKET REL 1.017 KM/JAM" (Col. John Stapp 1954)*/
/* Seluruh tokoh dibedakan jelas lewat build tubuh, seragam & atribut.  */
/* ================================================================== */
import type { RetroParams } from "../../characters";

/** Kolonel Dr. John Paul Stapp — kekar, seragam pilot uji zaitun, topi peluncuran, kacamata uji, pengait sabuk */
export const STAPP: RetroParams = {
  build: "kekar",
  hair: "flat",
  hairColor: "#3e2723",
  hat: "cap",
  hatColor: "#334155",
  shirt: "#6b6e48",
  lapel: "#ede9d5",
  pants: "#3a3926",
  pantsFrac: 0.34,
  collar: true,
  tie: "#b91c1c",
  belt: "#f1f5f9",
  badge: "#facc15",
  nametag: true,
  glasses: "round",
  expr: "tegas" as unknown as RetroParams["expr"],
  light: 1,
};
STAPP.expr = "datar";

/** Insinyur Penolak (Rival) — kurus tinggi, jas insinyur abu-abu, fedora cokelat (terbang tertiup angin!) */
export const RIVAL: RetroParams = {
  build: "kurus",
  hair: "flat",
  hairColor: "#cbd5e1",
  hat: "fedora",
  hatColor: "#78350f",
  shirt: "#475569",
  lapel: "#f8fafc",
  pants: "#1e293b",
  pantsFrac: 0.32,
  collar: true,
  tie: "#991b1b",
  pocket: true,
  pen: "#38bdf8",
  mustache: true,
  glasses: "round",
  expr: "licik",
  light: 1,
};

/** Teknisi Mira (diisi suara Ara) — sedang lincah, wearpack USAF biru kobalt, sanggul rapi, nametag */
export const MIRA: RetroParams = {
  build: "sedang",
  hair: "bun",
  hairColor: "#241914",
  shirt: "#1d4ed8",
  lapel: "#e0f2fe",
  pants: "#172554",
  pantsFrac: 0.30,
  collar: true,
  pocket: true,
  pen: "#facc15",
  nametag: true,
  belt: "#e2e8f0",
  glasses: "none",
  expr: "kaget",
  light: 1,
};

/** Tokoh Analogi Lab Telur (Babak 4 Studio Terang) — pir, kaus kuning menyala, celana biru cerah */
export const TOKO_LAB: RetroParams = {
  build: "pir",
  hair: "side",
  hairColor: "#4a3220",
  shirt: "#facc15",
  lapel: "#ffffff",
  pants: "#1d4ed8",
  pantsFrac: 0.28,
  collar: true,
  glasses: "none",
  expr: "nyengir",
  light: 1,
};

/** 4 Kru & Medis Lapangan Holloman AFB */
export const KRU: RetroParams[] = [
  { build: "gendut", hair: "cap", hairColor: "#2e1f17", hat: "cap", hatColor: "#ea580c", shirt: "#ea580c", lapel: "#fef3c7", pants: "#1e293b", collar: true, expr: "datar", light: 1 },
  { build: "pir", hair: "bob", hairColor: "#5c3d28", shirt: "#f8fafc", lapel: "#38bdf8", badge: "#ef4444", pants: "#1f2937", collar: true, glasses: "round", expr: "datar", light: 1 },
  { build: "kurus", hair: "side", hairColor: "#1e1b18", shirt: "#4d7c0f", lapel: "#ecfccb", pants: "#292524", collar: true, tie: "#f59e0b", expr: "senang", light: 1 },
  { build: "sedang", hair: "flat", hairColor: "#78716c", shirt: "#ca8a04", lapel: "#fef9c3", pants: "#0f172a", collar: true, mustache: true, expr: "datar", light: 1 },
];
