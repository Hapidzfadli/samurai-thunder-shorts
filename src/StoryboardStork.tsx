/** Storyboard kamera profesional "Lomba Punya Anak": tiap shot = 2 frame (awal & akhir gerak kamera).
 *  Prinsip: lebar→medium→close-up→insert→reaksi; lensa sesuai momen; gerak kamera bermotif; sepertiga; latar depan; over-shoulder. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, Foreground, LIGHT_PRESETS, PL, cineCard, Cam } from "./cinemaKit";
import { CineLook, Dust } from "./cinePost";
import { Watermark } from "./Watermark";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, BlobInHand, bSitFront, bJump, bWalkSide } from "./three/blobKit";
import { life, pop, jumpArc, ease, clamp01 } from "./three/blobMotion";
import { Baby, BabyUp, CertStack, Gavel, MoneyEnvelope, Pram, Scroll } from "./three/objectsStork";
import { MILLAR, NOTARIS, PRIA_1, PRIA_2, PRIA_3, IBU_1, IBU_2, IBU_3, IBU_4, BU_SARI, HAKIM, ANAK_A, ANAK_B, ANAK_C } from "./SheetStork";

const OX = { L1: 0, L2: 400, L3: 800, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Kantor", L2: "L2_Jalan", L3: "L3_Rumah", L4: "L4_Sidang", L5: "L5_Makam" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
type V3 = [number, number, number];
type CamK = { p: V3; l: V3; fov: number; r?: number };
type Tok = { p: BlobParams; at: V3; h?: number; flip?: boolean; item?: { node: React.ReactNode; hand?: "L" | "R" | "both"; s?: number; rot?: V3; off?: V3 } };
type Shot = {
  no: string; ukuran: string; gerak: string; lat: Lat; a: CamK; b: CamK; preset: keyof typeof LIGHT_PRESETS; gaya: CineLook;
  tok: Tok[]; fx?: (ox: number) => React.ReactNode; overlay?: (end: boolean) => React.ReactNode; fg?: "bars" | "post" | "edge"; fgSide?: 1 | -1; pts?: [number, number, number, number][];
};
const DALAM: CineLook = { exposure: 1.0, env: 0.7, ao: 3.0, aoRadius: 1.0, bloom: 0.5 };
const HANGAT: CineLook = { exposure: 1.0, env: 0.6, ao: 3.0, aoRadius: 1.0, bloom: 0.6 };
const TEGANG: CineLook = { exposure: 0.95, env: 0.5, ao: 3.2, aoRadius: 0.9, bloom: 0.6 };
const H = { millar: 2.3, notaris: 2.3, p1: 2.3, p2: 2.4, p3: 2.2, ibu1: 2.3, ibu2: 2.2, ibu3: 2.4, ibu4: 2.0, sari: 2.2, hakim: 2.4, anak: 1.5 };
const at = (x: number, y: number, z: number, ox: number, node: React.ReactNode, rot: V3 = [0, 0, 0]) => <group position={bl(x, y, z, ox)} rotation={rot}>{node}</group>;
const dof = (g: CineLook, f: V3, range = 0.8, blur = 3): CineLook => ({ ...g, dof: { focus: f, range, blur } });
const INK = "#241726";
const Big: React.FC<{ t: string; y: number; c?: string; s?: number; r?: number }> = ({ t, y, c = "#ffd23f", s = 110, r = -3 }) => (
  <div style={{ position: "absolute", left: 30, right: 30, top: y, textAlign: "center", transform: `rotate(${r}deg)` }}>
    <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: s, color: c, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill" }}>{t}</span>
  </div>
);

/* ---- insert 2D (layar penuh) */
const KalenderInsert: React.FC<{ end: boolean }> = ({ end }) => {
  const n = end ? 120 : 30;
  return (
    <AbsoluteFill style={{ background: "#d8c8a0" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <rect x="90" y="330" width="900" height="1180" rx="26" fill="#f4eee0" stroke={INK} strokeWidth="10" />
        <rect x="90" y="330" width="900" height="170" rx="26" fill="#b8302a" stroke={INK} strokeWidth="10" />
        <text x="540" y="450" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="110" fill="#fff" stroke={INK} strokeWidth="8" paintOrder="stroke">1926 → 1936</text>
        {Array.from({ length: 120 }).map((_, i) => {
          const x = 130 + (i % 12) * 72, y = 540 + Math.floor(i / 12) * 92;
          return (
            <g key={i}>
              <rect x={x} y={y} width="62" height="80" fill="none" stroke="#8a7a6a" strokeWidth="3" />
              {i < n && <><line x1={x + 6} y1={y + 6} x2={x + 56} y2={y + 74} stroke="#b8302a" strokeWidth="7" /><line x1={x + 56} y1={y + 6} x2={x + 6} y2={y + 74} stroke="#b8302a" strokeWidth="7" /></>}
            </g>
          );
        })}
      </svg>
      <Big t="10 TAHUN" y={1560} />
    </AbsoluteFill>
  );
};
const SegelInsert: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#5a3a22" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect x="140" y="420" width="800" height="1060" rx="14" fill="#efe3c0" stroke={INK} strokeWidth="10" />
      <text x="540" y="580" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="900" fontSize="80" fill="#2a1a10">WASIAT</text>
      {Array.from({ length: 11 }).map((_, i) => <line key={i} x1="220" y1={680 + i * 56} x2={860 - (i % 3) * 70} y2={680 + i * 56} stroke="#4a3a2a" strokeWidth="5" />)}
      {end ? (
        <>
          <path d="M 470 1250 l -40 -30 l 24 -8 l -12 -36 l 34 20 l 8 -30 l 20 28 l 28 -20 l -2 34 l 32 4 l -30 24 l 26 26 l -34 4 z" fill="#9a1c20" stroke={INK} strokeWidth="6" />
          <path d="M 640 1160 l 30 -70 M 720 1230 l 60 -30 M 650 1320 l 40 40" stroke="#9a1c20" strokeWidth="14" strokeLinecap="round" />
        </>
      ) : <circle cx="540" cy="1260" r="110" fill="#9a1c20" stroke={INK} strokeWidth="9" />}
      <text x="540" y={end ? 1380 : 1290} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="900" fontSize="64" fill="#e8c8a0" opacity={end ? 0 : 1}>CVM</text>
    </svg>
    <Big t={end ? "KRAK!" : "SEGEL"} y={1550} s={120} />
  </AbsoluteFill>
);
const KudaInsert: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#c8d8a8" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect x="190" y="520" width="700" height="820" rx="40" fill="#f6f0dc" stroke={INK} strokeWidth="12" />
      <g stroke={INK} strokeWidth="9" fill="#8a5a32" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="520" cy="900" rx="210" ry="110" />
        <path d="M 640 840 q 90 -100 150 -40 q 20 60 -70 110 z" />
        <path d="M 360 980 l -20 190 M 450 1000 l -10 190 M 600 1000 l 10 190 M 690 980 l 20 190" fill="none" />
        <path d="M 330 880 q -90 -20 -110 70" fill="none" />
        <circle cx="740" cy="830" r="9" fill={INK} />
      </g>
      <text x="540" y="1220" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="90" fill="#2a1a10">PACUAN KUDA</text>
      {end && <g stroke="#d03030" strokeWidth="38" strokeLinecap="round"><line x1="230" y1="560" x2="850" y2="1300" /><line x1="850" y1="560" x2="230" y2="1300" /></g>}
    </svg>
    <Big t={end ? "NO WAY!" : "3 PEMBENCI KUDA"} y={1440} s={end ? 130 : 96} />
  </AbsoluteFill>
);
const StempelInsert: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#cdbf9a" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`rotate(${[-4, 3, -2][i]} 540 ${620 + i * 420})`}>
          <rect x="190" y={440 + i * 420} width="700" height="360" fill="#f2ecdc" stroke={INK} strokeWidth="8" />
          <text x="540" y={540 + i * 420} textAnchor="middle" fontFamily="Georgia, serif" fontWeight="900" fontSize="54" fill="#2a1a10">AKTA KELAHIRAN</text>
          {Array.from({ length: 4 }).map((_, k) => <line key={k} x1="250" y1={590 + i * 420 + k * 42} x2="830" y2={590 + i * 420 + k * 42} stroke="#6a6458" strokeWidth="4" />)}
          {end && i < 2 && <text x="540" y={760 + i * 420} textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="130" fill="#c8302a" stroke="#8a1a1a" strokeWidth="4" transform={`rotate(-12 540 ${730 + i * 420})`}>DITOLAK</text>}
        </g>
      ))}
    </svg>
    <Big t={end ? "7 KELUARGA GUGUR" : "HAKIM MENGHITUNG"} y={1700} s={90} />
  </AbsoluteFill>
);
const AmplopInsert: React.FC<{ end: boolean }> = ({ end }) => (
  <AbsoluteFill style={{ background: "#4a6a4a" }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      {[0, 1, 2, 3].map((i) => {
        const x = 130 + (i % 2) * 450, y = 520 + Math.floor(i / 2) * 480, k = end ? 1 : 0;
        return (
          <g key={i} transform={`translate(${x} ${y - k * 0})`}>
            <rect width="410" height="330" rx="16" fill="#e8d8a8" stroke={INK} strokeWidth="9" />
            <path d="M 0 0 L 205 190 L 410 0" fill="none" stroke={INK} strokeWidth="8" />
            {end && <rect x="60" y="-70" width="290" height="110" rx="10" fill="#7aa06a" stroke={INK} strokeWidth="8" />}
            {end && <text x="205" y="10" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="76" fill="#1a3a1a">$110.000</text>}
            <text x="205" y="270" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="90" fill={INK}>{`IBU ${i + 1}`}</text>
          </g>
        );
      })}
    </svg>
    <Big t={end ? "DIBAGI EMPAT" : "SERI!"} y={1560} s={120} />
  </AbsoluteFill>
);

const ROW3 = (y: number, hs: V3 = [0, 0, 0]): Tok[] => [
  { p: { ...PRIA_1, turn: 0.35, expr: "marah" }, at: [-1.05, y, 0], h: H.p1 }, { p: { ...PRIA_2, turn: 0.1, expr: "meringis" }, at: [0.0, y + 0.5, 0], h: H.p2 },
  { p: { ...PRIA_3, turn: -0.35, expr: "takut" }, at: [1.05, y, 0], h: H.p3 },
];

export const SHOTS: Shot[] = [
  // ===== 1 HOOK  (kantor notaris)
  { no: "1-1", ukuran: "LEBAR pembuka · tiga pria di latar depan", gerak: "crane turun mengungkap meja & notaris", lat: "L1", preset: "siang", gaya: DALAM,
    a: { p: [-3.4, -5.6, 4.6], l: [0, 2.2, 1.4], fov: 50, r: 0 }, b: { p: [1.3, -4.2, 2.7], l: [0, 2.4, 1.6], fov: 48, r: 2 },
    tok: [{ p: { ...NOTARIS, expr: "datar", turn: 0.1, armL: [-35, -110], armR: [35, 110] }, at: [0, 3.5, 0], h: H.notaris, item: { node: <Scroll s={1.7} open={0.7} />, hand: "both" } }, ...ROW3(0.2).map((t) => ({ ...t, p: { ...t.p, view: "back" as const } }))] },
  { no: "1-2", ukuran: "CLOSE-UP notaris · ¾ · tele", gerak: "push-in pelan saat ia membaca; mata melebar", lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 3.5, 2.0], 0.8, 3),
    a: { p: [1.4, -1.4, 2.2], l: [0, 3.5, 1.85], fov: 40, r: 2 }, b: { p: [0.9, -0.4, 2.15], l: [0, 3.5, 1.95], fov: 34, r: 3 },
    tok: [{ p: { ...NOTARIS, expr: "kaget", mouthOpen: 0.8, turn: -0.2, emote: "exclaim", emoteT: 0.5, armL: [-35, -110], armR: [35, 110] }, at: [0, 3.5, 0], h: H.notaris, item: { node: <Scroll s={1.7} open={0.7} />, hand: "both" } }] },
  { no: "1-3", ukuran: "MEDIUM sudut rendah · tiga reaksi menganga", gerak: "arc ke kanan 12° sambil pop kaget", lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 0.5, 1.7], 1.4, 2),
    a: { p: [-1.2, -4.0, 0.9], l: [0, 0.6, 1.7], fov: 50, r: -3 }, b: { p: [0.9, -4.1, 0.9], l: [0, 0.6, 1.7], fov: 48, r: 3 },
    tok: ROW3(0.4).map((t, i) => ({ ...t, p: { ...t.p, expr: "kaget" as const, mouthOpen: 1, squash: -0.1, emote: (["exclaim", "question", "sweat"] as const)[i], emoteT: 0.6 } })) },
  { no: "1-4", ukuran: "INSERT kalender 10 TAHUN (grafis)", gerak: "kotak dicoret satu per satu (waktu berjalan)", lat: "L1", preset: "siang", gaya: DALAM,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <KalenderInsert end={end} /> },
  { no: "1-5", ukuran: "CLOSE-UP potret Millar menyeringai", gerak: "push-in perlahan (hook: siapa orang ini?)", lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 4.2, 3.6], 0.7, 4),
    a: { p: [0.4, -1.6, 3.4], l: [0, 4.38, 3.6], fov: 32, r: 0 }, b: { p: [0.1, 0.0, 3.55], l: [0, 4.38, 3.6], fov: 24, r: 0 }, tok: [] },
  // ===== 2 WASIAT LAIN
  { no: "2-1", ukuran: "INSERT segel wasiat pecah (grafis)", gerak: "lilin segel retak, kertas terbuka", lat: "L1", preset: "siang", gaya: DALAM,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <SegelInsert end={end} /> },
  { no: "2-2", ukuran: "MEDIUM dua kelompok dari samping · meja memisahkan", gerak: "truck pelan ke kanan, notaris menunjuk satu per satu", lat: "L1", preset: "siang", gaya: dof(DALAM, [0, 1.8, 1.6], 2.0, 3), fg: "post", fgSide: -1,
    a: { p: [-5.4, -2.2, 1.5], l: [0, 1.6, 1.6], fov: 46, r: 2 }, b: { p: [-4.4, -1.4, 1.5], l: [0, 1.8, 1.6], fov: 44, r: 1 },
    tok: [{ p: { ...NOTARIS, expr: "datar", turn: -0.3, armR: [-70, -20], armL: [-20, -60] }, at: [0, 3.5, 0], h: H.notaris, item: { node: <Scroll s={1.7} open={0.2} />, hand: "L" } }, ...ROW3(0.2).map((t) => ({ ...t, p: { ...t.p, turn: 0.45 } }))] },
  { no: "2-3", ukuran: "INSERT pacuan kuda dicoret (grafis)", gerak: "tanda silang menyapu gambar kuda", lat: "L1", preset: "siang", gaya: DALAM,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <KudaInsert end={end} /> },
  { no: "2-4", ukuran: "MEDIUM dutch 6° · tiga pria saling membelakangi", gerak: "handheld goyang halus, whip ke pria 1", lat: "L1", preset: "tegang", gaya: TEGANG, pts: [[-1.3, 2.5, 1.3, 20]],
    a: { p: [0.2, -4.0, 1.7], l: [0, 0.4, 1.6], fov: 50, r: 6 }, b: { p: [0.4, -3.8, 1.7], l: [-0.8, 0.4, 1.7], fov: 46, r: -4 },
    tok: [{ p: { ...PRIA_1, view: "back", expr: "marah", armL: [-60, -30], armR: [60, 30], emote: "anger", emoteT: 0.6 }, at: [-1.1, 0.3, 0], h: H.p1 }, { p: { ...PRIA_2, expr: "meringis", turn: 0.3, armL: [-20, -80], armR: [20, 80] }, at: [0.0, 0.0, 0], h: H.p2 },
      { p: { ...PRIA_3, view: "back", expr: "takut" }, at: [1.1, 0.3, 0], h: H.p3 }] },
  // ===== 3 LOMBA
  { no: "3-1", ukuran: "LEBAR jalan Toronto · barisan gerobak bayi", gerak: "crane turun + dolly maju (kota heboh)", lat: "L2", preset: "siang", gaya: DALAM,
    a: { p: [-7.0, -2.0, 4.2], l: [-1, 8.0, 0.9], fov: 52, r: 0 }, b: { p: [-3.0, 1.0, 1.9], l: [0, 8.0, 1.0], fov: 46, r: 2 },
    tok: [{ p: { ...IBU_1, expr: "senang", turn: 0.3 }, at: [-4.2, 7.6, 0.26], h: H.ibu1 }, { p: { ...IBU_3, expr: "senang", turn: -0.3 }, at: [-1.2, 7.9, 0.26], h: H.ibu3 }, { p: { ...IBU_4, expr: "senang", turn: 0.2 }, at: [1.8, 7.6, 0.26], h: H.ibu4 }],
    fx: (ox) => <>{[-5.4, -3.2, -2.2, 0.3, 2.9, 4.2].map((x, i) => at(x, 7.4 + (i % 2) * 0.5, 0.26, ox, <Pram s={1.0} col={["#22222a", "#d8c8a0", "#3a6a4a"][i % 3]} />, [0, 1.57 + 0.1 * i, 0]))}</> },
  { no: "3-2", ukuran: "MEDIUM tracking samping · gerobak di latar depan", gerak: "truck ke kanan mengikuti ibu mendorong", lat: "L2", preset: "siang", gaya: dof(DALAM, [0, 7.6, 1.2], 1.2, 3), fg: "edge", fgSide: -1,
    a: { p: [-3.4, 2.6, 1.5], l: [-1.4, 7.6, 1.3], fov: 44, r: 0 }, b: { p: [-1.0, 2.6, 1.5], l: [1.0, 7.6, 1.3], fov: 44, r: 0 },
    tok: [{ p: { ...IBU_2, ...bWalkSide(0.35), expr: "licik" }, at: [-0.6, 7.7, 0.26], h: H.ibu2, item: undefined }, { p: { ...ANAK_A, ...bWalkSide(0.7), expr: "senang" }, at: [-1.9, 7.9, 0.26], h: H.anak }],
    fx: (ox) => at(0.7, 7.3, 0.26, ox, <Pram s={1.05} col="#3a6a4a" roll={0.2} />, [0, 1.57, 0]) },
  { no: "3-3", ukuran: "LEBAR rumah sempit · kacau penuh anak", gerak: "crane turun dari tali jemuran (popok) → lantai", lat: "L3", preset: "akrab", gaya: HANGAT, pts: [[0, 1.2, 4.2, 10]],
    a: { p: [3.4, -4.6, 4.3], l: [-0.5, 2.0, 1.6], fov: 52, r: -2 }, b: { p: [1.6, -4.5, 2.1], l: [-0.5, 2.0, 1.5], fov: 50, r: 2 },
    tok: [{ p: { ...IBU_1, expr: "senang", emote: "sparkle", emoteT: 0.5, armL: [-25, -60], armR: [25, 60] }, at: [-0.4, 1.2, 0], h: H.ibu1, item: { node: <Baby s={1.0} />, hand: "both", rot: [0, Math.PI, 0], off: [0, 0, 0.05] } },
      { p: { ...ANAK_A, ...bJump(), expr: "senang" }, at: [-2.4, -0.4, 0], h: H.anak }, { p: { ...ANAK_B, expr: "kaget", mouthOpen: 1, turn: 0.3 }, at: [1.6, 0.0, 0], h: H.anak }, { p: { ...ANAK_C, ...bWalkSide(0.3) }, at: [3.0, -1.0, 0], h: H.anak }] },
  { no: "3-4", ukuran: "CLOSE-UP ibu coret kalender · bayi di gendongan", gerak: "push-in cepat saat ia semangat", lat: "L3", preset: "akrab", gaya: dof(HANGAT, [0.4, 2.8, 2.4], 0.8, 3), pts: [[0, 1.2, 4.2, 10]],
    a: { p: [-0.6, -1.0, 1.9], l: [0.2, 2.4, 1.85], fov: 40, r: -2 }, b: { p: [-0.3, -0.9, 1.9], l: [0.3, 2.4, 1.85], fov: 40, r: -4 },
    tok: [{ p: { ...IBU_3, expr: "senang", mouthOpen: 1, turn: 0.2, emote: "sparkle", emoteT: 0.6, armL: [-25, -60], armR: [-120, 0] }, at: [0.3, 2.4, 0], h: H.ibu3, item: { node: <BabyUp s={1.3} cap="#a8c8e8" wrap="#cfe0f0" />, hand: "L", off: [0, 0, 0.05] } }] },
  // ===== 4 SIDANG
  { no: "4-1", ukuran: "SUDUT RENDAH hakim · berkuasa", gerak: "tilt naik + push-in saat palu diketuk", lat: "L4", preset: "tegang", gaya: dof(TEGANG, [0, 3.9, 2.8], 1.0, 3), pts: [[0, 1, 5.2, 12]],
    a: { p: [0.8, -1.4, 1.6], l: [0, 3.9, 2.9], fov: 44, r: 3 }, b: { p: [0.4, -0.4, 1.8], l: [0, 3.9, 3.0], fov: 38, r: 2 },
    tok: [{ p: { ...HAKIM, expr: "datar", turn: 0.1, armR: [-140, -60] }, at: [0, 3.9, 1.35], h: H.hakim, item: { node: <Gavel s={1.2} />, hand: "R" } }],
    fx: (ox) => at(-0.9, 2.95, 2.1, ox, <CertStack s={1.2} n={6} />) },
  { no: "4-2", ukuran: "INSERT akta lahir distempel DITOLAK (grafis)", gerak: "stempel menghantam kertas, tumpukan bergeser", lat: "L4", preset: "tegang", gaya: TEGANG,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <StempelInsert end={end} /> },
  { no: "4-3", ukuran: "SUDUT TINGGI Bu Sari protes (kecil & kalah)", gerak: "crane turun mendekat, ia berdiri membela diri", lat: "L4", preset: "tegang", gaya: TEGANG, pts: [[0, 1, 5.2, 12]],
    a: { p: [3.2, -5.4, 4.6], l: [0.4, -1.2, 0.9], fov: 46, r: -3 }, b: { p: [2.2, -4.2, 3.4], l: [0.4, -1.2, 1.0], fov: 44, r: -3 },
    tok: [{ p: { ...BU_SARI, expr: "marah", mouthOpen: 1, emote: "anger", emoteT: 0.6, armL: [-150, 0], armR: [150, 0] }, at: [0.4, -1.2, 0], h: H.sari, item: { node: <CertStack s={0.7} n={3} />, hand: "L" } }, { p: { ...HAKIM, view: "back", expr: "datar" }, at: [0, 3.9, 1.35], h: H.hakim }] },
  // ===== 5 HASIL
  { no: "5-1", ukuran: "LEBAR empat ibu pemenang + anak (9 di tiap ibu)", gerak: "dolly maju, lalu cahaya jendela menyapu", lat: "L4", preset: "tegang", gaya: DALAM, pts: [[0, 1, 5.2, 14]],
    a: { p: [-0.6, -7.2, 2.8], l: [0, 0.0, 1.3], fov: 54, r: 0 }, b: { p: [0.1, -6.0, 2.5], l: [0, 0.0, 1.4], fov: 52, r: 1 },
    tok: [{ p: { ...IBU_1, expr: "senang", turn: 0.2, armL: [-25, -60], armR: [25, 60] }, at: [-1.5, 0.0, 0], h: H.ibu1, item: { node: <BabyUp s={1.3} />, hand: "both" } }, { p: { ...IBU_2, expr: "senang", turn: 0.15, armR: [140, 0] }, at: [-0.5, -0.6, 0], h: H.ibu2 },
      { p: { ...IBU_3, expr: "senang", turn: -0.15, armL: [-25, -60], armR: [25, 60] }, at: [0.5, 0.0, 0], h: H.ibu3, item: { node: <BabyUp s={1.3} />, hand: "both" } }, { p: { ...IBU_4, expr: "senang", turn: -0.2, armR: [140, 0] }, at: [1.5, -0.6, 0], h: H.ibu4 },
      { p: { ...ANAK_A, expr: "senang" }, at: [-1.0, -1.6, 0], h: H.anak }, { p: { ...ANAK_B, expr: "senang" }, at: [0, -1.9, 0], h: H.anak }, { p: { ...ANAK_C, expr: "senang" }, at: [1.0, -1.6, 0], h: H.anak }] },
  { no: "5-2", ukuran: "INSERT empat amplop uang dibagi (grafis)", gerak: "amplop terbuka satu per satu, lembaran muncul", lat: "L4", preset: "tegang", gaya: TEGANG,
    a: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, b: { p: [0, -3, 1.5], l: [0, 1, 1.5], fov: 50 }, tok: [], overlay: (end) => <AmplopInsert end={end} /> },
  // ===== 6 TWIST + LOOP
  { no: "6-1", ukuran: "LEBAR nisan Millar · senja", gerak: "crane naik + push-in (twist terungkap)", lat: "L5", preset: "senja", gaya: DALAM,
    a: { p: [2.6, -4.5, 1.0], l: [-0.6, 6.0, 1.8], fov: 50, r: 0 }, b: { p: [1.0, -2.4, 3.2], l: [-0.8, 6.0, 2.2], fov: 46, r: 2 },
    tok: [{ p: { ...MILLAR, expr: "licik", mouthOpen: 1, emote: "sparkle", emoteT: 0.6, armL: [-30, -60], armR: [30, 60], squash: -0.05, skin: "#e4f0f8" }, at: [-1.4, 3.0, 0], h: H.millar }] },
  { no: "6-2", ukuran: "MAKRO bayi lewat depan nisan · tarik fokus", gerak: "low dolly mundur, fokus pindah ke nisan HA HA HA", lat: "L5", preset: "senja", gaya: dof(DALAM, [0.3, 0.6, 0.3], 0.5, 4),
    a: { p: [0.3, -1.0, 0.3], l: [0.0, 5.7, 1.4], fov: 54, r: -3 }, b: { p: [0.3, -1.6, 0.34], l: [0.0, 5.7, 1.6], fov: 54, r: -3 },
    tok: [], fx: (ox) => at(0.3, 1.2, 0.05, ox, <Baby s={1.8} sleep={0} />, [0, 0, 0]) },
];
export const TOTAL_FRAMES_STORYBOARD_ST = SHOTS.length * 2;

