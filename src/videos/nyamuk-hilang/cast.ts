/* ================================================================== */
/* PEMERAN "GIMANA KALO SEMUA NYAMUK HILANG DALAM 1 DETIK?"           */
/* Gaya Hacker Gagal (drawRetro), kepala putih khas (aturan §6c).     */
/* ================================================================== */
import type { RetroParams } from "../../characters/drawRetro";
import { pakaiKostum } from "../../characters/kostum";
import { wargaAcak, type Warga } from "../../characters/warga";

/** Kamu (tokoh utama): kaos santai "TIM TIDUR", sandal, badan sedang */
export const KAMU: RetroParams = {
  build: "sedang",
  hair: "side",
  hairColor: "#1b1613",
  expr: "senang",
  shirt: "#2b7a9b",
  pants: "#323846",
  pantsFrac: 0.36,
  teksKaos: "TIM\nTIDUR",
  teksKaosWarna: "#ffe875",
  aksesori: ["sandal", "jamTangan"],
};

/** Pedagang warung obat nyamuk (Mang Udin): apron + tas pinggang + handuk */
export const PEDAGANG: RetroParams = pakaiKostum(
  {
    build: "gendut",
    hair: "flat",
    hairColor: "#24201c",
    mustache: true,
    expr: "sedih",
  } as RetroParams,
  "pedagang"
);

/** Pemancing di kolam sepi (Pak RT / warga): caping + kacamata hitam */
export const PEMANCING: RetroParams = pakaiKostum(
  {
    build: "pir",
    hair: "flat",
    hairColor: "#3a3630",
    mustache: true,
    expr: "bingung",
  } as RetroParams,
  "pemancing"
);

/** Ilmuwan (Bu Sari / Dokter Ekologi): jas lab + kacamata baca + id kantor */
export const ILMUWAN: RetroParams = pakaiKostum(
  {
    build: "kurus",
    hair: "bob",
    hairColor: "#1a1412",
    hat: "hijab",
    hatColor: "#2d5a7b",
    expr: "datar",
  } as RetroParams,
  "dokter",
  ["kacamataBaca"]
);

/** Warga figuran kampung modern (beragam umur/profesi, semua kepala putih khas) */
export const WARGA_KAMPUNG: Warga[] = Array.from({ length: 6 }, (_, i) =>
  wargaAcak(410 + i * 7, { lokasi: "kampung" })
);
