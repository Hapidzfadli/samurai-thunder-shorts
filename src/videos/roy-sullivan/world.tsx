/* ================================================================== */
/* Dunia 3D 60 fps "DIA TERSAMBAR PETIR 7 KALI" (Roy Sullivan)         */
/* Set per klausa narasi; kamera freestyle roll=0 + Steadicam;         */
/* sambaran petir terjadwal (STRIKES) menerangi seluruh set.           */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { addSteadicamBreathing, addTremor, evaluateCamShots } from "../../camera";
import type { Cam, CamKey } from "../../camera";
import { atSceneOf, e01, KitProp } from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import { RetroCard, RetroInHand, CARD, ACTIONS, eatLift, retroRigInfo, beanCanvasToWorld } from "../../characters";
import type { RetroParams } from "../../characters";
import { LatarRoy, SET_ORIGIN, setIsStorm, bukitY } from "./latar";
import type { SetId } from "./latar";
import { actL } from "./motion";
import { ROY, ATASAN } from "./cast";
import { BayanganKontak, tintTokoh, Bara } from "./sinema";
import { ApiKepala, ArusTubuh, Asap, Gelombang, Percikan, Petir, Siraman, flashAt } from "./petir";
import timing from "./data/timing.json";

export const ROY_FPS = timing.fps;
export const ROY_FRAMES = timing.total;
export const ROY_SCENES = timing.scenes as Record<string, SceneSpan>;
const SC = ROY_SCENES;
const LINES = timing.lines as TimingLine[];
export const royAt = (n: string, fr: number) => atSceneOf(SC, n, fr);
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#cfe0ff", lightSide: 1 };
export const L = (sc: string, i: number) => LINES.find((l) => l.scene === sc && l.idx === i)!;
const Lf = (sc: string, i: number) => L(sc, i).from;
const add = (a: Vec3, o: Vec3): Vec3 => [a[0] + o[0], a[1] + o[1], a[2] + o[2]];
const sub = (a: Vec3, o: Vec3): Vec3 => [a[0] - o[0], a[1] - o[1], a[2] - o[2]];
const lerp3 = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const win = (f: number, a: number, b: number) => f >= a && f < b;

/* ------------------------------------------------------------------ segmen cerita (set + "beat") */
type Beat = "hook" | "nama" | "menara" | "sepatu" | "truk" | "alis" | "rumah" | "pos" | "kaleng" | "lotre" | "atasan" | "awan" | "siram" | "mancing" | "beruang" | "pukul";
const B = (b: Beat, set: SetId, a: number): { b: Beat; set: SetId; a: number } => ({ b, set, a });
export const BEATS = [
  B("hook", "jalan", 0),
  B("nama", "menara", SC.s02_awal.from),
  B("menara", "menara", Lf("s02_awal", 1)),
  B("sepatu", "menara", Lf("s02_awal", 2)),
  B("truk", "jalan", SC.s03_eskalasi.from),
  B("alis", "jalan", Lf("s03_eskalasi", 1)),
  B("rumah", "rumah", Lf("s03_eskalasi", 2) - 6),
  B("pos", "pos", Lf("s03_eskalasi", 3) - 6),
  B("kaleng", "jalan", Lf("s03_eskalasi", 4) - 6),
  B("lotre", "lotre", SC.s04_analogi.from),
  B("atasan", "jalan", Lf("s04_analogi", 1) - 6),
  B("awan", "jalan", SC.s05_klimaks.from),
  B("siram", "jalan", Lf("s05_klimaks", 1) - 4),
  B("mancing", "kolam", Lf("s05_klimaks", 2) - 6),
  B("beruang", "kolam", Lf("s05_klimaks", 3) - 6),
  B("pukul", "kolam", Lf("s05_klimaks", 4) - 4),
];
export const beatAt = (f: number) => { let r = BEATS[0]; for (const x of BEATS) if (f >= x.a) r = x; return r; };
const beatEnd = (b: Beat) => { const i = BEATS.findIndex((x) => x.b === b); return i < BEATS.length - 1 ? BEATS[i + 1].a : ROY_FRAMES; };
const beatStart = (b: Beat) => BEATS.find((x) => x.b === b)!.a;
const prog = (f: number, b: Beat) => Math.min(1, Math.max(0, (f - beatStart(b)) / Math.max(1, beatEnd(b) - beatStart(b))));

