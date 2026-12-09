/* Linimasa "Rumah Pintar": semua aksi dikunci ke kata narasi (data/timing.json dari build_rumah_pintar.py). */
import TIMING from "./data/timing.json";

export type Kata = { w: string; from: number; to: number; line: number };
export const WORDS = TIMING.words as Kata[];
export const LS = TIMING.lineStarts as number[];
export const TOTAL: number = TIMING.total;
const nk = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** frame awal kata ke-`ke` di baris `line` yang diawali `awal` */
export const K = (line: number, awal: string, ke = 0): number => {
  const c = WORDS.filter((w) => w.line === line && nk(w.w).startsWith(awal));
  if (!c.length) throw new Error(`kata "${awal}" tidak ada di baris ${line}`);
  return c[Math.min(ke, c.length - 1)].from;
};
/** frame akhir kata */
export const KE = (line: number, awal: string): number => WORDS.filter((w) => w.line === line && nk(w.w).startsWith(awal))[0].to;
/** sedang bicara? (amplitudo mulut 0..1 untuk lipsync narator-tokoh) */
export const bicara = (f: number, line: number) =>
  WORDS.some((w) => w.line === line && f >= w.from && f < w.to) ? Math.abs(Math.sin(f * 1.3)) * 0.9 : 0;

/* jangkar cerita */
export const SLAM = 12; // pintu dibanting (SFX 0,40 dtk)
export const FB0 = LS[1] - 1; // kilas balik mulai ("Namanya Dimas")
export const FB1 = LS[4] - 2; // kembali ke saat ini ("Pintu terkunci")
