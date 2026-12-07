/* ================================================================== */
/* LATAR "HACKER INI GAGAL 47 KALI": pembungkus 4 set + mood cahaya + pratinjau 6 shot */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost, Kit3DProvider, KitProp, BayangKontak, OutlineCtx, ToonRes } from "../../engine";
import type { CineLook } from "../../engine";
import type { Mood, Hit } from "../../characters/faceLife";
import type { Stance, Gesture } from "../../characters/bodyLife";
import type { Vec3 } from "../../engine";
import { RetroCard, CARD } from "../../characters";
import type { RetroParams } from "../../characters";
import { Gang, KamarHacker, RuangTengah, Teras } from "./dekor";
import type { LayarState } from "./dekor";
import { HG_KIT } from "./kit";
import { BU_TINI, DIMAS, DIMAS_POLOS, TUKANG_BAKSO } from "./cast";
import { bodyAt } from "../../characters/bodyLife";
import { faceAt } from "../../characters/faceLife";

export type SetId = "kamar" | "gang" | "teras" | "tengah";
export const SET_ORIGIN: Record<SetId, Vec3> = { kamar: [0, 0, 0], gang: [200, 0, 0], teras: [-200, 0, 0], tengah: [0, 0, -200] };
export const at3 = (s: SetId, p: Vec3): Vec3 => [SET_ORIGIN[s][0] + p[0], SET_ORIGIN[s][1] + p[1], SET_ORIGIN[s][2] + p[2]];
export const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };
/** pencahayaan kartu tokoh mengikuti set (kartu 2D tidak kena lampu 3D, jadi tint/shade/rim dibuat per suasana) */
export const cardFor = (set: SetId, state = 0) => {
  if (set === "kamar") return state === 3 ? { ...CARD_PBR, tint: "#7a7a98", shade: "#20203a", rim: "#ff4a4a", lightSide: -1 } : state === 4 ? { ...CARD_PBR, tint: "#ffe8d0", shade: "#c8a8a0", rim: "#ffc890" } : { ...CARD_PBR, tint: "#e8e2ff", shade: "#5a4a90", rim: "#ff6ad8", lightSide: -1 };
  if (set === "gang") return { ...CARD_PBR, tint: "#b8c8ff", shade: "#34447a", rim: "#ffd890", lightSide: 1 };
  if (set === "teras") return { ...CARD_PBR, tint: "#fffaf0", shade: "#c0c4e0", rim: "#fff0c0", lightSide: 1 };
  return { ...CARD_PBR, tint: "#fff0dc", shade: "#c8a898", rim: "#9fc8ff", lightSide: 1 };
};

type Lt = { bg: string; fog: string; fogN: number; fogF: number; hemiSky: string; hemiGround: string; hemiI: number; sun: string; sunI: number; sunPos: Vec3; rim: string; rimI: number; bounce: string; exposure: number; bloom: number };
const mk = (o: Partial<Lt>): Lt => ({ bg: "#101020", fog: "#14142a", fogN: 40, fogF: 110, hemiSky: "#6a70c8", hemiGround: "#2a2040", hemiI: 0.9, sun: "#c8d0ff", sunI: 1.0, sunPos: [-6, 12, 10], rim: "#ff4fd8", rimI: 1.0, bounce: "#4a3a8a", exposure: 1.0, bloom: 0.5, ...o });

