/** Adegan "Lomba Punya Anak" (Stork Derby, Toronto 1926-1936, ±58 dtk). Mesin SceneRunner seperti scenesTarantula;
 *  kamera & tata letak mengikuti StoryboardStork (disetujui user). Batas shot dihitung dari timing suara. */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import timing from "./stork_timing.json";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust } from "./cinePost";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, BlobInHand, bJump, bWalkSide } from "./three/blobKit";
import { easeIO, clamp01, life, pop, jumpArc, visemeAt, ease, gaitWalk } from "./three/blobMotion";
import { Baby, BabyUp, CertStack, Gavel, Pram, Scroll } from "./three/objectsStork";
import { MILLAR, NOTARIS, PRIA_1, PRIA_2, PRIA_3, IBU_1, IBU_2, IBU_3, IBU_4, BU_SARI, HAKIM, ANAK_A, ANAK_B, ANAK_C } from "./SheetStork";

type V3 = [number, number, number];
const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Kantor", L2: "L2_Jalan", L3: "L3_Rumah", L4: "L4_Sidang", L5: "L5_Makam" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

type Sc = "hook" | "wasiat" | "lomba" | "sidang" | "hasil" | "twist";
export const ST_ORDER = timing.order as Sc[];
export const TOTAL_FRAMES_STORK = timing.totalFrames as number;
const SCN = timing.scenes as Record<string, { startFrame: number; durationInFrames: number }>;
const LINES = timing.lines as unknown as Record<string, { from: number; to: number; voice: string; words: { w: string; from: number; to: number }[] }[]>;
const EV = timing.events as Record<string, number>;
const D = (s: Sc) => SCN[s].durationInFrames;
const talk = (s: Sc, li: number, f: number) => visemeAt(f, LINES[s][li]?.words ?? []);

const DALAM: CineLook = { exposure: 1.0, env: 0.7, ao: 3.0, aoRadius: 1.0, bloom: 0.5 };
const HANGAT: CineLook = { exposure: 1.0, env: 0.6, ao: 3.0, aoRadius: 1.0, bloom: 0.6 };
const TEGANG: CineLook = { exposure: 0.95, env: 0.5, ao: 3.2, aoRadius: 0.9, bloom: 0.6 };
const dof = (g: CineLook, f: V3, range = 0.8, blur = 3): CineLook => ({ ...g, dof: { focus: f, range, blur } });
const USE_LM = true; // bake selesai
const LM_I: Record<Lat, number> = { L1: 1.5, L2: 1.5, L3: 1.4, L4: 1.4, L5: 1.5 };
const H = { millar: 2.3, notaris: 2.3, p1: 2.3, p2: 2.4, p3: 2.2, ibu1: 2.3, ibu2: 2.2, ibu3: 2.4, ibu4: 2.0, sari: 2.2, hakim: 2.4, anak: 1.5 };

