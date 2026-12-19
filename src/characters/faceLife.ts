/* ================================================================== */
/* FACE LIFE — wajah hidup untuk drawRetro (tampak depan/3-4).         */
/* Kedip alami, mood kontinu (alis/kelopak/mulut/gigi), lirikan,       */
/* goyang kepala idle, angguk/geleng berpegas. Semua deterministik     */
/* (seed + frame), tanpa state. Pakai: <RetroCard {...faceAt(f,opts)}> */
/* ================================================================== */
import type { RetroParams } from "./drawRetro";

export type Mood = "datar" | "sombong" | "nyengir" | "tertawa" | "kaget" | "curiga" | "marah" | "senang" | "bingung" | "bangga" | "lega" | "sedih" | "takut";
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
  // bingung: alis kiri turun-alis kanan naik tinggi, satu mata menyipit, mulut miring
  bingung: { expr: "datar", lid: [0.38, 0.05], brow: [[16, -0.25], [-6, 1]],   open: 0.05, smile: -0.15, smirk: -0.7, teeth: 0,  tilt: 7 },
  // bangga: dagu terangkat (miring), kelopak setengah, senyum tertutup lebar
  bangga:  { expr: "datar", lid: [0.5, 0.5],   brow: [[-2, 0.45], [-2, 0.45]], open: 0.04, smile: 0.75, smirk: 0.35, teeth: 0,  tilt: -6 },
  // lega: mata hampir terpejam, ujung dalam alis naik, senyum lembut
  lega:    { expr: "datar", lid: [0.82, 0.82], brow: [[-12, 0.2], [-12, 0.2]], open: 0.1,  smile: 0.5,  smirk: 0,    teeth: 0,   tilt: 3 },
  sedih:   { expr: "datar", lid: [0.42, 0.42], brow: [[-16, 0.1], [-16, 0.1]], open: 0,    smile: -0.7, smirk: 0,    teeth: 0,   tilt: -2 },
  takut:   { expr: "kaget", lid: [0, 0],       brow: [[-14, 0.9], [-14, 0.9]], open: 0.3,  smile: -0.5, smirk: 0,    teeth: 0.9, tilt: 0 },
};

/* Mode `ekspresif` (gaya "bebek"): satu emosi menggerakkan seluruh wajah serempak dan bertahap.
   wide = mata melotot 0..1, pupil = skala pupil (kecil saat takut), sweat = keringat 0..1. */
type Eks = { wide: number; pupil: number; sweat: number };
const EKS: Partial<Record<Mood, Partial<Eks>>> = {
  kaget: { wide: 1, pupil: 0.75 },
  takut: { wide: 1, pupil: 0.58, sweat: 1 },
  marah: { pupil: 0.8 },
  bingung: { sweat: 0.35 },
  curiga: { pupil: 0.85 },
};
const eks = (m: Mood): Eks => ({ wide: 0, pupil: 1, sweat: 0, ...EKS[m] });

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

export type Hit = [frame: number, kind: "nod" | "shake" | "tilt" | "sentak" | "gemetar", amp?: number];
/** Angguk/geleng/miring berpegas teredam, dipicu di frame tertentu (mis. kata yang ditekan).
 *  sentak = kepala tersentak ke belakang lalu memantul (kaget); gemetar = getar cepat ±1,2 dtk (takut). */
export const hits = (f: number, fps: number, list: Hit[]) => {
  let squash = 0, turn = 0, headTilt = 0;
  for (const [h, kind, amp = 1] of list) {
    const u = (f - h) / fps;
    if (u < 0 || u > 1.2) continue;
    if (kind === "nod") squash += 0.05 * amp * Math.exp(-5.5 * u) * Math.sin(2 * Math.PI * 2.4 * u);
    if (kind === "shake") turn += 0.55 * amp * Math.exp(-4.5 * u) * Math.sin(2 * Math.PI * 3.0 * u);
    if (kind === "tilt") headTilt += 8 * amp * Math.exp(-5 * u) * Math.sin(2 * Math.PI * 1.7 * u + 0.4);
    if (kind === "sentak") {
      const k = Math.exp(-6.5 * u) * Math.cos(2 * Math.PI * 1.9 * u);
      squash -= 0.07 * amp * k; headTilt -= 9 * amp * k; turn -= 0.12 * amp * k;
    }
    if (kind === "gemetar") {
      const env = Math.min(1, u / 0.08) * (1 - u / 1.2);
      headTilt += 2.4 * amp * env * Math.sin(2 * Math.PI * 11 * u);
      turn += 0.035 * amp * env * Math.sin(2 * Math.PI * 8.3 * u + 1);
    }
  }
  return { squash, turn, headTilt };
};

