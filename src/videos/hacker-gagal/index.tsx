/* Komposisi 60 fps "HACKER INI GAGAL 47 KALI" (fiksi komedi: Dimas vs wifi Bu Tini) */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, buildWordTrack } from "../../engine";
import type { TimingWord } from "../../engine";
import { SHOTS_HACKER } from "./latar";
import { KompleksHacker, HG_FPS, HG_FRAMES, hgAt, nAt, deniedSince, FULL_AT, WA_FROM, BERHASIL_AT, segAt, ATT, UNDUH_FROM, LANGGANAN_FROM, JATUH_AT, BLACKOUT_AT } from "./world";
import { GlitchWrap, HudGagal, StempelDenied, WaPanel, BerhasilNol } from "./glitch";
import timing from "./data/timing.json";

const WORDS = buildWordTrack(timing.lines as { words: TimingWord[]; to: number }[], 8);
const AKSEN: [RegExp, string][] = [
  [/^(gagal|salah|ditolak|denied|mati|lampu|menyerah)/, "#ff6a6a"],
  [/^(wifi|password|passwordnya|hacker|router|router-nya|log)/, "#7fd4ff"],
  [/^(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|puluh|belas|kedua|ketiga|keempat|pertama|pertama|47)/, "#ffd84a"],
  [/^(ayam|goreng|lemotnya|lemot)/, "#b8f27a"],
];
const aksen = (w: string) => AKSEN.find(([r]) => r.test(w))?.[1];

const Subtitel: React.FC = () => (
  <WordSubtitle words={WORDS} title={<>HACKER INI<br />GAGAL 47 KALI</>} titleFrames={[0, 10, 150, 180]} titleSlideFrames={14} titleSlideY={24} titleTop={195} titleSize={86} wordTop={1400} wordSize={80} wordPadX={60} popScaleMin={0.88} accent={aksen} pill />
);

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const from = HG_FRAMES - 54;
  if (f < from) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center", opacity: Math.min(1, (f - from) / 8), fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 34, color: "#fff", textShadow: "0 3px 8px rgba(0,0,0,0.7)" }}>Cerita rekaan · jangan nebeng wifi tanpa izin</div>;
};

const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const ds = deniedSince(f);
  const lastFull = FULL_AT.filter((d) => f >= d).pop();
  const n = nAt(f);
  const showHud = f >= 0;
  return (
    <>
      {showHud && f < BERHASIL_AT && <HudGagal n={n} since={ds} f={f} />}
      {lastFull !== undefined && SHOTS_HACKER[segAt(f).shot].set === "kamar" && <StempelDenied t={f - lastFull} />}
      <WaPanel t={f >= WA_FROM && f < WA_FROM + 130 ? f - WA_FROM : -1} />
      <BerhasilNol t={f >= BERHASIL_AT ? f - BERHASIL_AT : -1} />
    </>
  );
};

export const HackerGagal: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({ withAudio = false, clean = false }) => {
  const f = useCurrentFrame();
  const ds = deniedSince(f);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {withAudio && <Audio src={staticFile("audio/hacker_gagal_master.mp3")} />}
      <GlitchWrap t={FULL_AT.some((d) => f >= d && f < d + 7) ? ds : ds >= 0 && ds < 2 ? ds : -1} amp={FULL_AT.some((d) => f >= d && f < d + 7) ? 1.3 : 0.35}><KompleksHacker /></GlitchWrap>
      <Watermark />
      {!clean && <Overlay />}
      {!clean && <Subtitel />}
      {!clean && <EndCard />}
    </AbsoluteFill>
  );
};

const A = (n: number) => ATT.find((x) => x.n === n)!;
const mid = (n: number) => { const x = A(n); return x.keys[Math.floor(x.keys.length / 2)] ?? x.enter; };
export const HG_PICKS: number[] = [
  0, 40, hgAt("s01_hook", 0.8),
  hgAt("s02_konflik", 0.1), A(1).keys[1] + 4, A(1).keys[5] + 4,
  A(1).enter + 14, A(1).den + 10, mid(4), A(4).den + 3, mid(7), A(7).den + 4,
  mid(15), A(20).keys[3], A(20).enter + 20, A(20).den + 8, mid(25), UNDUH_FROM + 50,
  LANGGANAN_FROM + 30, A(30).den + 10, mid(35), BLACKOUT_AT + 20,
  hgAt("s04_analogi", 0.3), hgAt("s04_analogi", 0.8),
  mid(43), A(47).keys[3], A(47).den + 6, JATUH_AT + 20,
  hgAt("s05_klimaks", 0.4) + 200, hgAt("s05_klimaks", 0.9),
];

export const PratinjauHacker: React.FC = () => {
  const i = useCurrentFrame();
  const pick = HG_PICKS[Math.min(HG_PICKS.length - 1, i)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}><HackerGagal withAudio={false} /></Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900, color: "#fbbf24", textShadow: "0 2px 5px #000" }}>#{String(i + 1).padStart(2, "0")} f{pick} ({(pick / HG_FPS).toFixed(1)}s)</div>
    </AbsoluteFill>
  );
};
export { HG_FPS, HG_FRAMES };
