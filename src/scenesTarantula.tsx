/** Adegan "3.000 Tarantula di Kaus Kaki" (±40-45 dtk). Pola SceneRunner (scenesEureka) + storyboard kamera
 *  StoryboardTarantula: tiap shot kamera bergerak a → b (easing), lebar → medium → close-up → insert → reaksi. */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import timing from "./tarantula_timing.json";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust } from "./cinePost";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, BlobInHand, bSitFront, bJump } from "./three/blobKit";
import { travel, gaitWalk, gaitFront, easeIO, blinkAt, clamp01, life, pop, jumpArc, visemeAt, mixPose } from "./three/blobMotion";
import { OpenSuitcase, Sock, Swarm, Tarantula } from "./three/objectsTarantula";
import { HandSvg } from "./scenesKelelawar";
import { ROSA, LUIS, OPERATOR, TURIS_A, TURIS_B, TURIS_C, PENUMPANG } from "./SheetTarantula";

type V3 = [number, number, number];
const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Checkin", L2: "L2_Xray", L3: "L3_Inspeksi", L4: "L4_Penampang", L5: "L5_Gerbang" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

type Sc = "hook" | "antrean" | "xray" | "inspeksi" | "ledakan" | "tangkap" | "twist";
export const TA_ORDER = timing.order as Sc[];
export const TOTAL_FRAMES_TARANTULA = timing.totalFrames as number;
const SCN = timing.scenes as Record<string, { startFrame: number; durationInFrames: number }>;
const LINES = timing.lines as unknown as Record<string, { from: number; to: number; voice: string; words: { w: string; from: number; to: number }[] }[]>;
const EV = timing.events as Record<string, number>;
const D = (s: Sc) => SCN[s].durationInFrames;
/** bentuk mulut per suku kata saat baris li diucapkan */
const talk = (s: Sc, li: number, f: number) => visemeAt(f, LINES[s][li]?.words ?? []);

const DALAM: CineLook = { exposure: 1.0, env: 0.7, ao: 3.0, aoRadius: 1.0, bloom: 0.5 };
const TEGANG: CineLook = { exposure: 0.95, env: 0.5, ao: 3.2, aoRadius: 0.9, bloom: 0.6 };
const dof = (g: CineLook, f: V3, range = 0.8, blur = 3): CineLook => ({ ...g, dof: { focus: f, range, blur } });
const USE_LM = true; // true setelah bake selesai
const LM_I: Record<Lat, number> = { L1: 1.5, L2: 1.4, L3: 1.4, L4: 1.4, L5: 1.5 };
const H = { rosa: 2.2, luis: 2.3, op: 2.2, a: 2.1, b: 2.3, c: 2.4, nen: 2.1 };
const ROSA_G: BlobParams = { ...ROSA, gloves: "#5ab0e8" };
const PTS_INS: [number, number, number, number][] = [[0, 1.2, 2.8, 14]];

type Item = { node: React.ReactNode; hand?: "L" | "R" | "both"; s?: number; rot?: V3; off?: V3 };
type Actor = { p: BlobParams; at: V3; h: number; flip?: boolean; item?: Item };
type CamK = { p: V3; l: V3; fov: number; r?: number };
type Fx = (f: number, ox: number) => React.ReactNode;
type Shot = {
  to: number; lat: Lat; a: CamK; b: CamK; preset: keyof typeof LIGHT_PRESETS; gaya: CineLook; shake?: number;
  pts?: [number, number, number, number][]; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1;
  actors?: (f: number) => Actor[]; fx?: Fx; overlay?: (f: number) => React.ReactNode; flat?: (f: number) => React.ReactNode;
};

const SceneRunner: React.FC<{ shots: Shot[] }> = ({ shots }) => {
  const f = useCurrentFrame();
  let i = 0;
  while (i < shots.length - 1 && f >= shots[i].to) i++;
  const s = shots[i];
  const from = i === 0 ? 0 : shots[i - 1].to;
  if (s.flat) return <AbsoluteFill>{s.flat(f - from)}{s.overlay?.(f)}</AbsoluteFill>;
  const k = 0.5 - 0.5 * Math.cos(Math.PI * clamp01((f - from) / Math.max(1, s.to - from)));
  const ox = OX[s.lat];
  const sh = s.shake ?? 0;
  const jit = (n: number) => sh * (Math.sin(f * 1.7 + n) * 0.6 + Math.sin(f * 3.1 + n * 2) * 0.4);
  const c = { p: lerp3(s.a.p, s.b.p, k), l: lerp3(s.a.l, s.b.l, k), fov: lerp(s.a.fov, s.b.fov, k), r: lerp(s.a.r ?? 0, s.b.r ?? 0, k) };
  const cam: Cam = { pos: bl(c.p[0] + jit(1) * 0.03, c.p[1], c.p[2] + jit(2) * 0.03, ox), look: bl(c.l[0], c.l[1], c.l[2], ox), fov: c.fov, roll: c.r + jit(3) * 1.5 };
  const card = cineCard(cam, LIGHT_PRESETS[s.preset]);
  const pts: PL[] = (s.pts ?? []).map(([x, y, z, it]) => ({ p: bl(x, y, z, ox), i: it }));
  const actors = s.actors?.(f) ?? [];
  const g = s.gaya;
  return (
    <AbsoluteFill>
      <CineStage key={i} cam={cam} glb="models/tarantula.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(c.l[0], c.l[1], 0, ox)} preset={s.preset} pts={pts} interior
        lightmaps={USE_LM ? [{ prefix: NODE[s.lat], url: `models/tarantula_lm_${s.lat}.png`, intensity: LM_I[s.lat] }] : []} hemiScale={0.55}
        look={{ ...g, dof: g.dof ? { ...g.dof, focus: bl(g.dof.focus[0], g.dof.focus[1], g.dof.focus[2], ox) } : undefined }}>
        {actors.map((a, j) => {
          const pos = bl(a.at[0], a.at[1], a.at[2], ox);
          return (
            <React.Fragment key={j}>
              <BlobCard position={pos} height={a.h} p={a.p} flip={a.flip} {...card} />
              {a.item && (
                <BlobInHand p={a.p} position={pos} height={a.h} cam={cam.pos} flip={a.flip} hand={a.item.hand ?? "R"} rot={a.item.rot} off={a.item.off}>
                  <group scale={(a.item.s ?? 1) * (a.h / 2.1) * 1.5}>{a.item.node}</group>
                </BlobInHand>
              )}
            </React.Fragment>
          );
        })}
        {s.fx?.(f, ox)}
        <Dust center={bl(c.l[0], c.l[1], c.l[2], ox)} size={[2.5, 2, 2.5]} frame={f} />
        {s.fg && <Foreground cam={cam} kind={s.fg} side={s.fgSide ?? 1} color="#1a1a22" />}
      </CineStage>
      <CineGrade preset={s.preset} />
      {s.overlay?.(f)}
    </AbsoluteFill>
  );
};
const at = (x: number, y: number, z: number, ox: number, node: React.ReactNode, rot: V3 = [0, 0, 0]) => <group position={bl(x, y, z, ox)} rotation={rot}>{node}</group>;

