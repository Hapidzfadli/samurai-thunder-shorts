/* ================================================================== */
/* Dunia kampung "Dimas Genteng" (gaya acuan, golden hour): gang       */
/* paving + selokan + halaman, rumah ber-genteng, kandang + kubangan,  */
/* pos ronda + papan LED, menara air, tiang listrik + kabel melendut,  */
/* lampu hias melintang gang, jemuran, pisang & kelapa, kampung latar, */
/* dan kamar Dimas (lantai 2) dengan 3 monitor, RGB, kaleng, poster.   */
/* Sumbu: gang sepanjang X (z ∈ [-2.2, 2.2]); sisi selatan z<0 muka +z,*/
/* sisi utara z>0 diputar π (muka −z). Satuan meter.                   */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { Glb, canvasTex, fontFamily, rnd } from "../uji-acuan/kit";
import { Awan, Pohon, Rumput, Semak, Bunga, Kerikil, texTanahHD } from "../uji-acuan/alam";

export const K = "models/kit/kampung/";
const A = (n: string) => K + n + ".glb";

/* ---------------------------------------------------------------- tata letak (dipakai kamera & efek) */
export const POS = {
  rumahDimas: [0, 0, -9] as Vec3,
  jendela: [0, 5.06, -5.46] as Vec3, // pusat lubang jendela kamar (lebar 1.9, tinggi 1.4)
  kamar: { x0: -2.98, x1: 2.98, z0: -12.24, z1: -5.66, y0: 3.51, y1: 6.38 },
  kandang: [-15, 0, -8] as Vec3,
  engselGerbang: [-16.1, 0, -6.4] as Vec3,
  kubangan: [-13.2, 0, -4.1] as Vec3,
  posRonda: [17, 0, -7.5] as Vec3,
  toa: [15.9, 5.15, -7.5] as Vec3,
  papanLed: [20.6, 0, -5.0] as Vec3,
  layarLed: [20.6, 2.05, -4.86] as Vec3,
  rumahRT: [9, 0, 9] as Vec3,
  menara: [15.5, 0, 8.6] as Vec3,
  pipaMenara: [15.5, 6.4, 7.4] as Vec3,
  pompa: [14.6, 0.6, 7.05] as Vec3,
  jemuran: [-7.6, 0, 5.4] as Vec3,
};
export const TIANG_LISTRIK: Vec3[] = [[-6, 0, -3.3], [-12, 0, -3.3], [6, 0, -3.3], [12, 0, 3.3], [-20, 0, 3.3], [22, 0, 3.3]];
export const ujungIsolator = (p: Vec3, dx = 0): Vec3 => [p[0] + dx, 6.6, p[2]];
export const TIANG_LAMPU: Vec3[] = [[-18, 0, 2.75], [-10, 0, -2.75], [-3, 0, 2.75], [4, 0, -2.75], [11, 0, 2.75], [18, 0, -2.75]];

/* ---------------------------------------------------------------- tekstur */
const texPaving = () => canvasTex(1024, 512, (c) => {
  c.fillStyle = "#6e665a"; c.fillRect(0, 0, 1024, 512);
  const cols = ["#b0a68f", "#a89e88", "#bcb29a", "#9e957f", "#c2b79e", "#a59a82"];
  const bw = 64, bh = 32;
  for (let r = 0; r < 512 / bh; r++) for (let q = -1; q < 1024 / bw + 1; q++) {
    const x = q * bw + (r % 2) * bw * 0.5, y = r * bh;
    c.fillStyle = cols[(r * 5 + q * 3) % cols.length];
    c.beginPath(); c.roundRect(x + 2, y + 2, bw - 4, bh - 4, 6); c.fill();
    c.fillStyle = "rgba(255,246,226,0.16)"; c.beginPath(); c.roundRect(x + 5, y + 4, bw - 12, (bh - 8) * 0.4, 4); c.fill();
    if (rnd(r * 31 + q) > 0.86) { c.fillStyle = "rgba(60,48,32,0.28)"; c.beginPath(); c.arc(x + rnd(q) * bw, y + rnd(r) * bh, 6 + rnd(r + q) * 10, 0, 7); c.fill(); }
  }
  for (let i = 0; i < 26; i++) { c.strokeStyle = "rgba(70,90,40,0.55)"; c.lineWidth = 2; const x = rnd(i * 3) * 1024, y = rnd(i * 7) * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y - 9); c.moveTo(x + 3, y); c.lineTo(x - 2, y - 8); c.stroke(); }
}, [1, 1]);
const texLantaiKayu = () => canvasTex(512, 512, (c) => {
  for (let i = 0; i < 8; i++) { c.fillStyle = ["#9a6a42", "#8e603a", "#a47248", "#93653e"][i % 4]; c.fillRect(0, i * 64, 512, 64); c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(0, i * 64, 512, 3); for (let k = 0; k < 6; k++) { c.strokeStyle = "rgba(60,36,18,0.25)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, i * 64 + 10 + k * 9); c.bezierCurveTo(170, i * 64 + 6 + k * 9, 340, i * 64 + 16 + k * 9, 512, i * 64 + 10 + k * 9); c.stroke(); } c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(((i * 197) % 400) + 40, i * 64, 3, 64); }
}, [1, 1]);
const texDaunPisang = () => canvasTex(256, 512, (c) => {
  c.clearRect(0, 0, 256, 512);
  const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, "#3f6a24"); g.addColorStop(0.5, "#6a9a34"); g.addColorStop(1, "#3a6020"); c.fillStyle = g;
  c.beginPath(); c.moveTo(128, 0); c.bezierCurveTo(250, 80, 250, 420, 128, 512); c.bezierCurveTo(6, 420, 6, 80, 128, 0); c.fill();
  c.strokeStyle = "#c8d880"; c.lineWidth = 6; c.beginPath(); c.moveTo(128, 0); c.lineTo(128, 512); c.stroke();
  c.strokeStyle = "rgba(30,50,16,0.45)"; c.lineWidth = 2; for (let y = 20; y < 500; y += 14) { c.beginPath(); c.moveTo(128, y); c.lineTo(20, y + 26); c.moveTo(128, y); c.lineTo(236, y + 26); c.stroke(); }
  c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 7; i++) { const y = 60 + rnd(i) * 400; c.fillRect(rnd(i * 3) > 0.5 ? 180 : 0, y, 80, 3); }
});
const texPelepah = () => canvasTex(512, 128, (c) => {
  c.clearRect(0, 0, 512, 128); c.strokeStyle = "#7a6a2a"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 64); c.lineTo(512, 64); c.stroke();
  for (let x = 10; x < 500; x += 9) { const L = 56 * Math.sin((x / 512) * Math.PI) + 8; c.strokeStyle = x % 18 ? "#4f7a2a" : "#6a9a3a"; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 64); c.lineTo(x + 26, 64 - L); c.moveTo(x, 64); c.lineTo(x + 26, 64 + L); c.stroke(); }
});
const texKain = (warna: string, motif: number) => canvasTex(128, 160, (c) => {
  c.fillStyle = warna; c.fillRect(0, 0, 128, 160);
  c.fillStyle = "rgba(255,255,255,0.5)"; if (motif === 1) for (let y = 10; y < 160; y += 24) c.fillRect(0, y, 128, 8); if (motif === 2) for (let i = 0; i < 20; i++) { c.beginPath(); c.arc(rnd(i) * 128, rnd(i * 3) * 160, 6, 0, 7); c.fill(); }
  c.fillStyle = "rgba(0,0,0,0.18)"; c.fillRect(0, 140, 128, 20);
});

