/* ================================================================== */
/* "GIMANA KALO INDONESIA PERANG LAWAN MALAYSIA?" — Perang Rendang      */
/* Komedi eskalasi fiksi, ±67 dtk @30 fps, 1080×1920. Cerita rekaan:   */
/* dua pihak digambar setara, tanpa pemenang, tanpa korban.            */
/* Satu dunia perbatasan: patok batas di x = 0, kubu Indonesia barat,   */
/* kubu Malaysia timur, dapur & meja makan di tengah, lapangan penalti  */
/* di utara, rumah dua tetangga di selatan.                             */
/* Suara: ElevenLabs "Hary" eleven_v4 (linimasa kata data/timing.json). */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { DustBurst, ScreenCallout, ComicVfx, projectWorldToScreen } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";
import { RetroCard, RetroInHand, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import type { Tangan } from "../../characters/drawRetro";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan, Papan } from "../pawang-hujan/dunia";
import { Bintang } from "../lele-sumur/dunia";
import { Pemandangan, RumahMinimalis, SemakBergoyang, KursiPlastik, Jemuran, AyamKeliling } from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import { RAKA, KOMANDAN, AMIN, SEPUPU, JENDERAL_A, JENDERAL_B, PASUKAN_ID, PASUKAN_MY, TETANGGA } from "./cast";
import { Bendera, DindingKarung, Karung, Patok, KualiRendang, BauRendang, Uap, MejaPanjang, Gawang, GarisLapangan, Bola, PapanSkor, KameraTV, PagarRebutan, AsapLaras, Konfeti } from "./dunia";
import {
  L, camAt, nightAt, tankX, bangunAt, bolaAt, skorAt, rakaAt, aminAt, komandanAt, sepupuAt, jenderalAt, tetanggaAt, jipZ,
  TOTAL, TEMBAK, TENDANG, RUMAH_ID, RUMAH_MY, PAGAR_Z0, PAGAR_Z1, TANK_Z, BENTENG_X, BENTENG_Z0, BENTENG_Z1, BENDERA_ID, BENDERA_MY,
  TENDA_ID, TENDA_MY, KUALI_X, KUALI_Z, MEJA_Z, MEJA_W, DUDUK_Z, GAWANG, TITIK_PENALTI, PAPAN_SKOR, KAMERA_TV, JIP_X, DEBAT_Z,
} from "./kamera";

export const PR_FRAMES: number = TOTAL;
export const PR_AUDIO = "audio/perang_rendang_master.mp3";
const FPS = 30;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const { ls, wf } = L;

const SUBS = buildSubs(TIMING as Timing, ["tetangga", "pagar", "tentara", "tank", "indonesia", "malaysia", "tempur", "serbu", "ngerti", "kejap", "kode", "jawa", "halus", "benteng", "karung", "pasir", "sepupu", "lebaran", "rendang", "siapa", "panas", "masak", "piring", "jenderal", "marah", "teh", "tarik", "adil", "penalti", "seri", "terkenyang", "komentar"]);
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const AYAM = { jenis: "ayam" as const, warna: "#c8682a" };
type Gerak = [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number];

const tanganAt = (f: number, jadwal: [number, number, Tangan, "L" | "R" | "LR"][]): Partial<RetroParams> => {
  const o: Partial<RetroParams> = {};
  for (const [a, b, t, s] of jadwal) if (f >= a && f < b) { if (s !== "R") o.handL = t; if (s !== "L") o.handR = t; }
  return o;
};
/** guncangan hanya saat benturan: tembakan asap tank, tendangan masuk jaring */
const shakeAt = (f: number): Vec3 => {
  let a = 0;
  for (const [t, k] of [[TEMBAK, 0.06], [TENDANG + 16, 0.03]] as [number, number][]) { const u = f - t; if (u >= 0 && u < 14) a = Math.max(a, (1 - u / 14) * k); }
  return [Math.sin(f * 2.1) * a, Math.cos(f * 2.7) * a, 0];
};

