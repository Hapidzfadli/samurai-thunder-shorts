/* ================================================================== */
/* "KAMBING PAK RT KABUR" (fiksi komedi) — gaya acuan "Tank Doormat":  */
/* frame 0 in medias res (Dimas melayang ke kubangan, lumpur muncrat), */
/* satu dunia kampung, kamera terbang mengikuti kejar-kejaran: pagar → */
/* jemuran → kandang ayam → kubangan → Pak RT kepleset → Bu Ijah &     */
/* ember → papan "PANGGIL PAKAI EMBER" → kambing makan nasi kotak.     */
/* Tokoh = sprite 2D buatan pengguna (dimas-genteng/sprite.tsx).        */
/* Linimasa = frame video 30 fps (data/timing.json, jangkar ≈ identitas)*/
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import { CinePost } from "../uji-acuan/cinepost";
import { Debu, SUN_DIR, SubtitlePop, buildSubs, fontFamily, makeToDesign, skyMat, smooth, spline, useSkyEnv, type Timing } from "../uji-acuan/kit";
import { Kampung, POS } from "../dimas-genteng/dunia";
import { Bulu, Kepulan, Percik } from "../dimas-genteng/efek";
import { SEMUA_SPRITE, Sprite, siklus, useMuatSprite, type Gerak, type NamaSprite } from "../dimas-genteng/sprite";
import { ButirNasi, KandangAyam, MejaKecil, NasiKotak, PapanTulisan } from "./props";
import TIMING from "./data/timing.json";

const T = TIMING as Timing;
export const KAMBING_KABUR_FRAMES: number = T.total;
const toDesign = makeToDesign(T);

/* ---------------------------------------------------------------- momen (frame desain = kata narasi) */
const L = { hook: 0, nama: 153, kejar: 318, jemuran: 434, ayam: 546, kubangan: 676, rt: 834, ember: 944, tulisan: 1060, akhir: 1176 };
const M = {
  mendarat0: 20, // hook
  lompatPagar: 384, tabrak: 441, cucian: 444, ijahKaget: 518,
  kbMasuk: 588, ayam: 590, dimasMasuk: 624, kbKeluar: 630, keluar: 639,
  nyelam: 742, geser: 792, mendarat: 805,
  pleset: 880, rtNyemplung: 898, kotakTerbang: 885, kotakJatuh: 915,
  ember: 976, pulang: 1013, makan: 1182, end: 1326,
};

/* ---------------------------------------------------------------- titik penting dunia */
const KUB: Vec3 = [POS.kubangan[0], 0.03, POS.kubangan[2]];
const MENDARAT: Vec3 = [-13.25, 0.03, -4.6];
const KANDANG_AYAM: Vec3 = [-11.3, 0, 5.8];
const PINTU_AYAM: Vec3 = [-10.85, 0.06, 5.0];
const TIANG_JEMURAN: Vec3 = [POS.jemuran[0] - 1.6, 0, POS.jemuran[2]];
const MEJA: Vec3 = [17.4, 0, -3.2];
const KOTAK_JATUH: Vec3 = [-14.5, 0.03, -7.25];
const PAPAN: Vec3 = [-13.6, 1.45, -6.3];

const lerpV = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** lintasan berkunci [frame, x, z]: posisi linear + arah gerak (rad, konvensi Sprite.arah) */
const lintas = (keys: [number, number, number][], f: number): { p: Vec3; arah: number; gerak: boolean } => {
  // lintasan melengkung: Catmull-Rom melalui titik kunci, arah hadap = turunan kurva (tikungan membulat)
  const n = keys.length;
  const P = (i: number) => keys[Math.max(0, Math.min(n - 1, i))];
  if (f <= keys[0][0]) { const [, x, z] = keys[0]; const [, x1, z1] = keys[1]; return { p: [x, 0.06, z], arah: Math.atan2(x1 - x, z1 - z), gerak: false }; }
  for (let i = 1; i < n; i++) {
    const [f0] = P(i - 1), [f1] = P(i);
    if (f <= f1) {
      const t = (f - f0) / Math.max(1, f1 - f0);
      const a = P(i - 2), b = P(i - 1), c = P(i), d = P(i + 1);
      const cr = (k: 1 | 2) => 0.5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t);
      const dr = (k: 1 | 2) => 0.5 * ((-a[k] + c[k]) + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t + 3 * (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t);
      const dx = dr(1), dz = dr(2);
      return { p: [cr(1), 0.06, cr(2)], arah: Math.abs(dx) + Math.abs(dz) > 1e-6 ? Math.atan2(dx, dz) : Math.atan2(c[1] - b[1], c[2] - b[2]), gerak: true };
    }
  }
  const [, x, z] = keys[n - 1]; const [, xa, za] = keys[n - 2];
  return { p: [x, 0.06, z], arah: Math.atan2(x - xa, z - za), gerak: false };
};
/** urutan sekali main: frame a..b pada fps tertentu lalu tahan */
const sekali = (awalan: string, f0: number, f: number, fps: number, a = 1, b = 8) => `${awalan}${Math.min(b, a + Math.max(0, Math.floor(((f - f0) / 30) * fps)))}` as NamaSprite;
const ulangDari = (awalan: string, f: number, fps: number, a: number, b: number) => `${awalan}${a + (Math.floor((f / 30) * fps) % (b - a + 1))}` as NamaSprite;
const busur = (k: number, h: number) => Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * h;

