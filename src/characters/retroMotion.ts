/* ================================================================== */
/* retroMotion: pustaka GERAKAN tokoh gaya retro (drawRetro).           */
/* Setiap aksi = fungsi waktu (frame BASIS 30 fps) → RetroParams parsial.*/
/* Video 60 fps: panggil dengan t30(frame) dari src/engine/fps.ts.     */
/* Sudut sendi = sudut DUNIA (0 = ke bawah, + = ke depan/kanan).        */
/* Tampak samping menghadap KANAN (flip kartu untuk kiri).              */
/* ================================================================== */
import { RetroParams, retroHandCanvas, retroJoints } from "./drawRetro";

export type PP = Partial<RetroParams>;
type Pt = [number, number];
const TAU = Math.PI * 2;
const R_ = (d: number) => (d * Math.PI) / 180;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** smootherstep: kecepatan & percepatan nol di kedua ujung */
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };

export const BASE_SIDE: PP = { view: "side", back: false, pitch: 0, bob: 0, squash: 0, headTilt: 0, armL: [-6, 6], armR: [10, 10], legL: [3, -3], legR: [-3, 3] };
export const BASE_SIDE_R: PP = { ...BASE_SIDE, view: "sideR" };
export const BASE_SIDE_L: PP = { view: "sideL", back: false, pitch: 0, bob: 0, squash: 0, headTilt: 0, armL: [10, 10], armR: [-6, 6], legL: [-3, 3], legR: [3, -3] };
export const BASE_FRONT: PP = { view: "front", back: false, pitch: 0, bob: 0, squash: 0, headTilt: 0, armL: [-16, 8], armR: [16, -8], legL: [4, -2], legR: [-4, 2] };
export const BASE_BACK: PP = { view: "back", back: true, pitch: 0, bob: 0, squash: 0, headTilt: 0, armL: [-14, 6], armR: [14, -6], legL: [4, -2], legR: [-4, 2] };

const NUM = ["pitch", "bob", "squash", "headTilt", "look", "turn"] as const;
const ARR = ["armL", "armR", "legL", "legR"] as const;
/** campur dua pose (angka & pasangan sudut di-interpolasi; sisanya ikut pose b setelah k ≥ 0.5) */
export const mixPose = (a: PP, b: PP, k: number): PP => {
  const o: PP = k < 0.5 ? { ...a } : { ...b };
  NUM.forEach((n) => { const x = (a[n] as number | undefined) ?? 0, y = (b[n] as number | undefined) ?? x; (o as Record<string, unknown>)[n] = x + (y - x) * k; });
  ARR.forEach((n) => { const x = a[n] as [number, number] | undefined, y = b[n] as [number, number] | undefined; if (x && y) (o as Record<string, unknown>)[n] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k]; else (o as Record<string, unknown>)[n] = y ?? x; });
  return o;
};

export type Key = [number, PP];
/** pose kunci (frame, pose) → interpolasi halus; field yang tak ditulis memakai base */
export const kf = (t: number, keys: Key[], base: PP): PP => {
  const full = (p: PP): PP => ({ ...base, ...p });
  if (t <= keys[0][0]) return full(keys[0][1]);
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0] = keys[i], [t1, p1] = keys[i + 1];
    if (t <= t1) return mixPose(full(p0), full(p1), ease((t - t0) / Math.max(1e-6, t1 - t0)));
  }
  return full(keys[keys.length - 1][1]);
};

/* ------------------------------------------------------------------ hidup (selalu ada) */
export const life = (f: number, seed = 0, fps = 30): PP => {
  const f30 = f * (30 / fps);
  return { blink: (Math.floor(f30) + seed * 37) % 97 < 4 };
};
export const breathe = (f: number, seed = 0, fps = 30) => Math.sin((f * (30 / fps) + seed * 11) * 0.09) * 2.2;

