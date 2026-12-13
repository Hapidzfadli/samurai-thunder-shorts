/* ================================================================== */
/* "BAMBU DI TEPI SUNGAI" — video panjang landscape 1920×1080, ±4,5    */
/* menit, misteri → sains (rules/video-panjang.md). Kampung Lebak di   */
/* lembah: kalau gunung mendung, dilarang turun ke sungai. Mbah Darmi  */
/* menancap bambu bergaris; Dika (anak kota) melanggar saat sungai     */
/* SURUT, lalu banjir bandang datang. Sains: bendungan alami longsor   */
/* di hulu menahan air → jebol. Twist: kentongan dipukul dari bukit.   */
/* Naskah: scripts/naskah/sungai_bambu_panjang.json (sumber fakta di   */
/* deskripsi). Suara: VoxCPM2 `dodi` → data/timing.json.               */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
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
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, rnd, fontFamily } from "../uji-acuan/kit";
import { LangitBiru, Awan, Papan } from "../pawang-hujan/dunia";
import { TanahPita, Pemandangan, Pohon, RumahMinimalis, MotorMatic, Jemuran, Ember, KursiPlastik, Galon, PotTanaman, AyamKeliling, TiangBeton, Kabel, Warung, Spanduk } from "../../kits/kampung-modern";
import { AYAM_JAGO, AYAM_BABON } from "../dimas-genteng/cast";
import { ADIK } from "../lele-sumur/cast";
import type { Vec3 } from "../../engine/types";
import { MBAH, DIKA, LARAS, WARGA } from "./cast";
import AKSI from "./data/aksi.json";
import EVENTS from "./data/aksi_events.json";
import TIMING from "./data/timing.json";
import {
  KIT, sungaiX, tinggiLembah, tinggiKasar, tinggiHutan, PITA_LEBAR, warnaLembah, AIR_NORMAL, JENGKAL, BAMBU, BUKIT, KENTONGAN, JEPIT, AirSungai, BatuSungai, BambuGaris, Kentongan,
  IkanGelepar, Hanyutan, buatHanyutan, AwanGunung, Ponsel, Semburan, JejakLumpur, BendunganAlami, DAM_Z, type Bah,
} from "./dunia";

export const SB_FRAMES: number = TIMING.total;
export const SB_W = 1920, SB_H = 1080;
const FPS = 30;
type Kata = { w: string; from: number; to: number };
const T = TIMING as unknown as { lineStarts: number[]; total: number; words: Kata[] };
const AKSI_BY = aksiDariData(AKSI as AksiRow[], T as TimingLike);
const NL = T.lineStarts.length;
const ls = (i: number) => (i >= NL ? SB_FRAMES : T.lineStarts[i]);
const wf = (i: number, k: number) => { const a = ls(i), W = T.words.filter((w) => w.from >= a); return W[Math.min(k, W.length - 1)].from; };
const ramp = (f: number, a: number, b: number) => smooth((f - a) / Math.max(1, b - a));
const lineAt = (f: number) => { let i = 0; while (i + 1 < NL && f >= T.lineStarts[i + 1]) i++; return i; };
export const SB_AUDIO = "audio/sungai_bambu_master.mp3";
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const y0 = (x: number, z: number) => tinggiLembah(x, z);

/* ---------------------------------------------------------------- bab */
export const BAB = [0, 5, 15, 22, 36, 46, 56, 72];
export const BAB_NAMA = ["Pembuka", "Aturan Kampung", "Anak Kota", "Bambu Bergaris", "Dua Hari Kemudian", "Air Bah", "Fisika Sungai", "Bukan Rezeki"];
const babAt = (i: number) => { let b = 0; BAB.forEach((s, k) => { if (i >= s) b = k; }); return b; };

/* ---------------------------------------------------------------- tempat */
const BANK: Vec3 = [BAMBU[0] + 1.3, 0, BAMBU[2] + 0.15];          // Mbah berdiri menancap bambu
const BATU_DUDUK: Vec3 = [BAMBU[0] + 2.0, 0, BAMBU[2] + 1.1];
const DIKA_TEPI: Vec3 = [BAMBU[0] + 3.0, 0, BAMBU[2] + 2.3];
const TRIPOD_TEPI: Vec3 = [BAMBU[0] + 2.3, 0, BAMBU[2] + 2.9];
const DASAR: Vec3 = [sungaiX(3.6) + 1.7, 0, 3.6];                 // Dika memungut ikan di dasar kering
const TRIPOD_DASAR: Vec3 = [sungaiX(4.6) + 2.3, 0, 4.6];
const PELUK: Vec3 = [BAMBU[0] - 0.36, 0, BAMBU[2] + 0.32];       // memeluk bambu
const PAPAN_LARANG: Vec3 = [sungaiX(8.8) + 6.7, 0, 8.8];
const RUMAH_LARAS: Vec3 = [15.5, 0, 11];
const JALAN_X = 11.2;
const HILL = (dx: number, dz: number): Vec3 => [BUKIT[0] + dx, BUKIT[1], BUKIT[2] + dz];

/* ---------------------------------------------------------------- keadaan air per baris */
const HANYUT = buatHanyutan(0, 0, 0, 1); // diganti di bawah (butuh frame kata)
type Air = { level: number; keruh: number; arus: number; bah?: Bah; hulu?: { level: number }; dam?: { k: number; jebol: number } };
const airAt = (f: number, L: number): Air => {
  const N = AIR_NORMAL, J = JENGKAL, LOW = -1.3;
  const banjir = { level: LOW, keruh: 1, arus: 4.5, bah: { depan: 400, naik: 0.78 } };  // muka −0,52 ≈ sepinggang Dika di bambu
  if (L < 5) return banjir;
  if (L < 31) return { level: N, keruh: 0.05, arus: 0.35 };
  if (L === 31) return { level: N - J * ramp(f, wf(31, 3), wf(31, 5) + 30), keruh: 0.05, arus: 0.35 };
  if (L < 34) return { level: N - J, keruh: 0.05, arus: 0.35 };
  if (L === 34) { const up = ramp(f, wf(34, 1), wf(34, 3)), dn = ramp(f, wf(34, 5), ls(35)); return { level: N - J + (0.35 * up) - (0.15 * dn) - J * 0 , keruh: 0.05 + 0.45 * up - 0.35 * dn, arus: 0.35 + up * 0.6 }; }
  if (L < 38) return { level: N, keruh: 0.08, arus: 0.35 };
  if (L === 38) return { level: N - J * (ramp(f, wf(38, 2), wf(38, 3) + 6) + ramp(f, wf(38, 4), wf(38, 5) + 6) + ramp(f, wf(38, 6), wf(38, 6) + 12)), keruh: 0.08, arus: 0.3 };
  if (L === 39) return { level: lerp(N - 3 * J, LOW, ramp(f, ls(39), ls(40) - 10)), keruh: 0.08, arus: 0.25 };
  if (L < 46) return { level: LOW, keruh: 0.06, arus: 0.2 };
  if (L < 49) return { level: LOW + 0.04 * (L - 46), keruh: L === 46 ? 0.06 + 0.8 * ramp(f, ls(46), wf(46, 3) + 10) : 0.9, arus: 0.6 + (L - 46) * 0.3 };
  if (L < 55) {
    const hit = wf(54, 7);
    const depan = f < hit ? lerp(-150, BAMBU[2] - 0.2, Math.pow(ramp(f, ls(49), hit), 1.4)) : lerp(BAMBU[2] - 0.2, 90, clamp01((f - hit) / 75));
    return { level: LOW + 0.12, keruh: 0.95, arus: 1.2 + 3.3 * clamp01((f - hit + 10) / 20), bah: { depan, naik: 0.68 } };
  }
  if (L === 55) return banjir;
  /* bab sains: bendungan alami di hulu */
  if (L < 59) return { level: N, keruh: 0.05, arus: 0.35 };
  if (L === 59) { const k = ramp(f, wf(59, 3), ls(60) - 4); return { level: N, keruh: 0.1 + k * 0.4, arus: 0.35, dam: { k, jebol: 0 }, hulu: { level: N } }; }
  if (L === 60) { const k = ramp(f, ls(60), ls(61) - 6); return { level: lerp(N, LOW, k), keruh: 0.1, arus: 0.3, dam: { k: 1, jebol: 0 }, hulu: { level: lerp(N, 0.55, k) } }; }
  if (L === 61) return { level: LOW, keruh: 0.06, arus: 0.2, dam: { k: 1, jebol: 0 }, hulu: { level: 0.55 } };
  if (L === 62) return { level: LOW, keruh: 0.06, arus: 0.2, dam: { k: 1, jebol: 0.15 * ramp(f, wf(62, 4), ls(63)) }, hulu: { level: 0.55 } };
  if (L < 65) {
    const t0 = wf(63, 1), k = clamp01((f - t0) / 40);
    const depan = f < t0 ? DAM_Z : lerp(DAM_Z, 80, clamp01((f - t0) / (ls(65) - t0)));
    return { level: LOW, keruh: f < t0 ? 0.1 : 0.95, arus: f < t0 ? 0.3 : 4.5, dam: { k: 1, jebol: f < t0 ? 0.15 : 0.15 + 0.85 * k }, hulu: { level: lerp(0.55, LOW + 0.9, k) }, bah: f < t0 ? undefined : { depan, naik: 0.8 } };
  }
  if (L < 69) return banjir;
  if (L < 72) return { level: N, keruh: 0.05, arus: 0.35 };
  if (L === 72) return { level: lerp(LOW + 1.0, N - 0.25, ramp(f, ls(72), ls(73))), keruh: 0.75, arus: 1.6 };
  if (L < 75) return { level: N - 0.25, keruh: 0.55, arus: 1.0 };
  if (L === 79) return { level: N - J, keruh: 0.05, arus: 0.35 };
  return { level: N, keruh: 0.04, arus: 0.35 };
};

