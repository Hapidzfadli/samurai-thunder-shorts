/* ================================================================== */
/* "MOBIL JEMURAN" — tetangga parkir di depan pagar, dibalas elegan.  */
/* Panduan masalah→solusi (komedi), ±89 dtk @30 fps, 1080×1920.       */
/* Cerita rekaan; fakta: Perda DKI 5/2014 Pasal 140 (wajib garasi).   */
/* Satu dunia gang perumahan: jalan di sumbu x, rumah "gue" di x = 0,  */
/* rumah tetangga x = 9, garasi sewaan di ujung gang x = -18.         */
/* Suara: ElevenLabs "Hary" eleven_v4 (linimasa kata data/timing.json). */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { ComicVfx, DustBurst, projectWorldToScreen } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";
import { RetroCard, RetroInHand, CARD, aksiAt, aksiDariData, RetroCard25, jalanSampingV2, jalanDepanV2, BASE_SIDE, BASE_BACK } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import type { Tangan } from "../../characters/drawRetro";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { Bintang } from "../lele-sumur/dunia";
import {
  Pemandangan, RumahMinimalis, JalanModern, LatarJauh, PagarMinimalis, KursiPlastik, MejaPlastik,
  LampuJalan, Jemuran, AyamKeliling, SemakBergoyang, Spanduk, TiangBeton, Kabel, MotorLewat, Pejalan, PotTanaman, Galon,
} from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import { GUE, TETANGGA, TETANGGA_BATIK, DARTO, RATMI, ANAK, WARGA, LEWAT } from "./cast";
import { SangkarBurung, TampahKerupuk, Kelereng, DaunDebu, PapanFasilitas, Gerbang, GarasiSewa, GelasKopi } from "./dunia";
import {
  L, camAt, nightAt, setHookV2, HOOK_V2, motorDz, gerbangGetar, MOTOR_TABRAK, tetAt, gueAt, dartoAt, ratmiAt, anakAt, wargaAt, debuAt, mobilDiGerbang,
  TOTAL, RUMAH_GUE, RUMAH_TET, RUMAH_KIRI, SEBERANG, PAGAR_Z, MOBIL, MOBIL_ATAP_Y, MOBIL_ATAP_X, MOBIL_KAP, MOBIL_GLB, MOTOR, KURSI_TERAS, LAMPU,
  GARASI_SEWA, MOBIL_SEWA, MOBIL_SKALA, TET_TEGUR, PAPAN, SANGKAR_T, TAMPAH_T, KELERENG_T, PAPAN_T, RATMI_DI,
} from "./kamera";

export const MJ_FRAMES: number = TOTAL;
export const MJ_AUDIO = "audio/mobil_jemuran_master.mp3";
const FPS = 30;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const { ls, wf } = L;

const SUBS = buildSubs(TIMING as Timing, ["tetangga", "mobil", "mobilnya", "garasi", "garasinya", "pagar", "motor", "kekunci", "negara", "perda", "jakarta", "wajib", "umum", "umum!", "tiga", "fasilitas", "gratis", "whatsapp", "sangkar", "kerupuk", "kelereng", "batik", "kondangan", "pucat", "pasar", "saya!", "kering", "ketawa", "bubar", "sewaan", "ngopi", "bersama", "komentar"]);
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const AYAM = { jenis: "ayam" as const, warna: "#c8682a" };
type Gerak = [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number];