/* ------------------------------------------------------------------ siklus jalan / lari */
const lift = (th: number) => Math.max(0, Math.cos(th));
/** jalan menyamping; ph = fase (1 = satu siklus dua langkah). Telapak ditapakkan otomatis. */
export const walkSide = (ph: number, amp = 1): PP => {
  const th = ph * TAU, s = Math.sin(th);
  const kL = -52 * Math.pow(lift(th), 1.3) * amp, kR = -52 * Math.pow(lift(th + Math.PI), 1.3) * amp;
  return {
    view: "side", pitch: 4 * amp,
    legL: [24 * s * amp, kL], legR: [-24 * s * amp, kR],
    armL: [-24 * s * amp, 14 * amp], armR: [24 * s * amp, 14 * amp],
    bob: 5 * amp * Math.pow(Math.cos(th), 2), headTilt: 1.5 * Math.sin(2 * th) * amp,
  };
};
export const runSide = (ph: number, amp = 1): PP => {
  const th = ph * TAU, s = Math.sin(th);
  const kL = -105 * Math.pow(lift(th), 1.1) * amp, kR = -105 * Math.pow(lift(th + Math.PI), 1.1) * amp;
  return {
    view: "side", pitch: 14 * amp,
    legL: [42 * s * amp, kL], legR: [-42 * s * amp, kR],
    armL: [-52 * s * amp, 85 * amp], armR: [52 * s * amp, 85 * amp],
    bob: 22 * amp * Math.pow(Math.abs(Math.cos(th)), 0.8) + 4, headTilt: 3 * Math.sin(2 * th) * amp,
  };
};
/** jalan menghadap kamera (back = membelakangi) */
export const walkFront = (ph: number, back = false, amp = 1): PP => {
  const th = ph * TAU, s = Math.sin(th);
  const k = back ? -1 : 1;
  return {
    view: "front", back,
    legL: [-4 + 10 * s * k * amp, -30 * lift(th) * amp], legR: [4 + 10 * -s * k * amp, -30 * lift(th + Math.PI) * amp],
    armL: [-14 - 18 * s * amp, 10 * amp], armR: [14 - 18 * s * amp, -10 * amp],
    bob: 9 * amp * Math.pow(Math.cos(th), 2), headTilt: 2.5 * s * amp,
  };
};
/** fase untuk tokoh berjalan sejauh dist meter (kartu setinggi h meter): kaki tidak meluncur */
export const phaseOf = (dist: number, h: number, run = false) => dist / (h * (run ? 1.7 : 1.15));

/* ------------------------------------------------------------------ aksi berbasis pose kunci */
export type Prop = { kind: "ball" | "box" | "crate" | "chair" | "bag" | "hammer" | "crowbar" | "paper" | "flash" | "crateOpen" | "crateCut"; at: Pt; rot?: number; layer?: "back" | "front"; size?: number };
export type Action = { id: string; label: string; dur: number; view: "side" | "front"; pose: (t: number) => PP; props?: (t: number, p: RetroParams) => Prop[]; loop?: boolean };

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const SIT: PP = { legL: [88, -88], legR: [92, -92], armL: [52, 48], armR: [58, 40], pitch: 0 };
const SIT_FULL = (b: PP): PP => ({ ...BASE_SIDE, ...SIT, ...b });

const jump = (t: number): PP => kf(t, [
  [0, {}],
  [7, { legL: [55, -100], legR: [48, -92], pitch: 20, armL: [-55, 8], armR: [-45, 8], squash: 0.07, headTilt: -4 }], // jongkok sebelum lompat
  [13, { legL: [5, -4], legR: [-3, 3], pitch: 3, armL: [150, 10], armR: [160, 10], squash: -0.09, bob: 26 }], // tolakan
  [20, { legL: [28, -62], legR: [-12, -50], pitch: -3, armL: [145, 15], armR: [152, 15], bob: 84, squash: -0.04 }], // puncak
  [28, { legL: [12, -22], legR: [-6, -14], pitch: 4, armL: [100, 10], armR: [110, 10], bob: 30 }], // turun
  [32, { legL: [60, -105], legR: [52, -98], pitch: 24, armL: [72, 20], armR: [80, 20], squash: 0.11, bob: 0 }], // mendarat
  [42, {}],
], BASE_SIDE);

