/* ================================================================== */
/* "PERANG KHATULISTIWA: LANGIT NUSANTARA" — fiksi sejarah alternatif   */
/* 2047, ±80 dtk @30 fps, 1080×1920. Storyboard dari pengguna.          */
/* Indonesia vs armada "Aegis" memperebutkan Arunika di Laut Banda.     */
/* Tokoh gaya kacang + baju 3D + relief (disetujui untuk video ini).    */
/* Tanpa lambang militer nyata, tanpa darah; Aegis profesional, bukan   */
/* jahat. Suara: ElevenLabs "Hary" eleven_v4 (data/timing.json).        */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import { RetroCard } from "../../characters";
import type { RetroParams } from "../../characters";
import { faceAt, visemeAt, type Mood, type Wd } from "../../characters/faceLife";
import { bodyAt, type Gesture } from "../../characters/bodyLife";
import { skyMat, useSkyEnv, SUN_DIR, fontFamily, type Timing } from "../uji-acuan/kit";
import { Petir } from "../roy-sullivan/petir";
import TIMING from "./data/timing.json";
import { ARGA, RAKA, HALE, NARA, KRU, ANAK, PILOT_AEGIS, PILOT_GARUDA, PASUKAN } from "./cast";
import { GarudaX, JetAegis, Drone, Kapal, Titan, Ledakan, Jejak, ArmadaJauh, Glow } from "./kendaraan";
import { Pohon } from "../../kits/kampung-modern/alam";
import { LangitDrama, PALET, AwanKartu, sebarAwan, Pura, Tanjung, OmbakPecah, KapalInduk, Kontrail } from "./langit";
import { Gunung, Laut, AwanLapis, AwanBesar, HujanKamera, Pantai, Tebing, Sawah, KotaJakarta, KarungPasir, Helikopter, OmbakLokal, Cipratan, RetakanArunika, KotaJauh, RuangKomando, SinarHolo, DasarLaut, type LayarMode } from "./dunia";
import {
  L, TOTAL, camAt, guncangAt, duniaAt, A, A2, argaAt, argaTersembunyi, wingAt, WING, aegisPapasAt, pengejarAt, pengejarAda, PENGEJAR, droneAt, DRONE_N, titanAt,
  GARUDA_AKHIR, AEGIS_AKHIR, garudaAkhirAt, aegisAkhirAt, mesinAt, LAWAN_OFS, luncurAt, SKUADRON, KOMANDO_1, KOMANDO_2, DASAR_MULAI, HITAM,
  G, JKT, KAPAL_C, RAKA_AT, HALE_AT, KRU_AT, NARA_AT, ANAK_AT, anakAt, ANAK_LARI, PINTU_BUKA, MELUNCUR, TUTUP_TRANSMISI, PETIR_1, MASUK_AWAN, KELUAR_AWAN, PADAM, TITAN_MUNCUL,
  LAYAR_MATI, PUTAR_BALIK, MENYALA, MESIN_MATI, MATA_BUKA, HOOK_SUN, indukAt, INDUK_N, lintasAt, LINTAS_N,
} from "./kamera";

export const PK_FRAMES: number = TOTAL;
export const PK_AUDIO = "audio/perang_khatulistiwa_master.mp3";
const FPS = 30;
const { ls, wf, akhir } = L;
type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const antara = (f: number, a: number, b: number) => f >= a && f < b;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ---------------------------------------------------------------- kata (lip-sync) */
const T = TIMING as Timing & { lineStarts: number[] };
const KATA: Wd[] = T.words.map((w) => ({ w: w.w, s: w.from / FPS, e: w.to / FPS }));
const kataBaris = (i: number, dari = 0): Wd[] => { const a = T.lineStarts[i], b = T.lineStarts[i + 1] ?? T.total; return KATA.filter((w) => w.s * FPS >= a && w.s * FPS < b).slice(dari); };
const BICARA = { hale: kataBaris(2), raka3: kataBaris(3), raka5: kataBaris(5), arga9: kataBaris(9), raka15: kataBaris(15), arga17: kataBaris(17, 3) };
const mulut = (f: number, w: Wd[]) => visemeAt(f / FPS, w);

/* ---------------------------------------------------------------- pose pesawat dari lintasan */
const pose = (fn: (f: number) => V3, f: number, rollEkstra = 0, maju?: V3) => {
  const p = fn(f), p1 = fn(f + 1), p0 = fn(f - 1);
  let v: V3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  if (Math.hypot(...v) < 0.02) v = maju ?? [0, 0, -1];
  const o = new THREE.Object3D(); o.position.set(...p);
  o.lookAt(p[0] - v[0], p[1] - v[1], p[2] - v[2]);
  // kemiringan belok dari perubahan arah
  const h = (q: V3, r: V3) => Math.atan2(r[0] - q[0], -(r[2] - q[2]));
  const dh = h(fn(f + 2), fn(f + 4)) - h(fn(f - 4), fn(f - 2));
  const bank = Math.max(-1.1, Math.min(1.1, -dh * 6));
  o.rotateZ(bank + rollEkstra);
  return { p, q: o.quaternion.clone(), bank: bank + rollEkstra };
};

/* ---------------------------------------------------------------- pilot di kokpit */
const KARTU = { contactShadow: false, faceCam: true, tint: "#fff8f0", rim: "#ffd8a0", lightSide: -1 };
const RELIEF_LUAR = { sun: SUN_DIR, amt: 0.7, sky: "#c8c0d8", sunCol: "#ffe2b8" };
const Pilot: React.FC<{ p: RetroParams; roll?: number; tinggi?: number }> = ({ p, roll = 0, tinggi = 1.1 }) => (
  <RetroCard p={p} position={[0, 0.05, -2.55]} height={tinggi} card={{ ...KARTU, roll, relief: RELIEF_LUAR }} />
);
const argaWajah = (f: number): Partial<RetroParams> => {
  const moods: [number, Mood][] = [[0, "datar"], [ls(9), "nyengir"], [wf(9, 2), "bangga"], [ls(16), "kaget"], [wf(16, 1), "sedih"], [ls(17), "datar"], [wf(17, 7), "marah"], [wf(17, 13), "bangga"], [ls(19), "kaget"], [MESIN_MATI + 30, "takut"], [wf(19, 4), "bingung"]];
  const bicara = antara(f, ls(9), akhir(9)) ? mulut(f, BICARA.arga9) : antara(f, wf(17, 3), akhir(17)) ? mulut(f, BICARA.arga17) : undefined;
  return faceAt(f, { moods, fps: FPS, seed: 3, vis: bicara, hits: [[wf(9, 1), "nod", 0.6], [wf(17, 14), "nod", 0.8]] });
};

