/* Lembar pemeran "Dimas Genteng" untuk persetujuan desain: Dimas (sombong, wajan, mikrofon, lesu, senang),
   Pak RT (biasa, basah kuyup), Bu Ijah, kambing (bersih, berlumpur), ayam jago & babon. */
import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { Kapsul } from "../uji-acuan/kit";
import { KartuHewan } from "../uji-acuan/hewan2d";
import { AYAM_BABON, AYAM_JAGO, BU_IJAH, DIMAS, KAMBING, PAK_RT } from "./cast";

export const LembarDimasGenteng: React.FC = () => (
  <AbsoluteFill style={{ background: "#eadcc2" }}>
    <ThreeCanvas width={3000} height={1100} shadows camera={{ fov: 18, near: 0.1, far: 100, position: [1.3, 1, 14] }}>
      <Rig cam={{ pos: [1.4, 0.95, 14], look: [1.4, 0.8, 0], fov: 18, roll: 0 }} />
      <color attach="background" args={["#eadcc2"]} />
      <hemisphereLight args={["#cfe0f0", "#a8844f", 1.1]} />
      <directionalLight position={[-4, 6, 6]} intensity={2.6} color="#ffe2b8" castShadow shadow-mapSize={[2048, 2048]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 10]} /><meshStandardMaterial color="#d8c8a8" /></mesh>
      <Kapsul s={{ ...DIMAS }} position={[-4.3, 0, 0]} rotY={0} />
      <Kapsul s={{ ...DIMAS, expr: "senang", wajan: 0.6, wave: 0.9 }} position={[-3.25, 0, 0]} rotY={0.5} />
      <Kapsul s={{ ...DIMAS, expr: "marah", mic: true, wave: 0.75, siku: 2.76, mouth: 0.9 }} position={[-2.2, 0, 0]} rotY={-0.4} />
      <Kapsul s={{ ...DIMAS, expr: "lesu", kacamata: false, walk: 0.8 }} position={[-1.15, 0, 0]} rotY={0.6} />
      <Kapsul s={{ ...PAK_RT }} position={[-0.05, 0, 0]} rotY={0.2} />
      <Kapsul s={{ ...PAK_RT, expr: "kaget", basah: true, wave: 0.6 }} position={[1.0, 0, 0]} rotY={-0.3} />
      <Kapsul s={{ ...BU_IJAH, ember: true, expr: "datar" }} position={[2.05, 0, 0]} rotY={0.3} />
      <Kapsul s={{ ...BU_IJAH, expr: "marah", armL: 0.8 }} position={[3.05, 0, 0]} rotY={-0.3} />
      <KartuHewan h={{ ...KAMBING }} position={[4.3, 0, 0]} rotY={1.2} />
      <KartuHewan h={{ ...KAMBING, lumpur: 1, walk: 1.0, mbek: 0.8, kaget: true }} position={[5.7, 0, 0]} rotY={-1.2} />
      <KartuHewan h={{ ...AYAM_JAGO, kepak: 1, kaget: true }} position={[6.7, 0, 0.2]} rotY={1.2} />
      <KartuHewan h={{ ...AYAM_BABON, walk: 0.7 }} position={[7.3, 0, 0.2]} rotY={-1.2} />
    </ThreeCanvas>
  </AbsoluteFill>
);
