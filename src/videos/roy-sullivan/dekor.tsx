/* ================================================================== */
/* DEKOR & ATMOSFER "DIA TERSAMBAR PETIR 7 KALI"                       */
/* - Isian set (kit CC0 Kenney Nature Kit, skala dunia ≈ 4,5×)          */
/* - Atmosfer badai: awan rendah menyala saat kilat, petir jauh di      */
/*   cakrawala, daun beterbangan, kabut tanah, kawanan burung.          */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, KitProp, getSoftPuffTex } from "../../engine";
import type { Vec3 } from "../../engine";
import { Petir, boltOn } from "./petir";
import { useMedan, Ranting } from "./sinema";

const KN = "kenney/nature-kit/";
const rnd = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

type Item = [string, number, number, string?]; // nama kit, skala min, skala maks, warna ulang
const SEMAK: Item[] = [["plant_bushLarge", 4, 5.5], ["plant_bushDetailed", 3.5, 4.5], ["plant_bush", 4, 5], ["grass_large", 4, 5], ["grass_leafsLarge", 4, 5], ["plant_flatTall", 4, 5]];
const BATU: Item[] = [["rock_largeA", 3, 4.5, "#7c7d78"], ["rock_largeC", 3, 4.5, "#6e706c"], ["rock_smallA", 4, 6, "#85847c"], ["rock_smallC", 4, 6, "#74756f"], ["stone_largeB", 3, 4, "#6a6c68"]];
const HIASAN: Item[] = [["mushroom_redGroup", 2.5, 3.2], ["mushroom_tanGroup", 2.5, 3.2], ["flower_yellowA", 3, 4], ["flower_purpleB", 3, 4], ["flower_yellowC", 3, 4], ["stump_oldTall", 3, 4], ["stump_round", 3.5, 4.5], ["log", 3.5, 4.5]];

export const DEKOR_KIT = [
  ...new Set([...SEMAK, ...BATU, ...HIASAN].map((x) => x[0])),
  "log_large", "log_stack", "log_stackLarge", "tent_detailedClosed", "tent_smallOpen", "campfire_logs", "campfire_stones", "rock_smallE", "canoe", "canoe_paddle", "lily_large", "lily_small", "sign", "pot_large", "rock_tallA", "rock_tallE", "crops_bambooStageB", "tree_oak_dark", "tree_pineTallA_detailed", "fence_simple", "plant_bushSmall", "grass", "grass_leafs", "rock_smallFlatA", "flower_yellowB",
].map((n) => `${KN}${n}`);

/** tebar objek kit secara deterministik di area [x0,x1]×[z0,z1] */
export const Sebar: React.FC<{ items: Item[]; n: number; area: [number, number, number, number]; seed: number; avoid?: (x: number, z: number) => boolean; yAt?: (x: number, z: number) => number }> = ({ items, n, area, seed, avoid, yAt: yProp }) => {
  const yCtx = useMedan();
  const yAt = yProp ?? yCtx;
  return (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const x = area[0] + rnd(i, seed) * (area[1] - area[0]), z = area[2] + rnd(i, seed + 1) * (area[3] - area[2]);
      if (avoid && avoid(x, z)) return null;
      const it = items[Math.floor(rnd(i, seed + 2) * items.length) % items.length];
      const k = it[1] + rnd(i, seed + 4) * (it[2] - it[1]);
      // variasi bentuk: skala tak seragam ringan + miring sedikit agar tidak tampak tempelan berulang
      return <KitProp key={i} name={`${KN}${it[0]}`} p={[x, (yAt ? yAt(x, z) : 0) - 0.03, z]} r={[(rnd(i, seed + 6) - 0.5) * 0.08, rnd(i, seed + 3) * 6.28, (rnd(i, seed + 7) - 0.5) * 0.08]} s={[k * (0.9 + rnd(i, seed + 8) * 0.2), k * (0.8 + rnd(i, seed + 9) * 0.45), k * (0.9 + rnd(i, seed + 10) * 0.2)]} tint={it[3]} noShadow={i % 3 !== 0} />;
    })}
  </group>
  );
};
const K: React.FC<{ n: string; p: Vec3; ry?: number; s?: number; tint?: string }> = ({ n, p, ry = 0, s = 4.5, tint }) => {
  const y = useMedan();
  return <KitProp name={`${KN}${n}`} p={[p[0], p[1] + (y ? y(p[0], p[2]) : 0), p[2]]} r={[0, ry, 0]} s={s} tint={tint} />;
};
/** tebar ranting jatuh (bercerita: badai baru saja mematahkan dahan) */
const SebarRanting: React.FC<{ n: number; area: [number, number, number, number]; seed: number; avoid?: (x: number, z: number) => boolean }> = ({ n, area, seed, avoid }) => {
  const y = useMedan();
  return <group>{Array.from({ length: n }, (_, i) => { const x = area[0] + rnd(i, seed) * (area[1] - area[0]), z = area[2] + rnd(i, seed + 1) * (area[3] - area[2]); if (avoid && avoid(x, z)) return null; return <Ranting key={i} p={[x, y ? y(x, z) : 0, z]} seed={seed * 31 + i} s={0.8 + rnd(i, seed + 2) * 0.6} />; })}</group>;
};

