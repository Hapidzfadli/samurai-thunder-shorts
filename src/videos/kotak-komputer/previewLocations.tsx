/* ================================================================== */
/* PRATINJAU "KOTAK KOMPUTER ITU BERSIN": 5 latar + lembar properti.    */
/* Komposisi: LatarKotakA..E (1080x1920) dan SheetPropsKotak.           */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { G, ToonRes, CinePost, Dust, P, Box, Tex, grain, WOOD_D, BRASS } from "../../engine";
import type { Vec3 } from "../../engine";
import { Rig, Cam } from "../../camera";
import {
  RetroSky, blindsGobo, retroMat,
  drawWall, drawWainscot, drawFloor, drawView, drawClock, drawCalendar, drawTimetable, drawMap, drawPhoto, drawConcrete, drawCorrug, drawLAView,
  Shell, Window3, Desk, DeskLamp, AddingMachine, PaperStack, Mug, Cabinet, Plant, Cactus, CoatRack, Chair, PendantLamp, Blinds,
  Crate, Hammer, Nail, NailBox, Saw, Flashlight, Pillow, Bottle, Songbook, PaintCan, Clipboard, Crowbar, Magnifier, Stamp, Scale, CardboardBox, Forklift, Trolley, Cone, Truck, Jet, Tower, Conveyor, Sign, Palm, drawPlanks,
} from "../../style";
import { RetroParams, RetroCard, RetroInHand, CARD, BASE_FRONT, poseOf } from "../../characters";
import { BRYN, SEAMUS, DARA, MARLA, HANK, AGEN1, AGEN2 } from "./cast";

type KP = { embed?: boolean; cam?: Cam };

