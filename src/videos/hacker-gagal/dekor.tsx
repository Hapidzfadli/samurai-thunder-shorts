/* ================================================================== */
/* 4 SET RAMAI "HACKER INI GAGAL 47 KALI": kamar hacker · gang · teras · ruang tengah */
/* Kit CC0 (Kenney) + properti prosedural. Semua koordinat lokal set.   */
/* ================================================================== */
import React from "react";
import { Box, RBox, KitProp, P, G, Tex, label, SebarKit, LightShaft, Dust } from "../../engine";
import * as THREE from "three";
import { grime, kayu } from "./tekstur";
import type { SebarItem, Vec3 } from "../../engine";
import { drawClock } from "../../style/textures";
import { drawCalendar, drawPhoto } from "../../style/textures";
import { LIST_A, LIST_B, LIST_C, LIST_D, SEBAR_A_CRUSHED, SEBAR_B_RUMPUT, SEBAR_C_TAMAN } from "./kit";
import type { Item } from "./kit";
import type { LoginInfo } from "./layar";
import { AntenaWajan, CupMi, GerobakBakso, Jemuran, KabelSemrawut, KalengEnergi, Kucing, KursiRotan, MonitorHacker, NeonHack, PapanTulis, PiringAyam, RakServer, Router, SarungTinju, StickyNotes } from "./props";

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

export type LayarState = { mode: "denied" | "terminal" | "wifi" | "langganan" | "buffering" | "login"; n: number; login?: LoginInfo };

