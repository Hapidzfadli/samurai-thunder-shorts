/* ================================================================== */
/* LATAR "DIA TERSAMBAR PETIR 7 KALI" — dunia toon tanpa garis tepi    */
/* Aset BlenderKit (diubah di Blender: public/models/kit/roy/) +       */
/* kit CC0 (Kenney/Quaternius) untuk massa hutan & rumput.             */
/*  jalan · menara · rumah · pos · lotre · kolam                       */
/* Tiap set = area mandiri di offset dunia sendiri.                    */
/* ================================================================== */
import React from "react";
import * as THREE from "three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost, Box, P, G, OutlineCtx, Kit3DProvider, KitProp, RainStreaks } from "../../engine";
import type { Vec3 } from "../../engine";
import { RetroSky } from "../../style";
import { DEKOR_KIT, DekorJalan, DekorMenara, DekorRumah, DekorPos, DekorKolam, AwanBadai, PetirJauh, Daun, Kabut, Burung } from "./dekor";

export type SetId = "jalan" | "menara" | "rumah" | "pos" | "lotre" | "kolam";
export const SET_ORIGIN: Record<SetId, Vec3> = { jalan: [0, 0, 0], menara: [160, 0, 0], rumah: [-160, 0, 0], pos: [0, 0, 160], lotre: [0, 0, -160], kolam: [160, 0, 160] };
export const at3 = (s: SetId, p: Vec3): Vec3 => [SET_ORIGIN[s][0] + p[0], SET_ORIGIN[s][1] + p[1], SET_ORIGIN[s][2] + p[2]];

const R = "roy/", KN = "kenney/nature-kit/", QN = "nature/";
export const ROY_KIT = [
  `${R}menara`, `${R}beruang`, `${R}truk`, `${R}rumah`,`${R}tiang-trafo`, `${R}kaleng`, `${R}pancing`, `${R}batu`,
  `${KN}tree_pineDefaultA`, `${KN}tree_pineDefaultB`, `${KN}tree_pineRoundA`, `${KN}tree_pineRoundC`, `${KN}tree_pineRoundE`,
  `${QN}Grass_Common_Tall.gltf`, `${QN}Grass_Wispy_Tall.gltf`, `${QN}Bush_Common.gltf`, `${QN}Fern_1.gltf`, `${QN}Rock_Medium_1.gltf`, `${QN}Rock_Medium_2.gltf`, `${QN}Flower_3_Group.gltf`, `${QN}Clover_1.gltf`,
  ...DEKOR_KIT,
];

type Lt = { sky: "badai" | "siang" | "kabut" | "senja"; fog: string; fogN: number; fogF: number; hemiSky: string; hemiGround: string; hemiI: number; key: string; keyI: number; keyPos: Vec3; rim: string; rimI: number; bounce: string; exposure: number; bloom: number; rain: number; outdoor: boolean };
const BADAI: Lt = { sky: "badai", fog: "#4a5568", fogN: 25, fogF: 110, hemiSky: "#9aa8c4", hemiGround: "#3a4030", hemiI: 0.75, key: "#ffcf9a", keyI: 1.4, keyPos: [-10, 7, 12], rim: "#9cc0ff", rimI: 1.4, bounce: "#5a6a48", exposure: 1.0, bloom: 0.9, rain: 0.8, outdoor: true };
const LT: Record<SetId, Lt> = {
  jalan: BADAI,
  menara: { ...BADAI, fogF: 140 },
  rumah: { ...BADAI, rain: 0.5, hemiI: 0.85 },
  pos: { ...BADAI, sky: "badai", fog: "#3a3028", fogN: 30, fogF: 90, hemiSky: "#e8d0b0", hemiGround: "#5a4030", hemiI: 0.7, key: "#ffc890", keyI: 1.8, keyPos: [-4, 6, 6], rim: "#9cc0ff", rimI: 0.8, rain: 0, outdoor: false },
  lotre: { sky: "siang", fog: "#ffe6f0", fogN: 50, fogF: 160, hemiSky: "#fff6e6", hemiGround: "#f0c8a0", hemiI: 1.6, key: "#fff0d0", keyI: 3.0, keyPos: [-8, 12, 10], rim: "#cfe4ff", rimI: 0.6, bounce: "#ffb8d0", exposure: 1.08, bloom: 0.5, rain: 0, outdoor: true },
  kolam: { ...BADAI, rain: 0.35, hemiI: 0.85, keyI: 1.6 },
};
export const setIsStorm = (s: SetId) => s !== "lotre";

