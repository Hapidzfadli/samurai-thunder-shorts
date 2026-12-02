import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { RetroExpr, RetroParams, drawRetro, retroHead } from "./three/drawRetro";
import { AGEN1, AGEN2, BRYN, DARA, HANK, MARLA, SEAMUS } from "./CastKotak";

const INK = "#22160f";
const CAST: [string, string, string, RetroParams][] = [
  ["Bryn", "DODI · kurus · tokoh utama (19 th, Wales)", "Seragam petugas kereta biru tua, topi kereta, lencana emas, dasi merah bergaris, rambut cokelat", BRYN],
  ["Seamus", "DODI (berat) · gendut · rekan Irlandia", "Rompi hijau, topi bowler cokelat, pensil merah di saku, ikat pinggang", SEAMUS],
  ["Dara", "DODI (ringan) · kekar · rekan Irlandia", "Kemeja abu, celemek gudang cokelat, rambut hitam rata", DARA],
  ["Bu Marla", "ARA · pir · petugas loket kargo", "Blus salem, rambut bob, kacamata bulat, papan nama, pena di saku", MARLA],
  ["Pak Hank", "DODI (serius) · kekar · petugas bea cukai LA", "Seragam kelabu, topi petugas, lencana, papan nama, saku dada", HANK],
  ["Agen FBI #1", "figuran · sedang", "Jas gelap, dasi merah anggur, bowler hitam", AGEN1],
  ["Agen FBI #2", "figuran · kurus", "Jas gelap, dasi biru, bowler, kacamata bulat", AGEN2],
];
const EXPR: [string, RetroParams, RetroExpr][] = [
  ["Bryn licik", BRYN, "licik"], ["Bryn kaget", BRYN, "kaget"], ["Bryn takut", BRYN, "takut"], ["Bryn meringis", BRYN, "meringis"], ["Bryn sedih (rindu)", BRYN, "sedih"], ["Bryn senang", BRYN, "senang"],
  ["Seamus takut", SEAMUS, "takut"], ["Dara marah", DARA, "marah"], ["Marla curiga", MARLA, "datar"], ["Hank kaget", HANK, "kaget"], ["Hank marah", HANK, "marah"], ["Agen datar", AGEN1, "datar"],
];
const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
export const SheetPemeranKotak: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 70%, #c87058)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 18, left: 40, fontSize: 44, fontWeight: 900 }}>"KOTAK KOMPUTER ITU BERSIN" · Lembar pemeran (semua tokoh FIKTIF)</div>
    <div style={{ position: "absolute", top: 84, left: 10, right: 10, display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={{ width: 330, textAlign: "center" }}>
          <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...p, light: 1 })} style={{ width: 300, height: 500 }} />
          <div style={{ fontSize: 30, fontWeight: 900 }}>{n}</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#8a2a1a", height: 40 }}>{v}</div>
          <div style={{ fontSize: 16, opacity: 0.85, height: 70 }}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 760, left: 40, fontSize: 30, fontWeight: 800 }}>Ekspresi yang dipakai</div>
    <div style={{ position: "absolute", top: 800, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
      {EXPR.map(([n, p, e]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Cv w={340} h={340} draw={(c) => retroHead(c, { ...p, expr: e, sweat: e === "takut" || e === "meringis" }, 170, 200, 120)} style={{ width: 175, height: 175 }} />
          <div style={{ fontSize: 17, fontWeight: 800, width: 190 }}>{n}</div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 1050, left: 40, right: 40, fontSize: 21, lineHeight: 1.4, opacity: 0.9 }}>
      Suara: <b>dodi</b> = Bryn, Seamus, Dara, Pak Hank, agen FBI & narator · <b>ara</b> = Bu Marla. Urutan penampilan: Pak Hank (hook) → Bryn → Seamus & Dara → Bu Marla → peti di bandara → Pak Hank & agen FBI (ketahuan) → Bryn (twist).
    </div>
  </AbsoluteFill>
);
