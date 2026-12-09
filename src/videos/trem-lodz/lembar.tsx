/* Lembar tokoh "Trem Łódź": bocah (depan, jalan, menunjuk remot), dua polisi, penumpang — untuk persetujuan desain. */
import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { Kapsul, type Soldier } from "../uji-acuan/kit";
import { BOCAH, POLISI } from "./index";

const PENUMPANG: Soldier[] = [
  { body: "#d2552c", outfit: { style: "kemeja", shirt: "#fff2d8", pants: "#3a4258" }, hat: "rambut", hatColor: "#3a2416", gayaRambut: "jambul", expr: "kaget" } as Soldier,
  { body: "#f6f0e2", outfit: { style: "kaos", accent: "#3a6ad8", pants: "#2e3a62" }, hat: "rambut", hatColor: "#c88a2a", gayaRambut: "spike", expr: "datar" } as Soldier,
  { body: "#4a9a3a", outfit: { style: "jaket", shirt: "#f4e4b8", accent: "#7a3a1a", pants: "#4a3a2a" }, hat: "beret", hatColor: "#6a2a2a", expr: "senang" },
];
export const LembarTokohLodz: React.FC = () => (
  <AbsoluteFill style={{ background: "#e9dcc4" }}>
    <ThreeCanvas width={2400} height={1100} shadows camera={{ fov: 22, near: 0.1, far: 100, position: [0, 1.2, 9] }}>
      <Rig cam={{ pos: [0.42, 0.95, 7.6], look: [0.42, 0.82, 0], fov: 25, roll: 0 }} />
      <color attach="background" args={["#e9dcc4"]} />
      <hemisphereLight args={["#cfe0f0", "#a8844f", 1.1]} />
      <directionalLight position={[-4, 6, 6]} intensity={2.6} color="#ffe2b8" castShadow shadow-mapSize={[2048, 2048]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 10]} /><meshStandardMaterial color="#d8c8a8" /></mesh>
      <Kapsul s={{ ...BOCAH, expr: "sombong" }} position={[-3.2, 0, 0]} rotY={0} />
      <Kapsul s={{ ...BOCAH, expr: "senang", walk: 1.2 }} position={[-2.15, 0, 0]} rotY={0.7} />
      <Kapsul s={{ ...BOCAH, expr: "sombong", wave: 1 }} position={[-1.1, 0, 0]} rotY={-0.5} />
      <Kapsul s={{ ...POLISI }} position={[0.05, 0, 0]} rotY={0.25} />
      <Kapsul s={{ ...POLISI, expr: "sombong" }} position={[1.05, 0, 0]} rotY={-0.6} />
      {PENUMPANG.map((p, i) => <Kapsul key={i} s={p} position={[2.05 + i * 1.0, 0, 0]} rotY={i === 1 ? 0.8 : -0.2} />)}
    </ThreeCanvas>
  </AbsoluteFill>
);
