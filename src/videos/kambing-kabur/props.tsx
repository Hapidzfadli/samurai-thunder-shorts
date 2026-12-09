/* ================================================================== */
/* Properti tambahan "Kambing Pak RT Kabur": kandang ayam (kayu +      */
/* kawat), papan tulisan kandang kambing, nasi kotak (bisa terbuka),   */
/* meja kecil pos ronda. Semua prosedural, gaya lukis kampung.         */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { canvasTex, fontFamily, rnd } from "../uji-acuan/kit";

const kayu = (w = "#8a5a32") => new THREE.MeshStandardMaterial({ color: w, roughness: 0.85 });

const texKawat = () => canvasTex(256, 256, (c) => {
  c.clearRect(0, 0, 256, 256);
  c.strokeStyle = "rgba(190,195,200,0.95)"; c.lineWidth = 3;
  for (let i = -256; i < 512; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i + 256, 0); c.lineTo(i, 256); c.stroke(); }
}, [3, 2]);

/** kandang ayam panggung kecil: rangka kayu, dinding kawat, atap seng miring, pintu. `getar` 0..1 saat ada yang masuk */
export const KandangAyam: React.FC<{ p: Vec3; f: number; getar?: number }> = ({ p, f, getar = 0 }) => {
  const { mk, mkt, kawat, seng } = useMemo(() => ({
    mk: kayu("#7a4e2a"), mkt: kayu("#5a3a20"),
    kawat: new THREE.MeshStandardMaterial({ map: texKawat(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }),
    seng: new THREE.MeshStandardMaterial({ color: "#9aa4a8", roughness: 0.45, metalness: 0.55 }),
  }), []);
  const W = 1.9, D = 1.3, H = 1.25;
  const gx = getar * Math.sin(f * 2.3) * 0.05, gr = getar * Math.sin(f * 1.7) * 0.04;
  return (
    <group position={[p[0] + gx, p[1], p[2]]} rotation={[0, 0, gr]}>
      {[[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].map(([x, z], i) => (
        <mesh key={i} position={[x, H / 2, z]} material={mkt} castShadow><boxGeometry args={[0.08, H, 0.08]} /></mesh>
      ))}
      <mesh position={[0, 0.05, 0]} material={mk} receiveShadow castShadow><boxGeometry args={[W, 0.08, D]} /></mesh>
      {/* dinding kawat depan/samping, papan belakang */}
      <mesh position={[0, H / 2, -D / 2]} material={kawat}><planeGeometry args={[W, H]} /></mesh>
      <mesh position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={kawat}><planeGeometry args={[D, H]} /></mesh>
      <mesh position={[W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={kawat}><planeGeometry args={[D, H]} /></mesh>
      <mesh position={[0, H / 2, D / 2]} material={mk} castShadow><boxGeometry args={[W, H, 0.05]} /></mesh>
      {/* pintu kayu terbuka di depan */}
      <group position={[W / 2 - 0.5, 0.1, -D / 2 - 0.02]} rotation={[0, -0.9 - getar * 0.4 * Math.abs(Math.sin(f * 0.9)), 0]}>
        <mesh position={[-0.22, 0.4, 0]} material={mk} castShadow><boxGeometry args={[0.44, 0.75, 0.04]} /></mesh>
      </group>
      <mesh position={[0, H + 0.12, 0]} rotation={[0.18, 0, 0]} material={seng} castShadow><boxGeometry args={[W + 0.3, 0.04, D + 0.4]} /></mesh>
      {/* jerami & tempat minum */}
      <mesh position={[0.3, 0.12, 0.2]} scale={[0.6, 0.12, 0.4]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#d8b048" roughness={1} /></mesh>
      <mesh position={[-0.5, 0.14, -0.2]}><cylinderGeometry args={[0.16, 0.13, 0.1, 16]} /><meshStandardMaterial color="#d24a2a" roughness={0.6} /></mesh>
    </group>
  );
};

/** papan tulisan tangan di kandang kambing */
export const PapanTulisan: React.FC<{ p: Vec3; teks: string[]; lebar?: number; tinggi?: number; ayun?: number; f: number }> = ({ p, teks, lebar = 1.4, tinggi = 0.62, ayun = 0, f }) => {
  const tex = useMemo(() => canvasTex(700, 310, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 310); g.addColorStop(0, "#c9965a"); g.addColorStop(1, "#a87440"); c.fillStyle = g; c.fillRect(0, 0, 700, 310);
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(80,45,20,${0.12 + rnd(i) * 0.15})`; c.lineWidth = 2; c.beginPath(); const y = rnd(i * 3) * 310; c.moveTo(0, y); c.bezierCurveTo(200, y + 6, 500, y - 6, 700, y + 3); c.stroke(); }
    for (const y of [100, 205]) { c.fillStyle = "rgba(60,35,15,0.5)"; c.fillRect(0, y, 700, 4); }
    c.fillStyle = "#1a1410"; c.textAlign = "center"; c.textBaseline = "middle";
    const n = teks.length;
    teks.forEach((t, i) => { c.font = `900 ${i === n - 1 ? 92 : 64}px ${fontFamily}`; c.save(); c.translate(350, 310 * (i + 0.5) / n + 4); c.rotate((i % 2 ? 1 : -1) * 0.025); c.fillStyle = i === n - 1 ? "#b8240c" : "#1a1410"; c.fillText(t, 0, 0); c.restore(); });
    c.fillStyle = "#3a2a1a"; for (const x of [30, 670]) for (const y of [30, 280]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
  }), [teks.join("|")]);
  return (
    <group position={p} rotation={[0, 0, ayun * Math.sin(f * 0.25) * 0.03]}>
      <mesh castShadow><boxGeometry args={[lebar, tinggi, 0.04]} /><meshStandardMaterial color="#7a4e2a" roughness={0.9} /></mesh>
      <mesh position={[0, 0, 0.022]}><planeGeometry args={[lebar - 0.02, tinggi - 0.02]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
    </group>
  );
};

/** nasi kotak karton: `buka` 0..1 membuka tutup; isi nasi, telur, sambal, ayam. `sisa` 1..0 = isinya habis dimakan */
export const NasiKotak: React.FC<{ p: Vec3; rot?: Vec3; buka?: number; sisa?: number; s?: number }> = ({ p, rot = [0, 0, 0], buka = 0, sisa = 1, s = 1 }) => {
  const tex = useMemo(() => canvasTex(256, 256, (c) => {
    c.fillStyle = "#f4efe2"; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#c84a2a"; c.lineWidth = 10; c.strokeRect(14, 14, 228, 228);
    c.fillStyle = "#c84a2a"; c.font = `900 46px ${fontFamily}`; c.textAlign = "center"; c.fillText("NASI", 128, 112); c.fillText("KOTAK", 128, 166);
  }), []);
  const W = 0.24, D = 0.2, H = 0.08;
  return (
    <group position={p} rotation={rot} scale={s}>
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow><boxGeometry args={[W, H, D]} /><meshStandardMaterial color="#efe8d6" roughness={0.8} /></mesh>
      {sisa > 0.02 && (
        <group position={[0, H, 0]} scale={[1, Math.max(0.05, sisa), 1]}>
          <mesh position={[-0.03, 0.015, 0]} scale={[0.075, 0.03, 0.07]}><sphereGeometry args={[1, 14, 8]} /><meshStandardMaterial color="#fbfaf4" roughness={0.9} /></mesh>
          <mesh position={[0.065, 0.012, -0.04]} scale={[0.04, 0.012, 0.035]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#ffd23a" roughness={0.6} /></mesh>
          <mesh position={[0.07, 0.016, 0.045]} scale={[0.045, 0.022, 0.03]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#a8561c" roughness={0.6} /></mesh>
          <mesh position={[0.02, 0.012, 0.06]} scale={[0.02, 0.008, 0.02]}><sphereGeometry args={[1, 10, 6]} /><meshStandardMaterial color="#d8241a" roughness={0.4} /></mesh>
        </group>
      )}
      {/* tutup berengsel di sisi belakang */}
      <group position={[0, H, -D / 2]} rotation={[-buka * 1.9, 0, 0]}>
        <mesh position={[0, 0.004, D / 2]}><boxGeometry args={[W, 0.008, D]} /><meshStandardMaterial color="#efe8d6" roughness={0.8} /></mesh>
        <mesh position={[0, 0.009, D / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W * 0.96, D * 0.96]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
      </group>
    </group>
  );
};

/** butir nasi berserakan (setelah dimakan) */
export const ButirNasi: React.FC<{ p: Vec3; n?: number }> = ({ p, n = 26 }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => <mesh key={i} position={[(rnd(i) - 0.5) * 0.5, 0.01, (rnd(i * 3) - 0.5) * 0.4]} scale={[0.012, 0.006, 0.007]} rotation={[0, rnd(i * 5) * 6, 0]}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial color="#fbfaf4" /></mesh>)}
  </group>
);

/** meja plastik kecil (tempat hadiah di pos ronda) */
export const MejaKecil: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 0.72, 0]} castShadow receiveShadow><boxGeometry args={[0.7, 0.04, 0.55]} /><meshStandardMaterial color="#2a7ad8" roughness={0.5} /></mesh>
    {[[-0.3, -0.23], [0.3, -0.23], [-0.3, 0.23], [0.3, 0.23]].map(([x, z], i) => <mesh key={i} position={[x, 0.36, z]} castShadow><boxGeometry args={[0.04, 0.72, 0.04]} /><meshStandardMaterial color="#2a6ac0" roughness={0.5} /></mesh>)}
  </group>
);
