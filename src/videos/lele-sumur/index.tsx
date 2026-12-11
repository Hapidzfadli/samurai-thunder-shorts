/* ================================================================== */
/* "LELE PENJAGA SUMUR" — misteri → sains, 99,7 dtk @30 fps.           */
/* Satu kampung memanjang ke arah -Z: sumur Mbah Sumi (0,0,0) → sumur   */
/* warga → sumur disegel → rumah Raka di ujung (sumur (0,-40)).         */
/* Suara: ElevenLabs (linimasa kata di data/timing.json).              */
/* Fakta: lele memangsa jentik (uji IPB); organ arborescent = napas     */
/* tambahan; jarak sumur–resapan tangki septik ≥ 10 m (SNI 2398:2017).  */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import { RetroCard, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import AKSI from "./data/aksi.json";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, rnd, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import TIMING from "./data/timing.json";
import { RAKA, MBAH, ADIK, WARGA } from "./cast";
import {
  LangitBiru, Awan, Papan, Tanah, Sumur, Lele, Jentik, Percik, Dedak, Kakus, Penampang, Meteran, Tungku, EmberMbah, Pelita, Bintang,
  KIT, WATER_Y, SUMUR_MBAH, SUMUR_WARGA, SUMUR_TUTUP, SUMUR_RAKA,
} from "./dunia";

export const LS_FRAMES: number = TIMING.total;
/** aksi sinkron narasi (data/aksi.json ↔ kata kerja naskah; SFX dari data/aksi_events.json) */
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const FPS = 30;
const ls = (i: number) => (TIMING.lineStarts as number[])[i];
/** frame kata ke-k di baris i */
const wf = (i: number, k: number) => {
  const a = ls(i), W = (TIMING.words as { from: number }[]).filter((w) => w.from >= a);
  return W[Math.min(k, W.length - 1)].from;
};

/** Interpolasi kubik monoton (PCHIP) per komponen: halus tanpa overshoot. */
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
const SUBS = buildSubs(TIMING as Timing, ["lelenya", "lele", "sumur", "ditutup.", "kolam?", "dedak", "tiga.", "seharian.", "empat", "digoreng.", "jernih.", "demam,", "ember.", "lemas.", "sakit,", "mistik.", "jentik", "bandel:", "udara.", "rembesan", "sepuluh", "penjaga", "duluan,", "minum.", "sendiri."].map((s) => s.replace(/[.,?:]$/, "")));
export const LS_AUDIO = "audio/lele_sumur_master.mp3";

const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };

/* ---------------------------------------------------------------- waktu hari: malam (0..1) & subuh (0..1) per babak */
const NIGHT: number[][] = [[0, 0], [ls(16) - 25, 0], [ls(16) + 5, 1], [ls(19) - 15, 1], [ls(19) + 10, 0], [ls(32) - 12, 0], [ls(32) + 6, 1], [ls(33) + 40, 1], [ls(33) + 70, 0], [LS_FRAMES, 0]];
const DAWN: number[][] = [[0, 0], [ls(5) - 20, 0], [ls(5) + 5, 1], [ls(6) + 40, 1], [ls(7) + 20, 0], [ls(19) - 15, 0], [ls(19), 0.6], [ls(20) + 20, 0], [ls(28) - 20, 0], [ls(28) + 5, 1], [ls(30), 1], [ls(31), 0], [ls(33) + 40, 0], [ls(33) + 70, 1], [LS_FRAMES, 1]];
const nightAt = (f: number) => clamp01(spline(NIGHT, f)[0]);
const dawnAt = (f: number) => clamp01(spline(DAWN, f)[0]);
const XR: number[][] = [[0, 0], [ls(24) - 30, 0], [ls(24) + 10, 1], [ls(27) + 30, 1], [ls(27) + 75, 0], [LS_FRAMES, 0]];
const xrayAt = (f: number) => clamp01(spline(XR, f)[0]);

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
const CAM: number[][] = [
  [0, 0, 2.6, 0.75, 0, WATER_Y, -0.1, 40, 0],
  [45, 0.6, 3.6, 1.8, 0, 0, -0.1, 42, -3],
  [90, 3.4, 3.0, 4.6, -0.4, 0.6, -0.4, 46, 2],
  [ls(1), -2.6, 3.0, -4.6, -7, 0.8, -12, 44, 7],
  [170, -4.2, 2.3, -7.2, -7, 0.8, -12, 44, 2],
  [ls(2), 3.0, 4.2, -12.5, 7, 0.5, -20, 46, -7],
  [280, 9.2, 2.6, -15.2, 7, 0.6, -20, 44, -2],
  [ls(3), -2.8, 2.0, -4.2, 1.0, 1.0, 3.0, 44, 5],
  [380, -2.2, 1.9, -3.4, 1.2, 1.0, 2.2, 44, 0],
  [ls(4), 5.5, 1.9, 2.6, 1.0, 0.95, 1.2, 42, -3],
  [460, 5.3, 1.9, 2.4, 1.0, 0.95, 1.2, 42, 0],
  [ls(5), -3.8, 1.6, 3.8, -0.3, 0.9, 0, 44, 6],
  [540, -2.6, 2.3, 2.8, 0, 0.6, 0, 44, 2],
  [ls(6), 0, 3.6, 1.1, 0, WATER_Y, -0.1, 40, 0],
  [630, 0, 2.9, 0.85, 0, WATER_Y, -0.1, 38, 0],
  [ls(7), 2.9, 2.0, 3.8, -0.5, 1.0, 0.1, 46, -4],
  [705, 2.6, 2.1, 3.5, -0.5, 1.05, 0.1, 46, 0],
  [ls(8), 4.8, 2.5, 6.4, -1, 0.8, 1.8, 46, 7],
  [800, 5.8, 2.0, 5.2, -1, 0.8, 1.8, 46, 2],
  [ls(9), -3.2, 1.6, 3.4, -1.0, 1.15, 0.2, 40, 0],
  [862, -3.0, 1.6, 3.2, -1.0, 1.15, 0.2, 40, 0],
  [ls(10), 0, 7.5, -12, 0, 0, -38, 50, 0],
  [930, 3.2, 5.0, -30, -2, 1, -42, 48, -6],
  [ls(11), 2.0, 3.2, -33.5, 2.4, 0.5, -40, 44, 3],
  [1040, 2.4, 3.6, -34.0, 2.6, 0.4, -40, 44, 0],
  [ls(12), -2.4, 1.8, -32.6, -3.8, 0.8, -38, 44, -3],
  [1150, -2.6, 1.8, -32.9, -3.8, 0.8, -38, 44, 0],
  [ls(13), 0.6, 2.0, -32.8, 0, 0.9, -38.5, 46, 4],
  [1240, 0.6, 2.0, -33.1, 0, 0.9, -38.5, 46, 0],
  [ls(14), 13.5, 2.6, -38.2, -2, 0.6, -39.4, 44, 5],
  [1330, 13.8, 2.5, -38.3, -2, 0.6, -39.4, 44, 1],
  [ls(15), -4.8, 1.6, -35.0, -2.6, 0.85, -38.8, 42, 0],
  [1425, -4.9, 1.6, -35.2, -2.6, 0.85, -38.8, 42, 0],
  [ls(16), 2.4, 2.2, -28.5, 0, 0.9, -34.5, 46, 6],
  [1505, 1.6, 2.0, -33, -1, 0.9, -39, 44, 2],
  [ls(17), -1.0, 1.1, -37.4, -1.6, 0.2, -38.6, 38, 0],
  [1565, -1.05, 1.0, -37.55, -1.6, 0.2, -38.6, 38, 0],
  [ls(18), -5.5, 2.4, -36.3, -0.6, 0.5, -39.5, 46, -4],
  [1640, -5.3, 2.3, -36.4, -0.6, 0.5, -39.5, 46, 0],
  [ls(19), 0, 3.6, -38.9, 0, WATER_Y, -40.1, 40, 0],
  [1728, 0, 2.9, -39.15, 0, WATER_Y, -40.1, 38, 0],
  [ls(20), 0, 1.7, -32.3, 0.2, 1.0, -39, 48, 0],
  [1778, 0, 1.7, -32.6, 0.2, 1.0, -39, 48, 0],
  [ls(21), 1.6, 2.6, -36.4, 0, 0.4, -40, 44, 0],
  [ls(22), 0, 2.5, -39.0, 0, WATER_Y, -40.1, 40, 0],
  [1930, 0, 2.2, -39.2, 0, WATER_Y, -40.1, 38, 0],
  [ls(23), 0, 2.3, -39.1, 0, WATER_Y, -40.1, 38, 0],
  [2066, 0, 2.2, -39.2, 0, WATER_Y, -40.1, 38, 0],
  [ls(24), 2.6, 0.9, -34.6, 1, -2.4, -40, 46, 0],
  [ls(25), 2.2, 2.6, -31.5, 2.2, -2.6, -40, 48, 0],
  [2255, 2.0, 2.4, -31.8, 2.2, -2.6, -40, 48, 0],
  [ls(26), 19, 5, -37.5, 5, -0.3, -41.2, 50, 0],
  [2370, 19.4, 5.2, -37.3, 5, -0.3, -41.2, 50, 0],
  [ls(27), 2.6, 3.4, -32.5, 5.4, 0.5, -40, 46, -5],
  [2434, 4.0, 3.0, -32.9, 7.6, 0.6, -40, 46, 0],
  [2448, 2.6, 2.2, -35.0, 0.7, 0.9, -39.9, 44, -3],
  [2478, 2.4, 2.1, -35.3, 0.7, 0.9, -39.9, 44, 0],
  [ls(28), -2.4, 1.7, -34.8, -0.6, 0.9, -39.6, 44, 4],
  [2545, -2.2, 1.8, -35.0, -0.6, 0.9, -39.6, 44, 1],
  [ls(29), 0, 3.6, -38.9, 0, WATER_Y, -40.1, 40, 0],
  [2630, 0, 2.9, -39.15, 0, WATER_Y, -40.1, 38, 0],
  [ls(30), 0, 2.4, -39.3, 0, WATER_Y, -40.1, 38, 0],
  [2700, 0, 2.2, -39.35, 0, WATER_Y, -40.1, 36, 0],
  [ls(31), 3.4, 1.8, -34.0, 1.75, 1.0, -39.7, 44, -3],
  [2790, 3.2, 1.8, -34.2, 1.75, 1.0, -39.7, 44, 0],
  [ls(32), -1.3, 1.5, -35.2, -2.0, 0.6, -38.45, 42, 0],
  [ls(33), -1.35, 1.45, -35.4, -1.75, 0.5, -38.5, 38, 0],
  [2912, -1.4, 1.4, -35.6, -1.75, 0.5, -38.5, 34, 0],
  [2930, -3.6, 3.6, -39.2, 0.3, 1.0, -41.4, 46, 4],
  [2952, -0.4, 2.6, -45.5, 0.2, 1.0, -37.0, 48, 2],
  [LS_FRAMES, -0.8, 2.2, -46.2, 0.3, 1.0, -36.0, 50, 0],
];
const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(CAM, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/* ---------------------------------------------------------------- lele di dalam sumur: naik pada kata hitungan */
const rise = (f: number, t: number, dur = 10) => smooth((f - t + dur) / dur);
type LeleSt = { x: number; z: number; y: number; h: number; lemas: number };
const leleInWell = (f: number, base: Vec3, times: number[], seed: number, lemasIdx = -1, deep = -2.0): LeleSt[] =>
  times.map((t, i) => {
    const a = i * 2.1 + seed + f * 0.012, r = 0.17;
    const u = t < 0 ? 0 : rise(f, t);
    const y = lerp(deep - i * 0.15, WATER_Y - 0.03, u) + Math.sin(f * 0.08 + i) * 0.01;
    return { x: base[0] + Math.cos(a) * r, z: base[2] - 0.12 + Math.sin(a) * r * 0.8, y, h: a + Math.PI / 2, lemas: i === lemasIdx ? 0.55 : 0 };
  });

/* ---------------------------------------------------------------- papan gag */
const drawWajib = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f5ecd0"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#2f6a4a"; c.lineWidth = 16; c.strokeRect(10, 10, W - 20, H - 20);
  c.fillStyle = "#1f3b2c"; c.textAlign = "center"; c.textBaseline = "middle";
  c.font = "800 118px PoppinsXB, Arial Black, sans-serif"; c.fillText("SUMUR WAJIB LELE", W / 2, H * 0.3);
  c.fillStyle = "#c0392b"; c.font = "800 76px PoppinsXB, Arial Black, sans-serif";
  c.fillText("DILARANG DIPANCING & DIMAKAN", W / 2, H * 0.62);
  c.fillStyle = "#5a5a5a"; c.font = "700 54px PoppinsXB, Arial Black, sans-serif"; c.fillText("melanggar = sumur ditutup", W / 2, H * 0.86);
};
const drawTutup = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#1c1b22"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#e0402a"; c.lineWidth = 18; c.strokeRect(10, 10, W - 20, H - 20);
  c.fillStyle = "#e0402a"; c.textAlign = "center"; c.textBaseline = "middle";
  c.font = "800 150px PoppinsXB, Arial Black, sans-serif"; c.fillText("DITUTUP", W / 2, H * 0.42);
  c.fillStyle = "#ffffff"; c.font = "700 64px PoppinsXB, Arial Black, sans-serif"; c.fillText("lelenya dimakan", W / 2, H * 0.78);
};
const drawMinggu = (n: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fdf6e0"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#c0392b"; c.fillRect(0, 0, W, H * 0.3);
  c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 90px PoppinsXB, Arial Black, sans-serif"; c.fillText("MINGGU", W / 2, H * 0.15);
  c.fillStyle = "#1c1b22"; c.font = "800 330px PoppinsXB, Arial Black, sans-serif"; c.fillText(String(n), W / 2, H * 0.66);
};
const MINGGU = [drawMinggu(1), drawMinggu(2), drawMinggu(3)];

