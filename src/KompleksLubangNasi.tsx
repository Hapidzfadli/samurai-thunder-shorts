/* ================================================================== */
/* KOMPLEKS SATU-SHOT v3 (BLENDER 4.0.2 GLB + AKSI PENUH + MULTI-POV) */
/* "KABUR LEWAT LUBANG 15 CM" (Choi Gap-bok, Korea Selatan 2012)      */
/*                                                                    */
/* Peningkatan utama v3 (sesuai masukan user):                        */
/* 1) Hook 3 dtk penuh aksi: Polisi jalan membawa nampan nasi 3D ->   */
/*    jongkok depan lubang 15 CM -> dorong nampan masuk -> tangan     */
/*    Choi di dalam sel menjulur menerima nampan & menyeringai licik! */
/* 2) Multi-POV sinematik & transisi super smooth (pos + look cubic   */
/*    double-smoothed, roll=0): wide koridor, sudut samping 3/4,      */
/*    low-angle setinggi lantai, high-angle overview, close-up->pull! */
/* 3) Menyusun bantal fisik nyata: Choi memegang Bantal 1 berjalan ke */
/*    kasur -> letakkan -> ambil Bantal 2 -> tarik selimut -> oles    */
/*    salep -> berjalan ke partisi 15 CM -> berlutut masukkan kepala! */
/* 4) Adegan kabur jendela nyata: Choi berjinjit lewat 3 polisi ->    */
/*    naik bangku -> memanjat kusen jendela terbuka berlatar bulan -> */
/*    melompat keluar menembus jendela ke malam Miryang!              */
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
import { P, Box, Tex, RetroCard, RetroInHand, Mug } from "./UjiGayaRetro";
import { CardboardBox, Pillow } from "./three/retroProps";
import { BASE_FRONT, BASE_SIDE, life, walkSide, phaseOf } from "./three/retroMotion";
import { CARD } from "./PratinjauKotak";
import { CHOI, CHOI_SAMAR, POL1, POL2, POL3, PAK_LEE } from "./CastLubangNasi";
import {
  Vec3,
  drawCalendar2012,
  OintmentTube,
  RiceTrayProp,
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
const X_WIN = 8.35;     // Jendela keluar terbuka berlatar bulan di ujung kanan Pos Jaga!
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

const isFrontWallMesh = (n: string) =>
  n.startsWith("FrontCell_") || n.startsWith("FrontDoor_") || n.startsWith("FrontSlot_") || n.startsWith("FrontBar_");

const isFrontDoorLeaf = (n: string) =>
  n.startsWith("FrontBar_") ||
  n.startsWith("FrontSlot_") ||
  n === "FrontDoor_BotL" ||
  n === "FrontDoor_BotR" ||
  n === "FrontDoor_Sill" ||
  n === "FrontDoor_AboveSlot" ||
  n === "FrontDoor_Crossbar" ||
  n === "FrontDoor_Lock";

const BlenderWorldMesh: React.FC<{ frontWallOpacity: number; frontDoorOpen: number; hideMiryangHills: boolean }> = ({
  frontWallOpacity,
  frontDoorOpen,
  hideMiryangHills,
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
    const cloned = scene.clone(true);
    cloned.traverse((o) => {
      o.userData.baseX = o.position.x;
      o.userData.baseZ = o.position.z;
      // Kloning material khusus dinding/pintu depan Sel 04 agar bisa dissolve halus tanpa mengganggu mesh baja lain!
      if (isFrontWallMesh(o.name) && (o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
      }
    });
    return cloned;
  }, [scene]);

  if (inst) {
    const fwAlpha = clamp01(frontWallOpacity);
    inst.traverse((o) => {
      const n = o.name;
      if (isFrontWallMesh(n)) {
        o.visible = fwAlpha > 0.015;
        if ((o as THREE.Mesh).isMesh) {
          const mesh = o as THREE.Mesh;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            if (!m) continue;
            m.transparent = fwAlpha < 0.995;
            m.opacity = fwAlpha;
            m.depthWrite = fwAlpha > 0.65;
          }
        }
        if (isFrontDoorLeaf(n) && typeof o.userData.baseX === "number") {
          o.position.x = (o.userData.baseX as number) + frontDoorOpen * 1.44;
          o.position.z = (o.userData.baseZ as number) + (frontDoorOpen > 0.01 ? 0.06 : 0);
        }
      } else if (n.startsWith("Hill_") || n.startsWith("Pine_")) {
        o.visible = !hideMiryangHills;
      }
    });
  }
  return inst ? <primitive object={inst} /> : null;
};

