import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, BlobExpr, blobHead } from "./three/drawBlob";
import { ROSA, LUIS, TURIS_A, TURIS_B } from "./SheetTarantula";

const EX: BlobExpr[] = ["datar", "senang", "licik", "kaget", "takut", "marah", "meringis", "sedih"];
const Cv: React.FC<{ draw: (c: CanvasRenderingContext2D) => void }> = ({ draw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 320, 360); draw(c); });
  return <canvas ref={ref} width={320} height={360} style={{ width: 200, height: 225 }} />;
};
const ROWS: [string, BlobParams, Partial<BlobParams>][] = [
  ["Rosa depan", ROSA, {}], ["Luis depan", LUIS, {}], ["Turis B depan", TURIS_B, {}],
  ["Rosa samping", ROSA, { view: "side" }], ["Rosa ¾", ROSA, { turn: 0.6 }], ["Turis A", TURIS_A, {}],
];
export const SheetWajah: React.FC = () => (
  <AbsoluteFill style={{ background: "#e8ecf0", fontFamily: "Inter, sans-serif", padding: 10 }}>
    {ROWS.map(([n, p, extra]) => (
      <div key={n} style={{ display: "flex", alignItems: "center" }}>
        <div style={{ width: 150, fontSize: 22, fontWeight: 800 }}>{n}</div>
        {EX.map((e) => <Cv key={e} draw={(c) => blobHead(c, { ...p, ...extra, expr: e }, 160, 200)} />)}
      </div>
    ))}
  </AbsoluteFill>
);
