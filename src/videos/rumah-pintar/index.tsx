/* ================================================================== */
/* "RUMAH PINTAR" — hacker Dimas dikunci di luar oleh kulkasnya (fiksi) */
/* Gaya utama "Tank Doormat": satu dunia kompleks perumahan, kamera     */
/* terbang per klausa, golden hour, tokoh kapsul bergaris tinta, gag   */
/* teks diegetik (layar laptop IP .12, kotak surat 12, layar kulkas),  */
/* efek air penyiram, robot vakum, dangdut. Semua aksi dikunci ke kata */
/* narasi lewat linimasa.ts (data/timing.json).                        */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "../../camera";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import { CinePost } from "../uji-acuan/cinepost";
import { Debu, SKY_FRAG, canvasTex, clamp01, lerp, rnd, smooth, spline, useSkyEnv } from "../uji-acuan/kit";
import { Aset, Dunia, INT, RP } from "./dunia";
import { Tokoh, type Ekspresi, type Pose } from "./tokoh";
import { FB0, FB1, K, KE, LS, SLAM, TOTAL, WORDS, bicara } from "./linimasa";

export const RUMAH_PINTAR_FRAMES = TOTAL;
const FPS = 30;
const fontFamily = "PoppinsXB"; // dimuat oleh modul uji-acuan (font lokal OFL)

/* ---------------------------------------------------------------- matahari & langit */
const SUN: Vec3 = [0.62, 0.36, 0.7]; // elevasi ±21°, dari depan-kanan rumah: fasad terang, bayangan panjang ke kiri-belakang
const skyMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: new THREE.Vector3(...SUN) }, uDisc: { value: 3.0 } },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: SKY_FRAG,
  });

/* ---------------------------------------------------------------- tata letak penting (koordinat dunia) */
const DOOR_HINGE: Vec3 = [0.21, 0.15, 3.19];
const KULKAS: Vec3 = [-0.2, 0.15, 3.65];
const LAYAR_KULKAS: Vec3 = [-0.28, 1.57, 4.01];
const MEJA: Vec3 = [-2.3, 0.15, 2.62];
const KURSI: Vec3 = [-2.3, 0.15, 1.72];
const LAPTOP: Vec3 = [-2.3, 0.89, 2.6];
const LAYAR_LAPTOP: Vec3 = [-2.3, 1.02, 2.71];
const SPEAKER13: Vec3 = [13.8, 0.15, 4.25];
const SPEAKER12: Vec3 = [1.78, 0.15, 3.6];
const TETANGGA_TERAS: Vec3 = [14.9, 0.15, 4.5];
const GARASI: Vec3 = [5.8, 0, 3.17];
const LINGKAR = { c: [-1.25, 0, 7.0] as Vec3, r: 2.0 }; // jalur lari Dimas dikejar robot
const DIMAS_AKHIR: Vec3 = [1.75, 0.15, 4.45];
const PENYIRAM: Vec3[] = [[1.9, 0, 5.5], [-3.1, 0, 6.1]];
const LAMPU: Vec3[] = [[0.0, 0, 6.2], [1.4, 0, 6.2], [0.0, 0, 8.6], [1.4, 0, 8.6]];

