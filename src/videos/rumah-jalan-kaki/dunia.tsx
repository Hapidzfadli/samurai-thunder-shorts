/* ================================================================== */
/* Dunia "Rumah Jalan Kaki": rumah panggung Bugis ber-bevel bertekstur  */
/* lukis (tiang, balok pengunci, dinding papan, atap seng, timpa laja   */
/* bersusun, tangga), bambu pikul melendut, batu umpak, jalan tanah,    */
/* tikar makan, panah beban. Semua dibuat sendiri (bukan aset luar).    */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Vec3 } from "../../engine/types";
import { HW, HD, LANTAI, DINDING, PUNCAK, TIANG_X, TIANG_Z, TANGGA_X, BAMBU_PJ, BAHU_PJ } from "./kamera";

/* ---------------------------------------------------------------- tekstur lukis (kanvas, sekali buat) */
const rng = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
const texCache = new Map<string, THREE.CanvasTexture>();
const kanvas = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const k = `${key}|${rep.join(",")}`;
  if (texCache.has(k)) return texCache.get(k)!;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
  texCache.set(k, t);
  return t;
};
/** papan kayu vertikal bercat (warna dasar) dengan serat, celah papan, dan cat mengelupas */
const papan = (base: string, seed: number) => (c: CanvasRenderingContext2D) => {
  const W = c.canvas.width, H = c.canvas.height, n = 8, pw = W / n;
  for (let i = 0; i < n; i++) {
    const col = new THREE.Color(base).offsetHSL((rng(seed + i) - 0.5) * 0.02, (rng(seed + i * 3) - 0.5) * 0.08, (rng(seed + i * 5) - 0.5) * 0.08);
    c.fillStyle = col.getStyle(); c.fillRect(i * pw, 0, pw, H);
    // serat
    c.strokeStyle = "rgba(40,20,10,0.16)"; c.lineWidth = 2;
    for (let k = 0; k < 7; k++) { const x = i * pw + rng(seed + i * 11 + k) * pw; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 6, H * 0.3, x - 6, H * 0.6, x + 3, H); c.stroke(); }
    // bayangan & kilau tepi papan (bevel lukis)
    const g = c.createLinearGradient(i * pw, 0, (i + 1) * pw, 0);
    g.addColorStop(0, "rgba(255,240,210,0.22)"); g.addColorStop(0.12, "rgba(255,240,210,0)"); g.addColorStop(0.85, "rgba(30,15,10,0)"); g.addColorStop(1, "rgba(30,15,10,0.38)");
    c.fillStyle = g; c.fillRect(i * pw, 0, pw, H);
    c.fillStyle = "rgba(25,12,8,0.75)"; c.fillRect((i + 1) * pw - 3, 0, 3, H);
    // cat mengelupas → kayu lama
    for (let k = 0; k < 3; k++) if (rng(seed + i * 7 + k) > 0.55) { c.fillStyle = "rgba(120,80,50,0.55)"; c.beginPath(); c.ellipse(i * pw + rng(seed + k * 9 + i) * pw, rng(seed * 3 + k + i) * H, 6 + rng(k + i) * 10, 10 + rng(k * 2 + i) * 22, 0, 0, 7); c.fill(); }
  }
  // kotoran bawah & AO lukis
  const g2 = c.createLinearGradient(0, H * 0.75, 0, H); g2.addColorStop(0, "rgba(40,25,15,0)"); g2.addColorStop(1, "rgba(40,25,15,0.35)");
  c.fillStyle = g2; c.fillRect(0, 0, W, H);
};
/** kayu tiang/balok: serat memanjang gelap */
const kayu = (base: string, seed: number) => (c: CanvasRenderingContext2D) => {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = base; c.fillRect(0, 0, W, H);
  for (let k = 0; k < 40; k++) {
    c.strokeStyle = `rgba(${rng(seed + k) > 0.5 ? "30,15,8" : "255,230,190"},${0.06 + rng(seed + k * 3) * 0.12})`; c.lineWidth = 1 + rng(k) * 3;
    const x = rng(seed + k * 7) * W; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 4, H * 0.4, x - 5, H * 0.7, x + 2, H); c.stroke();
  }
  for (let k = 0; k < 3; k++) { c.fillStyle = "rgba(40,20,10,0.4)"; c.beginPath(); c.ellipse(rng(seed + k) * W, rng(seed + k * 5) * H, 4, 9, 0, 0, 7); c.fill(); }
};
/** atap seng bergelombang, sedikit berkarat */
const seng = (c: CanvasRenderingContext2D) => {
  const W = c.canvas.width, H = c.canvas.height;
  for (let x = 0; x < W; x++) { const v = 0.5 + 0.5 * Math.sin((x / W) * Math.PI * 2 * 14); const l = Math.round(150 + v * 70); c.fillStyle = `rgb(${l},${l - 4},${l - 10})`; c.fillRect(x, 0, 1, H); }
  for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(${150 + rng(k) * 40},${70 + rng(k * 2) * 30},30,${0.12 + rng(k * 3) * 0.3})`; c.beginPath(); c.ellipse(rng(k * 5) * W, rng(k * 7) * H, 8 + rng(k) * 30, 3 + rng(k * 9) * 10, 0, 0, 7); c.fill(); }
  c.fillStyle = "rgba(40,30,25,0.35)"; for (let y = 0; y < H; y += H / 4) c.fillRect(0, y, W, 3); // sambungan lembar
};
/** tanah jalan kampung: cokelat, bekas roda, kerikil */
const tanah = (c: CanvasRenderingContext2D) => {
  const W = c.canvas.width, H = c.canvas.height;
  c.fillStyle = "#b08a5e"; c.fillRect(0, 0, W, H);
  for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${rng(k) > 0.5 ? "90,62,38" : "210,180,140"},${0.08 + rng(k * 2) * 0.2})`; c.beginPath(); c.ellipse(rng(k * 3) * W, rng(k * 5) * H, 2 + rng(k * 7) * 14, 2 + rng(k * 11) * 8, rng(k) * 3, 0, 7); c.fill(); }
  c.strokeStyle = "rgba(80,55,35,0.25)"; c.lineWidth = 18; [0.32, 0.68].forEach((v) => { c.beginPath(); c.moveTo(0, v * H); c.lineTo(W, v * H + 6); c.stroke(); });
  for (let k = 0; k < 160; k++) { c.fillStyle = "rgba(235,220,200,0.6)"; c.beginPath(); c.arc(rng(k * 13) * W, rng(k * 17) * H, 1.5 + rng(k) * 2.5, 0, 7); c.fill(); }
};
/** tiang bekas ukuran tinggi anak: garis pisau + tahun */
const ukurTiang = (c: CanvasRenderingContext2D) => {
  kayu("#6e4a2c", 77)(c);
  const W = c.canvas.width, H = c.canvas.height;
  [[0.78, "3 th"], [0.69, "5 th"], [0.6, "7 th"], [0.52, "10 th"]].forEach(([v, t]) => {
    const y = H * (1 - (v as number) * 0.95);
    c.strokeStyle = "rgba(250,235,200,0.9)"; c.lineWidth = 5; c.beginPath(); c.moveTo(W * 0.15, y); c.lineTo(W * 0.85, y); c.stroke();
    c.fillStyle = "rgba(250,235,200,0.9)"; c.font = `bold ${W * 0.2}px sans-serif`; c.fillText(t as string, W * 0.18, y - 6);
  });
};
/** tikar pandan anyaman */
const tikar = (c: CanvasRenderingContext2D) => {
  const W = c.canvas.width, H = c.canvas.height, s = 24;
  for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { const k = ((x + y) / s) % 2; c.fillStyle = k ? "#d8b878" : "#c8a058"; c.fillRect(x, y, s, s); c.fillStyle = "rgba(60,40,20,0.18)"; c.fillRect(x, y + s - 2, s, 2); }
  c.strokeStyle = "#9a2a2a"; c.lineWidth = 16; c.strokeRect(10, 10, W - 20, H - 20);
};

