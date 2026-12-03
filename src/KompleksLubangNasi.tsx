/* ================================================================== */
/* KOMPLEKS SATU-SHOT v2 (BLENDER 4.0.2 GLB + TOKOH RETRO 2D):        */
/* "KABUR LEWAT LUBANG 15 CM" (Choi Gap-bok, Korea Selatan 2012)      */
/*                                                                    */
/* Menggunakan dunia arsitektur terhubung penuh lubang_nasi_world.glb:*/
/* - SATU Gedung Polisi Daegu (Sel 04 X=-1 -> Partisi 15cm X=1.45 ->  */
/*   Lorong APAR & Papan Pengumuman X=2.3 -> Pos Jaga X=6.0) tanpa    */
/*   celah kosong! Kamera meluncur mulus menyusuri lorong nyata!      */
/* - Bukit Miryang & Pohon Pinus (X=22, Y=11.4)                       */
/* - Gubuk Pak Lee Blender: balok, rak onggi, kompor 2 tungku (X=36)  */
/* - Atap Apartemen Miryang: parapet railing, AC outdoor, 5 menara    */
/*   (X=49) -> Sel Khusus Anti-Gurita 11 CM berjendela Boolean (X=62) */
/* ================================================================== */
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { G, ToonRes } from "./three/toon";
import { Rig, Cam } from "./cinemaKit";
import { CinePost } from "./cinePost";
import { RetroSky } from "./three/RetroSky";
import { retroMat } from "./three/retroMat";
import { RetroParams } from "./three/drawRetro";
import { P, Box, Tex, RetroCard, RetroInHand } from "./UjiGayaRetro";
import { CardboardBox, Pillow } from "./three/retroProps";
import { BASE_FRONT, BASE_SIDE, life, walkSide, phaseOf } from "./three/retroMotion";
import { CARD } from "./PratinjauKotak";
import { CHOI, CHOI_SAMAR, POL1, POL2, POL3, PAK_LEE } from "./CastLubangNasi";
import {
  Vec3,
  drawCalendar2012,
  OintmentTube,
  ShortsProp,
  PoliceHelicopter,
  RamenPotStove,
  StopwatchHud,
  ChaseHud,
  ApologyNoteHud,
  ZzzOverlay,
} from "./LubangNasiProps";
import timing from "./lubang_nasi_timing.json";

type SceneSpan = { from: number; to: number; t0: number; t1: number };
type TLine = { scene: string; idx: number; voice: string; text: string; from: number; to: number; words: { w: string; from: number; to: number }[] };

const SCENES = timing.scenes as Record<string, SceneSpan>;
const TLINES = timing.lines as TLine[];
export const LUBANG_NASI_FRAMES: number = timing.total;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const e01 = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const prog = (f: number, name: string) => {
  const s = SCENES[name];
  if (!s) return 0;
  return clamp01((f - s.from) / Math.max(1, s.to - s.from));
};
const inScene = (f: number, name: string, padA = 0, padB = 0) => {
  const s = SCENES[name];
  if (!s) return false;
  return f >= s.from - padA && f <= s.to + padB;
};

/** mulut bicara sinkron kata (0..1) */
const talkAt = (scene: string, idx: number, f: number): number => {
  for (const ln of TLINES) {
    if (ln.scene === scene && ln.idx === idx) {
      if (f < ln.from - 1 || f > ln.to + 1) return 0;
      const on = ln.words.some((w) => f >= w.from - 1 && f <= w.to + 1);
      return on ? 0.35 + 0.62 * Math.abs(Math.sin(f * 0.92)) : 0.12;
    }
  }
  return 0;
};

/* Koordinat arsitektur persis mengikuti public/models/lubang_nasi_world.glb */
const X_SEL = -1.0;     // Pintu depan & dalam Sel 04 Daegu
const X_CUT = 1.52;     // Partisi 15 CM nyata antara Sel 04 (kiri) & Lorong Pos Jaga (kanan)
const X_JAGA = 6.0;     // Meja Pos Jaga Daegu (di gedung yang SAMA!)
const X_SKY = 22.0;     // Bukit & pohon pinus Miryang
const X_GUBUK = 36.0;   // Gubuk Petani Pak Lee
const X_ATAP = 49.0;    // Atap Apartemen Miryang
const X_SEL11 = 62.0;   // Sel Khusus Anti-Gurita 11 CM