/* ---------------------------------------------------------------- jadwal kamera per shot (frame, pos xyz, look xyz, fov, roll) */
type Shot = { from: number; keys: number[][] };
const k = (f: number, ...v: number[]) => [f, ...v];
const SHOTS: Shot[] = [
  // 1 HOOK: dorong maju di halaman, pintu dibanting, lalu whip ke layar kulkas
  { from: 0, keys: [
    k(0, 3.5, 1.0, 8.8, 0.6, 1.25, 4.0, 36, -10),
    k(SLAM, 2.95, 1.12, 7.7, 0.6, 1.35, 4.0, 34, -4),
    k(42, 2.45, 1.35, 6.95, 0.55, 1.4, 4.05, 32, -1),
    k(K(0, "oleh"), 2.05, 1.45, 6.45, 0.35, 1.45, 4.05, 31, 0),
    k(K(0, "kulkasnya"), 0.95, 1.62, 5.35, -0.28, 1.52, 4.01, 28, 6),
    k(FB0, 0.45, 1.63, 4.98, -0.28, 1.56, 4.01, 26, 0),
  ] },
  // 2 KILAS BALIK: terbang menyusuri fasad, masuk jendela kamar (Dimas si hacker), keluar ke rumah tetangga yang berdangdut
  { from: FB0, keys: [
    k(FB0, 0.6, 1.85, 5.9, -1.0, 1.55, 3.6, 32, 9),
    k(FB0 + 24, -1.55, 1.85, 4.7, -2.3, 1.45, 2.4, 32, 11),
    k(K(1, "hacker"), -2.05, 1.62, 3.55, -2.3, 1.45, 1.75, 36, 3),
    k(K(1, "tetangganya") - 6, -2.0, 1.58, 3.3, -2.3, 1.48, 1.75, 34, 0),
    k(K(1, "tetangganya") + 10, -1.3, 2.0, 4.8, 3.0, 1.6, 4.6, 36, -10),
    k(K(1, "dangdut"), 7.0, 2.6, 8.8, 13.9, 1.2, 4.3, 36, -12),
    k(K(1, "keras"), 11.4, 1.45, 7.3, 14.3, 1.25, 4.4, 32, -3),
    k(K(1, "kaca"), 12.6, 1.6, 7.6, 12.2, 1.5, 3.2, 34, 0),
    k(LS[2] - 1, 12.55, 1.6, 7.2, 12.2, 1.5, 3.2, 33, 0),
  ] },
  // 3 RENCANA: dari balik bahu ke layar laptop, klik-klik-ENTER, lalu memutar ke wajah sombong
  { from: LS[2] - 1, keys: [
    k(LS[2] - 1, -1.55, 1.85, 1.0, -2.3, 1.0, 2.7, 34, -7),
    k(LS[2] + 22, -1.68, 1.72, 1.3, -2.3, 1.02, 2.7, 30, -2),
    k(K(2, "tiga"), -1.8, 1.55, 1.6, -2.3, 1.02, 2.71, 26, 0),
    k(K(2, "enter"), -1.84, 1.52, 1.7, -2.3, 1.02, 2.71, 25, 0),
    k(K(2, "enter") + 7, -1.7, 1.5, 2.3, -2.3, 1.5, 1.78, 30, 4),
    k(K(2, "beres"), -1.55, 1.55, 3.0, -2.3, 1.55, 1.78, 32, 0),
    k(LS[3] - 1, -1.52, 1.55, 3.05, -2.3, 1.55, 1.78, 32, 0),
  ] },
  // 4 SALAH KETIK: makro layar (IP .12), lalu tarik mundur keluar jendela sampai kotak surat No. 12
  { from: LS[3] - 1, keys: [
    k(LS[3] - 1, -2.3, 1.12, 2.02, -2.3, 1.02, 2.71, 26, 0),
    k(K(3, "salah"), -2.3, 1.1, 2.12, -2.3, 1.02, 2.71, 25, 0),
    k(K(3, "angka"), -2.3, 1.08, 2.2, -2.3, 1.02, 2.71, 24, 0),
    k(K(3, "yang"), -1.45, 1.6, 3.0, -2.3, 1.55, 1.78, 34, 0),
    k(K(3, "diretas"), -1.7, 1.75, 3.3, -2.3, 1.5, 1.78, 34, 0),
    k(K(3, "rumahnya"), -1.9, 1.9, 6.2, -1.6, 1.3, 3.0, 34, -6),
    k(K(3, "sendiri"), -1.15, 1.3, 11.4, -1.55, 1.05, 9.9, 30, 0),
    k(FB1, -1.12, 1.32, 11.25, -1.55, 1.05, 9.9, 29, 0),
  ] },
  // 5 KACAU: kunci pintu, penyiram ke muka, robot keluar garasi & mengejar
  { from: FB1, keys: [
    k(FB1, 2.1, 1.38, 5.7, 0.95, 1.18, 3.4, 32, 5),
    k(K(4, "terkunci"), 1.78, 1.32, 5.05, 1.05, 1.22, 3.3, 28, 0),
    k(K(4, "penyiram"), 3.1, 1.25, 6.7, 1.2, 1.2, 4.6, 32, -6),
    k(K(4, "mukanya"), 2.6, 1.45, 6.05, 0.95, 1.45, 4.0, 28, 0),
    k(K(4, "robot"), 4.4, 0.9, 6.6, 5.8, 0.35, 3.5, 34, 8),
    k(K(4, "mengejarnya"), 2.8, 3.6, 11.6, -0.9, 0.6, 6.8, 38, 10),
    k(LS[5] - 1, 1.2, 4.8, 12.6, -1.0, 0.6, 6.8, 38, 6),
  ] },
  // 6 ESKALASI: lampu taman, garasi naik-turun, crane naik melihat rumah berdangdut (tetangga datang di trotoar)
  { from: LS[5] - 1, keys: [
    k(LS[5] - 1, 1.2, 4.8, 12.6, -0.8, 0.7, 6.5, 38, 4),
    k(K(5, "taman"), 2.2, 2.8, 10.9, 0.7, 0.6, 7.3, 34, -4),
    k(K(5, "garasi"), 6.6, 1.5, 8.8, 5.8, 1.2, 3.4, 34, -7),
    k(K(5, "dan"), 6.2, 6.0, 17.6, 1.8, 1.8, 4.2, 36, 0),
    k(K(5, "dangdut"), 4.2, 7.8, 21.0, 2.0, 2.0, 4.0, 38, 0),
    k(LS[6] - 1, 3.8, 7.4, 20.2, 2.4, 1.6, 5.4, 38, 0),
  ] },
  // 7 PAYOFF: rendah di trotoar mengikuti tetangga berjoget sampai pintu terbuka
  { from: LS[6] - 1, keys: [
    k(LS[6] - 1, 5.6, 1.15, 12.9, 3.2, 1.15, 10.3, 32, -6),
    k(LS[6] + 32, 2.5, 1.3, 9.7, 0.9, 1.25, 6.4, 32, -3),
    k(K(6, "tetangganya"), -0.5, 1.45, 7.0, 0.85, 1.3, 4.1, 32, 0),
    k(K(6, "joget"), -0.7, 1.4, 7.3, 0.9, 1.25, 4.2, 34, 0),
    k(LS[7] - 1, -0.55, 1.45, 6.9, 0.7, 1.3, 4.15, 32, 0),
  ] },
  // 8 CALLBACK: layar kulkas ganti pemilik, Dimas melongo
  { from: LS[7] - 1, keys: [
    k(LS[7] - 1, -0.9, 1.6, 6.2, -0.15, 1.45, 4.0, 30, 4),
    k(K(7, "kulkasnya"), -1.25, 1.6, 5.55, -0.22, 1.5, 4.01, 27, 0),
    k(K(7, "dibuka"), 1.1, 1.62, 6.1, 0.0, 1.42, 4.1, 32, 0),
    k(K(7, "tetangga"), 2.4, 1.5, 7.2, 0.75, 1.25, 4.2, 36, 0),
    k(TOTAL, 2.5, 1.5, 7.4, 0.75, 1.25, 4.2, 36, 0),
  ] },
];
const camAt = (f: number) => {
  let s = SHOTS[0];
  for (const x of SHOTS) if (f >= x.from) s = x;
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(s.keys, f);
  return { pos: [px, py, pz] as Vec3, look: [lx, ly, lz] as Vec3, fov, roll };
};
/** guncangan hanya saat benturan (meluruh 0,2–0,4 dtk) */
const HANTAM: [number, number][] = [
  [SLAM, 0.075], [K(2, "enter"), 0.025], [K(4, "terkunci"), 0.02], [K(4, "keliling"), 0.035],
  [K(5, "garasi") + 10, 0.02], [K(5, "garasi") + 27, 0.02], [K(5, "garasi") + 43, 0.02], [K(5, "dangdut"), 0.09],
];
const shakeAt = (f: number): Vec3 => {
  let x = 0, y = 0;
  for (const [t0, amp] of HANTAM) {
    const d = f - t0;
    if (d < 0 || d > 12) continue;
    const e = amp * Math.exp(-d / 3.2);
    x += Math.sin(d * 2.7) * e;
    y += Math.cos(d * 3.4) * e;
  }
  return [x, y, 0];
};

/* ---------------------------------------------------------------- keadaan benda per frame */
const kilasBalik = (f: number) => f >= FB0 && f < FB1;
const sudutPintu = (f: number) => {
  if (f < SLAM) return 1.25 * (1 - Math.pow(f / SLAM, 2.2)); // terbanting makin cepat
  if (f < SLAM + 6) return Math.sin((f - SLAM) * 1.6) * 0.04 * (1 - (f - SLAM) / 6); // memantul di kusen
  const t0 = K(6, "tetangganya") + 4;
  if (f < t0) return 0;
  return 1.45 * smooth((f - t0) / 14);
};
const kunciMerah = (f: number) => (f >= SLAM + 4 && f < FB0) || (f >= K(4, "terkunci") && f < K(6, "tetangganya"));
const garasiU = (f: number) => {
  const r = K(4, "robot");
  if (f < r) return 0;
  const g0 = K(5, "pintu");
  if (f < g0) return 0.32 * smooth((f - r) / 6);
  const g1 = K(5, "dan") + 10;
  if (f < g1) {
    const b = K(5, "garasi") + 10; // dasar pertama = dentang pertama
    return 0.5 + 0.5 * Math.cos((2 * Math.PI * (f - b)) / 16.5 + Math.PI);
  }
  return lerp(0.5 + 0.5 * Math.cos((2 * Math.PI * (g1 - (K(5, "garasi") + 10))) / 16.5 + Math.PI), 0.6, smooth((f - g1) / 10));
};
/** tingkat pesta rumah Dimas 0..1 (lampu warna, not musik, rumah berdenyut) */
const pesta = (f: number) => (f < K(5, "speaker") ? 0 : smooth((f - K(5, "speaker")) / 20) * (f < K(5, "dangdut") ? 0.45 : 1));
const ketukan = (f: number) => Math.pow(Math.max(0, Math.cos(((f - K(5, "dangdut")) * Math.PI * 2) / 13.64)), 6); // 132 bpm
const lampuNyala = (f: number, i: number) => {
  if (f < K(5, "lampu")) return f >= FB1 ? 0.6 : 0;
  return rnd(Math.floor(f / 3) * 7 + i * 13) > 0.45 ? 1 : 0.05;
};

