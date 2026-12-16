/* ================================================================== */
/* DUNIA "NASI PANAS DILARANG DITUTUP RAPAT" — properti 3D ber-bevel  */
/* di atas kit kampung modern (Gaya Tank Doormat, golden hour).       */
/* Teras dapur kampung, meja kayu, bakul/panci nasi + tutup logam &   */
/* tudung anyaman, uap nasi, tetesan embun kondensasi, koloni spora   */
/* Bacillus cereus 3D, hujan malam, kipas bambu, papan aturan dapur.  */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { Bev } from "../../kits/kampung-modern";
import { canvasTex, rnd } from "../uji-acuan/kit";

const FONT = "PoppinsXB, Arial Black, sans-serif";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------------------------------------------------------------- material kayu & anyaman */
const useKayu = () =>
  useMemo(() => {
    const tex = canvasTex(
      256,
      256,
      (c) => {
        c.fillStyle = "#7a5436";
        c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 90; i++) {
          c.fillStyle = rnd(i) > 0.5 ? "rgba(45,28,16,0.35)" : "rgba(165,122,82,0.28)";
          c.fillRect(0, rnd(i + 4) * 256, 256, 2 + rnd(i + 9) * 5);
        }
      },
      [2, 2],
    );
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  }, []);

const useAnyaman = () =>
  useMemo(() => {
    const tex = canvasTex(
      256,
      256,
      (c) => {
        c.fillStyle = "#c9a468";
        c.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 16) {
          for (let x = 0; x < 256; x += 16) {
            c.fillStyle = (x / 16 + y / 16) % 2 === 0 ? "#b28748" : "#dcb97e";
            c.fillRect(x + 1, y + 1, 14, 14);
          }
        }
      },
      [3, 3],
    );
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  }, []);

const useGenteng = () =>
  useMemo(() => {
    const tex = canvasTex(
      256,
      256,
      (c) => {
        c.fillStyle = "#a84c30";
        c.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 24) {
          c.fillStyle = "rgba(60,20,10,0.35)";
          c.fillRect(0, y, 256, 4);
        }
      },
      [4, 4],
    );
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 });
  }, []);

/* ---------------------------------------------------------------- papan aturan dapur diegetik */
export const gambarAturanNasi = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f2e6cc";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#8a221c";
  c.lineWidth = 14;
  c.strokeRect(12, 12, W - 24, H - 24);
  c.fillStyle = "#9a1f18";
  c.fillRect(26, 26, W - 52, 66);
  c.fillStyle = "#fff8e8";
  c.font = `bold 38px ${FONT}`;
  c.textAlign = "center";
  c.fillText("⚠ ATURAN DAPUR KAMPUNG", W / 2, 72);
  c.fillStyle = "#1d1814";
  c.font = `bold 44px ${FONT}`;
  c.fillText("DILARANG TUTUP", W / 2, 160);
  c.fillStyle = "#b0261e";
  c.font = `bold 46px ${FONT}`;
  c.fillText("NASI PANAS RAPAT!", W / 2, 218);
  c.fillStyle = "#4a3b2c";
  c.font = `bold 28px ${FONT}`;
  c.fillText("KIPAS DULU • AWAS PENUNGGU DAPUR", W / 2, 276);
};

