/* Pratinjau 9 panel dunia 3D arsitektur Blender (public/models/lubang_nasi_world.glb)
 * digabung dengan tokoh Retro 2D (RetroCard) — membuktikan:
 * 1) Sel 04 Daegu -> Lorong (APAR + papan pengumuman) -> Pos Jaga = SATU bangunan nyata menerus!
 * 2) Properti & pencahayaan jauh lebih detail (bevel, jendela Boolean, CRT CCTV, onggi, AC atap, dll). */
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ToonRes } from "./three/toon";
import { Rig, Cam } from "./cinemaKit";
import { CinePost } from "./cinePost";
import { RetroSky } from "./three/RetroSky";
import { retroMat } from "./three/retroMat";
import { RetroParams } from "./three/drawRetro";
import { Box, Tex, RetroCard, RetroInHand } from "./UjiGayaRetro";
import { CardboardBox } from "./three/retroProps";
import { BASE_FRONT, BASE_SIDE, life } from "./three/retroMotion";
import { CARD } from "./PratinjauKotak";
import { Watermark } from "./Watermark";
import { CHOI, CHOI_SAMAR, POL1, POL2, POL3, PAK_LEE } from "./CastLubangNasi";
import {
  drawCalendar2012,
  OintmentTube,
  CellCot,
  ShortsProp,
  PoliceHelicopter,
  RamenPotStove,
  ZzzOverlay,
  StopwatchHud,
} from "./LubangNasiProps";

export const PRATINJAU_BLENDER_FRAMES = 9;

let glbPromise: Promise<THREE.Group> | null = null;
function loadWorldGlb(): Promise<THREE.Group> {
  if (!glbPromise) {
    const loader = new GLTFLoader();
    glbPromise = new Promise((resolve, reject) => {
      loader.load(
        staticFile("models/lubang_nasi_world.glb"),
        (gltf) => {
          gltf.scene.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh) return;
            const noCast = m.name.includes("Floor") || m.name.includes("Ceiling") || m.name.includes("Deck") || m.name.includes("Hill");
            m.castShadow = !noCast;
            m.receiveShadow = true;
          });
          resolve(gltf.scene);
        },
        undefined,
        reject
      );
    });
  }
  return glbPromise;
}

const BlenderWorldMesh: React.FC<{ hideFrontDoor?: boolean; hideMiryangHills?: boolean }> = ({
  hideFrontDoor = false,
  hideMiryangHills = false,
}) => {
  const { invalidate, advance } = useThree();
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [h] = useState(() => delayRender("load lubang_nasi_world.glb"));

  useEffect(() => {
    loadWorldGlb()
      .then((g) => setScene(g))
      .catch((e) => {
        console.error(e);
        continueRender(h);
      });
  }, [h]);

  useEffect(() => {
    if (!scene) return;
    invalidate();
    let dead = false;
    const id = requestAnimationFrame(() => {
      if (dead) return;
      invalidate();
      advance(performance.now() / 1000, true);
      requestAnimationFrame(() => {
        if (dead) return;
        invalidate();
        advance(performance.now() / 1000, true);
        continueRender(h);
      });
    });
    return () => {
      dead = true;
      cancelAnimationFrame(id);
    };
  }, [scene, h, invalidate, advance]);

  const inst = useMemo(() => {
    if (!scene) return null;
    const c = scene.clone(true);
    c.traverse((o) => {
      const n = o.name;
      if (n.startsWith("FrontCell_") || n.startsWith("FrontDoor_") || n.startsWith("FrontSlot_") || n.startsWith("FrontBar_")) {
        o.visible = !hideFrontDoor;
      }
      if (n.startsWith("Hill_") || n.startsWith("Pine_")) {
        o.visible = !hideMiryangHills;
      }
    });
    return c;
  }, [scene, hideFrontDoor, hideMiryangHills]);

  return inst ? <primitive object={inst} /> : null;
};

