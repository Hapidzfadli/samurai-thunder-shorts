/* ================================================================== */
/* Dunia "Rumah Pintar": satu jalan kompleks perumahan saat golden     */
/* hour. Rumah No. 12 (Dimas) di x = 0, No. 13 (Pak Tetangga) x = 14,  */
/* deretan rumah ber-tint di kiri-kanan & seberang jalan (z = 27).     */
/* Depan rumah menghadap +Z; jalan aspal z 11,6..18,4.                 */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { useGlbScene } from "../../engine/glbLoader";
import { canvasTex, rnd } from "../uji-acuan/kit";
import { Awan, Bunga, Pohon, Rumput, Semak } from "../uji-acuan/alam";

export const RP = "models/kit/rumah-pintar/";
export const INT = "models/kit/interior/";

/** .glb dengan tint per material (nama material Blender, mis. "dinding") — material di-clone agar tidak bocor ke salinan lain */
export const Aset: React.FC<{ path: string; position?: Vec3; rotation?: Vec3; scale?: number | Vec3; tint?: Record<string, string>; children?: React.ReactNode }> = ({ path, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, tint, children }) => {
  const sc = useGlbScene(path);
  const obj = useMemo(() => {
    if (!sc) return null;
    const o = sc.clone(true);
    if (tint) {
      o.traverse((n) => {
        const m = n as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        const t = tint[mat.name];
        if (t) {
          const c = mat.clone();
          c.color = new THREE.Color(t);
          m.material = c;
        }
      });
    }
    return o;
  }, [sc, tint]);
  return (
    <group position={position} rotation={rotation} scale={scale as number}>
      {obj && <primitive object={obj} />}
      {children}
    </group>
  );
};

/* ---------------------------------------------------------------- tekstur lukis */
const blot = (c: CanvasRenderingContext2D, n: number, cols: string[], r0: number, r1: number, seed: number, a: number) => {
  for (let i = 0; i < n; i++) {
    const x = rnd(seed + i) * c.canvas.width, y = rnd(seed + i * 3.1) * c.canvas.height, r = r0 + (r1 - r0) * rnd(seed + i * 7.7);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, cols[i % cols.length]);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
};
const texRumputTanah = () => canvasTex(1024, 1024, (c) => {
  c.fillStyle = "#7f9a46";
  c.fillRect(0, 0, 1024, 1024);
  blot(c, 160, ["#6f8a3c", "#93ab54", "#87a04c", "#a3b260", "#6a7f38"], 40, 170, 7, 0.4);
  // goresan bilah rumput bergaya lukis
  for (let i = 0; i < 2600; i++) {
    const x = rnd(i * 1.3) * 1024, y = rnd(i * 2.9) * 1024;
    c.strokeStyle = ["#5f7a32", "#a9bb66", "#7c9642", "#b7c172"][i % 4];
    c.globalAlpha = 0.5;
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd(i) - 0.5) * 6, y - 8 - rnd(i * 5) * 8); c.stroke();
  }
  c.globalAlpha = 1;
}, [36, 36]);
const texAspal = () => canvasTex(1024, 256, (c) => {
  c.fillStyle = "#5d5a57";
  c.fillRect(0, 0, 1024, 256);
  blot(c, 90, ["#54514e", "#6a6662", "#4c4a48", "#706b64"], 20, 70, 3, 0.45);
  blot(c, 500, ["#7a756e", "#43413f"], 1, 3, 9, 0.7);
  // marka putus-putus kuning di tengah
  c.fillStyle = "#e8c860";
  for (let x = 0; x < 1024; x += 128) c.fillRect(x + 10, 124, 70, 8);
}, [12, 1]);
const texBeton = (base: string, rep: [number, number], kotak = 0) => () => canvasTex(512, 512, (c) => {
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 512);
  blot(c, 70, ["#b4ada0", "#d0c9bc", "#a59e91"], 20, 80, 5, 0.35);
  blot(c, 300, ["#8c867c", "#e0dace"], 1, 3, 13, 0.6);
  if (kotak) {
    c.strokeStyle = "rgba(70,62,52,0.55)";
    c.lineWidth = 3;
    for (let i = 0; i <= kotak; i++) { const p = (i / kotak) * 512; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, 512); c.stroke(); c.beginPath(); c.moveTo(0, p); c.lineTo(512, p); c.stroke(); }
  }
}, rep);

