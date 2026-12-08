/* Lembar pemeran 2.5D "Dimas Genteng": badan 3D toon + garis tinta, wajah 2D; ayam jago BlenderKit (trending). */
import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { Glb } from "../uji-acuan/kit";
import { CinePost } from "../uji-acuan/cinepost";
import { Kambing25, Tokoh25 } from "./tokoh25";
import { BU_IJAH, DIMAS, PAK_RT } from "./cast";

export const LembarTokoh25: React.FC = () => (
  <AbsoluteFill style={{ background: "#eadcc2" }}>
    <ThreeCanvas width={3000} height={1300} shadows camera={{ fov: 20, near: 0.1, far: 100, position: [1.2, 1.4, 14] }} gl={{ antialias: false }}>
      <Rig cam={{ pos: [1.8, 1.7, 17.5], look: [1.8, 0.9, 0], fov: 21, roll: 0 }} />
      <color attach="background" args={["#eadcc2"]} />
      <hemisphereLight args={["#cfe0f0", "#a8844f", 1.0]} />
      <directionalLight position={[-5, 7, 6]} intensity={3.0} color="#ffd8a8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 12]} /><meshStandardMaterial color="#d8c8a8" /></mesh>
      <Tokoh25 s={{ ...DIMAS, jenis: "dimas" as const, kaleng: true }} position={[-4.4, 0, 0]} rotY={0.25} />
      <Tokoh25 s={{ ...DIMAS, jenis: "dimas" as const, expr: "senang", wajan: 0.6, wave: 0.9, armL: 0.9, siku: 2.6 }} position={[-3.2, 0, 0]} rotY={0.5} />
      <Tokoh25 s={{ ...DIMAS, jenis: "dimas" as const, expr: "marah", mic: true, wave: 0.75, siku: 2.76, mouth: 0.9 }} position={[-2.0, 0, 0]} rotY={-0.3} />
      <Tokoh25 s={{ ...DIMAS, jenis: "dimas" as const, expr: "lesu", kacamata: false, walk: 0.8 }} position={[-0.8, 0, 0]} rotY={0.9} />
      <Tokoh25 s={{ ...PAK_RT, jenis: "rt" as const }} position={[0.5, 0, 0]} rotY={0.2} />
      <Tokoh25 s={{ ...PAK_RT, jenis: "rt" as const, expr: "kaget", basah: true, wave: 0.9, armL: 0.9 }} position={[1.8, 0, 0]} rotY={-0.4} />
      <Tokoh25 s={{ ...BU_IJAH, jenis: "ijah" as const, expr: "datar", ember: true }} position={[3.1, 0, 0]} rotY={0.3} />
      <Tokoh25 s={{ ...BU_IJAH, jenis: "ijah" as const, expr: "kaget", wave: 0.8 }} position={[4.3, 0, 0]} rotY={-0.4} />
      <Kambing25 position={[5.4, 0, 0]} rotY={1.3} />
      <Kambing25 position={[6.6, 0, 0]} rotY={-1.1} walk={1.0} lumpur={1} mbek={0.9} />
      <Glb path="models/kit/blendkit/ayam/beautiful-comic-rooster.glb" position={[7.5, 0, 0.3]} rotation={[0, -0.6, 0]} scale={1.2} />
      <Glb path="models/kit/blendkit/ayam/beautiful-comic-rooster.glb" position={[8.1, 0, 0.1]} rotation={[0, 0.7, 0]} scale={1.0} />
      <CinePost look={{ exposure: 1.0, env: 0.4, ao: 1.2, aoRadius: 0.6, bloom: 0.15, vignette: { offset: 0.3, darkness: 0.25 } }} />
    </ThreeCanvas>
  </AbsoluteFill>
);
