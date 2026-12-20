/* ================================================================== */
/* UJI DETAIL (belum standar, tunggu persetujuan): klip 5 dtk 30 fps.   */
/* Tokoh berlari di kampung padat → rem mendadak (debu, badan bergoyang */
/* seperti jeli) → melambai dengan lengan lentur (siku menyusul bahu)   */
/* → menginjak genangan (cipratan) → kaget lalu tertawa terguncang.     */
/* Rambut: rambutDetail (gradasi + gumpalan helai + kilau + jumput).    */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import type { Cam } from "../../camera";
import { CinePost } from "../../videos/uji-acuan/cinepost";
import * as THREE from "three";
import { SUN_DIR, skyMat, useSkyEnv } from "../../videos/uji-acuan/kit";
import { LangitBiru } from "../../videos/pawang-hujan/dunia";
import { WARGA } from "../../videos/lele-sumur/cast";
import { AYAM_JAGO, AYAM_BABON } from "../../videos/dimas-genteng/cast";
import { Pemandangan, RumahMinimalis, KampungModern, Pejalan, MotorLewat, AyamKeliling, SemakBergoyang } from "../../kits/kampung-modern";
import { DustBurst, DebrisBurst } from "../../engine/fx";
import { RetroCard } from "../CharacterCard";
import { RetroParams } from "../drawRetro";
import { bodyAt } from "../bodyLife";
import { faceAt } from "../faceLife";

export const UJI_DETAIL_FRAMES = 150;
const FPS = 30;
const Z = 6.2; // garis jalan tokoh
const STOP = 38, WAVE = 52, STOMP = 98;
const PUDDLE: [number, number, number] = [0.55, 0.012, Z + 0.15];

const HERO: RetroParams = {
  build: "sedang", shirt: "#e0703a", pants: "#2f3b55", pantsFrac: 0.26,
  hair: "side", hairColor: "#4a2c1a", hat: "none", collar: false, rambutDetail: true,
} as RetroParams;

const sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** pegas teredam mulai di frame t0 */
const pegas = (f: number, t0: number, amp: number, hz: number, damp: number) => {
  if (f < t0) return 0;
  const t = (f - t0) / FPS;
  return amp * Math.exp(-damp * t) * Math.sin(t * hz * Math.PI * 2);
};

const heroAt = (f: number) => {
  const x = f < STOP ? -6 + 6.3 * sm(f / STOP) ** 0.85 : 0.3 + (f >= 80 && f < STOMP ? 0.25 * sm((f - 80) / 14) : f >= STOMP ? 0.25 : 0);
  const body = bodyAt(f, { fps: FPS, seed: 3, stances: [[0, "tegak"]], walk: { from: 0, to: STOP, pace: 1.8, view: "sideR" } });
  const face = faceAt(f, { fps: FPS, seed: 5, moods: [[0, "nyengir"], [STOP, "kaget"], [WAVE - 4, "tertawa"], [STOMP, "kaget"], [STOMP + 14, "tertawa"]] });
  // badan bergoyang seperti jeli setelah rem & setelah menginjak genangan; tertawa = guncang kecil cepat
  let goyang = pegas(f, STOP, 1.0, 2.6, 3.2) + pegas(f, STOMP, -0.7, 3.0, 3.5);
  if (f > STOMP + 16) goyang += 0.16 * Math.sin(((f - STOMP) / FPS) * Math.PI * 2 * 5.5);
  let squash = (body.squash ?? 0) + pegas(f, STOP, 0.16, 3.2, 5) + pegas(f, STOMP, 0.2, 3.4, 5.5);
  let armL = body.armL, armR = body.armR, lean = body.lean ?? 0;
  if (f < STOP) lean += 6; // condong ke depan saat lari
  else lean += pegas(f, STOP, -9, 1.6, 4);
  // melambai: bahu memimpin, siku menyusul (fase tertinggal) → lengan lentur seperti karet
  if (f >= WAVE && f < STOMP) {
    const u = sm((f - WAVE) / 8) * (1 - sm((f - STOMP + 8) / 8));
    const ph = ((f - WAVE) / FPS) * Math.PI * 2 * 2.2;
    armL = [-118 * u + (1 - u) * (armL?.[0] ?? -16) + 16 * Math.sin(ph) * u, -42 * u + 40 * Math.sin(ph - 1.2) * u];
  }
  if (f >= STOMP) {
    const u = sm((f - STOMP) / 5);
    armL = [-70 * u + (armL?.[0] ?? -16) * (1 - u) + pegas(f, STOMP, 20, 2.5, 3), -50 * u + pegas(f, STOMP, 40, 2.5, 3)];
    armR = [70 * u + (armR?.[0] ?? 16) * (1 - u) - pegas(f, STOMP, 20, 2.5, 3), 50 * u - pegas(f, STOMP, 40, 2.5, 3)];
  }
  squash = Math.max(-0.3, Math.min(0.3, squash));
  const p: RetroParams = { ...HERO, ...body, ...face, armL, armR, lean, squash, goyang, lentur: f < STOP ? 0.5 : 0.9, view: f < STOP ? "sideR" : "front" } as RetroParams;
  return { x, p };
};

