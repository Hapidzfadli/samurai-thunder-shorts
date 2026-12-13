/* ================================================================== */
/* DUNIA "BAMBU DI TEPI SUNGAI" — lembah, sungai berbatu berkelok yang */
/* mengalir dari gunung (−z = hulu), kampung di tepi timur, rumah Mbah */
/* Darmi di puncak bukit. Air bisa SURUT (bendungan alami di hulu) dan */
/* datang sebagai BANJIR BANDANG (front gelombang cokelat + hanyutan). */
/* Standar: rules/dunia-rame-modern.md, rules/video-panjang.md.        */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { tinggiTanah, fbm } from "../../kits/kampung-modern";

export const KIT = "models/kit/";
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/* ---------------------------------------------------------------- tata letak */
/** garis tengah sungai (x sebagai fungsi z); hulu ke arah −z (gunung), hilir ke +z */
export const sungaiX = (z: number) => 4 * Math.sin(z * 0.028) + 1.5 * Math.sin(z * 0.071 + 1);
/** lebar: dasar datar |d| < 3, tebing tepi sampai |d| = 5 (muka tanah tepi y = 0) */
export const TEPI = 5;
/** muka air normal & tanda garis bambu (1 jengkal = 20 cm) */
export const AIR_NORMAL = -0.45;
export const JENGKAL = 0.2;
const BZ = 2;
/** bambu bergaris ditancap di tepi timur, sedikit masuk ke air */
export const BAMBU: Vec3 = [sungaiX(BZ) + 3.85, 0, BZ];
/** puncak bukit rumah Mbah Darmi (datar r < 6, tinggi 7,5 m) */
export const BUKIT: Vec3 = [sungaiX(-6) + 27, 7.5, -6];
export const KENTONGAN: Vec3 = [BUKIT[0] - 4.6, BUKIT[1], BUKIT[2] + 2.2];
/** batu tempat kaki Dika kejepit (dua batu, dekat bambu) */
export const JEPIT: Vec3 = [sungaiX(BZ + 0.9) + 3.0, 0, BZ + 0.9];

/** tinggi tanah lembah: bukit sekeliling (kit alam) dipotong alur sungai + bukit Mbah + gosong dangkal di kaki bambu */
export const tinggiLembah = (x: number, z: number): number => {
  const d = Math.abs(x - sungaiX(z));
  const base = tinggiTanah(x, z, [6, 0], 30) * sstep(5, 18, d);
  const bk = BUKIT[1] * sstep(15, 6, Math.hypot(x - BUKIT[0], z - BUKIT[2]));
  const y = Math.max(base, bk);
  const dalam = 1.5 * (1 - sstep(3, TEPI, d));
  const kasar = (fbm(x * 0.35, z * 0.35) - 0.5) * 0.55 * (1 - sstep(2.6, 4.4, d)); // gosong kerikil & cekungan di dasar
  // dasar rata di kaki bambu −1,35 m: kelima garis (−0,45…−1,25) di atas dasar, terlihat saat surut
  const gosong = Math.exp(-((x - BAMBU[0]) ** 2 + (z - BAMBU[2]) ** 2) / 1.6);
  const h = y - dalam + kasar;
  return h + (-1.35 - h) * gosong;
};
/** tanah KASAR (grid 2,7 m TanahAlam): diturunkan 3 m di dalam pita detail agar tak menembus `TanahPita` */
export const PITA_LEBAR = 13;
export const tinggiKasar = (x: number, z: number): number => {
  const d = Math.abs(x - sungaiX(z));
  return tinggiLembah(x, z) - 3 * (1 - sstep(11.2, 12.4, d));
};
/** tinggi untuk penempatan HUTAN: koridor lembah dekat bendungan alami dikosongkan (nilai < 0 = tanpa pohon) agar shot bendungan tak tertutup pohon */
export const tinggiHutan = (x: number, z: number): number => (z > DAM_Z - 25 && z < DAM_Z + 70 && Math.abs(x - sungaiX(z)) < 34 ? -1 : tinggiLembah(x, z));
/** dasar sungai di (x,z) — dipakai untuk menaruh batu, ikan, tokoh di dasar */
export const dasar = tinggiLembah;

