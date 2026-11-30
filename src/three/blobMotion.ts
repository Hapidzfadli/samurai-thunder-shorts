/** Gerak halus tokoh drawBlob: siklus langkah mulus (tanpa sudut patah), langkah terkait jarak tempuh
 *  (kaki tidak meluncur), percepatan/perlambatan lembut, campuran antar-pose, kedip alami. */
import { BlobParams, SHAPES } from "./drawBlob";

type PP = Partial<BlobParams>;
const TAU = Math.PI * 2;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** smootherstep: kecepatan & percepatan nol di kedua ujung */
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const easeIO = (f: number, f0: number, f1: number) => ease((f - f0) / Math.max(1, f1 - f0));
/** tekuk lutut hanya saat kaki diayun; lurus kembali sebelum menapak (kaki melambat, tidak tergelincir) */
const liftTh = (th: number) => {
  const a = Math.atan2(Math.sin(th), Math.cos(th)); // -π..π, ayun saat -π/2..π/2
  const u = (a + Math.PI / 2) / Math.PI;
  if (u <= 0 || u >= 0.78) return 0;
  const v = Math.sin((Math.PI * u) / 0.78);
  return v * v;
};
/** sudut pinggul (derajat) yang membuat telapak bergerak linear selama menapak (segitiga dihaluskan) */
const hipAng = (th: number, amp: number) => (Math.asin(Math.sin((amp * Math.PI) / 180) * (Math.asin(0.985 * Math.sin(th)) / Math.asin(0.985))) * 180) / Math.PI;

/** siklus jalan menyamping; ph = fase (1 = satu siklus dua langkah), amp 0..1 (0 = berdiri diam) */
export const gaitWalk = (ph: number, amp = 1): PP => {
  const s = Math.sin(ph * TAU), c = Math.cos(ph * TAU);
  return {
    view: "side", pitch: 3 * amp,
    legL: [hipAng(ph * TAU, 26 * amp), -40 * liftTh(ph * TAU) * amp], legR: [hipAng(ph * TAU + Math.PI, 26 * amp), -40 * liftTh(ph * TAU + Math.PI) * amp],
    armL: [-24 * s * amp, 14 * amp], armR: [24 * s * amp, 14 * amp],
    bob: ((1 - Math.cos(ph * 2 * TAU)) / 2) * 6 * amp, headTilt: 1.5 * Math.sin(ph * 2 * TAU) * amp,
  };
};
/** siklus lari menyamping */
export const gaitRun = (ph: number, amp = 1): PP => {
  const s = Math.sin(ph * TAU), c = Math.cos(ph * TAU);
  return {
    view: "side", pitch: 13 * amp,
    legL: [hipAng(ph * TAU, 40 * amp), -100 * liftTh(ph * TAU) * amp], legR: [hipAng(ph * TAU + Math.PI, 40 * amp), -100 * liftTh(ph * TAU + Math.PI) * amp],
    armL: [-48 * s * amp, 80 * amp], armR: [48 * s * amp, 80 * amp],
    bob: ((1 - Math.cos(ph * 2 * TAU)) / 2) * 16 * amp, headTilt: 3 * Math.sin(ph * 2 * TAU) * amp,
  };
};
/** jalan/lari menghadap atau membelakangi kamera */
export const gaitFront = (ph: number, amp = 1, back = false, run = false): PP => {
  const s = Math.sin(ph * TAU);
  const k = run ? 1.7 : 1;
  return {
    view: back ? "back" : "front",
    legL: [-4 + 7 * s * amp * k, 0], legR: [4 + 7 * s * amp * k, 0],
    armL: [-12 - 16 * s * amp * k, 10 * k], armR: [12 - 16 * s * amp * k, -10 * k],
    bob: ((1 - Math.cos(ph * 2 * TAU)) / 2) * 9 * amp * k, headTilt: 2.5 * s * amp,
  };
};

/** panjang satu siklus langkah (meter) untuk tokoh setinggi kartu h */
export const strideOf = (p: BlobParams, h: number, run = false) => (SHAPES[p.build].leg / 1000) * h * (run ? 2.4 : 1.75);

export type Pt = [number, number];
/** berjalan dari p0 ke p1 antara frame f0..f1: posisi dengan percepatan halus, fase dari jarak tempuh
 *  (kaki tidak meluncur), amplitudo naik/turun di awal/akhir. dir = +1 bila bergerak ke kanan layar. */
export const travel = (f: number, f0: number, f1: number, p0: Pt, p1: Pt, p: BlobParams, h: number, run = false) => {
  const t = clamp01((f - f0) / Math.max(1, f1 - f0));
  // profil kecepatan trapesium halus: 12% awal & akhir untuk percepatan
  const a = 0.18;
  const v = (u: number) => (u < a ? ease(u / a) : u > 1 - a ? ease((1 - u) / a) : 1);
  // integrasi numerik posisi ternormalisasi
  const N = 60;
  let tot = 0, cur = 0;
  for (let i = 0; i < N; i++) {
    const w = v((i + 0.5) / N);
    tot += w;
    cur += w * clamp01((t - i / N) * N);
  }
  const k = cur / tot;
  const pos: Pt = [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k];
  const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * k;
  const phase = dist / strideOf(p, h, run);
  const amp = f < f0 || f > f1 ? 0 : v(t);
  return { pos, phase, amp, moving: amp > 0.02 };
};

