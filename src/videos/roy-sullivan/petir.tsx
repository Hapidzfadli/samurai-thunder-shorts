/* ================================================================== */
/* EFEK PETIR untuk "DIA TERSAMBAR PETIR 7 KALI"                       */
/* - <Petir>: sambaran bercabang (deterministik per seed), berkedip    */
/*   3 kali, cahaya titik di target, glow bloom (toneMapped=false).    */
/* - flashAt(): kekuatan kilat 0..1 untuk mencerahkan langit/cahaya.   */
/* - <ApiKepala>, <Asap>, <Siraman>, <Percikan>: api rambut, asap,     */
/*   air dari kaleng, percikan listrik.                                */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { getSoftPuffTex } from "../../engine";
import type { Vec3 } from "../../engine";

const rnd = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);

/** pola kedip sambaran: nyala-padam-nyala-redup (frame relatif terhadap awal sambaran @60 fps) */
export const boltOn = (t: number): number => {
  if (t < 0 || t > 26) return 0;
  if (t < 5) return 1;
  if (t < 8) return 0.15;
  if (t < 13) return 1;
  if (t < 16) return 0.2;
  return Math.max(0, 0.8 * (1 - (t - 16) / 10));
};
/** kilat langit total dari daftar frame sambaran */
export const flashAt = (f: number, strikes: number[]): number => strikes.reduce((m, s) => Math.max(m, boltOn(f - s)), 0);

/** jalur zig-zag dari a ke b (perpindahan titik tengah rekursif) */
const zigzag = (a: Vec3, b: Vec3, seed: number, depth: number, amp: number): Vec3[] => {
  let pts: Vec3[] = [a, b];
  for (let d = 0; d < depth; d++) {
    const nx: Vec3[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      const L = len(sub(q, p));
      const m: Vec3 = [(p[0] + q[0]) / 2 + (rnd(seed + d * 31 + i, 1) - 0.5) * L * amp, (p[1] + q[1]) / 2 + (rnd(seed + d * 31 + i, 2) - 0.5) * L * amp * 0.25, (p[2] + q[2]) / 2 + (rnd(seed + d * 31 + i, 3) - 0.5) * L * amp];
      nx.push(m, q);
    }
    pts = nx;
  }
  return pts;
};

const Seg: React.FC<{ a: Vec3; b: Vec3; r: number; mat: THREE.Material }> = ({ a, b, r, mat }) => {
  const { pos, quat, L } = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return { pos: A.clone().add(B).multiplyScalar(0.5), quat: q, L: d.length() };
  }, [a, b]);
  return <mesh position={pos} quaternion={quat} material={mat}><cylinderGeometry args={[r, r, L, 5, 1, true]} /></mesh>;
};

/** Sambaran petir dari langit (`from`) ke `to`, mulai frame `start` */
export const Petir: React.FC<{ f: number; start: number; to: Vec3; from?: Vec3; seed?: number; thick?: number; light?: number }> = ({ f, start, to, from, seed = 1, thick = 1, light = 1 }) => {
  const k = boltOn(f - start);
  const src: Vec3 = from ?? [to[0] + (rnd(seed, 9) - 0.5) * 14, to[1] + 40, to[2] - 10 - rnd(seed, 8) * 10];
  const main = useMemo(() => zigzag(src, to, seed, 6, 0.42), [seed, ...src, ...to]); // eslint-disable-line react-hooks/exhaustive-deps
  const branches = useMemo(() => [0.2, 0.38, 0.55].map((u, i) => {
    const s = main[Math.floor(u * (main.length - 1))];
    const e: Vec3 = [s[0] + (rnd(seed, 20 + i) - 0.5) * 12, s[1] - 5 - rnd(seed, 30 + i) * 8, s[2] + (rnd(seed, 40 + i) - 0.5) * 8];
    return zigzag(s, e, seed * 7 + i, 4, 0.5);
  }), [main, seed]);
  const core = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.5, 7), toneMapped: false }), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 4.5), transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), []);
  if (k <= 0.01) return null;
  core.color.setRGB(5 * k, 5.5 * k, 7 * k);
  glow.opacity = 0.35 * k;
  const segs = (pts: Vec3[], r: number) => pts.slice(0, -1).map((p, i) => (
    <React.Fragment key={i}>
      <Seg a={p} b={pts[i + 1]} r={r * thick} mat={core} />
      <Seg a={p} b={pts[i + 1]} r={r * 4.5 * thick} mat={glow} />
    </React.Fragment>
  ));
  return (
    <group>
      {segs(main, 0.07)}
      {k > 0.5 && branches.map((b, i) => <group key={i}>{segs(b, 0.035)}</group>)}
      <pointLight position={[to[0], to[1] + 1.5, to[2]]} intensity={900 * k * light} distance={40} decay={2} color="#cfd8ff" />
      <mesh position={to}><sphereGeometry args={[0.22 * thick, 16, 12]} /><meshBasicMaterial color={new THREE.Color(4 * k, 4 * k, 6 * k)} toneMapped={false} transparent opacity={0.8} depthWrite={false} /></mesh>
    </group>
  );
};

