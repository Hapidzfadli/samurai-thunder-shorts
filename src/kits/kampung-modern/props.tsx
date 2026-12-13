/* ================================================================== */
/* KIT KAMPUNG MODERN — properti modern Indonesia ber-bevel (12 Des 26) */
/* Standar: rules/dunia-rame-modern.md. Skala nyata (meter), asal di   */
/* tanah, menghadap +z, panjang kendaraan di sumbu x. Semua sudut      */
/* membulat (RoundedBox) + material cat semi-kilap → terbaca "modern", */
/* bukan balok polos. Warna lewat prop agar tiap video beda.           */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import type { Vec3 } from "../../engine/types";

type P = { position?: Vec3; rotY?: number; scale?: number };
const G: React.FC<P & { children: React.ReactNode }> = ({ position = [0, 0, 0], rotY = 0, scale = 1, children }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={scale}>{children}</group>
);
/** kotak ber-bevel: ukuran [w,h,d], posisi pusat */
export const Bev: React.FC<{ s: Vec3; at: Vec3; c: string; r?: number; rough?: number; metal?: number; rot?: Vec3; shadow?: boolean }> = ({ s, at, c, r = 0.03, rough = 0.45, metal = 0, rot = [0, 0, 0], shadow = true }) => (
  <RoundedBox args={s} radius={Math.min(r, Math.min(...s) / 2 - 1e-4)} smoothness={3} position={at} rotation={rot} castShadow={shadow} receiveShadow>
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} />
  </RoundedBox>
);
const Cyl: React.FC<{ r: [number, number]; h: number; at: Vec3; c: string; rot?: Vec3; rough?: number; metal?: number; seg?: number; opacity?: number }> = ({ r, h, at, c, rot = [0, 0, 0], rough = 0.5, metal = 0, seg = 20, opacity = 1 }) => (
  <mesh position={at} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r[0], r[1], h, seg]} />
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} transparent={opacity < 1} opacity={opacity} />
  </mesh>
);
const Roda: React.FC<{ at: Vec3; r: number; w: number }> = ({ at, r, w }) => (
  <group position={at}>
    {/* poros roda = sumbu z (kendaraan memanjang di x) */}
    <mesh castShadow><torusGeometry args={[r * 0.76, r * 0.24, 10, 22]} /><meshStandardMaterial color="#1c1c20" roughness={0.85} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r * 0.55, r * 0.55, w * 0.6, 16]} /><meshStandardMaterial color="#b8bec8" metalness={0.6} roughness={0.3} /></mesh>
    {[0, 1, 2, 3, 4].map((k) => <mesh key={k} rotation={[0, 0, (k * Math.PI * 2) / 5]} position={[0, 0, w * 0.31]}><planeGeometry args={[r * 1.0, r * 0.12]} /><meshStandardMaterial color="#5a5e66" side={THREE.DoubleSide} /></mesh>)}
  </group>
);

