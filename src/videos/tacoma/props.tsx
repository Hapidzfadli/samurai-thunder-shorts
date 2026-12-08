/* ================================================================== */
/* Properti 3D "JEMBATAN INI MENARI SAMPAI RUNTUH" (Tacoma 1940)       */
/*  Palet "Narrows Green" (hijau-abu pucat) + krem + karat             */
/*  TowerPortal, DeckSegment, TollBooth, Sedan1940, PressCamera,       */
/*  BowoCap, WindTunnel, DraftingTable, SwingSet, Windsock,            */
/*  GirderCompare (pelat 8 ft vs rangka 25 ft), ClosedBarrier          */
/* ================================================================== */
import React from "react";
import { G, P, Box, Tex, stdMat, rnd, label } from "../../engine";
import type { Vec3 } from "../../engine";

export const NARROWS_GREEN = "#7f9a86";
const STEEL = "#8a9a92";
const RUST = "#9a5a3a";
const CONCRETE = "#b8b4a8";
const ASPHALT = "#4a4a48";

type PR = { p?: Vec3; r?: Vec3; s?: number };
const W: React.FC<PR & { children: React.ReactNode }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, children }) => (
  <group position={p} rotation={r} scale={s}>{children}</group>
);

/* --------------------------------------------------------- menara portal (Art Deco, 4 strut) */
export const TowerPortal: React.FC<PR & { height?: number; gap?: number }> = ({ height = 8, gap = 2.6, ...pr }) => {
  const m = stdMat(NARROWS_GREEN, 0.6, 0.4);
  const legs = [-gap / 2, gap / 2];
  return (
    <W {...pr}>
      {legs.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box s={[0.5, height, 0.5]} m={m} p={[0, height / 2, 0]} />
          {/* pelat silang vertikal (rusuk menara) */}
          {[0.12, 0.24].map((o) => <Box key={o} s={[0.06, height, 0.62]} m={m} p={[o - 0.18, height / 2, 0]} o={1} />)}
          <Box s={[0.7, 0.35, 0.7]} m={stdMat(CONCRETE, 0.95)} p={[0, 0.17, 0]} />
        </group>
      ))}
      {/* 4 strut horizontal: 2 di atas dek, 2 di bawah */}
      {[0.35, 0.58, 0.8, 0.96].map((k, i) => (
        <group key={k} position={[0, height * k, 0]}>
          <Box s={[gap, i === 3 ? 0.4 : 0.22, 0.34]} m={m} />
          {i < 3 && <P g={G.box(0.12, 0.12, 0.12)} c={RUST} position={[0, 0, 0.2]} o={1} />}
        </group>
      ))}
      {/* palang puncak + bola lampu merah peringatan */}
      <Box s={[gap + 0.8, 0.3, 0.5]} m={m} p={[0, height + 0.15, 0]} />
      {legs.map((x) => <P key={x} g={G.sph(0.14)} m={stdMat("#e24a3a", 0.4, 0, "#e24a3a", 0.9)} position={[x, height + 0.45, 0]} o={1} />)}
    </W>
  );
};

