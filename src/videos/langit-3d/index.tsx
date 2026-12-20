/* ================================================================== */
/* PERANG KHATULISTIWA — Langit Nusantara v3 (90 dtk, 24 fps).        */
/* Latar = set Blender (public/langit/sets, blender/langit-nusantara/  */
/* sets.py). Tiap shot mengikuti satu kalimat narasi; aksi tokoh,      */
/* kapal & pesawat dipicu di kata kuncinya. Mulut tokoh mengikuti      */
/* amplop suara asli (envelope.json, scripts/audio/langit_envelope.py).*/
/* ================================================================== */
import { District, Ocean, Weather } from "./world";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/anton/400.css";
import { ThreeCanvas } from "@remotion/three";
import { useLoader, useThree } from "@react-three/fiber";
import * as T from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { Rig } from "../../camera";
import { useGlbScene } from "../../engine/glbLoader";
import { BeanCard } from "../../characters/CharacterCard";
import { drawRetro, retroHandCanvas, INK, type RetroParams } from "../../characters/drawRetro";
import { faceAt, type Hit } from "../../characters/faceLife";
import type { Mood } from "../../characters/faceLife";
import { bodyAt } from "../../characters/bodyLife";
import { CinePost } from "../uji-acuan/cinepost";
import captions from "../langit-nusantara/captions.json";
import ENV from "./envelope.json";
import WARP from "./warp.json";

void District;
type V = [number, number, number];
const { sin: S, cos: C, PI, abs, max, min } = Math;
const each = (n: number, fn: (i: number) => React.ReactNode) => Array.from({ length: n }, (_, i) => fn(i));
const frac = (x: number) => x - Math.floor(x),
  r = (i: number) => frac(S(713 * i + 14) * 75517);
const sat = (v: number) => min(1, max(0, v)),
  smooth = (v: number) => sat(v) ** 2 * (3 - 2 * sat(v)),
  lerp = (a: number, b: number, k: number) => a + (b - a) * k,
  L3 = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const ice = "#41eaff",
  gold = "#ffae42",
  red = "#ff3821",
  dark = "#101e32";
/** Peta waktu video (detik nyata) ↔ waktu desain adegan: pembuka direntang mengikuti narasi ElevenLabs. */
const interp = (x: number, a: number, b: number) => { const K = WARP as [number, number][]; for (let i = 1; i < K.length; i++) if (x <= K[i][a] || i === K.length - 1) { const k = (x - K[i - 1][a]) / (K[i][a] - K[i - 1][a]); return K[i - 1][b] + (K[i][b] - K[i - 1][b]) * k; } return x; };
export const toDesign = (real: number) => interp(real, 0, 1), toReal = (design: number) => interp(design, 1, 0);
const env = (t: number) => (ENV as number[])[min(2159, max(0, Math.round(toReal(t) * 24)))] ?? 0;
const within = (t: number, a: number, b: number) => t >= a && t < b;

/* ---------------------------------------------------------------- shot */
const SHOTS = [
  ["pantai", 0], ["armada", 3], ["ultimatum", 7], ["menolak", 12], ["gunung", 18], ["luncur", 23], ["sawah", 27],
  ["badai", 32], ["petir", 37], ["kejar", 43], ["kokpit", 45.65], ["jebakan", 48.2], ["kapal", 50], ["jakarta", 54],
  ["pasukan", 58], ["titan", 63], ["runtuh", 68], ["mundur", 72], ["tekad", 76], ["putar", 78.6], ["rumah", 81.3],
  ["nara", 82.3], ["banda", 83.5], ["jatuh", 86], ["mata", 89], ["", 90],
] as const;
type Shot = (typeof SHOTS)[number][0];
const shotAt = (t: number) => {
  let i = 0;
  while (i < SHOTS.length - 2 && t >= SHOTS[i + 1][1]) i++;
  const a = SHOTS[i][1], b = SHOTS[i + 1][1];
  return { id: SHOTS[i][0] as Shot, u: t - a, p: (t - a) / (b - a) };
};

/** Detik benturan besar → guncangan kamera. */
const IMPACTS: [number, number][] = [
  [16.85, 0.05], [19.4, 0.04], [25.35, 0.09], [26.1, 0.05], [32.4, 0.05], [33.5, 0.06], [34.6, 0.08], [35.9, 0.07], [37.4, 0.1], [39.05, 0.08],
  [40.35, 0.08], [49.05, 0.12], [51.25, 0.05], [52.6, 0.09], [55.2, 0.03], [60.2, 0.09], [62, 0.07], [64.4, 0.06], [68.3, 0.04], [69.5, 0.05],
  [70.7, 0.06], [71.3, 0.07], [84, 0.1], [88.4, 0.08],
];
const shakeAt = (t: number): V => {
  let a = 0;
  for (const [h, k] of IMPACTS) if (t >= h && t < h + 0.6) a = max(a, k * (1 - (t - h) / 0.6) ** 2);
  return [S(t * 97) * a * 4, C(t * 83) * a * 4, 0];
};
const BOLTS = [37.4, 39.05, 40.35, 49.05];
const FLASH = [3.3, 32.25, 35.5, 41.8, 44.6, 51, 54.1, 58.7, 64.25, 66.3, ...BOLTS];

/* ---------------------------------------------------------------- dasar */
const Box = ({ p, d, c = dark, e = 0, rot = [0, 0, 0] }: { p: V; d: V; c?: string; e?: number; rot?: V }) => (
  <mesh position={p} rotation={rot} castShadow={!e} receiveShadow>
    <boxGeometry args={d} />
    <meshStandardMaterial color={c} metalness={0.32} roughness={0.45} emissive={c} emissiveIntensity={e} />
  </mesh>
);
/** Lampu jendela Jakarta dipadamkan dengan bidang potong yang menyapu kota. */
const CUT = new T.Plane(new T.Vector3(0, 0, 1), 1000);
function Model({ source, tint, clip }: { source: T.Group | null; tint?: string; clip?: boolean }) {
  const model = useMemo(() => {
    const a = source?.clone();
    a?.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        if (tint || clip) {
          const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((x: T.Material) => {
            const k = x.clone() as T.MeshStandardMaterial;
            if (tint && k.color) k.color.multiply(new T.Color(tint));
            if (clip) k.clippingPlanes = [CUT];
            return k;
          });
          m.material = Array.isArray(m.material) ? mats : mats[0];
        }
      }
    });
    return a;
  }, [source, tint, clip]);
  return model ? <primitive object={model} dispose={null} /> : null;
}

/* ---------------------------------------------------------------- tokoh */
type Pose = Partial<RetroParams>;
const ARGA: RetroParams = { build: "sedang", shirt: "#334d56", pants: "#17263a", hair: "flat", hat: "helm", hatColor: "#192c46", buttons: true, badge: "#f6b537", belt: "#192332", collar: true, pocket: true } as RetroParams;
const RAKA: RetroParams = { build: "kekar", shirt: "#132b46", pants: "#17263a", hair: "flat", hat: "police", hatColor: "#f7f6eb", mustache: true, buttons: true, badge: "#f6b537", belt: "#192332", collar: true, pocket: true } as RetroParams;
const HALE: RetroParams = { build: "kekar", shirt: "#586a81", pants: "#2a3444", hair: "bald", hat: "baret", hatColor: "#234161", hatBadge: "#e8e8f0", buttons: true, badge: "#d8d8e0", belt: "#192332", collar: true, tie: "#1a2a4a" } as RetroParams;
/** Dr. Nara — peneliti Arunika di ruang komando (hijab, jas lab, kartu ID). */
const NARA: RetroParams = { build: "kurus", shirt: "#1d3a5c", pants: "#1a2638", hat: "hijab", hatColor: "#2f5f86", collar: true, aksesori: ["jasLab", { jenis: "idKantor", warna: "#2f6db5" }] } as RetroParams;
const NAK: RetroParams = { build: "kurus", umur: "anak", shirt: "#e53f23", pants: "#2a3a5a", hair: "side", hairColor: "#1a1210" } as RetroParams;
const PRAJURIT = (i: number): RetroParams => ({ build: (["sedang", "kekar", "kurus"] as const)[i % 3], shirt: "#3f4a34", motif: "loreng", motifWarna: "#2a301e", pants: "#3a4230", hat: "helm", hatColor: "#4a5636", belt: "#1c1a18", pocket: true, aksesori: [{ jenis: "sepatuBot", warna: "#1e1c1a" }] }) as RetroParams;

/** Bicara = amplop suara asli di jendela kalimat tokoh ini. */
const SPEAK: Record<string, [number, number][]> = {
  raka: [[24, 26.6], [74, 75.6]],
  arga: [[46, 49.7], [76, 82.1]],
  hale: [[8.6, 15.5]],
};
const talkOf = (who: string, t: number) => (SPEAK[who]?.some(([a, b]) => within(t, a, b)) ? env(t) : 0);

const pose = (base: RetroParams, who: string, t: number, o: { moods: [number, Mood][]; stance?: "tegak" | "tegang" | "duduk" | "santai"; lirik?: [number, number, number?][]; hits?: Hit[]; extra?: Pose; seed?: number }): RetroParams => {
  const f = Math.round(t * 24), talk = talkOf(who, t);
  const face = faceAt(f, {
    fps: 24, ekspresif: true, seed: o.seed ?? 3,
    moods: o.moods.map(([s, m]) => [Math.round(s * 24), m] as [number, Mood]),
    lirik: o.lirik?.map(([s, x, y]) => [Math.round(s * 24), x, y ?? 0] as [number, number, number]),
    hits: o.hits,
    talk,
  });
  return { ...base, ...bodyAt(f, { fps: 24, seed: o.seed ?? 3, stances: [[0, o.stance ?? "tegang"]] }), ...face, ...o.extra } as RetroParams;
};
const CARD = (warm: boolean, extra: object = {}) => ({ res: 1.5, shadow: false, rim: warm ? "#ffcc64" : "#6ee9ff", shade: "#233350", contactShadow: true, ...extra });

