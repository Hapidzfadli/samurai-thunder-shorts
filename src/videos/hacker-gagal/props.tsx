/* ================================================================== */
/* PROPERTI PROSEDURAL "HACKER INI GAGAL 47 KALI" (toon: P/Box/G/Tex).   */
/* Yang tidak ada di kit CC0: rak server, kabel, neon, papan tulis, router, */
/* antena wajan, jemuran, kucing, gerobak bakso, dll.                    */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { G, P, RBox as Box, Tex, label, Berulang } from "../../engine";
import type { Vec3 } from "../../engine";
import { drawBuffering, drawDenied, drawLangganan, drawLogin, drawTerminal, drawWifi } from "./layar";
import type { LoginInfo } from "./layar";

type PR = { p?: Vec3; r?: Vec3; s?: number };
const W: React.FC<PR & { children: React.ReactNode }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, children }) => (
  <group position={p} rotation={r} scale={s}>{children}</group>
);
const rr = (n: number) => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };

/** Rak server: lemari gelap + baris perangkat + LED berkedip (f = frame) */
export const RakServer: React.FC<PR & { f?: number }> = ({ f = 0, ...pr }) => (
  <W {...pr}>
    <Box s={[1.0, 2.2, 0.8]} c="#262a36" p={[0, 1.1, 0]} />
    {Array.from({ length: 9 }, (_, i) => (
      <group key={i} position={[0, 0.25 + i * 0.22, 0.41]}>
        <Box s={[0.86, 0.17, 0.05]} c={i % 3 === 1 ? "#3a4258" : "#2f3447"} o={false} />
        {[0, 1, 2, 3].map((k) => {
          const on = rr(i * 7 + k + Math.floor(f / (6 + k * 2)) * 0.37) > 0.45;
          return <Box key={k} s={[0.05, 0.05, 0.03]} c={on ? (k % 2 ? "#5dff9a" : "#38d0ff") : "#1b2230"} p={[-0.3 + k * 0.1, 0, 0.04]} o={false} />;
        })}
      </group>
    ))}
    <Box s={[0.9, 0.06, 0.82]} c="#161922" p={[0, 2.22, 0]} o={false} />
  </W>
);

/** Kabel semrawut: beberapa tabung melengkung lantai→meja */
export const KabelSemrawut: React.FC<PR & { n?: number }> = ({ n = 6, ...pr }) => {
  const geos = useMemo(() => Array.from({ length: n }, (_, i) => {
    const pts = [new THREE.Vector3(-1.2 + rr(i) * 0.6, 0.02, 0.4 * rr(i + 3)), new THREE.Vector3(-0.5 + rr(i + 1) * 0.5, 0.06 + rr(i + 2) * 0.1, -0.3 + rr(i + 5) * 0.8),
      new THREE.Vector3(0.3 + rr(i + 4) * 0.6, 0.5 * rr(i + 6), 0.1 - rr(i + 7) * 0.5), new THREE.Vector3(1.0 + rr(i + 8) * 0.5, 0.9 + rr(i + 9) * 0.3, -0.2 * rr(i))];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035 + rr(i + 11) * 0.02, 6, false);
  }), [n]);
  const cols = ["#161616", "#2a62c8", "#c8453a", "#e8c050", "#f2f2ee", "#2fa860"];
  return <W {...pr}>{geos.map((g, i) => <P key={i} g={g} c={cols[i % cols.length]} o={false} />)}</W>;
};