/* ---------------------------------------------------------------- overlay & insert 2D */
export const TA_JUDUL = ["KAUS KAKINYA", "BERGERAK SENDIRI…"];
const TitleHook: React.FC<{ f: number; to: number }> = ({ f, to }) => {
  if (f > to) return null;
  const s = spring({ frame: f + 6, fps: 30, config: { damping: 10, stiffness: 200 } });
  const o = interpolate(f, [to - 8, to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 300, left: 30, right: 30, textAlign: "center", opacity: o, transform: `scale(${0.8 + 0.2 * s}) rotate(${-3 + 3 * s}deg)` }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 118, lineHeight: 1.0, color: "#fff", WebkitTextStroke: "10px #241726", paintOrder: "stroke fill", textShadow: "0 12px 0 rgba(36,23,38,0.6)" }}>{TA_JUDUL[0]}</div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 96, lineHeight: 1.05, color: "#ffd23f", WebkitTextStroke: "9px #241726", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(36,23,38,0.6)" }}>{TA_JUDUL[1]}</div>
    </div>
  );
};
const Label: React.FC<{ text: string; f: number; at: number; y?: number; color?: string; rot?: number; size?: number }> = ({ text, f, at: a0, y = 520, color = "#ffd23f", rot = -4, size = 84 }) => {
  if (f < a0) return null;
  const s = spring({ frame: f - a0, fps: 30, config: { damping: 9, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: y, textAlign: "center", transform: `scale(${s}) rotate(${rot}deg)` }}>
      <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, color, WebkitTextStroke: "8px #241726", paintOrder: "stroke fill" }}>{text}</span>
    </div>
  );
};

/** layar X-ray penuh: garis pindai turun, bentuk oranye muncul satu per satu, kaki menggeliat */
const XrayScreen: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const scan = clamp01(f / (len * 0.7));
  const zoom = 1 + 0.08 * clamp01(f / len);
  return (
    <AbsoluteFill style={{ background: "#0a1428" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${zoom})` }}>
        <rect x="60" y="420" width="960" height="1080" rx="30" fill="#0e2a4a" stroke="#4aa0f0" strokeWidth="10" />
        <rect x="150" y="560" width="780" height="760" rx="40" fill="#1a4a7a" stroke="#6ac0ff" strokeWidth="8" />
        {Array.from({ length: 16 }).map((_, i) => {
          const x = 230 + (i % 4) * 180 + (i % 2) * 20;
          const y = 640 + Math.floor(i / 4) * 170;
          const vis = clamp01((560 + scan * 760 - y + 40) / 40);
          if (vis <= 0) return null;
          return (
            <g key={i} opacity={vis}>
              <ellipse cx={x} cy={y} rx="62" ry="34" fill="#e8902a" stroke="#ffd080" strokeWidth="5" />
              {Array.from({ length: 8 }).map((__, j) => {
                const a = (j / 8) * Math.PI * 2 + i + 0.25 * Math.sin(f * 0.4 + i + j);
                return <line key={j} x1={x} y1={y} x2={x + Math.cos(a) * 46} y2={y + Math.sin(a) * 28} stroke="#fff2c8" strokeWidth="4" strokeLinecap="round" />;
              })}
            </g>
          );
        })}
        <rect x="150" y={560 + scan * 748} width="780" height="12" fill="#7af0ff" opacity="0.85" />
        {f > len * 0.55 && f % 10 < 6 && <text x="540" y="390" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="86" fill="#ff5a4a" stroke="#0a1428" strokeWidth="8" paintOrder="stroke">ORGÁNICO ?</text>}
        <text x="100" y="500" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="40" fill="#6ac0ff">ESCÁNER 02 · LIM → FRA</text>
      </svg>
    </AbsoluteFill>
  );
};

/** tangan bersarung menarik kaus kaki dari koper; kaki berbulu menembus kain */
const SockInsert: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const k = easeIO(f, 4, len * 0.55);
  const legs = easeIO(f, len * 0.55, len * 0.8);
  const sx = 540 + 6 * Math.sin(f * 0.9) * legs, sy = 1100 - 260 * k;
  const zoom = 1 + 0.06 * clamp01(f / len);
  return (
    <AbsoluteFill style={{ background: "#3a3a44" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${zoom})` }}>
        <rect x="0" y="1250" width="1080" height="700" fill="#8a1e1e" />
        <rect x="60" y="1250" width="960" height="60" fill="#5a1414" />
        {[200, 380, 700, 880].map((x, i) => <ellipse key={i} cx={x} cy={1380} rx="110" ry="60" fill={["#ece8e0", "#8a8a8a", "#c8a040", "#ece8e0"][i]} stroke="#241726" strokeWidth="8" />)}
        <rect x={sx - 80} y={sy} width="160" height={1250 - sy + 40} rx="70" fill="#ece8e0" stroke="#241726" strokeWidth="10" />
        {legs > 0 && Array.from({ length: 8 }).map((_, j) => {
          const side = j < 4 ? -1 : 1, yy = sy + 170 + (j % 4) * 60;
          const w = 190 * legs, wig = 18 * Math.sin(f * 0.8 + j);
          return <path key={j} d={`M ${sx + side * 70} ${yy} q ${side * w * 0.47} ${-70 + wig} ${side * w} ${-20 + (j % 4) * 25 + wig}`} stroke="#4a3222" strokeWidth="24" fill="none" strokeLinecap="round" />;
        })}
        {legs > 0 && <ellipse cx={sx} cy={sy + 250} rx="95" ry="120" fill="#4a3222" stroke="#241726" strokeWidth="8" opacity={0.55 * legs} />}
        <HandSvg x={sx + 40} y={sy - 40} rot={-20 + 10 * legs} s={1.6} grip={0.9} sleeve="#2e3f66" skin="#5ab0e8" />
      </svg>
    </AbsoluteFill>
  );
};

