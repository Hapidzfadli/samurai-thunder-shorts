/** Adegan "EUREKA!" (±45 dtk). Mesin shot sederhana: tiap shot punya kamera BERGERAK (a → b, easing halus),
 *  kebanyakan sudut ¾/samping/rendah; tokoh gaya drawBlob dengan gerak halus (blobMotion). */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import timing from "./eureka_timing.json";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust, LightShaft } from "./cinePost";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, BlobInHand, blobHandWorld, bSitFront, bSitSide, bCrouchSide, bBowSide, bJump } from "./three/blobKit";
import { travel, gaitWalk, gaitRun, gaitFront, mixPose, easeIO, ease, blinkAt, clamp01 } from "./three/blobMotion";
import { Crown, CutWater, VesselInk, GoldBar, GoldSack, Hammer, Jug, Towel, Stick, Puddle, Splash } from "./three/objectsEureka";
import { HandSvg } from "./scenesKelelawar";
import { ARCHIMEDES, ARCHIMEDES_HANDUK, HIERON, PANDAI_EMAS, DAFNE, PENJAGA, NENEK_WARGA } from "./SheetArchimedes";

type V3 = [number, number, number];
const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600, L6: 2000 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Istana", L2: "L2_Bengkel", L3: "L3_Ruang", L4: "L4_Pemandian", L5: "L5_Agora", L6: "L6_Bejana" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

type Sc = "hook" | "pesanan" | "curang" | "masalah" | "bak" | "eureka" | "uji";
export const EU_ORDER = timing.order as Sc[];
export const TOTAL_FRAMES_EUREKA = timing.totalFrames as number;
const SCN = timing.scenes as Record<string, { startFrame: number; durationInFrames: number }>;
const LINES = timing.lines as unknown as Record<string, { from: number; to: number; voice: string; words: { w: string; from: number; to: number }[] }[]>;
const EV = timing.events as Record<string, number>;
const DUR = (s: Sc) => SCN[s].durationInFrames;

/** mulut bergerak saat kata pada baris li sedang diucapkan */
const mouth = (s: Sc, li: number, f: number) => {
  const ln = LINES[s][li];
  if (!ln || f < ln.from || f > ln.to) return 0;
  const on = ln.words.some((w) => f >= w.from - 1 && f <= w.to + 1);
  return on ? 0.35 + 0.55 * Math.abs(Math.sin(f * 0.85)) : 0.05;
};

const LUAR: CineLook = { exposure: 1.1, env: 0.6, ao: 2.5, aoRadius: 1.6, bloom: 0.45 };
const DALAM: CineLook = { exposure: 1.0, env: 0.65, ao: 3.2, aoRadius: 0.9, bloom: 0.55 };
const MALAM: CineLook = { exposure: 0.38, env: 0, ao: 2.5, aoRadius: 0.9, bloom: 1.0 };
const LM_I: Record<Lat, number> = { L1: 1.6, L2: 1.8, L3: 0.5, L4: 1.6, L5: 1.6, L6: 1.6 };
const H = { arc: 2.1, raja: 2.3, kal: 2.3, daf: 2.2, jaga: 2.4, nen: 2.1 };

type Item = { node: React.ReactNode; hand?: "L" | "R" | "both"; s?: number; rot?: V3; off?: V3 };
type Actor = { p: BlobParams; at: V3; h: number; flip?: boolean; item?: Item };
type CamK = { p: V3; l: V3; fov: number; r?: number };
type Fx = (f: number, ox: number, camPos: Vec3) => React.ReactNode;
type Shot = {
  to: number; lat: Lat; a: CamK; b: CamK; preset: keyof typeof LIGHT_PRESETS; interior?: boolean; gaya: CineLook;
  pts?: [number, number, number, number][]; shafts?: { a: V3; b: V3; r0?: number; r1?: number; s?: number }[]; dust?: { c: V3; sz: V3 };
  fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1; kartu?: { tint: string; shade: string; rim: string };
  actors: (f: number, cam: Vec3) => Actor[]; fx?: Fx; overlay?: (f: number) => React.ReactNode;
};

const SceneRunner: React.FC<{ shots: Shot[] }> = ({ shots }) => {
  const f = useCurrentFrame();
  let i = 0;
  while (i < shots.length - 1 && f >= shots[i].to) i++;
  const s = shots[i];
  const from = i === 0 ? 0 : shots[i - 1].to;
  const k = 0.5 - 0.5 * Math.cos(Math.PI * clamp01((f - from) / Math.max(1, s.to - from)));
  const ox = OX[s.lat];
  const c = { p: lerp3(s.a.p, s.b.p, k), l: lerp3(s.a.l, s.b.l, k), fov: lerp(s.a.fov, s.b.fov, k), r: lerp(s.a.r ?? 0, s.b.r ?? 0, k) };
  const cam: Cam = { pos: bl(c.p[0], c.p[1], c.p[2], ox), look: bl(c.l[0], c.l[1], c.l[2], ox), fov: c.fov, roll: c.r };
  const P = LIGHT_PRESETS[s.preset];
  const card = { ...cineCard(cam, P), ...(s.kartu ?? (s.preset === "malam" ? { tint: "#9a96b4", shade: "#565470", rim: "#ffc070" } : {})) };
  const camLocal: Vec3 = [cam.pos[0] - ox, cam.pos[1], cam.pos[2]];
  const pts: PL[] = (s.pts ?? []).map(([x, y, z, it]) => ({ p: bl(x, y, z, ox), i: it }));
  const actors = s.actors(f, camLocal);
  return (
    <AbsoluteFill>
      <CineStage key={i} cam={cam} glb="models/eureka.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(c.l[0], c.l[1], 0, ox)} preset={s.preset} pts={pts} interior={s.interior}
        lightmaps={[{ prefix: NODE[s.lat], url: `models/eureka_lm_${s.lat}.png`, intensity: LM_I[s.lat] }]} hemiScale={0.55} look={s.gaya}>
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
        {s.fx?.(f, ox, camLocal)}
        {s.shafts?.map((q, j) => <LightShaft key={j} from={bl(q.a[0], q.a[1], q.a[2], ox)} to={bl(q.b[0], q.b[1], q.b[2], ox)} r0={q.r0} r1={q.r1} strength={q.s} />)}
        {s.dust && <Dust center={bl(s.dust.c[0], s.dust.c[1], s.dust.c[2], ox)} size={[s.dust.sz[0], s.dust.sz[2], s.dust.sz[1]]} frame={f} />}
        {s.fg && <Foreground cam={cam} kind={s.fg} side={s.fgSide ?? 1} color="#1a1a22" />}
      </CineStage>
      <CineGrade preset={s.preset} />
      {s.overlay?.(f)}
    </AbsoluteFill>
  );
};

