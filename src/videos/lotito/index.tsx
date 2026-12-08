/* Komposisi 60 fps "DIA MAKAN SATU PESAWAT" (Michel Lotito, kisah nyata) */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { KomikLotito } from "./komik";
import { Watermark, WordSubtitle, buildWordTrack } from "../../engine";
import type { TimingWord } from "../../engine";
import { KompleksLotito, LOTITO_FPS, LOTITO_FRAMES, LOTITO_SCENES, lotitoAt as at } from "./world";
import timing from "./data/timing.json";

const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 8);
const LINES = timing.lines as { scene: string; idx: number; from: number }[];

export const SubtitelLotito: React.FC = () => (
  <WordSubtitle words={WORDS} title={<>DIA MAKAN<br />SATU PESAWAT</>} titleFrames={[0, 10, 150, 180]} titleSlideFrames={14} titleSlideY={24} titleTop={195} titleSize={86} wordTop={1415} wordSize={82} wordPadX={24} popScaleMin={0.88} />
);

/** HUD 3 tahap eskalasi */
const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const s3 = LOTITO_SCENES.s03_eskalasi;
  if (f < s3.from || f >= s3.to) return null;
  const l = (i: number) => LINES.find((x) => x.scene === "s03_eskalasi" && x.idx === i)!.from;
  const stage = f < l(2) ? 0 : f < l(5) ? 1 : 2;
  const names = ["SEPEDA", "TROLI, TV, RANJANG", "PESAWAT"];
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 10, fontFamily: "Inter, sans-serif" }}>
      {names.map((n, i) => (
        <div key={n} style={{ padding: "8px 18px", borderRadius: 999, fontWeight: 900, fontSize: 28, color: i === stage ? "#2a1a08" : "#fff", background: i === stage ? "#fbbf24" : "rgba(20,24,40,0.55)", border: "3px solid #22160f", opacity: i <= stage ? 1 : 0.5 }}>{i + 1} · {n}</div>
      ))}
    </div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const from = LOTITO_FRAMES - 54;
  if (f < from) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center", opacity: Math.min(1, (f - from) / 8), fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 34, color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,0.7)" }}>Kisah nyata · Jangan ditiru</div>;
};

export const Lotito: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({ withAudio = false, clean = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/lotito_master.mp3")} />}
    <KompleksLotito />
    <KomikLotito />
    <Watermark />
    {!clean && <Hud />}
    {!clean && <SubtitelLotito />}
    {!clean && <EndCard />}
  </AbsoluteFill>
);

export const LOTITO_PICKS: number[] = [
  at("s01_hook", 0.02), at("s01_hook", 0.45), at("s01_hook", 0.85),
  at("s02_dokter", 0.1), at("s02_dokter", 0.4), at("s02_dokter", 0.85),
  at("s03_eskalasi", 0.1), at("s03_eskalasi", 0.35), at("s03_eskalasi", 0.6), at("s03_eskalasi", 0.9),
  at("s04_analogi", 0.15), at("s04_analogi", 0.5), at("s04_analogi", 0.9),
  at("s05_klimaks", 0.1), at("s05_klimaks", 0.4), at("s05_klimaks", 0.7), at("s05_klimaks", 0.85), at("s05_klimaks", 0.97),
];

export const PratinjauLotito: React.FC = () => {
  const i = useCurrentFrame();
  const pick = LOTITO_PICKS[Math.min(LOTITO_PICKS.length - 1, i)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}><Lotito withAudio={false} /></Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900, color: "#fbbf24", textShadow: "0 2px 5px #000" }}>#{String(i + 1).padStart(2, "0")} f{pick} ({(pick / LOTITO_FPS).toFixed(1)}s)</div>
    </AbsoluteFill>
  );
};
export { LOTITO_FPS, LOTITO_FRAMES };

/** strip gerak: 12 frame berurutan mulai `start` dengan langkah `step` (untuk cek kemulusan) */
export const StripLotito: React.FC<{ start?: number; step?: number }> = ({ start = 0, step = 6 }) => {
  const i = useCurrentFrame();
  const pick = start + i * step;
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}><Lotito withAudio={false} clean /></Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 44, fontWeight: 900, color: "#fbbf24", textShadow: "0 2px 5px #000" }}>f{pick}</div>
    </AbsoluteFill>
  );
};
