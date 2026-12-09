/* ================================================================== */
/* Modul FX Ultra-Detail 60 fps untuk Episode "BOM DI BAWAH BANTAL"   */
/*   - DetailedSmokePlume    : kepulan asap berlapis + swirl + soot   */
/*   - DetailedFireJet       : lidah api organik berlapis + bara tajam*/
/*   - DetailedExplosionBurst: ledakan thermal runaway 6-lapis penuh  */
/*   - ElectricArcBolt       : loncatan petir korslet 3D bercabang    */
/*   - BoilingGasBubbles     : gelembung elektrolit / O2 3D mengilap  */
/*   - ThermalHeatWaves      : gelombang panas terperangkap bantal    */
/*   - AparFoamJet           : semburan awan busa CO2 tanpa poligon    */
/*   - ChipPopExplosion      : ledakan keripik & foil dari kompor     */
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { DebrisBurst, getSoftPuffTex, type Vec3 } from "../../engine";

let _smokeTex: THREE.CanvasTexture | null = null;
let _flameTex: THREE.CanvasTexture | null = null;

/** Tekstur awan asap multi-lobus turbulen 256x256 (sisi atas hangat, sisi bawah pekat) */
export function getBillowSmokeTex(): THREE.CanvasTexture {
  if (_smokeTex) return _smokeTex;
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 256, 256);

  const lobes: [number, number, number, string, string][] = [
    [128, 140, 82, "rgba(170,178,192,0.78)", "rgba(96,102,114,0)"],
    [84, 116, 56, "rgba(218,224,234,0.86)", "rgba(140,148,162,0)"],
    [170, 120, 58, "rgba(210,216,228,0.84)", "rgba(136,144,158,0)"],
    [126, 84, 62, "rgba(245,248,255,0.92)", "rgba(188,198,214,0)"],
    [102, 158, 54, "rgba(116,124,138,0.75)", "rgba(68,74,86,0)"],
    [154, 160, 52, "rgba(124,132,146,0.72)", "rgba(74,80,92,0)"],
    [128, 122, 48, "rgba(255,255,255,0.90)", "rgba(215,222,232,0)"],
  ];
  for (const [x, y, r, c0, c1] of lobes) {
    const g = c.createRadialGradient(x, y - r * 0.16, r * 0.06, x, y, r);
    g.addColorStop(0, c0);
    g.addColorStop(0.54, c0.replace(/[\d.]+\)$/, "0.46)"));
    g.addColorStop(1, c1);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  _smokeTex = new THREE.CanvasTexture(cv);
  _smokeTex.colorSpace = THREE.SRGBColorSpace;
  _smokeTex.needsUpdate = true;
  return _smokeTex;
}

/** Tekstur lidah api organik bertingkat 128x256 (3 jilatan tirus tanpa ujung bulat oval) */
export function getFlameTongueTex(): THREE.CanvasTexture {
  if (_flameTex) return _flameTex;
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 128, 256);

  const licks: [number, number, number, number, number][] = [
    [64, 16, 36, 232, 1.0],
    [40, 56, 24, 224, 0.72],
    [90, 48, 22, 226, 0.76],
  ];
  for (const [cx, topY, halfW, botY, alpha] of licks) {
    const g = c.createRadialGradient(cx, botY - 38, 4, cx, (topY + botY) * 0.56, (botY - topY) * 0.54);
    g.addColorStop(0, `rgba(255,252,220,${alpha})`);
    g.addColorStop(0.24, `rgba(253,224,71,${0.92 * alpha})`);
    g.addColorStop(0.54, `rgba(249,115,22,${0.76 * alpha})`);
    g.addColorStop(0.82, `rgba(220,38,38,${0.32 * alpha})`);
    g.addColorStop(1, "rgba(185,28,28,0)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(cx, topY);
    c.bezierCurveTo(cx + halfW * 1.15, topY + (botY - topY) * 0.34, cx + halfW, botY - 18, cx + halfW * 0.45, botY);
    c.quadraticCurveTo(cx, botY + 10, cx - halfW * 0.45, botY);
    c.bezierCurveTo(cx - halfW, botY - 18, cx - halfW * 1.15, topY + (botY - topY) * 0.34, cx, topY);
    c.closePath();
    c.fill();
  }

  _flameTex = new THREE.CanvasTexture(cv);
  _flameTex.colorSpace = THREE.SRGBColorSpace;
  _flameTex.needsUpdate = true;
  return _flameTex;
}

