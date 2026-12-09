/* Lembar aset kampung "Dimas Genteng" (gaya acuan, golden hour) untuk persetujuan. */
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Glb, SUN_DIR, skyMat, useSkyEnv } from "../uji-acuan/kit";

export const K_KAMPUNG = "models/kit/kampung/";
const A = (n: string) => K_KAMPUNG + n + ".glb";

const Isi: React.FC = () => {
  const env = useSkyEnv(SUN_DIR);
  const sky = useMemo(() => skyMat(4.0, SUN_DIR), []);
  return (
    <>
      <Rig cam={{ pos: [0, 10, 30], look: [0, 1.5, -1], fov: 42, roll: 0 }} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.9]} />
      <directionalLight position={[SUN_DIR[0] * 60, SUN_DIR[1] * 60, SUN_DIR[2] * -60]} intensity={4} color="#ffc98c" castShadow shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={150} shadow-bias={-0.0004} shadow-normalBias={0.03} />
      <mesh material={sky} scale={500}><sphereGeometry args={[1, 32, 16]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[120, 60]} /><meshStandardMaterial color="#b8a27a" roughness={0.95} /></mesh>
      {[["rumah_dimas", -15], ["rumah_rt", -7.5], ["rumah_a", 0], ["rumah_b", 7.5], ["rumah_c", 15]].map(([n, x]) => <Glb key={n as string} path={A(n as string)} position={[x as number, 0, -7]} />)}
      <Glb path={A("menara_air")} position={[-14, 0, 4]} />
      <Glb path={A("pos_ronda")} position={[-8.5, 0, 4]} />
      <Glb path={A("papan_led")} position={[-4.6, 0, 5]} />
      <Glb path={A("kandang")} position={[0.5, 0, 4]} />
      <Glb path={A("gerbang_kandang")} position={[-0.6, 0, 5.6]} rotation={[0, 0.9, 0]} />
      <Glb path={A("tiang_listrik")} position={[5, 0, 3]} />
      <Glb path={A("tiang_lampu")} position={[7.2, 0, 4]} />
      <Glb path={A("jemuran")} position={[10.5, 0, 4]} />
      <group position={[15, 0, 4.5]} scale={2.2}>
        <Glb path={A("meja_dimas")} />
        <Glb path={A("keyboard")} position={[0, 0.76, -0.12]} />
        <Glb path={A("cpu")} position={[1.0, 0, 0.1]} />
        <Glb path={A("kursi_gaming")} position={[0, 0, -0.75]} rotation={[0, Math.PI, 0]} />
      </group>
      <CinePost look={{ exposure: 1.1, env: 0.55, envMap: env, ao: 1.6, aoRadius: 1.1, bloom: 0.3, vignette: { offset: 0.32, darkness: 0.35 }, grade: { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.22 } }} />
    </>
  );
};
void THREE;
export const LembarAsetKampung: React.FC = () => (
  <AbsoluteFill style={{ background: "#e9cfa6" }}>
    <ThreeCanvas width={3000} height={1500} shadows camera={{ fov: 42, near: 0.1, far: 1200, position: [0, 10, 30] }} gl={{ antialias: false }}>
      <Isi />
    </ThreeCanvas>
  </AbsoluteFill>
);
