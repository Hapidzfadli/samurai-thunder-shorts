/* ================================================================== */
/* "PAWANG HUJAN MOTOR" — komedi eskalasi 71 dtk @30 fps.              */
/* Satu dunia kampung memanjang ke arah -Z (maju/mundur): halaman →     */
/* lapangan parkir motor 5×4 → sawah berpetak di belakang rumah →      */
/* tenda hajatan → halaman pasir → pos akhir (BMKG & pawang).          */
/* Suara: ElevenLabs (linimasa kata di data/timing.json).              */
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
import { RetroCard, CARD } from "../../characters";
import type { RetroParams } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, rnd, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import TIMING from "./data/timing.json";
import { KAMU, IBU, PETANI, BMKG, PAWANG, MEMPELAI_PRIA, MEMPELAI_WANITA, WARGA } from "./cast";
import { Hujan, LangitBiru, Awan, AwanMungil, Tanah, Sawah, Motor, Jemuran, Papan, Tenda, Pelangi, AsapDupa, Ember, Detergen, KIT } from "./dunia";

export const PH_FRAMES: number = TIMING.total;
const FPS = 30;

/** Interpolasi kubik monoton (PCHIP) per komponen: halus tanpa overshoot melewati keyframe (Catmull-Rom meleset saat lompatan jauh). */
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
const SUBS = buildSubs(TIMING as Timing, ["hujan", "sabunnya", "gerimis", "kering", "basah", "kebanjiran", "nangis", "pasir", "kinclong", "marah", "bmkg", "akurat", "pawang", "detergen", "jemuran"]);
export const PH_AUDIO = "audio/pawang_hujan_master.mp3";

const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const ls = (i: number) => (TIMING.lineStarts as number[])[i];

