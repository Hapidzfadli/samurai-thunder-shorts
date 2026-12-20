/* ================================================================== */
/* retroMotion: pustaka GERAKAN tokoh gaya retro (drawRetro).           */
/* Setiap aksi = fungsi waktu (frame BASIS 30 fps) → RetroParams parsial.*/
/* Video 60 fps: panggil dengan t30(frame) dari src/engine/fps.ts.     */
/* Sudut sendi = sudut DUNIA (0 = ke bawah, + = ke depan/kanan).        */
/* Tampak samping menghadap KANAN (flip kartu untuk kiri).              */
/* ================================================================== */
import { RetroParams, retroHandCanvas, retroJoints, retroRigInfo } from "./drawRetro";
import { toolTip as toolTipRaw } from "./alat2d";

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
export type Prop = { kind: "ball" | "box" | "crate" | "chair" | "bag" | "hammer" | "crowbar" | "paper" | "flash" | "crateOpen" | "crateCut" | "camera" | "hat" | "railing" | "swing" | "fork" | "stetho" | "glass" | "grinder" | "wing"
  | "sekop" | "cangkul" | "sapu" | "tali" | "tampah" | "wajan" | "sutil" | "biji" | "tanah" | "air"
  | "bor" | "keranjang" | "sampah" | "balon" | "apar" | "semprot"
  | "tangga" | "hape";
  at: Pt; rot?: number; layer?: "back" | "front"; size?: number; on?: boolean;
  /** titik pegangan kedua (alat dua tangan): gagang melewati `at` → `b` lalu memanjang ke ujung alat */
  b?: Pt;
  /** arah hadap tokoh (+1 kanan, −1 kiri) untuk alat tak simetris (cangkul, wajan) */
  dir?: 1 | -1;
  /** umur partikel (frame @30) untuk biji/tanah/air yang terlontar */
  n?: number;
};
export type Action = { id: string; label: string; dur: number; view: "side" | "front"; pose: (t: number, who?: RetroParams) => PP; props?: (t: number, p: RetroParams) => Prop[]; loop?: boolean;
  /** frame (@30, dalam satu siklus) saat kontak/puncak aksi — dijangkar ke kata kerja narasi oleh `aksiAt` */
  hit?: number;
  /** kejadian per siklus untuk SFX & efek: [frame @30, jenis] mis. [7, "tusuk"], [21, "buang"] */
  events?: [number, string][];
};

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


/* ---------------------------------------------------------------- aksi khusus "Jembatan Tacoma" */
const sinT = (t: number, per: number) => Math.sin((t / per) * TAU);
const cosT = (t: number, per: number) => Math.cos((t / per) * TAU);
/** berpegangan pagar jembatan yang bergoyang: kedua tangan ke depan, lutut ditekuk, badan menyerap getaran */
const grab = (t: number): PP => ({
  ...BASE_SIDE, pitch: 16 + 4 * sinT(t, 30), legL: [26, -34], legR: [-6, -22],
  armL: [64 + 4 * sinT(t, 30), 36], armR: [72 + 4 * sinT(t, 30), 30], bob: -6 + 4 * cosT(t, 30), headTilt: 4 * sinT(t, 30), squash: 0.03 * sinT(t, 15), expr: "kaget",
});
/** merangkak: telapak & lutut bergantian (tubuh hampir mendatar) */
const crawl = (t: number): PP => {
  const th = (t / 36) * TAU, s = Math.sin(th);
  return {
    ...BASE_SIDE, pitch: 78, bob: -30 + 4 * Math.abs(s),
    armL: [14 + 26 * s, -4], armR: [14 - 26 * s, -4], legL: [30 - 18 * s, -118], legR: [30 + 18 * s, -118],
    headTilt: -30, expr: "takut",
  };
};
/** mual: bungkuk, kedua tangan di perut, tubuh bergetar */
const nausea = (t: number): PP => ({
  ...BASE_FRONT, pitch: 20 + 4 * sinT(t, 20), armL: [-22, 112], armR: [22, -112], legL: [6, -10], legR: [-6, 10],
  squash: 0.04 + 0.03 * sinT(t, 20), headTilt: 5 * sinT(t, 40), sweat: true, expr: "meringis",
});
/** memotret: angkat kamera pers ke wajah → kilat (f20-24) → turunkan */
const SHOOT_AT = 20;
const shoot = (t: number): PP => kf(t, [
  [0, { armL: [30, 60], armR: [34, 58] }],
  [14, { armL: [104, 96], armR: [112, 90], pitch: 4 }],
  [30, { armL: [104, 96], armR: [112, 90], pitch: 6 }],
  [44, { armL: [30, 60], armR: [34, 58], pitch: 0 }],
], BASE_SIDE);
/** menepuk bahu: lengan kanan mengayun ke depan-atas, dua tepukan */
const pat = (t: number): PP => kf(t, [
  [0, { armR: [10, 10], armL: [-6, 6] }],
  [8, { armR: [86, 20], pitch: 4 }],
  [13, { armR: [76, 8], pitch: 8 }],
  [18, { armR: [88, 20], pitch: 4 }],
  [23, { armR: [76, 8], pitch: 8 }],
  [36, { armR: [10, 10], pitch: 0 }],
], BASE_SIDE);
/** mengayun sendiri (pumping): menekuk lutut ke belakang saat ayunan ke belakang, meluruskan ke depan saat ke depan */
const SWING_P = 48;
const swingSwing = (t: number): PP => {
  const a = sinT(t, SWING_P);              // +1 = ayunan di depan
  const k = (a + 1) / 2;                   // 0..1
  return {
    ...BASE_SIDE, pitch: -10 + 22 * (1 - k), armL: [24, 12], armR: [30, 10],
    legL: [88 - 70 * k + 0, -88 + 80 * k], legR: [92 - 70 * k, -92 + 82 * k], bob: 0, expr: "senang", headTilt: 4 * a,
  };
};
/** menangkap topi dari atas: dua tangan terangkat → menutup → memakai → girang kecil */
const CATCH_AT = 22;
const catchHat = (t: number): PP => kf(t, [
  [0, { armL: [-10, 8], armR: [10, -8], legL: [4, -2], legR: [-4, 2] }],
  [10, { armL: [-150, -12], armR: [150, 12], legL: [-8, 8], legR: [8, -8], bob: 16, squash: -0.05, expr: "kaget" }],
  [22, { armL: [-146, -40], armR: [146, 40], legL: [-4, 4], legR: [4, -4], bob: 36, squash: -0.07, expr: "kaget" }],
  [30, { armL: [-60, 100], armR: [60, -100], legL: [10, -30], legR: [-10, 30], bob: 4, squash: 0.08, expr: "senang" }],
  [38, { armL: [-30, 20], armR: [30, -20], bob: 0, squash: -0.02, expr: "nyengir" }],
  [46, { armL: [-16, 8], armR: [16, -8], bob: 0, expr: "nyengir" }],
], BASE_FRONT);
const standUp = (t: number): PP => sitDown(36 - t * (36 / 30));
const runFront = (t: number, back = false): PP => {
  const th = (t / 20) * TAU, s = Math.sin(th), k = back ? -1 : 1;
  return {
    view: "front", back, pitch: back ? 6 : 10,
    legL: [-6 + 18 * s * k, -85 * lift(th)], legR: [6 - 18 * s * k, -85 * lift(th + Math.PI)],
    armL: [-26 - 40 * s, 60], armR: [26 - 40 * s, -60], bob: 20 * Math.abs(Math.cos(th)) + 4, headTilt: 3 * s,
  };
};
/** berbalik di tempat: depan → 3/4 → menghadap samping (turn) lalu kembali, kaki menggeser */
const turnAround = (t: number): PP => {
  const k = ease(Math.min(1, t / 24));
  return { ...BASE_FRONT, turn: Math.sin(k * Math.PI) * 1.0 * (t < 24 ? 1 : 0), look: 0.8 * Math.sin(k * Math.PI), legL: [4 + 8 * k, -2], legR: [-4 - 8 * k, 2], headTilt: -4 * Math.sin(k * Math.PI) };
};
const walk3q = (t: number): PP => ({ ...walkFront(t / 30, false, 0.95), turn: 0.7, look: 0.6 });
const handsMid = (p: RetroParams): Pt => mid(handR(p), handL(p));
ACTIONS.push(
  { id: "grab", label: "BERPEGANGAN PAGAR (jembatan bergoyang)", dur: 30, view: "side", loop: true, pose: grab,
    props: (_t, p) => [{ kind: "railing", at: [handR(p)[0] + 14, handR(p)[1] + 168], size: 1 }] },
  { id: "crawl", label: "MERANGKAK MENJAUH", dur: 36, view: "side", loop: true, pose: crawl },
  { id: "nausea", label: "MUAL: PEGANG PERUT (depan)", dur: 40, view: "front", loop: true, pose: nausea },
  { id: "shoot", label: "ANGKAT KAMERA PERS & MEMOTRET (kilat f20)", dur: 44, view: "side", pose: shoot,
    props: (t, p) => [{ kind: "camera", at: handsMid(p), size: 1, on: t >= SHOOT_AT && t <= SHOOT_AT + 4 }] },
  { id: "pat", label: "MENEPUK BAHU", dur: 36, view: "side", pose: pat },
  { id: "swing", label: "MENGAYUN SENDIRI (menekuk lutut tepat waktu)", dur: SWING_P, view: "side", loop: true, pose: swingSwing,
    props: (_t, p) => { const j = retroJoints(p); return [{ kind: "swing", at: [j.hip[0] - 6, j.hip[1] + 14], layer: "back", size: 1 }]; } },
  { id: "catchhat", label: "MENANGKAP TOPI DARI ATAS (depan)", dur: 46, view: "front", pose: catchHat,
    props: (t, p) => {
      if (t < CATCH_AT) return [{ kind: "hat", at: [300 + 60 * Math.sin(t * 0.3), 160 + (t / CATCH_AT) * 360], rot: t * 0.35, size: 1.2 }];
      return [{ kind: "hat", at: t < 36 ? handsMid(p) : [300, handsMid(p)[1] - 130 + Math.min(1, (t - 36) / 8) * 20], size: 1.2 }];
    } },
  { id: "standup", label: "BERDIRI DARI DUDUK", dur: 30, view: "side", pose: standUp,
    props: (_t, p) => { const j = retroJoints({ ...p, ...SIT_FULL({}) } as RetroParams); return [{ kind: "chair", at: [j.hip[0] - 6, j.hip[1] + 18], layer: "back" }]; } },
  { id: "runfront", label: "LARI MENDEKAT (depan)", dur: 20, view: "front", loop: true, pose: (t) => runFront(t, false) },
  { id: "runback", label: "LARI MENJAUH (belakang)", dur: 20, view: "front", loop: true, pose: (t) => runFront(t, true) },
  { id: "turn", label: "BERBALIK (depan → 3/4 → kembali)", dur: 48, view: "front", pose: turnAround },
  { id: "walk3q", label: "JALAN DIAGONAL 3/4", dur: 30, view: "front", loop: true, pose: walk3q },
  { id: "crouchFront", label: "JONGKOK (depan)", dur: 26, view: "front", pose: (t) => kf(t, [
    [0, {}],
    [13, { legL: [-28, -56], legR: [28, 56], armL: [-26, 22], armR: [26, -22], squash: 0.14, bob: -34, headTilt: -3 }],
    [26, { legL: [-28, -56], legR: [28, 56], armL: [-26, 22], armR: [26, -22], squash: 0.14, bob: -34, headTilt: -3 }],
  ], BASE_FRONT) },
  { id: "sitFront", label: "DUDUK (depan)", dur: 32, view: "front", pose: (t) => kf(t, [
    [0, {}],
    [18, { legL: [-24, -68], legR: [24, 68], armL: [-22, 34], armR: [22, -34], squash: 0.08, bob: -24 }],
    [32, { legL: [-24, -68], legR: [24, 68], armL: [-22, 34], armR: [22, -34], squash: 0.08, bob: -24 }],
  ], BASE_FRONT) },
);


