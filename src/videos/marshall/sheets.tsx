/* Lembar pemeran + properti "DIA SENGAJA MINUM KUMAN" (Barry Marshall) */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { ToonRes } from "../../engine";
import { Rig } from "../../camera";
import { INK } from "../../engine/primitives";
import { RETRO_EXPRS, RETRO_VIEWS, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { AnakBabi, CawanPetri, Endoskop, GelasKaldu, Jurnal, Kuman, Lambung, MedaliNobel, MejaEndoskopi, Mikroskop, PapanKlip } from "./props";
import { KOMITE, MARSHALL, SKEPTIS, WARREN } from "./cast";

const CAST: [string, string, string, RetroParams][] = [
  ["Barry Marshall", "DODI (narator) · sedang · kisah nyata", "Jas lab putih, kacamata bundar, dasi bata, rambut cokelat (karikatur)", MARSHALL],
  ["Robin Warren", "figuran · kurus · nama nyata, wajah rekaan", "Patolog senior, rambut perak, kacamata, dasi kupu-kupu biru", WARREN],
  ["Dokter skeptis (fiktif)", "ARA/figuran · gendut", "Kumis, jas abu, dasi merah tua — 'borok = stres & pedas'", SKEPTIS],
  ["Komite Nobel (fiktif)", "figuran · sedang", "Jas hitam, kemeja putih, rambut abu — penutup cerita", KOMITE],
];

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
const card: React.CSSProperties = { background: "rgba(250,248,240,0.85)", border: "3px solid #22160f", borderRadius: 16, padding: "10px 12px" };

export const SheetPemeranMarshall: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#d6e4e0, #eaf1ec 65%, #b8cfc6)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 12, left: 30, fontSize: 36, fontWeight: 900 }}>"DIA SENGAJA MINUM KUMAN" · Pemeran · 4 arah · 9 ekspresi</div>
    <div style={{ position: "absolute", top: 70, left: 16, right: 16, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 26, fontWeight: 900 }}>{n}</div><div style={{ fontSize: 14, fontWeight: 800, color: "#1a6a5a" }}>{v}</div>
          </div>
          <div style={{ fontSize: 14, opacity: 0.85, marginBottom: 4 }}>{d}</div>
          <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
            {RETRO_VIEWS.map((vw) => (
              <div key={vw.id} style={{ textAlign: "center" }}>
                <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...p, view: vw.id, light: 1 })} style={{ width: 150, height: 250 }} />
                <div style={{ fontSize: 12, fontWeight: 800 }}>{vw.label}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 810, left: 20, right: 20, ...card, padding: "10px 18px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>9 Ekspresi (Marshall, Warren, Skeptis bergantian)</div>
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

type Cell = [string, string, React.ReactNode];
const CELLS: Cell[] = [
  ["Gelas kaldu kuman", "properti hook: cairan keruh hijau-cokelat berbuih", <GelasKaldu p={[0, -1.7, 0]} s={2.0} />],
  ["Mikroskop", "ruang patologi Warren", <Mikroskop p={[0, -1.7, 0]} r={[0, -0.5, 0]} s={1.5} />],
  ["Cawan petri", "biakan kuman (koloni krem)", <CawanPetri p={[0, -1.6, 0]} r={[0.45, 0, 0]} s={1.9} />],
  ["Endoskop", "pemeriksaan lambung sebelum & sesudah", <Endoskop p={[-1.3, -1.7, 0]} r={[0, -0.3, 0]} s={1.3} />],
  ["Kuman spiral (toon)", "H. pylori besar untuk adegan X-ray", <Kuman p={[0, 0, 0]} s={2.4} />],
  ["Lambung sehat", "kantung merah muda, bintik kuman", <Lambung p={[0, -1.7, 0]} s={1.6} />],
  ["Lambung meradang (hari ke-8)", "dinding merah tua, kuman gelap", <Lambung p={[0, -1.7, 0]} s={1.6} inflame={1} />],
  ["Anak babi", "percobaan 1984 yang gagal", <AnakBabi p={[-0.5, -1.7, 0]} s={2.0} />],
  ["Papan klip", "catatan hasil biopsi", <PapanKlip p={[0, -1.8, 0]} r={[0, -0.3, 0]} s={1.5} />],
  ["Jurnal 1985", "Medical Journal of Australia", <Jurnal p={[0, -1.7, 0]} r={[0, -0.35, 0]} s={1.7} />],
  ["Medali emas Nobel", "callback punchline (2005)", <MedaliNobel p={[0, -1.8, 0]} s={1.6} />],
  ["Meja endoskopi", "kasur hijau pucat, bantal putih", <MejaEndoskopi p={[0, -1.8, 0]} r={[0, -0.5, 0]} s={1.3} />],
];

export const SheetPropertiMarshall: React.FC = () => {
  const W = 2400, H = 1180;
  const cam = { pos: [0, 0, 36] as [number, number, number], look: [0, 0, 0] as [number, number, number], fov: 33, roll: 0 };
  const pxu = H / (2 * 36 * Math.tan((33 * Math.PI) / 360));
  const xOf = (col: number) => (305 + 590 * col - W / 2) / pxu; // sejajar dengan kartu label
  const cyOf = (row: number) => 5.3 - row * 5.3;
  return (
    <AbsoluteFill style={{ background: "#dfece6", fontFamily: "Inter, sans-serif", color: INK }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: cam.fov, near: 0.05, far: 400, position: cam.pos }}>
        <color attach="background" args={["#dfece6"]} />
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffffff", "#a8b8b0", 1.3]} />
        <directionalLight position={[-6, 12, 14]} intensity={2.4} color="#fff0d0" castShadow />
        {CELLS.map(([, , node], i) => (
          <group key={i} position={[xOf(i % 4), cyOf(Math.floor(i / 4)), 0]}>{node}</group>
        ))}
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 8, left: 30, fontSize: 32, fontWeight: 900 }}>"DIA SENGAJA MINUM KUMAN" · Properti (toon / cel-shaded)</div>
      {CELLS.map(([n, d], i) => {
        const col = i % 4, row = Math.floor(i / 4);
        return (
          <div key={n} style={{ position: "absolute", left: 20 + col * 590, top: H / 2 - (cyOf(row) - 2.1) * pxu + 4, width: 570, ...card, padding: "4px 12px", background: "rgba(250,248,240,0.92)" }}>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{String(i + 1).padStart(2, "0")} · {n}</div>
            <div style={{ fontSize: 13, opacity: 0.85 }}>{d}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