/* ---------------------------------------------------------------- awan/petir */
const PETIR_T = [wf(7, 3), PETIR_1, wf(8, 7), MASUK_AWAN - 6, wf(9, 4) + 10, ls(10) + 20];
const petirAda = (f: number) => PETIR_T.some((t) => f >= t && f < t + 10);

/** bidang dekat/jauh kamera menyesuaikan jarak bidik (kokpit 5 cm ↔ udara 2 m) */
const NearFar: React.FC<{ near: number; far: number }> = ({ near, far }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  if (camera.near !== near || camera.far !== far) { camera.near = near; camera.far = far; camera.updateProjectionMatrix(); }
  return null;
};
const nearDari = (pos: number[], look: number[]) => Math.max(0.05, Math.min(2, Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]) * 0.015));

/* awan kartu hook: 3 lapis (jauh lambat, tengah, dekat) → paralaks */
const AWAN_HOOK = [
  ...sebarAwan(46, [0, 0, -600], 2600, 6500, 600, 1500, 1100, 2100, 3),
  ...sebarAwan(36, [0, 0, -300], 900, 2600, 330, 800, 380, 760, 41),
  ...sebarAwan(12, [0, 0, -200], 260, 900, 240, 420, 140, 280, 97),
];
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TEPI_PANTAI: { x: number; z: number; r: number; s: number }[] = [[-4.5, -0.6, 2.4, 1.15], [-22, 8, 0.8, 1], [14, 12, 3.3, 1.1], [30, 20, 5, 0.9], [-40, 16, 1.2, 1.05], [52, 26, 2.2, 1]].map(([x, z, r, s]) => ({ x, z, r, s }));

