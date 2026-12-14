/* ================================================================== */
/* Linimasa narasi (murni, tanpa React) — STANDAR 13 Des 2026.          */
/*                                                                      */
/* Semua waktu adegan/kamera/aksi ditulis RELATIF terhadap kalimat,     */
/* bukan angka frame tetap, supaya tetap benar saat narasi dibuat ulang */
/* (tempo berubah). Contoh:                                             */
/*   const { ls, wf, di, akhir } = buatLinimasa(TIMING);                */
/*   di(3, 0.5)    -> tengah kalimat ke-3                               */
/*   di(3, 1, -6)  -> 6 frame sebelum kalimat ke-4 mulai                */
/*   wf(5, 2)      -> frame kata ke-2 (0-based) di kalimat ke-5         */
/* Hindari `ls(i) + 50`: bila kalimat i memendek jadi < 50 frame,       */
/* kunci itu melompati kalimat berikutnya (bug Lompat Bareng v2).       */
/* ================================================================== */

export type TimingData = { lineStarts: number[]; words: { from: number }[]; total: number };

export type Linimasa = {
  /** frame mulai kalimat ke-i */
  ls: (i: number) => number;
  /** frame akhir kalimat ke-i (= mulai kalimat berikutnya, atau total untuk kalimat terakhir) */
  akhir: (i: number) => number;
  /** panjang kalimat ke-i dalam frame (termasuk jeda sesudahnya) */
  panjang: (i: number) => number;
  /** frame kata ke-k (0-based) di kalimat ke-i */
  wf: (i: number, k: number) => number;
  /** titik relatif di kalimat ke-i: p = 0 awal, 0.5 tengah, 1 akhir; geser = frame tambahan */
  di: (i: number, p: number, geser?: number) => number;
  total: number;
};

export function buatLinimasa(t: TimingData): Linimasa {
  const L = t.lineStarts;
  const ls = (i: number) => L[i];
  const akhir = (i: number) => (i + 1 < L.length ? L[i + 1] : t.total);
  const panjang = (i: number) => akhir(i) - ls(i);
  const wf = (i: number, k: number) => {
    const a = ls(i), W = t.words.filter((w) => w.from >= a);
    return W[Math.min(k, W.length - 1)].from;
  };
  const di = (i: number, p: number, geser = 0) => Math.round(ls(i) + p * panjang(i) + geser);
  return { ls, akhir, panjang, wf, di, total: t.total };
}
