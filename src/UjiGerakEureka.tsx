/** Uji kelancaran gerak tokoh gaya baru di latar EUREKA (6 uji @ 72 frame). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { CineGrade, CineStage, LIGHT_PRESETS, cineCard, Cam } from "./cinemaKit";
import { Watermark } from "./Watermark";
import { BlobParams } from "./three/drawBlob";
import { BlobCard, BlobInHand, bSitFront, blobHandWorld, bJump } from "./three/blobKit";
import { travel, gaitWalk, gaitRun, gaitFront, mixPose, easeIO, ease, blinkAt } from "./three/blobMotion";
import { GoldSack, Jug, Towel } from "./three/objectsEureka";
import { ARCHIMEDES, ARCHIMEDES_HANDUK, HIERON, PANDAI_EMAS, DAFNE } from "./SheetArchimedes";

export const UJI_LEN = 72;
const OX = { L1: 0, L4: 1200, L5: 1600 } as const;
type Lat = keyof typeof OX;
const NODE: Record<Lat, string> = { L1: "L1_Istana", L4: "L4_Pemandian", L5: "L5_Agora" };
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
const lerpV = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

type Actor = { p: BlobParams; at: [number, number, number]; h: number; flip?: boolean; item?: { node: React.ReactNode; hand: "L" | "R"; s?: number } };
type Fly = { from: Vec3; to: Vec3; k: number; node: React.ReactNode };
type Uji = { judul: string; lat: Lat; cam: [number, number, number]; look: [number, number, number]; fov: number; preset: keyof typeof LIGHT_PRESETS; interior?: boolean; build: (f: number, camPos: Vec3) => { actors: Actor[]; fly?: Fly } };

const TESTS: Uji[] = [
  { judul: "A · Jalan masuk aula (profil, kaki tak meluncur)", lat: "L1", cam: [2.2, -4.2, 1.4], look: [2.2, 0.5, 1.1], fov: 52, preset: "siang", interior: true,
    build: (f) => {
      const tr = travel(f, 4, 66, [3.3, -0.2], [1.5, -0.2], ARCHIMEDES, 2.1);
      return { actors: [{ p: { ...ARCHIMEDES, ...gaitWalk(tr.phase, tr.amp), blink: blinkAt(f, 3) }, at: [tr.pos[0], tr.pos[1], 0], h: 2.1, flip: true }] };
    } },
  { judul: "B · Lari EUREKA melintas jalan", lat: "L5", cam: [0.0, -1.2, 1.1], look: [0.0, 3.0, 1.1], fov: 56, preset: "siang",
    build: (f) => {
      const tr = travel(f, 0, 70, [-2.0, 2.4], [2.0, 2.4], ARCHIMEDES_HANDUK, 2.1, true);
      return { actors: [{ p: { ...ARCHIMEDES_HANDUK, ...gaitRun(tr.phase, Math.max(0.35, tr.amp)), expr: "senang", mouthOpen: 0.6 + 0.4 * Math.sin(f * 0.6) }, at: [tr.pos[0], tr.pos[1], 0], h: 2.1 }] };
    } },
  { judul: "C · Jalan ke bak, melangkah masuk, berbalik, duduk", lat: "L4", cam: [0.3, -3.0, 1.45], look: [0.3, 1.2, 0.85], fov: 52, preset: "siang", interior: true,
    build: (f) => {
      // jalan menyamping ke sisi bak (0-26) → langkah naik melewati tepi (26-40) → berbalik ke kamera (40-46) → duduk (46-66)
      const tr = travel(f, 0, 26, [-1.35, 1.25], [-0.65, 1.25], ARCHIMEDES_HANDUK, 2.1);
      const step = easeIO(f, 26, 40);
      const x = f < 26 ? tr.pos[0] : -0.65 + 0.95 * step;
      const hop = Math.sin(step * Math.PI) * 0.38; // angkat kaki melewati tepi bak (tinggi 0,6)
      const z = 0.12 * step + hop;
      const turn = easeIO(f, 40, 46);
      const sit = easeIO(f, 46, 66);
      let pose: Partial<BlobParams>;
      if (f < 26) pose = gaitWalk(tr.phase, tr.amp);
      else if (f < 43) pose = { ...mixPose({ view: "side" }, { view: "side", legL: [10, -60], legR: [70, -100], armL: [-20, 10], armR: [40, 10], pitch: 8 }, Math.sin(step * Math.PI)), view: "side" };
      else pose = { ...mixPose({ turn: 0.7 * (1 - turn) }, bSitFront(), sit), view: "front", turn: 0.7 * (1 - turn) };
      const p = { ...ARCHIMEDES_HANDUK, ...pose, expr: "datar", blink: blinkAt(f, 5) } as BlobParams;
      return { actors: [{ p, at: [x, 1.25, z], h: 2.1 }] };
    } },
  { judul: "D · Serah karung emas (tangan ke tangan)", lat: "L1", cam: [1.0, -1.6, 1.5], look: [0.8, 3.6, 1.3], fov: 50, preset: "siang", interior: true,
    build: (f, camPos) => {
      const reachK = easeIO(f, 6, 22); // Raja menjulurkan
      const takeK = easeIO(f, 18, 30); // Kallias menjulurkan
      const flyK = easeIO(f, 30, 46); // karung berpindah
      const pullK = easeIO(f, 46, 62); // Kallias tarik ke dada
      const raja: BlobParams = { ...HIERON, ...bSitFront(), armR: [60 + 45 * reachK - 40 * flyK, -50 + 30 * reachK], expr: "datar", blink: blinkAt(f, 2) };
      const kal: BlobParams = { ...PANDAI_EMAS, view: "side", pitch: 10 + 12 * takeK - 10 * pullK, armR: [40 + 60 * takeK - 65 * pullK, -10 + 130 * pullK], armL: [30 + 50 * takeK - 50 * pullK, -10 + 110 * pullK], expr: pullK > 0.5 ? "licik" : "senang" };
      const rajaAt: [number, number, number] = [0, 5.55, 1.1];
      const kalAt: [number, number, number] = [1.4, 3.5, 0.6];
      const a = blobHandWorld(raja, "R", bl(rajaAt[0], rajaAt[1], rajaAt[2]), 2.3, camPos);
      const b = blobHandWorld(kal, "R", bl(kalAt[0], kalAt[1], kalAt[2]), 2.3, camPos, true);
      const sack = <GoldSack s={1.5} />;
      const actors: Actor[] = [
        { p: raja, at: rajaAt, h: 2.3, item: flyK <= 0 ? { node: sack, hand: "R" } : undefined },
        { p: kal, at: kalAt, h: 2.3, flip: true, item: flyK >= 1 ? { node: sack, hand: "R" } : undefined },
      ];
      return { actors, fly: flyK > 0 && flyK < 1 ? { from: a, to: b, k: flyK, node: sack } : undefined };
    } },
  { judul: "E · Dafne menuang kendi ke bak", lat: "L4", cam: [-0.4, -2.4, 1.4], look: [-0.1, 1.2, 0.9], fov: 50, preset: "siang", interior: true,
    build: (f) => {
      const lift = easeIO(f, 4, 22);
      const tilt = easeIO(f, 22, 40) - easeIO(f, 56, 68);
      const p: BlobParams = { ...DAFNE, view: "side", pitch: 6 * lift, armR: [40 + 45 * lift, -30 + 10 * lift], armL: [20 + 50 * lift, -40], expr: "senang", blink: blinkAt(f, 7) };
      return { actors: [{ p, at: [-0.62, 0.95, 0], h: 2.2, item: { node: <Jug tilt={tilt * 0.7} pour={tilt > 0.35} />, hand: "R", s: 1.5 } }] };
    } },
  { judul: "F · Lompat keluar bak (antisipasi → lompat → mendarat)", lat: "L4", cam: [-0.4, -3.2, 1.1], look: [0.3, 1.3, 1.3], fov: 54, preset: "siang", interior: true,
    build: (f) => {
      const crouch = easeIO(f, 4, 14) - easeIO(f, 14, 20); // antisipasi jongkok
      const up = f < 18 ? 0 : Math.sin(Math.min(1, (f - 18) / 30) * Math.PI); // parabola halus
      const land = easeIO(f, 48, 54) - easeIO(f, 54, 66); // mendarat (pegas)
      const pose = mixPose(mixPose(bSitFront(), { thighK: 0.5, legL: [-20, 20], legR: [20, -20], armL: [-30, -20], armR: [30, 20] }, Math.max(crouch, land)), bJump(), up > 0.05 ? ease(Math.min(1, up * 2)) : 0);
      const y = 1.25 - 1.4 * easeIO(f, 18, 48);
      return { actors: [{ p: { ...ARCHIMEDES_HANDUK, ...pose, ground: true, bob: 260 * up, expr: up > 0.2 ? "senang" : "kaget", mouthOpen: up > 0.2 ? 1 : 0.3 }, at: [0.3, y, 0.12 * (1 - easeIO(f, 18, 48))], h: 2.1 },
        { p: { ...DAFNE, expr: "kaget", turn: 0.5, mouthOpen: easeIO(f, 20, 28) }, at: [-0.75, 0.4, 0], h: 2.2, item: { node: <Towel />, hand: "R" } }] };
    } },
];
export const TOTAL_UJI_GERAK = TESTS.length * UJI_LEN;

export const UjiGerakEureka: React.FC = () => {
  const F = useCurrentFrame();
  const ti = Math.min(TESTS.length - 1, Math.floor(F / UJI_LEN));
  const f = F - ti * UJI_LEN;
  const t = TESTS[ti];
  const ox = OX[t.lat];
  const cam: Cam = { pos: bl(t.cam[0], t.cam[1], t.cam[2], ox), look: bl(t.look[0], t.look[1], t.look[2], ox), fov: t.fov, roll: 0 };
  const card = cineCard(cam, LIGHT_PRESETS[t.preset]);
  const { actors, fly } = t.build(f, [cam.pos[0] - ox, cam.pos[1], cam.pos[2]]);
  return (
    <AbsoluteFill>
      <CineStage key={ti} cam={cam} glb="models/eureka.glb" visible={(n) => n.startsWith(NODE[t.lat]) || n.startsWith("Langit")} focus={bl(t.look[0], t.look[1], 0, ox)} preset={t.preset} interior={t.interior}
        lightmaps={[{ prefix: NODE[t.lat], url: `models/eureka_lm_${t.lat}.png`, intensity: 1.6 }]} hemiScale={0.55} look={{ exposure: 1.05, env: 0.6, ao: 2.8, aoRadius: 1.0, bloom: 0.5 }}>
        {actors.map((a, i) => {
          const pos = bl(a.at[0], a.at[1], a.at[2], ox);
          return (
            <React.Fragment key={i}>
              <BlobCard position={pos} height={a.h} p={a.p} flip={a.flip} {...card} />
              {a.item && (
                <BlobInHand p={a.p} position={pos} height={a.h} cam={cam.pos} flip={a.flip} hand={a.item.hand}>
                  <group scale={(a.item.s ?? 1) * (a.h / 2.1)}>{a.item.node}</group>
                </BlobInHand>
              )}
            </React.Fragment>
          );
        })}
        {fly && (() => {
          const k = fly.k;
          const p = lerpV([fly.from[0] + ox, fly.from[1], fly.from[2]], [fly.to[0] + ox, fly.to[1], fly.to[2]], k);
          return <group position={[p[0], p[1] + Math.sin(k * Math.PI) * 0.12, p[2]]}>{fly.node}</group>;
        })()}
      </CineStage>
      <CineGrade preset={t.preset} />
      <Watermark />
      <div style={{ position: "absolute", top: 40, left: 40, right: 40, fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 38, color: "#fff", textShadow: "0 3px 8px #000" }}>
        {t.judul} · f{f}
      </div>
    </AbsoluteFill>
  );
};
