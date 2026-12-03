/* ================================================================== */
/* KOMPLEKS TERHUBUNG v6: gudang → apron → palka → langit → bea cukai */
/* → kabin First Class. Satu dunia 3D tanpa cut dengan aksi tokoh     */
/* penuh (5 paku dipalu terlihat, jongkok-angkat, dialog lip-sync,    */
/* forklift+operator, senter/minum/turbulensi palka, pesawat+HUD,     */
/* linggis+paku melesat, FBI lencana, bersulang First Class).         */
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
import timing from "./kompleks_timing.json";

type Vec3 = [number, number, number];
type TLine = { scene: string; from: number; to: number; words: { w: string; from: number; to: number }[] };
const TLINES = timing.lines as TLine[];

/** bentuk mulut bicara (0..1) sinkron kata pada baris ke-idx di adegan `scene` (memakai real frame) */
const talkAt = (scene: string, idx: number, realF: number): number => {
  let k = 0;
  for (const ln of TLINES) {
    if (ln.scene === scene) {
      if (k === idx) {
        if (realF < ln.from - 1 || realF > ln.to + 1) return 0;
        const on = ln.words.some((w) => realF >= w.from - 1 && realF <= w.to + 1);
        return on ? 0.35 + 0.6 * Math.abs(Math.sin(realF * 0.95)) : 0.1;
      }
      k++;
    }
  }
  return 0;
};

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
      {frontDoor && <WallZ z={z1} x0={x0} x1={x1} h={h} draw={wall} k={`${k}-fr`} door={frontDoor} />}
      {wain && <><Tex w={d} h={0.9} px={1024} k={`${k}-wl`} draw={wain} p={[x0 + 0.02, 0.45, cz]} r={[0, Math.PI / 2, 0]} /><Tex w={d} h={0.9} px={1024} k={`${k}-wr`} draw={wain} p={[x1 - 0.02, 0.45, cz]} r={[0, -Math.PI / 2, 0]} />{!backDoor && <Tex w={w} h={0.9} px={1024} k={`${k}-wb`} draw={wain} p={[cx, 0.45, z0 + 0.02]} />}</>}
      {/* plafon menghalangi sinar matahari (castShadow) */}
      <mesh position={[cx, h, cz]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><planeGeometry args={[w, d]} /><primitive object={retroMat({ color: ceil, y0: -d / 2, y1: d / 2, grad: 0.3, side: THREE.DoubleSide })} attach="material" /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- ruangan */
const hands = (p: RetroParams, cam: Vec3, pos: Vec3, h: number, hand: "L" | "R", node: React.ReactNode, off: Vec3 = [0, 0, 0.04]) => <RetroInHand p={p} position={pos} height={h} cam={cam} hand={hand} off={off}>{node}</RetroInHand>;
const e01 = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

const Kantor: React.FC<{ f: number; lit?: boolean; act?: boolean }> = ({ f, lit = true, act = true }) => {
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
      <Box s={[2.0, 1.0, 0.7]} c="#7a4a2a" p={[2.3, 0.5, -7.4]} /><Box s={[2.2, 0.08, 0.9]} c="#a86a3a" p={[2.3, 1.04, -7.4]} />
      <Box s={[1.7, 1.1, 0.04]} c="#8ad0e0" p={[2.3, 1.65, -7.7]} o={1.4} />
      {[-0.6, -0.2, 0.2, 0.6].map((x) => <Box key={x} s={[0.03, 1.1, 0.03]} m={retroMat({ color: BRASS, rough: 0.3, metal: 0.8 })} p={[2.3 + x, 1.65, -7.66]} o={1} />)}
      <Stamp p={[1.9, 1.09, -7.3]} />
      <Desk p={[-2.0, 0, -4.2]} name="PETUGAS TIKET" /><DeskLamp p={[-2.7, 0.81, -4.3]} on={1.4} /><AddingMachine p={[-2.55, 0.81, -4.0]} r={-0.15} /><Mug p={[-2.3, 0.81, -4.35]} /><Cactus p={[-2.95, 0.81, -4.0]} /><PaperStack p={[-1.3, 0.81, -4.35]} n={7} r={0.2} />
      <group position={[-1.25, 0.86, -3.9]} rotation={[-0.3, -0.2, 0]}><Box s={[0.26, 0.32, 0.025]} c="#c8803a" p={[0, 0.16, 0]} o={1.4} /><Tex w={0.2} h={0.26} px={256} k="photo-ibu" draw={drawPhoto} p={[0, 0.16, 0.015]} /></group>
      <Chair p={[-2.0, 0, -5.2]} r={0} />
      <Cabinet p={[-3.0, 0, -7.2]} r={0.2} labels={["A–F", "G–M", "N–Z", "1965"]} />
      <CoatRack p={[3.0, 0, -1.0]} /><Plant p={[3.0, 0, 1.8]} s={1.5} />
      <group position={[1.6, 0, -2.0]}><P g={G.cyl(0.2, 0.17, 0.42, 14, true)} m={retroMat({ color: "#6a6e78", rough: 0.5, side: THREE.DoubleSide, y0: -0.2, y1: 0.2 })} position={[0, 0.21, 0]} /><P g={G.sph(0.09, 10, 8)} c="#f6f0e0" position={[0.05, 0.12, 0.05]} /></group>
      <PendantLamp p={[0, 2.7, -3.5]} on={0} />
      {lit && <><pointLight position={[0, 2.5, -3.5]} intensity={2.6} distance={11} decay={1.4} color="#ffc070" />
      <pointLight position={[0, 2.5, 0.5]} intensity={1.4} distance={8} decay={1.4} color="#ffd8a0" /></>}
      {act && <RetroCard p={bryn} position={[-2.0, 0, -4.9]} height={1.9} card={CARD} />}
    </group>
  );
};

