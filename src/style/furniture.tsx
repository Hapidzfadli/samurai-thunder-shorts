/* ================================================================== */
/* Perabot & elemen arsitektur 3D Retro standar (meja, kursi, lampu,  */
/* cangkir, lemari arsip, tanaman, kerai, ruang dasar Shell/Window3). */
/* ================================================================== */
import React from "react";
import * as THREE from "three";
import { G, outlineMat } from "../engine/toon";
import { BRASS, Box, INK, P, Tex, WOOD, WOOD_D, label, stdMat } from "../engine/primitives";
import type { DF, Vec3 } from "../engine/types";
import { retroMat } from "./retroMat";
import { drawCabinetLabel } from "./textures";

export const Desk: React.FC<{ p: Vec3; name?: string }> = ({ p, name = "AKUNTANSI" }) => (
  <group position={p}>
    <Box s={[1.9, 0.06, 0.85]} c="#9a5a30" p={[0, 0.78, 0]} />
    <Box s={[0.62, 0.74, 0.8]} c={WOOD} p={[-0.6, 0.38, 0]} />
    <Box s={[0.62, 0.74, 0.8]} c={WOOD} p={[0.6, 0.38, 0]} />
    <Box s={[0.6, 0.5, 0.04]} c={WOOD_D} p={[0, 0.5, 0.38]} />
    {[-0.6, 0.6].map((x) =>
      [0.62, 0.38, 0.14].map((y) => (
        <group key={`${x}${y}`}>
          <Box s={[0.54, 0.2, 0.02]} c="#a0643a" p={[x, y, 0.41]} o={1.5} />
          <Box s={[0.14, 0.03, 0.03]} m={stdMat(BRASS, 0.35, 0.7)} p={[x, y + 0.02, 0.43]} o={1.2} />
        </group>
      )),
    )}
    <Tex w={0.6} h={0.1} k="papan-akuntansi" draw={label(name, "#3a2a1a", "#f0d080", name.length > 10 ? "bold 40px Georgia" : "bold 56px Georgia")} p={[0, 0.88, 0.32]} r={[-0.25, 0, 0]} o={1.5} />
  </group>
);

export const DeskLamp: React.FC<{ p: Vec3; on: number }> = ({ p, on }) => (
  <group position={p}>
    <P g={G.cyl(0.09, 0.11, 0.03, 20)} m={stdMat(BRASS, 0.3, 0.8)} position={[0, 0.015, 0]} />
    <P g={G.cyl(0.012, 0.012, 0.36, 8)} m={stdMat(BRASS, 0.3, 0.8)} position={[0, 0.2, 0]} />
    <P g={G.cyl(0.07, 0.2, 0.14, 24, true)} m={retroMat({ color: "#1f7a4a", rough: 0.4, side: THREE.DoubleSide, y0: -0.07, y1: 0.07 })} position={[0.02, 0.4, 0.04]} rotation={[0.35, 0, 0]} />
    <mesh position={[0.02, 0.36, 0.06]}>
      <sphereGeometry args={[0.04, 12, 10]} />
      <meshBasicMaterial color="#fff2c0" toneMapped={false} />
    </mesh>
    <pointLight position={[0.02, 0.3, 0.1]} intensity={on} distance={3} decay={1.6} color="#ffcf80" />
  </group>
);

export const AddingMachine: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.36, 0.1, 0.3]} c="#d9cdb0" p={[0, 0.05, 0]} />
    <Box s={[0.3, 0.06, 0.16]} c="#c8b890" p={[0, 0.12, -0.06]} r={[-0.3, 0, 0]} />
    {Array.from({ length: 12 }, (_, i) => (
      <P key={i} g={G.cyl(0.016, 0.016, 0.02, 10)} c={i % 4 === 3 ? "#d84a2a" : "#3a3a40"} o={1} position={[-0.12 + (i % 4) * 0.08, 0.11, 0.02 + Math.floor(i / 4) * 0.045]} />
    ))}
    <Box s={[0.08, 0.2, 0.004]} c="#f8f2e0" p={[0, 0.2, -0.13]} r={[-0.2, 0, 0]} o={1} />
    <P g={G.cyl(0.02, 0.02, 0.12, 8)} c="#2a2a30" o={1} position={[0.22, 0.12, 0]} rotation={[0, 0, -0.8]} />
  </group>
);