/* ---------------------------------------------------------------- Dimas */
type Keadaan = { pos: Vec3; rotY: number; pose: Pose; expr: Ekspresi; mouth?: number; lirik?: number; basah?: number; tampak: boolean };
const lingkar = (th: number): Vec3 => [LINGKAR.c[0] + Math.cos(th) * LINGKAR.r, 0, LINGKAR.c[2] + Math.sin(th) * LINGKAR.r];
const LARI0 = K(4, "mengejarnya") - 6;
const LARI1 = LS[6] + 10;
const OMEGA = 0.105; // rad/frame (±6,3 m/dtk keliling, lari kartun)
const TH0 = -1.0;
const dimas = (f: number): Keadaan => {
  const blinkE: Ekspresi = "datar";
  void blinkE;
  if (kilasBalik(f)) {
    // duduk di kamar mengetik
    const typing = f >= K(2, "tiga") && f < K(2, "beres") ? Math.abs(Math.sin(f * 1.7)) * 0.25 : f >= LS[2] ? Math.abs(Math.sin(f * 0.9)) * 0.1 : 0;
    const enter = f >= K(2, "enter") - 4 && f < K(2, "enter") + 6 ? 1 - Math.abs(f - K(2, "enter")) / 6 : 0;
    const expr: Ekspresi = f >= K(3, "yang") ? "panik" : f >= K(2, "beres") - 6 ? "sombong" : f >= LS[2] ? "senang" : f >= K(1, "tetangganya") ? "marah" : "sombong";
    return {
      pos: [KURSI[0], 0.54, KURSI[2] + 0.05], rotY: 0, tampak: true, expr,
      pose: { sit: true, armL: [1.25 + typing + enter * 0.5, 0.12], armR: [1.25 + typing * 0.8 + enter * 1.1, 0.12], lean: 0.08 + enter * 0.15, look: f >= K(1, "tetangganya") && f < LS[2] ? 0.5 : 0, squash: 1 - enter * 0.06 },
    };
  }
  if (f < FB0) {
    // HOOK: keluar rumah senang -> pintu dibanting -> loncat kaget -> tarik gagang -> lirik kulkas
    const back = smooth(f / SLAM);
    const z = lerp(3.75, 4.2, back);
    const hop = f >= SLAM && f < SLAM + 10 ? Math.sin(((f - SLAM) / 10) * Math.PI) * 0.22 : 0;
    const turn = smooth((f - SLAM - 6) / 14);
    let rotY = lerp(0, 0.6, turn); // berbalik menghadap kamera (wajah terbaca)
    const tarik = f > 34 && f < K(0, "oleh") ? Math.abs(Math.sin((f - 34) * 0.35)) : 0;
    const lihatKulkas = smooth((f - K(0, "oleh") + 4) / 12);
    rotY = lerp(rotY, -0.55, lihatKulkas);
    return {
      pos: [lerp(0.75, 0.82, turn), 0.15, z - tarik * 0.06], rotY, tampak: true, basah: 0,
      expr: f < SLAM ? "senang" : f < K(0, "oleh") ? (f < SLAM + 16 ? "kaget" : "panik") : "kaget",
      lirik: f >= K(0, "oleh") ? -0.6 : 0.6,
      pose: { hop, squash: f >= SLAM && f < SLAM + 4 ? 0.88 : 1, armR: f > 30 && f < K(0, "oleh") ? [1.35 + tarik * 0.2, -0.1] : f < SLAM ? [0.4, 0.5] : [0.3, 0.3], armL: f < SLAM ? [0.4, 0.5] : [0.6 + hop * 3, 0.6], lean: -tarik * 0.12 },
    };
  }
  // SAAT INI (setelah kilas balik)
  const basah = f >= K(4, "penyiram") + 14 ? 1 : 0;
  if (f < LARI0) {
    const tarik = f < K(4, "penyiram") ? Math.abs(Math.sin((f - FB1) * 0.35)) : 0;
    const semprot = f >= K(4, "penyiram") + 12;
    return {
      pos: [0.9, 0.15, 3.85 - tarik * 0.06 + (semprot ? 0.15 : 0)], rotY: semprot ? 0.5 : f < K(4, "penyiram") ? Math.PI * 0.95 : 0.8, tampak: true, basah,
      expr: semprot ? "kaget" : f >= K(4, "terkunci") ? "panik" : "datar", lirik: semprot ? 0.5 : 0,
      pose: { armR: semprot ? [2.3, 0.4] : [1.35 + tarik * 0.2, -0.1], armL: semprot ? [2.0, 0.5] : [0.3, 0.3], lean: semprot ? -0.15 : -tarik * 0.12 },
    };
  }
  // lari keliling halaman dikejar robot
  const th = TH0 + (Math.min(f, LARI1) - LARI0) * OMEGA;
  const masuk = smooth((f - LARI0) / 12);
  const pc = lingkar(th);
  let pos: Vec3 = [lerp(0.9, pc[0], masuk), lerp(0.15, 0, masuk), lerp(4.0, pc[2], masuk)];
  let rotY = Math.atan2(-Math.sin(th), Math.cos(th)) + (masuk < 1 ? 0 : 0);
  // arah singgung lingkaran (berlawanan jarum jam dilihat dari atas): d/dth = (-sin, cos)
  rotY = Math.atan2(-Math.sin(th), Math.cos(th));
  let walk = (f - LARI0) * 0.75;
  let run = 1;
  if (f >= LARI1) {
    // berhenti di teras kanan, basah kuyup, menunggu
    const t = smooth((f - LARI1) / 16);
    pos = [lerp(pc[0], DIMAS_AKHIR[0], t), lerp(0, DIMAS_AKHIR[1], t), lerp(pc[2], DIMAS_AKHIR[2], t)];
    rotY = lerp(rotY, f >= LS[7] - 4 ? -0.3 : -0.65, t);
    walk = t < 1 ? walk : -1;
    run = 1 - t;
  }
  const hops = [K(4, "keliling"), K(5, "taman") + 8, K(5, "turun"), K(7, "tetangga") + 8];
  let hop = 0;
  for (const h of hops) if (f >= h && f < h + 10) hop = Math.max(hop, Math.sin(((f - h) / 10) * Math.PI) * 0.28);
  const akhir = f >= K(7, "tetangga");
  return {
    pos, rotY, tampak: true, basah,
    expr: akhir ? "kaget" : f >= K(6, "tetangganya") ? "datar" : "panik",
    lirik: f >= LARI1 ? -0.4 : 0.8,
    mouth: akhir ? 0.9 : 0,
    pose: { walk: walk >= 0 ? walk : -1, run, hop, armL: f >= LARI1 ? [akhir ? 0.5 : 0.25, akhir ? 0.9 : 0.3] : undefined, armR: f >= LARI1 ? [akhir ? 0.5 : 0.25, akhir ? 0.9 : 0.3] : undefined, lean: f < LARI1 ? 0.18 : 0 },
  };
};

