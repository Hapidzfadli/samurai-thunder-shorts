/* Tokoh kartun garis tebal (kepala putih, badan kacang, kaki/tangan garis) digambar di kanvas.
   Satuan "du" = piksel acuan pada bingkai 576×1024 (lihat SPEK.md §3). Tinggi total 292 du. */
export const DU = 3;               // piksel kanvas per du
export const CW = 190, CH = 310;   // ukuran kanvas dalam du
export const TOTAL_DU = 292;

export type Mulut = "gigi" | "garis" | "miring" | "senyum" | "o";
export type Pose = {
  kind: "brit" | "german";
  flip?: boolean;
  spread: number;                  // lebar kaki (du) di telapak
  lean: number;                    // condong badan (derajat)
  lHand: [number, number];         // posisi tangan kiri (du, relatif tengah, 0 = puncak topi)
  rHand: [number, number];
  tool?: { type: "kapak" | "kapakBawah" | "lampu"; ang?: number; at?: [number, number] };
  brow: number;                    // + marah (V), − sedih
  browL?: number;                  // alis kiri terpisah (alis naik)
  lid: number;                     // 0 terbuka … 1 tertutup
  blink: number;                   // 0..1
  look: number;                    // arah pandang -1..1
  mulut: Mulut;
  tilt?: number;                   // miring kepala (derajat)
  bob?: number;                    // naik-turun badan (du)
};

const OUT = "#2a1f18", LEG = "#1d1411";

const P = (c: CanvasRenderingContext2D, pts: [number, number][]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };

const arm = (c: CanvasRenderingContext2D, sx: number, sy: number, hx: number, hy: number, out: number) => {
  const mx = (sx + hx) / 2 + out, my = (sy + hy) / 2 + 8;
  c.strokeStyle = LEG; c.lineWidth = 4; c.lineCap = "round";
  c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx, my, hx, hy); c.stroke();
  c.fillStyle = LEG; c.beginPath(); c.arc(hx, hy, 4.6, 0, Math.PI * 2); c.fill();
};

const brit = (c: CanvasRenderingContext2D, bodyY: number) => {
  // badan khaki zaitun-kuning
  const g = c.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, "#c9ad48"); g.addColorStop(0.6, "#b39a3c"); g.addColorStop(1, "#795f3e");
  c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = 3.4;
  c.beginPath(); c.roundRect(-34.5, bodyY, 69, 88, [26, 26, 20, 20]); c.fill(); c.stroke();
  c.lineWidth = 2; c.strokeStyle = "#43291c";
  for (const x of [-22, 6]) { c.strokeRect(x, bodyY + 10, 16, 20); c.beginPath(); c.moveTo(x, bodyY + 16); c.lineTo(x + 16, bodyY + 16); c.stroke(); }
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-1, bodyY + 22 + i * 14, 2.1, 0, Math.PI * 2); c.fillStyle = "#43291c"; c.fill(); }
  c.fillStyle = "#43291c"; c.fillRect(-34, bodyY + 52, 68, 3);   // ikat pinggang
  for (let i = 0; i < 5; i++) { c.strokeRect(-31 + i * 12.6, bodyY + 52, 9, 13); }
  c.fillStyle = "#43291c"; c.fillRect(-3, bodyY + 55, 6, 5);
};
const german = (c: CanvasRenderingContext2D, bodyY: number) => {
  const g = c.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, "#8a827c"); g.addColorStop(0.6, "#736c68"); g.addColorStop(1, "#56504c");
  c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = 3.4;
  c.beginPath(); c.roundRect(-33, bodyY, 66, 88, [24, 24, 18, 18]); c.fill(); c.stroke();
  c.fillStyle = "#2c1915"; c.fillRect(-33, bodyY + 40, 66, 5);            // ikat pinggang hitam
  c.fillStyle = "#2c1915"; c.fillRect(-18, bodyY + 38, 11, 14); c.fillRect(7, bodyY + 38, 11, 14); // kantong amunisi
  c.fillStyle = "#b9a35a"; c.fillRect(-3, bodyY + 40, 6, 5);               // gesper
  c.strokeStyle = "#2c1915"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-18, bodyY + 4); c.lineTo(-18, bodyY + 24); c.moveTo(18, bodyY + 4); c.lineTo(18, bodyY + 24); c.stroke(); // jahitan dada
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, bodyY + 10 + i * 9, 1.8, 0, Math.PI * 2); c.fillStyle = "#2c1915"; c.fill(); }
};

