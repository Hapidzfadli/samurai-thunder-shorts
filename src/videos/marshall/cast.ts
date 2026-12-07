/* ================================================================== */
/* PEMERAN "DIA SENGAJA MINUM KUMAN" (Barry Marshall, kisah nyata)     */
/* Gaya Retro (drawRetro, res=2). Tampilan = karikatur, bukan potret;  */
/* tokoh pendukung FIKTIF kecuali Warren (nama nyata, wajah rekaan).   */
/* ================================================================== */
import { RetroParams } from "../../characters/drawRetro";

/** Barry Marshall — dokter muda Australia, jas lab putih, kacamata bundar, dasi bata */
export const MARSHALL: RetroParams = {
  build: "sedang",
  shirt: "#f2f2ee",
  lapel: "#8fb4d8",
  pants: "#3a4258",
  pantsFrac: 0.24,
  hair: "side",
  hairColor: "#6a4a2c",
  glasses: "round",
  tie: "#b0412e",
  tieStripe: "#e8c9a0",
  collar: true,
  buttons: true,
  pocket: true,
  pen: "#2a62b8",
  expr: "senang",
};

/** Robin Warren — patolog senior, rambut perak, kacamata bundar, dasi kupu-kupu biru, kurus */
export const WARREN: RetroParams = {
  build: "kurus",
  shirt: "#eceae2",
  lapel: "#d6dce4",
  pants: "#4a4a52",
  pantsFrac: 0.26,
  hair: "side",
  hairColor: "#c8c8c8",
  glasses: "round",
  tie: "#2e4a7a",
  collar: true,
  buttons: true,
  pocket: true,
  pen: "#7a2a2a",
  expr: "datar",
};

/** Dokter skeptis (fiktif) — gendut, kumis, jas abu, dasi merah tua; "borok = stres & makanan pedas" */
export const SKEPTIS: RetroParams = {
  build: "gendut",
  shirt: "#58606e",
  lapel: "#e6e2d4",
  pants: "#3a3a44",
  pantsFrac: 0.22,
  hair: "flat",
  hairColor: "#7a7a7a",
  mustache: true,
  tie: "#7a2a2a",
  collar: true,
  buttons: true,
  expr: "marah",
};

/** Anggota komite Nobel (fiktif) — jas hitam, kemeja putih, dasi hitam, rambut abu */
export const KOMITE: RetroParams = {
  build: "sedang",
  shirt: "#1e1e26",
  lapel: "#f4f4f0",
  pants: "#1e1e26",
  pantsFrac: 0.22,
  hair: "side",
  hairColor: "#9a9a9a",
  tie: "#1e1e26",
  collar: true,
  buttons: true,
  expr: "senang",
};
