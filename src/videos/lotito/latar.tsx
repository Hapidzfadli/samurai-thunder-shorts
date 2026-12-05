/* ================================================================== */
/* LATAR "DIA MAKAN SATU PESAWAT": 4 set toon tanpa garis tepi         */
/*  panggung · ruang periksa · dapur terang · hangar                   */
/* Tiap set = ruangan mandiri di offset dunia sendiri.                 */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost, Box, P, G, OutlineCtx, Tex, label } from "../../engine";
import type { Vec3 } from "../../engine";
import { RetroSky } from "../../style";
import { RetroCard, CARD } from "../../characters";
import { MICHEL, DOKTER, TUKANG, PENONTON_A, PENONTON_B } from "./cast";
import { Kit, KitProvider } from "./kit";
import { Cessna, Troli, Televisi, Ranjang, LampuGantung, Komputer, BotolMinyak, Gelas, Plakat, GunungNasi, Sendok, MejaPeriksa, GarpuRaksasa, Sepeda } from "./props";

export type SetId = "panggung" | "periksa" | "dapur" | "hangar";
export const SET_ORIGIN: Record<SetId, Vec3> = { panggung: [0, 0, 0], periksa: [80, 0, 0], dapur: [-80, 0, 0], hangar: [0, 0, -90] };
export const at3 = (s: SetId, p: Vec3): Vec3 => [SET_ORIGIN[s][0] + p[0], SET_ORIGIN[s][1] + p[1], SET_ORIGIN[s][2] + p[2]];

type Lt = { bg: string; fog: string; fogN: number; fogF: number; hemiSky: string; hemiGround: string; hemiI: number; sun: string; sunI: number; sunPos: Vec3; rim: string; rimI: number; bounce: string; exposure: number; bloom: number };
const LT: Record<SetId, Lt> = {
  panggung: { bg: "#2a1a1c", fog: "#3a2326", fogN: 30, fogF: 90, hemiSky: "#ffd9b0", hemiGround: "#6a3a2a", hemiI: 0.9, sun: "#ffc890", sunI: 2.6, sunPos: [-8, 9, 12], rim: "#9fc0ff", rimI: 0.9, bounce: "#c8503a", exposure: 1.05, bloom: 0.5 },
  periksa: { bg: "#cfe3dc", fog: "#d8ece4", fogN: 40, fogF: 120, hemiSky: "#e4f2ec", hemiGround: "#8aa89a", hemiI: 1.0, sun: "#e8fff4", sunI: 1.5, sunPos: [-6, 12, 10], rim: "#b8d8ff", rimI: 0.5, bounce: "#a8d8c0", exposure: 1.05, bloom: 0.3 },
  dapur: { bg: "#ffe8cf", fog: "#fff0dc", fogN: 50, fogF: 140, hemiSky: "#fff6e6", hemiGround: "#f0c8a0", hemiI: 1.5, sun: "#fff2d0", sunI: 3.0, sunPos: [-8, 14, 10], rim: "#cfe4ff", rimI: 0.4, bounce: "#ffc0a0", exposure: 1.08, bloom: 0.35 },
  hangar: { bg: "#8a8478", fog: "#b8ae98", fogN: 36, fogF: 120, hemiSky: "#e8dcc0", hemiGround: "#5a5448", hemiI: 0.9, sun: "#ffd890", sunI: 2.8, sunPos: [10, 10, 14], rim: "#9fbce8", rimI: 0.8, bounce: "#c8a060", exposure: 1.05, bloom: 0.45 },
};