/* ------------------------------------------------------------------ atmosfer */
const Puff: React.FC<{ p: Vec3; s: number; color: THREE.Color | string; opacity: number }> = ({ p, s, color, opacity }) => {
  const tex = useMemo(() => getSoftPuffTex(), []);
  return <sprite position={p} scale={[s, s * 0.6, s]}><spriteMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} fog={false} /></sprite>;
};

/** lapisan awan badai rendah & gelap; menyala putih-biru saat kilat (`flash`) */
export const AwanBadai: React.FC<{ f: number; flash: number; c: Vec3 }> = ({ f, flash, c }) => {
  const dark = new THREE.Color("#2e3442"), lit = new THREE.Color("#c8d4ff");
  return (
    <group>
      {Array.from({ length: 34 }, (_, i) => {
        const x = c[0] - 70 + ((rnd(i, 1) * 140 + f * 0.04 * (0.6 + rnd(i, 2))) % 140);
        const z = c[2] - 25 - rnd(i, 3) * 70, y = 24 + rnd(i, 4) * 12;
        const col = dark.clone().lerp(lit, Math.min(1, flash * (0.6 + 0.6 * rnd(i, 5))));
        return <Puff key={i} p={[x, y, z]} s={26 + rnd(i, 6) * 22} color={col} opacity={0.82} />;
      })}
    </group>
  );
};

/** petir jauh di cakrawala (tidak menerangi set), muncul tiap ±1,2 dtk */
export const PetirJauh: React.FC<{ f: number; c: Vec3 }> = ({ f, c }) => {
  const P = 72;
  const out: React.ReactNode[] = [];
  for (const d of [0, 1]) {
    const k = Math.floor(f / P) - d, start = k * P + Math.floor(rnd(k, 7) * 30);
    if (boltOn(f - start) <= 0) continue;
    const x = c[0] + (rnd(k, 8) - 0.5) * 120, z = c[2] - 75 - rnd(k, 9) * 30;
    out.push(<Petir key={k} f={f} start={start} from={[x + (rnd(k, 10) - 0.5) * 20, 34, z]} to={[x, -2, z]} seed={100 + k} thick={2.2} light={0} />);
    out.push(<pointLight key={`l${k}`} position={[x, 24, z + 10]} intensity={4000 * boltOn(f - start)} distance={80} color="#b8c8ff" />);
  }
  return <>{out}</>;
};

/** daun & ranting kecil beterbangan ditiup angin badai di depan kamera */
export const Daun: React.FC<{ f: number; c: Vec3; n?: number }> = ({ f, c, n = 46 }) => {
  const cols = ["#6a8a3a", "#a08a3a", "#8a5a2a", "#4f7a34", "#c0a040"];
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const sp = 0.09 + rnd(i, 1) * 0.08, span = 24;
        const x = c[0] - 12 + (((rnd(i, 2) * span) + f * sp) % span);
        const z = c[2] - 2 - rnd(i, 3) * 12, y = 0.3 + rnd(i, 4) * 4 + Math.sin(f * 0.07 + i) * 0.6;
        return <mesh key={i} position={[x, y, z]} rotation={[f * 0.2 + i, f * 0.13 + i * 2, f * 0.17]}><planeGeometry args={[0.16, 0.1]} /><meshStandardMaterial color={cols[i % cols.length]} side={THREE.DoubleSide} /></mesh>;
      })}
    </group>
  );
};

