/* ================================================================== */
/* Uji gaya 10 dtk "OMBAK RAKSASA TANPA PERINGATAN" (60 fps)            */
/* Semi-realistis berlukis: PBR + langit badai lukis + garis tinta     */
/* halus + air toon. Tanpa suara (uji gaya); teks layar menggantikan.   */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig, addSteadicamBreathing, addTremor, evaluateCamShots } from "../../camera";
import type { CamKey } from "../../camera";
import { CinePost, LightShaft, RainStreaks, Watermark, e01 } from "../../engine";
import { RetroCard, CARD, life, poseOf } from "../../characters";
import type { RetroParams } from "../../characters";
import { RetroSky, pbrMat } from "../../style";
import { BOWO } from "../tacoma/cast";
import { Strait } from "../tacoma/bridge";
import { BowoCap } from "../tacoma/props";

export const OMBAK_FPS = 60;
export const OMBAK_FRAMES = 600;
const BASE_Y = -34; // Strait menaruh air di BR.water (-34) → diangkat ke 0

/* profil ombak raksasa: sisi depan curam, punggung landai */
const WAVE_H = 15, WAVE_W = 9;
const waveZ = (f: number) => -105 + 112 * e01((f - 40) / 400) + 38 * e01((f - 440) / 160); // tiba di kapal ±f 440
const profile = (dz: number) => { const u = dz / WAVE_W; return WAVE_H * Math.exp(-Math.pow(u > 0 ? u * 1.05 : u * 0.34, 2)); };
const waveHeightAt = (f: number, z: number) => profile(z - waveZ(f));

const RogueWave: React.FC<{ f: number }> = ({ f }) => {
  const NX = 70, NZ = 110, WX = 150, ZR = 70;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NX * NZ * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(NX * NZ * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ - 1; j++) { const a = i * NZ + j, b = a + 1, c = a + NZ, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx);
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.05, flatShading: false, emissive: new THREE.Color("#0f4a58"), emissiveIntensity: 0.55 }), []);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const col = geo.getAttribute("color") as THREE.BufferAttribute;
  const zc = waveZ(f);
  const deep = new THREE.Color("#1d5560"), mid = new THREE.Color("#3a9aa6"), foam = new THREE.Color("#f2f8f6");
  const tmp = new THREE.Color();
  for (let i = 0; i < NX; i++) {
    const x = (i / (NX - 1) - 0.5) * WX;
    const edge = Math.exp(-Math.pow(x / 62, 4));
    for (let j = 0; j < NZ; j++) {
      const z = zc - ZR * 0.55 + (j / (NZ - 1)) * ZR;
      const wob = Math.sin(x * 0.21 + f * 0.05) * 0.9 + Math.sin(x * 0.07 - f * 0.02) * 1.6;      // bibir ombak tak rata
      const h = profile(z - zc) * edge * (0.85 + 0.15 * Math.sin(x * 0.11)) + wob * 0.12 * Math.min(1, profile(z - zc) / 4);
      const k = (i * NZ + j) * 3;
      pos.array[k] = x; pos.array[k + 1] = h - 1.4; pos.array[k + 2] = z;
      const r = Math.min(1, Math.max(0, h / WAVE_H));
      tmp.copy(deep).lerp(mid, Math.min(1, r * 1.6));
      const lip = Math.max(0, r - 0.5) / 0.5 + Math.max(0, Math.sin(x * 0.9 + z * 0.6) * 0.12 + (r - 0.5) * 0.3);
      tmp.lerp(foam, Math.min(1, lip * 1.3));
      col.array[k] = tmp.r; col.array[k + 1] = tmp.g; col.array[k + 2] = tmp.b;
    }
  }
  pos.needsUpdate = true; col.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  return <mesh geometry={geo} material={mat} castShadow receiveShadow frustumCulled={false} />;
};

