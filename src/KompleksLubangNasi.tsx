/* ================================================================== */
/* KOMPLEKS SATU-SHOT: "KABUR LEWAT LUBANG 15 CM" (Choi Gap-bok 2012) */
/* Satu dunia 3D terhubung tanpa cut (roll=0, gaya Retro res=2):      */
/* Sel 04 (0) -> Cutaway 15 CM (9) -> Pos Jaga 05:00 (18) ->          */
/* Sel Pagi Sirine (27) -> Langit Miryang (37, y=11.5) ->             */
/* Gubuk Ramen Pak Lee (47) -> Atap Kardus (57) -> Sel 11 CM (67).    */
/* Semua gerak kamera, lip-sync & aksi tokoh sinkron otomatis dengan  */
/* src/lubang_nasi_timing.json.                                       */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { G, ToonRes } from "./three/toon";
import { Rig, Cam } from "./cinemaKit";
import { CinePost } from "./cinePost";
import { RetroSky } from "./three/RetroSky";
import { retroMat } from "./three/retroMat";
import { RetroParams } from "./three/drawRetro";
import { P, Box, Tex, sweep, grain, RetroCard, RetroInHand, DeskLamp, PaperStack, Mug, Chair, PendantLamp } from "./UjiGayaRetro";
import { CardboardBox, Sign, drawPlanks } from "./three/retroProps";
import { BASE_FRONT, BASE_SIDE, life, walkSide, phaseOf } from "./three/retroMotion";
import { CARD, drawConcrete, DF } from "./PratinjauKotak";
import { CHOI, CHOI_SAMAR, POL1, POL2, POL3, PAK_LEE } from "./CastLubangNasi";
import {
  Vec3,
  drawCellWall,
  drawTileFloor,
  drawClock5,
  drawCctvScreen,
  drawCalendar2012,
  OintmentTube,
  CellCot,
  CellDoorWithSlot,
  ShortsProp,
  PoliceHelicopter,
  RamenPotStove,
  WaterDispenser,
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

/* Koordinat X tiap lokasi dalam satu dunia 3D terhubung */
const X_SEL = 0;
const X_CUT = 9.2;
const X_JAGA = 18.4;
const X_GEGER = 27.6;
const X_SKY = 37.5;
const X_GUBUK = 47.5;
const X_ATAP = 57.5;
const X_SEL11 = 67.5;

/* ================================================================== */
/* ZONA 1 (X=0): SEL 04 DAEGU — HOOK, YOGA, MINTA SALEP, UMPAN & OLES */
/* ================================================================== */
const ZoneSelFront: React.FC<{ f: number; cam: Cam; act: boolean; lit: boolean }> = ({ f, cam, act, lit }) => {
  const cCard = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0" };
  const sHook = inScene(f, "s01_hook", 0, 4);
  const sProf = inScene(f, "s02_profil", 2, 4);
  const sSalep = inScene(f, "s03_salep", 2, 10);
  const sUmpan = inScene(f, "s05_umpan", 12, 12);

  const pHook = prog(f, "s01_hook");
  const pProf = prog(f, "s02_profil");
  const pSalep = prog(f, "s03_salep");
  const pUmpan = prog(f, "s05_umpan");

  // Pintu depan tampil saat Hook & Minta Salep; disembunyikan saat kamera masuk ke dalam sel (Yoga & Umpan)
  const showDoor = !sProf && !sUmpan && cam.pos[2] > 0.72;

  // Progres bantal & selimut di ranjang (terlihat disusun satu per satu di s05_umpan!)
  const pil1 = sUmpan ? e01((pUmpan - 0.05) / 0.18) : f >= SCENES.s05_umpan.to ? 1 : 0;
  const pil2 = sUmpan ? e01((pUmpan - 0.22) / 0.18) : f >= SCENES.s05_umpan.to ? 1 : 0;
  const blanketCover = sUmpan ? e01((pUmpan - 0.40) / 0.18) : f >= SCENES.s05_umpan.to ? 1 : 0;

  // --- Pose 1: Hook (Choi menyembul tengkurap dari lubang 15 CM!)
  const wiggle = Math.sin(f * 0.25);
  const choiHook: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 1), light: -1,
    expr: "licik", headTilt: wiggle * 8,
    armR: [128 + wiggle * 16, 46], armL: [-128 + wiggle * 16, -46],
    squash: 0,
  };

  // --- Pose 2: Yoga (3 gerakan peregangan lentur!)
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

  // --- Pose 3: Minta Salep (garuk -> Polisi 1 jalan mendekat -> serah tube -> Choi senyum licik)
  const polWalkIn = e01((pSalep - 0.18) / 0.26);
  const polWalkOut = e01((pSalep - 0.80) / 0.18);
  const polX = lerp(2.45, 0.98, polWalkIn) + lerp(0, 1.55, polWalkOut);
  const polMoving = (pSalep > 0.18 && pSalep < 0.44) || pSalep > 0.80;
  const polTalk = talkAt("s03_salep", 2, f);
  const choiTalk = talkAt("s03_salep", 1, f);
  const handoff = e01((pSalep - 0.50) / 0.22); // 0 = di tangan polisi, 1 = sudah di tangan Choi
  const scratch = Math.sin(f * 0.65);

  const choiSalep: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 3), light: -1,
    expr: handoff > 0.8 ? "licik" : "meringis",
    mouthOpen: choiTalk,
    headTilt: handoff > 0.8 ? 8 : -8 + scratch * 5,
    armR: handoff > 0.35 ? [92, 42] : [64 + scratch * 18, 92 + scratch * 14],
    armL: [-34, -18],
    turn: 0.22,
  };
  const polSalep: RetroParams = {
    ...POL1,
    ...(polMoving ? walkSide(phaseOf(Math.abs(polX - 2.45), 1.82)) : BASE_SIDE),
    ...life(f, 4), light: -1,
    expr: "datar",
    mouthOpen: polTalk,
    pitch: !polMoving && handoff < 0.85 ? 18 : 6,
    armR: !polMoving && handoff < 0.85 ? [116, 26] : [38, 22],
  };

  // --- Pose 4: Umpan Bantal & Oles Salep
  const smearing = pUmpan >= 0.56;
  const smearCycle = Math.sin(f * 0.55);
  const choiUmpanX = lerp(-0.18, 0.58, e01((pUmpan - 0.46) / 0.16));
  const choiUmpan: RetroParams = {
    ...CHOI, ...BASE_FRONT, ...life(f, 5), light: -1,
    expr: smearing ? "licik" : "senang",
    headTilt: smearing ? 10 * smearCycle : -8,
    armR: smearing ? [118 + 20 * smearCycle, 88 - 18 * smearCycle] : [88, 36 + 24 * Math.sin(f * 0.35)],
    armL: smearing ? [-72 - 16 * smearCycle, -52] : [-58, -28],
    turn: smearing ? -0.1 : -0.32,
  };

  const tubePosX = lerp(0.52, -0.05, handoff);
  const tubePosY = 0.26 + Math.sin(Math.PI * handoff) * 0.05;
  const tubePosZ = lerp(-1.92, -2.65, handoff);

  return (
    <group position={[X_SEL, 0, 0]}>
      <Tex w={7.6} h={6.8} px={512} k="ln-sel-fl" draw={drawTileFloor} p={[0, 0, -2.5]} r={[-Math.PI / 2, 0, 0]} rep={[3, 3]} />
      <Tex w={7.6} h={3.6} px={512} k="ln-sel-bk" draw={drawCellWall} p={[0, 1.8, -5.2]} />
      <Tex w={6.8} h={3.6} px={512} k="ln-sel-l" draw={drawCellWall} p={[-3.4, 1.8, -2.5]} r={[0, Math.PI / 2, 0]} />
      <Tex w={6.8} h={3.6} px={512} k="ln-sel-r" draw={drawCellWall} p={[3.4, 1.8, -2.5]} r={[0, -Math.PI / 2, 0]} />
      <Box s={[7.8, 0.14, 7.0]} c="#4c5460" p={[0, 3.6, -2.5]} />
      {/* jendela berjeruji cahaya bulan biru */}
      <group position={[-1.15, 2.55, -5.14]}>
        <Box s={[1.0, 0.68, 0.08]} m={retroMat({ color: "#3a5a9a", emissive: "#4a78c8", ei: 1.25 })} o={1.4} cast={false} />
        {[-0.28, 0, 0.28].map((x) => <Box key={x} s={[0.04, 0.68, 0.12]} c="#22262e" p={[x, 0, 0.03]} />)}
      </group>
      <Sign p={[0.9, 2.62, -5.14]} w={1.65} h={0.38} txt="SEL 04 · DAEGU" font="bold 50px Georgia" bg="#1e2d44" fg="#f2d888" />
      <group position={[2.25, 0, -4.5]}>
        <P g={G.cyl(0.24, 0.18, 0.44, 14)} c="#b8c0c8" position={[0, 0.22, 0]} />
        <Box s={[0.42, 0.48, 0.22]} c="#c4ccd4" p={[0, 0.62, -0.18]} />
      </group>
      <P g={G.cyl(0.18, 0.14, 0.30, 14)} c="#4a74a8" position={[1.45, 0.15, -4.6]} />
      <CellCot p={[-1.25, 0, -4.35]} pil1={pil1} pil2={pil2} blanketCover={blanketCover} />
      <PendantLamp p={[0, 3.15, -3.2]} on={0} />
      {showDoor && <CellDoorWithSlot p={[0, 0, -2.4]} slotH={0.28} slotLabel="15 CM" bars={true} openFlap={true} />}

      {act && sHook && (
        <>
          <group position={[0, -0.44 + Math.sin(pHook * Math.PI) * 0.04, -2.28 + pHook * 0.14]} rotation={[-0.45, 0, 0]}>
            <RetroCard p={choiHook} position={[0, 0, 0]} height={1.08} card={cCard} />
          </group>
          <OintmentTube p={[-0.65, 0.02, -2.05]} r={[Math.PI / 2, 0.3, 0.8]} s={1.35} />
          {[[-0.24, 0.32, -2.02], [0.24, 0.30, -2.02], [0.02, 0.40, -2.02]].map((q, i) => (
            <P key={i} g={G.sph(0.032 + 0.008 * Math.sin(f * 0.35 + i), 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#a8f8ff", ei: 0.95 })} position={q as Vec3} o={false} cast={false} />
          ))}
        </>
      )}

      {act && sProf && (
        <RetroCard p={choiYoga} position={[0.25, 0, -3.6]} height={1.78} card={cCard} />
      )}

      {act && sSalep && (
        <>
          <RetroCard p={choiSalep} position={[-0.25, 0, -3.25]} height={1.72} card={cCard} />
          <RetroCard p={polSalep} position={[polX, 0, -1.85]} height={1.82} card={{ ...cCard, flip: polWalkOut < 0.05 }} />
          {handoff < 0.15 ? (
            <RetroInHand p={polSalep} position={[polX, 0, -1.85]} height={1.82} cam={cam.pos} hand="R" flip off={[-0.06, -0.02, 0.06]} rot={[0, 0, 1.05]}>
              <OintmentTube s={1.5} />
            </RetroInHand>
          ) : handoff < 0.88 ? (
            <OintmentTube p={[tubePosX, tubePosY, tubePosZ]} r={[0, 0, 1.2 + handoff * 0.6]} s={1.5} />
          ) : (
            <RetroInHand p={choiSalep} position={[-0.25, 0, -3.25]} height={1.72} cam={cam.pos} hand="R" off={[0.02, 0.02, 0.06]} rot={[0, 0, 0.4]}>
              <OintmentTube s={1.4} />
            </RetroInHand>
          )}
        </>
      )}

      {act && sUmpan && (
        <>
          <RetroCard p={choiUmpan} position={[choiUmpanX, 0, -3.6]} height={1.76} card={cCard} />
          {smearing && (
            <>
              <RetroInHand p={choiUmpan} position={[choiUmpanX, 0, -3.6]} height={1.76} cam={cam.pos} hand="R" off={[0, 0.02, 0.06]} rot={[0, 0, 2.3]}>
                <OintmentTube s={1.45} />
              </RetroInHand>
              {[[choiUmpanX - 0.18, 1.02, -3.45], [choiUmpanX - 0.04, 1.15, -3.45], [choiUmpanX + 0.16, 1.06, -3.45]].map((q, i) => (
                <P key={i} g={G.sph(0.032 + 0.008 * Math.sin(f * 0.45 + i), 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#98f4ff", ei: 1.0 })} position={q as Vec3} o={false} cast={false} />
              ))}
            </>
          )}
        </>
      )}

      {lit && (
        <>
          <pointLight position={[0, 2.95, -3.1]} intensity={2.9} distance={10} decay={1.4} color="#ffc272" />
          <pointLight position={[-1.4, 2.4, -4.2]} intensity={2.3} distance={8} decay={1.5} color="#689eff" />
          <pointLight position={[0.2, 1.4, -0.6]} intensity={1.7} distance={8} decay={1.4} color="#b8d4ff" />
        </>
      )}
    </group>
  );
};

/* ================================================================== */
/* ZONA 2 (X=9.2): CUTAWAY 15 CM — MERAYAP 00:00..00:34 & LEPAS CELANA */
/* ================================================================== */
const ZoneCutaway: React.FC<{ f: number; act: boolean; lit: boolean }> = ({ f, act, lit }) => {
  const cCard = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0" };
  const pMer = prog(f, "s06_merayap");
  const pLol = prog(f, "s07_lolos");
  const inLol = f >= SCENES.s07_lolos.from;

  // Posisi horizontal Choi merayap tengkurap menembus pintu di local x=0.1
  let choiX = lerp(-0.98, -0.45, e01(pMer));
  let choiY = 0.28;
  let choiRotZ = -Math.PI / 2;
  let stuck = false;
  let popped = false;
  let shortsDropped = false;

  if (inLol) {
    if (pLol < 0.42) {
      // Pinggul nyangkut! Bergetar keras di celah
      stuck = true;
      choiX = -0.42 + Math.sin(f * 1.15) * 0.05;
      choiY = 0.28 + Math.abs(Math.sin(f * 0.9)) * 0.03;
    } else if (pLol < 0.68) {
      // Lepas celana pendek -> POP!
      const k = e01((pLol - 0.42) / 0.26);
      shortsDropped = true;
      choiX = lerp(-0.42, 0.26, k);
      choiY = 0.28 + Math.sin(Math.PI * k) * 0.08;
      choiRotZ = -Math.PI / 2 + 0.14 * k;
    } else {
      // Lolos tuntas di lantai luar lalu melonjak bangkit ke kanan!
      const k = e01((pLol - 0.68) / 0.32);
      shortsDropped = true;
      popped = true;
      choiX = lerp(0.26, 1.35, k);
      choiY = lerp(0.30, 0.0, e01((k - 0.15) / 0.45));
      choiRotZ = lerp(-Math.PI / 2 + 0.14, 0, e01((k - 0.15) / 0.45));
    }
  }

  const kick = Math.sin(f * (stuck ? 0.95 : 0.45));
  const choiCrawl: RetroParams = popped
    ? { ...CHOI, ...walkSide(phaseOf(Math.max(0, choiX - 0.26), 1.5)), ...life(f, 7), light: -1, expr: "senang", pitch: 18 }
    : {
        ...CHOI, ...BASE_SIDE, ...life(f, 6), light: -1,
        expr: stuck ? "meringis" : inLol && pLol >= 0.42 ? "senang" : "licik",
        sweat: stuck,
        pitch: 10,
        armR: [152 + kick * 10, 12],
        armL: [138 - kick * 10, 18],
        legR: [-10 + kick * 16, 18],
        legL: [-24 - kick * 16, 26],
        squash: stuck ? 0.06 : 0,
      };

  const shK = inLol ? e01((pLol - 0.40) / 0.22) : 0;
  const shPos: Vec3 = [lerp(-0.18, -0.58, shK), 0.24 + Math.sin(Math.PI * shK) * 0.34, -2.95];

  return (
    <group position={[X_CUT, 0, 0]}>
      <Tex w={7.6} h={6.8} px={512} k="ln-cut-fl" draw={drawTileFloor} p={[0, 0, -2.5]} r={[-Math.PI / 2, 0, 0]} rep={[3, 3]} />
      <Tex w={7.6} h={3.6} px={512} k="ln-cut-bk" draw={drawCellWall} p={[0, 1.8, -5.2]} />
      <Box s={[7.8, 0.14, 7.0]} c="#4c5460" p={[0, 3.6, -2.5]} />
      <group position={[-1.15, 2.55, -5.14]}>
        <Box s={[1.0, 0.68, 0.08]} m={retroMat({ color: "#3a5a9a", emissive: "#4a78c8", ei: 1.25 })} o={1.4} cast={false} />
        {[-0.28, 0, 0.28].map((x) => <Box key={x} s={[0.04, 0.68, 0.12]} c="#22262e" p={[x, 0, 0.03]} />)}
      </group>
      <Sign p={[0.9, 2.62, -5.14]} w={1.65} h={0.38} txt="SEL 04 · DAEGU" font="bold 50px Georgia" bg="#1e2d44" fg="#f2d888" />
      <P g={G.cyl(0.18, 0.14, 0.30, 14)} c="#4a74a8" position={[1.45, 0.15, -4.6]} />
      <CellCot p={[-1.25, 0, -4.35]} pil1={1} pil2={1} blanketCover={1} />
      <PendantLamp p={[0, 3.15, -3.2]} on={0} />
      <OintmentTube p={[-0.85, 0.02, -2.75]} r={[Math.PI / 2, 0, 0.7]} s={1.3} />
      <group position={[0.1, 0, -3.1]} rotation={[0, Math.PI / 2, 0]}>
        <CellDoorWithSlot p={[0, 0, 0]} slotH={0.30} slotLabel="15 CM" bars={true} openFlap={true} />
      </group>

      {act && (
        <>
          <group position={[choiX, choiY, -3.02]} rotation={[0, 0, choiRotZ]}>
            <RetroCard p={choiCrawl} position={[0, 0, 0]} height={1.48} card={cCard} />
          </group>
          {!popped && (
            <>
              {[[0.22, 0.34, -2.92], [0.42, 0.28, -2.92]].map((q, i) => (
                <P key={i} g={G.sph(0.032, 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#98f4ff", ei: 1.0 })} position={q as Vec3} o={false} cast={false} />
              ))}
            </>
          )}
          {shortsDropped && <ShortsProp p={shPos} r={[0.2, 0.3 + shK * 1.4, 0.65 + shK * 0.8]} />}
        </>
      )}

      {lit && (
        <>
          <pointLight position={[0, 2.95, -3.1]} intensity={2.9} distance={10} decay={1.4} color="#ffc272" />
          <pointLight position={[-1.4, 2.4, -4.2]} intensity={2.2} distance={8} decay={1.5} color="#689eff" />
          <pointLight position={[0.2, 1.4, -0.8]} intensity={1.7} distance={8} decay={1.4} color="#b8d4ff" />
        </>
      )}
    </group>
  );
};

/* ================================================================== */
/* ZONA 3 (X=18.4): POS JAGA DAEGU 05:00 — 3 POLISI TIDUR & JINJIT    */
/* ================================================================== */
const ZonePosJaga: React.FC<{ f: number; act: boolean; lit: boolean }> = ({ f, act, lit }) => {
  const cCard = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0" };
  const sJinjit = inScene(f, "s08_jinjit", 10, 10);
  const pJin = prog(f, "s08_jinjit");

  const nod = (seed: number) => Math.sin(f * 0.11 + seed) * 6;
  const p1Sleep: RetroParams = { ...POL1, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 20 + nod(0), armR: [42, 86], armL: [-42, -86], light: -1 };
  const p2Sleep: RetroParams = { ...POL2, ...BASE_FRONT, expr: "datar", blink: true, headTilt: -18 + nod(2), armR: [38, 82], armL: [-38, -82], light: -1 };
  const p3Sleep: RetroParams = { ...POL3, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 16 + nod(4), armR: [36, 78], armL: [-36, -78], light: -1 };

  // Choi berjinjit pelan melintas depan 3 polisi tidur lalu melompat kabur kanan
  const choiX = lerp(-1.85, 2.05, e01(pJin));
  const leap = pJin > 0.80 ? Math.sin(((pJin - 0.80) / 0.20) * Math.PI) * 0.65 : 0;
  const tipStep = Math.sin(f * 0.32);
  const choiTip: RetroParams = {
    ...CHOI, ...BASE_SIDE, ...life(f, 8), light: -1,
    expr: "licik", pitch: 20,
    armR: [76 + tipStep * 10, 48], armL: [-28 - tipStep * 10, 36],
    legR: [28 * tipStep, -22], legL: [-24 * tipStep, 18],
    bob: 18 + Math.abs(tipStep) * 14,
  };

  return (
    <group position={[X_JAGA, 0, 0]}>
      <Tex w={8.2} h={7.2} px={512} k="ln-jg-fl" draw={drawTileFloor} p={[0, 0, -3]} r={[-Math.PI / 2, 0, 0]} rep={[3, 3]} />
      <Tex w={8.2} h={3.8} px={512} k="ln-jg-bk" draw={(c, w, h) => { c.fillStyle = "#c8c2b2"; c.fillRect(0, 0, w, h); sweep(c, w, h, "#dcd6c4", 30, 7); grain(c, w, h, 0.1, 9); }} p={[0, 1.9, -5.8]} />
      <Box s={[8.2, 0.95, 0.04]} c="#5a6a7e" p={[0, 0.48, -5.76]} />
      <Box s={[8.2, 0.14, 7.2]} c="#68707e" p={[0, 3.8, -3]} />
      <Sign p={[-0.1, 3.05, -5.72]} w={2.15} h={0.40} txt="POS JAGA · DAEGU" font="bold 40px Georgia" bg="#1e3254" fg="#f6d880" />
      <group position={[-1.45, 2.38, -5.72]}>
        <P g={G.cyl(0.28, 0.28, 0.05, 24)} c="#3a3228" rotation={[Math.PI / 2, 0, 0]} />
        <Tex w={0.46} h={0.46} px={256} k="ln-jam-05" draw={drawClock5} p={[0, 0, 0.03]} />
      </group>
      {[-0.45, 0.35].map((x, i) => (
        <group key={i} position={[x, 2.35, -5.62]}>
          <Box s={[0.64, 0.46, 0.18]} c="#2c3038" p={[0, 0, 0]} />
          <Tex w={0.54} h={0.36} px={256} k={`ln-cctv-${i}`} draw={drawCctvScreen} basic p={[0, 0, 0.10]} />
        </group>
      ))}
      <group position={[1.55, 2.25, -5.72]}>
        <Box s={[1.15, 1.05, 0.08]} m={retroMat({ color: "#1c2c52", emissive: "#263c70", ei: 1.0 })} o={1.5} cast={false} />
        {[-0.32, 0, 0.32].map((x) => <Box key={x} s={[0.04, 1.05, 0.12]} c="#22262e" p={[x, 0, 0.04]} />)}
      </group>
      <Box s={[4.4, 0.84, 0.95]} c="#7a5434" p={[0, 0.42, -3.5]} />
      <Box s={[4.55, 0.08, 1.06]} c="#986c44" p={[0, 0.86, -3.5]} />
      <DeskLamp p={[-1.55, 0.90, -3.35]} on={1.5} />
      <Mug p={[-0.95, 0.90, -3.18]} /><Mug p={[0.52, 0.90, -3.18]} /><PaperStack p={[-0.25, 0.90, -3.28]} n={6} />
      <Chair p={[-1.08, 0, -4.35]} r={0} /><Chair p={[0.0, 0, -4.35]} r={0} /><Chair p={[1.08, 0, -4.35]} r={0} />
      <PendantLamp p={[0, 3.35, -3.3]} on={0} />

      {act && (
        <>
          <RetroCard p={p1Sleep} position={[-1.08, 0.04, -4.15]} height={1.74} card={cCard} />
          <RetroCard p={p2Sleep} position={[0.0, 0.04, -4.15]} height={1.72} card={cCard} />
          <RetroCard p={p3Sleep} position={[1.08, 0.04, -4.15]} height={1.68} card={cCard} />
          {sJinjit && <RetroCard p={choiTip} position={[choiX, leap, -2.15]} height={1.68} card={cCard} />}
        </>
      )}

      {lit && (
        <>
          <pointLight position={[-1.5, 1.85, -2.9]} intensity={3.0} distance={9} decay={1.4} color="#ffbf68" />
          <pointLight position={[0, 2.1, -4.4]} intensity={1.8} distance={7} decay={1.5} color="#5aff8a" />
          <pointLight position={[1.8, 2.2, -4.0]} intensity={2.2} distance={8} decay={1.4} color="#78a6ff" />
        </>
      )}
    </group>
  );
};

/* ================================================================== */
/* ZONA 4 (X=27.6): SEL 04 PAGI GEGER — SIRINE MERAH & UMPAN BANTAL   */
/* ================================================================== */
const ZoneSelGeger: React.FC<{ f: number; act: boolean; lit: boolean }> = ({ f, act, lit }) => {
  const pGeg = prog(f, "s09_geger");
  const pullK = e01((pGeg - 0.08) / 0.22);
  const p3In = e01((pGeg - 0.35) / 0.24);
  const t1 = talkAt("s09_geger", 0, f);
  const t3 = talkAt("s09_geger", 1, f);
  const flash = 0.5 + 0.5 * Math.sin(f * 0.65);

  const pol1: RetroParams = {
    ...POL1, ...BASE_FRONT, ...life(f, 10), light: -1,
    expr: pullK > 0.5 ? "kaget" : "datar", sweat: pullK > 0.5, mouthOpen: t1,
    armR: pullK > 0.5 ? [124, 34] : [64, 48], armL: pullK > 0.5 ? [-114, -24] : [-30, -18],
    headTilt: pullK > 0.5 ? -8 : 4,
    bob: pullK > 0.45 && pullK < 0.85 ? Math.sin((pullK - 0.45) * 8) * 16 : 0,
  };
  const pol3X = lerp(2.15, 0.88, p3In);
  const pol3: RetroParams = {
    ...POL3, ...(p3In > 0.02 && p3In < 0.96 ? walkSide(phaseOf(2.15 - pol3X, 1.72)) : BASE_FRONT),
    ...life(f, 11), light: -1,
    expr: "kaget", sweat: true, mouthOpen: t3,
    armR: [92, 24], armL: [-88, -22], turn: -0.25,
  };

  return (
    <group position={[X_GEGER, 0, 0]}>
      <Tex w={7.6} h={6.8} px={512} k="ln-gg-fl" draw={drawTileFloor} p={[0, 0, -2.5]} r={[-Math.PI / 2, 0, 0]} rep={[3, 3]} />
      <Tex w={7.6} h={3.6} px={512} k="ln-gg-bk" draw={drawCellWall} p={[0, 1.8, -5.2]} />
      <Box s={[7.8, 0.14, 7.0]} c="#5c6470" p={[0, 3.6, -2.5]} />
      <group position={[-1.15, 2.55, -5.14]}>
        <Box s={[1.0, 0.68, 0.08]} m={retroMat({ color: "#b8e0ff", emissive: "#d8f2ff", ei: 1.4 })} o={1.4} cast={false} />
        {[-0.28, 0, 0.28].map((x) => <Box key={x} s={[0.04, 0.68, 0.12]} c="#22262e" p={[x, 0, 0.03]} />)}
      </group>
      <Sign p={[0.9, 2.62, -5.14]} w={1.65} h={0.38} txt="SEL 04 · DAEGU" font="bold 50px Georgia" bg="#1e2d44" fg="#f2d888" />
      <CellCot p={[-1.25, 0, -4.35]} pil1={1} pil2={1} blanketCover={1} blanketPulled={pullK} />
      <PendantLamp p={[0, 3.15, -3.2]} on={0} />
      <Box s={[0.26, 0.26, 0.26]} m={retroMat({ color: "#ff3020", emissive: "#ff2a1a", ei: 1.0 + 1.8 * flash })} p={[0, 2.95, -5.05]} o={1} cast={false} />

      {act && (
        <>
          <RetroCard p={pol1} position={[-0.35, 0, -3.55]} height={1.82} card={CARD} />
          <RetroCard p={pol3} position={[pol3X, 0, -3.35]} height={1.72} card={{ ...CARD, flip: p3In < 0.96 }} />
        </>
      )}

      {lit && (
        <>
          <pointLight position={[0, 2.9, -2.5]} intensity={3.3} distance={11} decay={1.4} color="#fff2d8" />
          <pointLight position={[0, 2.8, -4.4]} intensity={2.2 + 4.5 * flash} distance={9} decay={1.4} color="#ff3a2a" />
        </>
      )}
    </group>
  );
};

/* ================================================================== */
/* ZONA 5 (X=37.5, Y=11.5): LANGIT & BUKIT MIRYANG — HELIKOPTER 400   */
/* ================================================================== */
const ZoneMiryangSky: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
  const pBuru = prog(f, "s10_buru");
  const heliX = lerp(-2.2, 0.4, e01(pBuru));
  const heliY = 11.4 + Math.sin(f * 0.14) * 0.45;
  return (
    <group position={[X_SKY, 0, 0]} visible={act}>
      {[[-14, 1.5, -26, 16, 6], [4, 2.5, -30, 20, 8], [18, 1.8, -24, 16, 6.5], [-2, 0.5, -18, 14, 4.5]].map(([x, y, z, w, h], i) => (
        <P key={i} g={G.sph(1, 18, 12)} c={i % 2 ? "#4f8a48" : "#629c56"} position={[x, y, z]} scale={[w, h, 8]} o={1.2} cast={false} />
      ))}
      {[[-5, 16.5, -18, 2.8], [5.5, 15.2, -20, 3.2], [-2, 9.2, -16, 2.2]].map(([x, y, z, s], i) => (
        <group key={i} position={[x - pBuru * 2.5, y, z]} scale={[s, s * 0.55, s * 0.65]}>
          <P g={G.sph(1, 14, 10)} c="#fffaf4" o={1.1} cast={false} />
          <P g={G.sph(0.75, 12, 8)} c="#fffaf4" position={[0.9, -0.1, 0]} o={1.1} cast={false} />
          <P g={G.sph(0.7, 12, 8)} c="#fffaf4" position={[-0.85, -0.1, 0]} o={1.1} cast={false} />
        </group>
      ))}
      {act && <PoliceHelicopter p={[heliX, heliY, -12.5]} rotY={0.18} s={0.76} f={f} />}
    </group>
  );
};

/* ================================================================== */
/* ZONA 6 (X=47.5): GUBUK PAK LEE — 2 RAMEN, ROBEK KALENDER, SURAT    */
/* ================================================================== */
const ZoneGubukRamen: React.FC<{ f: number; cam: Cam; act: boolean; lit: boolean }> = ({ f, cam, act, lit }) => {
  const planks: DF = (c, w, h) => drawPlanks(c, w, h * 2, 17);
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
      <Tex w={7.4} h={6.4} px={512} k="ln-gb-fl" draw={planks} p={[0, 0, -2.5]} r={[-Math.PI / 2, 0, 0]} rep={[2, 2]} />
      <Tex w={7.4} h={3.6} px={512} k="ln-gb-bk" draw={planks} p={[0, 1.8, -5.0]} />
      <Tex w={6.4} h={3.6} px={512} k="ln-gb-l" draw={planks} p={[-3.3, 1.8, -2.5]} r={[0, Math.PI / 2, 0]} />
      <Tex w={6.4} h={3.6} px={512} k="ln-gb-r" draw={planks} p={[3.3, 1.8, -2.5]} r={[0, -Math.PI / 2, 0]} />
      <Box s={[7.6, 0.14, 6.4]} c="#6a482c" p={[0, 3.6, -2.5]} />
      <Tex w={0.62} h={0.82} px={256} k={torn ? "ln-kal-torn" : "ln-kal-full"} draw={drawCalendar2012(torn)} p={[-1.22, 2.02, -4.94]} o={1.4} />
      <Sign p={[0.55, 2.65, -4.94]} w={2.15} h={0.40} txt="GUBUK PAK LEE" font="bold 42px Georgia" bg="#4a341e" fg="#f6e09a" />
      <Box s={[2.1, 0.78, 0.9]} c="#8a5a32" p={[-0.35, 0.39, -3.2]} />
      <Box s={[2.22, 0.08, 1.0]} c="#a67242" p={[-0.35, 0.80, -3.2]} />
      <RamenPotStove p={[-0.85, 0.84, -3.15]} f={f} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[-0.18, 0.87, -2.95]} r={[0, 0.25, 0]} o={1} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[0.14, 0.87, -3.02]} r={[0, -0.18, 0]} o={1} />
      {noteOnTable && <Box s={[0.34, 0.02, 0.42]} c="#faf2dc" p={[0.42, 0.86, -2.95]} r={[0, -0.12, 0]} o={0.9} />}
      <P g={G.sph(0.42, 12, 10)} c="#b84a32" position={[-2.2, 0.36, -4.3]} scale={[1.1, 0.9, 1]} />
      <P g={G.sph(0.36, 12, 10)} c="#c8a060" position={[2.2, 0.32, -4.3]} scale={[1.0, 0.9, 1]} />
      <PendantLamp p={[0, 3.15, -3.2]} on={0} />

      {act && (
        <>
          <RetroCard p={choiEat} position={[choiX, 0, -3.85]} height={1.78} card={{ ...CARD, flip: choiLeave > 0.05 }} />
          {choiLeave < 0.05 && (
            <RetroInHand p={choiEat} position={[choiX, 0, -3.85]} height={1.78} cam={cam.pos} hand="R" off={[0.02, 0.0, 0.06]} rot={[0, 0, -0.5]}>
              <Box s={[0.025, 0.34, 0.025]} c="#e0b068" p={[0, 0.1, 0]} o={0.8} />
            </RetroInHand>
          )}
          <RetroCard p={pakLee} position={[leeX, 0, -3.45]} height={1.78} card={{ ...CARD, flip: leeEnter < 0.96 }} />
        </>
      )}

      {lit && (
        <>
          <pointLight position={[-0.2, 2.7, -2.6]} intensity={3.3} distance={10} decay={1.4} color="#ffc474" />
          <pointLight position={[-0.85, 1.15, -2.9]} intensity={1.7} distance={4.5} decay={1.6} color="#58c8ff" />
        </>
      )}
    </group>
  );
};

/* ================================================================== */
/* ZONA 7 (X=57.5): ATAP APARTEMEN MIRYANG — KARDUS DIANGKAT!         */
/* ================================================================== */
const ZoneAtapMiryang: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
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
      <Tex w={14} h={12} px={512} k="ln-atap-fl" draw={drawConcrete} p={[0, 0, -4]} r={[-Math.PI / 2, 0, 0]} rep={[4, 4]} />
      <Box s={[12, 1.05, 0.14]} c="#8a8e98" p={[0, 0.52, -7.2]} />
      <Box s={[12, 0.08, 0.22]} c="#5a5e68" p={[0, 1.08, -7.2]} />
      {[[-4.5, -14, 2.2, 6], [-1.2, -16, 2.4, 7.5], [2.4, -15, 2.2, 6.8], [5.5, -14, 2.4, 5.5]].map(([x, z, w, h], i) => (
        <Box key={i} s={[w, h, 2]} c={i % 2 ? "#c8b8a4" : "#a8b8c8"} p={[x, h / 2 - 2, z]} />
      ))}
      <PoliceHelicopter p={[1.6, 5.4, -15]} rotY={-0.35} s={0.78} f={f} />
      <WaterDispenser p={[-1.45, 0, -4.4]} />
      <CardboardBox p={[-0.05 + shake, boxY, -4.2]} s={[1.05, 0.85, 0.95]} r={boxRot} />

      {act && (
        <>
          {liftK > 0.18 && <RetroCard p={choiCaught} position={[-0.05, 0, -4.2]} height={1.72} card={CARD} />}
          <RetroCard p={polA} position={[pAX, 0, -3.55]} height={1.82} card={CARD} />
          <RetroCard p={polB} position={[pBX, 0, -3.55]} height={1.80} card={{ ...CARD, flip: polIn < 0.96 }} />
        </>
      )}
    </group>
  );
};

