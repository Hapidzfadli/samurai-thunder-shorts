/* ================================================================== */
/* Tekstur lukis prosedural gaya Retro (dinding, lantai, jendela,     */
/* jam, kalender, jadwal kereta, peta, foto, beton, seng, langit LA). */
/* ================================================================== */
import { INK, grain, label, rnd, sweep } from "../engine/primitives";

export const drawWall = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#f2c99a");
  g.addColorStop(1, "#e6a979");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(190,110,70,0.28)";
  c.lineWidth = 3;
  for (let x = -h; x < w + h; x += 64) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + h, h);
    c.stroke();
    c.beginPath();
    c.moveTo(x, h);
    c.lineTo(x + h, 0);
    c.stroke();
  }
  c.fillStyle = "rgba(255,240,210,0.5)";
  for (let x = 0; x < w; x += 64)
    for (let y = 32; y < h; y += 64) {
      c.beginPath();
      c.arc(x + 32, y, 4, 0, 7);
      c.fill();
    }
  sweep(c, w, h, "#fff0d8", 80, 7);
  sweep(c, w, h, "#a8603c", 40, 9);
  c.strokeStyle = "rgba(90,50,30,0.35)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(w * 0.82, h * 0.1);
  c.lineTo(w * 0.84, h * 0.18);
  c.lineTo(w * 0.83, h * 0.26);
  c.lineTo(w * 0.86, h * 0.31);
  c.stroke();
  c.fillStyle = "rgba(140,80,40,0.12)";
  c.beginPath();
  c.ellipse(w * 0.15, h * 0.08, 60, 26, 0.2, 0, 7);
  c.fill();
  grain(c, w, h, 0.08, 11);
};

export const drawWainscot = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#2f7d78";
  c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 48) {
    c.fillStyle = "rgba(0,0,0,0.12)";
    c.fillRect(x, 0, 4, h);
    c.fillStyle = "rgba(255,255,255,0.08)";
    c.fillRect(x + 4, 0, 3, h);
  }
  c.fillStyle = "#c98a3a";
  c.fillRect(0, 0, w, 10);
  sweep(c, w, h, "#9fe0d0", 30, 13);
  grain(c, w, h, 0.1, 15);
  c.fillStyle = "rgba(60,30,10,0.25)";
  c.fillRect(w * 0.3, h * 0.75, 70, 18);
};

export const drawFloor = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const r = rnd(21);
  const ph = 42;
  for (let y = 0; y < h; y += ph) {
    let x = -r() * 200;
    while (x < w) {
      const L = 160 + r() * 220;
      const t = r();
      c.fillStyle = `rgb(${150 + t * 40},${86 + t * 26},${52 + t * 16})`;
      c.fillRect(x, y, L, ph);
      c.strokeStyle = "rgba(70,35,15,0.25)";
      c.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(x + 6, y + 8 + k * 8 + r() * 3);
        c.bezierCurveTo(x + L * 0.3, y + 6 + k * 8, x + L * 0.6, y + 12 + k * 8, x + L - 6, y + 8 + k * 8);
        c.stroke();
      }
      c.fillStyle = "#5a2e18";
      c.fillRect(x + L - 2, y, 3, ph);
      x += L;
    }
    c.fillStyle = "#5a2e18";
    c.fillRect(0, y, w, 3);
  }
  sweep(c, w, h, "#ffd0a0", 60, 23);
  grain(c, w, h, 0.1, 25);
};

export const drawRug = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#b8442e";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#e9b04a";
  c.fillRect(18, 18, w - 36, h - 36);
  c.fillStyle = "#2f6f6a";
  c.fillRect(34, 34, w - 68, h - 68);
  c.fillStyle = "#e9b04a";
  for (let i = 0; i < 6; i++) {
    const cx = w * (0.15 + i * 0.14);
    c.beginPath();
    c.moveTo(cx, h * 0.3);
    c.lineTo(cx + 30, h * 0.5);
    c.lineTo(cx, h * 0.7);
    c.lineTo(cx - 30, h * 0.5);
    c.closePath();
    c.fill();
  }
  c.fillStyle = "#f3e2c0";
  c.beginPath();
  c.arc(w / 2, h / 2, 26, 0, 7);
  c.fill();
  grain(c, w, h, 0.16, 27);
};