/* ---------------------------------------------------------------- geometri dasar ber-bevel */
const geoCache = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r = 0.03) => {
  const k = `${w}|${h}|${d}|${r}`;
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
  return geoCache.get(k)!;
};
const Bev: React.FC<{ s: Vec3; at: Vec3; m: THREE.Material; r?: number; rot?: Vec3 }> = ({ s, at, m, r, rot }) => (
  <mesh geometry={rbox(s[0], s[1], s[2], r)} material={m} position={at} rotation={rot} castShadow receiveShadow />
);

/* ---------------------------------------------------------------- palet rumah */
export const PALET = [
  { dinding: "#8a5a34", aksen: "#e8dcc0", atap: "#9aa0a6", timpa: "#5a3a22" }, // kayu asli (rumah yang dipindah)
  { dinding: "#4f7a6a", aksen: "#f0e6cc", atap: "#a89a8a", timpa: "#3a4a3a" }, // hijau cat
  { dinding: "#6a7fa0", aksen: "#f4ecd8", atap: "#8a8f96", timpa: "#3a4258" }, // biru cat
  { dinding: "#a07048", aksen: "#e4d2b0", atap: "#b0a698", timpa: "#6a3a1e" }, // kayu terang
];
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const mat = (key: string, make: () => THREE.MeshStandardMaterial) => { if (!matCache.has(key)) matCache.set(key, make()); return matCache.get(key)!; };

