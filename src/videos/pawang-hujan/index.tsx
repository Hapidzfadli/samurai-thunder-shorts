/* ================================================================== */
/* "PAWANG HUJAN MOTOR" — komedi eskalasi 71 dtk @30 fps.              */
/* Satu dunia kampung memanjang di sumbu X; kamera terbang menyusuri:  */
/* halaman kamu → gang RT → sawah → tenda hajatan → halaman pasir →    */
/* kembali ke sawah (BMKG & pawang). Tokoh: gaya Hacker Gagal.         */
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
import { Hujan, LangitBiru, Awan, AwanMungil, Tanah, Sawah, Motor, Jemuran, Papan, Tenda, Pelangi, AsapDupa, Ember, Detergen, Busa, KIT } from "./dunia";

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
export const PH_AUDIO = "audio/pawang_hujan_motor_elevenlabs.mp3";

const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const ls = (i: number) => (TIMING.lineStarts as number[])[i];

/* ---------------------------------------------------------------- tabel waktu global (frame desain) */
const RAIN: number[][] = [[0, 0], [262, 0], [300, 0.25], [374, 0.35], [442, 0.75], [540, 0.8], [600, 0.5], [660, 0.9], [900, 0.95], [1050, 0.9], [1095, 0], [1500, 0], [1790, 0], [1830, 0.5], [1872, 0.95], [1990, 0.9], [2040, 0]];
const WET: number[][] = [[0, 0], [800, 0], [880, 1], [1240, 1], [1300, 0.05], [1400, 0.05], [1440, 0.9], [1500, 0.3], [2136, 0.35]];
const rainAt = (f: number) => clamp01(spline(RAIN, f)[0]);
const wetAt = (f: number) => clamp01(spline(WET, f)[0]);
const FLOOD = (f: number) => smooth((f - ls(12)) / 70) * (1 - smooth((f - ls(13) + 20) / 25));

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
const CAM: number[][] = [
  [0, 3.9, 1.7, 7.2, 3.0, 1.3, 0, 42, -6],
  [90, 5.4, 1.6, 7.2, 3.4, 1.2, 0, 42, 2],
  [ls(1), 7.6, 1.5, 7.2, 5.2, 0.9, -0.3, 42, 7],
  [160, 6.2, 1.5, 7.2, 4.6, 1.0, -0.3, 42, 2],
  [ls(2), 3.8, 2.0, 7.2, 4.2, 1.2, -0.5, 42, 0],
  [250, 4.2, 2.2, 7.2, 4.2, 1.5, -0.5, 42, 0],
  [ls(3), 3.4, 5.0, 8.5, 4.2, 3.2, -1, 42, -9],
  [330, 4.6, 3.4, 7.2, 5.0, 2.2, -0.4, 42, -3],
  [ls(4), 5.4, 2.0, 7.2, 5.2, 1.3, -0.3, 42, 2],
  [ls(5) - 6, 5.6, 1.9, 7.2, 5.4, 1.2, -0.3, 42, 0],
  [ls(5) + 20, 11.0, 2.5, 7.2, 10.6, 1.0, -0.4, 42, 8],
  [ls(6) - 4, 12.5, 2.2, 7.2, 12.0, 1.0, -0.4, 42, 4],
  [ls(6) + 24, 18.2, 1.6, 7.2, 17.4, 1.4, 0.2, 42, -5],
  [ls(7), 24.4, 2.9, 7.2, 28.0, 0.6, -6.0, 42, 4],
  [ls(7) + 50, 29.0, 2.6, 7.2, 33.0, 0.3, -7.0, 42, -3],
  [ls(8), 21.0, 1.9, 7.2, 22.0, 1.0, 0, 42, -5],
  [ls(9) - 20, 23.0, 2.0, 7.2, 25.0, 1.0, 0, 42, 4],
  [ls(9) + 30, 25.5, 6.6, 8.5, 28.0, 0.8, -2.0, 42, 9],
  [ls(10), 34.0, 2.4, 7.2, 38.0, 0.4, -8.0, 42, -6],
  [ls(10) + 60, 38.0, 3.0, 7.2, 42.0, 0.2, -8.0, 42, 4],
  [ls(11) - 8, 51.0, 2.6, 7.2, 56.0, 1.2, -1.0, 42, -6],
  [ls(11) + 40, 56.0, 2.4, 7.2, 60.0, 1.3, -1.2, 42, 4],
  [ls(12), 59.0, 2.1, 7.2, 62.0, 1.2, -1.2, 42, 0],
  [ls(12) + 60, 60.8, 2.1, 7.2, 62.2, 1.1, -1.2, 42, 0],
  [ls(13) - 4, 66.0, 1.9, 7.2, 68.5, 1.1, -0.6, 42, 8],
  [ls(13) + 12, 72.0, 1.8, 7.2, 74.0, 0.95, -0.3, 42, 4],
  [ls(14), 76.0, 1.4, 7.2, 74.2, 0.85, -0.3, 42, 0],
  [ls(14) + 50, 76.4, 1.5, 7.2, 74.4, 0.9, -0.3, 42, 0],
  [ls(15) - 4, 40.0, 3.2, 7.2, 36.5, 0.6, -6.0, 42, 8],
  [ls(15) + 30, 37.8, 1.9, 7.2, 36.2, 1.3, 0.0, 42, -3],
  [ls(16), 40.2, 1.9, 7.2, 40.4, 1.3, 0, 42, 4],
  [ls(16) + 60, 41.4, 1.7, 7.2, 40.8, 1.3, 0, 42, 0],
  [ls(17), 43.4, 1.7, 7.2, 43.2, 1.4, 0, 42, -4],
  [ls(18), 42.4, 1.55, 7.2, 43.0, 1.4, 0, 42, 0],
  [ls(19), 42.0, 2.1, 7.2, 42.0, 1.3, 0, 42, 4],
  [ls(20), 46.4, 1.5, 7.2, 45.0, 1.3, 0, 42, -5],
  [ls(21), 45.4, 1.5, 7.2, 44.8, 1.35, 0, 42, 0],
  [ls(22), 44.2, 1.15, 7.2, 43.8, 0.8, 0, 42, 0],
  [ls(23), 44.0, 3.8, 8.5, 43.6, 1.3, 0, 42, -3],
  [ls(24), 44.0, 2.2, 7.2, 43.8, 1.5, 0, 42, 0],
  [PH_FRAMES, 44.0, 2.2, 7.2, 43.8, 1.5, 0, 42, 0],
];
const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(CAM, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/* ---------------------------------------------------------------- penjadwalan tokoh: [frame, x, z] (lompat jauh saat kamera sedang terbang) */
const KAMU_KEYS: number[][] = [[0, 2.5, 0.9], [380, 2.5, 0.9], [420, 9.6, 0.9], [500, 9.6, 0.9], [ls(6) - 40, 9.6, 0.9], [ls(6), 16.0, 1.0], [ls(7) - 10, 16.0, 1.0], [ls(7), 22.0, 1.0], [ls(8), 22.0, 1.0], [ls(10) - 20, 36.0, 1.0], [ls(11) - 60, 36.0, 1.0], [ls(11) - 40, 57.0, 1.2], [ls(13) - 12, 57.0, 1.2], [ls(13) - 8, 72.5, 1.0], [ls(15) - 14, 72.5, 1.0], [ls(15) - 10, 36.5, 1.0], [ls(16), 39.4, 1.0], [PH_FRAMES, 41.4, 1.0]];
const STEP_JUMP = (keys: number[][], f: number) => {
  // posisi bertahap: geser mulus untuk hop kecil (<12 m), lompat bila lebih jauh
  let i = 0;
  while (i + 1 < keys.length && f >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const far = Math.abs(b[1] - a[1]) > 12;
  const k = far ? (f >= b[0] ? 1 : 0) : smooth((f - a[0]) / Math.max(1, b[0] - a[0]));
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), k > 0 && k < 1 ? 1 : 0];
};

