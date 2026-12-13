/* ================================================================== */
/* DUNIA "LOMPAT BARENG" — properti khusus di atas kit kampung modern. */
/* TV hitung mundur, papan jam 3 zona waktu, pesawat + kabin, toa pos  */
/* ronda, gelas teh bergetar, HP, pos pantau BMKG + seismograf,        */
/* kerumunan jauh (kartu Retro statis), konfeti, papan sains.          */
/* Semua fungsi murni dari frame `f`.                                   */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import type { Vec3 } from "../../engine/types";
import { Bev } from "../../kits/kampung-modern";
import { canvasTex, rnd } from "../uji-acuan/kit";
import { drawRetro } from "../../characters/drawRetro";
import type { RetroParams } from "../../characters/drawRetro";

const FONT = "PoppinsXB, Arial Black, sans-serif";
const teks = (c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, max?: number) => {
  c.fillStyle = col; c.font = `800 ${px}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, x, y, max);
};

/* ---------------------------------------------------------------- lompatan sederhana (figuran & kerumunan) */
/** tinggi lompat (m) + squash; t = frame sejak mulai: jongkok 0–6, melayang 6–22, mendarat 22–30 */
export const lompatY = (t: number, h = 0.5): { y: number; sq: number } => {
  if (t < 0 || t > 30) return { y: 0, sq: 0 };
  if (t < 6) return { y: 0, sq: 0.09 * Math.sin((t / 6) * Math.PI * 0.5) };
  if (t < 22) { const u = (t - 6) / 16; return { y: 4 * h * u * (1 - u), sq: -0.07 * Math.sin(u * Math.PI) }; }
  return { y: 0, sq: 0.12 * Math.sin(((t - 22) / 8) * Math.PI) };
};

/* ---------------------------------------------------------------- TV di meja warung */
export type LayarMode = { m: "mati" } | { m: "hitung"; n: number } | { m: "lompat" } | { m: "live" } | { m: "buffer"; k: number } | { m: "jam" };
const gambarLayar = (c: CanvasRenderingContext2D, W: number, H: number, s: LayarMode) => {
  c.fillStyle = s.m === "mati" ? "#101216" : "#16324f"; c.fillRect(0, 0, W, H);
  if (s.m === "mati") return;
  // pita berita bawah
  c.fillStyle = "#c0392b"; c.fillRect(0, H * 0.8, W, H * 0.2);
  teks(c, "LOMPAT SERENTAK NASIONAL", W / 2, H * 0.9, 46, "#ffffff", W - 30);
  if (s.m === "hitung") { teks(c, String(s.n), W / 2, H * 0.42, 260, "#ffd21a"); return; }
  if (s.m === "lompat") { teks(c, "LOMPAT!", W / 2, H * 0.42, 150, "#ffd21a"); return; }
  if (s.m === "jam") { teks(c, "17.00 WIB", W / 2, H * 0.42, 120, "#ffffff"); return; }
  // siaran langsung
  c.fillStyle = "#e0402a"; c.beginPath(); c.arc(70, 64, 22, 0, Math.PI * 2); c.fill();
  teks(c, "LIVE", 150, 66, 52, "#ffffff");
  teks(c, s.m === "live" ? "3 · 2 · 1" : "", W / 2, H * 0.42, 120, "#ffd21a");
  if (s.m === "buffer") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + s.k * 0.4;
      c.fillStyle = `rgba(255,255,255,${0.2 + (i / 8) * 0.8})`; c.beginPath(); c.arc(W / 2 + Math.cos(a) * 70, H * 0.4 + Math.sin(a) * 70, 14, 0, Math.PI * 2); c.fill();
    }
    teks(c, "sinyal lemah…", W / 2, H * 0.66, 50, "#ffffff");
  }
};
export const TvWarung: React.FC<{ position: Vec3; rotY?: number; layar: LayarMode }> = ({ position, rotY = 0, layar }) => {
  const key = JSON.stringify(layar);
  const tex = useMemo(() => canvasTex(640, 384, (c) => gambarLayar(c, 640, 384, layar)), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* meja kayu kecil */}
      <Bev s={[1.2, 0.06, 0.7]} at={[0, 0.74, 0]} c="#8a5a32" r={0.02} rough={0.7} />
      {[[-0.52, -0.28], [0.52, -0.28], [-0.52, 0.28], [0.52, 0.28]].map(([x, z], i) => <Bev key={i} s={[0.05, 0.72, 0.05]} at={[x, 0.36, z]} c="#6a4426" r={0.01} />)}
      {/* TV layar datar + kaki */}
      <Bev s={[0.3, 0.03, 0.2]} at={[0, 0.79, 0]} c="#1c1b22" r={0.01} />
      <Bev s={[0.06, 0.12, 0.04]} at={[0, 0.86, 0]} c="#1c1b22" r={0.01} />
      <Bev s={[1.06, 0.64, 0.06]} at={[0, 1.24, 0]} c="#16161a" r={0.02} rough={0.3} />
      <mesh position={[0, 1.25, 0.032]}><planeGeometry args={[0.98, 0.56]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- papan jam 3 zona waktu */
const gambarJam = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f6efe0"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#1c1b22"; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12);
  const zona: [string, number, string, string][] = [["WIB", 17, "MASIH SARAPAN", "#2f6db5"], ["WITA", 18, "BINGUNG", "#2f8a6a"], ["WIT", 19, "UDAH LOMPAT!", "#c0392b"]];
  zona.forEach(([z, jam, sub, col], i) => {
    const cx = W * (0.18 + i * 0.32), cy = H * 0.42, r = H * 0.25;
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    c.lineWidth = 10; c.strokeStyle = col; c.stroke();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; c.fillStyle = "#1c1b22"; c.fillRect(cx + Math.sin(a) * r * 0.82 - 3, cy - Math.cos(a) * r * 0.82 - 3, 6, 6); }
    const aj = ((jam % 12) / 12) * Math.PI * 2;
    c.strokeStyle = "#1c1b22"; c.lineCap = "round";
    c.lineWidth = 10; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(aj) * r * 0.5, cy - Math.cos(aj) * r * 0.5); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - r * 0.75); c.stroke();
    teks(c, z, cx, H * 0.1, 64, col);
    teks(c, sub, cx, H * 0.86, 40, "#1c1b22", W * 0.3);
  });
};
export const PapanJam: React.FC<{ position: Vec3; rotY?: number }> = ({ position, rotY = 0 }) => {
  const tex = useMemo(() => canvasTex(1200, 520, (c) => gambarJam(c, 1200, 520)), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[-1, 1].map((s) => <Bev key={s} s={[0.08, 1.9, 0.08]} at={[s * 1.15, 0.95, -0.05]} c="#3a3e46" r={0.02} metal={0.4} />)}
      <Bev s={[2.5, 1.1, 0.06]} at={[0, 1.95, 0]} c="#2a2a30" r={0.02} />
      <mesh position={[0, 1.95, 0.035]}><planeGeometry args={[2.4, 1.04]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- papan bertulisan statis (gag teks) */
export const PapanTeks: React.FC<{ position: Vec3; rotY?: number; w: number; h: number; legs?: number; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; tiang?: string }> = ({ position, rotY = 0, w, h, legs = 1.0, draw, tiang = "#3a3e46" }) => {
  const W = 1024, H = Math.round((1024 * h) / w);
  const tex = useMemo(() => canvasTex(W, H, (c) => draw(c, W, H)), [draw, H]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {legs > 0 && [-1, 1].map((s) => <Bev key={s} s={[0.08, legs + h * 0.5, 0.08]} at={[s * (w / 2 - 0.12), (legs + h * 0.5) / 2, -0.05]} c={tiang} r={0.02} metal={0.3} />)}
      <Bev s={[w + 0.08, h + 0.08, 0.06]} at={[0, legs + h / 2, 0]} c="#2a2a30" r={0.02} />
      <mesh position={[0, legs + h / 2, 0.035]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
    </group>
  );
};
export const drawSains = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f8f4ea"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#1f4a8a"; c.fillRect(0, 0, W, H * 0.2);
  teks(c, "BUMI GESER BERAPA?", W / 2, H * 0.1, 76, "#ffffff", W - 40);
  teks(c, "0,000 000 000 000 000 8 m", W / 2, H * 0.36, 58, "#c0392b", W - 50);
  teks(c, "lebih kecil dari 1 proton", W / 2, H * 0.5, 46, "#1c1b22", W - 50);
  // proton (titik) + lup
  const px = W * 0.68, py = H * 0.76;
  c.fillStyle = "#e0402a"; c.beginPath(); c.arc(px, py, 7, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#1c1b22"; c.lineWidth = 3; c.beginPath(); c.moveTo(px - 12, py); c.lineTo(px - 120, py); c.stroke();
  teks(c, "proton →", px - 210, py, 40, "#1c1b22");
  teks(c, "(284 juta orang × 55 kg, lompat 30 cm)", W / 2, H * 0.93, 30, "#5a5a5a", W - 40);
};
export const drawJumlah = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#101418"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffd21a"; c.lineWidth = 14; c.strokeRect(8, 8, W - 16, H - 16);
  teks(c, "284.670.000", W / 2, H * 0.44, 170, "#ffd21a", W - 60);
  teks(c, "ORANG SIAP LOMPAT", W / 2, H * 0.8, 64, "#ffffff", W - 60);
};
export const drawZona = (z: string, col: string) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = col; c.fillRect(0, 0, W, H);
  teks(c, `ZONA ${z}`, W / 2, H * 0.5, H * 0.56, "#ffffff", W - 40);
};
export const drawPosBmkg = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#1f4a8a"; c.fillRect(0, 0, W, H);
  teks(c, "POS PANTAU BMKG", W / 2, H * 0.52, H * 0.55, "#ffffff", W - 40);
};
export const drawRekaan = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f6efe0"; c.fillRect(0, 0, W, H); teks(c, "cerita rekaan", W / 2, H / 2, H * 0.5, "#5a5a5a");
};

/* ---------------------------------------------------------------- toa di tiang bambu (pos ronda) */
export const Toa: React.FC<{ position: Vec3; rotY?: number; tinggi?: number; pasang?: number; getar?: number }> = ({ position, rotY = 0, tinggi = 3.4, pasang = 1, getar = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, tinggi / 2, 0]} castShadow><cylinderGeometry args={[0.06, 0.07, tinggi, 10]} /><meshStandardMaterial color="#c8a858" roughness={0.7} /></mesh>
    {[0.25, 0.5, 0.75].map((k) => <mesh key={k} position={[0, tinggi * k, 0]}><torusGeometry args={[0.068, 0.012, 6, 12]} /><meshStandardMaterial color="#8a6a30" roughness={0.8} /></mesh>)}
    <group position={[0, tinggi - 0.3 + (1 - pasang) * -1.6, 0.05]} rotation={[0.15 + getar, 0, 0]} scale={0.4 + 0.6 * pasang}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.24]} castShadow><cylinderGeometry args={[0.28, 0.08, 0.48, 18, 1, true]} /><meshStandardMaterial color="#eceae4" roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.04]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.16, 14]} /><meshStandardMaterial color="#9aa0a8" roughness={0.4} metalness={0.4} /></mesh>
      <mesh position={[0, 0, 0.47]}><circleGeometry args={[0.27, 18]} /><meshStandardMaterial color="#2a2a30" roughness={0.8} /></mesh>
    </group>
  </group>
);

/* ---------------------------------------------------------------- gelas teh di meja: bergetar + riak */
export const GelasTeh: React.FC<{ position: Vec3; f: number; getar: number }> = ({ position, f, getar }) => {
  const jx = getar * Math.sin(f * 2.7) * 0.004, jz = getar * Math.cos(f * 3.3) * 0.003;
  return (
    <group position={[position[0] + jx, position[1], position[2] + jz]}>
      <mesh position={[0, 0.07, 0]} castShadow><cylinderGeometry args={[0.045, 0.038, 0.14, 20, 1, true]} /><meshStandardMaterial color="#e8f2f4" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.055, 0]}><cylinderGeometry args={[0.042, 0.037, 0.1, 20]} /><meshStandardMaterial color="#9a4a12" roughness={0.15} transparent opacity={0.88} /></mesh>
      <mesh position={[0, 0.106, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.042, 24]} /><meshStandardMaterial color="#b85a1a" roughness={0.05} metalness={0.1} /></mesh>
      {getar > 0.02 && [0, 1, 2].map((k) => { const u = ((f * 0.06 + k / 3) % 1); return <mesh key={k} position={[0, 0.108, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.005 + u * 0.036}><ringGeometry args={[0.85, 1, 24]} /><meshBasicMaterial color="#f4d0a0" transparent opacity={(1 - u) * 0.8 * getar} depthWrite={false} /></mesh>; })}
      {/* tatakan */}
      <mesh position={[0, 0.004, 0]}><cylinderGeometry args={[0.07, 0.07, 0.008, 20]} /><meshStandardMaterial color="#f4f0e8" roughness={0.3} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- HP di tangan (layar memanggil) */
export const Hp: React.FC<{ nyala: number; f: number }> = ({ nyala, f }) => {
  const k = Math.floor(f / 8) % 2;
  const tex = useMemo(() => canvasTex(160, 300, (c) => {
    c.fillStyle = "#14243a"; c.fillRect(0, 0, 160, 300);
    teks(c, "BMKG", 80, 80, 40, "#ffffff"); teks(c, "memanggil…", 80, 126, 20, "#a8c8f0");
    c.fillStyle = k ? "#3ac060" : "#2a9a48"; c.beginPath(); c.arc(80, 232, 26, 0, Math.PI * 2); c.fill();
  }), [k]);
  return (
    <group>
      <Bev s={[0.075, 0.15, 0.012]} at={[0, 0, 0]} c="#1c1b22" r={0.005} rough={0.3} />
      <mesh position={[0, 0, 0.0065]}><planeGeometry args={[0.066, 0.138]} /><meshBasicMaterial map={tex} toneMapped={false} transparent opacity={nyala} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- pos pantau BMKG: tenda + meja + monitor seismograf */
const gambarSeismo = (c: CanvasRenderingContext2D, W: number, H: number, f: number, amp: number) => {
  c.fillStyle = "#0e1a14"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(90,200,140,0.18)"; c.lineWidth = 2;
  for (let x = 0; x < W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y < H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.strokeStyle = "#5af08a"; c.lineWidth = 4; c.beginPath();
  for (let x = 0; x < W; x += 3) {
    const t = x + f * 6, burst = Math.exp(-Math.pow((x - W * 0.55) / 60, 2));
    const y = H * 0.55 + Math.sin(t * 0.21) * 4 + Math.sin(t * 0.07) * 3 + burst * amp * Math.sin(t * 0.6) * H * 0.3;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  teks(c, "SEISMOGRAF", 120, 30, 26, "#5af08a");
  teks(c, amp > 0.3 ? "GETARAN SE-INDONESIA ✓" : "NORMAL", W - 190, 30, 24, amp > 0.3 ? "#ffd21a" : "#5af08a");
};
export const PosBmkg: React.FC<{ position: Vec3; rotY?: number; f: number; amp: number }> = ({ position, rotY = 0, f, amp }) => {
  const k = Math.floor(f / 2);
  const tex = useMemo(() => canvasTex(640, 400, (c) => gambarSeismo(c, 640, 400, k * 2, amp)), [k, amp > 0.3 ? Math.round(amp * 10) : 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const ban = useMemo(() => canvasTex(1024, 160, (c) => drawPosBmkg(c, 1024, 160)), []);
  const atap = useMemo(() => canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#f4f0e8" : "#1f4a8a"; c.fillRect(i * 32, 0, 32, 64); } }), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* tenda lipat */}
      {[[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]].map(([x, z], i) => <mesh key={i} position={[x, 1.25, z]} castShadow><cylinderGeometry args={[0.035, 0.035, 2.5, 8]} /><meshStandardMaterial color="#cfd2d8" metalness={0.6} roughness={0.35} /></mesh>)}
      <mesh position={[0, 2.62, 0]} castShadow><boxGeometry args={[3.0, 0.08, 2.4]} /><meshStandardMaterial map={atap} roughness={0.8} /></mesh>
      <mesh position={[0, 2.35, 1.21]}><planeGeometry args={[3.0, 0.42]} /><meshStandardMaterial map={ban} roughness={0.7} /></mesh>
      {/* meja + monitor + laptop */}
      <Bev s={[2.0, 0.06, 0.8]} at={[0, 0.76, -0.3]} c="#e8e4dc" r={0.02} />
      {[[-0.9, -0.6], [0.9, -0.6], [-0.9, 0.0], [0.9, 0.0]].map(([x, z], i) => <Bev key={i} s={[0.04, 0.74, 0.04]} at={[x, 0.37, z]} c="#3a3e46" r={0.01} metal={0.4} />)}
      <Bev s={[0.95, 0.6, 0.05]} at={[-0.35, 1.18, -0.5]} c="#16161a" r={0.02} />
      <Bev s={[0.06, 0.2, 0.06]} at={[-0.35, 0.86, -0.52]} c="#16161a" r={0.01} />
      <mesh position={[-0.35, 1.18, -0.472]}><planeGeometry args={[0.88, 0.54]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <Bev s={[0.42, 0.02, 0.3]} at={[0.5, 0.8, -0.2]} c="#9aa0a8" r={0.008} metal={0.5} />
      <Bev s={[0.42, 0.28, 0.02]} at={[0.5, 0.94, -0.35]} rot={[-0.25, 0, 0]} c="#9aa0a8" r={0.008} metal={0.5} />
      {/* alat sensor di tanah (kotak + antena) */}
      <Bev s={[0.4, 0.3, 0.4]} at={[1.0, 0.15, 0.6]} c="#ffd21a" r={0.03} />
      <mesh position={[1.0, 0.55, 0.6]}><cylinderGeometry args={[0.01, 0.01, 0.5, 6]} /><meshStandardMaterial color="#1c1b22" /></mesh>
      <mesh position={[1.0, 0.82, 0.6]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color="#e0402a" emissive="#e0402a" emissiveIntensity={(Math.floor(f / 10) % 2) * 1.5} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- pesawat (luar + kabin dalam) */
/** Badan pesawat sepanjang sumbu x (hidung ke +x), jari-jari 1,9 m, panjang 26 m.
 *  Jendela di sisi +z & -z; kabin dalam (BackSide) berisi kursi & bagasi kabin. */
export const PESAWAT_R = 1.9;
export const Pesawat: React.FC<{ position: Vec3; f: number; dalam?: boolean }> = ({ position, f, dalam = true }) => {
  const R = PESAWAT_R, L = 26;
  const livery = useMemo(() => canvasTex(1024, 256, (c) => {
    c.fillStyle = "#f6f6f2"; c.fillRect(0, 0, 1024, 256);
    c.fillStyle = "#c0392b"; c.fillRect(0, 150, 1024, 22); c.fillStyle = "#2f6db5"; c.fillRect(0, 176, 1024, 12);
  }), []);
  const jendela = Array.from({ length: 16 }, (_, i) => -9 + i * 1.1);
  return (
    <group position={position}>
      {/* badan */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[R, R, L, 40, 1, true]} /><meshStandardMaterial map={livery} roughness={0.35} metalness={0.2} side={THREE.FrontSide} /></mesh>
      {/* hidung & ekor */}
      <mesh position={[L / 2, 0, 0]} scale={[2.6, 1, 1]}><sphereGeometry args={[R, 32, 16, 0, Math.PI * 2, 0, Math.PI]} /><meshStandardMaterial color="#f6f6f2" roughness={0.35} /></mesh>
      <mesh position={[L / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 2.6, 1]}><sphereGeometry args={[R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f6f6f2" roughness={0.35} /></mesh>
      <mesh position={[-L / 2 - 2.4, 0.5, 0]} rotation={[0, 0, Math.PI / 2 + 0.12]}><cylinderGeometry args={[R * 0.98, R * 0.35, 5, 32]} /><meshStandardMaterial color="#f6f6f2" roughness={0.35} /></mesh>
      {/* kaca kokpit */}
      {[-1, 1].map((s) => <mesh key={s} position={[L / 2 + 2.6, 0.75, s * 0.75]} rotation={[0, s * -0.7, 0]}><planeGeometry args={[1.0, 0.45]} /><meshStandardMaterial color="#1c2a3a" roughness={0.05} metalness={0.6} /></mesh>)}
      {/* sayap + mesin */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0.5, -1.0, s * 7.5]} rotation={[s * 0.06, s * 0.35, 0]} castShadow><boxGeometry args={[4.2, 0.28, 12]} /><meshStandardMaterial color="#e8e8e4" roughness={0.4} metalness={0.3} /></mesh>
          <mesh position={[2.6, -1.85, s * 5.2]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.85, 0.75, 3.2, 24]} /><meshStandardMaterial color="#d8dce2" roughness={0.3} metalness={0.5} /></mesh>
          <mesh position={[4.21, -1.85, s * 5.2]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.8, 24]} /><meshStandardMaterial color="#2a2e36" roughness={0.6} /></mesh>
          <mesh position={[-L / 2 - 2.6, 0.9, s * 2.6]} rotation={[0, s * 0.3, 0]}><boxGeometry args={[2.0, 0.16, 4.2]} /><meshStandardMaterial color="#e8e8e4" roughness={0.4} /></mesh>
        </group>
      ))}
      {/* sirip ekor */}
      <mesh position={[-L / 2 - 2.6, 3.2, 0]} rotation={[0, 0, 0.45]} castShadow><boxGeometry args={[3.2, 4.2, 0.2]} /><meshStandardMaterial color="#c0392b" roughness={0.4} /></mesh>
      {/* jendela luar (dua sisi) */}
      {[-1, 1].map((s) => jendela.map((x, i) => <mesh key={`${s}${i}`} position={[x, 0.35, s * (R + 0.005)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[0.36, 0.5]} /><meshStandardMaterial color="#26384c" roughness={0.05} metalness={0.5} transparent opacity={0.55} /></mesh>))}
      {/* pintu */}
      <mesh position={[9.6, 0.1, R + 0.006]}><planeGeometry args={[0.9, 1.9]} /><meshStandardMaterial color="#e2e2dc" roughness={0.5} /></mesh>
      {dalam && <Kabin f={f} />}
    </group>
  );
};
const Kabin: React.FC<{ f: number }> = ({ f }) => {
  const R = PESAWAT_R - 0.08;
  const lantai = -0.9;
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R, R, 24, 40, 1, true]} /><meshStandardMaterial color="#efe8da" roughness={0.8} side={THREE.BackSide} /></mesh>
      <mesh position={[0, lantai, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[24, 3.2]} /><meshStandardMaterial color="#3a4a6a" roughness={0.9} /></mesh>
      <mesh position={[0, lantai + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[24, 0.5]} /><meshStandardMaterial color="#8a2f2f" roughness={0.9} /></mesh>
      {/* jendela dalam: langit terang */}
      {[-1, 1].map((s) => Array.from({ length: 16 }, (_, i) => <mesh key={`${s}${i}`} position={[-9 + i * 1.1, 0.35, s * (R - 0.02)]} rotation={[0, s > 0 ? Math.PI : 0, 0]}><planeGeometry args={[0.34, 0.48]} /><meshBasicMaterial color="#cfe6ff" toneMapped={false} /></mesh>))}
      {/* kursi 2-2 */}
      {Array.from({ length: 12 }, (_, r) => [-1.05, -0.55, 0.55, 1.05].map((z, k) => (
        <group key={`${r}${k}`} position={[-8 + r * 1.05, lantai, z]}>
          <Bev s={[0.48, 0.12, 0.46]} at={[0, 0.42, 0]} c="#2f5aa8" r={0.04} rough={0.8} shadow={false} />
          <Bev s={[0.12, 0.72, 0.46]} at={[-0.24, 0.78, 0]} c="#2f5aa8" r={0.04} rough={0.8} shadow={false} />
          <Bev s={[0.1, 0.16, 0.42]} at={[-0.26, 1.2, 0]} c="#f4f0e8" r={0.03} shadow={false} />
        </group>
      )))}
      {/* bagasi kabin */}
      {[-1, 1].map((s) => <Bev key={s} s={[22, 0.42, 0.62]} at={[0, 1.02, s * 1.18]} c="#f4f0ea" r={0.06} rough={0.6} shadow={false} />)}
      {[-1, 1].map((s) => Array.from({ length: 11 }, (_, i) => <mesh key={`${s}l${i}`} position={[-9.5 + i * 2, 0.8, s * 0.88]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.9, 0.04]} /><meshBasicMaterial color="#3a3e46" /></mesh>))}
      {/* lampu sabuk pengaman berkedip */}
      <mesh position={[3, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[0.3, 0.12]} /><meshBasicMaterial color={Math.floor(f / 12) % 2 ? "#ffd21a" : "#6a5a20"} toneMapped={false} /></mesh>
      <pointLight position={[2, 0.8, 0]} intensity={8} distance={14} color="#fff1d8" />
      <pointLight position={[-4, 0.8, 0]} intensity={6} distance={12} color="#fff1d8" />
    </group>
  );
};

/* ---------------------------------------------------------------- kerumunan jauh: kartu Retro statis (pra-gambar) */
const POSE_JALAN: Partial<RetroParams> = { view: "front" };
export const useKartuKerumunan = (orang: RetroParams[]) =>
  useMemo(() => orang.map((p, i) => {
    const t = canvasTex(150, 250, (c) => { c.scale(0.25, 0.25); drawRetro(c, { ...p, ...POSE_JALAN, expr: i % 2 ? "senang" : "nyengir", armL: [150, 10], armR: [160, 10] } as RetroParams); });
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false, fog: true });
  }), [orang]);
/** kerumunan di sepanjang jalan/gang: titik-titik [x,z] dengan fase lompat; `lompat(i)` → frame mulai lompat terakhir */
export const KerumunanJauh: React.FC<{ titik: [number, number][]; mats: THREE.Material[]; f: number; mulai: (i: number) => number; tinggi?: number; tint?: number }> = ({ titik, mats, f, mulai, tinggi = 1.65 }) => {
  const cam = useThree((s) => s.camera);
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(tinggi * 0.6, tinggi); g.translate(0, tinggi / 2, 0); return g; }, [tinggi]);
  return (
    <group>
      {titik.map(([x, z], i) => {
        const j = lompatY(f - mulai(i), 0.45);
        const rot = Math.atan2(cam.position.x - x, cam.position.z - z);
        return <mesh key={i} geometry={geo} material={mats[i % mats.length]} position={[x, j.y + 0.02, z]} rotation={[0, rot, 0]} scale={[1 + j.sq * 0.5, 1 - j.sq, 1]} />;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- konfeti jatuh */
export const Konfeti: React.FC<{ f: number; t0: number; pusat: Vec3; n?: number; lebar?: number }> = ({ f, t0, pusat, n = 90, lebar = 8 }) => {
  const u = f - t0;
  if (u < 0 || u > 120) return null;
  const warna = ["#ffd21a", "#e0402a", "#2f8ad8", "#3ac060", "#f4f0e8", "#c9577f"];
  return (
    <group position={pusat}>
      {Array.from({ length: n }, (_, i) => {
        const x = (rnd(i) - 0.5) * lebar, z = (rnd(i + 50) - 0.5) * 3, v = 0.6 + rnd(i + 9) * 0.5;
        const y = 4.5 + rnd(i + 3) * 1.5 - u * 0.045 * v * (1 + u * 0.004);
        if (y < 0.02) return null;
        return <mesh key={i} position={[x + Math.sin(u * 0.1 + i) * 0.2, y, z]} rotation={[u * 0.2 + i, u * 0.13 + i * 2, 0]}><planeGeometry args={[0.07, 0.11]} /><meshBasicMaterial color={warna[i % warna.length]} side={THREE.DoubleSide} toneMapped={false} /></mesh>;
      })}
    </group>
  );
};