type Siklus = { k: "dimas" | "rt" | "ijah" | "kambing"; g: "jalan" | "lari"; fps: number };
type Tokoh = { n: NamaSprite; p: Vec3; arah?: number; g?: Gerak; bayangan?: boolean; cyc?: Siklus } | null;

/* ---------------------------------------------------------------- DIMAS */
const lompatDimas = (f: number): { p: Vec3; n: NamaSprite } => {
  // lompat superman dari gang menembus celah pagar ke kubangan (lambat di udara)
  const a: Vec3 = [-13.2, 0.06, -1.0], b = MENDARAT;
  if (f < 748) return { p: a, n: f < 745 ? "dimas_nyelam1" : "dimas_nyelam2" };
  if (f < 754) return { p: a, n: "dimas_nyelam3" };
  const k = Math.min(1, (f - 754) / (M.mendarat - 754));
  const p = lerpV(a, b, k); p[1] = 0.25 + busur(k * 0.9 + 0.05, 0.95) * (1 - k * 0.3) - k * 0.15;
  const n = (k < 0.25 ? "dimas_nyelam4" : k < 0.6 ? "dimas_nyelam5" : k < 0.85 ? "dimas_nyelam6" : "dimas_nyelam7") as NamaSprite;
  return { p, n };
};
const dimasAt = (f: number): Tokoh => {
  const kubArah = Math.PI; // menghadap -z (ke kandang)
  if (f < L.nama) { // HOOK: kilas-maju lompatan yang sama
    if (f < M.mendarat0) { const k = f / M.mendarat0; const p = lerpV([-13.22, 0, -2.5], MENDARAT, k); p[1] = 1.0 - k * 0.85; return { n: k < 0.6 ? "dimas_nyelam6" : "dimas_nyelam7", p, arah: kubArah, bayangan: true }; }
    if (f < M.mendarat0 + 4) return { n: "dimas_nyelam8", p: MENDARAT, arah: kubArah };
    return { n: sekali("dimas_lumpur", 40, f, 3, 1, 4), p: MENDARAT, arah: kubArah };
  }
  if (f < 252) { const l = lintas([[153, 11.4, -0.8], [252, 15.5, -2.6]], f); return { n: siklus("dimas_jalan", f, 10), p: l.p, arah: l.arah, g: { bob: 0.02 }, cyc: { k: "dimas", g: "jalan", fps: 10 } }; }
  if (f < 280) return { n: f < 264 ? "dimas_putar2" : "dimas_putar1", p: [15.5, 0.06, -2.6], g: { napas: 1.5 } };
  if (f < L.kejar) return { n: "dimas_putar3", p: [15.5, 0.06, -2.6], g: { napas: 1.5, condong: -0.05 } };
  if (f < 434) { const l = lintas([[318, 15.0, -1.6], [322, 13.6, -0.6], [428, -7.6, 1.2], [441, -8.95, 5.0]], f); return { n: siklus("dimas_lari", f, 16), p: l.p, arah: l.arah, cyc: { k: "dimas", g: "lari", fps: 16 } }; }
  if (f < 460) { const l = lintas([[434, -8.3, 4.1], [441, -8.95, 5.0], [456, -8.6, 4.55]], f); return { n: sekali("dimas_tabrak", 434, f, 12), p: l.p, arah: Math.atan2(-1.35, 2.0) }; }
  if (f < 598) return { n: "dimas_tabrak8", p: [-8.6, 0.06, 4.55], arah: Math.atan2(-1.35, 2.0), bayangan: false };
  if (f < M.dimasMasuk) { const l = lintas([[598, -8.6, 4.55], [M.dimasMasuk, PINTU_AYAM[0], PINTU_AYAM[2] + 0.15]], f); return { n: siklus("dimas_lari", f, 16), p: l.p, arah: l.arah, cyc: { k: "dimas", g: "lari", fps: 16 } }; }
  if (f < M.keluar) return null; // di dalam kandang ayam
  if (f < 668) return { n: sekali("dimas_bulu", M.keluar, f, 9), p: [-10.6, 0.06, 4.45] };
  if (f < 736) { const l = lintas([[668, -10.6, 4.45], [690, -9.5, 2.9], [712, -11.0, -0.6], [736, -13.2, -1.0]], f); return { n: siklus("dimas_lari", f, 16), p: l.p, arah: l.arah, cyc: { k: "dimas", g: "lari", fps: 16 } }; }
  if (f < M.mendarat) { const j = lompatDimas(f); return { n: j.n, p: j.p, arah: kubArah, bayangan: true, g: { bayangan: true } }; }
  if (f < 834) return { n: "dimas_lumpur1", p: MENDARAT, arah: kubArah };
  if (f < L.ember) return { n: sekali("dimas_lumpur", 840, f, 2.2, 2, 5), p: MENDARAT, arah: kubArah };
  if (f < L.akhir) return { n: sekali("dimas_lumpur", L.ember, f, 1.2, 6, 7), p: MENDARAT, arah: kubArah };
  return { n: "dimas_lumpur8", p: MENDARAT, arah: kubArah };
};

