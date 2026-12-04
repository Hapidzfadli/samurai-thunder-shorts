/* ================================================================== */
/* KOMPLEKS SATU-SHOT VERTIKAL-HORIZONTAL (BLENDER 4.0.2 GLB + AKSI)  */
/* "TERBANG 4.900 M PAKAI KURSI TAMAN" (Larry Walters, California 1982)*/
/*                                                                    */
/* 1 Dunia Menerus (nol skip-skip, <= 60 detik, 10 adegan gesit):     */
/*   1) Halaman Belakang San Pedro (X: -8..+10, Y: 0)                 */
/*   2) Koridor Langit & 2 Lapisan Awan 3D (Y: 17..58)                */
/*   3) Jalur Pesawat Long Beach (Y: 53) -> Turun ke Jalan Long Beach */
/*   4) Kabel Listrik Korslet + Blackout (X: 42) -> Polisi & Wartawan */
/*   5) Meluncur menembus kaca Museum Dirgantara Smithsonian (X: 67)  */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import {
  G,
  ToonRes,
  CinePost,
  P,
  Box,
  stdMat,
  clamp01,
  e01,
  lerp,
  progOf,
  inSceneOf,
  atSceneOf,
  talkAt as talkAtBase,
  useGlbScene,
  applyMeshOpacity,
} from "../../engine";
import type { SceneSpan, TimingLine, Vec3 } from "../../engine";
import { Rig, Cam, CamKey, evaluateCamKeys, addSteadicamBreathing, addTremor, smoothRamp } from "../../camera";
import { RetroSky } from "../../style";
import { RetroParams, RetroCard, RetroInHand, CARD, BASE_FRONT, BASE_BACK, BASE_SIDE, BASE_SIDE_L, BASE_SIDE_R, life, walkSide, runSide, phaseOf } from "../../characters";
import { LARRY, CAROL, PILOT, KOPILOT, POLISI, WARTAWAN, PENGUNJUNG } from "./cast";
import {
  LawnChairProp,
  BalloonCluster42,
  AirlinerJetProp,
  BbPelletGun,
  CbRadioHandset,
  ScissorsProp,
  WaterJugProp,
  SodaCanProp,
  ReporterMicProp,
  RulebookProp,
  RetroCameraProp,
  ElectricSpark3D,
  AltimeterHud,
  RadarHud,
  ElectricZapOverlay,
  CameraFlashOverlay,
} from "./props";
import timing from "./data/timing.json";

const SCENES = timing.scenes as Record<string, SceneSpan>;
const TLINES = timing.lines as TimingLine[];
export const KURSI_BALON_FRAMES: number = timing.total;

const prog = (f: number, name: string) => progOf(SCENES, f, name);
const inScene = (f: number, name: string, padA = 0, padB = 0) => inSceneOf(SCENES, f, name, padA, padB);
const atScene = (name: string, frac: number) => atSceneOf(SCENES, name, frac);
const talkAt = (scene: string, idx: number, f: number) => talkAtBase(TLINES, scene, idx, f, 0.92);

/* Koordinat arsitektur persis mengikuti public/models/kursi_balon_world.glb */
const X_YARD = 0.85;
const Z_FLIGHT = -2.8;
const X_POLE_MID = 42.0;
const Z_WIRE = -3.85;
const X_MUSEUM = 67.0;

/* ------------------------------------------------------------------ Mesh Dunia Blender + Material Dinamis */
const GLB_OPTS = {
  noCastMatch: (n: string) =>
    n.startsWith("Vista_") || n.startsWith("Cloud_") || n.includes("Floor") || n.includes("Ceiling"),
  noReceiveMatch: (n: string) => n.startsWith("Cloud_") || n.includes("Langit"),
};

const BlenderKursiBalonWorld: React.FC<{
  museumFrontOpacity: number;
  isBlackout: boolean;
  sirenPhase: boolean;
}> = ({ museumFrontOpacity, isBlackout, sirenPhase }) => {
  const scene = useGlbScene("models/kursi_balon_world.glb", GLB_OPTS);

  const inst = useMemo(() => {
    if (!scene) return null;
    const cloned = scene.clone(true);
    cloned.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      const n = o.name;
      if (
        n.startsWith("MuseumFront_") ||
        n.startsWith("LB_Light_") ||
        n === "PoliceCar_LB_lbar_r" ||
        n === "PoliceCar_LB_lbar_b"
      ) {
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
    const mfAlpha = clamp01(museumFrontOpacity);
    inst.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      const mesh = o as THREE.Mesh;
      const n = mesh.name;
      if (n.startsWith("MuseumFront_")) {
        applyMeshOpacity(mesh, mfAlpha);
      } else if (n.startsWith("LB_Light_")) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const sm = m as THREE.MeshStandardMaterial;
          if (sm && "emissiveIntensity" in sm) {
            if (isBlackout) {
              sm.color.set("#1a2030");
              sm.emissive.set("#0a0e18");
              sm.emissiveIntensity = 0.0;
            } else {
              sm.color.set("#ffe28a");
              sm.emissive.set("#ffd66b");
              sm.emissiveIntensity = 2.2;
            }
          }
        }
      } else if (n === "PoliceCar_LB_lbar_r" || n === "PoliceCar_LB_lbar_b") {
        const sm = mesh.material as THREE.MeshStandardMaterial;
        if (sm && "emissiveIntensity" in sm) {
          const on = n.endsWith("_r") ? sirenPhase : !sirenPhase;
          sm.emissiveIntensity = isBlackout ? (on ? 4.2 : 0.25) : 0.6;
        }
      }
    });
  }
  return inst ? <primitive object={inst} /> : null;
};

/* ------------------------------------------------------------------ Lintasan Menerus Kursi + Balon Larry */
type ChairState = {
  pos: Vec3;
  yaw: number;
  roll: number;
  popped: number;
  popFlash: number;
  firing: boolean;
  swayAmp: number;
  showJugL: boolean;
  showJugR: boolean;
  visible: boolean;
};