/* ================================================================ DUNIA LUAR */
const DuniaLuar: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const badai = antara(f, ls(7), ls(11)) ? 1 : 0;
  const jkt = antara(f, ls(11), ls(13));
  const kapal = antara(f, ls(10), ls(11));
  const titan = antara(f, ls(13), ls(14));
  const akhirB = f >= ls(18);
  const hook = f < ls(2);
  const tebing = antara(f, ls(4), ls(7));
  const menyala = smooth((f - MENYALA) / 60);
  const bayangTitan = titan ? smooth((f - TITAN_MUNCUL) / 50) : 0;
  const gelap = jkt ? 0.88 : badai ? 0.62 : bayangTitan * 0.45;
  const kilat = petirAda(f) ? 1 : 0;
  const fogCol = hook ? "#5e5c84" : jkt ? "#262a36" : badai ? "#4c5464" : akhirB ? new THREE.Color("#e0b890").lerp(new THREE.Color("#5ac8d8"), menyala * 0.6).getStyle() : titan ? "#9aa4b4" : "#e9c8a0";
  const fogD = hook ? 0.00024 : jkt ? 0.0016 : badai ? 0.0011 : tebing ? 0.00032 : 0.00034;
  const sunK = (jkt ? 0.15 : badai ? 0.45 : 1) * (1 - bayangTitan * 0.65) * (1 - menyala * 0.3);
  const sunDir: V3 = hook ? HOOK_SUN : SUN_DIR;
  const palet = hook ? PALET.hook : tebing ? PALET.fajar : jkt || badai || kapal ? PALET.badai : titan ? PALET.titan : PALET.akhir;
  const near = (p: V3, r: number) => Math.hypot(p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]) < r;

  /* ---- Garuda: Arga + wingman ---- */
  const jetGaruda: React.ReactNode[] = [];
  if (tebing && f >= ls(5) - 2) {
    SKUADRON.forEach((_, i) => {
      const ps = pose((t) => luncurAt(t, i), f);
      if (!near(ps.p, 1600)) return;
      const k = f - MELUNCUR;
      jetGaruda.push(<group key={`l${i}`} position={ps.p} quaternion={ps.q}>
        <GarudaX f={f} mesin={f < MELUNCUR - 30 ? 0.35 : 1} roda={f < MELUNCUR + 30} kanopiBuka={0}>
          {i === 0 && near(ps.p, 60) && <Pilot p={{ ...ARGA, ...argaWajah(f), view: "front" } as RetroParams} roll={ps.bank} />}
        </GarudaX>
        {i === 0 && k > -40 && k < 0 && <Glow position={[0, -1, 8]} size={14} color="#58b8ff" opacity={0.5} />}
      </group>);
    });
  }
  const langit = f >= ls(7) && !kapal && !jkt && !akhirB;
  if (langit) {
    const ps = pose(argaAt, f);
    if (!argaTersembunyi(f)) jetGaruda.push(<group key="arga" position={ps.p} quaternion={ps.q}>
      <GarudaX f={f} mesin={1}>{near(ps.p, 90) && <Pilot p={{ ...ARGA, ...argaWajah(f), view: "front", look: antara(f, ls(17), wf(17, 7)) ? 0 : 0.2 } as RetroParams} roll={ps.bank} />}</GarudaX>
    </group>);
    WING.forEach((_, i) => {
      const w = wingAt(f, i);
      if (!w.ada) return;
      const pw = pose((t) => wingAt(t, i).at, f);
      jetGaruda.push(<group key={`w${i}`} position={pw.p} quaternion={pw.q}><GarudaX f={f}>{near(pw.p, 40) && <Pilot p={{ ...PILOT_GARUDA, ...faceAt(f, { moods: [[0, "datar"]], fps: FPS, seed: 20 + i }), view: "front" } as RetroParams} roll={pw.bank} />}</GarudaX></group>);
    });
  }

  /* ---- Aegis berpapasan + pengejar + drone ---- */
  const aegis: React.ReactNode[] = [];
  if (antara(f, ls(7), ls(8))) for (let i = 0; i < 8; i++) {
    const ps = pose((t) => aegisPapasAt(t, i), f);
    const hancur = (i === 2 || i === 5) && f >= wf(7, 6) + i;
    if (!hancur) aegis.push(<group key={`a${i}`} position={ps.p} quaternion={ps.q}><JetAegis f={f} /></group>);
    else aegis.push(<Ledakan key={`al${i}`} at={aegisPapasAt(wf(7, 6) + i, i)} f={f} t0={wf(7, 6) + i} besar={10} seed={i} />);
    if (i % 2 === 0) aegis.push(<Jejak key={`aj${i}`} dari={ps.p} arah={[0, -0.02, 1]} f={f} t0={ls(7) + 20 + i * 6} warna="#ff8060" laju={22} />);
  }
  if (antara(f, ls(7), ls(9))) WING.slice(0, 2).forEach((_, i) => { const w = wingAt(f, i).at; aegis.push(<Jejak key={`gj${i}`} dari={add(w, [0, 0, -8])} arah={[0, 0.02, -1]} f={f} t0={ls(7) + 30 + i * 9} warna="#8ad8ff" laju={22} />); });
  if (pengejarAda(f)) PENGEJAR.forEach((i) => {
    const ps = pose((t) => pengejarAt(t, i), f);
    aegis.push(<group key={`p${i}`} position={ps.p} quaternion={ps.q}><JetAegis f={f} /></group>);
    if (i < 3 && f < MASUK_AWAN) aegis.push(<Jejak key={`pj${i}`} dari={add(ps.p, [0, 0, -8])} arah={[0, 0.01, -1]} f={f} t0={wf(8, 7) + i * 7} warna="#ff8060" laju={24} />);
  });
  if (antara(f, ls(7), ls(9) + 10)) for (let i = 0; i < DRONE_N; i++) {
    const d = droneAt(f, i);
    if (!near(d.at, 1400)) continue;
    aegis.push(<Drone key={`d${i}`} position={d.at} rotation={[-0.3 - d.jatuh * 0.02, i, d.jatuh * 0.08]} f={f} skala={1.6} />);
    if (d.jatuh > 0) aegis.push(<Ledakan key={`dl${i}`} at={droneAt(f - d.jatuh, i).at} f={f} t0={f - d.jatuh} besar={6} seed={i + 10} />);
    if (d.jatuh > 4) aegis.push(<Glow key={`ds${i}`} position={add(d.at, [0, 2, 3])} size={8} color="#ff9040" opacity={0.7} />);
  }

  /* ---- petir ---- */
  const petir = badai ? PETIR_T.map((t, i) => {
    if (f < t || f > t + 12) return null;
    const a = A(t);
    const to: V3 = [a[0] + (i % 2 ? 140 : -160), a[1] - 260, a[2] - 420 + i * 30];
    return <Petir key={`pt${i}`} f={f} start={t} to={to} from={[to[0] + 60, a[1] + 380, to[2] - 120]} seed={i + 3} thick={9} />;
  }) : null;

  /* ---- kapal perang (baris 10) ---- */
  const arenaKapal = kapal ? (
    <group>
      <OmbakLokal f={f} />
      <Kapal position={add(KAPAL_C, [-48, 0, 36])} rotY={0.3} warna="#4c5c6e" f={f} tembak={wf(10, 3)} />
      <Kapal position={add(KAPAL_C, [24, 0, -130])} rotY={0.2} warna="#4c5c6e" f={f} tembak={wf(10, 5)} />
      <Kapal position={add(KAPAL_C, [-70, 0, -380])} rotY={Math.PI - 0.3} warna="#8c929a" f={f} tembak={wf(10, 4)} />
      <Kapal position={add(KAPAL_C, [50, 0, -470])} rotY={Math.PI - 0.15} warna="#8c929a" f={f} tembak={wf(10, 6)} />
      {[[-20, -220, wf(10, 3) + 14], [34, -60, wf(10, 4) + 12], [-60, -300, wf(10, 5) + 10], [6, -20, wf(10, 6) + 8], [60, -400, ls(10) + 6]].map(([x, z, t], i) => <Cipratan key={i} at={add(KAPAL_C, [x, 0, z])} f={f} t0={t} besar={1 + (i % 2) * 0.5} />)}
      <Ledakan at={add(KAPAL_C, [-70, 14, -380])} f={f} t0={wf(10, 7)} besar={18} seed={7} />
      {(() => { const ps = pose((t) => add(KAPAL_C, [130 - (t - ls(10)) * 3.6, 160 - (t - ls(10)) * 2.0, 60 - (t - ls(10)) * 4.2]), f); return <group position={ps.p} quaternion={ps.q}><GarudaX f={f} /></group>; })()}
      <HujanKamera cam={cam.pos} f={f} n={1200} miring={0.35} kotak={30} />
    </group>
  ) : null;

  /* ---- Jakarta (baris 11–12) ---- */
  const padam = f < PADAM ? -1 : smooth((f - PADAM) / 26) * 1.3;
  const kota = jkt ? (
    <group>
      <KotaJakarta f={f} padam={padam} cam={cam.pos} />
      <HujanKamera cam={cam.pos} f={f} n={1800} miring={0.25} kotak={22} panjang={1.6} />
      {f >= ls(12) && <>
        <KarungPasir at={add(JKT, [160, 0.6, 121.6])} n={11} />
        {PASUKAN.map((p, i) => {
          const at = add(JKT, [[158.4, 160.6, 162.4][i], 0.6, [123.4, 124.4, 123.0][i]]);
          const v = i === 1 ? "sideL" : "back";
          return <RetroCard key={i} p={{ ...p, ...bodyAt(f, { stances: [[0, "tegang"]], fps: FPS, seed: 40 + i, gestures: i === 1 ? [[wf(12, 1), "tunjuk", 1]] : [] }), ...faceAt(f, { moods: [[0, i === 1 ? "marah" : "takut"]], fps: FPS, seed: 41 + i }), view: v, squash: 0.12 } as RetroParams} position={at} height={1.72} card={{ ...KARTU, lightSide: 1, contactShadow: true, relief: { sun: [0.4, 0.3, -0.8], amt: 0.6, sunCol: "#ff9a50", sky: "#3a4258" } }} />;
        })}
        <Drone position={add(JKT, [146 + (f - ls(12)) * 0.2, 26, 84])} rotation={[0, Math.PI, 0]} f={f} skala={2} />
        <Helikopter at={add(JKT, [118 + Math.sin(f * 0.02) * 6, 46, 30])} f={f} rotY={0.6} />
      </>}
    </group>
  ) : null;

  /* ---- akhir: dua armada + Arunika ---- */
  const akhirN = akhirB ? (
    <group>
      <RetakanArunika f={f} r={menyala} tiang={smooth((f - MENYALA - 8) / 30)} />
      {GARUDA_AKHIR.map((_, i) => {
        const ps = pose((t) => garudaAkhirAt(t, i), f, f > MESIN_MATI ? Math.sin(i * 1.7) * 0.4 * smooth((f - MESIN_MATI) / 60) : 0);
        const lawas = garudaAkhirAt(f, i);
        const tunduk = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i === 4 ? -0.16 : -0.45) * smooth((f - MESIN_MATI - 10) / 70));
        const q = f > MESIN_MATI ? pose((t) => [lawas[0], lawas[1], lawas[2] - t], f).q.multiply(tunduk) : ps.q;
        return <group key={`ga${i}`} position={lawas} quaternion={q}><GarudaX f={f} mesin={mesinAt(f, i)}>{i === 4 && near(lawas, 60) && <Pilot p={{ ...ARGA, ...argaWajah(f), view: cam.pos[0] < lawas[0] ? "back" : "front" } as RetroParams} />}</GarudaX></group>;
      })}
      {AEGIS_AKHIR.map((_, i) => {
        const at = aegisAkhirAt(f, i);
        if (!near(at, 2500)) return null;
        const tunduk = -0.45 * smooth((f - MESIN_MATI - 10) / 70);
        return <group key={`ae${i}`} position={at} rotation={[tunduk, Math.PI, Math.sin(i * 2.3) * 0.4 * smooth((f - MESIN_MATI) / 60)]}><JetAegis f={f} mesin={mesinAt(f, i + 3)} /></group>;
      })}
      {f >= ls(19) && (() => {
        const at = add(garudaAkhirAt(f, 4), LAWAN_OFS);
        const tunduk = -0.16 * smooth((f - MESIN_MATI - 10) / 70);
        return <group position={at} rotation={[tunduk, 0, 0.12]}><JetAegis f={f} mesin={mesinAt(f, 9)}>{near(at, 60) && <RetroCard p={{ ...PILOT_AEGIS, ...faceAt(f, { moods: [[0, "kaget"], [wf(19, 4), "bingung"]], fps: FPS, seed: 55 }), view: cam.pos[0] < at[0] ? "front" : "back" } as RetroParams} position={[0, 0.05, -2.75]} height={1.1} card={{ ...KARTU, relief: RELIEF_LUAR }} />}</JetAegis></group>;
      })()}
      <Titan position={titanAt(f)} rotation={[-0.35 * smooth((f - MESIN_MATI) / 90), Math.PI, 0]} f={f} lampu={1 - smooth((f - MESIN_MATI) / 20) * 0.9} mesin={mesinAt(f, 2)} />
    </group>
  ) : null;

  /* ---- hook: anak di pantai + bayangan armada ---- */
  const bayang = hook ? [0, 1, 2, 3, 4].map((i) => ({ x: (i - 2) * 9 + Math.sin(i * 3) * 4, z: -60 + (f - i * 9) * 2.4, r: 6 + (i % 2) * 3 })) : [];
  const armada1 = antara(f, ls(1) - 20, ls(2)) || antara(f, ls(4), wf(4, 4));

  return (
    <>
      <Rig cam={cam} shake={guncangAt(f)} />
      <NearFar near={nearDari(cam.pos, cam.look)} far={20000} />
      <fogExp2 attach="fog" args={[fogCol, fogD]} />
      <hemisphereLight args={[hook ? "#5a78b8" : jkt ? "#5a6a90" : badai ? "#8a98b4" : "#a8c8ec", hook ? "#7a5030" : jkt ? "#1a1a20" : "#6a5a44", (hook ? 0.7 : jkt ? 0.5 : badai ? 0.75 : 0.95) + kilat * 2.5]} />
      <directionalLight position={hook ? [sunDir[0] * 400, sunDir[1] * 400, sunDir[2] * 400] : [cam.look[0] + SUN_DIR[0] * 400, cam.look[1] + SUN_DIR[1] * 400, cam.look[2] + SUN_DIR[2] * 400]} target-position={hook ? [0, 0, 0] : [cam.look[0], cam.look[1], cam.look[2]]} intensity={(hook ? 3.6 : 4.2) * sunK} color={hook ? "#ffb070" : akhirB ? new THREE.Color("#ffc890").lerp(new THREE.Color("#9ff4ff"), menyala * 0.5).getStyle() : "#ffd2a0"} castShadow={hook || tebing}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-camera-near={1} shadow-camera-far={900} shadow-bias={-0.0004} shadow-normalBias={0.04} />
      {akhirB && menyala > 0 && <pointLight position={[0, 200, -3960]} color="#6ff4ff" intensity={menyala * 4e6} distance={4000} decay={2} />}
      {jkt && <pointLight position={add(JKT, [140, 30, 70])} color="#ff7a30" intensity={8e3} distance={260} decay={2} />}
      <LangitDrama cam={cam.pos} f={f} palet={palet} sun={sunDir} kilat={kilat} />
      <group position={cam.pos}>
        <mesh scale={8800}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color={jkt ? "#141824" : "#3c4252"} side={THREE.BackSide} transparent opacity={gelap} fog={false} depthWrite={false} /></mesh>
        {akhirB && <mesh scale={8600}><sphereGeometry args={[1, 24, 12]} /><meshBasicMaterial color="#5ae0f0" side={THREE.BackSide} transparent opacity={menyala * 0.25} fog={false} depthWrite={false} /></mesh>}
      </group>
      <Laut cam={cam.pos} f={f} warna={hook ? "#1c5e74" : jkt ? "#10202c" : badai || kapal ? "#1c3646" : "#1d4c6c"} kasar={badai || kapal ? 1.1 : 0.7} kilap={hook ? 0.42 : 0.16} y={hook || tebing ? -0.075 : 0} />
      {!hook && (cam.pos[1] > 240 || badai > 0) && !jkt && !kapal && <AwanLapis cam={cam.pos} f={f} badai={badai} gelap={bayangTitan * 0.5} jarang={f >= ls(16) ? 0.62 : 0.28} />}
      {kapal && <AwanLapis cam={cam.pos} f={f} badai={0} gelap={0.7} radius={1400} />}
      {badai && f < ls(10) && <HujanKamera cam={cam.pos} f={f} n={900} miring={0.6} kotak={30} kuat={0.8} />}
      {antara(f, wf(9, 2) - 7, KELUAR_AWAN + 40) && <AwanBesar at={add(A(f), [0, 48, -14])} r={46} />}

      {(hook || tebing) && <Pantai f={f} bayang={bayang} />}
      {tebing && <><Sawah f={f} /><Tebing f={f} buka={smooth((f - PINTU_BUKA) / 50)} tembus={(f - MELUNCUR - 18) / 30} /></>}
      {hook && (() => {
        const lari = f >= ANAK_LARI[0] - 4;
        const badan = bodyAt(f, {
          stances: [[0, "santai"], [22, "tegang"]], fps: FPS, seed: 9,
          gestures: [[22, "berdiri", 1.3], [30, "pegang", 0.9], [50, "tunjuk", 1.1], [ANAK_LARI[1] - 6, "cheer", 1]],
          walk: { from: ANAK_LARI[0], to: ANAK_LARI[1] - 8, pace: 2.8 },
        });
        // lari: kaki & lengan diperbesar dari pola jalan, badan condong
        const kuat = lari && f < ANAK_LARI[1] - 8 ? 1.9 : 1;
        const sc = (a?: [number, number]) => (a ? [a[0] * kuat, a[1] * kuat] as [number, number] : a);
        return <RetroCard p={{ ...ANAK, ...badan, legL: sc(badan.legL as [number, number]), legR: sc(badan.legR as [number, number]), armL: sc(badan.armL as [number, number]), armR: sc(badan.armR as [number, number]),
          ...faceAt(f, { moods: [[0, "senang"], [21, "kaget"], [44, "takut"], [ANAK_LARI[0], "kaget"], [ANAK_LARI[1] - 10, "senang"]], fps: FPS, seed: 8 }),
          view: f < akhir(0) ? "front" : "back", lookY: f < 21 ? 0 : -0.9, headTilt: (badan.headTilt ?? 0) + (f < 21 ? 0 : f < akhir(0) ? 6 : -6) } as RetroParams}
          position={anakAt(f)} height={1.12} card={{ ...KARTU, lightSide: -1, contactShadow: true, relief: RELIEF_LUAR }} />;
      })()}
      {hook && f >= ANAK_LARI[0] && f < ANAK_LARI[1] + 20 && Array.from({ length: 8 }, (_, k) => {
        const t0 = ANAK_LARI[0] + k * 6, u = (f - t0) / 16;
        if (u < 0 || u > 1) return null;
        const p = anakAt(t0);
        return <mesh key={`dp${k}`} position={[p[0] + (k % 2 ? 0.12 : -0.12), 0.06 + u * 0.25, p[2] + 0.1 + u * 0.3]} scale={0.1 + u * 0.35}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#e8c890" transparent opacity={0.55 * (1 - u)} depthWrite={false} /></mesh>;
      })}
      {armada1 && <ArmadaJauh pusat={hook ? [0, 300, -500 + 2.5 * f] : [0, 250, -700 + 2 * (f - ls(4))]} ukuran={hook ? [2600, 380, 2800] : [1600, 160, 1100]} n={hook ? 504 : 288} skala={hook ? 2.2 : 1} warna={hook ? "#1e2234" : undefined} f={f} arah={[0, 0, 1]} laju={0} />}
      {hook && <>
        <AwanKartu awan={AWAN_HOOK} terang="#ffb870" gelap="#1c2448" f={f} angin={[0.08, 0, 0.03]} />
        {Array.from({ length: INDUK_N }, (_, i) => <KapalInduk key={`ki${i}`} position={indukAt(f, i)} f={f} skala={0.24 + i * 0.03} />)}
        {Array.from({ length: LINTAS_N }, (_, i) => {
          const ps = pose((t) => lintasAt(t, i), f);
          if (!near(ps.p, 700)) return null;
          return <group key={`lj${i}`}><group position={ps.p} quaternion={ps.q}><JetAegis f={f} /></group><Kontrail dari={add(ps.p, [0, 0, -7])} arah={[0, 0, 1]} panjang={140} tebal={0.7} opasitas={0.45} /></group>;
        })}
        <Tanjung position={[96, 0, -26]}><Pura position={[0, 22.5, 4]} skala={1.1} rotY={0.4} /><Pohon jenis="kelapa" position={[-12, 22, 8]} f={f} /><Pohon jenis="kelapa" position={[14, 22, -6]} rotY={2} f={f} /></Tanjung>
        <Gunung at={[-1300, 0, 3600]} r={1200} h={1350} seed={4} />
        <Gunung at={[-220, 0, 1300]} r={520} h={260} seed={2} />
        <Gunung at={[420, 0, 1150]} r={460} h={200} seed={7} />
        <Gunung at={[60, 0, 2100]} r={700} h={480} seed={12} />
        {Array.from({ length: 30 }, (_, i) => <Pohon key={`hb${i}`} jenis={i % 4 ? "kelapa" : "pisang"} position={[(rnd(i * 3.1) - 0.5) * 260, 0.5, 40 + rnd(i * 7.7) * 220]} rotY={rnd(i) * 6} scale={0.9 + rnd(i + 2) * 0.5} f={f} />)}
        <Gunung at={[1500, 0, 4200]} r={1000} h={900} seed={9} />
        <OmbakPecah f={f} />
        {TEPI_PANTAI.map((t, i) => <Pohon key={`tp${i}`} jenis={i === 0 ? "kelapa" : i % 2 ? "pisang" : "kelapa"} position={[t.x, 0.3, t.z]} rotY={t.r} scale={t.s} f={f} />)}
      </>}
      {jetGaruda}
      {aegis}
      {petir}
      {arenaKapal}
      {kota}
      {titan && <Titan position={titanAt(f)} f={f} />}
      {antara(f, ls(17), ls(18)) && <KotaJauh at={add(A(f), [0, -330, 2200])} rotY={Math.PI} lebar={2600} />}
      {akhirN}

      <CinePost
        look={{
          exposure: (hook ? 1.02 : jkt ? 1.0 : 1.08) + kilat * 0.5,
          env: jkt ? 0.25 : 0.5,
          envMap: env,
          ao: hook || tebing ? 1.3 : 0.6,
          aoRadius: hook ? 0.8 : 3,
          bloom: 0.25 + (hook ? 0.15 : 0) + (jkt ? 0.25 : 0) + menyala * 0.4,
          dof: { focus: hook && f >= wf(1, 4) && f < wf(1, 8) ? add(anakAt(f), [0, 0.6, 0]) : cam.look, range: cam.fov < 36 ? 6 : hook ? 2000 : 80, blur: cam.fov < 36 ? 1.4 : hook ? 0.3 : 0.8 },
          vignette: { offset: 0.3, darkness: 0.42 },
          grade: hook ? { shadows: "#121c46", highlights: "#ffc27a", amount: 0.42 } : jkt ? { shadows: "#10141f", highlights: "#ff9a50", amount: 0.4 }
            : badai || kapal ? { shadows: "#141c2c", highlights: "#c8d8ff", amount: 0.38 }
              : titan ? { shadows: "#1a1e28", highlights: "#d0d8e8", amount: 0.36 }
                : akhirB ? { shadows: menyala > 0.3 ? "#0a2a34" : "#2a2040", highlights: menyala > 0.3 ? "#9ff4ff" : "#ffc070", amount: 0.4 }
                  : antara(f, ls(16), ls(18)) ? { shadows: "#2a2040", highlights: "#ffc070", amount: 0.36 }
                    : tebing ? { shadows: "#1c2a44", highlights: "#ffd080", amount: 0.32 }
                      : { shadows: "#3c3460", highlights: "#ffd090", amount: 0.34 },
        }}
      />
    </>
  );
};