const Room: React.FC<{ w?: number; d?: number; h?: number; floor: string; wall: string; trim?: string; gap?: number }> = ({ w = 22, d = 16, h = 9, floor, wall, trim = "#00000000", gap = 0 }) => (
  <group>
    <Box s={[w, 0.4, d]} c={floor} p={[0, -0.2, -d / 2 + 5]} o={false} />
    {gap === 0 ? <Box s={[w, h, 0.4]} c={wall} p={[0, h / 2, -d + 5]} o={false} /> : (
      <group>
        <Box s={[(w - gap) / 2, h, 0.4]} c={wall} p={[-(w + gap) / 4, h / 2, -d + 5]} o={false} />
        <Box s={[(w - gap) / 2, h, 0.4]} c={wall} p={[(w + gap) / 4, h / 2, -d + 5]} o={false} />
        <Box s={[gap, h - 8, 0.4]} c={wall} p={[0, 8 + (h - 8) / 2, -d + 5]} o={false} />
      </group>
    )}
    <Box s={[0.4, h, d]} c={wall} p={[-w / 2, h / 2, -d / 2 + 5]} o={false} />
    <Box s={[0.4, h, d]} c={wall} p={[w / 2, h / 2, -d / 2 + 5]} o={false} />
    {trim !== "#00000000" && <Box s={[w, 0.5, 0.2]} c={trim} p={[0, 0.25, -d + 5.3]} o={false} />}
  </group>
);

/* ---------------- PANGGUNG ---------------- */
const Panggung: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Room floor="#9a6a3e" wall="#5a1a22" />
    {/* papan lantai */}
    {Array.from({ length: 11 }, (_, i) => <Box key={i} s={[0.05, 0.02, 16]} c="#7a5230" p={[-10 + i * 2, 0.01, -3]} o={false} />)}
    {/* tirai */}
    {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[1.5, 8.8, 0.5]} c={i % 2 ? "#a82030" : "#8a1a28"} p={[-9.6 + i * 1.75, 4.6, -10.6 + (i % 2) * 0.12]} o={false} />)}
    <Box s={[22, 0.5, 0.8]} c="#c9a03a" p={[0, 8.7, -10.2]} o={false} />
    {/* panggung kecil + meja panjang */}
    <Box s={[14, 0.4, 7]} c="#b88050" p={[0, 0.2, -2.5]} o={false} />
    <Box s={[7.5, 0.18, 1.5]} c="#f4efe0" p={[0, 1.55, -4.2]} o={false} />
    {[-3.4, 3.4].map((x) => <Box key={x} s={[0.2, 1.4, 1.3]} c="#7a5230" p={[x, 0.85, -4.2]} o={false} />)}
    <Box s={[7.4, 0.5, 0.06]} c="#c8453a" p={[0, 1.3, -3.44]} o={false} />
    {[-8.5, 8.5].map((x, k) => <Kit key={`pl${k}`} n={k ? "Plant_7_Big" : "Plant_1_Big"} p={[x, 0.4, -4]} s={1.8} r={k} />)}
    {[-6.5, 6.5].map((x, k) => <Kit key={`bs${k}`} n="Bush_Common_Flowers" p={[x, 0.4, 0.2]} s={1.1} r={k} />)}
    {/* bangku penonton + penonton */}
    {[-4.5, -1.5, 1.5, 4.5].map((x, k) => <group key={`bk${k}`}><Box s={[2.2, 0.3, 0.8]} c="#7a4a2a" p={[x, 0.55, 6.2]} o={false} /><Box s={[2.2, 0.9, 0.12]} c="#7a4a2a" p={[x, 1.0, 6.6]} o={false} /></group>)}
    <RetroCard p={{ ...PENONTON_A, expr: "kaget" }} position={[-4.4, 0.7, 6.0]} height={1.5} card={CARD_PBR} />
    <RetroCard p={{ ...PENONTON_B, expr: "senang" }} position={[1.6, 0.7, 6.0]} height={1.5} card={CARD_PBR} />
    <GarpuRaksasa p={[-2.8, 1.64, -4.0]} r={[0, 0.3, -1.45]} s={0.55} />
    {/* lampu sorot */}
    <spotLight position={[0, 12, 6]} angle={0.5} penumbra={0.7} intensity={260} color="#ffd8a0" distance={40} castShadow target-position={[0, 0, -1]} />
    <mesh position={[0, 11, -9]}><coneGeometry args={[4, 11, 20, 1, true]} /><meshBasicMaterial color="#ffd8a0" transparent opacity={0.06} depthWrite={false} toneMapped={false} /></mesh>
  </group>
);