/* ---------------------------------------------------------------- aksi khusus "Dia Makan Satu Pesawat" (Lotito) */
/** kf khusus Lotito: seperti `kf` tetapi `mouthOpen` ikut di-interpolasi (tidak loncat di titik tengah) */
const kfM = (t: number, keys: Key[], base: PP): PP => {
  const o = kf(t, keys, base);
  const full = keys.map(([f, p]) => [f, ((p.mouthOpen ?? (base.mouthOpen as number | undefined) ?? 0) as number)] as [number, number]);
  if (t <= full[0][0]) { o.mouthOpen = full[0][1]; return o; }
  for (let i = 0; i < full.length - 1; i++) { const [t0, m0] = full[i], [t1, m1] = full[i + 1]; if (t <= t1) { o.mouthOpen = m0 + (m1 - m0) * ease((t - t0) / Math.max(1e-6, t1 - t0)); return o; } }
  o.mouthOpen = full[full.length - 1][1];
  return o;
};
/* ---------- IK lengan 2 ruas (tampak depan): tangan benar-benar menuju target di kanvas ---------- */
const DEG = 180 / Math.PI;
/** sudut [bahu, siku-relatif] agar tangan sampai di `tg`; `out` = sisi tekukan siku (+1 kanan kanvas, −1 kiri) */
export const ik2 = (sh: Pt, tg: Pt, L: number, out: 1 | -1): [number, number] => {
  const dx = tg[0] - sh[0], dy = tg[1] - sh[1];
  const d = Math.min(Math.hypot(dx, dy), 2 * L * 0.995);
  let phi = Math.atan2(dx, dy);
  if (out > 0 && phi < -Math.PI / 2) phi += 2 * Math.PI; // buka ke [−90°, 270°) agar tak melompat saat tangan di atas bahu
  if (out < 0 && phi > Math.PI / 2) phi -= 2 * Math.PI;
  const g = Math.acos(d / (2 * L));
  const opts: [number, number][] = [[phi + g, phi - g], [phi - g, phi + g]];
  const ex = (o: [number, number]) => sh[0] + L * Math.sin(o[0]);
  // cabang kontinu: siku selalu di sisi bawah (tidak pernah berbalik saat tangan melewati garis bahu)
  void ex;
  const best = out > 0 ? opts[1] : opts[0];
  return [best[0] * DEG, (best[1] - best[0]) * DEG];
};
const lerp2 = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const bump = (t: number, a: number, b: number, c: number, d: number) => (t < a ? 0 : t < b ? ease((t - a) / (b - a)) : t < c ? 1 : t < d ? 1 - ease((t - c) / (d - c)) : 0);
const rigOf = (who: RetroParams | undefined, extra: PP) => retroRigInfo({ build: "pir", ...(who ?? {}), ...BASE_FRONT, ...extra } as RetroParams);
const EAT_N = 56;
/** 0..1: seberapa tinggi tangan/garpu terangkat ke mulut (dipakai pose & properti 3D) */
export const GULP_N = 80;
export const eatLift = (id: string, t: number) => (id === "drink" ? bump(t, 0, 14, 32, 46) : id === "gulp" ? bump(t, 0, 14, 58, 70) : bump(t, 0, 14, 21, 36));
/** siklus makan realistis: tangan turun ke perut → naik ke mulut → mulut menganga → gigit → turun sambil mengunyah */
const eatPose = (t: number, who: RetroParams | undefined, N: number, id = "chew"): PP => {
  const lift = eatLift(id, t);
  const c = id === "gulp" ? 58 : 21; // saat tangan mulai turun
  const chewAmp = ease((t - (c - 2)) / 3) * (1 - ease((t - (N - 4)) / 4));
  const bob = 2.2 * lift + 1.4 * Math.abs(sinT(t, 8)) * chewAmp;
  const info = rigOf(who, { bob });
  const hx = info.head[0], hy = info.head[1], R = info.R;
  const restR: Pt = [info.cx + info.bw * 0.5 + 8, info.bodyTop + info.bh * 0.66];
  const mouthR: Pt = [hx + R * 0.5, hy + R * 0.78];
  const armR = lerp2(ik2(info.shR, restR, info.seg, 1), ik2(info.shR, mouthR, info.seg, 1), lift); // interpolasi di ruang sendi → busur mulus, tanpa ayunan bahu
  const tgL: Pt = [info.cx - info.bw * 0.46 - 6, info.bodyTop + info.bh * (0.6 - 0.1 * lift)];
  const pre = t < 8 ? 0.1 : t < 15 ? 0.1 + 0.85 * ease((t - 8) / 7) : t < c - 6 ? 0.95 : t < c - 2 ? 0.95 * (1 - ease((t - (c - 6)) / 4)) : 0.1;
  const chew = 0.5 + 0.3 * sinT(t - (c - 2), 8);
  return {
    ...BASE_FRONT, bob, armR, armL: ik2(info.shL, tgL, info.seg, -1),
    mouthOpen: pre * (1 - chewAmp) + chew * chewAmp, headTilt: 4.5 * lift + 2 * sinT(t, 8) * chewAmp, squash: 0.01 * sinT(t, 8) * chewAmp, expr: "senang",
  };
};
const chew = (t: number, who?: RetroParams): PP => eatPose(t, who, EAT_N);
const forkUp = (t: number, who?: RetroParams): PP => eatPose(t, who, 48);
const gulp = (t: number, who?: RetroParams): PP => eatPose(t, who, GULP_N, "gulp");
/** minum: tangan membawa gelas ke mulut, kepala tengadah, minum, lalu turun */
const drink = (t: number, who?: RetroParams): PP => {
  const lift = bump(t, 0, 14, 32, 46);
  const info = rigOf(who, { bob: 2 * lift });
  const hx = info.head[0], hy = info.head[1], R = info.R;
  const restR: Pt = [info.cx + info.bw * 0.5 + 8, info.bodyTop + info.bh * 0.66];
  const armR = lerp2(ik2(info.shR, restR, info.seg, 1), ik2(info.shR, [hx + R * 0.52, hy + R * 0.9], info.seg, 1), lift);
  const tgL: Pt = [info.cx - info.bw * 0.46 - 6, info.bodyTop + info.bh * 0.6];
  return {
    ...BASE_FRONT, bob: 2 * lift, armR, armL: ik2(info.shL, tgL, info.seg, -1),
    headTilt: -12 * lift, mouthOpen: 0.1 + 0.3 * lift, expr: lift > 0.6 ? "senang" : "datar", squash: -0.012 * lift,
  };
};
/** mengusap perut puas: telapak benar-benar melingkar di perut */
const rubBelly = (t: number, who?: RetroParams): PP => {
  const info = rigOf(who, { squash: -0.02 });
  const th = (t / 36) * TAU;
  const tgR: Pt = [info.cx + info.bw * 0.08 + 30 * Math.cos(th), info.bodyTop + info.bh * 0.66 + 20 * Math.sin(th)];
  const tgL: Pt = [info.cx - info.bw * 0.5 - 8, info.bodyTop + info.bh * 0.62];
  return {
    ...BASE_FRONT, armR: ik2(info.shR, tgR, info.seg, 1), armL: ik2(info.shL, tgL, info.seg, -1),
    squash: -0.02 + 0.01 * sinT(t, 18), headTilt: 2 * sinT(t, 36), expr: "senang", mouthOpen: 0.15,
  };
};
/** menelan: dagu naik, tenggorokan turun, bahu naik, lega */
const swallow = (t: number): PP => kfM(t, [
  [0, { mouthOpen: 0.1 }],
  [8, { mouthOpen: 0, headTilt: -7, bob: 3 }],
  [15, { mouthOpen: 0, headTilt: -9, bob: 6, squash: -0.03 }],
  [22, { mouthOpen: 0, headTilt: 0, bob: 0, squash: 0.04, expr: "senang" }],
  [30, { mouthOpen: 0.15, expr: "senang" }],
], BASE_FRONT);
/** dokter menempelkan stetoskop ke perut lalu menggeleng takjub */
const stetho = (t: number): PP => kfM(t, [
  [0, { armR: [20, -20], armL: [-18, 10], expr: "datar" }],
  [16, { armR: [28, -96], armL: [-18, 10], expr: "datar", headTilt: 4 }],
  [26, { armR: [28, -96], armL: [-18, 10], expr: "kaget", headTilt: -3 }],
  [36, { armR: [28, -96], armL: [-18, 10], expr: "kaget", headTilt: 5 }],
  [46, { armR: [28, -96], armL: [-18, 10], expr: "kaget", headTilt: -5 }],
], BASE_FRONT);
/** menggerinda: dua tangan ke depan menahan gerinda, badan sedikit membungkuk, getar halus */
const grind = (t: number): PP => ({
  ...BASE_SIDE, pitch: 7 + 1.5 * sinT(t, 4), armL: [74, 28], armR: [78, 22], legL: [16, -14], legR: [-10, -8], bob: 0.8 * sinT(t, 4), expr: "datar",
});
/** mengangguk puas */
const nodHappy = (t: number): PP => ({ ...BASE_FRONT, pitch: 2 + 4 * sinT(t, 30), headTilt: 2 * sinT(t, 30), bob: 2 * Math.abs(sinT(t, 30)), expr: "nyengir", armL: [-18, 10], armR: [18, -10] });
const handBelly = (p: RetroParams): Pt => handR(p);
ACTIONS.push(
  { id: "chew", label: "MAKAN: SUAP GARPU → MULUT → KUNYAH", dur: EAT_N, view: "front", loop: true, pose: chew,
    props: (t, p) => { const k = eatLift("chew", t); return [{ kind: "fork", at: handR(p), rot: -0.55 - 0.9 * k, size: 0.7 }]; } },
  { id: "gulp", label: "MASUKKAN SATU PESAWAT UTUH KE MULUT (tahan di mulut)", dur: GULP_N, view: "front", pose: gulp },
  { id: "swallow", label: "MENELAN (dagu naik, bahu naik)", dur: 30, view: "front", pose: swallow },
  { id: "drink", label: "MINUM AIR DARI GELAS BESAR", dur: 48, view: "front", pose: drink,
    props: (t, p) => { const k = eatLift("drink", t); return [{ kind: "glass", at: [handR(p)[0], handR(p)[1] - 24], rot: -0.5 * k, size: 1 }]; } },
  { id: "rubBelly", label: "MENGUSAP PERUT PUAS", dur: 36, view: "front", loop: true, pose: rubBelly },
  { id: "forkUp", label: "SATU SUAPAN GARPU RAKSASA (gigit)", dur: 48, view: "front", pose: forkUp,
    props: (t, p) => { const k = eatLift("forkUp", t); return [{ kind: "fork", at: handR(p), rot: -0.55 - 0.9 * k, size: 0.7 }]; } },
  { id: "stetho", label: "DOKTER: STETOSKOP DI PERUT, MENGGELENG TAKJUB", dur: 46, view: "front", pose: stetho,
    props: (_t, p) => [{ kind: "stetho", at: handBelly(p), size: 1 }] },
  { id: "grind", label: "MENGGERINDA LOGAM (percikan)", dur: 20, view: "side", loop: true, pose: grind,
    props: (_t, p) => [{ kind: "grinder", at: mid(handR(p), handL(p)), size: 1, on: true }] },
  { id: "nodHappy", label: "MENGANGGUK PUAS", dur: 30, view: "front", loop: true, pose: nodHappy },
);

