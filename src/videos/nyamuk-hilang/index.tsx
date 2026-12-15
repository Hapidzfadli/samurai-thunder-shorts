/* ================================================================== */
/* "GIMANA KALO SEMUA NYAMUK HILANG DALAM 1 DETIK?" — Nyamuk Hilang v2*/
/* Format A: Komedi eskalasi + sains, 60,4 dtk @30 fps, 1080×1920.    */
/* Gaya Utama Tank Doormat + Dunia Ramai Modern + <Pemandangan>.      */
/* Tokoh default Hacker Gagal (drawRetro/RetroCard), kepala putih.    */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { DustBurst, ImpactBurst, ComicVfx, ScreenCallout, projectWorldToScreen } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";
import { RetroCard, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import type { Tangan } from "../../characters/drawRetro";
import { SUN_DIR, skyMat, useSkyEnv, smooth, clamp01, lerp, SubtitlePop, buildSubs, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { Bintang } from "../lele-sumur/dunia";
import {
  KampungModern,
  Pemandangan,
  RumahMinimalis,
  TongSampah,
  Pejalan,
  MotorLewat,
  AyamKeliling,
  type Kotak,
} from "../../kits/kampung-modern";
import TIMING from "./data/timing.json";
import AKSI from "./data/aksi.json";
import { KAMU, PEDAGANG, PEMANCING, ILMUWAN, WARGA_KAMPUNG } from "./cast";
import {
  KamarTidur,
  RaketNyamuk,
  Nyamuk3D,
  MonsterSerangga,
  KardusObatNyamuk,
  KolamIkan,
  RumpunBungaLiar,
  BurungBertengger,
  PapanDiegetik,
} from "./dunia";
import {
  L,
  camAt,
  diKamar,
  sedangTidur,
  nightAt,
  raketAt,
  kamuAt,
  pedagangAt,
  pemancingAt,
  ilmuwanAt,
  monsterAt,
  TOTAL,
  TEPUK_AT,
  SENGAT_AT,
  KAMAR_ORIGIN,
  JALAN_Z,
  RUMAH_HERO,
  TONG_AT,
  WARUNG_AT,
  PAPAN_DBD,
  PAPAN_DATA,
  PAPAN_LOWONG,
  KOLAM_AT,
  PAPAN_KOLAM,
  BURUNG_AT,
  BUNGA_AT,
} from "./kamera";

export const NH_FRAMES: number = TOTAL;
export const NH_AUDIO = "audio/nyamuk_hilang_master.mp3";
const FPS = 30;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const { ls } = L;

const SUBS = buildSubs(TIMING as Timing, [
  "nyamuk", "rusak", "musnah", "damai", "sedetik", "nyenyak", "raket", "sampah",
  "tutup", "dbd", "malaria", "tamat", "tujuh", "ratus", "ribu", "sepi", "jentik",
  "ikan", "katak", "burung", "kelelawar", "kelaparan", "nektar", "bunga", "untung",
  "ilmuwan", "tiga", "lima", "empat", "puluh", "kosong", "serangga", "perih",
  "korek", "monster", "musnahin", "biarin", "komentar",
]);

const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
type Gerak = [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number];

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

/** Guncangan kamera HANYA saat benturan: tepukan nyamuk (hook) & sengatan monster (baris 17) */
const shakeAt = (f: number): Vec3 => {
  let a = 0;
  for (const [t, k] of [[TEPUK_AT, 0.04], [SENGAT_AT, 0.085]] as [number, number][]) {
    const u = f - t;
    if (u >= 0 && u < 14) a = Math.max(a, (1 - u / 14) * k);
  }
  return [Math.sin(f * 2.2) * a, Math.cos(f * 2.8) * a, 0];
};

/** Area bersih dari pot/tiang/rumah bawaan KampungModern agar kamera wide & tracking bebas halangan,
 *  sementara <Warung> di [6.8, 0, -2.8] TETAP MUNCUL utuh di belakang spanduk! */
const KOSONG_KAMPUNG: Kotak[] = [
  [-10.5, 4.5, -10.5, 6.2], // Zona A (Rumah hero, papan, tong) + koridor depan
  [4.5, 10.5, 1.5, 6.2],    // Koridor depan warung (bebas tiang/pot depan kamera, Warung di z=-2.8 tetap muncul!)
  [11.0, 23.0, -8.5, 5.8],  // Zona C (Kolam ikan, burung, bunga liar)
];
const KOSONG_RUMPUT: Kotak[] = [
  [-56, -40, -10, 10], // Area interior KamarTidur (bersih total dari rumput!)
  [-12, 24, -10, 12.0], // Area halaman, jalan, warung, kolam
];
const POHON_ALAM = [
  { jenis: "kelapa" as const, at: [-12.5, 0, -9.5] as Vec3, scale: 1.05 },
  { jenis: "palem" as const, at: [2.8, 0, -10.2] as Vec3, scale: 1.0 },
  { jenis: "tropis" as const, at: [12.5, 0, -10.5] as Vec3, scale: 1.05 },
  { jenis: "stylized" as const, at: [22.5, 0, -7.5] as Vec3, scale: 1.1 },
  { jenis: "pisang" as const, at: [-9.2, 0, -2.5] as Vec3, scale: 1.0 },
  { jenis: "kelapa" as const, at: [23.8, 0, 2.0] as Vec3, scale: 1.0 },
];

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const kamar = diKamar(f);
  const tidur = sedangTidur(f);
  const night = nightAt(f);
  const sepi = smooth((f - ls(8)) / 24) * (1 - smooth((f - ls(13)) / 20));
  const tegang = smooth((f - ls(14)) / 24) * (1 - smooth((f - ls(19)) / 24));
  const layu = smooth((f - ls(12)) / 36);

  const stand = (
    base: RetroParams,
    st: Stance,
    moods: [number, Mood][],
    seed: number,
    gestures: Gerak[] = [],
    extra: Partial<RetroParams> = {},
    hits: [number, "nod" | "shake" | "tilt", number][] = []
  ) =>
    ({
      ...base,
      ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }),
      ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }),
      ...extra,
    }) as RetroParams;

  const kerja = (p: RetroParams, tokoh: string) => aksiAt(f, p, AKSI_BY[tokoh] ?? [], FPS);

  /* ---- tokoh utama ---- */
  const km = kamuAt(f);
  const kamuView = f >= ls(4) && f < ls(5) ? "sideR" : f >= ls(18) && f < ls(20) ? "sideR" : "front";
  const kamuMood: [number, Mood][] = [
    [0, "marah"],
    [ls(1), "senang"],
    [ls(3), "lega"],
    [ls(4), "bangga"],
    [ls(6), "senang"],
    [ls(13), "bangga"],
    [ls(14), "bingung"],
    [ls(16), "takut"],
    [ls(17), "takut"],
    [ls(18), "kaget"],
    [ls(19), "takut"],
    [ls(20), "nyengir"],
  ];

  // Ekspresi tidur nyenyak (baris 3: mata tertutup rapat + senyum damai) vs terganggu nyamuk (awal baris 0: merem kesal)
  const tidurExtra: Partial<RetroParams> = tidur
    ? f >= ls(3)
      ? { lidL: 1, lidR: 1, mouth: { open: 0.04, smile: 0.65, smirk: 0, teeth: 0 }, headTilt: 4 }
      : { lidL: 0.88, lidR: 0.88, mouth: { open: 0.14, smile: -0.5, smirk: 0, teeth: 0.3 }, headTilt: -3 }
    : {};

  const kamuA = kerja(
    stand(
      { ...KAMU, view: tidur ? "front" : kamuView } as RetroParams,
      f >= ls(16) && f < ls(19) ? "tegang" : f >= ls(4) && f < ls(8) ? "senang" : "tegak",
      kamuMood,
      3,
      [
        [ls(6) + 12, "cheer", 0.85],
        [ls(13) + 12, "emph", 0.9],
        [ls(20) + 8, "tunjuk", 1.0],
      ],
      {
        ...tanganAt(f, [
          [ls(13), ls(14), "jempol", "R"],
          [ls(20), TOTAL, "tunjuk", "LR"],
        ]),
        ...(f >= ls(16) && f < ls(18) ? { lookY: 1, sweat: true } : {}),
        ...(f >= ls(20) ? { look: 0 } : {}),
        ...tidurExtra,
      },
      [[ls(14) + 14, "tilt", 1]]
    ),
    "kamu"
  );

  const pd = pedagangAt(f);
  const pdA = stand(
    { ...PEDAGANG, view: "front" } as RetroParams,
    f >= ls(19) ? "senang" : "santai",
    [[0, "sedih"], [ls(5), "sedih"], [ls(19), "tertawa"]],
    11,
    [[ls(5) + 12, "shrug", 1.0], [ls(19) + 10, "cheer", 0.7]]
  );

  const pm = pemancingAt(f);
  const pmA = stand(
    { ...PEMANCING, view: "front" } as RetroParams,
    "duduk",
    [[0, "bingung"], [ls(9), "sedih"]],
    17,
    [[ls(9) + 12, "shrug", 1.0]]
  );

  const il = ilmuwanAt(f);
  const ilA = kerja(
    stand(
      { ...ILMUWAN, view: "sideL" } as RetroParams,
      "tegak",
      [[0, "datar"], [ls(15), "marah"], [ls(16), "curiga"]],
      23,
      [[ls(14) + 12, "emph", 0.9]],
      tanganAt(f, [[ls(15), ls(17), "tunjuk", "L"]])
    ),
    "ilmuwan"
  );

  const raket = raketAt(f);
  const fogHex = night > 0.5 ? "#1b2844" : tegang > 0.4 ? "#8e7b8a" : sepi > 0.4 ? "#9fb3bc" : "#d9c9b2";

  const grade = useMemo(
    () => ({
      shadows: night > 0.4 ? "#1c2c52" : tegang > 0.4 ? "#4a2a44" : sepi > 0.4 ? "#364652" : "#3a3028",
      highlights: night > 0.4 ? "#ffe2b0" : tegang > 0.4 ? "#f4b8c8" : sepi > 0.4 ? "#d4e2ea" : "#ffe6bc",
      amount: 0.24 + night * 0.14 + tegang * 0.14 + sepi * 0.12,
    }),
    [night, sepi, tegang]
  );

  const sunColor = night > 0.5 ? "#8fb0e8" : tegang > 0.4 ? "#f6a56e" : "#ffd28a";
  const sunInt = (night > 0.5 ? 0.5 : 2.35) * (1 - sepi * 0.28);

  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[fogHex, kamar ? 0.004 : 0.008 + sepi * 0.004]} />

      {/* Langit & awan golden hour / malam berbintang */}
      <mesh material={sky} scale={[-1, 1, 1]}>
        <sphereGeometry args={[420, 24, 16]} />
      </mesh>
      <LangitBiru strength={1 - night} />
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={night} f={f} />
      {night > 0.15 && <Bintang opacity={night} at={[cam.pos[0], 0, cam.pos[2]]} />}

      {/* Cahaya golden hour bergaya GI */}
      <directionalLight
        position={[SUN_DIR[0] * 45, Math.max(12, SUN_DIR[1] * 45), SUN_DIR[2] * 45]}
        intensity={sunInt}
        color={sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-28}
        shadow-camera-right={32}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={2}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-radius={4}
      />
      <hemisphereLight args={[night > 0.5 ? "#3a5078" : "#9cc4e8", night > 0.5 ? "#3a3028" : "#a88a5c", night > 0.5 ? 0.72 : 0.95]} />

      {/* Interior Kamar Tidur Dalam Rumah (baris 0 & baris 3 — bukan tidur di luar rumah!) */}
      <KamarTidur position={KAMAR_ORIGIN} f={f} selimutTutup={tidur} />

      {/* Dunia Ramai & Modern + Pemandangan Alam Wajib */}
      <Pemandangan f={f} datar={60} kosong={KOSONG_RUMPUT} pohon={POHON_ALAM} rumput={2800} />
      <KampungModern
        f={f}
        jalanZ={JALAN_Z}
        kosong={KOSONG_KAMPUNG}
        warung={WARUNG_AT}
        spanduk={[
          { teks: "OBAT NYAMUK 99% OFF", sub: f >= ls(19) ? "BUKA LAGI • STOK PENUH!" : "TUTUP TOTAL", at: [6.7, 0, 0.55], rotY: 0 },
        ]}
      />

      {/* Zona A: Rumah hero + Tong Sampah running gag (TIDAK ADA lagi kasur di luar rumah!) */}
      <RumahMinimalis position={RUMAH_HERO} rotY={0} cat="#f2ece0" aksen="#9a6438" lantai={2} nomor="05" f={f} detail />
      <TongSampah position={TONG_AT} warna="#2f7ad8" />
      {raket.ada && <RaketNyamuk position={raket.at} rotation={raket.rot} daun={raket.daun} />}

      {/* Zona B: Kardus obat nyamuk + Papan DBD & Papan Data Ilmuwan & Papan Lowongan */}
      <KardusObatNyamuk position={[4.5, 0, -1.2]} />
      {f < ls(14) && (
        <PapanDiegetik
          position={PAPAN_DBD}
          judul="DBD & MALARIA"
          sub={f >= ls(6) ? "KASUS: 0 • 700.000 SELAMAT" : "POS KESEHATAN RT 05"}
          aksen="#248a4e"
        />
      )}
      {f >= ls(14) && f < ls(16) && (
        <PapanDiegetik
          position={PAPAN_DATA}
          judul="3.500 JENIS"
          sub="YANG BERBAHAYA CUMA 40"
          aksen="#245ea8"
        />
      )}
      {f >= ls(16) && (
        <PapanDiegetik
          position={PAPAN_LOWONG}
          judul="LOWONGAN ALAM"
          sub="PENGHISAP DARAH: TERISI!"
          bg="#fff2d0"
          aksen="#c83228"
        />
      )}

      {/* Zona C: Kolam ikan + Papan Kantin Ikan + Burung & Kelelawar + Bunga liar */}
      <KolamIkan position={KOLAM_AT} f={f} sepi={f >= ls(8)} />
      <PapanDiegetik
        position={PAPAN_KOLAM}
        judul="KANTIN IKAN"
        sub="STOK JENTIK HABIS"
        bg="#edf6fa"
        aksen="#1d6a8a"
      />
      <BurungBertengger position={BURUNG_AT} f={f} />
      <RumpunBungaLiar position={BUNGA_AT} f={f} layu={layu} />

      {/* Nyamuk 3D di dalam kamar tidur (hook baris 0) & nyamuk jantan nektar (baris 11) */}
      {f < ls(1) && (
        <>
          <Nyamuk3D position={[KAMAR_ORIGIN[0] - 0.75 + Math.sin(f * 0.4) * 0.25, 1.38, -0.85]} f={f} seed={1} scale={1.45} />
          <Nyamuk3D position={[KAMAR_ORIGIN[0] + 0.15 + Math.cos(f * 0.35) * 0.28, 1.55, -0.65]} f={f} seed={2} scale={1.2} />
          <Nyamuk3D position={[KAMAR_ORIGIN[0] + 0.95, 1.48, -0.3]} f={f} seed={3} scale={1.35} />
        </>
      )}
      {f >= ls(1) && f < ls(2) + 8 && (
        <>
          <Nyamuk3D position={[-4.35, 1.52, -0.35]} f={f} seed={4} scale={1.4} />
          <Nyamuk3D position={[-5.35, 1.72, -0.45]} f={f} seed={5} scale={1.15} />
        </>
      )}
      {f >= ls(11) && f < ls(12) + 6 && (
        <Nyamuk3D position={[BUNGA_AT[0] - 0.05, 0.92, BUNGA_AT[2] - 0.1]} f={f} seed={9} scale={1.9} jantan />
      )}

      {/* MONSTER SERANGGA RAKSASA (4-5 meter! Muncul turun di baris 16 → menukik baris 17 → mengintai 18 → kejar 19 → ending 20) */}
      {[0, 1, 2].map((i) => {
        const m = monsterAt(f, i);
        return m.ada ? <MonsterSerangga key={i} position={m.at} rotY={m.rotY} f={f} seed={i * 3} scale={m.scale} /> : null;
      })}

      {/* Latar Hidup: Pejalan (di jalur belakang/seberang agar tak pernah menghalangi kamera!), Motor lewat, Ayam */}
      <Pejalan f={f} j={{ who: WARGA_KAMPUNG[0], dari: [-14, 0, -4.2], ke: [10, 0, -4.2], mulai: 0, durasi: 290, seed: 1 }} />
      <Pejalan f={f} j={{ who: WARGA_KAMPUNG[1], dari: [16, 0, JALAN_Z + 5.8], ke: [-10, 0, JALAN_Z + 5.8], mulai: 40, durasi: 280, seed: 2 }} />
      <MotorLewat f={f} z={JALAN_Z + 0.6} x0={-22} x1={26} mulai={25} durasi={110} jeda={180} warna="#d8342a" pengendara={WARGA_KAMPUNG[2]} sisi={1} />
      <MotorLewat f={f} z={JALAN_Z - 0.9} x0={26} x1={-22} mulai={110} durasi={120} jeda={210} warna="#2868b8" pengendara={WARGA_KAMPUNG[3]} sisi={-1} />
      <AyamKeliling f={f} h={{ jenis: "ayam", warna: "#c8682a" }} pusat={[-8.4, 0, 1.2]} r={1.8} />

      {/* Tokoh Utama: BERBARING TIDUR di atas kasur (kepala di bantal kiri, badan tertutup selimut biru!) */}
      {km.ada &&
        (tidur ? (
          <group position={[KAMAR_ORIGIN[0] + 0.22, 1.12, -1.16]} rotation={[-0.12, 0, 0]}>
            <RetroCard
              p={kamuA.p}
              position={[0, 0, 0]}
              height={1.68}
              card={{ ...CARD_PBR, faceCam: false, yaw: 0, roll: Math.PI / 2, contactShadow: false, tint: "#fff5e4" }}
            />
          </group>
        ) : (
          <RetroCard p={kamuA.p} props={kamuA.props} position={[km.at[0], km.at[1] + 0.04, km.at[2]]} height={1.72} card={CARD_PBR} />
        ))}
      {pd.ada && <RetroCard p={pdA} position={[pd.at[0], pd.at[1] + 0.04, pd.at[2]]} height={1.7} card={CARD_PBR} />}
      {pm.ada && <RetroCard p={pmA} position={[pm.at[0], pm.at[1] + 0.08, pm.at[2]]} height={1.7} card={CARD_PBR} />}
      {il.ada && <RetroCard p={ilA.p} props={ilA.props} position={[il.at[0], il.at[1] + 0.04, il.at[2]]} height={1.68} card={CARD_PBR} />}

      {/* Efek Fisik & Komik */}
      {f >= TEPUK_AT && f < TEPUK_AT + 16 && (
        <ImpactBurst origin={[KAMAR_ORIGIN[0] + 0.95, 1.48, -0.3]} progress={clamp01((f - TEPUK_AT) / 14)} color="#ffe866" scale={0.75} />
      )}
      {f >= ls(1) + 4 && f < ls(2) && (
        <DustBurst origin={[-4.8, 1.45, -0.5]} progress={clamp01((f - ls(1) - 4) / 24)} color="#fff0b8" count={18} />
      )}
      {f >= SENGAT_AT && f < SENGAT_AT + 18 && (
        <ImpactBurst origin={[1.1, 1.65, 1.0]} progress={clamp01((f - SENGAT_AT) / 16)} color="#ff4a32" scale={1.15} />
      )}
      {f >= ls(19) && f < ls(20) && (
        <DustBurst origin={[km.at[0] - 0.45, 0.12, km.at[2]]} progress={((f - ls(19)) % 14) / 14} color="#d8c8a8" count={12} />
      )}
      {f >= ls(3) && f < ls(4) && <ComicVfx kind="sparkle" position={[KAMAR_ORIGIN[0] - 0.95, 1.52, -1.0]} progress={clamp01((f - ls(3)) / 18)} size={0.55} />}
      {f >= ls(14) + 12 && f < ls(15) && <ComicVfx kind="question" position={[0.7, 2.05, 1.1]} progress={clamp01((f - ls(14) - 12) / 14)} size={0.5} />}
      {f >= SENGAT_AT && f < ls(18) && <ComicVfx kind="anger" position={[0.7, 2.08, 1.1]} progress={clamp01((f - SENGAT_AT) / 12)} size={0.55} />}

      <CinePost
        look={{
          exposure: 1.08 - night * 0.1,
          env: 0.52 * (1 - night * 0.55),
          envMap: env,
          ao: 1.45,
          aoRadius: 1.0,
          bloom: 0.22 + night * 0.25,
          dof: { focus: cam.look, range: 14, blur: 1.2 },
          vignette: { offset: 0.32, darkness: 0.34 + night * 0.12 + tegang * 0.08 },
          grade,
        }}
      />
    </>
  );
};

