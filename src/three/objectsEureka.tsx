/** Benda 3D "EUREKA!": dipegang lewat BlobInHand, bisa berpindah tangan. Titik (0,0,0) = bagian yang digenggam. */
import React, { useMemo } from "react";
import * as THREE from "three";

type Vec3 = [number, number, number];
const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const INK = new THREE.MeshBasicMaterial({ color: "#2a1a14", side: THREE.BackSide });
const Inked: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; pos?: Vec3; rot?: Vec3; s?: number | Vec3; ink?: number }> = ({ geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], s = 1, ink = 0.08 }) => (
  <group position={pos} rotation={rot} scale={s}>
    <mesh geometry={geo} material={mat} castShadow />
    <mesh geometry={geo} material={INK} scale={1 + ink} />
  </group>
);
const GOLD = () => std("#e0b040", { metalness: 0.85, roughness: 0.28, emissive: "#3a2a00", emissiveIntensity: 0.3 });

/** mahkota daun salam emas (persembahan); digenggam di sisi lingkaran */
export const Crown: React.FC<{ s?: number; silver?: number }> = ({ s = 1, silver = 0 }) => {
  const g = useMemo(() => ({ ring: new THREE.TorusGeometry(0.11, 0.012, 8, 28), leaf: new THREE.SphereGeometry(0.03, 8, 6) }), []);
  const m = useMemo(() => ({ gold: GOLD(), pale: std("#d8cca0", { metalness: 0.8, roughness: 0.3 }) }), []);
  const leaves = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    leaves.push(<mesh key={i} geometry={g.leaf} material={i % 5 === 0 && silver > 0 ? m.pale : m.gold} position={[Math.cos(a) * 0.115, 0.012, Math.sin(a) * 0.115]} rotation={[0.4, -a, 0.6]} scale={[0.5, 0.25, 1.2]} />);
  }
  return (
    <group scale={s} position={[0.11 * s, 0, 0]}>
      <Inked geo={g.ring} mat={m.gold} rot={[Math.PI / 2, 0, 0]} ink={0.15} />
      {leaves}
    </group>
  );
};

export const GoldBar: React.FC<{ s?: number; silver?: boolean }> = ({ s = 1, silver = false }) => {
  const g = useMemo(() => new THREE.BoxGeometry(0.16, 0.05, 0.07), []);
  const m = useMemo(() => (silver ? std("#c8ccd2", { metalness: 0.9, roughness: 0.25 }) : GOLD()), [silver]);
  return <Inked geo={g} mat={m} s={s} pos={[0, 0.02, 0]} />;
};

/** karung kulit berisi emas (diikat tali); digenggam di ikatan atas */
export const GoldSack: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ bag: new THREE.SphereGeometry(0.13, 14, 10), tie: new THREE.CylinderGeometry(0.03, 0.05, 0.06, 10), bar: new THREE.BoxGeometry(0.08, 0.03, 0.04) }), []);
  const m = useMemo(() => ({ bag: std("#8a5a32", { roughness: 0.9 }), tie: std("#c8a060"), gold: GOLD() }), []);
  return (
    <group scale={s}>
      <Inked geo={g.bag} mat={m.bag} pos={[0, -0.12, 0]} s={[1, 1.05, 0.9]} />
      <Inked geo={g.tie} mat={m.tie} pos={[0, 0.0, 0]} />
      <mesh geometry={g.bar} material={m.gold} position={[0.04, 0.02, 0.03]} rotation={[0, 0.4, 0.5]} />
    </group>
  );
};

export const Hammer: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ h: new THREE.CylinderGeometry(0.012, 0.014, 0.26, 8), head: new THREE.BoxGeometry(0.1, 0.05, 0.05) }), []);
  const m = useMemo(() => ({ wood: std("#6a4426", { roughness: 0.9 }), iron: std("#3a3a40", { metalness: 0.6, roughness: 0.4 }) }), []);
  return (
    <group scale={s}>
      <Inked geo={g.h} mat={m.wood} pos={[0, 0.08, 0]} />
      <Inked geo={g.head} mat={m.iron} pos={[0, 0.21, 0]} />
    </group>
  );
};

/** kendi air terakota; digenggam di pegangan, mulut condong (tilt 0..1 = menuang) */
export const Jug: React.FC<{ s?: number; tilt?: number; pour?: boolean }> = ({ s = 1, tilt = 0, pour = false }) => {
  const g = useMemo(() => ({ body: new THREE.SphereGeometry(0.11, 14, 10), neck: new THREE.CylinderGeometry(0.035, 0.05, 0.08, 10), water: new THREE.CylinderGeometry(0.012, 0.03, 0.5, 8) }), []);
  const m = useMemo(() => ({ clay: std("#b8643a", { roughness: 0.85 }), water: std("#7ac0e8", { transparent: true, opacity: 0.8, roughness: 0.05 }) }), []);
  return (
    <group scale={s} rotation={[0, 0, -tilt * 1.6]}>
      <Inked geo={g.body} mat={m.clay} pos={[0.08, -0.04, 0]} s={[1, 1.2, 1]} />
      <Inked geo={g.neck} mat={m.clay} pos={[0.08, 0.12, 0]} />
      {pour && <mesh geometry={g.water} material={m.water} position={[0.3, 0.0, 0]} rotation={[0, 0, tilt * 1.6]} />}
    </group>
  );
};