/** kamar hacker: lightState 0 normal · 1 lampu merah berkedip · 2 strobo hijau-cyan · 3 MATI LAMPU · 4 hangat (akhir) */
export const lightKamar = (state: number, f: number): Lt => {
  if (state === 1) { const b = f % 14 < 7; return mk({ hemiSky: b ? "#ff3a3a" : "#6a2a3a", hemiI: b ? 1.3 : 0.7, rim: "#ff3a3a", rimI: b ? 2.2 : 0.8, sunI: 0.7, bloom: 0.8, exposure: 1.0 }); }
  if (state === 2) { const b = f % 10 < 5; return mk({ hemiSky: b ? "#3affb0" : "#33e0ff", hemiI: 1.1, rim: b ? "#33e0ff" : "#3affb0", rimI: 2.0, sunI: 0.6, bloom: 1.0, exposure: 1.05 }); }
  if (state === 3) return mk({ hemiSky: "#10142a", hemiGround: "#05060c", hemiI: 0.06, sunI: 0.0, rim: "#ff2a2a", rimI: 0.25, bounce: "#000000", exposure: 0.75, bloom: 1.2, bg: "#04040a", fog: "#04040a" });
  if (state === 4) return mk({ hemiSky: "#ffd9b0", hemiGround: "#6a4a3a", hemiI: 1.1, sun: "#ffc890", sunI: 1.8, rim: "#9fc0ff", rimI: 0.8, bounce: "#c8856a", exposure: 1.05, bloom: 0.4, bg: "#2a2030", fog: "#2a2030" });
  return mk({ hemiSky: "#5a52b8", hemiGround: "#241c44", hemiI: 0.85, sun: "#b8b0ff", sunI: 0.9, rim: "#ff4fd8", rimI: 1.4, bounce: "#3a2a7a", bloom: 0.75, exposure: 1.05 });
};
const LT: Record<Exclude<SetId, "kamar">, Lt> = {
  gang: mk({ bg: "#0e1a3e", fog: "#132658", fogN: 26, fogF: 90, hemiSky: "#6a84e0", hemiGround: "#232a58", hemiI: 1.15, sun: "#a8bcff", sunI: 1.9, sunPos: [-10, 18, 8], rim: "#ffb870", rimI: 1.1, bounce: "#4a4a8a", exposure: 1.08, bloom: 0.7 }),
  teras: mk({ bg: "#9fd0ff", fog: "#cfe6ff", fogN: 50, fogF: 150, hemiSky: "#dff0ff", hemiGround: "#8ab870", hemiI: 1.15, sun: "#fff0c8", sunI: 3.0, sunPos: [-12, 14, 9], rim: "#ffe8b8", rimI: 0.9, bounce: "#a8d890", exposure: 1.05, bloom: 0.4 }),
  tengah: mk({ bg: "#f2dcc0", fog: "#f6e6cc", fogN: 50, fogF: 140, hemiSky: "#fff0d8", hemiGround: "#c49a70", hemiI: 1.0, sun: "#ffe4b8", sunI: 2.6, sunPos: [-9, 12, 6], rim: "#9fc8ff", rimI: 0.7, bounce: "#e0b890", exposure: 1.02, bloom: 0.45 }),
};

/* ---------------- look sinematik per set (dasar) + penyesuaian per shot ---------------- */
type Grade = NonNullable<CineLook["grade"]>;
const GRADE: Record<string, Grade> = {
  kamar: { shadows: "#1a1f78", highlights: "#6a3a64", amount: 0.5 },
  alert: { shadows: "#2a1064", highlights: "#903040", amount: 0.7 },
  gelap: { shadows: "#0c1240", highlights: "#701818", amount: 0.6 },
  gang: { shadows: "#0e1f78", highlights: "#705040", amount: 0.5 },
  teras: { shadows: "#34466a", highlights: "#6c6232", amount: 0.28 },
  tengah: { shadows: "#4a3a66", highlights: "#85522c", amount: 0.4 },
};
export type ShotLook = Partial<CineLook> & { gradeKey?: keyof typeof GRADE; kind?: "wide" | "mid" | "macro" };
const baseLook = (set: SetId, state: number, sl: ShotLook = {}): CineLook => {
  const l = set === "kamar" ? lightKamar(state, 20) : LT[set];
  const key = sl.gradeKey ?? (set === "kamar" ? (state === 3 ? "gelap" : state === 1 ? "alert" : "kamar") : set);
  const kind = sl.kind ?? "mid";
  const vig = kind === "wide" ? { offset: 0.32, darkness: 0.34 } : kind === "macro" ? { offset: 0.22, darkness: 0.62 } : { offset: 0.28, darkness: 0.46 };
  return {
    exposure: sl.exposure ?? l.exposure, env: 0.3, ao: sl.ao ?? 1.3, aoRadius: 1.1, bloom: sl.bloom ?? l.bloom,
    ink: { strength: 0, contrast: sl.ink?.contrast ?? (set === "teras" ? 1.0 : 1.08), saturation: sl.ink?.saturation ?? (set === "teras" ? 0.92 : set === "kamar" ? 1.12 : 1.05) },
    vignette: sl.vignette ?? vig, grade: sl.grade ?? GRADE[key],
  };
};

