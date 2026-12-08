/* ================================================================== */
/* Kit bersama gaya acuan "Tank Doormat" (dipakai ulang semua video   */
/* baru): font lokal, util & spline, tekstur kanvas, langit + IBL,     */
/* Glb, tokoh kapsul bergaris tinta, partikel cipratan/debu, linimasa  */
/* ikut narasi (toDesign) & subtitle pop 1–3 kata.                     */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGlbScene } from "../../engine/glbLoader";
import { getSoftPuffTex } from "../../engine/fx";
import type { Vec3 } from "../../engine/types";

export const FPS = 30;
// font lokal (unduhan Google Fonts, OFL) — browser render tidak bisa memuat fonts.gstatic.com lewat proxy
export const fontFamily = "PoppinsXB";
export const fontHandle = typeof document !== "undefined" ? delayRender("font Poppins") : null;
if (typeof document !== "undefined") {
  const ff = new FontFace(fontFamily, `url(${staticFile("fonts/Poppins-ExtraBold.woff2")}) format("woff2")`, { weight: "800" });
  ff.load().then((x) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(x); continueRender(fontHandle!); }).catch(() => continueRender(fontHandle!));
}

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
export const blotch = (c: CanvasRenderingContext2D, n: number, cols: string[], rmin: number, rmax: number, seed: number, a = 0.35) => {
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

/* ---------------------------------------------------------------- langit + IBL golden hour */
export const SKY_FRAG = `varying vec3 vP; uniform vec3 uSun; uniform float uDisc;
void main(){ vec3 d = normalize(vP); float h = clamp(d.y, -0.1, 1.0);
  vec3 hor = vec3(0.98,0.78,0.55), zen = vec3(0.38,0.62,0.90);
  vec3 c = mix(hor, zen, pow(clamp(h,0.0,1.0), 0.55));
  float s = max(dot(d, normalize(uSun)), 0.0); c += vec3(1.0,0.75,0.45) * (pow(s, 400.0) * uDisc + pow(s, 8.0) * 0.25);
  gl_FragColor = vec4(c, 1.0); }`;
export const SUN_DIR: Vec3 = [-0.55, 0.36, -0.75]; // elevasi ±21°, dari depan-kiri (bayangan panjang ke arah kamera)
export const skyMat = (disc = 4.0, sun: Vec3 = SUN_DIR) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uSun: { value: new THREE.Vector3(...sun) }, uDisc: { value: disc } },
  vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: SKY_FRAG,
});
export function useSkyEnv(sun: Vec3 = SUN_DIR) {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat(0.6, sun)));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: "#a8814e" }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -2; sc.add(ground);
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(sc, 0.02).texture;
    pm.dispose();
    return t;
  }, [gl, sun]);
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