/** benda melayang dari a ke b (koordinat lokal latar) */
const flyAt = (a: Vec3, b: Vec3, k: number, ox: number, arc = 0.12): Vec3 => [lerp(a[0], b[0], k) + ox, lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * arc, lerp(a[2], b[2], k)];
const SHAFT_ISTANA = [{ a: [-9.5, -1.5, 5.6] as V3, b: [-1.5, 0.5, 0] as V3, r0: 0.6, r1: 1.6, s: 0.16 }];
const SHAFT_THOLOS = [{ a: [0, 0.8, 9] as V3, b: [0.3, 1.2, 0] as V3, r0: 0.9, r1: 1.3, s: 0.2 }];
const PTS_BENGKEL: [number, number, number, number][] = [[-3.2, 3.2, 0.7, 30], [-3.2, 3.3, 2.0, 8], [2.0, 2.6, 1.2, 4]];
const PTS_MALAM: [number, number, number, number][] = [[-0.8, 1.3, 1.1, 1.2], [0.9, 2.1, 1.1, 1.2], [3.4, 4.0, 3.2, 0.5], [-4.9, 3.0, 1.8, 0.5]];

/* ---------------------------------------------------------------- overlay */
const TitleHook: React.FC<{ f: number; to: number }> = ({ f, to }) => {
  if (f > to) return null;
  const s = spring({ frame: f, fps: 30, config: { damping: 10, stiffness: 200 } });
  const o = interpolate(f, [to - 8, to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 300, left: 30, right: 30, textAlign: "center", opacity: o, transform: `scale(${0.75 + 0.25 * s}) rotate(${-3 + 3 * s}deg)` }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 112, lineHeight: 1.0, color: "#ffd23f", WebkitTextStroke: "10px #241726", paintOrder: "stroke fill", textShadow: "0 12px 0 rgba(36,23,38,0.6)" }}>LARI TELANJANG</div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "9px #241726", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(36,23,38,0.6)" }}>DEMI MAHKOTA RAJA?!</div>
    </div>
  );
};

const Label: React.FC<{ text: string; f: number; at: number; x?: number; y?: number; color?: string; rot?: number }> = ({ text, f, at, x = 540, y = 520, color = "#ffd23f", rot = -4 }) => {
  if (f < at) return null;
  const s = spring({ frame: f - at, fps: 30, config: { damping: 9, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: x - 400, width: 800, top: y, textAlign: "center", transform: `scale(${s}) rotate(${rot}deg)` }}>
      <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 76, color, WebkitTextStroke: "8px #241726", paintOrder: "stroke fill", background: "rgba(255,255,255,0.0)" }}>{text}</span>
    </div>
  );
};

/** insert tangan: batang emas diselipkan ke celemek, batang perak diambil dari karung */
const SwapInsert: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const op = Math.min(ease(f / 5), ease((len - f) / 5));
  const k1 = easeIO(f, 4, 20); // emas masuk celemek
  const k2 = easeIO(f, 22, 40); // perak keluar karung
  const gold = { x: lerp(560, 300, k1), y: lerp(760, 1160, k1) };
  const silver = { x: lerp(820, 600, k2), y: lerp(1420, 800, k2) };
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <rect width="1080" height="1920" fill="#3a2418" />
        <rect x="0" y="1000" width="1080" height="920" fill="#6a4426" />
        <rect x="40" y="980" width="520" height="560" rx="30" fill="#5a3a20" stroke="#2a1a14" strokeWidth="10" />
        <path d="M80 1060 Q300 1110 520 1060" stroke="#2a1a14" strokeWidth="8" fill="none" />
        <ellipse cx="820" cy="1520" rx="230" ry="200" fill="#b8a070" stroke="#2a1a14" strokeWidth="10" />
        <rect x="700" y="1310" width="240" height="60" rx="20" fill="#8a7050" stroke="#2a1a14" strokeWidth="8" />
        <rect x={gold.x - 90} y={gold.y - 30} width="180" height="60" rx="8" fill="#f0c040" stroke="#2a1a14" strokeWidth="8" opacity={k1 > 0.95 ? 0 : 1} />
        <HandSvg x={gold.x + 30} y={gold.y + 40} rot={-30} s={1.2} grip={0.9} sleeve="#b89a6a" skin="#f7f4ee" />
        {k2 > 0 && <rect x={silver.x - 90} y={silver.y - 30} width="180" height="60" rx="8" fill="#d8dce2" stroke="#2a1a14" strokeWidth="8" />}
        {k2 > 0 && <HandSvg x={silver.x + 40} y={silver.y + 40} rot={20} s={1.2} grip={0.9} flip sleeve="#b89a6a" skin="#f7f4ee" />}
        <text x="540" y="470" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="90" fill={k2 > 0.5 ? "#d8dce2" : "#f0c040"} stroke="#241726" strokeWidth="8" paintOrder="stroke">{k2 > 0.5 ? "PERAK MASUK" : "EMAS DISEMBUNYIKAN"}</text>
      </svg>
    </AbsoluteFill>
  );
};

