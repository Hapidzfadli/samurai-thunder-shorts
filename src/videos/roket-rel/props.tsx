/* ================================================================== */
/* Properti Hybrid PBR, Efek Api Roket/Semburan Air, X-Ray & Katalog  */
/* Aset Beranimasi Blender (.glb) untuk "ROKET REL 1.017 KM/JAM"       */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { KitAsset, XRayBox, XRayCylinder, XRayPipe, getSoftPuffTex, type Vec3 } from "../../engine";
import { pbrMat } from "../../style";

/** Seluruh aset 3D beranimasi keyframe Blender 4.0.2 + Blendkit PBR + Kit CC0 (dimuat SEKALI via KitProvider) */
export const ROKET_ANIM_ASSETS = {
  // 6 Aset Hero Mekanis Beranimasi Keyframe 60 fps (Blender 4.0.2)
  sonic_wind_sled: "models/roket_rel/sonic_wind_sled.glb",
  launch_tower: "models/roket_rel/launch_tower.glb",
  blast_gate: "models/roket_rel/blast_gate.glb",
  lever_console: "models/roket_rel/lever_console.glb",
  crash_dummy_rig: "models/roket_rel/crash_dummy_rig.glb",
  analogy_egg_rig: "models/roket_rel/analogy_egg_rig.glb",
  // Aset Fotorealistik PBR dari Blendkit (https://www.blendkit.com/)
  bk_mustang_cabrio: "models/blendkit/bk_mustang_cabrio.glb",
  bk_arched_hangar: "models/blendkit/bk_arched_hangar.glb",
  bk_m1008_truck: "models/blendkit/bk_m1008_truck.glb",
  bk_military_jeep: "models/blendkit/bk_military_jeep.glb",
  bk_canvas_tent: "models/blendkit/bk_canvas_tent.glb",
  bk_desert_boulder: "models/blendkit/bk_desert_boulder.glb",
  bk_desert_cliff: "models/blendkit/bk_desert_cliff.glb",
  bk_desert_cluster: "models/blendkit/bk_desert_cluster.glb",
  bk_oil_barrel: "models/blendkit/bk_oil_barrel.glb",
  bk_metal_barrier: "models/blendkit/bk_metal_barrier.glb",
  bk_helmet: "models/blendkit/bk_helmet.glb",
  bk_microscope: "models/blendkit/bk_microscope.glb",
  bk_lab_flask: "models/blendkit/bk_lab_flask.glb",
  bk_first_aid: "models/blendkit/bk_first_aid.glb",
  // Pelengkap Kit CC0 (Rel, Flora Gurun, Furnitur Studio & Lampu Jalan)
  CargoTrain_Container: "models/kit/vehicles/CargoTrain_Container.glb",
  RailwayTrack_Straight: "models/kit/vehicles/RailwayTrack_Straight.glb",
  concrete_road_barrier: "models/kit/city/concrete_road_barrier.glb",
  street_lamp_01: "models/kit/city/street_lamp_01.glb",
  metal_trash_can: "models/kit/city/metal_trash_can.glb",
  Prop_ACUnit: "models/kit/city/Prop_ACUnit.glb",
  Prop_Bollard: "models/kit/city/Prop_Bollard.glb",
  Stairs_Entrance_Concrete: "models/kit/city/Stairs_Entrance_Concrete.glb",
  painted_wooden_bench: "models/kit/city/painted_wooden_bench.glb",
  Cactus_1: "models/kit/nature/Cactus_1.glb",
  DeadTree_1: "models/kit/nature/DeadTree_1.glb",
  Bush_Large: "models/kit/nature/Bush_Large.glb",
  Grass_Wispy_Short: "models/kit/nature/Grass_Wispy_Short.gltf",
  Bookshelf: "models/kit/interior/Bookshelf.glb",
  Desk: "models/kit/interior/Desk.glb",
  OfficeChair: "models/kit/interior/OfficeChair.glb",
  Light_Ceiling1: "models/kit/interior/Light_Ceiling1.glb",
  Light_Floor1: "models/kit/interior/Light_Floor1.glb",
  Houseplant_1: "models/kit/interior/Houseplant_1.glb",
  Egg_Fried: "models/kit/food/Egg_Fried.glb",
} as const;

