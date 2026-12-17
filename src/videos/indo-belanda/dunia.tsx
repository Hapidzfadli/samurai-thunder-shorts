/* ================================================================== */
/* DUNIA 3D MULTI-LOKASI LUAS "INDONESIA MENJAJAH BELANDA" v5         */
/* UPGRADE RICKS CLIPS STYLE:                                         */
/*   - Laut Biru Berkilau (LautBiru) + Buih Putih (bukan lumpur!)     */
/*   - Hook 4-Shot: Dek Kapal Belanda Foreground (kontras gelap-terang)*/
/*     + Anjungan Haluan Jong Emas + Perbandingan Skala 80M vs 40M    */
/*   - 6 Lokasi Luas Berbeda dengan warna cerah kontras tinggi        */
/* ================================================================== */
import React, { useMemo, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import type { Vec3 } from "../../engine/types";
import {
  Bev,
  Warung,
  Spanduk,
  KursiPlastik,
  MejaPlastik,
  MotorMatic,
  LampuJalan,
  Jemuran,
  PotTanaman,
  SemakBergoyang,
  JalanModern,
  RumahMinimalis,
  MobilKenney,
  LatarJauh,
  Pemandangan,
} from "../../kits/kampung-modern";
import { Glb, canvasTex, rnd, clamp01, smooth } from "../uji-acuan/kit";
import { PapanTeks, Konfeti } from "../lompat-bareng/dunia";
import { DustBurst } from "../../engine/fx";

/** Arah matahari siang cerah dari depan-kiri-atas (ala Ricks Clips: wajah terang + bayangan tajam!) */
export const SUN_RICKS: Vec3 = [-0.46, 0.72, 0.52];

const FONT = "PoppinsXB, Arial Black, sans-serif";
const tulis = (c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, max?: number) => {
  c.fillStyle = col;
  c.font = `800 ${px}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(s, x, y, max);
};

/* ---------------------------------------------------------------- papan diegetik PoppinsXB */
export const drawBadge80m = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#b81e18";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffd84d";
  c.lineWidth = 22;
  c.strokeRect(14, 14, W - 28, H - 28);
  tulis(c, "JONG JAWA", W / 2, H * 0.30, 74, "#ffe98a", W - 70);
  tulis(c, "80 METER!", W / 2, H * 0.70, 118, "#ffffff", W - 70);
};

export const drawBadge40m = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#1c4a82";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ff8c2e";
  c.lineWidth = 22;
  c.strokeRect(14, 14, W - 28, H - 28);
  tulis(c, "KAPAL BELANDA", W / 2, H * 0.30, 66, "#ffd29a", W - 70);
  tulis(c, "40 METER", W / 2, H * 0.70, 108, "#ffffff", W - 70);
};

export const drawKoperasi = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#9e1c16";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffd44d";
  c.lineWidth = 22;
  c.strokeRect(18, 18, W - 36, H - 36);
  c.fillStyle = "#ffd44d";
  c.fillRect(44, H * 0.72, W - 88, 6);
  tulis(c, "KOPERASI REMPAH", W / 2, H * 0.28, 76, "#ffe896", W - 90);
  tulis(c, "NUSANTARA", W / 2, H * 0.54, 102, "#ffffff", W - 90);
  tulis(c, "CABANG AMSTERDAM · 1 KARUNG PALA = 1 PELABUHAN", W / 2, H * 0.85, 34, "#ffefc0", W - 80);
};

export const drawTanamPaksa = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fff8eb";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#c83218";
  c.fillRect(0, 0, W, H * 0.3);
  c.strokeStyle = "#1c2430";
  c.lineWidth = 14;
  c.strokeRect(8, 8, W - 16, H - 16);
  tulis(c, "TANAM PAKSA WAJIB", W / 2, H * 0.15, 58, "#fff6dc", W - 60);
  tulis(c, "TULIP & KEJU GOUDA", W / 2, H * 0.56, 72, "#162436", W - 60);
  tulis(c, "EKSPOR LANGSUNG KE BATAVIA", W / 2, H * 0.82, 42, "#c83218", W - 60);
};

export const drawKamusBelanda = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#12345a";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffd44d";
  c.lineWidth = 18;
  c.strokeRect(14, 14, W - 28, H - 28);
  tulis(c, "KAMUS BELANDA BARU", W / 2, H * 0.22, 62, "#ffe884", W - 70);
  tulis(c, "WARUNG · SOTO · SAMBAL", W / 2, H * 0.54, 60, "#ffffff", W - 70);
  tulis(c, '"IK MAU KE WARUNG BELI SOTO!"', W / 2, H * 0.82, 38, "#9ef0be", W - 70);
};

export const drawDemoRendang = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fffaf0";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#d42018";
  c.lineWidth = 20;
  c.strokeRect(14, 14, W - 28, H - 28);
  tulis(c, "BEBASIN RESEP", W / 2, H * 0.34, 86, "#d42018", W - 70);
  tulis(c, "RENDANG & SAMBAL!", W / 2, H * 0.72, 82, "#182230", W - 70);
};

export const drawDemoSambal = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#d42018";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffe855";
  c.lineWidth = 18;
  c.strokeRect(12, 12, W - 24, H - 24);
  tulis(c, "MERDEKA DEMI", W / 2, H * 0.34, 72, "#ffe855", W - 60);
  tulis(c, "SAMBAL TERASI!", W / 2, H * 0.72, 74, "#ffffff", W - 60);
};

/* ---------------------------------------------------------------- LAUT BIRU BERKILAU & BUIH PUTIH (BUKAN LUMPUR!) */
const texNormalLaut = () => {
  const S = 256;
  const h = new Float32Array(S * S);
  const waves = Array.from({ length: 14 }, (_, i) => ({
    kx: Math.round((rnd(i + 3) - 0.5) * 14),
    ky: Math.round((rnd(i * 2 + 5) - 0.5) * 14) || 1,
    a: 1 / (1 + i * 0.38),
    p: rnd(i * 3 + 1) * 6.28,
  }));
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let v = 0;
      for (const w of waves) v += w.a * Math.sin(((w.kx * x + w.ky * y) / S) * Math.PI * 2 + w.p);
      h[y * S + x] = v;
    }
  }
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)];
      const dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
      const n = new THREE.Vector3(-dx * 0.95, -dy * 0.95, 1).normalize();
      const o = (y * S + x) * 4;
      data[o] = (n.x * 0.5 + 0.5) * 255;
      data[o + 1] = (n.y * 0.5 + 0.5) * 255;
      data[o + 2] = (n.z * 0.5 + 0.5) * 255;
      data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
};

export const LautBiru: React.FC<{ f: number; y?: number; width?: number; length?: number }> = ({
  f,
  y = 0,
  width = 240,
  length = 280,
}) => {
  const water = useMemo(() => {
    const w = new Water(new THREE.PlaneGeometry(length, width, 1, 1), {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: texNormalLaut(),
      sunDirection: new THREE.Vector3(...SUN_RICKS).normalize(),
      sunColor: 0xfff8e6,
      waterColor: 0x116ec4,
      distortionScale: 2.1,
      fog: true,
      alpha: 0.92,
    });
    w.rotation.x = -Math.PI / 2;
    (w.material as THREE.ShaderMaterial).uniforms.size.value = 2.6;
    return w;
  }, [width, length]);
  (water.material as THREE.ShaderMaterial).uniforms.time.value = (f / 30) * 0.65;
  return (
    <group>
      <primitive object={water} position={[0, y, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y - 0.08, 0]}>
        <planeGeometry args={[length, width]} />
        <meshStandardMaterial color="#0d5296" roughness={0.45} />
      </mesh>
    </group>
  );
};

const FOAM_GEO = new THREE.IcosahedronGeometry(1, 1);
const FOAM_MAT = new THREE.MeshStandardMaterial({ color: "#eef8ff", roughness: 0.25, transparent: true, opacity: 0.92 });

export const BuihCipratan: React.FC<{ f: number; t0: number; at: Vec3; n: number; power: number; seed: number }> = ({
  f,
  t0,
  at,
  n,
  power,
  seed,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const t = (f - t0) / 30;
  const m = new THREE.Matrix4();
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * Math.PI * 2;
      const el = 0.45 + rnd(seed + i * 2.7) * 0.95;
      const v = power * (0.45 + rnd(seed + i * 4.1) * 0.8);
      const vx = Math.cos(a) * Math.cos(el) * v * 0.85;
      const vz = Math.sin(a) * Math.cos(el) * v * 0.65 + v * 0.3;
      const vy = Math.sin(el) * v * 1.25;
      const tt = Math.max(0, t - rnd(seed + i * 9.3) * 0.08);
      let y = at[1] + vy * tt - 4.9 * tt * tt;
      const landed = y < at[1];
      y = Math.max(at[1], y);
      const r =
        (0.025 + Math.pow(rnd(seed + i * 6.6), 2) * 0.075) *
        (landed ? 0.65 : 1) *
        (t < 0 ? 0 : 1) *
        (t > 2.0 ? 0 : 1);
      const stretch = landed ? 0.4 : 1 + Math.min(1.4, Math.abs(vy - 9.8 * tt) * 0.05);
      m.compose(
        new THREE.Vector3(at[0] + vx * tt, y, at[2] + vz * tt),
        new THREE.Quaternion(),
        new THREE.Vector3(r, r * stretch, r),
      );
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[FOAM_GEO, FOAM_MAT, n]} />;
};

export const MahkotaAir: React.FC<{ f: number; t0: number; at: Vec3; size?: number }> = ({ f, t0, at, size = 1 }) => {
  const t = (f - t0) / 30;
  if (t < 0 || t > 1.1) return null;
  const up = Math.sin(Math.min(1, t / 0.85) * Math.PI);
  const r = (0.9 + t * 2.4) * size;
  return (
    <mesh position={[at[0], at[1] + (1.3 * up * size) / 2, at[2]]} scale={[r, Math.max(0.02, 1.3 * up * size), r * 0.75]}>
      <cylinderGeometry args={[1.0, 0.72, 1, 36, 4, true]} />
      <meshStandardMaterial color="#e8f6ff" roughness={0.18} transparent opacity={0.78 * (1 - t / 1.1)} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

export const RiakPutih: React.FC<{ f: number; from: number; at: Vec3[]; period?: number }> = ({
  f,
  from,
  at,
  period = 34,
}) => {
  if (f < from) return null;
  return (
    <group>
      {at.map((p, i) =>
        [0, 1].map((k) => {
          const ph = (((f - from + i * 11 + k * period * 0.5) % period) + period) % period / period;
          const r = 0.6 + ph * 2.8;
          return (
            <mesh key={`${i}-${k}`} position={[p[0], p[1], p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.72, 1]}>
              <ringGeometry args={[0.84, 1.0, 36]} />
              <meshBasicMaterial color="#e6f7ff" transparent opacity={(1 - ph) * 0.65} depthWrite={false} />
            </mesh>
          );
        }),
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- tekstur bersama */
function useTexBersama() {
  return useMemo(() => {
    const paving = canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#b8ae9e";
        c.fillRect(0, 0, 512, 512);
        const cols = ["#d4c9b8", "#c2b6a4", "#dad0c0", "#aea290", "#cbc0ae"];
        for (let r = 0; r < 16; r++) {
          for (let k = 0; k < 8; k++) {
            const ox = (r % 2) * 32;
            c.fillStyle = cols[(r * 5 + k * 3) % cols.length];
            c.fillRect((k * 64 + ox) % 512 + 2, r * 32 + 2, 59, 27);
          }
        }
        for (let i = 0; i < 1200; i++) {
          c.fillStyle = rnd(i) > 0.5 ? "rgba(255,252,244,0.1)" : "rgba(40,34,26,0.08)";
          c.fillRect(rnd(i + 2) * 512, rnd(i + 5) * 512, 3, 3);
        }
      },
      [26, 16],
    );

    const plaza = canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#c4b8a4";
        c.fillRect(0, 0, 512, 512);
        for (let r = 0; r < 8; r++) {
          for (let k = 0; k < 8; k++) {
            c.fillStyle = (r + k) % 2 === 0 ? "#dcd2c0" : "#b5a892";
            c.fillRect(k * 64 + 2, r * 64 + 2, 60, 60);
          }
        }
      },
      [22, 22],
    );

    const bata = canvasTex(
      512,
      256,
      (c) => {
        c.fillStyle = "#5a3c2e";
        c.fillRect(0, 0, 512, 256);
        const cols = ["#9c543c", "#8c4834", "#aa6044", "#7e402e"];
        for (let r = 0; r < 8; r++) {
          for (let k = 0; k < 8; k++) {
            const ox = (r % 2) * 32;
            c.fillStyle = cols[(r * 3 + k) % cols.length];
            c.fillRect((k * 64 + ox) % 512 + 2, r * 32 + 2, 59, 27);
          }
        }
        const g = c.createLinearGradient(0, 150, 0, 256);
        g.addColorStop(0, "rgba(20,50,70,0)");
        g.addColorStop(1, "rgba(18,46,66,0.55)");
        c.fillStyle = g;
        c.fillRect(0, 150, 512, 106);
      },
      [24, 1],
    );

    return { paving, plaza, bata };
  }, []);
}

/* ---------------------------------------------------------------- helper properti hidup */
const KincirBelanda: React.FC<{ f: number; at: Vec3; rotY?: number; scale?: number; speed?: number }> = ({
  f,
  at,
  rotY = -0.35,
  scale = 1.25,
  speed = 0.038,
}) => {
  const spin = -f * speed;
  return (
    <group position={at} rotation={[0, rotY, 0]} scale={scale}>
      <Glb path="models/indo-belanda/kincir_angin.glb" scale={1.0} />
      <group position={[0, 5.3, 1.3]} rotation={[0, 0, spin]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.4, 12]} />
          <meshStandardMaterial color="#2b211a" roughness={0.65} />
        </mesh>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, i) => (
          <group key={i} rotation={[0, 0, ang]}>
            <Bev s={[0.13, 3.4, 0.09]} at={[0, 1.7, 0.12]} c="#4c2f1c" r={0.02} rough={0.78} />
            <Bev s={[0.64, 2.55, 0.03]} at={[0.36, 1.98, 0.14]} c="#f8eed6" r={0.015} rough={0.85} />
            {[0.9, 1.45, 2.0, 2.55, 3.1].map((ry, j) => (
              <Bev key={j} s={[0.72, 0.05, 0.055]} at={[0.36, ry, 0.16]} c="#5a3820" r={0.01} rough={0.8} shadow={false} />
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};

const BurungTerbang: React.FC<{ f: number; cy?: number }> = ({ f, cy = 10 }) => {
  const burung = [
    { r: 16, y: cy + 0.5, sp: 0.02, ph: 0.2, cx: -2, cz: -10 },
    { r: 20, y: cy + 2.0, sp: 0.016, ph: 1.8, cx: 4, cz: -12 },
    { r: 14, y: cy - 0.8, sp: 0.024, ph: 3.6, cx: -8, cz: -8 },
    { r: 22, y: cy + 3.0, sp: 0.015, ph: 4.9, cx: 8, cz: -14 },
  ];
  return (
    <group>
      {burung.map((b, i) => {
        const a = f * b.sp + b.ph;
        const x = b.cx + Math.cos(a) * b.r;
        const z = b.cz + Math.sin(a) * b.r * 0.6;
        const y = b.y + Math.sin(f * 0.09 + i) * 0.45;
        const flap = Math.sin(f * 0.38 + i * 1.7) * 0.55;
        return (
          <group key={i} position={[x, y, z]} rotation={[0, -a, 0]}>
            <mesh position={[-0.22, 0, 0]} rotation={[0, 0, flap]}>
              <boxGeometry args={[0.45, 0.04, 0.16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.6} />
            </mesh>
            <mesh position={[0.22, 0, 0]} rotation={[0, 0, -flap]}>
              <boxGeometry args={[0.45, 0.04, 0.16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const UapWarung: React.FC<{ f: number; at: Vec3 }> = ({ f, at }) => (
  <group position={at}>
    {[0, 1, 2, 3, 4].map((i) => {
      const ph = (((f * 0.035 + i * 0.2) % 1) + 1) % 1;
      const r = 0.14 + ph * 0.26;
      return (
        <mesh key={i} position={[Math.sin(f * 0.08 + i * 2) * 0.16, ph * 1.6, Math.cos(f * 0.07 + i) * 0.12]}>
          <sphereGeometry args={[r, 10, 8]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={(1 - ph) * 0.65} roughness={0.95} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* ================================================================== */
/* LOKASI 0: SAMUDRA BIRU CERAH — 4-SHOT HOOK GAYA RICKS CLIPS!       */
/* ================================================================== */
export const LokasiSamudra: React.FC<{ f: number; hookShot: 0 | 1 | 2 | 3; heroX: number }> = ({
  f,
  hookShot,
  heroX,
}) => {
  const bob = Math.sin(f * 0.09) * 0.08;
  const bobNL = Math.sin(f * 0.13) * 0.06;
  const pitch = Math.sin(f * 0.07) * 0.025;
  const jongZ = hookShot === 2 ? -10.8 : -12.2;
  const jongRotY = hookShot === 2 ? -0.16 : -0.26;
  const jongScale = hookShot === 2 ? 1.52 : 1.62;
  const deckX = hookShot === 2 ? heroX + 1.8 : heroX + 2.4;
  const deckZ = hookShot === 2 ? -6.5 : -7.0;
  const deckY = hookShot === 2 ? 3.60 + bob : 3.80 + bob;

  return (
    <group>
      {/* SAMUDRA BIRU BERKILAU 260×280 m (CRISP CERULEAN — BUKAN AIR PARIT COKELAT!) */}
      <LautBiru f={f} y={0.0} width={240} length={280} />
      <BurungTerbang f={f} cy={13} />

      {/* Pulau-pulau hijau jauh di cakrawala biru */}
      <mesh position={[-46, -1.5, -68]} scale={[28, 9, 14]} receiveShadow>
        <coneGeometry args={[1, 1.5, 7]} />
        <meshStandardMaterial color="#468256" roughness={0.9} />
      </mesh>
      <mesh position={[44, -1.2, -64]} scale={[34, 8, 16]} receiveShadow>
        <coneGeometry args={[1, 1.3, 8]} />
        <meshStandardMaterial color="#52905e" roughness={0.9} />
      </mesh>

      {/* SHOT 0A (0..72): DEK KAPAL BELANDA FOREGROUND GELAP-KONTRAS (GAYA "STRANGEST TREE OF WWI"!) */}
      {hookShot === 0 && (
        <group position={[0, bobNL, 0.45]} rotation={[Math.sin(f * 0.11) * 0.015, 0, Math.sin(f * 0.1) * 0.02]}>
          {/* Geladak kayu kokoh tempat Jan & Pieter berdiri (y=0.78) */}
          <Bev s={[4.4, 0.72, 2.8]} at={[0, 0.42, 0.1]} c="#6e472a" r={0.04} rough={0.85} />
          {/* Pagar gunwale depan gelap kontras setinggi pinggang Jan & Pieter (y=1.18) agar dada, tangan & wajah tampil utuh! */}
          <Bev s={[4.6, 0.44, 0.24]} at={[0, 0.96, 0.88]} c="#3c2414" r={0.03} rough={0.82} />
          <Bev s={[4.75, 0.10, 0.34]} at={[0, 1.22, 0.88]} c="#5a361e" r={0.03} rough={0.78} />
          {/* Tiang pagar & tong kayu pelaut di sudut foreground */}
          {[-1.7, -0.85, 0, 0.85, 1.7].map((rx, i) => (
            <Bev key={i} s={[0.14, 0.48, 0.28]} at={[rx, 0.98, 0.88]} c="#2c1a0e" r={0.02} rough={0.82} />
          ))}
          <mesh position={[-1.45, 1.0, 0.35]} castShadow>
            <cylinderGeometry args={[0.22, 0.24, 0.5, 14]} />
            <meshStandardMaterial color="#7d4f2a" roughness={0.82} />
          </mesh>
          {/* Bendera kecil Oranye-Putih-Biru Belanda di haluan kiri */}
          <mesh position={[-1.58, 1.95, 0.72]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 1.7, 8]} />
            <meshStandardMaterial color="#4a2e1a" roughness={0.8} />
          </mesh>
          <group position={[-1.88, 2.52, 0.72]} rotation={[0, Math.sin(f * 0.24) * 0.18, 0]}>
            <Bev s={[0.62, 0.12, 0.03]} at={[0, 0.12, 0]} c="#f26e1e" r={0.005} rough={0.7} shadow={false} />
            <Bev s={[0.62, 0.12, 0.03]} at={[0, 0.0, 0]} c="#ffffff" r={0.005} rough={0.7} shadow={false} />
            <Bev s={[0.62, 0.12, 0.03]} at={[0, -0.12, 0]} c="#1e52a8" r={0.005} rough={0.7} shadow={false} />
          </group>
        </group>
      )}

      {/* SHOT 0C (130..193): KAPAL BELANDA MUNGIL (40M) DI KANAN-DEPAN + BADGE UTUH DALAM BINGKAI! */}
      {hookShot === 2 && (
        <>
          <group position={[1.45, -0.08 + bobNL, 0.45]} rotation={[Math.sin(f * 0.11) * 0.04, -0.22, Math.sin(f * 0.12) * 0.05]}>
            <Glb path="models/indo-belanda/kapal_belanda.glb" scale={0.95} />
            <Bev s={[1.8, 0.12, 0.95]} at={[0.0, 0.94, 0.0]} c="#7d5230" r={0.02} rough={0.84} />
          </group>
          <PapanTeks position={[1.25, 2.75 + bobNL, 0.3]} rotY={-0.1} w={1.85} h={0.84} legs={0.05} draw={drawBadge40m} tiang="#1c4a82" />
          <PapanTeks position={[heroX + 1.5, 5.75 + bob, -7.2]} rotY={0.08} w={2.85} h={1.25} legs={0.05} draw={drawBadge80m} tiang="#b81e18" />
        </>
      )}

      {/* HERO KAPAL JONG JAWA RAKSASA (80M) BERLAYAR GAGAH DI SAMUDRA BIRU! */}
      <group position={[heroX, -0.25 + bob, jongZ]} rotation={[pitch, jongRotY, Math.sin(f * 0.06) * 0.02]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={jongScale} />
      </group>

      {/* ANJUNGAN HALUAN KAYU JATI & EMAS (100% di depan semua layar & tiang Jong — nol obyek memotong Laksamana!) */}
      <group position={[deckX, deckY, deckZ]}>
        <Bev s={[2.7, 0.22, 1.85]} at={[0, -0.11, 0]} c="#8a5228" r={0.03} rough={0.78} />
        <Bev s={[2.82, 0.10, 1.95]} at={[0, -0.02, 0]} c="#e8b838" r={0.02} rough={0.42} />
        {/* Pagar rendah ukiran merah-emas di tepi anjungan */}
        <Bev s={[2.75, 0.32, 0.12]} at={[0, 0.16, 0.88]} c="#a82018" r={0.02} rough={0.65} />
        <Bev s={[2.84, 0.08, 0.16]} at={[0, 0.35, 0.88]} c="#f2c648" r={0.02} rough={0.42} />
        {/* Jembatan penghubung pendek & penopang ke haluan Jong */}
        <Bev s={[1.8, 0.18, 2.8]} at={[0, -0.14, -2.1]} c="#7a4620" r={0.02} rough={0.82} />
        <Bev s={[0.24, 2.2, 0.24]} at={[-0.95, -1.2, -0.45]} c="#5a3418" r={0.02} rough={0.82} />
        <Bev s={[0.24, 2.2, 0.24]} at={[0.95, -1.2, -0.45]} c="#5a3418" r={0.02} rough={0.82} />
      </group>

      {/* Riak & Cipratan BUIH PUTIH ombak membelah haluan Jong */}
      <RiakPutih
        f={f}
        from={0}
        at={[
          [heroX + 6.4, 0.06, jongZ + 1.8],
          [heroX - 4.5, 0.06, jongZ + 1.2],
          [2.0, 0.06, 0.8],
        ]}
        period={28}
      />
      {[0, 36, 72, 108, 144, 180, 216].map((t0, i) => (
        <BuihCipratan key={i} f={f} t0={t0} at={[heroX + 5.8, 0.12, jongZ + 2.2]} n={55} power={3.6} seed={10 + i * 7} />
      ))}

      {/* ARMADA 4 KAPAL JONG PENDAMPING FORMASI V DI LAUTAN BIRU LUAS! */}
      {[
        { dx: -13.5, z: -20, s: 1.28, ph: 1 },
        { dx: 13.5, z: -21, s: 1.24, ph: 2 },
        { dx: -23, z: -32, s: 1.18, ph: 3 },
        { dx: 23, z: -33, s: 1.15, ph: 4 },
      ].map((k, i) => (
        <group
          key={i}
          position={[heroX * 0.7 + k.dx, -0.2 + Math.sin(f * 0.08 + k.ph) * 0.12, k.z]}
          rotation={[0, -0.22, Math.sin(f * 0.05 + k.ph) * 0.02]}
        >
          <Glb path="models/indo-belanda/kapal_jong.glb" scale={k.s} />
        </group>
      ))}
    </group>
  );
};

/* ================================================================== */
/* LOKASI 1: PELABUHAN AMSTERDAM — KAPAL JONG MENDARAT DI LAUT BIRU!  */
/* ================================================================== */
export const LokasiPelabuhan: React.FC<{
  f: number;
  start: number;
  dockHit: number;
  koperasiOn: number;
  palaStart: number;
}> = ({ f, start, dockHit, koperasiOn, palaStart }) => {
  const { paving, bata } = useTexBersama();
  const arrT = smooth((f - start) / Math.max(1, dockHit - start));
  const shipX = -10.5 + arrT * 9.2;
  const shipZ = -22.0 + arrT * 17.2;
  const shipRotY = (1 - arrT) * 0.45 + 0.05;
  const shipBob = Math.sin(f * 0.07) * 0.09;

  const plankT = smooth((f - dockHit) / 16);
  const pT = (f - palaStart) / 34;
  const palaShow = pT >= 0 && pT <= 1.2;
  const pU = clamp01(pT);

  return (
    <group>
      <Pemandangan
        f={f}
        pusat={[0, 4]}
        datar={44}
        kosong={[[-55, 55, -40, 14]]}
        rumput={2200}
        pohon={[
          { jenis: "stylized", at: [-24, 0, -18], scale: 1.3 },
          { jenis: "tropis", at: [24, 0, -18], scale: 1.3 },
          { jenis: "kelapa", at: [-18, 0, 5], scale: 1.1 },
          { jenis: "kelapa", at: [18, 0, 5], rotY: 2.0, scale: 1.1 },
        ]}
      />
      <LatarJauh z={-38} x0={-55} x1={55} seed={21} />
      <BurungTerbang f={f} cy={12} />

      {/* Teluk Pelabuhan Amsterdam — AIR LAUT BIRU BERKILAU! */}
      <group position={[0, 0, -19]}>
        <LautBiru f={f} y={0.06} width={38} length={240} />
      </group>

      {/* Dermaga Pelabuhan Batu Paving Cerah */}
      <mesh position={[0, 0.28, 5.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 14]} />
        <meshStandardMaterial map={paving} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.02, -1.55]} receiveShadow castShadow>
        <boxGeometry args={[100, 0.56, 0.45]} />
        <meshStandardMaterial map={bata} roughness={0.84} />
      </mesh>
      <Bev s={[100, 0.12, 0.5]} at={[0, 0.32, -1.52]} c="#dfd4c0" r={0.03} rough={0.76} shadow={false} />
      {[-14, -8, -2, 4, 10, 16].map((x, i) => (
        <mesh key={i} position={[x, 0.56, -1.4]} castShadow>
          <cylinderGeometry args={[0.12, 0.15, 0.46, 12]} />
          <meshStandardMaterial color="#2a2d34" roughness={0.48} metalness={0.45} />
        </mesh>
      ))}
      <LampuJalan position={[-10.5, 0.28, -1.1]} />
      <LampuJalan position={[9.5, 0.28, -1.1]} />

      {/* Rumah Kanal & Kincir Amsterdam */}
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-20.5, 0.28, -1.0]} rotation={[0, 0.5, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-17.2, 0.28, 1.8]} rotation={[0, 0.5, 0]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[17.5, 0.28, -0.5]} rotation={[0, -0.45, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[21.0, 0.28, 2.2]} rotation={[0, -0.45, 0]} scale={1.15} />
      <KincirBelanda f={f} at={[24.0, 0.04, -14.0]} rotY={-0.6} scale={1.35} />
      <KincirBelanda f={f} at={[-25.0, 0.04, -15.5]} rotY={0.5} scale={1.3} />

      {/* HERO KAPAL JONG BERLAYAR MASUK & MENDARAT */}
      <group position={[shipX, -0.1 + shipBob, shipZ]} rotation={[0, shipRotY, Math.sin(f * 0.05) * 0.022]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.25} />
      </group>
      <group position={[-17 + arrT * 5, -0.15 + shipBob, -19 + arrT * 4]} rotation={[0, 0.22, 0]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.08} />
      </group>
      <group position={[14 - arrT * 3, -0.15 + shipBob, -21 + arrT * 3]} rotation={[0, -0.25, 0]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.05} />
      </group>

      {/* JEMBATAN KAYU MENDARAT */}
      {plankT > 0.02 && (
        <group position={[-0.6, 0.34, -1.6]} rotation={[-(1 - plankT) * 1.15, 0, 0]}>
          <Bev s={[1.5, 0.14, 3.8]} at={[0, 0.45, -1.5]} c="#825028" r={0.03} rough={0.8} rot={[0.22, 0, 0]} />
          <Bev s={[0.1, 0.65, 3.6]} at={[-0.7, 0.85, -1.5]} c="#5a3418" r={0.02} rough={0.8} rot={[0.22, 0, 0]} />
          <Bev s={[0.1, 0.65, 3.6]} at={[0.7, 0.85, -1.5]} c="#5a3418" r={0.02} rough={0.8} rot={[0.22, 0, 0]} />
        </group>
      )}

      {/* Riak & Cipratan BUIH PUTIH (BUKAN LUMPUR!) */}
      <RiakPutih f={f} from={start} at={[[shipX + 3.5, 0.09, shipZ + 1.5], [shipX - 2.5, 0.09, shipZ]]} period={30} />
      <BuihCipratan f={f} t0={dockHit - 6} at={[-0.5, 0.12, -2.5]} n={120} power={4.8} seed={81} />
      <MahkotaAir f={f} t0={dockHit - 6} at={[-0.5, 0.08, -2.5]} size={1.9} />
      {f >= dockHit && f < dockHit + 36 && (
        <DustBurst origin={[-0.6, 0.38, -1.2]} progress={(f - dockHit) / 36} radius={2.4} size={1.1} seed={19} color="#ffffff" />
      )}

      {/* MARKAS KOPERASI REMPAH NUSANTARA */}
      {koperasiOn > 0.02 && (
        <group position={[-6.4, 0.28, 0.65]} scale={[koperasiOn, koperasiOn, koperasiOn]}>
          <PapanTeks position={[0, 0, 0]} rotY={0.22} w={2.85} h={1.35} legs={1.25} draw={drawKoperasi} tiang="#4a2c18" />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[-0.9, 0, 0.55]} rotation={[0, 0.3, 0]} scale={1.0} />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[0.1, 0, 0.65]} rotation={[0, -0.4, 0]} scale={0.96} />
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[1.05, 0, 0.45]} rotation={[0, -0.2, 0]} scale={0.92} />
          <Glb path="models/kit/gaya-acuan/drum.glb" position={[-1.65, 0, 0.3]} scale={0.9} />
        </group>
      )}
      {palaShow && (
        <group position={[-5.4 + pU * 2.6, 0.9 + 4 * 1.75 * pU * (1 - pU), 1.4 + pU * 0.55]} rotation={[pU * 5, pU * 3, 0]}>
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" scale={0.72} />
        </group>
      )}
    </group>
  );
};

/* ================================================================== */
/* LOKASI 2: PERKEBUNAN POLDER BELANDA — LADANG TULIP & KEJU LUAS!    */
/* ================================================================== */
export const LokasiLadangTulip: React.FC<{ f: number; start: number; end: number }> = ({ f, start, end }) => {
  const cartT = smooth((f - start) / Math.max(1, end - start));
  const cartX = -10 + cartT * 20;
  const cols = ["#f02c24", "#ffd028", "#ff6e20", "#f0447c", "#ffffff"];

  return (
    <group>
      <Pemandangan
        f={f}
        pusat={[0, 0]}
        datar={55}
        kosong={[[-28, 28, -22, 12]]}
        rumput={3800}
        pohon={[
          { jenis: "stylized", at: [-28, 0, -18], scale: 1.4 },
          { jenis: "stylized", at: [-18, 0, -24], scale: 1.3 },
          { jenis: "tropis", at: [20, 0, -22], scale: 1.35 },
          { jenis: "stylized", at: [30, 0, -14], scale: 1.4 },
          { jenis: "stylized", at: [-26, 0, 8], scale: 1.2 },
          { jenis: "tropis", at: [26, 0, 9], scale: 1.25 },
        ]}
      />
      <BurungTerbang f={f} cy={12} />

      {/* 4 KINCIR ANGIN BELANDA BERPUTAR DI CAKRAWALA */}
      <KincirBelanda f={f} at={[-14, 0, -14]} rotY={0.3} scale={1.38} speed={0.036} />
      <KincirBelanda f={f} at={[13, 0, -15]} rotY={-0.35} scale={1.42} speed={0.04} />
      <KincirBelanda f={f} at={[27, 0, -23]} rotY={-0.5} scale={1.3} speed={0.03} />
      <KincirBelanda f={f} at={[-28, 0, -24]} rotY={0.45} scale={1.25} speed={0.032} />

      <mesh position={[0, 0.03, 4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 3.6]} />
        <meshStandardMaterial color="#bfa074" roughness={0.92} />
      </mesh>

      {/* 6 LAJUR BUNGA TULIP WARNA CERAH */}
      {[-12, -7.5, -3.0, 1.5, 6.0, 10.5].map((bx, bi) => (
        <group key={bi} position={[bx, 0, -4.5]}>
          <Bev s={[3.6, 0.16, 12.5]} at={[0, 0.08, 0]} c="#4c3320" r={0.05} rough={0.95} />
          {[-4.8, -2.8, -0.8, 1.2, 3.2, 4.8].map((tz, ti) => (
            <group key={ti} position={[0, 0.16, tz]}>
              {[-1.2, -0.4, 0.4, 1.2].map((tx, xi) => (
                <group key={xi} position={[tx, 0, (xi % 2) * 0.25]}>
                  <mesh position={[0, 0.18, 0]} castShadow>
                    <cylinderGeometry args={[0.025, 0.03, 0.36, 6]} />
                    <meshStandardMaterial color="#3c8a32" roughness={0.78} />
                  </mesh>
                  <mesh position={[0, 0.4, 0]} castShadow>
                    <sphereGeometry args={[0.115, 10, 8]} />
                    <meshStandardMaterial color={cols[bi % cols.length]} roughness={0.38} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      ))}

      <PapanTeks position={[-1.0, 0.02, -0.7]} rotY={0.08} w={2.75} h={1.28} legs={1.25} draw={drawTanamPaksa} tiang="#5a3820" />

      {/* GUDANG KEJU & TUMPUKAN PETI EKSPOR */}
      <group position={[5.6, 0, 1.3]}>
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[0, 0, 0]} rotation={[0, -0.2, 0]} scale={1.1} />
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[1.1, 0, -0.3]} rotation={[0, 0.25, 0]} scale={1.0} />
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[0.45, 0.72, -0.15]} rotation={[0, 0.1, 0]} scale={0.9} />
        {[
          [-0.9, 0.15, 0.6, 0.34],
          [-0.4, 0.15, 0.85, 0.32],
          [-0.65, 0.42, 0.72, 0.28],
          [0.0, 0.86, 0.05, 0.28],
          [1.0, 0.78, -0.25, 0.26],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <cylinderGeometry args={[r, r, 0.24, 18]} />
            <meshStandardMaterial color={i % 2 ? "#ffd428" : "#f2aa18"} roughness={0.38} />
          </mesh>
        ))}
      </group>

      {/* Gerobak kayu keju bergerak */}
      <group position={[cartX, 0.04, 4.4]}>
        <Bev s={[2.6, 0.55, 1.4]} at={[0, 0.65, 0]} c="#84522a" r={0.05} rough={0.82} />
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[-0.4, 0.92, 0]} scale={0.75} />
        <mesh position={[0.6, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.24, 16]} />
          <meshStandardMaterial color="#ffd428" roughness={0.38} />
        </mesh>
        {[-0.9, 0.9].map((wx) =>
          [-0.78, 0.78].map((wz) => (
            <mesh key={`${wx}${wz}`} position={[wx, 0.35, wz]} rotation={[Math.PI / 2, 0, -cartT * 18]} castShadow>
              <cylinderGeometry args={[0.35, 0.35, 0.12, 14]} />
              <meshStandardMaterial color="#3c2614" roughness={0.8} />
            </mesh>
          )),
        )}
      </group>

      {/* Roda keju Gouda melayang parabolik ke arah gerobak ekspor (khusus sisi kanan dekat Pieter!) */}
      {[0, 1, 2].map((k) => {
        const ph = ((((f - start + k * 14) % 42) + 42) % 42) / 42;
        const kx = 5.6 - ph * 2.1;
        const kz = 1.4 + ph * 2.2;
        const ky = 1.0 + 4 * 2.0 * ph * (1 - ph);
        return (
          <mesh key={k} position={[kx, ky, kz]} rotation={[ph * 6, ph * 4, ph * 3]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.2, 16]} />
            <meshStandardMaterial color="#ffda32" roughness={0.36} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================================================================== */
/* LOKASI 3: TAMAN KINCIR ANGIN BELANDA + POS RONDA ASLI!             */
/* ================================================================== */
export const LokasiPosRonda: React.FC<{ f: number }> = ({ f }) => {
  const { paving } = useTexBersama();
  return (
    <group>
      <Pemandangan
        f={f}
        pusat={[0, 0]}
        datar={48}
        kosong={[[-22, 22, -16, 12]]}
        rumput={3200}
        pohon={[
          { jenis: "stylized", at: [-14, 0, -10], scale: 1.35 },
          { jenis: "tropis", at: [14, 0, -12], scale: 1.3 },
          { jenis: "kelapa", at: [-8.5, 0, -4], scale: 1.15 },
          { jenis: "kelapa", at: [11.5, 0, 2], rotY: 2.1, scale: 1.1 },
        ]}
      />
      <LatarJauh z={-34} x0={-50} x1={50} seed={33} />
      <BurungTerbang f={f} cy={12} />

      <mesh position={[0, 0.04, 2.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 6.5]} />
        <meshStandardMaterial map={paving} roughness={0.82} />
      </mesh>

      <KincirBelanda f={f} at={[2.4, 0.02, -4.8]} rotY={-0.22} scale={1.55} speed={0.045} />
      <KincirBelanda f={f} at={[-16.0, 0.02, -18.0]} rotY={0.3} scale={1.25} speed={0.03} />

      <group position={[-1.4, 0.04, 0.4]}>
        <Glb path="models/kit/kampung/pos_ronda.glb" position={[0, 0, 0]} rotation={[0, 0.12, 0]} scale={0.82} />
        <Spanduk f={f} teks="POS RONDA AMSTERDAM" sub="WAJIB JAGA MALAM · RT 01 BELANDA" position={[0.1, 0, 1.55]} rotY={0.08} w={2.75} h={0.76} tiang={2.35} />
        <KursiPlastik position={[-1.7, 0, 1.0]} rotY={0.5} warna="#e2362a" />
        <KursiPlastik position={[1.8, 0, 1.1]} rotY={-0.5} warna="#2872c8" />
        <MotorMatic position={[2.6, 0, 1.4]} rotY={-0.55} warna="#d62824" />
        <Jemuran f={f} position={[-3.4, 0, -0.5]} rotY={0.35} />
      </group>
      <SemakBergoyang f={f} position={[-4.5, 0.04, 4.2]} />
      <SemakBergoyang f={f} position={[4.5, 0.04, 4.0]} warna="#5aa448" />
    </group>
  );
};

/* ================================================================== */
/* LOKASI 4: JALAN KULINER SENJA "PECEL LELE VAN AMSTERDAM" + KAMUS!  */
/* ================================================================== */
export const LokasiKulinerSenja: React.FC<{ f: number }> = ({ f }) => {
  return (
    <group>
      <Pemandangan
        f={f}
        pusat={[0, 0]}
        datar={46}
        kosong={[[-45, 45, -18, 18]]}
        rumput={1800}
        pohon={[
          { jenis: "kelapa", at: [-14, 0, -4], scale: 1.15 },
          { jenis: "tropis", at: [14, 0, -5], scale: 1.2 },
          { jenis: "stylized", at: [-20, 0, -14], scale: 1.25 },
          { jenis: "stylized", at: [20, 0, -14], scale: 1.25 },
        ]}
      />
      <LatarJauh z={-30} x0={-50} x1={50} seed={45} />

      <JalanModern z={5.4} panjang={90} lebar={5.4} />
      <LampuJalan position={[-7.5, 0, 2.2]} />
      <LampuJalan position={[7.5, 0, 2.2]} />
      <LampuJalan position={[-15.5, 0, 2.2]} />
      <LampuJalan position={[15.5, 0, 2.2]} />

      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-11.5, 0, -7.2]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-7.6, 0, -7.2]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[8.0, 0, -7.2]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[11.8, 0, -7.2]} scale={1.15} />
      <RumahMinimalis position={[-10, 0, 14.5]} rotY={Math.PI} cat="#f4eee4" aksen="#8a5a32" lantai={2} nomor="21" f={f} detail={false} />
      <RumahMinimalis position={[10, 0, 14.5]} rotY={Math.PI} cat="#eaeef2" aksen="#5a3a2a" lantai={2} nomor="23" f={f} detail={false} />
      <MobilKenney jenis="sedan" position={[-12, 0, 9.8]} rotY={Math.PI / 2} />

      <group position={[-2.2, 0.04, -0.6]}>
        <Warung position={[0, 0, 0]} rotY={0.08} f={f} />
        <Spanduk
          f={f}
          teks="PECEL LELE VAN AMSTERDAM"
          sub="SOTO · RENDANG · SAMBAL TERASI"
          position={[0.05, 0, 1.48]}
          rotY={0.08}
          w={3.6}
          h={0.88}
          tiang={2.95}
        />
        <MejaPlastik position={[2.25, 0, 1.4]} />
        <KursiPlastik position={[1.55, 0, 1.5]} rotY={0.6} warna="#e2362a" />
        <KursiPlastik position={[2.95, 0, 1.45]} rotY={-0.6} warna="#2872c8" />
        <MejaPlastik position={[-2.3, 0, 1.5]} />
        <KursiPlastik position={[-2.95, 0, 1.6]} rotY={0.5} warna="#2f964e" />
        <MotorMatic position={[-3.7, 0, 2.0]} rotY={0.4} warna="#d62824" />
        <Glb path="models/kit/food/CookingPot_Soup.glb" position={[2.15, 0.72, 1.35]} scale={0.75} />
        <Glb path="models/kit/food/Plate.glb" position={[2.45, 0.72, 1.5]} scale={0.72} />
        <UapWarung f={f} at={[2.15, 0.96, 1.35]} />
      </group>

      <PapanTeks position={[4.15, 0.04, 0.2]} rotY={-0.16} w={2.75} h={1.32} legs={1.2} draw={drawKamusBelanda} tiang="#2c3e50" />
      <PotTanaman position={[0.4, 0.04, 2.2]} jenis="bunga" />
      <SemakBergoyang f={f} position={[-6.5, 0.04, 2.5]} />
      <SemakBergoyang f={f} position={[7.2, 0.04, 2.6]} warna="#5aa448" />
    </group>
  );
};

/* ================================================================== */
/* LOKASI 5: ALUN-ALUN MERDEKA DAM SQUARE AMSTERDAM — REVOLUSI!       */
/* ================================================================== */
export const LokasiAlunAlunMerdeka: React.FC<{ f: number; demoOn: number; konfetiStart: number }> = ({
  f,
  demoOn,
  konfetiStart,
}) => {
  const { plaza } = useTexBersama();
  return (
    <group>
      <Pemandangan
        f={f}
        pusat={[0, 0]}
        datar={55}
        kosong={[[-48, 48, -32, 26]]}
        rumput={2000}
        pohon={[
          { jenis: "stylized", at: [-24, 0, -16], scale: 1.35 },
          { jenis: "stylized", at: [24, 0, -16], scale: 1.35 },
          { jenis: "kelapa", at: [-18, 0, 8], scale: 1.15 },
          { jenis: "kelapa", at: [18, 0, 8], rotY: 2.2, scale: 1.15 },
        ]}
      />
      <LatarJauh z={-38} x0={-60} x1={60} seed={55} />
      <BurungTerbang f={f} cy={13} />

      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[72, 56]} />
        <meshStandardMaterial map={plaza} roughness={0.78} />
      </mesh>

      <group position={[0, 0.05, -16.5]}>
        <Bev s={[24, 8.2, 6.5]} at={[0, 4.1, 0]} c="#e4d8c4" r={0.08} rough={0.8} />
        <Bev s={[25.2, 0.65, 7.0]} at={[0, 8.4, 0]} c="#c4b59c" r={0.05} rough={0.78} />
        <mesh position={[0, 10.1, 2.2]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[4.8, 2.8, 4]} />
          <meshStandardMaterial color="#d2c3aa" roughness={0.8} />
        </mesh>
        <mesh position={[0, 11.2, 0]} castShadow>
          <cylinderGeometry args={[2.1, 2.4, 3.2, 12]} />
          <meshStandardMaterial color="#e0d3bc" roughness={0.78} />
        </mesh>
        <mesh position={[0, 13.6, 0]} castShadow>
          <sphereGeometry args={[2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#38725c" roughness={0.5} metalness={0.2} />
        </mesh>
        {[-9, -6, -3, 0, 3, 6, 9].map((wx, i) => (
          <group key={i}>
            <Bev s={[1.3, 2.2, 0.25]} at={[wx, 2.3, 3.25]} c="#283e56" r={0.03} rough={0.22} />
            <Bev s={[1.3, 2.0, 0.25]} at={[wx, 5.8, 3.25]} c="#283e56" r={0.03} rough={0.22} />
          </group>
        ))}
      </group>

      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-17.5, 0.05, -10.5]} rotation={[0, 0.45, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-19.5, 0.05, -4.5]} rotation={[0, 0.65, 0]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[17.5, 0.05, -10.5]} rotation={[0, -0.45, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[19.5, 0.05, -4.5]} rotation={[0, -0.65, 0]} scale={1.15} />
      <LampuJalan position={[-10, 0.05, -6]} />
      <LampuJalan position={[10, 0.05, -6]} />
      <LampuJalan position={[-10, 0.05, 6]} />
      <LampuJalan position={[10, 0.05, 6]} />

      <group position={[2.25, 0.05, 2.2]}>
        <MejaPlastik position={[0, 0, 0]} />
        <Glb path="models/kit/food/Plate.glb" position={[0, 0.72, 0]} scale={0.78} />
        <Glb path="models/kit/food/Steak.glb" position={[0, 0.76, 0]} scale={0.62} />
        <UapWarung f={f} at={[0, 0.85, 0]} />
      </group>

      {demoOn > 0.02 && (
        <>
          <group position={[0.0, 0.05 + Math.abs(Math.sin(f * 0.28)) * 0.16, -0.8]} rotation={[0, 0, Math.sin(f * 0.28) * 0.06]} scale={[demoOn, demoOn, demoOn]}>
            <PapanTeks position={[0, 0, 0]} w={3.05} h={1.08} legs={1.95} draw={drawDemoRendang} tiang="#6a4420" />
          </group>
          <group position={[-4.4, 0.05 + Math.abs(Math.sin(f * 0.26 + 1)) * 0.14, 0.5]} rotation={[0, 0.25, Math.sin(f * 0.26 + 1) * 0.05]} scale={[demoOn, demoOn, demoOn]}>
            <PapanTeks position={[0, 0, 0]} w={2.45} h={0.92} legs={1.75} draw={drawDemoSambal} tiang="#6a4420" />
          </group>
          <group position={[4.4, 0.05 + Math.abs(Math.sin(f * 0.26 + 2)) * 0.14, 0.5]} rotation={[0, -0.25, Math.sin(f * 0.26 + 2) * 0.05]} scale={[demoOn, demoOn, demoOn]}>
            <PapanTeks position={[0, 0, 0]} w={2.45} h={0.92} legs={1.75} draw={drawDemoSambal} tiang="#6a4420" />
          </group>
        </>
      )}

      <Konfeti f={f} t0={konfetiStart} pusat={[0, 0.6, 1.5]} lebar={16} />
      {f >= konfetiStart && f < konfetiStart + 36 && (
        <>
          <DustBurst origin={[-3.2, 0.2, 2.4]} progress={(f - konfetiStart) / 36} radius={2.0} size={1.0} seed={11} color="#fff0c0" />
          <DustBurst origin={[3.2, 0.2, 2.4]} progress={(f - konfetiStart) / 36} radius={2.0} size={1.0} seed={22} color="#fff0c0" />
        </>
      )}
    </group>
  );
};
