/* ================================================================== */
/* KOMPLEKS TERHUBUNG: kantor stasiun → gudang → apron bandara.         */
/* Satu dunia 3D tanpa cut: kamera melintasi pintu & ruangan sepanjang  */
/* sumbu -Z (lurus, tanpa miring), lalu geser (truck) ke kanan di apron. */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { G, ToonRes } from "./three/toon";
import { Rig, Cam } from "./cinemaKit";
import { CinePost, Dust } from "./cinePost";
import { RetroSky } from "./three/RetroSky";
import { retroMat } from "./three/retroMat";
import { RetroParams } from "./three/drawRetro";
import { P, Box, Tex, RetroCard, RetroInHand, drawWall, drawWainscot, drawFloor, drawView, drawClock, drawCalendar, Desk, DeskLamp, AddingMachine, PaperStack, Mug, Cabinet, Plant, Cactus, CoatRack, Chair, PendantLamp, BRASS, WOOD_D } from "./UjiGayaRetro";
import { Crate, Hammer, Nail, NailBox, Saw, Flashlight, Pillow, Bottle, Songbook, PaintCan, Clipboard, Crowbar, Stamp, Scale, CardboardBox, Forklift, Trolley, Cone, Truck, Jet, Tower, Sign, Palm, drawPlanks } from "./three/retroProps";
import { BRYN, SEAMUS, DARA, MARLA } from "./CastKotak";
import { BASE_FRONT, life } from "./three/retroMotion";
import { CARD, poseOf, Window3, drawTimetable, drawMap, drawPhoto, drawConcrete, DF } from "./PratinjauKotak";

type Vec3 = [number, number, number];

