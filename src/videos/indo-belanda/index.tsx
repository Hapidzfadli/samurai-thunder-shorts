/* ================================================================== */
/* "GIMANA KALO INDONESIA MENJAJAH BELANDA?"                          */
/* Format A — Komedi Eskalasi Sejarah Kebalikan, 61,3 dtk @30 fps.    */
/* Visual: Gaya Tank Doormat (golden hour + GI + bevel + N8AO),       */
/* tokoh default Hacker Gagal (drawRetro kepala putih), anti-zoom!    */
/* ================================================================== */
import React from "react";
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
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { SUN_DIR, useSkyEnv, clamp01, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { Pejalan } from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import { LAKSAMANA, LAKSAMANA_WARUNG, JAN, PIETER, WARGA_KANAL } from "./cast";
import { DuniaIndoBelanda } from "./dunia";
import {
  L,
  TOTAL,
  camAt,
  jongHadirAt,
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

const Scene3D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const env = useSkyEnv();

  const stand = (
    base: RetroParams,
    st: Stance,
    moods: [number, Mood][],
    seed: number,
    gestures: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [],
    extra: Partial<RetroParams> = {},
  ) =>
    ({
      ...base,
      ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }),
      ...faceAt(f, { moods, fps: FPS, seed: seed + 11 }),
      ...extra,
    }) as RetroParams;

  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);

  // Laksamana Nusantara
  const lk = laksamanaAt(f);
  const lkBase = f >= ls(11) && f < ls(14) ? LAKSAMANA_WARUNG : LAKSAMANA;
  const lkMood: [number, Mood][] = [
    [0, "bangga"],
    [ls(2), "nyengir"],
    [ls(5), "bangga"],
    [ls(7), "curiga"],
    [ls(8), "senang"],
    [ls(10), "tertawa"],
    [ls(14), "kaget"],
    [ls(17), "tertawa"],
  ];
  const lkA = kerja(
    stand(lkBase, "tegak", lkMood, 3, [
      [ls(1) + 5, "tunjuk", 0.9],
      [ls(5) + 5, "emph", 0.9],
      [ls(10) + 5, "wave", 1],
      [ls(17) + 5, "cheer", 1],
    ]),
    "laksamana",
  );

  // Jan (Warga Belanda 1)
  const jn = janAt(f);
  const jnMood: [number, Mood][] = [
    [0, "datar"],
    [ls(3), "kaget"],
    [ls(4), "takut"],
    [ls(7), "sedih"],
    [ls(11), "senang"],
    [ls(13), "tertawa"],
    [ls(15), "senang"],
    [ls(16), "bangga"],
  ];
  const jnA = kerja(
    stand(
      JAN,
      "santai",
      jnMood,
      7,
      [
        [ls(4) + 5, "shrug", 1],
        [ls(13) + 5, "emph", 0.8],
        [ls(16) + 5, "cheer", 1],
      ],
      { sweat: f >= ls(3) && f < ls(10) },
    ),
    "jan",
  );

  // Pieter (Warga Belanda 2)
  const pt = pieterAt(f);
  const ptMood: [number, Mood][] = [
    [0, "datar"],
    [ls(3), "kaget"],
    [ls(8), "sedih"],
    [ls(13), "senang"],
    [ls(15), "tertawa"],
    [ls(17), "bangga"],
  ];
  const ptA = kerja(
    stand(
      PIETER,
      "santai",
      ptMood,
      13,
      [
        [ls(15) + 5, "emph", 0.8],
        [ls(17) + 5, "cheer", 1],
      ],
      { sweat: f >= ls(8) && f < ls(10) },
    ),
    "pieter",
  );

  const vfxKaget = f >= ls(3) + 6 && f < ls(3) + 34;
  const vfxPedas = f >= ls(15) + 4 && f < ls(15) + 34;

  const sunPos: Vec3 = [SUN_DIR[0] * 32, SUN_DIR[1] * 32, SUN_DIR[2] * 32];

  return (
    <>
      <color attach="background" args={["#c8dff2"]} />
      <fogExp2 attach="fog" args={["#d6e2ec", 0.011]} />
      <ambientLight intensity={0.44} color="#dce8f8" />
      <hemisphereLight args={["#b8d8f8", "#c8a070", 0.68]} />
      <directionalLight
        position={sunPos}
        intensity={2.45}
        color="#ffdfb0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={2}
        shadow-camera-far={75}
        shadow-bias={-0.0004}
      />

      <LangitBiru strength={1} />
      <Awan f={f} cx={cam.pos[0]} cz={cam.pos[2]} dark={0} />

      <DuniaIndoBelanda
        f={f}
        jongHadir={jongHadirAt(f)}
        koperasiOn={koperasiOnAt(f)}
        tulipOn={tulipOnAt(f)}
        rondaOn={rondaOnAt(f)}
        warungOn={warungOnAt(f)}
        demoOn={demoOnAt(f)}
      />

      {/* Tokoh utama (drawRetro kepala putih khas, skala penuh 1.68 m) */}
      {lk.ada && <RetroCard p={lkA.p} props={lkA.props} position={lk.at} height={1.68} card={CARD_PBR} />}
      {jn.ada && <RetroCard p={jnA.p} props={jnA.props} position={jn.at} height={1.66} card={CARD_PBR} />}
      {pt.ada && <RetroCard p={ptA.p} props={ptA.props} position={pt.at} height={1.64} card={CARD_PBR} />}

      {/* Warga latar berjalan santai di tepi dermaga (gerakan latar hidup!) */}
      <Pejalan f={f} j={{ who: WARGA_KANAL[0], dari: [-14, 0, -0.35], ke: [12, 0, -0.35], mulai: 0, durasi: 520, seed: 11 }} />
      <Pejalan f={f} j={{ who: WARGA_KANAL[1], dari: [13, 0, 3.2], ke: [-13, 0, 3.2], mulai: 180, durasi: 560, seed: 22 }} />
      <Pejalan f={f} j={{ who: WARGA_KANAL[2], dari: [14, 0, -0.55], ke: [-12, 0, -0.55], mulai: 520, durasi: 540, seed: 33 }} />

      {/* VFX komik ringan sinkron narasi */}
      {vfxKaget && <ComicVfx kind="bam" position={[jn.at[0], 2.15, jn.at[2]]} progress={clamp01((f - ls(3) - 6) / 28)} size={0.75} label="?!" />}
      {vfxPedas && <ComicVfx kind="bam" position={[pt.at[0], 2.15, pt.at[2]]} progress={clamp01((f - ls(15) - 4) / 30)} size={0.75} label="PEDAS!" />}

      <Rig cam={cam} />
      <CinePost
        look={{
          exposure: 1.08,
          env: 0.5,
          envMap: env,
          ao: 1.5,
          aoRadius: 1.1,
          bloom: 0.18,
          dof: { focus: cam.look, range: 18, blur: 0.9 },
          vignette: { offset: 0.34, darkness: 0.32 },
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

  const badge =
    f >= ls(0) && f < ls(2)
      ? { title: "JONG JAWA: 80 METER", sub: "2× lebih besar dari kapal Eropa abad 16", color: "#c41e1e" }
      : f >= ls(5) && f < ls(7)
      ? { title: "KOPERASI REMPAH NUSANTARA", sub: "1 karung pala = 1 pelabuhan", color: "#b87414" }
      : f >= ls(8) && f < ls(10)
      ? { title: "TANAM PAKSA TULIP & KEJU", sub: "Ekspor wajib ke Batavia", color: "#c85a18" }
      : f >= ls(12) && f < ls(14)
      ? { title: "KAMUS BELANDA × NUSANTARA", sub: "Warung · Soto · Ronda · Sambal", color: "#1c5a2c" }
      : f >= ls(16) && f < ls(18)
      ? { title: "MERDEKA DEMI RENDANG!", sub: "Cabang Nusantara paling pedas di Eropa", color: "#c41818" }
      : null;

  return (
    <AbsoluteFill style={{ backgroundColor: "#c8dff2" }}>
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
      {badge && (
        <div
          style={{
            position: "absolute",
            top: 220,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(18, 22, 30, 0.86)",
            border: `4px solid ${badge.color}`,
            borderRadius: 22,
            padding: "16px 32px",
            textAlign: "center",
            boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
            maxWidth: 880,
          }}
        >
          <div style={{ fontFamily: "DejaVu Sans, sans-serif", fontWeight: 900, fontSize: 38, color: "#fff8dc", letterSpacing: 1 }}>
            {badge.title}
          </div>
          <div style={{ fontFamily: "DejaVu Sans, sans-serif", fontWeight: 700, fontSize: 25, color: "#ffd866", marginTop: 4 }}>
            {badge.sub}
          </div>
        </div>
      )}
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
