import "@fontsource/anton/400.css";
import "@fontsource/inter";
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig, type Cam } from "../camera";
import { RetroCard, act, idleAlive, type RetroParams } from "../characters";
import {
  AnimatedGlb,
  CinePost,
  ComicVfx,
  DebrisBurst,
  DustBurst,
  ImpactBurst,
  InstancedKit,
  KitAsset,
  KitProvider,
  ScreenCallout,
  WordSubtitle,
  WorldCallout3D,
  type CineLook,
  type KitInstance,
  type Vec3,
  type WordSpan,
} from "../engine";
import { pbrMat, usePbrTextures } from "../style";

export const KIT_CATALOG_FRAMES = 7;

/* ================================================================== */
/* Cast lokal untuk QA skala & ekspresi (bebas silang folder video)    */
/* ================================================================== */
const QA_HERO: RetroParams = {
  build: "sedang",
  hair: "cap",
  hairColor: "#3a281c",
  hat: "police",
  hatColor: "#2e5da8",
  shirt: "#64a6de",
  lapel: "#2c4c7e",
  pants: "#23395d",
  pantsFrac: 0.34,
  collar: true,
  tie: "#f0b840",
  belt: "#241912",
  buttons: true,
  glasses: "none",
  expr: "senang",
  light: 1,
};

const QA_RIVAL: RetroParams = {
  build: "kekar",
  hair: "flat",
  hairColor: "#141418",
  hat: "police",
  hatColor: "#1a1c24",
  shirt: "#c22b32",
  lapel: "#7d191e",
  pants: "#1d1f28",
  pantsFrac: 0.28,
  collar: true,
  tie: "#f4c44e",
  badge: "#ffd15c",
  belt: "#171412",
  mustache: true,
  glasses: "none",
  expr: "kaget",
  light: 1,
};

const QA_CHEF: RetroParams = {
  build: "kurus",
  hair: "cap",
  hairColor: "#422e20",
  shirt: "#12a89d",
  pants: "#2b4257",
  pantsFrac: 0.26,
  apron: "#f7f4ec",
  collar: true,
  glasses: "none",
  expr: "nyengir",
  light: 1,
};

/* ================================================================== */
/* Konfigurasi 7 Slide QA Katalog (1920x1080 @ 60 fps)                */
/* ================================================================== */
type SceneMeta = {
  title: string;
  word: string;
  highlights: string[];
  cam: Cam;
  look: CineLook;
  callout?: {
    worldPos: Vec3;
    label: string;
    sublabel?: string;
    offset?: [number, number];
    color?: string;
  };
};

