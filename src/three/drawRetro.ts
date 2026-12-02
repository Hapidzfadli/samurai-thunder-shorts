/* ================================================================== */
/* drawRetro: gaya tokoh "kartun kepala bulat" dengan render ilustratif */
/*   - kepala bulat putih, bayangan cel tegas lavender di satu sisi     */
/*   - rambut bergradasi + kilap + helai, menjatuhkan bayangan ke dahi  */
/*   - kelopak mata berbayang, alis tebal, mulut bergigi                */
/*   - badan kacang bergradasi + bayangan cel + lipatan kain putih      */
/*   - garis tinta TEBAL, lengan/kaki garis tinta, tangan bulatan pekat */
/* Kanvas 600x1000 (sama dengan BeanCard), telapak di y = 960.          */
/* ================================================================== */
export type RetroBuild = "kurus" | "sedang" | "gendut" | "pir" | "kekar";
export type RetroExpr = "senang" | "licik" | "datar" | "kaget" | "marah" | "takut" | "meringis" | "sedih" | "nyengir";
export type RetroParams = {
  build: RetroBuild;
  shirt: string;
  pants?: string;
  pantsFrac?: number;
  hair?: "cap" | "bun" | "bob" | "side" | "bald" | "flat";
  hairColor?: string;
  hat?: "none" | "bowler" | "police";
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
  belt?: string;
  expr?: RetroExpr;
  look?: number; // -1..1 lirikan
  turn?: number; // -1..1 wajah bergeser (tiga-perempat)
  back?: boolean; // tampak belakang (berjalan menjauh): tanpa wajah & detail depan
  armL?: [number, number]; // [bahu, siku] derajat; 0 = menggantung, + = ke kanan kanvas
  armR?: [number, number];
  legL?: [number, number];
  legR?: [number, number];
  light?: 1 | -1; // sisi datang cahaya di kanvas (+1 kanan)
  sweat?: boolean;
  blink?: boolean;
  mouthOpen?: number;
  bob?: number;
  headTilt?: number;
  seed?: number;
};

export const INK = "#22160f";
const LW = 15; // tebal garis tinta badan/kepala
const LIMB = 13; // tebal lengan/kaki