const topiBrit = (c: CanvasRenderingContext2D) => {
  c.fillStyle = "#8b7b49"; c.strokeStyle = "#41331f"; c.lineWidth = 3.6;
  c.beginPath(); c.ellipse(0, 31, 53, 11, -0.05, 0, Math.PI * 2); c.fill(); c.stroke();           // pinggiran
  c.fillStyle = "#74713f";
  c.beginPath(); c.moveTo(-36, 30); c.bezierCurveTo(-38, 2, 38, 2, 36, 30); c.bezierCurveTo(12, 40, -12, 40, -36, 30); c.fill(); c.stroke(); // kubah
  c.fillStyle = "#a89a5c"; c.beginPath(); c.ellipse(-8, 13, 14, 5, -0.3, 0, Math.PI * 2); c.fill();  // sorot
  c.fillStyle = "#d4b860"; c.beginPath(); c.arc(8, 24, 3.6, 0, Math.PI * 2); c.fill();             // lencana
};
const helmJerman = (c: CanvasRenderingContext2D) => {
  c.fillStyle = "#7b7a74"; c.strokeStyle = "#2a1f1c"; c.lineWidth = 3.6;
  c.beginPath(); c.moveTo(-47, 40); c.bezierCurveTo(-50, -2, 50, -2, 47, 40); c.bezierCurveTo(30, 50, -30, 50, -47, 40); c.fill(); c.stroke(); // kubah
  c.fillStyle = "#6a6862"; c.beginPath(); c.ellipse(0, 39, 52, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();      // tepi
  c.fillStyle = "#9a948c"; c.beginPath(); c.ellipse(-12, 14, 16, 6, -0.25, 0, Math.PI * 2); c.fill();           // sorot
  c.fillStyle = "#4c4a46"; c.beginPath(); c.arc(-34, 28, 3, 0, Math.PI * 2); c.arc(34, 28, 3, 0, Math.PI * 2); c.fill(); // ventilasi
  c.fillStyle = "#4c4a46"; c.fillRect(-4, 2, 8, 10);                                                              // jambul
};

const kepala = (c: CanvasRenderingContext2D, p: Pose) => {
  const hy = p.kind === "brit" ? 56 : 58, off = p.look * 5;
  const g = c.createRadialGradient(-10, hy - 10, 8, 4, hy, 44); g.addColorStop(0, "#fffdf0"); g.addColorStop(0.7, "#fffbe4"); g.addColorStop(1, "#ebd7c5");
  c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = 3.6;
  c.beginPath(); c.ellipse(0, hy, 40, 36, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  // mata
  const ey = hy + 1, lidY = 3 + (1 - p.lid) * 0, close = Math.max(p.lid, p.blink);
  c.strokeStyle = OUT; c.fillStyle = OUT; c.lineCap = "round";
  for (const sx of [-1, 1]) {
    const ex = sx * 14 + off;
    if (close > 0.85) { c.lineWidth = 3.2; c.beginPath(); c.moveTo(ex - 7, ey + 2); c.lineTo(ex + 7, ey + 2); c.stroke(); }
    else {
      c.fillStyle = "#fff"; c.lineWidth = 2.4; c.beginPath(); c.ellipse(ex, ey, 5.6, 6 * (1 - close * 0.75), 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = OUT; c.beginPath(); c.arc(ex + p.look * 2, ey + 1 + close * 2, 2.6, 0, Math.PI * 2); c.fill();
      if (p.lid > 0.05) { c.fillStyle = "#fffbe4"; c.beginPath(); c.rect(ex - 9, ey - 10, 18, 4 + p.lid * 9); c.fill(); c.lineWidth = 3; c.beginPath(); c.moveTo(ex - 8, ey - 6 + p.lid * 9); c.lineTo(ex + 8, ey - 6 + p.lid * 9); c.stroke(); }
    }
    // alis
    const ang = (sx < 0 ? p.brow : p.browL ?? p.brow) * Math.PI / 180;
    c.lineWidth = 4.6; c.beginPath();
    const bx = ex, by = ey - 14 - (sx > 0 && p.browL !== undefined ? 3 : 0);
    c.moveTo(bx - 9, by + Math.sin(-sx * ang) * 9); c.lineTo(bx + 9, by - Math.sin(-sx * ang) * 9); c.stroke();
  }
  // hidung kecil
  c.lineWidth = 2.4; c.beginPath(); c.moveTo(off + 1, hy + 6); c.lineTo(off + 5, hy + 12); c.lineTo(off + 1, hy + 13); c.stroke();
  // mulut
  const my = hy + 22;
  c.lineWidth = 3;
  if (p.mulut === "gigi") {
    c.fillStyle = "#fff"; c.beginPath(); c.roundRect(off - 14, my - 8, 28, 15, 4); c.fill(); c.stroke();
    c.lineWidth = 1.6; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(off - 14 + i * 7, my - 8); c.lineTo(off - 14 + i * 7, my + 7); c.stroke(); }
    c.beginPath(); c.moveTo(off - 14, my - 0.5); c.lineTo(off + 14, my - 0.5); c.stroke();
  } else if (p.mulut === "garis") { c.beginPath(); c.moveTo(off - 8, my); c.lineTo(off + 8, my + 1); c.stroke(); }
  else if (p.mulut === "miring") { c.beginPath(); c.moveTo(off - 9, my + 2); c.quadraticCurveTo(off + 2, my + 4, off + 14, my - 5); c.stroke(); }
  else if (p.mulut === "senyum") { c.beginPath(); c.moveTo(off - 14, my - 3); c.quadraticCurveTo(off, my + 12, off + 14, my - 3); c.stroke(); }
  else { c.beginPath(); c.ellipse(off, my, 4.5, 5.5, 0, 0, Math.PI * 2); c.stroke(); }
};

const alat = (c: CanvasRenderingContext2D, p: Pose) => {
  if (!p.tool) return;
  const [ax, ay] = p.tool.at ?? p.rHand;
  if (p.tool.type === "kapak") {
    const a = (p.tool.ang ?? 0) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = 112;
    const sx = ax - dx * 26, sy = ay - dy * 26, ex = ax + dx * (L - 26), ey = ay + dy * (L - 26);
    c.strokeStyle = "#a07a3c"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.save(); c.translate(ex, ey); c.rotate(a); c.fillStyle = "#4a4d57"; c.strokeStyle = OUT; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-5, -3); c.lineTo(-24, -12); c.lineTo(-24, 14); c.lineTo(-5, 8); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#c2c8d4"; c.beginPath(); c.moveTo(-24, -10); c.lineTo(-24, 12); c.lineTo(-20, 10); c.lineTo(-20, -8); c.fill(); c.restore();
  } else if (p.tool.type === "kapakBawah") {
    const x = ax + 2; c.strokeStyle = "#b8893e"; c.lineWidth = 5; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, ay - 6); c.lineTo(x, ay + 124); c.stroke();
    c.fillStyle = "#4a4d57"; c.strokeStyle = OUT; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(x - 4, ay + 118); c.lineTo(x - 22, ay + 112); c.lineTo(x - 22, ay + 136); c.lineTo(x - 4, ay + 130); c.closePath(); c.fill(); c.stroke();
  } else {
    c.fillStyle = "#ffd96a"; c.strokeStyle = "#3b2a1a"; c.lineWidth = 2.4;
    c.beginPath(); c.roundRect(ax - 8, ay + 3, 16, 22, 4); c.fill(); c.stroke();
    c.strokeStyle = "#3b2a1a"; c.beginPath(); c.arc(ax, ay + 3, 6, Math.PI, 0); c.stroke();
    const gl = c.createRadialGradient(ax, ay + 14, 2, ax, ay + 14, 34); gl.addColorStop(0, "rgba(255,225,130,.55)"); gl.addColorStop(1, "rgba(255,225,130,0)");
    c.fillStyle = gl; c.fillRect(ax - 36, ay - 20, 72, 70);
  }
};

