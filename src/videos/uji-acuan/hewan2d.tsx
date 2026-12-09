/* ================================================================== */
/* Kartu hewan 2.5D (gaya tokoh2d): kambing & ayam bergaris tinta,     */
/* gradasi + bayangan cel, digambar ulang per pose di kanvas, kartu   */
/* menghadap kamera, arah hadap (kiri/kanan) mengikuti rotY.          */
/* ================================================================== */
import React, { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";

const INK = "#15100c";
const PX = 1.62 / 960;
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const ink = (c: CanvasRenderingContext2D, w = 9) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); };

export type Hewan = {
  jenis: "kambing" | "ayam";
  warna?: string; // warna dasar bulu
  belang?: string; // warna belang
  walk?: number; // fase langkah (radian), -1 = diam
  lumpur?: number; // 0..1 berlumuran lumpur
  kepak?: number; // ayam: 0..1 sayap terbuka
  kaget?: boolean;
  mbek?: number; // mulut terbuka 0..1
  scale?: number;
};

/** isi gradasi + bayangan cel bawah + kilau atas */
function volume(c: CanvasRenderingContext2D, col: string, path: () => void, x: number, y: number, r: number, lw = 9) {
  path();
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.2);
  g.addColorStop(0, shade(col, 1.18)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, 0.72));
  c.fillStyle = g; c.fill();
  c.save(); path(); c.clip();
  c.beginPath(); c.ellipse(x + r * 0.1, y + r * 0.95, r * 1.4, r * 0.6, 0, 0, Math.PI * 2); c.fillStyle = "rgba(20,20,50,0.22)"; c.fill();
  c.restore();
  path(); ink(c, lw);
}
function lumpurDi(c: CanvasRenderingContext2D, path: () => void, k: number, seed: number, x0: number, y0: number, w: number, h: number) {
  if (k <= 0) return;
  c.save(); path(); c.clip();
  for (let i = 0; i < 14; i++) {
    const a = Math.sin(seed * 12.9 + i * 78.2) * 43758.5; const r1 = a - Math.floor(a);
    const b = Math.sin(seed * 4.1 + i * 12.7) * 24634.6; const r2 = b - Math.floor(b);
    if (r1 > k + 0.15) continue;
    c.beginPath(); c.ellipse(x0 + r1 * w, y0 + h * (0.35 + r2 * 0.7), 18 + r2 * 30, 12 + r1 * 18, r1 * 3, 0, Math.PI * 2);
    c.fillStyle = r2 > 0.5 ? "#5a3e22" : "#6e4c2a"; c.fill();
  }
  c.fillStyle = `rgba(80,55,30,${0.35 * k})`; c.fillRect(x0, y0 + h * 0.62, w, h);
  c.restore();
}