export const drawView = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#6c5aa8");
  g.addColorStop(0.35, "#e87a8c");
  g.addColorStop(0.62, "#ffb36a");
  g.addColorStop(0.75, "#ffd890");
  g.addColorStop(1, "#e8a060");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const cloud = (x: number, y: number, s: number, col: string) => {
    c.fillStyle = col;
    [
      [0, 0, 1],
      [0.8, -0.2, 0.8],
      [-0.8, 0.05, 0.75],
      [1.5, 0.1, 0.55],
      [-1.4, 0.15, 0.5],
    ].forEach(([dx, dy, k]) => {
      c.beginPath();
      c.ellipse(x + dx * s, y + dy * s, s * k, s * k * 0.55, 0, 0, 7);
      c.fill();
    });
  };
  cloud(w * 0.25, h * 0.2, 60, "rgba(255,190,200,0.75)");
  cloud(w * 0.7, h * 0.32, 80, "rgba(255,200,170,0.7)");
  cloud(w * 0.5, h * 0.12, 40, "rgba(250,170,190,0.6)");
  const sg = c.createRadialGradient(w * 0.62, h * 0.6, 10, w * 0.62, h * 0.6, 200);
  sg.addColorStop(0, "rgba(255,250,220,1)");
  sg.addColorStop(0.25, "rgba(255,230,160,0.8)");
  sg.addColorStop(1, "rgba(255,200,120,0)");
  c.fillStyle = sg;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#c87a78";
  c.beginPath();
  c.moveTo(0, h * 0.7);
  c.lineTo(w * 0.08, h * 0.62);
  c.lineTo(w * 0.22, h * 0.62);
  c.lineTo(w * 0.28, h * 0.7);
  c.lineTo(w * 0.78, h * 0.7);
  c.lineTo(w * 0.82, h * 0.6);
  c.lineTo(w * 0.95, h * 0.6);
  c.lineTo(w, h * 0.66);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.fill();
  const r = rnd(31);
  for (let i = 0; i < 14; i++) {
    const bw = 40 + r() * 70;
    const bh = 60 + r() * 220;
    const bx = i * (w / 14) + r() * 20;
    const t = r();
    c.fillStyle = t > 0.5 ? "#d9906e" : "#c77d6a";
    c.fillRect(bx, h * 0.78 - bh, bw, bh + h * 0.3);
    c.fillStyle = "rgba(255,230,170,0.85)";
    for (let yy = h * 0.78 - bh + 10; yy < h * 0.8; yy += 18) for (let xx = bx + 6; xx < bx + bw - 8; xx += 14) if (r() > 0.45) c.fillRect(xx, yy, 7, 9);
    c.fillStyle = "rgba(60,30,40,0.25)";
    c.fillRect(bx + bw - 10, h * 0.78 - bh, 10, bh + h * 0.3);
  }
  c.fillStyle = "#e7b07a";
  c.fillRect(w * 0.44, h * 0.3, 70, h * 0.6);
  c.fillStyle = "#ff6a5a";
  c.font = "bold 34px Georgia";
  c.textAlign = "center";
  "OASIS".split("").forEach((ch, i) => c.fillText(ch, w * 0.44 + 35, h * 0.36 + i * 40));
  const palm = (x: number, y: number, s: number) => {
    c.strokeStyle = "#5a3048";
    c.lineWidth = 6 * s;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 10 * s, y - 80 * s, x + 4 * s, y - 160 * s);
    c.stroke();
    c.fillStyle = "#5a3048";
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.5;
      c.beginPath();
      c.ellipse(x + 4 * s + Math.cos(a) * 40 * s, y - 160 * s + Math.sin(a) * 18 * s + 10 * s, 46 * s, 9 * s, a, 0, 7);
      c.fill();
    }
  };
  palm(w * 0.12, h, 1.4);
  palm(w * 0.9, h, 1.2);
  palm(w * 0.32, h * 0.96, 0.8);
  c.fillStyle = "#6a3a48";
  c.fillRect(w * 0.72, h * 0.84, 18, 120);
  c.fillRect(w * 0.72 - 24, h * 0.88, 24, 10);
  c.fillRect(w * 0.72 - 24, h * 0.84, 10, 40);
  c.fillRect(w * 0.72 + 18, h * 0.9, 22, 10);
  c.fillRect(w * 0.72 + 30, h * 0.86, 10, 40);
  grain(c, w, h, 0.06, 33);
};

