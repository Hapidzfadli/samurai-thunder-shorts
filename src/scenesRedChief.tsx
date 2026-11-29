/** Adegan "Tebusan Kepala Suku Merah" (adaptasi O. Henry 1910). Latar: public/models/redchief.glb (+ lightmap bake).
 *  Koordinat = Blender relatif terhadap OX latar (x kanan, y ke dalam, z naik); bl() mengubah ke Three.js.
 *  Pola mesin adegan disalin dari scenesTerowongan.tsx (Part/Stage/Multi). */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import timing from "./redchief_timing.json";
import { Vec3 } from "./three/objects";
import { BeanCard, BeanParams, beanHandWorld, beanWalk, poseCrawl, poseCrouch, poseJump, poseKneel, poseLie, poseSit, poseWalkSide } from "./three/objectsBean";
import { Cam, CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, Shot, cineCard, kick, shotCam } from "./cinemaKit";
import { CineLook, Dust, LightShaft } from "./cinePost";
import { InHand } from "./three/objectsTerowongan";
import { Candy, Feather, HotPotato, Letter, MoneyEnvelope, Newspaper, Slingshot, Stone, ToyKnife, ToySpear } from "./three/objectsRedChief";
import { HandSvg, Stamp, Chip, Emote } from "./scenesKelelawar";
import { SAM, BILL, BILL_LUSUH, RED_CHIEF, DORSET, WARGA } from "./SheetRedChief";

export type RcScene = "hook" | "rencana" | "culik" | "gua" | "subuh" | "kuda" | "surat" | "balasan" | "akhir";
export const RC_ORDER = timing.order as RcScene[];
export const TOTAL_FRAMES_REDCHIEF = timing.totalFrames;
const DUR = (k: RcScene): number => (timing.scenes as Record<string, { durationInFrames: number }>)[k].durationInFrames;
type Word = { w: string; from: number; to: number };
type Line = { voice: string; style: string; text: string; from: number; to: number; words: Word[] };
const LINES = timing.lines as unknown as Record<RcScene, Line[]>;
const EV = timing.events as Record<string, number>;