/* ================================================================== 1 HOOK (X-ray, frame 0 langsung aneh) */
const shotsHook = (): Shot[] => {
  const d = D("hook");
  const kaget = EV["hook.bergerak"];
  const t1 = Math.round(d * 0.42), t2 = Math.round(d * 0.74);
  const op = (f: number, x: Partial<BlobParams> = {}): BlobParams => {
    const k = f >= kaget;
    return { ...OPERATOR, ...life(f, 4), expr: k ? "kaget" : "datar", mouthOpen: k ? 0.9 : 0, squash: pop(f, kaget), emote: k ? "exclaim" : "none", emoteT: (f - kaget) / 18,
      armL: k ? [-150, 0] : [-20, -40], armR: k ? [150, 0] : [20, 40], ...x };
  };
  const macro: Fx = (f, ox) => {
    const peek = easeIO(f, 6, 40);
    return <>{at(-3.6, 1.5, 0.72, ox, <OpenSuitcase s={1.0} open={0.25} col="#2a4a8a" />, [0, 0.2, 0])}
      {at(-3.65, 1.45, 0.95, ox, <Sock s={1.2} wiggle={0.4 + 0.3 * Math.sin(f * 0.5)} />, [0, 0.5, 0.3 + 0.08 * Math.sin(f * 0.7)])}
      {at(-3.5 + 0.12 * peek, 1.35 - 0.1 * peek, 0.97, ox, <Tarantula s={1.7} walk={f * 0.08} />, [0, 2.6, 0])}</>;
  };
  return [
    { to: t1, lat: "L2", preset: "tegang", gaya: dof(TEGANG, [-3.6, 1.5, 0.9], 0.7, 4), a: { p: [-5.3, 1.42, 0.98], l: [-3.4, 1.5, 0.92], fov: 34, r: -3 }, b: { p: [-4.5, 1.42, 0.96], l: [-3.4, 1.5, 0.92], fov: 31, r: -4 },
      fx: macro, overlay: (f) => <TitleHook f={f} to={t2} /> },
    { to: t2, lat: "L2", preset: "tegang", gaya: TEGANG, pts: [[2.2, -0.3, 1.4, 6]], a: { p: [4.0, -2.2, 1.65], l: [2.15, -0.75, 1.5], fov: 40, r: 2 }, b: { p: [3.7, -1.95, 1.6], l: [2.15, -0.75, 1.55], fov: 38, r: 4 },
      actors: (f) => [{ p: op(f, { turn: 0.35 }), at: [2.15, -0.9, 0], h: H.op }], overlay: (f) => <TitleHook f={f} to={t2} /> },
    { to: d, lat: "L2", preset: "tegang", gaya: TEGANG, pts: [[2.2, -0.3, 1.4, 6]], a: { p: [5.4, -4.8, 2.4], l: [0.3, 0.6, 1.0], fov: 46, r: 0 }, b: { p: [6.2, -6.0, 2.9], l: [0.0, 0.8, 1.0], fov: 48, r: 2 },
      actors: (f) => [{ p: op(f, { turn: -0.5, armL: [-170, 0], armR: [170, 0], emote: "sweat", emoteT: clamp01((f - t2) / 20) }), at: [2.15, -0.9, 0], h: H.op }],
      fx: (f, ox) => <>{at(-1.2 + 0.004 * f, 1.5, 0.72, ox, <OpenSuitcase s={1.0} open={0.25} col="#2a4a8a" />)}</> },
  ];
};