/** Mengambil pose siap pakai dari pustaka `ACTIONS` berdasarkan id dan frame `t`. */
export const poseOf = (id: string, t: number, who: RetroParams): RetroParams => {
  const a = ACTIONS.find((x) => x.id === id)!;
  return { ...who, ...(a.view === "side" ? BASE_SIDE : BASE_FRONT), light: -1, ...a.pose(t, who) } as RetroParams;
};

/* ================================================================== */
/* Spring / Overshoot Curves, Gerak Sekunder & Helper `act()` 60 fps  */
/* ================================================================== */

/** Kurva overshoot kubik (easeOutBack) pada progres ternormalisasi `x` (0..1). */
export const overshootEase = (x: number, s = 1.70158): number => {
  const t = clamp01(x) - 1;
  return 1 + (s + 1) * t * t * t + s * t * t;
};

/** Antisipasi mundur singkat diikuti hentakan overshoot lalu tenang di 1.0. */
export const anticipateOvershoot = (x: number, s = 1.4): number => {
  const t = clamp01(x);
  if (t < 0.2) {
    const u = t / 0.2;
    return -0.14 * Math.sin(u * Math.PI);
  }
  return overshootEase((t - 0.2) / 0.8, s);
};

/** Pegas teredam analitik berbasis detik elapsed (`tSec >= 0`), konvergen mulus ke 1.0. */
export const springSec = (tSec: number, stiffness = 190, damping = 15): number => {
  if (tSec <= 0) return 0;
  const wn = Math.sqrt(Math.max(1e-4, stiffness));
  const zeta = damping / (2 * wn);
  if (zeta < 0.999) {
    const wd = wn * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * wn * tSec);
    return 1 - decay * (Math.cos(wd * tSec) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tSec));
  }
  const decay = Math.exp(-wn * tSec);
  return 1 - decay * (1 + wn * tSec);
};

