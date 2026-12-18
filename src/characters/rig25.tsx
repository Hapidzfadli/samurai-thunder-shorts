/* ================================================================== */
/* Rig 2.5D tokoh "Hacker Gagal" (standar v2, 18 Des 2026)            */
/*                                                                    */
/* - RetroCard25: tokoh dipecah 2 lapis kartu — badan (belakang) dan  */
/*   lengan depan (maju ke kamera, diskala balik). Properti 3D yang   */
/*   dipegang (toples, setang, kapak) diletakkan DI ANTARA keduanya → */
/*   badan di belakang benda, tangan menggenggam di depannya.         */
/* - raih / raihDunia: tangan benar-benar menempel ke titik kanvas /  */
/*   titik dunia 3D (setang motor, pegangan pintu) lewat IK numerik   */
/*   yang bekerja di semua tampak (depan, belakang, samping).         */
/* - smear: bayangan lengan dari pose 1–3 sub-frame sebelumnya saat   */
/*   tangan bergerak cepat (ayunan kapak, lempar, tunjuk kaget).      */
/* - jalanV2: siklus jalan memantul (bob besar, squash saat telapak   */
/*   menapak, kepala telat mengikuti, lengan overlap).                */
/* Rujukan aturan: rules/character-action.md §8.                      */
/* ================================================================== */
import React from "react";
import type { Vec3 } from "../engine/types";
import { BeanCard, BW, BH, type BeanCardProps } from "./CharacterCard";
import { drawRetro, retroHandCanvas, type RetroParams } from "./drawRetro";
import { drawProp } from "./props2d";
import type { PP, Prop } from "./retroMotion";

type Pt = [number, number];
const TAU = Math.PI * 2;

/** Titik dunia → koordinat kanvas kartu 600×1000 (kebalikan beanCanvasToWorld; kartu menghadap kamera). */
export const kanvasDariDunia = (pt: Vec3, position: Vec3, height: number, cam: Vec3, flip = false): Pt => {
  const face = Math.atan2(cam[0] - position[0], cam[2] - position[2]);
  const dx = pt[0] - position[0], dz = pt[2] - position[2];
  const lx = dx * Math.cos(face) - dz * Math.sin(face);
  const w = (height * BW) / BH;
  const cx = (lx / w) * (flip ? -1 : 1) + 0.5;
  const cy = 0.975 - (pt[1] - position[1]) / height;
  return [cx * BW, cy * BH];
};

/**
 * IK numerik: atur [bahu, siku] lengan `side` agar tangan sampai di titik kanvas `tg`.
 * `siku` = arah tekukan siku yang diinginkan (+1 / −1, tanda sudut siku), `maks` = jangkauan dibatasi
 * (bila target terlalu jauh, tangan berhenti di ujung jangkauan — lengan lurus menunjuk target).
 */
export const raih = (p: RetroParams, side: "L" | "R", tg: Pt, siku: 1 | -1 = 1): RetroParams => {
  const key = side === "L" ? "armL" : "armR";
  const awal = (p[key] ?? [side === "L" ? -16 : 16, side === "L" ? 8 : -8]) as [number, number];
  const hand = (a: [number, number]) => retroHandCanvas({ ...p, [key]: a } as RetroParams, side);
  const err = (a: [number, number]) => { const h = hand(a); return Math.hypot(h[0] - tg[0], h[1] - tg[1]); };
  // beberapa tebakan awal (sudut bahu menyebar) → ambil terbaik, lalu perhalus dengan turun-gradien numerik
  let best: [number, number] = [awal[0], Math.abs(awal[1] || 20) * siku];
  let be = err(best);
  for (let a0 = -180; a0 <= 180; a0 += 30) for (const a1 of [15, 45, 80, 115]) {
    const c: [number, number] = [a0, a1 * siku];
    const e = err(c);
    if (e < be) { be = e; best = c; }
  }
  let step = 12;
  for (let it = 0; it < 60 && step > 0.2; it++) {
    let maju = false;
    for (const [d0, d1] of [[step, 0], [-step, 0], [0, step], [0, -step]] as Pt[]) {
      const c: [number, number] = [best[0] + d0, best[1] + d1];
      if (Math.sign(c[1]) !== siku && Math.abs(c[1]) > 1) continue; // siku tidak berbalik arah
      if (Math.abs(c[1]) > 165) continue;
      const e = err(c);
      if (e < be - 0.01) { be = e; best = c; maju = true; }
    }
    if (!maju) step *= 0.5;
  }
  return { ...p, [key]: best };
};

/** Tangan menempel ke titik dunia 3D (mis. ujung setang motor). */
export const raihDunia = (p: RetroParams, side: "L" | "R", pt: Vec3, position: Vec3, height: number, cam: Vec3, siku: 1 | -1 = 1, flip = false): RetroParams =>
  raih(p, side, kanvasDariDunia(pt, position, height, cam, flip), siku);

/** Campuran halus antara pose bebas dan pose meraih (0..1) — untuk menjulurkan tangan lalu melepas. */
export const campurLengan = (a: RetroParams, b: RetroParams, k: number): RetroParams => {
  const m = (x?: [number, number], y?: [number, number]): [number, number] | undefined =>
    x && y ? [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k] : (k < 0.5 ? x : y);
  return { ...a, armL: m(a.armL, b.armL), armR: m(a.armR, b.armR) };
};