/* ================================================================== 2 ANTREAN (check-in) */
const shotsAntrean = (): Shot[] => {
  const d = D("antrean");
  const santai = EV["ant.santai"], terlalu = EV["ant.terlalu"];
  const l1 = LINES.antrean[1];
  const l2 = LINES.antrean[2];
  const t1 = Math.round(santai - 8), t2 = Math.round(terlalu - 4), t3 = Math.max(t2 + 40, l1.from - 2), t4 = Math.max(t3 + 45, l2.from - 4);
  const A = (f: number, x: Partial<BlobParams> = {}): BlobParams => ({ ...TURIS_A, ...life(f, 1), expr: f > santai ? "licik" : "senang", turn: 0.35, armR: f > santai ? [100, -60] : [15, 20],
    emote: f > santai ? "sparkle" : "none", emoteT: (f - santai) / 20, ...x });
  const B = (f: number, x: Partial<BlobParams> = {}): BlobParams => ({ ...TURIS_B, ...life(f, 2), expr: "takut", turn: 0.4, emote: "sweat", emoteT: 0.3 + ((f * 0.02) % 0.7), look: f > terlalu ? 0.8 : -0.2, ...x });
  const C = (f: number): BlobParams => ({ ...TURIS_C, ...life(f, 3), expr: "datar", turn: 0.3, armL: [-30, -80], armR: [30, 80] });
  return [
    { to: t1, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [-1.4, 1.0, 5.6], l: [-3.6, 8.5, 5.2], fov: 50, r: 0 }, b: { p: [0.9, -4.0, 2.1], l: [-1.7, 1.4, 1.2], fov: 50, r: 2 },
      actors: (f) => [{ p: A(f), at: [-1.2, 1.1, 0], h: H.a }, { p: B(f), at: [-2.3, 1.1, 0], h: H.b }, { p: C(f), at: [-3.4, 1.1, 0], h: H.c },
        { p: { ...PENUMPANG, ...life(f, 5), turn: -0.3 }, at: [1.0, 0.9, 0], h: H.nen }] },
    { to: t2, lat: "L1", preset: "siang", gaya: dof(DALAM, [-1.2, 1.1, 1.5], 1.0, 3), fg: "post", fgSide: -1, a: { p: [-0.1, -1.1, 0.85], l: [-1.45, 1.1, 1.5], fov: 42, r: -4 }, b: { p: [-0.6, -1.25, 0.9], l: [-1.45, 1.1, 1.5], fov: 42, r: -3 },
      actors: (f) => [{ p: A(f), at: [-1.2, 1.1, 0], h: H.a }, { p: B(f), at: [-2.4, 1.7, 0], h: H.b }] },
    { to: t3, lat: "L1", preset: "siang", gaya: dof(DALAM, [-2.3, 1.1, 1.6], 0.6, 4), a: { p: [-1.5, -0.9, 1.65], l: [-2.3, 1.1, 1.6], fov: 34, r: 2 }, b: { p: [-1.65, -0.55, 1.65], l: [-2.3, 1.1, 1.62], fov: 31, r: 3 },
      actors: (f) => [{ p: B(f, { squash: pop(f, terlalu), headTilt: 3 * Math.sin(f * 0.3) }), at: [-2.3, 1.1, 0], h: H.b }, { p: A(f), at: [-1.1, 1.3, 0], h: H.a }] },
    // koper berat: C mengangkat koper dari lantai ke timbangan, badan tertekan, keringat
    { to: t4, lat: "L1", preset: "siang", gaya: dof(DALAM, [-2.6, 0.3, 1.0], 1.0, 3), fg: "post", fgSide: 1, a: { p: [-0.9, -3.2, 1.1], l: [-2.5, 0.3, 1.25], fov: 50, r: 3 }, b: { p: [-1.3, -2.9, 0.95], l: [-2.5, 0.3, 1.35], fov: 48, r: 4 },
      actors: (f) => {
        const lift = easeIO(f, t3 + 6, t3 + 30);
        return [{ p: { ...TURIS_C, ...life(f, 3), expr: "meringis", turn: 0.35, armL: [-25 + 10 * lift, -10], armR: [25 - 10 * lift, 10], squash: 0.07 * lift + 0.025 * Math.sin(f * 0.9) * lift, emote: "sweat", emoteT: (f - t3) / 20 }, at: [-2.6, 0.3, 0], h: H.c },
          { p: B(f), at: [-2.0, 1.4, 0], h: H.b }];
      },
      fx: (f, ox) => { const lift = easeIO(f, t3 + 6, t3 + 30); return at(-2.6, 0.0, 0.05 + 0.45 * lift + 0.02 * Math.sin(f * 0.9) * lift, ox, <OpenSuitcase s={0.75} open={0} col="#2a4a8a" socks={0} />, [0, 0.3, 0.05 * Math.sin(f * 0.7)]); },
      overlay: (f) => <Label text="CUMA KAUS KAKI?" f={f} at={EV["ant.kaus"]} y={480} color="#fff" /> },
    // A membela diri dengan senyum sok polos, menggigil pura-pura kedinginan
    { to: d, lat: "L1", preset: "siang", gaya: dof(DALAM, [-1.2, 1.1, 1.6], 0.8, 3), a: { p: [-0.3, -0.9, 1.1], l: [-1.2, 1.1, 1.6], fov: 38, r: -3 }, b: { p: [-0.5, -0.55, 1.2], l: [-1.2, 1.1, 1.65], fov: 34, r: -4 },
      actors: (f) => {
        const din = f >= EV["ant.dingin"];
        return [{ p: A(f, { expr: din ? "senang" : "licik", viseme: talk("antrean", 2, f), armL: din ? [-40, -130] : [-15, -20], armR: din ? [40, 130] : [110, -60], squash: din ? 0.025 * Math.sin(f * 2.2) : 0, emote: din ? "sparkle" : "none", emoteT: (f - EV["ant.dingin"]) / 20 }), at: [-1.2, 1.1, 0], h: H.a },
          { p: B(f), at: [-2.2, 1.9, 0], h: H.b }];
      },
      overlay: (f) => <Label text="❄ DINGIN ❄" f={f} at={EV["ant.dingin"]} y={480} color="#7af0ff" /> },
  ];
};

/* ================================================================== 3 X-RAY (layar → Rosa memerintah → jalan ke ruang inspeksi) */
const shotsXray = (): Shot[] => {
  const d = D("xray");
  const ln1 = LINES.xray[1];
  const ln2 = LINES.xray[2];
  const t1 = Math.max(60, ln1.from - 4), t2 = Math.min(d - 40, ln2.to + 8);
  const rosa = (f: number, x: Partial<BlobParams> = {}): BlobParams => ({ ...ROSA, ...life(f, 6), expr: f > ln1.from ? "marah" : "datar", viseme: talk("xray", 1, f), turn: 0.35,
    armR: f > ln1.from + 6 ? [-120 + 8 * Math.sin(f * 0.4), 0] : [20, 30], ...x });
  const luis = (f: number, x: Partial<BlobParams> = {}): BlobParams => ({ ...LUIS, ...life(f, 7), expr: f > ln2.from ? "takut" : f > EV["xr.dibuka"] ? "kaget" : "datar", squash: pop(f, EV["xr.dibuka"]), turn: -0.35,
    viseme: talk("xray", 2, f), emote: f > ln2.from ? "question" : "none", emoteT: (f - ln2.from) / 15, headTilt: f > ln2.from ? 8 : 0, ...x });
  return [
    { to: t1, lat: "L2", preset: "tegang", gaya: TEGANG, a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, flat: (f) => <XrayScreen f={f} len={t1} />,
      overlay: (f) => <Label text="RATUSAN?!" f={f} at={EV["xr.ratusan"]} y={1560} color="#ff8a3a" /> },
    { to: t2, lat: "L2", preset: "tegang", gaya: dof(TEGANG, [1.4, -0.9, 1.6], 1.2, 3), pts: [[2.2, -0.3, 1.4, 6]], a: { p: [3.2, -4.4, 1.75], l: [1.3, -0.4, 1.4], fov: 50, r: 3 }, b: { p: [2.9, -4.0, 1.75], l: [1.3, -0.4, 1.45], fov: 48, r: 4 },
      actors: (f) => [{ p: rosa(f), at: [0.7, -0.6, 0], h: H.rosa }, { p: luis(f, { turn: -0.5 }), at: [1.9, -0.2, 0], h: H.luis }, { p: { ...OPERATOR, ...life(f, 4), expr: "takut", turn: -0.4 }, at: [2.5, 0.4, 0], h: H.op }] },
    { to: d, lat: "L2", preset: "tegang", gaya: TEGANG, fg: "edge", fgSide: 1, a: { p: [0.6, -4.9, 1.25], l: [-0.1, -0.8, 1.15], fov: 44, r: 0 }, b: { p: [-0.6, -4.9, 1.25], l: [-1.3, -0.8, 1.15], fov: 44, r: 0 },
      actors: (f) => {
        const r = travel(f, t2, d + 10, [0.4, -0.6], [-2.3, -0.6], ROSA, H.rosa);
        const l = travel(f, t2 + 6, d + 16, [1.5, -1.1], [-1.4, -1.1], LUIS, H.luis);
        return [{ p: { ...ROSA, ...gaitWalk(r.phase, r.amp), expr: "licik", blink: blinkAt(f, 2) }, at: [r.pos[0], r.pos[1], 0], h: H.rosa, flip: true },
          { p: { ...LUIS, ...gaitWalk(l.phase, l.amp), expr: "marah", blink: blinkAt(f, 3) }, at: [l.pos[0], l.pos[1], 0], h: H.luis, flip: true }];
      } },
  ];
};