/* --------------------------------------------------------- satu segmen dek + gelagar pelat + penggantung */
export const DeckSegment: React.FC<PR & { length?: number; hangers?: boolean }> = ({ length = 3, hangers = true, ...pr }) => {
  const road = stdMat(ASPHALT, 0.95);
  const gl = stdMat(NARROWS_GREEN, 0.55, 0.45);
  const n = Math.max(1, Math.round(length / 1.5));
  return (
    <W {...pr}>
      {/* jalan beton 26 ft + trotoar 5 ft (skala ≈ 1 unit = 8 ft) */}
      <Box s={[3.25, 0.12, length]} m={road} p={[0, 0, 0]} />
      {[-1.8, 1.8].map((x) => <Box key={x} s={[0.62, 0.16, length]} m={stdMat(CONCRETE, 0.95)} p={[x, 0.03, 0]} />)}
      {/* marka tengah putus-putus */}
      {Array.from({ length: n * 2 }, (_, i) => (
        <Box key={i} s={[0.07, 0.01, 0.32]} c="#e8d890" o={false} p={[0, 0.07, -length / 2 + 0.2 + i * (length / (n * 2))]} />
      ))}
      {/* gelagar pelat 8 ft di tepi (tipis tapi tinggi) */}
      {[-2.2, 2.2].map((x) => (
        <group key={x}>
          <Box s={[0.1, 1.0, length]} m={gl} p={[x, -0.52, 0]} />
          <Box s={[0.34, 0.07, length]} m={gl} p={[x, -0.05, 0]} />
          <Box s={[0.34, 0.07, length]} m={gl} p={[x, -1.04, 0]} />
          {Array.from({ length: n + 1 }, (_, i) => <Box key={i} s={[0.16, 1.0, 0.05]} m={gl} p={[x + (x > 0 ? -0.07 : 0.07), -0.52, -length / 2 + (i * length) / n]} o={1} />)}
        </group>
      ))}
      {/* pagar pipa trotoar */}
      {[-2.08, 2.08].map((x) => (
        <group key={x}>
          <Box s={[0.06, 0.07, length]} c="#cfcabb" o={1} p={[x, 0.62, 0]} />
          <Box s={[0.05, 0.05, length]} c="#cfcabb" o={1} p={[x, 0.38, 0]} />
          {Array.from({ length: n + 1 }, (_, i) => <Box key={i} s={[0.05, 0.62, 0.05]} c="#cfcabb" o={1} p={[x, 0.33, -length / 2 + (i * length) / n]} />)}
        </group>
      ))}
      {/* penggantung vertikal tiap 50 ft */}
      {hangers && [-2.2, 2.2].map((x) => <Box key={x} s={[0.04, 4.2, 0.04]} c="#44504a" o={1} p={[x, 2.1, 0]} />)}
    </W>
  );
};

/* --------------------------------------------------------- tiang lampu */
export const LampPost: React.FC<PR & { lit?: boolean }> = ({ lit = true, ...pr }) => (
  <W {...pr}>
    <P g={G.cyl(0.04, 0.06, 1.7, 10)} c="#3a4640" position={[0, 0.85, 0]} o={1} />
    <Box s={[0.5, 0.04, 0.04]} c="#3a4640" o={1} p={[0.2, 1.68, 0]} />
    <P g={G.dome(0.14, 1.7, 18)} m={stdMat("#f0e6c0", 0.4, 0, "#ffe9a0", lit ? 1.4 : 0)} position={[0.4, 1.62, 0]} rotation={[Math.PI, 0, 0]} o={1} />
  </W>
);

/* --------------------------------------------------------- pos tol + palang + papan nama */
export const TollBooth: React.FC<PR & { barrierOpen?: number }> = ({ barrierOpen = 0, ...pr }) => (
  <W {...pr}>
    <Box s={[1.4, 1.5, 1.2]} m={stdMat("#d8d0b8", 0.9)} p={[0, 0.75, 0]} />
    <Box s={[1.7, 0.1, 1.5]} m={stdMat("#4a5a52", 0.7, 0.2)} p={[0, 1.6, 0]} />
    <Box s={[0.9, 0.5, 0.04]} m={stdMat("#9ac4d2", 0.2, 0.1, "#bfe0ea", 0.2)} p={[0, 1.0, 0.62]} o={1} />
    <Tex w={1.2} h={0.3} k="tolsign" px={512} draw={label("TOLL", "#2e4a70", "#f4e8c0", "bold 110px Georgia", "#e8be40")} p={[0, 1.38, 0.62]} />
    {/* palang: tiang + lengan belang merah-putih */}
    <group position={[1.1, 0.4, 0.2]}>
      <Box s={[0.14, 0.8, 0.14]} c="#4a4a48" p={[0, 0, 0]} />
      <group position={[0, 0.3, 0]} rotation={[0, 0, barrierOpen * 1.25]}>
        {Array.from({ length: 6 }, (_, i) => <Box key={i} s={[0.4, 0.09, 0.09]} c={i % 2 ? "#f4f0e0" : "#d83c2c"} p={[0.2 + i * 0.4, 0, 0]} o={1} />)}
      </group>
    </group>
  </W>
);

