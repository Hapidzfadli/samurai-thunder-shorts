/* ================================================================== */
/* Dunia 3D 60 fps "ROKET REL 1.017 KM/JAM" (Col. John Paul Stapp)    */
/* Standar penuh Hybrid PBR + Kit CC0 + 6 GLB Beranimasi Keyframe:    */
/*  - Tanah gurun/beton/aspal/kayu/ubin 4-peta PBR Poly Haven         */
/*  - Langit 360° HDRI nyata (`hdriBackground: true`) + InstancedKit  */
/*  - 6 GLB mekanis beranimasi keyframe + NormalCar1 + Lab + Kota CC0  */
/*  - 20 kamera terpotong rapi + Steadicam + Tremor + Bokeh DoF       */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import {
  Rig,
  addSteadicamBreathing,
  addTremor,
  evaluateCamShots,
} from "../../camera";
import type { Cam, CamKey } from "../../camera";
import {
  AnimatedGlb,
  CinePost,
  ComicVfx,
  DebrisBurst,
  DustBurst,
  HeadlightRig,
  ImpactBurst,
  InstancedKit,
  KitAsset,
  KitProvider,
  RainStreaks,
  ScreenCallout,
  SparkStream,
  SteamWipe,
  clamp01,
  e01,
  lerp,
  progOf,
  t30,
  toSec,
  useGlbScene,
} from "../../engine";
import type { HdriMood, KitInstance, SceneSpan, TimingLine, Vec3 } from "../../engine";
import {
  BASE_FRONT,
  BASE_SIDE_L,
  BASE_SIDE_R,
  CARD,
  RetroCard,
  RetroInHand,
  act,
  bodyAt,
  faceAt,
  kf,
  lipSync,
  mixPose,
  phaseOf,
  runSide,
  walkSide,
  type BodyOpts,
  type FaceOpts,
  type PP,
  type RetroParams,
  type Wd,
} from "../../characters";
import { pbrMat, usePbrTextures } from "../../style";
import { KRU, MIRA, RIVAL, STAPP, TOKO_LAB } from "./cast";
import {
  ClipboardProp,
  FlyingHatProp,
  HelmetProp,
  PapanTeks3D,
  ROKET_ANIM_ASSETS,
  RocketFlamePlume,
  SignalFlagProp,
  ThreeSeatbeltOverlay,
  WaterBrakeSplash3D,
  WrenchProp,
  XRayHarnessCutaway,
  XRayWaterScoopMacro,
} from "./props";
import timing from "./data/timing.json";

export const ROKET_REL_FPS = timing.fps; // 60 fps
export const ROKET_REL_FRAMES = timing.total;

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES = timing.lines as TimingLine[];

const prog = (f: number, name: string) => progOf(SCENES, f, name);
const lineSpan = (scene: string, idx: number): [number, number] => {
  const ln = LINES.find((l) => l.scene === scene && l.idx === idx);
  return ln ? [ln.from, ln.to] : [0, 0];
};

const L01_0 = lineSpan("s01_hook", 0)[0];
const L01_1 = lineSpan("s01_hook", 1)[0];
const L02_0 = SCENES.s02_tantangan.from;
const L02_1 = lineSpan("s02_tantangan", 1)[0];
const L03_0 = SCENES.s03_boneka.from;
const L03_1 = lineSpan("s03_boneka", 1)[0];
const L04_0 = SCENES.s04_uji1.from;
const L04_1 = lineSpan("s04_uji1", 1)[0];
const L05_0 = SCENES.s05_uji2.from;
const L05_1 = lineSpan("s05_uji2", 1)[0];
const L06_0 = SCENES.s06_uji3.from;
const L06_1 = lineSpan("s06_uji3", 1)[0];
const L07_0 = SCENES.s07_analogi.from;
const L07_1 = lineSpan("s07_analogi", 1)[0];
const L08_0 = SCENES.s08_fisika.from;
const L08_1 = lineSpan("s08_fisika", 1)[0];
const L09_0 = SCENES.s09_selamat.from;
const L09_1 = lineSpan("s09_selamat", 1)[0];
const L10_0 = SCENES.s10_sabuk.from;
const L10_1 = lineSpan("s10_sabuk", 1)[0];

const CARD_PBR = {
  ...CARD,
  faceCam: true,
  tint: "#fffdf8",
  shade: "#b8b4cc",
  rim: "#ffe4a8",
  lightSide: 1,
  contactShadow: true,
};

/** Jendela SteamWipe bersih: aktif hanya pada [center-halfWin, center+halfWin] */
const wipeWindow = (f: number, center: number, halfWin = 9) => {
  const u = (f - (center - halfWin)) / (halfWin * 2);
  return u > 0.001 && u < 0.999 ? u : 0;
};

/** Penghalusan temporal kernel 1-2-1 untuk aksi retroMotion 30 fps di dunia 60 fps (`rules/character-action.md §3b`) */
function smoothPose(fn: (t30Val: number) => PP, t30Val: number): PP {
  const d = 0.5;
  const pm = fn(Math.max(0, t30Val - d));
  const pc = fn(t30Val);
  const pp = fn(t30Val + d);
  return mixPose(mixPose(pm, pp, 0.5), pc, 0.5);
}

const lineWords = (scene: string, idx: number): Wd[] => {
  const ln = LINES.find((l) => l.scene === scene && l.idx === idx);
  if (!ln?.words) return [];
  return ln.words.map((w) => ({ w: w.w, s: w.from / ROKET_REL_FPS, e: w.to / ROKET_REL_FPS }));
};

const DIALOGUE_WORDS = {
  rivalChallenge: lineWords("s02_tantangan", 1),
  miraUji1: lineWords("s04_uji1", 0),
  miraUji3: lineWords("s06_uji3", 0),
  rivalCallback: lineWords("s10_sabuk", 1),
};

function mergeLife(
  who: RetroParams,
  f: number,
  fo: FaceOpts,
  bo: BodyOpts,
  extra: Partial<RetroParams> = {},
): RetroParams {
  const body = bodyAt(f, { fps: ROKET_REL_FPS, ...bo });
  const face = faceAt(f, { fps: ROKET_REL_FPS, ...fo });
  const { headTilt: exTilt, squash: exSquash, ...restExtra } = extra;
  return {
    ...who,
    ...body,
    ...face,
    headTilt: (body.headTilt ?? 0) + (face.headTilt ?? 0) + (exTilt ?? 0),
    squash: (body.squash ?? 0) + (face.squash ?? 0) + (exSquash ?? 0),
    ...restExtra,
  };
}

/** Hitung posisi kereta roket X di setiap babak agar koreografi sinkron penuh */
function getSledX(f: number): number {
  if (f < L01_1) {
    // s01_0: diam diguncang di launchpad X=2.2 sampai 65% baris 1 -> lalu mulai meluncur!
    const launch = e01((f - L01_0 - (L01_1 - L01_0) * 0.65) / Math.max(1, (L01_1 - L01_0) * 0.35));
    return lerp(2.2, 8.5, launch);
  }
  if (f < L02_0) {
    // s01_1: melesat cepat masuk ke zona palung rem air X=18 -> 124
    const p = (f - L01_1) / Math.max(1, L02_0 - L01_1);
    return lerp(18.0, 126.0, e01(p));
  }
  if (f < L04_0) {
    // s02..s03: diparkir di area perakitan X = 31.6 agar sabuk X-Ray dipasang
    return 31.6;
  }
  if (f < L05_0) {
    // s04 (12G, 3 roket): diam di 48.0 -> melesat menembus gerbang palang ke 78.0
    const p = clamp01((f - (L04_0 + 48)) / Math.max(1, L05_0 - (L04_0 + 48)));
    return lerp(48.0, 82.0, e01(p));
  }
  if (f < L06_0) {
    // s05 (25G badai debu, 6 roket): melaju kencang melewati X=85 -> 112
    const p = clamp01((f - L05_0) / Math.max(1, L06_0 - L05_0));
    return lerp(84.0, 114.0, p);
  }
  if (f < L07_0) {
    // s06_0 (9 roket, 1017 km/j) melesat X=102 -> 128; s06_1 menghantam palung air 128 -> 142 lalu berhenti mendadak!
    if (f < L06_1) {
      const p = clamp01((f - (L06_0 + 28)) / Math.max(1, L06_1 - (L06_0 + 28)));
      return lerp(96.0, 127.5, p * p);
    }
    const pBrake = clamp01((f - L06_1) / Math.max(1, (L07_0 - L06_1) * 0.62));
    return lerp(127.5, 141.5, 1 - Math.pow(1 - pBrake, 3));
  }
  if (f < L09_0) {
    // s08_fisika: berada di tengah palung air X=138.0 untuk macro X-Ray bilah rem
    return 138.0;
  }
  // s09..s10: kereta berhenti tepat di depan Finish Arch X=154.0 agar pilar tidak menutup kamera!
  return 154.0;
}

