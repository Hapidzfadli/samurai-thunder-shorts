/* ================================================================== */
/* Langit dramatis + awan berlapis + properti hook (storyboard hal. 4)  */
/*  LangitDrama : kubah langit shader — gradasi navy→jingga, matahari,   */
/*                awan fbm berpinggir emas (lapis paling jauh)          */
/*  AwanKartu   : awan kumulus kartu (sprite) 3 lapis → paralaks         */
/*  Pura, Tanjung, OmbakPecah, KapalInduk, Kontrail                      */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { Glow, Titan } from "./kendaraan";

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export type PaletLangit = { zen: string; hor: string; sun: string; awanGelap: string; awanTerang: string; tutup: number; padat: number; sunK: number };
export const PALET: Record<string, PaletLangit> = {
  /** hook: badai senja — navy gelap di atas, jingga emas di cakrawala */
  hook: { zen: "#1a1c4c", hor: "#f29a58", sun: "#ffb050", awanGelap: "#1a2246", awanTerang: "#ffbe7a", tutup: 0.44, padat: 0.95, sunK: 1 },
  /** fajar heroik (peluncuran Garuda) */
  fajar: { zen: "#2a4a86", hor: "#ffc27a", sun: "#ffd08a", awanGelap: "#5a5a78", awanTerang: "#ffe2b0", tutup: 0.54, padat: 0.85, sunK: 1 },
  /** badai: biru gelap + cyan */
  badai: { zen: "#0a1222", hor: "#3a5470", sun: "#9ad8ff", awanGelap: "#141c2e", awanTerang: "#5a7a9a", tutup: 0.38, padat: 1, sunK: 0.35 },
  /** Titan: graphite + cyan dingin */
  titan: { zen: "#0e1420", hor: "#4a6684", sun: "#a0d8ff", awanGelap: "#1a2030", awanTerang: "#6a88a8", tutup: 0.36, padat: 1, sunK: 0.4 },
  /** formasi akhir: emas + cyan */
  akhir: { zen: "#14204a", hor: "#ffb870", sun: "#ffc070", awanGelap: "#2c3456", awanTerang: "#ffd29a", tutup: 0.5, padat: 0.9, sunK: 1 },
};

const SKY_FRAG = `
uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uSunCol; uniform vec3 uGelap; uniform vec3 uTerang; uniform vec3 uSun;
uniform float uT; uniform float uTutup; uniform float uPadat; uniform float uSunK; uniform float uKilat;
varying vec3 vP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vP);
  float h = d.y, hh = max(h, 0.0);
  vec3 S = normalize(uSun);
  vec3 sky = mix(uHor, uZen, pow(hh, 0.3));
  float sd = max(dot(d, S), 0.0);
  sky += uSunCol * (pow(sd, 5.0) * 0.45 + pow(sd, 48.0) * 0.8 + pow(sd, 900.0) * 3.0) * uSunK;
  vec2 uv = d.xz / (hh + 0.1) * 1.15 + vec2(uT * 0.0016, uT * 0.0006);
  float n = fbm(uv);
  float c = smoothstep(uTutup, uTutup + 0.3, n);
  vec2 ke = normalize(S.xz + vec2(1e-4));
  float n2 = fbm(uv + ke * 0.09);
  float lit = clamp((n - n2) * 5.0 + 0.35 + (1.0 - c) * 0.4, 0.0, 1.0);
  vec3 cc = mix(uGelap, uTerang, lit * lit);
  cc += uSunCol * pow(sd, 3.0) * lit * 0.9 * uSunK;
  cc = mix(cc, uHor, (1.0 - smoothstep(0.0, 0.25, h)) * 0.55);
  sky = mix(sky, cc, c * uPadat * smoothstep(0.0, 0.06, h));
  sky = mix(sky, uHor * 1.05, (1.0 - smoothstep(-0.02, 0.05, h)) * 0.7);
  sky += vec3(0.75, 0.85, 1.0) * uKilat * (0.4 + c);
  gl_FragColor = vec4(sky, 1.0);
}`;
const lin = (hex: string) => new THREE.Color(hex);
export const LangitDrama: React.FC<{ cam: Vec3; f: number; palet: PaletLangit; sun: Vec3; kilat?: number }> = ({ cam, f, palet, sun, kilat = 0 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uGelap: { value: new THREE.Color() }, uTerang: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uT: { value: 0 }, uTutup: { value: 0.5 }, uPadat: { value: 1 }, uSunK: { value: 1 }, uKilat: { value: 0 } },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: SKY_FRAG,
  }), []);
  const u = mat.uniforms;
  u.uZen.value.copy(lin(palet.zen)); u.uHor.value.copy(lin(palet.hor)); u.uSunCol.value.copy(lin(palet.sun));
  u.uGelap.value.copy(lin(palet.awanGelap)); u.uTerang.value.copy(lin(palet.awanTerang)); u.uSun.value.set(...sun);
  u.uT.value = f; u.uTutup.value = palet.tutup; u.uPadat.value = palet.padat; u.uSunK.value = palet.sunK; u.uKilat.value = kilat;
  return <mesh material={mat} position={cam} scale={9000}><sphereGeometry args={[1, 48, 24]} /></mesh>;
};

