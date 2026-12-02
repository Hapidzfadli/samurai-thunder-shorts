import React from "react";
import { AbsoluteFill } from "remotion";
import { ACTIONS } from "./three/retroMotion";
import { Frame } from "./SheetGerakRetro";
import { BRYN, SEAMUS, DARA, MARLA, HANK } from "./CastKotak";
import { RetroParams } from "./three/drawRetro";

const ROWS: [string, RetroParams, string][][] = [
  [["sneeze", BRYN, "Bryn"], ["jackbox", BRYN, "Bryn"], ["curl", BRYN, "Bryn"], ["hammer", SEAMUS, "Seamus"]],
  [["carrycrate", DARA, "Dara"], ["push", DARA, "Dara"], ["pry", HANK, "Pak Hank"], ["startle", HANK, "Pak Hank"]],
  [["throwpaper", BRYN, "Bryn"], ["crouch", BRYN, "Bryn"], ["point", MARLA, "Bu Marla"], ["run", HANK, "Pak Hank"]],
];
export const SheetAksiKotak: React.FC<{ part?: number }> = ({ part = 0 }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 80%, #c87058)", fontFamily: "Inter, sans-serif", color: "#22160f" }}>
    {ROWS[part].map(([id, who, nm], r) => {
      const a = ACTIONS.find((x) => x.id === id)!;
      return (
        <div key={id} style={{ position: "absolute", left: 20, top: 14 + r * 482, width: 2360 }}>
          <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 2 }}>{a.label} <span style={{ fontSize: 22, fontWeight: 600, opacity: 0.7 }}>· {nm} · {a.dur} frame{a.loop ? " (siklus)" : ""}</span></div>
          <div style={{ display: "flex" }}>
            {Array.from({ length: 8 }, (_, i) => { const t = a.loop ? (i / 8) * a.dur : (i / 7) * a.dur; return <div key={i} style={{ position: "relative" }}><Frame act={a} t={t} who={who} w={260} /><div style={{ position: "absolute", left: 6, bottom: 4, fontSize: 18, fontWeight: 700, opacity: 0.7 }}>{Math.round(t)}f</div></div>; })}
          </div>
        </div>
      );
    })}
  </AbsoluteFill>
);
