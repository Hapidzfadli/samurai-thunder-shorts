/* Gambar tokoh 2D garis tebal (meniru gambar tangan klip acuan). Koordinat = piksel crop 3× dari klip asli
   (lihat SPEK.md); titik asal gambar = tengah ATAS badan (leher). Semua posisi anggota badan relatif terhadap leher. */

export type Kind = "german" | "brit";
export type Wajah = "tenang" | "marah" | "miring" | "senyum" | "o";
export type Pose2 = {
  kind: Kind;
  head: [number, number];          // pusat kepala relatif leher
  tilt: number;                    // miring kepala (derajat)
  lArm?: [number, number, number, number, number, number, number, number] | null; // kubik P0..P3 (x,y) relatif leher; null = tersembunyi
  rArm?: [number, number, number, number, number, number, number, number] | null;
  lLeg: [number, number, number, number, number, number];   // kuadrat/kubik: pangkal, kontrol, kaki
  rLeg: [number, number, number, number, number, number];
  wajah: Wajah;
  lid?: number;                    // 0..1 kelopak turun
  look?: number;                   // arah pandang -1..1
  hats?: number;                   // miring topi (derajat)
  tool?: { type: "kapak"; handle: [number, number, number, number]; kepala?: [number, number, number] } | null; // gagang a→b ; kepala (x,y,sudut)
  lampu?: [number, number] | null;  // posisi lampu minyak (pegangan)
  kerah?: boolean;
};

const INK = "#2a1b16";
const W_BODY = 6, W_LIMB = 9;

const goyang = (x: number, y: number, k: number) => [Math.sin(x * 0.045 + y * 0.03 + k) * 1.6, Math.cos(y * 0.05 - x * 0.02 + k * 1.7) * 1.6];
const titikKurva = (pts: number[], t: number): [number, number] => {
  const u = 1 - t;
  if (pts.length === 4) return [pts[0] + (pts[2] - pts[0]) * t, pts[1] + (pts[3] - pts[1]) * t];
  if (pts.length === 6) return [u * u * pts[0] + 2 * u * t * pts[2] + t * t * pts[4], u * u * pts[1] + 2 * u * t * pts[3] + t * t * pts[5]];
  return [u * u * u * pts[0] + 3 * u * u * t * pts[2] + 3 * u * t * t * pts[4] + t * t * t * pts[6], u * u * u * pts[1] + 3 * u * u * t * pts[3] + 3 * u * t * t * pts[5] + t * t * t * pts[7]];
};
const path = (c: CanvasRenderingContext2D, pts: number[]) => {
  // garis tangan: dipecah jadi ruas pendek + getaran halus supaya tidak mulus seperti vektor
  const n = 18; c.beginPath();
  for (let i = 0; i <= n; i++) {
    const [x, y] = titikKurva(pts, i / n); const [dx, dy] = goyang(x, y, pts[0] * 0.01);
    if (i === 0) c.moveTo(x, y); else c.lineTo(x + dx, y + dy);
  }
};

const garis = (c: CanvasRenderingContext2D, pts: number[], w = W_LIMB, col = INK) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; path(c, pts); c.stroke();
};
/** kaki/lengan: garis dengan ujung membulat, sedikit menipis ke ujung */
const anggota = (c: CanvasRenderingContext2D, pts: number[], w = W_LIMB) => {
  const n = 90; c.fillStyle = INK;
  for (let i = 0; i < n; i++) {
    const [x, y] = titikKurva(pts, i / n); const [dx, dy] = goyang(x, y, 3);
    c.beginPath(); c.arc(x + dx, y + dy, (w / 2) * (1.15 - 0.45 * (i / n)), 0, 7); c.fill();
  }
};
const titik = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.fillStyle = INK; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
};