/** warna tanah: kerikil & pasir di tepi sungai, lumpur basah di bawah garis air */
const KERIKIL = new THREE.Color("#b5a78a"), BASAH = new THREE.Color("#6f6450"), PASIR = new THREE.Color("#cdb994");
export const warnaLembah = (x: number, z: number, h: number, c: THREE.Color) => {
  const d = Math.abs(x - sungaiX(z));
  const tepi = 1 - sstep(4.6, 7.5, d);
  if (tepi <= 0) return;
  c.lerp(fbm(x * 0.6, z * 0.6) > 0.5 ? KERIKIL : PASIR, tepi * 0.9);
  c.lerp(BASAH, sstep(-0.1, -0.6, h) * 0.75);
};

/* ---------------------------------------------------------------- kanvas */
const kanvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
};

/* ---------------------------------------------------------------- AIR SUNGAI */
export type Bah = { depan: number; naik: number };
/** letak bendungan alami (longsor) di hulu */
export const DAM_Z = -150;
/** muka air di z: muka dasar `level` + banjir bandang (front bergerak ke hilir; di belakang front air naik `naik` m, puncak gelombang di depan) */
export const mukaAir = (z: number, level: number, bah?: Bah, hulu?: { level: number }) => {
  // di belakang bendungan alami: danau dengan muka air sendiri
  if (hulu) level = lerpN(level, hulu.level, sstep(DAM_Z + 3, DAM_Z - 3, z));
  if (!bah || bah.naik <= 0) return level;
  const k = sstep(bah.depan, bah.depan - 22, z); // 0 di depan front, 1 jauh di belakang
  const puncak = 0.35 * Math.exp(-(((z - bah.depan + 3) / 3.2) ** 2)) * clamp01(bah.naik / 0.6);
  return level + bah.naik * k + puncak;
};
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
const Z0 = -230, Z1 = 130, NZ = 360, NX = 14, LEBAR = 5.6;
/** Air: grid mengikuti alur, diperbarui per frame (muka air + front bah + busa); tekstur arus bergulir ke hilir.
 *  `keruh` 0 = jernih hijau-biru, 1 = cokelat lumpur; `arus` = kecepatan aliran (m/dtk). */
export const AirSungai: React.FC<{ f: number; level: number; keruh: number; arus: number; bah?: Bah; hulu?: { level: number } }> = ({ f, level, keruh, arus, bah, hulu }) => {
  const tex = useMemo(() => kanvas(256, 512, (c) => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 260; i++) {
      const x = rnd(i) * 256, y = rnd(i + 3) * 512, l = 20 + rnd(i + 7) * 70;
      c.strokeStyle = rnd(i + 11) > 0.5 ? "rgba(255,255,255,0.55)" : "rgba(30,30,30,0.35)"; c.lineWidth = 1 + rnd(i + 13) * 2.5;
      c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 6, y + l * 0.3, x - 6, y + l * 0.6, x + 2, y + l); c.stroke();
    }
  }, [2, 30]), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array((NZ + 1) * (NX + 1) * 3), col = new Float32Array((NZ + 1) * (NX + 1) * 3), uv = new Float32Array((NZ + 1) * (NX + 1) * 2), idx: number[] = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const k = j * (NX + 1) + i; uv[k * 2] = i / NX; uv[k * 2 + 1] = j / NZ;
      if (i < NX && j < NZ) { const a = k, b = k + 1, c2 = k + NX + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }, []);
  // perbarui muka air & warna (busa di front bah dan di tepi)
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, col = geo.getAttribute("color") as THREE.BufferAttribute;
  const jernih = new THREE.Color("#5f9e94"), cokelat = new THREE.Color("#8a6a42"), busa = new THREE.Color("#efe6d2"), cc = new THREE.Color();
  const base = jernih.clone().lerp(cokelat, keruh);
  for (let j = 0; j <= NZ; j++) {
    const z = Z0 + ((Z1 - Z0) * j) / NZ, cx = sungaiX(z), y = mukaAir(z, level, bah, hulu);
    const foamFront = bah && bah.naik > 0 ? Math.exp(-(((z - bah.depan + 2) / 2.5) ** 2)) : 0;
    const t = f / 30;
    for (let i = 0; i <= NX; i++) {
      const u = i / NX - 0.5, x = cx + u * 2 * LEBAR, k = j * (NX + 1) + i;
      const gel = (Math.sin(z * 0.9 - t * arus * 2.2 + u * 5) * 0.03 + Math.sin(z * 2.1 + x * 1.7 - t * arus * 3) * 0.015) * (0.4 + arus * 0.25);
      pos.setXYZ(k, x, y + gel, z);
      cc.copy(base).lerp(busa, clamp01(foamFront * 0.95 + Math.max(0, gel) * 4 * keruh));
      col.setXYZ(k, cc.r, cc.g, cc.b);
    }
  }
  pos.needsUpdate = true; col.needsUpdate = true; geo.computeVertexNormals();
  tex.offset.y = -((f / 30) * arus) / 12;
  return (
    // air digambar PERTAMA di antara benda transparan & menulis depth: bagian kartu tokoh di bawah air tersembunyi,
    // dan area transparan kartu tak lagi 'melubangi' air (kotak gelap).
    <mesh geometry={geo} renderOrder={-1}>
      <meshStandardMaterial vertexColors map={tex} roughness={0.28 + keruh * 0.45} metalness={0.02} transparent opacity={0.5 + keruh * 0.45} depthWrite />
    </mesh>
  );
};

