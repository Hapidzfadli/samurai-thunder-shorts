/* ================================================================== */
/* Efek "Dimas Genteng" (deterministik per frame, Remotion):           */
/*  AirSembur  : semburan air dari pipa menara (aliran + percik + kabut)*/
/*  Denyut     : sinyal bercahaya menjalar di kabel (+ kabel menyala)  */
/*  Cincin     : gelombang sinyal (wajan) / gelombang suara (toa, mik) */
/*  Asap       : kepulan asap keyboard kepanasan + percik api kecil    */
/*  Bulu       : bulu ayam beterbangan lalu melayang jatuh             */
/*  Percik     : cipratan cairan generik (air / lumpur) berwarna       */
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { getSoftPuffTex } from "../../engine/fx";
import { FPS, rnd } from "../uji-acuan/kit";

const SPH = new THREE.SphereGeometry(1, 10, 8);
const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

/* ---------------------------------------------------------------- semburan air */
const M_AIR = new THREE.MeshStandardMaterial({ color: "#bfe6ff", roughness: 0.03, metalness: 0.15, transparent: true, opacity: 0.6, emissive: "#3a6a8a", emissiveIntensity: 0.3 });
export const AirSembur: React.FC<{ f: number; t0: number; t1: number; from: Vec3; vel: Vec3; lantai?: number; n?: number; seed?: number }> = ({ f, t0, t1, from, vel, lantai = 0.08, n = 420, seed = 3 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const L = 1.35; // umur partikel (dtk)
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const now = (f - t0) / FPS, end = (t1 - t0) / FPS;
    for (let i = 0; i < n; i++) {
      const ph = (i / n) * L;
      const age = ((now + ph) % L + L) % L, born = now - age;
      const ok = born >= 0 && born <= end && now >= 0;
      const jx = (rnd(seed + i) - 0.5) * 0.9, jy = (rnd(seed + i * 2.3) - 0.5) * 0.7, jz = (rnd(seed + i * 4.1) - 0.5) * 0.6;
      const vx = vel[0] + jx, vy = vel[1] + jy, vz = vel[2] * (0.85 + rnd(seed + i * 5.7) * 0.3) + jz;
      let y = from[1] + vy * age - 4.9 * age * age;
      const landed = y < lantai;
      y = Math.max(lantai, y);
      const p = new THREE.Vector3(from[0] + vx * age, y, from[2] + vz * age);
      const v = new THREE.Vector3(vx, vy - 9.8 * age, vz);
      q.setFromUnitVectors(up, v.clone().normalize());
      const r = ok ? (landed ? 0.0 : 0.018 + rnd(seed + i * 7.1) * 0.025) : 0;
      tmp.compose(p, q, new THREE.Vector3(r, r * (1.5 + Math.min(2.5, v.length() * 0.3)), r));
      im.setMatrixAt(i, tmp);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  // inti aliran: tabung parabola meruncing, bergoyang sedikit (air utuh di dekat pipa, pecah jadi butir di ujung)
  const now = (f - t0) / FPS, aktif = now >= 0 && f <= t1;
  const tube = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * 1.05; pts.push(new THREE.Vector3(from[0] + vel[0] * a, Math.max(lantai, from[1] + vel[1] * a - 4.9 * a * a), from[2] + vel[2] * a)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.16, 10, false);
    const pos = g.attributes.position, n0 = pos.count;
    for (let i = 0; i < n0; i++) { const seg = Math.floor(i / 11) / 48; const v = new THREE.Vector3().fromBufferAttribute(pos, i); const c = new THREE.CatmullRomCurve3(pts).getPointAt(Math.min(1, seg)); v.sub(c).multiplyScalar(1 - seg * 0.6).add(c); pos.setXYZ(i, v.x, v.y, v.z); }
    return g;
  }, [from, vel, lantai]);
  const tumbuh = Math.min(1, Math.max(0, now / 0.5));
  tube.setDrawRange(0, Math.floor((tube.index!.count * tumbuh) / 6) * 6);
  return (
    <group>
      <instancedMesh ref={ref} args={[SPH, M_AIR, n]} frustumCulled={false} castShadow />
      {aktif && <mesh geometry={tube} material={M_ALIRAN} position={[Math.sin(f * 0.9) * 0.02, 0, 0]} castShadow />}
    </group>
  );
};
const M_ALIRAN = new THREE.MeshStandardMaterial({ color: "#9fd4f0", roughness: 0.02, metalness: 0.2, transparent: true, opacity: 0.5, emissive: "#2a5a80", emissiveIntensity: 0.2, depthWrite: false });