/** Pegas teredam deterministik di domain 0..1 (`u = 0` -> 0, `u = 1` -> 1 tepat tanpa loncat). */
export const spring01 = (u: number, stiffness = 210, damping = 15): number => {
  const t = clamp01(u);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const raw = springSec(t * 0.65, stiffness, damping);
  const end = springSec(0.65, stiffness, damping);
  return raw / Math.max(1e-4, end);
};

/** Interpolator keyframe dengan kurva overshoot/pegas agar gerak terasa kenyal & bertenaga. */
export const kfSpring = (t: number, keys: Key[], base: PP, s = 1.35): PP => {
  const full = (p: PP): PP => ({ ...base, ...p });
  if (t <= keys[0][0]) return full(keys[0][1]);
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0] = keys[i], [t1, p1] = keys[i + 1];
    if (t <= t1) return mixPose(full(p0), full(p1), overshootEase((t - t0) / Math.max(1e-6, t1 - t0), s));
  }
  return full(keys[keys.length - 1][1]);
};

/** Denyut squash-and-stretch singkat saat mendarat atau benturan pada frame `hitFrame`. */
export const squashPulse = (f: number, hitFrame: number, amp = 0.14, durFrames = 18, fps = 60): number => {
  const df = f - hitFrame;
  if (df < 0 || df > durFrames) return 0;
  const u = df / Math.max(1, durFrames);
  const decay = Math.exp(-u * (4.2 * (60 / Math.max(15, fps))));
  return amp * decay * Math.cos(u * Math.PI * 2.4);
};

/** Gerak sekunder organik (napas, angguk halus, geser berat badan, gerak tangan mikro) supaya tokoh tak pernah kaku. */
export const secondaryMotion = (f: number, seed = 0, fps = 60, amp = 1.0): PP => {
  const sec = f / Math.max(1, fps);
  const ph = seed * 1.91;
  const br = breathe(f, seed, fps);
  return {
    bob: br * 0.65 * amp,
    headTilt: (Math.sin(sec * 1.35 + ph) * 2.1 + Math.sin(sec * 2.8 + ph * 0.7) * 0.7) * amp,
    pitch: Math.sin(sec * 0.95 + ph * 1.3) * 1.6 * amp,
    look: Math.sin(sec * 0.8 + ph * 2.1) * 0.25 * amp,
    squash: -br * 0.005 * amp,
  };
};

/** Menggabungkan karakter diam dengan pose dasar + gerak sekunder + kedip mata pada 60 fps. */
export const idleAlive = (who: RetroParams, f: number, seed = 0, fps = 60, amp = 1.0): RetroParams => {
  const sec = secondaryMotion(f, seed, fps, amp);
  const base = who.view === "back" ? BASE_BACK : who.view === "side" || who.view === "sideR" ? BASE_SIDE_R : who.view === "sideL" ? BASE_SIDE_L : BASE_FRONT;
  return {
    ...base,
    ...who,
    bob: (who.bob ?? 0) + (sec.bob ?? 0),
    headTilt: (who.headTilt ?? 0) + (sec.headTilt ?? 0),
    pitch: (who.pitch ?? 0) + (sec.pitch ?? 0),
    look: (who.look ?? 0) + (sec.look ?? 0),
    squash: (who.squash ?? 0) + (sec.squash ?? 0),
    ...life(f, seed, fps),
  } as RetroParams;
};

export type ActOptions = {
  seed?: number;
  fps?: number;
  speed?: number;
  smooth?: boolean;
  secondary?: number;
};

/** Helper `act()` bersama standar 60 fps: evaluasi `ACTIONS` + penghalusan temporal 1-2-1 + gerak sekunder + `life()`. */
export const act = (
  who: RetroParams,
  id: string,
  f: number,
  f0 = 0,
  opts: number | ActOptions = 0,
): RetroParams => {
  const cfg: ActOptions = typeof opts === "number" ? { seed: opts } : opts;
  const seed = cfg.seed ?? 0;
  const fps = cfg.fps ?? 60;
  const speed = cfg.speed ?? 1;
  const smooth = cfg.smooth ?? true;
  const secAmp = cfg.secondary ?? 0;

  const a = ACTIONS.find((x) => x.id === id);
  if (!a) return idleAlive(who, f, seed, fps, 1.0);

  const t = Math.max(0, f - f0) * (30 / fps) * speed;
  const w = (x: number) => {
    const u = Math.max(0, x);
    return a.loop ? ((u % a.dur) + a.dur) % a.dur : Math.min(a.dur, u);
  };

  let res: RetroParams;
  if (smooth && fps > 30) {
    const d = (30 / fps) * speed;
    const pm = poseOf(id, w(t - d), who);
    const pc = poseOf(id, w(t), who);
    const pp = poseOf(id, w(t + d), who);
    res = mixPose(mixPose(pm, pp, 0.5), pc, 0.5) as RetroParams;
  } else {
    res = poseOf(id, w(t), who);
  }

  if (secAmp > 0) {
    const sec = secondaryMotion(f, seed, fps, secAmp);
    res.bob = (res.bob ?? 0) + (sec.bob ?? 0);
    res.headTilt = (res.headTilt ?? 0) + (sec.headTilt ?? 0);
  }
  return { ...res, ...life(f, seed, fps) } as RetroParams;
};