/* ------------------------------------------------------------------ 1. DetailedSmokePlume */
export const DetailedSmokePlume: React.FC<{
  origin: Vec3;
  dir?: Vec3;
  time: number;
  intensity?: number; // 0..1.4
  count?: number;
  scale?: number;
  riseHeight?: number;
  spread?: number;
  sootDarkness?: number; // 0..1
  fireUnderlit?: boolean;
  seed?: number;
}> = ({
  origin,
  dir = [0, 1, 0],
  time,
  intensity = 1,
  count = 28,
  scale = 1,
  riseHeight = 2.2,
  spread = 0.72,
  sootDarkness = 0.56,
  fireUnderlit = true,
  seed = 19,
}) => {
  const smokeTex = useMemo(() => getBillowSmokeTex(), []);
  const dVec = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1 + seed * 11) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        return {
          phase: i / count,
          ang: h(19.7) * Math.PI * 2,
          wobFreq: 2.2 + h(37.1) * 2.5,
          radMul: 0.45 + h(61.3) * 0.85,
          scMul: 0.72 + h(83.9) * 0.68,
          isDark: h(97.3) < sootDarkness,
          speed: 0.72 + h(113.1) * 0.55,
        };
      }),
    [count, seed, sootDarkness],
  );

  if (intensity <= 0.02) return null;
  const clamped = Math.min(1.4, intensity);

  return (
    <group position={origin} renderOrder={18}>
      {seeds.map((s, i) => {
        const lp = (time * 0.68 * s.speed + s.phase) % 1;
        const ease = 1 - Math.pow(1 - lp, 1.8);
        const travel = ease * riseHeight * (0.68 + 0.35 * clamped);
        const curlR = (0.06 + ease * spread) * s.radMul;
        const sw = s.ang + time * s.wobFreq * 0.55 + lp * 2.4;
        const px = dVec.x * travel + Math.cos(sw) * curlR;
        const py = dVec.y * travel + ease * riseHeight * 0.34;
        const pz = dVec.z * travel + Math.sin(sw) * curlR;
        const puffSc = scale * (0.30 + ease * 1.15) * s.scMul * (0.75 + 0.25 * clamped);
        const fade = Math.sin(Math.min(1, lp * 4.5) * (Math.PI / 2)) * (1 - Math.pow(lp, 1.45));
        const col =
          fireUnderlit && lp < 0.16
            ? "#ea580c"
            : s.isDark
            ? "#1e293b"
            : lp < 0.55
            ? "#475569"
            : "#94a3b8";
        return (
          <sprite key={i} position={[px, py, pz]} scale={[puffSc, puffSc, 1]}>
            <spriteMaterial
              map={smokeTex}
              color={col}
              transparent
              opacity={fade * (s.isDark ? 0.86 : 0.70) * Math.min(1, clamped)}
              depthWrite={false}
            />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 2. DetailedFireJet (Organik Tanpa Cone Poligon!) */
export const DetailedFireJet: React.FC<{
  origin: Vec3;
  dir?: Vec3;
  power?: number; // 0..1.4
  time: number;
  flameLen?: number;
  flameRadius?: number;
  emberCount?: number;
  withLight?: boolean;
}> = ({
  origin,
  dir = [0, 1, 0],
  power = 1,
  time,
  flameLen = 1.35,
  flameRadius = 0.22,
  emberCount = 30,
  withLight = true,
}) => {
  const flameTex = useMemo(() => getFlameTongueTex(), []);
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const emberRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const dVec = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);

  const tongues = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        return {
          phase: i / 24,
          ang: h(17.3) * Math.PI * 2,
          rad: 0.28 + h(41.9) * 0.72,
          spd: 1.9 + h(71.1) * 1.6,
          sc: 0.65 + h(93.7) * 0.58,
        };
      }),
    [],
  );

  const embers = useMemo(
    () =>
      Array.from({ length: emberCount }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 17) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        return {
          phase: h(11.3),
          ang: h(29.7) * Math.PI * 2,
          spd: 1.5 + h(53.1) * 1.8,
          swirl: 1.8 + h(79.3) * 2.5,
          rad: 0.3 + h(107.9) * 0.9,
          sz: 0.006 + h(131.7) * 0.009,
        };
      }),
    [emberCount],
  );

  useLayoutEffect(() => {
    const mesh = emberRef.current;
    if (!mesh || power <= 0.02) return;
    embers.forEach((em, i) => {
      const lp = (time * em.spd + em.phase) % 1;
      const dist = lp * flameLen * (1.25 + 0.55 * power);
      const spiral = em.ang + lp * em.swirl;
      const lateral = (0.06 + lp * 0.45) * em.rad * flameRadius * 2.4;
      const px = origin[0] + dVec.x * dist + Math.cos(spiral) * lateral;
      const py = origin[1] + dVec.y * dist + lp * lp * 0.52;
      const pz = origin[2] + dVec.z * dist + Math.sin(spiral) * lateral;
      const sc = em.sz * (1 - lp * 0.6) * Math.min(1.2, power);
      dummy.position.set(px, py, pz);
      dummy.rotation.set(spiral, lp * 4, 0);
      dummy.scale.set(sc, sc * 2.6, sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [embers, origin, dVec, time, power, flameLen, flameRadius, dummy]);

  if (power <= 0.02) return null;
  const pulse = 0.88 + 0.12 * Math.sin(time * 36.0) + 0.08 * Math.cos(time * 58.0);
  const len = flameLen * power * pulse;
  const r = flameRadius * (0.80 + 0.20 * power);

  return (
    <group>
      {/* 24 Lidah Api Bertingkat (tanpa halo aditif berlebihan, detail warna jelas) */}
      {tongues.map((t, i) => {
        const lp = (time * t.spd + t.phase) % 1;
        const dist = lp * len * 1.05;
        const lat = (0.08 + lp * 0.62) * r * t.rad;
        const px = origin[0] + dVec.x * dist + Math.cos(t.ang + time * 4.2) * lat;
        const py = origin[1] + dVec.y * dist + lp * lp * 0.30;
        const pz = origin[2] + dVec.z * dist + Math.sin(t.ang + time * 4.2) * lat;
        const sc = r * (2.1 + (1 - lp) * 1.45) * t.sc * Math.min(1.25, power);
        const wSc = sc * (0.56 - lp * 0.30);
        const hSc = sc * (1.08 - lp * 0.24);
        const fade = Math.sin(lp * Math.PI);
        const isCore = lp < 0.25;
        return (
          <sprite key={i} position={[px, py, pz]} scale={[wSc, hSc, 1]} renderOrder={16}>
            <spriteMaterial
              map={flameTex}
              color={isCore ? "#fef08a" : lp < 0.60 ? "#f97316" : "#dc2626"}
              transparent
              opacity={fade * (isCore ? 0.74 : lp < 0.55 ? 0.56 : 0.44)}
              blending={lp < 0.55 ? THREE.AdditiveBlending : THREE.NormalBlending}
              depthWrite={false}
            />
          </sprite>
        );
      })}

      {/* Bara Tajam Terbang (InstancedMesh ukuran spark kecil realistis) */}
      <instancedMesh ref={emberRef} args={[undefined, undefined, emberCount]} renderOrder={19}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={new THREE.Color("#fde047").multiplyScalar(1.9)} toneMapped={false} />
      </instancedMesh>

      {/* Halo Inti Terkontrol + Cahaya Hangat ke Lingkungan */}
      <sprite position={[origin[0] + dVec.x * 0.10, origin[1] + dVec.y * 0.10, origin[2] + dVec.z * 0.10]} scale={[r * 2.8, r * 2.8, 1]} renderOrder={17}>
        <spriteMaterial map={glowTex} color="#ffedd5" transparent opacity={0.56 * Math.min(1, power)} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      {withLight && (
        <pointLight
          position={[origin[0] + dVec.x * 0.25, origin[1] + dVec.y * 0.25 + 0.12, origin[2] + dVec.z * 0.25]}
          color="#fb923c"
          intensity={3.2 * power * pulse}
          distance={6.0}
          decay={1.8}
        />
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ 3. DetailedExplosionBurst */
export const DetailedExplosionBurst: React.FC<{
  origin: Vec3;
  progress: number; // 0..1
  scale?: number;
  floorY?: number;
  sparkCount?: number;
  seed?: number;
}> = ({ origin, progress, scale = 1.0, floorY = 0, sparkCount = 36, seed = 47 }) => {
  const flameTex = useMemo(() => getFlameTongueTex(), []);
  const smokeTex = useMemo(() => getBillowSmokeTex(), []);
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const sparkRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const p = Math.max(0, Math.min(1, progress));

  const fireballs = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1 + seed * 7) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        const th = h(13.7) * Math.PI * 2;
        const el = 0.12 + h(31.3) * 0.9;
        return {
          vx: Math.cos(th) * (0.45 + h(43.1) * 0.85),
          vy: el * (0.65 + h(67.9) * 0.9),
          vz: Math.sin(th) * (0.45 + h(89.3) * 0.85),
          sc: 0.65 + h(103.7) * 0.65,
        };
      }),
    [seed],
  );

  const sparks = useMemo(
    () =>
      Array.from({ length: sparkCount }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1 + seed * 13) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        const a = h(17.1) * Math.PI * 2;
        const sp = (1.6 + h(37.7) * 2.8) * scale;
        return {
          vx: Math.cos(a) * sp,
          vy: (1.2 + h(59.3) * 3.1) * scale,
          vz: Math.sin(a) * sp,
          sz: (0.012 + h(83.1) * 0.014) * scale,
        };
      }),
    [sparkCount, scale, seed],
  );

  useLayoutEffect(() => {
    const mesh = sparkRef.current;
    if (!mesh || p <= 0.005 || p >= 0.995) return;
    const g = 7.4 * scale;
    sparks.forEach((s, i) => {
      const x = origin[0] + s.vx * p;
      const rawY = origin[1] + s.vy * p - 0.5 * g * p * p;
      const y = rawY < floorY + 0.02 ? floorY + 0.02 + Math.abs(rawY - floorY) * 0.45 : rawY;
      const z = origin[2] + s.vz * p;
      const vyNow = s.vy - g * p;
      dummy.position.set(x, y, z);
      dummy.lookAt(x + s.vx, y + vyNow, z + s.vz);
      const shrink = 1 - Math.pow(p, 1.3);
      dummy.scale.set(s.sz * shrink, s.sz * shrink, s.sz * (4.5 + 3.5 * (1 - p)) * shrink);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [sparks, origin, p, floorY, scale, dummy]);

  if (p <= 0.005 || p >= 0.995) return null;
  const easeOut = 1 - Math.pow(1 - p, 3);
  const flashOp = p < 0.22 ? Math.sin((p / 0.22) * Math.PI) : 0;
  const ring1R = (0.15 + easeOut * 1.75) * scale;
  const ring2R = (0.10 + easeOut * 1.35) * scale;
  const ringOp = (1 - p) * 0.88;
  const smokeProg = Math.max(0, (p - 0.08) / 0.92);

  return (
    <group>
      {/* 1. Kilat Inti Sesaat */}
      {flashOp > 0.02 && (
        <sprite position={origin} scale={[scale * (1.2 + flashOp * 1.6), scale * (1.2 + flashOp * 1.6), 1]} renderOrder={20}>
          <spriteMaterial map={glowTex} color="#fffbeb" transparent opacity={flashOp * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      )}

      {/* 2. Gelombang Kejut Ganda */}
      <group position={origin} renderOrder={18}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[ring1R, Math.max(0.01, (1 - p) * 0.065 * scale), 8, 36]} />
          <meshBasicMaterial color={new THREE.Color("#fef08a").multiplyScalar(1.6)} transparent opacity={ringOp} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2 + 0.42, 0.28, 0]}>
          <torusGeometry args={[ring2R, Math.max(0.008, (1 - p) * 0.045 * scale), 8, 32]} />
          <meshBasicMaterial color={new THREE.Color("#fb923c").multiplyScalar(1.4)} transparent opacity={ringOp * 0.78} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* 3. Bola Api Turbulen */}
      {fireballs.map((fb, i) => {
        const fp = Math.min(1, p * 1.38);
        const fEase = 1 - Math.pow(1 - fp, 2.2);
        const fade = Math.sin(fp * Math.PI) * (1 - fp * 0.4);
        if (fade <= 0.01) return null;
        const px = origin[0] + fb.vx * fEase * 1.05 * scale;
        const py = origin[1] + fb.vy * fEase * 1.05 * scale;
        const pz = origin[2] + fb.vz * fEase * 1.05 * scale;
        const sc = (0.30 + fEase * 0.75) * fb.sc * scale;
        return (
          <sprite key={i} position={[px, py, pz]} scale={[sc * 0.8, sc * 1.15, 1]} renderOrder={17}>
            <spriteMaterial
              map={flameTex}
              color={fp < 0.28 ? "#fef08a" : fp < 0.62 ? "#f97316" : "#dc2626"}
              transparent
              opacity={fade * 0.72}
              blending={fp < 0.35 ? THREE.AdditiveBlending : THREE.NormalBlending}
              depthWrite={false}
            />
          </sprite>
        );
      })}

      {/* 4. Percikan Logam Cair Balistik */}
      <instancedMesh ref={sparkRef} args={[undefined, undefined, sparkCount]} renderOrder={19}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={new THREE.Color("#fef3c7").multiplyScalar(1.9)} toneMapped={false} transparent opacity={1 - p * 0.55} />
      </instancedMesh>

      {/* 5. Serpihan Casing & Kaca */}
      <DebrisBurst origin={origin} progress={p} count={24} spread={1.8 * scale} height={1.8 * scale} size={0.070 * scale} floorY={floorY} color="#334155" seed={seed} />

      {/* 6. Awan Cendawan Asap Gelap & Abu */}
      {smokeProg > 0.01 &&
        fireballs.map((fb, i) => {
          const sEase = 1 - Math.pow(1 - smokeProg, 2.0);
          const sFade = Math.sin(Math.min(1, smokeProg * 3) * (Math.PI / 2)) * (1 - smokeProg);
          const px = origin[0] + fb.vx * sEase * 1.35 * scale;
          const py = origin[1] + (fb.vy * sEase * 1.35 + smokeProg * 0.95) * scale;
          const pz = origin[2] + fb.vz * sEase * 1.35 * scale;
          const sc = (0.55 + sEase * 1.35) * fb.sc * scale;
          return (
            <sprite key={`sm_${i}`} position={[px, py, pz]} scale={[sc, sc, 1]} renderOrder={18}>
              <spriteMaterial map={smokeTex} color={i % 2 === 0 ? "#1e293b" : "#475569"} transparent opacity={sFade * 0.84} depthWrite={false} />
            </sprite>
          );
        })}

      <pointLight position={origin} color="#ffedd5" intensity={6.5 * (1 - p) * scale} distance={8.5} decay={1.6} />
    </group>
  );
};

/* ------------------------------------------------------------------ 4. ElectricArcBolt (Kilat Tajam Tanpa Blob Putih) */
export const ElectricArcBolt: React.FC<{
  start: Vec3;
  end: Vec3;
  frame: number;
  active?: boolean;
  branches?: number;
  jagged?: number;
  thickness?: number;
  color?: string;
}> = ({ start, end, frame, active = true, branches = 3, jagged = 0.14, thickness = 0.012, color = "#7dd3fc" }) => {
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const step = Math.floor(frame / 2);

  const segments = useMemo(() => {
    if (!active) return [];
    const sVec = new THREE.Vector3(...start);
    const eVec = new THREE.Vector3(...end);
    const list: { mid: Vec3; q: THREE.Quaternion; len: number; thick: number }[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let b = 0; b < branches; b++) {
      const pts: THREE.Vector3[] = [];
      const segCount = 6;
      for (let i = 0; i <= segCount; i++) {
        const t = i / segCount;
        const p = sVec.clone().lerp(eVec, t);
        if (i > 0 && i < segCount) {
          const h = (n: number) => {
            const v = Math.sin((step * 31 + b * 19 + i * 7 + 1) * n) * 43758.5453;
            return (v - Math.floor(v)) - 0.5;
          };
          p.x += h(17.1) * jagged * 2;
          p.y += h(43.7) * jagged * 2;
          p.z += h(89.3) * jagged * 2;
        }
        pts.push(p);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const bPt = pts[i + 1];
        const diff = bPt.clone().sub(a);
        const len = Math.max(0.001, diff.length());
        const mid = a.clone().add(bPt).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(up, diff.clone().normalize());
        list.push({
          mid: [mid.x, mid.y, mid.z],
          q,
          len,
          thick: b === 0 ? thickness : thickness * 0.65,
        });
      }
    }
    return list;
  }, [start, end, step, active, branches, jagged, thickness]);

  if (!active || segments.length === 0) return null;
  const flicker = 0.72 + 0.28 * Math.sin(frame * 1.9);

  return (
    <group renderOrder={20}>
      {segments.map((sg, i) => (
        <mesh key={i} position={sg.mid} quaternion={sg.q}>
          <cylinderGeometry args={[sg.thick, sg.thick, sg.len * 1.08, 6]} />
          <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.8 * flicker)} toneMapped={false} />
        </mesh>
      ))}
      <sprite position={start} scale={[0.16 * flicker, 0.16 * flicker, 1]}>
        <spriteMaterial map={glowTex} color="#e0f2fe" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite position={end} scale={[0.18 * flicker, 0.18 * flicker, 1]}>
        <spriteMaterial map={glowTex} color="#fef08a" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
};