/* ---------------------------------------------------------------- hajatan & papan gag */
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

/* ---------------------------------------------------------------- rumah & properti latar */
const HOUSES = [
  ["rumah_a", -6, -22.0], ["rumah_b", 1.5, -23.0], ["rumah_c", 9.5, -22.0], ["rumah_a", 17, -22.5],
  ["rumah_b", 55, -22.5], ["rumah_c", 66, -22.0], ["rumah_a", 76, -21.5], ["rumah_b", 84, -22.0],
] as const;
const POLES = [-4, 8, 20, 32, 44, 56, 68, 80];

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const rain = rainAt(f), wet = wetAt(f), dark = clamp01(rain * 1.15);
  const sky = useMemo(() => skyMat(4.0), []);
  const grey = useMemo(() => new THREE.Color("#7f8a99"), []);
  const fogCol = useMemo(() => new THREE.Color("#f0c999").lerp(grey, dark * 0.85), [dark, grey]);
  const [kx, kz, kmove] = STEP_JUMP(KAMU_KEYS, f);
  const blinkSeed = 3;
  const sunI = 4.0 * (1 - 0.72 * dark);
  const near = (x: number, r = 26) => Math.abs(x - cam.pos[0]) < r;

  /* ---- kamu ---- */
  const stK: [number, Stance][] = [[0, "santai"], [ls(2), "tegang"], [ls(8), "sombong"], [ls(11), "tegang"], [ls(14), "senang"], [ls(15), "tegang"], [ls(16), "sombong"], [ls(23), "senang"]];
  const mdK: [number, Mood][] = [[0, "nyengir"], [ls(1), "senang"], [ls(3), "kaget"], [ls(4), "curiga"], [ls(8), "sombong"], [ls(11), "kaget"], [ls(13), "nyengir"], [ls(15), "kaget"], [ls(16), "senang"], [ls(18), "sombong"], [ls(20), "kaget"], [ls(22), "sombong"], [ls(23), "tertawa"]];
  const pK: RetroParams = { ...KAMU, ...bodyAt(f, { stances: stK, fps: FPS, seed: 1, gestures: [[ls(0) + 40, "emph", 1], [ls(1) + 30, "emph", 1], [ls(8) + 20, "tunjuk", 1], [ls(16) + 40, "tunjuk", 1], [ls(23) + 20, "cheer", 1]] }), ...faceAt(f, { moods: mdK, fps: FPS, seed: 3, hits: [[ls(3) + 20, "shake", 1], [ls(12) + 10, "shake", 1], [ls(15) + 20, "shake", 1]] }) } as RetroParams;
  const hop = kmove ? Math.abs(Math.sin(f * 0.6)) * 0.1 : 0;

  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, hits: [number, "nod" | "shake" | "tilt", number][] = []) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }) }) as RetroParams;

  /* ---- jemuran stasiun A + deret jemuran RT ---- */
  const hangShown = Math.min(8, f / 9);
  const motorShow = (i: number) => (i < 4 ? f >= ls(5) - 4 + i * 6 : f >= ls(8) + (i - 4) * 4);
  const MOTORS = Array.from({ length: 20 }, (_, i) => ({ x: 8.5 + i * 1.95, c: ["#d6492f", "#2f7fd6", "#2f9a5a", "#e0a020", "#8a4ac0"][i % 5] }));
  const footA = Math.min(1, smooth((f - ls(1) - 10) / 50) * (1 - smooth((f - ls(3) - 10) / 50)));
  const tenda = FLOOD(f);

  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.0075 + dark * 0.014]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.9 - dark * 0.3]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI}
        color="#ffc98c"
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
        <LangitBiru strength={1 - dark} />
        <mesh scale={380}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#6b7584" side={THREE.BackSide} transparent opacity={dark * 0.88} fog={false} depthWrite={false} /></mesh>
      </group>
      <Awan cx={cam.pos[0]} dark={dark} f={f} />
      <Tanah wet={wet * 0.4 + dark * 0.6} />
      <Sawah x0={22} x1={50} z0={-16} z1={-3} wet={wet} />
      {/* rumah, tiang listrik, pagar bambu rendah */}
      {HOUSES.filter(([, x]) => near(x, 40)).map(([n, x, z], i) => <Glb key={i} path={KIT + `kampung/${n}.glb`} position={[x, 0, z]} rotation={[0, 0, 0]} />)}
      {POLES.filter((x) => near(x, 40)).map((x, i) => <Glb key={i} path={KIT + "kampung/tiang_listrik.glb"} position={[x, 0, -2.2]} />)}
      {/* papan gag: RT, jadwal, pawang */}
      <Papan position={[13.5, 0, 2.4]} rotY={-0.15} w={2.2} h={1.1} draw={drawGang} />
      <Papan position={[41.4, 0, -0.9]} rotY={0.1} w={2.0} h={1.1} draw={drawJadwal} />
      <Papan position={[48.0, 0, 2.4]} rotY={-0.3} w={1.9} h={1.0} draw={drawPawang} />
      {/* stasiun A: jemuran + motor kamu */}
      <Jemuran position={[4.6, 0, -1.6]} f={f} wet={dark} shown={hangShown} />
      <Motor position={[5.4, 0, -0.5]} f={f} foam={footA} shine={f > ls(14) ? 0 : 0} seed={1} />
      <AwanMungil at={[kx + 1.8, 3.7 + Math.sin(f * 0.06) * 0.08, -0.3]} size={smooth((f - ls(3)) / 40) * (1 - smooth((f - ls(5) - 10) / 40)) * 1.2} f={f} rain={rain} />
      {/* deret motor & jemuran se-RT */}
      {MOTORS.map((m, i) => (f < ls(13) && (i === 0 || motorShow(i)) ? (near(m.x) ? <Motor key={i} position={[m.x, 0, -0.5]} color={m.c} f={f} foam={Math.min(1, smooth((f - (i < 4 ? ls(5) : ls(8) + (i - 4) * 4)) / 24)) * (f < ls(13) ? 1 : 0)} seed={i + 2} /> : null) : null))}
      {[8, 12, 16, 20, 24, 28, 32, 36, 40, 44].filter((x) => near(x) && f >= ls(8) + 20 && f < ls(15)).map((x, i) => <Jemuran key={x} position={[x + 0.6, 0, -1.9]} f={f} wet={dark} shown={Math.min(8, (f - ls(8) - 20 - i * 6) / 8)} seed={i} />)}
      {/* motor setelah diganti pasir: kinclong, ember pasir */}
      <Motor position={[74.2, 0, -0.3]} f={f} color="#d6492f" foam={0} shine={smooth((f - ls(13) - 40) / 40) * (f < ls(15) ? 1 : 0)} seed={50} />
      <Ember position={[75.7, 0, 0.4]} pasir={f > ls(13) ? 1 : 0} />
      {f > ls(13) + 20 && f < ls(15) && (
        <group position={[74.2, 1.2, -0.3]}>{Array.from({ length: 24 }, (_, i) => { const t = ((f - ls(13) - 20) * 0.04 + i / 24) % 1; return <mesh key={i} position={[(rnd(i) - 0.5) * 0.9, 1.2 - t * 1.2, 0.2 + (rnd(i + 9) - 0.5) * 0.3]} scale={0.035}><sphereGeometry args={[1, 6, 5]} /><meshStandardMaterial color="#d9b878" /></mesh>; })}</group>
      )}
      {/* tenda hajatan */}
      <Tenda position={[62, 0, -1.5]} flood={tenda} f={f} />
      {/* ending: detergen & dupa */}
      <Detergen position={[43.6, 0.31, 0.5]} />
      <AsapDupa at={[44.3, 0.0, 0.6]} f={f} amount={f >= ls(20) ? 1 - smooth((f - ls(22) - 10) / 40) : 0} />
      <Pelangi position={[44, 0, -14]} opacity={smooth((f - ls(23) + 10) / 40)} />
      <Hujan f={f} center={[cam.pos[0], 0, cam.pos[2] - 6]} box={[26, 11, 22]} int={rain} />

      {/* tokoh (billboard 2D gaya Hacker Gagal) */}
      <RetroCard p={pK} position={[kx, 0.05 + hop, kz]} height={1.75} card={CARD_PBR} />
      {f >= ls(5) - 40 && f < ls(8) + 30 && near(17.6, 10) && <RetroCard p={stand(IBU, "santai", [[0, "senang"], [ls(6) + 30, "kaget"], [ls(7), "senang"]], 11)} position={[17.4, 0.05, 1.2]} height={1.6} card={CARD_PBR} />}
      {((f >= ls(6) + 20 && f < ls(10) + 90) || (f >= ls(15) - 10 && f < ls(17))) && near(30.5 + (f > ls(14) ? 6 : 0), 14) && <RetroCard p={stand(PETANI, f < ls(10) ? "tegak" : "santai", f < ls(10) ? [[0, "datar"], [ls(10), "senang"]] : [[0, "senang"], [ls(15), "marah"]], 12)} position={[f > ls(14) ? 36.4 : 30.5, 0.05, 1.6]} height={1.7} card={CARD_PBR} />}
      {f >= ls(15) && f < ls(17) + 20 && <RetroCard p={stand(IBU, "tegang", [[0, "marah"]], 13, [[ls(15) + 30, "shake", 1]])} position={[37.8, 0.05, 1.2]} height={1.6} card={CARD_PBR} />}
      {WARGA.map((w, i) => f >= ls(8) + 10 && f < ls(10) + 80 && near(23.5 + i * 3.4, 12) ? <RetroCard key={i} p={stand(w, i % 2 ? "senang" : "santai", [[0, "senang"], [ls(10), "tertawa"]], 20 + i)} position={[23.5 + i * 3.4, 0.05, 1.0 + (i % 2) * 0.5]} height={1.55 + (i % 3) * 0.06} card={CARD_PBR} /> : null)}
      {f >= ls(11) - 10 && f < ls(13) + 20 && (
        <>
          <RetroCard p={{ ...stand(MEMPELAI_PRIA, "tegang", [[0, "kaget"], [ls(12) + 20, "kaget"]], 31), expr: "sedih" } as RetroParams} position={[60.4, 0.05 + tenda * 0.05, 0.4]} height={1.75} card={CARD_PBR} />
          <RetroCard p={{ ...stand(MEMPELAI_WANITA, "tegang", [[0, "kaget"], [ls(12) + 20, "kaget"]], 32), expr: "sedih" } as RetroParams} position={[62.0, 0.05 + tenda * 0.05, 0.5]} height={1.65} card={CARD_PBR} />
        </>
      )}
      {f >= ls(17) && <RetroCard p={stand(BMKG, "tegak", [[0, "datar"], [ls(18), "kaget"], [ls(19), "senang"]], 41)} position={[f < ls(17) + 30 ? lerp(48, 43.6, smooth((f - ls(17)) / 30)) : 43.6, 0.05, 0.7]} height={1.78} card={CARD_PBR} />}
      {f >= ls(20) && <RetroCard p={stand(PAWANG, "sombong", [[0, "sombong"], [ls(21), "marah"], [ls(22), "kaget"], [ls(23), "marah"]], 51, [[ls(22) + 20, "shake", 1]])} position={[f < ls(20) + 60 ? lerp(52, 45.2, smooth((f - ls(20)) / 60)) : 45.2, 0.05, 0.8]} height={1.75} card={CARD_PBR} />}

      <CinePost
        look={{
          exposure: 1.1,
          env: 0.5 * (1 - dark * 0.35),
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2,
          dof: { focus: cam.look, range: 12, blur: 1.8 },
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
