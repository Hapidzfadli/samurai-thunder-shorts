/* ================================================================== */
/* drawRetro: gaya tokoh "kartun kepala bulat" dengan render ilustratif */
/*   - kepala bulat putih, bayangan cel tegas lavender di satu sisi     */
/*   - rambut bergradasi + kilap + helai, menjatuhkan bayangan ke dahi  */
/*   - kelopak mata berbayang, alis tebal, mulut bergigi                */
/*   - badan kacang bergradasi + bayangan cel + lipatan kain putih      */
/*   - garis tinta TEBAL, lengan/kaki garis tinta, tangan bulatan pekat */
/* Kanvas 600x1000 (sama dengan BeanCard), telapak di y = 960.          */
/* ================================================================== */
import { aksBelakangBadan, aksDepanBadan, aksKaki, aksKepala, aksLengan, aksWajah, daftarAks, kainMotif, kondisiKain, teksKaos, tetesAir, type AksItem, type GeoBadan, type Kondisi, type Motif } from "./pakaian";
export type RetroBuild = "kurus" | "sedang" | "gendut" | "pir" | "kekar";
export type RetroExpr = "senang" | "licik" | "datar" | "kaget" | "marah" | "takut" | "meringis" | "sedih" | "nyengir" | "tertawa" | "bingung" | "bangga" | "lega";
export type RetroView = "front" | "back" | "side" | "sideR" | "sideL";

export const RETRO_EXPRS: readonly RetroExpr[] = [
  "senang",
  "nyengir",
  "licik",
  "datar",
  "kaget",
  "takut",
  "meringis",
  "marah",
  "sedih",
  "tertawa",
  "bingung",
  "bangga",
  "lega",
] as const;

export const RETRO_VIEWS: readonly { id: RetroView; label: string }[] = [
  { id: "front", label: "Depan" },
  { id: "sideR", label: "Samping Kanan" },
  { id: "back", label: "Belakang" },
  { id: "sideL", label: "Samping Kiri" },
] as const;

export type RetroParams = {
  build: RetroBuild;
  shirt: string;
  pants?: string;
  pantsFrac?: number;
  hair?: "cap" | "bun" | "bob" | "side" | "bald" | "flat";
  hairColor?: string;
  hat?: "none" | "bowler" | "fedora" | "police" | "cap" | "caping" | "ranger" | "hood" | "peci" | "hijab" | "helm" | "baret";
  /** warna lencana topi baret (bawaan emas) */
  hatBadge?: string;
  hatColor?: string;
  glasses?: "none" | "round";
  mustache?: boolean;
  tie?: string;
  tieStripe?: string;
  collar?: boolean;
  lapel?: string; // warna dalaman V (kemeja di balik jas/rompi)
  buttons?: boolean;
  pocket?: boolean;
  pen?: string;
  badge?: string;
  nametag?: boolean;
  apron?: string; // celemek kerja (warna)
  belt?: string;
  expr?: RetroExpr;
  look?: number; // -1..1 lirikan
  turn?: number; // -1..1 wajah bergeser (tiga-perempat kiri/kanan)
  back?: boolean; // tampak belakang (berjalan menjauh): tanpa wajah & detail depan
  view?: RetroView; // front | back | side/sideR (menghadap kanan) | sideL (menghadap kiri)
  pitch?: number; // derajat, badan condong ke depan (tampak samping)
  lean?: number; // derajat: badan miring (berat badan berpindah), poros di telapak kaki; + = ke kanan kanvas
  squash?: number; // -0.3..0.3: + = memampat (mendarat/menunduk), - = memanjang (melompat), poros di telapak
  armL?: [number, number]; // [bahu, siku] derajat; 0 = menggantung, + = ke kanan kanvas
  armR?: [number, number];
  legL?: [number, number];
  legR?: [number, number];
  light?: 1 | -1; // sisi datang cahaya di kanvas (+1 kanan)
  sweat?: boolean;
  soot?: number; // 0..1 noda jelaga di wajah (habis tersambar petir)
  xray?: number; // 0..1 mode tersetrum: badan biru tembus pandang + kerangka putih (selalu tampak depan)
  dizzy?: boolean; // mata spiral (pusing/kekenyangan)
  belly?: number; // 0..1 perut membuncit bulat (tampak depan)
  blink?: boolean;
  mouthOpen?: number;
  /* ---- rig wajah kontinu (opsional; bila diisi menimpa kedip/mulut biner. Lihat faceLife.ts) ---- */
  /** gaya wajah: "v2" (bawaan sejak 18 Des 2026: mata putih + pupil + kelopak tebal, alis meruncing selalu di atas rambut,
   *  telinga C, hidung kait, garis pipi) atau "v1" (wajah lama, untuk arsip) */
  wajah?: "v1" | "v2" | "v3";
  /** v3: cahaya adegan pada tokoh — warna sisi kunci (arah `light`) & sisi isi, kekuatan 0..1 */
  cahaya?: { kunci: string; isi: string; kuat?: number };
  /** v3: saku dada (bawaan ada) */
  saku?: boolean;
  lidL?: number; // 0 terbuka .. 1 tertutup, mata kiri kanvas
  lidR?: number;
  browL?: [number, number]; // [kemiringan derajat (+ = ujung dalam turun/marah), angkat -1..1] ditambahkan ke ekspresi
  browR?: [number, number];
  lookY?: number; // -1..1 lirikan vertikal
  gloves?: string; // warna sarung tinju (ke dua tangan); undefined = tangan bulat tinta biasa
  mouth?: { open: number; smile: number; smirk?: number; teeth?: number; round?: number }; // open 0..1, smile -1..1, smirk -1..1 (+ = sisi kanan naik), teeth 0..1, round -1..1 (+ = bulat O/U, - = melebar I/E)
  bob?: number;
  headTilt?: number;
  seed?: number;
  /* ---- warga beragam (opsional; tokoh utama tetap kepala putih khas) ---- */
  skin?: string; // warna kulit kepala; undefined = putih khas "Hacker Gagal"
  umur?: "anak" | "dewasa" | "lansia"; // anak: badan pendek kepala besar; lansia: bungkuk
  tongkat?: string | boolean; // tongkat jalan di tangan kanan (warna kayu atau true)
  handL?: Tangan; // bentuk tangan: bulat (bawaan) | genggam | tunjuk | jempol | telapak
  handR?: Tangan;
  /* ---- pakaian & aksesori (pakaian.ts, kostum.ts) ---- */
  aksesori?: AksItem[]; // slot kepala/wajah/leher/badan/pinggang/tangan/kaki/punggung
  motif?: Motif; // motif kain baju
  motifWarna?: string;
  kondisi?: Kondisi; // basah/lumpur/debu/sobek/gosong 0..1
  teksKaos?: string; // tulisan di dada kaos ("\n" = baris baru)
  teksKaosWarna?: string;
  /** 2.5D berlapis (rig25.tsx): "badan" = semua kecuali lengan depan, "lengan" = lengan depan saja; bawaan = semua */
  lapis?: "semua" | "badan" | "lengan";
};
export type Tangan = "bulat" | "genggam" | "tunjuk" | "jempol" | "telapak";
export const TANGAN: readonly Tangan[] = ["bulat", "genggam", "tunjuk", "jempol", "telapak"] as const;

export const INK = "#22160f";
const LW = 15; // tebal garis tinta badan/kepala
const LIMB = 13; // tebal lengan/kaki

type Shape = { R: number; bw: number; bh: number; leg: number; arm: number; prof: (t: number) => number };
/** Bentuk badan menurut build + umur (anak: kepala besar, badan & kaki pendek). */
const shapeOf = (p: RetroParams): Shape => {
  const s = SH[p.build];
  if (p.umur === "anak") return { ...s, R: s.R * 0.9, bw: s.bw * 0.78, bh: s.bh * 0.62, leg: s.leg * 0.55, arm: s.arm * 0.62 };
  if (p.umur === "lansia") return { ...s, leg: s.leg * 0.92, bh: s.bh * 0.95 };
  return s;
};
const SH: Record<RetroBuild, Shape> = {
  kurus: { R: 132, bw: 150, bh: 250, leg: 300, arm: 210, prof: (t) => 0.86 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.1)) },
  sedang: { R: 140, bw: 190, bh: 250, leg: 250, arm: 200, prof: (t) => 0.8 + 0.2 * Math.sin((Math.PI * t) / 1.2) },
  gendut: { R: 146, bw: 290, bh: 290, leg: 180, arm: 180, prof: (t) => 0.78 + 0.22 * Math.sin(Math.PI * t) },
  pir: { R: 136, bw: 230, bh: 280, leg: 220, arm: 190, prof: (t) => 0.55 + 0.45 * Math.pow(t, 0.9) },
  kekar: { R: 136, bw: 260, bh: 280, leg: 240, arm: 220, prof: (t) => 1 - 0.3 * t * t },
};

/* ---------------------------------------------------------- warna */
const hex = (c: string) => { const h = c.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const rgb = (a: number[]) => `rgb(${a.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(",")})`;
export const mix = (a: string, b: string, k: number) => { const A = hex(a), B = hex(b); return rgb(A.map((v, i) => v + (B[i] - v) * k)); };
const lite = (c: string, k: number) => mix(c, "#ffffff", k);
const dark = (c: string, k: number) => mix(c, "#2a1630", k); // gelap condong ungu (bayangan hangat-dingin)

/** Palet kulit kepala. Bawaan = putih khas + bayangan lavender; `skin` = warna kulit warga. */
const kulit = (p: RetroParams) => {
  const k = p.skin;
  if (!k && p.wajah === "v3") return { hi: "#fffbf2", base: "#f6eedf", lo: "#ecdfc8", cel: "#d9c6a6", dagu: "rgba(150,110,70,0.28)", lid: "#e6d6ba", hidung: "#f6eedf" };
  if (!k) return { hi: "#ffffff", base: "#f4f0f2", lo: "#e6dee8", cel: "#cbbfd8", dagu: "rgba(160,140,190,0.35)", lid: "#d9cfe0", hidung: "#f4eeee" };
  return { hi: lite(k, 0.28), base: k, lo: dark(k, 0.1), cel: dark(k, 0.24), dagu: "rgba(70,40,60,0.25)", lid: dark(k, 0.16), hidung: lite(k, 0.12) };
};
/** Warna kulit warga Indonesia: sawo matang (gelap) → kuning langsat (terang). */
export const KULIT = { sawoGelap: "#9a6644", sawoMatang: "#b07a52", coklatMuda: "#c48d62", kuningLangsat: "#e2b88e", langsatTerang: "#efcba4" } as const;

/* ---------------------------------------------------------- geometri dasar */
type Pt = [number, number];
const R_ = (d: number) => (d * Math.PI) / 180;
const tip = (x: number, y: number, L: number, deg: number): Pt => [x - Math.sin(R_(deg)) * L * -1, y + Math.cos(R_(deg)) * L];

/** jalur halus tertutup melalui titik (Catmull-Rom → kuadratik) */
const blobPath = (pts: Pt[]) => {
  const p = new Path2D();
  const n = pts.length;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const a = pts[i], m = mid(a, pts[(i + 1) % n]); p.quadraticCurveTo(a[0], a[1], m[0], m[1]); }
  p.closePath();
  return p;
};
const ink = (c: CanvasRenderingContext2D, p: Path2D, w = LW) => { c.save(); c.lineJoin = "round"; c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = w; c.stroke(p); c.restore(); };

/** isi bergaya ilustrasi: gradasi terang→gelap + bayangan cel tegas + pantulan tepi */
const paint = (c: CanvasRenderingContext2D, p: Path2D, base: string, box: [number, number, number, number], light: number, o: { cel?: number; celCol?: string; rim?: boolean; grad?: number } = {}) => {
  const [x0, y0, x1, y1] = box;
  const w = x1 - x0, h = y1 - y0;
  const lx = light > 0 ? x1 : x0, fx = light > 0 ? x0 : x1;
  c.save();
  c.clip(p);
  const g = c.createLinearGradient(lx, y0, fx, y1);
  const gk = o.grad ?? 1;
  g.addColorStop(0, lite(base, 0.2 * gk));
  g.addColorStop(0.45, base);
  g.addColorStop(1, dark(base, 0.28 * gk));
  c.fillStyle = g;
  c.fillRect(x0 - 20, y0 - 20, w + 40, h + 40);
  // bayangan cel: elips besar di sisi jauh dari cahaya, tepi tegas
  const cel = o.cel ?? 0.36;
  if (cel > 0) {
    c.fillStyle = o.celCol ?? dark(base, 0.32);
    c.globalAlpha = 0.85;
    c.beginPath();
    c.ellipse(fx + (light > 0 ? -w * (0.5 - cel) : w * (0.5 - cel)) + (light > 0 ? -w * 0.05 : w * 0.05), y0 + h * 0.62, w * 0.62, h * 0.85, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }
  // pantulan tepi tipis sisi cahaya
  if (o.rim !== false) {
    c.strokeStyle = lite(base, 0.55);
    c.globalAlpha = 0.55;
    c.lineWidth = 10;
    c.translate(light > 0 ? -7 : 7, 4);
    c.stroke(p);
    c.globalAlpha = 1;
  }
  c.restore();
};

/* ---------------------------------------------------------- rangka */
const GROUND = 960;
type Rig = { s: Shape; cx: number; hipY: number; bodyTop: number; headCx: number; headCy: number; R: number; shL: Pt; shR: Pt; hipL: Pt; hipR: Pt };
const rig = (p: RetroParams): Rig => {
  const s = shapeOf(p);
  const cx = 300;
  const La = s.leg / 2;
  let extC = 0;
  [p.legL ?? [4, -2], p.legR ?? [-4, 2]].forEach((a) => { const kn = La * Math.cos(R_(a[0])); const ft = kn + (La - 8) * Math.cos(R_(a[0] + a[1])); extC = Math.max(extC, kn + 12, ft + 17); });
  const hipY = GROUND + 14 - extC - (p.bob ?? 0); // kaki otomatis menapak lantai walau lutut ditekuk
  const bodyTop = hipY - s.bh;
  const R = s.R;
  const headCy = bodyTop - R * (p.umur === "lansia" ? 0.48 : 0.62); // lansia: kepala turun (bungkuk)
  const headCx = cx + (p.turn ?? 0) * 10;
  const shY = bodyTop + s.bh * 0.24;
  const half = (t: number) => (s.bw / 2) * s.prof(t);
  return { s, cx, hipY, bodyTop, headCx, headCy, R, shL: [cx - half(0.24) + 10, shY], shR: [cx + half(0.24) - 10, shY], hipL: [cx - s.bw * 0.2, hipY - 14], hipR: [cx + s.bw * 0.2, hipY - 14] };
};
const isBackView = (p: RetroParams) => Boolean(p.back || p.view === "back");
const isSideRight = (p: RetroParams) => (p.view === "side" || p.view === "sideR") && !isBackView(p);
const isSideLeft = (p: RetroParams) => p.view === "sideL" && !isBackView(p);

const applyCanvasTransform = (pt: Pt, p: RetroParams): Pt => {
  const sq = p.squash ?? 0;
  const ln = p.lean ?? 0;
  if (!sq && !ln) return pt;
  let dx = pt[0] - 300;
  let dy = pt[1] - GROUND;
  if (sq) {
    dx *= 1 + sq * 0.6;
    dy *= 1 - sq;
  }
  if (ln) {
    const th = R_(ln);
    const cosA = Math.cos(th);
    const sinA = Math.sin(th);
    const rx = dx * cosA - dy * sinA;
    const ry = dx * sinA + dy * cosA;
    dx = rx;
    dy = ry;
  }
  return [300 + dx, GROUND + dy];
};

export const retroHandCanvas = (p: RetroParams, side: "L" | "R"): Pt => {
  if (isSideRight(p)) {
    const sr = sideRig(p);
    return applyCanvasTransform(sr.hand[side === "L" ? 0 : 1], p);
  }
  if (isSideLeft(p)) {
    const sr = sideRig(p);
    const [hx, hy] = sr.hand[side === "L" ? 1 : 0];
    return applyCanvasTransform([600 - hx, hy], p);
  }
  const r = rig(p);
  const sh = side === "L" ? r.shL : r.shR;
  const a = (side === "L" ? p.armL : p.armR) ?? [side === "L" ? -16 : 16, side === "L" ? 8 : -8];
  const L = r.s.arm / 2;
  const el = tip(sh[0], sh[1], L, a[0]);
  return applyCanvasTransform(tip(el[0], el[1], L, a[0] + a[1]), p);
};

/* ---------------------------------------------------------- bagian tubuh */
const bodyPath = (r: Rig) => {
  const { s, cx, bodyTop, hipY } = r;
  const pts: Pt[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([cx + (s.bw / 2) * s.prof(t), bodyTop + t * s.bh]); }
  pts.push([cx + s.bw * 0.28, hipY + 18], [cx, hipY + 26], [cx - s.bw * 0.28, hipY + 18]);
  for (let i = N; i >= 0; i--) { const t = i / N; pts.push([cx - (s.bw / 2) * s.prof(t), bodyTop + t * s.bh]); }
  pts.push([cx - s.bw * 0.22, bodyTop - 14], [cx, bodyTop - 20], [cx + s.bw * 0.22, bodyTop - 14]);
  return blobPath(pts);
};

const limb = (c: CanvasRenderingContext2D, a: Pt, b: Pt, d: Pt) => {
  c.save();
  c.strokeStyle = INK; c.lineWidth = LIMB; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], d[0], d[1]); c.stroke();
  c.restore();
};

