/* ================================================================== */
/* "DILARANG TIDUR DI BAWAH POHON ASAM" — misteri aturan kampung →     */
/* sains, 99,9 dtk @30 fps, 1080×1920.                                  */
/* Satu kampung modern: pohon asam raksasa (0,0,0) dengan dahan lapuk  */
/* di atas tikar, pos ronda di barat, jalan kampung di z = 9.          */
/* Babak: magrib (hook) → sore (ritual pukul dahan) → malam (angin,    */
/* krek, dahan jatuh, sains) → sore (Bagas meneruskan) → kilas balik.  */
/* Suara: ElevenLabs "Hary" eleven_v4 (linimasa kata data/timing.json). */
/* Fakta: pohon melepas CO₂ di malam hari tapi jumlahnya kecil (aman di */
/* udara terbuka); BMKG mengimbau tak berteduh di bawah pohon saat      */
/* petir; Anopheles menggigit malam (puncak ±01–02).                    */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { DustBurst, DebrisBurst, ScreenCallout, ComicVfx } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";
import { RetroCard, RetroInHand, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import type { Tangan } from "../../characters/drawRetro";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan, Papan } from "../pawang-hujan/dunia";
import { Bintang } from "../lele-sumur/dunia";
import { Petir } from "../roy-sullivan/petir";
import { KampungModern, Pemandangan, Pejalan, MotorLewat, AyamKeliling, SemakBergoyang, KursiPlastik } from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import EVENTS from "./data/aksi_events.json";
import { BAGAS, BAGAS_MALAM, DARTO, RONDA, LEWAT } from "./cast";
import { PohonAsamRaksasa, TagPenunggu, PosRonda, Tikar, Bantal, Galah, Kalong, Nyamuk, Kelabang, DaunGugur, AnginDaun, Co2, gambarAturan } from "./dunia";
import {
  L, camAt, nightAt, anginAt, jatuhAt, retakAt, tikarX, tikarRondaX, bagasAt, dartoAt,
  POS, BALE_Y, PAPAN, TIKAR_Z, TIKAR0, BANTAL, JATUH, JALAN_Z, DAHAN_JATUH_A, TAG,
} from "./kamera";

export const PA_FRAMES: number = TIMING.total;
export const PA_AUDIO = "audio/pohon_asam_master.mp3";
const FPS = 30;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const { ls, wf } = L;
const PUKUL = (EVENTS as { frame: number; jenis: string }[]).filter((e) => e.jenis === "pukul").map((e) => e.frame);

const SUBS = buildSubs(TIMING as Timing, ["asam", "magrib", "penunggunya", "ronda", "seminggu", "ketawa", "kalong", "bambu", "krek", "tikar", "nyamuk", "adem", "angin", "bentol", "gatal", "tarik", "jatuh", "bantalnya", "setan", "karbon", "dioksida", "kecil", "kepala", "lapuk", "petir", "bmkg", "malaria", "kelabang", "satu", "dua", "tiga", "ada", "nunggu", "tidur", "jagain"].map((s) => s.replace(/[.,?!:]$/, "")));
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const AYAM = { jenis: "ayam" as const, warna: "#c8682a" };