type Shape = { R: number; bw: number; bh: number; leg: number; arm: number; prof: (t: number) => number };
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
  const s = SH[p.build];
  const cx = 300;
  const hipY = GROUND - s.leg - (p.bob ?? 0);
  const bodyTop = hipY - s.bh;
  const R = s.R;
  const headCy = bodyTop - R * 0.62;
  const headCx = cx + (p.turn ?? 0) * 10;
  const shY = bodyTop + s.bh * 0.24;
  const half = (t: number) => (s.bw / 2) * s.prof(t);
  return { s, cx, hipY, bodyTop, headCx, headCy, R, shL: [cx - half(0.24) + 10, shY], shR: [cx + half(0.24) - 10, shY], hipL: [cx - s.bw * 0.2, hipY - 14], hipR: [cx + s.bw * 0.2, hipY - 14] };
};
export const retroHandCanvas = (p: RetroParams, side: "L" | "R"): Pt => {
  const r = rig(p);
  const sh = side === "L" ? r.shL : r.shR;
  const a = (side === "L" ? p.armL : p.armR) ?? [side === "L" ? -16 : 16, side === "L" ? 8 : -8];
  const L = r.s.arm / 2;
  const el = tip(sh[0], sh[1], L, a[0]);
  return tip(el[0], el[1], L, a[0] + a[1]);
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
  ([["L", r.hipL, p.legL ?? [4, -2]], ["R", r.hipR, p.legR ?? [-4, 2]]] as [string, Pt, [number, number]][]).forEach(([sd, h, a]) => {
    const k = tip(h[0], h[1], L, a[0]);
    const f = tip(k[0], k[1], L - 8, a[0] + a[1]);
    limb(c, h, k, f);
    // sepatu: oval tinta pekat menghadap luar, dengan kilap kecil
    const dir = sd === "L" ? -1 : 1;
    c.save();
    c.fillStyle = INK;
    c.beginPath(); c.ellipse(f[0] + dir * 12, f[1] + 4, 30, 13, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,255,255,0.28)";
    c.beginPath(); c.ellipse(f[0] + dir * 18, f[1] - 1, 10, 3.5, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  });
};

const drawArm = (c: CanvasRenderingContext2D, p: RetroParams, r: Rig, side: "L" | "R") => {
  const sh = side === "L" ? r.shL : r.shR;
  const a = (side === "L" ? p.armL : p.armR) ?? [side === "L" ? -16 : 16, side === "L" ? 8 : -8];
  const L = r.s.arm / 2;
  const el = tip(sh[0], sh[1], L, a[0]);
  const hd = tip(el[0], el[1], L, a[0] + a[1]);
  limb(c, sh, el, hd);
  // tangan: bulatan tinta pekat + kilap
  c.save();
  c.fillStyle = INK;
  c.beginPath(); c.arc(hd[0], hd[1], 19, 0, Math.PI * 2); c.fill();
  c.fillStyle = "rgba(255,255,255,0.22)";
  c.beginPath(); c.arc(hd[0] - 6, hd[1] - 7, 5, 0, Math.PI * 2); c.fill();
  c.restore();
};

const drawBody = (c: CanvasRenderingContext2D, p: RetroParams, r: Rig) => {
  const light = p.light ?? 1;
  const { s, cx, bodyTop, hipY } = r;
  const path = bodyPath(r);
  const box: [number, number, number, number] = [cx - s.bw / 2, bodyTop - 20, cx + s.bw / 2, hipY + 26];
  paint(c, path, p.shirt, box, light, { cel: 0.32 });
  c.save();
  c.clip(path);
  // celana / pita bawah
  if (p.pants) {
    const py = hipY - s.bh * (p.pantsFrac ?? 0.2);
    const pp = new Path2D(); pp.rect(cx - s.bw, py, s.bw * 2, s.bh);
    c.save(); c.clip(pp); paint(c, path, p.pants, box, light, { cel: 0.32, rim: false }); c.restore();
    c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(cx - s.bw, py); c.quadraticCurveTo(cx, py + 10, cx + s.bw, py); c.stroke();
    if (p.belt) { c.fillStyle = p.belt; c.fillRect(cx - s.bw, py - 2, s.bw * 2, 16); c.fillStyle = "#d8b050"; c.fillRect(cx - 14, py - 2, 28, 16); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(cx - 14, py - 2, 28, 16); }
  }
  if (!p.back) {
  // dalaman V (kemeja di balik rompi/jas)
  if (p.lapel) {
    const v = new Path2D();
    v.moveTo(cx - s.bw * 0.2, bodyTop - 20); v.lineTo(cx, bodyTop + s.bh * 0.42); v.lineTo(cx + s.bw * 0.2, bodyTop - 20); v.closePath();
    c.fillStyle = p.lapel; c.fill(v);
    c.fillStyle = "rgba(60,40,80,0.18)"; c.fillRect(cx + (light > 0 ? -s.bw * 0.2 : 0), bodyTop - 20, s.bw * 0.2, s.bh * 0.45);
    c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = "round"; c.stroke(v);
  }
  // kerah putih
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
  }
  // lipatan kain: lengkung putih tipis (seperti sorotan kain di referensi)
  c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 5; c.lineCap = "round";
  const fy = bodyTop + s.bh * 0.5;
  [[-0.26, 0], [-0.22, 0.1], [0.24, 0.05]].forEach(([dx, dy], i) => { const x = cx + dx * s.bw, y = fy + dy * s.bh; c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x, y + 9 + i * 2, x + 16, y - 2); c.stroke(); });
  c.restore();
  ink(c, path);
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

const drawFace = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  const e = p.expr ?? "senang";
  const turn = p.turn ?? 0;
  const fx = cx + turn * R * 0.3;
  const ey = cy + R * 0.02;
  const sep = R * 0.33 * (1 - Math.abs(turn) * 0.15);
  const lk = (p.look ?? 0) * 5;
  const lid = p.blink ? 1 : e === "licik" ? 0.4 : e === "datar" ? 0.42 : e === "nyengir" ? 0.25 : e === "sedih" ? 0.35 : 0;
  // bayangan rongga mata (kelopak atas lembut)
  c.save();
  c.fillStyle = "rgba(150,120,175,0.2)";
  [-1, 1].forEach((d) => { c.beginPath(); c.ellipse(fx + d * sep, ey - R * 0.1, R * 0.17, R * 0.1, 0, Math.PI, Math.PI * 2); c.fill(); });
  c.restore();
  [-1, 1].forEach((d) => {
    const x = fx + d * sep;
    const big = e === "kaget" || e === "takut";
    if (e === "senang" && !p.blink) {
      // mata tertutup senang: busur tebal
      c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = "round";
      c.beginPath(); c.arc(x, ey + 6, R * 0.1, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      return;
    }
    if (big) {
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, ey, R * 0.15, R * 0.17, 0, 0, 7); c.fill();
      c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(x + lk, ey + 2, R * 0.06, 0, 7); c.fill();
      return;
    }
    // mata oval hitam vertikal + kilap
    const ew = R * 0.085, eh = R * 0.13;
    c.save();
    const eye = new Path2D(); eye.ellipse(x + lk, ey, ew, eh, 0, 0, Math.PI * 2);
    c.fillStyle = INK; c.fill(eye);
    c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(x + lk - ew * 0.3, ey - eh * 0.4, ew * 0.28, 0, 7); c.fill();
    if (lid > 0) {
      // kelopak: menutup bagian atas mata, warna kulit berbayang + garis kelopak tebal
      c.save(); c.clip(eye);
      c.fillStyle = "#d9cfe0"; c.fillRect(x - ew * 2, ey - eh * 1.2, ew * 4, eh * 2.2 * lid);
      c.restore();
      const ly = ey - eh + eh * 2.2 * lid;
      c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = "round";
      c.beginPath(); c.moveTo(x - ew * 1.5, ly + d * 0); c.quadraticCurveTo(x, ly - 4, x + ew * 1.5, ly + (e === "licik" ? d * 4 : 0)); c.stroke();
    }
    c.restore();
  });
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
    c.save(); c.translate(x, y + lift); c.rotate(a);
    c.beginPath(); c.moveTo(-R * 0.12, 3); c.quadraticCurveTo(0, -6, R * 0.12, 1); c.stroke();
    c.restore();
  });
  // mulut
  const my = cy + R * 0.42, mx = fx + turn * 6;
  c.lineCap = "round"; c.lineJoin = "round";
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
  if (e === "senang" || (p.mouthOpen ?? 0) > 0.5) {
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
  if (p.glasses === "round") {
    c.strokeStyle = INK; c.lineWidth = 6;
    [-1, 1].forEach((d) => { c.beginPath(); c.arc(fx + d * sep, ey, R * 0.19, 0, 7); c.fillStyle = "rgba(170,160,200,0.25)"; c.fill(); c.stroke(); });
    c.beginPath(); c.moveTo(fx - sep + R * 0.19, ey - 4); c.quadraticCurveTo(fx, ey - 14, fx + sep - R * 0.19, ey - 4); c.stroke();
  }
  if (p.sweat) {
    const sx = cx + R * 0.72, sy = cy - R * 0.45;
    const d = new Path2D(); d.moveTo(sx, sy - 30); d.quadraticCurveTo(sx + 22, sy + 6, sx, sy + 14); d.quadraticCurveTo(sx - 22, sy + 6, sx, sy - 30);
    c.fillStyle = "#8ac8f0"; c.fill(d); c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(sx - 5, sy + 2, 4, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke(d);
  }
};

const drawHat = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, light: number) => {
  const hat = p.hat ?? "none";
  if (hat === "none") return;
  const col = p.hatColor ?? "#4a3020";
  if (hat === "bowler") {
    const dome = new Path2D(); dome.moveTo(cx - R * 0.72, cy - R * 0.62); dome.bezierCurveTo(cx - R * 0.8, cy - R * 1.45, cx + R * 0.8, cy - R * 1.45, cx + R * 0.72, cy - R * 0.62); dome.closePath();
    const brim = new Path2D(); brim.ellipse(cx, cy - R * 0.62, R * 1.0, R * 0.14, 0, 0, Math.PI * 2);
    paint(c, brim, col, [cx - R, cy - R * 0.76, cx + R, cy - R * 0.48], light, { cel: 0.3 }); ink(c, brim, 11);
    paint(c, dome, col, [cx - R * 0.8, cy - R * 1.4, cx + R * 0.8, cy - R * 0.6], light, { cel: 0.3 });
    c.save(); c.clip(dome); c.fillStyle = dark(col, 0.45); c.fillRect(cx - R, cy - R * 0.84, R * 2, R * 0.16); c.restore();
    ink(c, dome, 11);
  } else if (hat === "police") {
    const crown = new Path2D(); crown.moveTo(cx - R * 0.9, cy - R * 0.5); crown.bezierCurveTo(cx - R * 1.1, cy - R * 1.25, cx + R * 1.1, cy - R * 1.25, cx + R * 0.9, cy - R * 0.5); crown.closePath();
    paint(c, crown, col, [cx - R, cy - R * 1.2, cx + R, cy - R * 0.5], light, { cel: 0.3 }); ink(c, crown, 11);
    const visor = new Path2D(); visor.ellipse(cx, cy - R * 0.5, R * 0.8, R * 0.12, 0, 0, Math.PI); c.fillStyle = INK; c.fill(visor);
    c.fillStyle = "#e8c050"; c.beginPath(); c.arc(cx, cy - R * 0.78, 13, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  }
};

/** rambut tampak belakang: menutup kepala sampai tengkuk */
const drawHairBack = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number, light: number) => {
  const st = p.hair ?? "cap";
  if (st === "bald") return;
  const col = p.hairColor ?? "#3a2418";
  const low = st === "bob" ? 0.85 : 0.38;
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

export const retroHead = (c: CanvasRenderingContext2D, p: RetroParams, cx: number, cy: number, R: number) => {
  const light = p.light ?? 1;
  const head = headPath(cx, cy, R);
  // kepala putih + bayangan cel lavender tegas di sisi jauh
  c.save(); c.clip(head);
  const g = c.createRadialGradient(cx + light * R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.3);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.7, "#f4f0f2"); g.addColorStop(1, "#e6dee8");
  c.fillStyle = g; c.fillRect(cx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4);
  c.fillStyle = "#cbbfd8";
  c.beginPath(); c.ellipse(cx - light * R * 1.18, cy + R * 0.1, R * 0.55, R * 1.3, light * -0.1, 0, Math.PI * 2); c.fill();
  // bayangan dagu bawah
  c.fillStyle = "rgba(160,140,190,0.35)"; c.beginPath(); c.ellipse(cx, cy + R * 1.05, R * 1.1, R * 0.28, 0, 0, Math.PI * 2); c.fill();
  // kilap tepi sisi terang
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, R * 0.9, light > 0 ? -0.9 : Math.PI + 0.3, light > 0 ? -0.3 : Math.PI + 0.9); c.stroke();
  c.restore();
  if (!p.back) drawFace(c, p, cx, cy, R);
  ink(c, head);
  if (p.back) drawHairBack(c, p, cx, cy, R, light);
  else drawHair(c, p, cx, cy, R, head, light);
  drawHat(c, p, cx, cy, R, light);
};

export const drawRetro = (c: CanvasRenderingContext2D, p: RetroParams) => {
  const r = rig(p);
  const light = p.light ?? 1;
  // bob rambut panjang di belakang badan
  drawLegs(c, p, r);
  drawBody(c, p, r);
  drawArm(c, p, r, "L");
  drawArm(c, p, r, "R");
  c.save();
  if (p.headTilt) { c.translate(r.headCx, r.headCy + r.R); c.rotate(R_(p.headTilt)); c.translate(-r.headCx, -r.headCy - r.R); }
  // bayangan kepala ke badan
  c.save(); c.clip(bodyPath(r)); c.fillStyle = "rgba(60,30,70,0.28)"; c.beginPath(); c.ellipse(r.headCx - light * 8, r.headCy + r.R * 0.98, r.R * 0.85, r.R * 0.3, 0, 0, 7); c.fill(); c.restore();
  retroHead(c, { ...p, light }, r.headCx, r.headCy, r.R);
  c.restore();
};