/** campur dua pose (angka & tuple diinterpolasi, sisanya dari b bila t > 0.5) */
export const mixPose = (a: PP, b: PP, t: number): PP => {
  const out: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const dflt: Record<string, unknown> = { pitch: 0, bob: 0, headTilt: 0, thighK: 1, turn: 0, legL: [-3, 0], legR: [3, 0], armL: [-10, 0], armR: [10, 0] };
  keys.forEach((k) => {
    let va = (a as Record<string, unknown>)[k] ?? dflt[k];
    let vb = (b as Record<string, unknown>)[k] ?? dflt[k];
    if ((k === "armL" || k === "armR") && typeof va === "number") va = [va, 0];
    if ((k === "armL" || k === "armR") && typeof vb === "number") vb = [vb, 0];
    if (typeof va === "number" && typeof vb === "number") out[k] = va + (vb - va) * t;
    else if (Array.isArray(va) && Array.isArray(vb)) out[k] = va.map((x: number, i: number) => x + ((vb as number[])[i] - x) * t);
    else out[k] = t > 0.5 ? vb : va;
  });
  return out as PP;
};

/** kedip alami (±3 detik sekali, 4 frame) */
export const blinkAt = (f: number, seed = 1) => {
  const per = 80 + ((seed * 37) % 40);
  return (f + seed * 13) % per < 4;
};

/* ---------------------------------------------------------------- kehidupan & kelucuan */
/** tokoh diam tetap "hidup": napas, kedip, lirikan, kepala sedikit bergoyang */
export const life = (f: number, seed = 1): Partial<BlobParams> => {
  const ph = f / 30 + seed * 1.7;
  const glance = Math.sin(ph * 0.45 + seed) > 0.85 ? Math.sign(Math.sin(ph * 0.3 + seed * 2)) * 0.7 : 0;
  return {
    breathe: Math.sin(ph * Math.PI * 0.7),
    blink: blinkAt(f, seed),
    headTilt: 1.6 * Math.sin(ph * 0.9),
    look: glance,
  };
};

/** pegas teredam: nilai awal a, meluruh dengan getaran (untuk squash mendarat / kaget) */
export const spring = (t: number, a = 0.22, freq = 0.75, decay = 5) => (t < 0 ? 0 : a * Math.exp(-t / decay) * Math.cos(t * freq));

/** reaksi kaget "pop": memanjang lalu memantul ke normal */
export const pop = (f: number, f0: number) => (f < f0 ? 0 : -spring(f - f0, 0.2, 0.7, 6));

/** lompat dengan ancang-ancang: jongkok memampat → melesat memanjang → di udara → mendarat memampat + pantul.
 *  mengembalikan tinggi (0..1 dikali tinggi lompat) dan squash */
export const jumpArc = (f: number, f0: number, air = 20) => {
  const anti = 7;
  if (f < f0 - anti) return { up: 0, squash: 0 };
  if (f < f0) return { up: 0, squash: 0.2 * ease((f - (f0 - anti)) / anti) };
  if (f < f0 + air) {
    const t = (f - f0) / air;
    return { up: Math.sin(t * Math.PI), squash: -0.18 * Math.max(0, 1 - t * 3) + (t > 0.85 ? 0.1 * (t - 0.85) / 0.15 : 0) };
  }
  return { up: 0, squash: spring(f - (f0 + air), 0.22, 0.8, 4) };
};

/** gerak susulan rambut/kuncir: tertinggal dari gerak badan (bob, condong) */
export const hairFollow = (f: number, speed = 1, seed = 1) => -speed * 10 * Math.sin((f - 3) * 0.35 + seed) - speed * 4;

/** bentuk mulut per huruf dari kata yang sedang diucapkan (timing kata dari *_voice.json) */
export const visemeAt = (f: number, words: { w: string; from: number; to: number }[]): BlobParams["viseme"] | undefined => {
  const w = words.find((x) => f >= x.from && f <= x.to);
  if (!w) return undefined;
  const letters = w.w.toLowerCase().replace(/[^a-z]/g, "");
  if (!letters.length) return "M";
  const i = Math.min(letters.length - 1, Math.floor(((f - w.from) / Math.max(1, w.to - w.from)) * letters.length));
  const ch = letters[i];
  if ("a".includes(ch)) return "A";
  if ("ei".includes(ch)) return "E";
  if ("o".includes(ch)) return "O";
  if ("u".includes(ch)) return "U";
  if ("bmpfvw".includes(ch)) return "M";
  return (f + i) % 2 ? "E" : "A";
};