const drawLegs = (c: CanvasRenderingContext2D, p: RetroParams, r: Rig) => {
  const L = r.s.leg / 2;
  const back = isBackView(p);
  ([["L", r.hipL, p.legL ?? [4, -2]], ["R", r.hipR, p.legR ?? [-4, 2]]] as [string, Pt, [number, number]][]).forEach(([sd, h, a]) => {
    const k = tip(h[0], h[1], L, a[0]);
    const f = tip(k[0], k[1], L - 8, a[0] + a[1]);
    limb(c, h, k, f);
    const dir = sd === "L" ? -1 : 1;
    c.save();
    c.fillStyle = INK;
    if (back) {
      // Tumit sepatu tampak belakang (oval simetris tanpa moncong depan)
      c.beginPath(); c.ellipse(f[0] + dir * 4, f[1] + 4, 22, 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.beginPath(); c.ellipse(f[0] + dir * 4, f[1] + 7, 11, 3, 0, 0, Math.PI * 2); c.fill();
    } else {
      c.beginPath(); c.ellipse(f[0] + dir * 12, f[1] + 4, 30, 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(255,255,255,0.28)";
      c.beginPath(); c.ellipse(f[0] + dir * 18, f[1] - 1, 10, 3.5, 0, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  });
};

/** Sarung tinju: bulatan besar berwarna + ibu jari + manset putih di pergelangan, arah mengikuti lengan bawah. */
const glove = (c: CanvasRenderingContext2D, hd: Pt, from: Pt, col: string) => {
  const ang = Math.atan2(hd[1] - from[1], hd[0] - from[0]);
  c.save(); c.translate(hd[0], hd[1]); c.rotate(ang);
  c.fillStyle = "#f4f0ea"; c.strokeStyle = INK; c.lineWidth = 6;
  c.beginPath(); c.roundRect(-30, -17, 18, 34, 6); c.fill(); c.stroke();           // manset
  c.fillStyle = col;
  c.beginPath(); c.ellipse(14, 0, 34, 31, 0, 0, Math.PI * 2); c.fill(); c.stroke(); // badan sarung
  c.beginPath(); c.ellipse(8, -20, 15, 11, -0.3, 0, Math.PI * 2); c.fill(); c.stroke(); // ibu jari
  c.fillStyle = "rgba(255,255,255,0.3)"; c.beginPath(); c.ellipse(20, -11, 11, 6, -0.4, 0, Math.PI * 2); c.fill();
  c.restore();
};

/**
 * Tangan bergaya tinta tebal. `from` = siku (arah lengan bawah), `sisi` = +1/-1 sisi ibu jari.
 *  bulat  : bulatan tinta + kilap (bawaan)
 *  genggam: kepalan dengan 3 lekuk buku jari
 *  tunjuk : kepalan + telunjuk lurus searah lengan
 *  jempol : kepalan + ibu jari tegak ke atas (dunia)
 *  telapak: telapak terbuka, 4 jari mengembang + ibu jari
 */
export const drawHand = (c: CanvasRenderingContext2D, hd: Pt, from: Pt, bentuk: Tangan = "bulat", sisi = 1) => {
  const ang = Math.atan2(hd[1] - from[1], hd[0] - from[0]);
  const kilap = "rgba(255,255,255,0.22)";
  c.save();
  c.fillStyle = INK; c.strokeStyle = INK; c.lineCap = "round"; c.lineJoin = "round";
  if (bentuk === "bulat") {
    c.beginPath(); c.arc(hd[0], hd[1], 19, 0, Math.PI * 2); c.fill();
    c.fillStyle = kilap; c.beginPath(); c.arc(hd[0] - 6, hd[1] - 7, 5, 0, Math.PI * 2); c.fill();
  } else if (bentuk === "jempol") {
    c.beginPath(); c.arc(hd[0], hd[1], 20, 0, Math.PI * 2); c.fill();
    c.lineWidth = 15; c.beginPath(); c.moveTo(hd[0] + sisi * 6, hd[1] - 8); c.lineTo(hd[0] + sisi * 9, hd[1] - 40); c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(hd[0] - sisi * 4, hd[1] - 4 + i * 9, 9, sisi > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, sisi > 0 ? Math.PI * 1.15 : Math.PI * 0.15); c.stroke(); }
    c.fillStyle = kilap; c.beginPath(); c.arc(hd[0] + sisi * 9, hd[1] - 36, 3.5, 0, 7); c.fill();
  } else {
    c.translate(hd[0], hd[1]); c.rotate(ang);
    if (bentuk === "genggam") {
      c.beginPath(); c.ellipse(2, 0, 22, 20, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 4;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(14, i * 11, 7, -Math.PI * 0.45, Math.PI * 0.45); c.stroke(); }
      c.fillStyle = kilap; c.beginPath(); c.arc(-4, -sisi * 9, 5, 0, 7); c.fill();
    } else if (bentuk === "tunjuk") {
      c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fill();
      c.lineWidth = 13; c.beginPath(); c.moveTo(8, -sisi * 5); c.lineTo(44, -sisi * 7); c.stroke();
      c.lineWidth = 11; c.beginPath(); c.moveTo(0, sisi * 10); c.lineTo(10, sisi * 19); c.stroke(); // ibu jari terlipat
      c.fillStyle = kilap; c.beginPath(); c.arc(40, -sisi * 9, 3, 0, 7); c.fill(); c.beginPath(); c.arc(-5, -6, 5, 0, 7); c.fill();
    } else {
      // telapak terbuka
      c.beginPath(); c.ellipse(8, 0, 19, 17, 0, 0, Math.PI * 2); c.fill();
      c.lineWidth = 9.5;
      [-0.75, -0.26, 0.22, 0.68].forEach((a, i) => { const L = i === 3 ? 21 : i === 0 ? 24 : 28; c.beginPath(); c.moveTo(16 + Math.cos(a) * 6, Math.sin(a) * 12); c.lineTo(16 + Math.cos(a) * (6 + L), Math.sin(a) * 12 + Math.sin(a) * L); c.stroke(); });
      c.lineWidth = 10.5; c.beginPath(); c.moveTo(4, -sisi * 12); c.lineTo(18, -sisi * 31); c.stroke();
      c.fillStyle = kilap; c.beginPath(); c.arc(4, 3, 5, 0, 7); c.fill();
    }
  }
  c.restore();
};

/** Tongkat jalan lansia: dari tangan lurus ke lantai, gagang melengkung di atas tangan. */
const drawTongkat = (c: CanvasRenderingContext2D, hd: Pt, warna: string, dir = 1) => {
  c.save(); c.lineCap = "round";
  const gagang = new Path2D(); gagang.moveTo(hd[0], GROUND - 4); gagang.lineTo(hd[0], hd[1] - 14); gagang.quadraticCurveTo(hd[0], hd[1] - 40, hd[0] - dir * 22, hd[1] - 34);
  c.strokeStyle = INK; c.lineWidth = 17; c.stroke(gagang);
  c.strokeStyle = warna; c.lineWidth = 9; c.stroke(gagang);
  c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(hd[0] - 2, GROUND - 30); c.lineTo(hd[0] - 2, hd[1] + 10); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.roundRect(hd[0] - 9, GROUND - 14, 18, 14, 4); c.fill(); // kaki karet
  c.restore();
};

const drawArm = (c: CanvasRenderingContext2D, p: RetroParams, r: Rig, side: "L" | "R") => {
  const sh = side === "L" ? r.shL : r.shR;
  const a = (side === "L" ? p.armL : p.armR) ?? [side === "L" ? -16 : 16, side === "L" ? 8 : -8];
  const L = r.s.arm / 2;
  const el = tip(sh[0], sh[1], L, a[0]);
  const hd = tip(el[0], el[1], L, a[0] + a[1]);
  limb(c, sh, el, hd);
  // tangan: bulatan tinta pekat + kilap (atau sarung tinju bila `gloves`)
  c.save();
  if (p.gloves) glove(c, hd, el, p.gloves);
  else drawHand(c, hd, el, (side === "L" ? p.handL : p.handR) ?? "bulat", side === "L" ? 1 : -1);
  c.restore();
};

const drawBody = (c: CanvasRenderingContext2D, p: RetroParams, r: Rig) => {
  const light = p.light ?? 1;
  const back = isBackView(p);
  const { s, cx, bodyTop, hipY } = r;
  const path = bodyPath(r);
  const box: [number, number, number, number] = [cx - s.bw / 2, bodyTop - 20, cx + s.bw / 2, hipY + 26];
  paint(c, path, p.shirt, box, light, { cel: 0.32 });
  const geo = geoDepan(p, r);
  c.save();
  c.clip(path);
  kainMotif(c, p, geo);
  const pyPants = hipY - s.bh * (p.pantsFrac ?? 0.2);
  // celana / pita bawah
  if (p.pants) {
    const pantsCol = p.pants;
    const pp = new Path2D(); pp.rect(cx - s.bw, pyPants, s.bw * 2, s.bh);
    c.save(); c.clip(pp); paint(c, path, pantsCol, box, light, { cel: 0.32, rim: false }); c.restore();
    c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(cx - s.bw, pyPants); c.quadraticCurveTo(cx, pyPants + (back ? 4 : 10), cx + s.bw, pyPants); c.stroke();
    if (p.belt) {
      c.fillStyle = p.belt; c.fillRect(cx - s.bw, pyPants - 2, s.bw * 2, 16);
      if (!back) {
        c.fillStyle = "#d8b050"; c.fillRect(cx - 14, pyPants - 2, 28, 16);
        c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(cx - 14, pyPants - 2, 28, 16);
      } else {
        // Lubang sabuk belakang (tanpa kepala gesper depan!)
        [-0.24, 0, 0.24].forEach((dx) => {
          const lx = cx + dx * s.bw - 4;
          c.fillStyle = dark(pantsCol, 0.25); c.fillRect(lx, pyPants - 5, 8, 22);
          c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(lx, pyPants - 5, 8, 22);
        });
      }
    }
    if (back) {
      // Dua saku belakang celana
      c.strokeStyle = dark(pantsCol, 0.45); c.lineWidth = 3.5;
      [-0.18, 0.18].forEach((dx) => {
        const kx = cx + dx * s.bw;
        c.beginPath(); c.moveTo(kx - 16, pyPants + 22); c.lineTo(kx + 16, pyPants + 22); c.stroke();
      });
    }
  }
  if (!back) {
    // dalaman V (kemeja di balik rompi/jas)
    if (p.lapel) {
      const v = new Path2D();
      v.moveTo(cx - s.bw * 0.2, bodyTop - 20); v.lineTo(cx, bodyTop + s.bh * 0.42); v.lineTo(cx + s.bw * 0.2, bodyTop - 20); v.closePath();
      c.fillStyle = p.lapel; c.fill(v);
      c.fillStyle = "rgba(60,40,80,0.18)"; c.fillRect(cx + (light > 0 ? -s.bw * 0.2 : 0), bodyTop - 20, s.bw * 0.2, s.bh * 0.45);
      c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = "round"; c.stroke(v);
    }
    // kerah putih depan
    if (p.collar) {
      c.fillStyle = "#f6f0ea"; c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = "round";
      [-1, 1].forEach((d) => { const k = new Path2D(); k.moveTo(cx, bodyTop + 8); k.lineTo(cx + d * 40, bodyTop - 14); k.lineTo(cx + d * 30, bodyTop + 34); k.closePath(); c.fill(k); c.stroke(k); });
    }
    // dasi bergaris diagonal
    if (p.tie) {
      const t = new Path2D();
      const ty = bodyTop + 14, tl = s.bh * 0.62;
      t.moveTo(cx - 13, ty); t.lineTo(cx + 13, ty); t.lineTo(cx + 22, ty + tl * 0.86); t.lineTo(cx, ty + tl); t.lineTo(cx - 22, ty + tl * 0.86); t.closePath();
      c.fillStyle = p.tie; c.fill(t);
      c.save(); c.clip(t);
      c.strokeStyle = p.tieStripe ?? lite(p.tie, 0.45); c.lineWidth = 6;
      for (let y = ty - 30; y < ty + tl + 30; y += 22) { c.beginPath(); c.moveTo(cx - 30, y); c.lineTo(cx + 30, y + 22); c.stroke(); }
      c.fillStyle = "rgba(30,10,30,0.25)"; c.fillRect(light > 0 ? cx - 30 : cx, ty, 30, tl);
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = "round"; c.stroke(t);
      const kn = new Path2D(); kn.moveTo(cx - 14, ty - 6); kn.lineTo(cx + 14, ty - 6); kn.lineTo(cx + 10, ty + 18); kn.lineTo(cx - 10, ty + 18); kn.closePath();
      c.fillStyle = dark(p.tie, 0.15); c.fill(kn); c.stroke(kn);
    }
    // kancing
    if (p.buttons) {
      const bx = cx + (p.tie ? 34 : 0);
      for (let i = 0; i < 3; i++) { c.fillStyle = lite(p.shirt, 0.5); c.beginPath(); c.arc(bx, bodyTop + s.bh * (0.38 + i * 0.16), 6.5, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); }
    }
    // saku dada + pena
    if (p.pocket) {
      const px = cx - s.bw * 0.3 - 6, py = bodyTop + s.bh * 0.3;
      if (p.pen) { c.fillStyle = p.pen; c.fillRect(px + 10, py - 18, 9, 30); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(px + 10, py - 18, 9, 30); }
      c.strokeStyle = dark(p.shirt, 0.35); c.lineWidth = 4; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 44, py); c.lineTo(px + 42, py + 40); c.lineTo(px + 2, py + 40); c.closePath(); c.stroke();
    }
    if (p.nametag) { const nx = cx + s.bw * 0.16, ny = bodyTop + s.bh * 0.3; c.fillStyle = "#f4ecd8"; c.fillRect(nx, ny, 46, 16); c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(nx, ny, 46, 16); c.fillStyle = "#5a4a6a"; c.fillRect(nx + 6, ny + 6, 32, 3); }
    if (p.badge) {
      const bx = cx - s.bw * 0.24, by = bodyTop + s.bh * 0.3;
      c.fillStyle = p.badge; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 7 : 16; c.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    }
    if (p.apron) {
      const ay = bodyTop + s.bh * 0.34;
      const ap = new Path2D(); ap.moveTo(cx - s.bw * 0.2, ay); ap.lineTo(cx + s.bw * 0.2, ay); ap.lineTo(cx + s.bw * 0.34, hipY + 20); ap.lineTo(cx - s.bw * 0.34, hipY + 20); ap.closePath();
      c.fillStyle = p.apron; c.fill(ap);
      c.save(); c.clip(ap); c.fillStyle = "rgba(40,20,50,0.22)"; c.fillRect(light > 0 ? cx - s.bw : cx, ay, s.bw, s.bh); c.fillStyle = dark(p.apron, 0.2); c.fillRect(cx - s.bw * 0.14, ay + s.bh * 0.28, s.bw * 0.28, s.bh * 0.2); c.restore();
      c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = "round"; c.stroke(ap);
      c.strokeStyle = dark(p.apron, 0.25); c.lineWidth = 7; c.beginPath(); c.moveTo(cx - s.bw * 0.2, ay); c.lineTo(cx - s.bw * 0.1, bodyTop - 6); c.moveTo(cx + s.bw * 0.2, ay); c.lineTo(cx + s.bw * 0.1, bodyTop - 6); c.stroke();
    }
  } else {
    // Detail punggung tampak belakang: kerah tengkuk, garis jahitan punggung jas/rompi, atau pita celemek belakang
    if (p.collar) {
      const kc = new Path2D();
      kc.moveTo(cx - 42, bodyTop - 12); kc.quadraticCurveTo(cx, bodyTop + 14, cx + 42, bodyTop - 12);
      kc.lineTo(cx + 36, bodyTop + 12); kc.quadraticCurveTo(cx, bodyTop + 26, cx - 36, bodyTop + 12); kc.closePath();
      c.fillStyle = "#f6f0ea"; c.fill(kc); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(kc);
    }
    // Garis jahitan tengah punggung + yoke bahu
    c.strokeStyle = dark(p.shirt, 0.36); c.lineWidth = 4.5; c.lineCap = "round";
    c.beginPath(); c.moveTo(cx - s.bw * 0.42, bodyTop + s.bh * 0.22); c.quadraticCurveTo(cx, bodyTop + s.bh * 0.28, cx + s.bw * 0.42, bodyTop + s.bh * 0.22); c.stroke();
    c.beginPath(); c.moveTo(cx, bodyTop + s.bh * 0.25); c.lineTo(cx, (p.pants ? pyPants : hipY) - 6); c.stroke();
    if (p.apron) {
      const wy = bodyTop + s.bh * 0.56;
      c.fillStyle = p.apron; c.fillRect(cx - s.bw, wy, s.bw * 2, 14);
      c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(cx - s.bw, wy, s.bw * 2, 14);
      c.beginPath(); c.ellipse(cx - 14, wy + 7, 13, 8, -0.3, 0, 7); c.ellipse(cx + 14, wy + 7, 13, 8, 0.3, 0, 7); c.fill(); c.stroke();
    }
  }
  if (v3(p)) kainDetail(c, p, cx, bodyTop, s.bw, s.bh, light, p.pants ? pyPants : hipY);
  teksKaos(c, p, geo);
  // lipatan kain: lengkung putih tipis (seperti sorotan kain di referensi)
  c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 5; c.lineCap = "round";
  const fy = bodyTop + s.bh * 0.5;
  if (!v3(p)) [[-0.26, 0], [-0.22, 0.1], [0.24, 0.05]].forEach(([dx, dy], i) => { const x = cx + dx * s.bw, y = fy + dy * s.bh; c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x, y + 9 + i * 2, x + 16, y - 2); c.stroke(); });
  kondisiKain(c, p, geo);
  c.restore();
  ink(c, path);
  tetesAir(c, p, geo);
};

/* ---------------------------------------------------------- kepala */
const headPath = (cx: number, cy: number, R: number) => {
  // hampir bulat, sedikit melebar di pipi
  const pts: Pt[] = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const k = 1 + 0.035 * Math.max(0, Math.sin(a)); pts.push([cx + Math.cos(a) * R * 1.04 * k, cy + Math.sin(a) * R * 0.97]); }
  return blobPath(pts);
};