/* ---------------------------------------------------------------- MOTOR MATIC (±1,85 m, skuter modern) */
export const MotorMatic: React.FC<P & { warna?: string; spin?: number }> = ({ warna = "#d8342a", spin = 0, ...p }) => (
  <G {...p}>
    {/* profil skuter matic (depan = +x): roda 14", bodi belakang gemuk, dek datar, perisai kaki miring ikut garpu */}
    <group position={[0.62, 0.25, 0]} rotation={[0, 0, spin]}><Roda at={[0, 0, 0]} r={0.25} w={0.11} /></group>
    <group position={[-0.6, 0.25, 0]} rotation={[0, 0, spin]}><Roda at={[0, 0, 0]} r={0.25} w={0.13} /></group>
    <Bev s={[0.78, 0.36, 0.34]} at={[-0.46, 0.6, 0]} c={warna} r={0.14} rough={0.22} />
    <Bev s={[0.42, 0.18, 0.2]} at={[-0.5, 0.36, 0.08]} c="#3a3e46" r={0.06} rough={0.5} />
    <Bev s={[0.74, 0.11, 0.3]} at={[-0.42, 0.83, 0]} c="#1c1b22" r={0.05} rough={0.7} />
    <Bev s={[0.6, 0.08, 0.3]} at={[0.06, 0.34, 0]} c="#2a2a30" r={0.03} rough={0.6} />
    <Bev s={[0.16, 0.78, 0.36]} at={[0.42, 0.7, 0]} c={warna} r={0.07} rough={0.22} rot={[0, 0, 0.22]} />
    <Cyl r={[0.03, 0.03]} h={0.75} at={[0.55, 0.62, 0]} c="#3a3e46" metal={0.5} rough={0.35} rot={[0, 0, 0.22]} />
    <Bev s={[0.26, 0.08, 0.16]} at={[0.62, 0.53, 0]} c={warna} r={0.04} rough={0.22} rot={[0, 0, -0.15]} />
    {/* kepala kemudi + stang + lampu depan */}
    <Bev s={[0.22, 0.14, 0.3]} at={[0.36, 1.1, 0]} c={warna} r={0.06} rough={0.22} />
    <Cyl r={[0.016, 0.016]} h={0.66} at={[0.32, 1.16, 0]} c="#1c1b22" rot={[Math.PI / 2, 0, 0]} />
    <mesh position={[0.48, 1.08, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.06, 16]} /><meshBasicMaterial color="#fff6d0" toneMapped={false} /></mesh>
    {[-0.24, 0.24].map((z) => <group key={z}><Cyl r={[0.008, 0.008]} h={0.14} at={[0.3, 1.25, z * 0.85]} c="#1c1b22" /><Bev s={[0.03, 0.05, 0.09]} at={[0.3, 1.33, z * 0.85]} c="#1c1b22" r={0.012} /></group>)}
    {/* lampu belakang + plat nomor */}
    <mesh position={[-0.86, 0.66, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.18, 0.06]} /><meshBasicMaterial color="#ff3a2a" toneMapped={false} /></mesh>
    <Bev s={[0.02, 0.1, 0.22]} at={[-0.86, 0.48, 0]} c="#1c1b22" r={0.008} />
  </G>
);

/* ---------------------------------------------------------------- GALON air (19 L) + rak */
export const Galon: React.FC<P & { isi?: number }> = ({ isi = 1, ...p }) => (
  <G {...p}>
    <Cyl r={[0.135, 0.135]} h={0.4} at={[0, 0.22, 0]} c="#7cc4ff" rough={0.08} opacity={0.7} />
    <Cyl r={[0.06, 0.135]} h={0.06} at={[0, 0.45, 0]} c="#7cc4ff" rough={0.08} opacity={0.7} />
    <Cyl r={[0.035, 0.035]} h={0.05} at={[0, 0.5, 0]} c="#2f6db5" rough={0.4} />
    {isi > 0 && <Cyl r={[0.12, 0.12]} h={0.36 * isi} at={[0, 0.04 + 0.18 * isi, 0]} c="#bfe6ff" rough={0.1} opacity={0.5} />}
    <mesh position={[0, 0.25, 0.137]}><planeGeometry args={[0.16, 0.1]} /><meshStandardMaterial color="#2f6db5" /></mesh>
  </G>
);

/* ---------------------------------------------------------------- KURSI PLASTIK (bisa ditumpuk) */
export const KursiPlastik: React.FC<P & { warna?: string; tumpuk?: number }> = ({ warna = "#d8342a", tumpuk = 1, ...p }) => (
  <G {...p}>
    {Array.from({ length: tumpuk }, (_, i) => (
      <group key={i} position={[0, i * 0.05, -i * 0.01]}>
        <Bev s={[0.44, 0.04, 0.42]} at={[0, 0.44, 0]} c={warna} r={0.018} rough={0.35} />
        <Bev s={[0.44, 0.36, 0.035]} at={[0, 0.66, -0.2]} c={warna} r={0.016} rough={0.35} rot={[-0.12, 0, 0]} />
        {[[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].map(([x, z], k) => <Bev key={k} s={[0.04, 0.45, 0.04]} at={[x * 1.05, 0.22, z * 1.05]} c={warna} r={0.015} rough={0.35} rot={[z * 0.25, 0, -x * 0.25]} />)}
      </group>
    ))}
  </G>
);
export const MejaPlastik: React.FC<P & { warna?: string }> = ({ warna = "#f4f4f0", ...p }) => (
  <G {...p}>
    <Bev s={[0.7, 0.04, 0.7]} at={[0, 0.7, 0]} c={warna} r={0.018} rough={0.35} />
    {[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z], k) => <Bev key={k} s={[0.045, 0.7, 0.045]} at={[x, 0.35, z]} c={warna} r={0.016} rough={0.35} />)}
  </G>
);