/* ------------------------------------------------------------------ jadwal sambaran (frame, set, target lokal, nomor sambaran) */
type Strike = { f: number; set: SetId; to: Vec3; n?: number; seed: number; thick?: number; light?: number };
const ROY_HOOK: Vec3 = [1.0, 0, 2.2];
const ROY_POND: Vec3 = [-1.4, 0, -0.6];
const sAwan = L("s05_klimaks", 0);
export const STRIKES: Strike[] = [
  { f: -3, set: "jalan", to: [ROY_HOOK[0], 2.0, ROY_HOOK[2]], seed: 3, n: 7, light: 0.25, thick: 0.4 },
  { f: 160, set: "jalan", to: [-9, 9, -20], seed: 5 },
  { f: Lf("s02_awal", 1) + 18, set: "menara", to: [0, 15.2, -6], seed: 11 },
  { f: Lf("s02_awal", 1) + 58, set: "menara", to: [0.6, 14.6, -6.4], seed: 12 },
  { f: Lf("s02_awal", 2) + 4, set: "menara", to: [2.6, 0.4, -2.2], seed: 13, n: 1, thick: 1.3, light: 0.25 },
  { f: Lf("s03_eskalasi", 0) + 60, set: "jalan", to: [0, 1.9, -14], seed: 21, n: 2 },
  { f: Lf("s03_eskalasi", 2) + 22, set: "rumah", to: [5.6, 9.8, -4], seed: 31, n: 3 },
  { f: Lf("s03_eskalasi", 3) + 6, set: "pos", to: [-2.5, 6, -9], seed: 41, n: 4 },
  { f: sAwan.to - 26, set: "jalan", to: [0.6, 2.0, 1.0], seed: 51, n: 5, thick: 1.3 },
  { f: Lf("s05_klimaks", 2) + 34, set: "kolam", to: [ROY_POND[0], 2.0, ROY_POND[2]], seed: 61, n: 7, thick: 1.2 },
];
/** frame munculnya tiap nomor sambaran (untuk HUD penghitung); #6 (1976, pergelangan kaki) tidak diadegankan, dihitung di HUD saja */
export const COUNT_AT: [number, number][] = ([
  ...STRIKES.filter((s) => s.n && s.f > 10).map((s) => [s.f, s.n!] as [number, number]),
  [Lf("s05_klimaks", 2) - 40, 6] as [number, number],
] as [number, number][]).sort((a, b) => a[0] - b[0]);
const strikesIn = (set: SetId) => STRIKES.filter((s) => s.set === set).map((s) => s.f);
export const flashOf = (f: number, set: SetId) => flashAt(f, strikesIn(set)) * (set === "pos" ? 0.6 : 1);