const hairCap = (cx: number, cy: number, R: number, style: RetroParams["hair"], turn: number): Path2D => {
  const p = new Path2D();
  const part = cx + turn * R * 0.3;
  if (style === "flat") {
    p.moveTo(cx - R * 1.02, cy - R * 0.05);
    p.bezierCurveTo(cx - R * 1.1, cy - R * 1.2, cx + R * 1.1, cy - R * 1.2, cx + R * 1.02, cy - R * 0.05);
    p.bezierCurveTo(cx + R * 0.7, cy - R * 0.55, cx - R * 0.7, cy - R * 0.55, cx - R * 1.02, cy - R * 0.05);
    return p;
  }
  const sideDrop = style === "bob" ? 0.8 : style === "bun" ? 0.12 : 0.05;
  // titik kendali dihitung agar puncak rambut menutup puncak kepala (tanpa celah putih)
  const ky = (-1.03 - 0.25 * sideDrop) / 0.75;
  const kx = style === "bob" ? 1.3 : 1.2;
  p.moveTo(cx - R * 1.06, cy + R * sideDrop);
  p.bezierCurveTo(cx - R * kx, cy + R * ky, cx + R * kx, cy + R * ky, cx + R * 1.06, cy + R * sideDrop);
  if (style === "bob") {
    p.quadraticCurveTo(cx + R * 0.92, cy + R * (sideDrop + 0.12), cx + R * 0.74, cy + R * sideDrop);
    p.bezierCurveTo(cx + R * 0.82, cy - R * 0.05, cx + R * 0.55, cy - R * 0.32, part, cy - R * 0.3);
    p.bezierCurveTo(cx - R * 0.55, cy - R * 0.32, cx - R * 0.82, cy - R * 0.05, cx - R * 0.74, cy + R * sideDrop);
  } else {
    // poni: lengkung dengan belahan
    p.bezierCurveTo(cx + R * 0.98, cy - R * 0.05, cx + R * 0.7, cy - R * 0.36, part + R * 0.14, cy - R * 0.34);
    p.quadraticCurveTo(part + R * 0.02, cy - R * 0.5, part - R * 0.08, cy - R * 0.3);
    p.bezierCurveTo(cx - R * 0.5, cy - R * 0.2, cx - R * 0.92, cy - R * 0.1, cx - R * 1.06, cy + R * sideDrop);
  }
  p.closePath();
  return p;
};

const drawHair = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, head: Path2D, light: number) => {
  const st = p.hair ?? "cap";
  if (st === "bald") {
    c.save(); c.clip(head);
    c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.ellipse(cx + light * R * 0.45, cy - R * 0.62, R * 0.2, R * 0.08, light * 0.5, 0, 7); c.fill();
    c.restore();
    return;
  }
  const col = p.hairColor ?? "#3a2418";
  const turn = p.turn ?? 0;
  const cap = hairCap(cx, cy, R, st, turn);
  // bayangan rambut jatuh ke dahi (bentuk rambut digeser ke bawah, dipotong kepala)
  c.save(); c.clip(head);
  c.translate(-light * 8, 15); c.fillStyle = "rgba(130,105,160,0.32)"; c.fill(cap);
  c.restore();
  if (st === "bun") {
    const bx = cx + turn * R * 0.2, by = cy - R * 1.08;
    const bun = new Path2D(); bun.ellipse(bx, by, R * 0.34, R * 0.3, 0, 0, Math.PI * 2);
    paint(c, bun, col, [bx - R * 0.34, by - R * 0.3, bx + R * 0.34, by + R * 0.3], light, { cel: 0.3 });
    c.save(); c.clip(bun); c.strokeStyle = dark(col, 0.4); c.lineWidth = 4; for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(bx + i * 12, by + 6, R * 0.22, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); } c.restore();
    ink(c, bun, 12);
  }
  paint(c, cap, col, [cx - R * 1.1, cy - R * 1.25, cx + R * 1.1, cy + R * 0.9], light, { cel: 0.3, celCol: dark(col, 0.45), rim: false });
  c.save(); c.clip(cap);
  // pita kilap melengkung
  c.strokeStyle = lite(col, 0.3); c.globalAlpha = 0.6; c.lineCap = "round";
  c.lineWidth = 11; c.beginPath(); c.arc(cx + light * R * 0.08, cy + R * 0.1, R * 0.86, Math.PI * (light > 0 ? 1.45 : 1.2), Math.PI * (light > 0 ? 1.8 : 1.55)); c.stroke();
  c.globalAlpha = 1;
  // helai
  c.strokeStyle = dark(col, 0.5); c.lineWidth = 4;
  c.globalAlpha = 0.7;
  for (let i = -2; i <= 2; i++) { const x = cx + i * R * 0.3; c.beginPath(); c.moveTo(x - 6, cy - R * 0.95); c.quadraticCurveTo(x + i * 8 + 8, cy - R * 0.7, x + i * 12, cy - R * 0.42); c.stroke(); }
  c.globalAlpha = 1;
  c.restore();
  ink(c, cap, 12);
};

/* ------------------------------------------------------------ wajah v2 (acuan ricksclip) */
const v2 = (p: RetroParams) => p.wajah !== "v1";
/** kelopak istirahat per ekspresi: [atas 0..1, bawah 0..1, kemiringan ujung dalam (+ = turun, px/R)] */
const KELOPAK: Record<string, [number, number, number]> = {
  senang: [0.1, 0.24, 0], nyengir: [0.28, 0.2, 0.02], tertawa: [0.2, 0.4, 0], datar: [0.45, 0.05, 0], licik: [0.5, 0.12, 0.05],
  bangga: [0.52, 0.12, -0.03], marah: [0.3, 0.1, 0.13], sedih: [0.34, 0.05, -0.1], takut: [0, 0, -0.08], kaget: [0, 0, 0],
  bingung: [0.2, 0.08, 0], lega: [0.55, 0.2, -0.05], fokus: [0.32, 0.1, 0.06],
};
/** Mata v2: bola putih + pupil hitam + kelopak atas tebal (miring ikut emosi) + kelopak bawah (pipi naik saat senyum). */
const mataV2 = (c: CanvasRenderingContext2D, p: RetroParams, x: number, y: number, R: number, d: number, atas: number, bawah: number, miring: number, besar: boolean, px: number, py: number, sempit = 1) => {
  const K = kulit(p);
  const rw = R * (besar ? 0.175 : 0.155) * sempit, rh = R * (besar ? 0.2 : 0.175);
  const eye = new Path2D(); eye.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
  c.save();
  c.fillStyle = "#fbfaf7"; c.fill(eye);
  c.clip(eye);
  c.fillStyle = INK; c.beginPath(); c.arc(x + px, y + py + R * 0.02, R * (besar ? 0.065 : 0.075), 0, 7); c.fill();
  c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.arc(x + px - R * 0.025, y + py - R * 0.01, R * 0.022, 0, 7); c.fill();
  const t = miring * R; // ujung dalam (ke arah tengah wajah) turun t px
  const yIn = (yy: number) => [d === 1 ? yy + t : yy, d === -1 ? yy + t : yy]; // [kiri, kanan]
  const ly = y - rh + rh * 2 * atas;
  const [yl, yr] = yIn(ly);
  if (atas > 0.01 || Math.abs(t) > 0.5) {
    c.fillStyle = K.lid; c.beginPath(); c.moveTo(x - rw * 1.2, y - rh * 1.3); c.lineTo(x + rw * 1.2, y - rh * 1.3); c.lineTo(x + rw * 1.2, yr); c.quadraticCurveTo(x, Math.min(yl, yr) - 3, x - rw * 1.2, yl); c.closePath(); c.fill();
  }
  const by = y + rh - rh * 2 * bawah;
  if (bawah > 0.01) { c.fillStyle = K.lid; c.beginPath(); c.moveTo(x - rw * 1.2, y + rh * 1.3); c.lineTo(x + rw * 1.2, y + rh * 1.3); c.lineTo(x + rw * 1.2, by + 2); c.quadraticCurveTo(x, by - rh * 0.35, x - rw * 1.2, by + 2); c.closePath(); c.fill(); }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 6; c.stroke(eye);
  // garis kelopak atas tebal (ciri khas): mengikuti tepi kelopak, sedikit melebar ke luar
  c.lineCap = "round"; c.lineWidth = 8.5; c.beginPath();
  if (atas > 0.01 || Math.abs(t) > 0.5) { c.moveTo(x - rw * 1.08, yl); c.quadraticCurveTo(x, Math.min(yl, yr) - 4, x + rw * 1.08, yr); }
  else c.ellipse(x, y, rw, rh, 0, Math.PI * 1.08, Math.PI * 1.92);
  c.stroke();
};
const v3 = (p: RetroParams) => p.wajah === "v3";
/** Mata v3 (acuan ricksclip): pupil hitam kecil + SATU garis kelopak tebal di atasnya, tanpa bola mata bergaris. */
const mataV3 = (c: CanvasRenderingContext2D, p: RetroParams, x: number, y: number, R: number, d: number, e: string, atas: number, miring: number, px: number, py: number) => {
  if (e === "kaget" || e === "takut") {
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, R * 0.125, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(x + px * 0.6, y + R * 0.01, R * 0.05, 0, 7); c.fill();
    return;
  }
  const w = R * 0.12, t = miring * R * 1.2;
  const ly = y - R * 0.05 + atas * R * 0.09;
  const yl = ly + (d === 1 ? t : 0), yr = ly + (d === -1 ? t : 0);
  // pupil di bawah garis kelopak (bagian atas terpotong kelopak)
  c.save();
  c.beginPath(); c.moveTo(x - w * 1.5, yl); c.lineTo(x + w * 1.5, yr); c.lineTo(x + w * 1.5, y + R * 0.3); c.lineTo(x - w * 1.5, y + R * 0.3); c.closePath(); c.clip();
  c.fillStyle = INK; c.beginPath(); c.ellipse(x + px, y + R * 0.035 + py, R * 0.058, R * 0.07, 0, 0, 7); c.fill();
  c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(x + px - R * 0.02, y + R * 0.01 + py, R * 0.017, 0, 7); c.fill();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - w, yl); c.quadraticCurveTo(x, Math.min(yl, yr) - R * 0.03, x + w, yr); c.stroke();
};
/** Detail kain v3: tekstur lukis (sapuan halus), lipatan lembut, jahitan, saku dada — dalam klip badan. */
const kainDetail = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, top: number, bw: number, bh: number, light: number, pyPants: number) => {
  const sd = (p.seed ?? 3) * 977 + 13;
  let st = sd; const rnd = () => { st = (st * 16807) % 2147483647; return st / 2147483647; };
  const base = p.shirt ?? "#888888";
  // 1. sapuan kuas halus (tekstur kain lukis)
  c.save(); c.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = cx + (rnd() - 0.5) * bw * 1.05, y = top + rnd() * bh, L = 18 + rnd() * 30, a = -0.25 + rnd() * 0.5;
    c.strokeStyle = rnd() < 0.5 ? "rgba(255,250,235,0.05)" : "rgba(40,20,30,0.05)"; c.lineWidth = 6 + rnd() * 8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
  }
  // 2. lipatan: dari ketiak menyerong ke dalam + kerut di pinggang (gelap lembut + sorot di sebelahnya)
  const lip = (x0: number, y0: number, x1: number, y1: number, bend: number, w = 7) => {
    c.strokeStyle = mix(base, "#2a1630", 0.45); c.globalAlpha = 0.65; c.lineWidth = w;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); c.stroke();
    c.strokeStyle = mix(base, "#ffffff", 0.35); c.globalAlpha = 0.4; c.lineWidth = w * 0.55;
    c.beginPath(); c.moveTo(x0 + 5, y0 + 4); c.quadraticCurveTo((x0 + x1) / 2 + bend + 5, (y0 + y1) / 2 + 4, x1 + 5, y1 + 4); c.stroke();
    c.globalAlpha = 1;
  };
  [-1, 1].forEach((d) => {
    lip(cx + d * bw * 0.46, top + bh * 0.16, cx + d * bw * 0.22, top + bh * 0.34, d * -6);
    lip(cx + d * bw * 0.44, top + bh * 0.3, cx + d * bw * 0.26, top + bh * 0.42, d * -4, 5);
  });
  const wy = pyPants - 22;
  [[-0.3, 0], [0.05, 6], [0.28, -2]].forEach(([dx, dy]) => lip(cx + dx * bw - 18, wy + dy, cx + dx * bw + 18, wy + dy - 6, 6, 5));
  // 3. jahitan: kelim bawah baju & jahitan bahu (garis putus-putus)
  c.save(); c.setLineDash([7, 6]); c.strokeStyle = mix(base, "#1a1018", 0.5); c.globalAlpha = 0.55; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(cx - bw, pyPants - 9); c.lineTo(cx + bw, pyPants - 9); c.stroke();
  [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(cx + d * bw * 0.18, top + 4); c.quadraticCurveTo(cx + d * bw * 0.34, top + bh * 0.06, cx + d * bw * 0.5, top + bh * 0.1); c.stroke(); });
  c.restore();
  // 4. saku dada (sisi terang) dengan tutup & jahitan
  if (p.saku !== false) {
    const sx = cx + light * bw * 0.2, sy = top + bh * 0.22, w = bw * 0.22, h = bh * 0.17;
    c.fillStyle = mix(base, "#2a1630", 0.1); c.strokeStyle = mix(base, "#1a1018", 0.55); c.lineWidth = 3.5;
    c.beginPath(); c.roundRect(sx - w / 2, sy, w, h, 6); c.fill(); c.stroke();
    c.fillStyle = mix(base, "#2a1630", 0.2); c.beginPath(); c.roundRect(sx - w / 2 - 2, sy - 2, w + 4, h * 0.32, 5); c.fill(); c.stroke();
    c.save(); c.setLineDash([5, 5]); c.globalAlpha = 0.5; c.lineWidth = 2; c.beginPath(); c.roundRect(sx - w / 2 + 5, sy + h * 0.38, w - 10, h * 0.5, 4); c.stroke(); c.restore();
  }
  // 5. celana: lipatan lutut-pinggul + garis setrika
  if (p.pants) {
    c.strokeStyle = mix(p.pants, "#000000", 0.35); c.globalAlpha = 0.5; c.lineWidth = 4;
    [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(cx + d * bw * 0.25, pyPants + 12); c.lineTo(cx + d * bw * 0.22, pyPants + 60); c.stroke(); });
    c.globalAlpha = 1;
  }
  c.restore();
};

/** Telinga C tampak depan (di belakang kepala, ditutup rambut/topi bila ada). */
const telingaDepan = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, light: number) => {
  if (!v2(p) || v3(p) || p.hat === "hijab") return;
  const K = kulit(p);
  [-1, 1].forEach((d) => {
    const x = cx + d * R * 0.96 + d * Math.max(0, d * (p.turn ?? 0)) * -R * 0.25, y = cy + R * 0.1;
    c.save();
    c.beginPath(); c.ellipse(x, y, R * 0.15, R * 0.21, d * 0.18, 0, 7);
    c.fillStyle = d === -light ? K.cel : K.base; c.fill();
    c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
    c.lineWidth = 5; c.lineCap = "round"; c.beginPath();
    if (d > 0) c.arc(x - R * 0.01, y, R * 0.075, -1.25, 1.35); else c.arc(x + R * 0.01, y, R * 0.075, Math.PI - 1.35, Math.PI + 1.25);
    c.stroke();
    c.restore();
  });
};
/** Telinga tampak samping (profil menghadap kanan). */
const telingaSamping = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  if (!v2(p) || p.hat === "hijab") return;
  const K = kulit(p);
  const x = cx - R * 0.02, y = cy + R * 0.12;
  c.save();
  c.beginPath(); c.ellipse(x, y, R * 0.15, R * 0.2, -0.15, 0, 7); c.fillStyle = K.base; c.fill();
  c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  c.fillStyle = K.cel; c.beginPath(); c.ellipse(x + R * 0.01, y + R * 0.01, R * 0.07, R * 0.1, -0.15, 0, 7); c.fill();
  c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.arc(x - R * 0.01, y, R * 0.08, Math.PI - 1.3, Math.PI + 1.3); c.stroke();
  c.restore();
};
/** Bentuk alis v2: tebal di ujung dalam, meruncing ke luar (dalam koordinat lokal; `dalam` = +1 bila ujung dalam di x+). */
const alisV2 = (c: CanvasRenderingContext2D, L: number, dalam: number) => {
  const xi = dalam * L, xo = -dalam * L;
  c.beginPath();
  c.moveTo(xo, 3); c.quadraticCurveTo(0, -11, xi, -4); c.lineTo(xi, 8); c.quadraticCurveTo(0, 2, xo, 6); c.closePath();
  c.fillStyle = INK; c.fill();
  c.lineWidth = 6; c.lineJoin = "round"; c.strokeStyle = INK; c.stroke();
};

