/* ================================================================== */
/* UJI GAYA "RETRO GURUN": tokoh & latar ORISINAL dengan gaya ilustrasi */
/* hangat (kantor retro 60-an, cahaya senja dari jendela).              */
/* Komposisi: SheetGayaRetro (lembar pemeran) + UjiGayaRetro (3 shot).  */
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { RetroParams, RetroExpr, drawRetro, retroHead, retroHandCanvas } from "./three/drawRetro";
import { BeanCard, beanCanvasToWorld } from "./three/objectsBean";
import { G, hullOf, outlineMat, useCanvasTex, ToonRes } from "./three/toon";
import { Rig, Cam } from "./cinemaKit";
import { CinePost, LightShaft, Dust } from "./cinePost";
import { Watermark } from "./Watermark";
import { retroMat, yRange, blindsGobo } from "./three/retroMat";

type Vec3 = [number, number, number];
const INK = "#22160f";

/* ------------------------------------------------------------ pemeran (desain orisinal, render gaya drawRetro) */
export const JONI: RetroParams = {
  build: "kurus", shirt: "#2f8f86", lapel: "#f4eee4", tie: "#e0662e", tieStripe: "#f6b070", collar: true, buttons: true,
  hair: "side", hairColor: "#b5562a", expr: "licik", nametag: true, pocket: true, pen: "#3a6ac8", pants: "#3b3a52", pantsFrac: 0.14,
};
export const WATI: RetroParams = {
  build: "pir", shirt: "#e8735c", lapel: "#fbe6d6", collar: true, buttons: true, belt: "#6a2a2a", pants: "#7a3a4a", pantsFrac: 0.22,
  hair: "bob", hairColor: "#2a1a16", expr: "datar", pocket: true,
};
export const HARYO: RetroParams = {
  build: "gendut", shirt: "#8a8a3e", lapel: "#f2e6cc", tie: "#6a2a5a", tieStripe: "#c87ab0", collar: true, buttons: true, belt: "#2a1e14", pants: "#4a3a26", pantsFrac: 0.16,
  hat: "bowler", hatColor: "#5a3a22", hair: "bald", hairColor: "#3a2418", expr: "senang", badge: "#e8c050",
};

const CAST: [string, string, string, RetroParams][] = [
  ["Joni", "DODI · kurus", "Juru hitung muda, rompi hijau toska, dasi oranye bergaris, rambut jahe", JONI],
  ["Bu Wati", "ARA · pir", "Kepala arsip, blus salem, rambut bob hitam, ikat pinggang", WATI],
  ["Pak Haryo", "DODI (berat) · gendut", "Manajer bank, jas zaitun, topi bowler, lencana emas", HARYO],
];
const EXPR: [string, RetroParams, RetroExpr, number?][] = [
  ["Joni licik", JONI, "licik"], ["Joni kaget", JONI, "kaget"], ["Joni meringis", JONI, "meringis"], ["Joni senang", JONI, "senang"],
  ["Wati curiga", WATI, "datar"], ["Wati marah", WATI, "marah"], ["Haryo bangga", HARYO, "nyengir"], ["Haryo takut", HARYO, "takut"],
];
const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
const VIEWS: [string, Partial<RetroParams>][] = [["depan", {}], ["¾ kanan", { turn: 0.5 }], ["¾ kiri", { turn: -0.5, light: -1 }], ["cahaya kiri", { light: -1, expr: "nyengir" }]];

