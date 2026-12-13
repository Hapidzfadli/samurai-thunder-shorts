/* ================================================================== */
/* KIT KAMPUNG MODERN — rumah minimalis, kendaraan Kenney (CC0) &     */
/* LATAR HIDUP (warga lalu-lalang, motor lewat, ayam). Standar:        */
/* rules/dunia-rame-modern.md. Semua fungsi murni dari frame `f`.      */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Glb } from "../../videos/uji-acuan/kit";
import { KartuHewan, type Hewan } from "../../videos/uji-acuan/hewan2d";
import { RetroCard, CARD, act } from "../../characters";
import type { RetroParams } from "../../characters";
import type { Vec3 } from "../../engine/types";
import { Bev, MotorMatic, ACOutdoor, PotTanaman, Parabola, Galon, KursiPlastik, Sandal } from "./props";

type P = { position?: Vec3; rotY?: number; scale?: number };

/* ---------------------------------------------------------------- RUMAH MINIMALIS (tipe 36 modern, 1–2 lantai) */
/** Fasad menghadap +z, lebar 7 m, kedalaman 6 m. Atap datar + list, jendela strip
 *  berkusen hitam, aksen kayu vertikal, carport kanopi, roster, nomor rumah. */
export const RumahMinimalis: React.FC<P & { cat?: string; aksen?: string; lantai?: 1 | 2; nomor?: string; f?: number; detail?: boolean }> = ({ position = [0, 0, 0], rotY = 0, scale = 1, cat = "#ecebe6", aksen = "#9a6a3e", lantai = 1, nomor = "12", f = 0, detail = true }) => {
  const H = lantai === 2 ? 6.4 : 3.6, W = 7, D = 6;
  const kayu = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 128; cv.height = 256; const c = cv.getContext("2d")!; for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? aksen : new THREE.Color(aksen).multiplyScalar(0.82).getStyle(); c.fillRect(i * 8, 0, 8, 256); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }, [aksen]);
  const nomorTex = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128; const c = cv.getContext("2d")!; c.fillStyle = "#1c1b22"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#f4f0e8"; c.font = "800 80px PoppinsXB, Arial Black"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nomor, 64, 70); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }, [nomor]);
  const Jendela: React.FC<{ at: Vec3; w: number; h: number }> = ({ at, w, h }) => (
    <group position={at}>
      <Bev s={[w + 0.12, h + 0.12, 0.08]} at={[0, 0, 0]} c="#1c1b22" r={0.02} />
      <mesh position={[0, 0, 0.045]}><planeGeometry args={[w, h]} /><meshStandardMaterial color="#7fb2d6" roughness={0.05} metalness={0.4} envMapIntensity={1.4} /></mesh>
      {Array.from({ length: Math.max(1, Math.round(w / 0.6)) - 1 }, (_, i) => <mesh key={i} position={[-w / 2 + ((i + 1) * w) / Math.round(w / 0.6), 0, 0.05]}><planeGeometry args={[0.04, h]} /><meshStandardMaterial color="#1c1b22" /></mesh>)}
    </group>
  );
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {/* lantai teras + badan */}
      <Bev s={[W + 0.4, 0.25, D + 1.6]} at={[0, 0.125, 0.8]} c="#cfcac0" r={0.04} rough={0.6} />
      <Bev s={[W, H, D]} at={[0, H / 2 + 0.25, -D / 2 + 0.5]} c={cat} r={0.05} rough={0.85} />
      {/* atap datar + list tebal (dak) */}
      <Bev s={[W + 0.5, 0.3, D + 0.6]} at={[0, H + 0.4, -D / 2 + 0.6]} c="#3a3e46" r={0.05} rough={0.6} />
      {/* blok aksen kayu (kiri) + pintu modern */}
      <mesh position={[-W / 2 + 1.2, (H + 0.25) / 2 + 0.12, 0.52]}><planeGeometry args={[2.0, H - 0.1]} /><meshStandardMaterial map={kayu} roughness={0.7} /></mesh>
      <Bev s={[1.0, 2.15, 0.08]} at={[-W / 2 + 1.2, 1.33, 0.56]} c="#2a2420" r={0.02} rough={0.5} />
      <Bev s={[0.04, 0.5, 0.05]} at={[-W / 2 + 1.55, 1.35, 0.62]} c="#c8ccd4" r={0.015} metal={0.8} rough={0.2} />
      {/* jendela strip besar */}
      <Jendela at={[1.3, 1.65, 0.52]} w={3.0} h={1.5} />
      {lantai === 2 && <><Jendela at={[-W / 2 + 1.2, 4.6, 0.6]} w={1.6} h={1.3} /><Jendela at={[1.3, 4.6, 0.52]} w={3.0} h={1.3} />
        <Bev s={[4.0, 0.12, 0.9]} at={[1.3, 3.75, 0.95]} c="#3a3e46" r={0.03} />
        {Array.from({ length: 14 }, (_, i) => <Bev key={i} s={[0.03, 0.9, 0.03]} at={[-0.65 + i * 0.3, 4.25, 1.38]} c="#1c1b22" r={0.01} shadow={false} />)}
        <Bev s={[4.0, 0.04, 0.04]} at={[1.3, 4.72, 1.38]} c="#1c1b22" r={0.015} /></>}
      {/* roster ventilasi */}
      {Array.from({ length: 6 }, (_, i) => <Bev key={`r${i}`} s={[0.22, 0.22, 0.06]} at={[0.35 + i * 0.38, H - 0.25, 0.54]} c="#d8d4cc" r={0.02} shadow={false} />)}
      {/* nomor rumah + lampu dinding */}
      <mesh position={[-W / 2 + 2.35, 2.1, 0.55]}><planeGeometry args={[0.3, 0.3]} /><meshStandardMaterial map={nomorTex} /></mesh>
      <Bev s={[0.1, 0.25, 0.12]} at={[-W / 2 + 2.35, 2.6, 0.58]} c="#1c1b22" r={0.03} />
      {detail && <>
        <ACOutdoor position={[3.0, 2.6, 0.55]} f={f} scale={0.9} />
        <Parabola position={[2.6, H + 0.55, -1.0]} rotY={-0.4} />
        <PotTanaman position={[-W / 2 + 0.35, 0.25, 1.0]} jenis="lidah" />
        <PotTanaman position={[-0.2, 0.25, 1.0]} jenis="bunga" pot="#2a2e36" />
        <PotTanaman position={[3.1, 0.25, 1.2]} jenis="palem" pot="#e8e4dc" />
        <Sandal position={[-W / 2 + 1.9, 0.25, 0.95]} />
        <Galon position={[-W / 2 + 2.3, 0.25, 0.9]} />
        <KursiPlastik position={[2.4, 0.25, 1.4]} rotY={-0.3} warna="#2f8a6a" tumpuk={3} />
      </>}
    </group>
  );
};