/* ---------------------------------------------------------------- awan kartu kumulus */
const TEX_AWAN = new Map<string, THREE.Texture>();
const awanTex = (terang: string, gelap: string, seed: number) => {
  const key = `${terang}|${gelap}|${seed}`;
  const ada = TEX_AWAN.get(key);
  if (ada) return ada;
  const W = 512, H = 320;
  const el = document.createElement("canvas"); el.width = W; el.height = H;
  const c = el.getContext("2d")!;
  // bentuk: gumpalan bertumpuk, dasar rata
  const bentuk = document.createElement("canvas"); bentuk.width = W; bentuk.height = H;
  const b = bentuk.getContext("2d")!;
  b.filter = "blur(11px)"; b.fillStyle = "#fff";
  const n = 16;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = W * (0.12 + 0.76 * t) + (rnd(seed + i) - 0.5) * 40;
    const r = (46 + rnd(seed + i * 3) * 60) * (1 - Math.abs(t - 0.5) * 0.9);
    const y = H * 0.74 - r * (0.55 + rnd(seed + i * 7) * 0.5);
    b.beginPath(); b.arc(x, y, r, 0, Math.PI * 2); b.fill();
  }
  for (let i = 0; i < 7; i++) { const x = W * (0.3 + 0.4 * rnd(seed + 50 + i)), r = 40 + rnd(seed + 60 + i) * 50; b.beginPath(); b.arc(x, H * 0.4 - rnd(seed + 70 + i) * 40, r, 0, Math.PI * 2); b.fill(); }
  b.filter = "none"; b.globalCompositeOperation = "destination-out";
  const dasar = b.createLinearGradient(0, H * 0.7, 0, H * 0.86); dasar.addColorStop(0, "rgba(0,0,0,0)"); dasar.addColorStop(1, "rgba(0,0,0,1)");
  b.fillStyle = dasar; b.fillRect(0, H * 0.7, W, H * 0.3);
  // warna: atas terang (sinar), bawah gelap, tepi berbinar
  c.drawImage(bentuk, 0, 0);
  c.globalCompositeOperation = "source-in";
  const g = c.createLinearGradient(0, 0, 0, H * 0.8); g.addColorStop(0, terang); g.addColorStop(0.45, terang); g.addColorStop(1, gelap);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "source-atop";
  // bayangan lembut di sisi bawah-kanan gumpalan (volume), tanpa garis lingkaran
  c.filter = "blur(18px)";
  for (let i = 0; i < 10; i++) { const x = W * (0.15 + 0.7 * rnd(seed + 200 + i)), y = H * (0.45 + 0.25 * rnd(seed + 300 + i)); c.fillStyle = "rgba(20,24,50,0.22)"; c.beginPath(); c.ellipse(x + 20, y + 18, 60, 34, 0, 0, Math.PI * 2); c.fill(); }
  c.filter = "none";
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace;
  TEX_AWAN.set(key, t);
  return t;
};
export type Awan = { at: Vec3; w: number; v: number };
/** sebar awan di cincin jarak [r0,r1] sekitar pusat, ketinggian [y0,y1] */
export const sebarAwan = (n: number, pusat: Vec3, r0: number, r1: number, y0: number, y1: number, w0: number, w1: number, seed = 1): Awan[] =>
  Array.from({ length: n }, (_, i) => {
    const a = rnd(seed + i) * Math.PI * 2, r = r0 + (r1 - r0) * Math.sqrt(rnd(seed + i + 500));
    return { at: [pusat[0] + Math.cos(a) * r, y0 + (y1 - y0) * rnd(seed + i + 900), pusat[2] + Math.sin(a) * r] as Vec3, w: w0 + (w1 - w0) * rnd(seed + i + 1300), v: Math.floor(rnd(seed + i + 1700) * 4) };
  });