/** Kecepatan tangan (px kanvas per frame) antara dua pose. */
export const lajuTangan = (a: RetroParams, b: RetroParams) =>
  Math.max(...(["L", "R"] as const).map((s) => { const p = retroHandCanvas(a, s), q = retroHandCanvas(b, s); return Math.hypot(p[0] - q[0], p[1] - q[1]); }));

/**
 * Smear: pose sub-frame sebelumnya untuk dilukis tipis di lapis lengan bila tangan bergerak cepat.
 * `poseAt(f)` = fungsi pose tokoh; kembalikan 0–3 pose hantu (paling lama dulu).
 */
export const smear = (poseAt: (f: number) => RetroParams, f: number, ambang = 18): RetroParams[] => {
  const now = poseAt(f), prev = poseAt(f - 1);
  const v = lajuTangan(prev, now);
  if (v < ambang) return [];
  const n = v > 60 ? 3 : v > 34 ? 2 : 1;
  return Array.from({ length: n }, (_, i) => poseAt(f - (n - i) / (n + 1)));
};

/* ---------------------------------------------------------- jalan memantul v2 */
const lift = (th: number) => Math.max(0, Math.cos(th));
/** jalan samping v2: bob ±1,8× lama, squash saat telapak menapak, kepala telat, lengan overlap ¼ siklus. */
export const jalanSampingV2 = (ph: number, amp = 1): PP => {
  const th = ph * TAU, s = Math.sin(th), sLag = Math.sin(th - 0.6);
  const kL = -58 * Math.pow(lift(th), 1.3) * amp, kR = -58 * Math.pow(lift(th + Math.PI), 1.3) * amp;
  const tapak = Math.pow(Math.abs(Math.sin(th)), 6); // 1 saat kaki terentang = telapak menapak
  return {
    view: "side", pitch: 6 * amp,
    legL: [28 * s * amp, kL], legR: [-28 * s * amp, kR],
    armL: [-30 * sLag * amp, 18 * amp + 10 * Math.max(0, -sLag)], armR: [30 * sLag * amp, 18 * amp + 10 * Math.max(0, sLag)],
    bob: 10 * amp * Math.pow(Math.cos(th), 2), squash: 0.05 * amp * tapak, headTilt: 3 * Math.sin(2 * th - 0.8) * amp,
  };
};
/** jalan depan/belakang v2 (badan bergoyang kiri-kanan + memantul). */
export const jalanDepanV2 = (ph: number, back = false, amp = 1): PP => {
  const th = ph * TAU, s = Math.sin(th), k = back ? -1 : 1;
  const tapak = Math.pow(Math.abs(Math.sin(th)), 6);
  return {
    view: back ? "back" : "front", back,
    legL: [-4 + 12 * s * k * amp, -36 * lift(th) * amp], legR: [4 - 12 * s * k * amp, -36 * lift(th + Math.PI) * amp],
    armL: [-16 - 22 * Math.sin(th - 0.6) * amp, 12 * amp], armR: [16 - 22 * Math.sin(th - 0.6) * amp, -12 * amp],
    bob: 16 * amp * Math.pow(Math.cos(th), 2), squash: 0.05 * amp * tapak, lean: 3.5 * s * amp, headTilt: -3 * Math.sin(th - 0.7) * amp,
  };
};

/* ---------------------------------------------------------- kartu 2.5D berlapis */
export type RetroCard25Props = {
  p: RetroParams;
  position: Vec3;
  height: number;
  card?: Partial<BeanCardProps>;
  /** alat 2D di kanvas (retroMotion Prop): layer "back" di lapis badan, lainnya di lapis lengan */
  props?: Prop[];
  /** pose hantu untuk smear (dari `smear()`), dilukis tipis di lapis lengan */
  hantu?: RetroParams[];
  /** jarak lapis lengan ke depan (m); properti 3D yang dipegang taruh di ±setengahnya. Bawaan 0,14 × tinggi */
  celah?: number;
  /** properti 3D yang dipegang (mis. <RetroInHand>), dirender di antara lapis */
  children?: React.ReactNode;
};

export const RetroCard25: React.FC<RetroCard25Props> = ({ p, position, height, card, props, hantu, celah, children }) => {
  const gap = celah ?? 0.14 * height;
  return (
    <>
      <BeanCard
        position={position}
        height={height}
        drawFn={(c) => {
          props?.filter((q) => q.layer === "back").forEach((q) => drawProp(c, q));
          drawRetro(c, { ...p, lapis: "badan" });
        }}
        res={2}
        {...card}
      />
      {children}
      <BeanCard
        position={position}
        height={height}
        drawFn={(c) => {
          hantu?.forEach((g, i) => {
            c.save();
            c.globalAlpha = 0.16 + 0.14 * ((i + 1) / hantu.length);
            drawRetro(c, { ...g, lapis: "lengan" });
            c.restore();
          });
          drawRetro(c, { ...p, lapis: "lengan" });
          props?.filter((q) => q.layer !== "back").forEach((q) => drawProp(c, q));
        }}
        res={2}
        {...card}
        contactShadow={false}
        toCam={gap}
      />
    </>
  );
};