/* ------------------------------------------------------------------ 5. BoilingGasBubbles (3D Mengilap Bervolume) */
export const BoilingGasBubbles: React.FC<{
  origin: Vec3;
  spread?: Vec3;
  time: number;
  count?: number;
  size?: number;
  color?: string;
  speed?: number;
  active?: boolean;
}> = ({
  origin,
  spread = [1.4, 0.78, 0.36],
  time,
  count = 44,
  size = 0.030,
  color = "#fb923c",
  speed = 1.25,
  active = true,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const bubbles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        return {
          x: (h(13.1) - 0.5) * spread[0],
          z: (h(31.7) - 0.5) * spread[2],
          phase: h(59.3),
          spd: speed * (0.7 + h(83.9) * 0.75),
          sc: size * (0.55 + h(109.1) * 0.90),
          wob: 3.0 + h(127.3) * 4.0,
        };
      }),
    [count, spread, size, speed],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || !active) return;
    bubbles.forEach((b, i) => {
      const lp = (time * b.spd + b.phase) % 1;
      const px = origin[0] + b.x + Math.sin(time * b.wob + i) * 0.04;
      const py = origin[1] + (lp - 0.5) * spread[1];
      const pz = origin[2] + b.z + Math.cos(time * b.wob + i) * 0.025;
      const pop = Math.sin(lp * Math.PI);
      const sc = b.sc * (0.55 + 0.65 * pop);
      dummy.position.set(px, py, pz);
      dummy.scale.set(sc, sc * (1.0 + 0.25 * pop), sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [bubbles, origin, spread, time, active, dummy]);

  if (!active) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} renderOrder={16}>
      <sphereGeometry args={[1, 14, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} roughness={0.14} metalness={0.22} transparent opacity={0.82} />
    </instancedMesh>
  );
};

