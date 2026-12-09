/* ================================================================== */
/* UJI GAYA ACUAN "Tank Doormat" — klip 10 dtk @30 fps.                */
/* Menguji standar baru (rules/README.md 12 syarat, gaya-sinematik.md): */
/* frame 0 in medias res, kamera terbang + banking + guncangan hanya   */
/* saat benturan, golden hour + IBL langit + AO + kabut, aset gaya     */
/* acuan (.glb dari blender/), tokoh kapsul bergaris tinta + wajah 2D, */
/* cipratan lumpur, gag teks diegetik, subtitle pop 1–3 kata.          */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "./cinepost";
import { useGlbScene } from "../../engine/glbLoader";
import { getSoftPuffTex } from "../../engine/fx";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import TIMING from "./data/timing.json";
import { AirParit, Awan, Bunga, Genangan, JejakRantai, Kerikil, Pohon, Riak, Rumput, Semak, Tebing, tataAlam, texTanahHD, texTebingHD } from "./alam";

// font lokal (unduhan Google Fonts, OFL) — browser render tidak bisa memuat fonts.gstatic.com lewat proxy
const fontFamily = "PoppinsXB";
const fontHandle = typeof document !== "undefined" ? delayRender("font Poppins") : null;
if (typeof document !== "undefined") {
  const ff = new FontFace(fontFamily, `url(${staticFile("fonts/Poppins-ExtraBold.woff2")}) format("woff2")`, { weight: "800" });
  ff.load().then((x) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(x); continueRender(fontHandle!); }).catch(() => continueRender(fontHandle!));
}

export const UJI_ACUAN_FRAMES: number = TIMING.total;
/** frame video -> frame desain (adegan direntangkan di antara jangkar narasi, lihat build_uji_acuan.py) */
const toDesign = (fv: number) => {
  const A = TIMING.anchors as number[][];
  for (let i = 1; i < A.length; i++) if (fv <= A[i][1]) return A[i - 1][0] + ((fv - A[i - 1][1]) / Math.max(1, A[i][1] - A[i - 1][1])) * (A[i][0] - A[i - 1][0]);
  return A[A.length - 1][0];
};
const FPS = 30;
const IMPACT = 28; // hidung tank menghantam lumpur (0,93 dtk)
const REAR_DROP = 37; // ekor tank jatuh
const DECK_Y = -2.2 + 1.55; // tinggi spatbor tank di parit = jalan pasukan

/* ---------------------------------------------------------------- util */
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Catmull-Rom per komponen di antara keyframe [frame, ...nilai]. */
export function spline(keys: number[][], f: number): number[] {
  if (f <= keys[0][0]) return keys[0].slice(1);
  const n = keys.length;
  if (f >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (keys[i + 1][0] < f) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const t = (f - k1[0]) / (k2[0] - k1[0]);
  const t2 = t * t, t3 = t2 * t;
  return k1.slice(1).map((_, j) => {
    const p0 = k0[j + 1], p1 = k1[j + 1], p2 = k2[j + 1], p3 = k3[j + 1];
    const m1 = ((p2 - p0) / Math.max(1, k2[0] - k0[0])) * (k2[0] - k1[0]);
    const m2 = ((p3 - p1) / Math.max(1, k3[0] - k1[0])) * (k2[0] - k1[0]);
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
  });
}

/* ---------------------------------------------------------------- tekstur kanvas bergaya lukis */
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}
const blotch = (c: CanvasRenderingContext2D, n: number, cols: string[], rmin: number, rmax: number, seed: number, a = 0.35) => {
  for (let i = 0; i < n; i++) {
    const x = rnd(seed + i) * c.canvas.width, y = rnd(seed + i * 3.1) * c.canvas.height, r = lerp(rmin, rmax, rnd(seed + i * 7.7));
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, cols[i % cols.length]);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
};
const texTanah = () => canvasTex(1024, 1024, (c) => {
  c.fillStyle = "#c99b5f";
  c.fillRect(0, 0, 1024, 1024);
  blotch(c, 140, ["#b9884e", "#d8ae72", "#a97c46", "#cfa468"], 40, 160, 3);
  blotch(c, 400, ["#9a7344", "#e2bd85"], 3, 9, 11, 0.6); // kerikil lukis
}, [10, 10]);
const texTebing = () => canvasTex(512, 512, (c) => {
  const bands = ["#a8693c", "#b87c4a", "#9c6038", "#c08c58", "#946038", "#ad7446", "#8a5634"];
  let y = 0, i = 0;
  while (y < 512) { const hh = 30 + rnd(i) * 60; c.fillStyle = bands[i % bands.length]; c.fillRect(0, y, 512, hh + 2); y += hh; i++; }
  blotch(c, 120, ["#6e3a1c", "#e0a060"], 2, 7, 5, 0.7);
}, [12, 1]);
const texWelcome = () => canvasTex(1024, 256, (c) => {
  c.clearRect(0, 0, 1024, 256);
  c.font = "900 170px Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "rgba(240,236,220,0.92)";
  c.fillText("WELCOME", 512, 136);
  c.globalCompositeOperation = "destination-out"; // cat terkelupas
  for (let i = 0; i < 260; i++) { c.globalAlpha = 0.5; c.fillRect(rnd(i) * 1024, rnd(i * 2.3) * 256, 3 + rnd(i * 5) * 10, 2 + rnd(i * 9) * 5); }
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
});
const texRumput = () => canvasTex(128, 128, (c) => {
  c.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) {
    const x = 20 + rnd(i) * 88, h = 50 + rnd(i * 3) * 70, lean = (rnd(i * 7) - 0.5) * 40;
    c.strokeStyle = ["#8f8a3c", "#a59c4a", "#7a7a34", "#b8a85a"][i % 4];
    c.lineWidth = 3 + rnd(i * 2) * 3;
    c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h); c.stroke();
  }
});