/* ---------------------------------------------------------------- bantal & selimut di atas kasur Blender */
const CellBedding: React.FC<{ hasPil1: boolean; hasPil2: boolean; blanketCover: number; blanketPulled: number }> = ({
  hasPil1,
  hasPil2,
  blanketCover,
  blanketPulled,
}) => (
  <group position={[-2.15, 0, -4.45]}>
    {hasPil1 && <Pillow p={[-0.45, 0.49, 0]} r={[0, 0.1, 0]} />}
    {hasPil2 && <Pillow p={[0.12, 0.49, 0.04]} r={[0, -0.15, 0]} />}
    {blanketPulled < 0.05 ? (
      <group position={[0.05 + (1 - blanketCover) * 0.42, 0.52, 0]} scale={[0.32 + 0.68 * blanketCover, 1, 1]}>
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
  // faceCam: true pada tokoh berdiri/berjalan agar tetap penuh tajam dari sudut POV samping 3/4!
  const cNight = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0", faceCam: true };
  const cNightFlat = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0", faceCam: false, yaw: 0 };
  const cDayFace = { ...CARD, faceCam: true };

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

  // Status bantal & selimut di ranjang Sel 04 (ditaruh tangan Choi di s05_umpan, disingkap & diangkat Polisi 1 di s09_geger!)
  const hasPil1 = sUmpan ? pUmpan >= 0.21 : f >= SCENES.s05_umpan.to;
  const hasPil2 = sUmpan ? pUmpan >= 0.37 : sGeger ? pGeg < 0.45 : f >= SCENES.s05_umpan.to;
  const blanketCover = sUmpan ? e01((pUmpan - 0.38) / 0.12) : f >= SCENES.s05_umpan.to ? 1 : 0;
  const blanketPulled = sGeger ? e01((pGeg - 0.30) / 0.13) : 0;

  // --- 3 Polisi Tidur di Pos Jaga (terlihat menerus dengan gerak mendengkur & badan naik-turun!)
  const showSleepingGuards = !sGeger && f >= SCENES.s03_salep.to - 12;
  const nod = (seed: number) => Math.sin(f * 0.14 + seed) * 8;
  const snore = (seed: number) => Math.max(0, Math.sin(f * 0.14 + seed));
  const p1Sleep: RetroParams = { ...POL1, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 20 + nod(0), mouthOpen: 0.25 + snore(0) * 0.5, squash: snore(0) * 0.05, armR: [42, 86], armL: [-42, -86], light: -1 };
  const p2Sleep: RetroParams = { ...POL2, ...BASE_FRONT, expr: "datar", blink: true, headTilt: -18 + nod(2), mouthOpen: 0.2 + snore(2) * 0.55, squash: snore(2) * 0.05, armR: [38, 82], armL: [-38, -82], light: -1 };
  const p3Sleep: RetroParams = { ...POL3, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 16 + nod(4), mouthOpen: 0.2 + snore(4) * 0.45, squash: snore(4) * 0.05, armR: [36, 78], armL: [-36, -78], light: -1 };

  // =========================================================================
  // 1. HOOK 3 DETIK PERTAMA PENUH AKSI (LEMBUT & FISIK — NOL KESAN DILEMPAR!):
  //    0.00..0.28: Polisi 1 berjalan membawa nampan nasi di depan dada
  //    0.28..0.46: Polisi 1 BENAR-BENAR JONGKOK turun & menaruh nampan pelan ke tatakan lubang 15 CM
  //    0.46..0.68: Tangan Polisi 1 mendorong nampan mendatar rata masuk lewat celah 15 CM
  //    0.68..0.96: Tangan Choi di dalam sel menjulur mengambil & menarik nampan masuk + senyum licik!
  // =========================================================================
  const hkWalk = e01(pHook / 0.28);                      // 0.00..0.28: berjalan ke depan lubang 15 CM
  const hkCrouch = e01((pHook - 0.28) / 0.18);           // 0.28..0.46: berjongkok turun menaruh nampan di tatakan
  const hkPush = e01((pHook - 0.46) / 0.22);             // 0.46..0.68: mendorong mendatar pelan masuk celah 15 CM
  const hkPullIn = e01((pHook - 0.68) / 0.22);           // 0.68..0.90: tangan Choi menerima & menarik nampan masuk
  const hkStandUp = e01((pHook - 0.78) / 0.18);          // 0.78..0.96: Polisi 1 berdiri kembali
  const crouchAmt = hkCrouch * (1 - hkStandUp);

  const hkPolX = lerp(0.96, -0.32, hkWalk);
  const hkPolH = lerp(1.82, 1.34, crouchAmt);            // berjongkok nyata: kaki tetap menapak lantai (Y=0), tinggi badan turun!
  const hkPolZ = lerp(-1.58, -1.72, hkWalk);
  const hkPolMoving = pHook < 0.28;
  const hkPolPhase = phaseOf(0.96 - hkPolX, 1.82);
  const hkPol: RetroParams = {
    ...POL1,
    ...(hkPolMoving ? walkSide(hkPolPhase) : BASE_SIDE),
    ...life(f, 1), light: -1, expr: "datar",
    pitch: lerp(6, 34, crouchAmt),
    legL: hkPolMoving ? walkSide(hkPolPhase).legL : [lerp(4, 86, crouchAmt), lerp(-4, -128, crouchAmt)],
    legR: hkPolMoving ? walkSide(hkPolPhase).legR : [lerp(-4, 76, crouchAmt), lerp(4, -118, crouchAmt)],
    armR: hkPolMoving ? [66, 84] : [lerp(66, 48, crouchAmt) + 48 * hkPush * (1 - hkStandUp), lerp(84, 34, crouchAmt) - 24 * hkPush * (1 - hkStandUp)],
    armL: hkPolMoving ? [52, 76] : [lerp(52, 42, crouchAmt) + 34 * hkPush * (1 - hkStandUp), lerp(76, 28, crouchAmt) - 18 * hkPush * (1 - hkStandUp)],
    squash: 0.06 * crouchAmt,
  };

  // Choi berjongkok di dalam sel (kaki tetap di lantai Y=0!), wajah terlihat di balik jeruji & tangan menerima nampan pelan!
  const choiReach = e01((pHook - 0.48) / 0.18);
  const hkChoi: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 2), light: -1,
    expr: hkPullIn > 0.25 ? "licik" : "senang",
    legL: [58, -96], legR: [-58, 96],
    armR: [lerp(22, 68, choiReach * (1 - 0.4 * hkPullIn)), lerp(14, 52, hkPullIn)],
    armL: [lerp(-22, -68, choiReach * (1 - 0.4 * hkPullIn)), lerp(-14, -52, hkPullIn)],
    headTilt: hkPullIn > 0.45 ? 10 : -4,
    squash: 0.04,
  };

  // SATU lintasan 3D menerus untuk nampan nasi: di tangan -> turun pelan ke tatakan -> dorong rata masuk (Y=0.17) -> ditarik Choi!
  const walkBob = hkPolMoving ? Math.abs(Math.sin(hkPolPhase)) * 0.025 : 0;
  const trayCarryX = hkPolX - 0.36;
  const trayCarryY = 0.76 + walkBob;
  const trayCarryZ = hkPolZ - 0.02;
  const trayX = pHook < 0.46 ? lerp(trayCarryX, -0.96, hkCrouch) : lerp(-0.96, -1.00, hkPush);
  const trayY = pHook < 0.46 ? lerp(trayCarryY, 0.17, hkCrouch) : pHook < 0.80 ? 0.17 : lerp(0.17, 0.26, e01((pHook - 0.80) / 0.12));
  const trayZ = pHook < 0.46 ? lerp(trayCarryZ, -1.86, hkCrouch) : pHook < 0.68 ? lerp(-1.86, -2.38, hkPush) : lerp(-2.38, -2.76, hkPullIn);

  // =========================================================================
  // 2. PROFIL YOGA (4 gerakan lentur dinamis + bounce energik di dalam Sel 04)
  // =========================================================================
  const yogaPhase = pProf * 4;
  let choiYoga: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(f, 2), light: -1, expr: "senang" };
  if (yogaPhase < 1) {
    const k = Math.sin(yogaPhase * Math.PI);
    choiYoga = { ...choiYoga, armR: [158 * k + 18, 22], armL: [-158 * k - 18, -22], squash: -0.09 * k, headTilt: -9 * k, bob: 14 * k };
  } else if (yogaPhase < 2) {
    const k = Math.sin((yogaPhase - 1) * Math.PI * 2);
    choiYoga = { ...choiYoga, expr: "licik", headTilt: 22 * k, armR: [95 + 52 * k, 44], armL: [-95 + 52 * k, -44], turn: 0.35 * k, bob: 8 * Math.abs(k) };
  } else if (yogaPhase < 3) {
    const k = Math.sin((yogaPhase - 2) * Math.PI);
    choiYoga = { ...choiYoga, expr: "senang", legL: [74 * k, -114 * k], legR: [-74 * k, 114 * k], armR: [54 * k, 24], armL: [-54 * k, -24], squash: 0.11 * k };
  } else {
    const k = Math.sin((yogaPhase - 3) * Math.PI);
    choiYoga = { ...choiYoga, expr: "licik", armR: [120, 92 * k], armL: [-120, -92 * k], turn: 0.42 * k, headTilt: 14 * k, bob: 12 * k };
  }

  // =========================================================================
  // 3. MINTA SALEP (Polisi 1 jalan -> jongkok menaruh & mendorong salep rata masuk -> Choi terima!)
  // =========================================================================
  const polWalkIn = e01((pSalep - 0.12) / 0.26);
  const polWalkOut = e01((pSalep - 0.78) / 0.20);
  const polX = lerp(2.25, -0.32, polWalkIn) + lerp(0, 2.55, polWalkOut);
  const polMoving = (pSalep > 0.12 && pSalep < 0.38) || pSalep > 0.78;
  const polDownS = e01((pSalep - 0.38) / 0.12);
  const polUpS = e01((pSalep - 0.68) / 0.10);
  const polCrouchS = polDownS * (1 - polUpS);
  const polSalepH = lerp(1.82, 1.38, polCrouchS);
  const polTalk = talkAt("s03_salep", 2, f);
  const choiTalk = talkAt("s03_salep", 1, f);
  const handoff = e01((pSalep - 0.48) / 0.22);
  const scratch = Math.sin(f * 0.65);

  const choiSalep: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 3), light: -1,
    expr: handoff > 0.8 ? "licik" : "meringis",
    mouthOpen: choiTalk,
    headTilt: handoff > 0.8 ? 8 : -8 + scratch * 5,
    armR: handoff > 0.35 ? [84, 42] : [64 + scratch * 18, 92 + scratch * 14],
    armL: [-34, -18], turn: 0.22,
  };
  const polSalep: RetroParams = {
    ...POL1,
    ...(polMoving ? walkSide(phaseOf(Math.abs(polX - 2.25), 1.82)) : BASE_SIDE),
    ...life(f, 4), light: -1,
    expr: "datar", mouthOpen: polTalk,
    pitch: polMoving ? 6 : lerp(6, 30, polCrouchS),
    legL: polMoving ? walkSide(phaseOf(Math.abs(polX - 2.25), 1.82)).legL : [lerp(4, 78, polCrouchS), lerp(-4, -118, polCrouchS)],
    legR: polMoving ? walkSide(phaseOf(Math.abs(polX - 2.25), 1.82)).legR : [lerp(-4, 70, polCrouchS), lerp(4, -110, polCrouchS)],
    armR: !polMoving && handoff < 0.9 ? [lerp(56, 98, handoff), lerp(36, 12, handoff)] : [44, 34],
    squash: 0.05 * polCrouchS,
  };
  // Lintasan salep menerus dari tangan Polisi -> turun ke tatakan -> dorong rata masuk celah 15 CM!
  const tubePosX = pSalep < 0.48 ? lerp(polX - 0.34, -0.96, polDownS) : lerp(-0.96, -1.04, handoff);
  const tubePosY = pSalep < 0.48 ? lerp(0.76, 0.20, polDownS) : 0.20;
  const tubePosZ = pSalep < 0.48 ? lerp(-1.62, -1.86, polDownS) : lerp(-1.86, -2.42, handoff);

  // =========================================================================
  // 4. UMPAN BANTAL FISIK NYATA + OLES SALEP + JALAN KE LUBANG & MASUKKAN KEPALA!
  //    0.00..0.22: pegang Bantal 1 berjalan ke kasur -> taruh di kasur (tepat tengah layar!)
  //    0.22..0.38: balik ambil Bantal 2 -> jalan ke kasur -> taruh di kasur
  //    0.38..0.50: tarik & rapikan selimut menutupi 2 bantal
  //    0.50..0.72: lumuri bahu kanan, kiri & kepala dengan tube salep berkilau
  //    0.72..0.88: BERJALAN menuju partisi 15 CM (X = -0.30 -> +0.58)
  //    0.88..1.00: berlutut & mulai memasukkan kepala ke lubang 15 CM!
  // =========================================================================
  let umpX = -0.35;
  let umpZ = -3.75;
  let umpFlip = false;
  let umpHoldingPillow = false;
  let umpSmearing = false;
  let umpKneelSlot = false;
  let choiUmpan: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(f, 5), light: -1, expr: "licik" };

  if (pUmpan < 0.22) {
    const k = e01((pUmpan - 0.03) / 0.14);
    const bend = e01((pUmpan - 0.16) / 0.06);
    umpX = lerp(-0.18, -1.32, k);
    umpZ = lerp(-3.65, -3.95, k);
    umpFlip = true;
    umpHoldingPillow = pUmpan < 0.21;
    choiUmpan = {
      ...CHOI,
      ...(pUmpan < 0.17 ? walkSide(phaseOf(Math.abs(umpX + 0.18), 1.76)) : BASE_SIDE),
      ...life(f, 5), light: -1, expr: "senang",
      pitch: lerp(10, 30, bend),
      armR: [76, 62], armL: [58, 52],
    };
  } else if (pUmpan < 0.38) {
    if (pUmpan < 0.27) {
      const k = e01((pUmpan - 0.22) / 0.05);
      umpX = lerp(-1.32, -0.42, k);
      umpZ = -3.65;
      umpFlip = false;
      choiUmpan = { ...CHOI, ...walkSide(phaseOf(Math.abs(umpX + 1.32), 1.76)), ...life(f, 5), light: -1, expr: "licik" };
    } else {
      const k = e01((pUmpan - 0.27) / 0.07);
      const bend = e01((pUmpan - 0.33) / 0.05);
      umpX = lerp(-0.42, -1.22, k);
      umpZ = lerp(-3.65, -3.95, k);
      umpFlip = true;
      umpHoldingPillow = pUmpan < 0.37;
      choiUmpan = {
        ...CHOI,
        ...(pUmpan < 0.34 ? walkSide(phaseOf(Math.abs(umpX + 0.42), 1.76)) : BASE_SIDE),
        ...life(f, 5), light: -1, expr: "senang",
        pitch: lerp(10, 30, bend),
        armR: [78, 62], armL: [60, 50],
      };
    }
  } else if (pUmpan < 0.50) {
    const k = e01((pUmpan - 0.38) / 0.12);
    umpX = lerp(-1.22, -1.05, k);
    umpZ = -3.85;
    umpFlip = true;
    choiUmpan = {
      ...CHOI, ...BASE_SIDE, ...life(f, 5), light: -1, expr: "licik",
      pitch: 24 - 12 * k,
      armR: [lerp(65, 108, k), lerp(45, 22, k)],
      armL: [lerp(52, 92, k), lerp(38, 18, k)],
    };
  } else if (pUmpan < 0.72) {
    umpSmearing = true;
    const smearCycle = Math.sin(f * 0.55);
    const k = e01((pUmpan - 0.50) / 0.08);
    umpX = lerp(-1.05, -0.30, k);
    umpZ = -3.55;
    choiUmpan = {
      ...CHOI, ...BASE_FRONT, ...life(f, 5), light: -1, expr: "licik",
      headTilt: 10 * smearCycle,
      armR: [118 + 20 * smearCycle, 88 - 18 * smearCycle],
      armL: [-72 - 16 * smearCycle, -52],
    };
  } else if (pUmpan < 0.88) {
    const k = e01((pUmpan - 0.72) / 0.16);
    umpX = lerp(-0.30, 0.58, k);
    umpZ = lerp(-3.55, -3.05, k);
    umpFlip = false;
    choiUmpan = {
      ...CHOI, ...walkSide(phaseOf(Math.abs(umpX + 0.30), 1.76)), ...life(f, 5), light: -1,
      expr: "licik", pitch: 14,
    };
  } else {
    umpKneelSlot = true;
    const k = e01((pUmpan - 0.88) / 0.12);
    umpX = lerp(0.58, 0.42, k);
    umpZ = -3.05;
    choiUmpan = {
      ...CHOI, ...BASE_SIDE, ...life(f, 5), light: -1, expr: "licik",
      pitch: lerp(22, 12, k),
      armR: [148, 18], armL: [132, 22],
      legR: [-10, 18], legL: [-24, 26],
    };
  }
  const kneelDropK = umpKneelSlot ? e01((pUmpan - 0.88) / 0.12) : 0;

  // =========================================================================
  // 5. MERAYAP & LOLOS 00:34 MENEMBUS PARTISI BAJA 15 CM (X = 1.45, Z = -3.05)
  // =========================================================================
  const inLol = f >= SCENES.s07_lolos.from;
  let crawlX = lerp(0.42, 0.94, e01(pMer));
  let crawlY = 0.28 + Math.abs(Math.sin(f * 0.55)) * 0.02;
  let crawlRotZ = -Math.PI / 2;
  let stuck = false;
  let popped = false;
  let shortsDropped = false;

  if (inLol) {
    if (pLol < 0.42) {
      stuck = true;
      crawlX = 0.95 + Math.sin(f * 1.45) * 0.075;
      crawlY = 0.28 + Math.abs(Math.sin(f * 1.1)) * 0.045;
    } else if (pLol < 0.68) {
      const k = e01((pLol - 0.42) / 0.26);
      shortsDropped = true;
      crawlX = lerp(0.95, 1.72, k);
      crawlY = 0.28 + Math.sin(Math.PI * k) * 0.14;
      crawlRotZ = -Math.PI / 2 + 0.18 * k;
    } else {
      const k = e01((pLol - 0.68) / 0.32);
      shortsDropped = true;
      popped = true;
      crawlX = lerp(1.72, 2.82, k);
      crawlY = lerp(0.32, 0.0, e01((k - 0.12) / 0.42)) + Math.sin(Math.PI * Math.min(1, k * 2.2)) * 0.12;
      crawlRotZ = lerp(-Math.PI / 2 + 0.18, 0, e01((k - 0.12) / 0.42));
    }
  }
  const kick = Math.sin(f * (stuck ? 1.25 : 0.62));
  const choiCrawl: RetroParams = popped
    ? { ...CHOI, ...walkSide(phaseOf(Math.max(0, crawlX - 1.72), 1.5)), ...life(f, 7), light: -1, expr: "senang", pitch: 20, bob: 14 * Math.abs(kick) }
    : {
        ...CHOI, ...BASE_SIDE, ...life(f, 6), light: -1,
        expr: stuck ? "meringis" : inLol && pLol >= 0.42 ? "senang" : "licik",
        sweat: stuck, pitch: stuck ? 14 : 10,
        armR: [152 + kick * 16, 12 + kick * 8], armL: [138 - kick * 16, 18 - kick * 8],
        legR: [-10 + kick * 24, 18 + kick * 10], legL: [-24 - kick * 24, 26 - kick * 10],
        squash: stuck ? 0.08 + Math.sin(f * 1.4) * 0.05 : -0.04 * Math.abs(kick),
      };
  const shK = inLol ? e01((pLol - 0.40) / 0.22) : 0;
  const shPos: Vec3 = [lerp(1.18, 0.72, shK), 0.24 + Math.sin(Math.PI * shK) * 0.42, -2.98];

  // =========================================================================
  // 6. JINJIT LEWAT 3 POLISI -> MENOLEH MENGINTIP -> MEMANJAT & LOMPAT JENDELA!
  //    0.00..0.52: berjinjit pelan melintas depan meja Pos Jaga (sejenak menoleh intip 3 polisi!)
  //    0.52..0.68: berlari cepat ke bangku bawah jendela terbuka (X: 7.8->8.35, Z: -2.15->-4.95)
  //    0.68..0.82: naik bangku -> memanjat kusen jendela terbuka (Y: 0 -> 1.32)
  //    0.82..1.00: melompat menembus jendela terbuka ke langit malam berbulan!
  // =========================================================================
  let winX = 2.75;
  let winY = 0;
  let winZ = -2.15;
  let winH = 1.68;
  let choiWin: RetroParams = { ...CHOI, ...BASE_SIDE, ...life(f, 8), light: -1, expr: "licik" };

  if (pJin < 0.52) {
    const k = e01(pJin / 0.52);
    const peeking = pJin > 0.24 && pJin < 0.34;
    const tipStep = Math.sin(f * 0.44);
    winX = lerp(2.75, 7.85, k);
    winZ = -2.15;
    choiWin = {
      ...CHOI, ...BASE_SIDE, ...life(f, 8), light: -1,
      expr: peeking ? "kaget" : "licik",
      sweat: peeking,
      pitch: peeking ? 26 : 22,
      headTilt: peeking ? -16 : 6 * tipStep,
      armR: [82 + tipStep * 14, 52], armL: [-34 - tipStep * 14, 40],
      legR: [34 * tipStep, -26], legL: [-30 * tipStep, 22],
      bob: 20 + Math.abs(tipStep) * 18,
    };
  } else if (pJin < 0.68) {
    const k = e01((pJin - 0.52) / 0.16);
    winX = lerp(7.85, X_WIN, k);
    winZ = lerp(-2.15, -4.92, k);
    choiWin = {
      ...CHOI, ...walkSide(phaseOf(k * 3.4, 1.68)), ...life(f, 8), light: -1,
      expr: "licik", back: true, view: "front",
    };
  } else if (pJin < 0.83) {
    // Naik bangku & memanjat kusen jendela terbuka!
    const k = e01((pJin - 0.68) / 0.15);
    winX = X_WIN;
    winY = lerp(0.0, 1.34, k);
    winZ = lerp(-4.92, -5.25, k);
    choiWin = {
      ...CHOI, ...BASE_FRONT, ...life(f, 8), light: -1,
      back: true, expr: "licik",
      armR: [148, -28], armL: [-148, 28],
      legR: [58 * Math.sin(k * Math.PI), -88 * Math.sin(k * Math.PI)],
      legL: [-42 * Math.sin(k * Math.PI), 64 * Math.sin(k * Math.PI)],
    };
  } else {
    // Melompat menembus bingkai jendela terbuka keluar ke langit malam & bulan!
    const k = e01((pJin - 0.83) / 0.17);
    winX = lerp(X_WIN, X_WIN + 0.35, k);
    winY = 1.34 + Math.sin(Math.PI * k) * 0.55 - 0.55 * k;
    winZ = lerp(-5.25, -6.58, k);
    winH = lerp(1.66, 1.25, k);
    choiWin = {
      ...CHOI, ...BASE_FRONT, ...life(f, 8), light: -1,
      back: true, expr: "senang",
      armR: [155, 15], armL: [-155, -15],
      legR: [45, -75], legL: [-45, 75],
    };
  }

  // =========================================================================
  // 7. PAGI GEGER DI SEL 04 — 5 BEAT DRAMATIS:
  //    0.00..0.24: Polisi 1 jalan dari luar koridor & MENGGESER BUKA PINTU SEL 04!
  //    0.24..0.43: Berjalan masuk ke tepi kasur -> membungkuk & MENYINGKAP SELIMUT!
  //    0.43..0.57: Membungkuk lalu MENGANGKAT BANTAL 2 TINGGI-TINGGI di tangannya!
  //    0.57..0.78: MOTION KAGET DRAMATIS (lompat + squash-stretch + bantal terlempar + sirine merah)!
  //    0.64..1.00: Polisi 3 berlari masuk ikut kaget & panik!
  // =========================================================================
  const t1 = talkAt("s09_geger", 0, f);
  const t3 = talkAt("s09_geger", 1, f);
  const sirenOn = pGeg >= 0.57;
  const flash = sirenOn ? 0.5 + 0.5 * Math.sin(f * 0.85) : 0;

  let gPol1X = -1.42;
  let gPol1Y = 0;
  let gPol1Z = -3.72;
  let gPol1Flip = true;
  let gPol1HoldPillow = false;
  let gPol1: RetroParams = { ...POL1, ...BASE_FRONT, ...life(f, 10), light: -1, expr: "datar" };

  if (pGeg < 0.10) {
    // Jalan dari koridor kanan ke kunci pintu Sel 04
    const k = e01(pGeg / 0.10);
    gPol1X = lerp(0.82, -0.18, k);
    gPol1Z = -1.55;
    gPol1Flip = true;
    gPol1 = { ...POL1, ...walkSide(phaseOf(0.82 - gPol1X, 1.82)), ...life(f, 10), light: -1, expr: "datar", mouthOpen: t1 };
  } else if (pGeg < 0.24) {
    // Pegang gagang & geser pintu jeruji baja Sel 04 terbuka lebar ke kanan!
    const k = e01((pGeg - 0.10) / 0.13);
    gPol1X = lerp(-0.18, 0.36, k);
    gPol1Z = -1.58;
    gPol1Flip = false;
    gPol1 = {
      ...POL1, ...BASE_SIDE, ...life(f, 10), light: -1, expr: "datar", mouthOpen: t1,
      pitch: 8,
      armR: [lerp(82, 118, k), lerp(36, 12, k)],
      armL: [lerp(66, 98, k), lerp(30, 14, k)],
    };
  } else if (pGeg < 0.31) {
    // Berjalan masuk melewati pintu sel terbuka langsung menuju tepi kasur
    const k = e01((pGeg - 0.24) / 0.07);
    gPol1X = lerp(0.10, -1.36, k);
    gPol1Z = lerp(-1.85, -3.68, k);
    gPol1Flip = true;
    gPol1 = { ...POL1, ...walkSide(phaseOf(Math.hypot(gPol1X - 0.10, gPol1Z + 1.85), 1.82)), ...life(f, 10), light: -1, expr: "datar", mouthOpen: t1 };
  } else if (pGeg < 0.43) {
    // Membungkuk & MENYINGKAP SELIMUT biru dari atas kasur!
    const k = e01((pGeg - 0.31) / 0.12);
    gPol1X = -1.36;
    gPol1Z = -3.68;
    gPol1Flip = true;
    gPol1 = {
      ...POL1, ...BASE_SIDE, ...life(f, 10), light: -1, expr: "datar", mouthOpen: t1,
      pitch: lerp(28, 8, k),
      armR: [lerp(56, 132, k), lerp(44, 18, k)],
      armL: [lerp(48, 112, k), lerp(38, 22, k)],
    };
  } else if (pGeg < 0.57) {
    // Meraih & MENGANGKAT BANTAL 2 tinggi-tinggi di depan wajah (kok isinya cuma bantal?!)
    const reach = e01((pGeg - 0.43) / 0.04);
    const lift = e01((pGeg - 0.46) / 0.09);
    gPol1X = lerp(-1.36, -1.24, lift);
    gPol1Z = -3.62;
    gPol1Flip = false;
    gPol1HoldPillow = pGeg >= 0.45;
    gPol1 = {
      ...POL1, ...BASE_FRONT, ...life(f, 10), light: -1,
      expr: lift > 0.65 ? "kaget" : "datar",
      sweat: lift > 0.72,
      mouthOpen: t1,
      headTilt: lerp(12, -8, lift),
      armR: [lerp(36, 132, lift), lerp(18, 34, lift)],
      armL: [lerp(-32, -86, lift * reach), lerp(-18, -26, lift)],
      squash: lerp(0.06, -0.05, lift),
    };
  } else {
    // MOTION KAGET DRAMATIS: LOMPAT TINGGI + SQUASH-STRETCH + TANGAN TERANGKAT + SIRINE MERAH!
    const shockK = e01((pGeg - 0.57) / 0.16);
    const panicBounce = pGeg >= 0.73 ? Math.abs(Math.sin((pGeg - 0.73) * 32)) * 0.09 : 0;
    const jumpArc = Math.sin(Math.PI * shockK) * 0.44;
    gPol1X = lerp(-1.24, -1.16, shockK);
    gPol1Y = jumpArc + panicBounce;
    gPol1Z = -3.55;
    gPol1Flip = false;
    const wave = Math.sin(f * 0.85) * 16;
    gPol1 = {
      ...POL1, ...BASE_FRONT, ...life(f, 10), light: -1,
      expr: "kaget", sweat: true,
      mouthOpen: Math.max(t1, shockK < 0.9 ? 0.95 : 0.45),
      headTilt: -10 * Math.sin(shockK * Math.PI) + wave * 0.3,
      armR: [148 + wave, 18],
      armL: [-148 + wave, -18],
      legR: shockK < 0.92 ? [36 * Math.sin(Math.PI * shockK), -58 * Math.sin(Math.PI * shockK)] : [8, -8],
      legL: shockK < 0.92 ? [-36 * Math.sin(Math.PI * shockK), 58 * Math.sin(Math.PI * shockK)] : [-8, 8],
      squash: shockK < 0.95 ? Math.sin(shockK * Math.PI * 2) * 0.14 : 0,
    };
  }

  // Bantal 2 terlempar dramatis melayang ke udara saat Polisi 1 lompat kaget!
  const pilThrown = sGeger && pGeg >= 0.57;
  const pilFlyK = e01((pGeg - 0.57) / 0.17);
  const pilFlyPos: Vec3 = [
    lerp(-0.95, -1.78, pilFlyK),
    lerp(1.42, 0.14, pilFlyK) + Math.sin(Math.PI * pilFlyK) * 0.88,
    lerp(-3.55, -3.15, pilFlyK),
  ];

  // Polisi 3 berlari masuk dari lorong kanan begitu sirine berbunyi & ikut kaget!
  const p3In = e01((pGeg - 0.64) / 0.20);
  const p3ShockK = e01((pGeg - 0.82) / 0.14);
  const gPol3X = lerp(1.35, -0.14, p3In);
  const gPol3Y = Math.sin(Math.PI * p3ShockK) * 0.22;
  const gPol3: RetroParams = {
    ...POL3, ...(p3In > 0.02 && p3In < 0.96 ? walkSide(phaseOf(1.35 - gPol3X, 1.72)) : BASE_FRONT),
    ...life(f, 11), light: -1,
    expr: "kaget", sweat: true, mouthOpen: Math.max(t3, p3ShockK > 0.1 ? 0.8 : 0),
    armR: [128 + Math.sin(f * 0.8) * 14, 18], armL: [-122 - Math.sin(f * 0.8) * 14, -20], turn: -0.22,
    squash: Math.sin(p3ShockK * Math.PI * 2) * 0.08,
  };

  return (
    <group>
      <CellBedding hasPil1={hasPil1} hasPil2={hasPil2} blanketCover={blanketCover} blanketPulled={blanketPulled} />

      {/* Bantal cadangan di sudut sel sebelum diambil Choi di s05_umpan */}
      {sUmpan && !hasPil1 && !umpHoldingPillow && <Pillow p={[-0.25, 0.08, -3.75]} r={[0, 0.3, 0]} />}
      {sUmpan && hasPil1 && !hasPil2 && !umpHoldingPillow && <Pillow p={[-0.45, 0.08, -3.75]} r={[0, -0.2, 0]} />}

      {/* 3 Polisi tertidur di Pos Jaga */}
      {showSleepingGuards && (
        <>
          <RetroCard p={p1Sleep} position={[4.92, 0.04, -4.15]} height={1.74} card={cNight} />
          <RetroCard p={p2Sleep} position={[6.0, 0.04, -4.15]} height={1.72} card={cNight} />
          <RetroCard p={p3Sleep} position={[7.08, 0.04, -4.15]} height={1.68} card={cNight} />
        </>
      )}

      {/* 1. HOOK: Polisi jalan bawa nampan -> jongkok taruh pelan ke tatakan -> dorong rata masuk lubang 15 CM -> tangan Choi terima! */}
      {sHook && (
        <>
          <RetroCard p={hkChoi} position={[-1.00, 0, -2.72]} height={1.52} card={cNight} />
          <RetroCard p={hkPol} position={[hkPolX, 0, hkPolZ]} height={hkPolH} card={{ ...cNight, flip: true }} />
          <RiceTrayProp p={[trayX, trayY, trayZ]} s={1.10} />
        </>
      )}

      {sProf && <RetroCard p={choiYoga} position={[-0.75, 0, -3.55]} height={1.78} card={cNight} />}

      {sSalep && (
        <>
          <RetroCard p={choiSalep} position={[-1.18, 0, -2.85]} height={1.64} card={cNight} />
          <RetroCard p={polSalep} position={[polX, 0, -1.62]} height={polSalepH} card={{ ...cNight, flip: polWalkOut < 0.05 }} />
          {handoff < 0.92 ? (
            <OintmentTube p={[tubePosX, tubePosY, tubePosZ]} r={[0, 0, lerp(1.05, 1.55, polDownS)]} s={1.58} />
          ) : (
            <RetroInHand p={choiSalep} position={[-1.18, 0, -2.85]} height={1.64} cam={cam.pos} hand="R" off={[0.02, 0.02, 0.06]} rot={[0, 0, 0.4]}>
              <OintmentTube s={1.45} />
            </RetroInHand>
          )}
        </>
      )}

      {sTidur && <RetroCard p={choiYoga} position={[-0.75, 0, -3.55]} height={1.78} card={cNight} />}

      {sUmpan && (
        <>
          <group position={[umpX, lerp(0, 0.28, kneelDropK), umpZ]} rotation={[0, 0, lerp(0, -Math.PI / 2, kneelDropK)]}>
            <RetroCard p={choiUmpan} position={[0, 0, 0]} height={lerp(1.76, 1.48, kneelDropK)} card={umpKneelSlot ? cNightFlat : { ...cNight, flip: umpFlip }} />
          </group>
          {umpHoldingPillow && (
            <RetroInHand p={choiUmpan} position={[umpX, 0, umpZ]} height={1.76} cam={cam.pos} hand="R" flip={umpFlip} off={[umpFlip ? -0.10 : 0.10, 0.02, 0.08]} rot={[0, 0.2, 0.15]}>
              <Pillow p={[0, 0, 0]} />
            </RetroInHand>
          )}
          {umpSmearing && (
            <>
              <RetroInHand p={choiUmpan} position={[umpX, 0, umpZ]} height={1.76} cam={cam.pos} hand="R" off={[0, 0.02, 0.06]} rot={[0, 0, 2.3]}>
                <OintmentTube s={1.45} />
              </RetroInHand>
              {[[umpX - 0.18, 1.02, umpZ + 0.15], [umpX - 0.04, 1.15, umpZ + 0.15], [umpX + 0.16, 1.06, umpZ + 0.15]].map((q, i) => (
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
            <RetroCard p={choiCrawl} position={[0, 0, 0]} height={1.48} card={cNightFlat} />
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

      {sJinjit && <RetroCard p={choiWin} position={[winX, winY, winZ]} height={winH} card={cNight} />}

      {sGeger && (
        <>
          {/* Sirine merah menyala dramatis tepat saat Polisi 1 kaget menemukan bantal! */}
          <Box s={[0.26, 0.26, 0.26]} m={retroMat({ color: sirenOn ? "#ff3020" : "#5a2220", emissive: "#ff2a1a", ei: sirenOn ? 1.2 + 2.2 * flash : 0.05 })} p={[-0.95, 3.05, -5.25]} o={1} cast={false} />
          {sirenOn && <pointLight position={[-0.95, 2.8, -4.4]} intensity={2.4 + 5.2 * flash} distance={9} decay={1.4} color="#ff3a2a" />}

          <RetroCard p={gPol1} position={[gPol1X, gPol1Y, gPol1Z]} height={1.82} card={{ ...cDayFace, flip: gPol1Flip }} />

          {/* Kunci perak di tangan saat membuka pintu sel (pGeg < 0.16) */}
          {pGeg < 0.16 && (
            <RetroInHand p={gPol1} position={[gPol1X, gPol1Y, gPol1Z]} height={1.82} cam={cam.pos} hand="R" flip={gPol1Flip} off={[0, 0, 0.05]}>
              <Box s={[0.16, 0.035, 0.025]} c="#e8d068" p={[0.06, 0, 0]} o={0.8} />
            </RetroInHand>
          )}

          {/* Bantal 2 benar-benar diangkat tinggi-tinggi oleh tangan Polisi 1! */}
          {gPol1HoldPillow && (
            <RetroInHand p={gPol1} position={[gPol1X, gPol1Y, gPol1Z]} height={1.82} cam={cam.pos} hand="R" off={[0.06, 0.04, 0.08]} rot={[0.15, 0.2, 0.25]}>
              <Pillow p={[0, 0, 0]} />
            </RetroInHand>
          )}

          {/* Bantal 2 melayang terlempar ke udara saat Polisi 1 lompat kaget! */}
          {pilThrown && <Pillow p={pilFlyPos} r={[0.4 + pilFlyK * 3.8, 0.2 + pilFlyK * 2.1, -0.5 + pilFlyK * 2.6]} />}

          {pGeg >= 0.62 && (
            <RetroCard p={gPol3} position={[gPol3X, gPol3Y, -3.35]} height={1.72} card={{ ...cDayFace, flip: p3In < 0.96 }} />
          )}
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
  const heliX = lerp(-3.6, 2.2, e01(pBuru));
  const heliY = 11.4 + Math.sin(f * 0.22) * 0.65;
  return (
    <group position={[X_SKY, 0, 0]}>
      {[[-5, 16.5, -18, 2.8], [5.5, 15.2, -20, 3.2], [-2, 9.2, -16, 2.2]].map(([x, y, z, s], i) => (
        <group key={i} position={[x - pBuru * 3.8, y, z]} scale={[s, s * 0.55, s * 0.65]}>
          <P g={G.sph(1, 14, 10)} c="#fffaf4" o={1.1} cast={false} />
          <P g={G.sph(0.75, 12, 8)} c="#fffaf4" position={[0.9, -0.1, 0]} o={1.1} cast={false} />
          <P g={G.sph(0.7, 12, 8)} c="#fffaf4" position={[-0.85, -0.1, 0]} o={1.1} cast={false} />
        </group>
      ))}
      <PoliceHelicopter p={[heliX, heliY, -12.5]} rotY={0.24} s={0.82} f={f} />
    </group>
  );
};

const ActorsGubuk: React.FC<{ f: number; cam: Cam; act: boolean }> = ({ f, cam, act }) => {
  if (!act) return null;
  // Grup bergeser ke X_GUBUK: gunakan CARD (faceCam: false, yaw: 0) agar karakter tidak terputar edge-on!
  const cFace = CARD;
  const pRam = prog(f, "s11_ramen");
  const torn = pRam > 0.46;
  const noteOnTable = pRam > 0.56;
  const choiLeave = e01((pRam - 0.78) / 0.18);
  const leeEnter = e01((pRam - 0.56) / 0.22);
  const leeShock = e01((pRam - 0.74) / 0.12);
  const choiTalk = talkAt("s11_ramen", 1, f);

  const stir = Math.sin(f * 0.52);
  // Choi memasak (0..0.34) -> berjalan ke kalender & merobek pojoknya (0.34..0.52) -> balik tulis surat (0.52..0.78) -> kabur kiri!
  let choiX = -0.35;
  let choiZ = -3.85;
  let choiFlip = false;
  let choiEat: RetroParams = { ...CHOI_SAMAR, ...BASE_FRONT, ...life(f, 12), light: -1, expr: "senang" };

  if (pRam < 0.34) {
    choiEat = {
      ...CHOI_SAMAR, ...BASE_FRONT, ...life(f, 12), light: -1, expr: "senang",
      mouthOpen: 0.55 + 0.30 * Math.abs(stir),
      armR: [98 + stir * 18, 68 + stir * 14], armL: [-54, -22], headTilt: 9 * stir,
      bob: 10 * Math.abs(stir),
    };
  } else if (pRam < 0.52) {
    const goCal = e01((pRam - 0.34) / 0.08);
    const tearBack = e01((pRam - 0.46) / 0.06);
    choiX = lerp(-0.35, -1.12, goCal * (1 - tearBack));
    choiZ = lerp(-3.85, -4.45, goCal * (1 - tearBack));
    choiEat = {
      ...CHOI_SAMAR, ...BASE_FRONT, ...life(f, 12), light: -1, expr: "licik",
      armR: [142 + Math.sin(f * 0.9) * 10, 22], armL: [-126, -24], headTilt: -8,
    };
  } else if (pRam < 0.78) {
    choiEat = {
      ...CHOI_SAMAR, ...BASE_FRONT, ...life(f, 12), light: -1, expr: "licik",
      mouthOpen: choiTalk, armR: [84 + stir * 14, 44], armL: [-54, -22], headTilt: 6 * stir,
    };
  } else {
    choiX = lerp(-0.35, -2.65, choiLeave);
    choiFlip = true;
    choiEat = { ...CHOI_SAMAR, ...walkSide(phaseOf(Math.abs(choiX + 0.35), 1.78)), ...life(f, 12), light: -1, expr: "licik", pitch: 18 };
  }

  const leeX = lerp(2.25, 0.96, leeEnter);
  const leeY = 0.08 + Math.sin(Math.PI * leeShock) * 0.24;
  const pakLee: RetroParams = {
    ...PAK_LEE, ...(leeEnter > 0.02 && leeEnter < 0.96 ? walkSide(phaseOf(2.25 - leeX, 1.78)) : BASE_FRONT),
    ...life(f, 13), light: -1,
    expr: leeEnter > 0.72 ? "kaget" : "datar", sweat: leeEnter > 0.72,
    mouthOpen: leeEnter > 0.72 ? 0.85 : 0,
    armR: leeEnter > 0.72 ? [142 + Math.sin(f * 0.8) * 10, 42] : [22, 14],
    armL: leeEnter > 0.72 ? [-138 - Math.sin(f * 0.8) * 10, -40] : [-22, -14],
    squash: Math.sin(leeShock * Math.PI * 2) * 0.10,
    turn: -0.25,
  };

  return (
    <group position={[X_GUBUK, 0, 0]}>
      <Tex w={0.62} h={0.82} px={256} k={torn ? "ln3-kal-torn" : "ln3-kal-full"} draw={drawCalendar2012(torn)} p={[-1.22, 2.02, -4.90]} o={1.4} />
      <RamenPotStove p={[0.24, 0.88, -3.15]} f={f} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[-0.42, 0.89, -2.95]} r={[0, 0.25, 0]} o={1} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[-0.12, 0.89, -3.02]} r={[0, -0.18, 0]} o={1} />
      {noteOnTable && <Box s={[0.34, 0.02, 0.42]} c="#faf2dc" p={[-0.78, 0.88, -2.95]} r={[0, -0.12, 0]} o={0.9} />}
      <RetroCard p={choiEat} position={[choiX, 0.08, choiZ]} height={1.78} card={{ ...cFace, flip: choiFlip }} />
      {pRam < 0.34 && (
        <RetroInHand p={choiEat} position={[choiX, 0.08, choiZ]} height={1.78} cam={[choiX, cam.pos[1], cam.pos[2]]} hand="R" off={[0.02, 0.0, 0.06]} rot={[0, 0, -0.5]}>
          <Box s={[0.025, 0.34, 0.025]} c="#e0b068" p={[0, 0.1, 0]} o={0.8} />
        </RetroInHand>
      )}
      <RetroCard p={pakLee} position={[leeX, leeY, -3.45]} height={1.78} card={{ ...cFace, flip: leeEnter < 0.96 }} />
    </group>
  );
};

const ActorsAtap: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
  if (!act) return null;
  const cFace = CARD;
  const pAtap = prog(f, "s12_atap");
  const polIn = e01((pAtap - 0.04) / 0.26);
  const liftK = e01((pAtap - 0.34) / 0.20);
  const talk1 = talkAt("s12_atap", 1, f);

  const shake = liftK < 0.05 ? Math.sin(f * 1.45) * 0.065 : 0;
  const boxY = lerp(0.0, 1.72, liftK) + (liftK < 0.05 ? Math.abs(Math.sin(f * 1.2)) * 0.05 : 0);
  const boxRot = lerp(shake * 2.4, 0.28, liftK);

  const pAX = lerp(-1.95, -1.06, polIn);
  const pBX = lerp(1.95, 1.06, polIn);
  const polA: RetroParams = {
    ...POL1, ...(polIn < 0.96 ? walkSide(phaseOf(pAX + 1.95, 1.82)) : BASE_FRONT),
    ...life(f, 14), light: -1,
    expr: "marah", mouthOpen: talk1, turn: 0.3,
    armR: liftK > 0.3 ? [98, 16] : [54, 24], armL: [-28, -12],
  };
  const polB: RetroParams = {
    ...POL2, ...(polIn < 0.96 ? walkSide(phaseOf(1.95 - pBX, 1.80)) : BASE_FRONT),
    ...life(f, 15), light: -1,
    expr: "marah", turn: -0.3,
    armL: liftK > 0.3 ? [-98, -16] : [-54, -24], armR: [24, 14],
  };
  const handsUp = e01((pAtap - 0.44) / 0.16);
  const choiCaught: RetroParams = {
    ...CHOI_SAMAR, ...BASE_FRONT, ...life(f, 16), light: -1,
    expr: "meringis", sweat: true, mouthOpen: handsUp > 0.3 ? 0.65 : 0.1,
    armR: [lerp(28, 156, handsUp), 12], armL: [lerp(-28, -156, handsUp), -12],
    squash: lerp(0.16, 0, handsUp),
    bob: Math.sin(Math.PI * handsUp) * 14,
  };

  return (
    <group position={[X_ATAP, 0, 0]}>
      <PoliceHelicopter p={[lerp(3.2, -1.4, e01(pAtap)), 5.3 + Math.sin(f * 0.18) * 0.3, -15]} rotY={-0.38} s={0.82} f={f} />
      <CardboardBox p={[-0.05 + shake, boxY, -4.2]} s={[1.05, 0.85, 0.95]} r={boxRot} />
      {liftK > 0.18 && <RetroCard p={choiCaught} position={[-0.05, 0, -4.2]} height={1.72} card={cFace} />}
      <RetroCard p={polA} position={[pAX, 0, -3.55]} height={1.82} card={cFace} />
      <RetroCard p={polB} position={[pBX, 0, -3.55]} height={1.80} card={{ ...cFace, flip: polIn < 0.96 }} />
    </group>
  );
};

const ActorsSel11: React.FC<{ f: number; cam: Cam; act: boolean }> = ({ f, cam, act }) => {
  if (!act) return null;
  const cFace = CARD;
  const sip = (seed: number) => Math.max(0, Math.sin(f * 0.24 + seed));
  const jitter = (seed: number) => Math.sin(f * 1.15 + seed) * 3.5;
  const choiPasrah: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(f, 17), light: -1, expr: "sedih", headTilt: -7 + Math.sin(f * 0.11) * 6, armR: [12, 8], armL: [-12, -8] };
  const p1Awake: RetroParams = { ...POL1, ...BASE_FRONT, expr: "kaget", sweat: true, headTilt: jitter(0), armR: [76 + sip(0) * 46, 48 + sip(0) * 38], armL: [-42, -24], light: -1 };
  const p2Awake: RetroParams = { ...POL2, ...BASE_FRONT, expr: "kaget", sweat: true, headTilt: jitter(2), armR: [74 + sip(2.1) * 46, 46 + sip(2.1) * 38], armL: [-40, -22], light: -1 };
  const p3Awake: RetroParams = { ...POL3, ...BASE_FRONT, expr: "marah", sweat: true, headTilt: jitter(4), armR: [74 + sip(4.2) * 46, 46 + sip(4.2) * 38], armL: [-40, -22], light: -1 };
  return (
    <group position={[X_SEL11, 0, 0]}>
      <RetroCard p={choiPasrah} position={[0, 0.72, -4.96]} height={1.66} card={CARD} />
      <RetroCard p={p1Awake} position={[-1.08, 0.18, -2.65]} height={1.68} card={cFace} />
      <RetroCard p={p2Awake} position={[0.0, 0.18, -2.65]} height={1.66} card={cFace} />
      <RetroCard p={p3Awake} position={[1.08, 0.18, -2.65]} height={1.64} card={cFace} />
      {/* Gelas kopi yang benar-benar diangkat & diseruput bergantian oleh polisi! */}
      <RetroInHand p={p1Awake} position={[-1.08, 0.18, -2.65]} height={1.68} cam={[-1.08, cam.pos[1], cam.pos[2]]} hand="R" off={[0, 0.02, 0.06]}>
        <Mug p={[0, -0.04, 0]} />
      </RetroInHand>
      <RetroInHand p={p2Awake} position={[0.0, 0.18, -2.65]} height={1.66} cam={[0.0, cam.pos[1], cam.pos[2]]} hand="R" off={[0, 0.02, 0.06]}>
        <Mug p={[0, -0.04, 0]} />
      </RetroInHand>
    </group>
  );
};

/* ================================================================== */
/* KAMERA MULTI-POV & DOUBLE-SMOOTHED (pos + look terpisah, roll=0!)  */
/* ================================================================== */
const atScene = (k: string, frac: number) => {
  const s = SCENES[k];
  return Math.round(s.from + (s.to - s.from) * frac);
};

// [frame, posX, posY, posZ, lookX, lookY, lookZ, fov]
type CamKey = [number, number, number, number, number, number, number, number];
const buildCamKeys = (): CamKey[] => [
  // s01_hook: low-angle tracking Polisi 1 bawa nampan -> menukik close-up lubang 15 CM -> intip wajah licik Choi!
  [0,                           1.38,         1.10, 2.24,   0.18, 0.82, -1.88, 56],
  [atScene("s01_hook", 0.30),   0.46,         0.86, 1.56,  -0.78, 0.54, -1.96, 56],
  [atScene("s01_hook", 0.60),  -0.18,         0.56, 0.86,  -0.98, 0.34, -2.08, 50],
  [atScene("s01_hook", 0.86),  -0.76,         0.68, 0.96,  -1.00, 0.44, -2.38, 52],

  // s02_profil: dolly lurus masuk Sel 04 -> LOW-ANGLE HERO kiri ranjang -> ARCING ORBIT 45° melingkar ke kanan!
  [atScene("s02_profil", 0.14), -1.42,        0.92, 0.64,  -0.78, 1.06, -3.55, 58],
  [atScene("s02_profil", 0.52), -0.68,        1.48, 0.18,  -0.75, 1.16, -3.55, 54],
  [atScene("s02_profil", 0.88),  0.34,        1.24, 0.54,  -0.80, 1.10, -3.55, 56],

  // s03_salep: OTS dekat Choi menggaruk -> mundur lebar kawal Polisi 1 dari koridor -> menukik close-up celah 15 CM!
  [atScene("s03_salep", 0.10),  -0.68,        1.26, 1.18,  -1.10, 1.02, -2.65, 54],
  [atScene("s03_salep", 0.30),   1.48,        1.32, 2.28,  -0.38, 0.94, -2.05, 58],
  [atScene("s03_salep", 0.56),   0.04,        0.56, 0.84,  -0.96, 0.34, -2.08, 50],
  [atScene("s03_salep", 0.90),   0.78,        1.30, 2.08,  -0.35, 1.04, -2.25, 58],

  // s04_tidur: speed-glide koridor -> CRANE-UP tinggi overview Pos Jaga -> menukik menyapu (dolly-pan) 3 polisi tidur!
  [atScene("s04_tidur", 0.10),   2.35,        1.56, 2.42,   2.45, 1.32, -3.80, 60],
  [atScene("s04_tidur", 0.34),   X_JAGA,      2.32, 2.05,   X_JAGA, 1.05, -3.85, 60],
  [atScene("s04_tidur", 0.58),   4.85,        1.38, 0.92,   5.15, 1.18, -4.10, 52],
  [atScene("s04_tidur", 0.82),   7.05,        1.42, 0.96,   6.85, 1.18, -4.10, 52],
  [atScene("s04_tidur", 0.98),   2.10,        1.48, 2.14,   1.05, 1.20, -3.80, 60],

  // s05_umpan: active tracking Choi gotong bantal -> zoom bahu berkilau salep -> MACRO CLOSE-UP LUBANG 15 CM (bersih bebas tiang)!
  [atScene("s05_umpan", 0.12),  -0.68,        1.38, 0.96,  -1.12, 0.96, -3.95, 58],
  [atScene("s05_umpan", 0.34),  -1.35,        1.22, 0.45,  -1.25, 0.92, -4.05, 54],
  [atScene("s05_umpan", 0.58),  -0.28,        1.28, -0.05, -0.35, 1.08, -3.55, 50],
  [atScene("s05_umpan", 0.80),   0.42,        0.82, 0.35,   0.95, 0.54, -3.05, 54],
  [atScene("s05_umpan", 0.96),   0.48,        0.48, -1.18,  1.45, 0.30, -3.05, 48],

  // s06_merayap & s07_lolos: TAHAN CLOSE-UP LUBANG -> ORBIT MUNDUR KE SAMPING KORIDOR setinggi ubin -> PUSH-IN NYANGKUT -> WHIP-TRACK POP!
  [atScene("s06_merayap", 0.18), 0.72,        0.48, -0.82,  1.45, 0.30, -3.05, 48],
  [atScene("s06_merayap", 0.52), 2.18,        0.54, 0.48,   1.48, 0.42, -3.05, 54],
  [atScene("s06_merayap", 0.92), 1.56,        0.64, 1.42,   1.48, 0.52, -3.05, 58],
  [atScene("s07_lolos", 0.24),   1.32,        0.50, 0.42,   1.38, 0.34, -3.05, 48],
  [atScene("s07_lolos", 0.56),   2.32,        0.62, 1.18,   1.92, 0.48, -3.05, 56],
  [atScene("s07_lolos", 0.94),   3.05,        1.08, 1.82,   2.78, 0.86, -2.85, 58],

  // s08_jinjit: STEALTH LOW-ANGLE PARALLAX (polisi tidur foreground, Choi jinjit) -> CRANE-UP kusen -> PUSH-IN LOMPAT BULAN!
  [atScene("s08_jinjit", 0.10),  3.65,        1.18, 1.98,   4.65, 1.12, -3.25, 60],
  [atScene("s08_jinjit", 0.34),  5.45,        1.12, 1.25,   6.05, 1.16, -3.15, 54],
  [atScene("s08_jinjit", 0.56),  7.25,        1.32, 1.20,   7.95, 1.28, -4.25, 56],
  [atScene("s08_jinjit", 0.74),  7.85,        1.76, 0.12,   X_WIN, 1.72, -5.55, 54],
  [atScene("s08_jinjit", 0.96),  X_WIN,       1.92, -1.28,  X_WIN, 1.90, -6.40, 52],

  // s09_geger: OTS geser pintu 3D buka -> FAST DOLLY-THROUGH ke kasur -> SNAP ZOOM-PUNCH KAGET -> WHIP-PULLBACK 2 polisi!
  [atScene("s09_geger", 0.04),   2.15,        1.48, 2.24,   0.45,  1.22, -2.45, 60],
  [atScene("s09_geger", 0.15),   0.64,        1.28, 1.88,  -0.68,  1.12, -2.10, 56],
  [atScene("s09_geger", 0.30),  -0.55,        1.36, 0.82,  -1.52,  1.00, -4.15, 58],
  [atScene("s09_geger", 0.51),  -1.08,        1.32, 0.32,  -1.24,  1.24, -3.70, 54],
  [atScene("s09_geger", 0.60),  -1.12,        1.36, -0.32, -1.18,  1.38, -3.55, 46],
  [atScene("s09_geger", 0.94),  -0.68,        1.34, 0.78,  -0.76,  1.16, -3.55, 58],

  // s10_buru: AERIAL DRONE SWEEP tinggi dari kiri bukit pinus menukik melintasi helikopter polisi!
  [atScene("s10_buru", 0.10),   X_SKY - 3.6, 14.2,  3.80,   X_SKY - 1.2, 11.2, -12.5, 60],
  [atScene("s10_buru", 0.52),   X_SKY - 0.2, 12.0,  0.80,   X_SKY - 0.2, 11.4, -12.5, 54],
  [atScene("s10_buru", 0.92),   X_SKY + 3.0, 10.6, -1.20,   X_SKY + 1.0, 11.2, -12.5, 50],

  // s11_ramen: CLOSE-UP panci ramen -> GESER NAIK ke kalender SEPT 2012 -> PULL-BACK & PAN KANAN Pak Lee kaget!
  [atScene("s11_ramen", 0.10),  X_GUBUK + 0.15, 1.48, -0.28, X_GUBUK - 0.10, 1.24, -3.55, 48],
  [atScene("s11_ramen", 0.36),  X_GUBUK - 1.10, 1.66, -0.18, X_GUBUK - 1.12, 1.64, -4.65, 48],
  [atScene("s11_ramen", 0.54),  X_GUBUK - 0.52, 1.44,  0.48, X_GUBUK - 0.38, 1.26, -3.65, 54],
  [atScene("s11_ramen", 0.92),  X_GUBUK + 0.38, 1.42,  1.24, X_GUBUK + 0.26, 1.24, -3.65, 58],

  // s12_atap: CRANE DROP dari ketinggian helikopter -> MENUKIK TEGANG ke kardus bergetar -> HEROIC LOW-ANGLE REVEAL!
  [atScene("s12_atap", 0.08),   X_ATAP - 1.35, 3.15, 3.35,   X_ATAP, 1.05, -4.20, 58],
  [atScene("s12_atap", 0.32),   X_ATAP + 0.22, 0.92, -0.08,  X_ATAP - 0.05, 0.68, -4.20, 46],
  [atScene("s12_atap", 0.54),   X_ATAP - 0.48, 1.06, 1.62,   X_ATAP, 1.32, -4.20, 58],
  [atScene("s12_atap", 0.94),   X_ATAP + 0.48, 1.42, 1.82,   X_ATAP, 1.28, -4.20, 56],

  // s13_epilog: EXTREME CLOSE-UP Choi 11 CM -> FAST PULL-BACK -> PANNING KOMEDI 3 polisi melotot -> FINALE WIDE!
  [atScene("s13_epilog", 0.08), X_SEL11,       1.72, -1.92,  X_SEL11, 1.66, -4.90, 44],
  [atScene("s13_epilog", 0.34), X_SEL11,       1.42,  1.88,  X_SEL11, 1.28, -4.50, 56],
  [atScene("s13_epilog", 0.56), X_SEL11 - 0.82, 1.34, 0.96,  X_SEL11 - 0.62, 1.18, -2.65, 52],
  [atScene("s13_epilog", 0.78), X_SEL11 + 0.82, 1.34, 0.96,  X_SEL11 + 0.62, 1.18, -2.65, 52],
  [atScene("s13_epilog", 0.95), X_SEL11,       1.40,  2.36,  X_SEL11, 1.26, -4.50, 56],
  [LUBANG_NASI_FRAMES,          X_SEL11,       1.38,  2.26,  X_SEL11, 1.26, -4.50, 56],
];
const CAM_KEYS = buildCamKeys();

const kAtRaw = (f: number): number[] => {
  if (f <= CAM_KEYS[0][0]) return CAM_KEYS[0].slice(1);
  for (let i = 0; i < CAM_KEYS.length - 1; i++) {
    const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
    if (f <= b[0]) {
      const k = e01((f - a[0]) / Math.max(1, b[0] - a[0]));
      return [1, 2, 3, 4, 5, 6, 7].map((j) => lerp(a[j], b[j], k));
    }
  }
  return CAM_KEYS[CAM_KEYS.length - 1].slice(1);
};

// Double-smoothed freestyle cinema camera + Steadicam breathing organik + tension/shock tremor (roll TETAP 0!)
export const kamLubangNasi = (f: number): Cam => {
  const rr = 7;
  const acc = [0, 0, 0, 0, 0, 0, 0];
  let wSum = 0;
  for (let d = -rr; d <= rr; d++) {
    const w = rr + 1 - Math.abs(d);
    const c = kAtRaw(Math.max(0, Math.min(LUBANG_NASI_FRAMES - 1, f + d)));
    for (let j = 0; j < 7; j++) acc[j] += c[j] * w;
    wSum += w;
  }
  let [px, py, pz, lx, ly, lz, fov] = acc.map((v) => v / wSum);

  // Subtle Steadicam breathing organik (kamera selalu hidup, tidak pernah mati seperti tripod!)
  const bx = Math.sin(f * 0.085) * 0.028;
  const by = Math.cos(f * 0.115) * 0.022;
  px += bx;
  py += by;
  lx += bx * 0.35;
  ly += by * 0.35;

  // Getaran ketegangan halus saat pinggul Choi nyangkut di lubang 15 CM (roll TETAP 0!)
  const stStart = atScene("s07_lolos", 0.08);
  const stEnd = atScene("s07_lolos", 0.44);
  if (f >= stStart && f <= stEnd) {
    const u = (f - stStart) / Math.max(1, stEnd - stStart);
    const amp = Math.sin(Math.PI * u) * 0.036;
    const sx = Math.sin(f * 2.3) * amp;
    const sy = Math.cos(f * 2.9) * amp * 0.8;
    px += sx;
    py += sy;
    lx += sx * 0.6;
    ly += sy * 0.6;
  }

  // Getaran kaget dramatis teredam (tepat saat Polisi 1 melompat kaget menemukan bantal; roll TETAP 0!)
  const shStart = atScene("s09_geger", 0.57);
  const shEnd = atScene("s09_geger", 0.72);
  if (f >= shStart && f <= shEnd) {
    const u = (f - shStart) / Math.max(1, shEnd - shStart);
    const amp = Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u) * 0.072;
    const sx = Math.sin(f * 2.7) * amp;
    const sy = Math.cos(f * 3.3) * amp * 0.85;
    px += sx;
    py += sy;
    lx += sx * 0.7;
    ly += sy * 0.7;
  }

  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll: 0 };
};

/* Opacity dinding/pintu depan Sel 04 yang melt/dissolve halus saat kamera masuk-keluar sel (NOL POP!) */
const smoothRamp = (f: number, a: number, b: number) => e01((f - a) / Math.max(1, b - a));
const computeFrontWallOpacity = (f: number): number => {
  // 1) s01_hook -> s02_profil: melt 1 -> 0 saat dolly lurus masuk ke dalam Sel 04
  const fadeOut1 = smoothRamp(f, atScene("s01_hook", 0.88), atScene("s02_profil", 0.12));
  // 2) s02_profil -> s03_salep: muncul halus 0 -> 1 saat dolly mundur kembali ke koridor
  const fadeIn1 = smoothRamp(f, atScene("s02_profil", 0.86), atScene("s03_salep", 0.12));
  // 3) s04_tidur -> s05_umpan: melt 1 -> 0 saat glide koridor masuk ke dalam Sel 04
  const fadeOut2 = smoothRamp(f, atScene("s04_tidur", 0.94), atScene("s05_umpan", 0.10));
  // 4) s08_jinjit: pulih diam-diam 0 -> 1 saat kamera sudah jauh di Pos Jaga
  const fadeIn2 = smoothRamp(f, atScene("s08_jinjit", 0.18), atScene("s08_jinjit", 0.36));
  // 5) s09_geger: pintu 3D digeser buka dulu -> dinding samping melt halus 1 -> 0 tepat saat lensa masuk lewat pintu terbuka!
  const fadeOut3 = smoothRamp(f, atScene("s09_geger", 0.21), atScene("s09_geger", 0.30));

  if (f < atScene("s02_profil", 0.50)) return 1 - fadeOut1;
  if (f < atScene("s04_tidur", 0.50)) return fadeIn1;
  if (f < atScene("s08_jinjit", 0.10)) return 1 - fadeOut2;
  if (f < atScene("s09_geger", 0.18)) return fadeIn2;
  if (f < SCENES.s10_buru.from) return 1 - fadeOut3;
  return 1;
};

/* Overlay garis kecepatan komik + semburan "?!" saat Polisi 1 melompat kaget (SVG murni!) */
const ShockBurstOverlay: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0.01) return null;
  const pop = Math.min(1, k * 4.5);
  const fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
  const op = Math.max(0, Math.min(1, pop * fade));
  const sc = 0.65 + 0.42 * Math.sin(Math.min(1, k * 3.2) * Math.PI * 0.65);
  const rays = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: op }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        {/* Garis aksi dramatis dari tepi layar (manga/komik shock lines!) */}
        <g transform="translate(540, 820)">
          {rays.map((deg, idx) => (
            <polygon
              key={idx}
              points="-18,-960 18,-960 4,-470 -4,-470"
              fill={idx % 2 === 0 ? "rgba(255,244,180,0.48)" : "rgba(255,82,52,0.36)"}
              transform={`rotate(${deg + k * 8})`}
            />
          ))}
        </g>
        {/* Ledakan tanda "?!" di atas kepala Polisi 1 */}
        <g transform={`translate(540, 440) scale(${sc.toFixed(3)})`}>
          <polygon
            points="0,-128 32,-68 98,-96 68,-34 134,-12 72,26 106,86 38,62 12,126 -24,66 -92,94 -64,30 -132,4 -68,-30 -96,-94 -30,-66"
            fill="#ffe238"
            stroke="#1a120c"
            strokeWidth="12"
            strokeLinejoin="round"
          />
          <text
            x="0"
            y="26"
            textAnchor="middle"
            fontFamily="Inter, Arial Black, sans-serif"
            fontWeight="900"
            fontSize="112"
            fill="#e01e14"
            stroke="#1a120c"
            strokeWidth="10"
            paintOrder="stroke"
          >
            ?!
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/* ================================================================== */
/* KOMPONEN DUNIA UTAMA v4 (CEPAT 1.28x + DISSOLVE MULUS + NAMPAN HALUS) */
/* ================================================================== */
export const KompleksLubangNasi: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cam = kamLubangNasi(f);
  const cx = cam.pos[0];

  const inDaegu = cx < 13.5;
  const isMorningDaegu = inDaegu && f >= SCENES.s09_geger.from - 8;
  const isDayOutdoor = (cx > 14 && cx < 30) || (cx > 42 && cx < 56);
  const isGubuk = cx >= 30 && cx <= 42;
  const isSel11 = cx > 55;

  const pGegMain = prog(f, "s09_geger");
  const frontDoorOpen =
    f >= SCENES.s09_geger.from && f < SCENES.s10_buru.from
      ? e01((pGegMain - 0.10) / 0.13)
      : 0;
  const frontWallOpacity = computeFrontWallOpacity(f);

  const showZzz = (inScene(f, "s04_tidur", -20, -4) && cx > 5.45 && cx < 6.8) || (inScene(f, "s08_jinjit", -20, -4) && cx > 5.45 && cx < 6.8);
  const showStop = f >= SCENES.s06_merayap.from + 8 && f <= SCENES.s07_lolos.to - 4;
  const stopFrac = clamp01((f - (SCENES.s06_merayap.from + 8)) / Math.max(1, (SCENES.s07_lolos.to - 12) - (SCENES.s06_merayap.from + 8)));
  const stopSec = Math.round(stopFrac * 34);
  const showChase = inScene(f, "s10_buru", -10, -4);
  const chaseDay = Math.min(6, Math.floor(prog(f, "s10_buru") * 6) + 1);
  const noteOp = inScene(f, "s11_ramen") ? e01((prog(f, "s11_ramen") - 0.56) / 0.12) : 0;
  const shockBurstK =
    inScene(f, "s09_geger") && pGegMain >= 0.57 && pGegMain <= 0.77
      ? clamp01((pGegMain - 0.57) / 0.20)
      : 0;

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

        {inDaegu && !isMorningDaegu && (
          <>
            <pointLight position={[-1.0, 2.95, -3.2]} intensity={3.2} distance={10} decay={1.3} color="#ffc272" />
            <pointLight position={[-1.7, 2.45, -4.5]} intensity={2.4} distance={8} decay={1.4} color="#6aa0ff" />
            <pointLight position={[2.3, 2.95, -3.1]} intensity={2.8} distance={9} decay={1.3} color="#ffd088" />
            <pointLight position={[4.5, 1.9, -2.8]} intensity={3.2} distance={9} decay={1.3} color="#ffbf68" />
            <pointLight position={[6.0, 2.2, -4.3]} intensity={2.0} distance={7} decay={1.4} color="#58ff8a" />
            <pointLight position={[8.3, 2.2, -4.5]} intensity={2.8} distance={9} decay={1.4} color="#82b0ff" />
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
            <pointLight position={[X_GUBUK + 0.24, 1.2, -2.9]} intensity={1.8} distance={5} decay={1.5} color="#58c8ff" />
          </>
        )}
        {isSel11 && <pointLight position={[X_SEL11, 3.3, -2.5]} intensity={3.8} distance={12} decay={1.2} color="#f4faff" />}

        <BlenderWorldMesh frontWallOpacity={frontWallOpacity} frontDoorOpen={frontDoorOpen} hideMiryangHills={cx > 30} />

        <ActorsDaegu f={f} cam={cam} act={inDaegu} />
        <ActorsMiryangSky f={f} act={cx > 12 && cx < 32} />
        <ActorsGubuk f={f} cam={cam} act={isGubuk} />
        <ActorsAtap f={f} act={cx > 41 && cx < 57} />
        <ActorsSel11 f={f} cam={cam} act={isSel11} />

        <CinePost look={{ exposure: 1.05, env: 0.22, ao: 1.15, aoRadius: 0.85, bloom: 0.42 }} />
      </ThreeCanvas>

      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 50% 35%, rgba(255,220,170,0.07), rgba(20,24,40,0.20))", mixBlendMode: "soft-light", pointerEvents: "none" }} />
      {showZzz && <ZzzOverlay phase={f} />}
      {showStop && <StopwatchHud sec={stopSec} highlight={stopSec >= 34} />}
      {showChase && <ChaseHud day={chaseDay} />}
      <ApologyNoteHud opacity={noteOp} />
      <ShockBurstOverlay k={shockBurstK} />
    </AbsoluteFill>
  );
};
