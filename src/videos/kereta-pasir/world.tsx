/* ================================================================== */
/* Dunia 3D 60 fps "KENAPA KERETA BAWA PASIR?"                        */
/* Memakai SELURUH 7 Upgrade Viral:                                   */
/*  1. Hybrid PBR + Bloom + Lampu 3 Lapis (HeadlightRig)              */
/*  2. 4 Mood Pencahayaan Dinamis (Golden Hour -> Panas -> Gugur -> Hujan) */
/*  3. X-Ray Wireframe Cyan di dalam 3D ($ DIBAYAR, 1 TON, BATU BARA, GRIP) */
/*  4. Transisi SteamWipe 3D (tanpa hard cut kaku antar babak)        */
/*  5. SparkStream percikan api + RainStreaks hujan miring            */
/*  6. Pattern Interrupt Analogi Dapur Kaus Kaki (3,4 dtk)            */
/*  7. Kamera 60 fps Freestyle (t30) mengikuti tiap klausa narasi!    */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import {
  Rig,
  addSteadicamBreathing,
  addTremor,
  evaluateCamKeys,
} from "../../camera";
import type { CamKey } from "../../camera";
import {
  CinePost,
  RainStreaks,
  SparkStream,
  SteamWipe,
  atSceneOf,
  clamp01,
  e01,
  getSoftPuffTex,
  lerp,
  mouthFreq,
  progOf,
  t30,
  talkAt,
  toSec,
  useGlbScene,
} from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import { RetroCard, RetroInHand, CARD, life, walkSide, BASE_FRONT, BASE_SIDE_R } from "../../characters";
import type { RetroParams } from "../../characters";
import { RetroSky, pbrMat } from "../../style";
import { BIMA, PETUGAS_DEPOT, RAJA, TOKO_DAPUR } from "./cast";
import { SteamLocomotive } from "./locomotive";
import timing from "./data/timing.json";

export const KERETA_PASIR_FPS = timing.fps; // 60 fps!
export const KERETA_PASIR_FRAMES = timing.total;

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES = timing.lines as TimingLine[];

const atScene = (name: string, frac: number) => atSceneOf(SCENES, name, frac);
const prog = (f: number, name: string) => progOf(SCENES, f, name);
const Z_BLUE = 0.0;
const Z_RED = -3.4;
const SLOPE_X0 = 115.0;
const SLOPE = 0.075;
const PITCH_HILL = Math.atan(SLOPE);

const trackY = (x: number) => Math.max(0, (x - SLOPE_X0) * SLOPE);
const trackPitch = (x: number) => (x >= SLOPE_X0 ? PITCH_HILL : 0);

/** Helper transisi SteamWipe: mengembalikan 0..1 pada jendela ±windowFrames di sekitar centerFrame. */
const wipeProg = (f: number, center: number, halfWin = 14) => clamp01((f - (center - halfWin)) / (halfWin * 2));

/** Preset kartu karakter terang-kontras khusus dunia Hybrid PBR (faceCam: true agar bulat proporsional & tidak pernah gepeng dari sudut kamera diagonal!). */
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };

/* ------------------------------------------------------------------ Karung Pasir, Aliran Butiran & Debu Hangat Tipis (Panel 1) */
const SandSackPour: React.FC<{ time: number; active: boolean }> = ({ time, active }) => {
  const mSack = useMemo(() => pbrMat({ color: "#d4b074", rough: 0.88, metal: 0.02 }), []);
  const mSand = useMemo(() => pbrMat({ color: "#f6d26e", rough: 0.72, emissive: "#e3aa30", ei: 0.45 }), []);
  const dustTex = useMemo(() => getSoftPuffTex(), []);
  if (!active) return null;
  return (
    <group>
      {/* Karung pasir dimiringkan mencondong tepat di atas bibir tabung pasir */}
      <mesh position={[0.06, 0.03, 0.05]} rotation={[0, 0, -0.96]} material={mSack} castShadow>
        <cylinderGeometry args={[0.17, 0.23, 0.48, 16]} />
      </mesh>
      {/* Aliran butiran kecil pasir emas */}
      {Array.from({ length: 22 }, (_, i) => {
        const p = (time * 3.8 + i / 22) % 1;
        const spread = Math.sin(time * 14 + i * 2.7) * 0.055 * p;
        return (
          <mesh key={i} position={[0.22 + p * 0.14 + spread * 0.4, -0.05 - p * 0.56, 0.05 + spread]} material={mSand}>
            <sphereGeometry args={[0.020 * (1 - p * 0.35), 6, 5]} />
          </mesh>
        );
      })}
      {/* Debu hangat tipis semi-transparan di sekitar karung & tabung yang memudar naik ke atas */}
      {Array.from({ length: 7 }, (_, i) => {
        const lp = (time * 0.9 + i / 7) % 1;
        const fade = Math.sin(Math.min(1, lp * 3.5) * (Math.PI / 2)) * (1 - lp);
        const sc = 0.28 + lp * 0.52;
        return (
          <sprite
            key={i}
            position={[0.24 + Math.sin(i * 2.3 + time * 1.4) * 0.14, -0.34 + lp * 0.72, 0.10 + Math.cos(i * 1.9) * 0.08]}
            scale={[sc, sc, 1]}
            renderOrder={14}
          >
            <spriteMaterial map={dustTex} color="#f5d79b" transparent opacity={fade * 0.34} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ Dunia GLB Blender */
const WorldGlb: React.FC = () => {
  const glb = useGlbScene("models/kereta_pasir_world.glb", {
    noCastMatch: (n) => /ground|bal|floor|mtn/i.test(n),
  });
  return glb ? <primitive object={glb} /> : null;
};

/* ------------------------------------------------------------------ Adegan 3D Utama (60 fps) */
const SceneKeretaPasir3D: React.FC<{ f: number }> = ({ f }) => {
  const sec = toSec(f, KERETA_PASIR_FPS);
  const f30 = t30(f, KERETA_PASIR_FPS);
  const mf = mouthFreq(KERETA_PASIR_FPS);

  const inDepot = f < atScene("s04_panas", 0.34);
  const inSummer = f >= atScene("s04_panas", 0.34) && f < SCENES.s05_bukit1.from;
  const inHills = (f >= SCENES.s05_bukit1.from && f < SCENES.s08_dapur.from) || f >= SCENES.s09_fisika.from;
  const inKitchen = f >= SCENES.s08_dapur.from && f < SCENES.s09_fisika.from;

  const p2 = prog(f, "s02_gratis");
  const p3 = prog(f, "s03_ejek");
  const p4 = prog(f, "s04_panas");
  const p5 = prog(f, "s05_bukit1");
  const p6 = prog(f, "s06_bukit2");
  const p7 = prog(f, "s07_bukit3");
  const p8 = prog(f, "s08_dapur");
  const p10 = prog(f, "s10_menang");

  /* ---- 1. Posisi & Aksi Dua Lokomotif di Seluruh Babak ---- */
  let blueX = 3.2, redX = 16.0;
  let blueSpin = sec * 1.2, redSpin = sec * 1.2;
  let redBlur = 0, sparksOn = 0;
  let xrayCargo = 0, xraySand = 0, xrayTender = 0;
  let catPop = 0;

  if (inDepot) {
    blueX = 3.2;
    blueSpin = 0;
    redX = f < SCENES.s03_ejek.from ? 24.0 : lerp(18.0, 5.2, e01(p3 * 2.3));
    redSpin = f < SCENES.s03_ejek.from ? 0 : (18.0 - redX) * 1.4;
    if (f >= SCENES.s02_gratis.from && f < SCENES.s03_ejek.from) {
      xrayCargo = p2 < 0.52 ? Math.sin(clamp01(p2 / 0.52) * Math.PI) : 0;
      xraySand = p2 >= 0.45 ? Math.sin(clamp01((p2 - 0.45) / 0.55) * Math.PI) : 0;
    }
    if (f >= SCENES.s03_ejek.from && f < SCENES.s04_panas.from) {
      catPop = e01((p3 - 0.55) / 0.25);
    }
    if (f >= SCENES.s04_panas.from) {
      xrayTender = Math.sin(clamp01(p4 / 0.34) * Math.PI);
      catPop = 0.7;
    }
  } else if (inSummer) {
    const u = clamp01((p4 - 0.34) / 0.66);
    redX = lerp(58.0, 92.0, u);
    blueX = lerp(45.0, 60.0, u);
    redSpin = redX * 2.4;
    blueSpin = blueX * 1.4;
    redBlur = 0.78;
    catPop = 0.85;
  } else if (inHills) {
    if (f < SCENES.s06_bukit2.from) {
      redX = lerp(110.0, 136.0, p5);
      blueX = lerp(108.5, 122.0, p5);
      redSpin = redX * 2.0;
      blueSpin = blueX * 1.5;
      redBlur = 0.35;
    } else if (f < SCENES.s07_bukit3.from) {
      redX = lerp(139.0, 149.5, p6);
      blueX = lerp(125.0, 135.0, p6);
      redSpin = sec * 26.0;
      blueSpin = blueX * 1.5;
      redBlur = 0.82;
      sparksOn = e01((p6 - 0.14) / 0.20) * (1 - e01((p6 - 0.85) / 0.15));
    } else if (f < SCENES.s08_dapur.from) {
      redX = lerp(155.0, 158.6, e01(p7 * 1.5));
      blueX = lerp(139.0, 146.5, p7);
      redSpin = sec * 38.0;
      blueSpin = blueX * 1.4;
      redBlur = 1.0;
      sparksOn = 1.0;
    } else if (f < SCENES.s10_menang.from) {
      redX = 158.6 + Math.sin(sec * 18) * 0.03;
      blueX = 148.5;
      redSpin = sec * 42.0;
      blueSpin = blueX * 1.4;
      redBlur = 1.0;
      sparksOn = 1.0;
    } else {
      xraySand = p10 >= 0.12 && p10 < 0.54 ? Math.sin(clamp01((p10 - 0.12) / 0.42) * Math.PI) : 0;
      blueX = lerp(150.5, 169.5, e01((p10 - 0.15) / 0.78));
      redX = p10 < 0.38 ? 158.6 : lerp(158.6, 152.2, e01((p10 - 0.38) / 0.55));
      blueSpin = blueX * 1.8;
      redSpin = p10 < 0.38 ? sec * 30.0 : (158.6 - redX) * -1.4;
      redBlur = p10 < 0.38 ? 0.85 : 0.0;
      sparksOn = p10 < 0.36 ? 0.85 : 0.0;
      catPop = e01((p10 - 0.14) / 0.10);
    }
  }

  /* ---- 2. Kamera 60 fps Dikalibrasi Persis Sudut Sinematik 7 Panel Referensi ---- */
  const camKeys: CamKey[] = [
    // Panel 1 & 2 (s01_tuang):
    //  - 0.0..0.48: Depan-samping agak tinggi — boiler menyilang diagonal, cerobong hitam besar isi sisi kanan, Bima besar mencondongkan karung!
    //  - 0.72..1.0: Close-up ketat SATU roda besar utuh dominan + batang penggerak melintas + pipa tembaga melengkung!
    [SCENES.s01_tuang.from,          8.5, 5.15, 4.85,  4.05, 2.25, -0.35, 46],
    [atScene("s01_tuang", 0.48),     8.1, 4.85, 4.65,  4.10, 2.25, -0.25, 45],
    [atScene("s01_tuang", 0.72),     4.55, 1.32, 4.25, 4.25, 0.90, 0.55, 43],
    [SCENES.s01_tuang.to,            4.45, 1.24, 4.15, 4.20, 0.86, 0.55, 43],

    // Panel 3 (s02_gratis): Crane pullback ($ DIBAYAR) -> Sudut depan-samping cutaway LOKAL (bodi belakang padat biru tua + depan transparan cyan)!
    [atScene("s02_gratis", 0.15),    1.4, 6.2, 10.6, -5.5, 1.8, 0.0, 46],
    [atScene("s02_gratis", 0.45),   -0.2, 6.6, 11.2, -6.5, 1.8, 0.0, 46],
    [atScene("s02_gratis", 0.65),    8.3, 4.75, 5.05,  4.25, 2.05, -0.25, 46],
    [SCENES.s02_gratis.to,           8.1, 4.65, 4.95,  4.25, 2.05, -0.25, 46],

    // s03_ejek: Reveal kereta merah -> close-up Raja mengejek (100% bebas dari kubah biru!) -> Kucing Hitam di kubah pasir!
    [atScene("s03_ejek", 0.18),      9.8, 4.2, 5.8,   5.2, 2.2, -1.7, 48],
    [atScene("s03_ejek", 0.50),      4.85, 3.15, -0.65, 3.65, 2.48, -2.75, 44],
    [atScene("s03_ejek", 0.78),      6.4, 4.1, 4.0,   3.95, 2.95, 0.0, 40],
    [SCENES.s03_ejek.to,             6.2, 4.0, 3.9,   3.95, 2.95, 0.0, 40],

    // Panel 4 (s04_panas): X-Ray tender merah -> STEAM WIPE -> KAMERA RENDAH SETINGGI REL (rumpun rumput kiri + rel miring ke titik hilang + kereta merah besar di kanan + biru jauh!)
    [atScene("s04_panas", 0.10),    -3.2, 3.8, 0.85,  0.2, 1.75, -3.4, 46],
    [atScene("s04_panas", 0.28),    -3.0, 3.8, 0.85,  0.2, 1.75, -3.4, 46],
    [atScene("s04_panas", 0.36),    81.8, 0.82, 2.55, 54.0, 1.48, -2.35, 48],
    [atScene("s04_panas", 0.62),    82.8, 0.86, 2.55, 56.0, 1.52, -2.35, 48],
    [atScene("s04_panas", 0.85),    63.5, 2.7, 4.2,  59.5, 2.3, 0.0, 40],
    [SCENES.s04_panas.to,           65.0, 2.7, 4.2,  61.0, 2.3, 0.0, 40],

    // s05_bukit1: Aerial lembah musim gugur (3 bukit) -> tracking Bukit 1 kering!
    [atScene("s05_bukit1", 0.04),  104.0, 12.6, 8.6, 126.0, 1.8, -1.8, 50],
    [atScene("s05_bukit1", 0.42),  116.0, 10.0, 7.8, 132.0, 2.2, -1.8, 48],
    [atScene("s05_bukit1", 0.62),  138.5, 3.2, 1.2,  129.0, 2.6, -3.4, 46],
    [SCENES.s05_bukit1.to,         143.5, 3.4, 1.2,  134.5, 2.8, -3.4, 46],

    // Panel 5 (s06_bukit2): KAMERA RENDAH MENYUDUT SEPANJANG BADAN KERETA (seluruh 4 roda mengecil perspektif ke belakang + Raja di kabin + kipas percikan panjang rapat!)
    [atScene("s06_bukit2", 0.06),  148.2, 3.15, 1.55, 140.5, 3.05, -3.4, 46],
    [atScene("s06_bukit2", 0.45),  150.6, 3.40, 1.50, 142.8, 3.30, -3.4, 46],
    [atScene("s06_bukit2", 0.78),  153.2, 4.65, 1.50, 147.2, 4.20, -3.4, 44],
    [SCENES.s06_bukit2.to,         154.5, 4.75, 1.65, 149.0, 4.30, -3.4, 44],

    // s07_bukit3: Bukit 3 hujan + daun basah — 3/4 rendah lokomotif merah selip keras!
    [atScene("s07_bukit3", 0.06),  165.4, 4.65, 0.95, 157.8, 4.45, -3.4, 45],
    [atScene("s07_bukit3", 0.50),  165.0, 4.60, 0.85, 158.0, 4.40, -3.4, 45],
    [atScene("s07_bukit3", 0.85),  161.2, 5.45, 1.15, 157.0, 5.00, -3.4, 44],
    [SCENES.s07_bukit3.to,         161.0, 5.45, 1.15, 157.0, 5.00, -3.4, 44],

    // s08_dapur: Pattern Interrupt 3,4 dtk di dapur putih-toska terang!
    [SCENES.s08_dapur.from,        210.0, 1.75, 4.6, 210.0, 1.35, -1.2, 46],
    [atScene("s08_dapur", 0.50),   210.3, 1.68, 4.2, 210.0, 1.30, -1.2, 44],
    [SCENES.s08_dapur.to,          209.7, 1.62, 4.0, 210.0, 1.25, -1.2, 43],

    // Panel 6 (s09_fisika): MACRO SATU RODA MARUN BESAR (#4E2439) + rim perak kebiruan (#ADB3C7) + kipas percikan emas pucat penuh + daun basah di ballast!
    [SCENES.s09_fisika.from,       161.45, 3.88, -0.05, 159.75, 3.60, -2.75, 41],
    [atScene("s09_fisika", 0.50),  161.35, 3.86, -0.10, 159.72, 3.58, -2.75, 41],
    [SCENES.s09_fisika.to,         161.25, 3.84, -0.15, 159.70, 3.56, -2.75, 41],

    // Panel 7 (s10_menang): Bodi biru SOLID gelap, 2 jalur pipa krem organik PENUH sampai rel + 2 roda besar utuh + batang penggerak + kucing hitam + daun di ballast!
    [atScene("s10_menang", 0.05),  153.2, 5.0, 5.2,  149.8, 4.5, 0.0, 44],
    [atScene("s10_menang", 0.28),  152.35, 4.25, 6.55, 152.00, 3.68, 0.0, 46],
    [atScene("s10_menang", 0.65),  166.8, 7.6, 8.4,  161.8, 5.3, -1.4, 48],
    [atScene("s10_menang", 0.84),  171.2, 7.6, 6.2,  168.4, 6.4, 0.0, 46],
    [SCENES.s10_menang.to,         172.0, 7.6, 6.0,  169.3, 6.5, 0.0, 46],
  ];

  const useSharpCut =
    Math.abs(f - SCENES.s08_dapur.from) < 16 ||
    Math.abs(f - SCENES.s09_fisika.from) < 16 ||
    Math.abs(f - atScene("s04_panas", 0.34)) < 16 ||
    Math.abs(f - SCENES.s05_bukit1.from) < 16;

  let cam = evaluateCamKeys(camKeys, f, KERETA_PASIR_FRAMES, useSharpCut ? 1 : 12);
  cam = addSteadicamBreathing(cam, f30, 0.024, 0.018, 0.085, 0.115, 0.32);
  cam = addTremor(cam, f, atScene("s04_panas", 0.42), atScene("s04_panas", 0.72), { amp: 0.042, freqX: 1.2, freqY: 1.5 });
  cam = addTremor(cam, f, SCENES.s07_bukit3.from, SCENES.s07_bukit3.to, { amp: 0.032, freqX: 1.4, freqY: 1.7 });
  cam = addTremor(cam, f, SCENES.s09_fisika.from, SCENES.s09_fisika.to, { amp: 0.038, freqX: 1.5, freqY: 1.8 });

  /* ---- 3. 4-Mood Pencahayaan Dinamis (Kalibrasi Biru Langit Pegunungan & Pantulan Dingin) ---- */
  const isRainy = inHills && f >= SCENES.s06_bukit2.from;
  const inMacroWheel = f >= SCENES.s09_fisika.from && f < SCENES.s10_menang.from;
  const rainPower = inKitchen ? 0.0 : inMacroWheel ? 0.25 : f >= SCENES.s07_bukit3.from ? 0.85 : f >= SCENES.s06_bukit2.from ? 0.42 : 0.0;

  let skyPal: "senja" | "siang" | "malam" = "senja";
  let sunCol = "#ffcf82", sunInt = 2.95, hemiSky = "#7ba6e6", hemiGnd = "#4a3c2f", hemiInt = 0.64;
  let fogCol = "#d4c3aa", fogNear = 48, fogFar = 148;
  let bloomInt = 0.42, envInt = 0.58;

  if (inSummer) {
    skyPal = "siang";
    sunCol = "#fff3d0"; sunInt = 2.85; hemiSky = "#87BDDD"; hemiGnd = "#5a6352"; hemiInt = 0.74;
    fogCol = "#94BEE0"; fogNear = 46; fogFar = 145; // Kabut biru pegunungan jauh (#94BEE0)!
    bloomInt = 0.32; envInt = 0.62;
  } else if (inHills && !isRainy) {
    skyPal = "senja";
    sunCol = "#ffd49e"; sunInt = 2.25; hemiSky = "#8ea6c2"; hemiGnd = "#4f3c2c"; hemiInt = 0.70;
    fogCol = "#b8c4d4"; fogNear = 42; fogFar = 130;
    envInt = 0.56;
  } else if (isRainy) {
    skyPal = "malam";
    sunCol = "#a8c4eb"; sunInt = 1.65; hemiSky = "#6582a8"; hemiGnd = "#242834"; hemiInt = 0.62;
    fogCol = "#4a586e"; fogNear = 36; fogFar = 108;
    bloomInt = 0.40; envInt = 0.56;
  } else if (inKitchen) {
    skyPal = "siang";
    sunCol = "#fff3d6"; sunInt = 1.05; hemiSky = "#f8fafc"; hemiGnd = "#8ed2c8"; hemiInt = 0.68;
    fogCol = "#ffffff"; fogNear = 90; fogFar = 220;
    bloomInt = 0.15; envInt = 0.42;
  }

  /* ---- 4. Transisi SteamWipe 3D antar babak ---- */
  const w1 = wipeProg(f, atScene("s04_panas", 0.34), 16);
  const w2 = wipeProg(f, SCENES.s05_bukit1.from, 16);
  const w3 = wipeProg(f, SCENES.s06_bukit2.from, 14);
  const w4 = wipeProg(f, SCENES.s07_bukit3.from, 14);
  const activeWipe = w1 > 0 && w1 < 1 ? w1 : w2 > 0 && w2 < 1 ? w2 : w3 > 0 && w3 < 1 ? w3 : w4 > 0 && w4 < 1 ? w4 : 0;

  /* ---- 5. Pose Karakter (Bima lebih besar & mencondongkan karung di Panel 1!) ---- */
  const bimaPouring = inDepot && f < SCENES.s03_ejek.from;
  const bimaPose: RetroParams = {
    ...BIMA,
    ...life(f, 1, KERETA_PASIR_FPS),
    ...(bimaPouring
      ? { ...BASE_FRONT, turn: 0.48, look: 0.50, expr: "datar", pitch: 15, armR: [64, -22], armL: [46, -14], headTilt: -7 }
      : f >= SCENES.s10_menang.from
      ? { ...BASE_FRONT, turn: 0.25, expr: p10 > 0.68 ? "nyengir" : "senang", armR: p10 < 0.25 ? [115, -24] : [36, -12], mouthOpen: talkAt(LINES, "s10_menang", 3, f, mf) }
      : { ...BASE_FRONT, turn: -0.25, expr: "datar", armL: [-18, 12], armR: [20, -10] }),
  };

  const rajaPose: RetroParams = {
    ...RAJA,
    ...life(f, 5, KERETA_PASIR_FPS),
    ...BASE_FRONT,
    turn: 0.32,
    expr:
      f >= SCENES.s10_menang.from && p10 > 0.36
        ? "takut"
        : f >= SCENES.s07_bukit3.from
        ? "kaget"
        : "nyengir",
    armR: f >= SCENES.s10_menang.from && p10 > 0.36 ? [142, -18] : [55, -20],
    mouthOpen: Math.max(talkAt(LINES, "s03_ejek", 1, f, mf), talkAt(LINES, "s10_menang", 2, f, mf)),
  };

  const sockPhase = sec * 3.8;
  const dapurPose: RetroParams = {
    ...TOKO_DAPUR,
    ...life(f, 9, KERETA_PASIR_FPS),
    ...walkSide(sockPhase, 1.35),
    view: "sideR",
    pitch: -12 + Math.sin(sec * 16) * 8,
    armL: [110 + Math.sin(sec * 20) * 35, 25],
    armR: [-70 + Math.cos(sec * 20) * 35, 25],
    expr: p8 > 0.45 ? "takut" : "kaget",
  };

  const bluePos: Vec3 = [blueX, trackY(blueX), Z_BLUE];
  const redPos: Vec3 = [redX, trackY(redX), Z_RED];
  const redPitch = trackPitch(redX);
  const bluePitch = trackPitch(blueX);
  const inPipeCloseup = f >= atScene("s01_tuang", 0.65) && f < SCENES.s02_gratis.from;

  return (
    <>
      <Rig cam={cam} />
      <RetroSky at={cam.pos} pal={skyPal} sunU={0.18} />
      <fog attach="fog" args={[fogCol, fogNear, fogFar]} />

      {/* Pencahayaan Berarah Golden Hour / Pegunungan / Hujan + Bayangan Tajam */}
      <hemisphereLight args={[hemiSky, hemiGnd, hemiInt]} />
      <directionalLight
        position={[cam.look[0] + 18, cam.look[1] + 24, cam.look[2] + 14]}
        color={sunCol}
        intensity={sunInt}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={2}
        shadow-camera-far={95}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={26}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
      />

      <WorldGlb />

      {/* Petugas figuran hidup di peron Stasiun Pasir */}
      {inDepot && (
        <RetroCard
          p={{ ...PETUGAS_DEPOT, ...life(f, 3, KERETA_PASIR_FPS), ...BASE_FRONT, turn: 0.2, armR: [118 + Math.sin(sec * 4) * 14, -18] }}
          position={[8.4, 0.30, -6.2]}
          height={1.48}
          card={CARD_PBR}
        />
      )}

      {/* LOKOMOTIF BIRU ("Si Pasir") */}
      {!inKitchen && (
        <SteamLocomotive
          position={bluePos}
          pitch={bluePitch}
          variant="blue"
          wheelSpin={blueSpin}
          time={sec}
          smokeSpeed={inDepot ? 0.6 : 1.6}
          headlight={isRainy ? 1.45 : 1.0}
          xrayBoiler={inDepot ? xraySand : 0}
          xraySand={xraySand}
          sandFlowPhase={sec * 1.8}
          xrayCargo={xrayCargo}
          catPop={catPop}
          carCount={3}
          pipeGlints={inPipeCloseup}
        >
          {/* Masinis Bima: besar (1.72m), mencondongkan karung di atas boiler (Panel 1!) */}
          {bimaPouring ? (
            <>
              <RetroCard p={bimaPose} position={[0.02, 2.50, 0.26]} height={1.72} card={CARD_PBR} />
              <RetroInHand p={bimaPose} position={[0.02, 2.50, 0.26]} height={1.72} cam={[cam.pos[0] - bluePos[0], cam.pos[1] - bluePos[1], cam.pos[2] - bluePos[2]]} hand="R">
                <SandSackPour time={sec} active={f < atScene("s01_tuang", 0.72)} />
              </RetroInHand>
            </>
          ) : (
            <RetroCard p={bimaPose} position={[-1.45, 1.56, 0.56]} height={1.34} card={CARD_PBR} />
          )}
        </SteamLocomotive>
      )}

      {/* LOKOMOTIF MERAH ("Si Raja Jalur") */}
      {!inKitchen && (
        <SteamLocomotive
          position={redPos}
          pitch={redPitch}
          variant="red"
          wheelSpin={redSpin}
          wheelBlur={redBlur}
          time={sec}
          smokeSpeed={sparksOn > 0.2 ? 2.8 : 1.8}
          headlight={isRainy ? 1.55 : inSummer ? 1.35 : 1.0}
          xrayTender={xrayTender}
          carCount={3}
        >
          {/* Rival Raja melongok keluar kabin */}
          <RetroCard p={rajaPose} position={[-1.45, 1.56, 0.64]} height={1.38} card={CARD_PBR} />
        </SteamLocomotive>
      )}

      {/* SEMBURAN KIPAS GARIS PANJANG RAPAT EMAS PUCAT + INTI PUTIH DI TITIK KONTAK RODA-REL (Panel 5 & 6!) */}
      {sparksOn > 0.02 && !inKitchen && (
        <>
          {[-0.62, 0.42, 1.46, 2.42].map((wx, wi) => {
            const worldX = redX + wx * 1.12;
            return (
              <SparkStream
                key={wi}
                origin={[worldX, trackY(worldX) + 0.10, Z_RED + 0.74]}
                dir={[-1, 0.14, 0.04]}
                time={sec + wi * 0.23}
                intensity={sparksOn}
                count={74}
              />
            );
          })}
        </>
      )}

      {/* HUJAN MIRING HALUS */}
      {rainPower > 0.01 && <RainStreaks center={cam.look} time={sec} intensity={rainPower} count={inMacroWheel ? 70 : 150} />}

      {/* TOKOH ANALOGI DAPUR BERKAUS KAKI (s08_dapur) */}
      {inKitchen && (
        <>
          <pointLight position={[210, 3.4, 1.2]} color="#fff3d6" intensity={2.2} distance={12} />
          <RetroCard p={dapurPose} position={[210.0 + Math.sin(sec * 11) * 0.12, 0.02, -0.4]} height={1.58} card={CARD_PBR} />
        </>
      )}

      {/* TRANSISI UAP 3D (SteamWipe) */}
      {activeWipe > 0 && <SteamWipe camPos={cam.pos} camLook={cam.look} progress={activeWipe} tint={isRainy ? "#d8e0ea" : "#f2f4f7"} />}

      {/* PASCA-PROSES SINEMATIK (ACES + IBL + N8AO + BLOOM + BOKEH DEPTH-OF-FIELD DINAMIS!) */}
      <CinePost
        look={{
          exposure: inKitchen ? 0.92 : isRainy ? 1.04 : 1.05,
          env: envInt,
          ao: 1.35,
          aoRadius: 1.0,
          bloom: bloomInt,
          dof: (() => {
            const isWide = (f >= SCENES.s02_gratis.from && p2 < 0.52) || (f >= SCENES.s05_bukit1.from && p5 < 0.45);
            const isSummerTrack = inSummer && p4 < 0.72;
            const isMacro = inMacroWheel || inPipeCloseup || (f >= atScene("s03_ejek", 0.35) && f < SCENES.s04_panas.from);
            if (inKitchen) return { focus: cam.look, range: 5.5, blur: 2.6 };
            if (isSummerTrack) return { focus: [75.5, 0.35, -0.2], range: 9.0, blur: 3.4 }; // Rel & ballast depan tajam, kereta melesat & gunung jauh blur lembut!
            if (isWide) return { focus: cam.look, range: 13.0, blur: 2.4 };
            if (isMacro) return { focus: cam.look, range: 2.6, blur: 4.8 };
            return { focus: cam.look, range: 4.6, blur: 4.2 };
          })(),
        }}
      />
    </>
  );
};

/* ------------------------------------------------------------------ Overlay Diegetik HUD (Bukit 1/2/3 + Pill Badges) */
const HudKeretaPasir: React.FC<{ f: number }> = ({ f }) => {
  const p2 = prog(f, "s02_gratis");
  const p4 = prog(f, "s04_panas");
  const p5 = prog(f, "s05_bukit1");
  const p6 = prog(f, "s06_bukit2");
  const p7 = prog(f, "s07_bukit3");
  const p9 = prog(f, "s09_fisika");
  const p10 = prog(f, "s10_menang");

  const showHillsHud = f >= SCENES.s05_bukit1.from && !(f >= SCENES.s08_dapur.from && f < SCENES.s09_fisika.from);
  const hillNum = f >= SCENES.s07_bukit3.from ? 3 : f >= SCENES.s06_bukit2.from ? 2 : 1;

  // Posisi 0..1 dua titik kereta pada grafik 3 bukit
  let redDot = 0.12, blueDot = 0.08;
  if (f < SCENES.s06_bukit2.from) { redDot = lerp(0.10, 0.42, p5); blueDot = lerp(0.06, 0.24, p5); }
  else if (f < SCENES.s07_bukit3.from) { redDot = lerp(0.42, 0.68, p6); blueDot = lerp(0.24, 0.46, p6); }
  else if (f < SCENES.s10_menang.from) { redDot = 0.78; blueDot = lerp(0.46, 0.64, Math.max(p7, p9)); }
  else { blueDot = lerp(0.64, 0.96, e01((p10 - 0.15) / 0.78)); redDot = lerp(0.78, 0.56, e01((p10 - 0.38) / 0.55)); }

  // Pill badge diegetik sinkron klausa narasi (ditempatkan rapi agar TIDAK menutupi pipa/roda bawah!)
  let badge: { text: string; bg: string; fg: string; top: number } | null = null;
  if (f >= SCENES.s02_gratis.from && f < SCENES.s03_ejek.from) {
    badge = p2 < 0.50
      ? { text: "$ DIBAYAR PER TON", bg: "#10b981", fg: "#042f2e", top: 430 }
      : { text: "▲ 1 TON PASIR GRATIS", bg: "#f59e0b", fg: "#1c1917", top: 410 };
  } else if (f >= SCENES.s04_panas.from && p4 < 0.34) {
    badge = { text: "BATU BARA & AIR SAJA", bg: "#0ea5e9", fg: "#082f49", top: 460 };
  } else if (f >= SCENES.s09_fisika.from && f < SCENES.s10_menang.from) {
    badge = { text: "CENGKERAMAN ✕", bg: "#ef4444", fg: "#ffffff", top: 340 };
  } else if (f >= SCENES.s10_menang.from && p10 >= 0.18 && p10 <= 0.56) {
    badge = { text: "CENGKERAMAN ✓", bg: "#22c55e", fg: "#052e16", top: 245 };
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* HUD Grafik Elevasi 3 Bukit */}
      {showHillsHud && (
        <div
          style={{
            position: "absolute",
            top: 96,
            left: "50%",
            transform: "translateX(-50%)",
            width: 390,
            background: "rgba(15, 23, 42, 0.84)",
            border: "2.5px solid rgba(255,255,255,0.22)",
            borderRadius: 18,
            padding: "10px 18px 12px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 22, color: "#fbbf24", letterSpacing: 1 }}>
              BUKIT {hillNum} / 3
            </span>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 18, color: hillNum === 3 ? "#93c5fd" : "#cbd5e1" }}>
              {hillNum === 1 ? "KERING" : hillNum === 2 ? "GERIMIS" : "DAUN BASAH"}
            </span>
          </div>
          <svg width="350" height="46" viewBox="0 0 350 46">
            <path d="M 8 40 L 110 34 L 225 22 L 342 8" fill="none" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            <circle cx={8 + redDot * 334} cy={40 - redDot * 32} r="8" fill="#ef4444" stroke="#fff" strokeWidth="2.5" />
            <circle cx={8 + blueDot * 334} cy={40 - blueDot * 32} r="8" fill="#22d3ee" stroke="#fff" strokeWidth="2.5" />
          </svg>
        </div>
      )}

      {/* Badge Pil Diegetik */}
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
            fontSize: 34,
            padding: "10px 26px",
            borderRadius: 999,
            border: "3px solid rgba(255,255,255,0.85)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            letterSpacing: 0.6,
          }}
        >
          {badge.text}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const KompleksKeretaPasir: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0b1120" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        dpr={1}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 44, near: 0.15, far: 900, position: [6.4, 4.1, 4.0] }}
      >
        <SceneKeretaPasir3D f={f} />
      </ThreeCanvas>
      <HudKeretaPasir f={f} />
    </AbsoluteFill>
  );
};