/* ---------------------------------------------------------------- langit + IBL golden hour */
export const SKY_FRAG = `varying vec3 vP; uniform vec3 uSun; uniform float uDisc;
void main(){ vec3 d = normalize(vP); float h = clamp(d.y, -0.1, 1.0);
  vec3 hor = vec3(0.98,0.78,0.55), zen = vec3(0.38,0.62,0.90);
  vec3 c = mix(hor, zen, pow(clamp(h,0.0,1.0), 0.55));
  float s = max(dot(d, normalize(uSun)), 0.0); c += vec3(1.0,0.75,0.45) * (pow(s, 400.0) * uDisc + pow(s, 8.0) * 0.25);
  gl_FragColor = vec4(c, 1.0); }`;
const SUN_DIR: Vec3 = [-0.55, 0.36, -0.75]; // elevasi ±21°, dari depan-kiri (bayangan panjang ke arah kamera)
export const skyMat = (disc = 4.0) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uSun: { value: new THREE.Vector3(...SUN_DIR) }, uDisc: { value: disc } },
  vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: SKY_FRAG,
});
export function useSkyEnv() {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat(0.6)));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: "#a8814e" }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -2; sc.add(ground);
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(sc, 0.02).texture;
    pm.dispose();
    return t;
  }, [gl]);
}

/* ---------------------------------------------------------------- aset glb gaya acuan */
export const Glb: React.FC<{ path: string; position?: Vec3; rotation?: Vec3; scale?: number; children?: React.ReactNode }> = ({ path, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, children }) => {
  const sc = useGlbScene(path);
  const obj = useMemo(() => sc?.clone(true), [sc]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {obj && <primitive object={obj} />}
      {children}
    </group>
  );
};
const K = "models/kit/gaya-acuan/";