/* ---------------------------------------------------------------- PARABOLA & AC OUTDOOR (detail atap/dinding) */
export const Parabola: React.FC<P> = (p) => (
  <G {...p}>
    <Cyl r={[0.03, 0.03]} h={0.7} at={[0, 0.35, 0]} c="#9aa3ae" metal={0.5} rough={0.35} />
    <mesh position={[0, 0.78, 0.04]} rotation={[-0.9, 0, 0]} castShadow><sphereGeometry args={[0.42, 24, 10, 0, Math.PI * 2, 0, 0.6]} /><meshStandardMaterial color="#e86a1a" roughness={0.4} side={THREE.DoubleSide} /></mesh>
    <Cyl r={[0.01, 0.01]} h={0.4} at={[0, 0.9, 0.22]} c="#1c1b22" rot={[0.7, 0, 0]} />
  </G>
);
export const ACOutdoor: React.FC<P & { f?: number }> = ({ f = 0, ...p }) => (
  <G {...p}>
    <Bev s={[0.78, 0.55, 0.28]} at={[0, 0.275, 0]} c="#eef0f2" r={0.03} rough={0.35} />
    <mesh position={[-0.12, 0.28, 0.142]}><circleGeometry args={[0.2, 24]} /><meshStandardMaterial color="#3a3e46" /></mesh>
    {[0, 1, 2].map((k) => <mesh key={k} position={[-0.12, 0.28, 0.146]} rotation={[0, 0, f * 0.9 + k * 2.09]}><planeGeometry args={[0.36, 0.06]} /><meshStandardMaterial color="#9aa3ae" /></mesh>)}
    {[0, 1, 2, 3, 4].map((k) => <mesh key={`g${k}`} position={[-0.12, 0.12 + k * 0.08, 0.15]}><planeGeometry args={[0.42, 0.012]} /><meshStandardMaterial color="#d8dce2" /></mesh>)}
    <Bev s={[0.84, 0.04, 0.4]} at={[0, -0.02, 0.06]} c="#5a5e66" r={0.01} />
  </G>
);

/* ---------------------------------------------------------------- POT TANAMAN, EMBER, SANDAL, TONG SAMPAH */
export const PotTanaman: React.FC<P & { jenis?: "lidah" | "bunga" | "palem"; pot?: string }> = ({ jenis = "lidah", pot = "#c8673a", ...p }) => (
  <G {...p}>
    <Cyl r={[0.17, 0.12]} h={0.28} at={[0, 0.14, 0]} c={pot} rough={0.8} />
    <Cyl r={[0.165, 0.165]} h={0.02} at={[0, 0.27, 0]} c="#4a3020" rough={1} />
    {jenis === "lidah" && Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * 0.05, 0.45, Math.sin(i * 2.4) * 0.05]} rotation={[Math.sin(i * 2.4) * 0.35, 0, -Math.cos(i * 2.4) * 0.35]} castShadow><coneGeometry args={[0.035, 0.42 + (i % 3) * 0.08, 4]} /><meshStandardMaterial color={i % 2 ? "#3f7a3a" : "#5a9a48"} roughness={0.6} /></mesh>)}
    {jenis === "bunga" && <>{Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * 0.09, 0.4 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.09]} castShadow><sphereGeometry args={[0.08, 10, 8]} /><meshStandardMaterial color="#4f8a3a" roughness={0.7} /></mesh>)}{Array.from({ length: 6 }, (_, i) => <mesh key={`b${i}`} position={[Math.cos(i * 1.7) * 0.1, 0.5 + (i % 2) * 0.04, Math.sin(i * 1.7) * 0.1]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color={["#ff5a8a", "#ffd24a", "#ffffff"][i % 3]} /></mesh>)}</>}
    {jenis === "palem" && Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[Math.cos(i * 1.05) * 0.16, 0.7, Math.sin(i * 1.05) * 0.16]} rotation={[Math.sin(i * 1.05) * 0.9, 0, -Math.cos(i * 1.05) * 0.9]} castShadow><boxGeometry args={[0.05, 0.55, 0.01]} /><meshStandardMaterial color="#4a8a3a" roughness={0.6} /></mesh>)}
  </G>
);
export const Ember: React.FC<P & { warna?: string }> = ({ warna = "#2f8ad8", ...p }) => (
  <G {...p}>
    <Cyl r={[0.15, 0.12]} h={0.28} at={[0, 0.14, 0]} c={warna} rough={0.4} />
    <mesh position={[0, 0.3, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.15, 0.008, 6, 20, Math.PI]} /><meshStandardMaterial color="#1c1b22" /></mesh>
  </G>
);
export const Sandal: React.FC<P & { warna?: string }> = ({ warna = "#2f6db5", ...p }) => (
  <G {...p}>
    {[-0.07, 0.07].map((x, i) => <group key={i} position={[x, 0, i * 0.04]} rotation={[0, i * 0.3 - 0.1, 0]}>
      <Bev s={[0.1, 0.025, 0.26]} at={[0, 0.0125, 0]} c="#f4f0e8" r={0.01} />
      <Bev s={[0.1, 0.012, 0.04]} at={[0, 0.03, 0.04]} c={warna} r={0.005} rot={[0, 0, 0]} />
    </group>)}
  </G>
);
export const TongSampah: React.FC<P & { warna?: string }> = ({ warna = "#2f7ad8", ...p }) => (
  <G {...p}>
    <Bev s={[0.5, 0.82, 0.5]} at={[0, 0.41, 0]} c={warna} r={0.06} rough={0.4} />
    <Bev s={[0.54, 0.06, 0.56]} at={[0, 0.85, -0.01]} c={warna} r={0.025} rough={0.4} />
    {[-0.2, 0.2].map((x) => <Roda key={x} at={[x, 0.07, -0.24]} r={0.07} w={0.05} />)}
  </G>
);

