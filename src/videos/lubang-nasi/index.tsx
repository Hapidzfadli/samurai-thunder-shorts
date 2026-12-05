/* ================================================================== */
/* Komposisi utama "KABUR LEWAT LUBANG 15 CM" (v5, 83.7s / 2510f).    */
/* Menggabungkan KompleksLubangNasi + Audio Master + Watermark        */
/* + SubtitelLubangNasi + PratinjauLubangNasiVideo (18 frame QA).     */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, buildWordTrack, atSceneOf } from "../../engine";
import type { SceneSpan, TimingWord } from "../../engine";
import { KompleksLubangNasi, LUBANG_NASI_FRAMES } from "./world";
import timing from "./data/timing.json";

const S = timing.scenes as Record<string, SceneSpan>;
const at = (name: string, frac: number) => atSceneOf(S, name, frac);

export const SUBTITEL_JUDUL_LUBANG_NASI = "KABUR LEWAT LUBANG 15 CM";
const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 5);

export const SubtitelLubangNasi: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={
      <>
        KABUR LEWAT
        <br />
        LUBANG 15 CM
      </>
    }
    titleFrames={[0, 5, 74, 88]}
    titleSlideFrames={8}
    titleSlideY={22}
    titleTop={235}
    titleSize={96}
    wordTop={1410}
    wordSize={108}
    wordPadX={24}
    popScaleMin={0.84}
  />
);

export const LubangNasi: React.FC<{ withAudio?: boolean }> = ({ withAudio = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/lubang_nasi_master.mp3")} />}
    <KompleksLubangNasi />
    <Watermark />
    <SubtitelLubangNasi />
  </AbsoluteFill>
);

export const LUBANG_NASI_PICKS: number[] = [
  at("s01_hook", 0.16),
  at("s01_hook", 0.56),
  at("s02_profil", 0.45),
  at("s03_salep", 0.56),
  at("s04_tidur", 0.12),
  at("s04_tidur", 0.58),
  at("s05_umpan", 0.10),
  at("s05_umpan", 0.78),
  at("s05_umpan", 0.94),
  at("s06_merayap", 0.60),
  at("s07_lolos", 0.64),
  at("s08_jinjit", 0.36),
  at("s08_jinjit", 0.77),
  at("s08_jinjit", 0.91),
  at("s09_geger", 0.68),
  at("s11_ramen", 0.44),
  at("s12_atap", 0.20),
  at("s13_epilog", 0.70),
];

export const PratinjauLubangNasiVideo: React.FC = () => {
  const i = useCurrentFrame();
  const pick = LUBANG_NASI_PICKS[Math.min(i, LUBANG_NASI_PICKS.length - 1)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <LubangNasi withAudio={false} />
      </Sequence>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          fontFamily: "Inter, sans-serif",
          fontSize: 38,
          fontWeight: 900,
          color: "#0f0",
          textShadow: "0 2px 4px #000",
        }}
      >
        #{String(i + 1).padStart(2, "0")} f{pick}
      </div>
    </AbsoluteFill>
  );
};

export { LUBANG_NASI_FRAMES, KompleksLubangNasi };
export * from "./sheets";
export * from "./previewScenes";
export * from "./previewBlender";
