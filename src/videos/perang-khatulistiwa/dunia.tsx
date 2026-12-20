/* ================================================================== */
/* Dunia "Perang Khatulistiwa" — set prosedural bergaya (bevel, tekstur */
/* lukis, kabut atmosfer).                                              */
/*  Luar   : Laut, AwanLapis, HujanKamera, Pantai, Tebing+hanggar,       */
/*           Sawah, KotaJakarta, ArenaKapal, RetakanArunika, KotaJauh    */
/*  Komando: RuangKomando (layar peta, konsol, proyektor hologram)       */
/*  Dasar  : DasarLaut (kuil + mata raksasa)                             */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { Pohon } from "../../kits/kampung-modern/alam";
import { usePbrTextures } from "../../style/retroMat";
import { Glow } from "./kendaraan";
import { G, TEROWONG, TEBING, JKT, KAPAL_C, KRAK, LAYAR_Z, HALE_AT } from "./kamera";

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const kanvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const el = document.createElement("canvas"); el.width = w; el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
const noda = (c: CanvasRenderingContext2D, W: number, H: number, n: number, cols: string[], r0: number, r1: number, seed: number, a = 0.3) => {
  for (let i = 0; i < n; i++) { c.globalAlpha = a * (0.4 + rnd(seed + i) * 0.6); c.fillStyle = cols[i % cols.length]; c.beginPath(); c.ellipse(rnd(seed + i * 3) * W, rnd(seed + i * 7) * H, r0 + rnd(i + seed * 5) * (r1 - r0), (r0 + rnd(i + seed * 9) * (r1 - r0)) * 0.6, rnd(i) * 3, 0, 7); c.fill(); }
  c.globalAlpha = 1;
};

/* ================================================================== LAUT (mengikuti kamera, tekstur terkunci dunia) */
const ombakNormal = () => kanvas(512, 512, (c) => {
  // peta normal ombak: gradien sinus berlapis dikodekan ke RGB
  const img = c.createImageData(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const u = (x / 512) * Math.PI * 2, v = (y / 512) * Math.PI * 2;
    const dx = Math.cos(u * 3 + v) * 0.5 + Math.cos(u * 7 - v * 2) * 0.3 + Math.cos(u * 13 + v * 5) * 0.2;
    const dy = Math.cos(v * 4 + u * 2) * 0.5 + Math.cos(v * 9 - u) * 0.3 + Math.cos(v * 15 + u * 4) * 0.2;
    const i = (y * 512 + x) * 4;
    img.data[i] = 128 + dx * 60; img.data[i + 1] = 128 + dy * 60; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}, [1, 1]);
export const Laut: React.FC<{ cam: Vec3; f: number; warna?: string; kasar?: number; kilap?: number; y?: number }> = ({ cam, f, warna = "#1d4c6c", kasar = 0.7, kilap = 0.16, y = 0 }) => {
  const mat = useMemo(() => {
    const n = ombakNormal(); n.colorSpace = THREE.NoColorSpace;
    return new THREE.MeshStandardMaterial({ color: warna, roughness: kilap, metalness: 0.12, normalMap: n, normalScale: new THREE.Vector2(kasar, kasar) });
  }, [warna, kasar, kilap]);
  const S = 14000, P = 46;
  mat.normalMap!.repeat.set(S / P, S / P);
  mat.normalMap!.offset.set(cam[0] / P + f * 0.0016, -cam[2] / P + f * 0.0011);
  return <mesh material={mat} position={[cam[0], y, cam[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[S, S]} /></mesh>;
};

/* ================================================================== AWAN: lapisan bawah (dek) + gumpal badai, sel 260 m mengikuti kamera */
const SEL = 260;
export const AwanLapis: React.FC<{ cam: Vec3; f: number; badai?: number; radius?: number; gelap?: number; jarang?: number }> = ({ cam, f, badai = 0, radius = 2200, gelap = 0, jarang = 0.28 }) => {
  const N = Math.ceil(radius / SEL);
  const MAX = (2 * N + 1) ** 2 * 5;
  const { dek, ribut } = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 20, 12);
    const dek = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: new THREE.Color("#ffe8d0"), emissiveIntensity: 0.2 }), MAX);
    const ribut = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#6c7282", roughness: 1, transparent: true, opacity: 0.82, depthWrite: false, emissive: new THREE.Color("#2a2e3a"), emissiveIntensity: 0.4 }), MAX);
    dek.frustumCulled = false; ribut.frustumCulled = false;
    return { dek, ribut };
  }, [MAX]);
  const o = new THREE.Object3D();
  const ci = Math.round(cam[0] / SEL), cj = Math.round(cam[2] / SEL);
  let a = 0, b = 0;
  for (let i = ci - N; i <= ci + N; i++) for (let j = cj - N; j <= cj + N; j++) {
    const h = (i * 73856093) ^ (j * 19349663);
    for (let k = 0; k < 3; k++) {
      const s = h * 0.001 + k * 17.3;
      if (rnd(s) < jarang) continue;
      const x = (i + rnd(s + 1) - 0.5) * SEL + f * 0.06, z = (j + rnd(s + 2) - 0.5) * SEL;
      if (Math.hypot(x - cam[0], z - cam[2]) > radius) continue;
      const r = 30 + rnd(s + 3) * 46;
      o.position.set(x, 276 + rnd(s + 4) * 30, z); o.scale.set(r * 1.5, r * 0.42, r); o.rotation.set(0, rnd(s + 5) * 3, 0); o.updateMatrix();
      dek.setMatrixAt(a++, o.matrix);
    }
    if (badai > 0.01) for (let k = 0; k < 2; k++) {
      const s = h * 0.0013 + k * 29.1 + 500;
      if (rnd(s) < 0.45) continue;
      const x = (i + rnd(s + 1) - 0.5) * SEL, z = (j + rnd(s + 2) - 0.5) * SEL, y = 380 + rnd(s + 4) * 220;
      const r = (40 + rnd(s + 3) * 60) * badai;
      // jangan pernah tepat di lintasan formasi (x≈0) dekat kamera — kecuali awan besar yang disengaja
      if (Math.abs(x) < 90 && Math.abs(y - 480) < 60) continue;
      o.position.set(x, y, z); o.scale.set(r * 1.3, r * 0.7, r); o.rotation.set(0, rnd(s + 5) * 3, 0); o.updateMatrix();
      ribut.setMatrixAt(b++, o.matrix);
    }
  }
  dek.count = a; ribut.count = b;
  dek.instanceMatrix.needsUpdate = true; ribut.instanceMatrix.needsUpdate = true;
  (dek.material as THREE.MeshStandardMaterial).color.set(new THREE.Color("#ffffff").lerp(new THREE.Color("#5a6070"), Math.max(badai * 0.8, gelap)));
  (dek.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 * (1 - Math.max(badai, gelap) * 0.7);
  return <><primitive object={dek} />{b > 0 && <primitive object={ribut} />}</>;
};
/** awan besar tempat Arga bersembunyi (mengikuti jangkar) */
export const AwanBesar: React.FC<{ at: Vec3; r: number }> = ({ at, r }) => (
  <group position={at}>
    {[[0, 0, 0, 1], [0.7, 0.2, -0.3, 0.7], [-0.6, 0.1, 0.4, 0.75], [0.1, 0.55, 0.2, 0.6], [-0.2, -0.35, -0.5, 0.7]].map(([x, y, z, s], i) => (
      <mesh key={i} position={[x * r, y * r, z * r]} scale={[r * s * 1.2, r * s * 0.8, r * s]}><icosahedronGeometry args={[1, 3]} /><meshStandardMaterial color="#565c6c" roughness={1} transparent opacity={0.9} depthWrite={false} emissive="#1c2030" /></mesh>
    ))}
  </group>
);

/* ================================================================== HUJAN di sekitar kamera */
export const HujanKamera: React.FC<{ cam: Vec3; f: number; n?: number; miring?: number; panjang?: number; kotak?: number; kuat?: number }> = ({ cam, f, n = 1400, miring = 0.2, panjang = 1.4, kotak = 26, kuat = 1 }) => {
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 1, 0.025), new THREE.MeshBasicMaterial({ color: "#c8d4e6", transparent: true, opacity: 0.45, depthWrite: false }), n);
    m.frustumCulled = false; return m;
  }, [n]);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const t = (rnd(i) + f * (0.09 + rnd(i + 5) * 0.03)) % 1;
    const x = cam[0] + (rnd(i + 1) - 0.5) * kotak * 2, z = cam[2] + (rnd(i + 2) - 0.5) * kotak * 2;
    o.position.set(x - miring * t * kotak, cam[1] + kotak * 0.6 - t * kotak * 1.4, z); o.rotation.set(0, 0, miring * 0.8); o.scale.set(1, panjang, 1); o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  (im.material as THREE.MeshBasicMaterial).opacity = 0.45 * kuat;
  return <primitive object={im} />;
};