/** kabut tanah tipis menyapu pelan di kejauhan */
export const Kabut: React.FC<{ f: number; c: Vec3 }> = ({ f, c }) => (
  <group>
    {Array.from({ length: 16 }, (_, i) => <Puff key={i} p={[c[0] - 40 + ((rnd(i, 1) * 80 + f * 0.02) % 80), 0.8 + rnd(i, 2) * 1.2, c[2] - 14 - rnd(i, 3) * 30]} s={10 + rnd(i, 4) * 8} color="#b8c0cc" opacity={0.18} />)}
  </group>
);

/** kawanan burung gagak menyeberang langit (terbang menjauhi badai) */
export const Burung: React.FC<{ f: number; c: Vec3 }> = ({ f, c }) => {
  const t = (f % 420) / 420;
  return (
    <group position={[c[0] - 40 + t * 80, 13 + Math.sin(t * 6) * 0.8, c[2] - 28]}>
      {Array.from({ length: 9 }, (_, i) => {
        const fl = Math.sin(f * 0.5 + i * 1.3) * 0.6;
        const p: Vec3 = [-Math.abs(i - 4) * 1.3 + rnd(i, 1) * 0.5, (rnd(i, 2) - 0.5) * 1.2, (i - 4) * 0.9];
        return (
          <group key={i} position={p}>
            <mesh rotation={[0, 0, fl]} position={[0, 0, 0.3]}><boxGeometry args={[0.15, 0.03, 0.6]} /><meshBasicMaterial color="#14161c" /></mesh>
            <mesh rotation={[0, 0, -fl]} position={[0, 0, -0.3]}><boxGeometry args={[0.15, 0.03, 0.6]} /><meshBasicMaterial color="#14161c" /></mesh>
            <mesh><boxGeometry args={[0.4, 0.08, 0.12]} /><meshBasicMaterial color="#14161c" /></mesh>
          </group>
        );
      })}
    </group>
  );
};

/** genangan air di aspal + riak hujan */
const Genangan: React.FC<{ f: number; p: Vec3; s: number; seed: number }> = ({ f, p, s, seed }) => (
  <group position={p}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[s, s * 0.6, 1]}><circleGeometry args={[1, 32]} /><meshStandardMaterial color="#272a30" roughness={0.05} metalness={0.4} /></mesh>
    {Array.from({ length: 4 }, (_, i) => { const t = ((f * 0.03 + rnd(i, seed)) % 1); return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(rnd(i, seed + 1) - 0.5) * s, 0.01, (rnd(i, seed + 2) - 0.5) * s * 0.5]}><ringGeometry args={[t * 0.3, t * 0.3 + 0.02, 20]} /><meshBasicMaterial color="#a8b4c4" transparent opacity={0.7 * (1 - t)} /></mesh>; })}
  </group>
);

/** rambu peringatan kuning bergambar petir */
const RambuPetir: React.FC<{ p: Vec3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box s={[0.08, 2.2, 0.08]} c="#9a9a96" p={[0, 1.1, 0]} o={false} />
    <Box s={[0.85, 0.85, 0.05]} c="#f2c230" p={[0, 2.3, 0.05]} r={[0, 0, Math.PI / 4]} o={false} />
    <Box s={[0.7, 0.7, 0.03]} c="#1a1a1a" p={[0, 2.3, 0.07]} r={[0, 0, Math.PI / 4]} o={false} />
    <Box s={[0.62, 0.62, 0.03]} c="#f2c230" p={[0, 2.3, 0.09]} r={[0, 0, Math.PI / 4]} o={false} />
    <Box s={[0.08, 0.42, 0.02]} c="#1a1a1a" p={[0.03, 2.38, 0.11]} r={[0, 0, -0.45]} o={false} />
    <Box s={[0.08, 0.36, 0.02]} c="#1a1a1a" p={[-0.03, 2.16, 0.11]} r={[0, 0, -0.45]} o={false} />
  </group>
);

/** deretan tiang listrik kayu + kabel kendur sepanjang sumbu Z */
const DeretTiang: React.FC<{ x: number; z0: number; n: number; step: number }> = ({ x, z0, n, step }) => (
  <group>
    {Array.from({ length: n }, (_, i) => <KitProp key={i} name="roy/tiang-trafo" p={[x, 0, z0 - i * step]} r={[0, Math.PI / 2, 0]} s={0.85} />)}
    {[-0.9, 0, 0.9].map((dx) => Array.from({ length: n - 1 }, (_, i) => (
      <mesh key={`${dx}-${i}`} position={[x + dx * 0.85, 8.4, z0 - (i + 0.5) * step]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.02, step, 4]} /><meshBasicMaterial color="#1a1a1a" /></mesh>
    )))}
  </group>
);