type Item = { node: React.ReactNode; hand?: "L" | "R" | "both"; s?: number; rot?: V3; off?: V3 };
type Actor = { p: BlobParams; at: V3; h: number; flip?: boolean; item?: Item };
type CamK = { p: V3; l: V3; fov: number; r?: number };
type Fx = (f: number, ox: number) => React.ReactNode;
type Shot = {
  to: number; lat: Lat; a: CamK; b: CamK; preset: keyof typeof LIGHT_PRESETS; gaya: CineLook; shake?: (f: number) => number;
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
  const sh = s.shake?.(f) ?? 0;
  const jit = (n: number) => sh * (Math.sin(f * 1.7 + n) * 0.6 + Math.sin(f * 3.1 + n * 2) * 0.4);
  const c = { p: lerp3(s.a.p, s.b.p, k), l: lerp3(s.a.l, s.b.l, k), fov: lerp(s.a.fov, s.b.fov, k), r: lerp(s.a.r ?? 0, s.b.r ?? 0, k) };
  const cam: Cam = { pos: bl(c.p[0] + jit(1) * 0.03, c.p[1], c.p[2] + jit(2) * 0.03, ox), look: bl(c.l[0], c.l[1], c.l[2], ox), fov: c.fov, roll: c.r + jit(3) * 1.5 };
  const card = cineCard(cam, LIGHT_PRESETS[s.preset]);
  const pts: PL[] = (s.pts ?? []).map(([x, y, z, it]) => ({ p: bl(x, y, z, ox), i: it }));
  const actors = s.actors?.(f) ?? [];
  const g = s.gaya;
  return (
    <AbsoluteFill>
      <CineStage key={i} cam={cam} glb="models/stork.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(c.l[0], c.l[1], 0, ox)} preset={s.preset} pts={pts}
        interior={s.lat !== "L2" && s.lat !== "L5"}
        lightmaps={USE_LM ? [{ prefix: NODE[s.lat], url: `models/stork_lm_${s.lat}.png`, intensity: LM_I[s.lat] }] : []} hemiScale={0.55}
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
export const ST_JUDUL = ["WASIAT GILA:", "LOMBA PUNYA ANAK 👶"];
const INK = "#241726";
const TitleHook: React.FC<{ f: number; to: number }> = ({ f, to }) => {
  if (f > to) return null;
  const s = spring({ frame: f + 6, fps: 30, config: { damping: 10, stiffness: 200 } });
  const o = interpolate(f, [to - 8, to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 260, left: 30, right: 30, textAlign: "center", opacity: o, transform: `scale(${0.8 + 0.2 * s}) rotate(${-3 + 3 * s}deg)` }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 118, lineHeight: 1.0, color: "#fff", WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke fill", textShadow: "0 12px 0 rgba(36,23,38,0.6)" }}>{ST_JUDUL[0]}</div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 92, lineHeight: 1.05, color: "#ffd23f", WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(36,23,38,0.6)" }}>{ST_JUDUL[1]}</div>
    </div>
  );
};
const Label: React.FC<{ text: string; f: number; at: number; y?: number; color?: string; rot?: number; size?: number; dur?: number }> = ({ text, f, at: a0, y = 520, color = "#ffd23f", rot = -4, size = 84, dur = 42 }) => {
  if (f < a0 || f > a0 + dur) return null;
  const s = spring({ frame: f - a0, fps: 30, config: { damping: 9, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: y, textAlign: "center", transform: `scale(${s}) rotate(${rot}deg)` }}>
      <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, color, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill" }}>{text}</span>
    </div>
  );
};
const BigText: React.FC<{ t: string; y: number; c?: string; s?: number; r?: number }> = ({ t, y, c = "#ffd23f", s = 110, r = -3 }) => (
  <div style={{ position: "absolute", left: 30, right: 30, top: y, textAlign: "center", transform: `rotate(${r}deg)` }}>
    <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: s, color: c, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill" }}>{t}</span>
  </div>
);
const KalenderInsert: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const n = Math.floor(120 * easeIO(f, 4, len * 0.85));
  const zoom = 1 + 0.06 * clamp01(f / len);
  return (
    <AbsoluteFill style={{ background: "#d8c8a0" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${zoom})` }}>
        <rect x="90" y="330" width="900" height="1180" rx="26" fill="#f4eee0" stroke={INK} strokeWidth="10" />
        <rect x="90" y="330" width="900" height="170" rx="26" fill="#b8302a" stroke={INK} strokeWidth="10" />
        <text x="540" y="450" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="110" fill="#fff" stroke={INK} strokeWidth="8" paintOrder="stroke">1926 → 1936</text>
        {Array.from({ length: 120 }).map((_, i) => {
          const x = 130 + (i % 12) * 72, y = 540 + Math.floor(i / 12) * 92;
          return (
            <g key={i}>
              <rect x={x} y={y} width="62" height="80" fill="none" stroke="#8a7a6a" strokeWidth="3" />
              {i < n && <><line x1={x + 6} y1={y + 6} x2={x + 56} y2={y + 74} stroke="#b8302a" strokeWidth="7" /><line x1={x + 56} y1={y + 6} x2={x + 6} y2={y + 74} stroke="#b8302a" strokeWidth="7" /></>}
            </g>
          );
        })}
      </svg>
      <BigText t="10 TAHUN" y={1560} />
    </AbsoluteFill>
  );
};
const SegelInsert: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const k = easeIO(f, len * 0.35, len * 0.6);
  return (
    <AbsoluteFill style={{ background: "#5a3a22" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${1 + 0.05 * clamp01(f / len)})` }}>
        <rect x="140" y="420" width="800" height="1060" rx="14" fill="#efe3c0" stroke={INK} strokeWidth="10" />
        <text x="540" y="580" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="900" fontSize="80" fill="#2a1a10">WASIAT</text>
        {Array.from({ length: 11 }).map((_, i) => <line key={i} x1="220" y1={680 + i * 56} x2={860 - (i % 3) * 70} y2={680 + i * 56} stroke="#4a3a2a" strokeWidth="5" />)}
        {k < 0.5 ? <g transform={`translate(${540 + 10 * Math.sin(f * 1.7) * k} 1260)`}><circle r="110" fill="#9a1c20" stroke={INK} strokeWidth="9" /><text y="22" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="900" fontSize="64" fill="#e8c8a0">CVM</text></g> : (
          <g>
            {[[-90, -40], [60, -70], [100, 40], [-30, 80], [-110, 30]].map(([dx, dy], i) => <circle key={i} cx={540 + dx * (1 + k)} cy={1260 + dy * (1 + k)} r={34 - 4 * i} fill="#9a1c20" stroke={INK} strokeWidth="6" />)}
          </g>
        )}
      </svg>
      <BigText t={k > 0.5 ? "KRAK!" : "SEGEL"} y={1550} s={120} />
    </AbsoluteFill>
  );
};
const KudaInsert: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const x = easeIO(f, len * 0.5, len * 0.8);
  return (
    <AbsoluteFill style={{ background: "#c8d8a8" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${1 + 0.05 * clamp01(f / len)})` }}>
        <rect x="190" y="520" width="700" height="820" rx="40" fill="#f6f0dc" stroke={INK} strokeWidth="12" />
        <g stroke={INK} strokeWidth="9" fill="#8a5a32" strokeLinecap="round" strokeLinejoin="round" transform={`translate(0 ${4 * Math.sin(f * 0.5)})`}>
          <ellipse cx="520" cy="900" rx="210" ry="110" />
          <path d="M 640 840 q 90 -100 150 -40 q 20 60 -70 110 z" />
          <path d="M 360 980 l -20 190 M 450 1000 l -10 190 M 600 1000 l 10 190 M 690 980 l 20 190" fill="none" />
          <circle cx="740" cy="830" r="9" fill={INK} />
        </g>
        <text x="540" y="1220" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="90" fill="#2a1a10">PACUAN KUDA</text>
        <g stroke="#d03030" strokeWidth="38" strokeLinecap="round" opacity={x}><line x1="230" y1="560" x2={230 + 620 * x} y2={560 + 740 * x} /><line x1="850" y1="560" x2={850 - 620 * x} y2={560 + 740 * x} /></g>
      </svg>
      <BigText t={x > 0.9 ? "NO WAY!" : "3 PEMBENCI KUDA"} y={1440} s={x > 0.9 ? 130 : 96} />
    </AbsoluteFill>
  );
};
const StempelInsert: React.FC<{ f: number; len: number; hit: number[] }> = ({ f, len, hit }) => (
  <AbsoluteFill style={{ background: "#cdbf9a" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${1 + 0.04 * clamp01(f / len)})` }}>
      {[0, 1, 2].map((i) => {
        const st = hit[i] !== undefined ? clamp01((f - hit[i]) / 4) : 0;
        return (
          <g key={i} transform={`rotate(${[-4, 3, -2][i]} 540 ${620 + i * 420})`}>
            <rect x="190" y={440 + i * 420} width="700" height="360" fill="#f2ecdc" stroke={INK} strokeWidth="8" />
            <text x="540" y={540 + i * 420} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="900" fontSize="54" fill="#2a1a10">AKTA KELAHIRAN</text>
            {Array.from({ length: 4 }).map((_, k) => <line key={k} x1="250" y1={590 + i * 420 + k * 42} x2="830" y2={590 + i * 420 + k * 42} stroke="#6a6458" strokeWidth="4" />)}
            {st > 0 && i < 3 && <text x="540" y={760 + i * 420} textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={130 + (1 - st) * 80} fill="#c8302a" stroke="#8a1a1a" strokeWidth="4" opacity={st} transform={`rotate(-12 540 ${730 + i * 420})`}>DITOLAK</text>}
          </g>
        );
      })}
    </svg>
    <BigText t={hit.length && f > hit[0] ? "7 KELUARGA GUGUR" : "HAKIM MENGHITUNG"} y={1700} s={90} />
  </AbsoluteFill>
);
const AmplopInsert: React.FC<{ f: number; len: number }> = ({ f, len }) => (
  <AbsoluteFill style={{ background: "#4a6a4a" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ transform: `scale(${1 + 0.04 * clamp01(f / len)})` }}>
      {[0, 1, 2, 3].map((i) => {
        const x = 130 + (i % 2) * 450, y = 520 + Math.floor(i / 2) * 480;
        const k = easeIO(f, 6 + i * 6, 22 + i * 6);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect width="410" height="330" rx="16" fill="#e8d8a8" stroke={INK} strokeWidth="9" />
            <path d="M 0 0 L 205 190 L 410 0" fill="none" stroke={INK} strokeWidth="8" />
            <g transform={`translate(0 ${-110 * k})`} opacity={k}><rect x="60" y="30" width="290" height="110" rx="10" fill="#7aa06a" stroke={INK} strokeWidth="8" /><text x="205" y="108" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="76" fill="#1a3a1a">$110.000</text></g>
            <text x="205" y="270" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="90" fill={INK}>{`IBU ${i + 1}`}</text>
          </g>
        );
      })}
    </svg>
    <BigText t={f > 30 ? "DIBAGI EMPAT" : "SERI!"} y={1560} s={120} />
  </AbsoluteFill>
);

