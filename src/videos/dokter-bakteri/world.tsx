/* ================================================================== */
/* Dunia 3D 60 fps "DOKTER MINUM BAKTERI?" (Dr. Barry Marshall 1984)  */
/* Full Kit CC0 (interior/, food/, city/, nature/), 7 PBR tekstur     */
/* maps, 5 Poly Haven HDRI, kamera diagonal dinamis, FX kaya,         */
/* & Standar Gerakan Hidup penuh (faceAt + bodyAt + lipSync §2b).     */
/* ================================================================== */
import React, { useMemo } from "react";
import type * as THREE from "three";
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
  atSceneOf,
  clamp01,
  e01,
  lerp,
  progOf,
  t30,
  toSec,
} from "../../engine";
import type { HdriMood, KitInstance, SceneSpan, TimingLine } from "../../engine";
import {
  CARD,
  RetroCard,
  RetroInHand,
  bodyAt,
  faceAt,
  lipSync,
  type BodyOpts,
  type FaceOpts,
  type RetroParams,
  type Wd,
} from "../../characters";
import { RetroSky, pbrMat, usePbrTextures } from "../../style";
import { ARA_LAB, BARRY, FIGURAN, PROF_RIVAL, ROBIN, TOKO_ANALOGI } from "./cast";
import {
  BeakerBakteri,
  BotolAntasida,
  CawanPetri,
  DioramaLendirMacro,
  KapsulAntibiotik,
  KertasRiset,
  MedaliNobel,
  MikroskopDanMonitor,
  PapanTeks3D,
  PayungPerisai,
  XRayLambung,
} from "./props";
import timing from "./data/timing.json";

export const DOKTER_BAKTERI_FPS = timing.fps; // 60 fps
export const DOKTER_BAKTERI_FRAMES = timing.total;

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES = timing.lines as TimingLine[];

const at = (name: string, frac: number) => atSceneOf(SCENES, name, frac);
const prog = (f: number, name: string) => progOf(SCENES, f, name);
const wipeProg = (f: number, center: number, halfWin = 14) => clamp01((f - (center - halfWin)) / (halfWin * 2));

const lineWords = (scene: string, idx: number): Wd[] => {
  const ln = LINES.find((l) => l.scene === scene && l.idx === idx);
  if (!ln?.words) return [];
  return ln.words.map((w) => ({
    w: w.w,
    s: w.from / DOKTER_BAKTERI_FPS,
    e: w.to / DOKTER_BAKTERI_FPS,
  }));
};

const DIALOGUE_WORDS = {
  rivalDogma: lineWords("s03_dogma", 0),
  araBiopsy: lineWords("s06_hari10", 1),
  barryCallback: lineWords("s10_nobel", 1),
};

