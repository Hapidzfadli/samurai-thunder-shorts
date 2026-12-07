/* ================================================================== */
/* Properti 3D PBR & Cutaway X-Ray untuk "DOKTER MINUM BAKTERI?"      */
/* Memakai pbrMat, XRayCylinder, XRayBox, XRayPipe & CanvasTexture    */
/* yang di-cache rapi demi kecepatan render GPU T4 Colab & swangle.   */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { XRayBox, XRayCylinder, XRayPipe, getSoftPuffTex, type Vec3 } from "../../engine";
import { pbrMat } from "../../style";

/* ------------------------------------------------------------------ Cache CanvasTexture */
const _texCache = new Map<string, THREE.CanvasTexture>();

function makeSignTex(title: string, subtitle: string, bg: string, border: string, fg = "#f8fafc"): THREE.CanvasTexture {
  const k = `sign|${title}|${subtitle}|${bg}|${border}|${fg}`;
  const hit = _texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 768;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 768, 256);
  c.strokeStyle = border;
  c.lineWidth = 14;
  c.strokeRect(10, 10, 748, 236);
  c.fillStyle = fg;
  c.font = "900 62px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(title, 384, subtitle ? 98 : 128, 700);
  if (subtitle) {
    c.fillStyle = border;
    c.font = "800 36px Inter, sans-serif";
    c.fillText(subtitle, 384, 178, 700);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(k, tex);
  return tex;
}

function makeMonitorTex(positive: boolean, cured: boolean): THREE.CanvasTexture {
  const k = `mon|${positive ? 1 : 0}|${cured ? 1 : 0}`;
  const hit = _texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 384;
  const c = cv.getContext("2d")!;
  c.fillStyle = cured ? "#052e2b" : positive ? "#240a0f" : "#0b192e";
  c.fillRect(0, 0, 512, 384);
  c.strokeStyle = cured ? "#34d399" : positive ? "#fb7185" : "#38bdf8";
  c.lineWidth = 10;
  c.strokeRect(8, 8, 496, 368);

  // Tampilan mikroskop bundar
  c.save();
  c.beginPath();
  c.arc(256, 178, 118, 0, Math.PI * 2);
  c.fillStyle = cured ? "#0d4a44" : positive ? "#45131f" : "#102d4f";
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = cured ? "#6ee7b7" : positive ? "#fda4af" : "#7dd3fc";
  c.stroke();

  if (positive && !cured) {
    // Bakteri spiral H. pylori menyala di layar
    c.strokeStyle = "#bef264";
    c.lineWidth = 7;
    c.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      const a = i * 1.43;
      const r = 20 + (i % 4) * 20;
      const cx = 256 + Math.cos(a) * r;
      const cy = 178 + Math.sin(a * 1.3) * r * 0.8;
      c.beginPath();
      c.moveTo(cx - 18, cy - 6);
      c.bezierCurveTo(cx - 6, cy - 18, cx + 6, cy + 16, cx + 18, cy + 4);
      c.stroke();
    }
  } else if (cured) {
    c.strokeStyle = "#34d399";
    c.lineWidth = 16;
    c.beginPath();
    c.moveTo(205, 180);
    c.lineTo(242, 218);
    c.lineTo(312, 142);
    c.stroke();
  }
  c.restore();

  c.fillStyle = cured ? "#a7f3d0" : positive ? "#fecdd3" : "#bae6fd";
  c.font = "900 34px Inter, sans-serif";
  c.textAlign = "center";
  c.fillText(cured ? "BERSIH TOTAL ✓" : positive ? "H. PYLORI POSITIF!" : "KULTUR LAB 1984", 256, 338);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(k, tex);
  return tex;
}

function makeBannerClothTex(): THREE.CanvasTexture {
  const k = "nobel_seal";
  const hit = _texCache.get(k);
  if (hit) return hit;
  return makeSignTex("HADIAH NOBEL 2005", "BARRY MARSHALL & ROBIN WARREN", "#1e1b4b", "#facc15", "#fef08a");
}

