/** Pratinjau latar Blender "Tebusan Kepala Suku Merah": satu frame = satu shot (still-check, bukan video). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { BeanCard, BeanParams, poseKneel, poseCrawl, poseCrouch, poseJump, poseLie, poseSit, poseWalkSide } from "./three/objectsBean";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust, LightShaft } from "./cinePost";
import { Watermark } from "./Watermark";
import { InHand } from "./three/objectsTerowongan";
import { Axe, Candy, Feather, HotPotato, Letter, MoneyEnvelope, Newspaper, Slingshot, Stone, ToyKnife, ToySpear } from "./three/objectsRedChief";
import { SAM, BILL, BILL_LUSUH, RED_CHIEF, DORSET, WARGA } from "./SheetRedChief";

const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Kota", L2: "L2_Dorset", L3: "L3_Gua", L4: "L4_Bukit", L5: "L5_Penampang" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];

type Item = { kind: "paper" | "candy" | "slingshot" | "stone" | "potato" | "spear" | "knife" | "letter" | "quill" | "envelope" | "axe"; hand?: "L" | "R" | "both"; off?: Vec3; rot?: Vec3; s?: number; pull?: number; lines?: string[] };
type Tok = { p: BeanParams; at: [number, number, number]; h?: number; flip?: boolean; toCam?: number; item?: Item };
type View = {
  judul: string; lat: Lat; cam: [number, number, number]; look: [number, number, number]; fov: number; roll?: number; preset: keyof typeof LIGHT_PRESETS;
  pts?: [number, number, number, number][]; tok: Tok[]; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1; interior?: boolean; gaya?: CineLook; noLM?: boolean;
  shafts?: { a: [number, number, number]; b: [number, number, number]; r0?: number; r1?: number; col?: string; s?: number }[]; dust?: { c: [number, number, number]; sz: [number, number, number] };
};
const LUAR: CineLook = { exposure: 1.1, env: 0.6, ao: 2.5, aoRadius: 1.6, bloom: 0.45 };
const DALAM: CineLook = { exposure: 1.0, env: 0.65, ao: 3.2, aoRadius: 0.9, bloom: 0.55 };
const MALAM: CineLook = { exposure: 0.62, env: 0, ao: 2.5, aoRadius: 0.9, bloom: 1.0 };
const R2 = 60; // ruang tamu Dorset di ox L2 + 60

const VIEWS: View[] = [
  // ---- adegan 1-2: kota
  { judul: "1 · Jalan Summit: Sam baca koran", lat: "L1", cam: [-5.2, -5.0, 1.65], look: [-4.1, 4, 1.9], fov: 52, roll: -3, preset: "siang", gaya: LUAR, fg: "post", fgSide: 1,
    dust: { c: [-5, 0, 1.2], sz: [5, 3, 2] },
    tok: [{ p: { ...SAM, ...poseSit(), expr: "smug", armL: [-70, -60], armR: [70, -60] }, at: [-4.2, 5.3, 0.3], toCam: 0.25, item: { kind: "paper", hand: "both", off: [0, 0.02, 0.05], s: 1.2 } },
      { p: { ...BILL, ...poseSit(), expr: "worried", turn: -0.4 }, at: [-2.9, 5.3, 0.3], toCam: 0.25 }, { p: { ...WARGA, ...poseWalkSide(8), expr: "neutral" }, at: [-0.4, 3.6, 0.3] }] },
  { judul: "2 · Sudut rendah: kuda & toko", lat: "L1", cam: [-14.2, -5.2, 0.7], look: [-9.8, 4.0, 2.0], fov: 52, roll: 4, preset: "siang", gaya: LUAR,
    tok: [{ p: { ...WARGA, expr: "talk", mouthOpen: 0.5, turn: 0.5 }, at: [-12.4, 3.4, 0.3] }] },
  // ---- adegan 3: penculikan
  { judul: "3 · Depan pagar Dorset: Bill sodorkan permen", lat: "L2", cam: [-2.4, -6.4, 1.2], look: [-3.6, 0.5, 1.1], fov: 50, roll: -3, preset: "senja", gaya: LUAR,
    tok: [{ p: { ...BILL, ...poseCrouch(), expr: "happy", armR: [80, -10] }, at: [-3.0, -2.4, 0], item: { kind: "candy", rot: [0, 0, -0.4] } },
      { p: { ...RED_CHIEF, expr: "smug", turn: 0.5, armR: [40, -110], armL: [-30, -40] }, at: [-4.3, -1.3, 0], h: 1.25, item: { kind: "slingshot", hand: "R", s: 1.2 } },
      { p: { ...SAM, expr: "worried", turn: 0.4 }, at: [-2.3, -0.8, 0] }] },
  { judul: "3b · Rumah Dorset (lebar, sore)", lat: "L2", cam: [3.5, -9.5, 1.7], look: [-1.0, 8, 3.2], fov: 56, roll: -2, preset: "senja", gaya: LUAR,
    tok: [{ p: { ...RED_CHIEF, ...poseJump(), expr: "laugh", mouthOpen: 0.7, armR: [-150, 0] }, at: [-1.2, 1.2, 0.25], h: 1.25, item: { kind: "stone", hand: "R" } }, { p: { ...DORSET, expr: "neutral" }, at: [0.4, 7.4, 0.6] }] },
  // ---- adegan 4-5: gua
  { judul: "4 · Gua: Johnny menari, Bill panggang kentang", lat: "L3", cam: [0.2, -4.6, 1.5], look: [0.3, 1.4, 0.9], fov: 56, roll: 3, preset: "malam", interior: true, gaya: MALAM,
    pts: [[0, 0.4, 0.8, 24], [1.4, 3.0, 0.4, 5], [-2.4, 2.6, 2.4, 3], [2.4, 2.6, 2.4, 3]], dust: { c: [0, 0.8, 1.2], sz: [1.2, 1.2, 1.0] },
    tok: [{ p: { ...BILL_LUSUH, ...poseCrouch(), expr: "scared", sweat: true, armR: [70, -20] }, at: [1.25, 0.2, 0], item: { kind: "potato", rot: [0, 0, 0] } },
      { p: { ...RED_CHIEF, ...poseJump(), expr: "laugh", mouthOpen: 0.7, armR: [-150, 10] }, at: [-0.75, 1.2, 0.2], h: 1.25, item: { kind: "spear", hand: "R", s: 1.1 } },
      { p: { ...SAM, ...poseSit(true), expr: "worried" }, at: [0.5, 2.6, 0.05] }] },
  { judul: "5 · Penampang: Johnny mengendap bawa pisau", lat: "L5", cam: [0.2, -7.0, 1.4], look: [0.2, 2, 0.9], fov: 56, preset: "malam", gaya: { ...MALAM, exposure: 0.8 },
    pts: [[0.2, 2.0, 0.6, 30], [-3.4, 3.0, 0.3, 6], [0, -4, 4, 18]],
    tok: [{ p: { ...BILL, ...poseLie(), expr: "sleepy" }, at: [-1.9, 2.0, 0.1] }, { p: { ...RED_CHIEF, ...poseCrouch(true), expr: "smug", armR: [70, -40] }, at: [1.0, 1.9, 0.04], h: 1.25, item: { kind: "knife", rot: [0, 0, -1.2] } },
      { p: { ...SAM, ...poseLie(), expr: "shock", sweat: true }, at: [2.1, 2.0, 0.1], flip: true }] },
  // ---- adegan 6-7: bukit
  { judul: "6 · Bukit: Bill jadi kuda", lat: "L4", cam: [-0.7, -3.4, 0.8], look: [-0.3, 2.0, 0.75], fov: 50, roll: -4, preset: "siang", gaya: LUAR, fg: "post", fgSide: -1,
    shafts: [{ a: [-6, 6, 9], b: [-1, 1, 0], r0: 0.8, r1: 2.2, s: 0.12 }],
    tok: [{ p: { ...BILL_LUSUH, ...poseCrawl(6), expr: "sad", sweat: true }, at: [-0.4, 0.4, 0] }, { p: { ...RED_CHIEF, ...poseSit(true), expr: "laugh", mouthOpen: 0.7, armR: [-130, -20], ground: false }, at: [-0.5, 0.38, -0.05], h: 1.25, item: { kind: "slingshot", hand: "R", s: 1.2, pull: 0.8 } },
      { p: { ...SAM, expr: "think", turn: -0.4 }, at: [2.0, 2.2, 0] }] },
  { judul: "7 · Pohon berlubang: Sam selipkan surat", lat: "L4", cam: [0.6, -3.4, 1.35], look: [3.0, 2.6, 1.3], fov: 50, roll: 3, preset: "siang", gaya: { ...LUAR, dof: { focus: [3.0, 2.5, 1.3], range: 2, blur: 3 } },
    tok: [{ p: { ...SAM, expr: "smug", turn: 0.6, armR: [100, -40] }, at: [2.1, 1.7, 0], item: { kind: "letter", rot: [0, 0, -1.4] } }] },
  { judul: "7b · Mulut gua pagi: Sam tulis surat", lat: "L3", cam: [0.4, -4.4, 1.1], look: [0.4, -0.2, 0.8], fov: 50, roll: -3, preset: "siang", gaya: LUAR,
    pts: [[0, 0.4, 0.8, 8]],
    tok: [{ p: { ...SAM, ...poseCrouch(), expr: "think", armL: [-40, -60], armR: [60, -70] }, at: [1.0, -1.1, 0], item: { kind: "quill", rot: [0, 0, -0.5], s: 1.6 } },
      { p: { ...BILL_LUSUH, expr: "angry", turn: -0.5, armL: [-50, -60] }, at: [-0.2, -0.4, 0], item: { kind: "letter", hand: "L", lines: ["Tebusan:", "$2.000", "$1.500"] } }] },
  // ---- adegan 8-9: Dorset
  { judul: "8 · Ruang tamu: Dorset menulis balasan", lat: "L2", cam: [R2 + 1.6, -1.6, 1.45], look: [R2 + 2.4, 1.5, 1.0], fov: 50, roll: 2, preset: "akrab", interior: true, gaya: DALAM, fg: "edge", fgSide: -1,
    pts: [[R2 + 0.6, 2.4, 0.5, 14], [R2 + 2.9, 1.35, 1.1, 8], [R2, 0.6, 2.7, 8]],
    shafts: [{ a: [R2 - 3.5, 0, 2.2], b: [R2 - 1.2, 0.8, 0], r0: 0.5, r1: 0.9, s: 0.18 }], dust: { c: [R2 + 1, 0.4, 1.2], sz: [2, 2, 1.8] },
    tok: [{ p: { ...DORSET, ...poseSit(), expr: "smug", armR: [80, -50] }, at: [R2 + 2.4, 1.85, 0], item: { kind: "quill", rot: [0, 0, -0.4] } }] },
  { judul: "8b · Ruang tamu lebar (perapian)", lat: "L2", cam: [R2 + 2.0, -2.6, 1.5], look: [R2 - 0.6, 1.6, 1.0], fov: 54, roll: 2, preset: "akrab", interior: true, gaya: DALAM,
    pts: [[R2 + 0.6, 2.4, 0.5, 14], [R2 + 2.9, 1.35, 1.1, 8], [R2, 0.6, 2.7, 8]],
    tok: [{ p: { ...DORSET, ...poseSit(), expr: "smug", armR: [60, -60] }, at: [R2 - 1.0, 0.5, 0], toCam: 0.15, item: { kind: "letter", lines: ["Bawa anak saya", "pulang + bayar", "$250."] } }] },
  { judul: "9 · Teras malam: Sam serahkan amplop", lat: "L2", cam: [0.3, 3.0, 1.55], look: [0.35, 8.0, 1.45], fov: 54, roll: -2, preset: "malam", gaya: { ...MALAM, exposure: 0.5 }, noLM: true,
    pts: [[-1.6, 8.4, 2.2, 4], [1.8, 8.6, 1.6, 3]],
    tok: [{ p: { ...SAM, expr: "worried", turn: 0.5, armR: [80, -20] }, at: [0.25, 7.2, 0.6], item: { kind: "envelope" } },
      { p: { ...DORSET, expr: "smug", turn: -0.4, armL: [-80, 20] }, at: [-0.55, 7.9, 0.6] },
      { p: { ...RED_CHIEF, expr: "sad", turn: 0.3, armL: [-60, -20], armR: [60, -20] }, at: [0.85, 7.4, 0.6], h: 1.25 }, { p: { ...BILL_LUSUH, expr: "scared", sweat: true, turn: 0.4 }, at: [1.25, 8.2, 0.6] }] },
];
// peta cahaya pantul hasil bake (BAKE=1 build_redchief_glb.py); false = tanpa bake
const LM = true;
const LM_I: Record<Lat, number> = { L1: 1.6, L2: 1.8, L3: 1.4, L4: 1.6, L5: 1.6 };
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
        lightmaps={LM && !v.noLM ? [{ prefix: NODE[v.lat], url: `models/redchief_lm_${v.lat}.png`, intensity: LM_I[v.lat] }] : undefined} hemiScale={LM && !v.noLM ? 0.55 : 1}
        look={v.gaya ? { ...v.gaya, dof: v.gaya.dof ? { ...v.gaya.dof, focus: bl(v.gaya.dof.focus[0], v.gaya.dof.focus[1], v.gaya.dof.focus[2], ox) } : undefined } : undefined}>
        {v.tok.map((t, i) => {
          const dx = v.cam[0] - t.at[0];
          const dy = v.cam[1] - t.at[1];
          const L = Math.hypot(dx, dy) || 1;
          const k = (t.toCam ?? 0) / L;
          const pos = bl(t.at[0] + dx * k, t.at[1] + dy * k, t.at[2], ox);
          const it = t.item;
          const obj = it && ({
            paper: <Newspaper />, candy: <Candy />, slingshot: <Slingshot pull={it.pull ?? 0} />, stone: <Stone />, potato: <HotPotato frame={f * 7} />, spear: <ToySpear />,
            knife: <ToyKnife />, letter: <Letter lines={it.lines} />, quill: <Feather quill color="#f4f0e6" />, envelope: <MoneyEnvelope />, axe: <Axe />,
          } as Record<string, React.ReactNode>)[it.kind];
          return (
            <React.Fragment key={i}>
              <BeanCard position={pos} height={t.h ?? 1.9} params={t.p} flip={t.flip} {...card} />
              {it && (
                <InHand p={t.p} position={pos} height={t.h ?? 1.9} cam={cam.pos} flip={t.flip} hand={it.hand ?? "R"} off={it.off} rot={it.rot}>
                  <group scale={(it.s ?? 1) * ((t.h ?? 1.9) / 1.9) * 1.6}>{obj}</group>
                </InHand>
              )}
            </React.Fragment>
          );
        })}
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