/* ---------------------------------------------------------------- Pak Tetangga */
const JALUR_T: [number, Vec3][] = [
  [K(5, "lampu"), TETANGGA_TERAS],
  [K(5, "lampu") + 40, [13.0, 0, 10.3]],
  [LS[6] + 20, [1.45, 0, 10.3]],
  [K(6, "tetangganya") - 3, [0.78, 0.15, 4.2]],
];
const tetangga = (f: number): Keadaan => {
  const dance = f * 0.47; // ±2 langkah per ketukan 132 bpm
  if (f < JALUR_T[0][0]) {
    return { pos: TETANGGA_TERAS, rotY: 0.2 + Math.sin(f * 0.05) * 0.3, tampak: true, expr: "senang", pose: { dance } };
  }
  for (let i = 1; i < JALUR_T.length; i++) {
    const [t1, p1] = JALUR_T[i], [t0, p0] = JALUR_T[i - 1];
    if (f < t1) {
      const u = (f - t0) / (t1 - t0);
      const pos: Vec3 = [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)];
      return { pos, rotY: Math.atan2(p1[0] - p0[0], p1[2] - p0[2]), tampak: true, expr: "senang", pose: { walk: f * 0.55, dance: Math.sin(f * 0.47) > 0 ? dance : undefined } };
    }
  }
  // di pintu: tekan kunci, pintu terbuka, joget, lalu ke kulkas
  const tk = K(6, "tetangganya");
  const keKulkas0 = LS[7] - 2, keKulkas1 = K(7, "cuma");
  if (f < keKulkas0) {
    const tekan = f < tk + 10 ? Math.sin(clamp01((f - tk + 3) / 13) * Math.PI) : 0;
    const balik = smooth((f - tk - 12) / 10);
    return {
      pos: JALUR_T[3][1], rotY: lerp(Math.PI, 0.25, balik), tampak: true, expr: "senang", mouth: f >= K(6, "joget") ? Math.abs(Math.sin(f * 0.5)) * 0.6 : 0,
      pose: balik > 0.5 ? { dance } : { armR: [1.4 * tekan + 0.2, 0.1], armL: [0.2, 0.25] },
    };
  }
  const u = smooth((f - keKulkas0) / (keKulkas1 - keKulkas0));
  const p0 = JALUR_T[3][1], p1: Vec3 = [0.35, 0.15, 4.55];
  const buka = f >= K(7, "dibuka") ? smooth((f - K(7, "dibuka")) / 10) : 0;
  return {
    pos: [lerp(p0[0], p1[0], u), 0.15, lerp(p0[2], p1[2], u)], rotY: lerp(0.25, -2.45, u), tampak: true, expr: "senang", mouth: f >= K(7, "oleh") ? 0.5 : 0,
    pose: u < 1 ? { walk: f * 0.5 } : { armR: [1.2 + buka * 0.3, -0.2 - buka * 0.4], armL: [0.3 + (f >= K(7, "tetangga") ? 2.0 : 0), 0.4], dance: f >= K(7, "tetangga") + 6 ? dance : undefined },
  };
};

/* ---------------------------------------------------------------- robot vakum */
const robot = (f: number): { pos: Vec3; rotY: number; tampak: boolean; led: boolean } => {
  const r0 = K(4, "robot");
  if (f < r0) return { pos: [GARASI[0], 0, 1.6], rotY: 0, tampak: false, led: false };
  const keluar = r0 + 22;
  if (f < keluar) {
    const u = smooth((f - r0) / 22);
    return { pos: [lerp(GARASI[0], 2.4, u), 0, lerp(2.4, 5.6, u)], rotY: Math.atan2(2.4 - GARASI[0], 5.6 - 2.4) * 0.7, tampak: true, led: true };
  }
  if (f < LARI1 + 10) {
    const th = TH0 + (Math.max(f - 6, LARI0) - LARI0) * OMEGA - 0.75;
    const p = lingkar(th);
    const u = smooth((f - keluar) / 14);
    return { pos: [lerp(2.4, p[0], u), 0, lerp(5.6, p[2], u)], rotY: Math.atan2(-Math.sin(th), Math.cos(th)), tampak: true, led: Math.floor(f / 4) % 2 === 0 };
  }
  // menyundul tumit Dimas berulang di teras
  const s = Math.sin((f - LARI1) * 0.4);
  return { pos: [DIMAS_AKHIR[0] + 0.15 + s * 0.06, 0, DIMAS_AKHIR[2] + 0.42], rotY: Math.PI + s * 0.2, tampak: true, led: Math.floor(f / 4) % 2 === 0 };
};

