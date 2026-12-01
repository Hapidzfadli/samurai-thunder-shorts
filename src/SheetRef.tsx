import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, drawBlob, blobHead } from "./three/drawBlob";
import { bRunSide, bJump } from "./three/blobKit";
import { DANI, BU_TINA, KULI } from "./SheetKurir";

/* Gaya "video referensi" (ref: true) dibanding blob lama; dua tokoh peniru: pria berompi kuning + wanita berkacamata sanggul */
export const REF_MAN: BlobParams = { build: "kurus", shirt: "#e3a928", pants: "#3a2a22", pantsFrac: 0.12, tie: "#7a3a28", collar: true, hair: "side", hairColor: "#2a1710", shoes: "#150f0d", expr: "datar", seed: 7 };
export const REF_LADY: BlobParams = { build: "sedang", shirt: "#6a48b0", pants: "#3a2a5a", pantsFrac: 0.12, hair: "bun", hairColor: "#8a4a2a", glasses: "round", collar: true, shoes: "#150f0d", expr: "senang", seed: 9 };
const CH: [string, BlobParams][] = [["Pria rompi", REF_MAN], ["Wanita berkacamata", REF_LADY], ["Dani", DANI], ["Bu Tina", BU_TINA], ["Kuli", KULI]];
const Cv: React.FC<{ draw: (c: CanvasRenderingContext2D) => void; w?: number }> = ({ draw, w = 300 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); draw(c); }, [draw]);
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};
const Hd: React.FC<{ p: BlobParams }> = ({ p }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 400, 400); blobHead(c, p, 200, 200); }, [p]);
  return <canvas ref={ref} width={400} height={400} style={{ width: 180, height: 180 }} />;
};
const Lbl: React.FC<{ t: string; s?: number }> = ({ t, s = 22 }) => <div style={{ fontSize: s, fontWeight: 800, textAlign: "center" }}>{t}</div>;
export const SheetRef: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f4eedd, #d2c8a8)", fontFamily: "Inter, sans-serif", color: "#2a1e14" }}>
    <div style={{ position: "absolute", top: 14, left: 40, fontSize: 38, fontWeight: 900 }}>Gaya referensi (ref: true): tiap pasang = lama (kiri) vs referensi (kanan)</div>
    <div style={{ position: "absolute", top: 66, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {CH.map(([n, p]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <div style={{ display: "flex" }}>
            <Cv draw={(c) => drawBlob(c, { ...p, ref: false })} w={230} />
            <Cv draw={(c) => drawBlob(c, { ...p, ref: true })} w={230} />
          </div>
          <Lbl t={n} />
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 640, left: 40, fontSize: 28, fontWeight: 800 }}>Ekspresi (gaya referensi)</div>
    <div style={{ position: "absolute", top: 680, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {(["datar", "senang", "licik", "marah", "kaget", "takut", "sedih", "meringis"] as const).map((e, i) => (
        <div key={e} style={{ textAlign: "center" }}><Hd p={{ ...REF_MAN, ref: true, expr: e, mouthOpen: e === "kaget" || e === "senang" || e === "meringis" ? 1 : 0, seed: 7 + i }} /><Lbl t={e} s={20} /></div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 900, left: 40, fontSize: 28, fontWeight: 800 }}>Pose (gaya referensi)</div>
    <div style={{ position: "absolute", top: 930, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {([["diam", {}], ["lari", bRunSide(0.2)], ["lompat", { ...bJump(), expr: "kaget", mouthOpen: 1 }], ["menunjuk", { armR: [150, 10], armL: [-12, 20], expr: "licik" }], ["marah", { armL: [-60, -80], armR: [60, 80], expr: "marah", mouthOpen: 1 }]] as [string, object][]).map(([n, ex]) => (
        <div key={n} style={{ textAlign: "center" }}><Cv draw={(c) => drawBlob(c, { ...REF_MAN, ref: true, ...ex })} w={190} /><Lbl t={n} s={20} /></div>
      ))}
    </div>
  </AbsoluteFill>
);
