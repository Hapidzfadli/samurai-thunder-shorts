/* ================================================================== */
/* Pemeran video 60 fps "DOKTER MINUM BAKTERI?" (Barry Marshall 1984) */
/* Seluruh pemeran dibedakan siluet (build), pakaian & wajah kontras. */
/* ================================================================== */
import type { RetroParams } from "../../characters";

/** Dr. Barry Marshall — dokter muda penuh tekad berjas lab putih + dasi emas + label nama */
export const BARRY: RetroParams = {
  build: "sedang",
  hair: "side",
  hairColor: "#4a3220",
  shirt: "#f4f7fb",
  lapel: "#2d7cc4",
  pants: "#1e3a5f",
  pantsFrac: 0.34,
  collar: true,
  tie: "#f2b93b",
  pocket: true,
  pen: "#ef4444",
  nametag: true,
  buttons: true,
  glasses: "none",
  expr: "datar",
  light: 1,
};

/** Profesor Senior (Rival) — kekar, setelan abu-abu gelap, kumis tebal, kacamata bulat, seringai meremehkan */
export const PROF_RIVAL: RetroParams = {
  build: "kekar",
  hair: "flat",
  hairColor: "#cbd5e1",
  shirt: "#374151",
  lapel: "#f1f5f9",
  pants: "#1f2937",
  pantsFrac: 0.30,
  collar: true,
  tie: "#dc2626",
  badge: "#fbbf24",
  belt: "#111827",
  mustache: true,
  glasses: "round",
  expr: "licik",
  light: 1,
};

/** Dr. Robin Warren — patolog rekan Barry, bertubuh bulat gendut, kacamata bulat, jas lab biru lembut */
export const ROBIN: RetroParams = {
  build: "gendut",
  hair: "cap",
  hairColor: "#3e2f24",
  shirt: "#e6effa",
  lapel: "#3b5998",
  pants: "#293548",
  pantsFrac: 0.32,
  collar: true,
  tie: "#64748b",
  pocket: true,
  glasses: "round",
  expr: "kaget",
  light: 1,
};

/** Ara (Asisten Lab) — lincah berpostur kurus, seragam toska cerah, rambut bob rapi */
export const ARA_LAB: RetroParams = {
  build: "kurus",
  hair: "bob",
  hairColor: "#241914",
  shirt: "#14b8a6",
  lapel: "#f8fafc",
  pants: "#1e3a5f",
  pantsFrac: 0.28,
  collar: true,
  nametag: true,
  glasses: "none",
  expr: "tegang" as unknown as RetroParams["expr"],
  light: 1,
};

// Pastikan ekspresi default valid tipe RetroExpr
ARA_LAB.expr = "kaget";

/** Tokoh Analogi Hujan Asam — kaus kuning terang + celana biru kontras untuk babak Pattern Interrupt */
export const TOKO_ANALOGI: RetroParams = {
  build: "pir",
  hair: "cap",
  hairColor: "#3d2817",
  shirt: "#facc15",
  pants: "#1d4ed8",
  pantsFrac: 0.26,
  collar: true,
  glasses: "none",
  expr: "nyengir",
  light: 1,
};

/** 4 Dokter Figuran di Kongres 1983 & Panggung Nobel 2005 */
export const FIGURAN: RetroParams[] = [
  { build: "kurus", hair: "bun", hairColor: "#2e1f17", shirt: "#4f46e5", lapel: "#ffffff", pants: "#1e293b", collar: true, expr: "datar", light: 1 },
  { build: "sedang", hair: "bald", hairColor: "#78716c", shirt: "#0f766e", lapel: "#f1f5f9", glasses: "round", mustache: true, pants: "#1f2937", collar: true, expr: "datar", light: 1 },
  { build: "gendut", hair: "bob", hairColor: "#5c3d28", shirt: "#b45309", lapel: "#fef3c7", pants: "#292524", collar: true, expr: "senang", light: 1 },
  { build: "pir", hair: "flat", hairColor: "#18181b", shirt: "#6d28d9", lapel: "#e2e8f0", tie: "#f59e0b", collar: true, expr: "datar", light: 1 },
];