/* ---------------------------------------------------------------- AKSI KERJA (standar "Aksi Sinkron Narasi", 11 Des 2026)
 * Siklus berulang berbasis 30 fps, tampak samping (menghadap kanan; `view: "sideL"` otomatis dicerminkan).
 * Tiap aksi punya `hit` (frame kontak yang dijangkar ke kata kerja narasi lewat `aksiAt`) dan `events`
 * (frame SFX/efek per siklus). Alat digambar lewat `props` → `drawProp` (alat2d.ts) melewati kedua tangan.
 */
const toolTipOf = (pr: Prop): Pt => toolTipRaw(pr) ?? pr.at;
const dirOf = (p: RetroParams): 1 | -1 => (p.view === "sideL" ? -1 : 1);
/** umur partikel (frame) sejak kejadian `at` di siklus berdurasi `dur` */
const ageOf = (t: number, at: number, dur: number) => { const u = ((t % dur) + dur) % dur; return u >= at ? u - at : u + dur - at; };

/* IK lengan tampak samping: tangan benar-benar memegang alat. Sudut lengan di drawRetro samping = sudut dunia
 * (0 = ke bawah, 90 = ke depan, 180 = ke atas; sudah dikompensasi `pitch`), jadi cukup cari bahu lalu IK 2 ruas. */
const shoulderSide = (P: PP, who?: RetroParams): Pt => {
  const Q = { build: "sedang", ...(who ?? {}), ...P, view: "side", squash: 0, lean: 0, armR: [0, 0] } as RetroParams;
  const L = retroRigInfo(Q).seg, h = retroHandCanvas(Q, "R");
  return [h[0], h[1] - 2 * L];
};
const ikSide = (sh: Pt, tg: Pt, L: number): [number, number] => {
  const dx = tg[0] - sh[0], dy = tg[1] - sh[1];
  const d = Math.min(Math.hypot(dx, dy), 2 * L * 0.999);
  const phi = Math.atan2(dx, dy) * (180 / Math.PI), g = Math.acos(d / (2 * L)) * (180 / Math.PI);
  return [phi - g, 2 * g];
};
type ToolKey = [number, PP & { R: Pt; L: Pt }];
/** pose kunci badan + titik genggam tangan (kanvas, menghadap kanan) → sudut lengan lewat IK */
const toolPose = (t: number, keys: ToolKey[], who?: RetroParams): PP => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, k0] = keys[i], [t1, k1] = keys[i + 1];
  const k = ease((t - t0) / Math.max(1e-6, t1 - t0));
  const { R: R0, L: L0, ...b0 } = k0, { R: R1, L: L1, ...b1 } = k1;
  const body = mixPose({ ...BASE_SIDE, ...b0 }, { ...BASE_SIDE, ...b1 }, k);
  const sh = shoulderSide(body, who), seg = retroRigInfo({ build: "sedang", ...(who ?? {}) } as RetroParams).seg;
  const R: Pt = [R0[0] + (R1[0] - R0[0]) * k, R0[1] + (R1[1] - R0[1]) * k];
  const L: Pt = [L0[0] + (L1[0] - L0[0]) * k, L0[1] + (L1[1] - L0[1]) * k];
  return { ...body, armR: ikSide(sh, R, seg), armL: ikSide(sh, L, seg) };
};

const GALI_N = 30;
/** menggali dengan sekop: siap → tusuk (kaki menekan, f7) → ungkit (f14) → buang tanah ke depan (f21) → kembali */
const GALI_K: ToolKey[] = [
  [0, { pitch: 12, legL: [22, -12], legR: [-14, -6], L: [300, 640], R: [350, 730] }],
  [7, { pitch: 26, legL: [36, -34], legR: [-10, -24], bob: -12, squash: 0.045, headTilt: -5, L: [322, 692], R: [366, 772] }],
  [14, { pitch: 18, legL: [30, -22], legR: [-12, -14], bob: -5, headTilt: -3, L: [272, 700], R: [332, 735] }],
  [21, { pitch: -2, legL: [20, -8], legR: [-16, -4], bob: 2, squash: -0.02, headTilt: 4, L: [298, 652], R: [340, 590] }],
  [GALI_N, { pitch: 12, legL: [22, -12], legR: [-14, -6], L: [300, 640], R: [350, 730] }],
];
const gali = (t: number, who?: RetroParams): PP => toolPose(t, GALI_K, who);

const CANGKUL_N = 30;
/** mencangkul: ayun ke atas kepala (f9) → hantam tanah (f14) → tarik tanah ke belakang (f20) → siap */
const CANGKUL_K: ToolKey[] = [
  [0, { pitch: 14, legL: [26, -10], legR: [-18, -6], L: [292, 690], R: [340, 712] }],
  [9, { pitch: -8, legL: [22, -6], legR: [-20, -4], bob: 6, headTilt: -5, squash: -0.03, L: [218, 352], R: [258, 330] }],
  [14, { pitch: 30, legL: [32, -26], legR: [-14, -18], bob: -8, squash: 0.055, headTilt: -4, L: [325, 725], R: [360, 775] }],
  [20, { pitch: 24, legL: [28, -20], legR: [-14, -14], bob: -5, L: [298, 742], R: [342, 772] }],
  [CANGKUL_N, { pitch: 14, legL: [26, -10], legR: [-18, -6], L: [292, 690], R: [340, 712] }],
];
const cangkul = (t: number, who?: RetroParams): PP => toolPose(t, CANGKUL_K, who);

const TIMBA_N = 24;
/** menimba: tarik tali timba tangan bergantian (tarik di f6 & f18), badan condong ke belakang menahan beban */
const timbaPose = (t: number, who?: RetroParams): PP => {
  const s = Math.sin((t / TIMBA_N) * TAU), pull = Math.abs(Math.cos((t / TIMBA_N) * TAU));
  const body: PP = { ...BASE_SIDE, pitch: -6 - 4 * pull, legL: [24, -10], legR: [-12, -8], bob: -4 * pull, squash: 0.02 * pull, headTilt: -6 + 3 * s };
  const sh = shoulderSide(body, who), seg = retroRigInfo({ build: "sedang", ...(who ?? {}) } as RetroParams).seg;
  return { ...body, armR: ikSide(sh, [352, 540 - 110 * s], seg), armL: ikSide(sh, [348, 540 + 110 * s], seg) };
};

const TABUR_N = 24;
/** menabur dedak/benih dari tampah: tangan kanan mencomot (f4) → tarik (f10) → kibas lepas (f14) → kembali */
const TABUR_K: ToolKey[] = [
  [0, { pitch: 6, legL: [12, -6], legR: [-8, -4], L: [322, 690], R: [344, 676] }],
  [4, { pitch: 10, legL: [12, -6], legR: [-8, -4], headTilt: -4, L: [324, 694], R: [352, 684] }],
  [10, { pitch: 2, legL: [12, -6], legR: [-8, -4], bob: 2, L: [322, 690], R: [302, 612] }],
  [14, { pitch: 10, legL: [16, -8], legR: [-8, -4], headTilt: 2, squash: -0.015, L: [322, 690], R: [428, 560] }],
  [18, { pitch: 8, legL: [14, -6], legR: [-8, -4], L: [322, 690], R: [408, 584] }],
  [TABUR_N, { pitch: 6, legL: [12, -6], legR: [-8, -4], L: [322, 690], R: [344, 676] }],
];
const tabur = (t: number, who?: RetroParams): PP => toolPose(t, TABUR_K, who);

const SAPU_N = 20;
/** menyapu: membungkuk, kedua tangan menyorong sapu maju (sapuan di f5) lalu menarik kembali */
const sapuPose = (t: number, who?: RetroParams): PP => {
  const s = Math.sin((t / SAPU_N) * TAU);
  const body: PP = { ...BASE_SIDE, pitch: 20 + 3 * s, legL: [26, -16], legR: [-16, -10], bob: -6 - 2 * s, headTilt: -6, squash: 0.01 * Math.max(0, s) };
  const sh = shoulderSide(body, who), seg = retroRigInfo({ build: "sedang", ...(who ?? {}) } as RetroParams).seg;
  return { ...body, armL: ikSide(sh, [292 + 38 * s, 648], seg), armR: ikSide(sh, [342 + 38 * s, 728], seg) };
};

