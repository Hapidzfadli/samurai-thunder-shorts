import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { BlobParams, BlobExpr, drawBlob, blobHead } from "./three/drawBlob";

/* CAST "KURIR PAKET TERAKHIR" (cerita orisinal, semua tokoh fiktif) */
export const DANI: BlobParams = {
  build: "kurus", shirt: "#e8702a", pants: "#2a3a5a", pantsFrac: 0.3, hat: "beanie", hatColor: "#2a3a5a", hair: "messy", hairColor: "#2a1a12", collar: true, buttons: true,
  strap: "#3a2a1a", shoes: "#2a2a2a", expr: "senang", seed: 101, sweat: false,
};
export const BU_TINA: BlobParams = {
  build: "pir", shirt: "#d86a8a", pants: "#a84a6a", pantsFrac: 0.25, hair: "bun", hairColor: "#3a2a1a", pattern: "plaid", patternColor: "#f0a0b8", shoes: "#6a4a3a", expr: "senang", seed: 102, blush: 0.5,
};
export const BU_HAJI: BlobParams = {
  build: "nenek", shirt: "#6a8a5a", sash: "#f0e0b0", hair: "bun", hairColor: "#d8d4cc", glasses: "round", shoes: "#5a3a26", expr: "marah", seed: 103,
};
export const KULI: BlobParams = {
  build: "kekar", shirt: "#4a6a8a", pants: "#3a3a3a", pantsFrac: 0.28, hat: "headband", hatColor: "#c83a2a", hair: "bald", mustache: true, shoes: "#2a2a2a", expr: "datar", seed: 104,
};
export const TUKANG_BECAK: BlobParams = {
  build: "gendut", shirt: "#c8a030", pants: "#4a3a2a", pantsFrac: 0.26, hat: "bowler", hatColor: "#3a5a3a", mustache: true, shoes: "#3a2a1a", expr: "kaget", seed: 105, buttons: true,
};
export const PEMBELI: BlobParams = {
  build: "sedang", shirt: "#5a8aa8", pants: "#3a4a5a", pantsFrac: 0.3, hair: "ponytail", hairColor: "#2a1a12", shoes: "#3a2a2a", expr: "kaget", seed: 106,
};
export const ANAK_K: BlobParams = { build: "anak", shirt: "#e8c030", pants: "#3a4a8a", pantsFrac: 0.3, hair: "bowl", hairColor: "#2a1a12", shoes: "#4a2a1a", expr: "senang", seed: 107 };

const CAST: [string, string, string, BlobParams][] = [
  ["Dani (kurir)", "DODI · kurus", "Rompi oranye, topi kupluk, tas selempang", DANI],
  ["Bu Tina (pelanggan)", "ARA · pir", "Daster kotak merah muda, sanggul", BU_TINA],
  ["Bu Haji (pedagang beras)", "ARA · nenek", "Kacamata, selendang, galak", BU_HAJI],
  ["Kuli galon", "figuran · kekar", "Ikat kepala merah, kumis", KULI],
  ["Tukang becak", "figuran · gendut", "Topi bundar hijau, kumis", TUKANG_BECAK],
  ["Pembeli", "figuran · sedang", "Kuncir kuda, terkejut", PEMBELI],
  ["Anak kecil", "figuran · anak", "Kemeja kuning", ANAK_K],
];
const EXPR: [string, BlobParams, BlobExpr, number?][] = [
  ["Dani panik", DANI, "takut", 1], ["Dani kaget", DANI, "kaget", 1], ["Dani lelah", DANI, "sedih"], ["Dani nekat", DANI, "marah", 1],
  ["Bu Tina senang", BU_TINA, "senang", 1], ["Bu Haji marah", BU_HAJI, "marah", 1], ["Kuli datar", KULI, "datar"], ["Becak kaget", TUKANG_BECAK, "kaget", 1],
];
const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
export const SheetKurir: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f2ecdc, #c8c0a0)", fontFamily: "Inter, sans-serif", color: "#2a1e14" }}>
    <div style={{ position: "absolute", top: 18, left: 40, fontSize: 42, fontWeight: 900 }}>KURIR PAKET TERAKHIR · Lembar karakter (semua fiktif; anjing galak = prop 3D)</div>
    <div style={{ position: "absolute", top: 70, left: 0, right: 0, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={{ width: 330, textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawBlob(c, p)} style={{ width: 300, height: 500 }} />
          <div style={{ fontSize: 26, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#a83a2a" }}>{v}</div>
          <div style={{ fontSize: 18, opacity: 0.8, height: 48 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 700, left: 40, fontSize: 30, fontWeight: 800 }}>Ekspresi</div>
    <div style={{ position: "absolute", top: 740, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e, mo], i) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={300} h={340} draw={(c) => blobHead(c, { ...p, expr: e, mouthOpen: mo ?? 0, seed: 70 + i }, 150, 200)} style={{ width: 200, height: 226 }} />
          <div style={{ fontSize: 20, fontWeight: 800 }}>{n}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
