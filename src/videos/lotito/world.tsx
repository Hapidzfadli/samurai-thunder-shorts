/* ================================================================== */
/* Dunia 3D 60 fps "DIA MAKAN SATU PESAWAT" (Michel Lotito)             */
/* 5 adegan: hook panggung → ruang periksa → eskalasi (panggung→hangar) */
/* → analogi dapur → klimaks hangar. Karakter selalu bergerak (actL).   */
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { addSteadicamBreathing, addTremor, evaluateCamShots } from "../../camera";
import type { Cam, CamKey } from "../../camera";
import { atSceneOf, e01, mouthFreq, talkAt } from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import { RetroCard, RetroInHand, CARD, ACTIONS, eatLift, retroRigInfo, beanCanvasToWorld, BH } from "../../characters";
import type { RetroParams } from "../../characters";
import { LatarLotito, SET_ORIGIN } from "./latar";
import type { SetId } from "./latar";
import { actL } from "./motion";
import { MICHEL, DOKTER, TUKANG, PENONTON_A, PENONTON_B } from "./cast";
import { BotolMinyak, Cessna, Gelas, GarpuRaksasa, Komputer, LampuGantung, Plakat, Ranjang, Sepeda, Televisi, Troli } from "./props";
import timing from "./data/timing.json";

export const LOTITO_FPS = timing.fps;
export const LOTITO_FRAMES = timing.total;
export const LOTITO_SCENES = timing.scenes as Record<string, SceneSpan>;
const SC = LOTITO_SCENES;
const LINES = timing.lines as TimingLine[];
export const lotitoAt = (n: string, fr: number) => atSceneOf(SC, n, fr);
const at = lotitoAt;
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };
const lerp = (a: number, b: number, k: number) => a + (b - a) * e01(k);
const lineOf = (sc: string, idx: number) => LINES.find((l) => l.scene === sc && l.idx === idx)!;
const talk = (f: number, sc: string, idx: number) => talkAt(LINES, sc, idx, f, mouthFreq(LOTITO_FPS));
const sub = (a: Vec3, o: Vec3): Vec3 => [a[0] - o[0], a[1] - o[1], a[2] - o[2]];
const add = (a: Vec3, o: Vec3): Vec3 => [a[0] + o[0], a[1] + o[1], a[2] + o[2]];

/* ------------------------------------------------------------------ jadwal aksi */
type Sched = [number, string][];
const ACT_S01: Sched = [[-28, "gulp"], [112, "swallow"], [142, "rubBelly"]];
const S02 = (i: number) => lineOf("s02_dokter", i).from;
const S03 = (i: number) => lineOf("s03_eskalasi", i).from;
const S04 = (i: number) => lineOf("s04_analogi", i).from;
const S05 = (i: number) => lineOf("s05_klimaks", i).from;
const M_SCHED: Record<string, Sched> = {
  s01_hook: ACT_S01,
  s02_dokter: [[SC.s02_dokter.from, "swallow"], [S02(2), "rubBelly"], [S02(3), "nodHappy"], [S02(4), "rubBelly"]],
  s03_eskalasi: [[SC.s03_eskalasi.from, "forkUp"], [S03(0) + 100, "chew"], [S03(1), "forkUp"], [S03(1) + 80, "chew"], [S03(2), "forkUp"], [S03(3), "chew"], [S03(4), "forkUp"], [S03(4) + 70, "swallow"], [S03(5), "drink"], [S03(5) + 70, "rubBelly"]],
  s04_analogi: [[SC.s04_analogi.from, "forkUp"], [S04(0) + 90, "chew"], [S04(1), "drink"], [S04(1) + 100, "chew"], [S04(2), "swallow"], [S04(2) + 70, "nodHappy"]],
  s05_klimaks: [[SC.s05_klimaks.from, "nodHappy"], [S05(1), "rubBelly"], [S05(2), "swallow"], [S05(3), "forkUp"], [S05(3) + 60, "swallow"], [S05(3) + 100, "nodHappy"]],
};
const D_SCHED: Record<string, Sched> = {
  s02_dokter: [[SC.s02_dokter.from, "stetho"], [S02(3), "startle"], [S02(4), "nodHappy"]],
  s05_klimaks: [[SC.s05_klimaks.from, "nodHappy"], [S05(2), "startle"]],
};
const T_SCHED: Sched = [[S03(5), "grind"]];

