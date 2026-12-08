/* ================================================================== */
/* LATAR 3D "SAWAH INI DIRAMPOK TIAP MALAM" — toon / cel-shaded        */
/*  Sawah terasering, gunung berlapis, kelapa, bambu, irigasi, gubuk,  */
/*  orang-orangan, padi instancing bergoyang. Dua suasana: senja/malam */
/* ================================================================== */
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost, P, Box, G, OutlineCtx, loadGlbCached } from "../../engine";
import type { Vec3 } from "../../engine";
import { RetroSky } from "../../style";
import { BurungHantu, Gubuk, Kentongan, OrangOrangan, Rubuha, Tikus } from "./props";

export type Mood = "senja" | "malam" | "siang";

type Pal = {
  sky: "kabut" | "malamKabut" | "siang"; fog: string; fogN: number; fogF: number;
  sun: string; sunI: number; sunPos: Vec3; rim: string; rimI: number; hemiSky: string; hemiGround: string; hemiI: number; bounce: string;
  mount: string[]; hill: string; ripe: string; ripe2: string; green: string; green2: string; water: string; dike: string; leaf: string; exposure: number; bloom: number;
};
const PAL: Record<Mood, Pal> = {
  senja: {
    sky: "kabut", fog: "#ecdcc4", fogN: 70, fogF: 470,
    sun: "#ffd9a0", sunI: 2.5, sunPos: [-50, 15, -90], rim: "#bcd4f0", rimI: 0.55, hemiSky: "#efe6d4", hemiGround: "#6a7a4a", hemiI: 1.0, bounce: "#a8b86a",
    mount: ["#7d9484", "#8aa090", "#96a898"], hill: "#6a8a3e", ripe: "#cfb04a", ripe2: "#b8963a", green: "#86a844", green2: "#6a9238", water: "#d6dfd4", dike: "#7a5a3a", leaf: "#4a8038", exposure: 1.06, bloom: 0.45,
  },
  siang: {
    sky: "siang", fog: "#e4eef2", fogN: 120, fogF: 520,
    sun: "#fff4e0", sunI: 3.2, sunPos: [-30, 50, 20], rim: "#bcd4f0", rimI: 0.4, hemiSky: "#eaf4ff", hemiGround: "#9ab070", hemiI: 1.4, bounce: "#b8c880",
    mount: ["#8fb0c8", "#9ab8d0", "#a8c2d8"], hill: "#7aa84a", ripe: "#e0c050", ripe2: "#c8a640", green: "#8ec040", green2: "#74ac38", water: "#bfe0ee", dike: "#9a7048", leaf: "#52a040", exposure: 1.05, bloom: 0.35,
  },
  malam: {
    sky: "malamKabut", fog: "#3a4668", fogN: 60, fogF: 400,
    sun: "#c8d4ff", sunI: 2.4, sunPos: [40, 30, -70], rim: "#9ab4f0", rimI: 1.2, hemiSky: "#6a7ca8", hemiGround: "#2a3a48", hemiI: 1.3, bounce: "#3a5a6a",
    mount: ["#3e4c7a", "#38466f", "#4a5280"], hill: "#3a6a5c", ripe: "#a89a60", ripe2: "#8a7c4c", green: "#4a7a68", green2: "#3a6a58", water: "#8a9cc8", dike: "#5a5470", leaf: "#2a5a48", exposure: 1.1, bloom: 0.6,
  },
};

