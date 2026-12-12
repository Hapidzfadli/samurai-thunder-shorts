/* ================================================================== */
/* DUNIA "LUBANG BIOPORI" — satu halaman rumah kampung (rumah di -Z,   */
/* got di z=6, jalan kampung di z≈7.5). Lubang biopori satu baris di   */
/* z=1.5. Penampang tanah (kanvas animasi) di bidang z=1.5 untuk sains. */
/* Fakta: LRB Ø±10 cm, dalam ±100 cm, jarak 50–100 cm, tidak melewati   */
/* muka air tanah; diisi sampah organik → fauna tanah membuat biopori.  */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { blotch, canvasTex, clamp01, lerp, rnd, smooth } from "../uji-acuan/kit";

export const HX = [-1.6, -0.8, 0, 0.8, 1.6]; // x lubang biopori (jarak 0,8 m)
export const HZ = 1.5;
export const GOT_Z = 6.0;
const col = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k));

/* ---------------------------------------------------------------- tanah: rumput luas + halaman tanah padat */
export const Halaman: React.FC<{ wet: number; rumput?: boolean }> = ({ wet, rumput = true }) => {
  const grass = useMemo(() => canvasTex(512, 512, (c) => { c.fillStyle = "#a3b65c"; c.fillRect(0, 0, 512, 512); blotch(c, 220, ["#8fa84c", "#b5c46a", "#97ad52", "#c2cc78"], 8, 40, 3, 0.4); }, [60, 60]), []);
  const dirt = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = "#c9a573"; c.fillRect(0, 0, 512, 512);
    blotch(c, 160, ["#bd9866", "#d8b788", "#b08a5a"], 6, 28, 5, 0.4); blotch(c, 140, ["#8c7a5a", "#e2c79c"], 2, 6, 7, 0.6);
    c.strokeStyle = "rgba(110,80,50,0.45)"; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { let x = rnd(i) * 512, y = rnd(i + 50) * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd(i * 9 + k) - 0.5) * 60; y += (rnd(i * 7 + k) - 0.5) * 60; c.lineTo(x, y); } c.stroke(); }
  }, [3, 2.6]), []);
  const road = useMemo(() => canvasTex(512, 512, (c) => { c.fillStyle = "#b9a58a"; c.fillRect(0, 0, 512, 512); blotch(c, 200, ["#a8957a", "#c8b498", "#9a8a72"], 4, 20, 9, 0.45); }, [20, 1.2]), []);
  const tint = col("#ffffff", "#8c96a0", wet * 0.8);
  return (
    <group>
      {rumput && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow><planeGeometry args={[300, 300]} /><meshStandardMaterial map={grass} color={tint} roughness={0.95} /></mesh>}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 1.0]} receiveShadow><planeGeometry args={[12, 9.6]} /><meshStandardMaterial map={dirt} color={tint} roughness={0.92 - wet * 0.45} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 7.6]} receiveShadow><planeGeometry args={[60, 2.2]} /><meshStandardMaterial map={road} color={tint} roughness={0.9 - wet * 0.4} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- got beton di depan halaman; `level` 0..1.2 (>1 meluap) */
export const Got: React.FC<{ level: number; f: number }> = ({ level, f }) => (
  <group position={[0, 0, GOT_Z]}>
    {[-0.32, 0.32].map((z) => <mesh key={z} position={[0, 0.0, z]} castShadow receiveShadow><boxGeometry args={[40, 0.18, 0.12]} /><meshStandardMaterial color="#a8a49a" roughness={0.85} /></mesh>)}
    <mesh position={[0, -0.3, 0]}><boxGeometry args={[40, 0.05, 0.56]} /><meshStandardMaterial color="#4a4438" roughness={1} /></mesh>
    {level > 0.01 && (
      <mesh position={[0, -0.3 + Math.min(1.2, level) * 0.38 + Math.sin(f * 0.2) * 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, level > 1 ? 1.4 : 0.52]} />
        <meshStandardMaterial color="#7a8a72" roughness={0.08} metalness={0.2} transparent opacity={0.86} />
      </mesh>
    )}
  </group>
);