/** Kartu tokoh + benda tergambar di tangan (senapan, bendera). */
const Actor = ({ p, at, h, warm, card = {}, item }: { p: RetroParams; at: V; h: number; warm: boolean; card?: object; item?: "senapan" | "bendera" }) => (
  <BeanCard
    position={at}
    height={h}
    {...CARD(warm, card)}
    drawFn={(c) => {
      drawRetro(c, p);
      if (item === "senapan") {
        const a = retroHandCanvas(p, "R"), b = retroHandCanvas(p, "L");
        const dir = p.view === "sideL" ? -1 : 1;
        const y = (a[1] + b[1]) / 2 - 6;
        c.lineCap = "round";
        c.strokeStyle = INK; c.lineWidth = 30; c.beginPath(); c.moveTo(a[0] - dir * 70, y + 26); c.lineTo(a[0] + dir * 190, y - 4); c.stroke();
        c.strokeStyle = "#3a3e36"; c.lineWidth = 20; c.stroke();
        c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(a[0] + dir * 60, y + 10); c.lineTo(a[0] + dir * 70, y + 56); c.stroke();
      }
      if (item === "bendera") {
        const [x, y] = retroHandCanvas(p, "R");
        c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x, y - 230); c.stroke();
        const w = S(Date.now() * 0) + 1; void w;
        for (let k = 0; k < 2; k++) {
          c.beginPath();
          for (let i = 0; i <= 12; i++) { const u = i / 12; c.lineTo(x + u * 150, y - 230 + k * 50 + S(u * 5 + (p.seed ?? 0)) * 10 * u); }
          for (let i = 12; i >= 0; i--) { const u = i / 12; c.lineTo(x + u * 150, y - 180 + k * 50 + S(u * 5 + (p.seed ?? 0)) * 10 * u); }
          c.closePath(); c.fillStyle = k ? "#f6f2ea" : "#d8231e"; c.fill();
        }
        c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(x, y - 232, 150, 102);
      }
    }}
  />
);

