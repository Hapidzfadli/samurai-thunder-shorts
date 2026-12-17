/* ================================================================== */
/* "GIMANA KALO INDONESIA MENJAJAH BELANDA?" v4                       */
/* 6 LOKASI 3D LUAS BERBEDA + PERGERAKAN KAPAL MENDARAT + KAMERA      */
/* INTERAKTIF + TOKOH SUPER EKSPRESIF + STANDAR TANK DOORMAT!         */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { ComicVfx } from "../../engine/fx";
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
import {
  LokasiSamudra,
  LokasiPelabuhan,
  LokasiLadangTulip,
  LokasiPosRonda,
  LokasiKulinerSenja,
  LokasiAlunAlunMerdeka,
} from "./dunia";
import {
  L,
  TOTAL,
  lokasiAt,
  camAt,
  shakeAt,
  CROWD_PELABUHAN,
  CROWD_DEMO,
  koperasiOnAt,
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
  const loc = lokasiAt(f);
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

  // ---- LAKSAMANA NUSANTARA ----
  const lk = laksamanaAt(f);
  const lkBase = loc === 4 ? LAKSAMANA_WARUNG : LAKSAMANA;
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
  const lkMouth = loc === 0 || (f >= ls(5) && f < ls(7)) || f >= ls(17) ? Math.min(0.85, amp * 1.15) : undefined;
  const lkP = stand(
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

  // ---- JAN ----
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
  const jnP = stand(
    JAN,
    f >= ls(16) ? "senang" : "santai",
    jnMood,
    7,
    [
      [ls(4) + 4, "shrug", 1],
      [ls(13) + 4, "emph", 1],
      [ls(16) + 4, "cheer", 1],
    ],
    {
      sweat: (f >= ls(3) && f < ls(10)) || (f >= ls(15) && f < ls(16)),
      dizzy: f >= ls(3) + 28 && f < ls(4) + 22,
      ...tanganAt(f, [
        [ls(3), ls(5), "telapak", "LR"],
        [ls(13), ls(14), "jempol", "R"],
        [ls(16), TOTAL, "genggam", "LR"],
      ]),
    },
    [
      [ls(3) + 28, "shake", 1],
      [ls(13) + 8, "nod", 1],
      [ls(16) + 8, "nod", 1],
    ],
  );
  const jnHop =
    f >= ls(3) + 28 && f < ls(3) + 58
      ? poseLompat(jnP, f - (ls(3) + 28), 0.35)
      : f >= ls(16)
      ? poseLompat(jnP, (f - ls(16)) % 32, 0.42)
      : { p: jnP, y: 0 };
  const jnA = kerja(jnHop.p, "jan");

  // ---- PIETER ----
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
  const ptP = stand(
    PIETER,
    f >= ls(16) ? "senang" : "santai",
    ptMood,
    13,
    [
      [ls(15) + 4, "emph", 1],
      [ls(16) + 6, "cheer", 1],
    ],
    {
      sweat: (f >= ls(8) && f < ls(10)) || (f >= ls(15) && f < ls(17)),
      ...tanganAt(f, [
        [ls(3), ls(5), "telapak", "LR"],
        [ls(15), ls(16), "jempol", "LR"],
        [ls(16), TOTAL, "genggam", "LR"],
      ]),
    },
    [
      [ls(3) + 30, "shake", 1],
      [ls(15) + 4, "shake", 1],
    ],
  );
  const ptHop =
    f >= ls(3) + 30 && f < ls(3) + 60
      ? poseLompat(ptP, f - (ls(3) + 30), 0.32)
      : f >= ls(16) + 6
      ? poseLompat(ptP, (f - ls(16) - 6) % 34, 0.38)
      : { p: ptP, y: 0 };
  const ptA = kerja(ptHop.p, "pieter");

  // Grading warna sinematik berubah dramatis per lokasi (Standar Tank Doormat §3!)
  const grade =
    loc === 0
      ? { shadows: "#2e4874", highlights: "#ffe0a8", amount: 0.28 } // Samudra biru-keemasan cerah
      : loc === 1
      ? { shadows: "#3a4c70", highlights: "#ffd69c", amount: 0.30 } // Pelabuhan golden hour
      : loc === 2
      ? { shadows: "#385268", highlights: "#ffe4a8", amount: 0.27 } // Polder hijau cerah
      : loc === 3
      ? { shadows: "#3c4a6e", highlights: "#ffd494", amount: 0.30 } // Taman kincir angin
      : loc === 4
      ? { shadows: "#483862", highlights: "#ffc478", amount: 0.35 } // Jalan kuliner senja hangat!
      : { shadows: "#4e366e", highlights: "#ffca80", amount: 0.36 }; // Revolusi Dam Square sunset megah!

  const fogColor = loc === 4 || loc === 5 ? "#ecc090" : loc === 0 ? "#d8e4f0" : "#f0c999";

  return (
    <>
      <Rig cam={cam} shake={sh} />
      <fogExp2 attach="fog" args={[fogColor, loc === 0 ? 0.0045 : tinggi ? 0.0055 : 0.0075]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.96]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 42, cam.look[1] + SUN_DIR[1] * 42, cam.look[2] + SUN_DIR[2] * 42]}
        target-position={[cam.look[0], cam.look[1] * 0.5, cam.look[2]]}
        intensity={4.0}
        color={loc >= 4 ? "#ffbe7a" : "#ffc98c"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={tinggi ? -34 : -22}
        shadow-camera-right={tinggi ? 34 : 22}
        shadow-camera-top={tinggi ? 34 : 22}
        shadow-camera-bottom={tinggi ? -34 : -22}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={420}>
          <sphereGeometry args={[1, 32, 16]} />
        </mesh>
        <LangitBiru strength={loc >= 4 ? 0.75 : 1} />
      </group>
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={loc >= 4 ? 0.15 : 0} f={f} />

      {/* 6 LOKASI DUNIA 3D LUAS TERPISAH — HANYA LOKASI AKTIF YANG DIRENDER! */}
      {loc === 0 && <LokasiSamudra f={f} dur={ls(3)} />}
      {loc === 1 && <LokasiPelabuhan f={f} start={ls(3)} dockHit={ls(3) + 32} koperasiOn={koperasiOnAt(f)} palaStart={ls(6) + 2} />}
      {loc === 2 && <LokasiLadangTulip f={f} start={ls(7)} end={ls(10)} />}
      {loc === 3 && <LokasiPosRonda f={f} />}
      {loc === 4 && <LokasiKulinerSenja f={f} />}
      {loc === 5 && <LokasiAlunAlunMerdeka f={f} demoOn={demoOnAt(f)} konfetiStart={ls(16) + 10} />}

      {/* 3 TOKOH UTAMA */}
      {lk.ada && <RetroCard p={lkA.p} props={lkA.props} position={[lk.at[0], lk.at[1] + lkHop.y, lk.at[2]]} height={1.68} card={CARD_PBR} />}
      {jn.ada && <RetroCard p={jnA.p} props={jnA.props} position={[jn.at[0], jn.at[1] + jnHop.y, jn.at[2]]} height={1.66} card={CARD_PBR} />}
      {pt.ada && <RetroCard p={ptA.p} props={ptA.props} position={[pt.at[0], pt.at[1] + ptHop.y, pt.at[2]]} height={1.64} card={CARD_PBR} />}

      {/* KERUMUNAN & GERAKAN LATAR SPESIFIK TIAP LOKASI */}
      {loc === 1 &&
        CROWD_PELABUHAN.map(([cx, cz], i) => {
          const w = WARGA_KANAL[i % WARGA_KANAL.length];
          const base = stand(w, "santai", [[0, "kaget"], [ls(4), "takut"], [ls(5), "curiga"]], 20 + i, [[ls(3) + 32 + i * 2, "shrug", 1]], { sweat: f < ls(5) });
          const hop = f >= ls(3) + 32 && f < ls(3) + 62 ? poseLompat(base, f - (ls(3) + 32 + i * 2), 0.28) : { p: base, y: 0 };
          return <RetroCard key={`cp${i}`} p={hop.p} position={[cx, 0.29 + hop.y, cz]} height={w.tinggi} card={CARD_PBR} />;
        })}

      {loc === 2 && (
        <>
          <RetroCard p={stand(WARGA_KANAL[4], "santai", [[0, "sedih"]], 44, [[ls(8), "shrug", 1]], { sweat: true })} position={[-5.4, 0.05, 1.5]} height={1.6} card={CARD_PBR} />
          <RetroCard p={stand(WARGA_KANAL[5], "santai", [[0, "sedih"]], 45, [[ls(9), "emph", 1]], { sweat: true })} position={[2.6, 0.05, -0.6]} height={1.62} card={CARD_PBR} />
          <RetroCard p={stand(WARGA_KANAL[6], "santai", [[0, "takut"]], 46, [[ls(8) + 12, "shrug", 1]], { sweat: true })} position={[-7.8, 0.05, -1.8]} height={1.58} card={CARD_PBR} />
          <RetroCard p={stand(WARGA_KANAL[7], "santai", [[0, "sedih"]], 47, [[ls(9) + 6, "emph", 1]], { sweat: true })} position={[7.4, 0.05, 0.4]} height={1.62} card={CARD_PBR} />
        </>
      )}

      {loc === 4 && (
        <>
          <RetroCard p={stand(WARGA_KANAL[6], "duduk", [[0, "tertawa"]], 46, [[ls(12), "cheer", 1]])} position={[-0.65, 0.05, 0.85]} height={1.58} card={CARD_PBR} />
          <RetroCard p={stand(WARGA_KANAL[7], "duduk", [[0, "senang"]], 47, [[ls(13), "wave", 1]])} position={[-5.15, 0.05, 0.95]} height={1.6} card={CARD_PBR} />
          <Pejalan f={f} j={{ who: WARGA_KANAL[1], dari: [-14, 0.05, 2.8], ke: [14, 0.05, 2.8], mulai: ls(11) - 40, durasi: 280, seed: 22 }} />
          <MotorLewat f={f} z={4.8} x0={-22} x1={22} mulai={ls(11) + 4} durasi={110} jeda={200} pengendara={KURIR_SOTO} />
          <MotorLewat f={f} z={6.2} x0={22} x1={-22} mulai={ls(12) + 8} durasi={115} jeda={200} pengendara={WARGA_KANAL[8]} />
        </>
      )}

      {loc === 5 &&
        f >= ls(15) - 4 &&
        CROWD_DEMO.map(([cx, cz], i) => {
          const w = WARGA_KANAL[i % WARGA_KANAL.length];
          const base = stand(w, "senang", [[0, "senang"], [ls(16), "tertawa"]], 30 + i, [[ls(16) + (i % 4) * 5, "cheer", 1]], { handL: "genggam", handR: "genggam" });
          const hop = f >= ls(16) ? poseLompat(base, (f - ls(16) + i * 6) % 30, 0.38 + (i % 3) * 0.06) : { p: base, y: 0 };
          return <RetroCard key={`cd${i}`} p={hop.p} position={[cx, 0.06 + hop.y, cz]} height={w.tinggi} card={CARD_PBR} />;
        })}

      {/* VFX KOMIK EKSPRESIF SINKRON NARASI */}
      {f >= ls(3) + 28 && f < ls(3) + 60 && <ComicVfx kind="bam" position={[jn.at[0], 2.5, jn.at[2]]} progress={clamp01((f - ls(3) - 28) / 30)} size={0.95} label="WOAH?!" />}
      {f >= ls(6) + 6 && f < ls(6) + 34 && <ComicVfx kind="bam" position={[-5.2, 2.6, 1.4]} progress={clamp01((f - ls(6) - 6) / 28)} size={0.85} label="DEAL!" />}
      {f >= ls(13) + 6 && f < ls(13) + 34 && <ComicVfx kind="bam" position={[jn.at[0], 2.3, jn.at[2]]} progress={clamp01((f - ls(13) - 6) / 28)} size={0.85} label="ENAK!" />}
      {f >= ls(15) + 4 && f < ls(15) + 38 && <ComicVfx kind="bam" position={[pt.at[0], 2.35, pt.at[2]]} progress={clamp01((f - ls(15) - 4) / 32)} size={0.95} label="PEDAS!" />}
      {f >= ls(16) + 8 && f < ls(16) + 44 && <ComicVfx kind="bam" position={[0.0, 3.2, 0.6]} progress={clamp01((f - ls(16) - 8) / 34)} size={1.1} label="MERDEKA!" />}

      <CinePost
        look={{
          exposure: 1.1,
          env: 0.5,
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.22,
          dof: { focus: cam.look, range: tinggi || loc === 0 ? 55 : 14, blur: tinggi || loc === 0 ? 0.5 : 1.1 },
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

export const IB_PICKS: number[] = Array.from({ length: 25 }, (_, i) =>
  Math.min(IB_FRAMES - 1, Math.round(10 + (i * (IB_FRAMES - 30)) / 24)),
);

export const PratinjauIndoBelanda: React.FC = () => {
  const f = useCurrentFrame();
  const target = IB_PICKS[Math.min(f, IB_PICKS.length - 1)];
  return <IndoBelanda withAudio={false} frameOverride={target} />;
};
