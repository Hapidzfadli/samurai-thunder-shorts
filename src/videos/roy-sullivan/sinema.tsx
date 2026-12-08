/* ================================================================== */
/* SISTEM SINEMATIK "DIA TERSAMBAR PETIR 7 KALI"                       */
/* Bisa dipakai ulang: tanah low-poly berombak (flat shading + warna    */
/* per verteks), bayangan kontak lembut, hujan berlapis + cipratan,     */
/* bara api, tekstur aspal/kayu kanvas, punggung bukit berlapis         */
/* (perspektif atmosfer), dan cahaya karakter (tint kartu dinamis).    */
/* Semua acak memakai seed deterministik → render bisa diulang sama.   */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RainStreaks } from "../../engine";
import type { Vec3 } from "../../engine";

export const rnd = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------------ medan */
/** fungsi tinggi medan set aktif (koordinat lokal set); dibaca properti kit agar menapak tanah */
export const MedanCtx = React.createContext<((x: number, z: number) => number) | null>(null);
export const useMedan = () => React.useContext(MedanCtx);
/** derau halus deterministik (jumlah gelombang, tanpa pola grid) */
const derau = (x: number, z: number) =>
  Math.sin(x * 0.13 + 1.7) * Math.cos(z * 0.11 - 0.4) + 0.55 * Math.sin(x * 0.29 + z * 0.23 + 0.8) + 0.3 * Math.sin(x * 0.61 - z * 0.47 + 2.1) + 0.15 * Math.cos(x * 1.13 + z * 0.97);

export type MedanId = "jalan" | "rumah" | "kolam" | "menara";
/** 0 = area datar tempat aksi/jalan, 1 = medan bebas berombak */
const masker = (m: MedanId, x: number, z: number) => {
  if (m === "jalan") return ss(5.2, 13, Math.abs(x));
  if (m === "rumah") { const dx = Math.max(0, Math.abs(x + 2) - 9), dz = Math.max(0, Math.abs(z + 6) - 11); return ss(0, 9, Math.hypot(dx, dz)); }
  if (m === "kolam") return ss(1.25, 2.1, Math.hypot(x / 10, (z + 6) / 8));
  return ss(17, 28, Math.hypot(x / 1.1, z + 4));
};
/** tinggi medan di titik lokal set (dipakai juga untuk menaruh pohon/properti) */
export const medanY = (m: MedanId) => (x: number, z: number) => masker(m, x, z) * (1.35 * derau(x, z) + 1.1);

const HIJAU = ["#56703a", "#5f7a40", "#4c6634", "#687f44", "#5a6e3c"].map((c) => new THREE.Color(c));
const TANAH_COK = new THREE.Color("#6e5a3c");
/** tanah low-poly: bidang beresolusi sedang, verteks digeser, warna per verteks bervariasi, flat shading */
export const TanahHidup: React.FC<{ m: MedanId; size?: number; seg?: number; tint?: string }> = ({ m, size = 240, seg = 120, tint = "#ffffff" }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const y = medanY(m);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const j = (rnd(Math.round(x * 3.1), Math.round(z * 2.7)) - 0.5) * 0.12;
      pos.setY(i, y(x, z) + j * masker(m, x, z));
      const n = derau(x * 1.7, z * 1.7);
      const c = HIJAU[Math.floor(rnd(Math.round(x / 3), Math.round(z / 3)) * HIJAU.length)].clone();
      c.lerp(TANAH_COK, ss(0.9, 1.6, n) * 0.55);
      c.multiplyScalar(0.92 + rnd(i, 3) * 0.14);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g.toNonIndexed();
  }, [m, size, seg]);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors color={tint} roughness={0.95} flatShading /></mesh>;
};

