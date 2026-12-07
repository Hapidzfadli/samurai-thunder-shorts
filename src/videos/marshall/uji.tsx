/* Uji wajah hidup (8 dtk @60 fps): Marshall + Warren + dokter skeptis di ruang periksa. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { addSteadicamBreathing } from "../../camera";
import type { Cam } from "../../camera";
import { RetroCard, CARD, BASE_FRONT } from "../../characters";
import type { RetroParams } from "../../characters";
import { Mood, faceAt } from "../../characters/faceLife";
import { LatarLotito, SET_ORIGIN } from "../lotito/latar";
import { MARSHALL, SKEPTIS, WARREN } from "./cast";
import { Watermark } from "../../engine";

export const UJI_FRAMES = 480;
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };
const sm = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const M_MARSHALL: [number, Mood][] = [[0, "datar"], [50, "sombong"], [150, "nyengir"], [250, "tertawa"], [330, "kaget"], [400, "senang"]];
const H_MARSHALL: [number, "nod" | "shake" | "tilt", number][] = [[150, "nod", 1], [178, "tilt", 1], [206, "nod", 1], [262, "shake", 1], [330, "nod", 1.3], [362, "shake", 0.8], [420, "tilt", 1]];
const M_WARREN: [number, Mood][] = [[0, "datar"], [160, "curiga"], [260, "kaget"], [340, "datar"], [420, "senang"]];
const M_SKEPTIS: [number, Mood][] = [[0, "datar"], [100, "marah"], [250, "curiga"], [330, "kaget"], [430, "datar"]];

/** Lip-sync tiruan: kata-kata di jendela bicara (nanti diganti talkAt dari timestamp Whisper). */
const talk = (f: number, wins: [number, number][]) => {
  for (const [a, b] of wins) if (f >= a && f < b) return Math.abs(Math.sin(f * 0.33)) * (0.65 + 0.35 * Math.sin(f * 0.11 + 1));
  return 0;
};

const stand = (f: number, seed: number): Partial<RetroParams> => ({
  ...BASE_FRONT,
  armL: [-16 + 3 * Math.sin(f * 0.031 + seed), 8],
  armR: [16 + 3 * Math.sin(f * 0.027 + seed * 2), -8],
  bob: 2 * Math.sin(f * 0.045 + seed),
});

export const UjiWajahHidup: React.FC = () => {
  const f = useCurrentFrame();
  const k = sm((f - 120) / 150); // dorong kamera ke close-up Marshall
  let cam: Cam = {
    pos: [lerp(0, 0.05, k), lerp(1.7, 1.85, k), lerp(5.2, 2.7, k)],
    look: [0, lerp(1.2, 1.7, k), -1.2],
    fov: lerp(40, 32, k),
    roll: 0,
  };
  cam = addSteadicamBreathing(cam, f, 0.028, 0.022, 0.042, 0.058, 0.35);
  const o = SET_ORIGIN.periksa; // set berada di x=80: geser kamera ke origin set
  const camW: Cam = { ...cam, pos: [cam.pos[0] + o[0], cam.pos[1] + o[1], cam.pos[2] + o[2]], look: [cam.look[0] + o[0], cam.look[1] + o[1], cam.look[2] + o[2]] };
  const pm: RetroParams = { ...MARSHALL, ...stand(f, 0), ...faceAt(f, { moods: M_MARSHALL, hits: H_MARSHALL, seed: 3, talk: talk(f, [[150, 240], [345, 470]]) }) } as RetroParams;
  const pw: RetroParams = { ...WARREN, ...stand(f, 3), ...faceAt(f, { moods: M_WARREN, hits: [[262, "nod", 1]], seed: 8 }) } as RetroParams;
  const ps: RetroParams = { ...SKEPTIS, ...stand(f, 5), ...faceAt(f, { moods: M_SKEPTIS, hits: [[105, "shake", 1]], seed: 12 }) } as RetroParams;
  return (
    <AbsoluteFill style={{ background: "#101830" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.15, far: 600, position: camW.pos }}>
        <LatarLotito set="periksa" f={f} cam={camW} focusRange={7} blur={2.6}>
          <RetroCard p={pw} position={[-1.2, 0.05, -2.3]} height={2.1} card={CARD_PBR} />
          <RetroCard p={ps} position={[1.2, 0.05, -2.3]} height={2.1} card={CARD_PBR} />
          <RetroCard p={pm} position={[0, 0.05, -1.2]} height={2.2} card={CARD_PBR} />
        </LatarLotito>
      </ThreeCanvas>
      <Watermark />
    </AbsoluteFill>
  );
};

/* ================= Uji BADAN hidup v2 (11,5 dtk): jalan menyamping berbobot → putar → sombong → lip-sync dari kata + gestur di kata penting ================= */
import { bodyAt } from "../../characters/bodyLife";
import type { Gesture, Stance } from "../../characters/bodyLife";
import { lipSync } from "../../characters/faceLife";
import { BayanganKontak } from "../roy-sullivan/sinema";
import VO from "./data/uji-vo.json";

type VoLine = { start: number; dur: number; words: { w: string; s: number; e: number }[] };
const LINES = VO.lines as VoLine[];
export const UJI_BADAN_FRAMES = VO.total;
const [WALK_FROM, WALK_TO, PACE] = VO.walk as [number, number, number];
const FPS_ = VO.fps;
const X0 = -3.4, X1 = 0, ZM = -1.3;
const wf = (li: number, text: string) => { const l = LINES[li]; const w = l.words.find((x) => x.w.toLowerCase().startsWith(text)); return w ? l.start + Math.round(w.s * FPS_) : l.start; };

