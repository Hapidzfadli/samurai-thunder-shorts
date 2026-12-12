/* ================================================================== */
/* DUNIA "LELE PENJAGA SUMUR" — satu kampung memanjang ke arah -Z:     */
/* sumur Mbah Sumi (0,0,0) → sumur warga → sumur ditutup → rumah Raka  */
/* di ujung kampung (sumur (0,-40), kakus 4 m → 10 m).                 */
/* Tanah = ShapeGeometry berlubang agar lubang sumur benar-benar dalam; */
/* petak tanah Raka bisa tembus pandang (x-ray) untuk penampang rembesan. */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { blotch, canvasTex, clamp01, lerp, rnd, smooth } from "../uji-acuan/kit";

export { LangitBiru, Awan, Papan } from "../pawang-hujan/dunia";
export const KIT = "models/kit/";
const col = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k));

/* ---------------------------------------------------------------- tata letak bersama */
export const WATER_Y = -0.45; // muka air di dalam sumur
export const SHAFT_R = 0.56;
export const SUMUR_MBAH: Vec3 = [0, 0, 0];
export const SUMUR_WARGA: Vec3 = [-7, 0, -12];
export const SUMUR_TUTUP: Vec3 = [7, 0, -20];
export const SUMUR_RAKA: Vec3 = [0, 0, -40];
export const XRAY = { x0: -6, x1: 14, z0: -46, z1: -34 }; // petak tanah Raka
const HOLES: Vec3[] = [SUMUR_MBAH, SUMUR_WARGA, SUMUR_TUTUP];

/* ---------------------------------------------------------------- tanah berlubang + petak Raka (opacity untuk x-ray) */
const circlePath = (x: number, z: number, r: number) => { const p = new THREE.Path(); p.absarc(x, -z, r, 0, Math.PI * 2, true); return p; };
export const Tanah: React.FC<{ xray: number; night: number }> = ({ xray, night }) => {
  const grass = useMemo(() => canvasTex(512, 512, (c) => { c.fillStyle = "#a3b65c"; c.fillRect(0, 0, 512, 512); blotch(c, 220, ["#8fa84c", "#b5c46a", "#97ad52", "#c2cc78"], 8, 40, 3, 0.4); }, [1 / 4.6, 1 / 4.6]), []);
  const dirt = useMemo(() => canvasTex(512, 512, (c) => { c.fillStyle = "#cdaa78"; c.fillRect(0, 0, 512, 512); blotch(c, 160, ["#bd9866", "#dcbb8c", "#b08a5a"], 6, 28, 5, 0.4); blotch(c, 140, ["#8c7a5a", "#e2c79c"], 2, 6, 7, 0.6); }, [1 / 5, 1 / 5]), []);
  const geoMain = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-210, -150); s.lineTo(210, -150); s.lineTo(210, 260); s.lineTo(-210, 260); s.closePath();
    HOLES.forEach((h) => s.holes.push(circlePath(h[0], h[2], SHAFT_R)));
    const r = new THREE.Path(); r.moveTo(XRAY.x0, -XRAY.z1); r.lineTo(XRAY.x0, -XRAY.z0); r.lineTo(XRAY.x1, -XRAY.z0); r.lineTo(XRAY.x1, -XRAY.z1); r.closePath(); s.holes.push(r);
    return new THREE.ShapeGeometry(s, 48);
  }, []);
  const geoLane = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-3.2, -12); s.lineTo(3.2, -12); s.lineTo(3.2, 33.9); s.lineTo(-3.2, 33.9); s.closePath();
    s.holes.push(circlePath(SUMUR_MBAH[0], SUMUR_MBAH[2], SHAFT_R + 0.02));
    return new THREE.ShapeGeometry(s, 48);
  }, []);
  const geoPatch = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(XRAY.x0, -XRAY.z1); s.lineTo(XRAY.x1, -XRAY.z1); s.lineTo(XRAY.x1, -XRAY.z0); s.lineTo(XRAY.x0, -XRAY.z0); s.closePath();
    s.holes.push(circlePath(SUMUR_RAKA[0], SUMUR_RAKA[2], SHAFT_R));
    return new THREE.ShapeGeometry(s, 48);
  }, []);
  const tint = col("#ffffff", "#5a6a8a", night * 0.6);
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={geoMain} receiveShadow><meshStandardMaterial map={grass} color={tint} roughness={0.95} /></mesh>
      <mesh geometry={geoLane} position={[0, 0, 0.012]} receiveShadow><meshStandardMaterial map={dirt} color={tint} roughness={0.92} /></mesh>
      <mesh geometry={geoPatch} position={[0, 0, 0.004]} receiveShadow>
        <meshStandardMaterial map={dirt} color={tint} roughness={0.92} transparent={xray > 0.01} opacity={1 - xray * 0.82} depthWrite={xray < 0.5} />
      </mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- sumur bata + kerekan + timba */