/* ---------------------------------------------------------------- efek */
function Bolt({ from, to, seed, w = 0.35 }: { from: V; to: V; seed: number; w?: number }) {
  const curves = useMemo(() => {
    const jag = (a: V, b: V, n: number, amp: number, sd: number) => {
      const pts: T.Vector3[] = [];
      for (let i = 0; i <= n; i++) {
        const k = i / n, q = L3(a, b, k), e = S(PI * k) * amp;
        pts.push(new T.Vector3(q[0] + (r(sd + i) - 0.5) * e, q[1] + (r(sd + i + 40) - 0.5) * e * 0.3, q[2] + (r(sd + i + 80) - 0.5) * e));
      }
      return new T.CatmullRomCurve3(pts, false, "chordal", 0.1);
    };
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const main = jag(from, to, 16, len * 0.18, seed);
    const branch = [0.3, 0.55].map((k, i) => {
      const a = main.getPoint(k);
      return jag([a.x, a.y, a.z], [a.x + (r(seed + i) - 0.5) * len * 0.5, a.y - len * 0.25, a.z + (r(seed + i + 9) - 0.5) * len * 0.3], 8, len * 0.08, seed + 200 + i);
    });
    return [main, ...branch];
  }, [from, to, seed]);
  return (
    <>
      {curves.map((c, i) => (
        <mesh key={i}>
          <tubeGeometry args={[c, 64, i ? w * 0.45 : w, 5, false]} />
          <meshBasicMaterial color={[6, 8, 14]} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={to} color="#b8e8ff" intensity={4000} distance={90} decay={2} />
    </>
  );
}

/* ---------------------------------------------------------------- adegan */
function Scene({ t }: { t: number }) {
  const { id, u, p } = shotAt(t);
  const sky = useLoader(T.TextureLoader, ["front0.jpg", "front1.jpg", "glow.png", "cloud0.png", "cloud1.png", "cloud2.png", "cloud3.png"].map((f) => staticFile("langit/" + f)));
  const hdr = useLoader(RGBELoader, staticFile("hdri/mendung.hdr"));
  const garuda = useGlbScene("langit/garuda.glb"),
    aegis = useGlbScene("langit/aegis.glb"),
    titan = useGlbScene("langit/titan.glb"),
    ship = useGlbScene("langit/bahari.glb"),
    barrier = useGlbScene("models/kit/city/concrete_road_barrier.glb");
  const set = {
    pesisir: useGlbScene("langit/sets/pesisir.glb"),
    kepulauan: useGlbScene("langit/sets/kepulauan.glb"),
    sawah: useGlbScene("langit/sets/sawah.glb"),
    hanggar: useGlbScene("langit/sets/hanggar.glb"),
    gerbang: useGlbScene("langit/sets/gerbang.glb"),
    komando: useGlbScene("langit/sets/komando.glb"),
    radar: useGlbScene("langit/sets/radar.glb"),
    kokpit: useGlbScene("langit/sets/kokpit.glb"),
    jakarta: useGlbScene("langit/sets/jakarta.glb"),
    jendela: useGlbScene("langit/sets/jendela.glb"),
    candi: useGlbScene("langit/sets/candi.glb"),
  };
  hdr.mapping = T.EquirectangularReflectionMapping;
  const { scene, gl } = useThree();
  gl.localClippingEnabled = true;
  const warm = ["pantai", "armada", "gunung", "luncur", "sawah", "putar", "rumah"].includes(id);
  const indoor = ["ultimatum", "menolak", "runtuh", "nara"].includes(id),
    cockpit = ["kokpit", "mundur", "tekad"].includes(id);
  const bg = sky[+warm];
  for (const s of sky) s.colorSpace = T.SRGBColorSpace;
  bg.repeat.set(0.655, 0.95);
  bg.offset.set(0.165 + 0.102 * S(t * 0.38), 0.024 + 0.024 * S(t * 0.71));
  scene.background = bg;
  const flash = FLASH.some((v) => t >= v && t < v + 0.125);
  const fire = id === "badai" ? smooth((t - 34.4) / 1.2) : id === "petir" ? 1 - smooth((t - 37) / 1.5) : 0;

  /* ---- potongan efek ---- */
  const glow = (at: V, size: number, c = ice, a = 0.8, key?: React.Key) => (
    <sprite key={key} position={at} scale={[size, size, 1]}>
      <spriteMaterial map={sky[2]} color={c} opacity={a} transparent depthWrite={false} blending={T.AdditiveBlending} />
    </sprite>
  );
  const cloud = (i: number, at: V, w: number, a = 0.9, c = "#ffffff", add = false) => (
    <sprite key={i} position={at} scale={[w, w * 0.64, 1]}>
      <spriteMaterial map={sky[3 + (i % 4)]} transparent opacity={a} color={c} depthWrite={false} rotation={0.27 * S(i)} blending={add ? T.AdditiveBlending : T.NormalBlending} />
    </sprite>
  );
  const jet = (at: V, rot: V, size = 1, enemy = false, on = true, burn = 1) => (
    <group position={at} rotation={rot} scale={size}>
      <Model source={enemy ? aegis : garuda} />
      {on &&
        [-1, 1].map((i) => (
          <group key={i} position={[i * 1.08, 0, -6.25]}>
            {glow([0, 0, -0.2], 5 * burn, enemy ? red : ice)}
            <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0, -2 * burn]} scale={[1, burn * (1 + 0.08 * S(t * 36)), 1]}>
              <coneGeometry args={[0.52, 4.7, 16]} />
              <meshBasicMaterial color={enemy ? "#ff683b" : "#56ddff"} transparent opacity={0.61} depthWrite={false} blending={T.AdditiveBlending} />
            </mesh>
            <mesh rotation={[PI / 2, 0, 0]} position={[0, 0, -24]}>
              <cylinderGeometry args={[0.19, 0.54, 48, 6]} />
              <meshBasicMaterial color="#bbecff" transparent depthWrite={false} opacity={0.115} />
            </mesh>
          </group>
        ))}
    </group>
  );
  /** Garis peluru: muncul dari `from`, melesat searah `dir` (m/dtk). */
  const tracer = (key: React.Key, from: V, dir: V, t0: number, c = gold, len = 5) => {
    const dt = t - t0;
    if (dt < 0 || dt > 0.8) return null;
    const v = new T.Vector3(...dir), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), v.clone().normalize());
    return (
      <group key={key} position={[from[0] + dir[0] * dt, from[1] + dir[1] * dt, from[2] + dir[2] * dt]} quaternion={q}>
        <Box p={[0, 0, 0]} d={[0.07, 0.07, len]} c={c} e={6} />
      </group>
    );
  };
  const boom = (key: React.Key, x: number, y: number, z: number, dt: number, sz = 1) =>
    dt < 0 || dt > 2.2 ? null : (
      <group key={key} position={[x, y, z]} scale={sz}>
        {each(13, (i) => (
          <mesh key={i} position={[S(i) * dt * 5 * r(i), dt * (r(i) * 9 - 2), C(i) * dt * 6]} scale={0.16 + 2.42 * (1 - Math.exp(-dt * 5)) * r(i + 9)}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={dt < 0.5 ? gold : "#24344a"} emissive={i % 2 ? "#ff3810" : "#ffb41f"} emissiveIntensity={max(0, 4 - 5 * dt)} />
          </mesh>
        ))}
        {each(17, (i) => (
          <group key={i} position={[dt * S(i * 8) * (7 + 12 * r(i)), dt * (12 * C(i * 7) - 6 * dt), dt * C(i * 4) * 9]} rotation={[i, 0, i + dt * 3]}>
            <Box p={[0, 0, 0]} d={[0.08, 0.88, 0.08]} c={gold} e={3} />
          </group>
        ))}
        {each(6, (i) => cloud(i, [S(i * 7) * dt * 5, dt * (5 + r(i) * 4), -2 + i], 6 + dt * 7, sat(2 - dt), dt < 0.65 ? "#fb6d23" : "#3e4659"))}
        {glow([0, 0, 4], 35, dt < 0.2 ? "#ffffaa" : "#ff691c", sat(1 - dt))}
        {dt < 0.4 && <pointLight color="#ff9a3a" intensity={1800 * (1 - dt / 0.4)} distance={60} decay={2} />}
      </group>
    );
  /** Pesawat rusak jatuh: lintasan balistik + asap + api. */
  const fall = (key: React.Key, t0: number, start: V, vel: V, enemy: boolean, size = 0.75, spin = 1.5) => {
    const tau = t - t0;
    if (tau < 0) return null;
    const at = (k: number): V => [start[0] + vel[0] * k, start[1] + vel[1] * k - 6 * k * k, start[2] + vel[2] * k];
    return (
      <group key={key}>
        {jet(at(tau), [0.3 + tau * 0.6, (enemy ? PI : 0) + tau * 0.4, spin * tau], size, enemy, false)}
        {glow(at(tau), 6 * size, "#ff7a22", 0.9)}
        {each(12, (k) => {
          const kk = tau - (k + 1) * 0.08;
          return kk < 0 ? null : cloud(k + 200, at(kk), (1.8 + k * 0.7) * size, (1 - k / 12) * (k < 2 ? 0.9 : 0.55), k < 2 ? "#ff8a2a" : "#2a2d36", k < 2);
        })}
      </group>
    );
  };
  const splash = (key: React.Key, at: V, dt: number, h = 14) =>
    dt < 0 || dt > 2.2 ? null : (
      <group key={key} position={at}>
        <mesh position={[0, (h * S(PI * min(1, dt / 1.6))) / 2, 0]} scale={[1, max(0.01, S(PI * min(1, dt / 1.6))), 1]}>
          <cylinderGeometry args={[0.6 + dt * 0.8, 1.6 + dt * 1.2, h, 12, 1, true]} />
          <meshStandardMaterial color="#e8f6ff" transparent opacity={0.75 * (1 - dt / 2.2)} roughness={0.2} />
        </mesh>
        {each(8, (i) => cloud(i + 300, [S(i * 2.1) * (2 + dt * 3), h * 0.6 * S(PI * min(1, dt / 1.6)) * r(i), C(i * 2.1) * (2 + dt * 3)], 4 + dt * 4, 0.7 * (1 - dt / 2.2), "#f4fbff"))}
      </group>
    );
  const flame = (key: React.Key, at: V, s = 1) => (
    <group key={key} position={at}>
      {each(4, (i) => cloud(i + 400, [S(t * 9 + i) * 0.4 * s, i * 0.7 * s + 0.3 * abs(S(t * 13 + i)), 0.2], (2.4 - i * 0.3) * s * (0.9 + 0.2 * S(t * 17 + i)), 0.85, i % 2 ? "#ffb02a" : "#ff4a12", true))}
      {each(6, (i) => cloud(i + 410, [S(i + t) * s, (3 + frac(t * 0.35 + i / 6) * 9) * s, -0.5], (3 + frac(t * 0.35 + i / 6) * 5) * s, 0.5 * (1 - frac(t * 0.35 + i / 6)), "#1c1e26"))}
      <pointLight position={[0, 1.5 * s, 1]} color="#ff7a2a" intensity={(180 + 60 * S(t * 23)) * s * s} distance={18 * s} decay={2} />
    </group>
  );
  const fly = (a = 0.56, c = warm ? "#ffe0c1" : "#95c7ff", speed = 0.13) =>
    each(18, (i) => cloud(i, [(r(i) * 2 - 1) * 112, (r(51 + i) - 0.5) * 96 - 9, -160 + frac(r(i + 27) + t * speed) * 138], 38 + r(i) * 74, a, c));
  const fleet = (n: number, zSpeed = 0.09) =>
    each(n, (i) => <group key={i}>{jet([(r(i) - 0.5) * 128, 3 + r(i + 50) * 40, -139 + frac(r(i + 84) + t * zSpeed) * 117], [0.13 + 0.1 * C(i + t), -0.14, 0.14 * S(i + t)], 0.4 + 0.47 * r(i + 1), true, false)}</group>);
  const sea = (y = -46, amp = 1, energy = 0) => (
    <>
      <Ocean y={y} t={t} amp={amp} energy={energy} />
      <group position={[0, y + 46, 0]}><Model source={set.kepulauan} /></group>
    </>
  );
  const mountains = (z0: number, y0: number) =>
    each(16, (i) => (
      <mesh key={`m${i}`} position={[(i - 7.5) * 26 + r(i) * 10, y0, z0 - r(i + 3) * 60]} scale={[30 + r(i) * 20, 30 + r(i + 6) * 45, 28]} rotation={[0.05, i, 0.06]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={i % 2 ? "#1d4a3a" : "#28583f"} roughness={0.95} flatShading />
      </mesh>
    ));

  let pos: V = [0, 3, 24],
    look: V = [0, 1, 0],
    fov = 53,
    roll = 0,
    world: React.ReactNode = null;
  let rain = false,
    fogCol = warm ? "#ffcb92" : "#39789c",
    fogD = 0.005;

  /* ================================================================ 0–7 PESISIR */
  if (id === "pantai" || id === "armada") {
    const near = id === "pantai";
    const tilt = smooth((t - 1.4) / 1.4);
    pos = near ? [-0.36 + 0.58 * p, 0.84 + 0.8 * p, 1.1 + p * 1.22] : [3 + 6 * p, 4 + 8 * p, 14];
    look = near ? [0, 0.94 + 0.16 * p + tilt * 2.5, 0] : [0, 22, -35];
    fov = near ? 56 : 67;
    const nak = pose(NAK, "nak", t, {
      moods: [[0, "bingung"], [1.1, "kaget"]],
      lirik: [[0, 0.3, 0], [0.9, 0, -0.9]],
      hits: [[Math.round(1.1 * 24), "sentak", 1]],
      stance: "tegak",
      extra: t > 1.6 ? { armR: [150 + 6 * S(t * 3), -8], handR: "tunjuk", view: near ? "front" : "back" } : { view: near ? "front" : "back" },
      seed: 9,
    });
    world = (
      <>
        <Ocean y={-0.5} t={t} />
        <Model source={set.pesisir} />
        <Actor p={nak} at={[0, -0.14, 0]} h={1.54} warm />
        {fly(near ? 0.22 : 0.4)}
        {fleet(58)}
        {jet([-13 + t * 5, 5.2, -24 + t * 3], [0.045, 0.58, -0.24], 0.64, true)}
        {jet([26 - u * 10, 18, -42 + u * 13], [0.22, -0.47, 0.19], 1.15, true)}
        {/* bayangan armada menyapu pasir */}
        {each(4, (i) => (
          <mesh key={i} position={[-10 + frac(t * 0.18 + i * 0.25) * 22, -0.1, -1 + i]} rotation={[-PI / 2, 0, 0.4]}>
            <planeGeometry args={[3.5, 1.6]} />
            <meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} />
          </mesh>
        ))}
      </>
    );
  } else if (id === "ultimatum" || id === "menolak" || id === "runtuh") {
    /* ================================================================ RUANG KOMANDO */
    const wide = id === "ultimatum";
    pos = wide ? [0.72 - 0.51 * p, 1.45, 4.57 - 1.37 * p] : id === "menolak" ? [0.47 * S(t * 1.56), 1.25 + 0.04 * C(t * 4), 1.83 - p * 0.33] : [0.3 * S(t * 0.8), 1.35, 3.4 - 1.5 * p];
    look = [0, wide ? 1.18 : 1.18, 0];
    fov = wide ? 46 : 44;
    const slam = id === "menolak" ? smooth((t - 16.45) / 0.3) - smooth((t - 16.85) / 0.08) : 0;
    const angkat = id === "menolak" ? smooth((t - 16.4) / 0.35) : 0;
    const turun = id === "menolak" ? smooth((t - 16.72) / 0.13) : 0;
    const DIES = [68.3, 68.9, 69.5, 70.1, 70.7, 71.3];
    const flinch = id === "runtuh" ? DIES.reduce((m, h) => max(m, t >= h && t < h + 0.4 ? 1 - (t - h) / 0.4 : 0), 0) : 0;
    const nara = pose(NARA, "nara", t, {
      moods: id === "runtuh" ? [[0, "kaget"], [69.2, "takut"], [70.1, "kaget"]] : [[0, "datar"], [10.6, "curiga"], [11.3, "kaget"], [11.95, "curiga"]],
      lirik: id === "runtuh" ? [[68, 0.6, 0.2], [69.5, -0.4, 0], [70.7, 0.6, 0.3]] : [[7, -0.6, 0.2], [10.2, 0.8, -0.3], [11.4, -0.5, 0]],
      hits: id === "runtuh" ? DIES.map((h) => [Math.round(h * 24) + 2, "gemetar", 0.7] as Hit) : [[Math.round(11.3 * 24), "sentak", 1]],
      stance: "tegang",
      extra: id === "runtuh"
        ? { view: "front", armL: [30 + 18 * abs(S(t * 22)), 70], armR: [30 + 18 * abs(C(t * 19)), 70], handL: "bulat", handR: "bulat", lean: 4, sweat: 0.6, mouth: { open: 0.35 + 0.15 * abs(S(t * 7)), smile: -0.85, teeth: 0.4 } }
        : { view: "sideL", ...(t >= 11.3 ? { armR: [112, -10] as [number, number], handR: "tunjuk" as const } : { armR: [36, 64] as [number, number], handR: "bulat" as const }) },
      seed: 31,
    });
    const raka = pose(RAKA, "raka", t, {
      moods: id === "runtuh" ? [[0, "marah"], [68.3, "takut"]] : [[0, "marah"], [16.85, "marah"]],
      lirik: id === "runtuh" ? [[68, 0, 0], [68.3, -0.7, -0.2], [69.5, 0.7, -0.2], [70.7, -0.5, 0], [71.3, 0, 0.3]] : [[12, 0.1, 0], [15, 0, 0.3], [16.9, 0, -0.2]],
      hits: id === "runtuh" ? DIES.map((h) => [Math.round(h * 24), "sentak", 0.8] as Hit) : [[Math.round(16.85 * 24), "nod", 1.6]],
      stance: "tegang",
      extra: {
        view: wide ? "back" : "front",
        ...(id === "menolak" ? { armR: [lerp(lerp(20, 160, angkat), 40, turun), lerp(-10, 30, angkat)] as [number, number], handR: "genggam" as const, handL: "genggam" as const, squash: turun * 0.06, lean: -slam * 2 } : {}),
        ...(wide && t > 12 - 3 ? { handL: "genggam" as const, handR: "genggam" as const } : {}),
        ...(id === "runtuh" ? { sweat: smooth((t - 68.6) / 1.5), lean: flinch * -5, squash: flinch * 0.05 } : {}),
      },
      seed: 5,
    });
    const hale = pose(HALE, "hale", t, {
      moods: [[0, "sombong"], [9.2, "marah"], [11.3, "sombong"]],
      stance: "tegak",
      extra: {
        view: "front",
        ...(within(t, 9.3, 11.3) ? { armR: [96, -12] as [number, number], handR: "tunjuk" as const } : {}),
        ...(within(t, 11.3, 12) ? { armL: [-70, -40] as [number, number], handL: "telapak" as const } : {}),
      },
      seed: 13,
    });
    const banda = within(t, 11.3, 16);
    world = (
      <>
        <group position={[0, 0, 0.6]}>
          <Model source={set.komando} />
          <Model source={set.radar} />
        </group>
        {/* layar radar: titik pertahanan → merah satu per satu */}
        {id === "runtuh" &&
          each(6, (i) => {
            const at: V = [-1.2 + (i % 3) * 1.2, 1.4 + Math.floor(i / 3) * 1.1, -1.4];
            const dead = t >= DIES[i];
            return (
              <group key={i}>
                {glow(at, dead ? 0.9 + 0.6 * S(t * 20) : 0.6, dead ? red : ice, dead ? 0.95 : 0.7)}
                {dead && t < DIES[i] + 0.5 && glow(at, 2.4 * (1 - (t - DIES[i]) * 2), "#ffe2a0", 0.9)}
                {dead && t < DIES[i] + 0.9 && each(10, (k) => {
                  const dt = t - DIES[i];
                  const side: V = [(i % 2 ? 1 : -1) * 2.6, 1.2 + (i % 3) * 0.4, -1.5];
                  return <Box key={k} p={[side[0] + S(k * 3) * dt * 2.5, side[1] + dt * (2 - 6 * dt) * r(k), side[2] + C(k * 3) * dt * 1.5]} d={[0.03, 0.03, 0.16]} c={gold} e={6} />;
                })}
              </group>
            );
          })}
        {banda && (
          <group>
            {glow([0.9, 2.3, -1.4], 0.9 + 0.35 * S(t * 9), red, 0.95)}
            <mesh position={[0.9, 2.3, -1.38]}>
              <torusGeometry args={[0.18 + frac(t * 1.2) * 0.5, 0.012, 6, 40]} />
              <meshBasicMaterial color={red} transparent opacity={1 - frac(t * 1.2)} toneMapped={false} />
            </mesh>
          </group>
        )}
        {wide && (
          <>
            {/* hologram Hale di atas meja proyektor */}
            <Actor p={hale} at={[0.15, 0.05, -0.9]} h={2.15} warm={false} card={{ tint: "#9ff0ff", rim: "#6ee9ff", contactShadow: false }} />
            {each(30, (i) => <Box key={i} p={[0.15, 0.12 + 0.072 * i, -0.84]} d={[1.25, 0.004, 0.004]} c={ice} e={0.7} />)}
            {glow([0.15, 0.05, -0.9], 2.2, ice, 0.4 + 0.1 * S(t * 30))}
            <mesh position={[0.15, 0.02, -0.9]} rotation={[-PI / 2, 0, 0]}>
              <ringGeometry args={[0.55, 0.62, 48]} />
              <meshBasicMaterial color={ice} toneMapped={false} />
            </mesh>
            <Actor p={raka} at={[-0.43, -0.13, 1.37]} h={1.63} warm={false} />
            <Actor p={nara} at={[0.47, -0.13, 1.62]} h={1.5} warm={false} />
          </>
        )}
        {id === "runtuh" && <Actor p={nara} at={[0.62, 0, -0.7]} h={1.72} warm={false} card={{ contactShadow: false }} />}
        {!wide && <Actor p={raka} at={[0, 0, 0]} h={1.91} warm={false} card={{ contactShadow: false }} />}
        {/* meja konsol di depan tokoh */}
        {!wide && (
          <group position={[0, 0.46 - slam * 0.02, 0.49]} rotation={[0.33, 0, 0]}>
            <Box p={[0, 0, 0]} d={[4, 0.41, 0.31]} c={dark} />
            {each(26, (i) => <Box key={i} p={[(i - 13) * 0.092, 0.132, 0.16]} d={[0.072, 0.031, 0.016]} c={i % 5 === 0 ? red : i % 3 ? ice : gold} e={id === "runtuh" && t > 69.5 && i % 2 ? 0 : 2} />)}
          </group>
        )}
        {id === "menolak" && t >= 16.85 && t < 17.4 && (
          <>
            {glow([0.35, 0.7, 0.6], 1.6 * (1 - (t - 16.85) * 1.8), "#ffe6a0", 0.9)}
            {each(12, (k) => {
              const dt = t - 16.85;
              return <Box key={k} p={[0.35 + S(k * 2.4) * dt * 1.6, 0.72 + dt * (2.4 - 7 * dt) * r(k), 0.6 + C(k * 2.4) * dt * 0.8]} d={[0.02, 0.02, 0.09]} c={gold} e={6} />;
            })}
          </>
        )}
        <pointLight position={[0.52, 1.6, 0.47]} color={ice} intensity={2.1} />
        <pointLight position={[-1.8, 2, -1]} color={red} intensity={id === "runtuh" ? 14 + 12 * S(t * 12) : 8 + 6 * S(t * 8)} />
      </>
    );
    fogD = 0.003;
  } else if (id === "gunung") {
    /* ================================================================ 18–23 GUNUNG TERBUKA */
    const open = smooth((t - 19.3) / 3.2);
    const pan = smooth((t - 19.6) / 0.9);
    const a = lerp(0.12, PI, pan);
    pos = [lerp(6, 2, p), lerp(9, 7, p), lerp(84, 66, p)];
    look = [pos[0] + S(a) * 60 * (pan < 0.5 ? 1 : 1), lerp(pos[1] + 12, 9, pan), pos[2] + C(a) * 60];
    roll = 8 * S(PI * pan);
    fov = 56;
    world = (
      <>
        <Model source={set.hanggar} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 13 * open, 0, 22]} scale={[s, 1, 1]}>
            <Model source={set.gerbang} />
          </group>
        ))}
        {mountains(-30, 10)}
        {sea(-14, 1.4)}
        {/* "ratusan pesawat mendekat" dari laut */}
        {each(70, (i) => jet([(r(i) - 0.5) * 220, 12 + r(i + 5) * 55, 330 - r(i + 9) * 140 - (t - 18) * 26], [0.05, PI + (r(i) - 0.5) * 0.1, 0.1 * S(i + t)], 0.6 + r(i + 2) * 0.6, true, true, 0.7))}
        {/* bebatuan runtuh & debu saat gunung terbuka */}
        {each(30, (i) => {
          const t0 = 19.4 + r(i) * 2.4, dt = t - t0;
          if (dt < 0 || dt > 2.4) return null;
          const s = i % 2 ? 1 : -1;
          return (
            <mesh key={`r${i}`} position={[s * (3 + r(i + 1) * 12), 24 - 4.9 * dt * dt, 31 + r(i + 2) * 4]} rotation={[dt * 3, i, dt * 2]} scale={0.6 + r(i + 3) * 1.6}>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color="#5a5a52" roughness={1} flatShading />
            </mesh>
          );
        })}
        {open > 0.02 && each(10, (i) => cloud(i + 500, [(i % 2 ? 1 : -1) * (2 + open * 12 + r(i) * 3), 1 + r(i + 4) * 12, 24 + r(i) * 3], 7 + open * 8, 0.55 * (1 - open * 0.6), "#c8b8a0"))}
        {glow([0, 6, 18], 30 * open, ice, 0.5 * open)}
        <pointLight position={[0, 7, 10]} intensity={105 * open + 10} color="#ffac54" />
        {[0, -6, 6].map((x, i) => <group key={i}>{jet([x, 2.5, -4 - abs(x)], [0, 0, 0], i ? 0.74 : 1)}</group>)}
      </>
    );
    fogD = 0.0035;
  } else if (id === "luncur") {
    /* ================================================================ 23–27 SELURUH GARUDA TERBANG */
    const launch = (t0: number) => {
      const k = max(0, t - t0);
      const z = -14 + 0.5 * 30 * k * k;
      return { z, y: 2.5 + max(0, z - 14) * 0.18, k };
    };
    const A = launch(23.6), B = launch(24.4), Cc = launch(25.0);
    const follow = smooth((t - 25.25) / 0.7);
    pos = [lerp(3.4, 2.2, p), lerp(1.0, 1.6, follow), 29];
    look = follow > 0 ? L3([0, 2.4, 0], [0, A.y + 4, A.z + 40], follow) : [0, 2.4, A.z + 4];
    fov = lerp(52, 62, follow);
    roll = -4 * follow;
    world = (
      <>
        <Model source={set.hanggar} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 13, 0, 22]} scale={[s, 1, 1]}>
            <Model source={set.gerbang} />
          </group>
        ))}
        {sea(-14, 1.4)}
        {fly(0.4)}
        {jet([0, A.y, A.z], [-min(0.3, max(0, A.z - 14) * 0.01), 0, 0], 1, false, true, 1 + min(1.2, A.k))}
        {jet([-6, B.y, B.z], [-min(0.3, max(0, B.z - 14) * 0.01), 0, 0.05], 0.85, false, true, 1 + min(1.2, B.k))}
        {jet([6, Cc.y, Cc.z], [-min(0.3, max(0, Cc.z - 14) * 0.01), 0, -0.05], 0.85, false, true, 1 + min(1.2, Cc.k))}
        {/* panas mesin & debu landasan */}
        {[A, B, Cc].map((q, i) => q.k > 0 && q.k < 2 && each(5, (k) => cloud(k + 600 + i * 10, [(i - 1) * 6 * (i ? 1 : 0) + S(k) * 2, 0.6 + k * 0.3, q.z - 9 - k * 3], 4 + k * 1.5, 0.35 * (1 - q.k / 2), "#cfd8e0")))}
        {t >= 25.3 && t < 25.6 && glow([0, A.y, 29], 20, "#bff4ff", 0.6 * (1 - (t - 25.3) / 0.3))}
        <pointLight position={[0, 7, 6]} intensity={105} color="#ffac54" />
        {glow([0, 1, -1], 13, ice)}
      </>
    );
    fogD = 0.003;
  } else if (id === "sawah") {
    /* ================================================================ 27–32 MELESAT MENEMBUS AWAN */
    const climb = smooth((t - 30.1) / 1.6);
    pos = [10 - 18 * p, 4 + 3 * p + climb * 15, -32 + 5 * p];
    look = [0, 1.7 + climb * 19, 0];
    roll = -6 * S(t * 0.9);
    world = (
      <>
        <group position={[0, 0, 20 - (t - 27) * 30]}>
          <Model source={set.sawah} />
          {mountains(-120, -14)}
        </group>
        {jet([0, 0.68 * S(t * 3) + climb * 18, 0], [-0.26 - climb * 0.35, 0, 0.3 * S(t * 2)], 1, false, true, 1.4)}
        {each(8, (i) => (
          <group key={i}>
            {jet([(i % 2 ? 1 : -1) * (8 + Math.floor(i / 2) * 6), 3 + Math.floor(i / 2) * 3 + climb * (18 - i * 0.6), 16 + i * 6], [-0.22 - climb * 0.3, -0.12 * (i % 2 ? 1 : -1), 0.14 * S(t + i)], 0.78, false, true, 1.2)}
          </group>
        ))}
        {/* lapisan awan yang ditembus */}
        {each(16, (i) => cloud(i + 700, [(r(i) - 0.5) * 70, 19 + r(i + 3) * 10, -10 + r(i + 6) * 70], 30 + r(i) * 30, 0.75 * smooth((t - 29.4) / 1), "#fff4e6"))}
        {fly(0.4)}
      </>
    );
    fogD = 0.004;
  } else if (["badai", "petir", "kejar", "jebakan", "putar"].includes(id)) {
    /* ================================================================ PERTEMPURAN UDARA */
    rain = id === "badai" || id === "petir";
    fogCol = fire > 0 ? new T.Color("#39789c").lerp(new T.Color("#c8582a"), fire * 0.8).getStyle() : warm ? "#ffcb92" : "#39789c";
    if (id === "badai") {
      pos = [11 * S(u * 0.9 + 1), 5 + 3 * C(u * 1.2), 26 - 6 * p];
      look = [0, 1.7, 0];
      roll = 10 * S(t * 1.41);
      const BOOMS: [number, V, number][] = [[32.4, [-14, 6, -24], 1.4], [32.9, [18, 12, -40], 2], [33.5, [-6, -4, -12], 1], [34.1, [24, 2, -18], 1.6], [34.6, [-20, 14, -30], 2.4], [35.0, [8, 18, -50], 2.6], [35.4, [-30, 0, -46], 2.2], [35.9, [12, -2, -8], 1.3], [36.3, [-8, 10, -60], 3]];
      world = (
        <>
          {sea()}
          {fly(0.56, fire > 0.3 ? "#ffb27a" : "#95c7ff")}
          {jet([0, 0.68 * S(t * 3), 0], [0.05 * S(t * 1.4), 0.45 * S(t * 1.28) + 0.22, 0.6 * S(t * 2.05)], 1, false, true, 1.3)}
          {each(6, (i) => (
            <group key={i}>{jet([S(i * 2 + t * 0.9) * (12 + 2 * i), 5 + C(t + i) * 9, -(26 + i * 6 - 7 * S(t + i))], [0.15 * C(i + t), 0.3, 0.64 * S(t + i)], 0.75, true)}</group>
          ))}
          {BOOMS.map(([h, q, s], i) => boom(i, q[0], q[1], q[2], t - h, s))}
          {/* tembakan antipesawat: kepulan gelap bercahaya oranye */}
          {each(26, (i) => {
            const h = 32 + r(i) * 5, dt = t - h;
            if (dt < 0 || dt > 3) return null;
            const q: V = [(r(i + 1) - 0.5) * 90, -4 + r(i + 2) * 34, -20 - r(i + 3) * 70];
            return (
              <group key={`f${i}`}>
                {cloud(i + 800, q, 5 + dt * 2.5, 0.8 * (1 - dt / 3), "#1c1e24")}
                {dt < 0.2 && glow(q, 9, "#ffb050", 0.9)}
              </group>
            );
          })}
          {/* puing terbakar jatuh */}
          {each(10, (i) => {
            const h = 33 + r(i + 30) * 3.5, dt = t - h;
            if (dt < 0) return null;
            const q: V = [(r(i + 31) - 0.5) * 60 + dt * 3, 20 - dt * dt * 5, -30 - r(i + 32) * 30];
            return <group key={`d${i}`}>{glow(q, 4, "#ff6a1a", 0.9)}{each(6, (k) => cloud(k + 900 + i * 7, [q[0] - k * 0.4, q[1] + k * 1.2 * (1 + dt), q[2]], 2 + k * 0.6, 0.5 * (1 - k / 6), "#2a2a30"))}</group>;
          })}
          {each(14, (i) => tracer(i, [(i % 2 ? 1 : -1) * (6 + r(i) * 14), -4 + 14 * r(i + 5), -60], [0, 2 * (r(i + 7) - 0.5), 120], 32 + frac(i * 0.37) * 5 + Math.floor((t - 32) / 0.8) * 0.8, i % 3 ? gold : red))}
        </>
      );
    } else if (id === "petir") {
      pos = [lerp(4, -5, p), lerp(9, 6, p), lerp(36, 28, p)];
      look = [0, 5, -24];
      fov = 56;
      roll = 4 * S(t);
      const GROUPS = [37.4, 39.05, 40.35];
      const drone = (i: number) => {
        const g = i % 3, x0 = (i % 5) * 13 - 26 + (r(i) - 0.5) * 6, y0 = 8 + r(i + 3) * 14 - g * 2, z0 = -30 - r(i + 6) * 30;
        const at: V = [x0 + S(t * 1.3 + i) * 2 - (t - 37) * 4, y0 + C(t * 1.7 + i) * 1.2, z0];
        return { at, hit: GROUPS[g] + (i % 4) * 0.05 };
      };
      world = (
        <>
          {sea()}
          {fly(0.62, "#7a9cc8")}
          {/* gerombolan drone */}
          {each(15, (i) => {
            const d = drone(i);
            return t < d.hit ? <group key={i}>{jet(d.at, [0.05, -PI / 2 + 0.2, 0.25 * S(t * 2 + i)], 0.42, true)}</group> : fall(i, d.hit, d.at, [-4, -2, 0], true, 0.42, 3 + (i % 3));
          })}
          {/* petir menyambar tiap gerombolan */}
          {GROUPS.map((h, g) =>
            t >= h - 0.03 && t < h + 0.22 ? (
              <group key={`b${g}`}>
                {each(5, (k) => {
                  const i = g + k * 3;
                  if (i >= 15) return null;
                  const d = drone(i);
                  return <Bolt key={k} from={[d.at[0] + (r(i) - 0.5) * 10, 70, d.at[2] - 10]} to={d.at} seed={i * 17 + g} w={0.3} />;
                })}
              </group>
            ) : null,
          )}
          {GROUPS.map((h, g) => each(5, (k) => { const i = g + k * 3; if (i >= 15) return null; const d = drone(i); return boom(`x${i}`, d.at[0], d.at[1], d.at[2], t - d.hit, 0.6); }))}
          {/* Arga menyelinap di antara drone yang jatuh */}
          {t > 40.6 && jet([lerp(30, -20, smooth((t - 40.6) / 2.4)), 6 + S(t * 2), -8], [0.1, -PI / 2, -0.7 + 0.3 * S(t * 3)], 1, false, true, 1.3)}
        </>
      );
    } else if (id === "kejar") {
      pos = [2.5 * S(t * 0.9), 2.6 + 0.6 * S(t * 1.3), 15 - 2 * p];
      look = [0, 0.4, -10];
      fov = 58;
      roll = 5 * S(t * 1.1);
      const jink = 2.2 * S(t * 1.7);
      const CH: V[] = [[-6, 1.5, -15], [6, 0.5, -16], [-11, 3.5, -25], [11, 2.5, -26], [-4, 6, -33], [5, -2.5, -31]];
      world = (
        <>
          {sea()}
          {fly(0.62, "#95c7ff", 0.45)}
          {jet([jink, 0.5 * S(t * 2.3), 0], [0.05, 0.1 * C(t * 1.7), 1.1 * S(t * 2.4)], 1, false, true, 1.5)}
          {CH.map((c, i) => (
            <group key={i}>
              {jet([c[0] + jink * 0.6 + S(t * 1.5 + i) * 1.5, c[1] + C(t * 1.2 + i), c[2]], [0.03, 0.04 * S(t + i), 0.4 * S(t * 2 + i)], 0.85, true, true, 1.2)}
              {/* tembakan beruntun dari tiap pengejar */}
              {each(4, (k) => tracer(`t${i}${k}`, [c[0] + jink * 0.6, c[1], c[2] + 7], [-c[0] * 0.6 + (r(i + k) - 0.5) * 3, -c[1] * 0.4, 75], 43 + i * 0.13 + Math.floor((t - 43 - i * 0.13 - k * 0.11) / 0.45) * 0.45 + k * 0.11, red, 4))}
              {glow([c[0] + jink * 0.6, c[1], c[2] + 7], 1.6 + 0.6 * S(t * 40 + i), "#ff8a4a", 0.8)}
            </group>
          ))}
        </>
      );
    } else if (id === "jebakan") {
      pos = [10, -8, 16];
      look = [0, 22, -6];
      fov = 64;
      roll = -6;
      const climb = (lag: number) => {
        const k = max(0, t - 48.2 - lag);
        return -14 + 42 * k + 6 * k * k;
      };
      const CH: [number, number, number][] = [[-5, -2, 0.3], [5, -3, 0.38], [-9, -5, 0.46], [9, -4, 0.52], [-3, -8, 0.6], [4, -7, 0.66]];
      const HIT = 49.05;
      world = (
        <>
          {sea()}
          {/* awan badai raksasa yang dimasuki */}
          {each(22, (i) => cloud(i + 1000, [(r(i) - 0.5) * 70, 22 + r(i + 1) * 40, -16 - r(i + 2) * 30], 26 + r(i + 3) * 30, 0.9, t >= HIT && t < HIT + 0.2 ? "#cfe8ff" : "#2a3446"))}
          {jet([0, climb(0), -6], [-PI / 2 + 0.08, 0, 0.6 * S(t * 4)], 1, false, true, 1.6)}
          {CH.map(([x, z, lag], i) =>
            t < HIT ? (
              <group key={i}>{jet([x, climb(lag), -6 + z], [-PI / 2 + 0.1, 0, 0.3 * S(t * 3 + i)], 0.85, true, true, 1.3)}</group>
            ) : (
              fall(i, HIT, [x, climb(lag) + (HIT - 48.2) * 0 , -6 + z], [x * 0.8, 8, 2], true, 0.85, 3)
            ),
          )}
          {t >= HIT - 0.02 && t < HIT + 0.24 && CH.map(([x, z, lag], i) => <Bolt key={`b${i}`} from={[x * 2.5, 75, -30]} to={[x, climb(lag), -6 + z]} seed={i * 31} w={0.45} />)}
          {CH.map(([x, z, lag], i) => boom(`e${i}`, x, climb(lag) - (t >= HIT ? 0 : 0), -6 + z, t - HIT - i * 0.04, 1.1))}
        </>
      );
    } else {
      /* putar balik: "Di belakang kita ada..." */
      const turn = smooth((t - 78.7) / 1.5);
      pos = [7 - 9 * p, 6, 23 + 8 * p];
      look = [0, 1.7 + turn * 3, -10 * turn];
      roll = -10 * S(PI * turn);
      world = (
        <>
          {sea()}
          {fly(0.5)}
          <group position={[0, 90, -330]} rotation={[0.03, 0.2, 0]} scale={0.9}>
            <Model source={titan} />
            {glow([0, 1, 59], 47, red, 0.6)}
          </group>
          {jet([0, 0.68 * S(t * 3), 0], [0.05, PI * turn, -1.25 * S(PI * turn)], 1, false, true, 1 + turn)}
          {each(8, (i) => (
            <group key={i}>
              {jet([(i % 2 ? 1 : -1) * (8 + Math.floor(i / 2) * 6), 3 + Math.floor(i / 2) * 3 - 19 * (1 - smooth((t - 78.6 - i * 0.16) / 1.73)), -12 - i * 5], [0, PI * turn - 0.12, -0.9 * S(PI * turn) + 0.14 * S(t + i)], 0.78, false, true, 1 + turn)}
            </group>
          ))}
        </>
      );
    }
  } else if (cockpit) {
    /* ================================================================ KOKPIT ARGA */
    pos = [0.47 * S(t * 1.56), 1.25 + 0.04 * C(t * 4), 1.83 - p * (id === "tekad" ? 0.55 : 0.33)];
    look = [0, 1.13, 0];
    fov = 44;
    roll = 5 * S(t * 2.25);
    const tarik = id === "kokpit" ? smooth((t - 47.9) / 0.3) : 0;
    const dorong = id === "tekad" ? smooth((t - 77.6) / 0.4) : 0;
    const moods: [number, Mood][] =
      id === "kokpit" ? [[0, "takut"], [46.1, "marah"], [47.35, "sombong"]] : id === "mundur" ? [[0, "bingung"], [73.2, "sedih"], [75.65, "marah"]] : [[0, "marah"], [78, "bangga"]];
    const arga = pose(ARGA, "arga", t, {
      moods,
      lirik: id === "kokpit" ? [[45.7, 0.6, -0.1], [46.5, 0, 0], [47.3, 0.2, 0]] : id === "mundur" ? [[72, 0.5, 0], [73.3, 0, 0.6], [75.7, 0, 0]] : [[76, 0, 0]],
      hits: id === "mundur" ? [[Math.round(75.75 * 24), "shake", 1.3]] : id === "kokpit" ? [[Math.round(45.75 * 24), "sentak", 1]] : [[Math.round(77.6 * 24), "nod", 1.2]],
      stance: "duduk",
      extra: { view: "front", armL: [24, 62], armR: [lerp(-24, -50, dorong), lerp(-62, -20, dorong)], handL: "genggam", handR: "genggam", lean: -tarik * 4, squash: tarik * 0.04 },
      seed: 7,
    });
    const alarm = id === "kokpit" || id === "mundur";
    world = (
      <>
        {sea()}
        {fly(0.6, "#95c7ff", id === "kokpit" ? 0.5 : 0.25)}
        <Model source={set.kokpit} />
        {/* yang terlihat di balik kanopi */}
        {id === "kokpit" && each(6, (i) => <group key={i}>{jet([(i - 2.5) * 4.5, 2 + S(t * 2 + i) * 1.5, -20 - i * 4], [0, 0, 0.3 * S(t + i)], 0.8, true, true)}</group>)}
        {id !== "kokpit" && (
          <group position={[0, 60, -300]} rotation={[0.05, 0.15, 0]}>
            <Model source={titan} />
            {glow([0, 1, 59], 60, red, 0.7)}
          </group>
        )}
        <Actor p={arga} at={[0, 0, 0]} h={1.91} warm={false} card={{ contactShadow: false }} />
        <group position={[0, 0.647, 0.49]} rotation={[0.33, 0, 0]}>
          <Box p={[0, 0, 0]} d={[4, 0.41, 0.31]} c={dark} />
          {each(26, (i) => <Box key={i} p={[(i - 13) * 0.092, 0.132, 0.16]} d={[0.072, 0.031, 0.016]} c={alarm && i % 4 === 0 && S(t * 14) > 0 ? red : i % 3 ? ice : gold} e={2} />)}
        </group>
        {alarm && glow([-0.73, 1.49, 0.21], 1.9, red, 0.45 + 0.35 * S(t * 14))}
        {dorong > 0.9 && glow([0, 1.2, -1.2], 4, ice, 0.4)}
        <pointLight position={[0.52, 1.6, 0.47]} color={ice} intensity={2.1} />
        <pointLight position={[-1.8, 2, -1]} color={red} intensity={alarm ? 10 + 8 * S(t * 14) : 4} />
      </>
    );
    fogD = 0.003;
  } else if (id === "kapal") {
    /* ================================================================ 50–54 KAPAL BERTEMPUR DI ANTARA OMBAK */
    pos = [lerp(-26, -12, p), 7 + 1.2 * S(t * 1.6), lerp(34, 30, p)];
    look = [lerp(18, 30, p), 3, -18];
    fov = 55;
    roll = 6 * S(t * 1.6);
    const SHIPS: { at: V; yaw: number; enemy: boolean }[] = [
      { at: [0, 0, 0], yaw: 0.9, enemy: false },
      { at: [-34, 0, -40], yaw: 0.9, enemy: false },
      { at: [46, 0, -44], yaw: -2.3, enemy: true },
      { at: [62, 0, -12], yaw: -2.2, enemy: true },
    ];
    const bob = (i: number): [V, V] => [[0, 0.9 * S(t * 1.6 + i), 0], [0.07 * S(t * 1.6 + i + 1), 0, 0.1 * C(t * 1.3 + i)]];
    const SHOTS_ID = [50.4, 51.2, 52.0, 52.8, 53.5];
    const SPLASH: [number, V][] = [[51.25, [10, 0, 8]], [52.3, [-8, 0, -12]], [53.1, [6, 0, -14]], [51.8, [40, 0, -30]], [53.6, [56, 0, -26]]];
    world = (
      <>
        <Ocean t={t} y={0} amp={1.5} />
        {fly(0.5, "#7a96b8")}
        {SHIPS.map((s, i) => {
          const [d, rr] = bob(i);
          return (
            <group key={i} position={[s.at[0], s.at[1] + d[1], s.at[2]]} rotation={[rr[0], s.yaw, rr[2]]}>
              <Model source={ship} tint={s.enemy ? "#b05a4a" : undefined} />
              {/* buih haluan */}
              {each(5, (k) => cloud(k + 1100 + i * 10, [S(k) * 3, 0.4, 19 + k * 0.6], 5 + k, 0.55, "#f4fbff"))}
            </group>
          );
        })}
        {/* meriam kapal Indonesia → kapal musuh */}
        {SHOTS_ID.map((h, k) => {
          const from: V = [k % 2 ? -34 + 10 : 10, 5, k % 2 ? -40 + 10 : 8];
          const to: V = SHIPS[2 + (k % 2)].at;
          const dt = t - h, dur = 0.7;
          return (
            <group key={`s${k}`}>
              {dt >= 0 && dt < 0.15 && glow(from, 9, "#ffd070", 0.95)}
              {dt >= 0 && dt < 0.5 && cloud(k + 1200, [from[0], from[1] + dt * 3, from[2]], 4 + dt * 8, 0.6 * (1 - dt * 2), "#d8d8dc")}
              {dt >= 0 && dt < dur && (
                <group position={L3(from, [to[0], to[1] + 4, to[2]], dt / dur).map((v, j) => v + (j === 1 ? 10 * S(PI * dt / dur) : 0)) as V}>
                  <Box p={[0, 0, 0]} d={[0.3, 0.3, 3]} c={gold} e={8} />
                  {glow([0, 0, 0], 3, gold, 0.9)}
                </group>
              )}
              {k === 2 ? boom(`h${k}`, to[0], to[1] + 5, to[2], dt - dur, 2.2) : splash(`w${k}`, [to[0] + (k - 2) * 8, 0, to[2] + 14], dt - dur)}
            </group>
          );
        })}
        {SPLASH.map(([h, q], i) => splash(`e${i}`, q, t - h, 12 + r(i) * 6))}
        {t > 52.6 && flame("api", [SHIPS[2].at[0], 6, SHIPS[2].at[2]], 2.2)}
        {jet([60 - 22 * u, 16 - 1.5 * u, -40 + 12 * u], [0.31, -1, 0.54], 0.8, true)}
        {each(6, (k) => tracer(`j${k}`, [60 - 22 * u, 15, -40 + 12 * u], [-30, -14, 18], 50.6 + k * 0.5, red, 3))}
      </>
    );
    rain = true;
    fogD = 0.0035;
  } else if (id === "jakarta" || id === "pasukan") {
    /* ================================================================ JAKARTA */
    rain = true;
    const padam = id === "jakarta" ? smooth((t - 55.15) / 1.1) : 1;
    CUT.constant = -lerp(-110, 60, padam);
    if (id === "jakarta") {
      pos = [16 - 28 * p, 24 - 15 * p, 43 - 17 * p];
      look = [0, 13, -14];
      fov = 51;
      world = (
        <>
          <Model source={set.jakarta} />
          {padam < 1 && <Model source={set.jendela} clip />}
          {each(8, (i) => cloud(i, [(i % 2 ? 1 : -1) * 13, 11 + 6 * S(t + i), -24 + r(i) * 18], 18, 0.58, "#879ebd"))}
          {/* serangan udara & ledakan di kejauhan */}
          {each(3, (i) => jet([40 - (t - 54) * 22 + i * 10, 26 + i * 3, -60 + i * 12], [0.1, -PI / 2, 0.3], 0.6, true))}
          {boom("a", -30, 8, -70, t - 54.3, 2)}
          {boom("b", 26, 12, -50, t - 56.8, 1.6)}
          {/* gardu listrik meletik biru saat padam */}
          {each(6, (i) => (t >= 55.15 + i * 0.18 && t < 55.35 + i * 0.18 ? glow([(r(i) - 0.5) * 60, 2, -80 + i * 16], 10, "#9fd8ff", 0.9, i) : null))}
        </>
      );
      fogD = 0.0045;
    } else {
      pos = [-1.4 + 0.25 * S(t * 0.7), 1.25, 16.2 - 0.8 * p];
      look = [1.8, 1.05, 8.5];
      fov = 50;
      roll = 2 * S(t * 0.6);
      const duck = (h: number) => (t >= h && t < h + 0.8 ? S(PI * min(1, (t - h) / 0.8)) : 0);
      const dk = max(duck(60.2), duck(62.0));
      const s1 = pose(PRAJURIT(0), "s1", t, { moods: [[0, "marah"], [60.2, "takut"], [60.9, "marah"]], stance: "tegang", hits: [[Math.round(60.2 * 24), "sentak", 1]], extra: { view: "sideR", armR: [72, 58], armL: [96, 6], handR: "genggam", handL: "genggam", squash: dk * 0.25, lean: 3 + (frac(t / 0.18) < 0.3 ? -3 : 0) }, seed: 21 });
      const s2 = pose(PRAJURIT(1), "s2", t, { moods: [[0, "marah"]], stance: "tegang", extra: { view: "sideR", armR: [60 + 20 * S(t * 6), 70], armL: [80, 40], handR: "genggam", handL: "genggam", squash: 0.28 + dk * 0.1 }, seed: 22 });
      const s3 = pose(PRAJURIT(2), "s3", t, { moods: [[0, "marah"]], stance: "tegang", extra: { view: "sideR", armR: [112, -6], handR: "tunjuk", armL: [-30, 20], mouth: { open: 0.6 + 0.3 * abs(S(t * 9)), smile: -0.6, teeth: 0.6 }, squash: dk * 0.2 }, seed: 23 });
      const SOL: [RetroParams, V, boolean][] = [[s1, [0, 0, 13.4], true], [s2, [0.15, 0, 11.4], true], [s3, [0, 0, 9.4], false]];
      world = (
        <>
          <Model source={set.jakarta} />
          {SOL.map(([q, at, gun], i) => (
            <group key={i}>
              <group position={[at[0] + 1.0, 0, at[2]]} rotation={[0, PI / 2, 0]} scale={1.1}>
                <Model source={barrier} />
              </group>
              <Actor p={q} at={at} h={1.72} warm={false} item={gun ? "senapan" : undefined} />
              {gun && i === 0 && frac(t / 0.18) < 0.35 && dk < 0.3 && glow([at[0] + 1.3, 1.05, at[2]], 1.5, "#ffd070", 0.95)}
              {gun && i === 0 && dk < 0.3 && each(3, (k) => tracer(`m${k}`, [at[0] + 1.4, 1.05, at[2]], [90, 1, -4], 58 + Math.floor((t - 58 - k * 0.06) / 0.18) * 0.18 + k * 0.06, gold, 3))}
            </group>
          ))}
          {/* tembakan musuh menghantam beton */}
          {each(10, (k) => tracer(`e${k}`, [40, 1.2 + r(k) * 1.6, 13 - r(k + 1) * 6], [-90, 0, 0], 58 + Math.floor((t - 58 - k * 0.09) / 0.5) * 0.5 + k * 0.09, red, 3))}
          {each(6, (k) => (frac(t * 2.3 + k * 0.17) < 0.12 ? glow([1.45, 0.6 + r(k) * 0.5, 13.4 - k * 0.9], 0.8, "#ffe0a0", 0.9, `sp${k}`) : null))}
          {/* gedung terbakar */}
          {([[13, 7, 2, 1.6], [-15, 11, -6, 2], [21, 17, -16, 2.4], [-24, 22, -28, 2.6], [30, 9, -4, 1.8]] as [number, number, number, number][]).map(([x, y, z, s], i) => flame(i, [x, y, z], s))}
          {boom("g1", 15, 9, 0, t - 60.2, 1.4)}
          {boom("g2", 24, 15, -12, t - 62.0, 1.6)}
        </>
      );
      fogD = 0.0055;
    }
  } else if (id === "titan") {
    /* ================================================================ 63–68 AEGIS TITAN */
    const turun = smooth((t - 63.1) / 3.6);
    pos = [lerp(6, 2, p), lerp(6, 3, p), lerp(36, 52, p)];
    look = [0, lerp(48, 38, turun), -110];
    fov = lerp(56, 70, smooth((t - 66.2) / 1.6));
    roll = 1.5 * S(t * 3);
    const tAt: V = [0, lerp(150, 62, turun), -160];
    world = (
      <>
        {sea()}
        {/* lapisan awan yang dirobek Titan */}
        {each(20, (i) => cloud(i + 1300, [(r(i) - 0.5) * 300, 70 + r(i + 1) * 60, -110 - r(i + 2) * 120], 70 + r(i + 3) * 60, 0.75, "#3c4a62"))}
        <group position={tAt} rotation={[0.035, -0.21 + 0.1 * turun, 0.018 * S(t)]}>
          <Model source={titan} />
          {glow([0, 1, 59], 47)}
          {/* lampu sorot merah dari perut Titan */}
          {[-40, 0, 40].map((x, i) => (
            <mesh key={i} position={[x, -40, 10]} rotation={[0.25 * S(t * 0.7 + i), 0, 0.3 * S(t * 0.5 + i * 2)]}>
              <coneGeometry args={[12, 80, 24, 1, true]} />
              <meshBasicMaterial color={red} transparent opacity={0.07} depthWrite={false} blending={T.AdditiveBlending} side={T.DoubleSide} />
            </mesh>
          ))}
        </group>
        {/* drone dilepas dari perut Titan */}
        {each(16, (i) => {
          const h = 65.4 + i * 0.12, dt = t - h;
          if (dt < 0) return null;
          return <group key={i}>{jet([tAt[0] + (i - 8) * 9, tAt[1] - 12 - dt * dt * 8, tAt[2] + 20 + dt * 26], [0.4 - min(0.4, dt * 0.3), 0, 0], 0.5, true)}</group>;
        })}
        {/* Garuda kecil melintas: pembanding skala */}
        {each(3, (i) => jet([-40 + (t - 63) * 16 + i * 6, 22 + i * 2, -40 - i * 5], [0, PI / 2, -0.3], 0.9))}
        {boom("t1", 18, 30, -60, t - 64.4, 2)}
      </>
    );
    fogCol = "#2a3a52";
    fogD = 0.0028;
  } else if (id === "rumah") {
    /* ================================================================ 81.3–82.3 "...rumah." */
    pos = [0.15, 0.92, 2.1 - 0.25 * p];
    look = [0, 0.95, 0];
    fov = 46;
    const nak = pose(NAK, "nak", t, { moods: [[0, "lega"]], lirik: [[81, 0, -0.8]], stance: "tegak", extra: { view: "front", armR: [130 + 8 * S(t * 7), -20], handR: "genggam" }, seed: 9 });
    world = (
      <>
        <Ocean y={-0.5} t={t} />
        <Model source={set.pesisir} />
        <Actor p={{ ...nak, seed: t * 6 }} at={[0, -0.14, 0]} h={1.54} warm item="bendera" />
        {fly(0.3)}
        {each(9, (i) => jet([-30 + (t - 81.3) * 40 + (i % 3) * 5, 26 + Math.floor(i / 3) * 3, -30 - i * 3], [0, PI / 2, -0.15], 0.7, false, true, 1.3))}
      </>
    );
  } else if (id === "nara") {
    /* ================================================================ 82.3–83.5 Nara melihat Laut Banda menyala di layar */
    const nyala = smooth((t - 82.35) / 0.5);
    pos = [0.04 * S(t * 3), 1.42, 2.5 - 0.3 * p];
    look = [0, 1.34, 0];
    fov = 40;
    const nara = pose(NARA, "nara", t, {
      moods: [[0, "curiga"], [82.45, "kaget"], [83.05, "takut"]],
      lirik: [[82.3, 0, 0.1]],
      hits: [[Math.round(82.45 * 24), "sentak", 1.3]],
      stance: "tegang",
      extra: { view: "front", armR: [lerp(40, 128, smooth((t - 82.6) / 0.35)), lerp(60, -60, smooth((t - 82.6) / 0.35))], handR: "telapak", armL: [30, 66], handL: "bulat", lean: -2 * nyala },
      seed: 31,
    });
    world = (
      <>
        <group position={[0, 0, -0.4]}><Model source={set.komando} /><Model source={set.radar} /></group>
        <Actor p={nara} at={[0, 0, 0]} h={1.85} warm={false} card={{ contactShadow: false, rim: "#9ff6ff" }} />
        {/* cahaya layar radar memantul ke wajah Nara */}
        <pointLight position={[0, 1.5, 1.2]} color={ice} intensity={4 + 30 * nyala} distance={6} decay={2} />
        {glow([0.6, 1.9, -0.9], 2.5 * nyala, ice, 0.5)}
        {each(14, (i) => glow([(r(i) - 0.5) * 1.6, 0.6 + frac(r(i + 3) + t * 0.6) * 1.8, 0.4 + r(i + 5) * 0.4], 0.08, ice, 0.9 * nyala, `p${i}`))}
      </>
    );
    fogD = 0.003;
  } else if (id === "banda") {
    /* ================================================================ 82.3–86 LAUT BANDA MENYALA · MESIN MATI */
    const k = (t - 82.3) / 3.7;
    pos = [3 * C(u), 53 - 30 * k, 4 + 3 * S(u)];
    look = [0, 0, 0];
    roll = 5 - u;
    const mati = t >= 84;
    world = (
      <>
        <Ocean t={t} y={0} energy={smooth(k * 2)} />
        {each(7, (i) => <group key={i}>{jet([S(i * 7) * 10, 6 + r(i) * 4 - (mati ? (t - 84) ** 2 * 1.5 : 0), C(i * 7) * 9], [mati ? (t - 84) * 0.4 : 0, i, 0.1], 0.22, i % 2 === 0, !mati || (t < 84.25 && frac(t * 20) < 0.5))}</group>)}
        <mesh position={[0, 20, 0]} scale={[0.1 + 2.3 * smooth((k - 0.32) * 2), 1, 0.1 + 2.3 * smooth((k - 0.32) * 2)]}>
          <cylinderGeometry args={[1, 0.7, 55, 24]} />
          <meshBasicMaterial color={ice} transparent opacity={smooth(k * 2)} blending={T.AdditiveBlending} />
        </mesh>
        {/* gelombang kejut saat semua mesin mati */}
        {t >= 84 && (
          <mesh position={[0, 0.5, 0]} rotation={[-PI / 2, 0, 0]} scale={1 + (t - 84) * 40}>
            <torusGeometry args={[1, 0.08, 8, 64]} />
            <meshBasicMaterial color={ice} transparent opacity={max(0, 1 - (t - 84) / 2)} toneMapped={false} />
          </mesh>
        )}
        {glow([0, 3, 0], 27, ice, smooth(k * 2))}
      </>
    );
  } else if (id === "jatuh") {
    /* ================================================================ 86–89 SELURUH PESAWAT JATUH */
    pos = [0, lerp(3, -2, p), 57];
    look = [0, lerp(0, -6, p), 0];
    fov = 56;
    world = (
      <>
        <Ocean t={t} y={-22} energy={0.8} />
        {fly(0.5, "#6a9ac8")}
        {/* Titan pun tumbang */}
        <group position={[-30, 70 - 10 * (t - 86) ** 2, -220]} rotation={[0.1 + (t - 86) * 0.08, 0.3, 0.05 + (t - 86) * 0.1]}>
          <Model source={titan} />
          {each(5, (i) => cloud(i + 1400, [(i - 2) * 40, 20 + i * 5, 0], 50, 0.6, "#1e2028"))}
        </group>
        {each(12, (i) => fall(i, 86 - r(i) * 0.3, [(r(i) - 0.5) * 46, 12 + 18 * r(14 + i), -49 + r(i + 13) * 61], [(r(i + 3) - 0.5) * 6, 1, 0], !!(i % 2), 0.74, 0.8 + r(i) * 2))}
        {each(5, (i) => splash(`w${i}`, [(r(i + 40) - 0.5) * 40, -22, -30 + r(i + 41) * 30], t - 88.1 - i * 0.15, 18))}
      </>
    );
  } else {
    /* ================================================================ 89–90 MATA */
    pos = [0, 6.8 - 2 * p, 26 - 10 * p];
    look = [0, 4, 0];
    fov = 52;
    world = (
      <>
        <Model source={set.candi} />
        <mesh position={[0, 4, -4]}>
          <sphereGeometry args={[8, 32, 24]} />
          <meshStandardMaterial color="#02131f" roughness={0.24} metalness={0.5} />
        </mesh>
        <group position={[0, 4, 4.23]} scale={[1, 0.025 + 0.975 * smooth(2.5 * u), 1]}>
          <mesh scale={[1.6, 0.66, 0.08]}>
            <sphereGeometry args={[2, 48, 32]} />
            <meshBasicMaterial color={ice} />
          </mesh>
          <mesh position={[0, 0, 0.24]}>
            <torusGeometry args={[1.02, 0.19, 8, 40]} />
            <meshBasicMaterial color="#0083aa" />
          </mesh>
          <mesh position={[0, 0, 0.27]} scale={[0.48, 1, 0.2]}>
            <sphereGeometry args={[1.09, 32, 24]} />
            <meshBasicMaterial color="#041324" />
          </mesh>
          {glow([-0.36, 0.41, 0.72], 1.4, "#ffffff")}
        </group>
        <pointLight position={[0, 3, 6]} color={ice} intensity={63} />
        {glow([0, 4, 4.77], 12, ice, 0.27)}
      </>
    );
  }
  const sh = shakeAt(t);
  return (
    <>
      <Rig cam={{ pos, look, fov, roll }} shake={sh} />
      <fogExp2 attach="fog" args={[fogCol, fogD]} />
      <hemisphereLight intensity={flash ? 3.8 : 1.24} color={warm ? "#ffefcc" : "#afddff"} groundColor="#4c6385" />
      <directionalLight intensity={flash ? 8 : warm ? 3.1 : 2.25} color={warm ? "#ffd592" : "#b2dcff"} position={[-17, 24, 13]} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-normalBias={0.032} />
      <directionalLight intensity={3.8} color={fire > 0.2 ? "#ff6a24" : warm ? "#ff8c24" : "#40adff"} position={[12, 8, -13]} />
      {world}
      <Weather t={t} rain={rain} lightning={flash && !BOLTS.some((v) => t >= v - 0.03 && t < v + 0.22)} />
      <CinePost
        look={{
          dof: cockpit || indoor || id === "pasukan" || id === "rumah" ? { focus: id === "pasukan" ? [0, 1.2, 13.4] : [0, 1.32, 0], range: id === "pasukan" ? 5 : 2.6, blur: 2.1 } : undefined,
          envMap: hdr,
          env: 0.48,
          bloom: 0.5,
          ao: 0.7,
          aoRadius: 0.68,
          vignette: { offset: 0.31, darkness: 0.5 },
          grade: { shadows: "#102742", highlights: fire > 0.2 ? "#ffb070" : warm ? "#ffd098" : "#bde5ff", amount: 0.14 + fire * 0.1 },
        }}
      />
    </>
  );
}