export const AwanKartu: React.FC<{ awan: Awan[]; terang: string; gelap: string; f: number; angin?: Vec3; opasitas?: number; kabut?: boolean }> = ({ awan, terang, gelap, f, angin = [0.05, 0, 0.02], opasitas = 1, kabut = true }) => {
  const mats = useMemo(() => [0, 1, 2, 3].map((v) => new THREE.SpriteMaterial({ map: awanTex(terang, gelap, v * 37 + 5), transparent: true, depthWrite: false, fog: kabut })), [terang, gelap, kabut]);
  mats.forEach((m) => { m.opacity = opasitas; });
  return (
    <>
      {awan.map((a, i) => <sprite key={i} material={mats[a.v]} position={[a.at[0] + angin[0] * f, a.at[1], a.at[2] + angin[2] * f]} scale={[a.w, a.w * 0.625, 1]} />)}
    </>
  );
};

/* ---------------------------------------------------------------- pura meru (siluet bertingkat) */
export const Pura: React.FC<{ position: Vec3; skala?: number; tingkat?: number; rotY?: number }> = ({ position, skala = 1, tingkat = 7, rotY = 0 }) => {
  const m = useMemo(() => ({
    batu: new THREE.MeshStandardMaterial({ color: "#7a5a46", roughness: 0.9 }),
    ijuk: new THREE.MeshStandardMaterial({ color: "#2a2220", roughness: 1 }),
    emas: new THREE.MeshStandardMaterial({ color: "#d8a440", roughness: 0.4, metalness: 0.5 }),
  }), []);
  const tk: React.ReactNode[] = [];
  let y = 2.2;
  for (let i = 0; i < tingkat; i++) {
    const w = 4.4 * (1 - i * 0.1);
    tk.push(<mesh key={i} material={m.ijuk} position={[0, y + 0.5, 0]} castShadow><cylinderGeometry args={[w * 0.32, w * 0.72, 0.9, 4, 1]} /></mesh>);
    y += 1.15;
  }
  return (
    <group position={position} scale={skala} rotation={[0, rotY, 0]}>
      <mesh material={m.batu} position={[0, 1.1, 0]} castShadow><boxGeometry args={[3.4, 2.2, 3.4]} /></mesh>
      <group rotation={[0, Math.PI / 4, 0]}>{tk}</group>
      <mesh material={m.emas} position={[0, y + 0.7, 0]}><coneGeometry args={[0.18, 1.2, 8]} /></mesh>
      <mesh material={m.batu} position={[2.6, 1.4, 1.2]} castShadow><boxGeometry args={[0.9, 2.8, 0.9]} /></mesh>
      <mesh material={m.batu} position={[-2.6, 1.4, 1.2]} castShadow><boxGeometry args={[0.9, 2.8, 0.9]} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- tanjung karang berhutan */
export const Tanjung: React.FC<{ position: Vec3; skala?: number; children?: React.ReactNode }> = ({ position, skala = 1, children }) => {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(26, 34, 22, 40, 6, false);
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    const col: number[] = [];
    const batu = new THREE.Color("#5a4c44"), lumut = new THREE.Color("#3e6a34"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.18 * Math.sin(a * 5) + 0.1 * Math.sin(a * 11 + y * 0.3) + 0.06 * Math.sin(y * 0.9 + a * 3);
      p.setX(i, x * k); p.setZ(i, z * k);
      c.copy(batu).lerp(lumut, y > 9 ? 1 : 0.15 + rnd(i) * 0.2).offsetHSL(0, 0, (rnd(i + 7) - 0.5) * 0.08);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.translate(0, 11, 0); g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={position} scale={skala}>
      <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} flatShading /></mesh>
      {Array.from({ length: 22 }, (_, i) => { const a = rnd(i + 3) * 6.28, r = rnd(i + 8) * 22; return <mesh key={i} position={[Math.cos(a) * r, 23 + rnd(i) * 2, Math.sin(a) * r]} scale={[3 + rnd(i + 1) * 3, 2.4 + rnd(i + 2) * 3, 3 + rnd(i + 4) * 3]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={["#2f5a2c", "#3c6e34", "#4a7a3a"][i % 3]} roughness={0.9} flatShading /></mesh>; })}
      {children}
    </group>
  );
};

/* ---------------------------------------------------------------- ombak pecah menuju pantai */
export const OmbakPecah: React.FC<{ f: number; lebar?: number; z0?: number; z1?: number }> = ({ f, lebar = 900, z0 = -60, z1 = -12 }) => {
  const m = useMemo(() => ({
    puncak: new THREE.MeshStandardMaterial({ color: "#2a8c9c", roughness: 0.2, metalness: 0.1, transparent: true }),
    busa: new THREE.MeshStandardMaterial({ color: "#f2f8f6", roughness: 0.6, transparent: true, depthWrite: false }),
  }), []);
  const out: React.ReactNode[] = [];
  for (let k = 0; k < 4; k++) {
    const u = ((f + k * 22) % 88) / 88;
    const z = z0 + (z1 - z0) * u;
    const tinggi = Math.sin(u * Math.PI) * 1.1;
    const o = 1 - Math.max(0, (u - 0.8) / 0.2);
    out.push(
      <group key={k} position={[Math.sin(k * 2.1) * 30, 0, z]}>
        <mesh material={m.puncak} position={[0, tinggi * 0.3, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.5 + tinggi]}><cylinderGeometry args={[0.6 + tinggi * 0.4, 0.6 + tinggi * 0.4, lebar, 10, 1, true, 0, Math.PI]} /></mesh>
        <mesh material={m.busa} position={[0, 0.05 + tinggi * 0.75, 0.3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[lebar, 0.5 + u * 2.6]} /></mesh>
      </group>,
    );
    m.busa.opacity = 0.9; m.puncak.opacity = 0.9;
    void o;
  }
  return <>{out}</>;
};

/* ---------------------------------------------------------------- kapal induk udara Aegis (Titan kecil + lampu cyan) */
export const KapalInduk: React.FC<{ position: Vec3; f: number; skala?: number; yaw?: number }> = ({ position, f, skala = 0.24, yaw = 0 }) => (
  <group position={position} rotation={[0, Math.PI + yaw, 0]}>
    <group scale={skala}><Titan position={[0, 0, 0]} f={f} /></group>
    {[-1, -0.5, 0, 0.5, 1].map((x, i) => <Glow key={i} position={[x * 70 * skala / 0.24, -6, -10 + Math.abs(x) * 12]} size={14} color="#45c7f2" opacity={0.6 + 0.4 * Math.sin(f * 0.2 + i)} />)}
  </group>
);

/* ---------------------------------------------------------------- jejak kondensasi */
export const Kontrail: React.FC<{ dari: Vec3; arah: Vec3; panjang: number; tebal?: number; opasitas?: number }> = ({ dari, arah, panjang, tebal = 0.8, opasitas = 0.5 }) => {
  const mat = useMemo(() => {
    const el = document.createElement("canvas"); el.width = 4; el.height = 128;
    const c = el.getContext("2d")!; const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.85, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,1)");
    c.fillStyle = g; c.fillRect(0, 0, 4, 128);
    const t = new THREE.CanvasTexture(el);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: "#fff4ea" });
  }, []);
  mat.opacity = clamp01(opasitas);
  const d = new THREE.Vector3(...arah).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().negate());
  return <mesh material={mat} quaternion={q} position={[dari[0] - d.x * panjang / 2, dari[1] - d.y * panjang / 2, dari[2] - d.z * panjang / 2]}><cylinderGeometry args={[tebal, tebal * 0.3, panjang, 8, 1, true]} /></mesh>;
};
