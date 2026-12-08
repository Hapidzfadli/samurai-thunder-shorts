/* ================================================================== */
/* Jembatan Tacoma Narrows (stilisasi) — DEK PROSEDURAL 60 fps         */
/*  - ±56 segmen kaku (InstancedMesh) menekuk & memuntir tiap frame    */
/*  - naik-turun: y = A·sin(2πx/λ − ωt)                                */
/*  - puntir: θ = θ0·sin(2πx/L)·cos(ω₂t) → dua separuh berlawanan,     */
/*            titik diam di tengah & di menara (periode ≈ 5 dtk)       */
/*  - penggantung dihitung ulang tiap frame; patahan = balistik        */
/* Satuan ≈ meter; menara di x = ±75, dek lebar 7, permukaan air −34. */
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { G, P, Box, getSoftPuffTex } from "../../engine";
import type { Vec3 } from "../../engine";
import { pbrMat } from "../../style";
import { TowerPortal, LampPost } from "./props";

export const BR = { L: 210, towerX: 75, towerTop: 24, water: -34, halfW: 3.5, seg: 3.75, N: 56 };

export type BridgeState = {
  /** amplitudo gelombang vertikal (m) */
  A: number;
  /** puntir maksimum (rad) */
  tw: number;
  /** 0 = utuh, >0 = bentang timur patah (detik sejak patah) */
  breakT: number;
  /** detik waktu animasi */
  t: number;
  /** detik sejak penggantung mulai putus (adegan kacau) */
  snap?: number;
};
export const CALM: BridgeState = { A: 0, tw: 0, breakT: -1, t: 0 };

const LAMBDA = 52;
const W1 = (Math.PI * 2) / 4.2;   // naik-turun
const W2 = (Math.PI * 2) / 5.0;   // puntir (periode ±5 dtk, WSDOT)
export const BREAK_X0 = 6;        // separuh timur bentang tengah
const smooth = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const env = (x: number) => { const a = Math.abs(x); return a <= BR.towerX ? 1 : smooth((BR.L / 2 - a) / (BR.L / 2 - BR.towerX)); };

/** pose pusat dek di x: tinggi, kemiringan (rad, sumbu Z) & puntir (rad, sumbu X) */
export const deckAt = (x: number, s: BridgeState) => {
  const e = env(x);
  const ph = (Math.PI * 2 * x) / LAMBDA - W1 * s.t;
  const y = s.A * e * Math.sin(ph);
  const dy = s.A * e * Math.cos(ph) * ((Math.PI * 2) / LAMBDA);
  const th = s.tw * e * Math.sin((Math.PI * 2 * x) / (BR.towerX * 2)) * Math.cos(W2 * s.t);
  return { y, rz: Math.atan(dy), rx: th };
};

/** titik pada dek: x sepanjang jembatan, z lateral, h tinggi di atas permukaan jalan */
export const deckPoint = (x: number, z: number, h: number, s: BridgeState): Vec3 => {
  const d = deckAt(x, s);
  return [x, d.y + h * Math.cos(d.rx) - z * Math.sin(d.rx), h * Math.sin(d.rx) + z * Math.cos(d.rx)];
};
export const cableY = (x: number) => {
  const a = Math.abs(x);
  if (a <= BR.towerX) return BR.towerTop - (BR.towerTop - 3) * (1 - (x / BR.towerX) ** 2);
  return BR.towerTop - ((BR.towerTop - 1.5) * (a - BR.towerX)) / (BR.L / 2 - BR.towerX);
};

const rng = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/* ------------------------------------------------------------------ patahan balistik */
type Frag = { vx: number; vy: number; vz: number; wx: number; wz: number; delay: number };
const FRAGS: Frag[] = Array.from({ length: BR.N }, (_, i) => ({
  vx: (rng(i) - 0.3) * 3.2, vy: -2 + rng(i + 9) * 3, vz: (rng(i + 3) - 0.5) * 4, wx: (rng(i + 5) - 0.5) * 3.4, wz: (rng(i + 7) - 0.5) * 2.6,
  delay: 0,
}));