const tanganAt = (f: number, jadwal: [number, number, Tangan, "L" | "R" | "LR"][]): Partial<RetroParams> => {
  const o: Partial<RetroParams> = {};
  for (const [a, b, t, s] of jadwal) if (f >= a && f < b) { if (s !== "R") o.handL = t; if (s !== "L") o.handR = t; }
  return o;
};
const NOL: Vec3 = [0, 0, 0];

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const v2 = HOOK_V2 && f < L.ls(2);
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const night = nightAt(f);
  const near = (x: number, z: number, r = 40) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) < r;

  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, gestures: Gerak[] = [], extra: Partial<RetroParams> = {}, hits: [number, "nod" | "shake" | "tilt", number][] = []) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);

  /* ---- tetangga ---- */
  const tp = tetAt(f);
  const batik = f >= ls(15);
  const tetMood: [number, Mood][] = [[0, "senang"], [ls(3), "nyengir"], [ls(4), "sombong"], [ls(5), "curiga"], [ls(6), "tertawa"], [ls(7), "sombong"], [ls(15), "datar"], [ls(16), "takut"], [ls(17), "marah"], [ls(18), "kaget"], [ls(19), "bingung"], [ls(20), "sedih"], [ls(22), "lega"]];
  const tetA = kerja(stand({ ...(batik ? TETANGGA_BATIK : TETANGGA), view: "front", sweat: f >= ls(16) && f < ls(23) } as RetroParams, f >= ls(16) && f < ls(21) ? "tegang" : "sombong", tetMood, 3,
    [[ls(4) + 6, "shrug", 1], [ls(6) + 10, "emph", 1], [ls(17) + 8, "emph", 1], [ls(19) + 30, "shrug", 0.8]],
    tanganAt(f, [[ls(4), ls(5), "telapak", "R"], [ls(17), ls(18), "genggam", "LR"]]), [[ls(6) + 20, "nod", 1], [ls(18) + 30, "shake", 1]]), "tet");
  const tetPos: Vec3 = [tp.at[0], 0.04, tp.at[2]];

  /* ---- gue (narator) ---- */
  const gp = gueAt(f);
  const gueMood: [number, Mood][] = [[0, "senang"], [ls(2), "bingung"], [wf(2, 3), "marah"], [ls(3), "curiga"], [ls(5), "bangga"], [ls(6), "marah"], [ls(7), "sedih"], [ls(8), "nyengir"], [ls(10), "senang"], [ls(12), "nyengir"], [ls(20), "tertawa"], [ls(23), "lega"], [ls(26), "senang"]];
  const gueA = kerja(stand({ ...GUE, view: "front", sweat: f >= ls(2) && f < ls(3) } as RetroParams, "santai", gueMood, 7,
    [[ls(5) + 8, "emph", 1], [ls(7) + 20, "shrug", 1], [ls(8) + 30, "think", 1], [ls(9) + 10, "tunjuk", 0.8], [ls(16) + 10, "pegang", 0.6]],
    tanganAt(f, [[ls(10), ls(12), "genggam", "R"], [wf(26, 4), TOTAL, "tunjuk", "R"]]), [[ls(8) + 6, "nod", 1]]), "gue");
  const guePos: Vec3 = [gp.at[0], 0.04 + (f >= ls(12) && f < ls(22) ? 0 : 0), gp.at[2]];

  /* ---- Pak Darto & Bu Ratmi ---- */
  const dp = dartoAt(f), rp = ratmiAt(f);
  const dartoA = kerja(stand({ ...DARTO, view: "front" } as RetroParams, "santai", [[0, "senang"], [ls(19), "nyengir"], [ls(20), "tertawa"]], 11,
    [[ls(19) + 50, "tunjuk", 1]], {}, [[ls(13) + 10, "nod", 1]]), "darto");
  const ratmiA = kerja(stand({ ...RATMI, view: "front" } as RetroParams, "santai", [[0, "senang"], [ls(17), "datar"], [ls(18), "datar"], [ls(19), "nyengir"], [ls(20), "tertawa"]], 15,
    [[ls(18) + 30, "pegang", 0.8]], tanganAt(f, [[ls(18), ls(19), "telapak", "R"]])), "ratmi");

  /* ---- anak-anak & warga ---- */
  const anak = ANAK.map((w, i) => {
    const p = anakAt(f, i);
    return p.ada ? { at: p.at, w: kerja(stand({ ...w, view: "front" } as RetroParams, "senang", [[0, "senang"], [ls(16), "kaget"], [ls(17), "takut"], [ls(19), "nyengir"], [ls(20), "tertawa"]], 40 + i), `anak${i}`), tinggi: w.tinggi } : null;
  });
  const warga = WARGA.map((w, i) => {
    const p = wargaAt(f, i);
    return p.ada ? { at: p.at, w: stand({ ...w, view: "front" } as RetroParams, f >= ls(20) ? "senang" : "santai", [[0, "curiga"], [ls(17), "kaget"], [ls(19), "nyengir"], [ls(20), "tertawa"]], 60 + i, [[ls(20) + 4 + i * 5, "cheer", 0.7], [ls(17) + 10 + i * 3, "pegang", 0.6]]), tinggi: w.tinggi } : null;
  });

  /* ---- benda ---- */
  const diGerbang = mobilDiGerbang(f);
  const sangkarAda = f >= SANGKAR_T && diGerbang;
  const tampahAda = f >= TAMPAH_T && diGerbang;
  const kering = clamp01((f - ls(21)) / 60);
  const grade = night > 0.5 ? { shadows: "#141a38", highlights: "#ffc070", amount: 0.34 }
    : f >= ls(16) && f < ls(18) ? { shadows: "#3a3e66", highlights: "#ffe0b0", amount: 0.3 }
      : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.28 };
  const fogCol = new THREE.Color("#f2d0a4").lerp(new THREE.Color("#121830"), night);
  const sunI = 4.0 * (1 - 0.92 * night);
  const lampuHead: Vec3 = [LAMPU[0] + 1.1, 4.9, LAMPU[2]];

  return (
    <>
      <Rig cam={cam} shake={NOL} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.009 + night * 0.012]} />
      <hemisphereLight args={[new THREE.Color("#9cc4e8").lerp(new THREE.Color(v2 ? "#4a68c0" : "#24305a"), night).getStyle(), new THREE.Color("#a8844f").lerp(new THREE.Color(v2 ? "#3a3050" : "#161624"), night).getStyle(), v2 ? 1.05 : 0.9 - night * 0.45]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI + night * 0.8}
        color={new THREE.Color("#ffc98c").lerp(new THREE.Color("#8aa4ff"), night).getStyle()}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      {night > 0.05 && <pointLight position={lampuHead} color="#ffc070" intensity={night * 40} distance={14} decay={2} />}
      {night > 0.05 && <pointLight position={[0, 5, 9]} color="#8aa4f0" intensity={night * 10} distance={16} decay={2} />}
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1 - night} />
        <mesh scale={380}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#0c1430" side={THREE.BackSide} transparent opacity={night * 0.94} fog={false} depthWrite={false} /></mesh>
      </group>
      <Bintang at={[cam.pos[0], 0, cam.pos[2]]} opacity={night * 0.9} />
      {cam.pos[1] < 20 && <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={night * 0.85} f={f} />}

      {/* alam: tanah berumput, bukit, gunung, pohon tropis */}
      <Pemandangan f={f} pusat={[-3, 0]} datar={30}
        kosong={[[-40, 30, -4.6, 4.6], [-13.2, 13.2, -14.6, -4.2], [-9.2, 17.2, 3.4, 12.4], [-21, -15, -11.2, -3.6]]}
        pohon={[{ jenis: "kelapa", at: [-4.5, 0, -15.5] }, { jenis: "pisang", at: [4.6, 0, -15.2] }, { jenis: "tropis", at: [15.2, 0, -9.5] }, { jenis: "palem", at: [-14.8, 0, -9.6] },
          { jenis: "kelapa", at: [-9.8, 0, 13.6] }, { jenis: "pisang", at: [8.6, 0, 13.8] }, { jenis: "tropis", at: [18.6, 0, 6] }, { jenis: "kelapa", at: [-23, 0, 2.5] }, { jenis: "palem", at: [-22.6, 0, -5.4] }]} />
      <JalanModern z={0} panjang={70} x={-4} />
      <LatarJauh z={-24} x0={-42} x1={40} seed={3} />
      <LatarJauh z={24} x0={-42} x1={40} hadap={Math.PI} seed={9} />

      {/* deretan rumah utara (menghadap jalan) + seberang */}
      <RumahMinimalis position={RUMAH_GUE} cat="#ecebe6" aksen="#9a6a3e" nomor="12" f={f} />
      <RumahMinimalis position={RUMAH_TET} cat="#e8eef2" aksen="#5a7a9a" nomor="14" f={f} />
      <RumahMinimalis position={RUMAH_KIRI} cat="#f0e8dc" aksen="#7a4a2a" nomor="10" lantai={2} f={f} />
      {SEBERANG.map((p, i) => near(p[0], p[2], 45) && <RumahMinimalis key={i} position={p} rotY={Math.PI} cat={["#eef0ea", "#f2e6d8", "#e6ecf0"][i]} aksen={["#8a5a32", "#5a3a2a", "#6a7a8a"][i]} nomor={["11", "13", "15"][i]} lantai={i === 1 ? 2 : 1} f={f} />)}

      {/* pagar & gerbang gue (terkunci, terhalang mobil) + pagar rumah kiri */}
      <PagarMinimalis position={[-2.4, 0, PAGAR_Z]} panjang={2.4} />
      <PagarMinimalis position={[2.4, 0, PAGAR_Z]} panjang={2.4} />
      <group position={[0, 0, PAGAR_Z]} rotation={[gerbangGetar(f), 0, gerbangGetar(f) * 0.4]}><Gerbang position={[0, 0, 0]} /></group>
      <PagarMinimalis position={[-11.4, 0, PAGAR_Z]} panjang={2.2} warna="#5a3a2a" />
      <PagarMinimalis position={[-6.9, 0, PAGAR_Z]} panjang={1.4} warna="#5a3a2a" />

      {/* halaman & teras gue */}
      <Glb path="models/kit/blendkit/kendaraan/skuter-matic.glb" position={[MOTOR[0], 0, MOTOR[2] + motorDz(f)]} rotation={[0, Math.sin(f * 0.7) * 0.04 * (motorDz(f) > 0.01 ? 1 : 0), 0]} />
      <KursiPlastik position={KURSI_TERAS} rotY={0.25} warna="#2f8a6a" />
      <MejaPlastik position={[KURSI_TERAS[0] - 0.75, 0, KURSI_TERAS[2] - 0.1]} />
      <GelasKopi position={[KURSI_TERAS[0] - 0.75, 0.72, KURSI_TERAS[2] - 0.1]} f={f} />
      <PotTanaman position={[-3.1, 0.25, -4.75]} jenis="palem" />
      <Glb path="models/kit/blendkit/alam/pot-lidah-mertua.glb" position={[2.9, 0.25, -4.8]} scale={1.1} />
      <Glb path="models/kit/blendkit/alam/pot-lidah-mertua.glb" position={[-1.4, 0.25, -6.1]} rotation={[0, 1.2, 0]} />
      <Galon position={[3.2, 0.25, -5.6]} />
      <Glb path="models/kit/blendkit/properti/tong-sampah-hijau.glb" position={[3.3, 0, -3.6]} scale={0.8} />
      {/* halaman tetangga: tanpa garasi, tanpa pagar */}
      <KursiPlastik position={[10.6, 0.25, -6.2]} rotY={-0.4} warna="#d8342a" tumpuk={2} />
      <Jemuran f={f} position={[-10.6, 0, -6.0]} rotY={0.1} />
      <AyamKeliling f={f} h={AYAM} pusat={[-8.0, 0, -5.6]} r={0.7} />
      {f >= ls(2) && f < ls(15) && <AyamKeliling f={f + 40} h={{ ...AYAM, warna: "#f4f0e8" }} pusat={[11.5, 0, 3.6]} r={0.5} seed={4} />}
      <SemakBergoyang f={f} position={[4.5, 0, -6.4]} />
      <SemakBergoyang f={f} position={[-4.5, 0, -6.6]} warna="#5a9a48" />

      {/* tiang listrik + kabel, lampu jalan, spanduk RT */}
      <TiangBeton position={[-6.2, 0, -3.8]} />
      <TiangBeton position={[11.8, 0, -3.8]} />
      <Kabel pts={[[-6.2, 7.2, -3.8], [11.8, 7.2, -3.8]]} sag={0.6} />
      <Kabel pts={[[-26, 7.2, -3.8], [-6.2, 7.2, -3.8]]} sag={0.6} />
      <LampuJalan position={LAMPU} nyala={night} />
      <Spanduk f={f} position={[15.5, 0, 3.6]} rotY={-0.3} teks="KERJA BAKTI MINGGU" sub="RT 05 • GANG MELATI" />

      {/* mobil tetangga: di depan gerbang → pindah ke garasi sewaan */}
      {diGerbang
        ? <Glb path={MOBIL_GLB} position={MOBIL} rotation={[0, Math.PI / 2, 0]} scale={MOBIL_SKALA} />
        : <Glb path={MOBIL_GLB} position={MOBIL_SEWA} rotation={[0, Math.PI, 0]} scale={MOBIL_SKALA} />}
      {diGerbang && <DaunDebu pusat={MOBIL} atapY={MOBIL_ATAP_Y} kapY={MOBIL_KAP[1]} atapX={MOBIL_ATAP_X - MOBIL[0]} jumlah={debuAt(f)} />}
      {sangkarAda && <SangkarBurung position={[MOBIL_ATAP_X, MOBIL_ATAP_Y, MOBIL[2]]} f={f} muncul={clamp01((f - SANGKAR_T) / 8)} />}
      {tampahAda && <TampahKerupuk position={MOBIL_KAP} muncul={clamp01((f - TAMPAH_T) / 8)} kering={kering} />}
      {f >= KELERENG_T - 10 && diGerbang && <Kelereng pusat={[0.3, 0, 1.15]} f={f} t0={KELERENG_T} muncul={clamp01((f - KELERENG_T + 10) / 10)} />}
      {f >= PAPAN_T && <PapanFasilitas position={PAPAN} muncul={clamp01((f - PAPAN_T) / 10)} />}
      {near(GARASI_SEWA[0], GARASI_SEWA[2], 30) && <GarasiSewa position={GARASI_SEWA} />}
      {f >= ls(22) && f < ls(22) + 40 && <DustBurst origin={[MOBIL_SEWA[0], 0.1, MOBIL_SEWA[2] + 2.4]} progress={clamp01((f - ls(22)) / 40)} radius={1.4} size={0.8} seed={6} color="#cbbca0" />}

      {/* latar hidup: pejalan & motor lewat */}
      {f >= ls(12) && <Pejalan f={f} j={{ who: LEWAT[0], dari: [10, 0, 3.3], ke: [17, 0, 3.3], mulai: ls(12), durasi: 200 }} />}
      {f >= ls(22) && <Pejalan f={f} j={{ who: LEWAT[1], dari: [-12, 0, 3.2], ke: [-4, 0, 3.2], mulai: ls(22), durasi: 220 }} />}
      <MotorLewat f={f} z={1.2} x0={-26} x1={22} mulai={ls(23)} durasi={110} jeda={260} pengendara={WARGA[3]} warna="#1fa84a" />

      {/* tokoh (billboard 2D gaya Hacker Gagal) */}
      {tp.ada && !v2 && <RetroCard p={tetA.p} props={tetA.props} position={tetPos} height={1.72} card={CARD_PBR} />}
      {tp.ada && v2 && (() => {
        // standar v2: jalan memantul (samping lalu membelakangi) sambil memutar kunci mobil — kunci di antara lapis badan & lengan
        const balik = f >= 62;
        const jalan = tp.jalan ? (balik ? { ...BASE_BACK, ...jalanDepanV2(f / 17, true, 0.9) } : { ...BASE_SIDE, ...jalanSampingV2(f / 17, 0.9) }) : {};
        const pt = { ...tetA.p, ...jalan, expr: "bangga" as const, armR: balik ? tetA.p.armR : [52 + 14 * Math.sin(f / 4), 70] as [number, number] } as RetroParams;
        return (
          <RetroCard25 p={pt} position={tetPos} height={1.72} card={CARD_PBR}>
            {!balik && <RetroInHand p={pt} position={tetPos} height={1.72} cam={cam.pos} hand="R" rot={[0, 0, f * 0.5]}>
              <mesh castShadow><boxGeometry args={[0.05, 0.08, 0.02]} /><meshStandardMaterial color="#1a1c22" roughness={0.3} /></mesh>
              <mesh position={[0, 0.06, 0]}><torusGeometry args={[0.02, 0.005, 8, 16]} /><meshStandardMaterial color="#d8d8e0" metalness={0.8} roughness={0.2} /></mesh>
            </RetroInHand>}
          </RetroCard25>
        );
      })()}
      {gp.ada && (
        <>
          <RetroCard p={gueA.p} props={gueA.props} position={guePos} height={1.7} card={CARD_PBR} />
          {f >= ls(10) && f < ls(12) && (
            <RetroInHand p={gueA.p} position={guePos} height={1.7} cam={cam.pos} hand="R">
              <mesh><boxGeometry args={[0.075, 0.15, 0.012]} /><meshStandardMaterial color="#1c1b22" roughness={0.3} /></mesh>
              <mesh position={[0, 0, 0.007]}><planeGeometry args={[0.065, 0.13]} /><meshBasicMaterial color="#9ee8b0" /></mesh>
            </RetroInHand>
          )}
        </>
      )}
      {dp.ada && (
        <>
          <RetroCard p={dartoA.p} props={dartoA.props} position={[dp.at[0], 0.04, dp.at[2]]} height={1.62} card={CARD_PBR} />
          {f < SANGKAR_T && <RetroInHand p={dartoA.p} position={[dp.at[0], 0.04, dp.at[2]]} height={1.62} cam={cam.pos} hand="R"><SangkarBurung position={[0, -0.3, 0]} f={f} skala={0.6} /></RetroInHand>}
        </>
      )}
      {rp.ada && (
        <>
          <RetroCard p={ratmiA.p} props={ratmiA.props} position={[rp.at[0], 0.04, rp.at[2]]} height={1.6} card={CARD_PBR} />
          {f < TAMPAH_T && <RetroInHand p={ratmiA.p} position={[rp.at[0], 0.04, rp.at[2]]} height={1.6} cam={cam.pos} hand="R"><TampahKerupuk position={[0, 0.05, 0]} rotY={0} /></RetroInHand>}
        </>
      )}
      {anak.map((a, i) => a && <RetroCard key={`an${i}`} p={a.w.p} props={a.w.props} position={[a.at[0], 0.04, a.at[2]]} height={a.tinggi} card={CARD_PBR} />)}
      {warga.map((w, i) => w && near(w.at[0], w.at[2]) && <RetroCard key={`wg${i}`} p={w.w} position={[w.at[0], 0.18, w.at[2]]} height={w.tinggi} card={CARD_PBR} />)}

      {/* efek komik */}
      {f >= ls(16) && f < ls(16) + 30 && tp.ada && <ComicVfx kind="shock" position={[tp.at[0] + 0.3, 2.05, tp.at[2]]} progress={clamp01((f - ls(16)) / 12)} size={0.5} />}
      {f >= ls(17) && f < ls(18) && tp.ada && <ComicVfx kind="anger" position={[tp.at[0] - 0.3, 2.1, tp.at[2]]} progress={clamp01((f - ls(17)) / 12)} size={0.5} />}
      {f >= ls(21) + 10 && f < ls(22) && tp.ada && <ComicVfx kind="sweat" position={[tp.at[0] + 0.3, 1.5, tp.at[2]]} progress={clamp01((f - ls(21) - 10) / 12)} size={0.4} />}
      {f >= ls(8) + 20 && f < ls(10) && <ComicVfx kind="sparkle" position={[KURSI_TERAS[0] + 0.35, 1.95, KURSI_TERAS[2] + 0.1]} progress={clamp01((f - ls(8) - 20) / 14)} size={0.45} />}
      {MOTOR_TABRAK.map((h, i) => f >= h && f < h + 14 && <ComicVfx key={`dug${i}`} kind="bam" position={[0.3, 1.0, PAGAR_Z - 0.1]} progress={clamp01((f - h) / 14)} size={0.5} label="DUG!" />)}
      {f >= ls(2) + 10 && f < ls(3) && <ComicVfx kind="sweat" position={[gp.at[0] - 0.3, 1.75, gp.at[2]]} progress={clamp01((f - ls(2) - 10) / 12)} size={0.35} />}
      {f >= wf(2, 6) + 12 && f < ls(3) && <ComicVfx kind="anger" position={[gp.at[0] + 0.3, 1.85, gp.at[2]]} progress={clamp01((f - wf(2, 6) - 12) / 8)} size={0.4} />}

      <CinePost
        look={{
          exposure: v2 ? 1.22 : 1.1 - night * 0.18,
          env: v2 ? 0.45 : 0.5 * (1 - night * 0.7),
          ...(v2 ? { ink: { strength: 0, contrast: 1.05, saturation: 1.3 } } : {}),
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: v2 ? 0.8 : 0.2 + night * 0.35,
          dof: v2 ? { focus: cam.look, range: 5, blur: 2.2 } : { focus: cam.look, range: 10, blur: 1.4 },
          vignette: { offset: 0.32, darkness: 0.38 + night * 0.15 },
          grade: v2 ? { shadows: "#2c4aa0", highlights: "#ffcf88", amount: 0.3 } : grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- lapisan 2D */
const FONT = "PoppinsXB, Arial Black, sans-serif";
const Balon: React.FC<{ f: number; t0: number; t1: number; at: Vec3; teks: string; ekor?: "kiri" | "kanan"; dy?: number; warna?: string }> = ({ f, t0, t1, at, teks, ekor = "kiri", dy = -50, warna = "#ffffff" }) => {
  if (f < t0 || f >= t1) return null;
  const cam = camAt(f);
  const pr = projectWorldToScreen(at, { pos: cam.pos, look: cam.look, fov: cam.fov }, 1080, 1920);
  if (!pr.visible) return null;
  const p = clamp01((f - t0) / 7), out = clamp01((t1 - f) / 5);
  const s = (p < 0.6 ? lerp(0.5, 1.12, p / 0.6) : lerp(1.12, 1, (p - 0.6) / 0.4)) * out;
  const x = Math.max(300, Math.min(780, pr.x)), y = Math.max(360, Math.min(1150, pr.y + dy));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) scale(${s})`, transformOrigin: ekor === "kiri" ? "20% 100%" : "80% 100%" }}>
      <div style={{ background: warna, border: "7px solid #22160f", borderRadius: 40, padding: "20px 36px", fontFamily: FONT, fontSize: 60, lineHeight: 1.12, color: "#22160f", whiteSpace: "pre", textAlign: "center", boxShadow: "0 8px 0 rgba(0,0,0,0.25)" }}>{teks}</div>
      <svg width={60} height={46} style={{ position: "absolute", bottom: -38, [ekor === "kiri" ? "left" : "right"]: 46 }}><path d={ekor === "kiri" ? "M4 0 L40 0 L10 42 Z" : "M20 0 L56 0 L50 42 Z"} fill={warna} stroke="#22160f" strokeWidth={7} strokeLinejoin="round" /><rect x={0} y={0} width={60} height={8} fill={warna} /></svg>
    </div>
  );
};

/** layar HP: grup WhatsApp RT (tanpa emoji — font render tidak memuatnya) */
const HpGrup: React.FC<{ f: number }> = ({ f }) => {
  const t0 = wf(10, 3), t1 = ls(12) - 4;
  if (f < t0 || f >= t1) return null;
  const masuk = smooth((f - t0) / 12), keluar = smooth((t1 - f) / 8);
  const pesan: { t: number; dari?: string; teks: string; aku?: boolean }[] = [
    { t: wf(11, 0), teks: "Ada fasilitas baru di depan\nrumah saya. GRATIS,\nsilakan dipakai.", aku: true },
    { t: wf(11, 8), dari: "Pak Darto", teks: "Siap! Burung saya\nbutuh tempat." },
    { t: wf(11, 9) + 6, dari: "Bu Ratmi", teks: "Ikut jemur kerupuk ya." },
  ];
  return (
    <div style={{ position: "absolute", left: 190, top: 300 + (1 - masuk) * 900, width: 700, height: 1000, opacity: keluar, background: "#1c1b22", borderRadius: 70, padding: 22, boxShadow: "0 30px 60px rgba(0,0,0,0.45)" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 52, overflow: "hidden", background: "#ece4d8", fontFamily: "Poppins, Arial, sans-serif" }}>
        <div style={{ background: "#1f7a5a", color: "#fff", padding: "34px 34px 24px" }}>
          <div style={{ fontFamily: FONT, fontSize: 42 }}>Grup RT 05 Gang Melati</div>
          <div style={{ fontSize: 28, opacity: 0.85 }}>48 anggota</div>
        </div>
        <div style={{ padding: 26, display: "flex", flexDirection: "column", gap: 22 }}>
          {pesan.map((m, i) => {
            const k = smooth((f - m.t) / 6);
            if (k <= 0) return null;
            return (
              <div key={i} style={{ alignSelf: m.aku ? "flex-end" : "flex-start", maxWidth: 560, transform: `scale(${lerp(0.7, 1, k)})`, opacity: k, transformOrigin: m.aku ? "100% 0" : "0 0", background: m.aku ? "#d4f5c0" : "#fff", borderRadius: 26, padding: "16px 24px", boxShadow: "0 3px 0 rgba(0,0,0,0.12)" }}>
                {m.dari && <div style={{ fontSize: 28, fontWeight: 800, color: i === 1 ? "#c0392b" : "#2a6ab0" }}>{m.dari}</div>}
                <div style={{ fontSize: 38, color: "#1c1b22", whiteSpace: "pre", lineHeight: 1.25, fontWeight: m.aku ? 700 : 500 }}>{m.teks}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const Judul: React.FC<{ f: number; t0: number; t1: number; teks: string; top?: number; size?: number; warna?: string }> = ({ f, t0, t1, teks, top = 230, size = 58, warna = "#fff4dc" }) =>
  f >= t0 && f < t1 ? <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontSize: size, color: warna, letterSpacing: 5, whiteSpace: "pre", textShadow: "0 5px 0 #22160f, 0 0 18px rgba(0,0,0,0.4)", opacity: Math.min(clamp01((f - t0) / 8), clamp01((t1 - f) / 8)), transform: `scale(${lerp(1.3, 1, smooth((f - t0) / 10))})` }}>{teks}</div> : null;

const Jam: React.FC<{ f: number; t0: number; t1: number; dari: number; ke?: number }> = ({ f, t0, t1, dari, ke }) => {
  if (f < t0 || f >= t1) return null;
  const u = ke === undefined ? 0 : smooth((f - t0 - 10) / Math.max(1, t1 - t0 - 30));
  const menit = Math.round(lerp(dari * 60, (ke ?? dari) * 60, u));
  const hh = String(Math.floor(menit / 60)).padStart(2, "0"), mm = String(menit % 60).padStart(2, "0");
  return (
    <div style={{ position: "absolute", top: 200, right: 60, background: "#22160f", color: "#ffd21a", fontFamily: FONT, fontSize: 58, padding: "10px 26px", borderRadius: 18, border: "5px solid #ffd21a", opacity: Math.min(clamp01((f - t0) / 8), clamp01((t1 - f) / 8)) }}>{hh}.{mm}</div>
  );
};

const Callout2D: React.FC<{ f: number }> = ({ f }) => {
  const p = (t: number) => clamp01((f - t) / 10);
  const hari = f >= ls(7) && f < ls(8) ? Math.min(3, 1 + Math.floor((f - ls(7)) / ((ls(8) - ls(7)) / 3))) : 0;
  const bubar = f >= wf(21, 5) && f < ls(22);
  return (
    <>
      <Balon f={f} t0={wf(4, 0) - 2} t1={ls(5) + 4} at={[TET_TEGUR[0], 1.95, TET_TEGUR[2]]} teks={"Santai, Mas.\nJalan milik negara!"} ekor="kanan" />
      <Balon f={f} t0={wf(6, 2) - 2} t1={ls(7)} at={[TET_TEGUR[0], 1.95, TET_TEGUR[2]]} teks={"Perda apaan?\nIni jalan umum!"} ekor="kanan" warna="#ffe14a" />
      <Balon f={f} t0={wf(17, 2) - 3} t1={ls(18)} at={[2.5, 1.95, 0.6]} teks="INI MOBIL SAYA!" ekor="kanan" warna="#ff8a6a" />
      <Balon f={f} t0={wf(18, 4) - 3} t1={ls(19)} at={[RATMI_DI[0], 1.85, RATMI_DI[2]]} teks={"Sabar, Pak,\nkerupuknya belum kering."} ekor="kanan" />
      <Balon f={f} t0={wf(19, 3) - 3} t1={ls(20) + 4} at={[-1.35, 1.85, 0.35]} teks={"Kan jalan\nmilik negara."} />
      {/* fakta Perda */}
      {f >= wf(5, 3) - 2 && f < ls(6) && (
        <div style={{ position: "absolute", top: 260, left: 90, right: 90, background: "#fbf8ee", border: "8px solid #22160f", borderRadius: 26, padding: "26px 34px", fontFamily: FONT, color: "#22160f", textAlign: "center", transform: `scale(${lerp(0.6, 1, smooth(p(wf(5, 3) - 2)))}) rotate(-2deg)`, boxShadow: "0 12px 0 rgba(0,0,0,0.25)" }}>
          <div style={{ fontSize: 40, color: "#c0392b", letterSpacing: 3 }}>PERDA DKI No. 5/2014 • Ps. 140</div>
          <div style={{ fontSize: 60, lineHeight: 1.1, marginTop: 10 }}>Punya mobil<br />WAJIB punya garasi</div>
        </div>
      )}
      {hari > 0 && <Judul f={f} t0={ls(7)} t1={ls(8)} teks={`HARI KE-${hari}`} size={76} warna="#ffd21a" />}
      <HpGrup f={f} />
      <Jam f={f} t0={ls(12)} t1={ls(13)} dari={6} />
      <Jam f={f} t0={ls(15)} t1={ls(16)} dari={7} />
      <Jam f={f} t0={ls(21)} t1={ls(22)} dari={7} ke={10} />
      <Judul f={f} t0={ls(10)} t1={wf(10, 3)} teks="MINGGU PAGI…" />
      <Judul f={f} t0={ls(22)} t1={ls(22) + 50} teks="BESOKNYA…" />
      {bubar && (
        <div style={{ position: "absolute", top: 380, left: 0, right: 0, textAlign: "center", fontFamily: FONT }}>
          <div style={{ display: "inline-block", color: "#d8342a", border: "10px solid #d8342a", borderRadius: 20, padding: "10px 34px", fontSize: 76, letterSpacing: 4, background: "rgba(255,250,240,0.85)", transform: `rotate(-8deg) scale(${lerp(2.2, 1, smooth(p(wf(21, 5)) * 1.6))})` }}>KONDANGAN<br />BUBAR</div>
        </div>
      )}
      {f >= wf(26, 4) && <Judul f={f} t0={wf(26, 4)} t1={TOTAL + 10} teks="TULIS DI KOMENTAR!" top={260} size={62} warna="#ffffff" />}
      {f >= ls(20) && <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial, sans-serif", fontSize: 30, color: "#fff", opacity: 0.8 * p(ls(20)), textShadow: "0 2px 4px #000" }}>cerita rekaan • untuk hiburan</div>}
    </>
  );
};

/** Uji standar v2 (18 Des 2026): hook 0 – ls(2) dengan kamera ikut-subjek, tokoh 2.5D besar, malam lebih cerah & jenuh. */
export const HOOK_V2_FRAMES = L.ls(2);
export const HookMobilJemuranV2: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => <MobilJemuran withAudio={withAudio} v2 />;
export const MobilJemuran: React.FC<{ withAudio?: boolean; v2?: boolean }> = ({ withAudio = true, v2 = false }) => {
  const f = useCurrentFrame();
  setHookV2(v2);
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.03, far: 900, position: [2, 1, 10] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Callout2D f={f} />
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(MJ_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const MJ_PICKS = [5, 120, 200, 250, 300, 400, 520, 640, 760, 880, 1050, 1150, 1240, 1300, 1380, 1470, 1560, 1640, 1730, 1800, 1930, 2030, 2120, 2200, 2300, 2420, 2520, 2640];
export const PratinjauMobilJemuran: React.FC = () => (
  <AbsoluteFill>
    {MJ_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={MJ_FRAMES} layout="none">
        <SeqGate i={i}>
          <MobilJemuran withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === MJ_PICKS[i] ? <>{children}</> : null;
};
