/* Penyebar dekor generik (deterministik) — dari pola roy-sullivan/dekor.tsx tetapi tanpa prefiks kit tertulis keras. */
import React from "react";
import { KitProp } from "./kit3d";
import type { Vec3 } from "./types";

export const hash2 = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

/** [nama kit (relatif terhadap kitPrefix), skala min, skala maks, tint?] */
export type SebarItem = [name: string, smin: number, smax: number, tint?: string];

export const SebarKit: React.FC<{
  items: SebarItem[];
  n: number;
  area: [number, number, number, number]; // [x0, x1, z0, z1]
  seed: number;
  kitPrefix?: string; // mis. "kenney/furniture-kit/"
  y0?: number; // tinggi dasar
  yAt?: (x: number, z: number) => number;
  avoid?: (x: number, z: number) => boolean;
  tilt?: number; // miring acak (rad), bawaan 0,06
  shadowEvery?: number; // hanya tiap ke-N instance yang menembakkan bayangan (bawaan 3)
  f?: number; // frame (untuk ayunan)
  sway?: number; // amplitudo ayunan (rad) saat f diberikan; 0/undefined = diam
}> = ({ items, n, area, seed, kitPrefix = "", y0 = 0, yAt, avoid, tilt = 0.06, shadowEvery = 3, f, sway = 0 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const x = area[0] + hash2(i, seed) * (area[1] - area[0]), z = area[2] + hash2(i, seed + 1) * (area[3] - area[2]);
      if (avoid && avoid(x, z)) return null;
      const it = items[Math.floor(hash2(i, seed + 2) * items.length) % items.length];
      const k = it[1] + hash2(i, seed + 4) * (it[2] - it[1]);
      const p: Vec3 = [x, y0 + (yAt ? yAt(x, z) : 0), z];
      const r: Vec3 = [(hash2(i, seed + 6) - 0.5) * tilt, hash2(i, seed + 3) * 6.28, (hash2(i, seed + 7) - 0.5) * tilt];
      const s: Vec3 = [k * (0.92 + hash2(i, seed + 8) * 0.16), k * (0.92 + hash2(i, seed + 9) * 0.2), k * (0.92 + hash2(i, seed + 10) * 0.16)];
      const prop = <KitProp name={`${kitPrefix}${it[0]}`} p={sway && f !== undefined ? [0, 0, 0] : p} r={r} s={s} tint={it[3]} noShadow={i % shadowEvery !== 0} />;
      if (!sway || f === undefined) return React.cloneElement(prop, { key: i });
      // ayun lembut dari pangkal (tanaman tertiup angin), fase berbeda tiap instance
      return <group key={i} position={p} rotation={[Math.sin(f * 0.045 + i * 1.7) * sway * 0.6, 0, Math.sin(f * 0.038 + i * 2.3) * sway]}>{prop}</group>;
    })}
  </group>
);