/* ---------------------------------------------------------------- rumah panggung Bugis */
export const RumahPanggung: React.FC<{
  position?: Vec3; rotY?: number; miring?: number; warna?: number; xray?: number; ukur?: boolean; jendelaBuka?: number; tangga?: boolean;
}> = ({ position = [0, 0, 0], rotY = 0, miring = 0, warna = 0, xray = 0, ukur = false, jendelaBuka = 1, tangga = true }) => {
  const P = PALET[warna % PALET.length];
  const mTiang = mat(`tiang${warna}`, () => new THREE.MeshStandardMaterial({ map: kanvas(`kayu${warna}`, 128, 512, kayu("#6e4a2c", 5 + warna)), roughness: 0.82 }));
  const mBalok = mat(`balok${warna}`, () => new THREE.MeshStandardMaterial({ map: kanvas(`kayuB${warna}`, 512, 64, kayu("#5e3c22", 9 + warna)), roughness: 0.85 }));
  const mDinding = mat(`dinding${warna}`, () => new THREE.MeshStandardMaterial({ map: kanvas(`papan${warna}`, 512, 512, papan(P.dinding, 3 + warna * 7), [2, 1]), roughness: 0.78 }));
  const mDepan = useMemo(() => {
    const m = mDinding.clone(); m.transparent = true; return m;
  }, [mDinding]);
  mDepan.opacity = 1 - xray * 0.88; mDepan.depthWrite = xray < 0.3;
  const mAksen = mat(`aksen${warna}`, () => new THREE.MeshStandardMaterial({ color: P.aksen, roughness: 0.6 }));
  const mGelap = mat("gelap", () => new THREE.MeshStandardMaterial({ color: "#2a1a12", roughness: 0.9 }));
  const mAtap = mat(`atap${warna}`, () => new THREE.MeshStandardMaterial({ map: kanvas("seng", 512, 512, seng, [2, 1]), color: P.atap, roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide }));
  const mTimpa = mat(`timpa${warna}`, () => new THREE.MeshStandardMaterial({ map: kanvas(`papanT${warna}`, 512, 512, papan(P.timpa, 21 + warna), [3, 1]), roughness: 0.8, side: THREE.DoubleSide }));
  const mUkur = mat("ukur", () => new THREE.MeshStandardMaterial({ map: kanvas("ukur", 128, 512, ukurTiang), roughness: 0.8 }));
  const yD = LANTAI + 0.12, yA = yD + DINDING;
  const tinggiAtap = PUNCAK - yA, sisiZ = HD + 0.75;
  const atapPj = Math.hypot(sisiZ, tinggiAtap), atapSudut = Math.atan2(tinggiAtap, sisiZ);
  const segitiga = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-HD - 0.05, 0); s.lineTo(HD + 0.05, 0); s.lineTo(0, tinggiAtap - 0.08); s.closePath();
    const g = new THREE.ShapeGeometry(s); const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + HD) / (2 * HD), uv.getY(i) / tinggiAtap);
    return g;
  }, [tinggiAtap]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <group rotation={[0, 0, miring]}>
        {/* tiang (12) dari umpak ke lantai, lanjut sebagai rangka dinding */}
        {TIANG_X.flatMap((x) => TIANG_Z.map((z) => {
          const tepi = Math.abs(z) > 1 || Math.abs(x) > 2;
          const isUkur = ukur && x === -3 && z === 2.1;
          return (
            <group key={`${x},${z}`}>
              <Bev s={[0.22, LANTAI - 0.18, 0.22]} at={[x, 0.18 + (LANTAI - 0.18) / 2, z]} m={isUkur ? mUkur : mTiang} r={0.035} />
              {tepi && <Bev s={[0.16, DINDING, 0.16]} at={[x, yD + DINDING / 2, z]} m={mTiang} r={0.03} />}
              {/* pasak pengunci di persilangan balok */}
              <Bev s={[0.08, 0.08, 0.3]} at={[x, LANTAI - 0.42, z]} m={mGelap} r={0.015} />
            </group>
          );
        }))}
        {/* balok pengunci: arah x (bawah lantai) & arah z menembus tiang */}
        {TIANG_Z.map((z) => <Bev key={`bx${z}`} s={[2 * HW + 0.3, 0.2, 0.16]} at={[0, LANTAI - 0.1, z]} m={mBalok} r={0.03} />)}
        {TIANG_X.map((x) => <Bev key={`bz${x}`} s={[0.16, 0.2, 2 * HD + 0.5]} at={[x, LANTAI - 0.42, 0]} m={mBalok} r={0.03} />)}
        {/* lantai */}
        <Bev s={[2 * HW + 0.2, 0.12, 2 * HD + 0.2]} at={[0, LANTAI + 0.06, 0]} m={mBalok} r={0.03} />
        {/* balok atas dinding (pengikat) */}
        {[-2.1, 2.1].map((z) => <Bev key={`ba${z}`} s={[2 * HW + 0.2, 0.16, 0.16]} at={[0, yA - 0.05, z]} m={mBalok} r={0.03} />)}
        {/* dinding papan: belakang, samping, depan (depan bisa transparan) */}
        <Bev s={[2 * HW, DINDING, 0.08]} at={[0, yD + DINDING / 2, -HD]} m={mDinding} r={0.02} />
        {[-HW, HW].map((x) => <Bev key={`ds${x}`} s={[0.08, DINDING, 2 * HD]} at={[x, yD + DINDING / 2, 0]} m={mDinding} r={0.02} />)}
        <mesh geometry={rbox(2 * HW, DINDING, 0.08, 0.02)} material={mDepan} position={[0, yD + DINDING / 2, HD]} castShadow={xray < 0.3} receiveShadow />
        {/* pintu & jendela depan (bingkai aksen, daun jendela terbuka) */}
        {xray < 0.6 && (
          <>
            <Bev s={[0.92, 1.95, 0.05]} at={[TANGGA_X, yD + 0.98, HD + 0.05]} m={mGelap} r={0.02} />
            <Bev s={[1.08, 0.1, 0.1]} at={[TANGGA_X, yD + 2.0, HD + 0.07]} m={mAksen} r={0.02} />
            {[-1.6, 0.0].map((x) => (
              <group key={`j${x}`}>
                <Bev s={[0.86, 0.95, 0.05]} at={[x, yD + 1.35, HD + 0.05]} m={mGelap} r={0.02} />
                <Bev s={[1.0, 0.09, 0.1]} at={[x, yD + 1.86, HD + 0.08]} m={mAksen} r={0.02} />
                <Bev s={[1.0, 0.09, 0.1]} at={[x, yD + 0.84, HD + 0.08]} m={mAksen} r={0.02} />
                {[-1, 1].map((s) => (
                  <group key={s} position={[x + s * 0.45, yD + 1.35, HD + 0.06]} rotation={[0, s * 1.2 * jendelaBuka, 0]}>
                    <Bev s={[0.44, 0.92, 0.04]} at={[s * 0.22, 0, 0]} m={mDinding} r={0.015} />
                  </group>
                ))}
              </group>
            ))}
          </>
        )}
        {/* atap seng pelana (bubungan di sumbu x) + listplang */}
        {[-1, 1].map((s) => (
          <mesh key={`at${s}`} position={[0, yA + tinggiAtap / 2, (s * sisiZ) / 2]} rotation={[s * (Math.PI / 2 - atapSudut), 0, 0]} material={mAtap} castShadow receiveShadow>
            <boxGeometry args={[2 * HW + 1.1, atapPj + 0.1, 0.04]} />
          </mesh>
        ))}
        <Bev s={[2 * HW + 1.2, 0.12, 0.16]} at={[0, PUNCAK - 0.02, 0]} m={mAksen} r={0.03} />
        {/* timpa laja: segitiga ujung atap bersusun (penanda rumah Bugis) */}
        {[-1, 1].map((s) => (
          <group key={`tp${s}`} position={[s * (HW + 0.02), yA, 0]} rotation={[0, s * Math.PI / 2, 0]}>
            <mesh geometry={segitiga} material={mTimpa} castShadow />
            {[0.28, 0.52].map((v) => <Bev key={v} s={[2 * HD * (1 - v) + 0.1, 0.09, 0.07]} at={[0, tinggiAtap * v, 0.04]} m={mAksen} r={0.02} />)}
            {/* anjong: ukiran tanduk di puncak */}
            <Bev s={[0.08, 0.6, 0.08]} at={[-0.22, tinggiAtap + 0.12, 0]} rot={[0, 0, 0.5]} m={mBalok} r={0.02} />
            <Bev s={[0.08, 0.6, 0.08]} at={[0.22, tinggiAtap + 0.12, 0]} rot={[0, 0, -0.5]} m={mBalok} r={0.02} />
          </group>
        ))}
        {/* tangga depan (dilepas selama bambu terpasang) */}
        {tangga && <group position={[TANGGA_X, 0, HD]}>
          {[-0.42, 0.42].map((x) => <Bev key={x} s={[0.07, 0.16, Math.hypot(LANTAI, 1.4)]} at={[x, LANTAI / 2, 0.7]} rot={[Math.atan2(LANTAI, 1.4), 0, 0]} m={mBalok} r={0.02} />)}
          {Array.from({ length: 7 }, (_, i) => <Bev key={i} s={[0.84, 0.05, 0.22]} at={[0, LANTAI * ((i + 1) / 8), 1.4 * (1 - (i + 1) / 8)]} m={mBalok} r={0.015} />)}
        </group>}
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- batu umpak di bawah tiap tiang */
export const Umpak: React.FC<{ x: number }> = ({ x }) => {
  const m = mat("umpak", () => new THREE.MeshStandardMaterial({ color: "#8a8478", roughness: 0.95, flatShading: true }));
  return <group>{TIANG_X.flatMap((tx) => TIANG_Z.map((tz) => <mesh key={`${tx},${tz}`} material={m} position={[x + tx, 0.06, tz]} scale={[0.3, 0.14, 0.28]} castShadow receiveShadow><dodecahedronGeometry args={[1, 0]} /></mesh>))}</group>;
};

