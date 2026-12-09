/* ================================================================== */
/* "SUMUR LILIN" — narasi pengguna (public/audio/sumur_lilin_vo.mp3,   */
/* 99 dtk). Satu dunia kampung (dimas-genteng/dunia) + sumur di tepi   */
/* kampung (x −36, z −6,5) yang bisa dilihat utuh atau POTONGAN        */
/* melintang (cutaway) supaya lilin, Raka & lapisan CO₂ terlihat.       */
/* Tokoh = sprite 2D buatan pengguna (Raka, Pak Karso); selama sprite  */
/* baru belum ada dipakai sprite pengganti (Dimas, Pak RT).            */
/* Linimasa = frame 30 fps yang dikunci ke kata VO (data/timing.json). */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import { CinePost } from "../uji-acuan/cinepost";
import { SUN_DIR, SubtitlePop, buildSubs, canvasTex, fontFamily, lerp, rnd, skyMat, smooth, spline, useSkyEnv, type Timing } from "../uji-acuan/kit";
import { Kampung } from "../dimas-genteng/dunia";
import { Kepulan } from "../dimas-genteng/efek";
import { SEMUA_SPRITE, Sprite, useMuatSprite, type Gerak, type NamaSprite } from "../dimas-genteng/sprite";
import { KartuHewan } from "../uji-acuan/hewan2d";
import { RetroCard } from "../../characters/CharacterCard";
import { retroJoints, type RetroParams } from "../../characters/drawRetro";
import { retroDari } from "./pemeran";
import { AIR_Y, DALAM, KATROL_Y, Kodok, LapisanCO2, Lilin, Papan, Sumur, TINGGI_BIBIR, type KeadaanApi } from "./sumur";
import TIMING from "./data/timing.json";

const T = TIMING as Timing;
export const SUMUR_LILIN_FRAMES: number = T.total;

/* ---------------------------------------------------------------- dunia: pusat sumur & konversi lokal → dunia */
const S: Vec3 = [-36, 0, -6.5];
const w = (x: number, y: number, z: number): Vec3 => [S[0] + x, S[1] + y, S[2] + z];
const PARIT = { x0: S[0] - 5, x1: S[0] + 5, z0: S[2] - 9, z1: S[2] };
const KOSONG = [{ x: S[0], z: S[2], r: 3.2 }, { x: S[0], z: S[2] - 4, r: 5.5 }, { x: S[0], z: S[2] - 8.5, r: 4 }];

/* ---------------------------------------------------------------- momen (frame = kata VO, 30 fps) */
const M = {
  kampung: 6, sumur0: 68, sebatang: 94, turun2: 112, dulu: 131, potongAwal: 108,
  kembali: 185, menyala1: 214,
  padamAturan: 245, ditutup: 276, tigaHari: 287,
  raka: 353, tertawa: 412, sumurKok: 449,
  pagi: 507, menurunkan: 543,
  m2: 598, m4: 658, miring: 692, m6: 730, mengecil: 767, m7: 826, padam: 848,
  karso: 863, menutup: 905, papan: 932,
  tapi: 1001, menganggur: 1056, uang: 1118,
  sore: 1143, pulang: 1178, membuka: 1205,
  udara: 1257, terlaluDiam: 1321,
  dasar: 1361, kodok: 1399,
  rakaTurun: 1468, satuM: 1486, duaM: 1514,
  kepala: 1546, nafas: 1586,
  dariAtas: 1626, lilinTurun: 1663, wajah: 1709,
  lilinItu: 1724, padamHidung: 1748,
  yang: 1816, setan: 1864, karbon: 1894, berat: 1968, menumpuk: 2006, air: 2046, memadamkan: 2085, api: 2104, peringatan: 2146,
  ditarik: 2187, terbatuk: 2216,
  berkata: 2250, ritual: 2324, mati: 2394, kamu: 2422,
  tigaHariKemudian: 2453, menurunkanRaka: 2511,
  r2: 2556, r5: 2594, r7: 2685, kembaliMengecil: 2716,
  ternyata: 2755, sudahTurun: 2813, selesai: 2890,
};
const potongDi = (f: number) => (f >= M.potongAwal && f < 237) || (f >= M.m2 - 30 && f < M.karso + 40) || (f >= M.udara && f < M.ditarik + 22) || f >= M.menurunkanRaka + 12;

/* ---------------------------------------------------------------- sprite: nama baru + pengganti sementara */
const ADA = new Set(SEMUA_SPRITE);
/** Pengganti sementara dari lembar yang sudah ada (Dimas → Raka, Pak RT → Karso) sampai lembar Gemini baru dipasang.
 *  string = lembar sejenis (frame sama); [lembar, frame per indeks 1..8] = pose pinjaman yang paling mirip. */
const GANTI: Record<string, string | [string, number[]]> = {
  raka_turunkan_lilin: ["raka_putar", [3, 3, 3, 3, 3, 3, 3, 3]], // belum ada lembar: tampak samping
  raka_bingung: ["raka_putar", [2, 2, 2, 2, 2, 2, 2, 2]],
};
/** lembar bertali: geser x tali di gambar terhadap titik kaki (m) per frame & tinggi genggaman teratas (m) */
const TALI_SPRITE: Record<string, { dx: number[]; atas: number }> = {
  raka_turun_tali: { dx: [0.015, 0.071, 0.068, 0.042, 0.043, -0.083, -0.071, -0.086], atas: 1.48 },
  raka_lemas: { dx: [0.005, 0.006, -0.001, -0.001, -0.013, 0.022, 0.028, -0.003], atas: 1.47 },
  raka_ditarik: { dx: [-0.187, -0.149, -0.172, -0.203, -0.192, -0.182, -0.148, -0.114], atas: 1.29 },
  karso_naik_tali: { dx: [-0.024, 0.155, 0.16, -0.088, 0.116, -0.098, -0.128, -0.09], atas: 1.5 },
};
const taliSprite = (n: string) => { const m = /^(.*?)(\d)$/.exec(n); const t = m ? TALI_SPRITE[m[1]] : undefined; return t && m ? { dx: t.dx[+m[2] - 1], atas: t.atas } : { dx: 0, atas: 1.45 }; };
/** nama sprite frame ke-i (1..8); bila lembar baru belum ada, pakai pengganti */
const sp = (awalan: string, i: number): NamaSprite => {
  const k = Math.max(1, Math.min(8, Math.round(i)));
  if (ADA.has(`${awalan}${k}`)) return `${awalan}${k}` as NamaSprite;
  const g = GANTI[awalan] ?? "dimas_putar";
  if (Array.isArray(g)) return `${g[0]}${g[1][k - 1]}` as NamaSprite;
  if (g.endsWith("_putar") && !awalan.endsWith("_putar")) return `${g}1` as NamaSprite;
  return `${g}${ADA.has(`${g}${k}`) ? k : 1}` as NamaSprite;
};
const ulang = (awalan: string, f: number, fps = 10, a = 1, b = 8) => sp(awalan, a + (Math.floor((Math.max(0, f) / 30) * fps) % (b - a + 1)));
const sekali = (awalan: string, f0: number, f: number, fps = 10, a = 1, b = 8) => sp(awalan, Math.min(b, a + Math.max(0, Math.floor(((f - f0) / 30) * fps))));