/* ================================================================== 4 INSPEKSI (buka koper → insert kaus kaki → reaksi) */
const shotsInspeksi = (): Shot[] => {
  const d = D("inspeksi");
  const berbulu = EV["ins.berbulu"];
  const l1 = LINES.inspeksi[1];
  const l2 = LINES.inspeksi[2], l3 = LINES.inspeksi[3];
  const t1 = Math.round(Math.max(30, LINES.inspeksi[0].from + 2)), t2 = Math.max(t1 + 30, berbulu + 4), t3 = Math.max(t2 + 28, l1.from + 6), t4 = Math.max(t3 + 40, l2.from - 4), t5 = Math.max(t4 + 30, l3.from - 3);
  const open = (f: number) => 0.15 + 0.75 * easeIO(f, 4, t1 - 4);
  return [
    { to: t1, lat: "L3", preset: "tegang", gaya: dof(TEGANG, [-0.4, 1.8, 1.2], 1.2, 4), pts: PTS_INS, a: { p: [2.9, -2.9, 2.0], l: [-0.4, 1.7, 1.35], fov: 44, r: 2 }, b: { p: [2.5, -2.3, 1.95], l: [-0.4, 1.7, 1.35], fov: 41, r: 2 },
      actors: (f) => [{ p: { ...TURIS_A, view: "back" }, at: [2.15, -1.2, 0], h: H.a },
        { p: { ...ROSA_G, ...life(f, 6), expr: "licik", turn: 0.2, armL: [-40 - 30 * open(f), -60], armR: [40 + 30 * open(f), 60] }, at: [-0.6, 1.75, 0], h: H.rosa },
        { p: { ...LUIS, ...life(f, 7), turn: -0.3, expr: "datar" }, at: [-1.6, 2.4, 0], h: H.luis }],
      fx: (f, ox) => at(0.35, 1.2, 0.91, ox, <OpenSuitcase s={0.8} open={open(f)} />) },
    { to: t2, lat: "L3", preset: "tegang", gaya: TEGANG, a: { p: [0, 0, 1], l: [0, 1, 1], fov: 50 }, b: { p: [0, 0, 1], l: [0, 1, 1], fov: 50 }, flat: (f) => <SockInsert f={f} len={t2 - t1} /> },
    { to: t3, lat: "L3", preset: "tegang", gaya: dof(TEGANG, [-0.45, 1.95, 1.75], 0.6, 4), pts: PTS_INS, a: { p: [-0.1, -0.5, 1.75], l: [-0.45, 1.95, 1.7], fov: 36, r: -2 }, b: { p: [-0.2, -0.15, 1.75], l: [-0.45, 1.95, 1.72], fov: 33, r: -4 },
      actors: (f) => [{ p: { ...ROSA_G, ...life(f, 6), expr: "meringis", viseme: talk("inspeksi", 0, f), turn: 0.15, emote: "question", emoteT: (f - t2) / 15, headTilt: -6, squash: pop(f, t2 + 2) }, at: [-0.45, 1.95, 0], h: H.rosa }] },
    // koper penuh kaus kaki yang semuanya menggeliat (sudut tinggi, crane turun)
    { to: t4, lat: "L3", preset: "tegang", gaya: dof(TEGANG, [0.35, 1.2, 1.0], 0.6, 4), pts: PTS_INS, a: { p: [0.6, 0.2, 2.6], l: [0.35, 1.25, 0.95], fov: 40, r: -2 }, b: { p: [0.5, 0.45, 2.15], l: [0.35, 1.25, 0.95], fov: 38, r: -4 },
      fx: (f, ox) => <>{at(0.35, 1.2, 0.91, ox, <OpenSuitcase s={0.8} open={0.95} />)}
        {Array.from({ length: 6 }).map((_, i) => at(0.05 + (i % 3) * 0.3, 1.05 + Math.floor(i / 3) * 0.28, 1.02, ox, <Sock s={0.7} wiggle={0.5 * Math.sin(f * 0.6 + i * 1.3)} />, [Math.PI / 2, 0, 0.3 * Math.sin(f * 0.4 + i)]))}</>,
      overlay: (f) => <Label text="PENUMPANG GELAP" f={f} at={EV["ins.penumpang"]} y={440} color="#ff8a3a" /> },
    // serah kaus kaki: Rosa menjulurkan (tampak samping), Luis condong menjauh
    { to: t5, lat: "L3", preset: "tegang", gaya: dof(TEGANG, [-0.6, -0.8, 1.4], 1.2, 3), pts: PTS_INS, a: { p: [-0.7, -5.6, 1.5], l: [-0.4, -0.7, 1.25], fov: 46, r: 2 }, b: { p: [-0.45, -5.2, 1.5], l: [-0.4, -0.7, 1.3], fov: 45, r: 3 },
      actors: (f) => {
        const reach = easeIO(f, t4 + 4, t4 + 20);
        return [{ p: { ...ROSA_G, ...life(f, 6), view: "side", expr: "licik", viseme: talk("inspeksi", 2, f), armR: [30 + 55 * reach, 0], armL: [20, 20] }, at: [-1.05, -0.8, 0], h: H.rosa,
            item: { node: <Sock s={0.9} wiggle={0.5 * Math.sin(f * 0.7)} />, hand: "R", s: 1.8, rot: [0, 0, Math.PI / 2] } },
          { p: { ...LUIS, ...life(f, 7), turn: -0.45, expr: "takut", pitch: -8 * reach, emote: "sweat", emoteT: (f - t4) / 25 }, at: [0.3, -0.6, 0], h: H.luis }];
      } },
    // Luis close-up: "Kenapa harus saya?!" — mundur kaget, kamera push-in cepat
    { to: d, lat: "L3", preset: "tegang", gaya: dof(TEGANG, [0.25, -0.8, 1.6], 0.6, 4), pts: PTS_INS, a: { p: [0.8, -3.1, 1.6], l: [0.25, -0.8, 1.5], fov: 40, r: 3 }, b: { p: [0.7, -2.75, 1.6], l: [0.25, -0.8, 1.52], fov: 36, r: 5 },
      actors: (f) => [{ p: { ...LUIS, turn: -0.3, expr: "takut", viseme: talk("inspeksi", 3, f), squash: pop(f, t5 + 2), armL: [-150, 0], armR: [150, 0], emote: "exclaim", emoteT: (f - t5) / 15, headTilt: -8 }, at: [0.25, -0.8, 0], h: H.luis }],
      overlay: (f) => <Label text="KENAPA SAYA?!" f={f} at={EV["ins.saya"]} y={460} /> },
  ];
};