/* ---------------------------------------------------------------- tanah, gang, selokan */
/** lubang di tanah (opsional, dipakai video Sumur Lilin): sumur bulat + parit potongan melintang */
export type Lubang = { x: number; z: number; r: number; parit?: { x0: number; x1: number; z0: number; z1: number } };
const geoTanah = (lubang?: Lubang) => {
  if (!lubang) return new THREE.PlaneGeometry(260, 200);
  // bentuk di bidang XY lalu diputar -90° di X: y bentuk = -z dunia
  const sh = new THREE.Shape(); sh.moveTo(-130, -100); sh.lineTo(130, -100); sh.lineTo(130, 100); sh.lineTo(-130, 100); sh.closePath();
  const h = new THREE.Path();
  const { x, z, r, parit: P } = lubang;
  if (P) {
    // lubang gabungan: persegi parit + setengah lingkaran sumur di sisi seberang garis potong
    const zc = z; const sisi = P.z1 > zc + 0.01 ? 1 : -1; // parit di sisi z<zc (sisi=-1) atau z>zc
    h.moveTo(P.x0, -P.z0); h.lineTo(P.x1, -P.z0); h.lineTo(P.x1, -P.z1); h.lineTo(P.x0, -P.z1); h.closePath();
    void sisi;
  } else h.absarc(x, -z, r, 0, Math.PI * 2, true);
  sh.holes.push(h);
  if (P) { const c = new THREE.Path(); c.absarc(x, -z, r, 0, Math.PI * 2, true); sh.holes.push(c); }
  const g = new THREE.ShapeGeometry(sh, 64);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 130) / 260, (pos.getY(i) + 100) / 200);
  return g;
};
const Tanah: React.FC<{ lubang?: Lubang }> = ({ lubang }) => {
  const pav = useMemo(() => { const t = texPaving(); t.repeat.set(110, 2.2); return t; }, []);
  const tanah = useMemo(() => { const t = texTanahHD(); for (const x of [t.col, t.bump]) x.repeat.set(40, 10); return t; }, []);
  const kunci = lubang ? `${lubang.x},${lubang.z},${lubang.r},${lubang.parit ? Object.values(lubang.parit).join(",") : ""}` : "";
  const geo = useMemo(() => geoTanah(lubang), [kunci]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} receiveShadow><meshStandardMaterial map={tanah.col} bumpMap={tanah.bump} bumpScale={1.5} roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow><planeGeometry args={[110, 4.4]} /><meshStandardMaterial map={pav} roughness={0.85} /></mesh>
      {/* selokan: kanal beton + air gelap mengilap */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * 2.55]}>
          <mesh position={[0, 0.05, s * -0.24]} receiveShadow castShadow><boxGeometry args={[110, 0.14, 0.12]} /><meshStandardMaterial color="#a8a294" roughness={0.9} /></mesh>
          <mesh position={[0, 0.05, s * 0.24]} receiveShadow castShadow><boxGeometry args={[110, 0.14, 0.12]} /><meshStandardMaterial color="#a8a294" roughness={0.9} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}><planeGeometry args={[110, 0.38]} /><meshStandardMaterial color="#2e3a30" roughness={0.08} metalness={0.2} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- pagar tembok halaman */
