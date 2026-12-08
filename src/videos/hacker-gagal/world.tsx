/* Timeline 60 fps "HACKER INI GAGAL 47 KALI".
   Inti: JADWAL PERCOBAAN (ATT) terikat ke timestamp kata narasi — password terketik per karakter di layar,
   Dimas mengetik pada jendela yang sama, ENTER → "memeriksa…" → ACCESS DENIED; HUD & stempel ikut jadwal ini. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { addSteadicamBreathing, addTremor } from "../../camera";
import type { Cam } from "../../camera";
import { talkAt, ToonRes } from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import type { Mood, Hit } from "../../characters/faceLife";
import type { Gesture } from "../../characters/bodyLife";
import { LatarHacker, SET_ORIGIN, SHOTS_HACKER, camAt } from "./latar";
import type { SetId } from "./latar";
import type { LayarState } from "./dekor";
import type { LoginInfo } from "./layar";
import timing from "./data/timing.json";

export const HG_FPS = timing.fps;
export const HG_FRAMES = timing.total;
export const HG_SCENES = timing.scenes as Record<string, SceneSpan>;
const SC = HG_SCENES;
export const LINES = timing.lines as TimingLine[];
export const L = (sc: string, i: number) => LINES.find((l) => l.scene === sc && l.idx === i)!;
const fr = (sc: string, i: number, k: number) => { const l = L(sc, i); return Math.round(l.from + (l.to - l.from) * k); };
/** frame awal kata ke-k pada baris (sc,i) */
const wf = (sc: string, i: number, k: number) => L(sc, i).words[Math.min(k, L(sc, i).words.length - 1)].from;
export const hgAt = (sc: string, k: number) => Math.round(SC[sc].from + (SC[sc].to - SC[sc].from) * k);
const S1 = "s01_hook", S2 = "s02_konflik", S3 = "s03_eskalasi", S4 = "s04_analogi", S5 = "s05_klimaks";

/* ------------------------------------------------------------------ jadwal percobaan */
type Att = { n: number; pw: string; keys: number[]; enter: number; den: number; kind?: "biasa" | "wa" | "a30" | "virtual" };
/** montase cepat: `cnt` percobaan berurutan di [a,b]; tiap percobaan: ketik 3-5 huruf → enter → ditolak */
const PWS = ["admin", "qwerty", "123123", "password", "wifibutini", "tini123", "rahasia", "111111", "ayam", "bismillah", "dimas123", "jenius"];
const flurry = (n0: number, cnt: number, a: number, b: number, off = 0): Att[] => {
  const len = (b - a) / cnt;
  return Array.from({ length: cnt }, (_, i) => {
    const s = a + i * len, pw = PWS[(i + off) % PWS.length], nk = Math.min(pw.length, 3 + ((i + off) % 3));
    return { n: n0 + i, pw: pw.slice(0, nk), keys: Array.from({ length: nk }, (_, j) => Math.round(s + (j * len * 0.34) / nk)), enter: Math.round(s + len * 0.46), den: Math.round(s + len * 0.58) };
  });
};
/** karakter password diucapkan satu per satu: "dua belas tiga empat lima enam tujuh delapan" → 1,2,3,4,5,6,7,8 */
const A1: Att = { n: 1, pw: "12345678", keys: [3, 4, 5, 6, 7, 8, 9, 10].map((k) => wf(S2, 2, k)), enter: wf(S2, 2, 10) + 36, den: wf(S2, 2, 11) };
const A20: Att = { n: 20, pw: "ayam123", kind: "wa", keys: Array.from({ length: 7 }, (_, j) => Math.round(wf(S3, 0, 6) + (j * (wf(S3, 0, 13) - wf(S3, 0, 6) - 10)) / 7)), enter: wf(S3, 0, 13), den: L(S3, 0).to + 4 };
const A30: Att = { n: 30, pw: "", kind: "a30", keys: [], enter: wf(S3, 1, 4), den: wf(S3, 1, 11) + 34 };
export const BLACKOUT_AT = wf(S3, 2, 10);
const A40: Att = { n: 40, pw: "", kind: "virtual", keys: [], enter: BLACKOUT_AT, den: BLACKOUT_AT + 8 };
const A47: Att = { n: 47, pw: "pasrah", keys: Array.from({ length: 6 }, (_, j) => wf(S5, 0, 3) + j * 6), enter: wf(S5, 0, 5) - 6, den: wf(S5, 0, 5) + 8 };
export const ATT: Att[] = [
  A1,
  ...flurry(2, 9, L(S2, 3).from + 6, L(S2, 3).to + 30, 0),
  ...flurry(11, 9, SC[S3].from + 14, wf(S3, 0, 5), 3),
  A20,
  ...flurry(21, 9, L(S3, 0).to + 14, wf(S3, 1, 3), 6),
  A30,
  ...flurry(31, 9, SC[S3].from + (L(S3, 2).from - SC[S3].from) + 4, wf(S3, 2, 3), 9),
  A40,
  ...flurry(41, 6, SC[S5].from + 4, wf(S5, 0, 3), 2),
  A47,
];
ATT.sort((a, b) => a.den - b.den);

