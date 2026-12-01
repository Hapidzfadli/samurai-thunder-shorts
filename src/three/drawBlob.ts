/* ================================================================== */
/* drawBlob: gaya tokoh "kartun lembut" (prototipe).                   */
/* Kepala oval/kacang yang tidak bulat sempurna, badan menyatu tanpa    */
/* leher dengan bentuk beragam (gendut, kurus, kekar, pir, anak),       */
/* garis tepi tebal bergaya tangan, tungkai garis tunggal.              */
/* Kanvas 600x1000, kaki menapak di y = 960, pusat x = 300.             */
/* ================================================================== */
export type BlobBuild = "gendut" | "kurus" | "sedang" | "kekar" | "anak" | "pir" | "nenek";
export type BlobExpr = "senang" | "marah" | "kaget" | "licik" | "datar" | "takut" | "meringis" | "sedih";

export type BlobParams = {
  build: BlobBuild;
  skin?: string; // warna kepala
  shirt?: string;
  pants?: string; // pita bawah badan
  pantsFrac?: number; // 0..1 porsi bawah badan berwarna pants
  hair?: "bowl" | "bald" | "ponytail" | "spiky" | "bun" | "side" | "messy" | "long";
  hairColor?: string;
  hat?: "none" | "police" | "beanie" | "tophat" | "bowler" | "headband" | "laurel";
  sash?: string; // selempang diagonal (himation)
  belt?: string; // tali pinggang
  apron?: string; // celemek kulit
  sandals?: boolean; // tali sandal di betis
  hatColor?: string;
  glasses?: "none" | "sun" | "round";
  mustache?: boolean;
  beard?: string;
  buttons?: boolean;
  collar?: boolean;
  tie?: string;
  expr?: BlobExpr;
  mouthOpen?: number;
  shoes?: string;
  seed?: number;
  /** lengan: sudut bahu (derajat, 0 = menggantung, + = ke kanan kanvas) atau [bahu, siku] */
  armL?: number | [number, number];
  armR?: number | [number, number];
  /** kaki: [pinggul, lutut] derajat (0 = lurus ke bawah, + = ke kanan kanvas) */
  legL?: [number, number];
  legR?: [number, number];
  view?: "front" | "side" | "back"; // side = profil menghadap KANAN (flip kartu untuk kiri)
  turn?: number; // -1..1 wajah bergeser (tiga-perempat)
  pitch?: number; // derajat, badan condong ke kanan kanvas (membungkuk)
  headTilt?: number;
  thigh?: number; // panjang paha di kanvas (default setengah kaki)
  shin?: number;
  thighK?: number; // pengali panjang paha (0.15 = duduk menghadap kamera, paha memendek)
  ground?: boolean; // false = tidak ditapakkan ke lantai (melompat)
  bob?: number; // angkat seluruh gambar (px kanvas)
  blink?: boolean;
  sweat?: boolean;
  look?: number; // -1..1 lirikan pupil
  uniform?: boolean; // seragam: kerah runcing, saku dada bertutup, kancing, tanda bahu
  badge?: string; // lencana di dada kiri (warna)
  nametag?: boolean; // papan nama di dada kanan
  cord?: string; // tali bahu (aiguillette)
  pattern?: "hawaii" | "stripes" | "plaid"; // motif baju
  patternColor?: string;
  gloves?: string; // warna sarung tangan
  strap?: string; // tali tas/kamera menyilang
  squash?: number; // -0.3..0.3: + = memampat (mendarat), - = memanjang (melompat/kaget), poros di telapak
  breathe?: number; // -1..1 napas (badan sedikit mengembang)
  blush?: number; // 0..1 pipi merona
  emote?: "none" | "sweat" | "anger" | "sparkle" | "question" | "exclaim" | "heart" | "dizzy";
  emoteT?: number; // 0..1 umur/animasi tanda emosi
  viseme?: "A" | "E" | "O" | "U" | "M"; // bentuk mulut bicara
  hairSway?: number; // derajat ayunan kuncir/sanggul (gerak susulan)
  toon?: boolean; // gaya "Toon Boom": lengan/kaki bervolume, tangan berjari, bayangan cel, sorot, garis tepi tebal-tipis
  boil?: number; // nomor frame untuk garis bergetar halus (line boil) saat toon
  ref?: boolean; // gaya video referensi ("Why Humans Can't Pick Random Numbers"): garis hitam tebal, mata/mulut sederhana, tangan hitam padat
  _inToon?: boolean;
};

let INK = "#3a2518";
let REF = false;
let SHADE_RGB = "40,20,10";
/** saklar global gaya referensi: semua tokoh memakainya tanpa mengubah param */
export const refMode = { on: false };
const useRef = (p: BlobParams) => p.ref ?? refMode.on;
const setStyle = (p: BlobParams) => { REF = useRef(p); INK = REF ? "#150f0d" : "#3a2518"; SHADE_RGB = REF ? "70,58,110" : "40,20,10"; };

type Shape = { headW: number; headH: number; bulge: number; bodyW: number; bodyH: number; prof: (t: number) => number; leg: number; arm: number; n: number };
export const SHAPES: Record<BlobBuild, Shape> = {
  // badan lebar seperti tong, kaki pendek
  gendut: { headW: 240, headH: 210, bulge: 0.14, bodyW: 330, bodyH: 330, prof: (t) => 0.86 + 0.14 * Math.sin(Math.PI * t), leg: 150, arm: 190, n: 3.2 },
  // badan sempit tinggi, kaki panjang, kepala lonjong
  kurus: { headW: 180, headH: 240, bulge: 0.06, bodyW: 140, bodyH: 300, prof: (t) => 0.92 + 0.08 * t, leg: 300, arm: 230, n: 4 },
  // standar: telur
  sedang: { headW: 234, headH: 216, bulge: 0.12, bodyW: 205, bodyH: 270, prof: (t) => 0.8 + 0.2 * t, leg: 230, arm: 200, n: 3 },
  // bahu lebar menyempit ke bawah
  kekar: { headW: 222, headH: 210, bulge: 0.1, bodyW: 290, bodyH: 320, prof: (t) => 1 - 0.28 * t * t, leg: 230, arm: 230, n: 3.6 },
  // anak: kepala besar badan kecil
  anak: { headW: 258, headH: 240, bulge: 0.12, bodyW: 150, bodyH: 175, prof: (t) => 0.82 + 0.18 * t, leg: 165, arm: 140, n: 3 },
  // pir: atas sempit, bawah gemuk
  pir: { headW: 228, headH: 206, bulge: 0.14, bodyW: 270, bodyH: 290, prof: (t) => 0.55 + 0.45 * Math.pow(t, 1.2), leg: 200, arm: 190, n: 2.6 },
  // nenek: pendek, gaun lonceng
  nenek: { headW: 216, headH: 202, bulge: 0.16, bodyW: 230, bodyH: 260, prof: (t) => 0.62 + 0.38 * t, leg: 140, arm: 170, n: 2.4 },
};

function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** jalur halus melewati titik-titik (tertutup) dengan getaran gaya tangan */
function smoothPath(pts: [number, number][], wob: number, seed: number): Path2D {
  const r = rng(seed);
  const q = pts.map(([x, y]) => [x + (r() - 0.5) * wob, y + (r() - 0.5) * wob] as [number, number]);
  const p = new Path2D();
  const n = q.length;
  const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(q[n - 1], q[0]);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const a = q[i];
    const b = q[(i + 1) % n];
    const m = mid(a, b);
    p.quadraticCurveTo(a[0], a[1], m[0], m[1]);
  }
  p.closePath();
  return p;
}

/** garis tepi dengan tebal tidak seragam (dua lapis) */
function inkStroke(c: CanvasRenderingContext2D, p: Path2D, w = 7) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  if (REF) {
    // gaya referensi: pita gelap di dalam tepi + garis dalam terang + garis tepi sangat tebal + bayangan jatuh lembut
    c.save();
    c.clip(p);
    c.strokeStyle = "rgba(40,22,30,0.16)"; c.lineWidth = w * 6.5; c.stroke(p);
    c.strokeStyle = "rgba(255,238,215,0.42)"; c.lineWidth = w * 2.3 + 8; c.stroke(p);
    c.restore();
    c.strokeStyle = "rgba(255,250,240,0.55)"; c.lineWidth = w * 2.3 + 6; c.stroke(p);
    c.shadowColor = "rgba(20,10,30,0.32)"; c.shadowBlur = 9; c.shadowOffsetX = 4; c.shadowOffsetY = 6;
    c.strokeStyle = INK; c.lineWidth = w * 2.3; c.stroke(p);
    c.restore();
    return;
  }
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.stroke(p);
  c.globalAlpha = 0.35;
  c.lineWidth = w + 3;
  c.setLineDash([60, 40, 25, 50]);
  c.stroke(p);
  c.restore();
}

