/* ================================================================== */
/* Dunia 3D 60 fps "JEMBATAN INI MENARI SAMPAI RUNTUH" (Tacoma 1940)   */
/*  Zona: B jembatan (0,0,0) · O kantor+lab (300,0,0) · K taman        */
/*  ayunan (-300,0,0) · X cutaway X-ray (600,0,0) · N jembatan 1950    */
/*  (0,0,-400). Dek prosedural (bridge.tsx), tokoh RetroCard faceCam.  */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig, addSteadicamBreathing, addTremor, evaluateCamShots } from "../../camera";
import type { CamKey } from "../../camera";
import { CinePost, LightShaft, RainStreaks, XRayBox, atSceneOf, clamp01, e01, getSoftPuffTex, mouthFreq, progOf, t30, talkAt, toSec, P, Box, G, Tex, label } from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import { RetroCard, RetroInHand, CARD, life, ACTIONS, poseOf, mixPose } from "../../characters";
import type { RetroParams } from "../../characters";
import { RetroSky, pbrMat } from "../../style";
import { DARMO, DEWI, BOWO, WARTAWAN, PENGEMUDI, PETUGAS_TOL, ANAK_AYUNAN } from "./cast";
import { BR, TacomaBridge, Strait, Shores, SplashColumn, TowerFlag, deckAt, deckPoint, BREAK_X0, CALM } from "./bridge";
import type { BridgeState } from "./bridge";
import { Sedan1940, TollBooth, BridgeSign, DraftingTable, WindTunnel, SwingSet, BowoCap, PressCamera, GirderCompare, ClosedBarrier } from "./props";
import timing from "./data/timing.json";

export const TACOMA_FPS = timing.fps;
export const TACOMA_FRAMES = timing.total;
const SC = timing.scenes as Record<string, SceneSpan>;
const LINES = timing.lines as TimingLine[];
const at = (n: string, fr: number) => atSceneOf(SC, n, fr);
const prog = (f: number, n: string) => progOf(SC, f, n);

const O: Vec3 = [300, 0, 0];   // kantor + lab
const K: Vec3 = [-300, 0, 0];  // taman ayunan
const XR: Vec3 = [600, 0, 0];  // cutaway X-ray
const N: Vec3 = [0, 0, -400];  // jembatan pengganti 1950 (kaku)
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };
const CH = 1.85; // tinggi kartu → tokoh ≈ 1,7 m

/** pose aksi dari pustaka `ACTIONS` (basis 30 fps) pada frame f; mulai di f0 */
const act = (who: RetroParams, id: string, f: number, f0 = 0, seed = 0): RetroParams => {
  const a = ACTIONS.find((x) => x.id === id)!;
  const t = Math.max(0, f - f0) * (30 / TACOMA_FPS);
  const at_ = (x: number) => { const u = Math.max(0, x); return a.loop ? ((u % a.dur) + a.dur) % a.dur : Math.min(a.dur, u); };
  /* penghalusan temporal: kernel segitiga 1-2-1 pada ±1 frame (60 fps) → gerak sendi tidak patah-patah */
  const d = 30 / TACOMA_FPS;
  const pm = poseOf(id, at_(t - d), who), pc = poseOf(id, at_(t), who), pp = poseOf(id, at_(t + d), who);
  const sm = mixPose(mixPose(pm, pp, 0.5), pc, 0.5);
  return { ...sm, ...life(f, seed, TACOMA_FPS) } as RetroParams;
};

/* ------------------------------------------------------------------ keadaan jembatan per frame */
const lerp = (a: number, b: number, k: number) => a + (b - a) * e01(k);
const bridgeState = (f: number): BridgeState => {
  const t = toSec(f, TACOMA_FPS);
  let A = 0.4, tw = 0.05, breakT = -1;
  if (f < SC.s02_proyek.from) { const k = prog(f, "s01_hook"); A = lerp(1.6, 2.8, k); tw = lerp(0.10, 0.30, k); }
  else if (f < SC.s05_puntir.from) { const k = prog(f, "s04_naikturun"); A = lerp(2.6, 2.0, k); tw = lerp(0.12, 0.26, k); }
  else if (f < SC.s06_kacau.from) { const k = prog(f, "s05_puntir"); A = lerp(1.8, 1.3, k); tw = lerp(0.28, 0.58, k); }
  else if (f < SC.s07_ayunan.from) { const k = prog(f, "s06_kacau"); A = lerp(1.3, 1.0, k); tw = lerp(0.58, 0.79, k); }
  else if (f < SC.s09_runtuh.from) { A = 0.9; tw = 0.74; }
  else { A = 0.9; tw = 0.79; const bf = at("s09_runtuh", 0.12); if (f >= bf) breakT = (f - bf) / TACOMA_FPS; }
  const sn = f >= at("s06_kacau", 0.30) ? (f - at("s06_kacau", 0.30)) / TACOMA_FPS : -1;
  return { A, tw, breakT, t, snap: sn };
};

const MOOD = (f: number): { dark: number; sunInt: number; fog: string; fogN: number; fogF: number; wind: number; rain: number } => {
  if (f < SC.s05_puntir.from) return { dark: 0.0, sunInt: 2.5, fog: "#cfd9dc", fogN: 90, fogF: 420, wind: 0.5, rain: 0 };
  if (f < SC.s06_kacau.from) return { dark: 0.35, sunInt: 1.7, fog: "#aab6ba", fogN: 70, fogF: 330, wind: 0.9, rain: 0 };
  if (f < SC.s07_ayunan.from) return { dark: 0.7, sunInt: 1.0, fog: "#7a878d", fogN: 32, fogF: 190, wind: 1.1, rain: 0.9 };
  if (f < SC.s08_makro.from) return { dark: 0.0, sunInt: 2.8, fog: "#dfe9f0", fogN: 120, fogF: 520, wind: 0.2, rain: 0 };
  if (f < SC.s10_topi.from) return { dark: 0.6, sunInt: 1.2, fog: "#74848b", fogN: 60, fogF: 520, wind: 1.1, rain: 0.7 };
  return { dark: 0.0, sunInt: 2.8, fog: "#dfe9f0", fogN: 120, fogF: 520, wind: 0.2, rain: 0 };
};

