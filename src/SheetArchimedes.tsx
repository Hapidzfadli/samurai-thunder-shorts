import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, BlobExpr, drawBlob, blobHead } from "./three/drawBlob";

/* ================================================================== */
/* CAST "EUREKA!" — Archimedes & mahkota emas Raja Hieron II           */
/* (Sirakusa ±250 SM, kisah menurut Vitruvius, De Architectura IX).    */
/* ================================================================== */
export const ARCHIMEDES: BlobParams = {
  build: "kurus", shirt: "#f2ece0", sash: "#3a6aa8", belt: "#8a5a2a", hair: "messy", hairColor: "#6a625a",
  beard: "#6a625a", sandals: true, shoes: "#a0703a", expr: "datar", seed: 31,
};
export const ARCHIMEDES_HANDUK: BlobParams = {
  build: "kurus", shirt: "#f7f4ee", pants: "#e6dcc4", pantsFrac: 0.32, hair: "messy", hairColor: "#6a625a",
  beard: "#6a625a", shoes: "#f7f4ee", expr: "kaget", mouthOpen: 1, armL: -150, armR: 160, seed: 32,
};
export const HIERON: BlobParams = {
  build: "gendut", shirt: "#7a3a8a", sash: "#e0b040", belt: "#e0b040", hair: "bowl", hairColor: "#3a2a22",
  beard: "#3a2a22", hat: "laurel", sandals: true, shoes: "#8a5a2a", expr: "marah", seed: 33,
};
export const PANDAI_EMAS: BlobParams = {
  build: "pir", shirt: "#b89a6a", apron: "#6a4426", hair: "side", hairColor: "#2a2a2a", mustache: true,
  sandals: true, shoes: "#6a4426", expr: "licik", seed: 34,
};
export const DAFNE: BlobParams = {
  build: "sedang", shirt: "#e8e0cc", belt: "#c8642a", hair: "long", hairColor: "#3a2416", sandals: true,
  shoes: "#a0703a", expr: "kaget", seed: 35,
};
export const PENJAGA: BlobParams = {
  build: "kekar", shirt: "#a83a2a", pants: "#8a6a3a", pantsFrac: 0.22, belt: "#c8962a", hair: "bowl", hairColor: "#2a2a2a",
  sandals: true, shoes: "#6a4426", expr: "datar", seed: 36,
};
export const NENEK_WARGA: BlobParams = {
  build: "nenek", shirt: "#5a7a5a", sash: "#c8b890", hair: "bun", hairColor: "#d8d4cc", sandals: true, shoes: "#6a4426",
  expr: "kaget", mouthOpen: 1, seed: 37,
};

const CAST: [string, string, string, BlobParams, boolean?][] = [
  ["Archimedes", "DODI · ±60 th · kurus", "Chiton putih, himation biru, sandal tali, janggut pendek", ARCHIMEDES],
  ["Archimedes (lari)", "adegan EUREKA", "Hanya handuk melorot + bar SENSOR", ARCHIMEDES_HANDUK, true],
  ["Raja Hieron II", "DODI (tegas) · gendut", "Chiton ungu, mahkota daun salam emas, selempang emas", HIERON],
  ["Kallias, pandai emas", "DODI (licik) · fiktif · pir", "Celemek kulit, kumis tipis, berkeringat saat ketahuan", PANDAI_EMAS],
  ["Dafne, pelayan pemandian", "ARA · fiktif · sedang", "Chiton krem, tali pinggang oranye, rambut panjang", DAFNE],
  ["Penjaga istana", "figuran · kekar", "Tunik merah, sabuk perunggu, tombak", PENJAGA],
  ["Nenek warga", "figuran · nenek", "Gaun hijau, kaget melihat Archimedes", NENEK_WARGA],
];

const EXPR: [string, BlobParams, BlobExpr, number?][] = [
  ["berpikir", ARCHIMEDES, "datar"],
  ["buntu", ARCHIMEDES, "sedih"],
  ["panik", ARCHIMEDES, "takut"],
  ["EUREKA!", ARCHIMEDES, "kaget", 1],
  ["puas", ARCHIMEDES, "senang"],
  ["raja curiga", HIERON, "licik"],
  ["raja marah", HIERON, "marah"],
  ["pandai emas licik", PANDAI_EMAS, "licik"],
  ["ketahuan", PANDAI_EMAS, "meringis"],
];

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, w, h);
    draw(c);
  }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};

export const SheetArchimedes: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f4efe4, #d8c4a0)", fontFamily: "Inter, sans-serif", color: "#3a2518" }}>
    <div style={{ position: "absolute", top: 22, left: 40, fontSize: 44, fontWeight: 900 }}>EUREKA! · Lembar karakter (Sirakusa ±250 SM)</div>
    <div style={{ position: "absolute", top: 90, left: 0, right: 0, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, v, d, p, sensor]) => (
        <div key={n} style={{ width: 330, textAlign: "center", position: "relative" }}>
          <Cv w={600} h={1000} draw={(c) => drawBlob(c, p)} style={{ width: 330, height: 550 }} />
          {sensor ? (
            <div style={{ position: "absolute", top: 318, left: 95, width: 140, height: 40, background: "#111", color: "#fff", fontWeight: 900, fontSize: 24, lineHeight: "40px", transform: "rotate(-6deg)" }}>SENSOR</div>
          ) : null}
          <div style={{ fontSize: 30, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 21, fontWeight: 700, color: "#8a3a2a" }}>{v}</div>
          <div style={{ fontSize: 19, opacity: 0.8, height: 52 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 790, left: 40, fontSize: 32, fontWeight: 800 }}>Ekspresi yang dipakai</div>
    <div style={{ position: "absolute", top: 840, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e, mo], i) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={300} h={320} draw={(c) => blobHead(c, { ...p, expr: e, mouthOpen: mo ?? 0, seed: 40 + i }, 150, 185)} style={{ width: 220, height: 235 }} />
          <div style={{ fontSize: 24, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
