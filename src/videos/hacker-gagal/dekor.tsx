/* ================================================================== */
/* 4 SET RAMAI "HACKER INI GAGAL 47 KALI": kamar hacker · gang · teras · ruang tengah */
/* Kit CC0 (Kenney) + properti prosedural. Semua koordinat lokal set.   */
/* ================================================================== */
import React from "react";
import { Box, KitProp, P, G, Tex, label, SebarKit, LightShaft } from "../../engine";
import type { SebarItem, Vec3 } from "../../engine";
import { drawClock } from "../../style/textures";
import { drawCalendar, drawPhoto } from "../../style/textures";
import { LIST_A, LIST_B, LIST_C, LIST_D, SEBAR_A_CRUSHED, SEBAR_B_RUMPUT, SEBAR_C_TAMAN } from "./kit";
import type { Item } from "./kit";
import { AntenaWajan, CupMi, Jemuran, KabelSemrawut, KalengEnergi, Kucing, KursiRotan, MonitorHacker, NeonHack, PapanTulis, PiringAyam, RakServer, Router, SarungTinju, StickyNotes } from "./props";

/** ubah daftar Item (skala di indeks 5) menjadi item SebarKit dengan variasi skala ±10% */
const sb = (l: Item[]): SebarItem[] => l.map((i) => [i[0], (i[5] ?? 1) * 0.88, (i[5] ?? 1) * 1.15]);

/** pasang daftar kit; bayangan hanya untuk benda besar (hemat render) */
const Put: React.FC<{ list: Item[] }> = ({ list }) => (
  <group>
    {list.map(([n, x, y, z, ry = 0, s = 1, t], i) => <KitProp key={i} name={n} p={[x, y, z]} r={[0, ry, 0]} s={s} tint={t} noShadow={s < 2 || i % 2 === 1} />)}
  </group>
);

const Poster: React.FC<{ p: Vec3; r?: Vec3; w?: number; h?: number; txt: string; bg: string; fg: string; k: string }> = ({ p, r, w = 1.6, h = 2.2, txt, bg, fg, k }) => (
  <Tex w={w} h={h} k={k} px={384} p={p} r={r} o={false} draw={label(txt, bg, fg, "900 62px Impact, sans-serif", fg)} />
);

export type LayarState = { mode: "denied" | "terminal" | "wifi" | "langganan" | "buffering"; n: number };

