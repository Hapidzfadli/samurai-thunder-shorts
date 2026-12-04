/* ================================================================== */
/* Komposisi utama "TERBANG 4.900 M PAKAI KURSI TAMAN" (<= 60 detik). */
/* Menggabungkan KompleksKursiBalon + Audio Master + Watermark        */
/* + SubtitelKursiBalon + PratinjauKursiBalonVideo (18 frame QA).     */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, buildWordTrack, atSceneOf } from "../../engine";
import type { SceneSpan, TimingWord } from "../../engine";
import { KompleksKursiBalon, KURSI_BALON_FRAMES } from "./world";
import timing from "./data/timing.json";

const S = timing.scenes as Record<string, SceneSpan>;
const at = (name: string, frac: number) => atSceneOf(S, name, frac);

export const SUBTITEL_JUDUL_KURSI_BALON = "TERBANG 4.900 M PAKAI KURSI TAMAN";
const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 5);

export const SubtitelKursiBalon: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={
      <>
        TERBANG 4.900 M
        <br />
        PAKAI KURSI TAMAN
      </>
    }
    titleFrames={[0, 5, 68, 82]}
    titleSlideFrames={8}
    titleSlideY={22}
    titleTop={220}
    titleSize={92}
    wordTop={1420}
    wordSize={106}
    wordPadX={24}
    popScaleMin={0.84}
  />
);

export const KursiBalon: React.FC<{ withAudio?: boolean }> = ({ withAudio = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/kursi_balon_master.mp3")} />}
    <KompleksKursiBalon />
    <Watermark />
    <SubtitelKursiBalon />
  </AbsoluteFill>
);

export const KURSI_BALON_PICKS: number[] = [
  at("s01_hook", 0.14),
  at("s01_hook", 0.78),
  at("s02_putus", 0.16),
  at("s02_putus", 0.34),
  at("s02_putus", 0.78),
  at("s03_naik", 0.42),
  at("s03_naik", 0.88),
  at("s04_pesawat", 0.56),
  at("s05_radio", 0.48),
  at("s06_tembak", 0.35),
  at("s06_tembak", 0.75),
  at("s07_jatuh", 0.34),
  at("s07_jatuh", 0.82),
  at("s08_kabel", 0.28),
  at("s08_kabel", 0.85),
  at("s09_polisi", 0.28),
  at("s09_polisi", 0.78),
  at("s10_museum", 0.80),
];

export const PratinjauKursiBalonVideo: React.FC = () => {
  const i = useCurrentFrame();
  const pick = KURSI_BALON_PICKS[Math.min(i, KURSI_BALON_PICKS.length - 1)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <KursiBalon withAudio={false} />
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

export { KURSI_BALON_FRAMES, KompleksKursiBalon };
export * from "./sheets";
