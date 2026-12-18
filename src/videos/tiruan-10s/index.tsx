/* Tiruan 10 detik pertama klip acuan (lihat SPEK.md). 1080×1920, 30 fps, 300 frame.
   Dunia 3D three.js + tokoh kartun kanvas billboard. Tanpa audio. */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buatLangit, buatTanah, fbm } from "./tekstur";
import { Char2D } from "./Char2D";
import { poseBrit, poseJermanKiri, poseJermanKanan } from "./poses2";

export const TIRUAN_FRAMES = 300;
const FPS = 30;
const K = 2.0 / 292;
const GZ = -86; // dinding parit Jerman

/* ------------------------------------------------------------- utilitas */
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const rnd = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ------------------------------------------------------------- kamera */
type Key = { f: number; p: [number, number, number]; l: [number, number, number]; fov: number; roll: number };
const SHOT_A: Key[] = [
  { f: 0, p: [0.9, 0.65, 5.6], l: [0.9, 2.3, 0], fov: 80, roll: 4 },
  { f: 28, p: [1.0, 0.8, 5.4], l: [1.0, 2.0, 0], fov: 82, roll: 5 },
  { f: 36, p: [2.4, 1.2, 8.5], l: [0.6, 5.5, 0], fov: 84, roll: 6 },
  { f: 41, p: [3.0, 1.4, 14], l: [0, 13, 0], fov: 84, roll: 5 },
  { f: 46, p: [3.5, 2.2, 30], l: [-1, 14, 0], fov: 80, roll: 2 },
  { f: 62, p: [2.5, 2.6, 27], l: [-0.5, 9, 0], fov: 78, roll: 0 },
  { f: 76, p: [2.4, 1.6, 13], l: [0.5, 3.4, 0], fov: 76, roll: -2 },
  { f: 90, p: [2.2, 1.2, 6.0], l: [0.6, 2.4, 0], fov: 74, roll: -3 },
  { f: 119, p: [2.0, 1.3, 5.8], l: [0.4, 2.3, 0], fov: 74, roll: 2 },
  { f: 128, p: [-4, 12, -14], l: [0.5, 4, 0], fov: 76, roll: -6 },
  { f: 152, p: [-1, 10, -32], l: [0, 5, 0], fov: 74, roll: -2 },
  { f: 179, p: [0, 8, -52], l: [0, 6, 0], fov: 70, roll: 3 },
];
const SHOT_B: Key[] = [
  { f: 180, p: [0.0, 4.1, -98.0], l: [0, -4.6, -50], fov: 60, roll: 0 },
  { f: 240, p: [0.5, 4.1, -97.6], l: [0.2, -4.6, -50], fov: 60, roll: 1.5 },
  { f: 299, p: [1.1, 4.1, -97.2], l: [0.4, -4.6, -50], fov: 60, roll: 2.5 },
];
const curva = (ks: Key[], sel: (k: Key) => [number, number, number]) => new THREE.CatmullRomCurve3(ks.map((k) => new THREE.Vector3(...sel(k))), false, "centripetal");
const camAt = (f: number, A: any, B: any) => {
  const ks = f < 180 ? SHOT_A : SHOT_B, set = f < 180 ? A : B;
  let i = 0; while (i < ks.length - 2 && f >= ks[i + 1].f) i++;
  const a = ks[i], b = ks[i + 1], t = clamp((f - a.f) / (b.f - a.f));
  const u = (i + t) / (ks.length - 1), te = ease(t);
  return { p: set.p.getPoint(u), l: set.l.getPoint(u), fov: lerp(a.fov, b.fov, te), roll: lerp(a.roll, b.roll, te) };
};
const Kamera: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const curves = useMemo(() => ({ A: { p: curva(SHOT_A, (k) => k.p), l: curva(SHOT_A, (k) => k.l) }, B: { p: curva(SHOT_B, (k) => k.p), l: curva(SHOT_B, (k) => k.l) } }), []);
  useLayoutEffect(() => {
    const c = camAt(f, curves.A, curves.B), cam = camera as THREE.PerspectiveCamera;
    // guncangan hanya saat benturan
    let sh = 0; for (const [t, a] of [[9, 0.03], [27, 0.09], [72, 0.07]] as [number, number][]) { const u = f - t; if (u >= 0 && u < 8) sh = Math.max(sh, (1 - u / 8) * a); }
    cam.position.copy(c.p).add(new THREE.Vector3(Math.sin(f * 2.3) * sh, Math.cos(f * 3.1) * sh, 0));
    cam.up.set(0, 1, 0); cam.lookAt(c.l); cam.rotateZ((c.roll * Math.PI) / 180);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 900; cam.updateProjectionMatrix();
  });
  return null;
};