/* ---------------- RUANG PERIKSA ---------------- */
const Periksa: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Room floor="#e4ece8" wall="#cfe6dc" trim="#7fb39a" />
    {Array.from({ length: 8 }, (_, i) => Array.from({ length: 6 }, (_, j) => <Box key={`${i}-${j}`} s={[2.74, 0.02, 2.4]} c={(i + j) % 2 ? "#dce6e2" : "#eef3f0"} p={[-9.6 + i * 2.75, 0.01, -9.6 + j * 2.5]} o={false} />))}
    {/* jendela */}
    <Box s={[4, 3.2, 0.2]} c="#bfe4ff" p={[-6, 5.2, -10.7]} o={false} />
    <Box s={[4.4, 3.6, 0.15]} c="#f2f2ee" p={[-6, 5.2, -10.8]} o={false} />
    {/* jam dinding */}
    <P g={G.cyl(0.9, 0.9, 0.2, 24)} c="#f6f2e6" position={[6, 6.2, -10.6]} rotation={[Math.PI / 2, 0, 0]} />
    <Box s={[0.1, 0.7, 0.05]} c="#2a2a2e" p={[6, 6.45, -10.45]} r={[0, 0, 0.4]} o={false} />
    <Box s={[0.1, 0.5, 0.05]} c="#2a2a2e" p={[6.2, 6.2, -10.45]} r={[0, 0, -1.2]} o={false} />
    {/* poster organ */}
    <Box s={[2.4, 3.2, 0.1]} c="#f6f2e6" p={[2, 5, -10.7]} o={false} />
    <P g={G.sph(0.8, 14, 10)} c="#e08a8a" position={[2, 5.2, -10.6]} scale={[1.2, 1.5, 0.2]} />
    <MejaPeriksa p={[0, 0, -4]} r={[0, 0.0, 0]} s={1.5} />
    <Box s={[7, 0.1, 0.9]} c="#a8b0b4" p={[7.6, 3.2, -10.2]} o={false} />
    <Kit n="Plant_1_Big" p={[-8.5, 0, -8.5]} s={2.2} r={1} />
    <Kit n="Fern_1" p={[8.8, 0, -7]} s={2.4} r={2} />
    {Array.from({ length: 5 }, (_, i) => <Kit key={`o${i}`} n={["CommonTree_1", "CommonTree_2", "Bush_Common", "CommonTree_3", "Bush_Common_Flowers"][i]} p={[-11 + i * 1.8, -1, -14.5]} s={2.4} r={i} />)}
    <Box s={[1.6, 2.4, 0.5]} c="#f2f2ee" p={[-9.2, 1.2, -9.4]} o={false} />
    <Box s={[0.5, 1.4, 0.4]} c="#7fb39a" p={[8.4, 0.7, -9.5]} o={false} />
    <pointLight position={[0, 8, -2]} intensity={60} distance={30} color="#f0fff8" />
  </group>
);

