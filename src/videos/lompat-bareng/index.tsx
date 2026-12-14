/* ================================================================== */
/* "GIMANA KALO SEMUA ORANG INDONESIA LOMPAT BARENG?"                   */
/* Komedi eskalasi format A, ±65 dtk @30 fps, 1080×1920.               */
/* Satu kampung modern: jalan (sumbu x, z = 6) penuh warga, warung +   */
/* TV + papan 3 zona waktu (timur), pos ronda + toa & pos BMKG (barat), */
/* pesawat lewat di atas kampung (kamera masuk kabin lewat jendela).   */
/* Suara: ElevenLabs "Hary" (linimasa kata di data/timing.json).       */
/* Fakta: BPS SUPAS 2025 284,67 juta jiwa; hitungan: 55 kg × lompat     */
/* 30 cm → Bumi geser ≈ 0,8 fm (< proton), energi ≈ 4,6e10 J ≈ 11 t TNT. */
/* Sinyal telat, toa, telepon BMKG = rekaan komedi (endcard).           */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { DustBurst, ScreenCallout, ComicVfx } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";
import { RetroCard, RetroInHand, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { KartuHewan } from "../uji-acuan/hewan2d";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { KampungModern, Pemandangan, Pejalan, MotorLewat, Warung, KursiPlastik, MejaPlastik, MotorMatic, Spanduk, SemakBergoyang } from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import { BAYU, PAKRT, BMKG, WARGA, PENUMPANG, OJOL, AYAM } from "./cast";
import { kondisiAt } from "../../characters/kostum";
import type { Tangan } from "../../characters/drawRetro";
import {
  lompatY, TvWarung, PapanJam, PapanTeks, Toa, GelasTeh, Hp, PosBmkg, Pesawat, KerumunanJauh, useKartuKerumunan, Konfeti,
  drawSains, drawJumlah, drawZona, drawRekaan, type LayarMode,
} from "./dunia";

export const LB_FRAMES: number = TIMING.total;
import { L, camAt, NEAR, WIT, PLX, GELAS, SAINS, PL_Y, PL_Z } from "./kamera";
export const LB_AUDIO = "audio/lompat_bareng_master.mp3";
const FPS = 30;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const { ls, wf } = L;

const SUBS = buildSubs(TIMING as Timing, ["lompat", "lompat!", "geser", "indonesia", "juta", "televisi", "zona", "papua", "sarapan", "sinyal", "jongkok", "toa", "pesawat", "kabin", "ayam", "proton", "tnt", "bergetar", "bmkg", "diulang", "sensor", "sopan", "belum", "bareng"].map((s) => s.replace(/[.,?!:]$/, "")));
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };

/* ---------------------------------------------------------------- tata letak dunia */
const BAYU_JALAN: Vec3 = [0, 0, 6.6];
const BAYU_KURSI: Vec3 = [10.2, 0, 0.95];
const MEJA: Vec3 = [10.2, 0, 1.75];
const TV: Vec3 = [8.85, 0, 1.55];
const JAM: Vec3 = [12.9, 0, 1.5];
const AY: Vec3 = [1.3, 0, 8.0];
const POS_RONDA: Vec3 = [-10.4, 0, 0.6];
const TOA: Vec3 = [-7.7, 0, 2.5];
const RT: Vec3 = [-8.35, 0, 2.75];
const BMKG_POS: Vec3 = [-4.0, 0, 0.0];
const PETUGAS: Vec3 = [-3.3, 0, 0.75];
const FAR: [number, number][] = (() => {
  const o: [number, number][] = [];
  for (let x = -40; x <= 40; x += 1.35) for (const z of [2.0, 3.2, 4.4, 5.6, 6.8, 8.0]) {
    if (x > 5 && x < 28) continue; // warung, TV, papan jam & zona WIT: kamera dekat, jangan terhalang
    if (z < 3 && Math.abs(x) < 14) continue; // halaman tengah: TV, papan, spanduk, pos BMKG, pos ronda
    if (Math.abs(x) < 9.2 && (z > 4.0 || NEAR.some(([a, b]) => Math.hypot(a - x, b - z) < 1.1))) continue; // tengah: hanya baris belakang, jangan tutupi Bayu
    o.push([x + Math.sin(x * 7.1 + z) * 0.3, z + Math.cos(x * 3.3) * 0.25]);
  }
  return o;
})();