const bean = (c: CanvasRenderingContext2D, w: number, wb: number, h: number, r1: number, r2: number) => {
  c.beginPath();
  c.moveTo(-w / 2 + r1, 0); c.lineTo(w / 2 - r1, 0); c.quadraticCurveTo(w / 2, 0, w / 2, r1 * 1.1);
  c.lineTo(wb / 2, h - r2); c.quadraticCurveTo(wb / 2, h, wb / 2 - r2, h);
  c.lineTo(-wb / 2 + r2, h); c.quadraticCurveTo(-wb / 2, h, -wb / 2, h - r2);
  c.lineTo(-w / 2, r1 * 1.1); c.quadraticCurveTo(-w / 2, 0, -w / 2 + r1, 0); c.closePath();
};

const rect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string | null, lw = 4, r = 4) => {
  c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); }
};

/** cahaya golden hour: sisi kiri-atas hangat, sisi kanan-bawah lavender */
const cahayaBadan = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.save(); c.clip();
  const g = c.createLinearGradient(-w / 2, 0, w / 2, h * 0.7);
  g.addColorStop(0, "rgba(255,214,150,0.28)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(92,78,150,0.34)");
  c.fillStyle = g; c.fillRect(-w, -20, w * 2, h + 40); c.restore();
};

/* --------------------------------------------------------------- badan */
const badanBrit = (c: CanvasRenderingContext2D) => {
  const g = c.createLinearGradient(-82, 0, 82, 0); g.addColorStop(0, "#e6b448"); g.addColorStop(0.45, "#cf9f35"); g.addColorStop(1, "#98701a");
  bean(c, 166, 150, 218, 42, 70); c.fillStyle = g; c.fill(); cahayaBadan(c, 166, 218); bean(c, 166, 150, 218, 42, 70); c.strokeStyle = INK; c.lineWidth = W_BODY; c.lineJoin = "round"; c.stroke();
  // saku dada + kancing + plaket
  rect(c, -57, 10, 38, 55, null, 4, 3); garis(c, [-57, 26, -19, 26], 3);
  rect(c, 23, 6, 40, 50, null, 4, 3); garis(c, [23, 21, 63, 21], 3);
  for (const [x, y] of [[8, 22], [8, 72], [10, 128]]) { c.beginPath(); c.arc(x, y, 8, 0, 7); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }
  garis(c, [10, 85, 10, 210], 3);
  // ikat pinggang: deret kantong amunisi
  for (let i = 0; i < 7; i++) { const x = -74 + i * 24; rect(c, x, 124, 21, 32, null, 3.5, 2); c.beginPath(); c.arc(x + 10.5, 146, 4, 0, 7); c.stroke(); }
  garis(c, [-76, 122, 96, 122], 3.5);
  // saku bawah
  rect(c, -57, 166, 45, 34, null, 4, 3); c.beginPath(); c.arc(-25, 182, 8, 0, 7); c.lineWidth = 4; c.stroke();
  rect(c, 53, 168, 40, 30, null, 4, 3); c.beginPath(); c.arc(28, 190, 8, 0, 7); c.stroke();
};
const badanJerman = (c: CanvasRenderingContext2D) => {
  const g = c.createLinearGradient(-75, 0, 75, 0); g.addColorStop(0, "#8b857d"); g.addColorStop(0.5, "#7c7872"); g.addColorStop(1, "#5f5b58");
  bean(c, 140, 150, 268, 46, 62); c.fillStyle = g; c.fill(); cahayaBadan(c, 140, 268); bean(c, 140, 150, 268, 46, 62); c.strokeStyle = INK; c.lineWidth = W_BODY; c.lineJoin = "round"; c.stroke();
  garis(c, [-8, 18, -8, 140], 3, "#4a4642");                         // kelim tengah dada
  // ikat pinggang: kantong hitam + gesper perak
  rect(c, -66, 140, 28, 28, "#0a0605", 3, 2); rect(c, -62, 146, 8, 14, "#2c2422", 0); rect(c, -50, 146, 8, 14, "#2c2422", 0);
  rect(c, -34, 150, 38, 26, "#b3a59c", 4, 3); rect(c, -28, 156, 26, 14, "#8b7d75", 3, 2);
  rect(c, 7, 136, 14, 32, "#0a0605", 3, 2); rect(c, 23, 136, 14, 32, "#0a0605", 3, 2); rect(c, 39, 136, 14, 32, "#0a0605", 3, 2);
  // saku kecil bawah
  rect(c, -60, 190, 28, 26, "#8d8780", 4, 3); c.beginPath(); c.arc(-46, 203, 6, 0, 7); c.fillStyle = "#1b1311"; c.fill();
  rect(c, 3, 188, 28, 26, "#8d8780", 4, 3); c.beginPath(); c.arc(17, 201, 6, 0, 7); c.fill();
};