function gambarKambing(c: CanvasRenderingContext2D, W: number, H: number, h: Hewan, look: number) {
  c.clearRect(0, 0, W, H);
  const col = h.warna ?? "#f1e8d6", bel = h.belang ?? "#8a5a32", lp = h.lumpur ?? 0;
  const gy = H - 20, w = h.walk ?? -1, sw = w >= 0 ? Math.sin(w) * 0.38 : 0, bob = w >= 0 ? -Math.abs(Math.cos(w)) * 10 : 0;
  const bx = W * 0.47, by = gy - 300 + bob;
  // kaki (belakang dulu, lalu depan) = batang dengan lutut + kuku hitam
  const kaki = (x: number, a: number, tone: number) => {
    const L = 250; const x1 = x + Math.sin(a) * L * 0.5, y1 = by + 70 + Math.cos(a) * L * 0.5, x2 = x1 + Math.sin(-a * 0.4) * L * 0.5, y2 = Math.min(gy - 18, y1 + L * 0.5);
    c.beginPath(); c.moveTo(x, by + 60); c.lineTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = INK; c.lineWidth = 24; c.lineCap = "round"; c.stroke();
    c.strokeStyle = shade(col, tone); c.lineWidth = 13; c.stroke();
    if (lp > 0.2) { c.strokeStyle = "#5e4024"; c.lineWidth = 13; c.beginPath(); c.moveTo(x1, y1 + 20); c.lineTo(x2, y2); c.stroke(); }
    c.beginPath(); c.ellipse(x2 + 4, y2 + 6, 16, 11, 0, 0, Math.PI * 2); c.fillStyle = "#22201c"; c.fill(); ink(c, 6);
  };
  kaki(bx - 150, -sw, 0.78); kaki(bx + 120, sw, 0.78);
  // badan
  const badan = () => { c.beginPath(); c.ellipse(bx, by, 220, 120, 0, 0, Math.PI * 2); };
  volume(c, col, badan, bx, by, 200, 11);
  c.save(); badan(); c.clip();
  c.fillStyle = bel; c.beginPath(); c.ellipse(bx - 60, by - 50, 90, 60, 0.3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(bx + 110, by + 30, 60, 46, -0.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = 4; for (let k = -180; k < 200; k += 28) { c.beginPath(); c.moveTo(bx + k, by - 90); c.quadraticCurveTo(bx + k + 12, by, bx + k - 4, by + 100); c.stroke(); }
  c.restore();
  lumpurDi(c, badan, lp, 3, bx - 220, by - 120, 440, 240); badan(); ink(c, 11);
  // ekor pendek tegak
  c.beginPath(); c.moveTo(bx - 210, by - 50); c.quadraticCurveTo(bx - 260, by - 120, bx - 232, by - 140); c.quadraticCurveTo(bx - 214, by - 96, bx - 196, by - 70); c.closePath(); c.fillStyle = col; c.fill(); ink(c, 8);
  kaki(bx - 110, sw, 1.0); kaki(bx + 160, -sw, 1.0);
  // leher + kepala
  const hx = bx + 250, hy = by - 150;
  c.beginPath(); c.moveTo(bx + 130, by - 70); c.quadraticCurveTo(bx + 200, by - 150, hx - 40, hy + 10); c.lineTo(hx + 10, hy + 70); c.quadraticCurveTo(bx + 220, by - 20, bx + 170, by + 20); c.closePath();
  c.fillStyle = col; c.fill(); ink(c, 10);
  // tanduk melengkung ke belakang
  for (const o of [0, 16]) { c.beginPath(); c.moveTo(hx - 30 + o, hy - 60); c.quadraticCurveTo(hx - 70 + o, hy - 150, hx - 130 + o, hy - 120); c.lineTo(hx - 118 + o, hy - 104); c.quadraticCurveTo(hx - 70 + o, hy - 126, hx - 10 + o, hy - 54); c.closePath(); c.fillStyle = o ? "#b8a07a" : "#9a8460"; c.fill(); ink(c, 7); }
  // telinga terkulai
  c.beginPath(); c.ellipse(hx - 66, hy - 8, 48, 20, 0.5, 0, Math.PI * 2); c.fillStyle = shade(bel, 1.1); c.fill(); ink(c, 8);
  // kepala lonjong
  const kepala = () => { c.beginPath(); c.moveTo(hx - 50, hy - 50); c.quadraticCurveTo(hx + 10, hy - 90, hx + 70, hy - 30); c.quadraticCurveTo(hx + 120, hy + 30, hx + 96, hy + 60); c.quadraticCurveTo(hx + 50, hy + 84, hx - 10, hy + 50); c.quadraticCurveTo(hx - 70, hy + 10, hx - 50, hy - 50); c.closePath(); };
  volume(c, col, kepala, hx + 20, hy, 90, 10);
  lumpurDi(c, kepala, lp * 0.7, 9, hx - 60, hy - 80, 180, 160); kepala(); ink(c, 10);
  // janggut
  c.beginPath(); c.moveTo(hx + 50, hy + 70); c.lineTo(hx + 40, hy + 130); c.lineTo(hx + 70, hy + 74); c.closePath(); c.fillStyle = shade(col, 0.85); c.fill(); ink(c, 7);
  // mata (pupil kambing mendatar) + mulut
  const ex = hx + 30 + look * 6, ey = hy - 20;
  c.beginPath(); c.ellipse(ex, ey, h.kaget ? 26 : 20, h.kaget ? 26 : 18, 0, 0, Math.PI * 2); c.fillStyle = "#f8f0c8"; c.fill(); ink(c, 6);
  rr(c, ex - 12, ey - 5, 24, 10, 5); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(hx + 104, hy + 40, 6, 0, 7); c.fillStyle = INK; c.fill(); // lubang hidung
  const m = h.mbek ?? 0;
  if (m > 0.1) { c.beginPath(); c.ellipse(hx + 84, hy + 62, 16, 6 + m * 16, 0.3, 0, Math.PI * 2); c.fillStyle = "#4a1810"; c.fill(); ink(c, 6); }
  else { c.beginPath(); c.moveTo(hx + 66, hy + 58); c.quadraticCurveTo(hx + 84, hy + 66, hx + 100, hy + 56); ink(c, 6); }
  // tetesan lumpur
  if (lp > 0.3) for (let i = 0; i < 5; i++) { const x = bx - 160 + i * 80, y = by + 110 + ((i * 37) % 30); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y + 26, x, y + 34); c.quadraticCurveTo(x - 10, y + 26, x, y); c.fillStyle = "#5e4024"; c.fill(); }
}

function gambarAyam(c: CanvasRenderingContext2D, W: number, H: number, h: Hewan, look: number) {
  c.clearRect(0, 0, W, H);
  const col = h.warna ?? "#c8682a", gy = H - 14, w = h.walk ?? -1, sw = w >= 0 ? Math.sin(w) * 0.45 : 0, k = h.kepak ?? 0;
  const bx = W * 0.48, by = gy - 150 - k * 40;
  for (const [x, a] of [[bx - 14, sw], [bx + 22, -sw]] as const) { // kaki kuning
    c.beginPath(); c.moveTo(x, by + 50); c.lineTo(x + Math.sin(a) * 50, Math.min(gy - 6, by + 140 + k * 40)); c.strokeStyle = "#e0a020"; c.lineWidth = 9; c.stroke();
    c.beginPath(); c.moveTo(x + Math.sin(a) * 50 - 18, gy - 4); c.lineTo(x + Math.sin(a) * 50 + 22, gy - 4); c.strokeStyle = "#e0a020"; c.lineWidth = 7; c.stroke();
  }
  // ekor bulu melengkung
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(bx - 60, by - 10); c.quadraticCurveTo(bx - 150 - i * 6, by - 110 + i * 26, bx - 120 + i * 10, by + 10 + i * 12); c.lineWidth = 22 - i * 3; c.strokeStyle = i % 2 ? "#1e3a2a" : "#2a2630"; c.lineCap = "round"; c.stroke(); }
  const badan = () => { c.beginPath(); c.ellipse(bx, by + 10, 86, 66, -0.15, 0, Math.PI * 2); };
  volume(c, col, badan, bx, by, 80, 8);
  // sayap (terangkat saat kepak)
  c.save(); c.translate(bx - 6, by); c.rotate(-k * 1.1);
  c.beginPath(); c.ellipse(-10, 10 - k * 30, 56, 34 + k * 14, -0.3, 0, Math.PI * 2); c.fillStyle = shade(col, 0.75); c.fill(); ink(c, 7);
  c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 3; for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(-40, 10 + j * 8 - k * 30); c.lineTo(30, 4 + j * 10 - k * 30); c.stroke(); }
  c.restore();
  // kepala + jengger + pial + paruh
  const hx = bx + 70, hy = by - 70;
  c.beginPath(); for (let i = 0; i < 3; i++) c.arc(hx - 18 + i * 18, hy - 40, 16, Math.PI, 0); c.closePath(); c.fillStyle = "#e0302a"; c.fill(); ink(c, 6);
  volume(c, shade(col, 1.08), () => { c.beginPath(); c.arc(hx, hy, 42, 0, Math.PI * 2); }, hx, hy, 40, 8);
  c.beginPath(); c.moveTo(hx + 34, hy - 6); c.lineTo(hx + 74, hy + 4); c.lineTo(hx + 34, hy + 16); c.closePath(); c.fillStyle = "#f0b020"; c.fill(); ink(c, 6);
  c.beginPath(); c.ellipse(hx + 30, hy + 34, 10, 16, 0, 0, Math.PI * 2); c.fillStyle = "#e0302a"; c.fill(); ink(c, 5);
  const ex = hx + 10 + look * 4, ey = hy - 8;
  if (h.kaget) { c.beginPath(); c.arc(ex, ey, 14, 0, 7); c.fillStyle = "#fff"; c.fill(); ink(c, 5); c.beginPath(); c.arc(ex, ey, 4, 0, 7); c.fillStyle = INK; c.fill(); }
  else { c.beginPath(); c.arc(ex, ey, 7, 0, 7); c.fillStyle = INK; c.fill(); }
}
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }

const UKURAN = { kambing: [900, 720], ayam: [380, 360] } as const;

/** kartu hewan menghadap kamera; gambar dibalik bila hewan menghadap ke kiri layar */
export const KartuHewan: React.FC<{ h: Hewan; position: Vec3; rotY?: number; tint?: string }> = ({ h, position, rotY = 0, tint = "#ffffff" }) => {
  const camera = useThree((st) => st.camera);
  const [W, H] = UKURAN[h.jenis];
  const { cv, tex, mat, depth } = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    return { cv, tex, mat, depth };
  }, [W, H]);
  const grp = useRef<THREE.Group>(null), flip = useRef<THREE.Mesh>(null), key = useRef("");
  const gambar = () => {
    const toCam = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
    const rel = Math.atan2(Math.sin(rotY - toCam), Math.cos(rotY - toCam));
    const kanan = Math.sin(rel) >= 0 ? 1 : -1; // hewan profil: hadap kanan/kiri layar
    const k = JSON.stringify([h, kanan]);
    if (k !== key.current) { key.current = k; const c = cv.getContext("2d")!; if (h.jenis === "kambing") gambarKambing(c, W, H, h, 0); else gambarAyam(c, W, H, h, 0); tex.needsUpdate = true; }
    if (grp.current) grp.current.rotation.y = toCam;
    if (flip.current) flip.current.scale.x = kanan;
  };
  gambar();
  useFrame(gambar, 0);
  mat.color.set(tint);
  const sc = h.scale ?? 1, Wm = W * PX, Hm = H * PX;
  return (
    <group ref={grp} position={position} scale={sc}>
      <mesh ref={flip} material={mat} customDepthMaterial={depth} position={[0, Hm / 2 - 14 * PX, 0]} castShadow>
        <planeGeometry args={[Wm, Hm]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.04]} scale={[h.jenis === "kambing" ? 1.9 : 0.7, 0.5, 1]}>
        <circleGeometry args={[0.3, 24]} />
        <meshBasicMaterial color="#2a1c10" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  );
};