/* ================================================================== 5 LEDAKAN (penampang → kekacauan → makro lantai) */
const shotsLedakan = (): Shot[] => {
  const d = D("ledakan");
  const lN = LINES.ledakan[1], l1 = LINES.ledakan[2], celana = EV["led.celana"];
  const t1 = Math.max(40, EV["led.ribu"] + 6), tK = Math.max(t1 + 40, lN.from + 20), t2 = Math.max(tK + 40, l1.from - 2), t3 = Math.max(t2 + 30, celana + 6);
  const swarm = (f: number, ox: number) => <>{Array.from({ length: 22 }).map((_, i) => at(-2.0 + ((i * 1.37 + f * 0.01 * ((i % 3) - 1)) % 4.0), 0.95, 0.6 + ((i * 0.53) % 2.2), ox,
    <Tarantula s={2.0} walk={i * 0.3 + f * 0.1} col={["#4a3222", "#2a2420", "#6a3a2a", "#3a3a5a"][i % 4]} />, [Math.PI / 2 - 0.3, (i * 0.9) % 6.2, 0]))}</>;
  return [
    { to: t1, lat: "L4", preset: "akrab", gaya: DALAM, a: { p: [0.6, -9.5, 1.3], l: [0.2, 1.5, 1.3], fov: 50 }, b: { p: [0.5, -7.6, 3.2], l: [0.2, 1.5, 1.5], fov: 48 },
      actors: (f) => [{ p: { ...ROSA_G, expr: "kaget", mouthOpen: 1, turn: -0.5, squash: pop(f, 8) }, at: [1.05, -2.4, 0], h: H.rosa }], fx: swarm,
      overlay: (f) => <Label text="3.000+" f={f} at={EV["led.ribu"]} y={420} size={150} /> },
    { to: tK, lat: "L3", preset: "tegang", gaya: TEGANG, shake: 1, pts: PTS_INS, a: { p: [2.4, -2.8, 1.45], l: [-0.3, 0.6, 1.2], fov: 50, r: 8 }, b: { p: [2.5, -2.6, 1.45], l: [0.9, 0.4, 1.3], fov: 46, r: -6 },
      actors: (f) => {
        const j = jumpArc(f, t1 + 4, 20);
        return [{ p: { ...ROSA_G, ...mixPose({}, bJump(), j.up > 0.05 ? 1 : 0), bob: 220 * j.up, squash: j.squash, ground: true, expr: "kaget", mouthOpen: 1, emote: "exclaim", emoteT: 0.5 }, at: [-0.4, -0.3, 0], h: H.rosa },
          { p: { ...LUIS, expr: "takut", turn: -0.5, armL: [-150 + 15 * Math.sin(f), 0], armR: [150, 0], emote: "sweat", emoteT: 0.6, squash: 0.03 * Math.sin(f * 1.3) }, at: [1.2, -0.1, 0], h: H.luis }];
      },
      fx: (f, ox) => <>{at(0, 1.2, 0.91, ox, <OpenSuitcase s={1.0} open={1} />, [0, 0.2, 0])}{at(0, 1.2, 0.95, ox, <Swarm n={26} k={clamp01((f - t1) / 30)} radius={1.1} t={f * 0.02} s={1.3} />)}
        {at(0, 0.6, 0.0, ox, <Swarm n={18} k={clamp01((f - t1 - 8) / 30)} radius={1.8} t={f * 0.02 + 0.3} seed={4} s={1.3} />)}</> },
    // "kebun binatang": sudut tinggi lebar, tarantula di mana-mana, crane naik pelan
    { to: t2, lat: "L3", preset: "tegang", gaya: TEGANG, shake: 0.4, pts: PTS_INS, a: { p: [3.2, -3.6, 3.4], l: [0.0, 0.8, 0.6], fov: 52, r: -4 }, b: { p: [3.6, -4.2, 4.0], l: [0.0, 0.8, 0.5], fov: 54, r: -6 },
      actors: (f) => [{ p: { ...ROSA_G, expr: "kaget", mouthOpen: 0.8, turn: 0.3, armL: [-150, 0], armR: [150, 0], squash: 0.03 * Math.sin(f * 1.4) }, at: [-0.9, -0.4, 0], h: H.rosa },
        { p: { ...LUIS, expr: "takut", turn: -0.4, emote: "sweat", emoteT: 0.6, armL: [-150, 0], armR: [150, 0], squash: 0.03 * Math.sin(f * 1.3 + 1) }, at: [1.4, -0.2, 0], h: H.luis },
        { p: { ...OPERATOR, expr: "takut", turn: 0.3, ...bJump(), bob: 60 + 40 * Math.abs(Math.sin(f * 0.25)) }, at: [2.2, 1.6, 0], h: H.op }],
      fx: (f, ox) => <>{at(0, 1.2, 0.91, ox, <OpenSuitcase s={1.0} open={1} />, [0, 0.2, 0])}{at(0, 1.2, 0.95, ox, <Swarm n={24} k={1} radius={1.2} t={f * 0.02} s={1.3} />)}
        {at(0, 0.4, 0.0, ox, <Swarm n={30} k={1} radius={2.6} t={f * 0.02 + 0.3} seed={4} s={1.3} />)}{at(-1.5, 2.0, 0.0, ox, <Swarm n={14} k={1} radius={1.2} t={f * 0.03} seed={7} s={1.3} />)}</>,
      overlay: (f) => <Label text="KEBUN BINATANG!" f={f} at={EV["led.kebun"]} y={440} color="#7ae08a" /> },
    { to: t3, lat: "L3", preset: "tegang", gaya: dof(TEGANG, [0.5, -0.5, 0.05], 0.4, 5), pts: PTS_INS, a: { p: [0.65, -1.4, 0.2], l: [0.9, 1.6, 1.0], fov: 56, r: -3 }, b: { p: [0.6, -1.8, 0.22], l: [0.9, 1.6, 1.05], fov: 56, r: -3 },
      actors: (f) => [{ p: { ...LUIS, expr: "takut", turn: -0.3, emote: "sweat", emoteT: 0.6, squash: 0.03 * Math.sin(f * 1.3) }, at: [1.3, 1.6, 0], h: H.luis }],
      fx: (f, ox) => at(0.5 + 0.012 * (f - t2), -0.5 + 0.03 * (f - t2), 0.0, ox, <Tarantula s={1.6} walk={f * 0.12} />, [0, -Math.PI / 2 + 0.4, 0]) },
    // Luis melompat-lompat memegangi celana (sudut rendah, kamera bergoyang)
    { to: d, lat: "L3", preset: "tegang", gaya: TEGANG, shake: 0.8, pts: PTS_INS, a: { p: [2.4, -3.6, 0.7], l: [1.2, -0.7, 1.4], fov: 50, r: -5 }, b: { p: [2.6, -3.9, 0.8], l: [1.2, -0.7, 1.5], fov: 52, r: 4 },
      actors: (f) => {
        const j1 = jumpArc(f, t3 + 2, 14), j2 = jumpArc(f, t3 + 20, 14);
        const up = Math.max(j1.up, j2.up);
        return [{ p: { ...LUIS, expr: "kaget", mouthOpen: 1, armL: [-30, -110], armR: [30, 110], legL: [-25, 20 * up], legR: [25, -20 * up], ground: true, bob: 200 * up, squash: j1.squash + j2.squash, emote: "sweat", emoteT: 0.6 }, at: [1.4, -0.7, 0], h: H.luis },
          { p: { ...ROSA_G, expr: "meringis", turn: 0.4, viseme: talk("ledakan", 2, f), armR: [-120, 0] }, at: [0.1, 0.1, 0], h: H.rosa }];
      },
      fx: (f, ox) => at(0, 1.2, 0.95, ox, <Swarm n={20} k={1} radius={1.3} t={f * 0.02} s={1.3} />),
      overlay: (f) => <Label text="CELANA?!" f={f} at={celana} y={460} /> },
  ];
};