/** Alis (dipisah supaya tokoh ber-rig bisa menggambarnya SETELAH rambut, tidak tertutup poni). */
const drawBrows = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  const e = p.expr ?? "senang";
  const turn = p.turn ?? 0;
  const fx = cx + turn * R * 0.3;
  const ey = cy + R * 0.02;
  const sep = R * 0.33 * (1 - Math.abs(turn) * 0.15);
  // alis tebal
  c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = "round";
  [-1, 1].forEach((d) => {
    const x = fx + d * sep, y = ey - R * 0.27;
    let a = 0, lift = 0;
    if (e === "marah") a = d * -0.38;
    if (e === "takut" || e === "sedih") a = d * 0.35;
    if (e === "licik") { a = d === -1 ? 0.12 : -0.05; lift = d === 1 ? -12 : 2; }
    if (e === "kaget") lift = -16;
    if (e === "nyengir") lift = d === 1 ? -10 : 0;
    if (e === "tertawa") { a = d * -0.12; lift = -12; }
    if (e === "bingung") { if (d === 1) { a = 0.18; lift = -20; } else { a = d * -0.3; lift = 4; } }
    if (e === "bangga") { a = d * 0.1; lift = -9; }
    if (e === "lega") { a = d * 0.28; lift = -5; }
    const bp = d === -1 ? p.browL : p.browR;
    if (bp) { a += d * -(bp[0] * Math.PI) / 180; lift -= bp[1] * R * 0.2; }
    c.save(); c.translate(x, y + lift); c.rotate(a);
    if (v3(p)) {
      c.strokeStyle = p.hairColor && p.hair !== "bald" ? mix(p.hairColor, INK, 0.5) : INK; c.lineWidth = 13;
      c.beginPath(); c.moveTo(-R * 0.115, 2); c.quadraticCurveTo(0, -5, R * 0.115, 1); c.stroke();
      c.restore();
      return;
    }
    if (v2(p)) {
      // halo tipis warna kulit supaya alis terbaca di atas poni gelap
      c.save(); c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 7; c.beginPath(); c.moveTo(d * R * 0.15, 4); c.quadraticCurveTo(0, -12, -d * R * 0.15, -3); c.stroke(); c.restore();
      alisV2(c, R * 0.14, -d);
      c.restore();
      return;
    }
    c.beginPath(); c.moveTo(-R * 0.12, 3); c.quadraticCurveTo(0, -6, R * 0.12, 1);
    if (p.browL || p.browR) { const lw0 = c.lineWidth, ss = c.strokeStyle; c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = lw0 + 6; c.stroke(); c.strokeStyle = ss; c.lineWidth = lw0; }
    c.stroke();
    c.restore();
  });
};

const drawFace = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  const e = p.expr ?? "senang";
  const turn = p.turn ?? 0;
  const fx = cx + turn * R * 0.3;
  const ey = cy + R * 0.02;
  const sep = R * 0.33 * (1 - Math.abs(turn) * 0.15);
  const lk = (p.look ?? 0) * 5;
  const lid = p.blink ? 1 : e === "licik" ? 0.4 : e === "datar" ? 0.42 : e === "nyengir" ? 0.25 : e === "sedih" ? 0.35 : e === "bangga" ? 0.48 : 0;
  const rigged = p.lidL !== undefined || p.lidR !== undefined;
  // bayangan rongga mata (kelopak atas lembut) — tidak dipakai wajah v3 (acuan: wajah bersih)
  c.save();
  if (v3(p)) c.globalAlpha = 0;
  c.fillStyle = "rgba(150,120,175,0.2)";
  [-1, 1].forEach((d) => { c.beginPath(); c.ellipse(fx + d * sep, ey - R * 0.1, R * 0.17, R * 0.1, 0, Math.PI, Math.PI * 2); c.fill(); });
  c.restore();
  [-1, 1].forEach((d) => {
    const x = fx + d * sep;
    if (p.dizzy) {
      c.fillStyle = "#fff"; c.beginPath(); c.arc(x, ey, R * 0.17, 0, 7); c.fill();
      c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
      c.lineWidth = 4.5; c.lineCap = "round"; c.beginPath();
      for (let i = 0; i <= 44; i++) { const a = i * 0.45 * d, rr = (i / 44) * R * 0.14; const px = x + Math.cos(a) * rr, py = ey + Math.sin(a) * rr; if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); }
      c.stroke();
      return;
    }
    const big = e === "kaget" || e === "takut";
    const lidV = rigged ? (d === -1 ? p.lidL : p.lidR) ?? 0 : lid;
    const eyY = ey + (p.lookY ?? 0) * 4;
    if (v3(p) && !(e === "tertawa" && !rigged && !p.blink)) {
      const [a0, , m0] = KELOPAK[e] ?? [0.15, 0.08, 0];
      const brow = (d === -1 ? p.browL : p.browR)?.[0] ?? 0;
      if (p.blink) { c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(x - R * 0.11, eyY + R * 0.03); c.quadraticCurveTo(x, eyY + R * 0.06, x + R * 0.11, eyY + R * 0.03); c.stroke(); return; }
      mataV3(c, p, x, eyY + R * 0.04, R, d, e, rigged ? lidV : a0, m0 + brow * 0.004, lk * 1.6, (p.lookY ?? 0) * 5);
      return;
    }
    if (v2(p) && !(e === "tertawa" && !rigged && !p.blink)) {
      const [a0, b0, m0] = KELOPAK[e] ?? [0.15, 0.08, 0];
      const atas = p.blink ? 1 : rigged ? lidV : a0;
      const brow = (d === -1 ? p.browL : p.browR)?.[0] ?? 0;
      const sempit = e === "bingung" && d === -1 ? 0.7 : 1;
      mataV2(c, p, x, eyY, R, d, atas, p.blink ? 0 : b0, m0 + brow * 0.004, big, lk * 2.2, (p.lookY ?? 0) * 6, sempit);
      return;
    }
    if (e === "tertawa" && !rigged) {
      // mata terpejam memeras: chevron > <
      c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = "round"; c.lineJoin = "round";
      const w = R * 0.1, h = R * 0.08;
      c.beginPath(); c.moveTo(x - d * w, ey - h); c.lineTo(x + d * w, ey + 2); c.lineTo(x - d * w, ey + h + 4); c.stroke();
      return;
    }
    if (e === "lega" && !p.blink && !rigged) {
      // mata terpejam lega: lengkung ∪ turun + garis bulu mata
      c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = "round";
      c.beginPath(); c.arc(x, ey - 4, R * 0.1, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(x + d * R * 0.1, ey + 2); c.lineTo(x + d * R * 0.15, ey + 8); c.stroke();
      return;
    }
    if (e === "bingung" && !rigged && d === -1) {
      // satu mata menyipit (bingung): oval lebih kecil
      c.fillStyle = INK; c.beginPath(); c.ellipse(x + lk, ey + 4, R * 0.075, R * 0.08, 0, 0, 7); c.fill();
      return;
    }
    if (e === "senang" && !p.blink && !rigged) {
      // mata tertutup senang: busur tebal
      c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = "round";
      c.beginPath(); c.arc(x, ey + 6, R * 0.1, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      return;
    }
    if (big) {
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, eyY, R * 0.15, R * 0.17, 0, 0, 7); c.fill();
      c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(x + lk, eyY + 2, R * 0.06, 0, 7); c.fill();
      if (rigged && lidV > 0.01) {
        const be = new Path2D(); be.ellipse(x, eyY, R * 0.15, R * 0.17, 0, 0, 7);
        c.save(); c.clip(be); c.fillStyle = kulit(p).lid; c.fillRect(x - R * 0.3, eyY - R * 0.2, R * 0.6, R * 0.34 * lidV); c.restore();
        const lyb = eyY - R * 0.17 + R * 0.34 * lidV;
        c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(x - R * 0.15, lyb); c.quadraticCurveTo(x, lyb - 4, x + R * 0.15, lyb); c.stroke();
      }
      return;
    }
    // mata oval hitam vertikal + kilap
    const ew = R * 0.085, eh = R * 0.13;
    c.save();
    const eye = new Path2D(); eye.ellipse(x + lk, eyY, ew, eh, 0, 0, Math.PI * 2);
    c.fillStyle = INK; c.fill(eye);
    c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(x + lk - ew * 0.3, eyY - eh * 0.4, ew * 0.28, 0, 7); c.fill();
    if (lidV > 0.01) {
      // kelopak: menutup bagian atas mata, warna kulit berbayang + garis kelopak tebal
      c.save(); c.clip(eye);
      c.fillStyle = kulit(p).lid; c.fillRect(x - ew * 2, eyY - eh * 1.2, ew * 4, eh * 2.2 * lidV);
      c.restore();
      const ly = eyY - eh + eh * 2.2 * lidV;
      // kelopak miring mengikuti alis (ujung dalam lebih rendah saat marah/sombong)
      const inner = rigged ? ((d === -1 ? p.browL : p.browR)?.[0] ?? 0) * 0.5 : 0;
      const y0 = ly + (d === 1 ? inner : 0), y1 = ly + (rigged ? (d === -1 ? inner : 0) : e === "licik" ? d * 4 : 0);
      c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = "round";
      c.beginPath(); c.moveTo(x - ew * 1.5, y0); c.quadraticCurveTo(x, (rigged ? Math.min(y0, y1) : ly) - 4, x + ew * 1.5, y1); c.stroke();
    }
    c.restore();
  });
  if (!(p.browL || p.browR) && !v2(p)) drawBrows(c, p, cx, cy, R);
  if (v2(p) && !v3(p)) {
    // hidung kait kecil + bayangan lembut
    const nx = fx + turn * R * 0.12, ny = cy + R * 0.2;
    c.save(); c.fillStyle = "rgba(150,120,170,0.22)"; c.beginPath(); c.ellipse(nx + R * 0.02, ny + R * 0.04, R * 0.07, R * 0.04, 0, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.arc(nx, ny, R * 0.06, -Math.PI * 0.45, Math.PI * 0.62); c.stroke(); c.restore();
    // garis pipi saat senyum
    if (e === "senang" || e === "nyengir" || e === "tertawa" || e === "bangga") {
      c.save(); c.strokeStyle = "rgba(40,24,40,0.55)"; c.lineWidth = 5; c.lineCap = "round";
      [-1, 1].forEach((d) => { const x = fx + d * R * 0.46 + turn * 6, y = cy + R * 0.36; c.beginPath(); c.arc(x - d * R * 0.08, y, R * 0.09, d > 0 ? -0.9 : Math.PI - 0.5, d > 0 ? 0.5 : Math.PI + 0.9); c.stroke(); });
      c.restore();
    }
  }
  // mulut
  const my = cy + R * 0.42, mx = fx + turn * 6;
  c.lineCap = "round"; c.lineJoin = "round";
  if (v3(p)) { c.save(); c.translate(mx, my); c.scale(0.66, 0.66); c.translate(-mx, -my); }
  const mouthFill = (path: Path2D, teeth: "top" | "grid" | "none", tongue = false) => {
    c.fillStyle = "#4a1820"; c.fill(path);
    c.save(); c.clip(path);
    if (tongue) { c.fillStyle = "#e06a78"; c.beginPath(); c.ellipse(mx, my + R * 0.2, R * 0.16, R * 0.1, 0, 0, 7); c.fill(); }
    if (teeth === "top") { c.fillStyle = "#fbf7f0"; c.fillRect(mx - R * 0.4, my - R * 0.2, R * 0.8, R * 0.14); c.strokeStyle = "rgba(80,60,80,0.5)"; c.lineWidth = 2.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(mx + i * R * 0.08, my - R * 0.1); c.lineTo(mx + i * R * 0.08, my - R * 0.04); c.stroke(); } }
    if (teeth === "grid") { c.fillStyle = "#fbf7f0"; c.fillRect(mx - R * 0.4, my - R * 0.2, R * 0.8, R * 0.4); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(mx - R * 0.4, my); c.lineTo(mx + R * 0.4, my); c.stroke(); for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(mx + i * R * 0.09, my - R * 0.12); c.lineTo(mx + i * R * 0.09, my + R * 0.12); c.stroke(); } }
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 6.5; c.stroke(path);
  };
  const m = new Path2D();
  if (p.mouth) {
    const { open: o, smile: sm, smirk: k = 0, teeth: tt = 0, round: rd = 0 } = p.mouth;
    const w = R * (0.2 + 0.13 * Math.max(0, sm) + 0.07 * o) * (rd > 0 ? 1 - 0.5 * rd : 1 - 0.28 * rd);
    const yb = my - R * 0.1 * sm;
    const yl = yb + R * 0.09 * k, yr = yb - R * 0.12 * k; // smirk + : sisi kanan naik
    const xl = mx - w, xr = mx + w;
    if (rd > 0.35 && o >= 0.08) {
      // viseme O/U: mulut bulat/oval, tanpa gigi
      const oy = my + R * (0.03 + 0.12 * o), rh = R * (0.07 + 0.2 * o);
      m.ellipse(mx + R * 0.02 * k, oy, Math.max(R * 0.08, w * 0.9), rh, 0, 0, Math.PI * 2);
      c.fillStyle = "#4a1820"; c.fill(m);
      if (o > 0.4) { c.save(); c.clip(m); c.fillStyle = "#e06a78"; c.beginPath(); c.ellipse(mx, oy + rh * 0.7, w * 0.7, rh * 0.45, 0, 0, 7); c.fill(); c.restore(); }
      c.strokeStyle = INK; c.lineWidth = 6.5; c.stroke(m);
    } else if (o < 0.08 && rd > 0.5) {
      // bibir monyong tertutup (u/w)
      c.strokeStyle = INK; c.lineWidth = 6.5; c.fillStyle = "#4a1820";
      c.beginPath(); c.ellipse(mx, my + R * 0.04, R * 0.07, R * 0.06, 0, 0, 7); c.fill(); c.stroke();
    } else if (o < 0.08) {
      c.strokeStyle = INK; c.lineWidth = 8;
      c.beginPath(); c.moveTo(xl, yl); c.quadraticCurveTo(mx, (yl + yr) / 2 + R * (0.16 * sm + 0.03), xr, yr); c.stroke();
    } else {
      const bot = my + R * (0.04 + 0.3 * o);
      m.moveTo(xl, yl); m.quadraticCurveTo(mx, (yl + yr) / 2 + R * (0.02 + 0.05 * sm), xr, yr);
      m.quadraticCurveTo(xr - w * 0.12, bot, mx, bot); m.quadraticCurveTo(xl + w * 0.12, bot, xl, yl); m.closePath();
      c.fillStyle = "#4a1820"; c.fill(m);
      c.save(); c.clip(m);
      if (o > 0.45) { c.fillStyle = "#e06a78"; c.beginPath(); c.ellipse(mx, bot - R * 0.01, R * 0.16, R * 0.09, 0, 0, 7); c.fill(); }
      if (tt > 0.05) {
        const top = Math.min(yl, yr) - R * 0.03, band = R * (0.07 + 0.1 * tt);
        c.fillStyle = "#fbf7f0"; c.fillRect(xl, top, w * 2, band);
        if (tt > 0.65) c.fillRect(xl, bot - R * (0.05 + 0.06 * tt), w * 2, R * 0.14);
        c.strokeStyle = "rgba(80,60,80,0.55)"; c.lineWidth = 2.5;
        for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(mx + i * w * 0.28, top); c.lineTo(mx + i * w * 0.28, top + band); c.stroke(); }
      }
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 6.5; c.stroke(m);
    }
  } else if (e === "tertawa") {
    // tawa lebar: mulut D besar, gigi atas, lidah
    m.moveTo(mx - R * 0.4, my - R * 0.12); m.quadraticCurveTo(mx, my - R * 0.04, mx + R * 0.4, my - R * 0.12); m.quadraticCurveTo(mx + R * 0.34, my + R * 0.5, mx, my + R * 0.5); m.quadraticCurveTo(mx - R * 0.34, my + R * 0.5, mx - R * 0.4, my - R * 0.12); m.closePath();
    mouthFill(m, "top", true);
    // air mata tawa kecil di sudut mata
    [-1, 1].forEach((d) => { const tx = fx + d * (sep + R * 0.16), ty = ey + R * 0.08; const t = new Path2D(); t.moveTo(tx, ty - 10); t.quadraticCurveTo(tx + 9, ty + 4, tx, ty + 8); t.quadraticCurveTo(tx - 9, ty + 4, tx, ty - 10); c.fillStyle = "#8ac8f0"; c.fill(t); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(t); });
  } else if (e === "bingung") {
    // mulut berkelok miring ke satu sisi
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.2, my + R * 0.04);
    c.bezierCurveTo(mx - R * 0.1, my - R * 0.06, mx - R * 0.02, my + R * 0.12, mx + R * 0.08, my + R * 0.02);
    c.quadraticCurveTo(mx + R * 0.15, my - R * 0.06, mx + R * 0.22, my - R * 0.02); c.stroke();
  } else if (e === "bangga") {
    // senyum tertutup puas, satu sudut naik + lesung pipi
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.26, my - R * 0.04); c.quadraticCurveTo(mx - R * 0.02, my + R * 0.16, mx + R * 0.28, my - R * 0.12); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.moveTo(mx + R * 0.24, my - R * 0.2); c.quadraticCurveTo(mx + R * 0.33, my - R * 0.12, mx + R * 0.3, my - R * 0.03); c.stroke();
  } else if (e === "lega") {
    // senyum lembut + hembusan napas "fuh"
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.16, my); c.quadraticCurveTo(mx, my + R * 0.1, mx + R * 0.16, my); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.92)"; c.strokeStyle = INK; c.lineWidth = 4;
    ([[0.42, 0.12, 0.09], [0.58, 0.05, 0.07], [0.7, -0.02, 0.05]] as const).forEach(([dx, dy, rr]) => { c.beginPath(); c.arc(mx + R * dx, my + R * dy, R * rr, 0, 7); c.fill(); c.stroke(); });
  } else if (e === "senang" || (p.mouthOpen ?? 0) > 0.5) {
    m.moveTo(mx - R * 0.3, my - R * 0.08); m.quadraticCurveTo(mx, my - R * 0.02, mx + R * 0.3, my - R * 0.08); m.quadraticCurveTo(mx + R * 0.25, my + R * 0.34, mx, my + R * 0.34); m.quadraticCurveTo(mx - R * 0.25, my + R * 0.34, mx - R * 0.3, my - R * 0.08); m.closePath();
    mouthFill(m, "top", true);
  } else if (e === "licik" || e === "nyengir") {
    // seringai miring bergigi
    m.moveTo(mx - R * 0.3, my - R * 0.02); m.quadraticCurveTo(mx, my + R * 0.05, mx + R * 0.32, my - R * 0.14); m.quadraticCurveTo(mx + R * 0.1, my + R * 0.18, mx - R * 0.3, my - R * 0.02); m.closePath();
    mouthFill(m, "top");
  } else if (e === "meringis" || e === "takut") {
    m.moveTo(mx - R * 0.34, my - R * 0.08); m.lineTo(mx + R * 0.34, my - R * 0.08); m.quadraticCurveTo(mx + R * 0.38, my + R * 0.12, mx + R * 0.3, my + R * 0.14); m.lineTo(mx - R * 0.3, my + R * 0.14); m.quadraticCurveTo(mx - R * 0.38, my + R * 0.12, mx - R * 0.34, my - R * 0.08); m.closePath();
    mouthFill(m, "grid");
  } else if (e === "kaget") {
    m.ellipse(mx, my + R * 0.06, R * 0.12, R * 0.16, 0, 0, Math.PI * 2);
    mouthFill(m, "none", true);
  } else if (e === "marah" || e === "sedih") {
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.2, my + R * 0.08); c.quadraticCurveTo(mx, my - R * 0.08, mx + R * 0.2, my + R * 0.08); c.stroke();
  } else {
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.16, my); c.quadraticCurveTo(mx + R * 0.02, my + R * 0.06, mx + R * 0.18, my - R * 0.04); c.stroke();
  }
  if (p.mustache) {
    c.fillStyle = p.hairColor ?? INK; c.strokeStyle = INK; c.lineWidth = 4;
    [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(mx, my - R * 0.12); c.quadraticCurveTo(mx + d * R * 0.2, my - R * 0.24, mx + d * R * 0.3, my - R * 0.06); c.quadraticCurveTo(mx + d * R * 0.16, my - R * 0.1, mx, my - R * 0.06); c.closePath(); c.fill(); c.stroke(); });
  }
  if (v3(p)) c.restore();
  if (p.glasses === "round") {
    c.strokeStyle = INK; c.lineWidth = 6;
    [-1, 1].forEach((d) => { c.beginPath(); c.arc(fx + d * sep, ey, R * 0.19, 0, 7); c.fillStyle = "rgba(170,160,200,0.25)"; c.fill(); c.stroke(); });
    c.beginPath(); c.moveTo(fx - sep + R * 0.19, ey - 4); c.quadraticCurveTo(fx, ey - 14, fx + sep - R * 0.19, ey - 4); c.stroke();
  }
  if (p.soot && p.soot > 0.01) {
    c.save(); c.globalAlpha = Math.min(1, p.soot) * 0.55; c.fillStyle = "#2a2422";
    ([[-0.45, 0.25, 0.2, 0.12], [0.5, 0.3, 0.16, 0.1], [0.1, -0.35, 0.22, 0.09], [-0.15, 0.55, 0.12, 0.07]] as const).forEach(([dx, dy, rx, ry], i) => { c.beginPath(); c.ellipse(fx + dx * R, cy + dy * R, rx * R, ry * R, i * 0.7, 0, Math.PI * 2); c.fill(); });
    c.restore();
  }
  if (p.sweat) {
    const sx = cx + R * (p.dizzy ? 0.8 : 0.72), sy = cy - R * (p.dizzy ? 0.05 : 0.45);
    const d = new Path2D(); d.moveTo(sx, sy - 30); d.quadraticCurveTo(sx + 22, sy + 6, sx, sy + 14); d.quadraticCurveTo(sx - 22, sy + 6, sx, sy - 30);
    c.fillStyle = "#8ac8f0"; c.fill(d); c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(sx - 5, sy + 2, 4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke(d);
  }
};