/* ---------------- A: KAMAR HACKER ---------------- */
export const KamarHacker: React.FC<{ f: number; layar?: LayarState; padam?: boolean }> = ({ f, layar = { mode: "denied", n: 47 }, padam = false }) => (
  <group>
    {/* cangkang kamar */}
    <Box s={[20, 0.2, 15]} c="#2a2733" p={[0, -0.1, -0.5]} o={false} />
    <Box s={[20, 7, 0.3]} c="#2b2150" p={[0, 3.5, -7.5]} o={false} />
    <Box s={[0.3, 7, 15]} c="#251d44" p={[-10, 3.5, -0.5]} o={false} />
    <Box s={[0.3, 7, 15]} c="#251d44" p={[10, 3.5, -0.5]} o={false} />
    <Box s={[20, 0.14, 0.1]} c="#ff3fd0" p={[0, 0.15, -7.3]} o={false} /> {/* strip neon lantai */}
    <Box s={[0.1, 0.14, 15]} c="#33e0ff" p={[-9.8, 0.15, -0.5]} o={false} />
    <Box s={[20, 0.3, 15]} c="#1a1530" p={[0, 7.1, -0.5]} o={false} />
    {[-6, -2, 2, 6].map((x, i) => <Box key={`tb${i}`} s={[0.18, 0.12, 9]} c={i % 2 ? "#33e0ff" : "#ff3fd0"} p={[x, 6.9, -1.5]} o={false} />)}
    <Box s={[20, 0.12, 0.12]} c="#c04bff" p={[0, 6.9, -7.2]} o={false} />
    {/* layar cermin besar + dua monitor + dekor dinding */}
    <Box s={[5.6, 3.6, 0.2]} c="#14121c" p={[0, 3.55, -7.2]} o={false} />
    <MonitorHacker p={[0, 0.2, -7.0]} s={3.5} layar={layar.mode} n={layar.n} seed={4} />
    <MonitorHacker p={[-1.6, 0.91, -0.55]} r={[0, 0.5, 0]} s={0.78} layar="terminal" seed={2} />
    <MonitorHacker p={[1.6, 0.91, -0.55]} r={[0, -0.5, 0]} s={0.78} layar="terminal" seed={9} />
    <NeonHack p={[7.2, 5.3, -7.2]} s={1.5} />
    <NeonHack p={[-6.8, 5.5, -7.2]} s={1.2} text="DENIED?" color="#33e0ff" />
    <PapanTulis p={[-7.4, 0.0, -7.0]} s={1.7} />
    <StickyNotes p={[-4.6, 2.2, -7.3]} s={1.5} cols={5} rows={5} />
    <Tex w={1.5} h={1.5} k="jam-hacker" px={256} p={[3.8, 5.4, -7.3]} o={false} draw={drawClock} />
    <Poster p={[5.9, 3.5, -7.3]} txt={"HACKER\nSEJATI"} bg="#14121c" fg="#c04bff" k="po1" />
    <Poster p={[-9.8, 3.9, -4.2]} r={[0, Math.PI / 2, 0]} txt={"NO\nPAIN\nNO WIFI"} bg="#1c1030" fg="#33e0ff" k="po2" />
    <Poster p={[-9.8, 3.9, 0.2]} r={[0, Math.PI / 2, 0]} txt={"404\nSLEEP\nNOT FOUND"} bg="#2a1020" fg="#ff6aa8" k="po3" />
    <SarungTinju p={[3.6, 3.3, -7.3]} s={2.4} />
    {/* rak server, kabel, kipas */}
    <RakServer p={[8.2, 0, -6.4]} s={1.2} f={f} />
    <RakServer p={[6.6, 0, -6.7]} s={1.2} f={f + 9} />
    <KabelSemrawut p={[-3.8, 0, -2.8]} s={1.1} n={7} />
    <KabelSemrawut p={[3.6, 0, -2.6]} s={1.0} n={5} />
    {/* kaleng hook, cup mi, sampah gepeng */}
    <KalengEnergi p={[-2.35, 0.91, 0.3]} s={1.0} /><KalengEnergi p={[-2.05, 0.91, 0.42]} s={1.0} /><KalengEnergi p={[-2.6, 0.91, 0.5]} s={1.0} gepeng />
    <CupMi p={[2.1, 0.91, 0.4]} s={1.1} /><CupMi p={[2.55, 0.91, 0.2]} s={1.1} /><CupMi p={[-1.5, 0.91, -0.3]} s={1.1} /><CupMi p={[4.5, 0, 2.4]} s={2.4} />
    <SebarKit items={sb(SEBAR_A_CRUSHED)} n={16} area={[-5, 5, 1.0, 5.5]} seed={3} shadowEvery={9} />
    <Put list={LIST_A} />
    {/* lampu praktis + sorot berwarna (rim) */}
    {!padam && <pointLight position={[0, 2.6, -5.4]} intensity={16} distance={11} color="#ff3a3a" />}
    {!padam && <spotLight position={[6.5, 6, 3.5]} angle={0.55} penumbra={0.9} intensity={90} distance={24} color="#ff4fd8" target-position={[0, 1.4, -1.2]} />}
    {!padam && <spotLight position={[-6.5, 6, 3.5]} angle={0.55} penumbra={0.9} intensity={80} distance={24} color="#33e0ff" target-position={[0, 1.4, -1.2]} />}
    <pointLight position={[0, 2.4, 1.0]} intensity={padam ? 0 : 7} distance={9} color="#ffcf90" />
    <pointLight position={[5.5, 3.6, -5.5]} intensity={padam ? 0 : 22} distance={13} color="#c04bff" />
    <pointLight position={[-5.5, 3.6, -5.5]} intensity={padam ? 0 : 18} distance={13} color="#33e0ff" />
    {padam && <pointLight position={[0, 3.2, -5.0]} intensity={26} distance={14} color="#ff2a2a" />}
  </group>
);