/** aj = arah jalan sebenarnya (dipakai versi kartu 2D; sprite depan/belakang tidak butuh) */
type Tokoh = { n: NamaSprite; p: Vec3; arah?: number; aj?: number; g?: Gerak; bayangan?: boolean } | null;
const lerpV = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** jalan antar titik [frame, x, z] (lokal) — posisi + arah gerak */
const jalan = (keys: [number, number, number][], f: number) => {
  if (f <= keys[0][0]) return { p: w(keys[0][1], 0.02, keys[0][2]), arah: Math.atan2(keys[1][1] - keys[0][1], keys[1][2] - keys[0][2]), gerak: false };
  for (let i = 1; i < keys.length; i++) {
    const [f0, x0, z0] = keys[i - 1], [f1, x1, z1] = keys[i];
    if (f <= f1) { const t = smooth((f - f0) / Math.max(1, f1 - f0)); return { p: w(lerp(x0, x1, t), 0.02, lerp(z0, z1, t)), arah: Math.atan2(x1 - x0, z1 - z0), gerak: true }; }
  }
  const a = keys[keys.length - 2], b = keys[keys.length - 1];
  return { p: w(b[1], 0.02, b[2]), arah: Math.atan2(b[1] - a[1], b[2] - a[2]), gerak: false };
};

/* ---------------------------------------------------------------- posisi tetap (lokal) */
const kakiKarsoNaik = (f: number) => keyLerp([[M.ternyata, -7.3], [M.selesai, -6.0], [T.total, -5.0]], f);
const KARSO_SUMUR: [number, number] = [-1.25, -0.15];
const RAKA_TONTON: [number, number] = [1.75, -0.85];
const KE_KANAN = Math.PI / 2; // arah gerak +x (sprite samping menghadap kanan)