export const SheetGayaRetro: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 70%, #c87058)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 22, left: 40, fontSize: 44, fontWeight: 900 }}>UJI GAYA "RETRO GURUN" v2 · Lembar pemeran orisinal</div>
    <div style={{ position: "absolute", top: 100, left: 20, width: 1150, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={{ width: 360, textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawRetro(c, p)} style={{ width: 360, height: 600 }} />
          <div style={{ fontSize: 34, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#8a2a1a" }}>{v}</div>
          <div style={{ fontSize: 20, opacity: 0.85, height: 56 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 100, left: 1200, fontSize: 30, fontWeight: 800 }}>Joni: arah hadap & sisi cahaya</div>
    <div style={{ position: "absolute", top: 150, left: 1180, width: 1200, display: "flex", justifyContent: "space-around" }}>
      {VIEWS.map(([n, v]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...JONI, ...v })} style={{ width: 270, height: 450 }} />
          <div style={{ fontSize: 24, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 820, left: 40, fontSize: 32, fontWeight: 800 }}>Ekspresi</div>
    <div style={{ position: "absolute", top: 860, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={340} h={340} draw={(c) => retroHead(c, { ...p, expr: e, sweat: e === "takut" || e === "meringis" }, 170, 200, 120)} style={{ width: 230, height: 230 }} />
          <div style={{ fontSize: 22, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

/* tokoh retro di ruang 3D: kartu + benda di tangan */
export const RetroCard: React.FC<{ p: RetroParams; position: Vec3; height: number; card: object }> = ({ p, position, height, card }) => (
  <BeanCard position={position} height={height} params={{}} drawFn={(c) => drawRetro(c, p)} res={2} {...card} />
);
export const RetroInHand: React.FC<{ p: RetroParams; position: Vec3; height: number; cam: Vec3; hand: "L" | "R"; off?: Vec3; rot?: Vec3; flip?: boolean; children: React.ReactNode }> = ({ p, position, height, cam, hand, off = [0, 0, 0], rot = [0, 0, 0], flip = false, children }) => {
  const [cx, cy] = retroHandCanvas(p, hand);
  const h = beanCanvasToWorld(cx, cy, position, height, cam, flip, 0.06);
  const face = Math.atan2(cam[0] - position[0], cam[2] - position[2]);
  return <group position={[h[0] + off[0], h[1] + off[1], h[2] + off[2]]} rotation={[0, face, 0]}><group rotation={rot}>{children}</group></group>;
};

/* ------------------------------------------------------------ tekstur lukis */
export const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const grain = (c: CanvasRenderingContext2D, w: number, h: number, a = 0.06, seed = 3) => {
  const r = rnd(seed);
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  const n = (w * h) / 40;
  for (let i = 0; i < n; i++) {
    const light = r() > 0.5;
    const al = a * r();
    const x0 = Math.floor(r() * w);
    const y0 = Math.floor(r() * h);
    const sw = r() > 0.5 ? 2 : 1;
    const sh = r() > 0.5 ? 2 : 1;
    const cr = light ? 255 : 60, cg = light ? 255 : 30, cb = light ? 255 : 10;
    const inv = 1 - al;
    for (let dy = 0; dy < sh; dy++) {
      const y = y0 + dy;
      if (y >= h) break;
      const row = y * w;
      for (let dx = 0; dx < sw; dx++) {
        const x = x0 + dx;
        if (x >= w) break;
        const p = (row + x) << 2;
        d[p] = d[p] * inv + cr * al;
        d[p + 1] = d[p + 1] * inv + cg * al;
        d[p + 2] = d[p + 2] * inv + cb * al;
      }
    }
  }
  c.putImageData(img, 0, 0);
};
export const sweep = (c: CanvasRenderingContext2D, w: number, h: number, col: string, n = 60, seed = 5) => {
  const r = rnd(seed);
  c.strokeStyle = col;
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.04 + r() * 0.06;
    c.lineWidth = 6 + r() * 18;
    const x = r() * w, y = r() * h;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40, y + (r() - 0.5) * 20, x + 60 + r() * 120, y + (r() - 0.5) * 30); c.stroke();
  }
  c.globalAlpha = 1;
};
export const drawWall = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#f2c99a"); g.addColorStop(1, "#e6a979");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // wallpaper retro: belah ketupat + bintang kecil
  c.strokeStyle = "rgba(190,110,70,0.28)"; c.lineWidth = 3;
  for (let x = -h; x < w + h; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); }
  c.fillStyle = "rgba(255,240,210,0.5)";
  for (let x = 0; x < w; x += 64) for (let y = 32; y < h; y += 64) { c.beginPath(); c.arc(x + 32, y, 4, 0, 7); c.fill(); }
  sweep(c, w, h, "#fff0d8", 80, 7); sweep(c, w, h, "#a8603c", 40, 9);
  // noda & retak
  c.strokeStyle = "rgba(90,50,30,0.35)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(w * 0.82, h * 0.1); c.lineTo(w * 0.84, h * 0.18); c.lineTo(w * 0.83, h * 0.26); c.lineTo(w * 0.86, h * 0.31); c.stroke();
  c.fillStyle = "rgba(140,80,40,0.12)"; c.beginPath(); c.ellipse(w * 0.15, h * 0.08, 60, 26, 0.2, 0, 7); c.fill();
  grain(c, w, h, 0.08, 11);
};
export const drawWainscot = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#2f7d78"; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 48) { c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(x, 0, 4, h); c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(x + 4, 0, 3, h); }
  c.fillStyle = "#c98a3a"; c.fillRect(0, 0, w, 10);
  sweep(c, w, h, "#9fe0d0", 30, 13); grain(c, w, h, 0.1, 15);
  c.fillStyle = "rgba(60,30,10,0.25)"; c.fillRect(w * 0.3, h * 0.75, 70, 18); // goresan kursi
};
export const drawFloor = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const r = rnd(21);
  const ph = 42;
  for (let y = 0; y < h; y += ph) {
    let x = -r() * 200;
    while (x < w) {
      const L = 160 + r() * 220;
      const t = r();
      c.fillStyle = `rgb(${150 + t * 40},${86 + t * 26},${52 + t * 16})`;
      c.fillRect(x, y, L, ph);
      c.strokeStyle = "rgba(70,35,15,0.25)"; c.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + 6, y + 8 + k * 8 + r() * 3); c.bezierCurveTo(x + L * 0.3, y + 6 + k * 8, x + L * 0.6, y + 12 + k * 8, x + L - 6, y + 8 + k * 8); c.stroke(); }
      c.fillStyle = "#5a2e18"; c.fillRect(x + L - 2, y, 3, ph);
      x += L;
    }
    c.fillStyle = "#5a2e18"; c.fillRect(0, y, w, 3);
  }
  sweep(c, w, h, "#ffd0a0", 60, 23); grain(c, w, h, 0.1, 25);
};
export const drawRug = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#b8442e"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#e9b04a"; c.fillRect(18, 18, w - 36, h - 36);
  c.fillStyle = "#2f6f6a"; c.fillRect(34, 34, w - 68, h - 68);
  c.fillStyle = "#e9b04a";
  for (let i = 0; i < 6; i++) { const cx = w * (0.15 + i * 0.14); c.beginPath(); c.moveTo(cx, h * 0.3); c.lineTo(cx + 30, h * 0.5); c.lineTo(cx, h * 0.7); c.lineTo(cx - 30, h * 0.5); c.closePath(); c.fill(); }
  c.fillStyle = "#f3e2c0"; c.beginPath(); c.arc(w / 2, h / 2, 26, 0, 7); c.fill();
  grain(c, w, h, 0.16, 27);
};
export const drawView = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#6c5aa8"); g.addColorStop(0.35, "#e87a8c"); g.addColorStop(0.62, "#ffb36a"); g.addColorStop(0.75, "#ffd890"); g.addColorStop(1, "#e8a060");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // awan tebal bergaya cat
  const cloud = (x: number, y: number, s: number, col: string) => { c.fillStyle = col; [[0, 0, 1], [0.8, -0.2, 0.8], [-0.8, 0.05, 0.75], [1.5, 0.1, 0.55], [-1.4, 0.15, 0.5]].forEach(([dx, dy, k]) => { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, s * k, s * k * 0.55, 0, 0, 7); c.fill(); }); };
  cloud(w * 0.25, h * 0.2, 60, "rgba(255,190,200,0.75)"); cloud(w * 0.7, h * 0.32, 80, "rgba(255,200,170,0.7)"); cloud(w * 0.5, h * 0.12, 40, "rgba(250,170,190,0.6)");
  // matahari
  const sg = c.createRadialGradient(w * 0.62, h * 0.6, 10, w * 0.62, h * 0.6, 200);
  sg.addColorStop(0, "rgba(255,250,220,1)"); sg.addColorStop(0.25, "rgba(255,230,160,0.8)"); sg.addColorStop(1, "rgba(255,200,120,0)");
  c.fillStyle = sg; c.fillRect(0, 0, w, h);
  // mesa jauh
  c.fillStyle = "#c87a78";
  c.beginPath(); c.moveTo(0, h * 0.7); c.lineTo(w * 0.08, h * 0.62); c.lineTo(w * 0.22, h * 0.62); c.lineTo(w * 0.28, h * 0.7); c.lineTo(w * 0.78, h * 0.7); c.lineTo(w * 0.82, h * 0.6); c.lineTo(w * 0.95, h * 0.6); c.lineTo(w, h * 0.66); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  // kota retro (gedung-gedung dengan jendela)
  const r = rnd(31);
  for (let i = 0; i < 14; i++) {
    const bw = 40 + r() * 70, bh = 60 + r() * 220, bx = i * (w / 14) + r() * 20;
    const t = r();
    c.fillStyle = t > 0.5 ? "#d9906e" : "#c77d6a"; c.fillRect(bx, h * 0.78 - bh, bw, bh + h * 0.3);
    c.fillStyle = "rgba(255,230,170,0.85)";
    for (let yy = h * 0.78 - bh + 10; yy < h * 0.8; yy += 18) for (let xx = bx + 6; xx < bx + bw - 8; xx += 14) if (r() > 0.45) c.fillRect(xx, yy, 7, 9);
    c.fillStyle = "rgba(60,30,40,0.25)"; c.fillRect(bx + bw - 10, h * 0.78 - bh, 10, bh + h * 0.3);
  }
  // menara jam dengan papan neon
  c.fillStyle = "#e7b07a"; c.fillRect(w * 0.44, h * 0.3, 70, h * 0.6);
  c.fillStyle = "#ff6a5a"; c.font = "bold 34px Georgia"; c.textAlign = "center";
  "OASIS".split("").forEach((ch, i) => c.fillText(ch, w * 0.44 + 35, h * 0.36 + i * 40));
  // palem & kaktus siluet
  const palm = (x: number, y: number, s: number) => {
    c.strokeStyle = "#5a3048"; c.lineWidth = 6 * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10 * s, y - 80 * s, x + 4 * s, y - 160 * s); c.stroke();
    c.fillStyle = "#5a3048";
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.5; c.beginPath(); c.ellipse(x + 4 * s + Math.cos(a) * 40 * s, y - 160 * s + Math.sin(a) * 18 * s + 10 * s, 46 * s, 9 * s, a, 0, 7); c.fill(); }
  };
  palm(w * 0.12, h, 1.4); palm(w * 0.9, h, 1.2); palm(w * 0.32, h * 0.96, 0.8);
  c.fillStyle = "#6a3a48";
  c.fillRect(w * 0.72, h * 0.84, 18, 120); c.fillRect(w * 0.72 - 24, h * 0.88, 24, 10); c.fillRect(w * 0.72 - 24, h * 0.84, 10, 40); c.fillRect(w * 0.72 + 18, h * 0.9, 22, 10); c.fillRect(w * 0.72 + 30, h * 0.86, 10, 40);
  grain(c, w, h, 0.06, 33);
};
export const label = (txt: string, bg: string, fg: string, font = "bold 64px Georgia", border = "#c9a04a") => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = border; c.lineWidth = Math.max(6, h * 0.07); c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth);
  c.fillStyle = fg; c.font = font; c.textAlign = "center"; c.textBaseline = "middle";
  const lines = txt.split("\n");
  lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * parseInt(font.match(/(\d+)px/)![1]) * 1.15));
  grain(c, w, h, 0.12, 41);
};
export const drawClock = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#f6ead2"; c.fillRect(0, 0, w, h);
  c.fillStyle = INK; c.font = "bold 30px Georgia"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; c.fillText(String(i), w / 2 + Math.cos(a) * w * 0.38, h / 2 + Math.sin(a) * h * 0.38); }
  c.lineCap = "round"; c.strokeStyle = INK;
  c.lineWidth = 8; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + w * 0.2, h / 2 + h * 0.05); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 - w * 0.05, h / 2 - h * 0.32); c.stroke();
  c.strokeStyle = "#d84a2a"; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + w * 0.1, h / 2 + h * 0.3); c.stroke();
};
export const drawCalendar = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#fbf3e2"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#d8573a"; c.fillRect(0, 0, w, h * 0.3);
  c.fillStyle = "#fff"; c.font = "bold 46px Georgia"; c.textAlign = "center"; c.fillText("JULI 1964", w / 2, h * 0.2);
  c.fillStyle = "#5a3a2a"; c.font = "22px Georgia";
  for (let i = 0; i < 31; i++) { const x = 30 + (i % 7) * ((w - 60) / 7), y = h * 0.38 + Math.floor(i / 7) * 50; c.fillText(String(i + 1), x + 20, y + 20); if (i === 12) { c.strokeStyle = "#d8573a"; c.lineWidth = 4; c.beginPath(); c.arc(x + 20, y + 13, 22, 0, 7); c.stroke(); } }
  grain(c, w, h, 0.1, 43);
};
export const drawPaper = (seed: number) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#f8f0dc"; c.fillRect(0, 0, w, h);
  const r = rnd(seed);
  c.fillStyle = "#3a4a7a"; c.font = "bold 22px monospace";
  for (let y = 40; y < h - 20; y += 30) { c.fillText(String(Math.floor(r() * 90000 + 10000)), 20, y); c.fillStyle = "rgba(90,70,60,0.5)"; c.fillRect(110, y - 10, w * 0.5 * r() + 40, 4); c.fillStyle = "#3a4a7a"; }
  c.fillStyle = "rgba(160,100,40,0.15)"; c.beginPath(); c.arc(w * 0.75, h * 0.7, 40, 0, 7); c.fill();
};
export const drawCert = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#3a2a1a"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#f4e6c4"; c.fillRect(24, 24, w - 48, h - 48);
  c.fillStyle = "#8a3a1a"; c.font = "bold 40px Georgia"; c.textAlign = "center"; c.fillText("PIAGAM", w / 2, 100);
  c.font = "italic 24px Georgia"; c.fillStyle = "#5a3a2a"; c.fillText("Hitungan Paling Rapi", w / 2, 150); c.fillText("Tahun 1963", w / 2, 185);
  c.fillStyle = "#d8a030"; c.beginPath(); c.arc(w / 2, h - 90, 34, 0, 7); c.fill();
  c.fillStyle = "#c83a2a"; c.fillRect(w / 2 - 20, h - 70, 12, 50); c.fillRect(w / 2 + 8, h - 70, 12, 50);
};
export const drawBoard = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#a87444"; c.fillRect(0, 0, w, h);
  grain(c, w, h, 0.3, 51);
  const r = rnd(53);
  const cols = ["#fff3a8", "#ffd0d8", "#cfe8ff", "#f8f0dc"];
  const pts: [number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const x = 30 + r() * (w - 150), y = 30 + r() * (h - 150);
    c.save(); c.translate(x + 50, y + 50); c.rotate((r() - 0.5) * 0.3);
    c.fillStyle = cols[i % 4]; c.fillRect(-50, -50, 100 + r() * 40, 90 + r() * 30);
    c.fillStyle = "#3a3a5a"; c.font = "bold 26px monospace"; c.fillText(String(Math.floor(r() * 99)), -36, -6);
    c.fillStyle = "rgba(60,60,90,0.5)"; c.fillRect(-36, 10, 60, 4); c.fillRect(-36, 22, 40, 4);
    c.restore();
    c.fillStyle = "#d83a2a"; c.beginPath(); c.arc(x + 50, y + 8, 7, 0, 7); c.fill();
    pts.push([x + 50, y + 8]);
  }
  c.strokeStyle = "#c8282a"; c.lineWidth = 3; c.beginPath(); pts.slice(0, 5).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
};
const drawCabinetLabel = (t: string) => label(t, "#f4ead0", "#3a2a1a", "bold 40px monospace", "#b08a3a");