/* ------------------------------------------------------------- batang pohon */
const buatBatang = (opt: { h: number; rb: number; rw: number; rt: number; alur: number; seed: number; gelap: string; tengah: string; terang: string; dingin: string }) => {
  const SEG = 160, ST = 70;
  const g = new THREE.CylinderGeometry(1, 1, opt.h, SEG, ST, true);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const cG = new THREE.Color(opt.gelap), cM = new THREE.Color(opt.tengah), cT = new THREE.Color(opt.terang), cD = new THREE.Color(opt.dingin);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const th = Math.atan2(z, x), t = (y + opt.h / 2) / opt.h;
    const prof = t < 0.55 ? lerp(opt.rb, opt.rw, ease(t / 0.55)) : lerp(opt.rw, opt.rt, ease((t - 0.55) / 0.45) * (0.4 + 0.6 * t));
    const flare = 1 + 0.22 * Math.exp(-t * 9);
    const ph = th * opt.alur + fbm(th * 3, t * 5, opt.seed, 3) * (opt.alur < 40 ? 13 : 6) + t * 3;
    const r = Math.sin(ph), ridge = Math.pow(r * 0.5 + 0.5, 0.8);
    const mod = 1 + 0.04 * Math.sin(ph) + 0.03 * Math.sin(th * 7 + t * 9) + 0.09 * fbm(th * 4, t * 6, opt.seed + 3, 3);
    const rr = prof * flare * mod;
    pos.setXYZ(i, Math.cos(th) * rr, y, Math.sin(th) * rr);
    const side = Math.cos(th - 0.6) * 0.5 + 0.5; // sisi kena cahaya (kanan-depan)
    tmp.copy(cG).lerp(cM, clamp(ridge * 1.6)).lerp(cT, clamp((ridge - 0.5) * 2) * (0.35 + 0.65 * side)).lerp(cD, (1 - side) * 0.35 * (0.4 + ridge * 0.6));
    if (opt.alur < 40) { const crev = clamp((-r - 0.35) * 3); tmp.lerp(new THREE.Color("#1c1512"), crev * 0.92); }
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

const Pohon: React.FC<{ palsu?: boolean }> = ({ palsu }) => {
  const H = 9;
  const geo = useMemo(
    () => buatBatang(palsu
      ? { h: H, rb: 1.0, rw: 0.58, rt: 0.7, alur: 64, seed: 5, gelap: "#5a4636", tengah: "#a98a62", terang: "#ecd2a4", dingin: "#8e96b8" }
      : { h: H, rb: 1.1, rw: 0.7, rt: 0.85, alur: 30, seed: 2, gelap: "#3a2e2a", tengah: "#a8845f", terang: "#d9bb92", dingin: "#a4aecc" }),
    [palsu],
  );
  const spikes = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * Math.PI * 2 + rnd(i) * 0.5, s: 0.9 + rnd(i, 3) * 1.4, t: 0.25 + rnd(i, 5) * 0.3 })), []);
  return (
    <group>
      <mesh geometry={geo} position={[0, H / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      {spikes.map((s, i) => (
        <mesh key={i} position={[Math.cos(s.a) * 0.62, H + s.s * 0.4 - 0.2, Math.sin(s.a) * 0.62]} rotation={[Math.sin(s.a) * s.t, 0, -Math.cos(s.a) * s.t]} castShadow>
          <coneGeometry args={[0.2, s.s * 1.5, 5]} />
          <meshStandardMaterial color={palsu ? "#c9a878" : "#a88a6a"} roughness={0.85} />
        </mesh>
      ))}
      {palsu && (
        <>
          <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[1.42, 1.45, 0.28, 48]} /><meshStandardMaterial color="#26283a" roughness={0.5} metalness={0.4} /></mesh>
          <mesh position={[0, 0.34 * H * 0.5 + 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.98, 0.05, 8, 48]} /><meshStandardMaterial color="#d6a94a" roughness={0.7} /></mesh>
        </>
      )}
    </group>
  );
};