/* ------------------------------------------------------------------ 20 Kamera Terpotong Rapi Mengikuti Narasi */
function getCamAt(f: number): Cam {
  const sx = getSledX(f);
  const cuts = [
    L01_1, L02_0, L02_1, L03_0, L03_1,
    L04_0, L04_1, L05_0, L05_1, L06_0, L06_1,
    L07_0, L07_1, L08_0, L08_1, L09_0, L09_1,
    L10_0, L10_1,
  ];

  // Lokasi kamera setiap baris narasi (roll=0, FOV 40-46, horizontal half-width = 0.227*D)
  const s1_x = sx;
  const s4_x = f < L05_0 ? sx : 78;
  const s5_x = sx;
  const s6_x = sx;

  const keys: CamKey[] = [
    // #01 s01_hook[0]: Hero Stapp mengikat diri di kereta roket + Mira tarik tuas & 9 roket!
    [L01_0, 2.65, 1.65, 7.65, 2.05, 1.12, -0.45, 46],
    [L01_1 - 1, 2.95, 1.62, 7.55, 2.25, 1.12, -0.45, 45],

    // #02 s01_hook[1]: Tracking rendah dari belakang-samping 3/4 menampilkan seluruh semburan 9 api roket
    [L01_1, s1_x - 2.35, 1.48, 6.85, s1_x - 0.55, 0.98, 0.0, 46],
    [L02_0 - 1, s1_x - 2.15, 1.44, 6.65, s1_x - 0.50, 0.98, 0.0, 45],

    // #03 s02_tantangan[0]: Bunker + rel X=22..25 — Stapp menginspeksi rel & Rival melangkah skeptis ("18 G")
    [L02_0, 22.8, 1.44, 5.15, 22.9, 1.18, 0.95, 44],
    [L02_1 - 1, 23.2, 1.42, 4.95, 23.1, 1.18, 0.95, 43],

    // #04 s02_tantangan[1]: Cut Crash Dummy Rig di X=24.6 hancur terpental di udara + Rival terkejut penuh!
    [L02_1, 24.45, 1.55, 6.25, 24.55, 1.12, 0.15, 46],
    [L03_0 - 1, 24.65, 1.52, 6.05, 24.65, 1.12, 0.15, 45],

    // #05 s03_boneka[0]: Stapp di samping Sonic Wind X=31.6 memamerkan sabuk 9-tali rancangan sendiri
    [L03_0, 31.15, 1.52, 5.75, 31.05, 1.16, 0.1, 45],
    [L03_1 - 1, 31.35, 1.50, 5.55, 31.15, 1.16, 0.1, 44],

    // #06 s03_boneka[1]: Close-up X-Ray sabuk 9 tali menyebar gaya ke bahu, dada & pinggul Stapp
    [L03_1, 32.15, 1.46, 3.95, 32.18, 1.12, 0.22, 42],
    [L04_0 - 1, 32.25, 1.44, 3.75, 32.18, 1.14, 0.22, 41],

    // #07 s04_uji1[0]: Uji 1 (12 G) — Stapp lompat masuk, 3 roket menyala + Mira + blast_gate turun!
    [L04_0, 48.65, 1.62, 7.75, 48.75, 1.14, -0.30, 46],
    [L04_1 - 1, 49.25, 1.56, 7.55, 49.05, 1.14, -0.25, 45],

    // #08 s04_uji1[1]: Tracking belakang-samping kereta 3 roket menyala melesat + kru lambaikan bendera
    [L04_1, s4_x - 2.15, 1.45, 6.65, s4_x - 0.50, 1.02, 0.0, 46],
    [L05_0 - 1, s4_x - 1.95, 1.42, 6.45, s4_x - 0.45, 1.02, 0.0, 45],

    // #09 s05_uji2[0]: Uji 2 Badai Debu (25 G) — sudut dramatis miring rendah saat helm retak & topi Rival terbang!
    [L05_0, s5_x + 3.5, 1.24, 4.65, s5_x + 0.3, 1.04, 0.15, 44],
    [L05_1 - 1, s5_x + 3.1, 1.22, 4.45, s5_x + 0.2, 1.06, 0.15, 43],

    // #10 s05_uji2[1]: Tight hero shot ke Stapp dalam kokpit bertahan utuh di balik sabuk 9 tali
    [L05_1, s5_x + 2.2, 1.42, 3.85, s5_x + 0.45, 1.14, 0.0, 42],
    [L06_0 - 1, s5_x + 1.9, 1.40, 3.65, s5_x + 0.45, 1.14, 0.0, 41],

    // #11 s06_uji3[0]: Uji Puncak 9 roket full burn (1.017 km/j) menampakkan penuh 9 semburan roket!
    [L06_0, s6_x - 2.45, 1.44, 6.95, s6_x - 0.65, 1.02, 0.0, 46],
    [L06_1 - 1, s6_x - 2.25, 1.40, 6.75, s6_x - 0.60, 1.02, 0.0, 45],

    // #12 s06_uji3[1]: Tracking sled menghantam Palung Rem Air -> semburan air raksasa + recoil!
    [L06_1, s6_x + 2.8, 1.52, 5.85, s6_x + 0.15, 1.05, 0.0, 45],
    [L07_0 - 1, s6_x + 2.2, 1.48, 5.45, s6_x + 0.05, 1.08, 0.0, 44],

    // #13 s07_analogi[0]: Studio Terang X=210 — TOKO_LAB lengkap di kiri menunjuk dua telur uji!
    [L07_0, 209.62, 1.62, 5.45, 209.62, 1.32, -0.35, 46],
    [L07_1 - 1, 209.68, 1.60, 5.25, 209.66, 1.34, -0.35, 45],

    // #14 s07_analogi[1]: Close-up pendulum kembar meja uji -> kiri pecah belah, kanan dibungkus jaring memantul utuh!
    [L07_1, 210.05, 1.58, 3.95, 210.05, 1.44, -0.45, 44],
    [L08_0 - 1, 210.05, 1.56, 3.75, 210.05, 1.44, -0.45, 43],

    // #15 s08_fisika[0]: Macro X-Ray kolong Sonic Wind di palung air (bilah rem besi 3,5 ton)
    [L08_0, 139.6, 0.44, 2.75, 138.0, 0.28, 0.0, 40],
    [L08_1 - 1, 139.2, 0.46, 2.60, 138.0, 0.30, 0.0, 39],

    // #16 s08_fisika[1]: Kamera naik menyusuri X-Ray sabuk 9 tali di dada & bahu Stapp di kokpit
    [L08_1, 138.55, 1.38, 3.35, 138.58, 1.08, 0.22, 41],
    [L09_0 - 1, 138.75, 1.40, 3.15, 138.58, 1.10, 0.22, 40],

    // #17 s09_selamat[0]: Asap menipis -> Stapp melompat turun sendiri di tengah frame!
    [L09_0, 154.65, 1.56, 5.85, 154.85, 1.18, 0.45, 45],
    [L09_1 - 1, 155.05, 1.54, 5.65, 155.05, 1.18, 0.45, 44],

    // #18 s09_selamat[1]: Hero shot Stapp merayakan rekor Manusia Tercepat di Bumi dikelilingi kru & konfeti!
    [L09_1, 158.0, 1.56, 5.55, 157.9, 1.24, 0.25, 44],
    [L10_0 - 1, 158.3, 1.56, 5.25, 157.9, 1.26, 0.25, 43],

    // #19 s10_sabuk[0]: Lapangan mobil uji 1954 (X=167.2) + papan "SABUK PENGAMAN WAJIB"
    [L10_0, 166.6, 1.58, 5.25, 167.1, 1.18, -0.35, 44],
    [L10_1 - 1, 167.3, 1.54, 4.95, 167.1, 1.18, -0.35, 43],

    // #20 s10_sabuk[1]: Callback komedi — Insinyur penolak panik melompat masuk & memakai 3 sabuk sekaligus!
    [L10_1, 167.5, 1.48, 4.15, 167.2, 1.12, 0.0, 42],
    [ROKET_REL_FRAMES - 1, 167.1, 1.44, 3.85, 167.2, 1.14, 0.0, 41],
  ];

  let c = evaluateCamShots(keys, f, ROKET_REL_FRAMES, cuts, 10);
  c = addSteadicamBreathing(c, t30(f));
  c = addTremor(c, f, L01_0 + 40, L02_0 - 8, { amp: 0.022, freqX: 0.9, freqY: 1.1 });
  c = addTremor(c, f, L02_1 + 18, L02_1 + 52, { amp: 0.028, freqX: 1.0, freqY: 1.2, decay: true });
  c = addTremor(c, f, L04_1, L05_0 - 10, { amp: 0.018, freqX: 0.95, freqY: 1.1 });
  c = addTremor(c, f, L05_0 + 25, L06_0 - 10, { amp: 0.028, freqX: 1.05, freqY: 1.2 });
  c = addTremor(c, f, L06_0 + 25, L07_0 - 6, { amp: 0.036, freqX: 1.15, freqY: 1.3 });
  return c;
}

