/** Benda 3D "Lomba Punya Anak": gulungan wasiat, gerobak bayi, bayi, palu, amplop uang, tumpukan akta. */
import React, { useMemo } from "react";
import * as THREE from "three";

type Vec3 = [number, number, number];
const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const INK = new THREE.MeshBasicMaterial({ color: "#1a120e", side: THREE.BackSide });
const Inked: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; pos?: Vec3; rot?: Vec3; s?: number | Vec3; ink?: number }> = ({ geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], s = 1, ink = 0.08 }) => (
  <group position={pos} rotation={rot} scale={s}>
    <mesh geometry={geo} material={mat} castShadow />
    <mesh geometry={geo} material={INK} scale={1 + ink} />
  </group>
);

/** gulungan wasiat; open 0..1 = seberapa terurai ke bawah */
export const Scroll: React.FC<{ s?: number; open?: number }> = ({ s = 1, open = 0 }) => {
  const g = useMemo(() => ({ roll: new THREE.CylinderGeometry(0.035, 0.035, 0.42, 14), sheet: new THREE.BoxGeometry(0.36, 0.01, 0.5), seal: new THREE.CylinderGeometry(0.04, 0.04, 0.012, 14) }), []);
  const m = useMemo(() => ({ paper: std("#efe3c0", { roughness: 0.95 }), wax: std("#9a1c20", { roughness: 0.4 }), ribbon: std("#7a1a22") }), []);
  return (
    <group scale={s}>
      <Inked geo={g.roll} mat={m.paper} rot={[0, 0, Math.PI / 2]} ink={0.12} />
      {open > 0 && <mesh geometry={g.sheet} material={m.paper} position={[0, -0.25 * open, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, open]} />}
      <mesh geometry={g.seal} material={m.wax} position={[0, 0.034, 0]} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
};

/** bayi terbungkus popok: kepala besar + badan bulat */
export const Baby: React.FC<{ s?: number; col?: string; sleep?: number }> = ({ s = 1, col = "#f6f4ee", sleep = 0 }) => {
  const g = useMemo(() => ({ head: new THREE.SphereGeometry(0.1, 16, 12), body: new THREE.SphereGeometry(0.11, 14, 10), eye: new THREE.SphereGeometry(0.012, 8, 8) }), []);
  const m = useMemo(() => ({ skin: std("#f4d4b4"), wrap: std(col, { roughness: 1 }), eye: new THREE.MeshBasicMaterial({ color: "#2a1a10" }), cheek: std("#f0a090") }), [col]);
  return (
    <group scale={s}>
      <Inked geo={g.body} mat={m.wrap} pos={[0, 0, -0.06]} s={[1, 0.8, 1.5]} ink={0.1} />
      <Inked geo={g.head} mat={m.skin} pos={[0, 0.05, 0.1]} ink={0.1} />
      <mesh geometry={g.eye} material={m.eye} position={[-0.035, 0.07, 0.185]} scale={[1, sleep > 0.5 ? 0.2 : 1, 1]} />
      <mesh geometry={g.eye} material={m.eye} position={[0.035, 0.07, 0.185]} scale={[1, sleep > 0.5 ? 0.2 : 1, 1]} />
      <mesh geometry={g.eye} material={m.cheek} position={[-0.06, 0.03, 0.175]} scale={[1.6, 1, 0.5]} />
      <mesh geometry={g.eye} material={m.cheek} position={[0.06, 0.03, 0.175]} scale={[1.6, 1, 0.5]} />
    </group>
  );
};

/** gerobak bayi (badan, tudung, roda, gagang) berisi bayi; push 0..1 = roda berputar */
export const Pram: React.FC<{ s?: number; col?: string; roll?: number; baby?: boolean }> = ({ s = 1, col = "#22222a", roll = 0, baby = true }) => {
  const g = useMemo(() => ({ body: new THREE.BoxGeometry(0.62, 0.3, 1.0), hood: new THREE.SphereGeometry(0.31, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), wheel: new THREE.CylinderGeometry(0.17, 0.17, 0.04, 16), bar: new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6) }), []);
  const m = useMemo(() => ({ body: std(col, { roughness: 0.4, metalness: 0.2 }), wheel: std("#18181a"), chrome: std("#d0d4d8", { metalness: 0.9, roughness: 0.2 }), pad: std("#f6f4ee", { roughness: 1 }) }), [col]);
  return (
    <group scale={s}>
      <Inked geo={g.body} mat={m.body} pos={[0, 0.45, 0]} ink={0.04} />
      <mesh material={m.pad} position={[0, 0.62, 0]}><boxGeometry args={[0.52, 0.04, 0.9]} /></mesh>
      <Inked geo={g.hood} mat={m.body} pos={[0, 0.6, 0.28]} rot={[0, 0, 0]} s={[1, 1.1, 1]} ink={0.05} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
        <group key={`${sx}${sz}`} position={[sx * 0.35, 0.17, sz * 0.36]} rotation={[0, 0, Math.PI / 2]}>
          <Inked geo={g.wheel} mat={m.wheel} rot={[0, roll * 6.283 * (sz > 0 ? 1 : 1), 0]} ink={0.1} />
        </group>
      )))}
      {[-1, 1].map((sx) => <mesh key={sx} geometry={g.bar} material={m.chrome} position={[sx * 0.26, 0.9, -0.55]} rotation={[0.9, 0, 0]} />)}
      {baby && <group position={[0, 0.74, 0.18]}><Baby s={1.0} sleep={0} /></group>}
    </group>
  );
};