/* ---------------------------------------------------------------- JEMURAN berkibar (tiang + tali + kain) */
const KAIN = ["#ff6b8a", "#5ab0ff", "#ffd24a", "#f4f4f0", "#7ed87a", "#c58aff"];
export const Jemuran: React.FC<P & { f: number; panjang?: number; n?: number }> = ({ f, panjang = 2.4, n = 5, ...p }) => (
  <G {...p}>
    {[-panjang / 2, panjang / 2].map((x) => <Cyl key={x} r={[0.025, 0.03]} h={1.8} at={[x, 0.9, 0]} c="#9aa3ae" metal={0.4} rough={0.4} />)}
    <mesh position={[0, 1.74, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.006, 0.006, panjang, 6]} /><meshStandardMaterial color="#f4f0e8" /></mesh>
    {Array.from({ length: n }, (_, i) => {
      const x = -panjang / 2 + ((i + 0.5) / n) * panjang, w = (panjang / n) * 0.8, h = 0.45 + (i % 3) * 0.12;
      return <mesh key={i} position={[x, 1.74 - h / 2, 0]} rotation={[Math.sin(f * 0.11 + i * 1.3) * 0.22, Math.sin(f * 0.07 + i) * 0.15, 0]} castShadow>
        <planeGeometry args={[w, h]} /><meshStandardMaterial color={KAIN[i % KAIN.length]} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>;
    })}
  </G>
);

/* ---------------------------------------------------------------- SPANDUK kain bertulisan (berkibar pelan) */
export const Spanduk: React.FC<P & { f: number; teks: string; sub?: string; w?: number; h?: number; warna?: string; tinta?: string; tiang?: number }> = ({ f, teks, sub, w = 2.6, h = 0.7, warna = "#ffd21a", tinta = "#c0392b", tiang = 2.3, ...p }) => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = Math.round((1024 * h) / w); const c = cv.getContext("2d")!;
    c.fillStyle = warna; c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = tinta; c.lineWidth = 14; c.strokeRect(10, 10, cv.width - 20, cv.height - 20);
    c.fillStyle = tinta; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `800 ${Math.round(cv.height * (sub ? 0.42 : 0.55))}px PoppinsXB, Arial Black, sans-serif`;
    c.fillText(teks, cv.width / 2, cv.height * (sub ? 0.38 : 0.52), cv.width - 60);
    if (sub) { c.fillStyle = "#1c1b22"; c.font = `700 ${Math.round(cv.height * 0.2)}px PoppinsXB, Arial Black, sans-serif`; c.fillText(sub, cv.width / 2, cv.height * 0.78, cv.width - 60); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [teks, sub, w, h, warna, tinta]);
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 16, 4), [w, h]);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, Math.sin(x * 3 + f * 0.12) * 0.03 * (1 - Math.abs(y) / h)); }
  pos.needsUpdate = true; geo.computeVertexNormals();
  return (
    <G {...p}>
      {[-w / 2 - 0.03, w / 2 + 0.03].map((x) => <Cyl key={x} r={[0.025, 0.03]} h={tiang} at={[x, tiang / 2, 0]} c="#7a5632" rough={0.9} />)}
      <mesh geometry={geo} position={[0, tiang - h / 2 - 0.05, 0]} castShadow><meshStandardMaterial map={tex} roughness={0.85} side={THREE.DoubleSide} /></mesh>
    </G>
  );
};

