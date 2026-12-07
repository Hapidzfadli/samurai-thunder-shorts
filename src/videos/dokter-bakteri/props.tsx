/* ================================================================== */
/* Properti 3D PBR & Cutaway X-Ray untuk "DOKTER MINUM BAKTERI?"      */
/* Seluruh CanvasTexture di-cache di _texCache untuk performa T4 GPU. */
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
  c.font = "900 60px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(title, 384, subtitle ? 96 : 128, 700);
  if (subtitle) {
    c.fillStyle = border;
    c.font = "800 34px Inter, sans-serif";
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

  // Tampilan lingkaran mikroskop
  c.save();
  c.beginPath();
  c.arc(256, 172, 118, 0, Math.PI * 2);
  c.fillStyle = cured ? "#0d4a44" : positive ? "#581322" : "#102d4f";
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = cured ? "#6ee7b7" : positive ? "#fda4af" : "#7dd3fc";
  c.stroke();

  if (positive && !cured) {
    // Bercak radang + bakteri spiral H. pylori menyala jelas
    c.fillStyle = "rgba(239,68,68,0.35)";
    c.beginPath();
    c.arc(228, 160, 56, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(290, 198, 42, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#bef264";
    c.lineWidth = 8;
    c.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      const a = i * 1.38;
      const r = 18 + (i % 4) * 21;
      const cx = 256 + Math.cos(a) * r;
      const cy = 172 + Math.sin(a * 1.25) * r * 0.82;
      c.beginPath();
      c.moveTo(cx - 20, cy - 6);
      c.bezierCurveTo(cx - 7, cy - 20, cx + 7, cy + 18, cx + 20, cy + 5);
      c.stroke();
    }
  } else if (cured) {
    c.strokeStyle = "#34d399";
    c.lineWidth = 18;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(202, 174);
    c.lineTo(240, 214);
    c.lineTo(314, 134);
    c.stroke();
  }
  c.restore();

  c.fillStyle = cured ? "#a7f3d0" : positive ? "#fecdd3" : "#bae6fd";
  c.font = "900 36px Inter, sans-serif";
  c.textAlign = "center";
  c.fillText(cured ? "BERSIH TOTAL ✓" : positive ? "H. PYLORI POSITIF!" : "BIOPSI LAB 1984", 256, 336);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(k, tex);
  return tex;
}

function makeResearchPaperTex(rejected: boolean): THREE.CanvasTexture {
  const k = `paper|${rejected ? 1 : 0}`;
  const hit = _texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 640;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#f8fafc";
  c.fillRect(0, 0, 512, 640);
  c.strokeStyle = "#94a3b8";
  c.lineWidth = 10;
  c.strokeRect(12, 12, 488, 616);

  c.fillStyle = "#0f172a";
  c.font = "900 38px Inter, sans-serif";
  c.textAlign = "center";
  c.fillText("RISET BAKTERI MAAG", 256, 78);
  c.fillStyle = "#475569";
  c.font = "700 24px Inter, sans-serif";
  c.fillText("DR. BARRY MARSHALL · 1983", 256, 120);

  // Grafik batang mini & garis teks
  c.fillStyle = "#e2e8f0";
  c.fillRect(54, 155, 404, 150);
  const bars = [
    ["#38bdf8", 48],
    ["#a3e635", 112],
    ["#ef4444", 128],
    ["#fbbf24", 82],
  ] as const;
  bars.forEach(([col, h], idx) => {
    c.fillStyle = col;
    c.fillRect(92 + idx * 88, 290 - h, 52, h);
  });
  c.fillStyle = "#94a3b8";
  for (let i = 0; i < 6; i++) {
    c.fillRect(54, 340 + i * 42, i === 5 ? 250 : 404, 18);
  }

  if (rejected) {
    c.save();
    c.translate(256, 340);
    c.rotate(-0.34);
    c.fillStyle = "rgba(255,255,255,0.92)";
    c.fillRect(-205, -58, 410, 116);
    c.strokeStyle = "#dc2626";
    c.lineWidth = 14;
    c.strokeRect(-205, -58, 410, 116);
    c.fillStyle = "#dc2626";
    c.font = "900 72px Inter, Arial Black, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("DITOLAK ✕", 0, 4);
    c.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(k, tex);
  return tex;
}

function makeAntacidLabelTex(): THREE.CanvasTexture {
  const k = "antacid_lbl";
  const hit = _texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#dc2626";
  c.fillRect(0, 0, 512, 256);
  c.fillStyle = "#ffffff";
  c.fillRect(16, 18, 480, 220);
  c.fillStyle = "#b91c1c";
  c.fillRect(28, 30, 456, 110);
  c.fillStyle = "#ffffff";
  c.font = "900 74px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("ANTASIDA", 256, 86);
  c.fillStyle = "#0f172a";
  c.font = "900 38px Inter, sans-serif";
  c.fillText("OBAT MAAG · PEREDA ASAM", 256, 192);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(k, tex);
  return tex;
}

function makeBatteryTex(): THREE.CanvasTexture {
  const k = "battery_lbl";
  const hit = _texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 384;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#0f172a";
  c.fillRect(0, 0, 512, 384);
  c.fillStyle = "#facc15";
  c.fillRect(20, 20, 472, 344);
  c.fillStyle = "#111827";
  c.fillRect(36, 36, 440, 312);

  // Ikon petir kuning besar
  c.fillStyle = "#facc15";
  c.beginPath();
  c.moveTo(276, 56);
  c.lineTo(222, 134);
  c.lineTo(260, 134);
  c.lineTo(234, 198);
  c.lineTo(302, 114);
  c.lineTo(262, 114);
  c.closePath();
  c.fill();

  c.fillStyle = "#fef08a";
  c.font = "900 66px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.fillText("ASAM AKI", 256, 256);
  c.fillStyle = "#ef4444";
  c.font = "900 54px Inter, Arial Black, sans-serif";
  c.fillText("pH 1.5 · H₂SO₄", 256, 322);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(k, tex);
  return tex;
}

function makeWifePhotoTex(): THREE.CanvasTexture {
  const k = "wife_photo";
  const hit = _texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 384;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#fef3c7";
  c.fillRect(0, 0, 512, 384);
  c.strokeStyle = "#b45309";
  c.lineWidth = 18;
  c.strokeRect(9, 9, 494, 366);

  // Potret kartun Barry & istrinya + ikon hati
  const drawMini = (x: number, hair: string, shirt: string, bun: boolean) => {
    c.fillStyle = shirt;
    c.beginPath();
    c.ellipse(x, 272, 66, 78, 0, Math.PI, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#22160f";
    c.lineWidth = 9;
    c.stroke();

    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(x, 165, 58, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Rambut
    c.fillStyle = hair;
    c.beginPath();
    c.arc(x, 148, 60, Math.PI, Math.PI * 2);
    c.fill();
    if (bun) {
      c.beginPath();
      c.arc(x, 82, 26, 0, Math.PI * 2);
      c.fill();
    }
    // Mata + senyum
    c.fillStyle = "#22160f";
    c.beginPath();
    c.arc(x - 18, 168, 7, 0, Math.PI * 2);
    c.arc(x + 18, 168, 7, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(x, 186, 18, 0.2, Math.PI - 0.2);
    c.stroke();
  };
  drawMini(176, "#4a3220", "#f8fafc", false);
  drawMini(336, "#2e1f17", "#ec4899", true);

  // Hati di tengah + label jelas
  c.fillStyle = "#ef4444";
  c.beginPath();
  c.arc(244, 114, 18, 0, Math.PI * 2);
  c.arc(268, 114, 18, 0, Math.PI * 2);
  c.moveTo(227, 120);
  c.lineTo(256, 154);
  c.lineTo(285, 120);
  c.fill();

  c.fillStyle = "#dc2626";
  c.fillRect(36, 286, 440, 74);
  c.fillStyle = "#ffffff";
  c.font = "900 36px Inter, sans-serif";
  c.textAlign = "center";
  c.fillText("ISTRI · TIDAK TAHU!", 256, 336);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(k, tex);
  return tex;
}

function makeCarpetLabelTex(): THREE.CanvasTexture {
  const k = "carpet_lbl";
  const hit = _texCache.get(k);
  if (hit) return hit;
  return makeSignTex("KARPET LENDIR", "PERLINDUNGAN MUKUS", "#78350f", "#fde68a", "#fef3c7");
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
  const mGlass = useMemo(() => pbrMat({ color: "#dbeafe", rough: 0.08, metal: 0.05, transparent: true, opacity: 0.44, envIntensity: 1.2 }), []);
  const mBroth = useMemo(() => pbrMat({ color: "#a3e635", rough: 0.18, metal: 0.0, emissive: "#65a30d", ei: 1.05 }), []);
  const mRim = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.15, metal: 0.1 }), []);
  const mBact = useMemo(() => pbrMat({ color: "#fef08a", rough: 0.3, emissive: "#bef264", ei: 1.5 }), []);
  const glowTex = useMemo(() => getSoftPuffTex(), []);

  return (
    <group scale={scale} rotation={[0, 0, tilt]}>
      <mesh position={[0, -0.02 + fillFrac * 0.07, 0]} material={mBroth}>
        <cylinderGeometry args={[0.072, 0.074, Math.max(0.03, 0.21 * fillFrac), 18]} />
      </mesh>
      <mesh position={[0, 0.07, 0]} material={mGlass} castShadow>
        <cylinderGeometry args={[0.084, 0.084, 0.24, 22, 1, true]} />
      </mesh>
      <mesh position={[0, -0.048, 0]} material={mGlass}>
        <cylinderGeometry args={[0.084, 0.084, 0.012, 20]} />
      </mesh>
      <mesh position={[0, 0.19, 0]} rotation={[Math.PI / 2, 0, 0]} material={mRim}>
        <torusGeometry args={[0.084, 0.008, 8, 22]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = time * 2.2 + i * 1.25;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.036, 0.02 + ((i * 0.03 + time * 0.04) % 0.11), Math.sin(a) * 0.036]} rotation={[a, i, 0]} material={mBact}>
            <capsuleGeometry args={[0.009, 0.024, 4, 6]} />
          </mesh>
        );
      })}
      <sprite position={[0, 0.06, 0.05]} scale={[0.38, 0.38, 1]}>
        <spriteMaterial map={glowTex} color="#bef264" transparent opacity={0.36} depthWrite={false} blending={THREE.AdditiveBlending} />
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