/* ------------------------------------------------------------------ kantor + lab terowongan angin */
const Office: React.FC<{ f: number; sec: number }> = ({ f, sec }) => {
  const wall = useMemo(() => pbrMat({ color: "#d8cdb2", rough: 0.9, metal: 0 }), []);
  const floor = useMemo(() => pbrMat({ color: "#8a6a46", rough: 0.8, metal: 0 }), []);
  const glass = useMemo(() => pbrMat({ color: "#bcdde8", rough: 0.1, metal: 0.1, emissive: "#d8f0f8", ei: 0.9 }), []);
  return (
    <group position={O}>
      <mesh position={[0, -0.1, 0]} receiveShadow material={floor}><boxGeometry args={[16, 0.2, 12]} /></mesh>
      <mesh position={[0, 3, -5.9]} receiveShadow material={wall}><boxGeometry args={[16, 6, 0.2]} /></mesh>
      <mesh position={[-7.9, 3, 0]} receiveShadow material={wall}><boxGeometry args={[0.2, 6, 12]} /></mesh>
      <mesh position={[7.9, 3, 0]} receiveShadow material={wall}><boxGeometry args={[0.2, 6, 12]} /></mesh>
      {/* jendela besar menghadap selat */}
      <mesh position={[-2.6, 3.2, -5.78]} material={glass}><boxGeometry args={[3.6, 2.4, 0.05]} /></mesh>
      <Box s={[3.8, 0.12, 0.2]} c="#8a6a46" p={[-2.6, 4.45, -5.7]} />
      <Box s={[3.8, 0.12, 0.2]} c="#8a6a46" p={[-2.6, 1.95, -5.7]} />
      {/* papan tulis sketsa jembatan */}
      <mesh position={[3.6, 3.1, -5.78]}><boxGeometry args={[3.4, 2.0, 0.05]} /><meshStandardMaterial color="#26382f" roughness={0.9} /></mesh>
      <mesh position={[3.6, 3.1, -5.74]}><planeGeometry args={[3.0, 1.6]} /><meshBasicMaterial color="#f2efe0" transparent opacity={0.0} /></mesh>
      <DraftingTable p={[-0.2, 0, -4.4]} r={[0, 0.15, 0]} s={1.7} />
      <WindTunnel p={[4.8, 0.55, -3.0]} r={[0, -0.35, 0]} s={0.9} fanAngle={sec * 16} />
      <Box s={[1.3, 0.8, 1.0]} c="#6a5a46" p={[4.8, 0.2, -3.0]} />
      <pointLight position={[0, 4.6, -1]} intensity={16} distance={16} color="#ffd9a0" />
      <pointLight position={[-2.6, 3.2, -4.6]} intensity={14} distance={10} color="#bfe0f2" />
      <pointLight position={[0.4, 1.9, -3.6]} intensity={7} distance={5} color="#ffcf8a" />
      <LightShaft from={[-2.6, 4.3, -5.6]} to={[0.4, 0.1, -1.6]} r0={0.5} r1={1.7} color="#cfe8f6" strength={0.28} />
    </group>
  );
};

