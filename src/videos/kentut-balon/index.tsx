/* ================================================================== */
/* "GIMANA KALO KENTUT DISIMPAN?" — komedi eskalasi (format A), 65 dtk. */
/* Satu halaman rumah kampung: kentut → simpan di balon (diikat tepat   */
/* di kata "Iket") → seminggu 100 → setahun 5.000+ → rumah meluap →     */
/* dijejerin di halaman → satu bocor, satu RT tahu → <1% yang bau →     */
/* H₂ & CH₄ mudah terbakar → Pak RT bawa APAR, disita → ilmuwan: gas    */
/* usus = laporan kesehatan → diborong lab → piagam donor kentut.       */
/* Suara: ElevenLabs (linimasa kata di data/timing.json).              */
/* Fakta & sumber: scripts/naskah/kentut_balon.json ("sumber").        */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { RetroCard, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, rnd, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { Halaman, Got } from "../biopori/dunia";
import type { Vec3 } from "../../engine/types";
import { RAKA, WARGA, PAKRT, ILMUWAN } from "./cast";
import AKSI from "./data/aksi.json";
import EVENTS from "./data/aksi_events.json";
import TIMING from "./data/timing.json";
import { Teras, LadangBalon, BalonDesak, Bau, PapanHidup, PitaSita, SLOTS, TERAS_Y } from "./dunia";
import { Pemandangan, tinggiTanah, MobilKenney, LatarJauh, Jemuran, MotorMatic, KursiPlastik, Galon, ACOutdoor, PotTanaman, Ember, Sandal, Pejalan, MotorLewat, AyamKeliling, TongSampah } from "../../kits/kampung-modern";
import { AYAM_JAGO, AYAM_BABON } from "../dimas-genteng/cast";

export const KB_FRAMES: number = TIMING.total;
const FPS = 30;
const KIT = "models/kit/";
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const ls = (i: number) => (TIMING.lineStarts as number[])[i];
const wf = (i: number, k: number) => {
  const a = ls(i), W = (TIMING.words as { from: number }[]).filter((w) => w.from >= a);
  return W[Math.min(k, W.length - 1)].from;
};
const ramp = (f: number, a: number, b: number) => smooth((f - a) / Math.max(1, b - a));
const IKET = (EVENTS as { frame: number; jenis: string }[]).filter((e) => e.jenis === "iket").map((e) => e.frame);

/** PCHIP per komponen (halus, tanpa overshoot) */
function spline(keys: number[][], f: number): number[] {
  const n = keys.length;
  if (f <= keys[0][0]) return keys[0].slice(1);
  if (f >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (keys[i + 1][0] < f) i++;
  const h = keys[i + 1][0] - keys[i][0], t = (f - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
  const slope = (j: number, a: number) => (keys[a + 1][j] - keys[a][j]) / Math.max(1, keys[a + 1][0] - keys[a][0]);
  return keys[i].slice(1).map((_, c) => {
    const j = c + 1;
    const knot = (a: number) => {
      if (a <= 0 || a >= n - 1) return a <= 0 ? slope(j, 0) : slope(j, n - 2);
      const s0 = slope(j, a - 1), s1 = slope(j, a);
      if (s0 * s1 <= 0) return 0;
      const h0 = keys[a][0] - keys[a - 1][0], h1 = keys[a + 1][0] - keys[a][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      return (w1 + w2) / (w1 / s0 + w2 / s1);
    };
    const p1 = keys[i][j], p2 = keys[i + 1][j], m1 = knot(i) * h, m2 = knot(i + 1) * h;
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
  });
}
const SUBS = buildSubs(TIMING as Timing, ["kentut", "bau", "tahan", "balon", "sepuluh", "iket", "seratus", "lima", "muat", "teras", "siapa", "bocor", "rt", "persen", "hidrogen", "metana", "kebakar", "pemadam", "disita", "ilmuwan", "laporan", "bakteri", "diborong", "lagi", "selamat", "donor", "simpen"]);
export const KB_AUDIO = "audio/kentut_balon_master.mp3";
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };

/* ---------------------------------------------------------------- tata letak */
const RAKA_TERAS: [number, number] = [0.0, -1.1];
/* rumah_dimas diukur (QA dbg): pintu bawah x −1,55 y 1,5 (1,0×2,1 m); jendela kamar x 1,18 y 2,0 (1,4×1,4); jendela atas x ±2,1 y 4,9; balkon x 0 y 4,6; muka dinding z ≈ −2,3 */
const JENDELA: Vec3 = [1.18, 2.0, -2.2];
const BOARD: Vec3 = [-1.95, 0, 5.25];
const CAR: Vec3 = [-4.6, 0, 7.4];
/** area tanpa rumput liar: halaman tanah, jalan, rumah-rumah (rules/dunia-rame-modern.md §6) */
const KOSONG: [number, number, number, number][] = [[-6.2, 6.2, -4, 6], [-32, 32, 6.4, 8.8], [-4, 4, -10, -2.2], [-14.5, -7.5, -8.5, 0.5], [7.5, 14.5, -7.5, 1.5], [-10.5, -1.5, 10.5, 17.5], [4.5, 12.5, 14.5, 21.5]];
const FIGURAN: RetroParams = { ...WARGA[1], shirt: "#3a7ab8", pants: "#2a3a5a", apron: undefined, hair: "bob" };
const POP_I = (() => { let b = 0, d = 1e9; SLOTS.forEach((s, i) => { const e = Math.hypot(s.p[0] - 1.8, s.p[2] - 3.98); if (e < d) { d = e; b = i; } }); return b; })();

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
const CAM: number[][] = [
  [0, -0.35, 1.5, 2.3, 0.45, 1.55, -1.6, 44, -6],
  [80, -0.15, 1.45, 2.0, 0.4, 1.5, -1.5, 44, -1],
  [ls(1), 0.15, 1.2, 1.45, 0.0, 0.95, -1.1, 42, 0],
  [ls(2) - 6, 0.05, 1.15, 1.3, 0.0, 0.95, -1.1, 42, 0],
  [ls(2), 0.75, 1.25, 1.35, 0.1, 1.05, -1.1, 42, 5],
  [ls(3) - 6, 0.6, 1.2, 1.2, 0.1, 1.05, -1.1, 42, 0],
  [ls(3), -0.35, 1.35, 2.25, -0.35, 1.1, -1.4, 44, -4],
  [ls(4) - 6, -0.35, 1.35, 2.1, -0.35, 1.1, -1.4, 44, 0],
  [ls(4), -0.2, 1.6, 2.9, -0.3, 1.0, -1.3, 44, 3],
  [ls(5) - 6, -0.25, 1.55, 2.75, -0.3, 1.0, -1.3, 44, 0],
  [ls(5), 2.6, 2.4, 3.9, 0, 0.9, -1.2, 44, -5],
  [ls(6) - 6, 2.4, 2.5, 4.2, 0, 0.9, -1.0, 44, 0],
  [ls(6), 0.6, 6.2, 13.5, 0, 3.2, -2.0, 46, 0],
  [ls(7) - 6, 0.2, 6.8, 14.5, 0, 3.8, -2.6, 46, 0],
  [ls(7), 0.3, 2.6, 6.8, 0, 2.7, -2.3, 50, 4],
  [ls(8) - 6, 0.1, 2.5, 6.4, 0, 2.7, -2.3, 50, 0],
  [ls(8), -2.3, 1.35, 7.6, -2.7, 1.05, 4.75, 42, -3],
  [ls(9) - 4, 1.4, 1.35, 7.6, 1.0, 1.05, 4.75, 42, 0],
  [ls(9), 1.2, 1.4, 10.4, 2.7, 1.1, 6.6, 44, 4],
  [ls(10) - 6, 1.4, 1.4, 10.2, 2.7, 1.1, 6.6, 44, 0],
  [ls(10), 2.5, 1.45, 5.4, 1.8, 1.25, 3.98, 40, 0],
  [ls(11) - 6, 2.35, 1.4, 5.15, 1.8, 1.25, 3.98, 40, 0],
  [ls(11), 3.4, 2.8, 10.0, 1.2, 1.0, 3.5, 46, -4],
  [ls(12) - 6, 3.1, 2.9, 10.4, 1.0, 1.0, 3.5, 46, 0],
  [ls(12), -0.85, 1.35, 9.4, -1.5, 1.15, 5.3, 42, 3],
  [ls(13) - 6, -0.95, 1.35, 9.1, -1.6, 1.15, 5.3, 42, 0],
  [ls(13), -1.2, 1.3, 8.25, -1.95, 1.15, 5.25, 42, 0],
  [ls(14) - 6, -1.25, 1.3, 8.05, -1.95, 1.15, 5.25, 42, 0],
  [ls(14), -1.3, 1.3, 7.95, -1.95, 1.15, 5.25, 42, -4],
  [ls(15) - 6, -1.3, 1.3, 7.85, -1.95, 1.15, 5.25, 42, 0],
  [ls(15), 0.4, 1.35, 10.6, 2.8, 1.05, 6.9, 44, 4],
  [ls(16) - 6, 0.7, 1.35, 10.3, 2.4, 1.05, 6.9, 44, 0],
  [ls(16), 3.9, 1.7, 9.8, 0.8, 1.0, 4.4, 46, -4],
  [ls(17) - 6, 3.6, 1.7, 9.6, 0.6, 1.0, 4.4, 46, 0],
  [ls(17), -5.5, 1.4, 10.0, -5.6, 1.1, 6.9, 44, -4],
  [ls(18) - 6, -1.0, 1.4, 10.0, -1.3, 1.1, 6.9, 44, 0],
  [ls(18), -0.75, 1.35, 9.4, -1.45, 1.15, 5.3, 42, 3],
  [ls(19) - 6, -0.85, 1.35, 9.2, -1.55, 1.15, 5.3, 42, 0],
  [ls(19), -1.2, 1.3, 8.25, -1.95, 1.15, 5.25, 42, 0],
  [ls(20) - 6, -1.25, 1.3, 8.05, -1.95, 1.15, 5.25, 42, 0],
  [ls(20), 0.6, 4.4, 2.6, -3.4, 0.9, 7.6, 48, -4],
  [ls(21) - 6, 0.3, 4.6, 2.3, -3.6, 0.9, 7.8, 48, 0],
  [ls(21), 0.6, 1.35, 9.8, 0.5, 1.0, 6.45, 42, 3],
  [ls(22) - 6, 0.55, 1.35, 9.6, 0.5, 1.0, 6.45, 42, 0],
  [ls(22), 0.2, 1.45, 10.3, 0.2, 1.25, 5.9, 44, 0],
  [ls(23) - 6, 0.2, 1.4, 10.0, 0.2, 1.2, 6.0, 44, 0],
  [ls(23), 0.3, 1.25, 9.2, 0.2, 1.1, 6.45, 40, 0],
  [KB_FRAMES, 0.25, 1.25, 8.95, 0.2, 1.1, 6.45, 40, 0],
];
/** Raka berjalan membawa balon (baris 8) & ilmuwan datang (baris 17): kamera mengikuti tokoh */
const rakaWalkX = (f: number) => lerp(-2.7, 1.0, ramp(f, wf(8, 3) - 4, ls(9) + 8));
const ilIn = (f: number) => ramp(f, ls(17) + 6, wf(17, 5) + 8);
const ilWalkX = (f: number) => lerp(-6.6, -1.3, ilIn(f));
const camAt = (f: number): Cam => {
  let [px, py, pz, lx, ly, lz, fov, roll] = spline(CAM, f);
  const track = (x: number, z: number, d: number, w: number) => { px = lerp(px, x + 0.35, w); lx = lerp(lx, x, w); pz = lerp(pz, z + d, w); lz = lerp(lz, z, w); py = lerp(py, 1.35, w); ly = lerp(ly, 1.05, w); };
  if (f >= ls(8) && f < ls(9) + 10) track(rakaWalkX(f), 4.75, 2.85, ramp(f, ls(8), ls(8) + 8) * (1 - ramp(f, ls(9) - 2, ls(9) + 8)));
  if (f >= ls(17) && f < ls(18) + 10) track(ilWalkX(f), 6.9, 3.1, ramp(f, ls(17), ls(17) + 8) * (1 - ramp(f, ls(18) - 2, ls(18) + 8)));
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/* ---------------------------------------------------------------- jumlah balon & papan */
const ID = (n: number) => Math.round(n).toLocaleString("id-ID");
const iketCount = (f: number) => IKET.filter((t) => t <= f).length;
/** balon di ladang: tiap "iket" +1, seminggu → 105, setahun → semua slot */
const fieldN = (f: number) => {
  const a = iketCount(f);
  if (f < ls(5)) return a;
  if (f < ls(6)) return Math.round(lerp(a, 105, ramp(f, ls(5), wf(5, 1) + 8)));
  return Math.round(lerp(105, SLOTS.length, ramp(f, ls(6), ls(7) - 6)));
};
const counter = (f: number): { label: string; n: string; sub: string } => {
  if (f < ls(4)) return { label: "KENTUT HARI INI", n: ID(f < ls(3) ? 1 : 1 + 14 * ramp(f, wf(3, 2), wf(3, 8))), sub: "normal: 10–20" };
  if (f < ls(5)) return { label: "BALON", n: ID(iketCount(f)), sub: "HARI 1" };
  if (f < ls(6)) return { label: "BALON", n: ID(lerp(iketCount(f), 105, ramp(f, ls(5), wf(5, 1) + 8))), sub: "MINGGU 1" };
  return { label: "BALON", n: ID(lerp(105, 5475, ramp(f, ls(6), wf(6, 3) + 6))), sub: "TAHUN 1" };
};
const F = "PoppinsXB, Arial Black, sans-serif";
const drawCounter = (f: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  const k = counter(f);
  c.fillStyle = "#1c1b22"; c.fillRect(0, 0, W, H); c.strokeStyle = "#f2c230"; c.lineWidth = 18; c.strokeRect(9, 9, W - 18, H - 18);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f2c230"; c.font = `800 92px ${F}`; c.fillText(k.label, W / 2, H * 0.17);
  c.fillStyle = "#ffffff"; c.font = `800 300px ${F}`; c.fillText(k.n, W / 2, H * 0.53, W - 60);
  c.fillStyle = "#9ccf3a"; c.font = `800 80px ${F}`; c.fillText(k.sub, W / 2, H * 0.86);
};
const GAS: [string, string, string, number][] = [["H₂", "hidrogen", "#5ab0ff", 0.36], ["CO₂", "karbon dioksida", "#9aa3ae", 0.14], ["N₂", "nitrogen", "#c58aff", 0.3], ["CH₄", "metana", "#ff9a4a", 0.19]];
const drawKomposisi = (f: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fdf6e0"; c.fillRect(0, 0, W, H); c.strokeStyle = "#2f6a4a"; c.lineWidth = 18; c.strokeRect(9, 9, W - 18, H - 18);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#1c1b22"; c.font = `800 92px ${F}`; c.fillText("ISI 1 BALON", W / 2, 100); c.fillText("KENTUT", W / 2, 200);
  // batang: bau <1% (tipis) vs sisanya
  const y0 = 280, bh = 110, x0 = 50, bw = W - 100;
  c.fillStyle = "#e8e2d0"; c.fillRect(x0, y0, bw, bh);
  const gasK = f >= ls(13) ? ramp(f, ls(13), ls(13) + 20) : 0;
  let x = x0;
  c.textAlign = "left";
  GAS.forEach(([s, , col, w], i) => { const on = clamp01(gasK * 4 - i); c.fillStyle = col; c.globalAlpha = 0.25 + 0.75 * on; c.fillRect(x, y0, bw * 0.99 * w, bh); c.globalAlpha = 1; c.fillStyle = "#1c1b22"; c.font = `800 52px ${F}`; if (w > 0.12) c.fillText(s, x + 12, y0 + bh / 2); x += bw * 0.99 * w; });
  c.fillStyle = "#7ea81a"; c.fillRect(x0 + bw * 0.988, y0, bw * 0.014, bh);
  c.lineWidth = 7; c.strokeStyle = "#1c1b22"; c.strokeRect(x0, y0, bw, bh);
  const pa = ramp(f, wf(12, 5) - 6, wf(12, 8));
  if (pa > 0.01) {
    c.globalAlpha = pa; c.fillStyle = "#c0392b"; c.font = `800 84px ${F}`; c.textAlign = "right"; c.fillText("BAU < 1%", W - 50, y0 + bh + 90);
    c.strokeStyle = "#c0392b"; c.lineWidth = 10; c.beginPath(); c.moveTo(W - 62, y0 + bh + 40); c.lineTo(W - 56, y0 + bh + 8); c.stroke(); c.globalAlpha = 1;
  }
  // daftar gas: muncul tepat saat diucapkan; H₂ & CH₄ menyala merah saat "gampang kebakar"
  const fire = f >= ls(14) ? ramp(f, wf(14, 5) - 4, wf(14, 6) + 4) : 0;
  GAS.forEach(([s, name, col], i) => {
    const t = [wf(13, 1), wf(13, 2), wf(13, 4), wf(13, 6)][i], on = f >= ls(13) ? ramp(f, t - 4, t + 6) : 0;
    if (on < 0.01) return;
    const yy = 620 + i * 150, hot = (i === 0 || i === 3) ? fire : 0;
    c.globalAlpha = on; c.fillStyle = hot > 0.5 ? "#c0392b" : col; c.beginPath(); c.roundRect(50, yy - 50, 190, 100, 22); c.fill();
    c.fillStyle = "#ffffff"; c.font = `800 62px ${F}`; c.textAlign = "center"; c.fillText(s, 145, yy + 2);
    c.fillStyle = hot > 0.5 ? "#c0392b" : "#1c1b22"; c.textAlign = "left"; c.font = `800 ${name.length > 10 ? 54 : 66}px ${F}`; c.fillText(name, 270, yy + 2, W - 330);
    c.globalAlpha = 1;
  });
  if (fire > 0.01) { c.globalAlpha = fire; c.fillStyle = "#c0392b"; c.beginPath(); c.roundRect(50, H - 160, W - 100, 120, 24); c.fill(); c.fillStyle = "#ffffff"; c.font = `800 76px ${F}`; c.textAlign = "center"; c.fillText("MUDAH TERBAKAR!", W / 2, H - 98); c.globalAlpha = 1; }
};
const drawLaporan = (f: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f4f8ff"; c.fillRect(0, 0, W, H); c.fillStyle = "#2f6db5"; c.fillRect(0, 0, W, 290);
  c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `800 96px ${F}`; c.fillText("LAPORAN", W / 2, 90); c.font = `800 72px ${F}`; c.fillText("KESEHATAN USUS", W / 2, 200);
  const rows = [["Hidrogen", "normal"], ["Karbon dioksida", "normal"], ["Metana", "ada"], ["Bau", "< 1%"]];
  rows.forEach(([a, b], i) => {
    const on = ramp(f, ls(18) + 10 + i * 14, ls(18) + 24 + i * 14); if (on < 0.01) return;
    const y = 400 + i * 170; c.globalAlpha = on; c.textAlign = "left"; c.fillStyle = "#1c1b22"; c.font = `800 64px ${F}`; c.fillText(a, 60, y, W - 120);
    c.textAlign = "right"; c.fillStyle = "#2f8a4a"; c.font = `800 60px ${F}`; c.fillText(`${b} ✓`, W - 60, y + 72); c.globalAlpha = 1;
    c.strokeStyle = "#c8d4e8"; c.lineWidth = 4; c.beginPath(); c.moveTo(60, y + 120); c.lineTo(W - 60, y + 120); c.stroke();
  });
};
/** usus besar + bakteri yang mengeluarkan gelembung gas (animasi) */
const drawUsus = (f: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fff4ec"; c.fillRect(0, 0, W, H); c.strokeStyle = "#8a3a2a"; c.lineWidth = 16; c.strokeRect(8, 8, W - 16, H - 16);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#8a3a2a"; c.font = `800 92px ${F}`; c.fillText("USUS BESAR", W / 2, 100);
  // tabung usus berbentuk "∩" (kolon)
  const top = 330, bot = H - 230;
  const path = () => { c.beginPath(); c.moveTo(190, bot); c.lineTo(190, top + 80); c.quadraticCurveTo(190, top, 270, top); c.lineTo(W - 270, top); c.quadraticCurveTo(W - 190, top, W - 190, top + 80); c.lineTo(W - 190, bot); };
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#c8645a"; c.lineWidth = 200; path(); c.stroke(); c.strokeStyle = "#f2a89a"; c.lineWidth = 160; path(); c.stroke();
  // bakteri (kapsul dengan mata) + gelembung gas naik berlabel
  const pts: [number, number][] = [[190, 900], [190, 640], [360, top], [W / 2, top], [W - 360, top], [W - 190, 640], [W - 190, 900]];
  pts.forEach(([x, y], i) => {
    const wob = Math.sin(f * 0.2 + i) * 8;
    c.save(); c.translate(x + wob, y); c.rotate(i * 0.7 + Math.sin(f * 0.1 + i) * 0.2);
    c.fillStyle = i % 2 ? "#7ed87a" : "#4ad8c8"; c.strokeStyle = "#1c1b22"; c.lineWidth = 6; c.beginPath(); c.roundRect(-46, -24, 92, 48, 24); c.fill(); c.stroke();
    c.fillStyle = "#1c1b22"; c.beginPath(); c.arc(-12, -4, 6, 0, 7); c.arc(14, -4, 6, 0, 7); c.fill(); c.restore();
    const t = ((f * 0.025 + i * 0.37) % 1), lab = ["H₂", "CO₂", "CH₄"][i % 3];
    c.globalAlpha = 1 - t; c.fillStyle = "#ffffff"; c.strokeStyle = "#5ab0ff"; c.lineWidth = 5; c.beginPath(); c.arc(x + 40, y - 40 - t * 110, 36, 0, 7); c.fill(); c.stroke();
    c.fillStyle = "#2f6db5"; c.font = `800 30px ${F}`; c.fillText(lab, x + 40, y - 40 - t * 110); c.globalAlpha = 1;
  });
  c.fillStyle = "#1c1b22"; c.font = `800 76px ${F}`; c.fillText("bakteri → gas", W / 2, H - 100);
};
const drawPiagam = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fbf3d6"; c.fillRect(0, 0, W, H); c.strokeStyle = "#c9a227"; c.lineWidth = 22; c.strokeRect(14, 14, W - 28, H - 28); c.lineWidth = 5; c.strokeRect(44, 44, W - 88, H - 88);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#8a6a1a"; c.font = `800 84px ${F}`; c.fillText("PIAGAM", W / 2, 130);
  c.fillStyle = "#1c1b22"; c.font = `800 70px ${F}`; c.fillText("DONOR KENTUT", W / 2, 245); c.fillText("PERTAMA", W / 2, 330);
  c.fillStyle = "#5a5a5a"; c.font = `700 46px ${F}`; c.fillText("Kampung · RT 05", W / 2, 420);
  c.fillStyle = "#c0392b"; c.beginPath(); c.arc(W - 170, H - 150, 70, 0, 7); c.fill(); c.fillStyle = "#ffffff"; c.font = `800 40px ${F}`; c.fillText("RT", W - 170, H - 150);
  c.fillStyle = "#8a8a8a"; c.font = `700 30px ${F}`; c.textAlign = "left"; c.fillText("cerita rekaan", 70, H - 70);
};
const drawJangan = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.strokeStyle = "#c0392b"; c.lineWidth = 24; c.strokeRect(12, 12, W - 24, H - 24);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#c0392b"; c.font = `800 120px ${F}`; c.fillText("JANGAN", W / 2, H * 0.36); c.fillText("DIPECAHIN!", W / 2, H * 0.68, W - 60);
};

/* ---------------------------------------------------------------- konfeti */
const Konfeti: React.FC<{ f: number; t0: number; at: Vec3 }> = ({ f, t0, at }) => {
  const t = (f - t0) / 30;
  if (t < 0 || t > 3.2) return null;
  return (
    <group position={at}>
      {Array.from({ length: 60 }, (_, i) => {
        const vx = (rnd(i) - 0.5) * 2.6, vz = (rnd(i + 5) - 0.5) * 1.2, vy = 3 + rnd(i + 9) * 2;
        const y = Math.max(0.02, vy * Math.min(t, 0.5) - 4.9 * Math.min(t, 0.5) ** 2 + 1.2 - Math.max(0, t - 0.5) * 0.55);
        return <mesh key={i} position={[vx * Math.min(t, 1.3), y, vz * Math.min(t, 1.3)]} rotation={[t * 6 + i, t * 4, i]}><planeGeometry args={[0.05, 0.03]} /><meshBasicMaterial color={["#ff6b8a", "#5ab0ff", "#ffd24a", "#7ed87a", "#c58aff"][i % 5]} side={THREE.DoubleSide} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- adegan 3D */
type G = [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number];
const Adegan: React.FC<{ f: number; uji?: string }> = ({ f, uji = "" }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  // kabut hijau "satu RT tau jawabannya"
  const green = f >= ls(10) ? ramp(f, wf(10, 3), wf(10, 3) + 30) * (1 - ramp(f, ls(12) - 10, ls(12) + 6)) : 0;
  const fogCol = new THREE.Color("#f0c999").lerp(new THREE.Color("#a8c860"), green * 0.85);

  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, hits: [number, "nod" | "shake" | "tilt", number][] = [], gestures: G[] = [], extra: Partial<RetroParams> = {}) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, tokoh: string) => { const a = aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS); return { p: a.p, props: a.props }; };

  /* ---- Raka per babak ---- */
  const raka = ((): { p: [number, number]; y?: number; st: Stance; md: [number, Mood][]; g: G[]; extra?: Partial<RetroParams> } => {
    if (f < ls(1)) return { p: RAKA_TERAS, y: TERAS_Y, st: "santai", md: [[0, "nyengir"]], g: [[wf(0, 6), "shrug", 1]] };
    if (f < ls(2)) return { p: RAKA_TERAS, y: TERAS_Y, st: "tegang", md: [[0, "kaget"]], g: [], extra: { belly: 0.15 + 0.55 * ramp(f, wf(1, 2), wf(1, 6) + 10), sweat: true } };
    if (f < ls(6)) return { p: RAKA_TERAS, y: TERAS_Y, st: "santai", md: [[0, "nyengir"], [ls(4), "senang"]], g: [] };
    if (f < ls(8)) return { p: RAKA_TERAS, y: TERAS_Y, st: "tegang", md: [[0, "kaget"], [ls(7) + 20, "curiga"]], g: [], extra: { sweat: f > ls(7) } };
    if (f < ls(9) + 10) return { p: [rakaWalkX(f), 4.75], st: "santai", md: [[0, "senang"]], g: [] };
    if (f < ls(12)) return { p: [1.0, 4.75], st: "tegang", md: [[0, "nyengir"], [ls(10) + 30, "kaget"]], g: [], extra: { sweat: f > ls(11) } };
    if (f < ls(15)) return { p: [-0.95, 5.55], st: "senang", md: [[0, "senang"], [ls(14), "kaget"]], g: [[wf(12, 8) - 4, "tunjuk", 1], [wf(13, 1), "tunjuk", 1]], extra: { sweat: f > ls(14) + 10 } };
    if (f < ls(17)) return { p: [1.2, 6.55], st: "tegang", md: [[0, "kaget"]], g: [[wf(16, 3), "pegang", 1]], extra: { sweat: true } };
    if (f < ls(21)) return { p: [0.75, 6.55], st: "santai", md: [[0, "curiga"], [ls(18) + 20, "senang"], [ls(20), "tertawa"]], g: [[wf(20, 5), "cheer", 1]] };
    if (f < ls(22)) return { p: [0.2, 6.45], st: "senang", md: [[0, "nyengir"]], g: [] };
    return { p: [0.2, 6.45], st: "sombong", md: [[0, "senang"], [ls(23), "nyengir"]], g: [[wf(23, 2), "tunjuk", 1]] };
  })();
  const rakaP = kerja(stand(RAKA, raka.st, raka.md, 3, [], raka.g, raka.extra ?? {}), "raka");

  /* ---- Pak RT & ilmuwan ---- */
  const rtIn = ramp(f, ls(15) - 4, wf(15, 3) + 6);
  const rtPos: [number, number] | null = f < ls(15) - 4 ? null : f < ls(21) - 10 ? [lerp(6.4, 2.3, rtIn), 6.9] : [0.85, 6.5];
  const ilPos: [number, number] | null = f < ls(17) ? null : f < ls(18) ? [ilWalkX(f), 6.9] : f < ls(20) ? [-0.95, 5.6] : f < ls(22) ? [-1.75, 6.2] : [-0.6, 6.5];

  /* ---- balon ---- */
  const n = fieldN(f);
  const growAt = (i: number): number => {
    if (f < ls(5)) { const t = IKET[i]; return t === undefined ? 0 : ramp(f, t - 2, t + 6); }
    if (f < ls(6)) return i < n ? 1 : 0;
    const t0 = ls(6) + (i / SLOTS.length) * (ls(7) - ls(6) - 12);
    return i < 105 ? 1 : ramp(f, t0, t0 + 8);
  };
  const awayAt = f >= wf(20, 5) - 10 ? (i: number) => {
    const t0 = wf(20, 5) - 6 + (i % 90) * 0.55 + Math.floor(i / 90) * 4;
    return { k: clamp01((f - t0) / 32), to: [CAR[0] + 0.4, 1.4, CAR[2]] as Vec3 };
  } : undefined;
  const desak = ramp(f, ls(6) + 6, ls(7) + 10) * (1 - ramp(f, ls(8) + 20, ls(8) + 40));
  const popT = wf(10, 3);
  const tapeK = f >= ls(16) && f < wf(20, 5) ? ramp(f, wf(16, 3) - 6, wf(16, 3) + 24) : 0;

  /* ---- tetangga (baris 9–11) ---- */
  const tetangga = f >= ls(9) - 10 && f < ls(12) + 10;

  const grade = green > 0.3 ? { shadows: "#2c3a20", highlights: "#e8f0a0", amount: 0.35 } : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };

  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.012 + green * 0.05]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.95]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={4.0} color="#ffc98c"
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12}
        shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={4}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1} />
      </group>
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={0} f={f} />

      <Halaman wet={0} rumput={false} />
      {!uji.includes("noalam") && <Pemandangan f={f} datar={30} kosong={KOSONG} uji={uji}
        pohon={[{ jenis: "kelapa", at: [13.5, 0, 6.5], rotY: 2.4 }, { jenis: "kelapa", at: [-13, 0, 8.5], rotY: 0.6 }, { jenis: "pisang", at: [-7.6, 0, -2.2] }, { jenis: "pisang", at: [7.4, 0, -2.6] }, { jenis: "pisang", at: [-11.5, 0, 9.8] },
          { jenis: "stylized", at: [-17, 0, -11] }, { jenis: "stylized", at: [18, 0, -10] }, { jenis: "tropis", at: [15, 0, 12.5] }, { jenis: "palem", at: [-16, 0, 2] }]} />}
      <Teras />
      <Glb path={KIT + "kampung/rumah_dimas.glb"} position={[0, 0, -6.5]} />
      <Glb path={KIT + "kampung/rumah_a.glb"} position={[-11, 0, -4]} rotation={[0, Math.PI / 2, 0]} />
      <Glb path={KIT + "kampung/rumah_b.glb"} position={[11, 0, -3]} rotation={[0, -Math.PI / 2, 0]} />
      <Glb path={KIT + "kampung/rumah_c.glb"} position={[-6, 0, 14]} rotation={[0, Math.PI, 0]} />
      <Glb path={KIT + "kampung/rumah_rt.glb"} position={[8.5, 0, 18]} rotation={[0, Math.PI, 0]} />
      <Glb path={KIT + "kampung/tiang_listrik.glb"} position={[-4.6, 0, 8.6]} />
      {[[-5.4, -1.5, "PalmTree_1.glb"], [5.6, -2.2, "CommonTree_2.gltf"], [-6.5, 3.5, "Bush_Large.glb"], [6.2, 3.6, "Bamboo_Crop.glb"], [-9, 9.5, "CommonTree_3.gltf"], [10, 10, "PalmTree_2.glb"]].map(([x, z, nm], i) => (
        <Glb key={i} path={KIT + `nature/${nm}`} position={[x as number, 0, z as number]} rotation={[0, rnd(i) * 6, 0]} />
      ))}
      <Got level={0.15} f={f} />

      {/* balon */}
      <LadangBalon f={f} n={n} grow={growAt} away={awayAt} pop={{ i: POP_I, t: popT }} />
      <BalonDesak at={JENDELA} w={1.3} h={1.3} k={desak} f={f} seed={3} />
      <BalonDesak at={[-1.55, 1.5, -2.2]} w={0.9} h={2.0} k={desak} f={f} seed={17} />
      <BalonDesak at={[-2.1, 4.9, -2.2]} w={0.9} h={0.9} k={desak} f={f} seed={31} />
      <BalonDesak at={[2.0, 4.9, -2.2]} w={0.9} h={0.9} k={desak} f={f} seed={41} />
      <BalonDesak at={[0, 4.75, -2.0]} w={1.8} h={1.0} k={desak} f={f} seed={53} />
      {/* awan bau: kamar (hook), balon bocor, satu RT */}
      <Bau f={f} t0={-30} at={JENDELA} size={1.1} life={110} dir={[-0.6, 0.2, 0.9]} />
      <Bau f={f} t0={wf(0, 5) - 6} at={[0.9, 1.9, -2.0]} size={0.9} life={80} dir={[-0.5, 0.2, 0.8]} />
      <Bau f={f} t0={popT} at={SLOTS[POP_I].p} size={0.75} life={50} dir={[-0.3, 0.6, 0.1]} />
      {f >= popT + 20 && [[0, 2.6, 1.6], [1, -2, 2.0], [2, -2.6, 5.6], [3, 0.4, 3.0], [4, -0.8, 0.6]].map(([k, x, z]) => <Bau key={k} f={f} t0={popT + 22 + k * 6} at={[x, 1.2, z]} size={1.7} life={100} dir={[0.2, 0.3, 0.1]} />)}

      {/* papan */}
      <PapanHidup position={[-0.72, TERAS_Y, -1.75]} rotY={0.1} w={0.8} h={0.62} legs={0.95} draw={drawCounter(f)} show={f >= ls(3) - 10 && f < ls(8) ? ramp(f, ls(3) - 10, ls(3) + 4) : 0} />
      <PapanHidup position={[-1.6, 0, 4.3]} rotY={0} w={0.7} h={0.45} legs={0.55} draw={drawJangan} show={f >= ls(8) && f < ls(12) ? 1 : 0} />
      <PapanHidup position={BOARD} rotY={0.25} w={1.0} h={1.36} legs={0.75} draw={f < ls(17) ? drawKomposisi(f) : f < ls(19) ? drawLaporan(f) : drawUsus(f)}
        show={(f >= ls(12) - 8 && f < ls(15)) ? ramp(f, ls(12) - 8, ls(12) + 6) : f >= ls(18) && f < ls(20) ? ramp(f, ls(18), ls(18) + 10) : 0} />
      <PapanHidup position={[0.2, 0, 5.05]} w={1.3} h={0.95} legs={0.9} draw={drawPiagam} show={f >= ls(22) - 6 ? ramp(f, ls(22) - 6, wf(22, 0) + 6) : 0} />
      <PitaSita pts={[[-3.55, 0, -0.35], [-3.55, 0, 4.4], [0, 0, 4.45], [3.55, 0, 4.4], [3.55, 0, -0.35]]} k={tapeK} f={f} />
      {f >= ls(20) - 10 && <MobilKenney jenis="van" position={CAR} rotY={-Math.PI / 2} scale={1.4} stiker={{ teks: "LAB USUS", sub: "riset gas pencernaan" }} />}

      {/* ===== kit kampung modern (rules/dunia-rame-modern.md): 3 lapis + latar hidup ===== */}
      <LatarJauh z={-21} tanah={(x, z) => tinggiTanah(x, z, [0, 0], 30)} />
      <LatarJauh z={30} hadap={Math.PI} seed={7} tanah={(x, z) => tinggiTanah(x, z, [0, 0], 30)} />
      <ACOutdoor position={[2.95, 2.5, -2.28]} f={f} scale={0.85} />
      <Jemuran f={f} position={[-6.3, 0, 0.6]} rotY={0.35} />
      <MotorMatic position={[4.7, 0, 0.9]} rotY={-0.5} warna="#1c1b22" />
      <KursiPlastik position={[2.95, TERAS_Y, -1.85]} rotY={-0.2} warna="#2f8a6a" tumpuk={3} />
      <Galon position={[-2.95, TERAS_Y, -1.9]} />
      <Galon position={[1.25, TERAS_Y, -2.0]} isi={0.4} />
      <PotTanaman position={[0.62, TERAS_Y, -2.0]} jenis="bunga" pot="#e8e4dc" />
      <Sandal position={[-1.6, TERAS_Y, -0.75]} />
      <PotTanaman position={[-3.3, TERAS_Y, -0.6]} jenis="lidah" />
      <PotTanaman position={[3.3, TERAS_Y, -0.6]} jenis="bunga" pot="#2a2e36" />
      <Ember position={[4.0, 0, -1.4]} warna="#2f8ad8" />
      <TongSampah position={[-7.6, 0, 6.2]} warna="#3aa860" />
      <AyamKeliling f={f} h={AYAM_JAGO} pusat={[5.6, 0, 3.4]} />
      <AyamKeliling f={f} h={AYAM_BABON} pusat={[-5.2, 0, 4.4]} seed={4} r={0.5} />
      <Pejalan f={f} j={{ who: FIGURAN, dari: [5.6, 0, -0.6], ke: [10.5, 0, -0.6], mulai: 0, durasi: 210, seed: 61 }} />
      <Pejalan f={f} j={{ who: WARGA[2], dari: [-8.2, 0, -1.5], ke: [-8.2, 0, 6.5], mulai: 0, durasi: 260, seed: 71 }} />
      <MotorLewat f={f} z={10.9} x0={-16} x1={16} mulai={20} durasi={110} jeda={170} pengendara={WARGA[0]} sisi={-1} />
      <Konfeti f={f} t0={wf(22, 0)} at={[0.2, 0, 6.0]} />

      {/* tokoh */}
      <RetroCard {...rakaP} position={[raka.p[0], 0.05 + (raka.y ?? 0), raka.p[1]]} height={1.74} card={CARD_PBR} />
      {tetangga && [[WARGA[1], "warga1", [2.35, 7.0], 22, 1.55], [WARGA[0], "warga0", [3.15, 7.25], 21, 1.6]].map(([who, tk, P, seed, h], i) => {
        const md: [number, Mood][] = [[0, "curiga"], [wf(9, 6), "nyengir"], [wf(10, 3) + 6, "kaget"]];
        const g: G[] = i === 0 ? [[wf(9, 2), "tunjuk", 1]] : [[wf(9, 6), "shrug", 1]];
        return <RetroCard key={i} {...kerja(stand(who as RetroParams, "tegak", md, seed as number, [[wf(9, 6), "tilt", 1]], g), tk as string)} position={[(P as number[])[0], 0.05, (P as number[])[1]]} height={h as number} card={CARD_PBR} />;
      })}
      {rtPos && (() => {
        const md: [number, Mood][] = f < ls(21) - 10 ? [[0, "marah"], [ls(18) + 20, "curiga"], [ls(20), "kaget"]] : [[0, "senang"], [ls(22), "tertawa"]];
        const g: G[] = f < ls(21) - 10 ? [[wf(16, 3), "tunjuk", 1]] : [[wf(22, 2), "emph", 1]];
        const walking = rtIn > 0.02 && rtIn < 0.98;
        return <RetroCard {...kerja(stand(PAKRT, "tegak", md, 41, [], g, { view: "sideL" }), "pakrt")} position={[rtPos[0], 0.05 + (walking ? Math.abs(Math.sin(f * 0.4)) * 0.04 : 0), rtPos[1]]} height={1.68} card={CARD_PBR} />;
      })()}
      {ilPos && (() => {
        const md: [number, Mood][] = [[0, "curiga"], [ls(18), "senang"], [ls(20), "tertawa"]];
        const g: G[] = [[wf(18, 4), "tunjuk", 1], [wf(19, 3), "tunjuk", 1], [wf(20, 5), "cheer", 1], [wf(22, 2), "emph", 1]];
        const walking = ilIn(f) > 0.02 && ilIn(f) < 0.98;
        return <RetroCard {...kerja(stand(ILMUWAN, "tegak", md, 51, [[wf(18, 4), "nod", 1]], g), "ilmuwan")} position={[ilPos[0], 0.05 + (walking ? Math.abs(Math.sin(f * 0.4)) * 0.04 : 0), ilPos[1]]} height={1.7} card={CARD_PBR} />;
      })()}

      <CinePost
        look={{
          exposure: 1.1,
          env: 0.5,
          envMap: env,
          ao: uji.includes("noao") ? 0 : 1.5,
          aoRadius: 1.0,
          bloom: 0.2,
          dof: { focus: cam.look, range: 10, blur: 1.4 },
          vignette: { offset: 0.32, darkness: 0.38 + green * 0.15 },
          grade,
        }}
      />
    </>
  );
};

export const KentutBalon: React.FC<{ withAudio?: boolean; uji?: string }> = ({ withAudio = true, uji = "" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.05, far: 900, position: [2, 3.4, 2.6] }} gl={{ antialias: false }}>
        <Adegan f={f} uji={uji} />
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(KB_AUDIO)} />}
    </AbsoluteFill>
  );
};

/** lembar kontak QA: frame kata kerja tiap aksi + adegan kunci */
export const KB_PICKS = [10, 60, 120, 205, 280, 360, 470, 525, 580, 640, 720, 790, 850, 930, 1050, 1150, 1235, 1300, 1370, 1460, 1550, 1640, 1710, 1790, 1900];
export const PratinjauKentutBalon: React.FC = () => (
  <AbsoluteFill>
    {KB_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={KB_FRAMES} layout="none">
        <SeqGate i={i}>
          <KentutBalon withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === KB_PICKS[i] ? <>{children}</> : null;
};