/** papan/plat bertulisan (canvas) yang ikut cahaya — gag teks diegetik */
export function texTulisan(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  return canvasTex(w, h, draw);
}

/* ---------------------------------------------------------------- tata letak kompleks */
type TreeSpot = { x: number; z: number; h: number; type: "bulat" | "cemara"; seed: number };
export const RUMAH: { x: number; z: number; rot: number; tint: string; no: number }[] = [
  { x: -14.5, z: 0, rot: 0, tint: "#c9daf0", no: 11 },
  { x: 0, z: 0, rot: 0, tint: "", no: 12 },
  { x: 14, z: 0, rot: 0, tint: "#d3e8c4", no: 13 },
  { x: 28.5, z: 0, rot: 0, tint: "#f3cdc0", no: 14 },
  { x: -10, z: 30, rot: Math.PI, tint: "#f0dca0", no: 21 },
  { x: 4.5, z: 30, rot: Math.PI, tint: "#d8c8e8", no: 22 },
  { x: 19, z: 30, rot: Math.PI, tint: "#c4e0dc", no: 23 },
  { x: 33.5, z: 30, rot: Math.PI, tint: "#efe2c6", no: 24 },
];
function tata() {
  const trees: TreeSpot[] = [], semak: { x: number; z: number; s: number }[] = [], rumput: { x: number; z: number; s: number }[] = [], bunga: { x: number; z: number }[] = [];
  let k = 0;
  RUMAH.forEach((r, ri) => {
    const s = r.rot ? -1 : 1;
    // dua pohon di pojok halaman depan + satu di belakang rumah
    trees.push({ x: r.x - 5.6, z: r.z + s * 7.8, h: 5.2 + rnd(ri) * 1.4, type: "bulat", seed: 3 + ri * 5 });
    if (r.no !== 12) trees.push({ x: r.x + 8.4, z: r.z + s * 8.2, h: 4.6 + rnd(ri * 3) * 1.2, type: ri % 2 ? "cemara" : "bulat", seed: 7 + ri * 3 });
    trees.push({ x: r.x + 2 + rnd(ri * 7) * 4, z: r.z - s * 6.5, h: 6.5 + rnd(ri * 5) * 2, type: "bulat", seed: 11 + ri });
    // semak di depan dinding & bunga
    for (let i = 0; i < 6; i++) {
      const x = r.x - 3.6 + i * 1.25;
      if (r.no === 12 && x > -0.5 && x < 2.3) continue; // teras & kulkas
      semak.push({ x, z: r.z + s * 3.75, s: 0.5 + rnd(k++) * 0.25 });
    }
    for (let i = 0; i < 26; i++) bunga.push({ x: r.x - 3.8 + rnd(k++) * 7.4, z: r.z + s * (3.6 + rnd(k++) * 0.5) });
  });
  // rumput liar di tepi halaman & trotoar (tidak di jalur lari Dimas)
  for (let i = 0; i < 320; i++) {
    const x = -24 + rnd(i * 1.7) * 62, z = rnd(i * 2.3) > 0.5 ? 9.7 + rnd(i * 3.1) * 0.4 : 20.1 + rnd(i * 4.1) * 0.5;
    rumput.push({ x, z, s: 0.25 + rnd(i * 5) * 0.2 });
  }
  for (let i = 0; i < 90; i++) {
    const x = 8.6 + (rnd(i) - 0.5) * 0.6, z = 3.6 + rnd(i * 3) * 6;
    rumput.push({ x, z, s: 0.3 + rnd(i * 7) * 0.2 });
  }
  // latar jauh: barisan pohon di belakang rumah
  for (let i = 0; i < 26; i++) trees.push({ x: -40 + i * 3.4 + rnd(i) * 1.5, z: -16 - rnd(i * 2) * 8, h: 7 + rnd(i * 3) * 4, type: i % 3 ? "bulat" : "cemara", seed: 40 + i });
  for (let i = 0; i < 22; i++) trees.push({ x: -36 + i * 3.8 + rnd(i * 9) * 1.5, z: 44 + rnd(i * 4) * 8, h: 7 + rnd(i * 5) * 4, type: i % 4 ? "bulat" : "cemara", seed: 80 + i });
  return { trees, semak, rumput, bunga };
}