/* ------------------------------------------------------------------ taman ayunan cerah */
const Park: React.FC<{ f: number; sec: number }> = ({ f }) => {
  const t = f / TACOMA_FPS;
  const sway = (i: number, a: number) => Math.sin(t * 2.1 + i * 1.3) * a + a * 0.9;
  const trees = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ x: -34 + (i % 12) * 6.2 + Math.sin(i * 3.1) * 1.6, z: -10 - Math.floor(i / 12) * 4.6 - Math.abs(Math.sin(i * 1.7)) * 2, s: 2.2 + ((i * 7) % 5) * 0.5 })), []);
  const flowers = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: -16 + ((i * 37) % 100) * 0.32, z: -9 + ((i * 53) % 100) * 0.1 - 0.2, c: ["#f0d040", "#e86a8a", "#f4f0e8", "#c070d8", "#f08a3c"][i % 5] })), []);
  const butterflies = [0, 1, 2, 3, 4];
  return (
    <group position={K}>
      <mesh position={[0, -0.6, -4]} receiveShadow><boxGeometry args={[110, 1.2, 50]} /><meshStandardMaterial color="#7ea866" roughness={0.95} /></mesh>
      {/* jalan setapak */}
      <mesh position={[0, -0.01, 3.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[60, 2.4]} /><meshStandardMaterial color="#d8c8a0" roughness={1} /></mesh>
      {/* bukit hijau berlapis + langit jauh */}
      {[[-40, -24, 12, "#6fa05a"], [-5, -30, 16, "#5f9250"], [34, -26, 13, "#7aaa62"], [60, -20, 9, "#6fa05a"], [-62, -18, 9, "#7aaa62"]].map(([x, z, h, c], i) => (
        <P key={`hl${i}`} g={G.sph(1, 16, 10)} c={c as string} position={[x as number, -1, z as number]} scale={[22, h as number, 14]} o={false} />
      ))}
      {trees.map((tr, i) => (
        <group key={i} position={[tr.x, 0, tr.z]} rotation={[0, 0, sway(i, 0.03)]}>
          <P g={G.cyl(0.25, 0.32, tr.s * 0.8, 8)} c="#6a4a2c" position={[0, tr.s * 0.4, 0]} o={1} />
          <P g={G.sph(tr.s * 0.75, 14, 10)} c={["#4f9a4a", "#5aa84e", "#6cb04a", "#3f8a44"][i % 4]} position={[0, tr.s * 1.25, 0]} o={1.2} />
          <P g={G.sph(tr.s * 0.5, 12, 8)} c={["#5aa84e", "#7cc058", "#4f9a4a"][i % 3]} position={[tr.s * 0.4, tr.s * 1.6, 0.3]} o={1.2} />
          {i % 5 === 0 && <P g={G.sph(0.18, 8, 6)} c="#e84a3c" position={[tr.s * 0.5, tr.s * 1.3, tr.s * 0.5]} o={1} />}
        </group>
      ))}
      {/* semak & bunga */}
      {[-14, -9.5, -6, 7, 10.5, 13.5, 16].map((x, i) => <P key={`s${i}`} g={G.sph(0.9 + (i % 3) * 0.25, 10, 8)} c={["#3f8a44", "#4f9a4a", "#5aa84e"][i % 3]} position={[x, 0.55, -3.6 + (i % 2) * -1.2]} scale={[1.3, 0.8, 1]} o={1} />)}
      {flowers.map((fl, i) => (
        <group key={`f${i}`} position={[fl.x, 0, fl.z]} rotation={[0, 0, sway(i, 0.18)]}>
          <P g={G.cyl(0.02, 0.02, 0.32, 4)} c="#3f8a44" position={[0, 0.16, 0]} o={false} />
          <P g={G.sph(0.11, 6, 5)} c={fl.c} position={[0, 0.34, 0]} o={false} />
        </group>
      ))}
      {/* pagar kayu rendah di belakang */}
      {Array.from({ length: 24 }, (_, i) => <Box key={`fn${i}`} s={[0.12, 0.9, 0.12]} c="#c8b48a" p={[-20 + i * 1.7, 0.45, -6.8]} />)}
      <Box s={[40, 0.1, 0.08]} c="#c8b48a" p={[0, 0.75, -6.8]} /><Box s={[40, 0.1, 0.08]} c="#c8b48a" p={[0, 0.4, -6.8]} />
      {/* bangku */}
      <Box s={[2.2, 0.12, 0.6]} c="#8a5a32" p={[-3.6, 0.55, 0.6]} />
      <Box s={[2.2, 0.7, 0.1]} c="#8a5a32" p={[-3.6, 0.95, 0.3]} />
      {[-4.5, -2.7].map((x) => <Box key={x} s={[0.1, 0.55, 0.5]} c="#4a4a48" p={[x, 0.27, 0.6]} />)}
      {/* tikar piknik + keranjang */}
      <Box s={[2.2, 0.04, 1.6]} c="#d8504a" p={[-9.5, 0.03, 1.8]} /><Box s={[1.0, 0.04, 0.8]} c="#f4f0e8" p={[-9.9, 0.06, 1.7]} />
      <Box s={[0.6, 0.38, 0.45]} c="#b08040" p={[-8.8, 0.22, 1.9]} />
      {/* kolam kecil + bebek */}
      <mesh position={[11, 0.02, 1.2]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.8, 28]} /><meshStandardMaterial color="#7fb8c8" roughness={0.15} metalness={0.2} /></mesh>
      <P g={G.sph(0.3, 8, 6)} c="#f4f0e8" position={[10.4 + Math.sin(t) * 0.5, 0.2, 1.4]} scale={[1.4, 0.8, 1]} o={false} />
      <P g={G.sph(0.18, 8, 6)} c="#f0d040" position={[10.8 + Math.sin(t) * 0.5, 0.38, 1.4]} o={false} />
      {/* balon warna-warni melayang */}
      {[[-12, 5.6, -5, "#e8503c"], [-11.2, 6.2, -5.2, "#f0d040"], [-12.8, 5.2, -4.8, "#4a8ae8"]].map(([x, y, z, c], i) => (
        <group key={`bl${i}`} position={[x as number + Math.sin(t * 0.8 + i) * 0.2, y as number + Math.sin(t * 1.1 + i * 2) * 0.15, z as number]}>
          <P g={G.sph(0.42, 10, 8)} c={c as string} position={[0, 0, 0]} scale={[1, 1.2, 1]} o={false} />
          <Box s={[0.01, 2.2, 0.01]} c="#555" p={[0, -1.3, 0]} />
        </group>
      ))}
      {/* kupu-kupu */}
      {butterflies.map((i) => (
        <group key={`bf${i}`} position={[-6 + i * 3.2 + Math.sin(t * 1.3 + i) * 1.4, 1.5 + Math.sin(t * 2 + i * 1.7) * 0.5, -1.5 + Math.cos(t * 0.9 + i) * 1.2]}>
          <P g={G.box(0.14, 0.01, 0.1)} c={["#f0a030", "#e86a8a", "#f4f0e8"][i % 3]} position={[0, 0, 0.1]} rotation={[Math.sin(t * 22 + i) * 0.8, 0, 0]} o={false} />
          <P g={G.box(0.14, 0.01, 0.1)} c={["#f0a030", "#e86a8a", "#f4f0e8"][i % 3]} position={[0, 0, -0.1]} rotation={[-Math.sin(t * 22 + i) * 0.8, 0, 0]} o={false} />
        </group>
      ))}
      {/* rumah di kejauhan */}
      {[[-30, -16], [26, -18], [44, -14]].map(([x, z], i) => (
        <group key={`hs${i}`} position={[x, 0, z]}>
          <P g={G.box(5, 3.2, 4)} c="#efe4cc" position={[0, 1.6, 0]} o={false} />
          <P g={G.cone(4.2, 2.4, 4)} c={["#c8503c", "#8a5a3c", "#b0503c"][i]} position={[0, 4.4, 0]} rotation={[0, Math.PI / 4, 0]} o={false} />
        </group>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ cutaway X-ray gelagar (hologram transparan di jembatan asli) */
const TrussWire: React.FC<{ len: number; h: number; z: number; color: string; opacity: number }> = ({ len, h, z, color, opacity }) => {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const x0 = -len / 2 + (len / n) * i, x1 = x0 + len / n;
      const up = i % 2 === 0;
      pts.push(x0, up ? -h / 2 : h / 2, z, x1, up ? h / 2 : -h / 2, z);
      pts.push(x0, -h / 2, z, x1, -h / 2, z, x0, h / 2, z, x1, h / 2, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [len, h, z]);
  return (
    <lineSegments geometry={geo} renderOrder={15}>
      <lineBasicMaterial color={new THREE.Color(color).multiplyScalar(1.6)} transparent opacity={opacity} toneMapped={false} depthTest={false} />
    </lineSegments>
  );
};

const XRayZone: React.FC<{ p: number; s: BridgeState }> = ({ p, s }) => {
  const x = -10;
  const d = deckPoint(x, -BR.halfW, 0, s);
  const pl = clamp01(p * 1.6), tr = clamp01(p * 1.6 - 0.6);
  return (
    <group position={[x, d[1], d[2]]}>
      {/* gelagar pelat 8 ft yang dipakai: hologram cyan transparan di sisi dek */}
      <XRayBox position={[0, -0.9, 0.1]} size={[8, 2.1, 0.55]} opacity={pl} fillColor="#4aa8d8" wireColor="#18e0ff" fillRatio={1} />
      {/* rangka 25 ft yang ditolak: wireframe oranye menjulang di atasnya */}
      <group position={[0, 2.35, 0.1]}>
        <XRayBox size={[8, 6.5, 0.55]} opacity={tr * 0.55} fillColor="#ffb04a" wireColor="#ff9a2e" fillRatio={0.05} />
        <TrussWire len={8} h={6.5} z={0} color="#ffb04a" opacity={tr * 0.95} />
      </group>
      <Tex w={2.2} h={0.95} k="lbl8" px={512} draw={label("8 FT", "#0a5a78", "#e8fbff", "bold 120px Georgia", "#18e0ff")} p={[0, -0.9, -0.45]} r={[0, Math.PI, 0]} o={false} />
      <Tex w={2.2} h={0.95} k="lbl25" px={512} draw={label("25 FT", "#7a4410", "#fff2dc", "bold 120px Georgia", "#ffb04a")} p={[0, 5.0, -0.45]} r={[0, Math.PI, 0]} o={false} />
    </group>
  );
};

/* ------------------------------------------------------------------ tokoh di dek (mengikuti gerak dek) */
const OnDeck: React.FC<{ s: BridgeState; x: number; z: number; pose: RetroParams; flip?: boolean; pos?: Vec3; h?: number; dy?: number }> = ({ s, x, z, pose, flip = false, pos = [0, 0, 0], h = CH, dy = 0 }) => {
  const p = deckPoint(x, z, 0.14, s);
  return <RetroCard p={pose} position={[p[0] + pos[0], p[1] + pos[1] + dy, p[2] + pos[2]]} height={h} card={{ ...CARD_PBR, flip }} />;
};

const CarOnDeck: React.FC<{ s: BridgeState; x: number; z: number; sc?: number; color?: string; yaw?: number; pos?: Vec3 }> = ({ s, x, z, sc = 2.2, color, yaw = Math.PI / 2, pos = [0, 0, 0] }) => {
  const d = deckAt(x, s);
  const p = deckPoint(x, z, 0.14, s);
  return (
    <group position={[p[0] + pos[0], p[1] + pos[1], p[2] + pos[2]]} rotation={[d.rx, 0, d.rz]}>
      <group rotation={[0, yaw, 0]}><Sedan1940 s={sc} color={color} /></group>
    </group>
  );
};

/** potongan beton jatuh saat kacau */
const ConcreteChunks: React.FC<{ s: BridgeState; t0: number; sec: number }> = ({ s, t0, sec }) => {
  const tt = sec - t0;
  if (tt < 0) return null;
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const x = 8 + i * 6.5, dl = i * 0.22, k = Math.max(0, tt - dl);
        if (k <= 0) return null;
        const p = deckPoint(x, (i % 2 ? 1 : -1) * 3.2, 0, s);
        return <Box key={i} s={[0.9, 0.5, 0.7]} c="#b8b4a8" o={1} p={[p[0] + k * 0.6, p[1] - 4.9 * k * k, p[2] + (i % 2 ? 0.8 : -0.8) * k]} r={[k * 2.3, k * 1.7, k]} />;
      })}
    </>
  );
};


