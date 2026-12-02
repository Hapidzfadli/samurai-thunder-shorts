/* ================================================================== */
/* UJI BANGUNAN "RETRO GURUN": eksterior kota gurun senja (orisinal).   */
/* Gedung Kas Senja (menara 6 lantai), Kedai Oasis, jalan, palem, mobil. */
/* Semua mesh retroMat (gradasi, bayangan cel lavender, kilap tepi).    */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { G, ToonRes } from "./three/toon";
import { Rig, Cam } from "./cinemaKit";
import { CinePost, Dust } from "./cinePost";
import { Watermark } from "./Watermark";
import { retroMat } from "./three/retroMat";
import { P, Box, Tex, RetroCard, grain, sweep, rnd, label, JONI, WATI, HARYO } from "./UjiGayaRetro";

type Vec3 = [number, number, number];

/* ------------------------------------------------------------ tekstur lukis */
const drawSky = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#4a4a9a"); g.addColorStop(0.3, "#9a6ab0"); g.addColorStop(0.5, "#f08a8a"); g.addColorStop(0.62, "#ffb070"); g.addColorStop(0.7, "#ffd890"); g.addColorStop(1, "#ffe8b0");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const cloud = (x: number, y: number, s: number, col: string) => { c.fillStyle = col; [[0, 0, 1], [0.9, -0.15, 0.8], [-0.9, 0.05, 0.75], [1.7, 0.1, 0.55], [-1.6, 0.15, 0.5]].forEach(([dx, dy, k]) => { c.beginPath(); c.ellipse(x + dx * s, y + dy * s, s * k, s * k * 0.5, 0, 0, 7); c.fill(); }); c.fillStyle = "rgba(255,240,220,0.35)"; c.beginPath(); c.ellipse(x - s * 0.2, y - s * 0.25, s * 1.2, s * 0.18, 0, 0, 7); c.fill(); };
  cloud(w * 0.2, h * 0.28, 90, "rgba(255,170,190,0.8)"); cloud(w * 0.72, h * 0.2, 120, "rgba(240,150,190,0.75)"); cloud(w * 0.5, h * 0.42, 70, "rgba(255,190,170,0.7)"); cloud(w * 0.9, h * 0.38, 60, "rgba(255,200,180,0.6)");
  const sg = c.createRadialGradient(w * 0.3, h * 0.64, 10, w * 0.3, h * 0.64, 260);
  sg.addColorStop(0, "rgba(255,252,225,1)"); sg.addColorStop(0.2, "rgba(255,235,170,0.85)"); sg.addColorStop(1, "rgba(255,200,120,0)");
  c.fillStyle = sg; c.fillRect(0, 0, w, h);
  // mesa & bukit jauh berlapis (kabut gradasi)
  const ridge = (y0: number, amp: number, col: string, seed: number, mesa: boolean) => {
    const r = rnd(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    let x = 0; c.lineTo(0, y0);
    while (x < w) { const L = 60 + r() * 160; const top = y0 - r() * amp; if (mesa && r() > 0.55) { c.lineTo(x + 20, top); c.lineTo(x + L - 20, top); c.lineTo(x + L, y0); } else c.quadraticCurveTo(x + L / 2, y0 - r() * amp * 0.5, x + L, y0); x += L; }
    c.lineTo(w, h); c.fill();
  };
  ridge(h * 0.72, 90, "#d98a88", 3, true); ridge(h * 0.78, 50, "#c47478", 5, true); ridge(h * 0.83, 25, "#b06470", 7, false);
  grain(c, w, h, 0.05, 9);
};
const drawFacade = (c: CanvasRenderingContext2D, w: number, h: number) => {
  // dinding terakota dengan pita zigzag + jendela kaca toska per lantai
  c.fillStyle = "#e7a77a"; c.fillRect(0, 0, w, h);
  sweep(c, w, h, "#fff0d8", 120, 3); sweep(c, w, h, "#a8603c", 50, 5);
  const floors = 6, fh = h / floors;
  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    // pita zigzag di bawah tiap lantai
    c.fillStyle = "#2f7d78"; c.fillRect(0, y + fh - 26, w, 26);
    c.fillStyle = "#f0c060"; c.beginPath();
    for (let x = 0; x <= w; x += 26) { c.lineTo(x, y + fh - 26); c.lineTo(x + 13, y + fh - 8); }
    c.lineTo(w, y + fh - 26); c.fill();
    // jendela
    const nw = 5, ww = (w - 60) / nw;
    for (let i = 0; i < nw; i++) {
      const x = 30 + i * ww + 8, wy = y + 30, wh = fh - 80;
      c.fillStyle = "#2a1a14"; c.fillRect(x - 6, wy - 6, ww - 4, wh + 12);
      const gg = c.createLinearGradient(x, wy, x + ww, wy + wh);
      gg.addColorStop(0, "#9fe0e0"); gg.addColorStop(0.45, "#4fa8b4"); gg.addColorStop(1, "#2f6a80");
      c.fillStyle = gg; c.fillRect(x, wy, ww - 16, wh);
      // pantulan langit senja + kerai sebagian
      c.fillStyle = "rgba(255,190,170,0.45)"; c.beginPath(); c.moveTo(x, wy + wh * 0.3); c.lineTo(x + ww * 0.4, wy); c.lineTo(x + ww * 0.6, wy); c.lineTo(x, wy + wh * 0.55); c.fill();
      if ((f * 3 + i) % 4 === 1) { c.fillStyle = "#efe2c4"; c.fillRect(x, wy, ww - 16, wh * 0.4); c.strokeStyle = "rgba(120,90,60,0.5)"; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(x, wy + k * wh * 0.066); c.lineTo(x + ww - 16, wy + k * wh * 0.066); c.stroke(); } }
      if ((f + i * 2) % 5 === 0) { c.fillStyle = "rgba(255,220,140,0.85)"; c.fillRect(x, wy + wh * 0.4, ww - 16, wh * 0.6); }
      c.fillStyle = "#2a1a14"; c.fillRect(x + (ww - 16) / 2 - 2, wy, 4, wh);
      c.fillStyle = "#c98a5a"; c.fillRect(x - 10, wy + wh + 4, ww, 10); // ambang jendela
    }
  }
  // noda hujan/karat dari ambang
  c.fillStyle = "rgba(120,60,30,0.12)"; for (let i = 0; i < 18; i++) { const r = rnd(40 + i); c.fillRect(r() * w, r() * h, 4 + r() * 6, 40 + r() * 90); }
  grain(c, w, h, 0.08, 11);
};
const drawSideWall = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#d8946a"; c.fillRect(0, 0, w, h);
  sweep(c, w, h, "#ffe0c0", 80, 13);
  for (let f = 0; f < 6; f++) { const y = (f + 1) * (h / 6); c.fillStyle = "#2f7d78"; c.fillRect(0, y - 26, w, 26); }
  for (let f = 0; f < 6; f++) for (let i = 0; i < 2; i++) { const x = 40 + i * (w / 2), y = f * (h / 6) + 40; c.fillStyle = "#2a1a14"; c.fillRect(x - 5, y - 5, w / 2 - 70, h / 6 - 110); c.fillStyle = "#3f8a96"; c.fillRect(x, y, w / 2 - 80, h / 6 - 120); }
  // iklan dinding pudar
  c.fillStyle = "rgba(255,240,200,0.55)"; c.font = "bold 90px Georgia"; c.textAlign = "center"; c.fillText("SODA", w / 2, h * 0.08);
  grain(c, w, h, 0.1, 17);
};
const drawAsphalt = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#6a5a68"; c.fillRect(0, 0, w, h);
  const r = rnd(51);
  for (let i = 0; i < 3000; i++) { c.fillStyle = r() > 0.5 ? "rgba(255,230,210,0.08)" : "rgba(30,20,30,0.12)"; c.fillRect(r() * w, r() * h, 2, 2); }
  c.fillStyle = "#f0c860"; for (let x = 20; x < w; x += 120) c.fillRect(x, h / 2 - 6, 64, 12);
  c.strokeStyle = "rgba(40,30,40,0.5)"; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.3, 0); c.lineTo(w * 0.33, h * 0.2); c.lineTo(w * 0.31, h * 0.35); c.stroke();
  c.fillStyle = "rgba(40,30,40,0.25)"; c.beginPath(); c.ellipse(w * 0.7, h * 0.75, 60, 20, 0, 0, 7); c.fill();
};
const drawSidewalk = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#e8c8a8"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(140,100,80,0.45)"; c.lineWidth = 3;
  for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  sweep(c, w, h, "#fff0e0", 40, 19); grain(c, w, h, 0.1, 21);
};
const drawSand = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#e8b080"; c.fillRect(0, 0, w, h); sweep(c, w, h, "#ffd8a8", 90, 23); sweep(c, w, h, "#c88060", 50, 25); grain(c, w, h, 0.12, 27);
};
const drawAwning = (c: CanvasRenderingContext2D, w: number, h: number) => {
  for (let x = 0; x < w; x += 48) { c.fillStyle = (x / 48) % 2 ? "#f6ead2" : "#d8483a"; c.fillRect(x, 0, 48, h); }
  c.fillStyle = "rgba(60,20,20,0.18)"; c.fillRect(0, h * 0.7, w, h * 0.3);
  grain(c, w, h, 0.1, 29);
};
const drawShop = (c: CanvasRenderingContext2D, w: number, h: number) => {
  // etalase kedai: kaca, meja, lampu hangat di dalam
  c.fillStyle = "#3a2a2a"; c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#ffd890"); g.addColorStop(1, "#d8805a");
  c.fillStyle = g; c.fillRect(14, 14, w - 28, h - 28);
  c.fillStyle = "#8a3a2a"; c.fillRect(14, h * 0.62, w - 28, h * 0.08);
  for (let i = 0; i < 4; i++) { c.fillStyle = "#5a2a2a"; c.fillRect(40 + i * (w / 4), h * 0.7, 10, h * 0.25); c.fillStyle = "#c83a32"; c.beginPath(); c.ellipse(45 + i * (w / 4), h * 0.7, 26, 8, 0, 0, 7); c.fill(); }
  c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.moveTo(30, h * 0.5); c.lineTo(w * 0.3, 20); c.lineTo(w * 0.4, 20); c.lineTo(30, h * 0.65); c.fill();
  c.fillStyle = "#2a1a14"; c.fillRect(w / 2 - 4, 0, 8, h);
  c.fillStyle = "#c83a32"; c.font = "bold 44px Georgia"; c.textAlign = "center"; c.fillText("BUKA", w * 0.25, h * 0.35);
};