/* ------------------------------------------------------------------ 1. Gelas Beaker Bakteri (Hook Frame 0!) */
export const BeakerBakteri: React.FC<{ scale?: number; tilt?: number; fillFrac?: number; time?: number }> = ({
  scale = 1,
  tilt = 0,
  fillFrac = 0.72,
  time = 0,
}) => {
  const mGlass = useMemo(() => pbrMat({ color: "#dbeafe", rough: 0.08, metal: 0.05, transparent: true, opacity: 0.42, envIntensity: 1.2 }), []);
  const mBroth = useMemo(() => pbrMat({ color: "#a3e635", rough: 0.18, metal: 0.0, emissive: "#65a30d", ei: 0.95 }), []);
  const mRim = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.15, metal: 0.1 }), []);
  const mBact = useMemo(() => pbrMat({ color: "#fef08a", rough: 0.3, emissive: "#bef264", ei: 1.4 }), []);
  const glowTex = useMemo(() => getSoftPuffTex(), []);

  return (
    <group scale={scale} rotation={[0, 0, tilt]}>
      {/* Kaldu kultur bakteri hijau menyala di dalam beaker */}
      <mesh position={[0, -0.02 + fillFrac * 0.07, 0]} material={mBroth}>
        <cylinderGeometry args={[0.072, 0.074, Math.max(0.04, 0.21 * fillFrac), 18]} />
      </mesh>
      {/* Tabung kaca beaker */}
      <mesh position={[0, 0.07, 0]} material={mGlass} castShadow>
        <cylinderGeometry args={[0.084, 0.084, 0.24, 22, 1, true]} />
      </mesh>
      <mesh position={[0, -0.048, 0]} material={mGlass}>
        <cylinderGeometry args={[0.084, 0.084, 0.012, 20]} />
      </mesh>
      <mesh position={[0, 0.19, 0]} rotation={[Math.PI / 2, 0, 0]} material={mRim}>
        <torusGeometry args={[0.084, 0.008, 8, 22]} />
      </mesh>
      {/* Bakteri melayang kecil di dalam kaldu */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = time * 2.2 + i * 1.25;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.036, 0.02 + ((i * 0.03 + time * 0.04) % 0.11), Math.sin(a) * 0.036]} rotation={[a, i, 0]} material={mBact}>
            <capsuleGeometry args={[0.008, 0.022, 4, 6]} />
          </mesh>
        );
      })}
      {/* Pendar halus cairan aktif */}
      <sprite position={[0, 0.06, 0.05]} scale={[0.36, 0.36, 1]}>
        <spriteMaterial map={glowTex} color="#bef264" transparent opacity={0.34} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
};