const PagarTembok: React.FC<{ x0: number; x1: number; z: number; warna: string; celah?: number[] }> = ({ x0, x1, z, warna, celah = [] }) => {
  const seg: [number, number][] = [];
  let a = x0;
  for (const c of [...celah].sort((p, q) => p - q)) { if (c - 0.8 > a) seg.push([a, c - 0.8]); a = c + 0.8; }
  if (x1 > a) seg.push([a, x1]);
  return (
    <group>
      {seg.map(([p, q], i) => (
        <group key={i}>
          <mesh position={[(p + q) / 2, 0.45, z]} castShadow receiveShadow><boxGeometry args={[q - p, 0.9, 0.16]} /><meshStandardMaterial color={warna} roughness={0.9} /></mesh>
          <mesh position={[(p + q) / 2, 0.93, z]} castShadow><boxGeometry args={[q - p + 0.06, 0.08, 0.24]} /><meshStandardMaterial color="#efe6d4" roughness={0.85} /></mesh>
          {[p, q].map((x, k) => <mesh key={k} position={[x, 0.55, z]} castShadow><boxGeometry args={[0.24, 1.1, 0.24]} /><meshStandardMaterial color="#efe6d4" roughness={0.85} /></mesh>)}
        </group>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- pisang & kelapa */
const Pisang: React.FC<{ p: Vec3; s?: number; seed?: number; f: number }> = ({ p, s = 1, seed = 1, f }) => {
  const tex = useMemo(texDaunPisang, []);
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 2.2, 10]} /><meshStandardMaterial color="#7a8a3a" roughness={0.8} /></mesh>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + seed, tilt = 0.9 + rnd(seed + i) * 0.5 + Math.sin(f * 0.07 + i) * 0.04;
        return (
          <group key={i} position={[0, 2.1, 0]} rotation={[0, a, 0]}>
            <mesh position={[0, 0.2, 0.75]} rotation={[tilt, 0, 0]} castShadow><planeGeometry args={[0.55, 1.7]} /><meshStandardMaterial map={tex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.6} /></mesh>
          </group>
        );
      })}
    </group>
  );
};
const Kelapa: React.FC<{ p: Vec3; h?: number; lean?: number; seed?: number; f: number }> = ({ p, h = 9, lean = 0.18, seed = 1, f }) => {
  const tex = useMemo(texPelepah, []);
  const top: Vec3 = [Math.sin(seed) * lean * h, h, Math.cos(seed) * lean * h];
  return (
    <group position={p}>
      {Array.from({ length: 10 }, (_, i) => { const t0 = i / 10, t1 = (i + 1) / 10; const b = (t: number) => [top[0] * t * t, h * t, top[2] * t * t] as Vec3; const a0 = b(t0), a1 = b(t1); const mid: Vec3 = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, (a0[2] + a1[2]) / 2]; const d = new THREE.Vector3(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return <mesh key={i} position={mid} quaternion={q} castShadow><cylinderGeometry args={[0.15 - t1 * 0.04, 0.17 - t0 * 0.04, d.length() + 0.02, 8]} /><meshStandardMaterial color={i % 2 ? "#8a7458" : "#7a6650"} roughness={0.9} /></mesh>; })}
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={top} rotation={[0, (i / 9) * Math.PI * 2 + seed, 0]}>
          <mesh position={[0, -0.3, 1.5]} rotation={[0.5 + rnd(seed + i) * 0.4 + Math.sin(f * 0.05 + i) * 0.04, Math.PI / 2, 0]} castShadow><planeGeometry args={[3.4, 0.9]} /><meshStandardMaterial map={tex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.7} /></mesh>
        </group>
      ))}
      <mesh position={[top[0], top[1] - 0.35, top[2]]}><sphereGeometry args={[0.32, 10, 8]} /><meshStandardMaterial color="#6a7a2a" roughness={0.6} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- kabel melendut (catenary) */
export function kurvaKabel(a: Vec3, b: Vec3, sag = 0.5, n = 16): THREE.Vector3[] {
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t); });
}
const M_KABEL = new THREE.MeshStandardMaterial({ color: "#1a1a1c", roughness: 0.6 });
export const Kabel: React.FC<{ pts: THREE.Vector3[]; r?: number; mat?: THREE.Material }> = ({ pts, r = 0.014, mat = M_KABEL }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, r, 5, false), [pts, r]);
  return <mesh geometry={geo} material={mat} />;
};

