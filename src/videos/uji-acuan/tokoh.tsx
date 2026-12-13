/* ================================================================== */
/* Tokoh 2.5D gaya acuan (konstruksi, bukan desain tokoh mana pun):    */
/* kepala bola putih besar bergaris tinta + wajah 2D ekspresif, badan  */
/* kotak membulat melebar ke bawah dengan pakaian DIGAMBAR (kerah,     */
/* ritsleting, saku, jahitan bergaris tinta), lengan & kaki batang     */
/* tipis yang pangkalnya di dalam badan, diberi jangkar besar: sarung  */
/* tangan bermanset & sepatu bot bertali silang. Atribut: topi, ransel,*/
/* syal. Semua deterministik per frame.                                */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Vec3 } from "../../engine/types";

export type Expr = "datar" | "sombong" | "senang" | "kaget" | "lesu" | "marah";
export type Outfit = { style?: "jaket" | "seragam" | "kemeja" | "kaos" | "polos" | "hoodie" | "batik" | "daster"; sarung?: string; rok?: string; kerah?: string; shirt?: string; accent?: string; pants?: string; shoes?: string; gloves?: string; skin?: string; ransel?: string; syal?: string; /** "polos" = tangan telanjang warna kulit (tanpa sarung tangan/manset) */ tangan?: "polos" | "sarung"; buncit?: boolean };
export type Soldier = {
  body: string; outfit?: Outfit; hat: "beret" | "helm" | "kupluk" | "polisi" | "rambut" | "peci" | "hoodie" | "sanggul" | "none"; hatColor?: string; scale?: number;
  expr: Expr; mouth?: number; blink?: boolean; walk?: number; wave?: number; mug?: boolean; half?: boolean;
  /** aksesori 2D (tokoh2d): kacamata hitam, wajan-antena di kepala, pegang mikrofon, basah kuyup, gaya rambut */
  kacamata?: boolean; wajan?: number; mic?: boolean; basah?: boolean; gayaRambut?: "jambul" | "spike"; armL?: number; remot?: boolean; siku?: number; kumis?: boolean; peluit?: boolean; rol?: boolean; ember?: boolean; headphone?: string;
  /** tambahan pose dari pustaka gerakan (gerakan2d.ts), dijumlahkan ke pose dasar: lengan/siku/kaki (radian), bob (piksel kanvas, negatif = naik) */
  pose?: { armL?: number; armR?: number; elbowL?: number; elbowR?: number; legL?: number; legR?: number; bob?: number };
};

