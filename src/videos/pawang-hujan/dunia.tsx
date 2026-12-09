/* ================================================================== */
/* DUNIA "PAWANG HUJAN MOTOR" — satu dunia kampung memanjang di sumbu X */
/* (halaman kamu → gang RT → sawah → tenda hajatan → halaman akhir).    */
/* Semua properti prosedural/GLB kit CC0; efek hujan, awan, busa, asap. */
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { Glb, blotch, canvasTex, clamp01, lerp, rnd, smooth } from "../uji-acuan/kit";

export const KIT = "models/kit/";
const col = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k));

/* ---------------------------------------------------------------- hujan: ribuan garis jatuh, dihitung di GPU */
const RAIN_VERT = `attribute vec2 aC; uniform float uT; uniform vec3 uCen; uniform vec3 uBox; uniform float uInt; varying float vA;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  float h = hash(position.xz*37.0 + position.y*11.0);
  float sp = 15.0 + h*7.0;
  float y = mod(position.y*uBox.y - uT*sp, uBox.y);
  vec3 p = uCen + vec3((position.x-0.5)*uBox.x, y, (position.z-0.5)*uBox.z);
  p.x -= y*0.10;
  p.y += aC.y*0.7; p.x += aC.y*0.07 + aC.x*0.009;
  vA = step(h, uInt)*0.42;
  gl_Position = projectionMatrix*viewMatrix*vec4(p,1.0);
}`;
const RAIN_FRAG = `varying float vA; void main(){ if (vA < 0.01) discard; gl_FragColor = vec4(0.80,0.87,0.96,vA); }`;

export const Hujan: React.FC<{ f: number; center: Vec3; box: [number, number, number]; int: number; n?: number }> = ({ f, center, box, int, n = 3200 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 12), cc = new Float32Array(n * 8), idx = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = rnd(i * 3 + 1), y = rnd(i * 3 + 2), z = rnd(i * 3 + 3);
      for (let v = 0; v < 4; v++) {
        pos.set([x, y, z], (i * 4 + v) * 3);
        cc.set([v % 2 ? 1 : -1, v < 2 ? 0 : 1], (i * 4 + v) * 2);
      }
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aC", new THREE.BufferAttribute(cc, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }, [n]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uCen: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(1, 1, 1) }, uInt: { value: 0 } },
  }), []);
  mat.uniforms.uT.value = f / 30;
  mat.uniforms.uCen.value.set(center[0], center[1], center[2]);
  mat.uniforms.uBox.value.set(box[0], box[1], box[2]);
  mat.uniforms.uInt.value = int;
  if (int < 0.01) return null;
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
};

