/* ================================================================== */
/* DUNIA "POHON ASAM" — properti khusus di atas kit kampung modern.    */
/* Pohon asam raksasa prosedural (batang bertekstur, dahan, kanopi     */
/* gumpal + polong asam, dahan lapuk yang retak & jatuh), pos ronda    */
/* bambu + kentongan + bohlam, tikar pandan, bantal, galah bambu 3D,   */
/* kalong, nyamuk, kelabang, daun gugur, CO₂ melayang, label PENUNGGU. */
/* Semua fungsi murni dari frame `f`.                                   */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { Bev } from "../../kits/kampung-modern";
import { canvasTex, rnd } from "../uji-acuan/kit";
import { DAHAN_A, DAHAN_B, DAHAN_JATUH_A, DAHAN_JATUH_B } from "./kamera";

const FONT = "PoppinsXB, Arial Black, sans-serif";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const Y = new THREE.Vector3(0, 1, 0);

/** silinder di antara dua titik (dahan, galah, tiang) */
export const Seg: React.FC<{ a: Vec3; b: Vec3; r0: number; r1?: number; mat: THREE.Material; seg?: number }> = ({ a, b, r0, r1, mat, seg = 10 }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  const m = A.clone().add(B).multiplyScalar(0.5);
  return (
    <mesh position={m} quaternion={q} material={mat} castShadow receiveShadow>
      <cylinderGeometry args={[r1 ?? r0 * 0.7, r0, L, seg]} />
    </mesh>
  );
};

/* ---------------------------------------------------------------- material bersama */
const useKulitKayu = () => useMemo(() => {
  const tex = canvasTex(256, 512, (c) => {
    c.fillStyle = "#5a4232"; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 140; i++) {
      const x = rnd(i) * 256, w = 2 + rnd(i + 9) * 7, l = 40 + rnd(i + 3) * 160, y = rnd(i + 5) * 512;
      c.fillStyle = rnd(i + 7) > 0.5 ? "rgba(40,28,20,0.55)" : "rgba(130,104,80,0.45)"; c.fillRect(x, y, w, l);
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(110,130,80,0.35)"; c.beginPath(); c.arc(rnd(i * 3) * 256, rnd(i * 5) * 512, 6 + rnd(i) * 14, 0, 7); c.fill(); } // lumut
  }, [1, 2]);
  return new THREE.MeshStandardMaterial({ map: tex, color: "#ffffff", roughness: 0.95 });
}, []);

/* ---------------------------------------------------------------- POHON ASAM RAKSASA */
type Dahan = { a: Vec3; b: Vec3; r: number };
const DAHAN: Dahan[] = [
  { a: [0.1, 4.2, 0], b: [3.2, 7.4, -1.6], r: 0.34 },
  { a: [0, 4.3, 0], b: [-2.8, 7.6, -2.2], r: 0.34 },
  { a: [0, 4.4, 0.1], b: [0.9, 8.8, 1.2], r: 0.32 },
  { a: [-0.1, 4.3, 0.2], b: [-1.8, 8.1, 2.6], r: 0.3 },
  { a: [0.2, 4.1, 0.3], b: DAHAN_A, r: 0.3 },              // pangkal dahan lapuk (tetap di pohon)
  { a: [-0.3, 3.9, 0.5], b: [-4.3, 4.95, 1.8], r: 0.2 },   // dahan lapuk kedua (berlabel PENUNGGU)
  { a: [3.2, 7.4, -1.6], b: [5.2, 7.6, -0.4], r: 0.16 },
  { a: [-2.8, 7.6, -2.2], b: [-5.0, 7.2, -0.8], r: 0.16 },
  { a: [0.9, 8.8, 1.2], b: [2.6, 9.6, 3.0], r: 0.14 },
  { a: [-1.8, 8.1, 2.6], b: [-3.6, 7.4, 3.8], r: 0.14 },
];
/** titik di dahan lapuk kedua tempat label PENUNGGU digantung */
export const TITIK_TAG: Vec3 = lerpV(DAHAN[5].a, DAHAN[5].b, 0.6);