/* ---------------------------------------------------------------- tokoh kapsul bergaris tinta */
export type Expr = "datar" | "sombong" | "senang" | "kaget";
export const faceCache = new Map<string, THREE.CanvasTexture>();
export function faceTex(expr: Expr, mouth: number, blink: boolean) {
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
export const GEO = {
  dot: new THREE.SphereGeometry(1, 12, 8),
  body: new THREE.CapsuleGeometry(0.22, 0.36, 8, 20),
  head: new THREE.SphereGeometry(0.25, 28, 20),
  limb: new THREE.CylinderGeometry(0.03, 0.03, 1, 10),
  beret: new THREE.SphereGeometry(0.2, 20, 10),
  helm: new THREE.SphereGeometry(0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  brim: new THREE.CylinderGeometry(0.33, 0.33, 0.03, 24),
  face: new THREE.PlaneGeometry(0.42, 0.42),
  mug: new THREE.CylinderGeometry(0.05, 0.045, 0.1, 14),
  sleeve: new THREE.CapsuleGeometry(0.068, 0.2, 6, 14),
  hand: new THREE.SphereGeometry(0.062, 16, 12),
  leg: new THREE.CapsuleGeometry(0.08, 0.2, 6, 14),
  shoe: new THREE.SphereGeometry(1, 18, 12),
  ring: new THREE.CylinderGeometry(0.2235, 0.2235, 1, 40, 1, true),
};
/** potongan kain melengkung di permukaan badan kapsul (theta 0 = depan +Z) */
const panelCache = new Map<string, THREE.BufferGeometry>();
const panel = (w: number, h: number, r = 0.2235) => {
  const k = `${w}|${h}|${r}`;
  if (!panelCache.has(k)) panelCache.set(k, new THREE.CylinderGeometry(r, r, h, 12, 1, true, -w / 2, w));
  return panelCache.get(k)!;
};
export type Outfit = { style?: "jaket" | "seragam" | "kemeja" | "kaos" | "polos"; shirt?: string; accent?: string; pants?: string; shoes?: string; skin?: string };
const gelap = (c: string, k = 0.72) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
/** detail pakaian di atas badan kapsul (koordinat relatif pusat badan) */
const Pakaian: React.FC<{ base: string; o: Outfit }> = ({ base, o }) => {
  const style = o.style ?? "polos";
  const ds = THREE.DoubleSide;
  const m = (c: string, r = 0.75) => { const x = toonMat(c, r); x.side = ds; return x; };
  const acc = o.accent ?? gelap(base, 0.6);
  const shirt = o.shirt ?? "#f2ead8";
  const btn = (y: number, c = acc, i = 0) => <mesh key={`b${i}${y}`} geometry={GEO.dot} material={toonMat(c, 0.4)} position={[0, y, 0.226]} scale={[0.014, 0.014, 0.008]} />;
  const sabuk = (c = "#2a2420", gesper = "#d8b860") => (
    <>
      <mesh geometry={GEO.ring} material={m(c, 0.5)} position={[0, -0.13, 0]} scale={[1.008, 0.055, 1.008]} />
      <mesh position={[0, -0.13, 0.228]}><boxGeometry args={[0.06, 0.045, 0.01]} /><meshStandardMaterial color={gesper} metalness={0.6} roughness={0.3} /></mesh>
    </>
  );
  if (style === "jaket") return (
    <group>
      <mesh geometry={panel(0.95, 0.5)} material={m(shirt)} position={[0, 0.02, 0]} />
      <mesh geometry={panel(0.05, 0.5, 0.2255)} material={m(acc, 0.4)} position={[0, 0.02, 0]} />
      <mesh geometry={panel(0.3, 0.1, 0.2245)} material={m(gelap(base, 0.8))} position={[0, -0.08, 0]} rotation={[0, 0.85, 0]} />
      <mesh geometry={panel(0.3, 0.1, 0.2245)} material={m(gelap(base, 0.8))} position={[0, -0.08, 0]} rotation={[0, -0.85, 0]} />
      <mesh geometry={GEO.ring} material={m(acc)} position={[0, -0.2, 0]} scale={[1.01, 0.06, 1.01]} />
      <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.042, 10, 28]} /><meshStandardMaterial color={gelap(base, 0.85)} roughness={0.8} /></mesh>
    </group>
  );
  if (style === "seragam") return (
    <group>
      {[0.14, 0.06, -0.02].map((y, i) => btn(y, "#d8b860", i))}
      {sabuk()}
      {[-0.42, 0.42].map((t) => (
        <group key={t} rotation={[0, t, 0]}>
          <mesh geometry={panel(0.26, 0.1, 0.2245)} material={m(gelap(base, 0.85))} position={[0, 0.07, 0]} />
          <mesh geometry={panel(0.27, 0.03, 0.226)} material={m(gelap(base, 0.7))} position={[0, 0.115, 0]} />
        </group>
      ))}
      <mesh geometry={panel(0.09, 0.24, 0.2255)} material={m(acc, 0.5)} position={[0, 0.07, 0]} />
      <mesh position={[0.1, 0.13, 0.2]} rotation={[0, 0.45, 0]}><boxGeometry args={[0.045, 0.05, 0.012]} /><meshStandardMaterial color="#e8c860" metalness={0.6} roughness={0.3} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.17, 0.2, 0]} rotation={[0, 0, sd * -0.5]}><boxGeometry args={[0.1, 0.025, 0.12]} /><meshStandardMaterial color={acc} roughness={0.6} /></mesh>)}
      <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.04, 10, 28]} /><meshStandardMaterial color={gelap(base, 0.8)} roughness={0.8} /></mesh>
    </group>
  );
  if (style === "kemeja") return (
    <group>
      {[0.13, 0.05, -0.03, -0.11].map((y, i) => btn(y, "#f2ead8", i))}
      <mesh geometry={panel(0.22, 0.08, 0.2245)} material={m(gelap(base, 0.85))} position={[0, 0.06, 0]} rotation={[0, 0.45, 0]} />
      <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.042, 10, 28]} /><meshStandardMaterial color={shirt} roughness={0.8} /></mesh>
      {sabuk("#4a3424", "#b8b8b8")}
    </group>
  );
  if (style === "kaos") return (
    <group>
      {[-0.16, -0.06, 0.04, 0.14].map((y) => <mesh key={y} geometry={GEO.ring} material={m(acc)} position={[0, y, 0]} scale={[1.006, 0.04, 1.006]} />)}
      <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.034, 10, 28]} /><meshStandardMaterial color={acc} roughness={0.8} /></mesh>
    </group>
  );
  return sabuk(gelap(base, 0.55), gelap(base, 0.9));
};
export const matCache = new Map<string, THREE.MeshStandardMaterial>();
export const toonMat = (c: string, r = 0.75) => { const k = c + r; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r })); return matCache.get(k)!; };