export const PaperStack: React.FC<{ p: Vec3; n?: number; r?: number }> = ({ p, n = 6, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    {Array.from({ length: n }, (_, i) => (
      <Box key={i} s={[0.24, 0.008, 0.32]} c={i % 3 ? "#f6eedb" : "#e8dcc0"} o={1} p={[Math.sin(i * 3.1) * 0.02, 0.004 + i * 0.009, Math.cos(i * 2.3) * 0.015]} r={[0, Math.sin(i) * 0.12, 0]} />
    ))}
    <Box s={[0.26, 0.02, 0.34]} c="#c8803a" p={[0, n * 0.009 + 0.01, 0]} r={[0, 0.08, 0]} o={1.2} />
  </group>
);

export const Phone: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.2, 0.08, 0.2]} c="#c83a32" p={[0, 0.04, 0]} />
    <P g={G.cyl(0.06, 0.06, 0.012, 18)} c="#f0e6d0" o={1} position={[0, 0.085, 0.02]} rotation={[-0.35, 0, 0]} />
    <P g={G.cap(0.025, 0.2, 8)} c="#c83a32" position={[0, 0.12, -0.05]} rotation={[0, 0, Math.PI / 2]} />
  </group>
);

export const Mug: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(0.04, 0.036, 0.1, 16)} c="#f0e2c0" position={[0, 0.05, 0]} />
    <P g={G.tor(0.028, 0.008, 6, 14)} c="#f0e2c0" o={1} position={[0.045, 0.05, 0]} />
    <mesh position={[0, 0.098, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.035, 16]} />
      <meshStandardMaterial color="#4a2a14" />
    </mesh>
  </group>
);

export const Cabinet: React.FC<{ p: Vec3; r?: number; labels: string[] }> = ({ p, r = 0, labels }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.5, 1.32, 0.6]} c="#7f8f7a" p={[0, 0.66, 0]} />
    {labels.map((t, i) => (
      <group key={t}>
        <Box s={[0.44, 0.28, 0.02]} c="#93a38c" p={[0, 1.12 - i * 0.31, 0.31]} o={1.4} />
        <Tex w={0.12} h={0.05} k={`lab-${t}`} draw={drawCabinetLabel(t)} p={[0, 1.18 - i * 0.31, 0.325]} />
        <Box s={[0.16, 0.025, 0.03]} m={stdMat(BRASS, 0.3, 0.7)} p={[0, 1.1 - i * 0.31, 0.335]} o={1} />
      </group>
    ))}
    <PaperStack p={[0.02, 1.32, 0]} n={4} r={0.4} />
  </group>
);

export const Plant: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={[s, s, s]}>
    <P g={G.cyl(0.16, 0.12, 0.3, 18)} c="#c86a3a" position={[0, 0.15, 0]} />
    <Box s={[0.34, 0.03, 0.34]} c="#d87a48" p={[0, 0.3, 0]} o={1.4} />
    {[0, 1.3, 2.5, 3.8, 5.1].map((a, i) => (
      <P key={i} g={G.sph(0.13, 12, 8)} c={i % 2 ? "#3f8a4a" : "#2f7a42"} o={1.5} position={[Math.cos(a) * 0.12, 0.55 + (i % 3) * 0.12, Math.sin(a) * 0.12]} scale={[1, 0.35, 0.7]} rotation={[0.3, a, 0.5]} />
    ))}
  </group>
);

