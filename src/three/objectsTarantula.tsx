/** Benda 3D "3.000 Tarantula": tarantula berbulu, kaus kaki gulung, koper terbuka berisi kaus kaki. */
import React, { useMemo } from "react";
import * as THREE from "three";

type Vec3 = [number, number, number];
const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const INK = new THREE.MeshBasicMaterial({ color: "#1a120e", side: THREE.BackSide });
const Inked: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; pos?: Vec3; rot?: Vec3; s?: number | Vec3; ink?: number }> = ({ geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], s = 1, ink = 0.1 }) => (
  <group position={pos} rotation={rot} scale={s}>
    <mesh geometry={geo} material={mat} castShadow />
    <mesh geometry={geo} material={INK} scale={1 + ink} />
  </group>
);

/** tarantula: badan dua bulatan berbulu + 8 kaki bersendi; walk 0..1 = fase langkah; col = warna (spesies beda) */
export const Tarantula: React.FC<{ s?: number; walk?: number; col?: string; band?: string }> = ({ s = 1, walk = 0, col = "#4a3222", band = "#c86a2a" }) => {
  const g = useMemo(() => ({ ab: new THREE.SphereGeometry(0.05, 12, 10), th: new THREE.SphereGeometry(0.035, 12, 10), seg: new THREE.CylinderGeometry(0.008, 0.007, 0.06, 6), eye: new THREE.SphereGeometry(0.006, 6, 6) }), []);
  const m = useMemo(() => ({ body: std(col, { roughness: 1 }), band: std(band, { roughness: 1 }), eye: new THREE.MeshBasicMaterial({ color: "#f4f0e8" }) }), [col, band]);
  const seg = (p0: THREE.Vector3, p1: THREE.Vector3, mat: THREE.Material, key: string) => {
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const dir = p1.clone().sub(p0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return (
      <group key={key} position={mid} quaternion={q}>
        <mesh material={mat} castShadow><cylinderGeometry args={[0.009, 0.007, dir.length(), 6]} /></mesh>
        <mesh material={INK} scale={[1.5, 1.02, 1.5]}><cylinderGeometry args={[0.009, 0.007, dir.length(), 6]} /></mesh>
      </group>
    );
  };
  const legs: React.ReactNode[] = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 4; i++) {
      const sw = Math.sin(walk * Math.PI * 2 + i * 1.3 + (side > 0 ? Math.PI : 0));
      const ang = (-0.75 + i * 0.5) + sw * 0.22; // arah kaki di bidang datar (0 = ke samping)
      const lift = Math.max(0, sw) * 0.02;
      const hip = new THREE.Vector3(0.03 - i * 0.015, 0.035, side * 0.022);
      const dirX = Math.sin(ang) * (i < 2 ? 1 : -0.4);
      const out = new THREE.Vector3(dirX, 0, side * Math.cos(ang)).normalize();
      const knee = hip.clone().add(out.clone().multiplyScalar(0.06)).add(new THREE.Vector3(0, 0.045 + lift, 0));
      const foot = hip.clone().add(out.clone().multiplyScalar(0.13)).add(new THREE.Vector3(0, -0.035 + lift, 0));
      legs.push(seg(hip, knee, m.body, `a${side}${i}`), seg(knee, foot, i % 2 ? m.band : m.body, `b${side}${i}`));
    }
  }
  return (
    <group scale={s}>
      <Inked geo={g.ab} mat={m.body} pos={[-0.055, 0.04, 0]} s={[1.2, 1, 1]} />
      <Inked geo={g.th} mat={m.body} pos={[0.02, 0.035, 0]} />
      <mesh geometry={g.eye} material={m.eye} position={[0.05, 0.05, 0.012]} />
      <mesh geometry={g.eye} material={m.eye} position={[0.05, 0.05, -0.012]} />
      {legs}
    </group>
  );
};

/** kaus kaki digulung (bisa "bergerak" sendiri: wiggle 0..1) */
export const Sock: React.FC<{ s?: number; col?: string; wiggle?: number }> = ({ s = 1, col = "#ece8e0", wiggle = 0 }) => {
  const g = useMemo(() => new THREE.CapsuleGeometry(0.045, 0.12, 6, 12), []);
  const m = useMemo(() => std(col, { roughness: 1 }), [col]);
  return <Inked geo={g} mat={m} s={s} rot={[Math.PI / 2 + Math.sin(wiggle * 20) * 0.15 * (wiggle > 0 ? 1 : 0), 0, Math.cos(wiggle * 17) * 0.1]} />;
};

/** koper terbuka (tutup berengsel di belakang) berisi kaus kaki; open 0..1 */
export const OpenSuitcase: React.FC<{ s?: number; open?: number; col?: string; socks?: number }> = ({ s = 1, open = 1, col = "#b8302a", socks = 12 }) => {
  const g = useMemo(() => ({ base: new THREE.BoxGeometry(0.7, 0.18, 0.5), lid: new THREE.BoxGeometry(0.7, 0.06, 0.5), inner: new THREE.BoxGeometry(0.64, 0.02, 0.44) }), []);
  const m = useMemo(() => ({ shell: std(col, { roughness: 0.4 }), lining: std("#5a1e1e", { roughness: 1 }) }), [col]);
  const cols = ["#ece8e0", "#8a8a8a", "#c8a040", "#ece8e0", "#5a6a8a"];
  return (
    <group scale={s}>
      <Inked geo={g.base} mat={m.shell} pos={[0, 0.09, 0]} ink={0.03} />
      <mesh geometry={g.inner} material={m.lining} position={[0, 0.17, 0]} />
      <group position={[0, 0.18, -0.25]} rotation={[-open * 1.9, 0, 0]}>
        <Inked geo={g.lid} mat={m.shell} pos={[0, 0.03, 0.25]} ink={0.03} />
      </group>
      {Array.from({ length: socks }).map((_, i) => (
        <group key={i} position={[-0.24 + (i % 4) * 0.16, 0.2, -0.15 + Math.floor(i / 4) * 0.14]} rotation={[0, (i * 0.7) % 1.2, 0]}>
          <Sock col={cols[i % cols.length]} s={0.9} />
        </group>
      ))}
    </group>
  );
};

/** gerombolan tarantula menyebar dari satu titik (k 0..1 = seberapa jauh menyebar), posisi deterministik */
export const Swarm: React.FC<{ n: number; k: number; radius: number; t: number; seed?: number; s?: number }> = ({ n, k, radius, t, seed = 1, s = 1 }) => {
  const items = [];
  const cols = ["#4a3222", "#2a2420", "#6a3a2a", "#3a3a5a", "#5a2a1a"];
  for (let i = 0; i < n; i++) {
    const a = ((i * 137.508 + seed * 23) % 360) * (Math.PI / 180);
    const d = radius * Math.sqrt(((i * 7919 + seed) % 1000) / 1000) * k;
    items.push(
      <group key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d]} rotation={[0, -a, 0]}>
        <Tarantula s={s * (0.8 + ((i * 31) % 10) / 25)} walk={t * 3 + i * 0.37} col={cols[i % cols.length]} />
      </group>,
    );
  }
  return <group>{items}</group>;
};