/* ---------------------------------------------------------------- jadwal lompat kerumunan (frame mulai, termasuk jongkok 6 frame) */
const BARENG: number[] = [wf(1, 3) - 6, wf(2, 5) - 6, wf(5, 3) - 6, ls(14) + 2, ls(14) + 34, wf(17, 2) - 22, wf(24, 3) - 4];
/** gelombang "284 juta" berjalan dari tengah ke tepi */
const gelombang = (x: number) => ls(3) + 14 + Math.abs(x) * 0.9;
const mulaiLompat = (f: number, i: number, x: number): number => {
  const S = [...BARENG, gelombang(x)];
  // separuh mendarat (genap), separuh baru jongkok (ganjil) di baris 10
  if (i % 2 === 0) S.push(wf(10, 2) - 22); else S.push(wf(10, 5) - 2);
  let best = -999;
  for (const s of S) if (s <= f && s > best) best = s;
  return best;
};
const kerumunanMuncul = (f: number) => f >= ls(1) - 4;

/** guncangan hanya saat benturan (pendaratan massal) */
const SHAKE_AT = [wf(1, 3) + 16, wf(5, 3) + 16, wf(17, 2)];
const shakeAt = (f: number): Vec3 => {
  let a = 0;
  for (const t of SHAKE_AT) { const u = f - t; if (u >= 0 && u < 14) a = Math.max(a, (1 - u / 14) * 0.07); }
  return [Math.sin(f * 2.1) * a, Math.cos(f * 2.7) * a, 0];
};

