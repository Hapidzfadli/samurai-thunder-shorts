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
  armL?: number; // derajat, 0 = menggantung
  armR?: number;
};

const INK = "#3a2518";

type Shape = { headW: number; headH: number; bulge: number; bodyW: number; bodyH: number; prof: (t: number) => number; leg: number; arm: number; n: number };
const SHAPES: Record<BlobBuild, Shape> = {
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
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, "rgba(255,255,255,0.22)");
  g.addColorStop(0.35, "rgba(255,255,255,0)");
  g.addColorStop(0.6, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(40,20,10,${k})`);
  c.fillStyle = g;
  c.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
  const v = c.createLinearGradient(0, y0, 0, y1);
  v.addColorStop(0.75, "rgba(40,20,10,0)");
  v.addColorStop(1, `rgba(40,20,10,${k * 0.7})`);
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

export function blobHead(c: CanvasRenderingContext2D, p: BlobParams, cx: number, cy: number, sh = SHAPES[p.build]) {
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

  // rambut
  const hc = p.hairColor ?? "#6b3f1f";
  const hair = p.hair ?? "bowl";
  if (hair !== "bald") {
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
  }
  inkStroke(c, head, 7);

  // wajah
  const ex = p.expr ?? "datar";
  const eyeY = cy + H * 0.05;
  const sp = W * 0.36;
  c.save();
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineCap = "round";
  if (p.glasses === "sun") {
    for (const s of [-1, 1]) {
      const g = c.createLinearGradient(0, eyeY - 18, 0, eyeY + 20);
      g.addColorStop(0, "#1d3b6a");
      g.addColorStop(0.55, "#e08a3a");
      g.addColorStop(1, "#f4d27a");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(cx + s * sp, eyeY, 32, 22, 0, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = "#b8862a";
      c.stroke();
    }
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(cx - sp + 30, eyeY - 6);
    c.lineTo(cx + sp - 30, eyeY - 6);
    c.stroke();
    c.strokeStyle = INK;
    c.fillStyle = INK;
  } else {
    for (const s of [-1, 1]) {
      const x = cx + s * sp;
      if (ex === "senang") {
        c.lineWidth = 6;
        c.beginPath();
        c.arc(x, eyeY + 6, 13, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else if (ex === "licik") {
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(x - 14, eyeY);
        c.lineTo(x + 14, eyeY);
        c.stroke();
        c.beginPath();
        c.arc(x + 4, eyeY + 3, 5, 0, Math.PI * 2);
        c.fill();
      } else if (ex === "kaget" || ex === "takut") {
        c.fillStyle = "#fff";
        c.beginPath();
        c.ellipse(x, eyeY, 14, 16, 0, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 4;
        c.stroke();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(x, eyeY + 2, 5, 0, Math.PI * 2);
        c.fill();
      } else {
        c.beginPath();
        c.ellipse(x, eyeY, 6.5, 8, 0, 0, Math.PI * 2);
        c.fill();
      }
      // alis
      c.lineWidth = 6;
      c.beginPath();
      const by = eyeY - 30;
      if (ex === "marah" || ex === "meringis") {
        c.moveTo(x + s * 18, by - 8);
        c.lineTo(x - s * 14, by + 8);
      } else if (ex === "takut" || ex === "sedih") {
        c.moveTo(x + s * 16, by + 6);
        c.lineTo(x - s * 14, by - 6);
      } else if (ex === "licik") {
        c.moveTo(x - 16, by + (s > 0 ? -10 : 2));
        c.lineTo(x + 14, by + (s > 0 ? -2 : 6));
      } else if (ex === "kaget") {
        c.arc(x, by + 4, 16, Math.PI * 1.15, Math.PI * 1.85);
      } else {
        c.moveTo(x - 15, by);
        c.lineTo(x + 13, by - 2);
      }
      c.stroke();
    }
  }
  if (p.glasses === "round") {
    c.lineWidth = 4;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(cx + s * sp, eyeY, 22, 0, Math.PI * 2);
      c.stroke();
    }
  }
  // mulut
  const my = cy + H * 0.48;
  const mo = p.mouthOpen ?? 0;
  c.lineWidth = 6;
  if (ex === "meringis") {
    const mw = W * 0.55;
    c.fillStyle = "#fff";
    c.beginPath();
    c.roundRect(cx - mw / 2, my - 16, mw, 32, 10);
    c.fill();
    c.lineWidth = 5;
    c.stroke();
    c.lineWidth = 3;
    for (let i = 1; i < 6; i++) {
      c.beginPath();
      c.moveTo(cx - mw / 2 + (i * mw) / 6, my - 16);
      c.lineTo(cx - mw / 2 + (i * mw) / 6, my + 16);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(cx - mw / 2, my);
    c.lineTo(cx + mw / 2, my);
    c.stroke();
  } else if (ex === "kaget" || mo > 0.3) {
    c.fillStyle = "#5a1e1a";
    c.beginPath();
    c.ellipse(cx, my, 14 + 6 * mo, 16 + 10 * mo, 0, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 5;
    c.stroke();
  } else if (ex === "senang") {
    c.fillStyle = "#5a1e1a";
    c.beginPath();
    c.moveTo(cx - 30, my - 8);
    c.quadraticCurveTo(cx, my + 34, cx + 30, my - 8);
    c.closePath();
    c.fill();
    c.stroke();
  } else if (ex === "licik") {
    c.beginPath();
    c.moveTo(cx - 26, my + 4);
    c.quadraticCurveTo(cx + 4, my + 14, cx + 30, my - 10);
    c.stroke();
  } else if (ex === "marah" || ex === "sedih" || ex === "takut") {
    c.beginPath();
    c.moveTo(cx - 22, my + 10);
    c.quadraticCurveTo(cx, my - 8, cx + 22, my + 10);
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(cx - 14, my);
    c.lineTo(cx + 14, my + 2);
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
    c.fillStyle = p.hairColor ?? INK;
    c.beginPath();
    c.moveTo(cx, my - 22);
    c.quadraticCurveTo(cx - 40, my - 30, cx - 44, my - 6);
    c.quadraticCurveTo(cx - 20, my - 14, cx, my - 10);
    c.quadraticCurveTo(cx + 20, my - 14, cx + 44, my - 6);
    c.quadraticCurveTo(cx + 40, my - 30, cx, my - 22);
    c.fill();
  }
  c.restore();

  if (p.beard) {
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

/** gambar tokoh lengkap ke kanvas 600x1000 */
export function drawBlob(c: CanvasRenderingContext2D, p: BlobParams) {
  const sh = SHAPES[p.build];
  const seed = p.seed ?? 1;
  const GY = 960;
  const cx = 300;
  const bodyBot = GY - sh.leg;
  const bodyTop = bodyBot - sh.bodyH;
  const BW = sh.bodyW / 2;

  // tungkai
  const shoes = p.shoes ?? "#2a2422";
  const legX = BW * (p.build === "kurus" ? 0.38 : 0.32);
  for (const s of [-1, 1]) {
    const [fx, fy] = limb(c, cx + s * legX, bodyBot - 10, sh.leg - 6, s * 3, s * 6, p.build === "kurus" ? 8 : 9);
    const shoe = new Path2D();
    shoe.ellipse(fx + s * 12, fy, 28, 13, 0, 0, Math.PI * 2);
    c.fillStyle = shoes;
    c.fill(shoe);
    inkStroke(c, shoe, 4);
    if (p.sandals) {
      c.save();
      c.strokeStyle = "#8a5a2a";
      c.lineWidth = 5;
      c.lineCap = "round";
      for (let k = 1; k <= 3; k++) {
        const yy = fy - k * 16;
        c.beginPath();
        c.moveTo(fx - 9, yy + 5);
        c.lineTo(fx + 9, yy - 5);
        c.stroke();
      }
      c.restore();
    }
  }

  // badan
  const pts: [number, number][] = [];
  const N = 22;
  const half = (t: number) => {
    const u = Math.abs(2 * t - 1);
    const cap = Math.pow(1 - Math.pow(u, sh.n), 1 / sh.n);
    return BW * sh.prof(t) * cap;
  };
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([cx + half(t), bodyTop + t * sh.bodyH]);
  }
  for (let i = N - 1; i >= 1; i--) {
    const t = i / N;
    pts.push([cx - half(t), bodyTop + t * sh.bodyH]);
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
  if (p.tie) {
    c.fillStyle = p.tie;
    c.beginPath();
    c.moveTo(cx - 10, bodyTop + 30);
    c.lineTo(cx + 10, bodyTop + 30);
    c.lineTo(cx + 16, bodyTop + sh.bodyH * 0.5);
    c.lineTo(cx, bodyTop + sh.bodyH * 0.56);
    c.lineTo(cx - 16, bodyTop + sh.bodyH * 0.5);
    c.closePath();
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
  }
  if (p.buttons) {
    c.fillStyle = "#f2d8b0";
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(cx + (p.tie ? 26 : 0), bodyTop + 50 + i * (sh.bodyH * 0.16), 6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }
  if (p.collar) {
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
  if (p.apron) {
    c.fillStyle = p.apron;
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

  // kepala menumpang di atas badan (tanpa leher)
  const headCy = bodyTop - sh.headH * 0.36;
  blobHead(c, p, cx, headCy, sh);

  // lengan (di depan badan)
  const shY = bodyTop + sh.bodyH * 0.22;
  for (const s of [-1, 1]) {
    const hw = half(0.22) * 0.92;
    const ang = s === -1 ? p.armL ?? -10 : p.armR ?? 10;
    const [hx, hy] = limb(c, cx + s * hw, shY, sh.arm, ang, -s * 14, 8);
    const hand = new Path2D();
    hand.ellipse(hx, hy, 13, 15, 0, 0, Math.PI * 2);
    c.fillStyle = p.skin ?? "#f7f4ee";
    c.fill(hand);
    inkStroke(c, hand, 4);
  }
}