const drawHat = (
  c: CanvasRenderingContext2D,
  p: RetroParams,
  cx: number,
  cy: number,
  R: number,
  light: number,
  mode: "front" | "back" | "side" = "front",
) => {
  const hat = p.hat ?? "none";
  if (hat === "none") return;
  const col = p.hatColor ?? "#4a3020";
  if (hat === "bowler") {
    const offX = mode === "side" ? -R * 0.04 : 0;
    const dome = new Path2D();
    dome.moveTo(cx + offX - R * 0.72, cy - R * 0.62);
    dome.bezierCurveTo(cx + offX - R * 0.8, cy - R * 1.45, cx + offX + R * 0.8, cy - R * 1.45, cx + offX + R * 0.72, cy - R * 0.62);
    dome.closePath();
    const brim = new Path2D();
    brim.ellipse(cx + offX, cy - R * 0.62, R * (mode === "side" ? 1.06 : 1.0), R * 0.14, mode === "side" ? 0.05 : 0, 0, Math.PI * 2);
    paint(c, brim, col, [cx - R, cy - R * 0.76, cx + R, cy - R * 0.48], light, { cel: 0.3 }); ink(c, brim, 11);
    paint(c, dome, col, [cx - R * 0.8, cy - R * 1.4, cx + R * 0.8, cy - R * 0.6], light, { cel: 0.3 });
    c.save(); c.clip(dome); c.fillStyle = dark(col, 0.45); c.fillRect(cx - R, cy - R * 0.84, R * 2, R * 0.16); c.restore();
    ink(c, dome, 11);
  } else if (hat === "fedora") {
    // Fedora: kubah trapesium tinggi dengan lekuk cubitan di puncak, pita gelap, pinggiran lebar melengkung
    const offX = mode === "side" ? -R * 0.04 : 0;
    const crown = new Path2D();
    crown.moveTo(cx + offX - R * 0.7, cy - R * 0.6);
    crown.lineTo(cx + offX - R * 0.6, cy - R * 1.28);
    crown.quadraticCurveTo(cx + offX - R * 0.3, cy - R * 1.4, cx + offX, cy - R * 1.2);
    crown.quadraticCurveTo(cx + offX + R * 0.3, cy - R * 1.4, cx + offX + R * 0.6, cy - R * 1.28);
    crown.lineTo(cx + offX + R * 0.7, cy - R * 0.6);
    crown.closePath();
    const brim = new Path2D();
    brim.ellipse(cx + offX, cy - R * 0.6, R * (mode === "side" ? 1.22 : 1.18), R * 0.17, mode === "side" ? 0.06 : -0.04, 0, Math.PI * 2);
    paint(c, brim, col, [cx - R * 1.2, cy - R * 0.78, cx + R * 1.2, cy - R * 0.44], light, { cel: 0.3 }); ink(c, brim, 11);
    paint(c, crown, col, [cx - R * 0.7, cy - R * 1.4, cx + R * 0.7, cy - R * 0.6], light, { cel: 0.3 });
    c.save(); c.clip(crown); c.fillStyle = dark(col, 0.6); c.fillRect(cx - R, cy - R * 0.86, R * 2, R * 0.2); c.restore();
    c.beginPath(); c.moveTo(cx + offX, cy - R * 1.2); c.lineTo(cx + offX, cy - R * 1.0); c.strokeStyle = dark(col, 0.45); c.lineWidth = 5; c.stroke();
    ink(c, crown, 11);
  } else if (hat === "ranger") {
    // Topi ranger (campaign hat "Montana peak"): pinggiran datar sangat lebar, kubah runcing 4 cubitan, pita kulit
    const offX = mode === "side" ? -R * 0.03 : 0;
    const brim = new Path2D();
    brim.ellipse(cx + offX, cy - R * 0.6, R * 1.42, R * 0.15, 0, 0, Math.PI * 2);
    const crown = new Path2D();
    crown.moveTo(cx + offX - R * 0.62, cy - R * 0.6);
    crown.quadraticCurveTo(cx + offX - R * 0.58, cy - R * 1.05, cx + offX - R * 0.22, cy - R * 1.36);
    crown.lineTo(cx + offX, cy - R * 1.5);
    crown.lineTo(cx + offX + R * 0.22, cy - R * 1.36);
    crown.quadraticCurveTo(cx + offX + R * 0.58, cy - R * 1.05, cx + offX + R * 0.62, cy - R * 0.6);
    crown.closePath();
    paint(c, brim, col, [cx - R * 1.4, cy - R * 0.76, cx + R * 1.4, cy - R * 0.44], light, { cel: 0.3 }); ink(c, brim, 11);
    paint(c, crown, col, [cx - R * 0.62, cy - R * 1.5, cx + R * 0.62, cy - R * 0.6], light, { cel: 0.3 });
    c.save(); c.clip(crown);
    c.fillStyle = "#5a3a22"; c.fillRect(cx - R, cy - R * 0.8, R * 2, R * 0.16);
    c.strokeStyle = dark(col, 0.4); c.lineWidth = 5;
    [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(cx + offX + d * R * 0.12, cy - R * 1.4); c.quadraticCurveTo(cx + offX + d * R * 0.32, cy - R * 1.12, cx + offX + d * R * 0.3, cy - R * 0.86); c.stroke(); });
    c.restore();
    ink(c, crown, 11);
  } else if (hat === "hood") {
    // Tudung hoodie: cincin lebar mengelilingi kepala (lubang wajah di depan), tali tarik di depan
    const offX = mode === "side" ? -R * 0.06 : 0;
    const ring = new Path2D();
    ring.ellipse(cx + offX, cy - R * 0.1, R * 1.22, R * 1.2, 0, 0, Math.PI * 2);
    if (mode !== "back") ring.ellipse(cx + offX * 0.4, cy + R * 0.1, R * 0.86, R * 0.88, 0, 0, Math.PI * 2, true);
    paint(c, ring, col, [cx - R * 1.25, cy - R * 1.3, cx + R * 1.25, cy + R * 1.1], light, { cel: 0.3 }); ink(c, ring, 11);
    if (mode === "front") {
      c.strokeStyle = "#e8e2d4"; c.lineWidth = 5; c.lineCap = "round";
      [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(cx + d * R * 0.34, cy + R * 0.92); c.quadraticCurveTo(cx + d * R * 0.38, cy + R * 1.2, cx + d * R * 0.3, cy + R * 1.42); c.stroke(); });
    }
  } else if (hat === "police") {
    const crown = new Path2D();
    crown.moveTo(cx - R * 0.9, cy - R * 0.5);
    crown.bezierCurveTo(cx - R * 1.1, cy - R * 1.25, cx + R * 1.1, cy - R * 1.25, cx + R * 0.9, cy - R * 0.5);
    crown.closePath();
    paint(c, crown, col, [cx - R, cy - R * 1.2, cx + R, cy - R * 0.5], light, { cel: 0.3 }); ink(c, crown, 11);
    if (mode === "back") {
      // Tampak belakang topi kapten/polisi: pita kulit belakang + gesper setelan perak (tanpa moncong/lencana depan!)
      c.fillStyle = INK; c.fillRect(cx - R * 0.86, cy - R * 0.58, R * 1.72, R * 0.11);
      c.fillStyle = "#cfd6de"; c.fillRect(cx - 10, cy - R * 0.59, 20, R * 0.13);
      c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(cx - 10, cy - R * 0.59, 20, R * 0.13);
    } else if (mode === "side") {
      // Tampak samping topi kapten/polisi: pita hitam + moncong visor menonjol ke depan (+X) + lencana miring di depan
      c.fillStyle = INK; c.fillRect(cx - R * 0.86, cy - R * 0.57, R * 1.74, R * 0.1);
      const visor = new Path2D();
      visor.moveTo(cx + R * 0.34, cy - R * 0.55);
      visor.quadraticCurveTo(cx + R * 1.22, cy - R * 0.48, cx + R * 1.16, cy - R * 0.34);
      visor.quadraticCurveTo(cx + R * 0.68, cy - R * 0.36, cx + R * 0.24, cy - R * 0.47);
      visor.closePath();
      c.fillStyle = INK; c.fill(visor);
      c.fillStyle = "#e8c050"; c.beginPath(); c.ellipse(cx + R * 0.56, cy - R * 0.78, 9, 13, -0.18, 0, Math.PI * 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
    } else {
      const turnShift = (p.turn ?? 0) * R * 0.22;
      const visor = new Path2D(); visor.ellipse(cx + turnShift * 0.6, cy - R * 0.5, R * 0.8, R * 0.12, 0, 0, Math.PI); c.fillStyle = INK; c.fill(visor);
      c.fillStyle = "#e8c050"; c.beginPath(); c.arc(cx + turnShift, cy - R * 0.78, 13, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    }
  } else if (hat === "caping") {
    // Caping petani: kerucut lebar landai + anyaman + tali dagu (simetris di semua arah)
    const offX = mode === "side" ? -R * 0.03 : 0;
    const apex = cy - R * 1.62;
    const cone = new Path2D();
    cone.moveTo(cx + offX - R * 1.55, cy - R * 0.52);
    cone.quadraticCurveTo(cx + offX - R * 0.6, cy - R * 0.92, cx + offX, apex);
    cone.quadraticCurveTo(cx + offX + R * 0.6, cy - R * 0.92, cx + offX + R * 1.55, cy - R * 0.52);
    cone.quadraticCurveTo(cx + offX, cy - R * 0.36, cx + offX - R * 1.55, cy - R * 0.52);
    cone.closePath();
    paint(c, cone, col, [cx - R * 1.6, apex, cx + R * 1.6, cy - R * 0.34], light, { cel: 0.3 }); ink(c, cone, 11);
    c.save(); c.clip(cone); c.strokeStyle = dark(col, 0.32); c.lineWidth = 3.5;
    for (let k = 1; k <= 5; k++) { const yy = apex + (cy - R * 0.5 - apex) * (k / 5.4); c.beginPath(); c.moveTo(cx - R * 2, yy + R * 0.05 * k); c.quadraticCurveTo(cx + offX, yy - R * 0.13 + R * 0.05 * k, cx + R * 2, yy + R * 0.05 * k); c.stroke(); }
    for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(cx + offX, apex); c.lineTo(cx + offX + k * R * 0.42, cy - R * 0.34); c.stroke(); }
    c.restore();
    if (mode !== "back") { c.strokeStyle = dark(col, 0.55); c.lineWidth = 4; c.beginPath(); c.moveTo(cx + offX - R * 0.7, cy - R * 0.45); c.quadraticCurveTo(cx + offX - R * 0.72, cy + R * 0.55, cx + offX - R * 0.2, cy + R * 0.95); c.moveTo(cx + offX + R * 0.7, cy - R * 0.45); c.quadraticCurveTo(cx + offX + R * 0.72, cy + R * 0.55, cx + offX + R * 0.2, cy + R * 0.95); c.stroke(); }
  } else if (hat === "peci") {
    // Peci/kopiah hitam beludru: silinder oval rendah, atas sedikit menyempit, kilap beludru
    const col2 = p.hatColor ?? "#1d1b22";
    const offX = mode === "side" ? -R * 0.06 : 0;
    const yb = cy - R * 0.5, yt = cy - R * 0.98, wb = R * (mode === "side" ? 0.92 : 0.86), wt = wb * 0.9;
    const pc = new Path2D();
    pc.moveTo(cx + offX - wb, yb);
    pc.lineTo(cx + offX - wt, yt + R * 0.06);
    pc.quadraticCurveTo(cx + offX, yt - R * 0.1, cx + offX + wt, yt + R * 0.06);
    pc.lineTo(cx + offX + wb, yb);
    pc.quadraticCurveTo(cx + offX, yb + R * 0.12, cx + offX - wb, yb);
    pc.closePath();
    paint(c, pc, col2, [cx - wb, yt, cx + wb, yb + R * 0.1], light, { cel: 0.28, celCol: "#0c0b10", grad: 1.4 });
    c.save(); c.clip(pc);
    c.strokeStyle = "rgba(255,255,255,0.28)"; c.lineWidth = 7; c.beginPath(); c.moveTo(cx + offX + light * wb * 0.55, yb - 6); c.lineTo(cx + offX + light * wt * 0.5, yt + R * 0.12); c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + offX - wb, yb - R * 0.12); c.quadraticCurveTo(cx + offX, yb, cx + offX + wb, yb - R * 0.12); c.stroke();
    c.restore();
    ink(c, pc, 11);
  } else if (hat === "hijab") {
    // Hijab: kain menutup kepala & rambut, membingkai wajah, menjuntai ke bahu
    const col2 = p.hatColor ?? "#3f8a8c";
    const side = mode === "side";
    const turn = side ? 0 : p.turn ?? 0;
    const outer = new Path2D();
    const ox = cx + (side ? -R * 0.06 : 0);
    const kb = side ? 0.78 : 1; // tampak samping: juntaian lebih ramping
    const kd = p.umur === "anak" ? 0.55 : 1; // anak: badan pendek → juntaian lebih pendek
    const jy = (v: number) => cy + R * (0.3 + (v - 0.3) * kd);
    outer.moveTo(ox, cy - R * 1.14);
    outer.bezierCurveTo(ox + R * 0.86, cy - R * 1.16, ox + R * 1.2, cy - R * 0.5, ox + R * 1.14, cy + R * 0.3);
    outer.bezierCurveTo(ox + R * 1.12, jy(0.9), ox + R * 1.42 * kb, jy(1.25), ox + R * 1.3 * kb, jy(1.62));
    outer.quadraticCurveTo(ox, jy(1.86), ox - R * 1.3 * kb, jy(1.62));
    outer.bezierCurveTo(ox - R * 1.42 * kb, jy(1.25), ox - R * 1.12, jy(0.9), ox - R * 1.14, cy + R * 0.3);
    outer.bezierCurveTo(ox - R * 1.2, cy - R * 0.5, ox - R * 0.86, cy - R * 1.16, ox, cy - R * 1.14);
    outer.closePath();
    // lubang wajah (depan: oval di tengah; samping: oval di depan kepala)
    const hole = new Path2D();
    if (mode === "front") hole.ellipse(cx + turn * R * 0.28, cy + R * 0.12, R * 0.8, R * 0.86, 0, 0, Math.PI * 2);
    else if (side) hole.ellipse(cx + R * 0.66, cy + R * 0.14, R * 0.56, R * 0.84, -0.08, 0, Math.PI * 2);
    const tanpaWajah = new Path2D(); tanpaWajah.rect(cx - R * 3, cy - R * 3, R * 6, R * 6); if (mode !== "back") tanpaWajah.addPath(hole);
    c.save(); c.clip(tanpaWajah, "evenodd");
    paint(c, outer, col2, [cx - R * 1.4, cy - R * 1.2, cx + R * 1.4, cy + R * 1.8], light, { cel: 0.3 });
    c.save(); c.clip(outer);
    // lipatan kain
    c.strokeStyle = dark(col2, 0.35); c.lineWidth = 4.5; c.lineCap = "round";
    [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(cx + d * R * 0.95, jy(0.95)); c.quadraticCurveTo(cx + d * R * 0.7, jy(1.35), cx + d * R * 0.35, jy(1.7)); c.stroke(); });
    c.beginPath(); c.moveTo(cx - R * 0.6, cy - R * 0.98); c.quadraticCurveTo(cx, cy - R * 0.84, cx + R * 0.6, cy - R * 0.98); c.stroke();
    c.restore();
    ink(c, outer, 12);
    c.restore();
    // tepi lubang wajah (hanya bagian di dalam kain)
    if (mode !== "back") { c.save(); c.clip(outer); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(hole); c.strokeStyle = lite(col2, 0.35); c.lineWidth = 4; c.globalAlpha = 0.6; c.translate(0, -5); c.stroke(hole); c.restore(); }
  } else if (hat === "helm") {
    // Helm tempur: kubah bulat menutup dahi, tepi sedikit melebar, jaring loreng + tali dagu
    const offX = mode === "side" ? -R * 0.05 : 0;
    const dome = new Path2D();
    dome.moveTo(cx + offX - R * 0.98, cy - R * 0.36);
    dome.bezierCurveTo(cx + offX - R * 1.08, cy - R * 1.42, cx + offX + R * 1.08, cy - R * 1.42, cx + offX + R * 0.98, cy - R * 0.36);
    dome.quadraticCurveTo(cx + offX, cy - R * 0.5, cx + offX - R * 0.98, cy - R * 0.36);
    dome.closePath();
    paint(c, dome, col, [cx - R, cy - R * 1.36, cx + R, cy - R * 0.36], light, { cel: 0.35 });
    c.save(); c.clip(dome);
    // bercak loreng
    const sp: [number, number, number, string][] = [[-0.55, -1.0, 0.22, dark(col, 0.55)], [0.25, -1.12, 0.2, lite(col, 0.25)], [0.6, -0.7, 0.18, dark(col, 0.5)], [-0.15, -0.66, 0.16, "#5a4a30"], [-0.75, -0.6, 0.14, lite(col, 0.2)]];
    for (const [dx, dy, r, w] of sp) { c.fillStyle = w; c.beginPath(); c.ellipse(cx + offX + dx * R, cy + dy * R, r * R * 1.3, r * R * 0.8, dx, 0, 7); c.fill(); }
    // jaring
    c.strokeStyle = dark(col, 0.65); c.globalAlpha = 0.45; c.lineWidth = 2.5;
    for (let k = -6; k <= 6; k++) { c.beginPath(); c.moveTo(cx + offX + k * R * 0.18, cy - R * 1.4); c.lineTo(cx + offX + k * R * 0.18 + R * 0.5, cy - R * 0.3); c.stroke(); c.beginPath(); c.moveTo(cx + offX + k * R * 0.18, cy - R * 1.4); c.lineTo(cx + offX + k * R * 0.18 - R * 0.5, cy - R * 0.3); c.stroke(); }
    c.globalAlpha = 1; c.restore();
    ink(c, dome, 11);
    // tepi helm
    const rim = new Path2D(); rim.ellipse(cx + offX, cy - R * 0.4, R * 1.02, R * 0.08, 0, 0, Math.PI * 2);
    const rimHex = "#" + hex(col).map((v, i) => Math.round(v * 0.75 + [42, 22, 48][i] * 0.25).toString(16).padStart(2, "0")).join("");
    paint(c, rim, rimHex, [cx - R, cy - R * 0.5, cx + R, cy - R * 0.3], light, { cel: 0.3 }); ink(c, rim, 8);
    if (mode !== "back") { // tali dagu
      c.strokeStyle = "#3a3020"; c.lineWidth = 6;
      const sx = mode === "side" ? cx - R * 0.55 : cx - R * 0.9;
      c.beginPath(); c.moveTo(sx, cy - R * 0.38); c.quadraticCurveTo(sx + R * 0.1, cy + R * 0.4, cx + (mode === "side" ? R * 0.1 : 0), cy + R * 0.78); c.stroke();
      if (mode === "front") { c.beginPath(); c.moveTo(cx + R * 0.9, cy - R * 0.38); c.quadraticCurveTo(cx + R * 0.8, cy + R * 0.4, cx, cy + R * 0.78); c.stroke(); }
    }
  } else if (hat === "baret") {
    // Baret militer: kain miring ke satu sisi, pita kulit di dahi, lencana emas di depan kiri
    const offX = mode === "side" ? -R * 0.08 : 0;
    const band = new Path2D(); band.ellipse(cx + offX, cy - R * 0.62, R * 0.86, R * 0.1, 0, 0, Math.PI * 2);
    const body = new Path2D();
    body.moveTo(cx + offX - R * 0.86, cy - R * 0.62);
    body.bezierCurveTo(cx + offX - R * 0.9, cy - R * 1.2, cx + offX + R * 0.4, cy - R * 1.32, cx + offX + R * 1.28, cy - R * 0.86);
    body.quadraticCurveTo(cx + offX + R * 1.3, cy - R * 0.6, cx + offX + R * 0.86, cy - R * 0.6);
    body.closePath();
    paint(c, body, col, [cx - R, cy - R * 1.3, cx + R * 1.3, cy - R * 0.6], light, { cel: 0.32 }); ink(c, body, 11);
    paint(c, band, "#2a2018", [cx - R, cy - R * 0.72, cx + R, cy - R * 0.52], light, { cel: 0.3 }); ink(c, band, 7);
    if (mode !== "back") {
      const bx = cx + offX + (mode === "side" ? R * 0.35 : -R * 0.42), by = cy - R * 0.84;
      c.fillStyle = p.hatBadge ?? "#f2c230"; c.beginPath(); c.arc(bx, by, R * 0.13, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.fillStyle = lite(p.hatBadge ?? "#f2c230", 0.5); c.beginPath(); c.arc(bx - R * 0.04, by - R * 0.04, R * 0.04, 0, 7); c.fill();
    }
  } else if (hat === "cap") {
    // Topi pekerja (flat cap/baret): kubah rendah lebar + tombol di puncak + visor pendek
    const crown = new Path2D();
    crown.moveTo(cx - R * 0.86, cy - R * 0.5);
    crown.bezierCurveTo(cx - R * 1.0, cy - R * 1.12, cx + R * 1.0, cy - R * 1.12, cx + R * 0.86, cy - R * 0.5);
    crown.closePath();
    paint(c, crown, col, [cx - R, cy - R * 1.1, cx + R, cy - R * 0.5], light, { cel: 0.3 }); ink(c, crown, 11);
    c.save(); c.clip(crown); c.fillStyle = dark(col, 0.5); c.fillRect(cx - R, cy - R * 0.62, R * 2, R * 0.12); c.restore();
    if (mode === "side") {
      const visor = new Path2D();
      visor.moveTo(cx + R * 0.4, cy - R * 0.52);
      visor.quadraticCurveTo(cx + R * 1.1, cy - R * 0.5, cx + R * 1.04, cy - R * 0.38);
      visor.quadraticCurveTo(cx + R * 0.7, cy - R * 0.4, cx + R * 0.3, cy - R * 0.46);
      visor.closePath();
      paint(c, visor, col, [cx, cy - R * 0.6, cx + R * 1.1, cy - R * 0.36], light, { cel: 0.3 }); ink(c, visor, 9);
    } else if (mode === "front") {
      const turnShift = (p.turn ?? 0) * R * 0.22;
      const visor = new Path2D(); visor.ellipse(cx + turnShift * 0.6, cy - R * 0.5, R * 0.62, R * 0.1, 0, 0, Math.PI);
      paint(c, visor, col, [cx - R * 0.7, cy - R * 0.6, cx + R * 0.7, cy - R * 0.4], light, { cel: 0.3 }); ink(c, visor, 9);
    }
    if (mode !== "back") { c.fillStyle = dark(col, 0.55); c.beginPath(); c.arc(cx + (mode === "side" ? -R * 0.04 : 0), cy - R * 1.02, 9, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(); }
  }
};

/** rambut tampak belakang: menutup kepala sampai tengkuk */
const drawHairBack = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, light: number) => {
  const st = p.hair ?? "cap";
  if (st === "bald") return;
  const col = p.hairColor ?? "#3a2418";
  const low = st === "bob" ? 0.95 : 0.72;
  const ky = (-1.03 - 0.25 * low) / 0.75;
  const h = new Path2D();
  h.moveTo(cx - R * 1.06, cy + R * low);
  h.bezierCurveTo(cx - R * 1.25, cy + R * ky, cx + R * 1.25, cy + R * ky, cx + R * 1.06, cy + R * low);
  h.quadraticCurveTo(cx, cy + R * (low + 0.22), cx - R * 1.06, cy + R * low);
  h.closePath();
  if (st === "bun") { const bun = new Path2D(); bun.ellipse(cx, cy - R * 0.95, R * 0.34, R * 0.3, 0, 0, Math.PI * 2); paint(c, bun, col, [cx - R * 0.34, cy - R * 1.25, cx + R * 0.34, cy - R * 0.65], light, { cel: 0.3, rim: false }); ink(c, bun, 12); }
  paint(c, h, col, [cx - R * 1.1, cy - R * 1.1, cx + R * 1.1, cy + R * (low + 0.25)], light, { cel: 0.3, celCol: dark(col, 0.45), rim: false });
  c.save(); c.clip(h);
  c.strokeStyle = lite(col, 0.3); c.globalAlpha = 0.6; c.lineWidth = 11; c.lineCap = "round";
  c.beginPath(); c.arc(cx + light * R * 0.1, cy, R * 0.8, Math.PI * 1.25, Math.PI * 1.6); c.stroke();
  c.globalAlpha = 0.7; c.strokeStyle = dark(col, 0.5); c.lineWidth = 4;
  for (let i = -2; i <= 2; i++) { const x = cx + i * R * 0.3; c.beginPath(); c.moveTo(x, cy - R * 0.9); c.quadraticCurveTo(x + i * 10, cy - R * 0.2, x + i * 16, cy + R * low * 0.9); c.stroke(); }
  c.restore();
  ink(c, h, 12);
};