/* ---------------------------------------------------------------- pose bersama */
const row3 = (f: number, y: number, react: number, extra: Partial<BlobParams>[] = []): Actor[] => {
  const r = (i: number) => pop(f, react + i * 3);
  const k = f >= react;
  return [
    { p: { ...PRIA_1, ...life(f, 11), turn: 0.35, expr: k ? "kaget" : "marah", mouthOpen: k ? 1 : 0, squash: r(0), emote: k ? "exclaim" : "none", emoteT: (f - react) / 18, ...extra[0] }, at: [-1.05, y, 0], h: H.p1 },
    { p: { ...PRIA_2, ...life(f, 12), turn: 0.1, expr: k ? "kaget" : "meringis", mouthOpen: k ? 1 : 0, squash: r(1), emote: k ? "question" : "none", emoteT: (f - react) / 18, ...extra[1] }, at: [0, y + 0.5, 0], h: H.p2 },
    { p: { ...PRIA_3, ...life(f, 13), turn: -0.35, expr: k ? "kaget" : "takut", mouthOpen: k ? 1 : 0, squash: r(2), emote: k ? "sweat" : "none", emoteT: (f - react) / 18, ...extra[2] }, at: [1.05, y, 0], h: H.p3 },
  ];
};
const notaris = (f: number, x: Partial<BlobParams> = {}): BlobParams => ({ ...NOTARIS, ...life(f, 10), armL: [-35, -110], armR: [35, 110], ...x });
const scroll = (open = 0.7): Item => ({ node: <Scroll s={1.7} open={open} />, hand: "both" });