const sceneAt = (f: number): string => { let s = "s01_hook"; for (const n of Object.keys(SC)) if (f >= SC[n].from) s = n; return s; };
const inHangar = (f: number) => f >= S03(5) && f < SC.s04_analogi.from || f >= SC.s05_klimaks.from;
const setAt = (f: number): SetId => {
  const sc = sceneAt(f);
  if (sc === "s01_hook") return "panggung";
  if (sc === "s02_dokter") return "periksa";
  if (sc === "s03_eskalasi") return f >= S03(5) ? "hangar" : "panggung";
  if (sc === "s04_analogi") return "dapur";
  return "hangar";
};

/** posisi X Michel di panggung (s03): berjalan ke tiap benda yang akan dimakan */
const M_STOPS: [number, number][] = [[0, 0.6], [1, 0.6], [2, -1.1], [3, 1.3], [4, -0.4], [5, 0]];
const mWalk = (f: number): { x: number; moving: boolean } => {
  const pts = M_STOPS.map(([i, x]) => [S03(i), x] as [number, number]);
  let x = pts[0][1], moving = false;
  for (let k = 1; k < pts.length; k++) {
    const [f1, x1] = pts[k], [f0, x0] = pts[k - 1];
    const a = f1 - 40;
    if (f >= f1) x = x1;
    else if (f > a && x1 !== x0) { x = x0 + (x1 - x0) * e01((f - a) / 40); moving = true; break; }
    else { x = x0; break; }
  }
  return { x, moving };
};
const run = (who: RetroParams, sched: Sched | undefined, f: number, seed: number): { p: RetroParams; id: string; f0: number } => {
  const s = sched ?? [];
  let i = -1; for (let k = 0; k < s.length; k++) if (f >= s[k][0]) i = k;
  if (i < 0) return { p: actL(who, "nodHappy", f, 0, seed), id: "nodHappy", f0: 0 };
  const prev = i > 0 ? { id: s[i - 1][1], f0: s[i - 1][0] } : undefined;
  return { p: actL(who, s[i][1], f, s[i][0], seed, prev), id: s[i][1], f0: s[i][0] };
};

/* ------------------------------------------------------------------ kamera (koordinat lokal set) */
type Shot = { a: number; b: number; set: SetId; pa: Vec3; la: Vec3; fa: number; pb: Vec3; lb: Vec3; fb: number };
const SH = (a: number, b: number, set: SetId, pa: Vec3, la: Vec3, fa: number, pb: Vec3, lb: Vec3, fb: number): Shot => ({ a, b, set, pa, la, fa, pb, lb, fb });
const F = (sc: string, k: number) => at(sc, k);
const SHOTS: Shot[] = [
  SH(0, F("s01_hook", 0.32), "panggung", [0.2, 1.9, 2.3], [0, 1.9, -1], 34, [0.3, 1.7, 3.8], [0, 1.4, -1], 38),
  SH(F("s01_hook", 0.32), SC.s01_hook.to, "panggung", [1.4, 0.7, 2.6], [0, 1.5, -1.4], 44, [0.8, 0.9, 3.2], [0, 1.5, -1.4], 42),
  SH(SC.s02_dokter.from, S02(2), "periksa", [0.2, 2.0, 1.8], [0.1, 1.7, -4], 48, [0.1, 2.0, 2.1], [0.1, 1.7, -4], 46),
  SH(S02(2), S02(3), "periksa", [1.2, 1.5, 0.8], [0.8, 1.3, -1.2], 38, [1.1, 1.5, 0.5], [0.8, 1.3, -1.2], 34),
  SH(S02(3), SC.s02_dokter.to, "periksa", [0.3, 2.2, 2.4], [0.2, 1.7, -3], 48, [0.1, 2.0, 1.6], [0.1, 1.8, -3], 44),
  SH(SC.s03_eskalasi.from, S03(2), "panggung", [-1.2, 2.2, 4.6], [0.4, 1.5, -0.6], 44, [0.5, 1.8, 3.8], [0.4, 1.4, -0.6], 40),
  SH(S03(2), S03(5), "panggung", [-2.2, 1.3, 3.4], [0, 1.4, -0.8], 46, [1.6, 1.9, 4.4], [0, 1.4, -0.8], 46),
  SH(S03(5), SC.s03_eskalasi.to, "hangar", [-4, 2.8, 8], [0, 1.8, -5], 50, [-1.6, 1.9, 4.8], [-1.2, 1.5, -2.0], 42),
  SH(SC.s04_analogi.from, S04(1), "dapur", [0.3, 2.0, 5.2], [0.3, 1.5, -2.0], 50, [0.2, 1.8, 4.4], [0.2, 1.5, -1.8], 48),
  SH(S04(1), SC.s04_analogi.to, "dapur", [1.2, 1.2, 5.0], [0.1, 1.7, -1.6], 48, [0.2, 1.8, 4.4], [0.0, 1.6, -1.6], 44),
  SH(SC.s05_klimaks.from, S05(3), "hangar", [2.0, 1.9, 5.6], [0.2, 1.5, -1.4], 48, [0.8, 1.9, 4.6], [0.1, 1.5, -1.2], 46),
  SH(S05(3), SC.s05_klimaks.to, "hangar", [-0.2, 1.9, 2.4], [-0.45, 1.8, -1.2], 36, [-0.3, 1.9, 2.9], [-0.45, 1.8, -1.2], 36),
];
const KEYS: CamKey[] = SHOTS.flatMap((s) => [
  [s.a, ...s.pa, ...s.la, s.fa] as CamKey,
  [Math.max(s.a + 1, s.b - 1), ...s.pb, ...s.lb, s.fb] as CamKey,
]);
const CUTS = [...new Set(SHOTS.map((s) => s.b))].filter((x) => x < LOTITO_FRAMES);
const shotAt = (f: number) => { let r = SHOTS[0]; for (const s of SHOTS) if (f >= s.a) r = s; return r; };