/** insert perbandingan: dua bejana, air tumpah sedikit vs banyak */
const CompareInsert: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const op = Math.min(ease(f / 6), ease((len - f) / 6));
  const k = easeIO(f, 6, 26);
  const V = (cx: number, lvl: number, spill: number, label: string, col: string) => (
    <g>
      <rect x={cx - 150} y={720} width={300} height={420} rx={20} fill="#3a2a1a" stroke="#241726" strokeWidth={10} />
      <rect x={cx - 135} y={1140 - 400 * lvl} width={270} height={400 * lvl} fill="#5aa8d8" />
      <ellipse cx={cx} cy={1220} rx={60 + 140 * spill} ry={14 + 24 * spill} fill="#5aa8d8" opacity={0.9} />
      <text x={cx} y={660} textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={64} fill={col} stroke="#241726" strokeWidth={7} paintOrder="stroke">{label}</text>
    </g>
  );
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <rect width="1080" height="1920" fill="rgba(20,14,10,0.86)" />
        {V(290, 0.92, 0.3 * k, "EMAS", "#f0c040")}
        {V(790, 0.92, 1.0 * k, "MAHKOTA", "#ffd23f")}
        <text x="290" y="1340" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={56} fill="#fff" stroke="#241726" strokeWidth={6} paintOrder="stroke">tumpah sedikit</text>
        <text x="790" y="1340" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={56} fill="#fff" stroke="#241726" strokeWidth={6} paintOrder="stroke">tumpah BANYAK</text>
        {f > 30 && <text x="540" y="1530" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={110} fill="#ff5a3a" stroke="#241726" strokeWidth={10} paintOrder="stroke" transform={`rotate(-5 540 1500)`}>ADA PERAKNYA!</text>}
      </svg>
    </AbsoluteFill>
  );
};

/* ================================================================== 1 HOOK (jalan kota) */
const shotsHook = (): Shot[] => {
  const base = { lat: "L5" as Lat, preset: "siang" as const, gaya: LUAR };
  const arc = (f: number, extra: Partial<BlobParams> = {}): BlobParams => ({ ...ARCHIMEDES_HANDUK, expr: "kaget", mouthOpen: 0.7 + 0.3 * Math.sin(f * 0.7), ...extra });
  return [
    { ...base, to: 48, a: { p: [1.8, -1.5, 0.6], l: [0, 6, 1.6], fov: 50, r: 4 }, b: { p: [2.3, -2.6, 0.7], l: [0.2, 4, 1.5], fov: 50, r: 3 },
      actors: (f) => {
        const t = travel(f, -14, 60, [-0.9, 6.2], [0.4, 1.6], ARCHIMEDES_HANDUK, H.arc, true);
        return [{ p: arc(f, { ...gaitFront(t.phase, 1, false, true), armL: [-150, 0], armR: [150, 0] }), at: [t.pos[0], t.pos[1], 0], h: H.arc },
          { p: { ...NENEK_WARGA, expr: "datar", turn: 0.5 }, at: [-2.0, 5.0, 0], h: H.nen }];
      },
      overlay: (f) => <TitleHook f={f} to={75} /> },
    { ...base, to: 96, a: { p: [-1.8, -0.4, 1.0], l: [-0.6, 3, 1.25], fov: 50, r: -2 }, b: { p: [1.4, -0.6, 1.0], l: [2.0, 3, 1.25], fov: 50, r: -3 },
      actors: (f) => {
        const t = travel(f, 40, 100, [-2.4, 3.0], [2.8, 3.0], ARCHIMEDES_HANDUK, H.arc, true);
        const drop = easeIO(f, 72, 82);
        return [{ p: arc(f, { ...gaitRun(t.phase, Math.max(0.4, t.amp)), expr: "senang" }), at: [t.pos[0], t.pos[1], 0], h: H.arc },
          { p: { ...NENEK_WARGA, expr: drop > 0 ? "kaget" : "datar", mouthOpen: drop, turn: -0.5, armL: [-40 - 100 * drop, -20], armR: [40 + 100 * drop, 20] }, at: [2.4, 4.8, 0], h: H.nen }];
      },
      overlay: (f) => <TitleHook f={f} to={75} /> },
    { ...base, to: 142, a: { p: [-1.7, 1.2, 1.0], l: [0.4, 8, 1.4], fov: 50, r: 3 }, b: { p: [-1.4, 0.6, 2.4], l: [0.5, 10, 1.2], fov: 52, r: 0 }, fg: "post", fgSide: -1,
      actors: (f) => {
        const t = travel(f, 90, 150, [0.3, 4.0], [0.6, 11.5], ARCHIMEDES_HANDUK, H.arc, true);
        return [{ p: arc(f, { ...gaitFront(t.phase, 1, true, true) }), at: [t.pos[0], t.pos[1], 0], h: H.arc },
          { p: { ...NENEK_WARGA, expr: "kaget", mouthOpen: 1, turn: 0.6, armL: [-150, 0], armR: [150, 0] }, at: [-1.3, 4.2, 0], h: H.nen }];
      } },
  ];
};

