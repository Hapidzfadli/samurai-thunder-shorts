/* ================================================================== */
/* "DIMAS GENTENG" (fiksi komedi) — gaya acuan "Tank Doormat":         */
/* frame 0 in medias res (menara air menyembur ke Pak RT), satu dunia  */
/* kampung, kamera terbang menembus jendela & mengikuti sinyal di      */
/* kabel, tiap percobaan = aksi Dimas -> akibat fisik (lumpur, lampu,  */
/* toa + bulu, air), gag teks diegetik (papan LED, kertas sandi,       */
/* "DIMAS GENTENG"), subtitle pop per kata, grading per babak.         */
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
import { Debu, FPS, Kapsul, SUN_DIR, SubtitlePop, buildSubs, fontFamily, makeToDesign, skyMat, smooth, spline, useSkyEnv, type Soldier, type Timing } from "../uji-acuan/kit";
import { SEMUA_SPRITE, Sprite, siklus, useMuatSprite, type Gerak, type NamaSprite } from "./sprite";
import { DIMAS } from "./cast";

import { Kabel, Kamar, Kampung, POS, TIANG_LISTRIK, kurvaKabel, ujungIsolator } from "./dunia";
import { AirSembur, Bulu, Cincin, Denyut, Kepulan, Percik } from "./efek";
import TIMING from "./data/timing.json";

const T = TIMING as Timing;
export const DIMAS_GENTENG_FRAMES: number = T.total;
const toDesign = makeToDesign(T);

/* ---------------------------------------------------------------- babak & momen (frame, dari kata narasi) */
const L = { hook: 0, nama: 150, target: 260, c1: 380, c2: 550, c3: 700, c4: 860, nyerah: 1050, ketik: 1212, akhir: 1350 };
const M = {
  sembur0: 0, sembur0End: 120, // hook: menara sudah menyembur sejak frame 0
  krek: 168, kacamata: 205,
  ketik1: 390, denyut1: 440, gerbang: 478, lompat: 512,
  wajan: 556, disko0: 636, disko1: 700,
  buka: 768, toa: 800,
  enter: 916, denyut4: 930, pompa: 966, sembur4: 976, sembur4End: 1045,
  kertas: 1150, ketikLed: 1240, genteng: 1318, end: 1500,
};