/* ------------------------------------------------------------------ 3. Botol Antasida Berlabel Jelas ("ANTASIDA") */
export const BotolAntasida: React.FC<{ position?: Vec3; scale?: number; rot?: Vec3 }> = ({
  position = [0, 0, 0],
  scale = 1,
  rot = [0, 0, 0],
}) => {
  const mBody = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.25, metal: 0.05 }), []);
  const mBand = useMemo(() => pbrMat({ color: "#dc2626", rough: 0.32, metal: 0.05 }), []);
  const mCap = useMemo(() => pbrMat({ color: "#0284c7", rough: 0.24, metal: 0.1 }), []);
  const lblTex = useMemo(() => makeAntacidLabelTex(), []);
  return (
    <group position={position} rotation={rot} scale={scale}>
      <mesh position={[0, 0.12, 0]} material={mBody} castShadow>
        <cylinderGeometry args={[0.064, 0.068, 0.23, 18]} />
      </mesh>
      <mesh position={[0, 0.12, 0]} material={mBand}>
        <cylinderGeometry args={[0.067, 0.067, 0.11, 18]} />
      </mesh>
      {/* Plakat label depan agar tulisan "ANTASIDA" terbaca jelas di kamera */}
      <mesh position={[0, 0.12, 0.068]}>
        <planeGeometry args={[0.118, 0.095]} />
        <meshBasicMaterial map={lblTex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.255, 0]} material={mCap} castShadow>
        <cylinderGeometry args={[0.038, 0.044, 0.052, 16]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 4. Kapsul Antibiotik & Bismut */
export const KapsulAntibiotik: React.FC<{ position?: Vec3; scale?: number; rot?: Vec3 }> = ({
  position = [0, 0, 0],
  scale = 1,
  rot = [0, 0, 0.65],
}) => {
  const mBlue = useMemo(() => pbrMat({ color: "#0ea5e9", rough: 0.18, metal: 0.1, emissive: "#0284c7", ei: 0.55 }), []);
  const mWhite = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.2, metal: 0.05 }), []);
  return (
    <group position={position} rotation={rot} scale={scale}>
      <mesh position={[0, 0.028, 0]} material={mBlue} castShadow>
        <cylinderGeometry args={[0.038, 0.038, 0.062, 14]} />
      </mesh>
      <mesh position={[0, 0.059, 0]} material={mBlue}>
        <sphereGeometry args={[0.038, 14, 10]} />
      </mesh>
      <mesh position={[0, -0.028, 0]} material={mWhite} castShadow>
        <cylinderGeometry args={[0.038, 0.038, 0.062, 14]} />
      </mesh>
      <mesh position={[0, -0.059, 0]} material={mWhite}>
        <sphereGeometry args={[0.038, 14, 10]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 5. Mikroskop & Monitor Lab PBR */
export const MikroskopDanMonitor: React.FC<{
  position: Vec3;
  positive: boolean;
  cured: boolean;
  monScale?: number;
}> = ({ position, positive, cured, monScale = 1 }) => {
  const mMetal = useMemo(() => pbrMat({ color: "#334155", rough: 0.25, metal: 0.78, envIntensity: 0.9 }), []);
  const mChrome = useMemo(() => pbrMat({ color: "#e2e8f0", rough: 0.16, metal: 0.92, envIntensity: 1.05 }), []);
  const mCase = useMemo(() => pbrMat({ color: "#cbd5e1", rough: 0.42, metal: 0.2 }), []);
  const mGlowSlide = useMemo(() => pbrMat({ color: "#bef264", rough: 0.2, emissive: "#84cc16", ei: positive && !cured ? 1.4 : 0.2 }), [positive, cured]);
  const scrTex = useMemo(() => makeMonitorTex(positive, cured), [positive, cured]);

  return (
    <group position={position}>
      {/* Mikroskop dipertegas agar tampak jelas saat close-up */}
      <group position={[-0.42, 0, 0.14]} scale={1.32}>
        <mesh position={[0, 0.025, 0]} material={mMetal} castShadow>
          <boxGeometry args={[0.22, 0.05, 0.28]} />
        </mesh>
        <mesh position={[0, 0.19, -0.07]} material={mMetal} castShadow>
          <boxGeometry args={[0.06, 0.30, 0.065]} />
        </mesh>
        <mesh position={[0, 0.15, 0.04]} material={mMetal}>
          <boxGeometry args={[0.18, 0.02, 0.18]} />
        </mesh>
        <mesh position={[0, 0.165, 0.04]} material={mGlowSlide}>
          <boxGeometry args={[0.09, 0.01, 0.04]} />
        </mesh>
        <mesh position={[0, 0.30, 0.05]} rotation={[0.42, 0, 0]} material={mChrome} castShadow>
          <cylinderGeometry args={[0.028, 0.036, 0.22, 16]} />
        </mesh>
      </group>
      {/* Monitor Biopsi besar */}
      <group position={[0.24, 0, -0.06]} rotation={[0, -0.14, 0]} scale={monScale}>
        <mesh position={[0, 0.03, 0]} material={mCase} castShadow>
          <boxGeometry args={[0.34, 0.05, 0.24]} />
        </mesh>
        <mesh position={[0, 0.15, -0.02]} material={mMetal}>
          <cylinderGeometry args={[0.038, 0.048, 0.24, 12]} />
        </mesh>
        <mesh position={[0, 0.45, 0]} material={mCase} castShadow>
          <boxGeometry args={[0.92, 0.64, 0.08]} />
        </mesh>
        <mesh position={[0, 0.45, 0.045]}>
          <planeGeometry args={[0.84, 0.58]} />
          <meshBasicMaterial map={scrTex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ 6. Cutaway X-Ray Lambung Organik Berbentuk Huruf J */
export type StomachMode = "acid_test" | "erode" | "cure";

export const XRayLambung: React.FC<{
  position: Vec3;
  scale?: number;
  opacity: number;
  time: number;
  infection: number;
  cleanse: number;
  mode?: StomachMode;
}> = ({ position, scale = 1, opacity, time, infection, cleanse, mode = "erode" }) => {
  const isClean = cleanse > 0.45;
  const isInflamed = !isClean && infection > 0.35;

  const mWallOut = useMemo(
    () =>
      pbrMat({
        color: isClean ? "#38bdf8" : isInflamed ? "#ef4444" : "#fb7185",
        rough: 0.24,
        metal: 0.05,
        transparent: true,
        opacity: 0.34,
        emissive: isClean ? "#0284c7" : isInflamed ? "#b91c1c" : "#be123c",
        ei: 0.38,
      }),
    [isClean, isInflamed],
  );
  const mMucosaRing = useMemo(
    () =>
      pbrMat({
        color: isClean ? "#7dd3fc" : isInflamed ? "#f87171" : "#fda4af",
        rough: 0.35,
        emissive: isClean ? "#0ea5e9" : isInflamed ? "#dc2626" : "#e11d48",
        ei: 0.32,
      }),
    [isClean, isInflamed],
  );
  const mAcid = useMemo(() => pbrMat({ color: "#facc15", rough: 0.16, emissive: "#eab308", ei: 0.85, transparent: true, opacity: 0.82 }), []);
  const mClean = useMemo(() => pbrMat({ color: "#38bdf8", rough: 0.16, emissive: "#0ea5e9", ei: 0.95, transparent: true, opacity: 0.84 }), []);
  const mColony = useMemo(() => pbrMat({ color: "#a3e635", rough: 0.24, emissive: "#65a30d", ei: 1.25 }), []);
  const mBubble = useMemo(() => pbrMat({ color: "#fef08a", rough: 0.1, emissive: "#fde047", ei: 1.1 }), []);
  const mUlcer = useMemo(() => pbrMat({ color: "#991b1b", rough: 0.45, emissive: "#ef4444", ei: 0.9 }), []);

  if (opacity <= 0.02) return null;
  const fillCol = isClean ? "#38bdf8" : isInflamed ? "#ef4444" : "#facc15";
  const bactCount = isClean ? 0 : mode === "acid_test" ? 4 : Math.round(6 + infection * 10);

  return (
    <group position={position} scale={scale}>
      {/* Esofagus masuk dari kiri-atas menuju kantung lambung berbentuk J */}
      <XRayPipe
        points={[
          [-0.14, 0.92, 0.0],
          [-0.18, 0.56, 0.02],
          [-0.10, 0.26, 0.02],
        ]}
        radius={0.044}
        color={isClean ? "#7dd3fc" : "#fff2ba"}
        opacity={opacity}
        phase={time * 0.45}
      />
      {/* Saluran keluar pylorus ke kanan */}
      <XRayPipe
        points={[
          [0.24, -0.34, 0.0],
          [0.44, -0.26, 0.02],
          [0.54, -0.10, 0.0],
        ]}
        radius={0.038}
        color="#77D0D2"
        opacity={opacity * 0.85}
        phase={time * 0.35}
      />

      {/* Kantung Lambung Organik (Fundus atas + Korpus miring + Antrum bawah) */}
      <group rotation={[0, 0, 0.22]}>
        <mesh position={[-0.12, 0.22, 0]} material={mWallOut}>
          <sphereGeometry args={[0.38, 20, 16]} />
        </mesh>
        <mesh position={[0.02, -0.06, 0]} rotation={[0, 0, -0.35]} material={mWallOut}>
          <capsuleGeometry args={[0.34, 0.48, 8, 18]} />
        </mesh>
        <mesh position={[0.16, -0.34, 0]} material={mWallOut}>
          <sphereGeometry args={[0.32, 20, 16]} />
        </mesh>

        {/* Kontur lipatan lambung (rugae) di sisi dalam */}
        {[-0.22, -0.02, 0.16].map((yy, k) => (
          <mesh key={k} position={[k * 0.06 - 0.05, yy, -0.18]} rotation={[0.15, 0, -0.25]} material={mMucosaRing}>
            <torusGeometry args={[0.24 - k * 0.02, 0.025, 8, 20, Math.PI]} />
          </mesh>
        ))}

        {/* Cincin X-Ray Fresnel pemotong agar tetap berestetika cutaway */}
        <XRayCylinder position={[0.02, -0.05, 0]} radius={0.44} length={0.96} wireColor="#77D0D2" fillColor={fillCol} opacity={opacity * 0.72} showFill={false} rings={4} />
      </group>

      {/* Kolam cairan asam kuning mendidih (atau gelombang biru bersih saat sembuh) */}
      <mesh position={[0.06, -0.34, 0]} material={isClean ? mClean : mAcid}>
        <sphereGeometry args={[0.30, 18, 14]} />
      </mesh>
      <mesh position={[-0.08, -0.22, 0]} rotation={[0, 0, -0.3]} material={isClean ? mClean : mAcid}>
        <cylinderGeometry args={[0.25, 0.29, 0.24, 18]} />
      </mesh>

      {/* Gelembung asam mendidih */}
      {!isClean &&
        [0, 1, 2, 3, 4].map((i) => {
          const cycle = (time * 0.9 + i * 0.23) % 1;
          return (
            <mesh key={i} position={[-0.14 + i * 0.08, -0.40 + cycle * 0.32, 0.18]} material={mBubble}>
              <sphereGeometry args={[0.024 * (1 - cycle * 0.5), 8, 8]} />
            </mesh>
          );
        })}

      {/* Bercak luka radang pada dinding saat mode erode */}
      {mode === "erode" &&
        isInflamed &&
        [[-0.18, 0.05, 0.20], [0.10, -0.12, 0.22], [-0.04, 0.24, 0.18]].map(([ux, uy, uz], idx) => (
          <mesh key={idx} position={[ux, uy, uz]} material={mUlcer}>
            <sphereGeometry args={[0.055 + 0.015 * Math.sin(time * 4 + idx), 10, 8]} />
          </mesh>
        ))}

      {/* Bakteri: larut mengecil di acid_test, mengerubungi di erode, hilang saat cure */}
      {Array.from({ length: bactCount }, (_, i) => {
        if (mode === "acid_test") {
          const fall = (time * 0.75 + i * 0.25) % 1;
          const sc = Math.max(0.05, 1 - fall * 1.15);
          return (
            <mesh key={i} position={[-0.06 + (i - 1.5) * 0.08, 0.42 - fall * 0.75, 0.15]} scale={sc} rotation={[fall * 4, i, 0]} material={mColony}>
              <capsuleGeometry args={[0.034, 0.085, 4, 8]} />
            </mesh>
          );
        }
        const a = time * 1.6 + i * 1.15;
        const r = 0.18 + (i % 3) * 0.075;
        const y = -0.26 + ((i * 0.13 + Math.sin(time * 2.2 + i) * 0.05) % 0.58);
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r * 0.65]} rotation={[a, i * 0.7, 0]} material={mColony}>
            <capsuleGeometry args={[0.032 * (0.75 + infection * 0.45), 0.09, 4, 8]} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 7. Aki Asam 3D ("ASAM AKI · pH 1.5") */
export const AkiAsam3D: React.FC<{ position: Vec3; scale?: number; rotY?: number }> = ({
  position,
  scale = 1,
  rotY = 0.25,
}) => {
  const mCase = useMemo(() => pbrMat({ color: "#1e293b", rough: 0.42, metal: 0.18 }), []);
  const mLid = useMemo(() => pbrMat({ color: "#dc2626", rough: 0.34, metal: 0.08 }), []);
  const mLead = useMemo(() => pbrMat({ color: "#e2e8f0", rough: 0.2, metal: 0.9, envIntensity: 1.0 }), []);
  const tex = useMemo(() => makeBatteryTex(), []);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <mesh position={[0, 0.28, 0]} material={mCase} castShadow>
        <boxGeometry args={[0.66, 0.56, 0.44]} />
      </mesh>
      <mesh position={[0, 0.59, 0]} material={mLid} castShadow>
        <boxGeometry args={[0.68, 0.07, 0.46]} />
      </mesh>
      <mesh position={[-0.20, 0.66, 0.10]} material={mLead}>
        <cylinderGeometry args={[0.035, 0.04, 0.08, 12]} />
      </mesh>
      <mesh position={[0.20, 0.66, 0.10]} material={mLead}>
        <cylinderGeometry args={[0.035, 0.04, 0.08, 12]} />
      </mesh>
      <mesh position={[0, 0.28, 0.224]}>
        <planeGeometry args={[0.56, 0.42]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 8. Cabai Pedas 3D (Makanan Pedas s02_ditolak[1]) */
export const CabaiPedas: React.FC<{ position: Vec3; scale?: number; rot?: Vec3 }> = ({
  position,
  scale = 1,
  rot = [0, 0, 0],
}) => {
  const mRed = useMemo(() => pbrMat({ color: "#ef4444", rough: 0.2, metal: 0.05, emissive: "#b91c1c", ei: 0.35 }), []);
  const mStem = useMemo(() => pbrMat({ color: "#16a34a", rough: 0.4 }), []);
  return (
    <group position={position} rotation={rot} scale={scale}>
      <mesh position={[0, 0.06, 0]} rotation={[0, 0, -0.35]} material={mRed} castShadow>
        <capsuleGeometry args={[0.036, 0.12, 6, 10]} />
      </mesh>
      <mesh position={[0.06, 0.015, 0]} rotation={[0, 0, -0.85]} material={mRed}>
        <coneGeometry args={[0.032, 0.12, 10]} />
      </mesh>
      <mesh position={[-0.045, 0.145, 0]} rotation={[0, 0, 0.25]} material={mStem}>
        <cylinderGeometry args={[0.008, 0.012, 0.06, 8]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 9. Foto Istri & Memo Tanpa Izin (s01_minum[1]) */
export const FotoIstriDanMemo: React.FC<{ position: Vec3; scale?: number; rotY?: number }> = ({
  position,
  scale = 1,
  rotY = 0,
}) => {
  const mWood = useMemo(() => pbrMat({ color: "#92400e", rough: 0.5, metal: 0.05 }), []);
  const photoTex = useMemo(() => makeWifePhotoTex(), []);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <mesh position={[0, 0.24, 0]} material={mWood} castShadow>
        <boxGeometry args={[0.56, 0.44, 0.05]} />
      </mesh>
      <mesh position={[0, 0.24, 0.028]}>
        <planeGeometry args={[0.48, 0.36]} />
        <meshBasicMaterial map={photoTex} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 10. Payung Perisai Kimia (Analogi s07) */
export const PayungPerisai: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const mCanopy = useMemo(() => pbrMat({ color: "#facc15", rough: 0.28, metal: 0.1, emissive: "#eab308", ei: 0.28 }), []);
  const mEdge = useMemo(() => pbrMat({ color: "#0284c7", rough: 0.25, metal: 0.35 }), []);
  const mShaft = useMemo(() => pbrMat({ color: "#334155", rough: 0.2, metal: 0.85 }), []);
  return (
    <group scale={scale}>
      <mesh position={[0, 0.36, 0]} material={mShaft} castShadow>
        <cylinderGeometry args={[0.020, 0.020, 0.82, 10]} />
      </mesh>
      <mesh position={[0, 0.68, 0]} material={mCanopy} castShadow>
        <coneGeometry args={[0.76, 0.28, 18]} />
      </mesh>
      <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={mEdge}>
        <torusGeometry args={[0.75, 0.026, 8, 24]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 11. Hujan Asam Terang & Karpet Lendir di Lantai (s07_analogi) */
export const AcidRain3D: React.FC<{
  center: Vec3;
  spread?: Vec3;
  count?: number;
  time: number;
  shieldPos?: Vec3;
  shieldRadius?: number;
}> = ({ center, spread = [5.2, 4.2, 3.2], count = 90, time, shieldPos, shieldRadius = 0.85 }) => {
  const mDrop = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#d9f99d",
        transparent: true,
        opacity: 0.88,
        toneMapped: false,
      }),
    [],
  );
  const mSplash = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#7dd3fc",
        transparent: true,
        opacity: 0.72,
        toneMapped: false,
      }),
    [],
  );

  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const s1 = Math.sin(i * 78.233) * 43758.5453;
        const s2 = Math.sin(i * 45.164) * 19283.713;
        const s3 = Math.sin(i * 19.913) * 84912.31;
        const rx = (s1 - Math.floor(s1) - 0.5) * spread[0];
        const rz = (s2 - Math.floor(s2) - 0.5) * spread[2];
        const phase0 = s3 - Math.floor(s3);
        const dropFrac = (time * 1.45 + phase0) % 1;
        const x = center[0] + rx - dropFrac * 0.28;
        const z = center[2] + rz;
        let y = center[1] + spread[1] * (0.5 - dropFrac);

        // Jika di atas payung atau karpet pelindung, tetesan memercik berhenti di atap!
        let splashed = false;
        if (shieldPos) {
          const dx = x - shieldPos[0];
          const dz = z - shieldPos[2];
          if (Math.hypot(dx, dz) < shieldRadius && y <= shieldPos[1]) {
            y = shieldPos[1] + 0.04;
            splashed = true;
          }
        }
        return splashed ? (
          <mesh key={i} position={[x, y, z]} material={mSplash}>
            <sphereGeometry args={[0.045, 6, 6]} />
          </mesh>
        ) : (
          <mesh key={i} position={[x, y, z]} rotation={[0, 0, -0.08]} material={mDrop}>
            <capsuleGeometry args={[0.015, 0.24, 3, 5]} />
          </mesh>
        );
      })}
    </group>
  );
};

export const KarpetLendir3D: React.FC<{ position: Vec3; carpetMat: THREE.Material }> = ({ position, carpetMat }) => {
  const lblTex = useMemo(() => makeCarpetLabelTex(), []);
  return (
    <group position={position}>
      {/* Kaki / tepi gulungan karpet kanan-kiri menempel di lantai trotoar y=0 */}
      <mesh position={[-1.25, 0.70, 0]} castShadow receiveShadow material={carpetMat}>
        <boxGeometry args={[0.16, 1.40, 1.35]} />
      </mesh>
      <mesh position={[1.25, 0.70, 0]} castShadow receiveShadow material={carpetMat}>
        <boxGeometry args={[0.16, 1.40, 1.35]} />
      </mesh>
      {/* Atap karpet tebal membentang rapi di y=1.42 (kolong tinggi y=0..1.35 agar seluruh wajah tokoh terlihat mengintip!) */}
      <mesh position={[0, 1.42, 0]} castShadow receiveShadow material={carpetMat}>
        <boxGeometry args={[2.76, 0.14, 1.46]} />
      </mesh>
      {/* Label jelas "KARPET LENDIR" rata atas di atap karpet */}
      <mesh position={[0, 1.56, 0.74]}>
        <planeGeometry args={[1.40, 0.28]} />
        <meshBasicMaterial map={lblTex} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 12. Diorama Macro 2-Tahap: Netralkan Asam -> Sembunyi di Lendir */
export const DioramaLendirMacro: React.FC<{ position: Vec3; time: number; phase: number }> = ({ position, time, phase }) => {
  const mCell = useMemo(() => pbrMat({ color: "#fb7185", rough: 0.48, metal: 0.05, emissive: "#be123c", ei: 0.14 }), []);
  const mNucl = useMemo(() => pbrMat({ color: "#9f1239", rough: 0.4, metal: 0.05 }), []);
  const mBact = useMemo(() => pbrMat({ color: "#a3e635", rough: 0.25, emissive: "#65a30d", ei: 0.95 }), []);
  const mShield = useMemo(() => pbrMat({ color: "#38bdf8", rough: 0.1, transparent: true, opacity: 0.34, emissive: "#0284c7", ei: 0.85 }), []);
  const mFlag = useMemo(() => pbrMat({ color: "#fef08a", rough: 0.3, emissive: "#eab308", ei: 0.95 }), []);
  const mAcidDrop = useMemo(() => pbrMat({ color: "#facc15", rough: 0.15, emissive: "#f59e0b", ei: 1.35 }), []);
  const mNeut = useMemo(() => pbrMat({ color: "#bae6fd", rough: 0.1, emissive: "#7dd3fc", ei: 1.2, transparent: true, opacity: 0.78 }), []);

  // Tahap 1 (phase 0..0.48): bakteri di atas lendir (y=0.62) dengan perisai mengembang menetralkan asam.
  // Tahap 2 (phase 0.48..1.0): bakteri menyelam masuk ke BAWAH permukaan lapisan lendir (y=0.62 -> -0.08)
  const diveT = Math.max(0, Math.min(1, (phase - 0.46) / 0.38));
  const easeDive = diveT * diveT * (3 - 2 * diveT);
  const shieldPulse = phase < 0.48 ? 0.85 + Math.sin(phase * 14) * 0.25 : 0.72;

  return (
    <group position={position}>
      {/* Sel epitel lambung di dasar */}
      {Array.from({ length: 12 }, (_, i) => {
        const ix = (i % 4 - 1.5) * 0.72;
        const iz = (Math.floor(i / 4) - 1) * 0.65;
        return (
          <group key={i} position={[ix, -0.62, iz]}>
            <mesh material={mCell} castShadow receiveShadow>
              <capsuleGeometry args={[0.31, 0.35, 6, 12]} />
            </mesh>
            <mesh position={[0, 0.05, 0.16]} material={mNucl}>
              <sphereGeometry args={[0.12, 10, 8]} />
            </mesh>
          </group>
        );
      })}

      {/* Lapisan lendir hologram pelindung (y = -0.14..0.44) */}
      <XRayBox position={[0, 0.15, 0]} size={[3.0, 0.62, 2.0]} fillColor="#fde68a" wireColor="#38bdf8" opacity={0.78} fillRatio={0.94} />

      {/* Tetesan asam kuning turun dari atas -> dinetralkan perisai atau terblokir permukaan lendir */}
      {Array.from({ length: 10 }, (_, i) => {
        const ax = (i - 4.5) * 0.28;
        const az = ((i % 3) - 1) * 0.26;
        const fall = (time * 0.85 + i * 0.17) % 1;
        const hitY = phase < 0.48 ? 0.78 : 0.50;
        const ay = 1.65 - fall * (1.65 - hitY);
        const nearHit = fall > 0.75;
        return nearHit ? (
          <mesh key={i} position={[ax, hitY, az]} material={mNeut}>
            <sphereGeometry args={[0.085, 10, 8]} />
          </mesh>
        ) : (
          <mesh key={i} position={[ax, ay, az]} material={mAcidDrop}>
            <sphereGeometry args={[0.048, 8, 8]} />
          </mesh>
        );
      })}

      {/* 7 Bakteri H. pylori menyelam dari zona asam ke dalam lapisan lendir */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = (i - 3) * 0.36;
        const z = ((i % 3) - 1) * 0.34;
        const baseY = 0.62 * (1 - easeDive) - 0.08 * easeDive;
        const y = baseY + Math.sin(time * 2.8 + i * 1.4) * 0.04;
        const spin = time * 6.5 + i;
        const divePitch = easeDive > 0.05 && easeDive < 0.95 ? -0.95 : 0.15;
        return (
          <group key={i} position={[x, y, z]} rotation={[0.18 * Math.sin(spin), spin * 0.25, divePitch]}>
            <mesh scale={shieldPulse} material={mShield}>
              <sphereGeometry args={[0.21, 16, 12]} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} material={mBact} castShadow>
              <capsuleGeometry args={[0.058, 0.18, 6, 10]} />
            </mesh>
            <mesh position={[-0.18, Math.sin(spin) * 0.03, 0]} rotation={[0, 0, Math.PI / 2 + Math.sin(spin) * 0.32]} material={mFlag}>
              <cylinderGeometry args={[0.010, 0.004, 0.17, 6]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 13. Medali Hadiah Nobel 2005 */
export const MedaliNobel: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const mGold = useMemo(() => pbrMat({ color: "#fbbf24", rough: 0.16, metal: 0.92, envIntensity: 1.2, emissive: "#d97706", ei: 0.45 }), []);
  const mRibbon = useMemo(() => pbrMat({ color: "#1d4ed8", rough: 0.6, metal: 0.05 }), []);
  return (
    <group scale={scale}>
      <mesh position={[0, 0.17, 0]} material={mRibbon}>
        <boxGeometry args={[0.07, 0.22, 0.016]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mGold} castShadow>
        <cylinderGeometry args={[0.125, 0.125, 0.026, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.015]} material={mGold}>
        <torusGeometry args={[0.104, 0.014, 8, 24]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 14. Kertas Riset Berlabel + Stempel DITOLAK */
export const KertasRiset: React.FC<{ scale?: number; rejected?: boolean }> = ({ scale = 1, rejected = true }) => {
  const mPaper = useMemo(() => pbrMat({ color: "#f8fafc", rough: 0.78 }), []);
  const tex = useMemo(() => makeResearchPaperTex(rejected), [rejected]);
  return (
    <group scale={scale} rotation={[0.08, 0.12, -0.05]}>
      <mesh material={mPaper} castShadow>
        <boxGeometry args={[0.36, 0.45, 0.016]} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[0.34, 0.43]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ 15. Papan Tanda Lokasi / Peringatan 3D */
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

/* ------------------------------------------------------------------ 16. Efek Muntah Komik (s05_hari5[0] "sampai muntah!") */
export const VomitSplash3D: React.FC<{ origin: Vec3; progress: number; time: number }> = ({ origin, progress, time }) => {
  const mVomit = useMemo(() => pbrMat({ color: "#a3e635", rough: 0.25, emissive: "#65a30d", ei: 0.9 }), []);
  if (progress <= 0.02 || progress >= 0.98) return null;
  return (
    <group position={origin}>
      {Array.from({ length: 7 }, (_, i) => {
        const u = (progress * 1.6 + i * 0.13) % 1;
        const x = u * 0.26 + Math.sin(i * 2.1) * 0.03;
        const y = -u * u * 0.72 + Math.sin(time * 8 + i) * 0.015;
        const z = Math.cos(i * 1.7) * 0.04;
        const r = 0.036 * (1 - u * 0.45);
        return (
          <mesh key={i} position={[x, y, z]} material={mVomit}>
            <sphereGeometry args={[r, 8, 6]} />
          </mesh>
        );
      })}
    </group>
  );
};
