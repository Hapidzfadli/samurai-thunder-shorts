/* ================================================================== */
/* PAKAIAN & AKSESORI tokoh drawRetro (STANDAR 13 Des 2026)             */
/*  - aksesori berslot: kepala, wajah, leher, badan, pinggang, tangan,  */
/*    kaki, punggung — digambar tampak depan, belakang, dan samping      */
/*  - motif kain: garis, kotak, batik (parang), kawung, bunga, loreng    */
/*  - kondisi kain: basah, lumpur, debu, sobek, gosong (0..1)            */
/*  - tulisan di kaos (gag teks diegetik)                                */
/* Semua gaya tinta tebal sama dengan badan. Dipanggil dari drawRetro.  */
/* ================================================================== */
import type { RetroParams } from "./drawRetro";

type Pt = [number, number];
const INK = "#22160f";
const hex = (c: string): number[] => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) return m[1].split(",").slice(0, 3).map((v) => parseFloat(v)); let h = c.replace("#", ""); if (h.length === 3) h = h.split("").map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const rgb = (a: number[]) => `rgb(${a.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(",")})`;
const mix = (a: string, b: string, k: number) => { const A = hex(a), B = hex(b); return rgb(A.map((v, i) => v + (B[i] - v) * k)); };
const lite = (c: string, k: number) => mix(c, "#ffffff", k);
const dark = (c: string, k: number) => mix(c, "#2a1630", k);
const terang = (c: string) => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const rng = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/* ------------------------------------------------------------------ tipe */
export type JenisAks =
  // wajah
  | "masker" | "kacamataHitam" | "kacamataBaca" | "plester"
  // leher
  | "handuk" | "idKantor" | "kamera" | "stetoskop" | "syal" | "kalung"
  // badan
  | "rompiProyek" | "rompiSatpam" | "jaketOjol" | "jaket" | "jasLab" | "sarungSelempang" | "taliSilang" | "kantongDada"
  // pinggang
  | "tasPinggang" | "sarung" | "kunciGantung" | "kantongPeluru"
  // tangan
  | "jamTangan" | "gelang" | "benderaLengan"
  // kaki
  | "sandal" | "sepatuBot" | "sepatuSekolah"
  // punggung
  | "ransel" | "tasSelempang" | "kotakOjol"
  // kepala
  | "helmProyek" | "helmMotor";
export type SlotAks = "kepala" | "wajah" | "leher" | "badan" | "pinggang" | "tangan" | "kaki" | "punggung";
export const SLOT_AKS: Record<JenisAks, SlotAks> = {
  masker: "wajah", kacamataHitam: "wajah", kacamataBaca: "wajah", plester: "wajah",
  handuk: "leher", idKantor: "leher", kamera: "leher", stetoskop: "leher", syal: "leher", kalung: "leher",
  rompiProyek: "badan", rompiSatpam: "badan", jaketOjol: "badan", jaket: "badan", jasLab: "badan", sarungSelempang: "badan", taliSilang: "badan", kantongDada: "badan",
  tasPinggang: "pinggang", sarung: "pinggang", kunciGantung: "pinggang", kantongPeluru: "pinggang",
  jamTangan: "tangan", gelang: "tangan", benderaLengan: "tangan",
  sandal: "kaki", sepatuBot: "kaki", sepatuSekolah: "kaki",
  ransel: "punggung", tasSelempang: "punggung", kotakOjol: "punggung",
  helmProyek: "kepala", helmMotor: "kepala",
};
export const SEMUA_AKS = Object.keys(SLOT_AKS) as JenisAks[];
/** Aksesori: nama saja ("masker") atau dengan warna ({ jenis: "ransel", warna: "#3a7ac0" }). */
export type AksItem = JenisAks | { jenis: JenisAks; warna?: string };
export type Motif = "polos" | "garis" | "kotak" | "batik" | "kawung" | "bunga" | "loreng";
export const MOTIF: readonly Motif[] = ["polos", "garis", "kotak", "batik", "kawung", "bunga", "loreng"] as const;
/** Kondisi kain 0..1 (berubah sesuai alur: pakai kondisiAt() dari kostum.ts). */
export type Kondisi = { basah?: number; lumpur?: number; debu?: number; sobek?: number; gosong?: number };

const WARNA_AKS: Partial<Record<JenisAks, string>> = {
  masker: "#a8d8ea", handuk: "#f2f0e8", idKantor: "#2f6db5", syal: "#c0392b", kalung: "#d8b050",
  rompiProyek: "#f07a1e", rompiSatpam: "#22283a", jaketOjol: "#1fa84a", jaket: "#3a4a6a", jasLab: "#f6f6f2", sarungSelempang: "#7a2a3a",
  tasPinggang: "#2a2a30", sarung: "#3a5a7a", jamTangan: "#2a2a30", gelang: "#c8506a",
  sandal: "#2f6db5", sepatuBot: "#2b2b30", ransel: "#c0392b", tasSelempang: "#6a4a32", kotakOjol: "#1fa84a",
  helmProyek: "#f2c21a", helmMotor: "#2a2a30",
  taliSilang: "#5a4228", kantongDada: "", kantongPeluru: "#4a4028", benderaLengan: "#d0242c",
};
export const daftarAks = (p: RetroParams): Map<JenisAks, string> => {
  const m = new Map<JenisAks, string>();
  for (const a of p.aksesori ?? []) { const j = typeof a === "string" ? a : a.jenis; m.set(j, (typeof a === "string" ? undefined : a.warna) ?? WARNA_AKS[j] ?? "#888888"); }
  return m;
};
const LENGAN: JenisAks[] = ["jasLab", "jaketOjol", "jaket"];

/** Geometri badan. Depan/belakang: koordinat kanvas. Samping: koordinat lokal badan (depan = +x). */
export type GeoBadan = {
  mode: "front" | "back" | "side";
  light: number;
  cx: number;
  y: (t: number) => number; // tinggi badan t: 0 = bahu atas, 1 = pinggul
  x: (t: number, d: -1 | 1) => number; // tepi badan (samping: +1 = depan, -1 = punggung)
  path: Path2D;
  pyPants: number;
  leher: Pt;
  bahu: [Pt, Pt]; siku: [Pt, Pt]; tangan: [Pt, Pt]; // depan: [kiri, kanan] · samping: [jauh, dekat]
  lenganKurva: boolean; // depan: lengan kuadratik (siku = titik kendali); samping: garis patah
  tanah: number;
  seed: number;
};
export type GeoKaki = { mode: "front" | "back" | "side"; lutut: [Pt, Pt]; kaki: [Pt, Pt] };

/* ------------------------------------------------------------------ bantu */
/** BAJU 3D (opsional, gaya kacang): bayangan jatuh di bawah tiap detail + tepi bevel terang/gelap.
 *  Diaktifkan per tokoh oleh setBaju3d() di awal aksDepanBadan/aksLengan. */