/* ================================================================== */
/* ZONA 8 (X=67.5): SEL KHUSUS 11 CM — NEON TERANG & 3 POLISI MELEK!  */
/* ================================================================== */
const ZoneSel11Cm: React.FC<{ f: number; act: boolean; lit: boolean }> = ({ f, act, lit }) => {
  const sip = (seed: number) => Math.max(0, Math.sin(f * 0.16 + seed));
  const choiPasrah: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(f, 17), light: -1, expr: "sedih", headTilt: -6 + Math.sin(f * 0.08) * 4, armR: [12, 8], armL: [-12, -8] };
  const p1Awake: RetroParams = { ...POL1, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [76 + sip(0) * 35, 48 + sip(0) * 30], armL: [-42, -24], light: -1 };
  const p2Awake: RetroParams = { ...POL2, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [74 + sip(2) * 35, 46 + sip(2) * 30], armL: [-40, -22], light: -1 };
  const p3Awake: RetroParams = { ...POL3, ...BASE_FRONT, expr: "marah", sweat: true, armR: [74 + sip(4) * 35, 46 + sip(4) * 30], armL: [-40, -22], light: -1 };

  return (
    <group position={[X_SEL11, 0, 0]}>
      <Tex w={8.2} h={7.2} px={512} k="ln-s11-fl" draw={drawTileFloor} p={[0, 0, -3]} r={[-Math.PI / 2, 0, 0]} rep={[3, 3]} />
      <Tex w={8.2} h={3.8} px={512} k="ln-s11-bk" draw={drawCellWall} p={[0, 1.9, -5.8]} />
      <Box s={[8.2, 0.14, 7.2]} c="#cfd6e0" p={[0, 3.8, -3]} />
      <Box s={[3.2, 0.08, 0.24]} m={retroMat({ color: "#f6fcff", emissive: "#eef8ff", ei: 1.7 })} p={[0, 3.68, -3.4]} o={false} cast={false} />
      <Sign p={[0, 3.02, -5.72]} w={2.15} h={0.38} txt="SEL KHUSUS · 11 CM" font="bold 38px Georgia" bg="#c83024" fg="#fff6d8" />
      <CellDoorWithSlot p={[0, 0, -4.65]} slotH={0.14} slotLabel="11 CM" bars={false} openFlap={false} />
      <Box s={[3.8, 0.70, 0.72]} c="#7a5434" p={[0, 0.35, -2.05]} />
      <Box s={[3.95, 0.07, 0.82]} c="#986c44" p={[0, 0.72, -2.05]} />
      {[-1.35, -0.82, -0.32, 0.28, 0.82, 1.25].map((x, i) => <Mug key={i} p={[x, 0.76, -1.94]} />)}
      <P g={G.cyl(0.085, 0.085, 0.34, 14)} c="#d8382c" position={[1.58, 0.92, -2.08]} />

      {act && (
        <>
          <RetroCard p={choiPasrah} position={[0, 0.72, -4.96]} height={1.66} card={CARD} />
          <RetroCard p={p1Awake} position={[-1.08, -0.02, -2.65]} height={1.68} card={CARD} />
          <RetroCard p={p2Awake} position={[0.0, -0.02, -2.65]} height={1.66} card={CARD} />
          <RetroCard p={p3Awake} position={[1.08, -0.02, -2.65]} height={1.64} card={CARD} />
        </>
      )}

      {lit && (
        <pointLight position={[0, 3.3, -2.6]} intensity={3.4} distance={11} decay={1.3} color="#f4faff" />
      )}
    </group>
  );
};