/* ---------------------------------------------------------------- HUD 2D */
/** Layar komunikasi di kokpit/landasan: wajah Raka bicara (drawRetro di kanvas). */
const Comm: React.FC<{ t: number; s: number }> = ({ t, s }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const shout = within(t, 74, 75.6) || within(t, 24, 26.6);
  useLayoutEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#06202c"; c.fillRect(0, 0, 300, 300);
    c.setTransform(0.62, 0, 0, 0.62, -36, -20);
    const p = pose(RAKA, "raka", t, { moods: [[0, "marah"]], stance: "tegang", extra: { view: "front", armR: shout ? [120, 30] : [20, -10], handR: shout ? "tunjuk" : "bulat" }, seed: 5 });
    drawRetro(c, p);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "rgba(65,234,255,0.10)";
    for (let y = (t * 120) % 6; y < 300; y += 6) c.fillRect(0, y, 300, 2);
  });
  return (
    <div style={{ position: "absolute", right: 26 * s, top: 120 * s, width: 150 * s, border: `${3 * s}px solid ${ice}`, background: "#041018", boxShadow: `0 0 ${18 * s}px ${ice}80`, opacity: 0.95 }}>
      <div style={{ fontFamily: "Anton", fontSize: 11 * s, letterSpacing: 2 * s, color: ice, padding: `${3 * s}px ${6 * s}px` }}>KOMANDO • RAKA</div>
      <canvas ref={ref} width={300} height={300} style={{ width: "100%", display: "block" }} />
      <div style={{ height: 6 * s, background: `linear-gradient(90deg, ${ice} ${env(t) * 100}%, transparent 0)` }} />
    </div>
  );
};

