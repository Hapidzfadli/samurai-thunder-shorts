/* ================================================================== */
/* Utilitas matematika animasi, progres adegan, dan lip-sync kata.    */
/* ================================================================== */
import type { SceneSpan, TimingLine } from "./types";

export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

export const e01 = (x: number): number => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** Progres 0..1 di dalam rentang adegan `name`. */
export const progOf = (scenes: Record<string, SceneSpan>, f: number, name: string): number => {
  const s = scenes[name];
  if (!s) return 0;
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};

/** Apakah frame `f` berada di dalam adegan `name` (dengan bantalan opsional). */
export const inSceneOf = (scenes: Record<string, SceneSpan>, f: number, name: string, padA = 0, padB = 0): boolean => {
  const s = scenes[name];
  if (!s) return false;
  return f >= s.from - padA && f <= s.to + padB;
};

/** Frame absolut pada fraksi `frac` (0..1) di dalam adegan `name`. */
export const atSceneOf = (scenes: Record<string, SceneSpan>, name: string, frac: number): number => {
  const s = scenes[name];
  return Math.round(s.from + (s.to - s.from) * frac);
};

/** Bukaan mulut bicara (0..1) sinkron kata (mencocokkan `ln.idx` bila ada, atau urutan dalam adegan). */
export const talkAt = (lines: TimingLine[], scene: string, idx: number, f: number, freq = 0.92): number => {
  let k = 0;
  for (const ln of lines) {
    if (ln.scene !== scene) continue;
    const match = typeof ln.idx === "number" ? ln.idx === idx : k === idx;
    if (match) {
      if (f < ln.from - 1 || f > ln.to + 1) return 0;
      const on = ln.words.some((w) => f >= w.from - 1 && f <= w.to + 1);
      return on ? 0.35 + 0.62 * Math.abs(Math.sin(f * freq)) : 0.12;
    }
    k++;
  }
  return 0;
};