/* ================================================================== */
/* JALUR KAMERA LURUS SATU-SHOT (roll = 0, diturunkan dari timing!)   */
/* ================================================================== */
type CamKey = [number, number, number, number, number]; // [frame, x, y, z, fov]
const buildCamKeys = (): CamKey[] => {
  const S = (k: string) => SCENES[k];
  return [
    [0,                        X_SEL,        0.88, 1.12, 56],
    [S("s01_hook").to - 10,    X_SEL,        0.90, 0.98, 56],
    [S("s02_profil").from + 8, X_SEL + 0.15, 1.32, 0.32, 58],
    [S("s02_profil").to - 10,  X_SEL + 0.15, 1.32, 0.15, 58],
    [S("s03_salep").from + 10, X_SEL + 0.35, 1.25, 1.88, 58],
    [S("s03_salep").to - 10,   X_SEL + 0.35, 1.25, 1.78, 58],
    [S("s04_tidur").from + 14, X_JAGA,       1.48, 1.50, 58],
    [S("s04_tidur").to - 12,   X_JAGA,       1.48, 1.32, 58],
    [S("s05_umpan").from + 14, X_SEL - 0.12, 1.32, 0.42, 58],
    [S("s05_umpan").to - 12,   X_SEL + 0.10, 1.32, 0.28, 58],
    [S("s06_merayap").from + 12, X_CUT + 0.08, 1.00, 1.35, 58],
    [S("s06_merayap").to,        X_CUT + 0.08, 1.00, 1.25, 58],
    [S("s07_lolos").to - 10,     X_CUT + 0.18, 1.02, 1.32, 58],
    [S("s08_jinjit").from + 12,  X_JAGA,       1.45, 1.52, 58],
    [S("s08_jinjit").to - 10,    X_JAGA + 0.15, 1.45, 1.40, 58],
    [S("s09_geger").from + 14,   X_GEGER + 0.1, 1.34, 0.65, 58],
    [S("s09_geger").to - 12,     X_GEGER + 0.1, 1.34, 0.48, 58],
    [S("s10_buru").from + 16,    X_SKY,       11.4,  1.60, 58],
    [S("s10_buru").to - 12,      X_SKY,       11.6,  1.25, 58],
    [S("s11_ramen").from + 16,   X_GUBUK + 0.08, 1.35, 0.98, 58],
    [S("s11_ramen").to - 12,     X_GUBUK + 0.15, 1.35, 0.88, 58],
    [S("s12_atap").from + 16,    X_ATAP,       1.42, 1.72, 58],
    [S("s12_atap").to - 12,      X_ATAP,       1.42, 1.50, 58],
    [S("s13_epilog").from + 16,  X_SEL11,      1.36, 2.34, 56],
    [LUBANG_NASI_FRAMES,         X_SEL11,      1.36, 2.18, 56],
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
  const rr = 4;
  let sx = 0, sy = 0, sz = 0, sf = 0;
  for (let d = -rr; d <= rr; d++) {
    const [x, y, z, fv] = kAt(Math.max(0, Math.min(LUBANG_NASI_FRAMES - 1, f + d)));
    sx += x; sy += y; sz += z; sf += fv;
  }
  const n = rr * 2 + 1;
  const x = sx / n, y = sy / n, z = sz / n, fov = sf / n;
  return { pos: [x, y, z], look: [x, y - 0.04, z - 10], fov, roll: 0 };
};

/* ================================================================== */
/* KOMPONEN DUNIA UTAMA + HUD DINAMIS                                 */
/* ================================================================== */
export const KompleksLubangNasi: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cam = kamLubangNasi(f);
  const cx = cam.pos[0];
  const isDayOutdoor = (cx > 31 && cx < 43) || (cx > 52 && cx < 63);
  const isBright = cx > 23;
  const near = (zx: number) => Math.abs(cx - zx) < 11;

  // HUD kontekstual sinkron adegan
  const showZzz = inScene(f, "s04_tidur", -8, -4) || inScene(f, "s08_jinjit", -8, -4);
  const showStop = f >= SCENES.s06_merayap.from + 6 && f <= SCENES.s07_lolos.to - 4;
  const stopFrac = clamp01((f - (SCENES.s06_merayap.from + 6)) / Math.max(1, (SCENES.s07_lolos.to - 16) - (SCENES.s06_merayap.from + 6)));
  const stopSec = Math.round(stopFrac * 34);
  const showChase = inScene(f, "s10_buru", -10, -4);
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
              ? ["#d2e8ff", "#789268", 0.98]
              : isBright
                ? ["#eef5ff", "#887e70", 1.02]
                : ["#7a9cd8", "#3a3e54", 0.74]
          }
        />
        {isDayOutdoor && <directionalLight position={[cx - 14, 22, 12]} intensity={3.2} color="#fff2d6" />}

        <ZoneSelFront f={f} cam={cam} act={near(X_SEL)} lit={near(X_SEL)} />
        <ZoneCutaway f={f} act={near(X_CUT)} lit={near(X_CUT)} />
        <ZonePosJaga f={f} act={near(X_JAGA)} lit={near(X_JAGA)} />
        <ZoneSelGeger f={f} act={near(X_GEGER)} lit={near(X_GEGER)} />
        <ZoneMiryangSky f={f} act={near(X_SKY)} />
        <ZoneGubukRamen f={f} cam={cam} act={near(X_GUBUK)} lit={near(X_GUBUK)} />
        <ZoneAtapMiryang f={f} act={near(X_ATAP)} />
        <ZoneSel11Cm f={f} act={near(X_SEL11)} lit={near(X_SEL11)} />

        <CinePost look={{ exposure: 1.04, env: 0.18, ao: 1.0, aoRadius: 0.75, bloom: 0.42 }} />
      </ThreeCanvas>

      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 50% 35%, rgba(255,220,170,0.08), rgba(20,24,40,0.22))", mixBlendMode: "soft-light", pointerEvents: "none" }} />
      {showZzz && <ZzzOverlay phase={f} />}
      {showStop && <StopwatchHud sec={stopSec} highlight={stopSec >= 34} />}
      {showChase && <ChaseHud day={chaseDay} />}
      <ApologyNoteHud opacity={noteOp} />
    </AbsoluteFill>
  );
};