/* ------------------------------------------------------------------ isi dunia */
const Hand: React.FC<{ id: string; f0: number; p: RetroParams; pos: Vec3; h: number; cam: Vec3; f: number }> = ({ id, f0, p, pos, h, cam, f }) => {
  const a = ACTIONS.find((x) => x.id === id);
  if (!a) return null;
  const t0 = Math.max(0, f - f0) * 0.5, t = a.loop ? t0 % a.dur : Math.min(a.dur, t0);
  const k = eatLift(id, t);
  if (id === "gulp") return null;
  if (id === "chew" || id === "forkUp") return <RetroInHand p={p} position={pos} height={h} cam={cam} hand="R" off={[0, 0, 0.05]} rot={[0, 0, 0.35 + 1.0 * k]}><GarpuRaksasa s={0.32} p={[0, -0.55, 0]} /></RetroInHand>;
  if (id === "drink") return <RetroInHand p={p} position={pos} height={h} cam={cam} hand="R" off={[0, 0, 0.05]} rot={[0, 0, 0.6 * k]}><Gelas s={0.55} p={[0, -0.25, 0]} /></RetroInHand>;
  return null;
};

/** HOOK: mulut Michel melebar raksasa, satu pesawat utuh (besar) meluncur masuk hidung-dulu (dipotong bidang di mulut).
 *  Hanya dipakai di panggung (origin dunia [0,0,0]) karena bidang potong memakai koordinat dunia. */