/* ------------------------------------------------------------ kerangka adegan */
type FrameOpts = {
  cam: Cam; sky?: "senja" | "siang" | "malam"; bg?: string; sun: { dir: Vec3; color: string; intensity: number }; hemi: [string, string, number];
  focus?: Vec3; pts?: { p: Vec3; i: number; color?: string; dist?: number }[]; gobo?: { pos: Vec3; target: Vec3; angle?: number; intensity?: number; color?: string };
  look?: { exposure?: number; env?: number; ao?: number; aoRadius?: number; bloom?: number }; caption: string; sub?: string; children: React.ReactNode; grade?: string; dust?: { c: Vec3; s: Vec3 }; shadowBox?: number;
};
const Scene: React.FC<FrameOpts & { embed?: boolean }> = ({ embed = false, cam, sky, bg = "#f0b080", sun, hemi, focus = [0, 0, 0], pts = [], gobo, look, caption, sub, children, grade = "rgba(255,190,120,0.14)", dust, shadowBox = 8 }) => {
  const { width, height } = useVideoConfig();
  const target = useMemo(() => new THREE.Object3D(), []);
  const gt = useMemo(() => new THREE.Object3D(), []);
  const tex = useMemo(() => blindsGobo(), []);
  if (embed) {
    return (
      <group>
        {sky && <RetroSky at={cam.pos} pal={sky} sunU={0.3} />}
        <hemisphereLight args={[hemi[0], hemi[1], hemi[2]]} />
        <primitive object={target} position={focus} />
        <directionalLight target={target} position={[focus[0] + sun.dir[0], focus[1] + sun.dir[1], focus[2] + sun.dir[2]]} intensity={sun.intensity} color={sun.color} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
          shadow-camera-left={-shadowBox} shadow-camera-right={shadowBox} shadow-camera-top={shadowBox} shadow-camera-bottom={-shadowBox} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0008} shadow-radius={4} />
        {gobo && <><primitive object={gt} position={gobo.target} /><spotLight map={tex} castShadow position={gobo.pos} target={gt} angle={gobo.angle ?? 0.3} penumbra={0.2} intensity={gobo.intensity ?? 30} distance={0} decay={0} color={gobo.color ?? "#ffc488"} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0006} /></>}
        {pts.map((q, i) => <pointLight key={i} position={q.p} intensity={q.i} distance={q.dist ?? 8} decay={1.5} color={q.color ?? "#ffc070"} />)}
        {children}
        {dust && <Dust center={dust.c} size={dust.s} n={200} frame={0} color="#fff0d0" />}
      </group>
    );
  }
  return (
    <AbsoluteFill style={{ background: bg }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 800, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        {sky && <RetroSky at={cam.pos} pal={sky} sunU={0.3} />}
        <hemisphereLight args={[hemi[0], hemi[1], hemi[2]]} />
        <primitive object={target} position={focus} />
        <directionalLight target={target} position={[focus[0] + sun.dir[0], focus[1] + sun.dir[1], focus[2] + sun.dir[2]]} intensity={sun.intensity} color={sun.color} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
          shadow-camera-left={-shadowBox} shadow-camera-right={shadowBox} shadow-camera-top={shadowBox} shadow-camera-bottom={-shadowBox} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0008} shadow-radius={4} />
        {gobo && <><primitive object={gt} position={gobo.target} /><spotLight map={tex} castShadow position={gobo.pos} target={gt} angle={gobo.angle ?? 0.3} penumbra={0.2} intensity={gobo.intensity ?? 30} distance={0} decay={0} color={gobo.color ?? "#ffc488"} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0006} /></>}
        {pts.map((q, i) => <pointLight key={i} position={q.p} intensity={q.i} distance={q.dist ?? 8} decay={1.5} color={q.color ?? "#ffc070"} />)}
        {children}
        {dust && <Dust center={dust.c} size={dust.s} n={200} frame={0} color="#fff0d0" />}
        <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.4, aoRadius: 0.7, bloom: 0.5, ...look }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 30% 35%, ${grade}, rgba(90,30,60,0.26))`, mixBlendMode: "soft-light" }} />
      <div style={{ position: "absolute", left: 30, top: 150, padding: "10px 18px", borderRadius: 14, background: "rgba(34,22,15,0.78)", color: "#ffe8c0", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 40, lineHeight: 1.1, maxWidth: 900 }}>
        {caption}{sub && <div style={{ fontSize: 26, fontWeight: 600, opacity: 0.85, marginTop: 6 }}>{sub}</div>}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ A. KANTOR STASIUN */
export const LatarKotakA: React.FC<KP> = ({ embed, cam: camIn }) => {
  const cam: Cam = camIn ?? { pos: [-0.45, 1.5, 3.7], look: [-0.45, 1.5, -4], fov: 54, roll: 0 }; // depan lurus
  const bryn = { ...poseOf("point", 0, BRYN), view: "front" as const, ...BASE_FRONT, expr: "sedih" as const, armR: [40, 70] as [number, number], armL: [-14, 8] as [number, number], light: -1 as const };
  return (
    <Scene embed={embed} cam={cam} sun={{ dir: [-12, 8, -10], color: "#ffac6a", intensity: 2.6 }} hemi={["#ffd6b0", "#7a4a5a", 1.15]} focus={[0, 0, -1]} gobo={{ pos: [-2.4, 5.2, -5.6], target: [0.5, 0.2, -0.6], intensity: 30 }}
      pts={[{ p: [0, 2.6, -0.5], i: 2.2 }]} caption="A · KANTOR STASIUN MELBOURNE" sub="Bryn rindu rumah" dust={{ c: [-0.3, 1.7, -2.2], s: [2.4, 1.8, 1.0] }}>
      <Shell w={7} d={8} h={3.4} k="kst" wall={drawWall} floor={drawFloor} wain={drawWainscot} />
      <Window3 p={[-1.4, 2.0, -3.96]} w={2.4} h={1.5} view={drawView} k="kst-view" />
      <Blinds x0={-2.6} x1={-0.2} yTop={2.7} n={6} z={-3.82} />
      <Sign p={[2.1, 2.7, -3.95]} w={1.7} h={0.45} txt="TIKET · TICKETS" font="bold 56px Georgia" />
      <Tex w={1.4} h={1.0} px={512} k="timetable" draw={drawTimetable} p={[-2.9, 2.05, -3.96]} o={2} />
      <Tex w={1.5} h={1.0} px={512} k="map" draw={drawMap} p={[-3.48, 1.9, -0.6]} r={[0, Math.PI / 2, 0]} o={2.5} />
      <group position={[2.8, 2.2, -3.96]}><P g={G.cyl(0.27, 0.27, 0.05, 28)} c="#c88a3a" rotation={[Math.PI / 2, 0, 0]} /><Tex w={0.4} h={0.4} k="jam" draw={drawClock} p={[0, 0, 0.03]} /></group>
      <Tex w={0.5} h={0.66} k="kalender" draw={drawCalendar} p={[3.2, 1.35, -3.96]} o={1.5} />
      {/* loket tiket */}
      <Box s={[2.4, 1.0, 0.7]} c="#7a4a2a" p={[2.2, 0.5, -3.4]} />
      <Box s={[2.6, 0.08, 0.9]} c="#a86a3a" p={[2.2, 1.04, -3.4]} />
      <Box s={[2.0, 1.1, 0.04]} c="#8ad0e0" p={[2.2, 1.65, -3.7]} o={1.4} />
      {[-0.8, -0.4, 0, 0.4, 0.8].map((x) => <Box key={x} s={[0.03, 1.1, 0.03]} m={retroMat({ color: BRASS, rough: 0.3, metal: 0.8 })} p={[2.2 + x, 1.65, -3.66]} o={1} />)}
      <Stamp p={[1.6, 1.09, -3.3]} />
      <Box s={[0.5, 0.012, 0.35]} c="#2a2a30" p={[2.5, 1.09, -3.35]} o={1} />
      {[0, 1, 2, 3].map((i) => <Box key={i} s={[0.18, 0.004, 0.06]} c="#f6ead2" p={[1.95, 1.095 + i * 0.006, -3.28]} r={[0, i * 0.2, 0]} o={0.5} cast={false} />)}
      {/* meja Bryn */}
      <Desk p={[-0.6, 0, -1.0]} name="PETUGAS TIKET" />
      <DeskLamp p={[-1.3, 0.81, -1.1]} on={1.4} />
      <AddingMachine p={[-0.2, 0.81, -0.9]} r={-0.15} />
      <Mug p={[-0.9, 0.81, -1.15]} />
      <Cactus p={[-1.5, 0.81, -0.8]} />
      <PaperStack p={[0.2, 0.81, -1.15]} n={7} r={0.2} />
      <group position={[-0.05, 0.86, -0.7]} rotation={[-0.3, 0.25, 0]}><Box s={[0.26, 0.32, 0.025]} c="#c8803a" p={[0, 0.16, 0]} o={1.4} /><Tex w={0.2} h={0.26} px={256} k="photo-ibu" draw={drawPhoto} p={[0, 0.16, 0.015]} /></group>
      <Chair p={[-0.6, 0, -2.0]} r={0} />
      {/* lemari, rak, tempat sampah kawat, radio */}
      <Cabinet p={[-3.0, 0, -3.3]} r={0.2} labels={["A–F", "G–M", "N–Z", "1965"]} />
      <CoatRack p={[3.1, 0, -0.6]} />
      <group position={[1.9, 0, -1.0]}><P g={G.cyl(0.2, 0.17, 0.42, 14, true)} m={retroMat({ color: "#6a6e78", rough: 0.5, side: THREE.DoubleSide, y0: -0.2, y1: 0.2 })} position={[0, 0.21, 0]} /><P g={G.sph(0.09, 10, 8)} c="#f6f0e0" position={[0.05, 0.12, 0.05]} /><P g={G.sph(0.08, 10, 8)} c="#f6f0e0" position={[-0.06, 0.1, -0.02]} /></group>
      <Box s={[0.34, 0.22, 0.14]} c="#3f8a4a" p={[0.0, 0.92, -1.25]} o={1.5} />
      <Plant p={[3.0, 0, 1.6]} s={1.5} />
      <PendantLamp p={[-0.3, 2.7, -0.8]} on={2.2} />
      <mesh position={[0.2, 0.05, -0.1]} castShadow><sphereGeometry args={[0.08, 12, 10]} /><primitive object={retroMat({ color: "#f4ead8" })} attach="material" /></mesh>
      <RetroCard p={bryn} position={[-0.6, 0, -1.65]} height={1.9} card={CARD} />
    </Scene>
  );
};

/* ================================================================ B. GUDANG */
export const LatarKotakB: React.FC<KP> = ({ embed, cam: camIn }) => {
  const cam: Cam = camIn ?? { pos: [0.2, 1.5, 6.4], look: [0.2, 1.5, -4], fov: 58, roll: 0 }; // depan lurus
  const seamus = poseOf("kneel", 24, SEAMUS);
  const dara: RetroParams = { ...DARA, ...BASE_FRONT, light: -1, turn: 0.4, expr: "datar", armL: [-20, -20], armR: [40, 50] };
  const bryn: RetroParams = { ...BRYN, ...BASE_FRONT, light: -1, expr: "licik", armL: [-110, -60], armR: [40, 40], squash: 0.04 };
  return (
    <Scene embed={embed} cam={cam} sun={{ dir: [-10, 9, -6], color: "#ffb470", intensity: 2.4 }} hemi={["#e8c8a0", "#5a3a3a", 0.9]} focus={[0, 0, -1]} gobo={{ pos: [-3.0, 5.6, -5.4], target: [0.8, 0.0, -0.4], intensity: 34 }}
      pts={[{ p: [0.5, 3.0, -1], i: 2.0 }]} caption="B · GUDANG BELAKANG STASIUN" sub="peti dibuat · Bryn masuk · dipaku" dust={{ c: [-0.5, 1.8, -2.2], s: [3, 2.4, 1.4] }}>
      <Shell w={8} d={9} h={3.8} k="gdg" wall={(c, w, h) => drawPlanks(c, w, h * 2, 17)} floor={(c, w, h) => { c.fillStyle = "#a8845c"; c.fillRect(0, 0, w, h); drawPlanks(c, w, h, 23); c.fillStyle = "rgba(255,230,180,0.18)"; c.fillRect(0, 0, w, h); }} ceil="#7a5a3a" frep={[2, 2]} />
      <Window3 p={[-2.2, 2.3, -4.46]} w={2.2} h={1.7} view={drawView} k="gdg-view" />
      <Blinds x0={-3.3} x1={-1.1} yTop={3.05} n={5} z={-4.3} />
      {/* rak perkakas di dinding */}
      <group position={[2.9, 1.7, -4.4]}>
        <Box s={[2.2, 0.08, 0.14]} c={WOOD_D} p={[0, -0.3, 0]} /><Box s={[2.2, 0.08, 0.14]} c={WOOD_D} p={[0, 0.3, 0]} />
        <Saw p={[-0.6, 0.0, 0.1]} r={[0, 0, 0.2]} /><Hammer p={[0, 0.05, 0.1]} r={[0, 0, 0.1]} s={0.9} /><Hammer p={[0.4, 0.05, 0.1]} r={[0, 0, -0.1]} s={0.8} /><Crowbar p={[0.8, 0.0, 0.1]} r={[0, 0, 0.1]} />
      </group>
      <Sign p={[-0.3, 3.3, -4.46]} w={2.4} h={0.5} txt="PENYIMPANAN PERABOT" font="bold 54px Georgia" bg="#3a2a1a" fg="#f0d890" />
      {/* peti utama + isi */}
      <Crate p={[0.2, 0, -1.7]} open lid={1.7} r={0} />
      <group position={[-1.2, 0, -0.4]}>
        <Pillow p={[0, 0.07, 0]} r={[0, 0.5, 0]} /><Bottle p={[0.4, 0.1, 0.3]} r={[0, 0, 1.5]} /><Bottle p={[0.55, 0.1, -0.1]} r={[0, 0, 1.4]} water={false} />
        <Flashlight p={[-0.4, 0.04, 0.2]} r={[Math.PI / 2, 0, 0.7]} on /><Songbook p={[0.1, 0.02, 0.5]} r={[0, 0.5, 0]} />
      </group>
      <group position={[2.2, 0, -0.4]}>
        <NailBox p={[0, 0.0, 0]} />{[0, 1, 2, 3].map((i) => <Nail key={i} p={[0.25 + i * 0.12, 0.01, 0.1 + (i % 2) * 0.08]} r={[Math.PI / 2, 0, i]} />)}
        <PaintCan p={[-0.5, 0, 0.3]} /><Sign p={[0.6, 0.6, 0.6]} w={1.2} h={0.4} txt="COMPUTER" bg="#f6ead2" fg="#1c1410" r={-0.3} font="bold 90px Impact" />
      </group>
      <Hammer p={[0.7, 0.84, -1.6]} r={[1.5, 0, 1.2]} /><Saw p={[0.8, 0.45, -1.3]} r={[0, 0.3, 1.2]} />
      {/* barang gudang: tong, jerami, troli, kursi rusak, tumpukan dus */}
      {[[3.3, -2.6], [3.0, -3.3]].map(([x, z], i) => <P key={i} g={G.cyl(0.4, 0.4, 0.95, 18)} c={i ? "#6a7a8a" : "#9a5a3a"} position={[x, 0.48, z]} />)}
      <Box s={[1.4, 0.7, 0.8]} c="#d8b860" p={[-3.2, 0.35, -3.4]} /><Box s={[1.4, 0.7, 0.8]} c="#c8a850" p={[-3.0, 1.05, -3.45]} r={[0, 0.2, 0]} />
      <Trolley p={[-2.6, 0, -0.9]} r={0.9} />
      <CardboardBox p={[-3.2, 0, 0.3]} /><CardboardBox p={[-3.2, 0.4, 0.3]} s={[0.4, 0.3, 0.35]} r={0.4} />
      <Chair p={[3.3, 0, 0.6]} r={-1.2} />
      <PendantLamp p={[0.5, 3.0, -1]} on={2.0} />
      {/* tokoh */}
      <RetroCard p={bryn} position={[0.22, 0.02, -1.75]} height={1.9} card={CARD} />
      <RetroCard p={seamus} position={[1.45, 0, -0.9]} height={1.75} card={CARD} />
      <RetroInHand p={seamus} position={[1.45, 0, -0.9]} height={1.75} cam={cam.pos} hand="R" off={[0, 0, 0.04]}><Hammer p={[0, -0.08, 0]} r={[0, 0, 0]} s={0.9} /></RetroInHand>
      <RetroCard p={dara} position={[-1.15, 0, -0.5]} height={1.85} card={CARD} />
    </Scene>
  );
};

/* ================================================================ C. APRON BANDARA */
export const LatarKotakC: React.FC<KP & { top?: boolean }> = ({ top = false, embed, cam: camIn }) => {
  const cam: Cam = camIn ?? (top ? { pos: [-2, 30, -8], look: [-2, 0, -8], fov: 50, roll: 0 } : { pos: [0.5, 1.5, 13.5], look: [0.5, 1.5, -4], fov: 56, roll: 0 }); // samping lurus (adegan memanjang di sumbu X)
  const marla: RetroParams = { ...MARLA, ...BASE_FRONT, light: -1, turn: 0.4, expr: "datar", armL: [40, 60], armR: [-14, 8] };
  const seamus: RetroParams = { ...SEAMUS, ...BASE_FRONT, light: -1, turn: -0.3, expr: "takut", sweat: true, armR: [20, 10] };
  return (
    <Scene embed={embed} cam={cam} sky="siang" sun={{ dir: [-14, 24, 12], color: "#fff0d8", intensity: 4.4 }} hemi={["#cfe2ff", "#9a8a7a", 1.2]} focus={[0, 0, -2]} shadowBox={22} grade="rgba(255,230,170,0.1)"
      caption={top ? "C · APRON BANDARA, TAMPAK ATAS" : "C · APRON BANDARA (SIANG TERIK)"} sub={top ? "kamera tegak lurus ke bawah" : "peti diangkat forklift, ditimbang, dimuat"} look={{ ao: 1.0, aoRadius: 1.5 }}>
      <Tex w={160} h={120} px={1024} k="apron" draw={drawConcrete} p={[0, 0, -20]} r={[-Math.PI / 2, 0, 0]} rep={[14, 10]} />
      <Jet p={[-6, 0, -14]} r={0} s={1.0} />
      <Tower p={[-24, 0, -34]} />
      <Truck p={[8, 0, -5]} r={Math.PI / 2} />
      <Forklift p={[0.5, 0, -2]} r={Math.PI / 2} lift={1.0} />
      <Crate p={[1.6, 1.05, -2]} r={0} />
      <Trolley p={[-4.5, 0, -3]} r={0} />
      <CardboardBox p={[-4.3, 0.5, -3]} /><CardboardBox p={[-4.7, 0.5, -2.7]} s={[0.4, 0.35, 0.4]} r={0.3} />
      <Trolley p={[-6.8, 0, -1]} r={0} /><CardboardBox p={[-6.4, 0.5, -1]} s={[0.7, 0.5, 0.5]} />
      <Scale p={[4.8, 0, 3]} />
      {[[2.8, 4.8], [-2.2, 5.2], [6.5, 6.2], [-6, 3.5]].map(([x, z], i) => <Cone key={i} p={[x, 0, z]} />)}
      <Sign p={[-2.5, 1.8, -7]} w={2.6} h={0.6} txt="CARGO · KARGO UDARA" font="bold 58px Georgia" r={0} />
      <P g={G.cyl(0.06, 0.06, 1.8, 8)} c="#3a3a40" position={[-2.5, 0.9, -7.05]} />
      {!top && <><RetroCard p={marla} position={[-0.9, 0, 7.6]} height={1.7} card={CARD} />
      <RetroInHand p={marla} position={[-0.9, 0, 7.6]} height={1.7} cam={cam.pos} hand="L" off={[0, 0, 0.04]}><Clipboard p={[0, 0, 0]} /></RetroInHand>
      <RetroCard p={seamus} position={[1.8, 0, 7.0]} height={1.7} card={CARD} /></>}
    </Scene>
  );
};

/* ================================================================ D. PALKA + PENAMPANG PETI */
export const LatarKotakD: React.FC<KP> = ({ embed, cam: camIn }) => {
  const cam: Cam = camIn ?? { pos: [0.0, 0.75, 3.1], look: [0.0, 0.75, -1], fov: 50, roll: 0 }; // depan lurus (penampang)
  const bryn: RetroParams = { ...poseOf("curl", 10, BRYN), expr: "takut", view: "side", light: -1 };
  return (
    <Scene embed={embed} cam={cam} bg="#0e0e18" sun={{ dir: [4, 6, 6], color: "#a8b4ff", intensity: 0.5 }} hemi={["#6a7aaa", "#22203a", 0.7]} focus={[0, 0.6, -0.5]} grade="rgba(120,150,255,0.18)"
      pts={[{ p: [0.1, 1.3, 0.8], i: 3.2, color: "#fff2b0", dist: 5 }, { p: [-2, 2.6, -1], i: 1.2, color: "#ff9a6a", dist: 8 }]} look={{ exposure: 1.35, bloom: 0.8 }} caption="D · PALKA PESAWAT + PENAMPANG PETI" sub="gelap, dingin, terbalik, senter menyala">
      {/* dinding palka melengkung (rusuk) */}
      <Shell w={8} d={7} h={3.2} k="plk" wall={(c, w, h) => { c.fillStyle = "#3a3e4a"; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 128) { c.fillStyle = "#2a2d38"; c.fillRect(x, 0, 14, h); c.fillStyle = "rgba(255,255,255,0.06)"; c.fillRect(x + 14, 0, 4, h); } c.fillStyle = "#c8c040"; c.fillRect(0, h * 0.7, w, 10); grain(c, w, h, 0.14, 61); }} floor={(c, w, h) => { c.fillStyle = "#4a4e5a"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 3; for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } grain(c, w, h, 0.16, 63); }} ceil="#2a2d38" />
      {/* peti penampang: sisi depan dibuka */}
      <Crate p={[0, 0, -0.6]} cut r={0} />
      <Pillow p={[-0.28, 0.12, -0.5]} r={[0, 0.2, 0]} />
      <Bottle p={[0.3, 0.12, -0.2]} r={[0, 0, 1.5]} /><Bottle p={[0.4, 0.12, -0.45]} r={[0, 0, 1.4]} water={false} />
      <Songbook p={[0.1, 0.03, -0.1]} r={[0, 0.3, 0]} /><Hammer p={[-0.34, 0.05, -0.1]} r={[Math.PI / 2, 0, 0.5]} s={0.9} />
      <Flashlight p={[0.18, 0.42, -0.3]} r={[0, 0, -1.2]} on beam={1.2} />
      <RetroCard p={bryn} position={[-0.08, 0.06, -0.55]} height={1.5} card={{ ...CARD, tint: "#e8f0ff", shade: "#b8c0e0" }} />
      {/* tumpukan di sekitar */}
      <Crate p={[-2.2, 0, -1.6]} s={[1.4, 1.1, 1.2]} r={0.2} /><Crate p={[-2.2, 1.12, -1.6]} s={[1.1, 0.8, 1.0]} r={0.35} />
      <CardboardBox p={[2.0, 0, -1.8]} s={[1.0, 0.8, 0.8]} /><CardboardBox p={[2.9, 0, -1.2]} s={[0.8, 0.6, 0.7]} r={0.4} />
      {[[-3.2, 0.2], [-3.0, -0.5]].map(([x, z], i) => <Box key={i} s={[0.7, 0.5, 0.25]} c={i ? "#6a3a2a" : "#2a4a6a"} p={[x, 0.25, z]} r={[0, 0.3, 0]} o={1.6} />)}
      <group position={[3.0, 0.45, -2.5]}><Box s={[0.9, 0.9, 0.7]} c="#4a4e58" p={[0, 0, 0]} o={1.6} />{[-0.3, -0.1, 0.1, 0.3].map((x) => <Box key={x} s={[0.025, 0.85, 0.02]} c="#c8ccd4" p={[x, 0, 0.36]} o={0.6} cast={false} />)}</group>
      {/* jaring pengikat + rantai */}
      {Array.from({ length: 9 }, (_, i) => <Box key={`a${i}`} s={[0.02, 2.6, 0.02]} c="#c8a860" p={[-3.6 + i * 0.35, 1.5, -3.2]} r={[0, 0, 0.4]} o={0.5} cast={false} />)}
      {Array.from({ length: 9 }, (_, i) => <Box key={`b${i}`} s={[0.02, 2.6, 0.02]} c="#c8a860" p={[-3.6 + i * 0.35, 1.5, -3.2]} r={[0, 0, -0.4]} o={0.5} cast={false} />)}
      <P g={G.tor(0.08, 0.02, 6, 12)} c="#8a8e98" position={[1.5, 2.8, -3]} /><P g={G.tor(0.08, 0.02, 6, 12)} c="#8a8e98" position={[1.5, 2.6, -3]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh position={[-2, 3.1, -1]}><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color="#ffb070" toneMapped={false} /></mesh>
    </Scene>
  );
};

/* ================================================================ E. GUDANG BEA CUKAI LA */
export const LatarKotakE: React.FC<KP> = ({ embed, cam: camIn }) => {
  const cam: Cam = camIn ?? { pos: [0.3, 1.5, 7.2], look: [0.3, 1.5, -4], fov: 56, roll: 0 }; // depan lurus
  const hank: RetroParams = { ...HANK, ...BASE_FRONT, light: -1, turn: 0.35, expr: "kaget", armL: [-110, -70], armR: [110, 70], squash: -0.05 };
  const agen1: RetroParams = { ...AGEN1, ...BASE_FRONT, light: -1, turn: -0.35, armR: [40, 60], armL: [-12, 8] };
  const agen2: RetroParams = { ...AGEN2, ...BASE_FRONT, light: -1, turn: -0.2, armR: [14, 10], armL: [-14, 8] };
  return (
    <Scene embed={embed} cam={cam} sun={{ dir: [-10, 8, 4], color: "#fff0d0", intensity: 2.6 }} hemi={["#d8e4f0", "#7a6a6a", 1.1]} focus={[0, 0, -1]} gobo={{ pos: [-3.6, 5.4, -3.2], target: [0.4, 0, -0.8], intensity: 24, color: "#fff0d0" }}
      pts={[{ p: [0, 3.2, -1], i: 2.4, color: "#e8f4ff", dist: 10 }, { p: [3, 3.2, -2], i: 1.6, color: "#e8f4ff", dist: 8 }]} caption="E · GUDANG BEA CUKAI LOS ANGELES" sub="peti terbuka · Bryn muncul · agen FBI" dust={{ c: [0, 1.8, -1.5], s: [4, 2.6, 2] }}>
      <Shell w={9} d={9} h={4.2} k="lax" wall={drawCorrug} floor={(c, w, h) => { drawConcrete(c, w, h); }} ceil="#a8a49c" frep={[3, 3]} />
      <Window3 p={[-2.6, 2.4, -4.46]} w={2.4} h={1.8} view={drawLAView} k="lax-view" />
      <Sign p={[1.6, 3.2, -4.46]} w={3.4} h={0.7} txt="WELCOME TO LOS ANGELES" font="bold 56px Georgia" bg="#d8483a" fg="#fff4d8" />
      <Sign p={[4.2, 2.1, -4.46]} w={1.5} h={0.5} txt="CUSTOMS" font="bold 70px Impact" bg="#1f3a6a" fg="#fff" />
      {/* tabung neon */}
      {[-2, 2].map((x) => <Box key={x} s={[0.1, 0.06, 3.4]} m={retroMat({ color: "#f4fcff", emissive: "#e8f4ff", ei: 1.0 })} p={[x, 4.1, -1]} o={false} cast={false} />)}
      <Conveyor p={[0.4, 0, -1.2]} len={6.0} r={0} />
      <Crate p={[0.4, 0.92, -1.3]} open lid={2.0} r={0} />
      <Scale p={[-3.4, 0, -2.4]} />
      {/* rak + dus + meja stempel */}
      <group position={[3.7, 0, -3.4]}>{[0.5, 1.3, 2.1].map((y) => <Box key={y} s={[2.2, 0.06, 0.8]} c="#5a5e68" p={[0, y, 0]} />)}{[-1.05, 1.05].map((x) => <Box key={x} s={[0.06, 2.4, 0.8]} c="#5a5e68" p={[x, 1.2, 0]} />)}{[[-0.5, 0.5], [0.4, 0.5], [-0.3, 1.3], [0.6, 1.3], [0, 2.1]].map(([x, y], i) => <CardboardBox key={i} p={[x, y + 0.03, 0]} s={[0.55, 0.45, 0.5]} r={i * 0.1} />)}</group>
      <Box s={[1.6, 0.06, 0.8]} c="#6a4a2a" p={[-1.2, 0.9, -3.6]} /><Box s={[0.08, 0.9, 0.7]} c="#4a3220" p={[-1.9, 0.45, -3.6]} /><Box s={[0.08, 0.9, 0.7]} c="#4a3220" p={[-0.5, 0.45, -3.6]} />
      <Stamp p={[-1.5, 0.96, -3.6]} /><Clipboard p={[-1.0, 1.0, -3.55]} r={[-1.5, 0, 0.2]} />
      <Crowbar p={[1.3, 0.12, 0.2]} r={[Math.PI / 2, 0, 0.8]} />
      <Cone p={[2.4, 0, 0.3]} />
      <Palm p={[-4.0, 0, 1.4]} h={3.4} />
      {/* tokoh */}
      <RetroCard p={hank} position={[-0.9, 0, 1.1]} height={1.8} card={CARD} />
      <RetroCard p={agen1} position={[1.5, 0, 1.2]} height={1.8} card={CARD} />
      <RetroInHand p={agen1} position={[1.5, 0, 1.2]} height={1.8} cam={cam.pos} hand="R" off={[0, 0, 0.04]}><Magnifier p={[0, 0, 0]} /></RetroInHand>
      <RetroCard p={agen2} position={[2.0, 0, -0.3]} height={1.9} card={CARD} />
      <RetroCard p={{ ...BRYN, ...BASE_FRONT, light: -1, expr: "licik", armL: [-130, -40], armR: [130, 40] }} position={[0.45, 0.95, -1.4]} height={1.5} card={CARD} />
    </Scene>
  );
};

/* ================================================================ LEMBAR PROPERTI (ortografis) */
const CELL = [
  { n: "Peti 'COMPUTER'", el: () => <Crate p={[-0.5, 0, 0]} s={[0.95, 0.8, 0.9]} />, s: 0.8, y: -0.4 },
  { n: "Palu + paku + kotak paku", el: () => <><Hammer p={[-0.4, 0.2, 0]} r={[0, 0, 1.1]} /><NailBox p={[0.3, -0.1, 0]} />{[0, 1, 2].map((i) => <Nail key={i} p={[0.0 + i * 0.12, -0.2, 0.1]} r={[0, 0, 1.4]} />)}</>, s: 1.7, y: 0 },
  { n: "Gergaji", el: () => <Saw p={[0, 0, 0]} r={[0, 0, 0.2]} />, s: 2.0, y: 0 },
  { n: "Senter (menyala)", el: () => <Flashlight p={[0, -0.1, 0]} r={[0, 0, 0.5]} on beam={0.12} />, s: 3.0, y: -0.1 },
  { n: "Bantal", el: () => <Pillow p={[0, 0, 0]} />, s: 2.5, y: 0 },
  { n: "Botol air + botol kosong", el: () => <><Bottle p={[-0.1, 0, 0]} /><Bottle p={[0.12, 0, 0]} water={false} /></>, s: 4.2, y: 0 },
  { n: "Buku lagu", el: () => <Songbook p={[0, 0, 0]} r={[-1.3, 0, 0.2]} />, s: 3.0, y: 0 },
  { n: "Kaleng cat + kuas + papan stensil", el: () => <><PaintCan p={[-0.3, -0.1, 0]} /><Sign p={[0.35, 0.05, 0]} w={0.8} h={0.28} txt="COMPUTER" bg="#f6ead2" fg="#1c1410" font="bold 90px Impact" /></>, s: 1.5, y: 0 },
  { n: "Papan klip (bea cukai)", el: () => <Clipboard p={[0, 0, 0]} />, s: 3.0, y: 0 },
  { n: "Linggis", el: () => <Crowbar p={[0, 0, 0]} r={[0, 0, 0.5]} />, s: 2.2, y: 0 },
  { n: "Kaca pembesar (agen FBI)", el: () => <Magnifier p={[0, -0.1, 0]} />, s: 4.0, y: 0 },
  { n: "Stempel + bantalan", el: () => <Stamp p={[0, -0.05, 0]} />, s: 4.5, y: 0 },
  { n: "Timbangan kargo", el: () => <Scale p={[0, -0.3, 0]} />, s: 0.9, y: 0 },
  { n: "Dus kardus + kerucut", el: () => <><CardboardBox p={[-0.35, -0.2, 0]} s={[0.5, 0.4, 0.4]} /><Cone p={[0.35, -0.2, 0]} /></>, s: 1.6, y: 0 },
  { n: "Forklift (bisa mengangkat)", el: () => <Forklift p={[0, 0, 0]} r={-0.5} lift={0.7} />, s: 0.5, y: -0.7 },
  { n: "Troli bagasi", el: () => <Trolley p={[0, 0, 0]} r={-0.4} />, s: 1.0, y: -0.2 },
  { n: "Truk kargo", el: () => <Truck p={[0, 0, 0]} r={-0.7} />, s: 0.38, y: -0.6 },
  { n: "Pesawat jet 1960-an", el: () => <Jet p={[0, 0, 0]} r={0.6} s={0.7} />, s: 0.2, y: -0.4 },
  { n: "Menara kontrol", el: () => <Tower p={[0, 0, 0]} />, s: 0.1, y: -0.9 },
  { n: "Ban berjalan (conveyor)", el: () => <Conveyor p={[0, 0, 0]} len={3.0} r={0.4} />, s: 0.9, y: -0.5 },
  { n: "Mesin hitung + stempel meja", el: () => <><AddingMachine p={[-0.2, -0.1, 0]} /><Mug p={[0.25, -0.1, 0]} /></>, s: 2.6, y: 0 },
  { n: "Papan nama / kaktus", el: () => <><Sign p={[0, 0.1, 0]} w={0.9} h={0.3} txt="TIKET" font="bold 80px Georgia" /><Cactus p={[0.6, -0.2, 0]} /></>, s: 1.8, y: 0 },
  { n: "Palem", el: () => <Palm p={[0, -0.8, 0]} h={1.5} />, s: 0.6, y: 0 },
];
export const SheetPropsKotak: React.FC = () => {
  const COLS = 6, W = 2400, H = 1560, cw = W / COLS, ch = (H - 120) / 4, ppm = 100;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 75%, #c87058)", fontFamily: "Inter, sans-serif", color: "#22160f" }}>
      <ThreeCanvas orthographic width={W} height={H} shadows camera={{ position: [0, 0, 30], zoom: ppm, near: 0.1, far: 100 }}>
        <ToonRes />
        <hemisphereLight args={["#ffd6b0", "#9a6a7a", 1.3]} />
        <directionalLight position={[-6, 10, 14]} intensity={3.2} color="#ffd8a8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={9} shadow-camera-bottom={-9} />
        {CELL.map((it, i) => {
          const col = i % COLS, row = Math.floor(i / COLS);
          const x = (col + 0.5) * (cw / ppm) - W / ppm / 2, y = H / ppm / 2 - 1.0 - (row + 0.45) * (ch / ppm);
          return <group key={i} position={[x, y + it.y * 0.4, 0]} scale={[it.s * 1.5, it.s * 1.5, it.s * 1.5]} rotation={[0.28, -0.55, 0]}>{it.el()}</group>;
        })}
        <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.2, aoRadius: 0.5, bloom: 0.3 }} />
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 20, left: 40, fontSize: 46, fontWeight: 900 }}>"KOTAK KOMPUTER ITU BERSIN" · Lembar properti</div>
      {CELL.map((it, i) => {
        const col = i % COLS, row = Math.floor(i / COLS);
        return <div key={i} style={{ position: "absolute", left: col * cw, top: 100 + (row + 1) * ch - 40, width: cw, textAlign: "center", fontSize: 25, fontWeight: 800 }}>{it.n}</div>;
      })}
    </AbsoluteFill>
  );
};

export const LatarKotakCAtas: React.FC = () => <LatarKotakC top />;

/* ================================================================== */
/* DUNIA TUNGGAL: semua lokasi ada di SATU kanvas 3D (offset X per      */
/* lokasi, seperti peta game). Kamera bergerak di dalam dunia yang sama */
/* → stabil, satu pencahayaan per lokasi, tanpa render ulang adegan.    */
/* ================================================================== */
export type LokId = "A" | "B" | "C" | "D" | "E";
const OX: Record<LokId, number> = { A: 0, B: 200, C: 400, D: 600, E: 800 };
const LOKASI: Record<LokId, { C: React.FC<KP & { top?: boolean }>; look: { exposure?: number; bloom?: number; ao?: number; aoRadius?: number }; grade: string; name: string }> = {
  A: { C: LatarKotakA, look: {}, grade: "rgba(255,190,120,0.14)", name: "A · KANTOR STASIUN" },
  B: { C: LatarKotakB, look: {}, grade: "rgba(255,190,120,0.14)", name: "B · GUDANG" },
  C: { C: LatarKotakC, look: { ao: 1.0, aoRadius: 1.5 }, grade: "rgba(255,230,170,0.1)", name: "C · APRON BANDARA" },
  D: { C: LatarKotakD, look: { exposure: 1.35, bloom: 0.8 }, grade: "rgba(120,150,255,0.18)", name: "D · PALKA + PENAMPANG" },
  E: { C: LatarKotakE, look: {}, grade: "rgba(255,190,120,0.14)", name: "E · BEA CUKAI LA" },
};
export const DuniaKotak: React.FC<{ loc: LokId; cam: Cam; label?: boolean }> = ({ loc, cam, label = true }) => {
  const { width, height } = useVideoConfig();
  const L = LOKASI[loc];
  const wcam: Cam = { ...cam, pos: [cam.pos[0] + OX[loc], cam.pos[1], cam.pos[2]], look: [cam.look[0] + OX[loc], cam.look[1], cam.look[2]], roll: 0 };
  return (
    <AbsoluteFill style={{ background: "#0e0e18" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 800, position: wcam.pos }}>
        <ToonRes />
        <Rig cam={wcam} />
        {(Object.keys(LOKASI) as LokId[]).map((k) => {
          const C = LOKASI[k].C;
          return <group key={k} position={[OX[k], 0, 0]} visible={k === loc}><C embed cam={k === loc ? cam : undefined} top={k === "C" && loc === "C" && cam.pos[1] > 20} /></group>;
        })}
        <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.4, aoRadius: 0.7, bloom: 0.5, ...L.look }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 30% 35%, ${L.grade}, rgba(90,30,60,0.26))`, mixBlendMode: "soft-light" }} />
      {label && <div style={{ position: "absolute", left: 30, top: 150, padding: "10px 18px", borderRadius: 14, background: "rgba(34,22,15,0.78)", color: "#ffe8c0", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 36 }}>{L.name} · dunia tunggal (offset X {OX[loc]})</div>}
    </AbsoluteFill>
  );
};