const B3: { on: boolean; klip: Path2D | null; light: number } = { on: false, klip: null, light: 1 };
export const setBaju3d = (p: RetroParams, klip: Path2D | null, light: number) => { B3.on = p.baju3d ?? p.gaya === "kacang"; B3.klip = klip; B3.light = light; };
const BAYANG = "rgba(34,18,40,0.38)";
const bayangJatuh = (c: CanvasRenderingContext2D, path: Path2D) => {
  if (!B3.on) return;
  c.save(); if (B3.klip) c.clip(B3.klip);
  c.translate(-B3.light * 5, 7); c.fillStyle = BAYANG; c.fill(path);
  c.translate(B3.light * 2, -3); c.fillStyle = "rgba(34,18,40,0.14)"; c.fill(path);
  c.restore();
};
const bevel = (c: CanvasRenderingContext2D, path: Path2D) => {
  if (!B3.on) return;
  c.save(); c.clip(path); c.lineJoin = "round";
  c.save(); c.translate(-B3.light * 4, 4); c.strokeStyle = "rgba(255,250,235,0.42)"; c.lineWidth = 7; c.stroke(path); c.restore();
  c.save(); c.translate(B3.light * 4, -5); c.strokeStyle = "rgba(30,15,40,0.32)"; c.lineWidth = 9; c.stroke(path); c.restore();
  c.restore();
};
const isi = (c: CanvasRenderingContext2D, path: Path2D, col: string, box: [number, number, number, number], light: number) => {
  const [x0, y0, x1, y1] = box;
  bayangJatuh(c, path);
  c.save(); c.clip(path);
  const g = c.createLinearGradient(light > 0 ? x1 : x0, y0, light > 0 ? x0 : x1, y1);
  g.addColorStop(0, lite(col, 0.2)); g.addColorStop(0.5, col); g.addColorStop(1, dark(col, 0.32));
  c.fillStyle = g; c.fillRect(x0 - 60, y0 - 60, x1 - x0 + 120, y1 - y0 + 120);
  c.restore();
  bevel(c, path);
};
const tinta = (c: CanvasRenderingContext2D, path: Path2D, w = 6) => { c.save(); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(path); c.restore(); };
const tali = (c: CanvasRenderingContext2D, pts: Pt[], col: string, w: number, curve = true) => {
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  const jalur = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); if (curve && pts.length === 3) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else pts.slice(1).forEach((q) => c.lineTo(q[0], q[1])); };
  if (B3.on) { c.save(); if (B3.klip) c.clip(B3.klip); c.translate(-B3.light * 5, 7); jalur(); c.strokeStyle = BAYANG; c.lineWidth = w + 8; c.stroke(); c.restore(); }
  jalur(); c.strokeStyle = INK; c.lineWidth = w + 7; c.stroke();
  jalur(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  if (B3.on) { c.save(); c.translate(-B3.light * 2, -2); jalur(); c.strokeStyle = "rgba(255,250,235,0.35)"; c.lineWidth = Math.max(2, w * 0.3); c.stroke(); c.restore(); }
  c.restore();
};
const kotakBulat = (x: number, y: number, w: number, h: number, r: number) => { const q = new Path2D(); q.roundRect(x, y, w, h, r); return q; };
const kotakTepi = (g: GeoBadan): [number, number, number, number] => [g.x(0.5, -1) - 30, g.y(-0.1), g.x(0.5, 1) + 30, g.y(1.1)];
/** pola kotak-kotak (sarung/flanel) di dalam klip yang aktif */
const kotakKotak = (c: CanvasRenderingContext2D, box: [number, number, number, number], col: string, step = 52) => {
  const [x0, y0, x1, y1] = box;
  c.globalAlpha = 0.45; c.fillStyle = lite(col, 0.4);
  for (let x = x0 - step; x < x1 + step; x += step) c.fillRect(x, y0 - 40, step * 0.4, y1 - y0 + 80);
  for (let y = y0 - step; y < y1 + step; y += step) c.fillRect(x0 - 40, y, x1 - x0 + 80, step * 0.4);
  c.globalAlpha = 0.7; c.strokeStyle = dark(col, 0.45); c.lineWidth = 2.5;
  for (let x = x0 - step; x < x1 + step; x += step) { c.beginPath(); c.moveTo(x + step * 0.2, y0 - 40); c.lineTo(x + step * 0.2, y1 + 40); c.stroke(); }
  for (let y = y0 - step; y < y1 + step; y += step) { c.beginPath(); c.moveTo(x0 - 40, y + step * 0.2); c.lineTo(x1 + 40, y + step * 0.2); c.stroke(); }
  c.globalAlpha = 1;
};

/* ------------------------------------------------------------------ MOTIF */
/** Motif kain baju (dipanggil di dalam klip badan, sebelum celana). */
export const kainMotif = (c: CanvasRenderingContext2D, p: RetroParams, g: GeoBadan) => {
  B3.on = false;
  const m = p.motif ?? "polos";
  if (m === "polos") return;
  const [x0, , x1] = kotakTepi(g);
  const y0 = g.y(-0.2), y1 = p.pants ? g.pyPants : g.y(1.1);
  const base = p.shirt;
  const mc = p.motifWarna ?? (m === "garis" ? (terang(base) > 0.55 ? dark(base, 0.55) : lite(base, 0.7)) : m === "batik" ? "#e8c890" : m === "kawung" ? "#3a2418" : m === "bunga" ? "#f4f0e6" : m === "kotak" ? dark(base, 0.4) : dark(base, 0.4));
  c.save();
  c.beginPath(); c.rect(x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 40); c.clip();
  if (m === "garis") {
    c.fillStyle = mc; c.globalAlpha = 0.9;
    for (let y = y0 - 34; y < y1; y += 34) c.fillRect(x0 - 40, y, x1 - x0 + 80, 13);
  } else if (m === "kotak") {
    kotakKotak(c, [x0, y0, x1, y1], mc);
  } else if (m === "batik") {
    // parang: pita diagonal bergelombang S
    c.lineCap = "round";
    for (let k = -14; k <= 14; k++) {
      const ox = (x0 + x1) / 2 + k * 42, oy = (y0 + y1) / 2;
      const jalur = (off: number) => { c.beginPath(); for (let u = -460; u <= 460; u += 8) { const w = Math.sin(u * 0.09) * 9 + off; const px = ox + u * 0.7071 - w * 0.7071, py = oy + u * 0.7071 + w * 0.7071; if (u === -460) c.moveTo(px, py); else c.lineTo(px, py); } };
      jalur(0); c.strokeStyle = mc; c.lineWidth = 10; c.globalAlpha = 0.85; c.stroke();
      jalur(0); c.strokeStyle = dark(mc, 0.5); c.lineWidth = 2.5; c.globalAlpha = 0.8; c.stroke();
      c.globalAlpha = 0.7; c.fillStyle = mc;
      for (let u = -440; u <= 440; u += 70) { c.beginPath(); c.arc(ox + u * 0.7071 + 14, oy + u * 0.7071 - 14, 4, 0, 7); c.fill(); }
    }
  } else if (m === "kawung") {
    c.globalAlpha = 0.85;
    for (let y = y0 - 22, j = 0; y < y1 + 22; y += 44, j++) for (let x = x0 - 22 + (j % 2) * 22; x < x1 + 22; x += 44) {
      for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + (q * Math.PI) / 2; c.beginPath(); c.ellipse(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 11, 6, a, 0, 7); c.fillStyle = mc; c.fill(); c.strokeStyle = lite(mc, 0.4); c.lineWidth = 1.5; c.stroke(); }
      c.fillStyle = lite(mc, 0.5); c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill();
    }
  } else if (m === "bunga") {
    let n = 0;
    for (let y = y0 - 20; y < y1 + 20; y += 50) for (let x = x0 - 20; x < x1 + 20; x += 50) {
      n++; const jx = x + (rng(n + g.seed) - 0.5) * 22, jy = y + (rng(n * 3 + g.seed) - 0.5) * 22;
      c.fillStyle = mc; c.globalAlpha = 0.9;
      for (let q = 0; q < 5; q++) { const a = (q * Math.PI * 2) / 5 + n; c.beginPath(); c.arc(jx + Math.cos(a) * 8, jy + Math.sin(a) * 8, 6.5, 0, 7); c.fill(); }
      c.fillStyle = "#f2c840"; c.beginPath(); c.arc(jx, jy, 4.5, 0, 7); c.fill();
    }
  } else if (m === "loreng") {
    const cols = [dark(base, 0.35), lite(base, 0.25), "#3a3020"];
    for (let i = 0; i < 46; i++) {
      c.fillStyle = cols[i % 3]; c.globalAlpha = 0.85;
      const x = x0 + rng(i * 7 + g.seed) * (x1 - x0), y = y0 + rng(i * 11 + g.seed) * (y1 - y0);
      c.beginPath(); c.ellipse(x, y, 16 + rng(i * 5) * 22, 9 + rng(i * 13) * 12, rng(i * 17) * 3, 0, 7); c.fill();
    }
  }
  c.globalAlpha = 1;
  // bayangan ulang di atas motif (motif ikut sisi gelap badan)
  const sg = c.createLinearGradient(g.light > 0 ? x1 : x0, 0, g.light > 0 ? x0 : x1, 0);
  sg.addColorStop(0, "rgba(255,255,255,0.08)"); sg.addColorStop(0.5, "rgba(40,20,60,0)"); sg.addColorStop(1, "rgba(40,20,60,0.3)");
  c.fillStyle = sg; c.fillRect(x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 80);
  c.restore();
};

/** Tulisan di dada kaos (tampak depan). Baris dipisah "\n"; ukuran huruf menyesuaikan lebar badan. */
export const teksKaos = (c: CanvasRenderingContext2D, p: RetroParams, g: GeoBadan) => {
  if (!p.teksKaos || g.mode !== "front") return;
  const t = p.teksKaos.toUpperCase();
  let baris = t.split("\n");
  if (baris.length === 1 && t.length > 11 && t.includes(" ")) { const sp = t.split(" "); const h = Math.ceil(sp.length / 2); baris = [sp.slice(0, h).join(" "), sp.slice(h).join(" ")]; }
  const maxW = (g.x(0.42, 1) - g.x(0.42, -1)) * 0.78;
  let fs = 46;
  c.save();
  const font = (n: number) => `900 ${n}px Inter, "DejaVu Sans", Arial, sans-serif`;
  c.font = font(fs);
  while (fs > 12 && Math.max(...baris.map((b) => c.measureText(b).width)) > maxW) { fs -= 2; c.font = font(fs); }
  c.textAlign = "center"; c.textBaseline = "middle";
  const col = p.teksKaosWarna ?? (terang(p.shirt) > 0.55 ? INK : "#fbf7f0");
  const y0 = g.y(0.4) - ((baris.length - 1) * fs * 1.05) / 2;
  baris.forEach((b, i) => {
    c.lineWidth = Math.max(3, fs * 0.12); c.strokeStyle = col === INK ? "rgba(255,255,255,0.35)" : INK; c.lineJoin = "round";
    c.strokeText(b, g.cx, y0 + i * fs * 1.05);
    c.fillStyle = col; c.fillText(b, g.cx, y0 + i * fs * 1.05);
  });
  c.restore();
};