const SCENES: SceneMeta[] = [
  {
    title: "01 · CITY & ROAD PROPS (HDRI: SIANG)",
    word: "KOTA CC0 1.7M",
    highlights: ["KOTA", "CC0"],
    cam: { pos: [0.4, 2.25, 9.2], look: [0.3, 1.35, -0.5], fov: 40, roll: 0 },
    look: { exposure: 1.0, env: 1.15, hdri: "siang", hdriBackground: true, hdriBlur: 0.04, ao: 0.65, aoRadius: 0.45 },
    callout: { worldPos: [-2.3, 1.7, 1.2], label: "HUMAN 1.70m", sublabel: "RetroCard height=1.85", offset: [115, -145], color: "#38bdf8" },
  },
  {
    title: "02 · INTERIOR & FURNITURE 0.55x (HDRI: INTERIOR)",
    word: "INTERIOR 0.55X",
    highlights: ["INTERIOR"],
    cam: { pos: [0.2, 1.9, 8.3], look: [0.2, 1.05, 0], fov: 38, roll: 0 },
    look: { exposure: 1.05, env: 1.25, hdri: "interior", hdriBackground: true, hdriBlur: 0.35, ao: 0.7, aoRadius: 0.42 },
    callout: { worldPos: [-0.8, 1.82, -1.4], label: "FRIDGE 1.82m", sublabel: "Normalized 0.55x + Grounded", offset: [150, -70], color: "#fbbf24" },
  },
  {
    title: "03 · VEHICLES CARS & TRAINS (HDRI: SENJA)",
    word: "KENDARAAN 1:1",
    highlights: ["KENDARAAN"],
    cam: { pos: [0.5, 2.55, 12.2], look: [0.4, 1.25, -0.6], fov: 40, roll: 0 },
    look: { exposure: 1.05, env: 1.25, hdri: "senja", hdriBackground: true, hdriBlur: 0.06, ao: 0.6, aoRadius: 0.45 },
    callout: { worldPos: [0.5, 1.35, 2.0], label: "COP CAR 1.24m", sublabel: "1:1 Scale vs Human", offset: [90, -130], color: "#f97316" },
  },
  {
    title: "04 · FOOD & KITCHEN 0.14x (HDRI: STUDIO)",
    word: "MAKANAN 0.14X",
    highlights: ["MAKANAN"],
    cam: { pos: [0, 1.52, 3.25], look: [0, 1.02, 0.0], fov: 36, roll: 0 },
    look: { exposure: 1.0, env: 1.35, hdri: "studio", hdriBackground: false, ao: 0.55, aoRadius: 0.28 },
    callout: { worldPos: [0.05, 1.02, 0.22], label: "BURGER 15cm", sublabel: "Normalized 0.14x Tabletop", offset: [175, -135], color: "#facc15" },
  },
  {
    title: "05 · ANIMALS & FISH 60 FPS (HDRI: MENDUNG)",
    word: "60FPS ANIMATED",
    highlights: ["ANIMATED"],
    cam: { pos: [0.2, 1.55, 7.2], look: [0.2, 0.8, 0], fov: 38, roll: 0 },
    look: { exposure: 1.0, env: 1.2, hdri: "mendung", hdriBackground: true, hdriBlur: 0.08, ao: 0.6, aoRadius: 0.35 },
    callout: { worldPos: [-1.15, 0.85, 0.4], label: "HORSE + COW", sublabel: "Deterministic 60 fps Mixer", offset: [-10, -145], color: "#4ade80" },
  },
  {
    title: "06 · NATURE & INSTANCED CROPS (HDRI: SIANG)",
    word: "INSTANCED WHEAT",
    highlights: ["INSTANCED"],
    cam: { pos: [0.3, 2.75, 12.2], look: [0.2, 1.85, -1.0], fov: 42, roll: 0 },
    look: { exposure: 1.0, env: 1.1, hdri: "siang", hdriBackground: true, hdriBlur: 0.05, ao: 0.65, aoRadius: 0.48 },
    callout: { worldPos: [2.2, 1.0, 1.8], label: "INSTANCED x24", sublabel: "InstancedKit + Wind Sway", offset: [110, -110], color: "#a3e635" },
  },
  {
    title: "07 · PBR MAPS, VFX & NIGHT MOOD (HDRI: MALAM)",
    word: "100% READY!",
    highlights: ["READY!"],
    cam: { pos: [0, 2.0, 8.2], look: [0, 1.15, 0], fov: 38, roll: 0 },
    look: { exposure: 1.05, env: 1.1, hdri: "malam", hdriBackground: true, hdriBlur: 0.55, hdriRotation: 4.2, ao: 0.65, aoRadius: 0.4, bloom: 0.18 },
    callout: { worldPos: [0, 1.05, 0.6], label: "IMPACT + DEBRIS", sublabel: "6 PBR Spheres + ComicVfx", offset: [220, -130], color: "#fde047" },
  },
];

/* ================================================================== */
/* Pembantu Visual 3D: Meter Ruler & Podium PBR                       */
/* ================================================================== */
const _rulerBadgeCache = new Map<string, THREE.CanvasTexture>();
function getRulerBadgeTex(text: string): THREE.CanvasTexture {
  const hit = _rulerBadgeCache.get(text);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 128;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 512, 128);
  c.fillStyle = "#18181f";
  c.strokeStyle = "#38bdf8";
  c.lineWidth = 8;
  c.beginPath();
  c.roundRect(10, 12, 492, 104, 24);
  c.fill();
  c.stroke();
  c.fillStyle = "#f8fafc";
  c.font = "900 40px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 256, 65, 456);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _rulerBadgeCache.set(text, tex);
  return tex;
}

