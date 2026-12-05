/* ================================================================== */
/* Komponen subtitle 1 kata + kartu judul pembuka standar PZClip.     */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import type { TimingWord } from "../types";

export type WordSpan = { w: string; a: number; b: number };

/** Meratakan daftar baris timing menjadi array kata siap tampil. */
export function buildWordTrack(lines: { words: TimingWord[]; to: number }[], tailFrames = 6): WordSpan[] {
  const out: WordSpan[] = [];
  lines.forEach((ln) => {
    ln.words.forEach((w, i) => {
      const nxt = ln.words[i + 1];
      out.push({ w: w.w, a: w.from, b: nxt ? nxt.from : ln.to + tailFrames });
    });
  });
  return out;
}

export type WordSubtitleProps = {
  words: WordSpan[];
  title: React.ReactNode;
  titleFrames?: [number, number, number, number];
  titleSlideFrames?: number;
  titleSlideY?: number;
  titleTop?: number;
  titleSize?: number;
  wordTop?: number;
  wordSize?: number;
  wordPadX?: number;
  popScaleMin?: number;
};

export const WordSubtitle: React.FC<WordSubtitleProps> = ({
  words,
  title,
  titleFrames = [0, 6, 96, 110],
  titleSlideFrames = 10,
  titleSlideY = 24,
  titleTop = 300,
  titleSize = 104,
  wordTop = 1380,
  wordSize = 112,
  wordPadX = 0,
  popScaleMin = 0.82,
}) => {
  const f = useCurrentFrame();
  const cur = words.find((x) => f >= x.a && f < x.b);
  const titleOp = interpolate(f, titleFrames, [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleY = interpolate(f, [0, titleSlideFrames], [titleSlideY, 0], { extrapolateRight: "clamp" });
  const pop = cur ? interpolate(f - cur.a, [0, 3, 6], [popScaleMin, 1.08, 1], { extrapolateRight: "clamp" }) : 1;

  return (
    <AbsoluteFill style={{ background: "transparent", pointerEvents: "none" }}>
      {titleOp > 0 && (
        <div
          style={{
            position: "absolute",
            left: 40,
            right: 40,
            top: titleTop,
            textAlign: "center",
            opacity: titleOp,
            transform: `translateY(${titleY}px)`,
            fontFamily: "Anton, Impact, Arial Black, sans-serif",
            fontWeight: 900,
            fontSize: titleSize,
            lineHeight: 1.05,
            color: "#fff4c8",
            WebkitTextStroke: "9px #22160f",
            paintOrder: "stroke",
            textShadow: "0 8px 0 rgba(34,22,15,0.65)",
            letterSpacing: 2,
          }}
        >
          {title}
        </div>
      )}
      {cur && (
        <div
          style={{
            position: "absolute",
            left: wordPadX,
            right: wordPadX,
            top: wordTop,
            textAlign: "center",
            transform: `scale(${pop})`,
            fontFamily: "Inter, Arial Black, sans-serif",
            fontWeight: 900,
            fontSize: wordSize,
            color: "#fff",
            WebkitTextStroke: "8px #2a1a10",
            paintOrder: "stroke",
            textShadow: "0 7px 0 rgba(40,20,10,0.6)",
          }}
        >
          {cur.w.replace(/[.,!?…]+$/, "")}
        </div>
      )}
    </AbsoluteFill>
  );
};