/* ---------------------------------------------------------------- tali utama & lilin: kedalaman ujung tali (y lokal) */
const lilinY = (f: number): number | null => {
  if (f < M.raka) {
    // hook: lilin turun dari bibir ke −2,2 lalu naik kembali menyala; aturan: padam di bibir
    if (f < 100) return TINGGI_BIBIR + 0.4 - smooth(f / 100) * 0.2;
    if (f < 151) return lerp(TINGGI_BIBIR + 0.2, -2.25, smooth((f - 100) / 51));
    if (f < 228) return lerp(-2.25, TINGGI_BIBIR + 0.45, smooth((f - 151) / 74));
    return TINGGI_BIBIR + 0.45;
  }
  if (f >= M.pagi && f < M.karso + 40) {
    // uji pagi: 2 m, 4 m, 6 m, 7 m → padam → ditarik cepat
    const K: [number, number][] = [[M.pagi + 10, TINGGI_BIBIR + 0.4], [M.menurunkan + 12, TINGGI_BIBIR + 0.1], [M.m2, -2], [M.m4, -4], [M.m6, -6], [M.m7, -7], [M.karso, -7], [M.karso + 40, -2]];
    return keyLerp(K, f);
  }
  if (f >= M.dariAtas - 10 && f < M.ditarik) return keyLerp([[M.dariAtas - 10, TINGGI_BIBIR + 0.3], [M.wajah, -1.02], [M.ditarik, -1.02]], f);
  if (f >= M.yang && f < M.ditarik) return null;
  if (f >= M.tigaHariKemudian + 20 && f < M.ternyata + 60) {
    const K: [number, number][] = [[M.tigaHariKemudian + 20, TINGGI_BIBIR + 0.35], [M.menurunkanRaka + 10, TINGGI_BIBIR + 0.1], [M.r2, -2], [M.r5, -5], [M.r7, -7], [M.ternyata + 60, -7.05]];
    return keyLerp(K, f);
  }
  return null;
};
function keyLerp(K: [number, number][], f: number) {
  if (f <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (f <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((f - K[i - 1][0]) / Math.max(1, K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}
/** posisi x lilin: di samping wajah Raka saat ia di dalam sumur */
const lilinX = (f: number) => (f >= M.dariAtas - 10 && f < M.ditarik ? 0.36 : 0.11);
const apiAt = (f: number): KeadaanApi => {
  if (f < M.raka) {
    if (f < M.padamAturan) return { nyala: 1 };
    return { nyala: 0, asap: (f - M.padamAturan) / 40 };
  }
  if (f < M.karso + 40) {
    const miring = smooth((f - M.miring) / 20) * 0.38;
    const kecil = 1 - smooth((f - M.mengecil) / 28) * 0.72;
    const mati = smooth((f - M.m7) / 18);
    if (f >= M.m7 + 18) return { nyala: 0, asap: (f - M.m7 - 18) / 40 };
    return { nyala: kecil * (1 - mati * 0.85), miring };
  }
  if (f < M.yang) {
    if (f >= M.padamHidung + 6) return { nyala: 0, asap: (f - M.padamHidung - 6) / 45 };
    return { nyala: 1 - smooth((f - M.padamHidung + 6) / 12) * 0.85, miring: smooth((f - M.wajah) / 10) * 0.2 };
  }
  if (f >= M.tigaHariKemudian) {
    return { nyala: 1 - smooth((f - M.kembaliMengecil + 10) / 30) * 0.62, miring: smooth((f - M.r7) / 20) * 0.3 };
  }
  return { nyala: 1 };
};

/* ---------------------------------------------------------------- RAKA */
const RAKA_TALI_X = 0.0;
/** tinggi genggaman tangan di atas telapak (m) untuk kartu Retro yang menggantung di tali */
const tanganTali = (h: { p: RetroParams; h: number } | { hewan: unknown } | null) => {
  if (!h || !("p" in h)) return 1.6;
  const j = retroJoints(h.p);
  const y = Math.min(j.hand[0][1], j.hand[1][1]);
  return h.h * (0.975 - y / 1000);
};
const TALI2_X = -0.42; // tali kedua (sumur.tsx)
const kakiRaka = (f: number) => keyLerp([[M.rakaTurun, TINGGI_BIBIR - 0.2], [M.satuM, -1.0], [M.duaM, -2.0], [M.kepala + 10, -2.25], [M.dariAtas, -2.55], [M.ditarik, -2.6], [M.ditarik + 26, TINGGI_BIBIR + 0.1]], f);
const rakaAt = (f: number): Tokoh => {
  if (f < M.raka) return null;
  if (f < M.tertawa) { const j = jalan([[M.raka, 3.4, 6.2], [M.tertawa - 4, RAKA_TONTON[0], RAKA_TONTON[1]]], f); return { n: j.gerak ? ulang("raka_jalan_depan", f, 10) : sp("raka_putar", 1), p: j.p, aj: j.gerak ? j.arah : undefined, g: { bob: 0.02 } }; }
  if (f < M.pagi) return { n: ulang("raka_tertawa", f, 9), p: w(RAKA_TONTON[0], 0.02, RAKA_TONTON[1]), arah: -KE_KANAN };
  if (f < M.tapi) return { n: sp("raka_putar", f > M.menutup ? 2 : 1), p: w(RAKA_TONTON[0] + 0.3, 0.02, RAKA_TONTON[1] - 0.2), g: { napas: 1.2 } };
  if (f < M.sore) return { n: ulang("raka_bingung", f, 6), p: w(1.55, 0.02, -0.75), arah: -KE_KANAN, g: { napas: 1.4 } };
  if (f < M.membuka - 30) return { n: sp("raka_putar", 1), p: w(1.55, 0.02, -0.75) };
  if (f < M.membuka) { const j = jalan([[M.membuka - 30, 1.55, -0.75], [M.membuka - 4, 1.2, -0.25]], f); return { n: ulang("raka_jalan", f, 10), p: j.p, arah: -KE_KANAN }; }
  if (f < M.rakaTurun) return { n: sekali("raka_buka_papan", M.membuka, f, 6), p: w(1.2, 0.02, -0.25), arah: -KE_KANAN };
  if (f < M.ditarik + 26) {
    const n = f < M.kepala ? ulang("raka_turun_tali", f, 7) : f < M.ditarik ? ulang("raka_lemas", f, 4) : ulang("raka_ditarik", f, 6);
    return { n, p: w(RAKA_TALI_X - taliSprite(n).dx, kakiRaka(f), 0.02), bayangan: false, g: f >= M.kepala && f < M.ditarik ? { goyang: 0.4 } : undefined };
  }
  if (f < M.tigaHariKemudian) return { n: ulang("raka_batuk", f, 8), p: w(1.35, 0.02, -0.7), arah: -KE_KANAN };
  if (f < M.ternyata + 20) return { n: ulang("raka_turunkan_lilin", f, 3, 1, 8), p: w(-0.95, 0.02, -0.15), arah: KE_KANAN };
  // ending: berdiri, menoleh ke sandal Pak Karso
  return { n: sp("raka_putar", f > M.sudahTurun ? 8 : 1), p: w(-0.6, 0.02, -0.95), g: { napas: 1.6 } };
};

/* ---------------------------------------------------------------- PAK KARSO */
const karsoAt = (f: number): Tokoh => {
  const di = w(KARSO_SUMUR[0], 0.02, KARSO_SUMUR[1]);
  if (f < M.raka) return { n: f < 228 ? ulang("karso_turunkan_lilin", f, 4, 2, 8) : sp("karso_putar", 2), p: di, arah: KE_KANAN };
  if (f < M.pagi) return { n: sp("karso_putar", 2), p: di, g: { napas: 1 } };
  if (f < M.karso + 30) return { n: ulang("karso_turunkan_lilin", f, f < M.m2 ? 4 : 2, 2, 8), p: di, arah: KE_KANAN };
  if (f < M.tapi) return { n: sekali("karso_tutup_papan", M.menutup - 6, f, 7), p: di, arah: KE_KANAN };
  if (f < M.sore) return { n: sp("karso_putar", 3), p: w(-1.6, 0.02, -0.6), g: { napas: 1 } };
  if (f < M.membuka) { const j = jalan([[M.sore, -1.6, -0.6], [M.pulang, -2.4, 1.2], [M.membuka, -5.2, 5.8]], f); return { n: ulang("karso_jalan_belakang", f, 8), p: j.p, aj: j.arah, g: { bob: 0.015 } }; }
  if (f < M.dariAtas - 30) return null;
  if (f < M.ditarik) return { n: ulang("karso_turunkan_lilin", f, 3, 2, 8), p: di, arah: KE_KANAN };
  if (f < M.berkata) return { n: ulang("karso_tarik_tali", f, 10), p: w(-1.45, 0.02, -0.35), arah: KE_KANAN };
  if (f < M.tigaHariKemudian) return { n: ulang("karso_bicara", f, 5), p: w(-0.85, 0.02, -0.8), arah: KE_KANAN, g: { napas: 1 } };
  if (f < M.ternyata) return null; // tiga hari kemudian: Pak Karso tidak tampak (tali kedua sudah terpasang)
  // TERNYATA: Pak Karso sudah turun lebih dulu — ia memanjat naik di tali kedua
  const n = ulang("karso_naik_tali", f, 5);
  const kaki = kakiKarsoNaik(f);
  return { n, p: w(TALI2_X - taliSprite(n).dx, kaki, 0.1), bayangan: false };
};

/* ---------------------------------------------------------------- warga pembuka: kampung hidup (tampak depan setengah atas) */
const wargaAt = (f: number): Tokoh[] => {
  if (f >= M.potongAwal) return [];
  const a = jalan([[0, 5.2, 2.8], [M.potongAwal, 2.0, 2.3]], f);
  const b = jalan([[0, -6.0, 3.6], [M.potongAwal, -3.0, 2.9]], f);
  const c = jalan([[0, 2.9, 9.0], [M.potongAwal, 2.7, 5.2]], f);
  return [
    { n: ulang("ijah_jalan", f, 9), p: a.p, arah: a.arah, g: { bob: 0.015 } },
    { n: ulang("rt_jalan", f, 9), p: b.p, arah: b.arah, g: { bob: 0.015 } },
    { n: ulang("dimas_jalan_depan", f, 10), p: c.p, aj: c.arah, g: { bob: 0.02 } },
    { n: ulang("kambing_makan", f, 6), p: w(-3.8, 0.02, 1.4), arah: KE_KANAN },
    { n: ulang("ayam_patuk", f, 8), p: w(2.1, 0.02, -1.5), arah: -KE_KANAN },
    { n: ulang("ayam_patuk", f + 11, 8), p: w(2.7, 0.02, -1.1), arah: KE_KANAN },
  ];
};

/* ---------------------------------------------------------------- warga (Bu Ijah) ikut tertawa kecil */
const ijahAt = (f: number): Tokoh => {
  if (f >= M.raka && f < M.pagi) return { n: f >= M.tertawa ? ulang("ijah_tertawa", f, 7) : sp("ijah_putar", 1), p: w(3.1, 0.02, 0.9), arah: -KE_KANAN };
  if (f >= M.sore && f < M.membuka + 10) { const j = jalan([[M.sore, 3.1, 0.9], [M.membuka + 10, 4.4, 6.0]], f); return { n: ulang("ijah_jalan_belakang", f, 8, 1, 6), p: j.p, aj: j.arah }; }
  return null;
};

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz (lokal), fov, roll] */
type Shot = { from: number; keys: number[][] };
const k = (f: number, ...v: number[]) => [f, ...v];
const SHOTS: Shot[] = [
  // 1 KAMPUNG: tampak depan setengah atas — warga beraktivitas, kamera terbang turun ke sumur & Pak Karso
  { from: 0, keys: [k(0, 1.0, 6.4, -11.8, 0.3, 0.6, 3.0, 44, -5), k(M.sumur0, 0.8, 3.9, -8.2, 0, 0.7, 1.0, 43, -2), k(M.potongAwal - 1, 0.5, 1.75, -4.6, -0.2, 0.75, 0, 42, 0)] },
  // 1b POTONGAN: lilin turun ke dalam lubang, lalu harus kembali menyala
  { from: M.potongAwal, keys: [k(M.potongAwal, 0.5, 0.9, -4.3, 0, 0.1, 0, 42, 0), k(151, 0.55, -1.65, -3.7, 0, -2.1, 0, 40, 0), k(200, 0.75, -0.4, -3.9, 0, -0.2, 0, 42, 2), k(236, 0.9, 1.15, -4.0, -0.2, 0.95, 0, 42, 0)] },
  // 2 ATURAN: padam → papan dibanting → "DITUTUP 3 HARI"
  { from: 237, keys: [k(237, -1.4, 1.9, -3.4, 0, 0.95, 0, 42, -4), k(M.ditutup, -1.2, 2.3, -2.9, 0, 0.8, 0, 42, 0), k(M.tigaHari + 8, -0.6, 2.4, -2.2, 0.1, 0.8, 0.1, 40, 0), k(352, -0.55, 2.45, -2.15, 0.1, 0.8, 0.1, 40, 0)] },
  // 3 RAKA datang dari gang, tertawa; warga ikut
  { from: M.raka, keys: [k(M.raka, -1.6, 1.6, -3.6, 2.6, 1.0, 3.6, 44, -6), k(M.tertawa, -0.4, 1.4, -3.9, 1.6, 0.95, -0.3, 42, -2), k(M.sumurKok, 0.3, 1.25, -3.6, 1.6, 0.95, -0.6, 42, 0), k(M.pagi - 1, 0.5, 1.2, -3.4, 1.4, 0.9, -0.6, 40, 0)] },
  // 4 PAGI: Pak Karso menurunkan lilin → kamera turun ke potongan
  { from: M.pagi, keys: [k(M.pagi, -1.1, 1.35, -4.0, -0.6, 0.95, 0, 42, 0), k(M.menurunkan + 10, -0.4, 1.1, -3.9, -0.2, 0.7, 0, 42, 0), k(575, 0.4, 0.0, -3.4, 0, -0.6, 0, 42, 2), k(M.m2 - 1, 0.45, -1.55, -2.9, 0, -2.0, 0, 40, 0)] },
  // 5 HITUNG MUNDUR di potongan: 2 m, 4 m, 6 m, 7 m padam
  { from: M.m2, keys: [k(M.m2, 0.45, -1.55, -2.9, 0, -2.0, 0, 40, 0), k(M.m4, 0.5, -3.55, -2.8, 0, -4.0, 0, 40, -3), k(M.m6, 0.5, -5.6, -2.6, 0, -6.0, 0, 38, 3), k(M.m7, 0.35, -6.7, -2.2, 0, -7.0, 0, 34, 0), k(M.karso, 0.35, -6.75, -2.15, 0, -7.0, 0, 34, 0)] },
  // 6 DITUTUP: tarik cepat ke atas, papan
  { from: M.karso, keys: [k(M.karso, 0.35, -6.6, -2.3, 0, -6.4, 0, 36, 0), k(M.karso + 34, 0.7, -0.6, -3.6, 0, 0.0, 0, 42, 0), k(M.menutup - 1, 0.3, 1.5, -3.9, -0.7, 0.8, 0, 42, 0), k(M.tapi - 1, 0.6, 1.7, -3.7, -0.6, 0.8, 0, 42, 0)] },
  // 7 TAPI: Raka dibayar per hari, dompet kosong
  { from: M.tapi, keys: [k(M.tapi, 3.3, 1.5, -3.2, 1.4, 0.95, -0.6, 42, 4), k(M.menganggur, 3.0, 1.45, -3.4, 1.45, 0.95, -0.7, 40, 0), k(M.sore - 1, 2.8, 1.4, -3.5, 1.45, 0.95, -0.7, 40, 0)] },
  // 8 SORE: semua pulang, Raka membuka papan sendiri
  { from: M.sore, keys: [k(M.sore, -3.8, 2.6, -5.8, 0.2, 0.6, 2.0, 44, -5), k(M.pulang + 10, -3.0, 2.2, -5.2, -0.6, 0.7, 2.6, 44, 0), k(M.membuka, 2.5, 1.5, -3.4, 0.4, 0.7, -0.1, 42, 0), k(M.udara - 1, 2.3, 1.4, -3.2, 0.4, 0.6, 0, 42, 0)] },
  // 9 SUNYI di potongan: kamera turun pelan, berhenti di "Terlalu diam"
  { from: M.udara, keys: [k(M.udara, 0.4, 0.2, -3.4, 0, -0.6, 0, 42, 0), k(M.terlaluDiam, 0.35, -4.4, -3.0, 0, -5.0, 0, 40, 0), k(M.dasar - 1, 0.35, -4.45, -3.0, 0, -5.05, 0, 40, 0)] },
  // 10 DASAR: kodok tergeletak
  { from: M.dasar, keys: [k(M.dasar, 0.35, -6.8, -2.6, 0, -7.9, 0, 38, 0), k(M.kodok, 0.25, AIR_Y + 0.75, -2.2, 0.1, AIR_Y + 0.2, 0.2, 34, 0), k(M.rakaTurun - 1, 0.2, AIR_Y + 0.7, -2.1, 0.1, AIR_Y + 0.2, 0.2, 32, 0)] },
  // 11 RAKA TURUN (potongan, seluruh badan)
  { from: M.rakaTurun, keys: [k(M.rakaTurun, 0.5, 1.4, -4.0, 0, 0.9, 0, 42, 0), k(M.satuM, 0.45, 0.0, -4.0, 0, -0.2, 0, 42, 0), k(M.duaM, 0.4, -0.9, -4.0, 0, -1.15, 0, 42, 0), k(M.kepala - 1, 0.4, -1.0, -3.9, 0, -1.25, 0, 42, 0)] },
  // 12 KEPALA BERAT: dorong pelan + oleng
  { from: M.kepala, keys: [k(M.kepala, 0.4, -1.0, -3.9, 0, -1.3, 0, 42, 0), k(M.nafas, 0.3, -1.25, -3.3, 0, -1.5, 0, 40, 4), k(M.dariAtas - 1, 0.3, -1.3, -3.1, 0, -1.55, 0, 40, -3)] },
  // 13 LILIN DARI ATAS: tilt atas (Pak Karso) → turun ke samping wajah
  { from: M.dariAtas, keys: [k(M.dariAtas, 0.4, -0.4, -3.9, 0, 0.4, 0, 42, 0), k(M.lilinTurun, 0.45, -0.9, -3.9, 0.15, -0.9, 0, 42, 0), k(M.wajah, 0.45, -1.2, -3.6, 0.15, -1.45, 0, 40, 0), k(M.lilinItu - 1, 0.45, -1.2, -3.5, 0.15, -1.45, 0, 40, 0)] },
  // 14 PADAM di depan hidung
  { from: M.lilinItu, keys: [k(M.lilinItu, 0.4, -1.2, -3.4, 0.15, -1.4, 0, 40, 0), k(M.padamHidung, 0.35, -1.15, -3.2, 0.15, -1.35, 0, 38, 0), k(M.yang - 1, 0.35, -1.15, -3.2, 0.15, -1.35, 0, 38, 0)] },
  // 15 PENJELASAN: tarik jauh, seluruh lubang terlihat; CO₂ naik seperti air
  { from: M.yang, keys: [k(M.yang, 0.6, -3.0, -6.0, 0, -4.6, 0, 46, 0), k(M.karbon, 0.6, -3.4, -9.6, 0, -4.2, 0, 46, 0), k(M.menumpuk, 0.6, -3.4, -10.2, 0, -4.0, 0, 46, 0), k(M.memadamkan, 0.5, -2.4, -6.0, 0, -2.6, 0, 42, 0), k(M.ditarik - 1, 0.5, -2.2, -5.6, 0, -2.3, 0, 42, 0)] },
  // 16 DITARIK keluar → di atas tanah terbatuk
  { from: M.ditarik, keys: [k(M.ditarik, 0.5, -1.6, -4.2, 0, -1.4, 0, 42, 0), k(M.ditarik + 22, 0.6, 0.9, -4.0, 0, 0.9, 0, 42, 0), k(M.ditarik + 23, 2.8, 1.3, -3.6, 0.6, 0.7, -0.5, 42, 0), k(M.berkata - 1, 2.9, 1.3, -3.4, 0.4, 0.7, -0.5, 42, 0)] },
  // 17 PAK KARSO berkata pelan → sisipan lilin mati di bibir sumur
  { from: M.berkata, keys: [k(M.berkata, 1.8, 1.45, -4.0, -0.2, 0.9, -0.7, 42, 0), k(M.ritual, 0.9, 1.5, -3.6, -0.6, 1.0, -0.8, 40, 0), k(M.mati - 4, 0.6, 1.5, -3.4, -0.7, 1.0, -0.8, 40, 0), k(M.mati, 1.35, 1.35, -2.4, 0.55, TINGGI_BIBIR + 0.1, -0.62, 30, 0), k(M.tigaHariKemudian - 1, 1.25, 1.3, -2.25, 0.55, TINGGI_BIBIR + 0.1, -0.62, 28, 0)] },
  // 18 TIGA HARI KEMUDIAN: Raka menurunkan lilin sendiri (Pak Karso tak tampak, sandalnya di bibir)
  { from: M.tigaHariKemudian, keys: [k(M.tigaHariKemudian, 2.4, 1.9, -4.2, -0.5, 0.7, 0, 44, -4), k(M.menurunkanRaka, 1.3, 1.4, -3.7, -0.5, 0.75, 0, 42, 0), k(M.r2 - 21, 0.6, -0.3, -3.6, 0, -0.9, 0, 42, 0)] },
  // 19 HITUNG ULANG di potongan: 2 m, 5 m, 7 m mengecil — tali kedua menjulur ke gelap
  { from: M.r2 - 20, keys: [k(M.r2 - 20, 0.5, -0.9, -3.2, 0, -1.4, 0, 40, 0), k(M.r2, 0.45, -1.55, -2.9, 0, -2.0, 0, 40, 0), k(M.r5, 0.5, -4.55, -2.8, 0, -5.0, 0, 40, -3), k(M.r7, 0.35, -6.7, -2.3, -0.1, -7.0, 0, 36, 0), k(M.kembaliMengecil + 10, 0.3, -6.75, -2.0, -0.2, -7.05, 0, 34, 0), k(M.ternyata - 1, 0.3, -6.8, -2.0, -0.25, -7.1, 0, 34, 0)] },
  // 20 TERNYATA: ikuti tali kedua ke dalam gelap — Pak Karso memanjat naik; tarik mundur: Raka di atas, Karso di tali
  { from: M.ternyata, keys: [k(M.ternyata, 0.2, -6.9, -2.4, -0.3, -7.0, 0.1, 36, 0), k(M.sudahTurun, -0.35, -5.9, -4.3, -0.42, -6.1, 0.1, 40, 0), k(M.selesai, -0.3, -4.0, -7.4, -0.35, -3.8, 0.1, 44, 0), k(T.total, -0.1, -1.7, -9.8, -0.25, -1.6, 0, 46, 0)] },
];
const potongShot = potongDi;
const shotOf = (f: number) => { let i = 0; SHOTS.forEach((s, j) => { if (f >= s.from) i = j; }); return i; };
const camAt = (f: number) => {
  const s = SHOTS[shotOf(f)];
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(s.keys, f);
  return { pos: w(px, py, pz), look: w(lx, ly, lz), fov, roll };
};
/** guncangan hanya saat benturan: papan dibanting (aturan & pagi), tarikan Raka */
const shakeAt = (f: number): Vec3 => {
  let x = 0, y = 0;
  const benturan: [number, number][] = [];
  for (let i = 0; i < 5; i++) { benturan.push([M.ditutup + 3 + i * 4, 0.035]); benturan.push([M.menutup + 3 + i * 5, 0.025]); }
  benturan.push([M.ditarik + 22, 0.05]);
  for (const [t0, amp] of benturan) { const d = f - t0; if (d < 0 || d > 12) continue; const e = amp * Math.exp(-d / 3); x += Math.sin(d * 2.7) * e; y += Math.cos(d * 3.3) * e; }
  return [x, y, 0];
};

/* ---------------------------------------------------------------- grading per babak */
const MOOD = (f: number) => {
  if (f >= M.sore && f < M.tigaHariKemudian) {
    const malam = smooth((f - M.udara) / 60);
    return { sunI: lerp(3.2, 1.6, malam), hemi: lerp(0.7, 0.35, malam), fog: "#e8a070", exposure: lerp(1.0, 0.85, malam), grade: { shadows: "#3a2a50", highlights: "#ff9a5a", amount: 0.38 } };
  }
  if ((f >= M.pagi && f < M.tapi) || f >= M.tigaHariKemudian) return { sunI: 3.6, hemi: 1.0, fog: "#d8e0e8", exposure: 1.08, grade: { shadows: "#34486a", highlights: "#fff0d0", amount: 0.22 } };
  return { sunI: 4.0, hemi: 0.9, fog: "#f2cfa0", exposure: 1.06, grade: { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.26 } };
};

/* ---------------------------------------------------------------- gag: hantu kartun yang "bukan setan" (dicoret & pudar) */
const texHantu = () => canvasTex(256, 320, (c) => {
  c.clearRect(0, 0, 256, 320);
  c.fillStyle = "rgba(250,250,255,0.92)"; c.strokeStyle = "#1a1612"; c.lineWidth = 9;
  c.beginPath(); c.moveTo(40, 300); c.lineTo(40, 130); c.bezierCurveTo(40, 30, 216, 30, 216, 130); c.lineTo(216, 300);
  for (let i = 0; i < 4; i++) c.quadraticCurveTo(216 - 22 - i * 44, 270, 216 - 44 - i * 44, 300);
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#1a1612"; [[100, 130], [160, 130]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 14, 20, 0, 0, 7); c.fill(); });
  c.beginPath(); c.ellipse(130, 190, 18, 24, 0, 0, 7); c.fill();
});
const texCoret = () => canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = "#ff3a2a"; c.lineWidth = 22; c.lineCap = "round"; c.beginPath(); c.arc(128, 128, 100, 0, 7); c.stroke(); c.beginPath(); c.moveTo(56, 200); c.lineTo(200, 56); c.stroke(); });
const texLabel = (t: string, sub: string) => canvasTex(512, 256, (c) => {
  c.clearRect(0, 0, 512, 256); c.textAlign = "center"; c.textBaseline = "middle";
  c.font = `150px ${fontFamily}`; c.lineWidth = 16; c.strokeStyle = "#0e1a14"; c.strokeText(t, 256, 110); c.fillStyle = "#c8ffd8"; c.fillText(t, 256, 110);
  c.font = `46px ${fontFamily}`; c.lineWidth = 9; c.strokeText(sub, 256, 214); c.fillStyle = "#ffffff"; c.fillText(sub, 256, 214);
});

/* ---------------------------------------------------------------- adegan */
const Adegan: React.FC<{ f: number; kode?: boolean }> = ({ f, kode = false }) => {
  const cam = camAt(f);
  const env = useSkyEnv(SUN_DIR);
  const sky = useMemo(() => skyMat(4.0, SUN_DIR), []);
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(...cam.look); target.updateMatrixWorld();
  const mood = MOOD(f);
  const potong = potongShot(f);
  const fp = Math.max(0, f - 1);
  const blurPrev = f > 0 && shotOf(fp) === shotOf(f) ? (() => { const c = camAt(fp); return { prev: { pos: c.pos, look: c.look, fov: c.fov, roll: c.roll }, shutter: 0.5 }; })() : null;
  const tex = useMemo(() => ({ hantu: texHantu(), coret: texCoret(), co2: texLabel("CO₂", "lebih berat dari udara") }), []);

  const yl = lilinY(f);
  const api = apiAt(f);
  const raka = rakaAt(f), karso = karsoAt(f), ijah = ijahAt(f);
  // papan: aturan (dibanting) → hilang; pagi: dipasang; sore: dibuka
  const papanK = f < M.raka ? smooth((f - M.ditutup) / 26) : f >= M.menutup && f < M.membuka ? smooth((f - M.menutup) / 40) : f >= M.membuka && f < M.rakaTurun ? 1 - smooth((f - M.membuka) / 40) : 0;
  const tulisan = f < M.raka ? smooth((f - M.tigaHari) / 8) : f >= M.papan + 10 && f < M.membuka ? 1 : 0;
  // CO₂: tampak saat penjelasan; permukaan naik "seperti air"
  const co2Tampak = f >= M.karbon - 6 && f < M.ditarik ? smooth((f - M.karbon + 6) / 16) : 0;
  const co2Atas = f < M.menumpuk ? AIR_Y + 1.2 : lerp(AIR_Y + 1.2, -2.15, smooth((f - M.menumpuk) / 64));
  const hantu = f >= M.yang + 10 && f < M.karbon + 10 ? Math.min(smooth((f - M.yang - 10) / 10), 1 - smooth((f - M.setan - 10) / 20)) : 0;
  const coret = f >= M.setan - 2 && f < M.karbon + 10 ? smooth((f - M.setan + 2) / 5) * (1 - smooth((f - M.setan - 10) / 20)) : 0;
  // lilin peraga penjelasan: turun ke permukaan CO₂ & padam ("memadamkan api lebih dulu")
  const yPeraga = keyLerp([[M.memadamkan - 30, -0.6], [M.api, -2.0], [M.ditarik, -2.0]], f);
  const apiPeraga: KeadaanApi = f < M.api + 2 ? { nyala: 1, miring: smooth((f - M.api + 12) / 12) * 0.3 } : { nyala: 0, asap: (f - M.api - 2) / 40 };
  const lilinBibir = f >= M.mati - 4 && f < M.tigaHariKemudian; // sisipan: lilin mati di bibir sumur
  const tokoh: Tokoh[] = [raka, karso, ijah, ...wargaAt(f)];
  // versi kode: pemeran gaya Retro (4 tampak) — sisi cahaya matahari relatif terhadap layar
  const sisiCahaya = (p: Vec3): 1 | -1 => { const k = Math.atan2(cam.pos[0] - p[0], cam.pos[2] - p[2]); return SUN_DIR[0] * Math.cos(k) - SUN_DIR[2] * Math.sin(k) >= 0 ? 1 : -1; };
  const kartuOf = (t: Tokoh) => (t && kode ? retroDari(t.n, f, t.aj ?? t.arah, Math.atan2(cam.pos[0] - t.p[0], cam.pos[2] - t.p[2]), sisiCahaya(t.p), t.n.startsWith("karso_bicara")) : null);
  const rakaKartu = kartuOf(raka);
  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={[mood.fog, potong ? 0.003 : 0.006]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", mood.hemi]} />
      <primitive object={target} />
      <directionalLight position={[cam.look[0] + SUN_DIR[0] * 50, cam.look[1] + SUN_DIR[1] * 50, cam.look[2] + SUN_DIR[2] * 50]} target={target} intensity={mood.sunI} color="#ffc98c" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-camera-near={1} shadow-camera-far={140} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={4} />
      <mesh material={sky} scale={600}><sphereGeometry args={[1, 32, 16]} /></mesh>
      <Kampung f={f} gerbang={0} lampu={() => (f >= M.sore && f < M.tigaHariKemudian ? 0.9 : 0.2)} disko={0} teksLed={"SUMUR\nTUTUP"} kertas={false}
        lubang={potong ? { x: S[0], z: S[2], r: 0.7, parit: PARIT } : { x: S[0], z: S[2], r: 0.7 }} kosong={KOSONG} />

      {/* ---- sumur */}
      <group position={S}>
        <Sumur potong={potong} f={f} sandal={false} taliKedua={f >= M.tigaHariKemudian} udeng={false} tali={yl !== null ? { bawah: yl + 0.14, x: lilinX(f) } : null} />
        <Papan k={papanK} tulisan={tulisan} />
        {f >= M.rakaTurun && f < M.ditarik + 26 && (() => { const atas = kakiRaka(f) + (kode ? tanganTali(rakaKartu) : taliSprite(raka?.n ?? "").atas - 0.05), L = KATROL_Y - atas; return <mesh position={[RAKA_TALI_X, (KATROL_Y + atas) / 2, 0.02]}><cylinderGeometry args={[0.011, 0.011, L, 6]} /><meshStandardMaterial color="#b89a68" roughness={0.95} /></mesh>; })()}
        <Kodok p={[-0.22, AIR_Y + 0.12, 0.3]} rot={0.6} />
        {yl !== null && <Lilin p={[lilinX(f), yl, 0]} api={api} f={f} />}
        {f >= M.memadamkan - 30 && f < M.ditarik && <Lilin p={[-0.25, yPeraga, 0.2]} api={apiPeraga} f={f} tali={0.8 - yPeraga} />}
        {lilinBibir && <Lilin p={[0.55, TINGGI_BIBIR + 0.08, -0.62]} api={{ nyala: 0, asap: 0.6 + Math.sin(f * 0.05) * 0.2 }} f={f} lampu={false} />}
        <LapisanCO2 atas={co2Atas} tampak={co2Tampak} f={f} potong={potong} />
        {co2Tampak > 0 && (
          <mesh position={[0, co2Atas - 0.7, -0.05]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.1, 0.55]} />
            <meshBasicMaterial map={tex.co2} transparent opacity={co2Tampak} depthWrite={false} toneMapped={false} />
          </mesh>
        )}
        {hantu > 0 && (
          <group position={[0, AIR_Y + 1.3 + Math.sin(f * 0.1) * 0.08, -0.05]} rotation={[0, Math.PI, 0]}>
            <mesh><planeGeometry args={[0.8, 1.0]} /><meshBasicMaterial map={tex.hantu} transparent opacity={hantu} depthWrite={false} toneMapped={false} /></mesh>
            {coret > 0 && <mesh position={[0, 0, 0.01]} scale={coret}><planeGeometry args={[1.05, 1.05]} /><meshBasicMaterial map={tex.coret} transparent depthWrite={false} toneMapped={false} /></mesh>}
          </group>
        )}
        {/* debu melayang diam di dalam sumur ("terlalu diam") */}
        {f >= M.udara && f < M.dasar && Array.from({ length: 40 }, (_, i) => (
          <mesh key={i} position={[(rnd(i) - 0.5) * 1.1, -0.3 - rnd(i * 3) * 6, rnd(i * 5) * 0.5]}>
            <sphereGeometry args={[0.006 + rnd(i * 7) * 0.006, 6, 4]} /><meshBasicMaterial color="#fff2d8" transparent opacity={0.55} toneMapped={false} />
          </mesh>
        ))}
        {/* pendar dingin di dasar agar potongan dalam tetap terbaca */}
        {f >= M.ternyata && <pointLight position={[-0.3, kakiKarsoNaik(f) + 1.3, -0.9]} color="#ffc890" intensity={2.2} distance={3.5} decay={1.3} />}
        {potong && <pointLight position={[0.2, -4.5, -1.2]} color="#9ab8d8" intensity={1.4} distance={8} decay={1.2} />}
        {potong && <pointLight position={[0.2, -8.2, -1.0]} color="#8aa8c8" intensity={1.0} distance={4} decay={1.2} />}
      </group>

      {/* ---- tokoh */}
      {!kode && tokoh.map((t, i) => t && <Sprite key={i} n={t.n} position={t.p} f={f} arah={t.arah} hadap={1} gerak={t.g} bayangan={t.bayangan ?? true} />)}
      {kode && tokoh.map((t, i) => {
        if (!t) return null;
        const h = t === raka ? rakaKartu : kartuOf(t);
        if (!h) return null;
        const keKam = Math.atan2(cam.pos[0] - t.p[0], cam.pos[2] - t.p[2]);
        if ("hewan" in h) return <KartuHewan key={i} h={h.hewan} position={t.p} rotY={h.rotY ?? keKam} />;
        // menggantung di tali: kartu tepat di depan tali (tali lewat di antara kedua genggaman)
        const p: Vec3 = h.tali ? [w(h.siapa === "karso" ? TALI2_X : RAKA_TALI_X, 0, 0)[0], t.p[1], t.p[2] - 0.05] : t.p;
        const dalam = p[1] < S[1] - 0.3; // di dalam lubang sumur: cahaya dingin redup
        const sore = f >= M.sore && f < M.tigaHariKemudian;
        const card = dalam ? { tint: "#d8dcea", shade: "#5a5a7a", rim: "#ffd8a0" } : sore ? { tint: "#ffe2c4", shade: "#8a6a8e", rim: "#ffb070" } : { tint: "#fff4e4", shade: "#b8a6c4", rim: "#ffd49a" };
        return <RetroCard key={i} p={h.p} position={p} height={h.h} card={{ ...card, faceCam: true, realShadow: !h.tali, contactShadow: !h.tali && (t.bayangan ?? true), lightSide: h.p.light ?? 1 }} />;
      })}

      {/* ---- efek: asap lilin padam, debu papan dibanting, debu papan dibuka */}
      {f >= M.ditutup && f < M.ditutup + 70 && <Kepulan f={f} t0={M.ditutup + 6} t1={M.ditutup + 26} at={w(0, TINGGI_BIBIR + 0.1, 0)} warna="#d8c098" ukuran={0.7} naik={0.4} laju={10} opac={0.35} seed={3} />}
      {f >= M.menutup && f < M.menutup + 80 && <Kepulan f={f} t0={M.menutup + 8} t1={M.menutup + 40} at={w(0, TINGGI_BIBIR + 0.1, 0)} warna="#d8c098" ukuran={0.6} naik={0.4} laju={8} opac={0.3} seed={5} />}
      {f >= M.membuka && f < M.membuka + 80 && <Kepulan f={f} t0={M.membuka + 6} t1={M.membuka + 36} at={w(0.3, TINGGI_BIBIR + 0.1, 0)} warna="#d8c098" ukuran={0.6} naik={0.5} laju={8} opac={0.3} seed={7} />}
      {f >= M.terbatuk && f < M.berkata + 30 && <Kepulan f={f} t0={M.terbatuk} t1={M.berkata} at={w(1.6, 1.2, -0.7)} warna="#eeeeee" ukuran={0.22} naik={0.35} laju={3} opac={0.4} seed={9} />}

      <CinePost look={{
        exposure: mood.exposure, env: 0.55, envMap: env, ao: 1.6, aoRadius: 1.1, bloom: 0.34,
        dof: { focus: cam.look, range: cam.fov < 35 ? 2.2 : 8, blur: cam.fov < 35 ? 3.6 : 2.2 },
        vignette: { offset: 0.32, darkness: f >= M.kepala && f < M.yang ? 0.7 : 0.42 }, grade: mood.grade, blur: blurPrev,
      }} />
    </>
  );
};

