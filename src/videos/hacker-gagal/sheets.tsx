/* Lembar persetujuan "HACKER INI GAGAL 47 KALI": pemeran, properti, gerakan baru. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { ToonRes } from "../../engine";
import { Rig } from "../../camera";
import { INK, RETRO_EXPRS, RETRO_VIEWS, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { bodyAt } from "../../characters/bodyLife";
import type { BodyOpts, Gesture, Stance } from "../../characters/bodyLife";
import { faceAt } from "../../characters/faceLife";
import type { Mood } from "../../characters/faceLife";
import { BU_TINI, DIMAS, DIMAS_POLOS, TUKANG_BAKSO } from "./cast";
import { AntenaWajan, CupMi, GerobakBakso, Jemuran, KabelSemrawut, KalengEnergi, Kucing, KursiRotan, MonitorHacker, NeonHack, PapanTulis, PiringAyam, RakServer, Router, SarungTinju, StickyNotes } from "./props";

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};
const card: React.CSSProperties = { background: "rgba(250,248,240,0.85)", border: "3px solid #22160f", borderRadius: 16, padding: "10px 12px" };
const BG = "linear-gradient(#2a2440, #3a3257 60%, #1c1830)";

const CAST: [string, string, string, RetroParams][] = [
  ["Dimas", "DODI (narator) · sedang · hook", "Hoodie bertudung, kacamata bundar, SARUNG TINJU merah", DIMAS],
  ["Dimas (tanpa sarung)", "setelah hook · sedang", "Tangan biasa untuk mengetik, gestur & menyerah", DIMAS_POLOS],
  ["Bu Tini", "ARA · gendut", "Sanggul abu, kebaya merah muda, celemek krem — tenang, tahu semuanya", BU_TINI],
  ["Tukang bakso (latar)", "figuran · kekar", "Topi merah, kaos putih, celemek — lewat di gang", TUKANG_BAKSO],
];

export const SheetPemeranHacker: React.FC = () => (
  <AbsoluteFill style={{ background: BG, fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 12, left: 30, fontSize: 36, fontWeight: 900, color: "#fff" }}>"HACKER INI GAGAL 47 KALI" · Pemeran · 4 arah · 9 ekspresi</div>
    <div style={{ position: "absolute", top: 70, left: 16, right: 16, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
      {CAST.map(([n, v, d, p]) => (
        <div key={n} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 26, fontWeight: 900 }}>{n}</div><div style={{ fontSize: 14, fontWeight: 800, color: "#7a2a8a" }}>{v}</div>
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
      <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>9 Ekspresi (Dimas, Bu Tini, Tukang bakso bergantian)</div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {RETRO_EXPRS.map((e, i) => (
          <div key={e} style={{ textAlign: "center" }}>
            <Cv w={340} h={340} draw={(c) => retroHead(c, { ...[DIMAS, BU_TINI, TUKANG_BAKSO][i % 3], view: "front", expr: e, sweat: e === "takut" || e === "kaget", light: 1 }, 170, 200, 118)} style={{ width: 190, height: 190 }} />
            <div style={{ fontSize: 15, fontWeight: 900 }}>{e}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

/* ---------------------------------------------------------------- gerakan baru */
const Fig: React.FC<{ p: RetroParams; w?: number }> = ({ p, w = 130 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); drawRetro(c, { ...p, light: 1 }); });
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};
type Mo = { id: string; label: string; stance: Stance; g?: Gesture; typing?: boolean; frames: number[]; mood: Mood; base?: RetroParams };
const MOTIONS: Mo[] = [
  { id: "ketik", label: "duduk + ketik", stance: "duduk", typing: true, frames: [70, 74], mood: "marah", base: DIMAS },
  { id: "banting", label: "banting meja", stance: "duduk", g: [60, "banting", 1], frames: [66, 76], mood: "marah" },
  { id: "jatuh", label: "jatuh ke meja", stance: "duduk", g: [60, "jatuh", 1], frames: [80, 110], mood: "datar" },
  { id: "berdiri", label: "berdiri marah", stance: "tegang", g: [60, "berdiri", 1], frames: [64, 72], mood: "marah" },
  { id: "menyerah", label: "menyerah", stance: "tegang", g: [60, "menyerah", 1], frames: [84, 110], mood: "datar" },
  { id: "tunjuk", label: "tunjuk layar", stance: "tegak", g: [60, "tunjuk", 1], frames: [84, 100], mood: "curiga" },
  { id: "pegang", label: "pegang wajan", stance: "tegak", g: [60, "pegang", 1], frames: [84, 120], mood: "nyengir" },
  { id: "panjat", label: "panjat pagar", stance: "tegak", g: [60, "panjat", 1], frames: [74, 86], mood: "kaget" },
];
const moPose = (m: Mo, f: number): RetroParams => {
  const o: BodyOpts = { stances: [[0, m.stance]], gestures: m.g ? [m.g] : [], typing: m.typing ? [{ from: 0, to: 200, rate: 7 }] : [], seed: 2 };
  return { ...(m.base ?? DIMAS_POLOS), ...bodyAt(f, o), ...faceAt(f, { moods: [[0, m.mood]], seed: 2 }) } as RetroParams;
};
export const SheetGerakHacker: React.FC = () => (
  <AbsoluteFill style={{ background: BG, fontFamily: "Inter, sans-serif", color: INK, padding: "10px 16px" }}>
    <div style={{ fontSize: 30, fontWeight: 900, color: "#fff", marginBottom: 6 }}>"HACKER INI GAGAL 47 KALI" · Gerakan baru Dimas (2 frame tiap gerakan)</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
      {MOTIONS.map((m) => (
        <div key={m.id} style={{ ...card, padding: "6px 8px", textAlign: "center" }}>
          <div style={{ fontSize: 20, fontWeight: 900 }}>{m.label}</div>
          <div style={{ display: "flex", justifyContent: "space-around" }}>
            {m.frames.map((f) => <Fig key={f} p={moPose(m, f)} />)}
          </div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

/* ---------------------------------------------------------------- properti */
type Cell = [string, string, React.ReactNode];
const CELLS: Cell[] = [
  ["Rak server", "LED berkedip, 9 perangkat", <RakServer p={[0, -1.6, 0]} s={1.15} f={30} />],
  ["Kabel semrawut", "6 tabung warna-warni", <KabelSemrawut p={[-0.4, -1.6, 0]} s={1.5} />],
  ["Neon 'HACK'", "tabung emissive + bloom", <NeonHack p={[0, 0, 0]} s={1.7} />],
  ["Papan tulis 'RENCANA'", "1. tebak password … 4. PROFIT", <PapanTulis p={[0, -1.7, 0]} s={1.15} />],
  ["Kaleng energi + gepeng", "3 kaleng hook, 8 gepeng", <group><KalengEnergi p={[-0.9, -1.7, 0]} s={3.4} /><KalengEnergi p={[1.3, -1.7, 0]} s={3.2} gepeng /></group>],
  ["Cup mi instan", "tumpukan di meja", <group><CupMi p={[-0.7, -1.7, 0]} s={4} /><CupMi p={[1.1, -1.7, 0.2]} s={3.6} /></group>],
  ["Sticky notes", "dinding 6×4 (satu draw call)", <StickyNotes p={[0, -1.7, 0]} s={1.5} />],
  ["Router Bu Tini", "3 antena, LED hijau berkedip", <Router p={[0, -1.6, 0]} s={2.6} f={12} />],
  ["Antena wajan", "wajan cekung di tiang (adegan #40)", <AntenaWajan p={[0, -1.9, 0]} s={1.5} />],
  ["Jemuran", "tali + 6 kaus (gang)", <Jemuran p={[0, -1.7, 0]} s={1.0} />],
  ["Kucing", "ekor bergoyang (teras/gang)", <Kucing p={[0, -1.7, 0]} s={3.2} f={20} />],
  ["Gerobak bakso", "tukang bakso lewat", <GerobakBakso p={[0, -1.7, 0]} s={1.15} />],
  ["Kursi rotan", "teras Bu Tini", <KursiRotan p={[0, -2.0, 0]} s={1.7} />],
  ["Piring ayam goreng", "penutup s05", <PiringAyam p={[0, -1.7, 0]} s={5.2} />],
  ["Monitor ACCESS DENIED", "layar bertekstur kanvas (running gag)", <MonitorHacker p={[0, -1.8, 0]} s={2.0} layar="denied" n={47} />],
  ["Sarung tinju cadangan", "tergantung di dinding kamar", <SarungTinju p={[0, -1.7, 0]} s={4.4} />],
];
export const SheetPropertiHacker: React.FC = () => {
  const W2 = 2400, H = 1500;
  const cam = { pos: [0, 0, 36] as [number, number, number], look: [0, 0, 0] as [number, number, number], fov: 33, roll: 0 };
  const cw = 8.4, pxu = H / (2 * 36 * Math.tan((33 * Math.PI) / 360));
  const cyOf = (row: number) => 7.6 - row * 5.0 + (row === 3 ? 0.7 : 0);
  return (
    <AbsoluteFill style={{ background: "#2a2440", fontFamily: "Inter, sans-serif", color: INK }}>
      <ThreeCanvas width={W2} height={H} shadows camera={{ fov: cam.fov, near: 0.05, far: 400, position: cam.pos }}>
        <color attach="background" args={["#2a2440"]} />
        <ToonRes />
        <Rig cam={cam} />
        <hemisphereLight args={["#ffffff", "#8a80b8", 1.4]} />
        <directionalLight position={[-6, 12, 14]} intensity={2.4} color="#fff0d8" castShadow />
        {CELLS.map(([, , node], i) => (<group key={i} position={[(i % 4) * cw - 1.5 * cw, cyOf(Math.floor(i / 4)), 0]}>{node}</group>))}
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 8, left: 30, fontSize: 32, fontWeight: 900, color: "#fff" }}>"HACKER INI GAGAL 47 KALI" · Properti prosedural (toon / cel-shaded)</div>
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
