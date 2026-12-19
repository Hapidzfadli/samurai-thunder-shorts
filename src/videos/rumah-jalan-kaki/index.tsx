/* ================================================================== */
/* "RUMAH JALAN KAKI" — misteri → ketegangan → sains → emosi,          */
/* 98 dtk @30 fps, 1080×1920. Storyboard sinematik dari pengguna.       */
/* Satu kampung Bugis: rumah panggung dipikul 16 warga dari tanah lama  */
/* (x = -12) ke tanah baru (x = +12) di sepanjang jalan tanah (z = 0).  */
/* Hook = kilas-depan rumah sudah berjalan; lalu persiapan → ANGKAT! →  */
/* berjalan → sains distribusi beban → tiba, makan bersama, senja.      */
/* Suara: ElevenLabs "Hary" eleven_v4 (linimasa kata data/timing.json). */
/* Fakta: mappalette bola / marakka' bola (Bugis, Sulawesi Selatan);    */
/* barang & perabot dikeluarkan/diikat, bambu dipasang di bawah rumah,  */
/* tetua memberi aba-aba, pemilik menjamu makan. Miring & reaksi warga  */
/* = dramatisasi (ditandai di layar).                                   */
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
import { RetroCard, RetroInHand, CARD } from "../../characters";
import type { RetroParams } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance, type Gesture } from "../../characters/bodyLife";
import type { Tangan } from "../../characters/drawRetro";
import { KartuHewan } from "../uji-acuan/hewan2d";
import { SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { Pemandangan, MotorLewat, AyamKeliling, SemakBergoyang, KursiPlastik, Jemuran, TiangBeton, Kabel, LatarJauh, PotTanaman, Galon } from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import { TETUA, IBU, PEMIKUL_W, ANAK_W, PENONTON_W, BANTU_W, MAKAN_W } from "./cast";
import { RumahPanggung, Umpak, BambuPikul, BambuBahu, JalanTanah, TvTabung, TaliTiang, TikarMakan, PapanKayu, Panah } from "./dunia";
import {
  L, TOTAL, camAt, guncangAt, hxAt, angkatAt, lendutAt, miringAt, ayunAt, xrayAt, bambuAt, bahuAt, tanggaAda, faseAt, berjalan,
  PEMIKUL, pemikulAt, tetuaAt, ibuAt, anakAt, tvAt, pengikatAt, PENONTON, penontonAt, MAKAN, makanAda, ayamAt, RUMAH_LAIN,
  X0, X1, BAMBU_X, BAMBU_Y, BAHU_Z, TOKOH_T, KURSI_TETUA, TIANG_TALI, TIKAR, PUNCAK, LANTAI,
  HOOK_AKHIR, ANGKAT, JALAN_MULAI, TIBA, TURUN_AKHIR, WARGA_DATANG, POSISI, JONGKOK, MIRING, MIRING_PULIH,
} from "./kamera";

export const RJK_FRAMES: number = TOTAL;
export const RJK_AUDIO = "audio/rumah_jalan_kaki_master.mp3";
const FPS = 30;
const { ls, wf } = L;

const SUBS = buildSubs(TIMING as Timing, ["rumah", "berjalan", "truk", "sulap", "tradisi", "mappalette", "bola", "utuh", "kenangan", "bambu", "aba-aba", "angkat", "terangkat", "kompak", "keseimbangannya", "distribusi", "beban", "pundak", "otot", "bersama", "makan", "kebersamaan", "sulawesi", "berderit", "bergoyang"]);
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const AYAM = { jenis: "ayam" as const, warna: "#c8682a" };
const AYAM2 = { jenis: "ayam" as const, warna: "#f2ece0" };

/** jendela waktu → bentuk tangan */
const tanganAt = (f: number, jadwal: [number, number, Tangan, "L" | "R" | "LR"][]): Partial<RetroParams> => {
  const o: Partial<RetroParams> = {};
  for (const [a, b, t, s] of jadwal) if (f >= a && f < b) { if (s !== "R") o.handL = t; if (s !== "L") o.handR = t; }
  return o;
};
/** pose jalan menyamping yang ritmenya ikut fase langkah rombongan (serempak) */
const jalanSerempak = (f: number, seed: number, geser = 0): Partial<RetroParams> => {
  const ff = 40 + ((faseAt(f) + geser) / 2 / 0.8) * FPS;
  return bodyAt(ff, { stances: [[0, "tegak"]], fps: FPS, seed, walk: { from: 0, to: 1e7, pace: 0.8, view: "sideR" } });
};
/** ±1 pegas teredam (untuk hentakan) */
const pegas = (u: number, k = 7, w = 13) => (u < 0 ? 0 : Math.exp(-u * k) * Math.cos(u * w));

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const hx = hxAt(f), angkat = angkatAt(f), ayun = ayunAt(f), miring = miringAt(f), lendut = lendutAt(f);
  const jalan = berjalan(f);
  const rumahY = angkat + ayun;
  // senja: menguat dari tiba → penutup
  const senja = smooth((f - ls(16)) / (ls(18) + 60 - ls(16)));
  const sains = f >= ls(13) && f < ls(15);
  const near = (x: number, z: number, r = 45) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) < r;

  /* ---- pemikul ---- */
  const pemikul = PEMIKUL.map((pk, k) => {
    const pos = pemikulAt(f, k);
    if (!pos.ada) return null;
    const w = PEMIKUL_W[k];
    const kiri = pk.x < 0; // miring + → sisi kiri turun → pemikul kiri tertekan
    const tekan = miring > 0.02 && kiri ? clamp01((miring - 0.02) / 0.05) : 0;
    let body: Partial<RetroParams>;
    let squash = 0, bobY = 0;
    const pikul = f < HOOK_AKHIR || f >= POSISI;
    if (pos.jalan && pikul) body = jalanSerempak(f, k * 3, (k % 4) * 0.04);
    else if (pos.jalan) body = bodyAt(f, { stances: [[0, "tegak"]], fps: FPS, seed: k * 3, walk: { from: WARGA_DATANG + (k % 5) * 4, to: POSISI - 4, pace: 0.85 + (k % 3) * 0.08, view: k % 2 ? "sideL" : "sideR" } });
    else body = bodyAt(f, { stances: [[0, "tegak"], [JONGKOK - 6, "tegang"], [ANGKAT + 14, "tegak"]], fps: FPS, seed: k * 3 });
    // jongkok bersiap → hentak berdiri di "ANGKAT!" (variasi telat beberapa frame)
    const telat = (k * 5) % 4;
    if (f >= JONGKOK && f < ANGKAT + telat) squash = 0.13 * smooth((f - JONGKOK) / 14);
    else if (f >= ANGKAT + telat && f < ANGKAT + 50) { const u = (f - ANGKAT - telat) / FPS; squash = 0.13 * Math.exp(-u * 9) - 0.035 * Math.sin(Math.min(1, u * 3) * Math.PI) + 0.02 * pegas(u - 0.3); }
    if (pikul && angkat > 0.02) squash += 0.03 + 0.06 * tekan; // menahan beban
    bobY = 0;
    // tangan menggenggam bambu di bahu
    const pegang: Partial<RetroParams> = pikul && f >= POSISI - 0 || f < HOOK_AKHIR
      ? { armL: [-128 + (k % 3) * 6, -62], armR: [-122 + (k % 2) * 8, -70], handL: "genggam", handR: "genggam" }
      : {};
    const view = pikul ? "sideR" : body.view;
    const mood: Mood = f < HOOK_AKHIR ? (k % 3 ? "senang" : "bangga") : f < JONGKOK ? "senang" : f < ANGKAT + 20 ? "marah" : tekan > 0.2 ? "takut" : f >= TIBA ? "lega" : k % 4 === 0 ? "tertawa" : "senang";
    const face = faceAt(f, { moods: [[0, mood]], fps: FPS, seed: k * 7 + 1 });
    const p = { ...w, ...body, ...face, ...pegang, view, squash: (body.squash ?? 0) + squash, sweat: pikul && f >= ANGKAT, ...(f >= ANGKAT - 4 && f < ANGKAT + 16 ? { mouthOpen: 0.9 } : {}) } as RetroParams;
    return { k, p, at: [pos.at[0], bobY, pos.at[2] + (k % 2 ? -0.01 : 0.01)] as Vec3 };
  });

  /* ---- Pak Tetua ---- */
  const tt = tetuaAt(f);
  const tetuaAngkatTangan = f >= wf(8, 6) && f < ANGKAT + 4;
  const ayunTangan = f >= ANGKAT && f < ANGKAT + 14 ? smooth((f - ANGKAT) / 6) : 0;
  const tetuaMood: [number, Mood][] = [[0, "senang"], [WARGA_DATANG, "datar"], [wf(8, 6), "curiga"], [wf(9, 0), "datar"], [ANGKAT - 3, "marah"], [ANGKAT + 18, "senang"], [MIRING, "kaget"], [MIRING + 12, "marah"], [MIRING_PULIH, "senang"], [TIBA, "bangga"]];
  const tetuaGerak: Gesture[] = [[wf(9, 0), "emph", 0.6], [wf(9, 1), "emph", 0.7], [MIRING + 10, "tunjuk", 1], [wf(12, 17), "emph", 0.8], [TIBA + 10, "cheer", 0.8]];
  const tetuaBody = tt.jalan ? jalanSerempak(f, 61) : bodyAt(f, { stances: [[0, "tegak"], [wf(8, 6), "tegang"], [ANGKAT + 20, "senang"]], fps: FPS, seed: 61, gestures: tetuaGerak });
  const tetuaP = {
    ...TETUA, ...tetuaBody, ...faceAt(f, { moods: tetuaMood, fps: FPS, seed: 62, hits: [[wf(9, 0), "nod", 0.8], [wf(9, 1), "nod", 1]] }),
    ...(tetuaAngkatTangan || ayunTangan > 0 ? { view: "front", armR: [lerp(166, 40, ayunTangan), lerp(-4, 20, ayunTangan)] as [number, number], handR: "telapak" } : {}),
    ...(f >= MIRING && f < MIRING_PULIH ? { view: "front", armR: [118, -20] as [number, number], handR: "tunjuk" } : {}),
    ...(tt.jalan && !(f >= MIRING && f < MIRING_PULIH) ? { view: "sideR" } : {}),
  } as RetroParams;

  /* ---- Ibu pemilik rumah ---- */
  const ib = ibuAt(f);
  const ibuDiTiang = f < ls(6);
  const ibuP = {
    ...IBU,
    ...bodyAt(f, { stances: [[0, ibuDiTiang ? "santai" : "senang"]], fps: FPS, seed: 71, gestures: ibuDiTiang ? [] : [[ls(16) + 30, "pegang", 1], [TURUN_AKHIR, "cheer", 0.6]] }),
    ...faceAt(f, { moods: ibuDiTiang ? [[0, "sedih"], [wf(5, 9), "senang"]] : [[0, "takut"], [TIBA + 20, "lega"], [TURUN_AKHIR, "senang"]], fps: FPS, seed: 72 }),
    ...(ibuDiTiang ? { view: "sideL", armL: [-78 + 6 * Math.sin(f * 0.12), -14] as [number, number], handL: "telapak", headTilt: 8, lookY: 0.3 } : {}),
  } as RetroParams;

  /* ---- anak-anak bersorak ---- */
  const anak = [0, 1, 2].map((i) => {
    const pos = anakAt(f, i);
    if (!pos.ada) return null;
    const sorak = Math.sin(f * 0.21 + i * 2) > 0.3;
    const p = {
      ...ANAK_W[i], ...jalanSerempak(f, 80 + i, 0.3 * i),
      ...faceAt(f, { moods: [[0, i === 1 ? "tertawa" : "senang"]], fps: FPS, seed: 81 + i }),
      ...(sorak ? { armL: [-160, -8] as [number, number], armR: [-150, 10] as [number, number], handL: "telapak", handR: "telapak" } : {}),
    } as RetroParams;
    return { i, p, at: pos.at };
  });

  /* ---- montase: TV & tali ---- */
  const tv = [0, 1].map((i) => tvAt(f, i));
  const ikat = pengikatAt(f);

  /* ---- penonton (reaksi) ---- */
  const penontonMood = (i: number): [number, Mood][] => [[0, "kaget"], [HOOK_AKHIR, "senang"], [ANGKAT, i % 2 ? "kaget" : "tertawa"], [ANGKAT + 30, "senang"], [MIRING, "takut"], [MIRING_PULIH, "senang"]];
  const penonton = PENONTON.map((at, i) => {
    if (!penontonAt(f, i).ada || !near(at[0], at[2], 34)) return null;
    const g: Gesture[] = [[ANGKAT + 4, "cheer", 0.9], [MIRING + 4, "shrug", 0.5], [ls(15) + 20 + i * 7, "wave", 0.6], [i * 9 + 10, "tunjuk", 0.8]];
    const p = { ...PENONTON_W[i], ...bodyAt(f, { stances: [[0, i % 3 ? "tegak" : "santai"]], fps: FPS, seed: 90 + i, gestures: g }), ...faceAt(f, { moods: penontonMood(i), fps: FPS, seed: 91 + i }), view: "front", ...(at[2] < 0 ? {} : { back: false }) } as RetroParams;
    return { i, p, at };
  });

  /* ---- makan bersama ---- */
  const makan = makanAda(f) ? MAKAN.map((m, i) => {
    const kunyah = 0.25 + 0.25 * Math.sin(f * 0.5 + i);
    const p = {
      ...MAKAN_W[i], ...bodyAt(f, { stances: [[0, "duduk"]], fps: FPS, seed: 120 + i, gestures: [[ls(17) + 20 + i * 11, i % 2 ? "emph" : "pegang", 0.6], [ls(18) + 30 + i * 9, "cheer", i % 3 ? 0 : 0.6]] }),
      ...faceAt(f, { moods: [[0, i % 3 ? "senang" : "tertawa"]], fps: FPS, seed: 121 + i }),
      ...(m.hadap === "belakang" ? { back: true } : { mouthOpen: kunyah }),
    } as RetroParams;
    return { i, p, at: [m.at[0], -0.55, m.at[2]] as Vec3, h: MAKAN_W[i].tinggi };
  }) : [];

  /* ---- grading per babak ---- */
  const grade = senja > 0.4 ? { shadows: "#4a2a3a", highlights: "#ffb070", amount: 0.36 }
    : sains ? { shadows: "#1c2a44", highlights: "#b8e0f0", amount: 0.3 }
      : f >= ANGKAT && f < ls(13) ? { shadows: "#3a2c40", highlights: "#ffcf90", amount: 0.36 }
        : f < HOOK_AKHIR ? { shadows: "#3c3460", highlights: "#ffd090", amount: 0.34 }
          : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };
  const fogCol = new THREE.Color("#f0c999").lerp(new THREE.Color("#f0a070"), senja * 0.8);

  /* ---- debu langkah: 8 titik bergilir per langkah ---- */
  const langkah = Math.floor(faseAt(f)), sisaL = faseAt(f) - langkah;
  const debuLangkah = jalan && angkat > 0.02;

  return (
    <>
      <Rig cam={cam} shake={guncangAt(f)} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.008 + senja * 0.004]} />
      <hemisphereLight args={[new THREE.Color("#9cc4e8").lerp(new THREE.Color("#e8a080"), senja * 0.6).getStyle(), "#a8844f", 0.9 - senja * 0.25]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40 * (1 - senja * 0.45), cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={4.0 - senja * 0.8}
        color={new THREE.Color("#ffc98c").lerp(new THREE.Color("#ff9050"), senja).getStyle()}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1 - senja * 0.7} />
        <mesh scale={385}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#ff9a58" side={THREE.BackSide} transparent opacity={senja * 0.5} fog={false} depthWrite={false} /></mesh>
      </group>
      {cam.pos[1] < 22 && <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={0} f={f} />}

      {/* alam + kampung */}
      <Pemandangan f={f} datar={34} kosong={[[-34, 34, -8.5, 8.5], ...RUMAH_LAIN.map((r) => [r.at[0] - 5, r.at[0] + 5, r.at[2] - 4.5, r.at[2] + 4.5] as [number, number, number, number])]}
        pohon={[{ jenis: "kelapa", at: [-17, 0, -8.8] }, { jenis: "pisang", at: [-5.2, 0, -9.4] }, { jenis: "kelapa", at: [6.2, 0, -9.0], rotY: 1.4 }, { jenis: "palem", at: [17.4, 0, -8.6] }, { jenis: "pisang", at: [-14, 0, 9.0] }, { jenis: "kelapa", at: [3.5, 0, 10.5], rotY: 2.5 }, { jenis: "tropis", at: [19.5, 0, 9.2] }, { jenis: "stylized", at: [-31, 0, -3] }, { jenis: "kelapa", at: [33, 0, 4] }]} />
      <LatarJauh z={-26} x0={-50} x1={50} seed={3} />
      <JalanTanah panjang={110} lebar={8.6} />
      {RUMAH_LAIN.filter((r) => near(r.at[0], r.at[2], 60)).map((r, i) => <RumahPanggung key={i} position={r.at} rotY={r.rotY} warna={r.warna} jendelaBuka={0.4 + (i % 3) * 0.3} />)}
      {[-28, -14, 0, 14, 28].map((x) => <TiangBeton key={x} position={[x, 0, -5.6]} />)}
      <Kabel pts={[-28, -14, 0, 14, 28].map((x) => [x, 7.2, -5.6] as Vec3)} sag={0.6} />
      <Jemuran f={f} position={[-6, 0, -9.6]} panjang={2.6} />
      <Jemuran f={f} position={[16, 0, -9.4]} panjang={2.2} n={4} />
      <SemakBergoyang f={f} position={[-19, 0, -6.8]} />
      <SemakBergoyang f={f} position={[8.6, 0, 7.6]} warna="#5a9a48" />
      <SemakBergoyang f={f} position={[-9.4, 0, 7.4]} warna="#4f8a3a" />
      <PotTanaman position={[X1 - 4.2, 0, 3.4]} jenis="bunga" />
      <PotTanaman position={[X0 - 5.6, 0, -3.2]} jenis="lidah" />
      <Galon position={[X0 + 4.4, 0, -3.0]} />
      <KursiPlastik position={[KURSI_TETUA[0], 0, KURSI_TETUA[2]]} rotY={0.2} warna="#2f6db5" />
      <KursiPlastik position={[X0 + 5.2, 0, -3.4]} rotY={-0.5} warna="#d8342a" tumpuk={3} />
      <AyamKeliling f={f} h={AYAM} pusat={[X1 + 6.4, 0, -4.0]} r={0.9} />
      {f >= HOOK_AKHIR && <AyamKeliling f={f} h={AYAM2} pusat={[X0 + 6.8, 0, 5.4]} r={0.7} seed={3} />}
      <MotorLewat f={f} z={-4.6} x0={-34} x1={34} mulai={ls(2) - 20} durasi={120} jeda={9000} pengendara={PENONTON_W[3]} />
      <MotorLewat f={f} z={-4.4} x0={34} x1={-34} mulai={ls(15)} durasi={110} jeda={9000} warna="#2a5ab8" pengendara={PENONTON_W[5]} sisi={-1} />
      <PapanKayu at={[X1 + 4.4, 0, 4.9]} teks="TANAH BARU" sub="milik keluarga" rotY={-0.35} />

      {/* umpak: tanah lama (tersisa setelah rumah pergi) & tanah baru */}
      <Umpak x={X0} />
      <Umpak x={X1} />

      {/* rumah yang dipindah + bambu pikul (satu kelompok: ikut angkat, ayun, miring) */}
      <group position={[hx, rumahY, 0]} rotation={[0, 0, miring]}>
        <RumahPanggung ukur xray={xrayAt(f)} tangga={tanggaAda(f)} jendelaBuka={f < ls(7) ? 1 : 0} />
        {BAMBU_X.map((x, i) => { const b = bambuAt(f, i); return b.ada ? <BambuPikul key={i} x={x} y={BAMBU_Y + 0.12} dz={b.dz} lendut={lendut * 0.6} /> : null; })}
        {[1, -1].map((s) => { const b = bahuAt(f, s); return b.ada ? <BambuBahu key={s} z={s * (BAHU_Z - 0.13)} y={BAMBU_Y} dx={b.dx} lendut={lendut} /> : null; })}
      </group>

      {/* montase barang: TV turun tangga, tali di tiang */}
      {tv.map((t, i) => t.ada && <RetroCard key={`tv${i}`} p={{ ...BANTU_W[i], ...bodyAt(f, { stances: [[0, "tegang"]], fps: FPS, seed: 140 + i }), ...faceAt(f, { moods: [[0, i ? "takut" : "datar"]], fps: FPS, seed: 141 + i }), view: "front", back: i === 1, armL: [-58, -40], armR: [58, 40], handL: "telapak", handR: "telapak" } as RetroParams} position={[t.at[0], t.y + 0.02, t.at[2]]} height={1.66} card={CARD_PBR} />)}
      {tv[0].ada && <group position={[(tv[0].at[0] + tv[1].at[0]) / 2, tv[0].y + 0.78, (tv[0].at[2] + tv[1].at[2]) / 2 + 0.12]}><TvTabung /></group>}
      {f >= ls(7) - 6 && f < ls(9) && <TaliTiang at={[TIANG_TALI[0], 0, TIANG_TALI[2]]} muncul={clamp01((f - wf(7, 2)) / 40)} />}
      {ikat.ada && <RetroCard p={{ ...BANTU_W[2], ...bodyAt(f, { stances: [[0, "tegang"]], fps: FPS, seed: 150, gestures: [[wf(7, 2), "pegang", 1]] }), ...faceAt(f, { moods: [[0, "datar"]], fps: FPS, seed: 151 }), view: "sideL", armL: [-70 + 20 * Math.sin(f * 0.4), -30], handL: "genggam" } as RetroParams} position={ikat.at} height={1.66} card={CARD_PBR} />}
      {/* perabot yang sudah dikeluarkan (bertumpuk di halaman) */}
      {f >= ls(7) && f < ls(11) && <group position={[X0 + 6.6, 0, -4.4]}>
        <mesh position={[0, 0.25, 0]} castShadow><boxGeometry args={[0.9, 0.5, 0.5]} /><meshStandardMaterial color="#7a4a2a" roughness={0.7} /></mesh>
        <mesh position={[0.1, 0.62, 0]} castShadow><boxGeometry args={[0.6, 0.24, 0.4]} /><meshStandardMaterial color="#c8a070" roughness={0.8} /></mesh>
        <mesh position={[-0.9, 0.35, 0.2]} castShadow><cylinderGeometry args={[0.28, 0.28, 0.7, 14]} /><meshStandardMaterial color="#3a6a8a" roughness={0.5} /></mesh>
      </group>}

      {/* efek debu & benturan */}
      {f < HOOK_AKHIR && [0, 1, 2].map((i) => {
        const t0 = Math.floor(f / 18) * 18 - i * 18, u = (f - t0) / 54;
        return <DustBurst key={`hd${i}`} origin={[hxAt(t0) + 3.6 - i * 2.4, 0.05, 1.8 + (i % 2) * 1.6]} progress={u} count={14} radius={1.6} rise={0.5} size={0.7} color="#d2b88a" opacity={0.5} seed={t0 + i} />;
      })}
      {debuLangkah && near(hx, 0, 30) && [-3.4, -1.2, 1.2, 3.4].flatMap((x, j) => [1, -1].map((s) => (
        <DustBurst key={`dl${j}${s}`} origin={[hx + x + 0.1, 0.04, s * BAHU_Z + 0.25 * s]} progress={(sisaL + ((j + (s > 0 ? 0 : 1)) % 2) * 0.5) % 1} count={8} radius={0.7} rise={0.35} size={0.5} color="#cbb48a" opacity={0.6} seed={langkah * 8 + j * 2 + (s > 0 ? 0 : 1)} />
      )))}
      {f >= ANGKAT && f < ANGKAT + 60 && (
        <>
          <DustBurst origin={[X0, 0.05, 0]} progress={(f - ANGKAT) / 60} count={40} radius={4.6} rise={1.2} size={1.6} color="#d2b88a" opacity={0.8} seed={7} />
          <DebrisBurst origin={[X0, 0.15, 0]} progress={(f - ANGKAT) / 36} count={30} spread={4.0} height={1.2} size={0.05} color="#6a5442" seed={11} />
        </>
      )}
      {f >= ls(10) && f < ls(10) + 40 && <DustBurst origin={[X0 - 3, 0.05, 2.1]} progress={(f - ls(10)) / 40} count={14} radius={0.9} rise={0.4} size={0.6} color="#cbb48a" seed={13} />}
      {f >= TURUN_AKHIR - 8 && f < TURUN_AKHIR + 40 && <DustBurst origin={[X1, 0.05, 0]} progress={(f - TURUN_AKHIR + 8) / 48} count={34} radius={4.2} rise={0.8} size={1.3} color="#d2b88a" opacity={0.7} seed={17} />}
      {f >= MIRING && f < MIRING + 18 && <ComicVfx kind="shock" position={[hx - 3.2, LANTAI + 2.6, 2.6]} progress={(f - MIRING) / 18} size={0.8} label="KREK!" />}
      {f >= MIRING + 4 && f < MIRING_PULIH && <ComicVfx kind="sweat" position={[hx - 2.6, 1.3, 3.2]} progress={clamp01((f - MIRING - 4) / 16)} size={0.5} />}
      {f >= ls(10) + 4 && f < ls(10) + 20 && <ComicVfx kind="shock" position={[X0 - 2.4, 1.0, 2.6]} progress={(f - ls(10) - 4) / 16} size={0.45} label="kriet" />}

      {/* sains: panah beban */}
      {f >= wf(13, 5) - 6 && f < ls(15) && <Panah dari={[hx, PUNCAK + rumahY + 3.2, 0]} ke={[hx, PUNCAK + rumahY + 0.4, 0]} warna="#ff4a3a" tebal={0.2} muncul={clamp01((f - wf(13, 5) + 6) / 14) * (f >= wf(14, 5) ? 1 - clamp01((f - wf(14, 5)) / 20) * 0.6 : 1)} />}
      {f >= wf(14, 5) && f < ls(15) && PEMIKUL.map((pk, k) => <Panah key={`pb${k}`} dari={[hx + pk.x, BAMBU_Y + rumahY + 0.9, pk.z * 1.01]} ke={[hx + pk.x, BAMBU_Y + rumahY + 0.12, pk.z * 1.01]} warna="#5ae07a" tebal={0.06} muncul={clamp01((f - wf(14, 5) - (k % 8) * 2) / 10)} />)}

      {/* tokoh (billboard 2D gaya Hacker Gagal) */}
      {pemikul.map((m) => m && near(m.at[0], m.at[2], 40) && <RetroCard key={`pk${m.k}`} p={m.p} position={m.at} height={TOKOH_T} card={CARD_PBR} />)}
      {tt.ada && <RetroCard p={tetuaP} position={[tt.at[0], tt.at[1] + 0.02, tt.at[2]]} height={1.62} card={CARD_PBR} />}
      {ib.ada && <RetroCard p={ibuP} position={[ib.at[0], 0.02, ib.at[2]]} height={1.64} card={CARD_PBR} />}
      {anak.map((a) => a && <RetroCard key={`an${a.i}`} p={a.p} position={a.at} height={ANAK_W[a.i].tinggi} card={CARD_PBR} />)}
      {penonton.map((m) => m && <RetroCard key={`pn${m.i}`} p={m.p} position={m.at} height={PENONTON_W[m.i].tinggi} card={CARD_PBR} />)}
      {makan.map((m) => <RetroCard key={`mk${m.i}`} p={m.p} position={m.at} height={m.h} card={CARD_PBR} />)}
      {makan.length > 0 && <RetroInHand p={makan[2].p} position={makan[2].at} height={makan[2].h} cam={cam.pos} hand="R"><mesh><cylinderGeometry args={[0.035, 0.03, 0.1, 12]} /><meshStandardMaterial color="#c8862a" roughness={0.1} transparent opacity={0.85} /></mesh></RetroInHand>}
      {f >= ls(17) - 10 && <TikarMakan at={TIKAR} muncul={clamp01((f - ls(17) + 10) / 16)} />}

      {/* ayam kabur (hook) */}
      {[0, 1, 2].map((i) => { const a = ayamAt(f, i); return a.ada ? <KartuHewan key={`ay${i}`} h={{ ...(i % 2 ? AYAM2 : AYAM), walk: f * 0.9 + i, kepak: 0.6 + 0.4 * Math.sin(f * 0.8 + i), kaget: true }} position={a.at} rotY={-Math.PI / 2} /> : null; })}

      <CinePost
        look={{
          exposure: 1.1 - senja * 0.06,
          env: 0.5,
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2 + senja * 0.15,
          dof: { focus: cam.look, range: cam.fov < 38 ? 6 : 12, blur: 1.4 },
          vignette: { offset: 0.32, darkness: 0.38 + (sains ? 0.08 : 0) },
          grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- lapisan 2D */
const teksBesar: React.CSSProperties = { position: "absolute", left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial Black, sans-serif", color: "#fff4dc", textShadow: "0 5px 0 #2a1c10, 0 0 26px rgba(0,0,0,0.55)" };
const Lapis2D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const c = { pos: cam.pos, look: cam.look, fov: cam.fov };
  const p = (t: number) => clamp01((f - t) / 10);
  const hx = hxAt(f);
  const judul = f >= wf(3, 1) - 4 && f < ls(4) ? Math.min(p(wf(3, 1) - 4), clamp01((ls(4) - f) / 8)) : 0;
  return (
    <>
      {judul > 0 && (
        <div style={{ ...teksBesar, top: 250, opacity: judul, transform: `scale(${0.85 + 0.15 * smooth(judul)})` }}>
          <div style={{ fontSize: 92, letterSpacing: 4, color: "#ffd21a" }}>MAPPALETTE BOLA</div>
          <div style={{ fontSize: 40, marginTop: 6, letterSpacing: 2 }}>tradisi Bugis • Sulawesi Selatan</div>
        </div>
      )}
      {f >= ls(8) + 20 && f < POSISI - 10 && <ScreenCallout worldPos={[X0, 2.2, 0]} cam={c} label="WARGA BERDATANGAN" progress={p(ls(8) + 20)} offset={[0, -360]} />}
      {f >= MIRING + 8 && f < MIRING_PULIH + 10 && <ScreenCallout worldPos={[hx + 4.7, 2.1, 3.7]} cam={c} label="SEREMPAK!" sublabel="kata Pak Tetua" progress={p(MIRING + 8)} offset={[0, -300]} color="#ffd21a" />}
      {f >= MIRING - 10 && f < ls(13) && <div style={{ position: "absolute", top: 170, right: 40, fontFamily: "Poppins, Arial, sans-serif", fontSize: 26, color: "#fff", opacity: 0.75, background: "rgba(0,0,0,0.35)", padding: "4px 12px", borderRadius: 10 }}>adegan dramatisasi</div>}
      {f >= wf(13, 5) && f < ls(14) && <ScreenCallout worldPos={[hx, PUNCAK + 3.4, 0]} cam={c} label="BEBAN RUMAH" sublabel="terlalu berat untuk satu orang" progress={p(wf(13, 5))} offset={[0, -120]} color="#ff7a6a" />}
      {f >= wf(14, 5) && f < ls(15) && <ScreenCallout worldPos={[hx, 1.6, 3]} cam={c} label="DIBAGI KE BANYAK PUNDAK" sublabel="tiap orang menanggung sebagian" progress={p(wf(14, 5))} offset={[0, -460]} color="#5ae07a" />}
      {f >= wf(15, 8) + 10 && f < ls(16) && <ScreenCallout worldPos={[hx, 1, 0]} cam={c} label="BERGERAK BERSAMA" sublabel="satu ritme langkah" progress={p(wf(15, 8) + 10)} offset={[0, -380]} color="#ffd21a" />}
      {/* kilat putih tipis saat ANGKAT */}
      {f >= ANGKAT && f < ANGKAT + 5 && <AbsoluteFill style={{ background: "#fff6e0", opacity: 0.35 * (1 - (f - ANGKAT) / 5) }} />}
      {/* layar gelap tipis di akhir */}
      {f >= TOTAL - 24 && <AbsoluteFill style={{ background: "#1a0e08", opacity: 0.5 * clamp01((f - TOTAL + 24) / 24) }} />}
    </>
  );
};

export const RumahJalanKaki: React.FC<{ withAudio?: boolean; bersih?: boolean }> = ({ withAudio = true, bersih = false }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.03, far: 900, position: [2, 1, 10] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      {!bersih && <Lapis2D f={f} />}
      {!bersih && <SubtitlePop subs={SUBS} />}
      {!bersih && <Watermark corner="tl" opacity={0.6} />}
      {withAudio && <Audio src={staticFile(RJK_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const RJK_PICKS = [4, 60, 120, 250, 400, 520, 680, 820, 1000, 1080, 1130, 1180, 1260, 1330, 1400, 1470, 1495, 1540, 1620, 1720, 1860, 1960, 2080, 2200, 2330, 2440, 2530, 2600, 2680, 2760, 2860, 2930];
export const PratinjauRumahJalanKaki: React.FC = () => (
  <AbsoluteFill>
    {RJK_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={RJK_FRAMES} layout="none">
        <SeqGate i={i}>
          <RumahJalanKaki withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === RJK_PICKS[i] ? <>{children}</> : null;
};