/* gradient toon 4 tingkat dipakai semua material instancing */
const GRAD = (() => {
  const t = new THREE.DataTexture(new Uint8Array([60, 120, 190, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();
const toonMat = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD });
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/* ---------------- teras sawah ---------------- */
const NT = 6;           // jumlah teras
const TD = 15;          // kedalaman teras
const terrZ = (i: number) => -i * TD - 4;
const terrY = (i: number) => i * 1.05;
const wob = (x: number, i: number) => Math.sin(x * 0.07 + i * 1.7) * 2.2 + Math.sin(x * 0.19 + i) * 0.6;
const kind = (i: number): "ripe" | "green" | "water" => (["ripe", "water", "green", "ripe", "water", "green"] as const)[i % 6];

const Terraces: React.FC<{ pal: Pal; f: number; mood: Mood }> = ({ pal, f, mood }) => {
  const soil = useMemo(() => {
    const a: { p: Vec3; s: Vec3; c: string }[] = [];
    for (let i = 0; i < NT; i++) {
      const k = kind(i);
      for (let x = -90; x < 90; x += 1.5) {
        const zc = terrZ(i) + wob(x, i);
        a.push({ p: [x, terrY(i) - 0.45, zc], s: [1.52, 0.9, TD], c: k === "water" ? pal.water : pal.hill });
        a.push({ p: [x, terrY(i) + 0.04, zc + TD / 2 - 0.35], s: [1.52, 0.34, 0.9], c: pal.dike }); // pematang depan
        // tebing tanah antar teras
        a.push({ p: [x, terrY(i) - 0.9 - 0.1, zc + TD / 2 + 0.1], s: [1.52, 1.2, 0.5], c: pal.dike });
      }
    }
    return a;
  }, [pal]);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!, d = new THREE.Object3D(), col = new THREE.Color();
    soil.forEach((s, i) => { d.position.set(...s.p); d.scale.set(...s.s); d.rotation.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.set(s.c)); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [soil]);
  const mat = useMemo(() => toonMat("#ffffff"), []);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  return <instancedMesh ref={ref} args={[geo, mat, soil.length]} castShadow receiveShadow />;
};

/* padi: tuft cone dengan goyang angin per frame */
const Rice: React.FC<{ pal: Pal; f: number; mood: Mood }> = ({ pal, f, mood }) => {
  const clumps = useMemo(() => {
    const r = rng(11), a: { x: number; y: number; z: number; k: string; h: number; ph: number }[] = [];
    for (let i = 0; i < NT; i++) {
      const k = kind(i);
      const wt = k === "water", dx = wt ? 0.95 : 0.62, dz = wt ? 0.85 : 0.55;
      for (let x = -62; x < 62; x += dx) {
        for (let row = 0; row < (wt ? 15 : 24); row++) {
          const z = terrZ(i) + wob(x, i) - TD / 2 + 1.4 + row * dz + (r() - 0.5) * 0.18;
          a.push({ x: x + (r() - 0.5) * 0.22 + (row % 2) * 0.31, y: terrY(i), z, k, h: wt ? 0.3 + r() * 0.12 : 0.8 + r() * 0.35, ph: r() * 6.28 });
        }
      }
    }
    return a;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let b = 0; b < 5; b++) {
      const g = new THREE.ConeGeometry(0.055, 1, 4, 1); g.translate(0, 0.5, 0);
      const a = (b / 5) * Math.PI * 2;
      g.rotateZ(Math.cos(a) * 0.28); g.rotateX(Math.sin(a) * 0.28);
      parts.push(g);
    }
    let n = 0; parts.forEach((g) => (n += g.attributes.position.count));
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx: number[] = []; let o = 0;
    parts.forEach((g) => {
      pos.set(g.attributes.position.array as Float32Array, o * 3); nor.set(g.attributes.normal.array as Float32Array, o * 3);
      (g.index as THREE.BufferAttribute).array.forEach((v) => idx.push(v + o)); o += g.attributes.position.count;
    });
    const m = new THREE.BufferGeometry();
    m.setAttribute("position", new THREE.BufferAttribute(pos, 3)); m.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); m.setIndex(idx);
    return m;
  }, []);
  const mat = useMemo(() => toonMat("#ffffff"), []);
  useLayoutEffect(() => {
    const m = ref.current!, col = new THREE.Color();
    clumps.forEach((c, i) => {
      const ripe = c.k === "ripe";
      m.setColorAt(i, col.set(ripe ? (c.ph > 3.1 ? pal.ripe : pal.ripe2) : (c.ph > 3.1 ? pal.green : pal.green2)));
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [clumps, pal]);
  useLayoutEffect(() => {
    const m = ref.current!, d = new THREE.Object3D(), t = f / 60;
    clumps.forEach((c, i) => {
      const w = Math.sin(t * 1.6 + c.x * 0.22 + c.z * 0.12) * 0.14 + Math.sin(t * 3.1 + c.ph) * 0.03;
      d.position.set(c.x, c.y, c.z);
      d.rotation.set(0.05 + Math.sin(t * 1.3 + c.z * 0.2) * 0.05, 0, -0.08 - w);
      const clr = c.k !== "water" && c.z > -1.8 && Math.abs(c.x) < 16 ? (c.z > -0.3 ? 0.09 : 0.28) : 1; // jalur pematang depan dipangkas agar tokoh terlihat
      d.scale.set(1.15, (c.k === "ripe" ? c.h * 1.25 : c.h) * clr, 1.15);
      d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [f, clumps]);
  return <instancedMesh ref={ref} args={[geo, mat, clumps.length]} castShadow receiveShadow />;
};

/* ---------------- gunung & bukit berlapis ---------------- */
const Mountains: React.FC<{ pal: Pal }> = ({ pal }) => (
  <group>
    <P g={G.cyl(10, 150, 120, 36)} c={pal.mount[0]} position={[45, 55, -340]} o={false} />
    <P g={G.cyl(0.1, 12, 6, 24)} c={pal.mount[1]} position={[45, 118, -340]} o={false} />
    <P g={G.cyl(4, 70, 80, 28)} c={pal.mount[2]} position={[-20, 38, -310]} o={false} />
    <P g={G.cyl(3, 60, 60, 28)} c={pal.mount[1]} position={[120, 28, -300]} o={false} />
    <P g={G.sph(1, 28, 16)} c={pal.mount[1]} position={[-110, 5, -300]} scale={[130, 70, 70]} o={false} />
    <P g={G.sph(1, 28, 16)} c={pal.mount[2]} position={[170, 0, -280]} scale={[110, 55, 60]} o={false} />
    <P g={G.sph(1, 28, 16)} c={pal.hill} position={[-40, -8, -210]} scale={[110, 30, 40]} o={false} />
    <P g={G.sph(1, 28, 16)} c={pal.hill} position={[100, -10, -200]} scale={[90, 28, 36]} o={false} />
    <P g={G.sph(1, 28, 16)} c={pal.hill} position={[-150, -10, -190]} scale={[100, 30, 36]} o={false} />
  </group>
);

/* ---------------- aset kit CC0 (Quaternius Stylized Nature MegaKit) ---------------- */
const KIT_NAMES = ["CommonTree_1", "CommonTree_2", "CommonTree_3", "CommonTree_4", "Bush_Common", "Bush_Common_Flowers", "Grass_Common_Short", "Grass_Common_Tall", "Grass_Wispy_Tall", "Clover_1", "Rock_Medium_1", "Rock_Medium_2", "Rock_Medium_3", "Flower_3_Group", "Flower_4_Group", "Plant_1_Big", "Plant_7_Big"];
const KitCtx = React.createContext<Record<string, THREE.Group>>({});

/** Memuat semua aset kit SEKALI (satu delayRender) lalu membagikannya lewat context. */
const KitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { invalidate, advance } = useThree();
  const [lib, setLib] = useState<Record<string, THREE.Group>>({});
  const [handle] = useState(() => delayRender("kit nature"));
  useEffect(() => {
    Promise.all(KIT_NAMES.map((n) => loadGlbCached(`models/kit/nature/${n}.gltf`).then((g) => [n, g] as const)))
      .then((e) => setLib(Object.fromEntries(e)))
      .catch((err) => { console.error(err); continueRender(handle); });
  }, [handle]);
  useEffect(() => {
    if (!Object.keys(lib).length) return;
    invalidate();
    const id = requestAnimationFrame(() => { invalidate(); advance(performance.now() / 1000, true); requestAnimationFrame(() => { invalidate(); advance(performance.now() / 1000, true); continueRender(handle); }); });
    return () => cancelAnimationFrame(id);
  }, [lib, handle, invalidate, advance]);
  return <KitCtx.Provider value={lib}>{children}</KitCtx.Provider>;
};

const Kit: React.FC<{ n: string; p: Vec3; s?: number; r?: number; sway?: number; f?: number }> = ({ n, p, s = 1, r = 0, sway = 0, f = 0 }) => {
  const sc = useContext(KitCtx)[n];
  const obj = useMemo(() => {
    if (!sc) return null;
    const c = sc.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      const x = (m.material as THREE.MeshStandardMaterial);
      x.roughness = 1; x.metalness = 0;
    });
    return c;
  }, [sc]);
  if (!obj) return null;
  return <group position={p} rotation={[Math.sin(f / 60 * 1.3 + p[0]) * sway, r, 0]} scale={s}><primitive object={obj} /></group>;
};

/* ---------------- pohon kelapa ---------------- */
const Kelapa: React.FC<{ p: Vec3; h?: number; lean?: number; f: number; seed?: number; leaf: string }> = ({ p, h = 11, lean = 0.2, f, seed = 0, leaf }) => {
  const segs = 8;
  return (
    <group position={p} rotation={[0, seed, 0]}>
      {Array.from({ length: segs }, (_, i) => {
        const u = i / segs, x = Math.sin(u * lean * 2.2) * h * u * 0.5 * (lean * 4);
        return <P key={i} g={G.cyl(0.38 - u * 0.14, 0.44 - u * 0.14, h / segs + 0.08, 8)} c={i % 2 ? "#8a6a48" : "#7a5a3a"} position={[x, (u + 0.5 / segs) * h, 0]} rotation={[0, 0, -lean * (0.3 + u) * 0.5]} o={1.5} />;
      })}
      <group position={[Math.sin(lean * 2.2) * h * 0.5 * lean * 4, h, 0]}>
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2, sway = Math.sin(f / 60 * 1.4 + i + seed) * 0.05;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <group rotation={[0.35 + sway, 0, 0]}>
                <P g={G.box(0.8, 0.1, 4.6)} c={leaf} position={[0, 0, 2.3]} rotation={[0.35, 0, 0]} o={1.5} />
                <P g={G.box(0.6, 0.08, 2.4)} c={leaf} position={[0, -1.3, 5.2]} rotation={[0.9, 0, 0]} o={1.5} />
              </group>
            </group>
          );
        })}
        {[[-0.25, -0.2, 0.2], [0.25, -0.25, -0.15], [0, -0.3, 0.35]].map((q, i) => <P key={i} g={G.sph(0.3, 10, 8)} c="#7a8a2a" position={q as Vec3} o={1.5} />)}
      </group>
    </group>
  );
};