const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (x: number) => { const t = cl(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ease = (f: number, a: number, b: number) => sm((f - a) / Math.max(1, b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: number[], b: number[], k: number): [number, number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Kota", L2: "L2_Dorset", L3: "L3_Gua", L4: "L4_Bukit", L5: "L5_Penampang" };
const LM_I: Record<Lat, number> = { L1: 1.6, L2: 1.8, L3: 1.4, L4: 1.6, L5: 1.6 };
const R2 = 60; // ruang tamu Dorset (di dalam L2, ox + 60)

const LUAR: CineLook = { exposure: 1.1, env: 0.6, ao: 2.5, aoRadius: 1.6, bloom: 0.45 };
const DALAM: CineLook = { exposure: 1.0, env: 0.65, ao: 3.2, aoRadius: 0.9, bloom: 0.55 };
const MALAM: CineLook = { exposure: 0.62, env: 0, ao: 2.5, aoRadius: 0.9, bloom: 1.0 };

/* ------------------------------------------------------------ suara -> mulut, per tokoh
 * Dodi mengisi Sam, Bill, Dorset; Ara mengisi Johnny. Baris "narasi" = Sam bercerita (tanpa mulut). */
type Who = "sam" | "bill" | "dorset" | "johnny" | "narr";
const SPEAKER: Record<RcScene, Who[]> = {
  hook: ["narr"], rencana: ["narr", "bill", "sam"], culik: ["bill", "johnny", "narr"], gua: ["johnny", "johnny", "bill"],
  subuh: ["johnny", "narr", "bill"], kuda: ["johnny", "bill"], surat: ["narr", "bill"], balasan: ["narr", "dorset", "bill"], akhir: ["narr", "dorset", "narr"],
};
const mouth = (s: RcScene, who: Who, f: number): number => {
  const L = LINES[s] ?? [];
  for (let i = 0; i < L.length; i++) {
    if (SPEAKER[s][i] !== who) continue;
    for (const w of L[i].words) if (f >= w.from - 1 && f <= w.to + 1) return 0.3 + 0.7 * Math.abs(Math.sin((f - w.from) * 0.9 + w.from));
  }
  return 0;
};
const lineF = (s: RcScene, i: number, end = false) => { const l = LINES[s]?.[i]; return l ? (end ? l.to : l.from) : 0; };
const idle = (f: number, k = 0): Partial<BeanParams> => ({ bob: Math.abs(Math.sin(f / 30 * 1.8 + k)) * 3, blink: (f / 30 + k * 0.7) % 3.1 < 0.11, headTilt: Math.sin(f / 30 * 0.9 + k) * 2 });
/** mulut + gerak tangan saat bicara (arm: lengan yang bebas) */
const talk = (s: RcScene, who: Who, f: number, k = 0, arm: "L" | "R" | null = "R"): Partial<BeanParams> => {
  const m = mouth(s, who, f);
  if (m <= 0) return {};
  const g: [number, number] = [40 + Math.sin(f * 0.25 + k) * 22, -40 + Math.sin(f * 0.37 + k) * 18];
  return { expr: "talk", mouthOpen: m, ...(arm === "R" ? { armR: g } : arm === "L" ? { armL: [-g[0], g[1]] as [number, number] } : {}) };
};

/* ------------------------------------------------------------ mesin adegan */
type Kind = "paper" | "candy" | "slingshot" | "stone" | "brick" | "potato" | "spear" | "knife" | "letter" | "quill" | "envelope";
type Item = { kind: Kind; hand?: "L" | "R" | "both"; off?: Vec3; rot?: Vec3; s?: number; pull?: number; lines?: string[] };
type Act = { p: BeanParams; at: number[]; h?: number; flip?: boolean; toCam?: number; item?: Item };
type Key = { to: number; p0: number[]; p1?: number[]; l0: number[]; l1?: number[]; fov?: number; fov1?: number; r0?: number; r1?: number };
type Part = {
  lat: Lat; preset: keyof typeof LIGHT_PRESETS; look: CineLook; pts?: number[][]; keys: Key[]; noLM?: boolean;
  actors?: (f: number, cam: Cam) => Act[]; extra?: (f: number, cam: Cam) => React.ReactNode; shake?: number[]; fg?: (f: number) => "bars" | "post" | "edge" | null; fgSide?: 1 | -1;
  shafts?: { a: number[]; b: number[]; r0?: number; r1?: number; col?: string; s?: number }[]; dust?: { c: number[]; sz: number[] }; interior?: boolean; dof?: (f: number) => number[] | null;
};
const S_ITEM = 1.6; // skala benda di tangan (sama dengan pratinjau & uji aksi)
const ITEM = (it: Item, f: number) => ({
  paper: <Newspaper />, candy: <Candy />, slingshot: <Slingshot pull={it.pull ?? 0} />, stone: <Stone />, brick: <Stone brick />, potato: <HotPotato frame={f * 7} />, spear: <ToySpear />,
  knife: <ToyKnife />, letter: <Letter lines={it.lines} />, quill: <Feather quill color="#f4f0e6" />, envelope: <MoneyEnvelope />,
})[it.kind];

const Stage: React.FC<{ part: Part; f: number }> = ({ part, f }) => {
  const ox = OX[part.lat];
  const shots: Shot[] = part.keys.map((k) => ({ to: k.to, p0: bl(k.p0[0], k.p0[1], k.p0[2], ox), p1: k.p1 ? bl(k.p1[0], k.p1[1], k.p1[2], ox) : undefined, l0: bl(k.l0[0], k.l0[1], k.l0[2], ox), l1: k.l1 ? bl(k.l1[0], k.l1[1], k.l1[2], ox) : undefined, fov: k.fov ?? 48, fov1: k.fov1, roll0: k.r0 ?? 0, roll1: k.r1 ?? k.r0 ?? 0, ease: "out" }));
  const cam = shotCam(f, shots);
  const P = LIGHT_PRESETS[part.preset];
  const card = cineCard(cam, P);
  const pts: PL[] = (part.pts ?? []).map(([x, y, z, i]) => ({ p: bl(x, y, z, ox), i }));
  const shake = part.shake ? kick(f, part.shake, 0.06, 12) : ([0, 0, 0] as Vec3);
  const dofP = part.dof?.(f);
  const look: CineLook = { ...part.look, dof: dofP ? { focus: bl(dofP[0], dofP[1], dofP[2], ox), range: 1.4, blur: 3 } : undefined };
  const fgk = part.fg?.(f);
  return (
    <AbsoluteFill>
      <CineStage cam={cam} glb="models/redchief.glb" visible={(n) => n.startsWith(NODE[part.lat]) || n.startsWith("Langit")} focus={bl(cam.look[0] - ox, -cam.look[2], 0, ox)} preset={part.preset} pts={pts} interior={part.interior} shake={shake}
        look={look} lightmaps={part.noLM ? undefined : [{ prefix: NODE[part.lat], url: `models/redchief_lm_${part.lat}.png`, intensity: LM_I[part.lat] }]} hemiScale={part.noLM ? 1 : 0.55}>
        {(part.actors?.(f, cam) ?? []).map((t, i) => {
          const dx = cam.pos[0] - (ox + t.at[0]);
          const dy = -cam.pos[2] - t.at[1];
          const L = Math.hypot(dx, dy) || 1;
          const k = (t.toCam ?? 0) / L;
          const pos = bl(t.at[0] + dx * k, t.at[1] + dy * k, t.at[2], ox);
          const it = t.item;
          return (
            <React.Fragment key={i}>
              <BeanCard position={pos} height={t.h ?? 1.9} params={t.p} flip={t.flip} {...card} />
              {it && (
                <InHand p={t.p} position={pos} height={t.h ?? 1.9} cam={cam.pos} flip={t.flip} hand={it.hand ?? "R"} off={it.off} rot={it.rot}>
                  <group scale={(it.s ?? 1) * ((t.h ?? 1.9) / 1.9) * S_ITEM}>{ITEM(it, f)}</group>
                </InHand>
              )}
            </React.Fragment>
          );
        })}
        {part.extra?.(f, cam)}
        {part.shafts?.map((q, i) => <LightShaft key={i} from={bl(q.a[0], q.a[1], q.a[2], ox)} to={bl(q.b[0], q.b[1], q.b[2], ox)} r0={q.r0} r1={q.r1} color={q.col} strength={q.s} />)}
        {part.dust && <Dust center={bl(part.dust.c[0], part.dust.c[1], part.dust.c[2], ox)} size={[part.dust.sz[0], part.dust.sz[2], part.dust.sz[1]]} frame={f} />}
        {fgk && <Foreground cam={cam} kind={fgk} side={part.fgSide ?? 1} color="#1a1a22" />}
      </CineStage>
      <CineGrade preset={part.preset} />
    </AbsoluteFill>
  );
};
/** pilih part berdasarkan batas frame (until); frame di dalam part relatif terhadap awal part */
const Multi: React.FC<{ parts: [number, Part][] }> = ({ parts }) => {
  const f = useCurrentFrame();
  let start = 0;
  for (const [until, p] of parts) {
    if (f < until) return <Stage part={p} f={f - start} />;
    start = until;
  }
  const [, last] = parts[parts.length - 1];
  return <Stage part={last} f={f - (parts.length > 1 ? parts[parts.length - 2][0] : 0)} />;
};
const at = (d: number, k: number) => Math.round(d * k);
const hand = (p: BeanParams, side: "L" | "R", a: number[], ox: number, cam: Cam, flip = false, h = 1.9) => beanHandWorld(p, side, bl(a[0], a[1], a[2], ox), h, cam.pos, flip);
/** benda melayang dari a ke b (dunia) selama k 0..1, dengan busur */
const Flying: React.FC<{ a: Vec3; b: Vec3; k: number; arc?: number; spin?: number; children: React.ReactNode }> = ({ a, b, k, arc = 0.2, spin = 0, children }) => {
  const p = lerp3(a, b, k);
  p[1] += Math.sin(k * Math.PI) * arc;
  return <group position={p} rotation={[k * spin, k * spin * 0.6, 0]}><group scale={S_ITEM}>{children}</group></group>;
};

/* ================================================================== 1 HOOK (kilas maju: teras malam, Sam membayar Dorset) */
export const SceneRcHook: React.FC = () => {
  const D = DUR("hook");
  const c1 = at(D, 0.5);
  const ox = OX.L2;
  const pts = [[-1.4, 8.6, 1.3, 2.5], [-0.2, 6.6, 1.7, 2.0]];
  const A: Part = {
    lat: "L2", preset: "malam", look: { ...MALAM, exposure: 0.55 }, noLM: true, pts,
    keys: [{ to: c1, p0: [0.3, 1.6, 1.8], p1: [0.3, 3.0, 1.6], l0: [0.35, 8.0, 1.6], l1: [0.35, 8.0, 1.45], fov: 54, r0: -2 }],
    actors: (f) => [
      { p: { ...SAM, ...idle(f, 1), expr: "sad", turn: -0.5, armL: [-70, -10] }, at: [0.15, 7.2, 0.6], item: { kind: "envelope", hand: "L" } },
      { p: { ...DORSET, ...idle(f, 2), expr: "smug", turn: 0.4, armR: [70, -10] }, at: [-0.55, 7.9, 0.6] },
      { p: { ...RED_CHIEF, ...idle(f, 3), expr: "sad", turn: 0.3, armL: [-60, -20], armR: [60, -20] }, at: [0.7, 7.45, 0.6], h: 1.25 },
      { p: { ...BILL_LUSUH, ...idle(f, 4), expr: "scared", sweat: true, turn: 0.4 }, at: [0.95, 8.35, 0.6] },
    ],
  };
  const B: Part = {
    lat: "L2", preset: "malam", look: { ...MALAM, exposure: 0.55 }, noLM: true, pts,
    keys: [{ to: D - c1, p0: [-0.1, 4.6, 1.7], p1: [-0.12, 4.9, 1.65], l0: [-0.2, 7.6, 1.5], fov: 46, r0: 3 }],
    actors: (f) => {
      const k = ease(f, 6, 22);
      const sam: BeanParams = { ...SAM, expr: "sad", turn: -0.5, armL: [-78, -8] };
      const dor: BeanParams = { ...DORSET, expr: "smug", turn: 0.4, armR: [lerp(15, 75, ease(f, 0, 10)) - ease(f, 22, 32) * 50, lerp(-30, -8, ease(f, 0, 10)) - ease(f, 22, 32) * 80] };
      return [
        { p: sam, at: [0.15, 7.2, 0.6], ...(k <= 0 ? { item: { kind: "envelope" as Kind, hand: "L" as const } } : {}) },
        { p: dor, at: [-0.55, 7.9, 0.6], ...(k >= 1 ? { item: { kind: "envelope" as Kind, hand: "R" as const } } : {}) },
      ];
    },
    extra: (f, cam) => {
      const k = ease(f, 6, 22);
      if (k <= 0 || k >= 1) return null;
      const a = hand({ ...SAM, turn: -0.5, armL: [-78, -8] }, "L", [0.15, 7.2, 0.6], ox, cam);
      const b = hand({ ...DORSET, turn: 0.4, armR: [75, -8] }, "R", [-0.55, 7.9, 0.6], ox, cam);
      return <Flying a={a} b={b} k={k} arc={0.05}><MoneyEnvelope /></Flying>;
    },
  };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [D, B]]} />
      <TitleHook from={4} to={c1 + 10} />
      <Stamp text="DIA YANG BAYAR?!" from={EV["hook.membayar"]} to={D} top={520} color="#b91c1c" />
    </AbsoluteFill>
  );
};
const TitleHook: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const s = spring({ frame: f - from, fps: 30, config: { damping: 10, stiffness: 180 } });
  const o = interpolate(f, [to - 8, to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 330, left: 40, right: 40, textAlign: "center", opacity: o, transform: `scale(${0.7 + 0.3 * s})` }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 104, lineHeight: 1.0, color: "#ffd23f", WebkitTextStroke: "10px #241726", paintOrder: "stroke fill", textShadow: "0 12px 0 rgba(36,23,38,0.6)" }}>PENCULIK INI</div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 92, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "9px #241726", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(36,23,38,0.6)" }}>MALAH MEMBAYAR</div>
    </div>
  );
};

