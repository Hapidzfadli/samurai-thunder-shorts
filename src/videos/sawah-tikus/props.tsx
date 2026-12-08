/* ================================================================== */
/* Properti 3D toon "SAWAH INI DIRAMPOK TIAP MALAM"                    */
/*  Tikus, BurungHantu, OrangOrangan, Rubuha, Gubuk, PadiRumpun,        */
/*  Kentongan, PetakSawah. Cel-shaded: retroMat + garis tepi hull.      */
/* ================================================================== */
import React from "react";
import { G, P, Box } from "../../engine";
import type { Vec3 } from "../../engine";

type PR = { p?: Vec3; r?: Vec3; s?: number };
const W: React.FC<PR & { children: React.ReactNode }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, children }) => (
  <group position={p} rotation={r} scale={s}>{children}</group>
);
const INKC = "#1b1410";

/* ---- tikus ---- */
export const Tikus: React.FC<PR & { mouth?: number }> = ({ mouth = 0, ...pr }) => (
  <W {...pr}>
    <P g={G.sph(0.5, 18, 12)} c="#8d8576" position={[0, 0.45, 0]} scale={[1.3, 0.85, 0.9]} />
    <P g={G.sph(0.34, 16, 12)} c="#9a927f" position={[0.66, 0.54, 0]} scale={[1.1, 0.95, 0.9]} />
    <P g={G.cone(0.15, 0.34, 10)} c="#e8a8a0" position={[1.02, 0.48, 0]} rotation={[0, 0, -Math.PI / 2]} o={1.5} />
    <P g={G.sph(0.055, 8, 6)} c={INKC} position={[1.18, 0.5, 0]} o={false} />
    {[-1, 1].map((z) => (
      <group key={z}>
        <P g={G.cyl(0.17, 0.17, 0.05, 18)} c="#e8a8a0" position={[0.5, 0.92, z * 0.22]} rotation={[Math.PI / 2, 0, 0]} />
        <P g={G.sph(0.055, 8, 6)} c={INKC} position={[0.86, 0.64, z * 0.2]} o={false} />
        <P g={G.sph(0.1, 8, 6)} c="#e8a8a0" position={[0.35 - z * 0.0, 0.1, z * 0.3]} scale={[1.4, 0.6, 1]} o={1} />
        <P g={G.sph(0.1, 8, 6)} c="#e8a8a0" position={[-0.4, 0.1, z * 0.3]} scale={[1.4, 0.6, 1]} o={1} />
      </group>
    ))}
    <Box s={[0.07, 0.12 + mouth * 0.1, 0.07]} c="#fffaf0" p={[1.0, 0.33, 0.06]} o={1} />
    <Box s={[0.07, 0.12 + mouth * 0.1, 0.07]} c="#fffaf0" p={[1.0, 0.33, -0.06]} o={1} />
    <P g={G.tor(0.38, 0.035, 6, 16, Math.PI * 1.1)} c="#e8a8a0" position={[-0.82, 0.38, 0]} rotation={[0, 0, Math.PI * 0.55]} o={1.5} />
  </W>
);

