/* ================================================================== */
/* Dunia 3D 60 fps "BOM DI BAWAH BANTAL" (`baterai-bantal`)           */
/* Hybrid PBR + 7 Rig Keyframe Blender + Blendkit PBR + FX Ultra-Detail*/
/*  - ZONA A (X =  0): Kamar Malam Neon (Hook, Mabar, Tahap 1-3, 900°C)*/
/*  - ZONA B (X = 22): Bay Makro X-Ray Cutaway Sel Lithium-Ion         */
/*  - ZONA C (X = 44): Studio Lab Terang (Analogi Keripik + O2 Hood)   */
/*  - ZONA D (X = 66): Meja Pagi Cerah (Chip BMS + Meja Aman + Gag)    */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig, addSteadicamBreathing, addTremor, evaluateCamShots } from "../../camera";
import type { Cam, CamKey } from "../../camera";
import {
  AnimatedGlb,
  CinePost,
  ComicVfx,
  DustBurst,
  KitAsset,
  KitProvider,
  ScreenCallout,
  SparkStream,
  SteamWipe,
  clamp01,
  e01,
  lerp,
  progOf,
  t30,
  toSec,
} from "../../engine";
import type { HdriMood, SceneSpan, TimingLine, Vec3 } from "../../engine";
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
  walkSide,
  type BodyOpts,
  type FaceOpts,
  type PP,
  type RetroParams,
} from "../../characters";
import { pbrMat, usePbrTextures } from "../../style";
import { BIMA, RIKO } from "./cast";
import {
  AparCarryProp,
  BATERAI_ASSETS,
  BatteryXRayOverlay,
  ChargingCable3D,
  GlassContainmentHood3D,
  PapanTeks3D,
  RecycleBox3D,
  TempMonitor3D,
  ThermoGunProp,
  XRayTorchProp,
} from "./props";
import {
  AparFoamJet,
  BoilingGasBubbles,
  ChipPopExplosion,
  DetailedExplosionBurst,
  DetailedFireJet,
  DetailedSmokePlume,
  ElectricArcBolt,
  ThermalHeatWaves,
} from "./fxDetail";
import timing from "./data/timing.json";

export const BATERAI_BANTAL_FPS = timing.fps; // 60 fps
export const BATERAI_BANTAL_FRAMES = timing.total;

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES = timing.lines as TimingLine[];

const prog = (f: number, name: string) => progOf(SCENES, f, name);
const lineSpan = (scene: string, idx: number): [number, number] => {
  const ln = LINES.find((l) => l.scene === scene && l.idx === idx);
  return ln ? [ln.from, ln.to] : [0, 0];
};

const L01_0 = lineSpan("s01_hook", 0)[0];
const L01_1 = lineSpan("s01_hook", 1)[0];
const L02_0 = SCENES.s02_xray.from;
const L02_1 = lineSpan("s02_xray", 1)[0];
const L03_0 = SCENES.s03_mabar.from;
const L04_0 = SCENES.s04_tahap1.from;
const L04_1 = lineSpan("s04_tahap1", 1)[0];
const L05_0 = SCENES.s05_tahap2.from;
const L05_1 = lineSpan("s05_tahap2", 1)[0];
const L06_0 = SCENES.s06_tahap3.from;
const L06_1 = lineSpan("s06_tahap3", 1)[0];
const L07_0 = SCENES.s07_analogi.from;
const L07_1 = lineSpan("s07_analogi", 1)[0];
const L08_0 = SCENES.s08_bms.from;
const L08_1 = lineSpan("s08_bms", 1)[0];
const L08_2 = lineSpan("s08_bms", 2)[0];
const L09_0 = SCENES.s09_callback.from;

const CARD_PBR = {
  ...CARD,
  faceCam: true,
  tint: "#fffdf8",
  shade: "#b8b4cc",
  rim: "#fde68a",
  lightSide: 1,
  contactShadow: true,
};

const BATERAI_HDRIS: HdriMood[] = ["malam", "interior", "studio", "siang"];

const wipeWindow = (f: number, center: number, halfWin = 9) => {
  const u = (f - (center - halfWin)) / (halfWin * 2);
  return u > 0.001 && u < 0.999 ? u : 0;
};

function smoothPose(fn: (t30Val: number) => PP, t30Val: number): PP {
  const d = 0.5;
  const pm = fn(Math.max(0, t30Val - d));
  const pc = fn(t30Val);
  const pp = fn(t30Val + d);
  return mixPose(mixPose(pm, pp, 0.5), pc, 0.5);
}