/** bayangan lembut kanan + sorot kiri di dalam bentuk */
function shade(c: CanvasRenderingContext2D, p: Path2D, x0: number, x1: number, y0: number, y1: number, k = 0.24) {
  c.save();
  c.clip(p);
  if (REF) {
    // gradasi diagonal: terang kiri-atas, gelap kanan-bawah + kilap lembut
    const d = c.createLinearGradient(x0, y0, x1, y1);
    d.addColorStop(0, "rgba(255,250,235,0.30)");
    d.addColorStop(0.4, "rgba(255,255,255,0)");
    d.addColorStop(0.62, `rgba(${SHADE_RGB},0)`);
    d.addColorStop(1, `rgba(${SHADE_RGB},${Math.min(0.6, k * 2.1)})`);
    c.fillStyle = d;
    c.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
    const gx = x0 + (x1 - x0) * 0.3, gy = y0 + (y1 - y0) * 0.22;
    const gl = c.createRadialGradient(gx, gy, 0, gx, gy, (x1 - x0) * 0.32);
    gl.addColorStop(0, "rgba(255,255,255,0.22)"); gl.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gl; c.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
    c.restore();
    return;
  }
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, "rgba(255,255,255,0.22)");
  g.addColorStop(0.35, "rgba(255,255,255,0)");
  g.addColorStop(0.6, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(${SHADE_RGB},${k * (REF ? 1.5 : 1)})`);
  c.fillStyle = g;
  c.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
  const v = c.createLinearGradient(0, y0, 0, y1);
  v.addColorStop(0.75, `rgba(${SHADE_RGB},0)`);
  v.addColorStop(1, `rgba(${SHADE_RGB},${k * 0.7})`);
  c.fillStyle = v;
  c.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
  c.restore();
}

function limb(c: CanvasRenderingContext2D, x: number, y: number, len: number, ang: number, bend: number, w = 9) {
  const a = (ang * Math.PI) / 180;
  const ex = x + Math.sin(a) * len;
  const ey = y + Math.cos(a) * len;
  const mx = (x + ex) / 2 + Math.cos(a) * bend;
  const my = (y + ey) / 2 - Math.sin(a) * bend;
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(mx, my, ex, ey);
  c.stroke();
  c.restore();
  return [ex, ey] as [number, number];
}

export function blobHead(c: CanvasRenderingContext2D, p: BlobParams, cx: number, cy: number, sh = shapeOf(p)) {
  setStyle(p);
  const W = sh.headW / 2;
  const H = sh.headH / 2;
  const seed = p.seed ?? 1;
  // superelips dengan bagian bawah lebih lebar (bentuk kacang)
  const pts: [number, number][] = [];
  const N = 36;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const e = 2.35;
    const x = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / e) * W;
    const y = Math.sign(st) * Math.pow(Math.abs(st), 2 / e) * H;
    const bul = 1 + sh.bulge * (y / H);
    pts.push([cx + x * bul, cy + y]);
  }
  const head = smoothPath(pts, 3, seed * 7);
  if (p.hair === "long") {
    const lh = smoothPath([[cx - W * 1.12, cy - H * 0.5], [cx - W * 0.6, cy - H * 1.05], [cx + W * 0.6, cy - H * 1.05], [cx + W * 1.12, cy - H * 0.5], [cx + W * 1.2, cy + H * 1.25], [cx + W * 0.7, cy + H * 1.4], [cx - W * 0.7, cy + H * 1.4], [cx - W * 1.2, cy + H * 1.25]], 3, seed * 5);
    c.fillStyle = p.hairColor ?? "#6b3f1f";
    c.fill(lh);
    shade(c, lh, cx - W * 1.2, cx + W * 1.2, cy - H, cy + H * 1.4, 0.3);
    inkStroke(c, lh, 6);
  }
  c.fillStyle = p.skin ?? "#f7f4ee";
  c.fill(head);
  shade(c, head, cx - W, cx + W * 1.15, cy - H, cy + H, 0.16);
  if (REF) {
    c.save(); c.clip(head); c.fillStyle = "rgba(110,92,160,0.20)";
    c.beginPath(); c.rect(cx - W * 1.5, cy - H * 1.5, W * 3, H * 3); c.ellipse(cx - 20, cy - 16, W * 1.02, H * 1.0, 0, 0, Math.PI * 2); c.fill("evenodd"); c.restore();
  }

  // rambut
  const hc = p.hairColor ?? "#6b3f1f";
  const hair = p.hair ?? "bowl";
  if (REF && hair !== "bald" && hair !== "long") {
    // gaya referensi: rambut = massa tebal membungkus atas & belakang kepala (muka putih tampak "menyembul" di depan)
    c.save();
    c.clip(head);
    const back = new Path2D();
    // massa rambut menutup sepertiga atas kepala, turun di kedua sisi (kanan lebih panjang)
    back.moveTo(cx - W * 1.2, cy + H * 0.02);
    back.quadraticCurveTo(cx - W * 1.15, cy - H * 1.3, cx + W * 0.05, cy - H * 1.32);
    back.quadraticCurveTo(cx + W * 1.4, cy - H * 1.2, cx + W * 1.3, cy + H * 0.45);
    back.quadraticCurveTo(cx + W * 0.98, cy + H * 0.3, cx + W * 0.62, cy - H * 0.34 + (hair === "side" ? 0.05 * H : 0));
    back.quadraticCurveTo(cx - W * 0.15, cy - H * 0.52, cx - W * 0.82, cy - H * 0.36);
    back.quadraticCurveTo(cx - W * 0.98, cy - H * 0.25, cx - W * 1.2, cy - H * 0.02);
    // bayangan rambut jatuh ke wajah
    c.save(); c.translate(7, 14); c.filter = "blur(5px)"; c.fillStyle = "rgba(70,55,110,0.38)"; c.fill(back); c.restore();
    c.fillStyle = hc; c.fill(back);
    const hg = c.createLinearGradient(cx - W, cy - H * 1.2, cx + W * 1.2, cy + H * 0.5);
    hg.addColorStop(0, "rgba(255,255,255,0.10)"); hg.addColorStop(0.55, "rgba(0,0,0,0)"); hg.addColorStop(1, "rgba(0,0,0,0.30)");
    c.fillStyle = hg; c.fill(back);
    c.strokeStyle = INK; c.lineWidth = 13; c.stroke(back);
    // kilap rambut: beberapa goresan lembut searah helai + belahan kecil
    c.lineCap = "round";
    c.strokeStyle = "rgba(255,228,190,0.40)"; c.lineWidth = 8;
    c.beginPath(); c.moveTo(cx - W * 0.85, cy - H * 0.55); c.quadraticCurveTo(cx - W * 0.5, cy - H * 0.98, cx - W * 0.05, cy - H * 1.06); c.stroke();
    c.strokeStyle = "rgba(255,228,190,0.25)"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(cx + W * 0.2, cy - H * 1.02); c.quadraticCurveTo(cx + W * 0.7, cy - H * 0.95, cx + W * 0.95, cy - H * 0.55); c.stroke();
    c.beginPath(); c.moveTo(cx - W * 0.6, cy - H * 0.42); c.quadraticCurveTo(cx - W * 0.3, cy - H * 0.7, cx + W * 0.1, cy - H * 0.78); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - W * 0.08, cy - H * 1.2); c.lineTo(cx - W * 0.02, cy - H * 0.78); c.stroke();
    c.restore();
    c.save();
    c.translate(cx, cy - H + 4); c.rotate(((p.hairSway ?? 0) * Math.PI) / 180); c.translate(-cx, -(cy - H + 4));
    if (hair === "ponytail" || hair === "spiky") {
      const tuft = new Path2D();
      tuft.moveTo(cx - 14, cy - H + 6); tuft.quadraticCurveTo(cx - 30, cy - H - 60, cx + 6, cy - H - 70); tuft.quadraticCurveTo(cx + 18, cy - H - 30, cx + 16, cy - H + 6); tuft.closePath();
      c.fillStyle = hc; c.fill(tuft); inkStroke(c, tuft, 5);
    }
    if (hair === "bun") {
      const bun = new Path2D(); bun.ellipse(cx + W * 0.1, cy - H - 26, 40, 32, 0, 0, Math.PI * 2);
      c.fillStyle = hc; c.fill(bun); inkStroke(c, bun, 5);
    }
    c.restore();
  } else if (hair !== "bald") {
    c.save();
    c.clip(head);
    c.fillStyle = hc;
    const r = rng(seed * 3);
    c.beginPath();
    c.moveTo(cx - W * 1.3, cy - H * 1.3);
    c.lineTo(cx + W * 1.3, cy - H * 1.3);
    const edge = hair === "side" ? -0.15 : hair === "messy" || hair === "spiky" ? -0.32 : -0.38;
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const xx = cx + W * 1.3 - (i / steps) * W * 2.6;
      const tilt = hair === "side" ? (i / steps) * 0.35 * H : 0;
      const jag = hair === "messy" || hair === "spiky" ? (i % 2 ? 0.12 : -0.05) * H : (r() - 0.5) * 6;
      c.lineTo(xx, cy + edge * H + tilt + jag);
    }
    c.closePath();
    c.fill();
    if (p.view === "back") c.fillRect(cx - W * 1.4, cy - H * 1.4, W * 2.8, H * 2.0);
    if (p.view === "side") {
      c.beginPath();
      c.ellipse(cx - W * 0.62, cy - H * 0.3, W * 0.72, H * 0.95, -0.25, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    // garis tepi rambut
    c.save();
    c.clip(head);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.globalAlpha = 0.6;
    c.beginPath();
    c.moveTo(cx - W * 1.1, cy + (hair === "side" ? -0.15 : -0.38) * H);
    c.lineTo(cx + W * 1.1, cy + (hair === "side" ? 0.2 : -0.38) * H);
    c.restore();
    c.save();
    c.translate(cx, cy - H + 4);
    c.rotate(((p.hairSway ?? 0) * Math.PI) / 180);
    c.translate(-cx, -(cy - H + 4));
    if (hair === "ponytail" || hair === "spiky") {
      const tuft = new Path2D();
      tuft.moveTo(cx - 14, cy - H + 6);
      tuft.quadraticCurveTo(cx - 30, cy - H - 60, cx + 6, cy - H - 70);
      tuft.quadraticCurveTo(cx + 18, cy - H - 30, cx + 16, cy - H + 6);
      tuft.closePath();
      c.fillStyle = hc;
      c.fill(tuft);
      inkStroke(c, tuft, 5);
    }
    if (hair === "bun") {
      const bun = new Path2D();
      bun.ellipse(cx, cy - H - 22, 34, 28, 0, 0, Math.PI * 2);
      c.fillStyle = hc;
      c.fill(bun);
      inkStroke(c, bun, 5);
    }
    c.restore();
  }
  inkStroke(c, head, 7);

  // wajah (digeser/dipersempit untuk profil & tiga-perempat; tak terlihat dari belakang)
  const view = p.view ?? "front";
  c.save();
  if (view === "back") c.globalAlpha = 0;
  const fsh = view === "side" ? W * 0.16 : (p.turn ?? 0) * W * 0.32;
  const fsc = view === "side" ? 0.9 : 1 - Math.abs(p.turn ?? 0) * 0.3;
  const SIDES = view === "side" ? [1] : [-1, 1]; // profil: hanya mata/alis sisi dekat
  c.translate(cx + fsh, 0);
  c.scale(fsc, 1);
  c.translate(-cx, 0);
  // fitur wajah diperbesar (lebih ekspresif, seperti referensi)
  const FK = 1.25;
  c.translate(cx, cy + H * 0.2);
  c.scale(FK, FK);
  c.translate(-cx, -(cy + H * 0.2));
  const ex = p.expr ?? "datar";
  const eyeY = cy + H * 0.17;
  const sp = W * 0.36;
  c.save();
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineCap = "round";
  const skin = p.skin ?? "#f7f4ee";
  const RED = "#6a1418";
  const TONGUE = "#e8707a";
  const LIDS: Record<string, number> = { datar: 0.3, licik: 0.55, marah: 0.42, meringis: 0.35, sedih: 0.45, takut: 0, kaget: 0, senang: 0 };
  const lid = p.blink ? 1.05 : LIDS[ex] ?? 0.3;
  const wide = ex === "kaget" || ex === "takut";
  const eyeW = wide ? 19 : 17;
  const eyeH = wide ? 22 : 15;
  const pupR = ex === "takut" ? 4.5 : ex === "kaget" ? 6 : 7.5;
  const look = (p.look ?? 0) * 6 + (ex === "licik" ? 5 : 0);
  // --- mata almond + kelopak (kelopak menentukan ekspresi) ---
  if (REF && p.glasses !== "sun") {
    // mata gaya referensi: bulatan hitam kecil; kaget/takut = lingkaran putih berpupil kecil; kedip = garis
    for (const s of SIDES) {
      const x = cx + s * sp * 0.98;
      if (p.blink) { c.lineWidth = 5; c.beginPath(); c.moveTo(x - 11, eyeY + 2); c.lineTo(x + 11, eyeY + 2); c.stroke(); continue; }
      if (wide) {
        const e = new Path2D(); e.ellipse(x, eyeY, 19, 22, 0, 0, Math.PI * 2);
        c.fillStyle = "#fff"; c.fill(e); c.lineWidth = 4; c.stroke(e);
        c.fillStyle = INK; c.beginPath(); c.arc(x + look * 0.4, eyeY + 1, ex === "takut" ? 4 : 6, 0, Math.PI * 2); c.fill();
      } else {
        c.fillStyle = INK; c.beginPath(); c.ellipse(x + look * 0.5, eyeY + 4, ex === "senang" ? 10 : 13, ex === "marah" || ex === "licik" ? 5 : ex === "datar" ? 5.5 : 10, 0, 0, Math.PI * 2); c.fill();
      }
    }
  } else if (p.glasses !== "sun") {
    for (const s of SIDES) {
      const x = cx + s * sp;
      if (ex === "senang" && !p.blink) {
        c.lineWidth = 7;
        c.beginPath();
        c.arc(x, eyeY + 9, 15, Math.PI * 1.12, Math.PI * 1.88);
        c.stroke();
        continue;
      }
      const e = new Path2D();
      e.ellipse(x, eyeY, eyeW, eyeH, 0, 0, Math.PI * 2);
      c.fillStyle = "#fff";
      c.fill(e);
      c.save();
      c.clip(e);
      c.fillStyle = INK;
      c.beginPath();
      c.arc(x + look, eyeY + 2, pupR, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(x + look + 2.5, eyeY - 1.5, pupR * 0.35, 0, Math.PI * 2);
      c.fill();
      if (lid > 0) {
        const tilt = ex === "marah" || ex === "meringis" ? -s * 7 : ex === "sedih" ? s * 7 : 0;
        const ly = eyeY - eyeH + 2 * eyeH * Math.min(1, lid);
        c.fillStyle = skin;
        c.beginPath();
        c.moveTo(x - eyeW - 3, ly - tilt);
        c.lineTo(x + eyeW + 3, ly + tilt);
        c.lineTo(x + eyeW + 3, eyeY - eyeH - 6);
        c.lineTo(x - eyeW - 3, eyeY - eyeH - 6);
        c.closePath();
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(x - eyeW - 3, ly - tilt);
        c.lineTo(x + eyeW + 3, ly + tilt);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 3.5;
      c.stroke(e);
      c.lineWidth = 6;
      c.beginPath();
      c.ellipse(x, eyeY, eyeW + 1, eyeH + 1, 0, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
    }
  } else {
    // kacamata aviator: lensa tetes, gradien senja, pantulan bergaris, bingkai emas
    for (const s of SIDES) {
      const x = cx + s * sp;
      const lens = new Path2D();
      lens.moveTo(x - s * 30, eyeY - 14);
      lens.quadraticCurveTo(x, eyeY - 22, x + s * 32, eyeY - 12);
      lens.quadraticCurveTo(x + s * 32, eyeY + 20, x + s * 4, eyeY + 22);
      lens.quadraticCurveTo(x - s * 28, eyeY + 18, x - s * 30, eyeY - 14);
      lens.closePath();
      const g = c.createLinearGradient(0, eyeY - 20, 0, eyeY + 22);
      g.addColorStop(0, "#1d3b6a");
      g.addColorStop(0.5, "#5a8ac8");
      g.addColorStop(0.62, "#e08a3a");
      g.addColorStop(1, "#f4d27a");
      c.fillStyle = g;
      c.fill(lens);
      c.save();
      c.clip(lens);
      c.strokeStyle = "rgba(255,255,255,0.75)";
      c.lineWidth = 5;
      for (const d of [-14, 0, 12]) {
        c.beginPath();
        c.moveTo(x - 30, eyeY + d + 18);
        c.lineTo(x + 30, eyeY + d - 18);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = "#c8962a";
      c.lineWidth = 5;
      c.stroke(lens);
    }
    c.strokeStyle = "#c8962a";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(cx - sp + 30, eyeY - 12);
    c.quadraticCurveTo(cx, eyeY - 20, cx + sp - 30, eyeY - 12);
    c.stroke();
  }
  // --- alis tebal, melengkung, bisa asimetris ---
  if (REF) {
    for (const s of SIDES) {
      const x = cx + s * sp * 0.98;
      let a = 0, dy = 0;
      if (ex === "marah" || ex === "meringis") { a = s * 0.5; dy = 6; }
      else if (ex === "takut" || ex === "sedih") { a = -s * 0.42; dy = -6; }
      else if (ex === "kaget") { dy = -16; }
      else if (ex === "licik") { a = s > 0 ? -0.35 : 0.1; dy = s > 0 ? -14 : 2; }
      else if (ex === "senang") { dy = -10; }
      if (p.glasses === "sun") dy -= 10;
      c.save(); c.translate(x, eyeY - eyeH - 14 + dy); c.rotate(a);
      c.strokeStyle = INK; c.lineWidth = 6.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(-18, 3); c.quadraticCurveTo(0, -1, 18, 3); c.stroke();
      c.restore();
    }
  }
  if (!REF) for (const s of SIDES) {
    const x = cx + s * sp;
    let a = 0;
    let dy = 0;
    let curve = -6;
    if (ex === "marah" || ex === "meringis") { a = s * 0.42; dy = 8; curve = -1; }
    else if (ex === "takut" || ex === "sedih") { a = -s * 0.38; dy = -4; curve = -3; }
    else if (ex === "kaget") { dy = -14; curve = -12; }
    else if (ex === "licik") { a = s > 0 ? -0.32 : 0.12; dy = s > 0 ? -12 : 4; }
    else if (ex === "senang") { dy = -8; curve = -9; }
    if (p.glasses === "sun") dy -= 10;
    c.save();
    c.translate(x, eyeY - eyeH - 17 + dy);
    c.rotate(a);
    c.fillStyle = p.hat === "police" || p.hair === "bald" ? "#3a2a22" : p.hairColor ?? INK;
    c.beginPath();
    c.moveTo(-19, 4);
    c.quadraticCurveTo(0, curve - 7, 19, 4);
    c.quadraticCurveTo(0, curve + 2, -19, 4);
    c.closePath();
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.stroke();
    c.restore();
  }
  if (p.glasses === "round") {
    c.lineWidth = REF ? 6 : 4;
    c.strokeStyle = INK;
    for (const s of SIDES) {
      c.beginPath();
      c.arc(cx + s * sp, eyeY, 25, 0, Math.PI * 2);
      if (REF) { c.fillStyle = "rgba(120,110,130,0.18)"; c.fill(); }
      c.stroke();
    }
    if (REF && SIDES.length === 2) { c.beginPath(); c.moveTo(cx - sp + 25, eyeY - 3); c.quadraticCurveTo(cx, eyeY - 10, cx + sp - 25, eyeY - 3); c.stroke(); }
  }
  if ((p.blush ?? 0) > 0 && p.glasses !== "sun") {
    c.save();
    c.globalAlpha = Math.min(1, p.blush ?? 0) * 0.55;
    c.fillStyle = "#f08a8a";
    for (const s of SIDES) {
      c.beginPath();
      c.ellipse(cx + s * sp * 1.08, eyeY + 30, 17, 10, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  // --- mulut: bibir, rongga merah, gigi atas, lidah ---
  const my = cy + H * 0.53;
  const mo = p.mouthOpen ?? 0;
  const mouthIn = (path: Path2D, teethY: number, tongueY: number, w: number) => {
    c.fillStyle = RED;
    c.fill(path);
    c.save();
    c.clip(path);
    c.fillStyle = "#fff";
    c.fillRect(cx - w, teethY - 30, w * 2, 30 + 0);
    c.fillStyle = TONGUE;
    c.beginPath();
    c.ellipse(cx + 4, tongueY, w * 0.6, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.stroke(path);
  };
  c.strokeStyle = INK;
  c.lineCap = "round";
  if (REF) {
    // mulut gaya referensi: garis melengkung sederhana; terbuka = hitam dengan deretan gigi putih di atas
    const open = p.viseme ? ({ A: 1, E: 0.6, O: 0.9, U: 0.5, M: 0 } as Record<string, number>)[p.viseme] ?? 0 : mo;
    const mw = p.viseme === "U" ? 10 : p.viseme === "O" ? 15 : p.viseme === "E" ? 30 : 26;
    if (open < 0.2) {
      c.lineWidth = 5.5; c.beginPath();
      if (ex === "senang") { c.moveTo(cx - 24, my); c.quadraticCurveTo(cx, my + 22, cx + 24, my); }
      else if (ex === "licik") { c.moveTo(cx - 20, my + 4); c.quadraticCurveTo(cx + 4, my + 18, cx + 26, my - 6); }
      else if (ex === "marah" || ex === "sedih" || ex === "takut") { c.moveTo(cx - 20, my + 10); c.quadraticCurveTo(cx, my - 6, cx + 20, my + 10); }
      else if (ex === "meringis") { c.moveTo(cx - 22, my + 4); c.lineTo(cx + 22, my + 4); }
      else { c.moveTo(cx - 18, my + 4); c.quadraticCurveTo(cx, my + 7, cx + 18, my + 3); }
      c.stroke();
    } else {
      const h = 8 + 20 * Math.min(1, open);
      const m = new Path2D();
      if (p.viseme === "O" || p.viseme === "U") m.ellipse(cx, my + 6, mw, h * 0.85, 0, 0, Math.PI * 2);
      else { m.moveTo(cx - mw, my); m.quadraticCurveTo(cx, my + h * 2.1, cx + mw, my); m.quadraticCurveTo(cx, my - 5, cx - mw, my); }
      c.fillStyle = "#1a0f0d"; c.fill(m);
      c.save(); c.clip(m); c.fillStyle = "#fff"; c.fillRect(cx - mw, my - 6, mw * 2, 11); c.restore();
      c.lineWidth = 4.5; c.stroke(m);
    }
  } else if (p.viseme) {
    // bentuk mulut bicara (fonem): A lebar terbuka, E lebar pipih, O bulat, U mengerucut, M tertutup
    const v = p.viseme;
    const dims: Record<string, [number, number]> = { A: [26, 24], E: [30, 12], O: [16, 20], U: [10, 11], M: [22, 0] };
    const [w, h] = dims[v];
    if (v === "M") {
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(cx - w, my + 2);
      c.quadraticCurveTo(cx, my + 8, cx + w, my + 2);
      c.stroke();
    } else {
      const m = new Path2D();
      if (v === "E") m.roundRect(cx - w, my - h / 2 + 4, w * 2, h, 7);
      else m.ellipse(cx, my + 4, w, h, 0, 0, Math.PI * 2);
      mouthIn(m, my + 4 - h + (v === "E" ? 6 : 9), my + 4 + h * 0.7, w);
    }
  } else if (ex === "meringis") {
    const mw = W * 0.6;
    const m = new Path2D();
    m.roundRect(cx - mw / 2, my - 18, mw, 36, 14);
    c.fillStyle = "#fff";
    c.fill(m);
    c.lineWidth = 3;
    for (let i = 1; i < 7; i++) {
      c.beginPath();
      c.moveTo(cx - mw / 2 + (i * mw) / 7, my - 18);
      c.lineTo(cx - mw / 2 + (i * mw) / 7, my + 18);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(cx - mw / 2, my);
    c.lineTo(cx + mw / 2, my);
    c.stroke();
    c.lineWidth = 5;
    c.stroke(m);
  } else if (ex === "kaget" || mo > 0.3) {
    const k = ex === "kaget" ? Math.max(mo, 0.7) : mo;
    const w = 16 + 10 * k;
    const h = 14 + 16 * k;
    const m = new Path2D();
    m.ellipse(cx, my + 4, w, h, 0, 0, Math.PI * 2);
    mouthIn(m, my + 4 - h + 9, my + 4 + h * 0.7, w);
  } else if (ex === "senang") {
    const m = new Path2D();
    m.moveTo(cx - 36, my - 10);
    m.quadraticCurveTo(cx, my - 4, cx + 36, my - 10);
    m.quadraticCurveTo(cx + 30, my + 40, cx, my + 40);
    m.quadraticCurveTo(cx - 30, my + 40, cx - 36, my - 10);
    m.closePath();
    mouthIn(m, my + 2, my + 32, 36);
  } else if (ex === "licik") {
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(cx - 24, my + 6);
    c.quadraticCurveTo(cx + 6, my + 16, cx + 28, my - 8);
    c.stroke();
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(cx + 26, my - 14);
    c.lineTo(cx + 32, my - 4);
    c.stroke();
  } else if (ex === "marah") {
    const m = new Path2D();
    m.moveTo(cx - 26, my + 12);
    m.quadraticCurveTo(cx, my - 10, cx + 26, my + 12);
    m.quadraticCurveTo(cx, my + 4, cx - 26, my + 12);
    m.closePath();
    mouthIn(m, my - 2, my + 14, 26);
  } else if (ex === "sedih" || ex === "takut") {
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(cx - 22, my + 12);
    c.quadraticCurveTo(cx - 6, my - 6, cx + 8, my + 4);
    c.quadraticCurveTo(cx + 16, my + 10, cx + 22, my + 6);
    c.stroke();
  } else {
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(cx - 16, my + 2);
    c.quadraticCurveTo(cx, my + 6, cx + 16, my);
    c.stroke();
  }
  if (ex === "takut") {
    c.fillStyle = "#7fc8f0";
    c.beginPath();
    c.moveTo(cx + W * 0.85, cy - H * 0.35);
    c.quadraticCurveTo(cx + W * 0.95, cy - H * 0.1, cx + W * 0.85, cy - H * 0.05);
    c.quadraticCurveTo(cx + W * 0.75, cy - H * 0.1, cx + W * 0.85, cy - H * 0.35);
    c.fill();
    c.lineWidth = 3;
    c.stroke();
  }
  if (p.mustache) {
    // kumis lebat bergelombang + sorot
    const mc = p.hat === "police" ? "#3a2a22" : p.hairColor ?? INK;
    const mu = new Path2D();
    mu.moveTo(cx, my + 3 - 26);
    mu.bezierCurveTo(cx - 22, my + 3 - 34, cx - 50, my + 3 - 26, cx - 54, my + 3 - 4);
    mu.quadraticCurveTo(cx - 44, my + 3 - 10, cx - 36, my + 3 - 8);
    mu.quadraticCurveTo(cx - 26, my + 3 - 14, cx - 16, my + 3 - 10);
    mu.quadraticCurveTo(cx - 6, my + 3 - 14, cx, my + 3 - 12);
    mu.quadraticCurveTo(cx + 6, my + 3 - 14, cx + 16, my + 3 - 10);
    mu.quadraticCurveTo(cx + 26, my + 3 - 14, cx + 36, my + 3 - 8);
    mu.quadraticCurveTo(cx + 44, my + 3 - 10, cx + 54, my + 3 - 4);
    mu.bezierCurveTo(cx + 50, my + 3 - 26, cx + 22, my + 3 - 34, cx, my + 3 - 26);
    mu.closePath();
    c.fillStyle = mc;
    c.fill(mu);
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke(mu);
    c.strokeStyle = "rgba(255,255,255,0.35)";
    c.lineWidth = 3;
    for (const d of [-30, -14, 14, 30]) {
      c.beginPath();
      c.moveTo(cx + d, my + 3 - 24);
      c.lineTo(cx + d * 1.15, my + 3 - 14);
      c.stroke();
    }
  }
  c.restore();
  if (p.sweat) {
    c.fillStyle = "#7fc8f0";
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(cx - W * 0.85, cy - H * 0.4);
    c.quadraticCurveTo(cx - W * 0.95, cy - H * 0.12, cx - W * 0.85, cy - H * 0.08);
    c.quadraticCurveTo(cx - W * 0.75, cy - H * 0.12, cx - W * 0.85, cy - H * 0.4);
    c.fill();
    c.stroke();
  }
  c.restore();
  if (view === "side") {
    // telinga
    const ear = new Path2D();
    ear.ellipse(cx - W * 0.2, cy + H * 0.32, 9, 13, 0, 0, Math.PI * 2);
    c.fillStyle = p.skin ?? "#f7f4ee";
    c.fill(ear);
    inkStroke(c, ear, 4);
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx - W * 0.2 + 2, cy + H * 0.32, 5, Math.PI * 0.6, Math.PI * 1.5);
    c.stroke();
  }

  if (p.beard && view !== "back") {
    // janggut pendek di dagu, tidak menutup mulut
    c.save();
    c.clip(head);
    const by = cy + H * 0.48 + 24;
    const bd = new Path2D();
    bd.moveTo(cx - W * 1.2, cy + H * 0.62);
    bd.quadraticCurveTo(cx - W * 0.55, by - 2, cx, by);
    bd.quadraticCurveTo(cx + W * 0.55, by - 2, cx + W * 1.2, cy + H * 0.62);
    bd.lineTo(cx + W * 1.2, cy + H * 1.3);
    bd.lineTo(cx - W * 1.2, cy + H * 1.3);
    bd.closePath();
    c.fillStyle = p.beard;
    c.fill(bd);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.globalAlpha = 0.6;
    c.stroke(bd);
    c.restore();
    inkStroke(c, head, 7);
  }
  // topi
  const hat = p.hat ?? "none";
  if (hat === "laurel") {
    const ly = cy - H * 0.55;
    c.save();
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 0.9;
        const x = cx + s * W * (0.15 + Math.sin(a + 0.25) * 0.95);
        const y = ly + Math.cos(a) * -10 + i * 9;
        c.save();
        c.translate(x, y);
        c.rotate(s * (0.9 + i * 0.12));
        c.beginPath();
        c.ellipse(0, 0, 9, 20, 0, 0, Math.PI * 2);
        c.fillStyle = i % 2 ? "#e0b040" : "#c8962a";
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.stroke();
        c.restore();
      }
    }
    c.restore();
  }
  const hcol = p.hatColor ?? "#2a2e3a";
  if (hat === "police") {
    const crown = smoothPath([[cx - W * 0.95, cy - H * 0.55], [cx - W * 1.05, cy - H * 1.15], [cx, cy - H * 1.3], [cx + W * 1.05, cy - H * 1.15], [cx + W * 0.95, cy - H * 0.55]], 2, seed);
    c.fillStyle = hcol;
    c.fill(crown);
    shade(c, crown, cx - W, cx + W, cy - H * 1.3, cy - H * 0.5);
    inkStroke(c, crown, 6);
    c.fillStyle = "#e0b040";
    c.fillRect(cx - W * 0.95, cy - H * 0.66, W * 1.9, 9);
    const visor = new Path2D();
    visor.ellipse(cx, cy - H * 0.5, W * 0.95, 16, 0, 0, Math.PI);
    c.fillStyle = "#14161c";
    c.fill(visor);
    inkStroke(c, visor, 5);
    c.fillStyle = "#e0b040";
    c.beginPath();
    c.arc(cx, cy - H * 0.92, 13, 0, Math.PI * 2);
    c.fill();
  } else if (hat === "beanie") {
    const b = smoothPath([[cx - W * 1.02, cy - H * 0.3], [cx - W * 0.95, cy - H * 0.95], [cx, cy - H * 1.15], [cx + W * 0.95, cy - H * 0.95], [cx + W * 1.02, cy - H * 0.3]], 2, seed);
    c.fillStyle = hcol;
    c.fill(b);
    c.save();
    c.clip(b);
    c.strokeStyle = "rgba(0,0,0,0.18)";
    c.lineWidth = 4;
    for (let x = cx - W; x < cx + W; x += 16) {
      c.beginPath();
      c.moveTo(x, cy - H * 1.2);
      c.lineTo(x, cy - H * 0.3);
      c.stroke();
    }
    c.restore();
    shade(c, b, cx - W, cx + W, cy - H * 1.2, cy - H * 0.3);
    inkStroke(c, b, 6);
  } else if (hat === "tophat") {
    const t = smoothPath([[cx - W * 0.6, cy - H * 0.75], [cx - W * 0.6, cy - H * 1.9], [cx + W * 0.6, cy - H * 1.9], [cx + W * 0.6, cy - H * 0.75]], 1, seed);
    c.fillStyle = hcol;
    c.fill(t);
    shade(c, t, cx - W * 0.6, cx + W * 0.6, cy - H * 1.9, cy - H * 0.7);
    inkStroke(c, t, 6);
    const br = new Path2D();
    br.ellipse(cx, cy - H * 0.75, W * 0.95, 14, 0, 0, Math.PI * 2);
    c.fillStyle = hcol;
    c.fill(br);
    inkStroke(c, br, 5);
  } else if (hat === "bowler") {
    const t = new Path2D();
    t.ellipse(cx, cy - H * 0.78, W * 0.7, H * 0.55, 0, Math.PI, Math.PI * 2);
    t.closePath();
    c.fillStyle = hcol;
    c.fill(t);
    shade(c, t, cx - W * 0.7, cx + W * 0.7, cy - H * 1.35, cy - H * 0.75);
    inkStroke(c, t, 6);
    const br = new Path2D();
    br.ellipse(cx, cy - H * 0.76, W * 0.98, 13, 0, 0, Math.PI * 2);
    c.fillStyle = hcol;
    c.fill(br);
    inkStroke(c, br, 5);
  } else if (hat === "headband") {
    c.save();
    c.clip(smoothPath(pts, 0, 1));
    c.fillStyle = hcol;
    c.fillRect(cx - W * 1.3, cy - H * 0.62, W * 2.6, 26);
    c.fillStyle = "#fff";
    c.fillRect(cx - W * 1.3, cy - H * 0.62 + 10, W * 2.6, 6);
    c.restore();
  }
  return { W, H };
}

type V2 = [number, number];
const tipP = (o: V2, len: number, deg: number): V2 => {
  const a = (deg * Math.PI) / 180;
  return [o[0] + Math.sin(a) * len, o[1] + Math.cos(a) * len];
};
const rotAbout = (pt: V2, o: V2, deg: number): V2 => {
  const a = (deg * Math.PI) / 180;
  const dx = pt[0] - o[0];
  const dy = pt[1] - o[1];
  return [o[0] + dx * Math.cos(a) - dy * Math.sin(a), o[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};
const armTuple = (a: number | [number, number] | undefined, def: number): [number, number] => (a === undefined ? [def, 0] : typeof a === "number" ? [a, 0] : a);

export const BLOB_GY = 975; // garis tapak kaki (sama dengan drawBean, agar BeanCard/beanCanvasToWorld bisa dipakai)

/** tata letak sendi (koordinat kanvas, sudah termasuk penapakan ke lantai) */
/** proporsi video referensi: kepala jauh lebih besar, badan kacang lebar-pendek, kaki & lengan panjang tipis */
export const shapeOf = (p: BlobParams): Shape => {
  const b = SHAPES[p.build];
  if (!(p.ref ?? refMode.on)) return b;
  return { ...b, headW: Math.max(b.headW * 1.38, b.headH * 1.28 * 1.04), headH: b.headH * 1.28, bodyW: b.bodyW * 1.5, bodyH: b.bodyH * 1.25, leg: b.leg * 1.0, arm: b.arm * 1.1, n: Math.min(b.n, 2.5), prof: (t: number) => b.prof(t) * 0.5 + 0.5 * (0.9 + 0.1 * t) };
};
export function blobLayout(p: BlobParams) {
  const sh = shapeOf(p);
  const view = p.view ?? "front";
  const cx = view === "side" ? 265 : 300; // profil digeser kiri agar kepala tidak keluar kanvas saat membungkuk
  const TH = p.thigh ?? sh.leg * 0.5 * (p.thighK ?? 1);
  const SH = p.shin ?? sh.leg * 0.5;
  const bodyBot = BLOB_GY - sh.leg;
  const bodyTop = bodyBot - sh.bodyH;
  const BW = sh.bodyW / 2;
  const half = (t: number) => {
    const u = Math.abs(2 * t - 1);
    const cap = Math.pow(1 - Math.pow(u, sh.n), 1 / sh.n);
    return BW * sh.prof(t) * cap;
  };
  const O: V2 = [cx, bodyBot];
  const pitch = p.pitch ?? 0;
  const legX = view === "side" ? 6 : BW * (p.build === "kurus" ? 0.38 : 0.32);
  const legs = ([-1, 1] as const).map((s) => {
    const a = (s < 0 ? p.legL : p.legR) ?? [s * 3, 0];
    const hip: V2 = [cx + s * legX, bodyBot - 10];
    const knee = tipP(hip, TH, a[0]);
    const foot = tipP(knee, SH, a[0] + a[1]);
    return { s, hip, knee, foot };
  });
  const low = Math.max(...legs.map((l) => l.foot[1] + 12), ...legs.map((l) => l.knee[1] + 14));
  const dy = (p.ground === false ? 0 : BLOB_GY - low) - (p.bob ?? 0);
  const shY = bodyTop + sh.bodyH * 0.22;
  const arms = ([-1, 1] as const).map((s) => {
    const a = armTuple(s < 0 ? p.armL : p.armR, s * 10);
    const sx = view === "side" ? cx + s * 4 + BW * 0.1 : cx + s * half(0.22) * 0.92;
    const sho = rotAbout([sx, shY], O, pitch);
    const elbow = tipP(sho, sh.arm * 0.5, a[0]);
    const hand = tipP(elbow, sh.arm * 0.5, a[0] + a[1]);
    return { s, sho, elbow, hand };
  });
  const headC = rotAbout([cx, bodyTop - sh.headH * 0.36], O, pitch);
  return { sh, view, cx, bodyTop, bodyBot, BW, half, O, pitch, legs, arms, dy, headC };
}

/** posisi tangan di kanvas (untuk benda di tangan; pakai beanCanvasToWorld dari objectsBean) */
export function blobHandCanvas(p: BlobParams, side: "L" | "R"): [number, number] {
  const Lo = blobLayout(p);
  const h = Lo.arms[side === "L" ? 0 : 1].hand;
  const sq = p.squash ?? 0;
  const x = Lo.cx + (h[0] - Lo.cx) * (1 + sq * 0.85);
  const y = BLOB_GY + (h[1] + Lo.dy - BLOB_GY) * (1 - sq);
  return [x, y];
}

function noodle(c: CanvasRenderingContext2D, a: V2, m: V2, b: V2, w: number) {
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.quadraticCurveTo(m[0] * 2 - (a[0] + b[0]) / 2, m[1] * 2 - (a[1] + b[1]) / 2, b[0], b[1]);
  if (REF) { c.shadowColor = "rgba(20,10,30,0.3)"; c.shadowBlur = 7; c.shadowOffsetX = 3; c.shadowOffsetY = 5; }
  c.stroke();
  if (REF) {
    // garis inti lebih terang (tabung, bukan garis datar)
    c.shadowColor = "transparent";
    c.strokeStyle = "rgba(150,120,110,0.45)"; c.lineWidth = w * 0.28; c.stroke();
  }
  c.restore();
}

/* ================================================================== GAYA TOON BOOM */
/** tabung lengan/kaki berujung meruncing mengikuti lengkung noodle; w0 = tebal pangkal, w1 = ujung */
function toonTube(c: CanvasRenderingContext2D, a: V2, m: V2, b: V2, w0: number, w1: number, fill: string, ink = 5) {
  const cx = m[0] * 2 - (a[0] + b[0]) / 2, cy = m[1] * 2 - (a[1] + b[1]) / 2;
  const L: V2[] = [], Rr: V2[] = [];
  const N = 18;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * cx + t * t * b[0], y = u * u * a[1] + 2 * u * t * cy + t * t * b[1];
    const dx = 2 * u * (cx - a[0]) + 2 * t * (b[0] - cx), dy = 2 * u * (cy - a[1]) + 2 * t * (b[1] - cy);
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d;
    const w = (w0 + (w1 - w0) * t) / 2 * (1 + 0.1 * Math.sin(t * Math.PI));
    L.push([x + nx * w, y + ny * w]);
    Rr.push([x - nx * w, y - ny * w]);
  }
  const path = new Path2D();
  path.moveTo(L[0][0], L[0][1]);
  L.forEach((q) => path.lineTo(q[0], q[1]));
  for (let i = N; i >= 0; i--) path.lineTo(Rr[i][0], Rr[i][1]);
  path.closePath();
  for (const e of [a, b]) path.ellipse(e[0], e[1], (e === a ? w0 : w1) / 2, (e === a ? w0 : w1) / 2, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill(path);
  c.save();
  c.lineJoin = "round";
  c.strokeStyle = INK;
  c.lineWidth = ink;
  c.stroke(path);
  c.restore();
}

/** tangan berjari (telapak + ibu jari + tiga jari) */
function toonHand(c: CanvasRenderingContext2D, h: V2, ang: number, fill: string, s = 1) {
  c.save();
  c.translate(h[0], h[1]);
  c.rotate(ang);
  const path = new Path2D();
  path.ellipse(0, 4 * s, 17 * s, 16 * s, 0, 0, Math.PI * 2);
  path.ellipse(15 * s, -3 * s, 8 * s, 6 * s, 0.5, 0, Math.PI * 2);
  for (let i = 0; i < 3; i++) path.ellipse((-9 + i * 9) * s, 17 * s, 5 * s, 9 * s, (i - 1) * 0.12, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill(path);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.stroke(path);
  c.restore();
}

/** pasca-proses toon: bayangan cel dua-nada, sorot tepi, sorot kilap di kepala, garis tepi luar tebal-tipis (boil) */
function toonFinish(c: CanvasRenderingContext2D, src: HTMLCanvasElement, p: BlobParams) {
  const W = src.width, H = src.height;
  const mk = () => { const k = document.createElement("canvas"); k.width = W; k.height = H; return k; };
  const lit = mk(); const lc = lit.getContext("2d")!;
  lc.drawImage(src, 0, 0);
  const crescent = (dx: number, dy: number, color: string, alpha: number) => {
    const m = mk(); const mc = m.getContext("2d")!;
    mc.drawImage(src, 0, 0);
    mc.globalCompositeOperation = "destination-out";
    mc.drawImage(src, dx, dy);
    mc.globalCompositeOperation = "source-in";
    mc.fillStyle = color; mc.fillRect(0, 0, W, H);
    lc.save(); lc.globalCompositeOperation = "source-atop"; lc.globalAlpha = alpha; lc.drawImage(m, 0, 0); lc.restore();
  };
  crescent(-18, -14, "#3a1f4a", 0.4); // bayangan cel (kanan-bawah)
  crescent(9, 8, "#fff2d8", 0.28);     // sorot tepi (kiri-atas)
  const Lo = blobLayout(p);
  // sorot kilap di kepala
  lc.save(); lc.globalCompositeOperation = "source-atop";
  lc.translate(0, Lo.dy);
  lc.fillStyle = "rgba(255,255,255,0.55)";
  lc.beginPath(); lc.ellipse(Lo.headC[0] - Lo.sh.headW * 0.22, Lo.headC[1] - Lo.sh.headH * 0.26, Lo.sh.headW * 0.1, Lo.sh.headH * 0.05, -0.6, 0, Math.PI * 2); lc.fill();
  lc.restore();
  // garis tepi luar (dilatasi siluet) lebih tebal di sisi bayangan; boil = goyangan kecil per frame
  const ink = mk(); const ic = ink.getContext("2d")!;
  ic.drawImage(src, 0, 0); ic.globalCompositeOperation = "source-in"; ic.fillStyle = "#2a160f"; ic.fillRect(0, 0, W, H);
  const f = p.boil ?? 0;
  for (let i = 0; i < 28; i++) {
    const th = (i / 28) * Math.PI * 2;
    const r = 4.2 + 3.0 * Math.max(0, Math.cos(th - 0.8)) + 0.7 * Math.sin(th * 3 + f * 1.7);
    c.drawImage(ink, Math.cos(th) * r, Math.sin(th) * r);
  }
  c.drawImage(lit, 0, 0);
}

/** gambar tokoh lengkap ke kanvas 600x1000 (kaki menapak di y = 975) */
/** saklar global gaya Toon Boom (untuk komposisi uji/ video yang ingin memakainya tanpa mengubah param tiap tokoh) */
export const toonMode = { on: false };
const TOON_SKINS = ["#f2c9a0", "#e8b890", "#d4a070", "#f4d2b0", "#c98f5f", "#ecc8a8"];
export function drawBlob(c: CanvasRenderingContext2D, p0: BlobParams) {
  const p: BlobParams = toonMode.on && p0.toon === undefined && !p0._inToon ? { ...p0, toon: true, skin: p0.skin ?? TOON_SKINS[(p0.seed ?? 1) % TOON_SKINS.length] } : p0;
  if (p.toon && !p._inToon && typeof document !== "undefined") {
    const off = document.createElement("canvas"); off.width = 600; off.height = 1000;
    drawBlob(off.getContext("2d")!, { ...p, _inToon: true });
    toonFinish(c, off, p);
    return;
  }
  setStyle(p);
  const Lo = blobLayout(p);
  const { sh, view, cx, bodyTop, bodyBot, BW, O, pitch } = Lo;
  const seed = p.seed ?? 1;
  const q: BlobParams = view === "front" ? p : view === "side" ? { ...p, tie: undefined, collar: false } : { ...p, tie: undefined, collar: false, buttons: false, apron: undefined };
  const btnX = view === "side" ? cx + BW * 0.5 : cx + (p.tie ? 26 : 0);
  const shoes = p.shoes ?? "#2a2422";
  const lw = p.build === "kurus" ? 8 : 9;
  c.save();
  c.translate(0, Lo.dy);
  const sq = p.squash ?? 0;
  if (sq) {
    c.translate(cx, BLOB_GY);
    c.scale(1 + sq * 0.85, 1 - sq);
    c.translate(-cx, -BLOB_GY);
  }

  const drawLeg = (l: (typeof Lo.legs)[number]) => {
    if (p.toon) {
      toonTube(c, l.hip, l.knee, l.foot, 40, 28, p.pants ?? p.shirt ?? "#3a4a6a", 4.5);
      const sx = l.foot[0] + (view === "side" ? 12 : l.s * 10);
      const sole = new Path2D(); sole.ellipse(sx, l.foot[1] + 8, view === "side" ? 36 : 30, 14, 0, 0, Math.PI * 2);
      c.fillStyle = "#f2eee4"; c.fill(sole); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(sole);
      const upper = new Path2D(); upper.ellipse(sx, l.foot[1] - 1, view === "side" ? 31 : 25, 15, 0, 0, Math.PI * 2);
      c.fillStyle = shoes; c.fill(upper); c.stroke(upper);
      return;
    }
    noodle(c, l.hip, l.knee, l.foot, REF ? lw + 7 : lw);
    const shoe = new Path2D();
    const fx = l.foot[0] + (view === "side" ? 14 : view === "back" ? l.s * 8 : l.s * 12);
    shoe.ellipse(fx, l.foot[1], view === "side" ? (REF ? 26 : 30) : (REF ? 22 : 28), REF ? 9 : 13, 0, 0, Math.PI * 2);
    c.fillStyle = REF ? INK : shoes;
    c.fill(shoe);
    if (!REF) inkStroke(c, shoe, 4);
    if (p.sandals) {
      c.save();
      c.strokeStyle = "#8a5a2a";
      c.lineWidth = 5;
      c.lineCap = "round";
      const a = Math.atan2(l.foot[0] - l.knee[0], l.foot[1] - l.knee[1]);
      for (let k = 1; k <= 3; k++) {
        const yy = l.foot[1] - k * 16 * Math.cos(a);
        const xx = l.foot[0] - k * 16 * Math.sin(a);
        c.beginPath();
        c.moveTo(xx - 9, yy + 5);
        c.lineTo(xx + 9, yy - 5);
        c.stroke();
      }
      c.restore();
    }
  };
  const drawArm = (a: (typeof Lo.arms)[number]) => {
    if (p.toon) {
      const dir = Math.atan2(a.hand[1] - a.elbow[1], a.hand[0] - a.elbow[0]) - Math.PI / 2;
      toonTube(c, a.sho, [(a.sho[0] + a.elbow[0]) / 2, (a.sho[1] + a.elbow[1]) / 2], a.elbow, 30, 25, p.shirt ?? "#e8c070", 4.5);
      toonTube(c, a.elbow, [(a.elbow[0] + a.hand[0]) / 2, (a.elbow[1] + a.hand[1]) / 2], a.hand, 25, 19, p.shirt ?? "#e8c070", 4.5);
      toonHand(c, a.hand, dir, p.gloves ?? p.skin ?? "#f2c9a0", 1.15);
      return;
    }
    noodle(c, a.sho, a.elbow, a.hand, REF ? 16 : 8);
    const hand = new Path2D();
    hand.ellipse(a.hand[0], a.hand[1], REF ? 15 : 13, REF ? 16 : 15, 0, 0, Math.PI * 2);
    c.fillStyle = REF ? (p.gloves ?? INK) : (p.gloves ?? p.skin ?? "#f7f4ee");
    c.fill(hand);
    if (!REF || p.gloves) inkStroke(c, hand, 4);
    if (REF && !p.gloves) { c.fillStyle = "rgba(255,240,225,0.35)"; c.beginPath(); c.ellipse(a.hand[0] - 5, a.hand[1] - 6, 5, 4, -0.5, 0, Math.PI * 2); c.fill(); }
  };

  // profil: kaki & lengan jauh digambar lebih dulu (sedikit lebih gelap)
  if (view === "side") {
    c.save();
    c.filter = "brightness(0.8)";
    drawLeg(Lo.legs[0]);
    drawArm(Lo.arms[0]);
    c.restore();
    drawLeg(Lo.legs[1]);
  } else {
    Lo.legs.forEach(drawLeg);
  }

  // badan + kepala ikut condong (pitch) di sekitar pinggul
  c.save();
  c.translate(O[0], O[1]);
  c.rotate((pitch * Math.PI) / 180);
  const br = p.breathe ?? 0;
  c.scale(1 + br * 0.012, 1 + br * 0.025);
  c.translate(-O[0], -O[1]);
  const kR = view === "side" ? 0.9 : 1;
  const kL = view === "side" ? 0.72 : 1;
  const pts: [number, number][] = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([cx + Lo.half(t) * kR, bodyTop + t * sh.bodyH]);
  }
  for (let i = N - 1; i >= 1; i--) {
    const t = i / N;
    pts.push([cx - Lo.half(t) * kL, bodyTop + t * sh.bodyH]);
  }
  const body = smoothPath(pts, 3, seed * 11);
  c.fillStyle = p.shirt ?? "#f4f0e8";
  c.fill(body);
  const pf = p.pantsFrac ?? 0.35;
  if (p.pants && pf > 0) {
    c.save();
    c.clip(body);
    c.fillStyle = p.pants;
    const yb = bodyTop + sh.bodyH * (1 - pf);
    c.beginPath();
    c.moveTo(cx - BW * 1.3, yb + 4);
    c.quadraticCurveTo(cx, yb - 6, cx + BW * 1.3, yb + 4);
    c.lineTo(cx + BW * 1.3, bodyBot + 20);
    c.lineTo(cx - BW * 1.3, bodyBot + 20);
    c.closePath();
    c.fill();
    c.strokeStyle = INK;
    c.globalAlpha = 0.5;
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  }
  // detail baju
  c.save();
  c.clip(body);
  if (q.tie) {
    c.fillStyle = q.tie;
    c.beginPath();
    c.moveTo(cx - 10, bodyTop + 30);
    c.lineTo(cx + 10, bodyTop + 30);
    c.lineTo(cx + 16, bodyTop + sh.bodyH * 0.5);
    c.lineTo(cx, bodyTop + sh.bodyH * 0.56);
    c.lineTo(cx - 16, bodyTop + sh.bodyH * 0.5);
    c.closePath();
    c.fill();
    if (REF) {
      c.save(); c.clip();
      c.strokeStyle = "rgba(255,225,190,0.55)"; c.lineWidth = 5;
      for (let yy = bodyTop + 30; yy < bodyTop + sh.bodyH * 0.6; yy += 17) { c.beginPath(); c.moveTo(cx - 20, yy + 10); c.lineTo(cx + 20, yy - 6); c.stroke(); }
      c.restore();
      c.beginPath(); c.moveTo(cx - 10, bodyTop + 30); c.lineTo(cx + 10, bodyTop + 30); c.lineTo(cx + 16, bodyTop + sh.bodyH * 0.5); c.lineTo(cx, bodyTop + sh.bodyH * 0.56); c.lineTo(cx - 16, bodyTop + sh.bodyH * 0.5); c.closePath();
    }
    c.strokeStyle = INK;
    c.lineWidth = REF ? 5 : 3;
    c.stroke();
  }
  if (q.buttons) {
    c.fillStyle = "#f2d8b0";
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(btnX, bodyTop + 50 + i * (sh.bodyH * 0.16), 6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }
  if (REF && q.collar && view === "front") {
    c.strokeStyle = INK; c.lineWidth = 4; c.fillStyle = "rgba(0,0,0,0.06)";
    c.beginPath(); c.rect(cx - BW * 0.62, bodyTop + sh.bodyH * 0.34, BW * 0.34, BW * 0.28); c.fill(); c.stroke();
    c.strokeStyle = "#2a63c8"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx - BW * 0.5, bodyTop + sh.bodyH * 0.3); c.lineTo(cx - BW * 0.5, bodyTop + sh.bodyH * 0.4); c.stroke();
  }
  if (q.collar) {
    c.fillStyle = "rgba(255,255,255,0.9)";
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(cx, bodyTop + 28);
      c.lineTo(cx + s * 44, bodyTop + 6);
      c.lineTo(cx + s * 30, bodyTop + 52);
      c.closePath();
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.stroke();
    }
  }
  if (q.apron) {
    c.fillStyle = q.apron;
    c.beginPath();
    c.roundRect(cx - BW * 0.55, bodyTop + sh.bodyH * 0.3, BW * 1.1, sh.bodyH * 0.75, 18);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.stroke();
    c.beginPath();
    c.moveTo(cx - BW * 0.4, bodyTop + sh.bodyH * 0.3);
    c.lineTo(cx - BW * 0.2, bodyTop);
    c.moveTo(cx + BW * 0.4, bodyTop + sh.bodyH * 0.3);
    c.lineTo(cx + BW * 0.2, bodyTop);
    c.stroke();
  }
  if (p.belt) {
    c.fillStyle = p.belt;
    const yb = bodyTop + sh.bodyH * 0.58;
    c.fillRect(cx - BW * 1.3, yb, BW * 2.6, 12);
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.strokeRect(cx - BW * 1.3, yb, BW * 2.6, 12);
  }
  if (p.sash) {
    c.fillStyle = p.sash;
    c.beginPath();
    c.moveTo(cx - BW * 1.2, bodyTop - 10);
    c.lineTo(cx - BW * 0.35, bodyTop - 10);
    c.lineTo(cx + BW * 1.3, bodyTop + sh.bodyH * 0.8);
    c.lineTo(cx + BW * 1.3, bodyTop + sh.bodyH * 1.1);
    c.lineTo(cx + BW * 0.6, bodyTop + sh.bodyH * 1.1);
    c.closePath();
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = "rgba(0,0,0,0.2)";
    c.lineWidth = 3;
    for (let k = 1; k < 4; k++) {
      c.beginPath();
      c.moveTo(cx - BW * 1.2 + k * BW * 0.2, bodyTop - 10);
      c.lineTo(cx + BW * 0.6 + k * BW * 0.15, bodyTop + sh.bodyH * 1.1);
      c.stroke();
    }
  }
  // motif baju
  if (p.pattern) {
    const pc = p.patternColor ?? "#f4e0a0";
    c.save();
    if (p.pattern === "hawaii") {
      for (let k = 0; k < 14; k++) {
        const fx = cx - BW + ((k * 53) % (BW * 2));
        const fy = bodyTop + 20 + ((k * 97) % sh.bodyH);
        c.fillStyle = k % 2 ? pc : "#e8604a";
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * Math.PI * 2;
          c.beginPath();
          c.ellipse(fx + Math.cos(a) * 9, fy + Math.sin(a) * 9, 8, 5, a, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = "#f4d040";
        c.beginPath();
        c.arc(fx, fy, 4, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      c.strokeStyle = pc;
      c.lineWidth = p.pattern === "stripes" ? 9 : 5;
      for (let x = cx - BW * 1.2; x < cx + BW * 1.2; x += p.pattern === "stripes" ? 26 : 30) {
        c.beginPath();
        c.moveTo(x, bodyTop - 10);
        c.lineTo(x, bodyBot + 10);
        c.stroke();
      }
      if (p.pattern === "plaid") {
        for (let y = bodyTop; y < bodyBot; y += 30) {
          c.beginPath();
          c.moveTo(cx - BW * 1.2, y);
          c.lineTo(cx + BW * 1.2, y);
          c.stroke();
        }
      }
    }
    c.restore();
  }
  // seragam: kerah runcing, saku dada bertutup + kancing, tanda bahu, lencana, papan nama
  if (p.uniform && view !== "back") {
    const darker = "rgba(0,0,0,0.22)";
    const side = view === "side" ? [1] : [-1, 1];
    for (const sd of side) {
      const px = view === "side" ? cx + BW * 0.35 : cx + sd * BW * 0.42;
      const py = bodyTop + sh.bodyH * 0.3;
      c.fillStyle = darker;
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(px - 24, py, 48, 44, 6);
      c.fill();
      c.stroke();
      c.fillStyle = "rgba(0,0,0,0.3)";
      c.beginPath();
      c.moveTo(px - 26, py - 2);
      c.lineTo(px + 26, py - 2);
      c.lineTo(px + 22, py + 14);
      c.lineTo(px, py + 18);
      c.lineTo(px - 22, py + 14);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#e8e0c8";
      c.beginPath();
      c.arc(px, py + 12, 4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    if (view !== "side") {
      // kerah runcing
      for (const sd of [-1, 1]) {
        c.fillStyle = p.shirt ?? "#888";
        c.beginPath();
        c.moveTo(cx, bodyTop + 30);
        c.lineTo(cx + sd * 50, bodyTop + 2);
        c.lineTo(cx + sd * 38, bodyTop + 58);
        c.closePath();
        c.fill();
        c.fillStyle = "rgba(255,255,255,0.15)";
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.stroke();
      }
      // tanda bahu (epolet)
      for (const sd of [-1, 1]) {
        c.fillStyle = "rgba(0,0,0,0.35)";
        c.beginPath();
        c.roundRect(cx + sd * BW * 0.55 - 26, bodyTop + 8, 52, 16, 6);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.stroke();
        c.fillStyle = "#e0b040";
        c.beginPath();
        c.arc(cx + sd * BW * 0.55 + sd * 14, bodyTop + 16, 4, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  if (p.badge && view !== "back") {
    const bx = view === "side" ? cx + BW * 0.4 : cx - BW * 0.42;
    const by = bodyTop + sh.bodyH * 0.22;
    c.fillStyle = p.badge;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 8 : 18;
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      c.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.stroke();
  }
  if (p.nametag && view === "front") {
    const nx = cx + BW * 0.42;
    const ny = bodyTop + sh.bodyH * 0.22;
    c.fillStyle = "#f4f0e0";
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(nx - 26, ny - 8, 52, 16, 3);
    c.fill();
    c.stroke();
    c.fillStyle = "#3a3a3a";
    c.fillRect(nx - 18, ny - 2, 36, 4);
  }
  if (p.cord && view !== "back") {
    c.strokeStyle = p.cord;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(cx + BW * 0.62, bodyTop + 14);
    c.quadraticCurveTo(cx + BW * 0.75, bodyTop + sh.bodyH * 0.35, cx + BW * 0.3, bodyTop + sh.bodyH * 0.28);
    c.stroke();
  }
  if (p.strap) {
    c.strokeStyle = p.strap;
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(cx - BW * 0.7, bodyTop + 4);
    c.lineTo(cx + BW * 0.9, bodyTop + sh.bodyH * 0.75);
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();
  }
  if (p.belt) {
    const yb = bodyTop + sh.bodyH * 0.58;
    c.fillStyle = "#d8d8d0";
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect((view === "side" ? cx + BW * 0.4 : cx) - 14, yb - 3, 28, 18, 3);
    c.fill();
    c.stroke();
  }
  // lipatan
  c.strokeStyle = "rgba(40,20,10,0.25)";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx + BW * 0.45, bodyTop + sh.bodyH * 0.35);
  c.quadraticCurveTo(cx + BW * 0.6, bodyTop + sh.bodyH * 0.5, cx + BW * 0.5, bodyTop + sh.bodyH * 0.62);
  c.stroke();
  c.restore();
  shade(c, body, cx - BW * 1.05, cx + BW * 1.05, bodyTop, bodyBot);
  inkStroke(c, body, 7);
  // kepala (tanpa leher), dengan anggukan
  const hc: V2 = [cx, bodyTop - sh.headH * 0.36];
  c.save();
  c.translate(hc[0], hc[1]);
  c.rotate(((p.headTilt ?? 0) * Math.PI) / 180);
  c.translate(-hc[0], -hc[1]);
  blobHead(c, p, hc[0], hc[1], sh);
  if (p.emote && p.emote !== "none") drawEmote(c, p.emote, p.emoteT ?? 0.5, hc[0] + sh.headW * 0.48, hc[1] - sh.headH * 0.5);
  c.restore();
  c.restore();

  // lengan depan
  if (view === "side") drawArm(Lo.arms[1]);
  else Lo.arms.forEach(drawArm);
  c.restore();
}

/** tanda emosi gaya komik di atas kepala; t 0..1 = animasi muncul */
function drawEmote(c: CanvasRenderingContext2D, e: string, t: number, x: number, y: number) {
  const pop = Math.min(1, t * 4) * (1 + 0.15 * Math.sin(t * Math.PI * 6) * (1 - t));
  c.save();
  c.translate(x, y);
  c.scale(pop * 1.7, pop * 1.7);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.strokeStyle = INK;
  if (e === "sweat") {
    for (const [dx, dy, r] of [[0, 0, 1], [26, 30 + t * 30, 0.7]] as [number, number, number][]) {
      c.fillStyle = "#7fc8f0";
      c.beginPath();
      c.moveTo(dx, dy - 22 * r);
      c.quadraticCurveTo(dx + 14 * r, dy, dx, dy + 12 * r);
      c.quadraticCurveTo(dx - 14 * r, dy, dx, dy - 22 * r);
      c.fill();
      c.lineWidth = 4;
      c.stroke();
    }
  } else if (e === "anger") {
    c.strokeStyle = "#e0302a";
    c.lineWidth = 9;
    for (const r of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      c.save();
      c.rotate(r + Math.PI / 4);
      c.beginPath();
      c.moveTo(8, -14);
      c.quadraticCurveTo(4, -4, 14, -8);
      c.stroke();
      c.restore();
    }
  } else if (e === "sparkle") {
    c.fillStyle = "#ffe060";
    for (const [dx, dy, r] of [[0, 0, 22], [34, 26, 12], [-20, 34, 9]] as [number, number, number][]) {
      c.beginPath();
      for (let k = 0; k < 8; k++) {
        const rr = k % 2 ? r * 0.3 : r;
        const a = (k / 8) * Math.PI * 2 + t * 2;
        c.lineTo(dx + Math.cos(a) * rr, dy + Math.sin(a) * rr);
      }
      c.closePath();
      c.fill();
      c.lineWidth = 3;
      c.stroke();
    }
  } else if (e === "question" || e === "exclaim") {
    c.font = "900 76px Anton, Impact, sans-serif";
    c.textAlign = "center";
    c.lineWidth = 10;
    c.strokeText(e === "question" ? "?" : "!", 0, 20);
    c.fillStyle = e === "question" ? "#5ab0f0" : "#ff5040";
    c.fillText(e === "question" ? "?" : "!", 0, 20);
  } else if (e === "heart") {
    c.fillStyle = "#ff5a7a";
    c.beginPath();
    c.moveTo(0, 14);
    c.bezierCurveTo(-30, -6, -16, -30, 0, -14);
    c.bezierCurveTo(16, -30, 30, -6, 0, 14);
    c.fill();
    c.lineWidth = 4;
    c.stroke();
  } else if (e === "dizzy") {
    c.lineWidth = 5;
    for (let k = 0; k < 3; k++) {
      const a = t * 6 + (k * Math.PI * 2) / 3;
      c.fillStyle = "#ffe060";
      c.beginPath();
      c.arc(Math.cos(a) * 34 - 40, Math.sin(a) * 10 + 10, 8, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}