/* ================================================================== PANTAI (hook) */
export const Pantai: React.FC<{ f: number; bayang: { x: number; z: number; r: number }[] }> = ({ f, bayang }) => {
  const PS = usePbrTextures("textures/pbr/pasir_pantai", { repeat: [600, 32], hasAo: false });
  const PB = usePbrTextures("textures/pbr/pasir_basah", { repeat: [500, 4], hasAo: false });
  [PS.map, PS.normalMap, PB.map, PB.normalMap].forEach((t) => { if (t && t.anisotropy < 16) { t.anisotropy = 16; t.needsUpdate = true; } });
  const R = useMemo(() => ({
    variasi: kanvas(1024, 256, (c) => { c.clearRect(0, 0, 1024, 256); noda(c, 1024, 256, 90, ["#8a6a44", "#fff0c8", "#a8845a", "#e8cc98"], 20, 70, 21, 0.35); }, [4, 1]),
    tepiBasah: kanvas(16, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#fff"); g.addColorStop(0.5, "#fff"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 16, 256); }),
    pasir: kanvas(512, 512, (c) => { c.fillStyle = "#dcc092"; c.fillRect(0, 0, 512, 512); noda(c, 512, 512, 260, ["#c8a878", "#ecd6aa", "#b89868"], 4, 22, 3, 0.3); for (let i = 0; i < 40; i++) { c.strokeStyle = "rgba(150,120,80,0.25)"; c.lineWidth = 2; c.beginPath(); const y = rnd(i) * 512; c.moveTo(0, y); c.bezierCurveTo(160, y + 12, 340, y - 12, 512, y + 4); c.stroke(); } }, [40, 20]),
    rumput: kanvas(256, 256, (c) => { c.fillStyle = "#5f8f3e"; c.fillRect(0, 0, 256, 256); noda(c, 256, 256, 160, ["#4c7a30", "#78a84a", "#3e6a2a"], 6, 26, 7, 0.4); }, [300, 300]),
    daratan: kanvas(2048, 1024, (c) => {
      // petak sawah tak beraturan (hijau muda, hijau tua, kuning panen, air tergenang)
      const warna = ["#6fa848", "#5a9438", "#8fbc4e", "#b8c25a", "#4c8236", "#7aa050", "#6a9a8a"];
      c.fillStyle = "#5a8c3c"; c.fillRect(0, 0, 2048, 1024);
      for (let gy = 0; gy < 1024; gy += 22) for (let gx = 0; gx < 2048; gx += 30) {
        const j = rnd(gx * 7 + gy * 13);
        c.fillStyle = warna[Math.floor(j * warna.length)];
        c.beginPath(); c.moveTo(gx + rnd(gx + gy) * 4, gy); c.lineTo(gx + 30, gy + rnd(gy * 3 + gx) * 4); c.lineTo(gx + 30 - rnd(gx * 5) * 4, gy + 22); c.lineTo(gx, gy + 22 - rnd(gy + 9) * 3); c.closePath(); c.fill();
        c.strokeStyle = "rgba(60,80,40,0.55)"; c.lineWidth = 1.2; c.stroke();
      }
      // hutan & kebun (gumpalan hijau tua)
      noda(c, 2048, 1024, 160, ["#2e5a26", "#3a6a2c", "#24481e"], 14, 60, 31, 0.85);
      // sungai berkelok
      c.strokeStyle = "#4a8aa8"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(1300, 0);
      for (let y = 0; y <= 1024; y += 32) c.lineTo(1300 + 140 * Math.sin(y * 0.012) + 40 * Math.sin(y * 0.05), y); c.stroke();
      c.strokeStyle = "rgba(200,230,240,0.5)"; c.lineWidth = 2; c.stroke();
      // jalan desa
      c.strokeStyle = "#c8b48a"; c.lineWidth = 4;
      for (let k = 0; k < 7; k++) { c.beginPath(); const x0 = rnd(k * 9) * 2048; c.moveTo(x0, 0); for (let y = 0; y <= 1024; y += 64) c.lineTo(x0 + 160 * Math.sin(y * 0.006 + k) + (rnd(k + y) - 0.5) * 20, y); c.stroke(); }
      c.beginPath(); c.moveTo(0, 60); for (let x = 0; x <= 2048; x += 64) c.lineTo(x, 60 + 20 * Math.sin(x * 0.01)); c.stroke();
      // desa: atap genteng oranye/merah & putih bergerombol
      for (let k = 0; k < 46; k++) {
        const cx = rnd(k * 3.7) * 2048, cy = rnd(k * 5.1 + 2) * 1024;
        for (let h = 0; h < 40; h++) { const a = rnd(k * 50 + h) * 6.28, r = rnd(k * 70 + h) * 46; c.fillStyle = ["#c8502e", "#d86a3a", "#e8e0d0", "#a84028", "#5a6a7a"][h % 5]; c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 5, 4); }
      }
    }),
    bayang: new THREE.MeshBasicMaterial({ color: "#1a1410", transparent: true, opacity: 0.35, depthWrite: false }),
    busa: new THREE.MeshBasicMaterial({ color: "#f4f6f2", transparent: true, opacity: 0.8 }),
  }), []);
  return (
    <group>
      {/* pasir miring dari air ke daratan: PBR riak pasir (CC0) + variasi besar + pasir basah dekat air */}
      <mesh position={[0, 0.25, 30]} rotation={[-Math.PI / 2 - 0.008, 0, 0]} receiveShadow><planeGeometry args={[1600, 84]} /><meshStandardMaterial key={PS.map ? "pbr" : "kosong"} map={PS.map} normalMap={PS.normalMap} normalScale={new THREE.Vector2(1.5, 1.5)} roughness={0.97} color="#d2b086" /></mesh>
      <mesh position={[0, 0.27, 30]} rotation={[-Math.PI / 2 - 0.008, 0, 0]}><planeGeometry args={[1600, 84]} /><meshBasicMaterial map={R.variasi} transparent opacity={0.4} depthWrite={false} /></mesh>
      <mesh position={[0, -0.022, -4.5]} rotation={[-Math.PI / 2 - 0.008, 0, 0]} receiveShadow><planeGeometry args={[1600, 15]} /><meshStandardMaterial key={PB.map ? "pbr" : "kosong"} map={PB.map} normalMap={PB.normalMap} roughnessMap={PB.roughnessMap} roughness={0.75} color="#d8c0a0" transparent alphaMap={R.tepiBasah} depthWrite={false} /></mesh>
      <HiasPantai f={f} />
      <mesh position={[0, 0.6, 3000]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[9000, 5880]} /><meshStandardMaterial map={R.rumput} roughness={0.95} /></mesh>
      <mesh position={[0, 0.7, 1060]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[4000, 2000]} /><meshStandardMaterial map={R.daratan} roughness={0.9} /></mesh>
      <DesaJauh />
      {/* buih ombak yang maju-mundur */}
      {[0, 1, 2].map((k) => <mesh key={k} material={R.busa} position={[0, 0.08 + k * 0.01, -11.5 + 2.5 * Math.sin(f * 0.05 + k * 2) - k * 3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1600, 0.5 + k * 0.3]} /></mesh>)}
      {/* bayangan armada menyapu pasir */}
      {bayang.map((b, i) => <mesh key={i} material={R.bayang} position={[b.x, 0.32, b.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[b.r, b.r * 1.3, 1]}><circleGeometry args={[1, 3]} /></mesh>)}
      {/* pohon kelapa di garis pantai */}
      {[[-14, 26, 0.3], [9, 22, 2.1], [21, 34, 4.2], [-30, 40, 1.4], [36, 46, 5.4], [-6, 54, 3.3]].map(([x, z, r], i) => <Pohon key={i} jenis="kelapa" position={[x, 0.4, z]} rotY={r} f={f} />)}
      {/* perahu nelayan & batu */}
      <group position={[-9, 0.3, -2]} rotation={[0, 0.5, 0.06]}>
        <mesh castShadow><boxGeometry args={[1.1, 0.5, 5.2]} /><meshStandardMaterial color="#2a6ab0" roughness={0.6} /></mesh>
        <mesh position={[0, 0.27, 0]}><boxGeometry args={[1.12, 0.06, 5.22]} /><meshStandardMaterial color="#f0e6d0" /></mesh>
        <mesh position={[0, 0.3, 2.3]} rotation={[0.5, 0, 0]}><boxGeometry args={[0.9, 0.3, 1.2]} /><meshStandardMaterial color="#d84030" /></mesh>
      </group>
      {[[6, 0.3, 4, 0.8], [7.2, 0.3, 4.8, 0.5], [-4, 0.3, 9, 0.6]].map(([x, y, z, s], i) => <mesh key={`b${i}`} position={[x, y, z]} scale={[s * 1.3, s * 0.7, s]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#6a645a" roughness={0.9} flatShading /></mesh>)}
    </group>
  );
};

/* rumah & pohon 3D bergerombol di daratan (terlihat dari udara di shot 5) */
const DesaJauh: React.FC = () => {
  const M = useMemo(() => {
    const rumah: [number, number, number][] = [], pohon: [number, number, number][] = [];
    for (let k = 0; k < 40; k++) {
      const cx = (rnd(k * 2.3 + 4) - 0.5) * 3000, cz = 120 + rnd(k * 4.9 + 1) * 1700;
      for (let h = 0; h < 14; h++) { const a = rnd(k * 31 + h) * 6.28, r = 8 + rnd(k * 17 + h) * 60; rumah.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, rnd(k + h * 3) * 3]); }
      for (let h = 0; h < 22; h++) { const a = rnd(k * 41 + h) * 6.28, r = 20 + rnd(k * 19 + h) * 110; pohon.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.7 + rnd(k * 3 + h) * 0.7]); }
    }
    const o = new THREE.Object3D();
    const badan = new THREE.InstancedMesh(new THREE.BoxGeometry(8, 4, 7), new THREE.MeshStandardMaterial({ color: "#efe6d6", roughness: 0.8 }), rumah.length);
    const atap = new THREE.InstancedMesh(new THREE.ConeGeometry(6.4, 3.4, 4), new THREE.MeshStandardMaterial({ color: "#c8502e", roughness: 0.7 }), rumah.length);
    rumah.forEach(([x, z, r], i) => {
      o.position.set(x, 2.6, z); o.rotation.set(0, r, 0); o.scale.set(1, 1, 1); o.updateMatrix(); badan.setMatrixAt(i, o.matrix);
      o.position.set(x, 6.3, z); o.rotation.set(0, r + Math.PI / 4, 0); o.scale.set(1, 1, 0.85); o.updateMatrix(); atap.setMatrixAt(i, o.matrix);
    });
    const daun = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(6, 0), new THREE.MeshStandardMaterial({ color: "#2e5a26", roughness: 0.9, flatShading: true }), pohon.length);
    pohon.forEach(([x, z, s], i) => { o.position.set(x, 6 * s, z); o.rotation.set(0, s * 5, 0); o.scale.set(s, s * 1.1, s); o.updateMatrix(); daun.setMatrixAt(i, o.matrix); });
    [badan, atap, daun].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    return { badan, atap, daun };
  }, []);
  return <group><primitive object={M.badan} /><primitive object={M.atap} /><primitive object={M.daun} /></group>;
};

