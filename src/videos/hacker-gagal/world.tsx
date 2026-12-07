/* Timeline 60 fps "HACKER INI GAGAL 47 KALI": tiap segmen = satu shot dari latar.tsx (kamera bergerak, aktor hidup per frame) */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { addSteadicamBreathing, addTremor } from "../../camera";
import type { Cam } from "../../camera";
import { talkAt, ToonRes } from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import { LatarHacker, SET_ORIGIN, SHOTS_HACKER, camAt } from "./latar";
import type { SetId } from "./latar";
import timing from "./data/timing.json";

export const HG_FPS = timing.fps;
export const HG_FRAMES = timing.total;
export const HG_SCENES = timing.scenes as Record<string, SceneSpan>;
const SC = HG_SCENES;
export const LINES = timing.lines as TimingLine[];
export const L = (sc: string, i: number) => LINES.find((l) => l.scene === sc && l.idx === i)!;
/** frame di dalam baris narasi: k=0..1 */
const fr = (sc: string, i: number, k: number) => { const l = L(sc, i); return Math.round(l.from + (l.to - l.from) * k); };
export const hgAt = (sc: string, k: number) => Math.round(SC[sc].from + (SC[sc].to - SC[sc].from) * k);

/** indeks shot di SHOTS_HACKER */
const K = { k1: 0, k2: 1, k3: 2, k4: 3, k5: 4, k6: 5, k7: 6, k8: 7, k9: 8, g1: 9, g2: 10, g3: 11, g4: 12, g5: 13, t1: 14, t2: 15, t3: 16, t4: 17, t5: 18, e1: 19, e2: 20, e3: 21, e4: 22, e5: 23 };
type Mode = "denied" | "terminal" | "wifi" | "langganan" | "buffering";
type Seg = { a: number; b: number; shot: number; mode: Mode };
const S1 = "s01_hook", S2 = "s02_konflik", S3 = "s03_eskalasi", S4 = "s04_analogi", S5 = "s05_klimaks";

/** daftar [frame mulai, shot, mode layar]; segmen berakhir di awal berikutnya */
const mont = (a: number, b: number, shots: number[], mode: Mode): [number, number, Mode][] => shots.map((s, i) => [Math.round(a + ((b - a) * i) / shots.length), s, mode]);
const ANCHORS: [number, number, Mode][] = [
  [0, K.k1, "denied"], [fr(S1, 0, 0.36), K.k4, "denied"], [fr(S1, 0, 0.7), K.k7, "denied"],
  [SC[S2].from, K.k2, "denied"], [L(S2, 1).from, K.e2, "wifi"], [L(S2, 2).from, K.k5, "wifi"],
  ...mont(L(S2, 3).from, L(S2, 3).to + 20, [K.k8, K.k6, K.k7, K.k9, K.k4, K.k8, K.k5, K.k6, K.k7], "denied"),
  ...mont(L(S3, 0).from, fr(S3, 0, 0.45), [K.k9, K.k6, K.k8, K.k4], "denied"), [fr(S3, 0, 0.45), K.k1, "terminal"],
  [L(S3, 1).from, K.k5, "langganan"], [fr(S3, 1, 0.5), K.k4, "langganan"],
  [L(S3, 2).from, K.g3, "denied"], [fr(S3, 2, 0.28), K.g1, "denied"], [fr(S3, 2, 0.52), K.g2, "denied"], [fr(S3, 2, 0.68), K.k3, "denied"],
  [SC[S4].from, K.t1, "denied"], [fr(S4, 0, 0.3), K.t2, "denied"], [fr(S4, 0, 0.58), K.t3, "denied"],
  [SC[S5].from, K.k6, "denied"], [fr(S5, 0, 0.5), K.k9, "denied"],
  [L(S5, 1).from, K.t4, "denied"], [fr(S5, 1, 0.6), K.t5, "denied"],
  [L(S5, 2).from, K.e1, "denied"], [fr(S5, 2, 0.3), K.e3, "denied"], [fr(S5, 2, 0.55), K.e5, "denied"], [fr(S5, 2, 0.8), K.e4, "denied"],
];
export const SEGS: Seg[] = ANCHORS.map(([a, shot, mode], i) => ({ a, b: i + 1 < ANCHORS.length ? ANCHORS[i + 1][0] : HG_FRAMES, shot, mode })).filter((s) => s.b > s.a);
export const segAt = (f: number): Seg => { let r = SEGS[0]; for (const s of SEGS) if (f >= s.a) r = s; return r; };

