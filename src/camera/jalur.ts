/* ================================================================== */
/* Jalur kamera berkunci + penghalang dunia (murni, tanpa React).       */
/*                                                                      */
/* STANDAR 13 Des 2026: kunci kamera tiap video ditaruh di              */
/* `src/videos/<slug>/kamera.ts` (tanpa import React/three) dan         */
/* mengekspor KUNCI, camAt, TOTAL, halangan(f). Dengan begitu           */
/* `bash scripts/qa/cek_kamera.sh <slug>` bisa memeriksa jalur kamera   */
/* SEBELUM render: urutan kunci, kamera di dalam benda, kamera          */
/* menembus dinding ruang, di bawah tanah, dan kecepatan berlebih.      */
/* ================================================================== */

/** [frame, posX, posY, posZ, lookX, lookY, lookZ, fov, roll] */
export type KunciKamera = number[];
export type V3 = [number, number, number];

/** Interpolasi kubik monoton (PCHIP) per komponen: halus tanpa overshoot.
 *  Dua kunci berjarak 1 frame = potongan (cut) yang disengaja. */
export function splinePchip(keys: KunciKamera[], f: number): number[] {
  const n = keys.length;
  if (f <= keys[0][0]) return keys[0].slice(1);
  if (f >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (keys[i + 1][0] < f) i++;
  const h = keys[i + 1][0] - keys[i][0], t = (f - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
  const slope = (j: number, a: number) => (keys[a + 1][j] - keys[a][j]) / Math.max(1, keys[a + 1][0] - keys[a][0]);
  return keys[i].slice(1).map((_, c) => {
    const j = c + 1;
    const knot = (a: number) => {
      if (a <= 0 || a >= n - 1) return a <= 0 ? slope(j, 0) : slope(j, n - 2);
      const s0 = slope(j, a - 1), s1 = slope(j, a);
      if (s0 * s1 <= 0) return 0;
      const h0 = keys[a][0] - keys[a - 1][0], h1 = keys[a + 1][0] - keys[a][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      return (w1 + w2) / (w1 / s0 + w2 / s1);
    };
    const p1 = keys[i][j], p2 = keys[i + 1][j], m1 = knot(i) * h, m2 = knot(i + 1) * h;
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
  });
}

/**
 * Penghalang untuk QA kamera.
 *  - kotak padat  : kamera tidak boleh berada di dalamnya (rumah, papan, pohon besar).
 *  - ruang (ruang:true): kamera BOLEH di dalam (kabin, kamar), tapi tidak boleh menembus
 *    dindingnya tanpa potongan, dan tidak boleh terlalu dekat dinding.
 *  - silinderX    : silinder dengan sumbu sejajar x (badan pesawat, pipa, gerbong bulat).
 *  - tokoh        : silinder tegak (kartu tokoh RetroCard). Kamera tidak boleh menembus tokoh,
 *    dan tidak boleh lebih dekat dari `minJarak` (bawaan 1,2 m) KECUALI `closeUp: true`
 *    (close-up disengaja; batas turun ke 0,3 m). Isi `closeUp` per frame dari halangan(f).
 */
export type Halangan =
  | { nama: string; bentuk: "kotak"; min: V3; max: V3; ruang?: boolean }
  | { nama: string; bentuk: "silinderX"; pusat: V3; r: number; panjang: number; ruang?: boolean }
  | { nama: string; bentuk: "tokoh"; kaki: V3; tinggi: number; r: number; minJarak?: number; closeUp?: boolean; ruang?: false };

/** Batas dekat kamera ke tokoh: tanpa close-up / dengan close-up disengaja (meter). */
export const TOKOH_MIN = 1.2, TOKOH_CLOSEUP = 0.3;

/** Penghalang tokoh RetroCard: `kaki` = titik telapak di dunia, `tinggi` = tinggi kartu (m).
 *  Anak ±1,1 m, dewasa ±1,7 m. `closeUp` true pada frame yang memang close-up wajah. */
export function halanganTokoh(nama: string, kaki: V3, tinggi = 1.7, o: { closeUp?: boolean; minJarak?: number; r?: number } = {}): Halangan {
  return { nama, bentuk: "tokoh", kaki, tinggi, r: o.r ?? tinggi * 0.2, minJarak: o.minJarak, closeUp: o.closeUp };
}

/** Kotak badan RumahMinimalis (kit kampung-modern): W 7, D 6, tinggi 3,6/6,4 + dak. */
export function halanganRumah(nama: string, pos: V3, rotY: number, lantai: 1 | 2): Halangan {
  const H = (lantai === 2 ? 6.4 : 3.6) + 0.6;
  const depan = Math.abs(rotY - Math.PI) < 0.1; // menghadap -z
  const [z0, z1] = depan ? [pos[2] - 0.5, pos[2] + 5.5] : [pos[2] - 5.5, pos[2] + 0.5];
  return { nama, bentuk: "kotak", min: [pos[0] - 3.6, 0, z0], max: [pos[0] + 3.6, H, z1] };
}

/** Jarak bertanda dari titik ke permukaan halangan (< 0 = di dalam). */
export function jarakHalangan(h: Halangan, p: V3): number {
  if (h.bentuk === "kotak") {
    const d = [0, 1, 2].map((k) => Math.max(h.min[k] - p[k], p[k] - h.max[k]));
    const luar = Math.hypot(...d.map((v) => Math.max(v, 0)));
    return luar > 0 ? luar : Math.max(...d);
  }
  if (h.bentuk === "tokoh") {
    const dy = Math.max(h.kaki[1] - p[1], p[1] - (h.kaki[1] + h.tinggi));
    const dr = Math.hypot(p[0] - h.kaki[0], p[2] - h.kaki[2]) - h.r;
    const luar = Math.hypot(Math.max(dy, 0), Math.max(dr, 0));
    return luar > 0 ? luar : Math.max(dy, dr);
  }
  const dx = Math.abs(p[0] - h.pusat[0]) - h.panjang / 2;
  const dr = Math.hypot(p[1] - h.pusat[1], p[2] - h.pusat[2]) - h.r;
  const luar = Math.hypot(Math.max(dx, 0), Math.max(dr, 0));
  return luar > 0 ? luar : Math.max(dx, dr);
}
