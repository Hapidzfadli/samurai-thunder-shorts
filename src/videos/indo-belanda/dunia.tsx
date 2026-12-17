/* ================================================================== */
/* DUNIA 3D LUAS "INDONESIA MENJAJAH BELANDA" v3                      */
/* Kota Pelabuhan Amsterdam × Nusantara 110×80 m:                     */
/*  - Armada 3 Kapal Jong Jawa (hero berlayar masuk + cipratan air!)  */
/*  - 2 Kapal Belanda kecil, 3 Kincir Angin berputar, 2 Jembatan Batu */
/*  - 12 Rumah Kanal Amsterdam + JalanModern + RumahMinimalis + Mobil */
/*  - Burung camar terbang, keju & pala melayang, uap warung, konfeti */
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

export const drawDemoRendang = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fff8e4";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#cc221c";
  c.lineWidth = 20;
  c.strokeRect(14, 14, W - 28, H - 28);
  tulis(c, "BEBASIN RESEP", W / 2, H * 0.34, 86, "#cc221c", W - 70);
  tulis(c, "RENDANG & SAMBAL!", W / 2, H * 0.72, 82, "#1c2432", W - 70);
};

/* ---------------------------------------------------------------- tekstur paving dermaga & tanggul bata */
function useTexDermaga() {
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
      [32, 4],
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
      [30, 1],
    );

    return { paving, bata };
  }, []);
}

/* ---------------------------------------------------------------- Kincir Angin Belanda (GLB + baling berputar) */
const KincirBelanda: React.FC<{ f: number; at: Vec3; rotY?: number; scale?: number; speed?: number }> = ({
  f,
  at,
  rotY = -0.45,
  scale = 1.18,
  speed = 0.036,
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

/* ---------------------------------------------------------------- Jembatan Batu Lengkung khas Kanal Amsterdam */
const JembatanKanal: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0.2, -9.0]}>
    {/* Dek lengkung jembatan */}
    <Bev s={[4.4, 0.42, 16.0]} at={[0, 1.35, 0]} c="#9e5a42" r={0.06} rough={0.85} />
    <Bev s={[4.6, 0.16, 16.2]} at={[0, 1.62, 0]} c="#d4c7b0" r={0.03} rough={0.78} />
    {/* Pagar kiri & kanan jembatan */}
    {[-2.1, 2.1].map((px, i) => (
      <group key={i}>
        <Bev s={[0.16, 0.85, 16.0]} at={[px, 2.05, 0]} c="#2d343c" r={0.02} rough={0.55} metal={0.4} />
        {[-6.5, -2.5, 2.5, 6.5].map((pz, j) => (
          <Bev key={j} s={[0.32, 1.05, 0.32]} at={[px, 2.1, pz]} c="#c8baa2" r={0.03} rough={0.8} />
        ))}
      </group>
    ))}
    {/* Pilar batu masuk air */}
    {[-4.2, 4.2].map((pz, i) => (
      <Bev key={i} s={[4.2, 2.0, 1.4]} at={[0, 0.45, pz]} c="#7c4432" r={0.05} rough={0.88} />
    ))}
  </group>
);