/** nomor percobaan (HUD & layar): flash-forward 47 di hook, reset 0, lalu naik bertahap */
const PTS: [number, number][] = [
  [SC[S2].from, 0], [L(S2, 2).from, 1], [L(S2, 3).from, 2], [L(S2, 3).to, 10],
  [L(S3, 0).from, 11], [L(S3, 0).to, 20], [L(S3, 1).from, 21], [L(S3, 1).to, 30], [L(S3, 2).from, 31], [L(S3, 2).to, 40],
  [SC[S5].from, 41], [L(S5, 0).to - 10, 47],
];
export const nAt = (f: number): number => {
  if (f < PTS[0][0]) return 47;
  for (let i = PTS.length - 1; i >= 0; i--) if (f >= PTS[i][0]) {
    if (i === PTS.length - 1) return PTS[i][1];
    const [a, na] = PTS[i], [b, nb] = PTS[i + 1];
    return Math.floor(na + ((nb - na) * (f - a)) / Math.max(1, b - a));
  }
  return 0;
};
/** frame tiap penolakan baru (n naik) */
export const DENIED: number[] = (() => { const r: number[] = []; let p = nAt(0); for (let f = 1; f < HG_FRAMES; f++) { const n = nAt(f); if (n > p && f >= SC[S2].from) r.push(f); p = n; } return r; })();
export const FULL_BEATS = [1, 20, 30, 40, 47];
export const deniedSince = (f: number) => { let s = -1; for (const d of DENIED) if (f >= d) s = f - d; return s; };
export const FULL_AT: number[] = DENIED.filter((d) => FULL_BEATS.includes(nAt(d)));

export const WA_FROM = fr(S3, 0, 0.45);
export const BLACKOUT_AT = fr(S3, 2, 0.68);
export const BERHASIL_AT = fr(S5, 2, 0.6);
export const JATUH_AT = fr(S5, 0, 0.62);
export const BANTING_AT = fr(S3, 1, 0.5);
export const PAGAR_AT = fr(S4, 0, 0.58);

const add = (v: Vec3, o: Vec3): Vec3 => [v[0] + o[0], v[1] + o[1], v[2] + o[2]];

export const KompleksHacker: React.FC = () => {
  const f = useCurrentFrame();
  const seg = segAt(f), sh = SHOTS_HACKER[seg.shot], o = SET_ORIGIN[sh.set as SetId];
  const t = (f - seg.a) / Math.max(1, seg.b - seg.a);
  const { cam: c0, focus } = camAt(sh, t);
  let cam: Cam = addSteadicamBreathing(c0, f, 0.024, 0.018, 0.036, 0.05, 0.35);
  const ds = deniedSince(f);
  if (ds >= 0 && ds < 14 && sh.set === "kamar") cam = addTremor(cam, f, f - ds, f - ds + 14, { amp: FULL_AT.includes(f - ds) ? 0.06 : 0.025, freqX: 1.4, freqY: 1.8, lookFactor: 0.5 });
  const camW: Cam = { ...cam, pos: add(cam.pos as Vec3, o), look: add(cam.look as Vec3, o) };
  const talk = talkAt(LINES, S5, 1, f);
  const lay = { mode: seg.mode, n: nAt(f) };
  return (
    <AbsoluteFill style={{ background: "#08060f" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.15, far: 800, position: camW.pos }}>
        <ToonRes />
        <LatarHacker set={sh.set as SetId} f={f} cam={camW} lightState={sh.state ?? 0} layar={lay} focusRange={sh.range} blur={sh.blur} focus={add(focus, o)} look={sh.look} fg={sh.fg ? sh.fg(c0) : undefined}>
          {typeof sh.node === "function" ? sh.node(f - seg.a + 40, { talk }) : sh.node}
        </LatarHacker>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