type Panel = {
  badge: string;
  sub: string;
  cam: Cam;
  hideFrontDoor?: boolean;
  day?: boolean;
  morning?: boolean;
  bright?: boolean;
  zzz?: boolean;
  stopSec?: number;
  actors: () => React.ReactNode;
};

const cNight = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0" };

const PANELS: Panel[] = [
  {
    badge: "01 · SEL 04 (DEKAT)",
    sub: "Pintu besi bevel + lubang 15 CM nyata",
    cam: { pos: [-1.0, 0.90, 1.18], look: [-1.0, 0.80, -5], fov: 56, roll: 0 },
    actors: () => {
      const choi: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(10, 1), light: -1, expr: "licik", armR: [128, 46], armL: [-128, -46] };
      return (
        <>
          <group position={[-1.0, -0.44, -1.98]} rotation={[-0.45, 0, 0]}>
            <RetroCard p={choi} position={[0, 0, 0]} height={1.08} card={cNight} />
          </group>
          <OintmentTube p={[-1.62, 0.02, -1.72]} r={[Math.PI / 2, 0.3, 0.8]} s={1.35} />
        </>
      );
    },
  },
  {
    badge: "02 · TRANSISI LORONG NYATA!",
    sub: "Sel 04 (kiri) -> APAR & papan -> Pos Jaga (kanan)",
    cam: { pos: [2.2, 1.48, 2.35], look: [2.2, 1.38, -5], fov: 62, roll: 0 },
    actors: () => {
      const choiCrawl: RetroParams = { ...CHOI, ...BASE_SIDE, ...life(20, 2), light: -1, expr: "licik", armR: [152, 12], armL: [138, 18], legR: [-10, 18], legL: [-24, 26] };
      const p1: RetroParams = { ...POL1, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 20, armR: [42, 86], armL: [-42, -86], light: -1 };
      return (
        <>
          <group position={[0.92, 0.28, -3.05]} rotation={[0, 0, -Math.PI / 2]}>
            <RetroCard p={choiCrawl} position={[0, 0, 0]} height={1.48} card={cNight} />
          </group>
          <RetroCard p={p1} position={[4.92, 0.04, -4.15]} height={1.74} card={cNight} />
        </>
      );
    },
  },
  {
    badge: "03 · POS JAGA (SATU GEDUNG)",
    sub: "Lantai menerus, 2 CRT CCTV, jam 05:00, arsip",
    cam: { pos: [6.0, 1.48, 1.50], look: [6.0, 1.38, -5], fov: 58, roll: 0 },
    zzz: true,
    actors: () => {
      const p1: RetroParams = { ...POL1, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 20, armR: [42, 86], armL: [-42, -86], light: -1 };
      const p2: RetroParams = { ...POL2, ...BASE_FRONT, expr: "datar", blink: true, headTilt: -18, armR: [38, 82], armL: [-38, -82], light: -1 };
      const p3: RetroParams = { ...POL3, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 16, armR: [36, 78], armL: [-36, -78], light: -1 };
      return (
        <>
          <RetroCard p={p1} position={[4.92, 0.04, -4.15]} height={1.74} card={cNight} />
          <RetroCard p={p2} position={[6.0, 0.04, -4.15]} height={1.72} card={cNight} />
          <RetroCard p={p3} position={[7.08, 0.04, -4.15]} height={1.68} card={cNight} />
        </>
      );
    },
  },
  {
    badge: "04 · DALAM SEL (JENDELA BOOLEAN)",
    sub: "Kloset keramik, ranjang bevel, oles salep",
    cam: { pos: [-0.95, 1.34, 0.38], look: [-0.95, 1.24, -5], fov: 58, roll: 0 },
    hideFrontDoor: true,
    actors: () => {
      const choi: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(40, 3), light: -1, expr: "licik", armR: [122, 88], armL: [-74, -52] };
      return (
        <>
          <CellCot p={[-2.15, 0, -4.45]} pil1={1} pil2={1} blanketCover={1} />
          <RetroCard p={choi} position={[-0.35, 0, -3.55]} height={1.76} card={cNight} />
          <RetroInHand p={choi} position={[-0.35, 0, -3.55]} height={1.76} cam={[-0.95, 1.34, 0.38]} hand="R" off={[0, 0.02, 0.06]} rot={[0, 0, 2.3]}>
            <OintmentTube s={1.45} />
          </RetroInHand>
        </>
      );
    },
  },
  {
    badge: "05 · CUTAWAY 15 CM NYATA!",
    sub: "Merayap keluar sel langsung ke lorong Pos Jaga",
    cam: { pos: [1.55, 1.02, 1.45], look: [1.55, 0.94, -5], fov: 58, roll: 0 },
    hideFrontDoor: true,
    stopSec: 28,
    actors: () => {
      const choiPop: RetroParams = { ...CHOI, ...BASE_SIDE, ...life(50, 4), light: -1, expr: "senang", armR: [148, 18], armL: [130, 22], legR: [-12, 18], legL: [-28, 30] };
      return (
        <>
          <CellCot p={[-2.15, 0, -4.45]} pil1={1} pil2={1} blanketCover={1} />
          <group position={[1.65, 0.28, -3.05]} rotation={[0, 0, -Math.PI / 2 + 0.14]}>
            <RetroCard p={choiPop} position={[0, 0, 0]} height={1.48} card={cNight} />
          </group>
          <ShortsProp p={[0.85, 0.34, -2.98]} />
        </>
      );
    },
  },
  {
    badge: "06 · PAGI SIRINE (SEL SAMA!)",
    sub: "Sel 04 berubah cahaya pagi + sirine merah!",
    cam: { pos: [-0.95, 1.34, 0.65], look: [-0.95, 1.24, -5], fov: 58, roll: 0 },
    hideFrontDoor: true,
    morning: true,
    actors: () => {
      const pol1: RetroParams = { ...POL1, ...BASE_FRONT, ...life(60, 5), light: -1, expr: "kaget", sweat: true, mouthOpen: 0.85, armR: [122, 34], armL: [-110, -24] };
      const pol3: RetroParams = { ...POL3, ...BASE_FRONT, ...life(60, 6), light: -1, expr: "kaget", sweat: true, mouthOpen: 0.75, armR: [92, 24], armL: [-86, -22] };
      return (
        <>
          <CellCot p={[-2.15, 0, -4.45]} pil1={1} pil2={1} blanketCover={1} blanketPulled={1} />
          <Box s={[0.26, 0.26, 0.26]} m={retroMat({ color: "#ff3020", emissive: "#ff2a1a", ei: 2.2 })} p={[-0.95, 3.05, -5.25]} o={1} cast={false} />
          <pointLight position={[-0.95, 2.8, -4.4]} intensity={5.2} distance={9} decay={1.4} color="#ff3a2a" />
          <RetroCard p={pol1} position={[-1.35, 0, -3.55]} height={1.82} card={CARD} />
          <RetroCard p={pol3} position={[-0.12, 0, -3.35]} height={1.72} card={CARD} />
        </>
      );
    },
  },
  {
    badge: "07 · GUBUK PAK LEE (BLENDER)",
    sub: "Balok kayu, rak guci onggi, kompor 2 tungku",
    cam: { pos: [36.05, 1.35, 0.96], look: [36.05, 1.25, -5], fov: 58, roll: 0 },
    bright: true,
    actors: () => {
      const choi: RetroParams = { ...CHOI_SAMAR, ...BASE_FRONT, ...life(70, 7), light: -1, expr: "senang", mouthOpen: 0.75, armR: [96, 68], armL: [-54, -22] };
      const lee: RetroParams = { ...PAK_LEE, ...BASE_FRONT, ...life(70, 8), light: -1, expr: "kaget", sweat: true, mouthOpen: 0.75, armR: [86, 24], armL: [-72, -20] };
      return (
        <group position={[36.0, 0, 0]}>
          <Tex w={0.62} h={0.82} px={256} k="bl-kal" draw={drawCalendar2012(true)} p={[-1.22, 2.02, -4.90]} o={1.4} />
          <RamenPotStove p={[-0.85, 0.88, -3.15]} f={20} />
          <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[-0.18, 0.89, -2.95]} r={[0, 0.25, 0]} o={1} />
          <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[0.14, 0.89, -3.02]} r={[0, -0.18, 0]} o={1} />
          <Box s={[0.34, 0.02, 0.42]} c="#faf2dc" p={[0.42, 0.88, -2.95]} r={[0, -0.12, 0]} o={0.9} />
          <RetroCard p={choi} position={[-0.45, 0, -3.85]} height={1.78} card={CARD} />
          <RetroCard p={lee} position={[0.98, 0, -3.45]} height={1.78} card={CARD} />
        </group>
      );
    },
  },
  {
    badge: "08 · ATAP MIRYANG (BLENDER)",
    sub: "Railing parapet, AC outdoor, 5 apartemen Korea",
    cam: { pos: [49.0, 1.42, 1.72], look: [49.0, 1.32, -6], fov: 58, roll: 0 },
    day: true,
    actors: () => {
      const choi: RetroParams = { ...CHOI_SAMAR, ...BASE_FRONT, ...life(80, 9), light: -1, expr: "meringis", sweat: true, mouthOpen: 0.65, armR: [150, 12], armL: [-150, -12] };
      const pol1: RetroParams = { ...POL1, ...BASE_FRONT, ...life(80, 10), light: -1, expr: "marah", armR: [92, 16], armL: [-28, -12], turn: 0.3 };
      const pol2: RetroParams = { ...POL2, ...BASE_FRONT, ...life(80, 11), light: -1, expr: "marah", armL: [-94, -16], armR: [24, 14], turn: -0.3 };
      return (
        <group position={[49.0, 0, 0]}>
          <PoliceHelicopter p={[1.6, 5.4, -15]} rotY={-0.35} s={0.78} f={12} />
          <CardboardBox p={[-0.05, 1.62, -4.2]} s={[1.05, 0.85, 0.95]} r={0.22} />
          <RetroCard p={choi} position={[-0.05, 0, -4.2]} height={1.72} card={CARD} />
          <RetroCard p={pol1} position={[-1.08, 0, -3.55]} height={1.82} card={CARD} />
          <RetroCard p={pol2} position={[1.08, 0, -3.55]} height={1.80} card={CARD} />
        </group>
      );
    },
  },
  {
    badge: "09 · SEL 11 CM (BLENDER)",
    sub: "Pintu baja Boolean + neon terang + 6 kopi bevel",
    cam: { pos: [62.0, 1.36, 2.34], look: [62.0, 1.26, -6], fov: 56, roll: 0 },
    bright: true,
    actors: () => {
      const choi: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(90, 12), light: -1, expr: "sedih", headTilt: -6, armR: [12, 8], armL: [-12, -8] };
      const p1: RetroParams = { ...POL1, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [92, 62], armL: [-42, -24], light: -1 };
      const p2: RetroParams = { ...POL2, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [88, 58], armL: [-40, -22], light: -1 };
      const p3: RetroParams = { ...POL3, ...BASE_FRONT, expr: "marah", sweat: true, armR: [86, 56], armL: [-40, -22], light: -1 };
      return (
        <group position={[62.0, 0, 0]}>
          <RetroCard p={choi} position={[0, 0.72, -4.96]} height={1.66} card={CARD} />
          <RetroCard p={p1} position={[-1.08, -0.02, -2.65]} height={1.68} card={CARD} />
          <RetroCard p={p2} position={[0.0, -0.02, -2.65]} height={1.66} card={CARD} />
          <RetroCard p={p3} position={[1.08, -0.02, -2.65]} height={1.64} card={CARD} />
        </group>
      );
    },
  },
];

