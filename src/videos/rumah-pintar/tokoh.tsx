/* ================================================================== */
/* Tokoh "Rumah Pintar": kapsul 3D bergaris tinta + wajah 2D (gaya     */
/* acuan uji-acuan/Kapsul), dengan variasi: Dimas (hoodie, kacamata,   */
/* rambut acak) dan Pak Tetangga (kaos oblong, perut buncit, peci,     */
/* kumis). Pose: jalan/lari, joget, duduk mengetik, tangan bebas.      */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { canvasTex } from "../uji-acuan/kit";

/* garis tinta (hull terbalik) & material toon — salinan lokal dari uji-acuan lama */
const INK = new THREE.MeshBasicMaterial({ color: "#14100c", side: THREE.BackSide });
const Inked: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; k?: number; ky?: number; position?: Vec3; rotation?: Vec3; scale?: Vec3 }> = ({ geo, mat, k = 1.07, ky, position, rotation, scale }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh geometry={geo} material={mat} castShadow receiveShadow />
    <mesh geometry={geo} material={INK} scale={[k, ky ?? k, k]} />
  </group>
);
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const toonMat = (c: string, r = 0.75) => { const k = c + r; if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r })); return matCache.get(k)!; };

export type Ekspresi = "datar" | "sombong" | "senang" | "kaget" | "marah" | "panik";