/* ================================================================== 1 HOOK */
const shotsHook = (): Shot[] => {
  const d = D("hook");
  const L0 = LINES.hook[0], L1 = LINES.hook[1];
  const anak = EV["hook.anak"];
  const t1 = Math.round(L0.from + (L0.to - L0.from) * 0.26), t2 = Math.round(L0.from + (L0.to - L0.from) * 0.62), t3 = Math.max(t2 + 12, Math.round(L0.to + 4)), t4 = Math.max(t3 + 34, L1.to - 6);
  const titleTo = t3;
  return [
    { to: t1, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [-3.4, -5.6, 4.6], l: [0, 2.2, 1.4], fov: 50, r: 0 }, b: { p: [1.3, -4.2, 2.7], l: [0, 2.4, 1.6], fov: 48, r: 2 },
      actors: (f) => [{ p: notaris(f, { expr: "datar", turn: 0.1 }), at: [0, 3.5, 0], h: H.notaris, item: scroll() }, ...row3(f, 0.2, 9999).map((a) => ({ ...a, p: { ...a.p, view: "back" as const } }))],
      overlay: (f) => <TitleHook f={f} to={titleTo} /> },
    { to: t2, lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 3.5, 2.0], 0.8, 3), a: { p: [1.4, -1.4, 2.2], l: [0, 3.5, 1.85], fov: 40, r: 2 }, b: { p: [0.9, -0.4, 2.15], l: [0, 3.5, 1.95], fov: 34, r: 3 },
      actors: (f) => [{ p: notaris(f, { expr: f > L0.from + 30 ? "kaget" : "datar", mouthOpen: f > L0.from + 30 ? 0.8 : 0, turn: -0.2, emote: f > L0.from + 30 ? "exclaim" : "none", emoteT: (f - L0.from - 30) / 15 }), at: [0, 3.5, 0], h: H.notaris, item: scroll() }],
      overlay: (f) => <TitleHook f={f} to={titleTo} /> },
    { to: t3, lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 0.5, 1.7], 1.4, 2), a: { p: [-1.2, -4.0, 0.9], l: [0, 0.6, 1.7], fov: 50, r: -3 }, b: { p: [0.9, -4.1, 0.9], l: [0, 0.6, 1.7], fov: 48, r: 3 },
      actors: (f) => row3(f, 0.4, anak - 2), overlay: (f) => <TitleHook f={f} to={titleTo} /> },
    { to: t4, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, flat: (f) => <KalenderInsert f={f} len={t4 - t3} /> },
    { to: d, lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 4.2, 3.6], 0.7, 4), a: { p: [0.4, -1.6, 3.4], l: [0, 4.38, 3.6], fov: 32, r: 0 }, b: { p: [0.1, 0.0, 3.55], l: [0, 4.38, 3.6], fov: 24, r: 0 } },
  ];
};

