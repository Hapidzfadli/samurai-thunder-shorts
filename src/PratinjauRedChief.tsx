/** Pratinjau latar Blender "Tebusan Kepala Suku Merah": satu frame = satu shot (still-check, bukan video). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { BeanCard, BeanParams, poseCrawl, poseCrouch, poseJump, poseLie, poseSit, poseWalkSide } from "./three/objectsBean";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust, LightShaft } from "./cinePost";
import { Watermark } from "./Watermark";
import { SAM, BILL, BILL_LUSUH, RED_CHIEF, DORSET, WARGA } from "./SheetRedChief";

const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Kota", L2: "L2_Dorset", L3: "L3_Gua", L4: "L4_Bukit", L5: "L5_Penampang" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];

type Tok = { p: BeanParams; at: [number, number, number]; h?: number; flip?: boolean };
type View = {
  judul: string; lat: Lat; cam: [number, number, number]; look: [number, number, number]; fov: number; roll?: number; preset: keyof typeof LIGHT_PRESETS;
  pts?: [number, number, number, number][]; tok: Tok[]; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1; interior?: boolean; gaya?: CineLook;
  shafts?: { a: [number, number, number]; b: [number, number, number]; r0?: number; r1?: number; col?: string; s?: number }[]; dust?: { c: [number, number, number]; sz: [number, number, number] };
};
const LUAR: CineLook = { exposure: 1.1, env: 0.6, ao: 2.5, aoRadius: 1.6, bloom: 0.45 };
const DALAM: CineLook = { exposure: 1.0, env: 0.65, ao: 3.2, aoRadius: 0.9, bloom: 0.55 };
const MALAM: CineLook = { exposure: 0.62, env: 0, ao: 2.5, aoRadius: 0.9, bloom: 1.0 };
const R2 = 60; // ruang tamu Dorset di ox L2 + 60

const VIEWS: View[] = [
  { judul: "L1 · Jalan utama Summit (siang)", lat: "L1", cam: [-5.6, -6.0, 1.7], look: [-4.2, 4, 2.1], fov: 52, roll: -3, preset: "siang", gaya: LUAR, fg: "post", fgSide: 1,
    dust: { c: [-5, 0, 1.2], sz: [6, 4, 2] },
    tok: [{ p: { ...SAM, expr: "smug", turn: 0.4, armR: [60, -70], prop: "paper" }, at: [-5.0, 2.6, 0] }, { p: { ...BILL, expr: "worried", turn: -0.3 }, at: [-3.6, 3.4, 0] }, { p: { ...WARGA, ...poseWalkSide(8), expr: "neutral" }, at: [-0.5, 4.2, 0.3] }] },
  { judul: "L1 · Sudut rendah: kuda & toko", lat: "L1", cam: [-14.5, -3.6, 0.7], look: [-9.5, 4.5, 2.2], fov: 48, roll: 4, preset: "siang", gaya: LUAR,
    tok: [{ p: { ...WARGA, expr: "talk", mouthOpen: 0.5, turn: 0.5 }, at: [-11.6, 3.9, 0.3] }] },
  { judul: "L2 · Rumah Dorset + halaman (sore)", lat: "L2", cam: [3.5, -9.5, 1.7], look: [-1.0, 8, 3.2], fov: 56, roll: -2, preset: "senja", gaya: LUAR,
    tok: [{ p: { ...RED_CHIEF, ...poseJump(), expr: "laugh", mouthOpen: 0.7 }, at: [-1.2, 1.2, 0.25], h: 1.25 }, { p: { ...DORSET, expr: "neutral" }, at: [0.4, 7.4, 0.6] }] },
  { judul: "L2 · Ruang tamu Dorset (lampu minyak)", lat: "L2", cam: [R2 + 2.0, -2.6, 1.5], look: [R2 - 0.9, 1.6, 1.0], fov: 52, roll: 2, preset: "akrab", interior: true, gaya: DALAM, fg: "edge",
    pts: [[R2 + 0.6, 2.4, 0.5, 14], [R2 + 2.9, 1.35, 1.1, 8], [R2, 0.6, 2.7, 8]],
    shafts: [{ a: [R2 - 3.5, 0, 2.2], b: [R2 - 1.2, 0.8, 0], r0: 0.5, r1: 0.9, s: 0.18 }], dust: { c: [R2 - 2, 0.4, 1.2], sz: [2, 2, 1.8] },
    tok: [{ p: { ...DORSET, ...poseSit(), expr: "smug", prop: "paper", armR: [60, -60] }, at: [R2 - 1.0, 0.5, 0] }] },
  { judul: "L3 · Gua malam: api unggun", lat: "L3", cam: [0.4, -4.2, 1.6], look: [0.2, 1.6, 0.8], fov: 54, roll: 3, preset: "malam", interior: true, gaya: MALAM,
    pts: [[0, 0.4, 0.8, 24], [1.4, 3.0, 0.4, 5], [-2.4, 2.6, 2.4, 3], [2.4, 2.6, 2.4, 3]], dust: { c: [0, 0.8, 1.2], sz: [1.2, 1.2, 1.0] },
    tok: [{ p: { ...BILL_LUSUH, ...poseCrouch(), expr: "scared", sweat: true }, at: [1.3, -0.5, 0] }, { p: { ...RED_CHIEF, ...poseJump(), expr: "laugh", mouthOpen: 0.7 }, at: [-1.1, 1.0, 0.2], h: 1.25 },
      { p: { ...SAM, ...poseSit(), expr: "worried" }, at: [1.9, 1.9, 0] }] },
  { judul: "L4 · Bukit: Bill jadi kuda", lat: "L4", cam: [-1.8, -6.0, 1.3], look: [0.3, 2.5, 1.3], fov: 50, roll: -4, preset: "siang", gaya: LUAR, fg: "post", fgSide: -1,
    shafts: [{ a: [-6, 6, 9], b: [-1, 1, 0], r0: 0.8, r1: 2.2, s: 0.12 }],
    tok: [{ p: { ...BILL_LUSUH, ...poseCrawl(6), expr: "sad", sweat: true }, at: [-0.6, 0.4, 0] }, { p: { ...RED_CHIEF, ...poseSit(true), expr: "laugh", mouthOpen: 0.7, armR: [-120, -20] }, at: [-0.62, 0.42, 0.05], h: 1.25 },
      { p: { ...SAM, expr: "think", turn: -0.4 }, at: [2.4, 1.9, 0] }] },
  { judul: "L4 · Pohon berlubang (tempat surat)", lat: "L4", cam: [1.2, -2.6, 1.3], look: [3.2, 2.6, 1.5], fov: 46, roll: 3, preset: "siang", gaya: { ...LUAR, dof: { focus: [3.2, 2.5, 1.4], range: 2, blur: 3 } },
    tok: [{ p: { ...SAM, expr: "smug", turn: 0.6, armR: [100, -40], prop: "paper" }, at: [2.4, 1.6, 0] }] },
  { judul: "L5 · Penampang gua (subuh)", lat: "L5", cam: [0, -14, 3.3], look: [0, 2, 2.9], fov: 42, preset: "malam", gaya: { ...MALAM, exposure: 0.8 },
    pts: [[0.2, 2.0, 0.6, 30], [-3.4, 3.0, 0.3, 6], [0, -4, 4, 18]],
    tok: [{ p: { ...BILL, ...poseLie(), expr: "sleepy" }, at: [-2.2, 2.0, 0.1] }, { p: { ...RED_CHIEF, ...poseCrouch(true), expr: "smug" }, at: [-0.8, 1.8, 0.04], h: 1.25 },
      { p: { ...SAM, ...poseLie(), expr: "shock", sweat: true }, at: [2.4, 2.0, 0.1], flip: true }] },
];
export const TOTAL_FRAMES_PRATINJAU_RC = VIEWS.length;

export const PratinjauRedChief: React.FC = () => {
  const f = useCurrentFrame();
  const v = VIEWS[f % VIEWS.length];
  const ox = OX[v.lat];
  const cam: Cam = { pos: bl(v.cam[0], v.cam[1], v.cam[2], ox), look: bl(v.look[0], v.look[1], v.look[2], ox), fov: v.fov, roll: v.roll ?? 0 };
  const P = LIGHT_PRESETS[v.preset];
  const card = cineCard(cam, P);
  const pts: PL[] = (v.pts ?? []).map(([x, y, z, i]) => ({ p: bl(x, y, z, ox), i }));
  return (
    <AbsoluteFill>
      <CineStage cam={cam} glb="models/redchief.glb" visible={(n) => n.startsWith(NODE[v.lat]) || n.startsWith("Langit")} focus={bl(v.look[0], v.look[1], 0, ox)} preset={v.preset} pts={pts} interior={v.interior}
        look={v.gaya ? { ...v.gaya, dof: v.gaya.dof ? { ...v.gaya.dof, focus: bl(v.gaya.dof.focus[0], v.gaya.dof.focus[1], v.gaya.dof.focus[2], ox) } : undefined } : undefined}>
        {v.tok.map((t, i) => (
          <BeanCard key={i} position={bl(t.at[0], t.at[1], t.at[2], ox)} height={t.h ?? 1.9} params={t.p} flip={t.flip} {...card} />
        ))}
        {v.shafts?.map((q, i) => <LightShaft key={i} from={bl(q.a[0], q.a[1], q.a[2], ox)} to={bl(q.b[0], q.b[1], q.b[2], ox)} r0={q.r0} r1={q.r1} color={q.col} strength={q.s} />)}
        {v.dust && <Dust center={bl(v.dust.c[0], v.dust.c[1], v.dust.c[2], ox)} size={[v.dust.sz[0], v.dust.sz[2], v.dust.sz[1]]} frame={f} />}
        {v.fg && <Foreground cam={cam} kind={v.fg} side={v.fgSide ?? 1} color="#1a1a22" />}
      </CineStage>
      <CineGrade preset={v.preset} />
      <Watermark />
      <div style={{ position: "absolute", top: 40, left: 40, right: 40, fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 40, color: "#fff", textShadow: "0 3px 8px #000" }}>
        {(f % VIEWS.length) + 1}. {v.judul}
      </div>
    </AbsoluteFill>
  );
};