/** Neon tabung bertulisan (emissive; bloom menyalakannya) */
export const NeonHack: React.FC<PR & { text?: string; color?: string }> = ({ text = "HACK", color = "#c04bff", ...pr }) => (
  <W {...pr}>
    <Box s={[2.0, 0.7, 0.06]} c="#14121c" p={[0, 0, -0.04]} o={false} />
    <Tex w={1.9} h={0.6} k={`neon-${text}-${color}`} px={512} basic o={false} p={[0, 0, 0.0]}
      draw={(c, w, h) => { c.fillStyle = "#0c0a14"; c.fillRect(0, 0, w, h); c.shadowColor = color; c.shadowBlur = 28; c.fillStyle = color; c.font = `900 ${Math.round(h * 0.78)}px Impact, Inter, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h / 2); c.shadowBlur = 8; c.fillStyle = "#fff"; c.globalAlpha = 0.65; c.fillText(text, w / 2, h / 2); }} />
  </W>
);

export const PapanTulis: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[2.4, 1.5, 0.08]} c="#8a8a90" p={[0, 0.75, 0]} />
    <Tex w={2.2} h={1.3} k="papan-rencana" px={768} p={[0, 0.75, 0.05]}
      draw={(c, w, h) => { c.fillStyle = "#f4f4ee"; c.fillRect(0, 0, w, h); c.strokeStyle = "#2a62c8"; c.lineWidth = 6; c.fillStyle = "#2a62c8"; c.font = "800 70px Inter, sans-serif"; c.fillText("RENCANA", 40, 90);
        c.fillStyle = "#c8453a"; c.font = "700 46px Inter, sans-serif"; ["1. tebak password", "2. ???", "3. dapat wifi", "4. PROFIT"].forEach((t, i) => c.fillText(t, 50, 190 + i * 80));
        c.beginPath(); c.moveTo(w * 0.6, 130); c.lineTo(w * 0.9, 130); c.lineTo(w * 0.9, 330); c.lineTo(w * 0.7, 330); c.stroke(); c.strokeStyle = "#2fa860"; c.beginPath(); c.arc(w * 0.78, h * 0.72, 60, 0, 7); c.stroke(); }} />
  </W>
);

/** Kaleng minuman energi (gepeng=true: ringsek dan miring) */
export const KalengEnergi: React.FC<PR & { gepeng?: boolean }> = ({ gepeng = false, ...pr }) => (
  <W {...pr}>
    <group scale={gepeng ? [1.12, 0.62, 1.12] : 1} rotation={gepeng ? [0.1, 0, 0.3] : [0, 0, 0]}>
      <P g={G.cyl(0.16, 0.16, 0.5, 16)} c="#27e08a" position={[0, 0.25, 0]} />
      <P g={G.cyl(0.165, 0.165, 0.12, 16)} c="#d8dde6" position={[0, 0.52, 0]} o={false} />
      <P g={G.cyl(0.162, 0.162, 0.08, 16)} c="#d8dde6" position={[0, 0.02, 0]} o={false} />
      <Tex w={0.32} h={0.28} k="kaleng-energi" px={256} basic o={false} p={[0, 0.27, 0.165]}
        draw={(c, w, h) => { c.fillStyle = "#12331f"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffe14a"; c.font = `900 ${Math.round(h * 0.42)}px Impact, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ZAP!", w / 2, h * 0.5); }} />
    </group>
  </W>
);

export const CupMi: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.22, 0.15, 0.3, 14)} c="#f0eadc" position={[0, 0.15, 0]} />
    <P g={G.cyl(0.222, 0.222, 0.08, 14)} c="#d4453a" position={[0, 0.3, 0]} o={false} />
    <P g={G.cyl(0.2, 0.2, 0.02, 14)} c="#e8c258" position={[0, 0.335, 0]} o={false} />
    <Box s={[0.02, 0.18, 0.02]} c="#b8923a" p={[0.1, 0.36, 0]} r={[0, 0, 0.5]} o={false} />
  </W>
);

/** Dinding sticky notes: grid kertas warna-warni (satu draw call) */
export const StickyNotes: React.FC<PR & { cols?: number; rows?: number }> = ({ cols = 6, rows = 4, ...pr }) => {
  const items = useMemo(() => Array.from({ length: cols * rows }, (_, i) => ({ p: [(i % cols) * 0.3 - (cols - 1) * 0.15 + (rr(i) - 0.5) * 0.04, Math.floor(i / cols) * 0.3 + (rr(i + 5) - 0.5) * 0.04, 0] as Vec3, r: [0, 0, (rr(i + 2) - 0.5) * 0.35] as Vec3, c: ["#ffe14a", "#ff8fb1", "#7fe0ff", "#a8f08a", "#ffb35c"][Math.floor(rr(i + 9) * 5)] })), [cols, rows]);
  return <W {...pr}><Berulang g={G.box(0.26, 0.26, 0.01)} items={items} /></W>;
};

