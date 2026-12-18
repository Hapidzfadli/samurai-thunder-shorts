/* ================================================================== */
/* RetroSky: kubah langit lukis bergaya retro (equirectangular).        */
/* Cakrawala tepat di tengah tekstur (elevasi 0° = y H/2, zenit = y 0). */
/* Isi: gradasi langit, awan kumulus berlapis (sorot hangat di atas,    */
/* bayangan lavender di bawah, dasar datar), awan tipis memanjang,      */
/* matahari + sinar, burung, mesa & bukit berlapis kabut di cakrawala.  */
/* ================================================================== */
import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

type Pal = { zenith: string; mid: string; low: string; horizon: string; sun: string; cloud: string; cloudLit: string; cloudShade: string; mesa: string[]; ground: string };
export const SKY_PALETTES: Record<"cerah" | "senja" | "siang" | "malam" | "badai" | "kabut" | "malamKabut", Pal> = {
  senja: { zenith: "#3e3a8e", mid: "#a466b0", low: "#f4888c", horizon: "#ffd28a", sun: "#fff6d8", cloud: "#f2a2b4", cloudLit: "#ffe0b0", cloudShade: "#a8709e", mesa: ["#e0948a", "#c87680", "#a85e74"], ground: "#9a5a6e" },
  /** gaya v2 (acuan ricksclip): biru jenuh + awan lukis besar terang */
  cerah: { zenith: "#2a78d8", mid: "#4f9ce8", low: "#86c0f2", horizon: "#e4f0fa", sun: "#fffbea", cloud: "#ffffff", cloudLit: "#fffdf4", cloudShade: "#9fb8dc", mesa: ["#8db4d8", "#6f9cc4", "#5a88b2"], ground: "#7a9a60" },
  siang: { zenith: "#4c8ec9", mid: "#87BDDD", low: "#94BEE0", horizon: "#e8dcc2", sun: "#fff8e4", cloud: "#f7ead2", cloudLit: "#fff6df", cloudShade: "#aebbd0", mesa: ["#8eaac4", "#7492b0", "#5f7e9c"], ground: "#6f7a64" },
  badai: { zenith: "#18263a", mid: "#3a4f63", low: "#667f91", horizon: "#d8c4a0", sun: "#fff0c8", cloud: "#4f6376", cloudLit: "#c4ced6", cloudShade: "#243242", mesa: ["#4a6270", "#3a5060", "#2c4050"], ground: "#243642" },
  kabut: { zenith: "#8fb2d0", mid: "#c4d6dc", low: "#ecdcc4", horizon: "#f6e8cc", sun: "#fff4dc", cloud: "#f4eadc", cloudLit: "#fffaf0", cloudShade: "#cfc2b0", mesa: ["#9aaaa0", "#8a9c92", "#7a8e84"], ground: "#8a8a5a" },
  malamKabut: { zenith: "#232c52", mid: "#3c476f", low: "#5a668c", horizon: "#808aab", sun: "#eef0ff", cloud: "#4c5782", cloudLit: "#909cc2", cloudShade: "#2c3360", mesa: ["#34406c", "#2c3862", "#26325a"], ground: "#1e2a3a" },
  malam: { zenith: "#070b22", mid: "#141c48", low: "#26306a", horizon: "#4a4a88", sun: "#f4f0d8", cloud: "#3a4278", cloudLit: "#7a86c0", cloudShade: "#1e2450", mesa: ["#2a2c5a", "#20224a", "#181a3a"], ground: "#12142c" },
};

const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

