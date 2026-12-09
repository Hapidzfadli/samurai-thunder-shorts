/* ================================================================== */
/* Kamar si bocah (set terpisah di x = KAMAR_X): meja kerja, lampu,    */
/* poster, kasur, dan KOTA MAINAN di atas meja = miniatur jalan trem   */
/* (rel melingkar, gedung kotak, 2 trem mini 1:40 dari trem.glb).      */
/* Gag diegetik: kotak set kereta berlabel "KOTA ŁÓDŹ".                */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Glb, canvasTex, rnd } from "../uji-acuan/kit";
import { K_LODZ } from "./kota";

export const KAMAR_X = 400;
export const MEJA: [number, number, number] = [KAMAR_X, 0.78, 0.6]; // permukaan meja (tengah papan mainan)
export const MINI = 1 / 40; // skala kota mainan

const texLabel = () => canvasTex(512, 256, (c) => {
  c.fillStyle = "#c8463a"; c.fillRect(0, 0, 512, 256);
  c.fillStyle = "#f6e7b8"; c.fillRect(14, 14, 484, 228);
  c.fillStyle = "#c8463a"; c.font = "900 92px Arial Black, sans-serif"; c.textAlign = "center"; c.fillText("KOTA ŁÓDŹ", 256, 120);
  c.fillStyle = "#2a2a2a"; c.font = "700 34px Arial, sans-serif"; c.fillText("set trem mainan · 8+", 256, 182);
  c.fillStyle = "#e9d9b0"; c.fillRect(150, 200, 212, 26); c.fillStyle = "#b8402e"; c.fillRect(150, 213, 212, 13);
});
const texPoster = (t: string, bg: string) => canvasTex(256, 360, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, 256, 360);
  c.fillStyle = "#f2ead8"; c.font = "900 46px Arial Black, sans-serif"; c.textAlign = "center"; c.fillText(t, 128, 200);
  for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(255,255,255,0.15)"; c.fillRect(rnd(i) * 256, rnd(i * 2) * 360, 6, 6); }
});

