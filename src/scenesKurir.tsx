/** Adegan "Kurir Paket Terakhir" (±58 dtk): kamera & tata letak dari StoryboardKurir, animasi tokoh dari animShot (GerakKurir). */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import timing from "./kurir_timing.json";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { BlobCard, BlobInHand } from "./three/blobKit";
import { Dust } from "./cinePost";
import { visemeAt, clamp01 } from "./three/blobMotion";
import { SHOTS, animShot } from "./StoryboardKurir";

type V3 = [number, number, number];
const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
const NODE = { L1: "L1_Gudang", L2: "L2_Gang", L3: "L3_Pasar", L4: "L4_Kolam", L5: "L5_Teras" } as const;
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

type Sc = "hook" | "gang" | "pasar" | "kolam" | "teras" | "twist";
export const KU_ORDER = timing.order as Sc[];
export const TOTAL_FRAMES_KURIR = timing.totalFrames as number;
const SCN = timing.scenes as Record<string, { startFrame: number; durationInFrames: number }>;
const LINES = timing.lines as unknown as Record<string, { from: number; to: number; voice: string; words: { w: string; from: number; to: number }[] }[]>;
const EV = timing.events as Record<string, number>;
const D = (s: Sc) => SCN[s].durationInFrames;
const talk = (s: Sc, li: number, f: number) => visemeAt(f, LINES[s][li]?.words ?? []);
const USE_LM = true;
const LM_I = { L1: 1.5, L2: 1.5, L3: 1.5, L4: 1.5, L5: 1.5 } as const;

type CamK = { p: V3; l: V3; fov: number; r?: number };
/** satu entri rencana: shot storyboard `no` sampai frame `to`; off = mulai animasi di frame ke-off; cam = kamera pengganti; talk = [indeks tokoh, adegan, baris] */
type Plan = { no: string; to: number; off?: number; cam?: { a: CamK; b: CamK }; talk?: [number, Sc, number][]; end?: number; shake?: number };

const PlanRunner: React.FC<{ plan: Plan[]; extra?: (f: number, no: string) => React.ReactNode; sc: Sc }> = ({ plan, extra, sc }) => {
  const f = useCurrentFrame();
  let i = 0;
  while (i < plan.length - 1 && f >= plan[i].to) i++;
  const pl = plan[i];
  const from = i === 0 ? 0 : plan[i - 1].to;
  const s = SHOTS.find((x) => x.no === pl.no)!;
  const lf = f - from + (pl.off ?? 0);
  const ox = OX[s.lat];
  if (s.overlay) return <AbsoluteFill>{s.overlay((f - from) > (pl.end ?? 28))}{extra?.(f, pl.no)}</AbsoluteFill>;
  const ca = pl.cam?.a ?? s.a, cb = pl.cam?.b ?? s.b;
  const k = 0.5 - 0.5 * Math.cos(Math.PI * clamp01((f - from) / Math.max(1, pl.to - from)));
  const sh = pl.shake ?? (pl.no === "3-2" ? 1 : 0);
  const jit = (n: number) => sh * (Math.sin(f * 1.7 + n) * 0.6 + Math.sin(f * 3.1 + n * 2) * 0.4);
  const c = { p: lerp3(ca.p, cb.p, k), l: lerp3(ca.l, cb.l, k), fov: lerp(ca.fov, cb.fov, k), r: lerp(ca.r ?? 0, cb.r ?? 0, k) };
  const cam: Cam = { pos: bl(c.p[0] + jit(1) * 0.03, c.p[1], c.p[2] + jit(2) * 0.03, ox), look: bl(c.l[0], c.l[1], c.l[2], ox), fov: c.fov, roll: c.r + jit(3) * 1.5 };
  const card = cineCard(cam, LIGHT_PRESETS[s.preset]);
  const a = animShot(pl.no, s, lf, f + i * 7, ox);
  pl.talk?.forEach(([ti, sceneName, li]) => { if (a.toks[ti]) a.toks[ti].p = { ...a.toks[ti].p, viseme: talk(sceneName, li, f) } as typeof a.toks[0]["p"]; });
  const pts: PL[] = (s.pts ?? []).map(([x, y, z, it]) => ({ p: bl(x, y, z, ox), i: it }));
  const g = s.gaya;
  return (
    <AbsoluteFill>
      <CineStage key={i} cam={cam} glb="models/kurir.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(c.l[0], c.l[1], 0, ox)} preset={s.preset} pts={pts} interior={false}
        lightmaps={USE_LM ? [{ prefix: NODE[s.lat], url: `models/kurir_lm_${s.lat}.png`, intensity: LM_I[s.lat] }] : []} hemiScale={0.55}
        look={{ ...g, dof: g.dof ? { ...g.dof, focus: bl(g.dof.focus[0], g.dof.focus[1], g.dof.focus[2], ox) } : undefined }}>
        {s.tok.map((t, j) => {
          const m = a.toks[j];
          const pos = bl(m.at[0], m.at[1], m.at[2], ox);
          return (
            <React.Fragment key={j}>
              <BlobCard position={pos} height={t.h ?? 2.2} p={m.p} flip={t.flip} {...card} />
              {t.item && (
                <BlobInHand p={m.p} position={pos} height={t.h ?? 2.2} cam={cam.pos} flip={t.flip} hand={t.item.hand ?? "R"} rot={t.item.rot} off={t.item.off}>
                  <group scale={(t.item.s ?? 1) * ((t.h ?? 2.2) / 2.1) * 1.5}>{t.item.node}</group>
                </BlobInHand>
              )}
            </React.Fragment>
          );
        })}
        {a.fx}
        <Dust center={bl(c.l[0], c.l[1], c.l[2], ox)} size={[2.5, 2, 2.5]} frame={f} />
        {s.fg && <Foreground cam={cam} kind={s.fg} side={s.fgSide ?? 1} color="#1a1a22" />}
      </CineStage>
      <CineGrade preset={s.preset} />
      {extra?.(f, pl.no)}
    </AbsoluteFill>
  );
  void sc;
};

