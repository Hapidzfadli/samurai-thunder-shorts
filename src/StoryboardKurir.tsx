/** Storyboard kamera "Kurir Paket Terakhir": tiap shot = 2 frame (awal & akhir gerak kamera). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust } from "./cinePost";
import { Watermark } from "./Watermark";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, BlobInHand, bJump, bSitFront, bWalkSide, bRunSide } from "./three/blobKit";
import { life, ease, clamp01, pop, jumpArc } from "./three/blobMotion";
import { Anjing, Galon, KarungBocor, Lele, Paket, Sapu, Splash, Tetes } from "./three/objectsKurir";
import { DANI, BU_TINA, BU_HAJI, KULI, TUKANG_BECAK, PEMBELI, ANAK_K } from "./SheetKurir";

const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Gudang", L2: "L2_Gang", L3: "L3_Pasar", L4: "L4_Kolam", L5: "L5_Teras" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
type V3 = [number, number, number];
type CamK = { p: V3; l: V3; fov: number; r?: number };
type Tok = { p: BlobParams; at: V3; h?: number; flip?: boolean; item?: { node: React.ReactNode; hand?: "L" | "R" | "both"; s?: number; rot?: V3; off?: V3 } };
type Shot = {
  no: string; ukuran: string; gerak: string; lat: Lat; a: CamK; b: CamK; preset: keyof typeof LIGHT_PRESETS; gaya: CineLook;
  tok: Tok[]; fx?: (ox: number) => React.ReactNode; overlay?: (end: boolean) => React.ReactNode; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1; pts?: [number, number, number, number][];
};
const DALAM: CineLook = { exposure: 1.0, env: 0.7, ao: 3.0, aoRadius: 1.0, bloom: 0.5 };
const TERANG: CineLook = { exposure: 1.05, env: 0.8, ao: 2.6, aoRadius: 1.0, bloom: 0.55 };
const dof = (g: CineLook, f: V3, range = 0.8, blur = 3): CineLook => ({ ...g, dof: { focus: f, range, blur } });
const H = { dani: 2.2, tina: 2.3, haji: 2.0, kuli: 2.4, becak: 2.4, pembeli: 2.2, anak: 1.5 };
const at = (x: number, y: number, z: number, ox: number, node: React.ReactNode, rot: V3 = [0, 0, 0]) => <group position={bl(x, y, z, ox)} rotation={rot}>{node}</group>;
const INK = "#241726";
const Big: React.FC<{ t: string; y: number; c?: string; s?: number; r?: number }> = ({ t, y, c = "#ffd23f", s = 110, r = -3 }) => (
  <div style={{ position: "absolute", left: 30, right: 30, top: y, textAlign: "center", transform: `rotate(${r}deg)` }}>
    <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: s, color: c, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill" }}>{t}</span>
  </div>
);

/* ---- insert 2D */
const RobekInsert: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#c8d8a8" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect x="0" y="1300" width="1080" height="620" fill="#8a8780" />
      <g stroke={INK} strokeWidth="10" strokeLinejoin="round">
        <path d="M 330 500 L 750 500 L 800 1250 L 600 1250 L 540 800 L 480 1250 L 280 1250 Z" fill="#2a3a5a" />
        {end && <path d="M 560 1000 l 70 40 l -40 30 l 70 50 l -60 40 l 60 60 l -70 40" fill="#f6f0dc" />}
        <path d="M 760 1060 q 120 -70 200 -10 l -20 110 q -100 40 -190 -20 z" fill="#8a6a44" />
        <path d="M 770 1090 l 30 -50 l 25 50 l 30 -50 l 25 50 l 30 -50 l 25 50 l 25 -40" fill="#fffaf0" strokeWidth="6" />
      </g>
      <text x="540" y="420" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="120" fill="#e8702a" stroke={INK} strokeWidth="9" paintOrder="stroke">{end ? "SREEEET!" : "HAP!"}</text>
    </svg>
    <Big t={end ? "CELANA ROBEK" : "GIGI ANJING"} y={1560} s={100} />
  </AbsoluteFill>
);
const LeleInsert: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#2a6a7a" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect x="0" y="0" width="1080" height="1920" fill="#3a7a8a" />
      {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={100 + (i * 83) % 900} cy={260 + (i * 211) % 1400} r={10 + (i % 4) * 8} fill="none" stroke="#bfe8f0" strokeWidth="4" opacity="0.6" />)}
      <g transform={`translate(${end ? 420 : 330} 1000)`} stroke={INK} strokeWidth="9" strokeLinejoin="round">
        <rect x="-170" y="-130" width="340" height="260" fill="#c8a070" /><rect x="-30" y="-130" width="60" height="260" fill="#e8d8a8" />
      </g>
      <g transform={`translate(${end ? 640 : 760} ${end ? 960 : 1060})`} stroke={INK} strokeWidth="9" strokeLinejoin="round">
        <ellipse cx="0" cy="0" rx="190" ry="90" fill="#3a3a40" />
        <path d="M 190 -10 l 80 -50 l 0 100 z" fill="#3a3a40" />
        <circle cx="-120" cy="-24" r="22" fill="#fff6e0" /><circle cx="-126" cy="-24" r="9" fill={INK} />
        <path d="M -190 20 q -90 10 -150 -30 M -190 40 q -90 40 -150 30" fill="none" />
      </g>
    </svg>
    <Big t={end ? "JANGAN DIMAKAN!" : "LELE MENGENDUS"} y={1560} s={96} />
  </AbsoluteFill>
);
const KerupukInsert: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#e8d8b8" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect x="120" y="700" width="840" height="620" fill="#c8a070" stroke={INK} strokeWidth="12" />
      <rect x="480" y="700" width="120" height="620" fill="#e8d8a8" />
      <g transform={`translate(0 ${end ? -150 : 0})`}>
        <path d="M 120 700 l -80 -150 l 320 0 l 60 150 z" fill="#b89060" stroke={INK} strokeWidth="10" />
        <path d="M 960 700 l 80 -150 l -320 0 l -60 150 z" fill="#b89060" stroke={INK} strokeWidth="10" />
      </g>
      {end && Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M ${200 + (i * 107) % 700} ${740 + (i * 53) % 400} l 40 -20 l 30 40 l -50 30 z`} fill="#f0d890" stroke={INK} strokeWidth="6" />)}
      <text x="540" y="480" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="110" fill="#a8302a" stroke={INK} strokeWidth="9" paintOrder="stroke">{end ? "KERUPUK REMUK!" : "ISI PAKET?"}</text>
    </svg>
    <Big t={end ? "BINTANG LIMA ⭐" : "…"} y={1560} />
  </AbsoluteFill>
);

const DANI_BASAH: BlobParams = { ...DANI, shirt: "#b8581c", pants: "#1a2a44", sweat: true, hairSway: 0 };
const stepTop = (y: number) => 3.6 - 0.3 * Math.max(0, Math.min(11, Math.floor((2.4 - y) / 0.5)));
const run = (ph: number, extra: Partial<BlobParams> = {}): Partial<BlobParams> => ({ ...bRunSide(ph), ...extra } as Partial<BlobParams>);

export const SHOTS: Shot[] = [
  // ===== 1 HOOK (gudang & tangga)
  { no: "1-1", ukuran: "LEBAR sudut rendah · tangga panjang", gerak: "dolly maju + tilt naik: kurir di puncak membawa paket", lat: "L1", preset: "siang", gaya: TERANG,
    a: { p: [0, -5.8, 1.0], l: [0, 3, 4.1], fov: 54, r: 0 }, b: { p: [0.6, -4.2, 1.7], l: [0, 2.9, 4.4], fov: 50, r: 3 },
    tok: [{ p: { ...DANI, expr: "senang", turn: 0.2, armL: [-25, -80], armR: [25, 80] }, at: [0, 3.0, 3.6], h: H.dani }],
    fx: (ox) => at(0, 2.5, 4.05, ox, <Paket s={0.5} />, [0.2, 0.3, 0.1]) },
  { no: "1-2", ukuran: "MEDIUM tracking · paket menggelinding", gerak: "kamera ikut turun mengiringi paket, kurir jatuh di belakang", lat: "L1", preset: "siang", gaya: dof(TERANG, [0, 0, 1.6], 1.5, 3),
    a: { p: [-3.8, -1.0, 2.4], l: [0, 1.2, 2.4], fov: 50, r: 0 }, b: { p: [-3.4, -3.4, 1.2], l: [0, -1.4, 1.0], fov: 46, r: -3 },
    tok: [{ p: { ...DANI, ...bSitFront(), expr: "takut", mouthOpen: 1, emote: "exclaim", emoteT: 0.5 }, at: [0.4, 1.7, 3.0], h: H.dani }],
    fx: (ox) => at(0.1, -0.4, stepTop(-0.4) + 0.27, ox, <Paket s={0.5} />, [0.4, 0.3, 0.6]) },
  { no: "1-3", ukuran: "CLOSE-UP kurir berteriak · tele", gerak: "push-in cepat, tangan menggapai", lat: "L1", preset: "siang", gaya: dof(TERANG, [0.3, 1.5, 4.5], 0.8, 4),
    a: { p: [1.0, -1.6, 4.4], l: [0.3, 1.5, 4.4], fov: 40, r: -2 }, b: { p: [0.6, -0.3, 4.4], l: [0.3, 1.5, 4.45], fov: 32, r: -4 },
    tok: [{ p: { ...DANI, ...bSitFront(), expr: "takut", mouthOpen: 1, turn: 0.2, armL: [-150, 0], armR: [150, 0], sweat: true, emote: "exclaim", emoteT: 0.6 }, at: [0.3, 1.4, 2.9], h: H.dani }] },
  { no: "1-4", ukuran: "LEBAR gerbang · paket kabur keluar", gerak: "whip pan mengikuti paket ke gang", lat: "L1", preset: "siang", gaya: TERANG,
    a: { p: [-6.5, -8.0, 1.3], l: [-1.0, -4.6, 0.7], fov: 50, r: 2 }, b: { p: [-2.5, -8.4, 1.3], l: [3.5, -4.6, 0.7], fov: 50, r: -3 },
    tok: [{ p: { ...DANI, ...run(0.3), expr: "marah", mouthOpen: 1 }, at: [-0.4, -4.6, 0], h: H.dani }],
    fx: (ox) => at(2.4, -4.8, 0.25, ox, <Paket s={0.5} />, [0.2, 0.5, 0.2]) },
  // ===== 2 GANG
  { no: "2-1", ukuran: "MAKRO rendah · paket lewat kolong becak", gerak: "low dolly mundur di depan paket (garis penuntun)", lat: "L2", preset: "siang", gaya: dof(TERANG, [-4.0, 4.8, 0.3], 0.7, 4),
    a: { p: [-6.5, 0.4, 0.3], l: [-4.0, 4.8, 0.45], fov: 46, r: -3 }, b: { p: [-5.6, 1.8, 0.3], l: [-3.6, 4.8, 0.45], fov: 44, r: -2 }, tok: [],
    fx: (ox) => at(-4.9, 3.6, 0.25, ox, <Paket s={0.5} />, [0.3, 0.2, 0.4]) },
  { no: "2-2", ukuran: "CLOSE-UP anjing tersinggung", gerak: "push-in cepat, alis turun, gigi terlihat", lat: "L2", preset: "siang", gaya: dof(TERANG, [1.6, 3.5, 0.6], 0.6, 4),
    a: { p: [-1.6, 0.0, 0.9], l: [1.7, 3.5, 0.6], fov: 40, r: 3 }, b: { p: [-1.0, 0.8, 0.8], l: [1.7, 3.5, 0.7], fov: 36, r: 5 }, tok: [],
    fx: (ox) => at(1.6, 3.5, 0.0, ox, <Anjing s={1.7} mouth={0.9} angry={1} />, [0, 3.97, 0]) },
  { no: "2-3", ukuran: "TRACKING samping · lari dikejar anjing", gerak: "truck ke kanan mengikuti pelari, jemuran di latar depan", lat: "L2", preset: "siang", gaya: dof(TERANG, [2.0, 3.0, 1.3], 1.4, 3), fg: "edge", fgSide: -1,
    a: { p: [-1.0, -5.0, 1.4], l: [1.0, 3.0, 1.2], fov: 44, r: 0 }, b: { p: [2.6, -5.0, 1.4], l: [4.6, 3.0, 1.2], fov: 44, r: 0 },
    tok: [{ p: { ...DANI, ...run(0.2), expr: "takut", mouthOpen: 1, sweat: true }, at: [1.7, 3.0, 0], h: H.dani }],
    fx: (ox) => at(0.0, 3.0, 0.0, ox, <Anjing s={1.7} run={0.3} mouth={1} />, [0, 0, 0]) },
  { no: "2-4", ukuran: "INSERT celana digigit & robek (grafis)", gerak: "gigi menjepit lalu SREET", lat: "L2", preset: "siang", gaya: TERANG,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <RobekInsert end={end} /> },
  // ===== 3 PASAR
  { no: "3-1", ukuran: "LEBAR pasar pagi · kuli memanggul galon", gerak: "crane turun + dolly maju, Dani berlari masuk frame", lat: "L3", preset: "siang", gaya: TERANG,
    a: { p: [-8.0, -3.0, 4.2], l: [0, 7.0, 1.0], fov: 54, r: 0 }, b: { p: [-3.5, -1.0, 2.0], l: [1.0, 7.0, 1.2], fov: 50, r: 2 },
    tok: [{ p: { ...KULI, ...bWalkSide(0.3), expr: "datar" }, at: [2.0, 6.5, 0], h: H.kuli, item: { node: <Galon s={1.0} />, hand: "both", off: [0, 0.2, 0] } },
      { p: { ...DANI, ...run(0.6), expr: "takut", mouthOpen: 1 }, at: [-4.5, 4.0, 0], h: H.dani }, { p: { ...BU_HAJI, expr: "marah", turn: 0.2 }, at: [3.4, 8.9, 0], h: H.haji },
      { p: { ...PEMBELI, expr: "kaget", turn: -0.2 }, at: [-0.5, 8.0, 0], h: H.pembeli }],
    fx: (ox) => <>{[0, 1, 2, 3].map((i) => at(-2.4 + i * 0.5, 6.4, 0.5, ox, <Galon s={1.0} />))}{at(-1.5, 3.0, 0.25, ox, <Paket s={0.5} />, [0, 0.5, 0.3])}</> },
  { no: "3-2", ukuran: "MEDIUM dutch 7° · tersangkut galon, terseret", gerak: "handheld goyang, whip ke kuli", lat: "L3", preset: "siang", gaya: TERANG,
    a: { p: [0.5, -1.5, 1.4], l: [2.2, 6.0, 1.3], fov: 50, r: 7 }, b: { p: [0.8, -1.3, 1.4], l: [3.2, 6.0, 1.3], fov: 46, r: -6 },
    tok: [{ p: { ...DANI, ...bJump(), expr: "takut", mouthOpen: 1, armL: [-120, 0], armR: [120, 0], squash: -0.1 }, at: [2.0, 5.4, 0.3], h: H.dani },
      { p: { ...KULI, expr: "kaget", turn: -0.4, mouthOpen: 1, armL: [-120, 0], armR: [120, 0] }, at: [3.2, 6.4, 0], h: H.kuli }],
    fx: (ox) => <>{at(2.5, 6.0, 1.9, ox, <Galon s={1.0} />, [0.6, 0, 0.8])}{at(1.0, 5.0, 0.9, ox, <Galon s={1.0} />, [1.2, 0, 0.3])}</> },
  { no: "3-3", ukuran: "MEDIUM · karung pecah, beras berhamburan, Bu Haji marah", gerak: "push-in, sapu terayun ke arah kurir", lat: "L3", preset: "siang", gaya: dof(TERANG, [3.0, 8.0, 1.3], 1.2, 3),
    a: { p: [2.0, 0.0, 1.8], l: [3.0, 8.0, 1.2], fov: 50, r: -2 }, b: { p: [2.7, 1.8, 1.7], l: [3.2, 8.0, 1.3], fov: 42, r: -3 },
    tok: [{ p: { ...BU_HAJI, expr: "marah", mouthOpen: 1, emote: "anger", emoteT: 0.6, armR: [-130, 0] }, at: [3.6, 8.4, 0], h: H.haji, item: { node: <Sapu s={1.0} />, hand: "R", rot: [0, 0, 0.5] } },
      { p: { ...DANI, ...bSitFront(), expr: "takut", turn: -0.3, mouthOpen: 1 }, at: [2.4, 6.6, 0], h: H.dani }],
    fx: (ox) => at(2.6, 6.2, 0.0, ox, <KarungBocor s={0.85} spill={1} />) },
  // ===== 4 KOLAM
  { no: "4-1", ukuran: "LEBAR taman kolam · Dani melompat ke air", gerak: "crane turun mengikuti lompatan, percikan besar", lat: "L4", preset: "siang", gaya: TERANG,
    a: { p: [-3.5, -7.0, 4.5], l: [0, 4.5, 0.5], fov: 52, r: 0 }, b: { p: [-2.0, -5.0, 2.2], l: [0, 4.0, 0.8], fov: 50, r: 2 },
    tok: [{ p: { ...DANI, ...bJump(), expr: "takut", mouthOpen: 1, armL: [-160, 0], armR: [160, 0] }, at: [0, 1.6, 0.8], h: H.dani }],
    fx: (ox) => <>{at(0.4, 4.4, 0.08, ox, <Paket s={0.5} />, [0.2, 0.4, 0.1])}{at(-0.2, 4.6, 0.1, ox, <Splash k={0.5} s={1.5} />)}</> },
  { no: "4-2", ukuran: "INSERT bawah air · lele mengendus paket (grafis)", gerak: "lele mendekat, kumis bergerak", lat: "L4", preset: "siang", gaya: TERANG,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <LeleInsert end={end} /> },
  { no: "4-3", ukuran: "SUDUT TINGGI tiang listrik · kurir kecil & terpojok", gerak: "crane turun mendekat, anjing menyalak di bawah", lat: "L4", preset: "siang", gaya: TERANG,
    a: { p: [3.5, -5.0, 6.0], l: [6.8, 0.0, 2.0], fov: 52, r: -3 }, b: { p: [4.6, -3.8, 4.6], l: [6.8, 0.2, 2.4], fov: 48, r: -3 },
    tok: [{ p: { ...DANI, ...bSitFront(), expr: "takut", mouthOpen: 1, armL: [-170, 0], armR: [170, 0], sweat: true }, at: [7.0, 0.6, 1.7], h: H.dani }],
    fx: (ox) => <>{at(6.4, -1.0, 0.0, ox, <Anjing s={1.6} mouth={1} />, [0, 4.4, 0])}{at(7.0, 1.0, 7.1, ox, <Paket s={0.5} />, [0, 0.4, 0])}</> },
  // ===== 5 TERAS
  { no: "5-1", ukuran: "LEBAR teras · kurir compang-camping menyodorkan paket", gerak: "dolly maju pelan, Bu Tina menyambut", lat: "L5", preset: "siang", gaya: TERANG,
    a: { p: [-1.2, -6.5, 2.2], l: [0, 3.0, 1.5], fov: 52, r: 0 }, b: { p: [-0.2, -4.2, 1.9], l: [0, 2.5, 1.5], fov: 48, r: 1 },
    tok: [{ p: { ...DANI_BASAH, expr: "sedih", turn: 0.3, armL: [-30, -100], armR: [30, 100] }, at: [-1.0, 1.0, 0.3], h: H.dani, item: { node: <Paket s={0.35} />, hand: "both", off: [0, -0.1, 0] } },
      { p: { ...BU_TINA, expr: "senang", turn: -0.2 }, at: [0.9, 2.9, 0.3], h: H.tina }],
    fx: (ox) => at(-1.0, 1.0, 0.5, ox, <Tetes k={0.3} s={1.4} />) },
  { no: "5-2", ukuran: "INSERT paket dibuka · kerupuk remuk (grafis)", gerak: "lipatan terbuka, remah beterbangan", lat: "L5", preset: "siang", gaya: TERANG,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <KerupukInsert end={end} /> },
  { no: "5-3", ukuran: "CLOSE-UP Bu Tina girang · Dani lemas", gerak: "push-in lalu tilt turun ke Dani yang ambruk", lat: "L5", preset: "siang", gaya: dof(TERANG, [0.8, 2.8, 2.1], 0.8, 4),
    a: { p: [0.2, -0.2, 2.4], l: [0.8, 2.8, 2.2], fov: 40, r: -2 }, b: { p: [-0.2, -2.6, 2.0], l: [-0.1, 2.4, 1.5], fov: 50, r: -3 },
    tok: [{ p: { ...BU_TINA, expr: "senang", mouthOpen: 1, blush: 0.8, emote: "sparkle", emoteT: 0.6, armR: [-130, 0] }, at: [0.9, 2.9, 0.3], h: H.tina },
      { p: { ...DANI_BASAH, ...bSitFront(), expr: "sedih", emote: "dizzy", emoteT: 0.5, headTilt: 12 }, at: [-0.9, 1.4, 0.3], h: H.dani }],
    fx: (ox) => at(-0.9, 1.4, 0.5, ox, <Tetes k={0.3} s={1.4} />) },
  { no: "5-4", ukuran: "LEBAR tangga (loop) · paket berikutnya menggelinding", gerak: "dolly maju seperti shot pembuka", lat: "L1", preset: "siang", gaya: TERANG,
    a: { p: [0, -7.5, 0.5], l: [0, 3, 3.2], fov: 56, r: 0 }, b: { p: [0.4, -6.4, 0.8], l: [0, 2.8, 3.4], fov: 54, r: 1 }, tok: [],
    fx: (ox) => <>{at(0.4, 2.2, 3.85, ox, <Paket s={0.5} />, [0.3, 0.5, 0.5])}{at(-1.0, 3.2, 3.6, ox, <Paket s={0.5} />)}</> },
];
export const TOTAL_FRAMES_STORYBOARD_KU = SHOTS.length * 2;

export const StoryboardKurir: React.FC = () => {
  const f = useCurrentFrame();
  const s = SHOTS[Math.floor(f / 2) % SHOTS.length];
  const end = f % 2 === 1;
  const k = end ? s.b : s.a;
  const ox = OX[s.lat];
  const cam: Cam = { pos: bl(k.p[0], k.p[1], k.p[2], ox), look: bl(k.l[0], k.l[1], k.l[2], ox), fov: k.fov, roll: k.r ?? 0 };
  const card = cineCard(cam, LIGHT_PRESETS[s.preset]);
  const pts: PL[] = (s.pts ?? []).map(([x, y, z, i]) => ({ p: bl(x, y, z, ox), i }));
  return (
    <AbsoluteFill>
      {s.overlay ? s.overlay(end) : (
        <>
          <CineStage key={f} cam={cam} glb="models/kurir.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(k.l[0], k.l[1], 0, ox)} preset={s.preset} pts={pts} interior={false}
            look={{ ...s.gaya, dof: s.gaya.dof ? { ...s.gaya.dof, focus: bl(s.gaya.dof.focus[0], s.gaya.dof.focus[1], s.gaya.dof.focus[2], ox) } : undefined }}>
            {s.tok.map((t, i) => {
              const pos = bl(t.at[0], t.at[1], t.at[2], ox);
              return (
                <React.Fragment key={i}>
                  <BlobCard position={pos} height={t.h ?? 2.2} p={t.p} flip={t.flip} {...card} />
                  {t.item && (
                    <BlobInHand p={t.p} position={pos} height={t.h ?? 2.2} cam={cam.pos} flip={t.flip} hand={t.item.hand ?? "R"} rot={t.item.rot} off={t.item.off}>
                      <group scale={(t.item.s ?? 1) * ((t.h ?? 2.2) / 2.1) * 1.5}>{t.item.node}</group>
                    </BlobInHand>
                  )}
                </React.Fragment>
              );
            })}
            {s.fx?.(ox)}
            {s.fg && <Foreground cam={cam} kind={s.fg} side={s.fgSide ?? 1} color="#1a1a22" />}
            <Dust center={bl(k.l[0], k.l[1], k.l[2], ox)} size={[2, 1.5, 2]} frame={f} />
          </CineStage>
          <CineGrade preset={s.preset} />
        </>
      )}
      <Watermark />
      <div style={{ position: "absolute", top: 36, left: 36, right: 36, fontFamily: "Inter, sans-serif", color: "#fff", textShadow: "0 3px 8px #000" }}>
        <div style={{ fontSize: 46, fontWeight: 900 }}>{s.no} · {end ? "AKHIR" : "AWAL"}</div>
        <div style={{ fontSize: 34, fontWeight: 800 }}>{s.ukuran}</div>
        <div style={{ fontSize: 30, fontWeight: 600 }}>{s.gerak}</div>
      </div>
    </AbsoluteFill>
  );
};
void life; void ease; void clamp01; void pop; void jumpArc; void Lele; void TUKANG_BECAK; void ANAK_K;

/* ===================================================================== */
/* PRATINJAU GERAK: tiap shot 60 frame; kamera a→b (kosinus) + animasi tokoh & benda; 7 frame sampel per shot. */
/* ===================================================================== */
export const SHOT_LEN = 60;
const SAMPLE = [0, 10, 20, 30, 40, 50, 59];
export const TOTAL_FRAMES_GERAK_KU = SHOTS.length * SAMPLE.length;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export type Anim = { toks: { p: BlobParams; at: V3 }[]; fx: React.ReactNode; flag?: boolean };
export const animShot = (no: string, s: Shot, lf: number, F: number, ox: number): Anim => {
  const t = clamp01(lf / (SHOT_LEN - 1)), e = ease(t);
  const toks = s.tok.map((tk, i) => ({ p: { ...tk.p, ...life(F, (tk.p.seed ?? 1) + i) } as BlobParams, at: tk.at as V3 }));
  let fx: React.ReactNode = s.fx?.(ox);
  const dani = toks[0];
  if (no === "1-1") {
    const slip = ease((lf - 16) / 10), rel = clamp01((lf - 20) / 40);
    dani.p = { ...dani.p, ...(lf >= 16 ? { ground: false, bob: 55 * Math.sin(Math.min(1, (lf - 16) / 16) * Math.PI), legL: [-40, 20], legR: [40, -20], armL: [-150, 0], armR: [150, 0], pitch: -20 * slip, expr: "takut" as const, mouthOpen: 1, squash: -0.1 } : {}) } as BlobParams;
    if (lf >= 34) dani.p = { ...dani.p, ...bSitFront(), ground: true, bob: 0, pitch: 0 } as BlobParams;
    const y = lerp(2.5, -0.6, rel), arc = lf < 36 ? 0.8 * Math.sin(clamp01((lf - 20) / 16) * Math.PI) : 0.12 * Math.abs(Math.sin(lf * 0.5));
    fx = lf < 20 ? at(0, 2.5, 4.05, ox, <Paket s={0.5} />, [0.2, 0.3, 0.1]) : at(0.1 * rel, y, Math.max(stepTop(y), 0) + 0.27 + arc + (lf < 36 ? 0.9 * (1 - rel * 2 > 0 ? 1 - rel * 2 : 0) : 0), ox, <Paket s={0.5} />, [lf * 0.3, lf * 0.2, lf * 0.4]);
  }
  if (no === "1-2") {
    const y = lerp(0.8, -2.8, t);
    fx = at(0.1, y, stepTop(y) + 0.27 + 0.12 * Math.abs(Math.sin(lf * 0.55)), ox, <Paket s={0.5} />, [lf * 0.35, lf * 0.2, lf * 0.5]);
    dani.at = [0.4, lerp(1.7, 0.6, e), stepTop(lerp(1.7, 0.6, e))];
    dani.p = { ...dani.p, armL: [-150 + 12 * Math.sin(lf * 0.6), 0], armR: [150 - 12 * Math.sin(lf * 0.6), 0] } as BlobParams;
  }
  if (no === "1-3") dani.p = { ...dani.p, armL: [-150 + 20 * Math.sin(lf * 0.7), 0], armR: [150 - 20 * Math.sin(lf * 0.7), 0], squash: pop(lf, 4) * 0.2 } as BlobParams;
  if (no === "1-4") {
    const x = lerp(-0.4, 2.2, t);
    dani.at = [x, -4.6, 0]; dani.p = { ...dani.p, ...run(x / 1.1) } as BlobParams;
    fx = at(lerp(2.4, 5.4, t), -4.8, 0.25 + 0.1 * Math.abs(Math.sin(lf * 0.5)), ox, <Paket s={0.5} />, [lf * 0.3, lf * 0.2, lf * 0.4]);
  }
  if (no === "2-1") fx = at(lerp(-6.2, -2.4, t), 4.4, 0.25 + 0.05 * Math.abs(Math.sin(lf * 0.6)), ox, <Paket s={0.5} />, [lf * 0.3, lf * 0.1, lf * 0.4]);
  if (no === "2-2") fx = at(1.6, 3.5, 0.0, ox, <Anjing s={1.7 + 0.05 * Math.sin(lf * 1.4)} mouth={0.5 + 0.45 * Math.abs(Math.sin(lf * 0.5))} tail={lf / 60} />, [0, 3.97, 0]);
  if (no === "2-3") {
    const d = lerp(0, 3.6, t);
    dani.at = [1.7 + d, 3.0, 0]; dani.p = { ...dani.p, ...run(d / 1.1) } as BlobParams;
    fx = at(0.0 + d, 3.0, 0.0, ox, <Anjing s={1.7} run={d / 1.2} mouth={1} tail={lf / 30} />);
  }
  if (no === "3-1") {
    const d = lerp(0, 4.0, t);
    toks[1].at = [-4.5 + d, 4.0, 0]; toks[1].p = { ...toks[1].p, ...run(d / 1.1) } as BlobParams;
    toks[0].at = [2.0 + 0.8 * t, 6.5, 0]; toks[0].p = { ...toks[0].p, ...bWalkSide(t * 1.4) } as BlobParams;
    fx = <>{[0, 1, 2, 3].map((i) => at(-2.4 + i * 0.5, 6.4, 0.5, ox, <Galon s={1.0} />))}{at(lerp(-1.5, 2.2, t), 3.0, 0.25 + 0.06 * Math.abs(Math.sin(lf * 0.6)), ox, <Paket s={0.5} />, [lf * 0.3, 0.5, lf * 0.4])}</>;
  }
  if (no === "3-2") {
    const j = jumpArc(lf % 40, 8, 18);
    dani.at = [lerp(1.0, 2.4, e), 5.4, 0.3 + 0.9 * j.up]; dani.p = { ...dani.p, squash: j.squash } as BlobParams;
    const kuli = toks[1]; kuli.at = [lerp(3.2, 3.9, e), 6.4, 0]; kuli.p = { ...kuli.p, pitch: 14 * Math.sin(lf * 0.4), squash: 0.05 * Math.sin(lf * 0.9) } as BlobParams;
    fx = <>{at(lerp(2.5, 4.0, e), 6.0, 1.9 - 0.4 * t, ox, <Galon s={1.0} />, [0.6 + lf * 0.04, 0, 0.8])}{at(lerp(1.0, 2.2, e), 5.0, 0.9 + 0.3 * Math.sin(lf * 0.3), ox, <Galon s={1.0} />, [1.2, 0, lf * 0.05])}</>;
  }
  if (no === "3-3") {
    const sp = ease(lf / 28);
    fx = at(2.6, 6.2, 0.0, ox, <KarungBocor s={0.85} spill={sp} />);
    const swing = Math.sin(lf * 0.45);
    toks[0].p = { ...toks[0].p, armR: [-110 + 55 * swing, 0], armL: [-20 - 25 * swing, 0], pitch: 8 * swing, squash: pop(lf, 10) * 0.2 } as BlobParams;
    toks[1].p = { ...toks[1].p, headTilt: 6 * Math.sin(lf * 0.6) } as BlobParams;
  }
  if (no === "4-1") {
    const jy = lerp(1.6, 3.9, ease(lf / 40)), jz = 0.8 + 1.4 * Math.sin(clamp01(lf / 40) * Math.PI);
    if (lf < 40) { dani.at = [0, jy, jz]; } else { dani.at = [0, 3.9, 0.15]; dani.p = { ...dani.p, ground: true, bob: 0, legL: [0, 0], legR: [0, 0], armL: [-170, 0], armR: [170, 0] } as BlobParams; }
    const k = clamp01((lf - 38) / 22);
    fx = <>{at(0.4, 4.4, 0.08, ox, <Paket s={0.5} />, [0.2, 0.4, 0.1])}{k > 0 && at(0.0, 4.0, 0.1, ox, <Splash k={k} s={1.8} />)}</>;
  }
  if (no === "4-3") {
    dani.p = { ...dani.p, armL: [-170 + 8 * Math.sin(lf * 0.5), 0], armR: [170 - 8 * Math.sin(lf * 0.5), 0], squash: 0.03 * Math.sin(lf * 1.3) } as BlobParams;
    const j = Math.abs(Math.sin(lf * 0.35));
    fx = <>{at(6.4, -1.0, 0.25 * j, ox, <Anjing s={1.6} mouth={0.4 + 0.6 * j} tail={lf / 40} />, [0, 4.4, 0.2 * j])}{at(7.0, 1.0, 7.1, ox, <Paket s={0.5} />, [0, 0.4, 0.15 * Math.sin(lf * 0.2)])}</>;
  }
  if (no === "5-1") {
    const reach = ease((lf - 10) / 24);
    dani.p = { ...dani.p, armL: [-30 - 40 * reach, -100 + 40 * reach], armR: [30 + 40 * reach, 100 - 40 * reach] } as BlobParams;
    toks[1].p = { ...toks[1].p, armR: [20 + 80 * reach, 20], emote: "sparkle", emoteT: reach } as BlobParams;
    fx = at(-1.0, 1.0, 0.5, ox, <Tetes k={lf / 30} s={1.4} />);
  }
  if (no === "5-3") {
    toks[0].p = { ...toks[0].p, armR: [-130 + 25 * Math.sin(lf * 0.7), 0], squash: 0.03 * Math.sin(lf * 1.5) } as BlobParams;
    toks[1].p = { ...toks[1].p, headTilt: 12 + 4 * Math.sin(lf * 0.2) } as BlobParams;
    fx = at(-0.9, 1.4, 0.5, ox, <Tetes k={lf / 30} s={1.4} />);
  }
  if (no === "5-4") {
    const rel = clamp01((lf - 14) / 46), y = lerp(2.2, -0.4, rel);
    fx = <>{at(0.4 - 0.1 * rel, y, lf < 14 ? 3.85 : stepTop(y) + 0.27 + 0.1 * Math.abs(Math.sin(lf * 0.5)), ox, <Paket s={0.5} />, [0.3 + lf * 0.1 * (lf > 14 ? 1 : 0), 0.5, 0.5 + lf * 0.2 * (lf > 14 ? 1 : 0)])}{at(-1.0, 3.2, 3.6, ox, <Paket s={0.5} />)}</>;
  }
  return { toks, fx, flag: lf > SHOT_LEN * 0.45 };
};
export const GerakKurir: React.FC = () => {
  const idx = useCurrentFrame();
  const si = Math.floor(idx / SAMPLE.length), lf = SAMPLE[idx % SAMPLE.length];
  const s = SHOTS[si];
  const F = si * SHOT_LEN + lf;
  const k = 0.5 - 0.5 * Math.cos(Math.PI * clamp01(lf / (SHOT_LEN - 1)));
  const ox = OX[s.lat];
  const sh = s.no === "3-2" ? 1 : 0;
  const jit = (n: number) => sh * (Math.sin(F * 1.7 + n) * 0.6 + Math.sin(F * 3.1 + n * 2) * 0.4);
  const c = { p: lerp3(s.a.p, s.b.p, k), l: lerp3(s.a.l, s.b.l, k), fov: lerp(s.a.fov, s.b.fov, k), r: lerp(s.a.r ?? 0, s.b.r ?? 0, k) };
  const cam: Cam = { pos: bl(c.p[0], c.p[1], c.p[2] + jit(2) * 0.03, ox), look: bl(c.l[0], c.l[1], c.l[2], ox), fov: c.fov, roll: c.r + jit(3) * 1.5 };
  const card = cineCard(cam, LIGHT_PRESETS[s.preset]);
  const a = animShot(s.no, s, lf, F, ox);
  return (
    <AbsoluteFill>
      {s.overlay ? s.overlay(a.flag ?? false) : (
        <>
          <CineStage key={idx} cam={cam} glb="models/kurir.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(c.l[0], c.l[1], 0, ox)} preset={s.preset} pts={[]} interior={false}
            look={{ ...s.gaya, dof: s.gaya.dof ? { ...s.gaya.dof, focus: bl(s.gaya.dof.focus[0], s.gaya.dof.focus[1], s.gaya.dof.focus[2], ox) } : undefined }}>
            {s.tok.map((t, i) => {
              const m = a.toks[i];
              const pos = bl(m.at[0], m.at[1], m.at[2], ox);
              return (
                <React.Fragment key={i}>
                  <BlobCard position={pos} height={t.h ?? 2.2} p={m.p} flip={t.flip} {...card} />
                  {t.item && (
                    <BlobInHand p={m.p} position={pos} height={t.h ?? 2.2} cam={cam.pos} flip={t.flip} hand={t.item.hand ?? "R"} rot={t.item.rot} off={t.item.off}>
                      <group scale={(t.item.s ?? 1) * ((t.h ?? 2.2) / 2.1) * 1.5}>{t.item.node}</group>
                    </BlobInHand>
                  )}
                </React.Fragment>
              );
            })}
            {a.fx}
            {s.fg && <Foreground cam={cam} kind={s.fg} side={s.fgSide ?? 1} color="#1a1a22" />}
            <Dust center={bl(c.l[0], c.l[1], c.l[2], ox)} size={[2, 1.5, 2]} frame={F} />
          </CineStage>
          <CineGrade preset={s.preset} />
        </>
      )}
      <Watermark />
      <div style={{ position: "absolute", top: 36, left: 36, fontFamily: "Inter, sans-serif", color: "#fff", textShadow: "0 3px 8px #000", fontSize: 44, fontWeight: 900 }}>{s.no} · f{lf}</div>
    </AbsoluteFill>
  );
};

/** komposisi uji: storyboard Kurir dengan tokoh bergaya Toon Boom */
import { toonMode } from "./three/drawBlob";
export const StoryboardKurirToon: React.FC = () => { toonMode.on = true; return <StoryboardKurir />; };
