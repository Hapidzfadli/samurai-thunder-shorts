/* ================================================================== */
/* Dunia 3D 60 fps "DOKTER MINUM BAKTERI?" (Dr. Barry Marshall 1984)  */
/* Rombakan penuh: 20/20 baris narasi diperagakan secara fisik nyata  */
/* dengan kamera hard-cut sinematik, prop interaktif, & Standar       */
/* Gerakan Hidup (faceAt + bodyAt + lipSync + 40 aset kit CC0).       */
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
  ScreenCallout,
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
  AcidRain3D,
  AkiAsam3D,
  BeakerBakteri,
  BotolAntasida,
  CabaiPedas,
  CawanPetri,
  DioramaLendirMacro,
  FotoIstriDanMemo,
  KapsulAntibiotik,
  KarpetLendir3D,
  KertasRiset,
  MedaliNobel,
  MikroskopDanMonitor,
  PapanTeks3D,
  PayungPerisai,
  VomitSplash3D,
  XRayLambung,
} from "./props";
import timing from "./data/timing.json";

export const DOKTER_BAKTERI_FPS = timing.fps; // 60 fps
export const DOKTER_BAKTERI_FRAMES = timing.total;

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES = timing.lines as TimingLine[];

const at = (name: string, frac: number) => atSceneOf(SCENES, name, frac);
const prog = (f: number, name: string) => progOf(SCENES, f, name);

const lineSpan = (scene: string, idx: number): [number, number] => {
  const ln = LINES.find((l) => l.scene === scene && l.idx === idx);
  return ln ? [ln.from, ln.to] : [0, 0];
};

const L01_0 = lineSpan("s01_minum", 0)[0]; // 0
const L01_1 = lineSpan("s01_minum", 1)[0]; // 182
const L02_0 = SCENES.s02_ditolak.from;    // 287
const L02_1 = lineSpan("s02_ditolak", 1)[0]; // 468
const L03_0 = SCENES.s03_dogma.from;      // 659
const L03_1 = lineSpan("s03_dogma", 1)[0]; // 864
const L04_0 = SCENES.s04_hari1.from;      // 1043
const L04_1 = lineSpan("s04_hari1", 1)[0]; // 1183
const L05_0 = SCENES.s05_hari5.from;      // 1351
const L05_1 = lineSpan("s05_hari5", 1)[0]; // 1520
const L06_0 = SCENES.s06_hari10.from;     // 1711
const L06_1 = lineSpan("s06_hari10", 1)[0]; // 1920
const L07_0 = SCENES.s07_analogi.from;    // 2056
const L07_1 = lineSpan("s07_analogi", 1)[0]; // 2187
const L08_0 = SCENES.s08_fisika.from;     // 2409
const L08_1 = lineSpan("s08_fisika", 1)[0]; // 2544
const L09_0 = SCENES.s09_sembuh.from;     // 2705
const L09_1 = lineSpan("s09_sembuh", 1)[0]; // 2902
const L10_0 = SCENES.s10_nobel.from;      // 3062
const L10_HERO = Math.round((L10_0 + lineSpan("s10_nobel", 1)[0]) / 2); // ~3182
const L10_1 = lineSpan("s10_nobel", 1)[0]; // 3303