export const Kamar: React.FC<{ f: number }> = ({ f }) => {
  const label = useMemo(texLabel, []);
  const p1 = useMemo(() => texPoster("TRAM", "#3a5a7a"), []);
  const p2 = useMemo(() => texPoster("2008", "#7a3a3a"), []);
  const loop = useMemo(() => {
    // rel mainan: oval 1,0 × 0,5 m (skala 1:40 dari ±40 × 20 m)
    const pts: [number, number][] = [];
    for (let i = 0; i <= 64; i++) { const t = (i / 64) * Math.PI * 2; pts.push([Math.cos(t) * 0.5, Math.sin(t) * 0.22]); }
    return pts;
  }, []);
  const ang = (f * 0.012) % (Math.PI * 2);
  return (
    <group>
      {/* ruangan 5 × 4 × 2,8 m, dinding depan (kamera) tidak ada */}
      <mesh position={[KAMAR_X, 1.4, -1.6]} receiveShadow><boxGeometry args={[5, 2.8, 0.1]} /><meshStandardMaterial color="#c9b48a" roughness={0.9} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[KAMAR_X + s * 2.5, 1.4, 0.4]} receiveShadow><boxGeometry args={[0.1, 2.8, 4]} /><meshStandardMaterial color="#bfa983" roughness={0.9} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[KAMAR_X, 0.001, 0.4]} receiveShadow><planeGeometry args={[5, 4]} /><meshStandardMaterial color="#7a5638" roughness={0.75} /></mesh>
      <mesh position={[KAMAR_X, 2.8, 0.4]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[5, 4]} /><meshStandardMaterial color="#e8dcc0" side={THREE.DoubleSide} /></mesh>
      {/* jendela dengan cahaya sore */}
      <mesh position={[KAMAR_X + 1.3, 1.7, -1.54]}><planeGeometry args={[1.2, 1.1]} /><meshStandardMaterial color="#ffd9a0" emissive="#ffb870" emissiveIntensity={1.4} /></mesh>
      <mesh position={[KAMAR_X + 1.3, 1.7, -1.52]}><boxGeometry args={[1.3, 0.06, 0.04]} /><meshStandardMaterial color="#f2ead8" /></mesh>
      <mesh position={[KAMAR_X + 1.3, 1.7, -1.52]}><boxGeometry args={[0.06, 1.2, 0.04]} /><meshStandardMaterial color="#f2ead8" /></mesh>
      <directionalLight position={[KAMAR_X + 1.3, 3, -4]} target-position={[KAMAR_X, 0.8, 1]} color="#ffc488" intensity={2.2} />
      {/* poster */}
      <mesh position={[KAMAR_X - 1.4, 1.75, -1.54]}><planeGeometry args={[0.5, 0.7]} /><meshStandardMaterial map={p1} /></mesh>
      <mesh position={[KAMAR_X - 0.7, 1.85, -1.54]} rotation={[0, 0, 0.06]}><planeGeometry args={[0.42, 0.58]} /><meshStandardMaterial map={p2} /></mesh>
      {/* meja + lampu meja + kursi */}
      <mesh position={[KAMAR_X, 0.74, 0.6]} castShadow receiveShadow><boxGeometry args={[1.6, 0.06, 0.9]} /><meshStandardMaterial color="#a8774a" roughness={0.7} /></mesh>
      {[[-0.72, 0.2], [0.72, 0.2], [-0.72, 1.0], [0.72, 1.0]].map(([x, z], i) => <mesh key={i} position={[KAMAR_X + x, 0.36, z]} castShadow><boxGeometry args={[0.06, 0.72, 0.06]} /><meshStandardMaterial color="#8a5e3a" /></mesh>)}
      <group position={[KAMAR_X + 0.62, 0.77, 0.3]}>
        <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.015, 0.015, 0.5, 8]} /><meshStandardMaterial color="#2a2a2a" /></mesh>
        <mesh position={[-0.08, 0.5, 0.05]} rotation={[0.4, 0, 0.5]}><coneGeometry args={[0.1, 0.14, 16, 1, true]} /><meshStandardMaterial color="#3a6a8a" side={THREE.DoubleSide} /></mesh>
        <pointLight position={[-0.1, 0.42, 0.1]} color="#ffd8a0" intensity={3} distance={3} decay={1.5} />
      </group>
      {/* KOTA MAINAN: papan hijau, rel oval, gedung kotak, 2 trem mini */}
      <group position={MEJA}>
        <mesh position={[0, 0.005, 0]} receiveShadow><boxGeometry args={[1.3, 0.01, 0.7]} /><meshStandardMaterial color="#7c8a52" roughness={0.9} /></mesh>
        {loop.slice(1).map((p, i) => {
          const a = loop[i], L = Math.hypot(p[0] - a[0], p[1] - a[1]);
          return <mesh key={i} position={[(a[0] + p[0]) / 2, 0.013, (a[1] + p[1]) / 2]} rotation={[0, -Math.atan2(p[1] - a[1], p[0] - a[0]), 0]}><boxGeometry args={[L + 0.002, 0.006, 0.03]} /><meshStandardMaterial color="#5a5048" metalness={0.5} roughness={0.4} /></mesh>;
        })}
        {Array.from({ length: 14 }, (_, i) => {
          const t = (i / 14) * Math.PI * 2, r = i % 2 ? 0.6 : 0.36;
          const h = 0.08 + rnd(i * 3) * 0.12;
          return <mesh key={i} position={[Math.cos(t) * r * 0.95, 0.01 + h / 2, Math.sin(t) * r * 0.45]} castShadow><boxGeometry args={[0.1, h, 0.08]} /><meshStandardMaterial color={["#d8a85a", "#e6d6b4", "#8fa4b0", "#d6a49a"][i % 4]} roughness={0.85} /></mesh>;
        })}
        {[0, Math.PI].map((o, i) => {
          const t = ang + o;
          return <Glb key={i} path={K_LODZ + "trem.glb"} position={[Math.cos(t) * 0.5, 0.016, Math.sin(t) * 0.22]} rotation={[0, -t, 0]} scale={MINI} />;
        })}
      </group>
      {/* kotak set mainan berlabel (gag) */}
      <group position={[KAMAR_X - 0.55, 0.77, 0.95]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.09, 0]} castShadow><boxGeometry args={[0.5, 0.18, 0.28]} /><meshStandardMaterial color="#c8463a" roughness={0.6} /></mesh>
        <mesh position={[0, 0.09, 0.141]}><planeGeometry args={[0.48, 0.17]} /><meshStandardMaterial map={label} roughness={0.6} /></mesh>
      </group>
      {/* kursi & kasur */}
      <mesh position={[KAMAR_X, 0.45, -0.15]} castShadow><boxGeometry args={[0.5, 0.06, 0.5]} /><meshStandardMaterial color="#3a5a7a" /></mesh>
      <mesh position={[KAMAR_X - 1.9, 0.25, 0.9]} castShadow receiveShadow><boxGeometry args={[1.0, 0.5, 2.0]} /><meshStandardMaterial color="#6a7aa0" roughness={0.9} /></mesh>
      <mesh position={[KAMAR_X - 1.9, 0.56, 0.2]} castShadow><boxGeometry args={[0.8, 0.14, 0.4]} /><meshStandardMaterial color="#f2ead8" roughness={0.9} /></mesh>
    </group>
  );
};