function mergeLife(
  who: RetroParams,
  f: number,
  fo: FaceOpts,
  bo: BodyOpts,
  extra: Partial<RetroParams> = {},
): RetroParams {
  const body = bodyAt(f, { fps: BATERAI_BANTAL_FPS, ...bo });
  const face = faceAt(f, { fps: BATERAI_BANTAL_FPS, ...fo });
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

/* ------------------------------------------------------------------ 18+ Kamera 60 fps Mengikuti Tiap Klausa Narasi */
const CAM_CUTS = [L01_1, L02_0, L03_0, L04_0, L04_1, L05_0, L05_1, L06_0, L06_1, L07_0, L08_0, L08_1, L08_2, L09_0];

function buildCamShots(): CamKey[] {
  const E = SCENES.s09_callback.to - 1;
  return [
    // Babak 1 (s01_hook): Tinggi 3/4 diagonal dari atas-kanan -> menukik rendah 3/4 kiri dramatis saat bantal terpental!
    [L01_0, 1.85, 2.24, 2.45, -0.16, 0.72, -0.34, 46],
    [L01_1 - 1, 1.45, 2.08, 2.45, -0.16, 0.72, -0.34, 46],
    [L01_1, -1.55, 1.24, 2.75, -0.10, 0.82, -0.30, 46],
    [L02_0 - 1, -1.35, 1.32, 2.85, -0.08, 0.84, -0.30, 46],

    // Babak 2a (s02_xray): Orbit 3/4 kanan-atas menyapu melingkar ke 3/4 kiri-bawah!
    [L02_0, 23.85, 1.50, 3.65, 22.05, 0.92, 0.0, 44],
    [L02_1, 20.55, 0.94, 3.35, 22.05, 0.92, 0.02, 43],
    [L03_0 - 1, 20.35, 1.02, 3.45, 22.05, 0.92, 0.02, 43],

    // Babak 2b (s03_mabar): Sudut diagonal 3/4 over-the-shoulder kiri melihat Riko ke nakas & charger KW
    [L03_0, -1.35, 1.48, 2.85, 0.82, 0.84, -0.22, 46],
    [L04_0 - 1, -0.95, 1.38, 2.55, 1.05, 0.78, -0.26, 45],

    // Babak 3a (s04_tahap1): Sudut rendah sejajar kasur 3/4 kiri -> Cut sudut rendah 3/4 kanan ke gelembung elektrolit!
    [L04_0, -1.55, 1.02, 2.05, 0.38, 0.78, -0.24, 45],
    [L04_1 - 1, -1.25, 1.08, 1.95, 0.42, 0.78, -0.24, 44],
    [L04_1, 23.65, 0.68, 3.25, 22.00, 0.96, 0.0, 43],
    [L05_0 - 1, 23.35, 0.88, 3.05, 22.00, 0.96, 0.0, 42],

    // Babak 3b (s05_tahap2): Makro profil samping 3/4 hape kembung di nakas -> Cut diagonal terbalik kanan-depan Bima tahan Riko!
    [L05_0, 0.92, 1.02, 1.02, 1.72, 0.72, -0.34, 42],
    [L05_1 - 1, 0.86, 0.98, 0.92, 1.72, 0.72, -0.34, 41],
    [L05_1, 2.55, 1.42, 2.75, 0.88, 0.86, -0.04, 46],
    [L06_0 - 1, 2.35, 1.36, 2.55, 0.94, 0.84, -0.06, 45],

    // Babak 3c (s06_tahap3 KLIMAKS): Makro diagonal 3/4 kiri jarum dendrit -> Sudut rendah heroik menyapu 3/4 kiri ke kanan saat 900°C!
    [L06_0, 20.30, 1.26, 3.45, 22.00, 0.92, 0.02, 43],
    [L06_1 - 1, 20.55, 1.10, 3.30, 22.00, 0.92, 0.02, 42],
    [L06_1, -1.85, 1.08, 3.65, 0.18, 0.96, -0.20, 47],
    [L07_0 - 1, 1.85, 1.42, 3.55, 0.08, 0.96, -0.18, 47],

    // Babak 4 (s07_analogi): Sudut 3/4 kanan-atas melihat kompor keripik POP! + Bima di kiri -> Pan ke 3/4 kiri rendah tudung kaca O2!
    [L07_0, 44.85, 1.74, 3.45, 43.52, 1.16, 0.05, 45],
    [L07_1 - 16, 44.65, 1.62, 3.25, 43.55, 1.16, 0.05, 44],
    [L07_1, 46.55, 1.32, 3.05, 45.08, 1.22, 0.0, 43],
    [L08_0 - 1, 46.25, 1.46, 2.95, 45.08, 1.20, 0.0, 42],

    // Babak 5 (s08_bms + s09_callback): Makro PCB tinggi 3/4 kiri -> Orbit 3/4 kanan separator shutdown -> Meja pagi 3/4 kiri -> Callback 3/4 kanan over-the-shoulder!
    [L08_0, 63.95, 1.98, 1.75, 65.15, 0.98, 0.14, 42],
    [L08_1 - 1, 64.25, 1.72, 1.55, 65.15, 0.98, 0.14, 41],
    [L08_1, 23.75, 1.52, 3.35, 22.00, 0.92, 0.0, 43],
    [L08_2 - 1, 23.45, 1.38, 3.20, 22.00, 0.92, 0.0, 42],
    [L08_2, 64.35, 1.68, 4.55, 65.98, 1.04, 0.06, 45],
    [L09_0 - 1, 64.60, 1.60, 4.35, 65.98, 1.04, 0.06, 44],
    [L09_0, 67.85, 1.48, 4.65, 66.02, 1.04, 0.36, 46],
    [E, 67.45, 1.42, 4.45, 66.02, 1.04, 0.36, 45],
  ];
}

const CAM_KEYS = buildCamShots();

export function getCamAt(f: number): Cam {
  let cam = evaluateCamShots(CAM_KEYS, f, BATERAI_BANTAL_FRAMES, CAM_CUTS, 10);
  cam = addSteadicamBreathing(cam, t30(f));
  cam = addTremor(cam, f, L01_1 + 10, L02_0 - 4, { amp: 0.026, freqX: 1.0, freqY: 1.2, decay: true });
  cam = addTremor(cam, f, L06_1, L07_0 - 6, { amp: 0.042, freqX: 1.15, freqY: 1.35, decay: true });
  cam = addTremor(cam, f, L07_0 + 70, L07_1 - 4, { amp: 0.024, freqX: 1.0, freqY: 1.15, decay: true });
  return cam;
}

/* ================================================================== */
/* Dunia 3D Hybrid PBR + Blendkit + Blender Animated Rigs             */
/* ================================================================== */
const DuniaBateraiBantal: React.FC = () => {
  const f = useCurrentFrame();
  const sec = toSec(f, BATERAI_BANTAL_FPS);
  const cam = useMemo(() => getCamAt(f), [f]);

  const inZoneB =
    (f >= L02_0 && f < L03_0) ||
    (f >= L04_1 && f < L05_0) ||
    (f >= L06_0 && f < L06_1) ||
    (f >= L08_1 && f < L08_2);
  const inZoneC = f >= L07_0 && f < L08_0;
  const inZoneD = f >= L08_0 && !inZoneB;
  const inZoneA = !inZoneB && !inZoneC && !inZoneD;

  // Mood HDRI 4-tahap berurutan
  const hdriMood: HdriMood = inZoneC
    ? "studio"
    : inZoneD
    ? "siang"
    : inZoneB
    ? "interior"
    : f >= L06_0
    ? "malam"
    : "malam";

  // Tekstur PBR Poly Haven (lantai kayu kamar & kerja, ubin lab terang, kain bantal/karpet, beton)
  const woodTex = usePbrTextures("textures/pbr/wood_planks", { repeat: [6, 5] });
  const deskWoodTex = usePbrTextures("textures/pbr/wood_planks", { repeat: [2, 1.5] });
  const tileTex = usePbrTextures("textures/pbr/tiles_kitchen", { repeat: [7, 5], hasAo: false });
  const fabricTex = usePbrTextures("textures/pbr/fabric", { repeat: [6, 4], hasAo: false });

  const woodFloorMat = useMemo(
    () => pbrMat({ map: woodTex.map, normalMap: woodTex.normalMap, roughnessMap: woodTex.roughnessMap, aoMap: woodTex.aoMap, aoChannel: 0, rough: 0.58, metal: 0.04 }),
    [woodTex],
  );
  const deskWoodMat = useMemo(
    () => pbrMat({ color: "#c89b6e", map: deskWoodTex.map, normalMap: deskWoodTex.normalMap, roughnessMap: deskWoodTex.roughnessMap, aoMap: deskWoodTex.aoMap, aoChannel: 0, rough: 0.42, metal: 0.05 }),
    [deskWoodTex],
  );
  const tileMat = useMemo(
    () => pbrMat({ color: "#e2e8f0", map: tileTex.map, normalMap: tileTex.normalMap, roughnessMap: tileTex.roughnessMap, rough: 0.34, metal: 0.06 }),
    [tileTex],
  );
  const rugMat = useMemo(
    () => pbrMat({ color: "#334155", map: fabricTex.map, normalMap: fabricTex.normalMap, roughnessMap: fabricTex.roughnessMap, rough: 0.90, metal: 0.0 }),
    [fabricTex],
  );
  const wallNightMat = useMemo(() => pbrMat({ color: "#3d4c63", rough: 0.88, metal: 0.02 }), []);
  const wallMorningMat = useMemo(() => pbrMat({ color: "#f3ede2", rough: 0.86, metal: 0.02 }), []);
  const wallStudioMat = useMemo(() => pbrMat({ color: "#f1f5f9", rough: 0.78, metal: 0.02 }), []);
  const nightSkyMat = useMemo(() => pbrMat({ color: "#0b1324", rough: 0.95, emissive: "#1e293b", ei: 0.35 }), []);
  const morningSkyMat = useMemo(() => pbrMat({ color: "#bae6fd", rough: 0.95, emissive: "#e0f2fe", ei: 0.75 }), []);
  const darkSlateMat = useMemo(() => pbrMat({ color: "#1e293b", rough: 0.40, metal: 0.38 }), []);
  const steelFrameMat = useMemo(() => pbrMat({ color: "#94a3b8", rough: 0.24, metal: 0.85 }), []);

  // Waktu deterministik tiap rig Blender (supaya setiap scene menampilkan fase animasi yang persis tepat!)
  const cutawaySec = useMemo(() => {
    if (f < L03_0) return clamp01((f - L02_0) / Math.max(1, L03_0 - L02_0)) * 0.86;
    if (f < L05_0) return 0.45 + Math.sin(sec * 3) * 0.15;
    if (f < L07_0) return lerp(0.88, 1.94, e01(clamp01((f - L06_0) / Math.max(1, L06_1 - L06_0 - 6))));
    return lerp(2.02, 2.98, e01(clamp01((f - L08_1) / Math.max(1, L08_2 - L08_1 - 10))));
  }, [f, sec]);

  const phoneSwellSec = useMemo(() => {
    if (f < L04_0) return ((f % 45) / 60); // datar bergetar mabar
    if (f < L05_0) return 0.55;
    if (f < L06_0) return lerp(0.78, 2.15, e01(clamp01((f - L05_0) / Math.max(1, L05_1 - L05_0 + 25))));
    return 2.65 + (Math.sin(sec * 18) * 0.18);
  }, [f, sec]);

  const pillowTrapSec = useMemo(() => {
    if (f < L02_0) {
      // s01_hook: f=0..18 bergolak menahan asap -> blast terbang mundur di L01_1+10
      return f < L01_1 + 10 ? 0.48 + ((f % 36) / 60) * 0.9 : lerp(1.42, 1.98, clamp01((f - (L01_1 + 10)) / 36));
    }
    if (f < L05_0) {
      // s04_tahap1: jatuh menindih hape (0..0.42s) lalu berdenyut menahan panas (0.45..1.4s)
      return clamp01((f - L04_0) / 30) * 0.42 + (f > L04_0 + 30 ? 0.42 + ((f - L04_0 - 30) % 45) / 60 : 0);
    }
    if (f >= L06_1) {
      // Ledakan 900 C melempar bantal ke udara!
      return lerp(1.42, 1.98, clamp01((f - L06_1) / 38));
    }
    return 0.42;
  }, [f]);

  // Suhu dinamis kamar/baterai
  const tempDisplay = useMemo(() => {
    if (f < L04_0) return 38;
    if (f < L05_0) return Math.round(lerp(38, 55, clamp01((f - L04_0) / 80)));
    if (f < L06_0) return Math.round(lerp(56, 85, clamp01((f - L05_0) / 80)));
    if (f < L06_1) return Math.round(lerp(88, 130, clamp01((f - L06_0) / Math.max(1, L06_1 - L06_0))));
    if (f < L07_0) return Math.round(lerp(150, 900, e01(clamp01((f - L06_1) / 34))));
    return 34;
  }, [f]);

  // Pose Bima (Teknisi Sains — selalu faceCam & aktif!)
  const bimaPose = useMemo<RetroParams>(() => {
    if (inZoneB) {
      // Menjelaskan cutaway dengan senter X-Ray
      return mergeLife(
        BIMA,
        f,
        { seed: 21, moods: [[L02_0, "datar"], [L02_1, "senang"], [L06_0, "kaget"], [L08_1, "senang"]], hits: [[L02_1, "nod", 0.9]] },
        { seed: 21, stances: [[L02_0, "sombong"]], gestures: [[L02_1 + 10, "emph", 1.0]] },
        { view: "sideL", armL: [-78, -22], armR: [24, 14], expr: f >= L06_0 && f < L07_0 ? "kaget" : "datar" },
      );
    }
    if (f >= L04_0 && f < L05_0) {
      // Pegang termometer laser menunjuk bantal panas
      return mergeLife(
        BIMA,
        f,
        { seed: 22, moods: [[L04_0, "kaget"]], hits: [[L04_0 + 35, "tilt", 0.7]] },
        { seed: 22, stances: [[L04_0, "tegang"]], gestures: [[L04_0 + 40, "emph", 0.8]] },
        { view: "sideL", armL: [-82, -16], armR: [20, 10], expr: "kaget" },
      );
    }
    if (f >= L05_0 && f < L06_0) {
      // Lari kecil & dorong tahan tangan Riko agar jangan pencet hape kembung!
      const lunge = clamp01((f - L05_1) / 30);
      return mergeLife(
        BIMA,
        f,
        { seed: 23, moods: [[L05_0, "kaget"]] },
        { seed: 23, stances: [[L05_0, "tegang"]] },
        {
          view: "sideL",
          pitch: lerp(6, -12, lunge),
          armL: [lerp(-35, -108, lunge), -14],
          armR: [-72, -12],
          expr: "kaget",
          mouthOpen: 0.75,
        },
      );
    }
    if (f >= L06_1 && f < L07_0) {
      // Melesat maju membidik tabung APAR merah!
      return mergeLife(
        BIMA,
        f,
        { seed: 24, moods: [[L06_1, "kaget"]] },
        { seed: 24, stances: [[L06_1, "tegang"]] },
        { view: "sideL", pitch: -10, armL: [-86, -20], armR: [-66, -15], expr: "kaget", mouthOpen: 0.85, sweat: true },
      );
    }
    if (inZoneC) {
      // Studio terang: menunjuk papan UJI TEKANAN GAS lalu mundur kaget saat POP!
      const isPop = f >= L07_0 + 70 && f < L07_0 + 135;
      return mergeLife(
        BIMA,
        f,
        { seed: 25, moods: [[L07_0, "senang"], [L07_0 + 70, "kaget"], [L07_1, "datar"]] },
        { seed: 25, stances: [[L07_0, "sombong"]], gestures: [[L07_0 + 25, "emph", 1.0]] },
        { view: "front", armL: isPop ? [-118, -32] : [-58, -18], armR: isPop ? [118, 32] : [68, 22], expr: isPop ? "kaget" : "senang" },
      );
    }
    if (f >= L09_0) {
      // Callback: Bima menoleh panik mengangkat APAR semprot Riko!
      return mergeLife(
        BIMA,
        f,
        { seed: 26, moods: [[L09_0, "kaget"]] },
        { seed: 26, stances: [[L09_0, "tegang"]] },
        { view: "sideR", pitch: 12, armR: [88, 18], armL: [62, 22], expr: "kaget", mouthOpen: 0.9, sweat: true },
      );
    }
    // s08_bms: meletakkan hape aman & menaruh baterai lama ke kotak daur ulang
    return mergeLife(
      BIMA,
      f,
      { seed: 27, moods: [[L08_2, "senang"]], hits: [[L08_2 + 20, "nod", 1.0]] },
      { seed: 27, stances: [[L08_2, "sombong"]], gestures: [[L08_2 + 12, "wave", 0.9]] },
      { view: "front", armR: [74, 24], armL: [-42, -16], expr: "senang" },
    );
  }, [f, inZoneB, inZoneC]);

  // Pose Riko (Tidur kaget -> mabar -> mau pencet baterai kembung -> kabur ledakan -> callback!)
  const rikoPose = useMemo<RetroParams>(() => {
    if (f < L02_0) {
      // s01_hook: tertidur di kasur lalu terlonjak kaget ketika asap & api muncul!
      const awake = clamp01((f - L01_1) / 18);
      const toss = Math.sin(f * 0.25) * 8 * (1 - awake);
      return {
        ...RIKO,
        view: "front",
        blink: awake < 0.35,
        pitch: lerp(-48, 6, awake),
        headTilt: awake < 0.35 ? 16 + toss : toss,
        armL: [lerp(-22, -135, awake), lerp(14, -20, awake)],
        armR: [lerp(24, 138, awake), lerp(-12, 24, awake)],
        legL: [72, -78],
        legR: [-72, 78],
        expr: awake > 0.35 ? "kaget" : "datar",
        mouthOpen: awake > 0.45 ? 0.9 : 0,
        sweat: awake > 0.4,
      };
    }
    if (f >= L03_0 && f < L04_0) {
      // s03_mabar: duduk santai menggerakkan jempol mabar kencang di kasur!
      const tap = Math.sin(f * 0.85) * 18;
      return {
        ...RIKO,
        view: "front",
        bob: Math.sin(f * 0.35) * 4,
        headTilt: Math.sin(f * 0.28) * 6,
        armL: [-48, 52 + tap],
        armR: [48, -52 - tap],
        legL: [62, -62],
        legR: [-58, 58],
        expr: "nyengir",
        mouthOpen: 0.2,
      };
    }
    if (f >= L05_0 && f < L06_0) {
      // s05_tahap2: menjulurkan tangan mau menekan hape kembung sebelum ditahan Bima!
      const reach = clamp01((f - L05_1) / 40);
      return mergeLife(
        RIKO,
        f,
        { seed: 31, moods: [[L05_0, "nyengir"], [L05_1 + 25, "kaget"]] },
        { seed: 31, stances: [[L05_0, "santai"]] },
        {
          view: "sideR",
          pitch: 10,
          armR: [lerp(42, 92 - reach * 22, reach), 22],
          armL: [24, 12],
          expr: f > L05_1 + 22 ? "kaget" : "nyengir",
        },
      );
    }
    if (f >= L06_1 && f < L07_0) {
      // s06_tahap3[1]: melompat kabur panik saat baterai meledak 900°C!
      const jump = clamp01((f - L06_1) / 36);
      return {
        ...RIKO,
        ...act(RIKO, "cheer", f, L06_1, { fps: BATERAI_BANTAL_FPS, seed: 33, speed: 1.4 }),
        view: "sideR",
        pitch: 18,
        armL: [-138, -25],
        armR: [142, 28],
        legL: [lerp(18, -32, jump), -48],
        legR: [lerp(-18, 36, jump), -35],
        expr: "kaget",
        mouthOpen: 0.95,
        sweat: true,
      };
    }
    // s09_callback: berjalan masuk santai pegang powerbank kembung siap dipencet!
    const walkFrac = clamp01((f - L09_0) / 55);
    const ph = phaseOf(walkFrac * 1.1, 1.85, false);
    const baseWalk = walkFrac < 0.95 ? smoothPose((tv) => walkSide(ph + tv * 0.001), t30(f)) : BASE_SIDE_L;
    return {
      ...RIKO,
      ...baseWalk,
      view: "sideL",
      armL: [-76, -24],
      armR: [f > L09_0 + 62 ? -96 : -54, -18],
      expr: f > L09_0 + 82 ? "kaget" : "nyengir",
      mouthOpen: f > L09_0 + 75 ? 0.7 : 0.25,
    };
  }, [f]);

  // Transisi SteamWipe antar zona besar
  const wZoneAtoB1 = wipeWindow(f, L02_0, 8);
  const wZoneBtoA2 = wipeWindow(f, L03_0, 8);
  const wZoneAtoC = wipeWindow(f, L07_0, 9);
  const wZoneCtoD = wipeWindow(f, L08_0, 8);

  // Jendela ledakan & FX utama
  const hookBlastP = f >= L01_1 + 10 && f < L02_0 ? clamp01((f - (L01_1 + 10)) / 70) : 0;
  const hookFirePow = f >= L01_1 + 10 && f < L02_0 ? clamp01((f - (L01_1 + 10)) / 14) * 1.05 : 0;
  const climaxBlastP = f >= L06_1 && f < L07_0 ? clamp01((f - L06_1) / 88) : 0;
  const climaxFirePow = f >= L06_1 + 6 && f < L07_0 ? 1.25 : 0;
  const snackPopFrame = L07_0 + 70;
  const snackPopP = f >= snackPopFrame && f < L07_1 ? clamp01((f - snackPopFrame) / 85) : 0;
  const hoodY = f >= L07_1 ? lerp(2.25, 0.86, e01(clamp01((f - (L07_1 + 8)) / 36))) : 2.25;

  const keyColor = inZoneC ? "#ffffff" : inZoneD ? "#fff7ed" : inZoneB ? "#e0f2fe" : "#fed7aa";
  const keyInt = inZoneC ? 1.55 : inZoneD ? 1.48 : inZoneB ? 1.35 : 1.15;
  const fillInt = inZoneC ? 0.68 : inZoneD ? 0.56 : 0.44;

  return (
    <KitProvider assets={BATERAI_ASSETS}>
      <Rig cam={cam} />

      {/* Pencahayaan Terkalibrasi Anti-Overexposure */}
      <hemisphereLight args={[inZoneC ? "#f0f9ff" : inZoneD ? "#e0f2fe" : "#475569", "#1e293b", inZoneC ? 0.85 : 0.65]} />
      <directionalLight
        position={[cam.pos[0] + 6, 9.5, 6]}
        intensity={keyInt}
        color={keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[cam.pos[0] - 5, 5, 4]} intensity={fillInt} color="#93c5fd" />

      {/* ==================== ZONA A (X = 0): KAMAR TIDUR RIKO ==================== */}
      {inZoneA && (
        <group position={[0, 0, 0]}>
          {/* Lantai Kayu PBR + Karpet Lembut */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={woodFloorMat}>
            <planeGeometry args={[12, 10]} />
          </mesh>
          <mesh position={[0.4, 0.008, 0.85]} receiveShadow material={rugMat}>
            <boxGeometry args={[3.4, 0.016, 2.2]} />
          </mesh>
          {/* Dinding Kamar Malam Biru-Abu (4.2m tinggi + dinding samping penuh) & Langit Malam Jendela */}
          <mesh position={[-2.9, 2.1, -2.35]} material={wallNightMat} receiveShadow>
            <boxGeometry args={[3.6, 4.2, 0.14]} />
          </mesh>
          <mesh position={[2.9, 2.1, -2.35]} material={wallNightMat} receiveShadow>
            <boxGeometry args={[3.6, 4.2, 0.14]} />
          </mesh>
          <mesh position={[0.0, 0.48, -2.35]} material={wallNightMat} receiveShadow>
            <boxGeometry args={[2.24, 0.96, 0.14]} />
          </mesh>
          <mesh position={[0.0, 3.38, -2.35]} material={wallNightMat} receiveShadow>
            <boxGeometry args={[2.24, 1.64, 0.14]} />
          </mesh>
          <mesh position={[-4.2, 2.1, 0.5]} material={wallNightMat} receiveShadow>
            <boxGeometry args={[0.14, 4.2, 8.0]} />
          </mesh>
          <mesh position={[4.2, 2.1, 0.5]} material={wallNightMat} receiveShadow>
            <boxGeometry args={[0.14, 4.2, 8.0]} />
          </mesh>
          <mesh position={[0.0, 1.80, -2.48]} material={nightSkyMat}>
            <boxGeometry args={[2.5, 2.0, 0.05]} />
          </mesh>
          <KitAsset name="Window_Large1" position={[0.0, 0.94, -2.30]} scale={[2.26, 1.78, 1.0]} />

          {/* Furnitur Blendkit + CC0 Terkalibrasi */}
          <KitAsset name="bk_modern_bed" position={[-0.15, 0, -0.55]} scale={1.18} />
          <KitAsset name="bk_nightstand" position={[1.68, 0, -0.45]} scale={1.0} />
          <KitAsset name="bk_desk_lamp" position={[1.86, 0.58, -0.62]} scale={0.95} />
          <pointLight position={[1.86, 0.98, -0.58]} color="#fbbf24" intensity={f >= L06_1 ? 0.8 : 1.65} distance={4.5} decay={2} />
          <KitAsset name="bk_gaming_chair" position={[-2.15, 0, -0.65]} rotation={[0, 0.65, 0]} scale={0.92} />
          <KitAsset name="Bookshelf" position={[2.85, 0.01, -2.0]} rotation={[0, -0.2, 0]} scale={0.44} />
          <KitAsset name="Houseplant_1" position={[-2.45, 0.0, -1.9]} />

          {/* Kabel Charger Membara Melintas Rapi di Atas Kasur ke Hape (Tanpa Menembus Kayu Ranjang) */}
          <ChargingCable3D
            points={[
              [1.68, 0.59, -0.45],
              [1.28, 0.64, -0.38],
              [0.78, 0.63, -0.32],
              [0.22, 0.61, -0.28],
            ]}
            time={sec}
            hot={f >= L04_0 ? 0.95 : 0.72}
            radius={0.010}
          />

          {/* Bantal Blendkit tambahan di ujung kasur */}
          <KitAsset name="bk_pillow" position={[-0.85, 0.52, -0.65]} rotation={[0, 0.3, 0]} scale={0.72} />

          {/* Rig Smartphone Kembung & Charger KW + Powerbank Running Gag */}
          {f < L05_0 ? (
            <>
              {/* Di s01, s03, s04: Smartphone & Bantal Perangkap di kasur (atau ditangan saat s03_mabar) */}
              {f < L03_0 || f >= L04_0 ? (
                <AnimatedGlb
                  kitName="smartphone_swell_rig"
                  frame={0}
                  fps={BATERAI_BANTAL_FPS}
                  startFrame={0}
                  speed={0}
                  timeOffset={phoneSwellSec}
                  loop={false}
                  position={[0.16, 0.60, -0.28]}
                  rotation={[0, -0.25, 0]}
                  scale={0.40}
                />
              ) : (
                /* Saat s03_mabar, hape menyala di pangkuan/tangan Riko + Charger KW memercik & Powerbank Gendut di nakas! */
                <>
                  <AnimatedGlb
                    kitName="smartphone_swell_rig"
                    frame={0}
                    fps={BATERAI_BANTAL_FPS}
                    startFrame={0}
                    speed={0}
                    timeOffset={(f % 40) / 60}
                    loop={false}
                    position={[0.42, 0.88, 0.08]}
                    rotation={[0.85, 0.08, 0]}
                    scale={0.36}
                  />
                  <AnimatedGlb
                    kitName="charger_spark_rig"
                    frame={f}
                    fps={BATERAI_BANTAL_FPS}
                    startFrame={L03_0}
                    speed={1.2}
                    loop
                    position={[1.55, 0.58, -0.30]}
                    rotation={[0, -0.35, 0]}
                    scale={0.68}
                  />
                  <ElectricArcBolt start={[1.30, 0.72, -0.22]} end={[1.42, 0.65, -0.28]} frame={f} branches={3} jagged={0.07} thickness={0.012} color="#fef08a" />
                  <SparkStream origin={[1.34, 0.66, -0.24]} dir={[-0.6, 0.5, 0.4]} time={sec} intensity={0.75} count={14} />
                  <AnimatedGlb
                    kitName="powerbank_puffy_rig"
                    frame={f}
                    fps={BATERAI_BANTAL_FPS}
                    startFrame={L03_0}
                    speed={1.0}
                    loop
                    position={[1.78, 0.58, -0.06]}
                    rotation={[0, -0.45, 0]}
                    scale={0.36}
                  />
                </>
              )}

              {/* Rig Bantal Penindih & Penjebak Panas di s01 & s04 */}
              {(f < L02_0 || (f >= L04_0 && f < L05_0)) && (
                <AnimatedGlb
                  kitName="pillow_trap_rig"
                  frame={0}
                  fps={BATERAI_BANTAL_FPS}
                  startFrame={0}
                  speed={0}
                  timeOffset={pillowTrapSec}
                  loop={false}
                  position={[0.16, 0.62, -0.30]}
                  rotation={[0, 0.12, 0]}
                  scale={0.88}
                />
              )}
            </>
          ) : (
            /* s05 & s06: Hero Smartphone di Nakas Dekat Kamera agar pembengkakan 4.3x & ledakan 900C mendominasi layar! */
            <>
              <AnimatedGlb
                kitName="smartphone_swell_rig"
                frame={0}
                fps={BATERAI_BANTAL_FPS}
                startFrame={0}
                speed={0}
                timeOffset={phoneSwellSec}
                loop={false}
                position={[f >= L06_1 ? 0.22 : 1.72, f >= L06_1 ? 0.60 : 0.59, f >= L06_1 ? -0.26 : -0.32]}
                rotation={[0, f >= L06_1 ? 0.2 : -0.52, 0]}
                scale={f >= L06_1 ? 0.48 : 0.44}
              />
              {f >= L06_1 && (
                <AnimatedGlb
                  kitName="pillow_trap_rig"
                  frame={0}
                  fps={BATERAI_BANTAL_FPS}
                  startFrame={0}
                  speed={0}
                  timeOffset={pillowTrapSec}
                  loop={false}
                  position={[0.22, 0.63, -0.32]}
                  scale={0.88}
                />
              )}
            </>
          )}

          {/* Panel Suhu Digital di Nakas/Kasur */}
          {f >= L04_0 && (
            <TempMonitor3D
              position={f >= L06_1 ? [0.25, 1.92, -0.58] : [1.62, 1.02, -0.45]}
              rotation={[0, f >= L06_1 ? 0 : -0.48, 0]}
              tempC={tempDisplay}
              label={f >= L06_1 ? "THERMAL RUNAWAY!" : f >= L05_0 ? "GAS TERJEBAK" : "PANAS TERKURUNG"}
              accent={f >= L06_1 ? "#ef4444" : f >= L05_0 ? "#f97316" : "#facc15"}
              scale={f >= L06_1 ? 0.56 : 0.32}
            />
          )}

          {/* Karakter Riko & Bima di Kamar */}
          <RetroCard
            p={rikoPose}
            position={
              f < L02_0
                ? [-0.52, 0.34, -0.48]
                : f < L04_0
                ? [0.32, 0.42, -0.18]
                : f < L06_0
                ? [0.68, 0.02, 0.15]
                : [lerp(0.82, 1.28, clamp01((f - L06_1) / 36)), 0.02 + Math.sin(clamp01((f - L06_1) / 36) * Math.PI) * 0.45, 0.30]
            }
            height={1.68}
            card={CARD_PBR}
          />
          {f >= L01_1 + 10 && f < L02_0 && (
            <ComicVfx kind="shock" position={[-0.45, 2.08, -0.35]} progress={clamp01((f - (L01_1 + 10)) / 70)} size={0.62} />
          )}

          {/* Bima masuk mulai Tahap 1 (termometer), Tahap 2 (tahan tangan Riko), Tahap 3 (bawa APAR semprot api!) */}
          {f >= L04_0 && f < L05_0 && (
            <>
              <RetroCard p={bimaPose} position={[1.28, 0.02, 0.45]} height={1.74} card={CARD_PBR} />
              <RetroInHand p={bimaPose} position={[1.28, 0.02, 0.45]} height={1.74} cam={cam.pos} hand="L" rot={[0, Math.PI, 0]}>
                <ThermoGunProp scale={0.95} laser />
              </RetroInHand>
            </>
          )}
          {f >= L05_0 && f < L06_0 && (
            <RetroCard
              p={bimaPose}
              position={[lerp(2.55, 1.24, e01(clamp01((f - L05_1) / 28))), 0.02, 0.28]}
              height={1.74}
              card={CARD_PBR}
            />
          )}
          {f >= L06_1 && (
            <>
              <RetroCard
                p={bimaPose}
                position={[lerp(-1.45, -0.58, e01(clamp01((f - L06_1) / 32))), 0.02, 0.36]}
                height={1.64}
                card={CARD_PBR}
              />
              <RetroInHand
                p={bimaPose}
                position={[lerp(-1.45, -0.58, e01(clamp01((f - L06_1) / 32))), 0.02, 0.36]}
                height={1.64}
                cam={cam.pos}
                hand="L"
              >
                <AparCarryProp scale={1.0} />
              </RetroInHand>
              {/* Semprotan Busa CO2 APAR dari Bima mengarah ke kobaran api baterai! */}
              {f >= L06_1 + 26 && (
                <AparFoamJet origin={[-0.22, 1.02, 0.30]} dir={[0.78, -0.32, -0.54]} time={sec} power={clamp01((f - (L06_1 + 26)) / 18)} length={1.25} />
              )}
            </>
          )}

          {/* === DETAIL EFEK ASAP, API, PANAS, PERCIK, RETAK & LEDAKAN DI ZONA A === */}
          {/* s01_hook: Asap tipis berputar -> ledakan mini + semburan api + percik */}
          {f < L02_0 && (
            <>
              <DetailedSmokePlume
                origin={[0.16, 0.74, -0.28]}
                time={sec}
                intensity={f < L01_1 + 10 ? 0.88 : 1.32}
                count={26}
                scale={0.92}
                riseHeight={2.15}
                spread={0.62}
              />
              {hookBlastP > 0 && <DetailedExplosionBurst origin={[0.18, 0.74, -0.26]} progress={hookBlastP} scale={0.72} floorY={0.60} />}
              {hookFirePow > 0 && (
                <>
                  <DetailedFireJet origin={[0.18, 0.70, -0.26]} dir={[0.32, 0.92, 0.24]} power={hookFirePow} time={sec} flameLen={1.25} flameRadius={0.20} />
                  <SparkStream origin={[0.20, 0.70, -0.25]} dir={[0.45, 0.75, 0.35]} time={sec} intensity={0.9} count={18} />
                </>
              )}
            </>
          )}

          {/* s04_tahap1: Gelombang panas terkurung bawah bantal + asap tipis */}
          {f >= L04_0 && f < L05_0 && (
            <>
              <ThermalHeatWaves origin={[0.16, 0.62, -0.28]} time={sec} intensity={1.1} width={0.85} />
              <DetailedSmokePlume origin={[0.16, 0.72, -0.28]} time={sec} intensity={0.48} count={16} scale={0.65} riseHeight={1.15} sootDarkness={0.25} />
            </>
          )}

          {/* s05_tahap2: Gas keluar mendesis dari layar retak + KREK! */}
          {f >= L05_0 && f < L06_0 && (
            <>
              <DetailedSmokePlume origin={[1.72, 0.66, -0.28]} dir={[-0.35, 0.9, 0.3]} time={sec} intensity={0.72} count={20} scale={0.55} riseHeight={1.15} sootDarkness={0.18} />
              {f >= L05_0 + 48 && (
                <>
                  <DustBurst origin={[1.72, 0.66, -0.28]} progress={clamp01((f - (L05_0 + 48)) / 42)} count={14} radius={0.55} rise={0.42} size={0.34} color="#e2e8f0" />
                  <ComicVfx kind="bam" label="KREK!" position={[1.72, 0.96, -0.28]} progress={clamp01((f - (L05_0 + 48)) / 58)} size={0.48} />
                </>
              )}
            </>
          )}

          {/* s06_tahap3[1]: LEDAKAN THERMAL RUNAWAY 900°C + SEMBURAN API + BARA + ASAP TEBAL + PETIR! */}
          {f >= L06_1 && (
            <>
              {climaxBlastP > 0 && (
                <DetailedExplosionBurst origin={[0.22, 0.76, -0.26]} progress={climaxBlastP} scale={1.38} floorY={0.58} sparkCount={42} />
              )}
              <DetailedFireJet origin={[0.22, 0.68, -0.26]} dir={[0.14, 0.98, 0.16]} power={climaxFirePow} time={sec} flameLen={1.95} flameRadius={0.28} emberCount={36} />
              <DetailedSmokePlume origin={[0.22, 0.85, -0.26]} time={sec} intensity={1.35} count={34} scale={1.15} riseHeight={2.5} spread={0.95} sootDarkness={0.65} />
              <ElectricArcBolt start={[0.05, 0.72, -0.22]} end={[0.45, 0.85, -0.32]} frame={f} branches={4} jagged={0.16} thickness={0.018} color="#fef08a" />
              <SparkStream origin={[0.24, 0.72, -0.24]} dir={[0.4, 0.8, 0.45]} time={sec} intensity={1.25} count={26} />
            </>
          )}
        </group>
      )}

      {/* ==================== ZONA B (X = 22): MAKRO X-RAY SEL LITHIUM-ION ==================== */}
      {inZoneB && (
        <group position={[22, 0, 0]}>
          {/* Panggung Tech Lab Minimalis */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={darkSlateMat}>
            <planeGeometry args={[14, 12]} />
          </mesh>
          <mesh position={[0, 0.04, 0]} receiveShadow material={steelFrameMat}>
            <boxGeometry args={[4.2, 0.08, 1.9]} />
          </mesh>

          <PapanTeks3D
            position={[0, 1.88, -0.25]}
            rotation={[0, cam.pos[0] > 22 ? 0.24 : -0.24, 0]}
            size={[1.24, 0.38]}
            title={f >= L08_1 ? "SEPARATOR SHUTDOWN!" : f >= L06_0 ? "DENDRIT TUSUK SEPARATOR!" : f >= L04_1 ? "ELEKTROLIT MENDIDIH" : "SEL LITHIUM-ION"}
            subtitle={f >= L08_1 ? "PORI MENUTUP RAPAT · AMAN" : f >= L06_0 ? "KORSLET INTERNAL THERMAL RUNAWAY" : f >= L04_1 ? "GAS H2 / CO2 TEKANAN TINGGI" : "RAMBUT 80 µm  VS  SEPARATOR 20 µm"}
            bg={f >= L06_0 && f < L08_0 ? "#450a0a" : f >= L08_1 ? "#052e16" : "#091428"}
            border={f >= L06_0 && f < L08_0 ? "#ef4444" : f >= L08_1 ? "#4ade80" : "#38bdf8"}
          />

          {/* Rig Cutaway Baterai Beranimasi 28-Channel */}
          <AnimatedGlb
            kitName="battery_cutaway_rig"
            frame={0}
            fps={BATERAI_BANTAL_FPS}
            startFrame={0}
            speed={0}
            timeOffset={cutawaySec}
            loop={false}
            position={[0, 0.08, 0]}
            scale={1.36}
          />
          <BatteryXRayOverlay position={[0, 0.08, 0]} time={sec} opacity={0.88} shutdownMode={f >= L08_1} />

          {/* FX Gelembung Gas Mendidih pada Tahap 1b (s04_1) */}
          {f >= L04_1 && f < L05_0 && (
            <>
              <BoilingGasBubbles origin={[0, 0.82, 0.08]} spread={[1.75, 0.92, 0.38]} time={sec} count={48} size={0.045} color="#fb923c" speed={1.45} />
              <DetailedSmokePlume origin={[0, 1.38, 0.05]} time={sec} intensity={0.68} count={20} scale={0.72} riseHeight={1.3} sootDarkness={0.25} />
            </>
          )}

          {/* FX Percikan & Busur Korslet Merah-Kuning saat Dendrit Menghantam Katoda (s06_0) */}
          {f >= L06_0 && f < L06_1 && (
            <>
              <ElectricArcBolt
                start={[-0.45, 0.85, 0.14]}
                end={[0.68, 0.85, 0.12]}
                frame={f}
                active={f >= L06_0 + 36}
                branches={5}
                jagged={0.18}
                thickness={0.022}
                color="#fef08a"
              />
              {f >= L06_0 + 48 && (
                <>
                  <DetailedFireJet origin={[0.05, 0.78, 0.22]} dir={[0.3, 0.85, 0.4]} power={0.95} time={sec} flameLen={1.05} flameRadius={0.16} />
                  <SparkStream origin={[0.12, 0.82, 0.20]} dir={[0.6, 0.4, 0.5]} time={sec} intensity={1.1} count={22} />
                </>
              )}
            </>
          )}

          {/* Bima di s02 bersama Senter X-Ray menunjuk Pemisah 20um */}
          {f < L03_0 && (
            <>
              <RetroCard p={bimaPose} position={[1.38, 0.04, 0.35]} height={1.68} card={CARD_PBR} />
              <RetroInHand p={bimaPose} position={[1.38, 0.04, 0.35]} height={1.68} cam={cam.pos} hand="L" rot={[0, Math.PI, 0]}>
                <XRayTorchProp scale={0.95} time={sec} />
              </RetroInHand>
            </>
          )}
        </group>
      )}

      {/* ==================== ZONA C (X = 44): STUDIO ANALOGI KERIPIK + TUDUNG O2 ==================== */}
      {inZoneC && (
        <group position={[44, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={tileMat}>
            <planeGeometry args={[14, 12]} />
          </mesh>
          <mesh position={[0, 2.1, -2.5]} receiveShadow material={wallStudioMat}>
            <boxGeometry args={[12, 4.2, 0.14]} />
          </mesh>
          <mesh position={[-4.2, 2.1, 0.5]} receiveShadow material={wallStudioMat}>
            <boxGeometry args={[0.14, 4.2, 8.0]} />
          </mesh>
          <mesh position={[4.2, 2.1, 0.5]} receiveShadow material={wallStudioMat}>
            <boxGeometry args={[0.14, 4.2, 8.0]} />
          </mesh>
          {/* Meja Lab Terang PBR */}
          <mesh position={[0.4, 0.82, 0.0]} castShadow receiveShadow material={deskWoodMat}>
            <boxGeometry args={[4.2, 0.08, 1.35]} />
          </mesh>
          {[
            [-1.55, 0.41, -0.52],
            [2.35, 0.41, -0.52],
            [-1.55, 0.41, 0.52],
            [2.35, 0.41, 0.52],
          ].map((pos, k) => (
            <mesh key={k} position={pos as Vec3} material={steelFrameMat} castShadow>
              <boxGeometry args={[0.09, 0.82, 0.09]} />
            </mesh>
          ))}

          <PapanTeks3D
            position={[f >= L07_1 - 12 ? 1.08 : -0.42, 2.08, -0.68]}
            rotation={[0, f >= L07_1 - 12 ? 0.28 : 0.24, 0]}
            size={[1.22, 0.36]}
            title={f >= L07_1 ? "OKSIGEN INTERNAL (O₂)" : "UJI TEKANAN GAS"}
            subtitle={f >= L07_1 ? "API TETAP HIDUP WALAU TUDUNG DITUTUP!" : "BUNGKUS KERIPIK DI KOMPOR TANPA LUBANG"}
            bg="#0f172a"
            border={f >= L07_1 ? "#4ade80" : "#38bdf8"}
          />

          <KitAsset name="bk_lab_flask" position={[-1.25, 0.86, -0.25]} scale={1.15} />
          <KitAsset name="bk_microscope" position={[2.08, 0.86, -0.28]} scale={1.05} />

          {/* Stasiun 1 (kiri, X=-0.35 lokal): Kompor + Bungkus Keripik Mengembang & POP! */}
          <AnimatedGlb
            kitName="studio_snack_burner"
            frame={f}
            fps={BATERAI_BANTAL_FPS}
            startFrame={L07_0}
            speed={1.0}
            loop={false}
            position={[-0.35, 0.86, 0.05]}
            scale={1.18}
          />
          {snackPopP > 0 && (
            <>
              <ChipPopExplosion origin={[-0.35, 1.32, 0.05]} progress={snackPopP} floorY={0.86} count={34} />
              <DetailedExplosionBurst origin={[-0.35, 1.34, 0.05]} progress={snackPopP} scale={0.55} floorY={0.86} sparkCount={16} />
              <DetailedSmokePlume origin={[-0.35, 1.30, 0.05]} time={sec} intensity={0.75 * (1 - snackPopP * 0.5)} count={18} scale={0.62} riseHeight={1.2} sootDarkness={0.12} fireUnderlit={false} />
              <ComicVfx kind="bam" label="POP!" position={[-0.35, 1.72, 0.05]} progress={snackPopP} size={0.58} />
            </>
          )}

          {/* Stasiun 2 (kanan, X=+1.10 lokal): Baterai Terbakar + Tudung Kaca Turun + Gelembung O2 Terus Keluar! */}
          <group position={[1.10, 0.86, 0.0]}>
            <mesh position={[0, 0.04, 0]} castShadow material={darkSlateMat}>
              <boxGeometry args={[0.72, 0.08, 0.45]} />
            </mesh>
            {f >= L07_1 - 18 && (
              <>
                <DetailedFireJet origin={[0, 0.09, 0]} dir={[0, 1, 0]} power={1.08} time={sec} flameLen={0.88} flameRadius={0.18} emberCount={24} />
                <DetailedSmokePlume origin={[0, 0.35, 0]} time={sec} intensity={0.85} count={20} scale={0.58} riseHeight={0.92} sootDarkness={0.35} />
              </>
            )}
            {f >= L07_1 && (
              <>
                <BoilingGasBubbles origin={[0, 0.38, 0]} spread={[0.52, 0.65, 0.52]} time={sec} count={40} size={0.032} color="#86efac" speed={1.35} />
                <GlassContainmentHood3D position={[0, hoodY - 0.86, 0]} height={1.05} radius={0.54} opacity={0.32} />
              </>
            )}
          </group>

          {/* Bima bereaksi di sebelah kiri studio */}
          <RetroCard p={bimaPose} position={[-1.12, 0.0, 0.25]} height={1.74} card={CARD_PBR} />
        </group>
      )}

      {/* ==================== ZONA D (X = 66): CHIP BMS + MEJA PAGI AMAN + CALLBACK ==================== */}
      {inZoneD && (
        <group position={[66, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={woodFloorMat}>
            <planeGeometry args={[14, 12]} />
          </mesh>
          <mesh position={[-2.9, 2.1, -2.40]} material={wallMorningMat} receiveShadow>
            <boxGeometry args={[3.6, 4.2, 0.14]} />
          </mesh>
          <mesh position={[2.9, 2.1, -2.40]} material={wallMorningMat} receiveShadow>
            <boxGeometry args={[3.6, 4.2, 0.14]} />
          </mesh>
          <mesh position={[0.0, 0.48, -2.40]} material={wallMorningMat} receiveShadow>
            <boxGeometry args={[2.24, 0.96, 0.14]} />
          </mesh>
          <mesh position={[0.0, 3.38, -2.40]} material={wallMorningMat} receiveShadow>
            <boxGeometry args={[2.24, 1.64, 0.14]} />
          </mesh>
          <mesh position={[-4.2, 2.1, 0.5]} material={wallMorningMat} receiveShadow>
            <boxGeometry args={[0.14, 4.2, 8.0]} />
          </mesh>
          <mesh position={[4.2, 2.1, 0.5]} material={wallMorningMat} receiveShadow>
            <boxGeometry args={[0.14, 4.2, 8.0]} />
          </mesh>
          <mesh position={[0.0, 1.80, -2.52]} material={morningSkyMat}>
            <boxGeometry args={[2.5, 2.0, 0.05]} />
          </mesh>
          <KitAsset name="Window_Large1" position={[0.0, 0.94, -2.35]} scale={[2.26, 1.78, 1.0]} />

          {/* Meja Kerja Terbuka PBR */}
          <mesh position={[0.0, 0.84, 0.0]} castShadow receiveShadow material={deskWoodMat}>
            <boxGeometry args={[3.4, 0.08, 1.25]} />
          </mesh>
          {[
            [-1.55, 0.42, -0.50],
            [1.55, 0.42, -0.50],
            [-1.55, 0.42, 0.50],
            [1.55, 0.42, 0.50],
          ].map((pos, k) => (
            <mesh key={k} position={pos as Vec3} material={steelFrameMat} castShadow>
              <boxGeometry args={[0.09, 0.84, 0.09]} />
            </mesh>
          ))}
          <KitAsset name="Houseplant_1" position={[-1.42, 0.88, -0.35]} scale={0.75} />

          <PapanTeks3D
            position={[0.06, 2.08, -0.80]}
            rotation={[0, f >= L09_0 ? 0.22 : -0.20, 0]}
            size={[1.44, 0.42]}
            title={f >= L09_0 ? "JANGAN DITEKAN!" : f < L08_1 ? "CHIP PEMUTUS ARUS" : "MEJA TERBUKA · AMAN!"}
            subtitle={f >= L09_0 ? "BATERAI KEMBUNG = BAHAYA GAS!" : f < L08_1 ? "AUTO CUT-OFF SAAT TERLALU PANAS" : "CHARGER RESMI · 34°C DINGIN"}
            bg={f >= L09_0 ? "#7f1d1d" : "#052e16"}
            border={f >= L09_0 ? "#facc15" : "#4ade80"}
          />

          {/* s08_0: Makro Chip BMS Memutus Saklar Tembaga */}
          {f < L08_1 && (
            <>
              <AnimatedGlb
                kitName="bms_gate_rig"
                frame={f}
                fps={BATERAI_BANTAL_FPS}
                startFrame={L08_0}
                speed={1.0}
                loop={false}
                position={[-0.85, 0.88, 0.15]}
                scale={1.08}
              />
              {f >= L08_0 + 42 && f < L08_0 + 70 && (
                <>
                  <ElectricArcBolt start={[-0.65, 1.05, 0.15]} end={[-0.30, 1.05, 0.15]} frame={f} branches={3} jagged={0.08} thickness={0.015} color="#38bdf8" />
                  <ComicVfx kind="bam" label="KLIK!" position={[-0.45, 1.48, 0.18]} progress={clamp01((f - (L08_0 + 44)) / 32)} size={0.52} color="#22c55e" />
                </>
              )}
            </>
          )}

          {/* s08_2 & s09: Hape Dingin Aman di Meja Terbuka + Kabel Dingin + Kotak Daur Ulang */}
          {f >= L08_2 && (
            <>
              <AnimatedGlb
                kitName="smartphone_swell_rig"
                frame={0}
                fps={BATERAI_BANTAL_FPS}
                startFrame={0}
                speed={0}
                timeOffset={0}
                loop={false}
                position={[0.05, 0.89, 0.08]}
                scale={0.38}
              />
              <ChargingCable3D
                points={[
                  [0.65, 0.90, -0.35],
                  [0.42, 0.90, -0.10],
                  [0.05, 0.90, 0.25],
                ]}
                time={sec}
                hot={0.04}
                radius={0.010}
              />
              <TempMonitor3D position={[-0.68, 1.24, -0.22]} tempC={34} label="SUHU AMAN" accent="#4ade80" scale={0.46} />
              <RecycleBox3D position={[0.82, 0.88, -0.18]} open scale={0.58} />
              <RetroCard p={bimaPose} position={f >= L09_0 ? [-0.54, 0.02, 0.82] : [-0.42, 0.02, 0.90]} height={1.74} card={CARD_PBR} />
            </>
          )}

          {/* s09_callback: Riko jalan masuk menenteng Powerbank Gendut seukuran roti bantal & Bima semprot APAR! */}
          {f >= L09_0 && (
            <>
              <RetroCard
                p={rikoPose}
                position={[lerp(1.65, 0.56, e01(clamp01((f - L09_0) / 55))), 0.02, 0.86]}
                height={1.70}
                card={CARD_PBR}
              />
              <RetroInHand
                p={rikoPose}
                position={[lerp(1.65, 0.56, e01(clamp01((f - L09_0) / 55))), 0.02, 0.86]}
                height={1.70}
                cam={cam.pos}
                hand="L"
                off={[-0.24, -0.02, 0.14]}
                rot={[0.55, 0.35, 0]}
              >
                <AnimatedGlb kitName="powerbank_puffy_rig" frame={f} fps={BATERAI_BANTAL_FPS} loop scale={0.42} />
              </RetroInHand>
              <ComicVfx kind="shock" position={[lerp(1.61, 0.52, e01(clamp01((f - L09_0) / 55))), 1.98, 0.90]} progress={clamp01((f - (L09_0 + 25)) / 110)} size={0.58} />
              <DetailedSmokePlume origin={[lerp(1.40, 0.30, e01(clamp01((f - L09_0) / 55))), 1.15, 0.98]} time={sec} intensity={0.45} count={12} scale={0.45} riseHeight={0.85} sootDarkness={0.15} />

              <RetroInHand p={bimaPose} position={[-0.54, 0.02, 0.82]} height={1.74} cam={cam.pos} hand="R">
                <AparCarryProp scale={0.95} />
              </RetroInHand>
              {f >= L09_0 + 42 && (
                <AparFoamJet origin={[-0.18, 1.04, 0.84]} dir={[0.96, 0.04, 0.05]} time={sec} power={clamp01((f - (L09_0 + 42)) / 18) * 1.05} length={0.95} />
              )}
            </>
          )}
        </group>
      )}

      {/* Transisi Uap 3D Antar Zona */}
      {wZoneAtoB1 > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wZoneAtoB1} />}
      {wZoneBtoA2 > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wZoneBtoA2} />}
      {wZoneAtoC > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wZoneAtoC} />}
      {wZoneCtoD > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={wZoneCtoD} />}

      {/* Pasca-Proses Hybrid PBR Tajam 1080p (Bebas DoF 360p Blur!) + Preload 4 HDRI */}
      <CinePost
        look={{
          exposure: inZoneC ? 1.02 : inZoneD ? 0.98 : inZoneB ? 0.96 : 0.95,
          env: inZoneC ? 0.66 : inZoneD ? 0.62 : inZoneB ? 0.58 : 0.52,
          hdri: hdriMood,
          preloadHdris: BATERAI_HDRIS,
          hdriBackground: true,
          hdriBlur: 0.015,
          ao: 0.88,
          aoRadius: 0.58,
          bloom: 0.08,
        }}
      />
    </KitProvider>
  );
};

/* ------------------------------------------------------------------ HUD Progres 3 Tahap & Callout Diegetik */
const HudBateraiBantal: React.FC<{ f: number }> = ({ f }) => {
  const cam = useMemo(() => getCamAt(f), [f]);
  const showEsc = f >= L04_0 && f < L07_0;
  const stage = f >= L06_0 ? 3 : f >= L05_0 ? 2 : 1;
  const stageText =
    stage === 1
      ? "55°C · PANAS TERKURUNG"
      : stage === 2
      ? "85°C · BATERAI KEMBUNG!"
      : f >= L06_1
      ? "900°C · API THERMAL RUNAWAY!"
      : "130°C · DENDRIT MENUSUK!";
  const barCol = stage === 1 ? "#facc15" : stage === 2 ? "#f97316" : "#ef4444";

  let badge: { text: string; bg: string; fg: string; top: number } | null = null;
  if (f >= L02_1 && f < L03_0) {
    badge = { text: "PEMISAH CUMA 20 µm · 1/4 RAMBUT!", bg: "#38bdf8", fg: "#082f49", top: 165 };
  } else if (f >= L08_1 && f < L08_2) {
    badge = { text: "PORI SEPARATOR TERKUNCI · AMAN", bg: "#4ade80", fg: "#052e16", top: 170 };
  } else if (f >= L09_0 + 48) {
    badge = { text: "AWAS! BUKAN MAINAN EMPUK!", bg: "#facc15", fg: "#1c1917", top: 185 };
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {showEsc && (
        <div
          style={{
            position: "absolute",
            top: 120,
            left: "50%",
            transform: "translateX(-50%)",
            width: 650,
            padding: "14px 24px",
            borderRadius: 20,
            background: "rgba(15, 23, 42, 0.90)",
            border: `3px solid ${barCol}`,
            boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
            fontFamily: "Inter, sans-serif",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ color: "#f8fafc", fontWeight: 900, fontSize: 22, letterSpacing: 1 }}>
              BAHAYA BATERAI · TAHAP {stage}/3
            </span>
            <span style={{ color: barCol, fontWeight: 900, fontSize: 22 }}>{stageText}</span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                style={{
                  flex: 1,
                  height: 11,
                  borderRadius: 6,
                  background: k <= stage ? barCol : "rgba(148,163,184,0.28)",
                }}
              />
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
            padding: "10px 26px",
            borderRadius: 999,
            background: badge.bg,
            color: badge.fg,
            fontFamily: "Inter, Arial Black, sans-serif",
            fontWeight: 900,
            fontSize: 26,
            boxShadow: "0 6px 22px rgba(0,0,0,0.35)",
            whiteSpace: "nowrap",
          }}
        >
          {badge.text}
        </div>
      )}

      {/* Callout Penunjuk presisi ke Skala Rambut vs Separator pada s02_xray */}
      {f >= L02_1 + 12 && f < L03_0 && (
        <ScreenCallout
          worldPos={[22.0, 0.85, 0.14]}
          cam={cam}
          label="SEPARATOR 20 µm"
          sublabel="Seperempat tebal rambut (80 µm)"
          color="#38bdf8"
          offset={[-130, -85]}
          progress={clamp01((f - (L02_1 + 12)) / 24)}
        />
      )}
    </AbsoluteFill>
  );
};

export const KompleksBateraiBantal: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        dpr={1}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        camera={{ fov: 44, near: 0.1, far: 300, position: [1.85, 1.85, 2.55] }}
      >
        <DuniaBateraiBantal />
      </ThreeCanvas>
      <HudBateraiBantal f={f} />
    </AbsoluteFill>
  );
};
