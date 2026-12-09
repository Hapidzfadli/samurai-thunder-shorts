/* ================================================================== */
/* KATALOG KIT 3D: lembar acuan isi kit (karakter beranimasi, kota,    */
/* interior, kendaraan, makanan, alam). Setiap sel di-skala otomatis   */
/* agar muat. Dipakai untuk memilih aset sebelum membangun adegan.     */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Kit3DProvider, KitActor, KitProp, CinePost } from "../engine";
import { useKit } from "../engine/kit3d";
import type { Vec3 } from "../engine";

export type Cell = { name: string; label?: string; clip?: string };
const W = 1080, H = 1920;

/** ukuran & titik dasar aset (pose statis) untuk skala otomatis */
const useFit = (name: string, box: number) => {
  const a = useKit(name);
  return useMemo(() => {
    const b = new THREE.Box3().setFromObject(a.scene);
    const sz = b.getSize(new THREE.Vector3());
    const k = box / Math.max(sz.x, sz.y * 0.8, sz.z, 1e-3);
    const c = b.getCenter(new THREE.Vector3());
    return { k, off: [-c.x * k, -b.min.y * k, -c.z * k] as Vec3 };
  }, [a, box]);
};

const Item: React.FC<{ c: Cell; at: Vec3; box: number; f: number }> = ({ c, at, box, f }) => {
  const { k, off } = useFit(c.name, box);
  const p: Vec3 = [at[0] + off[0], at[1] + off[1], at[2] + off[2]];
  const r: Vec3 = [0, c.clip ? 0.35 : -0.6 + f * 0.004, 0];
  return c.clip ? <KitActor name={c.name} p={p} r={r} s={k} play={{ clip: c.clip, t: f / 60 }} /> : <KitProp name={c.name} p={p} r={r} s={k} />;
};

export const KatalogGrid: React.FC<{ title: string; cells: Cell[]; cols?: number; bg?: string }> = ({ title, cells, cols = 4, bg = "#e9e4da" }) => {
  const f = useCurrentFrame();
  const rows = Math.ceil(cells.length / cols);
  const cw = 2.0, chh = 2.65; // lebar & tinggi sel (unit dunia)
  const visW = cols * cw, visH = visW / (W / H);
  const top = visH / 2 - 1.6; // sisakan ruang judul
  const pos = (i: number): Vec3 => [(-(cols - 1) / 2 + (i % cols)) * cw, top - (Math.floor(i / cols) + 1) * chh, 0];
  const fov = 30, dist = visH / 2 / Math.tan((fov / 2) * Math.PI / 180);
  const urls = [...new Set(cells.map((c) => c.name))];
  return (
    <AbsoluteFill style={{ background: bg }}>
      <ThreeCanvas width={W} height={H} shadows dpr={1} camera={{ fov, near: 1, far: 200, position: [0, 0.6, dist] }}>
        <color attach="background" args={[bg]} />
        <mesh position={[0, 0, -4]}><planeGeometry args={[80, 80]} /><meshBasicMaterial color={bg} toneMapped={false} /></mesh>
        <hemisphereLight args={["#fff6e8", "#8a7f74", 1.4]} />
        <directionalLight position={[6, 12, 10]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={14} shadow-camera-bottom={-14} />
        <directionalLight position={[-8, 4, -6]} intensity={0.7} color="#bcd4ff" />
        <Kit3DProvider urls={urls}>
          {cells.map((c, i) => {
            const at = pos(i);
            return (
              <group key={i}>
                <mesh position={[at[0], at[1] - 0.02, at[2]]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.85, 32]} /><meshStandardMaterial color="#d6cfc2" /></mesh>
                <Item c={c} at={at} box={1.45} f={f} />
              </group>
            );
          })}
        </Kit3DProvider>
        <CinePost look={{ exposure: 1.0, env: 0.5, ao: 1.0, aoRadius: 0.6, bloom: 0 }} />
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 40, left: 0, right: 0, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 54, color: "#2a2220" }}>{title}</div>
      {cells.map((c, i) => {
        const at = pos(i);
        const x = W / 2 + (at[0] / visW) * W, y = H / 2 - ((at[1] - 0.6) / visH) * H + 30;
        return <div key={i} style={{ position: "absolute", left: x - 130, width: 260, top: y, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 22, color: "#4a3f3a" }}>{c.label ?? c.name.split("/").pop()}{c.clip ? ` · ${c.clip}` : ""}</div>;
      })}
      <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, textAlign: "center", fontFamily: "Inter, sans-serif", fontSize: 22, color: "#6a5f5a" }}>Kenney · CC0</div>
    </AbsoluteFill>
  );
};

const MC = "kenney/mini-characters/";
const CHAR_CLIPS = ["idle", "walk", "sprint", "jump", "sit", "pick-up", "emote-yes", "emote-no", "interact-right", "holding-both", "die", "attack-kick-right", "fall", "drive", "crouch", "attack-melee-right"];
const CHARS = ["character-male-a", "character-male-b", "character-male-c", "character-male-d", "character-male-e", "character-male-f", "character-male-g", "character-female-a", "character-female-b", "character-female-c", "character-female-d", "character-female-e", "character-female-f", "character-worker", "character-soldier", "character-robot"];
export const KatalogKarakter: React.FC = () => (
  <KatalogGrid title="KIT KARAKTER · 32 ANIMASI" cells={CHARS.map((c, i) => ({ name: MC + c, label: c.replace("character-", ""), clip: CHAR_CLIPS[i] }))} />
);

import MANIFEST from "./manifest.json";
const KIT_TITLES: Record<string, string> = {
  "city-kit-commercial": "KOTA · KOMERSIAL", "city-kit-suburban": "KOTA · PERUMAHAN", "city-kit-industrial": "KOTA · INDUSTRI", "city-kit-roads": "KOTA · JALAN",
  "building-kit": "BANGUNAN MODULAR", "retro-urban-kit": "URBAN RETRO", "car-kit": "KENDARAAN", "furniture-kit": "INTERIOR & PERABOT",
  "food-kit": "MAKANAN", "survival-kit": "PROPERTI SURVIVAL", "nature-kit": "ALAM", "mini-shop": "TOKO MINI", "blocky-characters": "KARAKTER BLOK",
};
/** sampel merata `n` aset dari satu kit */
const sample = (kit: string, n: number) => {
  const all = (MANIFEST as Record<string, string[]>)[kit] ?? [];
  if (all.length <= n) return all;
  return Array.from({ length: n }, (_, i) => all[Math.floor((i * all.length) / n)]);
};
export const KatalogKit: React.FC<{ kit: string }> = ({ kit }) => (
  <KatalogGrid title={`${KIT_TITLES[kit] ?? kit} (${((MANIFEST as Record<string, string[]>)[kit] ?? []).length})`} cols={5}
    cells={sample(kit, 30).map((n) => ({ name: `kenney/${kit}/${n}${kit === "nature-kit" || kit === "furniture-kit" ? "" : ""}`, label: n }))} />
);
export const KIT_LIST = Object.keys(KIT_TITLES);
