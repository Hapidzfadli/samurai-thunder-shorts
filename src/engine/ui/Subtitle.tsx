/* ================================================================== */
/* Komponen subtitle 1 kata (keyword highlight + spring pop)          */
/* + kartu judul pembuka standar PZClip.                              */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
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
  /** Kata kunci yang disorot warna khusus (array kata atau map kata -> warna hex). */
  highlights?: string[] | Record<string, string>;
  highlightColor?: string;
  highlightScale?: number;
  /** Sorot otomatis angka, persentase, dan nominal mata uang ($/Rp). */
  highlightNumbers?: boolean;
  /** Gunakan Remotion spring() untuk animasi pop kata agar terasa kenyal di 60 fps. */
  useSpringPop?: boolean;
  /** Sedikit kemiringan dinamis bergantian per kata untuk energi tambahan. */
  popTilt?: boolean;
  fps?: number;
};

function resolveHighlight(
  rawWord: string,
  highlights: string[] | Record<string, string> | undefined,
  highlightColor: string,
  highlightNumbers: boolean,
): string | null {
  const clean = rawWord.replace(/[.,!?…:;"'()]+/g, "").trim().toLowerCase();
  if (!clean) return null;
  if (Array.isArray(highlights)) {
    for (const kw of highlights) {
      if (clean === kw.toLowerCase()) return highlightColor;
    }
  } else if (highlights) {
    for (const [kw, col] of Object.entries(highlights)) {
      if (clean === kw.toLowerCase()) return col;
    }
  }
  if (highlightNumbers && /\d/.test(clean)) {
    return highlightColor;
  }
  return null;
}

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
  highlights,
  highlightColor = "#ffd84a",
  highlightScale = 1.12,
  highlightNumbers = false,
  useSpringPop = true,
  popTilt = false,
  fps: fpsProp,
}) => {
  const f = useCurrentFrame();
  const video = useVideoConfig();
  const fps = fpsProp ?? video.fps ?? 60;
  const curIdx = words.findIndex((x) => f >= x.a && f < x.b);
  const cur = curIdx >= 0 ? words[curIdx] : undefined;

  const titleOp = interpolate(f, titleFrames, [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleY = interpolate(f, [0, titleSlideFrames], [titleSlideY, 0], { extrapolateRight: "clamp" });
  const acc = cur && accent ? accent(cur.w.toLowerCase().replace(/[.,!?…]+$/, "")) : undefined;
  let pop = 1;
  let hopY = 0;
  if (cur) {
    const df = Math.max(0, f - cur.a);
    if (useSpringPop) {
      const sp = spring({
        frame: df,
        fps,
        config: { damping: 12, stiffness: 280, mass: 0.55 },
      });
      pop = popScaleMin + (1 - popScaleMin) * sp;
      hopY = (1 - sp) * 14;
    } else {
      pop = interpolate(df, [0, 3, 6], [popScaleMin, 1.08, 1], { extrapolateRight: "clamp" });
    }
  }

  const hiCol = acc ?? (cur ? resolveHighlight(cur.w, highlights, highlightColor, highlightNumbers) : null);
  const finalScale = pop * (hiCol ? highlightScale : 1);
  const tiltDeg = acc && cur ? interpolate(f - cur.a, [0, 4, 10], [-4, 2, 0], { extrapolateRight: "clamp" }) : popTilt && cur ? (curIdx % 2 === 0 ? -1.8 : 1.8) : 0;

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
            transform: `translateY(${hopY.toFixed(2)}px) scale(${finalScale.toFixed(4)}) rotate(${tiltDeg}deg)`,
            fontFamily: "Inter, Arial Black, sans-serif",
            fontWeight: 900,
            fontSize: wordSize,
            letterSpacing: 1,
            color: hiCol ?? "#fff",
            WebkitTextStroke: "8px #2a1a10",
            paintOrder: "stroke",
            textShadow: hiCol ? `0 8px 0 rgba(40,20,10,0.75), 0 0 24px ${hiCol}66` : "0 7px 0 rgba(40,20,10,0.6)",
          }}
        >
          {pill ? <span style={{ background: "rgba(12,16,32,0.38)", borderRadius: 26, padding: "2px 30px 10px", boxDecorationBreak: "clone" }}>{cur.w.replace(/[.,!?…]+$/, "")}</span> : cur.w.replace(/[.,!?…]+$/, "")}
        </div>
      )}
    </AbsoluteFill>
  );
};