/* ---------------------------------------------------------------- teras dapur kampung (lebar 7,4 m — bebas halangan tiang!) */
export const TerasDapur: React.FC<{ position: Vec3; malam: number }> = ({ position, malam }) => {
  return (
    <group position={position}>
      {/* lantai teras keramik hangat lebar */}
      <Bev s={[7.4, 0.16, 4.4]} at={[0, 0.08, 0]} r={0.03} c="#cbb99e" rough={0.86} />
      {/* dinding belakang dapur */}
      <Bev s={[7.2, 3.0, 0.22]} at={[0, 1.58, -2.08]} r={0.03} c="#e8dec8" rough={0.88} />
      {/* jendela dapur berbingkai kayu */}
      <Bev s={[1.65, 1.05, 0.12]} at={[1.75, 1.85, -1.94]} r={0.02} c="#5e3e26" rough={0.82} />
      <mesh position={[1.75, 1.85, -1.87]}>
        <planeGeometry args={[1.42, 0.84]} />
        <meshStandardMaterial color={malam > 0.5 ? "#1c2848" : "#8ec0dc"} roughness={0.18} metalness={0.15} />
      </mesh>
      {/* rak bumbu & kaleng di dinding kiri */}
      <Bev s={[1.7, 0.08, 0.36]} at={[-1.75, 1.75, -1.82]} r={0.02} c="#7a5436" rough={0.85} />
      {[
        [-2.25, "#d95b38", 0.18],
        [-1.9, "#e6b83a", 0.22],
        [-1.55, "#3f7d58", 0.16],
        [-1.2, "#4a6fa5", 0.20],
      ].map(([x, col, h], i) => (
        <mesh key={i} position={[x as number, 1.79 + (h as number) / 2, -1.82]} castShadow>
          <cylinderGeometry args={[0.075, 0.08, h as number, 12]} />
          <meshStandardMaterial color={col as string} roughness={0.4} />
        </mesh>
      ))}
      {/* 4 tiang kayu teras di pinggir luar x = ±3.5 (100% bersih dari kamera depan!) */}
      {[
        [-3.5, -1.9],
        [3.5, -1.9],
        [-3.5, 1.95],
        [3.5, 1.95],
      ].map(([x, z], i) => (
        <Bev key={i} s={[0.18, 3.0, 0.18]} at={[x, 1.58, z]} r={0.025} c="#6e4a2e" rough={0.86} />
      ))}
      {/* atap genteng miring */}
      <group position={[0, 3.25, 0.05]} rotation={[0.16, 0, 0]}>
        <Bev s={[7.8, 0.14, 5.1]} at={[0, 0, 0]} r={0.03} c="#a84c30" rough={0.86} />
      </group>
      {/* lampu gantung hangat */}
      <mesh position={[0, 2.88, 0.15]}>
        <cylinderGeometry args={[0.015, 0.015, 0.48, 8]} />
        <meshStandardMaterial color="#2a2420" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.62, 0.15]}>
        <coneGeometry args={[0.24, 0.16, 14, 1, true]} />
        <meshStandardMaterial color="#355844" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 2.54, 0.15]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshBasicMaterial color={malam > 0.3 ? "#ffe6a0" : "#fff8dc"} toneMapped={false} />
      </mesh>
      <pointLight
        position={[0, 2.38, 0.15]}
        color="#ffd48a"
        intensity={1.8 + malam * 12}
        distance={12}
        decay={2}
      />

      {/* MEJA MAKAN KAYU DI TENGAH TERAS (permukaan Y = 0.94) */}
      <group position={[0, 0.16, 0.15]}>
        <Bev s={[2.4, 0.09, 1.15]} at={[0, 0.74, 0]} r={0.025} c="#7a5436" rough={0.84} />
        {[
          [-1.02, -0.44],
          [1.02, -0.44],
          [-1.02, 0.44],
          [1.02, 0.44],
        ].map(([x, z], i) => (
          <Bev key={i} s={[0.1, 0.72, 0.1]} at={[x, 0.36, z]} r={0.02} c="#6a462b" rough={0.86} />
        ))}
        {/* teko & gelas air di sisi kanan meja */}
        <mesh position={[0.92, 0.90, -0.22]} castShadow>
          <cylinderGeometry args={[0.08, 0.11, 0.24, 14]} />
          <meshStandardMaterial color="#3c7a6e" roughness={0.25} metalness={0.35} />
        </mesh>
        <mesh position={[0.72, 0.85, -0.20]} castShadow>
          <cylinderGeometry args={[0.048, 0.04, 0.13, 12]} />
          <meshStandardMaterial color="#d8eef8" roughness={0.12} transparent opacity={0.75} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- KOMPOR GAS + API BIRU (saat Raka masak malam hujan!) */
