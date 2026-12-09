/* ================================================================== */
/* Pustaka GERAKAN tokoh ilustrasi 2D (tokoh2d.tsx) + LEMBAR GERAKAN.   */
/* Satu fungsi gerakan dipakai dua tempat yang sama persis:             */
/*  - adegan video:  <Kapsul s={{ ...TOKOH, ...gerakDi(MENCUCI, f, f0) }} .../> */
/*  - lembar QA:     <LembarGerakan tokoh={TOKOH} gerakan={[MENCUCI, ...]} />  */
/* Gerakan baru dibuat SEPERLUNYA dari "Daftar Gerakan" papan cerita     */
/* (rules/README.md Alur Produksi langkah 2) lalu disetujui di lembar.   */
/* Konvensi pose (radian, ditambahkan ke pose dasar): armR + = lengan    */
/* kanan naik/keluar, armL − = lengan kiri naik/keluar; armL + / armR − */
/* = lengan menyilang ke depan badan; legL/legR = ayun kaki; elbow =    */
/* tekuk siku; bob piksel kanvas (− = naik, maks ±40 agar tak terpotong). */
/* ================================================================== */
import React from "react";
import { AbsoluteFill } from "remotion";
import { gambarTokoh, poseDari } from "./tokoh2d";
import type { Soldier } from "./tokoh";
import { fontFamily } from "./kit";

export type Gerakan = {
  nama: string;
  ket: string; // apa yang terlihat (untuk lembar & papan cerita)
  durasi: number; // frame per siklus @30 fps
  ulang: boolean; // true = siklus berulang (jalan, mencuci); false = sekali (lompat)
  /** t = 0..1 dalam satu siklus -> tambahan data tokoh (pose, ekspresi, mulut, aksesori) + angkat (meter, untuk posisi kartu) */
  f: (t: number) => Partial<Soldier> & { angkat?: number };
};

const TAU = Math.PI * 2;
const sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** data tokoh untuk frame `f` sebuah gerakan yang dimulai di `f0` */
export function gerakDi(g: Gerakan, f: number, f0 = 0): Partial<Soldier> & { angkat?: number } {
  const u = (f - f0) / g.durasi;
  return g.f(g.ulang ? ((u % 1) + 1) % 1 : Math.max(0, Math.min(1, u)));
}

/* ---------------------------------------------------------------- gerakan dasar */
export const JALAN: Gerakan = { nama: "jalan", ket: "kaki & lengan berayun bergantian, badan naik-turun", durasi: 24, ulang: true, f: (t) => ({ walk: t * TAU }) };
export const LARI: Gerakan = {
  nama: "lari", ket: "langkah lebar, siku menekuk, badan memantul", durasi: 14, ulang: true,
  f: (t) => { const w = Math.sin(t * TAU); return { pose: { legL: w * 0.75, legR: -w * 0.75, armL: -w * 0.7, armR: w * 0.7, elbowL: 0.9, elbowR: -0.9, bob: -Math.abs(Math.cos(t * TAU)) * 22 } }; },
};
export const LAMBAI: Gerakan = { nama: "lambai", ket: "tangan kanan terangkat melambai kiri-kanan", durasi: 20, ulang: true, f: (t) => ({ wave: 0.85, pose: { armR: Math.sin(t * TAU) * 0.25, elbowR: Math.sin(t * TAU) * 0.5 }, expr: "senang" }) };
export const TUNJUK: Gerakan = { nama: "tunjuk", ket: "lengan kanan lurus ke samping, sedikit menghentak", durasi: 20, ulang: false, f: (t) => ({ pose: { armR: 1.25 * sm(t / 0.3) + 0.08 * Math.sin(Math.min(1, t / 0.5) * Math.PI), elbowR: 0.25 } }) };
export const KAGET: Gerakan = {
  nama: "kaget", ket: "badan tersentak naik, kedua lengan terbuka, mata membesar", durasi: 18, ulang: false,
  f: (t) => { const k = Math.sin(Math.min(1, t / 0.4) * Math.PI) * (1 - t * 0.5); return { expr: "kaget", mouth: 0.8, pose: { armL: -0.9 * sm(t / 0.2), armR: 0.9 * sm(t / 0.2), bob: -26 * k } }; },
};
export const LOMPAT: Gerakan = {
  nama: "lompat", ket: "ancang (jongkok) → tolak → melayang (kaki ditekuk) → mendarat (amblas sedikit)", durasi: 24, ulang: false,
  f: (t) => {
    const ancang = t < 0.2 ? sm(t / 0.2) : 1 - sm((t - 0.2) / 0.08), udara = t > 0.25 && t < 0.8 ? Math.sin(((t - 0.25) / 0.55) * Math.PI) : 0, darat = t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) : 0;
    return { angkat: udara * 0.6, expr: "senang", pose: { bob: 18 * ancang + 14 * darat, legL: 0.5 * udara, legR: -0.5 * udara, armL: -1.2 * udara, armR: 1.2 * udara } };
  },
};
/** contoh gerakan khusus cerita: mencuci baju di ember (menggosok bergantian, badan ikut bergoyang) */
export const MENCUCI: Gerakan = {
  nama: "mencuci", ket: "kedua tangan menggosok di depan badan bergantian, bahu ikut bergoyang", durasi: 16, ulang: true,
  f: (t) => { const g = Math.sin(t * TAU); return { ember: false, expr: "datar", pose: { armL: 1.05 + 0.32 * g, armR: -1.05 + 0.32 * g, elbowL: -1.25 - 0.2 * g, elbowR: 1.25 - 0.2 * g, bob: 10 + 6 * Math.abs(g) } }; },
};
export const GERAKAN_DASAR = [JALAN, LARI, LAMBAI, TUNJUK, KAGET, LOMPAT];