export const Cactus: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(0.05, 0.04, 0.07, 12)} c="#d07040" o={1.2} position={[0, 0.035, 0]} />
    <P g={G.cap(0.03, 0.1, 10)} c="#4f9a5a" o={1.2} position={[0, 0.14, 0]} />
    <P g={G.cap(0.015, 0.04, 8)} c="#4f9a5a" o={1} position={[0.035, 0.15, 0]} rotation={[0, 0, -0.6]} />
    <mesh position={[0, 0.215, 0]}>
      <sphereGeometry args={[0.012, 8, 6]} />
      <meshStandardMaterial color="#ff6a8a" />
    </mesh>
  </group>
);

export const WaterCooler: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[0.34, 0.95, 0.34]} c="#e8e0cc" p={[0, 0.475, 0]} />
    <Box s={[0.1, 0.06, 0.06]} c="#3a6ab0" p={[0, 0.78, 0.19]} o={1.2} />
    <mesh position={[0, 1.18, 0]} castShadow>
      <cylinderGeometry args={[0.15, 0.15, 0.42, 20]} />
      <meshPhysicalMaterial color="#9fd0f0" roughness={0.1} transmission={0.4} transparent opacity={0.75} />
    </mesh>
    <mesh position={[0, 1.18, 0]}>
      <cylinderGeometry args={[0.152, 0.152, 0.42, 20]} />
      <primitive object={outlineMat(1.5, INK)} attach="material" />
    </mesh>
  </group>
);

export const CoatRack: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <P g={G.cyl(0.18, 0.2, 0.04, 16)} c={WOOD_D} position={[0, 0.02, 0]} />
    <P g={G.cyl(0.025, 0.025, 1.75, 8)} c={WOOD_D} position={[0, 0.9, 0]} />
    {[0, 2.1, 4.2].map((a) => (
      <P key={a} g={G.cap(0.015, 0.14, 6)} c={WOOD_D} o={1.2} position={[Math.cos(a) * 0.08, 1.7, Math.sin(a) * 0.08]} rotation={[Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]} />
    ))}
    <P g={G.cyl(0.11, 0.11, 0.12, 18)} c="#c8a86a" position={[0.1, 1.82, 0]} rotation={[0, 0, -0.2]} />
    <P g={G.cyl(0.18, 0.18, 0.015, 20)} c="#c8a86a" position={[0.09, 1.77, 0]} rotation={[0, 0, -0.2]} />
    <P g={G.cap(0.12, 0.6, 10)} c="#c46a3a" position={[-0.08, 1.3, 0.04]} rotation={[0.08, 0, 0.12]} />
  </group>
);

