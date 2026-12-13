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

const EXPR_LABELS: Partial<Record<RetroExpr, string>> = {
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

/* ================================================================== */
/* Lembar Properti & Latar 3D (2400×1500): 12 properti dalam kisi 4×3  */
/* ================================================================== */
import { ThreeCanvas } from "@remotion/three";
import { ToonRes } from "../../engine";
import { Rig } from "../../camera";
import {
  TowerPortal, DeckSegment, TollBooth, BridgeSign, Sedan1940, PressCamera, BowoCap, WindTunnel, DraftingTable, SwingSet, Windsock, GirderCompare, ClosedBarrier, LampPost,
} from "./props";

type Cell = [string, string, React.ReactNode];
const CELLS: Cell[] = [
  ["Menara portal Art Deco", "pelat baja silang, 4 strut (2 atas dek, 2 bawah), lampu merah puncak", <TowerPortal p={[0, -1.8, 0]} r={[0, -0.5, 0]} s={0.45} />],
  ["Segmen dek + gelagar pelat", "jalan 2 lajur, trotoar 5 ft, pagar pipa, gelagar 8 ft, penggantung tiap 50 ft", <DeckSegment p={[0, -1.3, 0]} r={[0.35, -0.7, 0]} s={0.62} length={3.6} />],
  ["Pos tol + palang", "pos krem atap hijau, palang belang merah-putih", <TollBooth p={[-0.9, -1.3, 0]} r={[0, -0.6, 0]} s={1.25} />],
  ["Papan gerbang", "\"TACOMA NARROWS BRIDGE\" hijau-abu", <BridgeSign p={[0, -1.6, 0]} r={[0, -0.3, 0]} s={0.9} />],
  ["Sedan 1940", "lampu depan menyala, spatbor melengkung (dua warna: biru tua & marun)", <group><Sedan1940 p={[0.3, -0.8, 0]} r={[0, -0.7, 0]} s={1.8} /></group>],
  ["Kamera pers (Speed Graphic)", "kilat sinkron, dipegang wartawan (RetroInHand); kanan = saat flash", <group><PressCamera p={[-1.3, -0.2, 0]} r={[0, -0.6, 0]} s={4.5} /><PressCamera p={[1.4, -0.2, 0]} r={[0, -0.6, 0]} s={4.5} flash /></group>],
  ["Topi Bowo (running gag)", "prop 3D terpisah: terbang, jatuh, ditangkap", <group><BowoCap p={[-1.3, -0.6, 0]} r={[0.3, -0.6, 0]} s={4.5} /><BowoCap p={[1.3, -0.3, 0]} r={[0.9, 0.8, 0.6]} s={4.5} /></group>],
  ["Terowongan angin + model 1:20", "kaca, kipas besar, pita asap, anemometer", <WindTunnel p={[0, -0.9, 0]} r={[0.2, -0.5, 0]} s={0.8} fanAngle={0.5} />],
  ["Meja gambar + cetak biru", "gelagar pelat 8 ft, penggaris geser, lampu meja, gulungan", <DraftingTable p={[0, -1.5, 0]} r={[0, -0.6, 0]} s={1.4} />],
  ["Ayunan kayu (analogi)", "taman cerah, kursi jingga, rantai", <SwingSet p={[0, -1.8, 0]} r={[0, -0.7, 0]} s={1.2} angle={0.35} />],
  ["Cutaway: pelat 8 ft vs rangka 25 ft", "hologram biru Fresnel (XRayBox/XRayPipe)", <GirderCompare p={[0, -0.1, 0]} r={[0, -0.5, 0]} s={1.9} />],
  ["Windsock, tiang lampu, barikade", "indikator angin, tiang lampu (6 patah saat runtuh), \"JEMBATAN DITUTUP\"", <group><Windsock p={[-2.2, -1.8, 0]} s={1.5} wind={1} /><LampPost p={[-0.1, -1.8, 0.4]} s={1.4} /><ClosedBarrier p={[1.7, -1.8, -0.3]} r={[0, -0.5, 0]} s={0.65} /></group>],
];

export const SheetPropertiTacoma: React.FC = () => {
  const W = 2400, H = 1600;
  const cam = { pos: [0, 0, 27] as [number, number, number], look: [0, 0, 0] as [number, number, number], fov: 33, roll: 0 };
  const cw = 6, ch = 4.9, pxu = H / (2 * 27 * Math.tan((33 * Math.PI) / 360));
  const cyOf = (row: number) => ch * (1 - row) - 0.3;
  return (
    <AbsoluteFill style={{ background: "#cfdde0", fontFamily: "Inter, sans-serif", color: INK }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: cam.fov, near: 0.05, far: 400, position: cam.pos }}>
        <color attach="background" args={["#cfdde0"]} />
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffffff", "#8fa0a0", 1.4]} />
        <directionalLight position={[-6, 12, 14]} intensity={2.4} color="#fff0d8" castShadow />
        {CELLS.map(([, , node], i) => (
          <group key={i} position={[(i % 4) * cw - 1.5 * cw, cyOf(Math.floor(i / 4)), 0]}>{node}</group>
        ))}
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 12, left: 30, fontSize: 34, fontWeight: 900 }}>
        "JEMBATAN INI MENARI SAMPAI RUNTUH" · Properti & latar (palet Narrows Green)
      </div>
      {CELLS.map(([n, d], i) => {
        const col = i % 4, row = Math.floor(i / 4);
        return (
          <div key={n} style={{ position: "absolute", left: 20 + col * 590, top: H / 2 - cyOf(row) * pxu + 195, width: 570, ...card, padding: "6px 12px", background: "rgba(250,248,240,0.92)" }}>
            <div style={{ fontSize: 22, fontWeight: 900 }}>{String(i + 1).padStart(2, "0")} · {n}</div>
            <div style={{ fontSize: 14, opacity: 0.85 }}>{d}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ================================================================== */
/* Lembar GERAKAN Tacoma: 12 aksi baru × 6 frame (2 aksi per baris)    */
/* ================================================================== */
import { ACTIONS } from "../../characters/retroMotion";
import { Frame } from "../../characters/sheets/MotionSheetRetro";

const MOTION_CAST: [string, RetroParams][] = [
  ["grab", BOWO], ["crawl", PENGEMUDI], ["nausea", PENGEMUDI], ["shoot", WARTAWAN], ["pat", DARMO], ["swing", ANAK_AYUNAN],
  ["catchhat", { ...BOWO, hat: "none" }], ["standup", DEWI], ["runfront", DEWI], ["runback", PETUGAS_TOL], ["turn", DARMO], ["walk3q", DEWI],
];

export const SheetGerakTacoma: React.FC = () => {
  const N = 6, FW = 188;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#c9dbe0, #efe4cf 70%, #d6bf98)", fontFamily: "Inter, sans-serif", color: INK }}>
      <div style={{ position: "absolute", top: 10, left: 30, fontSize: 34, fontWeight: 900 }}>"JEMBATAN INI MENARI SAMPAI RUNTUH" · Gerakan baru (12 aksi × 6 frame)</div>
      {MOTION_CAST.map(([id, who], i) => {
        const a = ACTIONS.find((x) => x.id === id)!;
        const col = i % 2, row = Math.floor(i / 2);
        return (
          <div key={id} style={{ position: "absolute", left: 24 + col * 1186, top: 64 + row * 355, width: 1150 }}>
            <div style={{ fontSize: 22, fontWeight: 900 }}>{a.label} <span style={{ fontSize: 15, fontWeight: 600, opacity: 0.7 }}>· {a.dur} frame{a.loop ? " (siklus)" : ""}</span></div>
            <div style={{ display: "flex" }}>
              {Array.from({ length: N }, (_, k) => {
                const t = a.loop ? (k / N) * a.dur : (k / (N - 1)) * a.dur;
                return (
                  <div key={k} style={{ position: "relative" }}>
                    <Frame act={a} t={t} who={who} w={FW} />
                    <div style={{ position: "absolute", left: 4, bottom: 2, fontSize: 14, fontWeight: 700, opacity: 0.7 }}>{Math.round(t)}f</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