/* ---------------------------------------------------------------- kamera: orbit [target xyz, azimut°, elevasi°, jarak, fov, roll] */
type Tgt = Vec3 | ((f: number) => Vec3);
type Orb = [Tgt, number, number, number, number, number];
type Shot = { a: Orb; b?: Orb; cut?: boolean; goyang?: number };
const tg = (o: Orb, f: number): Vec3 => (typeof o[0] === "function" ? o[0](f) : o[0]);
const up = (p: Vec3, dy: number): Vec3 => [p[0], y0(p[0], p[2]) + dy, p[2]];
const PUSAT_ALAM: [number, number] = [6, 0];
const GUNUNG: Vec3 = [30, 60, -300];

/* posisi tokoh yang bergerak (dipakai juga oleh kamera) */
const dikaJalan = (f: number): Vec3 => [JALAN_X - 0.6, 0, lerp(32, 13.5, ramp(f, ls(15), ls(17) - 6))];
const mbahTurun = (f: number): Vec3 => { const k = ramp(f, ls(24) - 10, ls(25) - 4); return [lerp(14.5, BANK[0], k), 0, lerp(-1.5, BANK[2], k)]; };
const mbahPulang = (f: number): Vec3 => { const k = ramp(f, wf(32, 3), ls(33) + 30); return [lerp(BATU_DUDUK[0], 15.5, k), 0, lerp(BATU_DUDUK[2], -2.5, k)]; };
const dikaLari = (f: number): Vec3 => { const k = ramp(f, wf(50, 1) - 4, wf(51, 1)); return [lerp(DASAR[0], JEPIT[0], k), 0, lerp(DASAR[2], JEPIT[2], k)]; };
const dikaKePeluk = (f: number): Vec3 => { const k = ramp(f, wf(53, 3), wf(53, 5) + 6); return [lerp(JEPIT[0], PELUK[0], k), 0, lerp(JEPIT[2], PELUK[2], k)]; };

