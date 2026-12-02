/* Sisipan 2D layar penuh: foto ibu (rindu rumah) + papan tiket mahal dicoret + stempel. 72 frame; tampil di real f=130..202 setelah semua 5 paku selesai dipalu. */
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { drawPhoto } from "./PratinjauKotak";

export const INSERT_FRAMES = 72;
const Photo: React.FC = () => {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = r.current!.getContext("2d")!; drawPhoto(c, 512, 640); }, []);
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
      <div style={{ position: "absolute", left: 284, top: 240, transform: `rotate(-3deg) scale(${1 + 0.04 * e(0, INSERT_FRAMES)})`, opacity: e(0, 8) }}><Photo /></div>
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