/** sprite puff lembut (api / asap / uap) */
const Puff: React.FC<{ p: Vec3; s: number; color: THREE.Color | string; opacity: number; additive?: boolean }> = ({ p, s, color, opacity, additive }) => {
  const tex = useMemo(() => getSoftPuffTex(), []);
  return (
    <sprite position={p} scale={[s, s, s]}>
      <spriteMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} toneMapped={!additive} blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} />
    </sprite>
  );
};

/** api kecil berkobar di atas kepala/rambut; `k` 0..1 kekuatan */
export const ApiKepala: React.FC<{ at: Vec3; f: number; k: number; size?: number }> = ({ at, f, k, size = 0.35 }) => {
  if (k <= 0.02) return null;
  const col = (i: number) => (i % 3 === 0 ? new THREE.Color(1.5, 0.62, 0.12) : i % 3 === 1 ? new THREE.Color(1.3, 0.35, 0.06) : new THREE.Color(1.7, 1.15, 0.35));
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const t = ((f * 0.035 + i * 0.137) % 1);
        const x = (rnd(i, 1) - 0.5) * size * 2.2 + Math.sin(f * 0.21 + i * 1.7) * 0.05;
        const z = (rnd(i, 2) - 0.5) * size * 0.4;
        return <Puff key={i} p={[at[0] + x * (1 - t * 0.6), at[1] + t * size * 1.5, at[2] + z]} s={size * (0.9 - 0.6 * t) * k * (0.8 + 0.4 * rnd(i, 3))} color={col(i)} opacity={(1 - t) * 0.6 * k} additive />;
      })}
      <pointLight position={[at[0], at[1] + size, at[2] + 0.4]} intensity={34 * k * (0.8 + 0.12 * Math.sin(f * 0.9) + 0.08 * Math.sin(f * 2.3))} distance={8} decay={2} color="#ff9a40" />
    </group>
  );
};

/** asap abu naik (rambut/sepatu gosong) */
export const Asap: React.FC<{ at: Vec3; f: number; k: number; size?: number; n?: number }> = ({ at, f, k, size = 0.4, n = 10 }) => {
  if (k <= 0.02) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const t = ((f * 0.012 + i / n) % 1);
        const tb = Math.sin(f * 0.05 + i * 1.9) * 0.25 * t + Math.sin(f * 0.11 + i * 3.1) * 0.1 * t;
        const op = 0.5 * Math.min(1, t * 5) * (1 - t) ** 1.4 * k;
        return <Puff key={i} p={[at[0] + (rnd(i, 5) - 0.5) * size + t * t * 1.1 + tb, at[1] + t * size * 4, at[2] + (rnd(i, 6) - 0.5) * size * 0.5 + tb * 0.5]} s={size * (0.5 + 2.2 * t)} color={t < 0.3 ? "#4e4a48" : "#7a7774"} opacity={op} />;
      })}
    </group>
  );
};