/* ---------------------------------------------------------------- tabel waktu global (frame desain) */
const RAIN: number[][] = [[0, 0], [262, 0], [300, 0.25], [374, 0.35], [442, 0.75], [540, 0.8], [600, 0.5], [660, 0.9], [900, 0.95], [1050, 0.9], [1095, 0], [1500, 0], [1790, 0], [1830, 0.5], [1872, 0.95], [1990, 0.9], [2040, 0]];
const WET: number[][] = [[0, 0], [800, 0], [880, 1], [1240, 1], [1300, 0.05], [1400, 0.05], [1440, 0.9], [1500, 0.3], [2136, 0.35]];
const rainAt = (f: number) => clamp01(spline(RAIN, f)[0]);
const wetAt = (f: number) => clamp01(spline(WET, f)[0]);
const FLOOD = (f: number) => smooth((f - ls(12)) / 70) * (1 - smooth((f - ls(13) + 20) / 25));

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] — maju/mundur sepanjang -Z, naik/turun, orbit */
const CAM: number[][] = [
  [0, -3.5, 1.7, 6.5, 0.9, 1.2, -1.4, 44, -5],
  [90, -1.0, 1.9, 6.0, 1.6, 1.1, -1.6, 44, 2],
  [ls(1), -5.2, 2.0, 3.8, -2.2, 0.9, -1.6, 44, 6],
  [170, -4.6, 2.2, 4.2, -2.2, 0.9, -1.6, 44, 3],
  [ls(2), 0.5, 2.6, 9.0, 0.6, 1.1, -1.5, 46, 0],
  [250, 0.8, 2.8, 9.2, 0.6, 1.2, -1.5, 46, 0],
  [ls(3), 1.0, 5.8, 10.0, 0.5, 3.0, -2.5, 46, -8],
  [330, 3.5, 3.4, 8.0, 0.5, 2.2, -2.0, 44, -3],
  [ls(4), 2.5, 2.2, 5.5, -2.4, 0.9, -2.0, 44, 2],
  [414, -1.8, 2.4, 2.0, 0, 0.9, -14, 46, 0],
  [ls(5), -2.2, 3.0, -6.0, 0, 1.0, -24, 46, 5],
  [480, -7.0, 3.4, -9.0, 0, 1.0, -24, 46, 2],
  [ls(6), 4.5, 2.6, -5.5, -3, 1.2, -10, 44, -4],
  [560, 5.5, 2.6, -5.0, -3, 1.2, -10, 44, 0],
  [ls(7), 3.0, 5.5, -25, 0, 0.5, -70, 48, 5],
  [625, -4.0, 6.0, -46, 5, 0.3, -82, 48, -4],
  [ls(8), -3.0, 7.0, -50, 3, 0.2, -84, 48, -4],
  [672, 8.0, 5.0, -8, 0, 0.8, -22, 46, 6],
  [700, 9.0, 3.4, -6.5, 0, 0.9, -21, 46, 3],
  [ls(9), 10.0, 6.0, -4.0, 0, 1.0, -23, 48, 8],
  [780, -9.5, 4.5, -5.0, 0, 1.0, -23, 48, -6],
  [ls(10), -4.0, 7.0, -32, 0, 0, -82, 48, 0],
  [850, 4.0, 6.2, -48, -4, 0, -88, 48, 5],
  [880, 0, 9.5, -44, 0, 0, -86, 50, 0],
  [ls(11), 6.0, 3.4, -48, 14, 1.2, -62, 46, -5],
  [935, 10.5, 3.0, -52, 15, 1.3, -63, 46, 3],
  [ls(12), 20.0, 3.0, -54, 15, 1.1, -63, 46, 5],
  [1040, 12.5, 2.6, -52, 15, 1.0, -63, 44, -2],
  [ls(13) - 8, 6.0, 5.0, -30, 0, 1.0, -12, 46, 6],
  [ls(13) + 10, 1.4, 2.2, 1.0, -3.2, 0.9, -6, 44, 0],
  [ls(14), 1.8, 1.9, 0.0, -3.2, 0.9, -6, 44, 0],
  [1214, 1.4, 2.0, 0.6, -3.2, 0.95, -6, 44, 0],
  [ls(15) - 6, 4.0, 6.0, -38, -3, 0.3, -84, 48, 8],
  [ls(15) + 30, 0, 6.5, -44, 0, 0.3, -86, 48, -3],
  [ls(16), 5.0, 2.4, -44, 0.6, 1.2, -54.5, 44, 4],
  [1410, -4.0, 2.6, -45, 1.0, 1.2, -55, 44, -4],
  [ls(17), -3.5, 2.4, -44, 2.0, 1.3, -55, 44, -3],
  [ls(19), 6.0, 3.2, -44.5, 1.5, 1.3, -55, 46, 4],
  [ls(20), 1.0, 2.4, -44, 3.0, 1.3, -55, 44, -3],
  [ls(22), -1.0, 2.0, -44.5, 3.0, 0.9, -54.5, 44, 0],
  [ls(23), 0.0, 6.0, -34, 1.5, 1.5, -55, 46, -3],
  [ls(24), 0.5, 3.2, -38, 1.8, 1.5, -55, 46, 0],
  [PH_FRAMES, 0.5, 3.2, -38.5, 1.8, 1.5, -55, 46, 0],
];
const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(CAM, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/* ---------------------------------------------------------------- tata letak: lapangan parkir 5 kolom × 4 baris, datang satu per satu */
const SLOTX = [-4, -2, 0, 2, 4], ROWZ = [-27, -24, -21, -18], COLORDER = [2, 1, 3, 0, 4];
const SPAWN_Z = 8, SPEED = 12; // m/dtk
const MCOL = ["#d6492f", "#2f7fd6", "#2f9a5a", "#e0a020", "#8a4ac0"];
const slotOf = (k: number) => ({ x: SLOTX[COLORDER[k % 5]], z: ROWZ[Math.floor(k / 5)] });
const arriveAt = (k: number) => (k === 0 ? ls(4) + 60 : k < 5 ? ls(5) + 10 + (k - 1) * 20 : ls(8) + 30 + (k - 5) * 10);
const YARD_MOTOR: Vec3 = [-2.6, 0, -1.8];
const JEMUR_A: Vec3 = [3.4, 0, -2.2];
/** posisi/arah/putaran roda motor ke-k pada frame f (null = belum muncul) */
const motorAt = (k: number, f: number) => {
  const { x, z } = slotOf(k), TA = arriveAt(k);
  if (k === 0) {
    const t0 = TA - 80, u = clamp01((f - t0) / 80);
    if (f < t0) return { pos: YARD_MOTOR, rotY: 0, spin: 0 };
    const s = 0.5 * u + 0.5 * (1 - (1 - u) * (1 - u)), turn = smooth(u / 0.25);
    return { pos: [lerp(YARD_MOTOR[0], x, smooth(u * 1.1)), 0, lerp(YARD_MOTOR[2], z, s)] as Vec3, rotY: lerp(0, Math.PI / 2, turn), spin: s * 26 };
  }
  const D = ((SPAWN_Z - z) / SPEED) * FPS, t0 = TA - D;
  if (f < t0) return null;
  const u = clamp01((f - t0) / D), s = 0.5 * u + 0.5 * (1 - (1 - u) * (1 - u));
  return { pos: [x, 0, lerp(SPAWN_Z, z, s)] as Vec3, rotY: Math.PI / 2, spin: s * (SPAWN_Z - z) / 0.36 };
};
const foamOf = (k: number, f: number) => {
  const gone = 1 - smooth((f - ls(13)) / 30);
  const st = k === 0 ? ls(1) + 10 : arriveAt(k) + 8;
  const dur = k === 0 ? 90 : 36;
  return smooth((f - st) / dur) * gone;
};
/** jemuran RT: 10 di kiri + 10 di kanan lapangan, baju muncul satu per satu */
const JEM = Array.from({ length: 20 }, (_, m) => ({ x: m < 10 ? -8.4 : 8.4, z: -10 - (m % 10) * 3.4, rotY: m < 10 ? Math.PI / 2 : -Math.PI / 2, t0: ls(9) + 10 + m * 3 }));

/* ---------------------------------------------------------------- penjadwalan tokoh: [frame, x, z]; hop dekat = geser, hop jauh = lompat */
const KAMU_KEYS: number[][] = [
  [ls(1) - 6, 3.9, -1.1], [ls(1) + 20, -1.5, -0.8], [ls(4) + 5, -1.5, -0.8], [ls(4) + 60, 0.4, -15.6],
  [ls(6) - 20, 0.4, -15.6], [ls(6) + 10, -0.4, -10.8], [ls(8) + 30, -0.4, -10.8], [ls(8) + 70, 0.4, -15.6],
  [ls(9), 0.4, -15.6], [ls(9) + 50, -1.0, -20.0], [ls(10) - 20, 1.4, -14.8], [ls(11) - 14, 1.4, -14.8],
  [ls(11) - 12, 13.0, -60.0], [ls(13) - 14, 13.0, -60.0], [ls(13) - 12, -1.2, -5.2], [ls(15) - 14, -1.2, -5.2],
  [ls(15) - 12, -0.6, -54.4], [PH_FRAMES, -0.6, -54.4],
];
const STEP_JUMP = (keys: number[][], f: number) => {
  let i = 0;
  while (i + 1 < keys.length && f >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const far = Math.hypot(b[1] - a[1], b[2] - a[2]) > 18;
  const k = far ? (f >= b[0] ? 1 : 0) : smooth((f - a[0]) / Math.max(1, b[0] - a[0]));
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), k > 0 && k < 1 ? 1 : 0];
};
const slide = (f: number, a: number, b: number, p0: [number, number], p1: [number, number]): [number, number] => {
  const k = smooth((f - a) / Math.max(1, b - a));
  return [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)];
};