/* ================================================================== 2 RENCANA (jalan Summit, bangku teras) */
export const SceneRcRencana: React.FC = () => {
  const D = DUR("rencana");
  const c1 = Math.max(60, lineF("rencana", 1) - 4);
  const c2 = Math.max(c1 + 45, lineF("rencana", 2) - 4);
  const c3 = Math.max(c2 + 40, EV["ren.permen"] + 20);
  const samP = (f: number): BeanParams => ({ ...SAM, ...poseSit(), ...idle(f, 1), expr: "smug", armL: [-70, -60], armR: [70, -60], ...(mouth("rencana", "sam", f) ? { expr: "talk", mouthOpen: mouth("rencana", "sam", f) } : {}) });
  const billP = (f: number): BeanParams => ({ ...BILL, ...poseSit(), ...idle(f, 2), expr: "worried", turn: -0.4, ...talk("rencana", "bill", f, 2, "L") });
  const act = (f: number): Act[] => [
    { p: samP(f), at: [-4.2, 5.3, 0.3], toCam: 0.25, item: { kind: "paper", hand: "both", off: [0, 0.02, 0.05], s: 0.75 } },
    { p: billP(f), at: [-2.9, 5.3, 0.3], toCam: 0.25 },
    { p: { ...WARGA, ...poseWalkSide(f), expr: "neutral" }, at: [lerp(2.0, -0.4, cl(f / 300)), 3.6, 0.3] },
  ];
  const base = { lat: "L1" as Lat, preset: "siang" as const, look: LUAR, dust: { c: [-5, 2, 1.2], sz: [5, 3, 2] } };
  const A: Part = { ...base, keys: [{ to: c1, p0: [-9.5, -9, 4.5], p1: [-5.2, -5.0, 1.65], l0: [-6, 6, 3.5], l1: [-4.1, 4, 1.9], fov: 52, r0: -3 }], actors: act, fg: (f) => (f > c1 * 0.5 ? "post" : null) };
  const B: Part = { ...base, keys: [{ to: c2 - c1, p0: [-2.7, 2.5, 1.2], p1: [-2.75, 2.8, 1.2], l0: [-3.0, 5.3, 1.25], fov: 42, r0: 3 }], actors: (f) => act(f + c1) };
  const C: Part = { ...base, keys: [{ to: c3 - c2, p0: [-4.0, 2.2, 1.2], p1: [-4.05, 2.5, 1.2], l0: [-4.25, 5.3, 1.15], fov: 46, r0: -4 }], actors: (f) => act(f + c2), dof: () => [-4.2, 5.0, 1.2] };
  const E: Part = { ...base, keys: [{ to: D - c3, p0: [-4.6, -1.0, 0.8], p1: [-5.4, -4.0, 2.6], l0: [-3.6, 5.3, 1.0], l1: [-3.6, 5.3, 1.3], fov: 50, r0: 2, r1: -2 }], actors: (f) => act(f + c3) };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [c2, B], [c3, C], [D, E]]} />
      <Chip from={8} to={c1 - 4} top={1130} size={50}>SUMMIT, ALABAMA · ±1900</Chip>
      <Chip from={EV["ren.dolar"]} to={EV["ren.dolar"] + 50} top={560} size={70} color="#166534">$2.000</Chip>
      <Emote x={720} y={700} from={EV["ren.yakin"]} to={EV["ren.yakin"] + 28} text="?" />
    </AbsoluteFill>
  );
};

