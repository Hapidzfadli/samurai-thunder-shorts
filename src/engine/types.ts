/* ================================================================== */
/* Tipe inti bersama untuk seluruh engine 3D, kamera, dan timing.     */
/* ================================================================== */

export type Vec3 = [number, number, number];

/** Fungsi gambar tekstur kanvas 2D (untuk Tex / useCanvasTex). */
export type DF = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export type SceneSpan = {
  from: number;
  to: number;
  t0: number;
  t1: number;
};

export type TimingWord = {
  w: string;
  from: number;
  to: number;
};

export type TimingLine = {
  scene: string;
  idx?: number;
  voice?: string;
  text: string;
  from: number;
  to: number;
  words: TimingWord[];
};

export type TimingData = {
  fps: number;
  total: number;
  scenes?: Record<string, SceneSpan>;
  lines: TimingLine[];
};