/* ---------------------------------------------------------------- papan gag */
const drawGang = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f5ecd0"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#3a6ea5"; c.lineWidth = 16; c.strokeRect(10, 10, W - 20, H - 20);
  c.fillStyle = "#1f3b5c"; c.textAlign = "center"; c.textBaseline = "middle";
  c.font = "800 120px PoppinsXB, Arial Black, sans-serif"; c.fillText("CUCI MOTOR RT 05", W / 2, H * 0.36);
  c.fillStyle = "#c0392b"; c.font = "800 84px PoppinsXB, Arial Black, sans-serif"; c.fillText("GRATIS. HUJAN: ±10 MENIT", W / 2, H * 0.72);
};
const drawJadwal = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fdf6e0"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#6a4a2a"; c.lineWidth = 14; c.strokeRect(10, 10, W - 20, H - 20);
  c.textAlign = "left"; c.textBaseline = "middle";
  c.font = "800 96px PoppinsXB, Arial Black, sans-serif";
  c.fillStyle = "#2f6db5"; c.fillText("SENIN : HUJAN", 90, H * 0.3);
  c.fillStyle = "#e08a1c"; c.fillText("SABTU : CERAH", 90, H * 0.64);
  c.fillStyle = "#7a7a7a"; c.font = "700 60px PoppinsXB, Arial Black, sans-serif"; c.fillText("(jangan lupa jemuran)", 90, H * 0.88);
};
const drawPawang = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#1c1b22"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#d9b44a"; c.lineWidth = 14; c.strokeRect(10, 10, W - 20, H - 20);
  c.fillStyle = "#d9b44a"; c.textAlign = "center"; c.textBaseline = "middle";
  c.font = "800 100px PoppinsXB, Arial Black, sans-serif"; c.fillText("JASA PAWANG HUJAN", W / 2, H * 0.36);
  c.fillStyle = "#ffffff"; c.font = "800 70px PoppinsXB, Arial Black, sans-serif"; c.fillText("SEJAK 1987 · GARANSI CERAH", W / 2, H * 0.74);
};

