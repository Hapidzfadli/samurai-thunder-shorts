import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, BlobExpr, drawBlob, blobHead } from "./three/drawBlob";

/* ================================================================== */
/* CAST "LOMBA PUNYA ANAK" (Toronto 1926-1936). Ibu-ibu & pria penentang FIKTIF; */
/* Millar & hakim = tokoh sejarah (sudah wafat) dalam bentuk kartun.            */
/* ================================================================== */
export const MILLAR: BlobParams = {
  build: "kurus", shirt: "#4a4a54", pants: "#2a2a30", pantsFrac: 0.3, tie: "#9a1c20", collar: true, buttons: true, hair: "side", hairColor: "#b8b4aa",
  hat: "bowler", hatColor: "#22222a", glasses: "round", mustache: true, shoes: "#1a1a1a", expr: "licik", seed: 81,
};
export const NOTARIS: BlobParams = {
  build: "pir", shirt: "#22222a", pants: "#14141a", pantsFrac: 0.3, tie: "#d8d0b8", collar: true, buttons: true, hair: "side", hairColor: "#6a625a",
  glasses: "round", mustache: true, shoes: "#1a1a1a", expr: "datar", seed: 82,
};
export const PRIA_1: BlobParams = {
  build: "gendut", shirt: "#7a5a3a", pants: "#4a3a2a", pantsFrac: 0.26, hat: "bowler", hatColor: "#3a2a1a", mustache: true, hairColor: "#4a3a2a", tie: "#2a4a2a", collar: true,
  shoes: "#2a1a10", expr: "marah", seed: 83,
};
export const PRIA_2: BlobParams = {
  build: "kekar", shirt: "#3a4a6a", pants: "#22283a", pantsFrac: 0.26, hat: "tophat", hatColor: "#18181e", hair: "bald", beard: "#6a5a4a", shoes: "#1a1a1a", expr: "meringis",
  seed: 84, collar: true, buttons: true, tie: "#c8a040",
};
export const PRIA_3: BlobParams = {
  build: "sedang", shirt: "#6a7a5a", pants: "#3a3a2a", pantsFrac: 0.28, hair: "bald", glasses: "round", mustache: true, shoes: "#2a2a1a", expr: "takut", seed: 85, collar: true, tie: "#8a3a3a",
};
export const IBU_1: BlobParams = {
  build: "pir", shirt: "#4a6a9a", pants: "#3a4a6a", pantsFrac: 0.22, apron: "#f0e8d8", hair: "bun", hairColor: "#5a3a22", shoes: "#3a2a1a", expr: "senang", seed: 86,
};
export const IBU_2: BlobParams = {
  build: "sedang", shirt: "#6a8a5a", pants: "#4a6a3a", pantsFrac: 0.22, hair: "long", hairColor: "#8a4a2a", shoes: "#3a2a1a", expr: "licik", seed: 87, pattern: "stripes", patternColor: "#8aa87a",
};
export const IBU_3: BlobParams = {
  build: "kekar", shirt: "#a8423a", pants: "#7a2a26", pantsFrac: 0.22, hair: "bowl", hairColor: "#2a1a12", shoes: "#2a1a10", expr: "senang", seed: 88, apron: "#f0e8d8",
};
export const IBU_4: BlobParams = {
  build: "nenek", shirt: "#8a5a9a", sash: "#f0d0a0", hair: "bun", hairColor: "#d8d4cc", glasses: "round", shoes: "#5a3a26", expr: "senang", seed: 89,
};
export const BU_SARI: BlobParams = {
  build: "sedang", shirt: "#c8a040", pants: "#8a6a2a", pantsFrac: 0.22, hat: "beanie", hatColor: "#8a3a4a", hair: "bun", hairColor: "#3a2a1a", shoes: "#2a1a10", expr: "marah", seed: 90, collar: true,
};
export const HAKIM: BlobParams = {
  build: "gendut", shirt: "#1a1a20", pants: "#12121a", pantsFrac: 0.2, tie: "#f4f0e8", collar: true, hair: "side", hairColor: "#e8e4dc", glasses: "round", mustache: true, shoes: "#14141a", expr: "datar", seed: 91,
};
export const ANAK_A: BlobParams = { build: "anak", shirt: "#e8a040", pants: "#3a4a6a", pantsFrac: 0.3, hair: "messy", hairColor: "#c8a060", shoes: "#4a2a1a", expr: "senang", seed: 92 };
export const ANAK_B: BlobParams = { build: "anak", shirt: "#d86a8a", pants: "#d86a8a", pantsFrac: 0.4, hair: "ponytail", hairColor: "#4a2a1a", shoes: "#2a1a10", expr: "senang", seed: 93 };
export const ANAK_C: BlobParams = { build: "anak", shirt: "#4a8a5a", pants: "#3a3a3a", pantsFrac: 0.3, hair: "bowl", hairColor: "#2a1a12", shoes: "#4a2a1a", expr: "kaget", seed: 94 };