/* ---------------------------------------------------------------- awan besar (mengikuti kamera) + awan mungil pribadi */
const PUFFS: [number, number, number, number][] = Array.from({ length: 18 }, (_, i) => [(rnd(i + 1) - 0.5) * 70, 13 + rnd(i + 9) * 6, -28 + rnd(i + 17) * 34, 6 + rnd(i + 31) * 7]);
/* lapisan awan cumulus di cakrawala (selalu ada, mengikuti kamera): menghidupkan langit yang polos */
const BANK: [number, number, number, number][] = Array.from({ length: 46 }, (_, i) => {
  const a = rnd(i + 3) * Math.PI * 2, d = 110 + rnd(i + 21) * 120;
  return [Math.cos(a) * d, 22 + rnd(i + 41) * 40, Math.sin(a) * d - 40, 9 + rnd(i + 57) * 13];
});
export const Awan: React.FC<{ cx: number; cz?: number; dark: number; f: number }> = ({ cx, cz = 0, dark, f }) => {
  const c = useMemo(() => col("#fff6e6", "#4d5566", dark), [dark]);
  const shade = useMemo(() => col("#f3c9a0", "#3a4254", dark), [dark]);
  return (
    <group position={[cx, 0, cz]}>
      {BANK.map(([x, y, z, r], i) => (
        <group key={`b${i}`} position={[x + f * 0.012 * (1 + (i % 3)), y, z]}>
          <mesh scale={[r * 1.5, r * 0.5, r * 0.9]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshBasicMaterial color={c} transparent opacity={0.8} fog={false} depthWrite={false} />
          </mesh>
          <mesh position={[r * 0.3, r * 0.28, 0]} scale={[r * 0.9, r * 0.5, r * 0.7]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshBasicMaterial color={c} transparent opacity={0.95} fog={false} depthWrite={false} />
          </mesh>
          <mesh position={[0, -r * 0.18, 0]} scale={[r * 1.4, r * 0.22, r * 0.85]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color={shade} transparent opacity={0.85} fog={false} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {PUFFS.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x + Math.sin(f * 0.004 + i) * 1.5, y - dark * 2.2, z]} scale={[r * (1 + dark * 0.7), r * 0.5 * (1 + dark * 0.4), r * 0.9]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.28} roughness={1} transparent opacity={0.25 + dark * 0.7} fog={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

export const AwanMungil: React.FC<{ at: Vec3; size?: number; f: number; rain: number }> = ({ at, size = 1, f, rain }) => {
  if (size <= 0.02) return null;
  const col2 = rain > 0.1 ? "#7d8696" : "#e8edf4";
  return (
    <group position={at} scale={size}>
      {[[-0.45, 0, 0, 0.5], [0.1, 0.12, 0.05, 0.62], [0.6, 0, -0.05, 0.46], [0.1, -0.08, 0.2, 0.42]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x + Math.sin(f * 0.05 + i) * 0.03, y + Math.sin(f * 0.07 + i * 2) * 0.03, z]} scale={r}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={col2} emissive={col2} emissiveIntensity={0.3} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- tanah: rumput + gang tanah, makin gelap saat basah */
export const Tanah: React.FC<{ wet: number }> = ({ wet }) => {
  const grass = useMemo(() => canvasTex(512, 512, (c) => { c.fillStyle = "#a3b65c"; c.fillRect(0, 0, 512, 512); blotch(c, 220, ["#8fa84c", "#b5c46a", "#97ad52", "#c2cc78"], 8, 40, 3, 0.4); }, [90, 90]), []);
  const dirt = useMemo(() => canvasTex(512, 512, (c) => { c.fillStyle = "#cdaa78"; c.fillRect(0, 0, 512, 512); blotch(c, 160, ["#bd9866", "#dcbb8c", "#b08a5a"], 6, 28, 5, 0.4); blotch(c, 140, ["#8c7a5a", "#e2c79c"], 2, 6, 7, 0.6); }, [5, 30]), []);
  const tint = col("#ffffff", "#8c96a0", wet * 0.85);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -80]} receiveShadow>
        <planeGeometry args={[420, 340]} />
        <meshStandardMaterial map={grass} color={tint} roughness={0.95 - wet * 0.3} />
      </mesh>
      {/* halaman/gang tanah memanjang ke belakang (arah -Z) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -26]} receiveShadow>
        <planeGeometry args={[17, 96]} />
        <meshStandardMaterial map={dirt} color={tint} roughness={0.92 - wet * 0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -58]} receiveShadow>
        <planeGeometry args={[34, 12]} />
        <meshStandardMaterial map={dirt} color={tint} roughness={0.92 - wet * 0.45} />
      </mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- sawah berpetak: pematang + petak retak kering ↔ hijau berair (basah bertahap per petak) */
export const Sawah: React.FC<{ cx: number; cz: number; w: number; d: number; nx: number; nz: number; wet: number; seed?: number }> = ({ cx, cz, w, d, nx, nz, wet, seed = 1 }) => {
  const pw = w / nx, pd = d / nz;
  const dry = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = "#b98f5b"; c.fillRect(0, 0, 512, 512);
    blotch(c, 120, ["#a67d4c", "#cba274", "#9a7244"], 10, 40, seed, 0.35);
    c.strokeStyle = "#5c3d20"; c.lineWidth = 4;
    for (let i = 0; i < 60; i++) { let x = rnd(i + seed) * 512, y = rnd(i * 3 + seed) * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd(i * 7 + k) - 0.5) * 80; y += (rnd(i * 5 + k) - 0.5) * 80; c.lineTo(x, y); } c.stroke(); }
  }, [pw / 7, pd / 7]), [pw, pd, seed]);
  const grn = useMemo(() => canvasTex(256, 256, (c) => { c.fillStyle = "#4f8a3a"; c.fillRect(0, 0, 256, 256); blotch(c, 120, ["#5f9a46", "#437a32", "#78ad52"], 4, 22, seed + 3, 0.4); }, [pw / 7, pd / 7]), [pw, pd, seed]);
  const bund = useMemo(() => canvasTex(256, 64, (c) => { c.fillStyle = "#8f7a45"; c.fillRect(0, 0, 256, 64); blotch(c, 60, ["#7d9a3c", "#a89252", "#6c8a34"], 3, 12, seed + 7, 0.5); }, [8, 1]), [seed]);
  const wetP = (i: number, j: number) => clamp01(wet * 1.7 - ((i * 0.31 + j * 0.47) % 0.7));
  const petak = Array.from({ length: nx * nz }, (_, k) => ({ i: k % nx, j: Math.floor(k / nx) }));
  const dens = 0.55, perP = Math.floor(pw * pd * dens);
  const n = perP * nx * nz;
  const ref = useRef<THREE.InstancedMesh>(null);
  const x0 = cx - w / 2, z0 = cz - d / 2;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const pk = Math.floor(k / perP), i = pk % nx, j = Math.floor(pk / nx), wp = wetP(i, j);
      const h = lerp(0.1, 0.62, wp) * (0.8 + rnd(k + seed) * 0.4);
      o.position.set(x0 + i * pw + 0.5 + rnd(k * 3) * (pw - 1), h / 2 + 0.05, z0 + j * pd + 0.5 + rnd(k * 5) * (pd - 1));
      o.scale.set(1, h / 0.5, 1);
      o.rotation.set(0, rnd(k * 11) * 6, 0);
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
      c.set(col("#b09a52", "#6fa83c", wp * 1.1)).offsetHSL(0, 0, (rnd(k * 13) - 0.5) * 0.08);
      m.setColorAt(k, c);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [wet, n, perP, nx, pw, pd, x0, z0, seed]);
  return (
    <group>
      {petak.map(({ i, j }) => {
        const wp = wetP(i, j), px = x0 + (i + 0.5) * pw, pz = z0 + (j + 0.5) * pd;
        return (
          <group key={`${i}-${j}`} position={[px, 0, pz]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow><planeGeometry args={[pw - 0.5, pd - 0.5]} /><meshStandardMaterial map={dry} roughness={0.95} /></mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}><planeGeometry args={[pw - 0.5, pd - 0.5]} /><meshStandardMaterial map={grn} transparent opacity={smooth(wp * 1.4) * 0.9} roughness={0.5} /></mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}><planeGeometry args={[pw - 0.5, pd - 0.5]} /><meshStandardMaterial color="#8fbad0" transparent opacity={smooth((wp - 0.3) / 0.7) * 0.5} roughness={0.08} metalness={0.2} /></mesh>
          </group>
        );
      })}
      {/* pematang (galengan) pemisah petak */}
      {Array.from({ length: nx + 1 }, (_, i) => <mesh key={`bx${i}`} position={[x0 + i * pw, 0.13, cz]} castShadow receiveShadow><boxGeometry args={[0.5, 0.28, d + 0.5]} /><meshStandardMaterial map={bund} roughness={0.95} /></mesh>)}
      {Array.from({ length: nz + 1 }, (_, j) => <mesh key={`bz${j}`} position={[cx, 0.13, z0 + j * pd]} castShadow receiveShadow><boxGeometry args={[w + 0.5, 0.28, 0.5]} /><meshStandardMaterial map={bund} roughness={0.95} /></mesh>)}
      <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow>
        <coneGeometry args={[0.09, 0.5, 5]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
    </group>
  );
};

/* ---------------------------------------------------------------- busa sabun / detergen */
export const Busa: React.FC<{ at: Vec3; size: [number, number, number]; amount: number; f: number; n?: number; seed?: number; rise?: number }> = ({ at, size, amount, f, n = 46, seed = 1, rise = 0 }) => {
  if (amount <= 0.01) return null;
  return (
    <group position={at}>
      {Array.from({ length: n }, (_, i) => {
        const k = clamp01((amount * 1.2 - rnd(i + seed) * 0.5) * 2);
        if (k <= 0) return null;
        const r = (0.07 + rnd(i * 3 + seed) * 0.12) * k;
        const x = (rnd(i * 5 + seed) - 0.5) * size[0], y = rnd(i * 7 + seed) * size[1] + rise * rnd(i * 2) * 1.6 + Math.sin(f * 0.05 + i) * 0.02, z = (rnd(i * 11 + seed) - 0.5) * size[2];
        return (
          <mesh key={i} position={[x, y, z]} scale={r}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#ffffff" emissive="#dfeeff" emissiveIntensity={0.25} roughness={0.25} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- motor bebek bergaya kartun (±1,9 m) */
export const Motor: React.FC<{ position: Vec3; rotY?: number; color?: string; foam?: number; shine?: number; f: number; scale?: number; seed?: number; spin?: number }> = ({ position, rotY = 0, color = "#d6492f", foam = 0, shine = 0, f, scale = 1, seed = 1, spin = 0 }) => {
  const body = useMemo(() => col(color, "#ffffff", shine * 0.08), [color, shine]);
  const Wheel: React.FC<{ x: number }> = ({ x }) => (
    <group position={[x, 0.3, 0]} rotation={[0, 0, -spin]}>
      <mesh castShadow><torusGeometry args={[0.28, 0.075, 10, 24]} /><meshStandardMaterial color="#22201f" roughness={0.9} /></mesh>
      <mesh><boxGeometry args={[0.5, 0.035, 0.05]} /><meshStandardMaterial color="#c8ccd2" metalness={0.6} roughness={0.3} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.14, 12]} /><meshStandardMaterial color="#c8ccd2" metalness={0.6} roughness={0.3} /></mesh>
    </group>
  );
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <Wheel x={-0.62} /><Wheel x={0.62} />
      <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[1.0, 0.2, 0.22]} /><meshStandardMaterial color={body} roughness={0.35 - shine * 0.2} metalness={0.15 + shine * 0.2} /></mesh>
      <mesh position={[0.2, 0.74, 0]} castShadow><capsuleGeometry args={[0.15, 0.4, 6, 10]} /><meshStandardMaterial color={body} roughness={0.3 - shine * 0.15} metalness={0.2 + shine * 0.3} /></mesh>
      <mesh position={[-0.3, 0.8, 0]} castShadow><boxGeometry args={[0.55, 0.1, 0.27]} /><meshStandardMaterial color="#2a2624" roughness={0.8} /></mesh>
      <mesh position={[0.55, 0.62, 0]} rotation={[0, 0, -0.35]}><cylinderGeometry args={[0.03, 0.03, 0.66, 8]} /><meshStandardMaterial color="#c8ccd2" metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[0.46, 0.97, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 0.62, 8]} /><meshStandardMaterial color="#22201f" /></mesh>
      <mesh position={[0.6, 0.9, 0]}><sphereGeometry args={[0.1, 12, 10]} /><meshStandardMaterial color="#ffe9a8" emissive="#ffd57a" emissiveIntensity={0.6 + shine} /></mesh>
      <mesh position={[-0.62, 0.55, 0]}><boxGeometry args={[0.5, 0.05, 0.3]} /><meshStandardMaterial color={body} roughness={0.4} /></mesh>
      <mesh position={[-0.2, 0.28, 0.14]} rotation={[0, 0, 0.1]}><cylinderGeometry args={[0.045, 0.05, 0.6, 8]} /><meshStandardMaterial color="#9aa0a8" metalness={0.7} roughness={0.35} /></mesh>
      {shine > 0 && [0, 1, 2, 3].map((i) => {
        const k = (f * 0.07 + i * 0.9 + seed) % 3;
        const a = clamp01(1 - Math.abs(k - 0.5) * 2) * shine;
        return a > 0.05 ? <mesh key={i} position={[(rnd(i + seed) - 0.5) * 1.1, 0.7 + rnd(i * 3) * 0.4, 0.2]} scale={0.1 * a} rotation={[0, 0, f * 0.05]}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#fffbe0" /></mesh> : null;
      })}
      <Busa at={[0, 0.3, 0]} size={[1.0, 0.8, 0.3]} amount={foam} f={f} seed={seed} n={36} />
    </group>
  );
};

/* ---------------------------------------------------------------- jemuran berisi baju */
const BAJU = ["#e04a4a", "#4a9ae0", "#f2c14a", "#6ac06a", "#c06ad6", "#f08a3a", "#ffffff", "#3a4a8a"];
export const Jemuran: React.FC<{ position: Vec3; rotY?: number; f: number; wet: number; shown?: number; seed?: number }> = ({ position, rotY = 0, f, wet, shown = 8, seed = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <Glb path={KIT + "kampung/jemuran.glb"} />
    {BAJU.map((c, i) => {
      const k = clamp01(shown - i);
      if (k <= 0) return null;
      return (
        <group key={i} position={[-1.3 + i * 0.37, 1.72 + (1 - k) * (1 - k) * 0.9, 0.04]} rotation={[0, 0, Math.sin(f * 0.09 + i * 1.7 + seed) * (0.05 + wet * 0.07)]} scale={[k, k, k]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.3, 0.46, 0.02]} />
            <meshStandardMaterial color={col(c, "#4a5870", wet * 0.55)} roughness={0.9} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/* ---------------------------------------------------------------- papan bertulisan (gag teks diegetik) */
export const Papan: React.FC<{ position: Vec3; rotY?: number; w: number; h: number; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; legs?: number }> = ({ position, rotY = 0, w, h, draw, legs = 1.0 }) => {
  const W = 1024, H = Math.round((1024 * h) / w);
  const tex = useMemo(() => canvasTex(W, H, (c) => draw(c, W, H)), [draw, H]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (w / 2 - 0.1), legs / 2, -0.04]} castShadow><boxGeometry args={[0.1, legs, 0.08]} /><meshStandardMaterial color="#7a5632" roughness={0.9} /></mesh>)}
      <mesh position={[0, legs + h / 2 - 0.05, 0]} castShadow>
        <boxGeometry args={[w, h, 0.07]} />
        <meshStandardMaterial map={tex} roughness={0.7} />
      </mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- tenda hajatan, kebanjiran */
export const Tenda: React.FC<{ position: Vec3; flood: number; f: number }> = ({ position, flood, f }) => {
  const atap = useMemo(() => canvasTex(512, 128, (c) => { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? "#f4e6c8" : "#d6527a"; c.fillRect(i * 51.2, 0, 52, 128); } }), []);
  const ban = useMemo(() => canvasTex(1024, 192, (c) => {
    c.fillStyle = "#f8f0dc"; c.fillRect(0, 0, 1024, 192); c.strokeStyle = "#c9a227"; c.lineWidth = 10; c.strokeRect(8, 8, 1008, 176);
    c.fillStyle = "#8a2f4a"; c.font = "800 84px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HAJATAN BUDI & SITI", 512, 100);
  }), []);
  const water = flood * 0.5;
  return (
    <group position={position}>
      {[[-3.2, -2.6], [3.2, -2.6], [-3.2, 2.2], [3.2, 2.2]].map(([x, z], i) => <mesh key={i} position={[x, 1.4, z]} castShadow><cylinderGeometry args={[0.07, 0.07, 2.8, 8]} /><meshStandardMaterial color="#cfcfd2" metalness={0.5} roughness={0.4} /></mesh>)}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 3.2, s * 1.6]} rotation={[s * 0.38, 0, 0]} castShadow>
          <boxGeometry args={[7.2, 0.05, 3.2]} />
          <meshStandardMaterial map={atap} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 2.35, 2.25]} castShadow><boxGeometry args={[6.0, 0.7, 0.05]} /><meshStandardMaterial map={ban} roughness={0.7} /></mesh>
      <mesh position={[0, 0.35, -2.3]} castShadow><boxGeometry args={[3.4, 0.7, 0.9]} /><meshStandardMaterial color="#c9a227" roughness={0.45} metalness={0.3} /></mesh>
      <mesh position={[0, 1.5, -2.7]} castShadow><boxGeometry args={[3.0, 2.2, 0.1]} /><meshStandardMaterial color="#d6527a" roughness={0.8} /></mesh>
      {[-2.2, 0, 2.2].flatMap((x) => [-0.6, 0.8].map((z) => [x, z])).map(([x, z], i) => (
        <group key={i} position={[x, water * 0.4 + Math.sin(f * 0.06 + i) * 0.05 * flood, z]} rotation={[0, 0, (rnd(i) - 0.5) * 0.4 * flood]}>
          <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.5, 0.06, 0.5]} /><meshStandardMaterial color="#e8e2d2" /></mesh>
          <mesh position={[0, 0.7, -0.22]}><boxGeometry args={[0.5, 0.5, 0.05]} /><meshStandardMaterial color="#e8e2d2" /></mesh>
          {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([a, b], j) => <mesh key={j} position={[a, 0.22, b]}><boxGeometry args={[0.05, 0.44, 0.05]} /><meshStandardMaterial color="#8a7a5a" /></mesh>)}
        </group>
      ))}
      {flood > 0.01 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, water, 0]}>
          <planeGeometry args={[11, 8]} />
          <meshStandardMaterial color="#8aa8b0" transparent opacity={0.82} roughness={0.06} metalness={0.2} />
        </mesh>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- pelangi, asap dupa, ember pasir, kotak detergen */