export const retroHead = (c: CanvasRenderingContext2D, p0: RetroParams, cx: number, cy: number, R: number) => {
  const p = normalisasi(p0);
  if (isSideRight(p)) {
    drawHeadSide(c, p, cx, cy, R);
    return;
  }
  if (isSideLeft(p)) {
    c.save();
    c.translate(cx * 2, 0);
    c.scale(-1, 1);
    drawHeadSide(c, { ...p, light: ((p.light ?? 1) * -1) as 1 | -1 }, cx, cy, R);
    c.restore();
    return;
  }
  const light = p.light ?? 1;
  const back = isBackView(p);
  const head = headPath(cx, cy, R);
  const K = kulit(p);
  if (!back) telingaDepan(c, p, cx, cy, R, light);
  // kepala putih (atau warna kulit warga) + bayangan cel tegas di sisi jauh
  c.save(); c.clip(head);
  const g = c.createRadialGradient(cx + light * R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.3);
  g.addColorStop(0, K.hi); g.addColorStop(0.7, K.base); g.addColorStop(1, K.lo);
  c.fillStyle = g; c.fillRect(cx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4);
  c.fillStyle = K.cel;
  c.beginPath(); c.ellipse(cx - light * R * 1.18, cy + R * 0.1, R * 0.55, R * 1.3, light * -0.1, 0, Math.PI * 2); c.fill();
  // bayangan dagu bawah
  c.fillStyle = K.dagu; c.beginPath(); c.ellipse(cx, cy + R * 1.05, R * 1.1, R * 0.28, 0, 0, Math.PI * 2); c.fill();
  // kilap tepi sisi terang
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, R * 0.9, light > 0 ? -0.9 : Math.PI + 0.3, light > 0 ? -0.3 : Math.PI + 0.9); c.stroke();
  c.restore();
  if (!back) { drawFace(c, p, cx, cy, R); aksWajah(c, p, cx, cy, R, "front"); }
  ink(c, head);
  if (p.hat === "hijab") { /* rambut tertutup hijab */ }
  else if (back) drawHairBack(c, p, cx, cy, R, light);
  else drawHair(c, p, cx, cy, R, head, light);
  if (!back && (p.browL || p.browR || v2(p))) drawBrows(c, p, cx, cy, R);
  drawHat(c, p, cx, cy, R, light, back ? "back" : "front");
  aksKepala(c, p, cx, cy, R, back ? "back" : "front", light);
};

const drawRetroFront = (c: CanvasRenderingContext2D, p: RetroParams) => {
  const r = rig(p);
  const light = p.light ?? 1;
  const geo = geoDepan(p, r);
  aksBelakangBadan(c, p, geo);
  drawLegs(c, p, r);
  {
    const L = r.s.leg / 2, kn: Pt[] = [], ft: Pt[] = [];
    ([[r.hipL, p.legL ?? [4, -2]], [r.hipR, p.legR ?? [-4, 2]]] as [Pt, [number, number]][]).forEach(([h, a]) => { const k = tip(h[0], h[1], L, a[0]); kn.push(k); ft.push(tip(k[0], k[1], L - 8, a[0] + a[1])); });
    aksKaki(c, p, { mode: geo.mode, lutut: kn as [Pt, Pt], kaki: ft as [Pt, Pt] });
  }
  drawBody(c, p, r);
  if (p.belly && p.belly > 0.01) {
    const b = Math.min(1.1, p.belly), { s, cx, bodyTop, hipY } = r;
    const bx = cx, by = bodyTop + s.bh * (0.62 + 0.1 * b), rx = s.bw * (0.5 + 0.5 * b), ry = s.bh * (0.2 + 0.34 * b);
    c.save();
    c.beginPath(); c.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = p.apron ?? "#cfcfd6"; c.fill();
    c.save(); c.clip();
    // garis kaus bergaris merah melengkung mengikuti bola perut
    c.strokeStyle = "rgba(200,69,58,0.45)"; c.lineWidth = 12;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(bx, by + i * ry * 0.3, rx * (1 - Math.abs(i) * 0.06), ry * 0.12, 0, 0.1, Math.PI - 0.1); c.stroke(); }
    c.fillStyle = "rgba(60,40,80,0.22)"; c.beginPath(); c.ellipse(bx - (p.light ?? 1) * rx * 0.4, by + ry * 0.2, rx * 0.8, ry * 1.1, 0, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,0.4)"; c.beginPath(); c.ellipse(bx + (p.light ?? 1) * rx * 0.4, by - ry * 0.4, rx * 0.2, ry * 0.28, -0.5, 0, 7); c.fill();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
    c.lineWidth = 6; c.beginPath(); c.arc(bx + rx * 0.06, by + ry * 0.1, 10, 0.3, Math.PI * 1.7); c.stroke();
    c.beginPath(); c.moveTo(bx - rx * 0.62, by + ry * 0.35); c.quadraticCurveTo(bx - rx * 0.45, by + ry * 0.7, bx - rx * 0.2, by + ry * 0.78); c.stroke();
    void hipY;
    c.restore();
  }
  if (p.tongkat) {
    const a = p.armR ?? [16, -8], L = r.s.arm / 2, el = tip(r.shR[0], r.shR[1], L, a[0]);
    drawTongkat(c, tip(el[0], el[1], L, a[0] + a[1]), typeof p.tongkat === "string" ? p.tongkat : "#8a5a32", -1);
  }
  aksDepanBadan(c, p, geo);
  bagianLengan(() => {
    drawArm(c, p, r, "L");
    drawArm(c, p, r, "R");
    aksLengan(c, p, geo);
  });
  c.save();
  if (p.headTilt) { c.translate(r.headCx, r.headCy + r.R); c.rotate(R_(p.headTilt)); c.translate(-r.headCx, -r.headCy - r.R); }
  // bayangan kepala ke badan
  c.save(); c.clip(bodyPath(r)); c.fillStyle = "rgba(60,30,70,0.28)"; c.beginPath(); c.ellipse(r.headCx - light * 8, r.headCy + r.R * 0.98, r.R * 0.85, r.R * 0.3, 0, 0, 7); c.fill(); c.restore();
  retroHead(c, { ...p, light }, r.headCx, r.headCy, r.R);
  c.restore();
};