const Tunggul: React.FC = () => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d")!;
    for (let r = 128; r > 4; r -= 11) { c.fillStyle = r % 22 === 0 ? "#c79c4f" : "#b88a3e"; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }
    c.strokeStyle = "#7a5424"; c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.stroke();
    return new THREE.CanvasTexture(cv);
  }, []);
  return (
    <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.15, 1.3, 0.6, 48]} />
      <meshStandardMaterial attach="material-0" color="#4a3a32" roughness={0.95} />
      <meshStandardMaterial attach="material-1" map={tex} roughness={0.9} />
      <meshStandardMaterial attach="material-2" color="#5a3a24" roughness={0.95} />
    </mesh>
  );
};

/* ------------------------------------------------------------- balon udara */
const Balon: React.FC = () => (
  <group>
    <mesh scale={[5.4, 1.85, 1.85]} castShadow><sphereGeometry args={[1, 40, 20]} /><meshStandardMaterial color="#d6a458" roughness={0.42} emissive="#3a2610" emissiveIntensity={0.25} /></mesh>
    <mesh scale={[4.6, 0.02, 1.5]} position={[0.2, 1.5, 0]}><sphereGeometry args={[1, 24, 8]} /><meshStandardMaterial color="#f0cf8e" roughness={0.3} /></mesh>
    {[0, 120, 240].map((a) => (
      <mesh key={a} position={[-4.6, 0, 0]} rotation={[(a * Math.PI) / 180, 0, 0]}>
        <mesh scale={[1.6, 0.14, 1.5]} position={[0, 0, 1.15]}><sphereGeometry args={[1, 20, 10]} /><meshStandardMaterial color="#c8964a" roughness={0.5} /></mesh>
      </mesh>
    ))}
    <mesh position={[3.2, -0.2, 1.6]} scale={[0.5, 0.3, 0.14]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#9a6e30" /></mesh>
    <mesh position={[0, -3.0, 0]}><boxGeometry args={[0.7, 0.55, 0.7]} /><meshStandardMaterial color="#8a6a3a" roughness={0.8} /></mesh>
    <mesh position={[0, -1.9, 0]}><cylinderGeometry args={[0.015, 0.015, 2.2, 5]} /><meshBasicMaterial color="#6a5a44" /></mesh>
  </group>
);

/* ------------------------------------------------------------- partikel */
const BURSTS: { f: number; o: [number, number, number]; n: number; v: number }[] = [
  { f: 9, o: [1.2, 0.8, 0.9], n: 20, v: 5 }, { f: 27, o: [1.1, 0.7, 0.9], n: 40, v: 8 }, { f: 98, o: [2.0, 0.15, 1.5], n: 12, v: 3 },
];
const Serpih: React.FC<{ f: number }> = ({ f }) => {
  const items = useMemo(() => {
    const out: { b: number; o: [number, number, number]; v: [number, number, number]; s: number; sp: number; life: number }[] = [];
    BURSTS.forEach((B, bi) => { for (let i = 0; i < B.n; i++) { const a = rnd(i, bi) * Math.PI * 2, e = 0.3 + rnd(i, bi + 9) * 0.9, sp = B.v * (0.4 + rnd(i, bi + 4)); out.push({ b: B.f, o: B.o, v: [Math.cos(a) * sp * 0.8 + 1.5, e * sp * 0.9, Math.sin(a) * sp * 0.8], s: 0.7 + rnd(i, bi + 2) * 0.9, sp: (rnd(i, bi + 6) - 0.5) * 18, life: 0.9 + rnd(i, 1) * 0.6 }); } });
    return out;
  }, []);
  return (
    <group>
      {items.map((c, i) => {
        const t = (f - c.b) / FPS; if (t < 0 || t > 3.2) return null;
        const y = Math.max(0.03, c.o[1] + c.v[1] * t - 0.5 * 9.8 * t * t), landed = c.o[1] + c.v[1] * t - 4.9 * t * t <= 0.03;
        const tt = landed ? c.life : Math.min(t, c.life);
        return (
          <mesh key={i} position={[c.o[0] + c.v[0] * tt, y, c.o[2] + c.v[2] * tt]} rotation={[t * c.sp, t * c.sp * 0.7, 0]} scale={c.s}>
            <boxGeometry args={[0.16, 0.06, 0.1]} />
            <meshStandardMaterial color="#e8c870" roughness={0.7} emissive="#6a4a10" emissiveIntensity={0.3} />
          </mesh>
        );
      })}
    </group>
  );
};
const Debu: React.FC<{ f: number }> = ({ f }) => {
  const t = (f - 72) / 40; if (t < 0 || t > 1) return null;
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2, d = 1.2 + easeOut(t) * (2.4 + rnd(i) * 1.6), s = 0.5 + easeOut(t) * (1.1 + rnd(i, 2) * 0.8);
        return (
          <mesh key={i} position={[Math.cos(a) * d, 0.4 + easeOut(t) * (0.5 + rnd(i, 4)), Math.sin(a) * d]} scale={s}>
            <sphereGeometry args={[0.6, 12, 8]} /><meshBasicMaterial color="#d4a67e" transparent opacity={0.55 * (1 - t)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const yawInggris = (f: number) => (f < 36 ? -0.6 : lerp(-0.6, 0.3, ease((f - 36) / 20)));
/* ------------------------------------------------------------- dunia */
const Awan: React.FC = () => {
  const sky = useMemo(() => buatLangit(), []);
  return (<mesh scale={[1, 1, 1]} rotation={[0, 0.6, 0]}><sphereGeometry args={[420, 48, 32]} /><meshBasicMaterial map={sky} side={THREE.BackSide} toneMapped={false} fog={false} /></mesh>);
};

const Tanah: React.FC = () => {
  const jauh = useMemo(() => buatTanah(3, 7, 0.64), []);
  const dekat = useMemo(() => buatTanah(11, 14, 0.615), []);
  const alpha = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d")!;
    const g = c.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, "#fff"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
  }, []);
  useEffect(() => { jauh.repeat.set(5, 5); }, [jauh]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[900, 900]} /><meshStandardMaterial map={jauh} roughness={0.55} metalness={0.05} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><planeGeometry args={[70, 70]} /><meshStandardMaterial map={dekat} alphaMap={alpha} transparent roughness={0.5} metalness={0.05} depthWrite={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, -40]} receiveShadow><planeGeometry args={[110, 110]} /><meshStandardMaterial map={dekat} alphaMap={alpha} transparent roughness={0.5} depthWrite={false} /></mesh>
    </group>
  );
};