/* ---------------------------------------------------------------- lampu hias melintang gang */
export const BOHLAM = (() => {
  const out: { p: Vec3; c: string; k: number }[] = [];
  const cols = ["#ff4a3a", "#ffd23a", "#3ad06a", "#3a8aff", "#ff5ad8"];
  let k = 0;
  for (let i = 0; i < TIANG_LAMPU.length - 1; i++) {
    const a: Vec3 = [TIANG_LAMPU[i][0], 4.2, TIANG_LAMPU[i][2]], b: Vec3 = [TIANG_LAMPU[i + 1][0], 4.2, TIANG_LAMPU[i + 1][2]];
    const pts = kurvaKabel(a, b, 0.6, 14);
    pts.slice(1, -1).forEach((v) => { out.push({ p: [v.x, v.y - 0.08, v.z], c: cols[k % cols.length], k }); k++; });
  }
  return out;
})();
const BOHLAM_GEO = new THREE.SphereGeometry(0.06, 10, 8);
/** nyala(k, f): 0..1 per bohlam (normal redup hangat; kedap-kedip warna saat percobaan 2) */
export const LampuHias: React.FC<{ nyala: (k: number) => number; disko: number }> = ({ nyala, disko }) => {
  const mats = useMemo(() => BOHLAM.map((b) => new THREE.MeshStandardMaterial({ color: b.c, emissive: b.c, roughness: 0.3, toneMapped: false })), []);
  const kabel = useMemo(() => TIANG_LAMPU.slice(0, -1).map((p, i) => kurvaKabel([p[0], 4.2, p[2]], [TIANG_LAMPU[i + 1][0], 4.2, TIANG_LAMPU[i + 1][2]], 0.6, 14)), []);
  BOHLAM.forEach((b, i) => { const n = nyala(b.k); mats[i].emissiveIntensity = 0.25 + n * (disko > 0 ? 6 : 1.2); mats[i].color.set(n > 0.5 || disko === 0 ? b.c : "#3a3a3a"); });
  return (
    <group>
      {kabel.map((pts, i) => <Kabel key={i} pts={pts} r={0.008} />)}
      {BOHLAM.map((b, i) => <mesh key={i} position={b.p} geometry={BOHLAM_GEO} material={mats[i]} />)}
    </group>
  );
};