/** efek kartun tersetrum: siluet biru tembus + kerangka putih mengikuti pose (tampak depan) */
const xrayOverlay = (c: CanvasRenderingContext2D, p: RetroParams, k: number) => {
  const r = rig(p);
  const { s, cx, bodyTop, hipY, headCx, headCy, R } = r;
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = `rgba(22,46,160,${0.93 * k})`; c.fillRect(0, 0, 600, 1000);
  const g = c.createRadialGradient(cx, bodyTop + s.bh * 0.4, 10, cx, bodyTop + s.bh * 0.4, s.bh);
  g.addColorStop(0, `rgba(120,190,255,${0.55 * k})`); g.addColorStop(1, "rgba(120,190,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 600, 1000);
  c.globalCompositeOperation = "source-over";
  const W = `rgba(244,250,255,${k})`, D = `rgba(16,30,96,${k})`;
  c.strokeStyle = W; c.fillStyle = W; c.lineCap = "round"; c.lineJoin = "round";
  c.shadowColor = `rgba(150,210,255,${0.9 * k})`; c.shadowBlur = 14;
  const knob = (q: Pt, rr: number) => { c.beginPath(); c.arc(q[0], q[1], rr, 0, 7); c.fill(); };
  const bone = (a: Pt, b: Pt, w = 10) => {
    c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    for (const e of [a, b]) { knob([e[0] + nx * w * 0.45, e[1] + ny * w * 0.45], w * 0.62); knob([e[0] - nx * w * 0.45, e[1] - ny * w * 0.45], w * 0.62); }
  };
  // kaki
  const La = s.leg / 2;
  ([[r.hipL, p.legL ?? [4, -2]], [r.hipR, p.legR ?? [-4, 2]]] as [Pt, [number, number]][]).forEach(([h, a]) => {
    const kn = tip(h[0], h[1], La, a[0]); const ft = tip(kn[0], kn[1], La - 8, a[0] + a[1]);
    bone(h, kn, 11); bone(kn, ft, 10);
    c.lineWidth = 6; for (const dx of [-14, -4, 6, 16]) { c.beginPath(); c.moveTo(ft[0], ft[1]); c.lineTo(ft[0] + dx, ft[1] + 10); c.stroke(); }
  });
  // lengan + jari
  const Lr = s.arm / 2;
  (["L", "R"] as const).forEach((sd) => {
    const sh = sd === "L" ? r.shL : r.shR;
    const a = (sd === "L" ? p.armL : p.armR) ?? [sd === "L" ? -16 : 16, sd === "L" ? 8 : -8];
    const el = tip(sh[0], sh[1], Lr, a[0]); const hd = tip(el[0], el[1], Lr, a[0] + a[1]);
    bone(sh, el, 10); bone(el, hd, 9);
    c.lineWidth = 5; for (let i = -2; i <= 2; i++) { const q = tip(hd[0], hd[1], 20, a[0] + a[1] + i * 18); c.beginPath(); c.moveTo(hd[0], hd[1]); c.lineTo(q[0], q[1]); c.stroke(); }
  });
  // tulang selangka, tulang belakang, rusuk, panggul
  bone(r.shL, r.shR, 8);
  const top = bodyTop + 6, bot = hipY - 22;
  for (let i = 0; i < 9; i++) { const y = top + ((bot - top) * i) / 8; c.beginPath(); c.roundRect(cx - 9, y - 5, 18, 10, 4); c.fill(); }
  c.lineWidth = 8;
  for (let i = 0; i < 5; i++) {
    const t = 0.24 + i * 0.085, y = bodyTop + s.bh * t, w = (s.bw / 2) * s.prof(t) * 0.72;
    for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(cx, y); c.quadraticCurveTo(cx + sg * w, y - 12, cx + sg * w * 0.9, y + 22); c.stroke(); }
  }
  c.beginPath(); c.moveTo(cx, hipY - 26);
  c.bezierCurveTo(cx - s.bw * 0.36, hipY - 46, cx - s.bw * 0.34, hipY + 2, cx - s.bw * 0.12, hipY - 4);
  c.lineTo(cx, hipY - 14); c.lineTo(cx + s.bw * 0.12, hipY - 4);
  c.bezierCurveTo(cx + s.bw * 0.34, hipY + 2, cx + s.bw * 0.36, hipY - 46, cx, hipY - 26); c.fill();
  // tengkorak
  c.save();
  if (p.headTilt) { c.translate(headCx, headCy + R); c.rotate(R_(p.headTilt)); c.translate(-headCx, -headCy - R); }
  const sx = headCx, sy = headCy + R * 0.1;
  c.beginPath(); c.ellipse(sx, sy - R * 0.08, R * 0.74, R * 0.66, 0, 0, 7); c.fill();
  c.beginPath(); c.roundRect(sx - R * 0.42, sy + R * 0.3, R * 0.84, R * 0.42, R * 0.12); c.fill();
  c.shadowBlur = 0; c.fillStyle = D;
  for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sx + sg * R * 0.3, sy - R * 0.05, R * 0.19, R * 0.22, 0, 0, 7); c.fill(); }
  c.beginPath(); c.moveTo(sx, sy + R * 0.12); c.lineTo(sx - R * 0.09, sy + R * 0.28); c.lineTo(sx + R * 0.09, sy + R * 0.28); c.closePath(); c.fill();
  c.strokeStyle = D; c.lineWidth = 3;
  c.beginPath(); c.moveTo(sx - R * 0.4, sy + R * 0.5); c.lineTo(sx + R * 0.4, sy + R * 0.5); c.stroke();
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(sx + i * R * 0.11, sy + R * 0.34); c.lineTo(sx + i * R * 0.11, sy + R * 0.68); c.stroke(); }
  c.restore();
  c.restore();
};

/** geometri tampak depan (kanvas 600x1000) untuk IK lengan: bahu, kepala, badan. Tidak bergantung pada sudut lengan. */
export const retroRigInfo = (p: RetroParams) => {
  const r = rig(p);
  return { shL: r.shL, shR: r.shR, head: [r.headCx, r.headCy] as Pt, R: r.R, cx: r.cx, bodyTop: r.bodyTop, hipY: r.hipY, bw: r.s.bw, bh: r.s.bh, seg: r.s.arm / 2 };
};

/** sendi penting (koordinat kanvas 600x1000) untuk menempelkan properti/kursi */
export const retroJoints = (p: RetroParams) => {
  if (isSideRight(p)) {
    const sr = sideRig(p);
    return { hip: sr.hip, hand: sr.hand, foot: sr.foot, head: sr.headW };
  }
  if (isSideLeft(p)) {
    const sr = sideRig(p);
    const mir = ([x, y]: Pt): Pt => [600 - x, y];
    return {
      hip: mir(sr.hip),
      hand: [mir(sr.hand[1]), mir(sr.hand[0])] as [Pt, Pt],
      foot: [mir(sr.foot[1]), mir(sr.foot[0])] as [Pt, Pt],
      head: mir(sr.headW),
    };
  }
  const r = rig(p);
  return { hip: [r.cx, r.hipY - 14] as Pt, hand: [retroHandCanvas(p, "L"), retroHandCanvas(p, "R")] as [Pt, Pt], foot: [[r.hipL[0], GROUND - 17], [r.hipR[0], GROUND - 17]] as [Pt, Pt], head: [r.headCx, r.headCy] as Pt };
};

/** Aksesori yang memakai parameter lama: kacamata baca = glasses round; gosong = jelaga di wajah. */
const normalisasi = (p: RetroParams): RetroParams => {
  if (!p.aksesori?.length && !p.kondisi?.gosong) return p;
  const q = { ...p };
  if (daftarAks(p).has("kacamataBaca")) q.glasses = "round";
  if (p.kondisi?.gosong) q.soot = Math.max(p.soot ?? 0, p.kondisi.gosong * 0.8);
  return q;
};

/** Geometri badan tampak depan/belakang untuk pakaian.ts. */
const geoDepan = (p: RetroParams, r: Rig): GeoBadan => {
  const { s, cx, bodyTop, hipY } = r;
  const lengan = (side: "L" | "R") => {
    const sh = side === "L" ? r.shL : r.shR;
    const a = (side === "L" ? p.armL : p.armR) ?? [side === "L" ? -16 : 16, side === "L" ? 8 : -8];
    const L = s.arm / 2, el = tip(sh[0], sh[1], L, a[0]);
    return { sh, el, hd: tip(el[0], el[1], L, a[0] + a[1]) };
  };
  const A = lengan("L"), B = lengan("R");
  return {
    mode: isBackView(p) ? "back" : "front", light: p.light ?? 1, cx,
    y: (t) => bodyTop + t * s.bh,
    x: (t, d) => cx + d * (s.bw / 2) * s.prof(Math.max(0, Math.min(1, t))),
    path: bodyPath(r), pyPants: hipY - s.bh * (p.pantsFrac ?? 0.2), leher: [r.headCx, bodyTop],
    bahu: [A.sh, B.sh], siku: [A.el, B.el], tangan: [A.hd, B.hd], lenganKurva: true, tanah: GROUND, seed: p.seed ?? 1,
  };
};

/* ---------- lapisan 2.5D: kontek "bisu" yang tetap menjalankan transformasi tetapi tidak melukis ---------- */
const LUKIS = new Set(["fill", "stroke", "fillRect", "strokeRect", "drawImage", "fillText", "strokeText", "putImageData"]);
let BISU: { on: boolean } | null = null; // null = tanpa lapis
let LAPIS: "semua" | "badan" | "lengan" = "semua";
const konteksBisu = (c: CanvasRenderingContext2D, st: { on: boolean }): CanvasRenderingContext2D =>
  new Proxy(c, {
    get(t, k) {
      const v = (t as unknown as Record<string | symbol, unknown>)[k];
      if (typeof v === "function") return LUKIS.has(k as string) ? (...a: unknown[]) => (st.on ? undefined : (v as (...x: unknown[]) => unknown).apply(t, a)) : (v as (...x: unknown[]) => unknown).bind(t);
      return v;
    },
    set(t, k, v) { (t as unknown as Record<string | symbol, unknown>)[k] = v; return true; },
  });
/** jalankan bagian "lengan depan": dilukis hanya pada lapis semua/lengan */
const bagianLengan = (fn: () => void) => {
  if (!BISU) { fn(); return; }
  const prev = BISU.on;
  BISU.on = LAPIS === "badan";
  fn();
  BISU.on = prev;
};

