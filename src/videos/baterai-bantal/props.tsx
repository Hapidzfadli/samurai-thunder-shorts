/* ================================================================== */
/* Katalog Aset 3D PBR + Properti Gerak Detail Episode `baterai-bantal` */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { KitAsset, XRayBox, XRayPipe, getSoftPuffTex, type Vec3 } from "../../engine";
import { pbrMat } from "../../style";

export const BATERAI_ASSETS = {
  // 7 Rig Beranimasi Keyframe Blender 4.0.2 (60 fps)
  smartphone_swell_rig: "models/baterai_bantal/smartphone_swell_rig.glb",
  pillow_trap_rig: "models/baterai_bantal/pillow_trap_rig.glb",
  battery_cutaway_rig: "models/baterai_bantal/battery_cutaway_rig.glb",
  charger_spark_rig: "models/baterai_bantal/charger_spark_rig.glb",
  studio_snack_burner: "models/baterai_bantal/studio_snack_burner.glb",
  bms_gate_rig: "models/baterai_bantal/bms_gate_rig.glb",
  powerbank_puffy_rig: "models/baterai_bantal/powerbank_puffy_rig.glb",
  // Aset PBR Blendkit (kamar tidur modern, APAR merah, lab)
  bk_modern_bed: "models/blendkit/bk_modern_bed.glb",
  bk_nightstand: "models/blendkit/bk_nightstand.glb",
  bk_desk_lamp: "models/blendkit/bk_desk_lamp.glb",
  bk_fire_extinguisher: "models/blendkit/bk_fire_extinguisher.glb",
  bk_gaming_chair: "models/blendkit/bk_gaming_chair.glb",
  bk_pillow: "models/blendkit/bk_pillow.glb",
  bk_lab_flask: "models/blendkit/bk_lab_flask.glb",
  bk_microscope: "models/blendkit/bk_microscope.glb",
  // Pelengkap Ruangan Interior CC0
  Desk: "models/kit/interior/Desk.glb",
  Bookshelf: "models/kit/interior/Bookshelf.glb",
  Window_Large1: "models/kit/interior/Window_Large1.glb",
  Carpet_1: "models/kit/interior/Carpet_1.glb",
  Houseplant_1: "models/kit/interior/Houseplant_1.glb",
  Light_Ceiling1: "models/kit/interior/Light_Ceiling1.glb",
  Trashcan_Small1: "models/kit/interior/Trashcan_Small1.glb",
} as const;

