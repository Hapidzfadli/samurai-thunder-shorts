import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import timing from "./eureka_timing.json";
import { EU_ORDER as RC_ORDER, EU_SCENES as RC_SCENES, TOTAL_FRAMES_EUREKA as TOTAL_FRAMES_REDCHIEF, EuCaptions as RcCaptions } from "./scenesEureka";
import { Watermark } from "./Watermark";

const OVERLAP = 8;
export const TOTAL_FRAMES_EU = TOTAL_FRAMES_REDCHIEF;
const SC = timing.scenes as Record<string, { startFrame: number }>;

const Dissolve: React.FC<{ first?: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, OVERLAP], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Eureka: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => (
  <AbsoluteFill style={{ background: "black" }}>
    {withAudio && <Audio src={staticFile("audio/eureka_master.mp3")} />}
    {RC_ORDER.map((key, i) => {
      const from = SC[key].startFrame;
      const last = i === RC_ORDER.length - 1;
      const nextFrom = last ? TOTAL_FRAMES_REDCHIEF : SC[RC_ORDER[i + 1]].startFrame;
      const Comp = RC_SCENES[key];
      return (
        <Sequence key={key} from={from} durationInFrames={nextFrom - from + (last ? 0 : OVERLAP)} name={key}>
          <Dissolve first={i === 0}>
            <Comp />
          </Dissolve>
        </Sequence>
      );
    })}
    <Watermark />
    <RcCaptions />
  </AbsoluteFill>
);