export const LatarHacker: React.FC<{ set: SetId; f: number; cam: Cam; lightState?: number; layar?: LayarState; focusRange?: number; blur?: number; focus?: Vec3; look?: ShotLook; fg?: React.ReactNode; children?: React.ReactNode }> = ({ set, f, cam, lightState = 0, layar, focusRange = 9, blur = 3.0, focus, look, fg, children }) => {
  const l = set === "kamar" ? lightKamar(lightState, f) : LT[set], o = SET_ORIGIN[set];
  const cl = baseLook(set, lightState, look);
  return (
    <OutlineCtx.Provider value={false}>
      <Kit3DProvider urls={HG_KIT}>
        <Rig cam={cam} />
        <color attach="background" args={[l.bg]} />
        <fog attach="fog" args={[l.fog, l.fogN, l.fogF]} />
        <hemisphereLight args={[l.hemiSky, l.hemiGround, l.hemiI]} />
        <directionalLight position={[o[0] + l.sunPos[0], l.sunPos[1], o[2] + l.sunPos[2]]} target-position={[o[0], 0, o[2] - 2]} intensity={l.sunI} color={l.sun} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={4} shadow-bias={-0.0004} shadow-normalBias={0.04} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={60} />
        <directionalLight position={[o[0] + 6, 7, o[2] - 12]} intensity={l.rimI} color={l.rim} />
        <directionalLight position={[o[0], -6, o[2] + 8]} intensity={0.3} color={l.bounce} />
        <group position={o}>
          {set === "kamar" && <KamarHacker f={f} layar={layar} padam={lightState === 3} />}
          {set === "gang" && <Gang f={f} />}
          {set === "teras" && <Teras f={f} />}
          {set === "tengah" && <RuangTengah f={f} />}
          {fg}
          {children}
        </group>
        <CinePost look={{ ...cl, dof: { focus: focus ?? cam.look, range: focusRange, blur } }} />
      </Kit3DProvider>
    </OutlineCtx.Provider>
  );
};

/* ---------------- pratinjau 24 shot: tiap shot punya gerak kamera, rack focus, foreground, look sendiri ---------------- */
type Mv = { dp?: Vec3; dl?: Vec3; df?: number; dr?: number; fB?: Vec3 }; // delta kamera A→B (dolly/crane/orbit/tilt/push-in), fokus B
type Shot = { set: SetId; name: string; cam: Cam; mv?: Mv; focus?: Vec3; state?: number; range: number; blur: number; node?: React.ReactNode | ((f: number, x: Tk) => React.ReactNode); layar?: LayarState; look?: ShotLook; fg?: (cam: Cam) => React.ReactNode; why: string };
const ease = (t: number) => t * t * (3 - 2 * t);
const add3 = (a: Vec3, b: Vec3 | undefined, k: number): Vec3 => (b ? [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k] : a);
/** kamera pada waktu t∈[0,1] di dalam shot (ease halus) */
export const camAt = (s: Shot, t: number): { cam: Cam; focus: Vec3 } => {
  const k = ease(Math.max(0, Math.min(1, t))), m = s.mv ?? {};
  const cam: Cam = { pos: add3(s.cam.pos, m.dp, k), look: add3(s.cam.look, m.dl, k), fov: s.cam.fov + (m.df ?? 0) * k, roll: (s.cam.roll || 0) + (m.dr ?? 0) * k };
  const f0 = s.focus ?? s.cam.look, f1 = m.fB ?? f0;
  return { cam, focus: [f0[0] + (f1[0] - f0[0]) * k, f0[1] + (f1[1] - f0[1]) * k, f0[2] + (f1[2] - f0[2]) * k] };
};
/** objek foreground relatif kamera: jarak d di depan, offset kanan x, naik y (kabur oleh DoF → membingkai shot) */
const rel = (c: Cam, d: number, x: number, y: number): Vec3 => {
  const dx = c.look[0] - c.pos[0], dy = c.look[1] - c.pos[1], dz = c.look[2] - c.pos[2], L = Math.hypot(dx, dy, dz) || 1;
  const fx = dx / L, fy = dy / L, fz = dz / L; // maju
  const rx = fz, rz = -fx, RL = Math.hypot(rx, rz) || 1; // kanan = maju × atas
  return [c.pos[0] + fx * d + (rx / RL) * x, c.pos[1] + fy * d + y, c.pos[2] + fz * d + (rz / RL) * x];
};
const FGK = (n: string, d: number, x: number, y: number, sc: number, ry = 0) => (c: Cam) => <KitProp name={n} p={rel(c, d, x, y)} r={[0, ry, 0]} s={sc} noShadow />;

