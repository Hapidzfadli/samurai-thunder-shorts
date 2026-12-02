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
import { P, Box, Tex, rnd, sweep, grain, RetroCard, RetroInHand, drawWall, drawWainscot, drawFloor, drawView, drawClock, drawCalendar, Desk, DeskLamp, AddingMachine, PaperStack, Mug, Cabinet, Plant, Cactus, CoatRack, Chair, PendantLamp, BRASS, WOOD_D } from "./UjiGayaRetro";
import { Crate, Hammer, Nail, NailBox, Saw, Flashlight, Pillow, Bottle, Songbook, PaintCan, Clipboard, Crowbar, Magnifier, Stamp, Scale, CardboardBox, Forklift, Trolley, Cone, Truck, Jet, Tower, Conveyor, Sign, Palm, drawPlanks } from "./three/retroProps";
import { BRYN, SEAMUS, DARA, MARLA, HANK, AGEN1, AGEN2 } from "./CastKotak";
import { BASE_FRONT, BASE_SIDE, ACTIONS, life, mixPose, walkSide, walkFront, phaseOf } from "./three/retroMotion";
import { CARD, poseOf, Window3, drawTimetable, drawMap, drawPhoto, drawConcrete, drawCorrug, drawLAView, DF } from "./PratinjauKotak";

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
/** dinding sejajar sumbu Z (bidang x = const) dengan satu lubang pintu */
const WallX: React.FC<{ x: number; z0: number; z1: number; h: number; draw: DF; k: string; rot: number; door?: { cz: number; w: number; h: number } }> = ({ x, z0, z1, h, draw, k, rot, door }) => {
  if (!door) return <Tex w={z1 - z0} h={h} px={1024} k={k} draw={draw} p={[x, h / 2, (z0 + z1) / 2]} r={[0, rot, 0]} />;
  const a = door.cz - door.w / 2, b = door.cz + door.w / 2;
  return (
    <group>
      <Tex w={a - z0} h={h} px={512} k={`${k}-a`} draw={draw} p={[x, h / 2, (z0 + a) / 2]} r={[0, rot, 0]} />
      <Tex w={z1 - b} h={h} px={512} k={`${k}-b`} draw={draw} p={[x, h / 2, (b + z1) / 2]} r={[0, rot, 0]} />
      <Tex w={door.w} h={h - door.h} px={512} k={`${k}-t`} draw={draw} p={[x, (h + door.h) / 2, door.cz]} r={[0, rot, 0]} />
      {[a, b].map((z) => <Box key={z} s={[0.3, door.h, 0.14]} c="#6a4a2a" p={[x, door.h / 2, z]} />)}
      <Box s={[0.3, 0.16, door.w + 0.28]} c="#6a4a2a" p={[x, door.h + 0.02, door.cz]} />
    </group>
  );
};
const Ruang: React.FC<{ x0: number; x1: number; z0: number; z1: number; h: number; wall: DF; floor: DF; ceil: string; k: string; backDoor?: Door; frontDoor?: Door; rightDoor?: { cz: number; w: number; h: number }; wain?: DF; frep?: [number, number] }> = ({ x0, x1, z0, z1, h, wall, floor, ceil, k, backDoor, frontDoor, rightDoor, wain, frep = [2, 2] }) => {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return (
    <group>
      <Tex w={w} h={d} px={1024} k={`${k}-fl`} draw={floor} p={[cx, 0, cz]} r={[-Math.PI / 2, 0, 0]} rep={frep} />
      <WallZ z={z0} x0={x0} x1={x1} h={h} draw={wall} k={`${k}-bk`} door={backDoor} />
      <Tex w={d} h={h} px={1024} k={`${k}-l`} draw={wall} p={[x0, h / 2, cz]} r={[0, Math.PI / 2, 0]} />
      <WallX x={x1} z0={z0} z1={z1} h={h} draw={wall} k={`${k}-r`} rot={-Math.PI / 2} door={rightDoor} />
      {(frontDoor) && <WallZ z={z1} x0={x0} x1={x1} h={h} draw={wall} k={`${k}-fr`} door={frontDoor} />}
      {wain && <><Tex w={d} h={0.9} px={1024} k={`${k}-wl`} draw={wain} p={[x0 + 0.02, 0.45, cz]} r={[0, Math.PI / 2, 0]} /><Tex w={d} h={0.9} px={1024} k={`${k}-wr`} draw={wain} p={[x1 - 0.02, 0.45, cz]} r={[0, -Math.PI / 2, 0]} />{!backDoor && <Tex w={w} h={0.9} px={1024} k={`${k}-wb`} draw={wain} p={[cx, 0.45, z0 + 0.02]} />}</>}
      {/* plafon menghalangi sinar matahari (castShadow) */}
      <mesh position={[cx, h, cz]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><planeGeometry args={[w, d]} /><primitive object={retroMat({ color: ceil, y0: -d / 2, y1: d / 2, grad: 0.3, side: THREE.DoubleSide })} attach="material" /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- ruangan */
const hands = (p: RetroParams, cam: Vec3, pos: Vec3, h: number, hand: "L" | "R", node: React.ReactNode, off: Vec3 = [0, 0, 0.04]) => <RetroInHand p={p} position={pos} height={h} cam={cam} hand={hand} off={off}>{node}</RetroInHand>;

const Kantor: React.FC<{ f: number; lit?: boolean }> = ({ f, lit = true }) => {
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
      {lit && <><pointLight position={[0, 2.5, -3.5]} intensity={2.6} distance={11} decay={1.4} color="#ffc070" />
      <pointLight position={[0, 2.5, 0.5]} intensity={1.4} distance={8} decay={1.4} color="#ffd8a0" /></>}
      <RetroCard p={bryn} position={[-2.0, 0, -4.9]} height={1.9} card={CARD} />
    </group>
  );
};

const Gudang: React.FC<{ f: number; lit?: boolean }> = ({ f, lit = true }) => {
  const planks: DF = (c, w, h) => drawPlanks(c, w, h * 2, 17);
  return (
    <group>
      <Ruang x0={-4.5} x1={4.5} z0={-17} z1={-8} h={3.8} wall={planks} floor={(c, w, h) => { c.fillStyle = "#a8845c"; c.fillRect(0, 0, w, h); drawPlanks(c, w, h, 23); c.fillStyle = "rgba(255,230,180,0.18)"; c.fillRect(0, 0, w, h); }} ceil="#7a5a3a" k="gd" backDoor={{ cx: 0, w: 3.4, h: 3.0 }} />
      <Box s={[1.6, 3.0, 0.12]} c="#5a3a22" p={[-2.6, 1.5, -16.8]} /><Box s={[1.6, 3.0, 0.12]} c="#5a3a22" p={[2.6, 1.5, -16.8]} />
      <Sign p={[-3.0, 3.35, -16.95]} w={2.4} h={0.5} txt="PENYIMPANAN PERABOT" font="bold 54px Georgia" bg="#3a2a1a" fg="#f0d890" />
      <group position={[3.4, 1.9, -16.95]}><Box s={[1.8, 0.08, 0.14]} c={WOOD_D} p={[0, -0.3, 0]} /><Box s={[1.8, 0.08, 0.14]} c={WOOD_D} p={[0, 0.3, 0]} /><Saw p={[-0.5, 0, 0.1]} r={[0, 0, 0.2]} /><Hammer p={[0.1, 0.05, 0.1]} s={0.9} /><Crowbar p={[0.6, 0, 0.1]} r={[0, 0, 0.1]} /></group>
      {/* aksi pembuka (Bryn masuk peti, dipaku, diangkat tukang) ada di komponen Aksi1 */}
      {f < 60 && <group position={[-2.6, 0, -11.0]}><Pillow p={[0, 0.07, 0]} r={[0, 0.5, 0]} /><Bottle p={[0.4, 0.1, 0.3]} r={[0, 0, 1.5]} /><Bottle p={[0.55, 0.1, -0.1]} r={[0, 0, 1.4]} water={false} /><Flashlight p={[-0.4, 0.04, 0.2]} r={[Math.PI / 2, 0, 0.7]} on /><Songbook p={[0.1, 0.02, 0.5]} r={[0, 0.5, 0]} /></group>}
      <group position={[0.7, 0, -10.8]}><NailBox p={[0, 0, 0]} />{[0, 1, 2].map((i) => <Nail key={i} p={[0.25 + i * 0.12, 0.01, 0.1 + (i % 2) * 0.08]} r={[Math.PI / 2, 0, i]} />)}<PaintCan p={[-0.5, 0, 0.3]} /></group>
      {[[-4.0, -15.8], [-3.3, -16.3]].map(([x, z], i) => <P key={i} g={G.cyl(0.4, 0.4, 0.95, 18)} c={i ? "#6a7a8a" : "#9a5a3a"} position={[x, 0.48, z]} />)}
      <Box s={[1.4, 0.7, 0.8]} c="#d8b860" p={[4.0, 0.35, -15.8]} /><Box s={[1.2, 0.6, 0.8]} c="#c8a850" p={[3.9, 1.0, -15.9]} r={[0, 0.2, 0]} />
      <Trolley p={[3.4, 0, -13.5]} r={0} /><CardboardBox p={[3.3, 0.5, -13.5]} /><CardboardBox p={[3.9, 0, -9.0]} />
      <PendantLamp p={[0, 3.2, -12.5]} on={0} />
      {lit && <><pointLight position={[0, 3.0, -12.5]} intensity={2.4} distance={11} decay={1.4} color="#ffc070" />
      <pointLight position={[-1.0, 2.2, -10.0]} intensity={1.6} distance={7} decay={1.4} color="#ffe0b0" /></>}
    </group>
  );
};

const crateAt = (f: number): { p: Vec3; tilt: number } => {
  const u = clamp((f - 440) / 100);
  if (f < 440) return { p: [DOOR_X, 0.0, RAMP_Z0], tilt: 0 };
  if (u < 1) return { p: [DOOR_X, 0.1 + HOLD_FLOOR * u, RAMP_Z0 + (RAMP_Z1 - RAMP_Z0) * u], tilt: RAMP_ANG };
  const v = clamp((f - 540) / 40);
  return { p: [DOOR_X, 0.1 + HOLD_FLOOR, RAMP_Z1 + (-34.55 - RAMP_Z1) * v], tilt: RAMP_ANG * (1 - v) };
};
const Apron: React.FC<{ f: number }> = ({ f }) => {
  const point = 0.5 + 0.5 * Math.sin(f * 0.09);
  const marla: RetroParams = { ...MARLA, ...BASE_FRONT, ...life(f, 4), light: -1, turn: -0.3, expr: "datar", armL: [40, 60], armR: [-30 + 60 * point, 10 + 30 * point] };
  const ca = crateAt(f);
  return (
    <group>
      <Tex w={160} h={150} px={1024} k="apron-k" draw={drawConcrete} p={[0, -0.01, -70]} r={[-Math.PI / 2, 0, 0]} rep={[14, 12]} />
      <JetD />
      <Ramp />
      {f >= 440 && f < 580 && <group position={ca.p} rotation={[ca.tilt, 0, 0]}><Crate p={[0, 0, 0]} r={0} /></group>}
      <Tower p={[-26, 0, -60]} />
      <Truck p={[26, 0, -26]} r={Math.PI / 2} />
      <Forklift p={[-2.6, 0, -26]} r={Math.PI / 2} lift={0.35} />
      <Trolley p={[8, 0, -24]} r={0} /><CardboardBox p={[8, 0.5, -24]} /><CardboardBox p={[8.4, 0.5, -23.8]} s={[0.4, 0.35, 0.4]} r={0.3} />
      <Trolley p={[11, 0, -26]} r={0} /><CardboardBox p={[11, 0.5, -26]} s={[0.7, 0.5, 0.5]} />
      <Scale p={[3.9, 0, -23.5]} />
      {[[3, -20], [-3, -19.5], [9, -19.5], [-7, -25]].map(([x, z], i) => <Cone key={i} p={[x, 0, z]} />)}
      <Sign p={[-4.5, 1.8, -27]} w={2.6} h={0.6} txt="CARGO · KARGO UDARA" font="bold 58px Georgia" />
      <P g={G.cyl(0.06, 0.06, 1.8, 8)} c="#3a3a40" position={[-4.5, 0.9, -27.05]} />
      <RetroCard p={marla} position={[2.5, 0, -22.6]} height={1.7} card={CARD} />
      {hands(marla, [0, 1.5, -10], [2.5, 0, -22.6], 1.7, "L", <Clipboard p={[0, 0, 0]} />)}
    </group>
  );
};


/* ================================================================== */
/* AKSI 1 (f0-440): Bryn masuk peti → tutup ditutup → dipaku → dua tukang */
/* mengangkat & membawa peti ke apron. Narasi mengikuti aksi ini.        */
/* ================================================================== */
const e01 = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
const CARRY: [number, number, number, number][] = [[205, -1.3, -12.4, 0], [235, -1.3, -12.4, 0.65], [262, -0.3, -13.3, 0.65], [285, 0.9, -14.2, 0.65], [305, 0.9, -17.0, 0.65], [340, 0.9, -21.5, 0.65], [380, 0.9, -24.2, 0.65], [400, 0.9, -24.5, 0.65], [425, 0.9, -24.5, 0], [440, 0.9, -26.0, 0]];
const crateNow = (f: number): [number, number, number] => {
  if (f <= CARRY[0][0]) return [CARRY[0][1], CARRY[0][3], CARRY[0][2]];
  for (let i = 0; i < CARRY.length - 1; i++) { const a = CARRY[i], b = CARRY[i + 1]; if (f <= b[0]) { const k = (f - a[0]) / (b[0] - a[0]); return [lerpN(a[1], b[1], k), lerpN(a[3], b[3], e01(k)), lerpN(a[2], b[2], k)]; } }
  const l = CARRY[CARRY.length - 1]; return [l[1], l[3], l[2]];
};
const walkedTo = (f: number) => { let d = 0, p = crateNow(205); for (let g = 206; g <= f; g++) { const q = crateNow(g); d += Math.hypot(q[0] - p[0], q[2] - p[2]); p = q; } return d; };
const Aksi1: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 440) return null;
  const [cx, cy, cz] = crateNow(f);
  const lid = f < 92 ? 1.7 : f < 112 ? lerpN(1.7, 0, e01((f - 92) / 20)) : 0;
  const CROUCH = ACTIONS.find((a) => a.id === "crouch")!.pose(20);
  // ---- Bryn: berjalan ke peti (hadap kiri), melangkah masuk, jongkok, tenggelam sebelum tutup menutup
  let bx = 0.9;
  if (f < 60) bx = lerpN(0.9, -0.75, f / 60); else bx = lerpN(-0.75, -1.25, e01((f - 60) / 32));
  const wph = phaseOf(Math.abs(0.9 - Math.min(bx, 0.9)) , 1.9);
  const kc = e01((f - 62) / 26);
  const bPose = mixPose(walkSide(wph, f < 62 ? 1 : Math.max(0.2, 1 - kc)), { ...BASE_SIDE, ...CROUCH }, kc);
  const bryn: RetroParams = { ...BRYN, ...BASE_SIDE, ...bPose, ...life(f, 1), light: -1, expr: f < 62 ? "licik" : "takut" };
  const bh = f < 85 ? 1.9 : lerpN(1.9, 1.1, e01((f - 85) / 24));
  // ---- Seamus: mengamati, lalu memalu (berdiri), lalu mengangkat
  const hitsT = (f - 96) % 24;
  const seamusSide: RetroParams = f < 96 ? { ...SEAMUS, ...BASE_SIDE, ...life(f, 2), light: -1, expr: "takut", pitch: 6 } : { ...SEAMUS, ...poseOf("hammerStand", hitsT, SEAMUS), ...life(f, 2), light: -1, expr: "takut" };
  const th = (() => { const P = seamusSide; const a = (P.armR ?? [0, 0]); return ((a[0] + a[1] + (P.pitch ?? 0)) * Math.PI) / 180 - Math.PI; })();
  const carrying = f >= 205 && f < 402;
  const ph = phaseOf(walkedTo(Math.min(f, 400)), 1.75, false);
  const walking = f >= 262 && f < 400;
  const lift = 0.14 * (1 - e01((f - 205) / 30));
  const seamusCarry: RetroParams = { ...SEAMUS, ...(walking ? walkFront(ph, true, 0.85) : { ...BASE_FRONT, back: true }), ...life(f, 2), back: true, light: -1, armR: [62, 4], armL: [14, -6], squash: lift, expr: "takut" };
  const daraCarry: RetroParams = { ...DARA, ...(walking ? walkFront(ph + 0.5, true, 0.85) : { ...BASE_FRONT, back: true }), ...life(f, 3), back: true, light: -1, armL: [-62, -4], armR: [-14, 6], squash: lift, expr: "datar" };
  const stopped = f >= 402;
  const seamusStop: RetroParams = { ...SEAMUS, ...BASE_FRONT, ...life(f, 2), light: -1, expr: "senang", armR: [-30 - 20 * Math.sin(f * 0.15), 20] };
  const daraStop: RetroParams = { ...DARA, ...BASE_FRONT, ...life(f, 3), light: -1, expr: "datar" };
  const daraSide: RetroParams = { ...DARA, ...BASE_SIDE, ...life(f, 3), light: -1, expr: "datar", armR: f >= 92 && f < 118 ? [96, 12] : [8, 8], pitch: f >= 92 && f < 118 ? 10 : 0 };
  const hits = f < 108 ? 0 : Math.min(5, Math.floor((f - 108) / 24) + 1);
  return (
    <group>
      <group position={[cx, cy, cz]}><Crate p={[0, 0, 0]} open lid={lid} r={0} /></group>
      {/* paku di tutup peti: masuk satu per satu tiap pukulan */}
      {f >= 100 && f < 205 && [0, 1, 2, 3, 4].map((i) => <Nail key={i} p={[cx - 0.4 + i * 0.2, 0.9 - (hits > i ? 0.045 : 0), cz + 0.26]} r={[0, 0, 0]} />)}
      {f < 112 && <RetroCard p={bryn} position={[bx, 0.02, -12.45]} height={bh} card={{ ...CARD, flip: true }} />}
      {f < 205 && <><RetroCard p={seamusSide} position={[-2.0, 0, -12.2]} height={1.75} card={CARD} />
        {f >= 96 && <RetroInHand p={seamusSide} position={[-2.0, 0, -12.2]} height={1.75} cam={[-0.5, 1.5, -6]} hand="R" off={[0, 0, 0.05]} rot={[0, 0, th]}><Hammer p={[0, 0.14, 0]} s={0.9} /></RetroInHand>}
        <RetroCard p={daraSide} position={[-0.35, 0, -13.3]} height={1.85} card={{ ...CARD, flip: true }} /></>}
      {carrying && <><RetroCard p={seamusCarry} position={[cx - 0.85, 0, cz + 0.5]} height={1.75} card={CARD} /><RetroCard p={daraCarry} position={[cx + 0.85, 0, cz + 0.5]} height={1.85} card={CARD} /></>}
      {stopped && <><RetroCard p={seamusStop} position={[0.15, 0, -24.0]} height={1.75} card={CARD} /><RetroCard p={daraStop} position={[1.85, 0, -24.1]} height={1.85} card={CARD} /></>}
    </group>
  );
};