const INK_C = "#16110c";
const INK = new THREE.MeshBasicMaterial({ color: INK_C, side: THREE.BackSide });
const tex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const toonRamp = (() => {
  const d = new Uint8Array([150, 150, 150, 255, 214, 214, 214, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
const skinRamp = (() => {
  const d = new Uint8Array([226, 226, 226, 255, 246, 246, 246, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
const skinCache = new Map<string, THREE.Material>();
const skinMat = (c: string) => { if (!skinCache.has(c)) skinCache.set(c, new THREE.MeshToonMaterial({ color: c, gradientMap: skinRamp })); return skinCache.get(c)!; };
const matCache = new Map<string, THREE.Material>();
/** warna rata bergaya ilustrasi: toon 3 tingkat (terang / teduh / bayangan) */
const mat = (c: string, _r = 0.8) => { const k = c; if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: toonRamp })); return matCache.get(k)!; };

/* ---------------------------------------------------------------- geometri dasar */
const W = 0.36, H = 0.5, D = 0.27; // badan (lebih sempit dari kepala, seperti acuan)
const torsoGeo = (() => {
  const g = new RoundedBoxGeometry(W, H, D, 5, 0.12);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 0.86 + (1 - (y + H / 2) / H) * 0.22; p.setX(i, p.getX(i) * k); }
  g.computeVertexNormals();
  return g;
})();
/** bidang trapesium (lebar bawah 1, atas topW) untuk pakaian yang menempel di badan yang menyempit */
const trap = (topW: number) => { const g = new THREE.PlaneGeometry(1, 1, 1, 8); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5; p.setX(i, p.getX(i) * (1 - t + t * topW)); } return g; };
const G = {
  head: new THREE.SphereGeometry(0.3, 36, 28),
  stick: new THREE.CylinderGeometry(0.024, 0.022, 1, 10).translate(0, -0.5, 0),
  palm: new THREE.SphereGeometry(1, 16, 12),
  cuff: new THREE.CylinderGeometry(0.058, 0.052, 0.06, 16),
  shaft: new THREE.CylinderGeometry(0.062, 0.066, 0.13, 16),
  boot: new RoundedBoxGeometry(0.13, 0.11, 0.21, 3, 0.04),
  sole: new RoundedBoxGeometry(0.14, 0.03, 0.23, 2, 0.012),
  plane: new THREE.PlaneGeometry(1, 1),
  cloth: trap(0.86 / 1.08),
  dome: new THREE.SphereGeometry(0.3, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
  disc: new THREE.CylinderGeometry(1, 1, 1, 32),
  ball: new THREE.SphereGeometry(1, 14, 10),
  bag: new RoundedBoxGeometry(0.34, 0.36, 0.14, 3, 0.05),
  mug: new THREE.CylinderGeometry(0.05, 0.045, 0.1, 14),
};
/** mesh + garis tinta (salinan sisi-belakang hitam yang sedikit diperbesar) */
const Ink: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; k?: number; ky?: number; p?: Vec3; r?: Vec3; s?: Vec3 | number; shadow?: boolean }> = ({ g, m, k = 1.06, ky, p, r, s, shadow = true }) => (
  <group position={p} rotation={r} scale={s as never}>
    <mesh geometry={g} material={m} castShadow={shadow} />
    <mesh geometry={g} material={INK} scale={[k, ky ?? k, k]} />
  </group>
);

/* ---------------------------------------------------------------- wajah 2D */
const faceCache = new Map<string, THREE.CanvasTexture>();
function faceTex(expr: Expr, mouth: number, blink: boolean) {
  const key = `${expr}${Math.round(mouth * 3)}${blink}`;
  if (faceCache.has(key)) return faceCache.get(key)!;
  const t = tex(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = c.fillStyle = INK_C;
    // alis tebal
    c.lineWidth = 17;
    const bl = expr === "sombong" ? [66, 84, 110, 96] : expr === "kaget" ? [68, 70, 110, 64] : expr === "senang" ? [68, 84, 110, 80] : [68, 86, 110, 88];
    const br = expr === "sombong" ? [146, 80, 190, 72] : expr === "kaget" ? [146, 64, 188, 70] : expr === "senang" ? [146, 80, 188, 84] : [146, 88, 188, 86];
    [bl, br].forEach((b) => { c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[2], b[3]); c.stroke(); });
    // mata
    [[90, 122], [168, 122]].forEach(([x, y]) => {
      if (blink || expr === "senang") { c.lineWidth = 12; c.beginPath(); c.arc(x, y + 10, 18, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); return; }
      if (expr === "sombong") {
        c.beginPath(); c.arc(x, y + 2, 11, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fbf7ee"; c.fillRect(x - 18, y - 16, 36, 15); c.fillStyle = INK_C; // kelopak turun setengah
        c.lineWidth = 8; c.beginPath(); c.moveTo(x - 17, y - 1); c.lineTo(x + 17, y - 3); c.stroke();
        return;
      }
      const r = expr === "kaget" ? 17 : 13;
      c.beginPath(); c.ellipse(x, y, r, r * 1.2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x + r * 0.35, y - r * 0.4, r * 0.28, 0, Math.PI * 2); c.fill(); c.fillStyle = INK_C;
    });
    // mulut: terbuka berisi gigi & lidah, atau garis
    const open = Math.max(mouth, expr === "senang" ? 0.55 : expr === "kaget" ? 0.6 : 0);
    if (open > 0.15) {
      const w = expr === "kaget" ? 16 : 30, h = 8 + open * 22, cy = 182;
      c.beginPath();
      if (expr === "kaget") c.ellipse(128, cy, w, h, 0, 0, Math.PI * 2);
      else { c.moveTo(128 - w, cy - 6); c.quadraticCurveTo(128, cy - 2, 128 + w, cy - 8); c.quadraticCurveTo(128 + w * 0.6, cy + h, 128, cy + h); c.quadraticCurveTo(128 - w * 0.7, cy + h, 128 - w, cy - 6); }
      c.closePath();
      c.fillStyle = "#4a1810"; c.fill();
      c.save(); c.clip();
      c.fillStyle = "#ffffff"; c.fillRect(100, cy - 12, 56, 9); // gigi atas
      c.fillStyle = "#e8706a"; c.beginPath(); c.ellipse(130, cy + h, 18, 10, 0, 0, Math.PI * 2); c.fill(); // lidah
      c.restore();
      c.lineWidth = 10; c.strokeStyle = INK_C; c.stroke();
    } else if (expr === "sombong") { c.lineWidth = 11; c.beginPath(); c.moveTo(104, 186); c.quadraticCurveTo(138, 192, 160, 170); c.stroke(); }
    else { c.lineWidth = 11; c.beginPath(); c.moveTo(108, 184); c.quadraticCurveTo(128, 188, 148, 183); c.stroke(); }
  });
  faceCache.set(key, t);
  return t;
}

/* ---------------------------------------------------------------- pakaian digambar (muka & punggung badan) */
const clothCache = new Map<string, { front: THREE.CanvasTexture; back: THREE.CanvasTexture }>();
function clothTex(base: string, o: Outfit) {
  const key = base + JSON.stringify(o);
  if (clothCache.has(key)) return clothCache.get(key)!;
  const style = o.style ?? "polos";
  const acc = o.accent ?? shade(base, 0.6), shirt = o.shirt ?? "#efe6d2", dark = shade(base, 0.72), light = shade(base, 1.12);
  const ink = (c: CanvasRenderingContext2D, w = 5) => { c.strokeStyle = INK_C; c.lineWidth = w * 1.6; c.lineCap = "round"; c.lineJoin = "round"; };
  const kain = (c: CanvasRenderingContext2D) => { // serat kain halus + sorot atas
    c.fillStyle = base; c.fillRect(0, 0, 256, 300);
    const g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(0,0,0,0.14)");
    c.fillStyle = g; c.fillRect(0, 0, 256, 300);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,0"},0.05)`; c.fillRect((i * 37) % 256, (i * 53) % 300, 2, 6); }
    const sg = c.createLinearGradient(0, 0, 256, 0); sg.addColorStop(0, "rgba(0,0,0,0.32)"); sg.addColorStop(0.22, "rgba(0,0,0,0)"); sg.addColorStop(0.78, "rgba(0,0,0,0)"); sg.addColorStop(1, "rgba(0,0,0,0.32)");
    c.fillStyle = sg; c.fillRect(0, 0, 256, 300);
    c.strokeStyle = "rgba(20,14,10,0.55)"; c.lineWidth = 3.5; c.lineCap = "round";
    [[40, 150, 58, 200], [214, 150, 198, 205], [70, 250, 92, 285], [186, 248, 166, 288]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 6, (b + e) / 2, d, e); c.stroke(); });
  };
  const saku = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, flap = true) => {
    c.fillStyle = dark; c.fillRect(x, y, w, h); ink(c, 4); c.strokeRect(x, y, w, h);
    if (flap) { c.fillStyle = shade(base, 0.85); c.fillRect(x - 3, y - 4, w + 6, 16); c.strokeRect(x - 3, y - 4, w + 6, 16); }
    c.setLineDash([5, 5]); ink(c, 2); c.strokeRect(x + 6, y + 18, w - 12, h - 24); c.setLineDash([]);
  };
  const front = tex(256, 300, (c) => {
    kain(c);
    if (style === "jaket") {
      c.fillStyle = shirt; c.beginPath(); c.moveTo(96, 0); c.lineTo(160, 0); c.lineTo(146, 300); c.lineTo(110, 300); c.closePath(); c.fill(); // kaos dalam
      ink(c, 5); c.beginPath(); c.moveTo(96, 0); c.lineTo(110, 300); c.moveTo(160, 0); c.lineTo(146, 300); c.stroke();
      c.fillStyle = acc; c.fillRect(124, 30, 8, 270); ink(c, 3); c.strokeRect(124, 30, 8, 270); // ritsleting
      for (let y = 40; y < 300; y += 14) { c.beginPath(); c.moveTo(124, y); c.lineTo(132, y); c.stroke(); }
      c.fillStyle = light; c.beginPath(); c.moveTo(96, 0); c.lineTo(60, 0); c.lineTo(88, 60); c.closePath(); c.fill(); c.beginPath(); c.moveTo(160, 0); c.lineTo(196, 0); c.lineTo(168, 60); c.closePath(); c.fill(); // kerah
      ink(c, 5); c.beginPath(); c.moveTo(60, 0); c.lineTo(88, 60); c.lineTo(96, 0); c.moveTo(196, 0); c.lineTo(168, 60); c.lineTo(160, 0); c.stroke();
      saku(c, 24, 170, 62, 60); saku(c, 170, 170, 62, 60);
      c.fillStyle = acc; c.fillRect(0, 268, 256, 32); ink(c, 4); c.beginPath(); c.moveTo(0, 268); c.lineTo(256, 268); c.stroke(); // lis bawah
    } else if (style === "seragam") {
      saku(c, 30, 70, 64, 56); saku(c, 162, 70, 64, 56);
      ink(c, 4); c.beginPath(); c.moveTo(128, 0); c.lineTo(128, 300); c.stroke();
      for (let y = 40; y < 250; y += 46) { c.fillStyle = "#e0c060"; c.beginPath(); c.arc(140, y, 7, 0, 7); c.fill(); ink(c, 2); c.stroke(); }
      c.fillStyle = "#f2e2a0"; c.beginPath(); c.moveTo(194, 40); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6 : 13; c.lineTo(194 + Math.cos(a) * r, 52 + Math.sin(a) * r); } c.fill(); // lencana bintang
      c.fillStyle = shirt; c.beginPath(); c.moveTo(100, 0); c.lineTo(128, 40); c.lineTo(156, 0); c.fill(); c.fillStyle = acc; c.fillRect(120, 6, 16, 50); ink(c, 3); c.strokeRect(120, 6, 16, 50); // dasi
      c.fillStyle = "#2a2420"; c.fillRect(0, 222, 256, 26); ink(c, 4); c.strokeRect(-4, 222, 264, 26); c.fillStyle = "#d8b860"; c.fillRect(112, 220, 32, 30); c.strokeRect(112, 220, 32, 30); // sabuk
    } else if (style === "kemeja") {
      c.fillStyle = shirt; c.beginPath(); c.moveTo(92, 0); c.lineTo(128, 50); c.lineTo(164, 0); c.fill(); ink(c, 5); c.beginPath(); c.moveTo(92, 0); c.lineTo(128, 50); c.lineTo(164, 0); c.stroke();
      ink(c, 4); c.beginPath(); c.moveTo(128, 50); c.lineTo(128, 300); c.stroke();
      for (let y = 70; y < 260; y += 38) { c.fillStyle = "#f2ead8"; c.beginPath(); c.arc(140, y, 6, 0, 7); c.fill(); ink(c, 2); c.stroke(); }
      saku(c, 40, 80, 58, 50, false);
      c.fillStyle = "#4a3424"; c.fillRect(0, 236, 256, 22); ink(c, 4); c.strokeRect(-4, 236, 264, 22);
    } else if (style === "kaos") {
      for (let y = 40; y < 300; y += 52) { c.fillStyle = acc; c.fillRect(0, y, 256, 22); }
      c.fillStyle = shade(base, 0.9); c.beginPath(); c.ellipse(128, 0, 46, 26, 0, 0, Math.PI); c.fill(); ink(c, 5); c.beginPath(); c.ellipse(128, 0, 46, 26, 0, 0, Math.PI); c.stroke();
    }
    ink(c, 6); c.strokeRect(3, -10, 250, 320); // jahitan sisi
  });
  const back = tex(256, 300, (c) => { kain(c); if (style === "kaos") for (let y = 40; y < 300; y += 52) { c.fillStyle = acc; c.fillRect(0, y, 256, 22); } ink(c, 4); c.beginPath(); c.moveTo(128, 20); c.lineTo(128, 300); c.stroke(); if (style === "jaket" || style === "seragam") { c.fillStyle = style === "jaket" ? acc : "#2a2420"; c.fillRect(0, style === "jaket" ? 268 : 222, 256, 30); } });
  const out = { front, back };
  clothCache.set(key, out);
  return out;
}
const laceTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => t ?? (t = tex(64, 96, (c) => {
    c.clearRect(0, 0, 64, 96); c.strokeStyle = "#f2ead8"; c.lineWidth = 5; c.lineCap = "round";
    for (let y = 14; y < 86; y += 18) { c.beginPath(); c.moveTo(14, y); c.lineTo(50, y + 14); c.moveTo(50, y); c.lineTo(14, y + 14); c.stroke(); }
  }));
})();

