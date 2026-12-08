/* ================================================================== */
/* Kamera Freestyle Sinematik: double-smoothed keyframes,             */
/* Steadicam breathing organik, tremor ketegangan/kaget (roll = 0),   */
/* dan smoothRamp untuk dissolve dinding halus tanpa pop.             */
/* ================================================================== */
import { e01, lerp } from "../engine/timing";
import type { Cam, CamKey } from "./types";

const sampleRaw = (keys: CamKey[], f: number): number[] => {
  if (f <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (f <= b[0]) {
      const k = e01((f - a[0]) / Math.max(1, b[0] - a[0]));
      return [1, 2, 3, 4, 5, 6, 7].map((j) => lerp(a[j], b[j], k));
    }
  }
  return keys[keys.length - 1].slice(1);
};

/** Evaluasi jalur kamera freestyle dengan penghalusan ganda (kernel segitiga radius `radius`). */
export function evaluateCamKeys(keys: CamKey[], f: number, totalFrames: number, radius = 7): Cam {
  const acc = [0, 0, 0, 0, 0, 0, 0];
  let wSum = 0;
  for (let d = -radius; d <= radius; d++) {
    const w = radius + 1 - Math.abs(d);
    const c = sampleRaw(keys, Math.max(0, Math.min(totalFrames - 1, f + d)));
    for (let j = 0; j < 7; j++) acc[j] += c[j] * w;
    wSum += w;
  }
  const [px, py, pz, lx, ly, lz, fov] = acc.map((v) => v / wSum);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll: 0 };
}

/**
 * Kamera freestyle sadar-potongan (cut): tiap shot dihaluskan sendiri-sendiri.
 * Kernel segitiga dijepit di batas shot, jadi tidak ada lompatan/whip palsu di sekitar cut
 * dan radius penghalusan tidak perlu berganti-ganti. `cuts` = frame awal tiap shot (selain frame 0).
 */
export function evaluateCamShots(keys: CamKey[], f: number, totalFrames: number, cuts: number[], radius = 16): Cam {
  const bounds = [0, ...[...cuts].sort((a, b) => a - b), totalFrames];
  let a = 0;
  let b = totalFrames;
  for (let i = 0; i < bounds.length - 1; i++) {
    if (f >= bounds[i] && f < bounds[i + 1]) { a = bounds[i]; b = bounds[i + 1]; break; }
  }
  const shotKeys = keys.filter((k) => k[0] >= a && k[0] < b);
  const use = shotKeys.length ? shotKeys : keys;
  const acc = [0, 0, 0, 0, 0, 0, 0];
  let wSum = 0;
  for (let d = -radius; d <= radius; d++) {
    const w = radius + 1 - Math.abs(d);
    const c = sampleRaw(use, Math.max(a, Math.min(b - 1, f + d)));
    for (let j = 0; j < 7; j++) acc[j] += c[j] * w;
    wSum += w;
  }
  const [px, py, pz, lx, ly, lz, fov] = acc.map((v) => v / wSum);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll: 0 };
}

/** Tambahkan napas Steadicam organik halus agar kamera selalu terasa hidup (roll tetap 0). */
export function addSteadicamBreathing(
  cam: Cam,
  f: number,
  ampX = 0.028,
  ampY = 0.022,
  freqX = 0.085,
  freqY = 0.115,
  lookFactor = 0.35,
): Cam {
  const bx = Math.sin(f * freqX) * ampX;
  const by = Math.cos(f * freqY) * ampY;
  return {
    pos: [cam.pos[0] + bx, cam.pos[1] + by, cam.pos[2]],
    look: [cam.look[0] + bx * lookFactor, cam.look[1] + by * lookFactor, cam.look[2]],
    fov: cam.fov,
    roll: 0,
  };
}

/** Tambahkan getaran mikro teredam pada rentang frame [start, end] (ketegangan atau kaget; roll tetap 0). */
export function addTremor(
  cam: Cam,
  f: number,
  start: number,
  end: number,
  opts: {
    amp: number;
    freqX?: number;
    freqY?: number;
    ratioY?: number;
    lookFactor?: number;
    decay?: boolean;
  },
): Cam {
  if (f < start || f > end) return cam;
  const u = (f - start) / Math.max(1, end - start);
  const env = opts.decay
    ? Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u)
    : Math.sin(Math.PI * u);
  const amp = env * opts.amp;
  const sx = Math.sin(f * (opts.freqX ?? 2.3)) * amp;
  const sy = Math.cos(f * (opts.freqY ?? 2.9)) * amp * (opts.ratioY ?? 0.8);
  const lf = opts.lookFactor ?? 0.6;
  return {
    pos: [cam.pos[0] + sx, cam.pos[1] + sy, cam.pos[2]],
    look: [cam.look[0] + sx * lf, cam.look[1] + sy * lf, cam.look[2]],
    fov: cam.fov,
    roll: 0,
  };
}

/** Ramp smoothstep 0..1 antara frame `a` hingga `b` (ideal untuk dissolve dinding/pintu depan). */
export const smoothRamp = (f: number, a: number, b: number): number => e01((f - a) / Math.max(1, b - a));