type Tk = { talk: number; typing?: { from: number; to: number }[]; moods?: [number, Mood][]; gest?: Gesture[]; hits?: Hit[] };
const sDim = (f: number, o: { polos?: boolean; mood?: Mood; moods?: [number, Mood][]; stance?: Stance; gest?: Gesture[]; type?: boolean; windows?: { from: number; to: number }[]; hits?: Hit[]; seed?: number }): RetroParams => {
  const sd = o.seed ?? 2;
  return {
    ...(o.polos ? DIMAS_POLOS : DIMAS),
    ...bodyAt(f, { stances: [[0, o.stance ?? (o.type ? "duduk" : "tegang")]], gestures: o.gest, typing: o.type ? (o.windows ?? [{ from: 0, to: 1e6 }]).map((w) => ({ ...w, rate: 8 })) : undefined, seed: sd }),
    ...faceAt(f, { moods: o.moods ?? [[0, o.mood ?? "datar"]], hits: o.hits, seed: sd + 1 }),
  } as RetroParams;
};
const dimasD = (f: number, mood: Mood = "marah", x?: Tk): RetroParams => sDim(f, { mood, moods: x?.moods, type: true, windows: x?.typing, gest: x?.gest, hits: x?.hits ?? [[40, "shake", 1], [150, "nod", 1]] });
const ketik = (f: number): RetroParams => sDim(f, { mood: "marah", type: true, hits: [[30, "shake", 1]] });
const panjat = (f: number): RetroParams => sDim(f, { polos: true, mood: "kaget", stance: "tegak", gest: [[10, "panjat", 1]] });
const pegang = (f: number): RetroParams => sDim(f, { polos: true, mood: "nyengir", stance: "tegak", gest: [[10, "pegang", 1]] });
const menyerah = (f: number): RetroParams => sDim(f, { polos: true, mood: "datar", stance: "tegang", gest: [[10, "menyerah", 1]] });
const DP = (f: number, mood: Mood): RetroParams => sDim(f, { polos: true, mood, stance: "tegak", seed: 6 });
const BT = (f: number, x: Tk, mood: Mood = "senang"): RetroParams => ({ ...BU_TINI, ...bodyAt(f, { stances: [[0, "santai"]], gestures: [[40, "emph", 1]], seed: 5 }), ...faceAt(f, { moods: [[0, mood]], seed: 8, talk: x.talk }) } as RetroParams);
const tini = (f: number, x: Tk): RetroParams => BT(f, x, "senang");
const tiniCuriga = (f: number, x: Tk): RetroParams => BT(f, x, "sombong");
const TB = (f: number): RetroParams => ({ ...TUKANG_BAKSO, ...bodyAt(f, { stances: [[0, "senang"]], seed: 9 }), ...faceAt(f, { moods: [[0, "tertawa"]], seed: 10 }) } as RetroParams);
const R = (p: RetroParams, pos: Vec3, set: SetId, h = 2.2, st = 0, shadow = true) => (
  <>{shadow && <BayangKontak at={[pos[0], 0, pos[2]]} w={h * 0.62} opacity={0.62} />}<RetroCard p={p} position={pos} height={h} card={cardFor(set, st)} /></>
);
const kamarD = (f: number, st = 0, x?: Tk) => R(dimasD(f, st === 1 ? "kaget" : "marah", x), [0, 0.15, -1.15], "kamar", 2.2, st, false);
const F = "kenney/furniture-kit/", NA = "kenney/nature-kit/", FO = "kenney/food-kit/";