export const KomporApi: React.FC<{ position: Vec3; f: number; nyala: boolean }> = ({ position, f, nyala }) => {
  if (!nyala) return null;
  const fl = 0.9 + 0.18 * Math.sin(f * 0.9);
  return (
    <group position={position}>
      <Bev s={[0.56, 0.07, 0.52]} at={[0, 0.035, 0]} r={0.015} c="#363a42" rough={0.45} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.18, 0.095, Math.sin(a) * 0.18]} scale={[1, fl, 1]}>
            <coneGeometry args={[0.024, 0.08, 6]} />
            <meshBasicMaterial color={i % 2 ? "#42b8ff" : "#8ce2ff"} toneMapped={false} />
          </mesh>
        );
      })}
      <pointLight position={[0, 0.12, 0]} color="#48b8ff" intensity={2.4 * fl} distance={3} decay={2} />
    </group>
  );
};

/* ---------------------------------------------------------------- TERMOMETER 3D ZONA BAHAYA 4–60°C (babak sains!) */
export const Termometer3D: React.FC<{ position: Vec3; f: number; aktif: boolean }> = ({ position, f, aktif }) => {
  if (!aktif) return null;
  const level = 0.52 + 0.08 * Math.sin(f * 0.15); // terjebak di zona bahaya 4–60°C!
  return (
    <group position={position}>
      {/* papan belakang termometer */}
      <Bev s={[0.24, 0.92, 0.05]} at={[0, 0.46, 0]} r={0.02} c="#f4efe4" rough={0.7} />
      {/* tabung kaca */}
      <mesh position={[0, 0.48, 0.032]}>
        <cylinderGeometry args={[0.032, 0.032, 0.72, 12]} />
        <meshStandardMaterial color="#dce6ee" roughness={0.18} />
      </mesh>
      {/* bola merkuri merah bawah */}
      <mesh position={[0, 0.10, 0.036]}>
        <sphereGeometry args={[0.062, 14, 12]} />
        <meshBasicMaterial color="#e83226" toneMapped={false} />
      </mesh>
      {/* isi merkuri zona bahaya */}
      <mesh position={[0, 0.12 + (0.64 * level) / 2, 0.036]}>
        <cylinderGeometry args={[0.022, 0.022, 0.64 * level, 10]} />
        <meshBasicMaterial color="#ff5a22" toneMapped={false} />
      </mesh>
      {/* penanda batas zona bahaya merah-oranye */}
      <Bev s={[0.26, 0.28, 0.015]} at={[0, 0.46, 0.022]} r={0.005} c="#ff9438" rough={0.6} />
    </group>
  );
};