/* ------------------------------------------------------------ primitif bergaris tepi */
export const stdMat = (c: string, rough = 0.85, metal = 0, emi = "#000000", ei = 0) => retroMat({ color: c, rough, metal, emissive: emi, ei });
const OK = 1.7; // pengali tebal garis tepi (garis tinta tebal seperti referensi)
type PP = { g: THREE.BufferGeometry; c?: string; m?: THREE.Material; o?: number | false; position?: Vec3; rotation?: Vec3; scale?: Vec3; cast?: boolean };
export const P: React.FC<PP & { children?: React.ReactNode }> = ({ g, c = "#ccc", m, o = 2.5, position, rotation, scale, cast = true, children }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh geometry={g} material={m ?? (() => { const [y0, y1] = yRange(g); return retroMat({ color: c, y0, y1 }); })()} castShadow={cast} receiveShadow />
    {o ? <mesh geometry={hullOf(g)} material={outlineMat(o * OK, INK)} /> : null}
    {children}
  </group>
);
export const Box: React.FC<{ s: Vec3; c?: string; m?: THREE.Material; o?: number | false; p?: Vec3; r?: Vec3; cast?: boolean }> = ({ s, c, m, o, p, r, cast }) => (
  <P g={G.box(s[0], s[1], s[2])} c={c} m={m} o={o} position={p} rotation={r} cast={cast} />
);
/** bidang bertekstur kanvas (satu sisi menghadap +Z lokal) */
export const Tex: React.FC<{ w: number; h: number; px?: number; k: string; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void; p?: Vec3; r?: Vec3; basic?: boolean; rep?: [number, number]; o?: number | false; rough?: number }> = ({
  w, h, px = 512, k, draw, p, r, basic = false, rep, o = false, rough = 0.9,
}) => {
  const tw = px, th = Math.max(8, Math.round((px * h) / w));
  const tex = useCanvasTex(tw, th, k, draw);
  if (rep) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep[0], rep[1]); }
  const mat = useMemo(() => (basic ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : retroMat({ map: tex, rough, y0: -h / 2, y1: h / 2, grad: h > 2 ? 0.3 : undefined })), [tex, basic, rough, h]);
  const g = G.box(w, h, 0.01);
  return (
    <group position={p} rotation={r}>
      <mesh geometry={g} material={mat} receiveShadow castShadow={!basic} />
      {o ? <mesh geometry={hullOf(g)} material={outlineMat(o * OK, INK)} /> : null}
    </group>
  );
};