/* ---------------------------------------------------------------- layar laptop (gag IP) */
const layarCache = new Map<string, THREE.CanvasTexture>();
function texLaptop(f: number) {
  let st = "kode";
  let prog = 0;
  if (f >= K(3, "yang")) st = "salah";
  else if (f >= LS[3]) st = f >= K(3, "ip") ? "ip2" : f >= K(3, "angka") ? "ip1" : "ip0";
  else if (f >= K(2, "beres")) st = "beres";
  else if (f >= K(2, "enter")) { st = "retas"; prog = Math.round(clamp01((f - K(2, "enter")) / (K(2, "beres") - K(2, "enter"))) * 10); }
  else if (f >= K(2, "tiga")) st = `klik${(f >= K(2, "tiga") + 3 ? 1 : 0) + (f >= K(2, "klik") + 3 ? 1 : 0) + (f >= K(2, "satu") + 3 ? 1 : 0)}`;
  else if (f >= LS[2]) st = "target";
  const scroll = st === "kode" ? Math.floor(f / 3) % 12 : 0;
  const glitch = st === "salah" ? Math.floor(f / 3) % 3 : 0;
  const key = `${st}${prog}${scroll}${glitch}`;
  const hit = layarCache.get(key);
  if (hit) return hit;
  const t = canvasTex(768, 512, (c) => {
    const W = 768, H = 512;
    c.fillStyle = st === "salah" ? "#3a0a0e" : "#0c1418";
    c.fillRect(0, 0, W, H);
    c.font = "700 30px monospace";
    c.textBaseline = "top";
    if (st === "kode") {
      c.fillStyle = "#3ee07a";
      for (let i = 0; i < 12; i++) {
        const n = (i + scroll) % 12;
        c.globalAlpha = 0.5 + 0.5 * (i / 12);
        c.fillText(["> scan jaringan --kompleks", "  192.168.1.11  RUMAH_11", "  192.168.1.12  RUMAH_12", "  192.168.1.13  RUMAH_13", "> ssh rumahpintar", "  akses: ...", "> ./matikan_dangdut.sh", "  speaker: DITEMUKAN", "> sudo hack --yakin", "  ########....", "> ping tetangga", "  balasan: DANGDUT"][n], 24, 24 + i * 38);
      }
      c.globalAlpha = 1;
      return;
    }
    // jendela aplikasi
    c.fillStyle = "#16232a";
    c.fillRect(20, 20, W - 40, H - 40);
    c.fillStyle = "#e84a5f"; c.beginPath(); c.arc(46, 44, 9, 0, 7); c.fill();
    c.fillStyle = "#f0c040"; c.beginPath(); c.arc(74, 44, 9, 0, 7); c.fill();
    c.fillStyle = "#3ee07a"; c.beginPath(); c.arc(102, 44, 9, 0, 7); c.fill();
    c.fillStyle = "#9fb6c0"; c.font = "700 26px monospace"; c.fillText("RUMAH PINTAR HACK v1.0", 130, 30);
    const ipTeks = (x: number, y: number, size: number, merah: boolean) => {
      c.font = `900 ${size}px monospace`;
      c.fillStyle = "#e9f2f5";
      const a = "192.168.1.1";
      c.fillText(a, x, y);
      const w = c.measureText(a).width;
      c.fillStyle = merah ? "#ff4a4a" : "#e9f2f5";
      c.fillText("2", x + w, y);
      if (merah) {
        const w2 = c.measureText("2").width;
        c.strokeStyle = "#ff4a4a"; c.lineWidth = 7;
        c.beginPath(); c.ellipse(x + w + w2 / 2, y + size * 0.55, w2 * 0.95, size * 0.7, 0, 0, 7); c.stroke();
      }
    };
    if (st === "target" || st.startsWith("klik") || st === "retas" || st === "beres") {
      c.fillStyle = "#9fb6c0"; c.font = "700 28px monospace"; c.fillText("TARGET:", 44, 86);
      c.fillStyle = "#f0c040"; c.font = "900 34px sans-serif"; c.fillText("Rumah Pak Tetangga", 170, 82);
      c.fillStyle = "#9fb6c0"; c.font = "700 28px monospace"; c.fillText("IP:", 44, 136);
      ipTeks(110, 130, 40, false);
      const opsi = ["SPEAKER  -> MATI", "PINTU    -> KUNCI", "PENYIRAM -> NYALA"];
      const n = st.startsWith("klik") ? Number(st.slice(4)) : st === "target" ? 0 : 3;
      opsi.forEach((o, i) => {
        const y = 200 + i * 62;
        c.fillStyle = i < n ? "#1f6b3e" : "#22333b";
        c.fillRect(44, y, 520, 50);
        c.fillStyle = "#e9f2f5"; c.font = "700 28px monospace"; c.fillText(o, 64, y + 10);
        if (i < n) { c.strokeStyle = "#3ee07a"; c.lineWidth = 8; c.beginPath(); c.moveTo(590, y + 26); c.lineTo(608, y + 42); c.lineTo(640, y + 8); c.stroke(); }
      });
      if (st === "retas" || st === "beres") {
        c.fillStyle = "#22333b"; c.fillRect(44, 400, W - 88, 44);
        c.fillStyle = st === "beres" ? "#3ee07a" : "#f0c040"; c.fillRect(44, 400, (W - 88) * (st === "beres" ? 1 : prog / 10), 44);
        c.fillStyle = "#0c1418"; c.font = "900 30px sans-serif"; c.fillText(st === "beres" ? "BERHASIL!" : `MERETAS... ${prog * 10}%`, 60, 406);
      }
      return;
    }
    if (st.startsWith("ip")) {
      c.fillStyle = "#9fb6c0"; c.font = "700 30px monospace"; c.fillText("ALAMAT IP TARGET:", 44, 96);
      ipTeks(44, 160, 92, st !== "ip0");
      if (st === "ip2") {
        c.fillStyle = "#f0c040"; c.font = "900 36px sans-serif";
        c.fillText("Rumah Pak Tetangga = ...1.13", 44, 330);
        c.fillStyle = "#ff8a8a"; c.fillText("Rumah KAMU      = ...1.12", 44, 384);
      }
      return;
    }
    // salah: terhubung ke rumah sendiri
    c.fillStyle = "#ff4a4a";
    c.fillRect(20 + glitch * 6, 120, W - 40, 150);
    c.fillStyle = "#ffffff"; c.font = "900 50px sans-serif"; c.textAlign = "center";
    c.fillText("TERHUBUNG:", W / 2 + glitch * 4, 140);
    c.fillText("RUMAH DIMAS (No. 12)", W / 2 - glitch * 3, 200);
    c.font = "700 30px monospace"; c.fillStyle = "#ffb0b0";
    c.fillText("speaker: MATI  pintu: TERKUNCI", W / 2, 320);
    c.fillText("penyiram: NYALA  robot: BURU", W / 2, 366);
  });
  layarCache.set(key, t);
  return t;
}

/* ---------------------------------------------------------------- layar kulkas (wajah + status) */
function texKulkas(st: string, blink: boolean) {
  const key = st + blink;
  const hit = layarCache.get(key);
  if (hit) return hit;
  const t = canvasTex(512, 384, (c) => {
    const W = 512, H = 384;
    c.fillStyle = st === "marah" || st === "tolak" ? "#2a0d12" : st === "milik" || st === "halo" ? "#2a0f22" : "#0e1c26";
    c.fillRect(0, 0, W, H);
    c.lineCap = "round";
    const merah = st === "marah" || st === "tolak";
    const col = merah ? "#ff4d5e" : st === "milik" || st === "halo" ? "#ff7ab6" : "#5fd7ff";
    c.strokeStyle = c.fillStyle = col;
    c.lineWidth = 16;
    const hati = (x: number, y: number, s: number) => {
      c.beginPath(); c.moveTo(x, y + s * 0.35);
      c.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.45, y - s, x, y - s * 0.45);
      c.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.4, x, y + s * 0.35); c.fill();
    };
    if (st === "senyum") {
      [[176, 130], [336, 130]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y + 16, 34, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); });
      c.beginPath(); c.arc(256, 190, 70, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    } else if (merah) {
      // mata marah miring + mulut datar
      c.beginPath(); c.moveTo(120, 90); c.lineTo(220, 130); c.stroke();
      c.beginPath(); c.moveTo(392, 90); c.lineTo(292, 130); c.stroke();
      if (!blink) { c.beginPath(); c.arc(185, 160, 22, 0, 7); c.fill(); c.beginPath(); c.arc(327, 160, 22, 0, 7); c.fill(); }
      c.beginPath(); c.moveTo(200, 232); c.lineTo(312, 232); c.stroke();
    } else {
      hati(176, 150, 64); hati(336, 150, 64);
      c.beginPath(); c.arc(256, 200, 60, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    }
    c.textAlign = "center"; c.textBaseline = "middle";
    if (st === "marah" || st === "tolak") {
      c.fillStyle = "#ff4d5e"; c.fillRect(0, H - 92, W, 92);
      c.fillStyle = "#ffffff"; c.font = "900 52px sans-serif";
      c.fillText(st === "tolak" ? "BUKAN PEMILIK!" : "AKSES DITOLAK", W / 2, H - 46);
    } else if (st === "halo") {
      c.fillStyle = "#ffffff"; c.font = "900 54px sans-serif"; c.fillText("HALO, PAK!", W / 2, H - 50);
    } else if (st === "milik") {
      c.fillStyle = "#ff7ab6"; c.fillRect(0, H - 120, W, 120);
      c.fillStyle = "#ffffff"; c.font = "900 40px sans-serif";
      c.fillText("PEMILIK BARU:", W / 2, H - 88);
      c.font = "900 48px sans-serif"; c.fillText("PAK TETANGGA", W / 2, H - 38);
    }
  });
  layarCache.set(key, t);
  return t;
}
const statusKulkas = (f: number) => {
  if (f < SLAM) return "senyum";
  if (f < FB0) return "marah";
  if (f < K(6, "tetangganya")) return "marah";
  if (f < K(7, "kulkasnya")) return "halo";
  if (f < K(7, "dibuka") - 4) return "tolak";
  return "milik";
};

