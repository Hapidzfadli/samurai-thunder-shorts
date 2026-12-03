/* ================================================================== */
/* PANDUAN GAYA "RETRO GURUN": tokoh & latar acuan gaya Retro 3D.     */
/* Komposisi: SheetGayaRetro (lembar pemeran) + UjiGayaRetro (3 shot).*/
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { G, ToonRes } from "../../engine/toon";
import { CinePost, Dust, LightShaft } from "../../engine/postprocess";
import { BRASS, Box, INK, P, Tex, WOOD, WOOD_D, label, stdMat } from "../../engine/primitives";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import { Cam, Rig } from "../../camera";
import { blindsGobo, retroMat } from "../../style/retroMat";
import { drawBoard, drawCalendar, drawCert, drawClock, drawFloor, drawRug, drawView, drawWainscot, drawWall } from "../../style/textures";
import { AddingMachine, Blinds, Cabinet, Cactus, Chair, CoatRack, Desk, DeskLamp, Mug, PaperStack, PendantLamp, Phone, Plant, WaterCooler } from "../../style/furniture";
import { RetroExpr, RetroParams, drawRetro, retroHead } from "../drawRetro";
import { RetroCard, RetroInHand } from "../CharacterCard";

export const JONI: RetroParams = {
  build: "kurus",
  shirt: "#2f8f86",
  lapel: "#f4eee4",
  tie: "#e0662e",
  tieStripe: "#f6b070",
  collar: true,
  buttons: true,
  hair: "side",
  hairColor: "#b5562a",
  expr: "licik",
  nametag: true,
  pocket: true,
  pen: "#3a6ac8",
  pants: "#3b3a52",
  pantsFrac: 0.14,
};
export const WATI: RetroParams = {
  build: "pir",
  shirt: "#e8735c",
  lapel: "#fbe6d6",
  collar: true,
  buttons: true,
  belt: "#6a2a2a",
  pants: "#7a3a4a",
  pantsFrac: 0.22,
  hair: "bob",
  hairColor: "#2a1a16",
  expr: "datar",
  pocket: true,
};
export const HARYO: RetroParams = {
  build: "gendut",
  shirt: "#8a8a3e",
  lapel: "#f2e6cc",
  tie: "#6a2a5a",
  tieStripe: "#c87ab0",
  collar: true,
  buttons: true,
  belt: "#2a1e14",
  pants: "#4a3a26",
  pantsFrac: 0.16,
  hat: "bowler",
  hatColor: "#5a3a22",
  hair: "bald",
  hairColor: "#3a2418",
  expr: "senang",
  badge: "#e8c050",
};

const CAST: [string, string, string, RetroParams][] = [
  ["Joni", "DODI · kurus", "Juru hitung muda, rompi hijau toska, dasi oranye bergaris, rambut jahe", JONI],
  ["Bu Wati", "ARA · pir", "Kepala arsip, blus salem, rambut bob hitam, ikat pinggang", WATI],
  ["Pak Haryo", "DODI (berat) · gendut", "Manajer bank, jas zaitun, topi bowler, lencana emas", HARYO],
];
const EXPR: [string, RetroParams, RetroExpr, number?][] = [
  ["Joni licik", JONI, "licik"],
  ["Joni kaget", JONI, "kaget"],
  ["Joni meringis", JONI, "meringis"],
  ["Joni senang", JONI, "senang"],
  ["Wati curiga", WATI, "datar"],
  ["Wati marah", WATI, "marah"],
  ["Haryo bangga", HARYO, "nyengir"],
  ["Haryo takut", HARYO, "takut"],
];
const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, w, h);
    draw(c);
  }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
const VIEWS: [string, Partial<RetroParams>][] = [
  ["depan", {}],
  ["¾ kanan", { turn: 0.5 }],
  ["¾ kiri", { turn: -0.5, light: -1 }],
  ["cahaya kiri", { light: -1, expr: "nyengir" }],
];