const evalChairState = (f: number): ChairState => {
  // Sembunyikan kursi terbang saat kamera sudah masuk galeri museum (kursi pameran tersendiri di podium!)
  if (f >= atScene("s10_museum", 0.35)) {
    return { pos: [X_POLE_MID, 5.75, -3.55], yaw: 0, roll: 0, popped: 7, popFlash: -1, firing: false, swayAmp: 0.04, showJugL: true, showJugR: false, visible: false };
  }

  let x = X_YARD;
  let y = 0.06;
  let z = Z_FLIGHT;
  let yaw = 0;
  let roll = 0;
  let popped = 0;
  let popFlash = -1;
  let firing = false;
  let swayAmp = 0.07;
  let showJugL = true;
  let showJugR = true;

  if (f < SCENES.s02_putus.from) {
    // s01_hook: kursi ditarik tegang oleh 42 balon di atas teras beton, sedikit naik-turun menantang tali
    y = 0.08 + Math.sin(f * 0.22) * 0.045;
    roll = Math.sin(f * 0.18) * 0.04;
    yaw = -0.18;
    swayAmp = 0.09;
  } else if (f < SCENES.s03_naik.from) {
    // s02_putus: tali putus di p=0.18 -> melesat lurus ke atas bagai roket!
    const p = prog(f, "s02_putus");
    const launch = e01((p - 0.18) / 0.82);
    const accel = Math.pow(launch, 1.05);
    x = lerp(X_YARD, 1.45, accel);
    y = lerp(0.08, 17.5, accel);
    roll = Math.sin(f * 0.55) * 0.11 * launch;
    yaw = lerp(-0.18, 0.05, launch);
    swayAmp = 0.05;
  } else if (f < SCENES.s04_pesawat.from) {
    // s03_naik: menembus lapisan awan bawah -> awan atas 4.900 m
    const p = prog(f, "s03_naik");
    const k = e01(p);
    x = lerp(1.45, 14.5, k);
    y = lerp(17.5, 51.5, k);
    roll = Math.sin(f * 0.16) * 0.06;
    yaw = Math.sin(f * 0.08) * 0.12;
    swayAmp = 0.09;
  } else if (f < SCENES.s05_radio.from) {
    // s04_pesawat: melayang di ketinggian 4.900m, terguncang wake turbulence jet!
    const p = prog(f, "s04_pesawat");
    x = lerp(14.5, 24.0, p);
    y = lerp(51.5, 53.0, e01(p)) + Math.sin(f * 0.22) * 0.18;
    const turb = Math.sin(clamp01((p - 0.35) / 0.45) * Math.PI);
    roll = Math.sin(f * 0.72) * 0.16 * turb + Math.sin(f * 0.14) * 0.04;
    yaw = 0.12;
    swayAmp = 0.09 + turb * 0.12;
  } else if (f < SCENES.s06_tembak.from) {
    // s05_radio: melayang tinggi sambil kontak darat via radio CB
    const p = prog(f, "s05_radio");
    x = lerp(24.0, 28.5, p);
    y = lerp(53.0, 52.4, p) + Math.sin(f * 0.16) * 0.16;
    roll = Math.sin(f * 0.14) * 0.05;
    yaw = -0.10;
    swayAmp = 0.08;
  } else if (f < SCENES.s07_jatuh.from) {
    // s06_tembak: 7 tembakan senapan angin + 7 balon meledak satu per satu!
    const p = prog(f, "s06_tembak");
    x = lerp(28.5, 33.5, p);
    y = lerp(52.4, 47.0, Math.pow(p, 1.25));
    const span = SCENES.s06_tembak.to - SCENES.s06_tembak.from;
    const lf = f - SCENES.s06_tembak.from;
    for (let k = 0; k < 7; k++) {
      const shotFrac = 0.10 + (k / 6) * 0.78;
      const shotF = shotFrac * span;
      if (lf >= shotF && lf < shotF + 3.5) {
        firing = true;
      }
      if (lf >= shotF + 2) {
        popped = k + 1;
      }
      if (lf >= shotF + 2 && lf < shotF + 6.5) {
        popFlash = k;
      }
    }
    roll = Math.sin(f * 0.28) * (0.06 + popped * 0.015) + (firing ? -0.07 : 0);
    yaw = 0.06;
    swayAmp = 0.10;
  } else if (f < SCENES.s08_kabel.from) {
    // s07_jatuh: kursi oleng keras, senapan jatuh, lalu jeriken air kanan dilepas!
    const p = prog(f, "s07_jatuh");
    popped = 7;
    x = lerp(33.5, 39.5, e01(p));
    y = lerp(47.0, 17.5, Math.pow(p, 1.12));
    z = lerp(Z_FLIGHT, -3.25, p);
    roll = Math.sin(p * Math.PI * 3.5) * 0.24 * (1 - p * 0.25);
    yaw = Math.sin(p * Math.PI * 2) * 0.18;
    showJugR = p < 0.66;
    swayAmp = 0.13;
  } else {
    // s08_kabel & s09_polisi: turun langsung nyangkut di kabel listrik Long Beach (X=42, Y=5.75, Z=-3.55)!
    const p = prog(f, "s08_kabel");
    popped = 7;
    showJugR = false;
    const land = f < SCENES.s09_polisi.from ? e01(p / 0.24) : 1;
    x = lerp(39.5, X_POLE_MID, land);
    y = lerp(17.5, 5.75, land) + (land >= 1 ? Math.sin(f * 0.15) * 0.08 : 0);
    z = lerp(-3.25, -3.55, land);
    const zapJitter = f >= atScene("s08_kabel", 0.22) && f <= atScene("s08_kabel", 0.44) ? Math.sin(f * 2.8) * 0.14 : 0;
    roll = lerp(0.18, 0.22, land) + Math.sin(f * 0.12) * 0.05 + zapJitter;
    yaw = 0.08;
    swayAmp = 0.06;
  }

  return { pos: [x, y, z], yaw, roll, popped, popFlash, firing, swayAmp, showJugL, showJugR, visible: true };
};

/* ------------------------------------------------------------------ Tali Jangkar Halaman Tebal + Bendera Peringatan & Efek Jepret */
const TETHER_MAT = stdMat("#c85a1c", 0.78);
const FLAG_RED_MAT = stdMat("#e63828", 0.65);
const FLAG_YEL_MAT = stdMat("#ffd644", 0.65);