/* ---------------------------------------------------------------- efek: air penyiram, percikan, not dangdut */
const AIR = new THREE.MeshStandardMaterial({ color: "#bfe6ff", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.6 });
const TETES = new THREE.SphereGeometry(1, 8, 6);
/** pancaran air parabola dari nosel ke sasaran (sasaran bisa berputar) */
const Pancaran: React.FC<{ f: number; dari: Vec3; ke: (f: number) => Vec3; n?: number; t0: number; t1: number; tinggi?: number }> = ({ f, dari, ke, n = 90, t0, t1, tinggi = 0.6 }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.Matrix4(), []);
  React.useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const aktif = f >= t0 && f < t1;
    for (let i = 0; i < n; i++) {
      const life = 16; // frame terbang
      const born = Math.floor((f - i * (life / n)) / life) * life + i * (life / n);
      const age = (f - born) / life;
      const T = ke(born);
      const tt = age;
      const p: Vec3 = [lerp(dari[0], T[0], tt), lerp(dari[1] + 0.18, T[1], tt) + Math.sin(tt * Math.PI) * tinggi, lerp(dari[2], T[2], tt)];
      const jitter = (rnd(i * 3.7) - 0.5) * 0.08;
      const r = aktif && born >= t0 ? 0.006 + rnd(i) * 0.007 : 0;
      m.compose(new THREE.Vector3(p[0] + jitter, p[1] + jitter * 0.5, p[2] - jitter), new THREE.Quaternion(), new THREE.Vector3(r, r * 1.8, r));
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[TETES, AIR, n]} frustumCulled={false} />;
};
/** percikan air di titik benturan (antisipasi -> lontar -> jatuh) */
const Percik: React.FC<{ f: number; t0: number; at: Vec3; n?: number; power?: number; seed?: number }> = ({ f, t0, at, n = 60, power = 2.6, seed = 1 }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const t = (f - t0) / FPS;
  React.useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * Math.PI * 2, el = 0.3 + rnd(seed + i * 2.7) * 1.0, v = power * (0.4 + rnd(seed + i * 4.1) * 0.8);
      const tt = Math.max(0, t - rnd(seed + i * 9.3) * 0.05);
      const y = at[1] + Math.sin(el) * v * tt - 4.9 * tt * tt;
      const r = t < 0 || t > 1.2 || y < 0 ? 0 : 0.007 + rnd(seed + i * 6.6) * 0.01;
      m.compose(new THREE.Vector3(at[0] + Math.cos(a) * Math.cos(el) * v * tt, y, at[2] + Math.sin(a) * Math.cos(el) * v * tt + 0.3 * tt), new THREE.Quaternion(), new THREE.Vector3(r, r * 1.4, r));
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[TETES, AIR, n]} frustumCulled={false} />;
};
const notTex = (warna: string) => canvasTex(128, 128, (c) => {
  c.clearRect(0, 0, 128, 128);
  c.fillStyle = warna; c.strokeStyle = "#1b1410"; c.lineWidth = 6;
  c.beginPath(); c.ellipse(46, 96, 22, 16, -0.4, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(96, 84, 22, 16, -0.4, 0, 7); c.fill(); c.stroke();
  c.fillRect(62, 20, 10, 78); c.fillRect(110, 10, 10, 76);
  c.beginPath(); c.moveTo(62, 20); c.lineTo(120, 10); c.lineTo(120, 32); c.lineTo(62, 42); c.closePath(); c.fill(); c.stroke();
});
/** not musik melayang naik dari sumber dangdut */
const NotMusik: React.FC<{ f: number; dari: Vec3; t0: number; t1: number; n?: number; seed?: number }> = ({ f, dari, t0, t1, n = 8, seed = 1 }) => {
  const tex = useMemo(() => [notTex("#ff7ab6"), notTex("#ffd24a"), notTex("#6ee0ff")], []);
  if (f < t0 || f > t1 + 40) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const life = 40;
        const age = ((f - t0 + i * (life / n)) % life) / life;
        const born = f - age * life;
        if (born < t0 || born > t1) return null;
        const s = 0.32 * Math.sin(Math.min(1, age * 3) * Math.PI * 0.5) * (1 - age * 0.3);
        return (
          <sprite key={i} position={[dari[0] + (rnd(seed + i) - 0.5) * 1.2 + Math.sin(age * 6 + i) * 0.2, dari[1] + age * 2.2, dari[2] + rnd(seed + i * 3) * 0.6]} scale={[s, s, 1]}>
            <spriteMaterial map={tex[i % 3]} transparent opacity={1 - age} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- subtitle pop 1–3 kata + aksen kuning */
type Chunk = { t: string; a: number; b: number; key?: string };
const KEYS = ["kulkasnya", "hacker", "dangdut", "enter", "angka", "sendiri", "terkunci", "penyiram", "robot", "garasi", "joget", "tetangga"];
const nw = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const isKey = (w: { w: string; line: number }) => KEYS.includes(nw(w.w)) && !(nw(w.w) === "sendiri" && w.line === 0);
const SUBS: Chunk[] = (() => {
  const out: Chunk[] = [];
  let cur: typeof WORDS = [];
  const flush = () => { if (cur.length) { const kk = cur.find(isKey); out.push({ t: cur.map((x) => x.w).join(" "), a: cur[0].from, b: 0, key: kk?.w }); cur = []; } };
  WORDS.forEach((x) => {
    const key = isKey(x);
    if (key || cur.length >= 3 || (cur.length >= 1 && cur.map((c) => c.w).join(" ").length + x.w.length > 15) || (cur.length && cur[cur.length - 1].line !== x.line)) flush();
    cur.push(x);
    if (key || /[.,!?…:]$/.test(x.w)) flush();
  });
  flush();
  out.forEach((c, i) => { c.b = i + 1 < out.length ? Math.min(out[i + 1].a, c.a + 45) : TOTAL; });
  return out;
})();
const Subtitle: React.FC = () => {
  const f = useCurrentFrame();
  const c = SUBS.find((s) => f >= s.a && f < s.b);
  if (!c) return null;
  const pop = interpolate(f - c.a, [0, 3], [1.18, 1], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) * (1 - x) });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1300, textAlign: "center", transform: `scale(${pop})`, transformOrigin: "50% 50%" }}>
        {c.t.split(" ").map((w, i) => {
          const kk = c.key === w ? clamp01((f - c.a) / 8) * (1 - clamp01((f - (c.b - 9)) / 9)) : 0;
          return (
            <span key={i} style={{ fontFamily, fontWeight: 800, fontSize: 86, color: `rgb(255,${lerp(255, 214, kk)},${lerp(255, 40, kk)})`, margin: "0 12px", WebkitTextStroke: "7px #16110c", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.35)" }}>
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const sky = useMemo(skyMat, []);
  const cam = camAt(f);
  const fb = kilasBalik(f);
  const sun = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffc98c", 4.0);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    Object.assign(l.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 120 });
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 4;
    return l;
  }, []);
  // bayangan mengikuti titik pandang kamera (dunia lebar, peta bayangan tetap tajam)
  const c0 = cam.look;
  sun.position.set(c0[0] + SUN[0] * 40, c0[1] + SUN[1] * 40, c0[2] + SUN[2] * 40);
  sun.target.position.set(c0[0], c0[1], c0[2]);
  sun.target.updateMatrixWorld();

  const D = dimas(f);
  const T = tetangga(f);
  const R = robot(f);
  const blink = (s: number) => (f + s) % 97 > 92;
  const party = pesta(f);
  const beat = party * ketukan(f);
  const hue = (f * 0.03) % 1;
  const warnaPesta = new THREE.Color().setHSL(hue, 0.9, 0.55);
  const laptopTex = texLaptop(f);
  const kulkasTex = texKulkas(statusKulkas(f), blink(11));
  const pintuKulkas = f >= K(7, "dibuka") ? -1.75 * smooth((f - K(7, "dibuka")) / 12) : 0;
  const getar = (t0: number, t1: number, amp: number) => (f >= t0 && f < t1 ? Math.sin(f * 2.9) * amp : 0);
  const getar13 = getar(K(1, "tetangganya"), LS[2], 0.012) + getar(K(1, "kaca"), LS[2], 0.02);
  const getar12 = beat * 0.02 + getar(K(1, "kaca"), LS[2], 0.012);
  // grading per babak: hook netral -> kilas balik sepia -> kacau netral -> pesta magenta -> payoff hangat
  const grade = fb
    ? { shadows: "#4a3c50", highlights: "#ffd9a0", amount: 0.42 }
    : f >= K(5, "speaker") && f < LS[6]
      ? { shadows: "#55306a", highlights: "#ffb4dc", amount: 0.22 + party * 0.18 }
      : f >= LS[6]
        ? { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.34 }
        : { shadows: "#3c4c70", highlights: "#f4e6cc", amount: 0.22 };
  const sprinkA = (t: number): Vec3 => (t < K(4, "robot") ? [0.95, 1.55, 3.95] : [1.9 + Math.cos(t * 0.12) * 2.2, 0.0, 5.5 + Math.sin(t * 0.12) * 2.2]);
  const sprinkB = (t: number): Vec3 => [-3.1 + Math.cos(t * 0.1 + 1) * 2.4, 0, 6.1 + Math.sin(t * 0.1 + 1) * 2.4];
  const nyembur = K(4, "penyiram");
  const naikPenyiram = smooth((f - nyembur + 4) / 5);
  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={["#f0c999", 0.0085]} />
      <hemisphereLight args={["#9cc4e8", "#8c9a5a", 0.9]} />
      <primitive object={sun} />
      <primitive object={sun.target} />
      <Dunia f={f} sky={sky} />

      {/* ---------- rumah No. 12: pintu, kunci pintar, kaca dapur, garasi, lampu dalam */}
      <group position={DOOR_HINGE} rotation={[0, sudutPintu(f), 0]}>
        <Aset path={RP + "pintu.glb"} position={[0.49, 0, 0]} scale={[1, 0.94, 1]}>
          <mesh position={[0.36, 1.26, 0.026]}>
            <planeGeometry args={[0.05, 0.09]} />
            <meshBasicMaterial color={kunciMerah(f) ? "#ff3040" : "#40ff80"} toneMapped={false} />
          </mesh>
        </Aset>
      </group>
      {/* kaca jendela dapur (bergetar saat dangdut) */}
      <mesh position={[2.7 + getar12 * 0.3, 1.625, 3.12]} scale={[1 + Math.abs(getar12), 1, 1]}>
        <planeGeometry args={[1.4, 1.25]} />
        <meshStandardMaterial color={party > 0.2 ? warnaPesta : "#3a4a5a"} emissive={warnaPesta} emissiveIntensity={party * 0.9 * (0.5 + beat)} roughness={0.08} metalness={0.3} />
      </mesh>
      {/* pintu garasi gulung + garasi gelap di dalam */}
      <group position={[GARASI[0], 2.4, GARASI[2] - 0.04]}>
        <Aset path={RP + "pintu_garasi.glb"} position={[0, -2.36 * (1 - garasiU(f)), 0]} scale={[1, Math.max(0.02, 1 - garasiU(f)), 1]} />
      </group>
      <mesh position={[GARASI[0], 1.2, 0.2]}><boxGeometry args={[3.2, 2.4, 0.1]} /><meshStandardMaterial color="#2a2622" roughness={1} /></mesh>
      {/* kamar Dimas: perabot, laptop berlayar, lampu meja; lampu pesta saat dangdut */}
      <Aset path={INT + "Desk.glb"} position={MEJA} rotation={[0, Math.PI, 0]} scale={[1.4, 1.45, 1.5]} />
      <Aset path={INT + "OfficeChair.glb"} position={KURSI} scale={1.45} />
      <Aset path={INT + "Bed_Single.glb"} position={[-3.2, 0.15, -1.9]} rotation={[0, Math.PI / 2, 0]} />
      <Aset path={INT + "Bookshelf.glb"} position={[-1.2, 0.15, -2.8]} scale={0.85} />
      <Aset path={INT + "Houseplant_1.glb"} position={[-3.5, 0.15, 2.7]} scale={1.3} />
      <Aset path={INT + "Light_Desk.glb"} position={[-1.85, 0.89, 2.7]} rotation={[0, Math.PI, 0]} scale={1.4} />
      <Aset path={RP + "laptop.glb"} position={LAPTOP} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.129, -0.104]} rotation={[-0.26, 0, 0]}>
          <planeGeometry args={[0.3, 0.2]} />
          <meshBasicMaterial map={laptopTex} toneMapped={false} />
        </mesh>
      </Aset>
      <pointLight position={[-2.3, 2.5, 0.6]} color={party > 0.1 ? warnaPesta : "#ffd7a0"} intensity={fb ? 4.5 : 2.2 + party * 8 * (0.4 + beat)} distance={7} decay={1.6} />
      <pointLight position={[LAYAR_LAPTOP[0], LAYAR_LAPTOP[1], LAYAR_LAPTOP[2] - 0.3]} color={f >= K(3, "yang") && fb ? "#ff5060" : "#8fd8ff"} intensity={fb ? 1.6 : 0} distance={2.2} decay={2} />
      {/* kulkas pintar di teras: pintu atas berengsel + layar wajah */}
      <Aset path={RP + "kulkas.glb"} position={KULKAS}>
        <group position={[-0.39, 0.65, 0.35]} rotation={[0, pintuKulkas, 0]}>
          <Aset path={RP + "kulkas_pintu.glb"} position={[0.39, 0, 0]}>
            <mesh position={[-0.08, 0.77, 0.013]}>
              <planeGeometry args={[0.38, 0.285]} />
              <meshBasicMaterial map={kulkasTex} toneMapped={false} />
            </mesh>
          </Aset>
        </group>
        {pintuKulkas < -0.05 && (
          <>
            <pointLight position={[0, 1.3, 0.5]} color="#e8f6ff" intensity={2.5} distance={2.5} decay={2} />
            {[[-0.18, 0.96], [0.0, 0.96], [0.18, 1.26], [-0.1, 1.56]].map(([x, y], i) => (
              <mesh key={i} position={[x, y + 0.11, 0.02]} castShadow><cylinderGeometry args={[0.035, 0.035, 0.22, 12]} /><meshStandardMaterial color={["#e85a3a", "#3ab0e8", "#f0c040", "#7ad04a"][i]} roughness={0.2} /></mesh>
            ))}
          </>
        )}
      </Aset>
      {/* speaker pintar Dimas (ikut berdangdut) & speaker pesta tetangga */}
      <Aset path={RP + "speaker.glb"} position={SPEAKER12} scale={[1, 1 + beat * 0.05, 1 + beat * 0.08]} />
      <Aset path={RP + "speaker.glb"} position={SPEAKER13} rotation={[0, 0.25, 0]} scale={[1, 1 + (f < K(5, "lampu") ? ketukan(f + 3) * 0.05 : 0), 1]} />
      {/* kaca jendela rumah No. 13 (bergetar "sampai kaca bergetar") */}
      {[[11.7, 1.625, 2.0, 1.45], [16.7, 1.625, 1.4, 1.25]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x + getar13 * 0.4, y + getar13 * 0.2, 3.12]} rotation={[getar13 * 0.4, 0, getar13]}>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial color="#3a4a5a" roughness={0.08} metalness={0.3} />
        </mesh>
      ))}
      {/* lampu taman berkedip */}
      {LAMPU.map((p, i) => (
        <Aset key={i} path={RP + "lampu_taman.glb"} position={p}>
          <mesh position={[0, 0.76, 0]}>
            <sphereGeometry args={[0.075, 14, 10]} />
            <meshBasicMaterial color={new THREE.Color("#ffd27a").multiplyScalar(0.4 + lampuNyala(f, i) * 2.2)} toneMapped={false} />
          </mesh>
        </Aset>
      ))}
      {/* penyiram muncul dari rumput, menyembur ke muka Dimas lalu berputar */}
      {PENYIRAM.map((p, i) => (
        <Aset key={i} path={RP + "penyiram.glb"} position={[p[0], -0.16 + 0.16 * naikPenyiram, p[2]]} rotation={[0, f * 0.12 * (i ? -1 : 1), 0]} />
      ))}
      {!fb && f >= nyembur && <Pancaran f={f} dari={PENYIRAM[0]} ke={sprinkA} t0={nyembur} t1={TOTAL} tinggi={0.55} />}
      {!fb && f >= K(4, "robot") && <Pancaran f={f} dari={PENYIRAM[1]} ke={sprinkB} t0={K(4, "robot")} t1={TOTAL} n={70} tinggi={0.7} />}
      {!fb && <Percik f={f} t0={nyembur + 12} at={[0.95, 1.55, 3.98]} n={70} power={2.2} seed={7} />}
      {!fb && <Percik f={f} t0={K(4, "keliling")} at={[D.pos[0], 0.1, D.pos[2]]} n={40} power={1.8} seed={19} />}
      {/* debu kusen saat pintu dibanting */}
      <Debu f={f} t0={SLAM} at={[0.7, 0.2, 3.35]} n={10} size={0.9} color="#e8dcc4" seed={3} />
      <Debu f={f} t0={K(5, "garasi") + 10} at={[5.8, 0.05, 3.4]} n={8} size={1.0} color="#d8ccb4" seed={8} />
      {/* not dangdut: rumah tetangga (kilas balik & awal), rumah Dimas (pesta) */}
      <NotMusik f={f} dari={[SPEAKER13[0], 1.3, SPEAKER13[2] + 0.4]} t0={0} t1={K(5, "lampu")} n={7} seed={2} />
      <NotMusik f={f} dari={[-2.3, 1.6, 3.4]} t0={K(5, "speaker")} t1={TOTAL} n={9} seed={5} />
      <NotMusik f={f} dari={[SPEAKER12[0], 1.2, SPEAKER12[2] + 0.4]} t0={K(5, "speaker")} t1={TOTAL} n={7} seed={9} />

      {/* ---------- tokoh */}
      {D.tampak && (
        <Tokoh gaya="dimas" f={f} position={D.pos} rotY={D.rotY} pose={D.pose} basah={D.basah} wajah={{ expr: D.expr, mouth: D.mouth ?? 0, blink: blink(0), lirik: D.lirik }} />
      )}
      {T.tampak && (
        <Tokoh gaya="tetangga" f={f} position={T.pos} rotY={T.rotY} pose={T.pose} wajah={{ expr: T.expr, mouth: T.mouth ?? bicara(f, -1), blink: blink(40), lirik: 0 }} />
      )}
      {R.tampak && (
        <group position={R.pos} rotation={[0, R.rotY, 0]}>
          <Aset path={RP + "robot_vakum.glb"} />
          <mesh position={[0, 0.1, 0.09]}><sphereGeometry args={[0.018, 10, 8]} /><meshBasicMaterial color={R.led ? "#ff3040" : "#601018"} toneMapped={false} /></mesh>
        </group>
      )}

      <CinePost
        look={{
          exposure: 1.08,
          env: 0.55,
          envMap: env,
          ao: 1.6,
          aoRadius: 1.0,
          bloom: 0.26,
          dof: { focus: cam.look, range: cam.fov < 28 ? 2.2 : 7, blur: cam.fov < 28 ? 4.0 : 2.4 },
          vignette: { offset: 0.32, darkness: fb ? 0.55 : 0.38 },
          grade,
        }}
      />
    </>
  );
};

