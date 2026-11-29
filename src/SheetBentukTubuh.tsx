import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, drawBlob, blobHead, BlobExpr } from "./three/drawBlob";

/* Prototipe gaya tokoh baru: kepala tidak bulat kaku, bentuk tubuh beragam. */
const CAST: [string, string, BlobParams][] = [
  ["Gendut", "badan tong, kaki pendek", { build: "gendut", shirt: "#f4f0e8", pants: "#e8873a", pantsFrac: 0.38, hair: "bowl", hairColor: "#3a2a22", expr: "datar", seed: 3 }],
  ["Kerempeng", "badan sempit, kaki panjang, kepala lonjong", { build: "kurus", shirt: "#a8382e", pants: "#3e4a5e", pantsFrac: 0.25, hair: "messy", hairColor: "#6a4426", expr: "takut", buttons: true, seed: 5 }],
  ["Sedang", "badan telur (tokoh utama)", { build: "sedang", shirt: "#e8873a", buttons: true, collar: true, hair: "ponytail", hairColor: "#7a4520", expr: "licik", glasses: "sun", seed: 7 }],
  ["Kekar", "bahu lebar, menyempit ke bawah", { build: "kekar", shirt: "#8a929c", pants: "#2a2e36", pantsFrac: 0.18, hat: "police", hatColor: "#2a2e3a", mustache: true, hairColor: "#3a2a22", glasses: "sun", buttons: true, expr: "meringis", seed: 9 }],
  ["Pir", "atas sempit, bawah gemuk", { build: "pir", shirt: "#e8e0cc", pants: "#5a4a3a", pantsFrac: 0.3, tie: "#6a2a2a", hat: "bowler", hatColor: "#3a2e26", hairColor: "#3a2416", expr: "senang", seed: 11 }],
  ["Anak", "kepala besar, badan kecil", { build: "anak", shirt: "#3a6aa8", pants: "#6a5a3e", pantsFrac: 0.3, hair: "spiky", hairColor: "#c8642a", hat: "headband", hatColor: "#c83a2a", expr: "senang", seed: 13 }],
  ["Nenek", "pendek, gaun lonceng", { build: "nenek", shirt: "#8a6aa0", hair: "bun", hairColor: "#d8d4cc", glasses: "round", expr: "marah", seed: 15 }],
];

const EXPRS: BlobExpr[] = ["datar", "senang", "licik", "kaget", "takut", "marah", "meringis", "sedih"];

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, w, h);
    draw(c);
  }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};

export const SheetBentukTubuh: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f2efe8, #d9c9b0)", fontFamily: "Inter, sans-serif", color: "#3a2518" }}>
    <div style={{ position: "absolute", top: 24, left: 40, fontSize: 44, fontWeight: 900 }}>Prototipe gaya tokoh baru: kepala lentur + bentuk tubuh beragam</div>
    <div style={{ position: "absolute", top: 88, left: 0, right: 0, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, d, p]) => (
        <div key={n} style={{ width: 330, textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawBlob(c, p)} style={{ width: 330, height: 550 }} />
          <div style={{ fontSize: 34, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 21, opacity: 0.8, height: 56 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 760, left: 40, fontSize: 32, fontWeight: 800 }}>Ekspresi (kepala tidak tertutup apa pun)</div>
    <div style={{ position: "absolute", top: 810, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPRS.map((e, i) => (
        <div key={e} style={{ textAlign: "center" }}>
          <Cv
            w={300}
            h={300}
            draw={(c) => blobHead(c, { build: i % 2 ? "kurus" : "sedang", expr: e, hair: (["bowl", "messy", "ponytail", "side", "bald", "spiky", "bowl", "bun"] as const)[i], hairColor: ["#3a2a22", "#6a4426", "#7a4520", "#2a2a2a", "#000", "#c8642a", "#3a2a22", "#8a8680"][i], seed: 20 + i }, 150, 160)}
            style={{ width: 240, height: 240 }}
          />
          <div style={{ fontSize: 28, fontWeight: 800 }}>{e}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