/* ---------------------------------------------------------------- KAMBING */
const kambingAt = (f: number): Tokoh => {
  if (f < L.nama) { // hook: baru saja melompat ke samping, lalu berdiri sombong
    if (f < M.mendarat0) { const k = f / M.mendarat0; const p = lerpV([-12.9, 0.06, -5.1], [-11.7, 0.06, -5.5], k); p[1] += busur(k, 0.5); return { n: k < 0.5 ? "kambing_lumpur4" : "kambing_lumpur5", p, arah: Math.PI / 2 }; }
    return { n: f > 55 && f < 75 ? "kambing_pulang2" : "kambing_pulang1", p: [-11.7, 0.06, -5.5], arah: -Math.PI / 2, g: { napas: 1.5 } };
  }
  if (f < 232) return null;
  if (f < M.lompatPagar) { const l = lintas([[232, 27, 0.9], [275, 8, 1.0], [M.lompatPagar, -4.4, 2.1]], f); return { n: siklus("kambing_lari", f, 16), p: l.p, arah: l.arah, cyc: { k: "kambing", g: "lari", fps: 16 } }; }
  if (f < 400) { const k = (f - M.lompatPagar) / 16; const p = lerpV([-4.4, 0.06, 2.1], [-5.2, 0.06, 4.3], k); p[1] += busur(k, 1.25); return { n: (k < 0.3 ? "kambing_lumpur3" : k < 0.7 ? "kambing_lumpur4" : "kambing_lumpur5") as NamaSprite, p, arah: Math.atan2(-0.8, 2.2) }; }
  if (f < M.kbMasuk) { const l = lintas([[400, -5.2, 4.3], [440, -6.6, 6.4], [560, -9.6, 6.7], [M.kbMasuk, PINTU_AYAM[0], PINTU_AYAM[2]]], f); return { n: f < 440 || f > 560 ? siklus("kambing_lari", f, 14) : siklus("kambing_jalan", f, 8), p: l.p, arah: l.arah, cyc: f < 440 || f > 560 ? { k: "kambing", g: "lari", fps: 14 } : undefined }; }
  if (f < M.kbKeluar) return null; // di dalam kandang ayam
  if (f < 702) { const l = lintas([[M.kbKeluar, PINTU_AYAM[0], PINTU_AYAM[2]], [650, -9.5, 2.9], [672, -10.6, -0.8], [688, -13.2, -2.6], [702, -12.9, -5.1]], f); return { n: siklus("kambing_lari", f, 16), p: l.p, arah: l.arah, cyc: { k: "kambing", g: "lari", fps: 16 } }; }
  if (f < M.geser) return { n: f > 686 && f < 700 ? "kambing_lumpur1" : f > 770 ? "kambing_pulang1" : siklus("kambing_jalan", f, 3, 2), p: [-12.9, 0.06, -5.1], arah: Math.PI / 2, g: { napas: 1.4 } };
  if (f < 806) { const k = (f - M.geser) / 14; const p = lerpV([-12.9, 0.06, -5.1], [-11.7, 0.06, -5.5], k); p[1] += busur(k, 0.45); return { n: (k < 0.5 ? "kambing_lumpur4" : "kambing_lumpur5") as NamaSprite, p, arah: Math.PI / 2 }; }
  if (f < M.pulang) return { n: f > 1000 && f < 1010 ? "kambing_pulang2" : "kambing_pulang1", p: [-11.7, 0.06, -5.5], arah: f > 990 ? Math.PI / 2 + 0.6 : -Math.PI / 2, g: { napas: 1.5 } };
  if (f < 1062) { const l = lintas([[M.pulang, -11.7, -5.5], [1040, -15.2, -6.0], [1062, -15.0, -7.25]], f); return { n: siklus("kambing_pulang", f, 9), p: l.p, arah: l.arah }; }
  if (f < 1150) return { n: "kambing_pulang1", p: [-15.0, 0.06, -7.25], arah: Math.PI / 2 };
  if (f < M.makan) return { n: sekali("kambing_makan", 1150, f, 6, 1, 2), p: [-15.0, 0.06, -7.25], arah: Math.PI / 2 };
  return { n: f > 1290 ? "kambing_makan8" : ulangDari("kambing_makan", f, 7, 3, 7), p: [-15.0, 0.06, -7.25], arah: Math.PI / 2 };
};

