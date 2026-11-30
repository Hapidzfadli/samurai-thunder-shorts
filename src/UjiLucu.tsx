/** Uji kelucuan & kehalusan tokoh 2D: napas/kedip/lirik, bicara per suku kata, kaget "pop", jalan memantul + rambut berayun, lompat dengan ancang-ancang. */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BlobParams, drawBlob } from "./three/drawBlob";
import { gaitWalk, life, pop, jumpArc, hairFollow, visemeAt, easeIO, mixPose } from "./three/blobMotion";
import { ROSA, LUIS, TURIS_A, TURIS_B, PENUMPANG } from "./SheetTarantula";

export const UJI_LUCU_LEN = 75;
type Slot = { p: BlobParams; x: number; s?: number; flip?: boolean };
const kata = (teks: string, f0: number, per = 9) => teks.split(" ").map((w, i) => ({ w, from: f0 + i * (per + 3), to: f0 + i * (per + 3) + per }));

const CLIPS: { judul: string; slots: (f: number) => Slot[] }[] = [
  { judul: "1 · Diam tetap hidup + bicara per suku kata", slots: (f) => {
      const ucap = kata("Buka kopernya sekarang juga", 8);
      const vis = visemeAt(f, ucap);
      return [
        { p: { ...ROSA, ...life(f, 2), gloves: undefined, expr: f > 50 ? "licik" : "datar", hairSway: 3 * Math.sin(f * 0.15), blush: f > 55 ? 0.8 : 0, emote: f > 55 ? "sparkle" : "none", emoteT: (f - 55) / 20 }, x: 300 },
        { p: { ...LUIS, ...life(f, 5), expr: "marah", viseme: vis, mouthOpen: 0, armR: vis ? [80 + 10 * Math.sin(f * 0.5), -40] : [10, 0] }, x: 760, flip: true },
      ];
    } },
  { judul: "2 · Kaget \"pop\": memanjang lalu memantul", slots: (f) => {
      const kaget = f >= 24;
      return [{ p: { ...TURIS_A, ...life(f, 3), expr: kaget ? "kaget" : "senang", mouthOpen: kaget ? 0.9 : 0, squash: pop(f, 24), emote: kaget ? (f > 40 ? "sweat" : "exclaim") : "none", emoteT: (f - 24) / 20,
        armL: kaget ? [-150 + 10 * Math.sin(f), 0] : [-10, 0], armR: kaget ? [150, 0] : [10, 0], headTilt: kaget ? -4 * Math.exp(-(f - 24) / 6) : 0 }, x: 540, s: 1.15 }];
    } },
  { judul: "3 · Jalan memantul + sanggul berayun", slots: (f) => {
      const ph = f / 22;
      const g = gaitWalk(ph, 1);
      const bob = Math.cos(ph * Math.PI * 4);
      return [{ p: { ...ROSA, ...g, gloves: undefined, expr: "senang", squash: 0.04 * bob, hairSway: hairFollow(f, 1, 1), blink: f % 60 < 3 }, x: 180 + f * 9 }];
    } },
  { judul: "4 · Lompat takut: ancang-ancang → melesat → mendarat memantul", slots: (f) => {
      const j = jumpArc(f, 18, 22);
      const takut = f > 10;
      const nen = easeIO(f, 50, 62);
      return [
        { p: { ...TURIS_B, ...mixPose({}, { armL: [-160, 0], armR: [160, 0], legL: [-25, 10], legR: [25, -10] }, j.up > 0.05 ? 1 : 0), expr: takut ? "takut" : "datar", mouthOpen: j.up > 0.1 ? 1 : 0.3,
          squash: j.squash, bob: 260 * j.up, ground: true, emote: takut ? "sweat" : "none", emoteT: (f - 10) / 25 }, x: 330 },
        { p: { ...PENUMPANG, ...life(f, 7), expr: nen > 0.5 ? "kaget" : "datar", mouthOpen: nen, emote: nen > 0.5 ? "dizzy" : "none", emoteT: (f - 56) / 30, headTilt: 12 * nen + 4 * Math.sin(f * 0.3) * nen }, x: 790 },
      ];
    } },
];
export const TOTAL_UJI_LUCU = CLIPS.length * UJI_LUCU_LEN;

const Cv: React.FC<{ slots: Slot[] }> = ({ slots }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 1080, 1300);
    for (const s of slots) {
      const k = 1.2 * (s.s ?? 1);
      c.save();
      c.translate(s.x, 1250);
      c.scale(s.flip ? -k : k, k);
      c.translate(-300, -975);
      drawBlob(c, s.p);
      c.restore();
    }
  });
  return <canvas ref={ref} width={1080} height={1300} style={{ position: "absolute", left: 0, top: 380 }} />;
};

export const UjiLucu: React.FC = () => {
  const F = useCurrentFrame();
  const i = Math.min(CLIPS.length - 1, Math.floor(F / UJI_LUCU_LEN));
  const f = F - i * UJI_LUCU_LEN;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#dfe8f2 0%, #eef2f6 62%, #b8c0ca 62%, #9aa4b0 100%)", fontFamily: "Inter, sans-serif" }}>
      <div style={{ position: "absolute", top: 120, left: 40, right: 40, fontSize: 44, fontWeight: 900, color: "#1e2840" }}>{CLIPS[i].judul} · f{f}</div>
      <Cv slots={CLIPS[i].slots(f)} />
    </AbsoluteFill>
  );
};