export const UNDUH_FROM = wf(S3, 1, 4), LANGGANAN_FROM = wf(S3, 1, 8);
export const WA_FROM = wf(S3, 0, 13);
export const BANTING_AT = wf(S3, 1, 11);
export const JATUH_AT = wf(S5, 0, 6);
export const MENYERAH_AT = wf(S5, 0, 5);
export const BERHASIL_AT = fr(S5, 2, 0.6);
export const PAGAR_AT = fr(S4, 0, 0.58);

/** layar login pada frame f: percobaan terakhir yang sudah mulai mengetik */
const loginAt = (f: number): LoginInfo => {
  const wifi = f >= L(S2, 1).from && f < A1.keys[0] - 20;
  if (wifi) return { typed: "", phase: "wifi", n: 0 };
  let cur: Att | undefined;
  for (const a of ATT) if (a.kind === "virtual") continue; else if ((a.keys[0] ?? a.enter) - 3 <= f) cur = a;
  const n = nAt(f);
  if (!cur) return { typed: "", phase: "ketik", n, cur: Math.floor(f / 20) % 2 === 0 };
  if (cur.kind === "a30") {
    if (f >= cur.den) return { typed: "", phase: "denied", n: 30 };
    return f < LANGGANAN_FROM ? { typed: "", phase: "unduh", n, p: Math.min(1, (f - UNDUH_FROM) / Math.max(1, LANGGANAN_FROM - UNDUH_FROM - 6)) } : { typed: "", phase: "langganan", n };
  }
  const typed = cur.pw.slice(0, cur.keys.filter((k) => k <= f).length);
  if (f >= cur.den) return { typed: cur.pw, phase: "denied", n: cur.n };
  if (cur.kind === "wa" && f >= cur.enter) return { typed: cur.pw, phase: "wa", n };
  if (f >= cur.enter) return { typed: cur.pw, phase: "cek", n };
  return { typed, phase: "ketik", n, cur: Math.floor(f / 14) % 2 === 0 };
};

/** nomor percobaan: flash-forward 47 di hook, lalu hitung penolakan yang sudah terjadi */
export const nAt = (f: number): number => {
  if (f < SC[S2].from) return 47;
  let n = 0;
  for (const a of ATT) if (a.den <= f) n = a.n;
  return n;
};
export const DENIED: number[] = ATT.map((a) => a.den);
export const KEYS: number[] = ATT.flatMap((a) => a.keys);
export const ENTERS: number[] = ATT.filter((a) => a.kind !== "virtual").map((a) => a.enter);
export const FULL_BEATS = [1, 20, 30, 40, 47];
export const FULL_AT: number[] = ATT.filter((a) => FULL_BEATS.includes(a.n)).map((a) => a.den);
export const deniedSince = (f: number) => { let s = -1; for (const d of DENIED) if (f >= d) s = f - d; return s; };
export const TYPING: [number, number][] = ATT.filter((a) => a.keys.length).map((a) => [a.keys[0] - 3, a.keys[a.keys.length - 1] + 8]);

/* ------------------------------------------------------------------ timeline shot */
const K = { k1: 0, k2: 1, k3: 2, k4: 3, k5: 4, k6: 5, k7: 6, k8: 7, k9: 8, g1: 9, g2: 10, g3: 11, g4: 12, g5: 13, t1: 14, t2: 15, t3: 16, t4: 17, t5: 18, e1: 19, e2: 20, e3: 21, e4: 22, e5: 23, la: 24, lb: 25 };
type Seg = { a: number; b: number; shot: number };
const ANCHORS: [number, number][] = [
  [0, K.k1], [fr(S1, 0, 0.36), K.k4], [fr(S1, 0, 0.7), K.k7],
  [SC[S2].from, K.k2],                       // Namanya Dimas, hacker amatir…
  [L(S2, 1).from, K.la],                     // Targetnya wifi Bu Tini (daftar wifi di layar, Dimas menunjuk)
  [L(S2, 2).from, K.la],                     // percobaan #1 diketik angka demi angka
  [L(S2, 3).from, K.lb],                     // #2–#10 beruntun (tetap di satu ruang, terbaca)
  [SC[S3].from, K.la],                       // #11–#19 lalu #20 → grup WhatsApp
  [L(S3, 0).to + 8, K.lb],                   // #21–#29
  [wf(S3, 1, 3), K.la],                      // #30: unduh → langganan bulanan → banting meja
  [L(S3, 1).to + 40, K.lb],                  // #31–#39
  [wf(S3, 2, 3), K.g3], [wf(S3, 2, 8), K.g1], [BLACKOUT_AT, K.k3], // antena wajan → mati lampu
  [SC[S4].from, K.t1], [fr(S4, 0, 0.3), K.t2], [fr(S4, 0, 0.58), K.t3],
  [SC[S5].from, K.lb],                       // #41–#46
  [wf(S5, 0, 3), K.la],                      // #47 → menyerah → jatuh ke meja
  [L(S5, 1).from, K.t4], [fr(S5, 1, 0.6), K.t5],
  [L(S5, 2).from, K.e1], [fr(S5, 2, 0.3), K.e3], [fr(S5, 2, 0.55), K.e5], [fr(S5, 2, 0.8), K.e4],
];
export const SEGS: Seg[] = ANCHORS.map(([a, shot], i) => ({ a, b: i + 1 < ANCHORS.length ? ANCHORS[i + 1][0] : HG_FRAMES, shot })).filter((s) => s.b > s.a);
export const segAt = (f: number): Seg => { let r = SEGS[0]; for (const s of SEGS) if (f >= s.a) r = s; return r; };

