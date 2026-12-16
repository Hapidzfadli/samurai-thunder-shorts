/* ================================================================== */
/* PEMERAN "NASI PANAS DILARANG DITUTUP RAPAT" (misteri aturan kampung) */
/* Gaya Hacker Gagal (drawRetro), kepala putih khas (aturan §6c).       */
/* Semua tokoh fiktif.                                                  */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import { kerumunanWarga, type Warga } from "../../characters/warga";

/** Raka — anak kos baru mudik: kaos biru dongker "ANAK KOS", celana chino, jam tangan, sandal */
export const RAKA: RetroParams = {
  build: "kurus",
  shirt: "#2b4d78",
  pants: "#c2a882",
  pantsFrac: 0.34,
  hair: "side",
  hairColor: "#1a1412",
  collar: false,
  pocket: true,
  expr: "senang",
  teksKaos: "ANAK\nKOS",
  teksKaosWarna: "#f8e8b0",
  aksesori: [
    { jenis: "ransel", warna: "#c04832" },
    "jamTangan",
    { jenis: "sandal", warna: "#2a2a30" },
  ],
};

/** Raka di rumah / malam (tanpa ransel) */
export const RAKA_RUMAH: RetroParams = {
  ...RAKA,
  aksesori: ["jamTangan", { jenis: "sandal", warna: "#2a2a30" }],
};

/** Mbah Surti — nenek kampung: lansia ramah, baju kebaya zaitun, kain sarung marun, kacamata & sandal */
export const MBAH: RetroParams = {
  build: "kurus",
  umur: "lansia",
  shirt: "#5e7a52",
  pants: "#6a3442",
  pantsFrac: 0.48,
  hair: "bun",
  hairColor: "#d6d2ca",
  collar: true,
  expr: "datar",
  aksesori: [
    { jenis: "sarung", warna: "#6a3442" },
    { jenis: "handuk", warna: "#e8dfc8" },
    { jenis: "sandal", warna: "#3a3a40" },
  ],
};

/** Warga kampung lewat di jalan (latar hidup) */
export const LEWAT: Warga[] = kerumunanWarga(4, 91, { lokasi: "kampung", pKostum: 0.4 });