/* ================================================================== 2 PESANAN (aula takhta) */
const shotsPesanan = (): Shot[] => {
  const base = { lat: "L1" as Lat, preset: "siang" as const, interior: true, gaya: DALAM, shafts: SHAFT_ISTANA, pts: [[-2.9, 4.6, 1.6, 12], [2.9, 4.6, 1.6, 12]] as [number, number, number, number][], dust: { c: [-1.5, 1.5, 2.2] as V3, sz: [3, 3, 2] as V3 } };
  const rajaAt: V3 = [0, 5.55, 1.1];
  const kalX = (f: number) => travel(f, 0, 46, [3.4, 3.0], [1.45, 3.0], PANDAI_EMAS, H.kal);
  const reach = (f: number) => easeIO(f, 50, 62);
  const take = (f: number) => easeIO(f, 56, 68);
  const fly = (f: number) => easeIO(f, 68, 82);
  const pull = (f: number) => easeIO(f, 82, 96);
  const raja = (f: number): BlobParams => ({ ...HIERON, ...bSitFront(), expr: "datar", blink: blinkAt(f, 2), armR: [60 + 45 * reach(f) - 40 * fly(f), -50 + 30 * reach(f)] });
  const kal = (f: number): BlobParams => {
    const t = kalX(f);
    if (t.moving) return { ...PANDAI_EMAS, ...gaitWalk(t.phase, t.amp), expr: "senang" };
    return { ...PANDAI_EMAS, ...mixPose({ view: "side" }, bBowSide(), take(f) * (1 - pull(f) * 0.7)), view: "side", armR: [40 + 60 * take(f) - 65 * pull(f), -10 + 130 * pull(f)], armL: [30 + 50 * take(f) - 50 * pull(f), -10 + 110 * pull(f)], expr: pull(f) > 0.5 ? "licik" : "senang" };
  };
  const sack = <GoldSack s={1.2} />;
  const actors = (f: number): Actor[] => {
    const t = kalX(f);
    return [
      { p: raja(f), at: rajaAt, h: H.raja, item: fly(f) <= 0 ? { node: sack } : undefined },
      { p: kal(f), at: [t.pos[0], 3.0, 0.3], h: H.kal, flip: true, item: fly(f) >= 1 ? { node: sack } : undefined },
    ];
  };
  const fx: Fx = (f, ox, camPos) => {
    const k = fly(f);
    if (k <= 0 || k >= 1) return null;
    const a = blobHandWorld(raja(f), "R", bl(rajaAt[0], rajaAt[1], rajaAt[2]), H.raja, camPos);
    const b = blobHandWorld(kal(f), "R", bl(kalX(f).pos[0], 3.0, 0.3), H.kal, camPos, true);
    return <group position={flyAt(a, b, k, ox)} scale={1.5 * (H.raja / 2.1)}>{sack}</group>;
  };
  return [
    { ...base, to: 50, a: { p: [3.6, -4.2, 4.6], l: [0.2, 5, 1.5], fov: 52, r: 0 }, b: { p: [2.8, -2.8, 2.2], l: [0.6, 4.6, 1.4], fov: 50, r: -2 }, actors, fx },
    { ...base, to: 100, a: { p: [-3.5, -0.5, 2.2], l: [-0.1, 3.2, 1.4], fov: 54, r: -3 }, b: { p: [-3.1, -0.2, 2.0], l: [0.0, 3.3, 1.4], fov: 54, r: -2 }, actors, fx,
      overlay: (f) => <Label text="EMAS RAJA" f={f} at={EV["pes.mahkota"]} y={560} /> },
    { ...base, to: 142, a: { p: [2.7, 1.0, 1.6], l: [1.45, 3.0, 1.4], fov: 46, r: -3 }, b: { p: [2.4, 1.35, 1.55], l: [1.45, 3.0, 1.4], fov: 42, r: -4 },
      actors: (f) => [{ p: { ...PANDAI_EMAS, expr: f >= EV["pes.licik"] - 3 ? "licik" : "senang", turn: 0.55, armR: [-25, 120], armL: [25, -120], blink: blinkAt(f, 4) }, at: [1.45, 3.0, 0.3], h: H.kal, item: { node: sack, hand: "both", s: 0.8 } }] },
  ];
};

/* ================================================================== 3 CURANG (bengkel) */
const shotsCurang = (): Shot[] => {
  const base = { lat: "L2" as Lat, preset: "akrab" as const, interior: true, gaya: DALAM, pts: PTS_BENGKEL, dust: { c: [-1.5, 2.5, 1.5] as V3, sz: [3, 2, 2] as V3 } };
  const ambil = (f: number) => easeIO(f, 10, 26);
  const sembunyi = (f: number) => easeIO(f, 30, 46);
  return [
    { ...base, to: 55, a: { p: [-0.9, 0.3, 1.5], l: [1.3, 2.8, 1.05], fov: 50, r: 3 }, b: { p: [-0.3, 0.7, 1.35], l: [1.4, 2.8, 1.0], fov: 48, r: 2 },
      actors: (f) => [{ p: { ...PANDAI_EMAS, view: "side", pitch: 8 * ambil(f) - 4 * sembunyi(f), armR: [40 + 60 * ambil(f) - 90 * sembunyi(f), -40 + 80 * sembunyi(f)], armL: [30, -40], expr: "licik", blink: blinkAt(f, 6) }, at: [0.85, 2.6, 0], h: H.kal,
        item: f >= 14 ? { node: <GoldBar />, hand: "R" } : undefined }] },
    { ...base, to: 100, a: { p: [0.1, 0.9, 1.3], l: [1.9, 2.8, 1.0], fov: 46 }, b: { p: [0.1, 0.9, 1.3], l: [1.9, 2.8, 1.0], fov: 46 }, actors: () => [], overlay: (f) => <SwapInsert f={f - 55} len={45} /> },
    { ...base, to: 175, a: { p: [-2.7, -0.5, 0.7], l: [-1.1, 1.5, 0.75], fov: 50, r: -4 }, b: { p: [-2.1, -0.9, 0.8], l: [-1.0, 1.5, 0.8], fov: 48, r: -3 }, fg: "edge", fgSide: -1,
      actors: (f) => {
        const hit = Math.abs(Math.sin((f - 100) * 0.32));
        return [{ p: { ...PANDAI_EMAS, ...bCrouchSide(), armR: [110 + 60 * hit, 30], expr: "licik", sweat: f > 140 }, at: [-1.55, 1.4, 0], h: H.kal, item: { node: <Hammer />, hand: "R", rot: [0, 0, 0.6] } }];
      },
      fx: (f, ox) => <group position={bl(-0.6, 1.4, 1.0, ox)}><Crown s={1.1} silver={1} /></group> },
  ];
};