const BT = (dy: number): Vec3 => [BAMBU[0], AIR_NORMAL + dy, BAMBU[2]];            // titik pada bambu bergaris
const MBAH_KT: Vec3 = [KENTONGAN[0] + 0.62, KENTONGAN[1], KENTONGAN[2] + 0.05];     // Mbah di depan kentongan
const MID_BANK: Vec3 = [BANK[0] - 0.65, 0, BANK[2] - 0.05];                          // antara penancap & bambu
const depanBah = (f: number): Vec3 => { const z = lerp(DAM_Z + 10, 60, clamp01((f - ls(63)) / Math.max(1, ls(65) - ls(63)))); return [sungaiX(z), 0, z]; };
/* Konvensi azimut: 0° = kamera di hilir (+z) menghadap hulu/gunung; 90° = di timur (kampung); 270° = di barat (di atas sungai). */
const SHOTS: Shot[] = [
  /* 0–4 pembuka: banjir, Dika memeluk bambu */
  { a: [up(PELUK, 1.35), 15, 12, 7, 34, -6], b: [up(PELUK, 1.35), 25, 8, 4.6, 32, -2], cut: true, goyang: 0.5 },
  { a: [up(PELUK, 1.45), 300, 6, 2.6, 30, 3], b: [up(PELUK, 1.45), 290, 5, 2.2, 30, 0], goyang: 0.35 },
  { a: [[BAMBU[0], -0.2, BAMBU[2]], 35, 8, 2.8, 30, 0], b: [[BAMBU[0], 0.3, BAMBU[2]], 28, 5, 2.5, 30, 0], goyang: 0.2 },
  { a: [up(PELUK, 1.1), 20, 25, 25, 36, 0], b: [up(PELUK, 1.1), 10, 40, 60, 38, 0], goyang: 0.1 },
  { a: [[sungaiX(-60), 5, -60], 5, 10, 90, 38, 0], b: [[sungaiX(-120), 20, -120], 5, 6, 150, 34, 0] },
  /* 5–14 bab 1: kampung, sungai, aturan, Mbah */
  { a: [[8, 2, -10], 20, 16, 60, 38, 0], b: [[8, 2, -10], 15, 12, 45, 38, 2], cut: true },
  { a: [[sungaiX(-2), -0.3, -2], 350, 8, 8, 34, -3], b: [[sungaiX(-2), -0.3, -2], 10, 6, 5.5, 34, 0] },
  { a: [[sungaiX(11), -0.6, 11], 330, 10, 9, 34, 0], b: [[sungaiX(11) + 1, -0.6, 11], 0, 10, 7, 34, 3] },
  { a: [[sungaiX(-30), 2, -30], 0, 6, 30, 34, 0], b: [[sungaiX(-30), 2, -30], 0, 5, 20, 32, 0] },
  { a: [[sungaiX(-40), 6, -40], 0, 3, 40, 42, 0], b: [[sungaiX(-40), 9, -40], 0, 3, 34, 40, 0] },
  { a: [[14, 2, 10], 250, 20, 30, 40, 0], b: [[14, 2, 10], 255, 28, 34, 40, -3] },
  { a: [[8.5, 0.9, 10], 0, 8, 7, 34, 0], b: [[8.8, 0.9, 10.3], 10, 8, 6, 34, 0] },
  { a: [[HILL(-3.4, 2.6)[0], BUKIT[1] + 1.0, HILL(-3.4, 2.6)[2]], 260, 10, 18, 36, 0], b: [[HILL(-3.4, 2.6)[0], BUKIT[1] + 1.0, HILL(-3.4, 2.6)[2]], 255, 6, 6, 34, 0] },
  { a: [[HILL(-3.4, 2.6)[0], BUKIT[1] + 1.2, HILL(-3.4, 2.6)[2]], 240, 4, 3.2, 30, 0], b: [[BUKIT[0], BUKIT[1] + 2, BUKIT[2]], 250, 14, 18, 36, 0] },
  { a: [[KENTONGAN[0] + 0.6, KENTONGAN[1] + 1.3, KENTONGAN[2] + 0.2], 168, 5, 4.0, 32, 0], b: [[KENTONGAN[0] + 0.6, KENTONGAN[1] + 1.3, KENTONGAN[2] + 0.2], 160, 5, 3.6, 32, 0] },
  /* 15–21 bab 2: Dika datang */
  { a: [(f) => up(dikaJalan(f), 1.2), 180, 5, 6, 34, 0], b: [(f) => up(dikaJalan(f), 1.2), 175, 5, 4.5, 34, 0], cut: true },
  { a: [(f) => up(dikaJalan(f), 1.35), 190, 4, 4.4, 32, 0], b: [(f) => up(dikaJalan(f), 1.35), 185, 4, 4.0, 32, 0] },
  { a: [up([RUMAH_LARAS[0] - 1.9, 0, RUMAH_LARAS[2] + 1.6], 1.1), 280, 6, 6, 36, 0], b: [up([RUMAH_LARAS[0] - 1.9, 0, RUMAH_LARAS[2] + 1.6], 1.1), 290, 6, 5, 36, 0] },
  { a: [up(PAPAN_LARANG, 1.1), 110, 6, 6.5, 34, 0], b: [up(PAPAN_LARANG, 1.1), 95, 6, 5.8, 34, 0] },
  { a: [up([PAPAN_LARANG[0] + 1.1, 0, PAPAN_LARANG[2] + 0.4], 1.3), 125, 5, 4.2, 32, 0], b: [up([PAPAN_LARANG[0] + 1.6, 0, PAPAN_LARANG[2] + 0.7], 1.3), 118, 5, 3.8, 32, 0] },
  { a: [up([PAPAN_LARANG[0] + 1.1, 0, PAPAN_LARANG[2] + 0.4], 1.3), 105, 4, 2.4, 30, 4], b: [up([PAPAN_LARANG[0] + 1.1, 0, PAPAN_LARANG[2] + 0.4], 1.3), 100, 4, 2.3, 30, 0] },
  { a: [up([PAPAN_LARANG[0] + 2.0, 0, PAPAN_LARANG[2] + 0.9], 1.25), 150, 4, 3.2, 30, 0], b: [up([PAPAN_LARANG[0] + 2.0, 0, PAPAN_LARANG[2] + 0.9], 1.25), 160, 4, 2.8, 30, 0] },
  /* 22–35 bab 3: ritual pertama */
  { a: [[sungaiX(-40), 6, -40], 0, 3, 40, 42, 0], b: [[sungaiX(-40), 9, -40], 0, 3, 34, 40, 0], cut: true },
  { a: [[14, 3, 8], 250, 12, 26, 40, 0], b: [[14, 3, 8], 255, 30, 30, 40, 3] },
  { a: [(f) => up(mbahTurun(f), 1.0), 10, 6, 6, 34, 0], b: [(f) => up(mbahTurun(f), 1.0), 25, 6, 5, 34, 0] },
  { a: [up(MID_BANK, 0.8), 70, 14, 6, 34, 0], b: [up(MID_BANK, 0.8), 62, 12, 5.2, 34, 0] },
  { a: [BT(0.15), 275, 3, 1.6, 28, 0], b: [BT(0.0), 278, 2, 1.3, 26, 0] },
  { a: [BT(0.0), 280, 1, 1.0, 26, 0], b: [BT(0.0), 290, 1, 0.9, 26, 0] },
  { a: [up(BATU_DUDUK, 0.8), 300, 8, 6, 34, 0], b: [up(BATU_DUDUK, 0.8), 310, 6, 5, 34, 0] },
  { a: [up(TRIPOD_TEPI, 0.88), 238, 5, 1.0, 26, 0], b: [up(TRIPOD_TEPI, 0.88), 234, 4, 0.85, 24, 0] },
  { a: [BT(0.0), 280, 2, 1.45, 26, 0], b: [BT(0.0), 282, 2, 1.4, 26, 0] },
  { a: [BT(-0.05), 282, 2, 1.4, 26, 0], b: [BT(-0.15), 284, 2, 1.3, 26, 0] },
  { a: [(f) => up(mbahPulang(f), 1.0), 15, 8, 7, 34, 0], b: [(f) => up(mbahPulang(f), 1.0), 30, 12, 10, 34, 0] },
  { a: [up(DIKA_TEPI, 1.3), 300, 4, 3.0, 30, 0], b: [up(DIKA_TEPI, 1.3), 305, 4, 2.6, 30, 0] },
  { a: [BT(-0.1), 280, 10, 3.0, 32, 0], b: [BT(-0.1), 285, 8, 2.5, 30, 0], cut: true },
  { a: [up(DIKA_TEPI, 1.3), 300, 4, 3.0, 30, -3], b: [up(DIKA_TEPI, 1.3), 310, 4, 2.6, 30, 0] },
  /* 36–45 bab 4: dua hari kemudian */
  { a: [[sungaiX(-40), 9, -40], 0, 3, 34, 40, 0], b: [[sungaiX(-20), 0, -20], 5, 10, 40, 34, 0], cut: true },
  { a: [up(MID_BANK, 0.8), 70, 14, 6, 34, 0], b: [[HILL(-6, 3)[0], BUKIT[1] + 1, HILL(-6, 3)[2]], 250, 14, 30, 38, 0] },
  { a: [(f) => BT(airAt(f, 38).level - AIR_NORMAL + 0.15), 280, 3, 1.7, 26, 0], b: [(f) => BT(airAt(f, 38).level - AIR_NORMAL + 0.15), 284, 3, 1.6, 26, 0] },
  { a: [[sungaiX(3), -1.2, 3], 170, 20, 12, 36, 0], b: [[sungaiX(3), -1.2, 3], 150, 26, 16, 38, 0] },
  { a: [[MBAH_KT[0] - 0.3, BUKIT[1] + 1.3, MBAH_KT[2]], 168, 4, 3.8, 30, 0], b: [[MBAH_KT[0] - 0.3, BUKIT[1] + 1.3, MBAH_KT[2]], 158, 4, 3.3, 30, 0], goyang: 0.06 },
  { a: [up(DIKA_TEPI, 1.3), 70, 8, 2.8, 30, 0], b: [[sungaiX(3) + 1, -1.2, 3], 80, 14, 8, 34, 0] },
  { a: [up(DASAR, 0.5), 20, 30, 3.4, 32, 0], b: [up(DASAR, 0.5), 30, 32, 3.0, 32, 0] },
  { a: [up(DASAR, 0.8), 10, 10, 3.5, 32, 0], b: [up(DASAR, 0.8), 20, 10, 3.0, 32, 0] },
  { a: [[HILL(-2.4, 4.2)[0], BUKIT[1] + 1.2, HILL(-2.4, 4.2)[2]], 120, 6, 4.5, 32, 0], b: [[HILL(-2.4, 4.2)[0], BUKIT[1] + 1.2, HILL(-2.4, 4.2)[2]], 128, 6, 3.8, 32, 0] },
  { a: [[MBAH_KT[0] - 0.3, BUKIT[1] + 1.3, MBAH_KT[2]], 165, 4, 5, 32, 0], b: [[MBAH_KT[0] - 0.3, BUKIT[1] + 1.3, MBAH_KT[2]], 170, 10, 7, 34, 0], cut: true, goyang: 0.05 },
  /* 46–55 bab 5: air bah */
  { a: [[DASAR[0] - 0.5, -1.25, DASAR[2] - 1.5], 200, 30, 4, 32, 0], b: [[DASAR[0] - 0.5, -1.25, DASAR[2] - 1.5], 180, 30, 3.5, 32, 0], cut: true },
  { a: [up(DASAR, 1.45), 10, 2, 2.0, 28, 0], b: [up(DASAR, 1.45), 15, 2, 1.8, 28, 0] },
  { a: [[sungaiX(-8), -1.0, -8], 0, 10, 9, 34, 0], b: [[sungaiX(-14), -1.0, -14], 5, 10, 11, 34, 0] },
  { a: [up(DASAR, 1.1), 10, 4, 4, 32, 0], b: [[sungaiX(-40), 0, -40], 5, 4, 50, 30, 0], goyang: 0.15 },
  { a: [(f) => up(dikaLari(f), 1.0), 5, 8, 5, 34, 0], b: [(f) => up(dikaLari(f), 1.0), 15, 8, 4.5, 34, 0], goyang: 0.2 },
  { a: [up(JEPIT, 0.7), 300, 18, 3.6, 30, 0], b: [up(JEPIT, 0.7), 292, 18, 3.2, 30, 0], goyang: 0.25 },
  { a: [up(TRIPOD_DASAR, 0.1), 30, 35, 1.3, 28, 0], b: [up(TRIPOD_DASAR, 0.05), 35, 40, 1.1, 28, 0], goyang: 0.25 },
  { a: [(f) => up(dikaKePeluk(f), 0.9), 10, 6, 3.2, 30, 0], b: [(f) => up(dikaKePeluk(f), 0.9), 15, 6, 2.8, 30, 0], goyang: 0.3 },
  { a: [up(PELUK, 1.35), 15, 10, 6, 34, -6], b: [up(PELUK, 1.35), 5, 8, 4.2, 32, 4], goyang: 0.6 },
  { a: [up(PELUK, 1.4), 300, 8, 3.5, 30, 0], b: [up(PELUK, 1.4), 290, 8, 3.0, 30, 0], goyang: 0.35 },
  /* 56–71 bab 6: sains */
  { a: [[sungaiX(0), 0, 0], 10, 30, 50, 38, 0], b: [[sungaiX(-40), 10, -40], 5, 35, 120, 40, 0], cut: true },
  { a: [[10, 20, -150], 5, 22, 200, 38, 0], b: [[20, 40, -220], 5, 15, 230, 34, 0] },
  { a: [[sungaiX(-60), 10, -60], 0, 4, 60, 42, 0], b: [[sungaiX(-60), 2, -60], 5, 10, 70, 34, 0] },
  { a: [[sungaiX(DAM_Z), 1, DAM_Z], 0, 28, 48, 36, 0], b: [[sungaiX(DAM_Z), 1, DAM_Z], 4, 26, 40, 36, 0], cut: true },
  { a: [[sungaiX(DAM_Z), 0, DAM_Z], 4, 30, 50, 38, 0], b: [[sungaiX(DAM_Z), 0, DAM_Z], 0, 36, 62, 38, 0] },
  { a: [[DASAR[0], -1.3, DASAR[2]], 200, 22, 4.5, 32, 0], b: [[DASAR[0], -1.3, DASAR[2]], 220, 22, 4.0, 32, 0], cut: true },
  { a: [[sungaiX(DAM_Z), 0.5, DAM_Z], 0, 26, 32, 32, 0], b: [[sungaiX(DAM_Z), 0.5, DAM_Z], 3, 24, 28, 32, 0], cut: true, goyang: 0.05 },
  { a: [[sungaiX(DAM_Z), 0, DAM_Z], 3, 26, 34, 36, 0], b: [depanBah, 0, 30, 34, 38, 0], goyang: 0.25 },
  { a: [depanBah, 0, 30, 34, 38, 0], b: [[sungaiX(10), 0, 10], 10, 28, 35, 38, 0], goyang: 0.2 },
  { a: [up(PELUK, 1.1), 300, 12, 14, 36, 0], b: [up(PELUK, 1.1), 295, 12, 13, 36, 0], cut: true },
  { a: [up(PELUK, 1.1), 295, 12, 13, 36, 0], b: [up(PELUK, 1.1), 290, 12, 12, 36, 0] },
  { a: [[sungaiX(-6), -0.5, -6], 10, 12, 16, 36, 0], b: [[sungaiX(-10), -0.5, -10], 5, 12, 18, 36, 0] },
  { a: [[sungaiX(-10), -0.5, -10], 5, 12, 18, 36, 0], b: [[sungaiX(-4), -1.2, -4], 0, 20, 12, 36, 0] },
  { a: [[HILL(-2, 2)[0], BUKIT[1] + 1, HILL(-2, 2)[2]], 255, 12, 14, 38, 0], b: [[HILL(-2, 2)[0], BUKIT[1] + 1, HILL(-2, 2)[2]], 255, 10, 9, 36, 0], cut: true },
  { a: [BT(-0.2), 280, 3, 2.0, 26, 0], b: [BT(-0.2), 284, 3, 1.7, 26, 0], cut: true },
  { a: [BT(-0.2), 284, 3, 1.7, 26, 0], b: [BT(-0.35), 288, 3, 1.5, 26, 0] },
  /* 72–80 bab 7: bukan rezeki */
  { a: [up([DIKA_TEPI[0] - 0.4, 0, DIKA_TEPI[2] - 0.3], 0.8), 20, 10, 5, 34, 0], b: [up([DIKA_TEPI[0] - 0.4, 0, DIKA_TEPI[2] - 0.3], 0.8), 28, 10, 4.2, 34, 0], cut: true },
  { a: [up(TRIPOD_DASAR, 0.05), 30, 40, 1.0, 28, 0], b: [up(TRIPOD_DASAR, 0.05), 35, 50, 0.85, 28, 0] },
  { a: [up(DIKA_TEPI, 1.2), 300, 2, 2.4, 30, 0], b: [up(DIKA_TEPI, 1.2), 300, 2, 2.0, 30, 0] },
  { a: [up(MID_BANK, 0.8), 70, 14, 6, 34, 0], b: [up(MID_BANK, 0.8), 55, 10, 7.5, 34, 0], cut: true },
  { a: [[sungaiX(-10), -0.4, -10], 0, 10, 14, 34, 0], b: [[sungaiX(-10), -0.4, -10], 0, 10, 18, 34, 0] },
  { a: [[sungaiX(-25), 1, -25], 2, 8, 25, 34, 0], b: [[sungaiX(-25), 1, -25], 2, 5, 40, 32, 0] },
  { a: [[KENTONGAN[0] + 0.3, KENTONGAN[1] + 1.4, KENTONGAN[2]], 150, 4, 3.6, 32, 0], b: [[KENTONGAN[0] + 0.3, KENTONGAN[1] + 1.4, KENTONGAN[2]], 140, 4, 3.2, 30, 0], cut: true },
  { a: [[MBAH_KT[0] - 0.3, BUKIT[1] + 1.2, MBAH_KT[2]], 165, 6, 4, 32, 0], b: [[MBAH_KT[0] - 0.3, BUKIT[1] + 1.2, MBAH_KT[2]], 168, 22, 14, 36, 0] },
  { a: [[14, 3, -2], 200, 10, 40, 38, 0], b: [[12, 6, -20], 190, 14, 80, 40, 0] },
];