/* ---------------------------------------------------------------- KENDARAAN Kenney car-kit (CC0) — skala nyata */
export type JenisMobil = "sedan" | "van" | "delivery" | "taxi" | "police" | "ambulance" | "suv" | "suv-luxury" | "truck" | "sedan-sports" | "hatchback-sports" | "garbage-truck";
/** Model mentah: alas y=0, lebar x 1,5, panjang z 2,55 (sedan) … 3,25 (delivery), depan = +z.
 *  ×1,6 → sedan 4,1 m (proporsi mainan: lebar 2,4 m — jangan diparkir terlalu rapat).
 *  `stiker` = teks di kedua sisi bodi (mis. "LAB USUS"), digambar di kanvas. */
export const MobilKenney: React.FC<P & { jenis?: JenisMobil; stiker?: { teks: string; sub?: string; warna?: string; y?: number; h?: number } }> = ({ jenis = "sedan", position = [0, 0, 0], rotY = 0, scale = 1.6, stiker }) => {
  const tex = useMemo(() => {
    if (!stiker) return null;
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256; const c = cv.getContext("2d")!;
    c.fillStyle = "#f4f4f0"; c.fillRect(0, 0, 1024, 256); c.fillStyle = stiker.warna ?? "#2f6db5"; c.fillRect(0, 214, 1024, 42);
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = `800 ${stiker.sub ? 104 : 140}px PoppinsXB, Arial Black, sans-serif`; c.fillText(stiker.teks, 512, stiker.sub ? 84 : 112, 980);
    if (stiker.sub) { c.fillStyle = "#5a5a5a"; c.font = "700 48px PoppinsXB, Arial Black, sans-serif"; c.fillText(stiker.sub, 512, 172, 980); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [JSON.stringify(stiker)]); // eslint-disable-line react-hooks/exhaustive-deps
  const L = { sedan: 2.55, van: 2.75, delivery: 3.25 }[jenis as "sedan"] ?? 2.7;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Glb path={`models/kit/kenney/car-kit/${jenis}.glb`} scale={scale} />
      {tex && [1, -1].map((sd) => <mesh key={sd} position={[sd * 0.765 * scale, (stiker!.y ?? 0.62) * scale, -0.08 * scale]} rotation={[0, (sd * Math.PI) / 2, 0]}>
        <planeGeometry args={[L * 0.62 * scale, (stiker!.h ?? 0.36) * scale]} /><meshStandardMaterial map={tex} roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
      </mesh>)}
    </group>
  );
};

/* ---------------------------------------------------------------- LATAR HIDUP */
const CARD_LATAR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
export type Pejalan = { who: RetroParams; dari: Vec3; ke: Vec3; mulai: number; durasi: number; tinggi?: number; seed?: number };
/** Warga berjalan bolak-balik di antara dua titik (ping-pong), wajah otomatis menghadap arah jalan. */
export const Pejalan: React.FC<{ f: number; j: Pejalan; camX?: number }> = ({ f, j }) => {
  const { who, dari, ke, mulai, durasi, tinggi = 1.68, seed = 7 } = j;
  const u = Math.max(0, f - mulai) / durasi, siklus = Math.floor(u), t = u - siklus, maju = siklus % 2 === 0;
  const tt = maju ? t : 1 - t;
  const pos: Vec3 = [dari[0] + (ke[0] - dari[0]) * tt, 0.05, dari[2] + (ke[2] - dari[2]) * tt];
  const dx = (ke[0] - dari[0]) * (maju ? 1 : -1), dz = (ke[2] - dari[2]) * (maju ? 1 : -1);
  const p = act(who, Math.abs(dz) > Math.abs(dx) * 1.5 ? (dz > 0 ? "walkcome" : "walkaway") : "walk", f, mulai, { fps: 30, seed });
  const view = Math.abs(dz) > Math.abs(dx) * 1.5 ? p.view : dx >= 0 ? "sideR" : "sideL";
  return <RetroCard p={{ ...p, view }} position={pos} height={tinggi} card={CARD_LATAR} />;
};

/** Motor matic lewat dengan pengendara (helm) — `x0→x1` pada z tetap, ulangi tiap `jeda` frame. */
export const MotorLewat: React.FC<{ f: number; z: number; x0: number; x1: number; mulai: number; durasi?: number; jeda?: number; warna?: string; pengendara: RetroParams; sisi?: 1 | -1 }> = ({ f, z, x0, x1, mulai, durasi = 90, jeda = 150, warna = "#d8342a", pengendara, sisi = 1 }) => {
  const u = f - mulai; if (u < 0) return null;
  const t = (u % jeda) / durasi; if (t > 1) return null;
  const x = x0 + (x1 - x0) * t, kanan = x1 > x0;
  const rider = { ...pengendara, view: kanan ? "sideR" : "sideL", hat: "cap", hatColor: warna, legL: [78, -82], legR: [72, -78], armL: [62, -20], armR: [62, -20], pitch: 2, bob: Math.sin(f * 0.9) * 0.01 } as RetroParams;
  return (
    <group>
      <MotorMatic position={[x, 0, z]} rotY={kanan ? 0 : Math.PI} warna={warna} spin={-f * 0.6} />
      <RetroCard p={rider} position={[x - (kanan ? 0.32 : -0.32), 0.5, z + 0.24 * sisi]} height={1.55} card={{ ...CARD_LATAR, contactShadow: false }} />
    </group>
  );
};

/** Ayam mematuk/berjalan pelan mengitari titik. */
export const AyamKeliling: React.FC<{ f: number; h: Hewan; pusat: Vec3; r?: number; seed?: number }> = ({ f, h, pusat, r = 0.8, seed = 1 }) => {
  const a = f * 0.012 + seed * 2.1, jalan = Math.sin(f * 0.05 + seed) > -0.2;
  const pos: Vec3 = [pusat[0] + Math.cos(a) * r, pusat[1], pusat[2] + Math.sin(a) * r * 0.5];
  return <KartuHewan h={{ ...h, walk: jalan ? f * 0.5 : -1 }} position={pos} rotY={Math.sin(a) > 0 ? Math.PI : 0} />;
};

/* ---------------------------------------------------------------- daun/ranting bergoyang (vegetasi kartu murah) */
export const SemakBergoyang: React.FC<P & { f: number; warna?: string; n?: number }> = ({ f, warna = "#4f8a3a", n = 7, position = [0, 0, 0], scale = 1 }) => (
  <group position={position} scale={scale}>
    {Array.from({ length: n }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * 0.35, 0.35 + (i % 3) * 0.15, Math.sin(i * 2.4) * 0.25]} rotation={[0, 0, Math.sin(f * 0.05 + i) * 0.05]} castShadow><icosahedronGeometry args={[0.3 + (i % 2) * 0.08, 0]} /><meshStandardMaterial color={i % 2 ? warna : new THREE.Color(warna).multiplyScalar(1.2).getStyle()} roughness={0.8} flatShading /></mesh>)}
  </group>
);