const sitDown = (t: number): PP => kf(t, [
  [0, {}],
  [8, { pitch: 16, legL: [12, -12], legR: [8, -8], armL: [30, 20], armR: [36, 20] }],
  [18, { pitch: 14, legL: [52, -52], legR: [56, -56], armL: [50, 30], armR: [58, 30] }],
  [28, SIT],
  [36, SIT],
], BASE_SIDE);

const crouch = (t: number): PP => kf(t, [
  [0, {}],
  [14, { pitch: 22, legL: [100, -122], legR: [104, -126], armL: [80, 20], armR: [86, 14], headTilt: -6 }],
  [26, { pitch: 22, legL: [100, -122], legR: [104, -126], armL: [80, 20], armR: [86, 14], headTilt: -6 }],
], BASE_SIDE);

const kneel = (t: number): PP => kf(t, [
  [0, {}],
  [16, { pitch: 8, legL: [-10, -88], legR: [86, -86], armL: [40, 40], armR: [62, 22] }],
  [26, { pitch: 8, legL: [-10, -88], legR: [86, -86], armL: [40, 40], armR: [62, 22] }],
], BASE_SIDE);

/** benda di lantai sekitar 150 px di depan telapak, diambil lalu dibawa */
const PICK_AT = 26;
const pickUp = (t: number): PP => kf(t, [
  [0, {}],
  [12, { pitch: 30, legL: [60, -80], legR: [50, -70], armL: [16, 10], armR: [22, 10], headTilt: -4 }],
  [22, { pitch: 44, legL: [100, -122], legR: [104, -126], armL: [20, 8], armR: [24, 8], headTilt: -2 }],
  [28, { pitch: 44, legL: [100, -122], legR: [104, -126], armL: [20, 8], armR: [24, 8], headTilt: -2 }],
  [44, { pitch: 10, legL: [10, -10], legR: [6, -8], armL: [38, 66], armR: [42, 66] }],
  [54, { pitch: 4, legL: [4, -4], legR: [-2, 2], armL: [40, 70], armR: [44, 70] }],
], BASE_SIDE);

/** lempar atas: ancang-ancang → lepas (frame 22) → lanjutan */
export const THROW_AT = 22;
const throwOver = (t: number): PP => kf(t, [
  [0, {}],
  [8, { pitch: -6, legL: [24, -6], legR: [-20, -10], armR: [-120, -45], armL: [78, 12] }],
  [16, { pitch: -14, legL: [26, -8], legR: [-24, -12], armR: [-150, -55], armL: [84, 10], headTilt: 4 }],
  [22, { pitch: 20, legL: [34, -12], legR: [-22, -6], armR: [150, 6], armL: [-20, 10], headTilt: -4 }],
  [30, { pitch: 28, legL: [42, -30], legR: [-14, -16], armR: [88, -8], armL: [-10, 10] }],
  [40, { pitch: 6, legL: [8, -6], legR: [-2, 2], armR: [20, 10], armL: [-6, 6] }],
], BASE_SIDE);

const carryStand = (t: number): PP => kf(t, [
  [0, {}],
  [14, { pitch: -4, armL: [58, 46], armR: [62, 42] }],
  [30, { pitch: -4, armL: [58, 46], armR: [62, 42] }],
], BASE_SIDE);

const push = (t: number): PP => {
  const k = ease(t / 10);
  const sway = Math.sin(t * 0.35) * 3 * k;
  return mixPose(BASE_SIDE, { pitch: 22 + sway, legL: [34 + sway, -6], legR: [-28 - sway, -4], armL: [86, 2], armR: [90, 2], headTilt: -6 }, k);
};

const point = (t: number): PP => kf(t, [
  [0, {}],
  [8, { armR: [100, -12], armL: [-8, 6], headTilt: -3, look: 0.6 }],
  [30, { armR: [92, -4], armL: [-8, 6], headTilt: -3, look: 0.6 }],
], BASE_SIDE);