/** bulan + bintang untuk langit malam (basic material, tanpa tone map) */
const Langit: React.FC = () => (
  <group>
    <mesh position={[-30, 30, -60]}><sphereGeometry args={[4, 24, 16]} /><meshBasicMaterial color="#f4f0d8" toneMapped={false} /></mesh>
    <mesh position={[-30, 30, -60.5]}><sphereGeometry args={[7, 24, 16]} /><meshBasicMaterial color="#8aa0e0" transparent opacity={0.18} toneMapped={false} depthWrite={false} /></mesh>
    {Array.from({ length: 70 }, (_, i) => { const a = Math.sin(i * 12.9) * 43758.5; const b = Math.sin(i * 78.2) * 24634.6; const x = (a - Math.floor(a)) * 100 - 50, y = 14 + (b - Math.floor(b)) * 36; return <mesh key={i} position={[x, y, -62]}><sphereGeometry args={[0.12 + (i % 3) * 0.06, 5, 4]} /><meshBasicMaterial color={i % 5 ? "#dfe8ff" : "#ffe9a8"} toneMapped={false} /></mesh>; })}
  </group>
);

/* ---------------- B: GANG / HALAMAN (malam) ---------------- */
export const Gang: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Box s={[90, 0.2, 46]} c="#1d1f2a" p={[0, -0.1, 3]} o={false} />
    <Box s={[90, 0.12, 5]} c="#3a3d4c" p={[0, 0.0, -2.0]} o={false} />
    {Array.from({ length: 14 }, (_, i) => <Box key={i} s={[2.2, 0.03, 0.22]} c="#e8d060" p={[-30 + i * 4.6, 0.07, 7.0]} o={false} />)}
    <Put list={LIST_B} />
    <SebarKit items={sb(SEBAR_B_RUMPUT)} n={40} area={[-26, 26, -3.4, -2.2]} seed={7} shadowEvery={8} />
    <AntenaWajan p={[1.4, 5.6, -9.6]} s={1.6} />
    <Jemuran p={[-14.5, 0, -3.8]} s={1.7} />
    <Kucing p={[-4.5, 1.95, -1.2]} s={1.15} f={f} />
    <Kucing p={[2.6, 0.02, -1.6]} s={1.05} f={f + 17} warna="#8a8a92" />
    <group position={[16.5, 0, 4.2]}><P g={G.box(2, 0.1, 1.2)} c="#c8453a" position={[0, 0.9, 0]} /><P g={G.box(2.1, 1.1, 1.3)} c="#c8453a" position={[0, 0.5, 0]} /></group>
    {/* tali lampu hias antar tiang */}
    {Array.from({ length: 22 }, (_, i) => <P key={i} g={G.sph(0.09, 6, 5)} c={["#ffe14a", "#ff8fb1", "#7fe0ff", "#a8f08a"][i % 4]} position={[-9 + i * 0.82, 4.6 - Math.sin((i / 21) * Math.PI) * -0.0 - 0.45 * Math.sin((i / 21) * Math.PI), -3.2]} o={false} />)}
    <LightShaft from={[-16, 6.6, -2.6]} to={[-16, 0, -1.2]} r0={0.2} r1={2.4} color="#ffd890" strength={0.28} />
    <LightShaft from={[8, 6.6, -2.6]} to={[8, 0, -1.2]} r0={0.2} r1={2.4} color="#ffd890" strength={0.28} />
    <Langit />
    <pointLight position={[-16, 7, -2.6]} intensity={40} distance={16} color="#ffd890" />
    <pointLight position={[8, 7, -2.6]} intensity={40} distance={16} color="#ffd890" />
    <pointLight position={[1.4, 6.5, -9]} intensity={10} distance={8} color="#7fe0ff" />
  </group>
);