/* hiasan pantai: kerang, bintang laut, kayu hanyut, rumput laut, jejak kaki, batu karang, kelapa jatuh, jaring & pelampung */
const HiasPantai: React.FC<{ f: number }> = ({ f }) => {
  const M = useMemo(() => {
    const bintang = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.045 : 0.11; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) bintang.lineTo(x, y); else bintang.moveTo(x, y); }
    return {
      bintangG: new THREE.ExtrudeGeometry(bintang, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }),
      kerang: new THREE.MeshStandardMaterial({ color: "#f6e8dc", roughness: 0.45 }),
      kerangPink: new THREE.MeshStandardMaterial({ color: "#f0b8a8", roughness: 0.45 }),
      bintangM: new THREE.MeshStandardMaterial({ color: "#e8703a", roughness: 0.7 }),
      kayu: new THREE.MeshStandardMaterial({ color: "#9a8268", roughness: 0.95 }),
      laut: new THREE.MeshStandardMaterial({ color: "#2e4a26", roughness: 0.4 }),
      jejak: new THREE.MeshBasicMaterial({ color: "#7a5a38", transparent: true, opacity: 0.35, depthWrite: false }),
      batu: new THREE.MeshStandardMaterial({ color: "#5a564e", roughness: 0.55, flatShading: true }),
      lumut: new THREE.MeshStandardMaterial({ color: "#4a6a30", roughness: 0.9, flatShading: true }),
      kelapa: new THREE.MeshStandardMaterial({ color: "#6a4a26", roughness: 0.8 }),
      pelampung: new THREE.MeshStandardMaterial({ color: "#e84a2a", roughness: 0.5 }),
      jaring: new THREE.MeshStandardMaterial({ color: "#3a6a8a", roughness: 0.9, transparent: true, opacity: 0.75 }),
      genangan: new THREE.MeshStandardMaterial({ color: "#3a5878", roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.8 }),
      rumput: new THREE.MeshStandardMaterial({ color: "#7a9a48", roughness: 0.9, side: THREE.DoubleSide }),
    };
  }, []);
  const it = (n: number, seed: number, x0: number, x1: number, z0: number, z1: number) => Array.from({ length: n }, (_, i) => ({ x: x0 + rnd(i * 3.7 + seed) * (x1 - x0), z: z0 + rnd(i * 5.3 + seed + 1) * (z1 - z0), r: rnd(i + seed * 2) * 6.28, s: 0.7 + rnd(i * 1.9 + seed) * 0.6 }));
  const yP = (z: number) => 0.25 + (z - 30) * 0.008 + 0.01;
  return (
    <group>
      {it(70, 1, -14, 14, -9, 10).map((k, i) => <mesh key={`k${i}`} material={i % 3 ? M.kerang : M.kerangPink} position={[k.x, yP(k.z) + 0.01, k.z]} rotation={[-0.2, k.r, 0]} scale={[0.05 * k.s, 0.025 * k.s, 0.06 * k.s]} castShadow><sphereGeometry args={[1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>)}
      {it(9, 7, -10, 10, -9, 4).map((k, i) => <mesh key={`bl${i}`} geometry={M.bintangG} material={M.bintangM} position={[k.x, yP(k.z) + 0.01, k.z]} rotation={[-Math.PI / 2, 0, k.r]} scale={k.s * 1.3} castShadow />)}
      {it(6, 11, -24, 24, -8, 14).map((k, i) => <group key={`kh${i}`} position={[k.x, yP(k.z) + 0.06, k.z]} rotation={[0, k.r, 0.06]}>
        <mesh material={M.kayu} rotation={[0, 0, Math.PI / 2]} scale={k.s} castShadow><cylinderGeometry args={[0.07, 0.11, 2.2, 7]} /></mesh>
        <mesh material={M.kayu} position={[0.5 * k.s, 0.04, 0.25]} rotation={[0, 0.7, Math.PI / 2]} scale={k.s} castShadow><cylinderGeometry args={[0.03, 0.05, 0.8, 6]} /></mesh>
      </group>)}
      {it(26, 17, -30, 30, -10.5, -3).map((k, i) => <mesh key={`rl${i}`} material={M.laut} position={[k.x, yP(k.z) + 0.005, k.z]} rotation={[-Math.PI / 2, 0, k.r]} scale={[0.5 * k.s, 0.18 * k.s, 1]}><circleGeometry args={[1, 7]} /></mesh>)}
      {/* jejak kaki anak dari arah darat */}
      {Array.from({ length: 22 }, (_, i) => <mesh key={`j${i}`} material={M.jejak} position={[(i % 2 ? 0.14 : -0.14) + Math.sin(i * 0.4) * 0.5, yP(1 + i * 0.62), 1.2 + i * 0.62]} rotation={[-Math.PI / 2, 0, 0.2 * Math.sin(i * 0.4)]} scale={[0.07, 0.13, 1]}><circleGeometry args={[1, 10]} /></mesh>)}
      {/* genangan air yang memantulkan langit */}
      {it(7, 23, -22, 22, -8, -2).map((k, i) => <mesh key={`g${i}`} material={M.genangan} position={[k.x, yP(k.z) + 0.004, k.z]} rotation={[-Math.PI / 2, 0, k.r]} scale={[1.4 * k.s, 0.6 * k.s, 1]}><circleGeometry args={[1, 18]} /></mesh>)}
      {/* batu karang berlumut */}
      {[[11, -4, 1.2], [12.6, -5, 0.8], [10.2, -2.6, 0.5], [-13, -6, 1.5], [-11.4, -7, 0.9], [-24, 3, 2.2], [26, 6, 1.8]].map(([x, z, s], i) => <group key={`bt${i}`} position={[x, yP(z), z]} rotation={[0, i, 0]}>
        <mesh material={M.batu} scale={[s * 1.3, s * 0.65, s]} castShadow receiveShadow><dodecahedronGeometry args={[1, 1]} /></mesh>
        <mesh material={M.lumut} position={[0, s * 0.42, 0]} scale={[s * 1.0, s * 0.25, s * 0.8]}><dodecahedronGeometry args={[1, 1]} /></mesh>
      </group>)}
      {/* kelapa jatuh */}
      {it(8, 31, -16, 16, 6, 20).map((k, i) => <mesh key={`kl${i}`} material={M.kelapa} position={[k.x, yP(k.z) + 0.14, k.z]} scale={[0.16, 0.14, 0.18]} castShadow><sphereGeometry args={[1, 10, 8]} /></mesh>)}
      {/* jaring nelayan & pelampung di dekat perahu */}
      <mesh material={M.jaring} position={[-6.5, yP(1) + 0.03, 1]} rotation={[-Math.PI / 2, 0, 0.4]}><planeGeometry args={[2.6, 1.4, 6, 3]} /></mesh>
      {[[-5.6, 0.6], [-7.2, 1.6], [-6.2, 2.2]].map(([x, z], i) => <mesh key={`p${i}`} material={M.pelampung} position={[x, yP(z) + 0.12, z]} castShadow><sphereGeometry args={[0.13, 12, 10]} /></mesh>)}
      {/* rumput pantai di batas pasir kering */}
      {it(80, 41, -40, 40, 10, 30).map((k, i) => <group key={`r${i}`} position={[k.x, yP(k.z), k.z]} rotation={[0, k.r, 0]}>
        {[0, 1, 2, 3].map((b) => <mesh key={b} material={M.rumput} position={[0, 0.18 * k.s, 0]} rotation={[0.35 * Math.sin(b * 1.7) + 0.05 * Math.sin(f * 0.08 + i + b), b * 0.8, 0.3 * Math.cos(b * 2.1)]} scale={k.s}><planeGeometry args={[0.04, 0.4]} /></mesh>)}
      </group>)}
    </group>
  );
};

/* ================================================================== TEBING HANGGAR + air terjun + gunung + sawah */
const batuTex = () => kanvas(512, 512, (c) => {
  c.fillStyle = "#6c665c"; c.fillRect(0, 0, 512, 512);
  noda(c, 512, 512, 300, ["#5a554c", "#857e70", "#4a463e", "#6f7a5a"], 6, 40, 11, 0.4);
  c.strokeStyle = "rgba(40,36,30,0.5)"; c.lineWidth = 3;
  for (let i = 0; i < 16; i++) { const y = i * 32 + rnd(i) * 10; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + (rnd(i * 50 + x) - 0.5) * 12); c.stroke(); }
  for (let i = 0; i < 30; i++) { c.strokeStyle = "rgba(30,28,24,0.4)"; c.lineWidth = 2; const x = rnd(i + 99) * 512; c.beginPath(); c.moveTo(x, rnd(i) * 512); c.lineTo(x + (rnd(i + 1) - 0.5) * 30, rnd(i + 2) * 512); c.stroke(); }
  noda(c, 512, 512, 60, ["#4f7a3a", "#3e6a30"], 8, 30, 41, 0.55); // lumut
}, [1, 1]);
export const Gunung: React.FC<{ at: Vec3; r: number; h: number; seed: number }> = ({ at, r, h, seed }) => {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(r, h, 64, 24, true);
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    const col: number[] = [];
    const hutan = new THREE.Color("#3f6e38"), batu = new THREE.Color("#7a7c78"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x), t = (y + h / 2) / h;
      const k = 1 + 0.16 * Math.sin(a * 5 + seed) + 0.1 * Math.sin(a * 13 + seed * 2) * (1 - t) + 0.08 * Math.sin(y * 0.05 + a * 3);
      p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y + Math.sin(a * 7 + seed) * h * 0.03 * (1 - t));
      c.copy(hutan).lerp(batu, smooth((t - 0.55) / 0.35)).offsetHSL(0, 0, (rnd(i + seed) - 0.5) * 0.06);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.translate(0, h / 2, 0); g.computeVertexNormals();
    return g;
  }, [r, h, seed]);
  return <mesh geometry={geo} position={at} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={0.95} flatShading /></mesh>;
};
const airTex = () => kanvas(128, 512, (c) => {
  c.clearRect(0, 0, 128, 512);
  for (let i = 0; i < 90; i++) { const x = rnd(i) * 128, w = 1 + rnd(i + 3) * 4; const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(rnd(i + 5) * 0.6 + 0.2, `rgba(235,245,255,${0.4 + rnd(i + 7) * 0.5})`); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(x, 0, w, 512); }
}, [3, 1]);
export const Tebing: React.FC<{ f: number; buka: number; tembus: number }> = ({ f, buka, tembus }) => {
  const R = useMemo(() => {
    const t = batuTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const air = airTex();
    return {
      batu: new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }),
      batuPintu: new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, color: "#d8d2c8" }),
      lantai: new THREE.MeshStandardMaterial({ color: "#1a1f28", roughness: 0.12, metalness: 0.55 }),
      dinding: new THREE.MeshStandardMaterial({ color: "#2c323c", roughness: 0.7, metalness: 0.2, side: THREE.BackSide }),
      air: new THREE.MeshBasicMaterial({ map: air, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
      kolam: new THREE.MeshStandardMaterial({ color: "#2a6a7a", roughness: 0.08, metalness: 0.2 }),
      lampu: new THREE.MeshBasicMaterial({ color: new THREE.Color("#e8f4ff").multiplyScalar(2.2), toneMapped: false }),
      kuning: new THREE.MeshBasicMaterial({ color: "#e8b830" }),
      hutan: new THREE.MeshStandardMaterial({ color: "#3e6e34", roughness: 0.9, flatShading: true }),
    };
  }, []);
  const { lebar, tinggi, dalam } = TEROWONG;
  const tex = R.air.map!; tex.offset.y = (f * 0.045) % 1;
  const W = TEBING.lebar, H = TEBING.tinggi, D = TEBING.dalam;
  const sisi = (W - lebar) / 2;
  const geser = buka * (lebar / 2 + 2);
  return (
    <group>
      {/* blok tebing (kiri, kanan, atap terowong) */}
      <mesh material={R.batu} position={[-(lebar / 2 + sisi / 2), H / 2, G + D / 2]} castShadow receiveShadow><boxGeometry args={[sisi, H, D]} /></mesh>
      <mesh material={R.batu} position={[lebar / 2 + sisi / 2, H / 2, G + D / 2]} castShadow receiveShadow><boxGeometry args={[sisi, H, D]} /></mesh>
      <mesh material={R.batu} position={[0, (H + tinggi) / 2, G + D / 2]} castShadow receiveShadow><boxGeometry args={[lebar, H - tinggi, D]} /></mesh>
      {/* bongkah & hutan di puncak tebing (memecah bentuk kotak) */}
      {Array.from({ length: 26 }, (_, i) => {
        const x = (rnd(i) - 0.5) * W, z = G + 4 + rnd(i + 3) * 40, s = 8 + rnd(i + 5) * 14;
        return <mesh key={i} material={i % 3 ? R.batu : R.hutan} position={[x, H - 2 + rnd(i + 7) * 4, z]} scale={[s * 1.3, s * 0.6, s]} castShadow><icosahedronGeometry args={[1, 1]} /></mesh>;
      })}
      {Array.from({ length: 10 }, (_, i) => <mesh key={`m${i}`} material={R.batu} position={[(i - 4.5) * 34 + rnd(i) * 10, 8 + rnd(i + 2) * 30, G - 3 - rnd(i + 4) * 6]} scale={[12, 18 + rnd(i) * 20, 6]} castShadow><icosahedronGeometry args={[1, 1]} /></mesh>).filter((_, i) => Math.abs((i - 4.5) * 34) > lebar / 2 + 8)}
      {/* gunung di belakang */}
      <Gunung at={[0, 0, G + 480]} r={460} h={380} seed={1} />
      <Gunung at={[-560, 0, G + 360]} r={300} h={250} seed={2} />
      <Gunung at={[600, 0, G + 420]} r={340} h={280} seed={3} />
      <Gunung at={[-1100, 0, G + 700]} r={420} h={300} seed={4} />
      <Gunung at={[1150, 0, G + 760]} r={460} h={330} seed={5} />
      {/* interior terowong */}
      <mesh material={R.dinding} position={[0, tinggi / 2, G + dalam / 2]}><boxGeometry args={[lebar - 0.2, tinggi - 0.2, dalam]} /></mesh>
      <mesh material={R.lantai} position={[0, 0.05, G + dalam / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[lebar - 0.4, dalam]} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <mesh key={`l${i}`} material={R.lampu} position={[0, tinggi - 0.6, G + 6 + i * 12]}><boxGeometry args={[lebar * 0.6, 0.3, 1.2]} /></mesh>)}
      {Array.from({ length: 20 }, (_, i) => <mesh key={`k${i}`} material={R.kuning} position={[(i % 2 ? 1 : -1) * 8, 0.07, G + 4 + Math.floor(i / 2) * 14]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.4, 6]} /></mesh>)}
      {Array.from({ length: 8 }, (_, i) => <Glow key={`g${i}`} position={[(i % 2 ? 1 : -1) * (lebar / 2 - 1), 3, G + 10 + i * 16]} size={5} color="#58b8ff" opacity={0.6} />)}
      {/* pintu batu bergeser */}
      <mesh material={R.batuPintu} position={[-lebar / 4 - geser, tinggi / 2, G - 2.5]} castShadow><boxGeometry args={[lebar / 2 + 0.4, tinggi + 0.4, 5]} /></mesh>
      <mesh material={R.batuPintu} position={[lebar / 4 + geser, tinggi / 2, G - 2.5]} castShadow><boxGeometry args={[lebar / 2 + 0.4, tinggi + 0.4, 5]} /></mesh>
      {buka > 0.01 && buka < 0.9 && <Glow position={[0, tinggi / 2, G - 6]} size={30 * buka + 8} color="#9ad8ff" opacity={0.7} />}
      {/* air terjun di depan pintu + kolam + kabut */}
      <mesh material={R.air} position={[0, H / 2 - 1, G - 8]}><planeGeometry args={[lebar * 0.9, H + 2]} /></mesh>
      <mesh material={R.kolam} position={[0, 0.5, G - 40]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.4, 1, 1]}><circleGeometry args={[34, 40]} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <Glow key={`kb${i}`} position={[(i - 4) * 7, 4 + (i % 3) * 3, G - 12 - (i % 2) * 6]} size={26 + 6 * Math.sin(f * 0.05 + i)} color="#e8f4f8" opacity={0.35} />)}
      {/* cipratan saat Garuda-X menembus air terjun */}
      {tembus > 0 && tembus < 1.2 && Array.from({ length: 26 }, (_, i) => {
        const a = rnd(i) * Math.PI * 2, d = 6 + tembus * (14 + rnd(i + 3) * 26);
        return <mesh key={`c${i}`} position={[Math.cos(a) * d * 0.8, 6 + Math.sin(a) * d * 0.4 + tembus * 10 - tembus * tembus * 14, G - 10 - tembus * (20 + rnd(i) * 30)]} scale={(1 - tembus * 0.6) * (1 + rnd(i + 1) * 2)}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#f0f8ff" transparent opacity={clamp01(1.2 - tembus)} roughness={0.2} /></mesh>;
      })}
    </group>
  );
};
export const Sawah: React.FC<{ f: number }> = ({ f }) => {
  const tex = useMemo(() => kanvas(1024, 1024, (c) => {
    // petak tak beraturan: baris berketinggian acak, tiap baris dibagi lebar acak
    c.fillStyle = "#8a7a4a"; c.fillRect(0, 0, 1024, 1024);
    let y = 0, r = 0;
    while (y < 1024) {
      const h = Math.min(1024 - y, 40 + rnd(r * 7.1) * 90);
      let x = 0, k = 0;
      while (x < 1024) {
        const w = Math.min(1024 - x, 50 + rnd(r * 13.3 + k * 3.7) * 160);
        const s = r * 31 + k;
        const air = rnd(s + 0.5) < 0.16;
        c.fillStyle = air ? ["#86b2c0", "#9cc2cc"][k % 2] : ["#6faa3c", "#7cb846", "#5e9a34", "#88c052", "#a8c060", "#4f8c30"][Math.floor(rnd(s + 0.9) * 6)];
        c.fillRect(x + 2, y + 2, w - 4, h - 4);
        if (!air) { c.strokeStyle = "rgba(40,80,20,0.28)"; c.lineWidth = 1.2; for (let q = y + 6; q < y + h - 4; q += 5) { c.beginPath(); c.moveTo(x + 4, q); c.lineTo(x + w - 4, q + (rnd(s + q) - 0.5) * 2); c.stroke(); } }
        else { c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(x + 6, y + 6, w * 0.4, 3); }
        x += w; k++;
      }
      y += h; r++;
    }
    noda(c, 1024, 1024, 160, ["#4c7a30", "#9ab858", "#6a5a34"], 10, 50, 77, 0.12);
  }, [5, 5]), []);
  return (
    <group>
      <mesh position={[0, 0.7, G - 640]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[1400, 1160]} /><meshStandardMaterial map={tex} roughness={0.75} /></mesh>
      {Array.from({ length: 34 }, (_, i) => <Pohon key={i} jenis={i % 3 ? "kelapa" : "pisang"} position={[(rnd(i) - 0.5) * 900, 0.7, G - 80 - rnd(i + 9) * 1050]} rotY={rnd(i + 4) * 6} scale={2.2} f={f} />)}
      {Array.from({ length: 6 }, (_, i) => (
        <group key={`d${i}`} position={[(rnd(i + 30) - 0.5) * 600, 0.7, G - 200 - rnd(i + 40) * 800]}>
          <mesh position={[0, 2, 0]} castShadow><boxGeometry args={[6, 4, 5]} /><meshStandardMaterial color="#c8a070" roughness={0.9} /></mesh>
          <mesh position={[0, 5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[5.4, 3, 4]} /><meshStandardMaterial color="#8a5a3a" roughness={0.9} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ================================================================== JAKARTA (badai senja, padam berantai) */
const jendelaTex = (nyala: boolean) => kanvas(128, 256, (c) => {
  c.fillStyle = nyala ? "#1a1c24" : "#0c0d12"; c.fillRect(0, 0, 128, 256);
  for (let y = 4; y < 256; y += 12) for (let x = 4; x < 128; x += 12) {
    const on = nyala && rnd(x * 7 + y * 13) > 0.32;
    c.fillStyle = on ? ["#ffd890", "#ffe8b8", "#f0c070", "#c8e0ff"][Math.floor(rnd(x + y) * 4)] : "#20232c";
    c.fillRect(x, y, 7, 8);
  }
}, [1, 1]);
type Gedung = { x: number; z: number; w: number; d: number; h: number; t: number; api: boolean };
export const GEDUNG: Gedung[] = (() => {
  const out: Gedung[] = [];
  for (let i = 0; i < 260; i++) {
    const a = rnd(i) * Math.PI * 2, r = 170 + Math.pow(rnd(i + 3), 0.8) * 820;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x - 150) < 22 && z > -260 && z < 330) continue; // jalan tempat pasukan bertahan
    const w = 18 + rnd(i + 5) * 26, d = 18 + rnd(i + 6) * 26, h = 24 + Math.pow(rnd(i + 7), 2) * (r < 500 ? 230 : 140);
    out.push({ x, z, w, d, h, t: Math.hypot(x, z - 260) / 900, api: rnd(i + 9) < 0.08 || (Math.abs(x - 140) < 70 && z > -60 && z < 100 && rnd(i + 11) < 0.7) });
  }
  // deretan gedung di kedua sisi jalan pertahanan
  for (let k = 0; k < 10; k++) for (const s of [-1, 1]) out.push({ x: 150 + s * 36, z: -220 + k * 50, w: 26, d: 40, h: 26 + rnd(k * 3 + s) * 60, t: 0.3 + rnd(k) * 0.3, api: k < 6 && rnd(k * 5 + s) < 0.5 });
  return out;
})();
export const KotaJakarta: React.FC<{ f: number; padam: number; cam: Vec3 }> = ({ f, padam, cam }) => {
  const R = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const nyala = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#3a3e48", emissiveMap: jendelaTex(true), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.2, map: jendelaTex(true), roughness: 0.6 }), GEDUNG.length);
    const mati = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#2a2d36", map: jendelaTex(false), roughness: 0.6 }), GEDUNG.length);
    nyala.frustumCulled = mati.frustumCulled = false;
    return { nyala, mati, aspal: kanvas(256, 256, (c) => { c.fillStyle = "#2a2c30"; c.fillRect(0, 0, 256, 256); noda(c, 256, 256, 80, ["#1e2024", "#34363c"], 4, 18, 5, 0.4); }, [80, 80]) };
  }, []);
  const o = new THREE.Object3D();
  let a = 0, b = 0;
  for (const g of GEDUNG) {
    o.position.set(JKT[0] + g.x, 0.6, JKT[2] + g.z); o.scale.set(g.w, g.h, g.d); o.updateMatrix();
    if (g.t > padam) R.nyala.setMatrixAt(a++, o.matrix); else R.mati.setMatrixAt(b++, o.matrix);
  }
  R.nyala.count = a; R.mati.count = b; R.nyala.instanceMatrix.needsUpdate = true; R.mati.instanceMatrix.needsUpdate = true;
  const dekat = (x: number, z: number, r: number) => Math.hypot(JKT[0] + x - cam[0], JKT[2] + z - cam[2]) < r;
  return (
    <group>
      <mesh position={[JKT[0], 0.65, JKT[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2400, 2400]} /><meshStandardMaterial map={R.aspal} roughness={0.25} metalness={0.3} /></mesh>
      <primitive object={R.nyala} />
      <primitive object={R.mati} />
      <Monas at={JKT} padam={padam > 0.02} f={f} />
      {/* api & asap di gedung yang terbakar (tanpa korban) */}
      {GEDUNG.filter((g) => g.api && dekat(g.x, g.z, 700)).map((g, i) => (
        <group key={i} position={[JKT[0] + g.x, 0.6 + g.h * (0.4 + rnd(i) * 0.5), JKT[2] + g.z + g.d / 2 + 0.5]}>
          <Glow size={g.w * 1.2 * (1 + 0.15 * Math.sin(f * 0.5 + i))} color="#ff7a2a" opacity={0.6} />
          <Glow position={[0, 3, 0]} size={g.w * 0.8} color="#ffd060" opacity={0.8 + 0.2 * Math.sin(f * 0.9 + i)} />
          {[0, 1, 2, 3].map((k) => { const u = ((f * 0.012 + k * 0.25 + rnd(i)) % 1); return <mesh key={k} position={[Math.sin(k + i) * 4, 6 + u * 60, -4]} scale={6 + u * 22}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#26242a" transparent opacity={0.6 * (1 - u)} depthWrite={false} roughness={1} /></mesh>; })}
        </group>
      ))}
    </group>
  );
};
const Monas: React.FC<{ at: Vec3; padam: boolean; f: number }> = ({ at, padam, f }) => (
  <group position={[at[0], 0.6, at[2]]}>
    <mesh position={[0, 4, 0]} castShadow><boxGeometry args={[46, 8, 46]} /><meshStandardMaterial color="#c8c2b4" roughness={0.8} /></mesh>
    <mesh position={[0, 10, 0]} castShadow><boxGeometry args={[30, 4, 30]} /><meshStandardMaterial color="#d8d2c4" roughness={0.8} /></mesh>
    <mesh position={[0, 60, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><cylinderGeometry args={[3.2, 6.4, 100, 4]} /><meshStandardMaterial color="#e8e4da" roughness={0.6} /></mesh>
    <mesh position={[0, 111, 0]} castShadow><cylinderGeometry args={[6, 2.4, 3, 16]} /><meshStandardMaterial color="#d8d2c4" roughness={0.6} /></mesh>
    <mesh position={[0, 116, 0]}><coneGeometry args={[2.6, 9, 12]} /><meshStandardMaterial color="#e8b440" metalness={0.8} roughness={0.25} emissive={padam ? "#000000" : "#a87010"} emissiveIntensity={padam ? 0 : 1.2} /></mesh>
    {!padam && <Glow position={[0, 116, 0]} size={30 + Math.sin(f * 0.2) * 2} color="#ffc860" opacity={0.7} />}
    {!padam && [0, 1, 2, 3].map((k) => <Glow key={k} position={[Math.cos(k * 1.57) * 20, 12, Math.sin(k * 1.57) * 20]} size={14} color="#fff0c8" opacity={0.6} />)}
  </group>
);
/** karung pasir pertahanan di jalan (pasukan berlindung di baliknya) */
export const KarungPasir: React.FC<{ at: Vec3; n?: number }> = ({ at, n = 9 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8a7a5a", roughness: 0.95 }), []);
  return (
    <group position={at}>
      {Array.from({ length: n * 3 }, (_, i) => { const row = Math.floor(i / n), k = i % n; return <mesh key={i} material={mat} position={[(k - n / 2) * 0.62 + (row % 2) * 0.31, 0.2 + row * 0.34, (rnd(i) - 0.5) * 0.06]} scale={[0.32, 0.17, 0.24]} castShadow><sphereGeometry args={[1, 10, 6]} /></mesh>; })}
    </group>
  );
};
/** helikopter (siluet) dengan lampu sorot */
export const Helikopter: React.FC<{ at: Vec3; f: number; rotY?: number }> = ({ at, f, rotY = 0 }) => (
  <group position={at} rotation={[0.1, rotY, 0]}>
    <mesh scale={[1.6, 1.4, 3.2]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#3a3e44" metalness={0.4} roughness={0.5} /></mesh>
    <mesh position={[0, 0.4, 5]}><boxGeometry args={[0.4, 0.5, 6]} /><meshStandardMaterial color="#3a3e44" /></mesh>
    <mesh position={[0, 1.6, 0]} rotation={[0, f * 1.3, 0]}><boxGeometry args={[11, 0.08, 0.4]} /><meshBasicMaterial color="#111" transparent opacity={0.5} /></mesh>
    <mesh position={[0, 1.6, 0]} rotation={[0, f * 1.3 + 1.57, 0]}><boxGeometry args={[11, 0.08, 0.4]} /><meshBasicMaterial color="#111" transparent opacity={0.5} /></mesh>
    <mesh position={[0, -18, -6]} rotation={[0.35, 0, 0]}><coneGeometry args={[7, 36, 18, 1, true]} /><meshBasicMaterial color="#f8f4e0" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh>
    <Glow position={[0, -1, -2.6]} size={4} color="#fff8e0" opacity={0.9} />
    <Glow position={[0, -0.6, 3]} size={1.8} color="#ff3030" opacity={0.5 + 0.5 * Math.max(0, Math.sin(f * 0.4))} />
  </group>
);

/* ================================================================== ARENA KAPAL: ombak lokal tinggi + cipratan meriam */
export const OmbakLokal: React.FC<{ f: number }> = ({ f }) => {
  const NX = 90, S = 900;
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(S, S, NX, NX); g.rotateX(-Math.PI / 2); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array((NX + 1) ** 2 * 3), 3)); return g; }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 }), []);
  const p = geo.getAttribute("position") as THREE.BufferAttribute, col = geo.getAttribute("color") as THREE.BufferAttribute;
  const dalam = new THREE.Color("#173a52"), busa = new THREE.Color("#dde8ec"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + KAPAL_C[0], z = p.getZ(i) + KAPAL_C[2];
    const h = 2.4 * Math.sin(x * 0.03 + f * 0.06) + 1.6 * Math.sin(z * 0.045 - f * 0.05 + x * 0.01) + 0.8 * Math.sin((x + z) * 0.09 + f * 0.11);
    const tepi = 1 - smooth((Math.hypot(p.getX(i), p.getZ(i)) - S * 0.34) / (S * 0.14));
    p.setY(i, h * tepi);
    c.copy(dalam).lerp(busa, smooth((h - 2.4) / 2) * 0.8 * tepi);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  p.needsUpdate = true; col.needsUpdate = true; geo.computeVertexNormals();
  return <mesh geometry={geo} material={mat} position={[KAPAL_C[0], 0.3, KAPAL_C[2]]} receiveShadow />;
};
export const Cipratan: React.FC<{ at: Vec3; f: number; t0: number; besar?: number }> = ({ at, f, t0, besar = 1 }) => {
  const u = (f - t0) / 36;
  if (u < 0 || u > 1) return null;
  const h = besar * 30 * Math.sin(u * Math.PI);
  return (
    <group position={at}>
      <mesh position={[0, h / 2, 0]} scale={[besar * 4 * (1 + u), Math.max(0.1, h), besar * 4 * (1 + u)]}><cylinderGeometry args={[0.6, 1, 1, 14, 1, true]} /><meshStandardMaterial color="#e8f2f4" transparent opacity={0.85 * (1 - u)} roughness={0.3} depthWrite={false} /></mesh>
      {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.28; const d = besar * 6 * u; return <mesh key={i} position={[Math.cos(a) * d, h * (0.6 + rnd(i) * 0.5) - u * u * 10, Math.sin(a) * d]} scale={besar * (1.4 - u)}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#f4f8fa" transparent opacity={1 - u} /></mesh>; })}
    </group>
  );
};

/* ================================================================== RETAKAN ARUNIKA (cahaya cyan dari dasar laut) */
const retakTex = () => kanvas(1024, 1024, (c) => {
  c.clearRect(0, 0, 1024, 1024);
  c.lineCap = "round";
  const cabang = (x: number, y: number, a: number, len: number, w: number, d: number, s: number) => {
    if (d > 6 || len < 6) return;
    let px = x, py = y;
    const n = 6;
    c.strokeStyle = "rgba(255,255,255,1)"; c.lineWidth = w;
    c.beginPath(); c.moveTo(px, py);
    for (let k = 0; k < n; k++) { a += (rnd(s + k) - 0.5) * 0.7; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; c.lineTo(px, py); }
    c.stroke();
    cabang(px, py, a + (rnd(s + 9) - 0.5) * 0.9, len * 0.72, w * 0.72, d + 1, s * 3 + 1);
    if (rnd(s + 13) < 0.6) cabang(px, py, a + (rnd(s + 17) > 0.5 ? 0.8 : -0.8), len * 0.6, w * 0.6, d + 1, s * 5 + 2);
  };
  for (let i = 0; i < 14; i++) cabang(512, 512, (i / 14) * Math.PI * 2 + rnd(i) * 0.3, 130, 9, 0, i * 31 + 7);
});
export const RetakanArunika: React.FC<{ f: number; r: number; tiang: number; kuat?: number }> = ({ f, r, tiang, kuat = 1 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { map: { value: retakTex() }, uR: { value: 0 }, uT: { value: 0 }, uK: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform float uR; uniform float uT; uniform float uK; varying vec2 vUv;
      void main(){ float d = length(vUv - 0.5) * 2.0; float m = texture2D(map, vUv).r;
        float tampak = smoothstep(uR, uR - 0.08, d);
        float tepi = smoothstep(0.1, 0.0, abs(d - uR)) * m;
        float denyut = 0.75 + 0.25 * sin(uT * 0.25 - d * 30.0);
        vec3 c = vec3(0.2, 0.95, 1.0) * m * tampak * denyut * 2.4 + vec3(0.8,1.0,1.0) * tepi * 2.0 + vec3(0.0,0.35,0.45) * tampak * (1.0 - d) * 0.6;
        gl_FragColor = vec4(c * uK, 1.0); }`,
  }), []);
  mat.uniforms.uR.value = r; mat.uniforms.uT.value = f; mat.uniforms.uK.value = kuat;
  const tiangMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff4ff").multiplyScalar(2), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }), []);
  const H = 2200 * tiang;
  return (
    <group position={[KRAK[0], 1.2, KRAK[2]]}>
      {r > 0.001 && <mesh material={mat} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3200, 3200]} /></mesh>}
      {tiang > 0.01 && <>
        <mesh material={tiangMat} position={[0, H / 2, 0]}><cylinderGeometry args={[34, 60, H, 32, 1, true]} /></mesh>
        <mesh material={tiangMat} position={[0, H / 2, 0]}><cylinderGeometry args={[12, 20, H, 24, 1, true]} /></mesh>
        <Glow position={[0, 30, 0]} size={900 * tiang} color="#7ff4ff" opacity={0.85} />
      </>}
      {r > 0.001 && <Glow position={[0, 20, 0]} size={1400 * r} color="#4ae0ff" opacity={0.5 * kuat} />}
    </group>
  );
};

/** cakrawala kota (Jakarta jauh) — siluet berlampu, tanpa kabut (dilihat dari kokpit) */
export const KotaJauh: React.FC<{ at: Vec3; rotY: number; lebar?: number }> = ({ at, rotY, lebar = 1800 }) => {
  const tex = useMemo(() => kanvas(2048, 256, (c) => {
    c.clearRect(0, 0, 2048, 256);
    for (let i = 0; i < 160; i++) { const x = rnd(i) * 2048, w = 14 + rnd(i + 2) * 40, h = 30 + Math.pow(rnd(i + 4), 2) * 190; c.fillStyle = "#3c4660"; c.fillRect(x, 256 - h, w, h); for (let y = 256 - h + 6; y < 252; y += 9) for (let xx = x + 3; xx < x + w - 3; xx += 7) if (rnd(xx * 3 + y) > 0.55) { c.fillStyle = "rgba(255,220,150,0.9)"; c.fillRect(xx, y, 3, 4); } }
    c.fillStyle = "#3c4660"; c.fillRect(1018, 40, 12, 216); c.fillStyle = "#ffd070"; c.beginPath(); c.arc(1024, 36, 7, 0, 7); c.fill();
  }), []);
  return <mesh position={at} rotation={[0, rotY, 0]}><planeGeometry args={[lebar, lebar / 8]} /><meshBasicMaterial map={tex} transparent fog={false} depthWrite={false} opacity={0.9} /></mesh>;
};

/* ================================================================== RUANG KOMANDO (dunia 2) */
export type LayarMode = "ultimatum" | "putus" | "runtuh" | "mati";
const gambarPeta = (c: CanvasRenderingContext2D, W: number, H: number, merah: number, f: number, judul: string, sub: string, warnaJudul: string) => {
  c.fillStyle = "#06121e"; c.fillRect(0, 0, W, H);
  // grid
  c.strokeStyle = "rgba(80,160,220,0.18)"; c.lineWidth = 1;
  for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y < H; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // laut memerah menyebar dari kanan
  const g = c.createRadialGradient(W * 0.95, H * 0.3, 10, W * 0.95, H * 0.3, W * 1.1 * merah + 1);
  g.addColorStop(0, "rgba(220,30,40,0.55)"); g.addColorStop(0.85, "rgba(200,20,30,0.35)"); g.addColorStop(1, "rgba(200,20,30,0)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // pulau-pulau bergaya (bentuk abstrak, bukan peta presisi)
  const pulau: [number, number, number, number, number][] = [[0.18, 0.42, 0.13, 0.05, -0.5], [0.34, 0.62, 0.15, 0.03, 0], [0.44, 0.36, 0.1, 0.09, 0.3], [0.6, 0.42, 0.05, 0.08, 0.6], [0.82, 0.48, 0.14, 0.07, 0.1], [0.5, 0.66, 0.04, 0.015, 0], [0.56, 0.68, 0.035, 0.014, 0], [0.62, 0.69, 0.04, 0.014, 0]];
  pulau.forEach(([x, y, w, h, r], pi) => {
    // garis pantai bergerigi (poligon berderau) — bentuk abstrak, bukan peta presisi
    c.fillStyle = "#1c5a50"; c.strokeStyle = "#5ae0c0"; c.lineWidth = 2.5; c.beginPath();
    for (let k = 0; k <= 48; k++) {
      const a = (k / 48) * Math.PI * 2, j = 0.78 + 0.22 * Math.sin(a * 5 + pi) + 0.12 * Math.sin(a * 11 + pi * 3);
      const ex = Math.cos(a) * w * W * j, ey = Math.sin(a) * h * H * j;
      const px = x * W + ex * Math.cos(r) - ey * Math.sin(r), py = y * H + ex * Math.sin(r) + ey * Math.cos(r);
      if (k) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = "rgba(90,224,192,0.25)"; c.lineWidth = 1; c.stroke();
  });
  // pulau-pulau kecil bertebaran
  for (let k = 0; k < 40; k++) { c.fillStyle = "#2a7a66"; c.beginPath(); c.arc((0.3 + rnd(k) * 0.6) * W, (0.3 + rnd(k + 9) * 0.5) * H, 2 + rnd(k + 3) * 5, 0, 7); c.fill(); }
  c.fillStyle = "rgba(160,220,255,0.6)"; c.font = "italic 20px Poppins, Arial"; c.fillText("LAUT BANDA", W * 0.66, H * 0.64);
  // garis jalur laut (akan ditutup)
  c.setLineDash([10, 8]); c.strokeStyle = merah > 0.3 ? "rgba(255,80,80,0.8)" : "rgba(120,200,255,0.6)"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(W * 0.1, H * 0.55); c.bezierCurveTo(W * 0.4, H * 0.5, W * 0.6, H * 0.6, W * 0.95, H * 0.62); c.stroke(); c.setLineDash([]);
  // Laut Banda: titik Arunika cyan berdenyut
  const bx = W * 0.7, by = H * 0.56;
  c.strokeStyle = "#6ff4ff"; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, 10 + 8 * Math.abs(Math.sin(f * 0.12)), 0, 7); c.stroke();
  c.fillStyle = "#6ff4ff"; c.beginPath(); c.arc(bx, by, 6, 0, 7); c.fill();
  c.font = "bold 22px PoppinsXB, Arial"; c.fillText("ARUNIKA", bx + 18, by + 8);
  // panah armada
  c.fillStyle = "#ff4048";
  for (let i = 0; i < 9; i++) { const x = W * (0.86 + (i % 3) * 0.04) - merah * W * 0.2, y = H * (0.2 + Math.floor(i / 3) * 0.1); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y - 8); c.lineTo(x + 18, y + 8); c.fill(); }
  // judul
  c.fillStyle = "rgba(0,0,0,0.55)"; c.fillRect(0, 0, W, 70);
  c.fillStyle = warnaJudul; c.font = "bold 44px PoppinsXB, Arial"; c.textAlign = "left"; c.fillText(judul, 24, 50);
  c.textAlign = "right"; c.font = "bold 46px PoppinsXB, monospace"; c.fillText(sub, W - 24, 52); c.textAlign = "left";
};
export const RuangKomando: React.FC<{ f: number; mode: LayarMode; merah: number; hitung: string; layarHidup: number; alarm: number }> = ({ f, mode, merah, hitung, layarHidup, alarm }) => {
  const R = useMemo(() => {
    const el = document.createElement("canvas"); el.width = 1024; el.height = 440;
    const tex = new THREE.CanvasTexture(el); tex.colorSpace = THREE.SRGBColorSpace;
    const kecil = Array.from({ length: 6 }, (_, i) => { const e = document.createElement("canvas"); e.width = 256; e.height = 160; const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return { e, t, i }; });
    return {
      el, tex, kecil,
      lantai: kanvas(256, 256, (c) => { c.fillStyle = "#1a2230"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#2a3850"; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256); noda(c, 256, 256, 30, ["#141a26", "#222c3c"], 10, 40, 3, 0.4); }, [12, 8]),
      dinding: new THREE.MeshStandardMaterial({ color: "#1e2838", roughness: 0.7, metalness: 0.3, side: THREE.BackSide }),
      konsol: new THREE.MeshStandardMaterial({ color: "#2a3448", roughness: 0.4, metalness: 0.5 }),
      emas: new THREE.MeshStandardMaterial({ color: "#c89a30", metalness: 0.8, roughness: 0.3 }),
    };
  }, []);
  const c = R.el.getContext("2d")!;
  if (mode === "ultimatum") gambarPeta(c, 1024, 440, merah, f, "ULTIMATUM", hitung, "#ff5a5a");
  else if (mode === "runtuh") gambarPeta(c, 1024, 440, 1, f, "PERTAHANAN RUNTUH", hitung, "#ff3a3a");
  else { c.fillStyle = "#04070c"; c.fillRect(0, 0, 1024, 440); if (mode === "putus") { c.fillStyle = "#5a7a9a"; c.font = "bold 40px PoppinsXB, Arial"; c.textAlign = "center"; c.fillText("TRANSMISI DIPUTUS", 512, 230); c.textAlign = "left"; } }
  R.tex.needsUpdate = true;
  R.kecil.forEach(({ e, t, i }) => {
    const x = e.getContext("2d")!;
    const hidup = i < layarHidup * 6;
    x.fillStyle = hidup ? (alarm > 0 ? "#2a0a10" : "#08202c") : "#030507"; x.fillRect(0, 0, 256, 160);
    if (hidup) {
      x.strokeStyle = alarm > 0 ? "#ff5050" : "#4ad0ff"; x.lineWidth = 2; x.beginPath();
      for (let k = 0; k < 256; k += 4) x.lineTo(k, 80 + 40 * Math.sin(k * 0.05 + f * 0.2 + i) * Math.sin(k * 0.013 + i));
      x.stroke(); x.fillStyle = x.strokeStyle; x.font = "bold 20px monospace"; x.fillText(alarm > 0 ? "SEKTOR " + (i + 1) + " HILANG" : "SEKTOR " + (i + 1), 10, 26);
    }
    t.needsUpdate = true;
  });
  const merahAlarm = alarm > 0 ? 0.5 + 0.5 * Math.sin(f * 0.35) : 0;
  return (
    <group>
      <mesh material={R.dinding} position={[0, 3.6, -0.5]}><boxGeometry args={[24, 7.2, 16]} /></mesh>
      <mesh position={[0, 0.01, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[24, 16]} /><meshStandardMaterial map={R.lantai} roughness={0.25} metalness={0.4} /></mesh>
      {/* layar utama */}
      <mesh position={[0, 3.5, LAYAR_Z - 0.6]}><boxGeometry args={[13, 5.8, 0.3]} /><meshStandardMaterial color="#0a0e14" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, 3.5, LAYAR_Z - 0.42]}><planeGeometry args={[12.4, 5.3]} /><meshBasicMaterial map={R.tex} toneMapped={false} /></mesh>
      <mesh material={R.emas} position={[0, 6.5, LAYAR_Z - 0.5]}><boxGeometry args={[13.2, 0.12, 0.2]} /></mesh>
      {/* layar kecil di dinding samping */}
      {R.kecil.map(({ t, i }) => {
        const s = i < 3 ? -1 : 1, k = i % 3;
        return <group key={i} position={[s * 11.8, 2.2 + (k % 2) * 1.9, -4.2 + k * 2.6]} rotation={[0, -s * Math.PI / 2, 0]}>
          <mesh><boxGeometry args={[2.3, 1.5, 0.12]} /><meshStandardMaterial color="#0a0e14" /></mesh>
          <mesh position={[0, 0, 0.07]}><planeGeometry args={[2.1, 1.3]} /><meshBasicMaterial map={t} toneMapped={false} /></mesh>
        </group>;
      })}
      {/* konsol melengkung */}
      {[[-4.2, -1.4, 0.5], [-2.6, -4.2, 0.2], [2.6, -4.2, -0.2], [4.2, -1.4, -0.5]].map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <mesh material={R.konsol} position={[0, 0.5, 0]} castShadow><boxGeometry args={[2.2, 1.0, 0.9]} /></mesh>
          <mesh position={[0, 1.02, 0.05]} rotation={[-0.6, 0, 0]}><planeGeometry args={[2.0, 0.7]} /><meshBasicMaterial color={i < layarHidup * 4 ? (alarm > 0 ? "#ff4a4a" : "#3ac0f0") : "#06080c"} toneMapped={false} /></mesh>
          <mesh position={[0, 1.3, -0.35]}><boxGeometry args={[1.2, 0.7, 0.06]} /><meshBasicMaterial color={i < layarHidup * 4 ? "#0c3048" : "#05070a"} /></mesh>
        </group>
      ))}
      {/* meja proyektor hologram */}
      <mesh material={R.konsol} position={[HALE_AT[0], 0.27, HALE_AT[2]]} castShadow><cylinderGeometry args={[1.0, 1.15, 0.55, 32]} /></mesh>
      <mesh material={R.emas} position={[HALE_AT[0], 0.56, HALE_AT[2]]}><torusGeometry args={[0.95, 0.04, 8, 40]} /></mesh>
      {/* lampu plafon & lampu alarm berputar */}
      {[-6, 0, 6].map((x) => <mesh key={x} position={[x, 7.1, 0]}><boxGeometry args={[3, 0.1, 1]} /><meshBasicMaterial color={alarm > 0 ? "#3a1010" : "#a8c8e8"} /></mesh>)}
      {[-10, 10].map((x) => <Glow key={x} position={[x, 6.4, -5.5]} size={3 + 2 * merahAlarm} color="#ff2020" opacity={alarm * (0.4 + 0.6 * merahAlarm)} />)}
      <pointLight position={[0, 6.5, -2]} color="#ff2a2a" intensity={alarm * merahAlarm * 60} distance={22} />
      <pointLight position={[0, 3.5, LAYAR_Z + 1]} color={mode === "ultimatum" || mode === "runtuh" ? "#ff6a6a" : "#3a6aa0"} intensity={mode === "mati" || mode === "putus" ? 4 : 24} distance={16} />
      <pointLight position={[0, 6.8, 2]} color="#b8d4ff" intensity={alarm > 0 ? 8 : 30} distance={20} />
    </group>
  );
};
/** sinar proyektor hologram */
export const SinarHolo: React.FC<{ f: number; kuat: number }> = ({ f, kuat }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#6fe8ff").multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }), []);
  mat.opacity = 0.16 * kuat * (0.85 + 0.15 * Math.sin(f * 0.9));
  if (kuat <= 0.01) return null;
  return (
    <group position={[HALE_AT[0], 0.56, HALE_AT[2]]}>
      <mesh material={mat} position={[0, 1.0, 0]}><cylinderGeometry args={[0.75, 0.95, 2.0, 32, 1, true]} /></mesh>
      <Glow position={[0, 0.1, 0]} size={2.6} color="#6fe8ff" opacity={0.6 * kuat} />
    </group>
  );
};

/* ================================================================== DASAR LAUT BANDA (dunia 3) */
export const DasarLaut: React.FC<{ f: number; mata: number; cahaya: number }> = ({ f, mata, cahaya }) => {
  const R = useMemo(() => {
    const batu = kanvas(512, 512, (c) => { c.fillStyle = "#4a5a5a"; c.fillRect(0, 0, 512, 512); noda(c, 512, 512, 220, ["#3a4a48", "#5a6a62", "#2f3e3c", "#4f6a4a"], 6, 34, 21, 0.45); c.strokeStyle = "rgba(20,30,30,0.6)"; c.lineWidth = 3; for (let y = 0; y < 512; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); for (let x = (y / 64) % 2 ? 0 : 64; x < 512; x += 128) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 64); c.stroke(); } } }, [3, 1]);
    const pasir = kanvas(256, 256, (c) => { c.fillStyle = "#2a4048"; c.fillRect(0, 0, 256, 256); noda(c, 256, 256, 120, ["#22363e", "#34505a", "#1c2e36"], 4, 22, 9, 0.5); }, [40, 40]);
    const lonceng = (() => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(Math.max(0.01, t < 0.75 ? Math.sin((t / 0.75) * Math.PI * 0.55 + 0.4) * 1.0 : 0.18 * (1 - (t - 0.75) / 0.25) + 0.06), t * 2.6)); } return new THREE.LatheGeometry(pts, 20); })();
    return { batu: new THREE.MeshStandardMaterial({ map: batu, roughness: 0.9 }), pasir, lonceng, retak: retakTex() };
  }, []);
  const tier = [0, 1, 2, 3, 4];
  const Z0 = -16;
  const buka = smooth(mata);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={R.pasir} roughness={1} /></mesh>
      {/* urat cahaya cyan di dasar laut */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, Z0]}><planeGeometry args={[420, 420]} /><meshBasicMaterial map={R.retak} color={new THREE.Color("#4af0ff").multiplyScalar(1.2 * cahaya)} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      {/* kuil berundak */}
      {tier.map((k) => { const w = 68 - k * 12; return <mesh key={k} material={R.batu} position={[0, 3 + k * 6, Z0]} castShadow receiveShadow><boxGeometry args={[w, 6, w]} /></mesh>; })}
      {tier.slice(0, 4).flatMap((k) => { const w = 68 - k * 12, n = 6 - k; return Array.from({ length: n * 4 }, (_, i) => { const s = Math.floor(i / n), u = ((i % n) + 0.5) / n - 0.5; const x = s < 2 ? u * (w - 6) : (s === 2 ? -1 : 1) * (w / 2 - 3), z = s < 2 ? (s === 0 ? -1 : 1) * (w / 2 - 3) : u * (w - 6); return <mesh key={`${k}-${i}`} geometry={R.lonceng} material={R.batu} position={[x, 6 + k * 6, Z0 + z]} scale={1.3} castShadow />; }); })}
      <mesh geometry={R.lonceng} material={R.batu} position={[0, 30, Z0]} scale={4.5} castShadow />
      {/* medali batu + MATA */}
      <group position={[0, 22, 19]}>
        <mesh material={R.batu} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[11, 11.5, 3, 40]} /></mesh>
        <mesh position={[0, 0, 1.55]}><circleGeometry args={[8.4, 40]} /><meshBasicMaterial color={new THREE.Color("#0a1418")} /></mesh>
        {/* bola mata: sklera bercahaya, iris cyan, pupil celah */}
        <group position={[0, 0, 1.6]} scale={[1, Math.max(0.02, buka), 1]}>
          <mesh scale={[8, 4.6, 1]}><circleGeometry args={[1, 48]} /><meshBasicMaterial color={new THREE.Color("#d8fbff").multiplyScalar(1.2 + buka)} toneMapped={false} /></mesh>
          <mesh position={[0, 0, 0.05]}><circleGeometry args={[3.6, 40]} /><meshBasicMaterial color={new THREE.Color("#22e4ff").multiplyScalar(1.6 + buka * 1.4)} toneMapped={false} /></mesh>
          <mesh position={[0, 0, 0.06]}><ringGeometry args={[2.6, 3.6, 40]} /><meshBasicMaterial color={new THREE.Color("#0a8aa8")} toneMapped={false} /></mesh>
          <mesh position={[0, 0, 0.08]} scale={[0.5 + 0.2 * (1 - buka), 2.6, 1]}><circleGeometry args={[1, 24]} /><meshBasicMaterial color="#02080a" /></mesh>
          <mesh position={[-1.2, 1.1, 0.1]}><circleGeometry args={[0.6, 16]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
        </group>
        {/* kelopak batu */}
        <mesh material={R.batu} position={[0, 4.6 * buka + 2.3, 1.8]}><boxGeometry args={[17, 4.8, 0.8]} /></mesh>
        <mesh material={R.batu} position={[0, -4.6 * buka - 2.3, 1.8]}><boxGeometry args={[17, 4.8, 0.8]} /></mesh>
        <Glow position={[0, 0, 4]} size={40 * buka + 4} color="#5af0ff" opacity={0.8 * buka + 0.1 * cahaya} />
      </group>
      {/* berkas cahaya dari permukaan + partikel */}
      {Array.from({ length: 7 }, (_, i) => <mesh key={`s${i}`} position={[(i - 3) * 16 + Math.sin(f * 0.01 + i) * 4, 60, 20 - i * 6]} rotation={[0, 0, 0.12 + i * 0.02]}><planeGeometry args={[6 + (i % 3) * 3, 140]} /><meshBasicMaterial color="#8ad8ff" transparent opacity={0.06} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      {Array.from({ length: 90 }, (_, i) => <mesh key={`p${i}`} position={[(rnd(i) - 0.5) * 120, ((rnd(i + 3) * 70 + f * 0.04 * (0.5 + rnd(i + 5))) % 70), 70 - rnd(i + 7) * 120]}><sphereGeometry args={[0.12 + rnd(i) * 0.15, 5, 4]} /><meshBasicMaterial color={i % 4 ? "#a8e8ff" : "#5af0ff"} transparent opacity={0.6} /></mesh>)}
    </group>
  );
};
