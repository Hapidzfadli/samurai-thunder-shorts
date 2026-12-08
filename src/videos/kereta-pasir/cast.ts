/* ================================================================== */
/* Pemeran video 60 fps "KENAPA KERETA BAWA PASIR?" (Palette Cerah!)  */
/* Disesuaikan agar wajah putih bersih & warna kostum kontras kuat    */
/* terhadap lokomotif PBR logam & bayangan golden hour.               */
/* ================================================================== */
import type { RetroParams } from "../../characters";

/** Masinis Bima — kemeja biru langit cerah, topi masinis biru royal, overall navy, ekspresi tenang */
export const BIMA: RetroParams = {
  build: "sedang",
  hair: "cap",
  hairColor: "#3a281c",
  hat: "police",
  hatColor: "#2e5da8",
  shirt: "#64a6de",
  lapel: "#2c4c7e",
  pants: "#23395d",
  pantsFrac: 0.34,
  collar: true,
  tie: "#f0b840",
  belt: "#241912",
  buttons: true,
  glasses: "none",
  expr: "datar",
  light: 1,
};

/** Masinis Raja — rival sombong berjas merah tua + topi hitam mengilap + seringai lebar */
export const RAJA: RetroParams = {
  build: "kekar",
  hair: "flat",
  hairColor: "#141418",
  hat: "police",
  hatColor: "#1a1c24",
  shirt: "#b8282e",
  lapel: "#7d191e",
  pants: "#1d1f28",
  pantsFrac: 0.28,
  collar: true,
  tie: "#f4c44e",
  badge: "#ffd15c",
  belt: "#171412",
  mustache: true,
  glasses: "none",
  expr: "nyengir",
  light: 1,
};

/** Tokoh analogi dapur berkaus kaki (kaus toska cerah kontras lantai ubin putih-toska) */
export const TOKO_DAPUR: RetroParams = {
  build: "kurus",
  hair: "cap",
  hairColor: "#422e20",
  shirt: "#12a89d",
  pants: "#2b4257",
  pantsFrac: 0.24,
  collar: true,
  glasses: "none",
  expr: "kaget",
  light: 1,
};

/** Pekerja stasiun di peron depot */
export const PETUGAS_DEPOT: RetroParams = {
  build: "gendut",
  hair: "cap",
  hairColor: "#5a422e",
  hat: "bowler",
  hatColor: "#6e4e2e",
  shirt: "#d89242",
  pants: "#3a3530",
  pantsFrac: 0.26,
  belt: "#2c1e14",
  glasses: "round",
  expr: "senang",
  light: 1,
};
