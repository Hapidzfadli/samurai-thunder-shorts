import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, drawBlob } from "./three/drawBlob";
import { bRunSide, bJump } from "./three/blobKit";
import { DANI, BU_TINA, BU_HAJI, KULI } from "./SheetKurir";

/* Perbandingan gaya blob lama (lengan/kaki garis) dengan gaya TOON BOOM (toon: true). */
const SKIN: Record<string, string> = { Dani: "#f2c9a0", "Bu Tina": "#e8b890", "Bu Haji": "#ecc8a8", Kuli: "#d4a070" };
const CH: [string, BlobParams][] = [["Dani", DANI], ["Bu Tina", BU_TINA], ["Bu Haji", BU_HAJI], ["Kuli", KULI]];
const Cv: React.FC<{ draw: (c: CanvasRenderingContext2D) => void; w?: number }> = ({ draw, w = 300 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); draw(c); }, [draw]);
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};
const Lbl: React.FC<{ t: string; s?: number }> = ({ t, s = 24 }) => <div style={{ fontSize: s, fontWeight: 800, textAlign: "center" }}>{t}</div>;
export const SheetToon: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f4eedd, #d2c8a8)", fontFamily: "Inter, sans-serif", color: "#2a1e14" }}>
    <div style={{ position: "absolute", top: 18, left: 40, fontSize: 42, fontWeight: 900 }}>Gaya TOON BOOM vs blob lama (tiap pasang: kiri lama, kanan toon)</div>
    <div style={{ position: "absolute", top: 80, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {CH.map(([n, p]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <div style={{ display: "flex" }}>
            <Cv draw={(c) => drawBlob(c, p)} w={260} />
            <Cv draw={(c) => drawBlob(c, { ...p, skin: SKIN[n], toon: true })} w={260} />
          </div>
          <Lbl t={n} />
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 640, left: 40, fontSize: 30, fontWeight: 800 }}>Pose toon: diam · lari · lompat · menunjuk · duduk</div>
    <div style={{ position: "absolute", top: 690, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {[
        ["diam", {}], ["lari", bRunSide(0.2)], ["lompat", { ...bJump(), expr: "kaget" as const, mouthOpen: 1 }],
        ["menunjuk", { armR: [150, 10] as [number, number], armL: [-12, 20] as [number, number], expr: "licik" as const }], ["marah", { armL: [-60, -80] as [number, number], armR: [60, 80] as [number, number], expr: "marah" as const, mouthOpen: 1, emote: "anger" as const, emoteT: 0.6 }],
      ].map(([n, extra]) => (
        <div key={n as string} style={{ textAlign: "center" }}>
          <Cv draw={(c) => drawBlob(c, { ...DANI, skin: SKIN.Dani, toon: true, ...(extra as object) })} w={240} />
          <Lbl t={n as string} s={22} />
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