/* ------------------------------------------------------------------ isian per set */
export const DekorJalan: React.FC<{ f: number }> = ({ f }) => {
  const off = (x: number) => Math.abs(x) < 4.6;
  return (
    <group>
      <Sebar items={SEMAK} n={110} area={[-18, 18, -45, 12]} seed={3} avoid={off} />
      <Sebar items={BATU} n={36} area={[-18, 18, -45, 12]} seed={7} avoid={off} />
      <Sebar items={HIASAN} n={50} area={[-14, 14, -30, 10]} seed={11} avoid={off} />
      <SebarRanting n={14} area={[-12, 12, -26, 8]} seed={5} avoid={(x) => Math.abs(x) < 3.9} />
      <DeretTiang x={-5.6} z0={14} n={6} step={14} />
      <RambuPetir p={[4.6, 0, -3]} ry={-0.3} />
      <RambuPetir p={[-4.5, 0, -24]} ry={0.3} />
      <K n="log_large" p={[-7, 0, 1]} ry={0.4} s={4} />
      <K n="log_stackLarge" p={[-9, 0, -9]} ry={1.2} s={4} />
      <K n="rock_tallA" p={[9.5, 0, -2]} ry={0.6} s={3.5} tint="#76776f" />
      <K n="rock_tallE" p={[-10, 0, -18]} ry={2} s={4} tint="#6a6c66" />
      <Genangan f={f} p={[1.8, 0.075, -1]} s={1.3} seed={1} />
      <Genangan f={f} p={[-1.6, 0.075, -7]} s={1.6} seed={4} />
      <Genangan f={f} p={[2.2, 0.075, -15]} s={1.2} seed={8} />
      {/* patok reflektor tepi jalan */}
      {Array.from({ length: 12 }, (_, i) => <group key={i} position={[-4.1, 0, 10 - i * 6]}><Box s={[0.1, 0.9, 0.1]} c="#f0f0ea" p={[0, 0.45, 0]} o={false} /><Box s={[0.11, 0.14, 0.11]} c="#e85a2a" p={[0, 0.8, 0]} o={false} /></group>)}
    </group>
  );
};

export const DekorMenara: React.FC<{ f: number; yAt: (x: number, z: number) => number }> = ({ f, yAt }) => {
  const path = (x: number, z: number) => (Math.abs(x + 1.5 * ((z + 2.6) / 10)) < 2.4 && z > -4) || (x > -1.5 && x < 3 && z > -1 && z < 2.5) || (Math.abs(x) < 3 && Math.abs(z + 6) < 3) || (x > -0.5 && x < 5 && z > 0 && z < 7) || (x < -2 && z > 9);
  return (
    <group>
      <Sebar items={SEMAK} n={90} area={[-16, 16, -18, 10]} seed={21} avoid={path} />
      <Sebar items={BATU} n={30} area={[-16, 16, -18, 10]} seed={23} avoid={path} />
      <Sebar items={HIASAN} n={40} area={[-12, 12, -14, 8]} seed={25} avoid={path} />
      <SebarRanting n={10} area={[-12, 12, -14, 8]} seed={27} avoid={path} />
      <K n="tent_detailedClosed" p={[-6.5, 0, -3]} ry={0.8} s={4} />
      <K n="campfire_stones" p={[-4.6, 0, -0.8]} s={4} />
      <K n="log_stack" p={[5.8, 0, -2]} ry={-0.6} s={4} />
      <K n="sign" p={[3.4, 0, 3]} ry={-0.4} s={4.5} />
      {/* bendera taman berkibar */}
      <group position={[-3.2, yAt(-3.2, -6), -6]}>
        <Box s={[0.1, 6, 0.1]} c="#d8d8d0" p={[0, 3, 0]} o={false} />
        {Array.from({ length: 6 }, (_, i) => <Box key={i} s={[0.3, 0.9, 0.03]} c={i % 2 ? "#3a6a3a" : "#e8d8a0"} p={[0.18 + i * 0.3, 5.4 + Math.sin(f * 0.3 - i * 0.8) * 0.06 * i, Math.sin(f * 0.25 - i) * 0.08 * i]} r={[0, Math.sin(f * 0.25 - i * 0.7) * 0.4, 0]} o={false} />)}
      </group>
    </group>
  );
};