/* uji gerak kamera dalam dunia: 6 shot × 60 frame, semua sejajar sumbu, roll 0 */
const lerpC = (a: Cam, b: Cam, k: number): Cam => { const t = k * k * (3 - 2 * k); const l = (x: number, y: number) => x + (y - x) * t; return { pos: [l(a.pos[0], b.pos[0]), l(a.pos[1], b.pos[1]), l(a.pos[2], b.pos[2])], look: [l(a.look[0], b.look[0]), l(a.look[1], b.look[1]), l(a.look[2], b.look[2])], fov: l(a.fov, b.fov), roll: 0 }; };
const MOVES: { loc: LokId; a: Cam; b: Cam; name: string }[] = [
  { loc: "A", name: "dolly-in lurus", a: { pos: [-0.45, 1.5, 4.6], look: [-0.45, 1.5, -4], fov: 54, roll: 0 }, b: { pos: [-0.45, 1.45, 2.6], look: [-0.45, 1.45, -4], fov: 54, roll: 0 } },
  { loc: "B", name: "truck samping (geser kiri → kanan)", a: { pos: [-1.2, 1.5, 6.4], look: [-1.2, 1.5, -4], fov: 58, roll: 0 }, b: { pos: [1.4, 1.5, 6.4], look: [1.4, 1.5, -4], fov: 58, roll: 0 } },
  { loc: "C", name: "tampak samping lurus, truck sepanjang apron", a: { pos: [-4, 1.5, 13.5], look: [-4, 1.5, -4], fov: 56, roll: 0 }, b: { pos: [5, 1.5, 13.5], look: [5, 1.5, -4], fov: 56, roll: 0 } },
  { loc: "D", name: "push-in lurus ke penampang", a: { pos: [0, 0.75, 4.2], look: [0, 0.75, -1], fov: 50, roll: 0 }, b: { pos: [0, 0.75, 2.4], look: [0, 0.75, -1], fov: 50, roll: 0 } },
  { loc: "E", name: "dolly-out lurus (mengungkap)", a: { pos: [0.3, 1.5, 4.8], look: [0.3, 1.5, -4], fov: 56, roll: 0 }, b: { pos: [0.3, 1.5, 7.6], look: [0.3, 1.5, -4], fov: 56, roll: 0 } },
  { loc: "C", name: "crane tampak atas lurus (turun)", a: { pos: [-2, 42, -8], look: [-2, 0, -8], fov: 50, roll: 0 }, b: { pos: [-2, 26, -8], look: [-2, 0, -8], fov: 50, roll: 0 } },
];
export const UjiKameraKotak: React.FC = () => {
  const f = useCurrentFrame();
  const i = Math.min(MOVES.length - 1, Math.floor(f / 60));
  const m = MOVES[i];
  return <DuniaKotak loc={m.loc} cam={lerpC(m.a, m.b, (f - i * 60) / 59)} label={false} />;
};
export const MOVES_INFO = MOVES.map((m) => m.name);