/* ---------------------------------------------------------------- rumah (lorong kiri/kanan sepanjang -Z) & tiang */
const HOUSE_Z = [-2, -13, -24, -35, -46];
const HOUSES = HOUSE_Z.flatMap((z, i) => [
  { n: ["rumah_a", "rumah_b", "rumah_c"][i % 3], x: -14, z, r: Math.PI / 2 },
  { n: ["rumah_c", "rumah_a", "rumah_b"][i % 3], x: 14, z: z - 3, r: -Math.PI / 2 },
]);
const POLES = [6, -8, -22, -36, -50].flatMap((z) => [{ x: -7.4, z }, { x: 7.4, z: z - 4 }]);

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const rain = rainAt(f), wet = wetAt(f), dark = clamp01(rain * 1.15);
  const sky = useMemo(() => skyMat(4.0), []);
  const grey = useMemo(() => new THREE.Color("#7f8a99"), []);
  const fogCol = useMemo(() => new THREE.Color("#f0c999").lerp(grey, dark * 0.85), [dark, grey]);
  const sunI = 4.0 * (1 - 0.72 * dark);
  const near = (x: number, z: number, r = 40) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) < r;
  const tenda = FLOOD(f);

  /* ---- kamu: menjemur baju satu per satu → menggosok motor → dst ---- */
  const hangIdx = clamp01((f - 8) / 88) * 8;
  let [kx, kz, kmove] = f < ls(1) - 6 ? [JEMUR_A[0] - 1.3 + Math.min(7, hangIdx) * 0.37 - 0.75, -1.1, 0] : STEP_JUMP(KAMU_KEYS, f);
  const scrubbing = (f > ls(1) + 24 && f < ls(4)) || (f > ls(13) + 12 && f < ls(14) + 50) || (f > ls(8) + 70 && f < ls(11) - 14);
  if (scrubbing) kx += Math.sin(f * 0.5) * 0.11;
  const hangHop = f < ls(1) ? Math.abs(Math.sin(hangIdx * Math.PI)) * 0.1 : 0;
  const stK: [number, Stance][] = [[0, "santai"], [ls(2), "tegang"], [ls(8), "sombong"], [ls(11), "tegang"], [ls(14), "senang"], [ls(15), "tegang"], [ls(16), "sombong"], [ls(23), "senang"]];
  const mdK: [number, Mood][] = [[0, "nyengir"], [ls(1), "senang"], [ls(3), "kaget"], [ls(4), "curiga"], [ls(8), "sombong"], [ls(11), "kaget"], [ls(13), "nyengir"], [ls(15), "kaget"], [ls(16), "senang"], [ls(18), "sombong"], [ls(20), "kaget"], [ls(22), "sombong"], [ls(23), "tertawa"]];
  const emph: [number, "emph"][] = Array.from({ length: 8 }, (_, i) => [8 + i * 11, "emph"] as [number, "emph"]);
  const pK: RetroParams = { ...KAMU, ...bodyAt(f, { stances: stK, fps: FPS, seed: 1, gestures: [...emph.map(([t]) => [t, "emph", 0.8] as [number, "emph", number]), [ls(8) + 20, "tunjuk", 1], [ls(16) + 40, "tunjuk", 1], [ls(23) + 20, "cheer", 1]] }), ...faceAt(f, { moods: mdK, fps: FPS, seed: 3, hits: [[ls(3) + 20, "shake", 1], [ls(12) + 10, "shake", 1], [ls(15) + 20, "shake", 1]] }) } as RetroParams;
  const hop = (kmove ? Math.abs(Math.sin(f * 0.6)) * 0.1 : 0) + hangHop;

  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, hits: [number, "nod" | "shake" | "tilt", number][] = []) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }) }) as RetroParams;

  const hangShown = f < ls(1) ? Math.min(8, hangIdx + 0.3) : 8;
  const ibuX = slide(f, ls(5) + 10, ls(6) - 10, [-5, -32], [-4.4, -9.5]);
  const petX = slide(f, ls(6) + 10, ls(6) + 60, [4.5, -36], [-2.6, -9.8]);
  const bmkgP = slide(f, ls(17), ls(17) + 60, [14, -57], [2.6, -54.2]);
  const pawP = slide(f, ls(20), ls(20) + 70, [16, -56], [4.8, -54.4]);

  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.0065 + dark * 0.014]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.9 - dark * 0.3]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI}
        color="#ffc98c"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={110}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1 - dark} />
        <mesh scale={380}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#6b7584" side={THREE.BackSide} transparent opacity={dark * 0.88} fog={false} depthWrite={false} /></mesh>
      </group>
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={dark} f={f} />
      <Tanah wet={wet * 0.4 + dark * 0.6} />
      <Sawah cx={0} cz={-90} w={72} d={44} nx={6} nz={4} wet={wet} />
      {HOUSES.filter((h) => near(h.x, h.z, 55)).map((h, i) => <Glb key={i} path={KIT + `kampung/${h.n}.glb`} position={[h.x, 0, h.z]} rotation={[0, h.r, 0]} />)}
      {POLES.filter((q) => near(q.x, q.z, 55)).map((q, i) => <Glb key={i} path={KIT + "kampung/tiang_listrik.glb"} position={[q.x, 0, q.z]} />)}
      <Papan position={[6.8, 0, -6.5]} rotY={-0.3} w={2.2} h={1.1} draw={drawGang} />
      <Papan position={[3.6, 0, -58.4]} rotY={0.1} w={2.0} h={1.1} draw={drawJadwal} />
      <Papan position={[-5.2, 0, -57.6]} rotY={0.25} w={1.9} h={1.0} draw={drawPawang} />

      {/* halaman kamu: jemuran (baju jatuh satu per satu) + ember busa */}
      <Jemuran position={JEMUR_A} f={f} wet={dark} shown={hangShown} />
      <Ember position={[-1.0, 0, -0.5]} pasir={0} />
      <AwanMungil at={[kx + 1.0, 3.7 + Math.sin(f * 0.06) * 0.08, kz - 1.2]} size={smooth((f - ls(3)) / 40) * (1 - smooth((f - ls(5) - 10) / 40)) * 1.2} f={f} rain={rain} />

      {/* 20 motor: datang satu per satu, parkir rapi 5 kolom × 4 baris */}
      {Array.from({ length: 20 }, (_, k) => {
        const m = motorAt(k, f);
        if (!m || !near(m.pos[0], m.pos[2], 45)) return null;
        return <Motor key={k} position={m.pos} rotY={m.rotY} spin={m.spin} color={MCOL[k % 5]} f={f} foam={foamOf(k, f)} seed={k + 2} />;
      })}
      {/* 20 jemuran se-RT */}
      {JEM.map((j, m) => (f >= j.t0 && f < ls(15) && near(j.x, j.z, 40) ? <Jemuran key={m} position={[j.x, 0, j.z]} rotY={j.rotY} f={f} wet={dark} shown={Math.min(8, (f - j.t0) / 6)} seed={m} /> : null))}

      {/* motor setelah pasir: kinclong */}
      {f >= ls(13) - 30 && f < ls(15) + 20 && (
        <>
          <Motor position={[-3.4, 0, -6]} f={f} color="#d6492f" foam={0} shine={smooth((f - ls(13) - 40) / 40)} seed={50} />
          <Ember position={[-1.9, 0, -5.2]} pasir={f > ls(13) ? 1 : 0} />
          {f > ls(13) + 20 && f < ls(15) && (
            <group position={[-3.4, 1.2, -6]}>{Array.from({ length: 24 }, (_, i) => { const t = ((f - ls(13) - 20) * 0.04 + i / 24) % 1; return <mesh key={i} position={[(rnd(i) - 0.5) * 0.9, 1.2 - t * 1.2, 0.2 + (rnd(i + 9) - 0.5) * 0.3]} scale={0.035}><sphereGeometry args={[1, 6, 5]} /><meshStandardMaterial color="#d9b878" /></mesh>; })}</group>
          )}
        </>
      )}
      <Tenda position={[15, 0, -64]} flood={tenda} f={f} />
      <Detergen position={[7.0, 0.31, -53.4]} />
      <AsapDupa at={[5.6, 0, -53.6]} f={f} amount={f >= ls(20) ? 1 - smooth((f - ls(22) - 10) / 40) : 0} />
      <Pelangi position={[0, 0, -110]} opacity={smooth((f - ls(23) + 10) / 40)} />
      <Hujan f={f} center={[(cam.pos[0] + cam.look[0]) / 2, 0, (cam.pos[2] + cam.look[2]) / 2]} box={[30, 12, 40]} int={rain} />

      {/* tokoh (billboard 2D gaya Hacker Gagal) */}
      <RetroCard p={pK} position={[kx, 0.05 + hop, kz]} height={1.75} card={CARD_PBR} />
      {f >= ls(5) + 10 && f < ls(8) + 50 && <RetroCard p={stand(IBU, "santai", [[0, "senang"], [ls(6) + 30, "kaget"], [ls(7), "senang"]], 11)} position={[ibuX[0], 0.05, ibuX[1]]} height={1.6} card={CARD_PBR} />}
      {f >= ls(6) + 10 && f < ls(7) && <RetroCard p={stand(PETANI, "tegak", [[0, "datar"]], 12)} position={[petX[0], 0.05, petX[1]]} height={1.7} card={CARD_PBR} />}
      {((f >= ls(7) && f < ls(8) + 40) || (f >= ls(10) - 10 && f < ls(11) - 20)) && <RetroCard p={stand(PETANI, "santai", f < ls(10) ? [[0, "datar"], [ls(7) + 20, "sedih" as Mood]] : [[0, "senang"], [ls(10), "tertawa"]], 14)} position={[-3.0, 0.3, -58.5]} height={1.7} card={CARD_PBR} />}
      {f >= ls(15) - 12 && f < ls(17) + 40 && (
        <>
          <RetroCard p={stand(PETANI, "tegang", [[0, "marah"]], 15, [[ls(15) + 30, "shake", 1]])} position={[-3.4, 0.05, -53.2]} height={1.7} card={CARD_PBR} />
          <RetroCard p={stand(IBU, "tegang", [[0, "marah"]], 13, [[ls(15) + 40, "shake", 1]])} position={[-5.2, 0.05, -53.6]} height={1.6} card={CARD_PBR} />
        </>
      )}
      {WARGA.map((w, i) => {
        const P: [number, number][] = [[-6, -19], [-6.2, -24], [6, -20], [6.2, -25], [-6, -14]];
        return f >= ls(8) + 20 && f < ls(11) - 14 && near(P[i][0], P[i][1], 35) ? <RetroCard key={i} p={stand(w, i % 2 ? "senang" : "santai", [[0, "senang"], [ls(10), "tertawa"]], 20 + i)} position={[P[i][0] + Math.sin(f * 0.5 + i) * 0.1, 0.05, P[i][1]]} height={1.55 + (i % 3) * 0.06} card={CARD_PBR} /> : null;
      })}
      {f >= ls(11) - 10 && f < ls(13) + 10 && (
        <>
          <RetroCard p={{ ...stand(MEMPELAI_PRIA, "tegang", [[0, "kaget"], [ls(12) + 20, "kaget"]], 31), expr: "sedih" } as RetroParams} position={[14.2, 0.05 + tenda * 0.05, -59.6]} height={1.75} card={CARD_PBR} />
          <RetroCard p={{ ...stand(MEMPELAI_WANITA, "tegang", [[0, "kaget"], [ls(12) + 20, "kaget"]], 32), expr: "sedih" } as RetroParams} position={[15.9, 0.05 + tenda * 0.05, -59.5]} height={1.65} card={CARD_PBR} />
        </>
      )}
      {f >= ls(17) && <RetroCard p={stand(BMKG, "tegak", [[0, "datar"], [ls(18), "kaget"], [ls(19), "senang"]], 41)} position={[bmkgP[0], 0.05, bmkgP[1]]} height={1.78} card={CARD_PBR} />}
      {f >= ls(20) && <RetroCard p={stand(PAWANG, "sombong", [[0, "sombong"], [ls(21), "marah"], [ls(22), "kaget"], [ls(23), "marah"]], 51, [[ls(22) + 20, "shake", 1]])} position={[pawP[0], 0.05, pawP[1]]} height={1.75} card={CARD_PBR} />}

      <CinePost
        look={{
          exposure: 1.1,
          env: 0.5 * (1 - dark * 0.35),
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2,
          dof: { focus: cam.look, range: 14, blur: 1.6 },
          vignette: { offset: 0.32, darkness: 0.38 },
          grade: { shadows: dark > 0.3 ? "#2c3a58" : "#3c4c70", highlights: dark > 0.3 ? "#cfe0f2" : "#ffd49a", amount: 0.2 + (1 - dark) * 0.12 },
        }}
      />
    </>
  );
};

export const PawangHujan: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 38, near: 0.1, far: 900, position: [4.6, 1.7, 5.6] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(PH_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const PH_PICKS = [0, 60, 110, 200, 300, 400, 470, 560, 700, 840, 940, 1020, 1130, 1200, 1300, 1400, 1520, 1700, 1850, 1950, 2090];
export const PratinjauPawangHujan: React.FC = () => (
  <AbsoluteFill>
    {PH_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={PH_FRAMES} layout="none">
        <SeqGate i={i}>
          <PawangHujan withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === PH_PICKS[i] ? <>{children}</> : null;
};
