/** Tokoh gaya baru (drawBlob) di ruang 3D: kartu, pose, titik tangan, benda di tangan. */
import React from "react";
import { BeanCard, beanCanvasToWorld } from "./objectsBean";
import { BlobParams, blobHandCanvas, drawBlob } from "./drawBlob";

type Vec3 = [number, number, number];

export const BlobCard: React.FC<{
  position: Vec3; height?: number; p: BlobParams; flip?: boolean; roll?: number; tint?: string; rim?: string; shade?: string; lightSide?: number; realShadow?: boolean; faceCam?: boolean; yaw?: number;
}> = ({ p, ...rest }) => <BeanCard {...rest} params={{}} drawFn={(c) => drawBlob(c, p)} />;

export const blobHandWorld = (p: BlobParams, side: "L" | "R", position: Vec3, height: number, camPos: Vec3, flip = false): Vec3 => {
  const [cx, cy] = blobHandCanvas(p, side);
  return beanCanvasToWorld(cx, cy, position, height, camPos, flip, 0.06);
};

export const BlobInHand: React.FC<{ p: BlobParams; position: Vec3; height: number; cam: Vec3; flip?: boolean; hand?: "L" | "R" | "both"; off?: Vec3; rot?: Vec3; children: React.ReactNode }> = ({
  p, position, height, cam, flip = false, hand = "R", off = [0, 0, 0], rot = [0, 0, 0], children,
}) => {
  const at = (sd: "L" | "R") => blobHandWorld(p, sd, position, height, cam, flip);
  const h = hand === "both" ? (() => { const a = at("L"); const b = at("R"); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as Vec3; })() : at(hand);
  const face = Math.atan2(cam[0] - position[0], cam[2] - position[2]);
  return (
    <group position={[h[0] + off[0], h[1] + off[1], h[2] + off[2]]} rotation={[0, face, 0]}>
      <group rotation={rot}>{children}</group>
    </group>
  );
};

/* ------------------------------------------------------------------ pose */
type PP = Partial<BlobParams>;
const S = (ph: number) => Math.sin(ph * Math.PI * 2);
const C = (ph: number) => Math.cos(ph * Math.PI * 2);

/** jalan menyamping (profil menghadap kanan; flip kartu untuk kiri) */
export const bWalkSide = (ph: number, amp = 1): PP => {
  const s = S(ph);
  return {
    view: "side", pitch: 3,
    legL: [26 * s * amp, -Math.max(0, -s) * 34 * amp - 4], legR: [-26 * s * amp, -Math.max(0, s) * 34 * amp - 4],
    armL: [-26 * s * amp, 18], armR: [26 * s * amp, 18], bob: Math.abs(C(ph)) * 6 * amp,
  };
};
/** lari menyamping: badan condong, lengan menekuk, langkah lebar */
export const bRunSide = (ph: number, amp = 1): PP => {
  const s = S(ph);
  return {
    view: "side", pitch: 13,
    legL: [42 * s * amp, -Math.max(0, -s) * 80 * amp - 10], legR: [-42 * s * amp, -Math.max(0, s) * 80 * amp - 10],
    armL: [-50 * s * amp, 80], armR: [50 * s * amp, 80], bob: Math.abs(C(ph)) * 16 * amp,
  };
};
/** jalan/lari menghadap kamera (back = menjauhi kamera, tampak belakang) */
export const bWalkFront = (ph: number, amp = 1, back = false): PP => {
  const s = S(ph);
  return {
    view: back ? "back" : "front",
    legL: [-4 + 7 * s * amp, 0], legR: [4 + 7 * s * amp, 0], armL: [-12 - 14 * s * amp, 10], armR: [12 - 14 * s * amp, -10],
    bob: Math.abs(C(ph)) * 10 * amp, headTilt: 2 * s,
  };
};
/** duduk menghadap kamera (paha memendek, betis menggantung) */
export const bSitFront = (): PP => ({ thighK: 0.18, legL: [-14, 14], legR: [14, -14], armL: [-20, -30], armR: [20, 30] });
/** duduk menyamping (paha mendatar ke depan) */
export const bSitSide = (): PP => ({ view: "side", legL: [86, -88], legR: [92, -92], armL: [40, 40], armR: [55, 40] });
/** jongkok menyamping (bekerja di lantai/landasan) */
export const bCrouchSide = (): PP => ({ view: "side", pitch: 18, legL: [55, -125], legR: [80, -150], armL: [60, 30], armR: [80, 20] });
/** berlutut satu kaki (profil) */
export const bKneelSide = (): PP => ({ view: "side", pitch: 6, legL: [0, -88], legR: [84, -84], armL: [40, 30], armR: [70, 10] });
/** membungkuk hormat / menyodorkan sesuatu (profil) */
export const bBowSide = (): PP => ({ view: "side", pitch: 24, legL: [-6, 4], legR: [4, 0], armL: [70, 10], armR: [85, 0] });
/** melompat girang (depan) */
export const bJump = (): PP => ({ ground: false, bob: 70, legL: [-28, 12], legR: [28, -12], armL: [-160, 0], armR: [160, 0] });
/** berbaring (profil, kartu dirotasi roll -90° di adegan) */
export const bLie = (): PP => ({ view: "side", legL: [4, 0], legR: [-4, 0], armL: [10, 0], armR: [20, 0] });