/* ================================================================== 4 MASALAH (aula → ruang kerja malam) */
const shotsMasalah = (): Shot[] => {
  const aula = { lat: "L1" as Lat, preset: "siang" as const, interior: true, gaya: DALAM, shafts: SHAFT_ISTANA };
  const malam = { lat: "L3" as Lat, preset: "malam" as const, interior: true, gaya: MALAM, pts: PTS_MALAM, dust: { c: [0.5, 1.5, 1.3] as V3, sz: [2, 2, 1.2] as V3 } };
  const fly = (f: number) => easeIO(f, 84, 98);
  const rajaAt: V3 = [1.6, 0.6, 0];
  const arcAt: V3 = [2.45, 0.0, 0];
  const raja = (f: number, back = false): BlobParams => ({ ...HIERON, expr: "marah", turn: back ? 0 : 0.45, view: back ? "back" : "front", mouthOpen: mouth("masalah", 0, f), armR: f < EV["mas.buktikan"] ? [70, -60] : [95 - 50 * fly(f), -20], blink: blinkAt(f, 2) });
  const arc = (f: number): BlobParams => ({ ...ARCHIMEDES, view: "side", expr: fly(f) > 0.5 ? "takut" : "datar", sweat: fly(f) > 0.8, armR: [60 + 30 * easeIO(f, 78, 90), -20 - 60 * easeIO(f, 98, 112)], blink: blinkAt(f, 3) });
  const crown = <Crown s={1.0} silver={1} />;
  const fx: Fx = (f, ox, camPos) => {
    const k = fly(f);
    if (k <= 0 || k >= 1) return null;
    const back = f >= 70;
    const a = blobHandWorld(raja(f, back), "R", bl(...rajaAt), H.raja, camPos);
    const b = blobHandWorld(arc(f), "R", bl(...arcAt), H.arc, camPos, true);
    return <group position={flyAt(a, b, k, ox, 0.08)} scale={1.5 * (H.raja / 2.1)}>{crown}</group>;
  };
  return [
    { ...aula, to: 70, a: { p: [0.5, -2.7, 0.7], l: [2.0, 0.4, 1.45], fov: 50, r: 4 }, b: { p: [1.2, -3.0, 0.85], l: [2.2, 0.3, 1.4], fov: 48, r: 3 }, fg: "post", fgSide: -1,
      actors: (f) => [{ p: raja(f), at: rajaAt, h: H.raja, item: { node: crown } }, { p: arc(f), at: arcAt, h: H.arc, flip: true }],
      overlay: (f) => <Label text="TANPA MERUSAK!" f={f} at={EV["mas.merusak"]} y={480} color="#ff5a3a" /> },
    { ...aula, to: 131, a: { p: [0.6, 2.2, 2.0], l: [2.45, 0.0, 1.3], fov: 46, r: -2 }, b: { p: [0.85, 1.9, 1.9], l: [2.45, 0.0, 1.3], fov: 44, r: -3 }, fx,
      actors: (f) => [{ p: raja(f, true), at: rajaAt, h: H.raja, item: fly(f) <= 0 ? { node: crown } : undefined }, { p: arc(f), at: arcAt, h: H.arc, flip: true, item: fly(f) >= 1 ? { node: crown } : undefined }],
      overlay: (f) => <Label text="TANPA MERUSAK!" f={f} at={EV["mas.merusak"]} y={480} color="#ff5a3a" /> },
    { ...malam, to: 200, a: { p: [2.6, -2.4, 1.7], l: [0.5, 1.0, 0.95], fov: 50, r: -3 }, b: { p: [2.0, -1.9, 1.45], l: [0.3, 1.0, 0.95], fov: 48, r: -2 },
      actors: (f) => {
        const t = travel(f, 131, 190, [1.3, 0.3], [-0.4, 0.3], ARCHIMEDES, H.arc);
        return [{ p: { ...ARCHIMEDES, ...(t.moving ? gaitWalk(t.phase, t.amp) : { view: "side" as const }), expr: "sedih", sweat: true, blink: blinkAt(f, 3) }, at: [t.pos[0], t.pos[1], 0], h: H.arc, flip: true }];
      },
      fx: (f, ox) => <group position={bl(0.7, 1.4, 0.98, ox)}><Crown s={1.1} silver={1} /></group> },
    { ...malam, to: 261, a: { p: [2.7, -0.8, 2.1], l: [1.4, 0.6, 0.85], fov: 48, r: 2 }, b: { p: [2.2, -1.1, 1.15], l: [1.45, 0.6, 0.95], fov: 44, r: 4 },
      actors: (f) => [{ p: { ...ARCHIMEDES, ...bSitSide(), expr: "sedih", armL: [30, 50], armR: [150, 50], headTilt: 8 + 4 * Math.sin(f * 0.08), sweat: true, blink: blinkAt(f, 3) }, at: [1.45, 0.6, 0.13], h: H.arc, flip: true }],
      fx: (f, ox) => <group position={bl(0.7, 1.4, 0.98, ox)}><Crown s={1.1} silver={1} /></group> },
  ];
};

