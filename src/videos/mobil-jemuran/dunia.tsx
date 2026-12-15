/* ================================================================== */
/* Dunia "Mobil Jemuran": benda "fasilitas umum" di atas mobil tetangga */
/* (sangkar burung, tampah kerupuk, kelereng), daun & debu tiga hari,  */
/* papan pengumuman, gerbang terkunci, garasi sewaan ujung gang.       */
/* Semua prosedural ber-bevel + tekstur kanvas lukis.                  */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { canvasTex, rnd, clamp01, smooth, Glb } from "../uji-acuan/kit";
import { Bev } from "../../kits/kampung-modern/props";

/* ---------------------------------------------------------------- sangkar burung + burung kenari */
export const SangkarBurung: React.FC<{ position: Vec3; f: number; muncul?: number; skala?: number }> = ({ position, f, muncul = 1, skala = 1 }) => {
  const s = skala * (muncul < 1 ? 0.6 + 0.4 * smooth(muncul) : 1 + Math.sin(f * 0.11) * 0.0);
  const ayun = Math.sin(f * 0.09) * 0.06;
  const lompat = Math.abs(Math.sin(f * 0.21)) * 0.05;
  return (
    <group position={position} scale={s}>
      {/* alas kayu */}
      <Bev s={[0.46, 0.06, 0.46]} at={[0, 0.03, 0]} c="#8a5a32" r={0.02} rough={0.7} />
      <group rotation={[0, 0, ayun]}>
        {/* jeruji melingkar */}
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <mesh key={i} position={[Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2]}><cylinderGeometry args={[0.007, 0.007, 0.5, 4]} /><meshStandardMaterial color="#d8c08a" roughness={0.5} metalness={0.3} /></mesh>;
        })}
        {[0.08, 0.3, 0.52].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.012, 6, 24]} /><meshStandardMaterial color="#c8a868" roughness={0.5} metalness={0.3} /></mesh>)}
        {/* kubah + kait */}
        <mesh position={[0, 0.55, 0]}><sphereGeometry args={[0.205, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#c8a868" wireframe roughness={0.5} /></mesh>
        <mesh position={[0, 0.8, 0]}><torusGeometry args={[0.05, 0.012, 6, 16]} /><meshStandardMaterial color="#c8a868" metalness={0.5} roughness={0.3} /></mesh>
        {/* tenggeran + kenari kuning */}
        <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.01, 0.01, 0.36, 6]} /><meshStandardMaterial color="#6a4a2a" /></mesh>
        <group position={[0.02, 0.3 + lompat, 0]}>
          <mesh scale={[1.25, 1, 1]}><sphereGeometry args={[0.06, 14, 10]} /><meshStandardMaterial color="#f6d23a" roughness={0.6} /></mesh>
          <mesh position={[0.07, 0.05, 0]}><sphereGeometry args={[0.04, 12, 8]} /><meshStandardMaterial color="#f6d23a" roughness={0.6} /></mesh>
          <mesh position={[0.115, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.014, 0.035, 6]} /><meshStandardMaterial color="#e8862a" /></mesh>
          {[-1, 1].map((k) => <mesh key={k} position={[0.09, 0.065, k * 0.03]}><sphereGeometry args={[0.008, 6, 6]} /><meshStandardMaterial color="#141210" /></mesh>)}
          <mesh position={[-0.08, 0.0, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.07, 0.015, 0.04]} /><meshStandardMaterial color="#e2b82a" /></mesh>
        </group>
        {/* kain penutup separuh (khas kicau mania) */}
        <mesh position={[-0.02, 0.5, 0]} rotation={[0, 0, 0.2]}><sphereGeometry args={[0.215, 16, 8, Math.PI * 0.9, Math.PI * 0.8, 0, Math.PI / 2.2]} /><meshStandardMaterial color="#2a5aa0" side={THREE.DoubleSide} roughness={0.9} /></mesh>
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- tampah kerupuk */
export const TampahKerupuk: React.FC<{ position: Vec3; rotY?: number; muncul?: number; kering?: number }> = ({ position, rotY = 0, muncul = 1, kering = 0 }) => {
  const krupuk = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const a = rnd(i * 3 + 1) * Math.PI * 2, r = Math.sqrt(rnd(i * 7 + 2)) * 0.36;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.06 + rnd(i + 11) * 0.03, rot: rnd(i + 5) * 6, t: rnd(i + 9) };
  }), []);
  const anyam = useMemo(() => canvasTex(256, 256, (c) => {
    c.fillStyle = "#c8a060"; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { c.fillStyle = (x + y) % 32 ? "#b08a4a" : "#d8b878"; c.fillRect(x, y, 15, 15); }
  }), []);
  const s = muncul < 1 ? 0.5 + 0.5 * smooth(muncul) : 1;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} castShadow receiveShadow><circleGeometry args={[0.45, 32]} /><meshStandardMaterial map={anyam} roughness={0.9} /></mesh>
      <mesh position={[0, 0.025, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.45, 0.025, 6, 32]} /><meshStandardMaterial color="#8a6030" roughness={0.8} /></mesh>
      {krupuk.map((k, i) => (
        <mesh key={i} position={[k.x, 0.03 + k.t * 0.01, k.z]} rotation={[-Math.PI / 2, 0, k.rot]} scale={[1 + kering * 0.35, 1 + kering * 0.35, 1]}>
          <circleGeometry args={[k.s, 9]} />
          <meshStandardMaterial color={new THREE.Color(k.t > 0.5 ? "#f2e0b8" : "#e8c8a0").lerp(new THREE.Color("#fffaf0"), kering).getStyle()} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- kelereng + lingkaran kapur */
export const Kelereng: React.FC<{ pusat: Vec3; f: number; t0: number; muncul?: number }> = ({ pusat, f, t0, muncul = 1 }) => {
  const warna = ["#2f8ad8", "#e8442a", "#2fa84a", "#f2c230", "#9a4ad8", "#f4f0e8", "#2fc8c8"];
  return (
    <group position={pusat}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.38, 0.42, 40]} /><meshStandardMaterial color="#f4f0e4" roughness={0.9} transparent opacity={0.85 * muncul} /></mesh>
      {warna.map((w, i) => {
        const a = rnd(i * 5) * Math.PI * 2, r = 0.05 + rnd(i * 3) * 0.28;
        const gul = i === 0 ? clamp01((f - t0 - 20) / 30) : 0; // satu kelereng disentil menggelinding
        return <mesh key={i} position={[Math.cos(a) * r + gul * 0.5, 0.045, Math.sin(a) * r - gul * 0.2]}><sphereGeometry args={[0.025, 14, 10]} /><meshStandardMaterial color={w} roughness={0.05} metalness={0.1} transparent opacity={0.92} envMapIntensity={1.6} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- daun kering & debu tiga hari di bodi mobil */
export const DaunDebu: React.FC<{ pusat: Vec3; atapY: number; kapY: number; jumlah: number; atapX?: number }> = ({ pusat, atapY, kapY, jumlah, atapX = -0.38 }) => {
  /* sedan 4,6 m: atap |x−atapX| < 0,6, kap mesin x > 1,0, bagasi x < −1,6; sisanya (kaca) dipindah ke atap */
  const daun = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    let x = (rnd(i * 2 + 1) - 0.5) * 4.2;
    const atap = Math.abs(x - atapX) < 0.6, kap = x > 1.0, bagasi = x < -1.6;
    if (!atap && !kap && !bagasi) x = atapX + (rnd(i + 31) - 0.5) * 1.1;
    const diAtap = !kap && !bagasi;
    return {
      x, z: (rnd(i * 4 + 3) - 0.5) * (diAtap ? 1.1 : 1.4), rot: rnd(i + 7) * 6, s: 0.05 + rnd(i + 13) * 0.05,
      y: diAtap ? atapY + 0.012 : kap ? kapY + 0.01 - (x - 1.0) * 0.06 : kapY + 0.06, warna: ["#b8742a", "#8a5a22", "#c8a04a", "#6a7a2a"][i % 4],
    };
  }), [atapX, atapY, kapY]);
  const n = Math.round(daun.length * clamp01(jumlah));
  return (
    <group position={pusat}>
      {daun.slice(0, n).map((d, i) => (
        <mesh key={i} position={[d.x, d.y, d.z]} rotation={[-Math.PI / 2, 0, d.rot]}>
          <planeGeometry args={[d.s * 1.8, d.s]} />
          <meshStandardMaterial color={d.warna} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- papan pengumuman "fasilitas umum" */
const gambarFasilitas = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f6f0de"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#2a6a3a"; c.lineWidth = 18; c.strokeRect(10, 10, W - 20, H - 20);
  c.fillStyle = "#2a6a3a"; c.fillRect(10, 10, W - 20, H * 0.3);
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#fff"; c.font = "bold 96px Arial"; c.fillText("FASILITAS UMUM", W / 2, H * 0.17);
  c.fillStyle = "#c0392b"; c.font = "bold 120px Arial"; c.fillText("GRATIS", W / 2, H * 0.48);
  c.fillStyle = "#2a1c10"; c.font = "bold 60px Arial"; c.fillText("silakan dipakai bersama", W / 2, H * 0.68);
  c.font = "italic 46px Arial"; c.fillStyle = "#5a4a3a"; c.fillText("— pengurus RT 05", W / 2, H * 0.84);
};
export const PapanFasilitas: React.FC<{ position: Vec3; rotY?: number; muncul?: number }> = ({ position, rotY = 0, muncul = 1 }) => {
  const tex = useMemo(() => canvasTex(1024, 640, (c) => gambarFasilitas(c, 1024, 640)), []);
  const s = 0.4 + 0.6 * smooth(muncul);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={[1, s, 1]}>
      {[-0.55, 0.55].map((x) => <Bev key={x} s={[0.07, 1.1, 0.07]} at={[x, 0.55, 0]} c="#7a5632" r={0.015} rough={0.9} />)}
      <mesh position={[0, 1.38, 0]} castShadow><boxGeometry args={[1.3, 0.81, 0.05]} /><meshStandardMaterial map={tex} roughness={0.7} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- kertas di kaca mobil */
export const KertasKaca: React.FC<{ position: Vec3; rotY?: number; tilt?: number }> = ({ position, rotY = 0, tilt = 0 }) => {
  const tex = useMemo(() => canvasTex(512, 360, (c) => {
    c.fillStyle = "#fbf8ee"; c.fillRect(0, 0, 512, 360);
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#c0392b"; c.font = "bold 64px Arial"; c.fillText("FASILITAS", 256, 110); c.fillText("UMUM", 256, 190);
    c.fillStyle = "#2a1c10"; c.font = "bold 40px Arial"; c.fillText("gratis :)", 256, 280);
    c.fillStyle = "rgba(240,220,120,0.6)"; c.fillRect(200, 0, 112, 30);
  }), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh rotation={[tilt, 0, 0]}>
        <planeGeometry args={[0.42, 0.3]} />
        <meshStandardMaterial map={tex} roughness={0.8} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-4} />
      </mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- gerbang geser + gembok */
export const Gerbang: React.FC<{ position: Vec3; lebar?: number; tinggi?: number }> = ({ position, lebar = 2.4, tinggi = 1.25 }) => (
  <group position={position}>
    <Bev s={[lebar, 0.05, 0.05]} at={[0, tinggi, 0]} c="#2a2e36" r={0.015} metal={0.4} />
    <Bev s={[lebar, 0.05, 0.05]} at={[0, 0.12, 0]} c="#2a2e36" r={0.015} metal={0.4} />
    {Array.from({ length: Math.round(lebar / 0.1) }, (_, i) => <Bev key={i} s={[0.035, tinggi - 0.1, 0.03]} at={[-lebar / 2 + 0.05 + i * 0.1, 0.07 + (tinggi - 0.1) / 2, 0]} c="#2a2e36" r={0.008} metal={0.4} shadow={false} />)}
    {/* gembok kuningan di tengah */}
    <Bev s={[0.08, 0.1, 0.04]} at={[0, 0.75, 0.05]} c="#d8b040" r={0.015} metal={0.8} rough={0.3} />
    <mesh position={[0, 0.82, 0.05]}><torusGeometry args={[0.03, 0.008, 6, 12, Math.PI]} /><meshStandardMaterial color="#c8ccd4" metalness={0.9} roughness={0.2} /></mesh>
  </group>
);

/* ---------------------------------------------------------------- garasi sewaan ujung gang */
const gambarGarasi = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f2c230"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#22160f"; c.lineWidth = 14; c.strokeRect(7, 7, W - 14, H - 14);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#22160f";
  c.font = "bold 130px Arial"; c.fillText("GARASI SEWA", W / 2, H * 0.4);
  c.font = "bold 70px Arial"; c.fillText("Rp350 rb / bulan", W / 2, H * 0.76);
};
export const GarasiSewa: React.FC<{ position: Vec3 }> = ({ position }) => {
  const tex = useMemo(() => canvasTex(1024, 320, (c) => gambarGarasi(c, 1024, 320)), []);
  const seng = useMemo(() => canvasTex(256, 256, (c) => { for (let x = 0; x < 256; x += 16) { c.fillStyle = x % 32 ? "#8a949e" : "#a8b2ba"; c.fillRect(x, 0, 16, 256); } }), []);
  const W = 5, D = 6.4, H = 3.0;
  return (
    <group position={position}>
      {/* dinding kiri, kanan, belakang; depan terbuka (rolling door tergulung) */}
      <Bev s={[0.25, H, D]} at={[-W / 2, H / 2, 0]} c="#e4ded2" r={0.04} rough={0.9} />
      <Bev s={[0.25, H, D]} at={[W / 2, H / 2, 0]} c="#e4ded2" r={0.04} rough={0.9} />
      <Bev s={[W, H, 0.25]} at={[0, H / 2, -D / 2]} c="#dcd6ca" r={0.04} rough={0.9} />
      <mesh position={[0, H + 0.12, 0]} rotation={[0.06, 0, 0]} castShadow receiveShadow><boxGeometry args={[W + 0.6, 0.1, D + 0.6]} /><meshStandardMaterial map={seng} roughness={0.5} metalness={0.5} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow><planeGeometry args={[W, D]} /><meshStandardMaterial color="#9a968e" roughness={0.9} /></mesh>
      <Bev s={[W, 0.4, 0.4]} at={[0, H - 0.2, D / 2]} c="#7a828a" r={0.08} metal={0.5} rough={0.4} />
      <mesh position={[0, H + 0.62, D / 2 + 0.05]}><planeGeometry args={[3.6, 1.1]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- kursi teras + meja kecil + gelas kopi */
export const GelasKopi: React.FC<{ position: Vec3; f: number }> = ({ position, f }) => (
  <group position={position}>
    {/* cangkir kopi BlenderKit (0,1 m) */}
    <Glb path="models/kit/blendkit/properti/cangkir-kopi.glb" scale={1.1} />
    {[0, 1, 2].map((k) => {
      const u = ((f * 0.02 + k / 3) % 1);
      return <mesh key={k} position={[Math.sin(f * 0.05 + k) * 0.02, 0.15 + u * 0.25, 0]}><sphereGeometry args={[0.02 + u * 0.03, 8, 6]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.3 * (1 - u)} depthWrite={false} /></mesh>;
    })}
  </group>
);