/** v3: cahaya adegan — rona sisi kunci & sisi isi menyapu seluruh tokoh (hanya di piksel tokoh). */
const cahayaAdegan = (c: CanvasRenderingContext2D, p: RetroParams) => {
  const L = p.cahaya; if (!L) return;
  const k = L.kuat ?? 0.6, light = p.light ?? 1, W = c.canvas.width, H = c.canvas.height;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop";
  const g = c.createLinearGradient(light > 0 ? W : 0, 0, light > 0 ? 0 : W, 0);
  const a = (hex0: string, al: number) => { const h = hex0.replace("#", ""); const n = parseInt(h.length === 3 ? h.split("").map((q) => q + q).join("") : h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${al})`; };
  g.addColorStop(0.2, a(L.kunci, 0.32 * k)); g.addColorStop(0.5, a(L.kunci, 0.06 * k)); g.addColorStop(0.62, a(L.isi, 0.18 * k)); g.addColorStop(0.9, a(L.isi, 0.42 * k));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.restore();
};
export const drawRetro = (c0: CanvasRenderingContext2D, p0: RetroParams) => {
  const lap = p0.lapis ?? "semua";
  if (lap !== "semua") {
    const st = { on: lap === "lengan" };
    BISU = st; LAPIS = lap;
    try { drawRetroInti(konteksBisu(c0, st), { ...p0, lapis: "semua" }); } finally { BISU = null; LAPIS = "semua"; }
    cahayaAdegan(c0, p0);
    return;
  }
  drawRetroInti(c0, p0);
  cahayaAdegan(c0, p0);
};

const drawRetroInti = (c: CanvasRenderingContext2D, p0: RetroParams) => {
  const p = normalisasi(p0);
  const sq = p.squash ?? 0;
  const ln = p.lean ?? 0;
  if (ln) { c.save(); c.translate(300, GROUND); c.rotate(R_(ln)); c.translate(-300, -GROUND); }
  if (sq) { c.save(); c.translate(300, GROUND); c.scale(1 + sq * 0.6, 1 - sq); c.translate(-300, -GROUND); }
  if (p.xray && p.xray > 0.01) { const q: RetroParams = { ...p, view: "front", back: false }; drawRetroFront(c, q); xrayOverlay(c, q, Math.min(1, p.xray)); }
  else if (isSideRight(p)) drawRetroSide(c, p, false);
  else if (isSideLeft(p)) drawRetroSide(c, p, true);
  else drawRetroFront(c, isBackView(p) ? { ...p, back: true } : p);
  if (sq) c.restore();
  if (ln) c.restore();
};

/* ================================================================== */
/* TAMPAK SAMPING (profil menghadap KANAN). Sudut sendi = sudut DUNIA.   */
/* ================================================================== */
type SideRig = { s: Shape; hip: Pt; th: number; top: number; bot: number; sh: Pt; headL: Pt; headW: Pt; knee: [Pt, Pt]; foot: [Pt, Pt]; elbow: [Pt, Pt]; hand: [Pt, Pt]; elbowL: [Pt, Pt]; handL: [Pt, Pt]; legOrg: [Pt, Pt] };
const toW = (hip: Pt, th: number, q: Pt): Pt => [hip[0] + q[0] * Math.cos(th) - q[1] * Math.sin(th), hip[1] + q[0] * Math.sin(th) + q[1] * Math.cos(th)];
const sideRig = (p: RetroParams): SideRig => {
  const s = shapeOf(p);
  const pitchDeg = p.pitch ?? (p.umur === "lansia" ? 14 : 0); // lansia bungkuk ke depan
  const th = R_(pitchDeg);
  const La = s.leg / 2;
  const legs: [number, number][] = [p.legL ?? [3, -3], p.legR ?? [-3, 3]];
  let ext = 0;
  legs.forEach((a) => { const kn = La * Math.cos(R_(a[0])); const ft = kn + (La - 8) * Math.cos(R_(a[0] + a[1])); ext = Math.max(ext, kn + 12, ft + 17); });
  const hip: Pt = [235, GROUND - ext - (p.bob ?? 0)]; // digeser ke kiri agar badan yang condong ke depan tetap di dalam kanvas
  const top = -(s.bh - 14);
  const bot = 30;
  const sh: Pt = [-4, top + (s.bh + 12) * 0.2];
  const legOrg: [Pt, Pt] = [[hip[0] - 5, hip[1]], [hip[0] + 5, hip[1]]];
  const knee: Pt[] = [], foot: Pt[] = [];
  legs.forEach((a, i) => { const k = tip(legOrg[i][0], legOrg[i][1], La, a[0]); knee.push(k); foot.push(tip(k[0], k[1], La - 8, a[0] + a[1])); });
  const arms: [number, number][] = [p.armL ?? [-6, 6], p.armR ?? [10, 10]];
  const La2 = s.arm / 2;
  const elbowL: Pt[] = [], handL: Pt[] = [], elbow: Pt[] = [], hand: Pt[] = [];
  arms.forEach((a) => {
    const e = tip(sh[0], sh[1], La2, a[0] + pitchDeg);
    const h = tip(e[0], e[1], La2, a[0] + a[1] + pitchDeg);
    elbowL.push(e); handL.push(h); elbow.push(toW(hip, th, e)); hand.push(toW(hip, th, h));
  });
  const headL: Pt = [6, top - s.R * 0.62 + 4];
  return { s, hip, th, top, bot, sh, headL, headW: toW(hip, th, headL), knee: knee as [Pt, Pt], foot: foot as [Pt, Pt], elbow: elbow as [Pt, Pt], hand: hand as [Pt, Pt], elbowL: elbowL as [Pt, Pt], handL: handL as [Pt, Pt], legOrg };
};

const limb2 = (c: CanvasRenderingContext2D, a: Pt, b: Pt, d: Pt, w = LIMB) => {
  c.save(); c.strokeStyle = INK; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); c.restore();
};

const sideBodyPath = (s: Shape, top: number, bot: number, fr: number, bk: number) => {
  const pts: Pt[] = [];
  const N = 12, H = bot - top, bd = s.bw * 0.56;
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([(bd / 2) * s.prof(t) * fr, top + t * H]); }
  pts.push([bd * 0.3 * fr, bot + 8], [-bd * 0.3 * bk, bot + 8]);
  for (let i = N; i >= 0; i--) { const t = i / N; pts.push([-(bd / 2) * s.prof(t) * bk, top + t * H]); }
  pts.push([-bd * 0.2 * bk, top - 12], [0, top - 16], [bd * 0.2 * fr, top - 12]);
  return blobPath(pts);
};

const drawArmSide = (c: CanvasRenderingContext2D, sr: SideRig, i: number, gloves?: string, bentuk?: Tangan) => {
  limb2(c, sr.sh, sr.elbowL[i], sr.handL[i]);
  const h = sr.handL[i];
  if (gloves) { glove(c, h, sr.elbowL[i], gloves); return; }
  drawHand(c, h, sr.elbowL[i], bentuk ?? "bulat", 1);
};

const drawHairSide = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, light: number) => {
  const st = p.hair ?? "cap";
  if (st === "bald") return;
  const col = p.hairColor ?? "#3a2418";
  const low = st === "bob" ? 0.9 : 0.32;
  if (st === "bun") {
    const bun = new Path2D(); bun.ellipse(cx - R * 0.72, cy - R * 0.9, R * 0.32, R * 0.3, 0, 0, Math.PI * 2);
    paint(c, bun, col, [cx - R * 1.05, cy - R * 1.2, cx - R * 0.4, cy - R * 0.6], light, { cel: 0.3, rim: false }); ink(c, bun, 12);
  }
  const h = new Path2D();
  h.moveTo(cx - R * 1.02, cy + R * low);
  h.bezierCurveTo(cx - R * 1.32, cy - R * 1.2, cx + R * 1.2, cy - R * 1.38, cx + R * 0.99, cy - R * 0.12);
  h.bezierCurveTo(cx + R * 0.72, cy - R * 0.44, cx + R * 0.36, cy - R * 0.3, cx + R * 0.02, cy + R * 0.02);
  h.lineTo(cx - R * 0.06, cy + R * 0.42);
  h.quadraticCurveTo(cx - R * 0.3, cy + R * (low + 0.1), cx - R * 1.02, cy + R * low);
  h.closePath();
  c.save(); c.clip(h);
  paint(c, h, col, [cx - R * 1.2, cy - R * 1.3, cx + R * 1.1, cy + R * 0.9], light, { cel: 0.3, celCol: dark(col, 0.45), rim: false });
  c.strokeStyle = lite(col, 0.3); c.globalAlpha = 0.6; c.lineWidth = 11; c.lineCap = "round";
  c.beginPath(); c.arc(cx + R * 0.05, cy - R * 0.1, R * 0.86, Math.PI * 1.3, Math.PI * 1.75); c.stroke();
  c.globalAlpha = 0.65; c.strokeStyle = dark(col, 0.5); c.lineWidth = 4;
  for (let i = -2; i <= 2; i++) { const x = cx + i * R * 0.3 - R * 0.1; c.beginPath(); c.moveTo(x, cy - R * 0.95); c.quadraticCurveTo(x + 6, cy - R * 0.5, x + 18, cy - R * 0.12); c.stroke(); }
  c.restore();
  ink(c, h, 12);
};

const SIDE_EXPR: Partial<Record<RetroExpr, RetroExpr>> = { tertawa: "senang", lega: "senang", bangga: "licik", bingung: "datar" };
const drawFaceSide = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  const e = SIDE_EXPR[p.expr ?? "senang"] ?? p.expr ?? "senang";
  const ex = cx + R * 0.42 + (p.look ?? 0) * 4, ey = cy - R * 0.02;
  const lid = p.blink ? 1 : e === "licik" ? 0.4 : e === "datar" ? 0.42 : e === "nyengir" ? 0.25 : e === "sedih" ? 0.35 : 0;
  c.fillStyle = "rgba(150,120,175,0.2)"; c.beginPath(); c.ellipse(ex, ey - R * 0.1, R * 0.17, R * 0.1, 0, Math.PI, Math.PI * 2); c.fill();
  if (v2(p)) {
    const [a0, b0, m0] = KELOPAK[e] ?? [0.15, 0.08, 0];
    // profil menghadap kanan: ujung "dalam" alis/kelopak = depan (kanan) → d = -1
    mataV2(c, p, ex, ey, R, -1, p.blink ? 1 : a0, p.blink ? 0 : b0, m0, e === "kaget" || e === "takut", R * 0.045 + (p.look ?? 0) * 3, (p.lookY ?? 0) * 5, 0.85);
  } else if (e === "senang" && !p.blink) {
    c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.arc(ex, ey + 6, R * 0.1, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  } else if (e === "kaget" || e === "takut") {
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(ex, ey, R * 0.15, R * 0.17, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(ex + R * 0.04, ey + 2, R * 0.06, 0, 7); c.fill();
  } else {
    const ew = R * 0.085, eh = R * 0.13;
    const eye = new Path2D(); eye.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
    c.fillStyle = INK; c.fill(eye);
    c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(ex - ew * 0.3, ey - eh * 0.4, ew * 0.28, 0, 7); c.fill();
    if (lid > 0) {
      c.save(); c.clip(eye); c.fillStyle = kulit(p).lid; c.fillRect(ex - ew * 2, ey - eh * 1.2, ew * 4, eh * 2.2 * lid); c.restore();
      const ly = ey - eh + eh * 2.2 * lid;
      c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(ex - ew * 1.5, ly); c.quadraticCurveTo(ex, ly - 4, ex + ew * 1.5, ly + (e === "licik" ? 4 : 0)); c.stroke();
    }
  }
  // alis (ujung depan = kanan)
  let a = 0, lift = 0;
  if (e === "marah") a = 0.38; if (e === "takut" || e === "sedih") a = -0.32;
  if (e === "licik") { a = -0.1; lift = -8; } if (e === "kaget") lift = -16; if (e === "nyengir") lift = -6;
  if (!v2(p)) {
    c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = "round";
    c.save(); c.translate(ex, ey - R * 0.27 + lift); c.rotate(a); c.beginPath(); c.moveTo(-R * 0.13, 3); c.quadraticCurveTo(0, -6, R * 0.13, 1); c.stroke(); c.restore();
  }
  // mulut (profil)
  const mx = cx + R * 0.56, my = cy + R * 0.45;
  const open = (p.mouthOpen ?? 0) > 0.5 || e === "senang";
  c.lineCap = "round"; c.lineJoin = "round";
  if (open) {
    const m = new Path2D(); m.moveTo(mx - R * 0.26, my - R * 0.06); m.quadraticCurveTo(mx, my - R * 0.02, mx + R * 0.22, my - R * 0.08); m.quadraticCurveTo(mx + R * 0.2, my + R * 0.3, mx - R * 0.02, my + R * 0.3); m.quadraticCurveTo(mx - R * 0.24, my + R * 0.28, mx - R * 0.26, my - R * 0.06); m.closePath();
    c.fillStyle = "#4a1820"; c.fill(m); c.save(); c.clip(m);
    c.fillStyle = "#fbf7f0"; c.fillRect(mx - R * 0.3, my - R * 0.1, R * 0.6, R * 0.1);
    c.fillStyle = "#e06a78"; c.beginPath(); c.ellipse(mx - R * 0.04, my + R * 0.24, R * 0.13, R * 0.08, 0, 0, 7); c.fill(); c.restore();
    c.strokeStyle = INK; c.lineWidth = 6.5; c.stroke(m);
  } else if (e === "licik" || e === "nyengir") {
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.3, my + R * 0.02); c.quadraticCurveTo(mx - R * 0.02, my + R * 0.1, mx + R * 0.22, my - R * 0.12); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.moveTo(mx + R * 0.14, my - R * 0.02); c.lineTo(mx + R * 0.24, my - R * 0.06); c.stroke();
  } else if (e === "meringis" || e === "takut") {
    const m = new Path2D(); m.roundRect(mx - R * 0.26, my - R * 0.08, R * 0.5, R * 0.22, 8);
    c.fillStyle = "#fbf7f0"; c.fill(m); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(m);
    c.lineWidth = 3; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(mx - R * 0.01 + i * R * 0.09, my - R * 0.08); c.lineTo(mx - R * 0.01 + i * R * 0.09, my + R * 0.14); c.stroke(); }
  } else if (e === "kaget") {
    const m = new Path2D(); m.ellipse(mx, my + R * 0.06, R * 0.1, R * 0.15, 0, 0, Math.PI * 2); c.fillStyle = "#4a1820"; c.fill(m); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(m);
  } else if (e === "marah" || e === "sedih") {
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.2, my + R * 0.08); c.quadraticCurveTo(mx, my - R * 0.08, mx + R * 0.18, my + R * 0.08); c.stroke();
  } else {
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(mx - R * 0.22, my); c.lineTo(mx + R * 0.16, my - R * 0.02); c.stroke();
  }
  if (p.mustache) {
    // Kumis tampak samping melengkung tegas di bawah hidung profil
    c.fillStyle = p.hairColor ?? INK;
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(mx - R * 0.14, my - R * 0.08);
    c.quadraticCurveTo(mx + R * 0.06, my - R * 0.25, mx + R * 0.28, my - R * 0.11);
    c.quadraticCurveTo(mx + R * 0.08, my - R * 0.06, mx - R * 0.14, my - R * 0.08);
    c.closePath();
    c.fill();
    c.stroke();
  }
  if (p.glasses === "round") {
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(ex, ey, R * 0.19, 0, 7); c.fillStyle = "rgba(170,160,200,0.25)"; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(ex - R * 0.19, ey - 4); c.lineTo(cx - R * 0.45, ey - 6); c.stroke();
  }
  if (p.sweat) {
    const sx = cx - R * 0.5, sy = cy - R * 0.7;
    const d = new Path2D(); d.moveTo(sx, sy - 30); d.quadraticCurveTo(sx + 22, sy + 6, sx, sy + 14); d.quadraticCurveTo(sx - 22, sy + 6, sx, sy - 30);
    c.fillStyle = "#8ac8f0"; c.fill(d); c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(sx - 5, sy + 2, 4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke(d);
  }
};

/** Alis profil v2 (digambar setelah rambut supaya tidak tertutup poni). */
const alisSamping = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  const e = SIDE_EXPR[p.expr ?? "senang"] ?? p.expr ?? "senang";
  const ex = cx + R * 0.42 + (p.look ?? 0) * 4, ey = cy - R * 0.02;
  let a = 0, lift = 0;
  if (e === "marah") a = 0.38; if (e === "takut" || e === "sedih") a = -0.32;
  if (e === "licik") { a = -0.1; lift = -8; } if (e === "kaget") lift = -16; if (e === "nyengir") lift = -6;
  if (e === "bangga") lift = -8; if (e === "bingung") { a = -0.2; lift = -14; }
  if (p.browR) { a += (p.browR[0] * Math.PI) / 180; lift -= p.browR[1] * R * 0.2; }
  c.save(); c.translate(ex, ey - R * 0.29 + lift); c.rotate(a);
  c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 7; c.beginPath(); c.moveTo(-R * 0.13, 4); c.quadraticCurveTo(0, -12, R * 0.13, -3); c.stroke();
  alisV2(c, R * 0.12, 1);
  c.restore();
};

const drawHeadSide = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  const light = p.light ?? -1;
  const head = new Path2D(); head.ellipse(cx, cy, R * 1.02, R * 0.98, 0, 0, Math.PI * 2);
  const K = kulit(p);
  c.save(); c.clip(head);
  const g = c.createRadialGradient(cx + light * R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.3);
  g.addColorStop(0, K.hi); g.addColorStop(0.7, K.base); g.addColorStop(1, K.lo);
  c.fillStyle = g; c.fillRect(cx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4);
  c.fillStyle = K.cel; c.beginPath(); c.ellipse(cx - light * R * 1.18, cy + R * 0.1, R * 0.55, R * 1.3, light * -0.1, 0, Math.PI * 2); c.fill();
  c.fillStyle = K.dagu; c.beginPath(); c.ellipse(cx, cy + R * 1.05, R * 1.1, R * 0.28, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  drawFaceSide(c, p, cx, cy, R);
  ink(c, head);
  // hidung kecil (tonjolan profil)
  c.save(); c.fillStyle = K.hidung; c.beginPath(); c.ellipse(cx + R * 1.0, cy + R * 0.16, R * 0.1, R * 0.09, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = INK; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.arc(cx + R * 1.0, cy + R * 0.16, R * 0.1, -1.45, 1.45); c.stroke(); c.restore();
  aksWajah(c, p, cx, cy, R, "side");
  if (p.hat !== "hijab") drawHairSide(c, p, cx, cy, R, light);
  telingaSamping(c, p, cx, cy, R);
  if (v2(p)) alisSamping(c, p, cx, cy, R);
  drawHat(c, p, cx, cy, R, light, "side");
  aksKepala(c, p, cx, cy, R, "side", light);
};

const drawRetroSide = (c: CanvasRenderingContext2D, p: RetroParams, mirrorLeft = false) => {
  // Untuk sideL (menghadap kiri), tukar urutan lengan/kaki jauh-dekat & balik pencahayaan agar arah bayangan dunia tetap konsisten!
  const sp: RetroParams = mirrorLeft
    ? {
        ...p,
        armL: p.armR ?? [10, 10],
        armR: p.armL ?? [-6, 6],
        legL: p.legR ?? [-3, 3],
        legR: p.legL ?? [3, -3],
        handL: p.handR,
        handR: p.handL,
      }
    : p;
  const sr = sideRig(sp);
  const { s, hip, th, top, bot } = sr;
  const rawLight = p.light ?? -1;
  const light = (mirrorLeft ? -rawLight : rawLight) as 1 | -1;
  const fr = p.build === "gendut" ? 1.25 : 1.05, bk = p.build === "gendut" ? 0.95 : 0.9;

  c.save();
  if (mirrorLeft) {
    c.translate(600, 0);
    c.scale(-1, 1);
  }
  // kaki (0 = jauh, 1 = dekat)
  [0, 1].forEach((i) => {
    limb2(c, sr.legOrg[i], sr.knee[i], sr.foot[i]);
    const f = sr.foot[i];
    c.save(); c.fillStyle = INK; c.beginPath(); c.ellipse(f[0] + 16, f[1] + 4, 31, 13, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,255,255,0.28)"; c.beginPath(); c.ellipse(f[0] + 24, f[1] - 1, 10, 3.5, 0, 0, Math.PI * 2); c.fill(); c.restore();
  });
  aksKaki(c, p, { mode: "side", lutut: sr.knee, kaki: sr.foot });
  if (p.tongkat) drawTongkat(c, sr.hand[1], typeof p.tongkat === "string" ? p.tongkat : "#8a5a32", -1);
  c.save();
  c.translate(hip[0], hip[1]); c.rotate(th);
  drawArmSide(c, sr, 0, p.gloves, sp.handL); // lengan jauh
  // badan
  const path = sideBodyPath(s, top, bot, fr, bk);
  const H = bot - top, bd = s.bw * 0.56;
  const xr = (t: number) => (bd / 2) * s.prof(t) * fr;
  const geo: GeoBadan = {
    mode: "side", light, cx: 0, y: (t) => top + t * H,
    x: (t, d) => (d > 0 ? fr : -bk) * (bd / 2) * s.prof(Math.max(0, Math.min(1, t))),
    path, pyPants: bot - s.bh * (p.pantsFrac ?? 0.2), leher: [4, top], bahu: [sr.sh, sr.sh], siku: sr.elbowL, tangan: sr.handL,
    lenganKurva: false, tanah: GROUND - hip[1], seed: p.seed ?? 1,
  };
  aksBelakangBadan(c, p, geo);
  paint(c, path, p.shirt, [-bd / 2, top - 16, bd / 2, bot + 8], light, { cel: 0.34 });
  c.save(); c.clip(path);
  kainMotif(c, p, geo);
  if (p.pants) {
    const py = bot - s.bh * (p.pantsFrac ?? 0.2);
    c.save(); const pp = new Path2D(); pp.rect(-bd, py, bd * 2, s.bh); c.clip(pp); paint(c, path, p.pants, [-bd / 2, top - 16, bd / 2, bot + 8], light, { cel: 0.34, rim: false }); c.restore();
    c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(-bd, py); c.lineTo(bd, py); c.stroke();
    if (p.belt) { c.fillStyle = p.belt; c.fillRect(-bd, py - 2, bd * 2, 16); c.fillStyle = "#d8b050"; c.fillRect(xr(0.8) - 26, py - 2, 22, 16); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(xr(0.8) - 26, py - 2, 22, 16); }
  }
  if (p.lapel) {
    const lv = new Path2D();
    lv.moveTo(xr(0.02) - 28, top - 16);
    lv.lineTo(xr(0.38) + 8, top + H * 0.4);
    lv.lineTo(xr(0.02) + 14, top - 16);
    lv.closePath();
    c.fillStyle = p.lapel; c.fill(lv);
    c.strokeStyle = INK; c.lineWidth = 5; c.stroke(lv);
  }
  if (p.tie) {
    const t0 = top + 10, t1 = top + H * 0.62;
    const tp = new Path2D(); tp.moveTo(xr(0.05) - 6, t0); tp.lineTo(xr(0.05) - 28, t0 + 6); tp.lineTo(xr(0.55) - 18, t1 - 8); tp.lineTo(xr(0.58) - 8, t1); tp.closePath();
    c.fillStyle = p.tie; c.fill(tp); c.save(); c.clip(tp); c.strokeStyle = p.tieStripe ?? lite(p.tie, 0.45); c.lineWidth = 6;
    for (let y = t0 - 20; y < t1 + 20; y += 22) { c.beginPath(); c.moveTo(xr(0.05) - 40, y); c.lineTo(xr(0.05) + 10, y + 20); c.stroke(); } c.restore();
    c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = "round"; c.stroke(tp);
  }
  if (p.buttons) for (let i = 0; i < 3; i++) { const t = 0.38 + i * 0.16; c.fillStyle = lite(p.shirt, 0.5); c.beginPath(); c.arc(xr(t) - 9, top + H * t, 6.5, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); }
  if (p.apron) { const ap = new Path2D(); ap.rect(xr(0.7) - 30, top + H * 0.36, 40, bot - top - H * 0.36 + 8); c.fillStyle = p.apron; c.fill(ap); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(ap); }
  // Detail dada asimetris: saku/pena/lencana di sisi kanan tokoh (!mirrorLeft), kartu nama di sisi kiri tokoh (mirrorLeft)
  if (!mirrorLeft && p.pocket) {
    const px = xr(0.32) - 42, py = top + H * 0.3;
    if (p.pen) { c.fillStyle = p.pen; c.fillRect(px + 8, py - 16, 8, 26); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(px + 8, py - 16, 8, 26); }
    c.strokeStyle = dark(p.shirt, 0.38); c.lineWidth = 4; c.strokeRect(px, py, 30, 34);
  }
  if (mirrorLeft && p.nametag) {
    const nx = xr(0.32) - 40, ny = top + H * 0.3;
    c.fillStyle = "#f4ecd8"; c.fillRect(nx, ny, 34, 15); c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(nx, ny, 34, 15);
  }
  if (p.badge) { c.fillStyle = p.badge; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 6 : 14; c.lineTo(xr(0.3) - 30 + Math.cos(a) * rr, top + H * 0.3 + Math.sin(a) * rr); } c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); }
  c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 5; c.lineCap = "round";
  [[-0.1, 0.55], [0.0, 0.7]].forEach(([dx, ty], i) => { const x = dx * bd, y = top + H * ty; c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x, y + 9 + i * 2, x + 16, y - 2); c.stroke(); });
  kondisiKain(c, p, geo);
  c.restore();
  ink(c, path);
  tetesAir(c, p, geo);
  if (p.collar) { c.fillStyle = "#f6f0ea"; c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = "round"; const k = new Path2D(); k.moveTo(8, top + 4); k.lineTo(xr(0.02) - 2, top - 8); k.lineTo(xr(0.02) - 14, top + 30); k.closePath(); c.fill(k); c.stroke(k); }
  aksDepanBadan(c, p, geo);
  // kepala (condong sedikit melawan badan agar tetap menatap ke depan)
  const nk: Pt = [4, top + 8];
  c.save();
  c.translate(nk[0], nk[1]); c.rotate(R_((p.headTilt ?? 0) - (p.pitch ?? 0) * 0.55)); c.translate(-nk[0], -nk[1]);
  c.save(); c.clip(path); c.fillStyle = "rgba(60,30,70,0.28)"; c.beginPath(); c.ellipse(sr.headL[0] - light * 8, sr.headL[1] + s.R * 0.98, s.R * 0.85, s.R * 0.3, 0, 0, 7); c.fill(); c.restore();
  drawHeadSide(c, { ...p, light }, sr.headL[0], sr.headL[1], s.R);
  c.restore();
  bagianLengan(() => {
    drawArmSide(c, sr, 1, p.gloves, sp.handR); // lengan dekat digambar paling depan (boleh menutupi kepala saat diangkat)
    aksLengan(c, p, geo, [1]);
  });
  c.restore();
  c.restore();
};