const ADUK_N = 20;
const PAN_OFF: Pt = [150, 8];
/** menggoreng: tangan kiri memegang wajan (bergoyang tiap f10), tangan kanan mengaduk melingkar dengan sutil */
const adukPose = (t: number, who?: RetroParams): PP => {
  const a = (t / ADUK_N) * TAU, toss = Math.max(0, Math.sin(a * 2)) ** 2;
  const body: PP = { ...BASE_SIDE, pitch: 8, legL: [10, -6], legR: [-8, -4], bob: -toss, headTilt: -6 };
  const sh = shoulderSide(body, who), seg = retroRigInfo({ build: "sedang", ...(who ?? {}) } as RetroParams).seg;
  return { ...body, armL: ikSide(sh, [318, 662 - 14 * toss], seg), armR: ikSide(sh, [430 + 26 * Math.cos(a), 600 + 16 * Math.sin(a)], seg) };
};

ACTIONS.push(
  { id: "gali", label: "MENGGALI (sekop)", dur: GALI_N, view: "side", loop: true, pose: gali, hit: 7, events: [[7, "tusuk"], [21, "buang"]],
    props: (t, p) => {
      const tl = { kind: "sekop" as const, at: handL(p), b: handR(p), dir: dirOf(p), on: (t % GALI_N) > 9 && (t % GALI_N) < 22 };
      const out: Prop[] = [tl];
      const age = ageOf(t, 21, GALI_N);
      if (age < 20) out.push({ kind: "tanah", at: toolTipOf({ ...tl, at: handL({ ...p, ...gali(21, p) } as RetroParams), b: handR({ ...p, ...gali(21, p) } as RetroParams) }), n: age, dir: dirOf(p) });
      return out;
    } },
  { id: "cangkul", label: "MENCANGKUL", dur: CANGKUL_N, view: "side", loop: true, pose: cangkul, hit: 14, events: [[14, "cangkul"]],
    props: (t, p) => {
      const out: Prop[] = [{ kind: "cangkul", at: handL(p), b: handR(p), rot: forearm(p, "R"), dir: dirOf(p) }];
      const age = ageOf(t, 14, CANGKUL_N);
      if (age < 14) { const P = { ...p, ...cangkul(14, p) } as RetroParams; out.push({ kind: "tanah", at: toolTipOf({ kind: "cangkul", at: handL(P), b: handR(P), rot: forearm(P, "R"), dir: dirOf(p) }), n: age * 0.7, dir: (-dirOf(p)) as 1 | -1, size: 0.7 }); }
      return out;
    } },
  { id: "timba", label: "MENIMBA (tarik tali bergantian)", dur: TIMBA_N, view: "side", loop: true, pose: timbaPose, hit: 6, events: [[6, "tarik"], [18, "tarik"]],
    props: (_t, p) => [{ kind: "tali", at: handR(p), b: handL(p), dir: dirOf(p), layer: "back" }] },
  { id: "tabur", label: "MENABUR DEDAK / BENIH (tampah)", dur: TABUR_N, view: "side", loop: true, pose: tabur, hit: 14, events: [[14, "tabur"]],
    props: (t, p) => {
      const out: Prop[] = [{ kind: "tampah", at: handL(p), dir: dirOf(p) }];
      const age = ageOf(t, 14, TABUR_N);
      if (age < 22) out.push({ kind: "biji", at: handR({ ...p, ...tabur(14, p) } as RetroParams), n: age, dir: dirOf(p) });
      return out;
    } },
  { id: "sapu", label: "MENYAPU", dur: SAPU_N, view: "side", loop: true, pose: sapuPose, hit: 5, events: [[5, "sapu"]],
    props: (_t, p) => [{ kind: "sapu", at: handL(p), b: handR(p), dir: dirOf(p) }] },
  { id: "aduk", label: "MENGGORENG: GOYANG WAJAN + ADUK SUTIL", dur: ADUK_N, view: "side", loop: true, pose: adukPose, hit: 0, events: [[0, "sreng"], [10, "sreng"]],
    props: (_t, p) => [{ kind: "wajan", at: handL(p), dir: dirOf(p), on: true, layer: "back" }, { kind: "sutil", at: handR(p), b: [handL(p)[0] + dirOf(p) * PAN_OFF[0], handL(p)[1] + PAN_OFF[1]], dir: dirOf(p) }] },
);

/* kontak & kejadian aksi lama agar bisa dijangkar `aksiAt` (frame @30) */
const HIT_LAMA: Record<string, { hit: number; events?: [number, string][] }> = {
  throw: { hit: THROW_AT, events: [[THROW_AT, "lempar"]] },
  throwpaper: { hit: THROW_AT, events: [[THROW_AT, "lempar"]] },
  pick: { hit: 26, events: [[26, "ambil"]] },
  push: { hit: 0, events: [[0, "seret"], [15, "seret"]] },
  hammer: { hit: 0, events: [[0, "palu"]] },
  hammerStand: { hit: 0, events: [[0, "palu"]] },
  jump: { hit: 32, events: [[32, "mendarat"]] },
};
ACTIONS.forEach((a) => { const h = HIT_LAMA[a.id]; if (h && a.hit === undefined) { a.hit = h.hit; a.events = a.events ?? h.events; } });

/* ---------------------------------------------------------------- AKSI BIOPORI (12 Des 2026): bor tanah, cabut bor, isi sampah */
const BOR_N = 30;
/** fase putar gagang T bor: ±70° (tangan bersilang lewat tengah, tampak samping) */
const borPhase = (t: number) => Math.sin((t / BOR_N) * TAU) * 1.22;
const BOR_C: Pt = [372, 590];
/** mengebor tanah: kedua tangan di ujung gagang T memutar bolak-balik sambil menekan (tekan di f8 & f23) */
const borPose = (t: number, who?: RetroParams): PP => {
  const ph = borPhase(t), press = Math.abs(Math.cos((t / BOR_N) * TAU));
  const body: PP = { ...BASE_SIDE, pitch: 16 + 5 * press, legL: [22, -12], legR: [-14, -8], bob: -4 - 6 * press, squash: 0.03 * press, headTilt: -8 };
  const sh = shoulderSide(body, who), seg = retroRigInfo({ build: "sedang", ...(who ?? {}) } as RetroParams).seg;
  const w = 44 * Math.sin(ph), y = BOR_C[1] + 10 * press;
  return { ...body, armR: ikSide(sh, [BOR_C[0] + w, y], seg), armL: ikSide(sh, [BOR_C[0] - w, y], seg) };
};
const CABUT_N = 40;
/** mencabut bor berisi kompos: jongkok-genggam (f0) → tarik ke atas (f22) → tahan, tunjukkan kompos */
const CABUT_K: ToolKey[] = [
  [0, { pitch: 22, legL: [36, -40], legR: [-6, -34], bob: -26, squash: 0.05, L: [360, 640], R: [384, 640] }],
  [10, { pitch: 26, legL: [40, -46], legR: [-4, -40], bob: -30, squash: 0.06, headTilt: -6, L: [360, 650], R: [384, 650] }],
  [22, { pitch: -6, legL: [14, -6], legR: [-10, -4], bob: 2, squash: -0.03, headTilt: 6, L: [360, 470], R: [384, 470] }],
  [CABUT_N, { pitch: -4, legL: [14, -6], legR: [-10, -4], bob: 0, headTilt: 4, L: [360, 478], R: [384, 478] }],
];
const cabut = (t: number, who?: RetroParams): PP => toolPose(Math.min(t, CABUT_N), CABUT_K, who);
const ISI_N = 28;
/** mengisi lubang dengan sampah dapur: kiri memeluk keranjang, kanan merogoh (f5) → turun ke lubang (f14, lepas) → naik */
const ISI_K: ToolKey[] = [
  [0, { pitch: 10, legL: [18, -10], legR: [-10, -6], L: [318, 640], R: [330, 610] }],
  [5, { pitch: 12, legL: [18, -10], legR: [-10, -6], headTilt: -4, L: [318, 640], R: [350, 640] }],
  [14, { pitch: 30, legL: [30, -30], legR: [-8, -22], bob: -14, squash: 0.04, headTilt: -8, L: [318, 660], R: [430, 760] }],
  [20, { pitch: 26, legL: [28, -26], legR: [-8, -20], bob: -10, L: [318, 656], R: [424, 744] }],
  [ISI_N, { pitch: 10, legL: [18, -10], legR: [-10, -6], L: [318, 640], R: [330, 610] }],
];
const isi = (t: number, who?: RetroParams): PP => toolPose(t, ISI_K, who);
const borGrip = (p: RetroParams): Pt => mid(handR(p), handL(p));