const rnd = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

/* ---------------- unsur bersama ---------------- */
const Tanah: React.FC<{ c?: string; size?: number }> = ({ c = "#5d7340", size = 260 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshStandardMaterial color={c} roughness={1} /></mesh>
);
/** bukit-bukit Blue Ridge di kejauhan (bola pipih berlapis, makin jauh makin biru) */
const Bukit: React.FC<{ z?: number }> = ({ z = -70 }) => (
  <group>
    {Array.from({ length: 9 }, (_, i) => {
      const layer = i % 3;
      return <mesh key={i} position={[-90 + i * 24 + rnd(i, 1) * 10, -6, z - layer * 22]} scale={[28 + rnd(i, 2) * 14, 16 + rnd(i, 3) * 12 + layer * 6, 18]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color={["#3f5a3a", "#4a6070", "#5a6c84"][layer]} roughness={1} /></mesh>;
    })}
  </group>
);
/** hutan pinus (Kenney CC0): pohon dekat lebih besar + massa pohon di belakang */
const Hutan: React.FC<{ near: Vec3[]; far?: number; seed?: number; keep?: (p: Vec3) => boolean }> = ({ near, far = 40, seed = 1, keep }) => (
  <group>
    {near.map((p, i) => <KitProp key={`n${i}`} name={[`${KN}tree_pineDefaultA`, `${KN}tree_pineRoundC`, `${KN}tree_pineDefaultB`][i % 3]} p={p} r={[0, rnd(i, seed) * 6, 0]} s={4.2 + rnd(i, seed + 2) * 1.4} />)}
    {Array.from({ length: far }, (_, i) => {
      const a = rnd(i, seed + 5) * Math.PI * 2, d = 26 + rnd(i, seed + 6) * 40;
      const p: Vec3 = [Math.cos(a) * d, 0, Math.sin(a) * d - 10];
      if (keep && !keep(p)) return null;
      const n = [`${KN}tree_pineDefaultA`, `${KN}tree_pineDefaultB`, `${KN}tree_pineRoundA`, `${KN}tree_pineRoundC`, `${KN}tree_pineRoundE`][i % 5];
      return <KitProp key={`f${i}`} name={n} p={p} r={[0, rnd(i, 3) * 6, 0]} s={3.6 + rnd(i, 4) * 2.4} noShadow />;
    })}
  </group>
);
const Rumput: React.FC<{ n?: number; r?: number; c?: Vec3; seed?: number; avoid?: (p: Vec3) => boolean }> = ({ n = 30, r = 10, c = [0, 0, 0], seed = 3, avoid }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const p: Vec3 = [c[0] + (rnd(i, seed) - 0.5) * 2 * r, 0, c[2] + (rnd(i, seed + 1) - 0.5) * 2 * r];
      if (avoid && avoid(p)) return null;
      const nm = [`${QN}Grass_Common_Tall.gltf`, `${QN}Grass_Wispy_Tall.gltf`, `${QN}Fern_1.gltf`, `${QN}Clover_1.gltf`, `${QN}Fern_1.gltf`, `${QN}Grass_Common_Tall.gltf`][i % 6];
      return <KitProp key={i} name={nm} p={p} r={[0, rnd(i, 9) * 6, 0]} s={0.5 + rnd(i, 7) * 0.35} noShadow />;
    })}
  </group>
);

/* ---------------- JALAN GUNUNG (hook, truk 1969, awan 1973) ---------------- */
/** jalan aspal lurus sepanjang sumbu Z; truk diletakkan oleh adegan (bisa bergerak) */
const Jalan: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Tanah />
    <DekorJalan f={f} />
    <Box s={[7, 0.06, 240]} c="#3d3f44" p={[0, 0.03, -60]} o={false} />
    {Array.from({ length: 40 }, (_, i) => <Box key={i} s={[0.18, 0.02, 2.2]} c="#e8d27a" p={[0, 0.07, 40 - i * 6]} o={false} />)}
    {[-3.6, 3.6].map((x) => <Box key={x} s={[0.25, 0.08, 240]} c="#8a8a80" p={[x, 0.04, -60]} o={false} />)}
    {/* pagar pengaman tepi jurang (kanan) */}
    {Array.from({ length: 30 }, (_, i) => <Box key={`g${i}`} s={[0.15, 0.8, 0.15]} c="#b8b8b0" p={[5.2, 0.4, 30 - i * 5]} o={false} />)}
    <Box s={[0.1, 0.25, 150]} c="#d0d0c8" p={[5.2, 0.7, -42]} o={false} />
    <Hutan near={[[-7, 0, -6], [-9, 0, 4], [-12, 0, -16], [-8, 0, -28], [9, 0, -20], [12, 0, 6]]} keep={(p) => Math.abs(p[0]) > 8} />
    <Rumput n={40} r={14} c={[0, 0, -4]} avoid={(p) => Math.abs(p[0]) < 4.4} />
    <KitProp name={`${R}batu`} p={[-6.5, 0, 2]} r={[0, 1, 0]} s={0.6} />
    <KitProp name={`${R}batu`} p={[7.5, 0, -10]} r={[0, 2.4, 0]} s={0.7} />
    <Bukit />
  </group>
);

