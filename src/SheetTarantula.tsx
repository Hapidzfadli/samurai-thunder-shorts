import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, BlobExpr, drawBlob, blobHead } from "./three/drawBlob";

/* ================================================================== */
/* CAST "3.000 TARANTULA DI KAUS KAKI" (Bandara Lima, Nov 2026).        */
/* Tersangka DIBUAT FIKTIF (nama & wajah karangan, tanpa kewarganegaraan). */
/* ================================================================== */
export const ROSA: BlobParams = {
  build: "sedang", shirt: "#2e3f66", pants: "#1e2840", pantsFrac: 0.28, belt: "#141820", buttons: true, collar: true,
  hair: "bun", hairColor: "#2a1a12", shoes: "#141414", expr: "kaget", seed: 61, uniform: true, badge: "#e0b040", nametag: true, gloves: "#5ab0e8",
};
export const LUIS: BlobParams = {
  build: "gendut", shirt: "#2e3f66", pants: "#1e2840", pantsFrac: 0.26, belt: "#141820", buttons: true,
  hat: "police", hatColor: "#1e2840", mustache: true, hairColor: "#2a2a2a", shoes: "#141414", expr: "datar", seed: 62, uniform: true, badge: "#e0b040", nametag: true, cord: "#e0b040",
};
export const OPERATOR: BlobParams = {
  build: "sedang", shirt: "#7a8a9a", pants: "#3a4250", pantsFrac: 0.3, hair: "side", hairColor: "#2a2a2a", glasses: "round", shoes: "#222", expr: "takut", seed: 63, uniform: true, nametag: true,
};
export const TURIS_A: BlobParams = {
  build: "kurus", shirt: "#e8a040", pants: "#c8b890", pantsFrac: 0.3, hair: "messy", hairColor: "#c8a060", glasses: "sun", shoes: "#8a5a2a", expr: "licik", seed: 64, pattern: "hawaii", patternColor: "#f4e8a0", strap: "#3a2a1a", collar: true,
};
export const TURIS_B: BlobParams = {
  build: "pir", shirt: "#4a8a5a", pants: "#3a3a3a", pantsFrac: 0.32, hat: "beanie", hatColor: "#c83a2a", hairColor: "#5a3a22", shoes: "#3a2a1a", expr: "takut", sweat: true, seed: 65, pattern: "stripes", patternColor: "#3a6a4a", strap: "#2a3a5a",
};
export const TURIS_C: BlobParams = {
  build: "kekar", shirt: "#8a5aa0", pants: "#2a3a5a", pantsFrac: 0.25, hair: "bald", beard: "#8a6a4a", shoes: "#222", expr: "datar", seed: 66, pattern: "plaid", patternColor: "#5a3a6a", buttons: true,
};
export const PENUMPANG: BlobParams = {
  build: "nenek", shirt: "#d86a8a", sash: "#f0d0a0", hair: "bun", hairColor: "#d8d4cc", glasses: "round", shoes: "#6a4426", expr: "kaget", mouthOpen: 1, seed: 67,
};

const CAST: [string, string, string, BlobParams][] = [
  ["Petugas Rosa", "ARA · fiktif · sedang", "Seragam bea cukai biru tua, sanggul; membuka koper", ROSA],
  ["Pak Luis", "DODI · fiktif · gendut", "Kepala petugas, topi dinas, kumis", LUIS],
  ["Operator X-ray", "figuran · sedang", "Kacamata bulat, gugup melihat layar", OPERATOR],
  ["Penumpang A", "tersangka FIKTIF · kurus", "Kemeja oranye, kacamata hitam, sok santai", TURIS_A],
  ["Penumpang B", "tersangka FIKTIF · pir", "Kupluk merah, berkeringat", TURIS_B],
  ["Penumpang C", "tersangka FIKTIF · kekar", "Botak berjanggut pendek, diam", TURIS_C],
  ["Nenek penumpang", "figuran · nenek", "Pingsan melihat laba-laba", PENUMPANG],
];
const EXPR: [string, BlobParams, BlobExpr, number?][] = [
  ["Rosa curiga", ROSA, "licik"], ["Rosa kaget", ROSA, "kaget", 1], ["Rosa jijik", ROSA, "meringis"], ["Luis tegas", LUIS, "marah"],
  ["A sok santai", TURIS_A, "senang"], ["A ketahuan", TURIS_A, "meringis"], ["B panik", TURIS_B, "takut"], ["C datar", TURIS_C, "datar"],
];
const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
export const SheetTarantula: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#eef1f4, #b8c4d0)", fontFamily: "Inter, sans-serif", color: "#1e2840" }}>
    <div style={{ position: "absolute", top: 22, left: 40, fontSize: 44, fontWeight: 900 }}>3.000 TARANTULA DI KAUS KAKI · Lembar karakter (tersangka fiktif)</div>
    <div style={{ position: "absolute", top: 90, left: 0, right: 0, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={{ width: 330, textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawBlob(c, p)} style={{ width: 330, height: 550 }} />
          <div style={{ fontSize: 30, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 21, fontWeight: 700, color: "#a83a2a" }}>{v}</div>
          <div style={{ fontSize: 19, opacity: 0.8, height: 52 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 790, left: 40, fontSize: 32, fontWeight: 800 }}>Ekspresi</div>
    <div style={{ position: "absolute", top: 840, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e, mo], i) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={300} h={340} draw={(c) => blobHead(c, { ...p, expr: e, mouthOpen: mo ?? 0, seed: 70 + i }, 150, 200)} style={{ width: 230, height: 260 }} />
          <div style={{ fontSize: 24, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