/* ---------------------------------------------------------------- genangan air di halaman: `amount` 0..1, riak hujan */
export const Genangan: React.FC<{ amount: number; f: number; rain: number }> = ({ amount, f, rain }) => {
  if (amount < 0.01) return null;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02 + amount * 0.05, 1.3]} receiveShadow>
        <planeGeometry args={[11.6 * (0.55 + 0.45 * amount), 8.6 * (0.55 + 0.45 * amount)]} />
        <meshStandardMaterial color="#8aa4ae" roughness={0.04} metalness={0.25} transparent opacity={0.78 * smooth(amount * 2)} depthWrite={false} />
      </mesh>
      {rain > 0.05 && Array.from({ length: 26 }, (_, i) => {
        const per = 22 + Math.floor(rnd(i) * 14), t = ((f + rnd(i + 3) * per) % per) / per;
        const x = (rnd(i + 11 + Math.floor((f + rnd(i + 3) * per) / per) * 7) - 0.5) * 9, z = 1.3 + (rnd(i + 29 + Math.floor((f + rnd(i + 3) * per) / per) * 5) - 0.5) * 7;
        return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.08 + amount * 0.05, z]} scale={0.05 + t * 0.25}><ringGeometry args={[0.82, 1, 24]} /><meshBasicMaterial color="#e8f4f8" transparent opacity={(1 - t) * 0.7 * rain} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- lubang biopori: bibir paralon, isi sampah, pusaran air */
export const Lubang: React.FC<{ x: number; open: number; fill: number; swirl: number; f: number; kompos?: number }> = ({ x, open, fill, swirl, f, kompos = 0 }) => {
  if (open < 0.01) return null;
  const r = 0.055 * smooth(open);
  return (
    <group position={[x, 0, HZ]}>
      <mesh position={[0, 0.03, 0]} castShadow><cylinderGeometry args={[r + 0.018, r + 0.018, 0.06, 20, 1, true]} /><meshStandardMaterial color="#e6e6e0" roughness={0.5} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.059, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r, r + 0.018, 20]} /><meshStandardMaterial color="#f4f4ee" roughness={0.5} /></mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[r, 20]} /><meshBasicMaterial color={kompos > 0.5 ? "#3a2618" : "#120c08"} /></mesh>
      {/* gundukan tanah hasil bor */}
      <mesh position={[0.2, 0, -0.12]} scale={[0.14 * open, 0.06 * open, 0.1 * open]}><sphereGeometry args={[1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#6e4e32" roughness={1} /></mesh>
      {fill > 0.01 && [["#f2c230", 0.02, 0.01], ["#6aa84f", -0.02, -0.01], ["#8a5a32", 0.0, 0.025], ["#9bc46a", -0.015, 0.02]].map(([c, dx, dz], i) => (
        <mesh key={i} position={[dx as number, 0.03 + 0.02 * fill, dz as number]} rotation={[0.3 * i, i, 0.5]} scale={[0.028 * fill, 0.01, 0.016 * fill]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={c as string} roughness={0.8} /></mesh>
      ))}
      {swirl > 0.01 && [0, 1, 2].map((k) => (
        <mesh key={k} position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, f * 0.25 + k * 2.1]} scale={0.1 + k * 0.08 + 0.04 * Math.sin(f * 0.2 + k)}>
          <ringGeometry args={[0.7, 1, 24, 1, 0, Math.PI * 1.2]} />
          <meshBasicMaterial color="#e8f6fa" transparent opacity={0.65 * swirl * (1 - k * 0.25)} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- bor biopori 3D (berdiri di tanah, untuk pengenalan alat) */
export const Bor3D: React.FC<{ position: Vec3; rotY?: number; tilt?: number }> = ({ position, rotY = 0, tilt = 0 }) => (
  <group position={position} rotation={[0, rotY, tilt]}>
    <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.012, 0.012, 1.1, 10]} /><meshStandardMaterial color="#9aa3ae" metalness={0.6} roughness={0.35} /></mesh>
    <mesh position={[0, 1.17, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.018, 0.018, 0.42, 10]} /><meshStandardMaterial color="#c0392b" roughness={0.5} /></mesh>
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[0, 0.06 + i * 0.045, 0]} rotation={[Math.PI / 2 - 0.3, 0, i * 1.3]} castShadow><torusGeometry args={[0.042, 0.008, 6, 18, Math.PI * 1.6]} /><meshStandardMaterial color="#b8bcc4" metalness={0.6} roughness={0.3} /></mesh>
    ))}
  </group>
);