const Bambu: React.FC<{ p: Vec3; n?: number; f: number; leaf: string }> = ({ p, n = 9, f, leaf }) => {
  const r = rng(Math.abs(Math.floor(p[0] * 7 + p[2])) + 3);
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const h = 8 + r() * 5, a = r() * 6.28, d = r() * 1.6, bend = 0.06 + r() * 0.08, sw = Math.sin(f / 60 * 1.2 + i) * 0.02;
        return (
          <group key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d]} rotation={[sw, 0, -bend]}>
            <P g={G.cyl(0.1, 0.13, h, 6)} c="#9aa84a" position={[0, h / 2, 0]} o={1.5} />
            {[0.3, 0.55, 0.8].map((u) => <P key={u} g={G.cyl(0.14, 0.14, 0.06, 6)} c="#6a7a2a" position={[0, h * u, 0]} o={false} />)}
            {[0, 1, 2].map((k) => <P key={k} g={G.cone(0.3, 1.8, 4)} c={leaf} position={[Math.cos(k * 2.1) * 0.5, h - 0.2 - k * 0.5, Math.sin(k * 2.1) * 0.5]} rotation={[Math.sin(k * 2.1) * 1.1, 0, -Math.cos(k * 2.1) * 1.1]} o={1.5} />)}
          </group>
        );
      })}
    </group>
  );
};

