/* ================================================================== */
/* Lokomotif Uap Hybrid PBR 3D (Kalibrasi Hex & Efek Segment-Zero):   */
/*  - Boiler biru #147C90-#20829E + bayangan biru dalam #17325D       */
/*  - Kuningan tabung #F2C272-#FACE70 (specular sempit, sisi amber)   */
/*  - Roda merah marun dingin #4E2439 + rim perak kebiruan #ADB3C7    */
/*  - Blur putar roda lembut tanpa cincin target putih                */
/*  - Pipa pasir melengkung organik 2 jalur mengikuti kontur boiler   */
/*  - Cutaway cyan LOKAL & BERGRADASI di bagian depan (#1E628D->#77D0D2) */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { HeadlightRig, XRayBox, XRayCylinder, XRayPipe, getSoftPuffTex } from "../../engine";
import type { Vec3 } from "../../engine";
import { pbrMat } from "../../style/retroMat";

/** Tekstur blur putar roda lembut (pusat gelap, goresan jari-jari samar, SATU rim luar perak kebiruan — tanpa cincin target!). */
const blurTexCache = new Map<string, THREE.CanvasTexture>();
const getWheelBlurTex = (hex: string): THREE.CanvasTexture => {
  if (blurTexCache.has(hex)) return blurTexCache.get(hex)!;
  const cv = document.createElement("canvas");
  cv.width = 128; cv.height = 128;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 128, 128);
  // Dasar marun/gelap semi-transparan di bagian dalam agar jari-jari asli masih samar terbaca
  const g = c.createRadialGradient(64, 64, 6, 64, 64, 58);
  g.addColorStop(0, "rgba(22, 10, 18, 0.72)");
  g.addColorStop(0.65, hex + "96");
  g.addColorStop(0.90, hex + "b5");
  g.addColorStop(1, "rgba(173, 179, 199, 0.0)");
  c.fillStyle = g;
  c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.fill();
  // Sapuan jari-jari berputar lembut (tanpa garis putih tajam berbentuk target!)
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    c.fillStyle = i % 2 === 0 ? "rgba(150, 118, 140, 0.16)" : "rgba(20, 8, 16, 0.24)";
    c.beginPath();
    c.moveTo(64, 64);
    c.arc(64, 64, 53, a0, a0 + 0.34);
    c.closePath();
    c.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  blurTexCache.set(hex, tex);
  return tex;
};

