/* ================================================================== */
/* SUMUR LILIN — pemeran kartu 2D warga kampung (gaya Dimas Genteng)  */
/* + penerjemah nama aksi lembar sprite → pose kartu.                  */
/*  Raka   : pemuda kampung — kaos oblong mustard lusuh bertambal,     */
/*           handuk kecil di leher, rambut acak, celana zaitun         */
/*           digulung, sandal jepit.                                   */
/*  Karso  : sesepuh penjaga sumur — udeng batik, uban & kumis abu,    */
/*           keriput, baju kampret abu-biru + kaos dalam, celana       */
/*           komprang hitam, sandal, gulungan tali di bahu.            */
/*  Bu Ijah: daster bunga + rol rambut; Pak RT: peci, batik, sarung;   */
/*  pemuda tani: caping, kaos, celana pendek, nyeker.                  */
/* ================================================================== */
import type { Expr } from "../uji-acuan/tokoh";
import type { Hewan } from "../uji-acuan/hewan2d";
import type { Warga } from "./kartu";

const KULIT = "#e3ab7c", KULIT_TUA = "#c98d5e";
export const RAKA: Warga = {
  body: "#d9a22a", hat: "rambut", hatColor: "#1d1511", gayaRambut: "spike", expr: "datar", scale: 0.95,
  outfit: { style: "kaos", accent: "#cf9524", gloves: KULIT, tangan: "polos", shoes: "#2f2f33" },
  handuk: "#f6f2e8", tambalan: "#a8741c", celana: { warna: "#5f6d36", model: "gulung" }, alas: "sandal", kulit: KULIT,
};
export const KARSO: Warga = {
  body: "#5d6f86", hat: "none", expr: "datar", scale: 0.89, kumis: true, kumisAbu: true, uban: true, keriput: true, udeng: "#6e3c1c", gulungTali: true,
  outfit: { style: "kemeja", shirt: "#ece6d6", gloves: KULIT_TUA, tangan: "polos", shoes: "#5a3c22" },
  celana: { warna: "#26231f", model: "komprang" }, alas: "sandal", kulit: KULIT_TUA,
};
export const IJAH: Warga = {
  body: "#ea6a8c", hat: "sanggul", expr: "datar", rol: true, scale: 0.87,
  outfit: { style: "daster", accent: "#ffe27a", shirt: "#ffffff", rok: "#ea6a8c", shoes: "#c84a3a", gloves: "#ecbc94", tangan: "polos" },
  alas: "sandal", kulit: "#ecbc94",
};
export const RT: Warga = {
  body: "#9a4a22", hat: "peci", expr: "datar", kumis: true, scale: 0.91,
  outfit: { style: "batik", accent: "#f0b040", shirt: "#f6dca0", sarung: "#2f7a62", shoes: "#5a3a22", gloves: "#d8a070", tangan: "polos", buncit: true },
  alas: "sandal", kulit: "#d8a070",
};
export const PEMUDA: Warga = {
  body: "#4f87b8", hat: "none", caping: true, expr: "senang", scale: 0.88,
  outfit: { style: "kaos", accent: "#3d6f9c", gloves: "#d89a66", tangan: "polos" },
  celana: { warna: "#2f3138", model: "pendek" }, alas: "nyeker", kulit: "#d89a66",
};
export const KAMBING: Hewan = { jenis: "kambing", warna: "#f1e8d6", belang: "#8a5a32" };
export const AYAM: Hewan = { jenis: "ayam", warna: "#c8682a" };

const UP = 2.88; // lengan terangkat lurus ke atas (rad)
/** tinggi genggaman tangan di atas telapak saat menggantung di tali (m, skala 1) */
export const TANGAN_TALI = 1.64;

export type HasilKartu = { s: Warga; rotY?: number; tali: boolean } | { h: Hewan; rotY?: number; tali: false } | null;

/**
 * n = nama frame sprite (mis. "raka_jalan_depan3"), arah = arah hadap (rad) bila ada.
 * bicara = mulut bergerak (sinkron narasi kalimat tokoh).
 */