export const SheetGayaRetro: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 70%, #c87058)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 22, left: 40, fontSize: 44, fontWeight: 900 }}>UJI GAYA "RETRO GURUN" v2 · Lembar pemeran orisinal</div>
    <div style={{ position: "absolute", top: 100, left: 20, width: 1150, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={{ width: 360, textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawRetro(c, p)} style={{ width: 360, height: 600 }} />
          <div style={{ fontSize: 34, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#8a2a1a" }}>{v}</div>
          <div style={{ fontSize: 20, opacity: 0.85, height: 56 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 100, left: 1200, fontSize: 30, fontWeight: 800 }}>Joni: arah hadap & sisi cahaya</div>
    <div style={{ position: "absolute", top: 150, left: 1180, width: 1200, display: "flex", justifyContent: "space-around" }}>
      {VIEWS.map(([n, v]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...JONI, ...v })} style={{ width: 270, height: 450 }} />
          <div style={{ fontSize: 24, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 820, left: 40, fontSize: 32, fontWeight: 800 }}>Ekspresi</div>
    <div style={{ position: "absolute", top: 860, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={340} h={340} draw={(c) => retroHead(c, { ...p, expr: e, sweat: e === "takut" || e === "meringis" }, 170, 200, 120)} style={{ width: 230, height: 230 }} />
          <div style={{ fontSize: 22, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

const ROOM = { x0: -3, x1: 3, zb: -3, zf: 4, h: 3.2 };
const WIN = { x0: -1.7, x1: 1.3, y0: 0.95, y1: 2.75 };
const Room: React.FC = () => {
  const { x0, x1, zb, h } = ROOM;
  return (
    <group>
      <Tex w={8} h={9} px={1024} k="lantai" draw={drawFloor} p={[0, 0, 0.5]} r={[-Math.PI / 2, 0, 0]} rep={[2, 2]} />
      <Tex w={2.6} h={1.7} px={512} k="karpet" draw={drawRug} p={[0.1, 0.008, 0.6]} r={[-Math.PI / 2, 0, 0]} o={1.5} />
      <Tex w={x1 - x0} h={h - WIN.y1} px={1024} k="dind-atas" draw={drawWall} p={[0, (h + WIN.y1) / 2, zb]} />
      <Tex w={WIN.x0 - x0} h={WIN.y1} px={512} k="dind-kiri" draw={drawWall} p={[(x0 + WIN.x0) / 2, WIN.y1 / 2, zb]} />
      <Tex w={x1 - WIN.x1} h={WIN.y1} px={512} k="dind-kanan" draw={drawWall} p={[(x1 + WIN.x1) / 2, WIN.y1 / 2, zb]} />
      <Tex w={WIN.x1 - WIN.x0} h={WIN.y0} px={512} k="dind-bawah" draw={drawWall} p={[(WIN.x0 + WIN.x1) / 2, WIN.y0 / 2, zb]} />
      <Tex w={x1 - x0} h={0.9} px={1024} k="lis-bel" draw={drawWainscot} p={[0, 0.45, zb + 0.02]} />
      <Box s={[WIN.x1 - WIN.x0 + 0.16, 0.1, 0.22]} c="#c8a870" p={[(WIN.x0 + WIN.x1) / 2, WIN.y0 - 0.02, zb + 0.06]} />
      <Box s={[WIN.x1 - WIN.x0 + 0.16, 0.08, 0.14]} c="#c8a870" p={[(WIN.x0 + WIN.x1) / 2, WIN.y1, zb]} />
      {[WIN.x0, (WIN.x0 + WIN.x1) / 2, WIN.x1].map((x) => (
        <Box key={x} s={[0.07, WIN.y1 - WIN.y0, 0.12]} c="#c8a870" p={[x, (WIN.y0 + WIN.y1) / 2, zb]} />
      ))}
      <Box s={[WIN.x1 - WIN.x0, 0.05, 0.08]} c="#c8a870" p={[(WIN.x0 + WIN.x1) / 2, 1.95, zb]} />
      <Blinds x0={WIN.x0} x1={WIN.x1} yTop={WIN.y1 - 0.08} n={7} z={zb + 0.12} />
      <Tex w={9} h={5.4} px={1024} k="pemandangan" draw={drawView} p={[-0.2, 1.9, zb - 3.2]} basic />
      <Tex w={ROOM.zf - zb} h={h} px={1024} k="dind-L" draw={drawWall} p={[x0, h / 2, (zb + ROOM.zf) / 2]} r={[0, Math.PI / 2, 0]} />
      <Tex w={ROOM.zf - zb} h={0.9} px={1024} k="lis-L" draw={drawWainscot} p={[x0 + 0.02, 0.45, (zb + ROOM.zf) / 2]} r={[0, Math.PI / 2, 0]} />
      <Tex w={ROOM.zf - zb} h={h} px={1024} k="dind-R" draw={drawWall} p={[x1, h / 2, (zb + ROOM.zf) / 2]} r={[0, -Math.PI / 2, 0]} />
      <Tex w={ROOM.zf - zb} h={0.9} px={1024} k="lis-R" draw={drawWainscot} p={[x1 - 0.02, 0.45, (zb + ROOM.zf) / 2]} r={[0, -Math.PI / 2, 0]} />
      <mesh position={[0, h, 0.5]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 9]} />
        <primitive object={retroMat({ color: "#f0d6b0", y0: -4.5, y1: 4.5, grad: 0.35 })} attach="material" />
      </mesh>
      <group position={[2.15, 2.15, zb + 0.03]}>
        <P g={G.cyl(0.26, 0.26, 0.05, 32)} c="#c88a3a" rotation={[Math.PI / 2, 0, 0]} />
        <Tex w={0.4} h={0.4} k="jam" draw={drawClock} p={[0, 0, 0.03]} />
      </group>
      <Tex w={0.5} h={0.66} k="kalender" draw={drawCalendar} p={[2.2, 1.35, zb + 0.03]} o={1.5} />
      <Tex w={0.56} h={0.72} k="piagam" draw={drawCert} p={[-2.35, 1.85, zb + 0.03]} o={2} />
      <Tex w={0.9} h={0.2} k="papan-arsip" draw={label("ARSIP & KAS", "#2f6f6a", "#f6dc8a", "bold 70px Georgia")} p={[-2.3, 2.75, zb + 0.03]} o={2} />
      <group position={[x0 + 0.03, 0, 1.4]} rotation={[0, Math.PI / 2, 0]}>
        <Box s={[1.0, 2.2, 0.05]} c="#7a4628" p={[0, 1.1, 0]} />
        <Tex w={0.72} h={0.9} k="kaca-pintu" draw={label("RUANG\nARSIP 7", "#cfe6e0", "#2a4a48", "bold 64px Georgia", "#a8c8c0")} p={[0, 1.55, 0.03]} />
        <P g={G.sph(0.04, 12, 8)} m={stdMat(BRASS, 0.3, 0.8)} position={[0.38, 1.05, 0.06]} />
      </group>
      <Tex w={1.3} h={0.9} k="papan-gabus" draw={drawBoard} p={[x0 + 0.03, 1.7, -1.2]} r={[0, Math.PI / 2, 0]} o={2.5} />
      <group position={[x1 - 0.2, 0, -0.6]} rotation={[0, -Math.PI / 2, 0]}>
        {[0.6, 1.1, 1.6].map((y) => (
          <group key={y}>
            <Box s={[1.4, 0.04, 0.36]} c={WOOD} p={[0, y, 0]} />
            {Array.from({ length: 11 }, (_, i) => (
              <Box key={i} s={[0.07, 0.34, 0.28]} c={["#c84a2a", "#2f6f9a", "#e0a030", "#3f8a4a", "#8a4a8a"][(i + y * 10) % 5]} p={[-0.6 + i * 0.1 + (i > 6 ? 0.08 : 0), y + 0.19, 0]} r={[0, 0, i === 7 ? 0.3 : 0]} o={1.2} />
            ))}
          </group>
        ))}
        <Box s={[0.04, 1.8, 0.36]} c={WOOD_D} p={[-0.72, 0.9, 0]} />
        <Box s={[0.04, 1.8, 0.36]} c={WOOD_D} p={[0.72, 0.9, 0]} />
      </group>
    </group>
  );
};

type ShotDef = { cam: Cam; dof?: Vec3; word: string };
const SHOTS: ShotDef[] = [
  { cam: { pos: [-0.3, 1.5, 4.3], look: [0.35, 1.22, -1.4], fov: 56, roll: 0 }, word: "ANGKA" },
  { cam: { pos: [1.05, 1.0, 0.85], look: [0.42, 1.45, -1.15], fov: 46, roll: 0 }, dof: [0.3, 1.5, -1.15], word: "ACAK?" },
  { cam: { pos: [0.15, 1.62, 0.75], look: [0.3, 1.5, -1.15], fov: 36, roll: 0 }, word: "MUSTAHIL" },
];
const KEY_DIR: Vec3 = [-9, 7, -14];

export const Sub: React.FC<{ w: string }> = ({ w }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", fontFamily: "Inter, Arial Black, sans-serif", fontWeight: 900, fontSize: 96, color: "#fff", WebkitTextStroke: "6px #2a1a10", paintOrder: "stroke", textShadow: "0 6px 0 rgba(40,20,10,0.6)" }}>{w}</div>
);

export const Paper: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: 0.22 }}>
    <svg width="100%" height="100%">
      <filter id="kertas">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" />
        <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.4  0 0 0 0 0.3  0 0 0 1.2 -0.2" />
      </filter>
      <rect width="100%" height="100%" filter="url(#kertas)" />
    </svg>
  </AbsoluteFill>
);

export type InteriorProps = {
  cam?: Cam;
  dof?: Vec3;
  word?: string | null;
  joni?: Partial<RetroParams>;
  wati?: Partial<RetroParams>;
  haryo?: Partial<RetroParams>;
  overlay?: boolean;
  shaft?: boolean;
  t?: number;
};

export const UjiGayaRetro: React.FC<InteriorProps> = (props) => {
  const frame = props.t ?? useCurrentFrame();
  const { width, height } = useVideoConfig();
  const S = SHOTS[Math.min(frame, SHOTS.length - 1)];
  const cam = props.cam ?? S.cam;
  const dofAt = props.cam ? props.dof : S.dof;
  const overlay = props.overlay ?? true;
  const focus: Vec3 = [0, 0, -0.8];
  const target = useMemo(() => new THREE.Object3D(), []);
  const gobo = useMemo(() => blindsGobo(), []);
  const goboTarget = useMemo(() => new THREE.Object3D(), []);
  const ls = 1;
  const card = { tint: "#fff0e4", shade: "#e6cfd2", rim: "#ffc890", lightSide: -ls, realShadow: true };
  const joni: RetroParams = { ...JONI, light: -1, expr: frame === 2 ? "licik" : "nyengir", armR: [60, 60], armL: [-10, -20], look: frame === 2 ? 0.4 : 0, ...props.joni };
  const wati: RetroParams = { ...WATI, light: -1, expr: "datar", turn: 0.45, armL: [-40, -70], look: 0.6, ...props.wati };
  const haryo: RetroParams = { ...HARYO, light: -1, turn: -0.3, armR: [-30, -90], ...props.haryo };
  const JP: Vec3 = [0.3, 0, -1.15];
  const WP: Vec3 = [-0.42, 0, 1.9];
  const HP: Vec3 = [1.3, 0, -2.15];
  return (
    <AbsoluteFill style={{ background: "#f0b080" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 200, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffd6b0", "#7a4a5a", 1.15]} />
        <ambientLight intensity={0.25} color="#ffc8a8" />
        <primitive object={target} position={focus} />
        <directionalLight
          target={target}
          position={[focus[0] + KEY_DIR[0], focus[1] + KEY_DIR[1], focus[2] + KEY_DIR[2]]}
          intensity={2.6}
          color="#ffac6a"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-camera-near={1}
          shadow-camera-far={40}
          shadow-bias={-0.0006}
          shadow-radius={5}
        />
        <primitive object={goboTarget} position={[0.9, 0.2, -0.6]} />
        <spotLight map={gobo} castShadow position={[-2.2, 6.2, -7.4]} target={goboTarget} angle={0.3} penumbra={0.2} intensity={32} distance={0} decay={0} color="#ffc488" shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0006} />
        <Room />
        <PendantLamp p={[0.3, 2.6, -0.4]} on={2.2} />
        <Desk p={[0.25, 0, -0.65]} />
        <Chair p={[0.35, 0, -1.55]} r={0.2} />
        <DeskLamp p={[-0.45, 0.81, -0.75]} on={1.6} />
        <AddingMachine p={[0.35, 0.81, -0.55]} r={-0.15} />
        <PaperStack p={[0.85, 0.81, -0.7]} r={0.2} n={9} />
        <PaperStack p={[-0.15, 0.81, -0.5]} r={-0.5} n={3} />
        <Phone p={[1.0, 0.81, -0.35]} r={-0.5} />
        <Mug p={[-0.25, 0.81, -0.85]} />
        <Cactus p={[-0.62, 0.81, -0.45]} />
        <Cabinet p={[-2.55, 0, -2.4]} r={0.25} labels={["A–F", "G–M", "N–Z", "1964"]} />
        <Cabinet p={[-1.95, 0, -2.6]} r={0.1} labels={["KAS", "CEK", "BON", "LAIN"]} />
        <Plant p={[1.85, 0, -2.6]} s={1.6} />
        <WaterCooler p={[2.55, 0, -1.9]} />
        <CoatRack p={[-2.5, 0, 0.3]} />
        <Plant p={[-2.4, 0, 2.2]} s={1.2} />
        <RetroCard p={joni} position={JP} height={2.05} card={card} />
        <RetroInHand p={joni} position={JP} height={2.05} cam={cam.pos} hand="R" off={[0, 0.02, 0.02]}>
          <group rotation={[0, 0, 0.5]}>
            <P g={G.tor(0.075, 0.012, 8, 28)} m={stdMat(BRASS, 0.3, 0.8)} o={1.5} position={[0, 0.11, 0]} />
            <mesh position={[0, 0.11, 0]}>
              <circleGeometry args={[0.075, 24]} />
              <meshPhysicalMaterial color="#e8f6ff" transparent opacity={0.3} roughness={0} />
            </mesh>
            <P g={G.cyl(0.013, 0.016, 0.12, 8)} c="#4a2a8a" o={1.2} position={[0, -0.02, 0]} />
          </group>
        </RetroInHand>
        <RetroCard p={wati} position={WP} height={1.75} card={card} />
        <RetroInHand p={wati} position={WP} height={1.75} cam={cam.pos} hand="L" off={[0, -0.02, 0.03]}>
          <Box s={[0.26, 0.34, 0.02]} c="#d8903a" o={1.5} r={[0, 0, 0.2]} />
        </RetroInHand>
        <RetroCard p={haryo} position={HP} height={1.75} card={card} />
        <RetroInHand p={haryo} position={HP} height={1.75} cam={cam.pos} hand="R" off={[0, 0, 0.03]}>
          <P g={G.cyl(0.04, 0.034, 0.08, 14)} c="#f6f2ea" o={1.2} />
        </RetroInHand>
        {(props.shaft ?? frame === 0) && <LightShaft from={[-1.4, 2.6, -3.0]} to={[0.3, 0.0, -0.4]} r0={0.7} r1={1.4} color="#ffcf98" strength={0.32} />}
        <Dust center={[-0.5, 1.7, -2.4]} size={[2.4, 1.8, 1.0]} n={220} frame={frame} color="#fff0d0" />
        <CinePost look={{ exposure: 1.05, env: 0.25, ao: 1.6, aoRadius: 0.6, bloom: 0.55, dof: dofAt ? { focus: dofAt, range: 1.2, blur: 2.2 } : undefined }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 30% 35%, rgba(255,190,120,0.16), rgba(90,30,60,0.28))", mixBlendMode: "soft-light" }} />
      <Paper />
      {props.word !== null && <Sub w={props.word ?? S.word} />}
      {overlay && <Watermark />}
    </AbsoluteFill>
  );
};