/* ------------------------------------------------------------------ 1. Papan Teks 2x Tajam (1536x512, ACES) */
const _bannerCache = new Map<string, THREE.CanvasTexture>();
function getBannerTex(title: string, subtitle: string, bg: string, border: string, fg = "#e2e8f0"): THREE.CanvasTexture {
  const k = `${title}|${subtitle}|${bg}|${border}|${fg}`;
  const hit = _bannerCache.get(k);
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
  c.font = "900 112px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(title, 768, subtitle ? 186 : 256, 1400);
  if (subtitle) {
    c.fillStyle = border;
    c.font = "800 66px Inter, sans-serif";
    c.fillText(subtitle, 768, 356, 1400);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _bannerCache.set(k, tex);
  return tex;
}

export const PapanTeks3D: React.FC<{
  position: Vec3;
  rotation?: Vec3;
  size?: [number, number];
  title: string;
  subtitle?: string;
  bg?: string;
  border?: string;
  fg?: string;
}> = ({ position, rotation = [0, 0, 0], size = [2.6, 0.76], title, subtitle = "", bg = "#0f172a", border = "#38bdf8", fg = "#e2e8f0" }) => {
  const tex = useMemo(() => getBannerTex(title, subtitle, bg, border, fg), [title, subtitle, bg, border, fg]);
  const mFrame = useMemo(() => pbrMat({ color: "#1e293b", rough: 0.35, metal: 0.45 }), []);
  return (
    <group position={position} rotation={rotation}>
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

/* ------------------------------------------------------------------ 2. Panel Suhu Digital Dinamis */
const _gaugeCache = new Map<string, THREE.CanvasTexture>();
function getTempGaugeTex(tempC: number, label: string, accent: string): THREE.CanvasTexture {
  const k = `${tempC}|${label}|${accent}`;
  const hit = _gaugeCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 768;
  cv.height = 384;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#090f1d";
  c.fillRect(0, 0, 768, 384);
  c.strokeStyle = accent;
  c.lineWidth = 18;
  c.strokeRect(12, 12, 744, 360);
  c.fillStyle = accent;
  c.font = "900 164px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(`${tempC}°C`, 384, 152, 700);
  c.fillStyle = "#e2e8f0";
  c.font = "800 54px Inter, sans-serif";
  c.fillText(label, 384, 296, 700);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _gaugeCache.set(k, tex);
  return tex;
}

export const TempMonitor3D: React.FC<{
  position: Vec3;
  rotation?: Vec3;
  tempC: number;
  label: string;
  accent?: string;
  scale?: number;
}> = ({ position, rotation = [0, 0, 0], tempC, label, accent = "#fb923c", scale = 1 }) => {
  const tex = useMemo(() => getTempGaugeTex(tempC, label, accent), [tempC, label, accent]);
  const mFrame = useMemo(() => pbrMat({ color: "#1e293b", rough: 0.3, metal: 0.65 }), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={mFrame} castShadow>
        <boxGeometry args={[1.38, 0.72, 0.08]} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[1.28, 0.64]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 3. Kabel Charger Melengkung + Denyut Arus Listrik */
export const ChargingCable3D: React.FC<{
  points: Vec3[];
  time: number;
  hot?: number; // 0..1 (0 = dingin biru, 1 = merah menyala!)
  radius?: number;
}> = ({ points, time, hot = 0.7, radius = 0.010 }) => {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 36, radius, 8, false);
  }, [points, radius]);
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    [points],
  );
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const cableMat = useMemo(() => {
    const c = hot > 0.5 ? "#334155" : "#e2e8f0";
    const em = hot > 0.5 ? "#ea580c" : "#38bdf8";
    const ei = hot > 0.5 ? 0.15 + hot * 0.45 : 0.12;
    return pbrMat({ color: c, rough: 0.38, metal: 0.12, emissive: em, ei });
  }, [hot]);

  const pulseColor = hot > 0.5 ? "#fb923c" : "#7dd3fc";

  return (
    <group>
      <mesh geometry={geo} material={cableMat} castShadow />
      {Array.from({ length: 6 }, (_, i) => {
        const u = (time * (0.65 + hot * 0.6) + i / 6) % 1;
        const pt = curve.getPointAt(u);
        return (
          <sprite key={i} position={[pt.x, pt.y + 0.012, pt.z]} scale={[radius * 4.5, radius * 4.5, 1]} renderOrder={14}>
            <spriteMaterial map={glowTex} color={pulseColor} transparent opacity={0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 4. Properti Tangan 2D->3D untuk Bima */
export const ThermoGunProp: React.FC<{ scale?: number; laser?: boolean }> = ({ scale = 1, laser = true }) => {
  const mBody = useMemo(() => pbrMat({ color: "#facc15", rough: 0.35, metal: 0.15 }), []);
  const mGrip = useMemo(() => pbrMat({ color: "#0f172a", rough: 0.55 }), []);
  const mLaser = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ef4444", transparent: true, opacity: 0.72 }), []);
  return (
    <group scale={scale}>
      <mesh position={[0.04, 0.14, 0]} rotation={[0, 0, -0.22]} material={mGrip} castShadow>
        <boxGeometry args={[0.08, 0.24, 0.06]} />
      </mesh>
      <mesh position={[0.14, 0.24, 0]} material={mBody} castShadow>
        <boxGeometry args={[0.26, 0.12, 0.09]} />
      </mesh>
      {laser && (
        <mesh position={[0.56, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} material={mLaser}>
          <cylinderGeometry args={[0.009, 0.009, 0.62, 6]} />
        </mesh>
      )}
    </group>
  );
};

export const XRayTorchProp: React.FC<{ scale?: number; time?: number }> = ({ scale = 1, time = 0 }) => {
  const mTube = useMemo(() => pbrMat({ color: "#475569", rough: 0.25, metal: 0.85 }), []);
  const mTip = useMemo(() => pbrMat({ color: "#38bdf8", rough: 0.2, emissive: "#0ea5e9", ei: 1.5 }), []);
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const pulse = 0.85 + 0.15 * Math.sin(time * 8);
  return (
    <group scale={scale}>
      <mesh position={[0.12, 0.12, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]} material={mTube} castShadow>
        <cylinderGeometry args={[0.045, 0.052, 0.32, 12]} />
      </mesh>
      <mesh position={[0.29, 0.14, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]} material={mTip}>
        <cylinderGeometry args={[0.062, 0.045, 0.06, 12]} />
      </mesh>
      <sprite position={[0.36, 0.15, 0]} scale={[0.36 * pulse, 0.36 * pulse, 1]} renderOrder={15}>
        <spriteMaterial map={glowTex} color="#7dd3fc" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
};

export const AparCarryProp: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <group scale={scale} rotation={[0, -0.35, 0.18]}>
    <KitAsset name="bk_fire_extinguisher" position={[0, -0.22, 0]} scale={0.72} />
  </group>
);

/* ------------------------------------------------------------------ 5. Tudung Kaca O2 Internal + Kotak Daur Ulang */
export const GlassContainmentHood3D: React.FC<{
  position: Vec3;
  height?: number;
  radius?: number;
  opacity?: number;
}> = ({ position, height = 1.35, radius = 1.05, opacity = 0.34 }) => {
  const mRim = useMemo(() => pbrMat({ color: "#475569", rough: 0.28, metal: 0.82 }), []);
  return (
    <group position={position}>
      <mesh position={[0, height * 0.5, 0]} renderOrder={14}>
        <cylinderGeometry args={[radius, radius, height, 28, 1, true]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, height, 0]} material={mRim}>
        <cylinderGeometry args={[radius * 1.02, radius * 1.02, 0.06, 28]} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={mRim}>
        <torusGeometry args={[radius, 0.035, 10, 28]} />
      </mesh>
    </group>
  );
};

export const RecycleBox3D: React.FC<{ position: Vec3; open?: boolean; scale?: number }> = ({ position, open = true, scale = 0.62 }) => {
  const mGreen = useMemo(() => pbrMat({ color: "#15803d", rough: 0.45, metal: 0.12 }), []);
  const mSlot = useMemo(() => pbrMat({ color: "#052e16", rough: 0.7 }), []);
  const tex = useMemo(() => getBannerTex("DAUR ULANG BATERAI", "BUANG BATERAI KEMBUNG DI SINI", "#052e16", "#4ade80"), []);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.28, 0]} material={mGreen} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.54, 0.52]} />
      </mesh>
      <mesh position={[0, 0.56, open ? -0.18 : 0]} rotation={[open ? -0.75 : 0, 0, 0]} material={mGreen} castShadow>
        <boxGeometry args={[0.76, 0.06, 0.56]} />
      </mesh>
      <mesh position={[0, 0.555, 0.06]} material={mSlot}>
        <boxGeometry args={[0.42, 0.02, 0.14]} />
      </mesh>
      <mesh position={[0, 0.28, 0.268]}>
        <planeGeometry args={[0.62, 0.26]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 6. Hologram Cutaway X-Ray Overlay Sel Baterai */
export const BatteryXRayOverlay: React.FC<{
  position: Vec3;
  time: number;
  opacity?: number;
  shutdownMode?: boolean;
}> = ({ position, time, opacity = 0.85, shutdownMode = false }) => {
  const color = shutdownMode ? "#4ade80" : "#38bdf8";
  return (
    <group position={position}>
      <XRayBox position={[0, 0.56, 0.02]} size={[2.22, 1.24, 0.68]} wireColor={color} fillColor={shutdownMode ? "#22c55e" : "#facc15"} opacity={opacity * 0.42} fillRatio={0.14} />
      {!shutdownMode && (
        <>
          <XRayPipe
            points={[
              [-0.65, 0.78, 0.20],
              [-0.25, 0.82, 0.22],
              [0.25, 0.78, 0.22],
              [0.65, 0.74, 0.20],
            ]}
            radius={0.026}
            color="#fef08a"
            opacity={opacity * 0.92}
            phase={time * 1.8}
          />
          <XRayPipe
            points={[
              [-0.65, 0.34, 0.20],
              [-0.25, 0.38, 0.22],
              [0.25, 0.34, 0.22],
              [0.65, 0.30, 0.20],
            ]}
            radius={0.026}
            color="#38bdf8"
            opacity={opacity * 0.92}
            phase={time * 1.8 + 0.45}
          />
        </>
      )}
    </group>
  );
};
