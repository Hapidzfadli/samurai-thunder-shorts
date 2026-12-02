/* Properti "Kotak Komputer" gaya retro (semua pakai P/Box/Tex → retroMat + garis tinta). */
import React, { useMemo } from "react";
import * as THREE from "three";
import { G } from "./toon";
import { retroMat } from "./retroMat";
import { P, Box, Tex, label, grain, sweep, rnd, stdMat, WOOD, WOOD_D, BRASS } from "../UjiGayaRetro";

type Vec3 = [number, number, number];

/* ---------------------------------------------------------------- tekstur */
export const drawPlanks = (c: CanvasRenderingContext2D, w: number, h: number, seed = 3) => {
  const r = rnd(seed);
  const n = 5, ph = h / n;
  for (let i = 0; i < n; i++) {
    const t = r();
    c.fillStyle = `rgb(${196 + t * 26},${146 + t * 22},${96 + t * 16})`; c.fillRect(0, i * ph, w, ph);
    c.strokeStyle = "rgba(90,50,24,0.35)"; c.lineWidth = 2;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(6, i * ph + 8 + k * (ph / 6) + r() * 4); c.bezierCurveTo(w * 0.3, i * ph + 4 + k * (ph / 6), w * 0.6, i * ph + 14 + k * (ph / 6), w - 6, i * ph + 8 + k * (ph / 6)); c.stroke(); }
    c.fillStyle = "#5a3a22"; c.fillRect(0, i * ph, w, 4);
    [14, w - 14].forEach((x) => { c.fillStyle = "#4a4a50"; c.beginPath(); c.arc(x, i * ph + ph / 2, 4, 0, 7); c.fill(); });
  }
  grain(c, w, h, 0.16, seed + 2); sweep(c, w, h, "#fff0d0", 24, seed + 4);
};
export const drawCrateFront = (c: CanvasRenderingContext2D, w: number, h: number) => {
  drawPlanks(c, w, h, 5);
  c.fillStyle = "#1c1410"; c.font = `bold ${w * 0.16}px Impact, Arial Black, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("COMPUTER", w / 2, h * 0.36);
  c.font = `bold ${w * 0.07}px Arial Black, sans-serif`; c.fillText("THIS WAY UP", w / 2, h * 0.6);
  c.strokeStyle = "#1c1410"; c.lineWidth = w * 0.022; c.lineCap = "round"; c.lineJoin = "round";
  [-1, 1].forEach((d) => { const x = w / 2 + d * w * 0.34; c.beginPath(); c.moveTo(x, h * 0.78); c.lineTo(x, h * 0.55); c.moveTo(x - 14, h * 0.62); c.lineTo(x, h * 0.54); c.lineTo(x + 14, h * 0.62); c.stroke(); });
  c.fillStyle = "#d83a2a"; c.fillRect(w * 0.06, h * 0.82, w * 0.34, h * 0.1); c.fillStyle = "#fff"; c.font = `bold ${w * 0.05}px Arial`; c.fillText("FRAGILE", w * 0.23, h * 0.87);
  c.fillStyle = "#f6ead2"; c.fillRect(w * 0.58, h * 0.8, w * 0.34, h * 0.13); c.strokeStyle = "#7a6a50"; c.lineWidth = 2; c.strokeRect(w * 0.58, h * 0.8, w * 0.34, h * 0.13);
  c.fillStyle = "#5a4a3a"; c.font = `${w * 0.034}px monospace`; c.fillText("AIR FREIGHT", w * 0.75, h * 0.845); c.fillText("MEL → LON", w * 0.75, h * 0.89);
};

/* ---------------------------------------------------------------- peti */
export const Crate: React.FC<{ p: Vec3; r?: number; s?: Vec3; open?: boolean; lid?: number; front?: boolean; cut?: boolean }> = ({ p, r = 0, s = [1.0, 0.82, 0.95], open = false, lid = 0, front = true, cut = false }) => {
  const [w, h, d] = s;
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Box s={[w, 0.06, d]} c="#b8864e" p={[0, 0.03, 0]} o={1.6} />
      {front && !cut && <Tex w={w} h={h} px={512} k="crate-front" draw={drawCrateFront} p={[0, h / 2, d / 2 + 0.005]} o={2} />}
      {!cut && <Tex w={d} h={h} px={512} k="crate-side" draw={(c, W, H) => drawPlanks(c, W, H, 9)} p={[-w / 2 - 0.005, h / 2, 0]} r={[0, -Math.PI / 2, 0]} o={2} />}
      <Tex w={d} h={h} px={512} k="crate-side2" draw={(c, W, H) => drawPlanks(c, W, H, 11)} p={[w / 2 + 0.005, h / 2, 0]} r={[0, Math.PI / 2, 0]} o={2} />
      <Tex w={w} h={h} px={512} k="crate-back" draw={(c, W, H) => drawPlanks(c, W, H, 13)} p={[0, h / 2, -d / 2 - 0.005]} r={[0, Math.PI, 0]} o={2} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => <Box key={`${x}${z}`} s={[0.07, h + 0.04, 0.07]} c="#8a5a30" p={[x * (w / 2), h / 2, z * (d / 2)]} o={1.6} />)}
      {!cut && [0.14, h - 0.14].map((y) => <Box key={y} s={[w + 0.04, 0.07, d + 0.04]} c="#9a6a3a" p={[0, y, 0]} o={1.2} cast={false} />)}
      {/* tutup */}
      {open ? (
        <group position={[0, h, -d / 2]} rotation={[-lid, 0, 0]}><Box s={[w, 0.05, d]} c="#b8864e" p={[0, 0.025, d / 2]} o={1.6} /></group>
      ) : (
        <Box s={[w + 0.04, 0.06, d + 0.04]} c="#b8864e" p={[0, h + 0.03, 0]} o={1.6} />
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- perkakas & isi peti */
export const Hammer: React.FC<{ p: Vec3; r?: Vec3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <P g={G.cyl(0.018, 0.016, 0.36, 10)} c="#a86a3a" position={[0, 0, 0]} />
    <Box s={[0.16, 0.06, 0.07]} c="#6a6e78" p={[0, 0.2, 0]} />
    <Box s={[0.05, 0.07, 0.065]} c="#8a8e98" p={[0.095, 0.2, 0]} o={1.4} />
  </group>
);
export const Nail: React.FC<{ p: Vec3; r?: Vec3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}><P g={G.cyl(0.008, 0.006, 0.09, 8)} c="#7a7e88" o={1} /><P g={G.cyl(0.02, 0.02, 0.008, 12)} c="#9a9ea8" o={1} position={[0, 0.048, 0]} /></group>
);
export const NailBox: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}><Box s={[0.18, 0.07, 0.12]} c="#c8a060" p={[0, 0.035, 0]} o={1.6} /><Tex w={0.14} h={0.05} k="nails-lab" draw={label("NAILS", "#f6ead2", "#8a2a1a", "bold 40px Georgia", "#c8a060")} p={[0, 0.04, 0.062]} /></group>
);
export const Saw: React.FC<{ p: Vec3; r?: Vec3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <Box s={[0.5, 0.1, 0.01]} c="#b8bcc8" p={[0, 0, 0]} o={1.4} />
    {Array.from({ length: 14 }, (_, i) => <Box key={i} s={[0.018, 0.02, 0.012]} c="#8a8e98" p={[-0.23 + i * 0.036, -0.055, 0]} o={0.8} cast={false} />)}
    <Box s={[0.12, 0.12, 0.03]} c="#a8522a" p={[0.31, 0.01, 0]} o={1.6} />
  </group>
);
export const Flashlight: React.FC<{ p: Vec3; r?: Vec3; on?: boolean; beam?: number }> = ({ p, r = [0, 0, 0], on = false, beam = 0 }) => (
  <group position={p} rotation={r}>
    <P g={G.cyl(0.03, 0.03, 0.2, 14)} c="#d8483a" position={[0, 0, 0]} />
    <P g={G.cyl(0.05, 0.03, 0.07, 14)} c="#8a8e98" position={[0, 0.13, 0]} />
    <mesh position={[0, 0.168, 0]}><circleGeometry args={[0.046, 16]} /><meshBasicMaterial color={on ? "#fff6c0" : "#c8d4d8"} toneMapped={false} /></mesh>
    {on && beam > 0 && <mesh position={[0, 0.17 + beam / 2, 0]}><cylinderGeometry args={[0.05, 0.28, beam, 20, 1, true]} /><meshBasicMaterial color="#fff2b0" transparent opacity={0.13} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} /></mesh>}
  </group>
);
export const Pillow: React.FC<{ p: Vec3; r?: Vec3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <P g={G.sph(0.18, 16, 10)} c="#f4ead8" scale={[1.3, 0.38, 0.9]} />
    <Box s={[0.4, 0.01, 0.02]} c="#d8483a" p={[0, 0.07, 0]} o={0.8} cast={false} />
  </group>
);
export const Bottle: React.FC<{ p: Vec3; r?: Vec3; water?: boolean }> = ({ p, r = [0, 0, 0], water = true }) => (
  <group position={p} rotation={r}>
    <P g={G.cyl(0.04, 0.045, 0.2, 14)} m={retroMat({ color: water ? "#7ab8e8" : "#cfe8ec", rough: 0.3, y0: -0.1, y1: 0.1 })} position={[0, 0, 0]} />
    <P g={G.cyl(0.018, 0.04, 0.05, 12)} m={retroMat({ color: water ? "#7ab8e8" : "#cfe8ec", rough: 0.3, y0: -0.03, y1: 0.03 })} position={[0, 0.125, 0]} />
    <P g={G.cyl(0.02, 0.02, 0.03, 10)} c={water ? "#d8483a" : "#8a8e98"} position={[0, 0.16, 0]} />
  </group>
);
const drawSongbook = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#2f6f9a"; c.fillRect(0, 0, w, h); c.fillStyle = "#f6ead2"; c.fillRect(w * 0.08, h * 0.08, w * 0.84, h * 0.84);
  c.fillStyle = "#1c1410"; c.font = `bold ${w * 0.16}px Georgia`; c.textAlign = "center"; c.fillText("SONGS", w / 2, h * 0.3); c.font = `${w * 0.09}px Georgia`; c.fillText("FROM LIVERPOOL", w / 2, h * 0.42);
  [0.55, 0.65, 0.75].forEach((y, i) => { c.fillStyle = ["#d8483a", "#e8b040", "#3f8a4a"][i]; c.beginPath(); c.arc(w * (0.3 + i * 0.2), h * y, w * 0.07, 0, 7); c.fill(); });
};
export const Songbook: React.FC<{ p: Vec3; r?: Vec3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}><Box s={[0.2, 0.025, 0.28]} c="#2f6f9a" p={[0, 0, 0]} o={1.4} /><Tex w={0.18} h={0.26} px={256} k="songbook" draw={drawSongbook} p={[0, 0.0135, 0]} r={[-Math.PI / 2, 0, 0]} /></group>
);
export const PaintCan: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(0.09, 0.09, 0.14, 16)} c="#8a8e98" position={[0, 0.07, 0]} />
    <mesh position={[0, 0.142, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.08, 16]} /><meshStandardMaterial color="#14121a" /></mesh>
    <P g={G.cyl(0.012, 0.012, 0.22, 8)} c="#a86a3a" position={[0.05, 0.22, 0.02]} rotation={[0, 0, -0.5]} />
    <Box s={[0.05, 0.05, 0.02]} c="#2a2a30" p={[0.14, 0.31, 0.02]} r={[0, 0, -0.5]} o={1.2} />
  </group>
);
export const Clipboard: React.FC<{ p: Vec3; r?: Vec3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <Box s={[0.22, 0.3, 0.015]} c="#8a5a30" p={[0, 0, 0]} o={1.4} />
    <Tex w={0.19} h={0.25} px={256} k="clip-paper" draw={(c, W, H) => { c.fillStyle = "#f8f2e0"; c.fillRect(0, 0, W, H); c.fillStyle = "#3a4a7a"; c.font = `${W * 0.09}px monospace`; for (let i = 0; i < 8; i++) { c.fillText(["COMPUTER", "1 CRATE", "NO.4471", "FRAGILE", "KG ?", "MEL-LON", "—", "—"][i], W * 0.1, H * (0.14 + i * 0.1)); } }} p={[0, -0.005, 0.009]} />
    <Box s={[0.1, 0.04, 0.03]} c="#9a9ea8" p={[0, 0.15, 0.015]} o={1.2} />
  </group>
);
export const Crowbar: React.FC<{ p: Vec3; r?: Vec3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <P g={G.cyl(0.015, 0.015, 0.5, 8)} c="#c8383a" position={[0, 0, 0]} />
    <P g={G.cyl(0.015, 0.015, 0.14, 8)} c="#c8383a" position={[0.05, 0.27, 0]} rotation={[0, 0, 1.1]} />
    <Box s={[0.05, 0.05, 0.012]} c="#8a1e20" p={[0.11, 0.31, 0]} r={[0, 0, 0.5]} o={1.2} />
  </group>
);
export const Magnifier: React.FC<{ p: Vec3; r?: Vec3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <P g={G.tor(0.075, 0.012, 8, 28)} m={stdMat(BRASS, 0.3, 0.8)} o={1.5} position={[0, 0.11, 0]} />
    <mesh position={[0, 0.11, 0]}><circleGeometry args={[0.075, 24]} /><meshPhysicalMaterial color="#e8f6ff" transparent opacity={0.3} roughness={0} /></mesh>
    <P g={G.cyl(0.013, 0.016, 0.12, 8)} c="#4a2a8a" o={1.2} position={[0, -0.02, 0]} />
  </group>
);
export const Stamp: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[0.14, 0.015, 0.1]} c="#2a2a30" p={[0, 0.0075, 0]} o={1.2} />
    <Box s={[0.12, 0.012, 0.08]} c="#b8283a" p={[0, 0.02, 0]} o={0.8} cast={false} />
    <P g={G.cyl(0.022, 0.025, 0.07, 12)} c="#a86a3a" position={[0.0, 0.075, 0]} />
    <P g={G.sph(0.03, 10, 8)} c="#a86a3a" position={[0, 0.125, 0]} />
  </group>
);
export const Scale: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[1.2, 0.1, 1.0]} c="#4a5a6a" p={[0, 0.05, 0]} />
    <Box s={[1.1, 0.03, 0.9]} c="#c8ccd4" p={[0, 0.115, 0]} o={1.2} />
    <Box s={[0.1, 1.0, 0.1]} c="#4a5a6a" p={[-0.5, 0.55, -0.4]} />
    <Box s={[0.5, 0.4, 0.12]} c="#e8e0cc" p={[-0.5, 1.15, -0.4]} />
    <Tex w={0.38} h={0.38} px={256} k="scale-dial" draw={(c, W, H) => { c.fillStyle = "#f6ead2"; c.fillRect(0, 0, W, H); c.fillStyle = "#1c1410"; c.font = `bold ${W * 0.1}px Arial`; c.textAlign = "center"; c.fillText("KG", W / 2, H * 0.34); for (let i = 0; i < 12; i++) { const a = -2.4 + i * 0.44; c.fillRect(W / 2 + Math.cos(a) * W * 0.4 - 2, H / 2 + Math.sin(a) * W * 0.4 - 2, 5, 5); } c.strokeStyle = "#d83a2a"; c.lineWidth = 5; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + W * 0.3, H / 2 - H * 0.15); c.stroke(); }} p={[-0.5, 1.15, -0.33]} />
  </group>
);
export const CardboardBox: React.FC<{ p: Vec3; s?: Vec3; r?: number }> = ({ p, s = [0.5, 0.4, 0.4], r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={s} c="#c89a62" p={[0, s[1] / 2, 0]} o={1.6} />
    <Box s={[0.07, 0.006, s[2] + 0.004]} c="#e8d8b0" p={[0, s[1] + 0.003, 0]} o={0.6} cast={false} />
    <Box s={[0.07, s[1] + 0.004, 0.006]} c="#e8d8b0" p={[0, s[1] / 2, s[2] / 2 + 0.003]} o={0.6} cast={false} />
  </group>
);

/* ---------------------------------------------------------------- kendaraan & bandara */
export const Forklift: React.FC<{ p: Vec3; r?: number; lift?: number }> = ({ p, r = 0, lift = 0.4 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[1.1, 0.5, 2.0]} c="#e8873a" p={[0, 0.5, -0.3]} />
    <Box s={[1.1, 0.12, 0.7]} c="#2a2a30" p={[0, 0.8, -1.0]} />
    {[[-0.48, 0.35], [0.48, 0.35], [-0.48, -0.95], [0.48, -0.95]].map(([x, z]) => <Box key={`${x}${z}`} s={[0.05, 1.2, 0.05]} c="#2a2a30" p={[x, 1.4, z]} o={1.2} />)}
    <Box s={[1.1, 0.06, 1.4]} c="#2a2a30" p={[0, 2.02, -0.3]} o={1.2} />
    <Box s={[0.6, 0.08, 0.5]} c="#3a3a48" p={[0, 0.9, -0.55]} />
    <P g={G.tor(0.12, 0.015, 6, 16)} c="#2a2a30" position={[0, 1.2, 0.15]} rotation={[0.9, 0, 0]} o={1.2} />
    {[-0.3, 0.3].map((x) => <Box key={x} s={[0.08, 2.4, 0.1]} c="#5a5e68" p={[x, 1.2, 0.85]} />)}
    <Box s={[0.8, 0.08, 0.08]} c="#5a5e68" p={[0, 0.35 + lift, 0.95]} />
    {[-0.28, 0.28].map((x) => <Box key={x} s={[0.1, 0.06, 1.1]} c="#2a2a30" p={[x, 0.3 + lift, 1.5]} o={1.2} />)}
    {[[-0.55, 0.55], [0.55, 0.55], [-0.55, -0.95], [0.55, -0.95]].map(([x, z]) => <P key={`${x}${z}`} g={G.cyl(0.27, 0.27, 0.22, 16)} c="#1c1c22" position={[x, 0.27, z]} rotation={[0, 0, Math.PI / 2]} o={1.6}><P g={G.cyl(0.12, 0.12, 0.24, 12)} c="#c8ccd4" o={1} /></P>)}
    <mesh position={[0, 2.12, -0.3]}><boxGeometry args={[0.3, 0.1, 0.1]} /><meshBasicMaterial color="#ffc060" toneMapped={false} /></mesh>
  </group>
);
export const Trolley: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[1.5, 0.08, 0.9]} c="#6a7a8a" p={[0, 0.42, 0]} />
    <Box s={[1.5, 0.12, 0.06]} c="#e8873a" p={[0, 0.5, 0.45]} o={1.2} />
    {[[-0.6, 0.4], [0.6, 0.4], [-0.6, -0.4], [0.6, -0.4]].map(([x, z]) => <P key={`${x}${z}`} g={G.cyl(0.14, 0.14, 0.1, 14)} c="#1c1c22" position={[x, 0.14, z]} rotation={[Math.PI / 2, 0, 0]} o={1.4} />)}
    <P g={G.cyl(0.02, 0.02, 0.8, 8)} c="#4a4e58" position={[-0.8, 0.8, 0]} rotation={[0, 0, 0.5]} />
  </group>
);
export const Cone: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}><Box s={[0.34, 0.04, 0.34]} c="#2a2a30" p={[0, 0.02, 0]} o={1.2} /><P g={G.cone(0.14, 0.55, 14)} c="#ee6a2a" position={[0, 0.31, 0]} /><P g={G.cyl(0.085, 0.1, 0.07, 14)} c="#f6ead2" position={[0, 0.3, 0]} o={0.8} /></group>
);
export const Truck: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[2.2, 2.2, 4.2]} c="#e8e0cc" p={[0, 1.7, -0.8]} />
    <Box s={[2.24, 0.3, 4.24]} c="#2f6f6a" p={[0, 0.75, -0.8]} o={1.4} />
    <Box s={[2.1, 1.5, 1.6]} c="#2f6f6a" p={[0, 1.35, 2.0]} />
    <Box s={[1.9, 0.7, 0.05]} c="#8ad0e0" p={[0, 1.7, 2.82]} o={1.4} />
    <Tex w={1.6} h={0.5} px={512} k="truck-lab" draw={label("AIR FREIGHT", "#e8e0cc", "#2f6f6a", "bold 80px Georgia", "#d8483a")} p={[1.12, 1.9, -0.8]} r={[0, Math.PI / 2, 0]} o={1.5} />
    {[[-0.95, 2.0], [0.95, 2.0], [-0.95, -1.8], [0.95, -1.8]].map(([x, z]) => <P key={`${x}${z}`} g={G.cyl(0.45, 0.45, 0.3, 18)} c="#1c1c22" position={[x, 0.45, z]} rotation={[0, 0, Math.PI / 2]} o={1.6}><P g={G.cyl(0.2, 0.2, 0.32, 12)} c="#c8ccd4" o={1} /></P>)}
  </group>
);
export const Jet: React.FC<{ p: Vec3; r?: number; s?: number }> = ({ p, r = 0, s = 1 }) => (
  <group position={p} rotation={[0, r, 0]} scale={[s, s, s]}>
    <P g={G.cap(1.4, 15, 16)} c="#f0e6d0" position={[0, 3.2, 0]} rotation={[0, 0, Math.PI / 2]} />
    <Box s={[15.6, 0.22, 2.9]} c="#d8483a" p={[0, 2.55, 0]} o={1.4} cast={false} />
    <Box s={[10, 0.35, 0.12]} c="#2a4a7a" p={[1, 3.6, 1.42]} o={1.2} cast={false} />
    {Array.from({ length: 18 }, (_, i) => <Box key={i} s={[0.3, 0.3, 0.06]} c="#2a3a58" p={[-3 + i * 0.55, 3.6, 1.43]} o={0.8} cast={false} />)}
    <mesh position={[-7.4, 3.4, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1]}><sphereGeometry args={[1.4, 20, 12, 0, Math.PI]} /><meshBasicMaterial visible={false} /></mesh>
    <Box s={[3.5, 0.2, 14]} c="#e8e0cc" p={[-0.6, 2.3, 0]} r={[0, 0, 0]} />
    {[-1, 1].map((d) => <Box key={d} s={[3.8, 0.18, 6.5]} c="#e8e0cc" p={[-0.3, 2.35, d * 4.4]} r={[0, d * -0.45, 0]} />)}
    <Box s={[0.5, 4.2, 0.2]} c="#d8483a" p={[6.8, 5.2, 0]} r={[0, 0, -0.35]} o={1.6} />
    <Box s={[2.2, 0.14, 5.2]} c="#e8e0cc" p={[7.1, 3.4, 0]} />
    {[-1, 1].map((d) => <P key={d} g={G.cyl(0.5, 0.45, 2.6, 16)} c="#a8aab4" position={[5.6, 3.2, d * 1.6]} rotation={[0, 0, Math.PI / 2]}><mesh position={[1.31, 0, 0]} rotation={[0, 0, Math.PI / 2]}><circleGeometry args={[0.4, 14]} /><meshBasicMaterial color="#1c1c22" /></mesh></P>)}
    {[[-4, 0], [1, -1.2], [1, 1.2]].map(([x, z]) => <group key={`${x}${z}`}><Box s={[0.18, 1.4, 0.18]} c="#5a5e68" p={[x, 1.3, z]} /><P g={G.cyl(0.4, 0.4, 0.25, 14)} c="#1c1c22" position={[x, 0.45, z]} rotation={[Math.PI / 2, 0, 0]} o={1.4} /></group>)}
  </group>
);
export const Tower: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(1.1, 1.4, 11, 18)} c="#e8d8c0" position={[0, 5.5, 0]} />
    <P g={G.cyl(2.2, 1.6, 1.8, 18)} m={retroMat({ color: "#8ad0e0", rough: 0.2, y0: -0.9, y1: 0.9 })} position={[0, 12, 0]} />
    <P g={G.cyl(2.5, 2.5, 0.3, 18)} c="#d8483a" position={[0, 13.1, 0]} />
    <P g={G.cyl(0.04, 0.04, 3, 6)} c="#3a3a40" position={[0, 14.8, 0]} />
  </group>
);
export const Conveyor: React.FC<{ p: Vec3; len?: number; r?: number }> = ({ p, len = 6, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[len, 0.12, 1.0]} c="#2a2a30" p={[0, 0.85, 0]} />
    <Box s={[len, 0.1, 0.1]} c="#e8873a" p={[0, 0.96, 0.55]} o={1.2} />
    <Box s={[len, 0.1, 0.1]} c="#e8873a" p={[0, 0.96, -0.55]} o={1.2} />
    {Array.from({ length: Math.floor(len / 0.5) }, (_, i) => <P key={i} g={G.cyl(0.05, 0.05, 0.95, 8)} c="#9a9ea8" position={[-len / 2 + 0.25 + i * 0.5, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]} o={0.8} cast={false} />)}
    {[-1, 1].flatMap((d) => [-len / 2 + 0.3, 0, len / 2 - 0.3].map((x) => <Box key={`${d}${x}`} s={[0.08, 0.8, 0.08]} c="#4a4e58" p={[x, 0.4, d * 0.45]} o={1.2} />))}
  </group>
);
export const Sign: React.FC<{ p: Vec3; w: number; h: number; txt: string; bg?: string; fg?: string; r?: number; font?: string }> = ({ p, w, h, txt, bg = "#2f6f6a", fg = "#f6dc8a", r = 0, font = "bold 90px Georgia" }) => (
  <group position={p} rotation={[0, r, 0]}><Box s={[w + 0.08, h + 0.08, 0.05]} c="#3a2a1a" p={[0, 0, -0.03]} o={1.6} /><Tex w={w} h={h} px={512} k={`sign-${txt}`} draw={label(txt, bg, fg, font, "#f0c060")} o={false} /></group>
);
export const Palm: React.FC<{ p: Vec3; h?: number }> = ({ p, h = 4 }) => (
  <group position={p}>
    {Array.from({ length: 6 }, (_, i) => <P key={i} g={G.cyl(0.14 - i * 0.01, 0.17 - i * 0.01, h / 6, 10)} c={i % 2 ? "#9a6a44" : "#8a5a3a"} o={1.6} position={[0, (i + 0.5) * (h / 6), 0]} />)}
    {Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return <group key={i} position={[0, h, 0]} rotation={[0, a, 0]}><P g={G.cap(0.13, 1.6, 8)} c={i % 2 ? "#3f8a4a" : "#2f7a42"} o={1.6} position={[0.85, -0.3, 0]} rotation={[0, 0, -1.15 - (i % 3) * 0.15]} scale={[1, 1, 0.35]} /></group>; })}
  </group>
);
export const useWoodTex = () => useMemo(() => null, []);
export { WOOD, WOOD_D };