/* ---------------------------------------------------------------- percik cairan (air / lumpur) */
export const Percik: React.FC<{ f: number; t0: number; at: Vec3; n?: number; power?: number; seed?: number; warna?: string; dur?: number }> = ({ f, t0, at, n = 90, power = 4, seed = 7, warna = "#cfeeff", dur = 1.6 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: warna, roughness: 0.06, transparent: true, opacity: 0.85 }), [warna]);
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const t = (f - t0) / FPS;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * Math.PI * 2, el = 0.6 + rnd(seed + i * 2.7) * 0.8, v = power * (0.45 + rnd(seed + i * 4.1) * 0.8);
      const tt = Math.max(0, t - rnd(seed + i * 9.3) * 0.06);
      const vx = Math.cos(a) * Math.cos(el) * v, vz = Math.sin(a) * Math.cos(el) * v, vy = Math.sin(el) * v;
      let y = at[1] + vy * tt - 4.9 * tt * tt; const landed = y < at[1]; y = Math.max(at[1], y);
      const r = t < 0 || t > dur ? 0 : (0.012 + Math.pow(rnd(seed + i * 6.6), 2) * 0.035) * (landed ? 0.5 : 1);
      tmp.compose(new THREE.Vector3(at[0] + vx * tt, y, at[2] + vz * tt), new THREE.Quaternion(), new THREE.Vector3(r, landed ? r * 0.35 : r * 1.6, r));
      im.setMatrixAt(i, tmp);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[SPH, mat, n]} frustumCulled={false} castShadow />;
};

/* ---------------------------------------------------------------- kepulan (asap / kabut / debu) */
export const Kepulan: React.FC<{ f: number; t0: number; t1: number; at: Vec3; warna?: string; ukuran?: number; naik?: number; laju?: number; seed?: number; opac?: number }> = ({ f, t0, t1, at, warna = "#8a8a90", ukuran = 0.25, naik = 0.6, laju = 6, seed = 1, opac = 0.6 }) => {
  const tex = useMemo(() => getSoftPuffTex(), []);
  if (f < t0 || f > t1 + 60) return null;
  const items: { p: Vec3; s: number; o: number }[] = [];
  const n = Math.floor(((Math.min(f, t1) - t0) / FPS) * laju);
  for (let i = Math.max(0, n - 24); i <= n; i++) {
    const born = t0 + (i / laju) * FPS, age = (f - born) / FPS;
    if (age < 0 || age > 2) continue;
    items.push({ p: [at[0] + (rnd(seed + i) - 0.5) * 0.2 + Math.sin(age * 2 + i) * 0.08 * age, at[1] + age * naik, at[2] + (rnd(seed + i * 3) - 0.5) * 0.2], s: ukuran * (0.6 + age * 1.6), o: opac * (1 - age / 2) * Math.min(1, age * 6) });
  }
  return (
    <group>
      {items.map((it, i) => <sprite key={i} position={it.p} scale={[it.s, it.s, 1]}><spriteMaterial map={tex} color={warna} transparent opacity={it.o} depthWrite={false} /></sprite>)}
    </group>
  );
};

