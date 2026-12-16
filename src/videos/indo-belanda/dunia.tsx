/* ================================================================== */
/* DUNIA 3D "INDONESIA MENJAJAH BELANDA" v2 — STANDAR TANK DOORMAT!   */
/* Memakai aset GLB hasil bake Blender (gaya_acuan.py), shader Air    */
/* reflektif (uji-acuan), kit KampungModern (Warung, Spanduk,         */
/* pos_ronda.glb, peti_kayu.glb, karung_pasir.glb, LampuJalan,        */
/* KursiPlastik, MejaPlastik, MotorMatic, SemakBergoyang), dan        */
/* Pemandangan BlenderKit + LatarJauh untuk kualitas 100% standar!    */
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
  LatarJauh,
  Pemandangan,
} from "../../kits/kampung-modern";
import { Glb, SUN_DIR, canvasTex, rnd } from "../uji-acuan/kit";
import { AirParit, Riak } from "../uji-acuan/alam";
import { PapanTeks, Konfeti } from "../lompat-bareng/dunia";

const FONT = "PoppinsXB, Arial Black, sans-serif";
const tulis = (c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, max?: number) => {
  c.fillStyle = col;
  c.font = `800 ${px}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(s, x, y, max);
};

/* ---------------------------------------------------------------- papan diegetik bergaya lompat-bareng (PoppinsXB) */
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

/* ---------------------------------------------------------------- tekstur paving dermaga & tanggul bata bergaya lukis */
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
        // bintik aus halus
        for (let i = 0; i < 1200; i++) {
          c.fillStyle = rnd(i) > 0.5 ? "rgba(255,248,232,0.09)" : "rgba(45,32,20,0.09)";
          c.fillRect(rnd(i + 2) * 512, rnd(i + 5) * 512, 3, 3);
        }
      },
      [20, 4],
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
        // garis lumut basah di dekat air
        const g = c.createLinearGradient(0, 150, 0, 256);
        g.addColorStop(0, "rgba(30,45,25,0)");
        g.addColorStop(1, "rgba(26,42,22,0.72)");
        c.fillStyle = g;
        c.fillRect(0, 150, 512, 106);
      },
      [18, 1],
    );

    return { paving, bata };
  }, []);
}

/* ---------------------------------------------------------------- Kincir Angin Belanda (GLB menara + baling berputar) */
const KincirBelanda: React.FC<{ f: number; at: Vec3; rotY?: number }> = ({ f, at, rotY = -0.45 }) => {
  const spin = -f * 0.032;
  return (
    <group position={at} rotation={[0, rotY, 0]}>
      <Glb path="models/indo-belanda/kincir_angin.glb" scale={1.18} />
      {/* Baling-baling kisi kayu khas Belanda berputar halus */}
      <group position={[0, 6.25, 1.52]} rotation={[0, 0, spin]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.45, 12]} />
          <meshStandardMaterial color="#2b211a" roughness={0.65} />
        </mesh>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, i) => (
          <group key={i} rotation={[0, 0, ang]}>
            <Bev s={[0.14, 3.85, 0.1]} at={[0, 1.92, 0.14]} c="#4c2f1c" r={0.02} rough={0.78} />
            {/* Kain layar & kisi kayu */}
            <Bev s={[0.72, 2.95, 0.035]} at={[0.4, 2.25, 0.16]} c="#f2e2c0" r={0.015} rough={0.85} />
            {[1.0, 1.6, 2.2, 2.8, 3.4].map((ry, j) => (
              <Bev key={j} s={[0.82, 0.055, 0.06]} at={[0.4, ry, 0.18]} c="#5a3820" r={0.01} rough={0.8} shadow={false} />
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- Dunia Lengkap Amsterdam × Nusantara (Standar Emas) */
export const DuniaIndoBelanda: React.FC<{
  f: number;
  koperasiOn: number;
  tulipOn: number;
  rondaOn: number;
  warungOn: number;
  demoOn: number;
  konfetiStart: number;
}> = ({ f, koperasiOn, tulipOn, rondaOn, warungOn, demoOn, konfetiStart }) => {
  const { paving, bata } = useTexDermaga();
  const jongBob = Math.sin(f * 0.06) * 0.09;
  const jongRoll = Math.sin(f * 0.045) * 0.02;
  const nlBob = Math.sin(f * 0.09 + 1.5) * 0.07;

  return (
    <group>
      {/* 1. ALAM & CAKRAWALA PENUH (Pemandangan BlenderKit + LatarJauh Kenney + bukit & pohon tropis/stylized!) */}
      <Pemandangan
        f={f}
        pusat={[0, -4]}
        datar={32}
        kosong={[
          [-45, 45, -13, 6], // koridor kanal + dermaga paving bersih dari rumput
          [-16, -2, -20, -11], // klaster rumah Amsterdam kiri
          [4, 15, -20, -11], // rumah & kincir kanan
        ]}
        rumput={2600}
        pohon={[
          { jenis: "stylized", at: [-18.5, 0, -12.5], scale: 1.2 },
          { jenis: "tropis", at: [-1.5, 0, -15.5], scale: 1.15 },
          { jenis: "stylized", at: [2.8, 0, -15.8], scale: 1.1 },
          { jenis: "kelapa", at: [-14.2, 0, 1.5], scale: 1.05 },
          { jenis: "kelapa", at: [14.5, 0, 0.8], rotY: 2.2, scale: 1.05 },
          { jenis: "palem", at: [-12.0, 0, -16.5], scale: 1.1 },
          { jenis: "tropis", at: [15.5, 0, -12.5], scale: 1.2 },
        ]}
      />
      <LatarJauh z={-28} x0={-48} x1={48} seed={19} />

      {/* 2. KANAL AIR REFLEKTIF (di y=0.06 di atas TanahAlam agar air cermin golden hour 100% berkilau!) */}
      <group position={[0, 0, -6.8]}>
        <AirParit f={f} y={0.06} width={10.8} sun={SUN_DIR} />
      </group>
      <Riak f={f} from={0} at={[[-2.6, 0.08, -5.8], [4.6, 0.08, -5.4]]} period={48} />

      {/* 3. DERMAGA PAVING BERTEKSTUR (y=0.28 di atas air) + TANGGUL BATA BERLUMUT */}
      <mesh position={[0, 0.28, 1.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 6.8]} />
        <meshStandardMaterial map={paving} roughness={0.82} />
      </mesh>
      {/* Tanggul bata tepi kanal depan & seberang */}
      <mesh position={[0, 0.02, -1.55]} receiveShadow castShadow>
        <boxGeometry args={[60, 0.56, 0.42]} />
        <meshStandardMaterial map={bata} roughness={0.86} />
      </mesh>
      <Bev s={[60, 0.11, 0.46]} at={[0, 0.32, -1.52]} c="#d4c7b0" r={0.03} rough={0.78} shadow={false} />
      <mesh position={[0, 0.02, -12.1]} receiveShadow>
        <boxGeometry args={[60, 0.56, 0.42]} />
        <meshStandardMaterial map={bata} roughness={0.86} />
      </mesh>
      <Bev s={[60, 0.11, 0.46]} at={[0, 0.32, -12.1]} c="#d4c7b0" r={0.03} rough={0.78} shadow={false} />
      {/* Tonggak tambat besi & lampu jalan klasik sepanjang dermaga */}
      {[-9.5, -5.5, -1.5, 2.5, 6.5, 10.5].map((x, i) => (
        <mesh key={i} position={[x, 0.56, -1.42]} castShadow receiveShadow>
          <cylinderGeometry args={[0.11, 0.14, 0.44, 12]} />
          <meshStandardMaterial color="#2a2d34" roughness={0.48} metalness={0.45} />
        </mesh>
      ))}
      <LampuJalan position={[-5.2, 0.28, -1.25]} rotY={0} />
      <LampuJalan position={[4.4, 0.28, -1.25]} rotY={0} />
      <LampuJalan position={[-11.5, 0.28, -1.25]} rotY={0} />

      {/* 4. RUMAH KANAL AMSTERDAM (GLB Blender ber-bevel, diberi jeda agar langit golden hour & bukit tetap lega!) */}
      <Glb path="models/indo-belanda/rumah_amsterdam_a.glb" position={[-12.6, 0.04, -14.8]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[-8.8, 0.04, -14.8]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_c.glb" position={[-5.0, 0.04, -14.8]} scale={1.15} />
      <Glb path="models/indo-belanda/rumah_amsterdam_b.glb" position={[6.2, 0.04, -14.8]} scale={1.12} />

      {/* 5. KINCIR ANGIN BELANDA IKONIK (berdiri jelas di kanan belakang Pos Ronda!) */}
      <KincirBelanda f={f} at={[9.2, 0.04, -3.4]} rotY={-0.48} />

      {/* 6. KAPAL HERO DI ATAS AIR REFLEKTIF: JONG JAWA 80M vs KAPAL BELANDA KECIL! */}
      <group position={[-2.6, -0.12 + jongBob, -6.2]} rotation={[0, 0.14, jongRoll]}>
        <Glb path="models/indo-belanda/kapal_jong.glb" scale={1.08} />
      </group>
      <group position={[4.6, -0.05 + nlBob, -5.6]} rotation={[0, -0.22, Math.sin(f * 0.07) * 0.03]}>
        <Glb path="models/indo-belanda/kapal_belanda.glb" scale={1.0} />
      </group>

      {/* 7. ZONA KOPERASI REMPAH NUSANTARA (PapanTeks PoppinsXB + karung_pasir.glb + peti_kayu.glb + drum.glb) */}
      {koperasiOn > 0.02 && (
        <group position={[-3.4, 0.28, -0.35]} scale={[koperasiOn, koperasiOn, koperasiOn]}>
          <PapanTeks position={[0, 0, 0]} rotY={0.12} w={2.55} h={1.22} legs={1.15} draw={drawKoperasi} tiang="#4a2c18" />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[-0.75, 0, 0.45]} rotation={[0, 0.3, 0]} scale={0.95} />
          <Glb path="models/kit/gaya-acuan/karung_pasir.glb" position={[0.05, 0, 0.55]} rotation={[0, -0.4, 0]} scale={0.9} />
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[0.88, 0, 0.4]} rotation={[0, -0.2, 0]} scale={0.85} />
          <Glb path="models/kit/gaya-acuan/drum.glb" position={[-1.45, 0, 0.25]} scale={0.85} />
        </group>
      )}

      {/* 8. ZONA TANAM PAKSA TULIP & KEJU (Bunga tulip setinggi lutut agar papan TANAM PAKSA terbaca 100% jelas!) */}
      {tulipOn > 0.02 && (
        <group position={[2.2, 0.28, 0.45]} scale={[tulipOn, tulipOn, tulipOn]}>
          <PapanTeks position={[0.2, 0, -0.85]} rotY={-0.12} w={2.25} h={1.05} legs={1.12} draw={drawTanamPaksa} tiang="#5a3820" />
          {/* Bedengan kebun bunga tulip 3D warna-warni setinggi lutut */}
          <Bev s={[2.5, 0.2, 1.2]} at={[-0.55, 0.1, 0.1]} c="#523622" r={0.05} rough={0.94} />
          {[-1.35, -0.55, 0.25].map((tx, i) => (
            <Glb key={i} path="models/kit/nature/Flower_4_Group.gltf" position={[tx, 0.2, 0.1]} rotation={[0, i * 1.1, 0]} scale={0.34} />
          ))}
          {[-1.45, -1.0, -0.55, -0.1, 0.35].map((tx, i) => (
            <group key={`tl${i}`} position={[tx, 0.2, 0.22 + (i % 2) * -0.28]}>
              <mesh position={[0, 0.18, 0]} castShadow>
                <cylinderGeometry args={[0.025, 0.03, 0.36, 6]} />
                <meshStandardMaterial color="#3c7a32" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.39, 0]} castShadow>
                <sphereGeometry args={[0.10, 10, 8]} />
                <meshStandardMaterial color={["#e63228", "#f5c426", "#f06824", "#e63228", "#f5c426"][i]} roughness={0.45} />
              </mesh>
            </group>
          ))}
          {/* Tumpukan peti kayu Tank Doormat + roda keju Gouda kuning keemasan */}
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[1.35, 0, 0.05]} rotation={[0, -0.25, 0]} scale={0.95} />
          <Glb path="models/kit/gaya-acuan/peti_kayu.glb" position={[2.15, 0, -0.25]} rotation={[0, 0.2, 0]} scale={0.82} />
          <mesh position={[1.18, 0.78, 0.05]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.22, 18]} />
            <meshStandardMaterial color="#f5c430" roughness={0.42} />
          </mesh>
          <mesh position={[1.58, 0.76, 0.1]} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.20, 18]} />
            <meshStandardMaterial color="#e69e1c" roughness={0.44} />
          </mesh>
        </group>
      )}

      {/* 9. POS RONDA ASLI (pos_ronda.glb dari kit kampung modern — berdiri di sebelah Kincir Angin Belanda!) */}
      {rondaOn > 0.02 && (
        <group position={[6.9, 0.28, -0.15]} scale={[rondaOn, rondaOn, rondaOn]}>
          <Glb path="models/kit/kampung/pos_ronda.glb" position={[0, 0, 0]} rotation={[0, -0.28, 0]} scale={0.72} />
          <Spanduk f={f} teks="POS RONDA AMSTERDAM" sub="WAJIB JAGA MALAM · RT 01 BELANDA" position={[0.1, 0, 1.35]} rotY={-0.25} w={2.4} h={0.68} tiang={2.15} />
          <KursiPlastik position={[-1.4, 0, 0.85]} rotY={0.45} warna="#d8342a" />
        </group>
      )}

      {/* 10. WARUNG PECEL LELE VAN AMSTERDAM (Kit Warung + Spanduk menutup papan lama dengan rapi + MotorMatic + Food GLB!) */}
      {warungOn > 0.02 && (
        <group position={[-8.2, 0.28, 0.0]} scale={[warungOn, warungOn, warungOn]}>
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
          <MejaPlastik position={[2.1, 0, 1.25]} />
          <KursiPlastik position={[1.45, 0, 1.35]} rotY={0.6} warna="#d8342a" />
          <KursiPlastik position={[2.75, 0, 1.3]} rotY={-0.6} warna="#2f6db5" />
          <MotorMatic position={[-2.5, 0, 1.45]} rotY={0.35} warna="#c82824" />
          <Glb path="models/kit/food/CookingPot_Soup.glb" position={[2.0, 0.72, 1.2]} scale={0.65} />
          <Glb path="models/kit/food/Plate.glb" position={[2.28, 0.72, 1.35]} scale={0.65} />
          <Jemuran f={f} position={[-3.2, 0, -0.6]} rotY={0.2} />
        </group>
      )}

      {/* 11. SPANDUK DEMO RENDANG + KONFETI PAYOFF */}
      {demoOn > 0.02 && (
        <group
          position={[0.15, 0.28 + Math.abs(Math.sin(f * 0.22)) * 0.08, 0.95]}
          rotation={[0, 0, Math.sin(f * 0.22) * 0.04]}
          scale={[demoOn, demoOn, demoOn]}
        >
          <PapanTeks position={[0, 0, 0]} w={2.75} h={0.98} legs={1.85} draw={drawDemoRendang} tiang="#6a4420" />
        </group>
      )}
      <Konfeti f={f} t0={konfetiStart} pusat={[0.1, 0.45, 1.6]} lebar={8} />

      {/* 12. DETAIL LATAR DEPAN (SemakBergoyang & PotTanaman memberi kedalaman DoF khas Tank Doormat!) */}
      <SemakBergoyang f={f} position={[-5.2, 0.28, 4.4]} />
      <SemakBergoyang f={f} position={[4.8, 0.28, 4.6]} warna="#5a9a48" />
      <PotTanaman position={[-1.8, 0.28, 3.8]} jenis="bunga" />
      <PotTanaman position={[2.6, 0.28, 4.1]} jenis="palem" />
      <Glb path="models/kit/gaya-acuan/batu.glb" position={[-6.8, 0.26, 4.2]} scale={0.75} />
      <Glb path="models/kit/gaya-acuan/batu.glb" position={[6.5, 0.26, 4.3]} scale={0.85} />
    </group>
  );
};