/* ---------------------------------------------------------------- dunia statis */
export const Dunia: React.FC<{ f: number; sky: THREE.Material }> = ({ f, sky }) => {
  const rumputT = useMemo(texRumputTanah, []);
  const aspal = useMemo(texAspal, []);
  const trotoar = useMemo(texBeton("#c4bdb0", [30, 1], 6), []);
  const jalanSetapak = useMemo(texBeton("#cfc7b8", [1, 5], 2), []);
  const carport = useMemo(texBeton("#bdb6a8", [2, 4], 3), []);
  const L = useMemo(tata, []);
  return (
    <group>
      <mesh material={sky} scale={420}><sphereGeometry args={[1, 32, 16]} /></mesh>
      <Awan f={f} />
      {/* tanah berumput (dua sisi jalan) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5, 0, -35]} receiveShadow>
        <planeGeometry args={[220, 93.2]} />
        <meshStandardMaterial map={rumputT} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5, 0, 64.9]} receiveShadow>
        <planeGeometry args={[220, 90]} />
        <meshStandardMaterial map={rumputT} roughness={0.95} />
      </mesh>
      {/* jalan aspal + trotoar + kerb */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5, -0.04, 15]} receiveShadow>
        <planeGeometry args={[220, 6.8]} />
        <meshStandardMaterial map={aspal} roughness={0.88} />
      </mesh>
      {[10.9, 19.1].map((z, i) => (
        <mesh key={i} position={[5, 0.03, z]} receiveShadow>
          <boxGeometry args={[220, 0.1, 1.4]} />
          <meshStandardMaterial map={trotoar} roughness={0.9} />
        </mesh>
      ))}
      {/* jalan setapak & carport tiap rumah */}
      {RUMAH.map((r, i) => {
        const s = r.rot ? -1 : 1;
        return (
          <group key={i}>
            <mesh position={[r.x + s * 0.7, 0.025, r.z + s * 7.65]} receiveShadow>
              <boxGeometry args={[1.0, 0.05, 5.1]} />
              <meshStandardMaterial map={jalanSetapak} roughness={0.9} />
            </mesh>
            <mesh position={[r.x + s * 5.8, 0.02, r.z + s * 6.75]} receiveShadow>
              <boxGeometry args={[3.2, 0.04, 6.9]} />
              <meshStandardMaterial map={carport} roughness={0.88} />
            </mesh>
          </group>
        );
      })}
      {/* rumah-rumah: No. 12 diberi warna asli, sisanya di-tint per material dinding */}
      {RUMAH.map((r, i) => (
        <group key={i}>
          <Aset path={RP + "rumah.glb"} position={[r.x, 0, r.z]} rotation={[0, r.rot, 0]} tint={r.tint ? { dinding: r.tint } : undefined} />
          {r.no !== 12 && (
            <>
              {/* jendela rumah lain: kaca gelap memantulkan langit (No. 13 digambar di adegan karena bergetar) */}
              {(r.no === 13 ? [] : [[-2.3, 1.62, 2.0, 1.45], [2.7, 1.62, 1.4, 1.25]]).map(([x, y, w, h], j) => (
                <mesh key={j} position={[r.x + (r.rot ? -x : x), y, r.z + (r.rot ? -3.17 : 3.17)]} rotation={[0, r.rot, 0]}>
                  <planeGeometry args={[w, h]} />
                  <meshStandardMaterial color="#3a4a5a" roughness={0.08} metalness={0.3} />
                </mesh>
              ))}
              <mesh position={[r.x + (r.rot ? -0.7 : 0.7), 1.22, r.z + (r.rot ? -3.16 : 3.16)]} rotation={[0, r.rot, 0]}>
                <planeGeometry args={[1.0, 2.15]} />
                <meshStandardMaterial color="#6a4630" roughness={0.6} />
              </mesh>
              <mesh position={[r.x + (r.rot ? -5.8 : 5.8), 1.21, r.z + (r.rot ? -3.17 : 3.17)]} rotation={[0, r.rot, 0]}>
                <planeGeometry args={[3.0, 2.42]} />
                <meshStandardMaterial color="#e2ddd2" roughness={0.6} />
              </mesh>
            </>
          )}
          {/* kotak surat bernomor di tepi trotoar */}
          <Aset path={RP + "kotak_surat.glb"} position={[r.x + (r.rot ? 1.6 : -1.6), 0, r.z + (r.rot ? -9.7 : 9.7)]} rotation={[0, r.rot, 0]}>
            <NomorRumah no={r.no} />
          </Aset>
        </group>
      ))}
      {/* pagar kayu putih pembatas kavling */}
      {[-7.3, 9.2, 23.7].map((x, i) =>
        [4.6, 6.6, 8.6].map((z, j) => <Aset key={`${i}${j}`} path={RP + "pagar.glb"} position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]} />),
      )}
      {/* lampu jalan */}
      {[-10, 10, 30].map((x, i) => (
        <group key={i} position={[x, 0, 10.4]}>
          <mesh position={[0, 2.4, 0]} castShadow><cylinderGeometry args={[0.06, 0.08, 4.8, 12]} /><meshStandardMaterial color="#3a3c40" roughness={0.5} metalness={0.4} /></mesh>
          <mesh position={[0, 4.75, 0.45]} castShadow><boxGeometry args={[0.24, 0.12, 0.9]} /><meshStandardMaterial color="#3a3c40" roughness={0.5} metalness={0.4} /></mesh>
        </group>
      ))}
      <Pohon trees={L.trees} />
      <Semak spots={L.semak} />
      <Rumput f={f} spots={L.rumput} />
      <Bunga spots={L.bunga} />
      {/* bukit jauh di cakrawala */}
      {[-90, -30, 40, 100].map((x, i) => (
        <mesh key={i} position={[x, -8, -130 - i * 6]} scale={[70, 22 + i * 3, 24]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#8fa070" roughness={1} /></mesh>
      ))}
    </group>
  );
};

const nomorCache = new Map<number, THREE.CanvasTexture>();
/** plat nomor di ujung depan kotak surat (gag: No. 12 vs 13) */
export const NomorRumah: React.FC<{ no: number }> = ({ no }) => {
  let t = nomorCache.get(no);
  if (!t) {
    t = canvasTex(256, 256, (c) => {
      c.fillStyle = "#f4efe2";
      c.beginPath(); c.roundRect(8, 8, 240, 240, 36); c.fill();
      c.lineWidth = 10; c.strokeStyle = "#2a3a4a"; c.stroke();
      c.fillStyle = "#2a3a4a";
      c.font = "900 150px Arial Black, sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(String(no), 128, 140);
    });
    nomorCache.set(no, t);
  }
  return (
    <mesh position={[0, 1.06, 0.245]}>
      <planeGeometry args={[0.2, 0.2]} />
      <meshStandardMaterial map={t} roughness={0.6} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};