function mergeLife(
  who: RetroParams,
  f: number,
  fo: FaceOpts,
  bo: BodyOpts,
  extra: Partial<RetroParams> = {},
): RetroParams {
  const body = bodyAt(f, { fps: DOKTER_BAKTERI_FPS, ...bo });
  const face = faceAt(f, { fps: DOKTER_BAKTERI_FPS, ...fo });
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

function getCamAt(f: number): Cam {
  const c2 = SCENES.s02_ditolak.from;
  const c4 = SCENES.s04_hari1.from;
  const c6 = SCENES.s06_hari10.from;
  const c7 = SCENES.s07_analogi.from;
  const c8 = SCENES.s08_fisika.from;
  const c9 = SCENES.s09_sembuh.from;
  const c10 = SCENES.s10_nobel.from;

  const keys: CamKey[] = [
    // Shot 1 (Zone 1 Lab — s01_minum): Low diagonal 3/4 hero Barry + beaker → sapuan lebar ke Robin & Rival
    [0, 0.42, 1.18, 3.05, 0.12, 1.15, 0.35, 44],
    [at("s01_minum", 0.42), 0.34, 1.24, 2.95, 0.12, 1.16, 0.35, 43],
    [at("s01_minum", 0.75), -0.35, 1.48, 5.20, 0.0, 1.12, -0.25, 46],
    [c2 - 1, -0.30, 1.50, 5.25, 0.02, 1.12, -0.25, 46],

    // Shot 2 (Zone 2 Congress — s02_ditolak & s03_dogma): Diagonal 2-shot (+ meja junk food dogma) → X-Ray pH 1.5
    [c2, 17.45, 1.44, 4.45, 17.80, 1.12, 0.05, 45],
    [at("s02_ditolak", 0.78), 18.45, 1.40, 4.10, 17.98, 1.12, 0.15, 44],
    [at("s03_dogma", 0.25), 18.55, 1.38, 3.90, 18.02, 1.12, 0.20, 43],
    [at("s03_dogma", 0.65), 17.95, 1.26, 3.55, 17.95, 1.06, 1.15, 39],
    [c4 - 1, 17.95, 1.22, 3.35, 17.95, 1.05, 1.15, 38],

    // Shot 3 (Zone 3 Klinik — s04_hari1 & s05_hari5): Tracking walk-in → diagonal low close-up mual + X-Ray koloni
    [c4, 35.42, 1.44, 4.35, 35.82, 1.12, 0.15, 45],
    [at("s04_hari1", 0.75), 36.18, 1.44, 4.15, 35.95, 1.12, 0.05, 44],
    [at("s05_hari5", 0.35), 35.42, 1.24, 3.72, 35.88, 1.08, 0.45, 42],
    [c6 - 1, 35.60, 1.26, 3.50, 35.90, 1.08, 0.50, 40],

    // Shot 4 (Zone 1 Lab Biopsi — s06_hari10): Dramatic diagonal push-in ke Barry + Ara + monitor positif
    [c6, -0.35, 1.44, 4.25, 0.02, 1.15, -0.05, 44],
    [at("s06_hari10", 0.52), 0.22, 1.36, 3.90, 0.02, 1.16, -0.08, 43],
    [c7 - 1, 0.28, 1.38, 3.72, 0.04, 1.18, -0.10, 42],

    // Shot 5 (Zone 4a Analogi — s07_analogi): Orbit taman cerah terbuka + trotoar + karpet pelindung + payung
    [c7, 55.25, 1.48, 4.70, 56.0, 1.24, 0.20, 45],
    [at("s07_analogi", 0.55), 56.60, 1.38, 4.45, 56.0, 1.22, 0.20, 44],
    [c8 - 1, 56.45, 1.36, 4.32, 56.0, 1.22, 0.20, 44],

    // Shot 6 (Zone 4b Macro Fisika — s08_fisika): Curved macro orbit diorama selaput lendir + perisai urease
    [c8, 68.65, 1.58, 2.68, 68.0, 1.05, 0.0, 38],
    [at("s08_fisika", 0.55), 67.38, 1.36, 2.48, 68.0, 1.05, 0.0, 36],
    [c9 - 1, 68.15, 1.40, 2.35, 68.0, 1.08, 0.0, 35],

    // Shot 7 (Zone 1 Lab Sembuh — s09_sembuh): Morning sunlit Lab diagonal glide ke Barry kapsul + XRay biru
    [c9, -0.40, 1.36, 4.30, 0.02, 1.14, 0.35, 45],
    [at("s09_sembuh", 0.58), 0.38, 1.40, 4.05, 0.02, 1.14, 0.35, 45],
    [c10 - 1, 0.32, 1.36, 3.98, 0.04, 1.15, 0.35, 44],

    // Shot 8 (Zone 5 Panggung Nobel — s10_nobel): Low-angle triumph sweep → diagonal callback antasida 2-shot
    [c10, 83.35, 1.22, 4.85, 84.0, 1.30, -0.15, 46],
    [at("s10_nobel", 0.45), 84.22, 1.44, 4.30, 84.0, 1.16, 0.15, 45],
    [at("s10_nobel", 0.65), 84.32, 1.38, 4.12, 84.0, 1.14, 0.25, 44],
    [DOKTER_BAKTERI_FRAMES - 1, 84.25, 1.38, 4.02, 84.0, 1.15, 0.25, 44],
  ];

  const cuts = [c2, c4, c6, c7, c8, c9, c10];
  let c = evaluateCamShots(keys, f, DOKTER_BAKTERI_FRAMES, cuts, 14);
  c = addSteadicamBreathing(c, t30(f));
  c = addTremor(c, f, 20, 130, { amp: 0.022, freqX: 0.72, freqY: 0.94, decay: true });
  c = addTremor(c, f, SCENES.s05_hari5.from + 35, SCENES.s06_hari10.from - 20, { amp: 0.026, freqX: 0.85, freqY: 1.05 });
  c = addTremor(c, f, at("s06_hari10", 0.45), at("s06_hari10", 0.82), { amp: 0.032, freqX: 0.95, freqY: 1.15, decay: true });
  c = addTremor(c, f, at("s10_nobel", 0.68), at("s10_nobel", 0.95), { amp: 0.020, freqX: 0.8, freqY: 1.0, decay: true });
  return c;
}

const CARD_PBR = {
  ...CARD,
  faceCam: true,
  tint: "#fffdf8",
  shade: "#b8b4cc",
  rim: "#ffe4a8",
  lightSide: 1,
  contactShadow: true,
  contactShadowOpacity: 0.42,
};

/** 40 aset CC0 ringan (.glb terkompresi) dari 4 kategori (interior, food, city, nature) */
const LAB_ASSETS: Record<string, string> = {
  Desk: "models/kit/interior/Desk.glb",
  OfficeChair: "models/kit/interior/OfficeChair.glb",
  Bookshelf: "models/kit/interior/Bookshelf.glb",
  Kitchen_Fridge: "models/kit/interior/Kitchen_Fridge.glb",
  Kitchen_Cabinet1: "models/kit/interior/Kitchen_Cabinet1.glb",
  Kitchen_Sink: "models/kit/interior/Kitchen_Sink.glb",
  Kitchen_2Drawers: "models/kit/interior/Kitchen_2Drawers.glb",
  Drawer_1: "models/kit/interior/Drawer_1.glb",
  Bathroom_Sink: "models/kit/interior/Bathroom_Sink.glb",
  Houseplant_1: "models/kit/interior/Houseplant_1.glb",
  Houseplant_4: "models/kit/interior/Houseplant_4.glb",
  Trashcan_Small1: "models/kit/interior/Trashcan_Small1.glb",
  Door_1: "models/kit/interior/Door_1.glb",
  Window_Large1: "models/kit/interior/Window_Large1.glb",
  Bed_Single: "models/kit/interior/Bed_Single.glb",
  NightStand_1: "models/kit/interior/NightStand_1.glb",
  Table_RoundLarge: "models/kit/interior/Table_RoundLarge.glb",
  Chair_1: "models/kit/interior/Chair_1.glb",
  Chair_2: "models/kit/interior/Chair_2.glb",
  Stool: "models/kit/interior/Stool.glb",
  Light_Floor1: "models/kit/interior/Light_Floor1.glb",
  Light_Desk: "models/kit/interior/Light_Desk.glb",
  Light_Ceiling1: "models/kit/interior/Light_Ceiling1.glb",
  Carpet_1: "models/kit/interior/Carpet_1.glb",

  Burger: "models/kit/food/Burger.glb",
  Pizza_Slice: "models/kit/food/Pizza_Slice.glb",
  KetchupBottle: "models/kit/food/KetchupBottle.glb",
  Plate: "models/kit/food/Plate.glb",
  Apple: "models/kit/food/Apple.glb",
  Soda: "models/kit/food/Soda.glb",

  Sidewalk_Straight_3m: "models/kit/city/Sidewalk_Straight_3m.glb",
  painted_wooden_bench: "models/kit/city/painted_wooden_bench.glb",
  street_lamp_01: "models/kit/city/street_lamp_01.glb",
  Prop_Planter_Single: "models/kit/city/Prop_Planter_Single.glb",

  PineTree_1: "models/kit/nature/PineTree_1.glb",
  PineTree_2: "models/kit/nature/PineTree_2.glb",
  BirchTree_1: "models/kit/nature/BirchTree_1.glb",
  MapleTree_1: "models/kit/nature/MapleTree_1.glb",
  Bush_Large: "models/kit/nature/Bush_Large.glb",
  Rock_1: "models/kit/nature/Rock_1.glb",
};

/* ------------------------------------------------------------------ Pembantu Ruang Terbungkus Rapi */
const RoomShell: React.FC<{
  xCenter: number;
  floorMat: THREE.Material;
  wallColor?: string;
  backMat?: THREE.Material;
  sideMat?: THREE.Material;
  width?: number;
  depth?: number;
  height?: number;
  openSky?: boolean;
}> = ({ xCenter, floorMat, wallColor = "#e2e8f0", backMat, sideMat, width = 14, depth = 11, height = 4.6, openSky = false }) => {
  const mWall = useMemo(() => pbrMat({ color: wallColor, rough: 0.88, metal: 0.02 }), [wallColor]);
  const mCeiling = useMemo(() => pbrMat({ color: "#cbd5e1", rough: 0.9, metal: 0 }), []);
  return (
    <group position={[xCenter, 0, 0]}>
      <mesh position={[0, -0.05, 0.5]} receiveShadow material={floorMat}>
        <boxGeometry args={[width + 6, 0.1, depth + 6]} />
      </mesh>
      {!openSky && (
        <>
          <mesh position={[0, height / 2, -4.0]} receiveShadow material={backMat ?? mWall}>
            <boxGeometry args={[width + 1, height, 0.2]} />
          </mesh>
          <mesh position={[-width / 2, height / 2, 0.5]} receiveShadow material={sideMat ?? mWall}>
            <boxGeometry args={[0.2, height, depth]} />
          </mesh>
          <mesh position={[width / 2, height / 2, 0.5]} receiveShadow material={sideMat ?? mWall}>
            <boxGeometry args={[0.2, height, depth]} />
          </mesh>
          <mesh position={[0, height, 0.5]} material={mCeiling}>
            <boxGeometry args={[width + 1, 0.15, depth]} />
          </mesh>
        </>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ Jendela Interior + Pijar Langit Luar */
const SunWindow: React.FC<{ position: [number, number, number]; night?: boolean }> = ({ position, night = false }) => {
  const mGlow = useMemo(
    () =>
      pbrMat({
        color: night ? "#0f172a" : "#bae6fd",
        emissive: night ? "#1e3a8a" : "#7dd3fc",
        ei: night ? 0.55 : 0.85,
        rough: 0.2,
      }),
    [night],
  );
  return (
    <group position={position}>
      <mesh position={[0, 0.46, -0.02]} material={mGlow}>
        <planeGeometry args={[0.92, 0.84]} />
      </mesh>
      <KitAsset name="Window_Large1" position={[0, 0, 0]} />
    </group>
  );
};

/* ------------------------------------------------------------------ Scene 3D Utama */
const SceneDokterBakteri3D: React.FC<{ f: number }> = ({ f }) => {
  const sec = toSec(f, DOKTER_BAKTERI_FPS);

  // 7 set tekstur PBR multi-peta dari public/textures/pbr/
  const labTiles = usePbrTextures("textures/pbr/tiles_kitchen", { repeat: [6, 5], hasAo: false });
  const woodFloor = usePbrTextures("textures/pbr/wood_planks", { repeat: [6, 5] });
  const brickWall = usePbrTextures("textures/pbr/brick", { repeat: [5, 2] });
  const steelTex = usePbrTextures("textures/pbr/metal_brushed", { repeat: [2, 1], hasAo: false });
  const concreteTex = usePbrTextures("textures/pbr/concrete", { repeat: [4, 2] });
  const fabricTex = usePbrTextures("textures/pbr/fabric", { repeat: [4, 2], hasAo: false });
  const grassTex = usePbrTextures("textures/pbr/grass_ground", { repeat: [8, 6] });

  const mLabFloor = useMemo(() => pbrMat({ map: labTiles.map, normalMap: labTiles.normalMap, roughnessMap: labTiles.roughnessMap, rough: 0.45, metal: 0.05 }), [labTiles]);
  const mWoodFloor = useMemo(() => pbrMat({ map: woodFloor.map, normalMap: woodFloor.normalMap, roughnessMap: woodFloor.roughnessMap, aoMap: woodFloor.aoMap, aoChannel: 0, rough: 0.65, metal: 0.05 }), [woodFloor]);
  const mBrick = useMemo(() => pbrMat({ color: "#e5dcd4", map: brickWall.map, normalMap: brickWall.normalMap, roughnessMap: brickWall.roughnessMap, aoMap: brickWall.aoMap, aoChannel: 0, rough: 0.9, metal: 0 }), [brickWall]);
  const mSteel = useMemo(() => pbrMat({ map: steelTex.map, normalMap: steelTex.normalMap, roughnessMap: steelTex.roughnessMap, rough: 0.3, metal: 0.85, envIntensity: 0.95 }), [steelTex]);
  const mConcreteWall = useMemo(() => pbrMat({ color: "#e0f2fe", map: concreteTex.map, normalMap: concreteTex.normalMap, roughnessMap: concreteTex.roughnessMap, aoMap: concreteTex.aoMap, aoChannel: 0, rough: 0.85, metal: 0.02 }), [concreteTex]);
  const mCurtainBlue = useMemo(() => pbrMat({ color: "#1e3a5f", map: fabricTex.map, normalMap: fabricTex.normalMap, roughnessMap: fabricTex.roughnessMap, rough: 0.85, metal: 0.04 }), [fabricTex]);
  const mNobelStage = useMemo(() => pbrMat({ color: "#1e1b4b", map: fabricTex.map, normalMap: fabricTex.normalMap, roughnessMap: fabricTex.roughnessMap, rough: 0.72, metal: 0.12 }), [fabricTex]);
  const mRedCarpet = useMemo(() => pbrMat({ color: "#991b1b", map: fabricTex.map, normalMap: fabricTex.normalMap, roughnessMap: fabricTex.roughnessMap, rough: 0.78, metal: 0.04 }), [fabricTex]);
  const mCarpetShield = useMemo(() => pbrMat({ color: "#fde68a", map: fabricTex.map, normalMap: fabricTex.normalMap, roughnessMap: fabricTex.roughnessMap, rough: 0.65, metal: 0.05, emissive: "#f59e0b", ei: 0.16 }), [fabricTex]);
  const mGrass = useMemo(() => pbrMat({ color: "#65a30d", map: grassTex.map, normalMap: grassTex.normalMap, roughnessMap: grassTex.roughnessMap, aoMap: grassTex.aoMap, aoChannel: 0, rough: 0.92, metal: 0.0 }), [grassTex]);
  const mLabTop = useMemo(() => pbrMat({ color: "#1e293b", rough: 0.25, metal: 0.35, envIntensity: 0.65 }), []);

  // Rentang adegan & progres
  const p1 = prog(f, "s01_minum");
  const p2 = prog(f, "s02_ditolak");
  const p3 = prog(f, "s03_dogma");
  const p5 = prog(f, "s05_hari5");
  const p6 = prog(f, "s06_hari10");
  const p7 = prog(f, "s07_analogi");
  const p8 = prog(f, "s08_fisika");
  const p9 = prog(f, "s09_sembuh");
  const p10 = prog(f, "s10_nobel");

  // Zona aktif untuk culling hemat GPU
  const inZoneLab = f < SCENES.s02_ditolak.from || (f >= SCENES.s06_hari10.from && f < SCENES.s07_analogi.from) || (f >= SCENES.s09_sembuh.from && f < SCENES.s10_nobel.from);
  const inZoneCongress = f >= SCENES.s02_ditolak.from && f < SCENES.s04_hari1.from;
  const inZoneClinic = f >= SCENES.s04_hari1.from && f < SCENES.s06_hari10.from;
  const inZoneAnalogi = f >= SCENES.s07_analogi.from && f < SCENES.s08_fisika.from;
  const inZoneMacro = f >= SCENES.s08_fisika.from && f < SCENES.s09_sembuh.from;
  const inZoneNobel = f >= SCENES.s10_nobel.from;

  // Kursi instanced di Kongres & Nobel memakai Chair_2 mewah
  const congressChairs = useMemo<KitInstance[]>(
    () => [
      { position: [16.3, 0, -1.5], rotation: [0, 0.25, 0], scale: 1.0 },
      { position: [16.5, 0, 0.4], rotation: [0, 0.35, 0], scale: 1.0 },
      { position: [19.6, 0, -1.5], rotation: [0, -0.25, 0], scale: 1.0 },
      { position: [19.4, 0, 0.4], rotation: [0, -0.35, 0], scale: 1.0 },
    ],
    [],
  );
  const nobelChairs = useMemo<KitInstance[]>(
    () => [
      { position: [82.2, 0, -1.3], rotation: [0, 0.25, 0], scale: 1.0 },
      { position: [82.5, 0, 0.6], rotation: [0, 0.35, 0], scale: 1.0 },
      { position: [85.8, 0, -1.3], rotation: [0, -0.25, 0], scale: 1.0 },
      { position: [85.5, 0, 0.6], rotation: [0, -0.35, 0], scale: 1.0 },
    ],
    [],
  );

  /* ---- 1. Jalur Kamera Sinematik Per-Shot (roll = 0 + Steadicam + Tremor 60 fps) */
  const cam = useMemo<Cam>(() => getCamAt(f), [f]);

  /* ---- 2. Pose Tokoh Berstandar Gerakan Hidup (§2b: faceAt + bodyAt + lipSync + walk berbobot) */
  const c2 = SCENES.s02_ditolak.from;
  const c4 = SCENES.s04_hari1.from;
  const c6 = SCENES.s06_hari10.from;
  const c7 = SCENES.s07_analogi.from;
  const c9 = SCENES.s09_sembuh.from;
  const c10 = SCENES.s10_nobel.from;

  const barryLabPose = useMemo<RetroParams>(() => {
    if (f < c2) {
      const sip = e01(clamp01(p1 / 0.42));
      const gulpMeringis = p1 < 0.55;
      return mergeLife(
        BARRY,
        f,
        {
          seed: 101,
          moods: [
            [0, "curiga"],
            [at("s01_minum", 0.48), "kaget"],
          ],
          hits: [[at("s01_minum", 0.35), "shake", 0.7]],
        },
        {
          seed: 101,
          stances: [[0, "tegang"]],
          gestures: [[at("s01_minum", 0.52), "shrug", 0.5]],
        },
        {
          armR: [lerp(82, 118, sip), lerp(40, 22, sip)],
          armL: [-22, 16],
          headTilt: lerp(-6, -14, sip),
          sweat: gulpMeringis,
          ...(gulpMeringis ? { expr: "meringis", mouth: undefined } : {}),
        },
      );
    }
    if (inZoneLab && f >= c6 && f < c7) {
      return mergeLife(
        BARRY,
        f,
        {
          seed: 106,
          moods: [[c6, "kaget"]],
          hits: [[c6 + 42, "shake", 0.9]],
        },
        {
          seed: 106,
          stances: [[c6, "tegang"]],
          gestures: [[c6 + 40, "shrug", 0.85]],
        },
        { turn: 0.25, sweat: true },
      );
    }
    // s09_sembuh: menelan antibiotik → cheer penuh semangat!
    const swallow = e01(clamp01((p9 - 0.16) / 0.32));
    const curedCheer = p9 > 0.52;
    return mergeLife(
      BARRY,
      f,
      {
        seed: 109,
        moods: [
          [c9, "curiga"],
          [at("s09_sembuh", 0.48), "senang"],
        ],
        hits: [[at("s09_sembuh", 0.55), "nod", 1.0]],
      },
      {
        seed: 109,
        stances: [
          [c9, "tegak"],
          [at("s09_sembuh", 0.50), "senang"],
        ],
        gestures: [
          [c9 + 18, "think", 0.8],
          [at("s09_sembuh", 0.54), "cheer", 1.0],
        ],
      },
      !curedCheer
        ? { armR: [lerp(35, 118, swallow), lerp(35, 22, swallow)] }
        : {},
    );
  }, [c2, c6, c7, c9, f, inZoneLab, p1, p9]);

  // Kongres: Barry jalan masuk menyamping (sideR) lalu memaparkan KertasRiset
  const barryCongressWalkK = e01(clamp01((f - c2) / 52));
  const barryCongressX = lerp(16.92, 17.52, barryCongressWalkK);
  const barryCongressPose = useMemo<RetroParams>(() => {
    const walkedIn = f > c2 + 54;
    return mergeLife(
      BARRY,
      f,
      {
        seed: 201,
        moods: [
          [c2, "nyengir"],
          [at("s02_ditolak", 0.35), "curiga"],
        ],
        hits: [[at("s02_ditolak", 0.40), "tilt", 0.9]],
      },
      {
        seed: 201,
        stances: [
          [c2, "tegak"],
          [at("s02_ditolak", 0.42), "tegang"],
        ],
        gestures: [[c2 + 65, "emph", 0.85]],
        walk: { from: c2, to: c2 + 52, pace: 1.45, view: "sideR" },
      },
      walkedIn
        ? { turn: 0.25, armR: [42, 34], ...(p2 > 0.35 && p2 < 0.85 ? { expr: "sedih" } : {}) }
        : {},
    );
  }, [c2, f, p2]);

  const rivalCongressPose = useMemo<RetroParams>(() => {
    const raiseAntacid = p3 > 0.14;
    return mergeLife(
      PROF_RIVAL,
      f,
      {
        seed: 202,
        moods: [
          [c2, "sombong"],
          [SCENES.s03_dogma.from, "tertawa"],
        ],
        talk: lipSync(sec, DIALOGUE_WORDS.rivalDogma),
        hits: [
          [at("s02_ditolak", 0.38), "shake", 0.85],
          [SCENES.s03_dogma.from + 20, "nod", 0.8],
        ],
      },
      {
        seed: 202,
        stances: [[c2, "sombong"]],
        gestures: [
          [at("s02_ditolak", 0.36), "shrug", 0.7],
          [SCENES.s03_dogma.from + 12, "emph", 0.95],
        ],
      },
      {
        turn: -0.25,
        ...(raiseAntacid ? { armR: [74, 24], armL: [-30, 18] } : {}),
      },
    );
  }, [c2, f, p3, sec]);

  // Klinik: Barry jalan masuk ke depan lalu santai -> kram perut hari 5
  const barryClinicWalkK = e01(clamp01((f - c4) / 58));
  const barryClinicPos: [number, number, number] = [lerp(35.12, 35.56, barryClinicWalkK), 0, lerp(0.85, 0.35, barryClinicWalkK)];
  const barryClinicPose = useMemo<RetroParams>(() => {
    const inDay5 = f >= SCENES.s05_hari5.from;
    const sick = inDay5 ? e01(clamp01(p5 / 0.35)) : 0;
    return mergeLife(
      BARRY,
      f,
      {
        seed: 301,
        moods: [
          [c4, "senang"],
          [SCENES.s05_hari5.from, "marah"],
        ],
        hits: [
          [c4 + 70, "nod", 0.8],
          [SCENES.s05_hari5.from + 16, "shake", 1.0],
        ],
      },
      {
        seed: 301,
        stances: [
          [c4, "santai"],
          [SCENES.s05_hari5.from, "tegang"],
        ],
        gestures: [
          [c4 + 68, "wave", 0.85],
          [SCENES.s05_hari5.from + 15, "shrug", 0.65],
        ],
        walk: { from: c4, to: c4 + 58, pace: 1.35, view: "front" },
      },
      inDay5
        ? {
            expr: "meringis",
            mouth: undefined,
            sweat: true,
            pitch: lerp(4, 22, sick),
            squash: lerp(0, 0.08, sick),
            armR: [42, 78],
            armL: [-42, -78],
          }
        : {},
    );
  }, [c4, f, p5]);

  const rivalClinicPose = useMemo<RetroParams>(
    () =>
      mergeLife(
        PROF_RIVAL,
        f,
        {
          seed: 302,
          moods: [
            [c4, "tertawa"],
            [SCENES.s05_hari5.from + 12, "kaget"],
          ],
          hits: [[SCENES.s05_hari5.from + 18, "tilt", 0.9]],
        },
        {
          seed: 302,
          stances: [
            [c4, "sombong"],
            [SCENES.s05_hari5.from + 12, "tegang"],
          ],
          gestures: [
            [c4 + 90, "shrug", 0.7],
            [SCENES.s05_hari5.from + 16, "shrug", 0.95],
          ],
        },
        { turn: -0.22, armR: [32, 44] },
      ),
    [c4, f],
  );

  // Lab Biopsi s06_hari10: Ara berlari/berjalan cepat masuk dari kanan (sideL) + menunjuk monitor + lipSync kata asli
  const araWalkK = e01(clamp01((f - c6) / 38));
  const araPosX = lerp(1.08, 0.54, araWalkK);
  const araLabPose = useMemo<RetroParams>(() => {
    const arrived = f > c6 + 40;
    return mergeLife(
      ARA_LAB,
      f,
      {
        seed: 401,
        moods: [[c6, "kaget"]],
        talk: lipSync(sec, DIALOGUE_WORDS.araBiopsy),
        hits: [
          [c6 + 42, "tilt", 0.8],
          [c6 + 150, "nod", 0.95],
        ],
      },
      {
        seed: 401,
        stances: [[c6, "tegang"]],
        gestures: [[c6 + 145, "emph", 0.95]],
        walk: { from: c6, to: c6 + 38, pace: 1.75, view: "sideL" },
      },
      arrived ? { turn: -0.25, armL: [-78, -22], armR: [24, 18] } : {},
    );
  }, [c6, f, sec]);

  // Pattern Interrupt Analogi s07_analogi: lincah memegang payung + cengiran santai
  const analogiPose = useMemo<RetroParams>(
    () =>
      mergeLife(
        TOKO_ANALOGI,
        f,
        {
          seed: 501,
          moods: [
            [c7, "nyengir"],
            [at("s07_analogi", 0.55), "senang"],
          ],
          hits: [
            [c7 + 30, "tilt", 0.85],
            [at("s07_analogi", 0.55), "nod", 0.9],
          ],
        },
        {
          seed: 501,
          stances: [
            [c7, "senang"],
            [at("s07_analogi", 0.45), "santai"],
          ],
          gestures: [
            [c7 + 45, "shrug", 0.6],
            [at("s07_analogi", 0.58), "wave", 0.75],
          ],
        },
        {
          pitch: 10,
          legL: [14, -26],
          legR: [-14, 26],
          armR: [122, 22],
          armL: [-26, 28],
        },
      ),
    [c7, f],
  );

  // Panggung Nobel s10_nobel: Barry jalan masuk ke panggung -> cheer Medali Nobel -> sombong callback BotolAntasida
  const barryNobelWalkK = e01(clamp01((f - c10) / 48));
  const barryNobelPos: [number, number, number] = [83.58, 0, lerp(0.95, 0.35, barryNobelWalkK)];
  const barryNobelPose = useMemo<RetroParams>(() => {
    const isCallback = p10 >= 0.62;
    const pushOut = e01((p10 - 0.62) / 0.16);
    const medaliHold = p10 < 0.62;
    return mergeLife(
      BARRY,
      f,
      {
        seed: 601,
        moods: [
          [c10, "senang"],
          [at("s10_nobel", 0.60), "nyengir"],
        ],
        talk: isCallback ? lipSync(sec, DIALOGUE_WORDS.barryCallback) : 0,
        hits: [
          [c10 + 55, "nod", 1.0],
          [at("s10_nobel", 0.64), "tilt", 0.95],
        ],
      },
      {
        seed: 601,
        stances: [
          [c10, "senang"],
          [at("s10_nobel", 0.60), "sombong"],
        ],
        gestures: [
          [c10 + 52, "cheer", 1.0],
          [at("s10_nobel", 0.62), "emph", 1.0],
        ],
        walk: { from: c10, to: c10 + 48, pace: 1.35, view: "front" },
      },
      {
        turn: isCallback ? 0.35 : 0.2,
        ...(isCallback
          ? { armR: [lerp(35, 86, pushOut), lerp(35, 14, pushOut)] }
          : medaliHold && f > c10 + 50
          ? { armL: [-58, -18] }
          : {}),
      },
    );
  }, [c10, f, p10, sec]);

  const rivalNobelPose = useMemo<RetroParams>(
    () =>
      mergeLife(
        PROF_RIVAL,
        f,
        {
          seed: 602,
          moods: [
            [c10, "curiga"],
            [at("s10_nobel", 0.60), "kaget"],
          ],
          hits: [
            [at("s10_nobel", 0.64), "shake", 1.1],
            [at("s10_nobel", 0.78), "shake", 0.75],
          ],
        },
        {
          seed: 602,
          stances: [
            [c10, "tegak"],
            [at("s10_nobel", 0.60), "tegang"],
          ],
          gestures: [[at("s10_nobel", 0.63), "shrug", 0.95]],
        },
        { turn: -0.35, sweat: p10 >= 0.64 },
      ),
    [c10, f, p10],
  );

  /* ---- 3. Mood HDRI & 4-Lapis Pencahayaan Dinamis */
  const activeMood: HdriMood = inZoneAnalogi
    ? "siang"
    : inZoneMacro
    ? "malam"
    : inZoneNobel
    ? "senja"
    : f >= c6 && f < c7
    ? "malam"
    : f >= SCENES.s05_hari5.from && f < c6
    ? "senja"
    : f >= c9 && f < c10
    ? "siang"
    : "interior";

  const isDarkMood = activeMood === "malam";
  const keyColor = inZoneAnalogi ? "#fffdf5" : isDarkMood ? "#a5c8ff" : activeMood === "senja" ? "#ffd29b" : "#fff4dc";
  const keyIntensity = inZoneAnalogi ? 2.15 : isDarkMood ? 1.45 : 2.05;
  const fillIntensity = inZoneAnalogi ? 0.95 : isDarkMood ? 0.42 : 0.68;

  /* ---- 4. Transisi SteamWipe 3D Antar-Zona Besar */
  const activeWipe = Math.max(
    wipeProg(f, c2, 14),
    wipeProg(f, c4, 14),
    wipeProg(f, c9, 14),
    wipeProg(f, c10, 14),
  );

  return (
    <KitProvider assets={LAB_ASSETS}>
      {/* Lapis Cahaya 1: Fill & Bounce */}
      <ambientLight intensity={fillIntensity} />
      <directionalLight position={[cam.look[0] - 4, -3, 2]} intensity={0.28} color={inZoneAnalogi ? "#bae6fd" : "#e2d4c0"} />
      {/* Lapis Cahaya 2: Key Hangat Sudut Rendah Penjaga Bayangan */}
      <directionalLight
        position={[cam.look[0] + 6, 4.2, 6]}
        intensity={keyIntensity}
        color={keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      {/* Lapis Cahaya 3: Rim Dingin dari Belakang-Atas memisahkan siluet tokoh */}
      <directionalLight position={[cam.look[0] - 5, 6.5, -7]} intensity={isDarkMood ? 1.35 : 0.72} color="#93c5fd" />

      {/* Kubah Langit Luar Ruangan */}
      <RetroSky at={cam.pos} pal={inZoneAnalogi ? "siang" : isDarkMood ? "malamKabut" : "siang"} sunU={0.62} />

      <Rig cam={cam} />

      {/* ================= ZONA 1: ROYAL PERTH LAB (X = 0) ================= */}
      {inZoneLab && (
        <group>
          <RoomShell xCenter={0} floorMat={mLabFloor} backMat={mBrick} />
          <PapanTeks3D position={[0, 3.05, -3.82]} size={[2.75, 0.78]} title="ROYAL PERTH LAB" subtitle="AUSTRALIA · 1984" bg="#0f172a" border="#38bdf8" />
          <SunWindow position={[-2.25, 1.55, -3.86]} night={isDarkMood} />
          <SunWindow position={[2.25, 1.55, -3.86]} night={isDarkMood} />
          <KitAsset name="Light_Ceiling1" position={[0, 4.15, -0.5]} />
          <KitAsset name="Kitchen_Cabinet1" position={[-2.9, 0, -3.1]} />
          <KitAsset name="Kitchen_Sink" position={[-2.1, 0, -3.1]} />
          <KitAsset name="Kitchen_2Drawers" position={[-1.4, 0, -3.1]} />
          <KitAsset name="Bookshelf" position={[1.3, 0, -3.25]} />
          <KitAsset name="Kitchen_Fridge" position={[2.65, 0, -2.95]} />
          <KitAsset name="OfficeChair" position={[-0.75, 0, -1.6]} rotation={[0, 0.4, 0]} />
          <KitAsset name="Door_1" position={[3.6, 0, -3.65]} />
          <KitAsset name="Trashcan_Small1" position={[-3.4, 0, -2.1]} />
          <KitAsset name="Houseplant_4" position={[-1.1, 0, -2.6]} />
          <KitAsset name="PineTree_1" position={[-4.8, 0, -5.8]} scale={0.75} />

          {/* Meja Lab Utama + Mikroskop + Monitor + Cawan Petri */}
          <group position={[0.12, 0, -0.78]}>
            <mesh position={[0, 0.84, 0]} castShadow receiveShadow material={mLabTop}>
              <boxGeometry args={[2.5, 0.06, 0.96]} />
            </mesh>
            <mesh position={[0, 0.41, 0]} castShadow receiveShadow material={mSteel}>
              <boxGeometry args={[2.38, 0.82, 0.88]} />
            </mesh>
            <CawanPetri position={[-0.78, 0.87, 0.22]} rotY={0.2} />
            <CawanPetri position={[-0.48, 0.87, 0.28]} rotY={-0.3} />
            <MikroskopDanMonitor
              position={[0.15, 0.87, 0.02]}
              positive={f >= at("s06_hari10", 0.15) && f < c9}
              cured={f >= c9 && p9 > 0.55}
            />
            <KitAsset name="Light_Desk" position={[-0.98, 0.87, -0.2]} />
          </group>
          <pointLight position={[0.15, 2.1, 0.2]} intensity={isDarkMood ? 12 : 4} distance={7} color={isDarkMood ? "#7dd3fc" : "#fff7ed"} />

          {/* Tokoh Barry di Lab */}
          <RetroCard
            p={barryLabPose}
            position={[f >= c6 && f < c7 ? -0.50 : f >= c9 ? -0.44 : 0.0, 0, 0.45]}
            height={1.92}
            card={CARD_PBR}
          />

          {/* Beaker Bakteri di tangan Barry saat s01_minum */}
          {f < c2 && (
            <RetroInHand p={barryLabPose} position={[0, 0, 0.45]} height={1.92} cam={cam.pos} hand="R" off={[0.02, 0.04, 0.03]}>
              <BeakerBakteri scale={1.18} tilt={-0.35 * clamp01(p1 / 0.4)} fillFrac={lerp(0.8, 0.25, clamp01(p1 / 0.55))} time={sec} />
            </RetroInHand>
          )}

          {/* Rekan lab hidup (Robin & Rival pakai faceAt + bodyAt) di s01_minum */}
          {f < c2 && (
            <>
              <RetroCard
                p={mergeLife(
                  ROBIN,
                  f,
                  { seed: 111, moods: [[0, "curiga"], [at("s01_minum", 0.45), "kaget"]], hits: [[at("s01_minum", 0.48), "shake", 0.8]] },
                  { seed: 111, stances: [[0, "tegak"], [at("s01_minum", 0.45), "tegang"]], gestures: [[at("s01_minum", 0.50), "shrug", 0.7]] },
                  { turn: 0.3 },
                )}
                position={[-1.20, 0, -0.35]}
                height={1.85}
                card={CARD_PBR}
              />
              <RetroCard
                p={mergeLife(
                  PROF_RIVAL,
                  f,
                  { seed: 112, moods: [[0, "sombong"], [at("s01_minum", 0.50), "kaget"]], hits: [[at("s01_minum", 0.52), "tilt", 0.85]] },
                  { seed: 112, stances: [[0, "sombong"], [at("s01_minum", 0.52), "tegang"]], gestures: [[at("s01_minum", 0.55), "emph", 0.6]] },
                  { turn: -0.25 },
                )}
                position={[0.92, 0, -0.95]}
                height={1.88}
                card={CARD_PBR}
              />
              {p1 > 0.48 && <ComicVfx kind="shock" position={[-1.20, 1.92, -0.30]} progress={clamp01((p1 - 0.48) / 0.45)} size={0.56} />}
            </>
          )}

          {/* s06_hari10: Ara berlari masuk + monitor H. PYLORI POSITIF */}
          {f >= c6 && f < c7 && (
            <>
              <RetroCard p={araLabPose} position={[araPosX, 0, 0.35]} height={1.82} card={{ ...CARD_PBR, flip: false }} />
              <ComicVfx kind="shock" position={[-0.82, 1.62, 0.48]} progress={clamp01((p6 - 0.2) / 0.7)} size={0.48} />
              <ImpactBurst origin={[0.15, 1.32, -0.50]} progress={clamp01((p6 - 0.45) / 0.45)} scale={0.44} color="#bef264" ringColor="#fb7185" />
            </>
          )}

          {/* s09_sembuh: Kapsul Antibiotik + XRayLambung bersih total + percikan kesembuhan */}
          {f >= c9 && (
            <>
              {p9 < 0.55 && (
                <RetroInHand p={barryLabPose} position={[-0.44, 0, 0.45]} height={1.92} cam={cam.pos} hand="R" off={[0.02, 0.03, 0.02]}>
                  <KapsulAntibiotik scale={1.45} />
                </RetroInHand>
              )}
              <XRayLambung position={[0.46, 1.12, 0.35]} opacity={e01(p9 / 0.25)} time={sec} infection={Math.max(0, 1 - p9 * 2.2)} cleanse={e01((p9 - 0.32) / 0.45)} />
              {p9 > 0.5 && <SparkStream origin={[0.46, 1.12, 0.35]} dir={[0, 1, 0.2]} count={56} time={sec} intensity={Math.sin(clamp01((p9 - 0.5) / 0.45) * Math.PI)} />}
              {p9 > 0.52 && <ComicVfx kind="sparkle" position={[-0.44, 2.08, 0.45]} progress={clamp01((p9 - 0.52) / 0.45)} size={0.72} />}
            </>
          )}
        </group>
      )}

      {/* ================= ZONA 2: AULA KONGRES MEDIS 1983 (X = 18) ================= */}
      {inZoneCongress && (
        <group>
          <RoomShell xCenter={18} floorMat={mWoodFloor} backMat={mCurtainBlue} />
          <PapanTeks3D position={[18, 3.05, -3.82]} size={[2.75, 0.78]} title="KONGRES MEDIS 1983" subtitle="PERTH · GASTRITIS SYMPOSIUM" bg="#1e293b" border="#f59e0b" />
          <KitAsset name="Light_Ceiling1" position={[18, 4.15, -0.5]} />
          <KitAsset name="Carpet_1" position={[18, 0.01, -0.4]} scale={[1.6, 1, 1.6]} />
          <InstancedKit name="Chair_2" instances={congressChairs} />
          <KitAsset name="Houseplant_4" position={[15.8, 0, -3.0]} />
          <KitAsset name="Houseplant_1" position={[16.9, 0, -3.1]} />
          <KitAsset name="Light_Floor1" position={[19.8, 0, -2.9]} />

          {/* Meja Desk + Kit Makanan Pedas/Cepat Saji ("stres & makanan pedas!") */}
          <group position={[18.0, 0, -1.25]}>
            <KitAsset name="Desk" position={[0, 0, 0]} scale={[1.35, 1.3, 1.2]} />
            <KitAsset name="Burger" position={[-0.36, 0.67, 0.08]} scale={1.55} />
            <KitAsset name="Pizza_Slice" position={[0.02, 0.67, 0.14]} rotation={[0, 0.4, 0]} scale={1.75} />
            <KitAsset name="KetchupBottle" position={[0.32, 0.67, 0.08]} scale={1.8} />
            <KitAsset name="Soda" position={[-0.14, 0.67, -0.08]} scale={1.5} />
          </group>

          {/* Audiens figuran hidup (bukan patung) di sisi panggung */}
          <RetroCard
            p={mergeLife(FIGURAN[0], f, { seed: 211, moods: [[c2, "curiga"], [at("s02_ditolak", 0.5), "nyengir"]], hits: [[at("s02_ditolak", 0.55), "nod", 0.6]] }, { seed: 211, stances: [[c2, "santai"]], gestures: [[at("s02_ditolak", 0.60), "shrug", 0.5]] })}
            position={[16.25, 0, -0.5]}
            height={1.78}
            card={CARD_PBR}
          />
          <RetroCard
            p={mergeLife(FIGURAN[1], f, { seed: 212, moods: [[c2, "datar"], [SCENES.s03_dogma.from, "tertawa"]], hits: [[SCENES.s03_dogma.from + 15, "nod", 0.7]] }, { seed: 212, stances: [[c2, "tegak"]], gestures: [[c2 + 70, "shrug", 0.5]] })}
            position={[19.65, 0, -0.5]}
            height={1.82}
            card={CARD_PBR}
          />

          {/* Barry jalan masuk membawa KertasRiset & Prof Rival membalas dengan BotolAntasida */}
          <RetroCard p={barryCongressPose} position={[barryCongressX, 0, 0.15]} height={1.88} card={CARD_PBR} />
          <RetroInHand p={barryCongressPose} position={[barryCongressX, 0, 0.15]} height={1.88} cam={cam.pos} hand="R" off={[0.04, 0.02, 0.05]}>
            <KertasRiset scale={1.15} />
          </RetroInHand>

          <RetroCard p={rivalCongressPose} position={[18.42, 0, 0.25]} height={1.92} card={CARD_PBR} />
          <RetroInHand p={rivalCongressPose} position={[18.42, 0, 0.25]} height={1.92} cam={cam.pos} hand="R" off={[0.02, 0.05, 0.04]}>
            <BotolAntasida scale={1.35} rot={[0, 0, -0.2]} />
          </RetroInHand>

          {f < SCENES.s03_dogma.from && p2 > 0.35 && <ComicVfx kind="anger" position={[18.72, 2.02, 0.25]} progress={clamp01((p2 - 0.35) / 0.55)} size={0.55} />}

          {/* Bagian 2 s03_dogma: Cutaway X-Ray Asam Lambung pH 1.5 */}
          {f >= SCENES.s03_dogma.from && p3 > 0.42 && (
            <XRayLambung position={[17.95, 1.05, 1.25]} opacity={e01((p3 - 0.42) / 0.2)} time={sec} infection={0.0} cleanse={0.0} />
          )}
        </group>
      )}

      {/* ================= ZONA 3: KLINIK OBSERVASI HARI 1..5 (X = 36) ================= */}
      {inZoneClinic && (
        <group>
          <RoomShell xCenter={36} floorMat={mWoodFloor} backMat={mConcreteWall} wallColor="#dbeafe" />
          <PapanTeks3D position={[36, 3.05, -3.82]} size={[2.75, 0.78]} title="UJI MANDIRI DR. BARRY" subtitle="ROYAL PERTH OBSERVATION" bg="#0f172a" border="#38bdf8" />
          <SunWindow position={[35.95, 1.48, -3.86]} />
          <KitAsset name="Light_Ceiling1" position={[36, 4.15, -0.4]} />
          <KitAsset name="Carpet_1" position={[36.0, 0.01, -0.4]} scale={[1.5, 1, 1.4]} />

          {/* Ranjang observasi menghadap samping agar terbaca penuh, meja nakas + nampan apel, wastafel, lemari */}
          <KitAsset name="Bed_Single" position={[36.85, 0, -1.85]} rotation={[0, Math.PI / 2, 0]} />
          <group position={[35.80, 0, -1.95]}>
            <KitAsset name="NightStand_1" position={[0, 0, 0]} />
            <KitAsset name="Light_Desk" position={[-0.10, 0.45, -0.06]} />
            <KitAsset name="Plate" position={[0.10, 0.45, 0.08]} scale={1.15} />
            <KitAsset name="Apple" position={[0.10, 0.48, 0.08]} scale={1.25} />
          </group>
          <KitAsset name="Bathroom_Sink" position={[34.35, 0, -3.1]} />
          <KitAsset name="Drawer_1" position={[35.15, 0, -3.2]} />
          <KitAsset name="Light_Floor1" position={[34.55, 0, -2.1]} />
          <KitAsset name="Houseplant_1" position={[37.5, 0, -3.0]} />
          <KitAsset name="Trashcan_Small1" position={[34.9, 0, -0.9]} />
          <KitAsset name="BirchTree_1" position={[34.0, 0, -5.8]} scale={0.7} />

          <RetroCard p={barryClinicPose} position={barryClinicPos} height={1.90} card={CARD_PBR} />
          <RetroCard p={rivalClinicPose} position={[36.22, 0, -0.25]} height={1.88} card={CARD_PBR} />
          <RetroInHand p={rivalClinicPose} position={[36.22, 0, -0.25]} height={1.88} cam={cam.pos} hand="R" off={[0.02, 0.04, 0.03]}>
            <BotolAntasida scale={1.3} />
          </RetroInHand>

          {f >= SCENES.s05_hari5.from && (
            <>
              <ComicVfx kind="sweat" position={[barryClinicPos[0] - 0.38, 1.85, barryClinicPos[2]]} progress={clamp01((p5 - 0.1) / 0.8)} size={0.62} />
              <XRayLambung position={[36.22, 1.08, 0.65]} opacity={e01((p5 - 0.28) / 0.2)} time={sec} infection={0.85} cleanse={0.0} />
            </>
          )}
        </group>
      )}

      {/* ================= ZONA 4A: PATTERN INTERRUPT TAMAN TERBUKA (X = 56) ================= */}
      {inZoneAnalogi && (
        <group>
          <RoomShell xCenter={56} floorMat={mGrass} openSky={true} width={22} depth={18} />
          <pointLight position={[56, 3.2, 1.6]} intensity={5.5} distance={12} color="#fffbeb" />
          {/* Trotoar City Kit tempat tokoh berdiri + bangku taman + lampu jalan + tanaman Nature Kit */}
          <KitAsset name="Sidewalk_Straight_3m" position={[53.0, 0, 0.2]} />
          <KitAsset name="Sidewalk_Straight_3m" position={[56.0, 0, 0.2]} />
          <KitAsset name="Sidewalk_Straight_3m" position={[59.0, 0, 0.2]} />
          <KitAsset name="painted_wooden_bench" position={[54.2, 0, -1.5]} rotation={[0, 0.25, 0]} />
          <KitAsset name="street_lamp_01" position={[57.8, 0, -1.6]} scale={0.85} />
          <KitAsset name="Prop_Planter_Single" position={[54.1, 0, -0.45]} scale={0.62} />
          <KitAsset name="Prop_Planter_Single" position={[57.9, 0, -0.45]} scale={0.62} />
          <KitAsset name="Bush_Large" position={[54.0, 0, -2.9]} />
          <KitAsset name="Bush_Large" position={[58.0, 0, -2.8]} />
          <KitAsset name="MapleTree_1" position={[52.8, 0, -4.4]} scale={0.68} />
          <KitAsset name="PineTree_2" position={[58.8, 0, -4.5]} scale={0.68} />
          <KitAsset name="Rock_1" position={[57.0, 0, -2.5]} scale={0.9} />

          {/* Lapisan "karpet lendir" kuning hangat bertekstur fabric di atas payung */}
          <mesh position={[56.0, 2.28, 0.2]} rotation={[0.06, 0, 0]} castShadow receiveShadow material={mCarpetShield}>
            <boxGeometry args={[2.9, 0.14, 1.5]} />
          </mesh>
          <RetroCard p={analogiPose} position={[56.0, 0.15, 0.2]} height={1.72} card={CARD_PBR} />
          <RetroInHand p={analogiPose} position={[56.0, 0.15, 0.2]} height={1.72} cam={cam.pos} hand="R" off={[0.0, 0.01, 0.04]}>
            <PayungPerisai scale={0.92} />
          </RetroInHand>
          <RainStreaks center={[56.0, 2.6, 0.2]} spread={[4.8, 4.0, 3.0]} count={120} time={sec} intensity={0.92} />
          {p7 > 0.35 && <ComicVfx kind="sparkle" position={[56.6, 1.65, 0.25]} progress={clamp01((p7 - 0.35) / 0.55)} size={0.62} />}
        </group>
      )}

      {/* ================= ZONA 4B: MACRO SELAPUT LENDIR & PERISAI UREASE (X = 68) ================= */}
      {inZoneMacro && (
        <group>
          <RoomShell xCenter={68} floorMat={mSteel} wallColor="#0f172a" />
          <pointLight position={[68, 2.4, 1.6]} intensity={14} distance={9} color="#7dd3fc" />
          <DioramaLendirMacro position={[68.0, 0.95, 0.0]} time={sec} />
          {p8 > 0.25 && <DustBurst origin={[68.0, 1.25, 0.2]} progress={clamp01((p8 - 0.25) / 0.6)} count={10} radius={0.9} color="#7dd3fc" size={0.45} />}
          <SparkStream origin={[68.0, 1.48, 0.15]} dir={[0, 1, 0.1]} count={36} time={sec} intensity={0.75} />
        </group>
      )}

      {/* ================= ZONA 5: PANGGUNG HADIAH NOBEL 2005 (X = 84) ================= */}
      {inZoneNobel && (
        <group>
          <RoomShell xCenter={84} floorMat={mWoodFloor} backMat={mNobelStage} />
          <mesh position={[84, 0.015, 0.6]} receiveShadow material={mRedCarpet}>
            <boxGeometry args={[3.2, 0.03, 7.5]} />
          </mesh>
          <PapanTeks3D position={[84, 3.08, -3.78]} size={[3.1, 0.92]} title="" goldStyle />
          <KitAsset name="Light_Ceiling1" position={[84, 4.15, -0.5]} />
          <KitAsset name="Table_RoundLarge" position={[84.0, 0, -1.55]} scale={0.72} />
          <KitAsset name="Houseplant_1" position={[84.0, 0.45, -1.55]} scale={0.9} />
          <HeadlightRig position={[81.2, 3.5, -2.5]} dir={[0.48, -0.78, 0.42]} radius={0.2} beamLen={5.5} beamSpread={1.5} color="#fef08a" intensity={0.9} />
          <HeadlightRig position={[86.8, 3.5, -2.5]} dir={[-0.48, -0.78, 0.42]} radius={0.2} beamLen={5.5} beamSpread={1.5} color="#fef08a" intensity={0.9} />
          <InstancedKit name="Chair_2" instances={nobelChairs} />
          <KitAsset name="Houseplant_4" position={[81.5, 0, -3.2]} />
          <KitAsset name="Houseplant_4" position={[86.5, 0, -3.2]} />

          {/* Penonton auditorium bersorak hidup */}
          <RetroCard
            p={mergeLife(FIGURAN[0], f, { seed: 611, moods: [[c10, "senang"], [at("s10_nobel", 0.62), "kaget"]] }, { seed: 611, stances: [[c10, "senang"]], gestures: [[c10 + 25, "cheer", 0.95]] })}
            position={[82.55, 0, -0.6]}
            height={1.78}
            card={CARD_PBR}
          />
          <RetroCard
            p={mergeLife(FIGURAN[2], f, { seed: 612, moods: [[c10, "tertawa"], [at("s10_nobel", 0.66), "kaget"]] }, { seed: 612, stances: [[c10, "senang"]], gestures: [[c10 + 32, "cheer", 0.9]] })}
            position={[85.45, 0, -0.6]}
            height={1.82}
            card={CARD_PBR}
          />

          {/* Barry + Medali Nobel + Callback Botol Antasida -> Prof Rival */}
          <RetroCard p={barryNobelPose} position={barryNobelPos} height={1.90} card={CARD_PBR} />
          <RetroInHand p={barryNobelPose} position={barryNobelPos} height={1.90} cam={cam.pos} hand="L" off={[0.04, -0.05, 0.04]}>
            <MedaliNobel scale={1.15} />
          </RetroInHand>
          {p10 >= 0.62 && (
            <RetroInHand p={barryNobelPose} position={barryNobelPos} height={1.90} cam={cam.pos} hand="R" off={[0.04, 0.03, 0.04]}>
              <BotolAntasida scale={1.35} rot={[0, 0, -0.35]} />
            </RetroInHand>
          )}

          <RetroCard p={rivalNobelPose} position={[84.42, 0, 0.40]} height={1.90} card={CARD_PBR} />
          {p10 >= 0.64 && <ComicVfx kind="shock" position={[84.82, 1.56, 0.48]} progress={clamp01((p10 - 0.64) / 0.32)} size={0.48} />}
          {p10 >= 0.66 && <ComicVfx kind="sweat" position={[84.90, 1.36, 0.48]} progress={clamp01((p10 - 0.66) / 0.3)} size={0.42} />}
          {p10 < 0.5 && <DebrisBurst origin={[84.0, 2.2, 0.0]} progress={clamp01(p10 / 0.45)} count={18} color="#facc15" spread={2.1} height={1.6} size={0.07} />}
        </group>
      )}

      {/* TRANSISI UAP 3D */}
      {activeWipe > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={activeWipe} tint="#eef3f8" />}

      {/* PASCA-PROSES SINEMATIK + HDRI PER MOOD + BOKEH DoF DINAMIS */}
      <CinePost
        look={{
          exposure: inZoneAnalogi ? 1.04 : 1.02,
          env: inZoneAnalogi ? 0.85 : isDarkMood ? 0.55 : 0.62,
          hdri: activeMood,
          hdriBackground: false,
          ao: 1.1,
          aoRadius: 0.9,
          bloom: isDarkMood ? 0.42 : inZoneNobel ? 0.38 : 0.25,
          dof: {
            focus: cam.look,
            range: inZoneMacro || (f >= SCENES.s03_dogma.from && p3 > 0.45) ? 2.8 : inZoneNobel && p10 < 0.5 ? 7.0 : 4.6,
            blur: inZoneMacro ? 4.5 : inZoneAnalogi ? 2.6 : 4.0,
          },
        }}
      />
    </KitProvider>
  );
};

/* ------------------------------------------------------------------ HUD Progres HARI 1 / 5 / 10, Badge & Callout 2D */
const HudDokterBakteri: React.FC<{ f: number }> = ({ f }) => {
  const showHud = f >= SCENES.s04_hari1.from && f < SCENES.s07_analogi.from;
  const p3 = prog(f, "s03_dogma");
  const p6 = prog(f, "s06_hari10");
  const p8 = prog(f, "s08_fisika");
  const p9 = prog(f, "s09_sembuh");
  const p10 = prog(f, "s10_nobel");
  const cam = useMemo(() => getCamAt(f), [f]);

  const dayStage = f >= SCENES.s06_hari10.from ? 3 : f >= SCENES.s05_hari5.from ? 2 : 1;
  const statusText = dayStage === 1 ? "TENANG" : dayStage === 2 ? "MUAL AKUT" : "BIOPSI POSITIF!";
  const statusColor = dayStage === 1 ? "#4ade80" : dayStage === 2 ? "#fb923c" : "#ef4444";

  let badge: { text: string; bg: string; fg: string; top: number } | null = null;
  if (f >= SCENES.s02_ditolak.from && f < SCENES.s03_dogma.from && prog(f, "s02_ditolak") > 0.3) {
    badge = { text: "RISET DITOLAK ✕", bg: "#ef4444", fg: "#ffffff", top: 415 };
  } else if (f >= SCENES.s06_hari10.from && p6 >= 0.45 && f < SCENES.s07_analogi.from) {
    badge = { text: "H. PYLORI POSITIF ✓", bg: "#a3e635", fg: "#1a2e05", top: 495 };
  } else if (f >= SCENES.s09_sembuh.from && p9 >= 0.55 && f < SCENES.s10_nobel.from) {
    badge = { text: "SEMBUH TOTAL 14 HARI ✓", bg: "#38bdf8", fg: "#082f49", top: 360 };
  } else if (f >= SCENES.s10_nobel.from && p10 >= 0.15 && p10 < 0.62) {
    badge = { text: "NOBEL KEDOKTERAN 2005", bg: "#facc15", fg: "#1c1917", top: 485 };
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {showHud && (
        <div
          style={{
            position: "absolute",
            top: 375,
            left: "50%",
            transform: "translateX(-50%)",
            width: 450,
            background: "rgba(15, 23, 42, 0.88)",
            border: "2.5px solid rgba(255,255,255,0.25)",
            borderRadius: 18,
            padding: "10px 18px 12px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 22, color: "#f8fafc", letterSpacing: 1 }}>
              UJI MANDIRI · HARI {dayStage === 1 ? "1" : dayStage === 2 ? "5" : "10"}
            </span>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 18, color: statusColor }}>
              {statusText}
            </span>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {[1, 2, 3].map((step) => (
              <div
                key={step}
                style={{
                  flex: 1,
                  height: 12,
                  borderRadius: 99,
                  background: step <= dayStage ? statusColor : "rgba(148,163,184,0.3)",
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
            background: badge.bg,
            color: badge.fg,
            fontFamily: "Inter, sans-serif",
            fontWeight: 900,
            fontSize: 32,
            padding: "10px 26px",
            borderRadius: 999,
            border: "3px solid rgba(255,255,255,0.9)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            whiteSpace: "nowrap",
          }}
        >
          {badge.text}
        </div>
      )}

      {/* Callout Ruang 2D tertaut presisi ke objek 3D via worldPos */}
      {f >= SCENES.s08_fisika.from && f < SCENES.s09_sembuh.from && (
        <ScreenCallout
          worldPos={[68.0, 1.25, 0.2]}
          cam={cam}
          label="PERISAI UREASE"
          sublabel="Netralkan Asam + Sembunyi di Lendir"
          color="#38bdf8"
          textColor="#082f49"
          offset={[0, -250]}
          progress={clamp01((p8 - 0.15) * 4)}
        />
      )}
      {f >= SCENES.s03_dogma.from && f < SCENES.s04_hari1.from && p3 > 0.48 && (
        <ScreenCallout
          worldPos={[17.95, 1.12, 1.25]}
          cam={cam}
          label="pH 1.5 — STERIL?"
          sublabel="Dogma Medis 1983"
          color="#fbbf24"
          textColor="#1c1917"
          offset={[0, -250]}
          progress={clamp01((p3 - 0.48) * 5)}
        />
      )}
    </AbsoluteFill>
  );
};

export const KompleksDokterBakteri: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0b1120" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        dpr={1}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 44, near: 0.15, far: 400, position: [0.42, 1.18, 3.05] }}
      >
        <SceneDokterBakteri3D f={f} />
      </ThreeCanvas>
      <HudDokterBakteri f={f} />
    </AbsoluteFill>
  );
};