/* ---------------------------------------------------------------- loader GLB ter-cache */
let cachedGlbPromise: Promise<THREE.Group> | null = null;
function loadWorldGlb(): Promise<THREE.Group> {
  if (!cachedGlbPromise) {
    const loader = new GLTFLoader();
    cachedGlbPromise = new Promise((resolve, reject) => {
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
  return cachedGlbPromise;
}

const BlenderWorldMesh: React.FC<{ hideFrontDoor: boolean; hideMiryangHills: boolean }> = ({ hideFrontDoor, hideMiryangHills }) => {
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

  // Clone sekali saja agar render T4 GPU tetap super cepat, lalu toggle visibility sinkron!
  const inst = useMemo(() => {
    if (!scene) return null;
    return scene.clone(true);
  }, [scene]);

  if (inst) {
    inst.traverse((o) => {
      const n = o.name;
      if (n.startsWith("FrontCell_") || n.startsWith("FrontDoor_") || n.startsWith("FrontSlot_") || n.startsWith("FrontBar_")) {
        o.visible = !hideFrontDoor;
      } else if (n.startsWith("Hill_") || n.startsWith("Pine_")) {
        o.visible = !hideMiryangHills;
      }
    });
  }

  return inst ? <primitive object={inst} /> : null;
};

/* ---------------------------------------------------------------- bantal & selimut animasi di atas kasur Blender */
const CellBedding: React.FC<{ pil1: number; pil2: number; blanketCover: number; blanketPulled: number }> = ({
  pil1,
  pil2,
  blanketCover,
  blanketPulled,
}) => (
  <group position={[-2.15, 0, -4.45]}>
    {pil1 > 0.01 && <Pillow p={[-0.45, 0.49 + (1 - pil1) * 0.55, 0]} r={[0, 0.1, (1 - pil1) * 0.5]} />}
    {pil2 > 0.01 && <Pillow p={[0.12, 0.49 + (1 - pil2) * 0.65, 0.04]} r={[0, -0.15, -(1 - pil2) * 0.5]} />}
    {blanketPulled < 0.05 ? (
      <group position={[0.05 + (1 - blanketCover) * 0.42, 0.52, 0]} scale={[0.35 + 0.65 * blanketCover, 1, 1]}>
        <Box s={[1.15, 0.22, 0.72]} c="#3f628a" p={[0, 0, 0]} o={1.6} />
        <Box s={[1.16, 0.04, 0.74]} c="#d8e4f0" p={[0, 0.10, 0]} o={0.6} cast={false} />
      </group>
    ) : (
      <Box
        s={[0.58, 0.30, 0.72]}
        c="#3f628a"
        p={[0.15 + 0.55 * blanketPulled, 0.54 + 0.25 * Math.sin(Math.PI * blanketPulled), 0.15 * blanketPulled]}
        r={[0.35 * blanketPulled, 0.2 * blanketPulled, -0.5 * blanketPulled]}
        o={1.6}
      />
    )}
  </group>
);

/* ================================================================== */
/* AKTOR GEDUNG POLISI DAEGU TERHUBUNG (Sel 04 + Lorong + Pos Jaga)   */
/* ================================================================== */
const ActorsDaegu: React.FC<{ f: number; cam: Cam; act: boolean }> = ({ f, cam, act }) => {
  if (!act) return null;
  const cNight = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0" };

  const sHook = f < SCENES.s02_profil.from;
  const sProf = f >= SCENES.s02_profil.from && f < SCENES.s03_salep.from;
  const sSalep = f >= SCENES.s03_salep.from && f < SCENES.s04_tidur.from;
  const sTidur = f >= SCENES.s04_tidur.from && f < SCENES.s05_umpan.from;
  const sUmpan = f >= SCENES.s05_umpan.from && f < SCENES.s06_merayap.from;
  const sCrawl = f >= SCENES.s06_merayap.from && f < SCENES.s08_jinjit.from;
  const sJinjit = f >= SCENES.s08_jinjit.from && f < SCENES.s09_geger.from;
  const sGeger = f >= SCENES.s09_geger.from;

  const pHook = prog(f, "s01_hook");
  const pProf = prog(f, "s02_profil");
  const pSalep = prog(f, "s03_salep");
  const pUmpan = prog(f, "s05_umpan");
  const pMer = prog(f, "s06_merayap");
  const pLol = prog(f, "s07_lolos");
  const pJin = prog(f, "s08_jinjit");
  const pGeg = prog(f, "s09_geger");

  // Status bantal & selimut di ranjang Sel 04 (terus persisten di gedung yang SAMA!)
  const pil1 = sUmpan ? e01((pUmpan - 0.05) / 0.18) : f >= SCENES.s05_umpan.to ? 1 : 0;
  const pil2 = sUmpan ? e01((pUmpan - 0.22) / 0.18) : f >= SCENES.s05_umpan.to ? 1 : 0;
  const blanketCover = sUmpan ? e01((pUmpan - 0.40) / 0.18) : f >= SCENES.s05_umpan.to ? 1 : 0;
  const blanketPulled = sGeger ? e01((pGeg - 0.14) / 0.22) : 0;

  // --- 3 Polisi Tidur di Pos Jaga (aktif sepanjang malam s04..s08 — terlihat juga saat transisi lorong!)
  const showSleepingGuards = !sGeger && f >= SCENES.s03_salep.to - 12;
  const nod = (seed: number) => Math.sin(f * 0.11 + seed) * 6;
  const p1Sleep: RetroParams = { ...POL1, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 20 + nod(0), armR: [42, 86], armL: [-42, -86], light: -1 };
  const p2Sleep: RetroParams = { ...POL2, ...BASE_FRONT, expr: "datar", blink: true, headTilt: -18 + nod(2), armR: [38, 82], armL: [-38, -82], light: -1 };
  const p3Sleep: RetroParams = { ...POL3, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 16 + nod(4), armR: [36, 78], armL: [-36, -78], light: -1 };

  // --- 1. Hook (Choi menyembul tengkurap dari lubang 15 CM depan di X=-1.0, Z=-1.98)
  const wiggle = Math.sin(f * 0.25);
  const choiHook: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 1), light: -1,
    expr: "licik", headTilt: wiggle * 8,
    armR: [128 + wiggle * 16, 46], armL: [-128 + wiggle * 16, -46],
    squash: 0,
  };

  // --- 2. Yoga (di dalam Sel 04)
  const yogaPhase = pProf * 3;
  let choiYoga: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(f, 2), light: -1, expr: "senang" };
  if (yogaPhase < 1) {
    const k = Math.sin(yogaPhase * Math.PI);
    choiYoga = { ...choiYoga, armR: [152 * k + 18, 22], armL: [-152 * k - 18, -22], squash: -0.06 * k, headTilt: -6 * k };
  } else if (yogaPhase < 2) {
    const k = Math.sin((yogaPhase - 1) * Math.PI * 2);
    choiYoga = { ...choiYoga, expr: "licik", headTilt: 18 * k, armR: [95 + 45 * k, 40], armL: [-95 + 45 * k, -40], turn: 0.25 * k };
  } else {
    const k = Math.sin((yogaPhase - 2) * Math.PI);
    choiYoga = { ...choiYoga, expr: "licik", armR: [110, 85 * k], armL: [-110, -85 * k], squash: 0.06 * k, headTilt: 10 * k };
  }

  // --- 3. Minta Salep (Polisi 1 berjalan dari arah Pos Jaga di kanan menuju pintu depan Sel 04!)
  const polWalkIn = e01((pSalep - 0.14) / 0.28);
  const polWalkOut = e01((pSalep - 0.78) / 0.20);
  const polX = lerp(2.25, -0.02, polWalkIn) + lerp(0, 2.35, polWalkOut);
  const polMoving = (pSalep > 0.14 && pSalep < 0.42) || pSalep > 0.78;
  const polTalk = talkAt("s03_salep", 2, f);
  const choiTalk = talkAt("s03_salep", 1, f);
  const handoff = e01((pSalep - 0.48) / 0.22);
  const scratch = Math.sin(f * 0.65);

  const choiSalep: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 3), light: -1,
    expr: handoff > 0.8 ? "licik" : "meringis",
    mouthOpen: choiTalk,
    headTilt: handoff > 0.8 ? 8 : -8 + scratch * 5,
    armR: handoff > 0.35 ? [92, 42] : [64 + scratch * 18, 92 + scratch * 14],
    armL: [-34, -18], turn: 0.22,
  };
  const polSalep: RetroParams = {
    ...POL1,
    ...(polMoving ? walkSide(phaseOf(Math.abs(polX - 2.25), 1.82)) : BASE_SIDE),
    ...life(f, 4), light: -1,
    expr: "datar", mouthOpen: polTalk,
    pitch: !polMoving && handoff < 0.85 ? 18 : 6,
    armR: !polMoving && handoff < 0.85 ? [116, 26] : [38, 22],
  };
  const tubePosX = lerp(-0.46, -1.04, handoff);
  const tubePosY = 0.26 + Math.sin(Math.PI * handoff) * 0.05;
  const tubePosZ = lerp(-1.62, -2.35, handoff);

  // --- 4. Umpan Bantal & Oles Salep (di dalam Sel 04)
  const smearing = pUmpan >= 0.54;
  const smearCycle = Math.sin(f * 0.55);
  const choiUmpanX = lerp(-1.05, -0.35, e01((pUmpan - 0.44) / 0.16));
  const choiUmpan: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 5), light: -1,
    expr: smearing ? "licik" : "senang",
    headTilt: smearing ? 10 * smearCycle : -8,
    armR: smearing ? [118 + 20 * smearCycle, 88 - 18 * smearCycle] : [88, 36 + 24 * Math.sin(f * 0.35)],
    armL: smearing ? [-72 - 16 * smearCycle, -52] : [-58, -28],
    turn: smearing ? -0.1 : -0.32,
  };

  // --- 5. Merayap & Lolos 00:34 menembus partisi baja NYATA di X = 1.45, Z = -3.05!
  const inLol = f >= SCENES.s07_lolos.from;
  let crawlX = lerp(0.38, 0.92, e01(pMer));
  let crawlY = 0.28;
  let crawlRotZ = -Math.PI / 2;
  let stuck = false;
  let popped = false;
  let shortsDropped = false;

  if (inLol) {
    if (pLol < 0.42) {
      stuck = true;
      crawlX = 0.94 + Math.sin(f * 1.15) * 0.05;
      crawlY = 0.28 + Math.abs(Math.sin(f * 0.9)) * 0.03;
    } else if (pLol < 0.68) {
      const k = e01((pLol - 0.42) / 0.26);
      shortsDropped = true;
      crawlX = lerp(0.94, 1.65, k);
      crawlY = 0.28 + Math.sin(Math.PI * k) * 0.08;
      crawlRotZ = -Math.PI / 2 + 0.14 * k;
    } else {
      const k = e01((pLol - 0.68) / 0.32);
      shortsDropped = true;
      popped = true;
      crawlX = lerp(1.65, 2.75, k);
      crawlY = lerp(0.30, 0.0, e01((k - 0.15) / 0.45));
      crawlRotZ = lerp(-Math.PI / 2 + 0.14, 0, e01((k - 0.15) / 0.45));
    }
  }
  const kick = Math.sin(f * (stuck ? 0.95 : 0.45));
  const choiCrawl: RetroParams = popped
    ? { ...CHOI, ...walkSide(phaseOf(Math.max(0, crawlX - 1.65), 1.5)), ...life(f, 7), light: -1, expr: "senang", pitch: 18 }
    : {
        ...CHOI, ...BASE_SIDE, ...life(f, 6), light: -1,
        expr: stuck ? "meringis" : inLol && pLol >= 0.42 ? "senang" : "licik",
        sweat: stuck, pitch: 10,
        armR: [152 + kick * 10, 12], armL: [138 - kick * 10, 18],
        legR: [-10 + kick * 16, 18], legL: [-24 - kick * 16, 26],
        squash: stuck ? 0.06 : 0,
      };
  const shK = inLol ? e01((pLol - 0.40) / 0.22) : 0;
  const shPos: Vec3 = [lerp(1.18, 0.78, shK), 0.24 + Math.sin(Math.PI * shK) * 0.34, -2.98];

  // --- 6. Jinjit menerus dari lorong (X=2.6) melintas depan 3 polisi tidur (X=6.0) menuju jendela kanan (X=8.6)!
  const choiTipX = lerp(2.75, 8.65, e01(pJin));
  const leap = pJin > 0.84 ? Math.sin(((pJin - 0.84) / 0.16) * Math.PI) * 0.75 : 0;
  const tipStep = Math.sin(f * 0.34);
  const choiTip: RetroParams = {
    ...CHOI, ...BASE_SIDE, ...life(f, 8), light: -1,
    expr: "licik", pitch: 20,
    armR: [76 + tipStep * 10, 48], armL: [-28 - tipStep * 10, 36],
    legR: [28 * tipStep, -22], legL: [-24 * tipStep, 18],
    bob: 18 + Math.abs(tipStep) * 14,
  };

  // --- 7. Pagi Geger di Sel 04 yang SAMA! Polisi 1 & 3 berlari masuk dari lorong kanan!
  const p1In = e01(pGeg / 0.16);
  const p3In = e01((pGeg - 0.30) / 0.24);
  const t1 = talkAt("s09_geger", 0, f);
  const t3 = talkAt("s09_geger", 1, f);
  const flash = 0.5 + 0.5 * Math.sin(f * 0.65);

  const gPol1X = lerp(0.95, -1.35, p1In);
  const gPol1: RetroParams = {
    ...POL1, ...(p1In < 0.96 ? walkSide(phaseOf(0.95 - gPol1X, 1.82)) : BASE_FRONT),
    ...life(f, 10), light: -1,
    expr: blanketPulled > 0.45 ? "kaget" : "datar", sweat: blanketPulled > 0.45, mouthOpen: t1,
    armR: blanketPulled > 0.45 ? [124, 34] : [64, 48], armL: blanketPulled > 0.45 ? [-114, -24] : [-30, -18],
    headTilt: blanketPulled > 0.45 ? -8 : 4,
    bob: blanketPulled > 0.45 && blanketPulled < 0.85 ? Math.sin((blanketPulled - 0.45) * 8) * 16 : 0,
  };
  const gPol3X = lerp(1.35, -0.12, p3In);
  const gPol3: RetroParams = {
    ...POL3, ...(p3In > 0.02 && p3In < 0.96 ? walkSide(phaseOf(1.35 - gPol3X, 1.72)) : BASE_FRONT),
    ...life(f, 11), light: -1,
    expr: "kaget", sweat: true, mouthOpen: t3,
    armR: [92, 24], armL: [-88, -22], turn: -0.25,
  };

  return (
    <group>
      {/* Bantal & selimut di atas kasur Blender (-2.15, 0, -4.45) */}
      <CellBedding pil1={pil1} pil2={pil2} blanketCover={blanketCover} blanketPulled={blanketPulled} />

      {/* 3 Polisi tertidur di Pos Jaga (terlihat menerus saat kamera lewat lorong!) */}
      {showSleepingGuards && (
        <>
          <RetroCard p={p1Sleep} position={[4.92, 0.04, -4.15]} height={1.74} card={cNight} />
          <RetroCard p={p2Sleep} position={[6.0, 0.04, -4.15]} height={1.72} card={cNight} />
          <RetroCard p={p3Sleep} position={[7.08, 0.04, -4.15]} height={1.68} card={cNight} />
        </>
      )}

      {sHook && (
        <>
          <group position={[-1.0, -0.44 + Math.sin(pHook * Math.PI) * 0.03, -1.98]} rotation={[-0.45, 0, 0]}>
            <RetroCard p={choiHook} position={[0, 0, 0]} height={1.08} card={cNight} />
          </group>
          <OintmentTube p={[-1.62, 0.02, -1.72]} r={[Math.PI / 2, 0.3, 0.8]} s={1.35} />
          {[[-1.24, 0.32, -1.72], [-0.76, 0.30, -1.72], [-0.98, 0.40, -1.72]].map((q, i) => (
            <P key={i} g={G.sph(0.032 + 0.008 * Math.sin(f * 0.35 + i), 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#a8f8ff", ei: 0.95 })} position={q as Vec3} o={false} cast={false} />
          ))}
        </>
      )}

      {sProf && <RetroCard p={choiYoga} position={[-0.75, 0, -3.55]} height={1.78} card={cNight} />}

      {sSalep && (
        <>
          <RetroCard p={choiSalep} position={[-1.25, 0, -2.95]} height={1.72} card={cNight} />
          <RetroCard p={polSalep} position={[polX, 0, -1.55]} height={1.82} card={{ ...cNight, flip: polWalkOut < 0.05 }} />
          {handoff < 0.15 ? (
            <RetroInHand p={polSalep} position={[polX, 0, -1.55]} height={1.82} cam={cam.pos} hand="R" flip off={[-0.06, -0.02, 0.06]} rot={[0, 0, 1.05]}>
              <OintmentTube s={1.55} />
            </RetroInHand>
          ) : handoff < 0.88 ? (
            <OintmentTube p={[tubePosX, tubePosY, tubePosZ]} r={[0, 0, 1.2 + handoff * 0.6]} s={1.65} />
          ) : (
            <RetroInHand p={choiSalep} position={[-1.25, 0, -2.95]} height={1.72} cam={cam.pos} hand="R" off={[0.02, 0.02, 0.06]} rot={[0, 0, 0.4]}>
              <OintmentTube s={1.45} />
            </RetroInHand>
          )}
        </>
      )}

      {sTidur && <RetroCard p={choiYoga} position={[-0.75, 0, -3.55]} height={1.78} card={cNight} />}

      {sUmpan && (
        <>
          <RetroCard p={choiUmpan} position={[choiUmpanX, 0, -3.55]} height={1.76} card={cNight} />
          {smearing && (
            <>
              <RetroInHand p={choiUmpan} position={[choiUmpanX, 0, -3.55]} height={1.76} cam={cam.pos} hand="R" off={[0, 0.02, 0.06]} rot={[0, 0, 2.3]}>
                <OintmentTube s={1.45} />
              </RetroInHand>
              {[[choiUmpanX - 0.18, 1.02, -3.40], [choiUmpanX - 0.04, 1.15, -3.40], [choiUmpanX + 0.16, 1.06, -3.40]].map((q, i) => (
                <P key={i} g={G.sph(0.032 + 0.008 * Math.sin(f * 0.45 + i), 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#98f4ff", ei: 1.0 })} position={q as Vec3} o={false} cast={false} />
              ))}
            </>
          )}
        </>
      )}

      {sCrawl && (
        <>
          <OintmentTube p={[0.45, 0.02, -2.75]} r={[Math.PI / 2, 0, 0.7]} s={1.3} />
          <group position={[crawlX, crawlY, -3.05]} rotation={[0, 0, crawlRotZ]}>
            <RetroCard p={choiCrawl} position={[0, 0, 0]} height={1.48} card={cNight} />
          </group>
          {!popped && (
            <>
              {[[1.62, 0.34, -2.92], [1.82, 0.28, -2.92]].map((q, i) => (
                <P key={i} g={G.sph(0.032, 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#98f4ff", ei: 1.0 })} position={q as Vec3} o={false} cast={false} />
              ))}
            </>
          )}
          {shortsDropped && <ShortsProp p={shPos} r={[0.2, 0.3 + shK * 1.4, 0.65 + shK * 0.8]} />}
        </>
      )}

      {sJinjit && <RetroCard p={choiTip} position={[choiTipX, leap, -2.15]} height={1.68} card={cNight} />}

      {sGeger && (
        <>
          <Box s={[0.26, 0.26, 0.26]} m={retroMat({ color: "#ff3020", emissive: "#ff2a1a", ei: 1.0 + 1.8 * flash })} p={[-0.95, 3.05, -5.25]} o={1} cast={false} />
          <pointLight position={[-0.95, 2.8, -4.4]} intensity={2.2 + 4.8 * flash} distance={9} decay={1.4} color="#ff3a2a" />
          <RetroCard p={gPol1} position={[gPol1X, 0, -3.55]} height={1.82} card={{ ...CARD, flip: p1In < 0.96 }} />
          <RetroCard p={gPol3} position={[gPol3X, 0, -3.35]} height={1.72} card={{ ...CARD, flip: p3In < 0.96 }} />
        </>
      )}
    </group>
  );
};

/* ================================================================== */
/* AKTOR MIRYANG SKY, GUBUK PAK LEE, ATAP, & SEL 11 CM                */
/* ================================================================== */
const ActorsMiryangSky: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
  if (!act) return null;
  const pBuru = prog(f, "s10_buru");
  const heliX = lerp(-2.2, 0.5, e01(pBuru));
  const heliY = 11.4 + Math.sin(f * 0.14) * 0.45;
  return (
    <group position={[X_SKY, 0, 0]}>
      {[[-5, 16.5, -18, 2.8], [5.5, 15.2, -20, 3.2], [-2, 9.2, -16, 2.2]].map(([x, y, z, s], i) => (
        <group key={i} position={[x - pBuru * 2.5, y, z]} scale={[s, s * 0.55, s * 0.65]}>
          <P g={G.sph(1, 14, 10)} c="#fffaf4" o={1.1} cast={false} />
          <P g={G.sph(0.75, 12, 8)} c="#fffaf4" position={[0.9, -0.1, 0]} o={1.1} cast={false} />
          <P g={G.sph(0.7, 12, 8)} c="#fffaf4" position={[-0.85, -0.1, 0]} o={1.1} cast={false} />
        </group>
      ))}
      <PoliceHelicopter p={[heliX, heliY, -12.5]} rotY={0.18} s={0.76} f={f} />
    </group>
  );
};

const ActorsGubuk: React.FC<{ f: number; cam: Cam; act: boolean }> = ({ f, cam, act }) => {
  if (!act) return null;
  const pRam = prog(f, "s11_ramen");
  const torn = pRam > 0.45;
  const noteOnTable = pRam > 0.52;
  const choiLeave = e01((pRam - 0.78) / 0.18);
  const leeEnter = e01((pRam - 0.52) / 0.22);
  const choiTalk = talkAt("s11_ramen", 1, f);

  const stir = Math.sin(f * 0.42);
  const choiX = lerp(-0.45, -2.55, choiLeave);
  const choiEat: RetroParams = choiLeave > 0.05
    ? { ...CHOI_SAMAR, ...walkSide(phaseOf(Math.abs(choiX + 0.45), 1.78)), ...life(f, 12), light: -1, expr: "licik" }
    : {
        ...CHOI_SAMAR, ...BASE_FRONT, ...life(f, 12), light: -1,
        expr: pRam < 0.45 ? "senang" : "licik",
        mouthOpen: Math.max(choiTalk, pRam < 0.45 ? 0.55 + 0.25 * Math.abs(stir) : 0),
        armR: pRam < 0.45 ? [96 + stir * 14, 68 + stir * 10] : [78 + stir * 10, 44],
        armL: [-54, -22], headTilt: 6 * stir,
      };
  const leeX = lerp(2.25, 0.96, leeEnter);
  const pakLee: RetroParams = {
    ...PAK_LEE, ...(leeEnter > 0.02 && leeEnter < 0.96 ? walkSide(phaseOf(2.25 - leeX, 1.78)) : BASE_FRONT),
    ...life(f, 13), light: -1,
    expr: leeEnter > 0.72 ? "kaget" : "datar", sweat: leeEnter > 0.72,
    mouthOpen: leeEnter > 0.72 ? 0.75 : 0,
    armR: leeEnter > 0.72 ? [86, 24] : [22, 14], armL: leeEnter > 0.72 ? [-72, -20] : [-22, -14],
    turn: -0.25,
  };

  return (
    <group position={[X_GUBUK, 0, 0]}>
      <Tex w={0.62} h={0.82} px={256} k={torn ? "ln2-kal-torn" : "ln2-kal-full"} draw={drawCalendar2012(torn)} p={[-1.22, 2.02, -4.90]} o={1.4} />
      <RamenPotStove p={[-0.85, 0.88, -3.15]} f={f} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[-0.18, 0.89, -2.95]} r={[0, 0.25, 0]} o={1} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[0.14, 0.89, -3.02]} r={[0, -0.18, 0]} o={1} />
      {noteOnTable && <Box s={[0.34, 0.02, 0.42]} c="#faf2dc" p={[0.42, 0.88, -2.95]} r={[0, -0.12, 0]} o={0.9} />}
      <RetroCard p={choiEat} position={[choiX, 0, -3.85]} height={1.78} card={{ ...CARD, flip: choiLeave > 0.05 }} />
      {choiLeave < 0.05 && (
        <RetroInHand p={choiEat} position={[choiX, 0, -3.85]} height={1.78} cam={cam.pos} hand="R" off={[0.02, 0.0, 0.06]} rot={[0, 0, -0.5]}>
          <Box s={[0.025, 0.34, 0.025]} c="#e0b068" p={[0, 0.1, 0]} o={0.8} />
        </RetroInHand>
      )}
      <RetroCard p={pakLee} position={[leeX, 0, -3.45]} height={1.78} card={{ ...CARD, flip: leeEnter < 0.96 }} />
    </group>
  );
};

const ActorsAtap: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
  if (!act) return null;
  const pAtap = prog(f, "s12_atap");
  const polIn = e01((pAtap - 0.04) / 0.26);
  const liftK = e01((pAtap - 0.34) / 0.20);
  const talk1 = talkAt("s12_atap", 1, f);

  const shake = liftK < 0.05 ? Math.sin(f * 1.1) * 0.04 : 0;
  const boxY = lerp(0.0, 1.62, liftK);
  const boxRot = lerp(shake * 2, 0.22, liftK);

  const pAX = lerp(-1.85, -1.06, polIn);
  const pBX = lerp(1.85, 1.06, polIn);
  const polA: RetroParams = {
    ...POL1, ...(polIn < 0.96 ? walkSide(phaseOf(pAX + 1.85, 1.82)) : BASE_FRONT),
    ...life(f, 14), light: -1,
    expr: "marah", mouthOpen: talk1, turn: 0.3,
    armR: liftK > 0.3 ? [94, 16] : [52, 24], armL: [-28, -12],
  };
  const polB: RetroParams = {
    ...POL2, ...(polIn < 0.96 ? walkSide(phaseOf(1.85 - pBX, 1.80)) : BASE_FRONT),
    ...life(f, 15), light: -1,
    expr: "marah", turn: -0.3,
    armL: liftK > 0.3 ? [-96, -16] : [-52, -24], armR: [24, 14],
  };
  const handsUp = e01((pAtap - 0.44) / 0.16);
  const choiCaught: RetroParams = {
    ...CHOI_SAMAR, ...BASE_FRONT, ...life(f, 16), light: -1,
    expr: "meringis", sweat: true, mouthOpen: handsUp > 0.3 ? 0.65 : 0.1,
    armR: [lerp(28, 152, handsUp), 12], armL: [lerp(-28, -152, handsUp), -12],
    squash: lerp(0.14, 0, handsUp),
  };

  return (
    <group position={[X_ATAP, 0, 0]}>
      <PoliceHelicopter p={[1.6, 5.4, -15]} rotY={-0.35} s={0.78} f={f} />
      <CardboardBox p={[-0.05 + shake, boxY, -4.2]} s={[1.05, 0.85, 0.95]} r={boxRot} />
      {liftK > 0.18 && <RetroCard p={choiCaught} position={[-0.05, 0, -4.2]} height={1.72} card={CARD} />}
      <RetroCard p={polA} position={[pAX, 0, -3.55]} height={1.82} card={CARD} />
      <RetroCard p={polB} position={[pBX, 0, -3.55]} height={1.80} card={{ ...CARD, flip: polIn < 0.96 }} />
    </group>
  );
};

const ActorsSel11: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
  if (!act) return null;
  const sip = (seed: number) => Math.max(0, Math.sin(f * 0.16 + seed));
  const choiPasrah: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(f, 17), light: -1, expr: "sedih", headTilt: -6 + Math.sin(f * 0.08) * 4, armR: [12, 8], armL: [-12, -8] };
  const p1Awake: RetroParams = { ...POL1, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [76 + sip(0) * 35, 48 + sip(0) * 30], armL: [-42, -24], light: -1 };
  const p2Awake: RetroParams = { ...POL2, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [74 + sip(2) * 35, 46 + sip(2) * 30], armL: [-40, -22], light: -1 };
  const p3Awake: RetroParams = { ...POL3, ...BASE_FRONT, expr: "marah", sweat: true, armR: [74 + sip(4) * 35, 46 + sip(4) * 30], armL: [-40, -22], light: -1 };
  return (
    <group position={[X_SEL11, 0, 0]}>
      <RetroCard p={choiPasrah} position={[0, 0.72, -4.96]} height={1.66} card={CARD} />
      <RetroCard p={p1Awake} position={[-1.08, -0.02, -2.65]} height={1.68} card={CARD} />
      <RetroCard p={p2Awake} position={[0.0, -0.02, -2.65]} height={1.66} card={CARD} />
      <RetroCard p={p3Awake} position={[1.08, -0.02, -2.65]} height={1.64} card={CARD} />
    </group>
  );
};

