/* Subtitle 1 kata + kartu judul untuk video "KABUR LEWAT LUBANG 15 CM" */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import timing from "./lubang_nasi_timing.json";

type W = { w: string; from: number; to: number };
const WORDS: { w: string; a: number; b: number }[] = [];
(timing.lines as { words: W[]; to: number }[]).forEach((ln) => {
  ln.words.forEach((w, i) => {
    const nxt = ln.words[i + 1];
    WORDS.push({ w: w.w, a: w.from, b: nxt ? nxt.from : ln.to + 5 });
  });
});

export const SUBTITEL_JUDUL_LUBANG_NASI = "KABUR LEWAT LUBANG 15 CM";

export const SubtitelLubangNasi: React.FC = () => {
  const f = useCurrentFrame();
  const cur = WORDS.find((x) => f >= x.a && f < x.b);
  const titleOp = interpolate(f, [0, 6, 98, 114], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleY = interpolate(f, [0, 10], [22, 0], { extrapolateRight: "clamp" });
  const pop = cur ? interpolate(f - cur.a, [0, 3, 6], [0.84, 1.08, 1], { extrapolateRight: "clamp" }) : 1;

  return (
    <AbsoluteFill style={{ background: "transparent", pointerEvents: "none" }}>
      {titleOp > 0 && (
        <div style={{
          position: "absolute", left: 40, right: 40, top: 235, textAlign: "center",
          opacity: titleOp, transform: `translateY(${titleY}px)`,
          fontFamily: "Anton, Impact, Arial Black, sans-serif", fontWeight: 900,
          fontSize: 96, lineHeight: 1.06, color: "#fff4c8",
          WebkitTextStroke: "9px #22160f", paintOrder: "stroke",
          textShadow: "0 8px 0 rgba(34,22,15,0.65)", letterSpacing: 2,
        }}>
          KABUR LEWAT<br />LUBANG 15 CM
        </div>
      )}
      {cur && (
        <div style={{
          position: "absolute", left: 24, right: 24, top: 1410, textAlign: "center",
          transform: `scale(${pop})`,
          fontFamily: "Inter, Arial Black, sans-serif", fontWeight: 900,
          fontSize: 108, color: "#fff",
          WebkitTextStroke: "8px #2a1a10", paintOrder: "stroke",
          textShadow: "0 7px 0 rgba(40,20,10,0.6)",
        }}>
          {cur.w.replace(/[.,!?…]+$/, "")}
        </div>
      )}
    </AbsoluteFill>
  );
};