/* ---------------------------------------------------------------- jalur sinyal di kabel */
const KELUAR: Vec3 = [0.9, 5.8, -5.5];
const DROP_KANDANG: Vec3 = [-16.1, 1.45, -6.55];
const DROP_POMPA: Vec3 = [14.6, 0.95, 7.0];
const gabung = (...seg: THREE.Vector3[][]) => seg.flatMap((s, i) => (i ? s.slice(1) : s));
const JALUR1 = gabung(kurvaKabel(KELUAR, ujungIsolator(TIANG_LISTRIK[0], 0.7), 0.4), kurvaKabel(ujungIsolator(TIANG_LISTRIK[0], 0.7), ujungIsolator(TIANG_LISTRIK[1], 0.7), 0.55), kurvaKabel(ujungIsolator(TIANG_LISTRIK[1], 0.7), DROP_KANDANG, 0.8));
const JALUR4 = gabung(kurvaKabel(KELUAR, ujungIsolator(TIANG_LISTRIK[2], -0.7), 0.4), kurvaKabel(ujungIsolator(TIANG_LISTRIK[2], -0.7), ujungIsolator(TIANG_LISTRIK[3], -0.7), 0.6), kurvaKabel(ujungIsolator(TIANG_LISTRIK[3], -0.7), DROP_POMPA, 1.0));
const DUR_DENYUT = 38;
const titikJalur = (pts: THREE.Vector3[], k: number) => new THREE.CatmullRomCurve3(pts).getPointAt(Math.max(0, Math.min(1, k)));

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
const JD = POS.jendela;
const SHOTS: { from: number; keys?: number[][]; ikut?: { pts: THREE.Vector3[]; t0: number; off: Vec3; dunia?: boolean }; jalan?: boolean }[] = [
  { from: 0, keys: [[0, 12.4, 0.9, 1.6, 14.8, 1.0, 4.5, 44, -9], [30, 12.5, 1.0, 1.4, 14.9, 1.2, 4.6, 44, -5], [58, 12.6, 1.6, 1.1, 14.9, 2.2, 5.0, 46, -2]] },
  { from: 59, keys: [[59, 8, 4.6, 1.2, 2, 5.0, -5.4, 40, 10], [104, 1.6, 5.15, -2.0, JD[0], 4.95, JD[2], 34, 0]] },
  { from: 105, keys: [[105, 17.2, 2.5, 0.6, POS.layarLed[0], 2.05, POS.layarLed[2], 34, -8], [148, 18.6, 2.2, -0.8, POS.layarLed[0], 2.05, POS.layarLed[2], 30, 0]] },
  // L2 nama: terbang masuk lewat jendela ke Dimas di meja
  { from: 149, keys: [[149, 0.3, 5.15, -1.6, 0, 5.0, -6, 42, 0], [178, 0.05, 5.05, -5.3, 0.1, 4.75, -9, 40, 0], [215, 0.9, 4.95, -7.5, 0.2, 4.7, -10.35, 40, 0], [255, 1.0, 4.9, -7.8, 0.2, 4.7, -10.35, 38, 0]] },
  // L3 target: dari balik bahu ke jendela, lalu keluar menuju papan LED
  { from: 256, keys: [[256, 1.25, 4.95, -7.7, 0.2, 4.65, -10.35, 40, 0], [298, 0.45, 5.0, -6.9, 0.2, 4.7, -10.35, 44, 0]] },
  { from: 299, keys: [[299, 0.1, 5.0, -6.4, 0.5, 4.6, 0, 46, 0], [318, 0.2, 4.9, -4.2, 6, 3.6, -1, 46, -6], [348, 11, 3.4, -0.4, POS.layarLed[0], 2.2, POS.layarLed[2], 40, -10], [375, 18.2, 2.2, -0.9, POS.layarLed[0], 2.05, POS.layarLed[2], 30, 0]] },
  // L4 percobaan 1: ketik ngebut (keyboard berasap) -> ikut denyut di kabel -> gerbang kandang & kambing ke lumpur
  { from: 376, keys: [[376, 1.4, 4.75, -7.5, 0.2, 4.5, -10.5, 42, 0], [438, 1.1, 4.65, -7.9, 0.2, 4.45, -10.5, 38, 0]] },
  { from: 439, ikut: { pts: JALUR1, t0: M.denyut1, off: [1.0, 1.1, 3.3], dunia: true } },
  { from: 478, keys: [[478, -10.6, 1.7, -3.7, -15.0, 0.7, -6.4, 40, -6], [512, -10.4, 1.6, -3.6, -13.6, 0.5, -4.6, 40, 0], [548, -10.6, 1.7, -3.5, -13.4, 0.5, -4.3, 36, 0]] },
  // L5 percobaan 2: wajan antena -> lampu gang disko + Bu Ijah kaget
  { from: 549, keys: [[549, 1.4, 5.1, -7.3, 0.2, 5.1, -10.35, 42, 0], [612, 1.2, 5.05, -7.7, 0.2, 5.1, -10.35, 38, 0]] },
  { from: 613, keys: [[613, 1, 3.6, 0.4, -6, 3.2, 1.6, 44, 10], [650, -3.5, 2.8, 0.2, -7.6, 1.4, 4.4, 40, 6], [698, -4.6, 2.2, 0.6, -7.8, 1.3, 4.6, 36, 0]] },
  // L6 percobaan 3: teriak ke mikrofon -> toa pos ronda menggelegar, ayam beterbangan
  { from: 699, keys: [[699, 1.3, 5.0, -7.5, 0.2, 4.95, -10.35, 40, 0], [775, 1.0, 4.95, -8.0, 0.2, 4.95, -10.35, 36, 0]] },
  { from: 776, keys: [[776, 8, 3.6, 1.2, 15.9, 4.6, -7.5, 44, -10], [800, 11.2, 2.8, 0.8, 15.6, 3.2, -5.0, 42, 0], [850, 12.0, 2.4, 0.6, 15.6, 2.0, -4.0, 40, 4]] },
  // L7 percobaan 4: gebrak Enter -> getaran di kabel -> pompa & menara menyembur ke Pak RT
  { from: 851, keys: [[851, 1.5, 4.8, -7.5, 0.2, 4.55, -10.5, 42, 0], [915, 1.1, 4.7, -8.1, 0.2, 4.5, -10.5, 38, 0], [929, 1.15, 4.75, -8.0, 0.2, 4.5, -10.5, 40, 0]] },
  { from: 930, ikut: { pts: JALUR4, t0: M.denyut4, off: [-2.6, 1.0, -3.0] } },
  { from: 968, keys: [[968, 19.3, 2.7, 0.3, 14.9, 1.6, 5.6, 44, 8], [1000, 19.0, 2.5, 0.5, 14.8, 1.3, 4.75, 42, 4], [1048, 18.7, 2.4, 0.7, 14.75, 1.2, 4.55, 40, 0]] },
  // L8 menyerah: jalan lesu di gang yang berantakan -> kertas sandi
  { from: 1049, jalan: true },
  { from: 1149, keys: [[1149, 21.55, 1.2, -4.0, 21.6, 1.05, -4.9, 30, 0], [1180, 21.45, 1.15, -3.85, 21.6, 1.05, -4.9, 26, 0], [1210, 20.4, 1.5, -2.2, 21.2, 1.3, -4.0, 36, 0]] },
  // L9 mengetik bangga -> "DIMAS GENTENG"
  { from: 1211, keys: [[1211, 18.9, 1.8, -0.8, 21.0, 1.6, -4.4, 40, 0], [1300, 19.2, 1.9, -1.2, 20.8, 1.7, -4.5, 36, 0], [1318, 19.4, 2.0, -1.4, 20.7, 1.9, -4.8, 30, 0], [1348, 19.3, 2.0, -1.3, 20.7, 1.9, -4.8, 32, 0]] },
  // L10 satu kampung tertawa -> crane naik memperlihatkan kampung + kambing di genteng
  { from: 1349, keys: [[1349, 20.3, 1.6, 3.2, 20.4, 1.6, -3.0, 46, 0], [1420, 21.0, 4.2, 6.5, 19.6, 2.4, -4.6, 46, 0], [1500, 22.5, 10, 10.5, 18.6, 2.6, -5.5, 48, 0]] },
];
const shotOf = (f: number) => { let k = 0; SHOTS.forEach((x, i) => { if (f >= x.from) k = i; }); return k; };
const camAt = (f: number) => {
  const s = SHOTS[shotOf(f)];
  if (s.jalan) {
    const p = dimasAt(f)!.p, k = (f - 1049) / 100;
    return { pos: [p[0] + 0.9 - k * 0.4, 1.5, p[2] + 3.4] as Vec3, look: [p[0] + 0.15, 1.0, p[2]] as Vec3, fov: 40, roll: 0 };
  }
  if (s.ikut) {
    const k = (f - s.ikut.t0) / DUR_DENYUT;
    const head = titikJalur(s.ikut.pts, k), back = titikJalur(s.ikut.pts, k - 0.08), ahead = titikJalur(s.ikut.pts, k + 0.06);
    const dir = head.clone().sub(back).setY(0).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x);
    // dunia: kamera di sisi gang (offset dunia) agar tidak pernah masuk ke dalam rumah/atap
    const sisiGang = head.clone().addScaledVector(dir, -1.6).add(new THREE.Vector3(...(s.ikut.dunia ? s.ikut.off : ([0.6, 1.1, 3.3] as Vec3))));
    const belakang = head.clone().addScaledVector(dir, -3.9).addScaledVector(side, s.ikut.off[0] * 0.7).add(new THREE.Vector3(0, 1.3, 0));
    // awal jalur selalu dari sisi gang (tak masuk atap rumah Dimas), lalu baru pindah ke belakang denyut
    const pos = s.ikut.dunia ? sisiGang : sisiGang.lerp(belakang, smooth(k / 0.4));
    return { pos: [pos.x, pos.y, pos.z] as Vec3, look: [ahead.x, ahead.y - 0.2, ahead.z] as Vec3, fov: 46, roll: -8 + k * 12 };
  }
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(s.keys!, f);
  return { pos: [px, py, pz] as Vec3, look: [lx, ly, lz] as Vec3, fov, roll };
};
/** guncangan hanya saat benturan */
const shakeAt = (f: number): Vec3 => {
  let x = 0, y = 0;
  for (const [t0, amp] of [[6, 0.06], [M.lompat, 0.09], [M.buka, 0.03], [M.toa, 0.1], [M.enter, 0.06], [M.sembur4, 0.08], [M.genteng, 0.04]] as const) {
    const d = f - t0;
    if (d < 0 || d > 14) continue;
    const e = amp * Math.exp(-d / 3.4);
    x += Math.sin(d * 2.7) * e; y += Math.cos(d * 3.3) * e;
  }
  return [x, y, 0];
};

