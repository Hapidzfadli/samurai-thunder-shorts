/* ================================================================== */
/* "BOCAH INI MEMBAJAK TREM SATU KOTA… PAKAI REMOT TV" (kisah nyata,   */
/* Łódź 2008). Gaya acuan "Tank Doormat" (rules/README.md 12 syarat):  */
/* frame 0 in medias res (trem anjlok), satu dunia kota, kamera terbang*/
/* + banking, guncangan hanya saat benturan, golden hour → senja,      */
/* tokoh kapsul, gag diegetik "KOTA ŁÓDŹ", subtitle dari kata narasi.  */
/* Linimasa: frame desain 0..1260, direntangkan mengikuti narasi        */
/* (data/timing.json dari scripts/audio/build_trem_lodz.py).           */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import { CinePost } from "../uji-acuan/cinepost";
import { Debu, FPS, Glb, canvasTex, fontFamily, Kapsul, SUN_DIR, SubtitlePop, buildSubs, makeToDesign, rnd, skyMat, smooth, spline, useSkyEnv, type Soldier, type Timing } from "../uji-acuan/kit";
import { DEPO_X, J1, K_LODZ, Kota, RS, RU, anjlok, cabang, lurus, type Pose } from "./kota";
import { KAMAR_X, Kamar } from "./kamar";
import TIMING from "./data/timing.json";

const T = TIMING as Timing;
export const TREM_LODZ_FRAMES: number = T.total;
const toDesign = makeToDesign(T);

/* ---------------------------------------------------------------- babak (frame desain) */
const B = { hook: 0, l2: 80, l3: 200, l4a: 370, l4b: 470, l5: 560, l6: 680, l7: 800, l8a: 930, l8b: 1030, l9: 1110, end: 1260 };
const KLIK1 = 574, KLIK2 = 686; // tepat di kata "klik" narasi (timing.json)
const D1_DERAIL = 33, T3_DERAIL = 752;

/* ---------------------------------------------------------------- pose trem */
const easeDist = (f: number, f0: number, v: number, dD: number, fD: number, rest: number) =>
  f <= fD ? (f - f0) * v - 0 : dD + rest * (1 - Math.exp(-((f - fD) * v) / rest));
/** D1: kilas-maju hook di J2 (rel utara ke timur), anjlok di d = 3 m */
const poseD1 = (f: number): Pose => { const d = f <= D1_DERAIL ? -7 + 0.3 * f : easeDist(f, 0, 0.3, 2.9, D1_DERAIL, 7); return anjlok(2, d, 3); };
/** T2: salah belok di J1 lalu berhenti di tikungan */
const poseT2 = (f: number): Pose => {
  const fJ = 632;
  if (f < fJ) return lurus(RS, J1.x + (fJ - f) * 0.25);
  const d = 24 * (1 - Math.exp(-((f - fJ) * 0.25) / 24));
  const p = cabang(1, d);
  return { x: p.x, y: 0, z: p.z, yaw: Math.atan2(p.hx, p.hz), roll: 0, pitch: 0 };
};
/** T3: anjlok di J1 */
const poseT3 = (f: number): Pose => { const fJ = 744; const d = f <= T3_DERAIL ? (f - fJ) * 0.3 : easeDist(f, fJ, 0.3, (T3_DERAIL - fJ) * 0.3, T3_DERAIL, 7); return anjlok(1, d, 2.4); };
const D2: Pose = { x: 38, y: -0.12, z: RU + 0.9, yaw: Math.PI / 2 + 0.24, roll: 0.15, pitch: 0 };
const D3: Pose = { x: -82, y: -0.12, z: RS - 0.9, yaw: -Math.PI / 2 - 0.2, roll: -0.15, pitch: 0 };