export type Soldier = { body: string; outfit?: Outfit; hat: "beret" | "helm" | "kupluk" | "polisi" | "rambut" | "none"; hatColor?: string; scale?: number; expr: Expr; mouth?: number; blink?: boolean; walk?: number; wave?: number; mug?: boolean; half?: boolean };
export const Kapsul: React.FC<{ s: Soldier; position: Vec3; rotY?: number; bob?: number }> = ({ s, position, rotY = 0, bob = 0 }) => {
  const w = s.walk ?? -1; // fase jalan (radian) atau -1 = berdiri
  const sw = w >= 0 ? Math.sin(w) * 0.55 : 0;
  const lift = w >= 0 ? Math.abs(Math.cos(w)) * 0.04 : 0;
  const face = useMemo(() => new THREE.MeshBasicMaterial({ map: faceTex(s.expr, s.mouth ?? 0, !!s.blink), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [s.expr, s.mouth, s.blink]);
  const body = toonMat(s.body);
  const o = s.outfit ?? {};
  const celana = toonMat(o.pants ?? "#3d3a2c", 0.8);
  const sepatu = toonMat(o.shoes ?? "#2a2420", 0.5);
  const kulit = toonMat(o.skin ?? "#fbf7ee", 0.6);
  const arm = s.wave ?? 0;
  return (
    <group position={[position[0], position[1] + lift + bob, position[2]]} rotation={[0, rotY, 0]} scale={s.scale ?? 1}>
      {!s.half && [-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.1, 0.48, 0]} rotation={[sd * sw, 0, 0]}>
          <Inked geo={GEO.leg} mat={celana} k={1.07} position={[0, -0.21, 0]} />
          <Inked geo={GEO.shoe} mat={sepatu} k={1.08} position={[0, -0.415, 0.035]} scale={[0.085, 0.055, 0.125]} />
        </group>
      ))}
      <group position={[0, 0.8, 0]} rotation={[0, 0, Math.sin(w) * 0.04]}>
        <Inked geo={GEO.body} mat={body} k={1.06} />
        <Pakaian base={s.body} o={s.outfit ?? {}} />
        <group position={[-0.21, 0.12, 0]} rotation={[-sw * 0.8, 0, 0.24]}>
          <Inked geo={GEO.sleeve} mat={body} k={1.08} position={[0, -0.16, 0]} />
          <Inked geo={GEO.hand} mat={kulit} k={1.1} position={[0, -0.34, 0]} />
        </group>
        <group position={[0.21, 0.12, 0]} rotation={[-sw * 0.8 - arm * 2.2, 0, -0.24 - arm * 0.3]}>
          <Inked geo={GEO.sleeve} mat={body} k={1.08} position={[0, -0.16, 0]} />
          <Inked geo={GEO.hand} mat={kulit} k={1.1} position={[0, -0.34, 0]} />
          {s.mug && <Inked geo={GEO.mug} mat={toonMat("#efe9dc", 0.4)} k={1.12} position={[0, -0.4, 0.06]} />}
        </group>
        <group position={[0, 0.58, 0]}>
          <Inked geo={GEO.head} mat={toonMat("#fbf7ee", 0.6)} k={1.05} />
          <mesh geometry={GEO.face} material={face} position={[0, 0.0, 0.252]} />
          {s.hat === "beret" && <Inked geo={GEO.beret} mat={toonMat(s.hatColor ?? "#2a2b26")} k={1.07} position={[0.04, 0.2, -0.02]} rotation={[0.1, 0, -0.25]} scale={[1.35, 0.38, 1.3]} />}
          {s.hat === "helm" && (
            <>
              <Inked geo={GEO.helm} mat={toonMat(s.hatColor ?? "#556142", 0.6)} k={1.05} position={[0, 0.08, 0]} />
              <Inked geo={GEO.brim} mat={toonMat(s.hatColor ?? "#556142", 0.6)} k={1.05} position={[0, 0.09, 0]} />
            </>
          )}
          {s.hat === "kupluk" && (
            <>
              <Inked geo={GEO.helm} mat={toonMat(s.hatColor ?? "#c8463a", 0.9)} k={1.05} position={[0, 0.06, -0.01]} scale={[0.98, 1.15, 0.98]} />
              <Inked geo={GEO.dot} mat={toonMat("#f2ead8", 0.9)} k={1.1} position={[0, 0.39, -0.02]} scale={[0.07, 0.07, 0.07]} />
            </>
          )}
          {s.hat === "polisi" && (
            <>
              <Inked geo={GEO.brim} mat={toonMat("#22283a", 0.5)} k={1.05} position={[0, 0.17, 0]} scale={[0.8, 5, 0.8]} />
              <Inked geo={GEO.brim} mat={toonMat("#22283a", 0.5)} k={1.05} position={[0, 0.3, -0.03]} scale={[0.95, 1.2, 1.0]} />
              <Inked geo={GEO.brim} mat={toonMat("#14161c", 0.3)} k={1.05} position={[0, 0.13, 0.16]} scale={[0.5, 0.8, 0.45]} />
              <mesh position={[0, 0.2, 0.235]}><boxGeometry args={[0.07, 0.07, 0.01]} /><meshStandardMaterial color="#e8c860" metalness={0.6} roughness={0.3} /></mesh>
            </>
          )}
          {s.hat === "rambut" && <Inked geo={GEO.helm} mat={toonMat(s.hatColor ?? "#4a3020", 0.9)} k={1.04} position={[0, 0.04, -0.03]} scale={[1.02, 0.8, 1.02]} />}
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


/* ---------------------------------------------------------------- partikel lumpur & debu */
export const MUD_GEO = new THREE.IcosahedronGeometry(1, 1);
export const MUD_MAT = new THREE.MeshStandardMaterial({ color: "#6a4a2a", roughness: 0.12, transparent: true, opacity: 0.92 });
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
export const Gelombang: React.FC<{ f: number; t0: number; at: Vec3 }> = ({ f, t0, at }) => {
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


/* ---------------------------------------------------------------- linimasa ikut narasi */
export type Timing = { fps: number; total: number; anchors: number[][]; words: { w: string; from: number; to: number }[] };
/** frame video -> frame desain (adegan direntangkan di antara jangkar narasi, lihat scripts/audio/build_*.py) */
export const makeToDesign = (T: Timing) => (fv: number) => {
  const A = T.anchors;
  for (let i = 1; i < A.length; i++) if (fv <= A[i][1]) return A[i - 1][0] + ((fv - A[i - 1][1]) / Math.max(1, A[i][1] - A[i - 1][1])) * (A[i][0] - A[i - 1][0]);
  return A[A.length - 1][0];
};

/* ---------------------------------------------------------------- subtitle pop 1–3 kata + aksen kuning */
export type Chunk = { t: string; a: number; b: number; key?: string };
const norm = (w: string) => w.toLowerCase().replace(/[.,!?…:]+$/, "");
/** potongan 1–3 kata dari timestamp narasi: kata kunci berdiri sendiri, potong setelah tanda baca */
export function buildSubs(T: Timing, keys: string[]): Chunk[] {
  const W = T.words;
  const out: Chunk[] = [];
  let cur: typeof W = [];
  const flush = () => { if (cur.length) { const k = cur.find((x) => keys.includes(norm(x.w))); out.push({ t: cur.map((x) => x.w).join(" "), a: cur[0].from, b: 0, key: k?.w }); cur = []; } };
  W.forEach((x) => {
    const isKey = keys.includes(norm(x.w));
    if (isKey || cur.length >= 2 || (cur.length === 1 && cur[0].w.length + x.w.length > 16)) flush();
    cur.push(x);
    if (isKey || /[.,!?…:]$/.test(x.w)) flush();
  });
  flush();
  out.forEach((c, i) => { c.b = i + 1 < out.length ? out[i + 1].a : T.total; });
  return out;
}
export const SubtitlePop: React.FC<{ subs: Chunk[]; top?: number; size?: number }> = ({ subs, top = 1300, size = 86 }) => {
  const f = useCurrentFrame();
  const c = subs.find((s) => f >= s.a && f < s.b);
  if (!c) return null;
  const pop = interpolate(f - c.a, [0, 3], [1.18, 1], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) * (1 - x) });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 40, right: 40, top, textAlign: "center", transform: `scale(${pop})`, transformOrigin: "50% 50%" }}>
        {c.t.split(" ").map((w, i) => {
          const isKey = c.key === w;
          const k = isKey ? clamp01((f - c.a) / 8) * (1 - clamp01((f - (c.b - 9)) / 9)) : 0;
          const col = `rgb(255,${lerp(255, 214, k)},${lerp(255, 40, k)})`;
          return (
            <span key={i} style={{ fontFamily, fontWeight: 800, fontSize: size, color: col, margin: "0 12px", WebkitTextStroke: "7px #16110c", paintOrder: "stroke fill", textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.35)" }}>
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
