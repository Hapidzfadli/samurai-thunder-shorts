/* ================================================================== */
/* PEMERAN "DILARANG TIDUR DI BAWAH POHON ASAM" (misteri aturan kampung) */
/* Gaya Hacker Gagal (drawRetro), kepala putih khas (aturan §6c).      */
/* Semua tokoh fiktif.                                                  */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import { kerumunanWarga, type Warga } from "../../characters/warga";

/** Bagas — mahasiswa KKN dari kota: kaos putih "KKN 2026", jaket almamater biru, ransel */
export const BAGAS: RetroParams = {
  build: "kurus", shirt: "#f4f1ea", pants: "#3a4660", pantsFrac: 0.33,
  hair: "side", hairColor: "#1a1412", collar: false, pocket: false, expr: "senang",
  teksKaos: "KKN\n2026", teksKaosWarna: "#1f4a8a",
  aksesori: [{ jenis: "jaket", warna: "#1f4a8a" }, { jenis: "ransel", warna: "#c0392b" }, "jamTangan", { jenis: "sandal", warna: "#2a2a30" }],
};
/** Bagas di kampung (tanpa ransel, jaket dilepas: malam panas) */
export const BAGAS_MALAM: RetroParams = { ...BAGAS, aksesori: ["jamTangan", { jenis: "sandal", warna: "#2a2a30" }] };

/** Pak Darto — penjaga pohon: lansia bungkuk, peci hitam, kumis putih, kaos lusuh hijau + sarung kotak-kotak */
export const DARTO: RetroParams = {
  build: "kurus", umur: "lansia", shirt: "#6f7f5a", pants: "#5a3a4a", pantsFrac: 0.46,
  hair: "flat", hairColor: "#d8d4cc", hat: "peci", hatColor: "#1c1b22", mustache: true, expr: "datar",
  aksesori: [{ jenis: "sarung", warna: "#6a3a4a" }, { jenis: "handuk", warna: "#e8e2d0" }, { jenis: "sandal", warna: "#3a3a40" }],
  kondisi: { debu: 0.2 },
};

/** teman ronda (pos ronda, malam) — figuran kampung, seed tetap */
export const RONDA: Warga[] = kerumunanWarga(3, 41, { lokasi: "kampung", pKostum: 0.3, umur: "dewasa" });
/** warga lewat sore hari (latar hidup) */
export const LEWAT: Warga[] = kerumunanWarga(4, 77, { lokasi: "kampung", pKostum: 0.4 });
