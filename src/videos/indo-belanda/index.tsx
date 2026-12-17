/* ================================================================== */
/* "GIMANA KALO INDONESIA MENJAJAH BELANDA?" v3                       */
/* Kamera Interaktif (drone crane, swoop-dive, orbit, impact shake) + */
/* Dunia 3D Luas 110×80 m + Tokoh Super Ekspresif (RMS lip-sync,      */
/* tanganAt, hits, squash-jump, 12+ warga kerumunan & motor melintas) */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { ComicVfx } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";
import { RetroCard, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import type { Tangan } from "../../characters/drawRetro";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { SUN_DIR, skyMat, useSkyEnv, clamp01, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { Pejalan, MotorLewat } from "../../kits/kampung-modern";
import { lompatY } from "../lompat-bareng/dunia";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import AMPLOP from "./data/amplop.json";
import { LAKSAMANA, LAKSAMANA_WARUNG, JAN, PIETER, WARGA_KANAL, KURIR_SOTO } from "./cast";
import { DuniaIndoBelanda } from "./dunia";
import {
  L,
  TOTAL,
  camAt,
  shakeAt,
  CROWD_DEMO,
  koperasiOnAt,
  tulipOnAt,
  rondaOnAt,
  warungOnAt,
  demoOnAt,
  laksamanaAt,
  janAt,
  pieterAt,
} from "./kamera";

export const IB_FRAMES: number = TOTAL;
export const IB_AUDIO = "audio/indo_belanda_master.mp3";
const FPS = 30;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const { ls } = L;
const RMS: number[] = (AMPLOP as { rms?: number[] }).rms ?? [];

const SUBS = buildSubs(TIMING as Timing, [
  "jong", "jawa", "delapan", "puluh", "belanda", "indonesia", "menjajah",
  "amsterdam", "gedung", "voc", "koperasi", "nusantara", "pala",
  "cengkih", "tanam", "paksa", "tulip", "keju", "batavia",
  "kincir", "pos", "ronda", "pecel", "lele", "kamus", "warung", "soto",
  "rendang", "sambal", "merdeka", "resep", "pedas", "komentar",
]);

const CARD_PBR = {
  ...CARD,
  faceCam: true,
  tint: "#fffdf8",
  shade: "#b8b4cc",
  rim: "#fde68a",
  lightSide: 1,
  contactShadow: true,
};

/** Bentuk tangan ekspresif per jendela frame */
const tanganAt = (f: number, jadwal: [number, number, Tangan, "L" | "R" | "LR"][]): Partial<RetroParams> => {
  const o: Partial<RetroParams> = {};
  for (const [a, b, t, s] of jadwal) {
    if (f >= a && f < b) {
      if (s !== "R") o.handL = t;
      if (s !== "L") o.handR = t;
    }
  }
  return o;
};

/** Pose lompat heboh dengan squash-and-stretch + tangan terangkat tinggi */
const poseLompat = (p: RetroParams, t: number, tinggi = 0.45): { p: RetroParams; y: number } => {
  const j = lompatY(t, tinggi);
  if (t < 0 || t > 30) return { p, y: 0 };
  const naik = t >= 6 && t < 22;
  return {
    p: {
      ...p,
      squash: j.sq,
      armL: naik ? [155, 12] : t < 6 ? [-40, 10] : [75, 20],
      armR: naik ? [162, 12] : t < 6 ? [-35, 10] : [82, 20],
      legL: naik ? [22, -42] : [38, -68],
      legR: naik ? [-12, -32] : [34, -62],
      mouthOpen: naik ? 0.8 : 0.25,
    } as RetroParams,
    y: j.y,
  };
};

const Scene3D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const sh = shakeAt(f);
  const env = useSkyEnv();
  const sky = useMemo(() => skyMat(4.0, SUN_DIR), []);
  const tinggi = cam.pos[1] > 7.5;
  const amp = RMS[Math.min(f, Math.max(0, RMS.length - 1))] ?? 0;

  const stand = (
    base: RetroParams,
    st: Stance,
    moods: [number, Mood][],
    seed: number,
    gestures: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [],
    extra: Partial<RetroParams> = {},
    hits: [number, "nod" | "shake" | "tilt", number][] = [],
  ) =>
    ({
      ...base,
      ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }),
      ...faceAt(f, { moods, fps: FPS, seed: seed + 11, hits }),
      ...extra,
    }) as RetroParams;

  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);

  // ---- LAKSAMANA NUSANTARA (super ekspresif: menunjuk, lompat semangat, jempol, lip-sync!) ----
  const lk = laksamanaAt(f);
  const lkBase = f >= ls(11) && f < ls(14) ? LAKSAMANA_WARUNG : LAKSAMANA;
  const lkMood: [number, Mood][] = [
    [0, "bangga"],
    [ls(2), "nyengir"],
    [ls(5), "bangga"],
    [ls(7), "curiga"],
    [ls(8), "tertawa"],
    [ls(10), "senang"],
    [ls(11), "bangga"],
    [ls(14), "kaget"],
    [ls(16), "nyengir"],
    [ls(17), "tertawa"],
  ];
  const lkHits: [number, "nod" | "shake" | "tilt", number][] = [
    [ls(0) + 12, "nod", 1],
    [ls(5) + 10, "nod", 1],
    [ls(7) + 8, "shake", 1],
    [ls(14) + 6, "tilt", 1],
    [ls(17) + 6, "nod", 1],
  ];
  const lkMouth = f < ls(3) || (f >= ls(5) && f < ls(7)) || f >= ls(17) ? Math.min(0.85, amp * 1.15) : undefined;
  let lkP = stand(
    lkBase,
    f >= ls(17) ? "senang" : "tegak",
    lkMood,
    3,
    [
      [ls(1) + 4, "tunjuk", 1],
      [ls(5) + 4, "emph", 1],
      [ls(6) + 6, "shrug", 0.9],
      [ls(10) + 4, "wave", 1],
      [ls(17) + 4, "cheer", 1],
      [ls(18) + 4, "wave", 1],
    ],
    {
      ...(lkMouth !== undefined ? { mouthOpen: lkMouth } : {}),
      ...tanganAt(f, [
        [ls(0), ls(2), "tunjuk", "R"],
        [ls(5), ls(7), "jempol", "L"],
        [ls(10), ls(11), "telapak", "LR"],
        [ls(17), TOTAL, "jempol", "LR"],
      ]),
    },
    lkHits,
  );
  const lkHop = f >= ls(17) ? poseLompat(lkP, (f - ls(17)) % 36, 0.36) : { p: lkP, y: 0 };
  const lkA = kerja(lkHop.p, "laksamana");

  // ---- JAN (Warga Belanda 1 — kaget lompat mundur, keringetan cangkul tulip, ketawa beli soto, lompat demo rendang!) ----
  const jn = janAt(f);
  const jnMood: [number, Mood][] = [
    [0, "datar"],
    [ls(3), "kaget"],
    [ls(4), "takut"],
    [ls(7), "sedih"],
    [ls(8), "takut"],
    [ls(11), "senang"],
    [ls(13), "tertawa"],
    [ls(15), "senang"],
    [ls(16), "bangga"],
    [ls(17), "tertawa"],
  ];
  const jnHits: [number, "nod" | "shake" | "tilt", number][] = [
    [ls(3) + 12, "shake", 1],
    [ls(4) + 6, "tilt", 1],
    [ls(13) + 8, "nod", 1],
    [ls(16) + 8, "nod", 1],
  ];
  const jnP = stand(
    JAN,
    f >= ls(16) ? "senang" : "santai",
    jnMood,
    7,
    [
      [ls(4) + 4, "shrug", 1],
      [ls(13) + 4, "emph", 1],
      [ls(16) + 4, "cheer", 1],
      [ls(18) + 4, "cheer", 1],
    ],
    {
      sweat: (f >= ls(3) && f < ls(10)) || (f >= ls(15) && f < ls(16)),
      dizzy: f >= ls(3) + 12 && f < ls(4) + 18,
      ...tanganAt(f, [
        [ls(3), ls(5), "telapak", "LR"],
        [ls(13), ls(14), "jempol", "R"],
        [ls(16), TOTAL, "genggam", "LR"],
      ]),
    },
    jnHits,
  );
  const jnShockHop = f >= ls(3) + 10 && f < ls(3) + 40 ? poseLompat(jnP, f - (ls(3) + 10), 0.34) : f >= ls(16) ? poseLompat(jnP, (f - ls(16)) % 32, 0.42) : { p: jnP, y: 0 };
  const jnA = kerja(jnShockHop.p, "jan");

  // ---- PIETER (Warga Belanda 2 — syok, angkut peti keju, kepedasan rendang & selebrasi!) ----
  const pt = pieterAt(f);
  const ptMood: [number, Mood][] = [
    [0, "datar"],
    [ls(3), "kaget"],
    [ls(4), "takut"],
    [ls(8), "sedih"],
    [ls(13), "senang"],
    [ls(14), "kaget"],
    [ls(15), "tertawa"],
    [ls(16), "bangga"],
    [ls(17), "tertawa"],
  ];
  const ptHits: [number, "nod" | "shake" | "tilt", number][] = [
    [ls(3) + 14, "shake", 1],
    [ls(15) + 4, "shake", 1],
    [ls(17) + 8, "nod", 1],
  ];
  const ptP = stand(
    PIETER,
    f >= ls(16) ? "senang" : "santai",
    ptMood,
    13,
    [
      [ls(15) + 4, "emph", 1],
      [ls(16) + 6, "cheer", 1],
      [ls(18) + 2, "cheer", 1],
    ],
    {
      sweat: (f >= ls(8) && f < ls(10)) || (f >= ls(15) && f < ls(17)),
      ...tanganAt(f, [
        [ls(3), ls(5), "telapak", "LR"],
        [ls(15), ls(16), "jempol", "LR"],
        [ls(16), TOTAL, "genggam", "LR"],
      ]),
    },
    ptHits,
  );
  const ptHop = f >= ls(3) + 14 && f < ls(3) + 44 ? poseLompat(ptP, f - (ls(3) + 14), 0.3) : f >= ls(16) + 6 ? poseLompat(ptP, (f - ls(16) - 6) % 34, 0.38) : { p: ptP, y: 0 };
  const ptA = kerja(ptHop.p, "pieter");

  // VFX komik padat di momen punchline
  const vfxDok = f >= ls(3) + 10 && f < ls(3) + 42;
  const vfxDeal = f >= ls(6) + 6 && f < ls(6) + 34;
  const vfxSoto = f >= ls(13) + 6 && f < ls(13) + 34;
  const vfxPedas = f >= ls(15) + 4 && f < ls(15) + 38;
  const vfxMerdeka = f >= ls(16) + 8 && f < ls(16) + 44;

  // Grading sinematik Tank Doormat berubah halus mengikuti busur cerita
  const grade = tinggi
    ? { shadows: "#3a4c78", highlights: "#ffe0b0", amount: 0.25 }
    : f < ls(3)
    ? { shadows: "#3a4c74", highlights: "#ffdca8", amount: 0.28 }
    : f < ls(10)
    ? { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.30 }
    : f < ls(16)
    ? { shadows: "#424868", highlights: "#ffcf8c", amount: 0.31 }
    : { shadows: "#4a3c70", highlights: "#ffcf88", amount: 0.34 };

  return (
    <>
      <Rig cam={cam} shake={sh} />
      <fogExp2 attach="fog" args={["#f0c999", tinggi ? 0.0055 : 0.0078]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.96]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 42, cam.look[1] + SUN_DIR[1] * 42, cam.look[2] + SUN_DIR[2] * 42]}
        target-position={[cam.look[0], cam.look[1] * 0.5, cam.look[2]]}
        intensity={4.0}
        color="#ffc98c"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={tinggi ? -34 : -22}
        shadow-camera-right={tinggi ? 34 : 22}
        shadow-camera-top={tinggi ? 34 : 22}
        shadow-camera-bottom={tinggi ? -34 : -22}
        shadow-camera-near={1}
        shadow-camera-far={135}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* Langit Golden Hour standar Tank Doormat + Awan lukis */}
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={420}>
          <sphereGeometry args={[1, 32, 16]} />
        </mesh>
        <LangitBiru strength={1} />
      </group>
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={0} f={f} />

      <DuniaIndoBelanda
        f={f}
        jongDockStart={ls(0)}
        jongDockHit={ls(3) + 12}
        palaStart={ls(6) + 2}
        kejuStart={ls(8) + 6}
        kejuEnd={ls(10) - 2}
        koperasiOn={koperasiOnAt(f)}
        tulipOn={tulipOnAt(f)}
        rondaOn={rondaOnAt(f)}
        warungOn={warungOnAt(f)}
        demoOn={demoOnAt(f)}
        konfetiStart={ls(16) + 10}
      />

      {/* 3 TOKOH UTAMA (super ekspresif, gerak terus, melompat, squash & lip-sync!) */}
      {lk.ada && <RetroCard p={lkA.p} props={lkA.props} position={[lk.at[0], lk.at[1] + lkHop.y, lk.at[2]]} height={1.68} card={CARD_PBR} />}
      {jn.ada && <RetroCard p={jnA.p} props={jnA.props} position={[jn.at[0], jn.at[1] + jnShockHop.y, jn.at[2]]} height={1.66} card={CARD_PBR} />}
      {pt.ada && <RetroCard p={ptA.p} props={ptA.props} position={[pt.at[0], pt.at[1] + ptHop.y, pt.at[2]]} height={1.64} card={CARD_PBR} />}

      {/* KERUMUNAN WARGA HIDUP YANG IKUT BEREAKSI (Pelabuhan, Ladang Tulip, Warung & Demo Rendang Merdeka!) */}
      {f >= ls(15) - 6 &&
        CROWD_DEMO.map(([cx, cz], i) => {
          const w = WARGA_KANAL[i % WARGA_KANAL.length];
          const base = stand(
            w,
            "senang",
            [[0, "senang"], [ls(16), "tertawa"]],
            30 + i,
            [[ls(16) + (i % 4) * 5, "cheer", 1]],
            { handL: "genggam", handR: "genggam" },
          );
          const hop = f >= ls(16) ? poseLompat(base, (f - ls(16) + i * 7) % 32, 0.36 + (i % 3) * 0.06) : { p: base, y: 0 };
          return <RetroCard key={`cd${i}`} p={hop.p} position={[cx, 0.29 + hop.y, cz]} height={w.tinggi} card={CARD_PBR} />;
        })}

      {/* Warga tambahan di Ladang Tulip & Warung agar tiap distrik ramai hidup! */}
      {f >= ls(7) && f < ls(10) && (
        <>
          <RetroCard p={stand(WARGA_KANAL[4], "santai", [[0, "sedih"]], 44, [[ls(8), "shrug", 1]], { sweat: true })} position={[7.2, 0.29, 2.3]} height={1.6} card={CARD_PBR} />
          <RetroCard p={stand(WARGA_KANAL[5], "santai", [[0, "kaget"]], 45, [[ls(9), "emph", 1]], { sweat: true })} position={[12.8, 0.29, 2.2]} height={1.62} card={CARD_PBR} />
        </>
      )}
      {f >= ls(11) && f < ls(14) && (
        <>
          <RetroCard p={stand(WARGA_KANAL[6], "duduk", [[0, "tertawa"]], 46, [[ls(12), "cheer", 1]])} position={[-15.3, 0.14, 1.35]} height={1.58} card={CARD_PBR} />
          <RetroCard p={stand(WARGA_KANAL[7], "senang", [[0, "senang"]], 47, [[ls(13), "wave", 1]])} position={[-19.5, 0.29, 1.7]} height={1.6} card={CARD_PBR} />
        </>
      )}

      {/* WARGA PEJALAN & MOTOR MELINTAS (gerakan latar terus aktif di seluruh kota!) */}
      <Pejalan f={f} j={{ who: WARGA_KANAL[0], dari: [-22, 0.29, -0.55], ke: [20, 0.29, -0.55], mulai: 0, durasi: 620, seed: 11 }} />
      <Pejalan f={f} j={{ who: WARGA_KANAL[1], dari: [22, 0.29, 3.6], ke: [-22, 0.29, 3.6], mulai: 140, durasi: 680, seed: 22 }} />
      <Pejalan f={f} j={{ who: WARGA_KANAL[2], dari: [20, 0.29, -0.65], ke: [-20, 0.29, -0.65], mulai: 480, durasi: 620, seed: 33 }} />
      <Pejalan f={f} j={{ who: WARGA_KANAL[3], dari: [-22, 0.29, 4.2], ke: [22, 0.29, 4.2], mulai: 720, durasi: 640, seed: 44 }} />
      <MotorLewat f={f} z={8.8} x0={-32} x1={32} mulai={20} durasi={140} jeda={240} pengendara={KURIR_SOTO} />
      <MotorLewat f={f} z={10.2} x0={32} x1={-32} mulai={180} durasi={150} jeda={260} pengendara={WARGA_KANAL[8]} />

      {/* VFX KOMIK EKSPRESIF SINKRON NARASI */}
      {vfxDok && <ComicVfx kind="bam" position={[jn.at[0], 2.45, jn.at[2]]} progress={clamp01((f - ls(3) - 10) / 30)} size={0.92} label="WOAH?!" />}
      {vfxDeal && <ComicVfx kind="bam" position={[-6.8, 2.55, 0.9]} progress={clamp01((f - ls(6) - 6) / 28)} size={0.8} label="DEAL!" />}
      {vfxSoto && <ComicVfx kind="bam" position={[jn.at[0], 2.4, jn.at[2]]} progress={clamp01((f - ls(13) - 6) / 28)} size={0.82} label="ENAK!" />}
      {vfxPedas && <ComicVfx kind="bam" position={[pt.at[0], 2.45, pt.at[2]]} progress={clamp01((f - ls(15) - 4) / 32)} size={0.95} label="PEDAS!" />}
      {vfxMerdeka && <ComicVfx kind="bam" position={[0.15, 3.2, 1.4]} progress={clamp01((f - ls(16) - 8) / 34)} size={1.05} label="MERDEKA!" />}

      <CinePost
        look={{
          exposure: 1.1,
          env: 0.5,
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.22,
          dof: { focus: cam.look, range: tinggi ? 55 : 13, blur: tinggi ? 0.55 : 1.15 },
          vignette: { offset: 0.32, darkness: 0.34 },
          grade,
        }}
      />
    </>
  );
};

export const IndoBelanda: React.FC<{ withAudio?: boolean; frameOverride?: number }> = ({
  withAudio = true,
  frameOverride,
}) => {
  const rawF = useCurrentFrame();
  const f = frameOverride ?? rawF;

  return (
    <AbsoluteFill style={{ backgroundColor: "#e6c99a" }}>
      {withAudio && <Audio src={staticFile(IB_AUDIO)} />}
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        dpr={1}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        style={{ width: "100%", height: "100%" }}
      >
        <Scene3D f={f} />
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} top={1340} />
      <Watermark />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- Pratinjau 25 frame (cek visual cepat!) */
export const IB_PICKS: number[] = Array.from({ length: 25 }, (_, i) =>
  Math.min(IB_FRAMES - 1, Math.round(10 + (i * (IB_FRAMES - 30)) / 24)),
);

export const PratinjauIndoBelanda: React.FC = () => {
  const f = useCurrentFrame();
  const target = IB_PICKS[Math.min(f, IB_PICKS.length - 1)];
  return <IndoBelanda withAudio={false} frameOverride={target} />;
};
