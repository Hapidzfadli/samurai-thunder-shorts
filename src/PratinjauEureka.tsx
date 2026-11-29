/** Pratinjau latar Blender "EUREKA!": satu frame = satu shot (still-check, bukan video). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust, LightShaft } from "./cinePost";
import { Watermark } from "./Watermark";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, BlobInHand, bBowSide, bCrouchSide, bJump, bRunSide, bSitFront, bSitSide, bWalkFront, bWalkSide } from "./three/blobKit";
import { Crown, CutWater, VesselInk, GoldBar, GoldSack, Hammer, Jug, Stick, Towel } from "./three/objectsEureka";
import { ARCHIMEDES, ARCHIMEDES_HANDUK, HIERON, PANDAI_EMAS, DAFNE, PENJAGA, NENEK_WARGA } from "./SheetArchimedes";

const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600, L6: 2000 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Istana", L2: "L2_Bengkel", L3: "L3_Ruang", L4: "L4_Pemandian", L5: "L5_Agora", L6: "L6_Bejana" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];

type Item = { kind: "sack" | "gold" | "silver" | "crown" | "hammer" | "jug" | "towel" | "stick"; hand?: "L" | "R" | "both"; off?: Vec3; rot?: Vec3; s?: number; tilt?: number };
type Tok = { p: BlobParams; at: [number, number, number]; h?: number; flip?: boolean; item?: Item };
type View = {
  judul: string; lat: Lat; cam: [number, number, number]; look: [number, number, number]; fov: number; roll?: number; preset: keyof typeof LIGHT_PRESETS;
  pts?: [number, number, number, number][]; tok: Tok[]; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1; interior?: boolean; gaya?: CineLook;
  shafts?: { a: [number, number, number]; b: [number, number, number]; r0?: number; r1?: number; col?: string; s?: number }[]; dust?: { c: [number, number, number]; sz: [number, number, number] };
  water?: { x: number; level: number }[];
  kartu?: { tint: string; shade: string; rim: string }; // warna kartu tokoh (redupkan di adegan malam)
};
const LUAR: CineLook = { exposure: 1.1, env: 0.6, ao: 2.5, aoRadius: 1.6, bloom: 0.45 };
const DALAM: CineLook = { exposure: 1.0, env: 0.65, ao: 3.2, aoRadius: 0.9, bloom: 0.55 };
const MALAM: CineLook = { exposure: 0.38, env: 0, ao: 2.5, aoRadius: 0.9, bloom: 1.0 };
const H_ARC = 2.1, H_RAJA = 2.3, H_KAL = 2.3, H_DAF = 2.2, H_JAGA = 2.4, H_NEN = 2.1;
const SHAFT_ISTANA = [{ a: [-9.5, -1.5, 5.6] as [number, number, number], b: [-1.5, 0.5, 0] as [number, number, number], r0: 0.6, r1: 1.6, s: 0.16 }];

const VIEWS: View[] = [
  // ---- 1 hook: lari di jalan
  { judul: "1 · Hook: Archimedes lari mendekat", lat: "L5", cam: [0.6, -3.6, 1.15], look: [0.0, 6, 1.5], fov: 50, roll: -4, preset: "siang", gaya: LUAR,
    tok: [{ p: { ...ARCHIMEDES_HANDUK, ...bWalkFront(0.25, 1.8), expr: "kaget", mouthOpen: 1, armL: [-150, 0], armR: [150, 0] }, at: [0.2, 1.6, 0], h: H_ARC },
      { p: { ...NENEK_WARGA, turn: 0.6, armL: [-60, -40], armR: [60, 40] }, at: [-1.3, 4.0, 0], h: H_NEN },
      { p: { ...DAFNE, ...bWalkFront(0.75, 1.6), expr: "kaget", mouthOpen: 0.8, armR: [40, -60] }, at: [0.9, 9.5, 0], h: H_DAF, item: { kind: "towel", hand: "R" } }] },
  { judul: "1b · Lari melintas pasar (profil)", lat: "L5", cam: [-2.0, 0.2, 1.1], look: [2.5, 7.0, 1.4], fov: 50, roll: 3, preset: "siang", gaya: LUAR, fg: "post", fgSide: -1,
    tok: [{ p: { ...ARCHIMEDES_HANDUK, ...bRunSide(0.3), expr: "senang", mouthOpen: 1, armR: [150, 0] }, at: [0.6, 5.0, 0], h: H_ARC },
      { p: { ...NENEK_WARGA, turn: -0.5 }, at: [3.0, 8.0, 0], h: H_NEN }] },
  // ---- 2 pesanan mahkota
  { judul: "2 · Aula: Raja serahkan karung emas", lat: "L1", cam: [2.0, -2.6, 1.6], look: [0.85, 5.0, 1.5], fov: 52, roll: -2, preset: "siang", interior: true, gaya: DALAM, shafts: SHAFT_ISTANA,
    pts: [[-2.9, 4.6, 1.6, 12], [2.9, 4.6, 1.6, 12]], dust: { c: [-1.5, 1.5, 2.2], sz: [3, 3, 2] },
    tok: [{ p: { ...HIERON, ...bSitFront(), expr: "datar", armR: [95, -20] }, at: [0, 5.55, 1.1], h: H_RAJA, item: { kind: "sack", hand: "R", s: 1.9 } },
      { p: { ...PANDAI_EMAS, ...bBowSide(), expr: "licik", armR: [110, -30] }, at: [2.0, 3.0, 0.3], h: H_KAL, flip: true },
      { p: { ...PENJAGA }, at: [-3.6, 2.6, 0], h: H_JAGA }] },
  // ---- 3 curang (bengkel)
  { judul: "3 · Bengkel: Kallias tukar emas", lat: "L2", cam: [0.4, -2.4, 1.45], look: [1.6, 2.8, 1.0], fov: 50, roll: 3, preset: "akrab", interior: true, gaya: DALAM,
    pts: [[-3.2, 3.2, 0.7, 30], [-3.2, 3.3, 2.0, 8], [2.0, 2.6, 1.2, 4]], dust: { c: [-1.5, 2.5, 1.5], sz: [3, 2, 2] },
    tok: [{ p: { ...PANDAI_EMAS, view: "side", expr: "licik", armR: [70, -40], armL: [40, -60] }, at: [0.7, 2.6, 0], h: H_KAL, item: { kind: "gold", hand: "R" } }] },
  { judul: "3b · Bengkel: palu mahkota (jongkok)", lat: "L2", cam: [-1.2, -1.3, 0.95], look: [-1.1, 2.2, 0.7], fov: 50, roll: -4, preset: "akrab", interior: true, gaya: DALAM, fg: "edge", fgSide: 1,
    pts: [[-3.2, 3.2, 0.7, 30], [-3.2, 3.3, 2.0, 8]],
    tok: [{ p: { ...PANDAI_EMAS, ...bCrouchSide(), expr: "licik", armR: [170, 40], sweat: true }, at: [-1.55, 1.4, 0], h: H_KAL, item: { kind: "hammer", hand: "R", rot: [0, 0, 0.6] } }] },
  // ---- 4 curiga
  { judul: "4 · Raja curiga, Archimedes datang", lat: "L1", cam: [1.3, -3.6, 1.5], look: [2.4, 1.2, 1.2], fov: 50, roll: 2, preset: "siang", interior: true, gaya: DALAM, shafts: SHAFT_ISTANA, fg: "post", fgSide: -1,
    tok: [{ p: { ...HIERON, expr: "licik", turn: 0.4, armR: [70, -60] }, at: [1.75, 0.35, 0], h: H_RAJA, item: { kind: "crown", hand: "R" } },
      { p: { ...ARCHIMEDES, ...bWalkSide(0.2), expr: "datar" }, at: [2.5, -0.6, 0], h: H_ARC, flip: true },
      { p: { ...PANDAI_EMAS, expr: "takut", sweat: true, turn: 0.5 }, at: [1.25, 1.9, 0], h: H_KAL }] },
  // ---- 5 buntu (malam)
  { judul: "5 · Malam: Archimedes buntu", lat: "L3", cam: [2.4, -2.0, 1.3], look: [0.4, 1.6, 0.9], fov: 52, roll: -3, preset: "malam", interior: true, gaya: MALAM,
    pts: [[-0.8, 1.3, 1.1, 1.2], [0.9, 2.1, 1.1, 1.2], [3.4, 4.0, 3.2, 0.5], [-4.9, 3.0, 1.8, 0.5]], dust: { c: [0.5, 1.5, 1.3], sz: [2, 2, 1.2] },
    tok: [{ p: { ...ARCHIMEDES, ...bSitSide(), expr: "sedih", armL: [30, 50], armR: [150, 50], headTilt: 8 }, at: [1.45, 0.6, 0.13], h: H_ARC, flip: true }] },
  { judul: "5b · Menggambar di baki pasir", lat: "L3", cam: [-1.45, -1.7, 1.55], look: [-1.15, 1.6, 0.95], fov: 50, roll: 3, preset: "malam", interior: true, gaya: MALAM,
    pts: [[-0.8, 1.3, 1.1, 1.2], [0.9, 2.1, 1.1, 1.2], [-4.9, 3.0, 1.8, 0.5]],
    tok: [{ p: { ...ARCHIMEDES, view: "side", pitch: 10, expr: "takut", sweat: true, armR: [120, -10] }, at: [-1.55, 1.6, 0], h: H_ARC, item: { kind: "stick", hand: "R" } }] },
  // ---- 6 pemandian
  { judul: "6 · Pemandian: Dafne isi bak", lat: "L4", cam: [0.2, -3.0, 1.5], look: [0.2, 1.6, 0.8], fov: 50, roll: -2, preset: "siang", interior: true, gaya: DALAM,
    shafts: [{ a: [0, 0.8, 9], b: [0.3, 1.2, 0], r0: 0.9, r1: 1.3, s: 0.2 }], dust: { c: [0.2, 1.2, 1.5], sz: [2, 2, 2] },
    tok: [{ p: { ...ARCHIMEDES_HANDUK, ...bSitFront(), expr: "datar", armL: [-40, -20], armR: [40, 20] }, at: [0.3, 1.25, 0.12], h: H_ARC },
      { p: { ...DAFNE, view: "side", expr: "senang", armR: [80, -20] }, at: [-0.62, 0.95, 0], h: H_DAF, item: { kind: "jug", hand: "R", tilt: 0.6 } }] },
  { judul: "6b · Close-up: air tumpah → mata membesar", lat: "L4", cam: [0.3, -0.6, 1.45], look: [0.3, 1.25, 1.3], fov: 40, preset: "siang", interior: true, gaya: { ...DALAM, dof: { focus: [0.3, 1.25, 1.4], range: 1.2, blur: 3 } },
    shafts: [{ a: [0, 0.8, 9], b: [0.3, 1.2, 0], r0: 0.9, r1: 1.3, s: 0.2 }],
    tok: [{ p: { ...ARCHIMEDES_HANDUK, ...bSitFront(), expr: "kaget", armL: [-40, -20], armR: [40, 20] }, at: [0.3, 1.25, 0.12], h: H_ARC }] },
  // ---- 7 EUREKA
  { judul: "7 · EUREKA! Lompat dari bak", lat: "L4", cam: [-0.6, -3.2, 1.0], look: [0.3, 1.5, 1.4], fov: 52, roll: 5, preset: "siang", interior: true, gaya: DALAM,
    shafts: [{ a: [0, 0.8, 9], b: [0.3, 1.2, 0], r0: 0.9, r1: 1.3, s: 0.2 }],
    tok: [{ p: { ...ARCHIMEDES_HANDUK, ...bJump(), expr: "senang", mouthOpen: 1 }, at: [0.3, 1.25, 0.3], h: H_ARC },
      { p: { ...DAFNE, expr: "kaget", mouthOpen: 0.8, turn: 0.5, armL: [-40, -80] }, at: [-0.55, 0.4, 0], h: H_DAF, item: { kind: "jug", hand: "R" } }] },
  // ---- 8 uji bejana
  { judul: "8 · Uji: emas vs mahkota (penampang)", lat: "L6", cam: [0.0, -3.9, 3.2], look: [0.0, 0.9, 0.75], fov: 48, preset: "akrab", interior: true, gaya: DALAM,
    pts: [[-3.0, 2.4, 1.6, 10], [3.0, 2.4, 1.6, 10]], water: [{ x: -0.85, level: 0.92 }, { x: 0.85, level: 0.75 }],
    tok: [{ p: { ...ARCHIMEDES, expr: "senang", turn: 0.5, armR: [50, -70] }, at: [0.25, 1.75, 0], h: H_ARC, item: { kind: "crown", hand: "R" } },
      { p: { ...HIERON, expr: "kaget", turn: 0.5 }, at: [-0.75, 2.3, 0], h: H_RAJA }] },
  // ---- 9 ketahuan
  { judul: "9 · Ketahuan! Penjaga tangkap Kallias", lat: "L1", cam: [1.1, -1.5, 1.35], look: [1.5, 1.6, 1.2], fov: 46, roll: -4, preset: "siang", interior: true, gaya: DALAM, shafts: SHAFT_ISTANA,
    tok: [{ p: { ...PANDAI_EMAS, expr: "meringis", sweat: true, armL: [-120, 0], armR: [120, 0] }, at: [1.2, 1.2, 0], h: H_KAL },
      { p: { ...PENJAGA, view: "side", expr: "marah", armR: [80, -10] }, at: [2.0, 1.9, 0], h: H_JAGA, flip: true },
      { p: { ...HIERON, expr: "marah", turn: 0.5, armR: [-140, 0] }, at: [-0.4, 2.4, 0], h: H_RAJA }] },
];
export const TOTAL_FRAMES_PRATINJAU_EU = VIEWS.length;
// peta cahaya pantul hasil bake (BAKE=1 build_eureka_glb.py)
const LM = true;
const LM_I: Record<Lat, number> = { L1: 1.6, L2: 1.8, L3: 0.5, L4: 1.6, L5: 1.6, L6: 1.6 };

export const PratinjauEureka: React.FC = () => {
  const f = useCurrentFrame();
  const v = VIEWS[f % VIEWS.length];
  const ox = OX[v.lat];
  const cam: Cam = { pos: bl(v.cam[0], v.cam[1], v.cam[2], ox), look: bl(v.look[0], v.look[1], v.look[2], ox), fov: v.fov, roll: v.roll ?? 0 };
  const P = LIGHT_PRESETS[v.preset];
  const card = { ...cineCard(cam, P), ...(v.kartu ?? (v.preset === "malam" ? { tint: "#9a96b4", shade: "#565470", rim: "#ffc070" } : {})) };
  const pts: PL[] = (v.pts ?? []).map(([x, y, z, i]) => ({ p: bl(x, y, z, ox), i }));
  return (
    <AbsoluteFill>
      <CineStage key={f} cam={cam} glb="models/eureka.glb" visible={(n) => n.startsWith(NODE[v.lat]) || n.startsWith("Langit")} focus={bl(v.look[0], v.look[1], 0, ox)} preset={v.preset} pts={pts} interior={v.interior}
        lightmaps={LM ? [{ prefix: NODE[v.lat], url: `models/eureka_lm_${v.lat}.png`, intensity: LM_I[v.lat] }] : undefined} hemiScale={LM ? 0.55 : 1}
        look={v.gaya ? { ...v.gaya, dof: v.gaya.dof ? { ...v.gaya.dof, focus: bl(v.gaya.dof.focus[0], v.gaya.dof.focus[1], v.gaya.dof.focus[2], ox) } : undefined } : undefined}>
        {v.tok.map((t, i) => {
          const pos = bl(t.at[0], t.at[1], t.at[2], ox);
          const h = t.h ?? 2.1;
          const it = t.item;
          const obj = it && ({
            sack: <GoldSack />, gold: <GoldBar />, silver: <GoldBar silver />, crown: <Crown />, hammer: <Hammer />, jug: <Jug tilt={it.tilt ?? 0} pour={(it.tilt ?? 0) > 0.3} />,
            towel: <Towel />, stick: <Stick />,
          } as Record<string, React.ReactNode>)[it.kind];
          return (
            <React.Fragment key={i}>
              <BlobCard position={pos} height={h} p={t.p} flip={t.flip} {...card} />
              {it && (
                <BlobInHand p={t.p} position={pos} height={h} cam={cam.pos} flip={t.flip} hand={it.hand ?? "R"} off={it.off} rot={it.rot}>
                  <group scale={(it.s ?? 1) * (h / 2.1) * 1.5}>{obj}</group>
                </BlobInHand>
              )}
            </React.Fragment>
          );
        })}
        {v.water?.map((w, i) => (
          <React.Fragment key={i}>
            <group position={bl(w.x, 0.6, 0.67, ox)}>
              <CutWater r={0.37} h={0.72} level={w.level} />
            </group>
            <group position={bl(w.x, 0.6, 0.63, ox)}>
              <VesselInk r={0.42} h={0.8} />
            </group>
          </React.Fragment>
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
