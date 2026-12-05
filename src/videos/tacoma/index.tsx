/* ================================================================== */
/* Komposisi 60 fps "JEMBATAN INI MENARI SAMPAI RUNTUH" (Tacoma 1940)  */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, buildWordTrack } from "../../engine";
import type { TimingWord } from "../../engine";
import { KompleksTacoma, TACOMA_FPS, TACOMA_FRAMES, TACOMA_SCENES, tacomaAt as at } from "./world";
import timing from "./data/timing.json";

const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 8);

export const SubtitelTacoma: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={
      <>
        JEMBATAN INI MENARI
        <br />
        SAMPAI RUNTUH
      </>
    }
    titleFrames={[0, 10, 145, 175]}
    titleSlideFrames={14}
    titleSlideY={24}
    titleTop={195}
    titleSize={78}
    wordTop={1415}
    wordSize={82}
    wordPadX={24}
    popScaleMin={0.88}
  />
);

/** kartu akhir ≤ 1 dtk (di 60 fps = 54 frame) */
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const from = TACOMA_FRAMES - 54;
  if (f < from) return null;
  const k = Math.min(1, (f - from) / 8);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center", opacity: k, fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 34, color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,0.7)" }}>
      Berdasarkan kejadian nyata · tokoh fiktif
    </div>
  );
};

export const Tacoma: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({ withAudio = false, clean = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/tacoma_master.mp3")} />}
    <KompleksTacoma />
    <Watermark />
    {!clean && <SubtitelTacoma />}
    {!clean && <EndCard />}
  </AbsoluteFill>
);

export const TACOMA_PICKS: number[] = [
  at("s01_hook", 0.08),      // 01 Sumbu dek menari (hook, judul)
  at("s01_hook", 0.62),      // 02 Bowo berpegangan, topi terbang
  at("s02_proyek", 0.22),    // 03 Kantor: Darmo & Dewi
  at("s02_proyek", 0.80),    // 04 X-ray gelagar 8 ft vs rangka 25 ft
  at("s03_rival", 0.30),     // 05 Darmo: "anginnya cuma angin!"
  at("s03_rival", 0.85),     // 06 Dewi: "terlalu lentur!"
  at("s04_naikturun", 0.25), // 07 Pengemudi mual, mobil naik-turun
  at("s04_naikturun", 0.85), // 08 Wartawan memotret (kilat)
  at("s05_puntir", 0.18),    // 09 Low-angle menara + bendera
  at("s05_puntir", 0.75),    // 10 Dewi berlari, dek memuntir
  at("s06_kacau", 0.25),     // 11 Miring 45°, beton jatuh
  at("s06_kacau", 0.80),     // 12 Penggantung putus (macro)
  at("s07_ayunan", 0.35),    // 13 Anak mengayun sendiri
  at("s07_ayunan", 0.85),    // 14 Ayunan makin tinggi
  at("s08_makro", 0.50),     // 15 Macro gelagar + garis angin
  at("s09_runtuh", 0.30),    // 16 Dek patah jatuh ke selat
  at("s09_runtuh", 0.85),    // 17 Menara kosong
  at("s10_topi", 0.80),      // 18 Bowo menangkap topi
];

export const PratinjauTacoma: React.FC = () => {
  const i = useCurrentFrame();
  const pick = TACOMA_PICKS[Math.min(i, TACOMA_PICKS.length - 1)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <Tacoma withAudio={false} />
      </Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900, color: "#fbbf24", textShadow: "0 2px 5px #000" }}>
        #{String(i + 1).padStart(2, "0")} f{pick} ({(pick / TACOMA_FPS).toFixed(1)}s)
      </div>
    </AbsoluteFill>
  );
};

export { TACOMA_FPS, TACOMA_FRAMES, TACOMA_SCENES };