/* ================================================================== 2 WASIAT */
const shotsWasiat = (): Shot[] => {
  const d = D("wasiat");
  const L0 = LINES.wasiat[0], L1 = LINES.wasiat[1], L2 = LINES.wasiat[2];
  const t1 = Math.max(36, L0.to - 2), t2 = Math.max(t1 + 50, Math.min(L1.from + 80, L1.to - 40)), t3 = Math.max(t2 + 40, L2.from + 70), t4 = Math.max(t3 + 36, EV["was.serumah"] - 6);
  const tidak = EV["was.tidakmau"];
  return [
    { to: t1, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, flat: (f) => <SegelInsert f={f} len={t1} /> },
    { to: t2, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, flat: (f) => <KudaInsert f={f - t1} len={t2 - t1} /> },
    { to: t3, lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 1.8, 1.6], 2.0, 3), fg: "post", fgSide: -1, a: { p: [-5.4, -2.2, 1.5], l: [0, 1.6, 1.6], fov: 46, r: 2 }, b: { p: [-4.4, -1.4, 1.5], l: [0, 1.8, 1.6], fov: 44, r: 1 },
      actors: (f) => [{ p: notaris(f, { expr: "datar", turn: -0.3, armR: [-70 - 6 * Math.sin(f * 0.2), -20], armL: [-20, -60] }), at: [0, 3.5, 0], h: H.notaris, item: { node: <Scroll s={1.7} open={0.2} />, hand: "L" } },
        ...row3(f, 0.2, 9999, [{ turn: 0.45 }, { turn: 0.45 }, { turn: 0.45 }])] },
    { to: t4, lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 0.5, 1.7], 1.4, 2), a: { p: [0.9, -4.1, 0.9], l: [0, 0.6, 1.7], fov: 48, r: 3 }, b: { p: [-1.0, -4.0, 0.95], l: [0, 0.6, 1.7], fov: 50, r: -3 },
      actors: (f) => row3(f, 0.4, t3 + 10, [{ expr: "marah", turn: 0.3 }, { expr: "meringis" }, { expr: "takut" }]).map((a) => ({ ...a, p: { ...a.p, expr: f > t3 + 10 ? "marah" : a.p.expr, mouthOpen: 0, emote: "anger" as const, emoteT: (f - t3) / 20 } })) },
    { to: d, lat: "L1", preset: "tegang", gaya: TEGANG, pts: [[-1.3, 2.5, 1.3, 20]], shake: (f) => 0.8 + 0.5 * clamp01((f - tidak) / 10), a: { p: [0.2, -4.0, 1.7], l: [0, 0.4, 1.6], fov: 50, r: 6 }, b: { p: [0.4, -3.8, 1.7], l: [-0.8, 0.4, 1.7], fov: 46, r: -4 },
      actors: (f) => [
        { p: { ...PRIA_1, ...life(f, 11), view: "back", expr: "marah", armL: [-60, -30], armR: [60 + 8 * Math.sin(f * 0.5), 30], emote: "anger", emoteT: (f - tidak) / 18 }, at: [-1.1, 0.3, 0], h: H.p1 },
        { p: { ...PRIA_2, ...life(f, 12), expr: "meringis", turn: 0.3, armL: [-20, -80], armR: [20, 80] }, at: [0, 0, 0], h: H.p2 },
        { p: { ...PRIA_3, ...life(f, 13), view: "back", expr: "takut", viseme: talk("wasiat", 3, f) }, at: [1.1, 0.3, 0], h: H.p3 }],
      overlay: (f) => <Label text="SERUMAH?!" f={f} at={tidak} y={470} color="#ffd23f" /> },
  ];
};