const SHOTS: Shot[] = [
  /* ---- KAMAR HACKER (9) ---- */
  { set: "kamar", name: "Kamar 1 · hook: Dimas + ACCESS DENIED", why: "dorong masuk pelan: tekanan menumpuk, layar merah menekan Dimas", cam: { pos: [0.3, 1.45, 2.7], look: [0, 1.5, -1.15], fov: 30, roll: 0 }, mv: { dp: [-0.1, 0.05, -0.4], dl: [0, 0.3, 0] }, range: 8, blur: 2.2, look: { kind: "mid", bloom: 0.95 }, node: (f) => kamarD(f), fg: FGK(F + "lampSquareFloor", 2.4, 1.15, -0.9, 2.4) },
  { set: "kamar", name: "Kamar 2 · 3/4 lebar ramai", why: "crane orbit: memperkenalkan dunia dan kerapatan properti", cam: { pos: [3.8, 3.4, 10.4], look: [-0.8, 1.7, -3], fov: 50, roll: 0 }, mv: { dp: [3.0, 1.2, -1.8], dl: [0.4, 0.1, 0] }, range: 16, blur: 1.0, look: { kind: "wide" }, node: (f) => kamarD(f) },
  { set: "kamar", name: "Kamar 3 · mati lampu", why: "kaget dalam gelap: push-in + kemiringan tipis (tegang)", cam: { pos: [0, 1.85, 3.9], look: [0, 1.75, -1], fov: 30, roll: -2 }, mv: { dp: [0, 0, -0.5] }, state: 3, range: 6, blur: 3.0, look: { kind: "macro", exposure: 0.42, bloom: 0.5 }, node: (f) => R(sDim(f, { polos: true, mood: "kaget", stance: "duduk", hits: [[20, "shake", 1]] }), [0, 0.15, -1.15], "kamar", 2.2, 3, false) },
  { set: "kamar", name: "Kamar 4 · makro keyboard + sarung tinju", why: "rack focus keyboard → wajah: dari tindakan ke emosi", cam: { pos: [0.5, 1.5, 2.6], look: [0, 1.25, -0.6], fov: 28, roll: 0 }, mv: { dp: [-0.1, 0.1, -0.2], fB: [0, 1.65, -1.15] }, focus: [0, 1.0, 0.1], range: 2.6, blur: 3.4, look: { kind: "macro" }, node: (f, x) => R(ketik(f), [0, 0.15, -1.15], "kamar", 2.2, 0, false) },
  { set: "kamar", name: "Kamar 5 · OTS monitor terminal", why: "tracking ke layar: Dimas membaca kegagalan", cam: { pos: [1.5, 1.8, 3.0], look: [-1.5, 1.35, -0.6], fov: 32, roll: 0 }, mv: { dp: [-0.7, 0, -0.3], dl: [-0.2, 0, 0], fB: [-1.6, 1.4, -0.5] }, focus: [0.6, 1.0, 1.6], range: 4.0, blur: 3.0, look: { kind: "mid", gradeKey: "kamar", exposure: 1.02 }, node: (f) => kamarD(f), fg: FGK(FO + "soda-can", 1.2, 0.55, -0.55, 1.5) },
  { set: "kamar", name: "Kamar 6 · rendah dari lantai", why: "sudut rendah: Dimas besar & terancam layar; naik pelan", cam: { pos: [0.6, 0.45, 3.8], look: [0, 1.8, -1.2], fov: 36, roll: 1.5 }, mv: { dp: [-0.1, 0.5, -0.1] }, range: 7, blur: 2.2, look: { kind: "mid", gradeKey: "alert" }, node: (f) => kamarD(f) },
  { set: "kamar", name: "Kamar 7 · aerial atas meja", why: "crane turun: gambaran kekacauan meja", cam: { pos: [0, 7.4, 3.9], look: [0, 0.8, -0.8], fov: 42, roll: 0 }, mv: { dp: [0, -1.5, 0.3] }, range: 10, blur: 1.4, look: { kind: "wide" }, node: (f) => kamarD(f) },
  { set: "kamar", name: "Kamar 8 · rak server + neon", why: "tracking sepanjang dinding: atmosfer teknologi & neon", cam: { pos: [-1.5, 2.4, 6.6], look: [7.4, 2.6, -6.4], fov: 46, roll: 0 }, mv: { dp: [2.8, 0, -0.5], dl: [-1.2, 0.1, 0] }, range: 14, blur: 1.2, look: { kind: "wide", bloom: 1.05 }, node: (f) => kamarD(f), fg: FGK(F + "pottedPlant", 1.8, -0.95, -0.75, 2.6, 0.5) },
  { set: "kamar", name: "Kamar 9 · papan tulis + sticky + lampu merah", why: "orbit di bawah alarm merah: rencana Dimas runtuh", cam: { pos: [3.0, 2.4, 5.6], look: [-6, 2.4, -6.6], fov: 46, roll: 0 }, mv: { dp: [-1.6, 0.1, 0.4], dl: [0.4, 0, 0] }, state: 1, range: 14, blur: 1.2, look: { kind: "wide", gradeKey: "alert" }, node: (f) => kamarD(f, 1) },
  /* ---- GANG MALAM (5) ---- */
  { set: "gang", name: "Gang 1 · aerial lebar", why: "crane turun: kalimat 'mati lampu satu lingkungan'", cam: { pos: [-6, 8.5, 21], look: [0, 2.5, -4], fov: 46, roll: 0 }, mv: { dp: [1.5, -2.2, -2.0] }, range: 24, blur: 0.8, look: { kind: "wide" }, node: (f, x) => R(TB(f), [13.2, 0.05, 3.6], "gang", 2.3) },
  { set: "gang", name: "Gang 2 · rendah: tiang + kabel", why: "sudut rendah miring tipis: kabel menjulang, firasat buruk", cam: { pos: [-12, 1.4, 12], look: [-2, 3.8, -4], fov: 44, roll: -1.5 }, mv: { dp: [1.6, 0.2, -1.0] }, range: 18, blur: 1.2, look: { kind: "mid", bloom: 0.8 }, fg: FGK(NA + "plant_bushLarge", 1.6, -0.8, -0.7, 3.2) },
  { set: "gang", name: "Gang 3 · antena wajan di atap", why: "push-in ke antena: biang keladi lampu padam", cam: { pos: [7.0, 5.2, 7.5], look: [1.4, 5.8, -9.6], fov: 36, roll: 0 }, mv: { dp: [-1.6, 0.2, -1.7], df: -3 }, range: 18, blur: 1.6, look: { kind: "mid", bloom: 0.85 } },
  { set: "gang", name: "Gang 4 · gerobak bakso + kucing", why: "tracking sejajar: warna hangat gerobak di tengah malam biru", cam: { pos: [9.5, 1.9, 11.8], look: [15.0, 1.5, 3.6], fov: 42, roll: 0 }, mv: { dp: [-1.8, 0, -0.6], dl: [-0.6, 0, 0] }, range: 9, blur: 1.6, look: { kind: "mid", exposure: 1.1 }, node: (f, x) => R(TB(f), [14.2, 0.05, 4.8], "gang", 2.3) },
  { set: "gang", name: "Gang 5 · lampu jalan + jemuran", why: "tilt-up mengikuti tiang ke cahaya lampu", cam: { pos: [-19, 2.4, 5], look: [-15, 2.2, -3], fov: 42, roll: 0 }, mv: { dl: [0, 2.4, 0] }, range: 14, blur: 1.4, look: { kind: "mid", bloom: 1.05 }, node: (f, x) => R(pegang(f), [-13, 0.05, 1.2], "gang", 2.2) },
  /* ---- TERAS BU TINI (5) ---- */
  { set: "teras", name: "Teras 1 · crane turun wide", why: "kontras: dunia siang yang tenang setelah kamar gelap", cam: { pos: [0, 7.0, 11], look: [0, 1.5, -4], fov: 44, roll: 0 }, mv: { dp: [0, -2.2, -1.0] }, range: 18, blur: 1.0, look: { kind: "wide" }, node: (f, x) => <>{R(BT(f, x), [1.8, 0.05, -2.6], "teras", 2.1)}{R(DP(f, "curiga"), [-0.6, 0.05, 2.6], "teras")}</> },
  { set: "teras", name: "Teras 2 · dolly samping pintu", why: "dolly: mata pemirsa menemukan pintu yang tak terkunci", cam: { pos: [-6.5, 1.7, 5], look: [-1, 2.2, -6], fov: 42, roll: 0 }, mv: { dp: [2.4, 0, 0.4], dl: [0.8, 0, 0] }, range: 14, blur: 1.4, look: { kind: "mid" }, node: (f, x) => R(tiniCuriga(f, x), [-0.9, 0.05, -4.4], "teras", 2.1), fg: FGK(NA + "flower_redA", 1.4, -0.7, -0.75, 3.4) },
  { set: "teras", name: "Teras 3 · Dimas memanjat pagar", why: "tegang komedi: kemiringan tipis + push-in pada usaha sia-sia", cam: { pos: [-2.8, 1.9, 3.6], look: [-5.0, 2.2, -2.6], fov: 40, roll: 1.5 }, mv: { dp: [-0.5, 0, -0.5], df: -2 }, range: 8, blur: 1.8, look: { kind: "mid" }, node: (f, x) => R(panjat(f), [-5.0, 0.6, -2.9], "teras", 2.2) },
  { set: "teras", name: "Teras 4 · Bu Tini close-up", why: "reaksi: Bu Tini tahu semuanya; push-in lembut", cam: { pos: [1.7, 1.55, 0.2], look: [1.8, 1.45, -3.2], fov: 32, roll: 0 }, mv: { dp: [0, 0, -0.5] }, range: 4, blur: 2.6, look: { kind: "macro" }, node: (f, x) => R(tini(f, x), [1.8, 0.05, -3.2], "teras", 2.1, 0, false), fg: FGK(NA + "flower_yellowA", 1.0, 0.7, -0.62, 3.4) },
  { set: "teras", name: "Teras 5 · taman + kursi rotan", why: "orbit: ketenangan taman kontras dengan kekacauan Dimas", cam: { pos: [11, 2.3, 7], look: [5.5, 1.5, -3], fov: 46, roll: 0 }, mv: { dp: [-1.6, 0.1, 1.2], dl: [-0.3, 0, 0] }, range: 12, blur: 1.2, look: { kind: "mid" }, node: (f, x) => R(tini(f, x), [7.2, 0.05, 0.4], "teras", 2.1) },
  /* ---- RUANG TENGAH (5) ---- */
  { set: "tengah", name: "Tengah 1 · wide: router + ayam goreng", why: "dolly lambat: suasana hangat; pesan 'akhirnya aman'", cam: { pos: [4.8, 2.5, 6.4], look: [-1.4, 1.6, -3], fov: 48, roll: 0 }, mv: { dp: [-0.9, 0, 0.3], dl: [0.2, 0, 0] }, range: 14, blur: 1.2, look: { kind: "wide" }, node: (f, x) => <>{R(tini(f, x), [-1.6, 0.05, -0.8], "tengah", 2.1)}{R(DP(f, "datar"), [1.4, 0.05, 1.2], "tengah")}</>, fg: FGK(F + "pottedPlant", 1.7, 0.9, -0.7, 2.8, 0.4) },
  { set: "tengah", name: "Tengah 2 · makro router", why: "rack focus router → Bu Tini: sumber masalah ada di sini", cam: { pos: [1.2, 1.7, -2.0], look: [-0.2, 1.2, -6], fov: 32, roll: 0 }, mv: { dp: [0.2, 0, 0.2], fB: [-1.2, 1.4, -0.9] }, focus: [-0.2, 1.1, -6.0], range: 3.2, blur: 3.0, look: { kind: "macro" }, node: (f, x) => R(tini(f, x), [-1.6, 0.05, -0.8], "tengah", 2.1, 0, false) },
  { set: "tengah", name: "Tengah 3 · Dimas menyerah di meja", why: "push-in pelan, jeda bermakna pada ekspresi datar", cam: { pos: [4.6, 2.2, 6.4], look: [3.5, 1.2, 1.5], fov: 36, roll: 0 }, mv: { dp: [-0.2, -0.1, -0.9], df: -2 }, range: 7, blur: 1.8, look: { kind: "mid", exposure: 0.97 }, node: (f, x) => R(menyerah(f), [3.3, 0.05, 2.0], "tengah", 2.2) },
  { set: "tengah", name: "Tengah 4 · sofa + kucing + TV", why: "tracking ke kiri: kenyamanan rumah Bu Tini", cam: { pos: [-4.8, 2.1, 3.8], look: [-1.2, 1.3, -5], fov: 46, roll: 0 }, mv: { dp: [1.2, 0, 0.2], dl: [0.3, 0, 0] }, range: 12, blur: 1.4, look: { kind: "mid" }, node: (f, x) => R(tini(f, x), [-3.0, 0.05, -1.0], "tengah", 2.1) },
  { set: "tengah", name: "Tengah 5 · Bu Tini close-up senyum", why: "punchline: senyum hangat; push-in terakhir", cam: { pos: [-0.4, 1.5, 1.9], look: [-1.0, 1.45, -1.0], fov: 30, roll: 0 }, mv: { dp: [0.1, 0, -0.5] }, range: 3.6, blur: 2.8, look: { kind: "macro" }, node: (f, x) => R(tini(f, x), [-1.0, 0.05, -1.2], "tengah", 2.1, 0, false) },
  /* ---- SHOT LOGIN (layar + Dimas sekaligus, dipakai semua percobaan) ---- */
  { set: "kamar", name: "Login A · Dimas mengetik, layar di belakangnya", why: "frontal: password terketik di layar, Dimas mengetik, lalu DITOLAK", cam: { pos: [0.15, 1.7, 4.2], look: [0, 2.15, -2.5], fov: 40, roll: 0 }, mv: { dp: [0, 0.04, -0.5] }, range: 16, blur: 1.4, look: { kind: "mid", bloom: 0.9 }, node: (f, x) => kamarD(f, 0, x) },
  { set: "kamar", name: "Login B · sudut 3/4 untuk montase percobaan", why: "3/4 dari kiri: percobaan beruntun tetap terbaca di layar", cam: { pos: [-2.9, 1.7, 4.2], look: [0.4, 2.15, -3], fov: 40, roll: 0 }, mv: { dp: [1.2, 0.04, -0.3] }, range: 16, blur: 1.4, look: { kind: "mid", bloom: 0.9 }, node: (f, x) => kamarD(f, 0, x) },
];
export const LATAR_HACKER_PICKS = SHOTS.length;
export const SHOTS_HACKER = SHOTS;