const useBata = () => useMemo(() => canvasTex(512, 256, (c) => {
  c.fillStyle = "#8a8478"; c.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 8; r++) for (let k = 0; k < 9; k++) {
    const x = k * 64 - (r % 2) * 32, y = r * 32;
    c.fillStyle = ["#a65a3c", "#b8694a", "#9a4f36", "#c07a52"][(r * 7 + k * 3) % 4];
    c.fillRect(x + 3, y + 3, 58, 26);
  }
  blotch(c, 80, ["#5a6a3a", "#7a7a5a", "#3a4a2a"], 3, 14, 11, 0.25);
}, [3, 1]), []);

export const Sumur: React.FC<{ position: Vec3; water?: string; murk?: number; timba?: number; lid?: number; kerekan?: boolean; xray?: number }> = ({ position, water = "#6ab4b0", murk = 0, timba = 1.75, lid = 0, kerekan = true, xray = 0 }) => {
  const bata = useBata();
  const inner = useMemo(() => canvasTex(256, 256, (c) => { c.fillStyle = "#3a3a34"; c.fillRect(0, 0, 256, 256); blotch(c, 90, ["#2a2e26", "#4a4a3a", "#2e3a2a"], 4, 20, 21, 0.5); }, [3, 4]), []);
  const wcol = col(water, "#6a4a26", murk);
  return (
    <group position={position}>
      {/* bibir sumur */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow><cylinderGeometry args={[0.8, 0.84, 0.8, 28, 1, true]} /><meshStandardMaterial map={bata} roughness={0.9} /></mesh>
      <mesh position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><ringGeometry args={[SHAFT_R, 0.84, 32]} /><meshStandardMaterial color="#8c8a80" roughness={0.85} /></mesh>
      <mesh position={[0, 0.4 - 0.001, 0]}><cylinderGeometry args={[SHAFT_R, SHAFT_R, 0.8, 28, 1, true]} /><meshStandardMaterial map={inner} side={THREE.BackSide} roughness={1} /></mesh>
      {/* lubang di bawah tanah */}
      <mesh position={[0, -3, 0]}><cylinderGeometry args={[SHAFT_R, SHAFT_R, 6, 28, 1, true]} /><meshStandardMaterial map={inner} side={THREE.BackSide} roughness={1} transparent={xray > 0.01} opacity={1 - xray * 0.75} depthWrite={xray < 0.5} /></mesh>
      {xray > 0.01 && <mesh position={[0, -3, 0]}><cylinderGeometry args={[SHAFT_R + 0.06, SHAFT_R + 0.06, 6, 28, 1, true]} /><meshStandardMaterial map={bata} transparent opacity={xray * 0.35} depthWrite={false} /></mesh>}
      {/* air: muka + kolom (tembus agar lele samar terlihat) */}
      <mesh position={[0, WATER_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[SHAFT_R, 28]} /><meshStandardMaterial color={wcol} emissive={wcol} emissiveIntensity={0.5 - murk * 0.3} transparent opacity={0.38 + murk * 0.5} roughness={0.05} metalness={0.1} depthWrite={false} /></mesh>
      <pointLight position={[0, 0.5, 0]} color="#fff2d8" intensity={1.6} distance={2.6} decay={2} />
      <mesh position={[0, WATER_Y - 2.42, 0]}><cylinderGeometry args={[SHAFT_R - 0.01, SHAFT_R - 0.01, 4.8, 28, 1, false]} /><meshStandardMaterial color={wcol} transparent opacity={0.18 + murk * 0.5 + xray * 0.1} roughness={0.2} depthWrite={false} /></mesh>
      {/* tutup papan (sumur disegel) */}
      {lid > 0.01 && (
        <group position={[0, 0.86 + (1 - lid) * 1.2, 0]}>
          {[-0.5, -0.17, 0.17, 0.5].map((x, i) => <mesh key={i} position={[x, 0.02 * i, 0]} castShadow><boxGeometry args={[0.3, 0.05, 1.8]} /><meshStandardMaterial color={["#7a5632", "#8a6440", "#6a4a2a", "#806040"][i]} roughness={0.9} /></mesh>)}
          {[-1, 1].map((s) => <mesh key={s} position={[0, 0.1, 0]} rotation={[0, s * 0.7, 0]} castShadow><boxGeometry args={[0.14, 0.05, 2.1]} /><meshStandardMaterial color="#c0392b" roughness={0.6} /></mesh>)}
        </group>
      )}
      {kerekan && (
        <group>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.82, 1.25, 0]} castShadow><boxGeometry args={[0.1, 2.5, 0.1]} /><meshStandardMaterial color="#6a4a2a" roughness={0.9} /></mesh>)}
          <mesh position={[0, 2.45, 0]} castShadow><boxGeometry args={[1.84, 0.1, 0.1]} /><meshStandardMaterial color="#6a4a2a" roughness={0.9} /></mesh>
          <mesh position={[0, 2.28, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.13, 0.06, 16]} /><meshStandardMaterial color="#5a4030" roughness={0.7} /></mesh>
          {/* tali + timba (saat diam: timba diletakkan di bibir sumur) */}
          {timba < 1.7 && <mesh position={[0.13, (2.28 + timba + 0.3) / 2, 0]}><cylinderGeometry args={[0.012, 0.012, Math.max(0.05, 2.28 - timba - 0.3), 5]} /><meshStandardMaterial color="#c8b48a" /></mesh>}
          <group position={timba < 1.7 ? [0.13, timba, 0] : [0.74, 0.95, -0.3]}>
            <mesh castShadow><cylinderGeometry args={[0.16, 0.12, 0.26, 14, 1, true]} /><meshStandardMaterial color="#4a7ab0" roughness={0.5} side={THREE.DoubleSide} /></mesh>
            <mesh position={[0, -0.12, 0]}><cylinderGeometry args={[0.12, 0.12, 0.02, 14]} /><meshStandardMaterial color="#3a6a9a" /></mesh>
            <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.15, 0.008, 5, 16, Math.PI]} /><meshStandardMaterial color="#888" metalness={0.6} /></mesh>
          </group>
        </group>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- lele stylized (±0,6 m × scale): kepala lebar pipih, badan memanjang meruncing, 4 kumis, sirip panjang, ekor bergoyang */
