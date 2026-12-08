/* ================================================================== */
/* Dunia 3D 60 fps "SAWAH INI DIRAMPOK TIAP MALAM" (fiksi)             */
/* 10 adegan: hook malam → konflik → 3 percobaan (jebakan, orang-      */
/* orangan, kentongan) → analogi toko kue (terang) → rubuha → klimaks  */
/* burung hantu → panen → punchline topi. Toon tanpa line art.         */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { addSteadicamBreathing, addTremor, evaluateCamShots } from "../../camera";
import type { Cam, CamKey } from "../../camera";
import { P, Box, G, Tex, label, atSceneOf, e01, mouthFreq, progOf, talkAt } from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import { RetroCard, CARD, life, ACTIONS, poseOf, mixPose } from "../../characters";
import type { RetroParams } from "../../characters";
import { LatarSawah } from "./latar";
import type { Mood } from "./latar";
import { PAK_KARTO, BU_SARI } from "./cast";
import { BowlerHat, BurungHantu, Gubuk, Kentongan, OrangOrangan, Rubuha, Tikus } from "./props";
import timing from "./data/timing.json";

export const SAWAH_FPS = timing.fps;
export const SAWAH_FRAMES = timing.total;
export const SAWAH_SCENES = timing.scenes as Record<string, SceneSpan>;
const SC = SAWAH_SCENES;
const LINES = timing.lines as TimingLine[];
export const sawahAt = (n: string, fr: number) => atSceneOf(SC, n, fr);
const at = sawahAt;
const prog = (f: number, n: string) => progOf(SC, f, n);
const lerp = (a: number, b: number, k: number) => a + (b - a) * e01(k);
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

const Z0 = -4; // teras depan
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };
const CH = 1.85;
const OWL_S = 0.32; // burung hantu ±0,8 satuan (tikus ±0,3; manusia 1,85)
const SHOP: Vec3 = [0, -0.7, 30]; // toko kue (analogi), di dalam bayangan matahari
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** pose aksi dari `ACTIONS` (basis 30 fps), dihaluskan 1-2-1 (60 fps), lalu kedip/napas */
const act = (who: RetroParams, id: string, f: number, f0 = 0, seed = 0): RetroParams => {
  const a = ACTIONS.find((x) => x.id === id)!;
  const t = Math.max(0, f - f0) * (30 / SAWAH_FPS);
  const w = (x: number) => { const u = Math.max(0, x); return a.loop ? ((u % a.dur) + a.dur) % a.dur : Math.min(a.dur, u); };
  const d = 30 / SAWAH_FPS;
  const sm = mixPose(mixPose(poseOf(id, w(t - d), who), poseOf(id, w(t + d), who), 0.5), poseOf(id, w(t), who), 0.5);
  return { ...sm, ...life(f, seed, SAWAH_FPS) } as RetroParams;
};
const talk = (f: number, scene: string, idx: number) => talkAt(LINES, scene, idx, f, mouthFreq(SAWAH_FPS));

