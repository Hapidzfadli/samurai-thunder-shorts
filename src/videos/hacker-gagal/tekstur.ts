/* Tekstur kanvas bernoda/aus untuk lantai & dinding ("ketidaksempurnaan alami"): bercak, goresan, garis air, ubin. */
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
const rr = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** dinding/lantai kotor: warna dasar + bercak lembut + garis air vertikal + goresan; kontras halus agar tak mengganggu tokoh */
export const grime = (base: string, seed: number, o: { tiles?: number; streak?: number; scuff?: number; dark?: string } = {}): Draw => (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const tiles = o.tiles ?? 0;
  if (tiles) {
    c.strokeStyle = "rgba(0,0,0,0.22)"; c.lineWidth = 3;
    for (let i = 0; i <= tiles; i++) { c.beginPath(); c.moveTo((i * w) / tiles, 0); c.lineTo((i * w) / tiles, h); c.stroke(); c.beginPath(); c.moveTo(0, (i * h) / tiles); c.lineTo(w, (i * h) / tiles); c.stroke(); }
    for (let i = 0; i < tiles * tiles; i++) { c.fillStyle = `rgba(255,255,255,${0.025 + rr(seed + i) * 0.05})`; c.fillRect(((i % tiles) * w) / tiles + 3, (Math.floor(i / tiles) * h) / tiles + 3, w / tiles - 6, h / tiles - 6); }
  }
  for (let i = 0; i < 26; i++) { // bercak noda lembut
    const x = rr(seed + i * 3) * w, y = rr(seed + i * 5) * h, r = 30 + rr(seed + i * 7) * 130;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${0.06 + rr(seed + i) * 0.12})`); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < (o.streak ?? 14); i++) { // garis air/noda turun
    const x = rr(seed + i * 11) * w, y0 = rr(seed + i * 13) * h * 0.5, len = 60 + rr(seed + i * 17) * h * 0.5;
    const g = c.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, "rgba(0,0,0,0.14)"); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x, y0, 2 + rr(seed + i) * 5, len);
  }
  c.strokeStyle = "rgba(255,255,255,0.10)"; c.lineWidth = 2; // goresan terang
  for (let i = 0; i < (o.scuff ?? 22); i++) { const x = rr(seed + i * 19) * w, y = rr(seed + i * 23) * h, a = rr(seed + i * 29) * 3.14; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (14 + rr(seed + i) * 50), y + Math.sin(a) * (14 + rr(seed + i) * 50)); c.stroke(); }
  const v = c.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.8); // sudut lebih gelap
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, o.dark ?? "rgba(0,0,0,0.38)");
  c.fillStyle = v; c.fillRect(0, 0, w, h);
};

/** papan kayu lantai hangat (ruang tengah) */
export const kayu = (base: string, seed: number): Draw => (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const n = 10;
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${rr(seed + i) > 0.5 ? "255,220,170" : "60,30,10"},${0.04 + rr(seed + i * 3) * 0.08})`; c.fillRect(0, (i * h) / n, w, h / n);
    c.fillStyle = "rgba(40,20,5,0.35)"; c.fillRect(0, (i * h) / n, w, 2);
    for (let k = 0; k < 7; k++) { c.strokeStyle = "rgba(60,30,10,0.12)"; c.lineWidth = 1.5; const y = (i * h) / n + rr(seed + i * 9 + k) * (h / n); c.beginPath(); c.moveTo(rr(seed + k) * w * 0.4, y); c.bezierCurveTo(w * 0.3, y + 3, w * 0.6, y - 3, w * (0.6 + rr(seed + k + i) * 0.4), y + 1); c.stroke(); }
  }
};