/* ---------------- A: KAMAR HACKER ---------------- */
export const KamarHacker: React.FC<{ f: number; layar?: LayarState; padam?: boolean }> = ({ f, layar = { mode: "denied", n: 47 }, padam = false }) => (
  <group>
    {/* cangkang kamar */}
    <Box s={[20, 0.2, 15]} c="#2a2733" p={[0, -0.1, -0.5]} o={false} />
    <Box s={[20, 7, 0.3]} c="#2b2150" p={[0, 3.5, -7.5]} o={false} />
    <Box s={[0.3, 7, 15]} c="#251d44" p={[-10, 3.5, -0.5]} o={false} />
    <Box s={[0.3, 7, 15]} c="#251d44" p={[10, 3.5, -0.5]} o={false} />
    <Tex w={20} h={15} k="lantai-kamar" px={1024} rep={[1, 1]} p={[0, 0.012, -0.5]} r={[-Math.PI / 2, 0, 0]} o={false} rough={0.55} draw={grime("#2e2a3c", 3, { tiles: 8, scuff: 40 })} />
    <Tex w={20} h={7} k="dinding-kamar-b" px={1024} p={[0, 3.5, -7.34]} o={false} draw={grime("#30235a", 5, { streak: 22 })} />
    <Tex w={15} h={7} k="dinding-kamar-l" px={768} p={[-9.84, 3.5, -0.5]} r={[0, Math.PI / 2, 0]} o={false} draw={grime("#281f4c", 8, { streak: 16 })} />
    <Tex w={15} h={7} k="dinding-kamar-r" px={768} p={[9.84, 3.5, -0.5]} r={[0, -Math.PI / 2, 0]} o={false} draw={grime("#281f4c", 9, { streak: 16 })} />
    <RBox s={[20, 0.45, 0.22]} c="#1b1536" p={[0, 0.23, -7.28]} rr={0.2} o={false} />
    <RBox s={[0.22, 0.45, 15]} c="#1b1536" p={[-9.78, 0.23, -0.5]} rr={0.2} o={false} />
    <RBox s={[0.22, 0.45, 15]} c="#1b1536" p={[9.78, 0.23, -0.5]} rr={0.2} o={false} />
    {[-6.7, -2.2, 2.2, 6.7].map((x) => <RBox key={`pil${x}`} s={[0.35, 7, 0.3]} c="#1d1738" p={[x, 3.5, -7.3]} rr={0.18} o={false} />)}
    <Box s={[20, 0.14, 0.1]} c="#ff3fd0" p={[0, 0.15, -7.3]} o={false} /> {/* strip neon lantai */}
    <Box s={[0.1, 0.14, 15]} c="#33e0ff" p={[-9.8, 0.15, -0.5]} o={false} />
    <Box s={[20, 0.3, 15]} c="#1a1530" p={[0, 7.1, -0.5]} o={false} />
    {[-6, -2, 2, 6].map((x, i) => <Box key={`tb${i}`} s={[0.18, 0.12, 9]} c={i % 2 ? "#33e0ff" : "#ff3fd0"} p={[x, 6.9, -1.5]} o={false} />)}
    <Box s={[20, 0.12, 0.12]} c="#c04bff" p={[0, 6.9, -7.2]} o={false} />
    {/* layar cermin besar + dua monitor + dekor dinding */}
    <Box s={[5.6, 3.6, 0.2]} c="#14121c" p={[0, 3.55, -7.2]} o={false} />
    <MonitorHacker p={[0, 0.2, -7.0]} s={3.5} layar={layar.mode} n={layar.n} login={layar.login} seed={4} />
    {padam && <Box s={[5.0, 3.05, 0.04]} c="#040308" p={[0, 3.525, -6.74]} o={false} />}
    <MonitorHacker p={[-1.6, 0.91, -0.55]} r={[0, 0.5, 0]} s={0.78} layar="terminal" seed={2 + (Math.floor(f / 9) % 5)} />
    <MonitorHacker p={[1.6, 0.91, -0.55]} r={[0, -0.5, 0]} s={0.78} layar="terminal" seed={9 + (Math.floor(f / 11) % 5)} />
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
    {!padam && <pointLight position={[0, 2.6, -5.4]} intensity={16 * (1 - 0.1 * Math.max(0, Math.sin(f * 0.9) * Math.sin(f * 0.37)))} distance={11} color="#ff3a3a" />}
    {!padam && <pointLight position={[-1.6, 1.7, 0.2]} intensity={6} distance={6} color="#6aa8ff" />}
    {!padam && <pointLight position={[1.6, 1.7, 0.2]} intensity={6} distance={6} color="#6aa8ff" />}
    <LightShaft from={[0, 3.6, -6.9]} to={[0, 0.2, 1.6]} r0={1.3} r1={3.6} color={padam ? "#ff2a2a" : "#ff4a4a"} strength={padam ? 0.2 : 0.11} />
    <Dust center={[0, 3.0, -1.0]} size={[17, 5.5, 11]} n={130} frame={f} color="#c8b0ff" />
    {!padam && <spotLight position={[6.5, 6, 3.5]} angle={0.55} penumbra={0.9} intensity={90} distance={24} color="#ff4fd8" target-position={[0, 1.4, -1.2]} />}
    {!padam && <spotLight position={[-6.5, 6, 3.5]} angle={0.55} penumbra={0.9} intensity={80} distance={24} color="#33e0ff" target-position={[0, 1.4, -1.2]} />}
    <pointLight position={[0, 2.4, 1.0]} intensity={padam ? 0 : 7} distance={9} color="#ffcf90" />
    <pointLight position={[5.5, 3.6, -5.5]} intensity={padam ? 0 : 22 * (0.86 + 0.14 * Math.sin(f * 1.7 + 2) * Math.sin(f * 0.23))} distance={13} color="#c04bff" />
    <pointLight position={[-5.5, 3.6, -5.5]} intensity={padam ? 0 : 18 * (0.9 + 0.1 * Math.sin(f * 1.3) * Math.sin(f * 0.41 + 1))} distance={13} color="#33e0ff" />
    {padam && <pointLight position={[0, 3.2, -5.0]} intensity={26} distance={14} color="#ff2a2a" />}
  </group>
);