const CAM0: Cam = { pos: [-4.2, 1.6, 12.0], look: [-3.2, 1.15, Z], fov: 40, roll: -4 };
const CAM1: Cam = { pos: [1.1, 1.45, 11.0], look: [0.4, 1.1, Z], fov: 38, roll: 0 };
const camAt = (f: number): Cam => {
  const k = sm((f - 10) / 40);
  const L = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];
  const shake = f >= STOMP && f < STOMP + 8 ? 0.025 * Math.sin(f * 2.7) * (1 - (f - STOMP) / 8) : 0;
  const pos = L(CAM0.pos, CAM1.pos);
  return { pos: [pos[0] + shake, pos[1] + shake * 0.6, pos[2] + (f > 60 ? -0.012 * (f - 60) : 0)], look: L(CAM0.look, CAM1.look), fov: CAM0.fov + (CAM1.fov - CAM0.fov) * k, roll: (CAM0.roll ?? 0) * (1 - k) };
};

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TETES_GEO = new THREE.SphereGeometry(1, 10, 8);
const TETES_MAT = new THREE.MeshStandardMaterial({ color: "#c9dbe6", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 });
/** percikan air genangan: tetes kecil memanjang searah gerak, jatuh dan pecah di aspal */
const Percik: React.FC<{ f: number; t0: number; at: [number, number, number]; n: number; power: number; seed: number }> = ({ f, t0, at, n, power, seed }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const t = (f - t0) / FPS;
  React.useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * Math.PI * 2, el = 0.6 + rnd(seed + i * 2.7) * 0.75;
      const v = power * (0.45 + rnd(seed + i * 4.1) * 0.8);
      const vx = Math.cos(a) * Math.cos(el) * v, vz = Math.sin(a) * Math.cos(el) * v * 0.7, vy0 = Math.sin(el) * v * 1.2;
      const tt = Math.max(0, t - rnd(seed + i * 9.3) * 0.06);
      const y = at[1] + vy0 * tt - 4.9 * tt * tt, vy = vy0 - 9.8 * tt;
      const landed = y < at[1];
      const r = (0.008 + Math.pow(rnd(seed + i * 6.6), 2) * 0.022) * (landed ? 0 : 1);
      const dir = new THREE.Vector3(vx, vy, vz).normalize(); q.setFromUnitVectors(up, dir);
      const st = 1 + Math.min(2.5, Math.hypot(vx, vy, vz) * 0.35);
      m.compose(new THREE.Vector3(at[0] + vx * tt, Math.max(at[1], y), at[2] + vz * tt), q, new THREE.Vector3(r, r * st, r));
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[TETES_GEO, TETES_MAT, n]} />;
};
/** riak cincin air yang melebar dan memudar */
const CincinAir: React.FC<{ f: number; t0: number; at: [number, number, number] }> = ({ f, t0, at }) => {
  const t = (f - t0) / FPS, r = 0.25 + t * 1.6;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[at[0], at[1] + 0.005, at[2]]} scale={[r, r * 0.62, 1]}>
      <ringGeometry args={[0.85, 1.0, 48]} />
      <meshStandardMaterial color="#e6eff4" transparent opacity={0.7 * (1 - t)} depthWrite={false} />
    </mesh>
  );
};