/* ---- gag diegetik: papan tujuan trem (LED kuning) + selotip remot */
const texPapan = (t: string, merah = false) => canvasTex(512, 84, (c) => {
  c.fillStyle = "#16140f"; c.fillRect(0, 0, 512, 84);
  c.fillStyle = merah ? "#ff5a3a" : "#ffc83a"; c.font = `800 ${t.length > 11 ? 50 : 58}px ${fontFamily}, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  c.shadowColor = c.fillStyle; c.shadowBlur = 14; c.fillText(t, 256, 46);
});
const PAPAN: Record<string, THREE.MeshBasicMaterial> = {};
const matPapan = (t: string) => (PAPAN[t] ??= new THREE.MeshBasicMaterial({ map: texPapan(t, t.includes("!")), toneMapped: false }));
const PAPAN_GEO = new THREE.PlaneGeometry(1.12, 0.19);
const Trem: React.FC<{ p: Pose; papan?: string }> = ({ p, papan = "8 CENTRUM" }) => (
  <group position={[p.x, 0.02 + p.y, p.z]} rotation={[0, p.yaw, 0]}>
    <group rotation={[p.pitch, 0, p.roll]}>
      <Glb path={K_LODZ + "trem.glb"} />
      <mesh geometry={PAPAN_GEO} material={matPapan(papan)} position={[0, 2.95, 6.858]} />
      <mesh geometry={PAPAN_GEO} material={matPapan(papan)} position={[0, 2.95, -6.858]} rotation={[0, Math.PI, 0]} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} geometry={PAPAN_GEO} material={matPapan(papan)} position={[sx * 1.19, 2.92, sz * 4.6]} rotation={[0, (sx * Math.PI) / 2, 0]} scale={1.25} />
      )))}
    </group>
  </group>
);
const texSelotip = () => canvasTex(256, 128, (c) => {
  c.fillStyle = "#e6dcb8"; c.fillRect(0, 0, 256, 128);
  c.fillStyle = "#c8302a"; c.font = `800 52px ${fontFamily}, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.save(); c.translate(128, 66); c.rotate(-0.06); c.fillText("BUKAN TV", 0, 0); c.restore();
});