/* ================================================================== 3 CULIK (depan pagar Dorset, sore) */
export const SceneRcCulik: React.FC = () => {
  const D = DUR("culik");
  const ox = OX.L2;
  const eMau = EV["cul.mau"];
  const eMks = EV["cul.makasih"];
  const eBata = EV["cul.bata"];
  const eMata = EV["cul.mata"];
  const c1 = Math.max(eMks + 18, lineF("culik", 2) - 2);
  const bPos = [-3.0, -2.2, 0];
  const jx = (f: number) => lerp(-4.6, -4.15, ease(f, 0, eMau - 4));
  const billHand: BeanParams = { ...BILL, ...poseCrouch(true), turn: 0, armL: [40, -30], armR: [100, -4] };
  const A: Part = {
    lat: "L2", preset: "senja", look: LUAR,
    keys: [
      { to: Math.max(30, eMau - 10), p0: [-3.25, -6.3, 1.05], p1: [-3.25, -5.9, 1.05], l0: [-3.35, -1.6, 0.85], fov: 50, r0: -2 },
      { to: c1, p0: [-4.5, -4.7, 0.9], p1: [-4.45, -4.4, 0.9], l0: [-3.9, -1.9, 0.8], fov: 48, r0: 3 },
    ],
    actors: (f) => {
      const reach = ease(f, 0, lineF("culik", 0) + 10);
      const kT = ease(f, eMau, eMau + 14);
      const pull = ease(f, eMks, eMks + 12);
      const bill: BeanParams = { ...BILL, ...poseCrouch(true), turn: 0, expr: kT >= 1 ? "smug" : "happy", ...(mouth("culik", "bill", f) ? { expr: "talk", mouthOpen: mouth("culik", "bill", f) } : {}), armL: [40, -30], armR: [lerp(62, 100, reach) - ease(f, eMau + 14, eMau + 24) * 50, lerp(-40, -4, reach)] };
      const walking = f < eMau - 4;
      const john: BeanParams = { ...RED_CHIEF, ...(walking ? poseWalkSide(f, 1.2) : idle(f, 3)), expr: "smug", ...talk("culik", "johnny", f, 3, null), armR: [lerp(10, 80, ease(f, eMau - 10, eMau)) - pull * 55, lerp(-20, -5, ease(f, eMau - 10, eMau)) - pull * 90], armL: [-20, -30] };
      return [
        { p: bill, at: bPos, flip: true, ...(kT <= 0 ? { item: { kind: "candy" as Kind, rot: [0, 0, 0.5] as Vec3 } } : {}) },
        { p: john, at: [jx(f), -1.9, 0], h: 1.25, item: kT >= 1 ? { kind: "candy", hand: "R", rot: [0, 0, -0.4] } : { kind: "slingshot", hand: "L", s: 0.66 } },
        { p: { ...SAM, ...idle(f, 5), expr: "worried", turn: 0.4 }, at: [-1.6, -0.6, 0] },
      ];
    },
    extra: (f, cam) => {
      const k = ease(f, eMau, eMau + 14);
      if (k <= 0 || k >= 1) return null;
      const a = hand(billHand, "R", bPos, ox, cam, true);
      const john: BeanParams = { ...RED_CHIEF, armR: [80, -5], armL: [-20, -30] };
      const b = hand(john, "R", [jx(f), -1.9, 0], ox, cam, false, 1.25);
      return <Flying a={a} b={b} k={k} arc={0.06}><Candy /></Flying>;
    },
  };
  // lempar bata: Johnny mengayun (eBata) -> bata terbang -> kena mata Bill (eMata) -> Bill terjengkang
  const B: Part = {
    lat: "L2", preset: "senja", look: LUAR,
    keys: [
      { to: Math.max(20, eMata - c1 + 10), p0: [-3.0, -5.6, 1.0], l0: [-3.4, -1.8, 0.9], fov: 48, r0: -3 },
      { to: D - c1, p0: [-3.2, -5.0, 0.8], p1: [-3.3, -5.4, 0.9], l0: [-3.1, -2.0, 0.5], fov: 50, r0: 5, r1: 3 },
    ],
    shake: [eMata - c1],
    actors: (f) => {
      const g = f + c1;
      const swing = ease(g, eBata - 6, eBata + 4);
      const hit = g >= eMata;
      const fall = ease(g, eMata, eMata + 10);
      const bill: BeanParams = hit ? { ...BILL, ...poseLie(), expr: "sad", sweat: true, headTilt: -10 } : { ...BILL, ...poseCrouch(true), expr: "happy", armR: [62, -40], armL: [40, -30] };
      const john: BeanParams = { ...RED_CHIEF, expr: hit ? "laugh" : "smug", mouthOpen: hit ? 0.7 : 0, armR: [lerp(-60, 150, swing), lerp(-20, -10, swing)], armL: [-20, -30] };
      return [
        { p: bill, at: [-3.0 + fall * 0.3, -2.2, hit ? 0.1 : 0], flip: !hit },
        { p: john, at: [-4.15, -1.9, 0], h: 1.25, ...(g < eBata + 4 ? { item: { kind: "brick" as Kind, hand: "R" as const } } : {}) },
        { p: { ...SAM, expr: hit ? "shock" : "worried", sweat: hit, turn: 0.4 }, at: [-1.6, -0.6, 0] },
      ];
    },
    extra: (f, cam) => {
      const g = f + c1;
      const k = ease(g, eBata + 4, eMata);
      if (k <= 0 || k >= 1) return null;
      const a = hand({ ...RED_CHIEF, armR: [150, -10] }, "R", [-4.15, -1.9, 0], ox, cam, false, 1.25);
      const b = bl(-2.85, -2.2, 1.25, ox);
      return <Flying a={a} b={b} k={k} arc={0.25} spin={10}><Stone brick /></Flying>;
    },
  };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [D, B]]} />
      <Emote x={620} y={760} from={eMata + 2} to={eMata + 50} text="✦ ✦" color="#ffd23f" />
      <Stamp text="BONK!" from={eMata} to={eMata + 30} top={600} color="#b91c1c" rot={8} />
    </AbsoluteFill>
  );
};