/* ================================================================== 6 TANGKAP (Luis berkuasa → OTS tersangka → nenek pingsan) */
const shotsTangkap = (): Shot[] => {
  const d = D("tangkap");
  const ln1 = LINES.tangkap[1];
  const ln2 = LINES.tangkap[2];
  const t1 = Math.max(55, LINES.tangkap[0].to + 6), t2 = Math.max(t1 + 45, EV["tk.satwa"] - 4), t3 = Math.max(t2 + 30, ln2.from - 4);
  const ikut = EV["tk.ikut"];
  const cuffs = (f: number) => easeIO(f, t1 + 4, t1 + 24);
  const sus = (f: number): Actor[] => [
    { p: { ...TURIS_A, ...life(f, 1), expr: "meringis", turn: 0.2, emote: "sweat", emoteT: 0.5, armL: [-120 + 100 * cuffs(f), 0], armR: [120 - 100 * cuffs(f), 0] }, at: [-1.0, 2.0, 0], h: H.a },
    { p: { ...TURIS_B, ...life(f, 2), expr: "takut", turn: 0.2, emote: "sweat", emoteT: 0.7 }, at: [-2.0, 2.4, 0], h: H.b },
    { p: { ...TURIS_C, ...life(f, 3), expr: f > ln1.from ? "marah" : "datar", turn: 0.2 }, at: [-0.1, 2.6, 0], h: H.c },
  ];
  return [
    { to: t1, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [0.7, 0.1, 0.45], l: [0.0, 1.6, 1.5], fov: 54, r: 4 }, b: { p: [0.6, 0.3, 0.55], l: [0.0, 1.6, 1.8], fov: 50, r: 3 },
      actors: (f) => [{ p: { ...LUIS, ...life(f, 7), expr: "marah", viseme: talk("tangkap", 0, f), armR: f > ikut - 4 ? [-130, 0] : [30, 20], emote: f > ikut ? "anger" : "none", emoteT: (f - ikut) / 15, squash: pop(f, ikut) }, at: [0.0, 1.6, 0], h: H.luis },
        { p: { ...TURIS_A, ...life(f, 1), expr: "meringis", turn: 0.4, emote: "sweat", emoteT: 0.5 }, at: [-1.4, 2.2, 0], h: H.a }] },
    { to: t2, lat: "L1", preset: "siang", gaya: dof(DALAM, [-1.4, 2.1, 1.4], 1.4, 3), a: { p: [2.0, -1.9, 2.3], l: [-1.0, 2.2, 1.2], fov: 46 }, b: { p: [1.4, -2.1, 2.3], l: [-1.1, 2.2, 1.2], fov: 46 },
      actors: (f) => [{ p: { ...LUIS, view: "back" }, at: [1.05, 0.0, 0], h: H.luis }, ...sus(f)],
      overlay: (f) => <Label text="DIDUGA" f={f} at={EV["tk.diduga"]} y={480} color="#ff5a4a" /> },
    { to: t3, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [2.6, -1.6, 3.6], l: [1.0, 1.0, 0.5], fov: 46, r: -3 }, b: { p: [2.2, -1.0, 2.8], l: [1.0, 1.0, 0.6], fov: 44, r: -3 },
      actors: (f) => {
        const k = easeIO(f, t2 + 6, t2 + 26);
        return [{ p: { ...PENUMPANG, ...mixPose({}, bSitFront(), k), expr: "kaget", mouthOpen: 1, emote: k > 0.5 ? "dizzy" : "exclaim", emoteT: (f - t2) / 20, headTilt: 14 * k + 4 * Math.sin(f * 0.3) * k, squash: pop(f, t2 + 6) }, at: [1.0, 0.9, 0], h: H.nen }];
      } },
    // A protes, diborgol, menunjuk kaus kakinya sendiri (close-up, kamera miring pelan)
    { to: d, lat: "L1", preset: "siang", gaya: dof(DALAM, [-1.0, 2.0, 1.6], 0.7, 4), a: { p: [-0.2, -0.1, 1.55], l: [-1.0, 2.0, 1.55], fov: 36, r: 3 }, b: { p: [-0.35, 0.25, 1.6], l: [-1.0, 2.0, 1.6], fov: 32, r: 6 },
      actors: (f) => [{ p: { ...TURIS_A, ...life(f, 1), expr: f > EV["tk.sendiri"] ? "senang" : "meringis", viseme: talk("tangkap", 2, f), turn: 0.3, emote: "sweat", emoteT: 0.5,
          armL: [-20, -20], armR: [20 + 25 * Math.sin(f * 0.5), -10], squash: pop(f, EV["tk.bukan"]) }, at: [-1.0, 2.0, 0], h: H.a },
        { p: { ...TURIS_C, ...life(f, 3), expr: "marah", turn: 0.2 }, at: [-0.1, 2.8, 0], h: H.c }],
      overlay: (f) => <Label text="IKUT SENDIRI?" f={f} at={EV["tk.sendiri"]} y={460} color="#fff" /> },
  ];
};

