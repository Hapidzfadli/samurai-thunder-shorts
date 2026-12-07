/* Uji pose badan hidup: sikap, gestur (puncak), siklus jalan. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK, RetroParams, drawRetro } from "../drawRetro";
import { BodyOpts, Gesture, STANCES, Stance, bodyAt } from "../bodyLife";
import { faceAt } from "../faceLife";
import { MARSHALL } from "../../videos/marshall/cast";

const Fig: React.FC<{ p: RetroParams; w?: number }> = ({ p, w = 150 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); drawRetro(c, { ...p, view: "front", light: 1 }); });
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};
const cell: React.CSSProperties = { textAlign: "center", background: "rgba(250,248,240,0.75)", border: "2px solid #22160f33", borderRadius: 10, padding: 4 };

const pose = (o: BodyOpts, f: number, mood: "datar" | "sombong" | "nyengir" | "kaget" | "senang" = "datar"): RetroParams => ({
  ...MARSHALL, ...bodyAt(f, o), ...faceAt(f, { moods: [[0, mood]], seed: 2 }),
} as RetroParams);

export const SheetBadanHidup: React.FC = () => {
  const stances = Object.keys(STANCES) as Stance[];
  const gest: [Gesture[1], number][] = [["emph", 0.13], ["shrug", 0.13], ["cheer", 0.5], ["wave", 0.5], ["think", 0.5]];
  const walkO: BodyOpts = { stances: [[0, "tegak"]], walk: { from: 20, to: 200 } };
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#d6e4e0, #eaf1ec 70%, #b8cfc6)", fontFamily: "Inter, sans-serif", color: INK, padding: "10px 16px" }}>
      <div style={{ fontSize: 24, fontWeight: 900 }}>SIKAP BERDIRI (berat badan berpindah, f=90)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4 }}>
        {stances.map((s) => <div key={s} style={cell}><Fig p={pose({ stances: [[0, s]], seed: 1 }, 90, s === "sombong" ? "sombong" : s === "senang" ? "senang" : "datar")} /><b>{s}</b></div>)}
      </div>
      <div style={{ fontSize: 24, fontWeight: 900, marginTop: 6 }}>GESTUR (di puncak)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4 }}>
        {gest.map(([k, u]) => <div key={k} style={cell}><Fig p={pose({ stances: [[0, "tegak"]], gestures: [[60, k, 1]], seed: 1 }, 60 + Math.round(u * 60), k === "cheer" ? "nyengir" : k === "shrug" ? "kaget" : "datar")} /><b>{k}</b></div>)}
      </div>
      <div style={{ fontSize: 24, fontWeight: 900, marginTop: 6 }}>JALAN BERBOBOT (8 frame dalam satu siklus, ancang-ancang di 8f)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 4 }}>
        {[8, 30, 38, 46, 54, 62, 70, 205].map((f) => <div key={f} style={cell}><Fig w={112} p={pose(walkO, f)} /><b style={{ fontSize: 13 }}>{f === 8 ? "ancang" : f === 205 ? "berhenti" : `${f}f`}</b></div>)}
      </div>
    </AbsoluteFill>
  );
};