/* ================================================================== 4 GUA (malam, api unggun) */
export const SceneRcGua: React.FC = () => {
  const D = DUR("gua");
  const c1 = Math.max(60, lineF("gua", 1) - 4);
  const c2 = Math.max(c1 + 40, lineF("gua", 2) - 4);
  const pts = [[0, 0.4, 0.8, 24], [1.4, 3.0, 0.4, 5], [-2.4, 2.6, 2.4, 3], [2.4, 2.6, 2.4, 3]];
  const base = { lat: "L3" as Lat, preset: "malam" as const, look: MALAM, interior: true, pts, dust: { c: [0, 0.8, 1.2], sz: [1.2, 1.2, 1.0] } };
  const act = (f: number): Act[] => {
    const dance = f < c1;
    const jpos = dance ? [lerp(-1.2, -0.75, (Math.sin(f * 0.08) + 1) / 2), 1.1 + Math.cos(f * 0.08) * 0.15, 0.2] : [-0.75, 1.2, 0];
    const john: BeanParams = dance
      ? { ...RED_CHIEF, ...poseJump(), ground: false, expr: "laugh", ...talk("gua", "johnny", f, 3, null), armR: [-150, 10], armL: [-60 + Math.sin(f * 0.3) * 30, -20] }
      : { ...RED_CHIEF, ...idle(f, 3), expr: "smug", ...talk("gua", "johnny", f, 3, "L"), armR: [-95, -35] };
    return [
      { p: { ...BILL_LUSUH, ...poseCrouch(), expr: f >= c2 ? "scared" : "worried", sweat: f >= c2, ...(mouth("gua", "bill", f) ? { expr: "talk", mouthOpen: mouth("gua", "bill", f) } : {}), armR: [70, -20] }, at: [1.25, 0.2, 0], item: { kind: "potato", rot: [0, 0, 0] } },
      { p: john, at: [jpos[0], jpos[1], dance ? 0.2 + Math.abs(Math.sin(f * 0.25)) * 0.15 : 0], h: 1.25, item: { kind: "spear", hand: "R", s: 1.1 } },
      { p: { ...SAM, ...poseSit(true), ...idle(f, 5), expr: "worried" }, at: [0.5, 2.6, 0.05] },
    ];
  };
  const A: Part = { ...base, keys: [
    { to: at(c1, 0.55), p0: [0.2, -5.6, 2.2], p1: [0.2, -4.6, 1.5], l0: [0.3, 1.4, 1.2], l1: [0.3, 1.4, 0.9], fov: 56, r0: 3 },
    { to: c1, p0: [-1.4, -1.6, 0.7], p1: [-1.3, -1.3, 0.75], l0: [-0.8, 1.2, 0.9], fov: 44, r0: -5 },
  ], actors: act };
  const B: Part = { ...base, keys: [{ to: c2 - c1, p0: [-0.6, -0.9, 0.85], p1: [-0.65, -0.7, 0.85], l0: [-0.75, 1.2, 0.75], fov: 38, r0: 4 }], actors: (f) => act(f + c1), dof: () => [-0.75, 1.2, 0.8] };
  const C: Part = { ...base, keys: [{ to: D - c2, p0: [1.9, -2.7, 1.15], p1: [1.8, -2.4, 1.15], l0: [1.0, 1.0, 0.85], fov: 52, r0: -3 }], actors: (f) => act(f + c2) };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [c2, B], [D, C]]} />
      <Chip from={EV["gua.kepala"]} to={EV["gua.kepala"] + 45} top={560} size={56} color="#b91c1c">KEPALA SUKU MERAH</Chip>
      <Emote x={760} y={680} from={EV["gua.sam"]} to={EV["gua.sam"] + 30} text="…" />
    </AbsoluteFill>
  );
};

/* ================================================================== 5 SUBUH (penampang gua -> kentang panas) */
export const SceneRcSubuh: React.FC = () => {
  const D = DUR("subuh");
  const ox = OX.L3;
  const c1 = Math.max(60, lineF("subuh", 1) - 6);
  const ePg = EV["sub.punggung"];
  const ePn = EV["sub.panas"];
  const A: Part = {
    lat: "L5", preset: "malam", look: { ...MALAM, exposure: 0.8 }, pts: [[0.2, 2.0, 0.6, 30], [-3.4, 3.0, 0.3, 6], [0, -4, 4, 18]],
    keys: [
      { to: at(c1, 0.45), p0: [0.0, -12.0, 3.4], p1: [0.1, -9.5, 2.4], l0: [0, 2, 2.6], l1: [0, 2, 1.4], fov: 46 },
      { to: c1, p0: [1.0, -4.8, 1.0], p1: [1.0, -4.4, 0.95], l0: [1.0, 2, 0.6], fov: 54, r0: 2 },
    ],
    actors: (f) => {
      const creep = ease(f, 0, c1 * 0.9);
      return [
        { p: { ...BILL, ...poseLie(), expr: "sleepy" }, at: [-1.9, 2.0, 0.1] },
        { p: { ...RED_CHIEF, ...poseCrouch(true), expr: "smug", ...talk("subuh", "johnny", f, 3, null), armR: [70, -40] }, at: [lerp(-0.6, 1.1, creep), 1.9, 0.04], h: 1.25, item: { kind: "knife", rot: [0, 0, -1.2] } },
        { p: { ...SAM, ...poseLie(), expr: f > c1 * 0.85 ? "shock" : "sleepy", sweat: f > c1 * 0.85 }, at: [2.1, 2.0, 0.1], flip: true },
      ];
    },
  };
  // kentang panas: Johnny dari kanan (belakang Bill) -> kentang ke kerah (ePg) -> Bill melonjak (ePn)
  const bPos = [1.05, -0.55];
  const B: Part = {
    lat: "L3", preset: "malam", look: MALAM, interior: true, pts: [[0, 0.4, 0.8, 24], [1.4, 3.0, 0.4, 5]],
    keys: [
      { to: Math.max(20, ePn - c1 - 2), p0: [1.0, -4.4, 1.2], p1: [1.0, -4.1, 1.15], l0: [1.05, 0.3, 1.15], fov: 56, r0: 2 },
      { to: D - c1, p0: [0.9, -3.0, 0.6], p1: [0.9, -3.6, 0.9], l0: [1.0, 0.0, 1.5], fov: 54, r0: -4 },
    ],
    shake: [ePn - c1],
    actors: (f) => {
      const g = f + c1;
      const jx = lerp(2.9, 1.75, ease(g, c1, ePg - 12));
      const lift = ease(g, ePg - 12, ePg - 5);
      const jump = Math.sin(Math.PI * cl((g - ePn) / 18));
      const john: BeanParams = { ...RED_CHIEF, ...(g < ePg - 12 ? poseWalkSide(g, 0.8, 0.6) : { view: "side" as const }), pitch: g < ePg - 12 ? 14 : 0, expr: g < ePn ? "smug" : "laugh", mouthOpen: g >= ePn ? 0.7 : 0,
        armR: [lerp(30, 150, lift) - ease(g, ePg, ePg + 8) * 120, lerp(-20, -10, lift)], armL: [-10, -20] };
      const bill: BeanParams = g < ePn ? { ...BILL_LUSUH, ...poseCrouch(true), expr: g >= ePg + 6 ? "worried" : "neutral", armR: [70, -20] } : { ...BILL_LUSUH, ...poseJump(true), expr: "shock", sweat: true, mouthOpen: mouth("subuh", "bill", g) || 0.8 };
      return [
        { p: john, at: [jx, -0.75, 0], h: 1.25, flip: true },
        { p: bill, at: [bPos[0], bPos[1], g >= ePn ? jump * 0.55 : 0], flip: true },
      ];
    },
    extra: (f, cam) => {
      const g = f + c1;
      if (g > ePn + 6) return null;
      const jx = lerp(2.9, 1.75, ease(g, c1, ePg - 12));
      const john: BeanParams = { ...RED_CHIEF, view: "side", armR: [lerp(30, 150, ease(g, ePg - 12, ePg - 5)), -10] };
      const hJ = hand(john, "R", [jx, -0.75, 0], ox, cam, true, 1.25);
      const neck = bl(bPos[0] + 0.18, bPos[1], 1.25, ox);
      const k = ease(g, ePg - 4, ePg + 4);
      return <Flying a={hJ} b={neck} k={k} arc={0.25}><HotPotato frame={f * 7} /></Flying>;
    },
  };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [D, B]]} />
      <Chip from={6} to={70} top={1130} size={50}>SUBUH</Chip>
      <Stamp text="PANAS!!" from={ePn} to={D} top={560} color="#ea580c" rot={-8} />
    </AbsoluteFill>
  );
};

