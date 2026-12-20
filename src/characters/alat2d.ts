/* ================================================================== */
/* ALAT KERJA 2D untuk tokoh Retro (kanvas 600×1000, garis tinta).    */
/* Sekop, cangkul, sapu, tali timba, tampah, wajan, sutil + partikel  */
/* biji/tanah/air. Alat dua tangan digambar MELEWATI kedua tangan      */
/* (`at` = pegangan atas, `b` = pegangan bawah) sehingga selalu         */
/* tergenggam apa pun posenya. Dipanggil oleh `drawProp` (props2d.ts). */
/* ================================================================== */
import { INK } from "./drawRetro";
import type { Prop } from "./retroMotion";

type P2 = [number, number];
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const len = (v: P2) => Math.hypot(v[0], v[1]);
const unit = (v: P2): P2 => { const l = len(v) || 1; return [v[0] / l, v[1] / l]; };
/** arah gagang: dari `at` ke `b` bila kedua tangan cukup berjauhan, selain itu dari `rot` (lengan bawah) */
const axis = (pr: Prop): P2 => {
  if (pr.b && len([pr.b[0] - pr.at[0], pr.b[1] - pr.at[1]]) > 40) return unit([pr.b[0] - pr.at[0], pr.b[1] - pr.at[1]]);
  const r = pr.rot ?? 0;
  return [-Math.sin(r), Math.cos(r)];
};
/** tegak lurus gagang, mengarah ke belakang-bawah relatif arah hadap (mata cangkul) */
const perpBack = (u: P2, dir: number): P2 => (dir >= 0 ? [-u[1], u[0]] : [u[1], -u[0]]);

const stick = (c: CanvasRenderingContext2D, a: P2, b: P2, w: number, fill: string) => {
  c.save(); c.lineCap = "round";
  c.strokeStyle = INK; c.lineWidth = w + 8; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.strokeStyle = fill; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.restore();
};
const poly = (c: CanvasRenderingContext2D, pts: P2[], fill: string, lw = 7) => {
  c.save(); c.lineJoin = "round"; c.fillStyle = fill; c.strokeStyle = INK; c.lineWidth = lw;
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); c.stroke(); c.restore();
};

/** geometri alat: pangkal & ujung gagang + titik kerja (mata sekop/cangkul, ujung sapu) di kanvas */
export const toolGeom = (pr: Prop): { start: P2; end: P2; tip: P2; u: P2 } | undefined => {
  const z = pr.size ?? 1, dir = pr.dir ?? 1;
  if (pr.kind === "sekop") {
    const u = axis(pr), d = pr.b ? len([pr.b[0] - pr.at[0], pr.b[1] - pr.at[1]]) : 0;
    const end = add(pr.at, u, Math.max(230 * z, d + 60 * z));
    return { start: add(pr.at, u, -26 * z), end, tip: add(end, u, 90 * z), u };
  }
  if (pr.kind === "cangkul") {
    const u = axis(pr), n = perpBack(u, dir);
    const end = add(pr.at, u, 220 * z);
    return { start: add(pr.at, u, -34 * z), end, tip: add(end, n, 100 * z), u };
  }
  if (pr.kind === "sapu") {
    const u = axis(pr), d = pr.b ? len([pr.b[0] - pr.at[0], pr.b[1] - pr.at[1]]) : 0;
    const end = add(pr.at, u, Math.max(250 * z, d + 70 * z));
    return { start: add(pr.at, u, -20 * z), end, tip: add(end, u, 80 * z), u };
  }
  if (pr.kind === "wajan") {
    const u: P2 = [dir, 0];
    return { start: pr.at, end: add(pr.at, u, 62 * z), tip: add(pr.at, [dir * 150 * z, 8 * z]), u };
  }
  if (pr.kind === "sutil") {
    const u = axis(pr);
    return { start: add(pr.at, u, -16 * z), end: add(pr.at, u, 34 * z), tip: add(pr.at, u, 66 * z), u };
  }
  return undefined;
};
/** titik kerja alat (kanvas) — pakai `beanCanvasToWorld` untuk memunculkan debu/cipratan 3D tepat di mata alat */
export const toolTip = (pr: Prop): P2 | undefined => toolGeom(pr)?.tip;