/* ------------------------------------------------------------ properti */
export const WOOD = "#8a4e2a", WOOD_D = "#5e321a", BRASS = "#d8a640";
export const Desk: React.FC<{ p: Vec3; name?: string }> = ({ p, name = "AKUNTANSI" }) => (
  <group position={p}>
    <Box s={[1.9, 0.06, 0.85]} c="#9a5a30" p={[0, 0.78, 0]} />
    <Box s={[0.62, 0.74, 0.8]} c={WOOD} p={[-0.6, 0.38, 0]} />
    <Box s={[0.62, 0.74, 0.8]} c={WOOD} p={[0.6, 0.38, 0]} />
    <Box s={[0.6, 0.5, 0.04]} c={WOOD_D} p={[0, 0.5, 0.38]} />
    {/* laci + gagang kuningan di sisi depan (menghadap kamera) */}
    {[-0.6, 0.6].map((x) => [0.62, 0.38, 0.14].map((y) => (
      <group key={`${x}${y}`}>
        <Box s={[0.54, 0.2, 0.02]} c="#a0643a" p={[x, y, 0.41]} o={1.5} />
        <Box s={[0.14, 0.03, 0.03]} m={stdMat(BRASS, 0.35, 0.7)} p={[x, y + 0.02, 0.43]} o={1.2} />
      </group>
    )))}
    <Tex w={0.6} h={0.1} k="papan-akuntansi" draw={label(name, "#3a2a1a", "#f0d080", name.length > 10 ? "bold 40px Georgia" : "bold 56px Georgia")} p={[0, 0.88, 0.32]} r={[-0.25, 0, 0]} o={1.5} />
  </group>
);
export const DeskLamp: React.FC<{ p: Vec3; on: number }> = ({ p, on }) => (
  <group position={p}>
    <P g={G.cyl(0.09, 0.11, 0.03, 20)} m={stdMat(BRASS, 0.3, 0.8)} position={[0, 0.015, 0]} />
    <P g={G.cyl(0.012, 0.012, 0.36, 8)} m={stdMat(BRASS, 0.3, 0.8)} position={[0, 0.2, 0]} />
    <P g={G.cyl(0.07, 0.2, 0.14, 24, true)} m={retroMat({ color: "#1f7a4a", rough: 0.4, side: THREE.DoubleSide, y0: -0.07, y1: 0.07 })} position={[0.02, 0.4, 0.04]} rotation={[0.35, 0, 0]} />
    <mesh position={[0.02, 0.36, 0.06]}><sphereGeometry args={[0.04, 12, 10]} /><meshBasicMaterial color="#fff2c0" toneMapped={false} /></mesh>
    <pointLight position={[0.02, 0.3, 0.1]} intensity={on} distance={3} decay={1.6} color="#ffcf80" />
  </group>
);
export const AddingMachine: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.36, 0.1, 0.3]} c="#d9cdb0" p={[0, 0.05, 0]} />
    <Box s={[0.3, 0.06, 0.16]} c="#c8b890" p={[0, 0.12, -0.06]} r={[-0.3, 0, 0]} />
    {Array.from({ length: 12 }, (_, i) => <P key={i} g={G.cyl(0.016, 0.016, 0.02, 10)} c={i % 4 === 3 ? "#d84a2a" : "#3a3a40"} o={1} position={[-0.12 + (i % 4) * 0.08, 0.11, 0.02 + Math.floor(i / 4) * 0.045]} />)}
    <Box s={[0.08, 0.2, 0.004]} c="#f8f2e0" p={[0, 0.2, -0.13]} r={[-0.2, 0, 0]} o={1} />
    <P g={G.cyl(0.02, 0.02, 0.12, 8)} c="#2a2a30" o={1} position={[0.22, 0.12, 0]} rotation={[0, 0, -0.8]} />
  </group>
);
export const PaperStack: React.FC<{ p: Vec3; n?: number; r?: number }> = ({ p, n = 6, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    {Array.from({ length: n }, (_, i) => <Box key={i} s={[0.24, 0.008, 0.32]} c={i % 3 ? "#f6eedb" : "#e8dcc0"} o={1} p={[Math.sin(i * 3.1) * 0.02, 0.004 + i * 0.009, Math.cos(i * 2.3) * 0.015]} r={[0, Math.sin(i) * 0.12, 0]} />)}
    <Box s={[0.26, 0.02, 0.34]} c="#c8803a" p={[0, n * 0.009 + 0.01, 0]} r={[0, 0.08, 0]} o={1.2} />
  </group>
);
export const Phone: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.2, 0.08, 0.2]} c="#c83a32" p={[0, 0.04, 0]} />
    <P g={G.cyl(0.06, 0.06, 0.012, 18)} c="#f0e6d0" o={1} position={[0, 0.085, 0.02]} rotation={[-0.35, 0, 0]} />
    <P g={G.cap(0.025, 0.2, 8)} c="#c83a32" position={[0, 0.12, -0.05]} rotation={[0, 0, Math.PI / 2]} />
  </group>
);
export const Mug: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(0.04, 0.036, 0.1, 16)} c="#f0e2c0" position={[0, 0.05, 0]} />
    <P g={G.tor(0.028, 0.008, 6, 14)} c="#f0e2c0" o={1} position={[0.045, 0.05, 0]} />
    <mesh position={[0, 0.098, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.035, 16]} /><meshStandardMaterial color="#4a2a14" /></mesh>
  </group>
);
export const Cabinet: React.FC<{ p: Vec3; r?: number; labels: string[] }> = ({ p, r = 0, labels }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.5, 1.32, 0.6]} c="#7f8f7a" p={[0, 0.66, 0]} />
    {labels.map((t, i) => (
      <group key={t}>
        <Box s={[0.44, 0.28, 0.02]} c="#93a38c" p={[0, 1.12 - i * 0.31, 0.31]} o={1.4} />
        <Tex w={0.12} h={0.05} k={`lab-${t}`} draw={drawCabinetLabel(t)} p={[0, 1.18 - i * 0.31, 0.325]} />
        <Box s={[0.16, 0.025, 0.03]} m={stdMat(BRASS, 0.3, 0.7)} p={[0, 1.1 - i * 0.31, 0.335]} o={1} />
      </group>
    ))}
    <PaperStack p={[0.02, 1.32, 0]} n={4} r={0.4} />
  </group>
);
export const Plant: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={[s, s, s]}>
    <P g={G.cyl(0.16, 0.12, 0.3, 18)} c="#c86a3a" position={[0, 0.15, 0]} />
    <Box s={[0.34, 0.03, 0.34]} c="#d87a48" p={[0, 0.3, 0]} o={1.4} />
    {[0, 1.3, 2.5, 3.8, 5.1].map((a, i) => (
      <P key={i} g={G.sph(0.13, 12, 8)} c={i % 2 ? "#3f8a4a" : "#2f7a42"} o={1.5} position={[Math.cos(a) * 0.12, 0.55 + (i % 3) * 0.12, Math.sin(a) * 0.12]} scale={[1, 0.35, 0.7]} rotation={[0.3, a, 0.5]} />
    ))}
  </group>
);
export const Cactus: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(0.05, 0.04, 0.07, 12)} c="#d07040" o={1.2} position={[0, 0.035, 0]} />
    <P g={G.cap(0.03, 0.1, 10)} c="#4f9a5a" o={1.2} position={[0, 0.14, 0]} />
    <P g={G.cap(0.015, 0.04, 8)} c="#4f9a5a" o={1} position={[0.035, 0.15, 0]} rotation={[0, 0, -0.6]} />
    <mesh position={[0, 0.215, 0]}><sphereGeometry args={[0.012, 8, 6]} /><meshStandardMaterial color="#ff6a8a" /></mesh>
  </group>
);
export const WaterCooler: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[0.34, 0.95, 0.34]} c="#e8e0cc" p={[0, 0.475, 0]} />
    <Box s={[0.1, 0.06, 0.06]} c="#3a6ab0" p={[0, 0.78, 0.19]} o={1.2} />
    <mesh position={[0, 1.18, 0]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.42, 20]} /><meshPhysicalMaterial color="#9fd0f0" roughness={0.1} transmission={0.4} transparent opacity={0.75} /></mesh>
    <mesh position={[0, 1.18, 0]}><cylinderGeometry args={[0.152, 0.152, 0.42, 20]} /><primitive object={outlineMat(1.5, INK)} attach="material" /></mesh>
  </group>
);
export const CoatRack: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(0.18, 0.2, 0.04, 16)} c={WOOD_D} position={[0, 0.02, 0]} />
    <P g={G.cyl(0.025, 0.025, 1.75, 8)} c={WOOD_D} position={[0, 0.9, 0]} />
    {[0, 2.1, 4.2].map((a) => <P key={a} g={G.cap(0.015, 0.14, 6)} c={WOOD_D} o={1.2} position={[Math.cos(a) * 0.08, 1.7, Math.sin(a) * 0.08]} rotation={[Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]} />)}
    <P g={G.cyl(0.11, 0.11, 0.12, 18)} c="#c8a86a" position={[0.1, 1.82, 0]} rotation={[0, 0, -0.2]} />
    <P g={G.cyl(0.18, 0.18, 0.015, 20)} c="#c8a86a" position={[0.09, 1.77, 0]} rotation={[0, 0, -0.2]} />
    <P g={G.cap(0.12, 0.6, 10)} c="#c46a3a" position={[-0.08, 1.3, 0.04]} rotation={[0.08, 0, 0.12]} />
  </group>
);
export const Chair: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.5, 0.08, 0.5]} c="#2f6f6a" p={[0, 0.48, 0]} />
    <Box s={[0.5, 0.55, 0.08]} c="#2f6f6a" p={[0, 0.8, -0.22]} />
    <P g={G.cyl(0.03, 0.03, 0.44, 8)} m={stdMat("#888", 0.3, 0.8)} position={[0, 0.24, 0]} />
    {[0, 1.25, 2.5, 3.77, 5.02].map((a) => <Box key={a} s={[0.3, 0.025, 0.04]} m={stdMat("#777", 0.3, 0.8)} p={[Math.cos(a) * 0.14, 0.03, Math.sin(a) * 0.14]} r={[0, -a, 0]} o={1} />)}
  </group>
);
export const PendantLamp: React.FC<{ p: Vec3; on: number }> = ({ p, on }) => (
  <group position={p}>
    <P g={G.cyl(0.004, 0.004, 0.6, 4)} c="#222" o={false} position={[0, 0.3, 0]} />
    <P g={G.dome(0.26, Math.PI / 2.2, 24)} c="#e08a3a" position={[0, 0, 0]} />
    <mesh position={[0, -0.04, 0]}><sphereGeometry args={[0.07, 12, 10]} /><meshBasicMaterial color="#fff0c8" toneMapped={false} /></mesh>
    <pointLight position={[0, -0.12, 0]} intensity={on} distance={6} decay={1.4} color="#ffc070" />
  </group>
);
export const Blinds: React.FC<{ x0: number; x1: number; yTop: number; n: number; z: number }> = ({ x0, x1, yTop, n, z }) => (
  <group>
    {Array.from({ length: n }, (_, i) => <Box key={i} s={[x1 - x0 + 0.1, 0.012, 0.06]} c="#efe2c4" p={[(x0 + x1) / 2, yTop - i * 0.06, z]} r={[0.6, 0, 0]} o={1} />)}
    <Box s={[x1 - x0 + 0.16, 0.06, 0.08]} c="#c8a870" p={[(x0 + x1) / 2, yTop + 0.05, z]} o={1.4} />
    <P g={G.cyl(0.004, 0.004, 0.9, 4)} c="#e8dcc0" o={false} position={[x1 - 0.1, yTop - n * 0.06 - 0.4, z + 0.04]} />
  </group>
);