export const Lele: React.FC<{ position: Vec3; heading?: number; f: number; scale?: number; lemas?: number; seed?: number; tint?: string; tilt?: number }> = ({ position, heading = 0, f, scale = 1, lemas = 0, seed = 0, tint = "#57503f", tilt = 0 }) => {
  const speed = lerp(0.45, 0.08, lemas);
  const wag = Math.sin(f * speed + seed * 2.1) * lerp(0.5, 0.08, lemas);
  const top = col(tint, "#9a9080", lemas * 0.6).getStyle();
  const belly = col("#d8ccb0", "#e8e0d0", lemas).getStyle();
  const M = (c: string) => <meshStandardMaterial color={c} roughness={0.3} metalness={0.1} />;
  return (
    <group position={position} rotation={[0, heading, 0]} scale={scale}>
      <group rotation={[0, 0, lemas * 2.6 + tilt]}>
        {/* badan depan (capsule pipih) */}
        <group rotation={[0, wag * 0.15, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 1, 0.82]} castShadow><capsuleGeometry args={[0.068, 0.22, 6, 14]} />{M(top)}</mesh>
          <mesh position={[0, -0.03, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 1, 0.5]}><capsuleGeometry args={[0.06, 0.2, 4, 12]} />{M(belly)}</mesh>
          <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.5, 1, 0.3]}><capsuleGeometry args={[0.06, 0.24, 4, 10]} />{M(col(tint, "#1a1812", 0.6).getStyle())}</mesh>
          {/* kepala lebar pipih menyatu dengan badan */}
          <mesh position={[0, 0.0, 0.17]} scale={[0.088, 0.05, 0.09]} castShadow><sphereGeometry args={[1, 16, 12]} />{M(top)}</mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.05, 0.024, 0.22]} scale={0.012}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#f2e8c8" /></mesh>)}
          {[-1, 1].map((s) => <mesh key={`p${s}`} position={[s * 0.054, 0.028, 0.226]} scale={0.006}><sphereGeometry args={[1, 6, 5]} /><meshBasicMaterial color="#111" /></mesh>)}
          {/* kumis: 2 panjang atas, 2 pendek bawah */}
          {[[-1, 0.15, 0.2], [1, 0.15, 0.2], [-1, -0.25, 0.12], [1, -0.25, 0.12]].map(([s, a, L], i) => (
            <group key={i} position={[s * 0.045, 0.0 + a * 0.06, 0.255]} rotation={[0, s * (0.8 + Math.sin(f * 0.18 + i) * 0.12), 0]}>
              <mesh position={[0, 0, L / 2]} rotation={[Math.PI / 2 + a, 0, 0]}><cylinderGeometry args={[0.0045, 0.002, L, 4]} /><meshStandardMaterial color="#1e1a16" /></mesh>
            </group>
          ))}
          {/* sirip dada */}
          {[-1, 1].map((s) => <mesh key={`f${s}`} position={[s * 0.07, -0.015, 0.12]} rotation={[-Math.PI / 2, 0, s * (0.5 + Math.sin(f * 0.3 + s) * 0.2)]}><circleGeometry args={[0.035, 8]} /><meshStandardMaterial color={top} side={THREE.DoubleSide} /></mesh>)}
          {/* sirip punggung panjang */}
          <mesh position={[0, 0.048, -0.04]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.32, 0.03]} /><meshStandardMaterial color={top} side={THREE.DoubleSide} /></mesh>
        </group>
        {/* ekor meruncing + sirip ekor */}
        <group position={[0, 0, -0.16]} rotation={[0, wag, 0]}>
          <mesh position={[0, 0, -0.08]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.75, 1, 1]} castShadow><coneGeometry args={[0.048, 0.18, 10]} />{M(top)}</mesh>
          <mesh position={[0, 0, -0.2]} rotation={[0, Math.PI / 2, 0]} scale={[1.2, 0.9, 1]}><circleGeometry args={[0.055, 12]} /><meshStandardMaterial color={top} side={THREE.DoubleSide} roughness={0.4} /></mesh>
        </group>
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- jentik nyamuk: koma kecil menggeliat dekat permukaan */
export const Jentik: React.FC<{ center: Vec3; f: number; n?: number; eaten?: number; r?: number }> = ({ center, f, n = 14, eaten = 0, r = 0.42 }) => (
  <group position={center}>
    {Array.from({ length: n }, (_, i) => {
      if (rnd(i * 3.3) < eaten) return null;
      const a = rnd(i) * Math.PI * 2 + f * 0.01, d = Math.sqrt(rnd(i * 7)) * r;
      return (
        <group key={i} position={[Math.cos(a) * d, -0.04 - rnd(i * 5) * 0.08 + Math.sin(f * 0.3 + i) * 0.02, Math.sin(a) * d]} rotation={[0.4 + Math.sin(f * 0.5 + i * 2) * 0.5, a, 0]}>
          <mesh scale={[0.014, 0.06, 0.014]}><sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#2a2a22" /></mesh>
          <mesh position={[0, 0.05, 0]} scale={0.022}><sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#1a1a14" /></mesh>
        </group>
      );
    })}
  </group>
);

