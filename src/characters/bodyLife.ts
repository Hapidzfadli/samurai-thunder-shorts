/* ================================================================== */
/* BODY LIFE — badan hidup untuk drawRetro (pasangan faceLife.ts).     */
/* Sikap berdiri dgn berat badan berpindah, napas, gestur berpegas,    */
/* jalan berbobot (ancang-ancang, goyang pinggul, hentakan berhenti).  */
/* Deterministik (frame + seed), tanpa state.                          */
/* ================================================================== */
import type { RetroParams } from "./drawRetro";
import { walkSide } from "./retroMotion";

type A2 = [number, number];
export type Stance = "tegak" | "santai" | "sombong" | "tegang" | "senang" | "duduk";
type S = { lean: number; legL: A2; legR: A2; armL: A2; armR: A2; bob: number; sway: number; hz: number };

export const STANCES: Record<Stance, S> = {
  tegak:   { lean: 0,    legL: [4, -2],   legR: [-4, 2],    armL: [-16, 8],  armR: [16, -8],   bob: 0,  sway: 1.3, hz: 0.22 },
  // santai: berat di kaki kiri, kaki kanan menekuk ringan
  santai:  { lean: -2.2, legL: [2, -1],   legR: [-11, 15],  armL: [-12, 10], armR: [22, -14],  bob: 0,  sway: 2.0, hz: 0.18 },
  // sombong: tangan kanan di pinggang, dagu naik, berat di kaki kiri
  sombong: { lean: -3.2, legL: [1, 0],    legR: [-14, 18],  armL: [-13, 9],  armR: [54, -96],  bob: 0,  sway: 1.6, hz: 0.16 },
  tegang:  { lean: 0,    legL: [2, -1],   legR: [-2, 1],    armL: [-8, 6],   armR: [8, -6],    bob: 2,  sway: 0.6, hz: 0.5 },
  // duduk di balik meja (badan bawah tertutup meja 3D): siku keluar, lengan bawah menyilang ke papan ketik
  duduk:   { lean: 0,    legL: [4, -2],   legR: [-4, 2],    armL: [-34, 78],  armR: [34, -78],  bob: -2, sway: 0.7, hz: 0.2 },
  senang:  { lean: 1.5,  legL: [5, -3],   legR: [-6, 4],    armL: [-26, 20], armR: [26, -20],  bob: 3,  sway: 2.4, hz: 0.3 },
};

const TAU = Math.PI * 2;
const sm = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const l2 = (a: A2, b: A2, k: number): A2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/** Respons berpegas satu hentakan: naik cepat, melampaui sedikit, lalu mereda (0..~1). */
const spring = (u: number) => (u <= 0 ? 0 : Math.min(1.15, Math.exp(-u * 3.4) * (1 - Math.exp(-u * 24)) * 1.7));
/** Selubung halus: masuk `a`, tahan, keluar `b` (detik). */
const env = (u: number, hold: number, a = 0.15, b = 0.25) => (u < 0 ? 0 : u < a ? sm(u / a) : u < a + hold ? 1 : sm(1 - (u - a - hold) / b));

export type Gesture = [frame: number, kind: "emph" | "shrug" | "cheer" | "wave" | "think" | "banting" | "jatuh" | "berdiri" | "menyerah" | "tunjuk" | "pegang" | "panjat", amp?: number];

export type BodyOpts = {
  seed?: number;
  fps?: number;
  stances: [frame: number, stance: Stance][];
  gestures?: Gesture[];
  /** jendela mengetik (frame); rate = ketukan/detik tiap tangan (bawaan 7); amp 0..1 */
  typing?: { from: number; to: number; rate?: number; amp?: number }[];
  /** jalan menghadap kamera di jendela frame [from,to] (kaki menapak, ancang-ancang di awal, hentakan di akhir) */
  walk?: { from: number; to: number; pace?: number; view?: "front" | "sideR" | "sideL" };
};