/* ------------------------------------------------------------------ 2. Cawan Petri & Kaldu */
export const CawanPetri: React.FC<{ position: Vec3; rotY?: number }> = ({ position, rotY = 0 }) => {
  const mDish = useMemo(() => pbrMat({ color: "#e2e8f0", rough: 0.14, metal: 0.05, transparent: true, opacity: 0.6 }), []);
  const mAgar = useMemo(() => pbrMat({ color: "#fde047", rough: 0.35, emissive: "#a3e635", ei: 0.35 }), []);
  const mDot = useMemo(() => pbrMat({ color: "#4d7c0f", rough: 0.4, emissive: "#84cc16", ei: 0.8 }), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.015, 0]} material={mDish} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.03, 20]} />
      </mesh>
      <mesh position={[0, 0.018, 0]} material={mAgar}>
        <cylinderGeometry args={[0.118, 0.118, 0.018, 20]} />
      </mesh>
      {[[-0.04, 0.02], [0.03, -0.03], [0.05, 0.04], [-0.02, -0.05], [0.0, 0.01]].map(([dx, dz], i) => (
        <mesh key={i} position={[dx, 0.028, dz]} material={mDot}>
          <sphereGeometry args={[0.014, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ 3. Botol Antasida (Running Gag & Callback!) */
export const BotolAntasida: React.FC<{ position?: Vec3; scale?: number; rot?: Vec3 }> = ({
  position = [0, 0, 0],
  scale = 1,
  rot = [0, 0, 0],
}) => {
  const mBody = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.25, metal: 0.05 }), []);
  const mBand = useMemo(() => pbrMat({ color: "#ef4444", rough: 0.32, metal: 0.05 }), []);
  const mCap = useMemo(() => pbrMat({ color: "#0284c7", rough: 0.28, metal: 0.08 }), []);
  return (
    <group position={position} rotation={rot} scale={scale}>
      <mesh position={[0, 0.11, 0]} material={mBody} castShadow>
        <cylinderGeometry args={[0.058, 0.062, 0.20, 18]} />
      </mesh>
      <mesh position={[0, 0.11, 0]} material={mBand}>
        <cylinderGeometry args={[0.061, 0.061, 0.08, 18]} />
      </mesh>
      <mesh position={[0, 0.23, 0]} material={mCap} castShadow>
        <cylinderGeometry args={[0.036, 0.040, 0.045, 16]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 4. Kapsul Antibiotik & Bismut */
export const KapsulAntibiotik: React.FC<{ position?: Vec3; scale?: number }> = ({ position = [0, 0, 0], scale = 1 }) => {
  const mBlue = useMemo(() => pbrMat({ color: "#0ea5e9", rough: 0.18, metal: 0.1, emissive: "#0284c7", ei: 0.5 }), []);
  const mWhite = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.2, metal: 0.05 }), []);
  return (
    <group position={position} rotation={[0, 0, 0.65]} scale={scale}>
      <mesh position={[0, 0.028, 0]} material={mBlue} castShadow>
        <cylinderGeometry args={[0.036, 0.036, 0.06, 14]} />
      </mesh>
      <mesh position={[0, 0.058, 0]} material={mBlue}>
        <sphereGeometry args={[0.036, 14, 10]} />
      </mesh>
      <mesh position={[0, -0.028, 0]} material={mWhite} castShadow>
        <cylinderGeometry args={[0.036, 0.036, 0.06, 14]} />
      </mesh>
      <mesh position={[0, -0.058, 0]} material={mWhite}>
        <sphereGeometry args={[0.036, 14, 10]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 5. Mikroskop & Monitor Lab PBR */
export const MikroskopDanMonitor: React.FC<{
  position: Vec3;
  positive: boolean;
  cured: boolean;
}> = ({ position, positive, cured }) => {
  const mMetal = useMemo(() => pbrMat({ color: "#334155", rough: 0.25, metal: 0.78, envIntensity: 0.9 }), []);
  const mChrome = useMemo(() => pbrMat({ color: "#e2e8f0", rough: 0.16, metal: 0.92, envIntensity: 1.05 }), []);
  const mCase = useMemo(() => pbrMat({ color: "#cbd5e1", rough: 0.42, metal: 0.2 }), []);
  const scrTex = useMemo(() => makeMonitorTex(positive, cured), [positive, cured]);

  return (
    <group position={position}>
      {/* Mikroskop */}
      <group position={[-0.36, 0, 0.1]}>
        <mesh position={[0, 0.025, 0]} material={mMetal} castShadow>
          <boxGeometry args={[0.20, 0.05, 0.26]} />
        </mesh>
        <mesh position={[0, 0.18, -0.06]} material={mMetal} castShadow>
          <boxGeometry args={[0.055, 0.28, 0.06]} />
        </mesh>
        <mesh position={[0, 0.14, 0.03]} material={mMetal}>
          <boxGeometry args={[0.16, 0.018, 0.16]} />
        </mesh>
        <mesh position={[0, 0.28, 0.04]} rotation={[0.45, 0, 0]} material={mChrome} castShadow>
          <cylinderGeometry args={[0.026, 0.032, 0.19, 14]} />
        </mesh>
      </group>
      {/* Monitor Biopsi */}
      <group position={[0.28, 0, -0.06]} rotation={[0, -0.18, 0]}>
        <mesh position={[0, 0.03, 0]} material={mCase} castShadow>
          <boxGeometry args={[0.32, 0.05, 0.22]} />
        </mesh>
        <mesh position={[0, 0.14, -0.02]} material={mMetal}>
          <cylinderGeometry args={[0.035, 0.045, 0.22, 12]} />
        </mesh>
        <mesh position={[0, 0.42, 0]} material={mCase} castShadow>
          <boxGeometry args={[0.84, 0.58, 0.08]} />
        </mesh>
        <mesh position={[0, 0.42, 0.044]}>
          <planeGeometry args={[0.76, 0.52]} />
          <meshBasicMaterial map={scrTex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ 6. Cutaway X-Ray Lambung (Lokal Fresnel) */
export const XRayLambung: React.FC<{
  position: Vec3;
  opacity: number;
  time: number;
  infection: number; // 0..1 koloni hijau jahat
  cleanse: number;   // 0..1 gelombang biru antibiotik
}> = ({ position, opacity, time, infection, cleanse }) => {
  const mAcid = useMemo(() => pbrMat({ color: "#facc15", rough: 0.2, emissive: "#eab308", ei: 0.7 }), []);
  const mClean = useMemo(() => pbrMat({ color: "#38bdf8", rough: 0.2, emissive: "#0ea5e9", ei: 0.9 }), []);
  const mColony = useMemo(() => pbrMat({ color: "#84cc16", rough: 0.25, emissive: "#65a30d", ei: 1.1 }), []);
  if (opacity <= 0.02) return null;

  const isClean = cleanse > 0.45;
  const fillCol = isClean ? "#38bdf8" : infection > 0.4 ? "#ef4444" : "#facc15";
  return (
    <group position={position}>
      {/* Selubung kaca Fresnel lambung + esofagus melengkung */}
      <XRayCylinder position={[0, 0, 0]} radius={0.44} length={1.08} wireColor="#77D0D2" fillColor={fillCol} opacity={opacity} showFill={false} rings={6} />
      <XRayPipe
        points={[
          [0, 0.85, 0],
          [-0.08, 0.58, 0],
          [0.02, 0.24, 0],
          [0.06, -0.18, 0],
        ]}
        radius={0.032}
        color={isClean ? "#7dd3fc" : "#fff2ba"}
        opacity={opacity}
        phase={time * 0.4}
      />
      {/* Asam lambung atau gelombang bersih di dasar lambung */}
      <mesh position={[0, -0.28, 0]} material={isClean ? mClean : mAcid}>
        <cylinderGeometry args={[0.37, 0.35, 0.36, 22]} />
      </mesh>
      {/* Koloni bakteri spiral yang menggerogoti dinding saat infection > 0 */}
      {infection > 0.05 &&
        !isClean &&
        Array.from({ length: Math.round(6 + infection * 10) }, (_, i) => {
          const a = time * 1.4 + i * 1.15;
          const r = 0.22 + (i % 3) * 0.07;
          const y = -0.35 + ((i * 0.14 + Math.sin(time * 2 + i) * 0.04) % 0.65);
          return (
            <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r * 0.6]} rotation={[a, i * 0.7, 0]} material={mColony}>
              <capsuleGeometry args={[0.032 * (0.7 + infection * 0.5), 0.09, 4, 8]} />
            </mesh>
          );
        })}
    </group>
  );
};

/* ------------------------------------------------------------------ 7. Payung Perisai Kimia (Analogi s07) */
export const PayungPerisai: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const mCanopy = useMemo(() => pbrMat({ color: "#facc15", rough: 0.28, metal: 0.1, emissive: "#eab308", ei: 0.25 }), []);
  const mEdge = useMemo(() => pbrMat({ color: "#0284c7", rough: 0.25, metal: 0.35 }), []);
  const mShaft = useMemo(() => pbrMat({ color: "#334155", rough: 0.2, metal: 0.85 }), []);
  return (
    <group scale={scale}>
      <mesh position={[0, 0.32, 0]} material={mShaft} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.74, 10]} />
      </mesh>
      <mesh position={[0, 0.56, 0]} material={mCanopy} castShadow>
        <coneGeometry args={[0.68, 0.24, 16]} />
      </mesh>
      <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={mEdge}>
        <torusGeometry args={[0.67, 0.022, 8, 24]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 8. Diorama Macro Selaput Lendir & Perisai Urease (s08_fisika) */
export const DioramaLendirMacro: React.FC<{ position: Vec3; time: number }> = ({ position, time }) => {
  const mCell = useMemo(() => pbrMat({ color: "#fb7185", rough: 0.48, metal: 0.05, emissive: "#be123c", ei: 0.12 }), []);
  const mNucl = useMemo(() => pbrMat({ color: "#9f1239", rough: 0.4, metal: 0.05 }), []);
  const mBact = useMemo(() => pbrMat({ color: "#a3e635", rough: 0.25, emissive: "#65a30d", ei: 0.85 }), []);
  const mShield = useMemo(() => pbrMat({ color: "#38bdf8", rough: 0.1, transparent: true, opacity: 0.28, emissive: "#0284c7", ei: 0.7 }), []);
  const mFlag = useMemo(() => pbrMat({ color: "#fef08a", rough: 0.3, emissive: "#eab308", ei: 0.9 }), []);

  return (
    <group position={position}>
      {/* Sel epitel lambung di bagian bawah */}
      {Array.from({ length: 12 }, (_, i) => {
        const ix = (i % 4 - 1.5) * 0.72;
        const iz = (Math.floor(i / 4) - 1) * 0.65;
        return (
          <group key={i} position={[ix, -0.45, iz]}>
            <mesh material={mCell} castShadow receiveShadow>
              <capsuleGeometry args={[0.31, 0.35, 6, 12]} />
            </mesh>
            <mesh position={[0, 0.05, 0.16]} material={mNucl}>
              <sphereGeometry args={[0.12, 10, 8]} />
            </mesh>
          </group>
        );
      })}
      {/* Lapisan lendir hologram pelindung */}
      <XRayBox position={[0, 0.25, 0]} size={[2.9, 0.82, 2.0]} fillColor="#fde68a" wireColor="#38bdf8" opacity={0.78} fillRatio={0.92} />

      {/* 7 Bakteri H. pylori lengkap dengan flagela berputar & perisai gelembung penetral asam */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = (i - 3) * 0.36;
        const z = ((i % 3) - 1) * 0.34;
        const y = 0.22 + Math.sin(time * 2.5 + i * 1.4) * 0.08;
        const spin = time * 5.0 + i;
        return (
          <group key={i} position={[x, y, z]} rotation={[0.25 * Math.sin(spin), spin * 0.3, 0.15]}>
            {/* Perisai kimia penetral asam (urease halo) */}
            <mesh material={mShield}>
              <sphereGeometry args={[0.22, 16, 12]} />
            </mesh>
            {/* Badan spiral bakteri */}
            <mesh rotation={[0, 0, Math.PI / 2]} material={mBact} castShadow>
              <capsuleGeometry args={[0.055, 0.18, 6, 10]} />
            </mesh>
            {/* Flagela berputar */}
            <mesh position={[-0.18, Math.sin(spin) * 0.03, 0]} rotation={[0, 0, Math.PI / 2 + Math.sin(spin) * 0.28]} material={mFlag}>
              <cylinderGeometry args={[0.009, 0.004, 0.16, 6]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 9. Medali Hadiah Nobel 2005 */
export const MedaliNobel: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const mGold = useMemo(() => pbrMat({ color: "#fbbf24", rough: 0.18, metal: 0.92, envIntensity: 1.15, emissive: "#d97706", ei: 0.35 }), []);
  const mRibbon = useMemo(() => pbrMat({ color: "#1d4ed8", rough: 0.65, metal: 0.05 }), []);
  return (
    <group scale={scale}>
      <mesh position={[0, 0.14, 0]} material={mRibbon}>
        <boxGeometry args={[0.06, 0.20, 0.015]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mGold} castShadow>
        <cylinderGeometry args={[0.105, 0.105, 0.022, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.012]} material={mGold}>
        <torusGeometry args={[0.088, 0.012, 8, 24]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 10. Kertas Riset Ditolak */
export const KertasRiset: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const mPaper = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.8 }), []);
  const mStamp = useMemo(() => pbrMat({ color: "#dc2626", rough: 0.4, emissive: "#b91c1c", ei: 0.4 }), []);
  return (
    <group scale={scale} rotation={[0.15, 0.2, -0.1]}>
      <mesh material={mPaper} castShadow>
        <boxGeometry args={[0.28, 0.36, 0.015]} />
      </mesh>
      <mesh position={[0, 0.02, 0.01]} rotation={[0, 0, -0.35]} material={mStamp}>
        <boxGeometry args={[0.20, 0.065, 0.008]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 11. Papan Tanda Lokasi 3D */
export const PapanTeks3D: React.FC<{
  position: Vec3;
  size?: [number, number];
  title: string;
  subtitle?: string;
  bg?: string;
  border?: string;
  goldStyle?: boolean;
}> = ({ position, size = [3.6, 1.0], title, subtitle = "", bg = "#0f172a", border = "#38bdf8", goldStyle = false }) => {
  const tex = useMemo(
    () => (goldStyle ? makeBannerClothTex() : makeSignTex(title, subtitle, bg, border)),
    [title, subtitle, bg, border, goldStyle],
  );
  const mFrame = useMemo(() => pbrMat({ color: goldStyle ? "#f59e0b" : "#1e293b", rough: 0.35, metal: goldStyle ? 0.85 : 0.4 }), [goldStyle]);
  return (
    <group position={position}>
      <mesh material={mFrame} castShadow>
        <boxGeometry args={[size[0] + 0.14, size[1] + 0.14, 0.08]} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};