/* --------------------------------------------------------------- kepala */
const kulit = (c: CanvasRenderingContext2D, rx: number, ry: number, cx = 0, cy = 0) => {
  const g = c.createRadialGradient(cx - rx * 0.35, cy - ry * 0.25, ry * 0.15, cx, cy, rx * 1.1);
  g.addColorStop(0, "#fffdf0"); g.addColorStop(0.6, "#fff6e0"); g.addColorStop(1, "#f6dcc0");
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  const sh = c.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); sh.addColorStop(0, "rgba(255,225,170,0.25)"); sh.addColorStop(0.55, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(120,100,170,0.28)");
  c.fillStyle = sh; c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  c.fillStyle = "rgba(255,150,130,0.22)"; c.beginPath(); c.ellipse(cx - rx * 0.5, cy + ry * 0.35, 20, 12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(cx + rx * 0.55, cy + ry * 0.3, 20, 12, 0, 0, 7); c.fill();
  c.restore();
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.strokeStyle = INK; c.lineWidth = W_BODY; c.stroke();
};

const mataSetengah = (c: CanvasRenderingContext2D, x: number, y: number, tilt: number, w: number, look: number) => {
  c.save(); c.translate(x, y); c.rotate(tilt);
  garis(c, [-w / 2, 0, w / 2, -2], 10);                                       // kelopak tebal
  c.fillStyle = INK; c.beginPath(); c.ellipse(look * 4, 13, 4.5, 5, 0, 0, 7); c.fill();   // pupil kecil di bawah kelopak
  c.restore();
};

const wajahJerman = (c: CanvasRenderingContext2D, p: Pose2) => {
  const lk = p.look ?? 0;
  mataSetengah(c, -33, -22, 0.05, 52, lk); mataSetengah(c, 29, -17, 0.12, 50, lk);
  c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = "round";
  c.beginPath(); c.moveTo(-14, 20); c.lineTo(-19, 33); c.lineTo(-7, 33); c.stroke();      // hidung kecil
  if (p.wajah === "senyum") { c.lineWidth = 5; c.beginPath(); c.moveTo(-26, 52); c.quadraticCurveTo(0, 74, 30, 48); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.rect(-14, 54, 30, 6); c.fill(); }
  else if (p.wajah === "o") { c.lineWidth = 4; c.beginPath(); c.ellipse(-6, 40, 6, 8, 0, 0, 7); c.stroke(); }
  else { c.lineWidth = 4; c.beginPath(); c.moveTo(-14, 42); c.quadraticCurveTo(-4, 34, 8, 40); c.stroke(); }
};
const wajahBrit = (c: CanvasRenderingContext2D, p: Pose2) => {
  const lk = p.look ?? 0;
  if (p.wajah === "marah") {
    garis(c, [-56, -44, -6, -22], 11); garis(c, [10, -36, 62, -60], 11);                  // alis V
    for (const [x, y, t] of [[-22, -14, 0.2], [36, -28, -0.2]] as [number, number, number][]) { c.save(); c.translate(x, y); c.rotate(t); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 3, 17, 8, 0, 0, 7); c.fill(); titik(c, lk * 4, 3, 5); garis(c, [-20, -5, 20, -5], 8); c.restore(); }
    c.save(); c.translate(27, 16); c.rotate(-0.17); rect(c, -32, -19, 64, 38, "#fffdf2", 6, 10);
    for (let i = 1; i < 4; i++) garis(c, [-32 + i * 16, -17, -32 + i * 16, 17], 2.5); garis(c, [-30, 0, 30, 0], 2.5); c.restore();
  } else {
    garis(c, [-62, -30, -10, -19], 11); garis(c, [6, -42, 50, -36], 12);                   // kelopak tebal + alis naik
    c.fillStyle = INK; c.beginPath(); c.ellipse(-34 + lk * 4, -8, 4.5, 4.5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(28 + lk * 4, -12, 4.5, 4.5, 0, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(-40, 30); c.quadraticCurveTo(-14, 46, 8, 24); c.stroke();
  }
};

const topiBrit = (c: CanvasRenderingContext2D, tilt: number, bx: number, by: number, ry: number, dome: number) => {
  c.save(); c.rotate(tilt);
  c.beginPath(); c.ellipse(bx, by, 164, ry, 0, 0, Math.PI * 2);
  const gb = c.createLinearGradient(bx - 160, 0, bx + 160, 0); gb.addColorStop(0, "#a09040"); gb.addColorStop(1, "#6f6430"); c.fillStyle = gb; c.fill(); c.strokeStyle = INK; c.lineWidth = W_BODY; c.stroke();
  c.beginPath(); c.moveTo(bx - 98, by + 2); c.bezierCurveTo(bx - 98, by - dome * 1.35, bx + 98, by - dome * 1.35, bx + 98, by + 2); c.bezierCurveTo(bx + 50, by + ry * 0.8, bx - 50, by + ry * 0.8, bx - 98, by + 2); c.closePath();
  const gd = c.createLinearGradient(bx - 100, by - dome, bx + 100, by); gd.addColorStop(0, "#a49848"); gd.addColorStop(1, "#6a6230"); c.fillStyle = gd; c.fill(); c.stroke();
  garis(c, [bx - 150, by - 8, bx - 40, by + ry - 6], 4); garis(c, [bx - 150, by + 6, bx - 40, by + ry + 8], 3);
  c.restore();
};
const helmJerman = (c: CanvasRenderingContext2D, tilt: number) => {
  c.save(); c.rotate(tilt);
  c.beginPath();
  c.moveTo(-150, -50); c.bezierCurveTo(-150, -115, -110, -165, -40, -183); c.bezierCurveTo(30, -200, 110, -185, 142, -128);
  c.bezierCurveTo(152, -100, 158, -70, 160, -50); c.lineTo(187, 20); c.lineTo(140, 4);
  c.bezierCurveTo(110, -26, 60, -50, 0, -56); c.bezierCurveTo(-50, -62, -100, -64, -138, -50); c.closePath();
  const g = c.createLinearGradient(-140, -190, 160, -20); g.addColorStop(0, "#a09a8d"); g.addColorStop(0.5, "#8a8478"); g.addColorStop(1, "#6a6460");
  c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = W_BODY + 1; c.lineJoin = "round"; c.stroke();
  garis(c, [-120, -76, 0, -58, 130, -62], 6);          // pita tepi
  c.beginPath(); c.arc(124, -116, 10, 0, 7); c.fillStyle = "#8a847c"; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); titik(c, 124, -116, 3.5);
  c.restore();
};

const lampu = (c: CanvasRenderingContext2D, x: number, y: number) => {
  const g = c.createRadialGradient(x, y + 50, 4, x, y + 50, 120); g.addColorStop(0, "rgba(255,225,120,.55)"); g.addColorStop(1, "rgba(255,225,120,0)");
  c.fillStyle = g; c.fillRect(x - 130, y - 70, 260, 260);
  garis(c, [x, y, x, y + 14], 5);
  rect(c, x - 20, y + 14, 40, 60, "#ffd66a", 5, 6); rect(c, x - 24, y + 8, 48, 12, "#3b2a1a", 4, 3); rect(c, x - 22, y + 70, 44, 10, "#3b2a1a", 4, 3);
};

/* --------------------------------------------------------------- gambar utama */
export const gambar2d = (c: CanvasRenderingContext2D, p: Pose2) => {
  const brit = p.kind === "brit";
  // kaki
  anggota(c, p.lLeg); anggota(c, p.rLeg);
  // lengan belakang & alat
  const lengan = (a: Pose2["lArm"]) => { if (!a) return; anggota(c, a); titik(c, a[6], a[7], brit ? 14 : 18); };
  lengan(p.lArm);
  if (p.tool) {
    const [x1, y1, x2, y2] = p.tool.handle;
    garis(c, [x1, y1, x2, y2], 22, INK); garis(c, [x1, y1, x2, y2], 12, "#d6a24a");
    if (p.tool.kepala) { const [kx, ky, ka] = p.tool.kepala; c.save(); c.translate(kx, ky); c.rotate(ka); c.beginPath(); c.moveTo(-8, -10); c.lineTo(-44, -26); c.lineTo(-44, 26); c.lineTo(-8, 14); c.closePath(); c.fillStyle = "#26242a"; c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.restore(); }
  }
  // badan
  (brit ? badanBrit : badanJerman)(c);
  // kepala
  c.save(); c.translate(p.head[0], p.head[1]); c.rotate((p.tilt * Math.PI) / 180);
  if (!brit) { c.beginPath(); c.ellipse(-143, -33, 20, 28, 0, 0, 7); c.fillStyle = "#fff0d6"; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); }
  if (brit) { kulit(c, 105, 105); (wajahBrit)(c, p); topiBrit(c, ((p.hats ?? 0) * Math.PI) / 180, p.wajah === "marah" ? -8 : 14, p.wajah === "marah" ? -78 : -70, p.wajah === "marah" ? 38 : 24, p.wajah === "marah" ? 92 : 78); }
  else { kulit(c, 128, 108); wajahJerman(c, p); helmJerman(c, ((p.hats ?? 0) * Math.PI) / 180); }
  c.restore();
  const arm2 = (a: Pose2["rArm"]) => { if (!a) return; anggota(c, a); titik(c, a[6], a[7], brit ? 14 : 18); };
  arm2(p.rArm);
  if (p.lampu) lampu(c, p.lampu[0], p.lampu[1]);
};