/* ---------------------------------------------------------------- jemuran: kain bergoyang */
const Jemuran: React.FC<{ f: number; kibas?: number; cucian?: { k: number; ke: Vec3 } }> = ({ f, kibas = 0, cucian }) => {
  const kain = useMemo(() => [["#e84a3a", 1], ["#f2e8d0", 0], ["#3a7ad8", 2], ["#f0c040", 1], ["#58b06a", 0], ["#ea6a8c", 2]].map(([c, m]) => texKain(c as string, m as number)), []);
  return (
    <group position={POS.jemuran}>
      <Glb path={A("jemuran")} />
      {kain.map((t, i) => {
        const x = -1.35 + i * 0.52, z = i % 2 ? 0.3 : -0.3;
        const sw = Math.sin(f * 0.12 + i) * 0.12 + kibas * Math.sin(f * 0.9 + i * 2) * 0.6;
        // cucian berjatuhan menimbun titik `ke` (koordinat dunia): jatuh melengkung, lalu tergeletak datar bertumpuk
        const j = cucian ? Math.max(0, Math.min(1, cucian.k * 1.5 - i * 0.09)) : 0;
        if (j > 0 && cucian) {
          const tx = cucian.ke[0] - POS.jemuran[0] + Math.sin(i * 2.3) * 0.32, tz = cucian.ke[2] - POS.jemuran[2] + Math.cos(i * 1.7) * 0.25;
          const e = j * j;
          const px = x + (tx - x) * j, pz = -z + (tz + z) * j, py = 1.5 + (0.06 + i * 0.035 - 1.5) * e + Math.sin(j * Math.PI) * 0.35;
          return (
            <group key={i} position={[px, py, pz]} rotation={[-Math.PI / 2 * e, (i * 1.3) * j, Math.sin(i * 2.1) * 0.6 * (1 - e)]}>
              <mesh castShadow><planeGeometry args={[0.44, 0.7, 1, 4]} /><meshStandardMaterial map={t} side={THREE.DoubleSide} roughness={0.85} /></mesh>
            </group>
          );
        }
        return (
          <group key={i} position={[x, 1.86, -z]} rotation={[sw, 0, 0]}>
            <mesh position={[0, -0.36, 0]} castShadow><planeGeometry args={[0.44, 0.7, 1, 4]} /><meshStandardMaterial map={t} side={THREE.DoubleSide} roughness={0.85} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- papan LED: teks titik-titik bercahaya */
export const texLed = (teks: string, warna = "#ff8a2a", geser = 0) => canvasTex(768, 352, (c) => {
  c.fillStyle = "#07080a"; c.fillRect(0, 0, 768, 352);
  const off = document.createElement("canvas"); off.width = 128; off.height = 58; const o = off.getContext("2d")!;
  o.fillStyle = "#000"; o.fillRect(0, 0, 128, 58); o.fillStyle = "#fff"; o.textAlign = "center"; o.textBaseline = "middle";
  const baris = teks.split("\n");
  baris.forEach((b, i) => { o.font = `800 ${baris.length > 1 ? 20 : 26}px ${fontFamily}, sans-serif`; o.fillText(b, 64 - geser, 58 / 2 + (i - (baris.length - 1) / 2) * 24); });
  const d = o.getImageData(0, 0, 128, 58).data;
  for (let y = 0; y < 58; y++) for (let x = 0; x < 128; x++) {
    const on = d[(y * 128 + x) * 4] > 100;
    c.fillStyle = on ? warna : "#1a1410"; c.beginPath(); c.arc(x * 6 + 3, y * 6 + 3, on ? 2.6 : 1.6, 0, 7); c.fill();
  }
});
export const PapanLed: React.FC<{ teks: string; warna?: string; kertas?: boolean }> = ({ teks, warna, kertas = true }) => {
  const tex = useMemo(() => texLed(teks, warna), [teks, warna]);
  const sticky = useMemo(() => canvasTex(256, 256, (c) => { c.fillStyle = "#ffe34a"; c.fillRect(0, 0, 256, 256); c.fillStyle = "rgba(0,0,0,0.08)"; c.fillRect(0, 0, 256, 30); c.fillStyle = "#1a1a1a"; c.font = `800 44px ${fontFamily}, sans-serif`; c.textAlign = "center"; c.fillText("PASSWORD:", 128, 110); c.font = `800 74px ${fontFamily}, sans-serif`; c.fillStyle = "#c8302a"; c.fillText("1234", 128, 196); }), []);
  return (
    <group position={POS.papanLed}>
      <Glb path={A("papan_led")} />
      <mesh position={[0, 2.05, 0.135]}><planeGeometry args={[2.42, 1.12]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      {kertas && <mesh position={[1.0, 1.05, 0.215]} rotation={[0, 0, 0.08]}><planeGeometry args={[0.3, 0.3]} /><meshStandardMaterial map={sticky} roughness={0.8} /></mesh>}
    </group>
  );
};

/* ---------------------------------------------------------------- kamar Dimas */
const texLayar = (jenis: "kode" | "peta" | "terminal", t: number) => canvasTex(512, 320, (c) => {
  c.fillStyle = jenis === "peta" ? "#06121a" : "#05080a"; c.fillRect(0, 0, 512, 320);
  if (jenis === "kode") { c.font = "16px monospace"; for (let i = 0; i < 17; i++) { c.fillStyle = ["#5aff8a", "#3ad0ff", "#ff6ad8", "#ffd23a"][(i + t) % 4]; c.fillText(["if (papan.rt)", "  hack(\"pos_ronda\")", "sudo ganteng --force", "while(!berhasil){", "  coba++", "}", "nama = \"DIMAS\"", "// 100% jenius"][(i + t) % 8] + "  ".repeat(i % 3), 14 + (i % 3) * 18, 22 + i * 17); } }
  if (jenis === "peta") { c.strokeStyle = "#1a5a6a"; c.lineWidth = 1; for (let x = 0; x < 512; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 320); c.stroke(); } for (let y = 0; y < 320; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); } c.fillStyle = "#2a8a9a"; c.fillRect(20, 140, 472, 40); c.font = `800 18px ${fontFamily}, sans-serif`; c.fillStyle = "#9cff57"; c.fillText("GANG MELATI", 200, 166); c.strokeStyle = "#ff3a3a"; c.lineWidth = 4; c.beginPath(); c.arc(430, 110, 22 + (t % 3) * 6, 0, 7); c.stroke(); c.fillStyle = "#ff3a3a"; c.fillText("TARGET: PAPAN RT", 300, 74); }
  if (jenis === "terminal") { c.font = "bold 20px monospace"; c.fillStyle = "#5aff8a"; ["> connect papan_rt", "> login ****", "ACCESS DENIED", "> coba lagi...", "_"].forEach((l, i) => { c.fillStyle = l.includes("DENIED") ? "#ff4a3a" : "#5aff8a"; c.fillText(l, 18, 40 + i * 30); }); }
});
const texPoster = (judul: string, sub: string, bg: string, fg: string) => canvasTex(256, 360, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, 256, 360); c.fillStyle = fg; c.font = `800 46px ${fontFamily}, sans-serif`; c.textAlign = "center"; c.fillText(judul, 128, 90);
  c.font = `800 20px ${fontFamily}, sans-serif`; c.fillText(sub, 128, 130); c.beginPath(); c.arc(128, 240, 70, 0, 7); c.strokeStyle = fg; c.lineWidth = 10; c.stroke(); c.font = `800 60px monospace`; c.fillText("</>", 128, 262);
});
export const Kamar: React.FC<{ f: number; layarMerah?: number; asapKeyboard?: number; getarMeja?: number; kursi?: boolean }> = ({ f, layarMerah = 0, getarMeja = 0, kursi = true }) => {
  const k = POS.kamar;
  const lantai = useMemo(() => { const t = texLantaiKayu(); t.repeat.set(3, 3); return t; }, []);
  const ganti = Math.floor(f / 20) % 4;
  const layar = useMemo(() => [0, 1, 2, 3].map((t) => [texLayar("kode", t), texLayar("peta", t), texLayar("terminal", t)]), []);
  const poster = useMemo(() => [texPoster("HACKER", "level: dewa", "#14141c", "#9cff57"), texPoster("NO WIFI", "no life", "#ffd23a", "#1a1a1a")], []);
  const zMeja = k.z0 + 0.55, xc = 0.2;
  const gy = getarMeja * Math.sin(f * 2.7) * 0.012;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, k.y0 + 0.005, (k.z0 + k.z1) / 2]} receiveShadow><planeGeometry args={[k.x1 - k.x0, k.z1 - k.z0]} /><meshStandardMaterial map={lantai} roughness={0.6} /></mesh>
      {/* karpet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, k.y0 + 0.01, zMeja + 1.6]}><planeGeometry args={[2.6, 1.8]} /><meshStandardMaterial color="#3a2a5a" roughness={0.95} /></mesh>
      {/* meja + 3 layar + keyboard + kursi + CPU */}
      <group position={[xc, k.y0 + gy, zMeja]}>
        <Glb path={A("meja_dimas")} rotation={[0, Math.PI, 0]} />
        {[-0.78, 0, 0.78].map((x, i) => (
          <mesh key={i} position={[-x, 1.18, -0.2]} rotation={[0, Math.PI - (i - 1) * 0.32, 0]}>
            <planeGeometry args={[0.68, 0.4]} />
            <meshBasicMaterial map={layar[ganti][i]} color={layarMerah > 0 ? new THREE.Color("#ffffff").lerp(new THREE.Color("#ff2a2a"), layarMerah) : "#ffffff"} toneMapped={false} />
          </mesh>
        ))}
        <Glb path={A("keyboard")} position={[0, 0.76, 0.18]} rotation={[0, Math.PI, 0]} scale={1.15} />
        <Glb path={A("cpu")} position={[-1.0, 0, 0]} rotation={[0, Math.PI, 0]} />
        <mesh position={[-1.0 + 0.115, 0.26, 0]}><planeGeometry args={[0.38, 0.38]} /><meshBasicMaterial color={`hsl(${(f * 6) % 360},90%,60%)`} transparent opacity={0.55} toneMapped={false} side={THREE.DoubleSide} /></mesh>
        {/* kaleng minuman & kotak pizza & mi */}
        {[[0.75, 0.3], [0.9, 0.12], [-0.6, 0.32], [1.05, 0.28]].map(([x, z], i) => (
          <mesh key={i} position={[-x, 0.82, z]} rotation={i === 3 ? [Math.PI / 2, 0, 0.4] : [0, 0, 0]} castShadow><cylinderGeometry args={[0.033, 0.033, 0.12, 14]} /><meshStandardMaterial color={["#2ad06a", "#e8402a", "#2ad06a", "#3a8aff"][i]} metalness={0.6} roughness={0.3} /></mesh>
        ))}
        <mesh position={[0.85, 0.79, 0.0]} rotation={[0, 0.3, 0]} castShadow><boxGeometry args={[0.36, 0.05, 0.36]} /><meshStandardMaterial color="#d8b880" roughness={0.9} /></mesh>
        {/* lampu meja */}
        <mesh position={[1.05, 0.95, -0.25]} castShadow><cylinderGeometry args={[0.015, 0.015, 0.4, 8]} /><meshStandardMaterial color="#2a2a2a" /></mesh>
        <pointLight position={[0, 1.2, 0.3]} color="#58d8ff" intensity={layarMerah > 0 ? 0 : 3} distance={3.5} decay={1.6} />
        <pointLight position={[0, 1.2, 0.3]} color="#ff2a2a" intensity={layarMerah * 5} distance={3.5} decay={1.6} />
      </group>
      {kursi && <Glb path={A("kursi_gaming")} position={[xc, k.y0, zMeja + 0.95]} rotation={[0, Math.PI + 0.25, 0]} />}
      {/* strip LED ungu di plafon + poster + kasur + rak + router */}
      {[[k.x0 + 0.05, (k.z0 + k.z1) / 2, Math.PI / 2, k.z1 - k.z0], [k.x1 - 0.05, (k.z0 + k.z1) / 2, -Math.PI / 2, k.z1 - k.z0]].map(([x, z, r, L], i) => (
        <mesh key={i} position={[x as number, k.y1 - 0.08, z as number]} rotation={[0, r as number, 0]}><boxGeometry args={[L as number, 0.03, 0.03]} /><meshBasicMaterial color={`hsl(${270 + Math.sin(f * 0.05) * 30},90%,65%)`} toneMapped={false} /></mesh>
      ))}
      <pointLight position={[0, k.y1 - 0.4, (k.z0 + k.z1) / 2]} color="#a04aff" intensity={4} distance={7} decay={1.5} />
      {poster.map((t, i) => <mesh key={i} position={[i ? 1.6 : -1.3, k.y0 + 1.75, k.z0 + 0.02]}><planeGeometry args={[0.6, 0.84]} /><meshStandardMaterial map={t} roughness={0.7} /></mesh>)}
      <mesh position={[k.x0 + 0.02, k.y0 + 1.7, -8.6]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.0, 0.6]} /><meshStandardMaterial map={poster[1]} roughness={0.7} /></mesh>
      <group position={[k.x1 - 1.0, k.y0, -7.0]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow><boxGeometry args={[1.9, 0.44, 1.2]} /><meshStandardMaterial color="#6a4a2a" roughness={0.8} /></mesh>
        <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[1.85, 0.14, 1.15]} /><meshStandardMaterial color="#eae4d8" roughness={0.9} /></mesh>
        <mesh position={[0.2, 0.6, 0.05]} rotation={[0, 0.2, 0.05]} castShadow><boxGeometry args={[1.3, 0.1, 1.0]} /><meshStandardMaterial color="#4a6ad8" roughness={0.95} /></mesh>
        <mesh position={[-0.65, 0.65, 0]} castShadow><boxGeometry args={[0.4, 0.14, 0.7]} /><meshStandardMaterial color="#f2ecdc" roughness={0.9} /></mesh>
      </group>
      <group position={[k.x0 + 0.35, k.y0 + 1.6, k.z0 + 1.2]}>
        <mesh castShadow><boxGeometry args={[0.3, 0.05, 1.2]} /><meshStandardMaterial color="#5a3a22" /></mesh>
        <mesh position={[0, 0.09, 0.2]}><boxGeometry args={[0.18, 0.12, 0.26]} /><meshStandardMaterial color="#1a1a1e" /></mesh>
        {[-0.08, 0, 0.08].map((z, i) => <mesh key={i} position={[0, 0.2, 0.2 + z]} rotation={[0.2 * (i - 1), 0, 0]}><cylinderGeometry args={[0.008, 0.008, 0.2, 6]} /><meshStandardMaterial color="#1a1a1e" /></mesh>)}
        {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0.095, 0.09, 0.12 + i * 0.05]}><sphereGeometry args={[0.012, 6, 6]} /><meshBasicMaterial color={(Math.floor(f / 4) + i) % 3 ? "#3aff6a" : "#0a3a1a"} toneMapped={false} /></mesh>)}
        {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.12, -0.3 + i * 0.12]}><boxGeometry args={[0.2, 0.18 - i * 0.03, 0.08]} /><meshStandardMaterial color={["#e8402a", "#3a8aff", "#ffd23a"][i]} /></mesh>)}
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- kampung latar (deret rumah jauh + bukit) */
const KampungLatar: React.FC = () => {
  const rumah = useMemo(() => Array.from({ length: 40 }, (_, i) => { const side = i % 2 ? 1 : -1; return { x: -70 + (i >> 1) * 7.2 + rnd(i) * 2, z: side * (22 + rnd(i * 3) * 18), w: 5 + rnd(i * 5) * 2.5, h: 3 + rnd(i * 7) * 1.5, c: ["#e8d6b0", "#a8c8e8", "#e8a8a0", "#c8d890", "#f2dca8", "#d8c0e8"][i % 6], r: rnd(i * 9) > 0.5 }; }), []);
  return (
    <group>
      {rumah.map((r, i) => (
        <group key={i} position={[r.x, 0, r.z]}>
          <mesh position={[0, r.h / 2, 0]} castShadow receiveShadow><boxGeometry args={[r.w, r.h, 5.5]} /><meshStandardMaterial color={r.c} roughness={0.92} /></mesh>
          <mesh position={[0, r.h + 1.1, 0]} rotation={[0, 0, 0]} castShadow><cylinderGeometry args={[0.01, 3.4, 2.2, 4, 1]} /><meshStandardMaterial color={r.r ? "#b8502e" : "#a04428"} roughness={0.8} /></mesh>
        </group>
      ))}
      {[-1, 1].map((s) => <mesh key={s} position={[0, -6, s * 95]} scale={[160, 22, 30]}><sphereGeometry args={[1, 32, 12]} /><meshStandardMaterial color={s > 0 ? "#6a8a5a" : "#7a9a62"} roughness={1} /></mesh>)}
    </group>
  );
};

