/* ================================================================== */
/* Lembar pemeran & lembar aksi khusus "KOTAK KOMPUTER ITU BERSIN".   */
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK } from "../../engine/primitives";
import { RetroExpr, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { ACTIONS } from "../../characters/retroMotion";
import { Frame } from "../../characters/sheets/MotionSheetRetro";
import { AGEN1, AGEN2, BRYN, DARA, HANK, MARLA, SEAMUS } from "./cast";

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
  ["Bryn licik", BRYN, "licik"],
  ["Bryn kaget", BRYN, "kaget"],
  ["Bryn takut", BRYN, "takut"],
  ["Bryn meringis", BRYN, "meringis"],
  ["Bryn sedih (rindu)", BRYN, "sedih"],
  ["Bryn senang", BRYN, "senang"],
  ["Seamus takut", SEAMUS, "takut"],
  ["Dara marah", DARA, "marah"],
  ["Marla curiga", MARLA, "datar"],
  ["Hank kaget", HANK, "kaget"],
  ["Hank marah", HANK, "marah"],
  ["Agen datar", AGEN1, "datar"],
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

const ACTION_ROWS: [string, RetroParams, string][][] = [
  [
    ["sneeze", BRYN, "Bryn"],
    ["jackbox", BRYN, "Bryn"],
    ["curl", BRYN, "Bryn"],
    ["hammer", SEAMUS, "Seamus"],
  ],
  [
    ["carrycrate", DARA, "Dara"],
    ["push", DARA, "Dara"],
    ["pry", HANK, "Pak Hank"],
    ["startle", HANK, "Pak Hank"],
  ],
  [
    ["throwpaper", BRYN, "Bryn"],
    ["crouch", BRYN, "Bryn"],
    ["point", MARLA, "Bu Marla"],
    ["run", HANK, "Pak Hank"],
  ],
];

export const SheetAksiKotak: React.FC<{ part?: number }> = ({ part = 0 }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 80%, #c87058)", fontFamily: "Inter, sans-serif", color: INK }}>
    {ACTION_ROWS[part].map(([id, who, nm], r) => {
      const a = ACTIONS.find((x) => x.id === id)!;
      return (
        <div key={id} style={{ position: "absolute", left: 20, top: 14 + r * 482, width: 2360 }}>
          <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 2 }}>
            {a.label}{" "}
            <span style={{ fontSize: 22, fontWeight: 600, opacity: 0.7 }}>
              · {nm} · {a.dur} frame{a.loop ? " (siklus)" : ""}
            </span>
          </div>
          <div style={{ display: "flex" }}>
            {Array.from({ length: 8 }, (_, i) => {
              const t = a.loop ? (i / 8) * a.dur : (i / 7) * a.dur;
              return (
                <div key={i} style={{ position: "relative" }}>
                  <Frame act={a} t={t} who={who} w={260} />
                  <div style={{ position: "absolute", left: 6, bottom: 4, fontSize: 18, fontWeight: 700, opacity: 0.7 }}>{Math.round(t)}f</div>
                </div>
              );
            })}
          </div>
        </div>
      );
    })}
  </AbsoluteFill>
);
