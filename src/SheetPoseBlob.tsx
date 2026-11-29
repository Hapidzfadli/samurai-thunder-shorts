import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, drawBlob } from "./three/drawBlob";
import { bWalkSide, bRunSide, bWalkFront, bSitFront, bSitSide, bCrouchSide, bKneelSide, bBowSide, bJump } from "./three/blobKit";
import { ARCHIMEDES, ARCHIMEDES_HANDUK, HIERON, PANDAI_EMAS, DAFNE, PENJAGA } from "./SheetArchimedes";

const POSES: [string, BlobParams][] = [
  ["berdiri", ARCHIMEDES],
  ["jalan samping", { ...ARCHIMEDES, ...bWalkSide(0.25) }],
  ["lari samping", { ...ARCHIMEDES_HANDUK, ...bRunSide(0.25), expr: "kaget" }],
  ["lari menjauh", { ...DAFNE, ...bWalkFront(0.25, 1.4, true) }],
  ["duduk depan", { ...HIERON, ...bSitFront() }],
  ["duduk samping", { ...ARCHIMEDES, ...bSitSide(), expr: "sedih" }],
  ["jongkok (palu)", { ...PANDAI_EMAS, ...bCrouchSide(), armR: [150, 30] }],
  ["berlutut", { ...PENJAGA, ...bKneelSide() }],
  ["membungkuk", { ...PANDAI_EMAS, ...bBowSide(), expr: "licik" }],
  ["lompat", { ...ARCHIMEDES_HANDUK, ...bJump(), expr: "senang" }],
  ["kedip, 3/4", { ...DAFNE, turn: 0.6, blink: true, expr: "senang" }],
  ["tampak belakang", { ...HIERON, view: "back" }],
];
const Cv: React.FC<{ draw: (c: CanvasRenderingContext2D) => void }> = ({ draw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); draw(c); }, [draw]);
  return <canvas ref={ref} width={600} height={1000} style={{ width: 300, height: 500, background: "rgba(255,255,255,0.3)" }} />;
};
export const SheetPoseBlob: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f4efe4, #d8c4a0)", fontFamily: "Inter, sans-serif", color: "#3a2518", flexWrap: "wrap", flexDirection: "row", padding: 20, gap: 14 }}>
    {POSES.map(([n, p]) => (
      <div key={n} style={{ textAlign: "center", width: 300 }}>
        <Cv draw={(c) => drawBlob(c, p)} />
        <div style={{ fontSize: 26, fontWeight: 800 }}>{n}</div>
      </div>
    ))}
  </AbsoluteFill>
);