/* ---------------- parit irigasi + air ---------------- */
const Parit: React.FC<{ pal: Pal; f: number }> = ({ pal, f }) => (
  <group position={[-9, terrY(0) + 0.02, terrZ(0) + TD / 2 + 3.5]}>
    <Box s={[80, 0.5, 2.4]} c={pal.dike} p={[0, -0.1, 0]} />
    <Box s={[80, 0.12, 1.7]} c={pal.water} p={[0, 0.2, 0]} o={false} />
    {Array.from({ length: 14 }, (_, i) => {
      const x = ((i * 6 + f * 0.05) % 80) - 40;
      return <Box key={i} s={[1.8, 0.04, 0.12]} c="#ffffff" p={[x, 0.27, Math.sin(i * 2.3) * 0.5]} o={false} />;
    })}
  </group>
);

/* ---------------- serangga/burung/kunang-kunang ---------------- */
const Burung: React.FC<{ f: number }> = ({ f }) => (
  <group>
    {Array.from({ length: 7 }, (_, i) => {
      const t = f / 60 * 0.6 + i * 0.7, x = -60 + ((t * 18) % 160), y = 26 + Math.sin(t * 2 + i) * 2 + i * 1.3, flap = Math.sin(f / 60 * 9 + i) * 0.7;
      return (
        <group key={i} position={[x, y, -80 - i * 6]}>
          {[-1, 1].map((s) => <P key={s} g={G.box(1.6, 0.05, 0.42)} c="#2a2230" position={[s * 0.8, 0, 0]} rotation={[0, 0, s * flap]} o={false} />)}
        </group>
      );
    })}
  </group>
);