/* ------------------------------------------------------------------ Tur 12 Sudut Dunia 360° Blender & 7 Aset Animasi */
export const TUR_DUNIA_PICKS: CamKey[] = [
  [0,  -4.8, 2.8,  7.5,   2.5, 1.4, -2.5, 48],  // #01 Launchpad + Hanggar + Bunker + Launch Tower
  [1,   4.8, 1.5,  3.8,   2.2, 0.9,  0.0, 44],  // #02 Hero Sonic Wind Sled + 9 Roket + Sign
  [2,   8.8, 1.9,  1.4,   5.8, 1.35, -3.5, 46], // #03 Bunker observasi berlubang Boolean + Konsole Tuas
  [3,  25.2, 1.6,  4.4,  24.5, 1.0,  0.0, 44],  // #04 Rel gurun + Crash Dummy Rig & Mesa latar
  [4,  49.2, 2.0,  4.8,  50.6, 1.2, -1.0, 45],  // #05 Blast Gate & Palang Garis + Kaktus CC0
  [5, 126.0, 2.4,  5.2, 134.0, 0.5,  0.0, 46],  // #06 Palung Rem Air nyata di antara rel + Bukit Merah
  [6, 152.5, 2.2,  6.5, 157.5, 1.5, -2.0, 46],  // #07 Gerbang Arch Finish & Tenda Medis Lapangan
  [7, 165.0, 1.8,  5.4, 167.2, 1.1, -1.2, 44],  // #08 Lapangan Mobil Coupe 1954 + Papan Sabuk Wajib
  [8,  16.0, 3.6, -9.5,   4.0, 1.5,  4.0, 50],  // #09 Orbit 180° memandang ke Selatan (tanpa ruang kosong!)
  [9,  75.0, 9.5, 14.0,  75.0, 1.0, -2.0, 48],  // #10 Aerial drone koridor rel 180 m + pegunungan
  [10, 210.0, 1.8, 3.6, 210.0, 1.1, -0.5, 44],  // #11 Studio Terang Terisolasi + Meja Telur Pendulum
  [11, 139.6, 0.56, 2.55, 138.0, 0.30, 0.0, 42], // #12 Macro kolong Sled (bilah rem air turun ke palung)
];