export function kartuDari(n: string, f: number, arah: number | undefined, bicara = false): HasilKartu {
  const m = /^([a-z]+)_(.*?)(\d)$/.exec(n);
  if (!m) return null;
  const [, siapa, aksi, nomor] = m;
  const i = +nomor;
  if (siapa === "kambing") return { h: { ...KAMBING, walk: -1, mbek: (f % 120) < 10 ? 0.6 : 0 }, rotY: arah, tali: false };
  if (siapa === "ayam") return { h: { ...AYAM, walk: (f % 60) < 30 ? f * 0.45 : -1 }, rotY: arah, tali: false };
  const dasar = siapa === "raka" ? RAKA : siapa === "karso" ? KARSO : siapa === "ijah" ? IJAH : siapa === "rt" ? RT : siapa === "dimas" ? PEMUDA : null;
  if (!dasar) return null;
  const blink = (f + (siapa === "karso" ? 37 : siapa === "raka" ? 0 : 61)) % 97 < 4;
  const bibir = bicara ? Math.abs(Math.sin(f * 0.75)) * (0.5 + 0.5 * Math.abs(Math.sin(f * 0.23))) : 0;
  const S = (expr: Expr, extra: Partial<Warga> = {}): Warga => ({ ...dasar, expr, blink: blink && expr !== "senang", mouth: bibir, ...extra });
  const napas = Math.sin(f * 0.12);

  if (aksi.startsWith("jalan")) return { s: S(dasar.expr === "senang" ? "senang" : "datar", { walk: f * 0.34 }), rotY: arah, tali: false };
  if (aksi === "putar") return { s: S(siapa === "raka" && i >= 2 ? "lesu" : "datar", { pose2: { armL: [-0.32 + napas * 0.02, 0.22], armR: [0.32 - napas * 0.02, -0.22] } }), rotY: arah, tali: false };
  if (aksi === "tertawa") {
    const g = Math.sin(f * 0.9);
    return { s: S("senang", { mouth: 0.55 + 0.45 * Math.abs(g), pose2: { armL: [-0.25, 1.95], armR: [0.25, -1.95], condong: g * 0.06, kepalaMiring: -0.12 + g * 0.05 } }), rotY: arah, tali: false };
  }
  if (aksi === "buka_papan" || aksi === "tutup_papan") {
    const buka = aksi === "buka_papan";
    const jongkok = buka ? i <= 4 : i >= 3 && i <= 6;
    const angkat = buka ? i >= 5 && i <= 7 : i < 3;
    const pose2 = jongkok ? { jongkok: 120, armL: [0.25, 0.25] as [number, number], armR: [-0.25, -0.25] as [number, number] }
      : angkat ? { armL: [2.5, 0.35] as [number, number], armR: [-2.5, -0.35] as [number, number] } : undefined;
    return { s: S(jongkok || angkat ? "marah" : "datar", { pose2 }), rotY: arah, tali: false };
  }
  if (aksi === "turun_tali" || aksi === "naik_tali" || aksi === "lemas" || aksi === "ditarik") {
    const lemas = aksi === "lemas";
    const ph = Math.sin(f * (lemas ? 0.08 : 0.3));
    const kaki: [number, number] = aksi === "ditarik" ? [0.5, -1.2] : [0.38 + ph * 0.12, -0.8 - ph * 0.2];
    const pose2 = {
      lenganPanjang: 1.32, armL: [UP + ph * 0.06, 0.12 - ph * 0.08] as [number, number], armR: [-UP + ph * 0.06, -0.12 - ph * 0.08] as [number, number],
      legL: kaki, legR: [-kaki[0], -kaki[1]] as [number, number], kepalaMiring: lemas ? Math.sin(f * 0.05) * 0.12 : 0,
    };
    const expr: Expr = lemas ? "lesu" : aksi === "ditarik" ? "lesu" : aksi === "naik_tali" ? "datar" : "marah";
    return { s: S(expr, { pose2, mouth: lemas ? 0.25 + 0.2 * Math.abs(Math.sin(f * 0.3)) : bibir, blink: lemas ? f % 70 < 5 : blink }), tali: true };
  }
  if (aksi === "batuk") {
    const c = Math.max(0, Math.sin(f * 0.55)) ** 3;
    return { s: S(c > 0.3 ? "kaget" : "lesu", { mouth: 0.1 + c * 0.7, blink: false, pose2: { jongkok: 230, armL: [-0.7, 0.4], armR: [-0.5, -2.39], kepalaMiring: c * 0.1, condong: -c * 0.04 } }), rotY: arah, tali: false };
  }
  if (aksi === "turunkan_lilin") {
    const h = Math.sin(f * 0.18);
    return { s: S("datar", { pose2: { armL: [0.3 + h * 0.15, -0.7], armR: [-0.3 + h * 0.15, 0.7] } }), rotY: arah, tali: false };
  }
  if (aksi === "tarik_tali") {
    const t = Math.sin(f * 0.35);
    return { s: S("marah", { pose2: { jongkok: 40, condong: -0.1 + t * 0.03, armL: [1.25 + t * 0.15, 0.25], armR: [1.0 + t * 0.15, 0.35] } }), rotY: arah, tali: false };
  }
  if (aksi === "bicara") {
    const g = Math.sin(f * 0.09);
    return { s: S("datar", { pose2: { armL: [-0.3, 0.2], armR: [0.55 + g * 0.15, -1.5 - g * 0.2] } }), rotY: arah, tali: false };
  }
  if (aksi === "bingung") return { s: S("lesu", { pose2: { armL: [-0.3, 0.25], armR: [2.4, -4.9], kepalaMiring: 0.1 + Math.sin(f * 0.05) * 0.04 } }), rotY: arah, tali: false };
  return { s: S("datar"), rotY: arah, tali: false };
}