/* --------------------------------------------------------- papan jembatan di gerbang */
export const BridgeSign: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.12, 2.2, 0.12]} c="#4a4a48" p={[-1.2, 1.1, 0]} />
    <Box s={[0.12, 2.2, 0.12]} c="#4a4a48" p={[1.2, 1.1, 0]} />
    <Tex w={3} h={0.9} k="brsign" px={768} draw={label("TACOMA\nNARROWS BRIDGE", "#6f8f7c", "#f4ecd0", "bold 64px Georgia", "#d8c8a0")} p={[0, 2.0, 0.07]} o={1} />
  </W>
);

/* --------------------------------------------------------- sedan 1940 */
export const Sedan1940: React.FC<PR & { color?: string; headlights?: boolean }> = ({ color = "#2e3e5c", headlights = true, ...pr }) => {
  const body = stdMat(color, 0.5, 0.1);
  const chrome = stdMat("#d8d8d0", 0.2, 0.9);
  const glass = stdMat("#a8c8d0", 0.15, 0.1, "#c8e4ea", 0.15);
  return (
    <W {...pr}>
      <Box s={[0.9, 0.34, 2.0]} m={body} p={[0, 0.32, 0]} />
      <P g={G.rbox(0.82, 0.32, 1.0, 0.1)} m={body} position={[0, 0.6, -0.12]} />
      <Box s={[0.78, 0.2, 0.98]} m={glass} p={[0, 0.62, -0.12]} o={1} />
      {/* spatbor melengkung */}
      {[0.82, -0.82].map((z) => [-0.5, 0.5].map((x) => <P key={`${x}${z}`} g={G.rbox(0.18, 0.18, 0.52, 0.06)} m={body} position={[x, 0.3, z]} />))}
      {[0.7, -0.7].map((z) => [-0.48, 0.48].map((x) => (
        <group key={`${x}${z}`} position={[x, 0.2, z]}>
          <P g={G.cyl(0.2, 0.2, 0.14, 16)} c="#1a1a18" rotation={[0, 0, Math.PI / 2]} o={1} />
          <P g={G.cyl(0.1, 0.1, 0.16, 12)} m={chrome} rotation={[0, 0, Math.PI / 2]} o={false} />
        </group>
      )))}
      {/* grill & bumper */}
      <Box s={[0.6, 0.22, 0.05]} m={chrome} p={[0, 0.34, 1.02]} o={1} />
      <Box s={[0.96, 0.07, 0.07]} m={chrome} p={[0, 0.2, 1.06]} o={1} />
      {[-0.3, 0.3].map((x) => <P key={x} g={G.sph(0.09)} m={stdMat("#fff2c0", 0.2, 0, "#fff2c0", headlights ? 1.6 : 0)} position={[x, 0.46, 1.0]} o={1} />)}
    </W>
  );
};

/* --------------------------------------------------------- kamera pers 1940 (Speed Graphic) */
export const PressCamera: React.FC<PR & { flash?: boolean }> = ({ flash = false, ...pr }) => (
  <W {...pr}>
    <Box s={[0.22, 0.18, 0.12]} c="#2a2a28" p={[0, 0, 0]} o={1.5} />
    <P g={G.box(0.2, 0.16, 0.14)} c="#3a3a38" position={[0, 0, 0.12]} o={1.5} />
    <P g={G.cyl(0.05, 0.05, 0.1, 14)} c="#6a6a68" position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]} o={1} />
    <P g={G.cyl(0.07, 0.04, 0.05, 14)} c="#d8d8d0" position={[0, 0, 0.27]} rotation={[Math.PI / 2, 0, 0]} o={1} />
    {/* reflektor lampu kilat */}
    <P g={G.dome(0.11, 1.5, 16)} m={stdMat("#d8d8d0", 0.25, 0.8)} position={[0.17, 0.06, 0.06]} rotation={[Math.PI / 2, 0, 0]} o={1} />
    <P g={G.sph(0.05)} m={stdMat("#fff8e0", 0.2, 0, "#fff8e0", flash ? 8 : 0.3)} position={[0.17, 0.06, 0.1]} o={false} />
  </W>
);