export const StoryboardStork: React.FC = () => {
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
          <CineStage key={f} cam={cam} glb="models/stork.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(k.l[0], k.l[1], 0, ox)} preset={s.preset} pts={pts} interior={s.lat !== "L2" && s.lat !== "L5"}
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

/* ===================================================================== */
/* PRATINJAU GERAK: tiap shot 60 frame; kamera a→b (easing kosinus) + animasi tokoh (napas, kedip, pop kaget, ketuk palu, jalan, lompat). */
/* Komposisi sampel: 7 frame per shot (0,10,20,30,40,50,59) untuk lembar kontak gerak.                                              */
/* ===================================================================== */
export const SHOT_LEN = 60;
const SAMPLE = [0, 10, 20, 30, 40, 50, 59];
export const TOTAL_FRAMES_GERAK_ST = SHOTS.length * SAMPLE.length;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const animTok = (no: string, i: number, t: Tok, lf: number, F: number): { p: BlobParams; at: V3 } => {
  const seed = t.p.seed ?? 1;
  let p: BlobParams = { ...t.p, ...life(F, seed) };
  let at: V3 = t.at;
  if (p.expr === "kaget" || p.expr === "takut" || p.mouthOpen) p = { ...p, squash: (p.squash ?? 0) + pop(lf, 6 + i * 3) * 0.25 };
  if (no === "4-1" && i === 0) { // ketuk palu: angkat 12-24, ketuk 28-32, tahan
    const up = ease((lf - 10) / 14), hit = ease((lf - 26) / 5);
    const ang = -105 - 40 * up + 80 * hit;
    p = { ...p, armR: [ang, 0], squash: (p.squash ?? 0) + 0.12 * Math.max(0, hit - ease((lf - 34) / 8)) };
  }
  if (no === "3-2") { // jalan berdampingan: bergeser ke kanan 4 m selama shot
    const d = 2.4 * ease(lf / (SHOT_LEN - 1));
    p = { ...p, ...bWalkSide(d / 0.95 + i * 0.3, i === 1 ? 0.8 : 1), expr: p.expr };
    at = [t.at[0] + d, t.at[1], t.at[2]];
  }
  if (no === "3-3" && i === 1) { // anak A melompat berulang
    const j = jumpArc(lf % 30, 10, 14);
    p = { ...p, ...bJump(), ground: j.up > 0.02 ? false : true, bob: 60 * j.up, squash: j.squash };
    if (j.up <= 0.02) p = { ...p, legL: [0, 0], legR: [0, 0], armL: [-20, 0], armR: [20, 0] };
  }
  if (no === "5-1" && (i === 0 || i === 2)) p = { ...p, armL: [-25, -60], armR: [25 + 6 * Math.sin(lf / 5), 60] }; // goyang bayi
  return { p, at };
};
export const GerakStork: React.FC = () => {
  const idx = useCurrentFrame();
  const si = Math.floor(idx / SAMPLE.length), lf = SAMPLE[idx % SAMPLE.length];
  const s = SHOTS[si];
  const F = si * SHOT_LEN + lf;
  const k = 0.5 - 0.5 * Math.cos(Math.PI * clamp01(lf / (SHOT_LEN - 1)));
  const ox = OX[s.lat];
  const hit = s.no === "4-1" ? Math.max(0, 1 - Math.abs(lf - 31) / 7) : 0;
  const sh = s.no === "2-4" ? 1 : hit * 2.2;
  const jit = (n: number) => sh * (Math.sin(F * 1.7 + n) * 0.6 + Math.sin(F * 3.1 + n * 2) * 0.4);
  const c = { p: lerp3(s.a.p, s.b.p, k), l: lerp3(s.a.l, s.b.l, k), fov: lerp(s.a.fov, s.b.fov, k), r: lerp(s.a.r ?? 0, s.b.r ?? 0, k) };
  const cam: Cam = { pos: bl(c.p[0], c.p[1], c.p[2] + jit(2) * 0.03, ox), look: bl(c.l[0], c.l[1], c.l[2], ox), fov: c.fov, roll: c.r + jit(3) * 1.5 };
  const card = cineCard(cam, LIGHT_PRESETS[s.preset]);
  const pts: PL[] = (s.pts ?? []).map(([x, y, z, i]) => ({ p: bl(x, y, z, ox), i }));
  return (
    <AbsoluteFill>
      {s.overlay ? s.overlay(lf > SHOT_LEN * 0.45) : (
        <>
          <CineStage key={idx} cam={cam} glb="models/stork.glb" visible={(n) => n.startsWith(NODE[s.lat]) || n.startsWith("Langit")} focus={bl(c.l[0], c.l[1], 0, ox)} preset={s.preset} pts={pts} interior={s.lat !== "L2" && s.lat !== "L5"}
            look={{ ...s.gaya, dof: s.gaya.dof ? { ...s.gaya.dof, focus: bl(s.gaya.dof.focus[0], s.gaya.dof.focus[1], s.gaya.dof.focus[2], ox) } : undefined }}>
            {s.tok.map((t, i) => {
              const a = animTok(s.no, i, t, lf, F);
              const pos = bl(a.at[0], a.at[1], a.at[2], ox);
              return (
                <React.Fragment key={i}>
                  <BlobCard position={pos} height={t.h ?? 2.2} p={a.p} flip={t.flip} {...card} />
                  {t.item && (
                    <BlobInHand p={a.p} position={pos} height={t.h ?? 2.2} cam={cam.pos} flip={t.flip} hand={t.item.hand ?? "R"} rot={t.item.rot} off={t.item.off}>
                      <group scale={(t.item.s ?? 1) * ((t.h ?? 2.2) / 2.1) * 1.5}>{t.item.node}</group>
                    </BlobInHand>
                  )}
                </React.Fragment>
              );
            })}
            {s.no === "3-2" ? at(-0.6 + 2.4 * ease(lf / (SHOT_LEN - 1)) + 1.3, 7.3, 0.26, ox, <Pram s={1.05} col="#3a6a4a" roll={2.4 * ease(lf / (SHOT_LEN - 1)) / 1.1} />, [0, 1.57, 0])
              : s.no === "6-2" ? at(-0.5 + 1.5 * ease(lf / (SHOT_LEN - 1)), 1.2, 0.05 + 0.04 * Math.abs(Math.sin(lf / 4)), ox, <Baby s={1.8} sleep={0} />, [0, 0.3 * Math.sin(lf / 6), 0])
              : s.fx?.(ox)}
            {s.fg && <Foreground cam={cam} kind={s.fg} side={s.fgSide ?? 1} color="#1a1a22" />}
            <Dust center={bl(c.l[0], c.l[1], c.l[2], ox)} size={[2, 1.5, 2]} frame={F} />
          </CineStage>
          <CineGrade preset={s.preset} />
        </>
      )}
      {hit > 0.15 && <Big t="DOK!" y={420} s={150} r={-6} />}
      <Watermark />
      <div style={{ position: "absolute", top: 36, left: 36, fontFamily: "Inter, sans-serif", color: "#fff", textShadow: "0 3px 8px #000", fontSize: 44, fontWeight: 900 }}>{s.no} · f{lf}</div>
    </AbsoluteFill>
  );
};