/* ---------------------------------------------------------------- cipratan air (cincin + tetes) */
export const Percik: React.FC<{ f: number; t0: number; at: Vec3; size?: number; color?: string }> = ({ f, t0, at, size = 1, color = "#d8eef2" }) => {
  const t = (f - t0) / 30;
  if (t < 0 || t > 1.2) return null;
  return (
    <group position={at}>
      {[0, 0.25].map((d, k) => {
        const tt = t - d; if (tt < 0) return null;
        const r = (0.05 + tt * 0.5) * size;
        return <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} scale={[r, r, 1]}><ringGeometry args={[0.8, 1, 32]} /><meshBasicMaterial color={color} transparent opacity={0.8 * (1 - tt / 1.0)} depthWrite={false} /></mesh>;
      })}
      {Array.from({ length: 10 }, (_, i) => {
        const a = rnd(i + t0) * Math.PI * 2, v = (0.6 + rnd(i * 3 + t0) * 0.8) * size, tt = Math.min(t, 0.5);
        const y = v * 2.2 * tt - 4.9 * tt * tt;
        if (y < 0 || t > 0.5) return null;
        return <mesh key={`d${i}`} position={[Math.cos(a) * v * tt * 0.5, y, Math.sin(a) * v * tt * 0.5]} scale={0.018 * size}><sphereGeometry args={[1, 6, 5]} /><meshBasicMaterial color={color} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- butiran dedak yang ditabur */
export const Dedak: React.FC<{ f: number; t0: number; t1: number; from: Vec3; to: Vec3 }> = ({ f, t0, t1, from, to }) => {
  if (f < t0 || f > t1 + 40) return null;
  return (
    <group>
      {Array.from({ length: 28 }, (_, i) => {
        const st = t0 + rnd(i) * Math.max(1, t1 - t0), u = (f - st) / 30;
        if (u < 0 || u > 0.9) return null;
        const k = u / 0.9;
        const x = lerp(from[0], to[0], k) + (rnd(i * 3) - 0.5) * 0.35 * k, z = lerp(from[2], to[2], k) + (rnd(i * 5) - 0.5) * 0.35 * k;
        const y = from[1] + (to[1] - from[1]) * k * k + 0.25 * Math.sin(k * Math.PI);
        return <mesh key={i} position={[x, y, z]} scale={0.016}><sphereGeometry args={[1, 5, 4]} /><meshStandardMaterial color="#c8a466" roughness={1} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- kakus bilik bambu + lubang tinja (terlihat saat x-ray) */
export const Kakus: React.FC<{ position: Vec3; xray?: number; f: number; door?: number }> = ({ position, xray = 0, f, door = 0 }) => {
  const bambu = useMemo(() => canvasTex(256, 256, (c) => {
    for (let i = 0; i < 16; i++) { c.fillStyle = ["#c8a868", "#b8984e", "#d6b87a"][i % 3]; c.fillRect(i * 16, 0, 16, 256); c.fillStyle = "#8a6a34"; c.fillRect(i * 16, 0, 2, 256); }
    for (let r = 0; r < 4; r++) { c.fillStyle = "#9a7a40"; c.fillRect(0, 30 + r * 64, 256, 5); }
  }, [1, 1]), []);
  return (
    <group position={position}>
      {[[0, 0.95, -0.55, 1.2, 1.9, 0.05], [-0.6, 0.95, 0, 0.05, 1.9, 1.1], [0.6, 0.95, 0, 0.05, 1.9, 1.1]].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial map={bambu} roughness={0.9} /></mesh>
      ))}
      {/* pintu (berayun saat adik bolak-balik) */}
      <group position={[-0.58, 0, 0.55]} rotation={[0, -door * 1.3, 0]}>
        <mesh position={[0.56, 0.9, 0]} castShadow><boxGeometry args={[1.12, 1.8, 0.04]} /><meshStandardMaterial map={bambu} color="#e8d8b0" roughness={0.9} /></mesh>
      </group>
      <mesh position={[0, 2.02, -0.05]} rotation={[0.22, 0, 0]} castShadow><boxGeometry args={[1.5, 0.04, 1.5]} /><meshStandardMaterial color="#9aa2a8" metalness={0.5} roughness={0.5} /></mesh>
      {/* lubang di bawah tanah */}
      {xray > 0.01 && (
        <group>
          <mesh position={[0, -1.3, 0]}><cylinderGeometry args={[0.55, 0.5, 2.6, 20]} /><meshStandardMaterial color="#4a3418" transparent opacity={xray * 0.9} roughness={0.6} depthWrite={false} /></mesh>
          {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[(rnd(i) - 0.5) * 0.6, -0.3 - ((f * 0.01 + i * 0.4) % 2.2), (rnd(i * 3) - 0.5) * 0.6]} scale={0.04}><sphereGeometry args={[1, 6, 5]} /><meshBasicMaterial color="#8a6a3a" transparent opacity={xray} /></mesh>)}
        </group>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- penampang tanah (x-ray): dinding tanah berlapis, air tanah, rembesan tinja */
export const Penampang: React.FC<{ xray: number; plume: number; f: number; pitX: number }> = ({ xray, plume, f, pitX }) => {
  const soil = useMemo(() => canvasTex(512, 512, (c) => {
    const L = ["#a07a4a", "#8a6438", "#7a5a34", "#6a4c2c", "#5a6a7a"];
    L.forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * 102, 512, 104); });
    blotch(c, 160, ["#6a4a2a", "#b08a5a", "#5a3a20"], 3, 12, 31, 0.4);
  }, [2, 1]), []);
  if (xray <= 0.01) return null;
  const { x0, x1, z0, z1 } = XRAY, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  return (
    <group>
      <mesh position={[cx, -3.5, cz]}><boxGeometry args={[W - 0.02, 7, D - 0.02]} /><meshStandardMaterial map={soil} side={THREE.BackSide} transparent opacity={xray} roughness={1} /></mesh>
      {/* air tanah */}
      <mesh position={[cx, -5.2, cz]}><boxGeometry args={[W - 0.1, 2.2, D - 0.1]} /><meshStandardMaterial color="#5a8ab0" transparent opacity={xray * 0.35} depthWrite={false} roughness={0.2} /></mesh>
      {/* rembesan: gumpalan cokelat mengalir dari lubang kakus menuju sumur */}
      {plume > 0.01 && Array.from({ length: 34 }, (_, i) => {
        const k = clamp01(plume * 1.25 - rnd(i) * 0.25), u = (rnd(i * 3) * 0.85 + k * 0.15) * k;
        const x = lerp(pitX, SUMUR_RAKA[0] + 0.3, u), y = lerp(-2.4, -3.4, u) + (rnd(i * 5) - 0.5) * 1.1 + Math.sin(f * 0.03 + i) * 0.06;
        const z = SUMUR_RAKA[2] + (rnd(i * 7) - 0.5) * 1.6 * (0.4 + u);
        return k > 0 ? <mesh key={i} position={[x, y, z]} scale={(0.18 + rnd(i * 11) * 0.22) * (0.5 + 0.5 * k)}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#6a4a1c" transparent opacity={0.55 * xray * k} depthWrite={false} roughness={0.5} /></mesh> : null;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- meteran pita kuning di tanah dengan label */
export const Meteran: React.FC<{ from: Vec3; len: number; shown: number; label: string; color?: string; cam: Vec3; y?: number; labelScale?: number }> = ({ from, len, shown, label, color = "#f2c230", cam, y = 0.06, labelScale = 1 }) => {
  const tex = useMemo(() => canvasTex(512, 200, (c) => {
    c.fillStyle = "#1c1b22"; c.beginPath(); c.roundRect(6, 6, 500, 188, 40); c.fill();
    c.fillStyle = color; c.font = "800 120px PoppinsXB, Arial Black, sans-serif"; const fs = Math.min(120, (120 * 450) / Math.max(1, c.measureText(label).width)); c.font = `800 ${fs}px PoppinsXB, Arial Black, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, 256, 104);
  }), [label, color]);
  if (shown <= 0.01) return null;
  const L = len * shown, mx = from[0] + L / 2;
  const ry = Math.atan2(cam[0] - mx, cam[2] - from[2]);
  return (
    <group>
      <mesh position={[from[0] + L / 2, y, from[2]]}><boxGeometry args={[L, 0.02, 0.12]} /><meshStandardMaterial color={color} roughness={0.5} emissive={color} emissiveIntensity={0.25} /></mesh>
      {Array.from({ length: Math.floor(L) + 1 }, (_, i) => <mesh key={i} position={[from[0] + i, y + 0.012, from[2]]}><boxGeometry args={[0.03, 0.02, 0.14]} /><meshBasicMaterial color="#1c1b22" /></mesh>)}
      <mesh position={[mx, y + 0.9 * labelScale + (1 - smooth(shown * 3)) * 0.3, from[2]]} rotation={[0, ry, 0]} scale={smooth(shown * 3) * labelScale}><planeGeometry args={[1.5, 0.58]} /><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- tungku + wajan berisi lele goreng */
export const Tungku: React.FC<{ position: Vec3; f: number; fry: number }> = ({ position, f, fry }) => (
  <group position={position}>
    {[[-0.25, 0], [0.25, 0], [0, -0.25]].map(([x, z], i) => <mesh key={i} position={[x, 0.18, z]} castShadow><boxGeometry args={[0.18, 0.36, 0.18]} /><meshStandardMaterial color="#9a5a3c" roughness={0.95} /></mesh>)}
    <mesh position={[0, 0.06, 0.05]} scale={[0.22, 0.12 + Math.sin(f * 0.6) * 0.03, 0.22]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#ff9a3a" transparent opacity={0.85} /></mesh>
    <mesh position={[0, 0.5, 0]} rotation={[Math.PI, 0, 0]}><sphereGeometry args={[0.36, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.6]} /><meshStandardMaterial color="#2a2a2e" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.27, 24]} /><meshStandardMaterial color="#c88a2a" roughness={0.1} metalness={0.3} /></mesh>
    {[0, 1, 2].map((i) => <Lele key={i} position={[-0.1 + i * 0.1, 0.46, (i - 1) * 0.05]} heading={0.5 + i * 0.9} f={0} scale={0.6} lemas={0} tilt={0} tint={col("#4a4238", "#b0702a", fry).getStyle()} seed={i} />)}
    {fry > 0.05 && Array.from({ length: 8 }, (_, i) => { const t = (f * 0.03 + i / 8) % 1; return <mesh key={i} position={[(rnd(i) - 0.5) * 0.3 + Math.sin(t * 6 + i) * 0.06, 0.6 + t * 1.2, (rnd(i * 3) - 0.5) * 0.3]} scale={0.05 + t * 0.12}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#e8e4dc" transparent opacity={(1 - t) * 0.5 * fry} depthWrite={false} /></mesh>; })}
  </group>
);

/* ---------------------------------------------------------------- ember Mbah: 3 lele di atas, kendi air minum di bawah (tembus saat dibuka) */
export const EmberMbah: React.FC<{ position: Vec3; f: number; lele: number; reveal?: number }> = ({ position, f, lele, reveal = 0 }) => (
  <group position={position}>
    <mesh position={[0, 0.22, 0]} castShadow><cylinderGeometry args={[0.32, 0.25, 0.44, 22, 1, true]} /><meshStandardMaterial color="#d0d4d8" metalness={0.55} roughness={0.35} side={THREE.DoubleSide} transparent={reveal > 0.01} opacity={1 - reveal * 0.8} depthWrite={reveal < 0.5} /></mesh>
    <mesh position={[0, 0.01, 0]}><cylinderGeometry args={[0.25, 0.25, 0.02, 22]} /><meshStandardMaterial color="#b0b4b8" metalness={0.5} /></mesh>
    <mesh position={[0, 0.46, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.32, 0.012, 6, 28, Math.PI]} /><meshStandardMaterial color="#888" metalness={0.6} /></mesh>
    {/* kendi tanah liat berisi air minum */}
    <group position={[0, 0.02, 0]}>
      <mesh position={[0, 0.14, 0]} scale={[0.17, 0.14, 0.17]}><sphereGeometry args={[1, 18, 14]} /><meshStandardMaterial color="#b0603a" roughness={0.7} /></mesh>
      <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.05, 0.07, 0.1, 12]} /><meshStandardMaterial color="#a0542e" roughness={0.7} /></mesh>
      {reveal > 0.3 && <mesh position={[0, 0.36, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.045, 12]} /><meshStandardMaterial color="#9ad4ee" emissive="#5ab4de" emissiveIntensity={reveal * 0.6} /></mesh>}
    </group>
    {/* air ember + lele */}
    <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.3, 22]} /><meshStandardMaterial color="#7ab0c0" transparent opacity={0.22} roughness={0.05} depthWrite={false} /></mesh>
    {Array.from({ length: 3 }, (_, i) => (i < lele ? <Lele key={i} position={[Math.cos(i * 2.1 + f * 0.02) * 0.1, 0.4, Math.sin(i * 2.1 + f * 0.02) * 0.1]} heading={i * 2.1 + f * 0.02 + Math.PI / 2} f={f} scale={0.55} seed={i} /> : null))}
  </group>
);

/* ---------------------------------------------------------------- pelita (lampu minyak) + cahaya titik hangat */
export const Pelita: React.FC<{ position: Vec3; f: number; on: number }> = ({ position, f, on }) => {
  if (on <= 0.01) return null;
  const flick = 1 + Math.sin(f * 0.9) * 0.08 + Math.sin(f * 2.3) * 0.05;
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.04, 0.06, 0.16, 12]} /><meshStandardMaterial color="#5a8a6a" transparent opacity={0.8} roughness={0.1} /></mesh>
      <mesh position={[0, 0.22, 0]} scale={[0.025 * flick, 0.06 * flick, 0.025]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
      <pointLight position={[0, 0.3, 0]} color="#ffb05a" intensity={on * 9 * flick} distance={9} decay={2} />
    </group>
  );
};

/* ---------------------------------------------------------------- bintang malam */
export const Bintang: React.FC<{ opacity: number; at: Vec3 }> = ({ opacity, at }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = 500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd(i) * Math.PI * 2, e = 0.15 + rnd(i * 3) * 1.3; p.set([Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300], i * 3); }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return g;
  }, []);
  if (opacity <= 0.02) return null;
  return <points geometry={geo} position={at}><pointsMaterial color="#ffffff" size={1.6} sizeAttenuation={false} transparent opacity={opacity} fog={false} depthWrite={false} /></points>;
};