export const Pelangi: React.FC<{ position: Vec3; opacity: number }> = ({ position, opacity }) => {
  if (opacity <= 0.01) return null;
  const C = ["#e84a4a", "#f2893a", "#f2d33a", "#5ac05a", "#4a9ae0", "#4a5ac0", "#8a4ac0"];
  return (
    <group position={position}>
      {C.map((c, i) => (
        <mesh key={i}><torusGeometry args={[11 - i * 0.62, 0.34, 8, 64, Math.PI]} /><meshBasicMaterial color={c} transparent opacity={opacity * 0.7} fog={false} depthWrite={false} /></mesh>
      ))}
    </group>
  );
};

export const AsapDupa: React.FC<{ at: Vec3; f: number; amount: number }> = ({ at, f, amount }) => {
  if (amount <= 0.02) return null;
  return (
    <group position={at}>
      {Array.from({ length: 14 }, (_, i) => {
        const t = ((f * 0.022 + i / 14) % 1);
        return (
          <mesh key={i} position={[Math.sin(t * 7 + i) * 0.18 * t + t * 0.25, t * 2.1, Math.cos(t * 5 + i) * 0.1]} scale={(0.06 + t * 0.22) * amount}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#d8d4cc" transparent opacity={(1 - t) * 0.55 * amount} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Ember: React.FC<{ position: Vec3; pasir?: number }> = ({ position, pasir = 0 }) => (
  <group position={position}>
    <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.2, 0.15, 0.34, 14]} /><meshStandardMaterial color="#3a7fd0" roughness={0.45} /></mesh>
    <mesh position={[0, 0.3 + pasir * 0.02, 0]}><cylinderGeometry args={[0.18, 0.18, 0.04, 14]} /><meshStandardMaterial color={pasir > 0.5 ? "#d8b878" : "#9ac4e8"} roughness={pasir > 0.5 ? 1 : 0.1} /></mesh>
  </group>
);

export const Detergen: React.FC<{ position: Vec3; scale?: number }> = ({ position, scale = 1 }) => {
  const tex = useMemo(() => canvasTex(256, 256, (c) => { c.fillStyle = "#2f7fd6"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#ffffff"; c.fillRect(0, 70, 256, 100); c.fillStyle = "#e0402a"; c.font = "800 44px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DETERGEN", 128, 122); }), []);
  return <mesh position={position} scale={scale} castShadow><boxGeometry args={[0.5, 0.62, 0.3]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>;
};

/* gradasi biru zenit -> peach cakrawala di atas langit emas, memudar saat mendung */
export const LangitBiru: React.FC<{ strength: number }> = ({ strength }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: "varying float vH; void main(){ vH = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
    fragmentShader: "varying float vH; uniform float uS; void main(){ float k = smoothstep(0.0, 0.4, vH); vec3 c = mix(vec3(1.0,0.83,0.62), vec3(0.18,0.46,0.88), k); gl_FragColor = vec4(c, (0.35 + 0.65*k)*uS); }",
    transparent: true, depthWrite: false, fog: false, side: THREE.BackSide, toneMapped: false, uniforms: { uS: { value: 1 } },
  }), []);
  mat.uniforms.uS.value = strength;
  return <mesh material={mat} scale={390} renderOrder={-1}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>;
};