/* ================================================================== */
/* JALUR KAMERA LURUS SATU-SHOT MULUS MENYUSURI LORONG NYATA (roll=0) */
/* ================================================================== */
type CamKey = [number, number, number, number, number]; // [frame, x, y, z, fov]
const buildCamKeys = (): CamKey[] => {
  const S = (k: string) => SCENES[k];
  return [
    // s01_hook: close-up lubang 15 CM depan Sel 04
    [0,                         X_SEL,        0.90, 1.18, 56],
    [S("s01_hook").to - 12,     X_SEL,        0.92, 1.04, 56],
    // s02_profil: dolly mulus masuk ke dalam Sel 04 (yoga)
    [S("s02_profil").from + 14, X_SEL + 0.05, 1.34, 0.44, 58],
    [S("s02_profil").to - 12,   X_SEL + 0.05, 1.34, 0.28, 58],
    // s03_salep: mundur mulus ke koridor depan pintu 15 CM
    [S("s03_salep").from + 14,  X_SEL + 0.35, 1.26, 1.92, 58],
    [S("s03_salep").to - 14,    X_SEL + 0.35, 1.26, 1.84, 58],
    // s04_tidur: TRUCK HALUS ~38 frame melewati lorong APAR & papan pengumuman -> Pos Jaga!
    [S("s04_tidur").from + 6,   2.20,         1.44, 2.25, 60],
    [S("s04_tidur").from + 34,  X_JAGA,       1.48, 1.54, 58],
    [S("s04_tidur").to - 14,    X_JAGA,       1.48, 1.38, 58],
    // s05_umpan: TRUCK HALUS balik kiri melewati lorong -> masuk Sel 04 (umpan & oles)
    [S("s05_umpan").from + 4,   2.20,         1.42, 2.10, 60],
    [S("s05_umpan").from + 30,  X_SEL + 0.05, 1.34, 0.44, 58],
    [S("s05_umpan").to - 12,    X_SEL + 0.12, 1.34, 0.34, 58],
    // s06_merayap & s07_lolos: geser 2,5m ke kanan -> partisi 15 CM nyata (Sel kiri | Lorong kanan!)
    [S("s06_merayap").from + 18, X_CUT,       1.02, 1.48, 58],
    [S("s06_merayap").to,        X_CUT,       1.02, 1.40, 58],
    [S("s07_lolos").to - 14,     X_CUT + 0.25, 1.04, 1.48, 58],
    // s08_jinjit: TRACKING SHOT NYATA mengikuti Choi dari lorong APAR sampai depan 3 polisi tidur!
    [S("s08_jinjit").from + 8,   2.55,        1.42, 1.95, 60],
    [S("s08_jinjit").from + 46,  X_JAGA,      1.46, 1.56, 58],
    [S("s08_jinjit").to - 10,    X_JAGA + 0.35, 1.46, 1.46, 58],
    // s09_geger: TRUCK HALUS balik kiri ke Sel 04 yang SAMA saat cahaya pagi & sirine menyala!
    [S("s09_geger").from + 6,    2.20,        1.42, 1.95, 60],
    [S("s09_geger").from + 32,   X_SEL + 0.05, 1.34, 0.68, 58],
    [S("s09_geger").to - 12,     X_SEL + 0.05, 1.34, 0.54, 58],
    // s10_buru: crane naik keluar gedung polisi menuju langit & bukit Miryang
    [S("s10_buru").from + 22,    X_SKY,      11.4,  1.60, 58],
    [S("s10_buru").to - 12,      X_SKY,      11.6,  1.25, 58],
    // s11_ramen: crane turun masuk Gubuk Pak Lee
    [S("s11_ramen").from + 20,   X_GUBUK + 0.08, 1.35, 0.98, 58],
    [S("s11_ramen").to - 12,     X_GUBUK + 0.12, 1.35, 0.88, 58],
    // s12_atap: crane naik kanan ke Atap Apartemen Miryang
    [S("s12_atap").from + 20,    X_ATAP,      1.42, 1.72, 58],
    [S("s12_atap").to - 12,      X_ATAP,      1.42, 1.52, 58],
    // s13_epilog: truck masuk ke Sel Khusus 11 CM terang neon
    [S("s13_epilog").from + 20,  X_SEL11,     1.36, 2.34, 56],
    [LUBANG_NASI_FRAMES,         X_SEL11,     1.36, 2.18, 56],
  ];
};
const CAM_KEYS = buildCamKeys();

