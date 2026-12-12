/* ================================================================== */
/* DUNIA "GIMANA KALO KENTUT DISIMPAN?" — halaman rumah kampung yang    */
/* sama dengan Biopori (rumah di z=-6,5, jalan di z≈7,6) + teras ubin,  */
/* ladang balon bertali (instanced), awan bau, papan hidup (kanvas).    */
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { blotch, canvasTex, clamp01, lerp, rnd, smooth } from "../uji-acuan/kit";

export const TERAS_Y = 0.15;
const BCOL = ["#ff6b8a", "#5ab0ff", "#ffd24a", "#7ed87a", "#c58aff", "#ff9a4a", "#ff8ad0", "#4ad8c8"];

/* ---------------------------------------------------------------- teras ubin di depan rumah */
export const Teras: React.FC = () => {
  const ubin = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = "#d9c7a8"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#cdb898" : "#e3d3b6"; c.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
    blotch(c, 60, ["#c4ae8c", "#eadcc2"], 3, 14, 4, 0.35);
  }, [5, 2]), []);
  return (
    <group position={[0, 0, -1.4]}>
      <mesh position={[0, TERAS_Y / 2, 0]} castShadow receiveShadow><boxGeometry args={[7.2, TERAS_Y, 1.9]} /><meshStandardMaterial map={ubin} roughness={0.55} /></mesh>
      <mesh position={[0, TERAS_Y / 2, 0.97]} receiveShadow><boxGeometry args={[7.3, TERAS_Y + 0.01, 0.06]} /><meshStandardMaterial color="#a89880" roughness={0.8} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- ladang balon: slot tetap, tampil berurutan */
export type Slot = { p: Vec3; c: number; s: number; ph: number };
/** slot balon: teras dulu (dekat rumah), lalu halaman ke arah jalan. Baris rapi = "dijejerin". */
export const SLOTS: Slot[] = (() => {
  const out: Slot[] = [];
  for (let r = 0; r < 15; r++) {
    const z = -1.9 + r * 0.42;
    for (let k = 0; k < 17; k++) {
      const x = -3.2 + k * 0.4 + (r % 2 ? 0.2 : 0);
      const i = out.length;
      out.push({ p: [x + (rnd(i) - 0.5) * 0.06, (z < -0.45 ? TERAS_Y : 0) + 0.95 + rnd(i + 7) * 0.55, z + (rnd(i + 3) - 0.5) * 0.06], c: i % BCOL.length, s: 0.15 + rnd(i + 9) * 0.03, ph: rnd(i + 11) * 6.28 });
    }
  }
  return out;
})();

/** balon instanced + tali; `shown(i)` 0..1 (skala muncul), `move(i)` → posisi alternatif (dibawa pergi), `wob` goyang */
export const LadangBalon: React.FC<{ f: number; n: number; grow: (i: number) => number; away?: (i: number) => { k: number; to: Vec3 } | null; pop?: { i: number; t: number } }> = ({ f, n, grow, away, pop }) => {
  const balls = useRef<THREE.InstancedMesh>(null);
  const knots = useRef<THREE.InstancedMesh>(null);
  const lines = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SLOTS.length * 6), 3)); return g; }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
    const pos = lines.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < SLOTS.length; i++) {
      const S = SLOTS[i];
      let g = i < n ? grow(i) : 0;
      if (pop && pop.i === i && f >= pop.t) g = 0;
      const sway = Math.sin(f * 0.06 + S.ph) * 0.03, bob = Math.sin(f * 0.05 + S.ph * 1.3) * 0.02;
      let x = S.p[0] + sway, y = S.p[1] + bob, z = S.p[2] + Math.cos(f * 0.05 + S.ph) * 0.02;
      const base: Vec3 = [S.p[0], S.p[2] < -0.45 ? TERAS_Y : 0, S.p[2]];
      let tied = true;
      const a = away?.(i);
      if (a && a.k > 0) { const k = smooth(a.k); x = lerp(x, a.to[0], k); y = lerp(y, a.to[1], k) + Math.sin(k * Math.PI) * 1.2; z = lerp(z, a.to[2], k); tied = false; if (a.k >= 1) g = 0; }
      const r = S.s * smooth(g);
      ps.set(x, y, z); sc.set(r, r * 1.18, r); q.identity();
      m.compose(ps, q, sc); balls.current!.setMatrixAt(i, m);
      ps.set(x, y - r * 1.18, z); sc.setScalar(r * 0.25); m.compose(ps, q, sc); knots.current!.setMatrixAt(i, m);
      col.set(BCOL[S.c]); balls.current!.setColorAt(i, col); knots.current!.setColorAt(i, col);
      if (g > 0.05 && tied) pos.setXYZ(i * 2, x, y - r * 1.2, z), pos.setXYZ(i * 2 + 1, base[0], base[1], base[2]);
      else pos.setXYZ(i * 2, 0, -5, 0), pos.setXYZ(i * 2 + 1, 0, -5, 0);
    }
    balls.current!.instanceMatrix.needsUpdate = true; knots.current!.instanceMatrix.needsUpdate = true;
    if (balls.current!.instanceColor) balls.current!.instanceColor.needsUpdate = true;
    if (knots.current!.instanceColor) knots.current!.instanceColor.needsUpdate = true;
    pos.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={balls} args={[undefined, undefined, SLOTS.length]} castShadow frustumCulled={false}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial roughness={0.22} metalness={0.05} />
      </instancedMesh>
      <instancedMesh ref={knots} args={[undefined, undefined, SLOTS.length]} frustumCulled={false}>
        <coneGeometry args={[1, 1.4, 8]} />
        <meshStandardMaterial roughness={0.4} />
      </instancedMesh>
      <lineSegments geometry={lines} frustumCulled={false}><lineBasicMaterial color="#f4f0e8" transparent opacity={0.85} /></lineSegments>
    </group>
  );
};