/** Pose badan untuk frame `f` — sebarkan ke RetroCard/drawRetro bersama faceAt. */
export const bodyAt = (f: number, o: BodyOpts): Partial<RetroParams> => {
  const fps = o.fps ?? 60, seed = o.seed ?? 0, t = f / fps;
  let ci = 0;
  for (let i = 0; i < o.stances.length; i++) if (f >= o.stances[i][0]) ci = i;
  const cur = STANCES[o.stances[ci][1]], prev = STANCES[o.stances[Math.max(0, ci - 1)][1]];
  const k = ci === 0 ? 1 : sm((f - o.stances[ci][0]) / (0.4 * fps));
  let lean = lerp(prev.lean, cur.lean, k), bob = lerp(prev.bob, cur.bob, k);
  let legL = l2(prev.legL, cur.legL, k), legR = l2(prev.legR, cur.legR, k);
  let armL = l2(prev.armL, cur.armL, k), armR = l2(prev.armR, cur.armR, k);
  const swayA = lerp(prev.sway, cur.sway, k), hz = lerp(prev.hz, cur.hz, k);
  let squash = 0.007 * Math.sin(t * TAU * 0.27 + seed);
  let headTilt = 0;

  // berat badan berpindah pelan; lengan menyusul (tertinggal) badan
  const ph = t * TAU * hz + seed * 2.1;
  lean += swayA * Math.sin(ph);
  legR = [legR[0], legR[1] + 2.5 * Math.max(0, Math.sin(ph))];
  armL = [armL[0] + 1.6 * Math.sin(ph - 0.9), armL[1]];
  armR = [armR[0] + 1.6 * Math.sin(ph - 0.9), armR[1]];

  // gestur berpegas / berselubung
  for (const [gf, kind, amp = 1] of o.gestures ?? []) {
    const u = (f - gf) / fps;
    if (u < 0 || u > 2) continue;
    if (kind === "emph") {
      const r = spring(u) * amp, r2 = spring(u - 0.06) * amp * 0.55;
      armR = [armR[0] + 26 * r, armR[1] + (stanceHipHand(cur) ? 0 : -48 * r)];
      armL = [armL[0] - 10 * r2, armL[1] - 16 * r2];
      bob += 4 * r; squash -= 0.01 * r; headTilt += 2 * r;
    } else if (kind === "shrug") {
      const r = spring(u) * amp;
      armL = [armL[0] - 14 * r, armL[1] + 62 * r]; armR = [armR[0] + 14 * r, armR[1] - 62 * r];
      bob += 9 * r; squash -= 0.02 * r; headTilt += 5 * r;
    } else if (kind === "cheer") {
      const e = env(u, 0.9) * amp, jig = Math.sin(u * TAU * 3.2);
      armL = l2(armL, [-150, -10], e); armR = l2(armR, [150, 10], e);
      bob += 14 * e * Math.abs(jig); squash -= 0.015 * e * Math.abs(jig);
    } else if (kind === "wave") {
      const e = env(u, 1.0) * amp;
      armR = l2(armR, [148, -14 + 26 * Math.sin(u * TAU * 3.0)], e);
    } else if (kind === "think") {
      const e = env(u, 1.2) * amp;
      armR = l2(armR, [30, -128], e); headTilt += 5 * e;
    } else if (kind === "banting") { // kedua lengan terangkat lalu menghantam ke bawah (dip + hentakan)
      const up = sm(u / 0.22) * (1 - sm((u - 0.22) / 0.07)), hit = spring(u - 0.29) * amp;
      armL = l2(armL, [-128, 18], up * amp); armR = l2(armR, [128, -18], up * amp);
      squash += 0.06 * hit - 0.03 * up * amp; bob += 8 * up * amp - 5 * hit; headTilt += 4 * hit;
    } else if (kind === "jatuh") { // kepala jatuh ke meja: badan menunduk, lengan terkulai
      const e = env(u, 1.6, 0.25, 0.4) * amp;
      squash += 0.17 * e; headTilt += 32 * e; bob -= 10 * e; lean += 5 * e;
      armL = l2(armL, [-6, 4], e); armR = l2(armR, [6, -4], e);
    } else if (kind === "berdiri") { // bangkit dari kursi: lompatan kecil + dip
      const r = spring(u) * amp;
      bob += 26 * r; squash -= 0.05 * r + 0.04 * Math.exp(-14 * u) * Math.sin(Math.PI * Math.min(1, u / 0.12));
      armL = [armL[0] - 18 * r, armL[1]]; armR = [armR[0] + 18 * r, armR[1]];
    } else if (kind === "menyerah") { // bahu turun, lengan terkulai, napas berat
      const e = env(u, 1.4, 0.4, 0.5) * amp;
      armL = l2(armL, [-5, 2], e); armR = l2(armR, [5, -2], e);
      squash += 0.095 * e + 0.012 * e * Math.sin(u * TAU * 0.9); headTilt += 13 * e; lean -= 2.5 * e; bob -= 7 * e;
    } else if (kind === "tunjuk") { // menunjuk ke samping (layar)
      const e = env(u, 0.9) * amp;
      armR = l2(armR, [84, -2], e); headTilt -= 3 * e;
    } else if (kind === "pegang") { // memegang benda di atas kepala (wajan/antena)
      const e = env(u, 1.5, 0.25, 0.3) * amp;
      armL = l2(armL, [-152, 10], e); armR = l2(armR, [152, -10], e); bob += 4 * e;
    } else if (kind === "panjat") { // memanjat: lengan & kaki bergantian naik-turun
      const e = env(u, 1.5, 0.2, 0.3) * amp, w = Math.sin(u * TAU * 2.4);
      armL = l2(armL, [-140 + 40 * w, 10], e); armR = l2(armR, [140 + 40 * w, -10], e);
      legL = l2(legL, [30 * w, -50 * Math.max(0, w)], e); legR = l2(legR, [-30 * w, -50 * Math.max(0, -w)], e);
      bob += 10 * e * Math.abs(w);
    }
  }

  // mengetik: lengan bawah bergetar cepat bergantian (dengan sedikit badan ikut mengangguk)
  for (const w of o.typing ?? []) {
    if (f < w.from || f > w.to) continue;
    const a = (w.amp ?? 1) * sm((f - w.from) / (0.12 * fps)) * sm((w.to - f) / (0.12 * fps) + 0.001 + 0.2), r = w.rate ?? 7;
    armL = [armL[0] + 5 * Math.sin(t * TAU * r), armL[1] + 16 * a * Math.sin(t * TAU * r)];
    armR = [armR[0] - 5 * Math.sin(t * TAU * r + 2.4), armR[1] - 16 * a * Math.sin(t * TAU * r + 2.4)];
    bob += 1.6 * a * Math.abs(Math.sin(t * TAU * r * 0.5)); headTilt += 1.2 * a * Math.sin(t * TAU * r * 0.25);
  }

  // jalan berbobot (menghadap kamera atau menyamping)
  let view: RetroParams["view"] = "front", pitch = 0;
  if (o.walk && f >= o.walk.from - 0.2 * fps && f <= o.walk.to + 0.8 * fps) {
    const w = o.walk, pace = w.pace ?? 1.0, side = w.view && w.view !== "front";
    if (side && f <= w.to) view = w.view === "sideL" ? "sideL" : "sideR";
    if (f < w.from) { // ancang-ancang: merunduk sedikit
      const u = (f - (w.from - 0.2 * fps)) / (0.2 * fps);
      squash += 0.03 * Math.sin(Math.PI * Math.min(1, u) * 0.9);
      if (side) pitch = -3 * Math.sin(Math.PI * Math.min(1, u) * 0.9); // condong ke belakang sebelum melangkah
    } else if (f <= w.to) {
      const u = (f - w.from) / fps, dur = (w.to - w.from) / fps;
      const amp = sm(u / 0.3) * sm((dur - u) / 0.35 + 0.0001 + 0.15);
      const th = u * pace * TAU;
      const s = Math.sin(th), lift = (x: number) => Math.max(0, Math.sin(x));
      if (side) {
        const ws = walkSide(u * pace, amp);
        legL = ws.legL as A2; legR = ws.legR as A2;
        // lengan menyusul langkah (tertinggal), badan condong ke depan dan berayun tiap langkah
        armL = [-26 * Math.sin(th - 1.0) * amp, 14 * amp]; armR = [26 * Math.sin(th - 1.0) * amp, 14 * amp];
        pitch = 5 * amp + 1.4 * Math.sin(2 * th) * amp;
        bob = ws.bob ?? 0; headTilt += (ws.headTilt ?? 0) - 1.2 * Math.sin(2 * th) * amp;
        lean = 0;
        squash += 0.014 * amp * Math.pow(Math.max(0, -Math.cos(th * 2)), 2);
      } else {
        legL = [-4 + 11 * s * amp, -34 * lift(th) * amp + (1 - amp) * legL[1]];
        legR = [4 - 11 * s * amp, -34 * lift(th + Math.PI) * amp + (1 - amp) * legR[1]];
        armL = [lerp(armL[0], -14 - 20 * Math.sin(th - 1.2), amp), lerp(armL[1], 10, amp)];
        armR = [lerp(armR[0], 14 - 20 * Math.sin(th - 1.2), amp), lerp(armR[1], -10, amp)];
        lean = lerp(lean, 2.8 * s, amp);
        headTilt += -1.6 * s * amp;
        bob = lerp(bob, 11 * Math.pow(Math.cos(th), 2), amp);
        squash += 0.016 * amp * Math.pow(Math.max(0, -Math.cos(th * 2)), 2);
      }
    } else { // berhenti: hentakan teredam (+ putar menghadap kamera bila tadi menyamping)
      const u = (f - w.to) / fps;
      squash += 0.03 * Math.exp(-6 * u) * Math.sin(TAU * 2.4 * u + 0.5);
      lean += 3 * Math.exp(-5 * u) * Math.sin(TAU * 1.8 * u);
      if (side && u < 0.16) squash += 0.05 * Math.sin(Math.PI * u / 0.16);
    }
  }
  return { view, back: false, lean, legL, legR, armL, armR, bob, squash, headTilt, ...(pitch ? { pitch } : {}) };
};

const stanceHipHand = (s: S) => s.armR[1] < -60; // tangan di pinggang: emph jangan meluruskan siku