/** Router Wi-Fi: kotak, 3 antena, LED hijau berkedip (f) */
export const Router: React.FC<PR & { f?: number }> = ({ f = 0, ...pr }) => (
  <W {...pr}>
    <Box s={[0.9, 0.16, 0.55]} c="#e8e8ee" p={[0, 0.08, 0]} />
    {[-0.34, 0, 0.34].map((x, i) => <Box key={i} s={[0.05, 0.62, 0.05]} c="#2a2a32" p={[x, 0.45, -0.18]} r={[0, 0, (i - 1) * 0.18]} o={false} />)}
    {[0, 1, 2, 3, 4].map((i) => <Box key={i} s={[0.05, 0.03, 0.03]} c={rr(i + Math.floor(f / 5) * 0.7) > 0.3 ? "#4dff88" : "#18331f"} p={[-0.3 + i * 0.13, 0.12, 0.28]} o={false} />)}
  </W>
);

/** Antena parabola dari wajan: wajan cekung + tiang + kabel */
export const AntenaWajan: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.08, 1.4, 0.08]} c="#8a8a92" p={[0, 0.7, 0]} />
    <group position={[0, 1.5, 0]} rotation={[-0.5, 0.4, 0]}>
      <P g={G.dome(0.7, Math.PI * 0.42, 24)} c="#8e929c" position={[0, 0.0, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 0.5, 1]} />
      <Box s={[0.12, 0.7, 0.12]} c="#6a4a2a" p={[0, -0.55, 0]} o={false} />
      <Box s={[0.04, 0.5, 0.04]} c="#c8c8d0" p={[0, 0.3, 0]} o={false} />
    </group>
    <Box s={[0.5, 0.06, 0.5]} c="#5a5a62" p={[0, 0.03, 0]} o={false} />
  </W>
);

export const Jemuran: React.FC<PR> = (pr) => (
  <W {...pr}>
    {[-1.6, 1.6].map((x) => <Box key={x} s={[0.08, 2.0, 0.08]} c="#8a6a3a" p={[x, 1.0, 0]} />)}
    <Box s={[3.2, 0.02, 0.02]} c="#e6e6ea" p={[0, 1.9, 0]} o={false} />
    {Array.from({ length: 6 }, (_, i) => (
      <Box key={i} s={[0.3, 0.45, 0.04]} c={["#c8453a", "#3a7ac8", "#f2c94a", "#6bbf6a", "#f2f2ee", "#a86ad8"][i]} p={[-1.2 + i * 0.48, 1.65, 0]} r={[0, 0, (rr(i) - 0.5) * 0.12]} o={false} />
    ))}
  </W>
);

/** Kucing duduk (ekor bergoyang lewat f) */
export const Kucing: React.FC<PR & { f?: number; warna?: string }> = ({ f = 0, warna = "#e8923a", ...pr }) => (
  <W {...pr}>
    <P g={G.sph(0.3, 14, 10)} c={warna} position={[0, 0.3, 0]} scale={[1, 1.1, 1.2]} />
    <P g={G.sph(0.22, 14, 10)} c={warna} position={[0, 0.68, 0.18]} />
    {[-1, 1].map((d) => <P key={d} g={G.cone(0.08, 0.16, 6)} c={warna} position={[d * 0.12, 0.88, 0.16]} />)}
    {[-1, 1].map((d) => <P key={d} g={G.sph(0.03, 6, 5)} c="#111" position={[d * 0.08, 0.7, 0.38]} o={false} />)}
    <group position={[0, 0.2, -0.32]} rotation={[0.4, 0, Math.sin(f * 0.08) * 0.5]}><Box s={[0.07, 0.5, 0.07]} c={warna} p={[0, 0.25, 0]} r={[0, 0, 0]} /></group>
  </W>
);