const SceneDokterRoket3D: React.FC<{ f: number; turCam?: Cam }> = ({ f, turCam }) => {
  const sec = toSec(f, ROKET_REL_FPS);
  const cam = useMemo(() => turCam ?? getCamAt(f), [f, turCam]);
  const worldGlb = useGlbScene("models/roket_rel_world.glb");

  const sledX = turCam ? (f === 11 ? 138.0 : 2.2) : getSledX(f);
  const inStudio = turCam ? turCam.pos[0] > 195 : f >= L07_0 && f < L08_0;
  const inMacro = turCam ? f === 11 : f >= L08_0 && f < L09_0;
  const nearX = cam.look[0];

  // Frame animasi deterministik untuk 7 GLB Blender (60 fps)
  // Sonic Wind Sled: f 0..58 siklus mesin/jarum; f 60..118 bilah rem menghujam ke air!
  const sledAnimFrame = useMemo(() => {
    if (turCam) return turCam.pos[0] > 130 ? 96 : 24;
    if (f >= L06_1 && f < L07_0) {
      const t = clamp01((f - L06_1) / 36);
      return Math.round(62 + t * 48);
    }
    if (f >= L08_0 && f < L09_0) {
      // Macro s08: animasikan bilah rem menghujam & bertahan bergetar
      return Math.round(70 + Math.min(44, (f - L08_0) * 0.45));
    }
    if (f >= L09_0) return 118;
    return f % 56;
  }, [f, turCam]);

  // Gerak pitch badan Stapp di dalam kokpit
  const sledRunPitch = useMemo(() => {
    if (f < L01_1) return lerp(-2, -16, clamp01((f - 70) / 80));
    if (f < L02_0) return -18;
    if (f >= L04_0 && f < L05_0) return lerp(4, -14, clamp01((f - (L04_0 + 48)) / 36));
    if (f >= L05_0 && f < L06_0) return -16;
    if (f >= L06_0 && f < L06_1) return -20; // akselerasi 1017 km/j menempel ke sandaran!
    if (f >= L06_1 && f < L07_0) {
      // Rem palung air 46G -> tersentak keras ke depan lalu memantul!
      const b = clamp01((f - L06_1) / 28);
      const bounce = clamp01((f - (L06_1 + 28)) / 32);
      return lerp(lerp(-18, 34, e01(b)), 12, e01(bounce));
    }
    return 4;
  }, [f]);

  // Jumlah roket aktif & kekuatan api
  const rocketCount: 0 | 3 | 6 | 9 = useMemo(() => {
    if (turCam) return f === 1 ? 3 : 0;
    if (f < L01_1) return f > 72 ? 9 : 3;
    if (f < L02_0) return 9;
    if (f >= L04_0 + 28 && f < L05_0) return 3;
    if (f >= L05_0 && f < L06_0) return 6;
    if (f >= L06_0 && f < L06_1 + 14) return 9;
    return 0;
  }, [f, turCam]);

  const hdriMood: HdriMood = inStudio
    ? "studio"
    : f >= L06_0 && f < L07_0
    ? "senja"
    : f >= L05_0 && f < L06_0
    ? "mendung"
    : f >= L04_0 && f < L05_0
    ? "siang"
    : "senja";

  const keyColor = inStudio
    ? "#ffffff"
    : f >= L06_0 && f < L07_0
    ? "#fed7aa"
    : f >= L05_0 && f < L06_0
    ? "#fdba74"
    : "#fff2dc";

  const keyIntensity = inStudio ? 2.1 : f >= L06_0 && f < L07_0 ? 1.55 : f >= L05_0 && f < L06_0 ? 1.40 : 2.05;
  const fillIntensity = inStudio ? 1.05 : f >= L05_0 && f < L07_0 ? 0.52 : 0.72;
  const bounceColor = inStudio ? "#bae6fd" : "#d97706";

  // Tekstur PBR 4-peta Poly Haven untuk tanah gurun, beton launchpad, aspal finish, lantai & meja studio
  const desertTex = usePbrTextures("textures/pbr/gravel_soil", { repeat: [65, 30] });
  const concreteTex = usePbrTextures("textures/pbr/concrete", { repeat: [8, 4] });
  const asphaltTex = usePbrTextures("textures/pbr/asphalt", { repeat: [10, 5] });
  const tileTex = usePbrTextures("textures/pbr/tiles_kitchen", { repeat: [8, 6], hasAo: false });
  const woodTex = usePbrTextures("textures/pbr/wood_planks", { repeat: [3, 1] });

  const desertMat = useMemo(
    () =>
      pbrMat({
        color: "#eab687",
        map: desertTex.map,
        normalMap: desertTex.normalMap,
        roughnessMap: desertTex.roughnessMap,
        aoMap: desertTex.aoMap,
        aoChannel: 0,
        rough: 0.94,
        metal: 0.02,
      }),
    [desertTex.map, desertTex.normalMap, desertTex.roughnessMap, desertTex.aoMap],
  );
  const concreteMat = useMemo(
    () =>
      pbrMat({
        color: "#cbd5e1",
        map: concreteTex.map,
        normalMap: concreteTex.normalMap,
        roughnessMap: concreteTex.roughnessMap,
        aoMap: concreteTex.aoMap,
        aoChannel: 0,
        rough: 0.88,
        metal: 0.04,
      }),
    [concreteTex.map, concreteTex.normalMap, concreteTex.roughnessMap, concreteTex.aoMap],
  );
  const asphaltMat = useMemo(
    () =>
      pbrMat({
        map: asphaltTex.map,
        normalMap: asphaltTex.normalMap,
        roughnessMap: asphaltTex.roughnessMap,
        aoMap: asphaltTex.aoMap,
        aoChannel: 0,
        rough: 0.90,
        metal: 0.06,
      }),
    [asphaltTex.map, asphaltTex.normalMap, asphaltTex.roughnessMap, asphaltTex.aoMap],
  );
  const tileMat = useMemo(
    () =>
      pbrMat({
        map: tileTex.map,
        normalMap: tileTex.normalMap,
        roughnessMap: tileTex.roughnessMap,
        rough: 0.45,
        metal: 0.05,
      }),
    [tileTex.map, tileTex.normalMap, tileTex.roughnessMap],
  );
  const woodMat = useMemo(
    () =>
      pbrMat({
        map: woodTex.map,
        normalMap: woodTex.normalMap,
        roughnessMap: woodTex.roughnessMap,
        aoMap: woodTex.aoMap,
        aoChannel: 0,
        rough: 0.65,
        metal: 0.05,
      }),
    [woodTex.map, woodTex.normalMap, woodTex.roughnessMap, woodTex.aoMap],
  );

  // Tata letak InstancedKit deterministik (Rel 198m + Tebing/Batu/Prop Blendkit PBR + Flora CC0 360°)
  const {
    trackInstances,
    cliffInstances,
    boulderInstances,
    clusterInstances,
    oilBarrelInstances,
    metalBarrierInstances,
    cactusInstances,
    deadTreeInstances,
    bushInstances,
    grassInstances,
    barrierInstances,
    lampInstances,
    bollardInstances,
  } = useMemo(() => {
    const h = (i: number, m = 1) => {
      const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return (s - Math.floor(s)) * m;
    };

    const tracks: KitInstance[] = [];
    for (let x = -9; x <= 153; x += 18) {
      tracks.push({ position: [x, 0, 0] });
    }

    const cliffs: KitInstance[] = [];
    const boulders: KitInstance[] = [];
    const clusters: KitInstance[] = [];
    // Cincin tebing batu pasir Blendkit 360° Utara (-Z) & Selatan (+Z)
    for (let i = 0, mx = -36; mx <= 186; mx += 14, i++) {
      cliffs.push({
        position: [mx + h(i, 4) - 2, -0.35, -27 - h(i + 10, 16)],
        rotation: [0, (h(i + 20, 1) - 0.5) * 0.65, 0],
        scale: 2.1 + h(i + 30, 1.35),
      });
      boulders.push({
        position: [mx + 6 + h(i + 40, 4) - 2, -0.25, -40 - h(i + 50, 14)],
        rotation: [0, h(i + 60, Math.PI * 2), 0],
        scale: 2.8 + h(i + 70, 1.8),
      });
      // Punggung tebing & boulder Selatan (+Z) agar Tur Orbit 180° tanpa ruang kosong
      cliffs.push({
        position: [mx + h(i + 80, 5) - 2.5, -0.35, 25 + h(i + 90, 18)],
        rotation: [0, Math.PI + (h(i + 100, 1) - 0.5) * 0.65, 0],
        scale: 2.0 + h(i + 110, 1.3),
      });
      if (i % 2 === 0) {
        boulders.push({
          position: [mx + 5, -0.25, 38 + h(i + 120, 12)],
          rotation: [0, h(i + 130, Math.PI * 2), 0],
          scale: 2.6 + h(i + 140, 1.5),
        });
      }
    }
    // Penutup horizon Barat (-X) & Timur (+X sebelum Studio X=210)
    for (let i = 0, mz = -46; mz <= 46; mz += 13, i++) {
      cliffs.push({
        position: [-46 - h(i + 200, 8), -0.35, mz],
        rotation: [0, Math.PI / 2 + (h(i + 210, 1) - 0.5) * 0.5, 0],
        scale: 2.2 + h(i + 220, 1.2),
      });
      cliffs.push({
        position: [185 + h(i + 230, 6), -0.35, mz],
        rotation: [0, -Math.PI / 2 + (h(i + 240, 1) - 0.5) * 0.5, 0],
        scale: 2.2 + h(i + 250, 1.1),
      });
    }

    const cacti: KitInstance[] = [];
    const trees: KitInstance[] = [];
    const bushes: KitInstance[] = [];
    const grasses: KitInstance[] = [];

    for (let i = 0, x = -12; x <= 176; x += 9, i++) {
      const sideN = -(5.2 + h(i + 300, 9.5));
      const sideS = 10.8 + h(i + 350, 8.5);
      if (i % 2 === 0) {
        boulders.push({ position: [x + h(i + 400, 3), -0.05, sideN], rotation: [0, h(i + 410, Math.PI * 2), 0], scale: 0.95 + h(i + 420, 0.85) });
      } else {
        clusters.push({ position: [x + h(i + 430, 3), -0.02, sideS], rotation: [0, h(i + 440, Math.PI * 2), 0], scale: 1.05 + h(i + 450, 0.75) });
      }
      if (i % 3 === 1) {
        clusters.push({ position: [x + h(i + 460, 4), -0.02, -4.6 - h(i + 470, 5.5)], rotation: [0, h(i + 480, Math.PI * 2), 0], scale: 0.9 + h(i + 490, 0.65) });
      }

      if (x >= 10 && x <= 156) {
        cacti.push({ position: [x + h(i + 500, 4) - 2, 0, -4.0 - h(i + 510, 8.5)], rotation: [0, h(i + 520, Math.PI * 2), 0], scale: 1.55 + h(i + 530, 0.95) });
        if (i % 2 === 0) {
          cacti.push({ position: [x + 2.5, 0, 11.0 + h(i + 540, 7.0)], rotation: [0, h(i + 550, Math.PI * 2), 0], scale: 1.45 + h(i + 560, 0.85) });
        }
      }
      if (i % 3 === 0) {
        trees.push({ position: [x + h(i + 600, 4), 0, (i % 2 === 0 ? -1 : 1) * (11.5 + h(i + 610, 7.0))], rotation: [0, h(i + 620, Math.PI * 2), 0], scale: 0.78 + h(i + 630, 0.45) });
      }
      bushes.push({
        position: [x + 1.2, 0, i % 2 === 0 ? -(3.6 + h(i + 700, 6.5)) : 10.6 + h(i + 700, 6.5)],
        rotation: [0, h(i + 710, Math.PI * 2), 0],
        scale: 0.85 + h(i + 720, 0.65),
      });
      grasses.push({ position: [x + h(i + 800, 5) - 2.5, 0, -2.9 - h(i + 810, 5.5)], rotation: [0, h(i + 820, Math.PI * 2), 0], scale: 0.9 + h(i + 830, 0.5), seed: i * 17 + 3 });
      grasses.push({ position: [x + h(i + 840, 5) - 2.5, 0, 10.5 + h(i + 850, 5.5)], rotation: [0, h(i + 860, Math.PI * 2), 0], scale: 0.9 + h(i + 870, 0.5), seed: i * 29 + 7 });
    }

    const oilBarrels: KitInstance[] = [
      { position: [-6.4, 0.015, -3.1], rotation: [0, 0.4, 0] },
      { position: [-5.75, 0.015, -3.55], rotation: [0, 1.2, 0] },
      { position: [-6.35, 0.015, -3.95], rotation: [0, 2.1, 0] },
      { position: [11.8, 0.015, -3.4], rotation: [0, 0.7, 0] },
      { position: [12.45, 0.015, -3.1], rotation: [0, 1.9, 0] },
      { position: [20.2, 0.0, -2.9], rotation: [0, 0.3, 0] },
      { position: [20.8, 0.0, -3.3], rotation: [0, 2.4, 0] },
      { position: [48.2, 0.0, -2.5], rotation: [0, 0.9, 0] },
      { position: [150.2, 0.015, -2.8], rotation: [0, 1.5, 0] },
      { position: [164.6, 0.015, -3.1], rotation: [0, 0.5, 0] },
    ];

    const metalBarriers: KitInstance[] = [
      { position: [19.2, 0.0, -2.25] },
      { position: [21.8, 0.0, -2.25] },
      { position: [27.5, 0.0, -2.25] },
      { position: [159.8, 0.015, -3.8] },
      { position: [174.4, 0.015, -3.8] },
    ];

    const barriers: KitInstance[] = [
      { position: [-1.5, 0.015, -2.25] },
      { position: [8.8, 0.015, -2.25] },
      { position: [161.2, 0.015, -4.1] },
      { position: [173.4, 0.015, -4.1] },
    ];

    const lamps: KitInstance[] = [
      { position: [-2.2, 0.015, -2.6] },
      { position: [10.4, 0.015, -2.6] },
      { position: [21.0, 0, -2.6] },
      { position: [33.2, 0, -2.6] },
      { position: [152.2, 0.015, -2.8] },
      { position: [164.0, 0.015, -3.5] },
      { position: [172.0, 0.015, -3.5] },
    ];

    const bollards: KitInstance[] = [];
    for (const bx of [-5.2, -3.2, 11.2, 13.0, 152.0, 154.0, 160.2, 174.6, 176.4]) {
      bollards.push({ position: [bx, 0.015, -1.9] });
    }

    return {
      trackInstances: tracks,
      cliffInstances: cliffs,
      boulderInstances: boulders,
      clusterInstances: clusters,
      oilBarrelInstances: oilBarrels,
      metalBarrierInstances: metalBarriers,
      cactusInstances: cacti,
      deadTreeInstances: trees,
      bushInstances: bushes,
      grassInstances: grasses,
      barrierInstances: barriers,
      lampInstances: lamps,
      bollardInstances: bollards,
    };
  }, []);

  const carBounceY =
    f >= L10_1 ? Math.abs(Math.sin((f - L10_1) * 0.25)) * Math.exp(-(f - L10_1) * 0.05) * 0.09 : 0;

  // Aktifkan zona dekat kamera agar tetap cepat & hemat VRAM
  const nearLaunch = nearX < 20;
  const nearCrash = nearX >= 14 && nearX <= 42;
  const nearTrack = nearX >= 34 && nearX <= 148;
  const nearFinish = nearX >= 144 && nearX <= 185;

  // Posisi & pose Stapp saat beraksi di darat atau di dalam kereta
  const stappMounted = f < L02_0 || (f >= L03_1 && f < L04_0) || (f >= L04_0 + 26 && f < L07_0) || (f >= L08_1 && f < L09_0);
  const stappWorldPos: [number, number, number] = stappMounted
    ? [sledX + 0.58, 0.18, 0.22]
    : f < L03_0
    ? [21.6 + e01(clamp01((f - L02_0) / 90)) * 0.9, 0.05, 1.35]
    : f < L04_0
    ? [30.45, 0.05, 1.18]
    : f < L04_0 + 26
    ? [
        lerp(47.3, 48.58, e01(clamp01((f - L04_0) / 26))),
        0.05 + Math.sin(clamp01((f - L04_0) / 26) * Math.PI) * 0.72,
        lerp(1.15, 0.22, clamp01((f - L04_0) / 26)),
      ]
    : f < L09_1
    ? [
        lerp(154.58, 155.35, e01(clamp01((f - L09_0) / 108))),
        0.22 + Math.sin(clamp01((f - L09_0) / 108) * Math.PI) * 0.85,
        lerp(0.22, 1.30, clamp01((f - L09_0) / 108)),
      ]
    : [157.9, 0.05, 1.20];

  const stappPose = useMemo<RetroParams>(() => {
    if (stappMounted) {
      // Duduk menggenggam erat kokpit & sabuk 9-tali
      const isBraking = f >= L06_1 && f < L07_0;
      return mergeLife(
        STAPP,
        f,
        { seed: 11, moods: [[0, "kaget"]], hits: [[L01_0 + 40, "tilt", 0.6]] },
        { seed: 11, stances: [[0, "tegang"]], gestures: [] },
        {
          view: "sideR",
          pitch: sledRunPitch,
          legL: [86, -86],
          legR: [90, -90],
          armL: isBraking ? [78, 36] : [58, 52],
          armR: isBraking ? [82, 32] : [64, 48],
          expr: isBraking ? "meringis" : f >= L05_0 && f < L06_0 ? "kaget" : "datar",
          mouthOpen: isBraking || f >= L06_0 ? 0.85 : 0,
          mouth: undefined,
          sweat: f >= L05_0 && f < L07_0,
        },
      );
    }
    if (f < L03_0) {
      // Lari kecil inspeksi rel dengan kunci pas (`smoothPose` runSide!)
      const ph = phaseOf(Math.max(0, (f - L02_0) * 0.015), 1.85, true);
      return {
        ...STAPP,
        ...smoothPose((tv) => runSide(ph + tv * 0.001), t30(f)),
        view: "sideR",
        armR: [74, 24],
        expr: "datar",
      };
    }
    if (f < L04_0) {
      // Babak 3: Stapp memamerkan sabuk 9 tali di samping kereta
      return mergeLife(
        STAPP,
        f,
        { seed: 13, moods: [[L03_0, "senang"], [L03_1, "datar"]], hits: [[L03_0 + 25, "nod", 0.9]] },
        { seed: 13, stances: [[L03_0, "sombong"]], gestures: [[L03_0 + 28, "emph", 1.0]] },
        { view: "front", turn: 0.25, armL: [-54, -22], armR: [54, 22] },
      );
    }
    if (f < L04_0 + 26) {
      // Melompat gagah ke atas kokpit!
      const jt = clamp01((f - L04_0) / 26) * 32;
      return {
        ...STAPP,
        ...smoothPose((tv) => kf(tv, [
          [0, { legL: [50, -90], legR: [45, -80], pitch: 18, armL: [-40, 10], armR: [-35, 10] }],
          [16, { legL: [24, -55], legR: [-10, -45], pitch: 4, armL: [145, 12], armR: [152, 12] }],
          [32, { legL: [86, -86], legR: [90, -90], pitch: 12, armL: [65, 45], armR: [68, 45] }],
        ], BASE_SIDE_R), jt),
        view: "sideR",
        expr: "nyengir",
      };
    }
    if (f < L09_1) {
      // Melompat turun gagah dari kereta finish!
      const jt = clamp01((f - L09_0) / 108) * 38;
      return {
        ...STAPP,
        ...smoothPose((tv) => kf(tv, [
          [0, { legL: [86, -86], legR: [90, -90], pitch: 12, armL: [60, 40], armR: [60, 40] }],
          [18, { legL: [20, -40], legR: [-15, -35], pitch: 2, armL: [142, 18], armR: [148, 18] }],
          [38, { legL: [8, -12], legR: [-8, 10], pitch: 4, armL: [-20, 12], armR: [110, 20] }],
        ], BASE_SIDE_R), jt),
        view: "sideR",
        expr: "senang",
      };
    }
    // s09_1: Selebrasi cheer kedua tangan terangkat!
    return {
      ...act(STAPP, "cheer", f, L09_1, { fps: ROKET_REL_FPS, seed: 19, speed: 1.1 }),
      view: "front",
      expr: "senang",
      mouthOpen: 0.75,
    };
  }, [f, sledRunPitch, stappMounted]);

  // Pose Rival (berjalan skeptis, kaget melihat dummy hancur, lari kejar topi saat badai, lalu lompat pakai 3 sabuk di mobil!)
  const rivalPose = useMemo<RetroParams>(() => {
    if (f >= L02_0 && f < L02_1) {
      const k = clamp01((f - L02_0) / 85);
      const ph = phaseOf(k * 1.4, 1.88, false);
      return {
        ...RIVAL,
        ...smoothPose((tv) => walkSide(ph + tv * 0.001), t30(f)),
        view: "sideL",
        talk: lipSync(sec, DIALOGUE_WORDS.rivalChallenge),
        expr: "licik",
        armL: [62, 34], // bawa clipboard dengan tangan depan sideL!
      };
    }
    if (f >= L02_1 && f < L03_0) {
      return mergeLife(
        RIVAL,
        f,
        { seed: 22, moods: [[L02_1, "sombong"], [L02_1 + 35, "kaget"]], hits: [[L02_1 + 38, "shake", 1.0]] },
        { seed: 22, stances: [[L02_1, "sombong"], [L02_1 + 36, "tegang"]], gestures: [] },
        { view: "front", expr: f > L02_1 + 35 ? "kaget" : "nyengir", mouthOpen: f > L02_1 + 35 ? 0.85 : 0, sweat: f > L02_1 + 35 },
      );
    }
    if (f >= L05_0 && f < L06_0) {
      // Topi terlepas (`hat: "none"`) lari mengejar topi di badai debu!
      const ph = phaseOf(((f - L05_0) % 40) / 40 * 1.8, 1.88, true);
      return {
        ...RIVAL,
        hat: "none",
        ...smoothPose((tv) => runSide(ph + tv * 0.001), t30(f)),
        view: "sideR",
        armR: [120, 14],
        expr: "takut",
        sweat: true,
      };
    }
    if (f >= L10_0) {
      // s10: Lari ketakutan -> melompat masuk kabin mobil 1954 & meringkuk dengan 3 sabuk pengaman!
      const inCar = f >= L10_1;
      return mergeLife(
        RIVAL,
        f,
        { seed: 99, moods: [[L10_0, "kaget"]], talk: lipSync(sec, DIALOGUE_WORDS.rivalCallback), hits: [[L10_1 + 35, "shake", 1.1]] },
        { seed: 99, stances: [[L10_0, "tegang"]], gestures: [] },
        inCar
          ? { view: "front", armL: [-54, -68], armR: [54, 68], legL: [75, -80], legR: [75, -80], expr: "meringis", mouthOpen: 0.8, sweat: true }
          : { view: "sideR", ...smoothPose((tv) => walkSide(((f - L10_0) * 0.04) + tv * 0.001), t30(f)), expr: "kaget" },
      );
    }
    return RIVAL;
  }, [f, sec]);

  // Pose Teknisi Mira (`ara`)
  const miraPose = useMemo<RetroParams>(() => {
    const isUji3 = f >= L06_0 && f < L06_1;
    const isUji1 = f >= L04_0 && f < L05_0;
    const isFinish = f >= L09_0;
    if (isFinish) {
      return {
        ...act(MIRA, "cheer", f, L09_0, { fps: ROKET_REL_FPS, seed: 39, speed: 1.2 }),
        view: "front",
        expr: "senang",
        mouthOpen: 0.7,
      };
    }
    const pull = f >= L01_0 + 25 && f < L01_1 ? clamp01((f - (L01_0 + 25)) / 24) : isUji3 ? clamp01((f - (L06_0 + 12)) / 22) : 0;
    return mergeLife(
      MIRA,
      f,
      {
        seed: 33,
        moods: [[0, "curiga"]],
        talk: isUji1 ? lipSync(sec, DIALOGUE_WORDS.miraUji1) : isUji3 ? lipSync(sec, DIALOGUE_WORDS.miraUji3) : undefined,
        hits: [[L04_0 + 15, "nod", 0.9], [L06_0 + 15, "nod", 1.0]],
      },
      { seed: 33, stances: [[0, "tegang"]], gestures: [[L04_0 + 18, "wave", 0.9]] },
      {
        view: "sideR",
        pitch: lerp(4, 18, pull),
        armR: [lerp(42, 118, pull), lerp(40, 12, pull)],
        armL: [lerp(36, 98, pull), lerp(32, 18, pull)],
        expr: "kaget",
      },
    );
  }, [f, sec]);

  // Pose Analogi Studio (s07)
  const labPose = useMemo<RetroParams>(() => {
    const p7 = prog(f, "s07_analogi");
    return mergeLife(
      TOKO_LAB,
      f,
      { seed: 77, moods: [[L07_0, "datar"], [L07_1, "kaget"], [L07_1 + 52, "senang"]], hits: [[L07_1 + 36, "nod", 1.0]] },
      { seed: 77, stances: [[L07_0, "santai"], [L07_1 + 36, "senang"]], gestures: [[L07_0 + 35, "emph", 0.9], [L07_1 + 42, "cheer", 1.0]] },
      { view: "front", turn: 0.25, armR: [lerp(42, 102, e01(p7)), 14], expr: f > L07_1 + 45 ? "senang" : "kaget" },
    );
  }, [f]);

  // Pencapaian jendela transisi SteamWipe halus antar babak
  const wHookToChal = wipeWindow(f, L02_0, 8);
  const wSandToUji3 = wipeWindow(f, L05_0, 8);
  const wUji3ToFinish = wipeWindow(f, L09_0, 8);
  const wFinishToCar = wipeWindow(f, L10_0, 8);

  return (
    <KitProvider assets={ROKET_ANIM_ASSETS}>
      <ambientLight intensity={fillIntensity} />
      <directionalLight position={[cam.look[0] - 4, -3, 2]} intensity={0.34} color={bounceColor} />
      <directionalLight
        position={[cam.look[0] + 10, 6.2, 8.5]}
        intensity={keyIntensity}
        color={keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[cam.look[0] - 6, 7.5, -9]} intensity={inStudio ? 0.65 : 1.15} color="#a8d0ff" />

      <Rig cam={cam} />

      {/* Elemen kustom Blender (Palung Rem Air, Bunker Boolean, Arch, Tenda Medis, Sign, Dinding Studio) */}
      {worldGlb && <primitive object={worldGlb} />}

      {/* Tanah Gurun 4-Peta PBR Poly Haven + Apron Beton Launchpad + Apron Aspal Finish + Linsan CC0 360° */}
      {!inStudio && (
        <group>
          <mesh position={[62.0, -0.05, 0.0]} receiveShadow material={desertMat}>
            <boxGeometry args={[250.0, 0.1, 180.0]} />
          </mesh>
          <mesh position={[4.0, -0.015, -3.4]} receiveShadow material={concreteMat}>
            <boxGeometry args={[20.0, 0.06, 9.6]} />
          </mesh>
          <mesh position={[165.0, -0.015, -2.2]} receiveShadow material={asphaltMat}>
            <boxGeometry args={[28.0, 0.06, 12.0]} />
          </mesh>

          {/* Rel CC0 Menerus 198m + Tebing/Batu/Prop Blendkit PBR + Flora Gurun CC0 360° Tanpa Void */}
          <InstancedKit name="RailwayTrack_Straight" instances={trackInstances} />
          <InstancedKit name="bk_desert_cliff" instances={cliffInstances} />
          <InstancedKit name="bk_desert_boulder" instances={boulderInstances} />
          <InstancedKit name="bk_desert_cluster" instances={clusterInstances} />
          <InstancedKit name="bk_oil_barrel" instances={oilBarrelInstances} />
          <InstancedKit name="bk_metal_barrier" instances={metalBarrierInstances} />
          <InstancedKit name="Cactus_1" instances={cactusInstances} />
          <InstancedKit name="DeadTree_1" instances={deadTreeInstances} />
          <InstancedKit name="Bush_Large" instances={bushInstances} />
          <InstancedKit name="Grass_Wispy_Short" instances={grassInstances} frame={f} fps={ROKET_REL_FPS} sway={f >= L05_0 && f < L06_0 ? 0.35 : 0.08} />
          <InstancedKit name="concrete_road_barrier" instances={barrierInstances} />
          <InstancedKit name="street_lamp_01" instances={lampInstances} />
          <InstancedKit name="Prop_Bollard" instances={bollardInstances} />
        </group>
      )}

      {/* ==================== 1. ASET ANIMASI BLENDER + MARKAS BLENDKIT LAUNCHPAD (X = -10..18) ==================== */}
      {nearLaunch && (
        <group>
          {/* Hanggar Lengkung USAF & Truk Militer M1008 dari Blendkit + Kontainer Pelengkap */}
          <KitAsset name="bk_arched_hangar" position={[2.8, 0.0, -22.5]} scale={0.58} />
          <KitAsset name="CargoTrain_Container" position={[-9.2, 0.0, -5.8]} rotation={[0, 0.18, 0]} />
          <KitAsset name="bk_m1008_truck" position={[-4.2, 0.015, -4.8]} rotation={[0, 0.58, 0]} />
          <KitAsset name="Prop_ACUnit" position={[8.9, 1.1, -5.0]} rotation={[0, Math.PI / 2, 0]} />
          <KitAsset name="Stairs_Entrance_Concrete" position={[3.4, 0.015, -4.2]} />
          <KitAsset name="metal_trash_can" position={[9.6, 0.015, -3.2]} />
          <KitAsset name="metal_trash_can" position={[-1.8, 0.015, -3.4]} />

          <AnimatedGlb kitName="launch_tower" frame={f} fps={ROKET_REL_FPS} loop position={[1.2, 0.02, -2.5]} />
          <AnimatedGlb
            kitName="lever_console"
            frame={f < L01_0 + 25 ? 10 : Math.min(89, f - (L01_0 + 22))}
            fps={ROKET_REL_FPS}
            loop={false}
            position={[4.45, 0.02, -1.7]}
          />
          {/* Mira di konsol peluncuran & 2 kru di bunker */}
          <RetroCard p={miraPose} position={[3.85, 0.02, -1.65]} height={1.78} card={CARD_PBR} />
          <RetroCard p={mergeLife(KRU[0], f, { seed: 41, moods: [[0, "kaget"]] }, { seed: 41, stances: [[0, "tegang"]], gestures: [[40, "wave", 0.8]] })} position={[5.8, 0.55, -4.3]} height={1.72} card={CARD_PBR} />
          <RetroCard p={mergeLife(KRU[1], f, { seed: 42, moods: [[0, "datar"]] }, { seed: 42, stances: [[0, "tegang"]], gestures: [] })} position={[7.0, 0.55, -4.3]} height={1.74} card={CARD_PBR} />
          {f >= L01_0 + 50 && f < L01_1 && (
            <ImpactBurst origin={[2.2, 0.72, 0.0]} progress={clamp01((f - (L01_0 + 50)) / 36)} scale={1.15} color="#fde047" ringColor="#fb923c" />
          )}
        </group>
      )}

      {/* ==================== 2. SONIC WIND SLED + API + AIR + STAPP (BERGERAK SEPANJANG REL) ==================== */}
      {!inStudio && (
        <group>
          <AnimatedGlb kitName="sonic_wind_sled" frame={sledAnimFrame} fps={ROKET_REL_FPS} loop={false} position={[sledX, 0.02, 0.0]} />

          {/* Lampu depan sled 3 lapis HeadlightRig (makin menyorot saat uji 2 & 3 gelap) */}
          <HeadlightRig
            position={[sledX + 1.80, 0.62, 0.0]}
            dir={[1, -0.06, 0]}
            radius={0.14}
            beamLen={8.0}
            beamSpread={1.6}
            color="#fef08a"
            intensity={f >= L05_0 && f < L07_0 ? 1.35 : 0.75}
          />

          {/* Ekor api 3 / 6 / 9 roket + asap lembut */}
          <RocketFlamePlume
            position={[sledX - 1.72, 0.68, 0.0]}
            activeCount={rocketCount}
            power={f >= L06_0 && f < L06_1 + 10 ? 1.35 : f >= L05_0 ? 1.05 : 0.85}
            time={sec}
          />

          {/* Percikan api gesekan sepatu rel saat roket melaju */}
          {rocketCount > 0 && (
            <SparkStream
              origin={[sledX - 0.9, 0.22, 0.62]}
              dir={[-1, 0.22, 0.14]}
              count={36}
              time={sec * 1.4}
              intensity={f >= L06_0 ? 1.25 : 0.85}
            />
          )}

          {/* Semburan Raksasa Palung Rem Air saat Uji 3 (s06_1) */}
          {f >= L06_1 && f < L07_0 && (
            <WaterBrakeSplash3D position={[sledX + 0.3, 0.16, 0.0]} progress={clamp01((f - L06_1) / 14)} time={sec} />
          )}

          {/* Tokoh Utama Col. John Stapp (berdiri, lari, pamer sabuk, melompat, atau duduk di kokpit!) */}
          <RetroCard p={stappPose} position={stappWorldPos} height={1.82} card={CARD_PBR} />
          {!stappMounted && f >= L02_0 && f < L03_0 && (
            <RetroInHand p={stappPose} position={stappWorldPos} height={1.82} cam={cam.pos} hand="R" off={[0.02, 0.02, 0.03]}>
              <WrenchProp scale={0.95} />
            </RetroInHand>
          )}

          {/* Cutaway X-Ray Sabuk 9-Tali Lokal (s03_1 & s08_1) */}
          {((f >= L03_1 && f < L04_0) || (f >= L08_1 && f < L09_0)) && (
            <XRayHarnessCutaway
              position={[sledX + 0.58, 0.36, 0.28]}
              opacity={f >= L08_1 ? e01((f - L08_1) / 14) : e01((f - L03_1) / 14)}
              time={sec}
              scale={1.08}
            />
          )}

          {/* Cutaway X-Ray Macro Bilah Rem Air 3,5 Ton (s08_0) */}
          {f >= L08_0 && f < L08_1 && (
            <XRayWaterScoopMacro position={[sledX, 0.06, 0.0]} opacity={e01((f - L08_0) / 14)} time={sec} />
          )}
        </group>
      )}

      {/* ==================== 3. ZONA TANTANGAN & DUMMY UJI HANCUR (X = 18..36) ==================== */}
      {nearCrash && (
        <group>
          <PapanTeks3D position={[23.2, 2.85, -2.5]} size={[2.2, 0.62]} title="BATAS LAMA: 18 G" subtitle="DI ATAS ITU = FATAL?" bg="#7f1d1d" border="#fbbf24" />
          {/* Crash Dummy Rig animasi menabrak stopper & terpental di tengah udara! */}
          <AnimatedGlb
            kitName="crash_dummy_rig"
            frame={f < L02_1 ? 0 : Math.min(60, Math.round(clamp01((f - L02_1) / Math.max(1, (L03_0 - L02_1) * 0.78)) * 52))}
            fps={ROKET_REL_FPS}
            loop={false}
            position={[24.6, 0.14, 0.0]}
          />
          {f >= L02_1 + 24 && f < L03_0 && (
            <>
              <ImpactBurst origin={[25.1, 0.85, 0.0]} progress={clamp01((f - (L02_1 + 24)) / 48)} scale={1.1} color="#fde047" ringColor="#ef4444" />
              <DustBurst origin={[25.15, 0.40, 0.0]} progress={clamp01((f - (L02_1 + 24)) / 65)} radius={1.2} size={0.8} />
              <ComicVfx kind="bam" label="HANCUR!" position={[25.05, 1.88, 0.35]} progress={clamp01((f - (L02_1 + 24)) / 105)} size={0.78} />
            </>
          )}
          {f >= L02_0 && f < L03_0 && (
            <>
              <RetroCard p={rivalPose} position={[f < L02_1 ? 23.55 : 23.75, 0.05, f < L02_1 ? 1.30 : 1.05]} height={1.84} card={CARD_PBR} />
              {f < L02_1 && (
                <RetroInHand p={rivalPose} position={[23.55, 0.05, 1.30]} height={1.84} cam={cam.pos} hand="R" off={[-0.02, 0.02, 0.04]}>
                  <ClipboardProp scale={1.15} />
                </RetroInHand>
              )}
              {f >= L02_1 + 28 && <ComicVfx kind="shock" position={[23.75, 2.02, 1.05]} progress={clamp01((f - (L02_1 + 28)) / 95)} size={0.55} />}
            </>
          )}
          {/* Mira & papan sabuk di s03_0..s03_1 */}
          {f >= L03_0 && f < L03_1 && (
            <PapanTeks3D position={[31.1, 2.75, -2.4]} size={[2.3, 0.62]} title="SABUK 9 TALI BARU" subtitle="RANCANGAN KOL. STAPP" bg="#0f172a" border="#38bdf8" />
          )}
          {f >= L03_0 && f < L04_0 && (
            <RetroCard p={miraPose} position={[33.15, 0.05, -0.55]} height={1.78} card={CARD_PBR} />
          )}
        </group>
      )}

      {/* ==================== 4. ZONA UJI 1 (12G) -> BADAI DEBU (25G) -> KLIMAKS (46,2G) ==================== */}
      {nearTrack && !inMacro && (
        <group>
          {/* Gerbang Rel Beranimasi menurunkan palang dengan 2 pantulan di Uji 1 */}
          <AnimatedGlb
            kitName="blast_gate"
            frame={f < L04_0 + 6 ? 0 : Math.min(89, f - (L04_0 + 6))}
            fps={ROKET_REL_FPS}
            loop={false}
            position={[50.6, 0.05, -1.15]}
          />
          {f >= L04_0 && f < L05_0 && (
            <>
              <RetroCard p={miraPose} position={[49.6, 0.05, -1.55]} height={1.78} card={CARD_PBR} />
              <RetroCard p={mergeLife(KRU[2], f, { seed: 51, moods: [[L04_0, "senang"]] }, { seed: 51, stances: [[L04_0, "tegang"]], gestures: [[L04_1, "wave", 1.1]] })} position={[56.5, 0.05, -2.15]} height={1.76} card={CARD_PBR} />
              <RetroInHand p={mergeLife(KRU[2], f, { seed: 51, moods: [[L04_0, "senang"]] }, { seed: 51, stances: [[L04_0, "tegang"]], gestures: [[L04_1, "wave", 1.1]] })} position={[56.5, 0.05, -2.15]} height={1.76} cam={cam.pos} hand="R" off={[0.02, 0.02, 0.02]}>
                <SignalFlagProp scale={1.1} color="#ef4444" />
              </RetroInHand>
            </>
          )}

          {/* Uji 2 Badai Debu (25 G): debu miring, awan pasir tebal, Rival kejar topi terbang, helm retak! */}
          {f >= L05_0 && f < L06_0 && (
            <>
              <RainStreaks center={[sledX, 2.2, 0]} spread={[14, 9, 10]} count={110} time={sec} intensity={0.62} />
              <DustBurst origin={[sledX - 0.8, 0.25, 0]} progress={((f - L05_0) % 28) / 28} radius={2.0} size={1.15} color="#d9b382" opacity={0.68} />
              <DustBurst origin={[sledX + 0.5, 0.95, 0.85]} progress={((f - L05_0 + 14) % 24) / 24} radius={2.1} size={1.25} color="#e2b478" opacity={0.62} />
              {f < L05_1 && (
                <>
                  <RetroCard p={rivalPose} position={[lerp(sledX - 0.5, sledX + 1.8, clamp01((f - L05_0) / 80)), 0.05, 1.55]} height={1.76} card={CARD_PBR} />
                  <FlyingHatProp
                    position={[sledX + 1.2 + Math.sin(sec * 3) * 0.4, 1.28 + Math.cos(sec * 5) * 0.18, 1.45]}
                    rot={[sec * 5, sec * 4, sec * 3]}
                  />
                  <HelmetProp position={[sledX + 0.45, 1.56, 0.58]} cracked={true} rot={[0.1, 0.3, -0.25]} />
                  <ComicVfx kind="bam" label="RETAK!" position={[sledX + 0.55, 1.92, 0.62]} progress={clamp01((f - (L05_0 + 25)) / 125)} size={0.62} />
                </>
              )}
            </>
          )}

          {/* Uji 3 (s06_1): Hentakan dramatis 46,2 G di palung air */}
          {f >= L06_1 && f < L07_0 && (
            <ComicVfx kind="bam" label="46,2 G!" position={[sledX + 0.55, 1.96, 0.55]} progress={clamp01((f - (L06_1 + 8)) / 155)} size={0.78} />
          )}
        </group>
      )}

      {/* ==================== 5. ZONA STUDIO TERANG ANALOGI TELUR (X = 210) ==================== */}
      {inStudio && (
        <group>
          {/* Lantai ubin dapur/lab PBR + meja kayu ek Poly Haven */}
          <mesh position={[210.0, -0.03, 0.0]} receiveShadow material={tileMat}>
            <boxGeometry args={[16.0, 0.06, 14.0]} />
          </mesh>
          <mesh position={[210.0, 0.88, -0.45]} castShadow receiveShadow material={woodMat}>
            <boxGeometry args={[3.4, 0.10, 1.35]} />
          </mesh>

          {/* Furnitur Studio Lab (Kit CC0) + Mikroskop & Labu Ukur Blendkit PBR */}
          <KitAsset name="Bookshelf" position={[208.15, 0.0, -2.55]} />
          <KitAsset name="Desk" position={[212.4, 0.0, -3.2]} rotation={[0, -0.35, 0]} />
          <KitAsset name="OfficeChair" position={[212.1, 0.0, -2.3]} rotation={[0, 2.6, 0]} />
          <KitAsset name="Houseplant_1" position={[211.35, 0.0, -2.1]} />
          <KitAsset name="Light_Floor1" position={[212.6, 0.0, -1.6]} />
          <KitAsset name="Light_Ceiling1" position={[209.0, 4.1, -0.5]} />
          <KitAsset name="Light_Ceiling1" position={[211.0, 4.1, -0.5]} />
          <KitAsset name="bk_microscope" position={[211.18, 0.93, -0.18]} rotation={[0, -0.62, 0]} />
          <KitAsset name="bk_lab_flask" position={[210.92, 0.93, 0.02]} />
          <KitAsset name="bk_lab_flask" position={[211.42, 0.93, -0.42]} />

          <PapanTeks3D position={[209.75, 2.45, -2.0]} size={[1.95, 0.54]} title="UJI BANDING TELUR" subtitle="TANPA SABUK VS JARING SABUK" bg="#0284c7" border="#f8fafc" />
          {/* Alat pendulum telur beranimasi keyframe dari Blender! */}
          <AnimatedGlb
            kitName="analogy_egg_rig"
            frame={turCam ? 72 : Math.max(0, Math.min(119, Math.round(clamp01((f - (L07_1 - 6)) / Math.max(1, L08_0 - L07_1)) * 75)))}
            fps={ROKET_REL_FPS}
            loop={false}
            position={[210.05, 0.93, -0.45]}
            scale={1.06}
          />
          {f >= L07_1 + 24 && (
            <KitAsset name="Egg_Fried" position={[209.56, 0.99, -0.32]} scale={2.4} />
          )}
          <RetroCard p={labPose} position={[208.72, 0.0, 0.42]} height={1.68} card={CARD_PBR} />
          {f >= L07_1 + 16 && (
            <>
              <ComicVfx kind="bam" label="PECAH!" position={[209.52, 1.85, -0.35]} progress={clamp01((f - (L07_1 + 16)) / 155)} size={0.58} />
              <ComicVfx kind="sparkle" position={[210.55, 1.85, -0.35]} progress={clamp01((f - (L07_1 + 16)) / 155)} size={0.65} />
            </>
          )}
        </group>
      )}

      {/* ==================== 6. ZONA FINISH SELEBRASI (X = 158) & MUSTANG CABRIO BLENDKIT (X = 167) ==================== */}
      {nearFinish && (
        <group>
          {/* Properti Lapangan Medis Blendkit (Jeep Militer, Tenda Kanvas, Tas P3K) + Bangku CC0 */}
          <KitAsset name="bk_military_jeep" position={[162.8, 0.015, -4.6]} rotation={[0, 0.55, 0]} />
          <KitAsset name="bk_canvas_tent" position={[151.6, 0.015, -5.0]} rotation={[0, 0.25, 0]} />
          <KitAsset name="bk_first_aid" position={[156.25, 0.015, -2.05]} rotation={[0, 0.42, 0]} />
          <KitAsset name="painted_wooden_bench" position={[155.2, 0.015, -3.8]} />
          <KitAsset name="metal_trash_can" position={[163.8, 0.015, -2.5]} />

          {/* Selebrasi bersih di depan/sebelah Finish Arch tanpa terhalang pilar (s09) */}
          {f >= L09_0 && (
            <>
              {f < L09_1 && (
                <DustBurst
                  origin={[154.35, 0.85, -0.15]}
                  progress={clamp01((f - L09_0) / 140)}
                  count={18}
                  radius={2.3}
                  rise={1.15}
                  size={1.25}
                  color="#f1f5f9"
                  opacity={0.78}
                />
              )}
              <RetroCard p={miraPose} position={[158.95, 0.02, 0.75]} height={1.78} card={CARD_PBR} />
              <RetroCard p={mergeLife(KRU[0], f, { seed: 81, moods: [[L09_0, "senang"]] }, { seed: 81, stances: [[L09_0, "senang"]], gestures: [[L09_1, "cheer", 1.0]] })} position={[157.05, 0.02, -0.55]} height={1.76} card={CARD_PBR} />
              <RetroCard p={mergeLife(KRU[1], f, { seed: 82, moods: [[L09_0, "senang"]] }, { seed: 82, stances: [[L09_0, "senang"]], gestures: [[L09_1 + 10, "wave", 1.0]] })} position={[159.15, 0.02, -0.60]} height={1.74} card={CARD_PBR} />
              <RetroCard p={mergeLife(KRU[2], f, { seed: 83, moods: [[L09_0, "senang"]] }, { seed: 83, stances: [[L09_0, "senang"]], gestures: [[L09_1 + 6, "cheer", 1.0]] })} position={[156.85, 0.02, 0.65]} height={1.76} card={CARD_PBR} />
              {f >= L09_1 && f < L10_0 && (
                <>
                  <DebrisBurst origin={[157.9, 2.05, 1.15]} progress={clamp01((f - L09_1) / 95)} count={28} color="#facc15" spread={2.2} height={1.6} size={0.10} />
                  <ComicVfx kind="sparkle" position={[157.9, 2.18, 1.35]} progress={clamp01((f - L09_1) / 90)} size={0.62} />
                </>
              )}
            </>
          )}

          {/* Mobil Klasik Atap Terbuka Ford Mustang Cabrio Blendkit + suspensi memantul + 3 Sabuk Merah Mengunci! */}
          <KitAsset
            name="bk_mustang_cabrio"
            position={[167.2, 0.015 + carBounceY, 0.15]}
            rotation={[0, Math.PI / 2 - 0.28, 0]}
          />
          {f >= L10_0 && (
            <>
              <RetroCard
                p={rivalPose}
                position={
                  f < L10_1
                    ? [lerp(165.4, 166.55, e01(clamp01((f - L10_0) / 90))), 0.02, lerp(1.48, 1.32, e01(clamp01((f - L10_0) / 90)))]
                    : [167.05, 0.42 + carBounceY, 0.48]
                }
                height={f < L10_1 ? 1.76 : 1.58}
                card={CARD_PBR}
              />
              {f >= L10_1 && (
                <ThreeSeatbeltOverlay
                  position={[167.05, 0.90 + carBounceY, 0.56]}
                  progress={clamp01((f - (L10_1 + 8)) / 24)}
                />
              )}
              {f >= L10_1 + 25 && (
                <ComicVfx kind="shock" position={[167.48, 1.50, 0.54]} progress={clamp01((f - (L10_1 + 25)) / 145)} size={0.52} />
              )}
            </>
          )}
        </group>
      )}

      {/* Transisi Uap 3D Lembut Antar Babak */}
      {!turCam && wHookToChal > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wHookToChal} />}
      {!turCam && wSandToUji3 > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wSandToUji3} />}
      {!turCam && wUji3ToFinish > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wUji3ToFinish} />}
      {!turCam && wFinishToCar > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wFinishToCar} />}

      {/* Pasca-Proses Hybrid PBR + HDRI Sky 360° + Dynamic Bokeh Depth of Field */}
      <CinePost
        look={{
          exposure: inStudio ? 1.10 : f >= L05_0 && f < L07_0 ? 0.94 : 1.02,
          env: inStudio ? 1.05 : f >= L05_0 && f < L06_0 ? 0.78 : 0.94,
          hdri: hdriMood,
          hdriBackground: true,
          hdriBlur: inStudio ? 0.25 : 0.04,
          ao: 0.95,
          aoRadius: 0.65,
          bloom: f >= L06_0 && f < L07_0 ? 0.36 : f >= L01_0 && f < L02_0 ? 0.34 : 0.20,
          dof: {
            focus: cam.look,
            range: inMacro ? 2.8 : turCam && f === 9 ? 14.0 : 5.4,
            blur: inMacro ? 4.4 : turCam && f === 9 ? 2.4 : 3.6,
          },
        }}
      />
    </KitProvider>
  );
};