/* ================================================================ DUNIA KOMANDO */
const RELIEF_DALAM = { sun: [0.2, 0.5, -1] as Vec3, amt: 0.65, sunCol: "#d8ecff", sky: "#4a5878" };
const DuniaKomando: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const k1 = f < KOMANDO_1[1];
  const putus = k1 && f >= TUTUP_TRANSMISI;
  const mode: LayarMode = k1 ? (putus ? "putus" : "ultimatum") : f < LAYAR_MATI + 70 ? "runtuh" : "mati";
  const detik = Math.max(0, 86400 - Math.max(0, f - ls(2)) * 37);
  const hitung = `${String(Math.floor(detik / 3600)).padStart(2, "0")}:${String(Math.floor((detik % 3600) / 60)).padStart(2, "0")}:${String(detik % 60).padStart(2, "0")}`;
  const layarHidup = k1 ? (putus ? 0 : 1) : 1 - Math.floor(clamp01((f - LAYAR_MATI) / 60) * 6) / 6;
  const alarm = k1 ? 0 : 1;
  const raka = cam.pos[2] < RAKA_AT[2] ? "front" : "back";
  const rakaMood: [number, Mood][] = k1 ? [[0, "datar"], [wf(2, 3), "curiga"], [ls(3), "marah"]] : [[0, "takut"], [ls(15), "marah"]];
  const rakaVis = antara(f, ls(3), akhir(3)) ? mulut(f, BICARA.raka3) : antara(f, ls(15), akhir(15)) ? mulut(f, BICARA.raka15) : undefined;
  const rakaG: Gesture[] = k1 ? [[TUTUP_TRANSMISI - 6, "banting", 1]] : [[wf(15, 0), "emph", 1], [wf(15, 1), "tunjuk", 1]];
  const holo = k1 ? (putus ? 1 - clamp01((f - TUTUP_TRANSMISI) / 6) : 1) : 0;
  const halo = holo > 0 && (Math.floor(f / 3) % 17 !== 0);
  const grade = alarm ? { shadows: "#200a10", highlights: "#ff7a6a", amount: 0.36 } : { shadows: "#0c1830", highlights: "#8ad0ff", amount: 0.3 };
  return (
    <>
      <Rig cam={cam} shake={guncangAt(f)} />
      <NearFar near={0.05} far={300} />
      <fogExp2 attach="fog" args={["#0a1220", 0.02]} />
      <hemisphereLight args={["#8aa8d8", "#1a1e2a", 0.7]} />
      <RuangKomando f={f} mode={mode} merah={smooth((f - ls(2)) / 160)} hitung={hitung} layarHidup={layarHidup} alarm={alarm} />
      <SinarHolo f={f} kuat={holo} />
      {holo > 0 && <RetroCard p={{ ...HALE, ...faceAt(f, { moods: [[0, "datar"], [wf(2, 9), "curiga"]], fps: FPS, seed: 31, vis: antara(f, ls(2), akhir(2)) ? mulut(f, BICARA.hale) : undefined }), ...bodyAt(f, { stances: [[0, "tegak"]], fps: FPS, seed: 32, gestures: [[wf(2, 3), "emph", 0.7], [wf(2, 10), "tunjuk", 0.8]] }), view: "front" } as RetroParams}
        position={[HALE_AT[0], HALE_AT[1], HALE_AT[2]]} height={1.8 * (halo ? 1 : 0.98)} card={{ faceCam: true, contactShadow: false, tint: "#8ff0ff", rim: "#bff8ff", lightSide: 1, roll: halo ? 0 : 0.02 }} />}
      <RetroCard p={{ ...RAKA, ...faceAt(f, { moods: rakaMood, fps: FPS, seed: 11, vis: rakaVis, hits: [[wf(3, 1), "nod", 1]] }), ...bodyAt(f, { stances: [[0, "tegak"], [ls(14), "tegang"]], fps: FPS, seed: 12, gestures: rakaG }), view: raka, ...(antara(f, ls(15), akhir(15)) ? { mouthOpen: 0.9 } : {}) } as RetroParams}
        position={RAKA_AT} height={1.76} card={{ ...KARTU, faceCam: true, lightSide: 1, contactShadow: true, relief: RELIEF_DALAM }} />
      {KRU_AT.map((at, i) => (
        <group key={i}>
          <mesh position={[at[0], 0.25, at[2] + 0.35]}><boxGeometry args={[0.55, 0.5, 0.55]} /><meshStandardMaterial color="#1a2232" /></mesh>
          <RetroCard p={{ ...KRU[i], ...faceAt(f, { moods: alarm ? [[0, "takut"], [ls(15), "kaget"]] : [[0, "datar"], [ls(3), "kaget"]], fps: FPS, seed: 60 + i }), ...bodyAt(f, { stances: [[0, "duduk"]], fps: FPS, seed: 61 + i, gestures: alarm ? [[LAYAR_MATI + i * 9, "pegang", 1]] : [] }), view: cam.pos[2] > at[2] + 1 ? "back" : "front" } as RetroParams}
            position={[at[0], 0, at[2] + 0.3]} height={1.62} card={{ ...KARTU, lightSide: 1, contactShadow: true, relief: RELIEF_DALAM }} />
        </group>
      ))}
      <RetroCard p={{ ...NARA, ...faceAt(f, { moods: alarm ? [[0, "takut"], [ls(15), "sedih"]] : [[0, "curiga"], [wf(2, 4), "kaget"]], fps: FPS, seed: 71 }), ...bodyAt(f, { stances: [[0, "tegang"]], fps: FPS, seed: 72, gestures: [[wf(2, 4) + 4, "tunjuk", 0.8]] }), view: "front" } as RetroParams}
        position={NARA_AT} height={1.66} card={{ ...KARTU, lightSide: 1, contactShadow: true, relief: RELIEF_DALAM }} />
      <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.4, aoRadius: 0.8, bloom: 0.45, dof: { focus: cam.look, range: cam.fov < 36 ? 2.5 : 6, blur: 1.6 }, vignette: { offset: 0.28, darkness: 0.5 }, grade }} />
    </>
  );
};