export const GerobakBakso: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[1.6, 0.9, 0.9]} c="#c8453a" p={[0, 0.95, 0]} />
    <Box s={[1.7, 0.08, 1.0]} c="#f2f2ee" p={[0, 1.45, 0]} o={false} />
    <Box s={[1.2, 0.6, 0.06]} c="#f6e6b0" p={[0, 1.95, -0.4]} o={false} />
    <Tex w={1.1} h={0.5} k="bakso-sign" px={512} o={false} p={[0, 1.95, -0.36]} draw={label("BAKSO", "#f6e6b0", "#b02a20", "900 120px Impact, sans-serif", "#b02a20")} />
    {[-0.55, 0.55].map((x) => <P key={x} g={G.cyl(0.32, 0.32, 0.12, 18)} c="#2a2a32" position={[x, 0.32, 0.52]} rotation={[Math.PI / 2, 0, 0]} />)}
    <P g={G.cyl(0.32, 0.28, 0.25, 14)} c="#d8dde6" position={[0.3, 1.58, 0]} />
  </W>
);

export const KursiRotan: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.sph(0.55, 16, 10)} c="#b88a4a" position={[0, 0.7, 0]} scale={[1, 0.28, 0.9]} />
    <Box s={[0.9, 0.9, 0.08]} c="#a87a3a" p={[0, 1.05, -0.4]} r={[-0.15, 0, 0]} />
    {[-0.35, 0.35].map((x) => [-0.3, 0.3].map((z) => <Box key={`${x}${z}`} s={[0.06, 0.55, 0.06]} c="#7a5424" p={[x, 0.27, z]} o={false} />))}
  </W>
);

export const PiringAyam: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.34, 0.28, 0.05, 18)} c="#f6f4ee" position={[0, 0.03, 0]} />
    <P g={G.cap(0.1, 0.28, 8)} c="#d98a2a" position={[-0.08, 0.14, 0.02]} rotation={[0, 0, 1.2]} />
    <P g={G.cap(0.09, 0.24, 8)} c="#c87a22" position={[0.1, 0.13, -0.04]} rotation={[0.4, 0, -1.0]} />
    <P g={G.sph(0.09, 8, 6)} c="#f2f2e8" position={[0.0, 0.1, 0.16]} scale={[1.4, 0.7, 1.1]} o={false} />
    <P g={G.sph(0.05, 6, 5)} c="#6bbf6a" position={[0.2, 0.09, 0.1]} o={false} />
  </W>
);

/** Monitor hacker (prosedural): layar bertekstur kanvas — `layar` memilih isi */
export const MonitorHacker: React.FC<PR & { layar?: "denied" | "terminal" | "wifi" | "langganan" | "buffering" | "login"; n?: number; seed?: number; login?: LoginInfo }> = ({ layar = "terminal", n = 0, seed = 1, login, ...pr }) => {
  const draw = layar === "login" && login ? drawLogin(login) : layar === "denied" ? drawDenied(n) : layar === "wifi" ? drawWifi : layar === "langganan" ? drawLangganan : layar === "buffering" ? drawBuffering(n) : drawTerminal(seed);
  const key = layar === "login" && login ? `mon-login-${login.phase}-${login.typed}-${login.n}-${Math.round((login.p ?? 0) * 50)}-${login.cur ? 1 : 0}` : `mon-${layar}-${n}-${seed}`;
  return (
    <W {...pr}>
      <Box s={[1.5, 0.95, 0.1]} c="#1a1c26" p={[0, 0.95, 0]} />
      <Tex w={1.4} h={0.85} k={key} px={layar === "login" ? 768 : 512} basic o={false} p={[0, 0.95, 0.06]} draw={draw} />
      <Box s={[0.16, 0.4, 0.14]} c="#2a2d3a" p={[0, 0.3, -0.04]} o={false} />
      <Box s={[0.7, 0.05, 0.4]} c="#2a2d3a" p={[0, 0.03, 0]} o={false} />
    </W>
  );
};

/** Sarung tinju merah (properti gantung/cadangan) */
export const SarungTinju: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.sph(0.22, 14, 10)} c="#d4262c" position={[0, 0.25, 0]} scale={[1, 1, 0.9]} />
    <P g={G.sph(0.11, 10, 8)} c="#d4262c" position={[0.18, 0.32, 0.06]} />
    <P g={G.cyl(0.13, 0.13, 0.14, 12)} c="#f4f0ea" position={[0, 0.02, 0]} o={false} />
    <Box s={[0.02, 0.25, 0.02]} c="#6a4a2a" p={[0, 0.6, 0]} o={false} />
  </W>
);