/* ------------------------------------------------------------------ gerombolan tikus */
const Swarm: React.FC<{ f: number; n: number; seed: number; camX: number; fleeFrom?: number; zr?: [number, number] }> = ({ f, n, seed, camX, fleeFrom, zr = [-1.6, 3.4] }) => {
  const t = f / SAWAH_FPS;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const r = rng((i * 13 + seed) * 7919 + 17); r(); r(); r(); const a = r(), b = r(), c = r(), ph = r() * 6.28;
        const dir = b > 0.5 ? 1 : -1, sp = 2.5 + c * 2.5;
        const span = 30, c0 = camX + 3 - span / 2;
        let x = c0 + ((a * span + dir * sp * t) % span + span) % span, face = dir;
        if (fleeFrom !== undefined && f > fleeFrom) {
          const tf = (f - fleeFrom) / SAWAH_FPS, away = x >= 5 ? 1 : -1;
          x += away * sp * 5 * tf; face = away;
        }
        if (Math.abs(x - camX) > 40) return null;
        const z = zr[0] + r() * (zr[1] - zr[0]);
        const bob = Math.abs(Math.sin(t * sp * 3 + ph)) * 0.12;
        return <Tikus key={i} p={[x, 0.05 + bob * 0.3, z]} r={[0, face > 0 ? 0 : Math.PI, 0]} s={0.22} mouth={Math.max(0, Math.sin(t * 9 + ph))} />;
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ toko kue (analogi terang) */
const TokoKue: React.FC<{ f: number }> = ({ f }) => {
  const k = prog(f, "s06_analogi"), t = f / SAWAH_FPS;
  const owl = e01((k - 0.55) / 0.12), flee = Math.max(0, (k - 0.62) / 0.2);
  const cakes: [number, string, string][] = [[-2.4, "#fff2e0", "#ff9fb8"], [0, "#ffe0a8", "#c46a9a"], [2.4, "#fff2e0", "#9ad0ff"]];
  return (
    <group position={SHOP}>
      <Box s={[60, 0.5, 40]} c="#ffd6e0" p={[0, -0.25, 0]} o={false} />
      <Box s={[40, 10, 0.4]} c="#fff0cc" p={[0, 5, -3]} o={false} />
      <Box s={[40, 0.5, 6]} c="#ffe9c4" p={[0, 0.25, -0.2]} o={false} />
      <Box s={[9, 1.25, 2.2]} c="#e8a8b8" p={[0, 0.62, -0.6]} o={false} />
      <Box s={[9.2, 0.12, 2.4]} c="#fffaf0" p={[0, 1.27, -0.6]} o={false} />
      {cakes.map(([x, c1, c2], i) => (
        <group key={i} position={[x, 1.35, -0.6]}>
          <P g={G.cyl(0.7, 0.7, 0.4, 24)} c={c1} position={[0, 0.2, 0]} o={false} />
          <P g={G.cyl(0.55, 0.55, 0.34, 24)} c={c2} position={[0, 0.57, 0]} o={false} />
          <P g={G.sph(0.14, 12, 8)} c="#d02040" position={[0, 0.86, 0]} o={false} />
        </group>
      ))}
      <Tex w={2.8} h={0.7} k="tokokue" px={512} draw={label("TOKO KUE", "#c04070", "#fff7ef", "bold 84px Georgia", "#ffd6e0")} p={[0, 3.1, -2.7]} o={false} />
      {/* pencuri: tikus mengendap di meja, kabur saat burung hantu muncul */}
      {[[-1.3, 0.1], [1.3, 0.2], [0.5, 0.5], [-0.5, 0.5]].map(([x, z], i) => {
        const dir = x < 0.4 ? -1 : 1, off = dir * flee * flee * 26;
        return <Tikus key={i} p={[x + off, 1.35 + Math.abs(Math.sin(t * 7 + i)) * 0.05 * (1 - flee), z]} r={[0, flee > 0 ? (dir > 0 ? 0 : Math.PI) : -Math.PI / 2 + (i % 2 ? 0.5 : -0.5), 0]} s={0.3} mouth={Math.max(0, Math.sin(t * 10 + i))} />;
      })}
      {owl > 0 && <BurungHantu p={[0, 1.35, 0.3]} r={[0, 0, 0]} s={0.42 * owl} wings={0.1} />}
    </group>
  );
};

/* ------------------------------------------------------------------ kamera */
const K = (sc: string, fr: number, p: Vec3, l: Vec3, fov: number): CamKey => [at(sc, fr), p[0], p[1], p[2], l[0], l[1], l[2], fov];
const S6 = (p: Vec3): Vec3 => [p[0], p[1] - 0.7 + 0.7, p[2] + 30];
const KEYS: CamKey[] = [
  K("s01_hook", 0, [-1.5, 0.7, 3.0], [1.2, 0.15, 1.2], 42), K("s01_hook", 0.5, [0.6, 0.65, 3.0], [3.2, 0.15, 1.2], 38),
  K("s01_hook", 0.52, [-8, 6, 14], [2, 1.2, -8], 56), K("s01_hook", 1, [-4, 8, 16], [2, 1, -10], 56),
  K("s02_konflik", 0, [0.1, 1.7, 6.2], [0.1, 1.45, 1.4], 58), K("s02_konflik", 0.5, [0.1, 1.7, 5.8], [0.1, 1.5, 1.4], 55),
  K("s02_konflik", 0.52, [1.6, 1.7, 4.6], [1.0, 1.7, 1.6], 36), K("s02_konflik", 1, [1.5, 1.7, 4.4], [1.0, 1.7, 1.6], 35),
  K("s03_jebakan", 0, [0.9, 0.9, 2.9], [-0.7, 0.15, 0.8], 46), K("s03_jebakan", 0.55, [0.7, 0.8, 2.7], [-0.7, 0.15, 0.8], 42),
  K("s03_jebakan", 0.56, [-0.2, 1.8, 7.2], [-0.1, 0.9, 1.1], 44), K("s03_jebakan", 1, [0.1, 1.7, 6.4], [-0.1, 0.9, 1.1], 42),
  K("s04_orangorangan", 0, [4.4, 2.0, 8], [5.2, 1.8, 0.6], 44), K("s04_orangorangan", 0.5, [5.2, 2.4, 3.8], [5.8, 2.4, -1.5], 36),
  K("s04_orangorangan", 0.52, [8.4, 3.4, 3], [6, 3.3, -1.5], 30), K("s04_orangorangan", 1, [8, 3.4, 2.4], [6, 3.3, -1.5], 28),
  K("s05_kentongan", 0, [-3, 2.2, 7.2], [-6, 1.6, 2], 44), K("s05_kentongan", 0.5, [-4, 1.9, 6], [-6, 1.6, 2], 40),
  K("s05_kentongan", 0.52, [0, 7, 12], [0, 1, -6], 54), K("s05_kentongan", 1, [3, 9, 14], [0, 0.8, -8], 56),
  K("s06_analogi", 0, S6([0, 2.0, 6.6]), S6([0, 1.9, 0]), 46), K("s06_analogi", 0.6, S6([0, 1.9, 6.0]), S6([0, 1.9, 0]), 44), K("s06_analogi", 1, S6([0, 2.1, 6.4]), S6([0, 2.0, 0]), 46),
  K("s07_rubuha", 0, [7.2, 1.9, 7.4], [7.6, 1.6, 1.2], 46), K("s07_rubuha", 0.5, [7.6, 1.9, 6.6], [8.0, 1.8, 1], 42),
  K("s07_rubuha", 0.52, [12.5, 3.2, 8], [10, 3.4, -2], 42), K("s07_rubuha", 1, [12.5, 3.4, 7], [10, 3.8, -2], 38),
  K("s08_klimaks", 0, [8, 2.6, 7], [10, 3.6, -2], 46), K("s08_klimaks", 0.4, [9, 3, 7], [10, 4.5, -2], 44),
  K("s08_klimaks", 0.42, [-6, 1.8, 6], [4, 3, -2], 50), K("s08_klimaks", 0.75, [0, 3, 10], [6, 4, -2], 50),
  K("s08_klimaks", 0.77, [6, 9, 14], [6, 2, -4], 54), K("s08_klimaks", 1, [6, 12, 18], [6, 2, -4], 58),
  K("s09_panen", 0, [0, 1.8, 6.4], [0, 1.6, 1.3], 54), K("s09_panen", 0.5, [0, 1.9, 5.8], [0, 1.7, 1.3], 50),
  K("s09_panen", 0.52, [-20, 18, 26], [0, 2, -12], 52), K("s09_panen", 1, [-12, 22, 30], [0, 2, -14], 52),
  K("s10_topi", 0, [0.9, 1.9, 6.6], [0.9, 1.6, 1.3], 54), K("s10_topi", 0.5, [0.9, 1.9, 6.0], [0.9, 1.7, 1.3], 50),
  K("s10_topi", 0.52, [10, 5.9, 3.4], [10, 6.1, -2], 34), K("s10_topi", 1, [10, 6.0, 1.8], [10, 6.15, -2], 30),
];
const CUTS = [
  ...Object.values(SC).map((s) => s.from).filter((x) => x > 0),
  at("s01_hook", 0.51), at("s02_konflik", 0.51), at("s03_jebakan", 0.555), at("s04_orangorangan", 0.51), at("s05_kentongan", 0.51),
  at("s07_rubuha", 0.51), at("s08_klimaks", 0.41), at("s08_klimaks", 0.76), at("s09_panen", 0.51), at("s10_topi", 0.51),
];
const MOODS: [string, Mood][] = [["s01_hook", "malam"], ["s02_konflik", "senja"], ["s03_jebakan", "senja"], ["s04_orangorangan", "senja"], ["s05_kentongan", "malam"], ["s06_analogi", "siang"], ["s07_rubuha", "senja"], ["s08_klimaks", "malam"], ["s09_panen", "senja"], ["s10_topi", "senja"]];
const moodAt = (f: number): Mood => { let m: Mood = "senja"; for (const [n, md] of MOODS) if (f >= SC[n].from) m = md; return m; };
const sceneAt = (f: number): string => { let s = "s01_hook"; for (const n of Object.keys(SC)) if (f >= SC[n].from) s = n; return s; };

/* ------------------------------------------------------------------ isi dunia per frame */
const Story: React.FC<{ f: number; camX: number }> = ({ f, camX }) => {
  const sc = sceneAt(f), t = f / SAWAH_FPS;
  const hatStolen = f >= at("s04_orangorangan", 0.55);
  const owlHat = f >= at("s10_topi", 0.55);
  const rub = sc === "s07_rubuha" ? e01((prog(f, sc) - 0.45) / 0.4) : f >= SC.s08_klimaks.from ? 1 : 0;
  const owlLanded = f >= at("s08_klimaks", 0.62);
  /* terbang: dari kiri-atas ke atap rubuha */
  const fl = e01((prog(f, "s08_klimaks") - 0.3) / 0.32);
  const flying = sc === "s08_klimaks" && !owlLanded && fl > 0;
  const owlP: Vec3 = flying ? [lerp(-38, 10, fl), lerp(15, 5.74, fl) + Math.sin(fl * 9) * 0.4, lerp(-30, -2, fl)] : [10, 5.74, -2];
  const showOwl = (f >= at("s08_klimaks", 0.3)) || sc === "s09_panen" || sc === "s10_topi";
  const wings = flying ? 0.5 + 0.5 * Math.sin(t * 14) : 0.1;
  const trapSnap = e01((prog(f, "s03_jebakan") - 0.3) / 0.06);
  const tp = sc === "s04_orangorangan" ? prog(f, sc) : 0;
  const crowd = sc === "s01_hook" ? 70 : sc === "s02_konflik" ? 14 : sc === "s03_jebakan" ? 6 : sc === "s04_orangorangan" ? 20 : sc === "s05_kentongan" ? 90 : sc === "s08_klimaks" ? 90 : 0;
  const isHuman = ["s02_konflik", "s03_jebakan", "s04_orangorangan", "s05_kentongan", "s07_rubuha", "s08_klimaks", "s09_panen", "s10_topi"].includes(sc);
  const s = (n: string) => SC[n].from;

  let karto: RetroParams | null = null, sari: RetroParams | null = null, kp: Vec3 = [-1.3, 0.05, 1.0], sp: Vec3 = [1.1, 0.05, 1.5];
  const idle = (w: RetroParams, seed: number) => act(w, "startle", f, 1e9, seed);
  if (sc === "s02_konflik") { kp = [-0.9, 0.05, 1.4]; karto = { ...act(PAK_KARTO, "point", f, s(sc) + 90, 2), mouthOpen: talk(f, sc, 1) }; sari = { ...act(BU_SARI, "startle", f, at(sc, 0.62), 3), mouthOpen: talk(f, sc, 2) }; }
  if (sc === "s03_jebakan") { karto = act(PAK_KARTO, "crouch", f, s(sc) + 20, 2); sari = act(BU_SARI, "point", f, s(sc) + 60, 3); kp = [-0.9, 0.05, 1.4]; }
  if (sc === "s04_orangorangan") { karto = act(PAK_KARTO, "push", f, s(sc) + 10, 2); sari = act(BU_SARI, "wave", f, s(sc) + 40, 3); kp = [3.8, 0.05, 1.0]; sp = [-0.4, 0.05, 2.2]; }
  if (sc === "s05_kentongan") { karto = act(PAK_KARTO, "hammerStand", f, s(sc) + 30, 2); kp = [-6.4, 0.2, 1.8]; }
  if (sc === "s07_rubuha") { karto = act(PAK_KARTO, "hammerStand", f, at(sc, 0.4), 2); sari = { ...act(BU_SARI, "point", f, s(sc) + 10, 3), mouthOpen: talk(f, sc, 0) }; kp = [8.4, 0.05, 0.9]; sp = [6.9, 0.05, 1.5]; }
  if (sc === "s08_klimaks") { const k0 = at(sc, 0.5); karto = f < k0 ? act(PAK_KARTO, "point", f, s(sc) + 10, 2) : act(PAK_KARTO, "cheer", f, k0, 2); sari = f < k0 ? idle(BU_SARI, 3) : act(BU_SARI, "cheer", f, k0 + 8, 3); kp = [6.4, 0.05, 1.2]; sp = [8.0, 0.05, 1.8]; }
  if (sc === "s09_panen") { karto = act(PAK_KARTO, "cheer", f, s(sc) + 10, 2); sari = act(BU_SARI, "cheer", f, s(sc) + 20, 3); kp = [-0.8, 0.05, 1.3]; sp = [0.8, 0.05, 1.5]; }
  if (sc === "s10_topi") { karto = { ...act(PAK_KARTO, "point", f, s(sc) + 20, 2), mouthOpen: talk(f, sc, 0) }; sari = { ...act(BU_SARI, "wave", f, at(sc, 0.3), 3), mouthOpen: talk(f, sc, 1) }; kp = [0.3, 0.05, 1.3]; sp = [1.6, 0.05, 1.5]; }
  void isHuman;

  return (
    <>
      {sc !== "s06_analogi" && (
        <>
          <Gubuk p={[-9, 0.2, -1.5]} r={[0, 0.5, 0]} s={1.5} />
          <Kentongan p={[-5.5, 0.1, 2.5]} r={[0, 0.4, 0]} s={1.3} />
          <OrangOrangan p={[6, 0.1, -1.5]} r={[0, -0.3, 0]} s={1.1} sway={Math.sin(t * 1.4)} hat={!hatStolen} />
          {rub > 0 && <Rubuha p={[10, 0.1, -2]} r={[0, 0, 0]} s={1.2 * rub} />}
          {showOwl && <group><BurungHantu p={owlP} r={[0, flying ? 0.9 : 0, 0]} s={OWL_S} wings={wings} />{owlHat && <BowlerHat p={[owlP[0], owlP[1] + 2.28 * OWL_S, owlP[2]]} s={0.24} />}</group>}
          {sc === "s03_jebakan" && (() => { const k = prog(f, sc), ap = e01(k / 0.28), fl = Math.max(0, (k - 0.38) / 0.2); const x = fl > 0 ? -0.95 - fl * fl * 6 : lerp(-1.5, -0.95, ap); return <Tikus p={[x, 0.08, 0.9]} r={[0, fl > 0 ? Math.PI : 0, 0]} s={0.24} mouth={Math.max(0, Math.sin(t * 9))} />; })()}
          {sc === "s03_jebakan" && <group position={[-0.3, 0.12, 0.7]}><Box s={[1.0, 0.08, 0.5]} c="#8a6a3a" p={[0, 0, 0]} o={false} /><Box s={[0.08, 0.04, 0.46]} c="#9aa0a8" p={[0.3 - trapSnap * 0.5, 0.06 + (1 - trapSnap) * 0.12, 0]} r={[0, 0, (1 - trapSnap) * 0.9]} o={false} /></group>}
          {sc === "s04_orangorangan" && tp > 0.55 && <group><Tikus p={[6.9, 2.78, -1.5]} r={[0, 0, 0]} s={0.2} mouth={Math.max(0, Math.sin(t * 8))} /><BowlerHat p={[6.88, 3.02, -1.5]} s={0.26} /></group>}
          {crowd > 0 && <Swarm f={f} n={crowd} seed={sc === "s01_hook" ? 3 : 9} camX={camX} fleeFrom={sc === "s08_klimaks" ? at(sc, 0.62) : undefined} zr={sc === "s01_hook" ? [0.6, 1.8] : [-1.6, 3.4]} />}
          {karto && <RetroCard p={karto} position={kp} height={CH} card={CARD_PBR} />}
          {sari && <RetroCard p={sari} position={sp} height={CH * 0.95} card={CARD_PBR} />}
        </>
      )}
      {sc === "s06_analogi" && <TokoKue f={f} />}
    </>
  );
};

export const KompleksSawah: React.FC = () => {
  const f = useCurrentFrame();
  let cam: Cam = evaluateCamShots(KEYS, f, SAWAH_FRAMES, CUTS, 17);
  cam = addSteadicamBreathing(cam, f, 0.028, 0.022, 0.042, 0.058, 0.35);
  const sc = sceneAt(f);
  if (sc === "s05_kentongan") cam = addTremor(cam, f, at(sc, 0.2), at(sc, 0.5), { amp: 0.035, freqX: 0.7, freqY: 0.85, lookFactor: 0.5 });
  if (sc === "s08_klimaks") cam = addTremor(cam, f, at(sc, 0.45), at(sc, 0.65), { amp: 0.04, freqX: 0.7, freqY: 0.85, lookFactor: 0.5 });
  const close = ["s02_konflik", "s03_jebakan", "s04_orangorangan", "s10_topi"].includes(sc);
  return (
    <AbsoluteFill style={{ background: "#101830" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: cam.fov, near: 0.15, far: 1200, position: cam.pos }}>
        <LatarSawah mood={moodAt(f)} f={f} cam={cam} showStory={false} focusRange={close ? 7 : 12} blur={close ? 4.0 : 3.0}>
          <Story f={f} camX={cam.pos[0]} />
        </LatarSawah>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