/* ---------------- MENARA PENGAWAS (1942) ---------------- */
/** tinggi permukaan bukit menara di (x,z) lokal */
export const bukitY = (x: number, z: number) => { const q = 1 - (x / 16) ** 2 - ((z + 4) / 14) ** 2; return q > 0 ? Math.max(0, -9.4 + 10 * Math.sqrt(q)) : 0; };
const Menara: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Tanah c="#61733f" />
    <DekorMenara f={f} yAt={bukitY} />
    {/* puncak bukit */}
    <mesh position={[0, -9.4, -4]} scale={[16, 10, 14]} receiveShadow><sphereGeometry args={[1, 32, 20]} /><meshStandardMaterial color="#6a7a44" roughness={1} /></mesh>
    <KitProp name={`${R}menara`} p={[0, 0.5, -6]} r={[0, 0.4, 0]} s={1} />
    <Hutan near={[[-9, -1.5, -10], [8, -1.5, -12], [-11, -2.5, 2], [12, -2.6, 0]]} far={36} seed={4} />
    <Rumput n={30} r={8} c={[0, 0.3, -2]} seed={11} avoid={(p) => Math.abs(p[0]) < 1.2 && p[2] > -1} />
    <KitProp name={`${R}batu`} p={[4, 0.2, 1]} r={[0, 0.6, 0]} s={0.45} />
    <Bukit z={-60} />
  </group>
);

/* ---------------- HALAMAN RUMAH (1970) ---------------- */
const Rumah: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Tanah c="#6a7e44" />
    <DekorRumah f={f} />
    <KitProp name={`${R}rumah`} p={[-2, 0, -12]} r={[0, Math.PI / 2 + 0.25, 0]} s={0.9} />
    <KitProp name={`${R}tiang-trafo`} p={[5.5, 0, -4]} r={[0, 0, 0]} s={1} />
    {/* pagar kayu */}
    {Array.from({ length: 14 }, (_, i) => <Box key={i} s={[0.12, 1.0, 0.12]} c="#e8e0cc" p={[-9 + i * 1.4, 0.5, 4]} o={false} />)}
    <Box s={[19, 0.1, 0.08]} c="#e8e0cc" p={[0, 0.8, 4]} o={false} />
    {/* jemuran (istri Roy pernah tersambar saat menjemur) */}
    <Box s={[0.1, 2.2, 0.1]} c="#7a5634" p={[-7, 1.1, -3]} o={false} />
    <Box s={[0.1, 2.2, 0.1]} c="#7a5634" p={[-3, 1.1, -5]} o={false} />
    <mesh position={[-5, 2.1, -4]} rotation={[0, Math.atan2(2, 4), Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, 4.5, 4]} /><meshBasicMaterial color="#d8d8d0" /></mesh>
    {[[-6.2, "#d8e8f8"], [-5.2, "#f2c8c8"], [-4.2, "#f8f2d8"]].map(([x, c], i) => <Box key={i} s={[0.7, 0.9, 0.03]} c={c as string} p={[x as number, 1.6, -3.4 - i * 0.5]} r={[0, Math.atan2(2, 4), 0]} o={false} />)}
    <Hutan near={[[-12, 0, -4], [12, 0, -14], [-14, 0, -20]]} far={34} seed={7} />
    <Rumput n={36} r={10} c={[0, 0, -2]} seed={21} avoid={(p) => (p[0] > -6 && p[0] < 3 && p[2] < -7) || p[2] > 2} />
    <Bukit z={-75} />
  </group>
);