/** daun & percikan tertiup angin (barat daya → timur), jumlah naik mengikuti kekuatan angin */
const WindParticles: React.FC<{ center: Vec3; t: number; amt: number; leaves?: boolean }> = ({ center, t, amt, leaves = true }) => {
  if (amt <= 0.05) return null;
  const n = Math.round(16 + 60 * Math.min(1, amt));
  const cols = ["#c8963c", "#a8782c", "#7a9a3c", "#d0602c", "#8a6a2c"];
  return (
    <group position={center}>
      {Array.from({ length: n }, (_, i) => {
        const h = (a: number) => { const v = Math.sin((i + 1) * a) * 43758.5453; return v - Math.floor(v); };
        const sp = 0.25 + h(2.3) * 0.35 + amt * 0.25;
        const k = (t * sp + h(7.7)) % 1;
        const x = (k - 0.5) * 34;
        const y = (h(3.1) - 0.45) * 9 + Math.sin(t * 2.2 + i) * 0.5 * amt;
        const z = (h(5.3) - 0.5) * 16 + k * 3;
        const spray = !leaves || i % 3 === 0;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[t * (2 + h(1.1) * 5), t * (1 + h(4.4) * 4), t * 3 * h(8.8)]}>
            {spray ? <sphereGeometry args={[0.09 + h(9.9) * 0.07, 6, 5]} /> : <boxGeometry args={[0.4, 0.02, 0.26]} />}
            <meshBasicMaterial color={spray ? "#eaf4f4" : cols[i % cols.length]} transparent opacity={0.85 * Math.sin(k * Math.PI)} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** kawanan camar yang terbang menjauh sebelum jembatan memuntir */
const Gulls: React.FC<{ t: number; k: number; base: Vec3 }> = ({ t, k, base }) => {
  if (k <= 0 || k >= 1) return null;
  return (
    <group>
      {Array.from({ length: 7 }, (_, i) => {
        const fl = Math.sin(t * 9 + i * 1.7) * 0.7;
        const x = base[0] + 12 - k * 70 - i * 2.8;
        const y = base[1] + 2 + i * 0.9 + k * 12 + Math.sin(t * 1.6 + i) * 0.5;
        const z = base[2] + 5 - i * 1.4 - k * 6;
        return (
          <group key={i} position={[x, y, z]} rotation={[0, Math.PI, 0]}>
            <mesh position={[0, 0, 0.55]} rotation={[fl, 0, 0]}><boxGeometry args={[0.35, 0.04, 1.1]} /><meshBasicMaterial color="#f4f4f0" toneMapped={false} /></mesh>
            <mesh position={[0, 0, -0.55]} rotation={[-fl, 0, 0]}><boxGeometry args={[0.35, 0.04, 1.1]} /><meshBasicMaterial color="#f4f4f0" toneMapped={false} /></mesh>
            <mesh><boxGeometry args={[0.7, 0.14, 0.14]} /><meshBasicMaterial color="#e8e8e2" toneMapped={false} /></mesh>
          </group>
        );
      })}
    </group>
  );
};


/** debu & serpihan halus yang rontok dari dek saat bergetar */
const DeckDust: React.FC<{ s: BridgeState; center: number; t: number; amt: number }> = ({ s, center, t, amt }) => {
  const tex = useMemo(() => getSoftPuffTex(), []);
  if (amt <= 0.02) return null;
  return (
    <>
      {Array.from({ length: 16 }, (_, i) => {
        const k = (t * (0.3 + (i % 5) * 0.06) + i * 0.173) % 1;
        const x = center - 22 + ((i * 37) % 44);
        const p = deckPoint(x, (i % 2 ? 1 : -1) * (2 + (i % 3)), 0.1, s);
        return (
          <sprite key={i} position={[p[0] + k * 2.2, p[1] - k * 3.2, p[2] + (i % 2 ? 1 : -1) * k * 1.4]} scale={[0.7 + k * 1.6, 0.7 + k * 1.6, 1]} renderOrder={14}>
            <spriteMaterial map={tex} color="#c8c0b0" transparent opacity={0.5 * amt * Math.sin(k * Math.PI)} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** kilau matahari di air + bayangan awan yang bergerak (hanya saat cerah) */
const SunGlints: React.FC<{ center: Vec3; t: number; amt: number }> = ({ center, t, amt }) => {
  const tex = useMemo(() => getSoftPuffTex(), []);
  if (amt <= 0.05) return null;
  return (
    <group>
      {Array.from({ length: 60 }, (_, i) => {
        const h = (a: number) => { const v = Math.sin((i + 1) * a) * 43758.5453; return v - Math.floor(v); };
        const tw = Math.max(0, Math.sin(t * (3 + h(3.3) * 5) + h(7.1) * 6.28));
        return (
          <mesh key={i} position={[center[0] + (h(1.7) - 0.5) * 90, BR.water + 0.5, center[2] + (h(2.9) - 0.5) * 90]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.7 + h(5.5) * 0.9, 0.12]} />
            <meshBasicMaterial color="#fffbe8" transparent opacity={0.85 * tw * amt} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
      {[0, 1, 2].map((i) => (
        <mesh key={`cs${i}`} position={[((t * 3.2 + i * 90) % 280) - 140, BR.water + 0.35, -50 + i * 55]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
          <planeGeometry args={[80, 42]} />
          <meshBasicMaterial map={tex} color="#16222a" transparent opacity={0.22 * amt} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/** kilat samar: kilatan putih singkat di adegan badai */
const lightning = (f: number) => {
  const marks = [at("s06_kacau", 0.18), at("s06_kacau", 0.62), at("s09_runtuh", 0.08), at("s09_runtuh", 0.34)];
  let v = 0;
  for (const m of marks) { const d = f - m; if (d >= 0 && d < 16) v = Math.max(v, (d < 3 ? 1 : d < 6 ? 0.25 : d < 9 ? 0.7 : 0) * (1 - d / 16)); }
  return v;
};

/** garis angin horizontal untuk macro / adegan badai */
const WindLines: React.FC<{ center: Vec3; t: number; amt: number; span?: Vec3 }> = ({ center, t, amt, span = [14, 6, 10] }) => {
  if (amt <= 0.01) return null;
  return (
    <group position={center}>
      {Array.from({ length: 46 }, (_, i) => {
        const h = (n: number) => { const v = Math.sin((i + 1) * n) * 43758.5453; return v - Math.floor(v); };
        const k = (t * (0.9 + h(3.3) * 0.7) + h(7.1)) % 1;
        return (
          <mesh key={i} position={[(k - 0.5) * span[0] * 1.6, (h(11.7) - 0.5) * span[1], (h(5.9) - 0.5) * span[2]]}>
            <boxGeometry args={[2.6 + h(1.9) * 2.4, 0.05, 0.05]} />
            <meshBasicMaterial color="#f4fbff" transparent opacity={0.85 * amt * Math.sin(k * Math.PI)} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ adegan 3D utama */
const SceneTacoma3D: React.FC<{ f: number }> = ({ f }) => {
  const sec = toSec(f, TACOMA_FPS);
  const f30 = t30(f, TACOMA_FPS);
  const s = bridgeState(f);
  const m = MOOD(f);
  const inOffice = f >= SC.s02_proyek.from && f < at("s02_proyek", 0.46) || (f >= SC.s03_rival.from && f < SC.s04_naikturun.from);
  const inXray = f >= at("s02_proyek", 0.46) && f < SC.s03_rival.from;
  const inPark = f >= SC.s07_ayunan.from && f < SC.s08_makro.from;
  const inNew = f >= SC.s10_topi.from;
  const hatGone = f >= at("s01_hook", 0.50); // topi Bowo tertiup angin

  /* ---- kamera ---- */
  const camKeys: CamKey[] = [
    // s01 hook: sumbu dek → crane ke Bowo yang berpegangan pagar; topi terbang
    [SC.s01_hook.from,           -19, 2.8, 7.0,  -8, 1.7, 2.7, 44],
    [at("s01_hook", 0.30),       -16, 2.5, 6.2,  -8, 1.7, 2.7, 43],
    [at("s01_hook", 0.62),       -12.5, 2.2, 3.6, -7.6, 1.9, 2.75, 42],
    [SC.s01_hook.to,             -11.5, 2.0, 3.0, -7.6, 2.0, 2.75, 40],
    // s02 kantor: wide → X-ray gelagar
    [SC.s02_proyek.from,         O[0] + 0.5, 1.8, 3.0,  O[0] + 0.0, 1.25, -1.4, 44],
    [at("s02_proyek", 0.44),     O[0] + 0.2, 1.65, 2.2,  O[0] + 0.0, 1.3, -1.4, 40],
    [at("s02_proyek", 0.47),     -15, 2.2, -25, -10, 1.3, -3.4, 46],
    [SC.s02_proyek.to,           -13, 2.6, -23, -10, 1.3, -3.4, 44],
    // s03 rival: dua orang bergantian (OTS)
    [SC.s03_rival.from,          O[0] + 1.7, 1.6, 1.0,  O[0] - 0.7, 1.3, -1.4, 38],
    [at("s03_rival", 0.52),      O[0] + 1.6, 1.6, 1.0,  O[0] - 0.7, 1.3, -1.4, 38],
    [at("s03_rival", 0.56),      O[0] - 1.7, 1.6, 1.0,  O[0] + 0.7, 1.3, -1.4, 38],
    [SC.s03_rival.to,            O[0] - 1.6, 1.6, 0.9,  O[0] + 0.7, 1.3, -1.4, 37],
    // s04 naik-turun: pengemudi mual → wartawan memotret
    [SC.s04_naikturun.from,      -27.0, 3.4, -1.2, -20.2, 1.0, 0.4, 46],
    [at("s04_naikturun", 0.45),  -26.0, 3.2, -1.0, -20.2, 1.1, 0.4, 44],
    [at("s04_naikturun", 0.52),  -17.0, 3.0, 0.6, -12.0, 1.3, 2.7, 44],
    [SC.s04_naikturun.to,        -16.0, 2.9, 0.8, -11.8, 1.3, 2.7, 42],
    // s05 puntir: low-angle menara + bendera → dolly sumbu dek (Dewi berlari ke kamera)
    [SC.s05_puntir.from,         -62, 1.4, 12,   -75, 20, 0, 55],
    [at("s05_puntir", 0.34),     -58, 1.6, 10,   -75, 24, 0, 52],
    [at("s05_puntir", 0.38),     -54, 2.0, 1.4,  -47, 1.3, 0.2, 50],
    [SC.s05_puntir.to,           -92, 2.0, 1.6,  -85, 1.3, 0.2, 48],
    // s06 kacau: Dewi menutup mulut, tilt 45°, makro penggantung putus
    [SC.s06_kacau.from,          29.5, 2.8, 0.9,  38, 1.7, 2.4, 52],
    [at("s06_kacau", 0.42),      30.5, 2.8, 1.0,  38, 1.7, 2.4, 50],
    [at("s06_kacau", 0.48),      34, 3.0, 9.0,   46, 7.0, 4.1, 50],
    [SC.s06_kacau.to,            35, 3.0, 8.6,   46, 7.0, 4.1, 48],
    // s07 ayunan: depan rendah
    [SC.s07_ayunan.from,         K[0] + 2.4, 1.2, 3.9, K[0] + 0.2, 1.15, 0, 42],
    [at("s07_ayunan", 0.55),     K[0] + 2.1, 1.1, 3.5, K[0] + 0.2, 1.15, 0, 40],
    [SC.s07_ayunan.to,           K[0] + 2.2, 1.4, 4.2, K[0] + 0.2, 1.6, 0, 43],
    // s08 makro: gelagar tipis memuntir + garis angin
    [SC.s08_makro.from,          26, 2.5, 13,   38, 3.5, 3.0, 46],
    [at("s08_makro", 0.55),      28, 2.2, 12,   38, 3.5, 3.0, 44],
    [SC.s08_makro.to,            29, 2.0, 11.5, 38, 3.5, 3.0, 44],
    // s09 runtuh: wide menyudut → pull-back → tiang kosong
    [SC.s09_runtuh.from,         -2, 16, 72,    28, -2, 0, 55],
    [at("s09_runtuh", 0.20),     -6, 18, 76,    30, -6, 0, 55],
    [at("s09_runtuh", 0.55),     -26, 30, 100,  30, -10, 0, 52],
    [SC.s09_runtuh.to,           -28, 31, 102,  30, -10, 0, 52],
    // s10 topi: jembatan 1950 (kaku) → push-in wajah Bowo
    [SC.s10_topi.from,           N[0] - 1.4, 1.9, N[2] + 6.2, N[0], 1.6, N[2], 40],
    [at("s10_topi", 0.55),       N[0] - 0.9, 1.8, N[2] + 4.6, N[0], 1.6, N[2], 38],
    [SC.s10_topi.to,             N[0] - 0.4, 1.75, N[2] + 3.4, N[0], 1.7, N[2], 36],
  ];
  /* potongan keras: awal adegan + cut di dalam adegan; tiap shot dihaluskan sendiri (tanpa whip palsu) */
  const cuts = [SC.s02_proyek.from, at("s02_proyek", 0.46), SC.s03_rival.from, at("s03_rival", 0.54), SC.s04_naikturun.from, at("s04_naikturun", 0.49), SC.s05_puntir.from, at("s05_puntir", 0.36), SC.s06_kacau.from, at("s06_kacau", 0.45), SC.s07_ayunan.from, SC.s08_makro.from, SC.s09_runtuh.from, SC.s10_topi.from];
  let cam = evaluateCamShots(camKeys, f, TACOMA_FRAMES, cuts, 18);
  cam = addSteadicamBreathing(cam, f30, 0.024, 0.018, 0.085, 0.115, 0.32);
  /* getaran 60 fps: frekuensi dikalibrasi ulang (dulu ±12 Hz → terlihat patah) */
  cam = addTremor(cam, f, SC.s05_puntir.from, SC.s06_kacau.to, { amp: 0.03, freqX: 0.55, freqY: 0.7 });
  cam = addTremor(cam, f, SC.s09_runtuh.from, at("s09_runtuh", 0.5), { amp: 0.05, freqX: 0.65, freqY: 0.85 });

  if (f < SC.s02_proyek.from || (f >= at("s02_proyek", 0.46) && f < SC.s03_rival.from) || (f >= SC.s04_naikturun.from && f < SC.s07_ayunan.from) || (f >= SC.s08_makro.from && f < SC.s09_runtuh.from)) {
    const dy = (x: number) => deckAt(Math.max(-100, Math.min(100, x)), s).y;
    cam = { ...cam, pos: [cam.pos[0], cam.pos[1] + dy(cam.pos[0]), cam.pos[2]], look: [cam.look[0], cam.look[1] + dy(cam.look[0]), cam.look[2]] };
  }
  if (f >= SC.s07_ayunan.from && f < SC.s08_makro.from) {
    const sx = -Math.sin(Math.sin(sec * 3.1) * (0.18 + 0.78 * prog(f, "s07_ayunan"))) * 1.7;
    cam = { ...cam, pos: [cam.pos[0] + sx * 0.6, cam.pos[1], cam.pos[2]], look: [cam.look[0] + sx * 0.6, cam.look[1], cam.look[2]] };
  }
  const gA = at("s04_naikturun", 0.6), gB = SC.s05_puntir.from + (SC.s05_puntir.to - SC.s05_puntir.from) * 0.7;
  const swayAmp = (f >= SC.s05_puntir.from && f < SC.s07_ayunan.from) || (f >= SC.s08_makro.from && f < SC.s10_topi.from) ? 0.07 * Math.min(1.3, m.wind) : 0;
  if (swayAmp > 0) {
    const sw = swayAmp * (Math.sin(sec * 2.3) + 0.5 * Math.sin(sec * 3.9 + 1));
    cam = { ...cam, pos: [cam.pos[0] + sw, cam.pos[1] + sw * 0.4, cam.pos[2]], look: [cam.look[0] + sw, cam.look[1] + sw * 0.4, cam.look[2]] };
  }
  const skyPal = "siang" as const;
  const sunPos: Vec3 = [cam.look[0] + 30, cam.look[1] + 20, cam.look[2] + 16];

  /* ---- tokoh ---- */
  const wartawanFlash = f >= at("s04_naikturun", 0.7) && f < at("s04_naikturun", 0.7) + 5;
  const tBridgeCrash = at("s09_runtuh", 0.12);
  const splashT = f >= tBridgeCrash + 70 ? (f - tBridgeCrash - 70) / TACOMA_FPS : 0;
  const chunkT0 = toSec(at("s06_kacau", 0.5), TACOMA_FPS);

  const bowoPose = (id: string, f0 = 0, who: RetroParams = hatGone ? { ...BOWO, hat: "none" } : BOWO) => act(who, id, f, f0, 3);
  const dewiX = -24 - prog(f, "s05_puntir") * 62;

  return (
    <>
      <Rig cam={cam} />
      <group position={cam.pos} rotation={[0, sec * (0.004 + 0.016 * m.wind), 0]}><RetroSky at={[0, 0, 0]} pal={skyPal} sunU={0.18} /></group>
      <fog attach="fog" args={[m.fog, m.fogN, m.fogF]} />
      {/* fill lembut (dikurangi agar kontras cahaya terasa) */}
      <hemisphereLight args={[inPark ? "#dcefff" : m.dark > 0.5 ? "#9fb4c4" : "#d6e2ea", inPark ? "#7f9a68" : "#5d6f6a", inPark ? 1.15 : 0.85 - m.dark * 0.25]} />
      {/* KEY: matahari rendah & hangat → bayangan panjang; badai = dingin & redup */}
      <directionalLight position={sunPos} color={m.dark > 0.5 ? "#c4d3e0" : inPark ? "#fff0cc" : m.dark > 0.2 ? "#ffe8c8" : "#ffd9a8"} intensity={m.sunInt * 1.25} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={4}
        shadow-camera-near={2} shadow-camera-far={180} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={30} shadow-camera-bottom={-20} shadow-bias={-0.0004} />
      {/* RIM: cahaya tepi dingin dari belakang-atas → siluet jembatan & tokoh terpisah dari latar */}
      <directionalLight position={[cam.look[0] - 24, cam.look[1] + 16, cam.look[2] - 26]} color={m.dark > 0.5 ? "#7fa6d6" : "#a8d0ff"} intensity={0.55 + 0.7 * m.dark + (inPark ? 0.2 : 0)} />
      {/* BOUNCE hangat dari bawah (pantulan air/rumput) */}
      <directionalLight position={[cam.look[0] + 6, cam.look[1] - 10, cam.look[2] + 8]} color={inPark ? "#b5d98a" : "#8fb4b0"} intensity={0.28} />

      {/* ===== ZONA B: jembatan Tacoma Narrows ===== */}
      {!inNew && (
        <>
          <Strait t={sec} wind={m.wind} splashT={splashT} splashAt={[32, BR.water, 0]} deep={m.dark > 0.4 ? "#2b3f42" : "#3b5658"} shallow={m.dark > 0.4 ? "#617a78" : "#7d9d98"} />
          <Shores dark={m.dark} t={sec} wind={m.wind} />
          <TacomaBridge s={s} lampBroken={f >= SC.s09_runtuh.from ? clamp01(s.breakT / 2) : 0} />
          <TollBooth p={[-98, -0.2, -5.6]} r={[0, 0, 0]} s={2.2} barrierOpen={f > SC.s05_puntir.from + 160 ? 0 : 1} />
          <BridgeSign p={[-101, 0, 6.8]} r={[0, 0.4, 0]} s={2.0} />
          {f > SC.s05_puntir.from + 120 && <ClosedBarrier p={[-96, 0, 0]} r={[0, Math.PI / 2, 0]} s={2.6} />}
          <TowerFlag pos={[-BR.towerX, BR.towerTop + 3, 0]} t={sec} wind={m.wind} />
          <TowerFlag pos={[BR.towerX, BR.towerTop + 3, 0]} t={sec + 1.3} wind={m.wind} />
          <SplashColumn at={[32, BR.water, 0]} t={splashT} size={1.5} />
          {f >= SC.s09_runtuh.from && s.breakT > 0.2 && <SplashColumn at={[48, BR.water, 6]} t={Math.max(0, s.breakT - 1.6)} size={1.1} />}
          {m.rain > 0 && <RainStreaks center={[cam.pos[0], cam.pos[1] + 2, cam.pos[2] - 6]} spread={[30, 18, 28]} count={220} time={sec} intensity={m.rain} />}
          <WindLines center={add(cam.look, [0, 0, 0])} t={sec} amt={f >= SC.s05_puntir.from && f < SC.s07_ayunan.from ? 1 : f >= SC.s08_makro.from && f < SC.s10_topi.from ? 1 : 0.0} />
          <ConcreteChunks s={s} t0={chunkT0} sec={sec} />
          {!inOffice && !inXray && f < SC.s10_topi.from && !(f >= SC.s07_ayunan.from && f < SC.s08_makro.from) && <WindParticles center={add(cam.look, [0, 1, 0])} t={sec} amt={m.wind} />}
          <DeckDust s={s} center={cam.look[0]} t={sec} amt={f >= SC.s05_puntir.from && f < SC.s07_ayunan.from ? 1 : f >= SC.s08_makro.from && f < SC.s10_topi.from ? 1 : 0} />
          {!inOffice && !inXray && m.dark < 0.4 && f < SC.s10_topi.from && <SunGlints center={[cam.look[0], 0, cam.look[2]]} t={sec} amt={1 - m.dark * 1.5} />}
          <Gulls base={cam.look} t={sec} k={(f - gA) / (gB - gA)} />

          {/* -- s01: Bowo berpegangan pagar, topi tertiup angin, sedan naik-turun -- */}
          {f < SC.s02_proyek.from && (
            <>
              <OnDeck s={s} x={-8} z={2.75} pose={bowoPose("grab")} />
              {!hatGone && (() => { const p = deckPoint(-8, 2.75, 0.14, s); return <BowoCap p={[p[0] + 0.05, p[1] + 1.72, p[2]]} s={1.25} r={[0, 0.3, 0]} />; })()}
              {hatGone && (() => { const k = (f - at("s01_hook", 0.50)) / TACOMA_FPS; const p = deckPoint(-8, 2.75, 0.14, s); return <BowoCap p={[p[0] - 1.4 * k, p[1] + 1.8 + 1.6 * k - 0.3 * k * k, p[2] + 1.0 * k]} s={1.25} r={[k * 4, k * 3, k * 5]} />; })()}
              <CarOnDeck s={s} x={14} z={-1.25} />
              <CarOnDeck s={s} x={30} z={1.25} color="#7a2a2e" yaw={-Math.PI / 2} />
            </>
          )}

          {/* -- s04: pengemudi mual, wartawan memotret, Bowo berpegangan -- */}
          {f >= SC.s04_naikturun.from && f < SC.s05_puntir.from && (
            <>
              <CarOnDeck s={s} x={-24} z={-1.2} />
              <OnDeck s={s} x={-20.2} z={-0.2} pose={act(PENGEMUDI, "nausea", f, SC.s04_naikturun.from, 5)} />
              <OnDeck s={s} x={-12} z={2.7} pose={act(WARTAWAN, "shoot", f, at("s04_naikturun", 0.55), 7)} />
              {(() => { const p = deckPoint(-12, 2.7, 0.14, s); return (
                <RetroInHand p={act(WARTAWAN, "shoot", f, at("s04_naikturun", 0.55), 7)} position={p} height={CH} cam={cam.pos} hand="R" off={[0, 0, 0]}>
                  <PressCamera s={1.8} flash={wartawanFlash} />
                </RetroInHand>); })()}
              <OnDeck s={s} x={-6.5} z={2.9} pose={bowoPose("grab")} />
              {!hatGone ? null : null}
            </>
          )}

          {/* -- s05: Dewi berlari ke kamera, Darmo tertegun, petugas tol menutup palang -- */}
          {f >= SC.s05_puntir.from && f < SC.s06_kacau.from && (
            <>
              <OnDeck s={s} x={dewiX} z={0.2} pose={act(DEWI, "runfront", f, SC.s05_puntir.from, 9)} />
              <OnDeck s={s} x={-50} z={-1.6} pose={act(DARMO, "grab", f, SC.s05_puntir.from, 2)} />
              <group position={[-94.5, 0, -5.6]}>
                <RetroCard p={act(PETUGAS_TOL, "push", f, SC.s05_puntir.from + 60, 4)} position={[0, 0, 0]} height={CH} card={CARD_PBR} />
              </group>
              <CarOnDeck s={s} x={-44} z={1.5} color="#7a2a2e" yaw={-Math.PI / 2} />
            </>
          )}

          {/* -- s06: kacau; pengemudi merangkak, Dewi menutup mulut, wartawan jatuh -- */}
          {f >= SC.s06_kacau.from && f < SC.s07_ayunan.from && (
            <>
              <OnDeck s={s} x={30 - prog(f, "s06_kacau") * 8} z={-0.8} pose={act(PENGEMUDI, "crawl", f, SC.s06_kacau.from, 5)} h={CH * 0.9} />
              <OnDeck s={s} x={38} z={2.6} pose={act(DEWI, "startle", f, SC.s06_kacau.from, 9)} />
              <OnDeck s={s} x={44} z={-2.4} pose={act(WARTAWAN, "crawl", f, SC.s06_kacau.from + 20, 7)} h={CH * 0.9} />
            </>
          )}

          {/* -- s08: macro (tanpa tokoh) -- */}
          {/* -- s09: runtuh; Darmo & Bowo di tepi menyaksikan -- */}
          {f >= SC.s09_runtuh.from && (
            <>
              <group position={[-100, 0.1, 3.5]}>
                <RetroCard p={act(DARMO, "startle", f, SC.s09_runtuh.from, 2)} position={[0, 0, 0]} height={CH} card={CARD_PBR} />
              </group>
            </>
          )}
        </>
      )}

      {/* ===== ZONA O: kantor + lab ===== */}
      {inOffice && (
        <>
          <Office f={f} sec={sec} />
          {f < SC.s03_rival.from && (
            <>
              <RetroCard p={act(DARMO, "point", f, SC.s02_proyek.from + 40, 2)} position={add(O, [-0.7, 0, -1.4])} height={CH} card={CARD_PBR} />
              <RetroCard p={act(DEWI, "walkcome", f, SC.s02_proyek.from + 10, 9)} position={add(O, [0.75, 0, -1.4])} height={CH * 0.97} card={CARD_PBR} />
            </>
          )}
          {f >= SC.s03_rival.from && (
            <>
              <RetroCard p={{ ...act(DARMO, "pat", f, SC.s03_rival.from + 10, 2), view: "sideR", expr: "licik" }} position={add(O, [-0.7, 0, -1.4])} height={CH} card={CARD_PBR} />
              <RetroCard p={{ ...act(DEWI, "startle", f, at("s03_rival", 0.5), 9), expr: "marah" }} position={add(O, [0.7, 0, -1.4])} height={CH * 0.97} card={{ ...CARD_PBR, flip: false }} />
            </>
          )}
        </>
      )}

      {/* ===== ZONA X: cutaway X-ray ===== */}
      {inXray && <XRayZone p={clamp01((f - at("s02_proyek", 0.46)) / 60)} s={s} />}

      {/* ===== ZONA K: taman ayunan ===== */}
      {inPark && (() => {
        const pk = prog(f, "s07_ayunan");
        const phi = Math.sin(sec * 3.1) * (0.18 + 0.78 * pk);
        const seat: Vec3 = [-Math.sin(phi) * 1.7, 2.28 - Math.cos(phi) * 1.7, 0];
        return (
          <>
            <Park f={f} sec={sec} />
            <LightShaft from={add(K, [-8, 16, -6])} to={add(K, [-2.5, 0, 2.5])} r0={0.8} r1={4.2} color="#fff1cc" strength={0.2} />
            <WindParticles center={add(cam.look, [0, 1, 0])} t={sec} amt={0.45} />
            <group position={add(K, [0, 0, 0])} rotation={[0, Math.PI / 2, 0]}><SwingSet s={1} angle={phi} p={[0, 0, 0]} /></group>
            <RetroCard p={{ ...act(ANAK_AYUNAN, "swing", f, SC.s07_ayunan.from, 6), view: "sideR" }} position={add(K, [seat[0] - 0.05, seat[1] - 0.86, 0.1])} height={CH * 0.95} card={CARD_PBR} />
            <RetroCard p={act(DEWI, "point", f, SC.s07_ayunan.from + 20, 9)} position={add(K, [-3.4, 0.0, 0.9])} height={CH * 0.97} card={CARD_PBR} />
          </>
        );
      })()}

      {/* ===== ZONA N: jembatan 1950 (rangka kaku) + Bowo menangkap topi ===== */}
      {inNew && (() => {
        const k = f - SC.s10_topi.from;
        const catchF = 44;
        const kk = clamp01(k / catchF);
        const handY = 1.3;
        return (
          <>
            <Strait t={sec * 0.5} deep="#4d7476" shallow="#9cc6c2" />
            <group position={N}>
              <TacomaBridge s={CALM} />
              <Shores dark={0} t={sec} wind={0.3} />
            </group>
            <RetroCard p={act(BOWO.hat ? { ...BOWO, hat: "none" } : BOWO, "catchhat", f, SC.s10_topi.from, 3)} position={[N[0], 0.14, N[2]]} height={CH} card={CARD_PBR} />
            {k < catchF + 30 ? <BowoCap p={[N[0] + 0.3 * (1 - kk), handY + (1 - kk) * 6 + clamp01((k - catchF) / 30) * 0.32, N[2] + 0.2]} s={0.9} r={[k * 0.4, k * 0.25, k * 0.3]} /> : <BowoCap p={[N[0] + 0.02, 1.62, N[2] + 0.04]} s={0.9} r={[-0.1, 0, 0]} />}
          </>
        );
      })()}

      {/* ===== PASCA-PROSES ===== */}
      <CinePost
        look={{
          exposure: inPark ? 1.0 : m.dark > 0.5 ? 0.98 : 1.05,
          env: 0.34,
          ao: 1.3,
          aoRadius: 1.2,
          bloom: 0.5,
          ink: { strength: 0.95, contrast: 1.06, saturation: 1.25 },
          dof: (() => {
            if (f >= SC.s08_makro.from && f < SC.s09_runtuh.from) return { focus: cam.look, range: 2.8, blur: 4.6 };
            if (f >= SC.s09_runtuh.from && f < SC.s10_topi.from) return { focus: cam.look, range: 22, blur: 2.2 };
            if (f < SC.s02_proyek.from) return { focus: cam.look, range: 9, blur: 3.0 };
            return { focus: cam.look, range: 4.6, blur: 4.0 };
          })(),
        }}
      />
    </>
  );
};

/* ------------------------------------------------------------------ HUD pil 2D */
const Pill: React.FC<{ text: string; sub?: string; top: number; bg: string; fg?: string; k: number }> = ({ text, sub, top, bg, fg = "#fff", k }) => (
  <div style={{ position: "absolute", top, left: "50%", transform: `translateX(-50%) scale(${0.85 + 0.15 * k})`, opacity: k, background: bg, color: fg, fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 36, padding: "10px 28px", borderRadius: 999, border: "3px solid rgba(255,255,255,0.85)", boxShadow: "0 8px 24px rgba(0,0,0,0.45)", letterSpacing: 0.8, textAlign: "center", whiteSpace: "nowrap" }}>
    {text}
    {sub && <div style={{ fontSize: 20, fontWeight: 700, opacity: 0.9 }}>{sub}</div>}
  </div>
);

const HudTacoma: React.FC<{ f: number }> = ({ f }) => {
  const stage = (a: string, text: string, bg: string, sub?: string) => {
    const ss = SC[a];
    if (f < ss.from || f >= ss.to) return null;
    const k = e01(Math.min((f - ss.from) / 12, (ss.to - f) / 10, 1));
    return <Pill text={text} sub={sub} top={320} bg={bg} k={k} />;
  };
  const tilt = Math.round(Math.abs(deckAt(37, bridgeState(f)).rx) * 57.3);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {stage("s04_naikturun", "TAHAP 1: NAIK-TURUN", "rgba(59,130,196,0.92)", "gelombang ±28 kaki")}
      {stage("s05_puntir", "TAHAP 2: MEMUNTIR", "rgba(217,119,6,0.94)", "pukul 10.03")}
      {stage("s06_kacau", "TAHAP 3: TAK TERKENDALI", "rgba(200,40,40,0.94)", `miring ${tilt}°`)}
      {f >= at("s02_proyek", 0.47) && stage("s02_proyek", "HEMAT BAJA", "rgba(14,165,200,0.92)", "gelagar 8 ft vs rangka 25 ft")}
      {stage("s07_ayunan", "PUSH SENDIRI", "rgba(34,150,90,0.92)")}
      {stage("s08_makro", "GERAK SENDIRI MEMPERKUAT ANGIN", "rgba(124,58,237,0.92)")}
    </AbsoluteFill>
  );
};

export const KompleksTacoma: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0b1120" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 46, near: 0.15, far: 1200, position: [-62, 5.5, 13] }}>
        <SceneTacoma3D f={f} />
      </ThreeCanvas>
      <HudTacoma f={f} />
      {lightning(f) > 0 && <AbsoluteFill style={{ background: "#e8f2ff", opacity: 0.55 * lightning(f), mixBlendMode: "screen", pointerEvents: "none" }} />}
    </AbsoluteFill>
  );
};

export { SC as TACOMA_SCENES, LINES as TACOMA_LINES, at as tacomaAt };