/** matriks tiap segmen */
const segMatrix = (i: number, s: BridgeState, out: THREE.Matrix4, tmpQ: THREE.Quaternion, tmpE: THREE.Euler, tmpV: THREE.Vector3, tmpS: THREE.Vector3) => {
  const x = -BR.L / 2 + BR.seg * (i + 0.5);
  const d = deckAt(x, s);
  let px = x, py = d.y, pz = 0, rx = d.rx, rz = d.rz, ry = 0;
  let alive = 1;
  if (s.breakT >= 0 && x > BREAK_X0 && x < BR.towerX) {
    const f = FRAGS[i];
    const k = (x - BREAK_X0) / (BR.towerX - BREAK_X0);          // jauh dari tengah → patah belakangan
    const tt = Math.max(0, s.breakT - (1 - k) * 0.55);          // retak menjalar dari tengah
    if (tt > 0) {
      px += f.vx * tt; py += f.vy * tt - 0.5 * 9.8 * tt * tt; pz += f.vz * tt;
      rx += f.wx * tt; rz += f.wz * tt; ry += f.wz * tt * 0.4;
      if (py < BR.water + 0.3) alive = 0;
    }
  }
  tmpE.set(rx, ry, rz, "XYZ");
  tmpQ.setFromEuler(tmpE);
  tmpV.set(px, py, pz);
  tmpS.set(alive, alive, alive);
  out.compose(tmpV, tmpQ, tmpS);
  return alive > 0;
};

const PARTS: { sz: Vec3; at: Vec3; col: string; rough: number; metal: number }[] = [
  { sz: [BR.seg * 1.02, 0.28, 5.2], at: [0, -0.14, 0], col: "#4a4b48", rough: 0.92, metal: 0.05 },        // jalan beton
  { sz: [BR.seg * 1.02, 0.22, 0.9], at: [0, 0.0, -3.05], col: "#b9b5a8", rough: 0.9, metal: 0.02 },      // trotoar
  { sz: [BR.seg * 1.02, 0.22, 0.9], at: [0, 0.0, 3.05], col: "#b9b5a8", rough: 0.9, metal: 0.02 },
  { sz: [BR.seg * 1.02, 1.5, 0.16], at: [0, -0.8, -3.5], col: "#7f9a86", rough: 0.55, metal: 0.45 },     // gelagar pelat (tipis!)
  { sz: [BR.seg * 1.02, 1.5, 0.16], at: [0, -0.8, 3.5], col: "#7f9a86", rough: 0.55, metal: 0.45 },
  { sz: [BR.seg * 1.02, 0.07, 0.07], at: [0, 1.0, -3.48], col: "#d8d4c4", rough: 0.6, metal: 0.3 },         // pagar pipa atas
  { sz: [BR.seg * 1.02, 0.07, 0.07], at: [0, 1.0, 3.48], col: "#d8d4c4", rough: 0.6, metal: 0.3 },
  { sz: [BR.seg * 1.02, 0.06, 0.06], at: [0, 0.55, -3.48], col: "#d8d4c4", rough: 0.6, metal: 0.3 },        // pagar pipa tengah
  { sz: [BR.seg * 1.02, 0.06, 0.06], at: [0, 0.55, 3.48], col: "#d8d4c4", rough: 0.6, metal: 0.3 },
  { sz: [0.07, 0.95, 0.07], at: [BR.seg * 0.5 - 0.1, 0.5, -3.48], col: "#d8d4c4", rough: 0.6, metal: 0.3 }, // tiang pagar
  { sz: [0.07, 0.95, 0.07], at: [BR.seg * 0.5 - 0.1, 0.5, 3.48], col: "#d8d4c4", rough: 0.6, metal: 0.3 },
  { sz: [BR.seg * 0.45, 0.012, 0.12], at: [0, 0.012, 0], col: "#e8d890", rough: 0.8, metal: 0 },           // marka tengah
];