const particles = (c: CanvasRenderingContext2D, pr: Prop, cnt: number, col: string, r0: number, vx0: number, vy0: number, g: number, life: number) => {
  const n = pr.n ?? 0, z = pr.size ?? 1, dir = pr.dir ?? 1;
  if (n < 0 || n > life) return;
  const fade = n > life * 0.7 ? 1 - (n - life * 0.7) / (life * 0.3) : 1;
  c.save(); c.globalAlpha = Math.max(0, fade); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 4;
  for (let i = 0; i < cnt; i++) {
    const k = (i * 0.618) % 1, vx = dir * (vx0 + 6 * k), vy = vy0 + 5 * ((i * 0.37) % 1);
    const x = pr.at[0] + vx * n, y = Math.min(958, pr.at[1] + vy * n + 0.5 * g * n * n);
    const r = (r0 + r0 * 0.5 * ((i * 0.53) % 1)) * z;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); if (r > 6) c.stroke();
  }
  c.restore();
};

/** gambar alat kerja; `true` bila jenisnya ditangani di sini */
export const drawToolProp = (c: CanvasRenderingContext2D, pr: Prop): boolean => {
  const z = pr.size ?? 1, dir = pr.dir ?? 1;
  switch (pr.kind) {
    case "sekop": {
      const g = toolGeom(pr)!; const u = g.u, n: P2 = [-u[1], u[0]];
      stick(c, g.start, g.end, 13 * z, "#a8743e");
      stick(c, add(g.start, n, -22 * z), add(g.start, n, 22 * z), 11 * z, "#7a5230"); // pegangan T
      const neck = add(g.end, u, 10 * z), w = 32 * z;
      poly(c, [add(neck, n, -w * 0.55), add(add(neck, u, 54 * z), n, -w), add(g.tip, n, -w * 0.35), g.tip, add(g.tip, n, w * 0.35), add(add(neck, u, 54 * z), n, w), add(neck, n, w * 0.55)], "#9aa3ae");
      if (pr.on) poly(c, [add(add(neck, u, 30 * z), n, -w * 0.8), add(add(neck, u, 70 * z), n, -w * 0.6), add(add(neck, u, 70 * z), n, w * 0.6), add(add(neck, u, 30 * z), n, w * 0.8)], "#7a5236", 5);
      return true;
    }
    case "cangkul": {
      const g = toolGeom(pr)!; const u = g.u, nb = perpBack(u, dir);
      stick(c, g.start, g.end, 13 * z, "#a8743e");
      const base = add(g.end, u, 8 * z), w = 30 * z;
      poly(c, [add(base, u, -w), add(base, u, w), add(add(g.tip, u, w * 1.25), nb, 0), add(add(g.tip, u, -w * 1.25), nb, 0)], "#8c949e");
      poly(c, [add(base, u, -w * 0.6), add(base, u, w * 0.6), add(add(base, nb, 26 * z), u, w * 0.6), add(add(base, nb, 26 * z), u, -w * 0.6)], "#5c6068", 5);
      return true;
    }
    case "sapu": {
      const g = toolGeom(pr)!; const u = g.u, n: P2 = [-u[1], u[0]];
      stick(c, g.start, g.end, 11 * z, "#c89a5a");
      const a0 = add(g.end, n, -16 * z), a1 = add(g.end, n, 16 * z), b0 = add(g.tip, n, -52 * z), b1 = add(g.tip, n, 52 * z);
      poly(c, [a0, a1, b1, b0], "#3e2c1c");
      c.save(); c.strokeStyle = "#6a4c30"; c.lineWidth = 3;
      for (let i = 1; i < 8; i++) { const k = i / 8; const p0 = add(a0, [a1[0] - a0[0], a1[1] - a0[1]], k), p1 = add(b0, [b1[0] - b0[0], b1[1] - b0[1]], k); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
      c.restore();
      return true;
    }
    case "tali": {
      const a = pr.at, b = pr.b ?? [pr.at[0], pr.at[1] + 120];
      const [hi, lo] = a[1] < b[1] ? [a, b] : [b, a];
      c.save(); c.lineCap = "round"; c.lineJoin = "round";
      const path = () => { c.beginPath(); c.moveTo(hi[0] + dir * 46 * z, -40); c.lineTo(hi[0], hi[1]); c.lineTo(lo[0], lo[1]); c.quadraticCurveTo(lo[0] - dir * 30 * z, lo[1] + 140, lo[0] - dir * 60 * z, 958); };
      c.strokeStyle = INK; c.lineWidth = 13 * z; path(); c.stroke();
      c.strokeStyle = "#d8b070"; c.lineWidth = 6 * z; path(); c.stroke();
      c.restore();
      return true;
    }
    case "tampah": {
      const cx = pr.at[0] + dir * 34 * z, cy = pr.at[1] + 4 * z;
      c.save(); c.fillStyle = "#c89a5a"; c.strokeStyle = INK; c.lineWidth = 7;
      c.beginPath(); c.ellipse(cx, cy, 78 * z, 22 * z, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#ead8a4"; c.beginPath(); c.ellipse(cx, cy - 8 * z, 50 * z, 14 * z, 0, Math.PI, 0); c.fill();
      c.strokeStyle = "#9a7038"; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, cy, 60 * z, 15 * z, 0, 0.2, Math.PI - 0.2); c.stroke();
      c.restore();
      return true;
    }
    case "wajan": {
      const g = toolGeom(pr)!;
      stick(c, g.start, g.end, 12 * z, "#3a2a20");
      const cx = g.tip[0], cy = g.tip[1];
      c.save(); c.fillStyle = "#2c2c32"; c.strokeStyle = INK; c.lineWidth = 7;
      c.beginPath(); c.ellipse(cx, cy, 80 * z, 44 * z, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#4a4a52"; c.beginPath(); c.ellipse(cx, cy, 80 * z, 14 * z, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (pr.on) { c.fillStyle = "#c8873a"; [-40, -8, 26].forEach((dx, i) => { c.beginPath(); c.ellipse(cx + dx * z, cy - 8 * z - (i % 2) * 4, 22 * z, 9 * z, 0.2 * i, 0, Math.PI * 2); c.fill(); c.lineWidth = 3; c.stroke(); }); }
      c.restore();
      return true;
    }
    case "sutil": {
      const g = toolGeom(pr)!; const u = g.u, n: P2 = [-u[1], u[0]];
      stick(c, g.start, g.end, 9 * z, "#8a5a32");
      poly(c, [add(g.end, n, -14 * z), add(g.end, n, 14 * z), add(g.tip, n, 24 * z), add(g.tip, n, -24 * z)], "#b8bcc4", 5);
      return true;
    }
    case "bor": {
      // bor biopori: gagang T (memendek sesuai putaran `rot`), batang lurus ke tanah, mata spiral di bawah
      const top = pr.at, foot = 958, len0 = (pr.n ? 460 : 380) * z; // n=1: mata bor terbenam di tanah
      const bottom: P2 = [top[0], Math.min(foot + 40, top[1] + len0)];
      const w = 46 * z * Math.sin(pr.rot ?? 0), cos = Math.cos(pr.rot ?? 0);
      stick(c, [top[0], top[1] - 8 * z], bottom, 10 * z, "#9aa3ae");
      stick(c, [top[0] - w, top[1]], [top[0] + w, top[1]], 12 * z, cos > 0 ? "#c0392b" : "#962d22");
      const sy = Math.min(bottom[1] - 10, foot - 8);
      if (bottom[1] < foot + 10) {
        // mata spiral terlihat (bor dicabut): gulungan + kompos
        c.save(); c.strokeStyle = INK; c.lineWidth = 5; c.fillStyle = "#b8bcc4";
        for (let i = 0; i < 4; i++) { const y = sy - i * 22 * z; c.beginPath(); c.ellipse(top[0], y, 22 * z, 7 * z, 0.35, 0, Math.PI * 2); c.fill(); c.stroke(); }
        if (pr.on) { c.fillStyle = "#3a2618"; c.beginPath(); c.ellipse(top[0], sy - 30 * z, 26 * z, 44 * z, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          c.fillStyle = "#5a3a22"; [[-10, -50], [8, -20], [-4, 0]].forEach(([dx, dy]) => { c.beginPath(); c.arc(top[0] + dx * z, sy + dy * z, 7 * z, 0, Math.PI * 2); c.fill(); }); }
        c.restore();
      }
      return true;
    }
    case "keranjang": {
      const cx = pr.at[0] + dir * 30 * z, cy = pr.at[1] + 20 * z;
      poly(c, [[cx - 58 * z, cy - 30 * z], [cx + 58 * z, cy - 30 * z], [cx + 44 * z, cy + 36 * z], [cx - 44 * z, cy + 36 * z]], "#b07a3e");
      c.save(); c.strokeStyle = "#7a5028"; c.lineWidth = 3;
      for (let i = 1; i < 4; i++) { const y = cy - 30 * z + i * 16 * z; c.beginPath(); c.moveTo(cx - 54 * z, y); c.lineTo(cx + 54 * z, y); c.stroke(); }
      c.fillStyle = "#6aa84f"; c.strokeStyle = INK; c.lineWidth = 4;
      [[-30, 0], [0, -10], [28, -2]].forEach(([dx, dy], i) => { c.fillStyle = ["#6aa84f", "#f2c230", "#c8873a"][i]; c.beginPath(); c.ellipse(cx + dx * z, cy - 32 * z + dy * z, 18 * z, 10 * z, 0.4 * i, 0, Math.PI * 2); c.fill(); c.stroke(); });
      c.restore();
      return true;
    }
    case "sampah": {
      const n = pr.n ?? 0;
      if (n < 0) { c.save(); c.fillStyle = "#f2c230"; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.ellipse(pr.at[0], pr.at[1] + 6, 20 * z, 9 * z, 0.5, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); return true; }
      // jatuh hampir lurus ke lubang: kulit pisang, sayur, daun
      c.save(); c.strokeStyle = INK; c.lineWidth = 4;
      ["#f2c230", "#6aa84f", "#8a5a32", "#9bc46a"].forEach((col, i) => {
        const x = pr.at[0] + dir * (i - 1.5) * 7 * z, y = Math.min(958, pr.at[1] + 6 + 0.9 * n * n + i * 6);
        if (y >= 958) return;
        c.fillStyle = col; c.beginPath(); c.ellipse(x, y, (16 - i * 2) * z, 8 * z, 0.6 * i + n * 0.2, 0, Math.PI * 2); c.fill(); c.stroke();
      });
      c.restore();
      return true;
    }
    case "balon": {
      // balon: n=0 satu balon dipegang di leher (ikat); n>0 seikat n balon bertali di atas tangan
      const COL = ["#ff6b8a", "#5ab0ff", "#ffd24a", "#7ed87a", "#c58aff", "#ff9a4a"];
      const one = (x: number, y: number, k: number, col: string) => {
        c.save(); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 6;
        c.beginPath(); c.ellipse(x, y - 64 * k, 48 * k, 60 * k, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(x - 8 * k, y - 2 * k); c.lineTo(x + 8 * k, y - 2 * k); c.lineTo(x, y - 10 * k); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.ellipse(x - 16 * k, y - 86 * k, 9 * k, 16 * k, -0.4, 0, Math.PI * 2); c.fill();
        c.restore();
      };
      const n = pr.n ?? 0;
      if (n <= 0) { one(pr.at[0], pr.at[1] - 4 * z, z, COL[0]); return true; }
      const pos: P2[] = Array.from({ length: n }, (_, i) => [pr.at[0] + (i - (n - 1) / 2) * 52 * z + dir * 10, pr.at[1] - 150 * z - (i % 2) * 46 * z]);
      c.save(); c.strokeStyle = INK; c.lineWidth = 3;
      pos.forEach((q) => { c.beginPath(); c.moveTo(pr.at[0], pr.at[1]); c.lineTo(q[0], q[1]); c.stroke(); });
      c.restore();
      pos.forEach((q, i) => one(q[0], q[1], 0.62 * z, COL[i % COL.length]));
      return true;
    }
    case "apar": {
      // tabung merah ditenteng tangan kiri, selang hitam ke corong di tangan kanan
      const h = pr.at, x = h[0], y = h[1] + 14 * z;
      c.save(); c.lineCap = "round"; c.lineJoin = "round";
      if (pr.b) { c.strokeStyle = INK; c.lineWidth = 12 * z; c.beginPath(); c.moveTo(x + dir * 14 * z, y - 6 * z); c.quadraticCurveTo(x + dir * 70 * z, y + 120 * z, pr.b[0], pr.b[1]); c.stroke(); c.strokeStyle = "#2a2a30"; c.lineWidth = 7 * z; c.stroke(); }
      c.restore();
      poly(c, [[x - 30 * z, y + 18 * z], [x + 30 * z, y + 18 * z], [x + 30 * z, y + 200 * z], [x - 30 * z, y + 200 * z]], "#d8342a");
      c.save(); c.fillStyle = "#f4f0e0"; c.strokeStyle = INK; c.lineWidth = 3; c.fillRect(x - 22 * z, y + 70 * z, 44 * z, 60 * z); c.strokeRect(x - 22 * z, y + 70 * z, 44 * z, 60 * z);
      c.fillStyle = "#1c1b22"; c.font = `800 ${16 * z}px PoppinsXB, Arial Black, sans-serif`; c.textAlign = "center"; c.fillText("APAR", x, y + 106 * z); c.restore();
      poly(c, [[x - 12 * z, y], [x + 12 * z, y], [x + 12 * z, y + 20 * z], [x - 12 * z, y + 20 * z]], "#2a2a30", 4);
      poly(c, [[x - 6 * z, y - 18 * z], [x + 34 * z * dir, y - 22 * z], [x + 34 * z * dir, y - 10 * z], [x - 6 * z, y - 4 * z]], "#9aa3ae", 4);
      if (pr.b) poly(c, [[pr.b[0] - 6 * z, pr.b[1] - 10 * z], [pr.b[0] + dir * 40 * z, pr.b[1] - 14 * z], [pr.b[0] + dir * 40 * z, pr.b[1] + 6 * z], [pr.b[0] - 6 * z, pr.b[1] + 10 * z]], "#1c1b22", 4);
      return true;
    }
    case "tangga": {
      // tangga bambu bersandar: dua tiang miring, anak tangga tiap 70 px, ujung atas di genteng
      const x = pr.at[0], y = pr.at[1], top = y - 760 * z, lean = 40 * z * dir;
      c.save(); c.lineCap = "round";
      const rail = (dx: number) => { stick(c, [x + dx, y], [x + dx + lean, top], 14 * z, "#c8a064"); };
      rail(-34 * z); rail(34 * z);
      for (let yy = y - 70 * z; yy > top + 20 * z; yy -= 70 * z) {
        const k = (y - yy) / (y - top), cx = x + lean * k;
        stick(c, [cx - 34 * z, yy], [cx + 34 * z, yy], 10 * z, "#b78a4e");
      }
      c.restore();
      return true;
    }
    case "hape": {
      // ponsel dipegang tegak; layar menyala + tiga garis sinyal bila `on`
      const x = pr.at[0], y = pr.at[1], on = !!pr.on, n = pr.n ?? 0;
      c.save(); c.translate(x, y); c.rotate(dir * -0.12);
      poly(c, [[-26 * z, -88 * z], [26 * z, -88 * z], [26 * z, 8 * z], [-26 * z, 8 * z]], "#23232b", 6);
      c.fillStyle = on ? "#8fe0ff" : "#3a3a46"; c.fillRect(-19 * z, -78 * z, 38 * z, 72 * z);
      if (on) {
        const bars = 1 + Math.min(2, Math.floor((n - 10) / 4));
        c.strokeStyle = INK; c.lineWidth = 3; c.fillStyle = "#ffffff";
        for (let i = 0; i < 3; i++) { const h = (10 + i * 8) * z; if (i < bars) { c.fillRect(-14 * z + i * 10 * z, -34 * z - h, 7 * z, h); c.strokeRect(-14 * z + i * 10 * z, -34 * z - h, 7 * z, h); } }
      }
      c.restore();
      return true;
    }
    case "semprot": particles(c, pr, 9, "#f4f8ff", 9, 7, -2, 0.15, 14); return true;
    case "biji": particles(c, pr, 11, "#ecd89a", 5, 5, -7, 0.75, 24); return true;
    case "tanah": particles(c, pr, 6, "#7a5236", 11, 0.5, -12, 1.2, 22); return true;
    case "air": particles(c, pr, 8, "#9ad4ff", 7, 4, -9, 1.0, 20); return true;
    default: return false;
  }
};