/* --------------------------------------------------------- topi Bowo (prop lepas, running gag) */
export const BowoCap: React.FC<PR> = (pr) => {
  const m = stdMat("#e2c44e", 0.85);
  return (
    <W {...pr}>
      <P g={G.dome(0.17, 1.5, 22)} m={m} position={[0, 0, 0]} o={1.5} />
      <P g={G.cyl(0.17, 0.17, 0.03, 22)} c="#c9aa36" position={[0, 0.01, 0]} o={1} />
      <P g={G.box(0.2, 0.025, 0.14)} c="#c9aa36" position={[0, 0.0, 0.2]} rotation={[0.18, 0, 0]} o={1.2} />
      <P g={G.sph(0.022)} c="#c9aa36" position={[0, 0.17, 0]} o={1} />
    </W>
  );
};

/* --------------------------------------------------------- terowongan angin: model dek 1:20 + kipas + asap */
export const WindTunnel: React.FC<PR & { fanAngle?: number }> = ({ fanAngle = 0, ...pr }) => {
  const glass = stdMat("#b8dce4", 0.1, 0.1, "#cdeaf0", 0.1);
  return (
    <W {...pr}>
      {/* badan terowongan kaca persegi panjang */}
      <Box s={[3.6, 0.1, 1.4]} m={stdMat("#6a6a62", 0.7, 0.3)} p={[0, 0, 0]} />
      <Box s={[3.6, 0.9, 0.05]} m={glass} p={[0, 0.5, 0.68]} o={1} />
      <Box s={[3.6, 0.9, 0.05]} m={glass} p={[0, 0.5, -0.68]} o={1} />
      <Box s={[3.6, 0.07, 1.4]} m={stdMat("#6a6a62", 0.7, 0.3)} p={[0, 0.97, 0]} />
      {/* model dek 1:20 (gelagar pelat, tipis) */}
      <group position={[0.1, 0.5, 0]}>
        <Box s={[1.3, 0.03, 0.6]} c="#4a4a48" />
        <Box s={[1.3, 0.12, 0.03]} m={stdMat(NARROWS_GREEN, 0.5, 0.4)} p={[0, -0.07, 0.3]} o={1} />
        <Box s={[1.3, 0.12, 0.03]} m={stdMat(NARROWS_GREEN, 0.5, 0.4)} p={[0, -0.07, -0.3]} o={1} />
        <Box s={[0.03, 0.4, 0.03]} c="#cfcabb" p={[0.55, 0.2, 0]} o={1} />
      </group>
      {/* pita asap (garis aliran) */}
      {[-0.2, 0, 0.2].map((z, i) => (
        <P key={i} g={G.tor(0.45, 0.012, 6, 20, Math.PI * 0.7)} m={stdMat("#f4f4ec", 0.9, 0, "#f4f4ec", 0.4)} position={[-0.8, 0.6 + i * 0.05, z]} rotation={[0, 0, -0.2]} o={false} cast={false} />
      ))}
      {/* kipas besar */}
      <group position={[-2.1, 0.5, 0]}>
        <P g={G.tor(0.52, 0.06, 8, 24)} c="#5a5a52" rotation={[0, Math.PI / 2, 0]} o={1} />
        <group rotation={[fanAngle, 0, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <Box key={i} s={[0.05, 0.9, 0.18]} c="#c8c4b0" o={1} r={[(i * Math.PI) / 2, 0.25, 0]} />
          ))}
        </group>
        <P g={G.cyl(0.1, 0.1, 0.12, 14)} c="#3a3a38" rotation={[0, 0, Math.PI / 2]} o={1} />
      </group>
      {/* anemometer + bendera kecil di bibir model */}
      <Box s={[0.03, 0.5, 0.03]} c="#44504a" p={[1.4, 1.2, 0]} />
      <P g={G.cyl(0.05, 0.05, 0.04, 10)} c="#cfcabb" position={[1.4, 1.5, 0]} o={1} />
    </W>
  );
};