const Kunang: React.FC<{ f: number }> = ({ f }) => {
  const pts = useMemo(() => Array.from({ length: 90 }, (_, i) => { const r = rng(i + 5); return { x: -40 + r() * 80, y: 0.6 + r() * 4, z: -60 + r() * 60, ph: r() * 6.28 }; }), []);
  return (
    <group>
      {pts.map((p, i) => {
        const t = f / 60, k = 0.5 + 0.5 * Math.sin(t * 2.2 + p.ph);
        return <mesh key={i} position={[p.x + Math.sin(t * 0.7 + p.ph) * 1.4, p.y + Math.sin(t * 1.1 + p.ph) * 0.5, p.z + Math.cos(t * 0.6 + p.ph) * 1.4]}>
          <sphereGeometry args={[0.07 + k * 0.05, 6, 5]} />
          <meshBasicMaterial color="#f2ff9a" transparent opacity={0.35 + k * 0.65} toneMapped={false} />
        </mesh>;
      })}
    </group>
  );
};

/* ---------------- adegan lengkap ---------------- */
export const LatarSawah: React.FC<{ mood: Mood; f: number; cam: Cam; focusRange?: number; blur?: number; showStory?: boolean; children?: React.ReactNode }> = ({ mood, f, cam, focusRange = 9, blur = 3.2, showStory = true, children }) => {
  const pal = PAL[mood];
  const night = mood === "malam";
  const z0 = terrZ(0), y0 = terrY(0);
  const far = (x: number, z: number) => Math.hypot(x - cam.pos[0], z - cam.pos[2]) > 8; // buang aset yang menempel di lensa
  return (
    <OutlineCtx.Provider value={false}>
     <KitProvider>
      <Rig cam={cam} />
      <RetroSky at={cam.pos} pal={pal.sky} sunU={night ? 0.7 : 0.2} />
      <fog attach="fog" args={[pal.fog, pal.fogN, pal.fogF]} />
      <hemisphereLight args={[pal.hemiSky, pal.hemiGround, pal.hemiI]} />
      <directionalLight position={pal.sunPos} intensity={pal.sunI} color={pal.sun} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={4} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={50} shadow-camera-bottom={-50} shadow-camera-near={1} shadow-camera-far={260} shadow-bias={-0.0006} />
      <directionalLight position={[40, 18, -60]} intensity={pal.rimI} color={pal.rim} />
      <directionalLight position={[0, -8, 10]} intensity={0.3} color={pal.bounce} />

      <Mountains pal={pal} />
      <Terraces pal={pal} f={f} mood={mood} />
      <Rice pal={pal} f={f} mood={mood} />
      <Parit pal={pal} f={f} />

      {/* tepi dunia: tanah depan agar tak terlihat ujung */}
      <Box s={[300, 1, 40]} c={pal.hill} p={[0, y0 - 1.2, z0 + 40]} o={false} />

      {/* pohon & bambu */}
      <Bambu p={[34, y0, z0 - 6]} f={f} leaf={pal.leaf} />
      <Bambu p={[-60, terrY(1), terrZ(1)]} n={11} f={f} leaf={pal.leaf} />
      <Bambu p={[64, terrY(2), terrZ(2)]} n={10} f={f} leaf={pal.leaf} />

      {children}
      {showStory && <>
      {/* cerita: gubuk, orang-orangan, kentongan, rubuha */}
      <Gubuk p={[-8, y0 + 0.2, z0 + 3]} r={[0, 0.5, 0]} s={1.5} />
      <OrangOrangan p={[8, y0 + 0.1, z0 - 4]} r={[0, -0.3, 0]} s={1.1} sway={Math.sin(f / 60 * 1.4)} />
      <Kentongan p={[-14, y0 + 0.1, z0 + 5]} r={[0, 0.4, 0]} s={1.3} />
      <Rubuha p={[16, y0 + 0.1, z0 - 10]} r={[0, -0.5, 0]} s={1.2} />
      {night && <pointLight position={[-8, y0 + 3.4, z0 + 3]} color="#ffb060" intensity={40} distance={20} decay={2} />}
      {night && <mesh position={[-8.3, y0 + 3.3, z0 + 4.2]}><sphereGeometry args={[0.22, 10, 8]} /><meshBasicMaterial color="#ffc880" toneMapped={false} /></mesh>}

      {/* tikus merayap di barisan padi + burung hantu */}
      {night && [[-3, -2], [2, -5], [6, -2.5], [-1.5, -8]].map(([x, dz], i) => (
        <Tikus key={i} p={[x + Math.sin(f / 60 * 0.8 + i) * 0.8, y0 + 0.05, z0 + dz]} r={[0, -0.5 + i, 0]} s={0.7} mouth={Math.max(0, Math.sin(f / 60 * 9 + i))} />
      ))}
      {night && <BurungHantu p={[16, y0 + 5.9, z0 - 10]} r={[0, 0.3, 0]} s={0.55} wings={0.1} />}
      </>}


      {/* ===== aset kit CC0: hutan di bukit, pohon di tepi teras, rumput/bunga/tanaman rapat, batu ===== */}
      {Array.from({ length: 26 }, (_, i) => {
        const x = -150 + i * 11.5 + ((i * 7) % 5), z = -150 - ((i * 13) % 40);
        return <Kit key={`h${i}`} n={`CommonTree_${(i % 4) + 1}`} p={[x, 1 + (i % 3) * 1.5, z]} s={3.4 + (i % 4) * 0.7} r={i * 1.3} sway={0.01} f={f} />;
      })}
      {Array.from({ length: NT }, (_, i) => [-1, 1].flatMap((sd) => [0, 1, 2].map((k) => (
        <Kit key={`s${i}-${sd}-${k}`} n={`CommonTree_${((i + k) % 4) + 1}`} p={[sd * (50 + k * 9 + (i % 2) * 4), terrY(i), terrZ(i) + 1 - k * 3]} s={4.2 + ((i + k) % 3) * 0.8} r={i + k + sd} sway={0.012} f={f} />
      ))))}
      {Array.from({ length: NT }, (_, i) => Array.from({ length: 34 }, (_, k) => {
        const x = -62 + k * 3.7 + (i % 2) * 1.8;
        const names = ["Grass_Common_Tall", "Grass_Wispy_Tall", "Grass_Common_Short", "Clover_1", "Plant_1_Big", "Grass_Common_Tall"];
        if (!far(x, terrZ(i) + TD / 2 + 0.5 + wob(x, i))) return null;
        return <Kit key={`g${i}-${k}`} n={names[(i + k) % names.length]} p={[x, terrY(i) + 0.12, terrZ(i) + TD / 2 + 0.5 + wob(x, i)]} s={1.5 + ((i * 3 + k) % 3) * 0.35} r={k * 0.9} sway={0.05} f={f} />;
      }))}
      {Array.from({ length: NT }, (_, i) => Array.from({ length: 9 }, (_, k) => {
        const x = -58 + k * 14 + (i % 3) * 3;
        if (!far(x, terrZ(i) + TD / 2 + 0.1 + wob(x, i))) return null;
        return <Kit key={`fl${i}-${k}`} n={k % 2 ? "Flower_3_Group" : "Flower_4_Group"} p={[x, terrY(i) + 0.14, terrZ(i) + TD / 2 + 0.1 + wob(x, i)]} s={0.75} r={k} />;
      }))}
      {[-26, -20, -3, 10, 22, 30].map((x, k) => <Kit key={`r${k}`} n={`Rock_Medium_${(k % 3) + 1}`} p={[x, y0 - 0.15, z0 + TD / 2 + 5.2]} s={0.35 + (k % 3) * 0.15} r={k * 1.7} />)}
      {[-40, 30, 50, -60, 62].filter((x) => far(x, z0 + 8)).map((x, k) => <Kit key={`fe${k}`} n={k % 2 ? "Plant_7_Big" : "Plant_1_Big"} p={[x, y0 + 0.1, z0 + 9 - k * 1.5]} s={2.4} r={k * 2} />)}

      {!night && mood === "senja" && <Burung f={f} />}
      {night && <Kunang f={f} />}

      <CinePost look={{ exposure: pal.exposure, env: 0.34, ao: 1.3, aoRadius: 1.2, bloom: pal.bloom, ink: { strength: 0, contrast: 1.05, saturation: 1.12 }, dof: { focus: cam.look, range: focusRange, blur } }} />
     </KitProvider>
    </OutlineCtx.Provider>
  );
};