/* ---------------------------------------------------------------- lembar gerakan (QA & persetujuan) */
const CW = 768, CH = 1152, PX = 1.62 / 960;
/** satu baris per gerakan, `n` frame contoh sepanjang satu siklus; garis tanah + label nama & keterangan */
export const LembarGerakan: React.FC<{ judul: string; tokoh: Soldier; gerakan: Gerakan[]; n?: number; skala?: number }> = ({ judul, tokoh, gerakan, n = 6, skala = 0.26 }) => {
  const w = CW * skala, h = CH * skala;
  return (
    <AbsoluteFill style={{ background: "#eadcc2", fontFamily, padding: 30 }}>
      <div style={{ fontSize: 44, fontWeight: 800, color: "#2a1c10", marginBottom: 10 }}>{judul}</div>
      {gerakan.map((g) => {
        const sampel = (i: number) => g.f(g.ulang ? i / n : i / (n - 1));
        const ruangAtas = Math.max(0, ...Array.from({ length: n }, (_, i) => ((sampel(i).angkat ?? 0) / PX) * skala));
        return (
        <div key={g.nama} style={{ display: "flex", alignItems: "flex-end", borderBottom: "4px solid #c8b08a", marginBottom: 6, paddingTop: ruangAtas }}>
          <div style={{ width: 300, paddingBottom: 30 }}>
            <div style={{ fontSize: 34, fontWeight: 800, color: "#2a1c10" }}>{g.nama}</div>
            <div style={{ fontSize: 20, color: "#5a4630", lineHeight: 1.25 }}>{g.ket}</div>
            <div style={{ fontSize: 18, color: "#8a7050" }}>{g.durasi} frame · {g.ulang ? "berulang" : "sekali"}</div>
          </div>
          {Array.from({ length: n }, (_, i) => {
            const d = sampel(i);
            const s: Soldier = { ...tokoh, ...d, pose: { ...(d.pose ?? {}) } };
            const naik = ((d.angkat ?? 0) / PX) * skala;
            return (
              <canvas key={i} width={CW} height={CH} style={{ width: w, height: h, marginRight: 6, transform: `translateY(${-naik}px)` }}
                ref={(cv) => { if (cv) gambarTokoh(cv.getContext("2d")!, s, poseDari(s, 0.15)); }} />
            );
          })}
        </div>
        );
      })}
    </AbsoluteFill>
  );
};