/* ---------------------------------------------------------------- PAK RT */
const RT_LUMPUR: Vec3 = [-12.6, 0.03, -3.75];
const rtAt = (f: number): Tokoh => {
  if (f >= L.nama && f < L.kejar) {
    const p: Vec3 = [18.3, 0.06, -4.4];
    if (f < 196) return { n: ulangDari("rt_umumkan", f, 6, 1, 3), p, arah: -Math.PI / 2 };
    if (f < 262) return { n: ulangDari("rt_umumkan", f, 4, 5, 6), p, arah: -Math.PI / 2 };
    return { n: ulangDari("rt_umumkan", f, 3, 7, 8), p, arah: -Math.PI / 2 };
  }
  if (f < L.rt) return null;
  if (f < M.pleset) { const l = lintas([[L.rt, -5.6, -0.9], [868, -12.4, -1.5], [M.pleset, -12.9, -2.9]], f); return { n: siklus("rt_lari", f, 14), p: l.p, arah: l.arah, cyc: { k: "rt", g: "lari", fps: 14 } }; }
  if (f < M.rtNyemplung) { const k = (f - M.pleset) / (M.rtNyemplung - M.pleset); const p = lerpV([-12.9, 0.06, -2.9], RT_LUMPUR, k); p[1] += busur(k, 0.5); return { n: sekali("rt_terpeleset", M.pleset, f, 14, 2, 5), p, arah: Math.PI }; }
  if (f < 905) return { n: "rt_terpeleset6", p: RT_LUMPUR, arah: Math.PI };
  if (f < 1100) return { n: sekali("rt_lumpur", 905, f, 2.4, 1, 6), p: RT_LUMPUR };
  return { n: ulangDari("rt_lumpur", f, 2, 7, 8), p: RT_LUMPUR };
};

/* ---------------------------------------------------------------- BU IJAH */
const IJAH_GAP: Vec3 = [-13.7, 0.06, -3.2];
const ijahAt = (f: number): Tokoh => {
  if (f >= 500 && f < L.ayam + 40) {
    if (f < M.ijahKaget) { const l = lintas([[500, -6.2, 5.0], [M.ijahKaget, -7.2, 4.1]], f); return { n: siklus("ijah_jalan", f, 9), p: l.p, arah: l.arah, cyc: { k: "ijah", g: "jalan", fps: 9 } }; }
    return { n: f < M.ijahKaget + 6 ? "ijah_kaget3" : ulangDari("ijah_kaget", f, 5, 5, 6), p: [-7.2, 0.06, 4.1] };
  }
  if (f < L.ember) return null;
  if (f < M.ember) { const l = lintas([[L.ember, -10.0, -1.2], [966, -12.9, -2.4], [M.ember, IJAH_GAP[0], IJAH_GAP[2]]], f); return { n: siklus("ijah_jalan", f, 10), p: l.p, arah: l.arah, cyc: { k: "ijah", g: "jalan", fps: 10 } }; }
  if (f < L.akhir) return { n: ulangDari("ijah_ember", f, f < 1060 ? 10 : 5, 1, 8), p: IJAH_GAP, arah: -Math.PI / 2 };
  return { n: siklus("ijah_tertawa", f - L.akhir, 7), p: IJAH_GAP, arah: -Math.PI / 2 };
};

/* ---------------------------------------------------------------- AYAM: 3 di dalam kandang, 2 di luar */
const AYAM: { p: Vec3; ke: Vec3; t0: number }[] = [
  { p: [-11.7, 0.12, 5.9], ke: [-13.6, 0.06, 4.0], t0: 590 },
  { p: [-11.0, 0.12, 6.1], ke: [-12.4, 0.06, 7.6], t0: 594 },
  { p: [-11.4, 0.12, 5.5], ke: [-9.0, 0.06, 4.0], t0: 598 },
  { p: [-12.7, 0.06, 4.7], ke: [-14.2, 0.06, 5.6], t0: 626 },
  { p: [-9.8, 0.06, 5.6], ke: [-8.0, 0.06, 6.6], t0: 628 },
];
const ayamAt = (i: number, f: number): Tokoh => {
  const a = AYAM[i];
  if (f < a.t0) return { n: ulangDari("ayam_patuk", f + i * 9, 6, i % 2 ? 1 : 4, i % 2 ? 3 : 6), p: a.p, arah: i % 2 ? 1.2 : -1.2, g: { skala: 0.9 + (i % 3) * 0.06 } };
  const k = Math.min(1, (f - a.t0) / 34);
  const p = lerpV(a.p, a.ke, k); p[1] += busur(k, 1.4 + (i % 2) * 0.5);
  if (k < 1) return { n: sekali("ayam_terbang", a.t0, f, 14, 2, 7), p, arah: Math.atan2(a.ke[0] - a.p[0], a.ke[2] - a.p[2]), g: { skala: 0.95 } };
  return { n: ulangDari("ayam_patuk", f + i * 5, 7, 1, 6), p: a.ke, arah: i % 2 ? 1.2 : -1.2, g: { skala: 0.92 } };
};