const GULP_F0 = 6, GULP_DUR = 92;
const gulpMouth = (f: number) => {
  const grow = e01(f / 40), shrink = e01((f - 104) / 20);
  return Math.max(0, (0.3 + 0.7 * grow) * (1 - shrink) - (f > 126 ? 1 : 0));
};
const rnd = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const BURSTS = [30, 48, 66, 84];
/** serpihan baut & logam yang menyembur dari mulut tiap gigitan + asap abu di sisi kanan */
const Hancur: React.FC<{ f: number; m: Vec3; face: number; px: number }> = ({ f, m, face, px }) => {
  const right: Vec3 = [Math.cos(face), 0, -Math.sin(face)], fwd: Vec3 = [Math.sin(face), 0, Math.cos(face)];
  const at3 = (x: number, y: number, z: number): Vec3 => [m[0] + right[0] * x + fwd[0] * z, m[1] + y, m[2] + right[2] * x + fwd[2] * z];
  const parts: React.ReactNode[] = [];
  BURSTS.forEach((b, bi) => {
    const age = (f - b) / 60;
    if (age < 0 || age > 1) return;
    for (let i = 0; i < 14; i++) {
      const r1 = rnd(i, b), r2 = rnd(i + 9, b), r3 = rnd(i + 21, b), r4 = rnd(i + 33, b);
      const pos = at3((r1 - 0.5) * 6 * age, 0.6 * (r2 - 0.3) + (1.2 + r2 * 3.4) * age - 4.8 * age * age, 0.3 + (0.8 + r3 * 1.4) * age);
      const sz = 0.025 + r4 * 0.04;
      const col = ["#e8e8ee", "#b9bcc6", "#c8453a", "#8a8d99"][(i + bi) % 4];
      parts.push(i % 3 === 0
        ? <mesh key={`${b}-${i}`} position={pos} rotation={[age * 9 + i, age * 7, i]}><cylinderGeometry args={[sz * 0.45, sz * 0.45, sz * 1.8, 6]} /><meshBasicMaterial color="#8a8d99" /></mesh>
        : <mesh key={`${b}-${i}`} position={pos} rotation={[age * 8 + i, age * 6 + r1 * 3, i * 2]}><boxGeometry args={[sz * 1.6, sz * 0.5, sz]} /><meshBasicMaterial color={col} /></mesh>);
    }
  });
  for (let i = 0; i < 9; i++) {
    const t = (f - 40 - i * 7) / 80;
    if (t < 0 || t > 1) continue;
    const pos = at3(0.55 + 0.22 * (i % 3) + t * 0.35, -0.55 + t * 1.0 + 0.08 * i, 0.25);
    parts.push(<mesh key={`s${i}`} position={pos} scale={(0.12 + 0.3 * t) * (1 + 0.15 * (i % 2))}><sphereGeometry args={[1, 14, 12]} /><meshBasicMaterial color="#9c9ca4" transparent opacity={0.5 * (1 - t)} depthWrite={false} /></mesh>);
  }
  void px;
  return <>{parts}</>;
};

/** potongan besar pesawat yang terlempar saat digigit (sayap kiri/kanan, ekor, roda) */
const POTONGAN: { t: number; k: "sayap" | "ekor" | "roda"; vx: number; vy: number; vz: number }[] = [
  { t: 46, k: "sayap", vx: 2.6, vy: 3.4, vz: 0.4 }, { t: 52, k: "sayap", vx: -2.8, vy: 3.0, vz: 0.4 },
  { t: 68, k: "ekor", vx: 1.2, vy: 4.4, vz: 0.3 }, { t: 80, k: "roda", vx: -1.6, vy: 2.6, vz: 0.5 },
];
const Potongan: React.FC<{ f: number; m: Vec3; face: number }> = ({ f, m, face }) => {
  const right: Vec3 = [Math.cos(face), 0, -Math.sin(face)], fwd: Vec3 = [Math.sin(face), 0, Math.cos(face)];
  return <>{POTONGAN.map((q, i) => {
    const age = (f - q.t) / 60;
    if (age < 0 || age > 1.1) return null;
    const x = q.vx * age, y = 0.2 + q.vy * age - 4.8 * age * age, z = 0.35 + q.vz * age;
    const pos: Vec3 = [m[0] + right[0] * x + fwd[0] * z, m[1] + y, m[2] + right[2] * x + fwd[2] * z];
    const rot: [number, number, number] = [age * 7 + i, age * 5, age * 9 * (i % 2 ? 1 : -1)];
    return (
      <mesh key={i} position={pos} rotation={rot}>
        {q.k === "sayap" ? <boxGeometry args={[0.33, 0.045, 1.0]} /> : q.k === "ekor" ? <boxGeometry args={[0.27, 0.34, 0.05]} /> : <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />}
        <meshStandardMaterial color={q.k === "sayap" ? "#e8e8e2" : q.k === "ekor" ? "#c8453a" : "#2a2a2e"} flatShading />
      </mesh>
    );
  })}</>;
};
const cessnaGulpCut = (f: number) => (f < 46 ? 0 : f < 52 ? 0.34 : f < 68 ? 0.52 : f < 80 ? 0.7 : 0.84);