/* ---------------- POS JAGA (interior, 1972) ---------------- */
const Pos: React.FC<{ flash: number; f: number }> = ({ flash, f }) => (
  <group>
    <DekorPos f={f} />
    <Box s={[12, 0.3, 10]} c="#8a6a48" p={[0, -0.15, -1]} o={false} />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[0.04, 0.02, 10]} c="#6a4e34" p={[-5.5 + i, 0.01, -1]} o={false} />)}
    {/* dinding papan */}
    <Box s={[12, 4.2, 0.3]} c="#a88458" p={[0, 2.1, -6]} o={false} />
    <Box s={[0.3, 4.2, 10]} c="#9a7850" p={[-6, 2.1, -1]} o={false} />
    <Box s={[0.3, 4.2, 10]} c="#9a7850" p={[6, 2.1, -1]} o={false} />
    {Array.from({ length: 10 }, (_, i) => <Box key={`p${i}`} s={[12, 0.03, 0.05]} c="#7a5c3c" p={[0, 0.4 + i * 0.42, -5.83]} o={false} />)}
    <Box s={[12, 0.3, 10]} c="#6a4e34" p={[0, 4.3, -1]} o={false} />
    {/* jendela: badai di luar */}
    <Box s={[3, 1.8, 0.1]} c={flash > 0.3 ? "#e8f0ff" : "#3a4a66"} p={[-2.5, 2.4, -5.82]} o={false} />
    <Box s={[3.2, 0.12, 0.2]} c="#f2eadc" p={[-2.5, 3.35, -5.8]} o={false} /><Box s={[3.2, 0.12, 0.2]} c="#f2eadc" p={[-2.5, 1.45, -5.8]} o={false} />
    <Box s={[0.1, 1.9, 0.2]} c="#f2eadc" p={[-2.5, 2.4, -5.8]} o={false} />
    {/* meja + radio + peta taman */}
    <Box s={[2.6, 0.12, 1.2]} c="#6a4a30" p={[-3.6, 1.0, -4.9]} o={false} />
    {[-4.7, -2.5].map((x) => <Box key={x} s={[0.1, 1.0, 1.0]} c="#5a3e28" p={[x, 0.5, -4.9]} o={false} />)}
    <Box s={[0.7, 0.4, 0.35]} c="#3a3a34" p={[-4.2, 1.26, -5.0]} o={false} />
    <Box s={[1.8, 1.3, 0.04]} c="#e8dcb8" p={[2.2, 2.6, -5.82]} o={false} />
    <P g={G.sph(0.4, 12, 8)} c="#6a8a50" position={[2.0, 2.6, -5.78]} scale={[1.6, 1, 0.1]} />
    {/* WASTAFEL kecil (kepala Roy tak muat di bawah kerannya) */}
    <Box s={[0.9, 0.1, 0.55]} c="#f4f4f0" p={[4.6, 1.05, -5.4]} o={false} />
    <mesh position={[4.6, 1.02, -5.38]}><cylinderGeometry args={[0.3, 0.24, 0.2, 20, 1, true]} /><meshStandardMaterial color="#e8eef0" side={THREE.DoubleSide} /></mesh>
    <Box s={[0.12, 1.0, 0.12]} c="#d8d8d4" p={[4.6, 0.5, -5.5]} o={false} />
    <Box s={[0.06, 0.32, 0.06]} c="#b8bcc4" p={[4.6, 1.25, -5.62]} o={false} />
    <Box s={[0.06, 0.06, 0.22]} c="#b8bcc4" p={[4.6, 1.4, -5.52]} o={false} />
    <Box s={[0.6, 0.8, 0.04]} c="#c8d8e0" p={[4.6, 2.0, -5.82]} o={false} />
    {/* handuk di gantungan */}
    <Box s={[0.5, 0.7, 0.04]} c="#f0d8a0" p={[5.6, 1.7, -5.3]} r={[0, -Math.PI / 2, 0]} o={false} />
    <pointLight position={[0, 3.6, -1]} intensity={22} distance={14} color="#ffd8a0" />
    <mesh position={[0, 3.95, -1]}><sphereGeometry args={[0.18, 12, 8]} /><meshBasicMaterial color={new THREE.Color(3, 2.6, 1.8)} toneMapped={false} /></mesh>
  </group>
);