/** tulisan papan gag diegetik dekat meja damai */
const gambarMejaDamai = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f6f0de"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#7a5632"; c.lineWidth = 16; c.strokeRect(8, 8, W - 16, H - 16);
  c.fillStyle = "#c0392b"; c.font = "bold 110px Arial"; c.textAlign = "center"; c.fillText("MEJA DAMAI", W / 2, H * 0.45);
  c.fillStyle = "#2a1c10"; c.font = "bold 64px Arial"; c.fillText("BEBAS NAMBAH • NO DEBAT", W / 2, H * 0.78);
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const night = nightAt(f);
  const tx = tankX(f);
  const pagi = f >= ls(16) && f < ls(18) ? 1 - smooth((f - ls(17)) / 60) : 0;

  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, gestures: Gerak[] = [], extra: Partial<RetroParams> = {}, hits: [number, "nod" | "shake" | "tilt", number][] = []) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);
  const duduk = (a: number, b: number) => f >= a && f < b;
  const near = (x: number, z: number, r = 40) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) < r;

  /* ---- tokoh utama ---- */
  const rk = rakaAt(f), am = aminAt(f), km = komandanAt(f), sp = sepupuAt(f);
  const meja = f >= ls(15) && f < ls(18);
  const rakaView = f >= ls(15) && f < ls(18) ? "front" : f >= ls(21) ? "front" : f >= ls(18) ? "sideR" : f >= ls(12) ? "sideR" : f >= ls(10) ? "sideR" : "front";
  const rakaMood: [number, Mood][] = [[0, "senang"], [ls(3), "bangga"], [ls(5), "kaget"], [ls(8), "bingung"], [ls(9), "datar"], [ls(10), "curiga"], [ls(12), "senang"], [ls(13), "marah"], [ls(14), "nyengir"], [ls(15), "tertawa"], [ls(16), "kaget"], [ls(17), "tertawa"], [ls(19), "bangga"], [ls(20), "bingung"], [ls(21), "tertawa"], [ls(22), "senang"]];
  const rakaA = kerja(stand({ ...RAKA, view: rakaView } as RetroParams, meja ? "duduk" : f >= ls(21) ? "senang" : "tegak", rakaMood, 3,
    [[ls(3) + 10, "emph", 0.8], [ls(8) + 14, "shrug", 1], [ls(20) + 20, "shrug", 0.8], [ls(22) + 6, "tunjuk", 1]],
    { ...tanganAt(f, [[ls(22), TOTAL, "tunjuk", "R"], [ls(10), ls(11), "genggam", "LR"], [ls(19) + 50, ls(20), "jempol", "R"]]), ...(f >= ls(22) ? { look: 0 } : {}) },
    [[ls(8) + 30, "tilt", 1]]), "raka");
  const rakaPos: Vec3 = [rk.at[0], rk.at[1] + (meja ? -0.32 : 0) + 0.04, rk.at[2]];

  const aminView = meja || f >= ls(18) ? "front" : f >= ls(12) ? "sideL" : "front";
  const aminMood: [number, Mood][] = [[0, "senang"], [ls(5), "nyengir"], [ls(6), "senang"], [ls(12), "senang"], [ls(13), "marah"], [ls(14), "nyengir"], [ls(15), "tertawa"], [ls(18), "curiga"], [TENDANG + 10, "kaget"], [ls(20), "bingung"], [ls(21), "tertawa"]];
  const aminA = kerja(stand({ ...AMIN, view: aminView } as RetroParams, meja ? "duduk" : f >= ls(18) && f < ls(21) ? "tegang" : "tegak", aminMood, 7,
    [[ls(6) + 6, "wave", 1], [ls(20) + 10, "shrug", 0.8]], tanganAt(f, [[ls(6), ls(7), "telapak", "R"]]), [[ls(5) + 20, "nod", 1]]), "amin");
  const aminPos: Vec3 = [am.at[0], am.at[1] + (meja ? -0.32 : 0) + 0.04, am.at[2]];

  const kmA = kerja(stand({ ...KOMANDAN, view: f >= ls(15) && f < ls(18) ? "front" : f >= ls(21) ? "front" : "sideR" } as RetroParams, meja ? "duduk" : "tegak",
    [[0, "marah"], [ls(5), "kaget"], [ls(7), "bangga"], [ls(8), "bingung"], [ls(15), "tertawa"], [ls(21), "tertawa"]], 11,
    [[ls(7) + 6, "pegang", 1]], tanganAt(f, [[ls(4), ls(5), "tunjuk", "R"], [ls(7), ls(8), "genggam", "L"]])), "komandan");
  const kmPos: Vec3 = [km.at[0], km.at[1] + (meja ? -0.32 : 0) + 0.04, km.at[2]];

  const spA = kerja(stand({ ...SEPUPU, view: f >= ls(11) ? "front" : "sideR" } as RetroParams, meja ? "duduk" : "santai",
    [[0, "senang"], [ls(11), "tertawa"], [ls(15), "tertawa"]], 15, [[ls(11) + 30, "cheer", 0.6]], tanganAt(f, [[ls(11) + 30, ls(12), "jempol", "R"]])), "sepupu");
  const spPos: Vec3 = [sp.at[0], sp.at[1] + (meja ? -0.32 : 0) + 0.04, sp.at[2]];

  const jA = jenderalAt(f, -1), jB = jenderalAt(f, 1);
  const jMood: [number, Mood][] = [[0, "marah"], [ls(17), "kaget"], [ls(17) + 24, "tertawa"], [ls(21), "tertawa"]];
  const jenA = kerja(stand({ ...JENDERAL_A, view: "front" } as RetroParams, "tegak", jMood, 21, [[ls(16) + 50, "emph", 1]], {}, [[ls(17) + 30, "nod", 1]]), "jenderalA");
  const jenB = kerja(stand({ ...JENDERAL_B, view: "front" } as RetroParams, "tegak", jMood, 25, [[ls(16) + 56, "emph", 1], [ls(17) + 30, "cheer", 0.5]]), "jenderalB");

  // pasukan figuran: kubu (L3–L9), debat penonton (L13–14), duduk (L15–17), penonton penalti (L18–22)
  const fig: { w: RetroParams; at: Vec3; tinggi: number }[] = [];
  const addKubu = (arr: typeof PASUKAN_ID, s: -1 | 1) => {
    const zs = [-1.9, -0.8, 1.9, 2.8];
    arr.slice(0, 4).forEach((w, i) => {
      const bingung = s === -1 && f >= ls(8) && f < ls(9);
      fig.push({ w: stand({ ...w, view: "front" } as RetroParams, "tegak", [[0, "datar"], [ls(4), s === -1 ? "bangga" : "kaget"], [ls(5), bingung ? "bingung" : "senang"], [ls(8), bingung || s === -1 ? "bingung" : "senang"]], 100 + i + (s > 0 ? 20 : 0), s === -1 ? [[ls(8) + 8 + i * 4, "shrug", 1]] : [[ls(6) + 10 + i * 3, "wave", 0.6]]), at: [s * 5.4 + (i % 2 ? 0.3 : -0.2) * s, 0, zs[i]], tinggi: w.tinggi });
    });
  };
  if (f >= ls(3) && f < ls(10)) { addKubu(PASUKAN_ID, -1); addKubu(PASUKAN_MY, 1); }
  if (f >= ls(13) && f < ls(15)) {
    PASUKAN_ID.slice(0, 2).forEach((w, i) => fig.push({ w: stand({ ...w, view: "sideR" } as RetroParams, "tegang", [[0, "marah"], [ls(14), "nyengir"]], 140 + i, [[ls(13) + 8 + i * 6, "tunjuk", 1]]), at: [-2.4 - i * 0.7, 0, DEBAT_Z + 0.9 + i * 0.4], tinggi: w.tinggi }));
    PASUKAN_MY.slice(0, 2).forEach((w, i) => fig.push({ w: stand({ ...w, view: "sideL" } as RetroParams, "tegang", [[0, "marah"], [ls(14), "nyengir"]], 150 + i, [[ls(13) + 12 + i * 6, "tunjuk", 1]]), at: [2.4 + i * 0.7, 0, DEBAT_Z + 0.9 + i * 0.4], tinggi: w.tinggi }));
  }
  if (meja) {
    [PASUKAN_ID[0], PASUKAN_MY[0]].forEach((w, i) => fig.push({ w: stand({ ...w, view: "front" } as RetroParams, "duduk", [[0, "tertawa"], [ls(16), "kaget"], [ls(17), "tertawa"]], 160 + i, [[ls(15) + 20, "cheer", 0.5]]), at: [(i ? 1 : -1) * 2.45, -0.32, DUDUK_Z], tinggi: w.tinggi }));
  }
  if (f >= ls(18)) {
    const sorak = f >= TENDANG + 14;
    [...PASUKAN_ID.slice(1, 5).map((w, i) => ({ w, s: -1, i })), ...PASUKAN_MY.slice(1, 5).map((w, i) => ({ w, s: 1, i }))].forEach(({ w, s, i }) => {
      const kumpul = f >= ls(21);
      fig.push({
        w: stand({ ...w, view: "front" } as RetroParams, sorak ? "senang" : "tegang", [[0, "curiga"], [TENDANG + 12, "kaget"], [ls(20), "bingung"], [ls(21), "tertawa"]], 170 + i + (s > 0 ? 10 : 0), sorak ? [[ls(21) + i * 5, "cheer", 1], [TENDANG + 16 + i * 3, "cheer", 0.7]] : []),
        at: kumpul ? [s * (2.6 + (i % 2) * 0.7 + Math.floor(i / 2) * 0.4), 0, -7.2 - (i % 2) * 0.8 - Math.floor(i / 2) * 0.5] : [s * (4.6 + (i % 2) * 0.6), 0, -6.6 - i * 1.5],
        tinggi: w.tinggi,
      });
    });
  }
  // tetangga (hook)
  const tet = ([-1, 1] as const).map((s, i) => {
    const p = tetanggaAt(f, s);
    const w = TETANGGA[i];
    return p.ada ? { p, w: stand({ ...w, view: s < 0 ? "sideR" : "sideL" } as RetroParams, "tegang", [[0, "marah"], [ls(1) - 20, "kaget"]], 30 + i, [[4 + i * 7, "emph", 1], [40 + i * 6, "tunjuk", 1], [80, "emph", 1]], tanganAt(f, [[0, ls(1), "genggam", "LR"]])), tinggi: w.tinggi } : null;
  });

  const grade = night > 0.5 ? { shadows: "#1a1c38", highlights: "#ffc890", amount: 0.32 }
    : pagi > 0.4 ? { shadows: "#3a4a6a", highlights: "#fff0c8", amount: 0.26 }
      : { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };
  const fogCol = new THREE.Color("#f0c999").lerp(new THREE.Color("#141a30"), night);
  const sunI = 4.0 * (1 - 0.9 * night);
  const masak = f >= ls(12) && f < ls(15);
  const panas = f >= ls(14) && f < ls(15) ? smooth((f - wf(14, 4) + 6) / 10) : 0;
  const bola = bolaAt(f);
  const bolaAda = f >= ls(18) && f < ls(21);
  const asapX = -tx + 5.6; // ujung laras tank Indonesia (menghadap +x)

  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[fogCol.getStyle(), 0.008 + night * 0.01]} />
      <hemisphereLight args={[new THREE.Color("#9cc4e8").lerp(new THREE.Color("#2a3a6a"), night).getStyle(), new THREE.Color("#a8844f").lerp(new THREE.Color("#1a1a2a"), night).getStyle(), 0.9 - night * 0.4]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={sunI + night * 1.0}
        color={new THREE.Color("#ffc98c").lerp(new THREE.Color("#fff4d8"), pagi * 0.5).lerp(new THREE.Color("#9ab4ff"), night).getStyle()}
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
      {night > 0.05 && <pointLight position={[0, 4, 9]} color="#8aa4f0" intensity={night * 14} distance={14} decay={2} />}
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={(1 - night) * (1 - pagi * 0.2)} />
        <mesh scale={380}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#0c1430" side={THREE.BackSide} transparent opacity={night * 0.94} fog={false} depthWrite={false} /></mesh>
      </group>
      <Bintang at={[cam.pos[0], 0, cam.pos[2]]} opacity={night * 0.9} />
      {cam.pos[1] < 20 && <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={night * 0.85} f={f} />}

      {/* alam perbatasan: tanah berumput, bukit berhutan, gunung berkabut */}
      <Pemandangan f={f} kosong={[[-3.6, 3.6, 3.6, 9.6], [-1.2, 1.2, 12.8, 19], [-5.8, -3.6, -2.6, 5.4], [3.6, 5.8, -2.6, 5.4], [-3, 3, -16.5, -3.8], [-15.5, -6, -2.6, 1.6], [6, 15.5, -2.6, 1.6]]}
        pohon={[{ jenis: "kelapa", at: [-14, 0, 9] }, { jenis: "tropis", at: [15, 0, 10], rotY: 1.2 }, { jenis: "pisang", at: [-9.5, 0, 7.5] }, { jenis: "pisang", at: [9.8, 0, 7.2] }, { jenis: "stylized", at: [-17, 0, -14] }, { jenis: "tropis", at: [18, 0, -13] }, { jenis: "kelapa", at: [12.5, 0, 22] }, { jenis: "palem", at: [-12, 0, 23] }]} />
      <SemakBergoyang f={f} position={[-3.6, 0, 11.2]} />
      <SemakBergoyang f={f} position={[3.8, 0, 11.4]} warna="#5a9a48" />

      {/* rumah dua tetangga + pagar rebutan (hook) */}
      {near(0, 17, 45) && (
        <>
          <RumahMinimalis position={RUMAH_ID} rotY={Math.PI / 2} cat="#ecebe6" aksen="#9a6a3e" nomor="7" f={f} />
          <RumahMinimalis position={RUMAH_MY} rotY={-Math.PI / 2} cat="#e8f0f2" aksen="#5a7a9a" nomor="8" f={f} />
          <group position={[0, 0, 0]}><PagarRebutan z0={PAGAR_Z0} z1={PAGAR_Z1} f={f} goyang={f < ls(2) ? 1 : 0} /></group>
          <Jemuran f={f} position={[-3.8, 0, 19.5]} rotY={0.2} />
          <KursiPlastik position={[3.6, 0, 19.2]} rotY={-0.5} warna="#2f6db5" />
          {f < ls(2) && <AyamKeliling f={f} h={AYAM} pusat={[-2.2, 0, 16.4]} r={0.6} />}
        </>
      )}

      {/* garis batas: patok */}
      {[-3.2, -0.4, 2.4].map((z) => <Patok key={z} position={[0, 0, z]} />)}

      {/* dua kubu: bendera, tenda, tank, benteng karung pasir */}
      <Bendera position={BENDERA_ID} jenis="id" f={f} />
      <Bendera position={BENDERA_MY} jenis="my" f={f + 17} />
      <Glb path="models/blendkit/bk_canvas_tent.glb" position={TENDA_ID} rotation={[0, 0.3, 0]} />
      <Glb path="models/blendkit/bk_canvas_tent.glb" position={TENDA_MY} rotation={[0, -0.3, 0]} />
      <Glb path="models/kit/gaya-acuan/tank.glb" position={[-tx, 0, TANK_Z]} rotation={[0, Math.PI / 2, 0]} />
      <Glb path="models/kit/gaya-acuan/tank.glb" position={[tx, 0, TANK_Z]} rotation={[0, -Math.PI / 2, 0]} />
      {f >= ls(1) && f < TEMBAK + 20 && <DustBurst origin={[-tx, 0.1, TANK_Z + 1.8]} progress={clamp01((f - ls(1)) / 70)} radius={2.2} size={1.0} seed={4} color="#cbbca0" />}
      <AsapLaras at={[asapX, 2.0, TANK_Z]} f={f} t0={TEMBAK} arah={1} />
      <AsapLaras at={[-asapX, 2.0, TANK_Z]} f={f} t0={TEMBAK + 3} arah={-1} />
      <DindingKarung x={-BENTENG_X} z0={BENTENG_Z0} z1={BENTENG_Z1} seed={1} bangun={f < ls(9) ? 0 : bangunAt(f)} zBangun={2.0} />
      <DindingKarung x={BENTENG_X} z0={BENTENG_Z0} z1={BENTENG_Z1 + (f >= ls(10) ? 0.6 : 0)} seed={5} warna="#f4f0e4" />
      {[-1, 1].map((s) => <group key={s}>{[0, 1, 2].map((k) => <Glb key={k} path="models/kit/kenney/survival-kit/box-large.glb" position={[s * (7.4 + k * 0.1), 0, 3.6 + k * 0.9]} rotation={[0, k, 0]} scale={2} />)}</group>)}
      <Glb path="models/blendkit/bk_oil_barrel.glb" position={[-8.2, 0, -2.2]} />
      <Glb path="models/blendkit/bk_oil_barrel.glb" position={[8.3, 0, -2.0]} />
      {f < ls(18) && [-1, 1].map((s) => <Glb key={`t${s}`} path="models/kit/kenney/survival-kit/campfire-pit.glb" position={[s * 9, 0, -5]} scale={2.2} />)}

      {/* dapur rendang (malam): dua kuali, bau melayang ke tengah */}
      {masak && (
        <>
          <KualiRendang position={[-KUALI_X, 0, KUALI_Z]} f={f} malam={night} panas={panas} />
          <KualiRendang position={[KUALI_X, 0, KUALI_Z]} f={f + 9} malam={night} panas={panas} />
          <Uap at={[-KUALI_X, 0.5, KUALI_Z]} f={f} />
          <Uap at={[KUALI_X, 0.5, KUALI_Z]} f={f + 13} />
          <BauRendang dari={[-KUALI_X, 0.5, KUALI_Z]} f={f} t0={ls(12)} arah={1} kuat={f < ls(14) ? 1 : 0.6} />
          <BauRendang dari={[KUALI_X, 0.5, KUALI_Z]} f={f} t0={ls(12) + 10} arah={-1} kuat={f < ls(14) ? 1 : 0.6} />
          {panas > 0 && <DustBurst origin={[0, 1.6, DEBAT_Z - 0.4]} progress={clamp01((f - wf(14, 2)) / 50)} radius={0.9} size={0.6} seed={8} color="#ffd8b0" opacity={0.5} />}
        </>
      )}
      {/* meja damai */}
      {meja && (
        <>
          <MejaPanjang position={[0, 0, MEJA_Z]} w={MEJA_W} f={f} isi={f >= ls(17) ? 1 : 0.4} />
          <Papan position={[-3.9, 0, 6.6]} rotY={0.45} w={1.8} h={0.9} legs={1.1} draw={gambarMejaDamai} />
        </>
      )}
      {/* jip dua jenderal */}
      {f >= ls(16) && f < ls(18) && [-1, 1].map((s) => <Glb key={`j${s}`} path="models/blendkit/bk_military_jeep.glb" position={[s * JIP_X, 0.43, jipZ(f)]} />)}
      {f >= ls(16) && f < ls(16) + 50 && [-1, 1].map((s) => <DustBurst key={`jd${s}`} origin={[s * JIP_X, 0.1, jipZ(f) - 2]} progress={clamp01((f - ls(16)) / 50)} radius={1.6} size={0.9} seed={10 + s} color="#cbbca0" />)}

      {/* lapangan penalti (utara) */}
      <GarisLapangan gawangZ={GAWANG[2]} titikZ={TITIK_PENALTI[2]} />
      <Gawang position={GAWANG} f={f} goyang={f >= TENDANG + 15 && f < TENDANG + 45 ? 1 - (f - TENDANG - 15) / 30 : 0} />
      <PapanSkor position={PAPAN_SKOR} skor={skorAt(f)} />
      <KameraTV position={KAMERA_TV} rotY={-0.9} f={f} />
      {bolaAda && <Bola position={bola} putar={Math.max(0, f - TENDANG) * 0.5} />}
      {f >= TENDANG && f < TENDANG + 20 && <DustBurst origin={[0, 0.05, TITIK_PENALTI[2]]} progress={(f - TENDANG) / 20} radius={0.7} size={0.5} seed={12} color="#b8c88a" />}
      {f >= TENDANG + 16 && f < TENDANG + 30 && <ComicVfx kind="bam" position={[0.9, 1.0, GAWANG[2] - 0.4]} progress={(f - TENDANG - 16) / 14} size={0.8} label="GOL!" />}
      <Konfeti f={f} t0={ls(21)} pusat={[0, 0, -7]} />

      {/* tokoh (billboard 2D gaya Hacker Gagal) */}
      {tet.map((t, i) => t && <RetroCard key={`tt${i}`} p={t.w} position={[t.p.at[0], 0.04, t.p.at[2]]} height={t.tinggi} card={CARD_PBR} />)}
      {fig.map((g, i) => near(g.at[0], g.at[2]) && <RetroCard key={`fg${i}`} p={g.w} position={[g.at[0], g.at[1] + 0.04, g.at[2]]} height={g.tinggi} card={CARD_PBR} />)}
      {rk.ada && (
        <>
          <RetroCard p={rakaA.p} props={rakaA.props} position={rakaPos} height={1.7} card={CARD_PBR} />
          {f >= ls(9) && f < ls(10) && <RetroInHand p={rakaA.p} position={rakaPos} height={1.7} cam={cam.pos} hand="R"><Karung /></RetroInHand>}
          {f >= ls(10) && f < ls(11) && (
            <RetroInHand p={rakaA.p} position={rakaPos} height={1.7} cam={cam.pos} hand="R" off={[0, 0.05, 0]}>
              {[-0.035, 0.035].map((x) => <mesh key={x} position={[0, 0, x]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.03, 0.12, 10]} /><meshStandardMaterial color="#2a2e2a" /></mesh>)}
            </RetroInHand>
          )}
        </>
      )}
      {am.ada && <RetroCard p={aminA.p} props={aminA.props} position={aminPos} height={1.7} card={CARD_PBR} />}
      {km.ada && (
        <>
          <RetroCard p={kmA.p} props={kmA.props} position={kmPos} height={1.72} card={CARD_PBR} />
          {f >= ls(7) && f < ls(8) && (
            <RetroInHand p={kmA.p} position={kmPos} height={1.72} cam={cam.pos} hand="L">
              <mesh rotation={[0, 0, 0.1]}><planeGeometry args={[0.2, 0.26]} /><meshStandardMaterial color="#f6f2e4" side={THREE.DoubleSide} /></mesh>
            </RetroInHand>
          )}
        </>
      )}
      {sp.ada && <RetroCard p={spA.p} props={spA.props} position={spPos} height={1.7} card={CARD_PBR} />}
      {jA.ada && <RetroCard p={jenA.p} props={jenA.props} position={[jA.at[0], 0.04, jA.at[2]]} height={1.72} card={CARD_PBR} />}
      {jB.ada && <RetroCard p={jenB.p} props={jenB.props} position={[jB.at[0], 0.04, jB.at[2]]} height={1.72} card={CARD_PBR} />}
      {/* efek komik */}
      {f >= ls(8) + 6 && f < ls(9) && [-1.7, -0.6, 0.6, 1.7].map((z, i) => <ComicVfx key={`q${i}`} kind="question" position={[-5.4, 2.05, z]} progress={clamp01((f - ls(8) - 6 - i * 4) / 12)} size={0.45} />)}
      {f >= ls(16) + 60 && f < ls(17) && [-1, 1].map((s) => jenderalAt(f, s as -1 | 1).ada && <ComicVfx key={`an${s}`} kind="anger" position={[s * 0.75, 2.0, jenderalAt(f, s as -1 | 1).at[2]]} progress={clamp01((f - ls(16) - 60) / 12)} size={0.45} />)}
      {f >= ls(13) && f < ls(14) && <ComicVfx kind="anger" position={[0, 2.1, DEBAT_Z]} progress={clamp01((f - ls(13)) / 12)} size={0.5} />}
      {f >= wf(17, 3) && f < ls(18) && <ComicVfx kind="sparkle" position={[0, 1.4, MEJA_Z]} progress={clamp01((f - wf(17, 3)) / 14)} size={0.6} />}

      <CinePost
        look={{
          exposure: 1.1 - night * 0.2,
          env: 0.5 * (1 - night * 0.7),
          envMap: env,
          ao: 1.5,
          aoRadius: 1.0,
          bloom: 0.2 + night * 0.3,
          dof: { focus: cam.look, range: 11, blur: 1.4 },
          vignette: { offset: 0.32, darkness: 0.38 + night * 0.15 },
          grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- lapisan 2D: balon kata + callout */
const Balon: React.FC<{ f: number; t0: number; t1: number; at: Vec3; teks: string; ekor?: "kiri" | "kanan"; dy?: number; warna?: string }> = ({ f, t0, t1, at, teks, ekor = "kiri", dy = -50, warna = "#ffffff" }) => {
  if (f < t0 || f >= t1) return null;
  const cam = camAt(f);
  const pr = projectWorldToScreen(at, { pos: cam.pos, look: cam.look, fov: cam.fov }, 1080, 1920);
  if (!pr.visible) return null;
  const p = clamp01((f - t0) / 7), out = clamp01((t1 - f) / 5);
  const s = (p < 0.6 ? lerp(0.5, 1.12, p / 0.6) : lerp(1.12, 1, (p - 0.6) / 0.4)) * out;
  const x = Math.max(260, Math.min(820, pr.x)), y = Math.max(330, Math.min(1150, pr.y + dy));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) scale(${s})`, transformOrigin: ekor === "kiri" ? "20% 100%" : "80% 100%" }}>
      <div style={{ background: warna, border: "7px solid #22160f", borderRadius: 40, padding: "22px 40px", fontFamily: "PoppinsXB, Arial Black, sans-serif", fontSize: 66, color: "#22160f", whiteSpace: "nowrap", boxShadow: "0 8px 0 rgba(0,0,0,0.25)" }}>{teks}</div>
      <svg width={60} height={46} style={{ position: "absolute", bottom: -38, [ekor === "kiri" ? "left" : "right"]: 46 }}><path d={ekor === "kiri" ? "M4 0 L40 0 L10 42 Z" : "M20 0 L56 0 L50 42 Z"} fill={warna} stroke="#22160f" strokeWidth={7} strokeLinejoin="round" /><rect x={0} y={0} width={60} height={8} fill={warna} /></svg>
    </div>
  );
};

const Callout2D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const c = { pos: cam.pos, look: cam.look, fov: cam.fov };
  const p = (t: number) => clamp01((f - t) / 10);
  const vs = f >= wf(2, 3) && f < ls(3) ? clamp01((f - wf(2, 3)) / 8) : 0;
  return (
    <>
      <Balon f={f} t0={wf(4, 2) - 2} t1={ls(5) + 6} at={[-7.0, 1.9, 0.8]} teks="SERBUUU!" warna="#ffe14a" />
      <Balon f={f} t0={wf(6, 2) - 2} t1={ls(7)} at={[5.4, 1.9, 0.6]} teks="Sabar, kejap!" ekor="kanan" />
      <Balon f={f} t0={wf(7, 4) - 4} t1={ls(8)} at={[-7.0, 1.9, 0.8]} teks="Nyuwun sewu… monggo" />
      <Balon f={f} t0={wf(11, 3) - 4} t1={ls(12)} at={[4.1, 1.9, 4.5]} teks="Lebaran pulang gak?" ekor="kanan" />
      <Balon f={f} t0={wf(13, 5) - 4} t1={ls(14)} at={[-0.72, 1.9, DEBAT_Z]} teks="Rendang kami!" dy={-180} />
      <Balon f={f} t0={wf(13, 6)} t1={ls(14)} at={[0.72, 1.9, DEBAT_Z]} teks="Rendang kami!" ekor="kanan" dy={-20} />
      {f >= wf(10, 6) && f < ls(11) && <ScreenCallout worldPos={[4.1, 1.7, 4.5]} cam={c} label="SEPUPU KAMU" sublabel="tukang bangunan, mudik tiap Lebaran" progress={p(wf(10, 6))} offset={[-60, -380]} />}
      {f >= wf(17, 6) && f < ls(18) && <ScreenCallout worldPos={[0.2, 0.9, MEJA_Z + 0.1]} cam={c} label="TEH TARIK" progress={p(wf(17, 6))} offset={[160, 300]} color="#f2c230" />}
      {f >= wf(19, 3) && f < ls(21) && <div style={{ position: "absolute", top: 230, right: 60, background: "#d8342a", color: "#fff", fontFamily: "PoppinsXB, Arial Black, sans-serif", fontSize: 44, padding: "8px 22px", borderRadius: 12, letterSpacing: 3, opacity: p(wf(19, 3)) }}>● LIVE</div>}
      {vs > 0 && (
        <div style={{ position: "absolute", top: 420, left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial Black, sans-serif", transform: `scale(${lerp(1.6, 1, smooth(vs))})`, opacity: vs }}>
          <div style={{ fontSize: 70, color: "#fff", textShadow: "0 5px 0 #22160f, 0 0 20px rgba(0,0,0,0.5)" }}>INDONESIA</div>
          <div style={{ fontSize: 120, color: "#ffd21a", textShadow: "0 6px 0 #22160f" }}>VS</div>
          <div style={{ fontSize: 70, color: "#fff", textShadow: "0 5px 0 #22160f, 0 0 20px rgba(0,0,0,0.5)" }}>MALAYSIA</div>
        </div>
      )}
      {f >= ls(12) && f < ls(12) + 50 && <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial Black, sans-serif", fontSize: 58, color: "#fff4dc", letterSpacing: 6, textShadow: "0 4px 0 #2a1c10", opacity: Math.min(p(ls(12)), clamp01((ls(12) + 50 - f) / 10)) }}>MALAM KETIGA…</div>}
      {f >= ls(16) && f < ls(16) + 45 && <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial Black, sans-serif", fontSize: 58, color: "#fff4dc", letterSpacing: 6, textShadow: "0 4px 0 #2a1c10", opacity: Math.min(p(ls(16)), clamp01((ls(16) + 45 - f) / 10)) }}>BESOK PAGINYA…</div>}
      {f >= wf(21, 2) && f < ls(22) && (
        <div style={{ position: "absolute", top: 300, left: 60, right: 60, textAlign: "center", fontFamily: "PoppinsXB, Arial Black, sans-serif", transform: `scale(${lerp(0.6, 1, smooth(p(wf(21, 2))))})` }}>
          <div style={{ display: "inline-block", background: "#ffd21a", border: "8px solid #22160f", borderRadius: 26, padding: "16px 30px", fontSize: 62, lineHeight: 1.1, color: "#22160f" }}>PERANG<br />TERKENYANG SEDUNIA</div>
        </div>
      )}
      {f >= wf(22, 4) && <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial Black, sans-serif", fontSize: 60, color: "#fff", textShadow: "0 5px 0 #22160f", opacity: p(wf(22, 4)) }}>TULIS DI KOMENTAR!</div>}
      {f >= ls(21) && <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, textAlign: "center", fontFamily: "PoppinsXB, Arial, sans-serif", fontSize: 30, color: "#fff", opacity: 0.8 * p(ls(21)), textShadow: "0 2px 4px #000" }}>cerita rekaan • untuk hiburan</div>}
    </>
  );
};

export const PerangRendang: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.03, far: 900, position: [2, 1, 10] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Callout2D f={f} />
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(PR_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const PR_PICKS = [5, 80, 150, 250, 330, 410, 500, 590, 680, 770, 850, 930, 1030, 1100, 1190, 1280, 1360, 1450, 1540, 1620, 1690, 1770, 1850, 1950];
export const PratinjauPerangRendang: React.FC = () => (
  <AbsoluteFill>
    {PR_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={PR_FRAMES} layout="none">
        <SeqGate i={i}>
          <PerangRendang withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === PR_PICKS[i] ? <>{children}</> : null;
};