/* ------------------------------------------------------------------ HUD Progres G-Force + Badge Pil & Callout 2D */
const HudRoketRel: React.FC<{ f: number }> = ({ f }) => {
  const showEsc = f >= L04_0 && f < L07_0;
  const cam = useMemo(() => getCamAt(f), [f]);
  const stage = f >= L06_0 ? 3 : f >= L05_0 ? 2 : 1;
  const gText = stage === 1 ? "12 G · 3 ROKET" : stage === 2 ? "25 G · BADAI DEBU" : f >= L06_1 ? "46,2 G · REM AIR!" : "1.017 KM/JAM!";
  const barCol = stage === 1 ? "#38bdf8" : stage === 2 ? "#fb923c" : "#ef4444";

  let badge: { text: string; bg: string; fg: string; top: number } | null = null;
  if (f >= L03_1 && f < L04_0) {
    badge = { text: "SABUK 9 TALI · RANCANGAN STAPP", bg: "#38bdf8", fg: "#082f49", top: 305 };
  } else if (f >= L09_1 && f < L10_0) {
    badge = { text: "MANUSIA TERCEPAT DI BUMI · 1.017 KM/JAM", bg: "#facc15", fg: "#1c1917", top: 375 };
  } else if (f >= L10_1) {
    badge = { text: "3 SABUK PENGAMAN AKTIF!", bg: "#22c55e", fg: "#052e16", top: 455 };
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {showEsc && (
        <div
          style={{
            position: "absolute",
            top: 210,
            left: "50%",
            transform: "translateX(-50%)",
            width: 500,
            background: "rgba(15, 23, 42, 0.90)",
            border: "2.5px solid rgba(255,255,255,0.3)",
            borderRadius: 18,
            padding: "10px 18px 12px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 22, color: "#f8fafc" }}>
              UJI KECEPATAN · TAHAP {stage}/3
            </span>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 19, color: barCol }}>
              {gText}
            </span>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {[1, 2, 3].map((s) => (
              <div key={s} style={{ flex: 1, height: 12, borderRadius: 99, background: s <= stage ? barCol : "rgba(148,163,184,0.3)" }} />
            ))}
          </div>
        </div>
      )}

      {badge && (
        <div
          style={{
            position: "absolute",
            top: badge.top,
            left: "50%",
            transform: "translateX(-50%)",
            background: badge.bg,
            color: badge.fg,
            fontFamily: "Inter, sans-serif",
            fontWeight: 900,
            fontSize: 30,
            padding: "10px 24px",
            borderRadius: 999,
            border: "3px solid rgba(255,255,255,0.92)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            whiteSpace: "nowrap",
          }}
        >
          {badge.text}
        </div>
      )}

      {f >= L03_1 && f < L04_0 && (
        <ScreenCallout
          worldPos={[32.18, 1.32, 0.22]}
          cam={cam}
          label="SABUK 9 TALI"
          sublabel="Beban disebar merata"
          color="#38bdf8"
          textColor="#082f49"
          offset={[-100, -210]}
          progress={clamp01((f - L03_1 - 12) / 18)}
        />
      )}

      {f >= L08_0 && f < L08_1 && (
        <ScreenCallout
          worldPos={[138.0, 0.25, 0.0]}
          cam={cam}
          label="BILAH REM AIR"
          sublabel="Menahan 3,5 Ton Dorongan"
          color="#fbbf24"
          textColor="#1c1917"
          offset={[-40, -280]}
          progress={clamp01((f - L08_0 - 10) / 18)}
        />
      )}
    </AbsoluteFill>
  );
};