/* ---------------------------------------------------------------- NASI KOTAK */
const nasiAt = (f: number): { p: Vec3; rot: Vec3; buka: number; sisa: number } | null => {
  if (f < L.rt) return { p: [MEJA[0], 0.74, MEJA[2]], rot: [0, 0.3, 0], buka: 0, sisa: 1 };
  if (f < M.kotakTerbang) { const r = rtAt(f); if (!r) return null; return { p: [r.p[0] + 0.05, 0.92, r.p[2] + 0.18], rot: [0, f * 0.1, 0], buka: 0, sisa: 1 }; }
  if (f < M.kotakJatuh) { const k = (f - M.kotakTerbang) / (M.kotakJatuh - M.kotakTerbang); const p = lerpV([-12.9, 1.0, -3.1], KOTAK_JATUH, k); p[1] = 1.0 + (0.03 - 1.0) * k + busur(k, 2.4); return { p, rot: [k * 7, k * 4, k * 3], buka: 0, sisa: 1 }; }
  return { p: KOTAK_JATUH, rot: [0, 2.6, 0], buka: smooth((f - M.kotakJatuh) / 6), sisa: 1 - smooth((f - M.makan) / 90) };
};

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
type Shot = { from: number; keys?: number[][]; kejar?: boolean };
const SHOTS: Shot[] = [
  // A hook: rendah dari sisi kubangan -> lumpur muncrat -> crane & terbang ke pos ronda
  { from: 0, keys: [[0, -15.2, 1.25, -6.2, -12.8, 0.9, -2.7, 46, -8], [24, -15.2, 1.2, -6.2, -12.7, 0.45, -4.9, 50, -2], [80, -15.2, 1.25, -6.2, -12.5, 0.45, -5.0, 52, 0], [112, -14.4, 2.6, -6.0, -12.5, 0.4, -4.9, 50, 0], [152, 3, 5.5, -1.2, 15.5, 1.6, -3.5, 42, 10]] },
  // B pos ronda: Dimas jalan, Pak RT meniup peluit, kambing melesat, nasi kotak
  { from: 153, keys: [[153, 9.0, 2.6, 1.6, 12.4, 1.1, -1.2, 44, 4], [188, 11.8, 1.6, 2.4, 13.1, 1.0, -1.5, 40, 0], [218, 15.0, 1.6, 0.6, 17.6, 1.0, -3.6, 42, 0], [248, 14.6, 1.6, 2.6, 17.0, 0.8, -0.8, 46, -4], [285, 15.0, 1.5, 0.9, 16.2, 0.95, -2.9, 42, 0], [317, 15.0, 1.5, 1.0, 16.2, 0.9, -2.9, 40, 0]] },
  // C kejar-kejaran: kamera ikut di sisi gang
  { from: 318, kejar: true },
  // D jemuran: tabrak tiang, cucian menimbun, Bu Ijah kaget
  { from: 434, keys: [[434, -5.0, 2.0, 1.6, -8.7, 0.9, 4.9, 42, 0], [500, -5.2, 1.9, 1.8, -8.4, 0.5, 4.5, 38, 0], [522, -5.0, 2.0, 1.6, -7.6, 0.9, 4.3, 40, 0], [545, -5.0, 2.0, 1.7, -7.6, 0.9, 4.3, 38, 0]] },
  // E kandang ayam: ayam meledak keluar, Dimas masuk & keluar penuh bulu
  { from: 546, keys: [[546, -8.0, 1.9, 2.2, -10.8, 0.8, 5.6, 42, 0], [600, -8.3, 2.6, 1.6, -11.0, 1.3, 5.6, 46, 0], [636, -8.6, 1.7, 2.6, -10.7, 0.9, 4.6, 40, 0], [664, -8.7, 1.7, 2.4, -10.6, 0.9, 4.4, 40, 0], [675, -8.8, 1.7, 2.3, -10.6, 0.9, 4.2, 40, 0]] },
  // F kubangan: terpojok -> lompat superman (lambat) -> kambing geser -> mendarat
  { from: 676, keys: [[676, -14.6, 1.6, -6.1, -12.9, 0.6, -3.4, 44, -4], [702, -15.0, 1.3, -6.2, -12.8, 0.6, -4.6, 42, 0], [740, -15.2, 1.25, -6.2, -13.3, 0.9, -2.6, 44, 0], [770, -15.2, 1.25, -6.2, -13.0, 0.9, -3.2, 46, 0], [810, -15.2, 1.3, -6.2, -12.6, 0.5, -4.8, 46, 0], [833, -15.1, 1.35, -6.1, -12.6, 0.5, -4.8, 46, 0]] },
  // G Pak RT lari, kepleset, nyemplung; nasi kotak terlempar ke kandang
  { from: 834, keys: [[834, -15.2, 1.5, -5.5, -11.6, 1.0, -1.4, 40, 0], [880, -15.2, 1.3, -5.5, -12.9, 0.8, -3.0, 40, 0], [905, -15.2, 1.5, -5.6, -12.9, 0.6, -4.1, 46, 0], [943, -15.3, 1.6, -5.7, -12.9, 0.6, -4.0, 46, 0]] },
  // H Bu Ijah menggoyang ember -> kambing pulang sendiri
  { from: 944, keys: [[944, -15.6, 1.6, -4.6, -11.0, 1.1, -1.6, 44, 0], [976, -15.6, 1.55, -4.5, -13.5, 1.0, -3.0, 42, 0], [1012, -15.5, 1.55, -4.5, -13.4, 0.95, -3.3, 42, 0]] },
  { from: 1013, keys: [[1013, -11.0, 1.6, -5.8, -12.6, 0.6, -5.4, 46, 0], [1059, -11.6, 1.7, -5.2, -15.0, 0.6, -6.9, 42, 0]] },
  // I papan tulisan di kandang
  { from: 1060, keys: [[1060, -13.2, 2.7, -3.8, -13.7, 1.2, -6.35, 44, 0], [1140, -13.3, 2.55, -4.1, -13.7, 1.3, -6.35, 40, 0], [1175, -13.4, 2.4, -4.3, -14.1, 0.8, -6.7, 42, 0]] },
  // J kambing makan nasi kotak -> mundur: Dimas & Pak RT berlumur lumpur, Bu Ijah tertawa
  { from: 1176, keys: [[1176, -14.7, 1.0, -4.9, -14.75, 0.4, -7.2, 34, 0], [1236, -14.6, 1.05, -4.7, -14.75, 0.4, -7.2, 32, 0], [1272, -12.4, 1.7, -1.6, -13.3, 0.6, -4.7, 42, 0], [1326, -10.9, 4.0, 0.6, -13.4, 0.6, -5.1, 46, 0]] },
];
const shotOf = (f: number) => { let k = 0; SHOTS.forEach((x, i) => { if (f >= x.from) k = i; }); return k; };
const camAt = (f: number) => {
  const s = SHOTS[shotOf(f)];
  if (s.kejar) {
    const d = dimasAt(f)!.p, g = kambingAt(f)?.p ?? d;
    const mx = (d[0] * 0.6 + g[0] * 0.4), mz = (d[2] * 0.6 + g[2] * 0.4);
    const k = (f - 318) / 116;
    return { pos: [d[0] + 3.4 - k * 1.2, 1.6 + k * 0.3, -2.5] as Vec3, look: [mx - 1.2, 0.9, mz + 0.6] as Vec3, fov: 44, roll: -6 + k * 6 };
  }
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(s.keys!, f);
  return { pos: [px, py, pz] as Vec3, look: [lx, ly, lz] as Vec3, fov, roll };
};
/* ---------------------------------------------------------------- tampak 8 arah + belok mulus */
// siklus jalan/lari punya tampak samping (bawaan), depan & belakang (lembar baru); saat tampak berganti
// (mis. samping -> belakang, kiri -> kanan) diselipkan 5 frame tampak 3/4 dari lembar "putar" 8 arah.
const ADA: Record<string, Record<string, boolean>> = { dimas: { jalan: true, lari: true }, rt: { jalan: false, lari: true }, ijah: { jalan: true, lari: false }, kambing: { jalan: false, lari: true } };
const N_SIKLUS: Record<string, number> = { ijah_jalan_belakang: 6 };
const normA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const relKamera = (t: NonNullable<Tokoh>, cam: Vec3) => normA((t.arah ?? 0) - Math.atan2(cam[0] - t.p[0], cam[2] - t.p[2]));
const labelTampak = (rel: number, cyc: Siklus) => {
  const c = Math.cos(rel);
  if (ADA[cyc.k][cyc.g] && c > 0.72) return "depan";
  if (ADA[cyc.k][cyc.g] && c < -0.72) return "belakang";
  return Math.sin(rel) >= 0 ? "kanan" : "kiri";
};
const putarIdx = (rel: number) => (((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8) + 1;
const TRANSISI = 5;
const tampak = (fn: (f: number) => Tokoh, f: number): Tokoh => {
  const t = fn(f);
  if (!t || !t.cyc || t.arah === undefined) return t;
  const rel = relKamera(t, camAt(f).pos);
  const lab = labelTampak(rel, t.cyc);
  for (let k = 1; k <= TRANSISI; k++) {
    const fk = f - k;
    if (fk < 0 || shotOf(fk) !== shotOf(f)) break;
    const tk = fn(fk);
    if (!tk || !tk.cyc || tk.arah === undefined) break;
    if (labelTampak(relKamera(tk, camAt(fk).pos), tk.cyc) !== lab) return { ...t, n: `${t.cyc.k}_putar${putarIdx(rel)}` as NamaSprite, arah: undefined, g: { ...t.g, bob: 0.03 } };
  }
  if (lab === "depan" || lab === "belakang") { const nm = `${t.cyc.k}_${t.cyc.g}_${lab}`; return { ...t, n: siklus(nm, f, t.cyc.fps, N_SIKLUS[nm] ?? 8), arah: undefined }; }
  return t;
};
/** guncangan hanya saat benturan */
const shakeAt = (f: number): Vec3 => {
  let x = 0, y = 0;
  for (const [t0, amp] of [[M.mendarat0, 0.09], [M.tabrak, 0.07], [M.mendarat, 0.1], [M.rtNyemplung, 0.08], [M.kotakJatuh, 0.03]] as const) {
    const d = f - t0;
    if (d < 0 || d > 14) continue;
    const e = amp * Math.exp(-d / 3.4);
    x += Math.sin(d * 2.7) * e; y += Math.cos(d * 3.3) * e;
  }
  return [x, y, 0];
};

/* ---------------------------------------------------------------- grading per babak */
const MOOD = (f: number) => {
  const hook = f < L.nama ? 1 : 0;
  const lucu = smooth((f - L.ember) / 30);
  return {
    sunI: 4.1, hemi: 0.95,
    fog: new THREE.Color("#f2cfa0"),
    grade: hook ? { shadows: "#4a3870", highlights: "#ffc09a", amount: 0.3 } : lucu > 0.5 ? { shadows: "#4a4060", highlights: "#ffcf8a", amount: 0.26 } : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.22 },
    exposure: 1.1,
  };
};

const DIPAKAI = SEMUA_SPRITE.filter((n) => /^(dimas_(jalan|lari|ekspresi|nyelam|lumpur|tabrak|bulu|putar|jalan_depan|jalan_belakang|lari_depan|lari_belakang)|rt_(umumkan|lari|terpeleset|lumpur|putar|lari_depan|lari_belakang)|ijah_(jalan|kaget|ember|tertawa|putar|jalan_depan|jalan_belakang)|kambing_(lari|jalan|lumpur|pulang|makan|putar|lari_depan|lari_belakang)|ayam_(patuk|terbang))\d$/.test(n));

const teksLed = (f: number) => (Math.floor(f / 45) % 2 ? "HADIAH:\nNASI KOTAK" : "DICARI:\nKAMBING");

/* ---------------------------------------------------------------- adegan */
const Adegan: React.FC<{ f: number; fv: number }> = ({ f, fv }) => {
  const cam = camAt(f);
  const fp = toDesign(Math.max(0, fv - 1));
  const blurPrev = fv > 0 && shotOf(fp) === shotOf(f) ? (() => { const c = camAt(fp), sh = shakeAt(fp); return { prev: { pos: [c.pos[0] + sh[0], c.pos[1] + sh[1], c.pos[2]] as Vec3, look: [c.look[0] + sh[0] * 0.5, c.look[1] + sh[1] * 0.5, c.look[2]] as Vec3, fov: c.fov, roll: c.roll }, shutter: 0.5 }; })() : null;
  const env = useSkyEnv(SUN_DIR);
  const sky = useMemo(() => skyMat(4.0, SUN_DIR), []);
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(...cam.look); target.updateMatrixWorld();
  const mood = MOOD(f);
  const tokoh: Tokoh[] = [tampak(dimasAt, f), tampak(kambingAt, f), tampak(rtAt, f), tampak(ijahAt, f), ...AYAM.map((_, i) => ayamAt(i, f))];
  const cucianK = f >= M.cucian ? Math.min(1, (f - M.cucian) / 34) : 0;
  const nasi = nasiAt(f);
  const getarAyam = f >= M.kbMasuk && f < M.kbKeluar + 6 ? 0.5 : f >= M.dimasMasuk && f < M.keluar ? 1 : 0;

  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[mood.fog.getStyle(), 0.006]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", mood.hemi]} />
      <primitive object={target} />
      <directionalLight position={[cam.look[0] + SUN_DIR[0] * 50, cam.look[1] + SUN_DIR[1] * 50, cam.look[2] + SUN_DIR[2] * 50]} target={target} intensity={mood.sunI} color="#ffc98c" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={140} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={4} />
      <mesh material={sky} scale={600}><sphereGeometry args={[1, 32, 16]} /></mesh>
      <Kampung f={f} gerbang={1} lampu={() => 0.4} disko={0} teksLed={teksLed(f)} kertas={false} cucian={cucianK > 0 ? { k: cucianK, ke: [-8.6, 0, 4.55] } : undefined} />

      {/* ---- properti cerita */}
      <KandangAyam p={KANDANG_AYAM} f={f} getar={getarAyam} />
      <PapanTulisan p={PAPAN} f={f} teks={["KALAU KABUR,", "PANGGIL PAKAI", "EMBER"]} lebar={1.3} tinggi={0.62} ayun={1} />
      <MejaKecil p={MEJA} />
      {nasi && <NasiKotak p={nasi.p} rot={nasi.rot} buka={nasi.buka} sisa={nasi.sisa} s={f >= L.rt && f < M.kotakJatuh ? 1.3 : 1.15} />}
      {f > 1215 && <ButirNasi p={[KOTAK_JATUH[0] - 0.1, 0.03, KOTAK_JATUH[2]]} n={Math.min(40, Math.floor((f - 1215) / 2))} />}

      {/* ---- tokoh */}
      {tokoh.map((t, i) => t && <Sprite key={i} n={t.n} position={t.p} f={f} arah={t.arah} hadap={1} gerak={t.g} bayangan={t.bayangan ?? true} />)}

      {/* ---- efek: lumpur muncrat (hook, Dimas, Pak RT) */}
      {[M.mendarat0, M.mendarat].map((t0, i) => f >= t0 - 1 && f < t0 + 70 && (
        <group key={i}>
          <Percik f={f} t0={t0} at={[MENDARAT[0], 0.06, MENDARAT[2]]} n={80} power={3.6} seed={21 + i} warna="#6a4a2a" dur={1.1} />
          <Kepulan f={f} t0={t0} t1={t0 + 6} at={[MENDARAT[0], 0.2, MENDARAT[2]]} warna="#8a6a4a" ukuran={1.0} naik={0.4} laju={14} opac={0.45} seed={3 + i} />
        </group>
      ))}
      {f >= M.rtNyemplung - 1 && f < M.rtNyemplung + 70 && <Percik f={f} t0={M.rtNyemplung} at={[RT_LUMPUR[0], 0.06, RT_LUMPUR[2]]} n={70} power={3.2} seed={31} warna="#6a4a2a" dur={1.0} />}
      {/* tabrak tiang: debu + cucian */}
      {f >= M.tabrak && f < M.tabrak + 60 && <Debu f={f} t0={M.tabrak} at={[TIANG_JEMURAN[0], 0, TIANG_JEMURAN[2] - 0.3]} n={10} size={1.1} color="#d8c098" seed={4} />}
      {/* kambing lompat pagar: debu mendarat */}
      {f >= 398 && f < 450 && <Debu f={f} t0={398} at={[-5.2, 0, 4.3]} n={8} size={1.0} color="#d8c098" seed={8} />}
      {/* kandang ayam: bulu meledak dua kali */}
      {f >= M.ayam && <Bulu f={f} t0={M.ayam} at={[PINTU_AYAM[0] - 0.3, 0.7, PINTU_AYAM[2] + 0.4]} n={40} seed={5} warna="#c8803a" />}
      {f >= M.dimasMasuk && <Bulu f={f} t0={M.dimasMasuk + 2} at={[KANDANG_AYAM[0], 0.9, KANDANG_AYAM[2] - 0.4]} n={70} seed={6} />}
      {f >= M.dimasMasuk && f < 700 && <Kepulan f={f} t0={M.dimasMasuk} t1={M.keluar} at={[KANDANG_AYAM[0], 0.6, KANDANG_AYAM[2]]} warna="#d8c098" ukuran={0.7} naik={0.5} laju={10} opac={0.4} seed={9} />}
      {/* nasi kotak mendarat di kandang */}
      {f >= M.kotakJatuh && f < M.kotakJatuh + 50 && <Debu f={f} t0={M.kotakJatuh} at={KOTAK_JATUH} n={6} size={0.6} color="#d8c098" seed={12} />}

      <CinePost look={{
        exposure: mood.exposure, env: 0.55, envMap: env, ao: 1.6, aoRadius: 1.1, bloom: 0.3,
        dof: { focus: cam.look, range: cam.fov < 33 ? 2.2 : cam.fov > 44 ? 30 : 9, blur: cam.fov < 33 ? 4.0 : 2.4 },
        vignette: { offset: 0.32, darkness: 0.4 }, grade: mood.grade, blur: blurPrev,
      }} />
    </>
  );
};