/* ---------------------------------------------------------------- BATU SUNGAI */
const BATU = (() => {
  const out: { p: Vec3; s: number; r: number }[] = [];
  for (let i = 0; i < 520; i++) {
    const z = -90 + rnd(i * 3) * 190, u = (rnd(i * 3 + 1) - 0.5) * 2;
    const d = u * (TEPI + 1.2), x = sungaiX(z) + d;
    const s = 0.18 + Math.pow(rnd(i * 3 + 2), 2.2) * (Math.abs(d) < 3 ? 0.65 : 1.0);
    out.push({ p: [x, tinggiLembah(x, z) + s * 0.25, z], s, r: rnd(i + 7) * 6 });
  }
  // dua batu penjepit kaki Dika
  out.push({ p: [JEPIT[0] - 0.32, tinggiLembah(JEPIT[0] - 0.32, JEPIT[2]) + 0.12, JEPIT[2]], s: 0.55, r: 0.4 });
  out.push({ p: [JEPIT[0] + 0.34, tinggiLembah(JEPIT[0] + 0.34, JEPIT[2] + 0.1) + 0.12, JEPIT[2] + 0.1], s: 0.6, r: 1.9 });
  return out;
})();
export const BatuSungai: React.FC = () => {
  const im = useMemo(() => {
    const geo = new THREE.DodecahedronGeometry(1, 1);
    const p = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const n = 0.85 + fbm(p.getX(i) * 2 + 5, p.getZ(i) * 2 + p.getY(i)) * 0.35; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * 0.62, p.getZ(i) * n); }
    geo.computeVertexNormals();
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.78, flatShading: true }), BATU.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    BATU.forEach((b, i) => {
      o.position.set(...b.p); o.rotation.set(0, b.r, 0); o.scale.set(b.s * (1 + rnd(i) * 0.4), b.s, b.s * (0.8 + rnd(i + 3) * 0.5)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(["#8c8a82", "#a19c8e", "#76746e", "#9a8f7a", "#6e7468"][i % 5]));
    });
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }, []);
  return <primitive object={im} />;
};

/* ---------------------------------------------------------------- BAMBU BERGARIS */
/** Bambu ±2,6 m ditancap tegak; ruas tiap 0,42 m; garis arang tiap jengkal (garis teratas = muka air normal).
 *  `masuk` 0→1 = animasi ditancap (turun dari atas); `goyang` = bambu bergetar saat dipeluk/dihantam. */
