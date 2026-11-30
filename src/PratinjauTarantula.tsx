/** Pratinjau latar + tokoh "3.000 Tarantula di Kaus Kaki": satu frame = satu shot (still-check). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust, LightShaft } from "./cinePost";
import { Watermark } from "./Watermark";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, bSitFront, bJump, bWalkSide } from "./three/blobKit";
import { OpenSuitcase, Sock, Swarm, Tarantula } from "./three/objectsTarantula";
import { ROSA, LUIS, OPERATOR, TURIS_A, TURIS_B, TURIS_C, PENUMPANG } from "./SheetTarantula";

const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Checkin", L2: "L2_Xray", L3: "L3_Inspeksi", L4: "L4_Penampang", L5: "L5_Gerbang" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
type V3 = [number, number, number];
type Tok = { p: BlobParams; at: V3; h?: number; flip?: boolean };
type View = {
  judul: string; lat: Lat; cam: V3; look: V3; fov: number; roll?: number; preset: keyof typeof LIGHT_PRESETS; interior?: boolean; gaya: CineLook;
  pts?: [number, number, number, number][]; tok: Tok[]; fx?: (ox: number) => React.ReactNode; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1;
  shafts?: { a: V3; b: V3; r0?: number; r1?: number; s?: number }[]; dust?: { c: V3; sz: V3 };
};
const DALAM: CineLook = { exposure: 1.0, env: 0.7, ao: 3.0, aoRadius: 1.0, bloom: 0.5 };
const TEGANG: CineLook = { exposure: 0.95, env: 0.5, ao: 3.2, aoRadius: 0.9, bloom: 0.6 };
const H = { rosa: 2.2, luis: 2.3, op: 2.2, a: 2.1, b: 2.3, c: 2.4, nen: 2.1 };
const at = (x: number, y: number, z: number, ox: number, node: React.ReactNode, rot: V3 = [0, 0, 0]) => <group position={bl(x, y, z, ox)} rotation={rot}>{node}</group>;

const VIEWS: View[] = [
  { judul: "1 · Hook: kaus kaki di koper bergerak sendiri", lat: "L2", cam: [-1.7, -1.1, 1.35], look: [-3.3, 1.5, 0.9], fov: 46, roll: -4, preset: "tegang", interior: true, gaya: TEGANG,
    tok: [{ p: { ...OPERATOR, expr: "takut", turn: 0.4 }, at: [-1.6, 3.2, 0], h: H.op }],
    fx: (ox) => (
      <>
        {at(-3.6, 1.5, 0.72, ox, <OpenSuitcase s={1.0} open={0.25} col="#2a4a8a" />, [0, 0.3, 0])}
        {at(-3.5, 1.4, 0.95, ox, <Sock s={1.2} wiggle={0.4} />, [0, 0.5, 0.3])}
        {at(-3.35, 1.3, 0.97, ox, <Tarantula s={1.0} walk={0.3} />, [0, 2.4, 0])}
      </>
    ) },
  { judul: "2 · Antre check-in: tiga penumpang & koper", lat: "L1", cam: [0.8, -4.2, 2.0], look: [-1.6, 1.8, 1.1], fov: 50, roll: 2, preset: "siang", interior: true, gaya: DALAM,
    tok: [{ p: { ...TURIS_A, expr: "senang", turn: 0.4 }, at: [-1.2, 1.1, 0], h: H.a }, { p: { ...TURIS_B, expr: "takut", sweat: true, turn: 0.3 }, at: [-2.3, 1.1, 0], h: H.b }, { p: { ...TURIS_C, expr: "datar", turn: 0.3 }, at: [-3.4, 1.1, 0], h: H.c },
      { p: { ...PENUMPANG, expr: "datar", mouthOpen: 0, turn: -0.3 }, at: [0.6, 1.1, 0], h: H.nen }] },
  { judul: "3 · Operator kaget lihat layar X-ray", lat: "L2", cam: [0.9, -2.6, 1.65], look: [2.0, 0.0, 1.3], fov: 44, roll: 3, preset: "tegang", interior: true, gaya: TEGANG,
    tok: [{ p: { ...OPERATOR, view: "side", expr: "kaget", mouthOpen: 1, sweat: true, armR: [70, -20] }, at: [1.45, -0.55, 0], h: H.op }] },
  { judul: "4 · Rosa & Pak Luis datang, penumpang gelisah", lat: "L2", cam: [0.6, -6.0, 1.7], look: [-1.5, -0.5, 1.1], fov: 54, roll: -2, preset: "tegang", interior: true, gaya: TEGANG,
    tok: [{ p: { ...ROSA, ...bWalkSide(0.3), expr: "licik" }, at: [-0.6, -0.4, 0], h: H.rosa, flip: true }, { p: { ...LUIS, ...bWalkSide(0.7), expr: "marah" }, at: [0.2, -1.4, 0], h: H.luis, flip: true },
      { p: { ...TURIS_A, expr: "senang", turn: 0.5, sweat: true }, at: [-3.0, -1.6, 0], h: H.a }, { p: { ...TURIS_B, expr: "takut", sweat: true, turn: 0.4 }, at: [-3.9, -2.3, 0], h: H.b }] },
  { judul: "5 · Ruang inspeksi: Rosa membuka koper", lat: "L3", cam: [1.6, -2.1, 1.75], look: [-0.2, 1.1, 1.0], fov: 50, roll: 2, preset: "tegang", interior: true, gaya: TEGANG,
    pts: [[0, 1.2, 2.8, 14]],
    tok: [{ p: { ...ROSA, expr: "licik", turn: 0.45, armL: [-40, -60], armR: [40, 60] }, at: [-0.8, 0.3, 0], h: H.rosa }, { p: { ...LUIS, expr: "datar", turn: -0.4 }, at: [1.0, 0.6, 0], h: H.luis },
      { p: { ...TURIS_A, expr: "meringis", sweat: true, turn: 0.3 }, at: [-1.9, 2.1, 0], h: H.a }],
    fx: (ox) => at(0, 1.2, 0.91, ox, <OpenSuitcase s={1.0} open={0.9} />, [0, 0.2, 0]) },
  { judul: "6 · Close-up: kaus kaki ditarik… ada kaki berbulu", lat: "L3", cam: [0.95, -0.25, 1.45], look: [0.0, 1.1, 1.0], fov: 44, roll: -3, preset: "tegang", interior: true, gaya: { ...TEGANG, dof: { focus: [0.05, 1.05, 1.1], range: 0.6, blur: 3 } },
    pts: [[0, 1.2, 2.8, 14]],
    tok: [{ p: { ...ROSA, expr: "meringis", turn: 0.6, armR: [120, 20] }, at: [-0.55, 0.85, 0], h: H.rosa }],
    fx: (ox) => (
      <>
        {at(0, 1.2, 0.91, ox, <OpenSuitcase s={1.0} open={0.9} />, [0, 0.2, 0])}
        {at(-0.15, 0.95, 1.25, ox, <Sock s={1.2} />, [0.6, 0.4, 0])}
        {at(-0.1, 0.9, 1.3, ox, <Tarantula s={1.2} walk={0.2} />, [0, 2.0, 0.3])}
      </>
    ) },
  { judul: "7 · Penampang koper: ribuan tarantula di kaus kaki", lat: "L4", cam: [0.8, -9.0, 2.7], look: [0.4, 1.5, 1.5], fov: 50, preset: "akrab", interior: true, gaya: DALAM,
    tok: [{ p: { ...ROSA, expr: "kaget", mouthOpen: 1, turn: -0.5 }, at: [3.0, -0.6, 0], h: H.rosa }],
    fx: (ox) => (
      <>
        {Array.from({ length: 22 }).map((_, i) => at(-2.0 + ((i * 1.37) % 4.0), 0.95, 0.6 + ((i * 0.53) % 2.2), ox, <Tarantula s={2.0} walk={i * 0.3} col={["#4a3222", "#2a2420", "#6a3a2a", "#3a3a5a"][i % 4]} />, [Math.PI / 2 - 0.3, (i * 0.9) % 6.2, 0]))}
      </>
    ) },
  { judul: "8 · Ledakan: tarantula keluar dari koper", lat: "L3", cam: [2.2, -2.9, 1.5], look: [0.0, 0.9, 1.0], fov: 52, roll: 5, preset: "tegang", interior: true, gaya: TEGANG,
    pts: [[0, 1.2, 2.8, 14]],
    tok: [{ p: { ...ROSA, ...bJump(), expr: "kaget", mouthOpen: 1 }, at: [-0.8, 0.0, 0], h: H.rosa }, { p: { ...LUIS, expr: "takut", sweat: true, turn: -0.5, armL: [-150, 0], armR: [150, 0] }, at: [1.2, -0.1, 0], h: H.luis }],
    fx: (ox) => (
      <>
        {at(0, 1.2, 0.91, ox, <OpenSuitcase s={1.0} open={1} />, [0, 0.2, 0])}
        {at(0, 1.2, 0.95, ox, <Swarm n={26} k={1} radius={1.1} t={0.4} s={1.3} />)}
        {at(0, 0.6, 0.0, ox, <Swarm n={18} k={1} radius={1.8} t={0.7} seed={4} s={1.3} />)}
      </>
    ) },
  { judul: "9 · Penangkapan di aula check-in", lat: "L1", cam: [1.6, -3.0, 0.7], look: [-1.3, 1.2, 1.35], fov: 50, roll: 4, preset: "siang", interior: true, gaya: DALAM,
    tok: [{ p: { ...TURIS_A, expr: "meringis", sweat: true, turn: 0.3, armL: [-120, 0], armR: [120, 0] }, at: [-1.2, 1.1, 0], h: H.a }, { p: { ...LUIS, view: "side", expr: "marah", armR: [80, -10] }, at: [-0.3, 1.4, 0], h: H.luis, flip: true },
      { p: { ...TURIS_B, expr: "takut", sweat: true }, at: [-2.4, 1.6, 0], h: H.b }, { p: { ...PENUMPANG, ...bSitFront(), expr: "kaget", mouthOpen: 1 }, at: [1.5, 0.7, 0], h: H.nen }] },
  { judul: "10 · Akhir: satu lolos… merayap ke kamera", lat: "L5", cam: [0.15, -1.1, 0.22], look: [0.0, 6.0, 1.3], fov: 52, roll: -3, preset: "siang", interior: true, gaya: { ...DALAM, dof: { focus: [0, 0.2, 0.05], range: 0.6, blur: 4 } },
    tok: [{ p: { ...ROSA, view: "back" }, at: [1.6, 4.0, 0], h: H.rosa }],
    fx: (ox) => at(0.0, 0.2, 0.0, ox, <Tarantula s={3.0} walk={0.5} />, [0, -Math.PI / 2, 0]) },
];
export const TOTAL_FRAMES_PRATINJAU_TA = VIEWS.length;

export const PratinjauTarantula: React.FC = () => {
  const f = useCurrentFrame();
  const v = VIEWS[f % VIEWS.length];
  const ox = OX[v.lat];
  const cam: Cam = { pos: bl(v.cam[0], v.cam[1], v.cam[2], ox), look: bl(v.look[0], v.look[1], v.look[2], ox), fov: v.fov, roll: v.roll ?? 0 };
  const card = cineCard(cam, LIGHT_PRESETS[v.preset]);
  const pts: PL[] = (v.pts ?? []).map(([x, y, z, i]) => ({ p: bl(x, y, z, ox), i }));
  return (
    <AbsoluteFill>
      <CineStage key={f} cam={cam} glb="models/tarantula.glb" visible={(n) => n.startsWith(NODE[v.lat]) || n.startsWith("Langit")} focus={bl(v.look[0], v.look[1], 0, ox)} preset={v.preset} pts={pts} interior={v.interior}
        look={{ ...v.gaya, dof: v.gaya.dof ? { ...v.gaya.dof, focus: bl(v.gaya.dof.focus[0], v.gaya.dof.focus[1], v.gaya.dof.focus[2], ox) } : undefined }}>
        {v.tok.map((t, i) => <BlobCard key={i} position={bl(t.at[0], t.at[1], t.at[2], ox)} height={t.h ?? 2.2} p={t.p} flip={t.flip} {...card} />)}
        {v.fx?.(ox)}
        {v.shafts?.map((q, i) => <LightShaft key={i} from={bl(q.a[0], q.a[1], q.a[2], ox)} to={bl(q.b[0], q.b[1], q.b[2], ox)} r0={q.r0} r1={q.r1} strength={q.s} />)}
        {v.dust && <Dust center={bl(v.dust.c[0], v.dust.c[1], v.dust.c[2], ox)} size={[v.dust.sz[0], v.dust.sz[2], v.dust.sz[1]]} frame={f} />}
        {v.fg && <Foreground cam={cam} kind={v.fg} side={v.fgSide ?? 1} color="#1a1a22" />}
      </CineStage>
      <CineGrade preset={v.preset} />
      <Watermark />
      <div style={{ position: "absolute", top: 40, left: 40, right: 40, fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 40, color: "#fff", textShadow: "0 3px 8px #000" }}>{v.judul}</div>
    </AbsoluteFill>
  );
};
