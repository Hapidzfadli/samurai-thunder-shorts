/* ================================================================== */
/* UJI TOKOH 2.5D (standar v2): 3 tokoh berdampingan, 90 frame.        */
/*  A. jalan memantul sambil MEMELUK toples (toples di antara lapis)  */
/*  B. mendorong gagang dorongan — tangan menempel titik dunia 3D     */
/*  C. ayun kapak cepat + smear + serpihan di frame benturan          */
/* ================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CinePost, ToonRes, LOOK_V2 } from "../../engine";
import type { Vec3 } from "../../engine";
import { Rig, type Cam } from "../../camera";
import { RetroSky } from "../../style";
import { BASE_FRONT, BASE_SIDE, ease } from "../retroMotion";
import type { RetroParams } from "../drawRetro";
import { RetroInHand } from "../CharacterCard";
import { RetroCard25, raih, raihDunia, kanvasDariDunia, smear, jalanDepanV2, jalanSampingV2 } from "../rig25";

export const UJI25_FRAMES = 90;
const H = 1.7;
/** kamera standar v2: dekat (±2,4 m), lensa lebar, tokoh ±50% tinggi layar; pindah ke tokoh berikutnya tiap 30 frame */
const kamAt = (f: number): Cam => { const x = f < 30 ? -1.55 : f < 60 ? 0.2 : 1.75; return { pos: [x + 0.15, 0.95, 2.4], look: [x, 0.62, 0], fov: 55, roll: 0 }; };
let CAM: Cam = kamAt(0);
const A_POS: Vec3 = [-1.55, 0, 0];
const B_POS: Vec3 = [0.05, 0, -0.2];
const C_POS: Vec3 = [1.6, 0, 0];

const SI: RetroParams = { build: "sedang", shirt: "#2f6db5", pants: "#2a2e36", pantsFrac: 0.32, hair: "side", hairColor: "#1a1412", expr: "senang" } as RetroParams;
const SU: RetroParams = { build: "gendut", shirt: "#d8573a", pants: "#3a3a40", pantsFrac: 0.3, hair: "flat", hairColor: "#141210", mustache: true, expr: "kaget" } as RetroParams;
const SA: RetroParams = { build: "kurus", shirt: "#3e8a4a", pants: "#4a3a2a", pantsFrac: 0.32, hair: "bob", hairColor: "#201610", expr: "marah" } as RetroParams;

const unitKeKamera = (pos: Vec3): Vec3 => { const dx = CAM.pos[0] - pos[0], dz = CAM.pos[2] - pos[2]; const d = Math.hypot(dx, dz); return [dx / d, 0, dz / d]; };
const tambah = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/* A — jalan di tempat sambil memeluk toples */
const poseA = (f: number): RetroParams => {
  const base = { ...SI, ...BASE_FRONT, ...jalanDepanV2(f / 26, false, 0.8) } as RetroParams;
  const bob = (base.bob ?? 0) / 1000 * H;
  const jar: Vec3 = tambah([A_POS[0], 0.6 + bob * 0.6, A_POS[2]], unitKeKamera(A_POS), 0.08);
  const [cx, cy] = kanvasDariDunia(jar, A_POS, H, CAM.pos);
  let p = raih(base, "L", [cx - 62, cy + 10], 1);
  p = raih(p, "R", [cx + 62, cy + 10], -1);
  return p;
};
/* B — mendorong gagang (gerobak) sambil jalan samping memantul */
const GAGANG: Vec3 = [B_POS[0] + 0.3, 0.62, B_POS[2]];
const poseB = (f: number): RetroParams => {
  const base = { ...SU, ...BASE_SIDE, ...jalanSampingV2(f / 30, 0.75), pitch: 14 } as RetroParams;
  let p = raihDunia(base, "R", GAGANG, B_POS, H, CAM.pos, 1);
  p = raihDunia(p, "L", tambah(GAGANG, [-0.04, 0.03, 0]), B_POS, H, CAM.pos, 1);
  return p;
};
/* C — ayun kapak: antisipasi (0–14) → ayun cepat (14–19) → tahan + pantul (19–30) */
const sudutKapak = (f: number) => {
  const t = ((f % 30) + 30) % 30;
  if (t < 14) return -150 - 30 * ease(t / 14); // tarik ke belakang atas
  if (t < 19) return -180 + 250 * ease((t - 14) / 5); // ayun ke depan bawah
  return 70 - 8 * Math.sin((t - 19) * 0.9) * Math.exp(-(t - 19) * 0.35);
};
const poseC = (f: number): RetroParams => {
  const a = sudutKapak(f);
  return { ...SA, ...BASE_SIDE, pitch: a > 0 ? 18 : -6, squash: a > 60 ? 0.04 : 0, armR: [a, 12], armL: [a + 8, 18] } as RetroParams;
};