const Boat: React.FC<{ f: number; hatGone: boolean }> = ({ f, hatGone }) => {
  const hull = useMemo(() => pbrMat({ color: "#b5452f", rough: 0.6, metal: 0.05 }), []);
  const cabin = useMemo(() => pbrMat({ color: "#ece4d0", rough: 0.7, metal: 0 }), []);
  const trim = useMemo(() => pbrMat({ color: "#2b3a48", rough: 0.5, metal: 0.4 }), []);
  const h0 = waveHeightAt(f, 0), hF = waveHeightAt(f, -2.6), hB = waveHeightAt(f, 2.6);
  const pitch = Math.atan2(hF - hB, 5.2) * 0.9;           // haluan naik saat ombak datang
  const y = h0 * 0.92 - 0.6 + Math.sin(f * 0.07) * 0.12;
  const roll = Math.sin(f * 0.05) * 0.05 + (f > 420 ? Math.sin((f - 420) * 0.04) * 0.08 : 0);
  const t = f * (30 / OMBAK_FPS);
  const who: RetroParams = hatGone ? { ...BOWO, hat: "none" } : BOWO;
  const bp = { ...poseOf("grab", t % 20, who), ...life(f, 3, OMBAK_FPS) } as RetroParams;
  return (
    <group position={[0, y, 0]} rotation={[pitch, 0, roll]}>
      <mesh material={hull} position={[0, 0.5, 0]} castShadow receiveShadow><boxGeometry args={[2.6, 1.3, 7]} /></mesh>
      <mesh material={hull} position={[0, 0.5, -3.9]} rotation={[0, Math.PI / 4, 0]} castShadow><boxGeometry args={[1.84, 1.3, 1.84]} /></mesh>
      <mesh material={trim} position={[0, 1.18, 0]}><boxGeometry args={[2.7, 0.12, 7.1]} /></mesh>
      <mesh material={cabin} position={[-0.3, 1.9, 1.9]} castShadow><boxGeometry args={[1.7, 1.4, 1.9]} /></mesh>
      <mesh material={trim} position={[-0.3, 3.4, 1.9]}><cylinderGeometry args={[0.07, 0.09, 2.8, 8]} /></mesh>
      <RetroCard p={bp} position={[0.75, 1.2, -1.2]} height={1.85} card={{ ...CARD, faceCam: true, tint: "#fffdf8", shade: "#9fb0c8", rim: "#cfe6ff", lightSide: 1 }} />
      {!hatGone && <BowoCap p={[0.75, 3.0, -1.2]} s={0.9} r={[0, 0, 0]} />}
    </group>
  );
};

const HatFly: React.FC<{ f: number; t0: number }> = ({ f, t0 }) => {
  const k = Math.max(0, f - t0) / 60;
  const y = 0.2 + h(k);
  function h(kk: number) { return 3.4 + 7 * kk - 0.5 * 5 * kk * kk; }
  return <BowoCap p={[0.75 + k * 5.5, y, -1.2 + k * 1.5]} s={0.9} r={[k * 5, k * 3, k * 7]} />;
};