/* ================================================================== 5 BAK (pemandian) */
const shotsBak = (): Shot[] => {
  const base = { lat: "L4" as Lat, preset: "siang" as const, interior: true, gaya: DALAM, shafts: SHAFT_THOLOS, dust: { c: [0.2, 1.2, 1.5] as V3, sz: [2, 2, 2] as V3 } };
  const tilt = (f: number) => easeIO(f, 8, 22) - easeIO(f, 60, 72);
  const daf = (f: number): BlobParams => ({ ...DAFNE, view: "side", pitch: 6 * tilt(f), armR: [40 + 45 * tilt(f), -30 + 10 * tilt(f)], armL: [20 + 50 * tilt(f), -40], expr: "senang", mouthOpen: mouth("bak", 0, f), blink: blinkAt(f, 7) });
  const arcP = (f: number): { p: BlobParams; at: V3 } => {
    const tr = travel(f, 0, 40, [-1.6, 1.25], [-0.65, 1.25], ARCHIMEDES_HANDUK, H.arc);
    const step = easeIO(f, 70, 84);
    const x = f < 70 ? tr.pos[0] : -0.65 + 0.95 * step;
    const z = 0.12 * step + Math.sin(step * Math.PI) * 0.38;
    const turn = easeIO(f, 84, 90);
    const sit = easeIO(f, 90, 108);
    let pose: Partial<BlobParams>;
    if (f < 70) pose = tr.moving ? gaitWalk(tr.phase, tr.amp) : { view: "side" };
    else if (f < 87) pose = { ...mixPose({ view: "side" }, { view: "side", legL: [10, -60], legR: [70, -100], armL: [-20, 10], armR: [40, 10], pitch: 8 }, Math.sin(step * Math.PI)), view: "side" };
    else pose = { ...mixPose({ turn: 0.7 * (1 - turn) }, bSitFront(), sit), view: "front", turn: 0.7 * (1 - turn) };
    const kaget = f > 138;
    return { p: { ...ARCHIMEDES_HANDUK, ...pose, expr: kaget ? "kaget" : "datar", blink: blinkAt(f, 5) }, at: [x, 1.25, z] };
  };
  const actors = (f: number): Actor[] => {
    const a = arcP(f);
    return [{ p: a.p, at: a.at, h: H.arc }, { p: daf(f), at: [1.05, 0.9, 0], h: H.daf, flip: true, item: { node: <Jug tilt={tilt(f) * 0.7} pour={tilt(f) > 0.35} />, s: 1.0 } }];
  };
  const fx: Fx = (f, ox) => {
    const sp = easeIO(f, EV["bak.tumpah"] - 4, EV["bak.tumpah"] + 26);
    return (
      <group position={bl(0.3, 1.2, 0, ox)}>
        <Puddle r={1.6} k={0.35 + 0.65 * sp} />
        <group position={[0, 0.62, 0]}><Splash t={(f - (EV["bak.tumpah"] - 6)) / 24} n={18} size={1.1} /></group>
      </group>
    );
  };
  return [
    { ...base, to: 70, a: { p: [1.9, -2.1, 2.4], l: [0.2, 1.1, 0.8], fov: 52, r: 2 }, b: { p: [1.2, -2.5, 2.0], l: [0.1, 1.1, 0.8], fov: 52, r: 3 }, actors, fx },
    { ...base, to: 112, a: { p: [-1.0, -1.6, 0.9], l: [0.3, 1.25, 0.9], fov: 48, r: -3 }, b: { p: [-0.65, -1.2, 0.95], l: [0.3, 1.25, 0.95], fov: 46, r: -4 }, actors, fx },
    { ...base, to: 150, a: { p: [1.2, -0.9, 1.5], l: [0.3, 1.25, 1.25], fov: 46, r: 2 }, b: { p: [0.9, -0.6, 1.45], l: [0.3, 1.25, 1.3], fov: 42, r: 3 }, actors, fx },
  ];
};