/* ---- remot 3D di genggaman (shot makro): sarung tangan + jempol menekan tombol merah + LED IR */
const M_SARUNG = new THREE.MeshStandardMaterial({ color: "#5a3018", roughness: 0.8 });
const M_TINTA = new THREE.MeshBasicMaterial({ color: "#14100c", side: THREE.BackSide });
const RemotTangan: React.FC<{ f: number; klik: number }> = ({ f, klik }) => {
  const d = f - klik;
  const tekan = d < -6 ? 0 : d < 0 ? smooth((d + 6) / 6) : 1 - smooth(d / 5); // turun 6 f, tahan, naik
  const led = d >= 0 && d < 10 ? 1 : 0;
  const H = tanganBocah();
  const kedut = d >= 0 && d < 4 ? 0.01 : 0; // remot sedikit tersentak saat diklik
  return (
    <group position={[H[0], H[1] - kedut, H[2]]} rotation={[0, ARAH_WESEL, 0]}>
      <group rotation={[-0.18, 0, 0]}>
        <Glb path={K_LODZ + "remot.glb"} position={[0, -0.012, 0]} />
        {/* genggaman */}
        <mesh material={M_SARUNG} position={[0, -0.005, -0.045]} scale={[0.05, 0.042, 0.07]}><sphereGeometry args={[1, 20, 14]} /></mesh>
        <mesh material={M_TINTA} position={[0, -0.005, -0.045]} scale={[0.054, 0.046, 0.074]}><sphereGeometry args={[1, 20, 14]} /></mesh>
        {/* jempol */}
        <group position={[0, 0.03 - tekan * 0.011, 0.025]} rotation={[Math.PI / 2 - 0.25 + tekan * 0.2, 0, 0]}>
          <mesh material={M_SARUNG} position={[0, 0.02, 0]}><capsuleGeometry args={[0.012, 0.035, 6, 12]} /></mesh>
          <mesh material={M_TINTA} position={[0, 0.02, 0]} scale={1.12}><capsuleGeometry args={[0.012, 0.035, 6, 12]} /></mesh>
        </group>
        {/* LED IR berkedip */}
        <mesh position={[0, 0.001, 0.112]}><sphereGeometry args={[0.0065, 12, 8]} /><meshBasicMaterial color={led ? "#ff3a2a" : "#5a1a14"} toneMapped={false} /></mesh>
        {led > 0 && <pointLight position={[0, 0.02, 0.14]} color="#ff4030" intensity={0.6} distance={0.6} />}
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- efek: percikan api, puing batu, sinar remot */
const SPARK_GEO = new THREE.BoxGeometry(1, 1, 1);
const SPARK_MAT = new THREE.MeshBasicMaterial({ color: "#ffd27a", toneMapped: false });
const Percikan: React.FC<{ f: number; t0: number; at: Vec3; n?: number; dur?: number; seed?: number; dir?: number }> = ({ f, t0, at, n = 80, dur = 22, seed = 1, dir = 0 }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const birth = t0 + rnd(seed + i) * dur;
      const t = (f - birth) / FPS;
      const life = 0.25 + rnd(seed + i * 3) * 0.35;
      if (t < 0 || t > life) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); continue; }
      const a = dir + (rnd(seed + i * 5) - 0.5) * 2.2, v = 4 + rnd(seed + i * 7) * 6, up = 1.5 + rnd(seed + i * 9) * 3;
      const vx = Math.cos(a) * v, vz = Math.sin(a) * v, vy = up - 9.8 * t;
      const p = new THREE.Vector3(at[0] + vx * t, Math.max(0.02, at[1] + up * t - 4.9 * t * t), at[2] + vz * t);
      const vel = new THREE.Vector3(vx, vy, vz);
      q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), vel.clone().normalize());
      const L = Math.min(0.9, vel.length() * 0.06) * (1 - t / life);
      m.compose(p, q, new THREE.Vector3(L, 0.035, 0.035));
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[SPARK_GEO, SPARK_MAT, n]} frustumCulled={false} />;
};
const PUING_GEO = new THREE.DodecahedronGeometry(1, 0);
const PUING_MAT = new THREE.MeshStandardMaterial({ color: "#8f8273", roughness: 0.85 });
const Puing: React.FC<{ f: number; t0: number; at: Vec3; n?: number; seed?: number }> = ({ f, t0, at, n = 26, seed = 3 }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
    const t = Math.max(0, (f - t0) / FPS);
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * 6.28, v = 2 + rnd(seed + i * 2) * 4, up = 2 + rnd(seed + i * 3) * 3.5;
      const T0 = (2 * up) / 9.8; // waktu mendarat
      const tt = Math.min(t, T0), slide = Math.max(0, t - T0);
      const r = 0.06 + rnd(seed + i * 4) * 0.08;
      const p = new THREE.Vector3(at[0] + Math.cos(a) * v * tt + Math.cos(a) * Math.min(0.4, slide * 0.8), Math.max(r * 0.6, up * tt - 4.9 * tt * tt), at[2] + Math.sin(a) * v * tt + Math.sin(a) * Math.min(0.4, slide * 0.8));
      e.set(t * 7 * rnd(i), t * 5, t * 3 * rnd(i * 2));
      q.setFromEuler(e);
      m.compose(p, q, new THREE.Vector3(f < t0 ? 0 : r, f < t0 ? 0 : r * 0.7, f < t0 ? 0 : r));
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[PUING_GEO, PUING_MAT, n]} castShadow frustumCulled={false} />;
};
const SinarIR: React.FC<{ from: Vec3; to: Vec3; a: number }> = ({ from, to, a }) => {
  if (a <= 0.01) return null;
  const A = new THREE.Vector3(...from), Bv = new THREE.Vector3(...to);
  const mid = A.clone().add(Bv).multiplyScalar(0.5), len = A.distanceTo(Bv);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
  return (
    <group position={mid} quaternion={q}>
      <mesh><cylinderGeometry args={[0.14, 0.008, len, 12, 1, true]} /><meshBasicMaterial color="#ff4030" transparent opacity={0.55 * a} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      <mesh><cylinderGeometry args={[0.025, 0.003, len, 8, 1, true]} /><meshBasicMaterial color="#ffd0c8" transparent opacity={0.9 * a} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- kamera: shot per babak [frame, pos xyz, look xyz, fov, roll] */
const KX = KAMAR_X;
/* ---- posisi bocah & remot di trotoar (dipakai kamera insert) */
const POS_BOCAH: Vec3 = [5.0, 0.12, -8.4];
const ARAH_WESEL = Math.atan2(-3.4 - 5.0, -2.3 - -8.4);
const tanganBocah = (): Vec3 => [POS_BOCAH[0] + Math.sin(ARAH_WESEL) * 0.42, 1.05, POS_BOCAH[2] + Math.cos(ARAH_WESEL) * 0.42];
/** kamera makro di samping tangan: remot di depan, rel & wesel kabur di latar */
const insertRemot = (f0: number, f1: number): number[][] => {
  const H = tanganBocah(), dx = Math.sin(ARAH_WESEL), dz = Math.cos(ARAH_WESEL), px = dz, pz = -dx;
  // sudut pandang dari bahu si bocah: remot & jempol di depan bawah, rel + wesel di latar (kartu bocah disembunyikan)
  const cam = (k: number) => [H[0] - dx * (0.36 - k * 0.04) + px * 0.07, H[1] + 0.2, H[2] - dz * (0.36 - k * 0.04) + pz * 0.07];
  const look = [H[0] + dx * 1.6, H[1] - 0.42, H[2] + dz * 1.6];
  return [[f0, ...cam(0), ...look, 44, 0], [f1, ...cam(1), ...look, 42, 0]];
};
const SHOTS: { from: number; keys: number[][] }[] = [
  { from: B.hook, keys: [[0, -28.5, 2.0, 5.8, -46, 1.2, 1.4, 36, -9], [D1_DERAIL, -29.5, 2.2, 6.6, -42, 1.0, 2.4, 36, -3], [80, -27.5, 4.0, 8.6, -39, 0.8, 3.4, 36, 0]] },
  { from: B.l2, keys: [[80, 7.6, 1.35, -5.4, 10, 1.15, -8.6, 28, 0], [150, 7.1, 2.1, -3.9, 10, 1.2, -8.6, 30, 0]] },
  { from: 150, keys: [[150, 7.1, 2.1, -3.9, 10, 1.2, -8.6, 30, 0], [200, 6, 16, 4, -30, 2, -2, 40, 9]] },
  { from: B.l3, keys: [[200, -62, 9, 3, -100, 2.5, 0, 38, -11], [290, -112, 3, 1.6, -136, 2, -1, 36, -6], [330, -128, 1.8, 1.2, -134, 1.2, -1.5, 34, -2], [370, -137, 1.35, -0.4, -132, 0.9, -2, 32, 0]] },
  { from: B.l4a, keys: [[370, KX + 1.5, 1.45, 3.0, KX, 0.95, 0.4, 34, 0], [470, KX + 0.75, 1.75, 2.1, KX + 0.1, 0.85, 0.35, 36, 0]] },
  { from: B.l4b, keys: [[470, 11.5, 1.4, -5.2, 5.1, 1.0, -8.4, 30, 0], [560, 8.6, 1.3, -6.0, 4.9, 1.0, -8.3, 30, 0]] },
  { from: B.l5, keys: insertRemot(B.l5, 578) }, // close-up: jempol menekan remot (klik 1)
  { from: 578, keys: [[578, -6.5, 0.8, 1.7, -1.2, 0.2, -1.3, 32, 0], [612, -6.9, 0.95, 2.1, -0.8, 0.4, -1.2, 32, 0]] }, // wesel bergeser, trem 2 datang
  { from: 613, keys: [[613, -18, 4.5, -12, -6, 1, -3, 36, 8], [650, -18.5, 4.2, -12.5, -8, 1, -4, 36, 5], [680, -19, 4.0, -13, -12, 1, -8, 36, 3]] },
  { from: B.l6, keys: insertRemot(B.l6, 698) }, // close-up: klik 2
  { from: 698, keys: [[698, -15, 4.2, 7.0, -1, 0.6, -2.2, 42, 0], [738, -19, 3.6, 4.6, -3, 0.8, -2, 40, 0], [T3_DERAIL, -21, 3.2, 3.6, -5, 0.8, -1.8, 40, 0], [800, -22.5, 3.4, 3.2, -7, 0.8, -2, 40, 0]] }, // wesel + trem 3 melompat dari rel
  { from: B.l7, keys: [[800, -8, 28, 2, -12, 0, -4, 40, 10], [930, -2, 56, 8, -16, 0, -4, 46, 3]] },
  { from: B.l8a, keys: [[930, 9.6, 1.4, -5.6, 6, 1.15, -8.5, 30, 0], [1030, 8.7, 1.35, -6.3, 6, 1.15, -8.5, 28, 0]] },
  { from: B.l8b, keys: [[1030, -4, 18, 4, -8, 0, -2, 40, 6], [1060, -6, 46, 2, -8, 0, -2, 40, 0]] },
  { from: 1061, keys: [[1061, KX, 1.75, 0.62, KX, 0.78, 0.6, 40, 0], [1110, KX + 0.9, 1.5, 2.5, KX, 0.9, 0.2, 36, 0]] },
  { from: B.l9, keys: [[1110, -3.8, 1.5, -3.3, -8, 1.15, -6.6, 32, 0], [1230, -5, 1.4, -4.3, -8, 1.15, -6.7, 28, 0], [1260, -5.1, 1.4, -4.4, -8, 1.15, -6.7, 28, 0]] },
];
const shotOf = (f: number) => { let k = 0; SHOTS.forEach((x, i) => { if (f >= x.from) k = i; }); return k; };
const camAt = (f: number) => {
  const s = SHOTS[shotOf(f)];
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(s.keys, f);
  return { pos: [px, py, pz] as Vec3, look: [lx, ly, lz] as Vec3, fov, roll };
};
/** guncangan hanya saat benturan (anjlok) */
const shakeAt = (f: number): Vec3 => {
  let x = 0, y = 0;
  for (const [t0, amp] of [[D1_DERAIL, 0.14], [T3_DERAIL, 0.16], [KLIK1 + 8, 0.02], [KLIK2 + 8, 0.02]] as const) {
    const d = f - t0;
    if (d < 0 || d > 14) continue;
    const e = amp * Math.exp(-d / 3.4);
    x += Math.sin(d * 2.7) * e;
    y += Math.cos(d * 3.3) * e;
  }
  return [x, y, 0];
};

/* ---------------------------------------------------------------- tokoh */
export const BOCAH: Soldier = { body: "#1c8fb8", outfit: { style: "jaket", shirt: "#ffcf2e", kerah: "#f6e8c4", accent: "#e8452a", pants: "#2a3352", shoes: "#f4ece0", ransel: "#f2a22a", syal: "#e8402a" }, hat: "kupluk", hatColor: "#c8463a", expr: "sombong", scale: 0.86 };
export const POLISI: Soldier = { body: "#2a4fa0", outfit: { style: "seragam", accent: "#14203e", shirt: "#dfe8f4", pants: "#1c2848", shoes: "#141414" }, hat: "polisi", expr: "datar" };
const PENUMPANG: { s: Soldier; p: Vec3; r: number }[] = [
  { s: { body: "#d2552c", outfit: { style: "kemeja", shirt: "#fff2d8", pants: "#3a4258" }, hat: "rambut", hatColor: "#3a2416", gayaRambut: "jambul", expr: "kaget" } as Soldier, p: [-6.2, 0.12, -8.3], r: 0.6 },
  { s: { body: "#4a9a3a", outfit: { style: "jaket", shirt: "#f4e4b8", accent: "#7a3a1a", pants: "#4a3a2a" }, hat: "beret", hatColor: "#6a2a2a", expr: "datar" }, p: [-7.4, 0.12, -8.6], r: 0.2 },
  { s: { body: "#f6f0e2", outfit: { style: "kaos", accent: "#3a6ad8", pants: "#2e3a62" }, hat: "rambut", hatColor: "#8a6a3a", expr: "kaget" }, p: [-8.6, 0.12, -8.2], r: -0.1 },
  { s: { body: "#7a7a6a", outfit: { style: "kemeja", pants: "#3a3a3a" }, hat: "none", expr: "datar", half: true }, p: [-9.6, -0.2, -8.9], r: 0.3 },
  { s: { body: "#e8a628", outfit: { style: "kaos", accent: "#c8362a", pants: "#2e3a5a" }, hat: "rambut", hatColor: "#2a1a10", expr: "kaget" }, p: [-5.2, 0.12, -8.8], r: 0.8 },
  { s: { body: "#4a5a6a", outfit: { style: "seragam", accent: "#d8b860", pants: "#2a3038" }, hat: "helm", hatColor: "#c8b070", expr: "datar" }, p: [-10.6, 0.12, -8.4], r: -0.4 },
];

/* ---------------------------------------------------------------- mood per babak */
const MOOD = (f: number) => {
  const senja = smooth((f - 210) / 60) * (1 - smooth((f - 360) / 20)); // depo: senja ungu
  const kacau = smooth((f - 800) / 40) * (1 - smooth((f - 1000) / 60)); // aerial anjlok: magenta redup
  const hangat = smooth((f - 1100) / 60);
  return {
    sun: new THREE.Color("#ffc98c").lerp(new THREE.Color("#ff8a6a"), senja + kacau * 0.6),
    sunI: 4.0 - senja * 2.0 - kacau * 1.2 + hangat * 0.3,
    hemi: 0.9 - senja * 0.4 - kacau * 0.3,
    fog: new THREE.Color("#f0c999").lerp(new THREE.Color("#b88aa0"), senja * 0.8 + kacau * 0.5),
    grade: { shadows: senja + kacau > 0.4 ? "#4a3870" : "#3c4c70", highlights: senja + kacau > 0.4 ? "#ffb0a0" : "#ffd49a", amount: 0.22 + (senja + kacau) * 0.18 },
    exposure: 1.1 - senja * 0.12 - kacau * 0.08,
    lampu: senja + kacau * 0.6,
  };
};

const Adegan: React.FC<{ f: number; fv: number; hide?: string }> = ({ f, fv, hide = "" }) => {
  const cam = camAt(f);
  // motion blur kamera: pose frame video sebelumnya (mati di frame potongan antar shot)
  const fp = toDesign(Math.max(0, fv - 1));
  const blurPrev = fv > 0 && shotOf(fp) === shotOf(f) ? (() => { const c = camAt(fp), sh = shakeAt(fp); return { prev: { pos: [c.pos[0] + sh[0], c.pos[1] + sh[1], c.pos[2]] as Vec3, look: [c.look[0] + sh[0] * 0.5, c.look[1] + sh[1] * 0.5, c.look[2]] as Vec3, fov: c.fov, roll: c.roll }, shutter: 0.5 }; })() : null;
  const env = useSkyEnv(SUN_DIR);
  const sky = useMemo(() => skyMat(4.0, SUN_DIR), []);
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(...cam.look);
  target.updateMatrixWorld();
  const mood = MOOD(f);
  const selotip = useMemo(texSelotip, []);
  const inRoom = (f >= B.l4a && f < B.l4b) || (f > 1060 && f < B.l9);
  const blade1 = f < KLIK1 + 4 ? 0 : f < KLIK2 + 4 ? smooth((f - KLIK1 - 4) / 6) : 1 - smooth((f - KLIK2 - 4) / 6);
  const blade2 = f < B.l2 ? 1 : f >= B.l7 ? 1 : 0;
  const blink = (k: number) => (Math.floor(f) + k * 37) % 97 > 92;
  const talking = (i0: number, i1: number) => T.words.some((w, i) => i >= i0 && i <= i1 && fv >= w.from && fv < w.to);
  const ir = (f >= KLIK1 && f < KLIK1 + 10 ? 1 : 0) + (f >= KLIK2 && f < KLIK2 + 10 ? 1 : 0);
  const pointing = (f >= B.l4b + 50 && f < B.l7) ? smooth((f - B.l4b - 50) / 8) : 0;
  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[mood.fog.getStyle(), inRoom ? 0.0 : 0.0055]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", mood.hemi]} />
      <primitive object={target} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 50, cam.look[1] + SUN_DIR[1] * 50, cam.look[2] + SUN_DIR[2] * 50]}
        target={target}
        intensity={inRoom ? 0.4 : mood.sunI}
        color={mood.sun}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <mesh material={sky} scale={600}><sphereGeometry args={[1, 32, 16]} /></mesh>
      {!hide.includes("kota") && <Kota f={f} blade1={blade1} blade2={blade2} lampu={mood.lampu} />}
      <Kamar f={f} />

      {/* ---- trem */}
      {f < B.l2 && <Trem p={poseD1(f)} />}
      {f >= B.l2 && f < B.l5 && <Trem p={lurus(RS, 60 - (f - B.l2) * 0.2)} />}
      {f >= B.l2 && f < B.l5 && <Trem p={lurus(RU, -100 + (f - B.l2) * 0.2)} />}
      {f >= B.l5 && <Trem p={poseT2(Math.min(f, 900))} papan={f < KLIK1 + 4 ? "8 CENTRUM" : "SALAH JALUR!"} />}
      {f >= B.l6 && <Trem p={poseT3(f)} />}
      {f >= B.l7 && <Trem p={poseD1(400)} />}
      {f >= B.l7 && <Trem p={D2} />}
      {f >= B.l7 && <Trem p={D3} />}

      {/* ---- efek anjlok */}
      {f < B.l2 && (() => { const p = poseD1(D1_DERAIL); return (<>
        <Percikan f={f} t0={D1_DERAIL - 4} at={[p.x + 4, 0.1, p.z]} n={170} dur={30} seed={11} dir={0.4} />
        <Percikan f={f} t0={D1_DERAIL - 2} at={[p.x - 2, 5.7, p.z]} n={40} dur={14} seed={21} dir={1.2} />
        <Puing f={f} t0={D1_DERAIL} at={[p.x + 3, 0.1, p.z + 1]} seed={5} />
        <Debu f={f} t0={D1_DERAIL} at={[p.x + 3, 0, p.z + 1]} n={12} size={2.4} color="#cdb89a" seed={7} />
      </>); })()}
      {f >= B.l6 && f < B.l7 + 30 && (() => { const p = poseT3(T3_DERAIL); return (<>
        <Percikan f={f} t0={T3_DERAIL - 4} at={[p.x - 4, 0.1, p.z]} n={180} dur={32} seed={31} dir={Math.PI + 0.3} />
        <Percikan f={f} t0={T3_DERAIL - 2} at={[p.x + 2, 5.7, p.z]} n={40} dur={14} seed={41} dir={Math.PI - 1} />
        <Puing f={f} t0={T3_DERAIL} at={[p.x - 3, 0.1, p.z - 1]} seed={9} />
        <Debu f={f} t0={T3_DERAIL} at={[p.x - 3, 0, p.z - 1]} n={14} size={2.4} color="#cdb89a" seed={13} />
      </>); })()}
      {f >= B.l7 && f < B.l8a + 60 && <Debu f={f} t0={B.l7 - 20} at={[-6, 0, -2]} n={16} size={5} color="#c8a8a0" seed={17} />}

      {/* ---- bocah */}
      {f >= B.l2 && f < B.l3 && <Kapsul s={{ ...BOCAH, blink: blink(1), expr: "sombong" }} position={[10, 0.12, -8.6]} rotY={0.2} />}
      {f >= B.l3 && f < B.l4a && <Kapsul s={{ ...BOCAH, expr: "datar", blink: blink(2), walk: (f - B.l3) * 0.18 }} position={[DEPO_X + 24 - Math.max(0, f - 250) * 0.05, 0.04, -2]} rotY={-Math.PI / 2} bob={-0.12} />}
      {((f >= B.l4a && f < B.l4b) || (f > 1060 && f < B.l9)) && (
        <Kapsul s={{ ...BOCAH, half: true, expr: f > 1060 ? "senang" : "sombong", blink: blink(3), wave: f < B.l4b ? 0.35 + Math.sin(f * 0.6) * 0.15 : 0.9 }} position={[KX, 0.05, -0.15]} rotY={0} />
      )}
      {f >= B.l4a && f < B.l4b && (
        <group position={[KX + 0.48, 0.775, 1.0]} rotation={[0, 0.9, 0]} scale={1.6}>
          <Glb path={K_LODZ + "remot.glb"} />
          <mesh position={[0, 0.0285, -0.06]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.06, 0.03]} /><meshStandardMaterial map={selotip} roughness={0.7} /></mesh>
        </group>
      )}
      {f >= B.l4b && f < B.l8a && !hide.includes("bocah") && (
        <>
          {!((f >= B.l5 && f < 578) || (f >= B.l6 && f < 698)) && <Kapsul s={{ ...BOCAH, expr: f >= B.l6 ? "senang" : "sombong", blink: blink(4), wave: pointing, remot: pointing > 0.3 } as Soldier & { remot?: boolean }} position={POS_BOCAH} rotY={ARAH_WESEL} />}
          <SinarIR from={[tanganBocah()[0] + Math.sin(ARAH_WESEL) * 0.13, tanganBocah()[1] - 0.02, tanganBocah()[2] + Math.cos(ARAH_WESEL) * 0.13]} to={[-3.4, 0.3, -2.3]} a={Math.min(1, ir)} />
          {((f >= B.l5 && f < 578) || (f >= B.l6 && f < 698)) && <RemotTangan f={f} klik={f < B.l6 ? KLIK1 : KLIK2} />}
        </>
      )}
      {f >= B.l8a && f < B.l8b && (
        <>
          <Kapsul s={{ ...BOCAH, expr: "senang", blink: blink(5), wave: talking(0, 0) ? 0 : 0.25 * Math.max(0, Math.sin((f - B.l8a) * 0.12)) }} position={[6, 0.12, -8.5]} rotY={0.5} />
          <Kapsul s={{ ...POLISI, blink: blink(6) }} position={[7.1, 0.12, -8.9]} rotY={-0.4} />
          <Kapsul s={{ ...POLISI, blink: blink(7), expr: "sombong" }} position={[4.9, 0.12, -8.9]} rotY={0.9} />
        </>
      )}
      {f >= B.l8a && (
        <>
          <pointLight position={[11, 1.4, -6.5]} color="#ff3030" intensity={Math.floor(f / 6) % 2 ? 22 : 0} distance={14} />
          <pointLight position={[11.5, 1.4, -6]} color="#3050ff" intensity={Math.floor(f / 6) % 2 ? 0 : 22} distance={14} />
        </>
      )}
      {/* ---- penumpang di trotoar (setelah anjlok) */}
      {f >= B.l7 && !inRoom && PENUMPANG.map((x, i) => <Kapsul key={i} s={{ ...x.s, blink: blink(10 + i) }} position={x.p} rotY={x.r} />)}
      {/* ---- pejalan kaki (kota hidup) */}
      {f >= B.l2 && f < B.l5 && [0, 1, 2].map((i) => (
        <Kapsul key={i} s={{ body: ["#7a5a3a", "#3a5a4a", "#6a3a4a"][i], outfit: { style: (["jaket", "kemeja", "kaos"] as const)[i], shirt: "#e8dcc0", accent: "#e8c860", pants: "#3a3a46" }, hat: i === 1 ? "beret" : "rambut", hatColor: "#3a2a1a", expr: "datar", walk: f * 0.2 + i, blink: blink(20 + i) }} position={[40 - i * 9 - (f - B.l2) * 0.045 * (i % 2 ? -1 : 1), 0.12, i % 2 ? 8.4 : -8.9]} rotY={i % 2 ? Math.PI / 2 : -Math.PI / 2} />
      ))}

      {!hide.includes("post") && <CinePost
        look={{
          exposure: mood.exposure,
          env: 0.55,
          envMap: env,
          ao: 1.6,
          aoRadius: 1.1,
          bloom: 0.3,
          dof: { focus: cam.look, range: cam.fov < 28 ? 2.6 : cam.fov > 39 ? 30 : 9, blur: cam.fov < 28 ? 4.4 : 2.4 },
          vignette: { offset: 0.32, darkness: 0.4 },
          grade: mood.grade,
          blur: blurPrev,
        }}
      />}
    </>
  );
};