/* ------------------------------------------------------------ properti luar */
const Palm: React.FC<{ p: Vec3; h?: number; lean?: number }> = ({ p, h = 6, lean = 0.12 }) => {
  const segs = 9;
  return (
    <group position={p} rotation={[0, 0, lean]}>
      {Array.from({ length: segs }, (_, i) => <P key={i} g={G.cyl(0.16 - i * 0.008, 0.19 - i * 0.008, h / segs, 10)} c={i % 2 ? "#9a6a44" : "#8a5a3a"} o={1.6} position={[Math.sin(i * 0.35) * 0.08 * i * 0.3, (i + 0.5) * (h / segs), 0]} />)}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <group key={i} position={[0, h, 0]} rotation={[0, a, 0]}>
            <P g={G.cap(0.16, 1.9, 8)} c={i % 2 ? "#3f8a4a" : "#2f7a42"} o={1.6} position={[1.0, -0.35, 0]} rotation={[0, 0, -1.15 - (i % 3) * 0.15]} scale={[1, 1, 0.35]} />
          </group>
        );
      })}
      <P g={G.sph(0.22, 10, 8)} c="#6a4a2a" o={1.4} position={[0, h - 0.1, 0]} />
    </group>
  );
};
const LampPost: React.FC<{ p: Vec3; on?: number }> = ({ p, on = 0 }) => (
  <group position={p}>
    <P g={G.cyl(0.07, 0.1, 4.2, 10)} c="#3a4a4a" position={[0, 2.1, 0]} />
    <Box s={[0.9, 0.08, 0.08]} c="#3a4a4a" p={[0.4, 4.1, 0]} />
    <P g={G.dome(0.25, Math.PI / 2.2, 16)} c="#2f7d78" position={[0.8, 4.05, 0]} />
    <mesh position={[0.8, 3.98, 0]}><sphereGeometry args={[0.1, 12, 10]} /><meshBasicMaterial color="#fff0c0" toneMapped={false} /></mesh>
    {on > 0 && <pointLight position={[0.8, 3.8, 0]} intensity={on} distance={8} decay={1.5} color="#ffc070" />}
  </group>
);
const Car: React.FC<{ p: Vec3; r?: number; c?: string }> = ({ p, r = 0, c = "#e0735a" }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[4.2, 0.6, 1.8]} c={c} p={[0, 0.65, 0]} />
    <Box s={[2.2, 0.55, 1.6]} c={c} p={[-0.2, 1.22, 0]} />
    <Box s={[2.0, 0.42, 1.62]} c="#8ad0e0" p={[-0.2, 1.24, 0]} o={1.4} />
    <Box s={[4.3, 0.12, 1.86]} c="#e8e0d0" p={[0, 0.4, 0]} o={1.4} />
    <Box s={[0.1, 0.2, 1.4]} m={retroMat({ color: "#f0e6c0", emissive: "#ffe0a0", ei: 0.6 })} p={[2.12, 0.72, 0]} o={1.2} />
    {[[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]].map(([x, z]) => (
      <P key={`${x}${z}`} g={G.cyl(0.36, 0.36, 0.26, 18)} c="#2a2228" o={1.6} position={[x, 0.36, z]} rotation={[Math.PI / 2, 0, 0]}>
        <P g={G.cyl(0.18, 0.18, 0.28, 14)} c="#e8e0d0" o={1} />
      </P>
    ))}
    <Box s={[0.5, 0.06, 0.06]} c="#e8e0d0" p={[-2.15, 0.9, 0.5]} o={1} />
  </group>
);
const SaguaroCactus: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={[s, s, s]}>
    <P g={G.cap(0.28, 2.4, 12)} c="#4f9a5a" position={[0, 1.5, 0]} />
    <P g={G.cap(0.18, 0.8, 10)} c="#4f9a5a" position={[0.45, 1.6, 0]} rotation={[0, 0, -0.1]} />
    <P g={G.cap(0.16, 0.5, 10)} c="#4f9a5a" position={[0.3, 1.15, 0]} rotation={[0, 0, Math.PI / 2]} />
    <P g={G.cap(0.16, 0.7, 10)} c="#4f9a5a" position={[-0.42, 2.0, 0]} />
    <P g={G.cap(0.15, 0.4, 10)} c="#4f9a5a" position={[-0.28, 1.65, 0]} rotation={[0, 0, Math.PI / 2]} />
  </group>
);
const Bench: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[1.6, 0.08, 0.45]} c="#c8803a" p={[0, 0.48, 0]} />
    <Box s={[1.6, 0.4, 0.06]} c="#c8803a" p={[0, 0.78, -0.2]} />
    {[-0.7, 0.7].map((x) => <Box key={x} s={[0.08, 0.48, 0.4]} c="#3a4a4a" p={[x, 0.24, 0]} />)}
  </group>
);
const Mailbox: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[0.5, 0.7, 0.45]} c="#2f6f9a" p={[0, 0.85, 0]} />
    <P g={G.cyl(0.25, 0.25, 0.45, 16, false, 0, Math.PI)} c="#2f6f9a" position={[0, 1.2, 0]} rotation={[Math.PI / 2, Math.PI / 2, 0]} />
    <Box s={[0.08, 0.5, 0.08]} c="#2a2a30" p={[0, 0.25, 0]} />
  </group>
);