/* ================================================================== 6 EUREKA (bak → jalan) */
const shotsEureka = (): Shot[] => {
  const bak = { lat: "L4" as Lat, preset: "siang" as const, interior: true, gaya: DALAM, shafts: SHAFT_THOLOS };
  const puddle: Fx = (f, ox) => (
    <group position={bl(0.3, 1.2, 0, ox)}>
      <Puddle r={1.6} k={1} />
      <group position={[0, 0.62, 0]}><Splash t={(f - 64) / 24} n={22} size={1.3} seed={3} /></group>
    </group>
  );
  const ide = (f: number) => f >= EV["eur.tubuhku"] - 3;
  return [
    { ...bak, to: 62, a: { p: [-0.6, -0.8, 1.5], l: [0.3, 1.25, 1.3], fov: 46, r: -3 }, b: { p: [0.3, -0.9, 1.6], l: [0.3, 1.25, 1.35], fov: 42, r: 3 },
      actors: (f) => [{ p: { ...ARCHIMEDES_HANDUK, ...bSitFront(), expr: ide(f) ? "senang" : "kaget", mouthOpen: mouth("eureka", 0, f), armL: [-40, -20], armR: ide(f) ? [140, 30] : [40, 20] }, at: [0.3, 1.25, 0.12], h: H.arc }],
      fx: puddle, overlay: (f) => <Label text="AIR TUMPAH = BESAR TUBUH!" f={f} at={EV["eur.tubuhku"]} y={470} /> },
    { ...bak, to: 100, a: { p: [-0.7, -3.2, 0.85], l: [0.3, 1.2, 1.45], fov: 54, r: 5 }, b: { p: [-0.2, -2.9, 1.05], l: [0.3, 0.9, 1.45], fov: 54, r: 3 },
      actors: (f) => {
        const crouch = easeIO(f, 60, 66) - easeIO(f, 66, 70);
        const up = f < 68 ? 0 : Math.sin(Math.min(1, (f - 68) / 26) * Math.PI);
        const pose = mixPose(mixPose(bSitFront(), { thighK: 0.5, legL: [-20, 20], legR: [20, -20] }, crouch), bJump(), up > 0.05 ? ease(Math.min(1, up * 2)) : 0);
        const y = 1.25 - 1.4 * easeIO(f, 68, 94);
        return [{ p: { ...ARCHIMEDES_HANDUK, ...pose, ground: true, bob: 240 * up, expr: "senang", mouthOpen: Math.max(0.6, mouth("eureka", 0, f)) }, at: [0.3, y, 0.12 * (1 - easeIO(f, 68, 94))], h: H.arc },
          { p: { ...DAFNE, expr: "kaget", turn: 0.5, mouthOpen: easeIO(f, 70, 78) }, at: [-0.6, 0.4, 0], h: H.daf, item: { node: <Towel />, hand: "R" } }];
      },
      fx: puddle, overlay: (f) => <Label text="EUREKA!" f={f} at={EV["eur.eureka"]} y={440} color="#ffd23f" rot={-6} /> },
    { lat: "L5", preset: "siang", gaya: LUAR, to: 163, a: { p: [-2.3, -1.0, 1.0], l: [-1.0, 3.5, 1.2], fov: 52, r: -3 }, b: { p: [2.0, -0.7, 1.05], l: [2.5, 3.5, 1.2], fov: 52, r: -2 },
      actors: (f) => {
        const t = travel(f, 98, 168, [-2.8, 3.0], [3.0, 3.0], ARCHIMEDES_HANDUK, H.arc, true);
        const d = travel(f, 106, 170, [-3.4, 2.6], [1.8, 2.6], DAFNE, H.daf, true);
        return [{ p: { ...ARCHIMEDES_HANDUK, ...gaitRun(t.phase, Math.max(0.4, t.amp)), expr: "senang", mouthOpen: 0.8, armR: [150, 0] }, at: [t.pos[0], t.pos[1], 0], h: H.arc },
          { p: { ...DAFNE, ...gaitRun(d.phase, Math.max(0.4, d.amp)), expr: "kaget", mouthOpen: mouth("eureka", 1, f), armR: [100, -20] }, at: [d.pos[0], d.pos[1], 0], h: H.daf, item: { node: <Towel flap={0.6} />, hand: "R" } },
          { p: { ...NENEK_WARGA, expr: "kaget", mouthOpen: 1, turn: -0.4, armL: [-150, 0], armR: [150, 0] }, at: [1.2, 5.0, 0], h: H.nen }];
      } },
  ];
};

