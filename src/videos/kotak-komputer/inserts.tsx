/* ================================================================== */
/* Sisipan 2D layar penuh untuk "KOTAK KOMPUTER ITU BERSIN":          */
/*   - InsertRindu: foto ibu + papan tiket mahal dicoret + stempel.   */
/*   - InsertXray: layar sinar-X bea cukai + siluet orang + alarm.    */
/* ================================================================== */
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { drawPhoto } from "../../style/textures";

export const INSERT_FRAMES = 72;

const Photo: React.FC = () => {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = r.current!.getContext("2d")!;
    drawPhoto(c, 512, 640);
  }, []);
  return <canvas ref={r} width={512} height={640} style={{ width: 512, height: 640, border: "18px solid #f4ead2", boxShadow: "0 24px 0 rgba(34,22,15,0.35)" }} />;
};

export const InsertRindu: React.FC = () => {
  const f = useCurrentFrame();
  const e = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ink = "#22160f";
  const strike = e(32, 42);
  const stamp = e(46, 52);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#f6d9a8,#e9b77a)", fontFamily: "Anton, Impact, sans-serif", color: ink }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 90, textAlign: "center", fontSize: 92, WebkitTextStroke: "0px", opacity: e(0, 6) }}>RINDU RUMAH</div>
      <div style={{ position: "absolute", left: 284, top: 240, transform: `rotate(-3deg) scale(${1 + 0.04 * e(0, INSERT_FRAMES)})`, opacity: e(0, 8) }}>
        <Photo />
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1030, height: 400, background: "#1f3a2e", border: "14px solid #5a3b22", boxShadow: "0 18px 0 rgba(34,22,15,0.4)", opacity: e(16, 24), transform: `translateY(${(1 - e(16, 24)) * 60}px)` }}>
        <div style={{ color: "#f8f1d8", fontSize: 70, textAlign: "center", marginTop: 26 }}>TIKET LONDON</div>
        <div style={{ position: "relative", color: "#ffd35a", fontSize: 130, textAlign: "center", marginTop: 20 }}>
          $ 2.300
          <div style={{ position: "absolute", left: 330, top: 100, height: 14, width: 400 * strike, background: "#e23b2e", transform: "rotate(-4deg)" }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 120, top: 1500, transform: `rotate(-8deg) scale(${1.7 - 0.7 * stamp})`, opacity: stamp, border: "16px solid #d62d20", color: "#d62d20", fontSize: 120, padding: "8px 30px" }}>TERLALU MAHAL</div>
    </AbsoluteFill>
  );
};

export const XRAY_FRAMES = 80;

export const InsertXray: React.FC = () => {
  const f = useCurrentFrame();
  const e = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scan = e(4, 34);
  const sil = e(30, 42);
  const blink = Math.floor(f / 5) % 2 === 0;
  const g = "#5aff7a";
  const W = 1080;
  const H = 1920;
  const bx = 140;
  const by = 560;
  const bw = 800;
  const bh = 640;
  return (
    <AbsoluteFill style={{ background: "#041a0c", fontFamily: "Courier New, monospace", color: g }}>
      <div style={{ position: "absolute", inset: 60, border: `10px solid ${g}`, borderRadius: 60, boxShadow: `0 0 60px ${g}66 inset` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontSize: 70, fontWeight: 900, letterSpacing: 4, textShadow: `0 0 18px ${g}` }}>SINAR-X · BEA CUKAI</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, textAlign: "center", fontSize: 54, opacity: 0.85 }}>PETI NO. 4471 · "KOMPUTER"</div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <rect x={bx} y={by} width={bw} height={bh} fill="none" stroke={g} strokeWidth={8} strokeDasharray="22 12" />
        {[0.25, 0.5, 0.75].map((k) => (
          <line key={k} x1={bx + bw * k} y1={by} x2={bx + bw * k} y2={by + bh} stroke={g} strokeOpacity={0.18} strokeWidth={3} />
        ))}
        <rect x={bx + 40} y={by + bh - 90} width={170} height={60} fill="none" stroke={g} strokeOpacity={0.5} strokeWidth={5} />
        <rect x={bx + bw - 220} y={by + bh - 130} width={180} height={100} fill="none" stroke={g} strokeOpacity={0.5} strokeWidth={5} />
        <g opacity={sil} stroke={g} strokeWidth={9} fill={`${g}33`} style={{ filter: `drop-shadow(0 0 14px ${g})` }}>
          <circle cx={bx + 360} cy={by + 250} r={78} />
          <path d={`M ${bx + 300} ${by + 320} Q ${bx + 250} ${by + 470} ${bx + 340} ${by + 560} L ${bx + 520} ${by + 560} Q ${bx + 580} ${by + 430} ${bx + 430} ${by + 320} Z`} />
          <path d={`M ${bx + 330} ${by + 430} L ${bx + 450} ${by + 470} L ${bx + 440} ${by + 560}`} fill="none" />
        </g>
        <rect x={bx - 20} y={by + (bh - 8) * scan - 4} width={bw + 40} height={8} fill={g} opacity={scan < 1 ? 0.9 : 0} style={{ filter: `drop-shadow(0 0 18px ${g})` }} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1235, textAlign: "center", fontSize: 120, fontWeight: 900, color: "#ff4636", opacity: sil > 0.5 && blink ? 1 : 0.12, textShadow: "0 0 30px #ff4636", transform: `scale(${1 + 0.08 * (1 - sil)})` }}>ALARM!</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 345, textAlign: "center", fontSize: 60, opacity: sil }}>TERDETEKSI: 1 ORANG</div>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.0) 0 6px, rgba(0,0,0,0.22) 6px 8px)", mixBlendMode: "multiply" }} />
    </AbsoluteFill>
  );
};
