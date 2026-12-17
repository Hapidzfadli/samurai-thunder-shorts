/* ================================================================== */
/* DUNIA 3D MULTI-LOKASI LUAS "INDONESIA MENJAJAH BELANDA" v4         */
/* 6 LOKASI TERPISAH YANG MASING-MASING LUAS & BERBEDA TOTAL:         */
/*   0. Samudra Luas Abad 16 (Armada 5 Jong berlayar cepat!)          */
/*   1. Pelabuhan Amsterdam (Jong berlayar masuk + jembatan turun!)   */
/*   2. Perkebunan Polder Belanda (Ladang tulip tak berujung + keju!) */
/*   3. Taman Kincir Angin & Pos Ronda Amsterdam                      */
/*   4. Jalan Kuliner Senja "Pecel Lele Van Amsterdam" + Kamus        */
/*   5. Alun-Alun Merdeka Dam Square & Istana Kerajaan Belanda        */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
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
import { Glb, SUN_DIR, canvasTex, rnd, Cipratan, Mahkota, clamp01, smooth } from "../uji-acuan/kit";
import { AirParit, Riak } from "../uji-acuan/alam";
import { PapanTeks, Konfeti } from "../lompat-bareng/dunia";
import { DustBurst } from "../../engine/fx";

const FONT = "PoppinsXB, Arial Black, sans-serif";
const tulis = (c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, max?: number) => {
  c.fillStyle = col;
  c.font = `800 ${px}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(s, x, y, max);
};

/* ---------------------------------------------------------------- papan diegetik PoppinsXB */
export const drawKoperasi = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#8a1c18";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#f4cb5c";
  c.lineWidth = 22;
  c.strokeRect(18, 18, W - 36, H - 36);
  c.fillStyle = "#f4cb5c";
  c.fillRect(44, H * 0.72, W - 88, 6);
  tulis(c, "KOPERASI REMPAH", W / 2, H * 0.28, 76, "#ffe896", W - 90);
  tulis(c, "NUSANTARA", W / 2, H * 0.54, 102, "#ffffff", W - 90);
  tulis(c, "CABANG AMSTERDAM · 1 KARUNG PALA = 1 PELABUHAN", W / 2, H * 0.85, 34, "#ffefc0", W - 80);
};

export const drawTanamPaksa = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f7f0e0";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#b8361c";
  c.fillRect(0, 0, W, H * 0.3);
  c.strokeStyle = "#2a2420";
  c.lineWidth = 14;
  c.strokeRect(8, 8, W - 16, H - 16);
  tulis(c, "TANAM PAKSA WAJIB", W / 2, H * 0.15, 58, "#fff6dc", W - 60);
  tulis(c, "TULIP & KEJU GOUDA", W / 2, H * 0.56, 72, "#1e2a38", W - 60);
  tulis(c, "EKSPOR LANGSUNG KE BATAVIA", W / 2, H * 0.82, 42, "#b8361c", W - 60);
};

export const drawKamusBelanda = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#16304c";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#f4cb5c";
  c.lineWidth = 18;
  c.strokeRect(14, 14, W - 28, H - 28);
  tulis(c, "KAMUS BELANDA BARU", W / 2, H * 0.22, 62, "#ffe884", W - 70);
  tulis(c, "WARUNG · SOTO · SAMBAL", W / 2, H * 0.54, 60, "#ffffff", W - 70);
  tulis(c, '"IK MAU KE WARUNG BELI SOTO!"', W / 2, H * 0.82, 38, "#9ce8b8", W - 70);
};

export const drawDemoRendang = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fff8e4";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#cc221c";
  c.lineWidth = 20;
  c.strokeRect(14, 14, W - 28, H - 28);
  tulis(c, "BEBASIN RESEP", W / 2, H * 0.34, 86, "#cc221c", W - 70);
  tulis(c, "RENDANG & SAMBAL!", W / 2, H * 0.72, 82, "#1c2432", W - 70);
};

export const drawDemoSambal = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#c82218";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#ffe866";
  c.lineWidth = 18;
  c.strokeRect(12, 12, W - 24, H - 24);
  tulis(c, "MERDEKA DEMI", W / 2, H * 0.34, 72, "#ffe866", W - 60);
  tulis(c, "SAMBAL TERASI!", W / 2, H * 0.72, 74, "#ffffff", W - 60);
};

/* ---------------------------------------------------------------- tekstur bersama */
function useTexBersama() {
  return useMemo(() => {
    const paving = canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#a89c8a";
        c.fillRect(0, 0, 512, 512);
        const cols = ["#c4b7a2", "#b3a590", "#cabda8", "#9f927e", "#bcaf9a"];
        for (let r = 0; r < 16; r++) {
          for (let k = 0; k < 8; k++) {
            const ox = (r % 2) * 32;
            c.fillStyle = cols[(r * 5 + k * 3) % cols.length];
            c.fillRect((k * 64 + ox) % 512 + 2, r * 32 + 2, 59, 27);
          }
        }
        for (let i = 0; i < 1200; i++) {
          c.fillStyle = rnd(i) > 0.5 ? "rgba(255,248,232,0.09)" : "rgba(45,32,20,0.09)";
          c.fillRect(rnd(i + 2) * 512, rnd(i + 5) * 512, 3, 3);
        }
      },
      [26, 16],
    );

    const plaza = canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#b8ab96";
        c.fillRect(0, 0, 512, 512);
        for (let r = 0; r < 8; r++) {
          for (let k = 0; k < 8; k++) {
            c.fillStyle = (r + k) % 2 === 0 ? "#cfc3ae" : "#a89a84";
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
        const cols = ["#8f4e38", "#7e4230", "#9c5840", "#723b2a"];
        for (let r = 0; r < 8; r++) {
          for (let k = 0; k < 8; k++) {
            const ox = (r % 2) * 32;
            c.fillStyle = cols[(r * 3 + k) % cols.length];
            c.fillRect((k * 64 + ox) % 512 + 2, r * 32 + 2, 59, 27);
          }
        }
        const g = c.createLinearGradient(0, 150, 0, 256);
        g.addColorStop(0, "rgba(30,45,25,0)");
        g.addColorStop(1, "rgba(26,42,22,0.72)");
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
            <Bev s={[0.64, 2.55, 0.03]} at={[0.36, 1.98, 0.14]} c="#f2e2c0" r={0.015} rough={0.85} />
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
              <meshStandardMaterial color="#f5f2ea" roughness={0.7} />
            </mesh>
            <mesh position={[0.22, 0, 0]} rotation={[0, 0, -flap]}>
              <boxGeometry args={[0.45, 0.04, 0.16]} />
              <meshStandardMaterial color="#f5f2ea" roughness={0.7} />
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
          <meshStandardMaterial color="#fff8e8" transparent opacity={(1 - ph) * 0.6} roughness={0.95} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* ================================================================== */
/* LOKASI 0: SAMUDRA LUAS ABAD 16 — ARMADA 5 KAPAL JONG BERLAYAR!     */
/* ================================================================== */
export const LokasiSamudra: React.FC<{ f: number; dur: number }> = ({ f, dur }) => {
  const prog = clamp01(f / Math.max(1, dur));
  // Hero Kapal Jong Jawa (skala raksasa 1.45x) MELAJU KENCANG membelah ombak (+x)!
  const heroX = -11.0 + prog * 17.5;
  const bob = Math.sin(f * 0.09) * 0.16;
  const pitch = Math.sin(f * 0.07) * 0.035;
  const nlX = heroX + 7.2; // Kapal Belanda kecil tepat di sampingnya sebagai pembanding skala 2x!

  return (
    <group>
      {/* Samudra Luas Reflektif 220×220 m */}
      <AirParit f={f} y={0.0} width={220} sun={SUN_DIR} />
      <BurungTerbang f={f} cy={12} />

      {/* Pulau-pulau & daratan Eropa jauh di cakrawala */}
      <mesh position={[-42, -1.5, -62]} scale={[26, 9, 14]} receiveShadow>
        <coneGeometry args={[1, 1.5, 7]} />
        <meshStandardMaterial color="#587a58" roughness={0.92} />
      </mesh>
      <mesh position={[38, -1.2, -58]} scale={[32, 7, 16]} receiveShadow>
        <coneGeometry args={[1, 1.3, 8]} />
        <meshStandardMaterial color="#6a8560" roughness={0.92} />
      </mesh>

      {/* HERO KAPAL JONG JAWA 80 METER (melaju kencang + buih ombak di haluan!) */}
      <group position={[heroX, -0.25 + bob, -1.5]} rotation={[pitch, 0.04, Math.sin(f * 0.06) * 0.025]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.45} />
      </group>
      {/* Jejak buih & cipratan haluan Jong yang melaju cepat */}
      <Riak f={f} from={0} at={[[heroX + 6.2, 0.05, -1.5], [heroX - 3.5, 0.05, -1.5], [nlX + 1.2, 0.05, 1.8]]} period={28} />
      {[0, 32, 64, 96, 128, 160, 192].map((t0, i) => (
        <Cipratan key={i} f={f} t0={t0} at={[-11.0 + clamp01(t0 / Math.max(1, dur)) * 17.5 + 6.8, 0.1, -1.5]} n={45} power={3.4} seed={10 + i * 7} />
      ))}

      {/* KAPAL BELANDA KECIL (setengah ukuran, terombang-ambing di samping Jong!) */}
      <group position={[nlX, -0.18 + Math.sin(f * 0.14 + 1) * 0.18, 2.2]} rotation={[Math.sin(f * 0.11) * 0.05, -0.08, Math.sin(f * 0.12) * 0.06]}>
        <Glb path="models/indo-belanda/kapal_belanda.glb" scale={0.92} />
      </group>

      {/* ARMADA 4 KAPAL JONG PENDAMPING DI LAUTAN LUAS (formasi V epik!) */}
      {[
        { dx: -14, z: -14, s: 1.25, ph: 1 },
        { dx: 12, z: -18, s: 1.18, ph: 2 },
        { dx: -24, z: -26, s: 1.15, ph: 3 },
        { dx: 24, z: -28, s: 1.1, ph: 4 },
      ].map((k, i) => (
        <group
          key={i}
          position={[heroX * 0.85 + k.dx, -0.22 + Math.sin(f * 0.08 + k.ph) * 0.14, k.z]}
          rotation={[0, 0.05, Math.sin(f * 0.05 + k.ph) * 0.025]}
        >
          <Glb path="models/indo-belanda/kapal_jong.glb" scale={k.s} />
        </group>
      ))}
    </group>
  );
};

/* ================================================================== */
/* LOKASI 1: PELABUHAN AMSTERDAM — KAPAL JONG BENAR-BENAR MENDARAT!   */
/* ================================================================== */
export const LokasiPelabuhan: React.FC<{
  f: number;
  start: number;
  dockHit: number;
  koperasiOn: number;
  palaStart: number;
}> = ({ f, start, dockHit, koperasiOn, palaStart }) => {
  const { paving, bata } = useTexBersama();
  // KAPAL JONG BENAR-BENAR BERLAYAR MASUK DARI TELUK TERBUKA (z = -26 -> -4.8, x = -11 -> -1.4)!
  const arrT = smooth((f - start) / Math.max(1, dockHit - start));
  const shipX = -11.5 + arrT * 10.2;
  const shipZ = -24.0 + arrT * 19.2;
  const shipRotY = (1 - arrT) * 0.55 + 0.05;
  const shipBob = Math.sin(f * 0.07) * 0.1;

  // Jembatan kayu mendarat turun dari geladak ke dermaga tepat setelah dockHit!
  const plankT = smooth((f - dockHit) / 18);

  // Karung pala Maluku melayang saat transaksi 1 karung pala = 1 pelabuhan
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
      <BurungTerbang f={f} cy={11} />

      {/* Teluk Pelabuhan Amsterdam luas (air reflektif terbuka!) */}
      <group position={[0, 0, -19]}>
        <AirParit f={f} y={0.06} width={36} sun={SUN_DIR} />
      </group>

      {/* Dermaga Pelabuhan Batu Paving Luas */}
      <mesh position={[0, 0.28, 5.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 14]} />
        <meshStandardMaterial map={paving} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.02, -1.55]} receiveShadow castShadow>
        <boxGeometry args={[100, 0.56, 0.45]} />
        <meshStandardMaterial map={bata} roughness={0.86} />
      </mesh>
      <Bev s={[100, 0.12, 0.5]} at={[0, 0.32, -1.52]} c="#d4c7b0" r={0.03} rough={0.78} shadow={false} />
      {[-14, -8, -2, 4, 10, 16].map((x, i) => (
        <mesh key={i} position={[x, 0.56, -1.4]} castShadow>
          <cylinderGeometry args={[0.12, 0.15, 0.46, 12]} />
          <meshStandardMaterial color="#2a2d34" roughness={0.48} metalness={0.45} />
        </mesh>
      ))}
      <LampuJalan position={[-10.5, 0.28, -1.1]} />
      <LampuJalan position={[9.5, 0.28, -1.1]} />

      {/* Deretan Rumah Kanal & Gudang Pelabuhan Amsterdam di sayap kiri & kanan (tengah teluk TERBUKA LUAS agar kapal masuk terlihat epik!) */}
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-20.5, 0.28, -1.0]} rotation={[0, 0.5, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-17.2, 0.28, 1.8]} rotation={[0, 0.5, 0]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[17.5, 0.28, -0.5]} rotation={[0, -0.45, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[21.0, 0.28, 2.2]} rotation={[0, -0.45, 0]} scale={1.15} />
      <KincirBelanda f={f} at={[24.0, 0.04, -14.0]} rotY={-0.6} scale={1.35} />
      <KincirBelanda f={f} at={[-25.0, 0.04, -15.5]} rotY={0.5} scale={1.3} />

      {/* HERO KAPAL JONG BERLAYAR MASUK & MENDARAT! */}
      <group position={[shipX, -0.1 + shipBob, shipZ]} rotation={[0, shipRotY, Math.sin(f * 0.05) * 0.025]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.25} />
      </group>
      {/* Kapal Jong armada 2 & 3 ikut menyusul di teluk belakang */}
      <group position={[-17 + arrT * 5, -0.15 + shipBob, -19 + arrT * 4]} rotation={[0, 0.22, 0]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.08} />
      </group>
      <group position={[14 - arrT * 3, -0.15 + shipBob, -21 + arrT * 3]} rotation={[0, -0.25, 0]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.05} />
      </group>

      {/* JEMBATAN KAYU MENDARAT (turun dari kapal ke dermaga saat dockHit!) */}
      {plankT > 0.02 && (
        <group position={[-0.6, 0.34, -1.6]} rotation={[-(1 - plankT) * 1.15, 0, 0]}>
          <Bev s={[1.5, 0.14, 3.8]} at={[0, 0.45, -1.5]} c="#7c4c26" r={0.03} rough={0.82} rot={[0.22, 0, 0]} />
          <Bev s={[0.1, 0.65, 3.6]} at={[-0.7, 0.85, -1.5]} c="#5a3418" r={0.02} rough={0.8} rot={[0.22, 0, 0]} />
          <Bev s={[0.1, 0.65, 3.6]} at={[0.7, 0.85, -1.5]} c="#5a3418" r={0.02} rough={0.8} rot={[0.22, 0, 0]} />
        </group>
      )}

      {/* Gelombang, Cipratan Air & Debu Benturan Mendarat! */}
      <Riak f={f} from={start} at={[[shipX + 3.5, 0.08, shipZ + 1.5], [shipX - 2.5, 0.08, shipZ]]} period={32} />
      <Cipratan f={f} t0={dockHit - 6} at={[-0.5, 0.12, -2.5]} n={130} power={5.0} seed={81} />
      <Mahkota f={f} t0={dockHit - 6} at={[-0.5, 0.08, -2.5]} size={2.0} />
      {f >= dockHit && f < dockHit + 36 && (
        <DustBurst origin={[-0.6, 0.38, -1.2]} progress={(f - dockHit) / 36} radius={2.6} size={1.2} seed={19} color="#fff0d0" />
      )}

      {/* MARKAS KOPERASI REMPAH NUSANTARA (muncul megah di sisi kiri alun-alun pelabuhan!) */}
      {koperasiOn > 0.02 && (
        <group position={[-6.8, 0.28, 0.6]} scale={[koperasiOn, koperasiOn, koperasiOn]}>
          <PapanTeks position={[0, 0, 0]} rotY={0.22} w={2.85} h={1.35} legs={1.25} draw={drawKoperasi} tiang="#4a2c18" />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[-0.9, 0, 0.55]} rotation={[0, 0.3, 0]} scale={1.0} />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[0.1, 0, 0.65]} rotation={[0, -0.4, 0]} scale={0.96} />
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[1.05, 0, 0.45]} rotation={[0, -0.2, 0]} scale={0.92} />
          <Glb path="models/kit/gaya-acuan/drum.glb" position={[-1.65, 0, 0.3]} scale={0.9} />
        </group>
      )}
      {palaShow && (
        <group position={[-6.6 + pU * 3.8, 0.8 + 4 * 1.8 * pU * (1 - pU), 1.2 + pU * 0.8]} rotation={[pU * 5, pU * 3, 0]}>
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
  const cols = ["#e63228", "#f5c426", "#f06824", "#e84878", "#f8f4e8"];

  return (
    <group>
      {/* Padang Polder Hijau Luas 150×150 m (tanpa dinding kota — hamparan hijau ke cakrawala!) */}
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
      <BurungTerbang f={f} cy={11} />

      {/* 4 KINCIR ANGIN RAKSASA BERPUTAR DI CAKRAWALA POLDER BELANDA! */}
      <KincirBelanda f={f} at={[-15, 0, -15]} rotY={0.3} scale={1.35} speed={0.036} />
      <KincirBelanda f={f} at={[14, 0, -16]} rotY={-0.35} scale={1.4} speed={0.04} />
      <KincirBelanda f={f} at={[28, 0, -24]} rotY={-0.5} scale={1.3} speed={0.03} />
      <KincirBelanda f={f} at={[-29, 0, -25]} rotY={0.45} scale={1.25} speed={0.032} />

      {/* Jalan tanah perkebunan untuk gerobak ekspor keju */}
      <mesh position={[0, 0.03, 4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 3.6]} />
        <meshStandardMaterial color="#b49266" roughness={0.94} />
      </mesh>

      {/* HAMPARAN LUAS 6 LAJUR BUNGA TULIP WARNA-WARNI (30 meter membentang!) */}
      {[-12, -7.5, -3.0, 1.5, 6.0, 10.5].map((bx, bi) => (
        <group key={bi} position={[bx, 0, -4.5]}>
          <Bev s={[3.6, 0.16, 12.5]} at={[0, 0.08, 0]} c="#4c3320" r={0.05} rough={0.95} />
          {[-4.8, -2.8, -0.8, 1.2, 3.2, 4.8].map((tz, ti) => (
            <group key={ti} position={[0, 0.16, tz]}>
              {[-1.2, -0.4, 0.4, 1.2].map((tx, xi) => (
                <group key={xi} position={[tx, 0, (xi % 2) * 0.25]}>
                  <mesh position={[0, 0.18, 0]} castShadow>
                    <cylinderGeometry args={[0.025, 0.03, 0.36, 6]} />
                    <meshStandardMaterial color="#3c7a32" roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.4, 0]} castShadow>
                    <sphereGeometry args={[0.11, 10, 8]} />
                    <meshStandardMaterial color={cols[bi % cols.length]} roughness={0.42} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Papan TANAM PAKSA WAJIB TULIP & KEJU GOUDA */}
      <PapanTeks position={[-1.2, 0.02, -0.8]} rotY={0.08} w={2.75} h={1.28} legs={1.25} draw={drawTanamPaksa} tiang="#5a3820" />

      {/* GUDANG KEJU & TUMPUKAN PETI EKSPOR KE BATAVIA */}
      <group position={[5.8, 0, 1.2]}>
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[0, 0, 0]} rotation={[0, -0.2, 0]} scale={1.1} />
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[1.1, 0, -0.3]} rotation={[0, 0.25, 0]} scale={1.0} />
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[0.45, 0.72, -0.15]} rotation={[0, 0.1, 0]} scale={0.9} />
        {/* Menara roda keju Gouda kuning keemasan */}
        {[
          [-0.9, 0.15, 0.6, 0.34],
          [-0.4, 0.15, 0.85, 0.32],
          [-0.65, 0.42, 0.72, 0.28],
          [0.0, 0.86, 0.05, 0.28],
          [1.0, 0.78, -0.25, 0.26],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <cylinderGeometry args={[r, r, 0.24, 18]} />
            <meshStandardMaterial color={i % 2 ? "#f5c430" : "#e8a21c"} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Gerobak kayu keju bergerak di jalan perkebunan + roda keju melayang masuk! */}
      <group position={[cartX, 0.04, 4.4]}>
        <Bev s={[2.6, 0.55, 1.4]} at={[0, 0.65, 0]} c="#7c4e28" r={0.05} rough={0.82} />
        <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[-0.4, 0.92, 0]} scale={0.75} />
        <mesh position={[0.6, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.24, 16]} />
          <meshStandardMaterial color="#f5c430" roughness={0.4} />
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

      {/* Roda keju Gouda melayang parabolik ke arah gerobak ekspor! */}
      {[0, 1, 2].map((k) => {
        const ph = (((f - start + k * 14) % 42) + 42) % 42 / 42;
        const kx = 5.4 - ph * 5.2;
        const kz = 1.6 + ph * 2.8;
        const ky = 1.0 + 4 * 2.4 * ph * (1 - ph);
        return (
          <mesh key={k} position={[kx, ky, kz]} rotation={[ph * 6, ph * 4, ph * 3]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.22, 16]} />
            <meshStandardMaterial color="#ffd036" roughness={0.38} />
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

      {/* Jalan setapak taman menuju Pos Ronda */}
      <mesh position={[0, 0.04, 2.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 6.5]} />
        <meshStandardMaterial map={paving} roughness={0.85} />
      </mesh>

      {/* KINCIR ANGIN BELANDA RAKSASA MENJULANG DI BELAKANG POS RONDA! */}
      <KincirBelanda f={f} at={[2.6, 0.02, -4.6]} rotY={-0.22} scale={1.55} speed={0.045} />
      <KincirBelanda f={f} at={[-16.0, 0.02, -18.0]} rotY={0.3} scale={1.25} speed={0.03} />

      {/* POS RONDA ASLI (pos_ronda.glb) + SPANDUK + KURSI + MOTOR */}
      <group position={[-1.4, 0.04, 0.4]}>
        <Glb path="models/kit/kampung/pos_ronda.glb" position={[0, 0, 0]} rotation={[0, 0.12, 0]} scale={0.82} />
        <Spanduk f={f} teks="POS RONDA AMSTERDAM" sub="WAJIB JAGA MALAM · RT 01 BELANDA" position={[0.1, 0, 1.55]} rotY={0.08} w={2.75} h={0.76} tiang={2.35} />
        <KursiPlastik position={[-1.7, 0, 1.0]} rotY={0.5} warna="#d8342a" />
        <KursiPlastik position={[1.8, 0, 1.1]} rotY={-0.5} warna="#2f6db5" />
        <MotorMatic position={[2.6, 0, 1.4]} rotY={-0.55} warna="#c82824" />
        <Jemuran f={f} position={[-3.4, 0, -0.5]} rotY={0.35} />
      </group>
      <SemakBergoyang f={f} position={[-4.5, 0.04, 4.2]} />
      <SemakBergoyang f={f} position={[4.5, 0.04, 4.0]} warna="#5a9a48" />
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

      {/* Jalan Raya Boulevard Amsterdam × Nusantara yang Luas */}
      <JalanModern z={5.4} panjang={90} lebar={5.4} />
      <LampuJalan position={[-7.5, 0, 2.2]} />
      <LampuJalan position={[7.5, 0, 2.2]} />
      <LampuJalan position={[-15.5, 0, 2.2]} />
      <LampuJalan position={[15.5, 0, 2.2]} />

      {/* Deretan Rumah Kanal Amsterdam + Rumah Minimalis mengapit jalan kuliner */}
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-11.5, 0, -7.2]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-7.6, 0, -7.2]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[8.0, 0, -7.2]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[11.8, 0, -7.2]} scale={1.15} />
      <RumahMinimalis position={[-10, 0, 14.5]} rotY={Math.PI} cat="#efe8dc" aksen="#8a5a32" lantai={2} nomor="21" f={f} detail={false} />
      <RumahMinimalis position={[10, 0, 14.5]} rotY={Math.PI} cat="#e4e8ec" aksen="#5a3a2a" lantai={2} nomor="23" f={f} detail={false} />
      <MobilKenney jenis="sedan" position={[-12, 0, 9.8]} rotY={Math.PI / 2} />

      {/* WARUNG PECEL LELE VAN AMSTERDAM (hero tengah-kiri dengan uap soto & rendang!) */}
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
        <KursiPlastik position={[1.55, 0, 1.5]} rotY={0.6} warna="#d8342a" />
        <KursiPlastik position={[2.95, 0, 1.45]} rotY={-0.6} warna="#2f6db5" />
        <MejaPlastik position={[-2.3, 0, 1.5]} />
        <KursiPlastik position={[-2.95, 0, 1.6]} rotY={0.5} warna="#2f8a4c" />
        <MotorMatic position={[-3.7, 0, 2.0]} rotY={0.4} warna="#c82824" />
        <Glb path="models/kit/food/CookingPot_Soup.glb" position={[2.15, 0.72, 1.35]} scale={0.75} />
        <Glb path="models/kit/food/Plate.glb" position={[2.45, 0.72, 1.5]} scale={0.72} />
        <UapWarung f={f} at={[2.15, 0.96, 1.35]} />
      </group>

      {/* Papan KAMUS BELANDA BARU di kanan jalan kuliner */}
      <PapanTeks position={[4.2, 0.04, 0.2]} rotY={-0.18} w={2.75} h={1.32} legs={1.2} draw={drawKamusBelanda} tiang="#2c3e50" />
      <PotTanaman position={[0.4, 0.04, 2.2]} jenis="bunga" />
      <SemakBergoyang f={f} position={[-6.5, 0.04, 2.5]} />
      <SemakBergoyang f={f} position={[7.2, 0.04, 2.6]} warna="#5a9a48" />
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

      {/* Alun-Alun Kotak Batu Dam Square Luas 70×56 m */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[72, 56]} />
        <meshStandardMaterial map={plaza} roughness={0.8} />
      </mesh>

      {/* ISTANA KERAJAAN AMSTERDAM (Fasad Klasik Megah + Menara Kubah di Latar Belakang!) */}
      <group position={[0, 0.05, -16.5]}>
        <Bev s={[24, 8.2, 6.5]} at={[0, 4.1, 0]} c="#d8cbb4" r={0.08} rough={0.82} />
        <Bev s={[25.2, 0.65, 7.0]} at={[0, 8.4, 0]} c="#b8a88e" r={0.05} rough={0.8} />
        {/* Pedimen segitiga klasik + menara kubah hijau-perunggu */}
        <mesh position={[0, 10.1, 2.2]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[4.8, 2.8, 4]} />
          <meshStandardMaterial color="#c4b59c" roughness={0.82} />
        </mesh>
        <mesh position={[0, 11.2, 0]} castShadow>
          <cylinderGeometry args={[2.1, 2.4, 3.2, 12]} />
          <meshStandardMaterial color="#d4c6ae" roughness={0.8} />
        </mesh>
        <mesh position={[0, 13.6, 0]} castShadow>
          <sphereGeometry args={[2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#3c6654" roughness={0.55} metalness={0.2} />
        </mesh>
        {/* Jendela klasik istana & gerbang lengkung */}
        {[-9, -6, -3, 0, 3, 6, 9].map((wx, i) => (
          <group key={i}>
            <Bev s={[1.3, 2.2, 0.25]} at={[wx, 2.3, 3.25]} c="#2c3e52" r={0.03} rough={0.22} />
            <Bev s={[1.3, 2.0, 0.25]} at={[wx, 5.8, 3.25]} c="#2c3e52" r={0.03} rough={0.22} />
          </group>
        ))}
      </group>

      {/* Rumah Kanal Amsterdam mengapit sisi kiri & kanan alun-alun */}
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-17.5, 0.05, -10.5]} rotation={[0, 0.45, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-19.5, 0.05, -4.5]} rotation={[0, 0.65, 0]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[17.5, 0.05, -10.5]} rotation={[0, -0.45, 0]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[19.5, 0.05, -4.5]} rotation={[0, -0.65, 0]} scale={1.15} />
      <LampuJalan position={[-10, 0.05, -6]} />
      <LampuJalan position={[10, 0.05, -6]} />
      <LampuJalan position={[-10, 0.05, 6]} />
      <LampuJalan position={[10, 0.05, 6]} />

      {/* Meja rendang tempat Pieter kepedasan (line 14-15) */}
      <group position={[2.2, 0.05, 2.2]}>
        <MejaPlastik position={[0, 0, 0]} />
        <Glb path="models/kit/food/Plate.glb" position={[0, 0.72, 0]} scale={0.78} />
        <Glb path="models/kit/food/Steak.glb" position={[0, 0.76, 0]} scale={0.62} />
        <UapWarung f={f} at={[0, 0.85, 0]} />
      </group>

      {/* 3 SPANDUK DEMO MERDEKA RENDANG BERGOYANG HEBOH! */}
      {demoOn > 0.02 && (
        <>
          <group position={[0.0, 0.05 + Math.abs(Math.sin(f * 0.28)) * 0.16, -0.8]} rotation={[0, 0, Math.sin(f * 0.28) * 0.06]} scale={[demoOn, demoOn, demoOn]}>
            <PapanTeks position={[0, 0, 0]} w={3.05} h={1.08} legs={1.95} draw={drawDemoRendang} tiang="#6a4420" />
          </group>
          <group position={[-4.6, 0.05 + Math.abs(Math.sin(f * 0.26 + 1)) * 0.14, 0.5]} rotation={[0, 0.25, Math.sin(f * 0.26 + 1) * 0.05]} scale={[demoOn, demoOn, demoOn]}>
            <PapanTeks position={[0, 0, 0]} w={2.45} h={0.92} legs={1.75} draw={drawDemoSambal} tiang="#6a4420" />
          </group>
          <group position={[4.6, 0.05 + Math.abs(Math.sin(f * 0.26 + 2)) * 0.14, 0.5]} rotation={[0, -0.25, Math.sin(f * 0.26 + 2) * 0.05]} scale={[demoOn, demoOn, demoOn]}>
            <PapanTeks position={[0, 0, 0]} w={2.45} h={0.92} legs={1.75} draw={drawDemoSambal} tiang="#6a4420" />
          </group>
        </>
      )}

      {/* Konfeti & Debu Lompat Massal di Alun-Alun Merdeka! */}
      <Konfeti f={f} t0={konfetiStart} pusat={[0, 0.6, 1.5]} lebar={16} />
      {f >= konfetiStart && f < konfetiStart + 36 && (
        <>
          <DustBurst origin={[-3.2, 0.2, 2.4]} progress={(f - konfetiStart) / 36} radius={2.0} size={1.0} seed={11} color="#ffe8b0" />
          <DustBurst origin={[3.2, 0.2, 2.4]} progress={(f - konfetiStart) / 36} radius={2.0} size={1.0} seed={22} color="#ffe8b0" />
        </>
      )}
    </group>
  );
};
