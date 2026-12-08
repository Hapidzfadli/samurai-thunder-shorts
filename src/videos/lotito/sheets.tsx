/* Lembar pemeran + gerakan "DIA MAKAN SATU PESAWAT" (Lotito) */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { ToonRes } from "../../engine";
import { Rig } from "../../camera";
import { INK } from "../../engine/primitives";
import { Frame } from "../../characters/sheets/MotionSheetRetro";
import { ACTIONS } from "../../characters/retroMotion";
import { RETRO_EXPRS, RETRO_VIEWS, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { BotolMinyak, Cessna, Gelas, GarpuRaksasa, GunungNasi, Komputer, LampuGantung, MejaPeriksa, Plakat, Ranjang, Sendok, Sepeda, Televisi, Troli } from "./props";
import { DOKTER, MICHEL, PENONTON_A, PENONTON_B, TUKANG } from "./cast";

const CAST: [string, string, string, RetroParams][] = [
  ["Michel Lotito", "DODI (narator) · pir · kisah nyata", "Baret biru tua, kemeja merah, kumis tipis, serbet krem, garpu raksasa", MICHEL],
  ["Dokter (fiktif)", "ARA · kurus", "Bob gelap, kacamata bundar, jas putih, papan nama, stetoskop", DOKTER],
  ["Tukang potong (fiktif)", "figuran · kekar", "Topi pelindung kelabu, celemek kulit, gerinda", TUKANG],
  ["Penonton A (fiktif)", "figuran · gendut", "Fedora krem, kemeja hijau", PENONTON_A],
  ["Penonton B (fiktif)", "figuran · sedang", "Sanggul, gaun mustard", PENONTON_B],
];

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
const card: React.CSSProperties = { background: "rgba(250,248,240,0.85)", border: "3px solid #22160f", borderRadius: 16, padding: "10px 12px" };

export const SheetPemeranLotito: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#e6d4b4, #f4e8cc 65%, #c9a878)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 12, left: 30, fontSize: 36, fontWeight: 900 }}>"DIA MAKAN SATU PESAWAT" · Pemeran · 4 arah · 9 ekspresi</div>
    <div style={{ position: "absolute", top: 70, left: 16, right: 16, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
      {CAST.slice(0, 3).map(([n, v, d, p]) => (
        <div key={n} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 28, fontWeight: 900 }}>{n}</div><div style={{ fontSize: 15, fontWeight: 800, color: "#8a2a1a" }}>{v}</div>
          </div>
          <div style={{ fontSize: 14, opacity: 0.85, marginBottom: 6 }}>{d}</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            {RETRO_VIEWS.map((vw) => (
              <div key={vw.id} style={{ textAlign: "center" }}>
                <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...p, view: vw.id, light: 1 })} style={{ width: 180, height: 300 }} />
                <div style={{ fontSize: 13, fontWeight: 800 }}>{vw.label}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 520, left: 16, right: 16, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
      {CAST.slice(3).map(([n, v, d, p]) => (
        <div key={n} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 24, fontWeight: 900 }}>{n}</div><div style={{ fontSize: 14, fontWeight: 800, color: "#8a2a1a" }}>{v}</div>
          </div>
          <div style={{ fontSize: 13, opacity: 0.85, marginBottom: 4 }}>{d}</div>
          <div style={{ display: "flex", justifyContent: "space-around" }}>
            {RETRO_VIEWS.map((vw) => (
              <Cv key={vw.id} w={600} h={1000} draw={(c) => drawRetro(c, { ...p, view: vw.id, light: 1 })} style={{ width: 150, height: 250 }} />
            ))}
          </div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 860, left: 20, right: 20, ...card, padding: "10px 18px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>9 Ekspresi (Michel, Dokter, Tukang bergantian)</div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {RETRO_EXPRS.map((e, i) => (
          <div key={e} style={{ textAlign: "center" }}>
            <Cv w={340} h={340} draw={(c) => retroHead(c, { ...CAST[i % 3][3], view: "front", expr: e, sweat: e === "takut" || e === "kaget", light: 1 }, 170, 200, 118)} style={{ width: 190, height: 190 }} />
            <div style={{ fontSize: 15, fontWeight: 900 }}>{e}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

const MOTION: [string, RetroParams][] = [
  ["chew", MICHEL], ["swallow", MICHEL], ["drink", MICHEL], ["rubBelly", MICHEL],
  ["forkUp", MICHEL], ["nodHappy", MICHEL], ["stetho", DOKTER], ["grind", TUKANG],
];

export const SheetGerakLotito: React.FC = () => {
  const N = 6, FW = 188;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#e6d4b4, #f4e8cc 70%, #c9a878)", fontFamily: "Inter, sans-serif", color: INK }}>
      <div style={{ position: "absolute", top: 10, left: 30, fontSize: 34, fontWeight: 900 }}>"DIA MAKAN SATU PESAWAT" · Gerakan baru (8 aksi × 6 frame)</div>
      {MOTION.map(([id, who], i) => {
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

type Cell = [string, string, React.ReactNode];
const CELLS: Cell[] = [
  ["Cessna 150 (utuh)", "putih, garis merah, sayap tinggi, baling-baling", <Cessna p={[0.3, -1.4, 0]} r={[0, -0.6, 0]} s={0.7} />],
  ["Cessna terpotong 50%", "hidung & sayap hilang bertahap (cut 0..1)", <Cessna p={[0.3, -1.4, 0]} r={[0, -0.6, 0]} s={0.7} cut={0.55} />],
  ["Cessna tinggal rangka", "klimaks: badan pendek, tanpa sayap/ekor", <Cessna p={[0.3, -1.4, 0]} r={[0, -0.6, 0]} s={0.8} cut={0.95} />],
  ["Sepeda", "dipotong 1–2 cm³ per keping", <Sepeda p={[0, -1.4, 0]} r={[0, -0.6, 0]} s={1.5} />],
  ["Troli belanja", "15 troli (klaim)", <Troli p={[0, -1.4, 0]} r={[0, -0.6, 0]} s={1.5} />],
  ["Televisi tabung", "7 televisi (klaim)", <Televisi p={[0, -1.6, 0]} r={[0, -0.5, 0]} s={1.4} />],
  ["Ranjang", "2 ranjang (klaim)", <Ranjang p={[0, -1.5, 0]} r={[0, -0.5, 0]} s={1.1} />],
  ["Lampu gantung", "6 lampu gantung (klaim)", <LampuGantung p={[0, -2.2, 0]} s={1.8} />],
  ["Komputer", "1 komputer (klaim)", <Komputer p={[0, -1.6, 0]} r={[0, -0.5, 0]} s={1.5} />],
  ["Botol minyak mineral", "dilumasi sebelum makan", <group><BotolMinyak p={[-1.0, -1.7, 0]} s={1.6} /><BotolMinyak p={[0.2, -1.7, 0]} s={1.3} /></group>],
  ["Gelas besar air", "minum banyak air", <Gelas p={[0, -1.7, 0]} s={2.0} />],
  ["Plakat rekor", "kuningan, 'diet teraneh' (dimakan: katanya)", <Plakat p={[0, -1.7, 0]} r={[0, -0.3, 0]} s={1.5} />],
  ["Gunung nasi + sendok", "analogi terang di dapur", <group><GunungNasi p={[-0.4, -1.2, 0]} s={0.85} /><Sendok p={[2.0, -1.8, 0]} r={[0, 0, 0.5]} s={1.0} /></group>],
  ["Meja periksa dokter", "kasur hijau pucat, bantal putih", <MejaPeriksa p={[0, -1.8, 0]} r={[0, -0.5, 0]} s={1.3} />],
  ["Garpu raksasa", "running gag Michel", <GarpuRaksasa p={[0, -1.8, 0]} r={[0, -0.3, 0.15]} s={1.2} />],
];

export const SheetPropertiLotito: React.FC = () => {
  const W = 2400, H = 1500;
  const cam = { pos: [0, 0, 36] as [number, number, number], look: [0, 0, 0] as [number, number, number], fov: 33, roll: 0 };
  const cw = 8.4, pxu = H / (2 * 36 * Math.tan((33 * Math.PI) / 360));
  const cyOf = (row: number) => 7.6 - row * 5.0 + (row === 3 ? 0.7 : 0);
  return (
    <AbsoluteFill style={{ background: "#efe2c6", fontFamily: "Inter, sans-serif", color: INK }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: cam.fov, near: 0.05, far: 400, position: cam.pos }}>
        <color attach="background" args={["#efe2c6"]} />
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffffff", "#b8a888", 1.3]} />
        <directionalLight position={[-6, 12, 14]} intensity={2.4} color="#fff0d0" castShadow />
        {CELLS.map(([, , node], i) => (
          <group key={i} position={[(i % 4) * cw - 1.5 * cw, cyOf(Math.floor(i / 4)), 0]}>{node}</group>
        ))}
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 8, left: 30, fontSize: 32, fontWeight: 900 }}>"DIA MAKAN SATU PESAWAT" · Properti (toon / cel-shaded)</div>
      {CELLS.map(([n, d], i) => {
        const col = i % 4, row = Math.floor(i / 4);
        return (
          <div key={n} style={{ position: "absolute", left: 20 + col * 590, top: H / 2 - (cyOf(row) - 2.0) * pxu + 4, width: 570, ...card, padding: "4px 12px", background: "rgba(250,248,240,0.92)" }}>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{String(i + 1).padStart(2, "0")} · {n}</div>
            <div style={{ fontSize: 13, opacity: 0.85 }}>{d}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