/** Roda lokomotif berjari-jari dengan rim perak kebiruan (#ADB3C7) + blur putar lembut. */
const LocoWheel: React.FC<{
  position: Vec3;
  radius: number;
  spin: number;
  rimColor: string;
  spokeColor: string;
  tireColor?: string;
  blurAmount?: number;
}> = ({ position, radius, spin, rimColor, spokeColor, tireColor = "#ADB3C7", blurAmount = 0 }) => {
  const mTire = useMemo(() => pbrMat({ color: tireColor, metal: 0.86, rough: 0.18, envIntensity: 0.92 }), [tireColor]);
  const mRim = useMemo(() => pbrMat({ color: rimColor, metal: 0.30, rough: 0.36, envIntensity: 0.42 }), [rimColor]);
  const mSpoke = useMemo(() => pbrMat({ color: spokeColor, metal: 0.32, rough: 0.40, envIntensity: 0.42 }), [spokeColor]);
  const mHub = useMemo(() => pbrMat({ color: "#8e96a8", metal: 0.78, rough: 0.26, envIntensity: 0.65 }), []);
  const blurTex = useMemo(() => getWheelBlurTex(rimColor), [rimColor]);

  return (
    <group position={position} rotation={[0, 0, -spin]}>
      {/* SATU rim luar perak kebiruan yang sangat jelas (#ADB3C7) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mTire} castShadow>
        <cylinderGeometry args={[radius, radius, 0.14, 32]} />
      </mesh>
      {/* Pelek warna marun/teal dingin */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mRim}>
        <cylinderGeometry args={[radius * 0.87, radius * 0.87, 0.155, 28]} />
      </mesh>
      {/* Rongga dalam gelap */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.77, radius * 0.77, 0.16, 22]} />
        <meshStandardMaterial color="#140d14" roughness={0.82} metalness={0.18} envMapIntensity={0.25} />
      </mesh>
      {/* 10 jari-jari ramping terbaca */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
        <mesh key={i} rotation={[0, 0, (i * Math.PI) / 10]} material={mSpoke}>
          <boxGeometry args={[radius * 1.62, 0.025, 0.164]} />
        </mesh>
      ))}
      {/* Poros baja */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mHub}>
        <cylinderGeometry args={[radius * 0.18, radius * 0.18, 0.19, 14]} />
      </mesh>
      {/* Blur putar lembut semi-transparan di dalam rim (jari-jari masih samar terbaca, nol cincin target!) */}
      {blurAmount > 0.1 && (
        <mesh position={[0, 0, 0.094]}>
          <circleGeometry args={[radius * 0.84, 28]} />
          <meshBasicMaterial map={blurTex} transparent opacity={0.68 * blurAmount} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

/** Kucing hitam mungil menyembul pas dari dalam bibir kubah pasir (tidak melayang!). */
export const BlackCat: React.FC<{ position: Vec3; pop: number; time: number }> = ({ position, pop, time }) => {
  if (pop <= 0.02) return null;
  const mFur = useMemo(() => pbrMat({ color: "#111216", rough: 0.88, metal: 0.02, envIntensity: 0.22 }), []);
  const mEye = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#c8ef54").multiplyScalar(1.5), toneMapped: false }), []);
  const mPupil = useMemo(() => new THREE.MeshBasicMaterial({ color: "#08090c" }), []);
  const mWhite = useMemo(() => pbrMat({ color: "#f4f2ee", rough: 0.78 }), []);
  const mPink = useMemo(() => pbrMat({ color: "#e88b98", rough: 0.6 }), []);
  const bob = Math.sin(time * 4.5) * 0.015;
  return (
    <group position={[position[0], position[1] + pop * 0.19 + bob, position[2]]} scale={0.82 + pop * 0.18}>
      <mesh material={mFur} castShadow>
        <sphereGeometry args={[0.22, 16, 12]} />
      </mesh>
      {/* Moncong putih kecil seperti kucing tuxedo referensi */}
      <mesh position={[0, -0.055, 0.165]} scale={[1.1, 0.75, 0.7]} material={mWhite}>
        <sphereGeometry args={[0.09, 12, 10]} />
      </mesh>
      <mesh position={[-0.125, 0.20, 0.02]} rotation={[0, 0, 0.26]} material={mFur}>
        <coneGeometry args={[0.075, 0.16, 4]} />
      </mesh>
      <mesh position={[0.125, 0.20, 0.02]} rotation={[0, 0, -0.26]} material={mFur}>
        <coneGeometry args={[0.075, 0.16, 4]} />
      </mesh>
      <mesh position={[-0.072, 0.04, 0.185]} material={mEye}>
        <sphereGeometry args={[0.042, 10, 8]} />
      </mesh>
      <mesh position={[0.072, 0.04, 0.185]} material={mEye}>
        <sphereGeometry args={[0.042, 10, 8]} />
      </mesh>
      <mesh position={[-0.072, 0.04, 0.22]} material={mPupil}>
        <sphereGeometry args={[0.020, 8, 6]} />
      </mesh>
      <mesh position={[0.072, 0.04, 0.22]} material={mPupil}>
        <sphereGeometry args={[0.020, 8, 6]} />
      </mesh>
      <mesh position={[0, -0.02, 0.225]} material={mPink}>
        <sphereGeometry args={[0.020, 8, 6]} />
      </mesh>
    </group>
  );
};

/** Kepulan asap/uap lembut memakai sprite gradasi radial. */
const ChimneySmoke: React.FC<{ origin: Vec3; time: number; speed: number; dense?: number }> = ({ origin, time, speed, dense = 1.0 }) => {
  const puffs = useMemo(() => Array.from({ length: 16 }, (_, i) => i / 16), []);
  const tex = useMemo(() => getSoftPuffTex(), []);
  return (
    <group renderOrder={11}>
      {puffs.map((off, i) => {
        const life = (time * (0.55 + speed * 0.10) + off) % 1;
        const x = origin[0] - life * (3.2 + speed * 0.75);
        const y = origin[1] + life * (2.6 + dense * 0.9) + Math.sin(life * 5 + i) * 0.18;
        const z = origin[2] + Math.cos(life * 4 + i * 1.7) * 0.22;
        const sc = (0.75 + life * 2.4) * (0.85 + dense * 0.22);
        const fade = Math.sin(Math.min(1, life * 4.5) * (Math.PI / 2)) * (1 - life);
        return (
          <sprite key={i} position={[x, y, z]} scale={[sc, sc, 1]}>
            <spriteMaterial map={tex} color="#e6ecf2" transparent opacity={fade * 0.42 * dense} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

export type LocoProps = {
  position: Vec3;
  pitch?: number;
  variant: "blue" | "red";
  wheelSpin: number;
  wheelBlur?: number;
  time: number;
  smokeSpeed?: number;
  headlight?: number;
  xrayBoiler?: number;
  xraySand?: number;
  sandFlowPhase?: number;
  xrayTender?: number;
  xrayCargo?: number;
  catPop?: number;
  carCount?: number;
  pipeGlints?: boolean;
  children?: React.ReactNode;
};

export const SteamLocomotive: React.FC<LocoProps> = ({
  position,
  pitch = 0,
  variant,
  wheelSpin,
  wheelBlur = 0,
  time,
  smokeSpeed = 1.5,
  headlight = 1.0,
  xrayBoiler = 0,
  xraySand = 0,
  sandFlowPhase = 0,
  xrayTender = 0,
  xrayCargo = 0,
  catPop = 0,
  carCount = 3,
  pipeGlints = false,
  children,
}) => {
  const isBlue = variant === "blue";
  // PALET HEX TERKALIBRASI PERSIS REFERENSI SEGMENT ZERO:
  const bodyHex = isBlue ? "#147C90" : "#11141c";     // Teal kebiruan #147C90 / Hitam baja dingin
  const cabHex = isBlue ? "#17325D" : "#6c1824";      // Bayangan biru dalam #17325D / Marun gelap dingin
  const trimHex = isBlue ? "#d99d3b" : "#dfb044";     // Kuningan emas hangat (#F2C272-#FACE70 di highlight, amber di sisi)
  const wheelHex = isBlue ? "#16687a" : "#4E2439";    // Roda teal / Marun dingin bias ungu (#4E2439!)
  const spokeHex = isBlue ? "#2b869a" : "#5e334a";    // Jari-jari selaras
  const tireHex = isBlue ? "#bcc8d4" : "#ADB3C7";     // Rim perak kebiruan (#ADB3C7!)

  const boilerX = isBlue ? xrayBoiler : 0;
  const domeX = isBlue ? Math.max(xrayBoiler, xraySand) : 0;
  const glowTex = useMemo(() => getSoftPuffTex(), []);

  // Bagian BELAKANG ketel SELALU padat biru tua (#147C90) agar cutaway Panel 3 terlokalisasi di depan!
  const mBodySolid = useMemo(() => pbrMat({ color: bodyHex, metal: 0.42, rough: 0.24, envIntensity: 0.65 }), [bodyHex]);
  // Bagian DEPAN ketel (x = 1.25..2.65) bergradasi lokal menjadi kaca cyan-teal (#1E628D -> #40A0AB) saat boilerX aktif!
  const mBodyFront = useMemo(
    () =>
      boilerX > 0.02
        ? new THREE.MeshStandardMaterial({
            color: "#1E628D",
            metalness: 0.42,
            roughness: 0.22,
            emissive: "#40A0AB",
            emissiveIntensity: 0.34 * boilerX,
            transparent: true,
            opacity: 1 - 0.68 * boilerX,
            depthWrite: false,
            envMapIntensity: 0.65,
          })
        : mBodySolid,
    [boilerX, mBodySolid],
  );
  const mCab = useMemo(() => pbrMat({ color: cabHex, metal: 0.26, rough: 0.34, envIntensity: 0.44 }), [cabHex]);
  const mTenderWall = useMemo(
    () =>
      !isBlue && xrayTender > 0.02
        ? new THREE.MeshStandardMaterial({
            color: cabHex,
            metalness: 0.26,
            roughness: 0.34,
            emissive: "#40A0AB",
            emissiveIntensity: 0.34 * xrayTender,
            transparent: true,
            opacity: 1 - 0.76 * xrayTender,
            depthWrite: false,
          })
        : mCab,
    [isBlue, xrayTender, cabHex, mCab],
  );
  // Kuningan tabung: specular sempit tajam (#FACE70) + sisi amber + teduh cokelat!
  const mBrass = useMemo(() => pbrMat({ color: trimHex, metal: 0.90, rough: 0.16, envIntensity: 1.15 }), [trimHex]);
  const mBrassRing = useMemo(() => {
    const m = pbrMat({ color: trimHex, metal: 0.90, rough: 0.16, envIntensity: 1.15 });
    m.side = THREE.DoubleSide;
    return m;
  }, [trimHex]);
  const mDome = useMemo(
    () =>
      domeX > 0.02
        ? new THREE.MeshStandardMaterial({
            color: boilerX > 0.1 ? "#77D0D2" : "#f2d68a",
            metalness: 0.28,
            roughness: 0.16,
            emissive: boilerX > 0.1 ? "#40A0AB" : "#f2c272",
            emissiveIntensity: 0.36 * domeX,
            transparent: true,
            opacity: 1 - 0.80 * domeX,
            depthWrite: false,
          })
        : mBrass,
    [domeX, boilerX, mBrass],
  );
  const mCopper = useMemo(() => pbrMat({ color: "#c96828", metal: 0.86, rough: 0.18, envIntensity: 1.05 }), []);
  const mIron = useMemo(() => pbrMat({ color: "#11141c", metal: 0.48, rough: 0.34, envIntensity: 0.42 }), []);
  const mSmokebox = useMemo(
    () =>
      boilerX > 0.02
        ? new THREE.MeshStandardMaterial({
            color: "#15324a",
            metalness: 0.42,
            roughness: 0.30,
            emissive: "#40A0AB",
            emissiveIntensity: 0.42 * boilerX,
            transparent: true,
            opacity: 1 - 0.74 * boilerX,
            depthWrite: false,
          })
        : mIron,
    [boilerX, mIron],
  );
  const mCoal = useMemo(() => pbrMat({ color: "#141518", metal: 0.15, rough: 0.90, envIntensity: 0.2 }), []);
  const mSand = useMemo(() => pbrMat({ color: "#f0c858", metal: 0.04, rough: 0.84, emissive: "#e3a726", ei: xraySand * 0.75, envIntensity: 0.4 }), [xraySand]);
  const mCargoWood = useMemo(
    () =>
      xrayCargo > 0.02
        ? new THREE.MeshStandardMaterial({
            color: isBlue ? "#1e4259" : "#592b1e",
            metalness: 0.18,
            roughness: 0.55,
            emissive: "#40A0AB",
            emissiveIntensity: 0.38 * xrayCargo,
            transparent: true,
            opacity: 1 - 0.76 * xrayCargo,
            depthWrite: false,
          })
        : pbrMat({ color: isBlue ? "#264357" : "#592b1e", metal: 0.12, rough: 0.72, envIntensity: 0.35 }),
    [isBlue, xrayCargo],
  );
  const mCow = useMemo(() => pbrMat({ color: isBlue ? "#7c2224" : "#801b24", metal: 0.32, rough: 0.34, envIntensity: 0.45 }), [isBlue]);

  // 2 JALUR PIPA PASIR MELENGKUNG ORGANIK (mengikuti lekuk boiler, asimetris alami seperti Ref Panel 2, 3, & 7!)
  const pipeFrontPts: Vec3[] = useMemo(() => [
    [0.92, 2.52, 0.36],
    [1.06, 2.15, 0.74],
    [1.14, 1.62, 0.81],
    [1.26, 1.02, 0.79],
    [1.34, 0.52, 0.74],
    [1.22, 0.16, 0.68],
  ], []);
  const pipeRearPts: Vec3[] = useMemo(() => [
    [0.64, 2.52, 0.36],
    [0.44, 1.98, 0.76],
    [0.10, 1.56, 0.82],
    [-0.78, 1.38, 0.82],
    [-0.96, 0.78, 0.76],
    [-1.12, 0.16, 0.68],
  ], []);

  const makeSmoothPipeGeo = (pts: Vec3[], r = 0.024) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal", 0.5);
    return new THREE.TubeGeometry(curve, 48, r, 10, false);
  };
  const copperPipeFront = useMemo(() => makeSmoothPipeGeo(pipeFrontPts, 0.024), [pipeFrontPts]);
  const copperPipeRear = useMemo(() => makeSmoothPipeGeo(pipeRearPts, 0.024), [pipeRearPts]);

  const wheelXs = isBlue ? [-0.55, 0.68, 1.92] : [-0.62, 0.42, 1.46, 2.42];
  const wheelR = isBlue ? 0.58 : 0.52;
  const rodY = 0.60 + Math.sin(wheelSpin) * 0.20;
  const rodX = 0.75 + Math.cos(wheelSpin) * 0.20;
  const scaleMain = isBlue ? 1.0 : 1.12;

  return (
    <group position={position} rotation={[0, 0, pitch]}>
      <group scale={scaleMain}>
        {/* Sasis baja hitam dingin + silinder piston depan */}
        <mesh position={[0.45, 0.90, 0]} material={mIron} castShadow receiveShadow>
          <boxGeometry args={[6.15, 0.38, 1.56]} />
        </mesh>
        <mesh position={[2.65, 0.66, 0.78]} rotation={[0, 0, Math.PI / 2]} material={mSmokebox} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.75, 18]} />
        </mesh>
        {/* Papan pijakan samping + lis kuningan tipis */}
        <mesh position={[0.95, 1.24, 0.80]} material={mIron}><boxGeometry args={[4.45, 0.07, 0.16]} /></mesh>
        <mesh position={[0.95, 1.24, 0.88]} material={mBrass}><boxGeometry args={[4.45, 0.032, 0.02]} /></mesh>
        {/* Handrail kuningan ramping */}
        <mesh position={[1.1, 2.12, 0.79]} rotation={[0, 0, Math.PI / 2]} material={mBrass}>
          <cylinderGeometry args={[0.016, 0.016, 3.6, 8]} />
        </mesh>
        {/* Cowcatcher depan */}
        <mesh position={[3.72, 0.48, 0]} rotation={[0, 0, -0.52]} material={mCow} castShadow>
          <boxGeometry args={[0.92, 0.52, 1.48]} />
        </mesh>

        {/* KETEL UAP TERBAGI 2 ZONA (Belakang SELALU padat biru-teal #147C90; Depan + Smokebox transparan lokal saat Panel 3!) */}
        <mesh position={[0.22, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} material={mBodySolid} castShadow receiveShadow>
          <cylinderGeometry args={[0.74, 0.74, 2.00, 28]} />
        </mesh>
        <mesh position={[1.94, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} material={mBodyFront} castShadow={boilerX < 0.1} receiveShadow>
          <cylinderGeometry args={[0.74, 0.74, 1.48, 28]} />
        </mesh>
        <mesh position={[2.92, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} material={mSmokebox} castShadow={boilerX < 0.1}>
          <cylinderGeometry args={[0.76, 0.76, 0.94, 24]} />
        </mesh>
        <mesh position={[3.40, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} material={boilerX > 0.05 ? mSmokebox : mBrass}>
          <cylinderGeometry args={[0.42, 0.48, 0.07, 20]} />
        </mesh>
        {/* 4 sabuk kuningan berlubang (openEnded=true agar nol cakram abu-abu di dalam X-Ray!) */}
        {[-0.22, 0.75, 1.75, 2.46].map((bx, i) => (
          <mesh key={i} position={[bx, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} material={mBrassRing}>
            <cylinderGeometry args={[0.762, 0.762, 0.044, 28, 1, true]} />
          </mesh>
        ))}

        {/* Cerobong asap tinggi gagah */}
        <mesh position={[2.82, 2.94, 0]} material={mIron} castShadow>
          <cylinderGeometry args={[0.30, 0.20, 1.22, 20]} />
        </mesh>
        <mesh position={[2.82, 3.55, 0]} material={mBrass}>
          <cylinderGeometry args={[0.35, 0.30, 0.11, 20]} />
        </mesh>

        {/* Kubah Pasir Kuningan — specular tajam #FACE70, sisi amber, transparan saat X-Ray! */}
        <mesh position={[0.75, 2.66, 0]} material={mDome} castShadow={domeX < 0.1}>
          <cylinderGeometry args={[0.40, 0.43, 0.58, 26, 1, domeX > 0.05]} />
        </mesh>
        {isBlue && domeX < 0.05 && (
          <mesh position={[0.75, 2.94, 0]} material={mSand}>
            <cylinderGeometry args={[0.35, 0.35, 0.10, 20]} />
          </mesh>
        )}
        {/* Kubah uap belakang/depan */}
        <mesh position={[1.78, 2.58, 0]} material={isBlue ? mBrass : mCab} castShadow>
          <sphereGeometry args={[0.31, 20, 14]} />
        </mesh>

        {/* 2 Pipa pasir tembaga melengkung organik + titik kilau panas kecil kuning-putih (Panel 2!) */}
        {isBlue && (
          <>
            <mesh geometry={copperPipeFront} material={mCopper} />
            <mesh geometry={copperPipeRear} material={mCopper} />
            {pipeGlints && (
              <>
                {([
                  [1.06, 2.15, 0.77],
                  [1.26, 1.02, 0.82],
                  [0.44, 1.98, 0.79],
                  [-0.78, 1.38, 0.85],
                ] as Vec3[]).map((gp, gi) => (
                  <sprite key={gi} position={gp} scale={[0.075, 0.075, 1]} renderOrder={14}>
                    <spriteMaterial map={glowTex} color="#fff7cc" transparent opacity={0.90} depthWrite={false} blending={THREE.AdditiveBlending} />
                  </sprite>
                ))}
              </>
            )}
          </>
        )}

        {/* Kabin Masinis */}
        <mesh position={[-1.45, 2.02, -0.78]} material={mCab} castShadow>
          <boxGeometry args={[1.90, 2.15, 0.12]} />
        </mesh>
        <mesh position={[-1.45, 1.32, 0.78]} material={mCab} castShadow>
          <boxGeometry args={[1.90, 0.78, 0.12]} />
        </mesh>
        <mesh position={[-2.35, 2.38, 0.78]} material={mCab}><boxGeometry args={[0.14, 1.4, 0.12]} /></mesh>
        <mesh position={[-0.55, 2.38, 0.78]} material={mCab}><boxGeometry args={[0.14, 1.4, 0.12]} /></mesh>
        <mesh position={[-1.45, 2.98, 0.78]} material={mBrass}><boxGeometry args={[1.96, 0.08, 0.14]} /></mesh>
        <mesh position={[-1.45, 3.16, 0]} material={mIron} castShadow>
          <boxGeometry args={[2.24, 0.14, 1.94]} />
        </mesh>

        {/* Roda penggerak utama + Batang penggerak baja perak */}
        {wheelXs.map((wx, i) => (
          <React.Fragment key={i}>
            <LocoWheel position={[wx, wheelR + 0.06, 0.64]} radius={wheelR} spin={wheelSpin} rimColor={wheelHex} spokeColor={spokeHex} tireColor={tireHex} blurAmount={wheelBlur} />
            <LocoWheel position={[wx, wheelR + 0.06, -0.64]} radius={wheelR} spin={wheelSpin} rimColor={wheelHex} spokeColor={spokeHex} tireColor={tireHex} blurAmount={wheelBlur} />
          </React.Fragment>
        ))}
        <LocoWheel position={[3.18, 0.38, 0.64]} radius={0.32} spin={wheelSpin * 1.6} rimColor={wheelHex} spokeColor={spokeHex} tireColor={tireHex} blurAmount={wheelBlur * 0.5} />
        <LocoWheel position={[3.18, 0.38, -0.64]} radius={0.32} spin={wheelSpin * 1.6} rimColor={wheelHex} spokeColor={spokeHex} tireColor={tireHex} blurAmount={wheelBlur * 0.5} />
        <mesh position={[rodX, rodY, 0.77]} material={pbrMat({ color: "#cfd6e4", metal: 0.88, rough: 0.18, envIntensity: 0.88 })}>
          <boxGeometry args={[3.1, 0.062, 0.05]} />
        </mesh>

        {/* LAMPU KERETA 3 LAPIS */}
        <mesh position={[3.28, 2.50, 0]} material={mIron}>
          <boxGeometry args={[0.38, 0.40, 0.40]} />
        </mesh>
        <HeadlightRig position={[3.48, 2.50, 0]} dir={[1, -0.07, 0]} radius={0.18} beamLen={11.0} beamSpread={2.3} color="#ffe8a3" intensity={headlight} lightDist={15} />

        {/* Kucing Hitam menyembul pas dari dalam bibir kubah pasir (tidak melayang!) */}
        {isBlue && <BlackCat position={[0.75, 2.78, 0]} pop={catPop} time={time} />}

        {/* X-RAY CUTAWAY LOKAL & BERGRADASI DI BAGIAN DEPAN (Panel 3: #1E628D -> #40A0AB -> #77D0D2, bodi belakang tetap biru tua padat!) */}
        {isBlue && boilerX > 0.01 && (
          <group renderOrder={14}>
            <XRayCylinder position={[2.22, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} radius={0.785} length={2.50} wireColor="#77D0D2" opacity={boilerX * 0.88} showFill={false} rings={4} fadeBack={true} />
            {/* Inti pipa api tipis di dalam smokebox depan */}
            {[-0.22, 0.0, 0.22].map((dy, ti) => (
              <mesh key={ti} position={[2.45, 1.82 + dy, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.045, 0.045, 1.75, 12]} />
                <meshBasicMaterial color={new THREE.Color("#77D0D2").multiplyScalar(1.22)} transparent opacity={boilerX * 0.42} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
              </mesh>
            ))}
            {/* Komponen silinder piston depan: inti kuning hangat + halo lembut + kontur cyan tipis */}
            <mesh position={[2.65, 0.66, 0.78]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.19, 0.19, 0.66, 18]} />
              <meshBasicMaterial color={new THREE.Color("#ffd666").multiplyScalar(1.38)} transparent opacity={boilerX * 0.88} depthWrite={false} toneMapped={false} />
            </mesh>
            <sprite position={[2.65, 0.66, 0.84]} scale={[1.1, 0.58, 1]} renderOrder={15}>
              <spriteMaterial map={glowTex} color="#ffcf5c" transparent opacity={boilerX * 0.36} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
            <XRayCylinder position={[2.65, 0.66, 0.78]} rotation={[0, 0, Math.PI / 2]} radius={0.255} length={0.76} wireColor="#77D0D2" opacity={boilerX * 0.82} showFill={false} rings={2} />
          </group>
        )}

        {/* X-RAY KUBAH PASIR KACA + 2 PIPA MELENGKUNG ORGANIK MENYALA (Panel 3 & Panel 7!) */}
        {isBlue && domeX > 0.01 && (
          <group renderOrder={15}>
            <XRayCylinder position={[0.75, 2.66, 0]} radius={0.435} length={0.58} fillColor="#fff1b0" wireColor={boilerX > 0.1 ? "#77D0D2" : "#f2d68a"} opacity={domeX} showFill={true} rings={2} />
            <XRayPipe points={pipeFrontPts} radius={0.024} color="#fff2ba" opacity={domeX} phase={sandFlowPhase} smooth={true} />
            <XRayPipe points={pipeRearPts} radius={0.024} color="#fff2ba" opacity={domeX} phase={(sandFlowPhase + 0.45) % 1} smooth={true} />
          </group>
        )}

        {/* TENDER (Batu Bara & Air) */}
        <group position={[-4.45, 0, 0]}>
          <mesh position={[0, 0.80, 0]} material={mIron} castShadow><boxGeometry args={[3.5, 0.28, 1.56]} /></mesh>
          <mesh position={[0, 1.58, 0]} material={mTenderWall} castShadow={xrayTender < 0.1} receiveShadow><boxGeometry args={[3.3, 1.28, 1.58]} /></mesh>
          <mesh position={[0.2, 2.28, 0]} material={mCoal} castShadow><boxGeometry args={[2.5, 0.34, 1.32]} /></mesh>
          {[-1.0, 1.0].map((tx, i) => (
            <React.Fragment key={i}>
              <LocoWheel position={[tx, 0.42, 0.64]} radius={0.36} spin={wheelSpin * 1.4} rimColor={wheelHex} spokeColor={spokeHex} tireColor={tireHex} />
              <LocoWheel position={[tx, 0.42, -0.64]} radius={0.36} spin={wheelSpin * 1.4} rimColor={wheelHex} spokeColor={spokeHex} tireColor={tireHex} />
            </React.Fragment>
          ))}
          {!isBlue && xrayTender > 0.01 && (
            <>
              <XRayBox position={[0, 1.45, 0]} size={[3.45, 1.15, 1.72]} fillColor="#40A0AB" wireColor="#77D0D2" opacity={xrayTender} fillRatio={0.62} />
              <XRayBox position={[0.2, 2.25, 0]} size={[2.75, 0.58, 1.48]} fillColor="#ff9a33" wireColor="#ffd24a" opacity={xrayTender} fillRatio={0.85} />
            </>
          )}
        </group>

        {/* Rangkaian Gerbong Kargo */}
        {Array.from({ length: carCount }, (_, ci) => {
          const cx = -8.65 - ci * 4.35;
          return (
            <group key={ci} position={[cx, 0, 0]}>
              <mesh position={[0, 0.78, 0]} material={mIron} castShadow><boxGeometry args={[3.8, 0.24, 1.56]} /></mesh>
              <mesh position={[0, 1.72, 0]} material={mCargoWood} castShadow={xrayCargo < 0.1} receiveShadow><boxGeometry args={[3.65, 1.62, 1.62]} /></mesh>
              <mesh position={[0, 2.58, 0]} material={mIron}><boxGeometry args={[3.78, 0.12, 1.72]} /></mesh>
              {[-1.15, 1.15].map((wx, wi) => (
                <React.Fragment key={wi}>
                  <LocoWheel position={[wx, 0.40, 0.64]} radius={0.34} spin={wheelSpin * 1.4} rimColor="#323844" spokeColor="#647082" tireColor="#ADB3C7" />
                  <LocoWheel position={[wx, 0.40, -0.64]} radius={0.34} spin={wheelSpin * 1.4} rimColor="#323844" spokeColor="#647082" tireColor="#ADB3C7" />
                </React.Fragment>
              ))}
              {xrayCargo > 0.01 && (
                <>
                  {[-1.0, 0.0, 1.0].map((bx, bi) => (
                    <mesh key={bi} position={[bx, 1.45, 0]}>
                      <boxGeometry args={[0.85, 0.92, 1.15]} />
                      <meshBasicMaterial color={new THREE.Color("#ffe066").multiplyScalar(1.38)} transparent opacity={xrayCargo * 0.86} toneMapped={false} />
                    </mesh>
                  ))}
                  <XRayBox position={[0, 1.72, 0]} size={[3.78, 1.72, 1.74]} fillColor="#40A0AB" wireColor="#77D0D2" opacity={xrayCargo * 0.75} fillRatio={0.25} />
                </>
              )}
            </group>
          );
        })}

        {/* Asap cerobong billboard radial lembut */}
        <ChimneySmoke origin={[2.82, 3.68, 0]} time={time} speed={smokeSpeed} dense={isBlue ? 0.85 : 1.15} />

        {children}
      </group>
    </group>
  );
};
