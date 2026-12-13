/* ================================================================== */
/* KIT KAMPUNG MODERN — ALAM & PEMANDANGAN (12 Des 2026)               */
/* Tanah tidak boleh "padang polos": tanah berumput bertekstur sapuan, */
/* bergelombang & naik jadi perbukitan, rumpun rumput (BlenderKit)     */
/* bergoyang, bunga liar, pohon tropis (kelapa, pisang, palem), hutan  */
/* di bukit, dan PEGUNUNGAN berlapis dengan kabut biru di cakrawala.   */
/* Standar: rules/dunia-rame-modern.md §6.                             */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { useGlbScene } from "../../engine/glbLoader";
import { Glb } from "../../videos/uji-acuan/kit";
import type { Vec3 } from "../../engine/types";
import type { Kotak } from "./jalan";

const BK = "models/kit/blendkit/alam/";
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** noise nilai 2D halus (deterministik) */
const hash2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, y: number, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };

/** Tinggi tanah di (x,z): datar dalam radius `datar` dari pusat, lalu bergelombang & naik jadi bukit. */
export const tinggiTanah = (x: number, z: number, pusat: [number, number] = [0, 0], datar = 24) => {
  const r = Math.hypot(x - pusat[0], z - pusat[1]);
  const gel = (fbm(x * 0.03, z * 0.03) - 0.45) * 5 * sstep(datar, datar + 25, r);
  const bukit = sstep(55, 230, r) * (14 + fbm(x * 0.012 + 7, z * 0.012) * 34);
  return Math.max(0, gel + bukit);
};

const kanvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
};

/* ---------------------------------------------------------------- TANAH ALAM */
/** Tanah 600×600 m bergelombang. Warna makro (vertex color: rumput tua di cekungan, kuning-hijau di
 *  punggung, petak tanah) × tekstur sapuan helai rumput (ulang tiap 3 m). Ganti bidang rumput polos. */