/* ---------------------------------------------------------------- syal rajut belang */
const knitCache = new Map<string, THREE.Material>();
const knitMat = (c: string, c2: string) => {
  const k = c + c2;
  if (!knitCache.has(k)) {
    const t = tex(64, 256, (x) => { for (let y = 0; y < 256; y += 32) { x.fillStyle = (y / 32) % 2 ? c2 : c; x.fillRect(0, y, 64, 32); } x.strokeStyle = "rgba(0,0,0,0.25)"; x.lineWidth = 2; for (let y = 4; y < 256; y += 8) { x.beginPath(); x.moveTo(0, y); x.lineTo(64, y + 3); x.stroke(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    knitCache.set(k, new THREE.MeshToonMaterial({ map: t, gradientMap: toonRamp }));
  }
  return knitCache.get(k)!;
};
const SCARF_NECK = new THREE.TorusGeometry(0.15, 0.055, 12, 28);
const SCARF_TAIL = new RoundedBoxGeometry(0.1, 0.34, 0.04, 2, 0.018);
const Syal: React.FC<{ c: string; c2: string; sw: number }> = ({ c, c2, sw }) => {
  const m = knitMat(c, c2);
  return (
    <group position={[0, H / 2 - 0.07, 0]}>
      <Ink g={SCARF_NECK} m={m} k={1.08} r={[Math.PI / 2, 0, 0]} s={[1, 0.92, 1]} />
      <Ink g={SCARF_TAIL} m={m} k={1.08} p={[-0.06, -0.17, D / 2 + 0.03]} r={[0.08 + sw * 0.1, 0, 0.12]} />
      <Ink g={SCARF_TAIL} m={m} k={1.08} p={[0.03, -0.12, D / 2 + 0.05]} r={[0.05 - sw * 0.08, 0, -0.18]} s={[1, 0.75, 1]} />
    </group>
  );
};

/* ---------------------------------------------------------------- bagian tubuh */
const Tangan: React.FC<{ glove: string; mirror: number; mug?: boolean }> = ({ glove, mirror, mug }) => (
  <group>
    <Ink g={G.cuff} m={mat(shade(glove, 0.82))} k={1.16} p={[0, 0.01, 0]} />
    <Ink g={G.palm} m={mat(glove, 0.6)} k={1.14} p={[0, -0.07, 0.005]} s={[0.074, 0.084, 0.058]} />
    <Ink g={G.palm} m={mat(glove, 0.6)} k={1.18} p={[mirror * 0.06, -0.04, 0.03]} s={[0.03, 0.044, 0.028]} />
    {mug && <Ink g={G.mug} m={mat("#efe9dc", 0.4)} k={1.1} p={[0, -0.1, 0.06]} />}
  </group>
);
const Sepatu: React.FC<{ c: string }> = ({ c }) => {
  const lace = useMemo(() => new THREE.MeshBasicMaterial({ map: laceTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), []);
  return (
    <group>
      <Ink g={G.boot} m={mat(c, 0.55)} k={1.14} p={[0, 0.07, 0.03]} />
      <Ink g={G.shaft} m={mat(c, 0.55)} k={1.14} p={[0, 0.16, 0]} />
      <mesh geometry={G.plane} material={lace} position={[0, 0.17, 0.068]} scale={[0.06, 0.11, 1]} />
      <Ink g={G.sole} m={mat("#2a1e16", 0.7)} k={1.05} p={[0, 0.015, 0.035]} />
      <mesh geometry={G.plane} material={lace} position={[0, 0.126, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.07, 0.11, 1]} />
    </group>
  );
};

/* ---------------------------------------------------------------- tokoh */
export const Kapsul: React.FC<{ s: Soldier; position: Vec3; rotY?: number; bob?: number }> = ({ s, position, rotY = 0, bob = 0 }) => {
  const o = s.outfit ?? {};
  const w = s.walk ?? -1;
  const sw = w >= 0 ? Math.sin(w) * 0.6 : 0;
  const lift = w >= 0 ? Math.abs(Math.cos(w)) * 0.035 : 0;
  const arm = s.wave ?? 0;
  const face = useMemo(() => new THREE.MeshBasicMaterial({ map: faceTex(s.expr, s.mouth ?? 0, !!s.blink), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [s.expr, s.mouth, s.blink]);
  const cloth = clothTex(s.body, o);
  const front = useMemo(() => new THREE.MeshStandardMaterial({ map: cloth.front, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1 }), [cloth]);
  const back = useMemo(() => new THREE.MeshStandardMaterial({ map: cloth.back, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1 }), [cloth]);
  const legC = mat(o.pants ? shade(o.pants, 0.6) : "#2a2420", 0.7);
  const glove = o.gloves ?? "#8a5632";
  const hc = s.hatColor;
  return (
    <group position={[position[0], position[1] + lift + bob, position[2]]} rotation={[0, rotY, 0]} scale={s.scale ?? 1}>
      {/* kaki: batang tipis dari dalam badan + sepatu bot */}
      {!s.half && [-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.085, 0.6, 0]} rotation={[sd * sw, 0, 0]}>
          <Ink g={G.stick} m={legC} k={1.7} ky={1.0} s={[1, 0.48, 1]} />
          <group position={[0, -0.6, 0]} rotation={[-sd * sw * 0.4, 0, 0]}><Sepatu c={o.shoes ?? "#6a4428"} /></group>
        </group>
      ))}
      <group position={[0, 0.84, 0]} rotation={[0, 0, Math.sin(Math.max(0, w)) * 0.03]}>
        {/* badan kotak membulat + pakaian digambar */}
        <Ink g={torsoGeo} m={mat(s.body, 0.85)} k={1.1} />
        <mesh geometry={G.cloth} material={front} position={[0, 0, D / 2 + 0.003]} scale={[W * 1.08 * 0.86, H * 0.78, 1]} />
        <mesh geometry={G.cloth} material={back} position={[0, 0, -D / 2 - 0.003]} rotation={[0, Math.PI, 0]} scale={[W * 1.08 * 0.86, H * 0.78, 1]} />
        {[-1, 1].map((sd) => <mesh key={sd} geometry={G.plane} material={back} position={[sd * (W * 0.97 / 2 + 0.003), -0.02, 0]} rotation={[0, sd * Math.PI / 2, -sd * 0.22]} scale={[D * 0.55, H * 0.7, 1]} />)}
        {o.ransel && (
          <>
            <Ink g={G.bag} m={mat(o.ransel, 0.8)} k={1.06} p={[0, 0.02, -D / 2 - 0.07]} />
            {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.12, 0.05, D / 2 + 0.008]}><boxGeometry args={[0.04, H * 0.9, 0.008]} /><meshStandardMaterial color={shade(o.ransel!, 0.8)} /></mesh>)}
          </>
        )}
        {o.syal && <Syal c={o.syal} c2={o.accent ?? "#f2ead8"} sw={sw} />}
        {/* lengan: batang tipis dari dalam bahu + sarung tangan */}
        <group position={[-0.14, 0.15, 0]} rotation={[-sw * 0.8, 0, -0.38]}>
          <Ink g={G.stick} m={legC} k={1.7} ky={1.0} s={[1, 0.36, 1]} />
          <group position={[0, -0.38, 0]}><Tangan glove={glove} mirror={1} /></group>
        </group>
        <group position={[0.14, 0.15, 0]} rotation={[-sw * 0.8 - arm * 1.45, 0, 0.38 - arm * 0.3]}>
          <Ink g={G.stick} m={legC} k={1.7} ky={1.0} s={[1, 0.36, 1]} />
          <group position={[0, -0.38, 0]}><Tangan glove={glove} mirror={-1} mug={s.mug} /></group>
        </group>
        {/* kepala besar + wajah + atribut */}
        <group position={[0, H / 2 + 0.17, 0]}>
          <Ink g={G.head} m={skinMat(o.skin ?? "#fdfbf6")} k={1.085} s={[1, 1, 0.86]} />
          <mesh geometry={G.plane} material={face} position={[0, -0.06, 0.262]} scale={[0.6, 0.6, 1]} />
          {s.hat === "kupluk" && (
            <>
              <Ink g={G.dome} m={mat(hc ?? "#c8463a", 0.95)} k={1.06} p={[0, 0.09, -0.005]} s={[1.04, 1.05, 0.93]} />
              <Ink g={G.disc} m={mat(shade(hc ?? "#c8463a", 0.8), 0.95)} k={1.05} p={[0, 0.115, -0.005]} s={[0.31, 0.085, 0.277]} />
              <Ink g={G.ball} m={mat("#f2ead8", 0.95)} k={1.1} p={[0, 0.42, -0.02]} s={0.08} />
            </>
          )}
          {s.hat === "polisi" && (
            <>
              <Ink g={G.disc} m={mat(hc ?? "#22283a", 0.5)} k={1.06} p={[0, 0.16, 0]} s={[0.29, 0.14, 0.26]} />
              <Ink g={G.disc} m={mat(hc ?? "#22283a", 0.5)} k={1.03} p={[0, 0.255, -0.015]} s={[0.34, 0.08, 0.31]} />
              <Ink g={G.disc} m={mat("#111318", 0.3)} k={1.06} p={[0, 0.095, 0.2]} r={[0.3, 0, 0]} s={[0.22, 0.03, 0.15]} />
              <mesh position={[0, 0.19, 0.25]}><boxGeometry args={[0.08, 0.08, 0.012]} /><meshStandardMaterial color="#e8c860" metalness={0.6} roughness={0.3} /></mesh>
              <mesh position={[0, 0.105, 0.245]}><boxGeometry args={[0.4, 0.022, 0.02]} /><meshStandardMaterial color="#d8b860" metalness={0.5} roughness={0.3} /></mesh>
            </>
          )}
          {s.hat === "beret" && <Ink g={G.ball} m={mat(hc ?? "#2a2b26", 0.9)} k={1.06} p={[0.05, 0.22, -0.02]} r={[0.1, 0, -0.25]} s={[0.28, 0.08, 0.27]} />}
          {s.hat === "helm" && (
            <>
              <Ink g={G.dome} m={mat(hc ?? "#556142", 0.6)} k={1.05} p={[0, 0.08, 0]} />
              <Ink g={G.disc} m={mat(hc ?? "#556142", 0.6)} k={1.05} p={[0, 0.09, 0]} s={[0.36, 0.03, 0.36]} />
            </>
          )}
          {s.hat === "rambut" && <Ink g={G.dome} m={mat(hc ?? "#4a3020", 0.9)} k={1.04} p={[0, 0.05, -0.03]} s={[1.03, 0.85, 1.03]} />}
        </group>
      </group>
      {!s.half && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <circleGeometry args={[0.36, 24]} />
          <meshBasicMaterial color="#2a1c10" transparent opacity={0.32} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