/* ------------------------------------------------------------ ruangan */
const ROOM = { x0: -3, x1: 3, zb: -3, zf: 4, h: 3.2 };
const WIN = { x0: -1.7, x1: 1.3, y0: 0.95, y1: 2.75 };
const Room: React.FC = () => {
  const { x0, x1, zb, h } = ROOM;
  const wd = (k: string) => k;
  return (
    <group>
      {/* lantai + karpet */}
      <Tex w={8} h={9} px={1024} k={wd("lantai")} draw={drawFloor} p={[0, 0, 0.5]} r={[-Math.PI / 2, 0, 0]} rep={[2, 2]} />
      <Tex w={2.6} h={1.7} px={512} k="karpet" draw={drawRug} p={[0.1, 0.008, 0.6]} r={[-Math.PI / 2, 0, 0]} o={1.5} />
      {/* dinding belakang dengan lubang jendela */}
      <Tex w={x1 - x0} h={h - WIN.y1} px={1024} k="dind-atas" draw={drawWall} p={[0, (h + WIN.y1) / 2, zb]} />
      <Tex w={WIN.x0 - x0} h={WIN.y1} px={512} k="dind-kiri" draw={drawWall} p={[(x0 + WIN.x0) / 2, WIN.y1 / 2, zb]} />
      <Tex w={x1 - WIN.x1} h={WIN.y1} px={512} k="dind-kanan" draw={drawWall} p={[(x1 + WIN.x1) / 2, WIN.y1 / 2, zb]} />
      <Tex w={WIN.x1 - WIN.x0} h={WIN.y0} px={512} k="dind-bawah" draw={drawWall} p={[(WIN.x0 + WIN.x1) / 2, WIN.y0 / 2, zb]} />
      <Tex w={x1 - x0} h={0.9} px={1024} k="lis-bel" draw={drawWainscot} p={[0, 0.45, zb + 0.02]} />
      {/* bingkai & kisi jendela */}
      <Box s={[WIN.x1 - WIN.x0 + 0.16, 0.1, 0.22]} c="#c8a870" p={[(WIN.x0 + WIN.x1) / 2, WIN.y0 - 0.02, zb + 0.06]} />
      <Box s={[WIN.x1 - WIN.x0 + 0.16, 0.08, 0.14]} c="#c8a870" p={[(WIN.x0 + WIN.x1) / 2, WIN.y1, zb]} />
      {[WIN.x0, (WIN.x0 + WIN.x1) / 2, WIN.x1].map((x) => <Box key={x} s={[0.07, WIN.y1 - WIN.y0, 0.12]} c="#c8a870" p={[x, (WIN.y0 + WIN.y1) / 2, zb]} />)}
      <Box s={[WIN.x1 - WIN.x0, 0.05, 0.08]} c="#c8a870" p={[(WIN.x0 + WIN.x1) / 2, 1.95, zb]} />
      <Blinds x0={WIN.x0} x1={WIN.x1} yTop={WIN.y1 - 0.08} n={7} z={zb + 0.12} />
      {/* pemandangan senja di luar jendela */}
      <Tex w={9} h={5.4} px={1024} k="pemandangan" draw={drawView} p={[-0.2, 1.9, zb - 3.2]} basic />
      {/* dinding kiri & kanan */}
      <Tex w={ROOM.zf - zb} h={h} px={1024} k="dind-L" draw={drawWall} p={[x0, h / 2, (zb + ROOM.zf) / 2]} r={[0, Math.PI / 2, 0]} />
      <Tex w={ROOM.zf - zb} h={0.9} px={1024} k="lis-L" draw={drawWainscot} p={[x0 + 0.02, 0.45, (zb + ROOM.zf) / 2]} r={[0, Math.PI / 2, 0]} />
      <Tex w={ROOM.zf - zb} h={h} px={1024} k="dind-R" draw={drawWall} p={[x1, h / 2, (zb + ROOM.zf) / 2]} r={[0, -Math.PI / 2, 0]} />
      <Tex w={ROOM.zf - zb} h={0.9} px={1024} k="lis-R" draw={drawWainscot} p={[x1 - 0.02, 0.45, (zb + ROOM.zf) / 2]} r={[0, -Math.PI / 2, 0]} />
      {/* plafon (tidak memberi bayangan) */}
      <mesh position={[0, h, 0.5]} rotation={[Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[8, 9]} /><primitive object={retroMat({ color: "#f0d6b0", y0: -4.5, y1: 4.5, grad: 0.35 })} attach="material" /></mesh>
      {/* dekorasi dinding belakang */}
      <group position={[2.15, 2.15, zb + 0.03]}>
        <P g={G.cyl(0.26, 0.26, 0.05, 32)} c="#c88a3a" rotation={[Math.PI / 2, 0, 0]} />
        <Tex w={0.4} h={0.4} k="jam" draw={drawClock} p={[0, 0, 0.03]} />
      </group>
      <Tex w={0.5} h={0.66} k="kalender" draw={drawCalendar} p={[2.2, 1.35, zb + 0.03]} o={1.5} />
      <Tex w={0.56} h={0.72} k="piagam" draw={drawCert} p={[-2.35, 1.85, zb + 0.03]} o={2} />
      <Tex w={0.9} h={0.2} k="papan-arsip" draw={label("ARSIP & KAS", "#2f6f6a", "#f6dc8a", "bold 70px Georgia")} p={[-2.3, 2.75, zb + 0.03]} o={2} />
      {/* dinding kiri: pintu kaca buram + papan gabus */}
      <group position={[x0 + 0.03, 0, 1.4]} rotation={[0, Math.PI / 2, 0]}>
        <Box s={[1.0, 2.2, 0.05]} c="#7a4628" p={[0, 1.1, 0]} />
        <Tex w={0.72} h={0.9} k="kaca-pintu" draw={label("RUANG\nARSIP 7", "#cfe6e0", "#2a4a48", "bold 64px Georgia", "#a8c8c0")} p={[0, 1.55, 0.03]} />
        <P g={G.sph(0.04, 12, 8)} m={stdMat(BRASS, 0.3, 0.8)} position={[0.38, 1.05, 0.06]} />
      </group>
      <Tex w={1.3} h={0.9} k="papan-gabus" draw={drawBoard} p={[x0 + 0.03, 1.7, -1.2]} r={[0, Math.PI / 2, 0]} o={2.5} />
      {/* dinding kanan: rak arsip map */}
      <group position={[x1 - 0.2, 0, -0.6]} rotation={[0, -Math.PI / 2, 0]}>
        {[0.6, 1.1, 1.6].map((y) => (
          <group key={y}>
            <Box s={[1.4, 0.04, 0.36]} c={WOOD} p={[0, y, 0]} />
            {Array.from({ length: 11 }, (_, i) => <Box key={i} s={[0.07, 0.34, 0.28]} c={["#c84a2a", "#2f6f9a", "#e0a030", "#3f8a4a", "#8a4a8a"][(i + y * 10) % 5]} p={[-0.6 + i * 0.1 + (i > 6 ? 0.08 : 0), y + 0.19, 0]} r={[0, 0, i === 7 ? 0.3 : 0]} o={1.2} />)}
          </group>
        ))}
        <Box s={[0.04, 1.8, 0.36]} c={WOOD_D} p={[-0.72, 0.9, 0]} />
        <Box s={[0.04, 1.8, 0.36]} c={WOOD_D} p={[0.72, 0.9, 0]} />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------ adegan uji */
type ShotDef = { cam: Cam; dof?: Vec3; word: string };
const SHOTS: ShotDef[] = [
  // lebar: kamera rendah, jendela senja di belakang, Wati di latar depan kiri
  { cam: { pos: [-0.3, 1.5, 4.3], look: [0.35, 1.22, -1.4], fov: 56, roll: 0 }, word: "ANGKA" },
  // medium sudut rendah: Joni di balik meja, lampu meja di latar depan
  { cam: { pos: [1.05, 1.0, 0.85], look: [0.42, 1.45, -1.15], fov: 46, roll: 0 }, dof: [0.3, 1.5, -1.15], word: "ACAK?" },
  // close-up: wajah Joni + kaca pembesar
  { cam: { pos: [0.15, 1.62, 0.75], look: [0.3, 1.5, -1.15], fov: 36, roll: 0 }, word: "MUSTAHIL" },
];
const KEY_DIR: Vec3 = [-9, 7, -14]; // matahari senja rendah dari jendela kiri-belakang

export const Sub: React.FC<{ w: string }> = ({ w }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", fontFamily: "Inter, Arial Black, sans-serif", fontWeight: 900, fontSize: 96, color: "#fff", WebkitTextStroke: "6px #2a1a10", paintOrder: "stroke", textShadow: "0 6px 0 rgba(40,20,10,0.6)" }}>{w}</div>
);
export const Paper: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: 0.22 }}>
    <svg width="100%" height="100%">
      <filter id="kertas"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" /><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.4  0 0 0 0 0.3  0 0 0 1.2 -0.2" /></filter>
      <rect width="100%" height="100%" filter="url(#kertas)" />
    </svg>
  </AbsoluteFill>
);