const GUMPAL: { p: Vec3; s: number; c: number }[] = (() => {
  const o: { p: Vec3; s: number; c: number }[] = [];
  for (let i = 0; i < 78; i++) {
    const a = rnd(i * 3 + 1) * Math.PI * 2, r = Math.sqrt(rnd(i * 3 + 2)) * 6.0;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const yTop = 9.6 - (r / 6) * (r / 6) * 3.4;
    const y = lerp(yTop - 1.6, yTop, rnd(i * 3 + 3));
    if (x > 2.4 && x < 7 && z > 0.8 && z < 3.4 && y < 6.4) continue; // ruang dahan lapuk (punya gumpal sendiri)
    o.push({ p: [x, y, z], s: 1.1 + rnd(i * 7) * 0.9, c: i % 5 });
  }
  DAHAN.slice(6).forEach((d, i) => o.push({ p: d.b, s: 1.4, c: i % 5 }));
  return o;
})();
const HIJAU = ["#3f6b2c", "#4c7a33", "#36602a", "#5a8a3a", "#44702f"];

/** gumpal daun asam (daun majemuk halus → gumpal ber-facet dengan tekstur daun kecil) */
const useDaunMat = () => useMemo(() => HIJAU.map((h, k) => {
  const tex = canvasTex(256, 256, (c) => {
    c.fillStyle = h; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 380; i++) {
      const x = rnd(i + k * 999) * 256, y = rnd(i * 2 + k) * 256, a = rnd(i * 5) * 3.14;
      c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = rnd(i * 3) > 0.5 ? "rgba(140,180,80,0.5)" : "rgba(20,40,15,0.45)"; c.fillRect(-7, -1.5, 14, 3); c.restore();
    }
  }, [2, 2]);
  return new THREE.MeshStandardMaterial({ map: tex, color: "#ffffff", roughness: 0.85, flatShading: true });
}), []);

