/* Uji sebelum/sesudah: mesin wajah lama vs rig wajah hidup (faceLife). 72 frame @60 fps, tiap 4 frame. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK, RetroParams, retroHead } from "../drawRetro";
import { life } from "../retroMotion";
import { Mood, faceAt } from "../faceLife";
import { MARSHALL } from "../../videos/marshall/cast";

const MOODS: [number, Mood][] = [[0, "datar"], [8, "sombong"], [34, "nyengir"], [48, "tertawa"], [62, "kaget"]];
const HITS: [number, "nod" | "shake" | "tilt", number][] = [[20, "tilt", 1], [36, "nod", 1], [52, "shake", 1]];
const moodAt = (f: number): Mood => { let m: Mood = "datar"; for (const [s, k] of MOODS) if (f >= s) m = k; return m; };
const talkAt = (f: number) => (f >= 34 && f < 60 ? 0.5 + 0.5 * Math.sin(f * 0.9) : 0);

/** MESIN LAMA: ekspresi diskret, kedip biner berirama tetap, mulut buka/tutup, kepala ayun sinus kecil. */
const oldFace = (f: number): Partial<RetroParams> => {
  const m = moodAt(f);
  const expr = ({ datar: "datar", sombong: "licik", nyengir: "nyengir", tertawa: "senang", kaget: "kaget", curiga: "licik", marah: "marah", senang: "senang", bingung: "datar", bangga: "licik", lega: "senang", sedih: "sedih", takut: "takut" } as const)[m];
  return { expr, blink: !!life(f, 0, 60).blink, mouthOpen: talkAt(f) > 0.5 ? 1 : 0, headTilt: 1.5 * Math.sin(f * 0.05) };
};

const Head: React.FC<{ p: RetroParams }> = ({ p }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 340, 340);
    c.save(); c.translate(170, 318); c.rotate(((p.headTilt ?? 0) * Math.PI) / 180); c.translate(-170, -318);
    const sq = 1 + (p.squash ?? 0); c.translate(170, 318); c.scale(1 / sq, sq); c.translate(-170, -318);
    retroHead(c, { ...p, view: "front", light: 1 }, 170 + (p.turn ?? 0) * 40, 200, 118);
    c.restore();
  });
  return <canvas ref={ref} width={340} height={340} style={{ width: 196, height: 196 }} />;
};

export const SheetWajahHidup: React.FC = () => {
  const frames = Array.from({ length: 18 }, (_, i) => i * 4);
  const block = (title: string, sub: string, mk: (f: number) => RetroParams) => (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 28, fontWeight: 900 }}>{title} <span style={{ fontSize: 17, fontWeight: 600, opacity: 0.7 }}>{sub}</span></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 2 }}>
        {frames.map((f) => (
          <div key={f} style={{ textAlign: "center", background: "rgba(250,248,240,0.7)", border: "2px solid #22160f33", borderRadius: 10 }}>
            <Head p={mk(f)} />
            <div style={{ fontSize: 13, fontWeight: 800, marginTop: -6, paddingBottom: 3 }}>{f}f · {moodAt(f)}</div>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#d6e4e0, #eaf1ec 70%, #b8cfc6)", fontFamily: "Inter, sans-serif", color: INK, padding: "12px 20px" }}>
      {block("SEBELUM", "· ekspresi diskret, kedip biner, mulut buka/tutup", (f) => ({ ...MARSHALL, ...oldFace(f) }))}
      {block("SESUDAH", "· rig wajah kontinu: alis, kelopak, senyum miring, gigi, kedip alami, kepala berpegas", (f) => ({ ...MARSHALL, ...faceAt(f, { moods: MOODS, talk: talkAt(f), hits: HITS, seed: 3 }) }))}
    </AbsoluteFill>
  );
};

/** Strip kedip: frame berurutan (tiap frame) di sekitar kedip pertama (seed 3, ±1,35 dtk). */
export const StripKedip: React.FC = () => {
  const f0 = 78;
  const frames = Array.from({ length: 18 }, (_, i) => f0 + i);
  const mk = (f: number): RetroParams => ({ ...MARSHALL, ...faceAt(f, { moods: [[0, "sombong"]], seed: 3, hits: [[f0 + 6, "tilt", 0.6]] }) });
  const mkOld = (f: number): RetroParams => ({ ...MARSHALL, expr: "licik", blink: (Math.floor((f * 30) / 60) + 0) % 97 < 4 && f < f0 + 4 });
  const row = (title: string, make: (f: number) => RetroParams) => (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 26, fontWeight: 900 }}>{title}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 2 }}>
        {frames.map((f) => (
          <div key={f} style={{ textAlign: "center", background: "rgba(250,248,240,0.7)", border: "2px solid #22160f33", borderRadius: 10 }}>
            <Head p={make(f)} />
            <div style={{ fontSize: 13, fontWeight: 800, marginTop: -6, paddingBottom: 3 }}>{f}f</div>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#d6e4e0, #eaf1ec 70%, #b8cfc6)", fontFamily: "Inter, sans-serif", color: INK, padding: "12px 20px" }}>
      {row("KEDIP ALAMI · 18 frame berurutan @60 fps (kelopak menutup bertahap, kepala miring berpegas)", mk)}
    </AbsoluteFill>
  );
};