/* ================================================================== */
/* PESAWAT DENGAN PINTU KARGO + PALKA (D) — kamera masuk lewat pintu     */
/* ================================================================== */
const JX = -2.84, JZ = -34, JS = 1.1;          // pintu kargo jatuh di x dunia = 0.9
const DOOR_X = JX + 3.4 * JS;                  // 0.9
const HOLD_FLOOR = 2.4;
const JetD: React.FC = () => {
  const R = 1.4;
  const fus = (c = "#f0e6d0") => c;
  const arcStart = (10 * Math.PI) / 180, arcLen = (300 * Math.PI) / 180; // celah pintu: θ -50°…+10° (sisi +Z)
  return (
    <group position={[JX, 0, JZ]} scale={[JS, JS, JS]}>
      <P g={G.cyl(R, R, 9.4, 28)} c={fus()} position={[-2.8, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.sph(R, 24, 14)} c={fus()} position={[-7.5, 3.2, 0]} scale={[1.7, 1, 1]} />
      <P g={G.cyl(R, R, 3.0, 28, true, arcStart, arcLen)} m={retroMat({ color: "#f0e6d0", y0: -1.4, y1: 1.4 })} o={false} position={[3.4, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.cyl(R, R, 2.5, 28)} c={fus()} position={[6.15, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.sph(R, 24, 14)} c={fus()} position={[7.4, 3.2, 0]} scale={[1.6, 0.85, 0.85]} />
      {/* bingkai pintu */}
      <Box s={[3.2, 0.12, 0.14]} c="#8a2a22" p={[3.4, 3.46, 1.38]} o={1.6} /><Box s={[3.2, 0.12, 0.14]} c="#8a2a22" p={[3.4, 2.1, 0.92]} o={1.6} />
      {[1.9, 4.9].map((x) => <Box key={x} s={[0.12, 1.45, 0.14]} c="#8a2a22" p={[x, 2.78, 1.15]} o={1.6} />)}
      <Box s={[9.0, 0.24, 0.06]} c="#d8483a" p={[-2.6, 3.0, 1.37]} o={1} cast={false} />
      {Array.from({ length: 14 }, (_, i) => { const x = -6.4 + i * 0.58; return <Box key={i} s={[0.3, 0.3, 0.06]} c="#2a3a58" p={[x, 3.75, 1.3]} o={0.8} cast={false} />; })}
      {/* sayap rendah di depan pintu + mesin di bawah sayap */}
      <Box s={[3.5, 0.2, 14]} c="#e8e0cc" p={[-3.0, 2.3, 0]} />
      {[-1, 1].map((d) => <Box key={d} s={[3.8, 0.18, 6.5]} c="#e8e0cc" p={[-3.0, 2.35, d * 4.4]} r={[0, d * -0.45, 0]} />)}
      {[-1, 1].map((d) => <P key={d} g={G.cyl(0.5, 0.45, 2.2, 16)} c="#a8aab4" position={[-3.6, 1.75, d * 3.4]} rotation={[0, 0, Math.PI / 2]} />)}
      <Box s={[0.5, 4.2, 0.2]} c="#d8483a" p={[7.0, 5.2, 0]} r={[0, 0, -0.35]} o={1.6} /><Box s={[2.2, 0.14, 5.2]} c="#e8e0cc" p={[7.3, 3.5, 0]} />
      {[[-6, 0], [-3, -1.2], [-3, 1.2]].map(([x, z]) => <group key={`${x}${z}`}><Box s={[0.18, 1.4, 0.18]} c="#5a5e68" p={[x, 1.2, z]} /><P g={G.cyl(0.4, 0.4, 0.25, 14)} c="#1c1c22" position={[x, 0.42, z]} rotation={[Math.PI / 2, 0, 0]} o={1.4} /></group>)}
    </group>
  );
};
const RAMP_Z0 = -26, RAMP_Z1 = -33.0, RAMP_ANG = Math.atan(HOLD_FLOOR / (RAMP_Z0 - RAMP_Z1));
const Ramp: React.FC = () => (
  <group>
    <Box s={[1.5, 0.12, Math.hypot(HOLD_FLOOR, RAMP_Z0 - RAMP_Z1)]} c="#4a4e58" p={[DOOR_X, HOLD_FLOOR / 2 - 0.06, (RAMP_Z0 + RAMP_Z1) / 2]} r={[RAMP_ANG, 0, 0]} />
    {[-0.78, 0.78].map((d) => <Box key={d} s={[0.08, 0.14, Math.hypot(HOLD_FLOOR, RAMP_Z0 - RAMP_Z1)]} c="#e8873a" p={[DOOR_X + d, HOLD_FLOOR / 2 + 0.04, (RAMP_Z0 + RAMP_Z1) / 2]} r={[RAMP_ANG, 0, 0]} o={1.2} />)}
    {[-0.6, 0.6].map((d) => <Box key={d} s={[0.1, HOLD_FLOOR - 0.2, 0.1]} c="#3a3e48" p={[DOOR_X + d, (HOLD_FLOOR - 0.2) / 2, RAMP_Z1 + 0.5]} />)}
    <Box s={[3.4, 0.12, 1.4]} c="#4a4e58" p={[DOOR_X, HOLD_FLOOR - 0.06, -33.0 + 0.3]} />
  </group>
);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const HoldD: React.FC<{ f: number; lit?: boolean }> = ({ f, lit = true }) => {
  const bryn: RetroParams = { ...poseOf("curl", f % 30, BRYN), ...life(f, 1), expr: f % 90 < 45 ? "takut" : "meringis", view: "side", light: -1 };
  const cx = DOOR_X, cz = -34.55, z0 = -35.8, z1 = -32.9, w = 7.6;
  const wallC = "#3a3e4a";
  return (
    <group>
      <Box s={[w, 0.12, z1 - z0]} c="#4a4e5a" p={[cx, HOLD_FLOOR - 0.06, (z0 + z1) / 2]} />
      <Box s={[w, 0.1, z1 - z0]} c="#2a2d38" p={[cx, 4.5, (z0 + z1) / 2]} />
      <Box s={[w, 2.1, 0.1]} c={wallC} p={[cx, 3.45, z0]} />
      {[-1, 1].map((d) => <Box key={d} s={[0.1, 2.1, z1 - z0]} c={wallC} p={[cx + d * w / 2, 3.45, (z0 + z1) / 2]} />)}
      {Array.from({ length: 9 }, (_, i) => <Box key={i} s={[0.1, 2.1, 0.12]} c="#2a2d38" p={[cx - 3.5 + i * 0.875, 3.45, z0 + 0.1]} o={1} cast={false} />)}
      <Box s={[w - 0.4, 0.06, 0.06]} c="#c8c040" p={[cx, 3.0, z0 + 0.08]} o={0.8} cast={false} />
      {/* peti penampang + isi */}
      <Crate p={[cx, HOLD_FLOOR, cz]} cut r={0} />
      <Pillow p={[cx - 0.3, HOLD_FLOOR + 0.12, cz + 0.1]} r={[0, 0.2, 0]} />
      <Bottle p={[cx + 0.3, HOLD_FLOOR + 0.12, cz + 0.3]} r={[0, 0, 1.5]} /><Bottle p={[cx + 0.4, HOLD_FLOOR + 0.12, cz + 0.1]} r={[0, 0, 1.4]} water={false} />
      <Songbook p={[cx + 0.1, HOLD_FLOOR + 0.03, cz + 0.4]} r={[0, 0.3, 0]} /><Hammer p={[cx - 0.35, HOLD_FLOOR + 0.05, cz + 0.35]} r={[Math.PI / 2, 0, 0.5]} s={0.9} />
      <Flashlight p={[cx + 0.2, HOLD_FLOOR + 0.5, cz + 0.05]} r={[0, 0, -1.2]} on beam={1.1} />
      <RetroCard p={bryn} position={[cx - 0.08, HOLD_FLOOR + 0.06, cz]} height={1.5} card={{ ...CARD, tint: "#e8f0ff", shade: "#b8c0e0" }} />
      {/* tumpukan lain + jaring */}
      <Crate p={[cx - 2.4, HOLD_FLOOR, -34.6]} s={[1.3, 1.0, 1.1]} r={0} /><Crate p={[cx + 2.5, HOLD_FLOOR, -34.4]} s={[1.2, 0.9, 1.1]} r={0} />
      <CardboardBox p={[cx - 2.0, HOLD_FLOOR, -33.4]} s={[0.7, 0.5, 0.6]} r={0.3} />
      {Array.from({ length: 7 }, (_, i) => <Box key={`n${i}`} s={[0.02, 2.0, 0.02]} c="#c8a860" p={[cx + 3.0, 3.45, z0 + 0.2 + i * 0.22]} o={0.4} cast={false} />)}
      {lit && <><pointLight position={[cx, 4.1, -34]} intensity={2.4} distance={7} decay={1.5} color="#ffb070" />
      <pointLight position={[cx + 0.3, 3.2, -33.4]} intensity={1.6} distance={5} decay={1.5} color="#fff2b0" /></>}
    </group>
  );
};

/* ================================================================== */
/* AWAN untuk penerbangan Melbourne → Los Angeles (ada paralaks)        */
/* ================================================================== */
const Awan: React.FC = () => {
  const r = rnd(77);
  const puffs = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ x: -40 + (i / 89) * 380 + (r() - 0.5) * 20, y: 50 + r() * 120, z: -80 + r() * 150, s: 7 + r() * 16, c: r() > 0.5 ? "#fff6f2" : "#ffd6dc" })).map((q) => (Math.abs(q.z + 19) < 20 + q.s * 1.6 && Math.abs(q.y - 120) < 45 + q.s ? { ...q, z: -19 + (q.z > -19 ? 1 : -1) * (22 + q.s * 1.7) } : q)), []);
  return (
    <group>
      {puffs.map((q, i) => (
        <group key={i} position={[q.x, q.y, q.z]} scale={[q.s, q.s * 0.55, q.s * 0.7]}>
          {[[0, 0, 0, 1], [0.9, -0.1, 0.1, 0.8], [-0.9, -0.15, 0, 0.75], [0.3, 0.45, 0, 0.7], [1.6, -0.2, 0, 0.5]].map(([x, y, z, k], j) => <P key={j} g={G.sph(1, 14, 10)} c={q.c} o={1.2} position={[x, y, z]} scale={[k, k, k]} cast={false} />)}
        </group>
      ))}
    </group>
  );
};

