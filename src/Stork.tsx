import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import timing from "./stork_timing.json";
import { ST_ORDER, ST_SCENES, TOTAL_FRAMES_STORK, StCaptions } from "./scenesStork";
import { Watermark } from "./Watermark";

const OVERLAP = 8;
export const TOTAL_FRAMES_ST = TOTAL_FRAMES_STORK;
const SC = timing.scenes as Record<string, { startFrame: number }>;

const Dissolve: React.FC<{ first?: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, OVERLAP], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Stork: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => (
  <AbsoluteFill style={{ background: "black" }}>
    {withAudio && <Audio src={staticFile("audio/stork_master.mp3")} />}
    {ST_ORDER.map((key, i) => {
      const from = SC[key].startFrame;
      const last = i === ST_ORDER.length - 1;
      const nextFrom = last ? TOTAL_FRAMES_ST : SC[ST_ORDER[i + 1]].startFrame;
      const Comp = ST_SCENES[key];
      return (
        <Sequence key={key} from={from} durationInFrames={nextFrom - from + (last ? 0 : OVERLAP)} name={key}>
          <Dissolve first={i === 0}>
            <Comp />
          </Dissolve>
        </Sequence>
      );
    })}
    <Watermark />
    <StCaptions />
  </AbsoluteFill>
);

/** pratinjau still: tiap frame komposisi ini = satu frame terpilih dari video (lembar kontak) */
export const ST_PICKS: number[] = (() => {
  const out: number[] = [];
  const total = TOTAL_FRAMES_ST;
  const CEK: number[] = []; // isi untuk cek ulang frame tertentu
  if (CEK.length) return CEK;
  for (let f = 4; f < total; f += 36) out.push(f);
  return out;
})();
export const PratinjauVideoStork: React.FC = () => {
  const i = useCurrentFrame();
  const pick = ST_PICKS[Math.min(i, ST_PICKS.length - 1)];
  return (
    <AbsoluteFill key={pick}>
      <Sequence from={i - pick}>
        <Stork withAudio={false} />
      </Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 40, fontWeight: 900, color: "#0f0", textShadow: "0 2px 4px #000" }}>f{pick}</div>
    </AbsoluteFill>
  );
};