export const Chair: React.FC<{ p: Vec3; r?: number }> = ({ p, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Box s={[0.5, 0.08, 0.5]} c="#2f6f6a" p={[0, 0.48, 0]} />
    <Box s={[0.5, 0.55, 0.08]} c="#2f6f6a" p={[0, 0.8, -0.22]} />
    <P g={G.cyl(0.03, 0.03, 0.44, 8)} m={stdMat("#888", 0.3, 0.8)} position={[0, 0.24, 0]} />
    {[0, 1.25, 2.5, 3.77, 5.02].map((a) => (
      <Box key={a} s={[0.3, 0.025, 0.04]} m={stdMat("#777", 0.3, 0.8)} p={[Math.cos(a) * 0.14, 0.03, Math.sin(a) * 0.14]} r={[0, -a, 0]} o={1} />
    ))}
  </group>
);

export const PendantLamp: React.FC<{ p: Vec3; on: number }> = ({ p, on }) => (
  <group position={p}>
    <P g={G.cyl(0.004, 0.004, 0.6, 4)} c="#222" o={false} position={[0, 0.3, 0]} />
    <P g={G.dome(0.26, Math.PI / 2.2, 24)} c="#e08a3a" position={[0, 0, 0]} />
    <mesh position={[0, -0.04, 0]}>
      <sphereGeometry args={[0.07, 12, 10]} />
      <meshBasicMaterial color="#fff0c8" toneMapped={false} />
    </mesh>
    <pointLight position={[0, -0.12, 0]} intensity={on} distance={6} decay={1.4} color="#ffc070" />
  </group>
);

export const Blinds: React.FC<{ x0: number; x1: number; yTop: number; n: number; z: number }> = ({ x0, x1, yTop, n, z }) => (
  <group>
    {Array.from({ length: n }, (_, i) => (
      <Box key={i} s={[x1 - x0 + 0.1, 0.012, 0.06]} c="#efe2c4" p={[(x0 + x1) / 2, yTop - i * 0.06, z]} r={[0.6, 0, 0]} o={1} />
    ))}
    <Box s={[x1 - x0 + 0.16, 0.06, 0.08]} c="#c8a870" p={[(x0 + x1) / 2, yTop + 0.05, z]} o={1.4} />
    <P g={G.cyl(0.004, 0.004, 0.9, 4)} c="#e8dcc0" o={false} position={[x1 - 0.1, yTop - n * 0.06 - 0.4, z + 0.04]} />
  </group>
);

export const Shell: React.FC<{ w: number; d: number; h: number; wall: DF; floor: DF; ceil?: string; wain?: DF; wainH?: number; k: string; frep?: [number, number] }> = ({
  w,
  d,
  h,
  wall,
  floor,
  ceil = "#f0d6b0",
  wain,
  wainH = 0.9,
  k,
  frep = [2, 2],
}) => (
  <group>
    <Tex w={w} h={d} px={1024} k={`${k}-fl`} draw={floor} p={[0, 0, 0]} r={[-Math.PI / 2, 0, 0]} rep={frep} />
    <Tex w={w} h={h} px={1024} k={`${k}-bk`} draw={wall} p={[0, h / 2, -d / 2]} />
    <Tex w={d} h={h} px={1024} k={`${k}-l`} draw={wall} p={[-w / 2, h / 2, 0]} r={[0, Math.PI / 2, 0]} />
    <Tex w={d} h={h} px={1024} k={`${k}-r`} draw={wall} p={[w / 2, h / 2, 0]} r={[0, -Math.PI / 2, 0]} />
    {wain && (
      <>
        <Tex w={w} h={wainH} px={1024} k={`${k}-wb`} draw={wain} p={[0, wainH / 2, -d / 2 + 0.02]} />
        <Tex w={d} h={wainH} px={1024} k={`${k}-wl`} draw={wain} p={[-w / 2 + 0.02, wainH / 2, 0]} r={[0, Math.PI / 2, 0]} />
        <Tex w={d} h={wainH} px={1024} k={`${k}-wr`} draw={wain} p={[w / 2 - 0.02, wainH / 2, 0]} r={[0, -Math.PI / 2, 0]} />
      </>
    )}
    <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <primitive object={retroMat({ color: ceil, y0: -d / 2, y1: d / 2, grad: 0.3 })} attach="material" />
    </mesh>
  </group>
);

export const Window3: React.FC<{ p: Vec3; w: number; h: number; view: DF; k: string; r?: number }> = ({ p, w, h, view, k, r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <Tex w={w} h={h} px={1024} k={k} draw={view} basic p={[0, 0, 0.01]} />
    <Box s={[w + 0.2, 0.1, 0.16]} c="#c8a870" p={[0, h / 2 + 0.05, 0.05]} />
    <Box s={[w + 0.2, 0.14, 0.2]} c="#c8a870" p={[0, -h / 2 - 0.05, 0.08]} />
    {[-w / 2 - 0.05, 0, w / 2 + 0.05].map((x) => (
      <Box key={x} s={[0.08, h + 0.1, 0.12]} c="#c8a870" p={[x, 0, 0.05]} />
    ))}
    <Box s={[w, 0.05, 0.1]} c="#c8a870" p={[0, h * 0.12, 0.05]} />
  </group>
);
