/** Storyboard kamera profesional "3.000 Tarantula": tiap shot = 2 frame (awal & akhir gerak kamera).
 *  Prinsip: lebar→medium→close-up→insert→reaksi; lensa sesuai momen; gerak kamera bermotif; sepertiga; latar depan; over-shoulder. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust } from "./cinePost";
import { Watermark } from "./Watermark";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, bSitFront, bJump, bWalkSide } from "./three/blobKit";
import { OpenSuitcase, Sock, Swarm, Tarantula } from "./three/objectsTarantula";
import { HandSvg } from "./scenesKelelawar";
import { ROSA, LUIS, OPERATOR, TURIS_A, TURIS_B, TURIS_C, PENUMPANG } from "./SheetTarantula";

const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Checkin", L2: "L2_Xray", L3: "L3_Inspeksi", L4: "L4_Penampang", L5: "L5_Gerbang" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
type V3 = [number, number, number];
type CamK = { p: V3; l: V3; fov: number; r?: number };
type Tok = { p: BlobParams; at: V3; h?: number; flip?: boolean };
type Shot = {
  no: string; ukuran: string; gerak: string; lat: Lat; a: CamK; b: CamK; preset: keyof typeof LIGHT_PRESETS; gaya: CineLook;
  tok: Tok[]; fx?: (ox: number) => React.ReactNode; overlay?: (end: boolean) => React.ReactNode; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1; pts?: [number, number, number, number][];
};
const DALAM: CineLook = { exposure: 1.0, env: 0.7, ao: 3.0, aoRadius: 1.0, bloom: 0.5 };
const TEGANG: CineLook = { exposure: 0.95, env: 0.5, ao: 3.2, aoRadius: 0.9, bloom: 0.6 };
const H = { rosa: 2.2, luis: 2.3, op: 2.2, a: 2.1, b: 2.3, c: 2.4, nen: 2.1 };
const ROSA_G: BlobParams = { ...ROSA, gloves: "#5ab0e8" };
const at = (x: number, y: number, z: number, ox: number, node: React.ReactNode, rot: V3 = [0, 0, 0]) => <group position={bl(x, y, z, ox)} rotation={rot}>{node}</group>;
const dof = (g: CineLook, f: V3, range = 0.8, blur = 3): CineLook => ({ ...g, dof: { focus: f, range, blur } });

/* ---- insert 2D: layar X-ray penuh */
const XrayScreen: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#0a1428" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect x="60" y="420" width="960" height="1080" rx="30" fill="#0e2a4a" stroke="#4aa0f0" strokeWidth="10" />
      <rect x="150" y="560" width="780" height="760" rx="40" fill="#1a4a7a" stroke="#6ac0ff" strokeWidth="8" />
      {Array.from({ length: 16 }).map((_, i) => {
        const x = 230 + (i % 4) * 180 + (i % 2) * 20;
        const y = 640 + Math.floor(i / 4) * 170;
        return (
          <g key={i}>
            <ellipse cx={x} cy={y} rx="62" ry="34" fill="#e8902a" stroke="#ffd080" strokeWidth="5" />
            {Array.from({ length: 8 }).map((__, j) => {
              const a = (j / 8) * Math.PI * 2 + i;
              return <line key={j} x1={x} y1={y} x2={x + Math.cos(a) * 44} y2={y + Math.sin(a) * 26} stroke="#fff2c8" strokeWidth="4" />;
            })}
          </g>
        );
      })}
      <rect x="150" y={end ? 1180 : 700} width="780" height="12" fill="#7af0ff" opacity="0.8" />
      <text x="540" y="1420" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="86" fill="#ff5a4a" stroke="#0a1428" strokeWidth="8" paintOrder="stroke">ORGÁNICO ?</text>
      <text x="100" y="500" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="40" fill="#6ac0ff">ESCÁNER 02 · LIM → FRA</text>
    </svg>
  </AbsoluteFill>
);
/* ---- insert 2D: tangan bersarung menarik kaus kaki, kaki berbulu keluar */
const SockInsert: React.FC<{ end: boolean }> = ({ end }) => {
  const k = end ? 1 : 0.2;
  const sx = 540, sy = 1100 - 260 * k;
  return (
    <AbsoluteFill style={{ background: "#3a3a44" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <rect x="0" y="1250" width="1080" height="700" fill="#8a1e1e" />
        <rect x="60" y="1250" width="960" height="60" fill="#5a1414" />
        {[200, 380, 700, 880].map((x, i) => <ellipse key={i} cx={x} cy={1380} rx="110" ry="60" fill={["#ece8e0", "#8a8a8a", "#c8a040", "#ece8e0"][i]} stroke="#241726" strokeWidth="8" />)}
        <rect x={sx - 80} y={sy} width="160" height={1250 - sy + 40} rx="70" fill="#ece8e0" stroke="#241726" strokeWidth="10" />
        {end && Array.from({ length: 8 }).map((_, j) => {
          const side = j < 4 ? -1 : 1, yy = sy + 170 + (j % 4) * 60;
          return <path key={j} d={`M ${sx + side * 70} ${yy} q ${side * 90} ${-70} ${side * 190} ${-20 + (j % 4) * 25}`} stroke="#4a3222" strokeWidth="24" fill="none" strokeLinecap="round" />;
        })}
        {end && <ellipse cx={sx} cy={sy + 250} rx="95" ry="120" fill="#4a3222" stroke="#241726" strokeWidth="8" opacity="0.55" />}
        {end && <text x={sx} y={sy + 480} textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="90" fill="#ffd040" stroke="#241726" strokeWidth="8" paintOrder="stroke">?!</text>}
        <HandSvg x={sx + 40} y={sy - 40} rot={-20} s={1.6} grip={0.9} sleeve="#2e3f66" skin="#5ab0e8" />
      </svg>
    </AbsoluteFill>
  );
};

const SHOTS: Shot[] = [
  // ===== 1 HOOK
  { no: "1-1", ukuran: "MAKRO insert · lensa tele", gerak: "dolly pelan menyusuri rol (garis penuntun) → koper", lat: "L2", preset: "tegang", gaya: dof(TEGANG, [-3.6, 1.5, 0.9], 0.7, 4),
    a: { p: [-5.3, 1.42, 0.98], l: [-3.4, 1.5, 0.92], fov: 34, r: -3 }, b: { p: [-4.6, 1.42, 0.96], l: [-3.4, 1.5, 0.92], fov: 32, r: -4 }, tok: [],
    fx: (ox) => <>{at(-3.6, 1.5, 0.72, ox, <OpenSuitcase s={1.0} open={0.25} col="#2a4a8a" />, [0, 0.2, 0])}{at(-3.65, 1.45, 0.95, ox, <Sock s={1.2} wiggle={0.4} />, [0, 0.5, 0.3])}{at(-3.5, 1.35, 0.97, ox, <Tarantula s={1.7} walk={0.3} />, [0, 2.6, 0])}</> },
  { no: "1-2", ukuran: "CLOSE-UP reaksi · ¾ · cahaya layar", gerak: "push-in cepat saat operator sadar", lat: "L2", preset: "tegang", gaya: TEGANG, pts: [[2.2, -0.3, 1.4, 6]],
    a: { p: [3.4, 0.7, 1.6], l: [2.15, -0.9, 1.5], fov: 40, r: 2 }, b: { p: [3.15, 0.35, 1.58], l: [2.15, -0.9, 1.55], fov: 36, r: 4 },
    tok: [{ p: { ...OPERATOR, turn: -0.35, expr: "kaget", mouthOpen: 0.9, emote: "exclaim", emoteT: 0.6, squash: -0.08 }, at: [2.15, -0.9, 0], h: H.op }] },
  // ===== 2 ANTREAN
  { no: "2-1", ukuran: "LEBAR pembuka", gerak: "crane turun dari papan keberangkatan → antrean (mengungkap)", lat: "L1", preset: "siang", gaya: DALAM,
    a: { p: [-1.4, 1.0, 5.6], l: [-3.6, 8.5, 5.2], fov: 50, r: 0 }, b: { p: [0.9, -4.0, 2.1], l: [-1.7, 1.4, 1.2], fov: 50, r: 2 },
    tok: [{ p: { ...TURIS_A, expr: "senang", turn: 0.4 }, at: [-1.2, 1.1, 0], h: H.a }, { p: { ...TURIS_B, expr: "takut", turn: 0.3, emote: "sweat", emoteT: 0.5 }, at: [-2.3, 1.1, 0], h: H.b }, { p: { ...TURIS_C, turn: 0.3 }, at: [-3.4, 1.1, 0], h: H.c }] },
  { no: "2-2", ukuran: "MEDIUM sudut rendah · A di sepertiga kanan", gerak: "arc pelan 10° ke kiri", lat: "L1", preset: "siang", gaya: dof(DALAM, [-1.2, 1.1, 1.5], 1.0, 3), fg: "post", fgSide: -1,
    a: { p: [-0.1, -1.1, 0.85], l: [-1.45, 1.1, 1.5], fov: 42, r: -4 }, b: { p: [-0.6, -1.25, 0.9], l: [-1.45, 1.1, 1.5], fov: 42, r: -3 },
    tok: [{ p: { ...TURIS_A, expr: "licik", turn: 0.35, armR: [100, -60], emote: "sparkle", emoteT: 0.6 }, at: [-1.2, 1.1, 0], h: H.a }, { p: { ...TURIS_B, expr: "takut", turn: 0.4 }, at: [-2.4, 1.7, 0], h: H.b }] },
  { no: "2-3", ukuran: "CLOSE-UP B berkeringat · tele", gerak: "push-in lambat (tekanan naik)", lat: "L1", preset: "siang", gaya: dof(DALAM, [-2.3, 1.1, 1.6], 0.6, 4),
    a: { p: [-1.5, -0.9, 1.65], l: [-2.3, 1.1, 1.6], fov: 34, r: 2 }, b: { p: [-1.65, -0.55, 1.65], l: [-2.3, 1.1, 1.62], fov: 31, r: 3 },
    tok: [{ p: { ...TURIS_B, expr: "takut", turn: 0.45, emote: "sweat", emoteT: 0.7, look: 0.8 }, at: [-2.3, 1.1, 0], h: H.b }, { p: { ...TURIS_A, expr: "senang", turn: 0.3 }, at: [-1.1, 1.3, 0], h: H.a }] },
  // ===== 3 X-RAY
  { no: "3-1", ukuran: "INSERT layar X-ray (grafis penuh)", gerak: "garis pindai turun, zoom digital pelan", lat: "L2", preset: "tegang", gaya: TEGANG,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <XrayScreen end={end} /> },
  { no: "3-2", ukuran: "MEDIUM tracking samping · rol konveyor di latar depan", gerak: "truck ke kiri mengikuti langkah Rosa & Luis", lat: "L2", preset: "tegang", gaya: TEGANG, fg: "edge", fgSide: 1,
    a: { p: [0.6, -4.9, 1.25], l: [-0.1, -0.8, 1.15], fov: 44, r: 0 }, b: { p: [0.45, -5.3, 1.25], l: [-0.15, -0.8, 1.15], fov: 47, r: 0 },
    tok: [{ p: { ...ROSA, ...bWalkSide(0.3), expr: "licik" }, at: [-0.6, -0.6, 0], h: H.rosa, flip: true }, { p: { ...LUIS, ...bWalkSide(0.7), expr: "marah" }, at: [0.4, -1.1, 0], h: H.luis, flip: true }] },
  // ===== 4 INSPEKSI
  { no: "4-1", ukuran: "OVER-SHOULDER dari belakang tersangka A (buram)", gerak: "dolly maju melewati bahu A", lat: "L3", preset: "tegang", gaya: dof(TEGANG, [-0.4, 1.8, 1.2], 1.2, 4), pts: [[0, 1.2, 2.8, 14]],
    a: { p: [2.9, -2.9, 2.0], l: [-0.4, 1.7, 1.35], fov: 44, r: 2 }, b: { p: [2.6, -2.4, 1.95], l: [-0.4, 1.7, 1.35], fov: 42, r: 2 },
    tok: [{ p: { ...TURIS_A, view: "back" }, at: [2.15, -1.2, 0], h: H.a }, { p: { ...ROSA_G, expr: "licik", turn: 0.2, armL: [-40, -60], armR: [40, 60] }, at: [-0.6, 1.75, 0], h: H.rosa }, { p: { ...LUIS, turn: -0.3 }, at: [-1.6, 2.4, 0], h: H.luis }],
    fx: (ox) => at(0.35, 1.2, 0.91, ox, <OpenSuitcase s={0.8} open={0.9} />, [0, 0, 0]) },
  { no: "4-2", ukuran: "INSERT tangan menarik kaus kaki (grafis)", gerak: "kaus kaki tertarik naik → kaki berbulu keluar", lat: "L3", preset: "tegang", gaya: TEGANG,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <SockInsert end={end} /> },
  { no: "4-3", ukuran: "CLOSE-UP reaksi Rosa · tele", gerak: "push-in cepat, kepala mundur", lat: "L3", preset: "tegang", gaya: dof(TEGANG, [-0.45, 1.95, 1.75], 0.6, 4), pts: [[0, 1.2, 2.8, 14]],
    a: { p: [-0.1, -0.5, 1.75], l: [-0.45, 1.95, 1.7], fov: 36, r: -2 }, b: { p: [-0.2, -0.15, 1.75], l: [-0.45, 1.95, 1.72], fov: 33, r: -4 },
    tok: [{ p: { ...ROSA_G, expr: "meringis", turn: 0.15, emote: "question", emoteT: 0.6, headTilt: -6 }, at: [-0.45, 1.95, 0], h: H.rosa }] },
  // ===== 5 LEDAKAN
  { no: "5-1", ukuran: "LEBAR penampang koper", gerak: "crane naik + push-in (skala terungkap)", lat: "L4", preset: "akrab", gaya: DALAM,
    a: { p: [0.6, -9.5, 1.3], l: [0.2, 1.5, 1.3], fov: 50, r: 0 }, b: { p: [0.5, -7.6, 3.2], l: [0.2, 1.5, 1.5], fov: 48, r: 0 },
    tok: [{ p: { ...ROSA_G, expr: "kaget", mouthOpen: 1, turn: -0.5, squash: -0.12 }, at: [1.05, -2.4, 0], h: H.rosa }],
    fx: (ox) => <>{Array.from({ length: 22 }).map((_, i) => at(-2.0 + ((i * 1.37) % 4.0), 0.95, 0.6 + ((i * 0.53) % 2.2), ox, <Tarantula s={2.0} walk={i * 0.3} col={["#4a3222", "#2a2420", "#6a3a2a", "#3a3a5a"][i % 4]} />, [Math.PI / 2 - 0.3, (i * 0.9) % 6.2, 0]))}</> },
  { no: "5-2", ukuran: "MEDIUM kacau · kamera miring 8° (dutch)", gerak: "handheld bergoyang, whip ke Luis", lat: "L3", preset: "tegang", gaya: TEGANG, pts: [[0, 1.2, 2.8, 14]],
    a: { p: [2.4, -2.8, 1.45], l: [-0.3, 0.6, 1.2], fov: 50, r: 8 }, b: { p: [2.5, -2.6, 1.45], l: [0.9, 0.4, 1.3], fov: 46, r: -6 },
    tok: [{ p: { ...ROSA_G, ...bJump(), expr: "kaget", mouthOpen: 1, squash: -0.15, emote: "exclaim", emoteT: 0.5 }, at: [-0.4, -0.3, 0], h: H.rosa },
      { p: { ...LUIS, expr: "takut", turn: -0.5, armL: [-150, 0], armR: [150, 0], emote: "sweat", emoteT: 0.6 }, at: [1.2, -0.1, 0], h: H.luis }],
    fx: (ox) => <>{at(0, 1.2, 0.91, ox, <OpenSuitcase s={1.0} open={1} />, [0, 0.2, 0])}{at(0, 1.2, 0.95, ox, <Swarm n={26} k={1} radius={1.1} t={0.4} s={1.3} />)}{at(0, 0.6, 0.0, ox, <Swarm n={18} k={1} radius={1.8} t={0.7} seed={4} s={1.3} />)}</> },
  { no: "5-3", ukuran: "MAKRO lantai · tarantula di depan, sepatu Luis buram", gerak: "low dolly mundur di depan tarantula", lat: "L3", preset: "tegang", gaya: dof(TEGANG, [0.5, -0.5, 0.05], 0.4, 5), pts: [[0, 1.2, 2.8, 14]],
    a: { p: [0.65, -1.2, 0.2], l: [0.6, 2.0, 1.0], fov: 56, r: -3 }, b: { p: [0.6, -1.5, 0.22], l: [0.6, 2.0, 1.05], fov: 56, r: -3 },
    tok: [{ p: { ...LUIS, expr: "takut", turn: -0.3, emote: "sweat", emoteT: 0.6 }, at: [1.0, 2.4, 0], h: H.luis }],
    fx: (ox) => at(0.5, -0.5, 0.0, ox, <Tarantula s={1.6} walk={0.4} />, [0, -Math.PI / 2, 0]) },
  // ===== 6 PENANGKAPAN
  { no: "6-1", ukuran: "MEDIUM sudut rendah · Luis berkuasa", gerak: "tilt naik + push-in pelan", lat: "L1", preset: "siang", gaya: DALAM,
    a: { p: [0.7, 0.1, 0.45], l: [0.0, 1.6, 1.5], fov: 54, r: 4 }, b: { p: [0.6, 0.3, 0.55], l: [0.0, 1.6, 1.8], fov: 50, r: 3 },
    tok: [{ p: { ...LUIS, expr: "marah", viseme: "A", armR: [-130, 0], emote: "anger", emoteT: 0.6 }, at: [0.0, 1.6, 0], h: H.luis }, { p: { ...TURIS_A, expr: "meringis", turn: 0.4, emote: "sweat", emoteT: 0.5 }, at: [-1.4, 2.2, 0], h: H.a }] },
  { no: "6-2", ukuran: "OVER-SHOULDER Luis → tiga tersangka", gerak: "arc 15° di belakang bahu Luis", lat: "L1", preset: "siang", gaya: dof(DALAM, [-1.4, 2.1, 1.4], 1.4, 3),
    a: { p: [2.0, -1.9, 2.3], l: [-1.0, 2.2, 1.2], fov: 46, r: 0 }, b: { p: [1.4, -2.1, 2.3], l: [-1.1, 2.2, 1.2], fov: 46, r: 0 },
    tok: [{ p: { ...LUIS, view: "back" }, at: [1.05, 0.0, 0], h: H.luis }, { p: { ...TURIS_A, expr: "meringis", turn: 0.2, emote: "sweat", emoteT: 0.5, armL: [-120, 0], armR: [120, 0] }, at: [-1.0, 2.0, 0], h: H.a },
      { p: { ...TURIS_B, expr: "takut", turn: 0.2 }, at: [-2.0, 2.4, 0], h: H.b }, { p: { ...TURIS_C, expr: "datar", turn: 0.2 }, at: [-0.1, 2.6, 0], h: H.c }] },
  { no: "6-3", ukuran: "SUDUT TINGGI nenek pingsan (kecil & kalah)", gerak: "crane turun mendekat", lat: "L1", preset: "siang", gaya: DALAM,
    a: { p: [2.6, -1.6, 3.6], l: [1.0, 1.0, 0.5], fov: 46, r: -3 }, b: { p: [2.2, -1.0, 2.8], l: [1.0, 1.0, 0.6], fov: 44, r: -3 },
    tok: [{ p: { ...PENUMPANG, ...bSitFront(), expr: "kaget", mouthOpen: 1, emote: "dizzy", emoteT: 0.6, headTilt: 14 }, at: [1.0, 0.9, 0], h: H.nen }] },
  // ===== 7 TWIST + LOOP
  { no: "7-1", ukuran: "MAKRO tarantula · tarik fokus ke pesawat", gerak: "dolly mundur pelan, tarantula mendekat ke lensa", lat: "L5", preset: "siang", gaya: dof(DALAM, [0, 0.2, 0.05], 0.6, 4),
    a: { p: [0.15, -0.9, 0.22], l: [0.0, 6.0, 1.2], fov: 50, r: -3 }, b: { p: [0.15, -1.2, 0.2], l: [0.0, 6.0, 1.3], fov: 52, r: -3 },
    tok: [{ p: { ...ROSA, view: "back" }, at: [1.6, 4.0, 0], h: H.rosa }], fx: (ox) => at(0.0, 0.2, 0.0, ox, <Tarantula s={3.0} walk={0.5} />, [0, -Math.PI / 2, 0]) },
];
export const TOTAL_FRAMES_STORYBOARD_TA = SHOTS.length * 2;

export const StoryboardTarantula: React.FC = () => {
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
          <CineStage key={f} cam={cam} glb="models/tarantula.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(k.l[0], k.l[1], 0, ox)} preset={s.preset} pts={pts} interior
            look={{ ...s.gaya, dof: s.gaya.dof ? { ...s.gaya.dof, focus: bl(s.gaya.dof.focus[0], s.gaya.dof.focus[1], s.gaya.dof.focus[2], ox) } : undefined }}>
            {s.tok.map((t, i) => <BlobCard key={i} position={bl(t.at[0], t.at[1], t.at[2], ox)} height={t.h ?? 2.2} p={t.p} flip={t.flip} {...card} />)}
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