/* ------------------------------------------------------------------ TERSETRUM: kerangka berkedip, badan kaku bergetar */
export const ZAP_DUR = 46;
const sN = (n: number) => STRIKES.find((x) => x.n === n && x.f > 10)!.f;
/** frame mulai Roy tersetrum (hook + sambaran 1,2,3,4,5,7) */
export const ZAPS: number[] = [0, sN(1), sN(2), sN(3) + 6, sN(4), sN(5), sN(7)];
/** frame relatif dalam masa tersetrum, atau -1 */
export const zapAt = (f: number) => { for (const z of ZAPS) if (f >= z && f < z + ZAP_DUR) return f - z; return -1; };
/** antisipasi: 0..1 selama 26 frame sebelum sambaran (rambut berdiri, listrik statis, kamera mendekat) */
export const PRE = 26;
export const preAt = (f: number) => { for (const z of ZAPS) if (z > 0 && f >= z - PRE && f < z) return (f - (z - PRE)) / PRE; return 0; };
/** follow-through: frame sesudah masa setrum (mendarat memantul + mata pusing), atau -1 */
const postAt = (f: number) => { for (const z of ZAPS) { const t = f - z - ZAP_DUR; if (t >= 0 && t < 44) return t; } return -1; };
const jr = (f: number, i: number) => { const x = Math.sin(Math.floor(f / 2) * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; };
/** pose tersetrum: lengan & kaki terentang kaku bergetar, kerangka tampak berkedip tiap 3 frame */
const zapPose = (p: RetroParams, t: number, f: number): RetroParams => ({
  ...p, view: "front", expr: "kaget", mouthOpen: 1, blink: false, sweat: true,
  armL: [-150 + jr(f, 1) * 44, -28 + jr(f, 2) * 50], armR: [150 + jr(f, 3) * 44, 28 + jr(f, 4) * 50],
  legL: [30 + jr(f, 5) * 18, -16 + jr(f, 6) * 20], legR: [-30 + jr(f, 7) * 18, 16 + jr(f, 8) * 20],
  headTilt: jr(f, 9) * 18, squash: -0.1 + jr(f, 10) * 0.12,
  xray: t < 38 && Math.floor(t / 3) % 2 === 0 ? 1 : 0, soot: Math.max(p.soot ?? 0, Math.min(1, t / 10)),
});

/* ------------------------------------------------------------------ kamera per beat (koordinat lokal set) */
type Shot = { a: number; b: number; pa: Vec3; la: Vec3; fa: number; pb: Vec3; lb: Vec3; fb: number };
const SH = (a: number, b: number, pa: Vec3, la: Vec3, fa: number, pb: Vec3, lb: Vec3, fb: number): Shot => ({ a, b, pa, la, fa, pb, lb, fb });
const bS = beatStart, bE = beatEnd;
const mid = (b: Beat, k: number) => Math.round(bS(b) + (bE(b) - bS(b)) * k);
const SHOTS: Shot[] = [
  // HOOK: dekat wajah terbakar → mundur memperlihatkan truk & badai (rendah, heroik)
  SH(0, mid("hook", 0.45), [1.2, 1.6, 6.0], [0.9, 1.45, 2.2], 40, [1.6, 1.4, 7.6], [0.7, 1.5, 1.8], 44),
  SH(mid("hook", 0.45), bE("hook"), [3.0, 0.8, 7.2], [0.2, 1.6, 1.0], 48, [2.6, 0.9, 7.8], [0.0, 1.6, 0.8], 48),
  // NAMA: Roy melambai di depan menara (sudut rendah memperlihatkan menara di atas)
  SH(bS("nama"), bE("nama"), [1.2, 1.4, 4.6], [0.4, 2.0, 0.4], 50, [0.8, 1.3, 4.2], [0.4, 2.2, 0.4], 50),
  // MENARA: lebar, menara disambar berulang, Roy berlari keluar
  SH(bS("menara"), bE("menara"), [-7, 3.5, 16], [0, 7, -4], 54, [-5, 3.0, 14], [0, 7.5, -4], 52),
  // SEPATU: rendah di kaki, sepatu berasap
  SH(bS("sepatu"), bE("sepatu"), [2.8, 0.55, 4.4], [1.6, 0.95, 0.6], 50, [2.4, 0.6, 4.0], [1.6, 1.1, 0.6], 50),
  // TRUK: kamera rendah tepi jalan, truk mendekat
  SH(bS("truk"), bE("truk"), [3.2, 0.8, 4], [0, 1.4, -14], 44, [3.4, 0.9, 3.2], [0, 1.3, -6], 46),
  // ALIS: close-up wajah Roy di jendela truk
  SH(bS("alis"), bE("alis"), [1.8, 1.75, -3.6], [1.0, 1.6, -6.2], 36, [1.6, 1.75, -4.1], [1.0, 1.65, -6.2], 32),
  // RUMAH: halaman, tiang trafo disambar, percikan ke bahu
  SH(bS("rumah"), bE("rumah"), [-1.5, 2.2, 7], [2.5, 3.5, -3], 54, [0.2, 1.6, 4.4], [1.6, 1.6, -1.2], 46),
  // POS: interior, rambut terbakar, ke wastafel
  SH(bS("pos"), bE("pos"), [0.2, 1.9, 3.2], [2.2, 1.4, -4.6], 52, [2.2, 1.8, 1.4], [4.2, 1.4, -5.0], 46),
  // KALENG: Roy berjalan bangga membawa kaleng (tracking samping)
  SH(bS("kaleng"), bE("kaleng"), [3.0, 1.4, 4.2], [-0.6, 1.3, 1.0], 46, [3.0, 1.4, -2.6], [-0.6, 1.3, -5.2], 46),
  // LOTRE: lurus depan panggung terang
  SH(bS("lotre"), bE("lotre"), [1.4, 2.6, 4.4], [0.8, 2.9, -6], 52, [1.6, 2.5, 3.6], [0.9, 2.8, -6], 50),
  // ATASAN: dua orang di jalan, atasan kabur
  SH(bS("atasan"), bE("atasan"), [-3.2, 1.5, 6.5], [0.4, 1.4, -1], 46, [-2.6, 1.6, 6], [0.8, 1.4, -2.5], 46),
  // AWAN: rendah menatap awan yang mengikuti, lalu sambaran
  SH(bS("awan"), bE("awan"), [3.4, 1.0, 8.0], [0.8, 3.4, -1], 54, [2.6, 1.1, 6.4], [0.6, 2.4, 0.4], 50),
  // SIRAM: callback hook, dekat
  SH(bS("siram"), bE("siram"), [2.6, 1.6, 5.4], [0.5, 1.6, 1.0], 40, [1.8, 1.6, 4.8], [0.5, 1.7, 1.0], 38),
  // MANCING: tepi kolam, sambaran ke-7
  SH(bS("mancing"), bE("mancing"), [3.6, 7.5, 7.0], [-1.0, 0.6, -3.0], 50, [1.6, 1.4, 4.0], [-1.2, 1.5, -1.4], 44),
  // BERUANG: beruang datang dari kanan
  SH(bS("beruang"), bE("beruang"), [1.6, 1.6, 7.6], [0.5, 1.0, -1.2], 56, [1.3, 1.6, 7.0], [0.3, 1.0, -1.2], 54),
  // PUKUL: lebar dua tokoh, hold akhir
  SH(bS("pukul"), ROY_FRAMES, [1.4, 1.7, 7.4], [0.4, 1.1, -1.0], 56, [1.0, 1.7, 6.6], [0.1, 1.2, -0.9], 52),
];
const KEYS: CamKey[] = SHOTS.flatMap((s) => [[s.a, ...s.pa, ...s.la, s.fa] as CamKey, [Math.max(s.a + 1, s.b - 1), ...s.pb, ...s.lb, s.fb] as CamKey]);
const CUTS = [...new Set(SHOTS.map((s) => s.b))].filter((x) => x < ROY_FRAMES);

/* ------------------------------------------------------------------ tokoh */
type Sched = [number, string][];
const run = (who: RetroParams, s: Sched, f: number, seed: number): { p: RetroParams; id: string; f0: number } => {
  let i = -1; for (let k = 0; k < s.length; k++) if (f >= s[k][0]) i = k;
  if (i < 0) return { p: actL(who, "nodHappy", f, 0, seed), id: "nodHappy", f0: 0 };
  const prev = i > 0 ? { id: s[i - 1][1], f0: s[i - 1][0] } : undefined;
  return { p: actL(who, s[i][1], f, s[i][0], seed, prev), id: s[i][1], f0: s[i][0] };
};
const headWorld = (p: RetroParams, pos: Vec3, h: number, cam: Vec3, up = 0.55): Vec3 => {
  const r = retroRigInfo(p);
  return beanCanvasToWorld(r.head[0], r.head[1] - r.R * up, pos, h, cam, false, 0.1);
};

/** kaleng air di tangan (gerakan drink → kaleng diangkat & dimiringkan di atas kepala) */
const KalengTangan: React.FC<{ p: RetroParams; pos: Vec3; h: number; cam: Vec3; id: string; f0: number; f: number; pour?: boolean }> = ({ p, pos, h, cam, id, f0, f, pour }) => {
  const a = ACTIONS.find((x) => x.id === id);
  const t = a ? Math.min(a.dur, Math.max(0, f - f0) * 0.5) : 0;
  const k = id === "drink" ? eatLift("drink", t) : 0;
  return (
    <RetroInHand p={p} position={pos} height={h} cam={cam} hand="R" off={pour ? [0.12 * k, 0.42 * k, 0.08] : [0, 0, 0.06]} rot={[0, 0, pour ? 0.3 + 1.9 * k : 0.1]}>
      <KitProp name="roy/kaleng" p={[0, -0.2, 0]} r={[0, Math.PI / 2, 0]} s={0.75} />
    </RetroInHand>
  );
};

/** truk: posisi z bergerak di beat "truk" (melaju mendekat) lalu berhenti */
const trukZ = (f: number) => {
  const b = beatAt(f).b;
  if (b === "truk") return -38 + 30 * e01(prog(f, "truk") * 1.15);
  return -8;
};

const Story: React.FC<{ f: number; camL: Vec3 }> = ({ f, camL }) => {
  const { b, set } = beatAt(f);
  const nodes: React.ReactNode[] = [];
  const H = 2.05; // tinggi kartu Roy (≈ 1,85 m + topi)
  const zt = zapAt(f);
  const pre = preAt(f), post = postAt(f);
  const flashS = flashOf(f, set);
  /** pasang kartu tokoh: tint ikut cahaya (badai/kilat/api) + bayangan kontak; untuk Roy: antisipasi, tersetrum, follow-through. Mengembalikan pose yang dipakai (untuk properti di tangan) */
  const card = (p: RetroParams, pos: Vec3, h = H, key = "roy", fire = 0): RetroParams => {
    const cardP = { ...CARD_PBR, tint: tintTokoh({ storm: setIsStorm(set) && set !== "pos", indoor: set === "pos", flash: flashS, fire }) };
    const shadow = (lift: number) => nodes.push(<BayanganKontak key={`bk-${key}`} at={[pos[0], pos[1], pos[2]]} w={h * 0.62} lift={lift} />);
    if (key === "roy" && zt >= 0) {
      const pz = zapPose(p, zt, f);
      const lift = 0.18 * Math.sin(Math.min(1, zt / 10) * Math.PI) + 0.05 * Math.abs(jr(f, 11));
      const jp: Vec3 = [pos[0] + jr(f, 12) * 0.1, pos[1] + lift, pos[2] + jr(f, 13) * 0.06];
      nodes.push(<RetroCard key={key} p={pz} position={jp} height={h} card={{ ...cardP, tint: pz.xray ? "#ffffff" : cardP.tint }} />);
      nodes.push(<ArusTubuh key="arus" at={jp} h={h * 0.95} f={f} k={zt < 36 ? 1 : (ZAP_DUR - zt) / 10} />);
      nodes.push(<Gelombang key="gel" at={[pos[0], pos[1], pos[2]]} f={f} start={f - zt} />);
      shadow(lift);
      return pz;
    }
    let pp = p;
    if (key === "roy" && pre > 0) {
      // antisipasi: menegang, menatap langit, gemetar makin kuat; listrik statis merayap di badan
      pp = { ...p, expr: "takut", sweat: true, blink: false, headTilt: (p.headTilt ?? 0) + jr(f, 30) * 6 * pre, squash: (p.squash ?? 0) + 0.06 * pre, look: 0 };
      nodes.push(<ArusTubuh key="statis" at={pos} h={h * 0.95} f={f} k={0.22 * pre} />);
    } else if (key === "roy" && post >= 0) {
      // follow-through: mendarat memantul (squash meluruh) + mata berkunang-kunang
      pp = { ...p, squash: (p.squash ?? 0) + 0.22 * Math.exp(-post / 6) * Math.cos(post * 0.55), dizzy: post < 34 ? true : p.dizzy };
    }
    nodes.push(<RetroCard key={key} p={pp} position={pos} height={h} card={cardP} />);
    shadow(0);
    return pp;
  };

  /* ---- petir di set ini ---- */
  STRIKES.filter((s) => s.set === set && f >= s.f - 1 && f < s.f + 30).forEach((s, i) => nodes.push(<Petir key={`pt${i}`} f={f} start={s.f} to={s.to} seed={s.seed} thick={s.thick} light={s.light ?? 1} />));

  if (b === "hook" || b === "siram") {
    // Roy menyiram kepalanya sendiri pakai kaleng air, rambut & topi terbakar; truk di belakang
    const f0 = b === "hook" ? -30 : bS("siram") - 10;
    const sched: Sched = b === "hook" ? [[f0, "drink"], [f0 + 100, "drink"], [f0 + 200, "drink"]] : [[f0, "drink"], [f0 + 100, "drink"]];
    const r = run(ROY, sched, f, 1);
    const pos: Vec3 = b === "hook" ? ROY_HOOK : [0.6, 0, 1.0];
    const k = b === "hook" ? 1 - e01((f - 120) / 140) * 0.75 : 1 - e01((f - bS("siram") - 50) / 90);
    const p: RetroParams = card({ ...r.p, expr: k > 0.5 ? "meringis" : "senang", soot: 0.9, sweat: true }, pos, H, "roy", k);
    if (zt < 0) nodes.push(<KalengTangan key="kal" p={p} pos={pos} h={H} cam={camL} id={r.id} f0={r.f0} f={f} pour />);
    const hd = headWorld(p, pos, H, camL);
    nodes.push(<ApiKepala key="api" at={hd} f={f} k={k} size={0.34} />);
    nodes.push(<Bara key="bara" at={hd} f={f} k={k} />);
    nodes.push(<Asap key="asap" at={hd} f={f} k={0.8} size={0.35} />);
    nodes.push(<Siraman key="sir" from={[hd[0] + 0.25, hd[1] + 0.55, hd[2]]} to={[hd[0], hd[1] + 0.05, hd[2]]} f={f} k={0.5 + 0.5 * Math.sin(f * 0.05) ** 2} />);
    nodes.push(<KitProp key="truk" name="roy/truk" p={[-2.2, 0, -2.5]} r={[0, 0.5, 0]} s={1} />);
  }

  if (b === "nama") {
    const r = run(ROY, [[bS("nama"), "wave"]], f, 1);
    card({ ...r.p, expr: "senang" }, [0.4, bukitY(0.4, 0.4), 0.4]);
  }
  if (b === "menara") {
    // Roy berlari keluar dari bawah menara menuruni bukit menuju kamera
    const k = prog(f, "menara");
    const xz = lerp3([0.4, 0, -2.6], [-3.4, 0, 7.5], e01(k * 1.1)); const pos: Vec3 = [xz[0], bukitY(xz[0], xz[2]), xz[2]];
    const r = run(ROY, [[bS("menara"), "runfront"]], f, 1);
    card({ ...r.p, expr: "takut" }, pos);
    const sp = STRIKES.filter((s) => s.set === "menara" && !s.n);
    sp.forEach((s, i) => nodes.push(<ApiKepala key={`tf${i}`} at={[s.to[0], s.to[1] - 2.4, s.to[2] + 1.6]} f={f} k={e01((f - s.f) / 10)} size={0.6} />));
  }
  if (b === "sepatu") {
    const s = STRIKES.find((x) => x.n === 1)!;
    const r = run(ROY, [[bS("sepatu") - 10, "startle"], [bS("sepatu") + 34, "nausea"]], f, 1);
    const pos: Vec3 = [1.6, bukitY(1.6, 0.6), 0.6];
    card({ ...r.p, expr: f < s.f + 34 ? "kaget" : "meringis", soot: 0.5 }, pos);
    // sepatu bolong berasap (kaki kanan Roy)
    const foot: Vec3 = [pos[0] + 0.28, 0.4, pos[2] + 0.15];
    nodes.push(<Asap key="as" at={foot} f={f} k={e01((f - s.f) / 8)} size={0.18} n={12} />);
    nodes.push(<Percikan key="pc" at={foot} f={f} start={s.f} dur={36} />);
    nodes.push(<ApiKepala key="ap" at={foot} f={f} k={e01((f - s.f) / 6) * (1 - e01((f - s.f - 70) / 30)) * 0.6} size={0.16} />);
  }
  if (b === "truk" || b === "alis") {
    const z = trukZ(f);
    nodes.push(<KitProp key="truk" name="roy/truk" p={[-0.9, 0, z]} r={[0, 0, 0]} s={1} />);
    const s2 = STRIKES.find((x) => x.n === 2)!;
    const hit = f >= s2.f;
    const r = run(ROY, [[bS("truk"), "nodHappy"]], f, 1);
    const pR: RetroParams = { ...r.p, expr: hit ? (b === "alis" ? "kaget" : "takut") : "datar", soot: hit ? 0.9 : 0, blink: false };
    // Roy duduk di kursi sopir (hanya badan atas tampak di jendela)
    const inCab = b === "truk";
    const pos: Vec3 = inCab ? [-0.4, 0.05, z + 0.4] : [1.0, 0, z + 1.8];
    card(b === "alis" ? { ...pR, expr: "kaget", soot: 1, sweat: true } : pR, pos, inCab ? 1.9 : H);
    if (hit) {
      const hd = headWorld(pR, pos, inCab ? 1.9 : H, camL, 0.4);
      nodes.push(<Asap key="as" at={hd} f={f} k={0.9} size={0.28} />);
      nodes.push(<ApiKepala key="ap" at={hd} f={f} k={(1 - e01((f - s2.f - 120) / 80)) * 0.8} size={0.22} />);
      nodes.push(<Percikan key="pc" at={[-0.4, 1.9, z]} f={f} start={s2.f} dur={34} />);
    }
  }
  if (b === "rumah") {
    const s3 = STRIKES.find((x) => x.n === 3)!;
    const r = run(ROY, [[bS("rumah"), "walk3q"], [s3.f + 6, "startle"]], f, 1);
    const pos: Vec3 = lerp3([-0.5, 0, 0.5], [1.6, 0, -1.2], e01((f - bS("rumah")) / Math.max(1, s3.f - bS("rumah"))));
    const p: RetroParams = { ...r.p, expr: f > s3.f + 6 ? "kaget" : "datar", soot: f > s3.f + 6 ? 0.6 : 0 };
    card(p, pos);
    // lompatan listrik dari trafo ke bahu kiri
    if (win(f, s3.f + 4, s3.f + 14)) nodes.push(<Petir key="lomp" f={f} start={s3.f + 4} from={[5.0, 7.8, -4]} to={[pos[0] - 0.5, 1.55, pos[2] + 0.1]} seed={77} thick={0.5} light={0.4} />);
    nodes.push(<Percikan key="pc" at={[5.0, 7.8, -4]} f={f} start={s3.f} dur={40} />);
    nodes.push(<Asap key="as" at={[pos[0] - 0.5, 1.5, pos[2] + 0.1]} f={f} k={e01((f - s3.f - 8) / 10)} size={0.2} />);
  }
  if (b === "pos") {
    const s4 = STRIKES.find((x) => x.n === 4)!;
    const k = prog(f, "pos");
    const pos: Vec3 = lerp3([1.4, 0, -2.6], [4.0, 0, -4.4], e01(k * 1.6));
    const r = run(ROY, [[bS("pos"), "startle"], [bS("pos") + 40, "walk3q"], [bS("pos") + 40 + Math.round((bE("pos") - bS("pos")) * 0.5), "crouch"]], f, 1);
    const p: RetroParams = card({ ...r.p, expr: "takut", soot: 0.8, sweat: true, view: r.id === "crouch" ? "sideR" : r.p.view }, pos, H, "roy", e01((f - s4.f) / 8));
    const hd = headWorld(p, pos, H, camL);
    nodes.push(<ApiKepala key="ap" at={hd} f={f} k={e01((f - s4.f) / 8)} size={0.32} />);
    nodes.push(<Bara key="bara" at={hd} f={f} k={e01((f - s4.f) / 8)} />);
    nodes.push(<Asap key="as" at={hd} f={f} k={0.7} size={0.3} />);
  }
  if (b === "kaleng") {
    const k = prog(f, "kaleng");
    const pos: Vec3 = [-0.6, 0, 1.5 - 7 * k];
    const r = run(ROY, [[bS("kaleng"), "walk3q"]], f, 1);
    const p: RetroParams = { ...r.p, expr: "senang" };
    card(p, pos);
    nodes.push(<KalengTangan key="kal" p={p} pos={pos} h={H} cam={camL} id={r.id} f0={r.f0} f={f} />);
  }
  if (b === "lotre") {
    const r = run(ROY, [[bS("lotre"), "cheer"], [bS("lotre") + 50, "nodHappy"], [mid("lotre", 0.62), "startle"]], f, 1);
    card({ ...r.p, expr: f < mid("lotre", 0.62) ? "senang" : "kaget" }, [2.0, 0.66, -3.4]);
  }
  if (b === "atasan") {
    const k = prog(f, "atasan");
    const rR = run(ROY, [[bS("atasan"), "nodHappy"]], f, 1);
    card({ ...rR.p, expr: "sedih" }, [-0.6, 0, 0.5]);
    const ra = run(ATASAN, [[bS("atasan"), "startle"], [bS("atasan") + 30, "walkaway"]], f, 2);
    card({ ...ra.p, expr: "takut" }, [1.6 + 1.2 * e01(k), 0, 0.3 - 7 * e01((k - 0.15) * 1.2)], 1.95, "atasan");
  }
  if (b === "awan") {
    const s5 = STRIKES.find((x) => x.n === 5)!;
    const r = run(ROY, [[bS("awan"), "walk3q"], [s5.f - 40, "startle"], [s5.f + 8, "nausea"]], f, 1);
    const pos: Vec3 = lerp3([2.4, 0, -1.5], [0.6, 0, 1.0], e01((f - bS("awan")) / Math.max(1, s5.f - 40 - bS("awan"))));
    const p: RetroParams = card({ ...r.p, expr: f < s5.f - 40 ? "takut" : f < s5.f + 8 ? "kaget" : "meringis", soot: f > s5.f ? 0.9 : 0, look: -0.6 }, pos, H, "roy", f > s5.f ? 1 : 0);
    nodes.push(<KitProp key="truk" name="roy/truk" p={[-2.2, 0, -2.5]} r={[0, 0.5, 0]} s={1} />);
    // awan badai gelap yang "mengikuti" Roy (bergerak bersama)
    const cx = pos[0];
    for (let i = 0; i < 9; i++) nodes.push(<mesh key={`aw${i}`} position={[cx - 2.5 + (i % 5) * 1.3, 8.6 + (i % 3) * 0.5 + Math.sin(f * 0.02 + i) * 0.15, pos[2] - 3 - (i % 2) * 0.8]} scale={1.3 + (i % 3) * 0.35}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#6a7080" roughness={1} /></mesh>);
    if (f > s5.f) {
      const hd = headWorld(p, pos, H, camL);
      nodes.push(<ApiKepala key="ap" at={hd} f={f} k={e01((f - s5.f) / 6)} size={0.32} />);
      nodes.push(<Asap key="as" at={hd} f={f} k={0.8} size={0.3} />);
    }
  }
  if (b === "mancing" || b === "beruang" || b === "pukul") {
    const s7 = STRIKES.find((x) => x.n === 7)!;
    const hit = f > s7.f;
    const sched: Sched = b === "pukul" ? [[bS("pukul"), "hammerStand"]] : [[bS("mancing"), "point"], [s7.f + 4, "startle"], [s7.f + 40, "point"]];
    const r = run(ROY, sched, f, 1);
    const p: RetroParams = card({ ...r.p, expr: b === "pukul" ? "marah" : hit ? (b === "beruang" ? "kaget" : "meringis") : "senang", soot: hit ? 0.9 : 0, view: r.id === "startle" ? "front" : "sideR" }, ROY_POND, H, "roy", hit ? 1 : 0);
    if (hit) {
      const hd = headWorld(p, ROY_POND, H, camL);
      nodes.push(<ApiKepala key="ap" at={hd} f={f} k={e01((f - s7.f) / 6)} size={0.3} />);
      nodes.push(<Bara key="bara" at={hd} f={f} k={e01((f - s7.f) / 6)} />);
      nodes.push(<Asap key="as" at={hd} f={f} k={0.7} size={0.28} />);
    }
    // joran / ranting di tangan kanan
    if (b !== "pukul" && zt < 0) nodes.push(<RetroInHand key="rod" p={p} position={ROY_POND} height={H} cam={camL} hand="R" off={[0, 0, 0.05]} rot={[0, 0, -1.0]}><KitProp name="roy/pancing" p={[0, 0.9, 0]} r={[Math.PI / 2, 0, 0]} s={1} /></RetroInHand>);
    else nodes.push(<RetroInHand key="br" p={p} position={ROY_POND} height={H} cam={camL} hand="R" off={[0, 0, 0.05]} rot={[0, 0, 0.2]}><mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.035, 0.05, 1.3, 6]} /><meshStandardMaterial color="#6a4a2e" /></mesh></RetroInHand>);
    // ikan trout di ujung tali (dekat tepi kolam) lalu dicuri beruang
    const bk = b === "beruang" ? prog(f, "beruang") : b === "pukul" ? 1 : 0;
    const bearPos: Vec3 = b === "pukul" ? lerp3([1.1, 0, -1.2], [7, 0, -3], e01((prog(f, "pukul") - 0.35) * 1.6)) : lerp3([8, 0, -2.6], [1.1, 0, -1.2], e01(bk * 1.3));
    if (b !== "mancing") nodes.push(<group key="bear" position={[bearPos[0], 0.02 + Math.abs(Math.sin(f * 0.25)) * 0.05 * (bk < 0.77 ? 1 : 0), bearPos[2]]} rotation={[0, b === "pukul" && prog(f, "pukul") > 0.35 ? Math.PI / 2 + 0.3 : -Math.PI / 2 - 0.2, 0]}><KitProp name="roy/beruang" s={1.05} /></group>);
    const fishAt: Vec3 = bk > 0.8 ? [bearPos[0] - 0.75, 0.75, bearPos[2] + 0.1] : [0.3, 0.35 + 0.05 * Math.sin(f * 0.3), -1.2];
    nodes.push(<group key="fish" position={fishAt} rotation={[0, 0, Math.sin(f * 0.4) * 0.4]}><mesh scale={[0.28, 0.08, 0.06]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#9aa86a" /></mesh><mesh position={[0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.08, 0.14, 3]} /><meshStandardMaterial color="#c88a6a" /></mesh></group>);
  }
  return <>{nodes}</>;
};

/* ------------------------------------------------------------------ kompleks */
export const KompleksRoy: React.FC = () => {
  const f = useCurrentFrame();
  const { b, set } = beatAt(f);
  const o = SET_ORIGIN[set];
  let cam: Cam = evaluateCamShots(KEYS, f, ROY_FRAMES, CUTS, 17);
  cam = addSteadicamBreathing(cam, f, 0.026, 0.02, 0.04, 0.056, 0.35);
  STRIKES.filter((s) => s.set === set && s.n).forEach((s) => { cam = addTremor(cam, f, s.f, s.f + 34, { amp: 0.05, freqX: 1.3, freqY: 1.6, lookFactor: 0.5 }); });
  const zt = zapAt(f);
  const pr = preAt(f);
  if (pr > 0) cam = { ...cam, fov: cam.fov * (1 - 0.08 * pr * pr) };
  if (zt >= 0) {
    const pk = Math.exp(-zt / 9);
    cam = { ...cam, fov: cam.fov * (1 - 0.2 * pk) };
    cam = addTremor(cam, f, f - zt, f - zt + ZAP_DUR, { amp: 0.12, freqX: 2.1, freqY: 2.6, lookFactor: 0.6 });
  }
  if (b === "truk") { const z = trukZ(f); cam = { ...cam, look: [cam.look[0], cam.look[1], Math.max(cam.look[2], z)] }; }
  const camW: Cam = { ...cam, pos: add(cam.pos as Vec3, o), look: add(cam.look as Vec3, o) };
  const flash = flashOf(f, set);
  const spin = b === "lotre" ? 9 * e01(prog(f, "lotre") * 1.4) : 0;
  return (
    <AbsoluteFill style={{ background: "#101830" }}>
      <AbsoluteFill style={zt >= 0 ? { transform: `translate(${jr(f, 20) * 26 * Math.exp(-zt / 14)}px, ${jr(f, 21) * 26 * Math.exp(-zt / 14)}px) scale(1.03)`, filter: f > 10 && (zt < 2 || (zt >= 6 && zt < 8)) ? "invert(1) hue-rotate(180deg) contrast(1.3)" : zt < 30 && Math.floor(zt / 3) % 2 === 0 ? "saturate(1.5) contrast(1.15) brightness(1.1)" : undefined } : undefined}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.1, far: 600, position: camW.pos }}>
        <LatarRoy set={set} f={f} cam={camW} flash={flash} spin={spin} focusRange={9} blur={setIsStorm(set) ? 2.6 : 2.0}>
          <Story f={f} camL={sub(camW.pos as Vec3, o)} />
        </LatarRoy>
      </ThreeCanvas>
      </AbsoluteFill>
      {/* grading: langit badai biru-kelabu di atas, sorot hangat lembut di bawah (soft-light) */}
      <AbsoluteFill style={{ background: setIsStorm(set) ? "linear-gradient(180deg, rgba(36,58,118,0.3) 0%, rgba(36,58,118,0.0) 45%, rgba(255,190,130,0.1) 100%)" : "linear-gradient(180deg, rgba(255,220,240,0.18) 0%, rgba(255,190,120,0.12) 100%)", mixBlendMode: "soft-light", pointerEvents: "none" }} />
      {/* kilat layar */}
      <AbsoluteFill style={{ background: "#e6ecff", opacity: Math.min(0.3, 0.32 * flash), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