/* ------------------------------------------------------------ gedung */
const TW = 8, TD = 6, TH = 19.2; // menara
const Tower: React.FC<{ p: Vec3; frame: number }> = ({ p, frame }) => {
  const blink = Math.sin(frame * 0.4) > -0.6 ? 1 : 0.4;
  return (
    <group position={p}>
      {/* badan */}
      <Box s={[TW, TH, TD]} c="#d89068" p={[0, TH / 2 + 3.2, 0]} />
      <Tex w={TW - 0.2} h={TH - 0.2} px={1024} k="fasad" draw={drawFacade} p={[0, TH / 2 + 3.2, TD / 2 + 0.02]} />
      <Tex w={TD - 0.2} h={TH - 0.2} px={512} k="sisi-gedung" draw={drawSideWall} p={[-TW / 2 - 0.02, TH / 2 + 3.2, 0]} r={[0, -Math.PI / 2, 0]} />
      {/* pilar sudut + kanopi atap */}
      {[-1, 1].map((d) => <Box key={d} s={[0.5, TH + 3.4, 0.5]} c="#c8784e" p={[d * (TW / 2 + 0.05), (TH + 3.4) / 2, TD / 2 + 0.05]} />)}
      <Box s={[TW + 1, 0.5, TD + 1]} c="#2f7d78" p={[0, TH + 3.45, 0]} />
      <Box s={[TW + 0.4, 0.25, TD + 0.4]} c="#f0c060" p={[0, TH + 3.8, 0]} />
      {/* lantai dasar: lobi kaca + tangga + kanopi bergaris */}
      <Box s={[TW, 3.2, TD]} c="#c8784e" p={[0, 1.6, 0]} />
      <Tex w={TW - 2.6} h={2.5} px={512} k="lobi" draw={drawShop} p={[0, 1.35, TD / 2 + 0.03]} o={2} />
      <Tex w={TW + 0.6} h={1.1} px={512} k="kanopi" draw={drawAwning} p={[0, 3.05, TD / 2 + 0.6]} r={[-0.9, 0, 0]} o={2} />
      <Tex w={4.6} h={0.7} px={512} k="papan-bank" draw={label("BANK KAS SENJA", "#2f6f6a", "#f6dc8a", "bold 50px Georgia", "#f0c060")} p={[0, 3.75, TD / 2 + 0.06]} o={2.5} />
      {[0, 1, 2].map((i) => <Box key={i} s={[3.6 + i * 0.6, 0.15, 0.5]} c="#e8c8a8" p={[0, 0.075 + (2 - i) * 0.15, TD / 2 + 0.25 + i * 0.5]} />)}
      {[-1.6, 1.6].map((x) => <P key={x} g={G.cyl(0.18, 0.2, 2.6, 14)} c="#f0e0c0" position={[x, 1.3, TD / 2 + 0.4]} />)}
      {/* papan nama vertikal di sudut (huruf satu per satu, lampu berkedip) */}
      <group position={[TW / 2 + 0.6, 12, TD / 2 - 0.4]}>
        <Box s={[0.35, 10, 1.4]} c="#d84a3a" p={[0, 0, 0]} />
        {"KAS".split("").map((ch, i) => (
          <Tex key={ch} w={1.1} h={1.1} k={`huruf-${ch}`} draw={label(ch, "#f6ead2", "#c8282a", "bold 190px Georgia", "#f0c060")} p={[0.19, 3 - i * 1.5, 0]} r={[0, Math.PI / 2, 0]} o={2} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[0.2, 4.6 - i * 0.8, i % 2 ? 0.6 : -0.6]}><sphereGeometry args={[0.07, 8, 6]} /><meshBasicMaterial color={blink > 0.5 || i % 2 ? "#fff4c0" : "#a87850"} toneMapped={false} /></mesh>
        ))}
      </group>
      {/* atap: menara air + antena + papan neon */}
      <group position={[-2.2, TH + 3.9, -1]}>
        {[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([x, z]) => <Box key={`${x}${z}`} s={[0.12, 1.6, 0.12]} c="#5a3a2a" p={[x, 0.8, z]} />)}
        <P g={G.cyl(1.0, 1.0, 1.6, 18)} c="#a86a44" position={[0, 2.4, 0]} />
        <P g={G.cone(1.1, 0.7, 18)} c="#7a4a30" position={[0, 3.55, 0]} />
      </group>
      <P g={G.cyl(0.04, 0.06, 4, 6)} c="#3a3a40" position={[2.5, TH + 5.8, -1.5]} />
      <group position={[1, TH + 5.0, TD / 2 - 0.8]}>
        <Box s={[5.4, 1.6, 0.2]} c="#2f6f6a" />
        <Tex w={5} h={1.2} k="neon-oasis" draw={label("OASIS", "#1f3f4a", "#ff8a7a", "bold 90px Georgia", "#ff8a7a")} p={[0, 0, 0.12]} />
        {[-1.8, 0, 1.8].map((x) => <Box key={x} s={[0.1, 1.5, 0.1]} c="#3a3a40" p={[x, -1.4, -0.1]} />)}
      </group>
      {/* AC jendela menempel + jemuran figuran kecil */}
      {[[-2.4, 8.4], [1.6, 11.6], [-0.8, 14.8], [2.8, 18]].map(([x, y]) => <Box key={`${x}${y}`} s={[0.8, 0.55, 0.6]} c="#d8d0c0" p={[x, y, TD / 2 + 0.3]} />)}
    </group>
  );
};
const Diner: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[9, 4, 6]} c="#f0d8b8" p={[0, 2, 0]} />
    <Box s={[9.4, 0.4, 6.4]} c="#d84a3a" p={[0, 4.2, 0]} />
    {/* atap bergaya googie: sayap miring */}
    <Box s={[10.5, 0.25, 4.5]} c="#2f7d78" p={[0, 4.9, 1.2]} r={[0.18, 0, 0]} />
    <Tex w={8} h={2.4} px={512} k="etalase-kedai" draw={drawShop} p={[0, 1.6, 3.03]} o={2} />
    <Tex w={9.2} h={0.9} px={512} k="kanopi-kedai" draw={drawAwning} p={[0, 3.3, 3.5]} r={[-0.8, 0, 0]} o={2} />
    {/* tiang papan bintang */}
    <group position={[5.2, 0, 3.4]}>
      <P g={G.cyl(0.12, 0.14, 7, 10)} c="#3a4a4a" position={[0, 3.5, 0]} />
      <Box s={[3.2, 1.4, 0.3]} c="#f6ead2" p={[0, 6.2, 0]} />
      <Tex w={3} h={1.2} k="papan-kedai" draw={label("KEDAI\nOASIS", "#f6ead2", "#d8483a", "bold 64px Georgia", "#2f7d78")} p={[0, 6.2, 0.16]} />
      <P g={G.dodec(0.5)} c="#f0c060" position={[0, 7.4, 0]} />
    </group>
  </group>
);

