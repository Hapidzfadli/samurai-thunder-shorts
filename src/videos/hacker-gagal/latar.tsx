/* ================================================================== */
/* LATAR "HACKER INI GAGAL 47 KALI": pembungkus 4 set + mood cahaya + pratinjau 6 shot */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost, Kit3DProvider, OutlineCtx, ToonRes } from "../../engine";
import type { Vec3 } from "../../engine";
import { RetroCard, CARD } from "../../characters";
import type { RetroParams } from "../../characters";
import { Gang, KamarHacker, RuangTengah, Teras } from "./dekor";
import type { LayarState } from "./dekor";
import { HG_KIT } from "./kit";
import { BU_TINI, DIMAS, DIMAS_POLOS, TUKANG_BAKSO } from "./cast";

export type SetId = "kamar" | "gang" | "teras" | "tengah";
export const SET_ORIGIN: Record<SetId, Vec3> = { kamar: [0, 0, 0], gang: [200, 0, 0], teras: [-200, 0, 0], tengah: [0, 0, -200] };
export const at3 = (s: SetId, p: Vec3): Vec3 => [SET_ORIGIN[s][0] + p[0], SET_ORIGIN[s][1] + p[1], SET_ORIGIN[s][2] + p[2]];
export const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };

type Lt = { bg: string; fog: string; fogN: number; fogF: number; hemiSky: string; hemiGround: string; hemiI: number; sun: string; sunI: number; sunPos: Vec3; rim: string; rimI: number; bounce: string; exposure: number; bloom: number };
const mk = (o: Partial<Lt>): Lt => ({ bg: "#101020", fog: "#14142a", fogN: 40, fogF: 110, hemiSky: "#6a70c8", hemiGround: "#2a2040", hemiI: 0.9, sun: "#c8d0ff", sunI: 1.0, sunPos: [-6, 12, 10], rim: "#ff4fd8", rimI: 1.0, bounce: "#4a3a8a", exposure: 1.0, bloom: 0.5, ...o });

/** kamar hacker: lightState 0 normal · 1 lampu merah berkedip · 2 strobo hijau-cyan · 3 MATI LAMPU · 4 hangat (akhir) */
export const lightKamar = (state: number, f: number): Lt => {
  if (state === 1) { const b = f % 14 < 7; return mk({ hemiSky: b ? "#ff3a3a" : "#6a2a3a", hemiI: b ? 1.3 : 0.7, rim: "#ff3a3a", rimI: b ? 2.2 : 0.8, sunI: 0.7, bloom: 0.8, exposure: 1.0 }); }
  if (state === 2) { const b = f % 10 < 5; return mk({ hemiSky: b ? "#3affb0" : "#33e0ff", hemiI: 1.1, rim: b ? "#33e0ff" : "#3affb0", rimI: 2.0, sunI: 0.6, bloom: 1.0, exposure: 1.05 }); }
  if (state === 3) return mk({ hemiSky: "#10142a", hemiGround: "#05060c", hemiI: 0.06, sunI: 0.0, rim: "#ff2a2a", rimI: 0.25, bounce: "#000000", exposure: 0.75, bloom: 1.2, bg: "#04040a", fog: "#04040a" });
  if (state === 4) return mk({ hemiSky: "#ffd9b0", hemiGround: "#6a4a3a", hemiI: 1.1, sun: "#ffc890", sunI: 1.8, rim: "#9fc0ff", rimI: 0.8, bounce: "#c8856a", exposure: 1.05, bloom: 0.4, bg: "#2a2030", fog: "#2a2030" });
  return mk({});
};
const LT: Record<Exclude<SetId, "kamar">, Lt> = {
  gang: mk({ bg: "#080c1c", fog: "#0c1228", fogN: 30, fogF: 100, hemiSky: "#5a70c8", hemiGround: "#1a2040", hemiI: 0.8, sun: "#9fb4ff", sunI: 1.3, sunPos: [8, 14, 6], rim: "#ffb870", rimI: 0.8, bounce: "#3a3a6a", exposure: 1.0, bloom: 0.5 }),
  teras: mk({ bg: "#bfe0ff", fog: "#d8ecff", fogN: 60, fogF: 160, hemiSky: "#e8f6ff", hemiGround: "#9ac878", hemiI: 1.5, sun: "#fff2d0", sunI: 3.2, sunPos: [-8, 16, 10], rim: "#cfe8ff", rimI: 0.5, bounce: "#bfe8a0", exposure: 1.25, bloom: 0.35 }),
  tengah: mk({ bg: "#ffe8cf", fog: "#fff0dc", fogN: 50, fogF: 140, hemiSky: "#fff4e0", hemiGround: "#d8a870", hemiI: 1.3, sun: "#ffe0b0", sunI: 2.2, sunPos: [-6, 12, 8], rim: "#ffcf9a", rimI: 0.5, bounce: "#ffb890", exposure: 1.1, bloom: 0.45 }),
};

