/* ================================================================== */
/* PEMERAN "GIMANA KALO SEMUA ORANG INDONESIA LOMPAT BARENG?"          */
/* Gaya Hacker Gagal (drawRetro), rules/character-action.md §0.        */
/* Semua tokoh fiktif.                                                  */
/* ================================================================== */
import { KULIT, type RetroParams } from "../../characters/drawRetro";
import { pakaiKostum } from "../../characters/kostum";
import { kerumunanWarga, wargaAcak, type Warga } from "../../characters/warga";
import type { Hewan } from "../uji-acuan/hewan2d";

/** Bayu — "kamu" di naskah: kaus kuning cerah, celana pendek biru dongker, rambut belah samping */
export const BAYU: RetroParams = {
  build: "sedang", shirt: "#f2c230", pants: "#26365a", pantsFrac: 0.3,
  hair: "side", hairColor: "#1a1412", pocket: false, collar: false, expr: "senang",
  // aturan §7: gag teks diegetik di kaos + aksesori harian (kondisi debu diikat ke pendaratan di index.tsx)
  teksKaos: "KAPTEN\nLOMPAT", teksKaosWarna: "#2a1c10", skin: KULIT.coklatMuda,
  aksesori: ["jamTangan", { jenis: "sandal", warna: "#2f6db5" }],
};
/** Pak RT — kemeja batik cokelat, kumis, rambut klimis */
export const PAKRT: RetroParams = {
  build: "gendut", shirt: "#8a4a26", lapel: "#e8c890", pants: "#2a2a30", pantsFrac: 0.34,
  hair: "flat", hairColor: "#141210", mustache: true, buttons: true, expr: "datar",
  // Pak RT kampung: batik, peci, sarung selempang, kunci pos ronda
  motif: "batik", motifWarna: "#e8c890", hat: "peci", skin: KULIT.sawoMatang,
  aksesori: [{ jenis: "sarungSelempang", warna: "#3a5a7a" }, "kunciGantung", { jenis: "sandal", warna: "#3a3a40" }],
};
/** Petugas BMKG — rompi oranye, topi biru, papan nama */
export const BMKG: RetroParams = pakaiKostum({
  build: "kurus", shirt: "#e8762a", lapel: "#f4f0e8", pants: "#2c3a5a", pantsFrac: 0.33,
  hair: "bob", hairColor: "#20160f", hat: "cap", hatColor: "#1f4a8a", nametag: true, glasses: "round", expr: "datar", skin: KULIT.kuningLangsat,
}, "petugasBMKG", ["jamTangan"]);
/** warga kampung figuran (aturan §6–§7): kulit, umur, hijab/peci, kostum kampung & aksesori acak — seed tetap */
export const WARGA: Warga[] = kerumunanWarga(10, 11, { lokasi: "kampung", pKostum: 0.5 }).map((w) => ({ ...w, expr: "senang" }));
/** penumpang pesawat: pegawai kantoran / mahasiswa / warga (tanpa helm) */
export const PENUMPANG: Warga[] = kerumunanWarga(5, 300, { lokasi: "kantor", pKostum: 0.6, umur: "dewasa" });
/** pengendara motor lewat (hook): ojol */
export const OJOL: Warga = pakaiKostum(wargaAcak(77, { jk: "l", umur: "dewasa" }), "ojol");
/** ayam tetangga yang tidak pernah ikut lompat (running gag) */
export const AYAM: Hewan = { jenis: "ayam", warna: "#c8682a" };