export const drawRetroSky = (c: CanvasRenderingContext2D, W: number, H: number, palName: keyof typeof SKY_PALETTES = "senja", sunU = 0.62, seed = 7) => {
  const P = SKY_PALETTES[palName];
  const hz = H / 2;
  const yE = (e: number) => hz * (1 - e / 90); // elevasi (derajat) → y
  const r = rnd(seed);
  // gradasi langit
  const g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, P.zenith); g.addColorStop(0.45, P.mid); g.addColorStop(0.78, P.low); g.addColorStop(0.95, P.horizon); g.addColorStop(1, P.horizon);
  c.fillStyle = g; c.fillRect(0, 0, W, hz);
  c.fillStyle = P.ground; c.fillRect(0, hz, W, H - hz);
  // bintang (malam)
  if (palName === "malam") { c.fillStyle = "#fff"; for (let i = 0; i < 900; i++) { c.globalAlpha = 0.3 + r() * 0.7; c.fillRect(r() * W, r() * yE(12), 1.5 + r() * 2, 1.5 + r() * 2); } c.globalAlpha = 1; }
  // cahaya matahari: lingkaran besar + pendar lebar di sepanjang cakrawala
  const sx = sunU * W, sy = yE(palName === "siang" ? 40 : 7);
  const halo = c.createRadialGradient(sx, sy, 10, sx, sy, W * 0.22);
  halo.addColorStop(0, "rgba(255,245,210,0.95)"); halo.addColorStop(0.15, "rgba(255,220,150,0.55)"); halo.addColorStop(1, "rgba(255,200,140,0)");
  c.fillStyle = halo; c.fillRect(0, 0, W, hz);
  // sinar matahari (pita samar menyebar)
  c.save(); c.globalAlpha = palName === "malam" ? 0.05 : 0.12; c.fillStyle = "#fff3d0";
  for (let i = 0; i < 14; i++) { const a = -Math.PI + (i / 14) * Math.PI + 0.1; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - 0.03) * W * 0.3, sy + Math.sin(a - 0.03) * W * 0.3); c.lineTo(sx + Math.cos(a + 0.03) * W * 0.3, sy + Math.sin(a + 0.03) * W * 0.3); c.fill(); }
  c.restore();
  c.fillStyle = P.sun; c.beginPath(); c.arc(sx, sy, H * 0.028, 0, Math.PI * 2); c.fill();
  // awan tipis memanjang (cirrus) di ketinggian
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = yE(18 + r() * 40), L = 120 + r() * 380;
    c.save(); c.globalAlpha = 0.25 + r() * 0.3; c.strokeStyle = r() > 0.5 ? P.cloudLit : P.cloud; c.lineCap = "round"; c.lineWidth = 4 + r() * 10;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 6 - r() * 14, x + L, y + r() * 6); c.stroke(); c.restore();
  }
  // awan kumulus berlapis
  const cumulus = (cx: number, base: number, s: number, rr: () => number) => {
    const puffs: [number, number, number][] = [];
    const n = 6 + Math.floor(rr() * 6);
    for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5; puffs.push([cx + t * s * 3.2 + (rr() - 0.5) * s * 0.3, base - s * (0.35 + (1 - Math.abs(t) * 1.6) * 0.6 * (0.7 + rr() * 0.5)), s * (0.45 + (1 - Math.abs(t)) * 0.45 + rr() * 0.15)]); }
    const shape = new Path2D();
    puffs.forEach(([x, y, q]) => { shape.moveTo(x + q, y); shape.arc(x, y, q, 0, Math.PI * 2); });
    c.save();
    // dasar datar
    const clip = new Path2D(); clip.rect(cx - s * 4, base - s * 4, s * 8, s * 4); c.clip(clip);
    c.fillStyle = P.cloudShade; c.fill(shape);
    c.save(); c.clip(shape);
    // badan awan
    c.translate(0, -s * 0.12); c.fillStyle = P.cloud; c.fill(shape);
    // sorot hangat dari arah matahari (geser ke sisi matahari & atas)
    const dir = Math.sign(((sunU * W - cx + W * 1.5) % W) - W / 2) || 1;
    c.translate(dir * s * 0.1, -s * 0.12); c.fillStyle = P.cloudLit; c.globalAlpha = 0.9;
    const lit = new Path2D(); puffs.forEach(([x, y, q]) => { lit.moveTo(x + q * 0.8, y - q * 0.15); lit.arc(x, y - q * 0.15, q * 0.8, 0, Math.PI * 2); }); c.fill(lit);
    c.restore();
    // garis bayangan bawah tipis
    c.fillStyle = "rgba(90,50,90,0.18)"; c.fillRect(cx - s * 2, base - s * 0.08, s * 4, s * 0.08);
    c.restore();
  };
  const layers: [number, number, number, number][] = [ // [jumlah, elevasi min, elevasi max, ukuran px]
    [9, 22, 36, H * 0.036], [14, 10, 20, H * 0.032], [20, 4, 9, H * 0.022],
  ];
  layers.forEach(([n, e0, e1, sz]) => { for (let i = 0; i < n; i++) { const x = ((i + r() * 0.7) / n) * W; cumulus(x, yE(e0 + r() * (e1 - e0)), sz * (0.7 + r() * 0.6), r); } });
  // burung kecil (huruf V)
  c.strokeStyle = palName === "malam" ? "#c8d0ff" : "#4a2a4a"; c.lineWidth = 3; c.lineCap = "round";
  for (let k = 0; k < 3; k++) { const bx = (sunU + 0.05 + k * 0.03) * W, by = yE(14 + k * 2); for (let i = 0; i < 5; i++) { const x = bx + i * 28 + r() * 10, y = by + Math.abs(i - 2) * 12 + r() * 6; c.beginPath(); c.moveTo(x - 9, y - 5); c.quadraticCurveTo(x - 4, y - 8, x, y); c.quadraticCurveTo(x + 4, y - 8, x + 9, y - 5); c.stroke(); } }
  // mesa & bukit berlapis dekat cakrawala (makin dekat makin gelap)
  P.mesa.forEach((col, li) => {
    const rr = rnd(seed * 10 + li);
    const top = yE(3.2 - li * 1.0), amp = (H / 180) * (2.6 - li * 0.7);
    c.fillStyle = col; c.beginPath(); c.moveTo(0, hz + 2); c.lineTo(0, top);
    let x = 0;
    while (x < W) {
      const L = W * (0.01 + rr() * 0.03);
      const hgt = top - rr() * amp;
      if (rr() > 0.6) { c.lineTo(x + L * 0.15, hgt); c.lineTo(x + L * 0.85, hgt); c.lineTo(x + L, top); } // mesa puncak datar
      else c.quadraticCurveTo(x + L / 2, top - rr() * amp * 0.5, x + L, top);
      x += L;
    }
    c.lineTo(W, hz + 2); c.fill();
    // kabut tipis di kaki tiap lapisan
    const fg = c.createLinearGradient(0, top - amp, 0, hz); fg.addColorStop(0, "rgba(255,220,180,0)"); fg.addColorStop(1, "rgba(255,220,180,0.25)");
    c.fillStyle = fg; c.fillRect(0, top - amp, W, hz - top + amp);
  });
  // butiran cat
  for (let i = 0; i < (W * H) / 60; i++) { c.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(40,20,40,0.04)"; c.fillRect(r() * W, r() * H, 2, 2); }
};

/** kubah langit mengikuti posisi kamera */
export const RetroSky: React.FC<{ at: [number, number, number]; pal?: keyof typeof SKY_PALETTES; sunU?: number; seed?: number }> = ({ at, pal = "senja", sunU = 0.62, seed = 7 }) => {
  const { gl, scene } = useThree();
  const tex = useMemo(() => {
    const W = 2048, H = 1024;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d")!;
    drawRetroSky(ctx, W, H, pal, sunU, seed);
    const img = ctx.getImageData(0, 0, W, H);
    const t = new THREE.DataTexture(new Uint8Array(img.data.buffer), W, H, THREE.RGBAFormat);
    t.flipY = true;
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  }, [pal, sunU, seed]);
  useLayoutEffect(() => {
    gl.initTexture(tex);
    scene.background = new THREE.Color(SKY_PALETTES[pal].low);
    return () => { tex.dispose(); };
  }, [gl, scene, tex, pal]);
  return (
    <mesh position={at} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[850, 64, 32]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} depthWrite={true} fog={false} />
    </mesh>
  );
};