/* ---------------------------------------------------------------- Burung camar melingkar di langit golden hour (motion langit!) */
const BurungTerbang: React.FC<{ f: number }> = ({ f }) => {
  const burung = [
    { r: 16, y: 10.5, sp: 0.018, ph: 0.2, cx: -2, cz: -10 },
    { r: 19, y: 12.0, sp: 0.015, ph: 1.8, cx: 4, cz: -12 },
    { r: 14, y: 9.2, sp: 0.022, ph: 3.6, cx: -8, cz: -8 },
    { r: 22, y: 13.5, sp: 0.014, ph: 4.9, cx: 8, cz: -14 },
    { r: 15, y: 11.2, sp: 0.02, ph: 2.5, cx: 0, cz: -6 },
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

/* ---------------------------------------------------------------- Keju & Pala melayang dalam busur parabolik (motion properti!) */
const PropertiMelayang: React.FC<{ f: number; palaStart: number; kejuStart: number; kejuEnd: number }> = ({
  f,
  palaStart,
  kejuStart,
  kejuEnd,
}) => {
  // Karung pala memantul masuk saat deal 1 karung pala = 1 pelabuhan
  const pT = (f - palaStart) / 36;
  const palaShow = pT >= 0 && pT <= 1.2;
  const pU = clamp01(pT);
  const palaX = -3.4 + pU * 2.2;
  const palaY = 0.65 + 4 * 1.4 * pU * (1 - pU);
  const palaZ = 0.1 + pU * 0.9;

  // Roda keju Gouda melayang bolak-balik dari ladang tulip menuju kapal Jong saat Tanam Paksa!
  const kejuShow = f >= kejuStart && f <= kejuEnd;
  const kejuWheels = [0, 1, 2];

  return (
    <group>
      {palaShow && (
        <group position={[palaX, palaY, palaZ]} rotation={[pU * 4, pU * 3, 0]}>
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" scale={0.68} />
        </group>
      )}
      {kejuShow &&
        kejuWheels.map((k) => {
          const ph = (((f - kejuStart + k * 14) % 42) + 42) % 42 / 42;
          const kx = 10.6 - ph * 8.2;
          const kz = 0.9 - ph * 5.2;
          const ky = 1.0 + 4 * 2.8 * ph * (1 - ph);
          return (
            <mesh key={k} position={[kx, ky, kz]} rotation={[ph * 6, ph * 4, ph * 3]} castShadow>
              <cylinderGeometry args={[0.26, 0.26, 0.22, 16]} />
              <meshStandardMaterial color={k % 2 ? "#f5c430" : "#e8a41e"} roughness={0.38} />
            </mesh>
          );
        })}
    </group>
  );
};

/* ---------------------------------------------------------------- Uap hangat melayang dari wajan Pecel Lele & Soto */
const UapWarung: React.FC<{ f: number; at: Vec3 }> = ({ f, at }) => (
  <group position={at}>
    {[0, 1, 2, 3, 4].map((i) => {
      const ph = (((f * 0.032 + i * 0.2) % 1) + 1) % 1;
      const r = 0.12 + ph * 0.24;
      return (
        <mesh key={i} position={[Math.sin(f * 0.08 + i * 2) * 0.16, ph * 1.45, Math.cos(f * 0.07 + i) * 0.12]}>
          <sphereGeometry args={[r, 10, 8]} />
          <meshStandardMaterial color="#fff8e8" transparent opacity={(1 - ph) * 0.55} roughness={0.95} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* ---------------------------------------------------------------- Dunia Lengkap Kota Pelabuhan Amsterdam × Nusantara (LUAS & PENUH MOTION!) */
export const DuniaIndoBelanda: React.FC<{
  f: number;
  jongDockStart: number;
  jongDockHit: number;
  palaStart: number;
  kejuStart: number;
  kejuEnd: number;
  koperasiOn: number;
  tulipOn: number;
  rondaOn: number;
  warungOn: number;
  demoOn: number;
  konfetiStart: number;
}> = ({
  f,
  jongDockStart,
  jongDockHit,
  palaStart,
  kejuStart,
  kejuEnd,
  koperasiOn,
  tulipOn,
  rondaOn,
  warungOn,
  demoOn,
  konfetiStart,
}) => {
  const { paving, bata } = useTexDermaga();

  // Hero Kapal Jong Jawa benar-benar BERLAYAR MASUK dari kiri (-13 -> -2.8) lalu bersandar mantap!
  const sailT = smooth((f - jongDockStart) / Math.max(1, jongDockHit - jongDockStart));
  const jongX = -12.5 + sailT * 9.7;
  const jongBob = Math.sin(f * 0.065) * 0.11;
  const jongRoll = Math.sin(f * 0.05) * 0.028 + (1 - sailT) * 0.04;

  // Kapal Jong Armada 2 & 3 ikut berlayar pelan di belakang!
  const jong2X = -20.0 + sailT * 6.5 + Math.sin(f * 0.015) * 0.6;
  const jong3X = 14.5 - sailT * 3.5 + Math.cos(f * 0.012) * 0.5;
  const nlBob = Math.sin(f * 0.095 + 1.5) * 0.09;

  return (
    <group>
      {/* 1. ALAM & CAKRAWALA LUAS 120×100 m (Pemandangan BlenderKit + gunung + bukit + LatarJauh!) */}
      <Pemandangan
        f={f}
        pusat={[0, -2]}
        datar={46}
        kosong={[
          [-55, 55, -18, 13], // koridor kanal lebar + dermaga + jalan raya pelabuhan
          [-44, 44, -26, -16], // baris rumah kanal Amsterdam seberang
          [-32, 32, 12, 24], // baris rumah modern belakang jalan
        ]}
        rumput={3200}
        pohon={[
          { jenis: "stylized", at: [-32, 0, -21], scale: 1.3 },
          { jenis: "tropis", at: [-16, 0, -22], scale: 1.2 },
          { jenis: "stylized", at: [-2.5, 0, -21.5], scale: 1.25 },
          { jenis: "tropis", at: [3.5, 0, -22], scale: 1.2 },
          { jenis: "stylized", at: [17, 0, -21], scale: 1.25 },
          { jenis: "tropis", at: [31, 0, -20], scale: 1.3 },
          { jenis: "kelapa", at: [-22, 0, 2.2], scale: 1.15 },
          { jenis: "kelapa", at: [-14, 0, 3.8], scale: 1.08 },
          { jenis: "kelapa", at: [16, 0, 3.5], rotY: 2.2, scale: 1.1 },
          { jenis: "palem", at: [25, 0, 2.5], scale: 1.15 },
          { jenis: "kelapa", at: [-6, 0, 14.5], scale: 1.1 },
          { jenis: "tropis", at: [10, 0, 15.0], scale: 1.15 },
        ]}
      />
      <LatarJauh z={-36} x0={-60} x1={60} seed={19} />
      <LatarJauh z={28} x0={-55} x1={55} hadap={Math.PI} seed={7} />
      <BurungTerbang f={f} />

      {/* 2. KANAL AIR REFLEKTIF LEBAR (16 m lebar × 120 m panjang — pantulan golden hour & armada!) */}
      <group position={[0, 0, -9.2]}>
        <AirParit f={f} y={0.06} width={15.6} sun={SUN_DIR} />
      </group>
      <Riak
        f={f}
        from={0}
        at={[
          [jongX, 0.09, -6.2],
          [jong2X, 0.09, -11.5],
          [5.4, 0.09, -5.6],
          [-10.5, 0.09, -5.8],
        ]}
        period={42}
      />
      {/* Cipratan & Mahkota Air DRAMATIS tepat saat Kapal Jong raksasa bersandar! */}
      <Cipratan f={f} t0={jongDockHit - 4} at={[jongX + 3.2, 0.12, -5.2]} n={120} power={4.8} seed={71} />
      <Mahkota f={f} t0={jongDockHit - 4} at={[jongX + 3.2, 0.08, -5.2]} size={1.8} />
      {f >= jongDockHit && f < jongDockHit + 36 && (
        <DustBurst origin={[jongX + 2.5, 0.35, -1.6]} progress={(f - jongDockHit) / 36} radius={2.4} size={1.1} seed={5} color="#fff2d6" />
      )}

      {/* 3. DERMAGA PAVING LUAS + TANGGUL BATA + JALAN RAYA PELABUHAN (Kota Luas sampai Belakang!) */}
      <mesh position={[0, 0.28, 2.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[105, 7.6]} />
        <meshStandardMaterial map={paving} roughness={0.82} />
      </mesh>
      <JalanModern z={9.4} panjang={105} lebar={5.2} />
      {/* Rumah modern & mobil di sisi belakang jalan agar saat crane drone naik kota terlihat SANGAT LUAS! */}
      <RumahMinimalis position={[-18, 0, 17.5]} rotY={Math.PI} cat="#efe8dc" aksen="#8a5a32" lantai={2} nomor="11" f={f} detail />
      <RumahMinimalis position={[-6, 0, 17.5]} rotY={Math.PI} cat="#e4e8ec" aksen="#5a3a2a" lantai={1} nomor="13" f={f} detail={false} />
      <RumahMinimalis position={[7, 0, 17.5]} rotY={Math.PI} cat="#f0ece4" aksen="#7a4c28" lantai={2} nomor="15" f={f} detail={false} />
      <RumahMinimalis position={[19, 0, 17.5]} rotY={Math.PI} cat="#e8ecea" aksen="#6a4a2a" lantai={1} nomor="17" f={f} detail={false} />
      <MobilKenney jenis="sedan" position={[-11, 0, 13.0]} rotY={Math.PI / 2} />
      <MobilKenney jenis="suv" position={[12, 0, 13.0]} rotY={-Math.PI / 2} />

      {/* Tanggul bata tepi kanal depan & seberang + 2 Jembatan Batu Lengkung */}
      <mesh position={[0, 0.02, -1.55]} receiveShadow castShadow>
        <boxGeometry args={[105, 0.56, 0.42]} />
        <meshStandardMaterial map={bata} roughness={0.86} />
      </mesh>
      <Bev s={[105, 0.11, 0.46]} at={[0, 0.32, -1.52]} c="#d4c7b0" r={0.03} rough={0.78} shadow={false} />
      <mesh position={[0, 0.02, -16.9]} receiveShadow>
        <boxGeometry args={[105, 0.56, 0.42]} />
        <meshStandardMaterial map={bata} roughness={0.86} />
      </mesh>
      <Bev s={[105, 0.11, 0.46]} at={[0, 0.32, -16.9]} c="#d4c7b0" r={0.03} rough={0.78} shadow={false} />
      <JembatanKanal x={-26} />
      <JembatanKanal x={27} />

      {/* Tonggak tambat & lampu jalan sepanjang dermaga */}
      {[-22, -16, -10, -5, 0, 5, 10, 16, 22].map((x, i) => (
        <mesh key={i} position={[x, 0.56, -1.42]} castShadow receiveShadow>
          <cylinderGeometry args={[0.11, 0.14, 0.44, 12]} />
          <meshStandardMaterial color="#2a2d34" roughness={0.48} metalness={0.45} />
        </mesh>
      ))}
      {[-19, -11, -3.5, 4.5, 13.5, 21.5].map((x, i) => (
        <LampuJalan key={i} position={[x, 0.28, -1.25]} rotY={0} />
      ))}

      {/* 4. 10 RUMAH KANAL AMSTERDAM (GLB Blender ber-bevel, berjejer luas sepanjang kanal seberang!) */}
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-34.0, 0.04, -19.8]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-30.2, 0.04, -19.8]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[-20.5, 0.04, -19.8]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-13.2, 0.04, -19.8]} scale={1.16} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-9.4, 0.04, -19.8]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[-5.6, 0.04, -19.8]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[6.5, 0.04, -19.8]} scale={1.16} />
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[10.3, 0.04, -19.8]} scale={1.18} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[19.5, 0.04, -19.8]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[33.0, 0.04, -19.8]} scale={1.18} />

      {/* 5. 3 KINCIR ANGIN BELANDA BERPUTAR DI PENJURU KOTA! */}
      <KincirBelanda f={f} at={[19.5, 0.04, -3.5]} rotY={-0.5} scale={1.22} speed={0.038} />
      <KincirBelanda f={f} at={[25.5, 0.04, -22.5]} rotY={-0.25} scale={1.35} speed={0.028} />
      <KincirBelanda f={f} at={[-25.0, 0.04, -22.5]} rotY={0.35} scale={1.3} speed={0.032} />

      {/* 6. ARMADA 3 KAPAL JONG JAWA RAKSASA vs 2 KAPAL BELANDA KECIL! */}
      <group position={[jongX, -0.1 + jongBob, -6.4]} rotation={[0, 0.12, jongRoll]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.12} />
      </group>
      <group position={[jong2X, -0.14 + Math.sin(f * 0.055 + 1) * 0.1, -12.0]} rotation={[0, 0.06, Math.sin(f * 0.04 + 1) * 0.02]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.0} />
      </group>
      <group position={[jong3X, -0.14 + Math.sin(f * 0.06 + 2) * 0.1, -12.5]} rotation={[0, -0.12, Math.sin(f * 0.045 + 2) * 0.02]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={0.95} />
      </group>
      <group position={[5.4, -0.05 + nlBob, -5.8]} rotation={[0, -0.22, Math.sin(f * 0.07) * 0.035]}>
        <Glb path="models/indo-belanda/kapal_belanda.glb" scale={1.0} />
      </group>
      <group position={[-10.5, -0.05 + Math.sin(f * 0.085) * 0.08, -6.2]} rotation={[0, 0.18, Math.sin(f * 0.065) * 0.03]}>
        <Glb path="models/indo-belanda/kapal_belanda.glb" scale={0.92} />
      </group>

      {/* 7. ZONA KOPERASI REMPAH NUSANTARA (x = -7.5) */}
      {koperasiOn > 0.02 && (
        <group position={[-7.5, 0.28, -0.2]} scale={[koperasiOn, koperasiOn, koperasiOn]}>
          <PapanTeks position={[0, 0, 0]} rotY={0.14} w={2.65} h={1.26} legs={1.15} draw={drawKoperasi} tiang="#4a2c18" />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[-0.85, 0, 0.45]} rotation={[0, 0.3, 0]} scale={0.95} />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[0.05, 0, 0.55]} rotation={[0, -0.4, 0]} scale={0.92} />
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[0.92, 0, 0.42]} rotation={[0, -0.2, 0]} scale={0.88} />
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[1.72, 0, 0.25]} rotation={[0, 0.2, 0]} scale={0.78} />
          <Glb path="models/kit/gaya-acuan/drum.glb" position={[-1.55, 0, 0.25]} scale={0.85} />
        </group>
      )}

      {/* 8. LADANG TANAM PAKSA TULIP & KEJU LUAS (x = +9.2, 3 baris tulip warna-warni + tumpukan peti keju!) */}
      {tulipOn > 0.02 && (
        <group position={[9.2, 0.28, 0.55]} scale={[tulipOn, tulipOn, tulipOn]}>
          <PapanTeks position={[0.2, 0, -1.0]} rotY={-0.1} w={2.4} h={1.1} legs={1.18} draw={drawTanamPaksa} tiang="#5a3820" />
          {/* 2 bedengan luas bunga tulip */}
          <Bev s={[4.2, 0.2, 1.55]} at={[-0.75, 0.1, 0.2]} c="#523622" r={0.05} rough={0.94} />
          {[-2.2, -1.2, -0.2, 0.8].map((tx, i) => (
            <Glb key={i} path="models/kit/nature/Flower_4_Group.gltf" position={[tx, 0.2, 0.2]} rotation={[0, i * 1.1, 0]} scale={0.34} />
          ))}
          {[-2.4, -1.9, -1.4, -0.9, -0.4, 0.1, 0.6, 1.0].map((tx, i) => (
            <React.Fragment key={`tl${i}`}>
              {[-0.32, 0.22, 0.65].map((tz, j) => (
                <group key={j} position={[tx, 0.2, tz]}>
                  <mesh position={[0, 0.18, 0]} castShadow>
                    <cylinderGeometry args={[0.024, 0.028, 0.36, 6]} />
                    <meshStandardMaterial color="#3c7a32" roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.39, 0]} castShadow>
                    <sphereGeometry args={[0.095, 10, 8]} />
                    <meshStandardMaterial color={["#e63228", "#f5c426", "#f06824", "#e84878"][(i + j) % 4]} roughness={0.45} />
                  </mesh>
                </group>
              ))}
            </React.Fragment>
          ))}
          {/* Tumpukan peti kayu ekspor & menara roda keju Gouda */}
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[2.25, 0, 0.15]} rotation={[0, -0.25, 0]} scale={0.98} />
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[3.1, 0, -0.2]} rotation={[0, 0.2, 0]} scale={0.86} />
          <mesh position={[2.1, 0.82, 0.15]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.22, 18]} />
            <meshStandardMaterial color="#f5c430" roughness={0.42} />
          </mesh>
          <mesh position={[2.48, 0.8, 0.22]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.2, 18]} />
            <meshStandardMaterial color="#e69e1c" roughness={0.44} />
          </mesh>
          <mesh position={[2.28, 1.04, 0.18]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.18, 18]} />
            <meshStandardMaterial color="#ffd444" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* 9. ZONA POS RONDA AMSTERDAM & KINCIR ANGIN (x = +17.2) */}
      {rondaOn > 0.02 && (
        <group position={[17.2, 0.28, -0.1]} scale={[rondaOn, rondaOn, rondaOn]}>
          <Glb path="models/kit/kampung/pos_ronda.glb" position={[0, 0, 0]} rotation={[0, -0.28, 0]} scale={0.75} />
          <Spanduk f={f} teks="POS RONDA AMSTERDAM" sub="WAJIB JAGA MALAM · RT 01 BELANDA" position={[0.1, 0, 1.4]} rotY={-0.25} w={2.5} h={0.7} tiang={2.2} />
          <KursiPlastik position={[-1.5, 0, 0.9]} rotY={0.45} warna="#d8342a" />
          <MotorMatic position={[1.9, 0, 1.1]} rotY={-0.6} warna="#2458a8" />
        </group>
      )}

      {/* 10. ZONA KULINER WARUNG PECEL LELE VAN AMSTERDAM (x = -16.8, uap hangat + makanan 3D!) */}
      {warungOn > 0.02 && (
        <group position={[-16.8, 0.28, 0.0]} scale={[warungOn, warungOn, warungOn]}>
          <Warung position={[0, 0, 0]} rotY={0.14} f={f} />
          <Spanduk
            f={f}
            teks="PECEL LELE VAN AMSTERDAM"
            sub="SOTO · RENDANG · SAMBAL TERASI"
            position={[0.05, 0, 1.48]}
            rotY={0.14}
            w={3.55}
            h={0.86}
            tiang={2.95}
          />
          <MejaPlastik position={[2.2, 0, 1.25]} />
          <KursiPlastik position={[1.55, 0, 1.35]} rotY={0.6} warna="#d8342a" />
          <KursiPlastik position={[2.85, 0, 1.3]} rotY={-0.6} warna="#2f6db5" />
          <MejaPlastik position={[-2.2, 0, 1.45]} />
          <KursiPlastik position={[-2.85, 0, 1.55]} rotY={0.5} warna="#2f8a4c" />
          <MotorMatic position={[-3.4, 0, 1.9]} rotY={0.35} warna="#c82824" />
          <Glb path="models/kit/food/CookingPot_Soup.glb" position={[2.1, 0.72, 1.2]} scale={0.7} />
          <Glb path="models/kit/food/Plate.glb" position={[2.38, 0.72, 1.35]} scale={0.68} />
          <UapWarung f={f} at={[2.1, 0.95, 1.2]} />
          <Jemuran f={f} position={[-3.8, 0, -0.5]} rotY={0.2} />
        </group>
      )}

      {/* 11. PANGGUNG DEMO MERDEKA RENDANG + KONFETI + DEBU LOMPAT MASSAL! */}
      {demoOn > 0.02 && (
        <group
          position={[0.15, 0.28 + Math.abs(Math.sin(f * 0.26)) * 0.14, 0.8]}
          rotation={[0, 0, Math.sin(f * 0.26) * 0.06]}
          scale={[demoOn, demoOn, demoOn]}
        >
          <PapanTeks position={[0, 0, 0]} w={2.85} h={1.0} legs={1.9} draw={drawDemoRendang} tiang="#6a4420" />
        </group>
      )}
      <Konfeti f={f} t0={konfetiStart} pusat={[0.1, 0.5, 2.2]} lebar={14} />
      {f >= konfetiStart && f < konfetiStart + 36 && (
        <>
          <DustBurst origin={[-2.2, 0.32, 2.2]} progress={(f - konfetiStart) / 36} radius={1.6} size={0.85} seed={11} color="#ffe8b0" />
          <DustBurst origin={[2.4, 0.32, 2.2]} progress={(f - konfetiStart) / 36} radius={1.6} size={0.85} seed={22} color="#ffe8b0" />
        </>
      )}

      {/* 12. PROPERTI MELAYANG (Karung Pala & Roda Keju Ekspor terbang dalam busur!) */}
      <PropertiMelayang f={f} palaStart={palaStart} kejuStart={kejuStart} kejuEnd={kejuEnd} />

      {/* 13. DETAIL LATAR DEPAN (Semak, Pot, Batu untuk kedalaman DoF) */}
      <SemakBergoyang f={f} position={[-9.5, 0.28, 4.9]} />
      <SemakBergoyang f={f} position={[5.2, 0.28, 4.8]} warna="#5a9a48" />
      <SemakBergoyang f={f} position={[14.5, 0.28, 4.9]} />
      <PotTanaman position={[-2.6, 0.28, 4.4]} jenis="bunga" />
      <PotTanaman position={[3.2, 0.28, 4.5]} jenis="palem" />
      <Glb path="models/kit/gaya-acuan/batu.glb" position={[-6.8, 0.26, 4.8]} scale={0.75} />
      <Glb path="models/kit/gaya-acuan/batu.glb" position={[6.8, 0.26, 4.8]} scale={0.85} />
    </group>
  );
};
