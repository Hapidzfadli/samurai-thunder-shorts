/* Lembar pemeran + properti "SAWAH INI DIRAMPOK TIAP MALAM" (fiksi) */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { INK } from "../../engine/primitives";
import { ToonRes } from "../../engine";
import { Rig } from "../../camera";
import { RETRO_EXPRS, RETRO_VIEWS, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { BU_SARI, ORANG_ORANGAN, PAK_KARTO } from "./cast";
import { BurungHantu, Gubuk, Kentongan, OrangOrangan, PadiRumpun, PetakSawah, Rubuha, Tikus } from "./props";

const CAST: [string, string, string, RetroParams][] = [
  ["Pak Karto", "DODI · pir · petani keras kepala", "Caping jerami, kemeja hijau lusuh, celana digulung, kumis", PAK_KARTO],
  ["Bu Sari", "ARA · kurus · petani cerdik", "Caping, kebaya merah muda, kain jarik, sanggul", BU_SARI],
  ["Orang-orangan", "figuran · kurus · running gag", "Topi bowler bobrok, baju jerami, lengan terentang", ORANG_ORANGAN],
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
const card: React.CSSProperties = { background: "rgba(250,248,240,0.85)", border: "3px solid #22160f", borderRadius: 16, padding: "10px 12px" };

export const SheetPemeranSawah: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#bfe0e8, #f1e7c8 65%, #c9b27a)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 16, left: 36, fontSize: 36, fontWeight: 900 }}>"SAWAH INI DIRAMPOK TIAP MALAM" · Pemeran (fiktif) · 4 arah · 9 ekspresi</div>
    <div style={{ position: "absolute", top: 76, left: 20, right: 20, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 28, fontWeight: 900 }}>{n}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#8a2a1a" }}>{v}</div>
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
    <div style={{ position: "absolute", top: 560, left: 24, right: 24, ...card, padding: "12px 20px" }}>
      <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 6 }}>9 Ekspresi (Karto, Sari, Orang-orangan bergantian)</div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {RETRO_EXPRS.map((e, i) => (
          <div key={e} style={{ textAlign: "center" }}>
            <Cv w={340} h={340} draw={(c) => retroHead(c, { ...CAST[i % 3][3], view: "front", expr: e, sweat: e === "takut" || e === "kaget", light: 1 }, 170, 200, 118)} style={{ width: 200, height: 200 }} />
            <div style={{ fontSize: 16, fontWeight: 900 }}>{e}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

type Cell = [string, string, React.ReactNode];
const CELLS: Cell[] = [
  ["Tikus sawah (pencuri)", "abu, telinga merah muda, gigi depan, ekor panjang — banyak", <group><Tikus p={[-1.2, -1.2, 0]} r={[0, -0.6, 0]} s={1.6} /><Tikus p={[1.6, -1.2, 0]} r={[0, 0.5, 0]} s={1.2} mouth={1} /></group>],
  ["Burung hantu (pemburu)", "Tyto alba: wajah hati, sayap dikepak", <group><BurungHantu p={[-1.4, -1.6, 0]} r={[0, 0.3, 0]} s={1.1} /><BurungHantu p={[1.5, -1.6, 0]} r={[0, -0.4, 0]} s={1.0} wings={0.8} /></group>],
  ["Orang-orangan sawah", "tiang bambu, baju jerami, topi bowler (running gag)", <OrangOrangan p={[0, -1.8, 0]} r={[0, -0.4, 0]} s={0.9} />],
  ["Rubuha (rumah burung hantu)", "tiang kayu + rumah papan", <Rubuha p={[0, -1.8, 0]} r={[0, -0.5, 0]} s={0.85} />],
  ["Gubuk sawah", "tiang bambu, atap jerami, tangga", <Gubuk p={[0, -1.8, 0]} r={[0, -0.6, 0]} s={0.8} />],
  ["Kentongan", "bambu, dipukul tanda bahaya", <Kentongan p={[0, -1.6, 0]} r={[0, -0.5, 0]} s={1.2} />],
  ["Rumpun padi", "menguning, bulir tertunduk", <group><PadiRumpun p={[-1.4, -1.6, 0]} s={1.6} /><PadiRumpun p={[1.4, -1.6, 0]} s={1.6} sway={1} seed={2} /></group>],
  ["Petak sawah", "pematang lumpur, air, 9 rumpun padi", <PetakSawah p={[0, -1.4, 0]} r={[0.5, -0.6, 0]} s={0.85} />],
];

export const SheetPropertiSawah: React.FC = () => {
  const W = 2400, H = 1400;
  const cam = { pos: [0, 0, 27] as [number, number, number], look: [0, 0, 0] as [number, number, number], fov: 33, roll: 0 };
  const cw = 6.7, pxu = H / (2 * 27 * Math.tan((33 * Math.PI) / 360));
  const cyOf = (row: number) => (row === 0 ? 4.0 : -2.3);
  return (
    <AbsoluteFill style={{ background: "#d3e6d8", fontFamily: "Inter, sans-serif", color: INK }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: cam.fov, near: 0.05, far: 400, position: cam.pos }}>
        <color attach="background" args={["#d3e6d8"]} />
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffffff", "#9aa88a", 1.3]} />
        <directionalLight position={[-6, 12, 14]} intensity={2.4} color="#fff0d0" castShadow />
        {CELLS.map(([, , node], i) => (
          <group key={i} position={[(i % 4) * cw - 1.5 * cw, cyOf(Math.floor(i / 4)), 0]}>{node}</group>
        ))}
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 10, left: 30, fontSize: 34, fontWeight: 900 }}>"SAWAH INI DIRAMPOK TIAP MALAM" · Properti (toon / cel-shaded)</div>
      {CELLS.map(([n, d], i) => {
        const col = i % 4, row = Math.floor(i / 4);
        return (
          <div key={n} style={{ position: "absolute", left: 20 + col * 590, top: H / 2 - (cyOf(row) - 1.8) * pxu + 10, width: 570, ...card, padding: "6px 12px", background: "rgba(250,248,240,0.92)" }}>
            <div style={{ fontSize: 22, fontWeight: 900 }}>{String(i + 1).padStart(2, "0")} · {n}</div>
            <div style={{ fontSize: 14, opacity: 0.85 }}>{d}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