/** bentuk tangan per jendela frame (aturan §6d): [mulai, akhir, tangan, sisi] */
const tanganAt = (f: number, jadwal: [number, number, Tangan, "L" | "R" | "LR"][]): Partial<RetroParams> => {
  const o: Partial<RetroParams> = {};
  for (const [a, b, t, s] of jadwal) if (f >= a && f < b) { if (s !== "R") o.handL = t; if (s !== "L") o.handR = t; }
  return o;
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const mats = useKartuKerumunan(WARGA);
  const near = (x: number, z: number, r = 45) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) < r;
  const tinggi = cam.pos[1] > 12;
  const diKabin = f >= ls(13) + 6 && f < ls(14) - 1;

  /* ---- tokoh ---- */
  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, gestures: [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number][] = [], extra: Partial<RetroParams> = {}) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5 }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);
  /** pose melompat sederhana (tangan ke atas) di atas pose dasar */
  const poseLompat = (p: RetroParams, t: number): { p: RetroParams; y: number } => {
    const j = lompatY(t, 0.45);
    if (t < 0 || t > 30) return { p, y: 0 };
    const naik = t >= 6 && t < 22;
    return { p: { ...p, squash: j.sq, armL: naik ? [150, 10] : t < 6 ? [-40, 10] : [70, 20], armR: naik ? [160, 10] : t < 6 ? [-35, 10] : [80, 20], legL: naik ? [20, -40] : [40, -70], legR: naik ? [-10, -30] : [36, -64], expr: "senang", mouthOpen: naik ? 0.7 : 0.2 } as RetroParams, y: j.y };
  };

  // Bayu: jalan (hook, baris 14, payoff) ↔ kursi warung (baris 6–9, 15–19)
  const diKursi = (f >= ls(6) && f < ls(14)) || (f >= ls(15) && f < ls(24));
  const bayuPos: Vec3 = diKursi ? BAYU_KURSI : BAYU_JALAN;
  // ekspresi ikut fungsi kalimat/tag (aturan §6a): bingung saat setengah negara telat, bangga pasang toa, takut → lega saat BMKG
  const bayuMood: [number, Mood][] = [[0, "senang"], [ls(1), "nyengir"], [ls(6), "datar"], [ls(7), "senang"], [ls(9), "curiga"], [ls(10), "bingung"], [ls(11), "bangga"], [ls(15), "bingung"], [ls(17), "lega"], [ls(20), "kaget"], [ls(21), "takut"], [ls(22), "lega"], [ls(23), "bangga"], [ls(24), "tertawa"], [ls(26), "nyengir"]];
  // kondisi baju (aturan §7c): debu menumpuk tiap pendaratan massal
  const bayuKondisi = kondisiAt(f, [[0, {}], [wf(1, 3) + 16, {}], [wf(1, 3) + 30, { debu: 0.25 }], [wf(5, 3) + 16, { debu: 0.25 }], [wf(5, 3) + 30, { debu: 0.5 }], [wf(17, 2), { debu: 0.5 }], [wf(17, 2) + 14, { debu: 0.7 }]]);
  const bayuTangan = tanganAt(f, [[ls(4), ls(5), "tunjuk", "R"], [ls(5), ls(6), "genggam", "LR"], [ls(11), ls(12), "jempol", "R"], [ls(20), ls(22) + 10, "genggam", "R"], [ls(24), ls(25), "genggam", "LR"], [ls(26) + 14, ls(26) + 70, "telapak", "LR"]]);
  let bayuP = stand(BAYU, diKursi ? "duduk" : f >= ls(24) ? "senang" : "santai", bayuMood, 3, f >= ls(26) ? [[ls(26) + 20, "shrug", 1]] : [], { sweat: f >= ls(20) && f < ls(22), kondisi: bayuKondisi, ...bayuTangan });
  let bayuY = 0;
  if (!diKursi && f >= ls(1) && !(f >= ls(5) && f < ls(6))) { const t = f - mulaiLompat(f, 0, 0); const r = poseLompat(bayuP, t); bayuP = r.p; bayuY = r.y; }
  const bayuA = kerja(bayuP, "bayu");
  const hpNyala = f >= ls(20) && f < ls(22) + 10 ? 1 : 0;

  // ayam: diam di tempat (tidak pernah ikut lompat) — mematuk sesekali; lompat kecil di akhir
  const ayamHop = lompatY(f - (LB_FRAMES - 22), 0.18);
  const ayamH = { ...AYAM, walk: -1, kepak: ayamHop.y > 0.02 ? 1 : 0, kaget: f >= ls(14) && f < ls(15) };

  // layar TV
  const layar: LayarMode = f < ls(4) ? { m: "jam" } : f < wf(5, 0) ? { m: "hitung", n: 3 } : f < wf(5, 1) ? { m: "hitung", n: 3 } : f < wf(5, 2) ? { m: "hitung", n: 2 } : f < wf(5, 3) ? { m: "hitung", n: 1 } : f < ls(8) ? { m: "lompat" } : f < wf(9, 2) ? { m: "live" } : f < ls(11) ? { m: "buffer", k: f } : { m: "jam" };

  // pesawat & kabin
  const plx = PLX(f);
  const penumpangT = (i: number) => {
    const s1 = wf(12, 3) - 6 + i * 2, s2 = wf(13, 1) - 14 + i;
    return f >= s2 ? f - s2 : f - s1;
  };

  // spanduk berubah di payoff
  const spandukTeks = f < ls(24) ? { teks: "LOMPAT SERENTAK 17.00", sub: "SE-INDONESIA · RT 03 / RW 05" } : { teks: "GEMPA PALING SOPAN SEDUNIA", sub: "JUARA 1: INDONESIA" };

  const grade = tinggi ? { shadows: "#3a4c78", highlights: "#ffe0b0", amount: 0.24 } : f >= ls(15) && f < ls(20) ? { shadows: "#34466a", highlights: "#fff0d0", amount: 0.22 } : f >= ls(24) ? { shadows: "#4a3c70", highlights: "#ffcf88", amount: 0.32 } : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };
  const sh = shakeAt(f);

  return (
    <>
      <Rig cam={cam} shake={sh} />
      <fogExp2 attach="fog" args={["#f0c999", tinggi ? 0.006 : 0.011]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.95]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, cam.look[1] + SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], cam.look[1] * 0.5, cam.look[2]]}
        intensity={4}
        color="#ffc98c"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={tinggi ? -30 : -16}
        shadow-camera-right={tinggi ? 30 : 16}
        shadow-camera-top={tinggi ? 30 : 16}
        shadow-camera-bottom={tinggi ? -30 : -16}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1} />
      </group>
      {cam.pos[1] < 26 && <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={0} f={f} />}

      {/* dunia kampung modern + alam */}
      {!diKabin && (
        <>
          <Pemandangan f={f} kosong={[[-45, 45, 2.4, 9.6], [-17.6, -10.4, -9, -1.5], [12.4, 19.6, -9, -1.5], [-3.6, 3.6, -9, -1.5], [7.4, 10.6, -3.5, 1.6], [-12, -2, -1.5, 2.4]]}
            pohon={[{ jenis: "kelapa", at: [-19, 0, -1] }, { jenis: "kelapa", at: [21, 0, 0.5], rotY: 2.5 }, { jenis: "pisang", at: [5.2, 0, -4.5] }, { jenis: "pisang", at: [-13.5, 0, -0.8] }, { jenis: "stylized", at: [-24, 0, -12] }, { jenis: "tropis", at: [25, 0, -11] }, { jenis: "palem", at: [-4.5, 0, -10] }, { jenis: "stylized", at: [6, 0, -13] }]} />
          <KampungModern f={f} warung={null} kosong={[[-12, -2, -1.5, 3.0]]} />
          <Warung position={[9, 0, -1]} f={f} />
          <MotorMatic position={[6.2, 0, 0.9]} rotY={0.25} warna="#1c1b22" />
          <KursiPlastik position={[BAYU_KURSI[0], 0, BAYU_KURSI[2] - 0.05]} rotY={0} warna="#d8342a" />
          <KursiPlastik position={[11.3, 0, 1.0]} rotY={-0.4} warna="#2f6db5" />
          <MejaPlastik position={MEJA} />
          <TvWarung position={TV} rotY={0.2} layar={layar} />
          <PapanJam position={JAM} rotY={-0.35} />
          <GelasTeh position={GELAS} f={f} getar={f >= ls(18) && f < ls(20) ? (f < wf(19, 6) ? 0.5 : 1) : f >= ls(20) && f < ls(20) + 40 ? 0.6 : 0} />
          <PapanTeks position={[0, 0, -13.5]} w={8} h={2.6} legs={7.2} draw={drawJumlah} />
          <PapanTeks position={[23.2, 0, 2.2]} w={2.6} h={0.7} legs={1.9} draw={drawZona("WIT", "#c0392b")} />
          <PapanTeks position={[12.2, 0, -0.2]} rotY={-0.2} w={1.6} h={0.45} legs={2.4} draw={drawZona("WIB", "#2f6db5")} />
          {f >= ls(15) && <PapanTeks position={SAINS} w={2.2} h={1.4} legs={0.8} draw={drawSains} />}
          <Spanduk f={f} teks={spandukTeks.teks} sub={spandukTeks.sub} position={[0, 0, 1.7]} w={5.4} h={1.15} tiang={2.6} />
          <Glb path="models/kit/kampung/pos_ronda.glb" position={POS_RONDA} scale={0.7} />
          <Toa position={TOA} pasang={f < wf(11, 3) ? 0 : smooth((f - wf(11, 3)) / 40)} getar={f >= ls(11) + 60 && f < ls(12) ? Math.sin(f * 1.3) * 0.05 : 0} />
          <PosBmkg position={BMKG_POS} f={f} amp={f >= ls(18) && f < ls(20) ? 1 : f >= ls(22) && f < ls(24) ? 0.8 : 0.1} />
          <SemakBergoyang f={f} position={[-1.2, 0, 1.4]} />
          <SemakBergoyang f={f} position={[6.4, 0, 2.2]} warna="#5a9a48" />
          {/* latar hidup: warga lewat tak peduli (hook), motor */}
          {f < ls(2) && <Pejalan f={f} j={{ who: WARGA[4], dari: [-6, 0, 3.2], ke: [6, 0, 3.2], mulai: -60, durasi: 260 }} />}
          {f < ls(2) && <Pejalan f={f} j={{ who: WARGA[2], dari: [5, 0, 9.0], ke: [-7, 0, 9.0], mulai: -20, durasi: 300, seed: 9 }} />}
          {f < ls(1) && <MotorLewat f={f} z={4.4} x0={-16} x1={18} mulai={-10} durasi={80} jeda={400} pengendara={OJOL} />}
          {/* debu pendaratan massal */}
          {[wf(1, 3) + 16, wf(5, 3) + 16, wf(17, 2)].map((t, k) => (f >= t && f < t + 40 ? [-6, -2, 2, 6].map((x, i) => <DustBurst key={`${k}${i}`} origin={[x, 0.05, 4.2 + (i % 2) * 1.2]} progress={(f - t) / 40} radius={1.6} size={0.9} seed={k * 7 + i} color="#e8dcc4" />) : null))}
        </>
      )}

      {/* kerumunan */}
      {kerumunanMuncul(f) && !diKabin && (
        <>
          <KerumunanJauh titik={FAR} mats={mats} f={f} mulai={(i) => mulaiLompat(f, i, FAR[i][0])} />
          {NEAR.map(([x, z], i) => {
            if (!near(x, z, 30)) return null;
            const base = stand(WARGA[i % WARGA.length], "senang", [[0, "senang"]], 20 + i);
            const r = poseLompat(base, f - mulaiLompat(f, i + 1, x));
            return <RetroCard key={i} p={f >= ls(24) && r.y === 0 ? stand(WARGA[i % WARGA.length], "senang", [[0, "tertawa"]], 20 + i, [[ls(24) + 4 + i * 3, "cheer", 1]], { handL: "genggam", handR: "genggam" }) : r.p} position={[x, 0.05 + r.y, z]} height={WARGA[i % WARGA.length].tinggi} card={CARD_PBR} />;
          })}
          {WIT.map(([x, z], i) => {
            if (!near(x, z, 30)) return null;
            const t = f >= ls(7) ? (f - ls(7) + i * 2) % 34 : -1;
            const r = poseLompat(stand(WARGA[(i + 3) % WARGA.length], "senang", [[0, "senang"]], 40 + i), t);
            return <RetroCard key={`w${i}`} p={r.p} position={[x, 0.05 + r.y, z]} height={WARGA[(i + 3) % WARGA.length].tinggi} card={CARD_PBR} />;
          })}
        </>
      )}

      {/* Bayu */}
      {!diKabin && near(bayuPos[0], bayuPos[2], 40) && (
        <>
          <RetroCard p={bayuA.p} props={bayuA.props} position={[bayuPos[0], 0.05 + bayuY + (diKursi ? 0.05 : 0), bayuPos[2]]} height={1.72} card={CARD_PBR} />
          {hpNyala > 0 && <RetroInHand p={bayuA.p} position={bayuPos} height={1.72} cam={cam.pos} hand="R" off={[0, 0.02, 0.04]}><Hp nyala={hpNyala} f={f} /></RetroInHand>}
        </>
      )}
      {/* ayam */}
      {!diKabin && <KartuHewan h={ayamH} position={[AY[0], ayamHop.y, AY[2]]} rotY={Math.PI} />}

      {/* Pak RT memasang toa */}
      {f >= ls(10) && f < ls(13) && !diKabin && <RetroCard {...kerja(stand(PAKRT, "tegak", [[0, "datar"], [ls(11) + 50, "bangga"]], 31, [], { ...tanganAt(f, [[ls(11) + 50, ls(13), "jempol", "L"]]), kondisi: { debu: 0.15 } }), "pakrt")} position={[RT[0], 0.05, RT[2]]} height={1.66} card={CARD_PBR} />}
      {/* petugas BMKG */}
      {f >= ls(18) && f < ls(25) && !diKabin && <RetroCard {...kerja(stand(BMKG, "tegak", [[0, "datar"], [wf(22, 1), "senang"], [ls(24), "bangga"]], 41, [[ls(23) + 20, "tunjuk", 1]], tanganAt(f, [[ls(23) + 20, ls(23) + 60, "tunjuk", "R"], [ls(24), ls(25), "jempol", "L"]])), "bmkg")} position={[PETUGAS[0], 0.05, PETUGAS[2]]} height={1.64} card={CARD_PBR} />}

      {/* pesawat + penumpang */}
      {f >= ls(12) - 10 && f < ls(18) && (
        <>
          <Pesawat position={[plx, PL_Y, PL_Z]} f={f} dalam={f >= ls(13) - 10 && f < ls(14) + 20} />
          {f >= ls(13) - 4 && f < ls(14) + 12 && [[2.5, 0.55], [2.5, -0.55], [1.45, 0.55], [1.45, -0.55], [0.4, 1.05]].map(([x, z], i) => {
            const t = penumpangT(i);
            const j = lompatY(t, 0.42);
            const base = stand(PENUMPANG[i % PENUMPANG.length], "duduk", [[0, "senang"], [wf(13, 1), "kaget"]], 60 + i);
            const kena = f >= wf(13, 1) && f < wf(13, 1) + 30;
            return <RetroCard key={i} p={{ ...base, squash: j.sq, armL: j.y > 0.05 ? [150, 10] : base.armL, armR: j.y > 0.05 ? [160, 10] : base.armR, expr: kena ? "kaget" : base.expr, dizzy: kena && f > wf(13, 1) + 8 } as RetroParams} position={[plx + x, PL_Y - 0.9 + 0.32 + j.y, PL_Z + z]} height={1.5} card={{ ...CARD_PBR, contactShadow: false }} />;
          })}
          {f >= wf(13, 1) && f < wf(13, 1) + 18 && <ComicVfx kind="bam" position={[plx + 2.0, PL_Y + 0.85, PL_Z]} progress={(f - wf(13, 1)) / 18} size={0.7} label="DUK!" />}
        </>
      )}

      {/* konfeti payoff */}
      <Konfeti f={f} t0={wf(24, 3)} pusat={[0, 0, 5]} lebar={12} />
      {f >= LB_FRAMES - 75 && <PapanTeks position={[2.4, 0, 8.6]} rotY={-0.15} w={0.9} h={0.24} legs={0.3} draw={drawRekaan} />}

      <CinePost
        look={{
          exposure: 1.1,
          env: 0.5,
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2,
          dof: { focus: cam.look, range: tinggi ? 60 : 10, blur: tinggi ? 0.6 : 1.4 },
          vignette: { offset: 0.32, darkness: 0.38 },
          grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- lapisan 2D: callout angka (di atas kanvas) */
const Callout2D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const c = { pos: cam.pos, look: cam.look, fov: cam.fov };
  return (
    <>
      {f >= ls(15) + 18 && f < ls(16) && <ScreenCallout worldPos={[0, 1, 5]} cam={c} label="BUMI GESER?" sublabel="284 juta × lompat 30 cm" progress={clamp01((f - ls(15) - 18) / 10)} offset={[0, -260]} />}
      {f >= wf(18, 3) - 4 && f < ls(19) && <ScreenCallout worldPos={[0, 0.6, 4.5]} cam={c} label="≈ 11 TON TNT" sublabel="tersebar se-Indonesia" progress={clamp01((f - wf(18, 3) + 4) / 10)} offset={[0, -380]} />}
    </>
  );
};

export const LompatBareng: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.03, far: 900, position: [2, 1, 10] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Callout2D f={f} />
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(LB_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const LB_PICKS = [5, 120, 200, 280, 330, 380, 460, 540, 590, 640, 700, 780, 870, 950, 1015, 1095, 1150, 1225, 1270, 1350, 1440, 1530, 1610, 1720, 1800, 1900];
export const PratinjauLompatBareng: React.FC = () => (
  <AbsoluteFill>
    {LB_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={LB_FRAMES} layout="none">
        <SeqGate i={i}>
          <LompatBareng withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === LB_PICKS[i] ? <>{children}</> : null;
};
