/* Bayangan kontak lembut di bawah kaki kartu 2D (menapakkan tokoh ke lantai). Salinan umum dari roy-sullivan/sinema.tsx. */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "./types";

let _bk: THREE.CanvasTexture | null = null;
const teksturBayangan = () => {
  if (_bk) return _bk;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(10,8,20,0.85)"); r.addColorStop(0.45, "rgba(10,8,20,0.45)"); r.addColorStop(1, "rgba(10,8,20,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  _bk = new THREE.CanvasTexture(c);
  return _bk;
};
/** `lift` = tinggi tokoh dari lantai (m): bayangan mengecil & memudar */
export const BayangKontak: React.FC<{ at: Vec3; w?: number; lift?: number; opacity?: number }> = ({ at, w = 1.1, lift = 0, opacity = 0.7 }) => {
  const tex = useMemo(() => teksturBayangan(), []);
  const k = 1 / (1 + lift * 2.5);
  return (
    <mesh position={[at[0], at[1] + 0.025, at[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[w * (0.7 + 0.3 * k), w * 0.42 * (0.7 + 0.3 * k), 1]} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity * k} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};