const Scene: React.FC<{ f: number }> = ({ f }) => {
  const sec = f / OMBAK_FPS;
  const keys: CamKey[] = [
    [0,   12, 3.4, 20,   0, 2.0, -2,  46],
    [190, 9.5, 3.0, 17,  0, 2.2, -2,  42],
    [192, 7.0, 1.0, 17, 0, 6.0, -30, 56],
    [418, 5.0, 1.2, 14,  0, 7.5, -16, 58],
    [420, 14, 3.6, 10,  0, 3.0, -2,  48],
    [BR_END, 11.5, 3.2, 9, 0, 3.4, -2, 44],
  ];
  let cam0 = evaluateCamShots(keys, f, OMBAK_FRAMES, [192, 420], 16);
  if (f >= 420) { const by = waveHeightAt(f, 0) * 0.92; cam0 = { ...cam0, pos: [cam0.pos[0], cam0.pos[1] + by, cam0.pos[2]], look: [cam0.look[0], cam0.look[1] + by, cam0.look[2]] }; }
  let cam = addSteadicamBreathing(cam0, f * 0.5, 0.03, 0.025, 0.085, 0.115, 0.32);
  cam = addTremor(cam, f, 300, 470, { amp: 0.05, freqX: 0.6, freqY: 0.8 });
  const rain = 0.8;
  const flash = (() => { const m = [150, 330, 410]; let v = 0; m.forEach((a) => { const d = f - a; if (d >= 0 && d < 10) v = Math.max(v, Math.exp(-d * 0.35)); }); return v; })();
  const hatT0 = 452;
  const sunPos: [number, number, number] = [cam.look[0] - 30, cam.look[1] + 11, cam.look[2] - 36];
  return (
    <>
      <Rig cam={cam} />
      <group position={cam.pos} rotation={[0, sec * 0.01, 0]}><RetroSky at={[0, 0, 0]} pal="badai" sunU={0.22} /></group>
      <fog attach="fog" args={["#6b8594", 90, 520]} />
      <hemisphereLight args={["#9fb4c4", "#3a4f58", 0.7]} />
      <directionalLight position={sunPos} color="#ffd9a0" intensity={3.0 + flash * 4} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={4}
        shadow-camera-near={2} shadow-camera-far={220} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-30} shadow-bias={-0.0005} />
      <directionalLight position={[cam.look[0] + 22, cam.look[1] + 14, cam.look[2] + 26]} color="#a8d0ff" intensity={0.8 + flash * 2} />
      <directionalLight position={[0, -8, 6]} color="#6fa0a8" intensity={0.3} />
      <group position={[0, -BASE_Y, 0]}>
        <Strait t={sec} wind={1} deep="#1f4a54" shallow="#4f8f98" splashAt={[0, BASE_Y, -400]} />
      </group>
      <RogueWave f={f} />
      <Boat f={f} hatGone={f >= hatT0} />
      {f >= hatT0 && <HatFly f={f} t0={hatT0} />}
      <RainStreaks center={[cam.pos[0], cam.pos[1] + 2, cam.pos[2] - 6]} spread={[30, 18, 28]} count={260} time={sec} intensity={rain} />
      <LightShaft from={[-34, 30, -80]} to={[-6, 0, -34]} r0={2} r1={14} color="#ffe2b0" strength={0.2} />
      <CinePost look={{ exposure: 1.02, env: 0.3, ao: 1.2, aoRadius: 1.2, bloom: 0.55, ink: { strength: 0.45, contrast: 1.1, saturation: 1.15 }, dof: { focus: cam.look, range: 30, blur: 2.4 } }} />
      {flash > 0 && null}
    </>
  );
};
const BR_END = OMBAK_FRAMES - 1;

const flashAt = (f: number) => { let v = 0; [150, 330, 410].forEach((a) => { const d = f - a; if (d >= 0 && d < 10) v = Math.max(v, Math.exp(-d * 0.35)); }); return v; };

const Cap: React.FC<{ from: number; to: number; children: React.ReactNode; size?: number }> = ({ from, to, children, size = 56 }) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const k = e01(Math.min((f - from) / 8, (to - f) / 8, 1));
  return <div style={{ position: "absolute", left: 60, right: 60, bottom: 330, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 16}px)`, fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: size, lineHeight: 1.15, color: "#fff", textShadow: "0 4px 12px rgba(0,0,0,0.75), 0 0 3px #000" }}>{children}</div>;
};

export const OmbakLiar: React.FC = () => {
  const f = useCurrentFrame();
  const tk = e01(Math.min(f / 10, (192 - f) / 10, 1));
  return (
    <AbsoluteFill style={{ background: "#0b1520" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 44, near: 0.15, far: 1200, position: [9, 2.6, 13] }}>
        <Scene f={f} />
      </ThreeCanvas>
      {flashAt(f) > 0 && <AbsoluteFill style={{ background: "#e8f2ff", opacity: 0.5 * flashAt(f), mixBlendMode: "screen", pointerEvents: "none" }} />}
      <Watermark />
      <div style={{ position: "absolute", top: 195, left: 0, right: 0, textAlign: "center", opacity: tk, transform: `scale(${0.9 + 0.1 * tk})`, fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 86, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "3px #0b1520", paintOrder: "stroke fill", textShadow: "0 6px 18px rgba(0,0,0,0.6)" }}>
        OMBAK <span style={{ color: "#ffd400" }}>RAKSASA</span><br />TANPA PERINGATAN
      </div>
      <Cap from={30} to={190}>Laut tampak biasa saja…</Cap>
      <Cap from={200} to={410} size={50}>1995: sensor Draupner mencatat ombak ±25 meter</Cap>
      <Cap from={430} to={598}>Dulu pelaut dianggap mengarang cerita</Cap>
    </AbsoluteFill>
  );
};
