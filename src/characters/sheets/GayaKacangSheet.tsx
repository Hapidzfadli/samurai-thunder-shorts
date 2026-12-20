/* MOCKUP GAYA "KACANG" (opsional, belum standar): badan bulat seperti kacang, garis tinta tebal,
   mata putih berpupil titik dengan kelopak sayu, alis tipis, bintik pipi. Dibandingkan dengan gaya sekarang. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK, RetroExpr, RetroParams, drawRetro } from "../drawRetro";
import { pakaiKostum } from "../kostum";

const Fig: React.FC<{ p: RetroParams; w?: number }> = ({ p, w = 190 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); drawRetro(c, { light: 1, ...p }); });
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};
const cell: React.CSSProperties = { textAlign: "center", background: "rgba(255,250,238,0.55)", border: "2px solid #22160f22", borderRadius: 12, padding: 4, fontSize: 19, fontWeight: 700 };
const K = (p: RetroParams): RetroParams => ({ ...p, build: p.umur === "anak" ? "sedang" : "kacang", gaya: "kacang" });

const TOKOH: [string, RetroParams][] = [
  ["Tentara", { ...pakaiKostum({ build: "sedang", shirt: "#5e6e3e" } as RetroParams, "tentara", ["kantongDada", "taliSilang", "kantongPeluru", "benderaLengan"]), pocket: false, expr: "datar", hair: "cap" }],
  ["Masinis", { build: "sedang", shirt: "#3a5a9a", pants: "#2a3a6a", pantsFrac: 0.3, hat: "cap", hatColor: "#2f4f8f", buttons: true, belt: "#3a2a1a", aksesori: ["handuk", "kantongDada"], expr: "licik", hair: "side" }],
  ["Bapak warga", { build: "sedang", shirt: "#c8823a", motif: "kotak", pants: "#3a3a40", hair: "side", hairColor: "#2a1a14", mustache: true, expr: "bingung", aksesori: ["sandal"] }],
  ["Ibu berhijab", { build: "sedang", shirt: "#d86a8a", motif: "bunga", pants: "#7a3a5a", pantsFrac: 0.12, hat: "hijab", hatColor: "#4a7a9a", expr: "nyengir", aksesori: ["sandal"] }],
  ["Anak SD", { ...pakaiKostum({ build: "sedang", shirt: "#fff", umur: "anak" } as RetroParams, "anakSD"), hair: "cap", expr: "kaget", bintik: true }],
  ["Kakek", { build: "sedang", shirt: "#f2efe6", buttons: true, pants: "#4a3a2a", hat: "peci", umur: "lansia", tongkat: true, expr: "datar", mustache: true }],
];
const EKSPRESI: RetroExpr[] = ["datar", "licik", "marah", "kaget", "sedih", "senang", "tertawa", "bingung"];
const BASE = TOKOH[0][1];

export const SheetGayaKacang: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f3d9a8, #f6e8cc 55%, #d8b98a)", fontFamily: "Inter, sans-serif", color: INK, padding: "12px 18px" }}>
    <div style={{ fontSize: 34, fontWeight: 900 }}>MOCKUP GAYA “KACANG” — atas: gaya sekarang · bawah: gaya baru</div>
    {[false, true].map((k) => (
      <div key={String(k)} style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8, marginTop: 8 }}>
        {TOKOH.map(([n, p]) => <div key={n} style={{ ...cell, background: k ? "rgba(255,236,190,0.7)" : cell.background }}><Fig p={k ? K(p) : p} /><div>{n}{k ? " · baru" : ""}</div></div>)}
      </div>
    ))}
    <div style={{ fontSize: 28, fontWeight: 900, marginTop: 12 }}>EKSPRESI gaya baru (mata sayu khas, alis tipis)</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 4, marginTop: 6 }}>
      {EKSPRESI.map((e) => <div key={e} style={cell}><Fig w={138} p={K({ ...BASE, hat: "none", expr: e, bintik: e === "kaget" })} /><div>{e}</div></div>)}
    </div>
    <div style={{ fontSize: 28, fontWeight: 900, marginTop: 12 }}>TAMPAK & POSE gaya baru (lengan lentur)</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8, marginTop: 6 }}>
      <div style={cell}><Fig p={K({ ...BASE, view: "sideR", expr: "datar" })} /><div>samping</div></div>
      <div style={cell}><Fig p={K({ ...BASE, view: "back" })} /><div>belakang</div></div>
      <div style={cell}><Fig p={K({ ...BASE, expr: "marah", armR: [-150, -20], handR: "tunjuk", lentur: 0.6 })} /><div>menunjuk</div></div>
      <div style={cell}><Fig p={K({ ...BASE, expr: "tertawa", armL: [-140, 20], armR: [140, -20], lentur: 0.6, squash: -0.08 })} /><div>sorak</div></div>
      <div style={cell}><Fig p={K({ ...BASE, view: "sideR", expr: "licik", pitch: 10, legL: [30, 10], legR: [-25, 30], armL: [40, -30], armR: [-30, -40] })} /><div>jalan</div></div>
      <div style={cell}><Fig p={K({ ...BASE, expr: "takut", squash: 0.15, armL: [-40, -90], armR: [40, 90], lentur: 0.6 })} /><div>takut</div></div>
    </div>
  </AbsoluteFill>
);

/** BAJU 3D lapis 1: sebelum (datar) vs sesudah (bayangan jatuh, bevel, AO, tabung, kerutan, kilau langit) — dari dekat. */
const Dekat: React.FC<{ p: RetroParams; judul: string }> = ({ p, judul }) => (
  <div style={{ ...cell, width: 420, height: 520, position: "relative", overflow: "hidden", padding: 0 }}>
    <div style={{ position: "absolute", left: -90, top: -400 }}><Fig w={600} p={p} /></div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 6, fontSize: 24, fontWeight: 900, textShadow: "0 0 6px #fff" }}>{judul}</div>
  </div>
);
export const SheetBaju3d: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f3d9a8, #e8c890)", fontFamily: "Inter, sans-serif", color: INK, padding: 14 }}>
    <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 8 }}>BAJU 3D — kiri: datar (sebelum) · kanan: bervolume (sesudah)</div>
    {[0, 2, 3].map((i) => (
      <div key={i} style={{ display: "flex", gap: 12, marginBottom: 12 }}>
        <Dekat p={{ ...K(TOKOH[i][1]), baju3d: false, expr: "datar" }} judul={`${TOKOH[i][0]} · datar`} />
        <Dekat p={{ ...K(TOKOH[i][1]), baju3d: true, expr: "datar" }} judul={`${TOKOH[i][0]} · 3D`} />
        <Dekat p={{ ...K(TOKOH[i][1]), baju3d: true, expr: "licik", light: -1, armL: [-30, -40], lentur: 0.5 }} judul="3D · cahaya kiri" />
      </div>
    ))}
  </AbsoluteFill>
);