const Toples: React.FC = () => (
  <group>
    <mesh castShadow><cylinderGeometry args={[0.1, 0.1, 0.2, 24]} /><meshStandardMaterial color="#bfe6f2" transparent opacity={0.55} roughness={0.08} /></mesh>
    <mesh position={[0, 0.115, 0]}><cylinderGeometry args={[0.085, 0.085, 0.035, 24]} /><meshStandardMaterial color="#d8a030" roughness={0.4} /></mesh>
    <mesh position={[0, -0.03, 0]}><sphereGeometry args={[0.06, 16, 12]} /><meshStandardMaterial color="#e89aa8" roughness={0.6} /></mesh>
  </group>
);
const Gerobak: React.FC = () => (
  <group position={[GAGANG[0] + 0.55, 0, GAGANG[2]]}>
    <group position={[0, GAGANG[1], 0]}>
    <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[0.9, 0.36, 0.6]} /><meshStandardMaterial color="#5a8ac0" roughness={0.6} /></mesh>
    <mesh position={[-0.55, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.022, 0.022, 0.6, 12]} /><meshStandardMaterial color="#2a2a30" /></mesh>
    <mesh position={[-0.42, -0.12, 0.27]} rotation={[0, 0, 0.9]} castShadow><boxGeometry args={[0.03, 0.3, 0.03]} /><meshStandardMaterial color="#2a2a30" /></mesh><mesh position={[-0.42, -0.12, -0.27]} rotation={[0, 0, 0.9]} castShadow><boxGeometry args={[0.03, 0.3, 0.03]} /><meshStandardMaterial color="#2a2a30" /></mesh>
    </group>
    {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0.18, 0.31]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.06, 20]} /><meshStandardMaterial color="#1e1e22" /></mesh>)}
  </group>
);
const Kapak: React.FC<{ deg: number }> = ({ deg }) => (
  <group rotation={[0, 0, ((deg - 90) * Math.PI) / 180]}>
    <mesh position={[0.28, 0, 0]} castShadow><boxGeometry args={[0.62, 0.04, 0.04]} /><meshStandardMaterial color="#8a5a2a" roughness={0.7} /></mesh>
    <mesh position={[0.56, 0.06, 0]} castShadow><boxGeometry args={[0.1, 0.18, 0.02]} /><meshStandardMaterial color="#b8c0c8" metalness={0.6} roughness={0.3} /></mesh>
  </group>
);
const Serpih: React.FC<{ f: number }> = ({ f }) => {
  const t = ((f % 30) + 30) % 30 - 19;
  if (t < 0 || t > 10) return null;
  return (
    <group position={[C_POS[0] + 0.5, 0.35, C_POS[2] + 0.1]}>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 0.9 + 0.1, v = 1.6 + (i % 3) * 0.5;
        return <mesh key={i} position={[Math.cos(a) * v * t / 30, Math.sin(a) * v * t / 30 - 4.9 * (t / 30) ** 2, (i % 2 ? 0.1 : -0.1)]} rotation={[i, t * 0.6, i * 0.3]}>
          <boxGeometry args={[0.05, 0.03, 0.015]} /><meshStandardMaterial color="#d8a868" />
        </mesh>;
      })}
    </group>
  );
};

export const UjiTokoh25: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  CAM = kamAt(f);
  const pA = poseA(f), pB = poseB(f), pC = poseC(f);
  const jarA: Vec3 = tambah([A_POS[0], 0.6 + ((pA.bob ?? 0) / 1000) * H * 0.6, A_POS[2]], unitKeKamera(A_POS), 0.08);
  return (
    <AbsoluteFill style={{ background: "#8ec8f0" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: CAM.fov, near: 0.05, far: 500, position: CAM.pos }}>
        <ToonRes />
        <Rig cam={CAM} />
        <RetroSky at={CAM.pos} pal="cerah" sunU={0.35} />
        <hemisphereLight args={["#cfe6ff", "#6a7a50", 1.2]} />
        <directionalLight position={[-6, 9, 7]} intensity={2.6} color="#fff0d8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
          shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0006} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#8fb860" roughness={0.95} /></mesh>
        <mesh position={[C_POS[0] + 0.5, 0.17, C_POS[2] + 0.05]} castShadow><cylinderGeometry args={[0.22, 0.24, 0.34, 18]} /><meshStandardMaterial color="#a8784a" /></mesh>

        <RetroCard25 p={pA} position={A_POS} height={H}>
          <group position={jarA}><Toples /></group>
        </RetroCard25>
        <Gerobak />
        <RetroCard25 p={pB} position={B_POS} height={H} />
        <RetroCard25 p={pC} position={C_POS} height={H} hantu={smear(poseC, f)}>
          <RetroInHand p={pC} position={C_POS} height={H} cam={CAM.pos} hand="R"><Kapak deg={pC.armR?.[0] ?? 0} /></RetroInHand>
        </RetroCard25>
        <Serpih f={f} />
        <CinePost look={LOOK_V2} />
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 30, top: 120, padding: "10px 18px", borderRadius: 14, background: "rgba(20,24,40,0.75)", color: "#fff", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 36 }}>
        UJI TOKOH 2.5D · f{f}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ lembar wajah v2 (2D saja, cepat) */
