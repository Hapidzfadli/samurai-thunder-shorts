/* ================================================================== */
/* FACE LIFE — wajah hidup untuk drawRetro (tampak depan/3-4).         */
/* Kedip alami, mood kontinu (alis/kelopak/mulut/gigi), lirikan,       */
/* goyang kepala idle, angguk/geleng berpegas. Semua deterministik     */
/* (seed + frame), tanpa state. Pakai: <RetroCard {...faceAt(f,opts)}> */
/* ================================================================== */
import type { RetroParams } from "./drawRetro";

export type Mood = "datar" | "sombong" | "nyengir" | "tertawa" | "kaget" | "curiga" | "marah" | "senang";
type Brow = [number, number]; // [kemiringan derajat (+ marah), angkat -1..1]
type Tgt = { expr: "datar" | "kaget"; lid: [number, number]; brow: [Brow, Brow]; open: number; smile: number; smirk: number; teeth: number; tilt: number };

export const MOODS: Record<Mood, Tgt> = {
  datar:   { expr: "datar", lid: [0.3, 0.3],   brow: [[0, 0], [0, 0]],        open: 0,    smile: 0,    smirk: 0,    teeth: 0,   tilt: 0 },
  // sombong: satu alis naik, kelopak setengah, senyum miring, kepala miring
  sombong: { expr: "datar", lid: [0.48, 0.4],  brow: [[8, -0.1], [-8, 0.95]],  open: 0,    smile: 0.45, smirk: 0.9,  teeth: 0,   tilt: -5 },
  nyengir: { expr: "datar", lid: [0.32, 0.32], brow: [[-3, 0.3], [-3, 0.3]],   open: 0.26, smile: 1,    smirk: 0.2,  teeth: 1,   tilt: 3 },
  tertawa: { expr: "datar", lid: [0.62, 0.62], brow: [[-6, 0.5], [-6, 0.5]],   open: 0.7,  smile: 1,    smirk: 0,    teeth: 0.85, tilt: 6 },
  kaget:   { expr: "kaget", lid: [0, 0],       brow: [[-4, 1], [-4, 1]],       open: 0.55, smile: -0.3, smirk: 0,    teeth: 0,   tilt: 0 },
  curiga:  { expr: "datar", lid: [0.5, 0.5],   brow: [[14, -0.2], [14, -0.2]], open: 0,    smile: -0.25, smirk: -0.4, teeth: 0,  tilt: -3 },
  marah:   { expr: "datar", lid: [0.25, 0.25], brow: [[22, -0.35], [22, -0.35]], open: 0.2, smile: -0.6, smirk: 0,   teeth: 0.6, tilt: 0 },
  senang:  { expr: "datar", lid: [0.55, 0.55], brow: [[-4, 0.35], [-4, 0.35]], open: 0.36, smile: 1,    smirk: 0,    teeth: 0.55, tilt: 4 },
};

const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rng = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Kedip alami 0..1: selang acak 1,8–4,6 dtk, kadang kedip ganda; tutup 3 f, tahan 2 f, buka 7 f (@60). */
export const blinkAmt = (f: number, fps = 60, seed = 0): number => {
  const t = f / fps;
  let at = 0.5 + rng(seed) * 1.3, amt = 0;
  for (let i = 0; at <= t && i < 400; i++) {
    const amp = 0.85 + 0.15 * rng(seed * 5 + i);
    const prof = (u: number) => (u < 0 || u > 0.2 ? 0 : u < 0.055 ? smooth(u / 0.055) : u < 0.085 ? 1 : 1 - smooth((u - 0.085) / 0.115));
    amt = Math.max(amt, amp * prof(t - at));
    if (rng(seed * 9 + i * 3) > 0.82) amt = Math.max(amt, amp * prof(t - at - 0.24));
    at += 1.8 + rng(seed * 7 + i) * 2.8;
  }
  return amt;
};

/** Goyang idle + lirikan cepat (saccade) — tak pernah beku. */
export const idle = (f: number, fps = 60, seed = 0) => {
  const t = f / fps + seed * 3.1;
  const slot = Math.floor(t / 1.3 + rng(seed)), sf = t / 1.3 + rng(seed) - slot;
  const tgtX = (s: number) => (rng(s * 3 + seed) - 0.5) * 1.3, tgtY = (s: number) => (rng(s * 5 + seed + 1) - 0.5) * 0.9;
  const k = smooth(sf * 1.3 / 0.09);
  return {
    headTilt: 1.5 * Math.sin(t * 0.9) + 0.8 * Math.sin(t * 1.7 + 1),
    turn: 0.06 * Math.sin(t * 0.6 + 2),
    look: lerp(tgtX(slot - 1), tgtX(slot), k),
    lookY: lerp(tgtY(slot - 1), tgtY(slot), k),
  };
};