/* ================================================================== 6 KUDA (bukit, tracking) */
export const SceneRcKuda: React.FC = () => {
  const D = DUR("kuda");
  const ox = OX.L4;
  const eC = EV["kuda.cepat"];
  const c1 = Math.max(60, lineF("kuda", 1) - 4);
  const X = (f: number) => lerp(-4.6, -0.6, ease(f, 0, Math.max(60, lineF("kuda", 1) - 4) + 10)); // berhenti saat Bill mengeluh
  const act = (f: number): Act[] => {
    const x = X(f);
    const bob = Math.abs(Math.sin(f * 0.25)) * 0.04;
    const pull = f < eC ? ease(f, eC - 14, eC) : 0;
    return [
      { p: { ...BILL_LUSUH, ...poseCrawl(f, 1.2), expr: "sad", sweat: true, ...(mouth("kuda", "bill", f) ? { mouthOpen: mouth("kuda", "bill", f) } : {}) }, at: [x, 0.4, 0] },
      { p: { ...RED_CHIEF, ...poseSit(true), ground: false, expr: "laugh", mouthOpen: mouth("kuda", "johnny", f) || 0.3, armR: [-130, -20], armL: [60, -20] }, at: [x - 0.1, 0.38, -0.05 + bob], h: 1.25, item: { kind: "slingshot", hand: "R", s: 0.66, pull } },
    ];
  };
  const A: Part = {
    lat: "L4", preset: "siang", look: LUAR, shafts: [{ a: [-6, 6, 9], b: [-1, 1, 0], r0: 0.8, r1: 2.2, s: 0.12 }],
    keys: [
      { to: at(c1, 0.5), p0: [-6.5, -7, 3.0], p1: [-4.0, -2.4, 0.9], l0: [-4.0, 1.5, 1.0], l1: [-3.9, 1.5, 0.75], fov: 54, r0: -3 },
      { to: c1, p0: [X(at(c1, 0.5)) + 0.3, -2.3, 0.85], p1: [X(c1) + 0.3, -2.3, 0.85], l0: [X(at(c1, 0.5)) + 0.1, 1.5, 0.75], l1: [X(c1) + 0.1, 1.5, 0.75], fov: 56, r0: -3 },
    ],
    actors: act,
    extra: (f, cam) => {
      const k = ease(f, eC, eC + 10);
      if (k <= 0 || k >= 1) return null;
      const x = X(f);
      const a = bl(x - 0.15, 0.38, 1.5, ox);
      return <Flying a={a} b={[cam.pos[0] + (a[0] - cam.pos[0]) * 0.3, cam.pos[1] + (a[1] - cam.pos[1]) * 0.3, cam.pos[2] + (a[2] - cam.pos[2]) * 0.3]} k={k} arc={0.1}><Stone /></Flying>;
    },
  };
  const B: Part = {
    lat: "L4", preset: "siang", look: LUAR,
    keys: [{ to: D - c1, p0: [X(D) + 0.8, -1.6, 0.65], p1: [X(D) + 0.75, -1.4, 0.62], l0: [X(D) + 0.1, 0.4, 0.6], fov: 50, r0: 4 }],
    actors: (f) => act(f + c1), dof: () => [X(D) + 0.2, 0.4, 0.55],
  };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [D, B]]} />
      <Stamp text="TWANG!" from={eC} to={eC + 22} top={560} color="#b45309" rot={6} />
      <Chip from={EV["kuda.mil"]} to={D} top={560} size={64}>90 MIL</Chip>
    </AbsoluteFill>
  );
};

/* ================================================================== 7 SURAT (mulut gua pagi + pohon berlubang) */
export const SceneRcSurat: React.FC = () => {
  const D = DUR("surat");
  const eT = EV["srt.turunkan"];
  const c1 = Math.max(40, at(D, 0.32));
  const c2 = Math.max(c1 + 30, D - 50);
  const lines = (f: number) => (f >= eT + 6 ? ["Tuan Dorset,", "Tebusan:", "$1.500"] : ["Tuan Dorset,", "Tebusan:", "$2.000"]);
  const A: Part = {
    lat: "L3", preset: "siang", look: LUAR, pts: [[0, 0.4, 0.8, 8]],
    keys: [{ to: c1, p0: [0.6, -5.0, 1.4], p1: [0.4, -4.4, 1.1], l0: [0.4, -0.2, 0.9], l1: [0.4, -0.2, 0.8], fov: 50, r0: -3 }],
    actors: (f) => [
      { p: { ...SAM, ...poseCrouch(), expr: "think", armL: [-40, -60], armR: [60 + Math.sin(f * 0.6) * 8, -70] }, at: [1.0, -1.1, 0], item: { kind: "quill", rot: [0, 0, -0.5], s: 1.0 } },
      { p: { ...BILL_LUSUH, ...idle(f, 2), expr: "angry", turn: -0.5, armL: [-50, -60] }, at: [-0.2, -0.4, 0] },
    ],
  };
  const B: Part = {
    lat: "L3", preset: "siang", look: LUAR, pts: [[0, 0.4, 0.8, 8]],
    keys: [{ to: c2 - c1, p0: [-0.5, -2.6, 1.3], p1: [-0.5, -2.4, 1.28], l0: [-0.55, -0.4, 1.1], fov: 46, r0: 3 }],
    shake: [eT - c1],
    actors: (f) => [
      { p: { ...BILL_LUSUH, expr: "angry", turn: -0.5, ...(mouth("surat", "bill", f + c1) ? { expr: "talk", mouthOpen: mouth("surat", "bill", f + c1) } : {}), armL: [-60, -50], armR: [lerp(20, 80, ease(f + c1, eT, eT + 6)), -40] }, at: [-0.2, -0.4, 0], item: { kind: "letter", hand: "L", lines: lines(f + c1), s: 0.8 } },
    ],
    dof: () => [-0.25, -0.5, 1.2],
  };
  const C: Part = {
    lat: "L4", preset: "siang", look: { ...LUAR, dof: undefined },
    keys: [{ to: D - c2, p0: [0.6, -3.4, 1.35], p1: [1.0, -2.8, 1.35], l0: [3.0, 2.6, 1.3], fov: 50, r0: 3 }],
    actors: (f) => [{ p: { ...SAM, expr: "smug", turn: 0.6, armR: [lerp(60, 100, ease(f, 0, 14)), -40] }, at: [2.1, 1.7, 0], ...(f < 26 ? { item: { kind: "letter" as Kind, rot: [0, 0, -1.4] as Vec3, lines: ["Tuan Dorset,", "Tebusan:", "$1.500"] } } : {}) }],
    dof: () => [3.0, 2.5, 1.3],
  };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [c2, B], [D, C]]} />
      <WriteInsert from={6} len={Math.min(44, c1 - 4)} />
      <Stamp text="$1.500" from={eT + 6} to={c2} top={560} color="#166534" rot={-6} />
    </AbsoluteFill>
  );
};
/** insert close-up: tangan menulis "$2.000" di kertas */
const WriteInsert: React.FC<{ from: number; len: number }> = ({ from, len }) => {
  const f = useCurrentFrame();
  const d = f - from;
  if (d < 0 || d > len) return null;
  const op = Math.min(sm(d / 5), sm((len - d) / 5));
  const k = sm((d - 4) / (len - 14));
  const txt = "Tebusan: $2.000";
  const n = Math.round(k * txt.length);
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <rect width="1080" height="1920" fill="#5a4030" />
        <rect x="140" y="560" width="800" height="900" rx="8" fill="#f4ecd8" stroke="#241726" strokeWidth="8" transform="rotate(-3 540 1010)" />
        {[700, 800, 900, 1000, 1100, 1200, 1300].map((y) => <line key={y} x1="200" y1={y} x2="880" y2={y - 30} stroke="#d8ccb0" strokeWidth="4" />)}
        <text x="220" y="760" fontFamily="Georgia, serif" fontStyle="italic" fontSize="64" fill="#2a2a6a" transform="rotate(-3 540 1010)">Tuan Dorset,</text>
        <text x="220" y="900" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="bold" fontSize="78" fill="#2a2a6a" transform="rotate(-3 540 1010)">{txt.slice(0, n)}</text>
        <HandSvg x={240 + n * 38} y={1020} rot={-60} s={1.1} grip={0.8} sleeve="#e8e0cc" skin="#f0cfae" />
      </svg>
    </AbsoluteFill>
  );
};

