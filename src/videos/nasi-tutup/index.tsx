/* ================================================================== */
/* "ATURAN ANEH KAMPUNG: KENAPA NASI PANAS DILARANG DITUTUP RAPAT?"   */
/* Format: Misteri aturan kampung -> Sains (~99,7 dtk @30 fps)        */
/* Standar utama Remotion + Three.js (Gaya Tank Doormat golden hour,  */
/* Dunia Ramai Modern + Pemandangan, tokoh kepala putih drawRetro).   */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { ScreenCallout, ComicVfx } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";
import { RetroCard, RetroInHand, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import type { Tangan } from "../../characters/drawRetro";
import { SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan, Papan } from "../pawang-hujan/dunia";
import { Bintang } from "../lele-sumur/dunia";
import { KampungModern, Pemandangan, Pejalan, MotorLewat, AyamKeliling, SemakBergoyang, KursiPlastik } from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import { RAKA, RAKA_RUMAH, MBAH, LEWAT } from "./cast";
import {
  TerasDapur,
  KomporApi,
  Termometer3D,
  PanciNasi,
  UapNasi,
  EmbunTetes,
  BakteriBacillus,
  KipasAnyaman,
  PiringNasi,
  HujanMalam,
  gambarAturanNasi,
} from "./dunia";
import {
  L,
  camAt,
  nightAt,
  tutupLogamAt,
  tudungBambuAt,
  uapAt,
  embunAt,
  bakteriAt,
  rakaAt,
  mbahAt,
  DAPUR,
  PANCI,
  PAPAN,
  PIRING1,
  PIRING2,
  JALAN_Z,
} from "./kamera";

export const NT_FRAMES: number = TIMING.total;
export const NT_AUDIO = "audio/nasi_tutup_master.mp3";
const FPS = 30;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const { ls, wf } = L;

const SUBS = buildSubs(
  TIMING as Timing,
  [
    "nasi", "panas", "ditutup", "rapat", "penunggu", "dapur", "ketawa", "mitos",
    "bakul", "dikipas", "satu", "dua", "tiga", "hilang", "anyaman", "hujan",
    "logamnya", "ditekan", "normal", "piring", "melilit", "mual", "pusing",
    "ambruk", "embun", "menetes", "mati", "setan", "uap", "mengembun", "zona",
    "bahaya", "derajat", "bacillus", "cereus", "terbangun", "mendidih", "lipat",
    "ganda", "racunnya", "fried", "rice", "syndrome", "mengipas", "spora",
    "bakteri", "komentar",
  ],
);

const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const AYAM = { jenis: "ayam" as const, warna: "#c8682a" };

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

/** guncangan hanya saat tutup logam dibanting rapat & Raka ambruk */
const shakeAt = (f: number): Vec3 => {
  let a = 0;
  for (const [t, k] of [
    [wf(9, 5), 0.06],
    [wf(13, 1), 0.075],
  ] as [number, number][]) {
    const u = f - t;
    if (u >= 0 && u < 14) a = Math.max(a, (1 - u / 14) * k);
  }
  return [Math.sin(f * 2.2) * a, Math.cos(f * 2.8) * a, 0];
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const night = nightAt(f);
  const sains = f >= ls(17) && f < ls(26);
  const hujan = f >= ls(8) && f < ls(10) ? 1 : 0;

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
      ...faceAt(f, { moods, fps: FPS, seed: seed + 7, hits }),
      ...extra,
    }) as RetroParams;

  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);

  // Raka
  const rk = rakaAt(f);
  const rakaJalan = f >= ls(2) && f < ls(2) + 85;
  const rakaDuduk = f >= ls(10) && f < ls(12);
  const rakaAmbruk = f >= ls(13) && f < ls(17);
  const rakaBase = f < ls(4) ? RAKA : RAKA_RUMAH;
  const rakaMood: [number, Mood][] = [
    [0, "senang"],
    [wf(2, 5), "tertawa"],
    [ls(3), "nyengir"],
    [ls(4), "curiga"],
    [ls(8), "senang"],
    [ls(9), "bangga"],
    [ls(10), "senang"],
    [ls(12), "takut"],
    [ls(13), "sedih"],
    [ls(15), "kaget"],
    [ls(16), "takut"],
    [ls(26), "bangga"],
    [ls(29), "senang"],
  ];
  const rakaExtra: Partial<RetroParams> = {
    sweat: f >= ls(12) && f < ls(17),
    ...tanganAt(f, [
      [ls(3), ls(4), "tunjuk", "R"],
      [ls(9), ls(10), "telapak", "LR"],
      [ls(26), ls(28), "genggam", "R"],
      [ls(29), ls(31), "jempol", "R"],
    ]),
  };
  const rakaGerak: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [
    [ls(2) + 25, "shrug", 1],
    [ls(3) + 10, "emph", 0.9],
    [ls(29) + 10, "tunjuk", 0.9],
  ];
  const rakaA = kerja(
    stand(rakaBase, rakaDuduk || rakaAmbruk ? "duduk" : f >= ls(26) ? "tegak" : "santai", rakaMood, 5, rakaGerak, rakaExtra),
    "raka",
  );
  const rakaY = rk.at[1] + (rakaDuduk ? -0.22 : rakaAmbruk ? -0.34 : 0) + (rakaJalan ? Math.abs(Math.sin(f * 0.45)) * 0.05 : 0) + 0.04;
  const rakaPos: Vec3 = [rk.at[0], rakaY, rk.at[2]];
  const rakaKipas = f >= ls(26) && f < ls(29);

  // Mbah Surti
  const mb = mbahAt(f);
  const mbahMood: [number, Mood][] = [
    [0, "datar"],
    [ls(5), "senang"],
    [ls(7), "datar"],
    [ls(14), "marah"],
    [ls(15), "curiga"],
    [ls(16), "datar"],
    [ls(26), "bangga"],
    [ls(29), "senang"],
  ];
  const mbahExtra: Partial<RetroParams> = {
    ...tanganAt(f, [
      [ls(5), ls(7), "genggam", "R"],
      [ls(14), ls(17), "tunjuk", "R"],
      [ls(28), ls(31), "jempol", "L"],
    ]),
  };
  const mbahA = kerja(
    stand(MBAH, "tegak", mbahMood, 13, [[ls(16) + 8, "tunjuk", 1]], mbahExtra, [[ls(16) + 20, "shake", 0.6], [ls(28) + 12, "nod", 1]]),
    "mbah",
  );
  const mbahPos: Vec3 = [mb.at[0], mb.at[1] + 0.04, mb.at[2]];
  const mbahKipas = f >= ls(5) && f < ls(7);

  // Grading per babak (golden hour -> malam hujan -> sains dingin -> pagi hangat)
  const grade = sains
    ? { shadows: "#16263c", highlights: "#a8e4ee", amount: 0.34 }
    : night > 0.5
      ? { shadows: "#141c38", highlights: "#a4bce8", amount: 0.36 }
      : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };

  const fogCol = new THREE.Color("#f0c999")
    .lerp(new THREE.Color("#141c34"), night)
    .lerp(new THREE.Color("#1c2e42"), sains ? 0.35 : 0);
  const sunI = 4.0 * (1 - 0.88 * night);

  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.0085 + night * 0.009]} />
      <hemisphereLight
        args={[
          new THREE.Color("#9cc4e8").lerp(new THREE.Color("#2a3a6a"), night).getStyle(),
          new THREE.Color("#a8844f").lerp(new THREE.Color("#1a1a2a"), night).getStyle(),
          0.92 - night * 0.42,
        ]}
      />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI + night * 0.8}
        color={new THREE.Color("#ffc98c").lerp(new THREE.Color("#9ab4ff"), night).getStyle()}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* Langit, Awan & Bintang */}
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}>
          <sphereGeometry args={[1, 32, 16]} />
        </mesh>
        <LangitBiru strength={1 - night} />
        <mesh scale={380}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshBasicMaterial color="#0c1430" side={THREE.BackSide} transparent opacity={night * 0.92} fog={false} depthWrite={false} />
        </mesh>
      </group>
      <Bintang at={[cam.pos[0], 0, cam.pos[2]]} opacity={night * 0.75} />
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={night * 0.85} f={f} />

      {/* Dunia Ramai Modern + Pemandangan Alam */}
      <Pemandangan
        f={f}
        kosong={[
          [-8.0, 8.0, -3.5, 7.8],
          [-60, 60, JALAN_Z - 2.6, JALAN_Z + 2.6],
        ]}
        pohon={[
          { jenis: "kelapa", at: [-12, 0, 2.5] },
          { jenis: "pisang", at: [7.5, 0, -2.5] },
          { jenis: "kelapa", at: [14, 0, 3.0], rotY: 2.1 },
          { jenis: "stylized", at: [-18, 0, -10] },
          { jenis: "tropis", at: [18, 0, -10] },
          { jenis: "palem", at: [4.5, 0, -11] },
        ]}
      />
      <KampungModern f={f} jalanZ={JALAN_Z} kosong={[[-8.0, 8.0, -3.5, 7.8]]} />
      <SemakBergoyang f={f} position={[-6.2, 0, 3.0]} />
      <SemakBergoyang f={f} position={[5.6, 0, 3.6]} warna="#5a9a48" />
      <KursiPlastik position={[4.2, 0, 3.2]} rotY={-0.5} warna="#2f6db5" />

      {/* Teras Dapur + Papan Aturan Diegetik */}
      <TerasDapur position={DAPUR} malam={night} />
      <Papan position={PAPAN} rotY={0.28} w={2.0} h={1.25} legs={1.05} draw={gambarAturanNasi} />

      {/* Kompor gas api biru menyala saat Raka masak malam hujan! */}
      <KomporApi position={[PANCI[0], PANCI[1] - 0.04, PANCI[2]]} f={f} nyala={f >= ls(8) && f < ls(9)} />

      {/* Termometer 3D 4-60°C di samping panci saat babak sains! */}
      <Termometer3D position={[0.72, 0.94, 1.65]} f={f} aktif={f >= ls(20) && f < ls(25)} />

      {/* Panci Nasi + Uap + Embun + Koloni Bakteri 3D */}
      <PanciNasi
        position={PANCI}
        tutupLogam={tutupLogamAt(f)}
        tudungBambu={tudungBambuAt(f)}
        xray={sains}
        basah={f >= ls(15) && f < ls(26) ? 1 : 0}
      />
      <UapNasi position={PANCI} f={f} kuat={uapAt(f)} terperangkap={sains && f >= ls(18) && f < ls(21)} />
      <EmbunTetes position={PANCI} f={f} aktif={embunAt(f)} />
      <BakteriBacillus position={PANCI} f={f} tingkat={bakteriAt(f)} />

      {/* 2 Piring Nasi Penuh saat Raka makan 2 piring! */}
      {f >= ls(10) && f < ls(17) && (
        <>
          <PiringNasi position={PIRING1} sisa={f < ls(12) ? 1 : 0.12} />
          <PiringNasi position={PIRING2} sisa={f < ls(12) ? 1 : 0.08} />
        </>
      )}

      {/* Hujan malam saat pelanggaran */}
      <HujanMalam f={f} kuat={hujan} pusat={[0, 0, 3.5]} />

      {/* Comic VFX saat tutup ditekan rapat & perut melilit */}
      {f >= wf(9, 5) && f < wf(9, 5) + 16 && (
        <ComicVfx kind="bam" position={[0, 1.55, 1.85]} progress={(f - wf(9, 5)) / 16} size={0.75} label="KLEK!" />
      )}
      {f >= ls(12) && f < ls(12) + 18 && (
        <ComicVfx kind="shock" position={[rakaPos[0], 1.75, rakaPos[2]]} progress={(f - ls(12)) / 18} size={0.7} label="MELILIT!" />
      )}

      {/* Tokoh RetroCard kepala putih khas Hacker Gagal */}
      {rk.ada && (
        <>
          <RetroCard p={rakaA.p} props={rakaA.props} position={rakaPos} height={1.7} card={CARD_PBR} />
          {rakaKipas && (
            <RetroInHand p={rakaA.p} position={rakaPos} height={1.7} cam={cam.pos} hand="R">
              <KipasAnyaman />
            </RetroInHand>
          )}
        </>
      )}
      {mb.ada && (
        <>
          <RetroCard p={mbahA.p} props={mbahA.props} position={mbahPos} height={1.54} card={CARD_PBR} />
          {mbahKipas && (
            <RetroInHand p={mbahA.p} position={mbahPos} height={1.54} cam={cam.pos} hand="R">
              <KipasAnyaman />
            </RetroInHand>
          )}
        </>
      )}

      {/* Latar hidup: pejalan kaki, motor lewat, ayam keliling */}
      {night < 0.5 && (
        <>
          <Pejalan f={f} j={{ who: LEWAT[0], dari: [-15, 0, JALAN_Z - 1.2], ke: [16, 0, JALAN_Z - 1.2], mulai: ls(2) - 30, durasi: 520 }} />
          <Pejalan f={f} j={{ who: LEWAT[1], dari: [15, 0, JALAN_Z + 1.3], ke: [-14, 0, JALAN_Z + 1.3], mulai: ls(25) - 40, durasi: 480, seed: 3 }} />
          <MotorLewat f={f} z={JALAN_Z + 0.5} x0={-22} x1={22} mulai={ls(4)} durasi={95} jeda={420} pengendara={LEWAT[2]} />
          <AyamKeliling f={f} h={AYAM} pusat={[4.8, 0, 5.2]} r={0.9} />
        </>
      )}

      <CinePost
        look={{
          exposure: 1.08 - night * 0.22,
          env: 0.52 * (1 - night * 0.7),
          envMap: env,
          ao: 1.45,
          aoRadius: 1.0,
          bloom: 0.22 + (sains ? 0.28 : 0) + night * 0.22,
          dof: { focus: cam.look, range: 11, blur: 1.3 },
          vignette: { offset: 0.32, darkness: 0.36 + night * 0.16 },
          grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- Callout 2D Sains & Debat */
const Callout2D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const c = { pos: cam.pos, look: cam.look, fov: cam.fov };
  const p = (t: number) => clamp01((f - t) / 10);
  return (
    <>
      {f >= ls(17) + 4 && f < ls(18) && (
        <ScreenCallout worldPos={PANCI} cam={c} label="BUKAN SETAN" progress={p(ls(17) + 4)} offset={[0, -560]} color="#5ad07a" />
      )}
      {f >= ls(19) + 4 && f < ls(20) && (
        <ScreenCallout worldPos={PANCI} cam={c} label="KONDENSASI" sublabel="uap panas jadi embun membasahi nasi" progress={p(ls(19) + 4)} offset={[0, -580]} color="#78dcff" />
      )}
      {f >= ls(20) + 4 && f < ls(21) && (
        <ScreenCallout worldPos={PANCI} cam={c} label="ZONA BAHAYA 4–60°C" sublabel="suhu ideal bakteri berkembang biak" progress={p(ls(20) + 4)} offset={[0, -580]} color="#ffb84d" />
      )}
      {f >= ls(21) + 4 && f < ls(23) && (
        <ScreenCallout worldPos={PANCI} cam={c} label="BACILLUS CEREUS" sublabel="spora di beras mentah, tahan mendidih!" progress={p(ls(21) + 4)} offset={[0, -580]} color="#72f052" />
      )}
      {f >= ls(23) + 4 && f < ls(24) && (
        <ScreenCallout worldPos={PANCI} cam={c} label="2× TIAP 20 MENIT" sublabel="melepas racun cereulide tahan panas" progress={p(ls(23) + 4)} offset={[0, -580]} color="#ff6b52" />
      )}
      {f >= ls(25) + 4 && f < ls(26) && (
        <ScreenCallout worldPos={PANCI} cam={c} label="FRIED RICE SYNDROME" sublabel="keracunan nasi hangat lembap" progress={p(ls(25) + 4)} offset={[0, -580]} color="#ffd21a" />
      )}
    </>
  );
};

export const NasiTutup: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.03, far: 900, position: [-2, 1.7, 8] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Callout2D f={f} />
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(NT_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const NT_PICKS = [
  10, 110, 240, 360, 480, 600, 720, 820, 920, 1020, 1120, 1230, 1340, 1450,
  1560, 1670, 1780, 1890, 2000, 2110, 2220, 2330, 2450, 2560, 2670,
];
export const PratinjauNasiTutup: React.FC = () => (
  <AbsoluteFill>
    {NT_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={NT_FRAMES} layout="none">
        <SeqGate i={i}>
          <NasiTutup withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === NT_PICKS[i] ? <>{children}</> : null;
};