const kAt = (f: number): [number, number, number, number] => {
  if (f <= CAM_KEYS[0][0]) return [CAM_KEYS[0][1], CAM_KEYS[0][2], CAM_KEYS[0][3], CAM_KEYS[0][4]];
  for (let i = 0; i < CAM_KEYS.length - 1; i++) {
    const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
    if (f <= b[0]) {
      const k = e01((f - a[0]) / Math.max(1, b[0] - a[0]));
      return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), lerp(a[4], b[4], k)];
    }
  }
  const last = CAM_KEYS[CAM_KEYS.length - 1];
  return [last[1], last[2], last[3], last[4]];
};

export const kamLubangNasi = (f: number): Cam => {
  const rr = 6;
  let sx = 0, sy = 0, sz = 0, sf = 0;
  for (let d = -rr; d <= rr; d++) {
    const [x, y, z, fv] = kAt(Math.max(0, Math.min(LUBANG_NASI_FRAMES - 1, f + d)));
    sx += x; sy += y; sz += z; sf += fv;
  }
  const n = rr * 2 + 1;
  const x = sx / n, y = sy / n, z = sz / n, fov = sf / n;
  return { pos: [x, y, z], look: [x, y - 0.08, z - 10], fov, roll: 0 };
};

/* ================================================================== */
/* KOMPONEN DUNIA UTAMA v2 (BLENDER GLB + RETRO 2D + HUD DINAMIS)     */
/* ================================================================== */
export const KompleksLubangNasi: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cam = kamLubangNasi(f);
  const cx = cam.pos[0];

  const inDaegu = cx < 13.5;
  const isMorningDaegu = inDaegu && f >= SCENES.s09_geger.from - 10;
  const isDayOutdoor = (cx > 14 && cx < 30) || (cx > 42 && cx < 56);
  const isGubuk = cx >= 30 && cx <= 42;
  const isSel11 = cx > 55;

  // Sembunyikan pintu depan Sel 04 saat kamera berada di dalam sel (yoga, umpan, cutaway, geger)
  const hideFrontDoor =
    (f >= SCENES.s02_profil.from + 4 && f < SCENES.s03_salep.from) ||
    (f >= SCENES.s05_umpan.from + 12 && f < SCENES.s08_jinjit.from) ||
    (f >= SCENES.s09_geger.from + 10 && f < SCENES.s10_buru.from);

  // HUD kontekstual sinkron adegan
  const showZzz = (inScene(f, "s04_tidur", -28, -4) && cx > 5.45) || (inScene(f, "s08_jinjit", -30, -4) && cx > 5.45);
  const showStop = f >= SCENES.s06_merayap.from + 10 && f <= SCENES.s07_lolos.to - 4;
  const stopFrac = clamp01((f - (SCENES.s06_merayap.from + 10)) / Math.max(1, (SCENES.s07_lolos.to - 16) - (SCENES.s06_merayap.from + 10)));
  const stopSec = Math.round(stopFrac * 34);
  const showChase = inScene(f, "s10_buru", -14, -4);
  const chaseDay = Math.min(6, Math.floor(prog(f, "s10_buru") * 6) + 1);
  const noteOp = inScene(f, "s11_ramen") ? e01((prog(f, "s11_ramen") - 0.50) / 0.14) : 0;

  return (
    <AbsoluteFill style={{ background: isDayOutdoor ? "#9ed0f6" : "#181d28" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 1400, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        {isDayOutdoor && <RetroSky at={cam.pos} pal="siang" sunU={0.32} />}

        <hemisphereLight
          args={
            isDayOutdoor
              ? ["#d8ecff", "#7a9072", 1.15]
              : isMorningDaegu
                ? ["#e8f2ff", "#8a7a6a", 1.15]
                : isGubuk || isSel11
                  ? ["#f2f7ff", "#8c7a64", 1.15]
                  : ["#80a4e0", "#3a4058", 0.84]
          }
        />
        {isDayOutdoor && <directionalLight position={[cx - 14, 22, 12]} intensity={3.4} color="#fff2d6" castShadow />}

        {/* Pencahayaan Gedung Polisi Daegu (menerus sepanjang Sel 04 -> Lorong -> Pos Jaga!) */}
        {inDaegu && !isMorningDaegu && (
          <>
            <pointLight position={[-1.0, 2.95, -3.2]} intensity={3.2} distance={10} decay={1.3} color="#ffc272" />
            <pointLight position={[-1.7, 2.45, -4.5]} intensity={2.4} distance={8} decay={1.4} color="#6aa0ff" />
            <pointLight position={[2.3, 2.95, -3.1]} intensity={2.8} distance={9} decay={1.3} color="#ffd088" />
            <pointLight position={[4.5, 1.9, -2.8]} intensity={3.2} distance={9} decay={1.3} color="#ffbf68" />
            <pointLight position={[6.0, 2.2, -4.3]} intensity={2.0} distance={7} decay={1.4} color="#58ff8a" />
            <pointLight position={[7.8, 2.2, -4.0]} intensity={2.2} distance={8} decay={1.4} color="#78a6ff" />
          </>
        )}
        {isMorningDaegu && (
          <>
            <pointLight position={[-1.0, 2.95, -2.4]} intensity={3.6} distance={12} decay={1.3} color="#fff4dc" />
            <pointLight position={[3.0, 2.95, -2.8]} intensity={2.6} distance={10} decay={1.3} color="#eef5ff" />
          </>
        )}
        {isGubuk && (
          <>
            <pointLight position={[X_GUBUK - 0.2, 2.8, -2.6]} intensity={3.8} distance={11} decay={1.3} color="#ffc878" />
            <pointLight position={[X_GUBUK - 0.85, 1.2, -2.9]} intensity={1.8} distance={5} decay={1.5} color="#58c8ff" />
          </>
        )}
        {isSel11 && <pointLight position={[X_SEL11, 3.3, -2.5]} intensity={3.8} distance={12} decay={1.2} color="#f4faff" />}

        <BlenderWorldMesh hideFrontDoor={hideFrontDoor} hideMiryangHills={cx > 30} />

        <ActorsDaegu f={f} cam={cam} act={inDaegu} />
        <ActorsMiryangSky f={f} act={cx > 12 && cx < 32} />
        <ActorsGubuk f={f} cam={cam} act={isGubuk} />
        <ActorsAtap f={f} act={cx > 41 && cx < 57} />
        <ActorsSel11 f={f} act={isSel11} />

        <CinePost look={{ exposure: 1.05, env: 0.22, ao: 1.15, aoRadius: 0.85, bloom: 0.42 }} />
      </ThreeCanvas>

      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 50% 35%, rgba(255,220,170,0.07), rgba(20,24,40,0.20))", mixBlendMode: "soft-light", pointerEvents: "none" }} />
      {showZzz && <ZzzOverlay phase={f} />}
      {showStop && <StopwatchHud sec={stopSec} highlight={stopSec >= 34} />}
      {showChase && <ChaseHud day={chaseDay} />}
      <ApologyNoteHud opacity={noteOp} />
    </AbsoluteFill>
  );
};