/* ------------------------------------------------------------------ 6. ThermalHeatWaves (Panas Terperangkap Bawah Bantal) */
export const ThermalHeatWaves: React.FC<{
  origin: Vec3;
  time: number;
  intensity?: number;
  width?: number;
}> = ({ origin, time, intensity = 1.0, width = 0.85 }) => {
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  if (intensity <= 0.02) return null;

  return (
    <group position={origin} renderOrder={15}>
      {Array.from({ length: 10 }, (_, i) => {
        const lp = (time * 0.95 + i / 10) % 1;
        const side = i % 2 === 0 ? 1 : -1;
        const hitT = 0.45;
        const x = (i - 4.5) * (width / 9.5) + (lp > hitT ? side * (lp - hitT) * 0.55 : 0);
        const y = lp < hitT ? (lp / hitT) * 0.22 : 0.22 - ((lp - hitT) / (1 - hitT)) * 0.18;
        const z = Math.sin(time * 5 + i) * 0.14;
        const sc = 0.20 + lp * 0.16;
        const fade = Math.sin(lp * Math.PI);
        return (
          <sprite key={i} position={[x, y, z]} scale={[sc * 1.35, sc * 0.72, 1]}>
            <spriteMaterial map={glowTex} color={lp < hitT ? "#fb923c" : "#ef4444"} transparent opacity={fade * 0.72 * Math.min(1, intensity)} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 7. AparFoamJet (Awan Busa CO2 Organik Tanpa Segitiga Cone!) */
export const AparFoamJet: React.FC<{
  origin: Vec3;
  dir?: Vec3;
  time: number;
  power?: number;
  length?: number;
}> = ({ origin, dir = [-1, -0.35, 0], time, power = 1.0, length = 1.65 }) => {
  const smokeTex = useMemo(() => getBillowSmokeTex(), []);
  const dVec = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);
  const clouds = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 3) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        return {
          phase: i / 42,
          ang: h(19.1) * Math.PI * 2,
          rad: 0.32 + h(47.3) * 0.68,
          spd: 2.2 + h(79.7) * 1.4,
          sc: 0.68 + h(101.9) * 0.72,
          cool: i % 3 === 0,
        };
      }),
    [],
  );

  if (power <= 0.02) return null;

  return (
    <group renderOrder={18}>
      {Array.from({ length: 8 }, (_, k) => {
        const lp = (time * 3.8 + k / 8) % 1;
        const travel = lp * length * 0.45 * power;
        const sc = (0.04 + lp * 0.07) * Math.min(1.15, power);
        const px = origin[0] + dVec.x * travel;
        const py = origin[1] + dVec.y * travel;
        const pz = origin[2] + dVec.z * travel;
        return (
          <sprite key={`jet_${k}`} position={[px, py, pz]} scale={[sc, sc, 1]}>
            <spriteMaterial map={smokeTex} color="#ffffff" transparent opacity={(1 - lp * 0.45) * 0.94} depthWrite={false} />
          </sprite>
        );
      })}
      {clouds.map((c, i) => {
        const lp = (time * c.spd + c.phase) % 1;
        const travel = lp * length * 1.15 * power;
        const spread = (0.015 + lp * 0.24) * c.rad;
        const px = origin[0] + dVec.x * travel + Math.cos(c.ang + time * 6.5) * spread;
        const py = origin[1] + dVec.y * travel + Math.sin(lp * Math.PI) * 0.08;
        const pz = origin[2] + dVec.z * travel + Math.sin(c.ang + time * 6.5) * spread;
        const sc = (0.07 + Math.pow(lp, 1.15) * 0.48) * c.sc * Math.min(1.2, power);
        const fade = Math.sin(Math.min(1, lp * 4.5) * (Math.PI / 2)) * (1 - Math.pow(lp, 1.35));
        return (
          <sprite key={i} position={[px, py, pz]} scale={[sc, sc, 1]}>
            <spriteMaterial map={smokeTex} color={c.cool ? "#e0f2fe" : "#ffffff"} transparent opacity={fade * 0.88} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 8. ChipPopExplosion (Bungkus Keripik POP!) */
export const ChipPopExplosion: React.FC<{
  origin: Vec3;
  progress: number; // 0..1
  floorY?: number;
  count?: number;
}> = ({ origin, progress, floorY = 0.9, count = 32 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const p = Math.max(0, Math.min(1, progress));

  const chips = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 5) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        const a = h(17.9) * Math.PI * 2;
        const sp = 0.7 + h(43.3) * 1.65;
        return {
          vx: Math.cos(a) * sp,
          vy: 1.4 + h(71.7) * 2.2,
          vz: Math.sin(a) * sp,
          rx: (h(89.1) - 0.5) * 18,
          ry: (h(101.3) - 0.5) * 18,
          rz: (h(127.7) - 0.5) * 18,
          sc: 0.026 + h(149.1) * 0.018,
        };
      }),
    [count],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || p <= 0.005 || p >= 0.995) return;
    const g = 6.2;
    const fadeSc = p > 0.78 ? 1 - (p - 0.78) / 0.22 : 1;
    chips.forEach((ch, i) => {
      const x = origin[0] + ch.vx * p;
      const rawY = origin[1] + ch.vy * p - 0.5 * g * p * p;
      const y = rawY < floorY + 0.03 ? floorY + 0.03 + Math.abs(rawY - floorY) * 0.35 : rawY;
      const z = origin[2] + ch.vz * p;
      dummy.position.set(x, y, z);
      dummy.rotation.set(ch.rx * p, ch.ry * p, ch.rz * p);
      dummy.scale.set(ch.sc * 1.35 * fadeSc, ch.sc * 0.22 * fadeSc, ch.sc * fadeSc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [chips, origin, floorY, p, dummy]);

  if (p <= 0.005 || p >= 0.995) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow renderOrder={16}>
      <cylinderGeometry args={[0.95, 1.05, 0.4, 8]} />
      <meshStandardMaterial color="#eab308" roughness={0.55} metalness={0.08} />
    </instancedMesh>
  );
};
