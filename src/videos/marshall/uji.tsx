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