/* pose acuan (koordinat relatif leher, dari crop 3×) */
export const REF_JERMAN: Pose2 = {
  kind: "german", head: [-27, -104], tilt: 0, wajah: "tenang", look: 0,
  lArm: [-75, 43, -140, 60, -175, 160, -172, 250], rArm: [73, 43, 120, 58, 147, 148, 143, 228],
  lLeg: [-45, 262, -92, 440, -95, 628],
  rLeg: [25, 262, 30, 450, 45, 628],
};
export const REF_BRIT_MARAH: Pose2 = {
  kind: "brit", head: [-57, -90], tilt: -4, wajah: "marah", look: 0.2, hats: -17,
  lArm: null, rArm: [83, 20, 125, -50, 123, -60, 123, -108],
  lLeg: [-22, 215, -80, 400, -172, 610], rLeg: [73, 220, 140, 300, 203, 610],
  tool: { type: "kapak", handle: [138, -45, 92, -335], kepala: [92, -335, -0.2] },
};
export const REF_BRIT_TENANG: Pose2 = {
  kind: "brit", head: [13, -100], tilt: 4, wajah: "tenang", look: 0.2, hats: 14,
  lArm: null, rArm: [68, 40, 20, 100, -40, 150, -92, 165],
  lLeg: [-12, 225, -50, 400, -152, 570], rLeg: [33, 220, 60, 400, 86, 585],
  tool: { type: "kapak", handle: [-88, 150, -85, 640], kepala: [-85, 640, 0] },
};