/* ---------------------------------------------------------------- TIANG LISTRIK BETON + KABEL melengkung (catenary) */
export const TiangBeton: React.FC<P & { tinggi?: number }> = ({ tinggi = 7.5, ...p }) => (
  <G {...p}>
    <Cyl r={[0.09, 0.14]} h={tinggi} at={[0, tinggi / 2, 0]} c="#b8b4aa" rough={0.85} seg={12} />
    <Bev s={[1.2, 0.08, 0.08]} at={[0, tinggi - 0.4, 0]} c="#5a5e66" r={0.02} />
    {[-0.5, 0, 0.5].map((x) => <Cyl key={x} r={[0.03, 0.03]} h={0.12} at={[x, tinggi - 0.3, 0]} c="#f4f4f0" rough={0.3} />)}
    <Cyl r={[0.18, 0.18]} h={0.5} at={[0.22, tinggi - 1.2, 0]} c="#8a9098" metal={0.3} rough={0.5} />
  </G>
);
/** kabel menggantung antara titik-titik (dunia); `sag` = lengkung tengah (m) */
export const Kabel: React.FC<{ pts: Vec3[]; sag?: number; tebal?: number; warna?: string; jalur?: number }> = ({ pts, sag = 0.5, tebal = 0.012, warna = "#1c1b22", jalur = 3 }) => {
  const geos = useMemo(() => {
    const out: THREE.TubeGeometry[] = [];
    for (let k = 0; k < jalur; k++) for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]).add(new THREE.Vector3((k - (jalur - 1) / 2) * 0.5, 0.1, 0)), b = new THREE.Vector3(...pts[i + 1]).add(new THREE.Vector3((k - (jalur - 1) / 2) * 0.5, 0.1, 0));
      const P = Array.from({ length: 13 }, (_, j) => { const t = j / 12; const v = a.clone().lerp(b, t); v.y -= sag * (1 + k * 0.15) * 4 * t * (1 - t); return v; });
      out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 24, tebal, 5, false));
    }
    return out;
  }, [JSON.stringify(pts), sag, tebal, jalur]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group>{geos.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color={warna} roughness={0.8} /></mesh>)}</group>;
};