export const LatarHacker: React.FC<{ set: SetId; f: number; cam: Cam; lightState?: number; layar?: LayarState; focusRange?: number; blur?: number; children?: React.ReactNode }> = ({ set, f, cam, lightState = 0, layar, focusRange = 9, blur = 3.0, children }) => {
  const l = set === "kamar" ? lightKamar(lightState, f) : LT[set], o = SET_ORIGIN[set];
  return (
    <OutlineCtx.Provider value={false}>
      <Kit3DProvider urls={HG_KIT}>
        <Rig cam={cam} />
        <color attach="background" args={[l.bg]} />
        <fog attach="fog" args={[l.fog, l.fogN, l.fogF]} />
        <hemisphereLight args={[l.hemiSky, l.hemiGround, l.hemiI]} />
        <directionalLight position={[o[0] + l.sunPos[0], l.sunPos[1], o[2] + l.sunPos[2]]} target-position={[o[0], 0, o[2] - 2]} intensity={l.sunI} color={l.sun} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={60} />
        <directionalLight position={[o[0] + 6, 7, o[2] - 12]} intensity={l.rimI} color={l.rim} />
        <directionalLight position={[o[0], -6, o[2] + 8]} intensity={0.3} color={l.bounce} />
        <group position={o}>
          {set === "kamar" && <KamarHacker f={f} layar={layar} padam={lightState === 3} />}
          {set === "gang" && <Gang f={f} />}
          {set === "teras" && <Teras f={f} />}
          {set === "tengah" && <RuangTengah f={f} />}
          {children}
        </group>
        <CinePost look={{ exposure: l.exposure, env: 0.3, ao: 1.2, aoRadius: 1.1, bloom: l.bloom, ink: { strength: 0, contrast: 1.05, saturation: 1.12 }, dof: { focus: cam.look, range: focusRange, blur } }} />
      </Kit3DProvider>
    </OutlineCtx.Provider>
  );
};

/* ---------------- pratinjau 6 shot ---------------- */
type Shot = { set: SetId; name: string; cam: Cam; state?: number; range: number; blur: number; node?: React.ReactNode; layar?: LayarState };
const dimasDuduk: RetroParams = { ...DIMAS, expr: "marah" };
const SHOTS: Shot[] = [
  { set: "kamar", name: "Kamar hacker: hook (Dimas + sarung tinju)", cam: { pos: [0.1, 1.7, 3.7], look: [0, 1.85, -1], fov: 30, roll: 0 }, range: 7, blur: 2.4,
    node: <RetroCard p={dimasDuduk} position={[0, 0.15, -1.15]} height={2.2} card={CARD_PBR} /> },
  { set: "kamar", name: "Kamar hacker: crane lebar (ramai)", cam: { pos: [0, 4.4, 10.5], look: [0, 1.6, -2], fov: 46, roll: 0 }, range: 16, blur: 1.2,
    node: <RetroCard p={dimasDuduk} position={[0, 0.15, -1.15]} height={2.2} card={CARD_PBR} /> },
  { set: "kamar", name: "Kamar gelap (mati lampu)", cam: { pos: [0, 1.8, 3.4], look: [0, 1.7, -1], fov: 30, roll: 0 }, state: 3, range: 6, blur: 3.0,
    node: <RetroCard p={{ ...DIMAS_POLOS, expr: "kaget" }} position={[0, 0.15, -1.15]} height={2.2} card={{ ...CARD_PBR, tint: "#7a7a96", shade: "#242436", rim: "#ff5a5a" }} /> },
  { set: "gang", name: "Gang malam: antena wajan + tiang + rumah", cam: { pos: [4, 7.0, 17], look: [3, 1.8, -3], fov: 48, roll: 0 }, range: 22, blur: 1.0,
    node: <RetroCard p={TUKANG_BAKSO} position={[14.4, 0.05, 4.6]} height={2.3} card={CARD_PBR} /> },
  { set: "teras", name: "Teras Bu Tini: siang terang (kontras)", cam: { pos: [0.5, 2.7, 9.2], look: [0, 1.7, -3.5], fov: 44, roll: 0 }, range: 16, blur: 1.4,
    node: <><RetroCard p={BU_TINI} position={[1.8, 0.05, -2.6]} height={2.1} card={CARD_PBR} /><RetroCard p={{ ...DIMAS_POLOS, expr: "licik" }} position={[-0.4, 0.05, 2.4]} height={2.2} card={CARD_PBR} /></> },
  { set: "tengah", name: "Ruang tengah Bu Tini: router + ayam goreng", cam: { pos: [0.8, 2.2, 5.6], look: [0.2, 1.5, -3], fov: 46, roll: 0 }, range: 14, blur: 1.5,
    node: <><RetroCard p={{ ...BU_TINI, expr: "senang" }} position={[-1.0, 0.05, -1.2]} height={2.1} card={CARD_PBR} /><RetroCard p={{ ...DIMAS_POLOS, expr: "datar" }} position={[1.2, 0.05, 0.6]} height={2.2} card={CARD_PBR} /></> },
];
export const LATAR_HACKER_PICKS = SHOTS.length;

export const PratinjauLatarHacker: React.FC = () => {
  const i = Math.min(SHOTS.length - 1, useCurrentFrame());
  const s = SHOTS[i], o = SET_ORIGIN[s.set];
  const camW: Cam = { ...s.cam, pos: [s.cam.pos[0] + o[0], s.cam.pos[1] + o[1], s.cam.pos[2] + o[2]], look: [s.cam.look[0] + o[0], s.cam.look[1] + o[1], s.cam.look[2] + o[2]] };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.15, far: 600, position: camW.pos }}>
        <ToonRes />
        <LatarHacker set={s.set} f={20} cam={camW} lightState={s.state ?? 0} layar={s.layar} focusRange={s.range} blur={s.blur}>{s.node}</LatarHacker>
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 20, top: 20, padding: "6px 14px", background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: 30, fontWeight: 800, fontFamily: "Inter, sans-serif", borderRadius: 10 }}>{i + 1}/{SHOTS.length} · {s.name}</div>
    </AbsoluteFill>
  );
};