/* --------------------------------------------------------- meja gambar + cetak biru + lampu + topi gantung */
export const DraftingTable: React.FC<PR> = (pr) => (
  <W {...pr}>
    {[-0.7, 0.7].map((x) => <Box key={x} s={[0.08, 1.0, 0.08]} c={"#5e3a22"} p={[x, 0.5, 0.25]} />)}
    {[-0.7, 0.7].map((x) => <Box key={x} s={[0.08, 0.7, 0.08]} c={"#5e3a22"} p={[x, 0.35, -0.25]} />)}
    <group position={[0, 1.02, 0]} rotation={[-0.3, 0, 0]}>
      <Box s={[1.7, 0.06, 0.95]} m={stdMat("#a8744a", 0.8)} />
      <Tex w={1.4} h={0.8} k="blueprint" px={768} draw={(c, w, h) => {
        c.fillStyle = "#3a6a9a"; c.fillRect(0, 0, w, h);
        c.strokeStyle = "rgba(235,245,255,0.85)"; c.lineWidth = 3;
        // sketsa dek gantung: menara, kabel parabola, dek
        c.beginPath(); c.moveTo(w * 0.15, h * 0.2); c.lineTo(w * 0.15, h * 0.8); c.moveTo(w * 0.85, h * 0.2); c.lineTo(w * 0.85, h * 0.8); c.stroke();
        c.beginPath(); c.moveTo(w * 0.15, h * 0.2); c.quadraticCurveTo(w * 0.5, h * 0.75, w * 0.85, h * 0.2); c.stroke();
        c.beginPath(); c.moveTo(w * 0.05, h * 0.68); c.lineTo(w * 0.95, h * 0.68); c.stroke();
        for (let i = 1; i < 12; i++) { const x = w * (0.15 + 0.07 * i); c.beginPath(); c.moveTo(x, h * 0.68); c.lineTo(x, h * (0.2 + 0.5 * (1 - Math.pow((x / w - 0.5) / 0.35, 2)) * 0.9 + 0.13)); c.stroke(); }
        c.fillStyle = "#f4f8ff"; c.font = "bold 40px Georgia"; c.fillText("GELAGAR PELAT 8 FT", w * 0.2, h * 0.92);
        const r = rnd(7); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.06})`; c.fillRect(r() * w, r() * h, r() * 60, 2); }
      }} p={[0, 0.045, 0]} r={[-Math.PI / 2, 0, 0]} />
      {/* penggaris geser */}
      <Box s={[1.5, 0.02, 0.06]} c="#e8d8a8" o={1} p={[0, 0.09, 0.15]} />
    </group>
    {/* lampu meja */}
    <group position={[-0.9, 1.2, -0.2]}>
      <P g={G.cyl(0.1, 0.14, 0.04, 14)} c="#2a2a28" position={[0, -0.18, 0]} o={1} />
      <Box s={[0.03, 0.4, 0.03]} c="#2a2a28" p={[0, 0.02, 0]} o={1} />
      <P g={G.dome(0.12, 1.5, 16)} m={stdMat("#3a5a48", 0.5, 0.3, "#ffe9a0", 0.2)} position={[0.05, 0.28, 0]} rotation={[Math.PI * 0.85, 0, 0.3]} o={1} />
    </group>
    {/* gulungan cetak biru di sandaran */}
    <P g={G.cyl(0.05, 0.05, 0.9, 12)} c="#d8e4ee" position={[0.5, 1.15, 0.35]} rotation={[0, 0, Math.PI / 2.3]} o={1} />
  </W>
);

/* --------------------------------------------------------- ayunan kayu */
export const SwingSet: React.FC<PR & { angle?: number }> = ({ angle = 0, ...pr }) => (
  <W {...pr}>
    {[-1.1, 1.1].map((x) => (
      <group key={x}>
        <Box s={[0.12, 2.4, 0.12]} c="#8a5a32" p={[x, 1.2, 0.5]} r={[-0.28, 0, 0]} />
        <Box s={[0.12, 2.4, 0.12]} c="#8a5a32" p={[x, 1.2, -0.5]} r={[0.28, 0, 0]} />
      </group>
    ))}
    <Box s={[2.6, 0.14, 0.14]} c="#6e4426" p={[0, 2.3, 0]} />
    {[-0.4, 0.4].map((x) => (
      <group key={x} position={[x, 2.28, 0]} rotation={[angle, 0, 0]}>
        <Box s={[0.02, 1.7, 0.02]} c="#6a6a64" o={1} p={[-0.14, -0.85, 0]} />
        <Box s={[0.02, 1.7, 0.02]} c="#6a6a64" o={1} p={[0.14, -0.85, 0]} />
        <Box s={[0.4, 0.05, 0.22]} c="#d4803a" p={[0, -1.7, 0]} />
      </group>
    ))}
  </W>
);

/* --------------------------------------------------------- windsock di menara */
export const Windsock: React.FC<PR & { wind?: number }> = ({ wind = 1, ...pr }) => (
  <W {...pr}>
    <Box s={[0.05, 1.3, 0.05]} c="#44504a" p={[0, 0.65, 0]} />
    <group position={[0, 1.2, 0]} rotation={[0, 0, -wind * 1.35]}>
      <P g={G.cone(0.1, 0.8, 12)} c="#e86a2a" position={[0.4, 0, 0]} rotation={[0, 0, -Math.PI / 2]} o={1.2} />
      <P g={G.cyl(0.09, 0.07, 0.15, 12)} c="#f4f0e0" position={[0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]} o={1} />
    </group>
  </W>
);

/* --------------------------------------------------------- cutaway: gelagar pelat 8 ft vs rangka 25 ft */
export const GirderCompare: React.FC<PR> = (pr) => {
  const blue = stdMat("#4aa8d8", 0.2, 0.2, "#4aa8d8", 0.5);
  const beam = (a: Vec3, b: Vec3, t = 0.06, key?: string | number) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as Vec3;
    const L = Math.hypot(...d);
    const m: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const rz = Math.atan2(d[1], d[0]);
    return <Box key={key} s={[L, t, t]} m={blue} p={m} r={[0, 0, rz]} o={false} />;
  };
  return (
    <W {...pr}>
      {/* kiri: gelagar pelat tipis (8 ft) */}
      <group position={[-1.1, 0, 0]}>
        <Box s={[0.9, 0.04, 0.4]} m={blue} p={[0, 0.05, 0]} o={false} />
        <Box s={[0.9, 0.04, 0.4]} m={blue} p={[0, -0.27, 0]} o={false} />
        <Box s={[0.9, 0.3, 0.03]} m={stdMat("#4aa8d8", 0.3, 0.1, "#4aa8d8", 0.2)} p={[0, -0.11, 0]} o={false} />
      </group>
      {/* kanan: rangka tebal (25 ft) */}
      <group position={[1.0, 0, 0]}>
        <Box s={[0.9, 0.04, 0.4]} m={blue} p={[0, 0.7, 0]} o={false} />
        <Box s={[0.9, 0.04, 0.4]} m={blue} p={[0, -0.27, 0]} o={false} />
        {[0, 1, 2, 3, 4, 5].map((i) => beam([-0.45 + i * 0.15, i % 2 ? 0.7 : -0.27, 0], [-0.45 + (i + 1) * 0.15, i % 2 ? -0.27 : 0.7, 0], 0.035, i))}
      </group>
    </W>
  );
};

/* --------------------------------------------------------- barikade "JEMBATAN DITUTUP" */
export const ClosedBarrier: React.FC<PR> = (pr) => (
  <W {...pr}>
    {[-1.2, 1.2].map((x) => <Box key={x} s={[0.1, 0.9, 0.1]} c="#e8e0cc" p={[x, 0.45, 0]} o={1} />)}
    <Box s={[2.6, 0.5, 0.06]} c="#d8d4c4" p={[0, 0.7, 0]} o={1} />
    <Tex w={2.5} h={0.42} k="closed" px={768} draw={label("JEMBATAN DITUTUP", "#e8e0cc", "#b82c20", "bold 72px Georgia", "#b82c20")} p={[0, 0.7, 0.04]} />
  </W>
);

/* --------------------------------------------------------- air & bukit mini untuk lembar latar */
export const HillBlock: React.FC<PR & { w?: number; h?: number }> = ({ w = 6, h = 1.8, ...pr }) => (
  <W {...pr}>
    <P g={G.cone(w * 0.5, h, 6)} c="#3e5a44" position={[0, h / 2, 0]} scale={[1, 1, 0.5]} o={1.5} />
    {Array.from({ length: 10 }, (_, i) => {
      const r = rnd(i + 3);
      return <P key={i} g={G.cone(0.2, 0.7, 6)} c={r() > 0.5 ? "#2a4a30" : "#34583a"} position={[(r() - 0.5) * w * 0.7, 0.35 + r() * h * 0.3, (r() - 0.5) * 0.9]} o={1} />;
    })}
  </W>
);
