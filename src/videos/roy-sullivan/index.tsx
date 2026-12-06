/* Komposisi 60 fps "DIA TERSAMBAR PETIR 7 KALI" (Roy Sullivan, kisah nyata) */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, buildWordTrack } from "../../engine";
import type { TimingWord } from "../../engine";
import { KompleksRoy, ROY_FPS, ROY_FRAMES, ROY_SCENES, COUNT_AT, royAt as at, beatAt, zapAt, ZAPS } from "./world";
import timing from "./data/timing.json";

const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 8);

/** kata kunci beraksen: kuning = petir, oranye = api/hangus, biru muda = angka/hitungan */
const AKSEN: [RegExp, string][] = [
  [/^(petir|tersambar|disambar|menyambar|sambaran|kilat|listrik)/, "#ffe14a"],
  [/^(terbakar|hangus|api|gosong|bolong|alis|rambut)/, "#ff9a4a"],
  [/^(tujuh|ketujuh|tujuh|satu|dua|tiga|empat|lima|enam|kedua|ketiga|keempat|kelima|keenam|pertama|puluh|7|22)/, "#7fd4ff"],
  [/^(beruang|ikan|guinness|museum)/, "#b8f27a"],
];
const aksen = (w: string) => AKSEN.find(([r]) => r.test(w))?.[1];

export const SubtitelRoy: React.FC = () => (
  <WordSubtitle words={WORDS} title={<>DIA TERSAMBAR<br />PETIR 7 KALI</>} titleFrames={[0, 10, 150, 180]} titleSlideFrames={14} titleSlideY={24} titleTop={195} titleSize={86} wordTop={1400} wordSize={80} wordPadX={60} popScaleMin={0.88} accent={aksen} pill />
);

/** HUD penghitung sambaran ⚡ 1..7 (dari adegan petir pertama sampai akhir) */
const Hud: React.FC = () => {
  const f = useCurrentFrame();
  if (f < ROY_SCENES.s02_awal.from || beatAt(f).set === "lotre") return null;
  let n = 0, since = 999;
  for (const [fr, k] of COUNT_AT) if (f >= fr) { n = k; since = f - fr; }
  if (n === 0) return null;
  const pop = since < 14 ? 1 + 0.35 * Math.sin((since / 14) * Math.PI) : 1;
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 8, fontFamily: "Inter, sans-serif" }}>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} style={{ width: 70, height: 70, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, fontWeight: 900, border: "3px solid #22160f", background: i < n ? "#ffd84a" : "rgba(20,24,40,0.55)", color: i < n ? "#2a1a08" : "rgba(255,255,255,0.45)", transform: i === n - 1 ? `scale(${pop})` : undefined }}>{i < n ? "⚡" : i + 1}</div>
      ))}
    </div>
  );
};

/** label "BERUANG KE-22" saat punchline */
const Punch: React.FC = () => {
  const f = useCurrentFrame();
  const l = (timing.lines as { scene: string; idx: number; from: number; words: { w: string; from: number }[] }[]).find((x) => x.scene === "s05_klimaks" && x.idx === 4)!;
  const from = l.words[Math.max(0, l.words.length - 3)].from;
  if (f < from) return null;
  const k = Math.min(1, (f - from) / 10);
  return <div style={{ position: "absolute", top: 520, left: 0, right: 0, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 92, color: "#ffd84a", WebkitTextStroke: "6px #22160f", paintOrder: "stroke", transform: `scale(${0.6 + 0.4 * k}) rotate(-4deg)`, opacity: k }}>BERUANG<br />KE-22!</div>;
};

/** teks komik "DUARR!" saat Roy tersetrum */
const KATA = ["ZZZTT!", "DUARR!", "BLARR!", "KRAAK!", "DZIIG!", "JDERR!", "DUARR!!"];
const Komik: React.FC = () => {
  const f = useCurrentFrame();
  const t = zapAt(f);
  if (t < 0 || t > 34 || f < 40) return null;
  const i = ZAPS.findIndex((z) => f >= z && f < z + 46);
  const pop = t < 8 ? 0.4 + 0.9 * Math.sin((t / 8) * Math.PI * 0.6) : 1 + 0.03 * Math.sin(t * 2.4);
  const rot = (i % 2 ? 7 : -8) + Math.sin(t * 1.7) * 2;
  const op = t > 26 ? 1 - (t - 26) / 8 : 1;
  return (
    <div style={{ position: "absolute", top: 425, left: 0, right: 0, textAlign: "center", opacity: op, transform: `scale(${pop}) rotate(${rot}deg)`, fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 128, letterSpacing: 4, color: "#fff36a", WebkitTextStroke: "9px #1a1030", paintOrder: "stroke", textShadow: "0 0 30px rgba(120,180,255,0.9), 8px 10px 0 #2a50d0" }}>{KATA[i % KATA.length]}</div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const from = ROY_FRAMES - 54;
  if (f < from) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center", opacity: Math.min(1, (f - from) / 8), fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 34, color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,0.7)" }}>Kisah nyata · Topinya kini di museum Guinness</div>;
};

export const RoySullivan: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({ withAudio = false, clean = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/roy_master.mp3")} />}
    <KompleksRoy />
    <Watermark />
    {!clean && <Hud />}
    {!clean && <Komik />}
    {!clean && <Punch />}
    {!clean && <SubtitelRoy />}
    {!clean && <EndCard />}
  </AbsoluteFill>
);

export const ROY_PICKS: number[] = [
  0, 30, at("s01_hook", 0.7),
  at("s02_awal", 0.12), at("s02_awal", 0.5), at("s02_awal", 0.85),
  at("s03_eskalasi", 0.1), at("s03_eskalasi", 0.28), at("s03_eskalasi", 0.48), at("s03_eskalasi", 0.68), at("s03_eskalasi", 0.9),
  at("s04_analogi", 0.3), at("s04_analogi", 0.8),
  at("s05_klimaks", 0.15), at("s05_klimaks", 0.35), at("s05_klimaks", 0.55), at("s05_klimaks", 0.75), at("s05_klimaks", 0.95),
];

export const PratinjauRoy: React.FC = () => {
  const i = useCurrentFrame();
  const pick = ROY_PICKS[Math.min(ROY_PICKS.length - 1, i)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}><RoySullivan withAudio={false} /></Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900, color: "#fbbf24", textShadow: "0 2px 5px #000" }}>#{String(i + 1).padStart(2, "0")} f{pick} ({(pick / ROY_FPS).toFixed(1)}s)</div>
    </AbsoluteFill>
  );
};
export { ROY_FPS, ROY_FRAMES };

/** pratinjau cepat seluruh video: 1 frame tiap `step` frame asli (untuk video draf tanpa suara) */
export const PRATINJAU_STEP = 3;
export const PratinjauCepatRoy: React.FC = () => {
  const i = useCurrentFrame();
  const f = Math.min(ROY_FRAMES - 1, i * PRATINJAU_STEP);
  return <Sequence from={i - f}><RoySullivan withAudio={false} /></Sequence>;
};
