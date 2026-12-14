/* ================================================================== */
/* QA kit kampung modern: 6 frame = 6 sudut kamera (vertikal 30 fps).  */
/* Render: npx remotion still src/index.ts QaKampungModern out.jpg    */
/*   --frame=N --gl=swangle  (N = 0..5)                                */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost } from "../../videos/uji-acuan/cinepost";
import { SUN_DIR, skyMat, useSkyEnv } from "../../videos/uji-acuan/kit";
import { LangitBiru } from "../../videos/pawang-hujan/dunia";
import { WARGA } from "../../videos/lele-sumur/cast";
import { AYAM_JAGO, AYAM_BABON } from "../../videos/dimas-genteng/cast";
import { Pemandangan, RumahMinimalis, KampungModern, Pejalan, MotorLewat, AyamKeliling, SemakBergoyang } from ".";

export const QA_KM_FRAMES = 6;
const CAMS: Cam[] = [
  { pos: [0, 2.2, 13], look: [0, 1.4, 2], fov: 42, roll: 0 },      // jalan lurus, mata manusia
  { pos: [8.2, 1.8, 7.2], look: [9, 1.4, -0.5], fov: 42, roll: 0 },  // warung
  { pos: [-3, 1.7, 3.5], look: [-6.5, 1.3, -2.5], fov: 42, roll: 0 }, // jemuran + rumah
  { pos: [2, 9, 18], look: [0, 4, -40], fov: 42, roll: 0 },          // udara: rumah → bukit → gunung
  { pos: [1.5, 1.4, 10.5], look: [0, 0.9, 5.2], fov: 42, roll: 0 }, // motor lewat (f=120 → x≈0)
  { pos: [-3.5, 1.9, 5.5], look: [-9.5, 1.2, 10.2], fov: 42, roll: 0 },  // mobil parkir + rumah depan
];

const Adegan: React.FC<{ i: number }> = ({ i }) => {
  const env = useSkyEnv();
  const sky = useMemo(() => skyMat(4.0), []);
  const cam = CAMS[i % CAMS.length];
  const f = i === 4 ? 120 : 40 + i * 37; // frame animasi semu agar latar hidup terlihat bergerak
  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={["#f0c999", 0.012]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.95]} />
      <directionalLight position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]} target-position={[cam.look[0], 0, cam.look[2]]} intensity={4} color="#ffc98c"
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-0.0004} shadow-normalBias={0.03} />
      <group position={[cam.pos[0], 0, cam.pos[2]]}><mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh><LangitBiru strength={1} /></group>
      <Pemandangan f={f} kosong={[[-45, 45, 2.4, 9.6], [-17.6, -10.4, -9, -1.5], [12.4, 19.6, -9, -1.5], [-3.6, 3.6, -9, -1.5], [7.4, 10.6, -3.5, 1.6]]}
        pohon={[{ jenis: "kelapa", at: [-19, 0, -1] }, { jenis: "kelapa", at: [21, 0, 0.5], rotY: 2.5 }, { jenis: "pisang", at: [5.2, 0, -4.5] }, { jenis: "pisang", at: [-9.5, 0, -0.8] }, { jenis: "stylized", at: [-24, 0, -12] }, { jenis: "tropis", at: [25, 0, -11] }, { jenis: "palem", at: [-4.5, 0, -10] }, { jenis: "stylized", at: [6, 0, -13] }]} />
      <KampungModern f={f} spanduk={[{ teks: "LOMBA 17-AN", sub: "RT 03 / RW 05", at: [3.4, 0, 2.6] }]} />
      <RumahMinimalis position={[0, 0, -6]} lantai={2} nomor="9" f={f} />
      <SemakBergoyang f={f} position={[3.2, 0, -2.4]} />
      <SemakBergoyang f={f} position={[-9.5, 0, 2.2]} warna="#5a9a48" />
      <Pejalan f={f} j={{ who: WARGA[1], dari: [-8, 0, 4.4], ke: [6, 0, 4.4], mulai: 0, durasi: 240 }} />
      <Pejalan f={f} j={{ who: WARGA[2], dari: [10, 0, 7.6], ke: [-6, 0, 7.6], mulai: 0, durasi: 300, seed: 9 }} />
      <MotorLewat f={f} z={5.2} x0={-22} x1={22} mulai={0} durasi={240} jeda={400} pengendara={WARGA[0]} />
      <AyamKeliling f={f} h={AYAM_JAGO} pusat={[-1.5, 0, -1.6]} />
      <AyamKeliling f={f} h={AYAM_BABON} pusat={[-2.2, 0, -1.2]} seed={4} r={0.5} />
      <CinePost look={{ exposure: 1.1, env: 0.5, envMap: env, ao: 1.5, aoRadius: 1.0, bloom: 0.2, dof: { focus: cam.look, range: 14, blur: 1.0 }, vignette: { offset: 0.32, darkness: 0.38 }, grade: { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 } }} />
    </>
  );
};

export const QaKampungModern: React.FC = () => {
  const i = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 42, near: 0.05, far: 900, position: [0, 2, 10] }} gl={{ antialias: false }}>
        <Adegan i={i} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
