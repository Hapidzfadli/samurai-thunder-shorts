/* ================================================================== */
/* Tokoh sprite "Dimas Genteng": potongan gambar acuan pengguna        */
/* (public/sprites/dimas-genteng/*.png) sebagai kartu menghadap kamera */
/* di dunia 3D (gaya 2D-di-dunia-3D), + gerak hidup: bob, napas,       */
/* condong, goyang, lompat; varian berlumpur & basah; bayangan.        */
/* ================================================================== */
import React, { useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import INFO from "./data/sprite.json";

export type NamaSprite = string;
type Info = { w: number; h: number; kakiX: number; kakiY: number; mpp: number };
const DATA = INFO as unknown as Record<string, Info>;
const mpp = (n: string) => DATA[n]?.mpp ?? 0.0018;
/** siklus animasi 8 frame: mis. siklus("dimas_jalan", f, 12) -> "dimas_jalan3" (12 gambar/detik) */
export const siklus = (awalan: string, f: number, fps = 12, n = 8, ulang = true) => { const k = Math.floor((f / 30) * fps); return `${awalan}${(ulang ? k % n : Math.min(n - 1, Math.max(0, k))) + 1}`; };

/* ---- pemuat tekstur aman-Remotion (delayRender sampai gambar siap) + varian */
const imgCache = new Map<string, Promise<HTMLImageElement>>();
const muatGambar = (n: string) => {
  if (!imgCache.has(n)) imgCache.set(n, new Promise((ok, gagal) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = gagal; im.src = staticFile(`sprites/dimas-genteng/${n}.webp`); }));
  return imgCache.get(n)!;
};
const texCache = new Map<string, THREE.CanvasTexture>();
function buatTekstur(im: HTMLImageElement, varian: string) {
  const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height;
  const c = cv.getContext("2d")!; c.drawImage(im, 0, 0);
  c.globalCompositeOperation = "source-atop";
  if (varian === "lumpur") { // lumpur hanya menempel di bagian berpiksel (bawah lebih tebal) + tetesan
    const W = cv.width, H = cv.height;
    c.fillStyle = "rgba(94,64,36,0.55)"; c.fillRect(0, H * 0.62, W, H);
    for (let i = 0; i < 60; i++) { const x = ((i * 977) % 1000) / 1000 * W, y = H * (0.25 + ((i * 613) % 1000) / 1000 * 0.7); c.beginPath(); c.ellipse(x, y, W * (0.02 + (i % 5) * 0.012), H * (0.012 + (i % 3) * 0.01), i, 0, 7); c.fillStyle = i % 2 ? "rgba(90,60,32,0.85)" : "rgba(110,76,42,0.8)"; c.fill(); }
    for (let i = 0; i < 14; i++) { const x = W * (0.15 + (i / 14) * 0.7), y = H * (0.55 + (i % 4) * 0.06); c.fillStyle = "rgba(80,52,28,0.9)"; c.fillRect(x, y, W * 0.012, H * (0.05 + (i % 3) * 0.03)); }
  }
  if (varian === "basah") { // kilap air kebiruan + garis basah
    const g = c.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, "rgba(120,190,255,0.28)"); g.addColorStop(1, "rgba(60,110,190,0.18)"); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = "rgba(220,240,255,0.55)"; c.lineWidth = Math.max(2, cv.width * 0.008); for (let i = 0; i < 9; i++) { const x = cv.width * (0.2 + i * 0.07); c.beginPath(); c.moveTo(x, cv.height * 0.08); c.lineTo(x + cv.width * 0.01, cv.height * (0.25 + (i % 3) * 0.1)); c.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const imgSiap = new Map<string, HTMLImageElement>();
/** muat semua gambar sprite yang dipakai sekali di awal (satu delayRender) */
export function useMuatSprite(nama: string[]) {
  const [h] = useState(() => delayRender("sprite dimas-genteng"));
  const [siap, setSiap] = useState(false);
  React.useEffect(() => {
    Promise.all(nama.map((n) => muatGambar(n).then((im) => imgSiap.set(n, im)).catch(() => undefined))).then(() => { setSiap(true); continueRender(h); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return siap;
}
export function spriteTex(n: string, varian = ""): THREE.CanvasTexture | null {
  const key = n + "|" + varian;
  if (texCache.has(key)) return texCache.get(key)!;
  const im = imgSiap.get(n);
  if (!im) return null;
  const t = buatTekstur(im, varian); texCache.set(key, t); return t;
}
export const SEMUA_SPRITE = Object.keys(INFO);

/* ---- kartu sprite */
export type Gerak = { bob?: number; napas?: number; condong?: number; goyang?: number; lompat?: number; skala?: number; bayangan?: boolean };
export const Sprite: React.FC<{
  n: NamaSprite; position: Vec3; f: number; cermin?: boolean; arah?: number; hadap?: 1 | -1;
  varian?: "" | "lumpur" | "basah"; gerak?: Gerak; bayangan?: boolean; tetes?: boolean;
}> = ({ n, position, f, cermin = false, arah, hadap = 1, varian = "", gerak = {}, bayangan = true, tetes = false }) => {
  const camera = useThree((st) => st.camera);
  const tex = spriteTex(n, varian);
  const info = DATA[n] ?? { w: 400, h: 800, kakiX: 0.5, kakiY: 0, mpp: 0.0018 };
  const k = mpp(n) * (gerak.skala ?? 1);
  const W = info.w * k, H = info.h * k;
  const grp = useRef<THREE.Group>(null), kartu = useRef<THREE.Group>(null);
  const { mat, depth } = useMemo(() => ({
    mat: new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }),
    depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 }),
  }), []);
  if (tex && mat.map !== tex) { mat.map = tex; depth.map = tex; mat.needsUpdate = true; depth.needsUpdate = true; }
  const putar = () => {
    const toCam = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
    if (grp.current) grp.current.rotation.y = toCam;
    let balik = cermin;
    if (arah !== undefined) { const rel = Math.sin(arah - toCam); balik = (rel >= 0 ? 1 : -1) !== hadap; }
    if (kartu.current) kartu.current.scale.x = balik ? -1 : 1;
  };
  putar();
  useFrame(putar, 0);
  // gerak hidup: napas (skala Y kecil), bob langkah, condong, goyang kiri-kanan, lompat
  const napas = 1 + Math.sin(f * 0.13 + position[0]) * 0.012 * (gerak.napas ?? 1);
  const bob = (gerak.bob ?? 0) * Math.abs(Math.sin(f * 0.32));
  const goy = (gerak.goyang ?? 0) * Math.sin(f * 0.21 + position[2]);
  const ax = (info.kakiX - 0.5) * W, ay = info.kakiY * H;
  return (
    <group ref={grp} position={[position[0], position[1] + bob + (gerak.lompat ?? 0), position[2]]}>
      <group ref={kartu}>
        <group rotation={[0, 0, (gerak.condong ?? 0) + goy * 0.05]} scale={[2 - napas, napas, 1]}>
          <mesh material={mat} customDepthMaterial={depth} position={[-ax, H / 2 - ay, 0]} castShadow>
            <planeGeometry args={[W, H]} />
          </mesh>
        </group>
      </group>
      {bayangan && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012 - (gerak.lompat ?? 0) - bob, -0.04]} scale={[Math.max(0.6, W / H) * 1.1, 0.55, 1]}><circleGeometry args={[Math.min(0.32, H * 0.2), 28]} /><meshBasicMaterial color="#2a1c10" transparent opacity={0.34 / (1 + (gerak.lompat ?? 0) * 2)} depthWrite={false} /></mesh>}
      {tetes && Array.from({ length: 9 }, (_, i) => { const t = ((f * 0.07 + i * 0.37) % 1); return <mesh key={i} position={[Math.sin(i * 2.4) * W * 0.35, H * 0.95 - t * H * 0.95, 0.06 + Math.cos(i * 2.4) * 0.05]} scale={[0.02, 0.035, 0.02]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#bfe6ff" roughness={0.05} transparent opacity={0.85} /></mesh>; })}
    </group>
  );
};