export const BambuGaris: React.FC<{ position: Vec3; f: number; masuk?: number; goyang?: number; garis?: number }> = ({ position, f, masuk = 1, goyang = 0, garis = 5 }) => {
  const kaki = tinggiLembah(position[0], position[2]) - 0.25, panjang = 3.0;
  const y0 = kaki + (1 - masuk) * 0.9;
  const sway = goyang * (Math.sin(f * 0.9) * 0.05 + Math.sin(f * 2.3) * 0.02);
  const ruas = Array.from({ length: Math.floor(panjang / 0.42) }, (_, i) => 0.35 + i * 0.42);
  return (
    <group position={[position[0], y0, position[2]]} rotation={[sway, 0, sway * 0.6]}>
      <mesh position={[0, panjang / 2, 0]} castShadow><cylinderGeometry args={[0.06, 0.068, panjang, 12]} /><meshStandardMaterial color="#b8a24e" roughness={0.45} /></mesh>
      {ruas.map((y, i) => <mesh key={i} position={[0, y, 0]}><torusGeometry args={[0.065, 0.011, 6, 16]} /><meshStandardMaterial color="#8a7a34" roughness={0.6} /></mesh>)}
      {Array.from({ length: garis }, (_, i) => {
        const y = AIR_NORMAL - i * JENGKAL - y0;
        return <mesh key={`g${i}`} position={[0, y, 0]}><cylinderGeometry args={[0.072, 0.072, 0.045, 14]} /><meshStandardMaterial color="#1c1814" roughness={0.9} /></mesh>;
      })}
      <mesh position={[0, panjang + 0.02, 0]}><cylinderGeometry args={[0.04, 0.045, 0.04, 10]} /><meshStandardMaterial color="#d8c88a" /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- KENTONGAN */
/** Kentongan kayu tua (hitam dimakan umur) digantung di tiang; `pukul` = daftar frame kontak → ayun + getar. */
export const Kentongan: React.FC<{ position: Vec3; rotY?: number; f: number; pukul: number[] }> = ({ position, rotY = 0, f, pukul }) => {
  const last = pukul.filter((t) => t <= f).pop();
  const k = last === undefined ? 0 : Math.exp(-(f - last) / 6) * Math.sin((f - last) * 1.3);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[-0.55, 0.55].map((x) => <mesh key={x} position={[x, 1.1, 0]} castShadow><boxGeometry args={[0.1, 2.2, 0.1]} /><meshStandardMaterial color="#6a4a2a" roughness={0.9} /></mesh>)}
      <mesh position={[0, 2.15, 0]} castShadow><boxGeometry args={[1.3, 0.1, 0.12]} /><meshStandardMaterial color="#6a4a2a" roughness={0.9} /></mesh>
      <mesh position={[0, 2.05, 0]}><cylinderGeometry args={[0.01, 0.01, 0.25, 4]} /><meshStandardMaterial color="#3a2a1a" /></mesh>
      <group position={[0, 1.95, 0]} rotation={[k * 0.25, 0, k * 0.05]}>
        <mesh position={[0, -0.42, 0]} castShadow><cylinderGeometry args={[0.13, 0.14, 0.8, 14]} /><meshStandardMaterial color="#2c2620" roughness={0.75} /></mesh>
        <mesh position={[0, -0.42, 0.125]}><boxGeometry args={[0.05, 0.55, 0.04]} /><meshStandardMaterial color="#0e0c0a" /></mesh>
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- IKAN MENGGELEPAR */
const IKAN = Array.from({ length: 16 }, (_, i) => {
  const z = BZ - 4 + rnd(i * 5) * 9, x = sungaiX(z) + (rnd(i * 5 + 1) - 0.3) * 4.2;
  return { x, z, h: rnd(i * 5 + 2) * 6, s: 0.6 + rnd(i * 5 + 3) * 0.6, col: ["#9aa4a0", "#c8b26a", "#6a6458", "#b8c0bc"][i % 4], ph: rnd(i) * 6 };
});
/** ikan-ikan kecil (wader, lele) menggelepar di batu & kerikil yang kering; `on` 0..1, `diambil` = indeks yang sudah dipungut */
export const IkanGelepar: React.FC<{ f: number; on: number; level: number; diambil?: number }> = ({ f, on, level, diambil = 0 }) => {
  if (on < 0.01) return null;
  return (
    <group>
      {IKAN.map((k, i) => {
        if (i < diambil) return null;
        const yb = tinggiLembah(k.x, k.z);
        if (yb < level - 0.02) return null; // masih terendam
        const hop = Math.max(0, Math.sin(f * 0.45 + k.ph)) ** 3 * 0.12 * on;
        const roll = Math.sin(f * 0.9 + k.ph) * 1.1 * on;
        return (
          <group key={i} position={[k.x, yb + 0.05 + hop, k.z]} rotation={[0, k.h, roll + Math.PI / 2]} scale={k.s * 0.3}>
            <mesh scale={[0.18, 0.5, 0.08]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={k.col} roughness={0.25} metalness={0.3} /></mesh>
            <mesh position={[0, -0.55, 0]} rotation={[0, 0, Math.PI]} scale={[0.2, 0.2, 0.04]}><coneGeometry args={[1, 1.2, 3]} /><meshStandardMaterial color={k.col} roughness={0.3} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- HANYUTAN: ranting → dahan → batang */
type Hanyut = { jenis: 0 | 1 | 2; t: number; u: number; r: number; v: number };
/** daftar benda hanyut: masing-masing muncul di hulu pada frame t, terbawa arus ke hilir */
export const buatHanyutan = (tRanting: number, tDahan: number, tBatang: number, tAkhir: number): Hanyut[] => {
  const out: Hanyut[] = [];
  for (let i = 0; i < 70; i++) {
    const jenis = (i < 40 ? 0 : i < 58 ? 1 : 2) as 0 | 1 | 2;
    const t0 = [tRanting, tDahan, tBatang][jenis];
    out.push({ jenis, t: t0 + rnd(i * 3) * Math.max(10, tAkhir - t0), u: (rnd(i * 3 + 1) - 0.5) * 5.4, r: rnd(i * 3 + 2) * 6, v: 2.2 + rnd(i) * 1.4 });
  }
  return out;
};
export const Hanyutan: React.FC<{ f: number; daftar: Hanyut[]; level: number; bah?: Bah; cepat?: number }> = ({ f, daftar, level, bah, cepat = 1 }) => (
  <group>
    {daftar.map((h, i) => {
      if (f < h.t) return null;
      const z = -55 + ((f - h.t) / 30) * h.v * cepat * (h.jenis === 2 ? 1.6 : 1);
      if (z > 60) return null;
      const x = sungaiX(z) + h.u, y = mukaAir(z, level, bah) + 0.02 + Math.sin(f * 0.2 + i) * 0.03;
      const rot: [number, number, number] = [Math.sin(f * 0.07 + i) * 0.15, h.r + (f - h.t) * 0.01, Math.PI / 2];
      if (h.jenis === 0) return <mesh key={i} position={[x, y, z]} rotation={rot}><cylinderGeometry args={[0.02, 0.025, 0.9, 5]} /><meshStandardMaterial color="#5a4630" roughness={0.9} /></mesh>;
      if (h.jenis === 1) return (
        <group key={i} position={[x, y, z]} rotation={[0, h.r + (f - h.t) * 0.01, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.07, 2.2, 6]} /><meshStandardMaterial color="#5a4630" roughness={0.9} /></mesh>
          {[-0.6, 0.1, 0.7].map((dx, k) => <mesh key={k} position={[dx, 0.12, (k - 1) * 0.3]} scale={[0.45, 0.22, 0.4]}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={k % 2 ? "#4f7a34" : "#6a8a3a"} flatShading /></mesh>)}
        </group>
      );
      return <mesh key={i} position={[x, y + 0.08, z]} rotation={rot} castShadow><cylinderGeometry args={[0.24, 0.28, 4.2, 10]} /><meshStandardMaterial color="#4a3a28" roughness={0.85} /></mesh>;
    })}
  </group>
);

/* ---------------------------------------------------------------- AWAN GELAP + TIRAI HUJAN DI GUNUNG */
/** awan hujan gelap di atas puncak gunung hulu (z ≈ −300) + tirai hujan abu-abu; `gelap` 0..1 */
export const AwanGunung: React.FC<{ gelap: number; f: number }> = ({ gelap, f }) => {
  const tirai = useMemo(() => kanvas(64, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(90,98,110,0.85)"); g.addColorStop(1, "rgba(120,130,140,0)");
    c.fillStyle = g; c.fillRect(0, 0, 64, 256);
    c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${0.15 + rnd(i) * 0.35})`; c.fillRect(rnd(i + 4) * 64, 0, 1 + rnd(i + 9) * 3, 256); }
  }), []);
  const puff = useMemo(() => kanvas(128, 128, (c) => {
    for (let i = 0; i < 7; i++) { // gumpalan: beberapa lingkaran lembut bertumpuk
      const x = 34 + rnd(i + 40) * 60, y = 46 + rnd(i + 50) * 40, r = 22 + rnd(i + 60) * 22;
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.6, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }
  }), []);
  if (gelap < 0.01) return null;
  const col = new THREE.Color("#d9dce2").lerp(new THREE.Color("#4a505c"), gelap);
  return (
    <group position={[30, 0, -300]}>
      {Array.from({ length: 46 }, (_, i) => {
        const x = (rnd(i) - 0.5) * 260, y = 112 + rnd(i + 3) * 34, z = (rnd(i + 6) - 0.5) * 110, r = 30 + rnd(i + 9) * 34;
        return <sprite key={i} position={[x + Math.sin(f * 0.003 + i) * 3, y, z]} scale={[r * 2.2, r * 1.1, 1]}><spriteMaterial map={puff} color={col} transparent opacity={0.85 * gelap} fog={false} depthWrite={false} /></sprite>;
      })}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={`t${i}`} position={[(i - 3) * 30 + rnd(i) * 10, 60, 10 + rnd(i + 2) * 20]} rotation={[0, 0, 0.06]}>
          <planeGeometry args={[34, 120]} /><meshBasicMaterial map={tirai} transparent opacity={0.75 * gelap} fog={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- PONSEL SIARAN LANGSUNG */
/** ponsel di tripod mini (atau dipegang): layar kanvas digambar ulang tiap frame */
export const Ponsel: React.FC<{ position: Vec3; rotY?: number; tilt?: number; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; tripod?: boolean; scale?: number }> = ({ position, rotY = 0, tilt = 0, draw, tripod = true, scale = 1 }) => {
  const W = 360, H = 720;
  const { cv, tex } = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return { cv, tex };
  }, []);
  const c = cv.getContext("2d")!; c.clearRect(0, 0, W, H); draw(c, W, H); tex.needsUpdate = true;
  const h = tripod ? 0.55 : 0;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {tripod && [0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.12, 0.27, Math.sin(a) * 0.12]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]}><cylinderGeometry args={[0.008, 0.008, 0.58, 5]} /><meshStandardMaterial color="#1c1b22" /></mesh>; })}
      <group position={[0, h + 0.08, 0]} rotation={[tilt, 0, 0]}>
        <mesh castShadow><boxGeometry args={[0.085, 0.17, 0.01]} />
          <meshStandardMaterial attach="material-0" color="#16161c" /><meshStandardMaterial attach="material-1" color="#16161c" />
          <meshStandardMaterial attach="material-2" color="#16161c" /><meshStandardMaterial attach="material-3" color="#16161c" />
          <meshBasicMaterial attach="material-4" map={tex} toneMapped={false} /><meshStandardMaterial attach="material-5" color="#2a2a34" />
        </mesh>
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- CIPRATAN BANJIR (semburan di front & tumbukan) */
export const Semburan: React.FC<{ f: number; t0: number; at: Vec3; n?: number; size?: number; color?: string; life?: number }> = ({ f, t0, at, n = 26, size = 1, color = "#c9b08a", life = 40 }) => {
  const t = (f - t0) / 30;
  if (t < 0 || t > life / 30) return null;
  return (
    <group position={at}>
      {Array.from({ length: n }, (_, i) => {
        const a = rnd(i) * Math.PI * 2, v = (1.5 + rnd(i + 3) * 2.5) * size, vy = (2.5 + rnd(i + 5) * 3) * size;
        const x = Math.cos(a) * v * t, z = Math.sin(a) * v * t * 0.6 + t * 1.2, y = Math.max(0, vy * t - 4.9 * t * t);
        const s = (0.07 + rnd(i + 7) * 0.12) * size * (1 - t / (life / 30) * 0.6);
        return <mesh key={i} position={[x, y, z]} scale={s}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={color} roughness={0.15} transparent opacity={0.85} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- TANDA GARIS AIR (jejak lumpur di tepi setelah banjir) */
export const JejakLumpur: React.FC<{ on: number }> = ({ on }) => {
  if (on < 0.01) return null;
  return (
    <group>
      {Array.from({ length: 40 }, (_, i) => {
        const z = BZ - 18 + i * 0.9, x = sungaiX(z) + 4.9 + rnd(i) * 0.4;
        return <mesh key={i} position={[x, tinggiLembah(x, z) + 0.02, z]} rotation={[-Math.PI / 2, 0, rnd(i) * 3]}><circleGeometry args={[0.5 + rnd(i + 2) * 0.5, 8]} /><meshStandardMaterial color="#6a5638" roughness={1} transparent opacity={0.8 * on} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- BENDUNGAN ALAMI (longsor di hulu) */
/** Tebing barat longsor menimbun alur sungai di DAM_Z. `k` 0→1 = longsoran turun & menumpuk; `jebol` 0→1 = retak lalu
 *  bobol di tengah (dua sisa timbunan bergeser ke tepi, bongkahan terbawa). */
export const BendunganAlami: React.FC<{ f: number; k: number; jebol: number }> = ({ f, k, jebol }) => {
  const cx = sungaiX(DAM_Z), yb = tinggiLembah(cx, DAM_Z);
  const tanah = "#7a5a36", luka = "#9a7448";
  const retak = clamp01(jebol / 0.15), buka = clamp01((jebol - 0.15) / 0.85);
  const gerus = sstep(0, 1, buka);
  const bongkah = Array.from({ length: 18 }, (_, i) => i);
  return (
    <group>
      {/* luka longsor di lereng barat */}
      <mesh position={[cx - 10, tinggiLembah(cx - 10, DAM_Z) + 0.2, DAM_Z]} rotation={[0, 0.2, 0.35]} scale={[7, 0.6 * k + 0.05, 9]}>
        <sphereGeometry args={[1, 16, 10]} /><meshStandardMaterial color={luka} roughness={1} />
      </mesh>
      {/* timbunan: dua bagian (kiri/kanan) yang menyatu saat utuh, terpisah saat jebol */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[cx + side * (1.6 + gerus * 2.6), yb + (0.9 * k - 0.6) * (1 - gerus * 0.6), DAM_Z + gerus * side * 0.8]} scale={[3.4 - gerus * 1.2, 1.9 * k * (1 - gerus * 0.45) + 0.01, 4.2]} rotation={[0, side * 0.15, side * 0.12 * retak]}>
          <sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color={tanah} roughness={1} flatShading />
        </mesh>
      ))}
      {/* pohon tumbang di atas timbunan */}
      {k > 0.5 && [0, 1, 2].map((i) => (
        <mesh key={i} position={[cx - 2 + i * 1.8 + gerus * 6 * (i - 1), yb + 1.6 * k - gerus * 1.2, DAM_Z - 0.6 + i * 0.5 + gerus * 14 * (i % 2)]} rotation={[0.2 * i, 0.6 * i + gerus * 2, Math.PI / 2 - 0.2]}>
          <cylinderGeometry args={[0.18, 0.24, 5, 8]} /><meshStandardMaterial color="#4a3a28" roughness={0.9} />
        </mesh>
      ))}
      {/* bongkahan tanah & batu: jatuh saat longsor, terlempar ke hilir saat jebol */}
      {bongkah.map((i) => {
        const fall = clamp01(k * 1.4 - rnd(i) * 0.4);
        const x0 = cx - 9 + rnd(i + 2) * 3, y0 = tinggiLembah(cx - 9, DAM_Z) + 4;
        const xs = cx - 2.5 + rnd(i + 5) * 5, ys = yb + 0.6 + rnd(i + 7) * 1.0;
        let x = lerpN(x0, xs, fall), y = lerpN(y0, ys, fall) + Math.sin(fall * Math.PI) * 2, z = DAM_Z + (rnd(i + 9) - 0.5) * 6;
        if (buka > 0) { z += buka * (12 + rnd(i) * 30); y = lerpN(y, yb + 0.9, buka); x += Math.sin(f * 0.1 + i) * 0.2; }
        const s = 0.25 + rnd(i + 11) * 0.5;
        return <mesh key={i} position={[x, y, z]} scale={s} rotation={[f * 0.02 * buka + i, i, 0]}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={i % 3 ? tanah : "#8c8a82"} roughness={1} flatShading /></mesh>;
      })}
      {/* garis retak gelap saat mulai jebol */}
      {retak > 0 && buka < 1 && <mesh position={[cx, yb + 1.0 * k, DAM_Z + 1.2]} scale={[0.12 + buka * 2, 1.5 * retak, 0.1]}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="#2a1c10" /></mesh>}
    </group>
  );
};