const CAST: [string, string, string, BlobParams][] = [
  ["Charles V. Millar", "DODI · tokoh sejarah · kurus", "Pengacara usil, setelan abu, kacamata, kumis, topi bowler", MILLAR],
  ["Notaris Hadi", "DODI · fiktif · pir", "Pembaca wasiat, jas hitam, kacamata bulat", NOTARIS],
  ["Pria penentang 1", "ARA · fiktif · gendut", "Bowler cokelat, kumis, selalu kesal", PRIA_1],
  ["Pria penentang 2", "fiktif · kekar", "Topi tinggi, janggut pendek", PRIA_2],
  ["Pria penentang 3", "fiktif · sedang", "Botak, kacamata, takut", PRIA_3],
  ["Hakim Middleton", "DODI · tokoh sejarah · gendut", "Jubah hitam, rambut putih, kumis", HAKIM],
  ["Bu Sari", "ARA · fiktif · sedang", "Gugur dari lomba, topi cloche merah", BU_SARI],
];
const CAST2: [string, string, string, BlobParams][] = [
  ["Ibu pemenang 1", "ARA · fiktif · pir", "Gaun biru + celemek, sanggul", IBU_1],
  ["Ibu pemenang 2", "fiktif · sedang", "Gaun hijau bergaris, rambut panjang", IBU_2],
  ["Ibu pemenang 3", "fiktif · kekar", "Gaun merah + celemek, rambut bob", IBU_3],
  ["Ibu pemenang 4", "fiktif · nenek", "Gaun ungu, kacamata, rambut putih", IBU_4],
  ["Anak A", "figuran · anak", "Kemeja oranye, rambut berantakan", ANAK_A],
  ["Anak B", "figuran · anak", "Gaun pink, kuncir", ANAK_B],
  ["Anak C", "figuran · anak", "Kemeja hijau, poni mangkuk", ANAK_C],
];
const EXPR: [string, BlobParams, BlobExpr, number?][] = [
  ["Millar licik", MILLAR, "licik"], ["Notaris kaget", NOTARIS, "kaget", 1], ["Penentang marah", PRIA_1, "marah", 1], ["Penentang takut", PRIA_3, "takut"],
  ["Ibu semangat", IBU_1, "senang", 1], ["Bu Sari marah", BU_SARI, "marah", 1], ["Hakim tegas", HAKIM, "datar"], ["Ibu licik", IBU_2, "licik"],
];
const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
const Row: React.FC<{ items: [string, string, string, BlobParams][]; top: number }> = ({ items, top }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
    {items.map(([n, v, d, p]) => (
      <div key={n} style={{ width: 330, textAlign: "center" }}>
        <Cv w={600} h={1000} draw={(c) => drawBlob(c, p)} style={{ width: 300, height: 500 }} />
        <div style={{ fontSize: 28, fontWeight: 900 }}>{n}</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#a83a2a" }}>{v}</div>
        <div style={{ fontSize: 18, opacity: 0.8, height: 48 }}>{d}</div>
      </div>
    ))}
  </div>
);
export const SheetStork: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f2ecdc, #c8b898)", fontFamily: "Inter, sans-serif", color: "#2a1e14" }}>
    <div style={{ position: "absolute", top: 18, left: 40, fontSize: 42, fontWeight: 900 }}>LOMBA PUNYA ANAK · Lembar karakter (ibu & penentang FIKTIF)</div>
    <Row items={CAST} top={70} />
    <Row items={CAST2} top={700} />
    <div style={{ position: "absolute", top: 1330, left: 40, fontSize: 30, fontWeight: 800 }}>Ekspresi</div>
    <div style={{ position: "absolute", top: 1370, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e, mo], i) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={300} h={340} draw={(c) => blobHead(c, { ...p, expr: e, mouthOpen: mo ?? 0, seed: 70 + i }, 150, 200)} style={{ width: 200, height: 226 }} />
          <div style={{ fontSize: 20, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