/* ---------------- DAPUR TERANG ---------------- */
const Dapur: React.FC<{ f: number; eaten: number }> = ({ f, eaten }) => {
  const t = f / 60;
  return (
    <group>
      <Room floor="#f6dcb8" wall="#ffe9c8" trim="#ff9fb8" />
      {Array.from({ length: 8 }, (_, i) => Array.from({ length: 6 }, (_, j) => <Box key={`${i}-${j}`} s={[2.74, 0.02, 2.4]} c={(i + j) % 2 ? "#ffd2a8" : "#ffeacc"} p={[-9.6 + i * 2.75, 0.01, -9.6 + j * 2.5]} o={false} />))}
      <Box s={[18, 1.8, 2]} c="#ffb8c8" p={[0, 0.9, -9.4]} o={false} />
      <Box s={[18.2, 0.2, 2.2]} c="#fff8ec" p={[0, 1.9, -9.4]} o={false} />
      <Box s={[3.4, 3, 0.4]} c="#cfe8ff" p={[-5, 5.2, -10.6]} o={false} />
      <P g={G.cyl(0.9, 0.9, 0.2, 24)} c="#fff8ec" position={[5.5, 6, -10.6]} rotation={[Math.PI / 2, 0, 0]} />
      <Box s={[0.1, 0.7, 0.05]} c="#2a2a2e" p={[5.5, 6.25, -10.45]} r={[0, 0, -t * 0.9]} o={false} />
      <Box s={[0.5, 4, 0.2]} c="#ffc8d8" p={[-2, 5, -10.6]} o={false} />
      <GunungNasi p={[1.0, 0.6, -2.4]} s={0.7} eaten={eaten} />
      <Sendok p={[3.0, 0.1, -1.4]} r={[0, 0.2, 0.5]} s={1.1} />
      <Kit n="Plant_7_Big" p={[8.4, 0, -8.2]} s={2.0} r={2} />
      <Kit n="Fern_1" p={[-8.6, 0, -7]} s={2.2} r={1} />
      {Array.from({ length: 4 }, (_, i) => <Kit key={`o${i}`} n={["CommonTree_2", "Bush_Common_Flowers", "CommonTree_4", "Bush_Common"][i]} p={[-7.4 + i * 1.5, -1, -13.6]} s={2.0} r={i} />)}
      {[-7, -5, 4, 6.5].map((x, i) => <group key={`j${i}`}><P g={G.cyl(0.28, 0.28, 0.6, 12)} c={["#e8a8b8", "#a8d8e8", "#f6d27a", "#c8e0a0"][i]} position={[x, 2.2, -9.4]} /><Box s={[0.1, 0.1, 0.1]} c="#ffffff" p={[x, 2.55, -9.4]} o={false} /></group>)}
      {/* uap */}
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.sin(t * 1.3 + i) * 0.7, 3.8 + ((t * 0.9 + i * 0.4) % 2.4), -3 + Math.cos(t + i) * 0.5]}><sphereGeometry args={[0.35 + i * 0.03, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.28 * (1 - ((t * 0.9 + i * 0.4) % 2.4) / 2.4)} depthWrite={false} toneMapped={false} /></mesh>)}
    </group>
  );
};