/* ---------------- LOTRE (pattern interrupt terang) ---------------- */
const Lotre: React.FC<{ f: number; spin: number }> = ({ f, spin }) => {
  const wedges = 14;
  return (
    <group>
      <Box s={[40, 0.3, 30]} c="#ffd9e8" p={[0, -0.15, -6]} o={false} />
      <Box s={[40, 14, 0.3]} c="#a8d8ff" p={[0, 7, -14]} o={false} />
      {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[3.2, 14, 0.2]} c={i % 2 ? "#8ac8ff" : "#b8e2ff"} p={[-18 + i * 3.3, 7, -13.8]} o={false} />)}
      <Box s={[14, 0.6, 6]} c="#ff8fb4" p={[0, 0.3, -6]} o={false} />
      <Box s={[14.2, 0.12, 6.2]} c="#ffe28a" p={[0, 0.66, -6]} o={false} />
      {/* roda undian berisi petir */}
      <group position={[0, 4.6, -8.6]} rotation={[0, 0, spin]}>
        {Array.from({ length: wedges }, (_, i) => (
          <mesh key={i} rotation={[Math.PI / 2, (i / wedges) * Math.PI * 2, 0]}>
            <cylinderGeometry args={[3, 3, 0.3, 4, 1, false, 0, (Math.PI * 2) / wedges]} />
            <meshStandardMaterial color={["#ff6b8a", "#ffd166", "#6bcB77", "#4d96ff", "#b388ff", "#ff9f45", "#3ec1d3"][i % 7]} roughness={0.5} />
          </mesh>
        ))}
        {Array.from({ length: wedges }, (_, i) => {
          const a = ((i + 0.5) / wedges) * Math.PI * 2;
          return <BoltIcon key={`b${i}`} p={[Math.sin(a) * 2.1, Math.cos(a) * 2.1, 0.2]} rz={-a} s={0.42} />;
        })}
      </group>
      <P g={G.cyl(0.35, 0.35, 0.5, 16)} c="#fff6d0" position={[0, 4.6, -8.35]} rotation={[Math.PI / 2, 0, 0]} />
      <Box s={[0.35, 4.6, 0.35]} c="#c8a0ff" p={[0, 2.3, -8.9]} o={false} />
      {/* penunjuk */}
      <mesh position={[0, 7.85, -8.3]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.35, 0.8, 3]} /><meshStandardMaterial color="#ff3b5c" /></mesh>
      {/* lampu bohlam bingkai */}
      {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return <mesh key={`l${i}`} position={[Math.sin(a) * 3.4, 4.6 + Math.cos(a) * 3.4, -8.5]}><sphereGeometry args={[0.13, 10, 8]} /><meshBasicMaterial color={(i + Math.floor(f / 8)) % 2 ? new THREE.Color(3, 2.6, 1.2) : "#f6e0a0"} toneMapped={false} /></mesh>; })}
      {/* konfeti */}
      {Array.from({ length: 60 }, (_, i) => { const t = ((f * 0.006 + rnd(i, 1)) % 1); return <Box key={`k${i}`} s={[0.16, 0.02, 0.1]} c={["#ff6b8a", "#ffd166", "#4d96ff", "#6bcb77", "#b388ff"][i % 5]} p={[(rnd(i, 2) - 0.5) * 16, 11 - t * 11, -4 + (rnd(i, 3) - 0.5) * 8]} r={[t * 20 + i, t * 14, i]} o={false} />; })}
      <spotLight position={[0, 14, 6]} angle={0.55} penumbra={0.7} intensity={300} color="#fff0d0" distance={50} castShadow target-position={[0, 0, -5]} />
    </group>
  );
};
/** ikon petir kartun kuning (pipih) */
export const BoltIcon: React.FC<{ p: Vec3; rz?: number; s?: number; color?: string }> = ({ p, rz = 0, s = 1, color = "#ffe14a" }) => {
  const shape = React.useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0.15, 1); sh.lineTo(-0.45, -0.05); sh.lineTo(-0.02, -0.05); sh.lineTo(-0.2, -1); sh.lineTo(0.45, 0.15); sh.lineTo(0.02, 0.15); sh.closePath();
    return sh;
  }, []);
  return <mesh position={p} rotation={[0, 0, rz]} scale={s}><extrudeGeometry args={[shape, { depth: 0.12, bevelEnabled: false }]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} /></mesh>;
};