/* ---------------------------------------------------------------- sampah dapur jatuh ke lubang (3D) */
export const SampahJatuh: React.FC<{ f: number; t0: number; x: number; from?: number }> = ({ f, t0, x, from = 0.55 }) => {
  const t = (f - t0) / 30;
  if (t < 0 || t > 0.6) return null;
  return (
    <group>
      {["#f2c230", "#6aa84f", "#8a5a32", "#9bc46a", "#e07a3a"].map((c, i) => {
        const tt = Math.max(0, t - i * 0.03), y = from - 0.5 * 9.8 * tt * tt * 0.6;
        if (y < 0.03) return null;
        return <mesh key={i} position={[x + (rnd(i + t0) - 0.5) * 0.06, y, HZ + (rnd(i * 3 + t0) - 0.5) * 0.06]} rotation={[tt * 9 + i, i, tt * 5]} scale={[0.035, 0.012, 0.022]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={c} roughness={0.8} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- PENAMPANG TANAH (kanvas animasi di bidang z = HZ) */
export type Penampang = {
  holes: number[]; // kedalaman tiap lubang 0..1 (m)
  fill: number[]; // isi sampah 0..1 tiap lubang
  flood: number; // air menggenang di atas (0..1)
  padat: number; // lapisan atas padat (arsir + panah air tertahan)
  worms: number; // cacing & rayap tampil
  tunnels: number; // pertumbuhan terowongan biopori 0..1
  water: number; // aliran air meresap 0..1
  ruler: number; // penggaris 1 m
  airTanah: number; // label air tanah
  borX: number | null; // posisi bor yang sedang masuk
  borD: number; // kedalaman bor (m)
  label: number; // label "BIOPORI"
  kompos: number; // sampah → kompos
};
const PW = 2048, PH = 820, X0 = -2.4, X1 = 2.4, Y0 = -1.75, Y1 = 0.2;
const px = (x: number) => ((x - X0) / (X1 - X0)) * PW;
const py = (y: number) => ((Y1 - y) / (Y1 - Y0)) * PH;
const TUN = Array.from({ length: 70 }, (_, i) => {
  const h = i % 5, x0 = HX[h], d = 0.15 + rnd(i) * 0.8, ang = (rnd(i + 7) - 0.5) * 2.6 + (rnd(i + 3) > 0.5 ? Math.PI : 0);
  const pts: [number, number][] = [[x0 + (ang > 1.5 || ang < -1.5 ? -0.05 : 0.05), -d]];
  let a = ang;
  for (let k = 0; k < 6; k++) { a += (rnd(i * 13 + k) - 0.5) * 0.9; const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(a) * 0.07, p[1] + Math.sin(a) * 0.04 - 0.01]); }
  return { pts, born: rnd(i + 99) };
});
const drawPenampang = (c: CanvasRenderingContext2D, S: Penampang, f: number) => {
  const g = c.createLinearGradient(0, 0, 0, PH);
  g.addColorStop(0, "#8a6440"); g.addColorStop(0.45, "#6e4c30"); g.addColorStop(1, "#4e3622");
  c.fillStyle = g; c.fillRect(0, 0, PW, PH);
  // langit tipis di atas permukaan (agar tepi atas terbaca)
  c.fillStyle = "rgba(0,0,0,0)"; c.clearRect(0, 0, PW, py(0.0));
  // butiran & batu
  for (let i = 0; i < 260; i++) { c.fillStyle = ["#5a3e26", "#a07a52", "#7a5838", "#3e2a1a"][i % 4]; c.beginPath(); c.arc(rnd(i) * PW, py(0) + rnd(i + 300) * (PH - py(0)), 2 + rnd(i + 600) * 7, 0, 7); c.fill(); }
  // lapisan padat atas
  if (S.padat > 0.01) {
    c.save(); c.globalAlpha = S.padat; c.fillStyle = "#9c7a52"; c.fillRect(0, py(0), PW, py(-0.22) - py(0));
    c.strokeStyle = "#5a3e26"; c.lineWidth = 4; for (let x = -100; x < PW; x += 34) { c.beginPath(); c.moveTo(x, py(0)); c.lineTo(x + 70, py(-0.22)); c.stroke(); }
    c.fillStyle = "#1c1b22"; c.font = "800 64px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.fillText("PADAT", px(0.0), py(-0.15));
    c.restore();
  }
  // air tanah
  c.save(); c.fillStyle = "#3e6a8c"; c.globalAlpha = 0.85; c.fillRect(0, py(-1.42), PW, PH - py(-1.42));
  c.globalAlpha = 1; c.strokeStyle = "#9ad4ff"; c.lineWidth = 5;
  c.beginPath(); for (let x = 0; x <= PW; x += 16) c.lineTo(x, py(-1.42) + Math.sin(x * 0.02 + f * 0.15) * 5); c.stroke();
  if (S.airTanah > 0.01) { c.globalAlpha = S.airTanah; c.fillStyle = "#ffffff"; c.font = "800 62px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "right"; c.fillText("AIR TANAH", PW - 30, py(-1.6)); }
  c.restore();
  // terowongan biopori (tumbuh)
  if (S.tunnels > 0.01) {
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    TUN.forEach((t) => {
      if (S.holes[TUN.indexOf(t) % 5] < 0.5) return;
      const k = clamp01((S.tunnels - t.born * 0.7) / 0.3); if (k <= 0) return;
      const n = Math.max(2, Math.round(t.pts.length * k));
      c.strokeStyle = "#2a1a10"; c.lineWidth = 9; c.beginPath(); t.pts.slice(0, n).forEach(([x, y], i) => (i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y)))); c.stroke();
      if (S.water > 0.01) { c.strokeStyle = `rgba(120,200,255,${0.85 * S.water})`; c.lineWidth = 4; c.setLineDash([10, 14]); c.lineDashOffset = -f * 2.2; c.stroke(); c.setLineDash([]); }
    });
    c.restore();
  }
  // lubang + isi
  HX.forEach((x, i) => {
    const d = S.holes[i]; if (d < 0.01) return;
    const w = px(x + 0.055) - px(x - 0.055);
    c.fillStyle = "#140c06"; c.fillRect(px(x) - w / 2, py(0), w, py(-d) - py(0));
    const fl = S.fill[i];
    if (fl > 0.01) {
      for (let k = 0; k < 18; k++) {
        const yy = -d + (k / 18) * d * fl; if (yy > -0.02) continue;
        c.fillStyle = S.kompos > 0.5 ? ["#3a2618", "#4a3020", "#2e1e12"][k % 3] : ["#f2c230", "#6aa84f", "#8a5a32", "#9bc46a", "#e07a3a"][(k + i) % 5];
        c.beginPath(); c.ellipse(px(x) + (rnd(k + i * 20) - 0.5) * w * 0.6, py(yy), w * 0.38, 9, rnd(k) * 3, 0, 7); c.fill();
      }
    }
    // air masuk ke lubang lalu menyebar
    if (S.water > 0.01) { c.fillStyle = `rgba(120,200,255,${0.6 * S.water})`; const yy = ((f * 0.02 + i * 0.3) % 1); c.beginPath(); c.arc(px(x), py(-yy * d), 10, 0, 7); c.fill(); }
  });
  // cacing & rayap
  if (S.worms > 0.01) {
    c.save(); c.globalAlpha = S.worms;
    for (let i = 0; i < 9; i++) {
      const h = HX[i % 5] + (rnd(i) - 0.5) * 0.5, y = -0.25 - rnd(i + 4) * 0.9, ph = f * 0.12 + i;
      c.strokeStyle = "#1c1b22"; c.lineWidth = 16; c.lineCap = "round";
      const pts = Array.from({ length: 6 }, (_, k) => [px(h + Math.cos(i) * k * 0.025 + Math.sin(f * 0.02 + i) * 0.05), py(y + Math.sin(ph + k * 0.9) * 0.018)]);
      c.beginPath(); pts.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke();
      c.strokeStyle = "#e88a9a"; c.lineWidth = 10; c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const x = HX[(i + 2) % 5] + (rnd(i + 40) - 0.5) * 0.4 + Math.sin(f * 0.05 + i) * 0.04, y = -0.2 - rnd(i + 70) * 0.8;
      c.fillStyle = "#f2e2c0"; c.strokeStyle = "#1c1b22"; c.lineWidth = 3;
      [0, 1, 2].forEach((k) => { c.beginPath(); c.ellipse(px(x) + k * 9, py(y), 6, 5, 0, 0, 7); c.fill(); c.stroke(); });
      c.fillStyle = "#c87a3a"; c.beginPath(); c.arc(px(x) - 6, py(y), 5, 0, 7); c.fill();
    }
    c.restore();
  }
  // bor yang sedang masuk
  if (S.borX !== null && S.borD > 0.005) {
    const x = px(S.borX); c.fillStyle = "#140c06"; const w = px(0.055) - px(-0.055); c.fillRect(x - w / 2, py(0), w, py(-S.borD) - py(0));
    c.strokeStyle = "#b8bcc4"; c.lineWidth = 10; c.beginPath(); c.moveTo(x, py(0)); c.lineTo(x, py(-S.borD)); c.stroke();
    for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x, py(-S.borD + 0.03 + k * 0.035), w * 0.42, 7, 0.4 + f * 0.6, 0, 7); c.stroke(); }
  }
  // genangan di atas permukaan
  if (S.flood > 0.01) { c.fillStyle = `rgba(110,160,190,${0.8 * S.flood})`; c.fillRect(0, py(0.12 * S.flood), PW, py(0) - py(0.12 * S.flood)); }
  // panah air: tertahan (padat) atau meresap
  if (S.padat > 0.3) {
    c.save(); c.globalAlpha = S.padat; c.strokeStyle = "#9ad4ff"; c.fillStyle = "#e0402a"; c.lineWidth = 10;
    [-1.4, 0, 1.4].forEach((x) => { c.beginPath(); c.moveTo(px(x), py(0.17)); c.lineTo(px(x), py(0.02)); c.stroke(); c.font = "800 80px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.fillText("✕", px(x), py(-0.08)); });
    c.restore();
  }
  // penggaris 1 m
  if (S.ruler > 0.01) {
    c.save(); c.globalAlpha = S.ruler; const x = px(HX[0] + 0.28);
    c.fillStyle = "#f2c230"; c.fillRect(x - 14, py(0), 28, py(-1) - py(0)); c.fillStyle = "#1c1b22";
    for (let k = 0; k <= 10; k++) c.fillRect(x - 14, py(-k / 10) - 2, k % 5 ? 16 : 28, 4);
    c.font = "800 70px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "left"; c.fillStyle = "#ffffff"; c.fillText("1 m", x + 24, py(-0.55));
    c.restore();
  }
  if (S.label > 0.01) {
    c.save(); c.globalAlpha = S.label; c.fillStyle = "#1c1b22"; c.beginPath(); c.roundRect(PW / 2 - 300, py(-0.62), 600, 120, 30); c.fill();
    c.fillStyle = "#f2c230"; c.font = "800 92px PoppinsXB, Arial Black, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("BIOPORI", PW / 2, py(-0.62) + 62); c.restore();
  }
  // bingkai
  c.strokeStyle = "#2a1a10"; c.lineWidth = 14; c.strokeRect(7, py(0), PW - 14, PH - py(0) - 7);
};
export const PenampangTanah: React.FC<{ S: Penampang; f: number; show: number }> = ({ S, f, show }) => {
  const { cv, tex } = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = PW; cv.height = PH;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return { cv, tex };
  }, []);
  if (show < 0.01) return null;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, PW, PH);
  drawPenampang(c, S, f);
  tex.needsUpdate = true;
  const W = X1 - X0, H = Y1 - Y0;
  return (
    <group>
      <mesh position={[(X0 + X1) / 2, (Y0 + Y1) / 2, HZ]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={tex} transparent opacity={show} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* kotak tanah: sisi & dasar agar terasa diorama */}
      <mesh position={[(X0 + X1) / 2, Y0 / 2 - 0.0, HZ - 1.2]}><boxGeometry args={[W, -Y0, 2.4]} /><meshStandardMaterial color="#5a3e26" roughness={1} transparent opacity={show} side={THREE.BackSide} /></mesh>
    </group>
  );
};
/** nilai antara linear sederhana untuk param penampang */
export const ramp = (f: number, a: number, b: number) => smooth((f - a) / Math.max(1, b - a));
export { lerp };