const PesawatMulut: React.FC<{ p: RetroParams; pos: Vec3; h: number; cam: Vec3; f: number }> = ({ p, pos, h, cam, f }) => {
  const gl = useThree((x) => x.gl);
  const grp = useRef<THREE.Group>(null);
  const plane = useRef(new THREE.Plane(new THREE.Vector3(1, 0, 0), 0));
  const info = retroRigInfo(p);
  const mC: [number, number] = [info.head[0], info.head[1] + info.R * 0.42];
  const m = beanCanvasToWorld(mC[0], mC[1], pos, h, cam, false, 0.07);
  const face = Math.atan2(cam[0] - pos[0], cam[2] - pos[2]);
  const px = h / BH; // dunia per piksel kanvas
  const th = Math.PI / 2 + 0.5, S = 0.3;
  const dl: Vec3 = [Math.cos(th), Math.sin(th), 0];
  const dir: Vec3 = [dl[0] * Math.cos(face), dl[1], -dl[0] * Math.sin(face)];
  const u = e01((f - GULP_F0) / GULP_DUR);
  const sOff = -0.4 + u * (5.9 * S + 0.4 + 0.1); // jarak hidung dari bidang mulut (negatif = masih di luar)
  const nose: Vec3 = [m[0] + dir[0] * sOff, m[1] + dir[1] * sOff, m[2] + dir[2] * sOff];
  const g = gulpMouth(f), rw = info.R * 0.95 * px * g, rh = info.R * 0.7 * px * g;
  plane.current.normal.set(-dir[0], -dir[1], -dir[2]);
  plane.current.constant = dir[0] * m[0] + dir[1] * m[1] + dir[2] * m[2];
  gl.localClippingEnabled = true;
  useLayoutEffect(() => {
    grp.current?.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh || me.userData.clipDone) return;
      me.material = (me.material as THREE.Material).clone();
      (me.material as THREE.Material).clippingPlanes = [plane.current];
      me.userData.clipDone = true;
    });
  });
  const show = f < 130;
  return (
    <>
      {g > 0.02 && (
        <group position={[m[0], m[1] - rh * 0.1, m[2]]} rotation={[0, face, 0]}>
          <mesh scale={[rw * 1.08, rh * 1.08, 1]}><circleGeometry args={[1, 40]} /><meshBasicMaterial color="#1b1410" /></mesh>
          <mesh position={[0, 0, 0.004]} scale={[rw, rh, 1]}><circleGeometry args={[1, 40]} /><meshBasicMaterial color="#3a0f16" /></mesh>
          <mesh position={[0, -rh * 0.45, 0.008]} scale={[rw * 0.55, rh * 0.32, 1]}><circleGeometry args={[1, 32]} /><meshBasicMaterial color="#e06a78" /></mesh>
          <mesh position={[0, rh * 0.78, 0.008]}><planeGeometry args={[rw * 1.1, rh * 0.18]} /><meshBasicMaterial color="#fbf7f0" /></mesh>
        </group>
      )}
      <Hancur f={f} m={m} face={face} px={px} />
      <Potongan f={f} m={m} face={face} />
      {show && (
        <group ref={grp} position={nose} rotation={[0, face, 0]}>
          <group rotation={[0, 0, th + 0.07 * Math.sin(f * 1.3) * e01((f - 24) / 8) * (1 - e01((f - 80) / 10))]}>
            <group scale={S}><Cessna p={[-2.98, -1.5, 0]} s={1} cut={cessnaGulpCut(f)} spin={f * 0.9 + 1} /></group>
          </group>
        </group>
      )}
    </>
  );
};

/** tubuh Michel di hook: marah → mengunyah bergetar → perut buncit → pusing kekenyangan */
const hookBody = (p: RetroParams, f: number): RetroParams => {
  const shake = e01((f - 24) / 8) * (1 - e01((f - 96) / 14));
  const belly = e01((f - 100) / 46) * (1 + 0.035 * Math.sin(f * 0.45));
  return {
    ...p,
    expr: f < 112 ? "marah" : p.expr,
    headTilt: (p.headTilt ?? 0) + 4 * shake * Math.sin(f * 1.35),
    squash: (p.squash ?? 0) + 0.03 * shake * Math.sin(f * 1.9),
    legL: shake > 0.02 ? [-10 + 2 * shake * Math.sin(f * 1.6), 4] : p.legL,
    legR: shake > 0.02 ? [10 - 2 * shake * Math.sin(f * 1.6), -4] : p.legR,
    belly: Math.min(1.04, belly),
    dizzy: f >= 120,
    sweat: f >= 104,
  };
};