/* ---------------------------------------------------------------- rumah & pepohonan */
const HOUSES = [
  { n: "rumah_a", x: -12, z: 4, r: Math.PI / 2 }, { n: "rumah_b", x: 12, z: 2, r: -Math.PI / 2 },
  { n: "rumah_c", x: -13, z: -9, r: Math.PI / 2 }, { n: "rumah_a", x: 13, z: -12, r: -Math.PI / 2 },
  { n: "rumah_b", x: -13, z: -22, r: Math.PI / 2 }, { n: "rumah_c", x: 14, z: -27, r: -Math.PI / 2 },
  { n: "rumah_dimas", x: -9, z: -41, r: Math.PI / 2 },
];
const TREES = [[-5, 7, "PalmTree_1.glb"], [6, 9, "CommonTree_2.gltf"], [-9, -3, "Bamboo_Crop.glb"], [8, -6, "PalmTree_2.glb"], [-10, -17, "CommonTree_3.gltf"], [10, -33, "PalmTree_1.glb"], [-4, -50, "CommonTree_1.gltf"], [15, -45, "Bush_Large.glb"], [-15, -32, "Bamboo_Crop.glb"], [4, -52, "PalmTree_2.glb"]] as [number, number, string][];

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const night = nightAt(f), dawn = dawnAt(f), xray = xrayAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const fogCol = useMemo(() => new THREE.Color("#f0c999").lerp(new THREE.Color("#b8c0d8"), dawn * 0.5).lerp(new THREE.Color("#141a30"), night), [dawn, night]);
  const sunI = 4.0 * (1 - 0.9 * night) * (1 - 0.35 * dawn);
  const near = (x: number, z: number, r = 40) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) < r;

  /* ---- kakus Raka: 4 m lalu dipindah ke 10 m ---- */
  // digali dulu (Raka menggali lubang di kata "gali"), bilik kakus berdiri setelahnya; didorong Raka di kata "pindahin"
  const kakusX = lerp(4, 10, smooth((f - wf(27, 1)) / (wf(27, 3) + 6 - wf(27, 1))));
  const kakusOn = f >= ls(12) - 10;
  const dig = smooth((f - ls(12) + 10) / 20);
  const lubang = f >= wf(11, 4) - 4 && f < ls(13) ? clamp01((f - wf(11, 4) + 4) / (ls(12) - wf(11, 4))) : 0;

  /* ---- lele sumur Mbah: hook (sudah naik), hitungan 1-2-3 ---- */
  const LM = leleInWell(f, SUMUR_MBAH, f < ls(5) - 20 ? [0, 0, 0] : [wf(6, 0), wf(6, 3), wf(6, 4)], 1);
  /* ---- lele sumur Raka ---- */
  // lele sumur Raka: ada → digoreng → 3 dilempar Mbah (tenggelam) → pagi cuma 1 naik lemas → sumur dikuras → 3 lele baru naik
  const raka3 = f >= ls(28);
  const tRaka = raka3 ? [wf(29, 0), wf(29, 1), wf(29, 2)] : f >= ls(19) ? [wf(19, 2), -1, -1] : f >= ls(18) ? [-1, -1, -1] : [0, 0, 0];
  const LR = leleInWell(f, SUMUR_RAKA, tRaka, 4, !raka3 && f >= ls(19) ? 0 : -1, f >= ls(19) && !raka3 ? -2.6 : -2.0);
  const showR = (i: number) => f < ls(12) - 10 || raka3 || (f >= ls(18) + 20 && f < ls(19)) || (i === 0 && f >= ls(19) && f < ls(21));
  const murk = f >= ls(13) + 50 && f < ls(27) + 60 ? smooth((f - ls(13) - 50) / 80) * (1 - smooth((f - ls(27) - 10) / 50)) : 0;

  /* ---- tokoh ---- */
  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, hits: [number, "nod" | "shake" | "tilt", number][] = [], gestures: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [], extra: Partial<RetroParams> = {}) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }), ...extra }) as RetroParams;
  /** aksi sinkron narasi: tokoh mengerjakan tindakan yang diucapkan (alat di kanvas kartu; wajan 3D = tungku) */
  const kerja = (p: RetroParams, tokoh: string) => {
    const a = aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);
    return { p: a.p, props: a.props.filter((q) => q.kind !== "wajan") };
  };

  // Raka berjalan masuk kampung (koper), tertawa di sumur Mbah
  const rakaIn = smooth((f - ls(3)) / 90);
  const rakaA: [number, number] = [lerp(1.6, 1.5, rakaIn), lerp(9, 1.9, rakaIn)];
  const rakaMood: [number, Mood][] = [[0, "senang"], [ls(3) + 60, "tertawa"], [ls(4), "nyengir"], [ls(9), "curiga"]];
  // Raka di rumahnya
  const rakaHome = (): { p: [number, number]; st: Stance; md: [number, Mood][]; extra: Partial<RetroParams>; g: [number, "emph" | "tunjuk" | "cheer" | "pegang" | "think" | "shrug" | "wave", number][] } => {
    if (f < ls(12)) return { p: [3.35, -39.9], st: "santai", md: [[0, "senang"], [ls(11) + 20, "nyengir"]], extra: {}, g: [] }; // menggali lubang kakus
    if (f < ls(13)) return { p: [-3.57, -38.1], st: "senang", md: [[0, "nyengir"], [wf(12, 4), "tertawa"]], extra: {}, g: [] }; // menggoreng di tungku
    if (f < ls(15)) return { p: [0.87, -39.65], st: "santai", md: [[0, "senang"], [ls(14), "curiga"]], extra: {}, g: [] }; // menimba
    if (f < ls(16)) return { p: [-2.6, -38.8], st: "tegang", md: [[0, "kaget"], [ls(15) + 40, "curiga"]], extra: { sweat: true, lean: -7, squash: 0.08 }, g: [] };
    if (f < ls(20)) return { p: [1.2, -41.4], st: "tegang", md: [[0, "curiga"], [ls(19), "kaget"]], extra: { sweat: f < ls(19) }, g: [] };
    if (f < ls(27)) return { p: [f < ls(21) ? 1.6 : 0.9, f < ls(21) ? -40.6 : -38.6], st: "tegang", md: [[0, "kaget"]], extra: {}, g: [] };
    if (f < wf(27, 3) + 8) return { p: [kakusX - 0.8, -39.4], st: "tegang", md: [[0, "datar"]], extra: {}, g: [] }; // mendorong kakus
    if (f < ls(28)) return { p: [0.89, -39.65], st: "tegang", md: [[0, "datar"]], extra: {}, g: [] }; // menguras sumur
    if (f < ls(31)) return { p: [-1.0, -40.0], st: "santai", md: [[0, "datar"], [wf(29, 2) + 10, "senang"]], extra: {}, g: [] }; // menabur dedak sendiri
    return { p: [1.3, -39.7], st: "senang", md: [[0, "senang"], [ls(31) + 40, "nyengir"]], extra: {}, g: [[ls(31) + 58, "pegang", 0.8]] }; // menimba lalu minum
  };
  const rh = rakaHome();

  // Mbah Sumi
  const mbahWalk = smooth((f - ls(16)) / 75);
  const mbahP: [number, number] = f < ls(10) ? [-1.15, 0.35] : f < ls(16) ? [-1.15, 0.35] : f < ls(21) ? (f >= ls(20) - 10 ? [lerp(-2.4, -1.2, smooth((f - ls(20) + 10) / 25)), lerp(-38.0, -38.9, smooth((f - ls(20) + 10) / 25))] : [lerp(0.2, -2.4, mbahWalk), lerp(-33.5, -38.0, mbahWalk)]) as [number, number] : f >= ls(32) ? [-2.6, -38.2] : [-1.15, 0.35];
  const pulang = smooth((f - ls(33) - 60) / 70);
  if (f >= ls(33) + 60) { mbahP[0] = lerp(-2.6, 0.3, pulang); mbahP[1] = lerp(-38.2, -33.0, pulang); }
  const mbahShown = f < ls(10) || (f >= ls(16) && f < ls(21)) || f >= ls(32);
  const mbahMood: [number, Mood][] = [[0, "datar"], [ls(4), "curiga"], [ls(8), "datar"], [ls(16), "datar"], [ls(19), "curiga"], [ls(20), "datar"], [ls(33), "senang"]];

  // adik bolak-balik rumah ↔ kakus
  const adikT = (f - ls(14)) / 26;
  const adikK = Math.abs(((adikT % 2) + 2) % 2 - 1); // 0..1..0
  const adikP: [number, number] = [lerp(-5.0, kakusX - 0.1, adikK), lerp(-39.5, -39.0, adikK)];
  const door = f >= ls(14) && f < ls(15) ? clamp01(1 - Math.abs(adikK - 1) * 4) : 0;

  // ember Mbah: dibawa (malam), diletakkan, lele dilempar
  const emberP: Vec3 = f < ls(17) - 5 ? [mbahP[0] + 0.35, 0.55, mbahP[1] + 0.05] : [-1.6, 0, -38.6];
  const emberLele = f < wf(18, 1) ? 3 : 0;
  const lempar = clamp01((f - wf(18, 1)) / 18); // lepas tepat di kata "lempar" (kontak aksi throw)
  const reveal = f >= ls(33) ? smooth((f - wf(33, 0)) / 30) : 0;

  /* ---- timba: ditarik pada baris 7 & Raka nimba (minggu 1, akhir) ---- */
  const timbaMbah = f >= ls(7) && f < ls(8) + 20 ? lerp(WATER_Y + 0.1, 1.75, smooth((f - wf(7, 5) + 8) / 36)) : 1.75; // ditarik Mbah (aksi timba)
  const timbaRaka = f >= ls(13) && f < ls(13) + 70 ? lerp(WATER_Y + 0.1, 1.75, smooth((f - ls(13) - 8) / 45)) : f >= wf(27, 4) - 6 && f < ls(28) + 10 ? lerp(WATER_Y + 0.1, 1.75, smooth((f - wf(27, 4)) / 34)) : f >= ls(31) && f < ls(32) ? lerp(WATER_Y + 0.1, 1.75, smooth((f - ls(31) - 8) / 40)) : 1.75;

  const grade = night > 0.5 ? { shadows: "#141c38", highlights: "#a8bce8", amount: 0.32 } : dawn > 0.5 ? { shadows: "#3a3c68", highlights: "#ffc890", amount: 0.3 } : xray > 0.5 ? { shadows: "#2c3a50", highlights: "#ffe2b0", amount: 0.22 } : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };

  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.0075 + night * 0.012]} />
      <hemisphereLight args={[new THREE.Color("#9cc4e8").lerp(new THREE.Color("#2a3a6a"), night).getStyle(), new THREE.Color("#a8844f").lerp(new THREE.Color("#1a1a2a"), night).getStyle(), 0.9 - night * 0.45]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI + night * 0.9}
        color={new THREE.Color("#ffc98c").lerp(new THREE.Color("#ff9e6a"), dawn).lerp(new THREE.Color("#9ab4ff"), night).getStyle()}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={110}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={(1 - night) * (1 - dawn * 0.55)} />
        <mesh scale={385}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#e8a2a0" side={THREE.BackSide} transparent opacity={dawn * 0.32 * (1 - night)} fog={false} depthWrite={false} /></mesh>
        <mesh scale={380}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#0c1430" side={THREE.BackSide} transparent opacity={night * 0.94} fog={false} depthWrite={false} /></mesh>
      </group>
      <Bintang at={[cam.pos[0], 0, cam.pos[2]]} opacity={night * 0.9} />
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={night * 0.85} f={f} />
      <Tanah xray={xray} night={night} />
      {HOUSES.filter((h) => near(h.x, h.z, 60)).map((h, i) => <Glb key={i} path={KIT + `kampung/${h.n}.glb`} position={[h.x, 0, h.z]} rotation={[0, h.r, 0]} />)}
      {TREES.filter(([x, z]) => near(x, z, 60)).map(([x, z, n], i) => <Glb key={`t${i}`} path={KIT + `nature/${n}`} position={[x, 0, z]} rotation={[0, rnd(i) * 6, 0]} />)}
      {[[-4.5, -6], [4.6, -16], [-4.6, -28]].map(([x, z], i) => (near(x, z, 55) ? <Glb key={`p${i}`} path={KIT + "kampung/tiang_listrik.glb"} position={[x, 0, z]} /> : null))}

      {/* sumur kampung */}
      <Sumur position={SUMUR_MBAH} timba={timbaMbah} />
      <Papan position={[1.9, 0, -0.9]} rotY={-0.5} w={2.2} h={1.15} draw={drawWajib} />
      {near(SUMUR_WARGA[0], SUMUR_WARGA[2], 50) && <Sumur position={SUMUR_WARGA} />}
      {near(SUMUR_TUTUP[0], SUMUR_TUTUP[2], 50) && (
        <>
          <Sumur position={SUMUR_TUTUP} kerekan={false} lid={f >= ls(2) - 10 ? smooth((f - ls(2) + 10) / 18) : 1} />
          <Papan position={[8.0, 0, -18.6]} rotY={0.3} w={1.6} h={0.85} draw={drawTutup} legs={0.9} />
        </>
      )}
      <Sumur position={SUMUR_RAKA} murk={murk} timba={timbaRaka} xray={xray} water="#6aaab0" />
      {lubang > 0 && (
        <group position={[4, 0, -40]}>
          <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.25 + 0.2 * lubang}><circleGeometry args={[1, 20]} /><meshStandardMaterial color="#3a2818" roughness={1} /></mesh>
          <mesh position={[0.62, 0, -0.35]} scale={[0.32 * lubang + 0.02, 0.2 * lubang + 0.01, 0.26 * lubang + 0.02]}><sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#7a5a3c" roughness={1} /></mesh>
        </group>
      )}
      {f >= wf(11, 4) && f < ls(12) && [0, 1, 2].map((k) => <Percik key={`pg${k}`} f={f} t0={wf(11, 4) + k * 30} at={[4, 0.02, -40]} size={0.45} color="#8a6a48" />)}
      {kakusOn && <group position={[kakusX, 0, -40]} scale={[1, Math.max(0.01, dig), 1]}><Kakus position={[0, 0, 0]} xray={xray} f={f} door={door} /></group>}
      <Penampang xray={xray} plume={f < ls(22) ? 0 : lerp(0.35, 1, clamp01((f - ls(25) + 10) / 70)) * (1 - smooth((f - ls(27) - 20) / 40))} f={f} pitX={kakusX} />
      <Meteran from={[SUMUR_RAKA[0] + 0.8, 0, -41.3]} len={3.2} shown={f >= ls(11) + 25 && f < ls(13) ? smooth((f - ls(11) - 25) / 30) : f >= ls(25) && f < ls(26) + 10 ? 1 : 0} label="4 m" cam={cam.pos} />
      <Meteran from={[SUMUR_RAKA[0] + 0.8, 0, -41.6]} len={9.2} shown={f >= ls(26) && f < ls(28) ? smooth((f - ls(26) - 10) / 50) : 0} label="MIN 10 m" color="#5ad07a" cam={cam.pos} />
      {f >= ls(13) - 10 && f < ls(16) && <Papan position={[-0.9, 0, -37.4]} rotY={0.1} w={0.9} h={1.1} legs={0.5} draw={MINGGU[f < ls(14) ? 0 : f < ls(15) ? 1 : 2]} />}
      {f >= ls(12) - 20 && f < ls(13) + 10 && <Tungku position={[-4, 0, -38.3]} f={f} fry={smooth((f - wf(12, 4) + 6) / 16)} />}

      {/* lele */}
      {near(0, 0, 30) && LM.map((l, i) => <Lele key={`m${i}`} position={[l.x, l.y, l.z]} heading={l.h} f={f} seed={i} scale={0.75} />)}
      {near(0, -40, 30) && LR.map((l, i) => (showR(i) ? <Lele key={`r${i}`} position={[l.x, l.y, l.z]} heading={l.h} f={f} seed={i + 3} lemas={l.lemas} scale={0.75} /> : null))}
      {f >= ls(6) && f < ls(7) + 10 && [wf(6, 0), wf(6, 3), wf(6, 4)].map((t, i) => <Percik key={`pm${i}`} f={f} t0={t} at={[LM[i].x, WATER_Y + 0.01, LM[i].z]} size={0.7} />)}
      {f >= ls(29) && f < ls(30) + 30 && [wf(29, 0), wf(29, 1), wf(29, 2)].map((t, i) => <Percik key={`pr${i}`} f={f} t0={t} at={[LR[i].x, WATER_Y + 0.01, LR[i].z]} size={0.7} />)}
      {f >= ls(19) && f < ls(20) && <Percik f={f} t0={wf(19, 2)} at={[LR[0].x, WATER_Y + 0.01, LR[0].z]} size={0.35} color="#c8b48a" />}
      {/* sains: jentik dimakan, lele mengambil udara */}
      {f >= ls(22) && f < ls(24) && <Jentik center={[SUMUR_RAKA[0], WATER_Y, SUMUR_RAKA[2] - 0.12]} r={0.3} f={f} n={18} eaten={smooth((f - ls(22) - 20) / 70)} />}
      {f >= ls(22) && f < ls(25) && (
        <Lele position={[Math.sin(f * 0.03) * 0.14, f < ls(23) ? WATER_Y - 0.04 : lerp(WATER_Y - 0.7, WATER_Y - 0.02, Math.abs(Math.sin((f - ls(23)) * 0.04))), -40.12 + Math.cos(f * 0.03) * 0.12]} heading={f * 0.03 + Math.PI / 2} f={f} scale={0.85} tilt={f >= ls(23) && f < ls(24) ? -0.9 : 0} lemas={f >= ls(24) ? smooth((f - ls(24)) / 40) * 0.6 : 0} seed={9} />
      )}
      {f >= ls(23) && f < ls(24) && Array.from({ length: 4 }, (_, i) => { const t = ((f - ls(23)) * 0.03 + i / 4) % 1; return <mesh key={`b${i}`} position={[0.06, WATER_Y - 0.7 + t * 0.7, -40.1]} scale={0.02 + t * 0.02}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#e8f6ff" transparent opacity={0.7} roughness={0} /></mesh>; })}
      {/* lele dilempar Mbah (busur dari ember ke sumur) */}
      {lempar > 0 && lempar < 1 && [0, 1, 2].map((i) => <Lele key={`l${i}`} position={[lerp(-1.6, (i - 1) * 0.2, lempar), 0.6 + Math.sin(lempar * Math.PI) * 1.2 - lempar * 0.9, lerp(-38.6, -40.1, lempar)]} heading={1.6} tilt={lempar * 3} f={f} scale={0.8} seed={i} />)}
      {f >= wf(18, 1) + 18 && f < wf(18, 1) + 55 && <Percik f={f} t0={wf(18, 1) + 18} at={[0, WATER_Y + 0.01, -40]} size={1.1} />}

      {f < 80 && [8, 30, 52].map((t, i) => <Percik key={`ph${i}`} f={f} t0={t} at={[LM[i].x, WATER_Y + 0.01, LM[i].z]} size={0.6} />)}
      {/* dedak */}
      <Dedak f={f} t0={0} t1={70} from={[-0.6, 1.25, 0.2]} to={[0, WATER_Y, 0]} />
      <Dedak f={f} t0={wf(5, 4)} t1={ls(6) + 10} from={[-0.6, 1.15, 0.2]} to={[0, WATER_Y, 0]} />
      <Dedak f={f} t0={wf(28, 3)} t1={ls(29) + 10} from={[-0.62, 1.0, -39.88]} to={[0, WATER_Y, -40]} />

      {/* ember & pelita Mbah */}
      {f >= ls(16) - 10 && f < ls(19) && <EmberMbah position={emberP} f={f} lele={emberLele} />}
      {f >= ls(32) && <EmberMbah position={[-1.6, 0, -38.6]} f={f} lele={f < ls(33) + 10 ? 3 : 0} reveal={reveal} />}
      <Pelita position={[mbahP[0] - 0.3, 0.95, mbahP[1] + 0.1]} f={f} on={mbahShown ? night : 0} />
      <Pelita position={[-6.2, 1.2, -38.8]} f={f} on={night * 0.8} />

      {/* tokoh (billboard 2D gaya Hacker Gagal) */}
      {mbahShown && <RetroCard {...kerja(stand(MBAH, f >= ls(16) && f < ls(17) ? "tegang" : "tegak", mbahMood, 11, [[ls(20) + 5, "nod", 1], [ls(4) + 20, "shake", 0.6]], [], { hairColor: "#d8d4cc", back: f >= ls(33) + 60 }), "mbah")} position={[mbahP[0], 0.05 + (f >= ls(33) + 60 && pulang < 1 ? Math.abs(Math.sin(f * 0.35)) * 0.04 : 0), mbahP[1]]} height={1.5} card={CARD_PBR} />}
      {f >= ls(3) && f < ls(10) && !(f >= ls(7) && f < ls(8)) && near(rakaA[0], rakaA[1], 30) && (
        <RetroCard p={stand(RAKA, f < ls(3) + 90 ? "santai" : "sombong", rakaMood, 3, [[ls(4) + 10, "tilt", 1]], [[ls(4) + 8, "tunjuk", 1], [ls(3) + 70, "emph", 1]])} position={[rakaA[0], 0.05 + (f < ls(3) + 90 ? Math.abs(Math.sin(f * 0.45)) * 0.05 : 0), rakaA[1]]} height={1.74} card={CARD_PBR} />
      )}
      {f >= ls(10) + 30 && f < ls(32) && near(rh.p[0], rh.p[1], 35) && (
        <RetroCard {...kerja(stand(RAKA, rh.st, rh.md, 3, f >= ls(15) && f < ls(16) ? [[ls(15) + 20, "shake", 1]] : [], rh.g, rh.extra), "raka")} position={[rh.p[0], 0.05, rh.p[1]]} height={1.74} card={CARD_PBR} />
      )}
      {f >= ls(33) + 40 && <RetroCard p={stand(RAKA, "santai", [[0, "kaget"], [ls(33) + 80, "senang"]], 3, [[ls(33) + 70, "nod", 1]])} position={[0.5, 0.05, -41.4]} height={1.74} card={CARD_PBR} />}
      {f >= ls(14) && f < ls(15) && <RetroCard p={stand(ADIK, "tegang", [[0, "kaget"]], 7, [], [[ls(14) + 5, "pegang", 1]], { sweat: true })} position={[adikP[0], 0.05 + Math.abs(Math.sin(f * 0.9)) * 0.06, adikP[1]]} height={1.2} card={CARD_PBR} />}
      {f >= ls(12) - 10 && f < ls(13) && <RetroCard p={stand(ADIK, "senang", [[0, "senang"], [wf(12, 4), "tertawa"]], 7)} position={[-4.9, 0.05, -37.4]} height={1.2} card={CARD_PBR} />}
      {/* warga antre ember (baris 8) & menonton */}
      {((f >= ls(8) && f < ls(9)) || f < ls(2) + 20) && WARGA.map((w, i) => {
        const P: [number, number][] = f < ls(2) + 20 ? [[-5.3, -10.6], [-8.6, -10.8], [-6.0, -13.8]] : [[-2.4, 2.4], [-1.3, 3.3], [-0.2, 4.1]];
        if (!near(P[i][0], P[i][1], 30)) return null;
        return <RetroCard key={i} p={stand(w, f >= ls(8) ? "duduk" : "tegak", [[0, "datar"], [ls(8) + 20, "curiga"]], 20 + i)} position={[P[i][0], 0.05, P[i][1]]} height={1.6} card={CARD_PBR} />;
      })}

      <CinePost
        look={{
          exposure: 1.1 - night * 0.25,
          env: 0.5 * (1 - night * 0.7),
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2 + night * 0.25,
          dof: { focus: cam.look, range: 12, blur: 1.5 },
          vignette: { offset: 0.32, darkness: 0.38 + night * 0.15 },
          grade,
        }}
      />
    </>
  );
};

export const LeleSumur: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.05, far: 900, position: [2, 3.4, 2.6] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(LS_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const LS_PICKS = [30, 520, 700, 1000, 1105, 1195, 1415, 1590, 2410, 2462, 2530, 2745];
/** lembar kontak lama (34 frame) */
export const LS_PICKS_LAMA = [0, 120, 230, 340, 430, 500, 600, 680, 760, 840, 900, 1000, 1100, 1200, 1290, 1380, 1470, 1540, 1610, 1700, 1760, 1860, 1990, 2120, 2220, 2320, 2430, 2520, 2600, 2670, 2750, 2820, 2900, 2985];
export const PratinjauLeleSumur: React.FC = () => (
  <AbsoluteFill>
    {LS_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={LS_FRAMES} layout="none">
        <SeqGate i={i}>
          <LeleSumur withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === LS_PICKS[i] ? <>{children}</> : null;
};
