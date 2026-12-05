/* ================================================================== */
/* Tipe kamera sinematik (selalu menegakkan roll = 0).                */
/* ================================================================== */
import type { Vec3 } from "../engine/types";

export type Cam = {
  pos: Vec3;
  look: Vec3;
  fov: number;
  roll: number;
};

/** Keyframe kamera freestyle: [frame, posX, posY, posZ, lookX, lookY, lookZ, fov] */
export type CamKey = [number, number, number, number, number, number, number, number];

export type Shot = {
  to: number;
  p0: Vec3;
  p1?: Vec3;
  l0: Vec3;
  l1?: Vec3;
  fov?: number;
  fov1?: number;
  roll0?: number;
  roll1?: number;
  creep?: number;
  ease?: "out";
};