/* ---------------------------------------------------------------- mood / grading per babak */
const MOOD = (f: number) => {
  const kacau = f < 148 ? 1 : 0; // kilas-maju hook
  const lesu = smooth((f - 1050) / 20) * (1 - smooth((f - 1212) / 30));
  return {
    sunI: 4.1 - lesu * 0.8,
    hemi: 0.95 - lesu * 0.2,
    fog: new THREE.Color("#f2cfa0").lerp(new THREE.Color("#b8b8c8"), lesu * 0.7),
    grade: kacau ? { shadows: "#4a3870", highlights: "#ffc09a", amount: 0.3 } : lesu > 0.5 ? { shadows: "#3a4a6a", highlights: "#d8dce8", amount: 0.3 } : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.22 },
    exposure: 1.1 - lesu * 0.08,
  };
};

/* ---------------------------------------------------------------- tokoh per frame */
const ruang = POS.kamar;
const DUDUK: Vec3 = [0.2, ruang.y0 + 0.05, -10.35];
const lerpV = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dimasAt = (f: number): { s: Soldier; p: Vec3; r: number } | null => {
  const base = { ...DIMAS, blink: (Math.floor(f) % 97) > 92 };
  if (f < 148) return { s: { ...base, half: true, expr: "kaget", wave: 0.3, armL: 0.3 }, p: [0.1, ruang.y0 + 0.05, -6.1], r: 0 }; // mengintip dari jendela
  if (f < L.c1) {
    const krek = f >= M.krek && f < M.kacamata ? 0.6 + Math.sin(f * 1.4) * 0.08 : 0;
    const tunjuk = f >= 262 && f < 300 ? smooth((f - 262) / 8) : 0;
    return { s: { ...base, half: true, kacamata: f >= M.kacamata, expr: f >= M.kacamata ? "sombong" : "senang", wave: krek + tunjuk * 1.0, armL: krek, siku: krek ? 2.2 : undefined }, p: DUDUK, r: tunjuk ? Math.PI : 0 };
  }
  const ketik = (k: number) => ({ wave: 0.28 + Math.sin(f * 1.9) * 0.16 * k, armL: 0.28 + Math.sin(f * 1.9 + Math.PI) * 0.16 * k });
  if (f < L.c2) return { s: { ...base, half: true, expr: f > 470 ? "kaget" : "marah", ...ketik(f < 440 ? 1.6 : 0.3) }, p: DUDUK, r: 0 };
  if (f < L.c3) return { s: { ...base, half: true, expr: f > 640 ? "kaget" : "senang", wajan: Math.sin(f * 0.25) * 1.4, wave: 0.9, armL: 0.9, siku: 2.6 }, p: DUDUK, r: 0 };
  if (f < L.c4) { const teriak = f >= M.buka - 4 && f < M.buka + 16; return { s: { ...base, half: true, expr: f > 805 ? "kaget" : "marah", mic: true, wave: 0.75, siku: 2.76, mouth: teriak ? 1 : f < 760 ? 0 : 0.2 }, p: DUDUK, r: 0 }; }
  if (f < L.nyerah) { const angkat = f >= 880 && f < M.enter ? smooth((f - 880) / 10) : 0; return { s: { ...base, half: true, expr: f > 960 ? "kaget" : "marah", wave: 1.3 * angkat + (f >= M.enter && f < M.enter + 4 ? 0 : 0.25), armL: 0.25, mouth: f >= M.enter && f < M.enter + 10 ? 0.8 : 0 }, p: DUDUK, r: 0 }; }
  if (f < 1205) { const k = smooth((f - 1052) / 120); return { s: { ...base, kacamata: false, expr: f > 1160 ? "kaget" : "lesu", walk: f * 0.19 }, p: lerpV([2.0, 0.06, -1.0], [21.25, 0.06, -3.8], k), r: Math.PI / 2 }; }
  if (f < L.akhir) { const k = (f - 1205) / 10; return { s: { ...base, kacamata: false, expr: f >= M.genteng ? "kaget" : "senang", ...(f >= M.ketikLed && f < M.genteng ? { wave: 0.6 + Math.sin(f * 1.7) * 0.15, armL: 0.6 + Math.sin(f * 1.7 + 3) * 0.15 } : {}) }, p: [21.25, 0.06, -3.8 - Math.min(1, k) * 0.2], r: Math.PI }; }
  return { s: { ...base, kacamata: false, expr: "lesu", armL: 0.2 }, p: [21.2, 0.06, -3.6], r: 0.4 };
};
/** urutan sekali main: frame a..b (1-based) pada fps tertentu lalu tahan frame terakhir */
const sekali = (awalan: string, f0: number, f: number, fps: number, a = 1, b = 8) => `${awalan}${Math.min(b, a + Math.max(0, Math.floor(((f - f0) / 30) * fps)))}`;
const ulangDari = (awalan: string, f: number, fps: number, a: number, b: number) => `${awalan}${a + (Math.floor((f / 30) * fps) % (b - a + 1))}`;
/** pose & animasi sprite Dimas per beat (lembar pose + siklus 8 frame dari gambar pengguna) */
const spriteDimas = (f: number): { n: NamaSprite; p: Vec3; g: Gerak } => {
  const p = dimasAt(f)!.p, q: Vec3 = [p[0], p[1] - (f < L.nyerah ? 0.05 : 0), p[2]];
  if (f < 148) return { n: siklus("dimas_gigil", f, 9), p: q, g: {} };
  if (f < 205) return { n: ulangDari("dimas_lambaitunjuk", f, 7, 2, 4), p: q, g: {} };
  if (f < L.target) return { n: "dimas_tunjuk_bangga", p: q, g: { napas: 1.2 } };
  if (f < L.c1) return { n: f < 290 ? sekali("dimas_lambaitunjuk", L.target, f, 9, 5, 8) : ulangDari("dimas_lambaitunjuk", f, 5, 7, 8), p: q, g: {} };
  if (f < L.c2) return { n: siklus("dimas_ketik", f, f < 440 ? 16 : 6), p: [q[0], q[1] + 0.42, q[2]], g: { bayangan: false } };
  if (f < L.c3) return { n: ulangDari("dimas_nyanyiwajan", f, 10, 5, 8), p: q, g: {} };
  if (f < L.c4) return { n: ulangDari("dimas_nyanyiwajan", f, f >= M.buka - 6 && f < M.buka + 20 ? 12 : 6, 1, 4), p: q, g: { skala: f >= M.buka - 4 && f < M.buka + 16 ? 1.05 : 1 } };
  if (f < L.nyerah) { const k = f < 880 ? "dimas_tunjuk_bangga" : f < M.enter - 8 ? "dimas_lompat1" : sekali("dimas_lompat", M.enter - 8, f, 12); return { n: k, p: q, g: {} }; }
  if (f < 1160) return { n: siklus("dimas_jalan", f - L.nyerah, 11), p: q, g: {} };
  if (f < 1205) return { n: "dimas_aksi6", p: q, g: { goyang: 1.5 } };
  if (f < M.genteng) return { n: f < M.ketikLed ? "dimas_tunjuk_bangga" : ulangDari("dimas_aksi", f, 8, 2, 5), p: q, g: {} };
  return { n: siklus("dimas_gigilB", f, 8), p: q, g: {} };
};
/** sprite kambing: mengembik -> lari -> melompat & nyebur lumpur (frame 6 = cipratan tepat di kata "kambing") */
const spriteKambing = (f: number): NamaSprite => {
  if (f >= L.akhir) return f > 1440 && f < 1462 ? "kambing_lumpur2" : "kambing_lumpur8";
  if (f < 482) return ulangDari("kambing_lumpur", f, 4, 1, 2);
  if (f < 498) return ulangDari("kambing_jalan", f, 14, 5, 8);
  if (f < M.lompat) return `kambing_lumpur${3 + Math.min(2, Math.floor(((f - 498) / (M.lompat - 498)) * 3))}`;
  return sekali("kambing_lumpur", M.lompat, f, 8, 6, 8);
};
/** daftar sprite yang dipreload */
const DIPAKAI = SEMUA_SPRITE.filter((n) => /^(dimas_(gigilB?\d|lambaitunjuk\d|tunjuk_bangga|ketik\d|nyanyiwajan\d|lompat\d|jalan\d|aksi\d)|rt_(terpeleset\d|marah\d)|ijah_(lambai|kaget\d|marah\d)|kambing_(jalan\d|lumpur\d)|ayam_(patuk\d|terbang\d|aksi\d))$/.test(n));
/** kambing: di kandang -> lari keluar gerbang -> melompat ke kubangan (lumpur) -> ... -> berdiri di genteng pos ronda */
const kambingAt = (f: number): { p: Vec3; r: number; walk: number; lumpur: number; mbek: number } => {
  const kandang: Vec3 = [-15.6, 0.06, -8.3], gerbang: Vec3 = [-15.4, 0.06, -6.4], loncat: Vec3 = [-14.0, 0.06, -5.0], kub: Vec3 = [POS.kubangan[0], 0.0, POS.kubangan[2]];
  if (f >= L.akhir) return { p: [17.0, 3.98, -7.5], r: 1.2, walk: -1, lumpur: 1, mbek: f > 1440 && f < 1462 ? 1 : 0 };
  if (f < 482) return { p: kandang, r: 0.4, walk: -1, lumpur: 0, mbek: f > 470 ? 0.8 : 0 };
  if (f < 498) { const k = (f - 482) / 16; return { p: lerpV(kandang, gerbang, k), r: 0, walk: f * 0.6, lumpur: 0, mbek: 0.6 }; }
  if (f < M.lompat) { const k = (f - 498) / (M.lompat - 498); const p = lerpV(gerbang, kub, k); p[1] = Math.sin(k * Math.PI) * 1.0 + (k > 0.5 ? 0 : 0); return { p, r: 0.9, walk: 1.2, lumpur: 0, mbek: 1 }; }
  return { p: [kub[0] + 0.2, 0.0 - Math.min(0.12, (f - M.lompat) * 0.02), kub[2]], r: 2.4, walk: f < 560 ? -1 : -1, lumpur: 1, mbek: f > 530 && f < 545 ? 0.8 : 0 };
};

