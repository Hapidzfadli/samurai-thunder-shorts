/* Komposisi 60 fps "SAWAH INI DIRAMPOK TIAP MALAM" (fiksi) */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, buildWordTrack } from "../../engine";
import type { TimingWord } from "../../engine";
import { KompleksSawah, SAWAH_FPS, SAWAH_FRAMES, SAWAH_SCENES, sawahAt as at } from "./world";
import timing from "./data/timing.json";

const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 8);

export const SubtitelSawah: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={<>SAWAH INI DIRAMPOK<br />TIAP MALAM</>}
    titleFrames={[0, 10, 130, 160]}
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

/** HUD 3 percobaan (pil di atas layar) */
const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const stage = f >= SAWAH_SCENES.s03_jebakan.from && f < SAWAH_SCENES.s06_analogi.from ? (f < SAWAH_SCENES.s04_orangorangan.from ? 0 : f < SAWAH_SCENES.s05_kentongan.from ? 1 : 2) : -1;
  if (stage < 0) return null;
  const names = ["JEBAKAN", "ORANG-ORANGAN", "KENTONGAN"];
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 10, fontFamily: "Inter, sans-serif" }}>
      {names.map((n, i) => (
        <div key={n} style={{ padding: "8px 18px", borderRadius: 999, fontWeight: 900, fontSize: 28, color: i === stage ? "#2a1a08" : "#fff", background: i === stage ? "#fbbf24" : "rgba(20,24,40,0.55)", border: "3px solid #22160f", opacity: i <= stage ? 1 : 0.5 }}>
          {i + 1} · {n}
        </div>
      ))}
    </div>
  );
};

/** kartu akhir ≤ 1 dtk (60 fps = 54 frame) */
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const from = SAWAH_FRAMES - 54;
  if (f < from) return null;
  const k = Math.min(1, (f - from) / 8);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center", opacity: k, fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 34, color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,0.7)" }}>
      Rubuha nyata · tokoh fiktif
    </div>
  );
};

export const SawahTikus: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({ withAudio = false, clean = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/sawah_tikus_master.mp3")} />}
    <KompleksSawah />
    <Watermark />
    {!clean && <Hud />}
    {!clean && <SubtitelSawah />}
    {!clean && <EndCard />}
  </AbsoluteFill>
);

export const SAWAH_PICKS: number[] = [
  at("s01_hook", 0.1), at("s01_hook", 0.75),
  at("s02_konflik", 0.3), at("s02_konflik", 0.85),
  at("s03_jebakan", 0.4), at("s03_jebakan", 0.9),
  at("s04_orangorangan", 0.3), at("s04_orangorangan", 0.9),
  at("s05_kentongan", 0.3), at("s05_kentongan", 0.85),
  at("s06_analogi", 0.3), at("s06_analogi", 0.85),
  at("s07_rubuha", 0.3), at("s07_rubuha", 0.9),
  at("s08_klimaks", 0.3), at("s08_klimaks", 0.85),
  at("s09_panen", 0.3), at("s10_topi", 0.85),
];

export const PratinjauSawah: React.FC = () => {
  const i = useCurrentFrame();
  const pick = SAWAH_PICKS[Math.min(i, SAWAH_PICKS.length - 1)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <SawahTikus withAudio={false} />
      </Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900, color: "#fbbf24", textShadow: "0 2px 5px #000" }}>
        #{String(i + 1).padStart(2, "0")} f{pick} ({(pick / SAWAH_FPS).toFixed(1)}s)
      </div>
    </AbsoluteFill>
  );
};

export { SAWAH_FPS, SAWAH_FRAMES };