const Crumbs: React.FC<{ f: number; at: Vec3 }> = ({ f, at: o }) => (
  <group>
    {Array.from({ length: 9 }, (_, i) => {
      const t = ((f / 60) * 1.3 + i * 0.37) % 1.2;
      return <mesh key={i} position={[o[0] + Math.sin(i * 2.1) * 0.18 + Math.sin(i + f * 0.05) * 0.04, o[1] - t * 1.1, o[2] + 0.3 + (i % 3) * 0.04]} rotation={[t * 4, i, t * 3]}><boxGeometry args={[0.07, 0.05, 0.07]} /><meshStandardMaterial color={i % 2 ? "#e8e8e2" : "#c8453a"} /></mesh>;
    })}
  </group>
);

const eatK = (f: number, a: number, b: number) => e01((f - a) / Math.max(1, b - a));

const Story: React.FC<{ f: number; camL: Vec3 }> = ({ f, camL }) => {
  const sc = sceneAt(f), set = setAt(f);
  const hasM = true;
  const mP: Record<string, [Vec3, number]> = {
    s01_hook: [[0, 0.4, -1], 2.3], s02_dokter: [[-0.35, 1.55, -4], 2.1], s03_p: [[0, 0.4, -0.2], 2.3], s03_h: [[-1.4, 0.05, -1.6], 2.3], s04_analogi: [[-0.55, 0.05, -1.0], 2.3], s05_klimaks: [[-0.45, 0.05, -1.2], 2.3],
  };
  const key = sc === "s03_eskalasi" ? (set === "hangar" ? "s03_h" : "s03_p") : sc;
  const [mpos0, mh] = mP[key];
  const wk = sc === "s03_eskalasi" && set === "panggung" ? mWalk(f) : null;
  const mr0 = run(MICHEL, M_SCHED[sc], f, 1);
  const mpos: Vec3 = [mpos0[0] + (wk ? wk.x : 0) + Math.sin(f * 0.035) * 0.06, mpos0[1], mpos0[2]];
  const mr = wk?.moving ? { p: actL(MICHEL, "walk3q", f, 0, 1), id: "walk3q", f0: 0 } : mr0;
  const dr = D_SCHED[sc] ? run(DOKTER, D_SCHED[sc], f, 2) : null;
  const tr = set === "hangar" && sc === "s03_eskalasi" ? run(TUKANG, T_SCHED, f, 3) : null;
  const pm0: RetroParams = sc === "s02_dokter" ? { ...mr.p, expr: "datar" } : mr.p;
  const pm: RetroParams = sc === "s01_hook" ? hookBody(pm0, f) : pm0;
  const sD = lineOf("s02_dokter", 2);
  const dokterP = dr ? { ...dr.p, mouthOpen: f >= sD.from && f <= sD.to ? talk(f, "s02_dokter", 2) : (dr.p as RetroParams).mouthOpen } : null;
  const dkPos: Vec3 = sc === "s02_dokter" ? [0.5, 0.05, -1.6] : [1.6, 0.05, -1.0];
  const cessnaCut = sc === "s01_hook" ? lerp(0.12, 0.42, f / SC.s01_hook.to) : sc === "s03_eskalasi" ? lerp(0.42, 0.9, eatK(f, S03(5), SC.s03_eskalasi.to)) : 0.95;
  const isHook = sc === "s01_hook";
  return (
    <>
      {hasM && <RetroCard p={pm} position={mpos} height={mh} card={CARD_PBR} />}
      {hasM && <Hand id={mr.id} f0={mr.f0} p={pm} pos={mpos} h={mh} cam={camL} f={f} />}
      {isHook && <PesawatMulut p={pm} pos={mpos} h={mh} cam={camL} f={f} />}
      
      {dokterP && <RetroCard p={dokterP} position={dkPos} height={2.2} card={CARD_PBR} />}
      {tr && <RetroCard p={tr.p} position={[2.4, 0.05, -2.0]} height={2.2} card={CARD_PBR} />}
      {sc === "s05_klimaks" && <Plakat p={[0.75, 0, -0.5]} r={[0, -0.4, 0]} s={0.95} />}
      {set === "hangar" && sc === "s03_eskalasi" && <><BotolMinyak p={[-3.0, 0, -0.4]} s={1.4} /><Gelas p={[-2.2, 0, -0.4]} s={1.2} /></>}
      {/* panggung: tumpukan benda yang menyusut tiap tahap */}
      {set === "panggung" && sc === "s03_eskalasi" && (() => {
        const sep = 1 - eatK(f, S03(0), S03(1) + 60), tro = 1 - eatK(f, S03(1) + 80, S03(3)), tv = 1 - eatK(f, S03(2), S03(4)), ran = 1 - eatK(f, S03(3), S03(4) + 60), kom = 1 - eatK(f, S03(4), S03(5));
        return <>
          {sep > 0.02 && <Sepeda p={[2.0, 0.4, -0.8]} r={[0, -0.7, 0]} s={1.5 * sep} />}
          {tro > 0.02 && <Troli p={[-2.4, 0.4, -0.9]} r={[0, 0.5, 0]} s={1.3 * tro} />}
          {tv > 0.02 && <Televisi p={[2.6, 0.4, -1.8]} s={1.3 * tv} />}
          {ran > 0.02 && <Ranjang p={[-3.2, 0.4, -2.0]} r={[0, 0.4, 0]} s={1.2 * ran} />}
          {kom > 0.02 && <Komputer p={[0.2, 0.4, -2.8]} s={1.2 * kom} />}
          <LampuGantung p={[-6.5, 3, -2]} s={1.1 * (1 - eatK(f, S03(3), S03(4)))} />
        </>;
      })()}
      {set === "panggung" && (sc === "s01_hook" || sc === "s03_eskalasi") && <>
        <RetroCard p={{ ...PENONTON_A, ...actL(PENONTON_A, "cheer", f, 0, 5), expr: "kaget" }} position={[-4.4, 0.7, 6.0]} height={1.5} card={CARD_PBR} />
        <RetroCard p={{ ...PENONTON_B, ...actL(PENONTON_B, "nodHappy", f, 20, 6), expr: "senang" }} position={[1.6, 0.7, 6.0]} height={1.5} card={CARD_PBR} />
      </>}
      {set === "dapur" || (set === "panggung" && sc === "s01_hook") ? null : null}
    </>
  );
};

