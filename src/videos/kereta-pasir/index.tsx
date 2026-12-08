/* ================================================================== */
/* Komposisi 60 fps "KENAPA KERETA BAWA PASIR?" (Upgrade Hybrid PBR)  */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, atSceneOf, buildWordTrack } from "../../engine";
import type { SceneSpan, TimingWord } from "../../engine";
import { KERETA_PASIR_FPS, KERETA_PASIR_FRAMES, KompleksKeretaPasir } from "./world";
import timing from "./data/timing.json";

const S = timing.scenes as Record<string, SceneSpan>;
const at = (name: string, frac: number) => atSceneOf(S, name, frac);
const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 8);

export const SubtitelKeretaPasir: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={
      <>
        KENAPA KERETA
        <br />
        BAWA PASIR?
      </>
    }
    titleFrames={[0, 10, 145, 175]}
    titleSlideFrames={14}
    titleSlideY={24}
    titleTop={195}
    titleSize={84}
    wordTop={1415}
    wordSize={82}
    wordPadX={24}
    popScaleMin={0.88}
  />
);

export const KeretaPasir: React.FC<{ withAudio?: boolean }> = ({ withAudio = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/kereta_pasir_master.mp3")} />}
    <KompleksKeretaPasir />
    <Watermark />
    <SubtitelKeretaPasir />
  </AbsoluteFill>
);

export const KERETA_PASIR_PICKS: number[] = [
  at("s01_tuang", 0.14),   // 01 Hook tuang pasir golden hour + judul
  at("s01_tuang", 0.88),   // 02 Menukik ke macro pipa & roda
  at("s02_gratis", 0.30),  // 03 Crane pullback X-Ray $ DIBAYAR
  at("s02_gratis", 0.72),  // 04 X-Ray 1 TON pasir & pipa menyala
  at("s03_ejek", 0.50),    // 05 Rival Raja melongok mengejek
  at("s03_ejek", 0.84),    // 06 Kucing hitam nongol dari kubah pasir!
  at("s04_panas", 0.18),   // 07 X-Ray tender BATU BARA & AIR
  at("s04_panas", 0.34),   // 08 Transisi SteamWipe 3D!
  at("s04_panas", 0.56),   // 09 Kereta merah melesat (lampu 3 lapis + motion blur!)
  at("s05_bukit1", 0.20),  // 10 Aerial lembah 3 bukit musim gugur + HUD
  at("s05_bukit1", 0.78),  // 11 Bukit 1 kering — kereta merah melesat
  at("s06_bukit2", 0.45),  // 12 Bukit 2 gerimis — roda selip memercikkan api!
  at("s07_bukit3", 0.52),  // 13 Bukit 3 hujan + daun basah — api ganas!
  at("s08_dapur", 0.52),   // 14 Pattern Interrupt analogi dapur berkaus kaki!
  at("s09_fisika", 0.52),  // 15 Macro roda baja selip + CENGKERAMAN ✕!
  at("s10_menang", 0.28),  // 16 X-Ray pipa pasir menyala + CENGKERAMAN ✓!
  at("s10_menang", 0.68),  // 17 Kereta biru menyalip rival meluncur mundur!
  at("s10_menang", 0.90),  // 18 Callback Kucing Hitam: "Maaf, pasirnya buat kucing."
];

export const PratinjauKeretaPasir: React.FC = () => {
  const i = useCurrentFrame();
  const pick = KERETA_PASIR_PICKS[Math.min(i, KERETA_PASIR_PICKS.length - 1)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <KeretaPasir withAudio={false} />
      </Sequence>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          fontFamily: "Inter, sans-serif",
          fontSize: 38,
          fontWeight: 900,
          color: "#fbbf24",
          textShadow: "0 2px 5px #000",
        }}
      >
        #{String(i + 1).padStart(2, "0")} f{pick} ({(pick / KERETA_PASIR_FPS).toFixed(1)}s)
      </div>
    </AbsoluteFill>
  );
};

export { KERETA_PASIR_FPS, KERETA_PASIR_FRAMES };