/* ---------------- KOLAM (1977) ---------------- */
const Kolam: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Tanah c="#58703c" />
    <DekorKolam f={f} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -7]} scale={[9, 6, 1]}><circleGeometry args={[1, 48]} /><meshStandardMaterial color="#3e5f6e" roughness={0.12} metalness={0.2} /></mesh>
    {Array.from({ length: 6 }, (_, i) => { const t = ((f * 0.01 + i / 6) % 1); return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-2 + (i % 3) * 2, 0.06, -6 - (i % 2) * 2]}><ringGeometry args={[t * 1.2, t * 1.2 + 0.04, 32]} /><meshBasicMaterial color="#9ab8c4" transparent opacity={0.6 * (1 - t)} /></mesh>; })}
    <KitProp name={`${R}batu`} p={[-6, 0, -2.5]} r={[0, 0.3, 0]} s={0.55} />
    <KitProp name={`${R}batu`} p={[6.5, 0, -4]} r={[0, 2.2, 0]} s={0.5} />
    <Hutan near={[[-9, 0, -12], [-12, 0, -2], [10, 0, -13], [12, 0, 1], [3, 0, -16]]} far={36} seed={9} />
    <Rumput n={40} r={11} c={[0, 0, -3]} seed={31} avoid={(p) => ((p[0] / 9) ** 2 + ((p[2] + 7) / 6) ** 2) < 1.1 || p[2] > 0.5} />
    <Bukit z={-80} />
  </group>
);

/* ---------------- pembungkus ---------------- */
export const LatarRoy: React.FC<{ set: SetId; f: number; cam: Cam; flash?: number; spin?: number; focusRange?: number; blur?: number; children?: React.ReactNode }> = ({ set, f, cam, flash = 0, spin = 0, focusRange = 9, blur = 3.0, children }) => {
  const l = LT[set], o = SET_ORIGIN[set];
  const fl = setIsStorm(set) ? flash : 0;
  return (
    <OutlineCtx.Provider value={false}>
      <Kit3DProvider urls={ROY_KIT}>
        <Rig cam={cam} />
        <RetroSky at={cam.pos as [number, number, number]} pal={l.sky} sunU={0.25} />
        <fog attach="fog" args={[fl > 0.3 ? "#9aa8cc" : l.fog, l.fogN, l.fogF]} />
        <hemisphereLight args={[l.hemiSky, l.hemiGround, l.hemiI * (1 + 2.2 * fl)]} />
        <directionalLight position={[o[0] + l.keyPos[0], l.keyPos[1], o[2] + l.keyPos[2]]} target-position={[o[0], 0, o[2] - 2]} intensity={l.keyI} color={l.key} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={70} shadow-bias={-0.0006} />
        <directionalLight position={[o[0] + 8, 9, o[2] - 14]} intensity={l.rimI + 5 * fl} color={l.rim} />
        <directionalLight position={[o[0], -6, o[2] + 8]} intensity={0.3} color={l.bounce} />
        <group position={o}>
          {set === "jalan" && <Jalan f={f} />}
          {set === "menara" && <Menara f={f} />}
          {set === "rumah" && <Rumah f={f} />}
          {set === "pos" && <Pos flash={flash} f={f} />}
          {set === "lotre" && <Lotre f={f} spin={spin} />}
          {set === "kolam" && <Kolam f={f} />}
          {children}
          {l.outdoor && setIsStorm(set) && (
            <>
              <AwanBadai f={f} flash={fl} c={[0, 0, 0]} />
              <PetirJauh f={f} c={[0, 0, 0]} />
              <Kabut f={f} c={[0, 0, 0]} />
              <Burung f={f} c={[0, 0, 0]} />
            </>
          )}
        </group>
        {l.outdoor && setIsStorm(set) && <Daun f={f} c={[cam.pos[0], 0, cam.pos[2] - 3] as Vec3} />}
        {l.rain > 0 && <RainStreaks center={[cam.pos[0], cam.pos[1] + 2, cam.pos[2] - 6] as Vec3} spread={[16, 12, 14]} count={220} time={f / 60} intensity={l.rain} />}
        <CinePost look={{ exposure: l.exposure * (1 + 0.5 * fl), env: 0.3, ao: 1.1, aoRadius: 1.0, bloom: l.bloom, ink: { strength: 0, contrast: 1.06, saturation: setIsStorm(set) ? 0.95 : 1.12 }, dof: { focus: cam.look, range: focusRange, blur } }} />
      </Kit3DProvider>
    </OutlineCtx.Provider>
  );
};
