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
  /** warna aksen untuk kata kunci (undefined = putih); kata beraksen dapat pop lebih kuat */
  accent?: (w: string) => string | undefined;
  /** latar pil gelap tipis di belakang kata (kontras di adegan terang/sibuk) */
  pill?: boolean;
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
  accent,
  pill = false,
}) => {
  const f = useCurrentFrame();
  const cur = words.find((x) => f >= x.a && f < x.b);
  const titleOp = interpolate(f, titleFrames, [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleY = interpolate(f, [0, titleSlideFrames], [titleSlideY, 0], { extrapolateRight: "clamp" });
  const acc = cur && accent ? accent(cur.w.toLowerCase().replace(/[.,!?…]+$/, "")) : undefined;
  const pop = cur ? interpolate(f - cur.a, [0, 3, 6, 9], acc ? [popScaleMin * 0.9, 1.18, 0.97, 1.02] : [popScaleMin, 1.08, 1, 1], { extrapolateRight: "clamp" }) : 1;
  const tilt = acc && cur ? interpolate(f - cur.a, [0, 4, 10], [-4, 2, 0], { extrapolateRight: "clamp" }) : 0;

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
            transform: `scale(${pop}) rotate(${tilt}deg)`,
            fontFamily: "Inter, Arial Black, sans-serif",
            fontWeight: 900,
            fontSize: acc ? wordSize * 1.08 : wordSize,
            letterSpacing: 1,
            color: acc ?? "#fff",
            WebkitTextStroke: "8px #1c1410",
            paintOrder: "stroke",
            textShadow: acc ? `0 7px 0 rgba(28,18,12,0.7), 0 0 24px ${acc}66` : "0 7px 0 rgba(28,18,12,0.65)",
          }}
        >
          {pill ? <span style={{ background: "rgba(12,16,32,0.38)", borderRadius: 26, padding: "2px 30px 10px", boxDecorationBreak: "clone" }}>{cur.w.replace(/[.,!?…]+$/, "")}</span> : cur.w.replace(/[.,!?…]+$/, "")}
        </div>
      )}
    </AbsoluteFill>
  );
};