/* ---------------- pratinjau 6 sudut kamera ---------------- */
const SHOTS: { mood: Mood; cam: Cam; range: number; blur: number; name: string }[] = [
  { mood: "senja", name: "Senja: lebar teras + gunung", cam: { pos: [-6, 9, 22], look: [8, 5, -40], fov: 52, roll: 0 }, range: 40, blur: 2.2 },
  { mood: "senja", name: "Senja: rendah di antara padi", cam: { pos: [2, 1.6, 6], look: [0, 1.4, -14], fov: 48, roll: 0 }, range: 8, blur: 4.2 },
  { mood: "senja", name: "Senja: gubuk + orang-orangan", cam: { pos: [14, 3.2, 18], look: [-2, 3.4, -4], fov: 46, roll: 0 }, range: 12, blur: 3.4 },
  { mood: "senja", name: "Senja: udara (aerial)", cam: { pos: [-30, 38, 30], look: [4, 3, -40], fov: 50, roll: 0 }, range: 60, blur: 1.8 },
  { mood: "malam", name: "Malam: wide, kunang-kunang", cam: { pos: [-4, 6.5, 20], look: [6, 3.5, -30], fov: 52, roll: 0 }, range: 30, blur: 2.4 },
  { mood: "malam", name: "Malam: tikus + burung hantu", cam: { pos: [6, 1.4, 6], look: [3, 2.0, -6], fov: 46, roll: 0 }, range: 7, blur: 4.4 },
];
export const LATAR_PICKS = SHOTS.length;

export const PratinjauLatarSawah: React.FC = () => {
  const f = useCurrentFrame();
  const s = SHOTS[Math.min(SHOTS.length - 1, f)];
  return (
    <AbsoluteFill style={{ background: "#101830" }}>
      <ThreeCanvas width={1080} height={1920} shadows dpr={1} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: s.cam.fov, near: 0.15, far: 1200, position: s.cam.pos }}>
        <LatarSawah mood={s.mood} f={f * 40} cam={s.cam} focusRange={s.range} blur={s.blur} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
