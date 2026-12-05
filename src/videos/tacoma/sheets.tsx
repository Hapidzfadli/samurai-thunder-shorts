/* ================================================================== */
/* Lembar Pemeran "JEMBATAN INI MENARI SAMPAI RUNTUH" (Tacoma 1940)    */
/* 7 tokoh × 4 arah + 9 ekspresi + pose aksi khas                      */
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK } from "../../engine/primitives";
import { RETRO_EXPRS, RETRO_VIEWS, RetroExpr, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { ANAK_AYUNAN, BOWO, DARMO, DEWI, PENGEMUDI, PETUGAS_TOL, WARTAWAN } from "./cast";

export const CAST_TACOMA: [string, string, string, RetroParams][] = [
  ["Pak Darmo", "DODI · pir · insinyur kepala", "Fedora krem, jas wol cokelat, rompi, dasi bergaris, kacamata bundar, pena di saku", DARMO],
  ["Dewi", "ARA · kurus · peneliti terowongan angin", "Blazer abu, blus krem, rok panjang, kacamata, rambut bob, papan klip", DEWI],
  ["Bowo", "DODI (gumam) · kekar · pekerja jembatan", "Overall denim biru, cap pekerja kuning, sabuk perkakas, kaus krem", BOWO],
  ["Wartawan", "figuran · gendut · pers 1940", "Fedora abu, mantel abu-hijau, dasi, kartu pers, kamera pers (prop 3D)", WARTAWAN],
  ["Pengemudi", "figuran · sedang · di dek", "Cap hijau zaitun, jas tweed, dasi cokelat", PENGEMUDI],
  ["Petugas Tol", "figuran · sedang · pos tol", "Seragam biru tua, topi pet, lencana emas, ikat pinggang kulit", PETUGAS_TOL],
  ["Anak Ayunan", "figuran · kurus · taman", "Kaos merah, celana pendek biru, rambut pendek", ANAK_AYUNAN],
];

const EXPR_LABELS: Record<RetroExpr, string> = {
  senang: "Senang", nyengir: "Nyengir", licik: "Licik", datar: "Datar", kaget: "Kaget",
  takut: "Takut", meringis: "Meringis", marah: "Marah", sedih: "Sedih",
};

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, w, h);
    draw(c);
  }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};

const card: React.CSSProperties = { background: "rgba(250,248,240,0.82)", border: "3px solid #22160f", borderRadius: 16, padding: "10px 12px" };

type Pose = [string, RetroParams];
const A = (a: number, b: number): [number, number] => [a, b];

/** Pose aksi khas per tokoh (uji bahwa kartu tampil jelas dari tiap arah) */
const POSES: Pose[] = [
  ["Darmo menunjuk gelagar (depan)", { ...DARMO, view: "front", expr: "licik", armR: A(96, 10), armL: A(-18, 20) }],
  ["Dewi mendekap papan klip (3/4)", { ...DEWI, view: "front", turn: 0.5, look: 0.5, expr: "datar", armL: A(40, 118), armR: A(46, 118) }],
  ["Bowo meraih topi (samping kiri)", { ...BOWO, view: "sideL", expr: "kaget", pitch: 10, armL: A(150, 14), armR: A(-24, 16), hat: "none" }],
  ["Wartawan memotret (samping kanan)", { ...WARTAWAN, view: "sideR", expr: "kaget", armR: A(112, 90), armL: A(100, 92) }],
  ["Pengemudi memegang perut (depan)", { ...PENGEMUDI, view: "front", expr: "meringis", sweat: true, armL: A(34, 118), armR: A(34, 118), pitch: 12 }],
  ["Petugas tol mundur (belakang)", { ...PETUGAS_TOL, view: "back", armL: A(44, 28), armR: A(44, 28) }],
  ["Anak menekuk lutut (samping kanan)", { ...ANAK_AYUNAN, view: "sideR", expr: "senang", pitch: -8, legL: A(-40, -60), legR: A(-40, -60), armL: A(-30, 20), armR: A(-30, 20) }],
];

/** Lembar Master 2400×1880 */
export const SheetPemeranTacoma: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#c9dbe0, #efe4cf 65%, #d6bf98)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 16, left: 36, fontSize: 36, fontWeight: 900 }}>
      "JEMBATAN INI MENARI SAMPAI RUNTUH" · Pemeran (fiktif) · 4 arah · 9 ekspresi · pose aksi
    </div>

    <div style={{ position: "absolute", top: 72, left: 20, right: 20, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 14 }}>
      {CAST_TACOMA.map(([n, v, d, p]) => (
        <div key={n} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 2 }}>
            <div style={{ fontSize: 24, fontWeight: 900 }}>{n}</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#8a2a1a" }}>{v}</div>
          </div>
          <div style={{ fontSize: 12, opacity: 0.85, marginBottom: 4, minHeight: 30 }}>{d}</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            {RETRO_VIEWS.map((vw) => (
              <div key={vw.id} style={{ textAlign: "center" }}>
                <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...p, view: vw.id, light: 1 })} style={{ width: 132, height: 220 }} />
                <div style={{ fontSize: 12, fontWeight: 800 }}>{vw.label}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div style={card}>
        <div style={{ fontSize: 22, fontWeight: 900 }}>Running gag: topi Bowo</div>
        <div style={{ fontSize: 12, opacity: 0.85, marginBottom: 4 }}>Topi = prop 3D terpisah (lepas dari kepala, terbang tertiup angin, ditangkap di akhir)</div>
        <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
          {[
            ["Dipakai", { ...BOWO, view: "front" as const, expr: "senang" as const }],
            ["Tanpa topi", { ...BOWO, view: "front" as const, hat: "none" as const, expr: "kaget" as const }],
            ["Samping", { ...BOWO, view: "sideR" as const, expr: "nyengir" as const }],
          ].map(([l, pr]) => (
            <div key={l as string} style={{ textAlign: "center" }}>
              <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...(pr as RetroParams), light: 1 })} style={{ width: 150, height: 250 }} />
              <div style={{ fontSize: 12, fontWeight: 800 }}>{l as string}</div>
            </div>
          ))}
        </div>
      </div>
    </div>

    <div style={{ position: "absolute", top: 800, left: 24, right: 24, ...card, padding: "12px 20px" }}>
      <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 6 }}>9 Ekspresi (Darmo, Dewi, Bowo bergantian)</div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {RETRO_EXPRS.map((e, i) => {
          const actor = [DARMO, DEWI, BOWO][i % 3];
          return (
            <div key={e} style={{ textAlign: "center" }}>
              <Cv w={340} h={340} draw={(c) => retroHead(c, { ...actor, view: "front", expr: e, sweat: e === "takut" || e === "kaget" || e === "meringis", light: 1 }, 170, 200, 118)} style={{ width: 168, height: 168 }} />
              <div style={{ fontSize: 15, fontWeight: 900 }}>{EXPR_LABELS[e]}</div>
            </div>
          );
        })}
      </div>
    </div>

    <div style={{ position: "absolute", top: 1130, left: 24, right: 24, ...card, padding: "12px 20px" }}>
      <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 6 }}>Pose aksi khas (arah hadap mengikuti gerak)</div>
      <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
        {POSES.map(([l, pr]) => (
          <div key={l} style={{ textAlign: "center", width: 300 }}>
            <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...pr, light: 1 })} style={{ width: 215, height: 358 }} />
            <div style={{ fontSize: 13, fontWeight: 800 }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);