const _signCache = new Map<string, THREE.CanvasTexture>();
function makeBannerTex(title: string, subtitle: string, bg: string, border: string, fg = "#e2e8f0"): THREE.CanvasTexture {
  const k = `${title}|${subtitle}|${bg}|${border}|${fg}`;
  const hit = _signCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 1536;
  cv.height = 512;
  const c = cv.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 1536, 512);
  c.strokeStyle = border;
  c.lineWidth = 28;
  c.strokeRect(20, 20, 1496, 472);
  c.fillStyle = fg;
  c.font = "900 116px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(title, 768, subtitle ? 188 : 256, 1400);
  if (subtitle) {
    c.fillStyle = border;
    c.font = "800 68px Inter, sans-serif";
    c.fillText(subtitle, 768, 356, 1400);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _signCache.set(k, tex);
  return tex;
}

/* ------------------------------------------------------------------ 1. Ekor Api 3/6/9 Roket + Asap Radial */
export const RocketFlamePlume: React.FC<{
  position: Vec3;
  activeCount?: 0 | 3 | 6 | 9;
  power?: number; // 0..1.4
  time: number;
  smokeCount?: number;
}> = ({ position, activeCount = 9, power = 1, time, smokeCount = 12 }) => {
  const puffTex = useMemo(() => getSoftPuffTex(), []);
  const mCore = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#fffbe6").multiplyScalar(1.8),
        transparent: true,
        opacity: 0.96,
        toneMapped: false,
      }),
    [],
  );
  const mOuter = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#fb923c").multiplyScalar(1.45),
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  if (activeCount === 0 || power <= 0.05) return null;

  // Posisi 9 nozel sesuai sonic_wind_sled.glb (chasis y=0.34 + rocket_bank y=0.34 = 0.68, x=-1.75)
  const slots: [number, number][] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      slots.push([(r - 1) * 0.20, (c - 1) * 0.22]);
    }
  }
  const activeSlots = activeCount === 3 ? [slots[3], slots[4], slots[5]] : activeCount === 6 ? slots.slice(0, 6) : slots;
  const len = (1.1 + 1.85 * power) * (0.92 + 0.14 * Math.sin(time * 42));

  return (
    <group position={position}>
      {activeSlots.map(([ry, rz], i) => {
        const flicker = 0.88 + 0.22 * Math.sin(time * 55 + i * 1.9);
        const fLen = len * flicker;
        return (
          <group key={i} position={[0, ry, rz]}>
            <mesh position={[-fLen * 0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mOuter}>
              <coneGeometry args={[0.18 + 0.07 * power, fLen, 10]} />
            </mesh>
            <mesh position={[-fLen * 0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mCore}>
              <coneGeometry args={[0.10, fLen * 0.68, 8]} />
            </mesh>
          </group>
        );
      })}
      {/* Kepulan asap/api radial memanjang ke belakang (-X) */}
      {Array.from({ length: smokeCount }, (_, i) => {
        const u = (time * 2.2 + i / smokeCount) % 1;
        const x = -0.7 - u * (3.2 + power * 3.8);
        const y = Math.sin(i * 2.1 + time * 4) * 0.16 + u * 0.48;
        const z = Math.cos(i * 1.7 + time * 3) * (0.18 + u * 0.36);
        const sc = 0.55 + u * (1.45 + power * 0.4);
        const op = Math.sin(Math.min(1, u * 4) * (Math.PI / 2)) * (1 - u) * 0.58;
        return (
          <sprite key={i} position={[x, y, z]} scale={[sc, sc, 1]}>
            <spriteMaterial map={puffTex} color={u < 0.25 ? "#fed7aa" : "#e2e8f0"} transparent opacity={op} depthWrite={false} />
          </sprite>
        );
      })}
      <sprite position={[-0.25, 0, 0]} scale={[2.6 * power, 2.0 * power, 1]}>
        <spriteMaterial map={puffTex} color="#fde047" transparent opacity={0.62} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight position={[-0.8, 0.2, 0]} color="#fb923c" intensity={8.0 * power} distance={10} decay={1.8} />
    </group>
  );
};

/* ------------------------------------------------------------------ 2. Semburan Raksasa Rem Palung Air (s06_uji3) */
export const WaterBrakeSplash3D: React.FC<{
  position: Vec3;
  progress: number; // 0..1 intensitas semburan
  time: number;
}> = ({ position, progress, time }) => {
  const puffTex = useMemo(() => getSoftPuffTex(), []);
  const mDrop = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#bae6fd").multiplyScalar(1.35),
        transparent: true,
        opacity: 0.88,
        toneMapped: false,
      }),
    [],
  );
  const mSheet = useMemo(
    () =>
      pbrMat({
        color: "#38bdf8",
        rough: 0.12,
        transparent: true,
        opacity: 0.62,
        emissive: "#0284c7",
        ei: 0.55,
      }),
    [],
  );

  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.02) return null;

  return (
    <group position={position}>
      {/* 2 kipas dasar rendah di dasar palung agar pantulan air halus menyatu (tanpa poligon kerucut tajam) */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[-0.35, 0.42 * p, side * (0.42 + 0.35 * p)]}
          rotation={[side * (0.48 + 0.1 * Math.sin(time * 18)), 0, -0.35]}
          material={mSheet}
        >
          <cylinderGeometry args={[0.45 + 0.25 * p, 0.18, 0.82 * p, 14, 1, true]} />
        </mesh>
      ))}
      {/* 48 butiran air berhamburan tinggi */}
      {Array.from({ length: 48 }, (_, i) => {
        const u = (time * 2.6 + i / 48) % 1;
        const side = i % 2 === 0 ? 1 : -1;
        const spreadZ = side * (0.3 + u * (1.45 + (i % 4) * 0.26));
        const arcY = u * (3.1 - u * 1.95) * p;
        const backX = -0.20 - u * (2.7 + (i % 3) * 0.55);
        return (
          <mesh key={i} position={[backX, Math.max(0.08, arcY), spreadZ]} material={mDrop}>
            <sphereGeometry args={[0.055 * (1 - u * 0.35), 6, 5]} />
          </mesh>
        );
      })}
      {/* 28 lapis semburan kabut & buih putih-biru berlapis */}
      {Array.from({ length: 28 }, (_, i) => {
        const u = (time * 1.9 + i / 28) % 1;
        const side = i % 2 === 0 ? 1 : -1;
        const sc = (0.85 + u * 1.3) * p;
        const op = Math.sin(Math.min(1, u * 3.2) * (Math.PI / 2)) * (1 - u * 0.88) * 0.85;
        const tint = i % 3 === 0 ? "#38bdf8" : i % 3 === 1 ? "#7dd3fc" : "#f0f9ff";
        return (
          <sprite
            key={i}
            position={[-0.35 - u * (2.6 + (i % 3) * 0.4), 0.25 + u * 2.3, side * (0.32 + u * (1.1 + (i % 4) * 0.22))]}
            scale={[sc, sc, 1]}
          >
            <spriteMaterial map={puffTex} color={tint} transparent opacity={op} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 3. Cutaway X-Ray Sabuk 9-Tali (s03_boneka & s08_fisika) */
export const XRayHarnessCutaway: React.FC<{
  position: Vec3;
  opacity: number;
  time: number;
  scale?: number;
}> = ({ position, opacity, time, scale = 1 }) => {
  if (opacity <= 0.02) return null;
  const strapCurves: Vec3[][] = [
    [[-0.24, 0.62, 0.08], [-0.12, 0.38, 0.12], [-0.04, 0.16, 0.12]], // bahu kiri -> dada
    [[0.24, 0.62, 0.08], [0.12, 0.38, 0.12], [0.04, 0.16, 0.12]],    // bahu kanan -> dada
    [[-0.26, 0.40, 0.10], [0.0, 0.40, 0.14], [0.26, 0.40, 0.10]],    // sabuk dada lebar
    [[-0.28, 0.16, 0.10], [0.0, 0.16, 0.14], [0.28, 0.16, 0.10]],    // sabuk pinggul lebar
    [[-0.22, 0.60, 0.06], [-0.24, 0.36, 0.08], [-0.22, 0.16, 0.08]], // sisi kiri
    [[0.22, 0.60, 0.06], [0.24, 0.36, 0.08], [0.22, 0.16, 0.08]],    // sisi kanan
  ];
  return (
    <group position={position} scale={scale}>
      <XRayCylinder position={[0, 0.38, 0]} radius={0.32} length={0.60} wireColor="#77D0D2" fillColor="#38bdf8" opacity={opacity * 0.78} showFill={false} rings={4} fadeBack />
      {strapCurves.map((pts, i) => (
        <XRayPipe key={i} points={pts} radius={0.024} color="#fef08a" opacity={opacity * 0.95} phase={time * 0.8 + i * 0.25} />
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ 4. Cutaway Macro Bilah Rem Air 3,5 Ton (s08_fisika) */
export const XRayWaterScoopMacro: React.FC<{
  position: Vec3;
  opacity: number;
  time: number;
}> = ({ position, opacity, time }) => {
  if (opacity <= 0.02) return null;
  const flowPaths: Vec3[][] = [
    [[1.35, 0.12, -0.18], [0.45, 0.16, -0.22], [-0.15, 0.52, -0.26], [-0.95, 1.05, -0.35]],
    [[1.35, 0.12, 0.18], [0.45, 0.16, 0.22], [-0.15, 0.52, 0.26], [-0.95, 1.05, 0.35]],
    [[1.25, 0.08, 0.0], [0.35, 0.12, 0.0], [-0.25, 0.40, 0.0], [-1.15, 0.85, 0.0]],
  ];
  return (
    <group position={position}>
      <XRayBox position={[0.1, 0.26, 0]} size={[2.2, 0.48, 0.96]} wireColor="#77D0D2" fillColor="#0ea5e9" opacity={opacity * 0.65} fillRatio={0.32} />
      <XRayBox position={[0.15, 0.12, 0.24]} size={[0.56, 0.26, 0.16]} wireColor="#facc15" fillColor="#fbbf24" opacity={opacity * 0.85} fillRatio={0.35} />
      <XRayBox position={[0.15, 0.12, -0.24]} size={[0.56, 0.26, 0.16]} wireColor="#facc15" fillColor="#fbbf24" opacity={opacity * 0.85} fillRatio={0.35} />
      {flowPaths.map((pts, i) => (
        <XRayPipe key={i} points={pts} radius={0.032} color="#bae6fd" opacity={opacity * 0.96} phase={time * 1.4 + i * 0.3} />
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ 5. Properti Tangan 2D->3D & Dekorasi Reaktif */
export const PapanTeks3D: React.FC<{
  position: Vec3;
  size?: [number, number];
  title: string;
  subtitle?: string;
  bg?: string;
  border?: string;
}> = ({ position, size = [2.6, 0.72], title, subtitle = "", bg = "#0f172a", border = "#38bdf8" }) => {
  const tex = useMemo(() => makeBannerTex(title, subtitle, bg, border), [title, subtitle, bg, border]);
  const mFrame = useMemo(() => pbrMat({ color: "#1e293b", rough: 0.35, metal: 0.45 }), []);
  return (
    <group position={position}>
      <mesh material={mFrame} castShadow>
        <boxGeometry args={[size[0] + 0.12, size[1] + 0.12, 0.07]} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
};

export const ClipboardProp: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const mBoard = useMemo(() => pbrMat({ color: "#92400e", rough: 0.55 }), []);
  const mPaper = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.78 }), []);
  const mClip = useMemo(() => pbrMat({ color: "#cbd5e1", rough: 0.2, metal: 0.9 }), []);
  return (
    <group scale={scale} rotation={[0.1, 0.1, -0.08]}>
      <mesh material={mBoard} castShadow>
        <boxGeometry args={[0.30, 0.40, 0.025]} />
      </mesh>
      <mesh position={[0, -0.01, 0.016]} material={mPaper}>
        <boxGeometry args={[0.25, 0.34, 0.01]} />
      </mesh>
      <mesh position={[0, 0.17, 0.024]} material={mClip}>
        <boxGeometry args={[0.12, 0.05, 0.02]} />
      </mesh>
    </group>
  );
};

export const WrenchProp: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const mSteel = useMemo(() => pbrMat({ color: "#cbd5e1", rough: 0.18, metal: 0.92 }), []);
  return (
    <group scale={scale} rotation={[0, 0, 0.55]}>
      <mesh position={[0, 0.18, 0]} material={mSteel} castShadow>
        <boxGeometry args={[0.05, 0.42, 0.025]} />
      </mesh>
      <mesh position={[0, 0.39, 0]} material={mSteel}>
        <boxGeometry args={[0.13, 0.09, 0.03]} />
      </mesh>
    </group>
  );
};

export const SignalFlagProp: React.FC<{ scale?: number; color?: string }> = ({ scale = 1, color = "#ef4444" }) => {
  const mStick = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.45 }), []);
  const mCloth = useMemo(() => pbrMat({ color, rough: 0.6 }), [color]);
  return (
    <group scale={scale}>
      <mesh position={[0, 0.24, 0]} material={mStick} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.56, 8]} />
      </mesh>
      <mesh position={[0.18, 0.38, 0]} material={mCloth} castShadow>
        <boxGeometry args={[0.36, 0.24, 0.015]} />
      </mesh>
    </group>
  );
};

export const FlyingHatProp: React.FC<{ position: Vec3; rot: Vec3 }> = ({ position, rot }) => {
  const mHat = useMemo(() => pbrMat({ color: "#78350f", rough: 0.65 }), []);
  return (
    <group position={position} rotation={rot}>
      <mesh material={mHat} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.14, 14]} />
      </mesh>
      <mesh position={[0, -0.06, 0]} material={mHat} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.03, 16]} />
      </mesh>
    </group>
  );
};

export const HelmetProp: React.FC<{ position: Vec3; cracked?: boolean; rot?: Vec3 }> = ({
  position,
  cracked = false,
  rot = [0, 0, 0],
}) => {
  const mCrack = useMemo(() => pbrMat({ color: "#ef4444", rough: 0.25, emissive: "#dc2626", ei: 0.9 }), []);
  return (
    <group position={position} rotation={rot}>
      <KitAsset name="bk_helmet" position={[0, -0.19, 0]} rotation={[0, -1.05, 0]} scale={1.12} />
      {cracked && (
        <>
          <mesh position={[0.12, 0.05, 0.19]} rotation={[0.25, 0.42, -0.55]} material={mCrack}>
            <boxGeometry args={[0.18, 0.024, 0.032]} />
          </mesh>
          <mesh position={[0.09, -0.01, 0.20]} rotation={[0.15, 0.35, 0.48]} material={mCrack}>
            <boxGeometry args={[0.12, 0.020, 0.028]} />
          </mesh>
        </>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ 6. Tiga Sabuk Pengaman Merah Mengunci (s10 NormalCar1 Callback) */
export const ThreeSeatbeltOverlay: React.FC<{
  position: Vec3;
  progress: number;
}> = ({ position, progress }) => {
  const mBelt = useMemo(() => pbrMat({ color: "#ef4444", rough: 0.32, metal: 0.12 }), []);
  const mLatch = useMemo(() => pbrMat({ color: "#facc15", rough: 0.2, metal: 0.88 }), []);
  const p = Math.max(0, Math.min(1, progress));
  const ease = p * p * (3 - 2 * p);
  const spread = (1 - ease) * 0.28;

  return (
    <group position={position}>
      {/* Tali bahu diagonal kiri -> kanan & kanan -> kiri */}
      <mesh position={[-spread * 0.4, 0.02, 0.02]} rotation={[0, 0, -0.78]} material={mBelt} castShadow>
        <boxGeometry args={[0.052, 0.40 * (0.2 + 0.8 * ease), 0.035]} />
      </mesh>
      <mesh position={[spread * 0.4, 0.02, 0.03]} rotation={[0, 0, 0.78]} material={mBelt} castShadow>
        <boxGeometry args={[0.052, 0.40 * (0.2 + 0.8 * ease), 0.035]} />
      </mesh>
      {/* Sabuk pinggang horizontal */}
      <mesh position={[0, -0.10, 0.04]} material={mBelt} castShadow>
        <boxGeometry args={[0.42 * (0.25 + 0.75 * ease), 0.065, 0.04]} />
      </mesh>
      {/* 3 gesper pengunci emas di titik bahu & pinggul */}
      {ease > 0.35 && (
        <>
          <mesh position={[-0.085, 0.01, 0.055]} material={mLatch}>
            <boxGeometry args={[0.068, 0.068, 0.04]} />
          </mesh>
          <mesh position={[0.085, 0.01, 0.06]} material={mLatch}>
            <boxGeometry args={[0.068, 0.068, 0.04]} />
          </mesh>
          <mesh position={[0.0, -0.10, 0.065]} material={mLatch}>
            <boxGeometry args={[0.082, 0.082, 0.045]} />
          </mesh>
        </>
      )}
    </group>
  );
};