export type Hit = [frame: number, kind: "nod" | "shake" | "tilt", amp?: number];
/** Angguk/geleng/miring berpegas teredam, dipicu di frame tertentu (mis. kata yang ditekan). */
export const hits = (f: number, fps: number, list: Hit[]) => {
  let squash = 0, turn = 0, headTilt = 0;
  for (const [h, kind, amp = 1] of list) {
    const u = (f - h) / fps;
    if (u < 0 || u > 1.2) continue;
    if (kind === "nod") squash += 0.05 * amp * Math.exp(-5.5 * u) * Math.sin(2 * Math.PI * 2.4 * u);
    if (kind === "shake") turn += 0.55 * amp * Math.exp(-4.5 * u) * Math.sin(2 * Math.PI * 3.0 * u);
    if (kind === "tilt") headTilt += 8 * amp * Math.exp(-5 * u) * Math.sin(2 * Math.PI * 1.7 * u + 0.4);
  }
  return { squash, turn, headTilt };
};

export type FaceOpts = {
  seed?: number;
  fps?: number;
  moods: [frame: number, mood: Mood][]; // urut naik; transisi halus ke mood berikutnya
  ease?: number; // lama transisi (frame); bawaan 0,14 dtk
  talk?: number; // 0..1 bukaan mulut dari lip-sync (talkAt)
  hits?: Hit[];
  blink?: boolean; // bawaan true
};

/** Parameter wajah untuk frame `f` — sebarkan ke RetroCard/drawRetro. */
export const faceAt = (f: number, o: FaceOpts): Partial<RetroParams> => {
  const fps = o.fps ?? 60, ease = o.ease ?? Math.round(0.14 * fps);
  let ci = 0;
  for (let i = 0; i < o.moods.length; i++) if (f >= o.moods[i][0]) ci = i;
  const cur = MOODS[o.moods[ci][1]], prev = MOODS[o.moods[Math.max(0, ci - 1)][1]];
  const k = ci === 0 ? 1 : smooth((f - o.moods[ci][0]) / ease);
  const m = (a: number, b: number) => lerp(a, b, k);
  const br = (i: 0 | 1): Brow => [m(prev.brow[i][0], cur.brow[i][0]), m(prev.brow[i][1], cur.brow[i][1])];
  const bl = o.blink === false ? 0 : blinkAmt(f, fps, o.seed ?? 0);
  const lidBase: [number, number] = [m(prev.lid[0], cur.lid[0]), m(prev.lid[1], cur.lid[1])];
  const id = idle(f, fps, o.seed ?? 0), ht = hits(f, fps, o.hits ?? []);
  const talk = o.talk ?? 0;
  const teethBase = m(prev.teeth, cur.teeth);
  return {
    expr: k > 0.5 ? cur.expr : prev.expr,
    lidL: lidBase[0] + (1 - lidBase[0]) * bl,
    lidR: lidBase[1] + (1 - lidBase[1]) * bl,
    browL: br(0), browR: br(1),
    mouth: {
      open: Math.min(1, m(prev.open, cur.open) + talk * 0.6),
      smile: m(prev.smile, cur.smile),
      smirk: m(prev.smirk, cur.smirk),
      teeth: talk > 0.35 ? Math.max(teethBase, 0.45) : teethBase,
    },
    look: id.look, lookY: id.lookY,
    headTilt: m(prev.tilt, cur.tilt) + id.headTilt + ht.headTilt,
    turn: id.turn + ht.turn,
    squash: ht.squash,
  };
};

export type Wd = { w: string; s: number; e: number }; // kata + awal/akhir (detik, relatif awal klip suara)
/** Lip-sync dari timestamp kata (Whisper): mulut membuka-menutup per suku kata, menutup di antara kata. */
export const lipSync = (t: number, words: Wd[]): number => {
  if (!words.length) return 0;
  const w = words.find((x) => t >= x.s - 0.02 && t <= x.e + 0.02);
  if (!w) return t > words[0].s - 0.05 && t < words[words.length - 1].e + 0.12 ? 0.04 : 0;
  const syl = Math.max(1, Math.round(w.w.length / 3.3));
  const u = Math.max(0, Math.min(1, (t - w.s) / Math.max(0.05, w.e - w.s)));
  const env = Math.pow(Math.sin(Math.PI * u), 0.6);
  const osc = 0.5 + 0.5 * Math.abs(Math.sin(Math.PI * u * syl));
  return Math.min(1, 0.15 + 0.85 * env * osc);
};
