/* Tokoh 3D (GLB Blender) bergaris tepi + shader kartun, digerakkan lewat sendi (IK 2 tulang untuk lengan).
   Memakai tipe Pose dari ./tokoh (posisi tangan dalam du, ekspresi, alat). */
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useGlbScene } from "../../engine/glbLoader";
import type { Pose } from "./tokoh";

const K = 2.0 / 292.0;
const rad = (d: number) => (d * Math.PI) / 180;

const gradien = (() => {
  let t: THREE.DataTexture | null = null;
  return () => {
    if (!t) { t = new THREE.DataTexture(new Uint8Array([95, 95, 95, 255, 165, 165, 165, 255, 225, 225, 225, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; }
    return t;
  };
})();

export const kartunkan = (src: THREE.Object3D) => {
  const root = src.clone(true);
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const old = m.material as THREE.MeshStandardMaterial;
    if (m.name.endsWith("_garis")) { m.material = new THREE.MeshBasicMaterial({ color: "#1a1210", side: THREE.FrontSide }); }
    else { m.material = new THREE.MeshToonMaterial({ color: old.color, gradientMap: gradien() }); m.castShadow = true; }
  });
  return root;
};

type Nodes = Record<string, THREE.Object3D>;
const NAMA = ["torso", "kepala", "lenganL", "lenganR", "sikuL", "sikuR", "kakiL", "kakiR", "kapak", "lampu", "mataL", "mataR", "pupilL", "pupilR", "kelopakL", "kelopakR", "alisL", "alisR", "mulut_garis", "mulut_miring", "mulut_senyum", "mulut_o", "mulut_gigi"];

const cari = (root: THREE.Object3D): Nodes => {
  const n: Nodes = {};
  for (const k of NAMA) { const o = root.getObjectByName(k); if (o) { n[k] = o; o.userData.base = o.position.clone(); o.userData.baseRot = o.rotation.clone(); } }
  return n;
};

/** IK 2 tulang (dalam du, bidang depan). bahu S -> target T; mengembalikan sudut bahu & siku (rad, putaran z glTF, 0 = lurus ke bawah) */
const ik = (sx: number, sy: number, tx: number, ty: number, sgn: number, a = 26, b = 26): [number, number] => {
  const dx = tx - sx, dy = -(ty - sy);               // y ke atas
  let d = Math.hypot(dx, dy); d = Math.min(a + b - 0.5, Math.max(Math.abs(a - b) + 0.5, d));
  const phi = Math.atan2(dx, -dy);                  // sudut dari arah bawah, CCW positif
  const g = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))));
  let best = phi, bestScore = -1e9;
  for (const s of [-1, 1]) {
    const t1 = phi + s * g, ex = Math.sin(t1) * a, ey = -Math.cos(t1) * a;
    const sc = sgn * ex * 2 - ey * 0.2;               // siku condong keluar & ke bawah
    if (sc > bestScore) { bestScore = sc; best = t1; }
  }
  const ex = Math.sin(best) * a, ey = -Math.cos(best) * a;
  const tf = Math.atan2(dx - ex, -(dy - ey));
  return [best, tf - best];
};

export const terapkan = (n: Nodes, p: Pose) => {
  const set = (k: string, f: (o: THREE.Object3D) => void) => { if (n[k]) f(n[k]); };
  set("torso", (o) => { o.rotation.z = -rad(p.lean); o.position.y = o.userData.base.y - (p.bob ?? 0) * K; });
  set("kepala", (o) => { o.rotation.z = -rad(p.tilt ?? 0); o.rotation.y = -(p.look) * 0.18; });
  for (const [sgn, S, h] of [[-1, "L", p.lHand], [1, "R", p.rHand]] as [number, string, [number, number]][]) {
    const [t1, t2] = ik(sgn * 35, 98, h[0], h[1], sgn);
    set("lengan" + S, (o) => (o.rotation.z = t1)); set("siku" + S, (o) => (o.rotation.z = t2));
    const foot = sgn * (p.spread / 2 + 6), hip = sgn * 12;
    set("kaki" + S, (o) => (o.rotation.z = Math.atan2(foot - hip, 122)));
  }
  const tool = p.tool?.type;
  set("kapak", (o) => { o.visible = tool === "kapak" || tool === "kapakBawah"; o.rotation.z = tool === "kapakBawah" ? Math.PI : -rad(p.tool?.ang ?? 0); });
  set("lampu", (o) => { o.visible = tool === "lampu"; });
  const tutup = Math.max(p.lid, p.blink);
  for (const S of ["L", "R"]) {
    set("kelopak" + S, (o) => { o.position.y = o.userData.base.y - tutup * 8.5 * K; });
    set("pupil" + S, (o) => { o.position.x = o.userData.base.x + p.look * 2.6 * K; });
    const sg = S === "L" ? -1 : 1, br = S === "L" ? p.brow : p.browL ?? p.brow;
    set("alis" + S, (o) => { o.rotation.z = rad(sg * br * 0.9) * -1 * -1; o.position.y = o.userData.base.y + (S === "R" && p.browL !== undefined ? 3 * K : 0); });
  }
  for (const m of ["garis", "miring", "senyum", "o", "gigi"]) set("mulut_" + m, (o) => (o.visible = p.mulut === m));
};

export const Char3D: React.FC<{ tipe: "jerman" | "inggris"; pos: [number, number, number]; yaw: number; pose: Pose; kontak?: boolean }> = ({ tipe, pos, yaw, pose, kontak = true }) => {
  const sc = useGlbScene(`models/tiruan/${tipe}.glb`);
  const { root, nodes } = useMemo(() => { if (!sc) return { root: null as THREE.Object3D | null, nodes: {} as Nodes }; const r = kartunkan(sc); return { root: r, nodes: cari(r) }; }, [sc]);
  useLayoutEffect(() => { if (root) terapkan(nodes, pose); });
  if (!root) return null;
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <primitive object={root} />
      {kontak && <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 24]} /><meshBasicMaterial color="#2a1a1a" transparent opacity={0.3} depthWrite={false} /></mesh>}
    </group>
  );
};