/** gaya kacang (uji): ubah params tokoh mana pun ke badan kacang + mata sayu */
const kc = (p: RetroParams): RetroParams => ({ ...p, build: p.umur === "anak" ? p.build : "kacang", gaya: "kacang" });
const TENTARA: RetroParams = { build: "kacang", gaya: "kacang", shirt: "#5e6e3e", motif: "loreng", motifWarna: "#3a3020", pants: "#4c5634", pantsFrac: 0.34, hat: "helm", hatColor: "#5a6a3a", belt: "#1c1a18", collar: true, aksesori: ["kantongDada", "taliSilang", "kantongPeluru", "benderaLengan", { jenis: "sepatuBot", warna: "#1e1c1a" }] } as RetroParams;
const IBU: RetroParams = { build: "kacang", gaya: "kacang", shirt: "#d86a8a", motif: "bunga", pants: "#7a3a5a", pantsFrac: 0.12, hat: "hijab", hatColor: "#4a7a9a", bintik: true, aksesori: ["sandal"] } as RetroParams;
/** penonton gaya kacang yang bereaksi pada rem (STOP) dan cipratan (STOMP) */
const penonton = (f: number) => {
  const t = bodyAt(f, { fps: FPS, seed: 11, stances: [[0, "santai"], [STOP + 6, "tegang"], [STOMP + 10, "senang"]], gestures: [[STOMP + 12, "tunjuk"]] });
  const tf = faceAt(f, { fps: FPS, seed: 12, moods: [[0, "datar"], [STOP + 4, "curiga"], [STOMP + 2, "kaget"], [STOMP + 16, "tertawa"]], hits: [[STOP + 4, "tilt"]] });
  const i = bodyAt(f, { fps: FPS, seed: 21, stances: [[0, "tegak"], [WAVE, "senang"]], gestures: [[WAVE + 2, "wave"], [STOMP + 6, "cheer"]] });
  const ifc = faceAt(f, { fps: FPS, seed: 22, moods: [[0, "nyengir"], [STOP + 2, "kaget"], [WAVE, "senang"], [STOMP + 4, "tertawa"]] });
  return { tentara: { ...TENTARA, ...t, ...tf, lentur: 0.7, light: -1 } as RetroParams, ibu: { ...IBU, ...i, ...ifc, lentur: 0.7, light: -1 } as RetroParams };
};