/* ================================================================== */
/* LOS ANGELES: apron + gudang bea cukai (E) + kabin pesawat (F)         */
/* ================================================================== */
const LA_X = 300;
const drawWinSky: DF = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#5a9ae0"); g.addColorStop(1, "#d8ecfa"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; [[0.3, 0.6, 40], [0.7, 0.4, 30]].forEach(([x, y, r2]) => { c.beginPath(); c.arc(w * x, h * y, r2, 0, 7); c.arc(w * x + r2, h * y + 6, r2 * 0.8, 0, 7); c.fill(); }); };
/* ---- Bea cukai LA v2: pindai sinar-X → alarm → buka peti dengan linggis → Bryn muncul → blitz kamera → telex.
   Frame = frame "garis waktu lama" (fo). Sisipan layar X-ray menutup fo 1185-1265 (kamera & tokoh berpindah tersembunyi). */
const SC_X = LA_X - 0.8;                       // pusat pemindai
const CR_X1 = LA_X + 3.0;                      // peti berhenti
const crateXL = (f: number) => f < 1130 ? LA_X - 3.8 : f < 1175 ? lerpN(LA_X - 3.8, SC_X, e01((f - 1130) / 45)) : f < 1215 ? SC_X : f < 1255 ? lerpN(SC_X, CR_X1, e01((f - 1215) / 40)) : CR_X1;
const Pemindai: React.FC<{ f: number }> = ({ f }) => {
  const x = SC_X, z = -46.2, on = f >= 1160 && f < 1262;
  const flash = on && Math.floor(f / 5) % 2 === 0;
  const W = (s: [number, number, number], c: string, p: Vec3, o = 1.4) => <Box s={s} c={c} p={p} o={o} />;
  return (
    <group>
      {W([0.34, 2.3, 1.5], "#6a7a8a", [x - 0.77, 1.15, z])}{W([0.34, 2.3, 1.5], "#6a7a8a", [x + 0.77, 1.15, z])}{W([1.88, 0.5, 1.5], "#6a7a8a", [x, 2.05, z])}
      {[0, 1, 2, 3, 4].map((i) => W([0.34, 0.1, 1.52], i % 2 ? "#e8c030" : "#2a2a30", [x - 0.77, 0.3 + i * 0.1, z], 0.8))}
      {[0, 1, 2, 3, 4].map((i) => W([0.34, 0.1, 1.52], i % 2 ? "#e8c030" : "#2a2a30", [x + 0.77, 0.3 + i * 0.1, z], 0.8))}
      {[-0.35, 0, 0.35].map((dz) => W([1.2, 0.04, 0.05], on ? "#8aff9a" : "#2a4a30", [x, 1.85, z + dz], 0.6))}
      {[-0.5, 0, 0.5].map((dx) => W([0.18, 0.7, 0.03], "#33363e", [x + dx - 0.2, 1.5, z + 0.74], 0.5))}
      <Sign p={[x, 2.45, z + 0.78]} w={1.3} h={0.34} txt="X-RAY" font="bold 62px Impact" bg="#1a1a20" fg="#8aff9a" />
      {/* lampu alarm */}
      <group position={[x + 1.05, 2.45, z + 0.7]}>
        <Box s={[0.22, 0.22, 0.22]} c={flash ? "#ff3020" : "#5a1a14"} o={1} cast={false} />
        {flash && <pointLight intensity={5} distance={7} decay={1.5} color="#ff3a2a" position={[0, 0.1, 0.6]} />}
      </group>
      {on && <pointLight position={[x, 1.2, z + 0.9]} intensity={3.0} distance={5} decay={1.6} color="#8aff9a" />}
    </group>
  );
};
const Konsol: React.FC<{ f: number }> = ({ f }) => {
  const x = LA_X + 1.3, z = -44.9;
  const lever = f >= 1135 && f < 1165 ? e01((f - 1135) / 12) : f >= 1165 ? 1 : 0;
  return (
    <group position={[x, 0, z]}>
      <Box s={[0.9, 0.9, 0.6]} c="#4a5058" p={[0, 0.45, 0]} o={1.3} />
      <Box s={[0.9, 0.06, 0.66]} c="#2a2e34" p={[0, 0.93, 0]} o={1} />
      <Box s={[0.64, 0.5, 0.4]} c="#33363e" p={[0, 1.2, -0.05]} o={1.2} />
      <Tex w={0.52} h={0.38} px={256} k="xray-mon" draw={(c, W, H) => { c.fillStyle = "#0a2a14"; c.fillRect(0, 0, W, H); c.strokeStyle = "#5aff7a"; c.lineWidth = 3; c.strokeRect(W * 0.18, H * 0.25, W * 0.64, H * 0.5); c.beginPath(); c.arc(W * 0.5, H * 0.42, 14, 0, 7); c.stroke(); c.beginPath(); c.ellipse(W * 0.5, H * 0.6, 22, 16, 0, 0, 7); c.stroke(); c.fillStyle = "#5aff7a"; c.font = "bold 18px monospace"; c.fillText("NO.4471", W * 0.08, H * 0.12); }} basic p={[0, 1.2, 0.16]} />
      <group position={[0.28, 0.98, 0.1]} rotation={[0, 0, -0.8 + 1.4 * lever]}><P g={G.cyl(0.02, 0.02, 0.3, 8)} c="#c8383a" position={[0, 0.15, 0]} /><P g={G.sph(0.045, 10)} c="#e8d040" position={[0, 0.3, 0]} /></group>
    </group>
  );
};
const Telex: React.FC<{ f: number }> = ({ f }) => {
  const x = LA_X + 5.2, z = -45.0, paper = clamp((f - 1440) / 70) * 0.4;
  return (
    <group position={[x, 0, z]}>
      <Box s={[1.1, 0.78, 0.7]} c="#6a5a42" p={[0, 0.39, 0]} o={1.4} />
      <Box s={[0.6, 0.4, 0.5]} c="#3a3e46" p={[-0.1, 0.98, 0]} o={1.3} />
      <Box s={[0.5, 0.05, 0.3]} c="#d8d0b8" p={[-0.1, 1.2, -0.12]} o={0.8} />
      <Box s={[0.34, 0.03 + paper, 0.01]} c="#f8f2e0" p={[-0.1, 1.2 + (0.03 + paper) / 2, -0.28]} o={0.4} />
      <P g={G.cyl(0.07, 0.07, 0.16, 12)} c="#2a2a30" position={[0.35, 0.86, 0.12]} />
    </group>
  );
};
const BeaLA: React.FC<{ f: number }> = ({ f }) => {
  const X = LA_X, bz = -46.25;
  const cx = crateXL(f);
  const sw = Math.sin(f * 0.55);
  // ---- fase: lid & Bryn
  const prying = f >= 1275 && f < 1335;
  const lid = f < 1275 ? 0 : f < 1305 ? 0.07 + 0.10 * Math.max(0, sw) * e01((f - 1275) / 10) : f < 1335 ? lerpN(0.12, 1.7, e01((f - 1305) / 22)) : 1.7;
  const open = f >= 1275;
  const pop = e01((f - 1330) / 18);                 // Bryn naik dari peti
  const wave = f >= 1348 ? Math.sin((f - 1348) * 0.4) : 0;
  const bryn: RetroParams = { ...BRYN, ...BASE_FRONT, ...life(f, 1), light: -1, expr: f < 1360 ? "kaget" : "licik", armL: [-24, 8], armR: f >= 1348 ? [150 + 12 * wave, 20 + 14 * wave] : [30, 8] };
  // ---- Hank (clipboard → memegang linggis → kaget)
  const hx = f < 1195 ? X - 0.95 : f < 1265 ? lerpN(X - 0.95, CR_X1 - 0.5, e01((f - 1195) / 70)) : CR_X1 - 0.5;
  const hwalk = f >= 1195 && f < 1265;
  const hPh = phaseOf(Math.max(0, f - 1195) * 0.045, 1.8);
  const startle = f >= 1322 && f < 1400;
  const hank: RetroParams = { ...HANK, ...(hwalk ? walkFront(hPh, false, 0.8) : BASE_FRONT), ...life(f, 5), light: -1, turn: 0.3, expr: startle ? "kaget" : f >= 1265 ? "marah" : "datar",
    armL: prying ? [-14, 8] : startle ? [-110 - 6 * sw, -70] : [-14, 8],
    armR: prying ? [84 + 8 * sw, 50] : startle ? [110 + 6 * sw, 70] : [30, 40], squash: startle ? -0.05 * Math.abs(sw) : prying ? 0.04 * sw : 0 };
  // ---- agen 1 (kaca pembesar → mengetuk peti → memotret) & agen 2 (tuas pemindai → catat → blitz)
  const a1x = f < 1195 ? X + 3.0 : CR_X1 + 1.3;
  const tap = f >= 1265 && f < 1322 ? Math.max(0, Math.sin(f * 0.6)) : 0;
  const agen1: RetroParams = { ...AGEN1, ...BASE_FRONT, ...life(f, 6), light: -1, turn: -0.3, expr: f >= 1330 ? "kaget" : "datar", armR: f >= 1265 && f < 1322 ? [88 + 6 * tap, 20 + 10 * tap] : [14, 10], armL: [-12, 8] };
  const photo = f >= 1350 && f < 1420;
  const agen2: RetroParams = { ...AGEN2, ...BASE_FRONT, ...life(f, 7), light: -1, turn: -0.2, expr: photo ? "senang" : "datar", armR: photo ? [96, 66] : f >= 1135 && f < 1170 ? [60 - 20 * e01((f - 1135) / 12), 20] : [14, 10], armL: photo ? [-96, -66] : [-14, 8] };
  const a2x = f < 1195 ? X + 1.0 : CR_X1 + 0.7;
  const a2z = f < 1195 ? -44.3 : -44.2;
  const flashes = (f >= 1360 && f < 1363) || (f >= 1378 && f < 1381) || (f >= 1396 && f < 1399);
  return (
    <group>
      <Tex w={160} h={150} px={1024} k="apron-la" draw={drawConcrete} p={[X, -0.01, -70]} r={[-Math.PI / 2, 0, 0]} rep={[14, 12]} />
      <Ruang x0={X - 6} x1={X + 6} z0={-52} z1={-40} h={4.2} wall={drawCorrug} floor={drawConcrete} ceil="#a8a49c" k="la" frontDoor={{ cx: X, w: 3.4, h: 3.0 }} rightDoor={{ cz: -41.6, w: 1.8, h: 2.4 }} frep={[3, 3]} />
      <Window3 p={[X - 3.4, 2.4, -51.96]} w={2.4} h={1.8} view={drawLAView} k="la-view" />
      <Sign p={[X + 1.8, 3.3, -51.95]} w={3.4} h={0.7} txt="WELCOME TO LOS ANGELES" font="bold 56px Georgia" bg="#d8483a" fg="#fff4d8" />
      <Sign p={[X + 4.6, 2.2, -51.95]} w={1.5} h={0.5} txt="CUSTOMS" font="bold 70px Impact" bg="#1f3a6a" fg="#fff" />
      <Sign p={[X, 3.6, -39.9]} w={3.0} h={0.45} txt="BEA CUKAI · CUSTOMS" font="bold 52px Georgia" bg="#1f3a6a" fg="#fff" r={Math.PI} />
      {[-2.5, 2.5].map((x) => <Box key={x} s={[0.1, 0.06, 4.4]} m={retroMat({ color: "#f4fcff", emissive: "#e8f4ff", ei: 1.0 })} p={[X + x, 4.1, -46]} o={false} cast={false} />)}
      <Conveyor p={[X, 0, bz]} len={11.6} r={0} />
      <Pemindai f={f} /><Konsol f={f} /><Telex f={f} />
      <group position={[cx, 0.92, bz]}>
        <Crate p={[0, 0, 0]} open={open} lid={lid} r={0} />
        {pop > 0 && <RetroCard p={bryn} position={[0, 0.45 * pop, -0.05]} height={0.55 + 1.0 * pop} card={CARD} />}
      </group>
      <Scale p={[X - 4.4, 0, -49.5]} />
      <group position={[X + 4.2, 0, -50.4]}>{[0.5, 1.3, 2.1].map((y) => <Box key={y} s={[2.2, 0.06, 0.8]} c="#5a5e68" p={[0, y, 0]} />)}{[-1.05, 1.05].map((x) => <Box key={x} s={[0.06, 2.4, 0.8]} c="#5a5e68" p={[x, 1.2, 0]} />)}{[[-0.5, 0.5], [0.4, 0.5], [-0.3, 1.3], [0.6, 1.3], [0, 2.1]].map(([x, y], i) => <CardboardBox key={i} p={[x, y + 0.03, 0]} s={[0.55, 0.45, 0.5]} r={i * 0.1} />)}</group>
      <Box s={[1.6, 0.06, 0.8]} c="#6a4a2a" p={[X - 3.4, 0.9, -50.6]} /><Stamp p={[X - 3.7, 0.96, -50.6]} />
      <Cone p={[X + 3.4, 0, -43.0]} /><Palm p={[X - 5.2, 0, -43.6]} h={3.2} />
      <RetroCard p={hank} position={[hx, 0, -44.4]} height={1.8} card={CARD} />
      {!prying && f < 1265 && <RetroInHand p={hank} position={[hx, 0, -44.4]} height={1.8} cam={[X, 1.5, -40]} hand="L" off={[0, 0, 0.05]}><Clipboard p={[0, 0, 0]} /></RetroInHand>}
      {f >= 1265 && <RetroInHand p={hank} position={[hx, 0, -44.4]} height={1.8} cam={[X, 1.5, -40]} hand="R" off={[0, 0, 0.05]} rot={[0, 0, prying ? 0.35 + 0.1 * sw : 0.2]}><Crowbar p={[0, 0.05, 0]} s={1.7} /></RetroInHand>}
      <RetroCard p={agen1} position={[a1x, 0, f < 1195 ? -44.5 : -45.25]} height={1.8} card={CARD} />
      {f < 1195 && <RetroInHand p={agen1} position={[a1x, 0, f < 1195 ? -44.5 : -45.25]} height={1.8} cam={[X, 1.5, -40]} hand="R" off={[0, 0, 0.04]}><Magnifier p={[0, 0, 0]} /></RetroInHand>}
      <RetroCard p={agen2} position={[a2x, 0, a2z]} height={1.9} card={CARD} />
      {photo && <RetroInHand p={agen2} position={[a2x, 0, a2z]} height={1.9} cam={[X, 1.5, -40]} hand="R" off={[0, 0.0, 0.05]}><Box s={[0.2, 0.14, 0.12]} c="#2a2a30" p={[0, 0, 0]} o={1} /><Box s={[0.06, 0.05, 0.02]} c="#fff6c8" p={[0.06, 0.06, 0.07]} o={0.4} cast={false} /></RetroInHand>}
      {flashes && <pointLight position={[a2x - 0.2, 1.6, a2z + 0.5]} intensity={60} distance={9} decay={1.2} color="#ffffff" />}
      <pointLight position={[X, 3.4, -45]} intensity={2.4} distance={12} decay={1.4} color="#e8f4ff" />
      <pointLight position={[X, 3.2, -41.5]} intensity={1.6} distance={7} decay={1.4} color="#fff0d0" />
    </group>
  );
};
const KabinF: React.FC<{ f: number }> = ({ f }) => {
  const X0 = LA_X + 6, X1 = LA_X + 32, Z0 = -45, Z1 = -39;
  const bryn: RetroParams = { ...poseOf("sit", 36, BRYN), ...life(f, 1), expr: "senang", light: -1, armR: [60, 40 + 10 * Math.sin(f * 0.12)] };
  const a1: RetroParams = { ...poseOf("sit", 36, AGEN1), ...life(f, 2), light: -1 };
  const a2: RetroParams = { ...poseOf("sit", 36, AGEN2), ...life(f, 3), light: -1 };
  const rows = [310, 313.5, 317, 320.5, 324].map((x) => LA_X + (x - 300));
  const Seat: React.FC<{ x: number }> = ({ x }) => (
    <group position={[x, 0, -43.4]}>
      <Box s={[0.9, 0.14, 0.8]} c="#2f6f9a" p={[0, 0.3, 0]} /><Box s={[0.14, 1.0, 0.8]} c="#2f6f9a" p={[-0.46, 0.8, 0]} /><Box s={[0.18, 0.28, 0.5]} c="#245a80" p={[-0.5, 1.4, 0]} o={1.4} />
      <Box s={[0.9, 0.04, 0.12]} c="#8a8e98" p={[0, 0.5, 0.42]} o={1} /><Box s={[0.1, 0.3, 0.7]} c="#245a80" p={[0, 0.15, 0]} cast={false} />
    </group>
  );
  return (
    <group>
      <Ruang x0={X0} x1={X1} z0={Z0} z1={Z1} h={2.7} wall={(c, w, h) => { c.fillStyle = "#ece4cf"; c.fillRect(0, 0, w, h); sweep(c, w, h, "#fff8e8", 40, 91); grain(c, w, h, 0.1, 93); }} floor={(c, w, h) => { c.fillStyle = "#34506a"; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(x, 0, 6, h); } grain(c, w, h, 0.12, 95); }} ceil="#f4eee0" k="kab" />
      {rows.map((x, i) => <React.Fragment key={x}><Seat x={x} /><group position={[x - 0.5, 0, -44.94]}><Tex w={0.75} h={0.52} px={256} k="kab-win" draw={drawWinSky} basic p={[0.0, 1.45, 0.02]} /><Box s={[0.9, 0.66, 0.06]} c="#b8b4a8" p={[0, 1.45, -0.02]} o={1.6} /></group></React.Fragment>)}
      {/* kompartemen bagasi atas bersekat + lampu baca + tanda sabuk pengaman menyala */}
      {Array.from({ length: 8 }, (_, i) => <Box key={`bin${i}`} s={[3.1, 0.34, 0.9]} c={i % 2 ? "#d8d0bc" : "#e2dac6"} p={[X0 + 1.7 + i * 3.2, 2.3, -44.4]} o={1.4} />)}
      {rows.map((x) => <Box key={`lt${x}`} s={[0.18, 0.04, 0.18]} m={retroMat({ color: "#fff6c8", emissive: "#fff0a8", ei: 1.4 })} p={[x - 0.2, 2.1, -43.6]} o={false} cast={false} />)}
      <Box s={[0.7, 0.16, 0.05]} m={retroMat({ color: "#2f8a4a", emissive: "#5aff8a", ei: 1.1 })} p={[LA_X + 14.5, 2.45, -44.9]} o={1.2} cast={false} />
      <Box s={[X1 - X0, 0.06, 0.5]} c="#c8a860" p={[(X0 + X1) / 2, 0.03, -42.0]} o={0.8} cast={false} />
      <Box s={[X1 - X0 - 0.4, 0.04, 0.04]} c="#d8483a" p={[(X0 + X1) / 2, 1.0, -44.95]} o={0.6} cast={false} />
      {/* tirai pembatas kabin */}
      <Box s={[0.08, 2.3, 3.4]} c="#7a2a3a" p={[X1 - 0.5, 1.15, -43.2]} o={1.6} />
      {/* meja lipat + gelas untuk Bryn */}
      <Box s={[0.62, 0.04, 0.5]} c="#c8ccd4" p={[rows[2] + 0.62, 0.78, -43.4]} o={1.2} />
      <P g={G.cyl(0.05, 0.035, 0.13, 12)} m={retroMat({ color: "#e8f4ff", rough: 0.2, y0: -0.07, y1: 0.07 })} position={[rows[2] + 0.7, 0.87, -43.3]} />
      <Box s={[0.22, 0.02, 0.3]} c="#f6f0e0" p={[rows[0] + 0.62, 0.78, -43.4]} r={[0, 0.2, 0]} o={0.8} cast={false} />
      <Box s={[X1 - X0 - 0.4, 0.3, 0.9]} c="#d8d0bc" p={[(X0 + X1) / 2, 2.62, -44.5]} o={1.4} cast={false} />
      <Sign p={[LA_X + 17, 2.0, -44.9]} w={1.6} h={0.36} txt="FIRST CLASS" font="bold 46px Georgia" bg="#1f3a6a" fg="#f0d890" />
      <RetroCard p={a1} position={[rows[0] + 0.1, 0.17, -43.4]} height={1.75} card={CARD} />
      <RetroCard p={bryn} position={[rows[2] + 0.1, 0.17, -43.4]} height={1.75} card={CARD} />
      <RetroCard p={a2} position={[rows[4] + 0.1, 0.17, -43.4]} height={1.75} card={CARD} />
      <pointLight position={[LA_X + 17, 2.3, -42.5]} intensity={2.2} distance={14} decay={1.3} color="#fff0d8" />
      <pointLight position={[LA_X + 8, 2.3, -42.5]} intensity={1.4} distance={8} decay={1.3} color="#fff0d8" />
    </group>
  );
};