type Wajah = { expr: Ekspresi; mouth: number; blink: boolean; kacamata?: boolean; kumis?: boolean; lirik?: number };
const cacheWajah = new Map<string, THREE.CanvasTexture>();
/** wajah 2D (256 px): alis, mata (lirik kiri/kanan), mulut bicara, kacamata & kumis opsional */
export function texWajah(w: Wajah) {
  const lirik = Math.round((w.lirik ?? 0) * 4) / 4;
  const key = `${w.expr}${Math.round(w.mouth * 3)}${w.blink}${w.kacamata}${w.kumis}${lirik}`;
  const hit = cacheWajah.get(key);
  if (hit) return hit;
  const t = canvasTex(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.strokeStyle = c.fillStyle = "#1b1410";
    c.lineCap = "round";
    c.lineJoin = "round";
    const e = w.expr;
    // alis
    c.lineWidth = 11;
    const bl = e === "sombong" ? [70, 92, 112, 98] : e === "kaget" || e === "panik" ? [70, 74, 112, 68] : e === "marah" ? [70, 78, 114, 96] : [72, 90, 112, 88];
    const br = e === "sombong" ? [144, 80, 186, 74] : e === "kaget" || e === "panik" ? [144, 68, 186, 74] : e === "marah" ? [142, 96, 186, 78] : [144, 88, 184, 90];
    [bl, br].forEach((b) => { c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[2], b[3]); c.stroke(); });
    // mata
    const dx = lirik * 7;
    [[92, 122], [164, 122]].forEach(([x, y]) => {
      if (w.blink || e === "senang") { c.lineWidth = 8; c.beginPath(); c.arc(x, y + 4, 14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); return; }
      if (e === "sombong") { c.lineWidth = 8; c.beginPath(); c.moveTo(x - 17, y); c.lineTo(x + 17, y); c.stroke(); c.beginPath(); c.arc(x + dx, y, 9, 0, Math.PI); c.fill(); return; }
      if (e === "kaget" || e === "panik") {
        c.lineWidth = 6; c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(x, y, 17, 20, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = "#1b1410"; c.beginPath(); c.ellipse(x + dx, y + 2, 7, 8, 0, 0, Math.PI * 2); c.fill(); return;
      }
      const r = 10;
      c.beginPath(); c.ellipse(x + dx, y, r, r * 1.25, 0, 0, Math.PI * 2); c.fill();
    });
    // kacamata bingkai tebal
    if (w.kacamata) {
      c.lineWidth = 7;
      c.strokeStyle = "#20160f";
      [[92, 122], [164, 122]].forEach(([x, y]) => { c.beginPath(); c.roundRect(x - 30, y - 24, 60, 46, 12); c.stroke(); });
      c.beginPath(); c.moveTo(122, 118); c.quadraticCurveTo(128, 112, 134, 118); c.stroke();
      c.globalAlpha = 0.35; c.fillStyle = "#ffffff"; c.fillRect(70, 104, 14, 6); c.fillRect(142, 104, 14, 6); c.globalAlpha = 1;
      c.fillStyle = c.strokeStyle = "#1b1410";
    }
    // kumis
    if (w.kumis) {
      c.fillStyle = "#2a1c12";
      c.beginPath(); c.moveTo(128, 160); c.quadraticCurveTo(98, 150, 86, 172); c.quadraticCurveTo(108, 166, 128, 172); c.quadraticCurveTo(148, 166, 170, 172); c.quadraticCurveTo(158, 150, 128, 160); c.fill();
      c.fillStyle = "#1b1410";
    }
    // mulut
    c.lineWidth = 8;
    const my = w.kumis ? 188 : 180;
    if (w.mouth > 0.15) {
      c.fillStyle = "#3a1a14";
      c.beginPath(); c.ellipse(128, my, 22, 6 + w.mouth * 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if (e === "sombong") { c.beginPath(); c.moveTo(108, my); c.quadraticCurveTo(140, my + 6, 156, my - 12); c.stroke(); }
    else if (e === "senang") { c.fillStyle = "#3a1a14"; c.beginPath(); c.arc(128, my - 18, 28, Math.PI * 0.12, Math.PI * 0.88); c.closePath(); c.fill(); c.stroke(); }
    else if (e === "kaget") { c.fillStyle = "#3a1a14"; c.beginPath(); c.ellipse(128, my, 13, 18, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    else if (e === "panik") { c.beginPath(); c.moveTo(104, my + 4); for (let i = 0; i < 6; i++) c.lineTo(108 + i * 8, my + (i % 2 ? -6 : 4)); c.stroke(); }
    else if (e === "marah") { c.beginPath(); c.moveTo(106, my + 6); c.quadraticCurveTo(128, my - 8, 150, my + 6); c.stroke(); }
    else { c.beginPath(); c.moveTo(110, my); c.lineTo(146, my); c.stroke(); }
  });
  cacheWajah.set(key, t);
  return t;
}

const GEO = {
  body: new THREE.CapsuleGeometry(0.22, 0.36, 8, 20),
  head: new THREE.SphereGeometry(0.25, 28, 20),
  limb: new THREE.CylinderGeometry(0.032, 0.032, 1, 10),
  hand: new THREE.SphereGeometry(0.05, 12, 8),
  face: new THREE.PlaneGeometry(0.42, 0.42),
  hood: new THREE.TorusGeometry(0.2, 0.07, 10, 24),
  hair: new THREE.SphereGeometry(0.1, 12, 8),
  peci: new THREE.CylinderGeometry(0.2, 0.21, 0.16, 24),
  shoe: new THREE.SphereGeometry(0.07, 12, 8),
  drop: new THREE.SphereGeometry(0.025, 8, 6),
};

export type Pose = {
  /** fase langkah (radian), -1 = berdiri */
  walk?: number;
  /** 0..1: amplitudo ayunan (1 = lari) */
  run?: number;
  /** lengan kiri/kanan: angkat ke depan (radian) & buka ke samping (radian) */
  armL?: [number, number];
  armR?: [number, number];
  /** joget: fase (radian) — pinggul goyang + lengan bergantian naik */
  dance?: number;
  /** duduk (tanpa kaki, badan lebih rendah) */
  sit?: boolean;
  /** condong badan ke depan (radian) */
  lean?: number;
  /** tengok kepala (radian) */
  look?: number;
  /** pegas squash/stretch (1 = netral) */
  squash?: number;
  /** loncatan vertikal (m) */
  hop?: number;
};

export type Gaya = "dimas" | "tetangga";
const WARNA: Record<Gaya, { body: string; limb: string; shoe: string }> = {
  dimas: { body: "#3f6f8a", limb: "#2b2d36", shoe: "#e9e4da" },
  tetangga: { body: "#f1ede2", limb: "#5a3e2c", shoe: "#2a1e16" },
};

/** satu tokoh kapsul. `basah` menambah tetes air menetes di badan. */
export const Tokoh: React.FC<{ gaya: Gaya; position: Vec3; rotY?: number; pose?: Pose; wajah: Omit<Wajah, "kacamata" | "kumis">; basah?: number; f?: number }> = ({ gaya, position, rotY = 0, pose = {}, wajah, basah = 0, f = 0 }) => {
  const W = WARNA[gaya];
  const isT = gaya === "tetangga";
  const faceMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: texWajah({ ...wajah, kacamata: !isT, kumis: isT }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    [wajah.expr, wajah.mouth, wajah.blink, wajah.lirik, isT], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const body = toonMat(W.body, isT ? 0.85 : 0.7);
  const limb = toonMat(W.limb, 0.8);
  const skin = toonMat("#fbf7ee", 0.6);
  const w = pose.walk ?? -1;
  const amp = 0.55 + (pose.run ?? 0) * 0.5;
  const sw = w >= 0 ? Math.sin(w) * amp : 0;
  const lift = w >= 0 ? Math.abs(Math.cos(w)) * (0.04 + (pose.run ?? 0) * 0.08) : 0;
  const d = pose.dance;
  const hip = d !== undefined ? Math.sin(d) * 0.12 : 0;
  const bounce = d !== undefined ? Math.abs(Math.sin(d)) * 0.05 : 0;
  const sq = pose.squash ?? 1;
  const armL = pose.armL ?? (d !== undefined ? [2.4 + Math.sin(d) * 0.6, 0.5] : [sw * 0.8, 0.25]);
  const armR = pose.armR ?? (d !== undefined ? [2.4 - Math.sin(d) * 0.6, 0.5] : [-sw * 0.8, 0.25]);
  const sit = !!pose.sit;
  const y0 = sit ? -0.32 : 0;
  return (
    <group position={[position[0], position[1] + lift + bounce + (pose.hop ?? 0), position[2]]} rotation={[0, rotY, 0]}>
      {!sit && (
        <group position={[hip * 0.3, 0, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.09, 0.42, 0]} rotation={[s * sw, 0, 0]}>
              <Inked geo={GEO.limb} mat={limb} k={1.5} ky={1.03} position={[0, -0.21, 0]} scale={[1.1, 0.42, 1.1]} />
              <Inked geo={GEO.shoe} mat={toonMat(W.shoe, 0.6)} k={1.12} position={[0, -0.42, 0.04]} scale={[1, 0.6, 1.4]} />
            </group>
          ))}
        </group>
      )}
      <group position={[hip, 0.8 + y0, 0]} rotation={[pose.lean ?? 0, 0, (w >= 0 ? Math.sin(w) * 0.04 : 0) - hip * 0.6]} scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
        <Inked geo={GEO.body} mat={body} k={1.06} scale={isT ? [1.22, 1.0, 1.2] : [1, 1, 1]} />
        {isT && <Inked geo={GEO.head} mat={body} k={1.04} position={[0, -0.08, 0.1]} scale={[0.95, 0.85, 0.75]} />}
        {/* lengan: grup di bahu, berayun ke depan (X) dan membuka ke samping (Z) */}
        {([[-1, armL], [1, armR]] as [number, [number, number]][]).map(([s, a]) => (
          <group key={s} position={[s * (isT ? 0.28 : 0.24), 0.16, 0.02]} rotation={[-a[0], 0, s * a[1]]}>
            <Inked geo={GEO.limb} mat={isT ? skin : body} k={1.5} ky={1.03} position={[0, -0.2, 0]} scale={[isT ? 1 : 1.6, 0.4, isT ? 1 : 1.6]} />
            <Inked geo={GEO.hand} mat={skin} k={1.12} position={[0, -0.41, 0]} />
          </group>
        ))}
        <group position={[0, 0.58, 0]} rotation={[0, pose.look ?? 0, 0]}>
          <Inked geo={GEO.head} mat={skin} k={1.05} />
          <mesh geometry={GEO.face} material={faceMat} position={[0, 0.0, 0.252]} />
          {isT ? (
            <Inked geo={GEO.peci} mat={toonMat("#1c1a1e", 0.6)} k={1.06} position={[0, 0.2, -0.01]} rotation={[-0.08, 0, 0]} />
          ) : (
            <>
              {/* rambut acak 7 gumpal + tudung hoodie di tengkuk */}
              {[[0, 0.21, -0.02, 1.4], [-0.12, 0.18, 0.04, 1.0], [0.12, 0.19, 0.02, 1.05], [-0.06, 0.2, 0.12, 0.85], [0.07, 0.22, 0.1, 0.8], [-0.17, 0.1, -0.05, 0.8], [0.17, 0.11, -0.06, 0.8]].map(([x, y, z, s], i) => (
                <Inked key={i} geo={GEO.hair} mat={toonMat("#2a1d16", 0.8)} k={1.08} position={[x, y, z]} scale={[s, s * 0.8, s]} />
              ))}
              <Inked geo={GEO.hood} mat={body} k={1.06} position={[0, -0.22, -0.12]} rotation={[1.2, 0, 0]} />
            </>
          )}
        </group>
        {/* tetes air saat basah: jatuh berulang dari kepala & bahu */}
        {basah > 0 &&
          Array.from({ length: 10 }, (_, i) => {
            const p = ((f * 0.06 + i * 0.37) % 1);
            const x = Math.sin(i * 2.3) * 0.22, z = 0.12 + Math.cos(i * 1.7) * 0.08;
            return <mesh key={i} geometry={GEO.drop} position={[x, 0.75 - p * 1.4, z]} scale={[basah, basah * (1 + p), basah]}><meshStandardMaterial color="#9fd4ff" roughness={0.05} transparent opacity={0.8 * (1 - p)} /></mesh>;
          })}
      </group>
      {!sit && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012 - lift - bounce - (pose.hop ?? 0), 0]}>
          <circleGeometry args={[isT ? 0.4 : 0.34, 24]} />
          <meshBasicMaterial color="#2a1c10" transparent opacity={0.35 / (1 + (pose.hop ?? 0) * 3)} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