export const drawClock = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#f6ead2";
  c.fillRect(0, 0, w, h);
  c.fillStyle = INK;
  c.font = "bold 30px Georgia";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    c.fillText(String(i), w / 2 + Math.cos(a) * w * 0.38, h / 2 + Math.sin(a) * h * 0.38);
  }
  c.lineCap = "round";
  c.strokeStyle = INK;
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(w / 2, h / 2);
  c.lineTo(w / 2 + w * 0.2, h / 2 + h * 0.05);
  c.stroke();
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(w / 2, h / 2);
  c.lineTo(w / 2 - w * 0.05, h / 2 - h * 0.32);
  c.stroke();
  c.strokeStyle = "#d84a2a";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(w / 2, h / 2);
  c.lineTo(w / 2 + w * 0.1, h / 2 + h * 0.3);
  c.stroke();
};

export const drawCalendar = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#fbf3e2";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#d8573a";
  c.fillRect(0, 0, w, h * 0.3);
  c.fillStyle = "#fff";
  c.font = "bold 46px Georgia";
  c.textAlign = "center";
  c.fillText("JULI 1964", w / 2, h * 0.2);
  c.fillStyle = "#5a3a2a";
  c.font = "22px Georgia";
  for (let i = 0; i < 31; i++) {
    const x = 30 + (i % 7) * ((w - 60) / 7);
    const y = h * 0.38 + Math.floor(i / 7) * 50;
    c.fillText(String(i + 1), x + 20, y + 20);
    if (i === 12) {
      c.strokeStyle = "#d8573a";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x + 20, y + 13, 22, 0, 7);
      c.stroke();
    }
  }
  grain(c, w, h, 0.1, 43);
};

export const drawPaper = (seed: number) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#f8f0dc";
  c.fillRect(0, 0, w, h);
  const r = rnd(seed);
  c.fillStyle = "#3a4a7a";
  c.font = "bold 22px monospace";
  for (let y = 40; y < h - 20; y += 30) {
    c.fillText(String(Math.floor(r() * 90000 + 10000)), 20, y);
    c.fillStyle = "rgba(90,70,60,0.5)";
    c.fillRect(110, y - 10, w * 0.5 * r() + 40, 4);
    c.fillStyle = "#3a4a7a";
  }
  c.fillStyle = "rgba(160,100,40,0.15)";
  c.beginPath();
  c.arc(w * 0.75, h * 0.7, 40, 0, 7);
  c.fill();
};

export const drawCert = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#3a2a1a";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#f4e6c4";
  c.fillRect(24, 24, w - 48, h - 48);
  c.fillStyle = "#8a3a1a";
  c.font = "bold 40px Georgia";
  c.textAlign = "center";
  c.fillText("PIAGAM", w / 2, 100);
  c.font = "italic 24px Georgia";
  c.fillStyle = "#5a3a2a";
  c.fillText("Hitungan Paling Rapi", w / 2, 150);
  c.fillText("Tahun 1963", w / 2, 185);
  c.fillStyle = "#d8a030";
  c.beginPath();
  c.arc(w / 2, h - 90, 34, 0, 7);
  c.fill();
  c.fillStyle = "#c83a2a";
  c.fillRect(w / 2 - 20, h - 70, 12, 50);
  c.fillRect(w / 2 + 8, h - 70, 12, 50);
};