/* ---- burung hantu (Tyto alba) ---- */
export const BurungHantu: React.FC<PR & { wings?: number }> = ({ wings = 0, ...pr }) => (
  <W {...pr}>
    <P g={G.sph(0.7, 20, 14)} c="#f0e2c0" position={[0, 0.95, 0]} scale={[1, 1.25, 0.9]} />
    {[-1, 1].map((x) => (
      <group key={x}>
        <P g={G.sph(0.5, 16, 12)} c="#b88a52" position={[x * (0.6 + wings * 0.5), 1.0, -0.06]} rotation={[0, 0, x * (-0.15 - wings * 1.0)]} scale={[0.35 + wings * 0.5, 1.05, 0.5]} />
        <P g={G.sph(0.34, 14, 10)} c="#fffaf0" position={[x * 0.22, 1.88, 0.42]} scale={[1, 1.1, 0.45]} o={1.5} />
        <P g={G.sph(0.13, 12, 8)} c={INKC} position={[x * 0.22, 1.9, 0.62]} o={false} />
        <P g={G.sph(0.04, 8, 6)} c="#ffffff" position={[x * 0.22 + 0.04, 1.95, 0.74]} o={false} />
        <P g={G.box(0.2, 0.1, 0.34)} c="#e8b060" position={[x * 0.2, 0.18, 0.2]} />
      </group>
    ))}
    <P g={G.sph(0.56, 18, 12)} c="#f4ead0" position={[0, 1.88, 0]} scale={[1.1, 0.95, 0.95]} />
    <P g={G.cone(0.09, 0.22, 8)} c="#e8b060" position={[0, 1.72, 0.72]} rotation={[Math.PI / 2, 0, 0]} o={1.5} />
    {[0.8, 0.95, 1.1].map((y, i) => <P key={i} g={G.sph(0.05, 6, 5)} c="#b88a52" position={[0.1 - i * 0.12, y, 0.6]} o={false} />)}
  </W>
);

/* ---- topi bowler lepas (running gag) ---- */
export const BowlerHat: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.34, 0.34, 0.3, 14)} c="#6a4a2a" position={[0, 0.14, 0]} />
    <P g={G.cyl(0.52, 0.52, 0.05, 18)} c="#6a4a2a" position={[0, 0, 0]} />
  </W>
);

/* ---- orang-orangan sawah (tiang + palang; badan dari kartu 2D bila perlu) ---- */
export const OrangOrangan: React.FC<PR & { sway?: number; hat?: boolean }> = ({ sway = 0, hat = true, ...pr }) => (
  <W {...pr}>
    <Box s={[0.14, 3.4, 0.14]} c="#7a5a34" p={[0, 1.7, 0]} />
    <group rotation={[0, 0, sway * 0.06]} position={[0, 0, 0]}>
      <P g={G.cyl(0.07, 0.07, 2.5, 8)} c="#7a5a34" position={[0, 2.35, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.cyl(0.46, 0.38, 1.1, 12)} c="#a8452d" position={[0, 2.0, 0]} scale={[1, 1, 0.55]} />
      <P g={G.sph(0.38, 16, 12)} c="#e8d4a0" position={[0, 3.0, 0]} />
      {[-1, 1].map((x) => <P key={x} g={G.sph(0.05, 8, 6)} c={INKC} position={[x * 0.14, 3.05, 0.34]} o={false} />)}
      <Box s={[0.26, 0.04, 0.04]} c={INKC} p={[0, 2.88, 0.36]} o={false} />
      {hat && <BowlerHat p={[0, 3.32, 0]} />}
      {[-1, 1].map((x) => <P key={`s${x}`} g={G.cone(0.14, 0.5, 6)} c="#e0bc54" position={[x * 1.45, 2.35, 0]} rotation={[0, 0, -x * Math.PI / 2]} o={1.5} />)}
    </group>
  </W>
);

/* ---- rumah burung hantu (rubuha) ---- */
export const Rubuha: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.2, 3.0, 0.2]} c="#7a5a34" p={[0, 1.5, 0]} />
    <Box s={[1.3, 1.4, 1.3]} c="#a8763e" p={[0, 3.5, 0]} />
    {[-0.45, -0.15, 0.15, 0.45].map((x) => <Box key={x} s={[0.04, 1.4, 1.32]} c="#8a5a2c" p={[x, 3.5, 0]} o={false} />)}
    {[-1, 1].map((s) => <Box key={s} s={[1.0, 0.1, 1.7]} c="#6a4a2a" p={[s * 0.5, 4.4, 0]} r={[0, 0, -s * 0.55]} />)}
    <Box s={[0.2, 0.1, 1.76]} c="#5a3a1e" p={[0, 4.72, 0]} />
    <P g={G.cyl(0.3, 0.3, 0.06, 24)} c="#1e140c" position={[0, 3.55, 0.66]} rotation={[Math.PI / 2, 0, 0]} o={false} />
    <Box s={[0.7, 0.08, 0.14]} c="#7a5a34" p={[0, 3.12, 0.78]} />
  </W>
);

