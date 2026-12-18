/* Komposisi uji Tahap 1: prajurit Jerman 3D (Blender) + shader kartun, dilihat dari beberapa sudut. */
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Char3D } from "./Char3D";
import type { Pose } from "./tokoh";

const SUDUT = [0, 40, 90, -40, 180, 20]; // derajat yaw kamera per frame
const gradien = () => {
  const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
};

export const kartunkan = (src: THREE.Object3D) => {
  const g = gradien(), root = src.clone(true);
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const old = m.material as THREE.MeshStandardMaterial;
    if (m.name.endsWith("_garis")) m.material = new THREE.MeshBasicMaterial({ color: "#1a1210", side: THREE.FrontSide });
    else m.material = new THREE.MeshToonMaterial({ color: old.color, gradientMap: g });
    m.castShadow = true;
  });
  return root;
};

const POSE_B: Pose = { kind: "brit", spread: 22, lean: 1, lHand: [20, 125], rHand: [28, 122], brow: 6, browL: -10, lid: 0.5, blink: 0, look: 0.3, mulut: "miring", tilt: 3, tool: { type: "kapakBawah" } };
const POSE_G: Pose = { kind: "german", spread: 18, lean: 1, lHand: [-58, 112], rHand: [50, 112], brow: 6, lid: 0.55, blink: 0, look: 0.4, mulut: "garis", tool: { type: "lampu" } };
const POSE_C: Pose = { kind: "brit", spread: 64, lean: 8, lHand: [6, 108], rHand: [26, 106], brow: 30, lid: 0.38, blink: 0, look: 0.6, mulut: "gigi", tool: { type: "kapak", ang: -60 } };
const Jerman: React.FC = () => (<><Char3D tipe="jerman" pos={[-0.8, 0, 0]} yaw={0} pose={POSE_G} /><Char3D tipe="inggris" pos={[0.8, 0, 0]} yaw={0} pose={POSE_B} /><Char3D tipe="inggris" pos={[0, 0, -1.6]} yaw={0} pose={POSE_C} /></>);

const Kam: React.FC<{ yaw: number }> = ({ yaw }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const a = (yaw * Math.PI) / 180, r = 6.2, c = camera as THREE.PerspectiveCamera;
    c.position.set(Math.sin(a) * r, 1.15, Math.cos(a) * r); c.fov = 32; c.lookAt(0, 1.0, 0); c.updateProjectionMatrix();
  });
  return null;
};

export const UjiJerman: React.FC = () => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#cdd6ee,#e9d9c4)" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true }}>
        <Kam yaw={SUDUT[f % SUDUT.length]} />
        <hemisphereLight args={["#ffffff", "#a89888", 1.4]} />
        <directionalLight position={[3, 5, 4]} intensity={2.4} color="#ffe6c0" />
        <group rotation={[0, 0, 0]}><Jerman /></group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3, 48]} /><meshBasicMaterial color="#b98d6e" /></mesh>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