export type FaceOpts = {
  seed?: number;
  fps?: number;
  moods: [frame: number, mood: Mood][]; // urut naik; transisi halus ke mood berikutnya
  ease?: number; // lama transisi (frame); bawaan 0,14 dtk
  talk?: number; // 0..1 bukaan mulut dari lip-sync (talkAt)
  vis?: Viseme; // bentuk mulut per vokal (visemeAt); bila diisi, menggantikan `talk`
  hits?: Hit[];
  blink?: boolean; // bawaan true
  /* ---- mode ekspresif (opt-in; video lama tidak terpengaruh) ---- */
  ekspresif?: boolean; // mata melotot bertahap, pupil mengecil, keringat bertahap, transisi bawaan 0,3 dtk
  lirik?: [frame: number, x: number, y?: number][]; // lirikan terjadwal sesuai cerita (x,y -1..1); kepala menyusul ±0,2 dtk
  kedip?: number[]; // kedip terjadwal di frame tertentu (mis. sesudah kaget), ditambah kedip alami
};

/** Nilai terjadwal [frame, nilai] dengan transisi halus `dur` frame; sebelum entri pertama = `awal`. */
const jadwal = (f: number, list: [number, number][], dur: number, awal: number) => {
  let v = awal;
  for (const [h, x] of list) { if (f < h) break; v = lerp(v, x, smooth((f - h) / dur)); }
  return v;
};