/** Perbaiki bug lama: aktifkan wipe HANYA di jendela [center-halfWin, center+halfWin] lalu kembali ke 0 */
const wipeWindow = (f: number, center: number, halfWin = 9) => {
  const u = (f - (center - halfWin)) / (halfWin * 2);
  return u > 0.001 && u < 0.999 ? u : 0;
};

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
  const cuts = [
    L01_1,
    L02_0,
    L02_1,
    L03_0,
    L03_1,
    L04_0,
    L04_1,
    L05_0,
    L05_1,
    L06_0,
    L06_1,
    L07_0,
    L07_1,
    L08_0,
    L08_1,
    L09_0,
    L09_1,
    L10_0,
    L10_HERO,
    L10_1,
  ];

  const keys: CamKey[] = [
    // 1a. s01_minum[0]: Hero close-up Barry mendongak menenggak gelas kultur + Robin kaget di kiri
    [L01_0, 0.15, 1.34, 3.75, -0.04, 1.24, 0.30, 44],
    [L01_1 - 1, -0.10, 1.38, 3.45, -0.04, 1.28, 0.30, 43],

    // 1b. s01_minum[1]: Sudut pintu tertutup + papan "TANPA IZIN!" + Foto Istri (100% utuh dalam frame!)
    [L01_1, 2.28, 1.34, 1.88, 2.20, 1.18, -2.25, 44],
    [L02_0 - 1, 2.18, 1.32, 1.72, 2.20, 1.18, -2.25, 43],

    // 2a. s02_ditolak[0]: Kongres 1983 — Barry menyodorkan kertas riset -> ditolak & dicap merah
    [L02_0, 17.68, 1.34, 4.60, 17.93, 1.16, 0.15, 44],
    [L02_1 - 1, 18.18, 1.32, 4.35, 17.93, 1.16, 0.15, 43],

    // 2b. s02_ditolak[1]: Cut close-up meja burger, pizza, cabai pedas, papan "MAAG = STRES & PEDAS!" + 2 dokter stres
    [L02_1, 17.85, 1.54, 1.65, 18.0, 1.24, -1.65, 44],
    [L03_0 - 1, 18.15, 1.50, 1.48, 18.0, 1.24, -1.65, 43],

    // 3a. s03_dogma[0]: 2-shot saling berhadapan: Prof Rival menyodorkan Botol Antasida
    [L03_0, 18.10, 1.34, 4.55, 17.93, 1.18, 0.25, 44],
    [L03_1 - 1, 17.78, 1.32, 4.30, 17.93, 1.16, 0.25, 43],

    // 3b. s03_dogma[1]: Cut macro ke Aki Asam + Kantung Lambung organik melarutkan kuman (utuh kiri-kanan!)
    [L03_1, 17.74, 1.24, 5.45, 17.83, 1.04, 1.55, 43],
    [L04_0 - 1, 17.92, 1.20, 5.25, 17.84, 1.06, 1.55, 42],

    // 4a. s04_hari1[0]: Papan "UJI MANUSIA: DILARANG!" + Barry menunjuk dadanya bertekad
    [L04_0, 35.80, 1.36, 3.95, 36.06, 1.22, 0.20, 44],
    [L04_1 - 1, 36.24, 1.36, 3.70, 36.06, 1.22, 0.20, 43],

    // 4b. s04_hari1[1]: Klinik observasi (ranjang terlihat jelas) — Hari 1 tenang & Prof tertawa
    [L04_1, 35.62, 1.44, 4.65, 35.98, 1.18, -0.15, 44],
    [L05_0 - 1, 36.22, 1.42, 4.45, 35.98, 1.16, -0.15, 43],

    // 5a. s05_hari5[0]: Cut dramatis rendah — Barry membungkuk memegangi perut & muntah ke tong
    [L05_0, 35.42, 1.22, 4.05, 35.80, 0.98, 0.25, 44],
    [L05_1 - 1, 35.75, 1.12, 3.72, 35.82, 0.94, 0.25, 42],

    // 5b. s05_hari5[1]: Cut macro penuh layar ke dinding lambung radang digerogoti koloni bakteri
    [L05_1, 35.85, 1.18, 4.45, 36.0, 1.04, 1.55, 41],
    [L06_0 - 1, 36.15, 1.14, 4.25, 36.0, 1.04, 1.55, 40],

    // 6a. s06_hari10[0]: Lab malam — Monitor biopsi H. PYLORI POSITIF bebas di kanan + Barry utuh di kiri
    [L06_0, -0.22, 1.46, 4.45, 0.02, 1.22, -0.25, 44],
    [L06_1 - 1, 0.15, 1.42, 4.15, 0.04, 1.22, -0.25, 43],

    // 6b. s06_hari10[1]: Cut close-up ke Mikroskop & Ara utuh menunjuk mikroskop (+ Lensa Okuler HUD)
    [L06_1, -0.08, 1.36, 3.95, 0.08, 1.16, -0.35, 43],
    [L07_0 - 1, 0.16, 1.34, 3.75, 0.08, 1.16, -0.35, 42],

    // 7a. s07_analogi[0]: Taman siang hujan asam hijau deras — tokoh bingung + tanda tanya ? (tanpa karpet di belakang)
    [L07_0, 55.65, 1.44, 4.45, 56.0, 1.22, 0.20, 44],
    [L07_1 - 1, 56.35, 1.42, 4.25, 56.0, 1.22, 0.20, 44],

    // 7b. s07_analogi[1]: Ikuti tokoh membuka payung lalu berjongkok masuk ngumpet di kolong KARPET LENDIR
    [L07_1, 55.55, 1.42, 4.25, 56.05, 1.14, 0.20, 44],
    [L07_1 + 105, 56.25, 1.20, 4.15, 56.18, 0.92, 0.20, 43],
    [L08_0 - 1, 56.38, 1.06, 3.95, 56.22, 0.84, 0.20, 42],

    // 8a. s08_fisika[0]: Diorama macro — perisai urease menetralkan tetes asam di atas lendir
    [L08_0, 68.55, 1.56, 3.15, 68.0, 1.28, 0.0, 39],
    [L08_1 - 1, 67.65, 1.48, 2.98, 68.0, 1.24, 0.0, 38],

    // 8b. s08_fisika[1]: Kamera turun mendekat saat bakteri menyelam ke balik lapisan lendir
    [L08_1, 67.45, 1.22, 3.32, 68.0, 0.98, 0.0, 38],
    [L09_0 - 1, 68.25, 1.12, 3.12, 68.0, 0.94, 0.0, 36],

    // 9a. s09_sembuh[0]: Lab pagi — close-up Barry menelan kapsul antibiotik lalu pan ke XRay biru
    [L09_0, -0.45, 1.38, 4.10, 0.0, 1.22, 0.45, 43],
    [L09_0 + 95, -0.10, 1.34, 4.15, 0.0, 1.20, 0.45, 43],
    [L09_1 - 1, 0.14, 1.34, 4.20, 0.02, 1.18, 0.45, 44],

    // 9b. s09_sembuh[1]: XRay biru bersih total + Barry lompat cheer kesembuhan (100% utuh dalam frame!)
    [L09_1, -0.10, 1.34, 4.25, 0.0, 1.20, 0.45, 44],
    [L10_0 - 1, 0.14, 1.38, 4.10, 0.0, 1.22, 0.45, 44],

    // 10a-1. s10_nobel[0] awal ("Dunia medis terdiam!"): Wide auditorium penuh audiens terdiam kaget
    [L10_0, 83.75, 1.56, 5.48, 84.0, 1.24, -0.30, 45],
    [L10_HERO - 1, 84.22, 1.54, 5.25, 84.0, 1.24, -0.30, 44],

    // 10a-2. s10_nobel[0] lanjut ("Tahun 2005, Barry raih Nobel"): Hero Barry angkat Medali Nobel di tengah
    [L10_HERO, 83.62, 1.36, 3.65, 83.82, 1.24, 0.40, 43],
    [L10_1 - 1, 83.95, 1.34, 3.42, 83.85, 1.26, 0.40, 42],

    // 10b. s10_nobel[1] ("Ini obat maagnya saya kembalikan, Prof..."): 2-shot berhadapan antasida callback
    [L10_1, 84.12, 1.36, 4.65, 83.97, 1.18, 0.35, 44],
    [DOKTER_BAKTERI_FRAMES - 1, 83.86, 1.34, 4.45, 83.97, 1.18, 0.35, 43],
  ];

  let c = evaluateCamShots(keys, f, DOKTER_BAKTERI_FRAMES, cuts, 10);
  c = addSteadicamBreathing(c, t30(f));
  c = addTremor(c, f, 25, 130, { amp: 0.018, freqX: 0.72, freqY: 0.94, decay: true });
  c = addTremor(c, f, L05_0 + 25, L05_1 - 12, { amp: 0.026, freqX: 0.85, freqY: 1.05 });
  c = addTremor(c, f, L06_1, L06_1 + 65, { amp: 0.024, freqX: 0.95, freqY: 1.15, decay: true });
  c = addTremor(c, f, L10_1 + 20, DOKTER_BAKTERI_FRAMES - 15, { amp: 0.018, freqX: 0.8, freqY: 1.0, decay: true });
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
  const mCarpetShield = useMemo(() => pbrMat({ color: "#f59e0b", map: fabricTex.map, normalMap: fabricTex.normalMap, roughnessMap: fabricTex.roughnessMap, rough: 0.68, metal: 0.04, emissive: "#b45309", ei: 0.18 }), [fabricTex]);
  const mGrass = useMemo(() => pbrMat({ color: "#65a30d", map: grassTex.map, normalMap: grassTex.normalMap, roughnessMap: grassTex.roughnessMap, aoMap: grassTex.aoMap, aoChannel: 0, rough: 0.92, metal: 0.0 }), [grassTex]);
  const mLabTop = useMemo(() => pbrMat({ color: "#1e293b", rough: 0.25, metal: 0.35, envIntensity: 0.65 }), []);

  const p1 = prog(f, "s01_minum");
  const p2 = prog(f, "s02_ditolak");
  const p3 = prog(f, "s03_dogma");
  const p5 = prog(f, "s05_hari5");
  const p6 = prog(f, "s06_hari10");
  const p7 = prog(f, "s07_analogi");
  const p9 = prog(f, "s09_sembuh");
  const p10 = prog(f, "s10_nobel");

  // Culling zona 3D hemat VRAM & render GPU
  const inZoneLab = f < L02_0 || (f >= L06_0 && f < L07_0) || (f >= L09_0 && f < L10_0);
  const inZoneCongress = f >= L02_0 && f < L04_0;
  const inZoneClinic = f >= L04_0 && f < L06_0;
  const inZoneAnalogi = f >= L07_0 && f < L08_0;
  const inZoneMacro = f >= L08_0 && f < L09_0;
  const inZoneNobel = f >= L10_0;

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

  const cam = useMemo<Cam>(() => getCamAt(f), [f]);

  /* ================================================================== POSE AKTOR PER KLAUSA */

  // --- ZONE 1 (LAB): s01_0 minum, s01_1 tanpa izin, s06_0/1 biopsi, s09_0/1 sembuh
  const barryLabPose = useMemo<RetroParams>(() => {
    if (f < L01_1) {
      // s01_minum[0]: mendongak & benar-benar mengangkat Beaker ke bibir lalu meneguk!
      const sip = e01(clamp01((f - 18) / 72));
      const holdGulp = clamp01((f - 90) / 55);
      return mergeLife(
        BARRY,
        f,
        { seed: 101, moods: [[0, "curiga"], [95, "kaget"]], hits: [[95, "tilt", 0.7]] },
        { seed: 101, stances: [[0, "tegang"]], gestures: [] },
        {
          view: "sideR",
          pitch: lerp(-2, -20, sip),
          armR: [lerp(36, 116, sip), lerp(28, 66, sip)],
          armL: [-10, 14],
          legL: [6, -6],
          legR: [-6, 6],
          expr: holdGulp > 0.35 ? "meringis" : "kaget",
          mouthOpen: sip > 0.35 && holdGulp < 0.72 ? 0.90 : 0,
          mouth: undefined,
          sweat: holdGulp > 0.15,
        },
      );
    }
    if (f < L02_0) {
      // s01_minum[1]: mengendap-endap sembunyi di sudut pintu & foto istri
      return mergeLife(
        BARRY,
        f,
        { seed: 102, moods: [[L01_1, "curiga"]], hits: [[L01_1 + 18, "tilt", 0.8]] },
        { seed: 102, stances: [[L01_1, "tegang"]], gestures: [] },
        {
          view: "sideL",
          pitch: 14,
          armL: [62, 54],
          armR: [42, 48],
          legL: [14, -22],
          legR: [-10, -16],
          expr: "licik",
          mouth: undefined,
          sweat: true,
        },
      );
    }
    if (f >= L06_0 && f < L07_0) {
      // s06_hari10: Barry berdiri di kiri membungkuk kaget memandang monitor di kanan
      return mergeLife(
        BARRY,
        f,
        { seed: 106, moods: [[L06_0, "kaget"]], hits: [[L06_0 + 40, "shake", 0.9]] },
        { seed: 106, stances: [[L06_0, "tegang"]], gestures: [] },
        {
          view: "sideR",
          pitch: 12,
          armR: [84, -8],
          armL: [-12, 16],
          expr: "kaget",
          mouthOpen: 0.7,
          mouth: undefined,
          sweat: true,
        },
      );
    }
    // s09_sembuh: 0 = menelan kapsul antibiotik langsung ke mulut; 1 = lompat cheer sembuh total!
    if (f < L09_1) {
      const sw = e01(clamp01((f - (L09_0 + 18)) / 52));
      return mergeLife(
        BARRY,
        f,
        { seed: 109, moods: [[L09_0, "senang"]], hits: [[L09_0 + 75, "nod", 0.9]] },
        { seed: 109, stances: [[L09_0, "tegak"]], gestures: [] },
        {
          view: "sideR",
          pitch: lerp(0, -14, sw),
          armR: [lerp(36, 94, sw), lerp(28, 84, sw)],
          armL: [-10, 12],
          expr: sw > 0.75 ? "senang" : "datar",
          mouthOpen: sw > 0.38 && sw < 0.85 ? 0.85 : 0,
          mouth: undefined,
        },
      );
    }
    return mergeLife(
      BARRY,
      f,
      { seed: 110, moods: [[L09_1, "senang"]], hits: [[L09_1 + 18, "nod", 1.0]] },
      { seed: 110, stances: [[L09_1, "senang"]], gestures: [[L09_1 + 12, "cheer", 1.15]] },
      { view: "front", turn: 0.15 },
    );
  }, [f]);

  const araLabPose = useMemo<RetroParams>(() => {
    const walkEnd = L06_1 + 26;
    const walked = f > walkEnd;
    return mergeLife(
      ARA_LAB,
      f,
      {
        seed: 401,
        moods: [[L06_1, "kaget"]],
        talk: lipSync(sec, DIALOGUE_WORDS.araBiopsy),
        hits: [[L06_1 + 32, "nod", 0.95]],
      },
      {
        seed: 401,
        stances: [[L06_1, "tegang"]],
        gestures: [],
        walk: { from: L06_1, to: walkEnd, pace: 1.75, view: "sideL" },
      },
      walked
        ? {
            view: "sideL",
            pitch: 14,
            // Pada sideL, armL menggambar lengan depan & retroHandCanvas hand="R"
            armL: [88, -10],
            armR: [42, 24],
            expr: "kaget",
            mouthOpen: lipSync(sec, DIALOGUE_WORDS.araBiopsy) > 0.25 ? 0.8 : 0.2,
            mouth: undefined,
          }
        : {},
    );
  }, [f, sec]);

  // --- ZONE 2 (KONGRES): s02_0 tolak riset, s02_1 close-up makanan pedas/stres, s03_0 sodorkan antasida
  const barryCongressPose = useMemo<RetroParams>(() => {
    const stampF = L02_0 + 75;
    if (f < L02_1) {
      const knocked = f >= stampF;
      return mergeLife(
        BARRY,
        f,
        { seed: 201, moods: [[L02_0, "curiga"], [stampF, "kaget"]], hits: [[stampF, "shake", 0.95]] },
        { seed: 201, stances: [[L02_0, "tegak"], [stampF, "tegang"]], gestures: [] },
        {
          view: "sideR",
          pitch: knocked ? -10 : 6,
          armR: [knocked ? 62 : 76, 14],
          armL: [-10, 12],
          expr: knocked ? "sedih" : "datar",
          mouth: undefined,
          sweat: knocked,
        },
      );
    }
    // s03_dogma[0]: Barry merengut menolak botol antasida yang disodorkan Prof
    return mergeLife(
      BARRY,
      f,
      { seed: 203, moods: [[L03_0, "marah"]], hits: [[L03_0 + 25, "tilt", 0.85]] },
      { seed: 203, stances: [[L03_0, "tegang"]], gestures: [] },
      {
        view: "sideR",
        pitch: -6,
        armR: [54, 72],
        armL: [-12, 20],
        expr: "marah",
        mouth: undefined,
      },
    );
  }, [f]);

  const rivalCongressPose = useMemo<RetroParams>(() => {
    if (f < L02_1) {
      const slapK = e01(clamp01((f - (L02_0 + 48)) / 30));
      return mergeLife(
        PROF_RIVAL,
        f,
        { seed: 202, moods: [[L02_0, "sombong"]], hits: [[L02_0 + 72, "nod", 0.9]] },
        { seed: 202, stances: [[L02_0, "sombong"]], gestures: [] },
        {
          view: "sideL",
          pitch: lerp(0, 10, slapK),
          // Pada sideL: armL = lengan depan mengayun menampar kertas riset!
          armL: [lerp(34, 88, slapK), lerp(36, 8, slapK)],
          armR: [24, 38],
          expr: "marah",
          mouth: undefined,
        },
      );
    }
    // s03_dogma[0]: Prof Rival tertawa sombong menyodorkan botol ANTASIDA tepat ke depan Barry!
    const shove = e01(clamp01((f - (L03_0 + 20)) / 36));
    return mergeLife(
      PROF_RIVAL,
      f,
      {
        seed: 204,
        moods: [[L03_0, "tertawa"]],
        talk: lipSync(sec, DIALOGUE_WORDS.rivalDogma),
        hits: [[L03_0 + 35, "nod", 0.9]],
      },
      { seed: 204, stances: [[L03_0, "sombong"]], gestures: [] },
      {
        view: "sideL",
        pitch: 6,
        armL: [lerp(44, 84, shove), lerp(38, 12, shove)],
        armR: [30, 42],
        expr: "licik",
        mouthOpen: lipSync(sec, DIALOGUE_WORDS.rivalDogma) > 0.25 ? 0.75 : 0.15,
        mouth: undefined,
      },
    );
  }, [f, sec]);

  // --- ZONE 3 (KLINIK): s04_0 dilarang uji manusia, s04_1 tenang + ranjang, s05_0 mual muntah membungkuk
  const barryClinicPose = useMemo<RetroParams>(() => {
    if (f < L04_1) {
      // s04_0: Papan UJI MANUSIA DILARANG di belakang; Barry hadap depan menunjuk dadanya bertekad!
      return mergeLife(
        BARRY,
        f,
        { seed: 301, moods: [[L04_0, "marah"]], hits: [[L04_0 + 28, "nod", 1.0]] },
        { seed: 301, stances: [[L04_0, "tegang"]], gestures: [] },
        {
          view: "front",
          turn: 0.08,
          // armL menunjuk ke dada sendiri (tekuk siku ke dalam dada); armR memegang beaker baru
          armL: [-38, 118],
          armR: [66, 36],
          expr: "marah",
          mouth: undefined,
        },
      );
    }
    if (f < L05_0) {
      // s04_1: Hari 1 masih tenang di ruang observasi dengan ranjang
      return mergeLife(
        BARRY,
        f,
        { seed: 302, moods: [[L04_1, "senang"]], hits: [[L04_1 + 25, "nod", 0.75]] },
        { seed: 302, stances: [[L04_1, "santai"]], gestures: [[L04_1 + 32, "wave", 0.85]] },
        { view: "front", turn: 0.22 },
      );
    }
    // s05_0: Hari kelima — membungkuk dalam memegangi perut & muntah tepat ke tong sampah!
    const bend = e01(clamp01((f - L05_0) / 36));
    const retch = f > L05_0 + 48 && f < L05_1 - 15;
    return mergeLife(
      BARRY,
      f,
      { seed: 303, moods: [[L05_0, "kaget"]], hits: [[L05_0 + 52, "shake", 1.1]] },
      { seed: 303, stances: [[L05_0, "tegang"]], gestures: [] },
      {
        view: "sideR",
        pitch: lerp(24, 48, bend),
        // Kedua tangan menekuk tepat memegangi perut di depan badan + lutut ditekuk kesakitan
        armL: [24, 78],
        armR: [30, 74],
        legL: [24, -42],
        legR: [10, -26],
        squash: lerp(0.02, 0.09, bend),
        expr: retch ? "kaget" : "meringis",
        mouthOpen: retch ? 0.92 : 0,
        mouth: undefined,
        sweat: true,
      },
    );
  }, [f]);

  const rivalClinicPose = useMemo<RetroParams>(() => {
    const inDay5 = f >= L05_0;
    return mergeLife(
      PROF_RIVAL,
      f,
      {
        seed: 304,
        moods: [[L04_1, "tertawa"], [L05_0 + 12, "kaget"]],
        hits: [[L04_1 + 35, "nod", 0.9], [L05_0 + 18, "tilt", 0.95]],
      },
      {
        seed: 304,
        stances: [[L04_1, "sombong"], [L05_0 + 12, "tegang"]],
        gestures: [[L04_1 + 40, "cheer", 0.65]],
      },
      inDay5
        ? { view: "sideL", pitch: -8, armL: [52, 74], armR: [44, 68], expr: "kaget", mouth: undefined, sweat: true }
        : { view: "sideL", pitch: -4, armL: [68, 42], armR: [24, 30], expr: "senang", mouthOpen: 0.85, mouth: undefined },
    );
  }, [f]);

  // --- ZONE 4A (ANALOGI): s07_0 bingung hujan asam, s07_1 pakai payung -> jongkok ngumpet bawah karpet
  const isAnalogiHide = f >= L07_1 + 88;
  const analogiHideK = e01(clamp01((f - (L07_1 + 88)) / 24));
  const analogiX = f < L07_1 ? 56.0 : lerp(55.58, 56.24, e01(clamp01((f - L07_1) / 100)));

  const analogiPose = useMemo<RetroParams>(() => {
    if (f < L07_1) {
      return mergeLife(
        TOKO_ANALOGI,
        f,
        { seed: 501, moods: [[L07_0, "kaget"]], hits: [[L07_0 + 18, "tilt", 0.95]] },
        { seed: 501, stances: [[L07_0, "tegang"]], gestures: [[L07_0 + 20, "shrug", 0.9]] },
        { view: "front", armL: [-112, -24], armR: [112, 24], expr: "kaget", mouth: undefined },
      );
    }
    if (!isAnalogiHide) {
      // Pegang payung kimia tinggi di atas kepala melindungi dari hujan asam
      return mergeLife(
        TOKO_ANALOGI,
        f,
        { seed: 502, moods: [[L07_1, "nyengir"]], hits: [] },
        { seed: 502, stances: [[L07_1, "senang"]], gestures: [] },
        {
          view: "sideR",
          pitch: 4,
          armR: [114, 58],
          armL: [-16, 22],
          legL: [14, -22],
          legR: [-14, 22],
          expr: "senang",
          mouth: undefined,
        },
      );
    }
    // Jongkok rendah ngumpet tepat di bawah atap karpet!
    return mergeLife(
      TOKO_ANALOGI,
      f,
      { seed: 503, moods: [[L07_1 + 92, "nyengir"]], hits: [] },
      { seed: 503, stances: [[L07_1 + 92, "santai"]], gestures: [] },
      {
        view: "sideR",
        pitch: lerp(6, 26, analogiHideK),
        legL: [lerp(12, 100, analogiHideK), lerp(-18, -122, analogiHideK)],
        legR: [lerp(-12, 104, analogiHideK), lerp(18, -126, analogiHideK)],
        armL: [lerp(-10, 74, analogiHideK), lerp(18, 22, analogiHideK)],
        armR: [lerp(114, 82, analogiHideK), lerp(58, 18, analogiHideK)],
        expr: "nyengir",
        mouth: undefined,
      },
    );
  }, [analogiHideK, f, isAnalogiHide]);

  // --- ZONE 5 (NOBEL): s10_0a dunia terdiam, s10_0b Barry angkat Medali Nobel, s10_1 kembalikan antasida ke Prof
  const barryNobelPose = useMemo<RetroParams>(() => {
    if (f < L10_HERO) {
      return mergeLife(
        BARRY,
        f,
        { seed: 601, moods: [[L10_0, "senang"]], hits: [[L10_0 + 24, "nod", 0.9]] },
        { seed: 601, stances: [[L10_0, "senang"]], gestures: [[L10_0 + 28, "wave", 0.9]] },
        { view: "front", turn: 0.15 },
      );
    }
    if (f < L10_1) {
      // Hero angkat Medali Nobel besar tepat di area tengah-dada agar tidak terpotong di kiri!
      return mergeLife(
        BARRY,
        f,
        { seed: 602, moods: [[L10_HERO, "senang"]], hits: [[L10_HERO + 18, "nod", 1.0]] },
        { seed: 602, stances: [[L10_HERO, "senang"]], gestures: [] },
        {
          view: "front",
          turn: 0.12,
          armR: [112, 62],
          armL: [-110, -25],
          expr: "senang",
          mouth: undefined,
        },
      );
    }
    // s10_1: Callback 2-shot berhadapan — Barry sideR menyodorkan Botol Antasida lurus ke depan wajah Prof!
    const pushOut = e01(clamp01((f - (L10_1 + 10)) / 28));
    return mergeLife(
      BARRY,
      f,
      {
        seed: 603,
        moods: [[L10_1, "nyengir"]],
        talk: lipSync(sec, DIALOGUE_WORDS.barryCallback),
        hits: [[L10_1 + 18, "tilt", 0.9]],
      },
      { seed: 603, stances: [[L10_1, "sombong"]], gestures: [] },
      {
        view: "sideR",
        pitch: 6,
        armR: [lerp(42, 86, pushOut), lerp(24, 10, pushOut)],
        armL: [54, 48],
        expr: "nyengir",
        mouthOpen: lipSync(sec, DIALOGUE_WORDS.barryCallback) > 0.28 ? 0.55 : 0,
        mouth: undefined,
      },
    );
  }, [f, sec]);

  const rivalNobelPose = useMemo<RetroParams>(() => {
    const isCallback = f >= L10_1;
    return mergeLife(
      PROF_RIVAL,
      f,
      {
        seed: 604,
        moods: [[L10_0, "kaget"]],
        hits: [[L10_0 + 25, "shake", 0.9], [L10_1 + 22, "shake", 1.1]],
      },
      { seed: 604, stances: [[L10_0, "tegang"]], gestures: [] },
      isCallback
        ? { view: "sideL", pitch: -10, armL: [46, 86], armR: [36, 78], expr: "kaget", mouthOpen: 0.85, mouth: undefined, sweat: true }
        : { view: "front", turn: -0.2, armL: [-28, 86], armR: [28, -86], expr: "kaget", mouthOpen: 0.75, mouth: undefined },
    );
  }, [f]);

  /* ---- Mood HDRI & 4-Lapis Pencahayaan Dinamis */
  const activeMood: HdriMood = inZoneAnalogi
    ? "siang"
    : inZoneMacro
    ? "malam"
    : inZoneNobel
    ? "senja"
    : f >= L06_0 && f < L07_0
    ? "malam"
    : f >= L05_0 && f < L06_0
    ? "senja"
    : f >= L09_0 && f < L10_0
    ? "siang"
    : "interior";

  const isDarkMood = activeMood === "malam";
  const keyColor = inZoneAnalogi ? "#fffdf5" : isDarkMood ? "#a5c8ff" : activeMood === "senja" ? "#ffd29b" : "#fff4dc";
  const keyIntensity = inZoneAnalogi ? 2.15 : isDarkMood ? 1.45 : 2.05;
  const fillIntensity = inZoneAnalogi ? 0.95 : isDarkMood ? 0.42 : 0.68;

  /* ---- Transisi SteamWipe 3D hanya tepat di jendela cut antar-zona (BUG LAMA DIPERBAIKI!) */
  const activeWipe = [L02_0, L04_0, L09_0, L10_0].map((c) => wipeWindow(f, c, 9)).find((u) => u > 0) ?? 0;

  // Fase 2 tahap DioramaLendirMacro s08: 0..0.46 menetralkan asam; 0.46..1.0 menyelam sembunyi di lendir
  const macroPhase = f < L08_1
    ? clamp01((f - L08_0) / Math.max(1, L08_1 - L08_0)) * 0.45
    : 0.48 + clamp01((f - L08_1) / Math.max(1, L09_0 - L08_1)) * 0.52;

  return (
    <KitProvider assets={LAB_ASSETS}>
      <ambientLight intensity={fillIntensity} />
      <directionalLight position={[cam.look[0] - 4, -3, 2]} intensity={0.28} color={inZoneAnalogi ? "#bae6fd" : "#e2d4c0"} />
      <directionalLight
        position={[cam.look[0] + 6, 4.2, 6]}
        intensity={keyIntensity}
        color={keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[cam.look[0] - 5, 6.5, -7]} intensity={isDarkMood ? 1.35 : 0.72} color="#93c5fd" />

      <RetroSky at={cam.pos} pal={inZoneAnalogi ? "siang" : isDarkMood ? "malamKabut" : "siang"} sunU={0.62} />
      <Rig cam={cam} />

      {/* ================= ZONA 1: ROYAL PERTH LAB (X = 0) ================= */}
      {inZoneLab && (
        <group>
          <RoomShell xCenter={0} floorMat={mLabFloor} backMat={mBrick} />
          {!(f >= L06_1 && f < L07_0) && <PapanTeks3D position={[0, 3.32, -3.82]} size={[2.45, 0.66]} title="ROYAL PERTH LAB" subtitle="AUSTRALIA · 1984" bg="#0f172a" border="#38bdf8" />}
          <SunWindow position={[-2.25, 1.55, -3.86]} night={isDarkMood} />
          <SunWindow position={[1.45, 1.55, -3.86]} night={isDarkMood} />
          <KitAsset name="Light_Ceiling1" position={[0, 4.15, -0.5]} />
          <KitAsset name="Kitchen_Cabinet1" position={[-2.9, 0, -3.1]} />
          <KitAsset name="Kitchen_Sink" position={[-2.1, 0, -3.1]} />
          <KitAsset name="Kitchen_2Drawers" position={[-1.4, 0, -3.1]} />
          <KitAsset name="Bookshelf" position={[-0.85, 0, -3.25]} />
          <KitAsset name="OfficeChair" position={[-0.95, 0, -1.6]} rotation={[0, 0.4, 0]} />
          <KitAsset name="Door_1" position={[3.35, 0, -3.65]} />
          <KitAsset name="Trashcan_Small1" position={[-3.4, 0, -2.1]} />
          <KitAsset name="Houseplant_4" position={[-1.1, 0, -2.6]} />
          <KitAsset name="PineTree_1" position={[-4.8, 0, -5.8]} scale={0.75} />

          {/* Sudut "TANPA IZIN!" & Foto Istri untuk s01_minum[1] */}
          <PapanTeks3D position={[2.28, 2.26, -3.15]} size={[1.55, 0.54]} title="TANPA IZIN!" subtitle="IZIN ATASAN: DITOLAK ✕" bg="#7f1d1d" border="#fca5a5" />
          <group position={[1.74, 0, -2.25]}>
            <KitAsset name="Kitchen_2Drawers" position={[0, 0, 0]} />
            <FotoIstriDanMemo position={[0, 0.90, 0.10]} scale={1.08} rotY={0.18} />
          </group>

          {/* Meja Lab Utama: monitor besar + mikroskop di posisi jelas bebas halangan */}
          <group position={[0.12, 0, -0.78]}>
            <mesh position={[0, 0.84, 0]} castShadow receiveShadow material={mLabTop}>
              <boxGeometry args={[2.5, 0.06, 0.96]} />
            </mesh>
            <mesh position={[0, 0.41, 0]} castShadow receiveShadow material={mSteel}>
              <boxGeometry args={[2.38, 0.82, 0.88]} />
            </mesh>
            <CawanPetri position={[-0.92, 0.87, 0.22]} rotY={0.2} />
            <CawanPetri position={[-0.68, 0.87, 0.28]} rotY={-0.3} />
            <MikroskopDanMonitor
              position={[0.15, 0.87, 0.05]}
              positive={f >= L06_0 && f < L09_0}
              cured={f >= L09_1}
              monScale={f >= L06_0 && f < L07_0 ? 1.22 : 1.08}
            />
            <KitAsset name="Light_Desk" position={[-1.08, 0.87, -0.2]} />
          </group>
          <pointLight position={[0.15, 2.1, 0.2]} intensity={isDarkMood ? 12 : 4} distance={7} color={isDarkMood ? "#7dd3fc" : "#fff7ed"} />

          {/* Tokoh Barry Lab */}
          {(() => {
            const barryPos: [number, number, number] =
              f < L01_1
                ? [0.24, 0, 0.45]
                : f < L02_0
                ? [2.54, 0, -1.65]
                : f >= L06_0 && f < L06_1
                ? [-0.44, 0, 0.25]
                : f >= L06_1 && f < L07_0
                ? [-1.65, 0, -0.20] // minggir saat close-up mikroskop Ara
                : [-0.44, 0, 0.45];
            return (
              <>
                <RetroCard p={barryLabPose} position={barryPos} height={1.92} card={CARD_PBR} />
                {f < L01_1 && (
                  <RetroInHand p={barryLabPose} position={barryPos} height={1.92} cam={cam.pos} hand="R" off={[0.0, 0.04, 0.04]}>
                    <BeakerBakteri
                      scale={1.24}
                      tilt={lerp(0.05, 1.05, e01(clamp01((f - 18) / 72)))}
                      fillFrac={lerp(0.88, 0.14, clamp01((f - 55) / 85))}
                      time={sec}
                    />
                  </RetroInHand>
                )}
                {f >= L01_1 && f < L02_0 && (
                  <RetroInHand p={barryLabPose} position={barryPos} height={1.92} cam={cam.pos} hand="R" off={[0.0, 0.02, 0.04]}>
                    <BeakerBakteri scale={1.15} tilt={0.1} fillFrac={0.25} time={sec} />
                  </RetroInHand>
                )}
                {f >= L09_0 && f < L09_1 && p9 < 0.46 && (
                  <RetroInHand p={barryLabPose} position={barryPos} height={1.92} cam={cam.pos} hand="R" off={[0.01, 0.02, 0.03]}>
                    <KapsulAntibiotik scale={1.65} rot={[0, 0, 0.95]} />
                  </RetroInHand>
                )}
              </>
            );
          })()}

          {/* Rekan lab melihat kaget di s01_0 & s01_1 */}
          {f < L01_1 && (
            <RetroCard
              p={mergeLife(
                ROBIN,
                f,
                { seed: 111, moods: [[0, "curiga"], [68, "kaget"]], hits: [[72, "shake", 0.85]] },
                { seed: 111, stances: [[0, "tegak"], [70, "tegang"]], gestures: [[75, "shrug", 0.7]] },
                { turn: 0.35 },
              )}
              position={[-0.54, 0, 0.05]}
              height={1.85}
              card={CARD_PBR}
            />
          )}
          {f < L01_1 && f > 70 && <ComicVfx kind="shock" position={[-0.54, 1.92, 0.10]} progress={clamp01((f - 70) / 85)} size={0.52} />}

          {/* s06_1: Ara menunjuk mikroskop + monitor */}
          {f >= L06_1 && f < L07_0 && (
            <>
              <RetroCard p={araLabPose} position={[0.38, 0, -0.15]} height={1.78} card={CARD_PBR} />
              <ImpactBurst origin={[-0.25, 1.15, -0.60]} progress={clamp01((f - L06_1) / 55)} scale={0.44} color="#bef264" ringColor="#fb7185" />
            </>
          )}

          {/* s09_sembuh: XRayLambung organik berangsur sembuh total + spark */}
          {f >= L09_0 && (
            <>
              <XRayLambung
                position={[0.40, 1.12, 0.55]}
                scale={f >= L09_1 ? 0.92 : 0.98}
                opacity={e01(p9 / 0.16)}
                time={sec}
                infection={f >= L09_1 ? 0 : Math.max(0, 1 - p9 * 2.1)}
                cleanse={f >= L09_1 ? 1 : e01((p9 - 0.34) / 0.35)}
                mode="cure"
              />
              {f >= L09_1 && <ComicVfx kind="sparkle" position={[-0.78, 1.72, 0.45]} progress={clamp01((f - L09_1) / 130)} size={0.50} />}
            </>
          )}
        </group>
      )}

      {/* ================= ZONA 2: AULA KONGRES MEDIS 1983 (X = 18) ================= */}
      {inZoneCongress && (
        <group>
          <RoomShell xCenter={18} floorMat={mWoodFloor} backMat={mCurtainBlue} />
          {(f < L02_1 || (f >= L03_0 && f < L03_1)) && <PapanTeks3D position={[18, 3.20, -3.82]} size={[2.65, 0.72]} title="KONGRES MEDIS 1983" subtitle="PERTH · GASTRITIS SYMPOSIUM" bg="#1e293b" border="#f59e0b" />}
          <KitAsset name="Light_Ceiling1" position={[18, 4.15, -0.5]} />
          <KitAsset name="Carpet_1" position={[18, 0.01, -0.4]} scale={[1.6, 1, 1.6]} />
          <InstancedKit name="Chair_2" instances={congressChairs} />
          <KitAsset name="Houseplant_4" position={[15.8, 0, -3.0]} />
          <KitAsset name="Houseplant_1" position={[16.9, 0, -3.1]} />
          <KitAsset name="Light_Floor1" position={[19.8, 0, -2.9]} />

          {/* Meja Makanan Pedas + Burger + Pizza + Cabai + Papan "MAAG = STRES + PEDAS!" */}
          <group position={[18.0, 0, -1.65]}>
            <KitAsset name="Desk" position={[0, 0, 0]} scale={[1.45, 1.32, 1.25]} />
            <KitAsset name="Burger" position={[-0.38, 0.68, 0.12]} scale={1.75} />
            <KitAsset name="Pizza_Slice" position={[-0.02, 0.68, 0.18]} rotation={[0, 0.35, 0]} scale={1.95} />
            <KitAsset name="KetchupBottle" position={[0.35, 0.68, 0.10]} scale={1.9} />
            <KitAsset name="Plate" position={[0.14, 0.68, 0.28]} scale={1.45} />
            <CabaiPedas position={[0.07, 0.71, 0.28]} scale={1.35} rot={[0.1, 0.4, 0]} />
            <CabaiPedas position={[0.16, 0.72, 0.30]} scale={1.30} rot={[0.2, -0.6, 0.1]} />
            <CabaiPedas position={[0.22, 0.71, 0.23]} scale={1.25} rot={[-0.1, 1.1, 0]} />
            <KitAsset name="Soda" position={[-0.22, 0.68, -0.06]} scale={1.6} />
          </group>
          {f >= L02_1 && f < L03_0 && (
            <PapanTeks3D position={[18.0, 2.12, -2.55]} size={[1.46, 0.48]} title="MAAG = STRES & PEDAS!" subtitle="KEYAKINAN AHLI 1983" bg="#7f1d1d" border="#fbbf24" />
          )}

          {/* Saat s02_1 (makanan pedas & stres), tampilkan 2 ahli memegangi kepala stres persis di belakang meja! */}
          {f >= L02_1 && f < L03_0 && (
            <>
              <RetroCard
                p={mergeLife(
                  PROF_RIVAL,
                  f,
                  { seed: 221, moods: [[L02_1, "marah"]], hits: [[L02_1 + 22, "shake", 1.0]] },
                  { seed: 221, stances: [[L02_1, "tegang"]], gestures: [] },
                  { view: "front", armL: [-24, -142], armR: [24, 142], expr: "meringis", mouth: undefined, sweat: true },
                )}
                position={[17.64, 0, -2.15]}
                height={1.72}
                card={CARD_PBR}
              />
              <RetroCard
                p={mergeLife(
                  FIGURAN[1],
                  f,
                  { seed: 222, moods: [[L02_1, "marah"]], hits: [[L02_1 + 35, "shake", 0.9]] },
                  { seed: 222, stances: [[L02_1, "tegang"]], gestures: [] },
                  { view: "front", armL: [-26, -140], armR: [26, 140], expr: "kaget", mouth: undefined, sweat: true },
                )}
                position={[18.36, 0, -2.15]}
                height={1.72}
                card={CARD_PBR}
              />
              <ComicVfx kind="anger" position={[17.62, 1.72, -1.95]} progress={clamp01((f - L02_1) / 140)} size={0.38} />
              <ComicVfx kind="anger" position={[18.38, 1.72, -1.95]} progress={clamp01((f - L02_1 - 20) / 140)} size={0.38} />
            </>
          )}

          {/* Saat s02_0 (tolak riset) dan s03_0 (sodorkan antasida), Barry & Rival beraksi saling berhadapan! */}
          {(f < L02_1 || (f >= L03_0 && f < L03_1)) && (
            <>
              <RetroCard p={barryCongressPose} position={[17.50, 0, 0.25]} height={1.88} card={CARD_PBR} />
              <RetroCard p={rivalCongressPose} position={[18.36, 0, 0.25]} height={1.92} card={CARD_PBR} />

              {f < L02_1 && (
                <>
                  <RetroInHand p={barryCongressPose} position={[17.50, 0, 0.25]} height={1.88} cam={cam.pos} hand="R" off={[0.04, 0.02, 0.05]}>
                    <KertasRiset scale={1.18} rejected={f >= L02_0 + 72} />
                  </RetroInHand>
                  {f >= L02_0 + 70 && (
                    <>
                      <ImpactBurst origin={[17.90, 1.25, 0.35]} progress={clamp01((f - (L02_0 + 70)) / 55)} scale={0.42} color="#ef4444" ringColor="#fbbf24" />
                      <ComicVfx kind="bam" label="DITOLAK!" position={[17.93, 1.38, 0.48]} progress={clamp01((f - (L02_0 + 70)) / 90)} size={0.46} />
                    </>
                  )}
                </>
              )}

              {f >= L03_0 && f < L03_1 && (
                // Pada sideL: hand="R" menempel ke lengan depan armL milik Prof Rival!
                <RetroInHand p={rivalCongressPose} position={[18.36, 0, 0.25]} height={1.92} cam={cam.pos} hand="R" off={[-0.04, 0.02, 0.06]}>
                  <BotolAntasida scale={1.68} rot={[0, 0, 0.25]} />
                </RetroInHand>
              )}
            </>
          )}

          {/* s03_1: Macro Asam Aki pH 1.5 + Kantung Lambung Organik menghancurkan kuman */}
          {f >= L03_1 && (
            <>
              <AkiAsam3D position={[17.56, 0.72, 1.55]} scale={0.68} rotY={0.18} />
              <XRayLambung position={[18.14, 1.06, 1.55]} scale={0.82} opacity={e01((f - L03_1) / 14)} time={sec} infection={0.0} cleanse={0.0} mode="acid_test" />
              <DustBurst origin={[18.12, 1.00, 1.65]} progress={clamp01((f - (L03_1 + 45)) / 90)} count={8} radius={0.55} color="#fde047" size={0.38} />
            </>
          )}
        </group>
      )}

      {/* ================= ZONA 3: KLINIK OBSERVASI HARI 1..5 (X = 36) ================= */}
      {inZoneClinic && (
        <group>
          <RoomShell xCenter={36} floorMat={mWoodFloor} backMat={mConcreteWall} wallColor="#dbeafe" />
          {f < L05_0 && <PapanTeks3D position={[36, 3.28, -3.82]} size={[2.45, 0.64]} title="UJI MANDIRI DR. BARRY" subtitle="ROYAL PERTH OBSERVATION" bg="#0f172a" border="#38bdf8" />}
          <SunWindow position={[35.95, 1.48, -3.86]} />
          <KitAsset name="Light_Ceiling1" position={[36, 4.15, -0.4]} />
          <KitAsset name="Carpet_1" position={[36.0, 0.01, -0.4]} scale={[1.5, 1, 1.4]} />

          <KitAsset name="Bed_Single" position={[36.75, 0, -1.75]} rotation={[0, Math.PI / 2, 0]} />
          <group position={[35.62, 0, -1.85]}>
            <KitAsset name="NightStand_1" position={[0, 0, 0]} />
            <KitAsset name="Light_Desk" position={[-0.10, 0.45, -0.06]} />
            <KitAsset name="Plate" position={[0.10, 0.45, 0.08]} scale={1.15} />
            <KitAsset name="Apple" position={[0.10, 0.48, 0.08]} scale={1.25} />
          </group>
          <KitAsset name="Bathroom_Sink" position={[34.35, 0, -3.1]} />
          <KitAsset name="Drawer_1" position={[35.15, 0, -3.2]} />
          <KitAsset name="Light_Floor1" position={[34.55, 0, -2.1]} />
          <KitAsset name="Houseplant_1" position={[37.5, 0, -3.0]} />
          <KitAsset name="Trashcan_Small1" position={f >= L05_0 ? [35.92, 0, 0.35] : [37.1, 0, -1.8]} scale={1.38} />
          <KitAsset name="BirchTree_1" position={[34.0, 0, -5.8]} scale={0.7} />

          {/* s04_0: Papan merah UJI MANUSIA DILARANG tepat di belakang Barry */}
          {f < L04_1 && (
            <PapanTeks3D position={[36.0, 2.28, -2.35]} size={[2.1, 0.72]} title="UJI MANUSIA: DILARANG! ✕" subtitle="KOMITE ETIK MEDIS · 1984" bg="#7f1d1d" border="#fca5a5" />
          )}

          {/* s04_0, s04_1, & s05_0: Aktor di klinik (disembunyikan saat s05_1 macro lambung) */}
          {f < L05_1 && (
            <>
              <RetroCard p={barryClinicPose} position={f < L04_1 ? [36.0, 0, 0.35] : [35.42, 0, 0.35]} height={1.90} card={CARD_PBR} />
              {f < L04_1 && (
                <RetroInHand p={barryClinicPose} position={[36.0, 0, 0.35]} height={1.90} cam={cam.pos} hand="R" off={[0.02, 0.04, 0.03]}>
                  <BeakerBakteri scale={1.18} fillFrac={0.8} time={sec} />
                </RetroInHand>
              )}
              {f >= L04_1 && (
                <>
                  <RetroCard p={rivalClinicPose} position={f < L05_0 ? [36.32, 0, 0.15] : [36.26, 0, -0.10]} height={1.88} card={CARD_PBR} />
                  <RetroInHand
                    p={rivalClinicPose}
                    position={f < L05_0 ? [36.32, 0, 0.15] : [36.26, 0, -0.10]}
                    height={1.88}
                    cam={cam.pos}
                    hand="R"
                    off={[0.0, 0.04, 0.04]}
                  >
                    <BotolAntasida scale={1.32} />
                  </RetroInHand>
                </>
              )}
              {f >= L05_0 && (
                <>
                  <VomitSplash3D origin={[35.72, 1.02, 0.35]} progress={clamp01((f - (L05_0 + 42)) / 100)} time={sec} />
                  <ComicVfx kind="sweat" position={[35.22, 1.48, 0.40]} progress={clamp01((f - L05_0) / 120)} size={0.58} />
                  <ComicVfx kind="shock" position={[36.18, 1.66, -0.05]} progress={clamp01((f - (L05_0 + 20)) / 110)} size={0.40} />
                </>
              )}
            </>
          )}

          {/* s05_1: Cut macro ke dinding lambung radang digerogoti koloni bakteri! */}
          {f >= L05_1 && (
            <XRayLambung position={[36.0, 0.90, 1.55]} scale={0.82} opacity={e01((f - L05_1) / 14)} time={sec} infection={0.96} cleanse={0.0} mode="erode" />
          )}
        </group>
      )}

      {/* ================= ZONA 4A: PATTERN INTERRUPT HUJAN ASAM & KARPET DI LANTAI (X = 56) ================= */}
      {inZoneAnalogi && (
        <group>
          <RoomShell xCenter={56} floorMat={mGrass} openSky={true} width={22} depth={18} />
          <pointLight position={[56, 3.2, 1.6]} intensity={5.5} distance={12} color="#fffbeb" />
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

          {/* Karpet Lendir menapak di lantai trotoar (muncul saat s07_1 agar #13 taman hujan asam bersih) */}
          {f >= L07_1 && <KarpetLendir3D position={[56.28, 0.14, 0.20]} carpetMat={mCarpetShield} />}

          <RetroCard p={analogiPose} position={[analogiX, 0.14, 0.20]} height={isAnalogiHide ? 1.50 : 1.72} card={CARD_PBR} />
          {f >= L07_1 && !isAnalogiHide && (
            <RetroInHand p={analogiPose} position={[analogiX, 0.14, 0.20]} height={1.72} cam={cam.pos} hand="R" off={[0.0, 0.0, 0.04]}>
              <PayungPerisai scale={0.95} />
            </RetroInHand>
          )}

          {/* Hujan Asam terang memercik di payung atau di atap karpet */}
          <AcidRain3D
            center={[56.0, 2.2, 0.2]}
            spread={[5.0, 3.8, 2.8]}
            count={95}
            time={sec}
            shieldPos={
              f >= L07_1 && !isAnalogiHide
                ? [analogiX + 0.1, 1.88, 0.20]
                : isAnalogiHide
                ? [56.28, 1.60, 0.20]
                : undefined
            }
            shieldRadius={isAnalogiHide ? 1.45 : 0.85}
          />
          {f < L07_1 && (
            <ComicVfx kind="question" position={[56.38, 1.98, 0.25]} progress={clamp01((f - L07_0) / 110)} size={0.72} />
          )}
          {f >= L07_1 && (
            <ComicVfx kind="sparkle" position={[56.98, 1.98, 0.25]} progress={clamp01(p7 - 0.3)} size={0.60} />
          )}
        </group>
      )}

      {/* ================= ZONA 4B: MACRO 2-TAHAP NETRALKAN ASAM -> SEMBUNYI DI LENDIR (X = 68) ================= */}
      {inZoneMacro && (
        <group>
          <RoomShell xCenter={68} floorMat={mSteel} wallColor="#0f172a" />
          <pointLight position={[68, 2.4, 1.6]} intensity={14} distance={9} color="#7dd3fc" />
          <DioramaLendirMacro position={[68.0, 0.95, 0.0]} time={sec} phase={macroPhase} />
        </group>
      )}

      {/* ================= ZONA 5: PANGGUNG HADIAH NOBEL 2005 (X = 84) ================= */}
      {inZoneNobel && (
        <group>
          <RoomShell xCenter={84} floorMat={mWoodFloor} backMat={mNobelStage} />
          <mesh position={[84, 0.015, 0.6]} receiveShadow material={mRedCarpet}>
            <boxGeometry args={[3.2, 0.03, 7.5]} />
          </mesh>
          <PapanTeks3D position={[84, 3.02, -3.78]} size={[2.85, 0.84]} title="" goldStyle />
          <KitAsset name="Light_Ceiling1" position={[84, 4.15, -0.5]} />
          <KitAsset name="Table_RoundLarge" position={[84.0, 0, -1.55]} scale={0.72} />
          <KitAsset name="Houseplant_1" position={[84.0, 0.45, -1.55]} scale={0.9} />
          <HeadlightRig position={[81.2, 3.5, -2.5]} dir={[0.48, -0.78, 0.42]} radius={0.2} beamLen={5.5} beamSpread={1.5} color="#fef08a" intensity={0.9} />
          <HeadlightRig position={[86.8, 3.5, -2.5]} dir={[-0.48, -0.78, 0.42]} radius={0.2} beamLen={5.5} beamSpread={1.5} color="#fef08a" intensity={0.9} />
          <InstancedKit name="Chair_2" instances={nobelChairs} />
          <KitAsset name="Houseplant_4" position={[81.5, 0, -3.2]} />
          <KitAsset name="Houseplant_4" position={[86.5, 0, -3.2]} />

          {/* 4 Dokter audiens terdiam melongo ("Dunia medis terdiam!") */}
          <RetroCard
            p={mergeLife(FIGURAN[0], f, { seed: 611, moods: [[L10_0, "kaget"]] }, { seed: 611, stances: [[L10_0, "tegang"]], gestures: [] }, { expr: "kaget", mouthOpen: 0.7, mouth: undefined })}
            position={[82.75, 0, -0.65]}
            height={1.78}
            card={CARD_PBR}
          />
          <RetroCard
            p={mergeLife(FIGURAN[1], f, { seed: 612, moods: [[L10_0, "kaget"]] }, { seed: 612, stances: [[L10_0, "tegang"]], gestures: [] }, { expr: "kaget", mouthOpen: 0.7, mouth: undefined })}
            position={[83.35, 0, -0.95]}
            height={1.80}
            card={CARD_PBR}
          />
          <RetroCard
            p={mergeLife(FIGURAN[2], f, { seed: 613, moods: [[L10_0, "kaget"]] }, { seed: 613, stances: [[L10_0, "tegang"]], gestures: [] }, { expr: "kaget", mouthOpen: 0.7, mouth: undefined })}
            position={[84.65, 0, -0.95]}
            height={1.82}
            card={CARD_PBR}
          />
          <RetroCard
            p={mergeLife(FIGURAN[3], f, { seed: 614, moods: [[L10_0, "kaget"]] }, { seed: 614, stances: [[L10_0, "tegang"]], gestures: [] }, { expr: "kaget", mouthOpen: 0.7, mouth: undefined })}
            position={[85.25, 0, -0.65]}
            height={1.80}
            card={CARD_PBR}
          />

          {/* Barry + Medali Nobel + Botol Antasida Callback */}
          {(() => {
            const bPos: [number, number, number] = f < L10_1 ? [83.68, 0, 0.45] : [83.58, 0, 0.35];
            return (
              <>
                <RetroCard p={barryNobelPose} position={bPos} height={1.90} card={CARD_PBR} />
                {f < L10_1 ? (
                  <RetroInHand p={barryNobelPose} position={bPos} height={1.90} cam={cam.pos} hand="R" off={[0.0, 0.04, 0.04]}>
                    <MedaliNobel scale={1.48} />
                  </RetroInHand>
                ) : (
                  <>
                    {/* Medali tetap tergantung di tangan kiri depan Barry, sementara tangan kanan menyodorkan BotolAntasida ke Prof! */}
                    <RetroInHand p={barryNobelPose} position={bPos} height={1.90} cam={cam.pos} hand="L" off={[0.02, -0.02, 0.04]}>
                      <MedaliNobel scale={1.25} />
                    </RetroInHand>
                    <RetroInHand p={barryNobelPose} position={bPos} height={1.90} cam={cam.pos} hand="R" off={[0.04, 0.03, 0.04]}>
                      <BotolAntasida scale={1.45} rot={[0, 0, -0.30]} />
                    </RetroInHand>
                  </>
                )}
              </>
            );
          })()}

          <RetroCard p={rivalNobelPose} position={f < L10_1 ? [84.62, 0, 0.30] : [84.36, 0, 0.35]} height={1.90} card={CARD_PBR} />
          {f >= L10_1 && (
            <ComicVfx kind="shock" position={[84.34, 1.78, 0.45]} progress={clamp01((f - L10_1) / 140)} size={0.40} />
          )}
          {f >= L10_HERO && f < L10_1 && (
            <DebrisBurst origin={[83.85, 2.25, 0.3]} progress={clamp01((f - L10_HERO) / 110)} count={18} color="#facc15" spread={1.8} height={1.4} size={0.07} />
          )}
        </group>
      )}

      {/* TRANSISI UAP 3D PER CUT BESAR */}
      {activeWipe > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={activeWipe} tint="#eef3f8" />}

      {/* PASCA-PROSES SINEMATIK + HDRI + BOKEH DoF */}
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
            range: inZoneMacro || (f >= L03_1 && f < L04_0) || (f >= L05_1 && f < L06_0) ? 3.2 : f >= L10_0 && f < L10_HERO ? 7.0 : 4.6,
            blur: inZoneMacro ? 4.2 : inZoneAnalogi ? 2.5 : 3.8,
          },
        }}
      />
    </KitProvider>
  );
};