/* ================================================================== 3 LOMBA */
const shotsLomba = (): Shot[] => {
  const d = D("lomba");
  const L0 = LINES.lomba[0], L1 = LINES.lomba[1], L2 = LINES.lomba[2];
  const t1 = Math.max(50, L0.to), t2 = Math.max(t1 + 40, L1.to + 6), t3 = Math.max(t2 + 40, L2.from + 12);
  const kes = EV["lom.kesembilan"];
  return [
    { to: t1, lat: "L2", preset: "siang", gaya: DALAM, a: { p: [-7.0, -2.0, 4.2], l: [-1, 8.0, 0.9], fov: 52, r: 0 }, b: { p: [-3.0, 1.0, 1.9], l: [0, 8.0, 1.0], fov: 46, r: 2 },
      actors: (f) => [{ p: { ...IBU_1, ...life(f, 21), expr: "senang", turn: 0.3 }, at: [-4.2, 7.6, 0.26], h: H.ibu1 }, { p: { ...IBU_3, ...life(f, 22), expr: "senang", turn: -0.3 }, at: [-1.2, 7.9, 0.26], h: H.ibu3 }, { p: { ...IBU_4, ...life(f, 23), expr: "senang", turn: 0.2 }, at: [1.8, 7.6, 0.26], h: H.ibu4 }],
      fx: (f, ox) => <>{[-5.4, -3.2, -2.2, 0.3, 2.9, 4.2].map((x, i) => at(x, 7.4 + (i % 2) * 0.5, 0.26, ox, <Pram s={1.0} col={["#22222a", "#d8c8a0", "#3a6a4a"][i % 3]} />, [0, 1.57 + 0.1 * i, 0]))}</> },
    { to: t2, lat: "L2", preset: "siang", gaya: dof(DALAM, [0, 7.6, 1.2], 1.2, 3), fg: "edge", fgSide: -1, a: { p: [-3.4, 2.6, 1.5], l: [-1.4, 7.6, 1.3], fov: 44, r: 0 }, b: { p: [-1.0, 2.6, 1.5], l: [1.0, 7.6, 1.3], fov: 44, r: 0 },
      actors: (f) => {
        const k = easeIO(f, t1, t2), dd = 2.4 * k;
        return [{ p: { ...IBU_2, ...life(f, 24), ...gaitWalk(dd / 0.95, 1), expr: "licik" }, at: [-0.6 + dd, 7.7, 0.26], h: H.ibu2 },
          { p: { ...ANAK_A, ...life(f, 25), ...gaitWalk(dd / 0.95 + 0.3, 0.8), expr: "senang" }, at: [-1.9 + dd, 7.9, 0.26], h: H.anak }];
      },
      fx: (f, ox) => { const dd = 2.4 * easeIO(f, t1, t2); return at(-0.6 + dd + 1.3, 7.3, 0.26, ox, <Pram s={1.05} col="#3a6a4a" roll={dd / 1.1} />, [0, 1.57, 0]); } },
    { to: t3, lat: "L3", preset: "akrab", gaya: HANGAT, pts: [[0, 1.2, 4.2, 10]], a: { p: [3.4, -4.6, 4.3], l: [-0.5, 2.0, 1.6], fov: 52, r: -2 }, b: { p: [1.6, -4.5, 2.1], l: [-0.5, 2.0, 1.5], fov: 50, r: 2 },
      actors: (f) => {
        const j = jumpArc(f % 34, 10, 14);
        return [{ p: { ...IBU_1, ...life(f, 21), expr: "senang", emote: "sparkle", emoteT: (f % 40) / 40, armL: [-25, -60], armR: [25, 60] }, at: [-0.4, 1.2, 0], h: H.ibu1, item: { node: <BabyUp s={1.3} />, hand: "both", off: [0, 0.02, 0.05] } },
          { p: { ...ANAK_A, ...bJump(), ground: j.up <= 0.02, bob: 60 * j.up, squash: j.squash, expr: "senang", ...(j.up <= 0.02 ? { legL: [0, 0], legR: [0, 0], armL: [-20, 0], armR: [20, 0] } : {}) }, at: [-2.4, -0.4, 0], h: H.anak },
          { p: { ...ANAK_B, ...life(f, 26), expr: "kaget", mouthOpen: 1, turn: 0.3 }, at: [1.6, 0.0, 0], h: H.anak },
          { p: { ...ANAK_C, ...gaitWalk(f / 30 * 0.9, 0.8) }, at: [3.0 - 0.02 * f, -1.0, 0], h: H.anak }];
      },
      fx: (f, ox) => at(2.4, 2.8, 0.2 + 0.03 * Math.sin(f * 0.3), ox, <Baby s={1.6} sleep={0} />) },
    { to: d, lat: "L3", preset: "akrab", gaya: dof(HANGAT, [0.4, 2.8, 2.4], 0.8, 3), pts: [[0, 1.2, 4.2, 10]], a: { p: [-0.6, -1.0, 1.9], l: [0.2, 2.4, 1.85], fov: 40, r: -2 }, b: { p: [-0.3, -0.9, 1.9], l: [0.3, 2.4, 1.85], fov: 40, r: -4 },
      actors: (f) => [{ p: { ...IBU_3, ...life(f, 22), expr: "senang", mouthOpen: 1, viseme: talk("lomba", f >= LINES.lomba[3].from - 2 ? 3 : 2, f), turn: 0.2, emote: "sparkle", emoteT: 0.6, armL: [-25, -60], armR: [-120 + 25 * Math.sin(f * 0.6), 0] }, at: [0.3, 2.4, 0], h: H.ibu3,
        item: { node: <BabyUp s={1.3} cap="#a8c8e8" wrap="#cfe0f0" />, hand: "L", off: [0, 0, 0.05] } }],
      overlay: (f) => <Label text="ANAK KE-9!" f={f} at={kes} y={400} color="#ffd23f" /> },
  ];
};

