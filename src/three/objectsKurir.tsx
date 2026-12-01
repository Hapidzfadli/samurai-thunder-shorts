/** Benda 3D "Kurir Paket Terakhir": paket, anjing galak, galon, karung bocor, lele, percikan. */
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

/** paket kardus berselotip + label; s = ukuran sisi (m) */
export const Paket: React.FC<{ s?: number }> = ({ s = 0.4 }) => {
  const g = useMemo(() => ({ box: new THREE.BoxGeometry(1, 1, 1), tape: new THREE.BoxGeometry(0.18, 1.01, 1.01), label: new THREE.BoxGeometry(0.4, 0.01, 0.3) }), []);
  const m = useMemo(() => ({ box: std("#c8a070", { roughness: 0.9 }), tape: std("#e8d8a8", { roughness: 0.5 }), label: std("#f6f2e8") }), []);
  return (
    <group scale={s}>
      <Inked geo={g.box} mat={m.box} ink={0.05} />
      <mesh geometry={g.tape} material={m.tape} />
      <mesh geometry={g.label} material={m.label} position={[-0.25, 0.505, 0.15]} />
    </group>
  );
};

/** anjing galak (hadap +x): run = fase lari, mouth 0..1, tail = kibasan */
export const Anjing: React.FC<{ s?: number; run?: number; mouth?: number; tail?: number; col?: string; angry?: number }> = ({ s = 1, run = 0, mouth = 0.3, tail = 0, col = "#8a6a44", angry = 1 }) => {
  const g = useMemo(() => ({ body: new THREE.CapsuleGeometry(0.2, 0.38, 6, 12), head: new THREE.SphereGeometry(0.21, 14, 12), snout: new THREE.BoxGeometry(0.22, 0.1, 0.12), leg: new THREE.CylinderGeometry(0.05, 0.04, 0.22, 8), ear: new THREE.ConeGeometry(0.09, 0.22, 8), tail: new THREE.CylinderGeometry(0.025, 0.015, 0.34, 6), eye: new THREE.SphereGeometry(0.022, 8, 8), tooth: new THREE.ConeGeometry(0.014, 0.04, 6) }), []);
  const m = useMemo(() => ({ fur: std(col, { roughness: 1 }), dark: std("#3a2a1a", { roughness: 1 }), eye: new THREE.MeshBasicMaterial({ color: "#fff6e0" }), pup: new THREE.MeshBasicMaterial({ color: "#1a0a0a" }), tooth: std("#fffaf0"), mouth: std("#8a2030") }), [col]);
  const leg = (x: number, z: number, ph: number) => {
    const a = Math.sin(run * Math.PI * 2 + ph) * 0.7;
    return <group key={`${x}${z}`} position={[x, 0.24, z]} rotation={[0, 0, a]}><Inked geo={g.leg} mat={m.fur} pos={[0, -0.11, 0]} ink={0.15} /></group>;
  };
  const bob = Math.abs(Math.sin(run * Math.PI * 2)) * 0.04;
  return (
    <group scale={s}>
      <group position={[0, bob, 0]}>
        <Inked geo={g.body} mat={m.fur} pos={[0, 0.4, 0]} rot={[0, 0, Math.PI / 2]} ink={0.08} />
        <Inked geo={g.head} mat={m.fur} pos={[0.4, 0.56, 0]} ink={0.09} />
        <Inked geo={g.snout} mat={m.dark} pos={[0.62, 0.58, 0]} ink={0.12} />
        <mesh geometry={g.snout} material={m.mouth} position={[0.6, 0.58 - 0.07 * mouth, 0]} scale={[0.9, mouth * 0.9, 0.8]} />
        {mouth > 0.2 && [-1, 1].map((sz) => <mesh key={sz} geometry={g.tooth} material={m.tooth} position={[0.68, 0.545, sz * 0.04]} rotation={[Math.PI, 0, 0]} />)}
        {[-1, 1].map((sz) => <Inked key={sz} geo={g.ear} mat={m.dark} pos={[0.4, 0.82, sz * 0.12]} rot={[sz * 0.4, 0, -0.2]} ink={0.12} />)}
        {[-1, 1].map((sz) => <group key={sz}><mesh geometry={g.eye} material={m.eye} position={[0.58, 0.68, sz * 0.09]} /><mesh geometry={g.eye} material={m.pup} position={[0.6, 0.68 - 0.004 * angry, sz * 0.09]} scale={0.6} /></group>)}
        <group position={[-0.34, 0.6, 0]} rotation={[0, 0, 0.9 + 0.3 * Math.sin(tail * 18)]}><Inked geo={g.tail} mat={m.fur} pos={[0, 0.15, 0]} ink={0.15} /></group>
        {leg(0.3, 0.1, 0)}{leg(0.3, -0.1, Math.PI)}{leg(-0.28, 0.1, Math.PI)}{leg(-0.28, -0.1, 0)}
      </group>
    </group>
  );
};

/** galon air (biru) — pegangan/leher di atas */
export const Galon: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ body: new THREE.CylinderGeometry(0.18, 0.18, 0.5, 16), neck: new THREE.CylinderGeometry(0.07, 0.1, 0.12, 12), cap: new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12) }), []);
  const m = useMemo(() => ({ jug: std("#4a8ac8", { roughness: 0.2, transparent: true, opacity: 0.92 }), cap: std("#2a5a9a") }), []);
  return (
    <group scale={s}>
      <Inked geo={g.body} mat={m.jug} pos={[0, 0.25, 0]} ink={0.06} />
      <Inked geo={g.neck} mat={m.jug} pos={[0, 0.56, 0]} ink={0.1} />
      <mesh geometry={g.cap} material={m.cap} position={[0, 0.64, 0]} />
    </group>
  );
};

