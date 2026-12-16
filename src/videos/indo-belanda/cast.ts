/* ================================================================== */
/* PEMERAN "GIMANA KALO INDONESIA MENJAJAH BELANDA?"                  */
/* Gaya Hacker Gagal (drawRetro kepala putih khas), 30 fps.           */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import { kerumunanWarga, type Warga } from "../../characters/warga";

/** Laksamana Nusantara — pemimpin armada Jong & Koperasi Rempah Nusantara */
export const LAKSAMANA: RetroParams = {
  build: "sedang",
  shirt: "#9a2620",
  lapel: "#f2c860",
  pants: "#222838",
  pantsFrac: 0.34,
  hair: "flat",
  hairColor: "#141210",
  mustache: true,
  buttons: true,
  motif: "batik",
  motifWarna: "#f2c860",
  hat: "peci",
  expr: "senang",
  aksesori: [{ jenis: "sarungSelempang", warna: "#d4a030" }, "kunciGantung"],
};

/** Laksamana saat jaga warung Pecel Lele Van Amsterdam (pakai teksKaos kocak) */
export const LAKSAMANA_WARUNG: RetroParams = {
  ...LAKSAMANA,
  shirt: "#c43026",
  motif: undefined,
  teksKaos: "PECEL\nAMSTERDAM",
  teksKaosWarna: "#ffe866",
};

/** Jan — warga Amsterdam yang melongo lihat kapal Jong, lalu kena Tanam Paksa Tulip */
export const JAN: RetroParams = {
  build: "sedang",
  shirt: "#e86e24",
  pants: "#274472",
  pantsFrac: 0.34,
  hair: "side",
  hairColor: "#d69e3a",
  hat: "cap",
  hatColor: "#274472",
  teksKaos: "JAN\nHOLLAND",
  teksKaosWarna: "#fff6dc",
  expr: "datar",
  aksesori: ["jamTangan"],
};

/** Pieter — warga Amsterdam tukang angkut peti keju & akhirnya kecanduan rendang */
export const PIETER: RetroParams = {
  build: "gendut",
  shirt: "#3668a4",
  pants: "#563b28",
  pantsFrac: 0.35,
  hair: "bob",
  hairColor: "#c4742a",
  glasses: "round",
  teksKaos: "PIETER\nKEJU",
  teksKaosWarna: "#ffe888",
  expr: "datar",
  aksesori: [{ jenis: "sandal", warna: "#3a281c" }],
};

/** Warga latar Amsterdam (berjalan di sepanjang dermaga kanal — gerakan latar hidup) */
export const WARGA_KANAL: Warga[] = kerumunanWarga(5, 88, { lokasi: "kampung", pKostum: 0.25 }).map((w, i) => ({
  ...w,
  hairColor: i % 2 === 0 ? "#d29a3a" : "#9c5a26",
  expr: "senang",
}));