export const DekorRumah: React.FC<{ f: number }> = ({ f }) => {
  const clear = (x: number, z: number) => (x > -3.5 && x < 4.5 && z > -4 && z < 3.5) || (x > -6 && x < 3 && z < -7 && z > -17) || (x > -8 && x < -2 && z > -6 && z < -2);
  return (
    <group>
      <Sebar items={SEMAK} n={90} area={[-16, 16, -22, 3.6]} seed={31} avoid={clear} />
      <Sebar items={HIASAN} n={50} area={[-12, 12, -16, 3.6]} seed={33} avoid={clear} />
      <Sebar items={BATU} n={16} area={[-16, 16, -22, 3.6]} seed={35} avoid={clear} />
      {/* bunga sepanjang pagar */}
      {Array.from({ length: 20 }, (_, i) => <K key={i} n={["flower_yellowA", "flower_purpleB", "flower_yellowC", "plant_bushSmall"][i % 4]} p={[-9 + i * 0.95, 0, 3.4 + rnd(i, 3) * 0.3]} ry={i} s={3.4} />)}
      <SebarRanting n={10} area={[-12, 12, -16, 3]} seed={37} avoid={clear} />
      <K n="log_stackLarge" p={[-7.8, 0, -9]} ry={0.3} s={4} />
      <K n="tree_oak_dark" p={[9, 0, -9]} ry={1} s={5.5} />
      <K n="pot_large" p={[2.8, 0, -9.6]} s={3.5} />
      {/* kotak surat */}
      <group position={[5.4, 0, 4.4]}><Box s={[0.12, 1.2, 0.12]} c="#6a4a2e" p={[0, 0.6, 0]} o={false} /><Box s={[0.35, 0.3, 0.6]} c="#3a5a8a" p={[0, 1.3, 0]} o={false} /><Box s={[0.04, 0.22, 0.04]} c="#d83a2a" p={[0.2, 1.45, 0.15]} r={[0, 0, Math.sin(f * 0.2) * 0.2]} o={false} /></group>
      {/* gerobak dorong */}
      <group position={[-4.8, 0, -1.2]} rotation={[0, 0.7, 0]}><Box s={[0.8, 0.35, 1.1]} c="#a83a2a" p={[0, 0.55, 0]} o={false} /><mesh position={[0, 0.25, 0.6]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.22, 0.22, 0.1, 14]} /><meshStandardMaterial color="#222" /></mesh><Box s={[0.05, 0.05, 0.8]} c="#555" p={[0.3, 0.6, -0.8]} o={false} /><Box s={[0.05, 0.05, 0.8]} c="#555" p={[-0.3, 0.6, -0.8]} o={false} /></group>
    </group>
  );
};