/* ---------------------------------------------------------------- dinding berlubang pintu */
type Door = { cx: number; w: number; h: number };
const WallZ: React.FC<{ z: number; x0: number; x1: number; h: number; draw: DF; k: string; door?: Door; frame?: string }> = ({ z, x0, x1, h, draw, k, door, frame = "#6a4a2a" }) => {
  if (!door) return <Tex w={x1 - x0} h={h} px={1024} k={k} draw={draw} p={[(x0 + x1) / 2, h / 2, z]} />;
  const a = door.cx - door.w / 2, b = door.cx + door.w / 2;
  return (
    <group>
      <Tex w={a - x0} h={h} px={512} k={`${k}-l`} draw={draw} p={[(x0 + a) / 2, h / 2, z]} />
      <Tex w={x1 - b} h={h} px={512} k={`${k}-r`} draw={draw} p={[(b + x1) / 2, h / 2, z]} />
      <Tex w={door.w} h={h - door.h} px={512} k={`${k}-t`} draw={draw} p={[door.cx, (h + door.h) / 2, z]} />
      {[a, b].map((x) => <Box key={x} s={[0.14, door.h, 0.3]} c={frame} p={[x, door.h / 2, z]} />)}
      <Box s={[door.w + 0.28, 0.16, 0.3]} c={frame} p={[door.cx, door.h + 0.02, z]} />
    </group>
  );
};
const Ruang: React.FC<{ x0: number; x1: number; z0: number; z1: number; h: number; wall: DF; floor: DF; ceil: string; k: string; backDoor?: Door; frontWallDoor?: Door; wain?: DF; frep?: [number, number] }> = ({ x0, x1, z0, z1, h, wall, floor, ceil, k, backDoor, wain, frep = [2, 2] }) => {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return (
    <group>
      <Tex w={w} h={d} px={1024} k={`${k}-fl`} draw={floor} p={[cx, 0, cz]} r={[-Math.PI / 2, 0, 0]} rep={frep} />
      <WallZ z={z0} x0={x0} x1={x1} h={h} draw={wall} k={`${k}-bk`} door={backDoor} />
      <Tex w={d} h={h} px={1024} k={`${k}-l`} draw={wall} p={[x0, h / 2, cz]} r={[0, Math.PI / 2, 0]} />
      <Tex w={d} h={h} px={1024} k={`${k}-r`} draw={wall} p={[x1, h / 2, cz]} r={[0, -Math.PI / 2, 0]} />
      {wain && <><Tex w={d} h={0.9} px={1024} k={`${k}-wl`} draw={wain} p={[x0 + 0.02, 0.45, cz]} r={[0, Math.PI / 2, 0]} /><Tex w={d} h={0.9} px={1024} k={`${k}-wr`} draw={wain} p={[x1 - 0.02, 0.45, cz]} r={[0, -Math.PI / 2, 0]} />{!backDoor && <Tex w={w} h={0.9} px={1024} k={`${k}-wb`} draw={wain} p={[cx, 0.45, z0 + 0.02]} />}</>}
      {/* plafon menghalangi sinar matahari (castShadow) */}
      <mesh position={[cx, h, cz]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><planeGeometry args={[w, d]} /><primitive object={retroMat({ color: ceil, y0: -d / 2, y1: d / 2, grad: 0.3, side: THREE.DoubleSide })} attach="material" /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- ruangan */
const hands = (p: RetroParams, cam: Vec3, pos: Vec3, h: number, hand: "L" | "R", node: React.ReactNode, off: Vec3 = [0, 0, 0.04]) => <RetroInHand p={p} position={pos} height={h} cam={cam} hand={hand} off={off}>{node}</RetroInHand>;

const Kantor: React.FC<{ f: number }> = ({ f }) => {
  // Bryn menstempel lalu menatap foto ibu (lengan mengayun pelan), mata berkedip
  const st = Math.max(0, Math.sin(f * 0.16));
  const bryn: RetroParams = { ...BRYN, ...BASE_FRONT, ...life(f, 1), light: -1, expr: "sedih", armR: [34 + 20 * st, 74 - 30 * st], armL: [-14, 8], headTilt: -3 + 3 * Math.sin(f * 0.05) };
  return (
    <group>
      <Ruang x0={-3.5} x1={3.5} z0={-8} z1={3} h={3.4} wall={drawWall} floor={drawFloor} wain={drawWainscot} ceil="#f0d6b0" k="kk" backDoor={{ cx: 0, w: 1.3, h: 2.3 }} />
      <Window3 p={[-2.1, 2.0, -7.96]} w={2.0} h={1.5} view={drawView} k="kk-view" />
      <Sign p={[2.3, 2.75, -7.95]} w={1.7} h={0.45} txt="TIKET · TICKETS" font="bold 56px Georgia" />
      <Tex w={1.4} h={1.0} px={512} k="timetable" draw={drawTimetable} p={[-3.48, 2.0, -3.0]} r={[0, Math.PI / 2, 0]} o={2} />
      <Tex w={1.5} h={1.0} px={512} k="map" draw={drawMap} p={[-3.48, 2.0, -0.6]} r={[0, Math.PI / 2, 0]} o={2.5} />
      <group position={[2.7, 2.2, -7.96]}><P g={G.cyl(0.27, 0.27, 0.05, 28)} c="#c88a3a" rotation={[Math.PI / 2, 0, 0]} /><Tex w={0.4} h={0.4} k="jam" draw={drawClock} p={[0, 0, 0.03]} /></group>
      <Tex w={0.5} h={0.66} k="kalender" draw={drawCalendar} p={[3.2, 1.4, -7.95]} o={1.5} />
      {/* loket tiket di kanan pintu */}
      <Box s={[2.0, 1.0, 0.7]} c="#7a4a2a" p={[2.3, 0.5, -7.4]} /><Box s={[2.2, 0.08, 0.9]} c="#a86a3a" p={[2.3, 1.04, -7.4]} />
      <Box s={[1.7, 1.1, 0.04]} c="#8ad0e0" p={[2.3, 1.65, -7.7]} o={1.4} />
      {[-0.6, -0.2, 0.2, 0.6].map((x) => <Box key={x} s={[0.03, 1.1, 0.03]} m={retroMat({ color: BRASS, rough: 0.3, metal: 0.8 })} p={[2.3 + x, 1.65, -7.66]} o={1} />)}
      <Stamp p={[1.9, 1.09, -7.3]} />
      {/* meja Bryn (kiri), lorong tengah dibiarkan kosong untuk kamera */}
      <Desk p={[-2.0, 0, -4.2]} name="PETUGAS TIKET" /><DeskLamp p={[-2.7, 0.81, -4.3]} on={1.4} /><AddingMachine p={[-2.55, 0.81, -4.0]} r={-0.15} /><Mug p={[-2.3, 0.81, -4.35]} /><Cactus p={[-2.95, 0.81, -4.0]} /><PaperStack p={[-1.3, 0.81, -4.35]} n={7} r={0.2} />
      <group position={[-1.25, 0.86, -3.9]} rotation={[-0.3, -0.2, 0]}><Box s={[0.26, 0.32, 0.025]} c="#c8803a" p={[0, 0.16, 0]} o={1.4} /><Tex w={0.2} h={0.26} px={256} k="photo-ibu" draw={drawPhoto} p={[0, 0.16, 0.015]} /></group>
      <Chair p={[-2.0, 0, -5.2]} r={0} />
      <Cabinet p={[-3.0, 0, -7.2]} r={0.2} labels={["A–F", "G–M", "N–Z", "1965"]} />
      <CoatRack p={[3.0, 0, -1.0]} /><Plant p={[3.0, 0, 1.8]} s={1.5} />
      <group position={[1.6, 0, -2.0]}><P g={G.cyl(0.2, 0.17, 0.42, 14, true)} m={retroMat({ color: "#6a6e78", rough: 0.5, side: THREE.DoubleSide, y0: -0.2, y1: 0.2 })} position={[0, 0.21, 0]} /><P g={G.sph(0.09, 10, 8)} c="#f6f0e0" position={[0.05, 0.12, 0.05]} /></group>
      <PendantLamp p={[0, 2.7, -3.5]} on={0} />
      <pointLight position={[0, 2.5, -3.5]} intensity={2.6} distance={11} decay={1.4} color="#ffc070" />
      <pointLight position={[0, 2.5, 0.5]} intensity={1.4} distance={8} decay={1.4} color="#ffd8a0" />
      <RetroCard p={bryn} position={[-2.0, 0, -4.9]} height={1.9} card={CARD} />
    </group>
  );
};

const Gudang: React.FC<{ f: number }> = ({ f }) => {
  const seamus: RetroParams = { ...poseOf("hammer", f % 24, SEAMUS), ...life(f, 2) };
  const peek = 0.5 + 0.5 * Math.sin(f * 0.07); // Bryn naik-turun mengintip dari peti
  const dara: RetroParams = { ...DARA, ...BASE_FRONT, ...life(f, 3), light: -1, turn: 0.4, expr: "datar", armL: [-20, -20], armR: [40 + 8 * Math.sin(f * 0.1), 50] };
  const bryn: RetroParams = { ...BRYN, ...BASE_FRONT, ...life(f, 1), light: -1, expr: peek > 0.6 ? "licik" : "takut", armL: [-110, -60], armR: [40, 40], squash: 0.04, bob: -30 + 36 * peek, headTilt: 5 * Math.sin(f * 0.07) };
  const th = (() => { const P = seamus; const a = (P.armR ?? [0, 0]); return ((a[0] + a[1] + (P.pitch ?? 0)) * Math.PI) / 180 - Math.PI; })();
  const planks: DF = (c, w, h) => drawPlanks(c, w, h * 2, 17);
  return (
    <group>
      <Ruang x0={-4.5} x1={4.5} z0={-17} z1={-8} h={3.8} wall={planks} floor={(c, w, h) => { c.fillStyle = "#a8845c"; c.fillRect(0, 0, w, h); drawPlanks(c, w, h, 23); c.fillStyle = "rgba(255,230,180,0.18)"; c.fillRect(0, 0, w, h); }} ceil="#7a5a3a" k="gd" backDoor={{ cx: 0, w: 3.4, h: 3.0 }} />
      <Box s={[1.6, 3.0, 0.12]} c="#5a3a22" p={[-2.6, 1.5, -16.8]} /><Box s={[1.6, 3.0, 0.12]} c="#5a3a22" p={[2.6, 1.5, -16.8]} />
      <Sign p={[-3.0, 3.35, -16.95]} w={2.4} h={0.5} txt="PENYIMPANAN PERABOT" font="bold 54px Georgia" bg="#3a2a1a" fg="#f0d890" />
      <group position={[3.4, 1.9, -16.95]}><Box s={[1.8, 0.08, 0.14]} c={WOOD_D} p={[0, -0.3, 0]} /><Box s={[1.8, 0.08, 0.14]} c={WOOD_D} p={[0, 0.3, 0]} /><Saw p={[-0.5, 0, 0.1]} r={[0, 0, 0.2]} /><Hammer p={[0.1, 0.05, 0.1]} s={0.9} /><Crowbar p={[0.6, 0, 0.1]} r={[0, 0, 0.1]} /></group>
      {/* gugus aksi rapat di kiri lorong: peti+Bryn (tengah), Seamus memalu (kanan, dekat), Dara menstensil (belakang-kiri) */}
      <Crate p={[-1.3, 0, -12.4]} open lid={1.7} r={0} />
      <RetroCard p={bryn} position={[-1.3, 0.02, -12.45]} height={1.9} card={CARD} />
      <RetroCard p={seamus} position={[-0.5, 0, -12.0]} height={1.75} card={CARD} />
      <RetroInHand p={seamus} position={[-0.5, 0, -12.0]} height={1.75} cam={[-0.5, 1.5, -6]} hand="R" off={[0, 0, 0.05]} rot={[0, 0, th]}><Hammer p={[0, 0.14, 0]} s={0.9} /></RetroInHand>
      <RetroCard p={dara} position={[-2.2, 0, -13.2]} height={1.85} card={CARD} />
      <Sign p={[-2.2, 0.35, -12.7]} w={1.0} h={0.3} txt="COMPUTER" bg="#f6ead2" fg="#1c1410" font="bold 90px Impact" r={0} />
      <group position={[-2.6, 0, -11.0]}><Pillow p={[0, 0.07, 0]} r={[0, 0.5, 0]} /><Bottle p={[0.4, 0.1, 0.3]} r={[0, 0, 1.5]} /><Bottle p={[0.55, 0.1, -0.1]} r={[0, 0, 1.4]} water={false} /><Flashlight p={[-0.4, 0.04, 0.2]} r={[Math.PI / 2, 0, 0.7]} on /><Songbook p={[0.1, 0.02, 0.5]} r={[0, 0.5, 0]} /></group>
      <group position={[0.7, 0, -10.8]}><NailBox p={[0, 0, 0]} />{[0, 1, 2].map((i) => <Nail key={i} p={[0.25 + i * 0.12, 0.01, 0.1 + (i % 2) * 0.08]} r={[Math.PI / 2, 0, i]} />)}<PaintCan p={[-0.5, 0, 0.3]} /></group>
      {[[-4.0, -15.8], [-3.3, -16.3]].map(([x, z], i) => <P key={i} g={G.cyl(0.4, 0.4, 0.95, 18)} c={i ? "#6a7a8a" : "#9a5a3a"} position={[x, 0.48, z]} />)}
      <Box s={[1.4, 0.7, 0.8]} c="#d8b860" p={[4.0, 0.35, -15.8]} /><Box s={[1.2, 0.6, 0.8]} c="#c8a850" p={[3.9, 1.0, -15.9]} r={[0, 0.2, 0]} />
      <Trolley p={[3.4, 0, -13.5]} r={0} /><CardboardBox p={[3.3, 0.5, -13.5]} /><CardboardBox p={[3.9, 0, -9.0]} />
      <PendantLamp p={[0, 3.2, -12.5]} on={0} />
      <pointLight position={[0, 3.0, -12.5]} intensity={2.4} distance={11} decay={1.4} color="#ffc070" />
      <pointLight position={[-1.0, 2.2, -10.0]} intensity={1.6} distance={7} decay={1.4} color="#ffe0b0" />
    </group>
  );
};

const Apron: React.FC<{ f: number }> = ({ f }) => {
  const lift = 0.35 + 0.65 * (f < 330 ? 0 : Math.min(1, (f - 330) / 70)); // forklift mengangkat peti setelah kamera berhenti
  const point = 0.5 + 0.5 * Math.sin(f * 0.09);
  const marla: RetroParams = { ...MARLA, ...BASE_FRONT, ...life(f, 4), light: -1, turn: -0.3, expr: "datar", armL: [40, 60], armR: [-30 + 60 * point, 10 + 30 * point] };
  return (
    <group>
      <Tex w={260} h={200} px={1024} k="apron-k" draw={drawConcrete} p={[0, -0.01, -90]} r={[-Math.PI / 2, 0, 0]} rep={[22, 16]} />
      <Jet p={[12, 0, -42]} r={0} s={1.1} />
      <Tower p={[-26, 0, -60]} />
      <Truck p={[26, 0, -26]} r={Math.PI / 2} />
      <Forklift p={[-0.6, 0, -26]} r={Math.PI / 2} lift={lift} />
      <Crate p={[0.95, lift + 0.05, -26]} r={0} />
      <Trolley p={[8, 0, -24]} r={0} /><CardboardBox p={[8, 0.5, -24]} /><CardboardBox p={[8.4, 0.5, -23.8]} s={[0.4, 0.35, 0.4]} r={0.3} />
      <Trolley p={[11, 0, -26]} r={0} /><CardboardBox p={[11, 0.5, -26]} s={[0.7, 0.5, 0.5]} />
      <Scale p={[3.6, 0, -23.5]} />
      {[[3, -20], [-3, -19.5], [9, -19.5], [-7, -25]].map(([x, z], i) => <Cone key={i} p={[x, 0, z]} />)}
      <Sign p={[-3.5, 1.8, -27]} w={2.6} h={0.6} txt="CARGO · KARGO UDARA" font="bold 58px Georgia" />
      <P g={G.cyl(0.06, 0.06, 1.8, 8)} c="#3a3a40" position={[-3.5, 0.9, -27.05]} />
      <RetroCard p={marla} position={[1.9, 0, -22.4]} height={1.7} card={CARD} />
      {hands(marla, [0, 1.5, -10], [1.9, 0, -22.4], 1.7, "L", <Clipboard p={[0, 0, 0]} />)}
    </group>
  );
};

/* ---------------------------------------------------------------- dunia + kamera */
export const Kompleks: React.FC<{ cam: Cam; f: number }> = ({ cam, f }) => {
  const { width, height } = useVideoConfig();
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <AbsoluteFill style={{ background: "#ffb070" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 900, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        <RetroSky at={cam.pos} pal="siang" sunU={0.3} />
        <hemisphereLight args={["#cfe2ff", "#9a8a7a", 0.85]} />
        <primitive object={target} position={[0, 0, -14]} />
        <directionalLight target={target} position={[-24, 20, -6]} intensity={4.0} color="#fff0d8" castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096}
          shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0006} shadow-radius={3} />
        <Kantor f={f} />
        <Gudang f={f} />
        <Apron f={f} />
        <Dust center={[0, 2, -6]} size={[6, 2.4, 8]} n={160} frame={0} color="#fff0d0" />
        <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.2, aoRadius: 0.8, bloom: 0.5 }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 30% 35%, rgba(255,210,150,0.12), rgba(90,30,60,0.22))", mixBlendMode: "soft-light" }} />
    </AbsoluteFill>
  );
};

