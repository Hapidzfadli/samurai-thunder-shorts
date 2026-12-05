/* ================================================================== */
/* PEMERAN "SAWAH INI DIRAMPOK TIAP MALAM" (fiksi, petani Indonesia)    */
/* Gaya Retro (drawRetro, res=2). Semua tokoh FIKTIF.                  */
/* ================================================================== */
import { RetroParams } from "../../characters/drawRetro";

/** Pak Karto — petani keras kepala, pir, caping jerami, kemeja hijau lusuh, kumis */
export const PAK_KARTO: RetroParams = {
  build: "pir",
  shirt: "#7a8a4e",      // kemeja hijau lusuh
  lapel: "#e8dcb0",      // kaus dalam krem
  pants: "#3b2f26",
  pantsFrac: 0.38,       // celana digulung
  hat: "caping",
  hatColor: "#d8b868",
  hair: "flat",
  hairColor: "#2a1c14",
  mustache: true,
  belt: "#5a3a22",
  pocket: true,
  buttons: true,
  expr: "datar",
};

/** Bu Sari — petani cerdik, kurus, caping, kebaya merah muda + kain, sanggul */
export const BU_SARI: RetroParams = {
  build: "kurus",
  shirt: "#b04a6a",      // kebaya
  lapel: "#f4e0d0",
  pants: "#6a4a3a",      // kain jarik
  pantsFrac: 0.22,
  hat: "caping",
  hatColor: "#e0c880",
  hair: "bun",
  hairColor: "#1e1414",
  buttons: true,
  expr: "senang",
};

/** Orang-orangan sawah — kurus, lengan terentang, topi bowler bobrok (running gag) */
export const ORANG_ORANGAN: RetroParams = {
  build: "kurus",
  shirt: "#a8452d",
  lapel: "#e0c890",
  pants: "#5a4a3a",
  pantsFrac: 0.5,
  hat: "bowler",
  hatColor: "#6a4a2a",
  hair: "bald",
  expr: "datar",
  armL: [-90, 0],
  armR: [90, 0],
};