/* ================================================================== 8 BALASAN (ruang tamu Dorset -> pohon) */
export const SceneRcBalasan: React.FC = () => {
  const D = DUR("balasan");
  const c1 = Math.max(50, lineF("balasan", 1) - 4);
  const c2 = Math.max(c1 + 40, lineF("balasan", 2) - 4);
  const pts = [[R2 + 0.6, 2.4, 0.5, 14], [R2 + 2.9, 1.35, 1.1, 8], [R2, 0.6, 2.7, 8]];
  const A: Part = {
    lat: "L2", preset: "akrab", look: DALAM, interior: true, pts,
    shafts: [{ a: [R2 - 3.5, 0, 2.2], b: [R2 - 1.2, 0.8, 0], r0: 0.5, r1: 0.9, s: 0.18 }], dust: { c: [R2 + 1, 0.4, 1.2], sz: [2, 2, 1.8] },
    keys: [{ to: c1, p0: [R2 + 2.0, -2.6, 1.6], p1: [R2 + 1.6, -1.6, 1.45], l0: [R2 + 1.2, 1.6, 1.1], l1: [R2 + 2.4, 1.5, 1.0], fov: 52, r0: 2 }],
    fg: () => "edge", fgSide: -1,
    actors: (f) => [{ p: { ...DORSET, ...poseSit(), expr: "smug", armR: [80 + Math.sin(f * 0.5) * 8, -50] }, at: [R2 + 2.4, 1.85, 0], item: { kind: "quill", rot: [0, 0, -0.4], s: 1.0 } }],
  };
  const B: Part = {
    lat: "L4", preset: "siang", look: LUAR,
    keys: [
      { to: Math.max(30, at(c2 - c1, 0.55)), p0: [2.1, -0.7, 1.5], p1: [2.15, -0.45, 1.5], l0: [2.15, 1.7, 1.4], fov: 44, r0: -3 },
      { to: c2 - c1, p0: [0.6, -3.0, 1.3], l0: [2.3, 1.8, 1.1], fov: 50, r0: 2 },
    ],
    actors: (f) => [
      { p: { ...SAM, expr: f > 10 ? "shock" : "think", sweat: f > 10, turn: -0.3, armL: [-70, -40], armR: [70, -40] }, at: [2.1, 1.7, 0], item: { kind: "letter", hand: "both", off: [0, 0.05, 0.05], lines: ["Bawa Johnny", "pulang & bayar", "saya $250."], s: 0.9 } },
      { p: { ...BILL_LUSUH, ...idle(f, 2), expr: "worried", turn: 0.4 }, at: [1.2, 2.4, 0] },
    ],
  };
  const C: Part = {
    lat: "L4", preset: "siang", look: LUAR,
    keys: [{ to: D - c2, p0: [1.0, -2.2, 0.9], p1: [1.1, -1.9, 0.85], l0: [1.6, 1.6, 0.8], fov: 48, r0: -4 }],
    actors: (f) => [
      { p: { ...SAM, expr: "shock", turn: -0.3, armL: [-70, -40] }, at: [2.1, 1.7, 0], item: { kind: "letter", hand: "L", lines: ["Bawa Johnny", "pulang & bayar", "saya $250."], s: 0.9 } },
      { p: { ...BILL_LUSUH, ...poseKneel(true), expr: "happy", sweat: true, ...(mouth("balasan", "bill", f + c2) ? { mouthOpen: mouth("balasan", "bill", f + c2), expr: "talk" } : {}), armL: [100, -30], armR: [120, -40] }, at: [1.2, 1.6, 0] },
    ],
  };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [c2, B], [D, C]]} />
      <Chip from={EV["bls.dolar"] - 4} to={c2 + 10} top={560} size={74} color="#991b1b">BAYAR $250?!</Chip>
    </AbsoluteFill>
  );
};