/* ---------------------------------------------------------------- tokoh kapsul bergaris tinta */
type Expr = "datar" | "sombong" | "senang" | "kaget";
const faceCache = new Map<string, THREE.CanvasTexture>();
function faceTex(expr: Expr, mouth: number, blink: boolean) {
  const key = `${expr}${Math.round(mouth * 3)}${blink}`;
  let t = faceCache.get(key);
  if (t) return t;
  t = canvasTex(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.strokeStyle = c.fillStyle = "#1b1410";
    c.lineCap = "round";
    // alis tebal
    c.lineWidth = 11;
    const browL = expr === "sombong" ? [70, 92, 112, 98] : expr === "kaget" ? [72, 78, 112, 72] : [72, 90, 112, 88];
    const browR = expr === "sombong" ? [144, 80, 186, 74] : expr === "kaget" ? [144, 72, 184, 78] : [144, 88, 184, 90];
    [browL, browR].forEach((b) => { c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[2], b[3]); c.stroke(); });
    // mata
    [[92, 120], [164, 120]].forEach(([x, y]) => {
      if (blink || expr === "senang") { c.lineWidth = 8; c.beginPath(); c.arc(x, y + 4, 14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); return; }
      if (expr === "sombong") { c.lineWidth = 8; c.beginPath(); c.moveTo(x - 17, y); c.lineTo(x + 17, y); c.stroke(); c.beginPath(); c.arc(x, y, 9, 0, Math.PI); c.fill(); return; }
      const r = expr === "kaget" ? 13 : 10;
      c.beginPath(); c.ellipse(x, y, r, r * 1.25, 0, 0, Math.PI * 2); c.fill();
    });
    // mulut
    c.lineWidth = 8;
    if (mouth > 0.15) {
      c.fillStyle = "#3a1a14";
      c.beginPath(); c.ellipse(128, 178, 22, 6 + mouth * 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if (expr === "sombong") { c.beginPath(); c.moveTo(108, 180); c.quadraticCurveTo(140, 186, 156, 168); c.stroke(); }
    else if (expr === "senang") { c.beginPath(); c.arc(128, 160, 26, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); }
    else if (expr === "kaget") { c.beginPath(); c.ellipse(128, 180, 10, 14, 0, 0, Math.PI * 2); c.stroke(); }
    else { c.beginPath(); c.moveTo(110, 178); c.lineTo(146, 178); c.stroke(); }
  });
  faceCache.set(key, t);
  return t;
}
export const INK = new THREE.MeshBasicMaterial({ color: "#14100c", side: THREE.BackSide });
export const Inked: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; k?: number; ky?: number; position?: Vec3; rotation?: Vec3; scale?: Vec3 }> = ({ geo, mat, k = 1.07, ky, position, rotation, scale }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh geometry={geo} material={mat} castShadow receiveShadow />
    <mesh geometry={geo} material={INK} scale={[k, ky ?? k, k]} />
  </group>
);
const GEO = {
  body: new THREE.CapsuleGeometry(0.22, 0.36, 8, 20),
  head: new THREE.SphereGeometry(0.25, 28, 20),
  limb: new THREE.CylinderGeometry(0.03, 0.03, 1, 10),
  beret: new THREE.SphereGeometry(0.2, 20, 10),
  helm: new THREE.SphereGeometry(0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  brim: new THREE.CylinderGeometry(0.33, 0.33, 0.03, 24),
  face: new THREE.PlaneGeometry(0.42, 0.42),
  mug: new THREE.CylinderGeometry(0.05, 0.045, 0.1, 14),
};
const matCache = new Map<string, THREE.MeshStandardMaterial>();
export const toonMat = (c: string, r = 0.75) => { const k = c + r; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r })); return matCache.get(k)!; };