const orbPos = (o: Orb, f: number, dAz = 0): { pos: Vec3; look: Vec3; fov: number; roll: number } => {
  const t = tg(o, f), az = ((o[1] + dAz) * Math.PI) / 180, el = (o[2] * Math.PI) / 180, d = o[3];
  return { pos: [t[0] + Math.sin(az) * Math.cos(el) * d, t[1] + Math.sin(el) * d, t[2] + Math.cos(az) * Math.cos(el) * d], look: t, fov: o[4], roll: o[5] };
};
const mixOrb = (A: Orb, B: Orb, k: number, f: number) => {
  const a = orbPos(A, f), b = orbPos(B, f);
  // interpolasi parameter orbit (busur halus), bukan posisi lurus
  const ta = tg(A, f), tb = tg(B, f), tt: Vec3 = [lerp(ta[0], tb[0], k), lerp(ta[1], tb[1], k), lerp(ta[2], tb[2], k)];
  const az = lerp(A[1], B[1], k), el = lerp(A[2], B[2], k), d = Math.exp(lerp(Math.log(A[3]), Math.log(B[3]), k));
  const o = orbPos([tt, az, el, d, 0, 0], f);
  return { pos: o.pos, look: tt, fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k) };
};
const camAt = (f: number): Cam & { goyang: number } => {
  const i = Math.min(lineAt(f), SHOTS.length - 1), s = SHOTS[i];
  const t0 = ls(i), t1 = ls(i + 1);
  const k = smooth((f - t0) / Math.max(1, t1 - t0)) * 0.85 + ((f - t0) / Math.max(1, t1 - t0)) * 0.15;
  let c = mixOrb(s.a, s.b ?? s.a, clamp01(k), f);
  // sambungan halus antar-shot (10 frame) kecuali potongan
  if (!s.cut && i > 0 && f < t0 + 10) {
    const p = SHOTS[i - 1], pe = mixOrb(p.a, p.b ?? p.a, 1, f), w = smooth((f - t0) / 10);
    c = { pos: [lerp(pe.pos[0], c.pos[0], w), lerp(pe.pos[1], c.pos[1], w), lerp(pe.pos[2], c.pos[2], w)], look: [lerp(pe.look[0], c.look[0], w), lerp(pe.look[1], c.look[1], w), lerp(pe.look[2], c.look[2], w)], fov: lerp(pe.fov, c.fov, w), roll: lerp(pe.roll, c.roll, w) };
  }
  // kamera tidak boleh masuk tanah
  const gy = y0(c.pos[0], c.pos[2]) + 0.25;
  if (c.pos[1] < gy) c.pos = [c.pos[0], gy, c.pos[2]];
  let g = s.goyang ?? 0;
  // guncangan besar tepat saat air bah menghantam
  const hit = wf(54, 7); g += Math.exp(-Math.abs(f - hit - 4) / 8) * 1.2 * (f >= hit - 2 ? 1 : 0);
  const n = (a: number) => (Math.sin(f * 1.7 + a) * 0.6 + Math.sin(f * 3.1 + a * 2) * 0.4) * g * 0.04;
  return { pos: [c.pos[0] + n(1), c.pos[1] + n(2), c.pos[2] + n(3)], look: c.look, fov: c.fov, roll: c.roll + n(4) * 40, goyang: g };
};