/* ------------------------------------------------------------------ KONDISI */
/** Kondisi kain (dipanggil di dalam klip badan, paling akhir). */
export const kondisiKain = (c: CanvasRenderingContext2D, p: RetroParams, g: GeoBadan) => {
  B3.on = false;
  const k = p.kondisi; if (!k) return;
  const [x0, y0, x1, y1] = kotakTepi(g), W = x1 - x0, H = y1 - y0, s = g.seed * 3.7;
  c.save();
  if (k.basah && k.basah > 0.01) {
    const b = Math.min(1, k.basah);
    c.fillStyle = `rgba(28,40,90,${0.3 * b})`; c.fillRect(x0 - 40, y0 - 40, W + 80, H + 80);
    c.strokeStyle = `rgba(20,30,70,${0.35 * b})`; c.lineCap = "round"; c.lineWidth = 7;
    for (let i = 0; i < 6; i++) { const x = x0 + W * (0.12 + 0.15 * i + (rng(s + i) - 0.5) * 0.06); c.beginPath(); c.moveTo(x, y0 + H * 0.15 * rng(s + i * 2)); c.lineTo(x + 3, y0 + H * (0.5 + 0.4 * rng(s + i * 3))); c.stroke(); }
    c.strokeStyle = `rgba(255,255,255,${0.45 * b})`; c.lineWidth = 5;
    for (let i = 0; i < 3; i++) { const x = g.light > 0 ? x1 - W * (0.2 + i * 0.1) : x0 + W * (0.2 + i * 0.1); c.beginPath(); c.moveTo(x, y0 + H * 0.25); c.quadraticCurveTo(x - 6, y0 + H * 0.45, x, y0 + H * 0.6); c.stroke(); }
  }
  if (k.lumpur && k.lumpur > 0.01) {
    const l = Math.min(1, k.lumpur);
    const gr = c.createLinearGradient(0, y1, 0, y1 - H * (0.35 + 0.6 * l));
    gr.addColorStop(0, `rgba(96,66,38,${0.75 * l})`); gr.addColorStop(1, "rgba(96,66,38,0)");
    c.fillStyle = gr; c.fillRect(x0 - 40, y0 - 40, W + 80, H + 80);
    const n = Math.round(5 + 20 * l);
    for (let i = 0; i < n; i++) {
      const x = x0 + W * rng(s + i * 5), y = y1 - H * Math.pow(rng(s + i * 7), 1.7) * (0.3 + 0.7 * l), r = (7 + 18 * rng(s + i * 11)) * (0.6 + l * 0.6);
      c.fillStyle = i % 3 ? "rgba(106,74,42,0.88)" : "rgba(80,54,30,0.9)";
      c.beginPath(); c.ellipse(x, y, r, r * (0.6 + 0.4 * rng(s + i)), rng(s + i * 13) * 3, 0, 7); c.fill();
      for (let q = 0; q < 3; q++) { const a = rng(s + i * 17 + q) * 7; c.beginPath(); c.arc(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5, 2.5 + 3 * rng(s + q), 0, 7); c.fill(); }
    }
  }
  if (k.debu && k.debu > 0.01) {
    const d = Math.min(1, k.debu);
    c.fillStyle = `rgba(218,200,160,${0.32 * d})`; c.fillRect(x0 - 40, y0 - 40, W + 80, H + 80);
    c.fillStyle = `rgba(236,222,190,${0.7 * d})`;
    for (let i = 0; i < 20 + 60 * d; i++) { c.beginPath(); c.arc(x0 + W * rng(s + i * 3.3), y0 + H * rng(s + i * 5.1), 1.5 + 2.5 * rng(s + i), 0, 7); c.fill(); }
  }
  if (k.gosong && k.gosong > 0.01) {
    const o = Math.min(1, k.gosong);
    for (let i = 0; i < 3 + 9 * o; i++) {
      const x = x0 + W * rng(s + i * 9), y = y0 + H * rng(s + i * 4), r = 14 + 26 * rng(s + i * 2);
      const gr = c.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, `rgba(26,20,20,${0.85 * o})`); gr.addColorStop(0.6, `rgba(40,30,28,${0.5 * o})`); gr.addColorStop(1, "rgba(40,30,28,0)");
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  }
  if (k.sobek && k.sobek > 0.05) {
    const n = Math.max(1, Math.ceil(3 * Math.min(1, k.sobek)));
    for (let i = 0; i < n; i++) {
      const cx = x0 + W * (0.25 + 0.5 * rng(s + i * 23)), cy = y0 + H * (0.3 + 0.45 * rng(s + i * 29)), sz = 14 + 16 * Math.min(1, k.sobek);
      const lubang = new Path2D();
      for (let q = 0; q < 10; q++) { const a = (q / 10) * Math.PI * 2, rr = sz * (q % 2 ? 0.55 : 1) * (0.8 + 0.4 * rng(s + q + i * 3)); const px = cx + Math.cos(a) * rr * 1.3, py = cy + Math.sin(a) * rr * 0.75; if (q === 0) lubang.moveTo(px, py); else lubang.lineTo(px, py); }
      lubang.closePath();
      c.fillStyle = p.skin ?? "#ece6ee"; c.fill(lubang);
      c.save(); c.clip(lubang); c.fillStyle = "rgba(60,30,60,0.3)"; c.fillRect(cx - sz * 2, cy - sz, sz * 4, sz * 0.5); c.restore();
      tinta(c, lubang, 4);
      // sobekan kain menjuntai
      const fl = new Path2D(); fl.moveTo(cx - sz * 0.6, cy + sz * 0.5); fl.lineTo(cx + sz * 0.3, cy + sz * 0.6); fl.lineTo(cx - sz * 0.1, cy + sz * 1.5); fl.closePath();
      c.fillStyle = dark(p.shirt, 0.12); c.fill(fl); tinta(c, fl, 3.5);
    }
  }
  c.restore();
};
/** Tetes air di bawah keliman (basah ≥ 0,4) — di luar klip badan. */
export const tetesAir = (c: CanvasRenderingContext2D, p: RetroParams, g: GeoBadan) => {
  const b = p.kondisi?.basah ?? 0; if (b < 0.4) return;
  const [x0, , x1] = kotakTepi(g);
  for (let i = 0; i < 3; i++) {
    const x = x0 + 40 + (x1 - x0 - 80) * (0.15 + 0.35 * i), y = g.y(1.08) + 14 + i * 9;
    const d = new Path2D(); d.moveTo(x, y - 12); d.quadraticCurveTo(x + 8, y + 3, x, y + 6); d.quadraticCurveTo(x - 8, y + 3, x, y - 12);
    c.fillStyle = "#8ac8f0"; c.fill(d); tinta(c, d, 3);
  }
};

/* ------------------------------------------------------------------ PUNGGUNG (di belakang badan) */
/** Tas punggung/kotak ojol: tampak depan & samping digambar SEBELUM badan (mengintip di sisi). */
export const aksBelakangBadan = (c: CanvasRenderingContext2D, p: RetroParams, g: GeoBadan) => {
  setBaju3d(p, g.path, g.light);
  if (g.mode === "back") return;
  const A = daftarAks(p);
  const ransel = A.get("ransel"), kotak = A.get("kotakOjol");
  if (!ransel && !kotak) return;
  const col = (kotak ?? ransel)!;
  if (g.mode === "front") {
    const w = (g.x(0.4, 1) - g.x(0.4, -1)) * (kotak ? 1.25 : 1.12), yT = g.y(kotak ? -0.02 : 0.08), yB = g.y(kotak ? 0.85 : 0.78);
    const q = kotakBulat(g.cx - w / 2, yT, w, yB - yT, kotak ? 10 : 28);
    isi(c, q, col, [g.cx - w / 2, yT, g.cx + w / 2, yB], g.light); tinta(c, q, 8);
  } else {
    const xb = g.x(0.35, -1), d = kotak ? 120 : 64, yT = g.y(kotak ? -0.05 : 0.08), yB = g.y(kotak ? 0.85 : 0.78);
    const q = kotakBulat(xb - d + 10, yT, d, yB - yT, kotak ? 10 : 24);
    isi(c, q, col, [xb - d, yT, xb, yB], g.light); tinta(c, q, 8);
    if (kotak) logoOjol(c, xb - d / 2 + 5, (yT + yB) / 2, 26);
    else { const kt = kotakBulat(xb - d - 2, yT + (yB - yT) * 0.45, 26, (yB - yT) * 0.4, 10); isi(c, kt, dark(col, 0.1), [xb - d, yT, xb, yB], g.light); tinta(c, kt, 5); }
  }
};
const logoOjol = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.save(); c.fillStyle = "#fbf7f0"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.strokeStyle = "#1fa84a"; c.lineWidth = r * 0.28; c.lineCap = "round"; c.beginPath(); c.arc(x, y, r * 0.5, Math.PI * 0.15, Math.PI * 1.75); c.stroke();
  c.fillStyle = "#1fa84a"; c.beginPath(); c.arc(x + r * 0.08, y, r * 0.14, 0, 7); c.fill();
  c.restore();
};

