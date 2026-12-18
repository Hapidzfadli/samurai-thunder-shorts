/* Tokoh 2D bergaris tebal di bidang 3D: digambar ulang tiap frame dari Pose2 (gambar2d.ts). */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { gambar2d, type Pose2 } from "./gambar2d";

const CWPX = 700, CHPX = 1060, OX = 350, OY = 380;      // kanvas & titik leher
const M = 2.0 * 1.38 / 890;   // tokoh asli ±1,38× lebih besar dari 2 m terhadap dunia                                    // meter per piksel-3×
export const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpPose = (a: Pose2, b: Pose2, t: number): Pose2 => {
  const arr = (x: number[] | null | undefined, y: number[] | null | undefined) => (x && y ? x.map((v, i) => lerpN(v, y[i], t)) : t < 0.5 ? x ?? null : y ?? null);
  return {
    ...b, kind: b.kind, head: [lerpN(a.head[0], b.head[0], t), lerpN(a.head[1], b.head[1], t)], tilt: lerpN(a.tilt, b.tilt, t), hats: lerpN(a.hats ?? 0, b.hats ?? 0, t),
    lArm: arr(a.lArm, b.lArm) as Pose2["lArm"], rArm: arr(a.rArm, b.rArm) as Pose2["rArm"],
    lLeg: arr(a.lLeg, b.lLeg) as Pose2["lLeg"], rLeg: arr(a.rLeg, b.rLeg) as Pose2["rLeg"],
    wajah: t < 0.5 ? a.wajah : b.wajah, look: lerpN(a.look ?? 0, b.look ?? 0, t),
    tool: a.tool && b.tool ? { type: "kapak", handle: arr(a.tool.handle, b.tool.handle) as [number, number, number, number], kepala: b.tool.kepala && a.tool.kepala ? (arr(a.tool.kepala, b.tool.kepala) as [number, number, number]) : b.tool.kepala } : t < 0.5 ? a.tool ?? null : b.tool ?? null,
    lampu: a.lampu && b.lampu ? [lerpN(a.lampu[0], b.lampu[0], t), lerpN(a.lampu[1], b.lampu[1], t)] : t < 0.5 ? a.lampu ?? null : b.lampu ?? null,
  };
};

export const Char2D: React.FC<{ pos: [number, number, number]; yaw: number; pose: Pose2; tint?: string; sisiKamera?: number }> = ({ pos, yaw, pose, tint = "#fff1de", sisiKamera = 0.55 }) => {
  const cv = useMemo(() => { const c = document.createElement("canvas"); c.width = CWPX; c.height = CHPX; return c; }, []);
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [cv]);
  const ref = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const ctx = cv.getContext("2d")!; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CWPX, CHPX);
  ctx.translate(OX, OY); gambar2d(ctx, pose); tex.needsUpdate = true;
  const kaki = Math.max(pose.lLeg[5], pose.rLeg[5]);
  const yFeetCanvas = OY + kaki;
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ke = Math.atan2(camera.position.x - pos[0], camera.position.z - pos[2]);
    let d = ke - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    ref.current.rotation.y = yaw + d * sisiKamera;
  });
  return (
    <group ref={ref} position={[pos[0], pos[1], pos[2]]}>
      <mesh position={[0, (yFeetCanvas - CHPX / 2) * M, 0]}>
        <planeGeometry args={[CWPX * M, CHPX * M]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.02} color={tint} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.02, 0.01]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.7, 28]} /><meshBasicMaterial color="#2a1a1a" transparent opacity={0.3} depthWrite={false} /></mesh>
    </group>
  );
};