const Kawah: React.FC = () => {
  const items = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: (rnd(i, 1) - 0.5) * 50, z: -4 - rnd(i, 2) * 74, r: 1.2 + rnd(i, 3) * 2.6, rot: rnd(i, 4) * 3 })), []);
  return (
    <group>
      {items.map((c, i) => (
        <group key={i} position={[c.x, 0.03, c.z]} rotation={[-Math.PI / 2, 0, c.rot]} scale={[1, 0.62, 1]}>
          <mesh><ringGeometry args={[c.r * 0.88, c.r * 1.18, 32]} /><meshStandardMaterial color="#8a5c50" roughness={0.9} /></mesh>
          <mesh position={[0, 0, 0.005]}><circleGeometry args={[c.r * 0.9, 32]} /><meshStandardMaterial color={i % 3 === 0 ? "#9aa6cc" : "#3a2a30"} roughness={i % 3 === 0 ? 0.12 : 0.8} metalness={i % 3 === 0 ? 0.2 : 0} /></mesh>
        </group>
      ))}
    </group>
  );
};

const Silang: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 90;
  useLayoutEffect(() => {
    const m = ref.current!, d = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < N; i++) {
      const x = (rnd(i, 7) - 0.5) * 56, z = -6 - rnd(i, 8) * 76, ry = (rnd(i, 9) - 0.5) * 0.8;
      for (const [rz, dy] of [[0.65, 0.55], [-0.65, 0.55], [Math.PI / 2, 0.55]] as [number, number][]) {
        d.position.set(x, dy, z); d.rotation.set(0, ry, rz === Math.PI / 2 ? Math.PI / 2 : rz); d.scale.set(1, rz === Math.PI / 2 ? 0.9 : 1.05, 1); d.updateMatrix(); m.setMatrixAt(k++, d.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return (<instancedMesh ref={ref} args={[undefined, undefined, N * 3]} castShadow><boxGeometry args={[0.07, 1.5, 0.07]} /><meshStandardMaterial color="#e0a848" roughness={0.7} emissive="#6a4210" emissiveIntensity={0.4} /></instancedMesh>);
};

const Cakrawala: React.FC = () => {
  const bld = useMemo(() => Array.from({ length: 60 }, (_, i) => ({ x: (rnd(i, 1) - 0.5) * 360, w: 4 + rnd(i, 2) * 10, h: 3 + rnd(i, 3) * 16, z: 170 + rnd(i, 4) * 30 })), []);
  const poles = useMemo(() => Array.from({ length: 12 }, (_, i) => -140 + i * 26), []);
  return (
    <group>
      {bld.map((b, i) => (<mesh key={i} position={[b.x, b.h / 2, b.z]}><boxGeometry args={[b.w, b.h, 4]} /><meshBasicMaterial color={i % 4 === 0 ? "#8f95b0" : "#a8a2b4"} fog /></mesh>))}
      {[-70, -20, 45, 90].map((x, i) => (<mesh key={i} position={[x, 20, 175]}><cylinderGeometry args={[1.2, 1.4, 40, 10]} /><meshBasicMaterial color="#7e809a" /></mesh>))}
      {[-70, -20, 45, 90].map((x, i) => (<mesh key={i} position={[x + 14, 62, 170]} rotation={[0, 0, -0.35]}><cylinderGeometry args={[6, 1.4, 40, 14, 1, true]} /><meshBasicMaterial color="#cfc8dc" transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide} /></mesh>))}
      {poles.map((x, i) => (<mesh key={i} position={[x, 4.5, 110]}><boxGeometry args={[0.18, 9, 0.18]} /><meshBasicMaterial color="#3a3238" /></mesh>))}
      <mesh position={[0, 8.2, 110]}><boxGeometry args={[320, 0.05, 0.05]} /><meshBasicMaterial color="#2a2430" /></mesh>
      <mesh position={[0, 0.55, 78]}><boxGeometry args={[320, 1.1, 2.2]} /><meshStandardMaterial color="#c9a977" roughness={1} /></mesh>
      <mesh position={[0, 0.7, -30]}><boxGeometry args={[0.01, 0.01, 0.01]} /><meshBasicMaterial color="#000" /></mesh>
    </group>
  );
};

const Karung: React.FC<{ n: number; z: number; y0: number; rows: number; w: number; skala?: number }> = ({ n, z, y0, rows, w, skala = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!, d = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + (r % 2) * 0.5) * (w / n) + (rnd(k, 1) - 0.5) * 0.08;
      d.position.set(x, y0 + r * 0.34 * skala, z + (rnd(k, 2) - 0.5) * 0.12); d.rotation.set(0, (rnd(k, 3) - 0.5) * 0.2, (rnd(k, 4) - 0.5) * 0.1);
      d.scale.set((w / n) * 0.62, 0.2 * skala, 0.46 * skala); d.updateMatrix(); m.setMatrixAt(k, d.matrix);
      c.set(["#efd4b7", "#e6c9a8", "#d8bc9c", "#fff1d9"][Math.floor(rnd(k, 5) * 4)]); m.setColorAt(k, c); k++;
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [n, z, y0, rows, w, skala]);
  return (<instancedMesh ref={ref} args={[undefined, undefined, n * rows]} castShadow receiveShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial roughness={0.95} /></instancedMesh>);
};

const Peti: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh castShadow receiveShadow><boxGeometry args={[1.0, 0.58, 0.85]} /><meshStandardMaterial color="#5a4128" roughness={0.9} /></mesh>
    {[-0.3, 0.3].map((x) => (<mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.06, 0.6, 0.87]} /><meshStandardMaterial color="#1a1410" /></mesh>))}
    <mesh position={[0, 0, 0.43]}><boxGeometry args={[0.18, 0.1, 0.02]} /><meshStandardMaterial color="#b9a35a" metalness={0.4} roughness={0.5} /></mesh>
  </group>
);