/* ---------------- HANGAR ---------------- */
const Hangar: React.FC<{ f: number; cut: number }> = ({ f, cut }) => (
  <group>
    <Room w={26} d={22} h={11} floor="#8a8478" wall="#a09886" gap={10} />
    <Box s={[1.2, 9, 0.7]} c="#5a5448" p={[-5.6, 4.5, -16.4]} o={false} />
    <Box s={[1.2, 9, 0.7]} c="#5a5448" p={[5.6, 4.5, -16.4]} o={false} />
    <Box s={[12, 1.0, 0.7]} c="#5a5448" p={[0, 8.5, -16.4]} o={false} />
    {/* padang di luar pintu: tanah + pohon + rumput + batu (kit CC0) */}
    <Box s={[140, 0.4, 120]} c="#86a844" p={[0, -0.25, -82]} o={false} />
    {Array.from({ length: 14 }, (_, i) => <Kit key={`t${i}`} n={`CommonTree_${(i % 4) + 1}`} p={[-30 + i * 4.6 + ((i * 7) % 3), 0, -30 - ((i * 5) % 9)]} s={2.6 + (i % 3) * 0.5} r={i * 1.3} sway={0.01} f={f} />)}
    {Array.from({ length: 22 }, (_, i) => <Kit key={`g${i}`} n={["Grass_Common_Tall", "Grass_Wispy_Tall", "Clover_1", "Flower_3_Group", "Bush_Common"][i % 5]} p={[-5 + (i % 11) * 1.0, 0, -17.8 - Math.floor(i / 11) * 1.5]} s={1.4 + (i % 3) * 0.3} r={i} sway={0.05} f={f} />)}
    {[-4.4, 4.6].map((x, k) => <Kit key={`r${k}`} n={`Rock_Medium_${k + 1}`} p={[x, 0, -18.6]} s={0.8} r={k * 2} />)}
    {/* kasau atap */}
    {[-8, -2.7, 2.7, 8].map((x) => <Box key={x} s={[0.5, 0.5, 22]} c="#6a6458" p={[x, 10.6, -6]} o={false} />)}
    {/* marka lantai */}
    <Box s={[0.3, 0.02, 20]} c="#e8c050" p={[-4.2, 0.01, -6]} o={false} />
    <Box s={[0.3, 0.02, 20]} c="#e8c050" p={[4.2, 0.01, -6]} o={false} />
    <Cessna p={[0, 0, -7]} r={[0, 0.9, 0]} s={1.35} cut={cut} />
    {/* kotak peralatan + drum */}
    <Box s={[2, 1.4, 1.2]} c="#c8453a" p={[-9, 0.7, -4]} o={false} />
    <P g={G.cyl(0.6, 0.6, 1.5, 14)} c="#3a6a8a" position={[9, 0.75, -3]} />
    <spotLight position={[0, 6, -14]} angle={0.7} penumbra={0.8} intensity={140} color="#ffe0a0" distance={40} />
  </group>
);

/* ---------------- pembungkus ---------------- */
export const LatarLotito: React.FC<{ set: SetId; f: number; cam: Cam; cut?: number; eaten?: number; focusRange?: number; blur?: number; children?: React.ReactNode }> = ({ set, f, cam, cut = 0, eaten = 0, focusRange = 9, blur = 3.2, children }) => {
  const l = LT[set], o = SET_ORIGIN[set];
  return (
    <OutlineCtx.Provider value={false}>
      <KitProvider>
      <Rig cam={cam} />
      <color attach="background" args={[l.bg]} />
      <fog attach="fog" args={[l.fog, l.fogN, l.fogF]} />
      <hemisphereLight args={[l.hemiSky, l.hemiGround, l.hemiI]} />
      <directionalLight position={[o[0] + l.sunPos[0], l.sunPos[1], o[2] + l.sunPos[2]]} target-position={[o[0], 0, o[2] - 2]} intensity={l.sunI} color={l.sun} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0006} />
      <directionalLight position={[o[0] + 6, 7, o[2] - 12]} intensity={l.rimI} color={l.rim} />
      <directionalLight position={[o[0], -6, o[2] + 8]} intensity={0.3} color={l.bounce} />
      <group position={o}>
        {set === "panggung" && <Panggung f={f} />}
        {set === "periksa" && <Periksa f={f} />}
        {set === "dapur" && <Dapur f={f} eaten={eaten} />}
        {set === "hangar" && <Hangar f={f} cut={cut} />}
        {children}
      </group>
      <CinePost look={{ exposure: l.exposure, env: 0.3, ao: 1.2, aoRadius: 1.1, bloom: l.bloom, ink: { strength: 0, contrast: 1.05, saturation: 1.1 }, dof: { focus: cam.look, range: focusRange, blur } }} />
      </KitProvider>
    </OutlineCtx.Provider>
  );
};