/* ---------------------------------------------------------------- overlay */
export const KU_JUDUL = ["PAKET TERAKHIR", "KABUR DULUAN 📦"];
const INK = "#241726";
const TitleHook: React.FC<{ f: number; to: number }> = ({ f, to }) => {
  if (f > to) return null;
  const s = spring({ frame: f + 6, fps: 30, config: { damping: 10, stiffness: 200 } });
  const o = interpolate(f, [to - 8, to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 240, left: 30, right: 30, textAlign: "center", opacity: o, transform: `scale(${0.8 + 0.2 * s}) rotate(${-3 + 3 * s}deg)` }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 118, lineHeight: 1.0, color: "#fff", WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke fill", textShadow: "0 12px 0 rgba(36,23,38,0.6)" }}>{KU_JUDUL[0]}</div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 100, lineHeight: 1.05, color: "#ffd23f", WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(36,23,38,0.6)" }}>{KU_JUDUL[1]}</div>
    </div>
  );
};
const Label: React.FC<{ text: string; f: number; at: number; y?: number; color?: string; rot?: number; size?: number; dur?: number }> = ({ text, f, at: a0, y = 520, color = "#ffd23f", rot = -4, size = 90, dur = 40 }) => {
  if (f < a0 || f > a0 + dur) return null;
  const s = spring({ frame: f - a0, fps: 30, config: { damping: 9, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: y, textAlign: "center", transform: `scale(${s}) rotate(${rot}deg)` }}>
      <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, color, WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill" }}>{text}</span>
    </div>
  );
};