/* ---------------------------------------------------------------- lapisan 2D: balon kata + penutup debat */
const Balon: React.FC<{ f: number; t0: number; t1: number; at: Vec3; teks: string; warna?: string; dy?: number }> = ({
  f, t0, t1, at, teks, warna = "#ffffff", dy = -50,
}) => {
  if (f < t0 || f >= t1) return null;
  const cam = camAt(f);
  const pr = projectWorldToScreen(at, { pos: cam.pos, look: cam.look, fov: cam.fov }, 1080, 1920);
  if (!pr.visible) return null;
  const p = clamp01((f - t0) / 7);
  const out = clamp01((t1 - f) / 5);
  const s = (p < 0.6 ? lerp(0.5, 1.12, p / 0.6) : lerp(1.12, 1, (p - 0.6) / 0.4)) * out;
  const x = Math.max(260, Math.min(820, pr.x));
  const y = Math.max(300, Math.min(1150, pr.y + dy));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) scale(${s})` }}>
      <div
        style={{
          background: warna,
          border: "7px solid #22160f",
          borderRadius: 36,
          padding: "18px 34px",
          fontFamily: "PoppinsXB, Arial Black, sans-serif",
          fontSize: 60,
          color: "#22160f",
          whiteSpace: "nowrap",
          boxShadow: "0 8px 0 rgba(0,0,0,0.25)",
        }}
      >
        {teks}
      </div>
    </div>
  );
};

const Callout2D: React.FC<{ f: number }> = ({ f }) => {
  const cam = camAt(f);
  const c = { pos: cam.pos, look: cam.look, fov: cam.fov };
  const p = (t: number) => clamp01((f - t) / 10);
  return (
    <>
      <Balon f={f} t0={TEPUK_AT - 2} t1={ls(1)} at={[KAMAR_ORIGIN[0] + 0.9, 1.85, -0.3]} teks="PLAK!!" warna="#ffe14a" />
      <Balon f={f} t0={ls(3) + 12} t1={ls(4)} at={[KAMAR_ORIGIN[0] - 0.95, 1.45, -1.1]} teks="Zzz… nikmat!" warna="#d8f0ff" />
      <Balon f={f} t0={SENGAT_AT - 1} t1={ls(18)} at={[0.7, 2.1, 1.1]} teks="ADUH PERIH!!" warna="#ff6b57" />
      {f >= ls(7) && f < ls(8) && (
        <div
          style={{
            position: "absolute",
            top: 250,
            left: 60,
            right: 60,
            textAlign: "center",
            fontFamily: "PoppinsXB, Arial Black, sans-serif",
            opacity: p(ls(7)),
          }}
        >
          <div style={{ display: "inline-block", background: "#1f9d55", border: "7px solid #162418", borderRadius: 24, padding: "14px 32px", fontSize: 56, color: "#fff" }}>
            +700.000 NYAWA / TAHUN
          </div>
        </div>
      )}
      {f >= ls(11) && f < ls(12) && (
        <ScreenCallout worldPos={[BUNGA_AT[0], 0.9, BUNGA_AT[2]]} cam={c} label="NYAMUK JANTAN" sublabel="minum nektar, bukan darah" progress={p(ls(11))} offset={[-40, -340]} color="#ffd21a" />
      )}
      {f >= ls(20) && (
        <div
          style={{
            position: "absolute",
            top: 260,
            left: 50,
            right: 50,
            display: "flex",
            justifyContent: "space-between",
            gap: 24,
            fontFamily: "PoppinsXB, Arial Black, sans-serif",
            opacity: p(ls(20)),
          }}
        >
          <div style={{ flex: 1, textAlign: "center", background: "#e03e2d", color: "#fff", border: "7px solid #22160f", borderRadius: 24, padding: "18px 12px", fontSize: 44 }}>
            TIM MUSNAHIN
          </div>
          <div style={{ flex: 1, textAlign: "center", background: "#2a9d5c", color: "#fff", border: "7px solid #22160f", borderRadius: 24, padding: "18px 12px", fontSize: 44 }}>
            TIM BIARIN
          </div>
        </div>
      )}
    </>
  );
};

export const NyamukHilang: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#162038" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 52, near: 0.03, far: 900, position: [-47.35, 2.02, 2.38] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Callout2D f={f} />
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(NH_AUDIO)} />}
    </AbsoluteFill>
  );
};

export const NH_PICKS = [
  2, 30, 120, 275, 355, 425, 515, 690, 845,
  940, 1105, 1190, 1345, 1455, 1490, 1550, 1645, 1740,
];
export const PratinjauNyamukHilang: React.FC = () => (
  <AbsoluteFill>
    {NH_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={NH_FRAMES} layout="none">
        <SeqGate i={i}>
          <NyamukHilang withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === NH_PICKS[i] ? <>{children}</> : null;
};
