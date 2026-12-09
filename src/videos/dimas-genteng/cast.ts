/* Pemeran "Dimas Genteng" (fiksi komedi) — gaya kartu 2.5D tokoh2d. */
import type { Soldier } from "../uji-acuan/kit";
import type { Hewan } from "../uji-acuan/hewan2d";

/** Dimas: hacker kamar, hoodie ungu-nila bersablon "</>" hijau, kacamata hitam, tudung terpasang */
export const DIMAS: Soldier = {
  body: "#2e3448", hat: "hoodie", kacamata: true, headphone: "#7dff5a", expr: "sombong",
  outfit: { style: "hoodie", kerah: "#7dff5a", pants: "#2a2a36", shoes: "#ece6da", gloves: "#e8b48a", tangan: "polos" },
};
/** Pak RT: peci hitam, kemeja batik cokelat-emas, sarung kotak hijau, sandal */
export const PAK_RT: Soldier = {
  body: "#9a4a22", hat: "peci", expr: "datar", kumis: true, peluit: true,
  outfit: { style: "batik", accent: "#f0b040", shirt: "#f6dca0", sarung: "#2f7a62", shoes: "#5a3a22", gloves: "#d8a070", tangan: "polos", buncit: true },
};
/** Bu Ijah: daster merah muda bermotif bunga kuning, rambut disanggul */
export const BU_IJAH: Soldier = {
  body: "#ea6a8c", hat: "sanggul", expr: "kaget", rol: true,
  outfit: { style: "daster", accent: "#ffe27a", shirt: "#ffffff", rok: "#ea6a8c", shoes: "#c84a3a", gloves: "#ecbc94", tangan: "polos" },
};
export const KAMBING: Hewan = { jenis: "kambing", warna: "#f1e8d6", belang: "#8a5a32" };
export const AYAM_JAGO: Hewan = { jenis: "ayam", warna: "#c8682a" };
export const AYAM_BABON: Hewan = { jenis: "ayam", warna: "#f2ece0" };