const ScaleRuler3D: React.FC<{ position: Vec3; maxM?: number; stepM?: number; label?: string }> = ({
  position,
  maxM = 2.0,
  stepM = 0.25,
  label = "0..2.0m | 1.7m HUMAN",
}) => {
  const segs = Math.round(maxM / stepM);
  const badgeTex = useMemo(() => getRulerBadgeTex(label), [label]);
  const barW = maxM <= 0.6 ? 0.032 : 0.085;
  return (
    <group position={position}>
      {Array.from({ length: segs }, (_, i) => (
        <mesh key={i} position={[0, i * stepM + stepM * 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[barW, stepM, barW]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#18181f" : "#facc15"} roughness={0.55} />
        </mesh>
      ))}
      {/* Penanda khusus 1.70m tinggi manusia dewasa */}
      {maxM >= 1.7 && (
        <mesh position={[0.26, 1.7, 0]}>
          <boxGeometry args={[0.52, 0.028, 0.03]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
      )}
      {maxM >= 1.0 && (
        <mesh position={[0.14, 1.0, 0]}>
          <boxGeometry args={[0.26, 0.022, 0.03]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      )}
      <mesh position={[0.16, maxM, 0]}>
        <boxGeometry args={[0.3, 0.025, 0.03]} />
        <meshBasicMaterial color="#facc15" toneMapped={false} />
      </mesh>
      <sprite position={[0, maxM + (maxM <= 0.6 ? 0.14 : 0.28), 0]} scale={maxM <= 0.6 ? [0.65, 0.16, 1] : [1.45, 0.36, 1]}>
        <spriteMaterial map={badgeTex} transparent depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

const PbrFloor: React.FC<{
  setPath: string;
  repeat?: number | [number, number];
  hasAo?: boolean;
  color?: string;
  rough?: number;
  metal?: number;
}> = ({ setPath, repeat = 6, hasAo = true, color = "#ffffff", rough = 1.0, metal = 0.06 }) => {
  const tex = usePbrTextures(setPath, { repeat, hasAo });
  const mat = useMemo(
    () =>
      pbrMat({
        color,
        map: tex.map,
        normalMap: tex.normalMap,
        roughnessMap: tex.roughnessMap,
        aoMap: tex.aoMap,
        aoChannel: 0,
        rough,
        metal,
        envIntensity: 1.0,
      }),
    [color, tex.map, tex.normalMap, tex.roughnessMap, tex.aoMap, rough, metal],
  );
  return (
    <mesh position={[0, -0.05, 0]} receiveShadow material={mat}>
      <boxGeometry args={[36, 0.1, 28]} />
    </mesh>
  );
};

const PbrSphereSample: React.FC<{
  position: Vec3;
  setPath: string;
  hasAo?: boolean;
  metal?: number;
  rough?: number;
  label: string;
}> = ({ position, setPath, hasAo = true, metal = 0.1, rough = 1.0, label }) => {
  const tex = usePbrTextures(setPath, { repeat: 2, hasAo });
  const mat = useMemo(
    () =>
      pbrMat({
        map: tex.map,
        normalMap: tex.normalMap,
        roughnessMap: tex.roughnessMap,
        aoMap: tex.aoMap,
        aoChannel: 0,
        metal,
        rough,
        envIntensity: 1.4,
      }),
    [tex.map, tex.normalMap, tex.roughnessMap, tex.aoMap, metal, rough],
  );
  const badgeTex = useMemo(() => getRulerBadgeTex(label), [label]);
  return (
    <group position={position}>
      <mesh castShadow receiveShadow material={mat}>
        <sphereGeometry args={[0.42, 36, 28]} />
      </mesh>
      <sprite position={[0, -0.58, 0]} scale={[1.05, 0.26, 1]}>
        <spriteMaterial map={badgeTex} transparent depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

/* ================================================================== */
/* 7 Sub-komponen Scene per Kategori + Upgrade Engine                 */
/* ================================================================== */
const CARD_LOOK = {
  tint: "#fffdf8",
  shade: "#b8b4cc",
  rim: "#ffe4a8",
  lightSide: 1,
  realShadow: true,
  faceCam: true,
  contactShadow: true,
  contactShadowOpacity: 0.45,
};

const CITY_ASSETS: Record<string, string> = {
  Building_Small_1: "models/kit/city/Building_Small_1.glb",
  Sidewalk_Straight_3m: "models/kit/city/Sidewalk_Straight_3m.glb",
  street_lamp_01: "models/kit/city/street_lamp_01.glb",
  fire_hydrant: "models/kit/city/fire_hydrant.glb",
  painted_wooden_bench: "models/kit/city/painted_wooden_bench.glb",
  metal_trash_can: "models/kit/city/metal_trash_can.glb",
  concrete_road_barrier: "models/kit/city/concrete_road_barrier.glb",
};

const CityScene: React.FC = () => (
  <KitProvider assets={CITY_ASSETS}>
    <PbrFloor setPath="textures/pbr/asphalt" repeat={[10, 8]} />
    <ScaleRuler3D position={[-3.25, 0, 1.2]} />
    <RetroCard p={act(QA_HERO, "wave", 14, 0)} position={[-2.3, 0, 1.2]} height={1.85} card={CARD_LOOK} />
    <KitAsset name="Building_Small_1" position={[-4.5, 0, -10.5]} />
    <KitAsset name="Sidewalk_Straight_3m" position={[0.8, 0, -4.2]} />
    <KitAsset name="Sidewalk_Straight_3m" position={[3.8, 0, -4.2]} />
    <KitAsset name="fire_hydrant" position={[-1.05, 0, 1.3]} />
    <KitAsset name="painted_wooden_bench" position={[0.45, 0, 0.8]} />
    <KitAsset name="metal_trash_can" position={[2.25, 0, 1.1]} />
    <KitAsset name="concrete_road_barrier" position={[3.85, 0, 1.1]} />
    <KitAsset name="street_lamp_01" position={[4.75, 0, -0.5]} />
    <WorldCallout3D anchor={[-1.05, 0.82, 1.3]} offset={[0, 0.85, 0]} label="Poly Haven Urban" color="#fbbf24" scale={0.95} />
  </KitProvider>
);

const INTERIOR_ASSETS: Record<string, string> = {
  Bookshelf: "models/kit/interior/Bookshelf.glb",
  Kitchen_Fridge: "models/kit/interior/Kitchen_Fridge.glb",
  Couch_Large1: "models/kit/interior/Couch_Large1.glb",
  Table_RoundLarge: "models/kit/interior/Table_RoundLarge.glb",
  Chair_1: "models/kit/interior/Chair_1.glb",
  Desk: "models/kit/interior/Desk.glb",
  OfficeChair: "models/kit/interior/OfficeChair.glb",
  Houseplant_4: "models/kit/interior/Houseplant_4.glb",
};

const InteriorScene: React.FC = () => {
  const wallTex = usePbrTextures("textures/pbr/fabric", { repeat: [6, 3], hasAo: false });
  const wallMat = useMemo(
    () => pbrMat({ color: "#f2eadc", map: wallTex.map, normalMap: wallTex.normalMap, roughnessMap: wallTex.roughnessMap, rough: 0.9, metal: 0 }),
    [wallTex.map, wallTex.normalMap, wallTex.roughnessMap],
  );
  return (
    <KitProvider assets={INTERIOR_ASSETS}>
      <PbrFloor setPath="textures/pbr/wood_planks" repeat={[7, 5]} />
      <mesh position={[0, 2.0, -2.2]} receiveShadow material={wallMat}>
        <boxGeometry args={[14, 4.0, 0.15]} />
      </mesh>
      <ScaleRuler3D position={[-3.6, 0, 0.8]} />
      <RetroCard p={act(QA_HERO, "point", 8, 0)} position={[-2.75, 0, 0.8]} height={1.85} card={CARD_LOOK} />
      <KitAsset name="Bookshelf" position={[-2.05, 0, -1.55]} />
      <KitAsset name="Kitchen_Fridge" position={[-0.8, 0, -1.4]} />
      <KitAsset name="Couch_Large1" position={[1.45, 0, -1.25]} />
      <KitAsset name="Houseplant_4" position={[-0.05, 0, 0.9]} />
      <KitAsset name="Table_RoundLarge" position={[1.35, 0, 0.9]} />
      <KitAsset name="Chair_1" position={[2.65, 0, 0.9]} rotation={[0, -0.7, 0]} />
      <KitAsset name="Desk" position={[3.85, 0, -0.4]} />
      <KitAsset name="OfficeChair" position={[3.85, 0, 0.45]} rotation={[0, Math.PI, 0]} />
      <ComicVfx kind="sparkle" position={[-0.8, 2.08, -1.35]} progress={0.45} size={0.7} />
    </KitProvider>
  );
};

const VEHICLES_ASSETS: Record<string, string> = {
  NormalCar1: "models/kit/vehicles/NormalCar1.glb",
  Cop: "models/kit/vehicles/Cop.glb",
  Taxi: "models/kit/vehicles/Taxi.glb",
  SUV: "models/kit/vehicles/SUV.glb",
  Locomotive_Front: "models/kit/vehicles/Locomotive_Front.glb",
  RailwayTrack_Straight: "models/kit/vehicles/RailwayTrack_Straight.glb",
};

const VehiclesScene: React.FC = () => (
  <KitProvider assets={VEHICLES_ASSETS}>
    <PbrFloor setPath="textures/pbr/asphalt" repeat={[12, 8]} />
    <ScaleRuler3D position={[-4.85, 0, 2.2]} />
    <RetroCard p={idleAlive(QA_RIVAL, 18, 1, 60)} position={[-3.95, 0, 2.2]} height={1.85} card={CARD_LOOK} />
    <KitAsset name="NormalCar1" position={[-2.15, 0, 2.1]} rotation={[0, 0.35, 0]} />
    <KitAsset name="Cop" position={[0.45, 0, 2.0]} rotation={[0, 0.35, 0]} />
    <KitAsset name="Taxi" position={[2.95, 0, 2.0]} rotation={[0, 0.35, 0]} />
    <KitAsset name="SUV" position={[5.35, 0, 2.0]} rotation={[0, 0.35, 0]} />
    <KitAsset name="RailwayTrack_Straight" position={[0, 0, -2.5]} />
    <KitAsset name="Locomotive_Front" position={[-0.6, 0.14, -2.5]} />
    <DustBurst origin={[-3.35, 0.14, 2.65]} progress={0.45} count={14} radius={1.1} size={0.62} />
    <WorldCallout3D anchor={[-0.6, 3.65, -2.5]} offset={[0, 0.9, 0]} label="Locomotive 3.58m" color="#f59e0b" scale={1.15} />
  </KitProvider>
);

const FOOD_ASSETS: Record<string, string> = {
  CookingPot_Soup: "models/kit/food/CookingPot_Soup.glb",
  FryingPan: "models/kit/food/FryingPan.glb",
  Pizza: "models/kit/food/Pizza.glb",
  Bread: "models/kit/food/Bread.glb",
  KetchupBottle: "models/kit/food/KetchupBottle.glb",
  Burger: "models/kit/food/Burger.glb",
  Cheeseburger: "models/kit/food/Cheeseburger.glb",
  Croissant: "models/kit/food/Croissant.glb",
  Cupcake: "models/kit/food/Cupcake.glb",
  Donut1: "models/kit/food/Donut1.glb",
  Apple: "models/kit/food/Apple.glb",
  Soda: "models/kit/food/Soda.glb",
  Sushi_Nigiri1: "models/kit/food/Sushi_Nigiri1.glb",
};

const FoodScene: React.FC = () => {
  const woodTex = usePbrTextures("textures/pbr/wood_planks", { repeat: [2, 1] });
  const trimTex = usePbrTextures("textures/pbr/metal_brushed", { repeat: [3, 1], hasAo: false });
  const topMat = useMemo(
    () =>
      pbrMat({
        map: woodTex.map,
        normalMap: woodTex.normalMap,
        roughnessMap: woodTex.roughnessMap,
        aoMap: woodTex.aoMap,
        aoChannel: 0,
        rough: 0.75,
        metal: 0.05,
      }),
    [woodTex.map, woodTex.normalMap, woodTex.roughnessMap, woodTex.aoMap],
  );
  const apronMat = useMemo(
    () => pbrMat({ map: trimTex.map, normalMap: trimTex.normalMap, roughnessMap: trimTex.roughnessMap, rough: 0.35, metal: 0.8 }),
    [trimTex.map, trimTex.normalMap, trimTex.roughnessMap],
  );
  return (
    <KitProvider assets={FOOD_ASSETS}>
      <color attach="background" args={["#dce6f2"]} />
      <PbrFloor setPath="textures/pbr/tiles_kitchen" repeat={[10, 8]} hasAo={false} />
      {/* Meja counter studio setinggi 0.85m */}
      <mesh position={[0, 0.82, 0]} castShadow receiveShadow material={topMat}>
        <boxGeometry args={[2.7, 0.06, 0.96]} />
      </mesh>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow material={apronMat}>
        <boxGeometry args={[2.56, 0.78, 0.86]} />
      </mesh>
      <ScaleRuler3D position={[1.18, 0.85, 0.22]} maxM={0.5} stepM={0.1} label="0..50cm SCALE" />
      <RetroCard p={act(QA_CHEF, "startle", 12, 0)} position={[-0.95, 0, -0.62]} height={1.85} card={CARD_LOOK} />
      {/* Baris belakang di meja (y=0.85) */}
      <KitAsset name="CookingPot_Soup" position={[-0.9, 0.85, -0.18]} />
      <KitAsset name="FryingPan" position={[-0.45, 0.85, -0.16]} rotation={[0, 0.4, 0]} />
      <KitAsset name="Pizza" position={[0.08, 0.85, -0.18]} />
      <KitAsset name="Bread" position={[0.56, 0.85, -0.18]} />
      <KitAsset name="KetchupBottle" position={[0.88, 0.85, -0.18]} />
      {/* Baris depan di meja */}
      <KitAsset name="Burger" position={[-0.92, 0.85, 0.22]} />
      <KitAsset name="Cheeseburger" position={[-0.58, 0.85, 0.22]} />
      <KitAsset name="Croissant" position={[-0.26, 0.85, 0.22]} />
      <KitAsset name="Cupcake" position={[0.04, 0.85, 0.22]} />
      <KitAsset name="Donut1" position={[0.3, 0.85, 0.22]} />
      <KitAsset name="Apple" position={[0.54, 0.85, 0.22]} />
      <KitAsset name="Soda" position={[0.74, 0.85, 0.22]} />
      <KitAsset name="Sushi_Nigiri1" position={[0.96, 0.85, 0.22]} />
      <ComicVfx kind="bam" label="0.14x" position={[-0.25, 1.32, 0.15]} progress={0.45} size={0.48} />
    </KitProvider>
  );
};

const ANIMALS_ASSETS: Record<string, string> = {
  Horse: "models/kit/animals/Horse.glb",
  Cow: "models/kit/animals/Cow.glb",
  ShibaInu: "models/kit/animals/ShibaInu.glb",
  Fox: "models/kit/animals/Fox.glb",
  Goldfish: "models/kit/animals/Goldfish.glb",
  Koi: "models/kit/animals/Koi.glb",
  Boat: "models/kit/animals/Boat.glb",
};

const AnimalsScene: React.FC = () => (
  <KitProvider assets={ANIMALS_ASSETS}>
    <PbrFloor setPath="textures/pbr/grass_ground" repeat={[8, 6]} />
    <ScaleRuler3D position={[-3.05, 0, 0.5]} />
    <RetroCard p={idleAlive(QA_HERO, 20, 2, 60)} position={[-2.25, 0, 0.5]} height={1.85} card={CARD_LOOK} />
    <AnimatedGlb kitName="Horse" clip="Gallop" frame={24} fps={60} scale={0.35} position={[-1.25, 0, 0.45]} rotation={[0, 0.55, 0]} />
    <AnimatedGlb kitName="Cow" clip="Walk" frame={18} fps={60} scale={0.28} position={[0.05, 0, 0.45]} rotation={[0, 0.45, 0]} />
    <AnimatedGlb kitName="ShibaInu" clip="Walk" frame={20} fps={60} scale={0.18} position={[1.15, 0, 0.65]} rotation={[0, 0.45, 0]} />
    <AnimatedGlb kitName="Fox" clip="Gallop" frame={16} fps={60} scale={0.2} position={[2.0, 0, 0.7]} rotation={[0, -0.35, 0]} />
    {/* Akuarium kaca sederhana untuk ikan animasi */}
    <mesh position={[3.05, 0.45, 0.5]} receiveShadow>
      <boxGeometry args={[1.1, 0.9, 0.7]} />
      <meshPhysicalMaterial color="#67e8f9" roughness={0.1} metalness={0.0} transparent opacity={0.32} />
    </mesh>
    <AnimatedGlb kitName="Goldfish" clip="Swimming_Normal" frame={26} fps={60} scale={0.048} position={[2.8, 0.52, 0.5]} rotation={[0, 0.4, 0]} />
    <AnimatedGlb kitName="Koi" clip="Swimming_Fast" frame={30} fps={60} scale={0.06} position={[3.28, 0.4, 0.5]} rotation={[0, -0.3, 0]} />
    <KitAsset name="Boat" position={[2.2, 0, -3.4]} scale={0.5} rotation={[0, 0.25, 0]} />
  </KitProvider>
);

const NATURE_ASSETS: Record<string, string> = {
  PineTree_1: "models/kit/nature/PineTree_1.glb",
  BirchTree_1: "models/kit/nature/BirchTree_1.glb",
  PalmTree_1: "models/kit/nature/PalmTree_1.glb",
  MapleTree_1: "models/kit/nature/MapleTree_1.glb",
  TreeStump: "models/kit/nature/TreeStump.glb",
  Rock_1: "models/kit/nature/Rock_1.glb",
  Bush_Large: "models/kit/nature/Bush_Large.glb",
  Pumpkin_Crop: "models/kit/nature/Pumpkin_Crop.glb",
  Bamboo_Crop: "models/kit/nature/Bamboo_Crop.glb",
  Wheat: "models/kit/nature/Wheat.glb",
};

const NatureScene: React.FC = () => {
  const wheatInstances = useMemo<KitInstance[]>(() => {
    const list: KitInstance[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        list.push({
          position: [0.65 + c * 0.55 + (r % 2) * 0.2, 0, 0.7 + r * 0.55],
          rotation: [0, ((r * 6 + c) * 0.83) % (Math.PI * 2), 0],
          scale: 0.9 + ((r + c) % 3) * 0.14,
          seed: r * 7 + c * 13,
        });
      }
    }
    return list;
  }, []);

  return (
    <KitProvider assets={NATURE_ASSETS}>
      <PbrFloor setPath="textures/pbr/gravel_soil" repeat={[10, 8]} />
      <ScaleRuler3D position={[-4.35, 0, 2.0]} />
      <RetroCard p={act(QA_HERO, "walk", 20, 0)} position={[-3.5, 0, 2.0]} height={1.85} card={CARD_LOOK} />
      <KitAsset name="PineTree_1" position={[-4.6, 0, -4.2]} />
      <KitAsset name="BirchTree_1" position={[-1.0, 0, -4.4]} />
      <KitAsset name="PalmTree_1" position={[2.6, 0, -4.0]} />
      <KitAsset name="MapleTree_1" position={[6.0, 0, -5.2]} scale={0.78} />
      <KitAsset name="TreeStump" position={[-2.1, 0, 1.4]} />
      <KitAsset name="Rock_1" position={[-0.9, 0, 1.3]} />
      <KitAsset name="Bush_Large" position={[-0.1, 0, 0.2]} />
      <KitAsset name="Pumpkin_Crop" position={[-0.15, 0, 2.0]} />
      <KitAsset name="Bamboo_Crop" position={[4.4, 0, 1.2]} scale={1.8} />
      <InstancedKit name="Wheat" instances={wheatInstances} frame={34} fps={60} sway={0.14} />
    </KitProvider>
  );
};

const VfxPbrScene: React.FC = () => (
  <>
    <PbrFloor setPath="textures/pbr/asphalt" repeat={[8, 6]} />
    <ScaleRuler3D position={[-3.3, 0, 0.8]} />
    {/* 6 sampel bola PBR dengan normal/roughness/AO map + UV repeat */}
    <PbrSphereSample position={[-2.75, 2.2, -1.1]} setPath="textures/pbr/asphalt" label="asphalt" />
    <PbrSphereSample position={[-1.65, 2.2, -1.1]} setPath="textures/pbr/concrete" label="concrete" />
    <PbrSphereSample position={[-0.55, 2.2, -1.1]} setPath="textures/pbr/brick" label="brick" />
    <PbrSphereSample position={[0.55, 2.2, -1.1]} setPath="textures/pbr/wood_planks" label="wood" />
    <PbrSphereSample position={[1.65, 2.2, -1.1]} setPath="textures/pbr/metal_rust" label="rust" metal={0.85} rough={0.65} />
    <PbrSphereSample position={[2.75, 2.2, -1.1]} setPath="textures/pbr/metal_brushed" label="brushed" hasAo={false} metal={0.95} rough={0.28} />

    {/* Karakter 2D Retro dengan contact shadow lembut & aksi 60 fps */}
    <RetroCard p={act(QA_HERO, "cheer", 18, 0)} position={[-2.25, 0, 0.8]} height={1.85} card={CARD_LOOK} />
    <RetroCard p={act(QA_RIVAL, "startle", 14, 0)} position={[2.25, 0, 0.8]} height={1.85} card={{ ...CARD_LOOK, flip: true }} />

    {/* Suite efek visual & callout */}
    <ImpactBurst origin={[0, 1.05, 0.6]} progress={0.38} scale={1.15} color="#fde047" ringColor="#ffffff" />
    <DustBurst origin={[0, 0.12, 0.6]} progress={0.42} radius={1.3} size={0.75} />
    <DebrisBurst origin={[0, 0.38, 0.6]} progress={0.35} count={20} color="#e2a856" />
    <ComicVfx kind="shock" position={[2.25, 2.08, 0.8]} progress={0.45} size={0.72} />
    <ComicVfx kind="anger" position={[2.75, 1.65, 0.9]} progress={0.45} size={0.58} />
    <ComicVfx kind="sweat" position={[-1.7, 1.78, 0.9]} progress={0.45} size={0.6} />
    <ComicVfx kind="bam" label="60FPS" position={[-0.95, 1.58, 0.9]} progress={0.45} size={0.85} />
    <WorldCallout3D anchor={[2.75, 2.2, -1.1]} offset={[0, 0.72, 0]} label="metal_brushed" color="#38bdf8" scale={0.9} />
  </>
);

/* ================================================================== */
/* Komposisi Utama KitCatalog                                         */
/* ================================================================== */
export const KitCatalog: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const idx = Math.max(0, Math.min(SCENES.length - 1, f));
  const meta = SCENES[idx];

  const wordTrack = useMemo<WordSpan[]>(
    () => [{ w: meta.word, a: idx - 6, b: idx + 1 }],
    [meta.word, idx],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#0c0e14" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: meta.cam.fov, near: 0.1, far: 140 }} dpr={1}>
        <ambientLight intensity={idx === 6 ? 0.42 : 0.55} />
        <directionalLight
          position={[6, 11, 8]}
          intensity={idx === 6 ? 1.85 : 2.35}
          color={idx === 2 ? "#ffd5a8" : idx === 6 ? "#d8e6ff" : "#fffbf0"}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-camera-near={0.5}
          shadow-camera-far={40}
        />
        {idx === 6 && <pointLight position={[0, 2.2, 2.0]} intensity={10} distance={10} color="#ffcf70" />}
        <Rig cam={meta.cam} />
        {idx === 0 && <CityScene />}
        {idx === 1 && <InteriorScene />}
        {idx === 2 && <VehiclesScene />}
        {idx === 3 && <FoodScene />}
        {idx === 4 && <AnimalsScene />}
        {idx === 5 && <NatureScene />}
        {idx === 6 && <VfxPbrScene />}
        <CinePost look={meta.look} />
      </ThreeCanvas>

      {meta.callout && (
        <ScreenCallout
          worldPos={meta.callout.worldPos}
          cam={meta.cam}
          label={meta.callout.label}
          sublabel={meta.callout.sublabel}
          color={meta.callout.color}
          offset={meta.callout.offset}
          width={width}
          height={height}
          progress={1}
        />
      )}

      <WordSubtitle
        words={wordTrack}
        title={meta.title}
        titleFrames={[-2, -1, 100, 101]}
        titleSlideFrames={1}
        titleSlideY={0}
        titleTop={34}
        titleSize={54}
        wordTop={905}
        wordSize={66}
        highlights={meta.highlights}
        highlightNumbers
        useSpringPop
        popTilt
        fps={fps}
      />
    </AbsoluteFill>
  );
};