/* ================================================================== 4 SIDANG */
const shotsSidang = (): Shot[] => {
  const d = D("sidang");
  const L1 = LINES.sidang[1], L2 = LINES.sidang[2];
  const gugur = EV["sid.gugur"];
  const hit = EV["sid.hakim"] - 1;
  const t1 = Math.max(60, gugur - 6), t2 = Math.max(t1 + 40, L1.to + 2);
  const hakim = (f: number): { ang: number; sq: number } => {
    const up = easeIO(f, hit - 14, hit - 2), dn = easeIO(f, hit - 2, hit + 2), back = easeIO(f, hit + 8, hit + 18);
    return { ang: -105 - 40 * up + 80 * dn - 25 * back, sq: 0.12 * Math.max(0, dn - easeIO(f, hit + 5, hit + 13)) };
  };
  return [
    { to: t1, lat: "L4", preset: "tegang", gaya: dof(TEGANG, [0, 3.9, 2.8], 1.0, 3), pts: [[0, 1, 5.2, 12]], shake: (f) => 2.2 * Math.max(0, 1 - Math.abs(f - hit) / 7), a: { p: [0.8, -1.4, 1.6], l: [0, 3.9, 2.9], fov: 44, r: 3 }, b: { p: [0.4, -0.4, 1.8], l: [0, 3.9, 3.0], fov: 38, r: 2 },
      actors: (f) => { const h = hakim(f); return [{ p: { ...HAKIM, ...life(f, 31), expr: "datar", turn: 0.1, armR: [h.ang, 0], squash: h.sq }, at: [0, 3.9, 1.35], h: H.hakim, item: { node: <Gavel s={1.2} />, hand: "R" } }]; },
      fx: (f, ox) => at(-0.9, 2.95, 2.1, ox, <CertStack s={1.2} n={6} />),
      overlay: (f) => <Label text="DOK!" f={f} at={hit + 1} y={420} color="#ffd23f" size={150} /> },
    { to: t2, lat: "L4", preset: "tegang", gaya: TEGANG, a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, flat: (f) => <StempelInsert f={f} len={t2 - t1} hit={[gugur + 6 - t1, gugur + 20 - t1, L1.from + 12 - t1]} /> },
    { to: d, lat: "L4", preset: "tegang", gaya: TEGANG, pts: [[0, 1, 5.2, 12]], a: { p: [3.2, -5.4, 4.6], l: [0.4, -1.2, 0.9], fov: 46, r: -3 }, b: { p: [2.2, -4.2, 3.4], l: [0.4, -1.2, 1.0], fov: 44, r: -3 },
      actors: (f) => [{ p: { ...BU_SARI, ...life(f, 32), ...(f >= LINES.sidang[3].from - 4 ? { expr: "sedih" as const, emote: "dizzy" as const, emoteT: (f - LINES.sidang[3].from) / 20, armL: [-15, -20], armR: [15, 20], headTilt: 10, squash: 0.06 } : { expr: "marah" as const, mouthOpen: 1, viseme: talk("sidang", 2, f), emote: "anger" as const, emoteT: (f - L2.from) / 18, armL: [-150, 0] as [number, number], armR: [150 + 12 * Math.sin(f * 0.7), 0] as [number, number], squash: pop(f, EV["sid.sepuluh"]) }) }, at: [0.4, -1.2, 0], h: H.sari,
        item: { node: <CertStack s={0.7} n={3} />, hand: "L" } },
        { p: { ...HAKIM, view: "back", expr: "datar" }, at: [0, 3.9, 1.35], h: H.hakim }] },
  ];
};

/* ================================================================== 5 HASIL */
const shotsHasil = (): Shot[] => {
  const d = D("hasil");
  const seri = EV["has.seri"];
  const t1 = Math.max(80, EV["has.hadiah"] - 6);
  const cheer = (f: number, i: number) => { const j = jumpArc(f, seri - 2 + i * 2, 12); return { ground: j.up <= 0.02, bob: 70 * j.up, squash: j.squash }; };
  return [
    { to: t1, lat: "L4", preset: "tegang", gaya: DALAM, pts: [[0, 1, 5.2, 14]], a: { p: [-0.6, -7.2, 2.8], l: [0, 0.0, 1.3], fov: 54, r: 0 }, b: { p: [0.1, -6.0, 2.5], l: [0, 0.0, 1.4], fov: 52, r: 1 },
      actors: (f) => [
        { p: { ...IBU_1, ...life(f, 41), expr: "senang", turn: 0.2, armL: [-25, -60], armR: [25, 60], ...cheer(f, 0) }, at: [-1.5, 0, 0], h: H.ibu1, item: { node: <BabyUp s={1.3} />, hand: "both" } },
        { p: { ...IBU_2, ...life(f, 42), expr: "senang", turn: 0.15, armR: [140, 0], ...cheer(f, 1) }, at: [-0.5, -0.6, 0], h: H.ibu2 },
        { p: { ...IBU_3, ...life(f, 43), expr: "senang", turn: -0.15, armL: [-25, -60], armR: [25, 60], ...cheer(f, 2) }, at: [0.5, 0, 0], h: H.ibu3, item: { node: <BabyUp s={1.3} cap="#a8c8e8" wrap="#cfe0f0" />, hand: "both" } },
        { p: { ...IBU_4, ...life(f, 44), expr: "senang", turn: -0.2, armR: [140, 0], ...cheer(f, 3) }, at: [1.5, -0.6, 0], h: H.ibu4 },
        { p: { ...ANAK_A, ...life(f, 45), expr: "senang" }, at: [-1.0, -1.6, 0], h: H.anak }, { p: { ...ANAK_B, ...life(f, 46), expr: "senang" }, at: [0, -1.9, 0], h: H.anak }, { p: { ...ANAK_C, ...life(f, 47), expr: "senang" }, at: [1.0, -1.6, 0], h: H.anak }],
      overlay: (f) => <Label text="4 IBU SERI!" f={seri} at={seri} y={430} color="#ffd23f" /> },
    { to: d, lat: "L4", preset: "tegang", gaya: TEGANG, a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, flat: (f) => <AmplopInsert f={f} len={d - t1} /> },
  ];
};