const DeckParts: React.FC<{ s: BridgeState; pos?: Vec3 }> = ({ s, pos = [0, 0, 0] }) => {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const mats = useMemo(() => PARTS.map((p) => pbrMat({ color: p.col, rough: p.rough, metal: p.metal })), []);
  const geos = useMemo(() => PARTS.map((p) => new THREE.BoxGeometry(p.sz[0], p.sz[1], p.sz[2])), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), l = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new THREE.Vector3(), ts = new THREE.Vector3();
    for (let i = 0; i < BR.N; i++) {
      segMatrix(i, s, m, tq, te, tv, ts);
      PARTS.forEach((p, k) => {
        const mesh = refs.current[k];
        if (!mesh) return;
        l.makeTranslation(p.at[0], p.at[1], p.at[2]);
        mesh.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, l));
      });
    }
    refs.current.forEach((mesh) => { if (mesh) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); } });
  });
  return (
    <group position={pos}>
      {PARTS.map((p, k) => (
        <instancedMesh key={k} ref={(r) => { refs.current[k] = r; }} args={[geos[k], mats[k], BR.N]} castShadow receiveShadow frustumCulled={false} />
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ penggantung + kabel utama */
const HX: number[] = Array.from({ length: 15 }, (_, i) => -70 + i * 10);
const CABLE_SEGS = 40;
const CABLE_Z = 4.1;

const Cables: React.FC<{ s: BridgeState; pos?: Vec3 }> = ({ s, pos = [0, 0, 0] }) => {
  const hanger = useRef<THREE.InstancedMesh>(null);
  const cable = useRef<THREE.InstancedMesh>(null);
  const hm = useMemo(() => pbrMat({ color: "#46514a", rough: 0.6, metal: 0.5 }), []);
  const cm = useMemo(() => pbrMat({ color: "#566158", rough: 0.55, metal: 0.55 }), []);
  const hg = useMemo(() => new THREE.CylinderGeometry(0.045, 0.045, 1, 6), []);
  const cg = useMemo(() => new THREE.CylinderGeometry(0.15, 0.15, 1, 8), []);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const place = (mesh: THREE.InstancedMesh, idx: number, a: THREE.Vector3, b: THREE.Vector3) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const len = Math.max(1e-4, d.length());
      dummy.position.copy(a).addScaledVector(d, 0.5);
      dummy.quaternion.setFromUnitVectors(up, d.clone().normalize());
      dummy.scale.set(1, len, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    };
    if (hanger.current) {
      let k = 0;
      for (const sz of [-1, 1]) {
        for (const x of HX) {
          const dead = (s.breakT >= 0 && x > BREAK_X0 && s.breakT > (1 - (x - BREAK_X0) / (BR.towerX - BREAK_X0)) * 0.55 - 0.1) || ((s.snap ?? -1) >= 0 && x >= 18 && x <= 62 && (s.snap ?? 0) > ((x - 18) / 44) * 3.0);
          const top = new THREE.Vector3(x, cableY(x), sz * CABLE_Z);
          const bot = new THREE.Vector3(...deckPoint(x, sz * BR.halfW, 0.0, s));
          if (dead) { // hanya tersisa sebatang pendek menjuntai dari kabel
            const end = top.clone().add(new THREE.Vector3(0.5 * Math.sin(s.t * 6 + x), -3.2, 0));
            place(hanger.current, k++, top, end);
          } else place(hanger.current, k++, top, bot);
        }
      }
      hanger.current.instanceMatrix.needsUpdate = true;
    }
    if (cable.current) {
      let k = 0;
      for (const sz of [-1, 1]) {
        const x0 = -BR.L / 2;
        for (let i = 0; i < CABLE_SEGS; i++) {
          const xa = x0 + (BR.L * i) / CABLE_SEGS, xb = x0 + (BR.L * (i + 1)) / CABLE_SEGS;
          place(cable.current, k++, new THREE.Vector3(xa, cableY(xa), sz * CABLE_Z), new THREE.Vector3(xb, cableY(xb), sz * CABLE_Z));
        }
      }
      cable.current.instanceMatrix.needsUpdate = true;
    }
    [hanger.current, cable.current].forEach((m) => m?.computeBoundingSphere());
  });
  return (
    <group position={pos}>
      <instancedMesh ref={hanger} args={[hg, hm, HX.length * 2]} castShadow frustumCulled={false} />
      <instancedMesh ref={cable} args={[cg, cm, CABLE_SEGS * 2]} castShadow frustumCulled={false} />
    </group>
  );
};

/* ------------------------------------------------------------------ menara + tiang lampu + pos tol */
const Towers: React.FC<{ pos?: Vec3 }> = ({ pos = [0, 0, 0] }) => (
  <group position={pos}>
    {[-BR.towerX, BR.towerX].map((x) => (
      <group key={x} position={[x, BR.water - 1, 0]} rotation={[0, Math.PI / 2, 0]}>
        <TowerPortal height={(BR.towerTop - BR.water + 1) / 1.6} gap={8.3 / 1.6} s={1.6} />
      </group>
    ))}
    {/* pilar beton di air */}
    {[-BR.towerX, BR.towerX].map((x) => (
      <P key={`b${x}`} g={G.box(9, 4, 9)} c="#7c7a72" position={[x, BR.water + 1, 0]} o={1.5} />
    ))}
    {/* jangkar beton di kedua tepi */}
    {[-BR.L / 2 - 3, BR.L / 2 + 3].map((x) => (
      <P key={`a${x}`} g={G.box(9, 6, 14)} c="#b8b4a8" position={[x, -3, 0]} o={1.5} />
    ))}
  </group>
);

export const RoadLamps: React.FC<{ s: BridgeState; broken?: number }> = ({ s, broken = 0 }) => {
  const xs = [-60, -35, -10, 12, 36, 60];
  return (
    <>
      {xs.map((x, i) => {
        const d = deckAt(x, s);
        const snapped = broken > 0 && x > BREAK_X0 - 5;
        if (snapped && broken > 0.35 + i * 0.04) return null;
        const p = deckPoint(x, -3.0, 0.12, s);
        return <group key={x} position={p} rotation={[d.rx, 0, d.rz + (snapped ? broken * 0.6 : 0)]}><LampPost lit={false} s={1.0} /></group>;
      })}
    </>
  );
};

/* ------------------------------------------------------------------ jembatan lengkap */
export const TacomaBridge: React.FC<{ s: BridgeState; pos?: Vec3; lampBroken?: number }> = ({ s, pos = [0, 0, 0], lampBroken = 0 }) => (
  <group position={pos}>
    <Towers />
    <DeckParts s={s} />
    <Cables s={s} />
    <RoadLamps s={s} broken={lampBroken} />
  </group>
);

/* ------------------------------------------------------------------ air selat */
const WATER_VS = `
uniform float uT; uniform float uWind; varying vec3 vW; varying vec2 vUv; varying float vH;
void main(){ vec3 p = position; float amp = 0.55 + 1.9*uWind;
  float w = sin(p.x*0.07+uT*1.1)*0.5+sin(p.y*0.11-uT*0.9)*0.45+sin((p.x+p.y)*0.17+uT*1.7)*0.3+sin((p.x-p.y)*0.31+uT*2.3)*0.12*uWind;
  vH = w; vW = (modelMatrix*vec4(p.x,p.y,w*amp,1.0)).xyz; vUv=uv; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.0); }`;
const WATER_FS = `
uniform float uT; uniform float uWind; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFoam; uniform vec3 uSplash;  uniform float uSplashT;
varying vec3 vW; varying vec2 vUv; varying float vH;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){ vec2 q = vW.xz*0.16;
  float a = n(q+vec2(uT*0.3,0.))*0.6 + n(q*2.1-vec2(0.,uT*0.4))*0.4;
  float hh = clamp(vH*0.5+0.5, 0.0, 1.0);
  float lvl = a*0.55 + hh*0.45;
  /* pita warna toon (4 tingkat) → tampak dilukis */
  float band = floor(lvl*4.0)/4.0;
  vec3 col = mix(uDeep*0.75, uShallow*1.05, smoothstep(0.15,0.85,band));
  col = mix(col, col*vec3(0.85,1.05,1.12), 0.35);
  /* garis kontur buih mengikuti lereng ombak */
  float ln = abs(fract(lvl*7.0 + uT*0.25)-0.5);
  float line = (1.0-smoothstep(0.0,0.07,ln)) * smoothstep(0.35,0.8,lvl);
  col = mix(col, uFoam, line*(0.35+0.4*uWind));
  /* puncak ombak berbuih tebal */
  float crest = smoothstep(0.66 - 0.12*uWind, 0.8, lvl + (n(q*4.0+uT*0.6)-0.5)*0.25);
  col = mix(col, uFoam, crest*(0.55+0.4*uWind));
  /* coretan buih tertiup angin */
  float st = smoothstep(0.74,0.96, n(vec2(vW.x*0.045 - uT*3.2*uWind, vW.z*0.8))*0.6 + n(vec2(vW.x*0.11 - uT*4.5*uWind, vW.z*1.7))*0.4); col = mix(col, uFoam, st*0.5*uWind);
  float cap = smoothstep(0.9,0.99, n(q*5.0+vec2(-uT*2.0*uWind,0.))) * uWind; col = mix(col, uFoam, cap*0.6);
  float d = length(vW.xz - vec2(uSplash.x, uSplash.z)); float ring = exp(-pow((d - uSplashT*14.0)*0.35,2.0))*step(0.01,uSplashT)*exp(-uSplashT*0.7);
  col = mix(col, uFoam, clamp(ring,0.,1.)*0.9);
  gl_FragColor = vec4(col,1.0); }`;

export const Strait: React.FC<{ t: number; wind?: number; splashT?: number; splashAt?: Vec3; deep?: string; shallow?: string }> = ({ t, wind = 0.3, splashT = 0, splashAt = [40, 0, 0], deep = "#3b5658", shallow = "#7d9d98" }) => {
  const mat = useMemo(
    () => new THREE.ShaderMaterial({
      vertexShader: WATER_VS, fragmentShader: WATER_FS,
      uniforms: { uT: { value: 0 }, uWind: { value: 0.3 }, uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uFoam: { value: new THREE.Color("#e8f0ee") }, uSplash: { value: new THREE.Vector3(...splashAt) }, uSplashT: { value: 0 } },
    }),
    [deep, shallow],
  );
  mat.uniforms.uT.value = t;
  mat.uniforms.uSplashT.value = splashT;
  mat.uniforms.uWind.value = Math.min(1, wind);
  mat.uniforms.uSplash.value.set(splashAt[0], splashAt[1], splashAt[2]);
  mat.uniforms.uDeep.value.set(deep);
  mat.uniforms.uShallow.value.set(shallow);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, BR.water, 0]} material={mat} receiveShadow>
      <planeGeometry args={[900, 900, 150, 150]} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ tepi darat berbukit hutan */
export const Shores: React.FC<{ pos?: Vec3; dark?: number; t?: number; wind?: number }> = ({ pos = [0, 0, 0], dark = 0, t = 0, wind = 0.3 }) => {
  const tt = t;
  const trees = useMemo(() => Array.from({ length: 170 }, (_, i) => {
    const east = i % 2 === 0;
    return { x: (east ? 1 : -1) * (112 + rng(i) * 160), z: (rng(i + 40) - 0.5) * 220, s: 3 + rng(i + 80) * 4.5, c: ["#2c4a34", "#355a3c", "#26402e"][i % 3] };
  }), []);
  const mix = (c: string) => new THREE.Color(c).multiplyScalar(1 - dark * 0.45).getStyle();
  return (
    <group position={pos}>
      {[-1, 1].map((sg) => (
        <group key={sg}>
          <P g={G.box(300, 36, 260)} c={mix("#4b4f42")} position={[sg * (BR.L / 2 + 150 - 2), BR.water + 16, 0]} o={false} />
          <P g={G.box(300, 5, 250)} c={mix("#3f6a3c")} position={[sg * (BR.L / 2 + 150 - 2), BR.water + 36.5, 0]} o={false} />
          <P g={G.box(300, 1.2, 260)} c={mix("#8a8a7c")} position={[sg * (BR.L / 2 + 150 - 2), BR.water + 0.2, 0]} o={false} />
          <P g={G.cone(80, 60, 7)} c={mix("#3b5640")} position={[sg * 230, BR.water + 30, -90]} scale={[1.6, 1, 1.1]} o={false} />
          <P g={G.cone(60, 46, 7)} c={mix("#324c38")} position={[sg * 280, BR.water + 22, 60]} scale={[1.4, 1, 1.2]} o={false} />
        </group>
      ))}
      {trees.map((t, i) => (
        <group key={i} position={[t.x, -2, t.z]} rotation={[0, 0, Math.sin(tt * (1.4 + rng(i + 9) * 0.8) + i) * 0.035 * wind + 0.03 * wind]}>
          <P g={G.cyl(0.25 * t.s * 0.3, 0.35 * t.s * 0.3, t.s * 0.7, 6)} c="#4a3524" position={[0, t.s * 0.35, 0]} o={false} />
          <P g={G.cone(t.s * 0.62, t.s * 1.5, 7)} c={mix(t.c)} position={[0, t.s * 1.1, 0]} o={false} />
          <P g={G.cone(t.s * 0.48, t.s * 1.2, 7)} c={mix(t.c)} position={[0, t.s * 1.8, 0]} o={false} />
          <P g={G.cone(t.s * 0.32, t.s * 0.9, 7)} c={mix("#3f6a45")} position={[0, t.s * 2.4, 0]} o={false} />
        </group>
      ))}
      {/* pohon daun lebar sebagai selingan warna */}
      {Array.from({ length: 40 }, (_, i) => {
        const sg = i % 2 ? 1 : -1; const x = sg * (108 + rng(i + 200) * 90); const z = (rng(i + 240) - 0.5) * 150; const r = 2.4 + rng(i + 280) * 2.2;
        return (
          <group key={`d${i}`} position={[x, -2, z]} rotation={[0, 0, Math.sin(tt * 1.7 + i) * 0.04 * wind + 0.04 * wind]}>
            <P g={G.cyl(0.35, 0.5, r * 1.1, 6)} c="#5a4028" position={[0, r * 0.55, 0]} o={false} />
            <P g={G.sph(r, 10, 8)} c={mix(["#7a9a3c", "#c8963c", "#4f8a46", "#a8a040"][i % 4])} position={[0, r * 1.6, 0]} o={false} />
          </group>
        );
      })}
      {/* batu pantai di tepi air */}
      {Array.from({ length: 36 }, (_, i) => {
        const sg = i % 2 ? 1 : -1; const x = sg * (104 + rng(i + 300) * 10); const z = (rng(i + 320) - 0.5) * 120; const r = 1.2 + rng(i + 340) * 2.4;
        return <P key={`r${i}`} g={G.sph(r, 7, 5)} c={mix(["#7a7a72", "#8a8478", "#68685f"][i % 3])} position={[x, BR.water + 0.8, z]} scale={[1.4, 0.7, 1]} o={false} />;
      })}
      {/* rumah kecil di tebing */}
      {[[-1, 140, 40, "#c8503c"], [-1, 165, -30, "#d6c08a"], [1, 150, 50, "#c8503c"], [1, 178, -45, "#8a6a4a"], [1, 128, -70, "#d6c08a"]].map(([sg, x, z, rc], i) => (
        <group key={`h${i}`} position={[(sg as number) * (x as number), BR.water + 35, z as number]}>
          <P g={G.box(7, 4.5, 6)} c={mix("#e8dfc8")} position={[0, 2.25, 0]} o={false} />
          <P g={G.cone(5.6, 3.2, 4)} c={mix(rc as string)} position={[0, 6.1, 0]} rotation={[0, Math.PI / 4, 0]} o={false} />
          <P g={G.box(1.2, 2.2, 0.2)} c="#6a4a2c" position={[0, 1.1, 3.05]} o={false} />
        </group>
      ))}
      {/* perahu nelayan & layar di selat */}
      {[[-55, 70, 0.3, "#c8503c"], [60, -75, -0.5, "#2c4a6a"], [-22, -85, 1.2, "#e8dfc8"], [95, 40, 0.8, "#c8963c"]].map(([x, z, ry, c], i) => (
        <group key={`b${i}`} position={[x as number, BR.water + 0.4, z as number]} rotation={[0, ry as number, 0]}>
          <P g={G.box(7, 1.4, 2.4)} c={mix(c as string)} position={[0, 0.5, 0]} o={false} />
          <P g={G.box(2.4, 1.6, 1.8)} c={mix("#e8dfc8")} position={[-1, 1.8, 0]} o={false} />
          <P g={G.cyl(0.12, 0.12, 5, 5)} c="#5a4028" position={[1.6, 3.5, 0]} o={false} />
          <P g={G.box(0.08, 3.4, 2.2)} c="#f2ece0" position={[1.6, 3.6, 0.1]} o={false} />
        </group>
      ))}
      {/* dermaga kayu kecil */}
      <P g={G.box(18, 0.5, 3)} c="#6a4a2c" position={[-124, BR.water + 3, 52]} o={false} />
      {[-130, -124, -118].map((x) => <P key={x} g={G.cyl(0.3, 0.3, 5, 6)} c="#4a3524" position={[x, BR.water + 1, 52]} o={false} />)}
      {/* bukit jauh berlapis kabut */}
      {[[-380, -330, 70, "#5a7684"], [-140, -420, 85, "#668290"], [180, -410, 75, "#5a7684"], [420, -320, 65, "#668290"], [-430, 200, 60, "#668290"], [450, 190, 62, "#5a7684"]].map(([x, z, h, c], i) => (
        <P key={`m${i}`} g={G.cone(130, h as number, 6)} c={c as string} position={[x as number, BR.water + (h as number) / 2 - 4, z as number]} scale={[1.8, 1, 1.2]} o={false} />
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ percikan air raksasa */
export const SplashColumn: React.FC<{ at: Vec3; t: number; size?: number }> = ({ at, t, size = 1 }) => {
  const tex = useMemo(() => getSoftPuffTex(), []);
  if (t <= 0 || t > 5) return null;
  return (
    <group position={at}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + rng(i) * 0.5;
        const sp = (8 + rng(i + 3) * 10) * size;
        const rise = Math.max(0, Math.min(1, t / 0.8));
        const y = 4 + (sp * 0.9 * t - 0.5 * 9.8 * t * t * 0.9) * (0.7 + rise * 0.3);
        const r = (3 + t * sp * 0.35) * 0.5;
        const sc = (6 + rng(i + 7) * 7) * size * (0.6 + t * 0.35);
        const o = Math.max(0, 0.7 - t * 0.17);
        return (
          <sprite key={i} position={[Math.cos(a) * r, Math.max(0, y), Math.sin(a) * r]} scale={[sc, sc, 1]} renderOrder={15}>
            <spriteMaterial map={tex} color="#eef5f4" transparent opacity={o} depthWrite={false} />
          </sprite>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => (
        <sprite key={`c${i}`} position={[(rng(i + 20) - 0.5) * 5 * size, (3 + i * 3.2) * size * Math.min(1, t * 1.3), (rng(i + 30) - 0.5) * 4 * size]} scale={[(8 + i) * size, (8 + i) * size, 1]} renderOrder={15}>
          <spriteMaterial map={tex} color="#e6f0ef" transparent opacity={Math.max(0, 0.6 - t * 0.16)} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};

/** bendera/windsock di puncak menara agar angin terbaca */
export const TowerFlag: React.FC<{ pos: Vec3; t: number; wind: number }> = ({ pos, t, wind }) => (
  <group position={pos}>
    <Box s={[0.12, 4, 0.12]} c="#44504a" p={[0, 2, 0]} />
    <group position={[0, 3.6, 0]} rotation={[0, 0, -wind * 1.25 + Math.sin(t * 9) * 0.06 * wind]}>
      <P g={G.cone(0.45, 3.2, 12)} c="#e86a2a" position={[1.6, 0, 0]} rotation={[0, 0, -Math.PI / 2]} o={1.2} />
    </group>
  </group>
);