const Gudang: React.FC<{ f: number; lit?: boolean }> = ({ f, lit = true }) => {
  const planks: DF = (c, w, h) => drawPlanks(c, w, h * 2, 17);
  // bekal dimasukkan satu per satu oleh Bryn (tidak tiba-tiba lenyap): bantal f14-28, botol f24-36, senter+buku f30-42
  const arc = (t: number, x0: number, z0: number, x1: number, z1: number, peak = 1.45): Vec3 => [
    lerpN(x0, x1, e01(t)),
    0.1 + peak * Math.sin(Math.PI * clamp(t)) + 0.65 * e01(t),
    lerpN(z0, z1, e01(t)),
  ];
  const tPil = clamp((f - 14) / 14);
  const tBot = clamp((f - 22) / 14);
  const tSnt = clamp((f - 28) / 14);
  return (
    <group>
      <Ruang x0={-4.5} x1={4.5} z0={-17} z1={-8} h={3.8} wall={planks} floor={(c, w, h) => { c.fillStyle = "#a8845c"; c.fillRect(0, 0, w, h); drawPlanks(c, w, h, 23); c.fillStyle = "rgba(255,230,180,0.18)"; c.fillRect(0, 0, w, h); }} ceil="#7a5a3a" k="gd" backDoor={{ cx: 0, w: 3.4, h: 3.0 }} />
      <Box s={[1.6, 3.0, 0.12]} c="#5a3a22" p={[-2.6, 1.5, -16.8]} /><Box s={[1.6, 3.0, 0.12]} c="#5a3a22" p={[2.6, 1.5, -16.8]} />
      <Sign p={[-3.0, 3.35, -16.95]} w={2.4} h={0.5} txt="PENYIMPANAN PERABOT" font="bold 54px Georgia" bg="#3a2a1a" fg="#f0d890" />
      <group position={[3.4, 1.9, -16.95]}><Box s={[1.8, 0.08, 0.14]} c={WOOD_D} p={[0, -0.3, 0]} /><Box s={[1.8, 0.08, 0.14]} c={WOOD_D} p={[0, 0.3, 0]} /><Saw p={[-0.5, 0, 0.1]} r={[0, 0, 0.2]} /><Hammer p={[0.1, 0.05, 0.1]} s={0.9} /><Crowbar p={[0.6, 0, 0.1]} r={[0, 0, 0.1]} /></group>
      {/* bekal di lantai melambung masuk ke peti satu per satu saat Bryn memasukkannya */}
      {f < 28 && <Pillow p={f < 14 ? [-0.35, 0.07, -11.4] : arc(tPil, -0.35, -11.4, -1.3, -12.4, 1.2)} r={[0, 0.5 + tPil * 2.4, tPil * 1.2]} />}
      {f < 36 && <Bottle p={f < 22 ? [-0.05, 0.1, -11.2] : arc(tBot, -0.05, -11.2, -1.25, -12.4, 1.35)} r={[tBot * 2, 0, 1.5]} />}
      {f < 42 && (
        <group>
          <Flashlight p={f < 28 ? [-0.55, 0.04, -11.3] : arc(tSnt, -0.55, -11.3, -1.35, -12.4, 1.15)} r={[Math.PI / 2, tSnt * 2, 0.7]} />
          <Songbook p={f < 28 ? [-0.2, 0.02, -11.1] : arc(tSnt, -0.2, -11.1, -1.25, -12.4, 1.05)} r={[0, 0.5 + tSnt * 2, 0]} />
        </group>
      )}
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

/* ================================================================== */
/* APRON: Bu Marla (dialog lip-sync + curiga) + Forklift beroperator  */
/* mendorong & mengangkat peti naik ramp masuk palka pesawat.          */
/* ================================================================== */
const DRIVER: RetroParams = { build: "sedang", shirt: "#3a5a82", pants: "#2a3242", hair: "flat", hairColor: "#3a2818", hat: "police", hatColor: "#d89a2a", collar: true, light: -1 };
const crateAt = (f: number): { p: Vec3; tilt: number } => {
  const u = clamp((f - 486) / 68);
  if (f < 486) {
    const push = e01((f - 468) / 18);
    return { p: [DOOR_X, 0.14 * push, lerpN(-24.5, RAMP_Z0, push)], tilt: 0 };
  }
  if (u < 1) return { p: [DOOR_X, 0.14 + HOLD_FLOOR * u, RAMP_Z0 + (RAMP_Z1 - RAMP_Z0) * u], tilt: RAMP_ANG };
  const v = clamp((f - 554) / 28);
  return { p: [DOOR_X, 0.1 + HOLD_FLOOR, RAMP_Z1 + (-34.55 - RAMP_Z1) * v], tilt: RAMP_ANG * (1 - v) };
};
const Apron: React.FC<{ f: number; realF: number; act?: boolean }> = ({ f, realF, act = true }) => {
  const mTalk = talkAt("s04_loket", 0, realF);
  const sTalk = talkAt("s04_loket", 1, realF);
  const asking = realF >= 352 && realF <= 395;
  const stamping = realF >= 412 && realF <= 445;
  const stampHit = stamping ? Math.max(0, Math.sin((realF - 412) * 0.35)) : 0;
  const marla: RetroParams = {
    ...MARLA, ...BASE_FRONT, ...life(f, 4), light: -1, turn: -0.35,
    expr: asking ? "marah" : sTalk > 0.2 ? "kaget" : "datar",
    headTilt: asking ? -6 : 0,
    mouthOpen: mTalk,
    armL: [40, 56],
    armR: asking ? [-74 - 10 * mTalk, -24] : stamping ? [-22 + 36 * stampHit, 46 - 26 * stampHit] : [-24, 18],
  };
  const ca = crateAt(f);
  // Forklift menunggu di kiri sampai dialog Marla selesai (fo 462), lalu melaju dari SAMPING KIRI mengangkat peti ke pangkal ramp (tidak pernah menghalangi lensa kamera!)
  let flPos: Vec3 = [-2.8, 0, -25.8];
  let flYaw = Math.PI / 2;
  let flLift = 0.2;
  if (f >= 462 && f < 484) {
    const k = e01((f - 462) / 22);
    flPos = [lerpN(-2.8, -0.75, k), 0, lerpN(-25.8, -25.6, k)];
    flLift = lerpN(0.12, 0.32, k);
  } else if (f >= 484 && f < 520) {
    const k = e01((f - 484) / 36);
    flPos = [lerpN(-0.75, -1.85, k), 0, lerpN(-25.6, -26.2, k)];
    flLift = lerpN(0.32, 0.18, k);
  } else if (f >= 520) {
    flPos = [-1.85, 0, -26.2];
    flLift = 0.18;
  }
  const drvPose: RetroParams = { ...DRIVER, ...poseOf("sit", 36, DRIVER), ...life(f, 8), expr: "datar", armR: [58, 22], armL: [48, 24] };
  return (
    <group>
      <Tex w={160} h={150} px={1024} k="apron-k" draw={drawConcrete} p={[0, -0.01, -70]} r={[-Math.PI / 2, 0, 0]} rep={[14, 12]} />
      <JetD />
      <Ramp />
      {f >= 468 && f < 580 && <group position={ca.p} rotation={[ca.tilt, 0, 0]}><Crate p={[0, 0, 0]} r={0} /></group>}
      <Tower p={[-26, 0, -60]} />
      <Truck p={[26, 0, -26]} r={Math.PI / 2} />
      <group position={flPos} rotation={[0, flYaw, 0]}>
        <Forklift p={[0, 0, 0]} r={0} lift={flLift} />
        {act && <group position={[0, 0.58, -0.52]} rotation={[0, -Math.PI / 2, 0]}><RetroCard p={drvPose} position={[0, 0, 0]} height={1.35} card={{ ...CARD, faceCam: false, yaw: 0 }} /></group>}
      </group>
      <Trolley p={[8, 0, -24]} r={0} /><CardboardBox p={[8, 0.5, -24]} /><CardboardBox p={[8.4, 0.5, -23.8]} s={[0.4, 0.35, 0.4]} r={0.3} />
      <Trolley p={[11, 0, -26]} r={0} /><CardboardBox p={[11, 0.5, -26]} s={[0.7, 0.5, 0.5]} />
      <Scale p={[3.9, 0, -23.5]} />
      {[[3, -20], [-3, -19.5], [9, -19.5], [-7, -25]].map(([x, z], i) => <Cone key={i} p={[x, 0, z]} />)}
      <Sign p={[-4.5, 1.8, -27]} w={2.6} h={0.6} txt="CARGO · KARGO UDARA" font="bold 58px Georgia" />
      <P g={G.cyl(0.06, 0.06, 1.8, 8)} c="#3a3a40" position={[-4.5, 0.9, -27.05]} />
      {act && (
        <>
          <RetroCard p={marla} position={[2.28, 0, -23.5]} height={1.72} card={CARD} />
          {hands(marla, [1.1, 1.5, -18.0], [2.28, 0, -23.5], 1.72, "L", <Clipboard p={[0, 0, 0]} />)}
        </>
      )}
    </group>
  );
};


/* ================================================================== */
/* AKSI 1 (fo 0-455): Bryn memasukkan bekal & masuk peti → Dara tutup */
/* → Seamus memalu SEMUA 5 PAKU terlihat penuh (fo 96-152, sebelum    */
/* InsertRindu!) + Dara menstensil → jongkok mengangkat & membawa ke  */
/* apron → dialog gugup berkeringat bersama Bu Marla!                 */
/* ================================================================== */
const CARRY: [number, number, number, number][] = [
  [254, -1.3, -12.4, 0], [272, -1.3, -12.4, 0.65], [295, -0.2, -13.4, 0.65],
  [318, 0.9, -14.8, 0.65], [342, 0.9, -18.0, 0.65], [372, 0.9, -22.2, 0.65],
  [394, 0.9, -24.5, 0.65], [412, 0.9, -24.5, 0], [468, 0.9, -24.5, 0],
];
const crateNow = (f: number): [number, number, number] => {
  if (f <= CARRY[0][0]) return [CARRY[0][1], CARRY[0][3], CARRY[0][2]];
  for (let i = 0; i < CARRY.length - 1; i++) { const a = CARRY[i], b = CARRY[i + 1]; if (f <= b[0]) { const k = (f - a[0]) / (b[0] - a[0]); return [lerpN(a[1], b[1], k), lerpN(a[3], b[3], e01(k)), lerpN(a[2], b[2], k)]; } }
  const l = CARRY[CARRY.length - 1]; return [l[1], l[3], l[2]];
};
const walkedTo = (f: number) => { let d = 0, p = crateNow(254); for (let g = 255; g <= f; g++) { const q = crateNow(g); d += Math.hypot(q[0] - p[0], q[2] - p[2]); p = q; } return d; };
const NAIL_HITS = [102, 113, 124, 135, 146]; // 5 pukulan cepat (11 frame/paku) — semua selesai sebelum InsertRindu (real f=130 = fo 156)!

const Aksi1: React.FC<{ f: number; realF: number; act?: boolean }> = ({ f, realF, act = true }) => {
  if (f >= 468) return null;
  const [cx, cy0, cz] = crateNow(f);
  const lid = f < 84 ? 1.7 : f < 96 ? lerpN(1.7, 0, e01((f - 84) / 12)) : 0;
  const CROUCH = ACTIONS.find((a) => a.id === "crouch")!.pose(20);

  // ---- dampak pukulan palu (5 paku, tiap pukulan membuat peti bergetar + percikan kuning!)
  let hitFlash = 0, hitIdx = -1;
  NAIL_HITS.forEach((hf, i) => {
    const dt = f - hf;
    if (dt >= 0 && dt < 5) { hitFlash = 1 - dt / 5; hitIdx = i; }
  });
  const hitsDone = NAIL_HITS.filter((hf) => f >= hf).length;
  // peti bergoyang halus saat Bu Marla bertanya "Isinya apa, Pak?" (real f=378..398)
  const crateWobble = realF >= 378 && realF < 398 ? Math.sin((realF - 378) * 1.4) * 0.06 * (1 - (realF - 378) / 20) : 0;
  const walking = f >= 272 && f < 394;
  const ph = phaseOf(walkedTo(Math.min(f, 394)), 1.75, false);
  const stepBob = walking ? 0.03 * Math.abs(Math.sin(ph * Math.PI * 2)) : 0;
  const cy = cy0 + stepBob;

  // ---- Bryn: berjalan mengambil bekal → melempar masuk → memanjat masuk peti → mengintip + acung jempol → menunduk
  let bx = 0.7, by = 0.02, bh = 1.9;
  if (f < 16) bx = lerpN(0.7, -0.25, f / 16);
  else if (f < 40) bx = lerpN(-0.25, -0.65, e01((f - 16) / 24));
  else if (f < 66) {
    const k = e01((f - 40) / 26);
    bx = lerpN(-0.65, -1.28, k);
    by = 0.02 + 0.34 * Math.sin(Math.PI * k);
  } else {
    bx = -1.28;
    const peekUp = f < 72 ? e01((f - 66) / 6) : f < 82 ? 1 : 1 - e01((f - 82) / 10);
    by = 0.02 + 0.36 * peekUp;
    bh = f < 82 ? 1.55 : lerpN(1.55, 0.92, e01((f - 82) / 14));
  }
  const tossing = f >= 14 && f < 42;
  const tossArm = tossing ? Math.sin(((f - 14) % 10) / 10 * Math.PI) : 0;
  const peeking = f >= 66 && f < 84;
  const wph = phaseOf(Math.abs(0.7 - bx), 1.85);
  const kc = e01((f - 54) / 14);
  const bBase = f < 40 ? walkSide(wph, f < 16 ? 1 : 0.45) : mixPose(walkSide(wph, 0.8), { ...BASE_SIDE, ...CROUCH }, kc);
  const bryn: RetroParams = {
    ...BRYN, ...BASE_SIDE, ...bBase, ...life(f, 1), light: -1,
    expr: peeking ? "licik" : f < 42 ? "senang" : "takut",
    armR: tossing ? [55 + 75 * tossArm, 30 - 20 * tossArm] : peeking ? [142 + 10 * Math.sin(f * 0.6), 24] : bBase.armR,
    armL: tossing ? [35 + 45 * tossArm, 20] : bBase.armL,
    pitch: tossing ? 14 - 16 * tossArm : peeking ? 4 : bBase.pitch,
    bob: peeking ? 0 : bBase.bob,
  };

  // ---- Seamus (fo 0..235): melihat → mengayun palu dari atas kepala menghantam 5 paku di atas tutup peti!
  const hammering = f >= 96 && f < 154;
  const hamCycle = ((f - 96) % 11) / 11; // hantam tepat di 6/11 (NAIL_HITS = 102, 113, 124, 135, 146)
  const strike = hamCycle < 0.42 ? 0 : hamCycle < 0.56 ? e01((hamCycle - 0.42) / 0.14) : 1 - e01((hamCycle - 0.56) / 0.44) * 0.85;
  const seamusX = hammering ? lerpN(-2.22, -1.68, clamp((f - 96) / 52)) : f >= 154 ? -1.72 : -2.18;
  const seamusZ = f >= 92 && f < 164 ? -11.72 : -12.15;
  const seamusSide: RetroParams = hammering
    ? {
        ...SEAMUS, ...BASE_SIDE, ...life(f, 2), light: -1,
        expr: strike > 0.6 ? "meringis" : "marah", sweat: true,
        pitch: lerpN(-4, 12, strike),
        squash: strike > 0.8 ? 0.06 : 0,
        armR: [lerpN(152, 98, strike), lerpN(-18, 8, strike)],
        armL: [lerpN(26, 12, strike), 14],
      }
    : { ...SEAMUS, ...BASE_SIDE, ...life(f, 2), light: -1, expr: f >= 154 ? "senang" : "takut", pitch: f < 96 ? 6 : 0 };
  const hamRotZ = hammering ? lerpN(-0.35, -1.58, strike) : -0.6;

  // ---- Dara (fo 0..235): membantu menutup tutup peti (fo 82-98) → menekan tutup & mengayunkan kuas stensil "COMPUTER" (fo 98-154)
  const closing = f >= 82 && f < 98;
  const painting = f >= 98 && f < 154;
  const paintSw = painting ? Math.sin((f - 98) * 0.55) : 0;
  const daraSide: RetroParams = {
    ...DARA, ...BASE_SIDE, ...life(f, 3), light: -1,
    expr: closing ? "meringis" : "datar",
    pitch: closing ? 16 : painting ? 10 : 0,
    armR: closing ? [98, 16] : painting ? [76 + 18 * paintSw, 28 - 18 * paintSw] : [14, 12],
    armL: painting ? [64, 14] : [10, 8],
  };

  // ---- fase jongkok → angkat → bawa → letakkan (fo 235..412)
  const preLift = f >= 235 && f < 254;
  const lifting = f >= 254 && f < 272;
  const settingDown = f >= 394 && f < 412;
  const carrying = f >= 235 && f < 412;
  const crouchAmt = preLift ? e01((f - 235) / 16) : lifting ? 1 - e01((f - 254) / 18) : settingDown ? e01((f - 394) / 18) : 0;
  const heave = lifting ? Math.sin(clamp((f - 254) / 18) * Math.PI) : 0;
  const seamusCarry: RetroParams = {
    ...SEAMUS,
    ...(walking ? walkFront(ph, true, 0.85) : { ...BASE_FRONT, back: true }),
    ...life(f, 2), back: true, light: -1,
    armR: [62 - 20 * crouchAmt, 4 + 14 * crouchAmt], armL: [14, -6],
    squash: 0.22 * crouchAmt + 0.1 * heave,
    bob: -55 * crouchAmt,
    expr: lifting ? "meringis" : "takut",
  };
  const daraCarry: RetroParams = {
    ...DARA,
    ...(walking ? walkFront(ph + 0.5, true, 0.85) : { ...BASE_FRONT, back: true }),
    ...life(f, 3), back: true, light: -1,
    armL: [-62 + 20 * crouchAmt, -4 - 14 * crouchAmt], armR: [-14, 6],
    squash: 0.22 * crouchAmt + 0.1 * heave,
    bob: -55 * crouchAmt,
    expr: lifting ? "meringis" : "datar",
  };

  // ---- dialog gugup di depan loket Bu Marla (fo 412..468)
  const stopped = f >= 412;
  const sTalk = talkAt("s04_loket", 1, realF);
  const patting = realF >= 376 && realF < 402;
  const patSw = patting ? Math.abs(Math.sin((realF - 376) * 0.7)) : 0;
  const seamusStop: RetroParams = {
    ...SEAMUS, ...BASE_FRONT, ...life(f, 2), light: -1, turn: 0.25,
    expr: sTalk > 0.2 ? "nyengir" : "takut",
    sweat: true,
    mouthOpen: sTalk,
    armR: sTalk > 0.1 ? [62 + 8 * sTalk, 18] : [36, 22],
    armL: [-22, -16],
    headTilt: sTalk > 0.1 ? 4 : -4,
  };
  const daraStop: RetroParams = {
    ...DARA, ...BASE_FRONT, ...life(f, 3), light: -1, turn: -0.2,
    expr: patting ? "meringis" : "takut",
    sweat: true,
    armL: patting ? [-68, -24 + 22 * patSw] : [-20, -14],
    armR: [18, 12],
    squash: patting ? 0.04 * patSw : 0,
  };

  return (
    <group>
      <group position={[cx, cy - 0.02 * hitFlash, cz]} rotation={[0, 0, crateWobble]} scale={[1 + 0.02 * hitFlash, 1 - 0.03 * hitFlash, 1]}>
        <Crate p={[0, 0, 0]} open lid={lid} r={0} />
      </group>
      {/* 5 paku di tutup peti: tiap pukulan masuk satu per satu + percikan kuning impact */}
      {f >= 96 && f < 235 && [0, 1, 2, 3, 4].map((i) => (
        <group key={i}>
          <Nail p={[cx - 0.4 + i * 0.2, 0.94 - (hitsDone > i ? 0.065 : 0), cz + 0.26]} r={[0, 0, 0]} />
          {hitIdx === i && hitFlash > 0 && (
            <mesh position={[cx - 0.4 + i * 0.2, 0.96, cz + 0.34]} scale={[0.07 + 0.07 * (1 - hitFlash), 0.07 + 0.07 * (1 - hitFlash), 1]}>
              <ringGeometry args={[0.65, 1.0, 12]} />
              <meshBasicMaterial color="#ffe45c" transparent opacity={hitFlash} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {act && f < 96 && <RetroCard p={bryn} position={[bx, by, -12.45]} height={bh} card={{ ...CARD, flip: true }} />}
      {act && f < 235 && (
        <>
          <RetroCard p={seamusSide} position={[seamusX, 0, seamusZ]} height={1.75} card={CARD} />
          {f >= 94 && f < 160 && <RetroInHand p={seamusSide} position={[seamusX, 0, seamusZ]} height={1.75} cam={[-1.45, 1.5, -8.5]} hand="R" off={[0, 0.08, 0.06]} rot={[0, 0, hamRotZ]}><Hammer p={[0, 0.16, 0]} s={1.15} /></RetroInHand>}
          <RetroCard p={daraSide} position={[-0.35, 0, -13.2]} height={1.85} card={{ ...CARD, flip: true }} />
          {painting && (
            <RetroInHand p={daraSide} position={[-0.35, 0, -13.2]} height={1.85} cam={[-1.45, 1.5, -8.5]} hand="R" flip off={[0, 0, 0.05]} rot={[0, 0, 0.4 + 0.3 * paintSw]}>
              <group><Box s={[0.04, 0.22, 0.02]} c="#8a5a30" p={[0, 0.06, 0]} o={0.8} /><Box s={[0.08, 0.07, 0.03]} c="#1a1a20" p={[0, 0.19, 0]} o={0.8} /></group>
            </RetroInHand>
          )}
        </>
      )}
      {act && carrying && <><RetroCard p={seamusCarry} position={[cx - 0.85, 0, cz + 0.5]} height={1.75} card={CARD} /><RetroCard p={daraCarry} position={[cx + 0.85, 0, cz + 0.5]} height={1.85} card={CARD} /></>}
      {act && stopped && <><RetroCard p={seamusStop} position={[-0.05, 0, -23.95]} height={1.75} card={CARD} /><RetroCard p={daraStop} position={[1.60, 0, -24.35]} height={1.85} card={CARD} /></>}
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
  const arcStart = (10 * Math.PI) / 180, arcLen = (300 * Math.PI) / 180;
  return (
    <group position={[JX, 0, JZ]} scale={[JS, JS, JS]}>
      <P g={G.cyl(R, R, 9.4, 28)} c={fus()} position={[-2.8, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.sph(R, 24, 14)} c={fus()} position={[-7.5, 3.2, 0]} scale={[1.7, 1, 1]} />
      <P g={G.cyl(R, R, 3.0, 28, true, arcStart, arcLen)} m={retroMat({ color: "#f0e6d0", y0: -1.4, y1: 1.4 })} o={false} position={[3.4, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.cyl(R, R, 2.5, 28)} c={fus()} position={[6.15, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.sph(R, 24, 14)} c={fus()} position={[7.4, 3.2, 0]} scale={[1.6, 0.85, 0.85]} />
      <Box s={[3.2, 0.12, 0.14]} c="#8a2a22" p={[3.4, 3.46, 1.38]} o={1.6} /><Box s={[3.2, 0.12, 0.14]} c="#8a2a22" p={[3.4, 2.1, 0.92]} o={1.6} />
      {[1.9, 4.9].map((x) => <Box key={x} s={[0.12, 1.45, 0.14]} c="#8a2a22" p={[x, 2.78, 1.15]} o={1.6} />)}
      <Box s={[9.0, 0.24, 0.06]} c="#d8483a" p={[-2.6, 3.0, 1.37]} o={1} cast={false} />
      {Array.from({ length: 14 }, (_, i) => { const x = -6.4 + i * 0.58; return <Box key={i} s={[0.3, 0.3, 0.06]} c="#2a3a58" p={[x, 3.75, 1.3]} o={0.8} cast={false} />; })}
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

/* ================================================================== */
/* PALKA PESAWAT (D): Bryn menyalakan & menyapukan senter di tangan,  */
/* minum air (SFX f650), menggigil, & 2× turbulensi (SFX f690, f735). */
/* ================================================================== */
const HoldD: React.FC<{ f: number; lit?: boolean; act?: boolean }> = ({ f, lit = true, act = true }) => {
  const cx = DOOR_X, cz = -34.55, z0 = -35.8, z1 = -32.9, w = 7.6;
  const wallC = "#3a3e4a";
  // 2× turbulensi (fo 690 dan fo 735)
  const turb1 = f >= 688 && f < 712 ? Math.sin(((f - 688) / 24) * Math.PI) : 0;
  const turb2 = f >= 732 && f < 756 ? Math.sin(((f - 732) / 24) * Math.PI) : 0;
  const turb = Math.max(turb1, turb2);
  const shX = turb * Math.sin(f * 2.4) * 0.09;
  const shY = turb * Math.abs(Math.sin(f * 1.9)) * 0.08;
  const propHop = turb * 0.16;

  // senter menyala di fo 608 (SFX klik f610); minum botol air di fo 644..682 (SFX teguk f650)
  const drinking = f >= 644 && f < 682;
  const drinkK = drinking ? Math.sin(((f - 644) / 38) * Math.PI) : 0;
  const flashOn = f >= 608 && !drinking;
  const sweepAng = Math.sin(f * 0.15) * 0.35;
  const shiver = !drinking && turb < 0.1 ? Math.sin(f * 2.7) * 0.015 : 0;

  const baseCurl = poseOf("curl", f % 30, BRYN);
  const bryn: RetroParams = {
    ...baseCurl, ...life(f, 1), view: "side", light: -1,
    expr: turb > 0.25 ? "kaget" : drinking ? "senang" : f % 60 < 30 ? "meringis" : "takut",
    headTilt: drinking ? -16 * drinkK : turb > 0.2 ? 12 * Math.sin(f * 2.2) : -8 + 3 * Math.sin(f * 0.2),
    armR: drinking ? [76 + 14 * drinkK, 54] : [64 + 18 * Math.sin(f * 0.15), 24],
    squash: turb > 0.2 ? 0.12 * turb : 0.02 * Math.sin(f * 0.3),
    sweat: turb > 0.2,
  };
  const bPos: Vec3 = [cx - 0.1 + shX + shiver, HOLD_FLOOR + 0.06 + shY * 0.6, cz];
  return (
    <group>
      <Box s={[w, 0.12, z1 - z0]} c="#4a4e5a" p={[cx, HOLD_FLOOR - 0.06, (z0 + z1) / 2]} />
      <Box s={[w, 0.1, z1 - z0]} c="#2a2d38" p={[cx, 4.5, (z0 + z1) / 2]} />
      <Box s={[w, 2.1, 0.1]} c={wallC} p={[cx, 3.45, z0]} />
      {[-1, 1].map((d) => <Box key={d} s={[0.1, 2.1, z1 - z0]} c={wallC} p={[cx + d * w / 2, 3.45, (z0 + z1) / 2]} />)}
      {Array.from({ length: 9 }, (_, i) => <Box key={i} s={[0.1, 2.1, 0.12]} c="#2a2d38" p={[cx - 3.5 + i * 0.875, 3.45, z0 + 0.1]} o={1} cast={false} />)}
      <Box s={[w - 0.4, 0.06, 0.06]} c="#c8c040" p={[cx, 3.0, z0 + 0.08]} o={0.8} cast={false} />
      {/* peti penampang + isi hanya muncul setelah peti benar-benar tiba di palka (f >= 580) agar tidak dobel terlihat dari apron */}
      {f >= 580 && (
        <group position={[shX, shY, 0]} rotation={[0, 0, shX * 0.5]}>
          <Crate p={[cx, HOLD_FLOOR, cz]} cut r={0} />
          <Pillow p={[cx - 0.3, HOLD_FLOOR + 0.12 + propHop * 0.6, cz + 0.1]} r={[0, 0.2, shX]} />
          {!drinking && <Bottle p={[cx + 0.3, HOLD_FLOOR + 0.12 + propHop, cz + 0.3]} r={[propHop * 2, 0, 1.5]} />}
          <Bottle p={[cx + 0.4, HOLD_FLOOR + 0.12 + propHop * 0.8, cz + 0.1]} r={[0, 0, 1.4]} water={false} />
          <Songbook p={[cx + 0.1, HOLD_FLOOR + 0.03 + propHop * 0.9, cz + 0.4]} r={[propHop, 0.3, 0]} />
          <Hammer p={[cx - 0.35, HOLD_FLOOR + 0.05 + propHop * 0.5, cz + 0.35]} r={[Math.PI / 2, 0, 0.5]} s={0.9} />
          {act && (
            <>
              <RetroCard p={bryn} position={bPos} height={1.5} card={{ ...CARD, tint: "#e8f0ff", shade: "#b8c0e0" }} />
              {drinking ? (
                <RetroInHand p={bryn} position={bPos} height={1.5} cam={[cx, 3.0, -32.3]} hand="R" off={[0.01, -0.01, 0.05]} rot={[0, 0, 2.15 * drinkK]}>
                  <Bottle p={[0, -0.10, 0]} r={[0, 0, 0]} />
                </RetroInHand>
              ) : (
                <RetroInHand p={bryn} position={bPos} height={1.5} cam={[cx, 3.0, -32.3]} hand="R" off={[0.04, 0.0, 0.05]} rot={[0, 0, -1.25 + sweepAng]}>
                  <Flashlight p={[0, 0, 0]} on={flashOn} beam={flashOn ? 1.15 : 0} />
                </RetroInHand>
              )}
            </>
          )}
        </group>
      )}
      {/* tumpukan lain + jaring */}
      <Crate p={[cx - 2.4, HOLD_FLOOR, -34.6]} s={[1.3, 1.0, 1.1]} r={0} /><Crate p={[cx + 2.5, HOLD_FLOOR, -34.4]} s={[1.2, 0.9, 1.1]} r={0} />
      <CardboardBox p={[cx - 2.0, HOLD_FLOOR, -33.4]} s={[0.7, 0.5, 0.6]} r={0.3} />
      {Array.from({ length: 7 }, (_, i) => <Box key={`n${i}`} s={[0.02, 2.0, 0.02]} c="#c8a860" p={[cx + 3.0, 3.45, z0 + 0.2 + i * 0.22]} o={0.4} cast={false} />)}
      {lit && <><pointLight position={[cx, 4.1, -34]} intensity={2.4} distance={7} decay={1.5} color="#ffb070" />
      <pointLight position={[cx + 0.3, 3.2, -33.4]} intensity={flashOn ? 2.2 : 1.0} distance={5} decay={1.5} color="#fff2b0" /></>}
    </group>
  );
};

/* ================================================================== */
/* AWAN + PESAWAT TERBANG untuk penerbangan Melbourne → Los Angeles    */
/* ================================================================== */
const Awan: React.FC<{ f: number; camX: number; camY: number }> = ({ f, camX, camY }) => {
  const r = rnd(77);
  const puffs = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ x: -40 + (i / 89) * 380 + (r() - 0.5) * 20, y: 50 + r() * 120, z: -80 + r() * 150, s: 7 + r() * 16, c: r() > 0.5 ? "#fff6f2" : "#ffd6dc" })).map((q) => (Math.abs(q.z + 19) < 20 + q.s * 1.6 && Math.abs(q.y - 120) < 45 + q.s ? { ...q, z: -19 + (q.z > -19 ? 1 : -1) * (22 + q.s * 1.7) } : q)), []);
  // Pesawat terbang mengikuti kamera (camX, camY) di lorong bebas awan (z=-38) tepat di bawah HUD penerbangan
  const jetX = camX + Math.sin(f * 0.03) * 0.6;
  const jetY = camY - 2.4 + Math.sin(f * 0.08) * 0.9;
  return (
    <group>
      {puffs.map((q, i) => (
        <group key={i} position={[q.x, q.y, q.z]} scale={[q.s, q.s * 0.55, q.s * 0.7]}>
          {[[0, 0, 0, 1], [0.9, -0.1, 0.1, 0.8], [-0.9, -0.15, 0, 0.75], [0.3, 0.45, 0, 0.7], [1.6, -0.2, 0, 0.5]].map(([x, y, z, k], j) => <P key={j} g={G.sph(1, 14, 10)} c={q.c} o={1.2} position={[x, y, z]} scale={[k, k, k]} cast={false} />)}
        </group>
      ))}
      {f >= 820 && f <= 1050 && (
        <group position={[jetX, jetY, -38]} rotation={[0, Math.PI, Math.sin(f * 0.06) * 0.05]} scale={[0.58, 0.58, 0.58]}>
          <Jet p={[0, 0, 0]} gear={false} />
          {/* jejak awan putih di belakang pesawat */}
          {[1, 2, 3, 4].map((j) => (
            <P key={j} g={G.sph(0.75 + j * 0.25, 10, 8)} c="#fffaf2" o={false} cast={false} position={[7 + j * 3.8, 2.8 + Math.sin(f * 0.2 + j) * 0.3, 0]} scale={[2.2, 0.7, 0.8]} />
          ))}
        </group>
      )}
    </group>
  );
};

/* ================================================================== */
/* LOS ANGELES: bea cukai (pindai → alarm + reaksi → ketuk → 3 tarikan */
/* linggis + paku melesat → dialog lip-sync + FBI lencana + blitz)     */
/* dan kabin First Class (Bryn bersulang + pengawal melirik kesal).    */
/* ================================================================== */
const LA_X = 300;
const drawWinSky: DF = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#5a9ae0"); g.addColorStop(1, "#d8ecfa"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; [[0.3, 0.6, 40], [0.7, 0.4, 30]].forEach(([x, y, r2]) => { c.beginPath(); c.arc(w * x, h * y, r2, 0, 7); c.arc(w * x + r2, h * y + 6, r2 * 0.8, 0, 7); c.fill(); }); };
const SC_X = LA_X - 0.8;
const CR_X1 = LA_X + 3.0;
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

const PRY_PULLS = [1280, 1294, 1308]; // 3 tarikan kuat linggis (sinkron 3× SFX creak!)
const BeaLA: React.FC<{ f: number; realF: number; act?: boolean }> = ({ f, realF, act = true }) => {
  const X = LA_X, bz = -46.25;
  const cx = crateXL(f);
  const sw = Math.sin(f * 0.55);
  const alarmReact = f >= 1162 && f < 1200;

  // ---- 3 tarikan linggis kuat + tutup menyentak terbuka di fo 1318 (SFX wood_crack)
  const prying = f >= 1276 && f < 1324;
  let pullK = 0;
  PRY_PULLS.forEach((pf) => {
    if (f >= pf && f < pf + 12) pullK = Math.max(pullK, Math.sin(((f - pf) / 12) * Math.PI));
  });
  const lid = f < 1276 ? 0
    : f < 1318 ? 0.06 + 0.18 * pullK + 0.05 * Math.min(3, Math.floor((f - 1276) / 14))
    : f < 1330 ? lerpN(0.24, 1.75, e01((f - 1318) / 12))
    : 1.75;
  const open = f >= 1276;

  // ---- Bryn muncul dengan bounce + dialog "Hai... ini bukan London, ya?"
  const popRaw = clamp((f - 1326) / 18);
  const pop = popRaw > 0 ? Math.min(1.06, e01(popRaw) + 0.08 * Math.sin(popRaw * Math.PI)) : 0;
  const bTalk = talkAt("s08_ketahuan", 0, realF);
  const wave = f >= 1344 ? Math.sin((f - 1344) * 0.45) : 0;
  const bryn: RetroParams = {
    ...BRYN, ...BASE_FRONT, ...life(f, 1), light: -1,
    expr: f < 1352 ? "kaget" : "nyengir",
    mouthOpen: bTalk,
    armL: [-26, 12],
    armR: f >= 1344 ? [152 + 16 * wave, 24 + 18 * wave] : [38, 12],
    headTilt: f >= 1344 ? 6 * wave : 0,
  };

  // ---- Hank: clipboard → reaksi alarm → 3 tarikan linggis kuat → melompat mundur kaget + dialog "Kotak komputer ini punya penumpang?!"
  const hTalk = talkAt("s08_ketahuan", 1, realF);
  const startle = f >= 1322 && f < 1410;
  const jumpBack = f >= 1322 ? e01((f - 1322) / 14) : 0;
  const jumpArcY = f >= 1322 && f < 1338 ? Math.sin(((f - 1322) / 16) * Math.PI) : 0;
  const hx = f < 1195 ? X - 0.95
    : f < 1265 ? lerpN(X - 0.95, CR_X1 - 0.55, e01((f - 1195) / 70))
    : CR_X1 - 0.55 - 0.52 * jumpBack;
  const hwalk = f >= 1195 && f < 1265;
  const hPh = phaseOf(Math.max(0, f - 1195) * 0.045, 1.8);
  const hank: RetroParams = {
    ...HANK, ...(hwalk ? walkFront(hPh, false, 0.8) : BASE_FRONT), ...life(f, 5), light: -1, turn: 0.3,
    expr: alarmReact || startle ? "kaget" : prying ? "meringis" : f >= 1265 ? "marah" : "datar",
    sweat: startle || prying,
    mouthOpen: hTalk,
    bob: 65 * jumpArcY,
    armL: prying ? [-36 - 24 * pullK, -24] : startle ? [-124 - 10 * sw, -62] : alarmReact ? [-64, -30] : [-14, 8],
    armR: prying ? [68 + 42 * pullK, 38 - 22 * pullK] : startle ? [126 + 10 * sw, 52] : alarmReact ? [86, 26] : [30, 40],
    squash: startle ? -0.07 * jumpArcY + 0.05 * Math.abs(sw) : prying ? 0.11 * pullK : 0,
    headTilt: prying ? -14 * pullK : startle ? -8 : 0,
  };

  // ---- Agen 1 (FBI): kaca pembesar → 3× ketukan peti (fo 1278,1286,1294) → kaget → melangkah maju & acungkan lencana emas FBI ("FBI. Anda kami periksa.")
  const a1Talk = talkAt("s08_ketahuan", 2, realF);
  const fbiStep = f >= 1432 ? e01((f - 1432) / 16) : 0;
  const fbiWalking = f >= 1432 && f < 1448;
  const fbiPh = phaseOf((f - 1432) * 0.07, 1.8);
  const a1x = f < 1195 ? X + 3.0 : lerpN(CR_X1 + 1.45, CR_X1 + 0.65, fbiStep);
  const a1z = f < 1195 ? -44.5 : lerpN(-45.1, -43.75, fbiStep);
  const knockK = [1278, 1286, 1294].reduce((m, kf) => (f >= kf - 3 && f < kf + 5 ? Math.max(m, Math.sin(((f - (kf - 3)) / 8) * Math.PI)) : m), 0);
  const fbiShow = f >= 1435;
  const agen1: RetroParams = {
    ...AGEN1, ...(fbiWalking ? walkFront(fbiPh, false, 0.8) : BASE_FRONT), ...life(f, 6), light: -1, turn: -0.35,
    expr: fbiShow ? "marah" : f >= 1326 ? "kaget" : "datar",
    mouthOpen: a1Talk,
    armR: fbiShow ? [-108, -14] : knockK > 0 ? [84 + 26 * knockK, 18 + 26 * knockK] : f >= 1265 && f < 1322 ? [76, 20] : [14, 10],
    armL: fbiShow ? [-76 - 8 * a1Talk, -16] : [-12, 8],
  };

  // ---- Agen 2 (operator X-ray + fotografer blitz): tarik tuas → kaget tunjuk layar → angkat kamera ke wajah + recoil tiap 3× blitz → mundur memberi ruang Agen 1!
  const flashes = (f >= 1360 && f < 1363) || (f >= 1378 && f < 1381) || (f >= 1396 && f < 1399);
  const recoil = [1360, 1378, 1396].reduce((m, ff) => (f >= ff && f < ff + 8 ? Math.max(m, 1 - (f - ff) / 8) : m), 0);
  const photo = f >= 1348 && f < 1432;
  const leverPull = f >= 1135 && f < 1160 ? e01((f - 1135) / 14) : 0;
  const agen2: RetroParams = {
    ...AGEN2, ...BASE_FRONT, ...life(f, 7), light: -1, turn: -0.25,
    expr: alarmReact ? "kaget" : photo ? "senang" : "datar",
    armR: photo ? [118 - 10 * recoil, 78] : alarmReact ? [88, 22] : leverPull > 0 ? [68 - 28 * leverPull, 24] : [14, 10],
    armL: photo ? [-114 + 10 * recoil, -74] : alarmReact ? [-36, -12] : [-14, 8],
    squash: recoil * 0.06,
    headTilt: photo ? -5 + 8 * recoil : 0,
  };
  const a2x = f < 1195 ? X + 1.0 : lerpN(CR_X1 + 0.72, CR_X1 + 1.55, fbiStep);
  const a2z = f < 1195 ? -44.3 : lerpN(-44.15, -45.3, fbiStep);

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
        {/* 3 paku tercabut & melesat melengkung keluar di tiap tarikan linggis! */}
        {PRY_PULLS.map((pf, i) => {
          const dt = f - (pf + 5);
          if (dt < 0 || dt > 18) return null;
          const t = dt / 18;
          const dir = i === 1 ? 0.5 : i === 0 ? -0.9 : 1.0;
          return <Nail key={i} p={[-0.25 + i * 0.25 + dir * t, 0.92 + 0.9 * Math.sin(Math.PI * t) - 0.3 * t, 0.25 + 0.7 * t]} r={[t * 7, 0, t * 9]} />;
        })}
        {act && pop > 0 && <RetroCard p={bryn} position={[0, 0.45 * pop, -0.05]} height={0.55 + 1.0 * pop} card={CARD} />}
      </group>
      <Scale p={[X - 4.4, 0, -49.5]} />
      <group position={[X + 4.2, 0, -50.4]}>{[0.5, 1.3, 2.1].map((y) => <Box key={y} s={[2.2, 0.06, 0.8]} c="#5a5e68" p={[0, y, 0]} />)}{[-1.05, 1.05].map((x) => <Box key={x} s={[0.06, 2.4, 0.8]} c="#5a5e68" p={[x, 1.2, 0]} />)}{[[-0.5, 0.5], [0.4, 0.5], [-0.3, 1.3], [0.6, 1.3], [0, 2.1]].map(([x, y], i) => <CardboardBox key={i} p={[x, y + 0.03, 0]} s={[0.55, 0.45, 0.5]} r={i * 0.1} />)}</group>
      <Box s={[1.6, 0.06, 0.8]} c="#6a4a2a" p={[X - 3.4, 0.9, -50.6]} /><Stamp p={[X - 3.7, 0.96, -50.6]} />
      <Cone p={[X + 4.5, 0, -43.2]} /><Palm p={[X - 5.2, 0, -43.6]} h={3.2} />
      {act && (
        <>
          <RetroCard p={hank} position={[hx, 0, -44.4]} height={1.8} card={CARD} />
          {!prying && f < 1265 && <RetroInHand p={hank} position={[hx, 0, -44.4]} height={1.8} cam={[X, 1.5, -40]} hand="L" off={[0, 0, 0.05]}><Clipboard p={[0, 0, 0]} /></RetroInHand>}
          {f >= 1265 && <RetroInHand p={hank} position={[hx, 0, -44.4]} height={1.8} cam={[X, 1.5, -40]} hand="R" off={[0, 0, 0.05]} rot={[0, 0, prying ? 0.15 + 0.72 * pullK : startle ? 0.55 : 0.2]}><Crowbar p={[0, 0.05, 0]} s={1.7} /></RetroInHand>}
          <RetroCard p={agen1} position={[a1x, 0, a1z]} height={1.8} card={CARD} />
          {f < 1195 && <RetroInHand p={agen1} position={[a1x, 0, a1z]} height={1.8} cam={[X, 1.5, -40]} hand="R" off={[0, 0, 0.04]}><Magnifier p={[0, 0, 0]} /></RetroInHand>}
          {/* lencana emas FBI diacungkan saat "FBI. Anda kami periksa." */}
          {fbiShow && (
            <RetroInHand p={agen1} position={[a1x, 0, a1z]} height={1.8} cam={[X + 3.15, 1.4, -40.2]} hand="R" off={[-0.04, 0.04, 0.08]}>
              <group>
                <Box s={[0.20, 0.24, 0.025]} c="#221814" p={[0, 0, 0]} o={0.9} />
                <Box s={[0.13, 0.15, 0.03]} m={retroMat({ color: "#f5cc4c", emissive: "#ffd860", ei: 0.55, rough: 0.25, metal: 0.7 })} p={[0, 0.01, 0.01]} o={0.6} />
              </group>
            </RetroInHand>
          )}
          <RetroCard p={agen2} position={[a2x, 0, a2z]} height={1.9} card={CARD} />
          {photo && <RetroInHand p={agen2} position={[a2x, 0, a2z]} height={1.9} cam={[X + 3.15, 1.4, -40.6]} hand="R" off={[0, 0.04, 0.06]}><Box s={[0.22, 0.15, 0.12]} c="#2a2a30" p={[0, 0, 0]} o={1} /><Box s={[0.07, 0.06, 0.02]} c="#fff6c8" p={[0.06, 0.07, 0.07]} o={0.4} cast={false} /></RetroInHand>}
        </>
      )}
      {flashes && <pointLight position={[a2x - 0.2, 1.6, a2z + 0.5]} intensity={60} distance={9} decay={1.2} color="#ffffff" />}
      <pointLight position={[X, 3.4, -45]} intensity={2.4} distance={12} decay={1.4} color="#e8f4ff" />
      <pointLight position={[X, 3.2, -41.5]} intensity={1.6} distance={7} decay={1.4} color="#fff0d0" />
    </group>
  );
};

/* ================================================================== */
/* KABIN FIRST CLASS (F): Bryn meraih gelas & bersulang ke kamera     */
/* (sinkron SFX tawa f1560 & denting gelas f1590), 2 agen melirik     */
/* kesal dengan tangan terlipat & kepala menggeleng.                  */
/* ================================================================== */
const KabinF: React.FC<{ f: number; act?: boolean }> = ({ f, act = true }) => {
  const X0 = LA_X + 6, X1 = LA_X + 32, Z0 = -45, Z1 = -39;
  const rows = [312.5, 315.65, 317.0, 318.35, 321.5].map((x) => LA_X + (x - 300));
  const grab = e01((f - 1542) / 14);
  const toast = e01((f - 1564) / 18);
  const clinkBounce = f >= 1588 && f < 1602 ? Math.sin(((f - 1588) / 14) * Math.PI) : 0;
  const laughing = f >= 1556 && f < 1576;
  const holdingGlass = f >= 1550;

  const bryn: RetroParams = {
    ...poseOf("sit", 36, BRYN), ...life(f, 1), light: -1,
    expr: "senang",
    mouthOpen: laughing ? 0.85 : 0,
    headTilt: -4 + 6 * toast + 4 * clinkBounce,
    armR: [lerpN(32, 82, Math.max(grab * 0.4, toast)) + 8 * clinkBounce, lerpN(28, 44, toast)],
    armL: [24, 16],
  };
  const shakeHead = Math.sin(f * 0.18) * 5;
  const a1: RetroParams = {
    ...poseOf("sit", 36, AGEN1), ...life(f, 2), light: -1,
    expr: "marah", look: 0.85, headTilt: shakeHead,
    armR: [44, 96], armL: [34, 88],
  };
  const a2: RetroParams = {
    ...poseOf("sit", 36, AGEN2), ...life(f, 3), light: -1,
    expr: "marah", look: 0.85, headTilt: -shakeHead,
    armR: [42, 92], armL: [32, 86],
  };

  const Seat: React.FC<{ x: number; flip?: boolean }> = ({ x, flip = false }) => (
    <group position={[x, 0, -43.4]} rotation={[0, flip ? Math.PI : 0, 0]}>
      <Box s={[0.82, 0.14, 0.8]} c="#2f6f9a" p={[0, 0.3, 0]} /><Box s={[0.14, 1.0, 0.8]} c="#2f6f9a" p={[-0.42, 0.8, 0]} /><Box s={[0.18, 0.28, 0.5]} c="#245a80" p={[-0.46, 1.4, 0]} o={1.4} />
      <Box s={[0.82, 0.04, 0.12]} c="#8a8e98" p={[0, 0.5, 0.42]} o={1} /><Box s={[0.1, 0.3, 0.7]} c="#245a80" p={[0, 0.15, 0]} cast={false} />
    </group>
  );
  const Glass: React.FC<{ p: Vec3 }> = ({ p }) => (
    <group position={p}>
      <P g={G.cyl(0.055, 0.038, 0.15, 12)} m={retroMat({ color: "#e8f4ff", rough: 0.2, y0: -0.07, y1: 0.07 })} position={[0, 0.075, 0]} />
      <P g={G.cyl(0.048, 0.038, 0.08, 12)} c="#ffd25a" position={[0, 0.06, 0]} o={false} cast={false} />
    </group>
  );
  return (
    <group>
      <Ruang x0={X0} x1={X1} z0={Z0} z1={Z1} h={2.7} wall={(c, w, h) => { c.fillStyle = "#ece4cf"; c.fillRect(0, 0, w, h); sweep(c, w, h, "#fff8e8", 40, 91); grain(c, w, h, 0.1, 93); }} floor={(c, w, h) => { c.fillStyle = "#34506a"; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(x, 0, 6, h); } grain(c, w, h, 0.12, 95); }} ceil="#f4eee0" k="kab" />
      {rows.map((x, idx) => <React.Fragment key={x}><Seat x={x} flip={idx === 3} /><group position={[x - 0.3, 0, -44.94]}><Tex w={0.75} h={0.52} px={256} k="kab-win" draw={drawWinSky} basic p={[0.0, 1.45, 0.02]} /><Box s={[0.9, 0.66, 0.06]} c="#b8b4a8" p={[0, 1.45, -0.02]} o={1.6} /></group></React.Fragment>)}
      {Array.from({ length: 8 }, (_, i) => <Box key={`bin${i}`} s={[3.1, 0.34, 0.9]} c={i % 2 ? "#d8d0bc" : "#e2dac6"} p={[X0 + 1.7 + i * 3.2, 2.3, -44.4]} o={1.4} />)}
      {rows.map((x) => <Box key={`lt${x}`} s={[0.18, 0.04, 0.18]} m={retroMat({ color: "#fff6c8", emissive: "#fff0a8", ei: 1.4 })} p={[x - 0.1, 2.1, -43.6]} o={false} cast={false} />)}
      <Box s={[0.7, 0.16, 0.05]} m={retroMat({ color: "#2f8a4a", emissive: "#5aff8a", ei: 1.1 })} p={[LA_X + 14.5, 2.45, -44.9]} o={1.2} cast={false} />
      <Box s={[X1 - X0, 0.06, 0.5]} c="#c8a860" p={[(X0 + X1) / 2, 0.03, -42.0]} o={0.8} cast={false} />
      <Box s={[X1 - X0 - 0.4, 0.04, 0.04]} c="#d8483a" p={[(X0 + X1) / 2, 1.0, -44.95]} o={0.6} cast={false} />
      <Box s={[0.08, 2.3, 3.4]} c="#7a2a3a" p={[X1 - 0.5, 1.15, -43.2]} o={1.6} />
      <Box s={[0.42, 0.04, 0.44]} c="#c8ccd4" p={[rows[2] + 0.52, 0.78, -43.4]} o={1.2} />
      {!holdingGlass && <Glass p={[rows[2] + 0.56, 0.80, -43.3]} />}
      <Box s={[X1 - X0 - 0.4, 0.3, 0.9]} c="#d8d0bc" p={[(X0 + X1) / 2, 2.62, -44.5]} o={1.4} cast={false} />
      <Sign p={[LA_X + 17, 2.0, -44.9]} w={1.6} h={0.36} txt="FIRST CLASS" font="bold 46px Georgia" bg="#1f3a6a" fg="#f0d890" />
      {act && (
        <>
          <RetroCard p={a1} position={[rows[1] + 0.08, 0.17, -43.4]} height={1.72} card={CARD} />
          <RetroCard p={bryn} position={[rows[2] + 0.05, 0.17, -43.4]} height={1.75} card={CARD} />
          {holdingGlass && (
            <RetroInHand p={bryn} position={[rows[2] + 0.05, 0.17, -43.4]} height={1.75} cam={[rows[2], 1.4, -38.4]} hand="R" off={[0.04, 0.04, 0.06]} rot={[0, 0, -0.12 + 0.18 * clinkBounce]}>
              <Glass p={[0, 0, 0]} />
            </RetroInHand>
          )}
          <RetroCard p={a2} position={[rows[3] - 0.08, 0.17, -43.4]} height={1.72} card={{ ...CARD, flip: true }} />
        </>
      )}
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

/* ---------------------------------------------------------------- overlay HUD penerbangan (Hari 1-4 & rute salah) */
const FlightHud: React.FC<{ realF: number }> = ({ realF }) => {
  const showDays = realF >= 720 && realF < 825;
  const showRoute = realF >= 830 && realF < 930;
  if (!showDays && !showRoute) return null;
  if (showDays) {
    const day = Math.min(4, Math.floor((realF - 720) / 24) + 1);
    const local = (realF - 720) % 24;
    const sc = local < 6 ? 1.18 - 0.18 * (local / 6) : 1;
    return (
      <div style={{ position: "absolute", top: 220, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
        <div style={{ transform: `scale(${sc})`, background: "#f8efd6", border: "10px solid #22160f", borderRadius: 24, padding: "18px 46px", boxShadow: "0 12px 0 rgba(34,22,15,0.4)", textAlign: "center" }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 32, color: "#c8382e", letterSpacing: 4 }}>DI DALAM PETI</div>
          <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 108, color: "#22160f", lineHeight: 1.0 }}>HARI {day}</div>
        </div>
      </div>
    );
  }
  const strike = e01((realF - 842) / 14);
  const dest = e01((realF - 858) / 12);
  return (
    <div style={{ position: "absolute", top: 220, left: 60, right: 60, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ background: "#1f3a2e", border: "10px solid #f4ead2", borderRadius: 24, padding: "22px 40px", boxShadow: "0 14px 0 rgba(34,22,15,0.45)", textAlign: "center" }}>
        <div style={{ position: "relative", display: "inline-block", fontFamily: "Anton, Impact, sans-serif", fontSize: 78, color: "#d8d0b8", opacity: 0.9 }}>
          LONDON
          <div style={{ position: "absolute", left: -10, top: 42, height: 12, width: `${108 * strike}%`, background: "#e23b2e", transform: "rotate(-5deg)" }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, fontFamily: "Anton, Impact, sans-serif", fontSize: 88, color: "#ffd35a", opacity: dest, transform: `scale(${0.85 + 0.15 * dest})`, marginTop: 6 }}>
          <svg width="64" height="54" viewBox="0 0 64 54" fill="none" style={{ flexShrink: 0 }}>
            <path d="M4 27H54M34 9L54 27L34 45" stroke="#ffd35a" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>LOS ANGELES</span>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- dunia + kamera */
export const Kompleks: React.FC<{ cam: Cam; f: number; realF?: number; overlayActive?: boolean }> = ({ cam, f, realF = 0, overlayActive = false }) => {
  const { width, height } = useVideoConfig();
  const target = useMemo(() => new THREE.Object3D(), []);
  const targetLA = useMemo(() => new THREE.Object3D(), []);
  const inLA = cam.pos[0] > 150;
  const high = cam.pos[1] > 30;
  const drawActors = !overlayActive;
  return (
    <AbsoluteFill style={{ background: "#ffb070" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 1400, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        <RetroSky at={cam.pos} pal="siang" sunU={0.3} />
        <SeaGround />
        <hemisphereLight args={["#cfe2ff", "#9a8a7a", 0.85]} />
        <group visible={!inLA}>
          <primitive object={target} position={[0, 0, -14]} />
          <directionalLight target={target} position={[-24, 20, -6]} intensity={4.0} color="#fff0d8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
            shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0006} shadow-radius={3} />
          <Kantor f={f} lit={cam.pos[2] > -12} act={drawActors && !inLA && !high && cam.pos[2] > -8} />
          <Gudang f={f} lit={cam.pos[2] < -4 && cam.pos[2] > -21 && cam.pos[1] < 20} />
          <Aksi1 f={f} realF={realF} act={drawActors && !inLA && !high && f < 468} />
          <Apron f={f} realF={realF} act={drawActors && !inLA && !high && cam.pos[2] < -6 && cam.pos[2] > -34} />
          <HoldD f={f} lit={cam.pos[2] < -26 && cam.pos[1] < 20 && cam.pos[0] < 150} act={drawActors && !inLA && !high && cam.pos[2] < -18} />
          <Kota cx={0} z={-110} seed={5} />
          <Palm p={[-9, 0, -20]} h={4} /><Palm p={[12, 0, -19]} h={4.4} />
        </group>
        <group visible={inLA}>
          <primitive object={targetLA} position={[LA_X + 8, 0, -42]} />
          <directionalLight target={targetLA} position={[LA_X - 16, 20, -30]} intensity={4.0} color="#fff0d8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
            shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0006} shadow-radius={3} />
          <BeaLA f={f} realF={realF} act={drawActors && inLA && !high && cam.pos[0] < LA_X + 9} />
          <KabinF f={f} act={drawActors && inLA && !high && cam.pos[0] > LA_X + 1.5} />
          <Kota cx={LA_X} z={-110} seed={9} n={22} />
          <Palm p={[LA_X - 9, 0, -20]} h={4} /><Palm p={[LA_X + 11, 0, -22]} h={4.6} /><Palm p={[LA_X - 14, 0, -34]} h={4.2} />
        </group>
        {high && <Awan f={f} camX={cam.pos[0]} camY={cam.pos[1]} />}
        {!high && !inLA && <Dust center={[0, 2, -6]} size={[6, 2.4, 8]} n={160} frame={0} color="#fff0d0" />}
        <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.2, aoRadius: 0.8, bloom: 0.5 }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 30% 35%, rgba(255,210,150,0.12), rgba(90,30,60,0.22))", mixBlendMode: "soft-light" }} />
      <FlightHud realF={realF} />
    </AbsoluteFill>
  );
};

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Garis waktu lama (fo) 1633 frame; pembuka (fo<440) dipercepat 1,2x agar tempo lebih cepat. Frame render = real. */
export const KOMPLEKS_OLD = 1633;
export const KOMPLEKS_FRAMES = 1560;
export const tauOf = (f: number) => (f < 367 ? (f * 440) / 367 : f + 73);
const KEYS: [number, number, number, number, number][] = [
  [0, -1.35, 1.5, -8.4, 62], [96, -1.45, 1.5, -8.5, 62], [156, -1.45, 1.5, -8.5, 62], [235, -1.30, 1.5, -7.8, 64],
  [272, -0.7, 1.5, -8.7, 62], [295, 0.2, 1.5, -9.2, 62], [318, 0.9, 1.5, -11.0, 60], [342, 0.9, 1.5, -14.2, 60], [372, 0.9, 1.5, -18.0, 60],
  [412, 1.10, 1.5, -18.0, 66], [462, 1.10, 1.5, -18.0, 66],
  [485, 0.55, 1.6, -19.8, 62], [525, 0.9, 2.1, -26.8, 58], [568, 0.9, 3.0, -31.2, 60], [605, 0.9, 3.0, -32.3, 60],
  [635, 0.9, 3.0, -32.3, 56], [745, 0.9, 3.0, -32.9, 54],
  [775, 0.9, 3.0, -28.0, 58], [805, 0.9, 3.0, -19.0, 60],
  [875, 0.9, 120, -19.0, 62], [990, 300, 120, -19.0, 62], [1060, 300, 1.6, -19.0, 60],
  [1105, 300, 1.6, -38.5, 60], [1130, 299.9, 1.35, -40.6, 66], [1195, 299.9, 1.35, -40.6, 66],
  [1265, 303.15, 1.4, -40.6, 68], [1335, 303.15, 1.4, -41.0, 66], [1495, 303.15, 1.4, -40.2, 68],
  [1515, 305.5, 1.6, -41.2, 60], [1535, 311.5, 1.6, -40.0, 62], [1552, 317.0, 1.4, -38.4, 66], [1633, 317.0, 1.4, -38.4, 66],
];
const kAt = (f: number): number[] => { if (f <= KEYS[0][0]) return KEYS[0].slice(1); for (let i = 0; i < KEYS.length - 1; i++) { const a = KEYS[i], b = KEYS[i + 1]; if (f <= b[0]) { const k = (f - a[0]) / (b[0] - a[0]); const e = k * k * (3 - 2 * k) * 0.5 + k * 0.5; return [1, 2, 3, 4].map((j) => lerp(a[j], b[j], e)); } } return KEYS[KEYS.length - 1].slice(1); };
export const kamKompleks = (f: number): Cam => {
  const rr = f > 830 && f < 1100 ? 24 : 8;
  const acc = [0, 0, 0, 0]; for (let d = -rr; d <= rr; d++) { const c = kAt(Math.max(0, Math.min(KOMPLEKS_OLD - 1, f + d))); for (let j = 0; j < 4; j++) acc[j] += c[j]; }
  const [x, y, z, fv] = acc.map((v) => v / (2 * rr + 1));
  return { pos: [x, y, z], look: [x, y, z - 10], fov: fv, roll: 0 };
};
export const UjiKompleks: React.FC<{ overlayActive?: boolean }> = ({ overlayActive = false }) => {
  const realF = useCurrentFrame();
  const fo = tauOf(realF);
  return <Kompleks cam={kamKompleks(fo)} f={fo} realF={realF} overlayActive={overlayActive} />;
};