const GESTS: Gesture[] = [[wf(S2, 1, 2), "tunjuk", 1], [BANTING_AT, "banting", 1], [MENYERAH_AT, "menyerah", 1], [JATUH_AT, "jatuh", 1.9]];
const add = (v: Vec3, o: Vec3): Vec3 => [v[0] + o[0], v[1] + o[1], v[2] + o[2]];

export const KompleksHacker: React.FC = () => {
  const f = useCurrentFrame();
  const seg = segAt(f), sh = SHOTS_HACKER[seg.shot], o = SET_ORIGIN[sh.set as SetId];
  const t = (f - seg.a) / Math.max(1, seg.b - seg.a);
  const { cam: c0, focus } = camAt(sh, t);
  let cam: Cam = addSteadicamBreathing(c0, f, 0.024, 0.018, 0.036, 0.05, 0.35);
  const ds = deniedSince(f);
  if (ds >= 0 && ds < 14 && sh.set === "kamar") cam = addTremor(cam, f, f - ds, f - ds + 14, { amp: FULL_AT.includes(f - ds) ? 0.07 : 0.03, freqX: 1.4, freqY: 1.8, lookFactor: 0.5 });
  if (f >= JATUH_AT + 6 && f < JATUH_AT + 22 && sh.set === "kamar") cam = addTremor(cam, f, JATUH_AT + 6, JATUH_AT + 22, { amp: 0.1, freqX: 1.2, freqY: 1.6, lookFactor: 0.5 });
  const camW: Cam = { ...cam, pos: add(cam.pos as Vec3, o), look: add(cam.look as Vec3, o) };
  const talk = talkAt(LINES, S5, 1, f);
  const lay: LayarState = f < SC[S2].from ? { mode: "denied", n: 47 } : { mode: "login", n: nAt(f), login: loginAt(f) };
  // aktor Dimas: jendela mengetik, reaksi tiap penolakan, gestur sesuai kata (frame lokal = f - seg.a + 40)
  const off = 40 - f + f; // placeholder agar eksplisit: lokal = global + off2
  const off2 = 40 - seg.a;
  const inSeg = (x: number) => x >= seg.a - 30 && x <= seg.b + 30;
  const typing = TYPING.filter(([a, b]) => inSeg(a) || inSeg(b)).map(([a, b]) => ({ from: a + off2, to: b + off2 }));
  const dens = ATT.filter((a) => a.kind !== "virtual" && inSeg(a.den)).map((a) => a.den);
  const moods: [number, Mood][] = [[0, "curiga"]];
  dens.forEach((d, i) => { moods.push([d + off2, "marah"]); if (!dens[i + 1] || dens[i + 1] - d > 60) moods.push([d + off2 + 45, "curiga"]); });
  if (inSeg(LANGGANAN_FROM)) moods.push([LANGGANAN_FROM + off2, "kaget"]);
  if (inSeg(MENYERAH_AT)) moods.push([MENYERAH_AT + off2, "datar"]);
  moods.sort((a, b) => a[0] - b[0]);
  const hits: Hit[] = dens.map((d) => [d + off2, "shake", 1] as Hit);
  const gest: Gesture[] = GESTS.filter((g) => inSeg(g[0])).map((g) => [g[0] + off2, g[1], g[2]] as Gesture);
  void off;
  return (
    <AbsoluteFill style={{ background: "#08060f" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.15, far: 800, position: camW.pos }}>
        <ToonRes />
        <LatarHacker set={sh.set as SetId} f={f} cam={camW} lightState={sh.state ?? 0} layar={lay} focusRange={sh.range} blur={sh.blur} focus={add(focus, o)} look={sh.look} fg={sh.fg ? sh.fg(c0) : undefined}>
          {typeof sh.node === "function" ? sh.node(f + off2, { talk, typing, moods, hits, gest }) : sh.node}
        </LatarHacker>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