/** kubah langit gradasi + awan/bintang bergaya ilustrasi (tekstur kanvas, tanpa tone map). malam: biru tua dalam; siang: biru lembut kurang jenuh */
const Langit: React.FC<{ mode?: "malam" | "siang" }> = ({ mode = "malam" }) => {
  const tex = React.useMemo(() => {
    const W = 2048, H = 1024, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d")!;
    const g = c.createLinearGradient(0, 0, 0, H);
    if (mode === "malam") { g.addColorStop(0, "#050a22"); g.addColorStop(0.45, "#0c1a48"); g.addColorStop(0.72, "#1e3270"); g.addColorStop(1, "#3a4a92"); }
    else { g.addColorStop(0, "#3f7fc4"); g.addColorStop(0.5, "#7db4e4"); g.addColorStop(0.78, "#bcd8ee"); g.addColorStop(1, "#e6ecf0"); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = (n: number) => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };
    if (mode === "malam") {
      for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${0.35 + r(i) * 0.6})`; c.beginPath(); c.arc(r(i * 3) * W, r(i * 5) * H * 0.55, 0.8 + r(i * 7) * 1.8, 0, 7); c.fill(); }
      const mg = c.createRadialGradient(W * 0.2, H * 0.22, 6, W * 0.2, H * 0.22, 150); mg.addColorStop(0, "rgba(255,250,225,1)"); mg.addColorStop(0.18, "rgba(255,248,215,0.95)"); mg.addColorStop(0.2, "rgba(170,190,255,0.35)"); mg.addColorStop(1, "rgba(120,150,240,0)");
      c.fillStyle = mg; c.fillRect(0, 0, W, H);
    }
    for (let i = 0; i < (mode === "malam" ? 9 : 14); i++) { // awan gaya ilustrasi
      const x = r(i * 11) * W, y = H * (0.36 + r(i * 13) * 0.3), w = 160 + r(i * 17) * 280;
      for (let k = 0; k < 6; k++) { const cx = x + (k - 2.5) * w * 0.28, cy = y + Math.sin(k * 1.9 + i) * 14, rad = w * (0.22 + r(i * 3 + k) * 0.16);
        const cg = c.createRadialGradient(cx, cy - rad * 0.2, rad * 0.1, cx, cy, rad);
        if (mode === "malam") { cg.addColorStop(0, "rgba(120,140,210,0.30)"); cg.addColorStop(1, "rgba(60,80,150,0)"); } else { cg.addColorStop(0, "rgba(255,255,255,0.95)"); cg.addColorStop(0.7, "rgba(238,244,252,0.7)"); cg.addColorStop(1, "rgba(190,208,230,0)"); }
        c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, rad, 0, 7); c.fill(); }
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [mode]);
  return <mesh frustumCulled={false} renderOrder={-2}><sphereGeometry args={[430, 48, 24]} /><meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} fog={false} depthWrite={false} /></mesh>;
};

/* ---------------- B: GANG / HALAMAN (malam) ---------------- */
export const Gang: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Box s={[90, 0.2, 46]} c="#1d1f2a" p={[0, -0.1, 3]} o={false} />
    <Tex w={90} h={46} k="aspal-gang" px={1024} p={[0, 0.012, 3]} r={[-Math.PI / 2, 0, 0]} o={false} rough={0.35} draw={grime("#262837", 21, { scuff: 70, streak: 0, dark: "rgba(0,0,10,0.2)" })} />
    <RBox s={[90, 0.18, 5]} c="#3a3d4c" p={[0, 0.06, -2.0]} rr={0.1} o={false} />
    {Array.from({ length: 14 }, (_, i) => <Box key={i} s={[2.2, 0.03, 0.22]} c="#e8d060" p={[-30 + i * 4.6, 0.07, 7.0]} o={false} />)}
    <Put list={LIST_B} />
    <SebarKit items={sb(SEBAR_B_RUMPUT)} n={52} area={[-26, 26, -3.6, -1.9]} seed={7} shadowEvery={8} f={f} sway={0.07} />
    <Dust center={[0, 3.2, 0]} size={[44, 6.5, 18]} n={170} frame={f} color="#9fb4ff" />
    <AntenaWajan p={[1.4, 5.6, -9.6]} s={1.6} />
    <Jemuran p={[-14.5, 0, -3.8]} s={1.7} />
    <Kucing p={[-4.5, 1.95, -1.2]} s={1.15} f={f} />
    <Kucing p={[2.6, 0.02, -1.6]} s={1.05} f={f + 17} warna="#8a8a92" />
    <GerobakBakso p={[16.8, 0, 4.4]} s={1.25} r={[0, -0.5, 0]} />
    <pointLight position={[16, 3.2, 6]} intensity={14} distance={9} color="#ffb060" />
    {/* tali lampu hias antar tiang */}
    {Array.from({ length: 22 }, (_, i) => <P key={i} g={G.sph(0.09, 6, 5)} c={["#ffe14a", "#ff8fb1", "#7fe0ff", "#a8f08a"][i % 4]} position={[-9 + i * 0.82, 4.6 - Math.sin((i / 21) * Math.PI) * -0.0 - 0.45 * Math.sin((i / 21) * Math.PI), -3.2]} o={false} />)}
    <LightShaft from={[-16, 6.6, -2.6]} to={[-16, 0, -1.2]} r0={0.2} r1={2.4} color="#ffd890" strength={0.28} />
    <LightShaft from={[8, 6.6, -2.6]} to={[8, 0, -1.2]} r0={0.2} r1={2.4} color="#ffd890" strength={0.28} />
    <Langit mode="malam" />
    <pointLight position={[-16, 7, -2.6]} intensity={40} distance={16} color="#ffd890" />
    <pointLight position={[8, 7, -2.6]} intensity={40} distance={16} color="#ffd890" />
    <pointLight position={[1.4, 6.5, -9]} intensity={10} distance={8} color="#7fe0ff" />
  </group>
);

/* ---------------- C: TERAS BU TINI (siang terang) ---------------- */
export const Teras: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Box s={[90, 0.2, 46]} c="#7bbf58" p={[0, -0.1, 3]} o={false} />
    <Tex w={90} h={46} k="rumput-teras" px={1024} p={[0, 0.012, 3]} r={[-Math.PI / 2, 0, 0]} o={false} draw={grime("#86be66", 31, { scuff: 0, streak: 0, dark: "rgba(20,50,10,0.2)" })} />
    <Box s={[3.2, 0.06, 18]} c="#d8c8a0" p={[1.7, 0.02, -2.0]} o={false} />
    <Put list={LIST_C} />
    <SebarKit items={sb(SEBAR_C_TAMAN)} n={64} area={[-13, 13, -5.4, 5.0]} seed={11} avoid={(x, z) => Math.abs(x - 1.7) < 2.0 && z < 1} shadowEvery={9} f={f} sway={0.06} />
    <Langit mode="siang" />
    <LightShaft from={[-10, 13, -3]} to={[1.5, 0, 2.5]} r0={0.9} r1={4.2} color="#fff0c0" strength={0.07} />
    <Dust center={[0, 3.5, -1]} size={[26, 6, 14]} n={70} frame={f} color="#fff4c8" />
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
    <Tex w={20} h={14} k="lantai-kayu" px={1024} p={[0, 0.012, -1]} r={[-Math.PI / 2, 0, 0]} o={false} rough={0.5} draw={kayu("#b98a56", 41)} />
    <Box s={[20, 6.4, 0.3]} c="#f4e3bf" p={[0, 3.2, -7.5]} o={false} />
    <Tex w={20} h={6.4} k="dinding-tengah" px={1024} p={[0, 3.2, -7.34]} o={false} draw={grime("#f1dfb8", 51, { streak: 8, scuff: 10, dark: "rgba(80,40,10,0.28)" })} />
    <RBox s={[3.8, 3.0, 0.2]} c="#c8965a" p={[-5.2, 3.6, -7.28]} rr={0.1} o={false} />
    <Box s={[0.3, 6.4, 14]} c="#efd9ac" p={[-10, 3.2, -1]} o={false} />
    <Box s={[0.3, 6.4, 14]} c="#efd9ac" p={[10, 3.2, -1]} o={false} />
    <Box s={[20, 0.4, 0.2]} c="#c8965a" p={[0, 0.2, -7.3]} o={false} />
    <Box s={[3.4, 2.6, 0.15]} c="#bfe4ff" p={[-5.2, 3.6, -7.3]} o={false} /> {/* jendela */}
    <Tex w={1.5} h={2.0} k="kalender-tini" px={384} p={[1.2, 3.6, -7.3]} o={false} draw={drawCalendar} />
    <Tex w={1.8} h={1.3} k="foto-tini" px={384} p={[-1.8, 3.9, -7.3]} o={false} draw={drawPhoto} />
    <Tex w={1.2} h={1.2} k="jam-tini" px={256} p={[5.6, 4.6, -7.3]} o={false} draw={drawClock} />
    <Router p={[-0.2, 0.8, -6.0]} s={1.3} f={f} />
    <LightShaft from={[-5.2, 5.4, -7.1]} to={[-2.2, 0.1, -1.5]} r0={1.4} r1={3.0} color="#ffe8b0" strength={0.2} />
    <Dust center={[-3, 3, -3]} size={[10, 5, 8]} n={110} frame={f} color="#ffeccc" />
    <pointLight position={[7, 3, 2]} intensity={7} distance={12} color="#8fb0ff" />
    <MonitorHacker p={[3.5, 0.84, 0.5]} s={0.5} layar="buffering" n={layar} />
    <PiringAyam p={[4.6, 0.86, 1.2]} s={2.2} />
    <P g={G.cyl(0.32, 0.3, 0.5, 12)} c="#e8e0cc" position={[2.9, 1.05, 0.9]} /> {/* toples kerupuk */}
    <Kucing p={[-3.5, 0.66, -4.6]} s={1.0} f={f} warna="#d8d0c0" />
    <Put list={LIST_D} />
    <pointLight position={[0, 4.2, -1]} intensity={22} distance={16} color="#ffe2b0" />
    <pointLight position={[-7, 3, -5]} intensity={10} distance={9} color="#ffd8a0" />
  </group>
);