export const RumahPintar: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 34, near: 0.05, far: 900, position: [3.5, 1, 8.8] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Subtitle />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile("audio/rumah_pintar.wav")} />}
    </AbsoluteFill>
  );
};

/** lembar kontak 18 frame (QA): tiap shot + momen kata kunci */
export const RUMAH_PINTAR_PICKS = [
  0, SLAM, 40, K(0, "kulkasnya") + 8, K(1, "hacker") + 6, K(1, "keras"), K(1, "kaca") + 6, K(2, "tiga"), K(2, "beres") + 4,
  K(3, "angka") + 10, K(3, "yang") + 10, K(3, "sendiri") + 6, K(4, "terkunci") + 4, K(4, "mukanya"), K(4, "mengejarnya") + 10,
  K(5, "garasi") + 12, K(5, "dangdut") + 6, K(6, "tetangganya") + 14, K(6, "joget") + 6, K(7, "kulkasnya") + 8, K(7, "tetangga") + 14,
];
export const PratinjauRumahPintar: React.FC = () => (
  <AbsoluteFill>
    {RUMAH_PINTAR_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={TOTAL} layout="none">
        <Gerbang i={i}>
          <RumahPintar withAudio={false} />
        </Gerbang>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const Gerbang: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === RUMAH_PINTAR_PICKS[i] ? <>{children}</> : null;
};
void KE;