export const PratinjauLatarHacker: React.FC<{ t?: number }> = ({ t = 0.55 }) => {
  const i = Math.min(SHOTS.length - 1, useCurrentFrame());
  const s = SHOTS[i], o = SET_ORIGIN[s.set];
  const { cam, focus } = camAt(s, t);
  const addO = (v: Vec3): Vec3 => [v[0] + o[0], v[1] + o[1], v[2] + o[2]];
  const camW: Cam = { ...cam, pos: addO(cam.pos), look: addO(cam.look) };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.15, far: 800, position: camW.pos }}>
        <ToonRes />
        <LatarHacker set={s.set} f={20 + i * 7} cam={camW} lightState={s.state ?? 0} layar={s.layar} focusRange={s.range} blur={s.blur} focus={addO(focus)} look={s.look} fg={s.fg ? s.fg(cam) : undefined}>{typeof s.node === "function" ? s.node(70 + i * 7, { talk: 0 }) : s.node}</LatarHacker>
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 20, top: 20, padding: "6px 14px", background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: 34, fontWeight: 800, fontFamily: "Inter, sans-serif", borderRadius: 10 }}>{i + 1}/{SHOTS.length} · {s.name}</div>
      <div style={{ position: "absolute", left: 20, bottom: 24, right: 20, padding: "8px 14px", background: "rgba(0,0,0,0.55)", color: "#ffe9a8", fontSize: 28, fontWeight: 600, fontFamily: "Inter, sans-serif", borderRadius: 10 }}>{s.why}</div>
    </AbsoluteFill>
  );
};