/* ================================================================== 6 TWIST + LOOP */
const shotsTwist = (): Shot[] => {
  const d = D("twist");
  const L1 = LINES.twist[1];
  const tertawa = EV["tw.tertawa"];
  const t1 = Math.max(70, EV["tw.mungkin"] + 6), t2 = Math.max(t1 + 40, d - 22);
  return [
    { to: t1, lat: "L5", preset: "senja", gaya: DALAM, a: { p: [2.6, -4.5, 1.0], l: [-0.6, 6.0, 1.8], fov: 50, r: 0 }, b: { p: [1.0, -2.4, 3.2], l: [-0.8, 6.0, 2.2], fov: 46, r: 2 },
      actors: (f) => [{ p: { ...MILLAR, ...life(f, 51), skin: "#e4f0f8", expr: f > tertawa ? "licik" : "senang", mouthOpen: f > tertawa ? 1 : 0.3, emote: "sparkle", emoteT: (f % 30) / 30, armL: [-30, -60], armR: [30, 60], squash: f > tertawa ? 0.04 * Math.sin(f * 1.3) : 0 }, at: [-1.4, 3.0, 0], h: H.millar }] },
    { to: t2, lat: "L5", preset: "senja", gaya: dof(DALAM, [0.3, 0.6, 0.3], 0.5, 4), a: { p: [0.3, -1.0, 0.3], l: [0.0, 5.7, 1.4], fov: 54, r: -3 }, b: { p: [0.3, -1.6, 0.34], l: [0.0, 5.7, 1.6], fov: 54, r: -3 },
      actors: (f) => [{ p: { ...MILLAR, ...life(f, 51), skin: "#e4f0f8", expr: "licik", mouthOpen: 1, emote: "sparkle", emoteT: (f % 30) / 30, armL: [-30, -60], armR: [30, 60], squash: 0.05 * Math.sin(f * 1.3) }, at: [-1.7, 3.2, 0], h: H.millar }],
      fx: (f, ox) => at(-0.5 + 1.5 * easeIO(f, t1, t2), 1.2, 0.05 + 0.04 * Math.abs(Math.sin(f / 4)), ox, <Baby s={1.8} sleep={0} />, [0, 0.3 * Math.sin(f / 6), 0]),
      overlay: (f) => <Label text="HA HA HA" f={f} at={tertawa + 4} y={380} color="#fff" size={110} /> },
    // loop: kembali ke bingkai pembuka (notaris membaca wasiat)
    { to: d, lat: "L1", preset: "siang", gaya: DALAM, a: { p: [-3.4, -5.6, 4.6], l: [0, 2.2, 1.4], fov: 50, r: 0 }, b: { p: [-3.3, -5.5, 4.5], l: [0, 2.2, 1.4], fov: 50, r: 0 },
      actors: (f) => [{ p: notaris(f, { expr: "datar", turn: 0.1 }), at: [0, 3.5, 0], h: H.notaris, item: scroll() }, ...row3(f, 0.2, 9999).map((a) => ({ ...a, p: { ...a.p, view: "back" as const } }))],
      overlay: (f) => <div style={{ position: "absolute", bottom: 130, left: 40, right: 40, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 28, color: "#fff", opacity: 0.9, textShadow: "0 2px 6px #000" }}>Berdasarkan peristiwa nyata (Toronto, 1926-1938) · ibu & penentang fiktif</div> },
  ];
  void L1;
};

const mk = (fn: () => Shot[]): React.FC => () => <SceneRunner shots={fn()} />;
export const ST_SCENES: Record<Sc, React.FC> = { hook: mk(shotsHook), wasiat: mk(shotsWasiat), lomba: mk(shotsLomba), sidang: mk(shotsSidang), hasil: mk(shotsHasil), twist: mk(shotsTwist) };
void BlobInHand; void bWalkSide; void ease;

/* caption 1-2 kata; Ara merah muda */
export const StCaptions: React.FC = () => {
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
