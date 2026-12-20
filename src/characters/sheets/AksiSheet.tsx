/* Lembar QA AKSI KERJA + AKSI SINKRON NARASI (standar 11 Des 2026).
 * part 0: 6 aksi kerja × 8 frame satu siklus (alat & partikel ikut tangan).
 * part 1: `aksiAt` — tokoh berdiri (bodyAt) → masuk aksi tepat di "kata kerja" → berulang → kembali; juga sideL. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK, RetroParams, drawRetro } from "../drawRetro";
import { ACTIONS, type Prop } from "../retroMotion";
import { drawProp } from "../props2d";
import { aksiAt, aksiEvents, type AksiKey } from "../aksi";
import { bodyAt } from "../bodyLife";
import { faceAt } from "../faceLife";
import { Frame } from "./MotionSheetRetro";
import { HARYO, JONI, WATI } from "./StyleGuideRetro";

export const AKSI_KERJA = ["gali", "cangkul", "timba", "tabur", "sapu", "aduk", "bor", "cabut", "isi", "iket", "balonjalan", "apar", "panjat", "angkat_hape"];
const N = 8;
const W = 260;

const PFrame: React.FC<{ p: RetroParams; props: Prop[]; w: number }> = ({ p, props, w }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 600, 1000);
    c.fillStyle = "rgba(90,50,70,0.28)";
    c.beginPath(); c.ellipse(p.view === "front" ? 300 : 250, 962, 150, 20, 0, 0, 7); c.fill();
    props.filter((q) => q.layer === "back").forEach((q) => drawProp(c, q));
    drawRetro(c, p);
    props.filter((q) => q.layer !== "back").forEach((q) => drawProp(c, q));
  }, [p, props]);
  return <canvas ref={ref} width={600} height={1000} style={{ width: w, height: (w * 1000) / 600 }} />;
};

/** contoh linimasa: kata kerja "gali" jatuh di frame 40, berulang sampai frame 120 */
const DEMO: { who: RetroParams; list: AksiKey[]; frames: number[]; label: string }[] = [
  { who: JONI, list: [{ at: 40, id: "gali", sampai: 110 }], frames: [20, 30, 36, 40, 47, 54, 61, 104, 112, 124], label: "aksiAt: berdiri → \"…dia GALI…\" (kontak f40) → berulang → kembali berdiri" },
  { who: WATI, list: [{ at: 40, id: "tabur", sampai: 100, view: "sideL" }], frames: [24, 30, 36, 40, 44, 50, 58, 96, 106, 116], label: "aksiAt: menabur menghadap kiri (sideL), kibasan tepat di kata \"tabur\" f40" },
  { who: HARYO, list: [{ at: 30, id: "timba", sampai: 90 }], frames: [16, 24, 30, 36, 42, 48, 54, 86, 96, 106], label: "aksiAt: menimba, tarikan pertama tepat di kata \"timba\" f30" },
];

export const SheetAksiKerja: React.FC<{ part?: number }> = ({ part = 0 }) => {
  if (part === 0) {
    const acts = AKSI_KERJA.map((id) => ACTIONS.find((a) => a.id === id)!);
    const whos = [JONI, WATI, HARYO, WATI, JONI, HARYO, JONI, WATI, HARYO, JONI, WATI, HARYO, JONI, HARYO];
    return (
      <AbsoluteFill style={{ background: "linear-gradient(#ffe2c0, #f0a070 80%, #c87058)", fontFamily: "Inter, sans-serif", color: INK }}>
        {acts.map((a, r) => (
          <div key={a.id} style={{ position: "absolute", left: 20, top: 14 + r * 482, width: 2360 }}>
            <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 2 }}>
              {a.label} <span style={{ fontSize: 22, fontWeight: 600, opacity: 0.7 }}>· {a.dur} frame (siklus) · kontak f{a.hit} · {a.events?.map(([f, k]) => `${k}@${f}`).join(", ")}</span>
            </div>
            <div style={{ display: "flex" }}>
              {Array.from({ length: N }, (_, i) => {
                const t = (i / N) * a.dur;
                return (
                  <div key={i} style={{ position: "relative" }}>
                    <Frame act={a} t={t} who={whos[r]} w={W} />
                    <div style={{ position: "absolute", left: 6, bottom: 4, fontSize: 18, fontWeight: 700, opacity: 0.7 }}>{Math.round(t)}f</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#e2f0ff, #a8c8e8 80%, #7898b8)", fontFamily: "Inter, sans-serif", color: INK }}>
      {DEMO.map((d, r) => {
        const ev = aksiEvents(d.list, 30);
        return (
          <div key={r} style={{ position: "absolute", left: 20, top: 14 + r * 482, width: 2700 }}>
            <div style={{ fontSize: 32, fontWeight: 900 }}>
              {d.label} <span style={{ fontSize: 20, fontWeight: 600, opacity: 0.7 }}>· SFX: {ev.slice(0, 6).map((e) => `${e.jenis}@${e.frame}`).join(", ")}…</span>
            </div>
            <div style={{ display: "flex" }}>
              {d.frames.map((f) => {
                const base = { ...d.who, ...bodyAt(f, { fps: 30, seed: r, stances: [[0, "tegak"]] }), ...faceAt(f, { fps: 30, seed: r, moods: [[0, "datar"], [d.list[0].at, "senang"]] }) } as RetroParams;
                const a = aksiAt(f, base, d.list, 30);
                const isHit = f === d.list[0].at;
                return (
                  <div key={f} style={{ position: "relative", outline: isHit ? "6px solid #f2c200" : undefined }}>
                    <PFrame p={a.p} props={a.props} w={W} />
                    <div style={{ position: "absolute", left: 6, bottom: 4, fontSize: 18, fontWeight: 800, opacity: 0.8 }}>f{f} · w {a.w.toFixed(2)}</div>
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