/* ================================================================== */
/* LAUT & KOTA: detail langit-terbang (laut di bawah, kota di cakrawala) */
/* ================================================================== */
const drawSea: DF = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#2f7fc0"); g.addColorStop(1, "#4a9ad8"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rnd(321); c.lineCap = "round";
  for (let i = 0; i < 140; i++) { c.strokeStyle = `rgba(255,255,255,${0.18 + r() * 0.3})`; c.lineWidth = 2 + r() * 4; const x = r() * w, y = r() * h, L = 20 + r() * 60; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 6, x + L, y); c.stroke(); }
  for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(255,230,170,0.25)"; c.beginPath(); c.ellipse(r() * w, r() * h, 18 + r() * 30, 3, 0, 0, 7); c.fill(); }
  grain(c, w, h, 0.08, 323);
};
const SeaGround: React.FC = () => <Tex w={1800} h={1800} px={1024} k="laut" draw={drawSea} basic p={[150, -0.7, -120]} r={[-Math.PI / 2, 0, 0]} rep={[60, 60]} />;
const KOTA_COL = ["#e0948a", "#d9b080", "#8ab8c0", "#c88aa8"];
const drawFas = (col: string): DF => (c, w, h) => {
  c.fillStyle = col; c.fillRect(0, 0, w, h); const r = rnd(col.charCodeAt(1) * 7);
  for (let y = 18; y < h - 14; y += 26) for (let x = 14; x < w - 14; x += 22) { c.fillStyle = r() > 0.45 ? "rgba(255,236,170,0.85)" : "rgba(60,50,80,0.5)"; c.fillRect(x, y, 11, 14); }
  grain(c, w, h, 0.1, 331);
};
const Kota: React.FC<{ cx: number; z: number; n?: number; seed?: number }> = ({ cx, z, n = 18, seed = 5 }) => {
  const b = useMemo(() => { const r = rnd(seed); return Array.from({ length: n }, (_, i) => ({ x: cx - 70 + (i / (n - 1)) * 140 + (r() - 0.5) * 4, w: 5 + r() * 5, h: 10 + r() * 34, d: 5 + r() * 4, col: KOTA_COL[Math.floor(r() * 4)], zz: z - r() * 18 })); }, [cx, z, n, seed]);
  return (
    <group>
      {b.map((q, i) => (
        <group key={i} position={[q.x, 0, q.zz]}>
          <Box s={[q.w, q.h, q.d]} c={q.col} p={[0, q.h / 2, 0]} o={1.6} />
          <Tex w={q.w - 0.2} h={q.h - 0.2} px={256} k={`fas-${q.col}`} draw={drawFas(q.col)} p={[0, q.h / 2, q.d / 2 + 0.02]} />
        </group>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- dunia + kamera */
export const Kompleks: React.FC<{ cam: Cam; f: number }> = ({ cam, f }) => {
  const { width, height } = useVideoConfig();
  const target = useMemo(() => new THREE.Object3D(), []);
  const targetLA = useMemo(() => new THREE.Object3D(), []);
  const inLA = cam.pos[0] > 150;
  const high = cam.pos[1] > 30;
  return (
    <AbsoluteFill style={{ background: "#ffb070" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 900, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        <RetroSky at={cam.pos} pal="siang" sunU={0.3} />
        <SeaGround />
        <hemisphereLight args={["#cfe2ff", "#9a8a7a", 0.85]} />
        <group visible={!inLA}>
          <primitive object={target} position={[0, 0, -14]} />
          <directionalLight target={target} position={[-24, 20, -6]} intensity={4.0} color="#fff0d8" castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096}
            shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0006} shadow-radius={3} />
          <Kantor f={f} lit={cam.pos[2] > -12} />
          <Gudang f={f} lit={cam.pos[2] < -4 && cam.pos[2] > -21 && cam.pos[1] < 20} />
          <Aksi1 f={f} />
          <Apron f={f} />
          <HoldD f={f} lit={cam.pos[2] < -26 && cam.pos[1] < 20 && cam.pos[0] < 150} />
          <Kota cx={0} z={-110} seed={5} />
          <Palm p={[-9, 0, -20]} h={4} /><Palm p={[12, 0, -19]} h={4.4} />
        </group>
        <group visible={inLA}>
          <primitive object={targetLA} position={[LA_X + 8, 0, -42]} />
          <directionalLight target={targetLA} position={[LA_X - 16, 20, -30]} intensity={4.0} color="#fff0d8" castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096}
            shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0006} shadow-radius={3} />
          <BeaLA f={f} />
          <KabinF f={f} />
          <Kota cx={LA_X} z={-110} seed={9} n={22} />
          <Palm p={[LA_X - 9, 0, -20]} h={4} /><Palm p={[LA_X + 11, 0, -22]} h={4.6} /><Palm p={[LA_X - 14, 0, -34]} h={4.2} />
        </group>
        {high && <Awan />}
        {!high && !inLA && <Dust center={[0, 2, -6]} size={[6, 2.4, 8]} n={160} frame={0} color="#fff0d0" />}
        <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.2, aoRadius: 0.8, bloom: 0.5 }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 30% 35%, rgba(255,210,150,0.12), rgba(90,30,60,0.22))", mixBlendMode: "soft-light" }} />
    </AbsoluteFill>
  );
};

const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** JALUR KAMERA tanpa cut, dengan titik berhenti (hold) di tiap aksi.
 *  Kunci: [frame, x, y, z, fov]. Semua sejajar sumbu, roll 0, arah pandang horizontal.
 *  HOLD 1 (f 0-100)    kantor: Bryn menstempel & menatap foto ibu
 *  HOLD 2 (f 205-275)  gudang: Bryn mengintip dari peti, Seamus memalu, Dara menstensil
 *  HOLD 3 (f 370-430)  apron: Bu Marla menimbang, peti siap dimuat
 *  C→D   (f 430-605)   mengikuti peti naik ramp (crane naik) masuk pintu kargo pesawat
 *  HOLD 4 (f 635-720)  palka: penampang peti, Bryn meringkuk dengan senter
 *  D→E   (f 720-1105)  mundur keluar pesawat → crane naik ke langit → truck menyeberangi awan → crane turun di Los Angeles → dolly ke pintu
 *  HOLD 5a (f 1130-1180) bea cukai LA: peti terbuka, Bryn muncul
 *  HOLD 5b (f 1215-1260) truck kiri: Pak Hank kaget · HOLD 5c (f 1300-1345) truck kanan: agen FBI dengan kaca pembesar
 *  E→F   (f 1345-1450) truck menembus pintu samping ke kabin pesawat
 *  HOLD 6 (f 1450-1530) kabin: Bryn duduk kelas satu dikawal agen */
/** Garis waktu lama (fo) 1620 frame; pembuka (fo<440) dipercepat 1,2x agar tempo lebih cepat. Frame render = real. */
export const KOMPLEKS_OLD = 1633;
export const KOMPLEKS_FRAMES = 1560;
export const tauOf = (f: number) => (f < 367 ? (f * 440) / 367 : f + 73);
const KEYS: [number, number, number, number, number][] = [
  [0, -1.5, 1.5, -8.4, 62], [100, -1.6, 1.5, -8.6, 62], [130, -1.6, 1.5, -8.6, 62], [200, -1.6, 1.5, -8.6, 62],
  [235, -0.9, 1.5, -8.6, 62], [262, -0.3, 1.5, -8.7, 62], [285, 0.9, 1.5, -10.0, 60], [305, 0.9, 1.5, -13.0, 60], [340, 0.9, 1.5, -17.5, 60],
  [380, 1.3, 1.5, -19.6, 62], [435, 1.3, 1.5, -19.8, 60],
  [470, 0.9, 1.5, -24.0, 56], [520, 0.9, 2.1, -28.0, 58], [570, 0.9, 3.0, -31.2, 60], [605, 0.9, 3.0, -32.3, 60],
  [635, 0.9, 3.0, -32.3, 56], [720, 0.9, 3.0, -32.9, 54],
  [760, 0.9, 3.0, -28.0, 58], [800, 0.9, 3.0, -19.0, 60],
  [880, 0.9, 120, -19.0, 62], [990, 300, 120, -19.0, 62], [1060, 300, 1.6, -19.0, 60],
  [1105, 300, 1.6, -38.5, 60], [1130, 299.9, 1.35, -40.6, 66], [1190, 299.9, 1.35, -40.6, 66],
  [1262, 303.15, 1.4, -40.6, 68], [1335, 303.15, 1.4, -41.3, 64], [1420, 303.15, 1.4, -41.0, 66],
  [1455, 304.0, 1.6, -41.6, 58], [1485, 309, 1.6, -41.6, 60], [1520, 317.1, 1.4, -41.0, 56], [1633, 317.1, 1.4, -41.4, 54],
];
const kAt = (f: number): number[] => { if (f <= KEYS[0][0]) return KEYS[0].slice(1); for (let i = 0; i < KEYS.length - 1; i++) { const a = KEYS[i], b = KEYS[i + 1]; if (f <= b[0]) { const k = (f - a[0]) / (b[0] - a[0]); const e = k * k * (3 - 2 * k) * 0.5 + k * 0.5; return [1, 2, 3, 4].map((j) => lerp(a[j], b[j], e)); } } return KEYS[KEYS.length - 1].slice(1); };
export const kamKompleks = (f: number): Cam => {
  // jendela penghalus lebih lebar di segmen terbang (belokan naik→geser) agar tanpa sentakan
  const rr = f > 830 && f < 1100 ? 24 : 8;
  const acc = [0, 0, 0, 0]; for (let d = -rr; d <= rr; d++) { const c = kAt(Math.max(0, Math.min(KOMPLEKS_OLD - 1, f + d))); for (let j = 0; j < 4; j++) acc[j] += c[j]; }
  const [x, y, z, fv] = acc.map((v) => v / (2 * rr + 1));
  return { pos: [x, y, z], look: [x, y, z - 10], fov: fv, roll: 0 };
};
export const UjiKompleks: React.FC = () => { const fo = tauOf(useCurrentFrame()); return <Kompleks cam={kamKompleks(fo)} f={fo} />; };