export const KompleksRoketRel: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0b1120" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        dpr={1}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 44, near: 0.15, far: 400, position: [3.8, 1.48, 4.95] }}
      >
        <SceneDokterRoket3D f={f} />
      </ThreeCanvas>
      <HudRoketRel f={f} />
    </AbsoluteFill>
  );
};

export const TurDuniaRoketRel: React.FC = () => {
  const i = useCurrentFrame();
  const idx = Math.min(i, TUR_DUNIA_PICKS.length - 1);
  const k = TUR_DUNIA_PICKS[idx];
  const cam: Cam = { pos: [k[1], k[2], k[3]], look: [k[4], k[5], k[6]], fov: k[7], roll: 0 };
  const labels = [
    "Launchpad + Bunker + Menara",
    "Sonic Wind Sled + 9 Roket",
    "Bunker Boolean + Konsol Tuas",
    "Rel Gurun + Crash Dummy Rig",
    "Blast Gate + Tonggak + Kaktus",
    "Palung Rem Air 46 m",
    "Gerbang Finish + Tenda Medis",
    "Apron Mobil 1954 + Papan Sabuk",
    "Orbit Selatan 180° (Tanpa Void)",
    "Aerial Koridor Rel & Mesa",
    "Studio Terang + Meja Pendulum",
    "Macro Bilah Rem di Palung Air",
  ];
  return (
    <AbsoluteFill style={{ background: "#0b1120" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        dpr={1}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: cam.fov, near: 0.15, far: 400, position: cam.pos }}
      >
        <SceneDokterRoket3D f={idx} turCam={cam} />
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          padding: "8px 18px",
          borderRadius: 12,
          background: "rgba(15, 23, 42, 0.88)",
          border: "2px solid #38bdf8",
          fontFamily: "Inter, sans-serif",
          fontWeight: 900,
          fontSize: 28,
          color: "#f8fafc",
        }}
      >
        TUR #{String(idx + 1).padStart(2, "0")} · {labels[idx]}
      </div>
    </AbsoluteFill>
  );
};
