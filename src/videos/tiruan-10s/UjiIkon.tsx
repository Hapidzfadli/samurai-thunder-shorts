/* Uji: ikon vektor dari web (Iconify · game-icons, CC BY 3.0 — Delapouite/Lorc) dipadukan dengan tokoh 2D gaya acuan. */
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { gambar2d, REF_BRIT_TENANG, type Pose2 } from "./gambar2d";
import axe from "./ikon/axe.json";
import tree from "./ikon/tree.json";
import zep from "./ikon/zep.json";

const INK = "#2a1b16";
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** ikon → stiker bergaya tokoh: garis tepi tebal bergoyang, isi gradien hangat→lavender, bayangan jatuh */
const stiker = (c: CanvasRenderingContext2D, d: string, x: number, y: number, size: number, rot: number, warna: [string, string], skala: number) => {
  const p = new Path2D(d);
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(skala, skala); const k = size / 512; c.scale(k, k); c.translate(-256, -256);
  c.shadowColor = "rgba(60,40,90,.35)"; c.shadowBlur = 18; c.shadowOffsetY = 14;
  c.lineJoin = "round"; c.strokeStyle = INK; c.lineWidth = 46; c.stroke(p);      // tepi tebal (di luar isi)
  c.shadowColor = "transparent";
  const g = c.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, warna[0]); g.addColorStop(1, warna[1]);
  c.fillStyle = g; c.fill(p);
  c.restore();
};

export const UjiIkon: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext("2d")!;
    c.clearRect(0, 0, cv.width, cv.height);
    // tanah
    const g = c.createLinearGradient(0, 700, 0, 1280); g.addColorStop(0, "#b9694f"); g.addColorStop(1, "#6a3d34"); c.fillStyle = g; c.fillRect(0, 700, 720, 580);
    // tokoh
    const pose: Pose2 = { ...REF_BRIT_TENANG, head: [13, -100 + Math.sin(f * 0.15)], tool: undefined, rArm: [68, 40, 120, 90, 150, 60, 170, 20] };
    c.save(); c.translate(360, 560); c.scale(0.6, 0.6); gambar2d(c, pose); c.restore();
    // ikon muncul bergantian (pegas), melayang
    const pop = (t0: number) => { const u = (f - t0) / 12; return u <= 0 ? 0 : 1 + Math.sin(Math.min(u, 1) * Math.PI) * 0.25 * (u < 1 ? 1 : 0) * ease(u); };
    const mel = (a: number) => Math.sin(f * 0.1 + a) * 8;
    stiker(c, tree, 160, 330 + mel(0), 280, -0.12, ["#e9c77a", "#7a6a9c"], pop(6) * ease((f - 6) / 6));
    stiker(c, axe, 590, 250 + mel(1), 220, 0.35, ["#ffd36a", "#8a6a8c"], pop(18) * ease((f - 18) / 6));
    stiker(c, zep, 400, 150 + mel(2), 260, -0.08, ["#f0cf8e", "#8d7aa8"], pop(30) * ease((f - 30) / 6));
  });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#2e78d9,#d8dbe9 60%,#f0c9a0)" }}>
      <canvas ref={ref} width={720} height={1280} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