ACTIONS.push(
  { id: "bor", label: "MENGEBOR TANAH (bor biopori, gagang T)", dur: BOR_N, view: "side", loop: true, pose: borPose, hit: 8, events: [[8, "bor"], [23, "bor"]],
    props: (t, p) => {
      const out: Prop[] = [{ kind: "bor", at: borGrip(p), rot: borPhase(t), dir: dirOf(p), layer: "back", n: 1 }];
      for (const h of [8, 23]) { const age = ageOf(t, h, BOR_N); if (age < 16) out.push({ kind: "tanah", at: [borGrip(p)[0] + dirOf(p) * 10, 948], n: age, dir: (h === 8 ? dirOf(p) : -dirOf(p)) as 1 | -1, size: 0.55 }); }
      return out;
    } },
  { id: "cabut", label: "MENCABUT BOR BERISI KOMPOS", dur: CABUT_N, view: "side", pose: cabut, hit: 22, events: [[22, "cabut"]],
    props: (t, p) => [{ kind: "bor", at: borGrip(p), rot: 0, dir: dirOf(p), on: t > 14, layer: "back" }] },
  { id: "isi", label: "MENGISI LUBANG DENGAN SAMPAH DAPUR", dur: ISI_N, view: "side", loop: true, pose: isi, hit: 14, events: [[14, "isi"]],
    props: (t, p) => {
      const out: Prop[] = [{ kind: "keranjang", at: handL(p), dir: dirOf(p) }];
      const age = ageOf(t, 14, ISI_N);
      if (age < 18) out.push({ kind: "sampah", at: handR({ ...p, ...isi(14, p) } as RetroParams), n: age, dir: dirOf(p) });
      else if (age > 20 || age < 0) out.push({ kind: "sampah", at: handR(p), n: -1, dir: dirOf(p) });
      return out;
    } },
);

/* ---------------------------------------------------------------- AKSI KENTUT BALON (12 Des 2026): ikat balon, bawa balon, pegang APAR */
const IKET_N = 24;
/** mengikat leher balon: kiri memegang leher (balon di atas), kanan melilit (f4–f10) → tarik kencang (f12) → lepas */
const IKET_K: ToolKey[] = [
  [0, { pitch: 4, legL: [10, -4], legR: [-8, -4], headTilt: -4, L: [384, 600], R: [400, 640] }],
  [4, { pitch: 6, legL: [10, -4], legR: [-8, -4], headTilt: -6, L: [384, 600], R: [424, 596] }],
  [8, { pitch: 6, legL: [10, -4], legR: [-8, -4], headTilt: -6, L: [384, 600], R: [360, 612] }],
  [12, { pitch: 2, legL: [10, -4], legR: [-8, -4], headTilt: 2, bob: 2, squash: -0.02, L: [380, 590], R: [404, 676] }],
  [18, { pitch: 4, legL: [10, -4], legR: [-8, -4], headTilt: -2, L: [384, 598], R: [404, 660] }],
  [IKET_N, { pitch: 4, legL: [10, -4], legR: [-8, -4], headTilt: -4, L: [384, 600], R: [400, 640] }],
];
const iket = (t: number, who?: RetroParams): PP => toolPose(t, IKET_K, who);
/** berjalan (samping) sambil mengangkat seikat balon di tangan kanan */
const balonJalan = (t: number, who?: RetroParams): PP => {
  const body = walkSide(t / 30);
  const sh = shoulderSide(body, who), seg = retroRigInfo({ build: "sedang", ...(who ?? {}) } as RetroParams).seg;
  return { ...body, armR: ikSide(sh, [372, 446 + 6 * Math.sin((t / 30) * TAU * 2)], seg) };
};
const APAR_N = 30;
/** membawa alat pemadam (APAR): kiri menenteng tabung, kanan mengarahkan selang ke depan; semprot kecil di f15 */
const APAR_K: ToolKey[] = [
  [0, { pitch: 4, legL: [12, -6], legR: [-10, -4], L: [318, 690], R: [440, 600] }],
  [15, { pitch: 8, legL: [14, -8], legR: [-10, -4], bob: -3, squash: 0.02, L: [320, 694], R: [452, 594] }],
  [APAR_N, { pitch: 4, legL: [12, -6], legR: [-10, -4], L: [318, 690], R: [440, 600] }],
];
const apar = (t: number, who?: RetroParams): PP => toolPose(t, APAR_K, who);

ACTIONS.push(
  { id: "iket", label: "MENGIKAT BALON", dur: IKET_N, view: "side", loop: true, pose: iket, hit: 12, events: [[12, "iket"]],
    props: (_t, p) => [{ kind: "balon", at: handL(p), dir: dirOf(p), n: 0, layer: "back" }] },
  { id: "balonjalan", label: "JALAN MEMBAWA SEIKAT BALON", dur: 30, view: "side", loop: true, pose: balonJalan, hit: 0, events: [[0, "langkah"], [15, "langkah"]],
    props: (_t, p) => [{ kind: "balon", at: handR(p), dir: dirOf(p), n: 5, layer: "back" }] },
  { id: "apar", label: "MEMBAWA APAR (alat pemadam api)", dur: APAR_N, view: "side", loop: true, pose: apar, hit: 15, events: [[15, "semprot"]],
    props: (t, p) => {
      const out: Prop[] = [{ kind: "apar", at: handL(p), b: handR(p), dir: dirOf(p) }];
      const age = ageOf(t, 15, APAR_N);
      if (age < 14) out.push({ kind: "semprot", at: [handR(p)[0] + dirOf(p) * 40, handR(p)[1]], n: age, dir: dirOf(p) });
      return out;
    } },
);

/* ---------------------------------------------------------------- AKSI POHON ASAM (13 Des 2026): galah, tepuk nyamuk, tarik tikar */
const GALAH_N = 24;
/** memukul dahan dengan galah bambu: kedua tangan di atas-depan kepala, sodok ke atas (kontak f9), tarik turun.
 * Galahnya 3D (panjang 3–4 m, lewat `RetroInHand`), jadi aksi ini tanpa props 2D. */