/* ================================================================ DUNIA DASAR LAUT */
const DuniaDasar: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const mata = smooth((f - MATA_BUKA) / 28);
  return (
    <>
      <Rig cam={cam} shake={guncangAt(f)} />
      <NearFar near={0.2} far={3000} />
      <fogExp2 attach="fog" args={["#052030", 0.011]} />
      <color attach="background" args={["#041824"]} />
      <hemisphereLight args={["#3a7aa0", "#06121a", 0.6]} />
      <directionalLight position={[10, 80, 30]} intensity={0.8} color="#7ab8d8" />
      <pointLight position={[0, 22, 26]} color="#5af0ff" intensity={900 * (0.15 + mata)} distance={140} decay={2} />
      <DasarLaut f={f} mata={mata} cahaya={smooth((f - DASAR_MULAI) / 40)} />
      <CinePost look={{ exposure: 0.92, env: 0.1, ao: 1.0, aoRadius: 2, bloom: 0.45 + mata * 0.25, dof: { focus: [0, 22, 19], range: 30, blur: 1.2 }, vignette: { offset: 0.25, darkness: 0.62 }, grade: { shadows: "#021018", highlights: "#6ff4ff", amount: 0.42 } }} />
    </>
  );
};

const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const d = duniaAt(f);
  return d === "komando" ? <DuniaKomando f={f} /> : d === "dasar" ? <DuniaDasar f={f} /> : <DuniaLuar f={f} />;
};