export const drawBoard = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#a87444";
  c.fillRect(0, 0, w, h);
  grain(c, w, h, 0.3, 51);
  const r = rnd(53);
  const cols = ["#fff3a8", "#ffd0d8", "#cfe8ff", "#f8f0dc"];
  const pts: [number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const x = 30 + r() * (w - 150);
    const y = 30 + r() * (h - 150);
    c.save();
    c.translate(x + 50, y + 50);
    c.rotate((r() - 0.5) * 0.3);
    c.fillStyle = cols[i % 4];
    c.fillRect(-50, -50, 100 + r() * 40, 90 + r() * 30);
    c.fillStyle = "#3a3a5a";
    c.font = "bold 26px monospace";
    c.fillText(String(Math.floor(r() * 99)), -36, -6);
    c.fillStyle = "rgba(60,60,90,0.5)";
    c.fillRect(-36, 10, 60, 4);
    c.fillRect(-36, 22, 40, 4);
    c.restore();
    c.fillStyle = "#d83a2a";
    c.beginPath();
    c.arc(x + 50, y + 8, 7, 0, 7);
    c.fill();
    pts.push([x + 50, y + 8]);
  }
  c.strokeStyle = "#c8282a";
  c.lineWidth = 3;
  c.beginPath();
  pts.slice(0, 5).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

export const drawCabinetLabel = (t: string) => label(t, "#f4ead0", "#3a2a1a", "bold 40px monospace", "#b08a3a");

export const drawTimetable = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#1f3a34";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#c9a04a";
  c.lineWidth = 10;
  c.strokeRect(5, 5, w - 10, h - 10);
  c.fillStyle = "#f0d890";
  c.font = "bold 46px Georgia";
  c.textAlign = "center";
  c.fillText("JADWAL KERETA", w / 2, 70);
  c.font = "30px monospace";
  c.textAlign = "left";
  [
    ["06:15", "GEELONG", "P1"],
    ["07:40", "BALLARAT", "P2"],
    ["09:05", "SEYMOUR", "P3"],
    ["11:30", "BENDIGO", "P1"],
    ["13:10", "SWAN HILL", "P4"],
    ["15:45", "ALBURY", "P2"],
  ].forEach((r, i) => {
    c.fillStyle = i === 2 ? "#ff8a6a" : "#f6ead2";
    c.fillText(r[0], 40, 140 + i * 56);
    c.fillText(r[1], 190, 140 + i * 56);
    c.fillText(r[2], w - 110, 140 + i * 56);
  });
  grain(c, w, h, 0.12, 31);
};

export const drawMap = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#e9d9a8";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#9ac4d8";
  c.fillRect(8, 8, w - 16, h - 16);
  c.fillStyle = "#9bbf7a";
  const blob = (x: number, y: number, rx: number, ry: number) => {
    c.beginPath();
    c.ellipse(w * x, h * y, w * rx, h * ry, 0.3, 0, 7);
    c.fill();
  };
  blob(0.2, 0.35, 0.12, 0.2);
  blob(0.5, 0.3, 0.1, 0.16);
  blob(0.62, 0.35, 0.12, 0.2);
  blob(0.82, 0.72, 0.1, 0.1);
  blob(0.3, 0.75, 0.07, 0.12);
  c.strokeStyle = "#d8483a";
  c.setLineDash([10, 8]);
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(w * 0.82, h * 0.72);
  c.quadraticCurveTo(w * 0.6, h * 0.1, w * 0.48, h * 0.28);
  c.stroke();
  c.setLineDash([]);
  [
    [0.48, 0.28],
    [0.82, 0.72],
  ].forEach(([x, y]) => {
    c.fillStyle = "#d8283a";
    c.beginPath();
    c.arc(w * x, h * y, 14, 0, 7);
    c.fill();
    c.strokeStyle = "#22160f";
    c.lineWidth = 4;
    c.stroke();
  });
  c.fillStyle = "#22160f";
  c.font = "bold 28px Georgia";
  c.fillText("WALES", w * 0.38, h * 0.2);
  c.fillText("MELBOURNE", w * 0.58, h * 0.86);
  grain(c, w, h, 0.1, 33);
};

