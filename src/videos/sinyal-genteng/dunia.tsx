/* ================================================================== */
/* DUNIA "SINYAL DI GENTENG": tangga bambu 3D & ikon sinyal melayang.  */
/* Papan/halaman/langit dipinjam dari video lain (kentut-balon, biopori). */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { TANGGA_BAWAH, TANGGA_ATAS } from "./kamera";

/** tangga bambu bersandar dari tanah ke tepi atap: dua tiang + anak tangga tiap 0,32 m */
export const Tangga3D: React.FC = () => {
  const d = new THREE.Vector3(...TANGGA_ATAS).sub(new THREE.Vector3(...TANGGA_BAWAH));
  const len = d.length(), tilt = -Math.atan2(Math.abs(d.z), d.y);
  const mid: Vec3 = [(TANGGA_BAWAH[0] + TANGGA_ATAS[0]) / 2, (TANGGA_BAWAH[1] + TANGGA_ATAS[1]) / 2, (TANGGA_BAWAH[2] + TANGGA_ATAS[2]) / 2];
  const n = Math.floor(len / 0.32);
  return (
    <group>
      {[-0.34, 0.34].map((x) => (
        <mesh key={x} position={[mid[0] + x, mid[1], mid[2]]} rotation={[tilt, 0, 0]} castShadow>
          <boxGeometry args={[0.07, len + 0.3, 0.07]} /><meshStandardMaterial color="#c8a064" roughness={0.8} />
        </mesh>
      ))}
      {Array.from({ length: n }, (_, k) => {
        const u = (k + 0.6) / (n + 0.2);
        const p: Vec3 = [0, TANGGA_BAWAH[1] + d.y * u, TANGGA_BAWAH[2] + d.z * u];
        return <mesh key={k} position={p} castShadow><boxGeometry args={[0.7, 0.05, 0.05]} /><meshStandardMaterial color="#b78a4e" roughness={0.8} /></mesh>;
      })}
    </group>
  );
};

/** ikon sinyal melayang (papan datar menghadap +z): ok = 4 batang hijau penuh; selain itu abu + tanda silang merah */
export const SinyalIkon: React.FC<{ at: Vec3; ok: boolean; size?: number; f: number; show?: number; seed?: number }> = ({ at, ok, size = 1, f, show = 1, seed = 0 }) => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
    const c = cv.getContext("2d")!;
    c.fillStyle = "rgba(28,27,34,0.88)"; c.beginPath(); c.roundRect(8, 8, 240, 240, 44); c.fill();
    c.strokeStyle = ok ? "#3ddc84" : "#ff4d4d"; c.lineWidth = 10; c.stroke();
    for (let i = 0; i < 4; i++) {
      const h = 40 + i * 36;
      c.fillStyle = ok ? "#3ddc84" : "#6a6a74"; c.beginPath(); c.roundRect(46 + i * 40, 206 - h, 28, h, 6); c.fill();
    }
    if (!ok) { c.strokeStyle = "#ff4d4d"; c.lineWidth = 22; c.lineCap = "round"; c.beginPath(); c.moveTo(70, 70); c.lineTo(186, 186); c.moveTo(186, 70); c.lineTo(70, 186); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [ok]);
  if (show < 0.01) return null;
  const s = size * (0.5 + 0.5 * show) * (1 + 0.04 * Math.sin(f * 0.18 + seed));
  return (
    <mesh position={[at[0], at[1] + 0.05 * Math.sin(f * 0.09 + seed * 2), at[2]]} scale={[s, s, s]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
};