/* ---------------------------------------------------------------- denyut sinyal di kabel */
export const Denyut: React.FC<{ f: number; t0: number; dur: number; pts: THREE.Vector3[]; warna?: string; tebal?: number }> = ({ f, t0, dur, pts, warna = "#5affb0", tebal = 0.03 }) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts), [pts]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 120, tebal, 6, false), [curve, tebal]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0.85, toneMapped: false }), [warna]);
  const t = (f - t0) / dur;
  if (t < -0.05 || t > 1.4) return null;
  const k = Math.max(0, Math.min(1, t));
  // kabel menyala hanya sampai posisi denyut: drawRange per segmen tube
  const idx = geo.index!.count;
  geo.setDrawRange(0, Math.floor((idx * k) / 6) * 6);
  mat.opacity = 0.9 * (t > 1 ? Math.max(0, 1 - (t - 1) / 0.4) : 1);
  const head = curve.getPointAt(k);
  return (
    <group>
      <mesh geometry={geo} material={mat} />
      {t <= 1 && Array.from({ length: 7 }, (_, i) => { const p = curve.getPointAt(Math.max(0, k - i * 0.012)); const s = (0.16 - i * 0.018) * (1 + Math.sin(f * 1.3) * 0.15); return <mesh key={i} position={p} scale={s}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color={i ? warna : "#ffffff"} transparent opacity={1 - i * 0.12} toneMapped={false} /></mesh>; })}
      {t <= 1 && <pointLight position={head} color={warna} intensity={6} distance={5} />}
    </group>
  );
};

/* ---------------------------------------------------------------- cincin gelombang (sinyal / suara) */
export const Cincin: React.FC<{ f: number; t0: number; t1: number; from: Vec3; to: Vec3; warna?: string; jeda?: number; laju?: number; r0?: number; r1?: number }> = ({ f, t0, t1, from, to, warna = "#5ae8ff", jeda = 7, laju = 1, r0 = 0.3, r1 = 2.2 }) => {
  const A = new THREE.Vector3(...from), B = new THREE.Vector3(...to);
  const dir = B.clone().sub(A); const L = dir.length(); dir.normalize();
  const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  if (f < t0 || f > t1 + 60) return null;
  const rings: { p: THREE.Vector3; r: number; o: number }[] = [];
  for (let b = t0; b <= Math.min(f, t1); b += jeda) {
    const age = (f - b) / FPS, d = age * L * 0.9 * laju;
    if (d > L * 1.05) continue;
    const k = d / L;
    rings.push({ p: A.clone().addScaledVector(dir, d), r: r0 + (r1 - r0) * k, o: Math.min(1, age * 8) * (1 - k) });
  }
  return (
    <group>
      {rings.map((r, i) => (
        <mesh key={i} position={r.p} quaternion={qq} scale={r.r}>
          <torusGeometry args={[1, 0.05, 8, 48]} />
          <meshBasicMaterial color={warna} transparent opacity={0.85 * r.o} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- bulu ayam */
const BULU_GEO = new THREE.PlaneGeometry(0.06, 0.16);
export const Bulu: React.FC<{ f: number; t0: number; at: Vec3; n?: number; seed?: number; warna?: string }> = ({ f, t0, at, n = 40, seed = 5, warna = "#f2e6d0" }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: warna, side: THREE.DoubleSide, roughness: 0.9 }), [warna]);
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const t = (f - t0) / FPS;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * 6.28, v = 1.2 + rnd(seed + i * 2) * 2.2;
      const burst = Math.min(t, 0.4);
      const drift = Math.max(0, t - 0.4);
      const x = at[0] + Math.cos(a) * v * burst + Math.sin(t * 3 + i) * 0.3 * drift;
      const z = at[2] + Math.sin(a) * v * burst + Math.cos(t * 2.5 + i) * 0.3 * drift;
      const y = Math.max(0.05, at[1] + (1.5 + rnd(seed + i * 3) * 2) * burst - drift * (0.35 + rnd(seed + i * 4) * 0.25));
      const e = new THREE.Euler(Math.sin(t * 4 + i) * 1.2, i, Math.cos(t * 3 + i) * 1.2);
      const s = t < 0 ? 0 : 1;
      tmp.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(s, s, s));
      im.setMatrixAt(i, tmp);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[BULU_GEO, mat, n]} frustumCulled={false} />;
};