const SUBS = buildSubs(T, ["lumpur", "kambing.", "kambingnya.", "nasi", "pagar.", "jemuran,", "cucian", "ayam.", "bulu.", "kubangan.", "nyemplung.", "ember.", "duluan."]);

const AkhirKartu: React.FC<{ f: number }> = ({ f }) => {
  const o = smooth((f - 1290) / 12);
  if (o <= 0) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 190, textAlign: "center", fontFamily, fontSize: 40, color: "#fff", opacity: o, textShadow: "0 3px 10px rgba(0,0,0,0.6)" }}>Cerita rekaan</div>;
};

export const KambingKabur: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const fv = useCurrentFrame();
  const siap = useMuatSprite(DIPAKAI);
  const f = toDesign(fv);
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 38, near: 0.05, far: 1400, position: [12, 1.4, 1.9] }} gl={{ antialias: false }}>
        {siap && <Adegan f={f} fv={fv} />}
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <AkhirKartu f={f} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile("audio/kambing_kabur.wav")} />}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- pratinjau: frame terpilih per adegan */
export const KK_PICKS = [4, 22, 90, 175, 210, 245, 295, 350, 390, 441, 470, 525, 595, 620, 650, 700, 770, 806, 870, 900, 990, 1030, 1110, 1200, 1250, 1310];
export const PratinjauKambingKabur: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {KK_PICKS.map((p, i) => (
        <Sequence key={i} from={i - p} durationInFrames={p + 1} layout="none">
          {f === i && <KambingKabur withAudio={false} />}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