export const gambarTokoh = (cv: HTMLCanvasElement, p: Pose) => {
  const c = cv.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(DU, 0, 0, DU, 0, 0); c.translate(CW / 2, 8);
  if (p.flip) { c.scale(-1, 1); }
  const bob = p.bob ?? 0, bodyY = 82 + bob;
  // kaki
  c.strokeStyle = LEG; c.lineWidth = 5; c.lineCap = "round";
  const lean = p.lean * Math.PI / 180;
  const hipY = bodyY + 86;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 12, hipY); c.quadraticCurveTo(s * (14 + p.spread * 0.25), hipY + 60, s * (p.spread * 0.5 + 6), TOTAL_DU - 2); c.stroke(); }
  // lengan belakang & badan & kepala (dengan condong)
  c.save(); c.translate(0, bodyY + 86); c.rotate(lean); c.translate(0, -(bodyY + 86));
  arm(c, -31, bodyY + 18, p.lHand[0], p.lHand[1], -10);
  (p.kind === "brit" ? brit : german)(c, bodyY);
  c.save(); c.translate(0, bodyY + 4); c.rotate(((p.tilt ?? 0) * Math.PI) / 180); c.translate(0, -(bodyY + 4)); c.translate(0, bob);
  kepala(c, p); (p.kind === "brit" ? topiBrit : helmJerman)(c);
  c.restore();
  arm(c, 31, bodyY + 18, p.rHand[0], p.rHand[1], 10);
  c.restore();
  alat(c, p);
};