/** interior pos jaga dipenuhi barang */
export const DekorPos: React.FC<{ f: number }> = ({ f }) => {
  const cols = ["#b84a3a", "#3a6a9a", "#d8b040", "#4a7a4a", "#8a5a9a", "#e8e0c8"];
  return (
    <group>
      {/* rak buku + kotak */}
      <group position={[5.5, 0, -2.2]}>
        <Box s={[0.6, 3.2, 2.2]} c="#6a4a30" p={[0, 1.6, 0]} o={false} />
        {[0.6, 1.3, 2.0, 2.7].map((y, j) => Array.from({ length: 7 }, (_, i) => <Box key={`${j}-${i}`} s={[0.4, 0.45 + rnd(i, j) * 0.15, 0.2]} c={cols[(i + j) % cols.length]} p={[-0.35, y + 0.25, -0.85 + i * 0.28]} r={[0, 0, (rnd(i, j + 5) - 0.5) * 0.2]} o={false} />))}
      </group>
      {/* gantungan mantel + jas hujan + topi cadangan */}
      <group position={[-5.3, 0, -1.5]}>
        <Box s={[0.08, 2.0, 0.08]} c="#5a3e28" p={[0, 1.0, 0]} o={false} />
        <Box s={[0.5, 1.1, 0.12]} c="#e8c030" p={[0.15, 1.3, 0]} r={[0, 0, 0.08 + Math.sin(f * 0.05) * 0.02]} o={false} />
        <mesh position={[0, 2.05, 0]} scale={[1, 0.25, 1]}><cylinderGeometry args={[0.38, 0.38, 0.2, 16]} /><meshStandardMaterial color="#c9a86a" /></mesh>
      </group>
      {/* kursi */}
      <group position={[-3.2, 0, -3.8]} rotation={[0, 0.4, 0]}><Box s={[0.7, 0.08, 0.7]} c="#7a5634" p={[0, 0.6, 0]} o={false} /><Box s={[0.7, 0.8, 0.08]} c="#7a5634" p={[0, 1.0, -0.32]} o={false} />{[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z], i) => <Box key={i} s={[0.06, 0.6, 0.06]} c="#5a3e28" p={[x, 0.3, z]} o={false} />)}</group>
      {/* barang di meja: teropong, cangkir, lampu meja, kotak P3K */}
      <Box s={[0.25, 0.14, 0.12]} c="#222" p={[-3.2, 1.13, -4.7]} o={false} />
      <mesh position={[-2.8, 1.14, -4.6]}><cylinderGeometry args={[0.07, 0.06, 0.16, 12]} /><meshStandardMaterial color="#e8e0d0" /></mesh>
      <group position={[-4.6, 1.06, -5.1]}><Box s={[0.05, 0.5, 0.05]} c="#333" p={[0, 0.25, 0]} o={false} /><mesh position={[0.1, 0.5, 0.05]} rotation={[0, 0, -0.6]}><coneGeometry args={[0.14, 0.2, 14, 1, true]} /><meshStandardMaterial color="#2a5a3a" side={THREE.DoubleSide} /></mesh><pointLight position={[0.15, 0.4, 0.1]} intensity={3} distance={3} color="#ffd890" /></group>
      <group position={[0.6, 2.2, -5.82]}><Box s={[0.55, 0.4, 0.15]} c="#f0f0ea" o={false} /><Box s={[0.08, 0.26, 0.02]} c="#d82a2a" p={[0, 0, 0.08]} o={false} /><Box s={[0.26, 0.08, 0.02]} c="#d82a2a" p={[0, 0, 0.08]} o={false} /></group>
      {/* kalender + jam dinding */}
      <Box s={[0.6, 0.8, 0.03]} c="#f4f0e4" p={[-0.6, 2.6, -5.82]} o={false} />
      <Box s={[0.6, 0.18, 0.035]} c="#c83a2a" p={[-0.6, 2.92, -5.81]} o={false} />
      <group position={[4.0, 3.2, -5.8]}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.05, 24]} /><meshStandardMaterial color="#f4f0e4" /></mesh><Box s={[0.02, 0.22, 0.02]} c="#222" p={[0, 0.08, 0.04]} r={[0, 0, -f * 0.02]} o={false} /></group>
      {/* lemari arsip + tanaman pot + karpet */}
      <Box s={[0.8, 1.4, 0.7]} c="#7a8a7a" p={[-5.4, 0.7, -4.8]} o={false} />
      {[0.35, 0.75, 1.15].map((y) => <Box key={y} s={[0.3, 0.05, 0.02]} c="#c8c8c0" p={[-5.4, y, -4.44]} o={false} />)}
      <KitProp name={`${KN}pot_large`} p={[3.2, 0, -5.2]} s={3} />
      <KitProp name={`${KN}plant_bushDetailed`} p={[3.2, 0.7, -5.2]} s={2.2} />
      <Box s={[3.2, 0.02, 2.0]} c="#8a3a2a" p={[1.6, 0.012, -2.6]} o={false} />
      <Box s={[2.8, 0.022, 1.6]} c="#c8a050" p={[1.6, 0.014, -2.6]} o={false} />
      {/* rak senapan diganti: jas hujan; ember bocor dari atap (hujan menetes) */}
      <mesh position={[-1.4, 0.18, -2.0]}><cylinderGeometry args={[0.22, 0.18, 0.36, 16]} /><meshStandardMaterial color="#8a9aa8" metalness={0.5} roughness={0.4} /></mesh>
      {Array.from({ length: 3 }, (_, i) => { const t = ((f * 0.025 + i / 3) % 1); return <mesh key={i} position={[-1.4, 4.1 - t * 3.8, -2.0]} scale={[0.03, 0.06, 0.03]}><sphereGeometry args={[1, 6, 5]} /><meshBasicMaterial color="#7ab8f0" /></mesh>; })}
    </group>
  );
};