import type { RetroExpr } from "../drawRetro";
import { drawRetro as gambar } from "../drawRetro";
import { BW as KW, BH as KH } from "../CharacterCard";
const EKSPRESI: RetroExpr[] = ["senang", "nyengir", "tertawa", "datar", "licik", "bangga", "marah", "sedih", "takut", "kaget", "bingung", "lega"];
export const LembarWajahV2: React.FC = () => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#9fc6e6"; c.fillRect(0, 0, cv.width, cv.height);
    const S = 0.42, cw = KW * S, ch = KH * S * 0.62;
    const baris: { p: RetroParams; view: "front" | "side"; v1?: boolean }[] = [
      { p: SI, view: "front", v1: true }, { p: SI, view: "front" }, { p: SU, view: "front" }, { p: SA, view: "side" },
    ];
    baris.forEach((b, r) => EKSPRESI.forEach((e, k) => {
      c.save(); c.translate(k * cw, r * ch); c.scale(S, S); c.translate(0, -40);
      gambar(c, { ...b.p, ...(b.view === "front" ? BASE_FRONT : BASE_SIDE), expr: e, wajah: b.v1 ? "v1" : "v2" } as RetroParams);
      c.restore();
      c.fillStyle = "#102030"; c.font = "bold 22px Inter, sans-serif"; c.fillText(`${b.v1 ? "v1 " : ""}${e}`, k * cw + 8, r * ch + ch - 10);
    }));
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={KW * 0.42 * 12} height={KH * 0.42 * 0.62 * 4} /></AbsoluteFill>;
};

/** close-up kepala ukuran asli (QA detail wajah v2) */
export const LembarKepalaV2: React.FC = () => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#9fc6e6"; c.fillRect(0, 0, cv.width, cv.height);
    const ek: RetroExpr[] = ["senang", "nyengir", "datar", "licik", "marah", "kaget"];
    const baris: { p: RetroParams; view: "front" | "side"; v1?: boolean }[] = [{ p: SI, view: "front", v1: true }, { p: SI, view: "front" }, { p: SU, view: "front" }, { p: SA, view: "side" }];
    baris.forEach((b, r) => ek.forEach((e, k) => {
      c.save(); c.beginPath(); c.rect(k * 420, r * 400, 420, 400); c.clip(); c.translate(k * 420 - 90, r * 400 - 150);
      gambar(c, { ...b.p, ...(b.view === "front" ? BASE_FRONT : BASE_SIDE), expr: e, wajah: b.v1 ? "v1" : "v2" } as RetroParams);
      c.restore();
      c.fillStyle = "#102030"; c.font = "bold 26px Inter, sans-serif"; c.fillText(`${b.v1 ? "v1 " : ""}${e}`, k * 420 + 10, r * 400 + 30);
    }));
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={2520} height={1600} /></AbsoluteFill>;
};

/* ------------------------------------------------------------ mockup v3 (acuan ricksclip): wajah sederhana, kain detail, cahaya adegan */
const TENTARA: RetroParams = { build: "sedang", shirt: "#7a7a3a", pants: "#6a6a34", pantsFrac: 0.3, hair: "flat", hairColor: "#3a2a1a", hat: "helm", belt: "#4a3a20" } as RetroParams;
const HOODIE: RetroParams = { build: "sedang", shirt: "#d8d8d4", pants: "#3a3e48", pantsFrac: 0.3, hair: "side", hairColor: "#7a4a2a" } as RetroParams;
const KAKEK: RetroParams = { build: "kurus", shirt: "#4a78c0", pants: "#4a78c0", pantsFrac: 0.2, hair: "bald", hairColor: "#5a4a40", mustache: true } as RetroParams;
export const LembarV3: React.FC = () => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#6f86a6"; c.fillRect(0, 0, cv.width, cv.height);
    const sel: [RetroParams, RetroExpr, { kunci: string; isi: string; kuat?: number } | undefined, string][] = [
      [TENTARA, "marah", { kunci: "#ffb05a", isi: "#3a58a8", kuat: 0.9 }, "malam lentera"],
      [TENTARA, "datar", undefined, "tanpa cahaya"],
      [HOODIE, "datar", { kunci: "#fff0d8", isi: "#5a78b8", kuat: 0.6 }, "siang"],
      [HOODIE, "licik", { kunci: "#ffd8a0", isi: "#6a70b0", kuat: 0.7 }, "sore"],
      [KAKEK, "kaget", { kunci: "#fff4e0", isi: "#8a98c8", kuat: 0.5 }, "siang"],
      [KAKEK, "sedih", { kunci: "#ffcf90", isi: "#4a5aa0", kuat: 0.8 }, "senja"],
    ];
    sel.forEach(([b, e, L, lab], i) => {
      const off = document.createElement("canvas"); off.width = KW; off.height = KH;
      const oc = off.getContext("2d")!;
      gambar(oc, { ...b, ...BASE_FRONT, expr: e, wajah: "v3", cahaya: L, seed: i + 2 } as RetroParams);
      c.drawImage(off, 0, 120, KW, KH * 0.75, i * 600, 0, 600, KH * 0.75);
      c.fillStyle = "#fff"; c.font = "bold 30px Inter, sans-serif"; c.fillText(`${e} · ${lab}`, i * 600 + 14, 40);
    });
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={3600} height={750} /></AbsoluteFill>;
};