/* ---------------------------------------------------------------- PANCI NASI + TUTUP LOGAM + TUDUNG BAMBU */
export const PanciNasi: React.FC<{
  position: Vec3;
  tutupLogam: number; // 0 = tersisih/terbuka, 1 = menutup rapat panci
  tudungBambu: number; // 0 = tidak dipakai, 1 = menutup bakul
  xray?: boolean; // transparan untuk visual sains di dalam panci
  basah?: number; // 0..1 permukaan nasi berkilau lembap/basi
}> = ({ position, tutupLogam, tudungBambu, xray = false, basah = 0 }) => {
  const anyam = useAnyaman();
  const lidY = lerp(0.76, 0.34, tutupLogam);
  const lidX = lerp(-0.52, 0, tutupLogam);
  const lidRotZ = lerp(0.55, 0, tutupLogam);

  return (
    <group position={position}>
      {/* badan panci/dandang aluminium ber-bevel */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.31, 0.27, 0.36, 24]} />
        <meshStandardMaterial
          color="#b8c0c8"
          roughness={0.26}
          metalness={0.78}
          transparent={xray}
          opacity={xray ? 0.26 : 1}
        />
      </mesh>
      {/* bibir panci */}
      <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.018, 10, 24]} />
        <meshStandardMaterial color="#d2dae2" roughness={0.2} metalness={0.85} />
      </mesh>
      {/* pegangan samping panci */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.33, 0.26, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.055, 0.012, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#2a2a30" roughness={0.6} />
        </mesh>
      ))}

      {/* gundukan nasi putih di dalam panci */}
      <mesh position={[0, 0.27, 0]} scale={[1, 0.42, 1]} receiveShadow>
        <sphereGeometry args={[0.275, 20, 14]} />
        <meshStandardMaterial
          color={basah > 0.3 ? "#e5e8d2" : "#faf8f2"}
          roughness={lerp(0.88, 0.22, basah)}
          metalness={0.02}
        />
      </mesh>
      {/* butiran tekstur atas nasi */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = i * 2.39, r = 0.06 + (i % 4) * 0.05;
        return (
          <mesh key={i} position={[Math.cos(a) * r, 0.36 - r * 0.18, Math.sin(a) * r]}>
            <sphereGeometry args={[0.042, 8, 6]} />
            <meshStandardMaterial color={basah > 0.4 ? "#dfe6c8" : "#ffffff"} roughness={lerp(0.85, 0.2, basah)} />
          </mesh>
        );
      })}

      {/* TUTUP LOGAM RAPAT (mengilap & memantulkan kondensasi) */}
      {tutupLogam > 0.01 && (
        <group position={[lidX, lidY, 0]} rotation={[0, 0, lidRotZ]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.29, 0.32, 0.06, 24]} />
            <meshStandardMaterial
              color="#c8d0d8"
              roughness={0.18}
              metalness={0.86}
              transparent={xray}
              opacity={xray ? 0.45 : 1}
            />
          </mesh>
          <mesh position={[0, 0.055, 0]} castShadow>
            <sphereGeometry args={[0.045, 12, 10]} />
            <meshStandardMaterial color="#252528" roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* TUDUNG SAJI ANYAMAN BAMBU (berpori udara, duduk rapi di atas panci) */}
      {tudungBambu > 0.01 && (
        <group position={[lerp(0.65, 0, tudungBambu), lerp(0.72, 0.48, tudungBambu), 0]} scale={0.75 + 0.25 * tudungBambu}>
          <mesh castShadow receiveShadow material={anyam}>
            <coneGeometry args={[0.45, 0.36, 18]} />
          </mesh>
          <mesh position={[0, 0.19, 0]}>
            <sphereGeometry args={[0.038, 10, 8]} />
            <meshStandardMaterial color="#6e4b28" roughness={0.8} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- UAP NASI PANAS */
export const UapNasi: React.FC<{ position: Vec3; f: number; kuat: number; terperangkap?: boolean }> = ({
  position,
  f,
  kuat,
  terperangkap = false,
}) => {
  if (kuat <= 0.02) return null;
  return (
    <group position={position}>
      {Array.from({ length: 12 }, (_, i) => {
        const cyc = ((f * 0.022 + i * 0.083) % 1);
        const maxH = terperangkap ? 0.24 : 0.92;
        const y = 0.36 + cyc * maxH;
        const spread = terperangkap ? 0.18 : 0.14 + cyc * 0.22;
        const ang = i * 1.9 + f * 0.04;
        const sc = (0.055 + cyc * 0.09) * kuat;
        const op = Math.sin(cyc * Math.PI) * 0.52 * kuat;
        return (
          <mesh key={i} position={[Math.cos(ang) * spread, y, Math.sin(ang) * spread]} scale={sc}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={op} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- TETESAN EMBUN KONDENSASI */
export const EmbunTetes: React.FC<{ position: Vec3; f: number; aktif: number }> = ({ position, f, aktif }) => {
  if (aktif <= 0.02) return null;
  return (
    <group position={position}>
      {Array.from({ length: 14 }, (_, i) => {
        const cyc = (f * 0.055 + i * 0.071) % 1;
        const a = i * 2.4;
        const r = 0.05 + (i % 4) * 0.055;
        const y = lerp(0.56, 0.34, cyc * cyc);
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} scale={[0.7, 1.35, 0.7]}>
            <sphereGeometry args={[0.024 * aktif, 8, 8]} />
            <meshStandardMaterial color="#8ae0ff" emissive="#48b8e8" emissiveIntensity={0.45} roughness={0.08} metalness={0.1} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- KOLONI BAKTERI BACILLUS CEREUS 3D */
export const BakteriBacillus: React.FC<{ position: Vec3; f: number; tingkat: number }> = ({ position, f, tingkat }) => {
  if (tingkat <= 0.02) return null;
  const count = Math.max(4, Math.round(tingkat * 28));
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, i) => {
        const a = i * 2.399 + f * 0.03 * (i % 2 ? 1 : -1);
        const r = 0.04 + ((i * 37) % 100) / 100 * 0.24;
        const y = 0.37 + ((i * 19) % 10) * 0.022 + Math.sin(f * 0.16 + i) * 0.018;
        const sc = 0.75 + 0.35 * Math.sin(f * 0.22 + i * 1.3);
        return (
          <group key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[i * 0.7, a, Math.sin(f * 0.12 + i) * 0.6]} scale={sc}>
            {/* kapsul batang Bacillus */}
            <mesh>
              <capsuleGeometry args={[0.018, 0.048, 6, 10]} />
              <meshStandardMaterial color="#6ce842" emissive="#42c820" emissiveIntensity={0.9} roughness={0.25} />
            </mesh>
            {/* titik racun cereulide merah-kuning di sekitar bakteri */}
            {i % 2 === 0 && (
              <mesh position={[0.035, 0.03 + Math.sin(f * 0.2 + i) * 0.015, 0]}>
                <sphereGeometry args={[0.012, 8, 6]} />
                <meshBasicMaterial color="#ff5232" toneMapped={false} />
              </mesh>
            )}
          </group>
        );
      })}
      <pointLight position={[0, 0.52, 0]} color="#68e840" intensity={tingkat * 3.5} distance={2.5} decay={2} />
    </group>
  );
};

/* ---------------------------------------------------------------- KIPAS ANYAMAN DI TANGAN (RetroInHand) */
export const KipasAnyaman: React.FC = () => {
  return (
    <group rotation={[0, 0, -0.35]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.014, 0.018, 0.24, 8]} />
        <meshStandardMaterial color="#7a5432" roughness={0.85} />
      </mesh>
      <Bev s={[0.28, 0.28, 0.02]} at={[0, 0.34, 0]} r={0.01} c="#c9a468" rough={0.9} />
    </group>
  );
};

/* ---------------------------------------------------------------- PIRING NASI + SENDOK */
export const PiringNasi: React.FC<{ position: Vec3; sisa?: number }> = ({ position, sisa = 1 }) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <cylinderGeometry args={[0.16, 0.11, 0.032, 18]} />
      <meshStandardMaterial color="#f5f3ee" roughness={0.22} />
    </mesh>
    {sisa > 0.05 && (
      <mesh position={[0, 0.032, 0]} scale={[1, 0.45 * sisa, 1]}>
        <sphereGeometry args={[0.11, 14, 10]} />
        <meshStandardMaterial color="#fffdf7" roughness={0.86} />
      </mesh>
    )}
  </group>
);

/* ---------------------------------------------------------------- HUJAN MALAM */
export const HujanMalam: React.FC<{ f: number; kuat: number; pusat: Vec3 }> = ({ f, kuat, pusat }) => {
  if (kuat <= 0.02) return null;
  return (
    <group position={pusat}>
      {Array.from({ length: 48 }, (_, i) => {
        const x = (rnd(i * 3 + 1) - 0.5) * 14;
        const z = (rnd(i * 5 + 2) - 0.5) * 10;
        const y = 6.5 - ((f * 0.42 + rnd(i * 7) * 8) % 6.5);
        return (
          <mesh key={i} position={[x, y, z]} rotation={[0, 0, 0.14]}>
            <cylinderGeometry args={[0.008, 0.008, 0.48, 4]} />
            <meshBasicMaterial color="#b8d4f0" transparent opacity={0.38 * kuat} />
          </mesh>
        );
      })}
    </group>
  );
};