/* ---------------------------------------------------------------- bambu pikul (melendut) + tali ikat */
/** koordinat lokal rumah: bambu melintang (sumbu z) di x, tinggi y; diikat tali ke balok lantai di tiap baris tiang */
export const BambuPikul: React.FC<{ x: number; y: number; dz: number; lendut: number }> = ({ x, y, dz, lendut }) => {
  const mB = mat("bambu", () => new THREE.MeshStandardMaterial({ color: "#c8b460", roughness: 0.5, metalness: 0.05 }));
  const mR = mat("ruas", () => new THREE.MeshStandardMaterial({ color: "#8a7a38", roughness: 0.6 }));
  const mT = mat("tali", () => new THREE.MeshStandardMaterial({ color: "#a88a5a", roughness: 0.95 }));
  const geo = useMemo(() => {
    const pts = Array.from({ length: 9 }, (_, k) => { const u = k / 8; return new THREE.Vector3(0, -lendut * (1 - Math.pow(2 * u - 1, 2)), -BAMBU_PJ + u * 2 * BAMBU_PJ); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.058, 8, false);
  }, [lendut]);
  const tali = LANTAI - 0.52 - y;
  return (
    <group position={[x, y, dz]}>
      <mesh geometry={geo} material={mB} castShadow receiveShadow />
      {[-3.1, -2.2, -1.1, 0, 1.1, 2.2, 3.1].map((z) => <mesh key={z} material={mR} position={[0, -lendut * (1 - Math.pow(z / BAMBU_PJ, 2)), z]}><torusGeometry args={[0.06, 0.012, 6, 12]} /></mesh>)}
      {dz < 0.01 && tali > 0.05 && TIANG_Z.map((z) => <mesh key={`t${z}`} material={mT} position={[0, tali / 2, z]}><cylinderGeometry args={[0.022, 0.022, tali + 0.1, 6]} /></mesh>)}
      {dz < 0.01 && TIANG_Z.map((z) => <mesh key={`l${z}`} material={mT} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.075, 0.018, 6, 12]} /></mesh>)}
    </group>
  );
};
/** bambu memanjang (sumbu x) di bahu pemikul — menopang ujung bambu melintang */
export const BambuBahu: React.FC<{ z: number; y: number; dx: number; lendut: number }> = ({ z, y, dx, lendut }) => {
  const mB = mat("bambu", () => new THREE.MeshStandardMaterial({ color: "#c8b460", roughness: 0.5, metalness: 0.05 }));
  const mR = mat("ruas", () => new THREE.MeshStandardMaterial({ color: "#8a7a38", roughness: 0.6 }));
  const geo = useMemo(() => {
    const pts = Array.from({ length: 11 }, (_, k) => { const u = k / 10; return new THREE.Vector3(-BAHU_PJ + u * 2 * BAHU_PJ, -lendut * Math.sin(u * Math.PI * 4) * 0.3, 0); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.065, 8, false);
  }, [lendut]);
  return (
    <group position={[dx, y, z]}>
      <mesh geometry={geo} material={mB} castShadow receiveShadow />
      {[-4.2, -3.0, -1.8, -0.6, 0.6, 1.8, 3.0, 4.2].map((x) => <mesh key={x} material={mR} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.067, 0.012, 6, 12]} /></mesh>)}
    </group>
  );
};