/* ================================================================== 7 TWIST + LOOP (gerbang → kembali ke rol X-ray) */
const shotsTwist = (): Shot[] => {
  const d = D("twist");
  const l1 = LINES.twist[1];
  const t0 = Math.max(70, l1.from - 4), t1 = Math.round(t0 + (d - t0) * 0.7);
  return [
    // menghitung 3.000 laba-laba satu per satu: Rosa memasukkan ke kotak, Luis mencatat, angka berjalan
    { to: t0, lat: "L3", preset: "akrab", gaya: dof(DALAM, [-0.3, 1.3, 1.3], 1.2, 3), pts: PTS_INS, a: { p: [1.0, -2.6, 1.55], l: [0.0, 1.6, 1.4], fov: 48, r: 2 }, b: { p: [0.7, -2.2, 1.5], l: [0.0, 1.6, 1.4], fov: 46, r: 3 },
      actors: (f) => {
        const ph = (f % 18) / 18;
        return [{ p: { ...ROSA_G, ...life(f, 6), expr: "datar", turn: 0.3, armR: [40 + 60 * Math.sin(ph * Math.PI), 20], blink: blinkAt(f, 2) }, at: [-0.6, 1.8, 0], h: H.rosa,
            item: { node: <Tarantula s={0.8} walk={f * 0.2} />, hand: "R", s: 0.6 } },
          { p: { ...LUIS, ...life(f, 7), expr: "meringis", turn: -0.4, armL: [-60, -90], armR: [50 + 10 * Math.sin(f * 0.9), 80], emote: "sweat", emoteT: 0.5 }, at: [0.6, 2.3, 0], h: H.luis }];
      },
      fx: (f, ox) => <>{at(0.35, 1.2, 0.91, ox, <OpenSuitcase s={0.8} open={0.95} />)}{Array.from({ length: 8 }).map((_, i) => at(-0.6 + (i % 4) * 0.35, 1.0 + Math.floor(i / 4) * 0.3, 0.93, ox, <Tarantula s={0.8} walk={f * 0.1 + i} />, [0, i, 0]))}</>,
      overlay: (f) => {
        const n = Math.min(3000, Math.floor(1 + Math.pow(Math.max(0, f - EV["tw.hitung"]) / 1.6, 2.0)));
        return f >= EV["tw.hitung"] ? <div style={{ position: "absolute", top: 400, left: 0, right: 0, textAlign: "center", fontFamily: "Anton, Impact, sans-serif", fontSize: 130, color: "#ffd23f", WebkitTextStroke: "9px #241726", paintOrder: "stroke fill" }}>{n.toLocaleString("id-ID")}</div> : null;
      } },
    { to: t1, lat: "L5", preset: "siang", gaya: dof(DALAM, [0, 0.2, 0.05], 0.6, 4), a: { p: [0.15, -0.9, 0.22], l: [0.0, 6.0, 1.2], fov: 50, r: -3 }, b: { p: [0.15, -1.3, 0.2], l: [0.0, 6.0, 1.3], fov: 52, r: -3 },
      actors: (f) => {
        const r = travel(f, t0, t1, [1.6, 3.4], [1.9, 8.0], ROSA, H.rosa);
        return [{ p: { ...ROSA, ...gaitFront(r.phase, r.amp, true) }, at: [r.pos[0], r.pos[1], 0], h: H.rosa }];
      },
      fx: (f, ox) => at(0.0, 0.6 - 0.006 * (f - t0), 0.0, ox, <Tarantula s={3.0} walk={f * 0.12} />, [0, -Math.PI / 2, 0]),
      overlay: (f) => <Label text="SPESIES BARU?" f={f} at={EV["tw.belum"]} y={420} color="#7af0ff" /> },
    // loop: kembali ke makro rol X-ray seperti frame pertama, kaus kaki mulai menggeliat lagi
    { to: d, lat: "L2", preset: "tegang", gaya: dof(TEGANG, [-3.6, 1.5, 0.9], 0.7, 4), a: { p: [-5.6, 1.42, 1.0], l: [-3.4, 1.5, 0.92], fov: 35, r: -2 }, b: { p: [-5.3, 1.42, 0.98], l: [-3.4, 1.5, 0.92], fov: 34, r: -3 },
      fx: (f, ox) => <>{at(-3.6, 1.5, 0.72, ox, <OpenSuitcase s={1.0} open={0.25} col="#2a4a8a" />, [0, 0.2, 0])}{at(-3.65, 1.45, 0.95, ox, <Sock s={1.2} wiggle={0.4 * Math.sin(f * 0.5)} />, [0, 0.5, 0.3])}</>,
      overlay: (f) => (f > t1 ? <div style={{ position: "absolute", bottom: 130, left: 40, right: 40, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 30, color: "#fff", opacity: 0.9, textShadow: "0 2px 6px #000" }}>Berdasarkan berita (Lima, Nov 2026) · tokoh fiktif · tersangka belum tentu bersalah</div> : null) },
  ];
};

const mk = (fn: () => Shot[]): React.FC => () => <SceneRunner shots={fn()} />;
export const TA_SCENES: Record<Sc, React.FC> = {
  hook: mk(shotsHook), antrean: mk(shotsAntrean), xray: mk(shotsXray), inspeksi: mk(shotsInspeksi), ledakan: mk(shotsLedakan), tangkap: mk(shotsTangkap), twist: mk(shotsTwist),
};
void BlobInHand;

/* caption 1-2 kata; Ara (Rosa) merah muda */
export const TaCaptions: React.FC = () => {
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