const SUBS = buildSubs(T, ["lilin", "sumur", "menyala.", "padam,", "padam.", "padam", "tertawa", "raka,", "kodok", "setan.", "karbon", "dioksida,", "air", "mati", "ritual.", "kamu.", "uang.", "diam.", "7,", "dulu."]);

const AkhirKartu: React.FC<{ f: number }> = ({ f }) => {
  const o = smooth((f - (T.total - 70)) / 14);
  if (o <= 0) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 190, textAlign: "center", fontFamily, fontSize: 40, color: "#fff", opacity: o, textShadow: "0 3px 10px rgba(0,0,0,0.6)" }}>Hati-hati gas CO₂ di sumur tua</div>;
};

const DIPAKAI = SEMUA_SPRITE.filter((n) => /^(raka_|karso_|ijah_(putar|tertawa|jalan|jalan_belakang)\d|kambing_makan\d|ayam_patuk\d|rt_jalan\d|dimas_jalan_depan\d)/.test(n));

export const SumurLilin: React.FC<{ withAudio?: boolean; kode?: boolean }> = ({ withAudio = true, kode = false }) => {
  const f = useCurrentFrame();
  const siap = useMuatSprite(kode ? [] : DIPAKAI);
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 42, near: 0.03, far: 1400, position: w(1, 0.4, -4.6) }} gl={{ antialias: false }}>
        {siap && <Adegan f={f} kode={kode} />}
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <AkhirKartu f={f} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile("audio/sumur_lilin.wav")} />}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- pratinjau: 1 frame per 2 detik (QA lembar per detik) */
export const SL_PICKS = Array.from({ length: Math.floor(T.total / 60) + 1 }, (_, i) => Math.min(T.total - 1, i * 60 + 15));
export const PratinjauSumurLilin: React.FC<{ kode?: boolean }> = ({ kode = false }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {SL_PICKS.map((p, i) => (
        <Sequence key={i} from={i - p} durationInFrames={p + 1} layout="none">
          {f === i && <SumurLilin withAudio={false} kode={kode} />}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

void KATROL_Y; void DALAM;
