/* Lapisan gaya komik untuk hook: garis kecepatan manga + teks onomatope (CRUNCH!/KRAK!/GLEK!). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

const W = 1080, H = 1920;
const rnd = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

/** garis kecepatan radial (manga) — berkedip tiap 2 frame, kuat di frame awal & tiap gigitan */
const GarisKecepatan: React.FC<{ f: number }> = ({ f }) => {
  const hit = [0, 30, 48, 66, 84].reduce((m, b) => Math.max(m, f >= b && f < b + 14 ? 1 - (f - b) / 14 : 0), 0);
  const base = f < 34 ? 0.9 : 0;
  const a = Math.max(base, hit * 0.85);
  if (a < 0.03) return null;
  const seed = Math.floor(f / 2);
  const cx = W / 2, cy = 760;
  const tris = Array.from({ length: 44 }, (_, i) => {
    const ang = (i / 44) * Math.PI * 2 + rnd(i, seed) * 0.08;
    const w = 0.02 + rnd(i + 5, seed) * 0.03;
    const r0 = 430 + rnd(i + 9, seed) * 140, r1 = 1500;
    const p = (r: number, d: number) => `${cx + Math.cos(ang + d) * r},${cy + Math.sin(ang + d) * r * 1.25}`;
    return <polygon key={i} points={`${p(r0, 0)} ${p(r1, -w)} ${p(r1, w)}`} fill="#1b1410" />;
  });
  return <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: a }}>{tris}</svg>;
};

const Teks: React.FC<{ f: number; at: number; text: string; x: number; y: number; rot: number; size?: number; hold?: number }> = ({ f, at, text, x, y, rot, size = 190, hold = 34 }) => {
  const t = f - at;
  if (t < 0 || t > hold + 8) return null;
  const pop = t < 6 ? 0.3 + 0.95 * (t / 6) : t < 10 ? 1.25 - 0.25 * ((t - 6) / 4) : 1;
  const out = t > hold ? 1 - (t - hold) / 8 : 1;
  const jit = t < hold ? Math.sin(t * 2.3) * 4 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y + jit, transform: `rotate(${rot}deg) scale(${pop * out})`, transformOrigin: "left center", opacity: out,
      fontFamily: "Impact, 'Arial Black', sans-serif", fontWeight: 900, fontSize: size, letterSpacing: 2, color: "#ffd21f", whiteSpace: "nowrap",
      WebkitTextStroke: "16px #1b1410", paintOrder: "stroke fill", textShadow: "8px 10px 0 rgba(27,20,16,0.85)" }}>{text}</div>
  );
};

export const KomikLotito: React.FC = () => {
  const f = useCurrentFrame();
  if (f > 160) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <GarisKecepatan f={f} />
      <Teks f={f} at={34} text="CRUNCH!" x={90} y={470} rot={-8} />
      <Teks f={f} at={74} text="KRAK!" x={560} y={430} rot={7} size={150} hold={22} />
      <Teks f={f} at={118} text="GLEK!" x={70} y={470} rot={-6} size={150} hold={30} />
    </AbsoluteFill>
  );
};