/** balon berdesakan keluar jendela/pintu ("kamar nggak muat"): kumpulan bola menggembung di satu bukaan */
export const BalonDesak: React.FC<{ at: Vec3; w: number; h: number; k: number; f: number; seed: number }> = ({ at, w, h, k, f, seed }) => {
  if (k < 0.01) return null;
  const n = 18;
  return (
    <group position={at}>
      {Array.from({ length: n }, (_, i) => {
        const x = (rnd(seed + i) - 0.5) * w, y = (rnd(seed + i + 40) - 0.5) * h, out = smooth(clamp01(k * 1.4 - rnd(seed + i + 80) * 0.4));
        const r = (0.17 + rnd(seed + i + 9) * 0.06) * (0.4 + 0.6 * out) * (1 + 0.04 * Math.sin(f * 0.3 + i));
        return <mesh key={i} position={[x, y, 0.05 + out * (0.15 + rnd(seed + i + 5) * 0.25)]} scale={[r, r * 1.15, r]} castShadow><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color={BCOL[(i + seed) % BCOL.length]} roughness={0.22} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- awan bau: kepulan hijau + garis bau bergelombang */
export const Bau: React.FC<{ f: number; t0: number; at: Vec3; size?: number; life?: number; dir?: Vec3 }> = ({ f, t0, at, size = 1, life = 90, dir = [0, 0.4, 0.6] }) => {
  const t = (f - t0) / life;
  if (t < 0 || t > 1) return null;
  const op = (t < 0.12 ? t / 0.12 : 1) * (t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1);
  return (
    <group position={at}>
      {Array.from({ length: 9 }, (_, i) => {
        const e = smooth(clamp01(t * 1.6 - i * 0.04));
        const p: Vec3 = [dir[0] * e * size + (rnd(i + t0) - 0.5) * 0.9 * size * e, dir[1] * e * size + rnd(i + 5 + t0) * 0.5 * size * e, dir[2] * e * size + (rnd(i + 9 + t0) - 0.5) * 0.7 * size * e];
        const r = (0.16 + 0.3 * e) * size * (0.7 + rnd(i + 3) * 0.6);
        return <mesh key={i} position={p} scale={r}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={i % 3 ? "#9ccf3a" : "#c3e05a"} roughness={1} transparent opacity={0.62 * op} depthWrite={false} /></mesh>;
      })}
      {[0, 1, 2].map((k) => (
        <mesh key={`l${k}`} position={[(k - 1) * 0.28 * size, (0.5 + 0.6 * t) * size, 0.1]} rotation={[0, 0, Math.sin(f * 0.25 + k) * 0.25]} scale={size}>
          <torusGeometry args={[0.09, 0.016, 6, 16, Math.PI * 1.4]} />
          <meshBasicMaterial color="#5a7a1a" transparent opacity={0.8 * op} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- papan hidup: kanvas digambar ulang tiap frame */
export const PapanHidup: React.FC<{ position: Vec3; rotY?: number; w: number; h: number; legs?: number; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; show?: number; float?: boolean }> = ({ position, rotY = 0, w, h, legs = 1.0, draw, show = 1, float = false }) => {
  const W = 1024, H = Math.round((1024 * h) / w);
  const { cv, tex } = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return { cv, tex };
  }, [H]);
  if (show < 0.01) return null;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, W, H); draw(c, W, H); tex.needsUpdate = true;
  const s = 0.6 + 0.4 * smooth(show);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={[s, s, s]}>
      {!float && [-1, 1].map((k) => <mesh key={k} position={[k * (w / 2 - 0.1), legs / 2, -0.04]} castShadow><boxGeometry args={[0.08, legs, 0.06]} /><meshStandardMaterial color="#7a5632" roughness={0.9} /></mesh>)}
      <mesh position={[0, legs + h / 2 - 0.05, 0]} castShadow>
        <boxGeometry args={[w, h, 0.05]} />
        <meshStandardMaterial attach="material-0" color="#7a5632" /><meshStandardMaterial attach="material-1" color="#7a5632" />
        <meshStandardMaterial attach="material-2" color="#7a5632" /><meshStandardMaterial attach="material-3" color="#7a5632" />
        <meshBasicMaterial attach="material-4" map={tex} toneMapped={false} /><meshStandardMaterial attach="material-5" color="#7a5632" />
      </mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- pita garis "DISITA" antar tiang */
export const PitaSita: React.FC<{ pts: Vec3[]; k: number; f: number }> = ({ pts, k, f }) => {
  const tex = useMemo(() => canvasTex(512, 64, (c) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#1c1b22" : "#ffd21a"; c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 64, 0); c.lineTo(i * 64 + 32, 64); c.lineTo(i * 64 - 32, 64); c.fill(); }
    c.fillStyle = "#ffd21a"; c.fillRect(120, 8, 272, 48); c.fillStyle = "#c0392b"; c.font = "800 40px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DISITA RT", 256, 34);
  }), []);
  if (k < 0.01) return null;
  return (
    <group>
      {pts.map((p, i) => <mesh key={`t${i}`} position={[p[0], 0.55, p[2]]} castShadow><cylinderGeometry args={[0.03, 0.035, 1.1, 8]} /><meshStandardMaterial color="#e86a1a" roughness={0.6} /></mesh>)}
      {pts.slice(1).map((b, i) => {
        const a = pts[i], len = Math.hypot(b[0] - a[0], b[2] - a[2]) * smooth(clamp01(k * pts.length - i)), ang = Math.atan2(b[2] - a[2], b[0] - a[0]);
        if (len < 0.01) return null;
        const t = tex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(len / 1.4)), 1);
        return <mesh key={i} position={[a[0] + Math.cos(ang) * len / 2, 0.95 + Math.sin(f * 0.1 + i) * 0.01, a[2] + Math.sin(ang) * len / 2]} rotation={[0, -ang, 0]}><planeGeometry args={[len, 0.14]} /><meshBasicMaterial map={t} side={THREE.DoubleSide} toneMapped={false} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- mobil lab sederhana (kotak ber-bevel) */
export const MobilLab: React.FC<{ position: Vec3; rotY?: number }> = ({ position, rotY = 0 }) => {
  const sisi = useMemo(() => canvasTex(1024, 384, (c) => {
    c.fillStyle = "#f4f4f0"; c.fillRect(0, 0, 1024, 384); c.fillStyle = "#2f6db5"; c.fillRect(0, 260, 1024, 40);
    c.fillStyle = "#2f6db5"; c.font = "800 118px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("LAB USUS", 512, 120);
    c.fillStyle = "#5a5a5a"; c.font = "700 54px PoppinsXB, Arial Black, sans-serif"; c.fillText("riset gas pencernaan", 512, 215);
  }), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.95, 0]} castShadow receiveShadow><boxGeometry args={[3.2, 1.5, 1.6]} /><meshStandardMaterial color="#f4f4f0" roughness={0.45} /></mesh>
      <mesh position={[0, 0.95, 0.805]}><planeGeometry args={[3.1, 1.16]} /><meshStandardMaterial map={sisi} roughness={0.5} /></mesh>
      <mesh position={[1.85, 0.75, 0]} castShadow><boxGeometry args={[0.6, 1.1, 1.55]} /><meshStandardMaterial color="#e8e8e4" roughness={0.45} /></mesh>
      <mesh position={[2.16, 0.95, 0]}><boxGeometry args={[0.02, 0.5, 1.3]} /><meshStandardMaterial color="#2a3440" roughness={0.1} metalness={0.4} /></mesh>
      {[[-1.1, 0.8], [1.5, 0.8], [-1.1, -0.8], [1.5, -0.8]].map(([x, z], i) => <mesh key={i} position={[x, 0.3, z]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.2, 18]} /><meshStandardMaterial color="#1c1b22" roughness={0.8} /></mesh>)}
    </group>
  );
};
export { lerp };