const Polong: React.FC<{ at: Vec3; seed: number; f: number; ayun: number }> = ({ at, seed, f, ayun }) => (
  <group position={at} rotation={[Math.sin(f * 0.11 + seed) * 0.15 * (1 + ayun * 4), 0, Math.sin(f * 0.09 + seed * 2) * 0.2 * (1 + ayun * 4)]}>
    <mesh position={[0, -0.14, 0]} rotation={[0, 0, 0.25]} scale={[0.035, 0.16, 0.025]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#7a5434" roughness={0.8} /></mesh>
  </group>
);

/** gumpal daun + polong menempel pada titik, ikut bergoyang angin */
const Gumpal: React.FC<{ p: Vec3; s: number; mat: THREE.Material; f: number; seed: number; ayun: number }> = ({ p, s, mat, f, seed, ayun }) => {
  const g = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  const w = Math.sin(f * 0.07 + seed * 1.7) * (0.03 + ayun * 0.22) + Math.sin(f * 0.31 + seed) * ayun * 0.06;
  return <mesh geometry={g} material={mat} position={[p[0] + w, p[1], p[2] + w * 0.6]} scale={[s * 1.25, s * 0.62, s * 1.15]} rotation={[0, seed, 0]} castShadow receiveShadow />;
};

export const PohonAsamRaksasa: React.FC<{ f: number; angin: number; jatuh: number; retak: number }> = ({ f, angin, jatuh, retak }) => {
  const kayu = useKulitKayu();
  const daun = useDaunMat();
  const lapuk = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 1 }), []);
  const inti = useMemo(() => canvasTex(128, 128, (c) => {
    c.fillStyle = "#6a4a30"; c.fillRect(0, 0, 128, 128);
    for (let r = 60; r > 6; r -= 7) { c.strokeStyle = r % 14 ? "#5a3c26" : "#7a5838"; c.lineWidth = 3; c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); }
    c.fillStyle = "#1c120c"; c.beginPath(); c.ellipse(60, 66, 24, 18, 0.4, 0, 7); c.fill(); // busuk berlubang
    for (let i = 0; i < 30; i++) { c.fillStyle = "rgba(20,12,8,0.6)"; c.fillRect(30 + rnd(i) * 70, 30 + rnd(i + 4) * 70, 4, 4); }
  }), []);
  // goyang seluruh tajuk (angin dari utara = -z)
  const sw = Math.sin(f * 0.05) * (0.004 + angin * 0.025) + Math.sin(f * 0.23) * angin * 0.008;
  // dahan lapuk: retak (menunduk dari pangkal) → jatuh (titik ujung ikut lintasan ke tanah)
  const tilt = retak * (1 + (retak > 0.05 ? Math.sin(f * 1.7) * 0.15 : 0));
  const bAt: Vec3 = [DAHAN_B[0], DAHAN_B[1] - tilt * (DAHAN_B[0] - DAHAN_A[0]), DAHAN_B[2]];
  const ja = lerpV(DAHAN_A, DAHAN_JATUH_A, jatuh), jb = lerpV(bAt, DAHAN_JATUH_B, Math.min(1, jatuh * 1.08));
  const gumpalLapuk = [0.45, 0.75, 1.0].map((t, i) => ({ p: lerpV(ja, jb, t), s: [0.9, 1.1, 1.0][i] }));
  return (
    <group>
      {/* batang: melebar di kaki (akar papan), bertekstur kulit kayu */}
      <group rotation={[sw * 0.3, 0, sw * 0.3]}>
        <Seg a={[0, 0, 0]} b={[0.05, 4.5, 0.05]} r0={0.78} r1={0.55} mat={kayu} seg={14} />
        {[0, 1.3, 2.5, 3.7, 4.9].map((a, i) => <Seg key={i} a={[Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25]} b={[Math.cos(a) * 0.35, 1.0, Math.sin(a) * 0.35]} r0={0.22} r1={0.12} mat={kayu} seg={7} />)}
      </group>
      <group rotation={[sw, 0, sw * 0.7]}>
        {DAHAN.map((d, i) => <Seg key={i} a={d.a} b={d.b} r0={d.r} r1={d.r * 0.6} mat={kayu} seg={9} />)}
        {/* bekas patah di pangkal dahan lapuk (muncul setelah jatuh) */}
        {jatuh > 0 && <mesh position={DAHAN_A} rotation={[0, 0, -Math.PI / 2 + 0.13]}><circleGeometry args={[0.2, 14]} /><meshStandardMaterial map={inti} side={THREE.DoubleSide} roughness={1} /></mesh>}
        {GUMPAL.map((g, i) => <Gumpal key={i} p={g.p} s={g.s} mat={daun[g.c]} f={f} seed={i} ayun={angin} />)}
        {GUMPAL.filter((_, i) => i % 3 === 0).map((g, i) => <Polong key={`p${i}`} at={[g.p[0] + 0.3, g.p[1] - g.s * 0.55, g.p[2] + 0.2]} seed={i} f={f} ayun={angin} />)}
      </group>
      {/* dahan lapuk utama (sebesar paha) + gumpal daunnya sendiri */}
      <group>
        <Seg a={ja} b={jb} r0={0.15} r1={0.09} mat={kayu} seg={10} />
        <Seg a={lerpV(ja, jb, 0.55)} b={[jb[0] - 0.6, jb[1] + 0.9 * (1 - jatuh) + 0.3 * jatuh, jb[2] + 0.9]} r0={0.07} r1={0.04} mat={kayu} seg={6} />
        {/* ujung patah busuk */}
        {jatuh > 0 && <mesh position={ja} rotation={[0, 0, Math.PI / 2]}><circleGeometry args={[0.15, 14]} /><meshStandardMaterial map={inti} side={THREE.DoubleSide} roughness={1} /></mesh>}
        {jatuh > 0 && <mesh position={ja} scale={0.16}><sphereGeometry args={[1, 8, 6]} /><primitive object={lapuk} attach="material" /></mesh>}
        {gumpalLapuk.map((g, i) => <Gumpal key={i} p={jatuh >= 1 ? [g.p[0], 0.55, g.p[2]] : g.p} s={g.s * (jatuh >= 1 ? 0.8 : 1)} mat={daun[(i + 2) % 5]} f={f} seed={40 + i} ayun={jatuh > 0 ? 0 : angin} />)}
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- label "PENUNGGU" di dahan lapuk kedua */
const gambarTag = (s: "penunggu" | "lapuk") => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#c89a5a"; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { c.fillStyle = "rgba(90,60,30,0.25)"; c.fillRect(0, (i / 14) * H + rnd(i) * 6, W, 3); }
  c.strokeStyle = "#5a3a1e"; c.lineWidth = 14; c.strokeRect(7, 7, W - 14, H - 14);
  c.textAlign = "center"; c.textBaseline = "middle";
  if (s === "penunggu") { c.fillStyle = "#2a1a0e"; c.font = `800 150px ${FONT}`; c.fillText("PENUNGGU", W / 2, H * 0.55, W - 60); }
  else { c.fillStyle = "#b8321e"; c.font = `800 120px ${FONT}`; c.fillText("DAHAN LAPUK", W / 2, H * 0.4, W - 60); c.fillStyle = "#2a1a0e"; c.font = `700 70px ${FONT}`; c.fillText("cuma nunggu angin", W / 2, H * 0.76, W - 60); }
};
export const TagPenunggu: React.FC<{ f: number; mode: "penunggu" | "lapuk"; balik: number }> = ({ f, mode, balik }) => {
  const tex = useMemo(() => canvasTex(1024, 360, (c) => gambarTag(mode)(c, 1024, 360)), [mode]);
  const sw = Math.sin(f * 0.09) * 0.08;
  return (
    <group position={TITIK_TAG} rotation={[0, 0.35, sw]}>
      {[-0.22, 0.22].map((x, i) => <mesh key={i} position={[x * 0.6, -0.12, 0]} rotation={[0, 0, x > 0 ? -0.5 : 0.5]}><cylinderGeometry args={[0.006, 0.006, 0.3, 4]} /><meshStandardMaterial color="#e8dcc0" /></mesh>)}
      <group position={[0, -0.32, 0.05]} rotation={[0, balik * Math.PI, 0]}>
        <mesh castShadow><boxGeometry args={[0.62, 0.22, 0.025]} /><meshStandardMaterial color="#b88a4a" roughness={0.8} /></mesh>
        <mesh position={[0, 0, 0.014]}><planeGeometry args={[0.6, 0.21]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
        <mesh position={[0, 0, -0.014]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.6, 0.21]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- pos ronda (bale bambu, atap genteng, kentongan, bohlam) */
const gambarPapanPos = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f2e6c8"; c.fillRect(0, 0, W, H); c.strokeStyle = "#2a1c10"; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#1c1b22"; c.font = `800 120px ${FONT}`; c.fillText("POS RONDA", W / 2, H * 0.36, W - 40);
  c.fillStyle = "#b8321e"; c.font = `800 66px ${FONT}`; c.fillText("RT 03 · SIAGA 24 JAM", W / 2, H * 0.74, W - 40);
};
const gambarJadwal = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H); c.strokeStyle = "#1c1b22"; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#1c1b22"; c.font = `800 76px ${FONT}`; c.fillText("JADWAL RONDA", W / 2, H * 0.14);
  c.font = `600 44px ${FONT}`; c.textAlign = "left";
  ["Senin    Pak Darto", "Selasa   Pak Darto", "Rabu     Pak Darto", "Kamis    Pak Darto", "Jumat    Pak Darto"].forEach((s, i) => c.fillText(s, 50, H * (0.3 + i * 0.1)));
  c.textAlign = "center"; c.fillStyle = "#b8321e"; c.font = `800 52px ${FONT}`; c.fillText("TIDUR DI BAWAH ASAM", W / 2, H * 0.84); c.fillText("= RONDA 7 MALAM", W / 2, H * 0.93);
};
export const PosRonda: React.FC<{ position: Vec3; f: number; malam: number }> = ({ position, f, malam }) => {
  const papan = useMemo(() => canvasTex(1024, 300, (c) => gambarPapanPos(c, 1024, 300)), []);
  const jadwal = useMemo(() => canvasTex(600, 820, (c) => gambarJadwal(c, 600, 820)), []);
  const bambu = "#c8a860", gelap = "#8a6a3a";
  const ayun = Math.sin(f * 0.06) * 0.05;
  return (
    <group position={position}>
      {/* lantai bale bambu */}
      <Bev s={[2.4, 0.08, 1.6]} at={[0, 0.46, 0]} c={bambu} r={0.02} rough={0.7} />
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-1.1 + i * 0.2, 0.51, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 1.6, 8]} /><meshStandardMaterial color={i % 2 ? bambu : "#b8984f"} roughness={0.6} /></mesh>)}
      {[[-1.15, -0.75], [1.15, -0.75], [-1.15, 0.75], [1.15, 0.75]].map(([x, z], i) => <mesh key={i} position={[x, 1.3, z]} castShadow><cylinderGeometry args={[0.06, 0.07, 2.6, 8]} /><meshStandardMaterial color={gelap} roughness={0.7} /></mesh>)}
      {/* atap genteng pelana */}
      {[-1, 1].map((s) => <Bev key={s} s={[2.9, 0.07, 1.25]} at={[0, 2.78, s * 0.52]} rot={[s * 0.42, 0, 0]} c="#9a4a2a" r={0.02} rough={0.8} />)}
      <Bev s={[2.95, 0.1, 0.12]} at={[0, 3.03, 0]} c="#7a3a20" r={0.02} />
      {/* papan nama + jadwal */}
      <mesh position={[0, 2.35, 0.82]}><planeGeometry args={[1.5, 0.44]} /><meshStandardMaterial map={papan} roughness={0.8} /></mesh>
      <mesh position={[1.21, 1.45, -0.4]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.5, 0.68]} /><meshStandardMaterial map={jadwal} roughness={0.8} /></mesh>
      {/* kentongan */}
      <group position={[-1.15, 1.9, 0.82]} rotation={[0, 0, ayun]}>
        <mesh position={[0, -0.12, 0]}><cylinderGeometry args={[0.005, 0.005, 0.24, 4]} /><meshStandardMaterial color="#3a2a1a" /></mesh>
        <mesh position={[0, -0.5, 0]} castShadow><cylinderGeometry args={[0.09, 0.09, 0.55, 12]} /><meshStandardMaterial color="#8a5a2a" roughness={0.6} /></mesh>
        <mesh position={[0, -0.5, 0.085]}><boxGeometry args={[0.03, 0.36, 0.02]} /><meshStandardMaterial color="#1c120a" /></mesh>
      </group>
      {/* bohlam */}
      <mesh position={[0, 2.45, 0]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color="#fff2c0" emissive="#ffc860" emissiveIntensity={0.3 + malam * 3} /></mesh>
      {malam > 0.05 && <pointLight position={[0, 2.3, 0.2]} color="#ffb860" intensity={malam * 14} distance={12} decay={2} />}
      {/* kursi plastik, termos, gelas kopi */}
      <mesh position={[0.6, 0.62, -0.4]}><cylinderGeometry args={[0.07, 0.07, 0.26, 12]} /><meshStandardMaterial color="#c0392b" roughness={0.3} /></mesh>
      <mesh position={[0.82, 0.57, -0.3]}><cylinderGeometry args={[0.04, 0.035, 0.09, 10]} /><meshStandardMaterial color="#f4f0e8" roughness={0.3} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- tikar pandan & bantal */
export const Tikar: React.FC<{ position: Vec3; w?: number; d?: number; warna?: [string, string] }> = ({ position, w = 2.0, d = 1.1, warna = ["#c8a24a", "#a8402e"] }) => {
  const tex = useMemo(() => canvasTex(512, 280, (c) => {
    c.fillStyle = warna[0]; c.fillRect(0, 0, 512, 280);
    for (let y = 0; y < 280; y += 10) for (let x = 0; x < 512; x += 10) { c.fillStyle = (x / 10 + y / 10) % 2 ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.08)"; c.fillRect(x, y, 10, 10); }
    c.strokeStyle = warna[1]; c.lineWidth = 16; c.strokeRect(14, 14, 484, 252);
    for (let x = 60; x < 460; x += 60) { c.fillStyle = warna[1]; c.save(); c.translate(x + 30, 140); c.rotate(Math.PI / 4); c.fillRect(-14, -14, 28, 28); c.restore(); }
  }), [warna[0], warna[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh position={[position[0], position[1] + 0.012, position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[w, d]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>;
};
export const Bantal: React.FC<{ position: Vec3; gepeng: number }> = ({ position, gepeng }) => (
  <group position={position}>
    <mesh position={[0, 0.08 * (1 - gepeng * 0.7), 0]} scale={[0.32, 0.09 * (1 - gepeng * 0.7), 0.5]} castShadow><sphereGeometry args={[1, 18, 10]} /><meshStandardMaterial color="#f2ece0" roughness={0.8} /></mesh>
    <mesh position={[0, 0.09 * (1 - gepeng * 0.7), 0]} scale={[0.33, 0.06 * (1 - gepeng * 0.7), 0.51]}><torusGeometry args={[0.8, 0.04, 4, 24]} /><meshStandardMaterial color="#3a6ab8" /></mesh>
    {gepeng > 0.5 && [0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.cos(i * 1.3) * 0.38, 0.02, Math.sin(i * 1.3) * 0.5]} scale={[0.05, 0.02, 0.03]}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial color="#f8f4ec" /></mesh>)}
  </group>
);

/* ---------------------------------------------------------------- galah bambu 3D (dipegang lewat RetroInHand) */
export const Galah: React.FC<{ panjang?: number; miring?: number; pegang?: number }> = ({ panjang = 4.3, miring = 0.32, pegang = 0.9 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c8b46a", roughness: 0.45 }), []);
  const ruas = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8a7a3a", roughness: 0.6 }), []);
  const c = Math.cos(miring), s = -Math.sin(miring);
  const titik = (t: number): Vec3 => [-s * (t - pegang), c * (t - pegang), 0];
  return (
    <group>
      <Seg a={titik(0)} b={titik(panjang)} r0={0.028} r1={0.022} mat={mat} seg={8} />
      {[0.5, 1.3, 2.1, 2.9, 3.7].map((t, i) => <mesh key={i} position={titik(t)} rotation={[0, 0, miring]}><torusGeometry args={[0.028, 0.008, 4, 10]} /><primitive object={ruas} attach="material" /></mesh>)}
    </group>
  );
};

/* ---------------------------------------------------------------- kalong (bergantung / terbang) */
const useSayap = () => useMemo(() => {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([0, 0, 0, 0.36, 0.06, 0.05, 0.3, -0.06, 0.12, 0, 0, 0, 0.3, -0.06, 0.12, 0.14, -0.04, 0.15, 0, 0, 0, 0.14, -0.04, 0.15, 0.0, -0.02, 0.12]);
  g.setAttribute("position", new THREE.BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}, []);
export const Kalong: React.FC<{ position: Vec3; f: number; terbang: boolean; heading?: number; seed?: number; skala?: number }> = ({ position, f, terbang, heading = 0, seed = 0, skala = 1 }) => {
  const sayap = useSayap();
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2024", roughness: 0.8, side: THREE.DoubleSide }), []);
  const kep = terbang ? Math.sin(f * 0.9 + seed) * 0.9 : 0;
  if (!terbang) {
    return (
      <group position={position} scale={skala} rotation={[0, seed, Math.sin(f * 0.05 + seed) * 0.08]}>
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.004, 0.004, 0.06, 4]} /><meshStandardMaterial color="#1c1618" /></mesh>
        <mesh position={[0, -0.12, 0]} scale={[0.07, 0.15, 0.06]}><sphereGeometry args={[1, 10, 8]} /><primitive object={mat} attach="material" /></mesh>
        <mesh position={[0, -0.28, 0.01]} scale={0.05}><sphereGeometry args={[1, 10, 8]} /><primitive object={mat} attach="material" /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.02, -0.29, 0.045]} scale={0.009}><sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#ffcf6a" toneMapped={false} /></mesh>)}
      </group>
    );
  }
  return (
    <group position={position} rotation={[0, heading, 0]} scale={skala}>
      <mesh scale={[0.05, 0.045, 0.12]}><sphereGeometry args={[1, 10, 8]} /><primitive object={mat} attach="material" /></mesh>
      <mesh position={[0, 0.02, 0.12]} scale={0.04}><sphereGeometry args={[1, 8, 6]} /><primitive object={mat} attach="material" /></mesh>
      <mesh geometry={sayap} material={mat} rotation={[0, -Math.PI / 2, kep]} scale={[1.6, 1.6, 1.6]} />
      <mesh geometry={sayap} material={mat} rotation={[0, -Math.PI / 2, Math.PI - kep]} scale={[1.6, -1.6, 1.6]} />
    </group>
  );
};

/* ---------------------------------------------------------------- nyamuk (kawanan) */
export const Nyamuk: React.FC<{ pusat: Vec3; f: number; n?: number; r?: number; skala?: number; seed?: number }> = ({ pusat, f, n = 18, r = 0.5, skala = 1, seed = 0 }) => {
  const badan = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1c1618", roughness: 0.5 }), []);
  const sayap = useMemo(() => new THREE.MeshBasicMaterial({ color: "#dfe8f0", transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }), []);
  return (
    <group position={pusat}>
      {Array.from({ length: n }, (_, i) => {
        const k = i + seed * 31, t = f * (0.04 + rnd(k) * 0.03) + rnd(k * 3) * 6.28;
        const x = Math.sin(t * 1.3 + k) * r * (0.5 + rnd(k * 5) * 0.5), y = Math.sin(t * 0.9 + k * 2) * r * 0.5, z = Math.cos(t * 1.1 + k) * r * (0.5 + rnd(k * 7) * 0.5);
        return (
          <group key={i} position={[x, y, z]} rotation={[0, t * 2, 0]} scale={0.035 * skala}>
            <mesh scale={[0.18, 0.18, 1]} material={badan}><sphereGeometry args={[1, 6, 4]} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} position={[s * 0.5, 0.15, 0]} rotation={[Math.PI / 2, 0, s * (0.3 + Math.sin(f * 3 + i) * 0.5)]} scale={[0.6, 0.25, 1]} material={sayap}><circleGeometry args={[1, 8]} /></mesh>)}
            {[-0.6, 0, 0.6].map((zz, j) => [-1, 1].map((s) => <mesh key={`${j}${s}`} position={[s * 0.4, -0.3, zz * 0.5]} rotation={[0, 0, s * 0.9]} scale={[0.03, 0.8, 0.03]} material={badan}><boxGeometry args={[1, 1, 1]} /></mesh>))}
          </group>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- kelabang merayap */
export const Kelabang: React.FC<{ dari: Vec3; f: number; t0: number; arah?: number; skala?: number }> = ({ dari, f, t0, arah = 0, skala = 1 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6a2418", roughness: 0.35, metalness: 0.1 }), []);
  const kaki = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8a040", roughness: 0.5 }), []);
  const s = Math.max(0, f - t0) * 0.006;
  const N = 16, jarak = 0.018;
  return (
    <group position={dari} rotation={[0, arah, 0]} scale={skala}>
      {Array.from({ length: N }, (_, i) => {
        const u = s - i * jarak, x = u, z = Math.sin(u * 22) * 0.025;
        const wig = Math.sin(f * 0.9 - i * 1.1) * 0.5;
        return (
          <group key={i} position={[x, 0.012, z]} rotation={[0, -Math.cos(u * 22) * 0.5, 0]}>
            <mesh scale={[0.012, 0.008, i === 0 ? 0.014 : 0.012]} material={i === 0 ? kaki : mat}><sphereGeometry args={[1, 8, 6]} /></mesh>
            {i > 0 && [-1, 1].map((sd) => <mesh key={sd} position={[0, -0.003, sd * 0.016]} rotation={[sd * 0.4, wig * sd, 0]} scale={[0.003, 0.003, 0.02]} material={kaki}><boxGeometry args={[1, 1, 1]} /></mesh>)}
            {i === 0 && [-1, 1].map((sd) => <mesh key={sd} position={[0.02, 0.004, sd * 0.008]} rotation={[0, sd * 0.5, 0]} scale={[0.03, 0.002, 0.002]} material={kaki}><boxGeometry args={[1, 1, 1]} /></mesh>)}
          </group>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- daun gugur: semburan saat dahan dipukul + aliran angin */
const useDaunKecil = () => useMemo(() => [new THREE.MeshStandardMaterial({ color: "#6a9a3a", side: THREE.DoubleSide, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: "#c8b048", side: THREE.DoubleSide, roughness: 0.7 })], []);
export const DaunGugur: React.FC<{ f: number; t0: number; at: Vec3; n?: number; dur?: number; angin?: number }> = ({ f, t0, at, n = 16, dur = 70, angin = 0 }) => {
  const mats = useDaunKecil();
  const t = f - t0;
  if (t < 0 || t > dur) return null;
  return (
    <group position={at}>
      {Array.from({ length: n }, (_, i) => {
        const u = t / 30, vx = (rnd(i * 3 + t0) - 0.5) * 1.6 + angin * 2, vz = (rnd(i * 5 + t0) - 0.5) * 1.6;
        const y = -0.6 * u * u - rnd(i) * 0.3 * u + 0.3 * Math.min(1, u * 3);
        return <mesh key={i} position={[vx * u + Math.sin(t * 0.2 + i) * 0.15, y, vz * u]} rotation={[t * 0.2 + i, t * 0.13, i]} scale={[0.05, 0.025, 1]} material={mats[i % 2]}><planeGeometry args={[1, 1]} /></mesh>;
      })}
    </group>
  );
};
export const AnginDaun: React.FC<{ f: number; kuat: number; pusat: Vec3 }> = ({ f, kuat, pusat }) => {
  const mats = useDaunKecil();
  if (kuat < 0.2) return null;
  return (
    <group position={pusat}>
      {Array.from({ length: 40 }, (_, i) => {
        const per = 70 + rnd(i) * 50, u = ((f + rnd(i * 3) * per) % per) / per;
        const x = lerp(-7, 9, u), y = 7 - u * 6 * rnd(i * 7) + Math.sin(f * 0.2 + i) * 0.4, z = (rnd(i * 11) - 0.5) * 9 + Math.sin(u * 6 + i) * 0.6;
        return <mesh key={i} position={[x, Math.max(0.1, y), z]} rotation={[f * 0.3 + i, f * 0.2, i]} scale={[0.05 * kuat, 0.025 * kuat, 1]} material={mats[i % 2]}><planeGeometry args={[1, 1]} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- CO₂ melayang dari daun (sains) */
export const Co2: React.FC<{ f: number; t0: number; t1: number; sebar: number }> = ({ f, t0, t1, sebar }) => {
  const tex = useMemo(() => canvasTex(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 120); g.addColorStop(0, "rgba(160,220,255,0.55)"); g.addColorStop(1, "rgba(160,220,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#ffffff"; c.font = `800 92px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("CO₂", 128, 132);
  }), []);
  if (f < t0 || f > t1) return null;
  const k = Math.min(1, (f - t0) / 20) * Math.min(1, (t1 - f) / 20);
  return (
    <group>
      {Array.from({ length: 16 }, (_, i) => {
        const a = 0.1 + rnd(i * 3) * 1.4, r = 4.5 + rnd(i * 5) * 3.5, u = ((f - t0) / 90 + rnd(i)) % 1;
        const rr = r + sebar * u * 8, y = 5.5 + rnd(i * 7) * 4.5 + u * (1.5 + sebar * 4);
        return <sprite key={i} position={[Math.cos(a) * rr, y, Math.sin(a) * rr]} scale={0.9 + sebar * 0.4}><spriteMaterial map={tex} transparent opacity={k * (1 - sebar * u) * 0.95} depthWrite={false} /></sprite>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- papan aturan (gag teks diegetik) */
export const gambarAturan = (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#f4ead0"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#b8321e"; c.lineWidth = 18; c.strokeRect(10, 10, W - 20, H - 20);
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#b8321e"; c.font = `800 96px ${FONT}`; c.fillText("DILARANG TIDUR", W / 2, H * 0.17);
  c.fillStyle = "#1c1b22"; c.font = `800 72px ${FONT}`; c.fillText("DI BAWAH POHON ASAM", W / 2, H * 0.37, W - 60);
  c.fillStyle = "#b8321e"; c.font = `800 82px ${FONT}`; c.fillText("SETELAH MAGRIB", W / 2, H * 0.56);
  c.fillStyle = "#3a3a3a"; c.font = `700 52px ${FONT}`; c.fillText("Pelanggar: ronda 7 malam", W / 2, H * 0.76); c.fillText("— Ketua RT 03", W / 2, H * 0.9);
};