const Tangga: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos} rotation={[0, 0, 0.22]}>
    {[-0.32, 0.32].map((x) => (<mesh key={x} position={[x, 1.6, 0]} castShadow><boxGeometry args={[0.07, 3.4, 0.09]} /><meshStandardMaterial color="#7a5a3a" roughness={0.9} /></mesh>))}
    {Array.from({ length: 7 }, (_, i) => (<mesh key={i} position={[0, 0.3 + i * 0.46, 0]}><boxGeometry args={[0.66, 0.05, 0.07]} /><meshStandardMaterial color="#8a6a44" roughness={0.9} /></mesh>))}
  </group>
);

const PanelParit: React.FC = () => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 128; const c = cv.getContext("2d")!;
    const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#c2b2b2"); g.addColorStop(1, "#a4aac0"); c.fillStyle = g; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = "#76687a"; c.lineWidth = 2; for (let y = 16; y < 128; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
    for (let x = 0; x < 512; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t;
  }, []);
  return (
    <group>
      <mesh position={[0, 0.7, GZ - 0.5]} receiveShadow><boxGeometry args={[44, 1.5, 0.2]} /><meshStandardMaterial map={tex} roughness={0.7} /></mesh>
      <mesh position={[0, 0.01, GZ - 3.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[44, 6.2]} /><meshStandardMaterial color="#a2a7be" roughness={0.6} /></mesh>
    </group>
  );
};