const GALAH_K: ToolKey[] = [
  [0, { pitch: -8, legL: [16, -8], legR: [-12, -6], headTilt: -14, L: [356, 470], R: [392, 392] }],
  [9, { pitch: -14, legL: [18, -6], legR: [-14, -4], bob: 8, squash: -0.03, headTilt: -18, L: [374, 410], R: [414, 322] }],
  [16, { pitch: -6, legL: [16, -8], legR: [-12, -6], bob: -2, headTilt: -12, L: [350, 486], R: [386, 410] }],
  [GALAH_N, { pitch: -8, legL: [16, -8], legR: [-12, -6], headTilt: -14, L: [356, 470], R: [392, 392] }],
];
const galah = (t: number, who?: RetroParams): PP => toolPose(t, GALAH_K, who);
const TEPUK_N = 26;
/** menepuk nyamuk di betis: membungkuk, tangan kanan ayun dari pinggang → tepuk betis (kontak f8) → garuk */
const TEPUK_K: ToolKey[] = [
  [0, { pitch: 14, legL: [18, -8], legR: [-10, -6], headTilt: 6, L: [330, 640], R: [372, 600] }],
  [8, { pitch: 34, legL: [20, -12], legR: [-10, -8], bob: -10, squash: 0.03, headTilt: 10, L: [318, 690], R: [338, 842] }],
  [14, { pitch: 30, legL: [20, -12], legR: [-10, -8], bob: -8, headTilt: 10, L: [318, 690], R: [348, 820] }],
  [20, { pitch: 30, legL: [20, -12], legR: [-10, -8], bob: -8, headTilt: 8, L: [318, 690], R: [340, 846] }],
  [TEPUK_N, { pitch: 14, legL: [18, -8], legR: [-10, -6], headTilt: 6, L: [330, 640], R: [372, 600] }],
];
const tepuk = (t: number, who?: RetroParams): PP => toolPose(t, TEPUK_K, who);
const TARIK_N = 22;
/** menarik tikar/kain sekuat tenaga: badan condong jauh ke belakang, kedua tangan rendah di depan, sentak (kontak f6) */
const TARIK_K: ToolKey[] = [
  [0, { pitch: 10, legL: [30, -14], legR: [-8, -6], headTilt: 4, L: [420, 760], R: [440, 770] }],
  [6, { pitch: -18, legL: [34, -20], legR: [-24, -10], bob: -12, squash: 0.04, headTilt: -10, L: [392, 742], R: [410, 750] }],
  [14, { pitch: -14, legL: [30, -18], legR: [-22, -10], bob: -10, headTilt: -8, L: [380, 736], R: [398, 744] }],
  [TARIK_N, { pitch: 10, legL: [30, -14], legR: [-8, -6], headTilt: 4, L: [420, 760], R: [440, 770] }],
];
const tarik = (t: number, who?: RetroParams): PP => toolPose(t, TARIK_K, who);
const TENDANG_N = 30;
/** menendang bola penalti: ancang (kaki kanan ditarik jauh ke belakang) → ayun → kontak f12 → lanjutan tinggi → turun */
const TENDANG_K: ToolKey[] = [
  [0, { pitch: 4, legL: [10, -4], legR: [-10, 6], headTilt: 6, L: [320, 600], R: [400, 610] }],
  [7, { pitch: -6, legL: [6, -6], legR: [-48, 70], bob: -6, headTilt: 10, L: [300, 520], R: [430, 560] }],
  [12, { pitch: -10, legL: [4, -8], legR: [40, 6], bob: -4, squash: 0.02, headTilt: 8, L: [290, 500], R: [440, 540] }],
  [18, { pitch: -16, legL: [2, -6], legR: [78, -4], bob: 4, headTilt: 2, L: [300, 480], R: [450, 520] }],
  [TENDANG_N, { pitch: 4, legL: [10, -4], legR: [-10, 6], headTilt: 6, L: [320, 600], R: [400, 610] }],
];
const tendang = (t: number, who?: RetroParams): PP => toolPose(t, TENDANG_K, who);

ACTIONS.push(
  { id: "galah", label: "MEMUKUL DAHAN DENGAN GALAH (galah 3D)", dur: GALAH_N, view: "side", loop: true, pose: galah, hit: 9, events: [[9, "pukul"]] },
  { id: "tendang", label: "MENENDANG BOLA (penalti)", dur: TENDANG_N, view: "side", pose: tendang, hit: 12, events: [[12, "tendang"]] },
  { id: "tepuk", label: "MENEPUK NYAMUK DI BETIS", dur: TEPUK_N, view: "side", loop: true, pose: tepuk, hit: 8, events: [[8, "tepuk"]] },
  { id: "tarik", label: "MENARIK TIKAR SEKUAT TENAGA", dur: TARIK_N, view: "side", pose: tarik, hit: 6, events: [[6, "sentak"]] },
);

/* ---------------------------------------------------------------- AKSI SINYAL GENTENG (20 Des 2026): panjat tangga, acungkan hape */
const PANJAT_N = 24;
/** memanjat tangga ke genteng: tangan & kaki bergantian naik satu anak tangga (kontak injak f12), badan condong ke tangga */
const PANJAT_K: ToolKey[] = [
  [0, { pitch: -6, legL: [-14, -62], legR: [18, -6], bob: 2, headTilt: -10, L: [436, 640], R: [452, 432] }],
  [6, { pitch: -8, legL: [-8, -30], legR: [14, -10], bob: 6, headTilt: -12, L: [440, 590], R: [458, 392] }],
  [12, { pitch: -6, legL: [18, -6], legR: [-14, -62], bob: 2, headTilt: -10, L: [452, 432], R: [436, 640] }],
  [18, { pitch: -8, legL: [14, -10], legR: [-8, -30], bob: 6, headTilt: -12, L: [458, 392], R: [440, 590] }],
  [PANJAT_N, { pitch: -6, legL: [-14, -62], legR: [18, -6], bob: 2, headTilt: -10, L: [436, 640], R: [452, 432] }],
];
const panjat = (t: number, who?: RetroParams): PP => toolPose(t, PANJAT_K, who);
const HAPE_N = 30;
/** mengacungkan hape ke langit cari sinyal: angkat (f10) → goyang pelan → turunkan ke depan dada & ketik (f24) */
const HAPE_K: ToolKey[] = [
  [0, { pitch: 4, legL: [12, -4], legR: [-10, -4], headTilt: 0, L: [330, 650], R: [382, 640] }],
  [10, { pitch: -10, legL: [14, -4], legR: [-12, -4], bob: 4, headTilt: -16, L: [330, 650], R: [474, 150] }],
  [17, { pitch: -12, legL: [14, -4], legR: [-12, -4], bob: 4, headTilt: -18, L: [330, 650], R: [490, 128] }],
  [24, { pitch: 8, legL: [12, -4], legR: [-10, -4], bob: -2, headTilt: 8, L: [360, 600], R: [400, 580] }],
  [HAPE_N, { pitch: 4, legL: [12, -4], legR: [-10, -4], headTilt: 0, L: [330, 650], R: [382, 640] }],
];
const hapePose = (t: number, who?: RetroParams): PP => toolPose(t, HAPE_K, who);
ACTIONS.push(
  { id: "panjat", label: "MEMANJAT TANGGA KE GENTENG", dur: PANJAT_N, view: "side", loop: true, pose: panjat, hit: 12, events: [[0, "injak"], [12, "injak"]],
    props: (_t, p) => [{ kind: "tangga", at: [dirOf(p) > 0 ? 432 : 168, 958], dir: dirOf(p), layer: "back" }] },
  { id: "angkat_hape", label: "MENGACUNGKAN HAPE CARI SINYAL", dur: HAPE_N, view: "side", loop: true, pose: hapePose, hit: 10, events: [[10, "angkat"], [24, "ketik"]],
    props: (t, p) => {
      const u = ((t % HAPE_N) + HAPE_N) % HAPE_N;
      return [{ kind: "hape", at: handR(p), dir: dirOf(p), on: u >= 10 && u < 24, n: u }];
    } },
);