/* ---------------- C: TERAS BU TINI (siang terang) ---------------- */
export const Teras: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Box s={[90, 0.2, 46]} c="#7bbf58" p={[0, -0.1, 3]} o={false} />
    <Box s={[3.2, 0.06, 18]} c="#d8c8a0" p={[1.7, 0.02, -2.0]} o={false} />
    <Put list={LIST_C} />
    <SebarKit items={sb(SEBAR_C_TAMAN)} n={60} area={[-13, 13, -5.4, 5.0]} seed={11} avoid={(x, z) => Math.abs(x - 1.7) < 2.0 && z < 1} shadowEvery={9} />
    <KursiRotan p={[-6.8, 0, -5.4]} s={1.8} r={[0, 0.5, 0]} />
    <Box s={[1.6, 0.05, 1.0]} c="#c8453a" p={[-3.4, 0.03, -5.4]} o={false} /> {/* keset */}
    <Kucing p={[-2.6, 0.05, -5.2]} s={1.2} f={f} />
    {[0, 1, 2, 3].map((i) => <Box key={i} s={[0.5, 0.12, 0.2]} c={["#3a7ac8", "#f2c94a", "#c8453a", "#6bbf6a"][i]} p={[-4.6 + i * 0.4, 0.07, -4.6 + (i % 2) * 0.3]} r={[0, 0.5 + i, 0]} o={false} />)}
    <PiringAyam p={[5.6, 1.0, -6.6]} s={3} />
    {Array.from({ length: 16 }, (_, i) => <P key={i} g={G.sph(0.13, 6, 5)} c={["#ffe14a", "#ff8fb1", "#7fe0ff", "#a8f08a"][i % 4]} position={[-10 + i * 1.3, 5.0 - 0.5 * Math.sin((i / 15) * Math.PI), -3.0]} o={false} />)}
    {[0, 1, 2].map((i) => <P key={`b${i}`} g={G.sph(0.14, 7, 6)} c={["#3a3a42", "#8a6a3a", "#c8453a"][i]} position={[8.4 + i * 0.6, 4.55 - 0.2 * Math.sin(i), -3.0]} o={false} />)}
  </group>
);

/* ---------------- D: RUANG TENGAH BU TINI (hangat) ---------------- */
export const RuangTengah: React.FC<{ f: number; layar?: number }> = ({ f, layar = 7 }) => (
  <group>
    <Box s={[20, 0.2, 14]} c="#b98a56" p={[0, -0.1, -1]} o={false} />
    {Array.from({ length: 20 }, (_, i) => <Box key={i} s={[0.04, 0.02, 14]} c="#9a6c3c" p={[-9.5 + i, 0.01, -1]} o={false} />)}
    <Box s={[20, 6.4, 0.3]} c="#f4e3bf" p={[0, 3.2, -7.5]} o={false} />
    <Box s={[0.3, 6.4, 14]} c="#efd9ac" p={[-10, 3.2, -1]} o={false} />
    <Box s={[0.3, 6.4, 14]} c="#efd9ac" p={[10, 3.2, -1]} o={false} />
    <Box s={[20, 0.4, 0.2]} c="#c8965a" p={[0, 0.2, -7.3]} o={false} />
    <Box s={[3.4, 2.6, 0.15]} c="#bfe4ff" p={[-5.2, 3.6, -7.3]} o={false} /> {/* jendela */}
    <Tex w={1.5} h={2.0} k="kalender-tini" px={384} p={[1.2, 3.6, -7.3]} o={false} draw={drawCalendar} />
    <Tex w={1.8} h={1.3} k="foto-tini" px={384} p={[-1.8, 3.9, -7.3]} o={false} draw={drawPhoto} />
    <Tex w={1.2} h={1.2} k="jam-tini" px={256} p={[5.6, 4.6, -7.3]} o={false} draw={drawClock} />
    <Router p={[-0.2, 0.8, -6.0]} s={1.3} f={f} />
    <MonitorHacker p={[3.5, 0.84, 0.5]} s={0.5} layar="buffering" n={layar} />
    <PiringAyam p={[4.4, 0.86, 1.0]} s={3.4} />
    <P g={G.cyl(0.32, 0.3, 0.5, 12)} c="#e8e0cc" position={[2.9, 1.05, 0.9]} /> {/* toples kerupuk */}
    <Kucing p={[-3.5, 0.66, -4.6]} s={1.0} f={f} warna="#d8d0c0" />
    <Put list={LIST_D} />
    <pointLight position={[0, 4.2, -1]} intensity={22} distance={16} color="#ffe2b0" />
    <pointLight position={[-7, 3, -5]} intensity={10} distance={9} color="#ffd8a0" />
  </group>
);