/* ---------------------------------------------------------------- layar ponsel siaran langsung */
const F = "PoppinsXB, Arial Black, sans-serif";
const drawLive = (f: number, viewers: number, judul: string, jatuh = 0, rekam2juta = 0) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, jatuh > 0.5 ? "#3a3026" : "#7fb0c8"); g.addColorStop(0.55, jatuh > 0.5 ? "#5a4630" : "#a7c48a"); g.addColorStop(1, jatuh > 0.5 ? "#6a5236" : "#8a7a5a");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (jatuh > 0.5) { c.save(); c.translate(W / 2, H / 2); c.rotate(0.4); c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-40 + i * 10, -60); c.lineTo(10 + i * 7, 80 + (i % 3) * 20); c.stroke(); } c.restore(); }
  c.fillStyle = "#e0245e"; c.beginPath(); c.roundRect(18, 22, 96, 44, 10); c.fill(); c.fillStyle = "#fff"; c.font = `800 28px ${F}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("LIVE", 66, 45);
  c.fillStyle = "rgba(0,0,0,0.45)"; c.beginPath(); c.roundRect(124, 22, 150, 44, 10); c.fill(); c.fillStyle = "#fff"; c.font = `700 26px ${F}`; c.fillText(`● ${viewers.toLocaleString("id-ID")}`, 199, 45);
  c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(0, H - 150, W, 150); c.fillStyle = "#fff"; c.textAlign = "left"; c.font = `800 30px ${F}`;
  const words = judul.split(" "); let line = "", yy = H - 110;
  words.forEach((w) => { if ((line + w).length > 16) { c.fillText(line, 20, yy); yy += 38; line = ""; } line += w + " "; }); c.fillText(line, 20, yy);
  for (let i = 0; i < 4; i++) { const t = ((f * 0.04 + i * 0.27) % 1); c.globalAlpha = 1 - t; c.fillStyle = ["#ff4d6d", "#ffd24a", "#5ab0ff", "#7ed87a"][i]; c.beginPath(); c.arc(W - 40, H - 180 - t * 260, 14, 0, 7); c.fill(); c.globalAlpha = 1; }
  if (rekam2juta > 0) { c.globalAlpha = rekam2juta; c.fillStyle = "rgba(0,0,0,0.75)"; c.fillRect(0, H * 0.32, W, 190); c.fillStyle = "#ffd24a"; c.textAlign = "center"; c.font = `800 58px ${F}`; c.fillText("2.000.000", W / 2, H * 0.32 + 75); c.fillStyle = "#fff"; c.font = `700 30px ${F}`; c.fillText("kali ditonton", W / 2, H * 0.32 + 140); c.globalAlpha = 1; }
};
const drawLarangan = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f4ead2"; c.fillRect(0, 0, W, H); c.strokeStyle = "#8a2a1c"; c.lineWidth = 22; c.strokeRect(11, 11, W - 22, H - 22);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#8a2a1c"; c.font = `800 96px ${F}`; c.fillText("GUNUNG MENDUNG", W / 2, H * 0.27, W - 60);
  c.fillStyle = "#1c1b22"; c.font = `800 120px ${F}`; c.fillText("DILARANG", W / 2, H * 0.55); c.font = `800 74px ${F}`; c.fillText("TURUN KE SUNGAI", W / 2, H * 0.78, W - 60);
};

/* ---------------------------------------------------------------- tokoh */
type G = [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number];
type Aktor = { p: Vec3; y?: number; st: Stance; md: [number, Mood][]; g?: G[]; extra?: Partial<RetroParams>; h?: number } | null;

const mbahAt = (f: number, L: number): Aktor => {
  const hillIdle = (dx: number, dz: number, md: Mood = "datar"): Aktor => ({ p: HILL(dx, dz), y: BUKIT[1], st: "tegak", md: [[0, md]] });
  if (L >= 12 && L < 15) return { p: HILL(-3.4, 2.6), y: BUKIT[1], st: "tegak", md: [[0, "datar"]], g: [[wf(13, 2), "emph", 0.6]] };
  if (L >= 18 && L < 22) return hillIdle(-3.6, 1.6);
  if (L === 24) return { p: mbahTurun(f), st: "tegak", md: [[0, "datar"]], extra: { view: "sideL" } };
  if (L >= 25 && L < 28) return { p: BANK, st: "tegak", md: [[0, "datar"]], extra: { view: "sideL" } };
  if (L >= 28 && L < 32) return { p: BATU_DUDUK, st: "tegak", md: [[0, "datar"]], extra: { view: "sideL" } };
  if (L === 32 || L === 33) return { p: mbahPulang(f), st: "tegak", md: [[0, "datar"]], extra: { view: "sideR" } };
  if (L === 37) return { p: BANK, st: "tegak", md: [[0, "curiga"]], extra: { view: "sideL" } };
  if (L >= 38 && L < 56) return { p: [KENTONGAN[0] + 0.62, 0, KENTONGAN[2] + 0.05], y: BUKIT[1], st: "tegang", md: [[0, "curiga"], [ls(46), "kaget"]], extra: { view: "sideL" } };
  if (L === 69) return hillIdle(-4.2, 3.0, "curiga");
  if (L >= 78 && L < 80) return { p: [KENTONGAN[0] + 0.62, 0, KENTONGAN[2] + 0.05], y: BUKIT[1], st: "tegak", md: [[0, "datar"]], extra: { view: "sideL" } };
  if (L === 80) return hillIdle(-3.6, 1.6, "senang");
  return null;
};
const dikaAt = (f: number, L: number): Aktor => {
  const basah = { sweat: true };
  if (L < 5 || L === 55 || (L >= 65 && L < 69)) return { p: PELUK, y: -1.0, st: "tegang", md: [[0, "kaget"]], extra: basah };
  if (L === 15 || L === 16) return { p: dikaJalan(f), st: "santai", md: [[0, "senang"]], extra: { view: "front" } };
  if (L === 17) return { p: [RUMAH_LARAS[0] - 2.6, 0, RUMAH_LARAS[2] + 1.8], st: "santai", md: [[0, "nyengir"]], g: [[wf(17, 3), "emph", 0.8]] };
  if (L >= 18 && L < 22) return { p: [PAPAN_LARANG[0] + 1.25, 0, PAPAN_LARANG[2] + 0.6], st: "santai", md: [[0, "curiga"], [ls(19), "tertawa"], [ls(21), "nyengir"]], g: [[wf(19, 2), "shrug", 1], [wf(20, 2), "tunjuk", 0.8]] };
  if (L >= 29 && L < 36) return { p: DIKA_TEPI, st: "santai", md: [[0, "nyengir"], [ls(33), "tertawa"], [ls(35), "sombong"]], g: [[wf(29, 2), "tunjuk", 0.7], [wf(33, 1), "shrug", 1]] };
  if (L === 41) return { p: DIKA_TEPI, st: "santai", md: [[0, "senang"]], g: [[wf(41, 4), "tunjuk", 1]] };
  if ((L >= 42 && L < 50) || L === 61) return { p: DASAR, st: "santai", md: L < 46 || L === 61 ? [[0, "senang"]] : [[0, "curiga"], [ls(49), "kaget"]], extra: L >= 47 && L !== 61 ? { sweat: true } : {} };
  if (L === 50) return { p: dikaLari(f), st: "tegang", md: [[0, "kaget"]], extra: { ...basah, view: "sideR" } };
  if (L === 51 || L === 52) return { p: JEPIT, st: "tegang", md: [[0, "kaget"]], extra: basah };
  if (L === 53 || L === 54) return { p: dikaKePeluk(f), y: -1.0, st: "tegang", md: [[0, "kaget"]], extra: basah };
  if (L === 72) return { p: [DIKA_TEPI[0] - 0.4, 0, DIKA_TEPI[2] - 0.3], st: "duduk", md: [[0, "datar"]], extra: basah };
  if (L === 74) return { p: DIKA_TEPI, st: "tegak", md: [[0, "kaget"], [wf(74, 4), "datar"]] };
  if (L >= 75 && L < 78) return { p: BANK, st: "tegak", md: [[0, "datar"]], extra: { view: "sideL" } };
  return null;
};
const larasAt = (f: number, L: number): Aktor => {
  if (L === 17) return { p: [RUMAH_LARAS[0] - 1.2, 0, RUMAH_LARAS[2] + 1.4], st: "tegak", md: [[0, "datar"]], g: [[wf(17, 4), "emph", 0.5]] };
  if (L >= 18 && L < 22) return { p: [PAPAN_LARANG[0] + 2.2, 0, PAPAN_LARANG[2] + 1.0], st: "tegak", md: [[0, "datar"], [ls(21), "curiga"]] };
  if (L >= 29 && L < 34) return { p: [DIKA_TEPI[0] + 1.3, 0, DIKA_TEPI[2] + 0.7], st: "tegak", md: [[0, "curiga"]] };
  if (L >= 37 && L < 56) return { p: HILL(-2.4, 4.2), y: BUKIT[1], st: "tegang", md: [[0, "curiga"], [ls(44), "kaget"]], g: [[wf(44, 1), "wave", 1], [wf(44, 2), "tunjuk", 1]] };
  if (L === 69 || L === 80) return { p: HILL(-2.8, 3.6), y: BUKIT[1], st: "tegak", md: [[0, "senang"]] };
  if (L >= 78 && L < 80) return { p: [KENTONGAN[0] + 1.6, 0, KENTONGAN[2] + 0.8], y: BUKIT[1], st: "tegang", md: [[0, "curiga"]] };
  return null;
};

/* ---------------------------------------------------------------- kampung (rumah, kabel, latar hidup) */
const RUMAH: [string, Vec3, number][] = [
  ["kampung/rumah_a.glb", [16, 0, 20], -Math.PI / 2], ["kampung/rumah_b.glb", [17, 0, 29], -Math.PI / 2], ["kampung/rumah_c.glb", [16.5, 0, 38], -Math.PI / 2],
  ["kampung/rumah_rt.glb", [6.5, 0, 46], Math.PI], ["kampung/rumah_dimas.glb", [-12, 0, 18], Math.PI / 2], ["kampung/rumah_a.glb", [-13, 0, 30], Math.PI / 2],
];
const KOSONG: [number, number, number, number][] = [[JALAN_X - 1.6, JALAN_X + 1.6, -40, 60], [12, 22, 6, 44], [-20, -8, 12, 36], [RUMAH_LARAS[0] - 4, RUMAH_LARAS[0] + 4, RUMAH_LARAS[2] - 5, RUMAH_LARAS[2] + 3]];
const POHON = [
  { jenis: "kelapa" as const, at: [9.5, 0, -8] as Vec3, rotY: 2.0 }, { jenis: "kelapa" as const, at: [-9, 0, 4] as Vec3, rotY: 0.4 }, { jenis: "kelapa" as const, at: [10.5, 0, 26] as Vec3 },
  { jenis: "pisang" as const, at: [9.8, 0, 9] as Vec3 }, { jenis: "pisang" as const, at: [12.8, 0, 3] as Vec3 }, { jenis: "pisang" as const, at: [-8, 0, 12] as Vec3 },
  { jenis: "tropis" as const, at: [-10, 0, -10] as Vec3 }, { jenis: "stylized" as const, at: [-14, 0, -2] as Vec3 }, { jenis: "stylized" as const, at: [20, 0, -14] as Vec3 },
  { jenis: "tropis" as const, at: [33, 0, 4] as Vec3 }, { jenis: "palem" as const, at: [-11, 0, 24] as Vec3 }, { jenis: "stylized" as const, at: [9, 0, -22] as Vec3 },
];

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number; uji?: string }> = ({ f, uji = "" }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const L = lineAt(f), bab = babAt(L);
  const air = airAt(f, L);
  const hanyut = useMemo(() => buatHanyutan(wf(48, 0), wf(48, 5), wf(48, 7), wf(54, 7) + 200), []);
  const hanyutSains = useMemo(() => buatHanyutan(wf(63, 1), wf(63, 1) + 10, wf(63, 1) + 20, ls(65) + 300), []);
  const hanyutPembuka = useMemo(() => buatHanyutan(-400, -350, -300, ls(5)), []);

  // suasana: malam (baris 34–35), mendung gunung, gelap saat banjir
  const malam = L === 34 || L === 35 ? ramp(f, ls(34), ls(34) + 20) : 0;
  const gunungGelap = L < 5 ? 1 : L >= 9 && L < 12 ? 0.85 : L >= 22 && L < 34 ? 0.75 : L >= 36 && L < 69 ? 0.95 : L === 75 ? 0.7 : 0.15;
  const suram = L < 5 || (L >= 49 && L < 56) || (L >= 63 && L < 69) ? 0.55 : L >= 46 && L < 49 ? 0.25 : 0;
  const sun = 4.0 * (1 - malam * 0.85) * (1 - suram * 0.45);
  const fogCol = new THREE.Color("#f0c999").lerp(new THREE.Color("#8a96a8"), suram * 0.7).lerp(new THREE.Color("#1c2638"), malam);
  const grade = malam > 0.3 ? { shadows: "#101a30", highlights: "#8aa0d0", amount: 0.4 } : suram > 0.3 ? { shadows: "#2a3038", highlights: "#d8c8a8", amount: 0.32 } : bab === 6 ? { shadows: "#34445a", highlights: "#ffe0b0", amount: 0.24 } : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };

  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, gestures: G[] = [], extra: Partial<RetroParams> = {}) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits: [] }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, tokoh: string) => { const a = aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS); return { p: a.p, props: a.props }; };
  const tampil = (a: Aktor, who: RetroParams, tokoh: string, seed: number, h: number) => {
    if (!a) return null;
    const p = kerja(stand(who, a.st, a.md, seed, a.g ?? [], a.extra ?? {}), tokoh);
    const gy = a.y !== undefined ? Math.max(a.y, y0(a.p[0], a.p[2])) : y0(a.p[0], a.p[2]);
    return <RetroCard {...p} position={[a.p[0], gy + 0.05, a.p[2]]} height={a.h ?? h} card={CARD_PBR} />;
  };

  // kentongan: pukulan tiap 9 frame saat dipukul
  // kentongan: frame kontak pukulan = kejadian "palu" aksi Mbah di bukit (baris 40–45 & 79)
  const pukul = useMemo(() => (EVENTS as { frame: number; jenis: string; tokoh: string }[]).filter((e) => e.tokoh === "mbah" && e.jenis === "palu" && (e.frame >= ls(40) || e.frame >= ls(79))).filter((e) => e.frame < ls(46) || e.frame >= ls(79)).map((e) => e.frame), []);
  const bambuAda = (L >= 25 && L < 36) || (L >= 37 && L < 56) || L === 61 || L >= 65 && L < 69 || L >= 70 || L < 5;
  const bambuMasuk = L === 25 ? ramp(f, wf(25, 1) - 6, ls(26) - 10) : L === 75 ? ramp(f, wf(75, 6) - 6, ls(76) - 10) : 1;
  const peluk = L < 5 || (L >= 53 && L < 56) || (L >= 65 && L < 69);
  const ponselJatuh = L >= 52 && L < 56 ? ramp(f, ls(52), wf(52, 1) + 6) : L >= 72 && L < 74 ? 1 : 0;
  const viewers = L < 33 ? Math.round(lerp(120, 312, ramp(f, ls(29), ls(31)))) : L < 42 ? 312 : Math.round(lerp(312, 1240, ramp(f, wf(43, 5), ls(44))));
  const ikanOn = (L >= 39 && L < 49) || L === 61 ? 1 : 0;
  const diambil = L >= 43 && L < 49 ? Math.floor(ramp(f, wf(43, 3), ls(44)) * 3) : 0;
  const hitBah = wf(54, 7);

  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.006 + suram * 0.01]} />
      <hemisphereLight args={[malam > 0.5 ? "#5a6a9a" : "#9cc4e8", "#a8844f", 0.95 * (1 - malam * 0.6)]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, cam.look[1] + SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], cam.look[1], cam.look[2]]}
        intensity={sun} color={malam > 0.5 ? "#9ab0e8" : "#ffc98c"}
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16}
        shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={4}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={420}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1 - malam * 0.7} />
      </group>
      {cam.pos[1] < 30 && <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={suram * 0.6} f={f} />}{/* awan kit dibuat untuk kamera di darat; kamera udara menembusnya */}
      <AwanGunung gelap={gunungGelap} f={f} />

      {!uji.includes("noalam") && <TanahPita garis={sungaiX} z0={-232} z1={132} lebar={PITA_LEBAR} pusat={PUSAT_ALAM} tinggi={tinggiLembah} warnaFn={warnaLembah} />}
      {!uji.includes("noalam") && <Pemandangan f={f} pusat={PUSAT_ALAM} datar={30} kosong={KOSONG} uji={uji} tinggi={tinggiLembah} tinggiMesh={tinggiKasar} tinggiHutan={tinggiHutan} warnaFn={warnaLembah} radiusRumput={44} rumput={3800} pohon={POHON} />}
      <BatuSungai />
      <AirSungai f={f} level={air.level} keruh={air.keruh} arus={air.arus} bah={air.bah} hulu={air.hulu} />
      {air.dam && <BendunganAlami f={f} k={air.dam.k} jebol={air.dam.jebol} />}
      <JejakLumpur on={L === 72 || L === 73 || L === 74 ? 1 : 0} />
      <IkanGelepar f={f} on={ikanOn} level={air.level} diambil={diambil} />
      <Hanyutan f={f} daftar={L < 5 ? hanyutPembuka : L >= 63 ? hanyutSains : hanyut} level={air.level} bah={air.bah} cepat={air.arus / 2.5} />
      {L >= 54 && L < 56 && <Semburan f={f} t0={hitBah} at={[PELUK[0] - 0.4, -0.6, PELUK[2] - 0.6]} n={40} size={1.4} />}
      {L >= 54 && L < 56 && <Semburan f={f} t0={hitBah + 6} at={[PELUK[0] - 1.6, -0.7, PELUK[2] + 0.6]} n={28} size={1.1} />}

      {/* rumah Mbah di puncak bukit + kentongan */}
      <Glb path={KIT + "kampung/rumah_c.glb"} position={[BUKIT[0] + 1.5, BUKIT[1], BUKIT[2] - 1]} rotation={[0, -Math.PI / 2, 0]} />
      <Kentongan position={KENTONGAN} rotY={-Math.PI / 2} f={f} pukul={pukul} />
      <Jemuran f={f} position={[BUKIT[0] - 1, BUKIT[1], BUKIT[2] + 5]} rotY={0.3} />
      <PotTanaman position={[BUKIT[0] - 3, BUKIT[1], BUKIT[2] - 3]} jenis="bunga" />
      <AyamKeliling f={f} h={AYAM_JAGO} pusat={[BUKIT[0] - 1.5, BUKIT[1], BUKIT[2] + 3]} r={0.8} />

      {/* kampung tepi timur: rumah Laras, jalan, rumah-rumah, kabel, warung */}
      <RumahMinimalis position={[RUMAH_LARAS[0] + 2.5, 0, RUMAH_LARAS[2] - 1.5]} rotY={-Math.PI / 2} />
      {RUMAH.map(([p, pos, r], i) => <Glb key={i} path={KIT + p} position={[pos[0], y0(pos[0], pos[2]), pos[2]]} rotation={[0, r, 0]} />)}
      <Warung position={[JALAN_X + 3.2, 0, -12]} rotY={-Math.PI / 2} />
      <TiangBeton position={[JALAN_X + 1.4, 0, -6]} />
      <TiangBeton position={[JALAN_X + 1.4, 0, 16]} />
      <TiangBeton position={[JALAN_X + 1.4, 0, 38]} />
      <Kabel pts={[[JALAN_X + 1.4, 7.2, -6], [JALAN_X + 1.4, 7.2, 16], [JALAN_X + 1.4, 7.2, 38]]} sag={0.6} />
      <MotorMatic position={[RUMAH_LARAS[0] - 1.6, 0, RUMAH_LARAS[2] - 2.4]} rotY={0.4} warna="#c0392b" />
      <KursiPlastik position={[RUMAH_LARAS[0] - 1.2, 0, RUMAH_LARAS[2] + 0.4]} rotY={-0.6} warna="#2f8a6a" />
      <Galon position={[RUMAH_LARAS[0] - 0.4, 0, RUMAH_LARAS[2] - 0.2]} />
      <Spanduk f={f} position={[JALAN_X + 0.2, 0, 24]} rotY={-Math.PI / 2} teks="KAMPUNG LEBAK" sub="Siaga Banjir · RT 03" />
      <AyamKeliling f={f} h={AYAM_BABON} pusat={[JALAN_X + 2, 0, 6]} seed={4} r={0.6} />
      <Papan position={PAPAN_LARANG} rotY={-Math.PI / 2 + 0.5} w={1.2} h={0.8} legs={0.9} draw={drawLarangan} />

      {/* bab 1: warga mandi, nyuci, mancing; ibu menyeret anak pulang */}
      {L >= 6 && L < 9 && <>
        <Ember position={[sungaiX(11) + 3.7, y0(sungaiX(11) + 3.7, 11), 11.4]} warna="#2f8ad8" />
        {tampil({ p: [sungaiX(11) + 3.1, 0, 11], st: "tegak", md: [[0, "senang"]] }, { ...WARGA[1], apron: undefined }, "warga1", 21, 1.55)}
        {tampil({ p: [sungaiX(13) + 1.2, 0, 13], st: "senang", md: [[0, "tertawa"]] }, ADIK, "adik", 23, 1.15)}
        {tampil({ p: [sungaiX(8) - 3.6, 0, 8], st: "tegak", md: [[0, "datar"]] }, WARGA[0], "warga0", 25, 1.62)}
      </>}
      {L === 11 && (() => { const k = ramp(f, wf(11, 2), ls(12)); const p: Vec3 = [lerp(sungaiX(9) + 3.2, sungaiX(9) + 9, k), 0, 9 + k * 2]; return <>
        {tampil({ p, st: "tegang", md: [[0, "marah"]], extra: { view: "sideR" } }, WARGA[1], "warga1", 21, 1.55)}
        {tampil({ p: [p[0] - 0.75, 0, p[2] + 0.1], st: "tegang", md: [[0, "kaget"]], extra: { view: "sideR" } }, ADIK, "adik", 23, 1.15)}
      </>; })()}
      {L === 37 && [0, 1, 2].map((i) => { const k = ramp(f, ls(37) + i * 12, ls(38)); return <React.Fragment key={i}>{tampil({ p: [lerp(JALAN_X, BUKIT[0] - 6 + i, k), 0, lerp(8 - i * 2, BUKIT[2] + 3 + i, k)], st: "tegak", md: [[0, "datar"]], extra: { view: "sideR" } }, WARGA[i], "warga" + i, 31 + i, 1.58)}</React.Fragment>; })}
      {((L >= 38 && L < 56) || L === 69 || L === 80) && [0, 1, 2].map((i) => <React.Fragment key={i}>{tampil({ p: HILL(-1.6 + i * 1.1, 4.2 - i * 0.5), y: BUKIT[1], st: "tegak", md: [[0, L >= 46 && L < 56 ? "kaget" : "datar"]] }, WARGA[i], "warga" + i, 41 + i, 1.58)}</React.Fragment>)}

      {/* bambu bergaris & ponsel */}
      {bambuAda && <BambuGaris position={BAMBU} f={f} masuk={bambuMasuk} goyang={peluk ? 1 : L === 25 || L === 75 ? 0.4 : 0} />}
      {L === 24 && (() => { const p = mbahTurun(f); return <group position={[p[0] + 0.2, y0(p[0], p[2]) + 0.9, p[2]]} rotation={[0, 0, 1.25]}><mesh><cylinderGeometry args={[0.045, 0.05, 3.4, 10]} /><meshStandardMaterial color="#b8a24e" roughness={0.45} /></mesh></group>; })()}
      {L >= 29 && L < 36 && <Ponsel position={[TRIPOD_TEPI[0], y0(TRIPOD_TEPI[0], TRIPOD_TEPI[2]), TRIPOD_TEPI[2]]} rotY={-2.2} draw={drawLive(f, viewers, "Nenek Penunggu Bambu 😂")} scale={1.3} />}
      {((L >= 42 && L < 56) || L === 72 || L === 73) && <Ponsel position={[TRIPOD_DASAR[0], y0(TRIPOD_DASAR[0], TRIPOD_DASAR[2]) + (ponselJatuh > 0 ? -0.5 * ponselJatuh : 0), TRIPOD_DASAR[2]]} rotY={-2.4} tilt={-1.45 * ponselJatuh} tripod={ponselJatuh < 0.5} draw={drawLive(f, viewers, "Ikan Gratis Pas Sungai Surut!!", ponselJatuh)} scale={1.3} />}
      {(L === 15 || L === 16) && (() => { const p = dikaJalan(f); return <Ponsel position={[p[0] + 0.28, y0(p[0], p[2]) + 0.72, p[2] + 0.15]} rotY={0.2} tripod={false} draw={drawLive(f, 0, "Healing ke desa")} scale={1.2} />; })()}
      {L === 74 && <Ponsel position={[DIKA_TEPI[0] + 0.3, 0.75, DIKA_TEPI[2] + 0.2]} rotY={0.3} tripod={false} draw={drawLive(f, 0, "Detik-detik banjir bandang", 0, ramp(f, wf(74, 2), wf(74, 4)))} scale={1.6} />}

      {/* tokoh */}
      {tampil(mbahAt(f, L), MBAH, "mbah", 7, 1.5)}
      {tampil(dikaAt(f, L), peluk ? { ...DIKA, armL: [-70, -40], armR: [70, 40] } : DIKA, "dika", 3, 1.74)}
      {tampil(larasAt(f, L), LARAS, "laras", 11, 1.6)}

      <CinePost
        look={{
          exposure: 1.1 * (1 - malam * 0.25),
          env: 0.5 * (1 - malam * 0.6),
          envMap: env,
          ao: uji.includes("noao") ? 0 : 1.4,
          aoRadius: 1.0,
          bloom: 0.2,
          dof: { focus: cam.look, range: 14, blur: 1.2 },
          vignette: { offset: 0.32, darkness: 0.36 + suram * 0.15 + malam * 0.2 },
          grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- overlay 2D: subtitle bawah, kartu bab, info sains */
type Sub = { t: string[]; keys: boolean[]; a: number; b: number };
const KUNCI = ["pamali", "bambu", "mendung", "sungai", "surut", "jengkal", "kentongan", "gemuruh", "cokelat", "banjir", "bandang", "longsor", "jebol", "menit", "senti", "rezeki", "napas", "bukit", "dika", "mbah", "darmi", "lebay", "konten", "hulu"];
const SUBS: Sub[] = (() => {
  const out: Sub[] = [];
  for (let i = 0; i < NL; i++) {
    const W = T.words.filter((w) => w.from >= ls(i) && w.from < ls(i + 1));
    let cur: typeof W = [];
    const flush = () => { if (cur.length) { out.push({ t: cur.map((x) => x.w), keys: cur.map((x) => KUNCI.includes(x.w.toLowerCase().replace(/[^a-z]/g, ""))), a: cur[0].from, b: cur[cur.length - 1].to + 6 }); cur = []; } };
    W.forEach((x) => { const len = cur.reduce((s, c) => s + c.w.length + 1, 0); if (cur.length && (cur.length >= 6 || len + x.w.length > 40)) flush(); cur.push(x); if (/[.,!?:]$/.test(x.w) && cur.length >= 3) flush(); });
    flush();
  }
  out.forEach((s, k) => { if (k + 1 < out.length) s.b = Math.min(s.b + 12, out[k + 1].a); });
  return out;
})();
const SubtitleBawah: React.FC<{ f: number }> = ({ f }) => {
  const s = SUBS.find((x) => f >= x.a && f < x.b);
  if (!s) return null;
  const o = interpolate(f - s.a, [0, 4], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: SB_H * 0.83, textAlign: "center", whiteSpace: "nowrap", opacity: o }}>
      <span style={{ fontFamily, fontWeight: 800, fontSize: 54, lineHeight: 1.2, color: "#fff", WebkitTextStroke: "6px #16110c", paintOrder: "stroke fill", textShadow: "0 4px 0 rgba(0,0,0,0.5)" }}>
        {s.t.map((w, i) => {
          const on = s.keys[i] && f >= T.words.find((x) => x.w === w && x.from >= s.a)!.from;
          return <span key={i} style={{ color: on ? "#ffd228" : "#fff" }}>{w}{i < s.t.length - 1 ? " " : ""}</span>;
        })}
      </span>
    </div>
  );
};
const KartuBab: React.FC<{ f: number }> = ({ f }) => {
  const b = BAB.findIndex((s, k) => f >= ls(s) && (k + 1 >= BAB.length || f < ls(BAB[k + 1])));
  if (b <= 0) return null;
  const t = f - ls(BAB[b]);
  const o = interpolate(t, [0, 10, 70, 90], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 40, top: 172, opacity: o, transform: `translateX(${(1 - o) * -30}px)` }}>
      <div style={{ fontFamily, fontWeight: 800, fontSize: 26, color: "#ffd228", letterSpacing: 4, textShadow: "0 2px 6px rgba(0,0,0,0.6)" }}>BAB {b}</div>
      <div style={{ fontFamily, fontWeight: 800, fontSize: 46, color: "#fff", WebkitTextStroke: "5px #16110c", paintOrder: "stroke fill" }}>{BAB_NAMA[b]}</div>
    </div>
  );
};
const Panel: React.FC<{ o: number; x: number; y: number; w: number; children: React.ReactNode }> = ({ o, x, y, w, children }) => o <= 0.01 ? null : (
  <div style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `scale(${0.92 + 0.08 * o})`, transformOrigin: "0 0", background: "rgba(22,18,14,0.82)", borderRadius: 26, padding: "26px 34px", border: "4px solid #ffd228", boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>{children}</div>
);
const txt = (s: number, c = "#fff"): React.CSSProperties => ({ fontFamily, fontWeight: 800, fontSize: s, color: c, lineHeight: 1.15 });
const InfoSains: React.FC<{ f: number }> = ({ f }) => {
  const L = lineAt(f);
  const fade = (a: number, b: number) => (f < a || f >= b ? 0 : Math.min(clamp01((f - a) / 8), clamp01((b - f) / 8)));
  const items: React.ReactNode[] = [];
  // lower-third Dika
  items.push(<Panel key="dika" o={fade(wf(16, 0), ls(17))} x={80} y={700} w={560}><div style={txt(48)}>DIKA</div><div style={txt(30, "#ffd228")}>23 tahun · 80.000 pengikut</div></Panel>);
  // jarak gunung
  items.push(<Panel key="km" o={fade(ls(57), ls(58) + 20)} x={1200} y={160} w={560}><div style={txt(30, "#ffd228")}>JARAK KE PUNCAK</div><div style={txt(72)}>± belasan km</div><div style={txt(28, "#d8d0c0")}>hujannya tak terlihat dari kampung</div></Panel>);
  items.push(<Panel key="dam" o={fade(wf(59, 4), ls(61))} x={1200} y={160} w={560}><div style={txt(30, "#ffd228")}>BENDUNGAN ALAMI</div><div style={txt(40)}>tanah longsor menyumbat sungai</div><div style={txt(28, "#d8d0c0")}>{L >= 60 ? "air tertahan di hulu → sungai di kampung surut" : "longsoran tebing akibat hujan deras"}</div></Panel>);
  items.push(<Panel key="bandang" o={fade(ls(64), ls(65))} x={560} y={150} w={800}><div style={{ ...txt(92, "#ffd228"), textAlign: "center" }}>BANJIR BANDANG</div><div style={{ ...txt(34), textAlign: "center" }}>air + lumpur + batu + kayu · datang dalam hitungan menit</div></Panel>);
  // arus 15 cm & 30 cm
  const k15 = fade(ls(65), ls(67)), k30 = fade(ls(66), ls(67));
  items.push(<Panel key="arus" o={k15} x={1160} y={150} w={620}>
    <div style={txt(30, "#ffd228")}>ARUS DERAS SETINGGI…</div>
    <div style={{ display: "flex", gap: 28, alignItems: "flex-end", marginTop: 16 }}>
      <div style={{ textAlign: "center" }}><svg width="200" height="200" viewBox="0 0 200 200"><rect x="0" y="160" width="200" height="40" fill="#8a6a42" /><path d="M0 160 Q 50 150 100 160 T 200 160" stroke="#efe6d2" strokeWidth="6" fill="none" /><g transform={`rotate(${-35 * clamp01((f - ls(65) - 10) / 20)} 100 160)`}><circle cx="100" cy="40" r="18" fill="#f2c9a0" /><rect x="88" y="60" width="24" height="60" rx="10" fill="#e8742a" /><rect x="88" y="116" width="10" height="44" fill="#4a5240" /><rect x="102" y="116" width="10" height="44" fill="#4a5240" /></g></svg><div style={txt(44)}>15 cm</div><div style={txt(26, "#d8d0c0")}>orang dewasa jatuh</div></div>
      <div style={{ textAlign: "center", opacity: k30 }}><svg width="240" height="200" viewBox="0 0 240 200"><rect x="0" y="130" width="240" height="70" fill="#8a6a42" /><g transform={`translate(${30 * clamp01((f - ls(66) - 10) / 30)},${-10 * clamp01((f - ls(66) - 10) / 30)}) rotate(${-8 * clamp01((f - ls(66) - 10) / 30)} 120 130)`}><rect x="40" y="96" width="160" height="40" rx="12" fill="#3a6ea8" /><rect x="70" y="72" width="96" height="34" rx="10" fill="#5a8ec8" /><circle cx="78" cy="138" r="16" fill="#1c1b22" /><circle cx="162" cy="138" r="16" fill="#1c1b22" /></g><path d="M0 130 Q 60 118 120 130 T 240 130" stroke="#efe6d2" strokeWidth="6" fill="none" /></svg><div style={txt(44)}>30 cm</div><div style={txt(26, "#d8d0c0")}>mobil kecil hanyut</div></div>
    </div>
    <div style={{ ...txt(20, "#a8a090"), marginTop: 10 }}>Sumber: National Weather Service (AS)</div>
  </Panel>);
  // empat tanda
  const tanda: [string, number][] = [["Air mendadak keruh / cokelat", wf(67, 4)], ["Ranting & kayu hanyut", wf(67, 6)], ["Gemuruh dari hulu", wf(67, 8)], ["Sungai tiba-tiba SURUT", wf(68, 4)]];
  items.push(<Panel key="tanda" o={fade(ls(67), ls(69))} x={1140} y={140} w={660}>
    <div style={txt(30, "#ffd228")}>4 TANDA BANJIR BANDANG</div>
    {tanda.map(([s, t0], i) => { const on = clamp01((f - t0 + 4) / 8); return <div key={i} style={{ ...txt(i === 3 ? 40 : 36, i === 3 ? "#ffd228" : "#fff"), marginTop: 14, opacity: 0.15 + 0.85 * on, transform: `translateX(${(1 - on) * 20}px)` }}>{i + 1}. {s}</div>; })}
  </Panel>);
  items.push(<Panel key="naik" o={fade(wf(69, 7), ls(70))} x={1240} y={170} w={520}><div style={txt(64, "#ffd228")}>NAIK KE TEMPAT TINGGI</div><div style={txt(30)}>jangan mendekati sungai</div></Panel>);
  items.push(<Panel key="ukur" o={fade(wf(70, 5), ls(72))} x={1240} y={170} w={520}><div style={txt(30, "#ffd228")}>BAMBU = ALAT UKUR</div><div style={txt(44)}>1 garis = 1 jengkal ± 20 cm</div><div style={txt(28, "#d8d0c0")}>air turun = ada yang tertahan di hulu</div></Panel>);
  return <>{items}</>;
};

export const SungaiBambu: React.FC<{ withAudio?: boolean; uji?: string }> = ({ withAudio = true, uji = "" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={SB_W} height={SB_H} shadows camera={{ fov: 34, near: 0.05, far: 1200, position: [2, 3.4, 12] }} gl={{ antialias: false }}>
        <Adegan f={f} uji={uji} />
      </ThreeCanvas>
      <InfoSains f={f} />
      <KartuBab f={f} />
      {!uji.includes("nosub") && <SubtitleBawah f={f} />}
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(SB_AUDIO)} />}
    </AbsoluteFill>
  );
};

/** thumbnail 1280×720: momen Dika memeluk bambu saat air bah datang */
export const ThumbSungaiBambu: React.FC = () => {
  const f = ls(1) + 20;  // pembuka: banjir sepinggang, Dika memeluk bambu (tanpa semburan puing di depan wajah)
  return (
    <AbsoluteFill style={{ background: "#2a2a2a" }}>
      <ThreeCanvas width={1280} height={720} shadows camera={{ fov: 34, near: 0.05, far: 1200, position: [2, 3.4, 12] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 40, top: 40, width: 640 }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 92, lineHeight: 1.0, color: "#ffd228", WebkitTextStroke: "10px #16110c", paintOrder: "stroke fill" }}>SUNGAI SURUT?</div>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 72, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "9px #16110c", paintOrder: "stroke fill", marginTop: 12 }}>LARI!</div>
      </div>
    </AbsoluteFill>
  );
};
void rnd; void HANYUT; void Pohon;

/** lembar kontak QA: frame tengah kalimat terpilih (satu render, urutan gambar) */
const QA_LINES = [0, 2, 3, 5, 6, 7, 9, 11, 12, 14, 16, 19, 22, 24, 25, 27, 29, 31, 34, 38, 39, 40, 42, 44, 48, 49, 50, 51, 53, 54, 55, 57, 59, 60, 63, 64, 65, 67, 70, 72, 74, 75, 79, 80];
export const SB_PICKS = QA_LINES.map((i) => Math.round((ls(i) + ls(i + 1)) / 2));
export const PratinjauSungaiBambu: React.FC = () => {
  const i = useCurrentFrame();
  return <Sequence from={i - SB_PICKS[i]} durationInFrames={SB_FRAMES} layout="none"><SungaiBambu withAudio={false} /></Sequence>;
};