export const picks = [1, 2.4, 5, 9, 10.8, 11.6, 14, 16.9, 18.8, 20.5, 22, 24.2, 25.3, 26.3, 28.5, 31, 33, 35, 37.45, 38.5, 41, 44, 46.5, 47.8, 48.8, 49.15, 50.8, 52.7, 55.5, 56.4, 59, 60.3, 62.2, 64, 66.8, 69.6, 70.3, 71, 73, 74.8, 77.8, 79.5, 81.7, 82.5, 83.1, 84.4, 87, 88.5, 89.65];

export const Langit3D: React.FC<{ preview?: boolean }> = ({ preview = false }) => {
  const { width, height } = useVideoConfig(),
    frame = useCurrentFrame(),
    real = preview ? picks[frame] : frame / 24,
    t = toDesign(real);
  const cap = captions.find(([a, b]) => +a <= real && real < +b);
  const s = width / 540;
  const lock = within(t, 43.2, 45.65);
  return (
    <AbsoluteFill style={{ backgroundColor: "#04111b" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ antialias: false, localClippingEnabled: true } as never}
        camera={{ near: 0.07, far: 900, fov: 53 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
          const c = gl.getContext(),
            e = c.getExtension("WEBGL_debug_renderer_info");
          console.log("GPU:", e && c.getParameter(e.UNMASKED_RENDERER_WEBGL));
        }}
      >
        <Scene t={t} />
      </ThreeCanvas>
      {!preview && <Audio src={staticFile("audio/langit_master.mp3")} />}
      <AbsoluteFill style={{ fontFamily: "Anton", color: "white", opacity: t >= 89.84 ? 0 : 1 }}>
        {(
          [
            [0, "PESISIR NUSANTARA"],
            [7, "ULTIMATUM   /   24 JAM"],
            [18, "HANGGAR GARUDA"],
            [27, "GARUDA-X"],
            [50, "LAUT BANDA"],
            [54, "JAKARTA"],
            [63, "AEGIS TITAN"],
            [72, "KAPTEN ARGA"],
            [82.3, "DR. NARA  /  PENELITI ARUNIKA"],
            [85.2, "ARUNIKA"],
          ] as [number, string][]
        ).map(([start, txt]) =>
          t >= start && t < start + 2.78 ? (
            <div key={start} style={{ position: "absolute", left: 29 * s, top: 67 * s, fontSize: 19 * s, letterSpacing: 2 * s, borderLeft: 4 * s + "px solid #ffb732", paddingLeft: 9 * s, textShadow: "0 2px 5px #020c14", transform: "translateX(" + -19 * s * (1 - smooth((t - start) * 4)) + "px)" }}>
              {txt}
            </div>
          ) : null,
        )}
        {(within(t, 23.9, 26.8) || within(t, 72, 75.8)) && <Comm t={t} s={s} />}
        {lock && (
          <>
            <div style={{ position: "absolute", left: 0, right: 0, top: 210 * s, textAlign: "center", fontSize: 30 * s, letterSpacing: 4 * s, color: "#ff3a2a", opacity: frac(t * 3) < 0.6 ? 1 : 0.25, textShadow: "0 0 12px #ff2a1a" }}>⚠ 6 PESAWAT MENGUNCI</div>
            <div style={{ position: "absolute", inset: 0, boxShadow: `inset 0 0 ${80 * s}px rgba(255,40,20,${0.25 + 0.2 * S(t * 18)})` }} />
          </>
        )}
        <div style={{ position: "absolute", left: 29 * s, top: 36 * s, fontSize: 14 * s, letterSpacing: 2 * s, textShadow: "0 1px 6px black" }}>PZCLIP / FIKSI</div>
        {cap && (
          <div style={{ position: "absolute", bottom: 131 * s, width: "100%", textAlign: "center", fontSize: s * min(39, 848 / String(cap[2]).length), color: t >= 82 ? "#6ffaff" : "#ffdc50", textTransform: "uppercase", WebkitTextStroke: 5 * s + "px #06111e", paintOrder: "stroke fill", textShadow: "0 5px 9px #010412" }}>
            {String(cap[2]).replace(/[.,!]+$/, "")}
          </div>
        )}
      </AbsoluteFill>
      {t >= 89.84 && <AbsoluteFill style={{ backgroundColor: "black" }} />}
    </AbsoluteFill>
  );
};