type Soldier = { body: string; hat: "beret" | "helm"; expr: Expr; mouth?: number; blink?: boolean; walk?: number; wave?: number; mug?: boolean; half?: boolean };
const Kapsul: React.FC<{ s: Soldier; position: Vec3; rotY?: number; bob?: number }> = ({ s, position, rotY = 0, bob = 0 }) => {
  const w = s.walk ?? -1; // fase jalan (radian) atau -1 = berdiri
  const sw = w >= 0 ? Math.sin(w) * 0.55 : 0;
  const lift = w >= 0 ? Math.abs(Math.cos(w)) * 0.04 : 0;
  const face = useMemo(() => new THREE.MeshBasicMaterial({ map: faceTex(s.expr, s.mouth ?? 0, !!s.blink), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [s.expr, s.mouth, s.blink]);
  const body = toonMat(s.body);
  const limb = toonMat("#3d3a2c");
  const arm = s.wave ?? 0;
  return (
    <group position={[position[0], position[1] + lift + bob, position[2]]} rotation={[0, rotY, 0]}>
      {!s.half && (
        <>
          <Inked geo={GEO.limb} mat={limb} k={1.5} ky={1.03} position={[-0.09, 0.2, 0]} rotation={[sw, 0, 0]} scale={[1, 0.42, 1]} />
          <Inked geo={GEO.limb} mat={limb} k={1.5} ky={1.03} position={[0.09, 0.2, 0]} rotation={[-sw, 0, 0]} scale={[1, 0.42, 1]} />
        </>
      )}
      <group position={[0, 0.8, 0]} rotation={[0, 0, Math.sin(w) * 0.04]}>
        <Inked geo={GEO.body} mat={body} k={1.06} />
        <Inked geo={GEO.limb} mat={limb} k={1.5} ky={1.03} position={[-0.25, 0.02, 0.02]} rotation={[-sw * 0.8, 0, 0.25]} scale={[1, 0.4, 1]} />
        <group position={[0.25, 0.14, 0.02]} rotation={[-sw * 0.8 - arm * 2.2, 0, -0.25 - arm * 0.3]}>
          <Inked geo={GEO.limb} mat={limb} k={1.5} ky={1.03} position={[0, -0.18, 0]} scale={[1, 0.4, 1]} />
          {s.mug && <Inked geo={GEO.mug} mat={toonMat("#efe9dc", 0.4)} k={1.12} position={[0, -0.38, 0.06]} />}
        </group>
        <group position={[0, 0.58, 0]}>
          <Inked geo={GEO.head} mat={toonMat("#fbf7ee", 0.6)} k={1.05} />
          <mesh geometry={GEO.face} material={face} position={[0, 0.0, 0.252]} />
          {s.hat === "beret" ? (
            <Inked geo={GEO.beret} mat={toonMat("#2a2b26")} k={1.07} position={[0.04, 0.2, -0.02]} rotation={[0.1, 0, -0.25]} scale={[1.35, 0.38, 1.3]} />
          ) : (
            <>
              <Inked geo={GEO.helm} mat={toonMat("#556142", 0.6)} k={1.05} position={[0, 0.08, 0]} />
              <Inked geo={GEO.brim} mat={toonMat("#556142", 0.6)} k={1.05} position={[0, 0.09, 0]} />
            </>
          )}
        </group>
      </group>
      {/* bayangan kontak lembut */}
      {!s.half && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <circleGeometry args={[0.34, 24]} />
          <meshBasicMaterial color="#2a1c10" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- tank A: jatuh ke parit (in medias res) */
const TANK_KEYS = [
  [0, -0.05, -5.6, 13],
  [16, -1.0, -3.0, 21],
  [IMPACT, -2.05, -0.6, 7],
  [REAR_DROP, -2.25, -0.15, -2.5],
  [46, -2.2, 0, 0.6],
  [56, -2.2, 0, 0],
];
const tankPose = (f: number) => { const [y, z, pitch] = spline(TANK_KEYS, f); return { y, z, pitch: (pitch * Math.PI) / 180 }; };

/* ---------------------------------------------------------------- partikel lumpur & debu */
const MUD_GEO = new THREE.IcosahedronGeometry(1, 1);
const MUD_MAT = new THREE.MeshStandardMaterial({ color: "#6a4a2a", roughness: 0.12, transparent: true, opacity: 0.92 });
export const Cipratan: React.FC<{ f: number; t0: number; at: Vec3; n: number; power: number; seed: number }> = ({ f, t0, at, n, power, seed }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const t = (f - t0) / FPS;
  const m = new THREE.Matrix4();
  React.useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * Math.PI * 2, el = 0.5 + rnd(seed + i * 2.7) * 0.9;
      const v = power * (0.5 + rnd(seed + i * 4.1) * 0.8);
      const vx = Math.cos(a) * Math.cos(el) * v * 0.8, vz = Math.sin(a) * Math.cos(el) * v * 0.55 + v * 0.35, vy = Math.sin(el) * v * 1.3;
      const tt = Math.max(0, t - rnd(seed + i * 9.3) * 0.08);
      let y = at[1] + vy * tt - 4.9 * tt * tt;
      const landed = y < at[1];
      y = Math.max(at[1], y);
      const r = (0.018 + Math.pow(rnd(seed + i * 6.6), 2) * 0.06) * (landed ? 0.6 : 1) * (t < 0 ? 0 : 1) * (t > 2.2 ? 0 : 1);
      const stretch = landed ? 0.4 : 1 + Math.min(1.5, Math.abs(vy - 9.8 * tt) * 0.06);
      m.compose(new THREE.Vector3(at[0] + vx * tt, y, at[2] + vz * tt), new THREE.Quaternion(), new THREE.Vector3(r, r * stretch, r));
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[MUD_GEO, MUD_MAT, n]} castShadow />;
};
/** mahkota cipratan: dinding air terbuka yang naik, melebar, lalu runtuh */
export const Mahkota: React.FC<{ f: number; t0: number; at: Vec3; size?: number }> = ({ f, t0, at, size = 1 }) => {
  const t = (f - t0) / FPS;
  if (t < 0 || t > 1.1) return null;
  const up = Math.sin(Math.min(1, t / 0.9) * Math.PI);
  const r = (0.9 + t * 2.4) * size;
  return (
    <mesh position={[at[0], at[1] + (1.4 * up * size) / 2, at[2]]} scale={[r, Math.max(0.02, 1.4 * up * size), r * 0.75]}>
      <cylinderGeometry args={[1.0, 0.7, 1, 40, 4, true]} />
      <meshStandardMaterial color="#7a5a36" roughness={0.1} transparent opacity={0.75 * (1 - t / 1.1)} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};
/** gelombang lumpur: cincin yang mengembang & meluruh di sekitar titik hantam */
const Gelombang: React.FC<{ f: number; t0: number; at: Vec3 }> = ({ f, t0, at }) => {
  const t = (f - t0) / FPS;
  if (t < 0 || t > 2) return null;
  const r = 0.6 + t * 3.2;
  return (
    <group position={at}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} scale={[r, r * 0.6, 1]}>
        <ringGeometry args={[0.8, 1.0, 48]} />
        <meshStandardMaterial color="#6b4a2a" roughness={0.2} transparent opacity={0.85 * (1 - t / 2)} />
      </mesh>
      <mesh position={[0, 0.25 * Math.max(0, 1 - t * 1.5), 0.4]} scale={[2.8 + t, Math.max(0.01, 0.7 * (1 - t * 1.4)), 0.5]}>
        <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#5f4126" roughness={0.3} />
      </mesh>
    </group>
  );
};
export const Debu: React.FC<{ f: number; t0: number; at: Vec3; n?: number; size?: number; color?: string; seed?: number }> = ({ f, t0, at, n = 10, size = 1.6, color = "#d8b88a", seed = 1 }) => {
  const tex = useMemo(() => getSoftPuffTex(), []);
  const t = (f - t0) / FPS;
  if (t < 0 || t > 3) return null;
  return (
    <group position={at}>
      {Array.from({ length: n }, (_, i) => {
        const a = rnd(seed + i) * Math.PI * 2, sp = 0.6 + rnd(seed + i * 3) * 1.2;
        const s = size * (0.5 + t * 0.9) * (0.7 + rnd(seed + i * 5) * 0.6);
        return (
          <sprite key={i} position={[Math.cos(a) * sp * t * 1.2, 0.3 + t * (0.5 + rnd(seed + i * 7) * 0.6), Math.sin(a) * sp * t * 1.2]} scale={[s, s, 1]}>
            <spriteMaterial map={tex} color={color} transparent opacity={0.55 * (1 - t / 3)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- dunia: parit, tanah, latar */
const TRENCH_HALF = 4.4, TRENCH_DEPTH = 2.4;
const Dunia: React.FC<{ f: number }> = ({ f }) => {
  const tanah = useMemo(texTanahHD, []);
  const tebing = useMemo(texTebingHD, []);
  const sky = useMemo(() => skyMat(4.0), []);
  const L = useMemo(() => tataAlam(TRENCH_HALF), []);
  return (
    <group>
      <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
      <Awan f={f} />
      {/* tanah dua sisi parit: tekstur lukis 2K + bump */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, s * (TRENCH_HALF + 0.3 + 100)]} receiveShadow>
          <planeGeometry args={[400, 200]} />
          <meshStandardMaterial map={tanah.col} bumpMap={tanah.bump} bumpScale={2.5} roughness={0.93} />
        </mesh>
      ))}
      <JejakRantai x={[-1.33, 1.33]} z0={-40} z1={-TRENCH_HALF - 0.4} />
      <Genangan spots={L.genangan} />
      <Kerikil spots={L.kerikil} />
      {/* tebing parit tak rata, basah di bawah */}
      <Tebing side={-1} half={TRENCH_HALF} depth={TRENCH_DEPTH} tex={tebing} />
      <Tebing side={1} half={TRENCH_HALF} depth={TRENCH_DEPTH} tex={tebing} />
      {/* air parit berlumpur: pantulan nyata + riak bergerak */}
      <AirParit f={f} y={-1.92} width={TRENCH_HALF * 2 + 0.8} sun={SUN_DIR} />
      <Rumput f={f} spots={L.ilalang} ilalang />
      {/* vegetasi: pohon bulat + cemara, semak, rumput, bunga */}
      <Pohon trees={L.trees} />
      <Semak spots={L.semak} />
      <Rumput f={f} spots={L.rumput} />
      <Bunga spots={L.bunga} />
      {[-70, -20, 35, 90].map((x, i) => (
        <mesh key={i} position={[x, -6, -120 - i * 10]} scale={[60, 16 + i * 3, 20]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#8d9a6a" roughness={1} /></mesh>
      ))}
      {[-50, 10, 70].map((x, i) => (
        <mesh key={`n${i}`} position={[x, -7, 130 + i * 8]} scale={[55, 15 + i * 2, 20]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#93a070" roughness={1} /></mesh>
      ))}
      {/* properti gaya acuan di bibir parit */}
      <Glb path={K + "karung_pasir.glb"} position={[-6.5, 0, -TRENCH_HALF - 0.9]} />
      <Glb path={K + "karung_pasir.glb"} position={[-4.6, 0, -TRENCH_HALF - 0.9]} rotation={[0, 0.1, 0]} />
      <Glb path={K + "karung_pasir.glb"} position={[5.2, 0, -TRENCH_HALF - 0.9]} rotation={[0, -0.05, 0]} />
      <Glb path={K + "karung_pasir.glb"} position={[6.2, 0, TRENCH_HALF + 0.9]} rotation={[0, Math.PI, 0]} />
      <Glb path={K + "peti_kayu.glb"} position={[-3.2, 0, -TRENCH_HALF - 2.4]} rotation={[0, 0.3, 0]} />
      <Glb path={K + "peti_kayu.glb"} position={[-3.0, 0.68, -TRENCH_HALF - 2.4]} rotation={[0, 0.1, 0]} />
      <Glb path={K + "kotak_amunisi.glb"} position={[-2.2, 0, -TRENCH_HALF - 1.6]} rotation={[0, -0.5, 0]} />
      <Glb path={K + "drum.glb"} position={[3.4, 0, -TRENCH_HALF - 2.0]} />
      <Glb path={K + "drum.glb"} position={[4.1, 0, -TRENCH_HALF - 2.3]} rotation={[0, 1, 0]} />
      <Glb path={K + "batu.glb"} position={[2.2, 0, TRENCH_HALF + 1.6]} rotation={[0, 2, 0]} />
      <Glb path={K + "batu.glb"} position={[-5.5, 0, TRENCH_HALF + 2.8]} rotation={[0, 0.7, 0]} scale={1.4} />
      <Glb path={K + "peti_kayu.glb"} position={[-2.6, 0, TRENCH_HALF + 2.0]} rotation={[0, -0.4, 0]} />
      {[-9, -7.6, -6.2, -4.8].map((x, i) => <Glb key={i} path={K + "tiang_pagar.glb"} position={[x + 7.5, 0, -14 - i * 0.1]} rotation={[0, 0.05 * i, 0]} />)}
    </group>
  );
};

/* ---------------------------------------------------------------- jadwal kamera (frame, pos xyz, look xyz, fov, roll) */
const CAM: number[][] = [
  // hook: kamera di depan-samping parit, tank menukik ke arah kamera; miring karena kamera berbelok
  [0, 6.5, 1.6, 6.5, 0, -0.2, -4.2, 38, -10],
  [IMPACT, 5.5, 3.2, 8.5, 0, -1.5, 2.5, 38, -4],
  [50, 5.0, 2.4, 7.4, -0.2, -0.6, 0.8, 34, 0],
  // dorong masuk ke komandan di palka (close-up, tanpa miring)
  [95, 0.8, 1.4, 2.6, -0.42, 1.25, -0.05, 26, 0],
  [120, 0.6, 1.45, 2.2, -0.42, 1.25, -0.05, 26, 0],
  // crane naik + orbit: gag WELCOME di dek & pasukan datang
  [165, 6.5, 7.5, 6.0, 0, -0.6, -1.5, 38, 10],
  [205, 4.5, 10.5, -7.5, 0.3, -0.6, -2.6, 38, 6],
  // rendah di depan pasukan yang menyeberang, lalu naik 3/4 untuk punchline (diam ±1 dtk)
  [245, 4.0, 1.0, 2.2, 1.3, -0.3, -2.8, 34, -5],
  [262, 5.0, 4.8, 4.8, 0.7, -0.5, -1.2, 40, 0],
  [300, 4.7, 4.6, 4.4, 0.7, -0.4, -1.2, 39, 0],
];
const camAt = (f: number) => {
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(CAM, f);
  return { pos: [px, py, pz] as Vec3, look: [lx, ly, lz] as Vec3, fov, roll };
};
/** guncangan hanya saat benturan: ±3–5% tinggi frame, meluruh 0,2–0,4 dtk */
const shakeAt = (f: number): Vec3 => {
  let x = 0, y = 0;
  for (const [t0, amp] of [[IMPACT, 0.16], [REAR_DROP, 0.08]] as const) {
    const d = f - t0;
    if (d < 0 || d > 12) continue;
    const e = amp * Math.exp(-d / 3.2);
    x += Math.sin(d * 2.7) * e;
    y += Math.cos(d * 3.4) * e;
  }
  return [x, y, 0];
};

/* ---------------------------------------------------------------- pasukan menyeberang */
const SQUAD: Soldier[] = [
  { body: "#6f7b4a", hat: "helm", expr: "senang" },
  { body: "#7b7550", hat: "beret", expr: "datar" },
  { body: "#66744a", hat: "helm", expr: "senang" },
  { body: "#7a8250", hat: "beret", expr: "datar" },
];
const squadPos = (f: number, i: number) => {
  const t = (f - 150 - i * 24) / FPS;
  const z = -7.8 + Math.max(0, t) * 1.7;
  // papan titian dari bibir parit turun ke spatbor tank, naik lagi di seberang
  const y = Math.abs(z) > 4.6 ? 0 : Math.abs(z) < 3.4 ? DECK_Y : lerp(DECK_Y, 0, (Math.abs(z) - 3.4) / 1.2);
  return { pos: [1.33 + Math.sin(i * 2) * 0.05, y, z] as Vec3, walk: t > 0 ? t * 9.2 + i : -1, bob: t > 0 ? Math.abs(Math.sin(t * 9.2 + i)) * 0.03 : 0 };
};

/* ---------------------------------------------------------------- subtitle pop 1–3 kata + aksen kuning */
type Chunk = { t: string; a: number; b: number; key?: string };
const KEYS = ["sengaja", "rencananya", "jembatan", "keset"];
const norm = (w: string) => w.toLowerCase().replace(/[.,!?…:]+$/, "");
/** potongan 1–3 kata dari timestamp narasi: kata kunci berdiri sendiri, potong setelah tanda baca */
const SUBS: Chunk[] = (() => {
  const W = TIMING.words as { w: string; from: number; to: number }[];
  const out: Chunk[] = [];
  let cur: typeof W = [];
  const flush = () => { if (cur.length) { const k = cur.find((x) => KEYS.includes(norm(x.w))); out.push({ t: cur.map((x) => x.w).join(" "), a: cur[0].from, b: 0, key: k?.w }); cur = []; } };
  W.forEach((x) => {
    const isKey = KEYS.includes(norm(x.w));
    if (isKey || cur.length >= 2 || (cur.length === 1 && cur[0].w.length + x.w.length > 16)) flush();
    cur.push(x);
    if (isKey || /[.,!?…:]$/.test(x.w)) flush();
  });
  flush();
  out.forEach((c, i) => { c.b = i + 1 < out.length ? out[i + 1].a : TIMING.total; });
  return out;
})();
const Subtitle: React.FC = () => {
  const f = useCurrentFrame();
  const c = SUBS.find((s) => f >= s.a && f < s.b);
  if (!c) return null;
  const pop = interpolate(f - c.a, [0, 3], [1.18, 1], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) * (1 - x) });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1300, textAlign: "center", transform: `scale(${pop})`, transformOrigin: "50% 50%" }}>
        {c.t.split(" ").map((w, i) => {
          const isKey = c.key === w;
          const k = isKey ? clamp01((f - c.a) / 8) * (1 - clamp01((f - (c.b - 9)) / 9)) : 0;
          const col = `rgb(${lerp(255, 255, k)},${lerp(255, 214, k)},${lerp(255, 40, k)})`;
          return (
            <span key={i} style={{ fontFamily, fontWeight: 800, fontSize: 86, color: col, margin: "0 12px", WebkitTextStroke: "7px #16110c", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.35)" }}>
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const tp = tankPose(f);
  const welcome = useMemo(texWelcome, []);
  const blink = Math.floor(f) % 97 > 92;
  const fv = useCurrentFrame();
  const talk = (TIMING.words as { from: number; to: number }[]).some((w, i) => i >= 7 && i <= 10 && fv >= w.from && fv < w.to) ? Math.abs(Math.sin(fv * 1.3)) * 0.9 : 0;
  // grading per babak: netral dingin di hook -> keemasan saat reveal
  const warm = smooth((f - 40) / 110);
  const nose: Vec3 = [0, -1.9, 3.3];
  const rear: Vec3 = [0, -1.9, -3.7];
  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={["#f0c999", 0.0072]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.9]} />
      <directionalLight
        position={[SUN_DIR[0] * 40, SUN_DIR[1] * 40, SUN_DIR[2] * 40]}
        intensity={4.0}
        color="#ffc98c"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <Dunia f={f} />
      {/* tank A + komandan + gag teks diegetik */}
      <group position={[0, tp.y, tp.z]} rotation={[tp.pitch, 0, 0]}>
        <Glb path={K + "tank.glb"}>
          <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[0, 2.035, -2.0]}>
            <planeGeometry args={[2.0, 0.55]} />
            <meshStandardMaterial map={welcome} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-2} depthWrite={false} />
          </mesh>
          <Kapsul s={{ body: "#6a6e48", hat: "beret", expr: f < IMPACT + 6 ? "kaget" : f > 262 ? "senang" : "sombong", mouth: talk, blink, mug: true, half: true, wave: f > 262 ? smooth((f - 262) / 8) : 0 }} position={[-0.42, 2.1, -0.05]} rotY={0.5} />
        </Glb>
      </group>
      <Cipratan f={f} t0={IMPACT} at={nose} n={180} power={6.4} seed={3} />
      <Mahkota f={f} t0={IMPACT} at={[0, -1.92, 3.4]} size={1.3} />
      <Mahkota f={f} t0={REAR_DROP} at={[0, -1.92, -3.6]} size={0.8} />
      <Riak f={f} from={REAR_DROP + 14} at={[[1.75, -1.92, -1.8], [-1.75, -1.92, 1.4], [0.4, -1.92, 3.95], [-0.5, -1.92, -3.85]]} period={42} />
      <Cipratan f={f} t0={REAR_DROP} at={rear} n={90} power={4.0} seed={17} />
      <Gelombang f={f} t0={IMPACT} at={[0, -1.95, 3.6]} />
      <Debu f={f} t0={IMPACT - 1} at={[0, -1.7, 3.2]} n={14} size={2.0} color="#cdb08a" seed={5} />
      <Debu f={f} t0={0} at={[0, 0, -8.5]} n={8} size={1.8} seed={9} />
      {/* papan titian kayu bibir parit -> spatbor tank */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[1.33, DECK_Y / 2 - 0.04, sd * 4.0]} rotation={[sd * Math.atan2(-DECK_Y, 1.2), 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.06, 1.36]} />
          <meshStandardMaterial color="#9b7248" roughness={0.85} />
        </mesh>
      ))}
      {/* pasukan menyeberangi "jembatan" */}
      {SQUAD.map((s, i) => {
        const p = squadPos(f, i);
        const near = Math.abs(p.pos[2]) < TRENCH_HALF;
        return <Kapsul key={i} s={{ ...s, walk: p.walk, blink: (f + i * 31) % 89 > 84, expr: near && f > 255 ? "senang" : s.expr }} position={p.pos} bob={p.bob} />;
      })}
      <CinePost
        look={{
          exposure: 1.1,
          env: 0.55,
          envMap: env,
          ao: 1.7,
          aoRadius: 1.1,
          bloom: 0.22,
          dof: { focus: cam.look, range: cam.fov < 28 ? 3.2 : 9, blur: cam.fov < 28 ? 4.2 : 2.6 },
          vignette: { offset: 0.32, darkness: 0.38 },
          grade: { shadows: "#3c4c70", highlights: warm > 0.5 ? "#ffd49a" : "#f4e6cc", amount: 0.18 + warm * 0.22 },
        }}
      />
    </>
  );
};

export const UjiAcuan: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = toDesign(useCurrentFrame());
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 34, near: 0.1, far: 900, position: [7.5, 0.6, -9.5] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Subtitle />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile("audio/uji_acuan.wav")} />}
    </AbsoluteFill>
  );
};

export const UJI_ACUAN_PICKS = [0, 14, 28, 31, 40, 70, 110, 150, 185, 215, 245, 285];
export const PratinjauUjiAcuan: React.FC = () => (
  <AbsoluteFill>
    {UJI_ACUAN_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={UJI_ACUAN_FRAMES} layout="none">
        <SeqGate i={i}>
          <UjiAcuan withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
/** hanya tampilkan urutan ke-i saat frame komposisi pratinjau = i */
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === UJI_ACUAN_PICKS[i] ? <>{children}</> : null;
};