const wave = (t: number): PP => {
  const up = ease(t / 8);
  const osc = Math.sin(t * 0.7) * 26 * up;
  return { ...BASE_FRONT, armL: [-16, 8], armR: [16 + up * 140, -30 * up + osc], headTilt: -4 * up, expr: "nyengir" };
};

const cheer = (t: number): PP => kf(t, [
  [0, {}],
  [6, { legL: [-12, 26], legR: [12, -26], armL: [-30, 5], armR: [30, -5], squash: 0.08 }],
  [12, { legL: [4, -4], legR: [-4, 4], armL: [-140, -8], armR: [140, 8], bob: 34, squash: -0.1 }],
  [22, { legL: [14, -50], legR: [-14, 50], armL: [-135, -14], armR: [135, 14], bob: 78, squash: -0.04 }],
  [32, { legL: [6, -12], legR: [-6, 12], armL: [-125, -10], armR: [125, 10], bob: 22 }],
  [36, { legL: [-14, 30], legR: [14, -30], armL: [-60, 8], armR: [60, -8], squash: 0.1, bob: 0 }],
  [46, {}],
], BASE_FRONT);

const startle = (t: number): PP => kf(t, [
  [0, {}],
  [3, { legL: [-14, 6], legR: [14, -6], armL: [-110, -70], armR: [110, 70], squash: -0.12, bob: 14, headTilt: -5 }],
  [9, { legL: [-10, 2], legR: [10, -2], armL: [-100, -80], armR: [100, 80], squash: 0.07, bob: 0 }],
  [15, { legL: [-12, 2], legR: [12, -2], armL: [-104, -76], armR: [104, 76], squash: -0.03 }],
  [30, { legL: [-8, 2], legR: [8, -2], armL: [-96, -84], armR: [96, 84] }],
], BASE_FRONT);

/** posisi tangan R (kanvas) untuk pose p; dipakai agar benda mengikuti tangan */
const handR = (p: RetroParams): Pt => retroHandCanvas(p, "R");
const handL = (p: RetroParams): Pt => retroHandCanvas(p, "L");

export const ACTIONS: Action[] = [
  { id: "walk", label: "JALAN (samping)", dur: 30, view: "side", loop: true, pose: (t) => walkSide(t / 30) },
  { id: "run", label: "LARI (samping)", dur: 20, view: "side", loop: true, pose: (t) => runSide(t / 20) },
  { id: "walkaway", label: "JALAN MENJAUH (belakang)", dur: 30, view: "front", loop: true, pose: (t) => walkFront(t / 30, true) },
  { id: "walkcome", label: "JALAN MENDEKAT (depan)", dur: 30, view: "front", loop: true, pose: (t) => walkFront(t / 30, false) },
  { id: "jump", label: "LOMPAT (ancang → tolak → melayang → mendarat)", dur: 42, view: "side", pose: jump },
  { id: "sit", label: "DUDUK DI KURSI (turun pelan)", dur: 36, view: "side", pose: sitDown,
    props: (_t, p) => { const j = retroJoints({ ...p, ...SIT_FULL({}) } as RetroParams); return [{ kind: "chair", at: [j.hip[0] - 6, j.hip[1] + 18], layer: "back" }]; } },
  { id: "crouch", label: "JONGKOK", dur: 26, view: "side", pose: crouch },
  { id: "kneel", label: "BERLUTUT SATU KAKI", dur: 26, view: "side", pose: kneel },
  { id: "pick", label: "AMBIL BARANG DARI LANTAI", dur: 54, view: "side", pose: pickUp,
    props: (t, p) => (t < PICK_AT ? [{ kind: "ball", at: [handR({ ...p, ...pickUp(PICK_AT) } as RetroParams)[0], 926], size: 1 }] : [{ kind: "ball", at: mid(handR(p), handL(p)), size: 1 }]) },
  { id: "throw", label: "LEMPAR BARANG (ancang → lepas → lanjutan)", dur: 44, view: "side", pose: throwOver,
    props: (t, p) => {
      if (t < THROW_AT) return [{ kind: "ball", at: handR(p), size: 1 }];
      const hp = handR({ ...p, ...throwOver(THROW_AT) } as RetroParams);
      const k = t - THROW_AT;
      return [{ kind: "ball", at: [hp[0] + 9 * k, hp[1] - 6 * k + 0.35 * k * k], rot: k * 0.5, size: 1 }];
    } },
  { id: "carry", label: "PEGANG / BAWA KOTAK", dur: 30, view: "side", pose: carryStand,
    props: (_t, p) => [{ kind: "box", at: mid(handR(p), handL(p)), size: 1 }] },
  { id: "carrywalk", label: "JALAN SAMBIL MEMBAWA KOTAK", dur: 30, view: "side", loop: true,
    pose: (t) => ({ ...walkSide(t / 30, 0.8), pitch: -3, armL: [58, 46], armR: [62, 42] }),
    props: (t, p) => [{ kind: "box", at: mid(handR(p), handL(p)), size: 1 }] },
  { id: "push", label: "DORONG PETI", dur: 30, view: "side", loop: true, pose: push,
    props: (t, p) => [{ kind: "crate", at: [handR(p)[0] + 56, 960 - 70], size: 1.3 }] },
  { id: "point", label: "MENUNJUK", dur: 30, view: "side", pose: point },
  { id: "wave", label: "MELAMBAI (depan)", dur: 36, view: "front", loop: true, pose: wave },
  { id: "cheer", label: "LOMPAT GIRANG (depan)", dur: 46, view: "front", pose: cheer },
  { id: "startle", label: "KAGET (depan)", dur: 30, view: "front", pose: startle },
];

