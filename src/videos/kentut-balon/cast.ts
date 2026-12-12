/* ================================================================== */
/* PEMERAN "GIMANA KALO KENTUT DISIMPAN?" — gaya Hacker Gagal.        */
/* Raka, Mbah & warga dipinjam dari Lele Sumur; tokoh fiktif.         */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
export { RAKA, WARGA } from "../lele-sumur/cast";

/** Pak RT — gendut, kemeja batik ungu tua, kopiah hitam, kumis, lencana RT */
export const PAKRT: RetroParams = {
  build: "gendut", shirt: "#5a3a6a", pants: "#2a2a32", pantsFrac: 0.26, hair: "flat", hairColor: "#1a1412",
  hat: "bowler", hatColor: "#1c1b22", mustache: true, badge: "#f2c230", belt: "#3a2a1c", expr: "datar",
};
/** Ilmuwan — jas lab putih, kacamata bulat, pena di saku, kartu nama */
export const ILMUWAN: RetroParams = {
  build: "kurus", shirt: "#f4f4f0", lapel: "#5ab0ff", pants: "#3a3a52", pantsFrac: 0.34, hair: "bob", hairColor: "#2a1c14",
  glasses: "round", pocket: true, pen: "#2f6db5", nametag: true, buttons: true, expr: "datar",
};