/** palu hakim */
export const Gavel: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ head: new THREE.CylinderGeometry(0.05, 0.05, 0.16, 12), grip: new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8) }), []);
  const m = useMemo(() => std("#5a3a22", { roughness: 0.6 }), []);
  return (
    <group scale={s}>
      <Inked geo={g.head} mat={m} pos={[0, 0.14, 0]} rot={[0, 0, Math.PI / 2]} ink={0.12} />
      <Inked geo={g.grip} mat={m} pos={[0, 0, 0]} ink={0.15} />
    </group>
  );
};

/** amplop berisi lembaran uang */
export const MoneyEnvelope: React.FC<{ s?: number; bills?: number }> = ({ s = 1, bills = 4 }) => {
  const g = useMemo(() => ({ env: new THREE.BoxGeometry(0.34, 0.02, 0.22), bill: new THREE.BoxGeometry(0.28, 0.006, 0.12) }), []);
  const m = useMemo(() => ({ env: std("#e8d8a8", { roughness: 0.9 }), bill: std("#7aa06a", { roughness: 0.8 }) }), []);
  return (
    <group scale={s}>
      <Inked geo={g.env} mat={m.env} ink={0.1} />
      {Array.from({ length: bills }).map((_, i) => <mesh key={i} geometry={g.bill} material={m.bill} position={[0.02 * (i % 2), 0.02 + i * 0.008, -0.04 + 0.01 * i]} rotation={[0, 0.08 * (i - 1.5), 0]} />)}
    </group>
  );
};

/** tumpukan akta lahir */
export const CertStack: React.FC<{ s?: number; n?: number }> = ({ s = 1, n = 7 }) => {
  const g = useMemo(() => new THREE.BoxGeometry(0.34, 0.012, 0.46), []);
  const m = useMemo(() => std("#f2ecdc", { roughness: 0.95 }), []);
  return <group scale={s}>{Array.from({ length: n }).map((_, i) => <mesh key={i} geometry={g} material={m} position={[0.012 * Math.sin(i * 2.1), i * 0.013, 0.01 * Math.cos(i * 1.7)]} rotation={[0, 0.09 * Math.sin(i * 1.3), 0]} castShadow />)}</group>;
};

/** bayi tegak digendong (wajah ke +z): kepala berbonet di atas, badan terbedung kain berwarna */
export const BabyUp: React.FC<{ s?: number; wrap?: string; cap?: string }> = ({ s = 1, wrap = "#f4c8d0", cap = "#f0a0b0" }) => {
  const g = useMemo(() => ({ head: new THREE.SphereGeometry(0.12, 16, 12), body: new THREE.SphereGeometry(0.12, 14, 12), bonnet: new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), eye: new THREE.SphereGeometry(0.014, 8, 8) }), []);
  const m = useMemo(() => ({ skin: std("#f4d4b4"), wrap: std(wrap, { roughness: 1 }), cap: std(cap, { roughness: 1 }), eye: new THREE.MeshBasicMaterial({ color: "#2a1a10" }), cheek: std("#f08a80") }), [wrap, cap]);
  return (
    <group scale={s}>
      <Inked geo={g.body} mat={m.wrap} pos={[0, -0.13, 0]} s={[1.05, 1.35, 1.0]} ink={0.1} />
      <Inked geo={g.head} mat={m.skin} pos={[0, 0.1, 0.01]} ink={0.1} />
      <mesh geometry={g.bonnet} material={m.cap} position={[0, 0.115, 0.0]} rotation={[0.25, 0, 0]} />
      <mesh geometry={g.eye} material={m.eye} position={[-0.04, 0.1, 0.115]} />
      <mesh geometry={g.eye} material={m.eye} position={[0.04, 0.1, 0.115]} />
      <mesh geometry={g.eye} material={m.cheek} position={[-0.07, 0.06, 0.1]} scale={[1.6, 1, 0.5]} />
      <mesh geometry={g.eye} material={m.cheek} position={[0.07, 0.06, 0.1]} scale={[1.6, 1, 0.5]} />
    </group>
  );
};