/** Parameter wajah untuk frame `f` — sebarkan ke RetroCard/drawRetro. */
export const faceAt = (f: number, o: FaceOpts): Partial<RetroParams> => {
  const fps = o.fps ?? 60, ease = o.ease ?? Math.round((o.ekspresif ? 0.3 : 0.14) * fps);
  let ci = 0;
  for (let i = 0; i < o.moods.length; i++) if (f >= o.moods[i][0]) ci = i;
  const cur = MOODS[o.moods[ci][1]], prev = MOODS[o.moods[Math.max(0, ci - 1)][1]];
  const k = ci === 0 ? 1 : smooth((f - o.moods[ci][0]) / ease);
  const m = (a: number, b: number) => lerp(a, b, k);
  const br = (i: 0 | 1): Brow => [m(prev.brow[i][0], cur.brow[i][0]), m(prev.brow[i][1], cur.brow[i][1])];
  let bl = o.blink === false ? 0 : blinkAmt(f, fps, o.seed ?? 0);
  // ekspresif: orang kaget/takut melotot, kedip alami ditahan 0,8 dtk sesudah mood itu dimulai
  const moodNow = o.moods[ci][1];
  if (o.ekspresif && (moodNow === "kaget" || moodNow === "takut") && f - o.moods[ci][0] < 0.8 * fps) bl = 0;
  for (const h of o.kedip ?? []) {
    const u = (f - h) / fps; // tutup 0,05 dtk, tahan 0,03, buka 0,1
    if (u >= 0 && u <= 0.18) bl = Math.max(bl, u < 0.05 ? smooth(u / 0.05) : u < 0.08 ? 1 : 1 - smooth((u - 0.08) / 0.1));
  }
  const lidBase: [number, number] = [m(prev.lid[0], cur.lid[0]), m(prev.lid[1], cur.lid[1])];
  const id = idle(f, fps, o.seed ?? 0), ht = hits(f, fps, o.hits ?? []);
  const talk = o.talk ?? 0;
  const vis = o.vis;
  const teethBase = m(prev.teeth, cur.teeth);
  // tawa: badan & kepala berguncang cepat (±7 Hz) selama mood "tertawa"
  const tawa = (o.moods[ci][1] === "tertawa" ? k : 0) + (ci > 0 && o.moods[ci - 1][1] === "tertawa" ? 1 - k : 0);
  const gt = f / fps;
  // mode ekspresif: mata/pupil/keringat bertahap + lirikan terjadwal (mata dulu, kepala menyusul)
  let extra: Partial<RetroParams> = {};
  let look = id.look, lookY = id.lookY, turnLirik = 0;
  if (o.lirik?.length) {
    const sac = Math.max(2, Math.round(0.1 * fps)), lag = Math.round(0.2 * fps);
    const lx = o.lirik.map(([h, x]) => [h, x] as [number, number]), ly = o.lirik.map(([h, , y = 0]) => [h, y] as [number, number]);
    look = jadwal(f, lx, sac, id.look) + id.look * 0.12;
    lookY = jadwal(f, ly, sac, id.lookY) + id.lookY * 0.12;
    turnLirik = 0.22 * jadwal(f - lag, lx, Math.round(0.3 * fps), 0);
  }
  if (o.ekspresif) {
    const a = eks(o.moods[Math.max(0, ci - 1)][1]), b = eks(o.moods[ci][1]);
    extra = { wide: m(a.wide, b.wide), pupil: m(a.pupil, b.pupil), sweat: m(a.sweat, b.sweat) };
  }
  return {
    ...extra,
    expr: k > 0.5 ? cur.expr : prev.expr,
    lidL: lidBase[0] + (1 - lidBase[0]) * bl,
    lidR: lidBase[1] + (1 - lidBase[1]) * bl,
    browL: br(0), browR: br(1),
    mouth: vis
      ? {
          // viseme: bentuk mulut per vokal menimpa bukaan bicara; senyum mood tetap
          open: Math.min(1, m(prev.open, cur.open) * (1 - vis.open) + vis.open * 0.75),
          smile: m(prev.smile, cur.smile) * (vis.round > 0.3 ? 0.4 : 1),
          smirk: m(prev.smirk, cur.smirk),
          teeth: vis.open > 0.3 && vis.round < 0.3 ? Math.max(teethBase, 0.45) : teethBase,
          round: vis.round,
        }
      : {
          open: Math.min(1, m(prev.open, cur.open) + talk * 0.6),
          smile: m(prev.smile, cur.smile),
          smirk: m(prev.smirk, cur.smirk),
          teeth: talk > 0.35 ? Math.max(teethBase, 0.45) : teethBase,
        },
    look, lookY,
    headTilt: m(prev.tilt, cur.tilt) + id.headTilt + ht.headTilt + tawa * 2.5 * Math.sin(gt * 2 * Math.PI * 3.5),
    turn: id.turn + ht.turn + turnLirik,
    squash: ht.squash + tawa * 0.028 * Math.sin(gt * 2 * Math.PI * 7),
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

/* ------------------------------------------------------------------ */
/* VISEME — bentuk mulut per vokal + amplop kenyaringan suara nyata.     */
/*   a = terbuka lebar · e = setengah melebar · i = sempit melebar      */
/*   o = bulat sedang · u/w = bulat kecil monyong · m/b/p = tertutup     */
/* Amplop RMS dari `scripts/audio/amplop_rms.py` (JSON {fps, v[]}):      */
/* bukaan mengikuti kerasnya suara, bukan hanya jumlah huruf.            */
/* ------------------------------------------------------------------ */
export type Viseme = { open: number; round: number };
export type Amplop = { fps: number; v: number[] };

const VIS: Record<string, Viseme> = {
  a: { open: 1, round: 0 }, e: { open: 0.55, round: -0.45 }, i: { open: 0.3, round: -0.85 }, y: { open: 0.3, round: -0.75 },
  o: { open: 0.62, round: 0.65 }, u: { open: 0.3, round: 0.95 }, w: { open: 0.22, round: 0.85 },
  m: { open: 0, round: 0 }, b: { open: 0, round: 0 }, p: { open: 0, round: 0 },
  f: { open: 0.1, round: -0.25 }, v: { open: 0.1, round: -0.25 },
};
const VOKAL = "aeiou";
/** Viseme huruf ke-k dalam kata (konsonan biasa ikut vokal tetangga, bukaan kecil). */
const visHuruf = (h: string, k: number): Viseme => {
  if (VIS[h[k]]) return VIS[h[k]];
  let j = k + 1; while (j < h.length && !VOKAL.includes(h[j])) j++;
  const nb = VIS[h[j]] ?? VIS[h[k - 1]] ?? { open: 0.4, round: 0 };
  return { open: 0.22, round: nb.round * 0.5 };
};

/** Nilai amplop 0..1 pada detik `t` (0 bila tak ada amplop). */
export const amplopAt = (a: Amplop | undefined, t: number): number => {
  if (!a || !a.v.length) return -1;
  const x = t * a.fps, i = Math.floor(x), u = x - i;
  const g = (n: number) => a.v[Math.max(0, Math.min(a.v.length - 1, n))];
  return g(i) + (g(i + 1) - g(i)) * u;
};

/** Viseme di detik `t` dari timestamp kata (Whisper) + amplop RMS opsional.
 *  `t` = detik relatif awal klip kata (seperti lipSync); `tAmp` = detik di berkas amplop
 *  (voice.wav sejajar frame 0 video → `f / fps`). Bawaan `tAmp = t`. */
export const visemeAt = (t: number, words: Wd[], amp?: Amplop, tAmp = t): Viseme => {
  const w = words.find((x) => t >= x.s - 0.02 && t <= x.e + 0.03);
  if (!w) return { open: 0, round: 0 };
  const h = w.w.toLowerCase().replace(/ng/g, "n").replace(/ny/g, "y").replace(/[^a-z]/g, "") || "a";
  const u = Math.max(0, Math.min(0.999, (t - w.s) / Math.max(0.05, w.e - w.s)));
  const x = u * h.length, k = Math.floor(x), fr = x - k;
  const a = visHuruf(h, k), b = visHuruf(h, Math.min(h.length - 1, k + 1));
  const ko = smooth(fr) * 0.45; // koartikulasi: condong ke huruf berikutnya
  const env = Math.min(1, (t - w.s + 0.02) / 0.05, (w.e + 0.03 - t) / 0.06);
  let open = lerp(a.open, b.open, ko) * Math.max(0, env);
  const round = lerp(a.round, b.round, ko);
  const r = amplopAt(amp, tAmp);
  if (r >= 0) open *= Math.min(1.15, 0.2 + 0.95 * r);
  return { open: Math.max(0, Math.min(1, open)), round };
};
