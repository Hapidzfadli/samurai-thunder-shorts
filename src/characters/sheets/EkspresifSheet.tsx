/* Pratinjau: wajah faceAt LAMA vs mode `ekspresif` BARU (gaya "bebek"), alur sama seperti adegan lampu hijau.
   30 fps, 7 dtk. Tenang -> melirik ke belakang -> kaget (sentak) -> takut (gemetar, keringat) -> lega -> senang. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { INK, RetroParams, retroHead } from "../drawRetro";
import { FaceOpts, Hit, Mood, faceAt } from "../faceLife";
import { MARSHALL } from "../../videos/marshall/cast";
const TOKOH: RetroParams = { ...MARSHALL, glasses: "none" };

export const EKSPRESIF_FPS = 30;
export const EKSPRESIF_FRAMES = 210;

const MOODS: [number, Mood][] = [[0, "datar"], [45, "kaget"], [72, "takut"], [140, "lega"], [172, "senang"]];
const HITS: Hit[] = [[45, "sentak", 1], [78, "gemetar", 1], [118, "gemetar", 0.7]];
const LIRIK: [number, number, number?][] = [[30, 1, -0.2], [66, 0.4, 0.3], [100, -0.3, 0.1], [138, 0, 0]];
const KEDIP = [60, 136];
const BEAT: [number, string][] = [[0, "tenang"], [30, "melirik ke belakang…"], [45, "KAGET!"], [72, "takut"], [140, "lega"], [172, "senang"]];
const beatAt = (f: number) => { let s = ""; for (const [h, t] of BEAT) if (f >= h) s = t; return s; };

const base: FaceOpts = { fps: EKSPRESIF_FPS, seed: 4, moods: MOODS };
const LAMA = (f: number) => faceAt(f, { ...base, hits: [[45, "tilt", 1]] });
const BARU = (f: number) => faceAt(f, { ...base, ekspresif: true, hits: HITS, lirik: LIRIK, kedip: KEDIP });

const Head: React.FC<{ p: RetroParams; size: number }> = ({ p, size }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 340, 340);
    c.save(); c.translate(170, 318); c.rotate(((p.headTilt ?? 0) * Math.PI) / 180); c.translate(-170, -318);
    const sq = 1 + (p.squash ?? 0); c.translate(170, 318); c.scale(1 / sq, sq); c.translate(-170, -318);
    retroHead(c, { ...p, view: "front", light: 1 }, 170 + (p.turn ?? 0) * 40, 200, 118);
    c.restore();
  });
  return <canvas ref={ref} width={340} height={340} style={{ width: size, height: size }} />;
};

const Panel: React.FC<{ title: string; sub: string; p: RetroParams; tint: string }> = ({ title, sub, p, tint }) => (
  <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: tint, borderRadius: 36, margin: "14px 28px", position: "relative" }}>
    <div style={{ position: "absolute", top: 24, left: 34, fontSize: 54, fontWeight: 900 }}>{title}</div>
    <div style={{ position: "absolute", top: 90, left: 36, fontSize: 28, fontWeight: 600, opacity: 0.7, maxWidth: 940 }}>{sub}</div>
    <div style={{ marginTop: 90 }}><Head p={p} size={640} /></div>
  </div>
);

export const PratinjauEkspresif: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9efe9", fontFamily: "Inter, sans-serif", color: INK, display: "flex", flexDirection: "column", paddingTop: 20 }}>
      <Panel title="LAMA" sub="faceAt biasa · mata meloncat, lirikan acak" p={{ ...TOKOH, ...LAMA(f) }} tint="#dfe3e8" />
      <Panel title="BARU · ekspresif" sub="mata melotot bertahap, pupil mengecil, keringat, lirikan & kedip terjadwal, sentak + gemetar" p={{ ...TOKOH, ...BARU(f) }} tint="#fbf1d8" />
      <div style={{ height: 110, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px", fontSize: 46, fontWeight: 900 }}>
        <span>{beatAt(f)}</span>
        <span style={{ fontSize: 30, opacity: 0.6 }}>{(f / EKSPRESIF_FPS).toFixed(1)} dtk</span>
      </div>
    </AbsoluteFill>
  );
};