/* ---------------------------------------------------------------- aksi khusus "Kotak Komputer" */
const CURL: PP = { pitch: 30, legL: [112, -152], legR: [116, -156], armL: [70, 110], armR: [78, 100], headTilt: -8 };
const hammerSwing = (t: number): PP => {
  const sw = Math.pow((1 + Math.cos((t / 24) * TAU)) / 2, 1.4);
  return { ...BASE_SIDE, pitch: 14, legL: [-10, -88], legR: [86, -86], armL: [40, 40], armR: [58 + 77 * sw, 6 - 41 * sw], headTilt: -6 };
};
const hammerStand = (t: number): PP => {
  const sw = Math.pow((1 + Math.cos((t / 24) * TAU)) / 2, 1.4);
  return { ...BASE_SIDE, pitch: 16, legL: [14, -6], legR: [-8, -4], armL: [30, 20], armR: [38 + 92 * sw, 6 - 46 * sw], headTilt: -8 };
};
const sneeze = (t: number): PP => kf(t, [
  [0, {}],
  [8, { headTilt: -9, squash: -0.05 }],
  [12, { headTilt: -13, squash: -0.07, mouthOpen: 0.7, expr: "kaget" }],
  [14, { headTilt: 18, squash: 0.1, blink: true, expr: "meringis", mouthOpen: 1 }],
  [20, { headTilt: 7, squash: 0.03, expr: "meringis", mouthOpen: 0 }],
  [30, { expr: "nyengir" }],
], BASE_FRONT);
const jackbox = (t: number): PP => kf(t, [
  [0, CURL], [10, CURL],
  [14, { pitch: 26, legL: [100, -140], legR: [104, -144], armL: [40, 100], armR: [46, 94], squash: 0.1 }],
  [19, { pitch: -4, legL: [10, -20], legR: [6, -14], armL: [150, 10], armR: [160, 10], squash: -0.14, bob: 80 }],
  [27, { pitch: 0, legL: [6, -10], legR: [2, -6], armL: [120, 10], armR: [130, 10], squash: 0.04, bob: 24 }],
  [36, { pitch: 0, legL: [3, -3], legR: [-3, 3], armL: [100, 14], armR: [110, 10], squash: 0, bob: 0 }],
], BASE_SIDE);
const pry = (t: number): PP => kf(t, [
  [0, { pitch: 18, legL: [28, -6], legR: [-20, -8], armR: [70, 10], armL: [64, 12] }],
  [14, { pitch: 24, legL: [30, -6], legR: [-22, -8], armR: [80, 6], armL: [74, 8] }],
  [22, { pitch: -6, legL: [26, -6], legR: [-24, -8], armR: [18, -10], armL: [12, -8], headTilt: 6 }],
  [30, { pitch: 8, legL: [10, -6], legR: [-8, -6], armR: [40, 20], armL: [36, 20] }],
], BASE_SIDE);
const forearm = (P: RetroParams, side: "R" | "L") => { const a = (side === "R" ? P.armR : P.armL) ?? [0, 0]; return -R_(a[0] + a[1] + (P.pitch ?? 0)); };
ACTIONS.push(
  { id: "hammerStand", label: "MEMALU PAKU (berdiri)", dur: 24, view: "side", loop: true, pose: hammerStand },
  { id: "sneeze", label: "BERSIN (ha-CIUH!)", dur: 30, view: "front", pose: sneeze },
  { id: "jackbox", label: "MUNCUL DARI PETI SEPERTI KOTAK KEJUTAN", dur: 36, view: "side", pose: jackbox, props: (_t, p) => [{ kind: "crateOpen", at: [p.view === "side" ? 258 : 300, 960], layer: "front", size: 1 }] },
  { id: "curl", label: "MERINGKUK DI DALAM PETI (penampang)", dur: 30, view: "side", loop: true,
    pose: (t) => ({ ...BASE_SIDE, ...CURL, squash: 0.02 * Math.sin((t / 30) * TAU), headTilt: -8 + 2 * Math.sin((t / 30) * TAU) }),
    props: (_t, p) => [{ kind: "crateCut", at: [258, 960], layer: "back", size: 1 }, { kind: "flash", at: handR(p), rot: -1.1, size: 1 }] },
  { id: "hammer", label: "MEMALU PAKU (berlutut)", dur: 24, view: "side", loop: true, pose: hammerSwing,
    props: (t, p) => [{ kind: "hammer", at: handR(p), rot: forearm(p, "R"), size: 1 }, { kind: "crate", at: [p.view === "side" ? 410 : 420, 925], size: 0.8 }] },
  { id: "carrycrate", label: "MEMBAWA PETI BESAR", dur: 30, view: "side", loop: true,
    pose: (t) => ({ ...walkSide(t / 30, 0.7), pitch: -4, armL: [68, 50], armR: [72, 46] }),
    props: (_t, p) => [{ kind: "crate", at: mid(handR(p), handL(p)), size: 1.35 }] },
  { id: "pry", label: "MENCONGKEL TUTUP PETI (linggis)", dur: 30, view: "side", pose: pry,
    props: (_t, p) => [{ kind: "crowbar", at: handR(p), rot: forearm(p, "R"), size: 1 }, { kind: "crate", at: [p.view === "side" ? 470 : 480, 925], size: 1.0 }] },
  { id: "throwpaper", label: "MELEMPAR BOLA KERTAS", dur: 44, view: "side", pose: throwOver,
    props: (t, p) => {
      if (t < THROW_AT) return [{ kind: "paper", at: handR(p), size: 0.9 }];
      const hp = handR({ ...p, ...throwOver(THROW_AT) } as RetroParams);
      const k = t - THROW_AT;
      return [{ kind: "paper", at: [hp[0] + 9 * k, hp[1] - 6 * k + 0.35 * k * k], rot: k * 0.5, size: 0.9 }];
    } },
);

/** Mengambil pose siap pakai dari pustaka `ACTIONS` berdasarkan id dan frame `t`. */
export const poseOf = (id: string, t: number, who: RetroParams): RetroParams => {
  const a = ACTIONS.find((x) => x.id === id)!;
  return { ...who, ...(a.view === "side" ? BASE_SIDE : BASE_FRONT), light: -1, ...a.pose(t) } as RetroParams;
};

