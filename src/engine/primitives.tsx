/* ================================================================== */
/* Primitif 3D bergaris tinta Retro (P, Box, Tex) serta helper lukis  */
/* kanvas prosedural (rnd, grain, sweep, label) & palet kayu/kuningan.*/
/* ================================================================== */
import React, { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import { G, hullOf, outlineMat, useCanvasTex } from "./toon";
import { retroMat, yRange } from "../style/retroMat";
import type { Vec3 } from "./types";

/** false = matikan garis tepi tinta 3D (gaya tanpa line art) untuk seluruh anak pohon */
export const OutlineCtx = createContext(true);

export const INK = "#22160f";
export const OK = 1.7; // pengali tebal garis tepi tinta
export const WOOD = "#8a4e2a";
export const WOOD_D = "#5e321a";
export const BRASS = "#d8a640";

/* ------------------------------------------------------------ helper lukis kanvas */
export const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

export const grain = (c: CanvasRenderingContext2D, w: number, h: number, a = 0.06, seed = 3) => {
  const r = rnd(seed);
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  const n = (w * h) / 40;
  for (let i = 0; i < n; i++) {
    const light = r() > 0.5;
    const al = a * r();
    const x0 = Math.floor(r() * w);
    const y0 = Math.floor(r() * h);
    const sw = r() > 0.5 ? 2 : 1;
    const sh = r() > 0.5 ? 2 : 1;
    const cr = light ? 255 : 60;
    const cg = light ? 255 : 30;
    const cb = light ? 255 : 10;
    const inv = 1 - al;
    for (let dy = 0; dy < sh; dy++) {
      const y = y0 + dy;
      if (y >= h) break;
      const row = y * w;
      for (let dx = 0; dx < sw; dx++) {
        const x = x0 + dx;
        if (x >= w) break;
        const p = (row + x) << 2;
        d[p] = d[p] * inv + cr * al;
        d[p + 1] = d[p + 1] * inv + cg * al;
        d[p + 2] = d[p + 2] * inv + cb * al;
      }
    }
  }
  c.putImageData(img, 0, 0);
};

export const sweep = (c: CanvasRenderingContext2D, w: number, h: number, col: string, n = 60, seed = 5) => {
  const r = rnd(seed);
  c.strokeStyle = col;
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.04 + r() * 0.06;
    c.lineWidth = 6 + r() * 18;
    const x = r() * w;
    const y = r() * h;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 40, y + (r() - 0.5) * 20, x + 60 + r() * 120, y + (r() - 0.5) * 30);
    c.stroke();
  }
  c.globalAlpha = 1;
};

export const label = (txt: string, bg: string, fg: string, font = "bold 64px Georgia", border = "#c9a04a") => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = border;
  c.lineWidth = Math.max(6, h * 0.07);
  c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth);
  c.fillStyle = fg;
  c.font = font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const lines = txt.split("\n");
  lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * parseInt(font.match(/(\d+)px/)![1], 10) * 1.15));
  grain(c, w, h, 0.12, 41);
};

/* ------------------------------------------------------------ primitif bergaris tepi */
export const stdMat = (c: string, rough = 0.85, metal = 0, emi = "#000000", ei = 0) => retroMat({ color: c, rough, metal, emissive: emi, ei });

type PP = {
  g: THREE.BufferGeometry;
  c?: string;
  m?: THREE.Material;
  o?: number | false;
  position?: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
  cast?: boolean;
};

export const P: React.FC<PP & { children?: React.ReactNode }> = ({ g, c = "#ccc", m, o = 2.5, position, rotation, scale, cast = true, children }) => {
  const outlines = useContext(OutlineCtx);
  return (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh
      geometry={g}
      material={
        m ??
        (() => {
          const [y0, y1] = yRange(g);
          return retroMat({ color: c, y0, y1 });
        })()
      }
      castShadow={cast}
      receiveShadow
    />
    {o && outlines ? <mesh geometry={hullOf(g)} material={outlineMat(o * OK, INK)} /> : null}
    {children}
  </group>
  );
};

export const Box: React.FC<{ s: Vec3; c?: string; m?: THREE.Material; o?: number | false; p?: Vec3; r?: Vec3; cast?: boolean }> = ({ s, c, m, o, p, r, cast }) => (
  <P g={G.box(s[0], s[1], s[2])} c={c} m={m} o={o} position={p} rotation={r} cast={cast} />
);

/** bidang bertekstur kanvas (satu sisi menghadap +Z lokal) */
export const Tex: React.FC<{
  w: number;
  h: number;
  px?: number;
  k: string;
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void;
  p?: Vec3;
  r?: Vec3;
  basic?: boolean;
  rep?: [number, number];
  o?: number | false;
  rough?: number;
}> = ({ w, h, px = 512, k, draw, p, r, basic = false, rep, o = false, rough = 0.9 }) => {
  const tw = px;
  const th = Math.max(8, Math.round((px * h) / w));
  const tex = useCanvasTex(tw, th, k, draw);
  if (rep) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rep[0], rep[1]);
  }
  const mat = useMemo(
    () => (basic ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : retroMat({ map: tex, rough, y0: -h / 2, y1: h / 2, grad: h > 2 ? 0.3 : undefined })),
    [tex, basic, rough, h],
  );
  const g = G.box(w, h, 0.01);
  return (
    <group position={p} rotation={r}>
      <mesh geometry={g} material={mat} receiveShadow castShadow={!basic} />
      {o ? <mesh geometry={hullOf(g)} material={outlineMat(o * OK, INK)} /> : null}
    </group>
  );
};