/* ---- gubuk sawah ---- */
export const Gubuk: React.FC<PR> = (pr) => (
  <W {...pr}>
    {[[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]].map(([x, z], i) => <P key={i} g={G.cyl(0.1, 0.12, 3.2, 8)} c="#b8863e" position={[x, 1.6, z]} />)}
    <Box s={[3.0, 0.14, 2.5]} c="#c89a52" p={[0, 1.8, 0]} />
    {[[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]].map(([x, z], i) => <P key={`u${i}`} g={G.cyl(0.07, 0.07, 1.6, 8)} c="#b8863e" position={[x, 2.65, z]} />)}
    <P g={G.cone(2.7, 1.5, 4)} c="#c9a85a" position={[0, 4.1, 0]} rotation={[0, Math.PI / 4, 0]} />
    <Box s={[0.12, 2.0, 0.12]} c="#b8863e" p={[1.9, 0.9, 0.2]} r={[0, 0, 0.35]} />
  </W>
);

/* ---- rumpun padi ---- */
export const PadiRumpun: React.FC<PR & { n?: number; sway?: number; seed?: number }> = ({ n = 11, sway = 0, seed = 0, ...pr }) => (
  <W {...pr}>
    <P g={G.cyl(0.18, 0.22, 0.12, 8)} c="#5a7a30" position={[0, 0.06, 0]} o={1} />
    {Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + seed, tilt = 0.12 + (i % 3) * 0.07, h = 1.15 + ((i * 7 + seed * 3) % 5) * 0.06;
      const bend = tilt + sway * 0.08;
      return (
        <group key={i} rotation={[Math.sin(a) * bend, 0, -Math.cos(a) * bend]} position={[0, 0.08, 0]}>
          <P g={G.cone(0.045, h, 5)} c="#8aa83a" position={[0, h / 2, 0]} o={1} />
          <P g={G.sph(0.075, 6, 5)} c="#e6c452" position={[0.03, h + 0.05, 0]} scale={[0.9, 2.2, 0.9]} rotation={[0, 0, 0.25]} o={1} />
        </group>
      );
    })}
  </W>
);

/* ---- kentongan bambu ---- */
export const Kentongan: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[1.6, 0.1, 0.1]} c="#7a5a34" p={[0, 2.4, 0]} />
    {[-1, 1].map((x) => <Box key={x} s={[0.1, 2.4, 0.1]} c="#7a5a34" p={[x * 0.78, 1.2, 0]} />)}
    <P g={G.cyl(0.26, 0.26, 1.5, 16)} c="#c89a52" position={[0, 1.7, 0]} rotation={[0, 0, Math.PI / 2]} />
    <Box s={[1.1, 0.05, 0.08]} c="#3a2412" p={[0, 1.97, 0]} o={false} />
    <P g={G.cyl(0.05, 0.05, 0.9, 8)} c="#7a5a34" position={[0.9, 1.0, 0.45]} rotation={[0.3, 0, 0.5]} />
  </W>
);

/* ---- petak sawah (lumpur + air + rumpun padi) ---- */
export const PetakSawah: React.FC<PR & { sway?: number }> = ({ sway = 0, ...pr }) => (
  <W {...pr}>
    <Box s={[3.6, 0.3, 3.6]} c="#7a5a3a" p={[0, 0.0, 0]} />
    <Box s={[3.2, 0.06, 3.2]} c="#8fc3d0" p={[0, 0.17, 0]} o={false} />
    {[-1, 0, 1].map((i) => [-1, 0, 1].map((j) => <PadiRumpun key={`${i}${j}`} p={[i * 1.0, 0.2, j * 1.0]} s={0.7} seed={i * 3 + j} sway={sway} n={9} />))}
  </W>
);