/** bentuk tangan per jendela frame (aturan §6d) */
const tanganAt = (f: number, jadwal: [number, number, Tangan, "L" | "R" | "LR"][]): Partial<RetroParams> => {
  const o: Partial<RetroParams> = {};
  for (const [a, b, t, s] of jadwal) if (f >= a && f < b) { if (s !== "R") o.handL = t; if (s !== "L") o.handR = t; }
  return o;
};
/** guncangan hanya saat benturan: dahan menghantam bantal, petir */
const shakeAt = (f: number): Vec3 => {
  let a = 0;
  for (const [t, k] of [[JATUH, 0.09], [wf(23, 5), 0.05]] as [number, number][]) { const u = f - t; if (u >= 0 && u < 16) a = Math.max(a, (1 - u / 16) * k); }
  return [Math.sin(f * 2.1) * a, Math.cos(f * 2.7) * a, 0];
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const night = nightAt(f), angin = anginAt(f), jatuh = jatuhAt(f);
  const magrib = f < ls(3) ? 1 - smooth((f - ls(3) + 12) / 16) : 0;
  const kilas = f >= ls(29) && f < ls(30) ? 1 : 0;
  const sains = f >= ls(18) && f < ls(25);
  const petir = f - wf(23, 5);
  const kilat = petir >= 0 && petir < 10 ? (petir < 3 ? 1 : 1 - (petir - 3) / 7) : 0;

  /* ---- tokoh ---- */
  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, gestures: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [], extra: Partial<RetroParams> = {}, hits: [number, "nod" | "shake" | "tilt", number][] = []) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);

  // Bagas
  const bg = bagasAt(f);
  const bagasDuduk = (f >= ls(9) && f < ls(10)) || (f >= wf(10, 1) + 26 && f < JATUH - 2) || f >= ls(30);
  const bagasMood: [number, Mood][] = [[0, "senang"], [wf(3, 5), "tertawa"], [ls(4), "nyengir"], [ls(5), "curiga"], [ls(7), "bingung"], [ls(9), "marah"], [ls(10), "datar"], [wf(10, 7), "lega"], [ls(11), "senang"], [ls(12), "marah"], [ls(13), "takut"], [ls(15), "kaget"], [JATUH, "takut"], [ls(17) + 20, "lega"], [ls(25), "bangga"], [ls(27), "curiga"], [ls(28), "senang"], [ls(30), "datar"]];
  const bagasBase = f < ls(5) ? BAGAS : f < ls(9) ? { ...BAGAS, aksesori: BAGAS.aksesori?.filter((a) => (typeof a === "string" ? a : a.jenis) !== "ransel") } : BAGAS_MALAM;
  const tidur = f >= ls(30) || (f >= ls(11) + 40 && f < ls(12));
  const bagasExtra: Partial<RetroParams> = {
    sweat: f >= ls(9) && f < ls(10),
    ...(tidur ? { lidL: 1, lidR: 1, mouthOpen: 0.05 } : {}),
    ...(f >= ls(13) && f < ls(15) ? { lookY: 1, headTilt: -14 } : {}),
    ...(f >= ls(27) && f < ls(28) ? { lookY: 1 } : {}),
    ...tanganAt(f, [[ls(4), ls(5), "tunjuk", "R"], [ls(25), ls(27), "genggam", "LR"], [ls(28) + 20, ls(29), "jempol", "R"]]),
  };
  const bagasGerak: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [[ls(4) + 6, "tunjuk", 1], [wf(3, 5), "emph", 1], [ls(8) + 30, "shrug", 0.7], [ls(10) + 70, "pegang", 0.6]];
  const bagasJalan = f >= ls(3) && f < ls(3) + 110;
  const bagasA = kerja(stand(bagasBase, bagasDuduk ? "duduk" : f >= ls(25) ? "tegak" : "santai", bagasMood, 3, bagasGerak, bagasExtra), "bagas");
  const bagasY = bg.at[1] + (bagasDuduk ? (f >= ls(9) && f < ls(10) ? -0.38 : -0.36) : 0) + (bagasJalan ? Math.abs(Math.sin(f * 0.45)) * 0.05 : 0) + 0.04;
  const bagasPos: Vec3 = [bg.at[0], bagasY, bg.at[2]];

  // Pak Darto
  const dt = dartoAt(f);
  const dartoDuduk = (f >= ls(9) && f < ls(10)) || f >= ls(30);
  const dartoLari = f >= ls(14) - 10 && f < wf(15, 2);
  const dartoMood: [number, Mood][] = [[0, "datar"], [ls(7), "curiga"], [ls(8), "datar"], [ls(14), "takut"], [wf(15, 2), "marah"], [JATUH + 8, "datar"], [ls(17) + 30, "lega"], [ls(25), "bangga"], [ls(29), "datar"], [wf(29, 8), "takut"], [ls(30), "datar"]];
  const dartoExtra: Partial<RetroParams> = {
    ...(f >= ls(5) && f < ls(7) ? { lookY: 1 } : {}),
    ...(f >= wf(29, 8) && f < ls(30) ? { lookY: 1, sweat: true } : {}),
    ...(f >= ls(30) ? { look: 1 } : {}),
    ...tanganAt(f, [[ls(17), ls(18), "tunjuk", "R"], [ls(26), ls(27), "jempol", "L"], [ls(5), ls(7) + 20, "genggam", "LR"], [ls(29), ls(30), "genggam", "LR"]]),
  };
  const dartoGerak: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [[ls(17) + 10, "tunjuk", 1], [ls(8) + 20, "think", 0.6]];
  const dartoA = kerja(stand(DARTO, dartoDuduk ? "duduk" : dartoLari ? "tegang" : "tegak", dartoMood, 11, dartoGerak, dartoExtra, [[ls(8) + 50, "shake", 0.6], [ls(17) + 40, "nod", 1]]), "darto");
  const dartoPos: Vec3 = [dt.at[0], dt.at[1] + (dartoDuduk ? -0.36 : 0) + (dartoLari ? Math.abs(Math.sin(f * 0.6)) * 0.06 : 0) + 0.04, dt.at[2]];
  const dartoGalah = (f >= ls(5) && f < ls(7) + 20) || (f >= ls(29) && f < ls(30));
  const bagasGalah = f >= ls(25) && f < ls(27);
  const senter = (f >= ls(14) - 10 && f < ls(18)) || f >= ls(30);

  // tikar & tikar ronda
  const tx = tikarX(f);
  const tikarAda = f >= wf(10, 1) - 2 && f < ls(25);
  const gelar = clamp01((f - wf(10, 1) + 2) / 20);
  const tikarRonda = f >= ls(5) && f < ls(9);

  // kalong: bergantung di kanopi; terbang (hook, "kalong", angin malam)
  const KALONG_GANTUNG: Vec3[] = [[2.2, 5.3, 2.4], [1.0, 5.45, 2.9], [-0.4, 5.6, 2.6], [2.8, 5.6, 1.2], [0.2, 5.5, 1.6]];
  const terbangHook = f < 50 ? { p: [lerp(-0.2, -4.6, f / 50), 1.5 + f * 0.025, lerp(4.4, 4.8, f / 50)] as Vec3, h: -Math.PI / 2 } : null;
  const tK = (f - wf(4, 3) + 8) / 45;
  const terbangKalong = tK > 0 && tK < 1 ? { p: [lerp(1.2, 8.5, tK), 5.4 + Math.sin(tK * Math.PI) * 1.2, lerp(0.8, 9, tK)] as Vec3, h: Math.atan2(7.3, 8.2) } : null;

  const grade = kilas ? { shadows: "#4a3a2a", highlights: "#ffd8a0", amount: 0.5 }
    : sains ? { shadows: "#16243a", highlights: "#a8dce8", amount: 0.3 }
      : night > 0.5 ? { shadows: "#141c38", highlights: "#a8bce8", amount: 0.32 }
        : magrib > 0.5 ? { shadows: "#3a2a58", highlights: "#ffb488", amount: 0.34 }
          : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };
  const fogCol = new THREE.Color("#f0c999").lerp(new THREE.Color("#c89aa8"), magrib * 0.5).lerp(new THREE.Color("#141a30"), night);
  const sunI = 4.0 * (1 - 0.9 * night);
  const near = (x: number, z: number, r = 45) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) < r;

  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.009 + night * 0.01]} />
      <hemisphereLight args={[new THREE.Color("#9cc4e8").lerp(new THREE.Color("#2a3a6a"), night).getStyle(), new THREE.Color("#a8844f").lerp(new THREE.Color("#1a1a2a"), night).getStyle(), 0.9 - night * 0.4 + kilat * 3]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI + night * 1.0}
        color={new THREE.Color("#ffc98c").lerp(new THREE.Color("#ff9a7a"), magrib * 0.6).lerp(new THREE.Color("#9ab4ff"), night).getStyle()}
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
      {/* cahaya bulan menembus tajuk ke tikar (malam) */}
      {night > 0.05 && <pointLight position={[4.2, 3.2, 4.2]} color="#9ab4ff" intensity={night * 9} distance={10} decay={2} />}
      {night > 0.05 && <pointLight position={[2.2, 2.6, 2.6]} color="#b8c8ff" intensity={night * 12} distance={9} decay={2} />}
      {night > 0.05 && <pointLight position={[0.5, 4.2, 6.0]} color="#8aa4f0" intensity={night * 18} distance={14} decay={2} />}
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={(1 - night) * (1 - magrib * 0.4)} />
        <mesh scale={385}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#d88aa0" side={THREE.BackSide} transparent opacity={magrib * 0.3 * (1 - night * 0.5)} fog={false} depthWrite={false} /></mesh>
        <mesh scale={380}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#0c1430" side={THREE.BackSide} transparent opacity={night * 0.94 * (1 - kilat * 0.6)} fog={false} depthWrite={false} /></mesh>
      </group>
      <Bintang at={[cam.pos[0], 0, cam.pos[2]]} opacity={night * 0.9 * (f >= ls(23) && f < ls(24) ? 0.2 : 1)} />
      {cam.pos[1] < 20 && <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={night * 0.85 + (f >= ls(23) && f < ls(24) ? 0.1 : 0)} f={f} />}

      {/* dunia kampung modern + alam */}
      <Pemandangan f={f} kosong={[[-10, 8, -5, 6.5], [-3, 8, 6.5, 13], [-60, 60, JALAN_Z - 2.6, JALAN_Z + 2.6]]}
        pohon={[{ jenis: "kelapa", at: [-15, 0, 1.5] }, { jenis: "pisang", at: [8.4, 0, -4.2] }, { jenis: "pisang", at: [-10.6, 0, 5.2] }, { jenis: "kelapa", at: [19, 0, 2], rotY: 2.5 }, { jenis: "stylized", at: [-22, 0, -11] }, { jenis: "tropis", at: [24, 0, -12] }, { jenis: "palem", at: [6.5, 0, -11] }]} />
      <KampungModern f={f} jalanZ={JALAN_Z} kosong={[[-10, 7.2, -5, 6.6]]} />
      <SemakBergoyang f={f} position={[-3.6, 0, -1.2]} />
      <SemakBergoyang f={f} position={[6.8, 0, 4.4]} warna="#5a9a48" />
      <KursiPlastik position={[POS[0] + 1.9, 0, POS[2] + 0.6]} rotY={-0.6} warna="#2f6db5" />

      {/* pohon asam + papan aturan + pos ronda */}
      <PohonAsamRaksasa f={f} angin={angin} jatuh={jatuh} retak={retakAt(f)} />
      <Papan position={PAPAN} rotY={0.25} w={1.9} h={1.2} legs={1.05} draw={gambarAturan} />
      <PosRonda position={POS} f={f} malam={night} />
      {f >= ls(27) - 10 && f < ls(29) && <TagPenunggu f={f} mode={f < wf(28, 0) ? "penunggu" : "lapuk"} balik={0} />}

      {/* tikar ronda (sore): digeser ke pos */}
      {tikarRonda && <Tikar position={[tikarRondaX(f), 0, 2.5]} w={1.8} d={1.0} warna={["#4a8a5a", "#e8d8a0"]} />}
      {/* tikar & bantal Bagas */}
      {tikarAda && <Tikar position={[tx - 1 + gelar, 0, TIKAR_Z]} w={Math.max(0.05, 2 * gelar)} />}
      {f >= wf(10, 1) + 10 && f < ls(25) && <Bantal position={BANTAL} gepeng={jatuh >= 1 ? 1 : 0} />}
      {f >= ls(30) && <><Tikar position={[TIKAR0, 0, TIKAR_Z]} /><Bantal position={BANTAL} gepeng={0} /></>}

      {/* efek: daun gugur tiap pukulan galah, krek, dahan jatuh */}
      {PUKUL.map((t, i) => <DaunGugur key={`d${i}`} f={f} t0={t} at={[3.4, 4.7, 2.0]} n={14} />)}
      {f < 150 && [0, 40, 90].map((t, i) => <DaunGugur key={`h${i}`} f={f} t0={t - 20} at={[[-1.6, 1.4, 2.4][i], 4.8, [3.0, 2.0, 2.6][i]]} n={10} dur={110} angin={0.2} />)}
      {[wf(7, 4), wf(13, 4), ls(14)].map((t, i) => <DaunGugur key={`k${i}`} f={f} t0={t} at={[2.9, 4.7, 1.95]} n={8} dur={60} />)}
      <AnginDaun f={f} kuat={f >= ls(11) && f < ls(18) ? angin : 0} pusat={[0, 0, 1]} />
      {f >= JATUH && f < JATUH + 45 && (
        <>
          <DustBurst origin={[4.8, 0.05, 2.05]} progress={(f - JATUH) / 45} radius={2.0} size={1.0} seed={3} color="#cbbca0" />
          <DebrisBurst origin={[4.8, 0.2, 2.05]} progress={(f - JATUH) / 30} count={26} spread={2.2} height={1.6} size={0.07} color="#5a4232" seed={9} />
          <DaunGugur f={f} t0={JATUH} at={[4.8, 1.2, 2.05]} n={24} dur={44} />
        </>
      )}
      {f >= JATUH && f < JATUH + 16 && <ComicVfx kind="bam" position={[5.2, 1.4, 2.2]} progress={(f - JATUH) / 16} size={0.9} label="BRAK!" />}
      {f >= wf(13, 4) && f < wf(13, 4) + 14 && <ComicVfx kind="shock" position={[3.0, 5.2, 2.0]} progress={(f - wf(13, 4)) / 14} size={0.6} label="KREK" />}
      {f >= ls(14) && f < ls(14) + 16 && <ComicVfx kind="shock" position={[3.1, 5.3, 2.05]} progress={(f - ls(14)) / 16} size={0.8} label="KREK!" />}
      {f >= wf(29, 8) && f < wf(29, 8) + 16 && <ComicVfx kind="shock" position={[3.0, 5.2, 2.0]} progress={(f - wf(29, 8)) / 16} size={0.6} label="krek" />}

      {/* kalong */}
      {(f < ls(5) || (f >= ls(11) && f < ls(17))) && KALONG_GANTUNG.map((p, i) => <Kalong key={i} position={p} f={f} terbang={false} seed={i} skala={2.0} />)}
      {terbangHook && <Kalong position={terbangHook.p} f={f} terbang heading={terbangHook.h} skala={1.6} />}
      {terbangKalong && <Kalong position={terbangKalong.p} f={f} terbang heading={terbangKalong.h} skala={1.8} />}
      {f >= ls(11) && f < ls(13) && [0, 1].map((i) => { const a = f * 0.04 + i * 3; return <Kalong key={`t${i}`} position={[Math.cos(a) * 7, 8 + Math.sin(f * 0.05 + i) * 0.8, Math.sin(a) * 7]} f={f} terbang heading={-a} skala={1.6} seed={i} />; })}

      {/* nyamuk & kelabang */}
      {f >= ls(9) && f < ls(10) && <Nyamuk pusat={[bagasPos[0], 1.3, bagasPos[2] + 0.1]} f={f} n={16} r={0.45} skala={1.3} />}
      {f >= ls(10) + 40 && f < ls(13) && <Nyamuk pusat={[tx - 0.1, 0.45, TIKAR_Z + 0.25]} f={f} n={f >= ls(12) ? 18 : 6} r={0.4} skala={1.2} seed={2} />}
      {f >= ls(24) && f < ls(25) && <Nyamuk pusat={[2.5, 0.35, 2.4]} f={f} n={10} r={0.3} skala={0.7} seed={5} />}
      {f >= ls(24) && f < ls(25) && <Kelabang dari={[1.75, 0.02, 2.2]} f={f} t0={ls(24) + 8} arah={-0.2} skala={1.6} />}

      {/* sains: CO₂ & petir */}
      <Co2 f={f} t0={ls(19)} t1={ls(21)} sebar={f < ls(20) ? 0 : smooth((f - ls(20)) / 60)} />
      <Petir f={f} start={wf(23, 5) - 2} to={[0.6, 9.6, 0.2]} seed={4} thick={1.2} />

      {/* tokoh (billboard 2D gaya Hacker Gagal) */}
      {bg.ada && near(bg.at[0], bg.at[2], 40) && (
        <>
          <RetroCard p={bagasA.p} props={bagasA.props} position={bagasPos} height={1.72} card={CARD_PBR} />
          {bagasGalah && <RetroInHand p={bagasA.p} position={bagasPos} height={1.72} cam={cam.pos} hand="R"><Galah /></RetroInHand>}
        </>
      )}
      {dt.ada && near(dt.at[0], dt.at[2], 40) && (
        <>
          <RetroCard p={dartoA.p} props={dartoA.props} position={dartoPos} height={1.55} card={CARD_PBR} />
          {dartoGalah && <RetroInHand p={dartoA.p} position={dartoPos} height={1.55} cam={cam.pos} hand="R"><Galah /></RetroInHand>}
          {senter && (
            <RetroInHand p={dartoA.p} position={dartoPos} height={1.55} cam={cam.pos} hand="L" off={[0, 0, 0.03]}>
              <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.025, 0.2, 10]} /><meshStandardMaterial color="#2a2a30" roughness={0.4} /></mesh>
              <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}><circleGeometry args={[0.03, 12]} /><meshBasicMaterial color="#fff4c8" toneMapped={false} /></mesh>
              <pointLight position={[0.4, 0, 0.2]} color="#ffe6a8" intensity={night * 6} distance={6} decay={2} />
            </RetroInHand>
          )}
        </>
      )}
      {/* teman ronda (malam, pos ronda) — duduk, satu tertidur */}
      {f >= ls(9) && f < ls(10) && RONDA.slice(0, 2).map((w, i) => (
        <RetroCard key={i} p={stand(w, "duduk", [[0, i ? "datar" : "senang"]], 50 + i, [], i === 1 ? { lidL: 1, lidR: 1 } : { sweat: true })} position={[POS[0] + [-0.1, 0.9][i] - 0.6, BALE_Y - 0.36 + 0.04, POS[2] - 0.3]} height={w.tinggi} card={CARD_PBR} />
      ))}
      {/* latar hidup sore: warga lewat, motor, ayam */}
      {night < 0.5 && f >= ls(3) && (
        <>
          <Pejalan f={f} j={{ who: LEWAT[0], dari: [-14, 0, JALAN_Z - 1.2], ke: [16, 0, JALAN_Z - 1.2], mulai: ls(3) - 40, durasi: 520 }} />
          <Pejalan f={f} j={{ who: LEWAT[1], dari: [14, 0, JALAN_Z + 1.4], ke: [-12, 0, JALAN_Z + 1.4], mulai: ls(25) - 60, durasi: 460, seed: 4 }} />
          <MotorLewat f={f} z={JALAN_Z + 0.6} x0={-20} x1={22} mulai={ls(5)} durasi={90} jeda={420} pengendara={LEWAT[2]} />
          <AyamKeliling f={f} h={AYAM} pusat={[7.2, 0, 3.4]} r={0.9} />
        </>
      )}
      {f >= ls(1) && f < ls(3) && <Glb path="models/kit/nature/Bush_Large.glb" position={[-9.6, 0, 1.0]} />}

      <CinePost
        look={{
          exposure: 1.1 - night * 0.22 + kilat * 0.6,
          env: 0.5 * (1 - night * 0.7),
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2 + night * 0.25 + kilat * 0.4,
          dof: { focus: cam.look, range: 11, blur: 1.4 },
          vignette: { offset: 0.32, darkness: 0.38 + night * 0.15 + kilas * 0.15 },
          grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- lapisan 2D: callout sains */
const Callout2D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const c = { pos: cam.pos, look: cam.look, fov: cam.fov };
  const p = (t: number) => clamp01((f - t) / 10);
  return (
    <>
      {f >= ls(11) + 10 && f < ls(12) && <ScreenCallout worldPos={[TIKAR0, 0.6, TIKAR_Z]} cam={c} label="JAM 01.00" sublabel="angin kencang dari utara" progress={p(ls(11) + 10)} offset={[0, -380]} />}
      {f >= ls(18) + 6 && f < ls(19) && <ScreenCallout worldPos={[0.5, 4.5, 1]} cam={c} label="BUKAN SETAN" progress={p(ls(18) + 6)} offset={[0, -300]} color="#5ad07a" />}
      {f >= wf(19, 5) && f < ls(20) && <ScreenCallout worldPos={[1, 7.6, 1]} cam={c} label="CO₂ MALAM HARI" sublabel="daun bernapas, tanpa fotosintesis" progress={p(wf(19, 5))} offset={[0, -320]} color="#8ad8f0" />}
      {f >= wf(20, 2) && f < ls(21) && <ScreenCallout worldPos={[0, 6.2, 0]} cam={c} label="SEDIKIT" sublabel="di udara terbuka cepat tersebar" progress={p(wf(20, 2))} offset={[0, -330]} color="#8ad8f0" />}
      {f >= wf(22, 1) && f < ls(23) && <ScreenCallout worldPos={DAHAN_JATUH_A} cam={c} label="DAHAN LAPUK" sublabel="busuk dari dalam, patah saat angin" progress={p(wf(22, 1))} offset={[0, -420]} />}
      {f >= wf(23, 6) && f < ls(24) && <ScreenCallout worldPos={[0.6, 8, 0.2]} cam={c} label="⚡ IMBAUAN BMKG" sublabel="jangan berteduh di bawah pohon saat petir" progress={p(wf(23, 6))} offset={[0, -260]} color="#ffd21a" />}
      {f >= wf(24, 3) && f < wf(24, 5) + 6 && <ScreenCallout worldPos={[2.5, 0.35, 2.4]} cam={c} label="NYAMUK MALARIA" sublabel="Anopheles, aktif tengah malam" progress={p(wf(24, 3))} offset={[-80, -320]} color="#f07a6a" />}
      {f >= wf(24, 6) && f < ls(25) && <ScreenCallout worldPos={[2.2, 0.03, 2.2]} cam={c} label="KELABANG" sublabel="berburu di tempat gelap & lembap" progress={p(wf(24, 6))} offset={[60, -420]} color="#f07a6a" />}
      {f >= ls(29) && f < ls(30) && <div style={{ position: "absolute", top: 210, left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial Black, sans-serif", fontSize: 54, color: "#fff4dc", letterSpacing: 6, textShadow: "0 4px 0 #2a1c10, 0 0 24px rgba(0,0,0,0.6)", opacity: clamp01((f - ls(29)) / 10) }}>SORE ITU…</div>}
      {/* kilat putih layar saat petir */}
      {f >= wf(23, 5) - 1 && f < wf(23, 5) + 6 && <AbsoluteFill style={{ background: "#eef2ff", opacity: 0.55 * (1 - (f - wf(23, 5) + 1) / 7) }} />}
    </>
  );
};

export const PohonAsam: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.03, far: 900, position: [2, 1, 10] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Callout2D f={f} />
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(PA_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const PA_PICKS = [5, 180, 290, 400, 500, 600, 690, 790, 870, 980, 1080, 1170, 1280, 1370, 1408, 1440, 1530, 1620, 1690, 1760, 1860, 1950, 2040, 2140, 2240, 2360, 2470, 2560, 2640, 2720, 2830, 2960];
export const PratinjauPohonAsam: React.FC = () => (
  <AbsoluteFill>
    {PA_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={PA_FRAMES} layout="none">
        <SeqGate i={i}>
          <PohonAsam withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === PA_PICKS[i] ? <>{children}</> : null;
};