/* ------------------------------------------------------------ adegan */
type ShotDef = { cam: Cam; word: string };
const SHOTS: ShotDef[] = [
  // lebar sudut rendah dari seberang jalan: menara menjulang, mobil & palem latar depan
  { cam: { pos: [-5.5, 1.3, 18.5], look: [0.5, 12, -10], fov: 62, roll: 4 }, word: "GEDUNG" },
  // tinggi (crane): seluruh blok, jalan & kedai, gurun di belakang
  { cam: { pos: [21, 15, 27], look: [1, 8, -8], fov: 55, roll: -2 }, word: "KOTA" },
  // medium: pintu masuk bank, Joni berjalan masuk, Wati di trotoar
  { cam: { pos: [3.2, 1.5, 5.5], look: [0, 2.6, -6.5], fov: 50, roll: -3 }, word: "MASUK" },
];
const SUN: Vec3 = [-30, 14, 22]; // matahari senja rendah dari kiri-depan → fasad terang bergradasi, sisi kanan gelap

export const UjiBangunanRetro: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const S = SHOTS[Math.min(frame, SHOTS.length - 1)];
  const cam = S.cam;
  const focus: Vec3 = [0, 0, -4];
  const target = useMemo(() => new THREE.Object3D(), []);
  const card = { tint: "#fff0e4", shade: "#e6cfd2", rim: "#ffc890", lightSide: -1, realShadow: true };
  const TP: Vec3 = [0, 0, -10];
  return (
    <AbsoluteFill style={{ background: "#ffb070" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: cam.fov, near: 0.1, far: 600, position: cam.pos }}>
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffd8c0", "#8a5a7a", 1.25]} />
        <primitive object={target} position={focus} />
        <directionalLight target={target} position={[focus[0] + SUN[0], focus[1] + SUN[1], focus[2] + SUN[2]]} intensity={4.6} color="#ffb070"
          castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0008} shadow-radius={4} />
        {/* langit kubah lukis */}
        <mesh position={cam.pos} scale={[1, 1, 1]}>
          <sphereGeometry args={[300, 32, 20]} />
          <SkyMat />
        </mesh>
        {/* tanah: pasir, jalan, trotoar */}
        <Tex w={200} h={200} px={1024} k="pasir" draw={drawSand} p={[0, -0.02, 0]} r={[-Math.PI / 2, 0, 0]} rep={[16, 16]} />
        <Tex w={120} h={9} px={1024} k="aspal" draw={drawAsphalt} p={[0, 0, 7.5]} r={[-Math.PI / 2, 0, 0]} rep={[8, 1]} />
        <Tex w={60} h={5} px={1024} k="trotoar" draw={drawSidewalk} p={[0, 0.12, 0.6]} r={[-Math.PI / 2, 0, 0]} rep={[10, 1]} />
        <Box s={[60, 0.24, 0.3]} c="#d8b898" p={[0, 0.06, 3.1]} />
        <Tex w={60} h={4} px={1024} k="trotoar2" draw={drawSidewalk} p={[0, 0.12, 14]} r={[-Math.PI / 2, 0, 0]} rep={[10, 1]} />
        <Tower p={TP} frame={frame} />
        <Diner p={[13.5, 0, -5]} r={-0.15} />
        <Box s={[7, 9, 6]} c="#c8a0c0" p={[-11, 4.5, -8]} />
        <Tex w={6.8} h={8.8} px={512} k="gedung-kiri" draw={drawSideWall} p={[-11, 4.5, -4.98]} />
        <Palm p={[-5.2, 0.12, 2]} h={7} lean={0.1} />
        <Palm p={[6.2, 0.12, 1.6]} h={6} lean={-0.14} />
        <Palm p={[-7.5, 0.12, 14.5]} h={8} lean={0.08} />
        <Palm p={[20, 0, -10]} h={7.5} lean={-0.1} />
        <LampPost p={[3.6, 0.12, 2.6]} on={2} />
        <LampPost p={[-9, 0.12, 2.6]} on={2} />
        <SaguaroCactus p={[-14, 0, -1]} s={1.3} />
        <SaguaroCactus p={[24, 0, -2]} s={1.1} />
        <Bench p={[-2.8, 0.12, 2.3]} r={0} />
        <Mailbox p={[4.6, 0.12, 2.2]} />
        <Car p={[-1.5, 0, 6.2]} r={0.05} />
        <Car p={[9, 0, 9.2]} r={Math.PI} c="#6aa8c8" />
        {/* tokoh untuk skala */}
        <RetroCard p={{ ...JONI, light: -1, expr: "licik", turn: -0.3, armR: [30, 40] }} position={[0.6, 0.12, -2.6]} height={1.95} card={card} />
        <RetroCard p={{ ...WATI, light: -1, expr: "datar", turn: 0.4 }} position={[2.6, 0.12, 1.2]} height={1.7} card={card} />
        <RetroCard p={{ ...HARYO, light: -1, expr: "senang" }} position={[-1.6, 0.12, -2.4]} height={1.7} card={card} />
        <Dust center={[0, 2, 4]} size={[20, 4, 10]} n={240} frame={frame} color="#fff0d0" />
        <CinePost look={{ exposure: 1.05, env: 0.2, ao: 1.4, aoRadius: 1.2, bloom: 0.6 }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 25% 40%, rgba(255,190,120,0.14), rgba(90,30,60,0.26))", mixBlendMode: "soft-light" }} />
      <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: 0.2 }}>
        <svg width="100%" height="100%"><filter id="kertasB"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" /><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.4  0 0 0 0 0.3  0 0 0 1.2 -0.2" /></filter><rect width="100%" height="100%" filter="url(#kertasB)" /></svg>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1400, textAlign: "center", fontFamily: "Inter, Arial Black, sans-serif", fontWeight: 900, fontSize: 96, color: "#fff", WebkitTextStroke: "6px #2a1a10", paintOrder: "stroke", textShadow: "0 6px 0 rgba(40,20,10,0.6)" }}>{S.word}</div>
      <Watermark />
    </AbsoluteFill>
  );
};

/** kubah langit: tekstur lukis senja dipetakan ke bola (sisi dalam) */
const SkyMat: React.FC = () => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 2048; cv.height = 1024;
    const c = cv.getContext("2d")!;
    // separuh atas bola = langit; cakrawala di tengah kanvas
    c.fillStyle = "#ffe8b0"; c.fillRect(0, 0, 2048, 1024);
    const sky = document.createElement("canvas"); sky.width = 2048; sky.height = 560;
    drawSky(sky.getContext("2d")!, 2048, 560);
    c.drawImage(sky, 0, 0, 2048, 540);
    c.fillStyle = "#b06470"; c.fillRect(0, 530, 2048, 494);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return <meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />;
};
