/* Lembar GERAKAN tokoh retro: tiap baris = satu aksi, 8 frame dari awal ke akhir (kamera 2D, tokoh di tempat). */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK } from "../../engine/primitives";
import { RetroParams, drawRetro } from "../drawRetro";
import { ACTIONS, Action, BASE_FRONT, BASE_SIDE } from "../retroMotion";
import { drawProp } from "../props2d";

export { drawProp };
import { HARYO, JONI, WATI } from "./StyleGuideRetro";

const GROUND = 960;

export const Frame: React.FC<{ act: Action; t: number; who: RetroParams; w: number }> = ({ act, t, who, w }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 600, 1000);
    const base = act.view === "side" ? BASE_SIDE : BASE_FRONT;
    const P: RetroParams = { ...who, ...base, light: -1, expr: "nyengir", ...act.pose(t) } as RetroParams;
    const props = act.props ? act.props(t, P) : [];
    c.fillStyle = "rgba(90,50,70,0.28)";
    c.beginPath();
    c.ellipse(act.view === "side" ? 250 : 300, GROUND + 2, 150, 20, 0, 0, 7);
    c.fill();
    props.filter((q) => q.layer === "back").forEach((q) => drawProp(c, q));
    drawRetro(c, P);
    props.filter((q) => q.layer !== "back").forEach((q) => drawProp(c, q));
  }, [act, t, who]);
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};

const PARTS: string[][] = [
  ["walk", "run", "walkaway", "walkcome", "jump"],
  ["sit", "crouch", "kneel", "pick", "throw"],
  ["carry", "carrywalk", "push", "point", "wave"],
  ["cheer", "startle"],
];
const N = 8;

export const SheetGerakRetro: React.FC<{ part?: number; who?: "joni" | "wati" | "haryo" }> = ({ part = 0, who = "joni" }) => {
  const W = 260;
  const model = who === "wati" ? WATI : who === "haryo" ? HARYO : JONI;
  const acts = PARTS[part].map((id) => ACTIONS.find((a) => a.id === id)!);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 80%, #c87058)", fontFamily: "Inter, sans-serif", color: INK }}>
      {acts.map((a, r) => (
        <div key={a.id} style={{ position: "absolute", left: 20, top: 14 + r * 482, width: 2360 }}>
          <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 2 }}>
            {a.label}{" "}
            <span style={{ fontSize: 22, fontWeight: 600, opacity: 0.7 }}>
              · {a.dur} frame{a.loop ? " (siklus)" : ""}
            </span>
          </div>
          <div style={{ display: "flex", gap: 0 }}>
            {Array.from({ length: N }, (_, i) => {
              const t = a.loop ? (i / N) * a.dur : (i / (N - 1)) * a.dur;
              return (
                <div key={i} style={{ position: "relative" }}>
                  <Frame act={a} t={t} who={model} w={W} />
                  <div style={{ position: "absolute", left: 6, bottom: 4, fontSize: 18, fontWeight: 700, opacity: 0.7 }}>{Math.round(t)}f</div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