const L1 = LINES[1].start, F_TERBAKAR = wf(1, "terbakar"), F_SENDIRI = wf(1, "sendiri");
const B_MARSHALL: [number, Stance][] = [[0, "tegak"], [WALK_TO, "sombong"], [L1 - 6, "santai"], [F_SENDIRI, "senang"]];
const G_MARSHALL: Gesture[] = [...(VO.emph as number[]).map((f, i): Gesture => [f, "emph", i % 2 ? 0.8 : 1.05]), [F_TERBAKAR + 14, "shrug", 1], [L1 + Math.round(LINES[1].dur * FPS_) + 6, "wave", 1]];
const F_MARSHALL: [number, Mood][] = [[0, "datar"], [WALK_TO - 24, "curiga"], [WALK_TO + 2, "sombong"], [L1 - 4, "nyengir"], [F_TERBAKAR - 4, "kaget"], [F_TERBAKAR + 40, "nyengir"], [F_SENDIRI, "tertawa"]];
const FH_MARSHALL: [number, "nod" | "shake" | "tilt", number][] = (VO.emph as number[]).map((f, i) => [f, i % 2 ? "tilt" : "nod", 1] as [number, "nod" | "tilt", number]);
const voTalk = (f: number) => { for (const l of LINES) { const t = (f - l.start) / FPS_; if (t > -0.1 && t < l.dur + 0.15) return lipSync(t, l.words); } return 0; };

const marshallAt = (f: number) => {
  const bm = bodyAt(f, { stances: B_MARSHALL, gestures: G_MARSHALL, walk: { from: WALK_FROM, to: WALK_TO, pace: PACE, view: "sideR" }, seed: 1 });
  const fm = faceAt(f, { moods: F_MARSHALL, hits: [...FH_MARSHALL, [F_TERBAKAR + 2, "shake", 0.9]], seed: 3, talk: voTalk(f) });
  const p = { ...MARSHALL, ...bm, ...fm, headTilt: (bm.headTilt ?? 0) + (fm.headTilt ?? 0), squash: (bm.squash ?? 0) + (fm.squash ?? 0) } as RetroParams;
  if (bm.view !== "front") { (p as RetroParams).turn = 0; (p as RetroParams).mouth = undefined; p.lidL = undefined; p.lidR = undefined; p.browL = undefined; p.browR = undefined; p.expr = "datar"; (p as RetroParams).mouthOpen = voTalk(f) > 0.5 ? 1 : 0; }
  return p;
};

export const UjiBadanHidup: React.FC = () => {
  const f = useCurrentFrame();
  const wk = sm((f - WALK_FROM) / (WALK_TO - WALK_FROM));
  const xM = lerp(X0, X1, wk);
  const k = sm((f - 60) / 220);
  let cam: Cam = { pos: [lerp(-0.6, 0.05, k), lerp(1.7, 1.7, k), lerp(5.6, 4.7, k)], look: [lerp(-1.2, 0, k), 1.2, -1.8], fov: lerp(42, 36, k), roll: 0 };
  cam = addSteadicamBreathing(cam, f, 0.028, 0.022, 0.042, 0.058, 0.35);
  const o = SET_ORIGIN.periksa;
  const camW: Cam = { ...cam, pos: [cam.pos[0] + o[0], cam.pos[1] + o[1], cam.pos[2] + o[2]], look: [cam.look[0] + o[0], cam.look[1] + o[1], cam.look[2] + o[2]] };
  const pm = marshallAt(f);
  const pw: RetroParams = { ...WARREN, ...bodyAt(f, { stances: [[0, "santai"], [300, "tegang"]], seed: 3 }), ...faceAt(f, { moods: [[0, "datar"], [L1, "curiga"], [F_TERBAKAR, "kaget"], [F_TERBAKAR + 60, "datar"], [F_SENDIRI, "senang"]], hits: [[F_TERBAKAR + 2, "nod", 1]], seed: 8 }) } as RetroParams;
  const ps: RetroParams = { ...SKEPTIS, ...bodyAt(f, { stances: [[0, "tegang"], [250, "santai"]], seed: 5 }), ...faceAt(f, { moods: [[0, "datar"], [WALK_TO, "marah"], [L1 + 30, "curiga"], [F_TERBAKAR, "kaget"], [F_TERBAKAR + 70, "datar"]], hits: [[WALK_TO + 4, "shake", 1]], seed: 12 }) } as RetroParams;
  const hop = Math.max(0, pm.bob ?? 0) / 60;
  return (
    <AbsoluteFill style={{ background: "#101830" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: camW.fov, near: 0.15, far: 600, position: camW.pos }}>
        <LatarLotito set="periksa" f={f} cam={camW} focusRange={8} blur={2.4}>
          <BayanganKontak at={[-1.3, 0.05, -2.9]} w={1.5} opacity={0.5} />
          <BayanganKontak at={[1.3, 0.05, -2.9]} w={1.7} opacity={0.5} />
          <BayanganKontak at={[xM, 0.05, ZM]} w={1.8} lift={hop} opacity={0.6} />
          <RetroCard p={pw} position={[-1.3, 0.05, -2.9]} height={2.1} card={CARD_PBR} />
          <RetroCard p={ps} position={[1.3, 0.05, -2.9]} height={2.1} card={CARD_PBR} />
          <RetroCard p={pm} position={[xM, 0.05, ZM]} height={2.2} card={CARD_PBR} />
        </LatarLotito>
      </ThreeCanvas>
      <Watermark />
    </AbsoluteFill>
  );
};