/* ---------------------------------------------------------------- LAMPU JALAN LED modern */
export const LampuJalan: React.FC<P & { nyala?: number }> = ({ nyala = 0, ...p }) => (
  <G {...p}>
    <Cyl r={[0.05, 0.07]} h={5} at={[0, 2.5, 0]} c="#3a3e46" metal={0.5} rough={0.35} seg={12} />
    <Bev s={[1.0, 0.06, 0.06]} at={[0.45, 4.95, 0]} c="#3a3e46" r={0.02} metal={0.5} />
    <Bev s={[0.5, 0.07, 0.2]} at={[0.9, 4.92, 0]} c="#2a2e36" r={0.03} metal={0.4} />
    <mesh position={[0.9, 4.88, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[0.42, 0.14]} /><meshBasicMaterial color={nyala > 0.5 ? "#fff4d0" : "#c8ccd4"} toneMapped={false} side={THREE.DoubleSide} /></mesh>
  </G>
);

/* ---------------------------------------------------------------- WARUNG modern: kios + rolling door + kanopi + rak minuman */
export const Warung: React.FC<P & { nama?: string; warna?: string; buka?: number; f?: number }> = ({ nama = "WARUNG BERKAH", warna = "#2f8a6a", buka = 0.75, f = 0, ...p }) => {
  const rolling = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const c = cv.getContext("2d")!; for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? "#b8bcc4" : "#d8dce2"; c.fillRect(0, i * 8, 64, 8); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t; }, []);
  const papan = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 160; const c = cv.getContext("2d")!; c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1024, 160); c.fillStyle = warna; c.fillRect(0, 130, 1024, 30); c.fillStyle = "#1c1b22"; c.font = "800 96px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nama, 512, 70, 980); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }, [nama, warna]);
  const W = 3.0, H = 2.8, D = 2.4, dh = 2.2 * (1 - buka);
  return (
    <G {...p}>
      <Bev s={[W, H, D - 1]} at={[0, H / 2, -D / 2 - 0.5]} c="#f2ece0" r={0.04} rough={0.8} />
      {[-W / 2 + 0.1, W / 2 - 0.1].map((x) => <Bev key={x} s={[0.2, H, 1.0]} at={[x, H / 2, -0.5]} c="#f2ece0" r={0.03} rough={0.8} />)}
      <Bev s={[W, 0.5, 1.0]} at={[0, H - 0.25, -0.5]} c="#f2ece0" r={0.03} rough={0.8} />
      <Bev s={[W + 0.1, 0.18, D + 0.1]} at={[0, H + 0.09, -D / 2]} c="#5a5e66" r={0.04} />
      {/* lubang toko (gelap) + rolling door setengah turun */}
      <mesh position={[0, 1.15, -0.95]}><planeGeometry args={[2.5, 2.2]} /><meshStandardMaterial color="#3a3228" /></mesh>
      {/* bukaan toko: dinding depan dibelah (kusen) */}
      <Bev s={[0.25, 2.3, 0.1]} at={[-1.375, 1.15, 0.02]} c="#e8e2d4" r={0.02} /><Bev s={[0.25, 2.3, 0.1]} at={[1.375, 1.15, 0.02]} c="#e8e2d4" r={0.02} />
      {dh > 0.02 && <mesh position={[0, 2.25 - dh / 2, -0.02]}><planeGeometry args={[2.5, dh]} /><meshStandardMaterial map={rolling} metalness={0.3} roughness={0.5} /></mesh>}
      {/* rak minuman warna-warni */}
      {[0, 1, 2].map((r) => Array.from({ length: 9 }, (_, i) => <Bev key={`${r}-${i}`} s={[0.12, 0.26, 0.1]} at={[-1.0 + i * 0.25, 0.45 + r * 0.42, -0.8]} c={["#e04a3a", "#2f8ad8", "#ffd24a", "#3aa860", "#f08a2a"][(i + r) % 5]} r={0.03} rough={0.3} shadow={false} />))}
      {/* etalase kaca depan */}
      <Bev s={[2.2, 0.9, 0.5]} at={[0, 0.45, 0.35]} c="#f4f4f0" r={0.03} rough={0.4} />
      <mesh position={[0, 0.62, 0.605]}><planeGeometry args={[2.0, 0.4]} /><meshStandardMaterial color="#9ad4ff" roughness={0.05} metalness={0.3} transparent opacity={0.6} /></mesh>
      {/* kanopi bergaris */}
      {Array.from({ length: 8 }, (_, i) => <Bev key={`k${i}`} s={[W / 8, 0.04, 1.1]} at={[-W / 2 + (i + 0.5) * (W / 8), 2.45, 0.5]} rot={[0.28, 0, 0]} c={i % 2 ? "#f4f4f0" : warna} r={0.01} rough={0.7} />)}
      <mesh position={[0, 2.78, 0.08]}><planeGeometry args={[W - 0.1, 0.46]} /><meshStandardMaterial map={papan} roughness={0.6} /></mesh>
      {/* kemasan sachet bergantung (bergoyang) */}
      {Array.from({ length: 10 }, (_, i) => <mesh key={`s${i}`} position={[-1.1 + i * 0.24, 2.0, 0.12]} rotation={[Math.sin(f * 0.08 + i) * 0.12, 0, 0]}><planeGeometry args={[0.16, 0.32]} /><meshStandardMaterial color={["#ffd24a", "#e04a3a", "#2f8ad8", "#ff8ad0"][i % 4]} side={THREE.DoubleSide} /></mesh>)}
    </G>
  );
};

/* ---------------------------------------------------------------- PAGAR besi minimalis */
export const PagarMinimalis: React.FC<P & { panjang?: number; tinggi?: number; warna?: string }> = ({ panjang = 4, tinggi = 1.2, warna = "#2a2e36", ...p }) => (
  <G {...p}>
    <Bev s={[panjang, 0.3, 0.22]} at={[0, 0.15, 0]} c="#e8e4dc" r={0.02} rough={0.8} />
    {[-panjang / 2, panjang / 2].map((x) => <Bev key={x} s={[0.22, tinggi + 0.2, 0.22]} at={[x, (tinggi + 0.2) / 2, 0]} c="#e8e4dc" r={0.02} rough={0.8} />)}
    <Bev s={[panjang, 0.05, 0.05]} at={[0, tinggi, 0]} c={warna} r={0.015} metal={0.4} />
    {Array.from({ length: Math.round(panjang / 0.12) }, (_, i) => <Bev key={i} s={[0.06, tinggi - 0.3, 0.025]} at={[-panjang / 2 + 0.12 + i * 0.12, 0.3 + (tinggi - 0.3) / 2, 0]} c={warna} r={0.008} metal={0.4} shadow={false} />)}
  </G>
);
