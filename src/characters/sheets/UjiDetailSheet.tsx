/* UJI DETAIL (belum standar): sebelum vs sesudah — rambut bergradasi + helai + jumput poni, lengan lentur, badan bergoyang. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK, RetroParams, drawRetro } from "../drawRetro";
import { MARSHALL } from "../../videos/marshall/cast";

const Fig: React.FC<{ p: RetroParams; w?: number }> = ({ p, w = 200 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); drawRetro(c, { light: 1, ...p }); });
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};
const cell: React.CSSProperties = { textAlign: "center", background: "rgba(250,248,240,0.8)", border: "2px solid #22160f33", borderRadius: 10, padding: 4, fontSize: 18 };
const B = { ...MARSHALL, hat: "none", expr: "senang" } as RetroParams;
const HAIR: [RetroParams["hair"], string, RetroParams["view"]][] = [["cap", "#3a2418", "front"], ["side", "#5a3a22", "front"], ["bob", "#2a1a14", "front"], ["bun", "#6b4428", "front"], ["cap", "#3a2418", "sideR"]];

export const SheetUjiDetail: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#e9d6b8, #f4ead8 70%, #d9c3a0)", fontFamily: "Inter, sans-serif", color: INK, padding: "10px 16px" }}>
    <div style={{ fontSize: 28, fontWeight: 900 }}>RAMBUT — atas: sekarang · bawah: detail (gradasi + helai + kilau + jumput poni)</div>
    {[false, true].map((d) => (
      <div key={String(d)} style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginTop: 6 }}>
        {HAIR.map(([h, col, v], i) => <div key={i} style={cell}><Fig p={{ ...B, hair: h, hairColor: col, view: v, rambutDetail: d }} /><b>{h}{v === "sideR" ? " (samping)" : ""}</b></div>)}
      </div>
    ))}
    <div style={{ fontSize: 28, fontWeight: 900, marginTop: 10 }}>LENGAN LENTUR (lentur 0 → 0,5 → 1) & BADAN BERGOYANG (goyang −1 · 0 · +1)</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, marginTop: 6 }}>
      {[0, 0.5, 1].map((l) => <div key={l} style={cell}><Fig w={170} p={{ ...B, rambutDetail: true, armL: [-70, -60], armR: [40, 50], lentur: l, expr: "tertawa" }} /><b>lentur {l}</b></div>)}
      {[-1, 0, 1].map((g) => <div key={g} style={cell}><Fig w={170} p={{ ...B, rambutDetail: true, lentur: 0.7, armL: [-30, 20], armR: [30, -20], goyang: g, expr: "kaget" }} /><b>goyang {g}</b></div>)}
    </div>
  </AbsoluteFill>
);

/** Perbesaran kepala: sekarang vs detail. */
const Head: React.FC<{ p: RetroParams }> = ({ p }) => (
  <div style={{ width: 380, height: 380, overflow: "hidden", position: "relative", ...cell, padding: 0 }}>
    <div style={{ position: "absolute", left: -110, top: -170 }}><Fig w={600} p={p} /></div>
  </div>
);
export const SheetUjiDetailZoom: React.FC = () => (
  <AbsoluteFill style={{ background: "#efe3cc", fontFamily: "Inter, sans-serif", color: INK, padding: 12 }}>
    {[false, true].map((d) => (
      <div key={String(d)} style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        {HAIR.map(([h, col, v], i) => <Head key={i} p={{ ...B, hair: h, hairColor: col, view: v, rambutDetail: d }} />)}
      </div>
    ))}
  </AbsoluteFill>
);
