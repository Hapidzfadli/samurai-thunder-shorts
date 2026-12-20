/* UJI RELIEF (lapis 2): tokoh yang sama — kiri kartu biasa, kanan relief disinari matahari dari 3 arah. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { RetroCard } from "../CharacterCard";
import { RetroParams } from "../drawRetro";
import type { Vec3 } from "../../engine/types";

const T: RetroParams = { build: "kacang", gaya: "kacang", shirt: "#5e6e3e", motif: "loreng", motifWarna: "#3a3020", pants: "#4c5634", pantsFrac: 0.34, hat: "helm", hatColor: "#5a6a3a", belt: "#1c1a18", collar: true, expr: "datar", aksesori: ["kantongDada", "taliSilang", "kantongPeluru", "benderaLengan", { jenis: "sepatuBot", warna: "#1e1c1a" }] } as RetroParams;
/** matahari berputar mengelilingi tokoh (frame 0..90) atau tetap (sudut) */
export const UjiRelief: React.FC<{ sudut?: number }> = ({ sudut }) => {
  const f = useCurrentFrame();
  const a = sudut ?? (f / 90) * Math.PI * 2;
  const sun: Vec3 = [Math.sin(a) * 0.8, 0.45, Math.cos(a) * 0.8];
  const kiri = Math.sin(a) < 0;
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1080} camera={{ fov: 30, position: [0, 1.1, 6] }}>
        <Rig cam={{ pos: [0, 1.05, 6], look: [0, 0.95, 0], fov: 30, roll: 0 }} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[sun[0] * 10, sun[1] * 10, sun[2] * 10]} intensity={2.5} color="#ffd8a0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[20, 20]} /><meshStandardMaterial color="#9a8a6a" /></mesh>
        <RetroCard p={{ ...T, light: kiri ? -1 : 1 }} position={[-0.75, 0, 0]} height={1.9} card={{ contactShadow: true, lightSide: 1 }} />
        <RetroCard p={{ ...T, light: kiri ? -1 : 1 }} position={[0.75, 0, 0]} height={1.9} card={{ contactShadow: true, lightSide: 1, relief: { sun, amt: 0.85 } }} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