const teksturRumput = (ukuran: number) => kanvas(512, 512, (c) => {
    c.fillStyle = "#c9d79a"; c.fillRect(0, 0, 512, 512);
    // bercak lembut
    for (let i = 0; i < 90; i++) { c.fillStyle = ["rgba(150,180,90,0.35)", "rgba(210,225,150,0.35)", "rgba(120,160,80,0.3)"][i % 3]; c.beginPath(); c.arc(rnd(i) * 512, rnd(i + 5) * 512, 10 + rnd(i + 9) * 40, 0, 7); c.fill(); }
    // helai rumput (sapuan pendek miring)
    for (let i = 0; i < 4200; i++) {
      const x = rnd(i * 3) * 512, y = rnd(i * 3 + 1) * 512, l = 5 + rnd(i * 3 + 2) * 9, a = -1.9 + rnd(i + 77) * 0.8;
      c.strokeStyle = ["#a8c070", "#e2ebb4", "#8fae5c", "#d4e09c", "#7c9e4e"][i % 5]; c.globalAlpha = 0.55; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.globalAlpha = 1;
  }, [ukuran / 3, ukuran / 3]);
const W_TUA = new THREE.Color("#5f8a3c"), W_MUDA = new THREE.Color("#9fbf58"), W_KUNING = new THREE.Color("#c2c46a"), W_TANAH = new THREE.Color("#b39566");
/** warna verteks tanah alam (bercak rumput tua/muda/kuning + tanah + kabut jarak) — dipakai TanahAlam & TanahPita */
const warnaAlam = (x: number, z: number, h: number, pusat: [number, number], hz: THREE.Color, c: THREE.Color, warnaFn?: (x: number, z: number, h: number, c: THREE.Color) => void) => {
  const n1 = fbm(x * 0.05, z * 0.05), n2 = fbm(x * 0.18 + 3, z * 0.18), n3 = fbm(x * 0.09 + 11, z * 0.09 + 4);
  c.copy(W_TUA).lerp(W_MUDA, sstep(0.3, 0.7, n1)).lerp(W_KUNING, sstep(0.62, 0.8, n2) * 0.6);
  c.lerp(W_TANAH, sstep(0.68, 0.78, n3) * 0.55 * (1 - sstep(60, 120, Math.hypot(x - pusat[0], z - pusat[1]))));
  if (warnaFn) warnaFn(x, z, h, c);
  c.lerp(hz, sstep(45, 260, Math.hypot(x - pusat[0], z - pusat[1])) * 0.6);
};
/** `tinggi` = fungsi tinggi tanah pengganti (mis. lembah + alur sungai); WAJIB konstanta modul (bukan fungsi inline) agar memo stabil. */
export type FnTinggi = (x: number, z: number) => number;
export const TanahAlam: React.FC<{ pusat?: [number, number]; datar?: number; ukuran?: number; kabut?: string; tinggi?: FnTinggi; warnaFn?: (x: number, z: number, h: number, c: THREE.Color) => void }> = ({ pusat = [0, 0], datar = 24, ukuran = 600, kabut = "#b8ccd4", tinggi, warnaFn }) => {
  const detail = useMemo(() => teksturRumput(ukuran), [ukuran]);
  const geo = useMemo(() => {
    const seg = 220, g = new THREE.PlaneGeometry(ukuran, ukuran, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position") as THREE.BufferAttribute, col = new Float32Array(pos.count * 3);
    const hz = new THREE.Color(kabut), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + pusat[0], z = pos.getZ(i) + pusat[1];
      pos.setX(i, x); pos.setZ(i, z);
      const h = tinggi ? tinggi(x, z) : tinggiTanah(x, z, pusat, datar); pos.setY(i, h);
      warnaAlam(x, z, h, pusat, hz, c, warnaFn);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    return g;
  }, [pusat[0], pusat[1], datar, ukuran, kabut, tinggi, warnaFn]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} position={[0, -0.005, 0]} receiveShadow><meshStandardMaterial map={detail} vertexColors roughness={0.95} fog={false} /></mesh>;
};

/** Pita tanah RESOLUSI TINGGI di sepanjang alur (sungai/jalan) — grid kasar TanahAlam (±2,7 m) tak sanggup
 *  menggambar tebing sungai 10 m & lubang kecil. `garis(z)` = x tengah; lebar ke tiap sisi; resolusi dx/dz (m).
 *  Pasang TanahAlam dengan `tinggiMesh` yang diturunkan di dalam pita agar tak menembus. */
export const TanahPita: React.FC<{ garis: (z: number) => number; z0: number; z1: number; lebar: number; dx?: number; dz?: number; pusat?: [number, number]; kabut?: string; tinggi: FnTinggi; warnaFn?: (x: number, z: number, h: number, c: THREE.Color) => void }> = ({ garis, z0, z1, lebar, dx = 0.3, dz = 0.5, pusat = [0, 0], kabut = "#b8ccd4", tinggi, warnaFn }) => {
  const detail = useMemo(() => teksturRumput(600), []);
  const geo = useMemo(() => {
    const NX = Math.ceil((2 * lebar) / dx), NZ = Math.ceil((z1 - z0) / dz), g = new THREE.BufferGeometry();
    const pos = new Float32Array((NX + 1) * (NZ + 1) * 3), col = new Float32Array(pos.length), uv = new Float32Array((NX + 1) * (NZ + 1) * 2), idx: number[] = [];
    const hz = new THREE.Color(kabut), c = new THREE.Color();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const z = z0 + ((z1 - z0) * j) / NZ, x = garis(z) - lebar + (2 * lebar * i) / NX, h = tinggi(x, z), k = j * (NX + 1) + i;
      pos.set([x, h, z], k * 3); warnaAlam(x, z, h, pusat, hz, c, warnaFn); col.set([c.r, c.g, c.b], k * 3);
      uv.set([(x - pusat[0] + 300) / 600, (300 - (z - pusat[1])) / 600], k * 2);
      if (i < NX && j < NZ) { const a = k, b = k + 1, c2 = k + NX + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, [garis, z0, z1, lebar, dx, dz, pusat[0], pusat[1], kabut, tinggi, warnaFn]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial map={detail} vertexColors roughness={0.95} fog={false} /></mesh>;
};

/* ---------------------------------------------------------------- RUMPUT & BUNGA (instanced, bergoyang angin) */
const anginShader = (mat: THREE.Material, uni: { value: number }, kuat: number) => {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uni;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 ip = vec3(0.0);
      #endif
      float w = sin(uT * 0.09 + ip.x * 0.35 + ip.z * 0.21) * 0.6 + sin(uT * 0.21 + ip.x * 1.3) * 0.25;
      transformed.x += w * ${kuat.toFixed(3)} * max(0.0, position.y) * max(0.0, position.y);`);
  };
  mat.customProgramCacheKey = () => `angin${kuat}`;
};

/** Sebar rumpun rumput (BlenderKit "Stylized Grass Clump", 85 segitiga) + bunga liar di sekitar `pusat`.
 *  `kosong` = kotak tanpa rumput (halaman tanah, jalan, area aksi). */
export const RumputLiar: React.FC<{ f: number; pusat?: [number, number]; radius?: number; n?: number; kosong?: Kotak[]; bunga?: number; datar?: number; tinggi?: FnTinggi }> = ({ f, pusat = [0, 0], radius = 38, n = 3500, kosong = [], bunga = 500, datar = 24, tinggi }) => {
  const sc = useGlbScene(BK + "rumput-rumpun.glb");
  const uni = useMemo(() => ({ value: 0 }), []);
  uni.value = f;
  const ty = (x: number, z: number) => (tinggi ? tinggi(x, z) : tinggiTanah(x, z, pusat, datar));
  // tidak tumbuh di kotak `kosong` maupun di bawah muka tanah tepi (alur sungai, y < −0,05)
  const bebas = (x: number, z: number) => !kosong.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) && ty(x, z) > -0.05;
  const titik = useMemo(() => {
    const out: [number, number, number, number, number][] = [];
    for (let i = 0; out.length < n && i < n * 4; i++) {
      // kerapatan mengikuti noise (rumpun bergerombol, bukan merata)
      const a = rnd(i * 2) * Math.PI * 2, r = Math.sqrt(rnd(i * 2 + 1)) * radius;
      const x = pusat[0] + Math.cos(a) * r, z = pusat[1] + Math.sin(a) * r;
      if (fbm(x * 0.15, z * 0.15) < 0.38 || !bebas(x, z)) continue;
      out.push([x, ty(x, z), z, rnd(i + 999) * 6.28, 0.45 + rnd(i + 555) * 0.7]);
    }
    return out;
  }, [pusat[0], pusat[1], radius, n, JSON.stringify(kosong), datar, tinggi]); // eslint-disable-line react-hooks/exhaustive-deps
  const rumput = useMemo(() => {
    if (!sc) return null;
    let m: THREE.Mesh | null = null; sc.traverse((o) => { if (!m && (o as THREE.Mesh).isMesh) m = o as THREE.Mesh; });
    if (!m) return null;
    const mesh = m as THREE.Mesh;
    const geo = mesh.geometry.clone(); mesh.updateWorldMatrix(true, false); geo.applyMatrix4(mesh.matrixWorld);
    // warna gradasi sendiri (pangkal tua → ujung terang) agar senada dengan tanah lukis
    geo.computeBoundingBox(); const y0 = geo.boundingBox!.min.y, y1 = geo.boundingBox!.max.y;
    const pa = geo.getAttribute("position"), vc = new Float32Array(pa.count * 3), lo = new THREE.Color("#4f7f34"), hi = new THREE.Color("#d6e690"), cc = new THREE.Color();
    for (let i = 0; i < pa.count; i++) { cc.copy(lo).lerp(hi, Math.pow((pa.getY(i) - y0) / (y1 - y0), 0.8)); vc.set([cc.r, cc.g, cc.b], i * 3); }
    geo.setAttribute("color", new THREE.BufferAttribute(vc, 3));
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    anginShader(mat, uni, 0.9);
    const im = new THREE.InstancedMesh(geo, mat, titik.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    titik.forEach(([x, y, z, r, s], i) => {
      o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.set(["#ffffff", "#eef8d0", "#fff4c0", "#dcecc0"][i % 4]));
    });
    im.receiveShadow = true; im.castShadow = false;
    return im;
  }, [sc, titik, uni]);
  const bung = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.05, 0.28, 5); geo.translate(0, 0.14, 0);
    const kepala = new THREE.SphereGeometry(0.045, 6, 4); kepala.translate(0, 0.3, 0);
    const g = mergeSimple([geo, kepala]);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.7 }); anginShader(mat, uni, 1.6);
    const im = new THREE.InstancedMesh(g, mat, bunga);
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0, k = 0; k < bunga && i < bunga * 6; i++) {
      const a = rnd(i * 7) * 6.28, r = 3 + Math.sqrt(rnd(i * 7 + 1)) * (radius - 3);
      const x = pusat[0] + Math.cos(a) * r, z = pusat[1] + Math.sin(a) * r;
      if (fbm(x * 0.1 + 9, z * 0.1) < 0.5 || !bebas(x, z)) continue;
      o.position.set(x, ty(x, z), z); o.scale.setScalar(0.8 + rnd(i) * 0.7); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      im.setColorAt(k, c.set(["#ffffff", "#ffd84a", "#ff7aa8", "#c89aff", "#ff9a3a"][Math.floor(rnd(i + 3) * 5)])); k++;
      im.count = k;
    }
    return im;
  }, [pusat[0], pusat[1], radius, bunga, JSON.stringify(kosong), datar, uni, tinggi]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{rumput && <primitive object={rumput} />}<primitive object={bung} /></>;
};
const mergeSimple = (gs: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [], idx: number[] = []; let off = 0;
  gs.forEach((g) => { const ng = g.index ? g : g; const p = ng.getAttribute("position"), n = ng.getAttribute("normal"); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); } (ng.index ? Array.from(ng.index.array) : [...Array(p.count).keys()]).forEach((v) => idx.push(v + off)); off += p.count; });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
};

/* ---------------------------------------------------------------- POHON TROPIS */
/** Pohon pisang prosedural (±3 m): batang semu + 7 daun lebar melengkung bertekstur tulang daun, sobekan. */
export const PohonPisang: React.FC<{ position: Vec3; f?: number; scale?: number; seed?: number }> = ({ position, f = 0, scale = 1, seed = 0 }) => {
  const tex = useMemo(() => kanvas(256, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "#4f8f34"); g.addColorStop(0.5, "#6fae48"); g.addColorStop(1, "#4f8f34");
    c.fillStyle = g; c.fillRect(0, 0, 256, 64); c.fillStyle = "#c8d88a"; c.fillRect(0, 30, 256, 4);
    c.strokeStyle = "rgba(40,80,30,0.45)"; c.lineWidth = 1; for (let x = 6; x < 256; x += 7) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 10, 0); c.moveTo(x, 32); c.lineTo(x + 10, 64); c.stroke(); }
    c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 9; i++) { const x = 60 + rnd(i + seed) * 180, top = rnd(i + 3) > 0.5; c.fillRect(x, top ? 0 : 52, 3, 12); }
  }), [seed]);
  const daun = useMemo(() => { const g = new THREE.PlaneGeometry(2.0, 0.55, 12, 1); g.translate(1.0, 0, 0); const p = g.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getY(i) * 0.25 * Math.sin((x / 2) * Math.PI)); p.setY(i, p.getY(i) * Math.sin(Math.min(1, x / 0.5) * Math.PI / 2) + 0.55 * x - 0.32 * x * x); } g.computeVertexNormals(); return g; }, []);
  return (
    <group position={position} scale={scale} rotation={[0, rnd(seed) * 6.28, 0]}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 2.2, 10]} /><meshStandardMaterial color="#8f9a5a" roughness={0.8} /></mesh>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} geometry={daun} position={[0, 2.05 + (i % 3) * 0.1, 0]} rotation={[Math.sin(f * 0.07 + i) * 0.06, (i / 7) * Math.PI * 2 + i * 0.3, 0.25 + (i % 2) * 0.25]} castShadow>
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.6} alphaTest={0.5} transparent={false} />
      </mesh>)}
    </group>
  );
};
export type JenisPohon = "kelapa" | "palem" | "stylized" | "tropis" | "pisang";
/** Pohon BlenderKit berskala nyata: kelapa bengkok 11 m, palem 8 m, pohon stylized 6,5 m, pohon tropis 6,5 m. */
export const Pohon: React.FC<{ jenis: JenisPohon; position: Vec3; rotY?: number; scale?: number; f?: number; seed?: number }> = ({ jenis, position, rotY = 0, scale = 1, f = 0, seed = 0 }) => {
  if (jenis === "pisang") return <PohonPisang position={position} f={f} scale={scale} seed={seed} />;
  const cfg = { kelapa: ["kelapa-bengkok", 1.0], palem: ["palem-lowpoly", 0.36], stylized: ["pohon-stylized", 1.25], tropis: ["pohon-tropis", 1.9] }[jenis] as [string, number];
  return <Glb path={BK + cfg[0] + ".glb"} position={position} rotation={[0, rotY, 0]} scale={cfg[1] * scale} />;
};

/* ---------------------------------------------------------------- HUTAN DI BUKIT (instanced, murah) */
/** Ratusan pohon gumpal (kanopi bulat + batang) di atas perbukitan 45–200 m, mengikuti tinggi tanah. */
export const HutanBukit: React.FC<{ pusat?: [number, number]; n?: number; r0?: number; r1?: number; datar?: number; kabut?: string; tinggi?: FnTinggi }> = ({ pusat = [0, 0], n = 900, r0 = 48, r1 = 210, datar = 24, kabut = "#b8ccd4", tinggi }) => {
  const im = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 1); geo.translate(0, 1.6, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, fog: false });
    const m = new THREE.InstancedMesh(geo, mat, n), hz = new THREE.Color(kabut);
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = rnd(i * 5) * 6.28, r = r0 + Math.pow(rnd(i * 5 + 1), 0.7) * (r1 - r0);
      const x = pusat[0] + Math.cos(a) * r, z = pusat[1] + Math.sin(a) * r;
      const s = 2.2 + rnd(i * 5 + 2) * 2.6;
      const ty = tinggi ? tinggi(x, z) : tinggiTanah(x, z, pusat, datar);
      if (ty < 0) { o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); continue; }
      o.position.set(x, ty - 0.4, z); o.scale.set(s, s * (1.1 + rnd(i) * 0.5), s); o.rotation.set(0, rnd(i) * 6, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(["#4a7a34", "#5f9040", "#3e6a2e", "#6d9a44", "#557f36"][i % 5]).lerp(hz, sstep(30, 230, r) * 0.6));
    }
    m.castShadow = false; m.receiveShadow = true;
    return m;
  }, [pusat[0], pusat[1], n, r0, r1, datar, kabut, tinggi]); // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={im} />;
};

/* ---------------------------------------------------------------- PEGUNUNGAN berlapis + kabut biru */
type Gunung = { x: number; z: number; h: number; r: number; seed: number; kawah?: boolean };
const GUNUNG: Gunung[] = [
  { x: 30, z: -330, h: 150, r: 210, seed: 1, kawah: true },   // gunung api utama di belakang rumah
  { x: -170, z: -300, h: 105, r: 170, seed: 2 },
  { x: 190, z: -290, h: 95, r: 160, seed: 3 },
  { x: -320, z: -120, h: 80, r: 150, seed: 4 },
  { x: 320, z: -80, h: 85, r: 160, seed: 5 },
  { x: -300, z: 160, h: 90, r: 160, seed: 6 },
  { x: 300, z: 200, h: 110, r: 180, seed: 7, kawah: true },
  { x: -60, z: 330, h: 120, r: 190, seed: 8 },
  { x: 140, z: 320, h: 80, r: 150, seed: 9 },
];
/** Gunung stylized: lereng berpunggungan (ridge noise), hutan hijau → biru → puncak abu, diberi
 *  perspektif udara manual (fog:false agar tidak hilang di kabut eksponensial). */
export const Pegunungan: React.FC<{ kabut?: string; skala?: number; tinggi?: number; daftar?: Gunung[] }> = ({ kabut = "#c4d4de", skala = 1, tinggi = 0.75, daftar = GUNUNG }) => {
  const geos = useMemo(() => daftar.map((g) => {
    const geo = new THREE.CircleGeometry(g.r * skala, 96, 0, Math.PI * 2); geo.rotateX(-Math.PI / 2);
    // subdivisi radial: bangun ulang sebagai grid polar
    const R = 48, A = 96, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const hutan = new THREE.Color("#4f7a44"), biru = new THREE.Color("#6f8fa0"), abu = new THREE.Color("#a7aaa8"), hz = new THREE.Color(kabut), c = new THREE.Color();
    const dist = Math.hypot(g.x, g.z), haze = sstep(180, 420, dist) * 0.55 + 0.25;
    for (let ri = 0; ri <= R; ri++) for (let ai = 0; ai < A; ai++) {
      const t = ri / R, a = (ai / A) * Math.PI * 2;
      const rr = t * g.r * skala * (0.85 + 0.3 * fbm(Math.cos(a) * 2 + g.seed, Math.sin(a) * 2));
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      let h = g.h * skala * tinggi * Math.pow(1 - t, 1.6);
      const ridge = 1 - Math.abs(fbm(a * 3 + g.seed * 5, t * 4) * 2 - 1);
      h *= 0.75 + 0.45 * ridge;
      if (g.kawah && t < 0.06) h -= (0.06 - t) * g.h * tinggi * 1.2;
      pos.push(x, h, z);
      const hn = h / (g.h * skala * tinggi);
      c.copy(hutan).lerp(biru, sstep(0.25, 0.7, hn)).lerp(abu, sstep(0.78, 0.95, hn) * 0.8).lerp(hz, haze);
      col.push(c.r, c.g, c.b);
    }
    for (let ri = 0; ri < R; ri++) for (let ai = 0; ai < A; ai++) {
      const a0 = ri * A + ai, a1 = ri * A + ((ai + 1) % A), b0 = a0 + A, b1 = a1 + A;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
    geo.dispose();
    const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx); out.computeVertexNormals();
    return out;
  }), [daftar, kabut, skala, tinggi]);
  return (
    <group>
      {daftar.map((g, i) => <mesh key={i} geometry={geos[i]} position={[g.x * skala, -2, g.z * skala]}>
        <meshStandardMaterial vertexColors roughness={1} flatShading fog={false} side={THREE.DoubleSide} />
      </mesh>)}
    </group>
  );
};

/* ---------------------------------------------------------------- PAKET PEMANDANGAN */
/** Satu baris untuk "dunia tidak polos": tanah alam + rumput + bunga + hutan bukit + pegunungan
 *  + pohon tropis BlenderKit di pinggir set. `pohon` = daftar posisi pohon tambahan. */
export const Pemandangan: React.FC<{ f: number; pusat?: [number, number]; datar?: number; kosong?: Kotak[]; pohon?: { jenis: JenisPohon; at: Vec3; rotY?: number; scale?: number }[]; rumput?: number; uji?: string; tinggi?: FnTinggi; warnaFn?: (x: number, z: number, h: number, c: THREE.Color) => void; radiusRumput?: number; tinggiMesh?: FnTinggi; tinggiHutan?: FnTinggi }> = ({ f, pusat = [0, 0], datar = 24, kosong = [], pohon = [], rumput = 3500, uji = "", tinggi, warnaFn, radiusRumput = 38, tinggiMesh, tinggiHutan }) => (
  <group>
    {!uji.includes("notanah") && <TanahAlam pusat={pusat} datar={datar} tinggi={tinggiMesh ?? tinggi} warnaFn={warnaFn} />}
    {!uji.includes("norumput") && <RumputLiar f={f} pusat={pusat} kosong={kosong} n={rumput} datar={datar} tinggi={tinggi} radius={radiusRumput} />}
    {!uji.includes("nohutan") && <HutanBukit pusat={pusat} datar={datar} tinggi={tinggiHutan ?? tinggi} />}
    {!uji.includes("nogunung") && <Pegunungan />}
    {!uji.includes("nopohon") && pohon.map((p, i) => <Pohon key={i} jenis={p.jenis} position={[p.at[0], (tinggi ? tinggi(p.at[0], p.at[2]) : tinggiTanah(p.at[0], p.at[2], pusat, datar)) + p.at[1], p.at[2]]} rotY={p.rotY ?? rnd(i) * 6} scale={p.scale} f={f} seed={i} />)}
  </group>
);