/* ================================================================== 9 AKHIR (teras malam -> jalan senja, Bill lari) */
export const SceneRcAkhir: React.FC = () => {
  const D = DUR("akhir");
  const ox = OX.L2;
  const c1 = Math.max(50, lineF("akhir", 1) - 4);
  const c2 = Math.max(c1 + 40, lineF("akhir", 2) - 4);
  const pts = [[-1.4, 8.6, 1.3, 2.5], [-0.2, 6.6, 1.7, 2.0]];
  const A: Part = {
    lat: "L2", preset: "malam", look: { ...MALAM, exposure: 0.55 }, noLM: true, pts,
    keys: [{ to: c1, p0: [-0.2, 4.0, 1.6], p1: [-0.2, 4.6, 1.55], l0: [-0.2, 8.0, 1.4], fov: 46, r0: -2 }],
    actors: (f) => {
      const sR = ease(f, 0, 14);
      const k = ease(f, 18, 32);
      const dPull = ease(f, 32, 44);
      const sam: BeanParams = { ...SAM, expr: "sad", turn: -0.5, armL: [lerp(-15, -78, sR) + ease(f, 32, 42) * 60, lerp(-30, -8, sR)] };
      const dor: BeanParams = { ...DORSET, expr: "smug", turn: 0.4, armR: [lerp(15, 75, ease(f, 8, 18)) - dPull * 50, lerp(-30, -8, ease(f, 8, 18)) - dPull * 80] };
      return [
        { p: sam, at: [0.3, 7.3, 0.6], ...(k <= 0 ? { item: { kind: "envelope" as Kind, hand: "L" as const } } : {}) },
        { p: dor, at: [-0.7, 7.8, 0.6], ...(k >= 1 ? { item: { kind: "envelope" as Kind, hand: "R" as const } } : {}) },
        { p: { ...RED_CHIEF, expr: "sad", sweat: true, mouthOpen: 0.5 + 0.3 * Math.abs(Math.sin(f * 0.4)), turn: 0.4, armL: [-80, 10], armR: [80, 10] }, at: [0.85, 7.6, 0.6], h: 1.25 },
        { p: { ...BILL_LUSUH, expr: "scared", sweat: true, turn: -0.3 }, at: [1.1, 8.1, 0.6] },
      ];
    },
    extra: (f, cam) => {
      const k = ease(f, 18, 32);
      if (k <= 0 || k >= 1) return null;
      const a = hand({ ...SAM, turn: -0.5, armL: [-78, -8] }, "L", [0.3, 7.3, 0.6], ox, cam);
      const b = hand({ ...DORSET, turn: 0.4, armR: [75, -8] }, "R", [-0.7, 7.8, 0.6], ox, cam);
      return <Flying a={a} b={b} k={k} arc={0.05}><MoneyEnvelope /></Flying>;
    },
  };
  // Dorset memegangi Johnny yang meronta: "Saya bisa menahannya sepuluh menit."
  const B: Part = {
    lat: "L2", preset: "malam", look: { ...MALAM, exposure: 0.55 }, noLM: true, pts,
    keys: [{ to: c2 - c1, p0: [-0.1, 4.6, 1.45], p1: [-0.1, 4.9, 1.4], l0: [-0.25, 7.8, 1.2], fov: 46, r0: 3 }],
    actors: (f) => {
      const g = f + c1;
      return [
        { p: { ...DORSET, expr: "smug", turn: 0.4, ...talk("akhir", "dorset", g, 1, null), armR: [110, -20], armL: [-20, -30] }, at: [-0.5, 7.8, 0.6] },
        { p: { ...RED_CHIEF, ...poseJump(), ground: false, expr: "sad", sweat: true, mouthOpen: 0.6, armL: [-140 + Math.sin(f * 0.7) * 25, 0], armR: [140 - Math.sin(f * 0.7) * 25, 0] }, at: [0.05, 7.6, 0.75 + Math.abs(Math.sin(f * 0.5)) * 0.05], h: 1.25 },
      ];
    },
  };
  const eL = EV["akh.lari"];
  const C: Part = {
    lat: "L1", preset: "senja", look: LUAR,
    keys: [{ to: D - c2, p0: [-8, 0.6, 1.5], p1: [-7.6, 0.6, 1.6], l0: [2, 0.2, 1.1], fov: 46, r0: 2 }],
    actors: (f) => {
      const g = f + c2;
      const bx = lerp(-4.2, 6.0, ease(g, eL - 20, D - 10) * 0.3 + cl((g - (eL - 20)) / (D - eL)) * 0.7);
      const sx = lerp(-6.8, 2.5, cl((g - eL) / (D - eL)));
      return [
        { p: { ...BILL_LUSUH, ...beanWalk(f * 0.07, 1.6), back: true, hair: BILL.hair, sweat: true }, at: [bx, 0.6, 0] },
        { p: { ...SAM, ...beanWalk(f * 0.06 + 0.3, 1.3), back: true, hair: SAM.hair }, at: [sx, -0.4, 0] },
      ];
    },
  };
  return (
    <AbsoluteFill>
      <Multi parts={[[c1, A], [c2, B], [D, C]]} />
      <Chip from={EV["akh.sepuluh"]} to={c2} top={560} size={64}>10 MENIT</Chip>
      <EndCard from={D - 55} />
    </AbsoluteFill>
  );
};
const EndCard: React.FC<{ from: number }> = ({ from }) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const s = spring({ frame: f - from, fps: 30, config: { damping: 12 } });
  return (
    <div style={{ position: "absolute", top: 430, left: 50, right: 50, textAlign: "center", transform: `scale(${0.8 + 0.2 * s})`, opacity: Math.min(1, s * 1.5) }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 100, lineHeight: 1.02, color: "#ffd23f", WebkitTextStroke: "9px #241726", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(36,23,38,0.6)" }}>PENCULIK YANG RUGI</div>
      <div style={{ marginTop: 18, display: "inline-block", background: "#241726", color: "#fff", fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 34, padding: "8px 26px", borderRadius: 16 }}>Adaptasi "The Ransom of Red Chief" · O. Henry, 1910</div>
    </div>
  );
};

export const RC_SCENES: Record<RcScene, React.FC> = {
  hook: SceneRcHook, rencana: SceneRcRencana, culik: SceneRcCulik, gua: SceneRcGua, subuh: SceneRcSubuh, kuda: SceneRcKuda, surat: SceneRcSurat, balasan: SceneRcBalasan, akhir: SceneRcAkhir,
};

/* caption 1-2 kata; tepi beda per suara */
export const RcCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const cue = (timing.captions as { text: string; startFrame: number; endFrame: number; highlight: boolean; voice: string }[]).find((c) => f >= c.startFrame && f < c.endFrame);
  if (!cue) return null;
  const sp = spring({ frame: f - cue.startFrame, fps: 30, config: { damping: 12, stiffness: 250 } });
  const txt = cue.text.toLowerCase();
  const size = Math.min(92, 760 / (Math.max(4, txt.length) * 0.52));
  const ara = cue.voice === "ara";
  return (
    <div style={{ position: "absolute", top: 1370, left: 60, right: 60, textAlign: "center", pointerEvents: "none" }}>
      <span style={{ display: "inline-block", fontFamily: "Inter, system-ui, sans-serif", fontWeight: 900, fontSize: size, lineHeight: 1.1, color: cue.highlight ? "#ffd23f" : ara ? "#ffd6ea" : "#ffffff", WebkitTextStroke: `7px ${ara ? "#5a1838" : "rgba(24,10,28,0.96)"}`, paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(24,10,28,0.72)", transform: `scale(${0.7 + 0.3 * sp}) rotate(${(1 - sp) * (ara ? 4 : -4)}deg)`, opacity: Math.min(1, sp * 1.6) }}>{txt}</span>
    </div>
  );
};
void Feather; void ToyKnife; void ToySpear; void Slingshot; void Newspaper; void Letter; void Candy;
