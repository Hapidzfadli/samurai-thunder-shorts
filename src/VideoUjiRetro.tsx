/* ================================================================== */
/* VIDEO UJI GAYA RETRO (±15,5 dtk, tanpa narasi): gedung dari luar →   */
/* Joni berjalan ke bank → masuk → kantor → angkat kaca pembesar →      */
/* close-up seringai. 6 shot, kamera selalu bergerak.                   */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Cam } from "./cinemaKit";
import { RetroParams } from "./three/drawRetro";
import { UjiBangunanRetro } from "./UjiBangunanRetro";
import { UjiGayaRetro } from "./UjiGayaRetro";
import { Watermark } from "./Watermark";

type Vec3 = [number, number, number];
export const VIDEO_UJI_RETRO_FRAMES = 465;
export const CUTS = [0, 90, 165, 255, 330, 405, 465];

const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lv = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const move = (f: number, len: number, a: Cam, b: Cam): Cam => { const k = ease(f / len); return { pos: lv(a.pos, b.pos, k), look: lv(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k) }; };

/** hidup: kedip + napas */
const life = (f: number, seed = 0): Partial<RetroParams> => ({ blink: (f + seed * 37) % 97 < 4, bob: Math.sin((f + seed * 11) * 0.1) * 2.5 });
/** langkah jalan: kaki & lengan berayun, badan memantul; fase dari jarak tempuh */
const walk = (dist: number, back = false): Partial<RetroParams> => {
  const ph = dist / 0.55 * Math.PI;
  const s = Math.sin(ph);
  const k = back ? -1 : 1;
  return { legL: [16 * s * k, s > 0 ? -18 * s : 0], legR: [-16 * s * k, s < 0 ? 18 * s : 0], armL: [-14 - 14 * s, -10], armR: [14 - 14 * s, 10], bob: Math.abs(Math.cos(ph)) * 8 };
};
const path = (f: number, f0: number, f1: number, a: Vec3, b: Vec3) => { const k = Math.max(0, Math.min(1, (f - f0) / (f1 - f0))); const d = Math.hypot(b[0] - a[0], b[2] - a[2]) * k; return { at: lv(a, b, k), dist: d, moving: k > 0 && k < 1 }; };

/* jalur Joni di luar (frame global) */
const WALK1 = { f0: 0, f1: 165, a: [-5.5, 0.12, 1.0] as Vec3, b: [0.6, 0.12, 1.4] as Vec3 };
const WALK2 = { f0: 165, f1: 252, a: [0.6, 0.12, 1.6] as Vec3, b: [0.2, 0.12, -3.6] as Vec3 };

const Ext1: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + CUTS[0];
  const w = path(g, WALK1.f0, WALK1.f1, WALK1.a, WALK1.b);
  const cam = move(f, 90, { pos: [-5.5, 15, 24], look: [0.5, 17, -10], fov: 62, roll: 2 }, { pos: [-4.5, 1.4, 17], look: [0.5, 9.5, -10], fov: 62, roll: 4 });
  return <UjiBangunanRetro t={f} cam={cam} word={null} overlay={false} joni={{ at: w.at, p: { ...life(g), ...walk(w.dist), turn: 0.5, expr: "nyengir" } }} />;
};
const Ext2: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + CUTS[1];
  const w = path(g, WALK1.f0, WALK1.f1, WALK1.a, WALK1.b);
  // orbit pelan mengelilingi menara dari atas
  const a = lerp(0.62, 0.86, ease(f / 75));
  const R = 34;
  const cam: Cam = { pos: [1 + Math.sin(a) * R, lerp(17, 14, ease(f / 75)), -8 + Math.cos(a) * R], look: [1, 7.5, -7], fov: 55, roll: -2 };
  return <UjiBangunanRetro t={f} cam={cam} word={null} overlay={false} joni={{ at: w.at, p: { ...life(g), ...walk(w.dist), turn: 0.5, expr: "nyengir" } }} />;
};
const Ext3: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + CUTS[2];
  const w = path(g, WALK2.f0, WALK2.f1, WALK2.a, WALK2.b);
  // kamera mengikuti Joni dari belakang menuju pintu bank (tampak belakang, menjauh)
  const cam = move(f, 90, { pos: [2.6, 1.5, 7.5], look: [0, 2.6, -6.5], fov: 52, roll: -2 }, { pos: [1.4, 1.6, 2.8], look: [0, 2.4, -7], fov: 50, roll: -4 });
  return <UjiBangunanRetro t={f} cam={cam} word={null} overlay={false} joni={{ at: w.at, p: { ...walk(w.dist, true), back: true, bob: walk(w.dist).bob } }} />;
};
const Int1: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + CUTS[3];
  const cam = move(f, 75, { pos: [-0.5, 1.6, 4.9], look: [0.35, 1.25, -1.4], fov: 56, roll: -2 }, { pos: [-0.3, 1.5, 4.3], look: [0.3, 1.25, -1.4], fov: 54, roll: 1 });
  return <UjiGayaRetro t={f} cam={cam} word={null} overlay={false} shaft joni={{ ...life(g), expr: "nyengir", armR: [10, -6], look: 0 }} wati={{ ...life(g, 2) }} haryo={{ ...life(g, 3) }} />;
};
const Int2: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + CUTS[4];
  const up = ease((f - 12) / 24); // angkat kaca pembesar
  const cam = move(f, 75, { pos: [1.25, 0.95, 1.0], look: [0.42, 1.45, -1.15], fov: 46, roll: 5 }, { pos: [0.75, 1.05, 0.9], look: [0.4, 1.5, -1.15], fov: 44, roll: 3 });
  return <UjiGayaRetro t={f} cam={cam} dof={[0.3, 1.5, -1.15]} word={null} overlay={false} shaft={false} joni={{ ...life(g), expr: up > 0.5 ? "licik" : "nyengir", armR: [lerp(10, 60, up), lerp(-6, 60, up)], look: up * 0.5 }} />;
};
const Int3: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + CUTS[5];
  const cam = move(f, 60, { pos: [0.12, 1.62, 1.05], look: [0.3, 1.5, -1.15], fov: 38, roll: -2 }, { pos: [0.2, 1.58, 0.55], look: [0.3, 1.52, -1.15], fov: 36, roll: -4 });
  return <UjiGayaRetro t={f} cam={cam} word={null} overlay={false} shaft={false} joni={{ ...life(g), expr: f > 22 ? "nyengir" : "licik", armR: [60, 60], look: f > 22 ? 0 : 0.5, sweat: f > 38 }} />;
};

const SHOTS: React.FC[] = [Ext1, Ext2, Ext3, Int1, Int2, Int3];

export const VideoUjiRetro: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {SHOTS.map((C, i) => (
      <Sequence key={i} from={CUTS[i]} durationInFrames={CUTS[i + 1] - CUTS[i]}>
        <C />
      </Sequence>
    ))}
    <Watermark />
  </AbsoluteFill>
);
