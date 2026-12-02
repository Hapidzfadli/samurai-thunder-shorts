/* Lembar GERAKAN tokoh retro: tiap baris = satu aksi, 8 frame dari awal ke akhir (kamera 2D, tokoh di tempat). */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { RetroParams, drawRetro } from "./three/drawRetro";
import { ACTIONS, Action, BASE_FRONT, BASE_SIDE, Prop } from "./three/retroMotion";
import { JONI, WATI, HARYO } from "./UjiGayaRetro";

const INK = "#22160f";
const GROUND = 960;

const drawProp = (c: CanvasRenderingContext2D, pr: Prop) => {
  const [x, y] = pr.at; const z = pr.size ?? 1;
  c.save(); c.translate(x, y); c.rotate(pr.rot ?? 0); c.lineJoin = "round"; c.lineWidth = 8; c.strokeStyle = INK;
  if (pr.kind === "ball") { c.fillStyle = "#e0463a"; c.beginPath(); c.arc(0, -4, 30 * z, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#f6ead2"; c.lineWidth = 6; c.beginPath(); c.arc(0, -4, 30 * z, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(0, -4, 30 * z, Math.PI - 0.9, Math.PI + 0.9); c.stroke(); }
  if (pr.kind === "box") { c.fillStyle = "#c8803a"; c.fillRect(-46 * z, -38 * z, 92 * z, 76 * z); c.strokeRect(-46 * z, -38 * z, 92 * z, 76 * z); c.fillStyle = "#e8c890"; c.fillRect(-9 * z, -38 * z, 18 * z, 76 * z); c.lineWidth = 4; c.strokeRect(-9 * z, -38 * z, 18 * z, 76 * z); }
  if (pr.kind === "crate") { c.fillStyle = "#a8683a"; c.fillRect(-52 * z, -52 * z, 104 * z, 104 * z); c.strokeRect(-52 * z, -52 * z, 104 * z, 104 * z); c.lineWidth = 5; c.beginPath(); c.moveTo(-52 * z, -52 * z); c.lineTo(52 * z, 52 * z); c.moveTo(52 * z, -52 * z); c.lineTo(-52 * z, 52 * z); c.stroke(); }
  if (pr.kind === "chair") {
    // kursi samping: dudukan, sandaran di BELAKANG (kiri), 4 kaki sampai lantai
    c.fillStyle = "#2f6f6a"; c.fillRect(-52, -10, 112, 22); c.strokeRect(-52, -10, 112, 22);
    c.fillRect(-64, -150, 22, 150); c.strokeRect(-64, -150, 22, 150);
    c.strokeStyle = "#5a3a2a"; c.lineWidth = 12; const fl = GROUND - y;
    c.beginPath(); c.moveTo(-46, 12); c.lineTo(-52, fl); c.moveTo(50, 12); c.lineTo(56, fl); c.stroke();
  }
  c.restore();
};

const Frame: React.FC<{ act: Action; t: number; who: RetroParams; w: number }> = ({ act, t, who, w }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 600, 1000);
    const base = act.view === "side" ? BASE_SIDE : BASE_FRONT;
    const P: RetroParams = { ...who, ...base, light: -1, expr: "nyengir", ...act.pose(t) } as RetroParams;
    const props = act.props ? act.props(t, P) : [];
    // lantai + bayangan
    c.fillStyle = "rgba(90,50,70,0.28)"; c.beginPath(); c.ellipse(act.view === "side" ? 250 : 300, GROUND + 2, 150, 20, 0, 0, 7); c.fill();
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
          <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 2 }}>{a.label} <span style={{ fontSize: 22, fontWeight: 600, opacity: 0.7 }}>· {a.dur} frame{a.loop ? " (siklus)" : ""}</span></div>
          <div style={{ display: "flex", gap: 0 }}>
            {Array.from({ length: N }, (_, i) => {
              const t = a.loop ? (i / N) * a.dur : (i / (N - 1)) * a.dur;
              return <div key={i} style={{ position: "relative" }}><Frame act={a} t={t} who={model} w={W} /><div style={{ position: "absolute", left: 6, bottom: 4, fontSize: 18, fontWeight: 700, opacity: 0.7 }}>{Math.round(t)}f</div></div>;
            })}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
