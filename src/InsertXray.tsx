/* Sisipan 2D layar penuh: layar sinar-X fosfor hijau, siluet orang meringkuk di dalam peti, alarm. 80 frame. */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export const XRAY_FRAMES = 80;
export const InsertXray: React.FC = () => {
  const f = useCurrentFrame();
  const e = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scan = e(4, 34);
  const sil = e(30, 42);
  const blink = Math.floor(f / 5) % 2 === 0;
  const g = "#5aff7a";
  const W = 1080, H = 1920, bx = 140, by = 560, bw = 800, bh = 640;
  return (
    <AbsoluteFill style={{ background: "#041a0c", fontFamily: "Courier New, monospace", color: g }}>
      <div style={{ position: "absolute", inset: 60, border: `10px solid ${g}`, borderRadius: 60, boxShadow: `0 0 60px ${g}66 inset` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontSize: 70, fontWeight: 900, letterSpacing: 4, textShadow: `0 0 18px ${g}` }}>SINAR-X · BEA CUKAI</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, textAlign: "center", fontSize: 54, opacity: 0.85 }}>PETI NO. 4471 · "KOMPUTER"</div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <rect x={bx} y={by} width={bw} height={bh} fill="none" stroke={g} strokeWidth={8} strokeDasharray="22 12" />
        {[0.25, 0.5, 0.75].map((k) => <line key={k} x1={bx + bw * k} y1={by} x2={bx + bw * k} y2={by + bh} stroke={g} strokeOpacity={0.18} strokeWidth={3} />)}
        {/* isi peti: kotak/kabel */}
        <rect x={bx + 40} y={by + bh - 90} width={170} height={60} fill="none" stroke={g} strokeOpacity={0.5} strokeWidth={5} />
        <rect x={bx + bw - 220} y={by + bh - 130} width={180} height={100} fill="none" stroke={g} strokeOpacity={0.5} strokeWidth={5} />
        {/* siluet orang meringkuk */}
        <g opacity={sil} stroke={g} strokeWidth={9} fill={`${g}33`} style={{ filter: `drop-shadow(0 0 14px ${g})` }}>
          <circle cx={bx + 360} cy={by + 250} r={78} />
          <path d={`M ${bx + 300} ${by + 320} Q ${bx + 250} ${by + 470} ${bx + 340} ${by + 560} L ${bx + 520} ${by + 560} Q ${bx + 580} ${by + 430} ${bx + 430} ${by + 320} Z`} />
          <path d={`M ${bx + 330} ${by + 430} L ${bx + 450} ${by + 470} L ${bx + 440} ${by + 560}`} fill="none" />
        </g>
        {/* garis pindai */}
        <rect x={bx - 20} y={by + (bh - 8) * scan - 4} width={bw + 40} height={8} fill={g} opacity={scan < 1 ? 0.9 : 0} style={{ filter: `drop-shadow(0 0 18px ${g})` }} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", fontSize: 150, fontWeight: 900, color: "#ff4636", opacity: sil > 0.5 && blink ? 1 : 0.12, textShadow: "0 0 30px #ff4636", transform: `scale(${1 + 0.08 * (1 - sil)})` }}>ALARM!</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1540, textAlign: "center", fontSize: 72, opacity: sil }}>TERDETEKSI: 1 ORANG</div>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.0) 0 6px, rgba(0,0,0,0.22) 6px 8px)", mixBlendMode: "multiply" }} />
    </AbsoluteFill>
  );
};