/* ---------------- pratinjau 6 sudut ---------------- */
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };
type Shot = { set: SetId; name: string; cam: Cam; range: number; blur: number; cut?: number; node?: React.ReactNode };
const SHOTS: Shot[] = [
  { set: "panggung", name: "Panggung: Michel besar (hook)", cam: { pos: [0.3, 1.7, 3.8], look: [0, 1.4, -1], fov: 38, roll: 0 }, range: 6, blur: 3.2,
    node: <><RetroCard p={{ ...MICHEL, expr: "senang", mouthOpen: 0.5 }} position={[0, 0.4, -1]} height={2.3} card={CARD_PBR} /><Cessna p={[3.2, 0.4, -4.5]} r={[0, 0.9, 0]} s={0.6} cut={0.3} /></> },
  { set: "panggung", name: "Panggung: lebar + tumpukan benda", cam: { pos: [-2, 3.4, 11], look: [0, 1.6, -3], fov: 56, roll: 0 }, range: 20, blur: 1.8,
    node: <><RetroCard p={MICHEL} position={[0.2, 0.4, -0.6]} height={2.3} card={CARD_PBR} /><Troli p={[-4, 0.4, -1.5]} r={[0, 0.5, 0]} s={1.3} /><Televisi p={[-5.5, 0.4, 0.5]} s={1.3} /><Ranjang p={[4.5, 0.4, -1.5]} r={[0, -0.4, 0]} s={1.2} /><Komputer p={[-2.6, 0.4, -3.4]} s={1.2} /><Sepeda p={[3.4, 0.4, 1.0]} r={[0, -0.7, 0]} s={1.5} /><LampuGantung p={[-6.5, 3, -2]} s={1.1} /></> },
  { set: "periksa", name: "Ruang periksa: dokter + Michel", cam: { pos: [0.2, 2.0, 2.6], look: [0.2, 1.8, -3], fov: 46, roll: 0 }, range: 8, blur: 3.0,
    node: <><RetroCard p={{ ...MICHEL, expr: "datar" }} position={[-0.5, 1.55, -4]} height={2.1} card={CARD_PBR} /><RetroCard p={{ ...DOKTER, expr: "kaget" }} position={[0.8, 0.05, -1.2]} height={2.2} card={CARD_PBR} /></> },
  { set: "dapur", name: "Dapur terang: gunung nasi", cam: { pos: [1.5, 3.0, 12.5], look: [0, 2.0, -4], fov: 56, roll: 0 }, range: 20, blur: 1.8 },
  { set: "hangar", name: "Hangar: pesawat utuh + tukang", cam: { pos: [-5, 3.0, 9], look: [0, 1.8, -6], fov: 50, roll: 0 }, range: 14, blur: 2.2,
    node: <><RetroCard p={{ ...TUKANG, expr: "datar" }} position={[2.2, 0.05, -2.2]} height={2.2} card={CARD_PBR} /><BotolMinyak p={[-2.2, 0, 0]} s={1.3} /><Gelas p={[-1.4, 0, 0]} s={1.1} /></> },
  { set: "hangar", name: "Hangar: tinggal rangka + plakat", cam: { pos: [1.5, 2.4, 7], look: [0, 1.6, -5], fov: 46, roll: 0 }, range: 12, blur: 2.8, cut: 0.95,
    node: <><RetroCard p={{ ...MICHEL, expr: "senang" }} position={[-1.4, 0.05, -1.6]} height={2.3} card={CARD_PBR} /><Plakat p={[1.6, 0, -1.2]} r={[0, -0.4, 0]} s={1.1} /></> },
];
export const LATAR_LOTITO_PICKS = SHOTS.length;

export const PratinjauLatarLotito: React.FC = () => {
  const f = useCurrentFrame();
  const s = SHOTS[Math.min(SHOTS.length - 1, f)];
  const cam: Cam = { ...s.cam, pos: at3(s.set, s.cam.pos), look: at3(s.set, s.cam.look) };
  return (
    <AbsoluteFill style={{ background: "#101830" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: cam.fov, near: 0.15, far: 600, position: cam.pos }}>
        <LatarLotito set={s.set} f={f * 40} cam={cam} cut={s.cut ?? 0} focusRange={s.range} blur={s.blur}>{s.node}</LatarLotito>
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900, color: "#fbbf24", textShadow: "0 2px 5px #000" }}>#{f + 1} {s.name}</div>
    </AbsoluteFill>
  );
};