export const KompleksLotito: React.FC = () => {
  const f = useCurrentFrame();
  const sh = shotAt(f), set = setAt(f), o = SET_ORIGIN[set];
  let cam: Cam = evaluateCamShots(KEYS, f, LOTITO_FRAMES, CUTS, 17);
  cam = addSteadicamBreathing(cam, f, 0.028, 0.022, 0.042, 0.058, 0.35);
  if (sceneAt(f) === "s01_hook") cam = addTremor(cam, f, 28, 100, { amp: 0.035, freqX: 0.9, freqY: 1.1, lookFactor: 0.5 });
  if (set === "hangar" && sc3(f)) cam = addTremor(cam, f, S03(5) + 30, S03(5) + 150, { amp: 0.03, freqX: 0.7, freqY: 0.85, lookFactor: 0.5 });
  void sh;
  if (sc3(f) && set === "panggung") { const dx = mWalk(f).x * 0.85; cam = { ...cam, pos: [cam.pos[0] + dx, cam.pos[1], cam.pos[2]], look: [cam.look[0] + dx, cam.look[1], cam.look[2]] }; }
  const camW: Cam = { ...cam, pos: add(cam.pos as Vec3, o), look: add(cam.look as Vec3, o) };
  const sc = sceneAt(f);
  const eaten = sc === "s04_analogi" ? eatK(f, SC.s04_analogi.from + 20, SC.s04_analogi.to - 40) : 0;
  const cut = set === "hangar" ? (sc === "s03_eskalasi" ? lerp(0.42, 0.9, eatK(f, S03(5), SC.s03_eskalasi.to)) : 0.95) : sc === "s01_hook" ? lerp(0.12, 0.42, f / SC.s01_hook.to) : 0;
  return (
    <AbsoluteFill style={{ background: "#101830" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.15, far: 600, position: camW.pos }}>
        <LatarLotito set={set} f={f} cam={camW} cut={cut} eaten={eaten} focusRange={9} blur={3.0}>
          <Story f={f} camL={sub(camW.pos as Vec3, o)} />
        </LatarLotito>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
const sc3 = (f: number) => sceneAt(f) === "s03_eskalasi";
void inHangar;