/* ------------------------------------------------------------------ BADAN, LEHER, PINGGANG, TALI */
/** Digambar SETELAH badan, sebelum lengan. */
export const aksDepanBadan = (c: CanvasRenderingContext2D, p: RetroParams, g: GeoBadan) => {
  setBaju3d(p, g.path, g.light);
  const A = daftarAks(p);
  if (!A.size) return;
  const box = kotakTepi(g), { cx, mode } = g, side = mode === "side", back = mode === "back";
  const W = (t: number) => g.x(t, 1) - g.x(t, -1);
  let ulangTinta = false;

  // --- sarung (kain bawah) menutup kaki
  const sarung = A.get("sarung");
  if (sarung) {
    const yT = g.pyPants - 8, yB = g.tanah - 46, wT = W(0.9) * 0.52, wB = wT * 1.08;
    const cxs = side ? (g.x(0.9, 1) + g.x(0.9, -1)) / 2 : cx;
    const q = new Path2D(); q.moveTo(cxs - wT, yT); q.lineTo(cxs + wT, yT); q.lineTo(cxs + wB, yB); q.quadraticCurveTo(cxs, yB + 10, cxs - wB, yB); q.closePath();
    isi(c, q, sarung, [cxs - wB, yT, cxs + wB, yB], g.light);
    c.save(); c.clip(q); kotakKotak(c, [cxs - wB, yT, cxs + wB, yB], sarung, 46); c.fillStyle = dark(sarung, 0.3); c.fillRect(cxs - wB, yT, wB * 2, 16); c.restore();
    tinta(c, q, 7);
    if (!back) { c.strokeStyle = dark(sarung, 0.45); c.lineWidth = 4; c.beginPath(); c.moveTo(cxs + wT * 0.3, yT + 16); c.quadraticCurveTo(cxs + wT * 0.1, (yT + yB) / 2, cxs + wT * 0.4, yB - 6); c.stroke(); }
  }

  // --- garmen badan (rompi, jaket, jas lab)
  const rompi = A.get("rompiProyek") ?? A.get("rompiSatpam");
  const satpam = A.has("rompiSatpam") && !A.has("rompiProyek");
  if (rompi) {
    const yT = g.y(-0.2), yB = g.y(0.9);
    const reg = new Path2D(); reg.rect(box[0] - 40, yT - 30, box[2] - box[0] + 80, yB - yT + 30);
    if (mode === "front") { reg.moveTo(cx - W(0) * 0.22, yT - 30); reg.lineTo(cx, g.y(0.46)); reg.lineTo(cx + W(0) * 0.22, yT - 30); reg.closePath(); reg.rect(cx - 7, g.y(0.46) - 2, 14, yB - g.y(0.46) + 4); }
    c.save(); c.clip(g.path); c.clip(reg, "evenodd");
    isi(c, reg, rompi, box, g.light);
    const pita = satpam ? "#c9ced6" : "#dfe3e6";
    c.fillStyle = pita; [0.55, 0.72].forEach((t) => c.fillRect(box[0] - 40, g.y(t), box[2] - box[0] + 80, 13));
    if (back) [-1, 1].forEach((d) => c.fillRect(cx + d * W(0.3) * 0.22 - 7, yT, 14, g.y(0.55) - yT));
    c.fillStyle = "rgba(255,255,255,0.55)"; [0.55, 0.72].forEach((t) => c.fillRect(box[0] - 40, g.y(t) + 2, box[2] - box[0] + 80, 3));
    if (satpam && back) { c.font = `900 ${Math.round(W(0.3) * 0.2)}px Inter, "DejaVu Sans", Arial`; c.textAlign = "center"; c.fillStyle = "#f2c21a"; c.fillText("SATPAM", cx, g.y(0.38)); }
    c.restore();
    c.save(); c.clip(g.path); tinta(c, reg, 6); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(box[0] - 40, yB); c.lineTo(box[2] + 40, yB); c.stroke(); c.restore();
    ulangTinta = true;
  }
  const jaket = A.get("jaketOjol") ?? A.get("jaket");
  const ojol = A.has("jaketOjol");
  if (jaket) {
    const yT = g.y(-0.25), yB = g.y(1.02);
    const reg = new Path2D(); reg.rect(box[0] - 40, yT - 30, box[2] - box[0] + 80, yB - yT + 30);
    c.save(); c.clip(g.path);
    isi(c, reg, jaket, box, g.light);
    if (ojol) { c.fillStyle = "#1c2a20"; if (mode === "front" || back) { c.fillRect(box[0] - 40, yT, W(0.5) * 0.2 + 40, yB - yT); c.fillRect(box[2] - W(0.5) * 0.2, yT, W(0.5) * 0.2 + 40, yB - yT); } else c.fillRect(g.x(0.5, 1) - 26, yT, 60, yB - yT); }
    c.fillStyle = dark(jaket, 0.3); c.fillRect(box[0] - 40, yB - 18, box[2] - box[0] + 80, 22); // rib keliman
    c.restore();
    if (mode === "front" || side) {
      const zx = side ? g.x(0.4, 1) - 12 : cx;
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(zx, g.y(0)); c.lineTo(zx, yB); c.stroke();
      c.strokeStyle = "#c8ccd2"; c.lineWidth = 2; for (let y = g.y(0.02); y < yB - 6; y += 9) { c.beginPath(); c.moveTo(zx - 4, y); c.lineTo(zx + 4, y); c.stroke(); }
      c.fillStyle = "#c8ccd2"; c.fillRect(zx - 4, g.y(0.12), 8, 14);
      if (!side) { c.strokeStyle = dark(jaket, 0.5); c.lineWidth = 4; [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(cx + d * W(0.7) * 0.2, g.y(0.62)); c.lineTo(cx + d * W(0.7) * 0.32, g.y(0.8)); c.stroke(); }); }
      if (ojol && !side) logoOjol(c, cx + W(0.25) * 0.24, g.y(0.24), 15);
    }
    if (back && ojol) logoOjol(c, cx, g.y(0.36), Math.min(46, W(0.3) * 0.26));
    // kerah berdiri
    const kr = new Path2D(); const nx = g.leher[0];
    if (side) kr.roundRect(nx - 34, g.y(0) - 24, 62, 26, 10); else kr.roundRect(nx - W(0) * 0.3, g.y(0) - 24, W(0) * 0.6, 26, 12);
    isi(c, kr, dark(jaket, 0.12), box, g.light); tinta(c, kr, 6);
    ulangTinta = true;
  }
  const jas = A.get("jasLab");
  if (jas) {
    const hem = g.y(1) + 70;
    if (mode === "front") {
      [-1, 1].forEach((d) => {
        const q = new Path2D();
        q.moveTo(cx + d * W(0) * 0.2, g.y(0) - 16); q.lineTo(g.x(0, d as -1 | 1) + d * 6, g.y(0.02)); q.lineTo(g.x(0.5, d as -1 | 1) + d * 8, g.y(0.5)); q.lineTo(g.x(1, d as -1 | 1) + d * 16, hem);
        q.lineTo(cx + d * 6, hem); q.lineTo(cx + d * 6, g.y(0.5)); q.closePath();
        isi(c, q, jas, [box[0], box[1], box[2], hem], g.light); tinta(c, q, 7);
        const lp = new Path2D(); lp.moveTo(cx + d * W(0) * 0.2, g.y(0) - 16); lp.lineTo(cx + d * W(0.2) * 0.36, g.y(0.2)); lp.lineTo(cx + d * 6, g.y(0.5)); lp.closePath();
        c.fillStyle = "rgba(120,110,140,0.25)"; c.fill(lp); tinta(c, lp, 4.5);
        const pk = kotakBulat(cx + d * W(0.8) * 0.18 - 22, g.y(0.78), 44, 34, 4); tinta(c, pk, 4);
      });
      c.fillStyle = "#3a6ac8"; c.fillRect(cx - W(0.3) * 0.36, g.y(0.24) - 16, 8, 26); tinta(c, kotakBulat(cx - W(0.3) * 0.36, g.y(0.24) - 16, 8, 26, 2), 3);
    } else {
      const q = new Path2D();
      if (back) { q.moveTo(g.x(0, -1) - 6, g.y(-0.02)); q.lineTo(g.x(0, 1) + 6, g.y(-0.02)); q.lineTo(g.x(0.5, 1) + 8, g.y(0.5)); q.lineTo(g.x(1, 1) + 16, hem); q.lineTo(g.x(1, -1) - 16, hem); q.lineTo(g.x(0.5, -1) - 8, g.y(0.5)); q.closePath(); }
      else { q.moveTo(g.x(0, -1) - 6, g.y(-0.02)); q.lineTo(g.x(0, 1) + 6, g.y(-0.02)); q.lineTo(g.x(0.5, 1) + 8, g.y(0.5)); q.lineTo(g.x(1, 1) + 14, hem); q.lineTo(g.x(1, -1) - 12, hem); q.lineTo(g.x(0.5, -1) - 8, g.y(0.5)); q.closePath(); }
      isi(c, q, jas, [box[0], box[1], box[2], hem], g.light); tinta(c, q, 7);
      c.strokeStyle = INK; c.lineWidth = 4.5; c.beginPath();
      if (back) { c.moveTo(cx, g.y(0.75)); c.lineTo(cx, hem); } else { c.moveTo(g.x(0.3, 1) - 4, g.y(0.3)); c.lineTo(g.x(1, 1) + 8, hem); }
      c.stroke();
    }
  }
  const selempang = A.get("sarungSelempang");
  if (selempang) {
    const d = back ? -1 : 1;
    const a: Pt = side ? [g.x(0.05, -1), g.y(0)] : [g.x(0.05, (-d) as -1 | 1), g.y(0)];
    const b: Pt = side ? [g.x(0.95, 1), g.y(0.95)] : [g.x(0.95, d as -1 | 1), g.y(0.95)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * 20, ny = (b[0] - a[0]) / L * 20;
    const q = new Path2D(); q.moveTo(a[0] + nx, a[1] + ny); q.lineTo(b[0] + nx, b[1] + ny); q.lineTo(b[0] - nx, b[1] - ny); q.lineTo(a[0] - nx, a[1] - ny); q.closePath();
    isi(c, q, selempang, box, g.light); c.save(); c.clip(q); kotakKotak(c, box, selempang, 30); c.restore(); tinta(c, q, 6);
  }
  if (ulangTinta) tinta(c, g.path, 15);

  // --- kantong dada berpenutup (seragam)
  if (A.has("kantongDada") && !back) {
    const col = A.get("kantongDada") || p.shirt;
    const xs: number[] = side ? [g.x(0.3, 1) - 34] : [cx - W(0.3) * 0.24, cx + W(0.3) * 0.24];
    xs.forEach((x) => {
      const y = g.y(0.26), w = side ? 30 : 46, h = 46;
      const q = kotakBulat(x - w / 2, y, w, h, 7); isi(c, q, dark(col, 0.06), [x - w / 2, y, x + w / 2, y + h], g.light); tinta(c, q, 4.5);
      const f = new Path2D(); f.moveTo(x - w / 2 - 2, y - 2); f.lineTo(x + w / 2 + 2, y - 2); f.lineTo(x + w / 2 + 2, y + 13); f.quadraticCurveTo(x, y + 20, x - w / 2 - 2, y + 13); f.closePath();
      isi(c, f, dark(col, 0.16), [x - w / 2, y, x + w / 2, y + 16], g.light); tinta(c, f, 4.5);
      c.fillStyle = "#d8b050"; c.beginPath(); c.arc(x, y + 11, 4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    });
  }
  // --- tali silang / suspender kulit (depan: Y, belakang: X)
  const ts = A.get("taliSilang");
  if (ts) {
    if (side) tali(c, [[g.x(0, -1) + 10, g.y(0)], [g.x(0.5, 1) - 8, g.y(0.55)], [g.x(0.9, 1) - 10, g.y(0.86)]], ts, 11);
    else [-1, 1].forEach((d) => tali(c, back ? [[cx + d * W(0) * 0.3, g.y(-0.02)], [cx - d * W(0.8) * 0.3, g.y(0.84)]] : [[cx + d * W(0) * 0.32, g.y(-0.02)], [cx + d * W(0.4) * 0.3, g.y(0.42)], [cx + d * W(0.84) * 0.26, g.y(0.84)]], ts, 11, !back));
  }
  // --- kantong peluru di sabuk
  const kp = A.get("kantongPeluru");
  if (kp) {
    const y = g.y(0.8);
    const xs: number[] = side ? [g.x(0.8, 1) - 22, g.x(0.8, -1) + 18] : back ? [cx - W(0.8) * 0.3, cx + W(0.8) * 0.3] : [cx - W(0.8) * 0.34, cx - W(0.8) * 0.17, cx + W(0.8) * 0.17, cx + W(0.8) * 0.34];
    xs.forEach((x) => {
      const q = kotakBulat(x - 17, y - 8, 34, 38, 8); isi(c, q, kp, [x - 17, y - 8, x + 17, y + 30], g.light); tinta(c, q, 4.5);
      c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x - 15, y + 6); c.quadraticCurveTo(x, y + 12, x + 15, y + 6); c.stroke();
    });
  }
  // --- pinggang
  const tp = A.get("tasPinggang");
  if (tp) {
    const y = g.y(0.84);
    if (!side) tali(c, [[box[0] - 10, y - 6], [box[2] + 10, y - 6]], dark(tp, 0.1), 9, false);
    if (mode === "front") { const q = kotakBulat(cx + W(0.8) * 0.06 - 36, y - 14, 72, 40, 14); isi(c, q, tp, [cx - 40, y - 14, cx + 40, y + 26], g.light); tinta(c, q, 6); c.strokeStyle = "#c8ccd2"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + W(0.8) * 0.06 - 28, y - 2); c.lineTo(cx + W(0.8) * 0.06 + 28, y - 2); c.stroke(); }
    if (side) { const xf = g.x(0.84, 1); const q = kotakBulat(xf - 14, y - 16, 34, 40, 12); isi(c, q, tp, [xf - 14, y - 16, xf + 20, y + 24], g.light); tinta(c, q, 6); }
  }
  if (A.has("kunciGantung") && !back) {
    const x = side ? g.x(0.88, 1) - 8 : g.x(0.85, 1) - 30, y = g.pyPants + 10;
    c.save(); c.strokeStyle = "#c8ccd2"; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, 8, 0, 7); c.stroke();
    c.fillStyle = "#e2b23a"; c.strokeStyle = INK; c.lineWidth = 2.5; [[-6, 20], [6, 22]].forEach(([dx, h]) => { c.beginPath(); c.roundRect(x + dx - 3, y + 6, 7, h, 2); c.fill(); c.stroke(); });
    c.restore();
  }

  // --- tali tas di depan badan
  const ransel = A.get("ransel");
  if (ransel && mode === "front") [-1, 1].forEach((d) => tali(c, [[cx + d * W(0) * 0.3, g.y(-0.02)], [cx + d * W(0.3) * 0.42, g.y(0.3)], [cx + d * W(0.6) * 0.46, g.y(0.62)]], dark(ransel, 0.15), 12));
  if (ransel && side) tali(c, [[g.x(0, -1) + 8, g.y(0)], [g.x(0.2, 1) - 6, g.y(0.15)], [g.x(0.6, 1) - 8, g.y(0.6)]], dark(ransel, 0.15), 12);
  const kotak = A.get("kotakOjol");
  if (kotak && mode === "front") [-1, 1].forEach((d) => tali(c, [[cx + d * W(0) * 0.32, g.y(-0.02)], [cx + d * W(0.3) * 0.44, g.y(0.3)], [cx + d * W(0.6) * 0.48, g.y(0.62)]], "#1c2a20", 12));
  if ((ransel || kotak) && back) {
    const col = (kotak ?? ransel)!, w = W(0.4) * (kotak ? 1.1 : 0.92), yT = g.y(kotak ? -0.02 : 0.08), yB = g.y(kotak ? 0.85 : 0.78);
    const q = kotakBulat(cx - w / 2, yT, w, yB - yT, kotak ? 10 : 28);
    isi(c, q, col, [cx - w / 2, yT, cx + w / 2, yB], g.light); tinta(c, q, 8);
    if (kotak) logoOjol(c, cx, (yT + yB) / 2, Math.min(40, w * 0.22));
    else { const kt = kotakBulat(cx - w * 0.3, yT + (yB - yT) * 0.5, w * 0.6, (yB - yT) * 0.38, 14); isi(c, kt, dark(col, 0.12), [cx - w / 2, yT, cx + w / 2, yB], g.light); tinta(c, kt, 5); c.strokeStyle = "#c8ccd2"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - w * 0.36, yT + 18); c.quadraticCurveTo(cx, yT - 2, cx + w * 0.36, yT + 18); c.stroke(); }
  }
  const tas = A.get("tasSelempang");
  if (tas) {
    if (side) { tali(c, [[g.x(0, -1) + 10, g.y(0)], [g.x(0.5, 1) - 6, g.y(0.5)]], dark(tas, 0.2), 8, false); const q = kotakBulat(g.x(0.85, -1) - 30, g.y(0.72), 54, 48, 10); isi(c, q, tas, [g.x(0.85, -1) - 30, g.y(0.72), g.x(0.85, -1) + 24, g.y(0.72) + 48], g.light); tinta(c, q, 6); }
    else {
      const d = back ? 1 : -1;
      tali(c, [[g.x(0, (-d) as -1 | 1) + d * 14, g.y(-0.02)], [g.x(0.8, d as -1 | 1) - d * 6, g.y(0.78)]], dark(tas, 0.2), 8, false);
      const bx = g.x(0.82, d as -1 | 1) + d * 18, q = kotakBulat(bx - 30, g.y(0.72), 60, 50, 10);
      isi(c, q, tas, [bx - 30, g.y(0.72), bx + 30, g.y(0.72) + 50], g.light); tinta(c, q, 6);
      if (!back) { const tp2 = new Path2D(); tp2.moveTo(bx - 30, g.y(0.72) + 4); tp2.lineTo(bx + 30, g.y(0.72) + 4); tp2.lineTo(bx + 26, g.y(0.72) + 26); tp2.lineTo(bx - 26, g.y(0.72) + 26); tp2.closePath(); c.fillStyle = dark(tas, 0.18); c.fill(tp2); tinta(c, tp2, 4); }
    }
  }

  // --- leher
  const N = g.leher, wn = side ? 34 : W(0) * 0.3;
  const handuk = A.get("handuk");
  if (handuk) {
    const garisMerah = (q: Path2D, y: number) => { c.save(); c.clip(q); c.fillStyle = "#c0392b"; c.fillRect(N[0] - 200, y, 400, 6); c.fillRect(N[0] - 200, y + 10, 400, 4); c.restore(); };
    if (side) {
      tali(c, [[g.x(0, -1) + 4, g.y(0) - 2], [N[0], g.y(0) - 14], [g.x(0.05, 1) + 6, g.y(0.02)]], handuk, 20);
      const q = kotakBulat(g.x(0.1, 1) - 12, g.y(0.02), 26, g.y(0.4) - g.y(0.02), 8); isi(c, q, handuk, box, g.light); tinta(c, q, 5); garisMerah(q, g.y(0.32));
    } else {
      tali(c, [[N[0] - wn - 6, g.y(0) - 2], [N[0], g.y(0) - 26], [N[0] + wn + 6, g.y(0) - 2]], handuk, 22);
      if (!back) [[-1, 0.44], [1, 0.32]].forEach(([d, t]) => { const q = kotakBulat(N[0] + d * wn - 17, g.y(0) - 8, 34, g.y(t) - g.y(0) + 8, 9); isi(c, q, handuk, box, g.light); tinta(c, q, 5); garisMerah(q, g.y(t) - 22); });
    }
  }
  const syal = A.get("syal");
  if (syal) {
    if (side) tali(c, [[g.x(0, -1) + 2, g.y(0) - 4], [N[0], g.y(0) - 16], [g.x(0.05, 1) + 8, g.y(0.02)]], syal, 28);
    else tali(c, [[N[0] - wn - 8, g.y(0)], [N[0], g.y(0) + 18], [N[0] + wn + 8, g.y(0)]], syal, 28);
    if (!back) {
      const x = side ? g.x(0.1, 1) - 8 : N[0] - wn * 0.5;
      const q = kotakBulat(x - 15, g.y(0.04), 30, g.y(0.55) - g.y(0.04), 8); isi(c, q, syal, box, g.light); tinta(c, q, 5);
      c.strokeStyle = INK; c.lineWidth = 3; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 6, g.y(0.55)); c.lineTo(x + i * 6, g.y(0.55) + 12); c.stroke(); }
      c.strokeStyle = dark(syal, 0.4); c.lineWidth = 4; [0.2, 0.36].forEach((t) => { c.beginPath(); c.moveTo(x - 14, g.y(t)); c.lineTo(x + 14, g.y(t)); c.stroke(); });
    }
  }
  if (A.has("kalung") && !back) {
    const col = A.get("kalung")!;
    c.save(); c.strokeStyle = col; c.lineWidth = 4; c.setLineDash([5, 3]);
    c.beginPath(); if (side) { c.moveTo(N[0] - 10, g.y(0)); c.quadraticCurveTo(g.x(0.1, 1), g.y(0.18), g.x(0.15, 1) - 6, g.y(0.2)); } else { c.moveTo(N[0] - wn * 0.7, g.y(0) - 4); c.quadraticCurveTo(N[0], g.y(0.3), N[0] + wn * 0.7, g.y(0) - 4); } c.stroke();
    c.setLineDash([]); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(side ? g.x(0.15, 1) - 6 : N[0], g.y(0.17) + 4, 8, 0, 7); c.fill(); c.stroke();
    c.restore();
  }
  const id = A.get("idKantor");
  if (id) {
    const kartu = (x: number, y: number, w: number) => {
      const q = kotakBulat(x - w / 2, y, w, w * 1.35, 4); c.fillStyle = "#fbf7f0"; c.fill(q); tinta(c, q, 4);
      c.fillStyle = id; c.fillRect(x - w / 2 + 2, y + 2, w - 4, w * 0.22);
      c.fillStyle = "#c8b8a8"; c.fillRect(x - w * 0.3, y + w * 0.34, w * 0.6, w * 0.5);
      c.fillStyle = "#5a4a6a"; c.fillRect(x - w * 0.34, y + w * 1.0, w * 0.68, 3); c.fillRect(x - w * 0.24, y + w * 1.12, w * 0.48, 3);
    };
    if (back) tali(c, [[N[0] - wn * 0.6, g.y(0)], [N[0], g.y(0) - 10], [N[0] + wn * 0.6, g.y(0)]], id, 5);
    else if (side) { tali(c, [[N[0] - 6, g.y(0) - 8], [g.x(0.2, 1) - 4, g.y(0.36)]], id, 5, false); c.fillStyle = "#fbf7f0"; c.fillRect(g.x(0.36, 1) - 8, g.y(0.36), 7, 40); tinta(c, kotakBulat(g.x(0.36, 1) - 8, g.y(0.36), 7, 40, 2), 3); }
    else { const kx = N[0] + W(0.3) * 0.06, ky = g.y(0.4); tali(c, [[N[0] - wn * 0.55, g.y(0) - 6], [kx, ky]], id, 5, false); tali(c, [[N[0] + wn * 0.55, g.y(0) - 6], [kx, ky]], id, 5, false); kartu(kx, ky, 34); }
  }
  const kam = A.has("kamera");
  if (kam && !back) {
    if (side) { const x = g.x(0.42, 1); tali(c, [[N[0] - 8, g.y(0) - 6], [x - 10, g.y(0.4)]], "#2a2a30", 5, false); const q = kotakBulat(x - 22, g.y(0.4), 34, 30, 6); c.fillStyle = "#2a2a30"; c.fill(q); tinta(c, q, 4); const ln = kotakBulat(x + 8, g.y(0.4) + 5, 18, 20, 4); c.fillStyle = "#4a4e58"; c.fill(ln); tinta(c, ln, 4); }
    else {
      const x = N[0] - W(0.4) * 0.05, y = g.y(0.44);
      tali(c, [[N[0] - wn * 0.6, g.y(0) - 6], [x - 24, y]], "#2a2a30", 5, false); tali(c, [[N[0] + wn * 0.6, g.y(0) - 6], [x + 24, y]], "#2a2a30", 5, false);
      const q = kotakBulat(x - 32, y - 6, 64, 40, 7); c.fillStyle = "#2a2a30"; c.fill(q); tinta(c, q, 5);
      c.fillStyle = "#c8ccd2"; c.fillRect(x - 26, y - 12, 16, 8);
      c.fillStyle = "#4a4e58"; c.beginPath(); c.arc(x + 4, y + 14, 14, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.fillStyle = "#7ab0d8"; c.beginPath(); c.arc(x + 4, y + 14, 7, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.arc(x + 1, y + 11, 2.5, 0, 7); c.fill();
    }
  }
  if (A.has("stetoskop") && !back) {
    const ab = "#6a6e76";
    if (side) { tali(c, [[g.x(0, -1) + 4, g.y(0) - 4], [N[0], g.y(0) - 14], [g.x(0.1, 1) - 2, g.y(0.05)]], ab, 6); tali(c, [[g.x(0.1, 1) - 2, g.y(0.05)], [g.x(0.3, 1) - 6, g.y(0.36)]], ab, 6, false); }
    else {
      tali(c, [[N[0] - wn, g.y(0) + 2], [N[0], g.y(0) - 22], [N[0] + wn, g.y(0) + 2]], ab, 6);
      tali(c, [[N[0] - wn, g.y(0) + 2], [N[0] - wn * 1.1, g.y(0.22)], [N[0] - wn * 0.8, g.y(0.42)]], ab, 6);
      tali(c, [[N[0] + wn, g.y(0) + 2], [N[0] + wn * 1.05, g.y(0.18)], [N[0] + wn * 0.85, g.y(0.3)]], ab, 6);
      [-1, 1].forEach((d) => tali(c, [[N[0] + wn * 0.85, g.y(0.3)], [N[0] + wn * 0.85 + d * 12, g.y(0.36)]], "#c8ccd2", 4, false));
    }
    const dx = side ? g.x(0.3, 1) - 6 : N[0] - wn * 0.8, dy = side ? g.y(0.36) : g.y(0.42);
    c.fillStyle = "#c8ccd2"; c.beginPath(); c.arc(dx, dy + 6, 12, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke();
    c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(dx - 3, dy + 3, 3.5, 0, 7); c.fill();
  }
};

/* ------------------------------------------------------------------ LENGAN BAJU & TANGAN */
/** Setelah lengan digambar: lengan jaket/jas, jam tangan, gelang. `hanya` = indeks lengan yang digambar. */
export const aksLengan = (c: CanvasRenderingContext2D, p: RetroParams, g: GeoBadan, hanya: (0 | 1)[] = [0, 1]) => {
  setBaju3d(p, null, g.light);
  const A = daftarAks(p);
  if (!A.size) return;
  const lengan = LENGAN.find((j) => A.has(j));
  const titik = (i: 0 | 1, t: number): Pt => {
    const a = g.bahu[i], b = g.siku[i], d = g.tangan[i];
    if (g.lenganKurva) return [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * d[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * d[1]];
    return t < 0.5 ? lerp(a, b, t * 2) : lerp(b, d, (t - 0.5) * 2);
  };
  for (const i of hanya) {
    if (lengan) {
      const col = A.get(lengan)!, pts: Pt[] = []; for (let k = 0; k <= 12; k++) pts.push(titik(i, (k / 12) * 0.84));
      c.save(); c.lineCap = "round"; c.lineJoin = "round";
      const jalur = () => { c.beginPath(); pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); };
      jalur(); c.strokeStyle = INK; c.lineWidth = 32; c.stroke();
      jalur(); c.strokeStyle = col; c.lineWidth = 22; c.stroke();
      jalur(); c.strokeStyle = "rgba(255,255,255,0.25)"; c.lineWidth = 5; c.translate(g.light * 4, -3); c.stroke();
      c.restore();
      const m = pts[pts.length - 1], m0 = pts[pts.length - 2], ang = Math.atan2(m[1] - m0[1], m[0] - m0[0]);
      c.save(); c.translate(m[0], m[1]); c.rotate(ang); c.fillStyle = lengan === "jaketOjol" ? "#1c2a20" : dark(col, 0.25); c.beginPath(); c.roundRect(-8, -14, 12, 28, 4); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.restore();
    }
    const bdr = A.get("benderaLengan");
    if (bdr && (g.mode === "side" ? i === 1 : true)) {
      const q0 = titik(i, 0.1), q1 = titik(i, 0.22), a2 = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
      c.save(); c.translate(q1[0], q1[1]); c.rotate(a2 - Math.PI / 2);
      if (g.mode !== "back") { c.fillStyle = bdr; c.fillRect(-15, -10, 30, 10); c.fillStyle = "#f6f2ea"; c.fillRect(-15, 0, 30, 10); c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(-15, -10, 30, 20); }
      c.restore();
    }
    const pergelangan = titik(i, 0.9), pre = titik(i, 0.8), ang = Math.atan2(pergelangan[1] - pre[1], pergelangan[0] - pre[0]);
    const jam = A.get("jamTangan"), gel = A.get("gelang");
    const pakaiJam = jam && (g.mode === "side" ? i === 1 : i === 0) && !lengan;
    const pakaiGelang = gel && (g.mode === "side" ? i === 1 && !jam : i === 1);
    if (pakaiJam) { c.save(); c.translate(pergelangan[0], pergelangan[1]); c.rotate(ang); c.fillStyle = jam!; c.beginPath(); c.roundRect(-6, -12, 12, 24, 3); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(); c.fillStyle = "#e8ecf0"; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); c.stroke(); c.restore(); }
    if (pakaiGelang) { c.save(); c.translate(pergelangan[0], pergelangan[1]); c.rotate(ang); c.strokeStyle = gel!; c.lineWidth = 4.5; [-4, 4].forEach((dx) => { c.beginPath(); c.ellipse(dx, 0, 3.5, 11, 0, 0, 7); c.stroke(); }); c.restore(); }
  }
};

/* ------------------------------------------------------------------ KAKI */
export const aksKaki = (c: CanvasRenderingContext2D, p: RetroParams, k: GeoKaki) => {
  setBaju3d(p, null, 1);
  const A = daftarAks(p);
  const sandal = A.get("sandal"), bot = A.get("sepatuBot"), sek = A.has("sepatuSekolah");
  if (!sandal && !bot && !sek) return;
  [0, 1].forEach((i) => {
    const f = k.kaki[i], kn = k.lutut[i], dir = k.mode === "side" ? 1 : i === 0 ? -1 : 1;
    const sx = f[0] + (k.mode === "side" ? 16 : k.mode === "back" ? dir * 4 : dir * 12), sy = f[1] + 4, rx = k.mode === "back" ? 22 : 30;
    const sepatu = (col: string, gloss = 0.28, rxx = rx, ry = 13) => { c.fillStyle = col; c.beginPath(); c.ellipse(sx, sy, rxx, ry, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fillStyle = `rgba(255,255,255,${gloss})`; c.beginPath(); c.ellipse(sx + (k.mode === "back" ? 0 : dir * 6), sy - 5, 10, 3.5, 0, 0, 7); c.fill(); };
    c.save(); c.lineCap = "round";
    if (bot) {
      const top = lerp(kn, f, 0.3);
      c.strokeStyle = INK; c.lineWidth = 40; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(f[0], f[1]); c.stroke();
      c.strokeStyle = bot; c.lineWidth = 30; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(f[0], f[1]); c.stroke();
      sepatu(bot, 0.25, rx + 4, 15);
      c.fillStyle = lite(bot, 0.25); c.beginPath(); c.ellipse(top[0], top[1], 17, 6, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = 4; c.beginPath(); c.moveTo(top[0] + 7, top[1] + 10); c.lineTo(f[0] + 7, f[1] - 14); c.stroke();
    } else if (sek) {
      const top = lerp(kn, f, 0.72);
      c.strokeStyle = INK; c.lineWidth = 24; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(f[0], f[1]); c.stroke();
      c.strokeStyle = "#fbf7f0"; c.lineWidth = 15; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(f[0], f[1]); c.stroke();
      sepatu(INK, 0.4);
    } else if (sandal) {
      c.fillStyle = sandal; c.beginPath(); c.ellipse(sx, sy + 9, rx + 7, 7, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.strokeStyle = lite(sandal, 0.3); c.lineWidth = 5; c.beginPath(); c.moveTo(sx - 10, sy + 6); c.lineTo(f[0], f[1] - 2); c.lineTo(sx + 12, sy + 6); c.stroke();
    }
    c.restore();
  });
};

/* ------------------------------------------------------------------ KEPALA */
export const aksKepala = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, mode: "front" | "back" | "side", light: number) => {
  setBaju3d(p, null, light);
  const A = daftarAks(p);
  const hp = A.get("helmProyek"), hm = A.get("helmMotor");
  if (hp) {
    const ox = mode === "side" ? -R * 0.04 : 0;
    const dome = new Path2D(); dome.moveTo(cx + ox - R * 0.95, cy - R * 0.42); dome.bezierCurveTo(cx + ox - R * 1.05, cy - R * 1.45, cx + ox + R * 1.05, cy - R * 1.45, cx + ox + R * 0.95, cy - R * 0.42); dome.closePath();
    const brim = new Path2D(); brim.ellipse(cx + ox + (mode === "side" ? R * 0.14 : 0), cy - R * 0.42, R * (mode === "side" ? 1.18 : 1.12), R * 0.13, 0, 0, 7);
    isi(c, brim, hp, [cx - R * 1.2, cy - R * 0.6, cx + R * 1.2, cy - R * 0.3], light); tinta(c, brim, 10);
    isi(c, dome, hp, [cx - R, cy - R * 1.4, cx + R, cy - R * 0.4], light);
    c.save(); c.clip(dome); c.fillStyle = lite(hp, 0.3); c.beginPath(); c.roundRect(cx + ox - R * 0.12, cy - R * 1.4, R * 0.24, R, R * 0.1); c.fill();
    c.strokeStyle = dark(hp, 0.3); c.lineWidth = 4; c.beginPath(); c.roundRect(cx + ox - R * 0.12, cy - R * 1.4, R * 0.24, R, R * 0.1); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.5)"; c.beginPath(); c.ellipse(cx + ox + light * R * 0.45, cy - R * 0.95, R * 0.16, R * 0.08, light * 0.6, 0, 7); c.fill(); c.restore();
    tinta(c, dome, 10);
  }
  if (hm) {
    const sh = new Path2D();
    if (mode === "side") {
      sh.moveTo(cx + R * 0.86, cy - R * 0.38); sh.bezierCurveTo(cx + R * 0.7, cy - R * 1.3, cx - R * 1.3, cy - R * 1.3, cx - R * 1.12, cy + R * 0.2);
      sh.quadraticCurveTo(cx - R * 1.05, cy + R * 0.6, cx - R * 0.55, cy + R * 0.62); sh.lineTo(cx - R * 0.2, cy + R * 0.48); sh.quadraticCurveTo(cx + R * 0.05, cy - R * 0.2, cx + R * 0.86, cy - R * 0.38); sh.closePath();
    } else {
      sh.moveTo(cx - R * 1.12, cy + R * 0.45); sh.bezierCurveTo(cx - R * 1.3, cy - R * 1.5, cx + R * 1.3, cy - R * 1.5, cx + R * 1.12, cy + R * 0.45);
      if (mode === "front") { sh.lineTo(cx + R * 0.82, cy + R * 0.45); sh.lineTo(cx + R * 0.86, cy - R * 0.22); sh.quadraticCurveTo(cx, cy - R * 0.62, cx - R * 0.86, cy - R * 0.22); sh.lineTo(cx - R * 0.82, cy + R * 0.45); }
      else sh.quadraticCurveTo(cx, cy + R * 0.7, cx - R * 1.12, cy + R * 0.45);
      sh.closePath();
    }
    isi(c, sh, hm, [cx - R * 1.2, cy - R * 1.3, cx + R * 1.2, cy + R * 0.6], light);
    c.save(); c.clip(sh); c.fillStyle = "rgba(255,255,255,0.45)"; c.beginPath(); c.ellipse(cx + light * R * 0.45, cy - R * 0.8, R * 0.2, R * 0.1, light * 0.6, 0, 7); c.fill();
    c.strokeStyle = lite(hm, 0.35); c.lineWidth = 8; c.beginPath(); c.moveTo(cx - R * 1.2, cy - R * 0.32); c.quadraticCurveTo(cx, cy - R * 0.7, cx + R * 1.2, cy - R * 0.32); c.stroke(); c.restore();
    tinta(c, sh, 10);
    if (mode !== "back") {
      // kaca visor terangkat
      const v = new Path2D();
      if (mode === "side") { v.moveTo(cx + R * 0.95, cy - R * 0.62); v.quadraticCurveTo(cx + R * 0.6, cy - R * 1.12, cx - R * 0.1, cy - R * 1.12); v.lineTo(cx, cy - R * 0.92); v.quadraticCurveTo(cx + R * 0.55, cy - R * 0.9, cx + R * 0.82, cy - R * 0.5); v.closePath(); }
      else { v.moveTo(cx - R * 0.9, cy - R * 0.5); v.quadraticCurveTo(cx, cy - R * 1.02, cx + R * 0.9, cy - R * 0.5); v.lineTo(cx + R * 0.86, cy - R * 0.7); v.quadraticCurveTo(cx, cy - R * 1.2, cx - R * 0.86, cy - R * 0.7); v.closePath(); }
      c.fillStyle = "rgba(170,205,235,0.6)"; c.fill(v); tinta(c, v, 6);
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath();
      if (mode === "side") { c.moveTo(cx - R * 0.3, cy + R * 0.5); c.quadraticCurveTo(cx + R * 0.1, cy + R * 1.0, cx + R * 0.45, cy + R * 0.9); }
      else { c.moveTo(cx - R * 0.82, cy + R * 0.4); c.quadraticCurveTo(cx, cy + R * 1.2, cx + R * 0.82, cy + R * 0.4); }
      c.stroke();
    }
  }
};

/* ------------------------------------------------------------------ WAJAH */
export const aksWajah = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, mode: "front" | "side") => {
  setBaju3d(p, null, 1);
  const A = daftarAks(p);
  const turn = mode === "front" ? p.turn ?? 0 : 0;
  const fx = cx + turn * R * 0.3, ey = cy + R * 0.02, sep = R * 0.33 * (1 - Math.abs(turn) * 0.15);
  const mk = A.get("masker");
  if (mk) {
    const q = new Path2D();
    if (mode === "side") { q.moveTo(cx + R * 0.3, cy + R * 0.12); q.quadraticCurveTo(cx + R * 0.8, cy + R * 0.02, cx + R * 1.1, cy + R * 0.16); q.quadraticCurveTo(cx + R * 1.12, cy + R * 0.58, cx + R * 0.86, cy + R * 0.7); q.quadraticCurveTo(cx + R * 0.5, cy + R * 0.78, cx + R * 0.3, cy + R * 0.66); q.closePath(); }
    else { q.moveTo(fx - R * 0.48, cy + R * 0.16); q.quadraticCurveTo(fx, cy + R * 0.06, fx + R * 0.48, cy + R * 0.16); q.lineTo(fx + R * 0.44, cy + R * 0.62); q.quadraticCurveTo(fx, cy + R * 0.8, fx - R * 0.44, cy + R * 0.62); q.closePath(); }
    c.save(); c.strokeStyle = "#e8f4f8"; c.lineWidth = 5;
    if (mode === "side") { c.beginPath(); c.moveTo(cx + R * 0.32, cy + R * 0.2); c.lineTo(cx - R * 0.08, cy + R * 0.08); c.moveTo(cx + R * 0.32, cy + R * 0.6); c.lineTo(cx - R * 0.08, cy + R * 0.2); c.stroke(); }
    else [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(fx + d * R * 0.46, cy + R * 0.22); c.lineTo(cx + d * R * 0.98, cy + R * 0.1); c.moveTo(fx + d * R * 0.44, cy + R * 0.56); c.lineTo(cx + d * R * 0.98, cy + R * 0.2); c.stroke(); });
    c.restore();
    isi(c, q, mk, [cx - R * 0.5, cy, cx + R * 0.5, cy + R * 0.8], p.light ?? 1);
    c.save(); c.clip(q); c.strokeStyle = dark(mk, 0.25); c.lineWidth = 3; [0.3, 0.44, 0.58].forEach((t) => { c.beginPath(); c.moveTo(cx - R * 1.2, cy + R * t); c.lineTo(cx + R * 1.2, cy + R * (t - 0.02)); c.stroke(); }); c.restore();
    tinta(c, q, 6);
  }
  const kh = A.has("kacamataHitam");
  if (kh) {
    c.save();
    const lensa = (x: number, w: number) => { const q = kotakBulat(x - w / 2, ey - R * 0.15, w, R * 0.28, R * 0.1); c.fillStyle = "#1c1c26"; c.fill(q); c.save(); c.clip(q); c.strokeStyle = "rgba(255,255,255,0.4)"; c.lineWidth = 6; c.beginPath(); c.moveTo(x - w * 0.2, ey + R * 0.15); c.lineTo(x + w * 0.2, ey - R * 0.15); c.stroke(); c.restore(); tinta(c, q, 6); };
    if (mode === "side") { lensa(cx + R * 0.48, R * 0.3); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(cx + R * 0.33, ey - R * 0.06); c.lineTo(cx - R * 0.25, ey - R * 0.1); c.stroke(); }
    else { [-1, 1].forEach((d) => lensa(fx + d * sep, R * 0.4)); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(fx - sep + R * 0.2, ey - R * 0.05); c.quadraticCurveTo(fx, ey - R * 0.12, fx + sep - R * 0.2, ey - R * 0.05); c.stroke(); }
    c.restore();
  }
  if (A.has("plester")) {
    const x = mode === "side" ? cx + R * 0.3 : fx + R * 0.42, y = cy - R * 0.5;
    c.save(); c.translate(x, y);
    [0.6, -0.6].forEach((a) => { c.save(); c.rotate(a); const q = kotakBulat(-R * 0.22, -R * 0.065, R * 0.44, R * 0.13, R * 0.05); c.fillStyle = "#e8c49a"; c.fill(q); tinta(c, q, 4); c.fillStyle = "#c89a6a"; [-0.08, 0, 0.08].forEach((dx) => { c.beginPath(); c.arc(dx * R, 0, 2, 0, 7); c.fill(); }); c.restore(); });
    c.restore();
  }
};
