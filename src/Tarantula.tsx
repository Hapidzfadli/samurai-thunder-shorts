import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import timing from "./tarantula_timing.json";
import { TA_ORDER, TA_SCENES, TOTAL_FRAMES_TARANTULA, TaCaptions } from "./scenesTarantula";
import { Watermark } from "./Watermark";

const OVERLAP = 8;
export const TOTAL_FRAMES_TA = TOTAL_FRAMES_TARANTULA;
const SC = timing.scenes as Record<string, { startFrame: number }>;

const Dissolve: React.FC<{ first?: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, OVERLAP], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Tarantula: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => (
  <AbsoluteFill style={{ background: "black" }}>
    {withAudio && <Audio src={staticFile("audio/tarantula_master.mp3")} />}
    {TA_ORDER.map((key, i) => {
      const from = SC[key].startFrame;
      const last = i === TA_ORDER.length - 1;
      const nextFrom = last ? TOTAL_FRAMES_TA : SC[TA_ORDER[i + 1]].startFrame;
      const Comp = TA_SCENES[key];
      return (
        <Sequence key={key} from={from} durationInFrames={nextFrom - from + (last ? 0 : OVERLAP)} name={key}>
          <Dissolve first={i === 0}>
            <Comp />
          </Dissolve>
        </Sequence>
      );
    })}
    <Watermark />
    <TaCaptions />
  </AbsoluteFill>
);

/** pratinjau still: tiap frame komposisi ini = satu frame terpilih dari video (lembar kontak) */
export const TA_PICKS: number[] = (() => {
  const out: number[] = [];
  const total = TOTAL_FRAMES_TA;
  const CEK: number[] = []; // isi untuk cek ulang frame tertentu
  if (CEK.length) return CEK;
  for (let f = 4; f < total; f += 36) out.push(f);
  return out;
})();
export const PratinjauVideoTarantula: React.FC = () => {
  const i = useCurrentFrame();
  const pick = TA_PICKS[Math.min(i, TA_PICKS.length - 1)];
  return (
    <AbsoluteFill key={pick}>
      <Sequence from={i - pick}>
        <Tarantula withAudio={false} />
      </Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 40, fontWeight: 900, color: "#0f0", textShadow: "0 2px 4px #000" }}>f{pick}</div>
    </AbsoluteFill>
  );
};