const SUBS = buildSubs(T, ["remot", "empat", "anjlok", "mainan", "penumpang"]);

export const TremLodz: React.FC<{ withAudio?: boolean; hide?: string }> = ({ withAudio = true, hide = "" }) => {
  const fv = useCurrentFrame();
  const f = toDesign(fv);
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 38, near: 0.05, far: 1400, position: [-30, 1.2, -4.5] }} gl={{ antialias: false }}>
        <Adegan f={f} fv={fv} hide={hide} />
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile("audio/trem_lodz.wav")} />}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- pratinjau: frame desain terpilih */
export const TREM_PICKS = [20, 40, 110, 190, 300, 365, 420, 520, 575, 600, 650, 755, 860, 920, 980, 1050, 1090, 1200];
const toVideo = (d: number) => {
  const A = T.anchors;
  for (let i = 1; i < A.length; i++) if (d <= A[i][0]) return Math.round(A[i - 1][1] + ((d - A[i - 1][0]) / Math.max(1, A[i][0] - A[i - 1][0])) * (A[i][1] - A[i - 1][1]));
  return A[A.length - 1][1];
};
const Gate: React.FC<{ v: number; children: React.ReactNode }> = ({ v, children }) => (useCurrentFrame() === v ? <>{children}</> : null);
export const PratinjauTremLodz: React.FC = () => (
  <AbsoluteFill>
    {TREM_PICKS.map((d, i) => {
      const v = toVideo(d);
      return (
        <Sequence key={i} from={i - v} durationInFrames={TREM_LODZ_FRAMES + 2} layout="none">
          <Gate v={v}><TremLodz withAudio={false} /></Gate>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