export type InteriorProps = { cam?: Cam; dof?: Vec3; word?: string | null; joni?: Partial<RetroParams>; wati?: Partial<RetroParams>; haryo?: Partial<RetroParams>; overlay?: boolean; shaft?: boolean; t?: number };
export const UjiGayaRetro: React.FC<InteriorProps> = (props) => {
  const frame = props.t ?? useCurrentFrame();
  const { width, height } = useVideoConfig();
  const S = SHOTS[Math.min(frame, SHOTS.length - 1)];
  const cam = props.cam ?? S.cam;
  const dofAt = props.cam ? props.dof : S.dof;
  const overlay = props.overlay ?? true;
  const focus: Vec3 = [0, 0, -0.8];
  const target = useMemo(() => new THREE.Object3D(), []);
  const gobo = useMemo(() => blindsGobo(), []);
  const goboTarget = useMemo(() => new THREE.Object3D(), []);
  const ls = 1; // lampu utama dari kiri layar → rim di kiri
  const card = { tint: "#fff0e4", shade: "#e6cfd2", rim: "#ffc890", lightSide: -ls, realShadow: true };
  const joni: RetroParams = { ...JONI, light: -1, expr: frame === 2 ? "licik" : "nyengir", armR: [60, 60], armL: [-10, -20], look: frame === 2 ? 0.4 : 0, ...props.joni };
  const wati: RetroParams = { ...WATI, light: -1, expr: "datar", turn: 0.45, armL: [-40, -70], look: 0.6, ...props.wati };
  const haryo: RetroParams = { ...HARYO, light: -1, turn: -0.3, armR: [-30, -90], ...props.haryo };
  const JP: Vec3 = [0.3, 0, -1.15];
  const WP: Vec3 = [-0.42, 0, 1.9];
  const HP: Vec3 = [1.3, 0, -2.15];
  return (
    <AbsoluteFill style={{ background: "#f0b080" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.05, far: 200, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffd6b0", "#7a4a5a", 1.15]} />
        <ambientLight intensity={0.25} color="#ffc8a8" />
        <primitive object={target} position={focus} />
        <directionalLight target={target} position={[focus[0] + KEY_DIR[0], focus[1] + KEY_DIR[1], focus[2] + KEY_DIR[2]]} intensity={2.6} color="#ffac6a"
          castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0006} shadow-radius={5} />
        {/* pola cahaya kerai: lampu sorot bertekstur menembus lubang jendela */}
        <primitive object={goboTarget} position={[0.9, 0.2, -0.6]} />
        <spotLight map={gobo} castShadow position={[-2.2, 6.2, -7.4]} target={goboTarget} angle={0.3} penumbra={0.2} intensity={32} distance={0} decay={0} color="#ffc488"
          shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0006} />
        <Room />
        <PendantLamp p={[0.3, 2.6, -0.4]} on={2.2} />
        <Desk p={[0.25, 0, -0.65]} />
        <Chair p={[0.35, 0, -1.55]} r={0.2} />
        <DeskLamp p={[-0.45, 0.81, -0.75]} on={1.6} />
        <AddingMachine p={[0.35, 0.81, -0.55]} r={-0.15} />
        <PaperStack p={[0.85, 0.81, -0.7]} r={0.2} n={9} />
        <PaperStack p={[-0.15, 0.81, -0.5]} r={-0.5} n={3} />
        <Phone p={[1.0, 0.81, -0.35]} r={-0.5} />
        <Mug p={[-0.25, 0.81, -0.85]} />
        <Cactus p={[-0.62, 0.81, -0.45]} />
        <Cabinet p={[-2.55, 0, -2.4]} r={0.25} labels={["A–F", "G–M", "N–Z", "1964"]} />
        <Cabinet p={[-1.95, 0, -2.6]} r={0.1} labels={["KAS", "CEK", "BON", "LAIN"]} />
        <Plant p={[1.85, 0, -2.6]} s={1.6} />
        <WaterCooler p={[2.55, 0, -1.9]} />
        <CoatRack p={[-2.5, 0, 0.3]} />
        <Plant p={[-2.4, 0, 2.2]} s={1.2} />
        {/* tokoh */}
        <RetroCard p={joni} position={JP} height={2.05} card={card} />
        <RetroInHand p={joni} position={JP} height={2.05} cam={cam.pos} hand="R" off={[0, 0.02, 0.02]}>
          <group rotation={[0, 0, 0.5]}>
            <P g={G.tor(0.075, 0.012, 8, 28)} m={stdMat(BRASS, 0.3, 0.8)} o={1.5} position={[0, 0.11, 0]} />
            <mesh position={[0, 0.11, 0]}><circleGeometry args={[0.075, 24]} /><meshPhysicalMaterial color="#e8f6ff" transparent opacity={0.3} roughness={0} /></mesh>
            <P g={G.cyl(0.013, 0.016, 0.12, 8)} c="#4a2a8a" o={1.2} position={[0, -0.02, 0]} />
          </group>
        </RetroInHand>
        <RetroCard p={wati} position={WP} height={1.75} card={card} />
        <RetroInHand p={wati} position={WP} height={1.75} cam={cam.pos} hand="L" off={[0, -0.02, 0.03]}>
          <Box s={[0.26, 0.34, 0.02]} c="#d8903a" o={1.5} r={[0, 0, 0.2]} />
        </RetroInHand>
        <RetroCard p={haryo} position={HP} height={1.75} card={card} />
        <RetroInHand p={haryo} position={HP} height={1.75} cam={cam.pos} hand="R" off={[0, 0, 0.03]}>
          <P g={G.cyl(0.04, 0.034, 0.08, 14)} c="#f6f2ea" o={1.2} />
        </RetroInHand>
        {/* atmosfer: sorot cahaya jendela + debu */}
        {(props.shaft ?? frame === 0) && <LightShaft from={[-1.4, 2.6, -3.0]} to={[0.3, 0.0, -0.4]} r0={0.7} r1={1.4} color="#ffcf98" strength={0.32} />}
        <Dust center={[-0.5, 1.7, -2.4]} size={[2.4, 1.8, 1.0]} n={220} frame={frame} color="#fff0d0" />
        <CinePost look={{ exposure: 1.05, env: 0.25, ao: 1.6, aoRadius: 0.6, bloom: 0.55, dof: dofAt ? { focus: dofAt, range: 1.2, blur: 2.2 } : undefined }} />
      </ThreeCanvas>
      {/* grading hangat + vignette + tekstur kertas */}
      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 30% 35%, rgba(255,190,120,0.16), rgba(90,30,60,0.28))", mixBlendMode: "soft-light" }} />
      <Paper />
      {props.word !== null && <Sub w={props.word ?? S.word} />}
      {overlay && <Watermark />}
    </AbsoluteFill>
  );
};
