/* ================================================================== */
/* "LUBANG BIOPORI" — panduan masalah → solusi (format B), 86 dtk @30.  */
/* Satu halaman rumah: banjir → sapu ke got (gagal) → tanah padat →     */
/* bor 5 lubang Ø10 cm sedalam 1 m → isi sampah dapur → cacing & rayap  */
/* membuat biopori → hujan meresap → kompos dipanen → tetangga antre.   */
/* Suara: ElevenLabs (linimasa kata di data/timing.json).              */
/* Fakta & sumber: scripts/naskah/biopori.json ("sumber").             */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { RetroCard, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, rnd, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { Hujan, Awan, Papan, LangitBiru } from "../pawang-hujan/dunia";
import { Percik, Meteran } from "../lele-sumur/dunia";
import { RAKA, MBAH, WARGA } from "../lele-sumur/cast";
import AKSI from "./data/aksi.json";
import TIMING from "./data/timing.json";
import { Halaman, Got, Genangan, Lubang, Bor3D, SampahJatuh, PenampangTanah, ramp, HX, HZ, GOT_Z, type Penampang } from "./dunia";

export const BP_FRAMES: number = TIMING.total;
const FPS = 30;
const KIT = "models/kit/";
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const ls = (i: number) => (TIMING.lineStarts as number[])[i];
const wf = (i: number, k: number) => {
  const a = ls(i), W = (TIMING.words as { from: number }[]).filter((w) => w.from >= a);
  return W[Math.min(k, W.length - 1)].from;
};

/** PCHIP per komponen (halus, tanpa overshoot) */
function spline(keys: number[][], f: number): number[] {
  const n = keys.length;
  if (f <= keys[0][0]) return keys[0].slice(1);
  if (f >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (keys[i + 1][0] < f) i++;
  const h = keys[i + 1][0] - keys[i][0], t = (f - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
  const slope = (j: number, a: number) => (keys[a + 1][j] - keys[a][j]) / Math.max(1, keys[a + 1][0] - keys[a][0]);
  return keys[i].slice(1).map((_, c) => {
    const j = c + 1;
    const knot = (a: number) => {
      if (a <= 0 || a >= n - 1) return a <= 0 ? slope(j, 0) : slope(j, n - 2);
      const s0 = slope(j, a - 1), s1 = slope(j, a);
      if (s0 * s1 <= 0) return 0;
      const h0 = keys[a][0] - keys[a - 1][0], h1 = keys[a + 1][0] - keys[a][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      return (w1 + w2) / (w1 / s0 + w2 / s1);
    };
    const p1 = keys[i][j], p2 = keys[i + 1][j], m1 = knot(i) * h, m2 = knot(i + 1) * h;
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
  });
}
const SUBS = buildSubs(TIMING as Timing, ["banjir", "bolongin", "kolam", "got", "balik", "padat", "lantai", "bor", "sepuluh", "meter", "berhenti", "lima", "anehnya", "sampah", "ketawa", "kuncinya", "cacing", "rayap", "terowongan", "biopori", "nyerap", "tiga", "kompos", "cabut", "pupuk", "ipb", "antre", "selamat", "bolongin"]);
export const BP_AUDIO = "audio/biopori_master.mp3";
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };

/* ---------------------------------------------------------------- linimasa cuaca, banjir, penampang */
const RAIN: number[][] = [[0, 1], [ls(2), 1], [ls(3), 0.5], [ls(4), 0.15], [ls(5), 0], [ls(21) - 20, 0], [ls(21), 1], [ls(22) - 10, 1], [ls(22) + 10, 0], [BP_FRAMES, 0]];
const FLOOD: number[][] = [[0, 1], [ls(1), 0.35], [ls(1) + 60, 1], [ls(5) + 30, 1], [ls(6) - 4, 0], [BP_FRAMES, 0]];
const XR: number[][] = [[0, 0], [ls(4) + 8, 0], [ls(4) + 22, 1], [ls(6) - 6, 1], [ls(6), 0], [wf(7, 5) - 10, 0], [wf(7, 5), 1], [ls(9) - 6, 1], [ls(9), 0], [ls(17) - 12, 0], [ls(17), 1], [ls(21) - 6, 1], [ls(21), 0], [BP_FRAMES, 0]];
const at = (K: number[][], f: number) => clamp01(spline(K, f)[0]);

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
const CAM: number[][] = [
  [0, 2.2, 1.3, 4.3, -0.2, 0.6, 1.5, 44, -6],
  [100, 1.5, 1.05, 3.5, -0.1, 0.55, 1.5, 42, -2],
  [ls(1), 0.5, 4.6, 9.4, 0, 0.2, 0.2, 46, 4],
  [205, 1.6, 4.0, 8.8, 0, 0.2, 0.4, 46, 0],
  [ls(2), 4.6, 1.4, 4.0, -0.9, 0.7, 3.8, 44, -6],
  [280, 4.2, 1.3, 4.3, -0.9, 0.7, 3.9, 44, 0],
  [ls(3), 2.6, 1.15, 9.2, -0.6, 0.2, 5.6, 44, 6],
  [370, 2.2, 1.0, 8.6, -0.6, 0.2, 5.4, 44, 0],
  [ls(4), 0.2, 0.6, 5.0, 0, 0.1, 1.5, 44, 0],
  [ls(4) + 26, 0.2, -0.35, 5.4, 0, -0.6, 1.5, 50, 0],
  [ls(6) - 6, 0.4, -0.35, 5.2, 0.1, -0.6, 1.5, 50, 0],
  [ls(6), -0.6, 1.3, 4.9, -2.1, 0.7, 1.8, 42, -5],
  [620, -0.8, 1.25, 4.6, -2.1, 0.65, 1.8, 42, 0],
  [ls(7), -1.6, 1.35, 5.0, -1.6, 0.75, 1.5, 44, 4],
  [wf(7, 5) - 12, -1.6, 1.2, 4.6, -1.6, 0.7, 1.5, 44, 0],
  [wf(7, 5), -1.4, -0.35, 4.1, -1.5, -0.6, 1.5, 48, 0],
  [ls(8) + 40, -1.1, -0.5, 3.9, -1.2, -0.75, 1.5, 48, 0],
  [ls(9) - 6, -0.9, -0.5, 3.9, -1.1, -0.75, 1.5, 48, 0],
  [ls(9), -1.45, 3.3, 5.0, -1.45, 0.1, 1.5, 46, 0],
  [890, -1.3, 3.2, 4.9, -1.35, 0.1, 1.5, 46, 0],
  [ls(10), -1.0, 1.5, 4.9, -0.9, 0.6, 1.5, 44, -4],
  [1010, 1.4, 1.5, 4.9, 1.2, 0.6, 1.5, 44, 4],
  [ls(11), 0.3, 0.55, 3.5, 0, 0.0, 1.4, 40, 0],
  [1080, 0.0, 0.42, 3.1, 0, 0.0, 1.45, 38, 0],
  [ls(12), -0.4, 1.25, 4.1, -0.85, 0.6, 1.5, 42, -4],
  [1150, -0.5, 1.2, 3.9, -0.85, 0.6, 1.5, 42, 0],
  [ls(13), -0.7, 1.05, 2.25, -0.8, 0.0, 1.5, 40, 0],
  [1235, -0.75, 0.95, 2.1, -0.8, 0.0, 1.5, 40, 0],
  [ls(14), -1.2, 1.4, 3.0, 2.0, 1.0, 7.6, 44, 5],
  [1300, -0.8, 1.35, 3.3, 2.1, 1.0, 7.6, 44, 0],
  [ls(15), -0.4, 1.4, 3.4, 2.4, 1.0, 7.6, 42, -3],
  [1375, -0.2, 1.4, 3.5, 2.5, 1.0, 7.6, 42, 0],
  [ls(16), -0.8, 1.4, 2.4, -0.8, 0.0, 1.5, 40, 0],
  [ls(17) - 12, -0.8, 0.25, 1.95, -0.8, -0.2, 1.5, 44, 0],
  [ls(17), 0.4, -0.3, 4.4, 0.1, -0.62, 1.5, 48, 0],
  [ls(19), -0.2, -0.32, 4.2, 0.0, -0.62, 1.5, 48, 0],
  [ls(21) - 6, -0.4, -0.3, 4.3, 0.0, -0.62, 1.5, 48, 0],
  [ls(21), 3.0, 1.7, 5.0, 0.2, 0.2, 1.5, 44, -5],
  [1880, 2.6, 1.6, 4.6, 0.2, 0.2, 1.5, 44, 0],
  [ls(22), -0.8, 1.35, 6.0, -1.9, 0.9, 2.3, 44, 4],
  [1970, -0.9, 1.3, 5.8, -1.9, 0.9, 2.3, 44, 0],
  [ls(23), 0.4, 1.2, 4.1, 0.0, 0.8, 1.5, 42, -3],
  [2045, 0.3, 1.15, 4.0, 0.0, 0.8, 1.5, 42, 0],
  [ls(24), 1.0, 1.2, 4.0, 0.75, 0.6, 1.5, 42, 4],
  [2120, 1.1, 1.15, 3.9, 0.75, 0.6, 1.5, 42, 0],
  [ls(25), -1.2, 1.4, 7.6, -2.7, 1.1, 3.0, 44, -4],
  [2230, -1.3, 1.4, 7.4, -2.7, 1.1, 3.0, 44, 0],
  [ls(26), 3.4, 1.7, 5.6, 0.0, 0.6, 1.6, 46, -5],
  [2340, 3.0, 1.6, 5.2, 0.0, 0.6, 1.6, 46, 0],
  [ls(27), 0.4, 3.2, 8.2, 0.0, 0.4, 1.0, 46, 3],
  [2470, 0.0, 4.6, 9.4, 0.0, 0.2, 0.6, 46, 0],
  [ls(28), 0.9, 1.45, 5.1, 0.4, 1.05, 2.6, 40, -3],
  [BP_FRAMES, 0.8, 1.4, 4.8, 0.4, 1.05, 2.6, 38, 0],
];
const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(CAM, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/* ---------------------------------------------------------------- papan gag */
const drawBulan = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fdf6e0"; c.fillRect(0, 0, W, H); c.fillStyle = "#2f8a4a"; c.fillRect(0, 0, W, H * 0.3);
  c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 96px PoppinsXB, Arial Black, sans-serif"; c.fillText("KOMPOS", W / 2, H * 0.15);
  c.fillStyle = "#1c1b22"; c.font = "800 250px PoppinsXB, Arial Black, sans-serif"; c.fillText("3", W / 2, H * 0.58);
  c.font = "800 96px PoppinsXB, Arial Black, sans-serif"; c.fillText("BULAN", W / 2, H * 0.86);
};
const drawKamir = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f5ecd0"; c.fillRect(0, 0, W, H); c.strokeStyle = "#2f6a4a"; c.lineWidth = 16; c.strokeRect(10, 10, W - 20, H - 20);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#1f3b2c"; c.font = "800 120px PoppinsXB, Arial Black, sans-serif"; c.fillText("LUBANG BIOPORI", W / 2, H * 0.3);
  c.fillStyle = "#c0392b"; c.font = "800 84px PoppinsXB, Arial Black, sans-serif"; c.fillText("Kamir R. Brata · IPB", W / 2, H * 0.62);
  c.fillStyle = "#5a5a5a"; c.font = "700 56px PoppinsXB, Arial Black, sans-serif"; c.fillText("jangan diinjak, lagi kerja", W / 2, H * 0.86);
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const rain = at(RAIN, f), flood = at(FLOOD, f), xray = at(XR, f);
  const sky = useMemo(() => skyMat(4.0), []);
  const storm = clamp01(rain * 1.1);
  const fogCol = useMemo(() => new THREE.Color("#f0c999").lerp(new THREE.Color("#8a96a6"), storm * 0.8), [storm]);
  const sunI = 4.0 * (1 - 0.7 * storm);

  /* ---- lubang: hook (lubang tengah), lalu kisah: lubang 0 di baris 7, 1..4 di baris 10 ---- */
  const hook = f < ls(1);
  const holeT = [wf(7, 1) - 8, 938, 958, 978, 998];
  const open = HX.map((_, i) => (hook ? (i === 2 ? smooth((f - 60) / 40) : 0) : clamp01((f - holeT[i]) / 14)));
  const fillT = [ls(26) + 20, wf(12, 2), ls(13) + 40, wf(24, 3), ls(26) + 30];
  const compost = f >= ls(22) + 20 && f < ls(24);
  const fill = HX.map((_, i) => (hook ? 0 : i === 2 && f >= wf(23, 2) + 10 && f < ls(26) ? 0 : clamp01((f - fillT[i]) / 25)));
  const depth = HX.map((_, i) => (i === 0 ? clamp01((f - holeT[0]) / 70) : open[i]));
  const S: Penampang = {
    holes: f < ls(6) ? [0, 0, 0, 0, 0] : depth, fill: f < ls(9) ? [0, 0, 0, 0, 0] : fill.map((v, i) => (f >= ls(17) - 20 ? Math.max(v, 1) : v)),
    flood: f < ls(6) ? flood : 0, padat: f < ls(6) ? ramp(f, ls(4) + 20, ls(4) + 45) : 0,
    worms: ramp(f, wf(17, 3) - 6, wf(17, 3) + 10), tunnels: ramp(f, ls(18), ls(19) + 10), water: ramp(f, ls(20), ls(20) + 30),
    ruler: f >= ls(7) && f < ls(9) ? ramp(f, wf(7, 5) + 4, wf(7, 5) + 20) : 0, airTanah: f >= ls(8) && f < ls(9) ? ramp(f, wf(8, 3) - 4, wf(8, 3) + 10) : 0,
    borX: f >= ls(7) && f < ls(9) ? HX[0] : null, borD: Math.min(1, depth[0]), label: ramp(f, wf(19, 4) - 6, wf(19, 4) + 8), kompos: 0,
  };
  const swirl = (i: number) => (hook && i === 2 ? smooth((f - wf(0, 8)) / 10) : f >= ls(21) && f < ls(22) + 10 ? smooth((f - ls(21) - 10) / 20) * open[i] : 0);
  const gotLevel = f < ls(2) ? 0.7 : f < ls(3) ? 0.7 + 0.3 * smooth((f - ls(2)) / 40) : f < ls(6) ? 1.0 + 0.2 * smooth((f - ls(3)) / 20) : f >= ls(21) && f < ls(23) ? 0.4 : 0.15;

  /* ---- tokoh ---- */
  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, hits: [number, "nod" | "shake" | "tilt", number][] = [], gestures: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [], extra: Partial<RetroParams> = {}) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, tokoh: string) => { const a = aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS); return { p: a.p, props: a.props }; };

  // posisi Raka per babak (x pusat kartu; alat bor +0,125 m, tangan isi +0,226 m dari pusat)
  const borHop = (): number => {
    let k = 1;
    for (let i = 1; i < 5; i++) if (f >= holeT[i] - 10) k = i;
    const prev = HX[Math.max(1, k - 1)] - 0.125, cur = HX[k] - 0.125;
    return lerp(prev, cur, smooth((f - holeT[k] + 10) / 7));
  };
  type G = [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number];
  const raka = ((): { p: [number, number]; st: Stance; md: [number, Mood][]; g: G[]; extra?: Partial<RetroParams> } => {
    if (f < ls(1)) return { p: [-0.125, HZ], st: "santai", md: [[0, "nyengir"]], g: [] };
    if (f < ls(2)) return { p: [0.7, -3.4], st: "tegang", md: [[0, "kaget"]], g: [[ls(1) + 40, "pegang", 1]], extra: { sweat: true } };
    if (f < ls(3)) return { p: [-0.9, 3.7], st: "santai", md: [[0, "datar"]], g: [] };
    if (f < ls(4)) return { p: [-0.9, 4.6], st: "tegang", md: [[0, "datar"], [wf(3, 4), "kaget"]], g: [], extra: { sweat: f > wf(3, 4) } };
    if (f < ls(6)) return { p: [-0.9, 4.0], st: "santai", md: [[0, "curiga"]], g: [] };
    if (f < ls(7)) return { p: [-2.65, 1.55], st: "senang", md: [[0, "senang"]], g: [[wf(6, 4), "emph", 1]] };
    if (f < ls(9)) return { p: [HX[0] - 0.125, HZ], st: "santai", md: [[0, "datar"], [wf(8, 5), "kaget"]], g: [] };
    if (f < ls(10)) return { p: [-0.35, 0.9], st: "santai", md: [[0, "senang"]], g: [[wf(9, 2), "tunjuk", 1]] };
    if (f < ls(11)) return { p: [borHop(), HZ], st: "santai", md: [[0, "nyengir"]], g: [] };
    if (f < ls(12)) return { p: [2.4, 1.2], st: "santai", md: [[0, "curiga"]], g: [[ls(11) + 8, "think", 1]] };
    if (f < ls(16)) return { p: [HX[1] - 0.226, HZ], st: "santai", md: [[0, "senang"], [ls(14) + 15, "curiga"], [ls(15) + 10, "datar"]], g: [] };
    if (f < ls(22)) return { p: [2.4, 2.4], st: "senang", md: [[0, "senang"], [ls(21) + 20, "tertawa"]], g: [[wf(21, 6), "cheer", 1]] };
    if (f < ls(23)) return { p: [-1.2, 2.3], st: "santai", md: [[0, "senang"]], g: [[wf(22, 5), "tunjuk", 1]] };
    if (f < ls(24)) return { p: [HX[2] - 0.125, HZ], st: "senang", md: [[0, "senang"], [wf(23, 4), "tertawa"]], g: [] };
    if (f < ls(25)) return { p: [HX[3] - 0.226, HZ], st: "santai", md: [[0, "nyengir"]], g: [] };
    if (f < ls(26)) return { p: [-1.6, 2.9], st: "santai", md: [[0, "senang"]], g: [[wf(25, 3), "tunjuk", 1]] };
    if (f < ls(28)) return { p: [2.6, 2.6], st: "sombong", md: [[0, "nyengir"], [ls(27), "senang"]], g: [[wf(26, 5), "emph", 1]] };
    return { p: [0.4, 2.6], st: "senang", md: [[0, "senang"], [wf(28, 3), "nyengir"]], g: [[wf(28, 3), "tunjuk", 1]] };
  })();
  // tetangga: lewat di jalan & tertawa (baris 14–15), lalu antre mengisi lubang (baris 26+)
  const lewat = f >= ls(14) - 10 && f < ls(16);
  const antre = f >= ls(26) - 20;
  const walkIn = smooth((f - ls(14) + 10) / 40);
  const TETANGGA: { who: RetroParams; tokoh: string; lewat: [number, number]; lubang: number; seed: number; h: number }[] = [
    { who: { ...MBAH, hairColor: "#d8d4cc" }, tokoh: "mbah", lewat: [1.5, 7.5], lubang: 3, seed: 11, h: 1.5 },
    { who: WARGA[0], tokoh: "warga0", lewat: [2.3, 7.3], lubang: 0, seed: 21, h: 1.6 },
    { who: WARGA[1], tokoh: "warga1", lewat: [3.1, 7.8], lubang: 1, seed: 22, h: 1.55 },
    { who: WARGA[2], tokoh: "warga2", lewat: [3.8, 7.4], lubang: 4, seed: 23, h: 1.6 },
  ];

  const grade = xray > 0.5 ? { shadows: "#2c2a3a", highlights: "#ffe2b0", amount: 0.2 } : storm > 0.5 ? { shadows: "#2c3850", highlights: "#c8d4e8", amount: 0.32 } : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };

  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.012 + storm * 0.02]} />
      <hemisphereLight args={[new THREE.Color("#9cc4e8").lerp(new THREE.Color("#8090a8"), storm).getStyle(), "#a8844f", 0.95]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI}
        color={new THREE.Color("#ffc98c").lerp(new THREE.Color("#c8d0e0"), storm).getStyle()}
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12}
        shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={4}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1 - storm * 0.85} />
        <mesh scale={380}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#6a7484" side={THREE.BackSide} transparent opacity={storm * 0.75} fog={false} depthWrite={false} /></mesh>
      </group>
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={storm * 0.85} f={f} />
      <Hujan f={f} center={[cam.pos[0], 0, cam.pos[2] - 4]} box={[16, 12, 16]} int={rain * 0.9} />

      <Halaman wet={Math.max(flood, rain * 0.8)} />
      <Glb path={KIT + "kampung/rumah_dimas.glb"} position={[0, 0, -6.5]} />
      <Glb path={KIT + "kampung/rumah_a.glb"} position={[-11, 0, -4]} rotation={[0, Math.PI / 2, 0]} />
      <Glb path={KIT + "kampung/rumah_b.glb"} position={[11, 0, -3]} rotation={[0, -Math.PI / 2, 0]} />
      <Glb path={KIT + "kampung/rumah_c.glb"} position={[-6, 0, 14]} rotation={[0, Math.PI, 0]} />
      <Glb path={KIT + "kampung/rumah_a.glb"} position={[7, 0, 14]} rotation={[0, Math.PI, 0]} />
      <Glb path={KIT + "kampung/tiang_listrik.glb"} position={[-4.6, 0, 8.6]} />
      {[[-5.4, -1.5, "PalmTree_1.glb"], [5.6, -2.2, "CommonTree_2.gltf"], [-6.5, 3.5, "Bush_Large.glb"], [6.2, 3.6, "Bamboo_Crop.glb"], [-9, 9.5, "CommonTree_3.gltf"], [10, 10, "PalmTree_2.glb"]].map(([x, z, n], i) => (
        <Glb key={i} path={KIT + `nature/${n}`} position={[x as number, 0, z as number]} rotation={[0, rnd(i) * 6, 0]} />
      ))}
      <Got level={gotLevel} f={f} />
      <Genangan amount={flood} f={f} rain={rain} />
      {f >= wf(3, 4) && f < ls(4) + 20 && [0, 8, 16].map((d, i) => <Percik key={`gp${i}`} f={f} t0={wf(3, 4) + d} at={[-1.4 + i * 0.9, 0.12, GOT_Z - 0.4]} size={1.3} color="#c8d8d0" />)}

      {/* lubang biopori */}
      {HX.map((x, i) => <Lubang key={i} x={x} open={open[i]} fill={fill[i]} swirl={swirl(i)} f={f} kompos={compost ? 1 : 0} />)}
      {f >= ls(9) + 20 && f < ls(11) && HX.slice(1).map((x, i) => (open[i + 1] < 0.05 ? <mesh key={`fl${i}`} position={[x, 0.15, HZ]}><cylinderGeometry args={[0.01, 0.01, 0.3, 6]} /><meshStandardMaterial color="#e0402a" /></mesh> : null))}
      {f >= ls(6) - 10 && f < ls(7) && <Bor3D position={[-1.75, 0, 1.95]} rotY={0.4} tilt={0.08} />}
      <Meteran from={[-1.81, 0, 2.15]} len={0.12} shown={f >= wf(6, 4) && f < ls(7) ? smooth((f - wf(6, 4)) / 20) : 0} label="Ø 10 cm" cam={cam.pos} y={0.04} labelScale={0.45} />
      <Meteran from={[HX[0], 0, HZ + 0.25]} len={0.8} shown={f >= ls(9) && f < ls(10) ? smooth((f - ls(9) - 6) / 30) : 0} label="50–100 cm" cam={cam.pos} labelScale={0.5} />
      {/* sampah jatuh tepat di kejadian "isi" */}
      {[wf(12, 2), wf(12, 2) + 28, wf(12, 2) + 56, wf(12, 2) + 84, wf(12, 2) + 112].map((t, i) => <SampahJatuh key={`s${i}`} f={f} t0={t} x={HX[1]} from={0.42} />)}
      {[wf(24, 3), wf(24, 3) + 28].map((t, i) => <SampahJatuh key={`s2${i}`} f={f} t0={t} x={HX[3]} from={0.42} />)}
      {antre && [[3, 2298], [0, 2304], [1, 2314], [4, 2320], [3, 2326], [0, 2332], [1, 2342], [4, 2348]].map(([h, t], i) => <SampahJatuh key={`sw${i}`} f={f} t0={t} x={HX[h]} from={0.4} />)}
      {/* tanah terlontar saat bor */}
      {((f >= 0 && f < ls(1)) || (f >= ls(7) && f < ls(9)) || (f >= ls(10) && f < ls(11))) && [0, 1, 2, 3].map((k) => {
        const per = f < ls(1) ? 15 : f < ls(9) ? 15 : 10, base = f < ls(1) ? 8 : f < ls(9) ? wf(7, 1) : 938;
        const t0 = base + Math.floor((f - base) / per) * per - k * per;
        const hx = f < ls(1) ? HX[2] : f < ls(9) ? HX[0] : HX[Math.max(1, Math.min(4, 1 + Math.floor((t0 - 938) / 20)))];
        return t0 >= base ? <Percik key={`pb${k}`} f={f} t0={t0} at={[hx, 0.03, HZ]} size={0.35} color="#7a5236" /> : null;
      })}
      {f >= ls(22) - 10 && f < ls(23) + 10 && <Papan position={[-2.6, 0, 2.2]} rotY={0.35} w={0.85} h={1.0} legs={0.55} draw={drawBulan} />}
      {f >= ls(25) - 10 && <Papan position={[-2.7, 0, 3.0]} rotY={0.5} w={1.9} h={1.0} legs={0.7} draw={drawKamir} />}

      {/* penampang tanah (sains) */}
      <PenampangTanah S={S} f={f} show={xray} />

      {/* tokoh */}
      <RetroCard {...kerja(stand(RAKA, raka.st, raka.md, 3, [], raka.g, raka.extra ?? {}), "raka")} position={[raka.p[0], 0.05, raka.p[1]]} height={1.74} card={CARD_PBR} />
      {TETANGGA.map((t, i) => {
        if (lewat) {
          const P: [number, number] = [t.lewat[0] + lerp(-3, 0, walkIn), t.lewat[1]];
          const md: [number, Mood][] = [[0, "datar"], [wf(14, 3) - 4, "tertawa"], [ls(15) + 30, "nyengir"]];
          return <RetroCard key={i} p={stand(t.who, "tegak", md, t.seed, [[wf(14, 3), "nod", 1]], i === 0 ? [[wf(15, 1), "tunjuk", 1]] : [[wf(14, 3) + 6, "emph", 1]])} position={[P[0], 0.05 + (walkIn < 1 ? Math.abs(Math.sin(f * 0.4 + i)) * 0.04 : 0), P[1]]} height={t.h} card={CARD_PBR} />;
        }
        if (antre) {
          const P: [number, number] = [HX[t.lubang] - 0.226, HZ - 0.02 * i];
          return <RetroCard key={i} {...kerja(stand(t.who, "tegak", [[0, "senang"]], t.seed), t.tokoh)} position={[P[0], 0.05, P[1]]} height={t.h} card={CARD_PBR} />;
        }
        return null;
      })}

      <CinePost
        look={{
          exposure: 1.1 - storm * 0.12,
          env: 0.5,
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2,
          dof: { focus: cam.look, range: 10, blur: 1.4 },
          vignette: { offset: 0.32, darkness: 0.38 + storm * 0.1 },
          grade,
        }}
      />
    </>
  );
};

export const Biopori: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.05, far: 900, position: [2, 3.4, 2.6] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(BP_AUDIO)} />}
    </AbsoluteFill>
  );
};

/** lembar kontak QA: frame kata kerja tiap aksi + adegan kunci */
export const BP_PICKS = [20, 103, 170, 250, 340, 440, 610, 660, 700, 760, 860, 950, 990, 1050, 1120, 1200, 1290, 1350, 1500, 1600, 1690, 1760, 1850, 1930, 2010, 2100, 2180, 2320, 2420, 2540];
export const PratinjauBiopori: React.FC = () => (
  <AbsoluteFill>
    {BP_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={BP_FRAMES} layout="none">
        <SeqGate i={i}>
          <Biopori withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === BP_PICKS[i] ? <>{children}</> : null;
};
