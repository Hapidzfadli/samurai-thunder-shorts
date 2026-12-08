/* ================================================================== */
/* Lembar pemeran & ekspresi "KABUR LEWAT LUBANG 15 CM".              */
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK } from "../../engine/primitives";
import { RetroExpr, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { CHOI, CHOI_SAMAR, PAK_LEE, POL1, POL2, POL3 } from "./cast";

const CAST: [string, string, string, RetroParams][] = [
  ["Choi Gap-bok", "DODI · kurus · guru yoga 23 th", "Kaus tahanan biru-abu, celana pendek latihan, nomor dada, rambut belah samping", CHOI],
  ["Choi (Samaran)", "DODI · kurus · penyamaran Miryang", "Jas hujan kuning kebun, topi jerami lebar, celana cokelat tua", CHOI_SAMAR],
  ["Polisi 1 (Ketua)", "DODI (berat) · gendut · jaga malam", "Seragam polisi Daegu biru tua, topi polisi, kumis rapi, lencana emas", POL1],
  ["Polisi 2", "DODI · sedang · petugas jaga", "Seragam polisi biru tua, kacamata bulat, topi polisi, lencana", POL2],
  ["Polisi 3 (Sora)", "ARA · pir · petugas jaga wanita", "Seragam polisi biru tua, rambut bob hitam, pena merah di saku, lencana", POL3],
  ["Pak Lee", "DODI (ramah) · pir · petani Miryang", "Rompi kebun hijau zaitun, kemeja krem, rambut uban rata", PAK_LEE],
];

const EXPR: [string, RetroParams, RetroExpr][] = [
  ["Choi licik", CHOI, "licik"],
  ["Choi mengejan", CHOI, "meringis"],
  ["Choi senang", CHOI, "senang"],
  ["Choi kaget", CHOI, "kaget"],
  ["Choi samar", CHOI_SAMAR, "nyengir"],
  ["Polisi 1 tidur/datar", POL1, "datar"],
  ["Polisi 1 kaget", POL1, "kaget"],
  ["Polisi 1 marah", POL1, "marah"],
  ["Polisi 2 kaget", POL2, "kaget"],
  ["Polisi 3 kaget", POL3, "kaget"],
  ["Polisi 3 takut", POL3, "takut"],
  ["Pak Lee bengong", PAK_LEE, "kaget"],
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

export const SheetPemeranLubangNasi: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#dce8f8, #f2dec8 68%, #d6b698)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 18, left: 40, fontSize: 42, fontWeight: 900 }}>
      "KABUR LEWAT LUBANG NASI 15 CM" · Lembar Pemeran & Ekspresi (Gaya Retro)
    </div>
    <div style={{ position: "absolute", top: 82, left: 16, right: 16, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={{ width: 370, textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...p, light: 1 })} style={{ width: 300, height: 500 }} />
          <div style={{ fontSize: 28, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#8a2a1a", height: 34 }}>{v}</div>
          <div style={{ fontSize: 15, opacity: 0.85, height: 64 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 750, left: 40, fontSize: 30, fontWeight: 800 }}>Ekspresi kunci di tiap adegan</div>
    <div style={{ position: "absolute", top: 794, left: 10, right: 10, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={340} h={340} draw={(c) => retroHead(c, { ...p, expr: e, sweat: e === "takut" || e === "meringis" || e === "kaget" }, 170, 200, 120)} style={{ width: 175, height: 175 }} />
          <div style={{ fontSize: 16, fontWeight: 800, width: 185 }}>{n}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 1054, left: 40, right: 40, fontSize: 20, lineHeight: 1.4, opacity: 0.9 }}>
      Gaya: <b>Retro 3D (Kotak Komputer v6)</b> · Suara: <b>dodi</b> (Narator, Choi, Polisi 1 & 2, Pak Lee) + <b>ara</b> (Polisi 3 / Sora) · Durasi final: 83,7 detik.
    </div>
  </AbsoluteFill>
);