export const PratinjauBlenderLubangNasi: React.FC = () => {
  const i = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = PANELS[Math.min(i, PANELS.length - 1)];
  const cx = p.cam.pos[0];

  return (
    <AbsoluteFill style={{ background: p.day ? "#9ed0f6" : "#181d28" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: p.cam.fov, near: 0.05, far: 1400, position: p.cam.pos }}>
        <ToonRes />
        <Rig cam={p.cam} />
        {p.day && <RetroSky at={p.cam.pos} pal="siang" sunU={0.32} />}
        <hemisphereLight
          args={
            p.day
              ? ["#d8ecff", "#7a9072", 1.15]
              : p.morning
                ? ["#e8f2ff", "#8a7a6a", 1.15]
                : p.bright
                  ? ["#f2f7ff", "#8c7a64", 1.15]
                  : ["#80a4e0", "#3a4058", 0.82]
          }
        />
        {p.day && <directionalLight position={[cx - 14, 22, 12]} intensity={3.4} color="#fff2d6" castShadow />}
        {/* Pencahayaan ruang sesuai zona aktif */}
        {cx < 12 && !p.morning && (
          <>
            <pointLight position={[-1.0, 2.95, -3.2]} intensity={3.2} distance={10} decay={1.3} color="#ffc272" />
            <pointLight position={[-1.7, 2.45, -4.5]} intensity={2.4} distance={8} decay={1.4} color="#6aa0ff" />
            <pointLight position={[2.3, 2.95, -3.1]} intensity={2.8} distance={9} decay={1.3} color="#ffd088" />
            <pointLight position={[4.5, 1.9, -2.8]} intensity={3.2} distance={9} decay={1.3} color="#ffbf68" />
            <pointLight position={[6.0, 2.2, -4.3]} intensity={2.0} distance={7} decay={1.4} color="#58ff8a" />
            <pointLight position={[7.8, 2.2, -4.0]} intensity={2.2} distance={8} decay={1.4} color="#78a6ff" />
          </>
        )}
        {p.morning && <pointLight position={[-1.0, 2.95, -2.4]} intensity={3.6} distance={11} decay={1.3} color="#fff4dc" />}
        {cx > 30 && cx < 42 && (
          <>
            <pointLight position={[35.8, 2.8, -2.6]} intensity={3.8} distance={11} decay={1.3} color="#ffc878" />
            <pointLight position={[35.15, 1.2, -2.9]} intensity={1.8} distance={5} decay={1.5} color="#58c8ff" />
          </>
        )}
        {cx > 56 && <pointLight position={[62.0, 3.3, -2.5]} intensity={3.8} distance={12} decay={1.2} color="#f4faff" />}

        <BlenderWorldMesh hideFrontDoor={p.hideFrontDoor} hideMiryangHills={cx > 30} />
        {p.actors()}
        <CinePost look={{ exposure: 1.05, env: 0.22, ao: 1.15, aoRadius: 0.85, bloom: 0.42 }} />
      </ThreeCanvas>

      {p.zzz && <ZzzOverlay phase={10} />}
      {p.stopSec !== undefined && <StopwatchHud sec={p.stopSec} />}
      <Watermark />

      <div style={{ position: "absolute", top: 24, left: 24, background: "rgba(20,16,14,0.86)", border: "3px solid #f4c430", borderRadius: 12, padding: "8px 18px", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 28, color: "#ffd850" }}>
        {p.badge}
      </div>
      <div style={{ position: "absolute", bottom: 280, left: 32, right: 32, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 38, color: "#fff", WebkitTextStroke: "6px #22160f", paintOrder: "stroke" }}>
        {p.sub}
      </div>
    </AbsoluteFill>
  );
};