/* ---------------------------------------------------------------- rencana per adegan */
const planHook = (): { plan: Plan[]; extra: (f: number, no: string) => React.ReactNode } => {
  const d = D("hook"), L0 = LINES.hook[0], L1 = LINES.hook[1];
  const t1 = Math.round(L0.from + (L0.to - L0.from) * 0.55), t2 = Math.max(t1 + 40, L0.to + 2), t3 = Math.max(t2 + 40, L1.to + 8);
  return { plan: [{ no: "1-1", to: t1, off: 12 }, { no: "1-2", to: t2 }, { no: "1-3", to: t3, talk: [[0, "hook", 1]] }, { no: "1-4", to: d }], extra: (f) => <TitleHook f={f} to={Math.min(t3, 90)} /> };
};
const planGang = (): { plan: Plan[]; extra: (f: number, no: string) => React.ReactNode } => {
  const d = D("gang"), L1 = LINES.gang[1];
  const t1 = Math.max(40, EV["gang.anjing"] - 6), t2 = Math.max(t1 + 40, Math.min(EV["gang.tersinggung"] + 20, L1.from - 4)), t3 = Math.max(t2 + 30, L1.to + 4), t4 = Math.max(t3 + 50, EV["gang.celana"] - 2);
  return {
    plan: [{ no: "2-1", to: t1 }, { no: "2-2", to: t2, talk: [] },
      { no: "2-3", to: t3, cam: { a: { p: [-3.0, -6.5, 1.6], l: [0.8, 3.0, 1.2], fov: 46, r: 0 }, b: { p: [-1.5, -6.5, 1.6], l: [1.6, 3.0, 1.2], fov: 44, r: 0 } } },
      { no: "2-3", to: t4, off: 22 }, { no: "2-4", to: d, end: 10 }],
    extra: () => null,
  };
};
const planPasar = (): { plan: Plan[]; extra: (f: number, no: string) => React.ReactNode } => {
  const d = D("pasar"), L1 = LINES.pasar[1], L2 = LINES.pasar[2];
  const t1 = Math.max(60, EV["pas.menabrak"] - 8), t2 = Math.max(t1 + 40, EV["pas.karung"] + 6), t3 = Math.max(t2 + 40, L2.to + 4);
  return {
    plan: [{ no: "3-1", to: t1 }, { no: "3-2", to: t2, shake: 1 }, { no: "3-3", to: t3, talk: [[0, "pasar", 1]] },
      { no: "3-3", to: d, off: 20, cam: { a: { p: [4.8, 1.6, 1.7], l: [3.4, 7.8, 1.3], fov: 48, r: 3 }, b: { p: [4.2, 2.4, 1.7], l: [3.2, 7.8, 1.3], fov: 44, r: 2 } }, talk: [[1, "pasar", 3]] }],
    extra: (f, no) => (no === "3-3" ? <Label text="BERASKU!" f={f} at={EV["pas.berasku"]} y={430} dur={34} /> : null),
  };
  void L1;
};
const planKolam = (): { plan: Plan[]; extra: (f: number, no: string) => React.ReactNode } => {
  const d = D("kolam"), L1 = LINES.kolam[1], L3 = LINES.kolam[3];
  const t1 = Math.max(60, EV["kol.lele"] - 4), t2 = Math.max(t1 + 40, L1.to + 4), t3 = Math.max(t2 + 50, L3.from - 4);
  return {
    plan: [{ no: "4-1", to: t1 }, { no: "4-2", to: t2, end: 26 }, { no: "4-3", to: t3 },
      { no: "4-3", to: d, off: 25, cam: { a: { p: [5.4, -2.2, 3.2], l: [7.0, 0.6, 2.6], fov: 40, r: 2 }, b: { p: [5.9, -1.4, 3.0], l: [7.0, 0.6, 2.6], fov: 34, r: 3 } }, talk: [[0, "kolam", 3]] }],
    extra: () => null,
  };
};
const planTeras = (): { plan: Plan[]; extra: (f: number, no: string) => React.ReactNode } => {
  const d = D("teras"), L1 = LINES.teras[1];
  const t1 = Math.max(70, L1.from - 4), t2 = Math.max(t1 + 40, Math.min(t1 + 62, EV["ter.nasi"] - 6));
  return {
    plan: [{ no: "5-1", to: t1, talk: [] }, { no: "5-2", to: t2, end: 16 }, { no: "5-3", to: d, talk: [[0, "teras", 1]] }],
    extra: (f, no) => (no === "5-3" ? <Label text="⭐⭐⭐⭐⭐" f={f} at={EV["ter.bintang"]} y={430} dur={46} size={110} /> : null),
  };
};
const planTwist = (): { plan: Plan[]; extra: (f: number, no: string) => React.ReactNode } => {
  const d = D("twist"), L1t = LINES.twist[1];
  return {
    plan: [{ no: "5-4", to: Math.max(60, L1t.from - 4), off: 0 }, { no: "1-3", to: d, talk: [[0, "twist", 1]] }],
    extra: (f) => <div style={{ position: "absolute", bottom: 130, left: 40, right: 40, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 28, color: "#fff", opacity: f > 20 ? 0.9 : 0, textShadow: "0 2px 6px #000" }}>Cerita fiksi · semua tokoh karangan</div>,
  };
};
const mk = (sc: Sc, fn: () => { plan: Plan[]; extra: (f: number, no: string) => React.ReactNode }): React.FC => () => {
  const { plan, extra } = fn();
  return <PlanRunner plan={plan} extra={extra} sc={sc} />;
};
export const KU_SCENES: Record<Sc, React.FC> = { hook: mk("hook", planHook), gang: mk("gang", planGang), pasar: mk("pasar", planPasar), kolam: mk("kolam", planKolam), teras: mk("teras", planTeras), twist: mk("twist", planTwist) };

/* caption 1-2 kata; Ara merah muda */
export const KuCaptions: React.FC = () => {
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