export const DekorKolam: React.FC<{ f: number }> = ({ f }) => {
  const inPond = (x: number, z: number) => (x / 9) ** 2 + ((z + 7) / 6) ** 2 < 1.15;
  const clear = (x: number, z: number) => inPond(x, z) || (x > -4 && x < 9 && z > -4.5 && z < 3) || z > 3;
  return (
    <group>
      <Sebar items={SEMAK} n={100} area={[-18, 18, -24, 3]} seed={41} avoid={clear} />
      <Sebar items={HIASAN} n={44} area={[-15, 15, -20, 3]} seed={43} avoid={clear} />
      {/* batu di tepi kolam */}
      {Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2 + rnd(i, 1) * 0.2; const x = Math.cos(a) * 9.3, z = -7 + Math.sin(a) * 6.3; if (z > -3 && x > -4) return null; return <K key={i} n={["rock_smallA", "rock_smallC", "rock_smallE"][i % 3]} p={[x, 0, z]} ry={i} s={2.4 + rnd(i, 2) * 1.4} tint={["#6e706c", "#7c7d78", "#5f625e"][i % 3]} />; })}
      {/* teratai mengapung */}
      {Array.from({ length: 12 }, (_, i) => <K key={`l${i}`} n={i % 2 ? "lily_large" : "lily_small"} p={[(rnd(i, 5) - 0.5) * 12, 0.05 + Math.sin(f * 0.04 + i) * 0.01, -9 + (rnd(i, 6) - 0.5) * 6]} ry={i * 0.7} s={3} />)}
      {/* gelagah tepi air */}
      {Array.from({ length: 18 }, (_, i) => { const a = Math.PI * (0.95 + rnd(i, 7) * 1.1); return <K key={`r${i}`} n={i % 2 ? "grass_large" : "plant_flatTall"} p={[Math.cos(a) * 9.6, 0, -7 + Math.sin(a) * 6.4]} ry={i} s={3.6 + rnd(i, 8)} />; })}
      <SebarRanting n={10} area={[-15, 15, -20, 3]} seed={47} avoid={clear} />
      <K n="canoe" p={[-7.5, 0.05, -1.6]} ry={0.5} s={3.6} />
      <K n="canoe_paddle" p={[-6.2, 0.05, -0.6]} ry={1.4} s={3.6} />
      <K n="tent_smallOpen" p={[-10.5, 0, -4]} ry={1.1} s={4.2} />
      <K n="campfire_logs" p={[-8.6, 0, 0.4]} s={4} />
      <K n="log_large" p={[11, 0, -1]} ry={-0.3} s={3.6} />
      {/* dermaga kayu kecil */}
      <group position={[4.2, 0, -12.6]} rotation={[0, -0.25, 0]}>
        {Array.from({ length: 8 }, (_, i) => <Box key={i} s={[1.6, 0.08, 0.32]} c="#8a6440" p={[0, 0.3, i * 0.36]} o={false} />)}
        {[[-0.7, 0], [0.7, 0], [-0.7, 2.5], [0.7, 2.5]].map(([x, z], i) => <Box key={`k${i}`} s={[0.12, 0.8, 0.12]} c="#5a3e28" p={[x, 0.2, z]} o={false} />)}
      </group>
      {/* lapis depan: rumput pendek & kerikil di antara kamera dan tokoh */}
      {Array.from({ length: 34 }, (_, i) => { const x = -7 + rnd(i, 61) * 15, z = 0.4 + rnd(i, 62) * 2.2; if (x > -2.6 && x < -0.3 && z < 1.4) return null; return <K key={`fg${i}`} n={["grass", "grass_large", "rock_smallFlatA", "grass_leafs", "flower_yellowB"][i % 5]} p={[x, 0, z]} ry={i * 1.3} s={1.6 + rnd(i, 63) * 0.8} tint={i % 5 === 2 ? "#707270" : i % 5 === 4 ? undefined : "#5f7d3c"} />; })}
      {/* ember ikan */}
      <mesh position={[-2.6, 0.2, 0.4]}><cylinderGeometry args={[0.2, 0.16, 0.4, 16]} /><meshStandardMaterial color="#b8c0c8" metalness={0.5} roughness={0.4} /></mesh>
    </group>
  );
};