/* ------------------------------------------------------------------ Lensa Okuler Mikroskop 2D (s06_1 "Lihat mikroskopnya!") */
const LensaMikroskopHud: React.FC<{ f: number }> = ({ f }) => {
  const sec = toSec(f, DOKTER_BAKTERI_FPS);
  const pop = e01(clamp01((f - L06_1) / 16));
  const spiralCount = 12;
  return (
    <div
      style={{
        position: "absolute",
        top: 500,
        left: "34%",
        transform: `translateX(-50%) scale(${0.7 + 0.3 * pop})`,
        opacity: pop,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: 270,
          height: 270,
          borderRadius: "50%",
          border: "14px solid #0f172a",
          boxShadow: "0 0 0 5px #bef264, 0 18px 40px rgba(0,0,0,0.65), inset 0 0 42px rgba(0,0,0,0.7)",
          background: "radial-gradient(circle, #7f1d1d 0%, #450a0a 68%, #1e0507 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <svg width="270" height="270" viewBox="0 0 390 390">
          <circle cx="195" cy="195" r="180" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2" strokeDasharray="8 8" />
          <line x1="15" y1="195" x2="375" y2="195" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          <line x1="195" y1="15" x2="195" y2="375" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          {Array.from({ length: spiralCount }, (_, i) => {
            const ang = i * 0.52 + sec * 0.45;
            const rad = 28 + (i % 4) * 34;
            const cx = 195 + Math.cos(ang) * rad;
            const cy = 195 + Math.sin(ang * 1.15) * rad;
            const rot = (i * 42 + sec * 65) % 360;
            return (
              <g key={i} transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
                <path
                  d="M-24,-6 Q-12,-20 0,-2 Q12,18 24,4"
                  fill="none"
                  stroke="#bef264"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M-24,-6 Q-34,-12 -39,-4"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div
        style={{
          marginTop: 10,
          background: "#bef264",
          color: "#1a2e05",
          fontFamily: "Inter, sans-serif",
          fontWeight: 900,
          fontSize: 21,
          padding: "5px 16px",
          borderRadius: 999,
          border: "3px solid #ffffff",
          boxShadow: "0 6px 18px rgba(0,0,0,0.45)",
        }}
      >
        LENSA 1000× · PENUH KUMAN!
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ HUD Progres HARI 1 / 5 / 10, Badge & Callout 2D */
const HudDokterBakteri: React.FC<{ f: number }> = ({ f }) => {
  const showHud = f >= L04_1 && f < L07_0;
  const p8 = prog(f, "s08_fisika");
  const cam = useMemo(() => getCamAt(f), [f]);

  const dayStage = f >= L06_0 ? 3 : f >= L05_0 ? 2 : 1;
  const statusText = dayStage === 1 ? "TENANG" : dayStage === 2 ? "MUAL AKUT" : "BIOPSI POSITIF!";
  const statusColor = dayStage === 1 ? "#4ade80" : dayStage === 2 ? "#fb923c" : "#ef4444";

  let badge: { text: string; bg: string; fg: string; top: number } | null = null;
  if (f >= L02_0 + 70 && f < L02_1) {
    badge = { text: "RISET DITOLAK ✕", bg: "#ef4444", fg: "#ffffff", top: 430 };
  } else if (f >= L06_0 && f < L06_1) {
    badge = { text: "BIOPSI: H. PYLORI POSITIF ✓", bg: "#a3e635", fg: "#1a2e05", top: 515 };
  } else if (f >= L09_1 && f < L10_0) {
    badge = { text: "2 MINGGU · SEMBUH TOTAL ✓", bg: "#38bdf8", fg: "#082f49", top: 468 };
  } else if (f >= L10_HERO && f < L10_1) {
    badge = { text: "NOBEL KEDOKTERAN 2005 🏆", bg: "#facc15", fg: "#1c1917", top: 455 };
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {showHud && (
        <div
          style={{
            position: "absolute",
            top: 412,
            left: "50%",
            transform: "translateX(-50%)",
            width: 460,
            background: "rgba(15, 23, 42, 0.90)",
            border: "2.5px solid rgba(255,255,255,0.28)",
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
            border: "3px solid rgba(255,255,255,0.92)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            whiteSpace: "nowrap",
          }}
        >
          {badge.text}
        </div>
      )}

      {f >= L06_1 && f < L07_0 && <LensaMikroskopHud f={f} />}

      {/* Callout Ruang 2D tertaut presisi tanpa menabrak objek */}
      {f >= L03_1 && f < L04_0 && (
        <ScreenCallout
          worldPos={[18.12, 1.06, 1.55]}
          cam={cam}
          label="pH 1.5 · SEKUAT AKI?"
          sublabel="Kuman Dianggap Mati"
          color="#fbbf24"
          textColor="#1c1917"
          offset={[-120, -340]}
          progress={clamp01((f - L03_1 - 18) / 20)}
        />
      )}

      {f >= L08_0 && f < L09_0 && (
        <ScreenCallout
          worldPos={[68.0, f < L08_1 ? 1.55 : 1.05, 0.2]}
          cam={cam}
          label={f < L08_1 ? "PERISAI UREASE" : "LAPISAN LENDIR"}
          sublabel={f < L08_1 ? "Menetralkan Asam di Sekeliling" : "Bakteri Sembunyi Aman ✓"}
          color={f < L08_1 ? "#38bdf8" : "#facc15"}
          textColor="#0f172a"
          offset={[0, -240]}
          progress={clamp01((p8 - 0.08) * 5)}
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
        camera={{ fov: 44, near: 0.15, far: 400, position: [0.25, 1.30, 3.25] }}
      >
        <SceneDokterBakteri3D f={f} />
      </ThreeCanvas>
      <HudDokterBakteri f={f} />
    </AbsoluteFill>
  );
};