const TetherRopeYard: React.FC<{ f: number; chairPos: Vec3 }> = ({ f, chairPos }) => {
  if (f >= SCENES.s03_naik.from) return null;
  const p2 = prog(f, "s02_putus");
  const isSnapped = f >= SCENES.s02_putus.from && p2 >= 0.18;

  // Dari winch di atas bumper Jeep (-0.84, 0.80) ke simpul lengan kursi (chairPos.x - 0.37, chairPos.y + 0.68)
  const ax = -0.84;
  const ay = 0.80;
  const az = Z_FLIGHT;
  const bx = chairPos[0] - 0.37;
  const by = chairPos[1] + 0.68;

  if (!isSnapped) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    return (
      <group>
        {/* Tambang utama super tebal bergaris tinta tegas */}
        <P
          g={G.cyl(0.042, 0.042, 1, 10)}
          m={TETHER_MAT}
          o={2.2}
          position={[(ax + bx) * 0.5, (ay + by) * 0.5, az]}
          rotation={[0, 0, ang - Math.PI / 2]}
          scale={[1, len, 1]}
        />
        {/* Simpul cincin tambang di winch Jeep & rangka kursi */}
        <P g={G.tor(0.068, 0.024, 7, 12)} m={TETHER_MAT} o={1.8} position={[ax + 0.04, ay, az]} rotation={[0, Math.PI / 2, 0]} />
        <P g={G.tor(0.068, 0.024, 7, 12)} m={TETHER_MAT} o={1.8} position={[bx, by, az]} rotation={[0, Math.PI / 2, 0]} />
        {/* 3 Bendera segitiga merah-kuning berkibar di sepanjang tali agar tali langsung mencolok! */}
        {[0.24, 0.52, 0.78].map((u, idx) => {
          const fx = lerp(ax, bx, u);
          const fy = lerp(ay, by, u);
          const flap = Math.sin(f * 0.35 + idx * 1.4) * 0.25;
          return (
            <P
              key={idx}
              g={G.cone(0.095, 0.22, 4)}
              m={idx % 2 === 0 ? FLAG_RED_MAT : FLAG_YEL_MAT}
              o={1.4}
              position={[fx, fy - 0.11, az + 0.02]}
              rotation={[flap, 0, Math.PI]}
              cast={false}
            />
          );
        })}
      </group>
    );
  }

  // Tali terpotong -> ujung kiri jatuh berayun di bumper Jeep + cincin kilat putus tali!
  const k = clamp01((p2 - 0.18) / 0.24);
  return (
    <group>
      <P
        g={G.cyl(0.04, 0.04, 0.68, 8)}
        m={TETHER_MAT}
        o={2.0}
        position={[ax + 0.22 * (1 - k * 0.65), ay - 0.28 * k, az]}
        rotation={[0, 0, lerp(-Math.PI / 2, -0.22, k)]}
      />
      {k < 0.75 && (
        <group position={[-0.16, 0.76, az + 0.08]} scale={[0.45 + k * 1.5, 0.45 + k * 1.5, 1]}>
          <P g={G.tor(0.26, 0.04, 6, 14)} c="#fff068" o={1.2} cast={false} />
        </group>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ Aktor Zona 1: Carol + Topi Terbang (San Pedro) */
const ActorsYard: React.FC<{ f: number; cam: Cam; act: boolean }> = ({ f, cam, act }) => {
  if (!act) return null;
  const p1 = prog(f, "s01_hook");
  const p2 = prog(f, "s02_putus");
  const inPutus = f >= SCENES.s02_putus.from;
  const snapped = inPutus && p2 >= 0.18;

  // Carol berjalan dari kanan (2.25) ke tepat di depan tali (+0.14) agar guntingnya pas mengapit tali tebal di X=-0.16!
  const walkK = e01(p1 / 0.58);
  const cutSnip = inPutus ? e01(p2 / 0.18) : 0;
  const recoilK = snapped ? e01((p2 - 0.18) / 0.24) : 0;

  const carolX = !inPutus ? lerp(2.25, 0.14, walkK) : lerp(0.14, -0.62, recoilK);
  const carolZ = !inPutus ? lerp(-2.05, -2.32, walkK) : lerp(-2.32, -2.02, recoilK);
  const hopY = snapped ? Math.sin(clamp01((p2 - 0.18) / 0.20) * Math.PI) * 0.28 : 0;

  const movingIn = !inPutus && p1 < 0.58;
  const ph = phaseOf(2.25 - carolX, 1.66);

  const carolPose: RetroParams = snapped
    ? {
        ...CAROL,
        ...BASE_FRONT,
        ...life(f, 5),
        hat: "none", // topinya terbang terhempas angin roket!
        expr: "kaget",
        sweat: true,
        light: -1,
        mouthOpen: talkAt("s02_putus", 1, f),
        headTilt: -14 + Math.sin(f * 0.45) * 6,
        armL: [-138 + Math.sin(f * 0.65) * 18, -18],
        armR: [138 - Math.sin(f * 0.65) * 18, 18],
        squash: hopY > 0.05 ? -0.08 : 0.04 * Math.sin(f * 0.3),
      }
    : {
        ...CAROL,
        ...(movingIn ? walkSide(ph) : BASE_SIDE),
        ...life(f, 5),
        expr: "takut",
        light: -1,
        pitch: movingIn ? 6 : lerp(14, 24, cutSnip),
        legL: movingIn ? walkSide(ph).legL : [lerp(12, 34, cutSnip), lerp(-18, -52, cutSnip)],
        legR: movingIn ? walkSide(ph).legR : [lerp(8, 26, cutSnip), lerp(-12, -40, cutSnip)],
        armR: movingIn ? [56, 32] : [lerp(72, 66, cutSnip), lerp(24, 8, cutSnip)],
        armL: movingIn ? [42, 26] : [50, 18],
      };

  // Topi merah Carol melayang berputar ke kiri-atas begitu tali putus!
  const hatT = snapped ? clamp01((p2 - 0.18) / 0.75) : 0;
  const hatPos: Vec3 = [
    -0.05 - hatT * 1.45,
    1.56 + Math.sin(hatT * Math.PI * 0.82) * 1.65 - hatT * hatT * 0.4,
    -2.25 + hatT * 0.45,
  ];

  const cardDay = { ...CARD, faceCam: snapped, flip: !snapped };

  return (
    <group>
      <RetroCard p={carolPose} position={[carolX, hopY, carolZ]} height={1.66} card={cardDay} />
      {!snapped && (
        <RetroInHand
          p={carolPose}
          position={[carolX, hopY, carolZ]}
          height={1.66}
          cam={[carolX, 1.0, carolZ + 5]}
          hand="R"
          flip={true}
          off={[-0.08, 0.16, 0.08]}
          rot={[0, Math.PI, 0.06]}
        >
          <ScissorsProp s={1.32} open={lerp(0.46, 0.02, cutSnip)} />
        </RetroInHand>
      )}
      {snapped && (
        <group position={hatPos} rotation={[hatT * 4.5, hatT * 3.2, hatT * 6.0]}>
          <P g={G.cyl(0.24, 0.24, 0.04, 14)} c="#d85a4a" o={1.4} />
          <P g={G.sph(0.16, 12, 10)} c="#d85a4a" o={1.4} position={[0, 0.06, 0]} scale={[1, 0.78, 1]} />
          <P g={G.cyl(0.165, 0.165, 0.035, 14)} c="#241812" o={false} position={[0, 0.03, 0]} />
        </group>
      )}
      {/* Garis angin roket vertikal halus khusus saat sudah tinggi di udara (Y > 4m) */}
      {snapped && p2 > 0.42 && p2 < 0.92 && (
        <group position={[lerp(X_YARD, 1.45, Math.pow(e01((p2 - 0.18) / 0.82), 1.05)), lerp(0.08, 17.5, Math.pow(e01((p2 - 0.18) / 0.82), 1.05)), Z_FLIGHT]}>
          {[-1.15, -0.65, 0.65, 1.15].map((dx, i) => (
            <Box
              key={i}
              s={[0.022, 1.15 + (i % 2) * 0.4, 0.022]}
              c="#e8f6ff"
              o={false}
              p={[dx, -0.6 - ((f * 0.45 + i * 0.7) % 2.2), (i % 2 ? 0.3 : -0.3)]}
              cast={false}
            />
          ))}
        </group>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ Rig Terbang Utama: Kursi + 42 Balon + Larry */
const FlyingLarryRig: React.FC<{ f: number; cam: Cam; chair: ChairState }> = ({ f, cam, chair }) => {
  if (!chair.visible) return null;

  const s01 = f < SCENES.s02_putus.from;
  const s02 = f >= SCENES.s02_putus.from && f < SCENES.s03_naik.from;
  const s03 = f >= SCENES.s03_naik.from && f < SCENES.s04_pesawat.from;
  const s04 = f >= SCENES.s04_pesawat.from && f < SCENES.s05_radio.from;
  const s05 = f >= SCENES.s05_radio.from && f < SCENES.s06_tembak.from;
  const s06 = f >= SCENES.s06_tembak.from && f < SCENES.s07_jatuh.from;
  const s07 = f >= SCENES.s07_jatuh.from && f < SCENES.s08_kabel.from;
  const s08 = f >= SCENES.s08_kabel.from;

  const p2 = prog(f, "s02_putus");
  const p3 = prog(f, "s03_naik");
  const p4 = prog(f, "s04_pesawat");
  const p7 = prog(f, "s07_jatuh");
  const p8 = prog(f, "s08_kabel");

  // Larry tetap duduk di kursi sampai p8 = 0.48 (saat mulai turun dari kabel listrik ke aspal!)
  const larryInChair = !s08 || p8 < 0.48;

  // Pose dinamis Larry sesuai tiap adegan
  const kick = Math.sin(f * 0.85) * 26;
  const shiver = Math.sin(f * 1.9) * 5;
  let larryPose: RetroParams = {
    ...LARRY,
    ...BASE_FRONT,
    ...life(f, 1),
    light: -1,
    legL: [-16, 22],
    legR: [16, -22],
  };

  let holdRight: "none" | "radio" | "soda" | "gun" = "none";
  let holdLeft: "none" | "gun" | "radio" = "none";

  if (s01) {
    larryPose = {
      ...larryPose,
      expr: "nyengir",
      headTilt: -6 + Math.sin(f * 0.14) * 4,
      armL: [-54, -22],
      armR: [56, 20],
      legL: [-18 + Math.sin(f * 0.25) * 10, 24],
      legR: [18 - Math.sin(f * 0.25) * 10, -24],
    };
    holdLeft = "gun";
    holdRight = "radio";
  } else if (s02) {
    const launched = p2 >= 0.18;
    larryPose = {
      ...larryPose,
      expr: launched ? "kaget" : "nyengir",
      sweat: launched,
      headTilt: launched ? -10 + Math.sin(f * 0.7) * 8 : -4,
      armL: launched ? [-74, 34] : [-48, -18],
      armR: launched ? [74, -34] : [48, 18],
      legL: launched ? [-26 + kick, 32] : [-16, 20],
      legR: launched ? [26 - kick, -32] : [16, -20],
      squash: launched ? -0.05 : 0,
    };
  } else if (s03) {
    const showSoda = p3 >= 0.44;
    const sipK = showSoda ? Math.sin(clamp01((p3 - 0.56) / 0.28) * Math.PI) : 0;
    larryPose = {
      ...larryPose,
      expr: sipK > 0.4 ? "senang" : showSoda ? "nyengir" : "meringis",
      mouthOpen: talkAt("s03_naik", 1, f),
      headTilt: shiver * (1 - sipK * 0.6) - sipK * 10,
      armL: [-32, 82],
      armR: showSoda ? [lerp(96, 74, sipK) + shiver * 0.5, lerp(-34, -84, sipK)] : [32, -82],
      legL: [-12, 26],
      legR: [12, -26],
      squash: 0.05 + Math.abs(Math.sin(f * 1.4)) * 0.03,
    };
    if (showSoda) holdRight = "soda";
  } else if (s04) {
    const waveK = e01((p4 - 0.48) / 0.20);
    larryPose = {
      ...larryPose,
      expr: waveK > 0.3 ? "meringis" : "kaget",
      sweat: true,
      turn: 0.58, // menoleh 3/4 kanan ke arah kokpit pesawat!
      look: 0.85,
      headTilt: 6,
      armL: [-54, 24],
      armR: [lerp(54, 146, waveK), lerp(-20, -26 + Math.sin(f * 0.85) * 28, waveK)],
      legL: [-18, 24],
      legR: [18, -24],
    };
  } else if (s05) {
    larryPose = {
      ...larryPose,
      expr: "takut",
      sweat: true,
      mouthOpen: talkAt("s05_radio", 0, f),
      headTilt: -4 + Math.sin(f * 0.25) * 3,
      armL: [-46, 22],
      armR: [84, -92], // mengangkat radio CB tepat di dekat mulut!
      legL: [-14, 22],
      legR: [14, -22],
    };
    holdRight = "radio";
  } else if (s06) {
    // Membidik & menembak 7 balon ke atas dengan hentakan nyata (recoil)!
    const recoil = chair.firing ? -16 : 0;
    larryPose = {
      ...larryPose,
      expr: chair.firing ? "meringis" : "licik",
      headTilt: -14 + recoil * 0.4,
      armL: [-96, -32],
      armR: [124 + recoil, -26 + recoil * 0.5],
      legL: [-16, 22],
      legR: [16, -22],
      squash: chair.firing ? 0.08 : 0,
    };
    holdRight = "gun";
  } else if (s07) {
    const dropped = p7 >= 0.18;
    const dropJug = p7 >= 0.56 && p7 < 0.72;
    larryPose = {
      ...larryPose,
      expr: "kaget",
      sweat: true,
      mouthOpen: talkAt("s07_jatuh", 1, f),
      headTilt: dropped ? 18 : -6,
      armL: [-62, 24],
      armR: dropJug ? [32, 10] : dropped ? [42 + Math.sin(f * 0.8) * 14, 12] : [114, -24],
      legL: [-24 + kick * 0.6, 30],
      legR: [24 - kick * 0.6, -30],
    };
    if (!dropped) holdRight = "gun";
  } else if (s08) {
    const zapping = p8 >= 0.22 && p8 <= 0.44;
    larryPose = {
      ...larryPose,
      expr: zapping ? "kaget" : "takut",
      sweat: true,
      headTilt: zapping ? Math.sin(f * 2.6) * 18 : 8,
      armL: zapping ? [-128, -32] : [-62, 28],
      armR: zapping ? [128, 32] : [62, -28],
      legL: [-22, 28],
      legR: [22, -28],
      squash: zapping ? -0.08 : 0.02,
    };
  }

  // Ayunan bandul jeriken air realistis mengikuti goyangan kursi & angin
  const jugSwing = -chair.roll * 1.15 + Math.sin(f * 0.24) * (s04 || s07 ? 0.24 : 0.09);
  const sodaTilt = s03 ? Math.sin(clamp01((p3 - 0.56) / 0.28) * Math.PI) * 0.65 : 0;

  // Senapan angin jatuh berputar di ruang dunia (s07_jatuh, p >= 0.18) — jatuh bertahap agar terlihat jelas di bawah tangan Larry!
  const gunDropT = s07 && p7 >= 0.18 ? clamp01((p7 - 0.18) / 0.68) : 0;
  const gunDropPos: Vec3 = [
    chair.pos[0] + 0.48 + gunDropT * 0.72,
    chair.pos[1] + 0.68 - gunDropT * gunDropT * 5.2,
    chair.pos[2] + 0.35,
  ];

  // Jeriken air kanan jatuh (s07_jatuh, p >= 0.66)
  const jugDropT = s07 && p7 >= 0.66 ? clamp01((p7 - 0.66) / 0.34) : 0;
  const jugDropPos: Vec3 = [
    chair.pos[0] + 0.56 + jugDropT * 0.45,
    chair.pos[1] + 0.28 - jugDropT * jugDropT * 4.5,
    chair.pos[2] + 0.18,
  ];

  const isColdHigh = chair.pos[1] > 32;
  const cardTint = s08 && p8 >= 0.22
    ? { ...CARD, tint: "#d6e4ff", shade: "#8094b8", faceCam: false, yaw: 0 }
    : isColdHigh
      ? { ...CARD, tint: "#eaf6ff", shade: "#b8d0e8", faceCam: false, yaw: 0 }
      : { ...CARD, faceCam: false, yaw: 0 };

  // Posisi lokal Larry di atas dudukan kursi taman (kaki menjuntai di atas rangka bawah, kepala bebas di bawah balon)
  const larryLocal: Vec3 = [0, 0.15, 0.08];
  const localCam: Vec3 = [0, 1.0, 5.0];

  return (
    <group>
      <group position={chair.pos} rotation={[0, chair.yaw, chair.roll]}>
        <LawnChairProp showJugL={chair.showJugL} showJugR={chair.showJugR} jugSwing={jugSwing} />
        {/* Potongan tali tambang jangkar 3-ruas lentur + bendera peringatan yang menjuntai & melambai di angin -> lalu nyangkut di kabel listrik! */}
        {(f >= atScene("s02_putus", 0.18)) && (
          <group
            position={[-0.37, 0.68, 0.02]}
            rotation={[0, 0, s08 && p8 >= 0.22 ? 0.42 : Math.sin(f * 0.26) * 0.22 - chair.roll * 0.9]}
          >
            <P g={G.tor(0.052, 0.018, 6, 12)} m={TETHER_MAT} o={1.5} rotation={[0, Math.PI / 2, 0]} cast={false} />
            <P g={G.cyl(0.025, 0.024, 0.48, 8)} m={TETHER_MAT} o={1.6} position={[0, -0.24, 0]} cast={false} />
            <P
              g={G.cone(0.082, 0.19, 4)}
              m={FLAG_RED_MAT}
              o={1.2}
              position={[0.045, -0.32, 0.02]}
              rotation={[Math.sin(f * 0.4) * 0.3, 0, Math.PI * 0.85]}
              cast={false}
            />
            <group position={[0, -0.47, 0]} rotation={[0, 0, Math.sin(f * 0.31 - 0.7) * 0.28]}>
              <P g={G.cyl(0.023, 0.021, 0.46, 8)} m={TETHER_MAT} o={1.6} position={[0, -0.23, 0]} cast={false} />
              <group position={[0, -0.45, 0]} rotation={[0, 0, Math.sin(f * 0.37 - 1.4) * 0.34]}>
                <P g={G.cyl(0.020, 0.017, 0.42, 8)} m={TETHER_MAT} o={1.5} position={[0, -0.21, 0]} cast={false} />
              </group>
            </group>
          </group>
        )}
        <BalloonCluster42 f={f} poppedCount={chair.popped} popFlashIdx={chair.popFlash} swayAmp={chair.swayAmp} />
        {larryInChair && (
          <>
            <RetroCard p={larryPose} position={larryLocal} height={1.58} card={cardTint} />
            {holdRight === "radio" && (
              <RetroInHand p={larryPose} position={larryLocal} height={1.58} cam={localCam} hand="R" off={[0.02, 0.04, 0.08]} rot={[0, 0, -0.25 + Math.sin(f * 0.35) * 0.08]}>
                <CbRadioHandset s={1.15} />
              </RetroInHand>
            )}
            {holdRight === "soda" && (
              <RetroInHand p={larryPose} position={larryLocal} height={1.58} cam={localCam} hand="R" off={[0.02, 0.04, 0.08]} rot={[0, 0, sodaTilt]}>
                <SodaCanProp />
              </RetroInHand>
            )}
            {holdRight === "gun" && (
              <RetroInHand
                p={larryPose}
                position={larryLocal}
                height={1.58}
                cam={localCam}
                hand="R"
                off={[0.04, 0.08, 0.10]}
                rot={[0, 0, s06 ? (chair.firing ? 1.24 : 1.15) : 0.45]}
              >
                <BbPelletGun s={1.18} firing={chair.firing} />
              </RetroInHand>
            )}
            {/* Lintasan peluru angin berkilau melesat dari moncong senapan ke balon saat ditembak! */}
            {s06 && chair.firing && (
              <P g={G.cyl(0.016, 0.016, 1.05, 6)} c="#fff49a" o={false} position={[0.42, 2.25, 0.18]} rotation={[0, 0, 0.22]} cast={false} />
            )}
            {holdLeft === "gun" && (
              <RetroInHand p={larryPose} position={larryLocal} height={1.58} cam={localCam} hand="L" off={[-0.08, 0.02, 0.08]} rot={[0, 0, 2.35]}>
                <BbPelletGun s={1.08} />
              </RetroInHand>
            )}
            {/* Kepulan napas dingin di ketinggian 4.900 meter (s03_naik) */}
            {s03 && p3 > 0.28 && (
              <group position={[0.16, 1.30, 0.22]}>
                {[0, 1, 2].map((i) => {
                  const u = ((f * 0.065 + i * 0.33) % 1);
                  const r = 0.05 + u * 0.10;
                  return (
                    <P
                      key={i}
                      g={G.sph(1, 8, 6)}
                      c="#eef8ff"
                      o={false}
                      position={[u * 0.42, u * 0.22, u * 0.15]}
                      scale={[r, r, r]}
                      cast={false}
                    />
                  );
                })}
              </group>
            )}
            {/* Gelombang sinyal radio CB memancar bersih dari ujung antena (tidak menutupi wajah Larry!) */}
            {s05 && (
              <group position={[0.56, 1.38, 0.14]}>
                {[0, 1, 2].map((i) => {
                  const u = ((f * 0.08 + i * 0.33) % 1);
                  const sc = 0.45 + u * 1.15;
                  return (
                    <P
                      key={i}
                      g={G.tor(0.14, 0.012, 6, 18)}
                      c="#58f590"
                      o={false}
                      scale={[sc, sc, sc]}
                      cast={false}
                    />
                  );
                })}
              </group>
            )}
          </>
        )}
      </group>

      {/* Senapan angin terlepas berputar jatuh! */}
      {gunDropT > 0.01 && gunDropT < 0.99 && (
        <BbPelletGun
          p={gunDropPos}
          r={[gunDropT * 3.5, gunDropT * 2.2, gunDropT * 9.5]}
          s={1.25}
        />
      )}
      {/* Jeriken air kanan jatuh! */}
      {jugDropT > 0.01 && jugDropT < 0.99 && (
        <WaterJugProp p={jugDropPos} r={[jugDropT * 3.0, jugDropT * 1.5, jugDropT * 5.2]} s={1.0} />
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ Pesawat Komersial + Pilot & Kopilot (s04_pesawat) */
const AirlinerEncounter: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
  if (!act) return null;
  const p = prog(f, "s04_pesawat");
  // Pesawat melaju dari kanan (+43) -> kokpit berhenti sejajar di KANAN Larry (world cockpit X ~ 21.8 vs Larry X ~ 19.8) -> melesat ke kiri!
  const x =
    p < 0.32
      ? lerp(43.0, 27.6, e01(p / 0.32))
      : p < 0.82
        ? lerp(27.6, 25.8, (p - 0.32) / 0.50)
        : lerp(25.8, 9.0, e01((p - 0.82) / 0.18));
  const y = 53.75 + Math.sin(f * 0.18) * 0.12;
  const z = -6.4;
  const bank = Math.sin(p * Math.PI) * 0.055;

  const pilotPose: RetroParams = {
    ...PILOT,
    ...BASE_FRONT,
    ...life(f, 8),
    expr: "kaget",
    sweat: true,
    turn: -0.52,
    look: -0.7,
    mouthOpen: talkAt("s04_pesawat", 1, f),
    armL: [-110 + Math.sin(f * 0.5) * 14, -28], // menunjuk heboh ke arah Larry!
    armR: [76, -86], // memegang radio kokpit ke mulut!
    headTilt: -8 + Math.sin(f * 0.4) * 5,
    light: -1,
  };
  const kopilotPose: RetroParams = {
    ...KOPILOT,
    ...BASE_FRONT,
    ...life(f, 9),
    expr: "kaget",
    sweat: true,
    turn: -0.48,
    look: -0.7,
    armL: [-136, 48 + Math.sin(f * 0.6) * 10],
    armR: [136, -48 - Math.sin(f * 0.6) * 10],
    headTilt: 8 + Math.sin(f * 0.45) * 4,
    light: -1,
  };

  const cCockpit = { ...CARD, tint: "#f0f6ff", shade: "#a8bcd8", faceCam: false, yaw: 0, realShadow: false };

  return (
    <AirlinerJetProp p={[x, y, z]} bank={bank} s={1.08}>
      <RetroCard p={pilotPose} position={[-4.96, -0.14, 1.24]} height={0.96} card={cCockpit} />
      <RetroInHand p={pilotPose} position={[-4.96, -0.14, 1.24]} height={0.96} cam={[-4.96, 0.4, 5.0]} hand="R" off={[0.02, 0.02, 0.05]}>
        <CbRadioHandset s={0.75} />
      </RetroInHand>
      <RetroCard p={kopilotPose} position={[-4.14, -0.16, 1.24]} height={0.94} card={cCockpit} />
      {/* Panel dashboard bawah kokpit sehingga Pilot & Kopilot tampak duduk rapi di dalam kaca kokpit */}
      <Box s={[2.22, 0.36, 0.14]} c="#f4efe4" o={1.2} p={[-4.55, -0.20, 1.30]} cast={false} />
    </AirlinerJetProp>
  );
};

/* ------------------------------------------------------------------ Aktor Long Beach: Listrik Korslet, Larry Turun, Polisi, Wartawan */
const ActorsLongBeach: React.FC<{ f: number; cam: Cam; act: boolean; isBlackout: boolean }> = ({ f, cam, act, isBlackout }) => {
  if (!act) return null;
  const p8 = prog(f, "s08_kabel");
  const p9 = prog(f, "s09_polisi");
  const inS8 = f >= SCENES.s08_kabel.from && f < SCENES.s09_polisi.from;
  const inS9 = f >= SCENES.s09_polisi.from;

  const showSparks = inS8 && p8 >= 0.21 && p8 <= 0.45;
  const larryOutOfChair = (inS8 && p8 >= 0.48) || inS9;

  // 1) Larry turun dari kursi nyangkut (Y=5.7) ke aspal Long Beach (Y=0.05) tanpa lecet (mendarat jongkok + memantul santai!)
  const dropK = inS8 ? e01((p8 - 0.48) / 0.30) : 1;
  const landSquash = inS8 && p8 >= 0.76 && p8 <= 0.88 ? Math.sin(clamp01((p8 - 0.76) / 0.12) * Math.PI) * 0.18 : 0;
  const larryX = inS9 ? 42.15 : lerp(X_POLE_MID, 42.15, dropK);
  const larryY = inS8 ? lerp(5.4, 0.05, Math.pow(dropK, 1.35)) : 0.05;
  const larryZ = inS8 ? lerp(-3.45, -2.05, dropK) : -2.05;

  const larryTalk9 = inS9 ? talkAt("s09_polisi", 2, f) : 0;
  const larryStreetPose: RetroParams =
    inS8 && dropK < 0.98
      ? {
          ...LARRY,
          ...BASE_FRONT,
          ...life(f, 1),
          expr: "nyengir",
          armL: [-125, -20],
          armR: [125, 20],
          legL: [-16, 28],
          legR: [16, -28],
          squash: -0.07,
          light: -1,
        }
      : {
          ...LARRY,
          ...BASE_FRONT,
          ...life(f, 1),
          expr: !inS9 ? "nyengir" : p9 < 0.34 ? "meringis" : p9 < 0.62 ? "nyengir" : "licik",
          turn: !inS9 ? 0 : p9 < 0.34 ? 0.52 : p9 < 0.62 ? -0.48 : 0.12, // menoleh ke Polisi (kanan), lalu ke Wartawan (kiri), lalu ke kamera!
          look: !inS9 ? 0 : p9 < 0.34 ? 0.65 : p9 < 0.62 ? -0.6 : 0,
          mouthOpen: larryTalk9,
          headTilt: inS9 && p9 >= 0.62 ? 8 : Math.sin(f * 0.14) * 3,
          armL: inS9 && p9 >= 0.62 ? [-56, 72] : [-22, 12],
          armR: inS9 && p9 >= 0.62 ? [112, -26 + Math.sin(f * 0.35) * 14] : [26, -12],
          squash: landSquash,
          light: -1,
        };

  // 2) Polisi Long Beach berlari dari mobil polisi (sideL asli!) -> menoleh 3/4 kiri menggoyang buku aturan & menggaruk topi!
  const polRunK = inS9 ? e01(p9 / 0.22) : 0;
  const polX = lerp(46.6, 43.45, polRunK);
  const polMoving = inS9 && p9 < 0.22;
  const polPh = phaseOf(46.6 - polX, 1.80, true);
  const polTalk = inS9 ? talkAt("s09_polisi", 0, f) : 0;
  const bookShake = Math.sin(f * 0.55) * 0.18;

  const polPose: RetroParams = polMoving
    ? {
        ...POLISI,
        ...runSide(polPh),
        view: "sideL",
        ...life(f, 3),
        expr: "marah",
        sweat: true,
        light: -1,
      }
    : {
        ...POLISI,
        ...BASE_FRONT,
        ...life(f, 3),
        expr: p9 < 0.42 ? "marah" : "kaget",
        sweat: true,
        turn: -0.52,
        look: -0.65,
        mouthOpen: polTalk,
        headTilt: -10 + Math.sin(f * 0.26) * 5,
        armL: [-64 + Math.sin(f * 0.55) * 10, 48], // mengangkat & menggoyang buku aturan penerbangan!
        armR: [152, -116 + Math.sin(f * 0.45) * 14], // menggaruk topi polisi dengan bingung!
        light: -1,
      };

  // 3) Wartawan TV 1982 berjalan dari kiri (sideR!) -> berdiri profil samping kanan menyodorkan mic ke Larry!
  const repWalkK = inS9 ? e01((p9 - 0.28) / 0.18) : 0;
  const repX = lerp(39.4, 41.05, repWalkK);
  const repMoving = inS9 && p9 >= 0.28 && p9 < 0.46;
  const repPh = phaseOf(repX - 39.4, 1.66);
  const repTalk = inS9 ? talkAt("s09_polisi", 1, f) : 0;
  const micToLarry = inS9 ? e01((p9 - 0.58) / 0.10) : 0;

  const repPose: RetroParams = repMoving
    ? {
        ...WARTAWAN,
        ...walkSide(repPh),
        view: "sideR",
        ...life(f, 6),
        expr: "senang",
        armR: [76, 18],
        light: -1,
      }
    : {
        ...WARTAWAN,
        ...BASE_SIDE_R,
        ...life(f, 6),
        expr: repTalk > 0.2 ? "senang" : "nyengir",
        mouthOpen: repTalk,
        pitch: lerp(2, 10, micToLarry),
        headTilt: lerp(-2, 4, micToLarry),
        armL: [-14, 18],
        armR: [lerp(68, 96, micToLarry), lerp(36, 8, micToLarry)], // mic bergeser nyata ke mulut Larry dalam tampak samping kanan!
        light: -1,
      };

  // 4) Warga Long Beach di trotoar (tampak BELAKANG `view: "back"`) mendongak menunjuk kursi yang nyangkut di kabel!
  const wargaBack: RetroParams = {
    ...PENGUNJUNG,
    shirt: "#d49a38",
    hair: "cap",
    glasses: "none",
    ...BASE_BACK,
    headTilt: -8 + Math.sin(f * 0.28) * 4,
    armL: [-28, 12],
    armR: [138 + Math.sin(f * 0.35) * 10, -14], // menunjuk ke atas tiang listrik!
    light: -1,
  };

  const cStreet = isBlackout
    ? { ...CARD, tint: "#d8e6ff", shade: "#7c90b8", faceCam: true }
    : { ...CARD, faceCam: true };

  return (
    <group>
      {/* Percikan korslet kabel listrik & trafo tiang */}
      {showSparks && (
        <>
          <ElectricSpark3D p={[X_POLE_MID, 6.45, Z_WIRE + 0.18]} f={f} />
          <ElectricSpark3D p={[36.55, 5.85, Z_WIRE + 0.22]} f={f + 5} />
        </>
      )}

      {/* Warga tampak belakang menunjuk ke kursi yang tersangkut di kabel saat s08_kabel */}
      {inS8 && p8 >= 0.32 && (
        <RetroCard p={wargaBack} position={[43.48, 0.05, -1.62]} height={1.68} card={cStreet} />
      )}

      {/* Larry di aspal Long Beach */}
      {larryOutOfChair && <RetroCard p={larryStreetPose} position={[larryX, larryY, larryZ]} height={1.72} card={cStreet} />}

      {/* Polisi & Wartawan di s09_polisi */}
      {inS9 && (
        <>
          <RetroCard p={polPose} position={[polX, 0.05, -2.12]} height={1.80} card={cStreet} />
          {!polMoving && (
            <RetroInHand p={polPose} position={[polX, 0.05, -2.12]} height={1.80} cam={cam.pos} hand="L" off={[-0.04, 0.04, 0.08]} rot={[0, 0.2, 0.15 + bookShake]}>
              <RulebookProp />
            </RetroInHand>
          )}
          <RetroCard p={repPose} position={[repX, 0.05, -1.92]} height={1.66} card={cStreet} />
          <RetroInHand p={repPose} position={[repX, 0.05, -1.92]} height={1.66} cam={cam.pos} hand="R" off={[0.04, 0.06, 0.08]} rot={[0, 0, lerp(-0.12, -0.52, micToLarry)]}>
            <ReporterMicProp />
          </RetroInHand>
        </>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ Aktor Museum Dirgantara Smithsonian (s10_museum) */
const ActorsMuseum: React.FC<{ f: number; cam: Cam; act: boolean }> = ({ f, cam, act }) => {
  if (!act) return null;
  const p10 = prog(f, "s10_museum");

  // Pengunjung mengangkat kamera setiap kali hendak menjepret blitz!
  const snapAim = Math.max(
    Math.sin(clamp01((p10 - 0.30) / 0.18) * Math.PI),
    Math.sin(clamp01((p10 - 0.56) / 0.18) * Math.PI),
    Math.sin(clamp01((p10 - 0.78) / 0.18) * Math.PI),
  );
  const flashOn = (p10 > 0.36 && p10 < 0.42) || (p10 > 0.62 && p10 < 0.68) || (p10 > 0.84 && p10 < 0.90);

  // Pengunjung 1 (kiri): tampak SAMPING KANAN (`sideR`) menghadap ke kursi pameran sambil memotret!
  const visSideR: RetroParams = {
    ...PENGUNJUNG,
    ...BASE_SIDE_R,
    ...life(f, 11),
    expr: flashOn ? "kaget" : "senang",
    pitch: 4,
    headTilt: -4 - snapAim * 4,
    armL: [46, 36],
    armR: [lerp(66, 96, snapAim), lerp(28, 42, snapAim)], // mengangkat kamera ke depan mata profil kanan!
    light: -1,
  };
  // Pengunjung 2 (tengah-kanan agak dekat): tampak BELAKANG (`back`) menatap plakat & menunjuk kursi taman di podium!
  const visBack: RetroParams = {
    ...PENGUNJUNG,
    shirt: "#cf6a3c",
    hair: "bob",
    hairColor: "#2e1e18",
    glasses: "none",
    ...BASE_BACK,
    headTilt: -5 + Math.sin(f * 0.25) * 3,
    armL: [-18, 10],
    armR: [122 + Math.sin(f * 0.3) * 10, -18], // menunjuk kagum ke kursi di podium!
    bob: Math.abs(Math.sin(f * 0.22)) * 6,
    light: -1,
  };
  // Pengunjung 3 (kanan): tampak 3/4 KIRI (`turn: -0.52`) tersenyum kagum ke arah pameran & penonton!
  const visTurnL: RetroParams = {
    ...PENGUNJUNG,
    build: "kurus",
    shirt: "#4c78b8",
    collar: true,
    hair: "side",
    hairColor: "#6a3a20",
    ...BASE_FRONT,
    ...life(f, 13),
    turn: -0.52,
    look: -0.65,
    expr: p10 < 0.55 ? "kaget" : "nyengir",
    armL: [-98 + Math.sin(f * 0.28) * 8, -16],
    armR: [20, -10],
    light: -1,
  };

  const cMuseum = { ...CARD, tint: "#fff4e0", shade: "#c6b29a", faceCam: true };

  return (
    <group>
      {/* Kursi Taman "Inspiration I" dipajang megah berputar pelan di atas podium marmer emas (X=67, Y=0.81, Z=-4.2) */}
      <LawnChairProp p={[X_MUSEUM, 0.81, -4.2]} r={[0, 0.22 + p10 * 0.52, 0]} s={1.08} />

      {/* Kilau emas lembut melayang di sekitar podium */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = f * 0.05 + (i / 6) * Math.PI * 2;
        const r = 0.85 + 0.18 * Math.sin(f * 0.1 + i);
        const y = 1.2 + ((f * 0.025 + i * 0.28) % 1.45);
        return (
          <P
            key={i}
            g={G.sph(0.045, 8, 6)}
            c="#ffe682"
            o={false}
            position={[X_MUSEUM + Math.cos(ang) * r, y, -4.2 + Math.sin(ang) * r * 0.65]}
            cast={false}
          />
        );
      })}

      {/* 3 Pengunjung dengan variasi sudut pandang lengkap (Samping Kanan, Belakang, & 3/4 Kiri) */}
      <RetroCard p={visSideR} position={[X_MUSEUM - 0.96, 0.07, -2.02]} height={1.58} card={cMuseum} />
      <RetroInHand p={visSideR} position={[X_MUSEUM - 0.96, 0.07, -2.02]} height={1.58} cam={cam.pos} hand="R" off={[0.05, 0.03, 0.08]}>
        <RetroCameraProp flash={flashOn} />
      </RetroInHand>

      <RetroCard p={visBack} position={[X_MUSEUM + 0.26, 0.07, -1.84]} height={1.52} card={cMuseum} />
      <RetroCard p={visTurnL} position={[X_MUSEUM + 1.00, 0.07, -2.04]} height={1.60} card={cMuseum} />
    </group>
  );
};

/* ------------------------------------------------------------------ Overlay Komik "JEPRET!" saat Tali Dipotong */
const SnipBurstOverlay: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0.01) return null;
  const op = Math.max(0, Math.min(1, Math.sin(Math.min(1, k) * Math.PI) * 1.35));
  const sc = 0.7 + 0.38 * Math.sin(Math.min(1, k * 2.4) * Math.PI * 0.65);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: op }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <g transform={`translate(540, 560) scale(${sc.toFixed(3)})`}>
          <polygon
            points="0,-124 34,-66 106,-98 70,-30 144,-6 76,26 112,86 38,58 10,124 -26,62 -98,90 -66,28 -140,2 -72,-30 -104,-96 -34,-64"
            fill="#ffe448"
            stroke="#1a120e"
            strokeWidth="12"
            strokeLinejoin="round"
          />
          <text
            x="0"
            y="22"
            textAnchor="middle"
            fontFamily="Inter, Arial Black, sans-serif"
            fontWeight="900"
            fontSize="74"
            fill="#d82018"
            stroke="#1a120e"
            strokeWidth="9"
            paintOrder="stroke"
          >
            JEPRET!
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ Lalu Lintas Mobil & Perahu Layar Hidup di Kota Bawah (Panorama Udara) */
const TRAFFIC_CARS: { laneZ: number; y: number; speed: number; offset: number; col: string; dir: 1 | -1 }[] = [
  { laneZ: -32.4, y: 2.84, speed: 0.28, offset: 0, col: "#e84834", dir: 1 },
  { laneZ: -32.4, y: 2.84, speed: 0.28, offset: 28, col: "#f4c842", dir: 1 },
  { laneZ: -32.4, y: 2.84, speed: 0.28, offset: 58, col: "#f4f2ec", dir: 1 },
  { laneZ: -32.4, y: 2.84, speed: 0.28, offset: 88, col: "#3ca8b8", dir: 1 },
  { laneZ: -34.6, y: 2.84, speed: 0.25, offset: 14, col: "#f4f2ec", dir: -1 },
  { laneZ: -34.6, y: 2.84, speed: 0.25, offset: 46, col: "#e88a34", dir: -1 },
  { laneZ: -34.6, y: 2.84, speed: 0.25, offset: 76, col: "#2e5488", dir: -1 },
  { laneZ: -34.6, y: 2.84, speed: 0.25, offset: 106, col: "#e84834", dir: -1 },
  { laneZ: -25.6, y: 0.30, speed: 0.16, offset: 8, col: "#f4c842", dir: 1 },
  { laneZ: -25.6, y: 0.30, speed: 0.16, offset: 52, col: "#3ca8b8", dir: 1 },
  { laneZ: -27.4, y: 0.30, speed: 0.15, offset: 30, col: "#e84834", dir: -1 },
  { laneZ: -39.6, y: 0.30, speed: 0.18, offset: 18, col: "#f4f2ec", dir: 1 },
  { laneZ: -41.4, y: 0.30, speed: 0.17, offset: 64, col: "#f4c842", dir: -1 },
];

const AerialCityTraffic: React.FC<{ f: number; act: boolean }> = ({ f, act }) => {
  if (!act) return null;
  const span = 136; // X: -42..+94
  return (
    <group>
      {TRAFFIC_CARS.map((c, idx) => {
        const u = (((c.offset + f * c.speed * c.dir) % span) + span) % span;
        const x = -42 + u;
        return (
          <group key={idx} position={[x, c.y, c.laneZ]}>
            <Box s={[2.1, 0.56, 1.02]} c={c.col} o={false} cast={false} />
            <Box s={[1.15, 0.40, 0.88]} c="#f6f2e8" o={false} p={[0, 0.38, 0]} cast={false} />
          </group>
        );
      })}
      {/* 3 Perahu layar bergerak halus membelah Teluk Pasifik */}
      {[0, 1, 2].map((i) => {
        const bx = -20 + i * 32 + Math.sin(f * 0.02 + i * 2) * 6.5 + f * 0.035 * (i % 2 === 0 ? 1 : -1);
        const bz = -90 - i * 8;
        return (
          <group key={`sb${i}`} position={[bx, 0.25, bz]}>
            <Box s={[2.6, 0.52, 1.0]} c="#ffffff" o={false} cast={false} />
            <Box s={[1.5, 3.1, 0.12]} c="#fff8ea" o={false} p={[0, 1.7, 0]} cast={false} />
          </group>
        );
      })}
    </group>
  );
};

/* ================================================================== */
/* KAMERA FREESTYLE MULTI-POV (DOUBLE-SMOOTHED, ROLL = 0 SELAMANYA!)  */
/* ================================================================== */
// [frame, posX, posY, posZ, lookX, lookY, lookZ, fov]
const buildCamKeys = (): CamKey[] => [
  // s01_hook: HERO WIDE halaman San Pedro -> dolly turun menyorot jelas TALI JANGKAR TEBAL BERBENDERA & Carol!
  [0,                             0.85,  1.52,  4.45,   0.20,  2.25, -2.80, 62],
  [atScene("s01_hook", 0.48),     0.40,  1.36,  3.20,   0.05,  1.55, -2.80, 58],
  [atScene("s01_hook", 0.90),     0.05,  1.06,  1.55,  -0.12,  0.86, -2.75, 52],

  // s02_putus: MACRO GUNTING POTONG TALI -> mundur tangkap topi terbang -> AERIAL CRANE CHASE menunduk ke kota San Pedro!
  [atScene("s02_putus", 0.14),   -0.08,  0.90,  0.35,  -0.15,  0.76, -2.68, 50],
  [atScene("s02_putus", 0.36),    0.25,  2.15,  3.80,   0.35,  2.80, -2.65, 62],
  [atScene("s02_putus", 0.68),    1.65, 11.40,  4.20,   1.15,  9.80, -3.10, 60],
  [atScene("s02_putus", 0.96),    2.15, 20.60,  3.95,   1.35, 17.60, -3.20, 60],

  // s03_naik: AERIAL 3/4 HIGH-ANGLE (kota, kolam renang, pelabuhan & tol ramai di bawah!) -> CLOSE-UP kaleng soda di 4.900 M!
  [atScene("s03_naik", 0.32),     6.60, 31.80,  4.40,   5.30, 28.00, -3.20, 60],
  [atScene("s03_naik", 0.68),    12.20, 47.40,  3.80,  10.70, 43.20, -3.20, 58],
  [atScene("s03_naik", 0.94),    13.35, 53.35,  1.15,  14.15, 52.10, -2.80, 52],

  // s04_pesawat: AERIAL HELICOPTER POV: Larry + Pesawat Komersial berlatar Teluk Pasifik, Kapal Kargo & Gedung Long Beach!
  [atScene("s04_pesawat", 0.18), 18.40, 56.60,  5.20,  20.60, 53.10, -4.40, 62],
  [atScene("s04_pesawat", 0.56), 20.30, 55.65,  3.35,  20.75, 53.35, -5.20, 58],
  [atScene("s04_pesawat", 0.88), 22.80, 56.10,  3.10,  22.50, 53.40, -4.40, 58],

  // s05_radio: CLOSE-UP AERIAL LARRY KONTAK RADIO CB (gedung, laut & awan 3D ramai di belakang!)
  [atScene("s05_radio", 0.20),   24.85, 54.85,  1.15,  25.55, 53.45, -2.80, 52],
  [atScene("s05_radio", 0.82),   28.20, 54.80,  1.30,  27.80, 53.35, -2.80, 52],

  // s06_tembak: SUDUT HERO BIDIK SENAPAN & 42 TALI BALON JELAS BERLATAR AWAN 3D & PUNCAK PEGUNUNGAN!
  [atScene("s06_tembak", 0.18),  29.50, 52.10,  2.75,  29.80, 53.60, -2.80, 60],
  [atScene("s06_tembak", 0.56),  31.60, 50.30,  2.85,  31.30, 52.00, -2.80, 60],
  [atScene("s06_tembak", 0.92),  33.60, 47.90,  2.85,  33.30, 49.30, -2.80, 60],

  // s07_jatuh: STEEP AERIAL LOOK-DOWN: Senapan & jeriken jatuh menembus awan tepat di atas padatnya kota Long Beach!
  [atScene("s07_jatuh", 0.24),   35.40, 45.60,  3.80,  34.90, 41.20, -2.90, 62],
  [atScene("s07_jatuh", 0.52),   37.40, 37.80,  3.90,  36.80, 33.00, -3.00, 62],
  [atScene("s07_jatuh", 0.82),   39.60, 28.40,  4.10,  38.90, 23.60, -3.20, 62],

  // s08_kabel: HIGH-ANGLE DIVE KE KABEL LISTRIK -> PUSH-IN KORSLET BLACKOUT -> CRANE DROP IKUTI LARRY LOMPAT KE ASPAL!
  [atScene("s08_kabel", 0.16),   40.60, 10.80,  4.80,  41.80,  6.80, -3.65, 60],
  [atScene("s08_kabel", 0.34),   42.40,  6.70,  4.20,  42.00,  6.10, -3.85, 58],
  [atScene("s08_kabel", 0.66),   42.20,  3.10,  3.80,  42.10,  2.40, -2.60, 58],
  [atScene("s08_kabel", 0.94),   42.20,  1.45,  2.85,  42.15,  1.25, -2.10, 56],

  // s09_polisi: STREET DOLLY-PAN: Polisi garuk kepala -> Wartawan todong mic -> DUO HERO Wartawan & Larry nyengir licik!
  [atScene("s09_polisi", 0.22),  43.40,  1.48,  2.40,  42.85,  1.28, -2.10, 56],
  [atScene("s09_polisi", 0.52),  41.55,  1.42,  2.15,  41.65,  1.24, -2.05, 54],
  [atScene("s09_polisi", 0.80),  41.85,  1.38,  2.05,  41.75,  1.24, -2.05, 54],
  [atScene("s09_polisi", 0.97),  46.80,  1.85,  2.40,  51.50,  1.65, -2.20, 58],

  // s10_museum: GLIDE JALAN -> MENEMBUS PINTU KACA MUSEUM SMITHSONIAN (dissolve mulus!) -> HERO PUSH-IN PODIUM EMAS!
  [atScene("s10_museum", 0.16),  56.80,  2.05,  1.30,  64.50,  1.85, -3.60, 58],
  [atScene("s10_museum", 0.44),  65.60,  1.95,  3.05,  67.00,  1.90, -4.40, 58],
  [atScene("s10_museum", 0.74),  67.35,  1.72,  2.60,  67.00,  1.82, -4.40, 58],
  [atScene("s10_museum", 0.96),  67.00,  1.66,  2.25,  67.00,  1.76, -4.35, 58],
  [KURSI_BALON_FRAMES,           67.00,  1.66,  2.25,  67.00,  1.76, -4.35, 58],
];

const CAM_KEYS = buildCamKeys();

export const kamKursiBalon = (f: number): Cam => {
  let cam = evaluateCamKeys(CAM_KEYS, f, KURSI_BALON_FRAMES, 6);
  cam = addSteadicamBreathing(cam, f, 0.025, 0.020, 0.09, 0.12, 0.35);

  // Getaran tajam saat tali dipotong & roket meluncur
  cam = addTremor(cam, f, atScene("s02_putus", 0.17), atScene("s02_putus", 0.40), {
    amp: 0.085,
    freqX: 2.8,
    freqY: 3.5,
    ratioY: 0.9,
    lookFactor: 0.65,
    decay: true,
  });

  // Turbulensi saat pesawat komersial melintas rapat di samping Larry
  cam = addTremor(cam, f, atScene("s04_pesawat", 0.35), atScene("s04_pesawat", 0.76), {
    amp: 0.052,
    freqX: 2.4,
    freqY: 3.1,
    ratioY: 0.85,
    lookFactor: 0.6,
  });

  // Getaran korslet listrik & blackout Long Beach!
  cam = addTremor(cam, f, atScene("s08_kabel", 0.21), atScene("s08_kabel", 0.42), {
    amp: 0.095,
    freqX: 3.2,
    freqY: 3.9,
    ratioY: 0.9,
    lookFactor: 0.72,
    decay: true,
  });

  return cam;
};

/* ================================================================== */
/* KOMPONEN DUNIA UTAMA: TERBANG 4.900 M PAKAI KURSI TAMAN            */
/* ================================================================== */
export const KompleksKursiBalon: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cam = kamKursiBalon(f);
  const cx = cam.pos[0];
  const cy = cam.pos[1];

  const chair = evalChairState(f);

  const p2 = prog(f, "s02_putus");
  const p8 = prog(f, "s08_kabel");
  const p9 = prog(f, "s09_polisi");
  const p10 = prog(f, "s10_museum");

  // Status blackout: padam serentak tepat saat BZZZT! di s08_kabel (p >= 0.24) sampai kamera masuk museum
  const isBlackout = f >= atScene("s08_kabel", 0.24) && cx < 57.5;
  const inMuseum = cx >= 55.0;
  const sirenPhase = Math.floor(f / 5) % 2 === 0;

  // Fasad kaca kiri Museum Smithsonian (X=59) melarut halus saat kamera meluncur masuk
  const museumFrontOpacity = 1 - smoothRamp(f, atScene("s10_museum", 0.06), atScene("s10_museum", 0.24));

  // HUD Ketinggian (tampil dari melesat s02_putus sampai mendarat s08_kabel!)
  const showAlt = f >= atScene("s02_putus", 0.28) && f < atScene("s08_kabel", 0.24);
  const altMeters = Math.max(0, Math.min(4900, Math.round((Math.max(0, chair.pos[1] - 0.1) / 52.8) * 4900)));
  const altTemp = Math.round(lerp(24, -8, clamp01(altMeters / 4900)));
  const altWarn = altMeters >= 3400;

  // HUD Radar Long Beach (tampil di s05_radio & akhir s04_pesawat)
  const showRadar = (inScene(f, "s04_pesawat") && prog(f, "s04_pesawat") > 0.65) || inScene(f, "s05_radio", 0, -4);

  // Overlay komik JEPRET! & BZZZT!
  const snipK = inScene(f, "s02_putus") && p2 >= 0.17 && p2 <= 0.34 ? clamp01((p2 - 0.17) / 0.17) : 0;
  const zapK = inScene(f, "s08_kabel") && p8 >= 0.21 && p8 <= 0.39 ? clamp01((p8 - 0.21) / 0.18) : 0;

  // Kilat blitz kamera wartawan (s09) & pengunjung museum (s10)
  const flashPulse = (p: number, ts: number[]) =>
    ts.reduce((m, t) => Math.max(m, Math.max(0, 1 - Math.abs(p - t) / 0.045)), 0);
  const camFlash = inScene(f, "s09_polisi")
    ? flashPulse(p9, [0.70, 0.81, 0.91])
    : inScene(f, "s10_museum")
      ? flashPulse(p10, [0.39, 0.65, 0.87])
      : 0;

  const skyPal: "siang" | "senja" | "malam" = isBlackout ? "malam" : "siang";
  const bgHex = inMuseum ? "#201a16" : isBlackout ? "#0d1326" : cy > 30 ? "#3d7bd4" : "#8ec6f4";
  // Turunkan cakrawala kubah langit jauh ke bawah saat di udara agar latar hanya menampilkan panorama 3D kota/laut/pegunungan + langit biru!
  const skyDrop = clamp01((cy - 6.0) / 14.0) * 620;
  const skyAt: Vec3 = [cam.pos[0], cam.pos[1] - skyDrop, cam.pos[2]];

  return (
    <AbsoluteFill style={{ background: bgHex }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 1400, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        {!inMuseum && <RetroSky at={skyAt} pal={skyPal} sunU={0.34} />}

        {/* Pencahayaan global yang berubah mulus: Siang California -> Udara Dingin 4.900m -> Blackout Malam -> Galeri Emas Museum */}
        <hemisphereLight
          args={
            inMuseum
              ? ["#fff2d6", "#7a6852", 1.25]
              : isBlackout
                ? ["#46649c", "#1a2034", 0.62]
                : cy > 30
                  ? ["#cde8ff", "#6688b4", 1.22]
                  : ["#e4f2ff", "#7fa26c", 1.25]
          }
        />

        {!inMuseum && !isBlackout && (
          <directionalLight position={[cx - 14, cy + 24, 14]} intensity={3.2} color={cy > 30 ? "#eef6ff" : "#fff1d0"} castShadow />
        )}

        {/* Pencahayaan Long Beach saat Blackout: hanya sirine polisi merah-biru & kilat korslet */}
        {isBlackout && (
          <>
            <pointLight
              position={[47.2, 2.2, -1.5]}
              intensity={sirenPhase ? 6.5 : 1.5}
              distance={14}
              decay={1.4}
              color="#ff3628"
            />
            <pointLight
              position={[47.6, 2.2, -1.5]}
              intensity={sirenPhase ? 1.5 : 6.5}
              distance={14}
              decay={1.4}
              color="#2e82ff"
            />
            <pointLight position={[42.0, 3.2, 1.2]} intensity={2.2} distance={10} decay={1.4} color="#a4c4ff" />
            {zapK > 0.05 && <pointLight position={[X_POLE_MID, 6.5, -3.2]} intensity={14 * zapK} distance={18} decay={1.2} color="#86eeff" />}
          </>
        )}

        {/* Pencahayaan Galeri Emas Museum Dirgantara Smithsonian */}
        {inMuseum && (
          <>
            <pointLight position={[X_MUSEUM, 5.2, -3.6]} intensity={5.4} distance={15} decay={1.2} color="#ffe09e" />
            <pointLight position={[X_MUSEUM - 3.6, 4.2, -1.8]} intensity={3.4} distance={13} decay={1.3} color="#fff5e0" />
            <pointLight position={[X_MUSEUM + 3.6, 4.2, -1.8]} intensity={3.4} distance={13} decay={1.3} color="#fff5e0" />
            <pointLight position={[X_MUSEUM, 2.8, -5.6]} intensity={2.8} distance={11} decay={1.3} color="#ffd074" />
          </>
        )}

        <BlenderKursiBalonWorld museumFrontOpacity={museumFrontOpacity} isBlackout={isBlackout} sirenPhase={sirenPhase} />
        <AerialCityTraffic f={f} act={!inMuseum && !isBlackout && cy > 7.5} />

        {/* Aktor per zona (di-cull saat kamera jauh agar render cepat!) */}
        <TetherRopeYard f={f} chairPos={chair.pos} />
        <ActorsYard f={f} cam={cam} act={f < SCENES.s03_naik.from + 12} />
        <FlyingLarryRig f={f} cam={cam} chair={chair} />
        <AirlinerEncounter f={f} act={inScene(f, "s04_pesawat", 6, 6)} />
        <ActorsLongBeach f={f} cam={cam} act={cx > 30 && cx < 61} isBlackout={isBlackout} />
        <ActorsMuseum f={f} cam={cam} act={cx > 50} />

        <CinePost look={{ exposure: isBlackout ? 1.02 : 1.06, env: 0.22, ao: 1.05, aoRadius: 0.85, bloom: isBlackout ? 0.52 : 0.36 }} />
      </ThreeCanvas>

      {/* Vignet lembut sinematik */}
      <AbsoluteFill
        style={{
          background: isBlackout
            ? "radial-gradient(115% 85% at 50% 42%, rgba(90,140,255,0.06), rgba(6,10,22,0.34))"
            : "radial-gradient(120% 80% at 50% 35%, rgba(255,235,190,0.07), rgba(18,22,38,0.16))",
          mixBlendMode: "soft-light",
          pointerEvents: "none",
        }}
      />

      {/* HUD & Efek Komik SVG Murni */}
      {showAlt && <AltimeterHud meters={altMeters} tempC={altTemp} warning={altWarn} />}
      {showRadar && <RadarHud f={f} />}
      <SnipBurstOverlay k={snipK} />
      <ElectricZapOverlay k={zapK} />
      <CameraFlashOverlay strength={camFlash} />
    </AbsoluteFill>
  );
};