/* ---------------------------------------------------------------- dunia lengkap (statis + lampu & jemuran beranimasi) */
export const Kampung: React.FC<{ f: number; gerbang: number; lampu: (k: number) => number; disko: number; teksLed: string; ledWarna?: string; kibas?: number; kertas?: boolean; cucian?: { k: number; ke: Vec3 }; lubang?: Lubang; kosong?: { x: number; z: number; r: number }[] }> = ({ f, gerbang, lampu, disko, teksLed, ledWarna, kibas = 0, kertas = true, cucian, lubang, kosong = [] }) => {
  const bebas = (x: number, z: number, m = 0) => kosong.every((k) => Math.hypot(x - k.x, z - k.z) > k.r + m);
  const alam = useMemo(() => {
    const trees = Array.from({ length: 50 }, (_, i) => ({ x: -60 + rnd(i) * 120, z: (i % 2 ? 1 : -1) * (14 + rnd(i * 3) * 16), h: 6 + rnd(i * 5) * 4, type: "bulat" as const, seed: i }));
    const semak = Array.from({ length: 70 }, (_, i) => ({ x: -40 + rnd(i * 1.3) * 80, z: (i % 2 ? 1 : -1) * (3.4 + rnd(i * 2.1) * 0.5), s: 0.4 + rnd(i * 4) * 0.4 })).filter((s) => Math.abs(s.x - POS.kubangan[0]) > 2.5);
    const rumput = Array.from({ length: 700 }, (_, i) => ({ x: -45 + rnd(i * 1.7) * 90, z: (rnd(i * 2.9) > 0.5 ? 1 : -1) * (2.95 + Math.pow(rnd(i * 3.1), 1.5) * 9), s: 0.22 + rnd(i * 5.7) * 0.3 }));
    const bunga = Array.from({ length: 160 }, (_, i) => ({ x: -40 + rnd(i * 4.3) * 80, z: (rnd(i * 6.1) > 0.5 ? 1 : -1) * (3.3 + rnd(i * 7.7) * 3) }));
    const kerikil = Array.from({ length: 300 }, (_, i) => ({ x: -40 + rnd(i * 2.3) * 80, z: (rnd(i * 5.9) > 0.5 ? 1 : -1) * (2.9 + rnd(i * 8.1) * 4), s: 0.03 + Math.pow(rnd(i * 9.3), 3) * 0.12 }));
    return { trees: trees.filter((t) => bebas(t.x, t.z, 1.5)), semak: semak.filter((t) => bebas(t.x, t.z)), rumput: rumput.filter((t) => bebas(t.x, t.z)), bunga: bunga.filter((t) => bebas(t.x, t.z)), kerikil: kerikil.filter((t) => bebas(t.x, t.z)) };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const kabelListrik = useMemo(() => {
    const t = [...TIANG_LISTRIK].sort((a, b) => a[0] - b[0]);
    const out: THREE.Vector3[][] = [];
    for (let i = 0; i < t.length - 1; i++) for (const dx of [-0.7, 0, 0.7]) out.push(kurvaKabel(ujungIsolator(t[i], dx), ujungIsolator(t[i + 1], dx), 0.55));
    // kabel dari rumah Dimas ke tiang terdekat (sambungan "ilegal" khas kampung)
    out.push(kurvaKabel([0.9, 5.8, -5.5], ujungIsolator(TIANG_LISTRIK[0], 0.7), 0.4));
    out.push(kurvaKabel([0.9, 5.8, -5.5], ujungIsolator(TIANG_LISTRIK[2], -0.7), 0.4));
    return out;
  }, []);
  return (
    <group>
      <Tanah lubang={lubang} />
      <KampungLatar />
      {/* sisi selatan (muka +z) */}
      <Glb path={A("rumah_b")} position={[-25, 0, -9]} />
      <Glb path={A("kandang")} position={POS.kandang} />
      <group position={POS.engselGerbang} rotation={[0, -gerbang * 1.9, 0]}><Glb path={A("gerbang_kandang")} position={[0.55, 0, 0]} /></group>
      <Glb path={A("rumah_dimas")} position={POS.rumahDimas} />
      <Glb path={A("rumah_c")} position={[8.6, 0, -9]} />
      <Glb path={A("pos_ronda")} position={POS.posRonda} />
      <Glb path={A("rumah_a")} position={[28, 0, -9.5]} />
      {/* sisi utara (muka -z) */}
      <Glb path={A("rumah_c")} position={[-24, 0, 9]} rotation={[0, Math.PI, 0]} />
      <Glb path={A("rumah_a")} position={[-8, 0, 9.2]} rotation={[0, Math.PI, 0]} />
      <Glb path={A("rumah_b")} position={[0.5, 0, 9.4]} rotation={[0, Math.PI, 0]} />
      <Glb path={A("rumah_rt")} position={POS.rumahRT} rotation={[0, Math.PI, 0]} />
      <Glb path={A("menara_air")} position={POS.menara} rotation={[0, Math.PI, 0]} />
      <Glb path={A("rumah_b")} position={[24, 0, 9.2]} rotation={[0, Math.PI, 0]} />
      {/* pagar tembok halaman */}
      <PagarTembok x0={-29} x1={-11} z={-3.0} warna="#e8d6b0" celah={[-25.6, -16.1, -13.2]} />
      <PagarTembok x0={-3} x1={13} z={-3.0} warna="#7fb8ae" celah={[-1.4, 7.2]} />
      <PagarTembok x0={-28} x1={4} z={3.0} warna="#e8a8a0" celah={[-22.6, -9.5, -7.6, 1.6]} />
      <PagarTembok x0={6} x1={28} z={3.0} warna="#f2dca8" celah={[10.5, 13.4, 14.9, 16.4, 22.5]} />
      {/* tiang listrik + kabel; tiang lampu + lampu hias */}
      {TIANG_LISTRIK.map((p, i) => <Glb key={i} path={A("tiang_listrik")} position={p} />)}
      {kabelListrik.map((pts, i) => <Kabel key={i} pts={pts} />)}
      {TIANG_LAMPU.map((p, i) => <Glb key={i} path={A("tiang_lampu")} position={p} rotation={[0, p[2] > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} />)}
      <LampuHias nyala={lampu} disko={disko} />
      <Jemuran f={f} kibas={kibas} cucian={cucian} />
      <PapanLed teks={teksLed} warna={ledWarna} kertas={kertas} />
      {/* kubangan lumpur di depan kandang */}
      <group position={POS.kubangan}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow><circleGeometry args={[1.7, 40]} /><meshStandardMaterial color="#5a3e22" roughness={0.55} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]} scale={[1, 0.78, 1]}><circleGeometry args={[1.35, 40]} /><meshStandardMaterial color="#6a4a2a" roughness={0.06} metalness={0.15} /></mesh>
      </group>
      {/* vegetasi */}
      <Pohon trees={alam.trees} />
      <Semak spots={alam.semak} />
      <Rumput f={f} spots={alam.rumput} />
      <Bunga spots={alam.bunga} />
      <Kerikil spots={alam.kerikil} />
      {[[-19, 0, -6], [-5.5, 0, -6.5], [12.5, 0, -6.2], [-14, 0, 6.6], [19.5, 0, 6.4], [5, 0, 6.8]].map((p, i) => <Pisang key={i} p={p as Vec3} s={0.9 + rnd(i) * 0.3} seed={i * 1.7} f={f} />)}
      {[[-30, 0, -13], [-4, 0, -14], [21, 0, -13], [-17, 0, 13.5], [4.5, 0, 14], [30, 0, 13]].map((p, i) => <Kelapa key={i} p={p as Vec3} h={8 + rnd(i) * 3} seed={i * 2.3 + 0.5} f={f} />)}
      <Awan f={f} />
    </group>
  );
};
