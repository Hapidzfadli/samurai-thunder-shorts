/* Lembar tokoh "Trem Łódź": bocah (depan, jalan, menunjuk remot), dua polisi, penumpang — untuk persetujuan desain. */
import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { Kapsul, type Soldier } from "../uji-acuan/kit";
import { BOCAH, POLISI } from "./index";

const PENUMPANG: Soldier[] = [
  { body: "#8a5a4a", outfit: { style: "kemeja", pants: "#4a4a52" }, hat: "rambut", hatColor: "#3a2a1a", expr: "kaget" },
  { body: "#e8e0d0", outfit: { style: "kaos", accent: "#6a5a8a", pants: "#3a4a6a" }, hat: "rambut", hatColor: "#8a6a3a", expr: "datar" },
  { body: "#5a6a3a", outfit: { style: "jaket", shirt: "#e8dcc0", accent: "#3a2a1a", pants: "#5a4a3a" }, hat: "beret", hatColor: "#6a2a2a", expr: "senang" },
];
export const LembarTokohLodz: React.FC = () => (
  <AbsoluteFill style={{ background: "#e9dcc4" }}>
    <ThreeCanvas width={2400} height={1100} shadows camera={{ fov: 22, near: 0.1, far: 100, position: [0, 1.2, 9] }}>
      <Rig cam={{ pos: [0, 1.0, 9.5], look: [0, 0.85, 0], fov: 22, roll: 0 }} />
      <color attach="background" args={["#e9dcc4"]} />
      <hemisphereLight args={["#cfe0f0", "#a8844f", 1.1]} />
      <directionalLight position={[-4, 6, 6]} intensity={2.6} color="#ffe2b8" castShadow shadow-mapSize={[2048, 2048]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 10]} /><meshStandardMaterial color="#d8c8a8" /></mesh>
      <Kapsul s={{ ...BOCAH, expr: "sombong" }} position={[-4.6, 0, 0]} rotY={0} />
      <Kapsul s={{ ...BOCAH, expr: "senang", walk: 1.2 }} position={[-3.4, 0, 0]} rotY={0.7} />
      <Kapsul s={{ ...BOCAH, expr: "sombong", wave: 1 }} position={[-2.2, 0, 0]} rotY={-0.5} />
      <Kapsul s={{ ...POLISI }} position={[-0.8, 0, 0]} rotY={0.25} />
      <Kapsul s={{ ...POLISI, expr: "sombong" }} position={[0.4, 0, 0]} rotY={-0.6} />
      {PENUMPANG.map((p, i) => <Kapsul key={i} s={p} position={[1.9 + i * 1.25, 0, 0]} rotY={i === 1 ? 0.8 : -0.2} />)}
    </ThreeCanvas>
  </AbsoluteFill>
);