/** handuk kain (dipegang di ujung, menjuntai) */
export const Towel: React.FC<{ s?: number; flap?: number }> = ({ s = 1, flap = 0 }) => {
  const g = useMemo(() => new THREE.BoxGeometry(0.34, 0.5, 0.012), []);
  const m = useMemo(() => std("#f2ece0", { roughness: 1 }), []);
  return <Inked geo={g} mat={m} s={s} pos={[0, -0.24, 0]} rot={[0, 0, flap]} ink={0.04} />;
};

/** tongkat gambar di pasir */
export const Stick: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => new THREE.CylinderGeometry(0.008, 0.01, 0.5, 6), []);
  const m = useMemo(() => std("#7a5232", { roughness: 0.9 }), []);
  return <Inked geo={g} mat={m} s={s} pos={[0, -0.18, 0]} rot={[0, 0, 0.6]} />;
};

/** air di bejana teriris (setengah silinder belakang + bidang irisan), level 0..1 */
export const CutWater: React.FC<{ r: number; h: number; level: number }> = ({ r, h, level }) => {
  const hh = Math.max(0.001, h * level);
  const m = useMemo(() => std("#5aa8d8", { roughness: 0.05, transparent: true, opacity: 0.85 }), []);
  const mf = useMemo(() => std("#3a88c0", { roughness: 0.1, transparent: true, opacity: 0.9 }), []);
  return (
    <group>
      <mesh material={m} position={[0, hh / 2, 0]}>
        <cylinderGeometry args={[r, r, hh, 32, 1, false, Math.PI / 2, Math.PI]} />
      </mesh>
      <mesh material={mf} position={[0, hh / 2, 0.001]}>
        <planeGeometry args={[r * 2, hh]} />
      </mesh>
      <mesh material={mf} position={[0, hh + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r, 32, 0, Math.PI]} />
      </mesh>
    </group>
  );
};

/** garis tinta tepi bejana teriris (setengah lingkaran atas/bawah + dua sisi irisan + sisi dalam gelap) */
export const VesselInk: React.FC<{ r: number; h: number }> = ({ r, h }) => {
  const ink = useMemo(() => new THREE.MeshBasicMaterial({ color: "#2a1a14" }), []);
  const inner = useMemo(() => std("#5a3a1a", { roughness: 0.7, metalness: 0.4, side: THREE.BackSide }), []);
  return (
    <group>
      <mesh material={inner} position={[0, h / 2, 0]}>
        <cylinderGeometry args={[r - 0.04, r - 0.04, h, 32, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      {[0, h].map((y) => (
        <mesh key={y} material={ink} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.014, 6, 32, Math.PI]} />
        </mesh>
      ))}
      {[-r, r, -(r - 0.05), r - 0.05].map((x, i) => (
        <mesh key={i} material={ink} position={[x, h / 2, 0]}>
          <cylinderGeometry args={[i < 2 ? 0.014 : 0.008, i < 2 ? 0.014 : 0.008, h, 6]} />
        </mesh>
      ))}
    </group>
  );
};

/** genangan air yang melebar di lantai (k 0..1) */
export const Puddle: React.FC<{ r: number; k: number }> = ({ r, k }) => {
  const m = useMemo(() => std("#5aa8d8", { roughness: 0.03, transparent: true, opacity: 0.75 }), []);
  if (k <= 0.001) return null;
  return (
    <mesh material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={[k, k * 0.8, 1]}>
      <circleGeometry args={[r, 40]} />
    </mesh>
  );
};

/** cipratan: butir air melompat parabola dari satu titik (t 0..1 = umur cipratan) */
export const Splash: React.FC<{ t: number; n?: number; size?: number; seed?: number }> = ({ t, n = 14, size = 1, seed = 1 }) => {
  const m = useMemo(() => std("#8ad0f0", { roughness: 0.05, transparent: true, opacity: 0.85 }), []);
  const g = useMemo(() => new THREE.SphereGeometry(0.035, 8, 6), []);
  if (t <= 0 || t >= 1) return null;
  const drops = [];
  for (let i = 0; i < n; i++) {
    const a = ((i * 137.5 + seed * 31) % 360) * (Math.PI / 180);
    const sp = (0.6 + ((i * 53 + seed) % 10) / 20) * size;
    const up = (1.4 + ((i * 29 + seed) % 7) / 6) * size;
    const x = Math.cos(a) * sp * t;
    const z = Math.sin(a) * sp * t * 0.6;
    const y = up * t - 2.6 * t * t * size;
    if (y < -0.05) continue;
    drops.push(<mesh key={i} geometry={g} material={m} position={[x, y, z]} scale={1 - t * 0.5} />);
  }
  return <group>{drops}</group>;
};