export const drawPhoto = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#cfe0ea";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#a8c8a0";
  c.fillRect(0, h * 0.68, w, h * 0.32);
  c.fillStyle = "#e8735c";
  c.beginPath();
  c.ellipse(w * 0.5, h * 0.78, w * 0.26, h * 0.3, 0, 0, 7);
  c.fill();
  c.fillStyle = "#f6f0f0";
  c.beginPath();
  c.arc(w * 0.5, h * 0.4, w * 0.2, 0, 7);
  c.fill();
  c.strokeStyle = "#22160f";
  c.lineWidth = 5;
  c.stroke();
  c.fillStyle = "#4a3020";
  c.beginPath();
  c.arc(w * 0.5, h * 0.33, w * 0.21, Math.PI, 0);
  c.fill();
  c.fillStyle = "#22160f";
  [-1, 1].forEach((d) => {
    c.beginPath();
    c.arc(w * 0.5 + d * w * 0.07, h * 0.4, 4, 0, 7);
    c.fill();
  });
  c.beginPath();
  c.arc(w * 0.5, h * 0.46, w * 0.07, 0.2, Math.PI - 0.2);
  c.stroke();
};

export const drawConcrete = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#b8a8a4";
  c.fillRect(0, 0, w, h);
  const r = rnd(41);
  c.strokeStyle = "rgba(70,50,60,0.4)";
  c.lineWidth = 4;
  for (let x = 0; x <= w; x += w / 4) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, h);
    c.stroke();
  }
  for (let y = 0; y <= h; y += h / 4) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  for (let i = 0; i < 14; i++) {
    c.fillStyle = `rgba(60,40,40,${0.08 + r() * 0.1})`;
    c.beginPath();
    c.ellipse(r() * w, r() * h, 20 + r() * 50, 10 + r() * 24, r() * 3, 0, 7);
    c.fill();
  }
  c.fillStyle = "#f0c860";
  c.fillRect(w * 0.48, 0, w * 0.04, h);
  sweep(c, w, h, "#fff0e0", 40, 43);
  grain(c, w, h, 0.14, 45);
};

export const drawCorrug = (c: CanvasRenderingContext2D, w: number, h: number) => {
  for (let x = 0; x < w; x += 24) {
    c.fillStyle = (x / 24) % 2 ? "#c9bfa8" : "#d8cfb8";
    c.fillRect(x, 0, 24, h);
  }
  c.fillStyle = "rgba(60,40,30,0.25)";
  for (let i = 0; i < 10; i++) {
    const r = rnd(50 + i);
    c.fillRect(r() * w, r() * h, 6 + r() * 10, 60 + r() * 120);
  }
  grain(c, w, h, 0.16, 51);
};

export const drawLAView = (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#5a9ae0");
  g.addColorStop(0.6, "#bfe0f4");
  g.addColorStop(1, "#f6ead0");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#fff";
  [
    [0.2, 0.2],
    [0.65, 0.28],
    [0.85, 0.12],
  ].forEach(([x, y]) => {
    [0, 40, -40].forEach((dx, i) => {
      c.beginPath();
      c.ellipse(w * x + dx, h * y + (i ? 8 : 0), 56 - i * 6, 26, 0, 0, 7);
      c.fill();
    });
  });
  c.fillStyle = "#c8a070";
  c.fillRect(0, h * 0.78, w, h * 0.22);
  [
    [0.15, 1.0],
    [0.5, 0.8],
    [0.85, 1.1],
  ].forEach(([x, s]) => {
    c.strokeStyle = "#6a4a2a";
    c.lineWidth = 12 * s;
    c.beginPath();
    c.moveTo(w * x, h * 0.82);
    c.quadraticCurveTo(w * x + 14, h * 0.55, w * x + 6, h * 0.34);
    c.stroke();
    c.fillStyle = "#2f7a42";
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      c.beginPath();
      c.ellipse(w * x + 6 + Math.cos(a) * 50 * s, h * 0.34 + Math.sin(a) * 16 * s, 54 * s, 9 * s, a, 0, 7);
      c.fill();
    }
  });
};