/* ================================================================== 7 UJI + punchline (bejana → aula → jalan, menyambung ke hook) */
const shotsUji = (): Shot[] => {
  const bej = { lat: "L6" as Lat, preset: "akrab" as const, interior: true, gaya: DALAM, pts: [[-3.0, 2.4, 1.6, 10], [3.0, 2.4, 1.6, 10]] as [number, number, number, number][] };
  const lvL = (f: number) => 0.78 + 0.1 * easeIO(f, EV["uji.sedikit"] - 12, EV["uji.sedikit"] + 6);
  const lvR = (f: number) => 0.78 + 0.22 * easeIO(f, EV["uji.banyak"] - 22, EV["uji.banyak"] - 4);
  const vessels: Fx = (f, ox) => (
    <>
      {[[-0.85, lvL(f)], [0.85, lvR(f)]].map(([x, lv], i) => (
        <React.Fragment key={i}>
          <group position={bl(x, 0.6, 0.67, ox)}><CutWater r={0.37} h={0.72} level={Math.min(1, lv)} /></group>
          <group position={bl(x, 0.6, 0.63, ox)}><VesselInk r={0.42} h={0.8} /></group>
        </React.Fragment>
      ))}
      <group position={bl(0.85, 0.6, 0.6, ox)}><Puddle r={0.62} k={easeIO(f, EV["uji.banyak"] - 8, EV["uji.banyak"] + 10)} /></group>
      <group position={bl(0.85, 0.6, 1.4, ox)}><Splash t={(f - (EV["uji.banyak"] - 10)) / 22} n={12} size={0.6} seed={5} /></group>
      <group position={bl(-0.85, 0.6, 1.4, ox)}><Splash t={(f - (EV["uji.sedikit"] - 12)) / 18} n={6} size={0.35} seed={7} /></group>
      {f >= 34 && <group position={bl(-0.85, 0.6, 0.85, ox)}><GoldBar s={1.4} /></group>}
      {f >= EV["uji.banyak"] - 22 && <group position={bl(0.85, 0.6, 0.9, ox)}><Crown s={1.3} silver={1} /></group>}
    </>
  );
  const arcBej = (f: number): Actor => {
    const toR = easeIO(f, 50, 62);
    return { p: { ...ARCHIMEDES, view: "front", turn: -0.4 + 0.8 * toR, expr: f > EV["uji.banyak"] ? "senang" : "datar", armR: [60 + 20 * toR, -60], armL: [-60 + 20 * toR, 60], blink: blinkAt(f, 3) }, at: [lerp(-0.35, 0.35, toR), 1.75, 0], h: H.arc,
      item: f < 34 ? { node: <GoldBar />, hand: "L" } : f < EV["uji.banyak"] - 22 && f > 46 ? { node: <Crown silver={1} />, hand: "R" } : undefined };
  };
  return [
    { ...bej, to: 55, a: { p: [-0.7, -1.9, 3.4], l: [-0.4, 0.8, 0.8], fov: 50, r: 2 }, b: { p: [-0.4, -2.4, 2.6], l: [-0.3, 0.8, 0.85], fov: 50, r: 3 }, fx: vessels,
      actors: (f) => [arcBej(f), { p: { ...HIERON, expr: "datar", turn: 0.5 }, at: [-1.4, 2.4, 0], h: H.raja }] },
    { ...bej, to: 112, a: { p: [1.9, -1.8, 2.1], l: [0.5, 0.7, 0.9], fov: 48, r: -3 }, b: { p: [1.3, -2.3, 2.3], l: [0.3, 0.7, 0.9], fov: 48, r: -2 }, fx: vessels,
      actors: (f) => [arcBej(f), { p: { ...HIERON, expr: f > EV["uji.banyak"] ? "kaget" : "datar", turn: 0.5, mouthOpen: f > EV["uji.banyak"] ? 0.8 : 0 }, at: [-1.4, 2.4, 0], h: H.raja }] },
    { ...bej, to: 160, a: { p: [1.3, -2.3, 2.3], l: [0.3, 0.7, 0.9], fov: 48 }, b: { p: [0.6, -2.6, 2.6], l: [0.0, 0.7, 0.9], fov: 50 }, fx: vessels,
      actors: (f) => [arcBej(f), { p: { ...HIERON, expr: "marah", turn: 0.5 }, at: [-1.4, 2.4, 0], h: H.raja }], overlay: (f) => <CompareInsert f={f - 112} len={48} /> },
    { lat: "L1", preset: "siang", interior: true, gaya: DALAM, shafts: SHAFT_ISTANA, to: 214, a: { p: [0.1, -1.6, 1.3], l: [1.4, 1.5, 1.2], fov: 46, r: -4 }, b: { p: [0.9, -1.9, 1.45], l: [1.9, 1.5, 1.2], fov: 46, r: -3 },
      actors: (f) => {
        const j = travel(f, 160, 186, [3.0, 1.9], [1.95, 1.7], PENJAGA, H.jaga);
        const drag = easeIO(f, 190, 214);
        return [{ p: { ...PANDAI_EMAS, expr: "meringis", sweat: true, turn: -0.4, armL: [-120, 0], armR: drag > 0 ? [80, -10] : [120, 0] }, at: [1.2 + 1.4 * drag, 1.2, 0], h: H.kal },
          { p: { ...PENJAGA, ...(j.moving ? gaitWalk(j.phase, j.amp) : { view: "side" as const, armR: [90, -10] }), expr: "marah" }, at: [j.pos[0] + 1.4 * drag, j.pos[1], 0], h: H.jaga, flip: drag <= 0 },
          { p: { ...HIERON, expr: "marah", turn: 0.5, armR: [-140, 0] }, at: [-0.4, 2.4, 0], h: H.raja }];
      },
      overlay: (f) => <Label text="DITANGKAP!" f={f} at={EV["uji.ditangkap"]} y={480} color="#ff5a3a" /> },
    // punchline: Archimedes masih berhanduk berlari mendekat; frame terakhir = frame pertama hook (loop)
    { lat: "L5", preset: "siang", gaya: LUAR, to: 312, a: { p: [2.6, -3.6, 0.9], l: [0.0, 9, 1.6], fov: 50, r: 2 }, b: { p: [1.8, -1.5, 0.6], l: [0, 6, 1.6], fov: 50, r: 4 },
      actors: (f) => {
        const t = travel(f, 214, 328, [-0.5, 16], [-0.9, 6.2], ARCHIMEDES_HANDUK, H.arc, true);
        return [{ p: { ...ARCHIMEDES_HANDUK, ...gaitFront(t.phase, 1, false, true), expr: "kaget", mouthOpen: 0.8, armL: [-150, 0], armR: [150, 0] }, at: [t.pos[0], t.pos[1], 0], h: H.arc },
          { p: { ...NENEK_WARGA, expr: "datar", turn: 0.5 }, at: [-2.0, 5.0, 0], h: H.nen }];
      },
      overlay: (f) => (f > 282 ? <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 30, color: "#fff", opacity: 0.85, textShadow: "0 2px 6px #000" }}>Kisah menurut Vitruvius (±200 thn kemudian)</div> : null) },
  ];
};

const mk = (fn: () => Shot[]): React.FC => () => <SceneRunner shots={fn()} />;
export const EU_SCENES: Record<Sc, React.FC> = {
  hook: mk(shotsHook), pesanan: mk(shotsPesanan), curang: mk(shotsCurang), masalah: mk(shotsMasalah), bak: mk(shotsBak), eureka: mk(shotsEureka), uji: mk(shotsUji),
};
void DUR; void Stick; void bJump;

/* caption 1-2 kata; Ara berwarna merah muda */
export const EuCaptions: React.FC = () => {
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
