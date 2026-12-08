/* Pemeran "Dimas Genteng" (fiksi komedi) — gaya kartu 2.5D tokoh2d. */
import type { Tokoh } from "./tokoh25";
import type { Hewan } from "../uji-acuan/hewan2d";

/** Dimas: hacker kamar, hoodie ungu-nila bersablon "</>" hijau, kacamata hitam, tudung terpasang */
export const DIMAS: Tokoh = {
  jenis: "dimas", body: "#4a3fa8", hat: "hoodie", kacamata: true, expr: "sombong",
  outfit: { style: "hoodie", kerah: "#9cff57", pants: "#2a2a36", shoes: "#ece6da", gloves: "#e8b48a", tangan: "polos" },
};
/** Pak RT: peci hitam, kemeja batik cokelat-emas, sarung kotak hijau, sandal */
export const PAK_RT: Tokoh = {
  jenis: "rt", body: "#9a4a22", hat: "peci", expr: "datar",
  outfit: { style: "batik", accent: "#f0b040", shirt: "#f6dca0", sarung: "#2f7a62", shoes: "#5a3a22", gloves: "#d8a070", tangan: "polos" },
};
/** Bu Ijah: daster merah muda bermotif bunga kuning, rambut disanggul */
export const BU_IJAH: Tokoh = {
  jenis: "ijah", body: "#ea6a8c", hat: "sanggul", expr: "kaget",
  outfit: { style: "daster", accent: "#ffe27a", shirt: "#ffffff", rok: "#ea6a8c", shoes: "#c84a3a", gloves: "#ecbc94", tangan: "polos" },
};
export const KAMBING: Hewan = { jenis: "kambing", warna: "#f1e8d6", belang: "#8a5a32" };
export const AYAM_JAGO: Hewan = { jenis: "ayam", warna: "#c8682a" };
export const AYAM_BABON: Hewan = { jenis: "ayam", warna: "#f2ece0" };