/** karung beras bocor: spill 0..1 = beras berhamburan */
export const KarungBocor: React.FC<{ s?: number; spill?: number }> = ({ s = 1, spill = 0 }) => {
  const g = useMemo(() => ({ bag: new THREE.BoxGeometry(0.5, 0.6, 0.35), grain: new THREE.SphereGeometry(0.025, 6, 6) }), []);
  const m = useMemo(() => ({ bag: std("#e8e0c8", { roughness: 1 }), grain: std("#f4f0e4") }), []);
  return (
    <group scale={s}>
      <Inked geo={g.bag} mat={m.bag} pos={[0, 0.3, 0]} rot={[0, 0, spill * 0.9]} ink={0.06} />
      {Array.from({ length: 40 }).map((_, i) => {
        const a = ((i * 137.5) % 360) * (Math.PI / 180), d = (0.15 + ((i * 7) % 10) / 10 * 0.9) * spill;
        return <mesh key={i} geometry={g.grain} material={m.grain} position={[Math.cos(a) * d, 0.05 + 0.4 * Math.sin(spill * 3.14) * (1 - d) * (((i * 3) % 5) / 5), Math.sin(a) * d]} />;
      })}
    </group>
  );
};

/** ikan lele (hadap +x) */
export const Lele: React.FC<{ s?: number; wiggle?: number }> = ({ s = 1, wiggle = 0 }) => {
  const g = useMemo(() => ({ body: new THREE.SphereGeometry(0.2, 12, 10), tail: new THREE.ConeGeometry(0.1, 0.3, 8), whisker: new THREE.CylinderGeometry(0.004, 0.004, 0.25, 4), eye: new THREE.SphereGeometry(0.02, 8, 8) }), []);
  const m = useMemo(() => ({ fish: std("#3a3a40", { roughness: 0.4 }), eye: new THREE.MeshBasicMaterial({ color: "#fff6e0" }) }), []);
  return (
    <group scale={s} rotation={[0, Math.sin(wiggle * 6) * 0.2, 0]}>
      <Inked geo={g.body} mat={m.fish} s={[1.6, 0.6, 0.7]} ink={0.08} />
      <Inked geo={g.tail} mat={m.fish} pos={[-0.42, 0, 0]} rot={[0, 0, Math.PI / 2]} ink={0.1} />
      {[-1, 1].flatMap((sz) => [0, 1].map((k) => <mesh key={`${sz}${k}`} geometry={g.whisker} material={m.fish} position={[0.32, -0.02 + k * 0.05, sz * (0.1 + k * 0.04)]} rotation={[sz * 1.1, 0, 1.4]} />))}
      {[-1, 1].map((sz) => <mesh key={sz} geometry={g.eye} material={m.eye} position={[0.26, 0.06, sz * 0.1]} />)}
    </group>
  );
};

/** percikan air */
export const Splash: React.FC<{ k: number; s?: number }> = ({ k, s = 1 }) => {
  const g = useMemo(() => new THREE.SphereGeometry(0.06, 8, 8), []);
  const m = useMemo(() => std("#bfe8f0", { roughness: 0.1, transparent: true, opacity: 0.85 }), []);
  return (
    <group scale={s}>
      {Array.from({ length: 22 }).map((_, i) => {
        const a = ((i * 137.5) % 360) * (Math.PI / 180), d = (0.2 + ((i * 5) % 9) / 9) * k * 1.6;
        return <mesh key={i} geometry={g} material={m} position={[Math.cos(a) * d, 0.2 + k * (1.2 - k) * 2.2 * (0.4 + ((i * 3) % 7) / 10), Math.sin(a) * d]} scale={1 - 0.5 * k} />;
      })}
    </group>
  );
};

/** sapu lidi: gagang kayu + sikat; panjang ±1,4 (ujung sikat di bawah) */
export const Sapu: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ stick: new THREE.CylinderGeometry(0.015, 0.015, 1.3, 8), head: new THREE.BoxGeometry(0.34, 0.3, 0.06) }), []);
  const m = useMemo(() => ({ wood: std("#8a5a32"), bristle: std("#d8b868", { roughness: 1 }) }), []);
  return (
    <group scale={s}>
      <Inked geo={g.stick} mat={m.wood} pos={[0, 0.2, 0]} ink={0.3} />
      <Inked geo={g.head} mat={m.bristle} pos={[0, -0.55, 0]} rot={[0, 0, 0]} ink={0.1} />
    </group>
  );
};

/** tetesan air jatuh dari baju basah; k = waktu (frame/30) */
export const Tetes: React.FC<{ k: number; s?: number }> = ({ k, s = 1 }) => {
  const g = useMemo(() => new THREE.SphereGeometry(0.035, 8, 8), []);
  const m = useMemo(() => std("#9ad8ea", { roughness: 0.1, transparent: true, opacity: 0.9 }), []);
  return (
    <group scale={s}>
      {Array.from({ length: 6 }).map((_, i) => {
        const ph = (k * 1.4 + i * 0.37) % 1;
        return <mesh key={i} geometry={g} material={m} position={[(i - 2.5) * 0.12, 0.9 - ph * 0.95, (i % 2) * 0.08]} scale={[0.7, 1.2 - 0.4 * ph, 0.7]} />;
      })}
    </group>
  );
};