/** aliran air dari mulut kaleng (`from`) jatuh ke `to` + cipratan */
export const Siraman: React.FC<{ from: Vec3; to: Vec3; f: number; k: number }> = ({ from, to, f, k }) => {
  if (k <= 0.02) return null;
  return (
    <group>
      {Array.from({ length: 26 }, (_, i) => {
        const t = ((f * 0.06 + i / 26) % 1);
        const p: Vec3 = [from[0] + (to[0] - from[0]) * t + (rnd(i, 1) - 0.5) * 0.06, from[1] + (to[1] - from[1]) * t - 0.25 * Math.sin(Math.PI * t) * -1, from[2] + (to[2] - from[2]) * t];
        return <mesh key={i} position={p} scale={[0.045, 0.09, 0.045]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#4aa0f0" transparent opacity={0.75 * k} /></mesh>;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const t = ((f * 0.05 + i / 12) % 1);
        const a = rnd(i, 4) * Math.PI * 2;
        return <mesh key={`c${i}`} position={[to[0] + Math.cos(a) * t * 0.45, to[1] + 0.35 * t - 0.9 * t * t, to[2] + Math.sin(a) * t * 0.2]}><sphereGeometry args={[0.025, 6, 5]} /><meshStandardMaterial color="#dff3ff" transparent opacity={(1 - t) * k} /></mesh>;
      })}
      <Puff p={[to[0], to[1] + 0.25, to[2] + 0.1]} s={0.9} color="#f2f6fa" opacity={0.35 * k} />
    </group>
  );
};

/** percikan listrik biru-putih di satu titik (lompatan dari trafo, dsb.) */
export const Percikan: React.FC<{ at: Vec3; f: number; start: number; dur?: number }> = ({ at, f, start, dur = 30 }) => {
  const t = (f - start) / dur;
  if (t < 0 || t > 1) return null;
  return (
    <group>
      {Array.from({ length: 22 }, (_, i) => {
        const a = rnd(i, 7) * Math.PI * 2, e = rnd(i, 8) * 1.2 - 0.2, sp = 1.5 + rnd(i, 9) * 2.5;
        const p: Vec3 = [at[0] + Math.cos(a) * Math.cos(e) * sp * t, at[1] + Math.sin(e) * sp * t - 3 * t * t, at[2] + Math.sin(a) * Math.cos(e) * sp * t * 0.5];
        return <mesh key={i} position={p}><sphereGeometry args={[0.03, 6, 5]} /><meshBasicMaterial color={new THREE.Color(3, 3.4, 5)} toneMapped={false} transparent opacity={1 - t} /></mesh>;
      })}
    </group>
  );
};

/** arus listrik merayap di sekujur tubuh (busur kecil berganti tiap 2 frame) + cahaya biru berkedip */
export const ArusTubuh: React.FC<{ at: Vec3; h: number; f: number; k: number }> = ({ at, h, f, k }) => {
  const core = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4.6, 7), toneMapped: false }), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 1.2, 4.5), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), []);
  if (k <= 0.02) return null;
  const s = Math.floor(f / 2);
  const arcs = Array.from({ length: 9 }, (_, i) => {
    const a1 = rnd(s, i * 3) * Math.PI * 2, a2 = a1 + (rnd(s, i * 3 + 1) - 0.5) * 2.8;
    const y1 = 0.1 + rnd(s, i * 5 + 2) * h, y2 = Math.min(h + 0.2, Math.max(0.05, y1 + (rnd(s, i * 7 + 3) - 0.4) * 1.0));
    const r1 = 0.32 + rnd(s, i + 40) * 0.3, r2 = 0.32 + rnd(s, i + 50) * 0.3;
    const p1: Vec3 = [at[0] + Math.cos(a1) * r1, at[1] + y1, at[2] + Math.sin(a1) * r1 * 0.6];
    const p2: Vec3 = [at[0] + Math.cos(a2) * r2, at[1] + y2, at[2] + Math.sin(a2) * r2 * 0.6];
    return zigzag(p1, p2, s * 13 + i, 3, 0.7);
  });
  const fl = 0.6 + 0.4 * rnd(s, 99);
  return (
    <group>
      {arcs.map((pts, j) => pts.slice(0, -1).map((p, i) => (
        <React.Fragment key={`${j}-${i}`}>
          <Seg a={p} b={pts[i + 1]} r={0.013} mat={core} />
          <Seg a={p} b={pts[i + 1]} r={0.055} mat={glow} />
        </React.Fragment>
      )))}
      <pointLight position={[at[0], at[1] + h * 0.6, at[2] + 0.6]} intensity={60 * k * fl} distance={7} color="#7fb4ff" />
    </group>
  );
};

/** gelombang kejut cincin di tanah saat petir menghantam + bekas hangus */
export const Gelombang: React.FC<{ at: Vec3; f: number; start: number }> = ({ at, f, start }) => {
  const t = (f - start) / 26;
  if (t < 0) return null;
  return (
    <group position={[at[0], at[1] + 0.03, at[2]]}>
      {t < 1 && [0, 0.18].map((d, i) => { const u = Math.max(0, t - d); return (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} scale={0.3 + u * 5.5}>
          <ringGeometry args={[0.85, 1, 48]} />
          <meshBasicMaterial color={new THREE.Color(2.4, 2.8, 4.5)} toneMapped={false} transparent opacity={(1 - u) * 0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ); })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={1.1}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#14100c" transparent opacity={0.55 * Math.min(1, t * 3)} depthWrite={false} />
      </mesh>
    </group>
  );
};