const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** JALUR KAMERA dengan titik berhenti (hold) di tiap aksi agar aksi terbaca jelas.
 *  Kunci: [frame, x, z, fov]. Semua sejajar sumbu, roll 0, horizontal. Hold = plateau dengan push-in pelan.
 *  HOLD 1 (f 0-95)   kantor: Bryn menstempel & menatap foto ibu
 *  HOLD 2 (f 200-275) gudang: Bryn mengintip dari peti, Seamus memalu, Dara menstensil
 *  HOLD 3 (f 365-430) apron: forklift mengangkat peti, Bu Marla menunjuk timbangan */
export const KOMPLEKS_FRAMES = 500;
const KEYS: [number, number, number, number][] = [
  [0, -2.0, 1.2, 50], [70, -2.0, -0.6, 48], [100, -2.0, -0.9, 48],
  [140, -0.2, -2.4, 56], [180, 0.0, -7.4, 62],
  [205, -1.0, -8.5, 64], [235, -1.0, -8.9, 62], [275, -1.0, -9.4, 60],
  [305, 0.9, -11.0, 60], [345, 0.9, -17.6, 62],
  [370, 0.9, -19.0, 52], [430, 0.9, -19.6, 50],
  [500, 8.5, -19.6, 56],
];
const kAt = (f: number): [number, number, number] => { if (f <= KEYS[0][0]) return [KEYS[0][1], KEYS[0][2], KEYS[0][3]]; for (let i = 0; i < KEYS.length - 1; i++) { const a = KEYS[i], b = KEYS[i + 1]; if (f <= b[0]) { const k = (f - a[0]) / (b[0] - a[0]); const e = k * k * (3 - 2 * k) * 0.5 + k * 0.5; return [lerp(a[1], b[1], e), lerp(a[2], b[2], e), lerp(a[3], b[3], e)]; } } const l = KEYS[KEYS.length - 1]; return [l[1], l[2], l[3]]; };
export const kamKompleks = (f: number): Cam => {
  let x = 0, z = 0, fv = 0; for (let d = -8; d <= 8; d++) { const c = kAt(Math.max(0, Math.min(KOMPLEKS_FRAMES - 1, f + d))); x += c[0]; z += c[1]; fv += c[2]; } x /= 17; z /= 17; fv /= 17;
  return { pos: [x, 1.5, z], look: [x, 1.5, z - 10], fov: fv, roll: 0 };
};
export const UjiKompleks: React.FC = () => { const f = useCurrentFrame(); return <Kompleks cam={kamKompleks(f)} f={f} />; };