/* ---------------------------------------------------------------- adegan */
const Adegan: React.FC<{ f: number; fv: number; hide?: string }> = ({ f, fv, hide = "" }) => {
  const cam = camAt(f);
  const fp = toDesign(Math.max(0, fv - 1));
  const blurPrev = fv > 0 && shotOf(fp) === shotOf(f) ? (() => { const c = camAt(fp), sh = shakeAt(fp); return { prev: { pos: [c.pos[0] + sh[0], c.pos[1] + sh[1], c.pos[2]] as Vec3, look: [c.look[0] + sh[0] * 0.5, c.look[1] + sh[1] * 0.5, c.look[2]] as Vec3, fov: c.fov, roll: c.roll }, shutter: 0.5 }; })() : null;
  const env = useSkyEnv(SUN_DIR);
  const sky = useMemo(() => skyMat(4.0, SUN_DIR), []);
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(...cam.look); target.updateMatrixWorld();
  const mood = MOOD(f);
  const dalam = cam.pos[2] < -5.5 && Math.abs(cam.pos[0]) < 3 && cam.pos[1] > 3.5; // kamera di dalam kamar
  const blink = (k: number) => (Math.floor(f) + k * 37) % 97 > 92;

  // keadaan dunia
  const gerbang = f >= L.akhir || (f >= M.gerbang && f >= L.c1) ? smooth((f - M.gerbang) / 10) : f < 148 ? 1 : 0;
  const disko = f >= M.disko0 && f < M.disko1 ? 1 : 0;
  const lampu = (k: number) => (disko ? ((k + Math.floor(f / 3)) % 3 === 0 ? 1 : 0) : 0.4);
  const teks = f < M.ketikLed ? "RONDA MALAM INI:\nPAK UDIN" : f < M.genteng ? "DIMAS GANTENG".slice(0, Math.min(13, 1 + Math.floor((f - M.ketikLed) / 5))) : "DIMAS\nGENTENG";
  const ledWarna = f >= M.genteng ? (Math.floor(f / 6) % 2 ? "#ffd23a" : "#ff8a2a") : "#ff8a2a";
  const pascaKacau = (f < 148 || f >= L.nyerah);
  const d = dimasAt(f);
  const kb = kambingAt(f);
  const ayamTerbang = (i: number) => (f >= M.toa && f < M.toa + 60 ? Math.sin(Math.min(1, (f - M.toa) / 60) * Math.PI) * (1.6 + i * 0.5) : 0);
  const sembur = (f >= M.sembur0 && f < M.sembur0End) || (f >= M.sembur4 && f < M.sembur4End);
  const prtBasah = f < 148 || f >= M.sembur4 + 6;

  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[mood.fog.getStyle(), dalam ? 0 : 0.006]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", dalam ? 0.35 : mood.hemi]} />
      <primitive object={target} />
      <directionalLight position={[cam.look[0] + SUN_DIR[0] * 50, cam.look[1] + SUN_DIR[1] * 50, cam.look[2] + SUN_DIR[2] * 50]} target={target} intensity={mood.sunI} color="#ffc98c" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={140} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={4} />
      <mesh material={sky} scale={600}><sphereGeometry args={[1, 32, 16]} /></mesh>
      {!hide.includes("kota") && <Kampung f={f} gerbang={gerbang} lampu={lampu} disko={disko} teksLed={teks} ledWarna={ledWarna} kibas={disko ? 1 : 0} />}
      <Kamar f={f} kursi={!(f >= 256 && f < 299)} layarMerah={f >= M.enter && f < M.enter + 30 ? 1 - (f - M.enter) / 30 : 0} getarMeja={f >= M.enter && f < M.enter + 20 ? 1 - (f - M.enter) / 20 : 0} />
      <Kabel pts={kurvaKabel(ujungIsolator(TIANG_LISTRIK[1], 0.7), DROP_KANDANG, 0.8)} />
      <Kabel pts={kurvaKabel(ujungIsolator(TIANG_LISTRIK[3], -0.7), DROP_POMPA, 1.0)} />

      {/* ---- tokoh */}
      {d && !hide.includes("dimas") && (() => { const sd = spriteDimas(f); return <Sprite n={sd.n} position={sd.p} f={f} gerak={sd.g} bayangan={!(f >= L.c1 && f < L.c2)} />; })()}
      {(f < 148 || (f >= M.sembur4 - 30 && f < L.nyerah)) && <Sprite n={f < 148 ? sekali("rt_terpeleset", 4, f, 6, 2, 8) : f < M.sembur4 + 4 ? "rt_terpeleset1" : sekali("rt_terpeleset", M.sembur4 + 4, f, 7, 2, 8)} position={[14.8, 0.06, 4.5]} f={f} varian={prtBasah ? "basah" : ""} tetes={prtBasah} />}
      {f >= M.disko0 - 20 && f < L.c3 && <Sprite n={disko ? sekali("ijah_kaget", M.disko0, f, 10, 2, 6) : "ijah_lambai"} position={[-7.6, 0.06, 4.35]} f={f} gerak={{ goyang: disko ? 0.8 : 0.3 }} />}
      {f >= L.akhir && (
        <>
          <Sprite n={ulangDari("rt_marah", f, 6, 4, 6)} position={[19.6, 0.06, -1.3]} f={f} varian="basah" />
          <Sprite n={ulangDari("ijah_marah", f + 9, 6, 5, 8)} position={[18.5, 0.06, -0.9]} f={f} />
        </>
      )}
      {f >= L.c1 && <Sprite n={spriteKambing(f)} position={kb.p} f={f} arah={kb.r} hadap={1} />}
      {(f < 148 || f >= L.c3) && ([[14.6, -2.4], [15.4, -1.5], [16.6, -2.9], [18.2, -1.0]] as const).map(([x, z], i) => {
        const terbang = ayamTerbang(i);
        const n = terbang > 0.05 ? sekali("ayam_terbang", M.toa - 6 + i * 2, f, 12, 2, 7) : f >= M.toa - 30 && f < M.toa ? siklus("ayam_aksi", f + i * 5, 8) : i === 0 ? ulangDari("ayam_patuk", f, 6, 1, 3) : ulangDari("ayam_patuk", f + i * 7, 6, 4, 6);
        return <Sprite key={i} n={n} position={[x + (terbang > 0 ? (f - M.toa) * 0.03 * (i % 2 ? 1 : -1) : i === 0 ? Math.sin(f * 0.01) * 0.6 : 0), 0.06, z + terbang * 0.6]} f={f} arah={i % 2 ? 1.2 : -1.2} hadap={1} gerak={{ lompat: terbang, skala: i % 2 ? 0.9 : 1 }} />;
      })}

      {/* ---- efek: semburan air menara (hook & percobaan 4) */}
      {sembur && <AirSembur f={f} t0={f < 148 ? -60 : M.sembur4} t1={f < 148 ? M.sembur0End : M.sembur4End} from={POS.pipaMenara} vel={[-0.2, 0.9, -2.7]} />}
      {sembur && <Kepulan f={f} t0={f < 148 ? 0 : M.sembur4} t1={f < 148 ? M.sembur0End : M.sembur4End} at={[14.8, 0.3, 4.4]} warna="#e8f6ff" ukuran={0.9} naik={0.5} laju={10} opac={0.45} seed={4} />}
      {sembur && [0, 18, 36, 54].map((o, i) => <Percik key={i} f={f} t0={(f < 148 ? -6 : M.sembur4 + 22) + o} at={[14.8, 0.08, 4.3]} n={70} power={3} seed={11 + i} />)}
      {/* pompa bergetar + percik saat nyala */}
      {f >= M.pompa - 4 && f < M.pompa + 40 && <Kepulan f={f} t0={M.pompa} t1={M.pompa + 30} at={[POS.pompa[0], 1.0, POS.pompa[2]]} warna="#cfcfcf" ukuran={0.5} naik={0.8} laju={12} opac={0.5} seed={9} />}

      {/* ---- percobaan 1: keyboard berasap -> denyut di kabel -> gerbang & lumpur */}
      <Kepulan f={f} t0={M.ketik1 + 10} t1={470} at={[0.2, ruang.y0 + 0.84, -11.5]} warna="#7a7a80" ukuran={0.22} naik={0.5} laju={9} opac={0.7} seed={2} />
      <Denyut f={f} t0={M.denyut1} dur={DUR_DENYUT} pts={JALUR1} warna="#5affb0" />
      {f >= M.lompat - 2 && f < M.lompat + 70 && (
        <>
          <Percik f={f} t0={M.lompat} at={[POS.kubangan[0] + 0.2, 0.06, POS.kubangan[2]]} n={45} power={3.2} seed={21} warna="#6a4a2a" dur={1.0} />
          <Kepulan f={f} t0={M.lompat} t1={M.lompat + 6} at={[POS.kubangan[0], 0.2, POS.kubangan[2]]} warna="#8a6a4a" ukuran={1.1} naik={0.4} laju={14} opac={0.5} seed={3} />
        </>
      )}
      {/* ---- percobaan 2: gelombang sinyal dari wajan keluar jendela */}
      <Cincin f={f} t0={M.wajan + 20} t1={M.disko1 - 10} from={[0.2, 5.4, -10.6]} to={[0.1, 5.1, -2]} warna="#5ae8ff" jeda={6} laju={1.6} r0={0.2} r1={1.6} />
      {/* ---- percobaan 3: suara mikrofon -> toa menggelegar + bulu & debu */}
      <Cincin f={f} t0={M.buka - 2} t1={M.buka + 18} from={[0.2, 4.95, -10.4]} to={[0.1, 5.0, -2]} warna="#ffe27a" jeda={4} laju={2} r0={0.15} r1={1.2} />
      <Cincin f={f} t0={M.toa} t1={M.toa + 40} from={POS.toa} to={[POS.toa[0], 3.0, 2]} warna="#fff2b0" jeda={5} laju={0.9} r0={0.3} r1={3.2} />
      {f >= M.toa && <Bulu f={f} t0={M.toa} at={[16, 0.6, -2]} n={60} seed={5} />}
      {f >= M.toa && f < M.toa + 90 && <Debu f={f} t0={M.toa} at={[16, 0, -2]} n={14} size={1.6} color="#d8c098" seed={6} />}
      {/* ---- percobaan 4: getaran Enter -> denyut ke pompa */}
      <Denyut f={f} t0={M.denyut4} dur={DUR_DENYUT} pts={JALUR4} warna="#ffd23a" />
      {f >= M.enter && f < M.enter + 40 && <Kepulan f={f} t0={M.enter} t1={M.enter + 4} at={[0.2, ruang.y0 + 0.85, -11.4]} warna="#bfbfc8" ukuran={0.35} naik={0.6} laju={20} opac={0.55} seed={7} />}
      {/* ---- payoff: kilau papan */}
      {f >= M.genteng && f < M.genteng + 20 && <Kepulan f={f} t0={M.genteng} t1={M.genteng + 3} at={[POS.layarLed[0] - 1.3, 2.7, POS.layarLed[2] + 0.3]} warna="#ffe8a0" ukuran={0.5} naik={0.5} laju={10} opac={0.3} seed={8} />}
      {/* gang berantakan setelah kekacauan: genangan & bulu tergeletak */}
      {pascaKacau && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[14.8, 0.07, 3.6]}><circleGeometry args={[1.8, 32]} /><meshStandardMaterial color="#5a6a78" roughness={0.04} metalness={0.3} transparent opacity={0.7} /></mesh>}

      {!hide.includes("post") && <CinePost look={{
        exposure: mood.exposure, env: 0.55, envMap: env, ao: 1.6, aoRadius: 1.1, bloom: dalam ? 0.55 : 0.3,
        dof: { focus: cam.look, range: cam.fov < 32 ? 2.4 : cam.fov > 44 ? 30 : 9, blur: cam.fov < 32 ? 4.2 : 2.4 },
        vignette: { offset: 0.32, darkness: 0.4 }, grade: mood.grade, blur: blurPrev,
      }} />}
    </>
  );
};

