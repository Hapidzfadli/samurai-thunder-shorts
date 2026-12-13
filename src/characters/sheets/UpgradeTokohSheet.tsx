/* Lembar QA upgrade tokoh (13 Des 2026):
 *  1. ekspresi baru (tertawa, bingung, bangga, lega) — diskret + rig wajah (faceAt)
 *  2. viseme vokal a/i/u/e/o + m/b/p tertutup
 *  3. bentuk tangan (bulat, genggam, tunjuk, jempol, telapak) tampak depan & samping
 *  4. generator warga acak (kulit, anak, lansia, hijab, peci, tongkat) — depan & samping */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK, RETRO_EXPRS, TANGAN, drawHand, drawRetro, retroHead, type RetroParams, type Tangan } from "../drawRetro";
import { faceAt, type Mood } from "../faceLife";
import { kerumunanWarga } from "../warga";
import { JONI } from "./StyleGuideRetro";

const Kv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; dw?: number }> = ({ w, h, draw, dw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, w, h); draw(c); });
  return <canvas ref={ref} width={w} height={h} style={{ width: dw ?? w / 2, height: ((dw ?? w / 2) * h) / w }} />;
};
const Kepala: React.FC<{ p: RetroParams; dw?: number }> = ({ p, dw = 150 }) => (
  <Kv w={340} h={340} dw={dw} draw={(c) => retroHead(c, { view: "front", light: 1, ...p }, 170, 190, 118)} />
);
const Badan: React.FC<{ p: RetroParams; dw?: number }> = ({ p, dw = 150 }) => <Kv w={600} h={1000} dw={dw} draw={(c) => drawRetro(c, { light: 1, ...p })} />;
/** setengah badan atas diperbesar (tangan terlihat jelas) */
const Atas: React.FC<{ p: RetroParams; dw?: number }> = ({ p, dw = 220 }) => <Kv w={600} h={520} dw={dw} draw={(c) => { c.translate(0, -230); drawRetro(c, { light: 1, ...p }); }} />;
const Sel: React.FC<{ t: string; children: React.ReactNode }> = ({ t, children }) => (
  <div style={{ textAlign: "center", background: "rgba(250,248,240,0.75)", border: "2px solid #22160f33", borderRadius: 10, padding: 2 }}>
    {children}
    <div style={{ fontSize: 15, fontWeight: 800 }}>{t}</div>
  </div>
);
const Judul: React.FC<{ t: string; s: string }> = ({ t, s }) => (
  <div style={{ fontSize: 30, fontWeight: 900, margin: "10px 0 4px" }}>{t} <span style={{ fontSize: 18, fontWeight: 600, opacity: 0.7 }}>{s}</span></div>
);

const MOODS_BARU: Mood[] = ["tertawa", "bingung", "bangga", "lega", "sedih", "takut", "senang", "kaget"];
const VIS: [string, { open: number; round: number }][] = [["a", { open: 1, round: 0 }], ["i", { open: 0.3, round: -0.85 }], ["u", { open: 0.3, round: 0.95 }], ["e", { open: 0.55, round: -0.45 }], ["o", { open: 0.62, round: 0.65 }], ["m/b/p", { open: 0, round: 0 }], ["w (tutup)", { open: 0, round: 0.9 }]];

export const SheetUpgradeTokoh: React.FC = () => {
  const warga = kerumunanWarga(14, 3);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#d6e4e0, #eaf1ec 70%, #b8cfc6)", fontFamily: "Inter, sans-serif", color: INK, padding: "6px 20px" }}>
      <Judul t="1 · EKSPRESI" s="13 ekspresi diskret drawRetro (4 baru: tertawa, bingung, bangga, lega)" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(13, 1fr)", gap: 3 }}>
        {RETRO_EXPRS.map((e) => <Sel key={e} t={e}><Kepala p={{ ...JONI, expr: e }} dw={140} /></Sel>)}
      </div>
      <Judul t="1b · RIG WAJAH" s="mood faceAt baru (bingung, bangga, lega, sedih, takut) + tertawa berguncang · dipetakan dari tag narasi" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 3 }}>
        {MOODS_BARU.map((m, i) => <Sel key={m} t={m}><Kepala p={{ ...JONI, ...faceAt(30 + i, { moods: [[0, m]], fps: 30, blink: false, seed: 2 }), headTilt: 0, turn: 0, look: 0, lookY: 0 }} dw={170} /></Sel>)}
      </div>
      <Judul t="2 · VISEME" s="bentuk mulut per vokal (rig mood datar / senang)" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(14, 1fr)", gap: 3 }}>
        {(["datar", "senang"] as Mood[]).flatMap((m) => VIS.map(([n, v]) => (
          <Sel key={m + n} t={`${n} · ${m}`}><Kepala p={{ ...JONI, ...faceAt(40, { moods: [[0, m]], fps: 30, blink: false, vis: v }), headTilt: 0, turn: 0, look: 0, lookY: 0 }} dw={128} /></Sel>
        )))}
      </div>
      <Judul t="3 · TANGAN" s="tinta tebal: depan (lengan terangkat) & samping" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 3 }}>
        {TANGAN.flatMap((t: Tangan) => [
          <Sel key={t} t={`${t} · depan`}><Atas p={{ ...JONI, expr: "senang", handL: t, handR: t, armL: [-75, -10], armR: [70, 30] }} /></Sel>,
          <Sel key={t + "s"} t={`${t} · samping`}><Atas p={{ ...JONI, view: "sideR", expr: "senang", handL: t, handR: t, armR: [-75, -5], armL: [-30, -20] }} /></Sel>,
        ])}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(15, 1fr)", gap: 3, marginTop: 4 }}>
        {TANGAN.flatMap((t: Tangan) => ([[0, 1], [180, -1], [-60, 1]] as const).map(([deg, sisi]) => (
          <Sel key={t + deg} t={`${t} ${deg}°`}>
            <Kv w={240} h={200} dw={140} draw={(c) => {
              const a = (deg * Math.PI) / 180, hd: [number, number] = [120 + Math.cos(a) * 20, 110 + Math.sin(a) * 20], el: [number, number] = [120 - Math.cos(a) * 70, 110 - Math.sin(a) * 70];
              c.translate(120, 100); c.scale(2, 2); c.translate(-120, -100);
              c.strokeStyle = INK; c.lineWidth = 13; c.lineCap = "round"; c.beginPath(); c.moveTo(el[0], el[1]); c.lineTo(hd[0], hd[1]); c.stroke();
              drawHand(c, hd, el, t, sisi);
            }} />
          </Sel>
        )))}
      </div>
      <Judul t="4 · WARGA ACAK" s="wargaAcak(seed): kulit sawo matang → kuning langsat, anak, lansia (uban, bungkuk, tongkat), hijab, peci" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(14, 1fr)", gap: 3, alignItems: "end" }}>
        {warga.map((w, i) => (
          <Sel key={i} t={`#${w.seed} ${w.umur}${w.hat && w.hat !== "none" ? " · " + w.hat : ""}`}>
            <Badan p={{ ...w, expr: (["senang", "tertawa", "datar", "bangga", "bingung", "lega", "nyengir"] as const)[i % 7] }} dw={160} />
          </Sel>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(14, 1fr)", gap: 3, alignItems: "end", marginTop: 4 }}>
        {warga.map((w, i) => (
          <Sel key={i} t={i % 2 ? "sideL" : "sideR"}><Badan p={{ ...w, view: i % 2 ? "sideL" : "sideR", expr: "senang" }} dw={160} /></Sel>
        ))}
      </div>
    </AbsoluteFill>
  );
};
