/* Lembar GERAKAN tokoh retro: tiap baris = satu aksi, 8 frame dari awal ke akhir (kamera 2D, tokoh di tempat). */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK } from "../../engine/primitives";
import { RetroParams, drawRetro } from "../drawRetro";
import { ACTIONS, Action, BASE_FRONT, BASE_SIDE, Prop } from "../retroMotion";
import { HARYO, JONI, WATI } from "./StyleGuideRetro";

const GROUND = 960;

export const drawProp = (c: CanvasRenderingContext2D, pr: Prop) => {
  const [x, y] = pr.at;
  const z = pr.size ?? 1;
  c.save();
  c.translate(x, y);
  c.rotate(pr.rot ?? 0);
  c.lineJoin = "round";
  c.lineWidth = 8;
  c.strokeStyle = INK;
  if (pr.kind === "ball") {
    c.fillStyle = "#e0463a";
    c.beginPath();
    c.arc(0, -4, 30 * z, 0, 7);
    c.fill();
    c.stroke();
    c.strokeStyle = "#f6ead2";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, -4, 30 * z, -0.9, 0.9);
    c.stroke();
    c.beginPath();
    c.arc(0, -4, 30 * z, Math.PI - 0.9, Math.PI + 0.9);
    c.stroke();
  }
  if (pr.kind === "box") {
    c.fillStyle = "#c8803a";
    c.fillRect(-46 * z, -38 * z, 92 * z, 76 * z);
    c.strokeRect(-46 * z, -38 * z, 92 * z, 76 * z);
    c.fillStyle = "#e8c890";
    c.fillRect(-9 * z, -38 * z, 18 * z, 76 * z);
    c.lineWidth = 4;
    c.strokeRect(-9 * z, -38 * z, 18 * z, 76 * z);
  }
  if (pr.kind === "crate") {
    c.fillStyle = "#a8683a";
    c.fillRect(-52 * z, -52 * z, 104 * z, 104 * z);
    c.strokeRect(-52 * z, -52 * z, 104 * z, 104 * z);
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-52 * z, -52 * z);
    c.lineTo(52 * z, 52 * z);
    c.moveTo(52 * z, -52 * z);
    c.lineTo(-52 * z, 52 * z);
    c.stroke();
  }
  if (pr.kind === "crateCut") {
    const w = 400;
    const h = 320;
    c.fillStyle = "#c89a62";
    c.fillRect(-w / 2, -h, w, h);
    c.lineWidth = 8;
    c.strokeRect(-w / 2, -h, w, h);
    c.lineWidth = 4;
    [0.2, 0.4, 0.6, 0.8].forEach((f) => {
      c.beginPath();
      c.moveTo(-w / 2, -h * f);
      c.lineTo(w / 2, -h * f);
      c.stroke();
    });
    c.fillStyle = "rgba(40,24,40,0.35)";
    c.fillRect(-w / 2, -h, w, h);
    c.lineWidth = 12;
    c.strokeStyle = "#8a5a30";
    c.strokeRect(-w / 2, -h, w, h);
  }
  if (pr.kind === "hammer") {
    c.strokeStyle = INK;
    c.lineWidth = 8;
    c.fillStyle = "#a86a3a";
    c.fillRect(-9, 0, 18, 120 * z);
    c.strokeRect(-9, 0, 18, 120 * z);
    c.fillStyle = "#8a8e98";
    c.fillRect(-34 * z, 112 * z, 68 * z, 30 * z);
    c.strokeRect(-34 * z, 112 * z, 68 * z, 30 * z);
  }
  if (pr.kind === "crowbar") {
    c.strokeStyle = INK;
    c.lineWidth = 8;
    c.fillStyle = "#c8383a";
    c.fillRect(-8, -10, 16, 170 * z);
    c.strokeRect(-8, -10, 16, 170 * z);
    c.beginPath();
    c.moveTo(0, 160 * z);
    c.lineTo(34 * z, 190 * z);
    c.lineTo(26 * z, 176 * z);
    c.stroke();
  }
  if (pr.kind === "paper") {
    c.fillStyle = "#f4ead8";
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rr = (22 + (i % 2) * 7) * z;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr - 4);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-10, -8);
    c.lineTo(6, 4);
    c.stroke();
  }
  if (pr.kind === "flash") {
    c.fillStyle = "rgba(255,240,150,0.45)";
    c.beginPath();
    c.moveTo(0, 20);
    c.lineTo(-90, 230);
    c.lineTo(90, 230);
    c.closePath();
    c.fill();
    c.fillStyle = "#d8483a";
    c.fillRect(-14, -26, 28, 56);
    c.strokeRect(-14, -26, 28, 56);
    c.fillStyle = "#8a8e98";
    c.fillRect(-20, 30, 40, 22);
    c.strokeRect(-20, 30, 40, 22);
  }
  if (pr.kind === "crateOpen") {
    const w = 380;
    const h = 300;
    c.fillStyle = "#c89a62";
    c.fillRect(-w / 2, -h, w, h);
    c.strokeRect(-w / 2, -h, w, h);
    c.lineWidth = 4;
    [0.33, 0.66].forEach((f) => {
      c.beginPath();
      c.moveTo(-w / 2, -h * f);
      c.lineTo(w / 2, -h * f);
      c.stroke();
    });
    c.fillStyle = "#1c1410";
    c.font = "bold 34px Impact, sans-serif";
    c.textAlign = "center";
    c.fillText("COMPUTER", 0, -h * 0.45);
    c.save();
    c.translate(-w / 2, -h);
    c.rotate(-0.9);
    c.fillStyle = "#b8864e";
    c.lineWidth = 8;
    c.fillRect(0, -16, w * 0.9, 16);
    c.strokeRect(0, -16, w * 0.9, 16);
    c.restore();
  }
  if (pr.kind === "chair") {
    c.fillStyle = "#2f6f6a";
    c.fillRect(-52, -10, 112, 22);
    c.strokeRect(-52, -10, 112, 22);
    c.fillRect(-64, -150, 22, 150);
    c.strokeRect(-64, -150, 22, 150);
    c.strokeStyle = "#5a3a2a";
    c.lineWidth = 12;
    const fl = GROUND - y;
    c.beginPath();
    c.moveTo(-46, 12);
    c.lineTo(-52, fl);
    c.moveTo(50, 12);
    c.lineTo(56, fl);
    c.stroke();
  }
  if (pr.kind === "railing") {
    c.fillStyle = "#cfcabb";
    c.fillRect(-8 * z, -180 * z, 16 * z, 190 * z); c.strokeRect(-8 * z, -180 * z, 16 * z, 190 * z);
    c.fillRect(-90 * z, -176 * z, 180 * z, 14 * z); c.strokeRect(-90 * z, -176 * z, 180 * z, 14 * z);
    c.fillRect(-90 * z, -110 * z, 180 * z, 10 * z); c.strokeRect(-90 * z, -110 * z, 180 * z, 10 * z);
  }
  if (pr.kind === "hat") {
    c.fillStyle = "#e2c44e";
    c.beginPath(); c.ellipse(0, 0, 44 * z, 30 * z, 0, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = "#c9aa36"; c.fillRect(0, -2 * z, 60 * z, 12 * z); c.strokeRect(0, -2 * z, 60 * z, 12 * z);
  }
  if (pr.kind === "camera") {
    c.fillStyle = "#2a2a28"; c.fillRect(-40 * z, -28 * z, 80 * z, 56 * z); c.strokeRect(-40 * z, -28 * z, 80 * z, 56 * z);
    c.fillStyle = "#d8d8d0"; c.beginPath(); c.arc(44 * z, 0, 20 * z, 0, 7); c.fill(); c.stroke();
    c.fillStyle = "#c8c8c0"; c.fillRect(-14 * z, -48 * z, 36 * z, 20 * z); c.strokeRect(-14 * z, -48 * z, 36 * z, 20 * z);
    if (pr.on) {
      c.fillStyle = "#fffbe0"; c.beginPath();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = (i % 2 ? 60 : 130) * z; c.lineTo(Math.cos(a) * r, -38 * z + Math.sin(a) * r); }
      c.closePath(); c.fill();
    }
  }
  if (pr.kind === "fork") {
    c.strokeStyle = INK; c.lineWidth = 8; c.fillStyle = "#c8ccd4";
    c.fillRect(-7 * z, -120 * z, 14 * z, 130 * z); c.strokeRect(-7 * z, -120 * z, 14 * z, 130 * z);
    c.fillRect(-32 * z, -178 * z, 64 * z, 16 * z); c.strokeRect(-32 * z, -178 * z, 64 * z, 16 * z);
    [-26, -9, 9, 26].forEach((tx) => { c.fillRect((tx - 5) * z, -240 * z, 10 * z, 66 * z); c.strokeRect((tx - 5) * z, -240 * z, 10 * z, 66 * z); });
  }
  if (pr.kind === "wing") {
    c.fillStyle = "#e8ecef";
    c.beginPath(); c.moveTo(-40 * z, 6 * z); c.lineTo(46 * z, -26 * z); c.lineTo(36 * z, 8 * z); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#c8453a"; c.fillRect(-4 * z, -8 * z, 22 * z, 6 * z);
  }
  if (pr.kind === "stetho") {
    c.strokeStyle = INK; c.lineWidth = 8; c.fillStyle = "#cfd3d8";
    c.beginPath(); c.arc(0, 0, 22 * z, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = "#2a2a2a"; c.lineWidth = 6;
    c.beginPath(); c.moveTo(0, -22 * z); c.quadraticCurveTo(-90 * z, -120 * z, -40 * z, -230 * z); c.stroke();
  }
  if (pr.kind === "glass") {
    c.fillStyle = "rgba(150,200,235,0.85)";
    c.beginPath(); c.moveTo(-34 * z, -70 * z); c.lineTo(34 * z, -70 * z); c.lineTo(28 * z, 40 * z); c.lineTo(-28 * z, 40 * z); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.6)"; c.fillRect(-26 * z, -60 * z, 10 * z, 80 * z);
  }
  if (pr.kind === "grinder") {
    c.fillStyle = "#d0562a"; c.fillRect(-60 * z, -26 * z, 120 * z, 52 * z); c.strokeRect(-60 * z, -26 * z, 120 * z, 52 * z);
    c.fillStyle = "#9aa0a8"; c.beginPath(); c.arc(76 * z, 0, 30 * z, 0, 7); c.fill(); c.stroke();
    if (pr.on) {
      c.fillStyle = "#ffd84a";
      for (let i = 0; i < 11; i++) { const a = -0.9 + i * 0.18; c.fillRect(100 * z + Math.cos(a) * (30 + (i % 4) * 24) * z, Math.sin(a) * (30 + (i % 3) * 22) * z - 8 * z, 9 * z, 9 * z); }
    }
  }
  if (pr.kind === "swing") {
    c.strokeStyle = "#6a6a64"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-26 * z, -500 * z); c.lineTo(-26 * z, 0); c.moveTo(26 * z, -500 * z); c.lineTo(26 * z, 0); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 8; c.fillStyle = "#d4803a";
    c.fillRect(-48 * z, 0, 96 * z, 14 * z); c.strokeRect(-48 * z, 0, 96 * z, 14 * z);
  }
  c.restore();
};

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