/** punggung bukit berlapis di cakrawala: makin jauh makin pucat-biru (perspektif atmosfer) */
export const PunggungBukit: React.FC<{ z?: number; seed?: number }> = ({ z = -95, seed = 1 }) => {
  const lapis = [
    { d: 0, c: "#3c5238", h: 9, n: 14 },
    { d: 22, c: "#4b6072", h: 14, n: 11 },
    { d: 48, c: "#64768e", h: 20, n: 9 },
    { d: 80, c: "#8090a8", h: 26, n: 7 },
  ];
  return (
    <group>
      {lapis.map((L, li) => (
        <group key={li}>
          {Array.from({ length: L.n }, (_, i) => {
            const w = 220 / L.n;
            const x = -110 + w * (i + 0.5) + (rnd(i, seed + li) - 0.5) * w * 0.6;
            const h = L.h * (0.6 + rnd(i, seed + li + 9) * 0.7);
            return <mesh key={i} position={[x, h * 0.35 - 2, z - L.d]} scale={[w * 0.9, h, 10]} rotation={[0, rnd(i, li) * 0.6, 0]}><coneGeometry args={[1, 1, 5]} /><meshStandardMaterial color={L.c} roughness={1} flatShading fog /></mesh>;
          })}
          {/* deret siluet pinus di punggung lapis terdekat */}
          {li < 2 && Array.from({ length: 70 }, (_, i) => {
            const x = -110 + i * 3.2 + rnd(i, seed + 30 + li) * 2;
            const h = 3 + rnd(i, seed + 40 + li) * 4;
            return <mesh key={`t${i}`} position={[x, L.h * 0.12 + h * 0.4 - 2 + rnd(i, 5) * 2, z - L.d + 4]}><coneGeometry args={[h * 0.28, h, 5]} /><meshStandardMaterial color={li ? "#45596a" : "#2f4430"} roughness={1} flatShading /></mesh>;
          })}
        </group>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ bayangan kontak */
let _bk: THREE.CanvasTexture | null = null;
const teksturBayangan = () => {
  if (_bk) return _bk;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(10,8,20,0.85)"); r.addColorStop(0.45, "rgba(10,8,20,0.45)"); r.addColorStop(1, "rgba(10,8,20,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  _bk = new THREE.CanvasTexture(c);
  return _bk;
};
/** bayangan kontak lembut di bawah kaki (menapakkan kartu 2D ke tanah); `lift` = tinggi tokoh dari tanah (bayangan mengecil & memudar) */
export const BayanganKontak: React.FC<{ at: Vec3; w?: number; lift?: number; opacity?: number }> = ({ at, w = 1.1, lift = 0, opacity = 0.7 }) => {
  const tex = useMemo(() => teksturBayangan(), []);
  const k = 1 / (1 + lift * 2.5);
  return (
    <mesh position={[at[0], at[1] + 0.025, at[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[w * (0.7 + 0.3 * k), w * 0.42 * (0.7 + 0.3 * k), 1]} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity * k} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ cahaya karakter */
const C_BADAI = new THREE.Color("#c9d0e2"), C_KILAT = new THREE.Color("#ffffff"), C_API = new THREE.Color("#ffd2a0"), C_DALAM = new THREE.Color("#fff0dc"), C_SIANG = new THREE.Color("#fffaf2");
/** tint kartu tokoh menyesuaikan cahaya lingkungan: badai sejuk redup, kilat → terang putih-biru, api dekat → hangat */
export const tintTokoh = (o: { storm: boolean; indoor?: boolean; flash: number; fire?: number }) => {
  const c = (o.indoor ? C_DALAM : o.storm ? C_BADAI : C_SIANG).clone();
  if (o.fire) c.lerp(C_API, Math.min(1, o.fire) * 0.55);
  c.lerp(C_KILAT, Math.min(1, o.flash * 0.9));
  return `#${c.getHexString()}`;
};

/* ------------------------------------------------------------------ hujan berlapis + cipratan */
/** hujan 3 lapis kedalaman (dekat tebal-cepat, tengah, jauh tipis) + cipratan di tanah sekitar fokus */
export const HujanBerlapis: React.FC<{ cam: Vec3; look: Vec3; f: number; k: number; ground?: (x: number, z: number) => number }> = ({ cam, look, f, k, ground }) => {
  if (k <= 0.01) return null;
  const t = f / 60;
  const dir = [look[0] - cam[0], look[2] - cam[2]], L = Math.hypot(dir[0], dir[1]) || 1;
  const at = (d: number): Vec3 => [cam[0] + (dir[0] / L) * d, cam[1] + 1, cam[2] + (dir[1] / L) * d];
  return (
    <group>
      <RainStreaks center={at(4.5)} spread={[8, 7, 4]} count={45} time={t * 1.1} intensity={k * 0.45} />
      <RainStreaks center={at(9)} spread={[16, 12, 9]} count={200} time={t} intensity={k * 0.9} />
      <RainStreaks center={at(24)} spread={[40, 22, 22]} count={260} time={t * 0.9} intensity={k * 0.6} />
      <Cipratan c={[look[0], 0, look[2]]} f={f} k={k} ground={ground} />
    </group>
  );
};
/** cipratan tetes hujan: cincin kecil + 3 bulir terlempar, siklus pendek per titik */
export const Cipratan: React.FC<{ c: Vec3; f: number; k: number; n?: number; r?: number; ground?: (x: number, z: number) => number }> = ({ c, f, k, n = 40, r = 7, ground }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const per = 22 + Math.floor(rnd(i, 1) * 14), cyc = Math.floor((f + rnd(i, 2) * per) / per), t = ((f + rnd(i, 2) * per) % per) / per;
      const x = c[0] + (rnd(i, cyc + 3) - 0.5) * 2 * r, z = c[2] + (rnd(i, cyc + 4) - 0.5) * 2 * r;
      const y = (ground ? ground(x, z) : 0) + 0.06;
      return (
        <group key={i} position={[x, y, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={0.04 + t * 0.22}><ringGeometry args={[0.7, 1, 12]} /><meshBasicMaterial color="#d8e6f4" transparent opacity={0.55 * (1 - t) * k} depthWrite={false} /></mesh>
          {t < 0.5 && [0, 1, 2].map((j) => { const a = j * 2.1 + i; const u = t * 2; return <mesh key={j} position={[Math.cos(a) * u * 0.12, u * 0.14 - u * u * 0.12, Math.sin(a) * u * 0.12]}><sphereGeometry args={[0.012, 4, 3]} /><meshBasicMaterial color="#e8f2ff" transparent opacity={(1 - u) * k} /></mesh>; })}
        </group>
      );
    })}
  </group>
);

/* ------------------------------------------------------------------ bara api */
/** bara menyala naik berputar dari sumber api (aditif, berkedip) */
export const Bara: React.FC<{ at: Vec3; f: number; k: number; n?: number; size?: number }> = ({ at, f, k, n = 16, size = 0.35 }) => {
  if (k <= 0.02) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const per = 50 + rnd(i, 1) * 40, t = ((f + rnd(i, 2) * per) % per) / per;
        const sw = Math.sin(f * 0.13 + i * 2.3) * 0.25 * t;
        const tw = 0.6 + 0.4 * Math.sin(f * 0.9 + i * 3);
        return <mesh key={i} position={[at[0] + (rnd(i, 3) - 0.5) * size + sw + t * 0.35, at[1] + t * size * 4.5, at[2] + (rnd(i, 4) - 0.5) * size * 0.5]}><sphereGeometry args={[0.018 + rnd(i, 5) * 0.012, 5, 4]} /><meshBasicMaterial color={new THREE.Color(3.2 * tw, 1.4 * tw, 0.3)} toneMapped={false} transparent opacity={(1 - t) * k} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>;
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ tekstur kanvas bergaya */
const kanvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};
let _aspal: THREE.CanvasTexture | null = null;
/** aspal: butiran, tambalan, retak halus (bergaya, tanpa foto) */
export const teksturAspal = () => _aspal ?? (_aspal = kanvas(256, 512, (g) => {
  g.fillStyle = "#43464c"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 2600; i++) { const v = 50 + rnd(i, 1) * 40; g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.55)`; g.fillRect(rnd(i, 2) * 256, rnd(i, 3) * 512, 2, 2); }
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(30,32,36,${0.25 + rnd(i, 9) * 0.2})`; g.beginPath(); g.ellipse(rnd(i, 4) * 256, rnd(i, 5) * 512, 20 + rnd(i, 6) * 30, 30 + rnd(i, 7) * 50, rnd(i, 8), 0, 7); g.fill(); }
  g.strokeStyle = "rgba(25,26,30,0.6)"; g.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) { let x = rnd(i, 11) * 256, y = rnd(i, 12) * 512; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (rnd(i * 7 + j, 13) - 0.5) * 30; y += 8 + rnd(i * 7 + j, 14) * 14; g.lineTo(x, y); } g.stroke(); }
}, [1, 40]));
let _kayu: THREE.CanvasTexture | null = null;
/** papan kayu: serat bergelombang + simpul */
export const teksturKayu = () => _kayu ?? (_kayu = kanvas(256, 256, (g) => {
  g.fillStyle = "#a07c52"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const y = rnd(i, 1) * 256; g.strokeStyle = `rgba(${90 + rnd(i, 2) * 40},${60 + rnd(i, 3) * 25},40,0.35)`; g.lineWidth = 1 + rnd(i, 4) * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 3); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(80,50,30,0.5)"; g.beginPath(); g.ellipse(rnd(i, 5) * 256, rnd(i, 6) * 256, 7, 4, 0, 0, 7); g.fill(); }
  for (let y = 0; y < 256; y += 42) { g.fillStyle = "rgba(60,40,24,0.55)"; g.fillRect(0, y, 256, 2); }
}, [3, 2]));

/* ------------------------------------------------------------------ ranting jatuh */
/** ranting/dahan patah tergeletak (silinder bercabang), bervariasi per seed */
export const Ranting: React.FC<{ p: Vec3; seed: number; s?: number }> = ({ p, seed, s = 1 }) => (
  <group position={p} rotation={[0, rnd(seed, 1) * 6.28, 0]} scale={s}>
    <mesh position={[0, 0.06, 0]} rotation={[0, 0, Math.PI / 2 + (rnd(seed, 2) - 0.5) * 0.2]} castShadow><cylinderGeometry args={[0.04, 0.06, 1.6 + rnd(seed, 3), 6]} /><meshStandardMaterial color="#5a4030" roughness={1} flatShading /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[(i - 1) * 0.45, 0.08, 0.12 * (i % 2 ? 1 : -1)]} rotation={[0, (i % 2 ? 0.7 : -0.7), Math.PI / 2]}><cylinderGeometry args={[0.015, 0.025, 0.5, 5]} /><meshStandardMaterial color="#6a4a34" roughness={1} flatShading /></mesh>)}
    {[0, 1, 2, 3].map((i) => <mesh key={`d${i}`} position={[(rnd(seed, 10 + i) - 0.5) * 1.4, 0.1, (rnd(seed, 20 + i) - 0.5) * 0.4]} rotation={[-Math.PI / 2, 0, rnd(seed, 30 + i) * 6]}><circleGeometry args={[0.09, 5]} /><meshStandardMaterial color={["#6a7a3a", "#8a7a3a", "#7a5a2a"][i % 3]} roughness={1} side={THREE.DoubleSide} /></mesh>)}
  </group>
);