const Dunia: React.FC<{ f: number }> = ({ f }) => {
  const adaTinggi = f < 62;                                // pohon asli
  const naik = ease((f - 30) / 24);
  const turun = easeOut((f - 46) / 30);
  const fakeY = f < 46 ? 20 : lerp(20, 0.6, turun);
  const fakeVis = f >= 40 && f < 180;
  const tr = f >= 28 && f < 34 ? Math.sin((f - 28) * 3) * 0.04 : 0;
  return (
    <group>
      <Awan /><Tanah /><Kawah /><Silang /><Cakrawala />
      <Tunggul />
      {f < 66 && <group position={[tr, 0.6 + naik * naik * 70, 0]} rotation={[0, naik * 1.2, naik * 0.08]}>{adaTinggi && <Pohon />}</group>}
      {fakeVis && (
        <group>
          <group position={[0, fakeY, 0]}><Pohon palsu /></group>
          <group position={[-4.5, fakeY + 9 + 15, -2]} rotation={[0, -0.35, 0.05]}>
            <Balon />
            <mesh position={[4.5, -4 - 7.2, 2]} visible={false}><boxGeometry args={[0.1, 0.1, 0.1]} /></mesh>
          </group>
          <mesh position={[0, fakeY + 9 + 3.6, -0.9]} rotation={[0.12, 0, 0.15]}><cylinderGeometry args={[0.012, 0.012, 14, 5]} /><meshBasicMaterial color="#5a4a38" /></mesh>
        </group>
      )}
      <Serpih f={f} /><Debu f={f} />
      <Char2D pos={[lerp(2.25, 1.55, ease((f - 56) / 14)), 0, 0.2]} yaw={yawInggris(f)} pose={poseBrit(f)} />
      {/* balon jauh */}
      {[[40, 60, -90], [-60, 74, -40]].map((p, i) => (<mesh key={i} position={p as [number, number, number]} scale={[4, 1.5, 1.5]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#c8a468" /></mesh>))}
      {/* parit Jerman */}
      <PanelParit />
      <Karung n={30} z={GZ + 0.1} y0={1.62} rows={4} w={40} />
      <Karung n={5} z={GZ - 5.2} y0={0.05} rows={1} w={9} skala={1.6} />
      <Peti pos={[-1.3, 0.29, GZ - 2.6]} /><Peti pos={[-1.3, 0.87, GZ - 2.6]} />
      <Peti pos={[1.0, 0.29, GZ - 2.6]} />
      <Tangga pos={[-3.0, 0.05, GZ - 1.2]} />
      <Char2D pos={[-1.3, 1.16, GZ - 2.6]} yaw={Math.PI + 0.35} pose={poseJermanKiri(f)} />
      <Char2D pos={[1.0, 0.58, GZ - 2.6]} yaw={Math.PI - 0.2} pose={poseJermanKanan(f)} />
    </group>
  );
};

const Cahaya: React.FC<{ f: number }> = ({ f }) => {
  const foc: [number, number, number] = f < 180 ? [0, 0, 0] : [0, 1, GZ];
  const ref = useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => { const l = ref.current; if (l) { l.target.position.set(...foc); l.target.updateMatrixWorld(); } });
  return (
    <>
      <hemisphereLight args={["#aab8e8", "#9a7a70", 1.5]} />
      <ambientLight intensity={0.25} color="#cdb8c8" />
      <directionalLight ref={ref} color="#ffe0b4" intensity={4.2} position={[foc[0] + 24, foc[1] + 11, foc[2] + 10]} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={80} shadow-bias={-0.0004} />
    </>
  );
};

/* ------------------------------------------------------------- subtitle */
const KATA = ["He cut", "a tree", "battlefield,", "battlefield,", "a fake", "one in", "its place.", "You see,", "between", "the two", "trenches,", "trenches,", "a strip", "of mud", "nothing's", "alive", "except", "dead", "tree.", "anybody"];
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const i = Math.min(KATA.length - 1, Math.floor(f / 15)), u = f - i * 15;
  const pop = spring({ frame: u, fps: FPS, config: { damping: 14, stiffness: 260 }, durationInFrames: 8 });
  const fs = 1080 * (40 / 576);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: "70.3%", transform: `translateY(-50%) scale(${0.82 + 0.18 * pop})`, textAlign: "center", fontFamily: "'Arial Black','Inter',Arial,sans-serif", fontWeight: 900, fontSize: fs, color: "#fff", WebkitTextStroke: `${fs * 0.2}px #000`, paintOrder: "stroke fill", letterSpacing: 0.5, textShadow: "0 4px 0 rgba(0,0,0,.35)" }}>
      {KATA[i]}
    </div>
  );
};

/* ------------------------------------------------------------- komposisi */
export const Tiruan10s: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const fade = interpolate(f, [285, 299], [0, 0.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#2a2a44", filter: "saturate(1.18) contrast(1.07)" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 80, near: 0.1, far: 900, position: [0, 1, 5] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.3 }}>
        <fogExp2 attach="fog" args={["#b8c0e0", 0.0022]} />
        <Kamera f={f} />
        <Cahaya f={f} />
        <Dunia f={f} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,10,30,.38) 100%)", pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: `rgba(240,235,250,${fade})`, pointerEvents: "none" }} />
      <Subtitle f={f} />
    </AbsoluteFill>
  );
};