/* ---------------------------------------------------------------- jalan tanah kampung */
export const JalanTanah: React.FC<{ panjang?: number; lebar?: number }> = ({ panjang = 90, lebar = 9 }) => {
  const t = useMemo(() => { const x = kanvas("tanah", 1024, 256, tanah, [panjang / 12, 1]); return x; }, [panjang]);
  const alpha = useMemo(() => kanvas("tepiTanah", 16, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#000"); g.addColorStop(0.18, "#fff"); g.addColorStop(0.82, "#fff"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 16, 256); }), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} receiveShadow>
      <planeGeometry args={[panjang, lebar]} />
      <meshStandardMaterial map={t} alphaMap={alpha} transparent roughness={0.95} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};

/* ---------------------------------------------------------------- TV tabung (dibawa turun tangga) */
export const TvTabung: React.FC = () => {
  const mB = mat("tv", () => new THREE.MeshStandardMaterial({ color: "#3a3638", roughness: 0.5 }));
  const mL = mat("tvLayar", () => new THREE.MeshStandardMaterial({ color: "#5a6a70", roughness: 0.15, metalness: 0.3 }));
  return (
    <group>
      <Bev s={[0.56, 0.44, 0.42]} at={[0, 0, 0]} m={mB} r={0.05} />
      <Bev s={[0.42, 0.32, 0.02]} at={[-0.03, 0.01, 0.215]} m={mL} r={0.03} />
    </group>
  );
};

/* ---------------------------------------------------------------- tali melilit tiang (montase) */
export const TaliTiang: React.FC<{ at: Vec3; muncul: number }> = ({ at, muncul }) => {
  const m = mat("tali", () => new THREE.MeshStandardMaterial({ color: "#a88a5a", roughness: 0.95 }));
  const n = Math.round(5 * muncul);
  return <group position={at}>{Array.from({ length: n }, (_, k) => <mesh key={k} material={m} position={[0, 1.0 + k * 0.07, 0]} rotation={[Math.PI / 2, 0, 0.15]}><torusGeometry args={[0.14, 0.022, 6, 16]} /></mesh>)}</group>;
};

/* ---------------------------------------------------------------- tikar + hidangan makan bersama */
export const TikarMakan: React.FC<{ at: Vec3; muncul: number }> = ({ at, muncul }) => {
  const t = useMemo(() => kanvas("tikar", 512, 256, tikar), []);
  const mP = mat("piring", () => new THREE.MeshStandardMaterial({ color: "#f4f0e6", roughness: 0.25 }));
  const mN = mat("nasi", () => new THREE.MeshStandardMaterial({ color: "#fbfaf4", roughness: 0.8 }));
  const mI = mat("ikan", () => new THREE.MeshStandardMaterial({ color: "#c8702a", roughness: 0.45 }));
  const mG = mat("gelas", () => new THREE.MeshStandardMaterial({ color: "#c8862a", roughness: 0.1, transparent: true, opacity: 0.8 }));
  const mT = mat("teko", () => new THREE.MeshStandardMaterial({ color: "#d8dcdc", roughness: 0.25, metalness: 0.6 }));
  const s = 0.3 + 0.7 * muncul;
  return (
    <group position={at}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow scale={[s, 1, 1]}><planeGeometry args={[4.6, 1.4]} /><meshStandardMaterial map={t} roughness={0.9} /></mesh>
      {muncul > 0.5 && [-1.7, -0.9, -0.1, 0.7, 1.5].map((x, i) => (
        <group key={x} position={[x, 0.04, (i % 2 ? 0.25 : -0.25)]}>
          <mesh material={mP} castShadow><cylinderGeometry args={[0.17, 0.14, 0.03, 20]} /></mesh>
          <mesh material={mN} position={[-0.04, 0.03, 0]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <mesh material={mI} position={[0.07, 0.04, 0]} scale={[1.6, 0.5, 0.7]}><sphereGeometry args={[0.05, 10, 8]} /></mesh>
          <mesh material={mG} position={[0.22, 0.06, 0.12]}><cylinderGeometry args={[0.035, 0.03, 0.1, 12]} /></mesh>
        </group>
      ))}
      {muncul > 0.5 && <group position={[0.3, 0.12, 0]}><mesh material={mT} castShadow><sphereGeometry args={[0.13, 14, 10]} /></mesh><mesh material={mT} position={[0.14, 0.04, 0]} rotation={[0, 0, -0.9]}><cylinderGeometry args={[0.015, 0.025, 0.16, 8]} /></mesh></group>}
    </group>
  );
};

/* ---------------------------------------------------------------- papan kayu diegetik */
export const PapanKayu: React.FC<{ at: Vec3; teks: string; sub?: string; rotY?: number }> = ({ at, teks, sub = "", rotY = 0 }) => {
  const t = useMemo(() => kanvas(`papanK|${teks}|${sub}`, 512, 256, (c) => {
    kayu("#a8784a", 31)(c);
    c.fillStyle = "#2a160c"; c.font = "bold 92px sans-serif"; c.textAlign = "center"; c.fillText(teks, 256, sub ? 120 : 160);
    if (sub) { c.font = "bold 52px sans-serif"; c.fillText(sub, 256, 200); }
  }), [teks, sub]);
  const mT = mat("tiangPapan", () => new THREE.MeshStandardMaterial({ color: "#6e4a2c", roughness: 0.9 }));
  return (
    <group position={at} rotation={[0, rotY, 0]}>
      <mesh material={mT} position={[0, 0.6, -0.04]} castShadow><boxGeometry args={[0.08, 1.2, 0.08]} /></mesh>
      <mesh position={[0, 1.15, 0]} castShadow><boxGeometry args={[1.0, 0.5, 0.04]} /><meshStandardMaterial map={t} roughness={0.85} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- panah beban (sains) */
export const Panah: React.FC<{ dari: Vec3; ke: Vec3; warna: string; tebal?: number; muncul: number }> = ({ dari, ke, warna, tebal = 0.08, muncul }) => {
  if (muncul <= 0.01) return null;
  const d = new THREE.Vector3(ke[0] - dari[0], ke[1] - dari[1], ke[2] - dari[2]);
  const pj = d.length() * muncul;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const kepala = Math.min(tebal * 4, pj * 0.4);
  return (
    <group position={dari} quaternion={q}>
      <mesh position={[0, (pj - kepala) / 2, 0]}><cylinderGeometry args={[tebal, tebal, Math.max(0.001, pj - kepala), 12]} /><meshBasicMaterial color={warna} toneMapped={false} transparent opacity={0.92} /></mesh>
      <mesh position={[0, pj - kepala / 2, 0]}><coneGeometry args={[tebal * 2.4, kepala, 16]} /><meshBasicMaterial color={warna} toneMapped={false} transparent opacity={0.92} /></mesh>
    </group>
  );
};