const Adegan: React.FC<{ f: number; kacang?: boolean }> = ({ f, kacang }) => {
  const env = useSkyEnv();
  const sky = useMemo(() => skyMat(4.0), []);
  const cam = camAt(f);
  const { x, p: p0 } = heroAt(f);
  const p = kacang ? { ...kc(p0), rambutDetail: false, light: -1 as const } : p0;
  // lapis 2 (relief): tokoh gaya kacang disinari matahari dunia yang sama
  const rl = kacang ? { relief: { sun: SUN_DIR, amt: 0.75 } } : {};
  const pn = kacang ? penonton(f) : null;
  const W = (i: number) => (kacang ? kc(WARGA[i]) : WARGA[i]);
  const steps = [6, 14, 22, 30];
  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={["#f0c999", 0.012]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.95]} />
      <directionalLight position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]} target-position={[cam.look[0], 0, cam.look[2]]} intensity={4} color="#ffc98c"
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-0.0004} shadow-normalBias={0.03} />
      <group position={[cam.pos[0], 0, cam.pos[2]]}><mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh><LangitBiru strength={1} /></group>
      <Pemandangan f={f} kosong={[[-45, 45, 2.4, 9.6], [-17.6, -10.4, -9, -1.5], [12.4, 19.6, -9, -1.5], [-3.6, 3.6, -9, -1.5], [7.4, 10.6, -3.5, 1.6]]}
        pohon={[{ jenis: "kelapa", at: [-19, 0, -1] }, { jenis: "kelapa", at: [21, 0, 0.5], rotY: 2.5 }, { jenis: "pisang", at: [5.2, 0, -4.5] }, { jenis: "pisang", at: [-9.5, 0, -0.8] }, { jenis: "stylized", at: [-24, 0, -12] }, { jenis: "tropis", at: [25, 0, -11] }, { jenis: "palem", at: [-4.5, 0, -10] }, { jenis: "stylized", at: [6, 0, -13] }]} />
      <KampungModern f={f} spanduk={[{ teks: "LOMBA 17-AN", sub: "RT 03 / RW 05", at: [3.4, 0, 2.6] }]} />
      <RumahMinimalis position={[0, 0, -6]} lantai={2} nomor="9" f={f} />
      <SemakBergoyang f={f} position={[3.2, 0, -2.4]} />
      <SemakBergoyang f={f} position={[-9.5, 0, 2.2]} warna="#5a9a48" />
      <Pejalan f={f + 60} j={{ who: W(1), dari: [-8, 0, 4.0], ke: [6, 0, 4.0], mulai: 0, durasi: 240 }} />
      <Pejalan f={f + 90} j={{ who: W(2), dari: [10, 0, 3.2], ke: [-6, 0, 3.2], mulai: 0, durasi: 300, seed: 9 }} />
      <MotorLewat f={f + 40} z={4.8} x0={-22} x1={22} mulai={0} durasi={240} jeda={400} pengendara={WARGA[0]} />
      <AyamKeliling f={f} h={AYAM_JAGO} pusat={[2.2, 0, Z - 0.6]} />
      <AyamKeliling f={f} h={AYAM_BABON} pusat={[-1.6, 0, -1.2]} seed={4} r={0.5} />
      {/* genangan air */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={PUDDLE} scale={[1, 0.62, 1]}>
        <circleGeometry args={[0.62, 40]} />
        <meshStandardMaterial color="#5d4a3a" roughness={0.05} metalness={0.2} transparent opacity={0.85} />
      </mesh>
      <RetroCard p={p} position={[x, 0, Z]} height={1.72} card={{ contactShadow: true, lightSide: 1, ...rl }} />
      {pn ? <RetroCard p={pn.tentara} position={[1.2, 0, Z - 2.6]} height={1.74} card={{ contactShadow: true, lightSide: 1, ...rl }} /> : null}
      {pn ? <RetroCard p={pn.ibu} position={[-0.75, 0, Z - 2.2]} height={1.6} card={{ contactShadow: true, lightSide: 1, ...rl }} /> : null}
      {/* debu tiap langkah lari + rem mendadak */}
      {steps.map((s) => f >= s && f < s + 24 ? <DustBurst key={s} origin={[-6 + 6.3 * sm(s / STOP) ** 0.85 - 0.1, 0.05, Z]} progress={(f - s) / 24} count={6} radius={0.35} rise={0.25} size={0.18} color="#d8c09a" opacity={0.6} seed={s} /> : null)}
      {f >= STOP - 2 && f < STOP + 40 ? <DustBurst origin={[0.35, 0.05, Z]} progress={(f - STOP + 2) / 40} count={18} radius={1.1} rise={0.6} size={0.32} color="#dcc49c" opacity={0.75} seed={7} /> : null}
      {f >= STOP - 2 && f < STOP + 30 ? <DebrisBurst origin={[0.35, 0.05, Z]} progress={(f - STOP + 2) / 30} count={16} spread={1.0} height={0.7} size={0.035} color="#a88a62" seed={11} /> : null}
      {/* cipratan genangan */}
      {f >= STOMP && f < STOMP + 50 ? <Percik f={f} t0={STOMP} at={[PUDDLE[0], 0.03, PUDDLE[2]]} n={90} power={2.6} seed={21} /> : null}
      {f >= STOMP && f < STOMP + 30 ? <CincinAir f={f} t0={STOMP} at={PUDDLE} /> : null}
      <CinePost look={{ exposure: 1.1, env: 0.5, envMap: env, ao: 1.5, aoRadius: 1.0, bloom: 0.2, dof: { focus: [x, 1.0, Z], range: 6, blur: 1.4 }, vignette: { offset: 0.32, darkness: 0.38 }, grade: { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 } }} />
    </>
  );
};

export const UjiDetailKlip: React.FC<{ kacang?: boolean }> = ({ kacang }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.05, far: 900, position: [0, 2, 10] }} gl={{ antialias: false }}>
        <Adegan f={f} kacang={kacang} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