const SUBS = buildSubs(T, ["basah", "dimas.", "papan", "mengetik", "kambing.", "wajan.", "kedap-kedip.", "buka!", "enter", "sandinya", "ganteng.", "genteng."]);

const AkhirKartu: React.FC<{ f: number }> = ({ f }) => {
  const o = smooth((f - 1462) / 12);
  if (o <= 0) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 190, textAlign: "center", fontFamily, fontSize: 40, color: "#fff", opacity: o, textShadow: "0 3px 10px rgba(0,0,0,0.6)" }}>Cerita rekaan</div>;
};

export const DimasGenteng: React.FC<{ withAudio?: boolean; hide?: string }> = ({ withAudio = true, hide = "" }) => {
  const fv = useCurrentFrame();
  const siap = useMuatSprite(DIPAKAI);
  const f = toDesign(fv);
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 38, near: 0.05, far: 1400, position: [12, 1.4, 1.9] }} gl={{ antialias: false }}>
        {siap && <Adegan f={f} fv={fv} hide={hide} />}
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <AkhirKartu f={f} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile("audio/dimas_genteng.wav")} />}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- pratinjau: frame terpilih */
export const DG_PICKS = [10, 80, 125, 200, 280, 330, 410, 455, 515, 585, 660, 750, 805, 916, 950, 1000, 1100, 1175, 1260, 1325, 1400, 1490];
export const PratinjauDimasGenteng: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {DG_PICKS.map((p, i) => (
        <Sequence key={i} from={i - p} durationInFrames={p + 1} layout="none">
          {f === i && <DimasGenteng withAudio={false} />}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
void FPS;