/* ================================================================ LAPISAN 2D */
const AKSEN: Record<string, string> = {
  arunika: "#4af0ff", banda: "#4af0ff", menyala: "#4af0ff", mata: "#4af0ff", "nusantara...": "#4af0ff",
  garuda: "#ffd21a", "garuda-x": "#ffd21a", terbang: "#ffd21a", arga: "#ffd21a", rumah: "#ffd21a", menolak: "#ffd21a", nusantara: "#ffd21a",
  ultimatum: "#ff4a4a", padam: "#ff4a4a", runtuh: "#ff4a4a", kembali: "#ff4a4a", titan: "#ff4a4a",
};
const norm = (w: string) => w.toLowerCase().replace(/[.,!?…:]+$/, "");
type Chunk = { t: string; a: number; b: number };
const SUBS: Chunk[] = (() => {
  const out: Chunk[] = [];
  let cur: typeof T.words = [];
  const flush = () => { if (cur.length) { out.push({ t: cur.map((x) => x.w).join(" "), a: cur[0].from, b: 0 }); cur = []; } };
  T.words.forEach((x, i) => {
    const key = AKSEN[norm(x.w)] !== undefined;
    if (T.lineStarts.includes(x.from) && i > 0) flush();
    if (key || cur.length >= 2 || (cur.length === 1 && cur[0].w.length + x.w.length > 15)) flush();
    cur.push(x);
    if (key || /[.,!?…:]$/.test(x.w)) flush();
  });
  flush();
  out.forEach((c, i) => { c.b = Math.min(i + 1 < out.length ? out[i + 1].a : T.total, c.a + 60); });
  return out;
})();
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const c = SUBS.find((s) => f >= s.a && f < s.b);
  if (!c || f >= HITAM) return null;
  const pop = interpolate(f - c.a, [0, 3], [1.18, 1], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) * (1 - x) });
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 1310, textAlign: "center", transform: `scale(${pop})` }}>
      {c.t.split(" ").map((w, i) => {
        const ak = AKSEN[norm(w)];
        const k = ak ? clamp01((f - c.a) / 6) : 0;
        const col = ak ? new THREE.Color("#ffffff").lerp(new THREE.Color(ak), k).getStyle() : "#ffffff";
        return <span key={i} style={{ fontFamily, fontWeight: 800, fontSize: 84, color: col, margin: "0 12px", WebkitTextStroke: "7px #0c0a10", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.35)" }}>{w}</span>;
      })}
    </div>
  );
};
const Teks: React.FC<{ f: number; a: number; b: number; top: number; size: number; warna: string; children: React.ReactNode; sub?: string; gaya?: "hud" | "judul" }> = ({ f, a, b, top, size, warna, children, sub, gaya = "judul" }) => {
  if (f < a || f >= b) return null;
  const k = Math.min(clamp01((f - a) / 8), clamp01((b - f) / 8));
  const s = gaya === "judul" ? 0.86 + 0.14 * smooth(clamp01((f - a) / 10)) : 1;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", opacity: k, transform: `scale(${s})` }}>
      <div style={{ display: "inline-block", fontFamily, fontSize: size, letterSpacing: gaya === "hud" ? 6 : 4, color: warna, padding: gaya === "hud" ? "8px 26px" : 0, border: gaya === "hud" ? `4px solid ${warna}` : "none", background: gaya === "hud" ? "rgba(4,10,18,0.45)" : "none", textShadow: "0 5px 0 #0a0810, 0 0 26px rgba(0,0,0,0.6)" }}>{children}</div>
      {sub && <div style={{ fontFamily: "Poppins, Arial, sans-serif", fontSize: 34, color: "#f0f0f0", marginTop: 8, textShadow: "0 3px 0 #000" }}>{sub}</div>}
    </div>
  );
};
const HudKokpit: React.FC<{ f: number; merah: boolean }> = ({ f, merah }) => {
  const w = merah ? "#ff4a4a" : "#9af0a0";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.55 }}>
        <g stroke={w} strokeWidth={3} fill="none">
          <circle cx={540} cy={760} r={90} />
          <line x1={420} y1={760} x2={480} y2={760} /><line x1={600} y1={760} x2={660} y2={760} />
          {Array.from({ length: 7 }, (_, i) => <line key={i} x1={150} y1={520 + i * 70 + ((f * 3) % 70)} x2={200} y2={520 + i * 70 + ((f * 3) % 70)} />)}
          {Array.from({ length: 7 }, (_, i) => <line key={`r${i}`} x1={880} y1={520 + i * 70 + ((f * 2) % 70)} x2={930} y2={520 + i * 70 + ((f * 2) % 70)} />)}
        </g>
        <text x={120} y={480} fill={w} fontFamily="monospace" fontSize={34}>ALT 4800</text>
        <text x={800} y={480} fill={w} fontFamily="monospace" fontSize={34}>M 1.8</text>
      </svg>
    </AbsoluteFill>
  );
};
const Lapis2D: React.FC<{ f: number }> = ({ f }) => {
  const kokpit = antara(f, ls(9), wf(9, 2) - 7) || antara(f, ls(16), wf(17, 7));
  const kilat = petirAda(f) && duniaAt(f) === "luar" ? 1 - ((f - (PETIR_T.find((t) => f >= t && f < t + 10) ?? f)) / 10) : 0;
  return (
    <>
      {kokpit && <HudKokpit f={f} merah={f >= ls(16)} />}
      <Teks f={f} a={2} b={akhir(0) + 30} top={330} size={110} warna="#fff2d8" sub="kisah fiksi • sejarah alternatif">TAHUN 2047</Teks>
      <Teks f={f} a={wf(2, 2)} b={wf(2, 2) + 60} top={300} size={88} warna="#ff5050" gaya="hud">ULTIMATUM</Teks>
      <Teks f={f} a={wf(5, 0)} b={ls(6) + 6} top={300} size={66} warna="#ffd21a" gaya="hud">SELURUH GARUDA — TERBANG</Teks>
      <Teks f={f} a={wf(8, 8)} b={ls(9)} top={300} size={78} warna="#ff5050" gaya="hud">ENAM MENGEJAR</Teks>
      <Teks f={f} a={wf(13, 2)} b={wf(13, 4) - 2} top={330} size={110} warna="#e8eef8" sub="pesawat komando Aegis">AEGIS TITAN</Teks>
      <Teks f={f} a={ls(16) + 4} b={ls(17)} top={300} size={60} warna="#ff4a4a" gaya="hud">KEMBALI KE PANGKALAN</Teks>
      <Teks f={f} a={wf(17, 13)} b={ls(18) - 2} top={330} size={120} warna="#ffd21a">ADA RUMAH</Teks>
      <Teks f={f} a={wf(19, 0)} b={wf(19, 3)} top={300} size={80} warna="#4af0ff" gaya="hud">SEMUA MESIN MATI</Teks>
      {kilat > 0 && <AbsoluteFill style={{ background: "#e8f0ff", opacity: 0.55 * kilat }} />}
      {f >= PADAM && f < PADAM + 6 && <AbsoluteFill style={{ background: "#fff", opacity: 0.4 * (1 - (f - PADAM) / 6) }} />}
      {f >= MENYALA && f < MENYALA + 14 && <AbsoluteFill style={{ background: "#bff8ff", opacity: 0.7 * (1 - (f - MENYALA) / 14) }} />}
      {f >= DASAR_MULAI - 4 && f < DASAR_MULAI + 8 && <AbsoluteFill style={{ background: "#7ff4ff", opacity: 0.6 * (1 - Math.abs(f - DASAR_MULAI) / 8) }} />}
      {f >= HITAM && <AbsoluteFill style={{ background: "#000" }} />}
    </>
  );
};

export const PerangKhatulistiwa: React.FC<{ withAudio?: boolean; bersih?: boolean }> = ({ withAudio = true, bersih = false }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0a0e14" }}>
      {f < HITAM && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.05, far: 20000, position: [2, 1, 10] }} gl={{ antialias: false }}>
          <Adegan f={f} />
        </ThreeCanvas>
      )}
      {!bersih && <Lapis2D f={f} />}
      {!bersih && <Subtitle f={f} />}
      {!bersih && f < HITAM && <Watermark corner="tl" opacity={0.6} />}
      {withAudio && <Audio src={staticFile(PK_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const PK_PICKS = [10, 120, 230, 330, 450, 540, 600, 650, 710, 770, 820, 880, 940, 1000, 1090, 1150, 1200, 1270, 1350, 1420, 1530, 1600, 1660, 1730, 1790, 1860, 1930, 1990, 2060, 2110, 2160, 2215, 2270, 2330, 2350];
export const PratinjauPerangKhatulistiwa: React.FC = () => (
  <AbsoluteFill>
    {PK_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={PK_FRAMES} layout="none">
        <SeqGate i={i}><PerangKhatulistiwa withAudio={false} /></SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === PK_PICKS[i] ? <>{children}</> : null;
};
