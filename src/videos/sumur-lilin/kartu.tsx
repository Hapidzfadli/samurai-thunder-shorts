/* ================================================================== */
/* SUMUR LILIN — salinan mesin kartu 2D (uji-acuan/tokoh2d) diperluas   */
/* untuk warga kampung: pose bebas (lengan/kaki/jongkok/duduk/condong), */
/* udeng batik, uban, kumis abu, keriput, handuk leher, gulungan tali,  */
/* celana (pendek/komprang/panjang digulung), sandal jepit, caping,     */
/* tambalan baju. Mesin asli tidak diubah (video lama = arsip).         */
/* ------------------------------------------------------------------ */
/* Tokoh 2.5D gaya acuan = ILUSTRASI 2D (kartu) di dunia 3D, digambar  */
/* ulang tiap frame di kanvas: kepala lingkaran putih bergradasi halus,*/
/* garis tinta tebal, mata besar/titik + alis tebal, badan rompi kotak  */
/* membulat bergradasi tepi, kerah V, ritsleting, saku; lengan & kaki  */
/* GARIS hitam (siku/lutut bisa menekuk), sarung tangan berjari +      */
/* manset, sepatu bot bersol gelap & tali silang. Kartu selalu         */
/* menghadap kamera (sumbu Y), mata melirik ke arah hadap tokoh.        */
/* Desain tokoh milik PZClip (bukan maskot kanal mana pun).            */
/* ================================================================== */
import React, { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import type { Expr, Outfit, Soldier } from "../uji-acuan/tokoh";

export type { Expr, Outfit, Soldier };
/** pose bebas: sudut (rad) garis sendi; 0 = menggantung/tegak ke bawah, + = ke kanan kanvas */
export type Pose2 = { armL?: [number, number]; armR?: [number, number]; legL?: [number, number]; legR?: [number, number]; jongkok?: number; condong?: number; lenganPanjang?: number; kepalaMiring?: number };
export type Warga = Soldier & {
  pose2?: Pose2; udeng?: string; uban?: boolean; kumisAbu?: boolean; keriput?: boolean; handuk?: string; gulungTali?: boolean;
  caping?: boolean; alas?: "sandal" | "nyeker" | "bot"; celana?: { warna: string; model: "pendek" | "komprang" | "gulung" }; tambalan?: string; kulit?: string; pegangTali?: boolean;
};
const INK = "#15100c";
export const TOPI_3D = false; // penutup kepala = objek 3D bercahaya (bukan gambar datar)
const CW = 768, CH = 1152; // ukuran kanvas kartu (lebar agar lengan terentang tidak terpotong)
const PX = 1.62 / 960; // meter per piksel (tokoh ±960 px = 1,62 m)
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const mix = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

type Pose = { armL: number; armR: number; elbowL: number; elbowR: number; legL: number; legR: number; bob: number; look: number };

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
}
function ink(c: CanvasRenderingContext2D, w = 9) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); }

/* ---------------------------------------------------------------- bagian */
function sepatu(c: CanvasRenderingContext2D, x: number, y: number, col: string, dir: number) {
  // badan sepatu bot (ujung condong ke arah hadap), sol gelap, tali silang putih
  c.save(); c.translate(x, y); c.scale(1.3, 1.3);
  c.beginPath();
  c.moveTo(-30, -78); c.lineTo(26, -78); c.lineTo(30, -26);
  c.quadraticCurveTo(30 + dir * 26, -24, 34 + dir * 20, -6); c.lineTo(-34 + dir * 6, -6); c.quadraticCurveTo(-36, -30, -30, -78); c.closePath();
  const g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, shade(col, 1.12)); g.addColorStop(1, shade(col, 0.82));
  c.fillStyle = g; c.fill(); ink(c, 8);
  rr(c, -38 + dir * 4, -10, 76 + Math.abs(dir) * 18, 16, 7); c.fillStyle = shade(col, 0.45); c.fill(); ink(c, 7);
  c.strokeStyle = "#f4ecd8"; c.lineWidth = 5; c.lineCap = "round";
  for (let k = 0; k < 3; k++) { const yy = -68 + k * 17; c.beginPath(); c.moveTo(-12, yy); c.lineTo(12, yy + 12); c.moveTo(12, yy); c.lineTo(-12, yy + 12); c.stroke(); }
  c.restore();
}
function tangan(c: CanvasRenderingContext2D, x: number, y: number, ang: number, col: string, mirror: number, hold?: "mug" | "remot" | "mic", polos = false) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(polos ? 1.7 : 1.35, polos ? 1.7 : 1.35);
  if (polos) {
    // tangan telanjang: telapak bulat kecil + 4 jari pendek membulat + jempol, warna kulit, tanpa manset
    const g = c.createRadialGradient(-5, 12, 3, 0, 18, 26); g.addColorStop(0, shade(col, 1.12)); g.addColorStop(1, shade(col, 0.86));
    for (let i = 0; i < 4; i++) { rr(c, -17 + i * 9, 22, 9, 22 - Math.abs(i - 1.5) * 3, 4.5); c.fillStyle = shade(col, 0.98); c.fill(); ink(c, 5); }
    c.beginPath(); c.ellipse(0, 16, 20, 17, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill(); ink(c, 6);
    c.beginPath(); c.ellipse(mirror * 19, 10, 7, 12, mirror * 0.7, 0, Math.PI * 2); c.fillStyle = shade(col, 1.04); c.fill(); ink(c, 5);
  } else {
  // manset
  rr(c, -24, -12, 48, 22, 8); c.fillStyle = shade(col, 0.8); c.fill(); ink(c, 7);
  // telapak + jari (mitten berjari, jempol menyamping)
  c.beginPath(); c.ellipse(0, 26, 27, 30, 0, 0, Math.PI * 2);
  const g = c.createRadialGradient(-6, 18, 4, 0, 26, 32); g.addColorStop(0, shade(col, 1.15)); g.addColorStop(1, shade(col, 0.85));
  c.fillStyle = g; c.fill(); ink(c, 7);
  c.beginPath(); c.ellipse(mirror * 26, 16, 10, 15, mirror * 0.6, 0, Math.PI * 2); c.fillStyle = shade(col, 1.05); c.fill(); ink(c, 6);
  c.strokeStyle = INK; c.lineWidth = 4; for (const fx of [-9, 2, 12]) { c.beginPath(); c.moveTo(fx * mirror, 40); c.lineTo(fx * mirror, 52); c.stroke(); }
  }
  if (hold === "mug") { rr(c, -22, 30, 40, 44, 6); c.fillStyle = "#efe9dc"; c.fill(); ink(c, 6); c.beginPath(); c.arc(22, 52, 11, -1.3, 1.3); ink(c, 5); }
  if (hold === "mic") { // mikrofon genggam: gagang hitam + kepala jaring abu bergaris
    rr(c, -11, 28, 22, 66, 8); c.fillStyle = "#26262c"; c.fill(); ink(c, 6);
    c.beginPath(); c.arc(0, 104, 24, 0, 7); const mg = c.createRadialGradient(-8, 96, 3, 0, 104, 26); mg.addColorStop(0, "#e8e8ee"); mg.addColorStop(1, "#7a7a84"); c.fillStyle = mg; c.fill(); ink(c, 6);
    c.save(); c.beginPath(); c.arc(0, 104, 22, 0, 7); c.clip(); c.strokeStyle = "rgba(30,30,40,0.5)"; c.lineWidth = 2.5; for (let k = -24; k < 26; k += 7) { c.beginPath(); c.moveTo(k, 80); c.lineTo(k + 10, 128); c.moveTo(k + 10, 80); c.lineTo(k, 128); c.stroke(); } c.restore();
    rr(c, -14, 74, 28, 10, 4); c.fillStyle = "#c8c8d0"; c.fill(); ink(c, 4);
  }
  if (hold === "remot") { rr(c, -14, 30, 28, 70, 8); c.fillStyle = "#2e2e34"; c.fill(); ink(c, 6); c.fillStyle = "#e0403a"; c.beginPath(); c.arc(0, 46, 6, 0, 7); c.fill(); c.fillStyle = "#9a9aa0"; for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { c.beginPath(); c.arc(-6 + q * 12, 62 + r * 11, 3.2, 0, 7); c.fill(); } }
  c.restore();
}
/** anggota badan = garis tinta tebal dengan sendi (siku/lutut) */
function garisSendi(c: CanvasRenderingContext2D, x0: number, y0: number, len: number, ang: number, bend: number, w = 13) {
  const a1 = ang, a2 = ang + bend;
  const x1 = x0 + Math.sin(a1) * len * 0.5, y1 = y0 + Math.cos(a1) * len * 0.5;
  const x2 = x1 + Math.sin(a2) * len * 0.5, y2 = y1 + Math.cos(a2) * len * 0.5;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = INK; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
  return { x: x2, y: y2, a: a2 };
}

/* ---------------------------------------------------------------- wajah */
export function wajah(c: CanvasRenderingContext2D, cx: number, cy: number, e: Expr, mouth: number, blink: boolean, look: number) {
  const lx = look * 12;
  c.lineCap = "round"; c.lineJoin = "round";
  // alis tebal
  const brow = (x: number, y: number, a: number) => { c.save(); c.translate(x, y); c.rotate(a); rr(c, -26, -8, 52, 15, 7); c.fillStyle = INK; c.fill(); c.restore(); };
  const ay = e === "kaget" ? -12 : 0;
  const bl = e === "sombong" ? 0.2 : e === "kaget" ? -0.15 : e === "senang" ? -0.05 : e === "lesu" ? -0.34 : e === "marah" ? 0.4 : 0.06;
  const br = e === "sombong" ? -0.28 : e === "kaget" ? 0.15 : e === "senang" ? 0.05 : e === "lesu" ? 0.34 : e === "marah" ? -0.4 : -0.06;
  const by = e === "marah" ? 8 : e === "lesu" ? 4 : 0;
  brow(cx - 48 + lx, cy - 52 + ay + by, bl);
  brow(cx + 48 + lx, cy - 52 + ay + by - (e === "sombong" ? 8 : 0), br);
  // mata
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 44 + lx, ey = cy - 8;
    if (blink || e === "senang") { c.beginPath(); c.arc(ex, ey + 10, 20, Math.PI * 1.12, Math.PI * 1.88); c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); continue; }
    if (e === "kaget") { // mata bulat besar berbingkai + pupil kecil
      c.beginPath(); c.ellipse(ex, ey, 26, 29, 0, 0, Math.PI * 2); c.fillStyle = "#ffffff"; c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
      c.beginPath(); c.arc(ex + lx * 0.4, ey + 2, 8, 0, 7); c.fillStyle = INK; c.fill(); continue;
    }
    c.beginPath(); c.ellipse(ex, ey, 15, 18, 0, 0, Math.PI * 2); c.fillStyle = INK; c.fill();
    c.beginPath(); c.arc(ex + 5, ey - 6, 5, 0, 7); c.fillStyle = "#ffffff"; c.fill();
    if (e === "lesu") { c.fillStyle = "#fbf9f4"; c.fillRect(ex - 22, ey - 26, 44, 24); c.beginPath(); c.moveTo(ex - 20, ey - 1 - sx * 3); c.lineTo(ex + 20, ey - 1 + sx * 3); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); }
    if (e === "marah") { c.fillStyle = "#fbf9f4"; c.beginPath(); c.moveTo(ex - 24, ey - 28); c.lineTo(ex + 24, ey - 28); c.lineTo(ex + 24, ey - 10 + sx * 10); c.lineTo(ex - 24, ey - 10 - sx * 10); c.closePath(); c.fill(); c.beginPath(); c.moveTo(ex - 22, ey - 9 - sx * 10); c.lineTo(ex + 22, ey - 9 + sx * 10); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); }
    if (e === "sombong") { c.fillStyle = "#fbf9f4"; c.fillRect(ex - 22, ey - 26, 44, 20); c.beginPath(); c.moveTo(ex - 22, ey - 5); c.lineTo(ex + 22, ey - 8); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); }
  }
  // mulut
  const my = cy + 62;
  const open = Math.max(mouth, e === "senang" ? 0.6 : e === "kaget" ? 0.5 : 0);
  if (e === "marah" && open <= 0.15) { // gigi menggeretak
    rr(c, cx - 34 + lx, my - 10, 68, 26, 9); c.fillStyle = "#ffffff"; c.fill(); ink(c, 8);
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 32 + lx, my + 3); c.lineTo(cx + 32 + lx, my + 3); for (const k of [-17, 0, 17]) { c.moveTo(cx + k + lx, my - 9); c.lineTo(cx + k + lx, my + 15); } c.stroke();
  } else if (e === "lesu" && open <= 0.15) { c.beginPath(); c.moveTo(cx - 24 + lx, my + 8); c.quadraticCurveTo(cx + lx, my - 10, cx + 24 + lx, my + 8); c.strokeStyle = INK; c.lineWidth = 10; c.stroke(); }
  else if (open > 0.15) {
    c.beginPath();
    if (e === "kaget") c.ellipse(cx + lx, my, 16, 12 + open * 16, 0, 0, Math.PI * 2);
    else { const w = 36; c.moveTo(cx - w + lx, my - 8); c.quadraticCurveTo(cx + lx, my - 2, cx + w + lx, my - 10); c.quadraticCurveTo(cx + w * 0.6 + lx, my + 10 + open * 30, cx + lx, my + 10 + open * 30); c.quadraticCurveTo(cx - w * 0.7 + lx, my + 10 + open * 30, cx - w + lx, my - 8); }
    c.closePath(); c.fillStyle = "#3c120c"; c.fill();
    c.save(); c.clip(); c.fillStyle = "#ffffff"; c.fillRect(cx - 34 + lx, my - 16, 68, 12); c.fillStyle = "#e86a62"; c.beginPath(); c.ellipse(cx + 4 + lx, my + 14 + open * 30, 20, 12, 0, 0, 7); c.fill(); c.restore();
    c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
  } else if (e === "sombong") { c.beginPath(); c.moveTo(cx - 26 + lx, my + 2); c.quadraticCurveTo(cx + 8 + lx, my + 12, cx + 30 + lx, my - 12); c.strokeStyle = INK; c.lineWidth = 10; c.stroke(); }
  else { c.beginPath(); c.moveTo(cx - 20 + lx, my); c.quadraticCurveTo(cx + lx, my + 5, cx + 20 + lx, my - 1); c.strokeStyle = INK; c.lineWidth = 10; c.stroke(); }
}

/* ---------------------------------------------------------------- topi */
/** isi bervolume: gradasi bulat (kilau kiri-atas) + bayangan cel kanan, lalu garis tinta */
function isiVolume(c: CanvasRenderingContext2D, col: string, cx: number, cy: number, r: number, path: () => void, lw = 9) {
  path();
  const g = c.createRadialGradient(cx - r * 0.45, cy - r * 0.35, r * 0.1, cx, cy, r * 1.25);
  g.addColorStop(0, shade(col, 1.28)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, 0.7));
  c.fillStyle = g; c.fill();
  c.save(); path(); c.clip();
  c.beginPath(); c.ellipse(cx + r * 0.95, cy + r * 0.1, r * 0.75, r * 1.4, 0, 0, Math.PI * 2); c.fillStyle = "rgba(10,10,30,0.22)"; c.fill(); // bayangan cel
  c.beginPath(); c.ellipse(cx - r * 0.5, cy - r * 0.45, r * 0.32, r * 0.14, -0.5, 0, Math.PI * 2); c.fillStyle = "rgba(255,255,255,0.35)"; c.fill(); // kilau
  c.restore();
  path(); ink(c, lw);
}
/** lis melengkung mengikuti kepala (bukan persegi panjang datar) */
function lisLengkung(c: CanvasRenderingContext2D, cx: number, y: number, hw: number, th: number, bend: number) {
  c.beginPath();
  c.moveTo(cx - hw, y - th / 2); c.quadraticCurveTo(cx, y - th / 2 + bend, cx + hw, y - th / 2);
  c.quadraticCurveTo(cx + hw + th * 0.35, y, cx + hw, y + th / 2);
  c.quadraticCurveTo(cx, y + th / 2 + bend, cx - hw, y + th / 2);
  c.quadraticCurveTo(cx - hw - th * 0.35, y, cx - hw, y - th / 2); c.closePath();
}
function topi(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, s: Soldier) {
  const hc = s.hatColor;
  if (s.hat === "kupluk") {
    const col = hc ?? "#c8463a";
    const dome = () => { c.beginPath(); c.moveTo(cx - r * 1.0, cy - r * 0.28); c.bezierCurveTo(cx - r * 1.08, cy - r * 1.5, cx + r * 1.08, cy - r * 1.5, cx + r * 1.0, cy - r * 0.28); c.quadraticCurveTo(cx, cy - r * 0.12, cx - r * 1.0, cy - r * 0.28); c.closePath(); };
    isiVolume(c, col, cx, cy - r * 0.8, r, dome);
    // rajutan melengkung mengikuti kubah
    c.save(); dome(); c.clip(); c.strokeStyle = shade(col, 0.68); c.lineWidth = 4; c.lineCap = "round";
    for (let k = -4; k <= 4; k++) { const x0 = cx + k * r * 0.24; c.beginPath(); c.moveTo(x0, cy - r * 0.2); c.quadraticCurveTo(x0 + k * r * 0.05, cy - r * 0.8, cx + k * r * 0.08, cy - r * 1.32); c.stroke(); }
    c.restore();
    // lis lipat bawah melengkung + rajutan vertikal
    lisLengkung(c, cx, cy - r * 0.3, r * 1.06, r * 0.36, r * 0.12);
    const gb = c.createLinearGradient(0, cy - r * 0.5, 0, cy - r * 0.1); gb.addColorStop(0, shade(col, 1.08)); gb.addColorStop(1, shade(col, 0.72)); c.fillStyle = gb; c.fill();
    c.save(); lisLengkung(c, cx, cy - r * 0.3, r * 1.06, r * 0.36, r * 0.12); c.clip(); c.strokeStyle = shade(col, 0.55); c.lineWidth = 4;
    for (let k = -7; k <= 7; k++) { const x = cx + k * r * 0.145; const bend = r * 0.12 * (1 - (k / 7) ** 2); c.beginPath(); c.moveTo(x, cy - r * 0.48 + bend); c.lineTo(x, cy - r * 0.12 + bend); c.stroke(); }
    c.restore(); lisLengkung(c, cx, cy - r * 0.3, r * 1.06, r * 0.36, r * 0.12); ink(c, 9);
    // pompom berbulu
    const pc = cy - r * 1.36;
    c.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, rr2 = r * (i % 2 ? 0.2 : 0.25); c.lineTo(cx + Math.cos(a) * rr2, pc + Math.sin(a) * rr2); } c.closePath();
    const gp = c.createRadialGradient(cx - 8, pc - 8, 2, cx, pc, r * 0.26); gp.addColorStop(0, "#ffffff"); gp.addColorStop(1, "#d8ccb4"); c.fillStyle = gp; c.fill(); ink(c, 7);
  } else if (s.hat === "polisi") {
    const col = hc ?? "#22283a";
    // mahkota (permukaan atas terlihat, sedikit dari atas) + sisi depan
    c.beginPath(); c.ellipse(cx, cy - r * 1.02, r * 1.2, r * 0.3, 0, 0, Math.PI * 2);
    const gt = c.createLinearGradient(cx - r, 0, cx + r, 0); gt.addColorStop(0, shade(col, 1.45)); gt.addColorStop(0.5, shade(col, 1.15)); gt.addColorStop(1, shade(col, 0.8)); c.fillStyle = gt; c.fill(); ink(c, 9);
    const sisi = () => { c.beginPath(); c.moveTo(cx - r * 1.19, cy - r * 1.0); c.quadraticCurveTo(cx, cy - r * 0.68, cx + r * 1.19, cy - r * 1.0); c.lineTo(cx + r * 0.94, cy - r * 0.44); c.quadraticCurveTo(cx, cy - r * 0.3, cx - r * 0.94, cy - r * 0.44); c.closePath(); };
    isiVolume(c, col, cx, cy - r * 0.7, r, sisi);
    // pita & tali emas melengkung
    lisLengkung(c, cx, cy - r * 0.46, r * 0.96, r * 0.22, r * 0.1); c.fillStyle = shade(col, 0.6); c.fill(); ink(c, 8);
    c.beginPath(); c.moveTo(cx - r * 0.9, cy - r * 0.47); c.quadraticCurveTo(cx, cy - r * 0.36, cx + r * 0.9, cy - r * 0.47); c.strokeStyle = "#e0bf5a"; c.lineWidth = 6; c.stroke();
    // visor mengilap melengkung ke depan
    c.beginPath(); c.moveTo(cx - r * 0.86, cy - r * 0.36); c.quadraticCurveTo(cx, cy - r * 0.2, cx + r * 0.86, cy - r * 0.36); c.quadraticCurveTo(cx + r * 0.6, cy + r * 0.02, cx, cy + r * 0.04); c.quadraticCurveTo(cx - r * 0.6, cy + r * 0.02, cx - r * 0.86, cy - r * 0.36); c.closePath();
    const gv = c.createLinearGradient(0, cy - r * 0.35, 0, cy + r * 0.05); gv.addColorStop(0, "#3a3e48"); gv.addColorStop(1, "#08090c"); c.fillStyle = gv; c.fill(); ink(c, 7);
    c.beginPath(); c.moveTo(cx - r * 0.5, cy - r * 0.2); c.quadraticCurveTo(cx - r * 0.1, cy - r * 0.12, cx + r * 0.25, cy - r * 0.18); c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 5; c.stroke();
    // lencana bintang emas bervolume
    const by = cy - r * 0.74;
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? 10 : 22; c.lineTo(cx + Math.cos(a) * rr2, by + Math.sin(a) * rr2); } c.closePath();
    const gs = c.createRadialGradient(cx - 5, by - 5, 2, cx, by, 22); gs.addColorStop(0, "#fff2b0"); gs.addColorStop(1, "#c89a30"); c.fillStyle = gs; c.fill(); ink(c, 4);
  } else if (s.hat === "rambut") {
    const col = hc ?? "#4a3020";
    const gaya = (s as Soldier & { gayaRambut?: string }).gayaRambut ?? (col.charCodeAt(2) % 2 ? "spike" : "jambul");
    let hair: () => void;
    if (gaya === "spike") {
      hair = () => {
        c.beginPath(); c.moveTo(cx - r * 1.04, cy - r * 0.02);
        const tips: [number, number][] = [[-1.12, -0.55], [-0.95, -0.72], [-1.0, -1.05], [-0.62, -1.02], [-0.6, -1.42], [-0.25, -1.18], [-0.05, -1.6], [0.2, -1.2], [0.48, -1.5], [0.6, -1.05], [0.98, -1.22], [0.92, -0.78], [1.16, -0.62], [1.04, -0.02]];
        for (const [x, y] of tips) c.lineTo(cx + r * x, cy + r * y);
        // poni runcing di dahi
        c.lineTo(cx + r * 0.78, cy - r * 0.42); c.lineTo(cx + r * 0.56, cy - r * 0.22); c.lineTo(cx + r * 0.36, cy - r * 0.46); c.lineTo(cx + r * 0.1, cy - r * 0.18); c.lineTo(cx - r * 0.12, cy - r * 0.48); c.lineTo(cx - r * 0.38, cy - r * 0.24); c.lineTo(cx - r * 0.62, cy - r * 0.5); c.lineTo(cx - r * 0.84, cy - r * 0.3);
        c.closePath();
      };
    } else {
      hair = () => { // jambul tinggi menyapu ke kanan
        c.beginPath(); c.moveTo(cx - r * 1.05, cy - r * 0.05);
        c.bezierCurveTo(cx - r * 1.18, cy - r * 0.9, cx - r * 0.7, cy - r * 1.3, cx - r * 0.1, cy - r * 1.3);
        c.bezierCurveTo(cx + r * 0.35, cy - r * 1.75, cx + r * 1.15, cy - r * 1.55, cx + r * 1.12, cy - r * 1.02); // ombak jambul
        c.bezierCurveTo(cx + r * 1.25, cy - r * 0.7, cx + r * 1.12, cy - r * 0.3, cx + r * 1.04, cy - r * 0.02);
        c.lineTo(cx + r * 0.86, cy - r * 0.44); c.quadraticCurveTo(cx + r * 0.6, cy - r * 0.62, cx + r * 0.3, cy - r * 0.42);
        c.lineTo(cx + r * 0.18, cy - r * 0.62); c.quadraticCurveTo(cx - r * 0.15, cy - r * 0.6, cx - r * 0.42, cy - r * 0.36);
        c.lineTo(cx - r * 0.55, cy - r * 0.6); c.quadraticCurveTo(cx - r * 0.8, cy - r * 0.5, cx - r * 0.9, cy - r * 0.2);
        c.closePath();
      };
    }
    isiVolume(c, col, cx, cy - r * 0.8, r, hair, 10);
    c.save(); hair(); c.clip();
    // sisi bawah lebih gelap (rambut menaungi dahi) + garis helai
    const gu = c.createLinearGradient(0, cy - r * 0.9, 0, cy - r * 0.1); gu.addColorStop(0, "rgba(0,0,0,0)"); gu.addColorStop(1, "rgba(0,0,0,0.35)"); c.fillStyle = gu; c.fillRect(cx - r * 1.3, cy - r * 0.9, r * 2.6, r * 0.9);
    c.strokeStyle = shade(col, 0.55); c.lineWidth = 5; c.lineCap = "round";
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(cx + k * r * 0.26 - r * 0.1, cy - r * 1.25); c.quadraticCurveTo(cx + k * r * 0.3 + r * 0.22, cy - r * 0.95, cx + k * r * 0.28 + r * 0.1, cy - r * 0.55); c.stroke(); }
    // kilau zig-zag ala ilustrasi
    c.beginPath(); c.moveTo(cx - r * 0.72, cy - r * 1.0); c.lineTo(cx - r * 0.5, cy - r * 1.12); c.lineTo(cx - r * 0.38, cy - r * 0.98); c.lineTo(cx - r * 0.16, cy - r * 1.12); c.lineTo(cx - r * 0.02, cy - r * 0.98); c.lineTo(cx + r * 0.2, cy - r * 1.1);
    c.lineTo(cx + r * 0.2, cy - r * 1.02); c.lineTo(cx - r * 0.02, cy - r * 0.9); c.lineTo(cx - r * 0.16, cy - r * 1.03); c.lineTo(cx - r * 0.38, cy - r * 0.9); c.lineTo(cx - r * 0.5, cy - r * 1.03); c.lineTo(cx - r * 0.72, cy - r * 0.92); c.closePath();
    c.fillStyle = "rgba(255,255,255,0.55)"; c.fill();
    c.restore();
    hair(); ink(c, 10);
  } else if (s.hat === "peci") { // songkok beludru hitam, sisi sedikit miring, kilau lembut
    const col = hc ?? "#1c1a1e";
    const pc = () => { c.beginPath(); c.moveTo(cx - r * 0.86, cy - r * 0.5); c.lineTo(cx - r * 0.8, cy - r * 1.12); c.quadraticCurveTo(cx, cy - r * 1.22, cx + r * 0.8, cy - r * 1.12); c.lineTo(cx + r * 0.86, cy - r * 0.5); c.quadraticCurveTo(cx, cy - r * 0.36, cx - r * 0.86, cy - r * 0.5); c.closePath(); };
    isiVolume(c, col, cx, cy - r * 0.85, r, pc, 10);
    c.save(); pc(); c.clip(); c.fillStyle = "rgba(255,255,255,0.16)"; c.fillRect(cx - r * 0.62, cy - r * 1.2, r * 0.22, r * 0.8); c.restore();
    c.beginPath(); c.moveTo(cx - r * 0.84, cy - r * 0.62); c.quadraticCurveTo(cx, cy - r * 0.48, cx + r * 0.84, cy - r * 0.62); c.strokeStyle = "rgba(255,255,255,0.18)"; c.lineWidth = 5; c.stroke();
  } else if (s.hat === "hoodie") { // poni acak + gulungan tepi tudung membingkai wajah (tudung belakang digambar sebelum kepala)
    const col = hc ?? s.body;
    // poni gelap mencuat dari balik tudung
    c.beginPath(); c.moveTo(cx - r * 0.78, cy - r * 0.62);
    const pts: [number, number][] = [[-0.62, -0.38], [-0.48, -0.6], [-0.3, -0.34], [-0.12, -0.58], [0.06, -0.3], [0.24, -0.56], [0.42, -0.34], [0.58, -0.58], [0.74, -0.42], [0.8, -0.7]];
    for (const [x, y] of pts) c.lineTo(cx + r * x, cy + r * y);
    c.lineTo(cx + r * 0.7, cy - r * 0.95); c.lineTo(cx - r * 0.7, cy - r * 0.95); c.closePath();
    c.fillStyle = "#2a1c14"; c.fill(); ink(c, 7);
    c.strokeStyle = "rgba(255,255,255,0.25)"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - r * 0.45, cy - r * 0.78); c.lineTo(cx - r * 0.3, cy - r * 0.55); c.stroke();
    // gulungan tepi tudung (kain tebal), dari pipi kiri melengkung ke pipi kanan
    const band = (rx: number, ry: number) => { c.ellipse(cx, cy + r * 0.12, rx, ry, 0, Math.PI * 0.93, Math.PI * 2.07); };
    c.beginPath(); band(r * 1.17, r * 1.2); c.ellipse(cx, cy + r * 0.12, r * 0.96, r * 1.0, 0, Math.PI * 2.07, Math.PI * 0.93, true); c.closePath();
    const g = c.createLinearGradient(cx - r * 1.2, cy - r, cx + r * 1.2, cy); g.addColorStop(0, shade(col, 1.35)); g.addColorStop(0.45, shade(col, 1.08)); g.addColorStop(1, shade(col, 0.72)); c.fillStyle = g; c.fill(); ink(c, 9);
    c.strokeStyle = shade(col, 0.62); c.lineWidth = 4; c.setLineDash([10, 9]); c.beginPath(); c.ellipse(cx, cy + r * 0.12, r * 1.065, r * 1.1, 0, Math.PI * 1.0, Math.PI * 2.0); c.stroke(); c.setLineDash([]); // jahitan
    c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 4; for (const a of [1.15, 1.35, 1.65, 1.85]) { const ca = Math.cos(a * Math.PI), sa = Math.sin(a * Math.PI); c.beginPath(); c.moveTo(cx + ca * r * 0.98, cy + r * 0.12 + sa * r * 1.02); c.lineTo(cx + ca * r * 1.14, cy + r * 0.12 + sa * r * 1.17); c.stroke(); } // lipatan
  } else if (s.hat === "sanggul") { // rambut disisir rapi + konde
    const col = hc ?? "#2a1a12";
    isiVolume(c, col, cx + r * 0.55, cy - r * 0.95, r * 0.5, () => { c.beginPath(); c.ellipse(cx + r * 0.6, cy - r * 0.98, r * 0.46, r * 0.4, 0.3, 0, Math.PI * 2); }, 9);
    const hr = () => { c.beginPath(); c.moveTo(cx - r * 1.04, cy - r * 0.02); c.bezierCurveTo(cx - r * 1.1, cy - r * 1.22, cx + r * 1.1, cy - r * 1.22, cx + r * 1.04, cy - r * 0.02); c.quadraticCurveTo(cx + r * 0.7, cy - r * 0.62, cx, cy - r * 0.66); c.quadraticCurveTo(cx - r * 0.7, cy - r * 0.6, cx - r * 1.04, cy - r * 0.02); c.closePath(); };
    isiVolume(c, col, cx, cy - r * 0.8, r, hr, 10);
    c.save(); hr(); c.clip(); c.strokeStyle = shade(col, 1.6); c.lineWidth = 4; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * r * 0.18, cy - r * 0.66); c.quadraticCurveTo(cx + k * r * 0.35, cy - r * 1.0, cx + k * r * 0.3 + r * 0.2, cy - r * 1.12); c.stroke(); } c.restore();
    c.beginPath(); c.moveTo(cx + r * 0.3, cy - r * 1.25); c.lineTo(cx + r * 0.95, cy - r * 0.72); c.strokeStyle = "#e0b040"; c.lineWidth = 7; c.stroke(); // tusuk konde
    if (s.rol) ["#ff7ab0", "#5ad0ff", "#ffd23a", "#9cff57"].forEach((rc, i) => { // rol rambut warna-warni
      const x = cx - r * 0.62 + i * r * 0.38, y = cy - r * (0.9 + Math.sin((i / 3) * Math.PI) * 0.18);
      rr(c, x - 26, y - 20, 52, 40, 18); c.fillStyle = rc; c.fill(); ink(c, 6);
      c.strokeStyle = shade(rc, 0.7); c.lineWidth = 3; for (const dx of [-12, 0, 12]) { c.beginPath(); c.moveTo(x + dx, y - 18); c.lineTo(x + dx, y + 18); c.stroke(); }
    });
  } else if (s.hat === "beret") {
    const col = hc ?? "#2a2b26";
    const b = () => { c.beginPath(); c.ellipse(cx + r * 0.14, cy - r * 0.78, r * 1.08, r * 0.5, -0.16, 0, Math.PI * 2); };
    isiVolume(c, col, cx + r * 0.14, cy - r * 0.8, r, b);
    lisLengkung(c, cx, cy - r * 0.48, r * 0.92, r * 0.14, r * 0.08); c.fillStyle = shade(col, 0.7); c.fill(); ink(c, 7);
    c.beginPath(); c.moveTo(cx + r * 0.1, cy - r * 1.26); c.lineTo(cx + r * 0.12, cy - r * 1.4); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  } else if (s.hat === "helm") {
    const col = hc ?? "#556142";
    const h = () => { c.beginPath(); c.moveTo(cx - r * 1.2, cy - r * 0.3); c.bezierCurveTo(cx - r * 1.08, cy - r * 1.42, cx + r * 1.08, cy - r * 1.42, cx + r * 1.2, cy - r * 0.3); c.quadraticCurveTo(cx, cy - r * 0.12, cx - r * 1.2, cy - r * 0.3); c.closePath(); };
    isiVolume(c, col, cx, cy - r * 0.8, r, h);
  }
}

/* ---------------------------------------------------------------- badan & pakaian */
function badan(c: CanvasRenderingContext2D, cx: number, top: number, w: number, h: number, base: string, o: Outfit) {
  const style = o.style ?? "polos", acc = o.accent ?? shade(base, 0.6), shirt = o.shirt ?? "#efe6d2";
  if (o.ransel) { rr(c, cx - w * 0.62, top + 30, w * 1.24, h * 0.72, 30); c.fillStyle = o.ransel; c.fill(); ink(c, 9); }
  // badan: kotak tegak membulat, sedikit melebar ke bawah
  c.beginPath();
  c.moveTo(cx - w * 0.42, top); c.lineTo(cx + w * 0.42, top);
  c.quadraticCurveTo(cx + w * 0.5, top, cx + w * 0.5, top + 26);
  c.lineTo(cx + w * 0.54, top + h - 36); c.quadraticCurveTo(cx + w * 0.54, top + h, cx + w * 0.4, top + h);
  c.lineTo(cx - w * 0.4, top + h); c.quadraticCurveTo(cx - w * 0.54, top + h, cx - w * 0.54, top + h - 36);
  c.lineTo(cx - w * 0.5, top + 26); c.quadraticCurveTo(cx - w * 0.5, top, cx - w * 0.42, top); c.closePath();
  const g = c.createLinearGradient(cx - w * 0.55, 0, cx + w * 0.55, 0);
  g.addColorStop(0, shade(base, 0.78)); g.addColorStop(0.28, shade(base, 1.08)); g.addColorStop(0.65, base); g.addColorStop(1, shade(base, 0.66));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  const vg = c.createLinearGradient(0, top, 0, top + h); vg.addColorStop(0, "rgba(255,255,255,0.14)"); vg.addColorStop(1, "rgba(0,0,0,0.16)"); c.fillStyle = vg; c.fillRect(cx - w, top, w * 2, h);
  // bayangan cel tegas di sisi kanan (gaya ilustrasi) + kilau di kiri
  c.beginPath(); c.moveTo(cx + w * 0.22, top - 4); c.quadraticCurveTo(cx + w * 0.3, top + h * 0.5, cx + w * 0.16, top + h + 4); c.lineTo(cx + w, top + h + 4); c.lineTo(cx + w, top - 4); c.closePath();
  c.fillStyle = "rgba(10,20,40,0.26)"; c.fill();
  c.beginPath(); c.moveTo(cx - w * 0.4, top + 30); c.quadraticCurveTo(cx - w * 0.46, top + h * 0.5, cx - w * 0.38, top + h - 40); c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 12; c.lineCap = "round"; c.stroke();
  const L = (x0: number, y0: number, x1: number, y1: number, lw = 6) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = INK; c.lineWidth = lw; c.lineCap = "round"; c.stroke(); };
  if (style === "jaket" || style === "polos") {
    c.beginPath(); c.moveTo(cx - 44, top - 4); c.lineTo(cx, top + 86); c.lineTo(cx + 44, top - 4); c.closePath(); c.fillStyle = shirt; c.fill(); ink(c, 8);
    if (style === "jaket") {
      const col = o.kerah ?? "#f2e6c8";
      for (const sx of [-1, 1]) { // kerah besar terlipat, warna kontras
        c.beginPath(); c.moveTo(cx + sx * 44, top - 6); c.lineTo(cx + sx * 112, top - 6); c.lineTo(cx + sx * 96, top + 52); c.lineTo(cx + sx * 20, top + 70); c.closePath();
        c.fillStyle = col; c.fill(); ink(c, 8);
      }
      rr(c, cx - 7, top + 84, 14, h - 108, 4); c.fillStyle = acc; c.fill(); ink(c, 5); // ritsleting
      c.strokeStyle = INK; c.lineWidth = 3; for (let y = top + 96; y < top + h - 28; y += 14) { c.beginPath(); c.moveTo(cx - 7, y); c.lineTo(cx + 7, y); c.stroke(); }
      for (const sx of [-1, 1]) { // saku dengan tutup berwarna aksen
        rr(c, cx + sx * w * 0.27 - 34, top + h * 0.5, 68, 62, 8); c.fillStyle = shade(base, 0.85); c.fill(); ink(c, 6);
        rr(c, cx + sx * w * 0.27 - 37, top + h * 0.5 - 8, 74, 24, 8); c.fillStyle = acc; c.fill(); ink(c, 6);
        c.beginPath(); c.arc(cx + sx * w * 0.27, top + h * 0.5 + 6, 5, 0, 7); c.fillStyle = "#f2e6c8"; c.fill();
      }
    } else for (const sx of [-1, 1]) { L(cx + sx * w * 0.2, top + h * 0.62, cx + sx * w * 0.36, top + h * 0.56, 6); }
    c.fillStyle = acc; c.fillRect(cx - w, top + h - 30, w * 2, 30); L(cx - w, top + h - 30, cx + w, top + h - 30, 7);
    c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 3; for (let x = cx - w; x < cx + w; x += 12) { c.beginPath(); c.moveTo(x, top + h - 26); c.lineTo(x, top + h - 2); c.stroke(); }
  } else if (style === "hoodie") {
    const neon = o.kerah ?? "#7dff5a";
    // jahitan raglan (leher -> ketiak)
    c.strokeStyle = shade(base, 0.62); c.lineWidth = 4; c.setLineDash([9, 8]);
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * 40, top + 4); c.quadraticCurveTo(cx + sx * w * 0.32, top + 40, cx + sx * w * 0.5, top + 92); c.stroke(); }
    c.setLineDash([]);
    // kerah V tumpuk (pangkal tudung)
    c.beginPath(); c.moveTo(cx - 60, top - 6); c.quadraticCurveTo(cx - 10, top + 50, cx + 14, top + 64); c.lineTo(cx + 20, top + 40); c.quadraticCurveTo(cx - 20, top + 20, cx - 30, top - 6); c.closePath(); c.fillStyle = shade(base, 1.15); c.fill(); ink(c, 6);
    c.beginPath(); c.moveTo(cx + 60, top - 6); c.quadraticCurveTo(cx + 20, top + 40, cx - 8, top + 58); c.lineTo(cx - 4, top + 34); c.quadraticCurveTo(cx + 26, top + 16, cx + 30, top - 6); c.closePath(); c.fillStyle = shade(base, 0.95); c.fill(); ink(c, 6);
    // tali tudung neon berujung logam
    for (const sx of [-1, 1]) {
      c.beginPath(); c.arc(cx + sx * 26, top + 30, 6, 0, 7); c.fillStyle = "#c8ccd4"; c.fill(); ink(c, 3); // lubang tali
      c.beginPath(); c.moveTo(cx + sx * 26, top + 30); c.bezierCurveTo(cx + sx * 34, top + 80, cx + sx * 20, top + 110, cx + sx * (24 + sx * 4), top + 150); c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = "round"; c.stroke(); c.strokeStyle = neon; c.lineWidth = 6; c.stroke();
      rr(c, cx + sx * 28 - 6, top + 146, 12, 24, 4); c.fillStyle = "#d8dce4"; c.fill(); ink(c, 4);
    }
    // sablon dada: lencana gelap + "</>" neon berpendar
    rr(c, cx - 62, top + h * 0.34, 124, 64, 16); c.fillStyle = shade(base, 0.6); c.fill(); c.strokeStyle = neon; c.lineWidth = 4; c.stroke();
    c.save(); c.shadowColor = neon; c.shadowBlur = 18; c.font = "800 46px monospace"; c.fillStyle = neon; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("</>", cx, top + h * 0.34 + 33); c.restore();
    // saku kanguru: trapesium membulat, jahitan putus-putus, bukaan miring gelap
    c.beginPath(); c.moveTo(cx - w * 0.34, top + h * 0.9); c.lineTo(cx - w * 0.3, top + h * 0.6); c.quadraticCurveTo(cx, top + h * 0.57, cx + w * 0.3, top + h * 0.6); c.lineTo(cx + w * 0.34, top + h * 0.9); c.closePath();
    c.fillStyle = shade(base, 0.9); c.fill(); ink(c, 6);
    c.strokeStyle = shade(base, 1.4); c.lineWidth = 3; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(cx - w * 0.31, top + h * 0.88); c.lineTo(cx - w * 0.275, top + h * 0.62); c.quadraticCurveTo(cx, top + h * 0.595, cx + w * 0.275, top + h * 0.62); c.lineTo(cx + w * 0.31, top + h * 0.88); c.stroke(); c.setLineDash([]);
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * w * 0.3, top + h * 0.6); c.lineTo(cx + sx * w * 0.34, top + h * 0.9); c.strokeStyle = "rgba(0,0,0,0.45)"; c.lineWidth = 9; c.stroke(); }
    // lipatan kain + rib bawah
    c.strokeStyle = "rgba(0,0,0,0.22)"; c.lineWidth = 4; for (const [x0, y0, x1, y1] of [[-0.42, 0.45, -0.3, 0.55], [0.4, 0.4, 0.32, 0.52]]) { c.beginPath(); c.moveTo(cx + w * x0, top + h * y0); c.lineTo(cx + w * x1, top + h * y1); c.stroke(); }
    c.fillStyle = shade(base, 0.72); c.fillRect(cx - w, top + h - 30, w * 2, 30); L(cx - w, top + h - 30, cx + w, top + h - 30, 6);
    c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 3; for (let x = cx - w; x < cx + w; x += 10) { c.beginPath(); c.moveTo(x, top + h - 26); c.lineTo(x, top + h - 2); c.stroke(); }
  } else if (style === "batik") {
    // kemeja batik: motif kawung/parang sederhana berwarna aksen
    c.save(); for (let y = top + 18; y < top + h; y += 44) for (let x = cx - w * 0.6 + ((y / 44) % 2) * 22; x < cx + w * 0.6; x += 44) {
      c.fillStyle = acc; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * Math.PI / 2) * 9, y + Math.sin(k * Math.PI / 2) * 9, 9, 5, k * Math.PI / 2, 0, 7); c.fill(); }
      c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = shirt; c.fill();
    } c.restore();
    c.beginPath(); c.moveTo(cx - 40, top - 4); c.lineTo(cx, top + 42); c.lineTo(cx + 40, top - 4); c.closePath(); c.fillStyle = shade(base, 0.8); c.fill(); ink(c, 7);
    L(cx, top + 42, cx, top + h, 5);
    for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx + 11, top + 62 + k * 34, 6, 0, 7); c.fillStyle = "#f2ead8"; c.fill(); ink(c, 3); }
    rr(c, cx - w * 0.38, top + 54, 46, 40, 5); c.fillStyle = shade(base, 0.9); c.fill(); ink(c, 5);
  } else if (style === "daster") {
    // daster bermotif bunga
    for (let y = top + 24; y < top + h + 10; y += 52) for (let x = cx - w * 0.6 + ((y / 52) % 2) * 26; x < cx + w * 0.6; x += 52) {
      for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.257) * 9, y + Math.sin(k * 1.257) * 9, 8, 5, k * 1.257, 0, 7); c.fillStyle = acc; c.fill(); }
      c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = shirt; c.fill();
    }
    c.beginPath(); c.ellipse(cx, top, 46, 26, 0, 0, Math.PI); c.fillStyle = shade(base, 0.85); c.fill(); ink(c, 7);
  } else if (style === "seragam") {
    L(cx, top, cx, top + h, 6);
    for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx + 12, top + 40 + k * 38, 7, 0, 7); c.fillStyle = "#e0c060"; c.fill(); ink(c, 3); }
    for (const sx of [-1, 1]) { rr(c, cx + sx * w * 0.24 - 26, top + 40, 52, 44, 6); c.fillStyle = shade(base, 0.85); c.fill(); ink(c, 5); L(cx + sx * w * 0.24 - 26, top + 52, cx + sx * w * 0.24 + 26, top + 52, 4); }
    c.beginPath(); c.moveTo(cx - 30, top - 2); c.lineTo(cx, top + 34); c.lineTo(cx + 30, top - 2); c.closePath(); c.fillStyle = shirt; c.fill(); ink(c, 6);
    rr(c, cx - 9, top + 8, 18, 56, 5); c.fillStyle = acc; c.fill(); ink(c, 4);
    c.fillStyle = "#2a2420"; c.fillRect(cx - w, top + h * 0.7, w * 2, 22); L(cx - w, top + h * 0.7, cx + w, top + h * 0.7, 5); L(cx - w, top + h * 0.7 + 22, cx + w, top + h * 0.7 + 22, 5);
    rr(c, cx - 18, top + h * 0.7 - 3, 36, 28, 4); c.fillStyle = "#d8b860"; c.fill(); ink(c, 4);
  } else if (style === "kemeja") {
    c.beginPath(); c.moveTo(cx - 40, top - 4); c.lineTo(cx, top + 46); c.lineTo(cx + 40, top - 4); c.closePath(); c.fillStyle = shirt; c.fill(); ink(c, 7);
    L(cx, top + 46, cx, top + h, 5);
    for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx + 11, top + 66 + k * 34, 6, 0, 7); c.fillStyle = "#f2ead8"; c.fill(); ink(c, 3); }
    rr(c, cx - w * 0.36, top + 56, 44, 38, 5); ink(c, 5);
  } else if (style === "kaos") {
    for (let y = top + 34; y < top + h; y += 46) { c.fillStyle = acc; c.fillRect(cx - w, y, w * 2, 18); }
    c.beginPath(); c.ellipse(cx, top, 40, 22, 0, 0, Math.PI); c.fillStyle = shade(base, 0.9); c.fill(); ink(c, 7);
  }
  if (o.ransel) for (const sx of [-1, 1]) { rr(c, cx + sx * w * 0.43 - 7, top + 6, 14, h * 0.62, 6); c.fillStyle = shade(o.ransel, 0.8); c.fill(); ink(c, 5); }
  c.restore();
  // ulang garis luar badan
  c.beginPath();
  c.moveTo(cx - w * 0.42, top); c.lineTo(cx + w * 0.42, top); c.quadraticCurveTo(cx + w * 0.5, top, cx + w * 0.5, top + 26);
  c.lineTo(cx + w * 0.54, top + h - 36); c.quadraticCurveTo(cx + w * 0.54, top + h, cx + w * 0.4, top + h);
  c.lineTo(cx - w * 0.4, top + h); c.quadraticCurveTo(cx - w * 0.54, top + h, cx - w * 0.54, top + h - 36);
  c.lineTo(cx - w * 0.5, top + 26); c.quadraticCurveTo(cx - w * 0.5, top, cx - w * 0.42, top); c.closePath(); ink(c, 10);
}
function syal(c: CanvasRenderingContext2D, cx: number, y: number, col: string, col2: string, sway: number) {
  const knit = (x: number, yy: number, w: number, h: number, rot: number) => {
    c.save(); c.translate(x, yy); c.rotate(rot);
    rr(c, -w / 2, 0, w, h, 14); c.save(); c.clip();
    for (let k = 0; k < h; k += 26) { c.fillStyle = (k / 26) % 2 ? col2 : col; c.fillRect(-w, k, w * 2, 26); }
    c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 3; for (let k = 6; k < h; k += 9) { c.beginPath(); c.moveTo(-w, k); c.lineTo(w, k + 4); c.stroke(); }
    c.restore(); rr(c, -w / 2, 0, w, h, 14); ink(c, 8);
    c.strokeStyle = INK; c.lineWidth = 4; for (let k = -w / 2 + 8; k < w / 2; k += 10) { c.beginPath(); c.moveTo(k, h); c.lineTo(k, h + 12); c.stroke(); } // rumbai
    c.restore();
  };
  knit(cx - 78, y + 14, 40, 128, 0.18 + sway * 0.1);
  knit(cx - 46, y + 20, 36, 92, 0.04 - sway * 0.08);
  rr(c, cx - 92, y - 24, 184, 40, 20); c.save(); c.clip(); for (let k = -92; k < 92; k += 26) { c.fillStyle = ((k + 92) / 26) % 2 ? col2 : col; c.fillRect(cx + k, y - 24, 26, 40); } c.restore(); rr(c, cx - 92, y - 24, 184, 40, 20); ink(c, 9);
}

/* ---------------------------------------------------------------- gambar tokoh utuh */
export function gambarTokoh(c: CanvasRenderingContext2D, s: Warga, p: Pose) {
  c.clearRect(0, 0, CW, CH);
  const o = s.outfit ?? {};
  const q = s.pose2 ?? {};
  const cx = CW / 2, ground = CH - 20 + p.bob;
  const hip = ground - 380 + (q.jongkok ?? 0), top = hip - 320, headCy = top - 96, R = 142;
  const glove = o.gloves ?? "#8a5632", boot = o.shoes ?? "#7a4a2a";
  const dir = Math.sign(p.look) || 0;
  // kaki: garis + lutut, sepatu bot
  if (!s.half) for (const [sx, a] of [[-1, p.legL], [1, p.legR]] as const) {
    // jongkok/duduk: paha membuka ke samping, kaki tetap menapak (lutut menekuk otomatis)
    let ang = a, bend = -a * 0.6;
    const ql = sx < 0 ? q.legL : q.legR;
    if (ql) { ang = ql[0]; bend = ql[1]; }
    else if (q.jongkok) { const V = 300 - q.jongkok, a2 = -sx * 0.12; const th = Math.acos(Math.max(-1, Math.min(1, V / 150 - Math.cos(a2)))); ang = sx * th + a * 0.3; bend = a2 - ang; }
    const x0 = cx + sx * 40, y0 = hip - 10;
    // garis kaki dulu, celana menimpanya (garis hanya tampak di bagian kaki yang terbuka)
    const end = garisSendi(c, x0, y0, 300, ang, bend, 14);
    if (s.celana) { // celana: ruas kain tebal menutup paha (+ betis untuk komprang/gulung)
      const panj = s.celana.model === "pendek" ? 0.42 : s.celana.model === "komprang" ? 0.86 : 0.78;
      const kx = x0 + Math.sin(ang) * 150, ky = y0 + Math.cos(ang) * 150, a2 = ang + bend;
      const sisa = Math.max(0, panj - 0.5) * 300;
      const tx = kx + Math.sin(a2) * Math.min(150, sisa), ty = ky + Math.cos(a2) * Math.min(150, sisa);
      const ex = x0 + Math.sin(ang) * 300 * panj, ey = y0 + Math.cos(ang) * 300 * panj;
      const tebal = s.celana.model === "komprang" ? 96 : 80;
      c.beginPath(); c.moveTo(x0, y0 - 6); c.lineTo(kx, ky); if (panj > 0.5) c.lineTo(tx, ty); else c.lineTo(ex, ey);
      c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = INK; c.lineWidth = tebal + 16; c.stroke(); c.strokeStyle = s.celana.warna; c.lineWidth = tebal; c.stroke();
      if (s.celana.model === "gulung") { const gx = panj > 0.5 ? tx : ex, gy = panj > 0.5 ? ty : ey; rr(c, gx - 38, gy - 14, 76, 26, 10); c.fillStyle = shade(s.celana.warna, 1.18); c.fill(); ink(c, 7); }
    }
    if ((s.alas ?? "bot") === "bot") sepatu(c, end.x, end.y + 8, boot, dir);
    else kakiTelanjang(c, end.x, end.y + 8, s.kulit ?? "#e2a676", dir, s.alas === "sandal" ? boot : undefined);
  }
  // sarung / rok tabung menutup kaki atas (motif kotak-kotak atau bunga)
  const tabung = o.sarung ?? o.rok;
  if (tabung && !s.half) {
    const y0 = hip - 30, y1 = o.rok ? ground - 96 : ground - 130, w0 = 112, w1 = o.rok ? 112 : 100;
    const tb = () => { c.beginPath(); c.moveTo(cx - w0, y0); c.lineTo(cx + w0, y0); c.lineTo(cx + w1, y1); c.quadraticCurveTo(cx, y1 + 14, cx - w1, y1); c.closePath(); };
    tb(); const tg = c.createLinearGradient(cx - w0, 0, cx + w0, 0); tg.addColorStop(0, shade(tabung, 0.82)); tg.addColorStop(0.35, shade(tabung, 1.1)); tg.addColorStop(1, shade(tabung, 0.7)); c.fillStyle = tg; c.fill();
    c.save(); tb(); c.clip();
    if (o.sarung) { c.globalAlpha = 0.5; for (let x = cx - w0; x < cx + w0; x += 34) { c.fillStyle = shade(tabung, 0.6); c.fillRect(x, y0, 12, y1 - y0 + 20); } for (let y = y0 + 10; y < y1; y += 34) { c.fillStyle = shade(tabung, 1.35); c.fillRect(cx - w0, y, w0 * 2, 10); } c.globalAlpha = 1;
      c.beginPath(); c.moveTo(cx - 30, y0 + 8); c.quadraticCurveTo(cx - 10, y0 + 70, cx - 34, y1 - 10); c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 5; c.stroke(); }
    else for (let y = y0 + 30; y < y1; y += 50) for (let x = cx - w0 + 20 + ((y / 50) % 2) * 24; x < cx + w0; x += 50) { for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.257) * 8, y + Math.sin(k * 1.257) * 8, 7, 4, k * 1.257, 0, 7); c.fillStyle = o.accent ?? "#f0c040"; c.fill(); } }
    c.restore(); tb(); ink(c, 9);
  }
  c.save(); if (q.condong) { c.translate(cx, hip); c.rotate(q.condong); c.translate(-cx, -hip); }
  // tudung hoodie (bagian belakang, di balik kepala)
  if (s.hat === "hoodie") {
    const col = s.hatColor ?? s.body;
    const tud = () => { c.beginPath(); c.moveTo(cx - R * 1.32, headCy + R * 1.0); c.bezierCurveTo(cx - R * 1.5, headCy - R * 0.3, cx - R * 0.85, headCy - R * 1.42, cx + R * 0.12, headCy - R * 1.46); c.bezierCurveTo(cx + R * 0.95, headCy - R * 1.36, cx + R * 1.5, headCy - R * 0.25, cx + R * 1.32, headCy + R * 1.0); c.closePath(); };
    tud(); const hg2 = c.createRadialGradient(cx - R * 0.5, headCy - R * 0.7, R * 0.15, cx, headCy, R * 1.5); hg2.addColorStop(0, shade(col, 1.4)); hg2.addColorStop(0.55, col); hg2.addColorStop(1, shade(col, 0.6)); c.fillStyle = hg2; c.fill();
    c.save(); tud(); c.clip(); c.beginPath(); c.ellipse(cx + R * 1.2, headCy, R * 0.75, R * 1.6, 0, 0, 7); c.fillStyle = "rgba(10,10,30,0.25)"; c.fill(); c.restore();
    tud(); ink(c, 10);
    c.beginPath(); c.moveTo(cx + R * 0.12, headCy - R * 1.44); c.quadraticCurveTo(cx + R * 0.05, headCy - R * 1.25, cx + R * 0.02, headCy - R * 1.12); c.strokeStyle = shade(col, 0.55); c.lineWidth = 5; c.stroke(); // jahitan tengah
    c.beginPath(); c.ellipse(cx, headCy + R * 0.12, R * 1.14, R * 1.17, 0, 0, 7); c.fillStyle = shade(col, 0.4); c.fill(); // lapisan dalam gelap
  }
  // lengan belakang badan tidak ada; lengan digambar setelah badan agar di depan
  badan(c, cx, top, o.buncit ? 272 : 230, 330, s.body, o);
  if (s.tambalan) { c.save(); c.translate(cx + 52, top + 210); c.rotate(-0.18); rr(c, -26, -20, 52, 40, 4); c.fillStyle = s.tambalan; c.fill(); ink(c, 5); c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([6, 6]); rr(c, -20, -14, 40, 28, 3); c.stroke(); c.setLineDash([]); c.restore(); }
  if (s.gulungTali) { // gulungan tali tambang tersampir dari bahu kiri ke pinggang kanan
    c.save(); c.translate(cx - 6, top + 150); c.rotate(-0.62);
    for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(0, 0, 150 - k * 7, 34 - k * 3, 0, 0, 7); c.strokeStyle = INK; c.lineWidth = 22; c.stroke(); c.strokeStyle = k % 2 ? "#c9a46a" : "#b38c52"; c.lineWidth = 13; c.stroke(); }
    c.strokeStyle = "rgba(80,50,20,0.55)"; c.lineWidth = 3; for (let a = 0; a < 6.28; a += 0.22) { const x = Math.cos(a) * 150, y = Math.sin(a) * 34; c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.stroke(); }
    c.restore();
  }
  if (o.syal) syal(c, cx, top + 4, o.syal, o.accent ?? "#f2ead8", p.armL * 0.5);
  if (s.handuk) handuk(c, cx, top + 4, s.handuk, p.armL * 0.5);
  if (s.headphone) { // headphone melingkar di leher: bando + 2 bantalan dengan cincin neon
    c.beginPath(); c.ellipse(cx, top + 6, 118, 46, 0, 0.05, Math.PI - 0.05); c.strokeStyle = INK; c.lineWidth = 22; c.stroke(); c.strokeStyle = "#2a2a32"; c.lineWidth = 13; c.stroke();
    for (const sx of [-1, 1]) {
      c.beginPath(); c.ellipse(cx + sx * 108, top + 22, 34, 44, sx * 0.25, 0, 7); c.fillStyle = "#24242c"; c.fill(); ink(c, 8);
      c.beginPath(); c.ellipse(cx + sx * 108, top + 22, 20, 28, sx * 0.25, 0, 7); c.fillStyle = s.headphone; c.fill(); ink(c, 5);
      c.beginPath(); c.ellipse(cx + sx * 102, top + 12, 6, 10, sx * 0.25, 0, 7); c.fillStyle = "rgba(255,255,255,0.5)"; c.fill();
    }
  }
  if (s.peluit) { // tali peluit kuning + peluit perak di dada
    c.beginPath(); c.moveTo(cx - 44, top + 2); c.quadraticCurveTo(cx - 6, top + 120, cx + 8, top + 138); c.moveTo(cx + 44, top + 2); c.quadraticCurveTo(cx + 14, top + 120, cx + 8, top + 138); c.strokeStyle = "#e8c020"; c.lineWidth = 6; c.stroke();
    rr(c, cx - 10, top + 134, 46, 24, 10); const pg = c.createLinearGradient(0, top + 134, 0, top + 158); pg.addColorStop(0, "#f4f6f8"); pg.addColorStop(1, "#8a9098"); c.fillStyle = pg; c.fill(); ink(c, 5);
  }
  const shoulder = top + 50;
  const holdR = s.mug ? "mug" : s.mic ? "mic" : s.remot ? "remot" : undefined;
  const LL = 250 * (q.lenganPanjang ?? 1);
  const lA = q.armL ? garisSendi(c, cx - 104, shoulder, LL, q.armL[0], q.armL[1], 13) : garisSendi(c, cx - 104, shoulder, LL, -0.35 + p.armL - (s.armL ?? 0) * 1.9, p.elbowL + (s.armL ?? 0) * 0.3, 13);
  if (s.ember) { // ember cucian biru tergantung di tangan kiri, isi baju warna-warni
    const ex = lA.x, ey = lA.y + 40;
    c.beginPath(); c.moveTo(ex - 44, ey + 16); c.lineTo(ex + 44, ey + 16); c.lineTo(ex + 34, ey + 96); c.lineTo(ex - 34, ey + 96); c.closePath(); const bg = c.createLinearGradient(ex - 44, 0, ex + 44, 0); bg.addColorStop(0, "#5aa8f0"); bg.addColorStop(1, "#2a6ab8"); c.fillStyle = bg; c.fill(); ink(c, 7);
    for (const [dx, col] of [[-22, "#f2ece0"], [4, "#ffd23a"], [24, "#e8402a"]] as const) { c.beginPath(); c.ellipse(ex + dx, ey + 14, 22, 14, 0.3, 0, 7); c.fillStyle = col; c.fill(); ink(c, 4); }
    c.beginPath(); c.ellipse(ex, ey + 16, 46, 10, 0, 0, 7); ink(c, 6);
    c.beginPath(); c.moveTo(ex - 40, ey + 14); c.quadraticCurveTo(ex, ey - 36, ex + 40, ey + 14); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
  }
  tangan(c, lA.x, lA.y, -lA.a, glove, 1, undefined, o.tangan === "polos");
  const lenganKanan = () => { const rA = q.armR ? garisSendi(c, cx + 104, shoulder, LL, q.armR[0], q.armR[1], 13) : garisSendi(c, cx + 104, shoulder, LL, 0.35 + p.armR, p.elbowR, 13); tangan(c, rA.x, rA.y, -rA.a, glove, -1, holdR, o.tangan === "polos"); };
  if (!s.mic) lenganKanan(); // pose mikrofon: tangan di depan mulut -> digambar setelah kepala
  c.save(); if (q.kepalaMiring) { c.translate(cx, top); c.rotate(q.kepalaMiring); c.translate(-cx, -top); }
  // kepala: lingkaran putih bergradasi halus + garis tinta
  c.beginPath(); c.arc(cx, headCy, R, 0, Math.PI * 2);
  const hg = c.createRadialGradient(cx - R * 0.35, headCy - R * 0.4, R * 0.2, cx, headCy, R * 1.05);
  hg.addColorStop(0, "#ffffff"); hg.addColorStop(0.7, o.skin ?? "#f8f6f0"); hg.addColorStop(1, shade(o.skin ?? "#f8f6f0", 0.82));
  c.fillStyle = hg; c.fill(); ink(c, 11);
  wajah(c, cx, headCy + 22, s.expr, s.mouth ?? 0, !!s.blink, p.look);
  if (s.keriput) { const lx = p.look * 12; c.strokeStyle = "rgba(40,28,20,0.55)"; c.lineWidth = 4; c.lineCap = "round";
    for (const yy of [-92, -80]) { c.beginPath(); c.moveTo(cx - 40 + lx, headCy + yy); c.quadraticCurveTo(cx + lx, headCy + yy - 6, cx + 40 + lx, headCy + yy); c.stroke(); }
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * 76 + lx, headCy + 10); c.lineTo(cx + sx * 92 + lx, headCy + 2); c.moveTo(cx + sx * 76 + lx, headCy + 20); c.lineTo(cx + sx * 92 + lx, headCy + 20); c.stroke();
      c.beginPath(); c.moveTo(cx + sx * 48 + lx, headCy + 62); c.quadraticCurveTo(cx + sx * 58 + lx, headCy + 82, cx + sx * 52 + lx, headCy + 98); c.stroke(); } }
  if (s.kumis) { // kumis tebal melengkung
    const lx = p.look * 12, my = headCy + 22 + 44;
    c.beginPath(); c.moveTo(cx + lx, my); c.bezierCurveTo(cx - 22 + lx, my - 16, cx - 66 + lx, my - 10, cx - 76 + lx, my + 18); c.bezierCurveTo(cx - 46 + lx, my + 6, cx - 20 + lx, my + 14, cx + lx, my + 8);
    c.bezierCurveTo(cx + 20 + lx, my + 14, cx + 46 + lx, my + 6, cx + 76 + lx, my + 18); c.bezierCurveTo(cx + 66 + lx, my - 10, cx + 22 + lx, my - 16, cx + lx, my); c.fillStyle = s.kumisAbu ? "#b9b4ac" : "#1e1410"; c.fill(); if (s.kumisAbu) ink(c, 5);
  }
  if (s.kacamata) { // kacamata hitam: lensa membulat bergradasi + kilau miring + gagang
    const ey = headCy + 14, lx = p.look * 12;
    for (const sx of [-1, 1]) {
      rr(c, cx + sx * 44 + lx - 36, ey - 24, 72, 50, 20);
      const lg = c.createLinearGradient(0, ey - 24, 0, ey + 26); lg.addColorStop(0, "#2a3040"); lg.addColorStop(1, "#08090c"); c.fillStyle = lg; c.fill(); ink(c, 8);
      c.save(); rr(c, cx + sx * 44 + lx - 36, ey - 24, 72, 50, 20); c.clip(); c.beginPath(); c.moveTo(cx + sx * 44 + lx - 20, ey - 30); c.lineTo(cx + sx * 44 + lx - 4, ey - 30); c.lineTo(cx + sx * 44 + lx - 30, ey + 30); c.lineTo(cx + sx * 44 + lx - 46, ey + 30); c.closePath(); c.fillStyle = "rgba(255,255,255,0.32)"; c.fill(); c.restore();
    }
    c.beginPath(); c.moveTo(cx - 8 + lx, ey - 8); c.quadraticCurveTo(cx + lx, ey - 16, cx + 8 + lx, ey - 8); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * 80 + lx, ey - 12); c.lineTo(cx + sx * (R - 4), ey - 18); c.stroke(); }
  }
  if (s.uban) for (const sx of [-1, 1]) { // uban: jambang abu di pelipis
    c.beginPath(); c.moveTo(cx + sx * R * 0.98, headCy - R * 0.4); c.quadraticCurveTo(cx + sx * R * 1.1, headCy - R * 0.05, cx + sx * R * 0.96, headCy + R * 0.22); c.lineTo(cx + sx * R * 0.84, headCy - R * 0.05); c.lineTo(cx + sx * R * 0.86, headCy - R * 0.36); c.closePath(); c.fillStyle = "#c8c4bc"; c.fill(); ink(c, 6); }
  if (!TOPI_3D) topi(c, cx, headCy, R, s);
  if (s.udeng) udeng(c, cx, headCy, R, s.udeng);
  if (s.caping) caping(c, cx, headCy, R);
  if (s.wajan !== undefined) { // wajan terbalik jadi "antena" di kepala + kawat
    c.save(); c.translate(cx, headCy - R * 0.78); c.rotate(s.wajan * 0.25);
    c.beginPath(); c.moveTo(-R * 1.25, 0); c.bezierCurveTo(-R * 1.1, -R * 0.95, R * 1.1, -R * 0.95, R * 1.25, 0); c.closePath();
    const wg = c.createRadialGradient(-R * 0.4, -R * 0.5, 4, 0, -R * 0.2, R * 1.3); wg.addColorStop(0, "#8a8c92"); wg.addColorStop(0.5, "#3c3e44"); wg.addColorStop(1, "#1a1b1e"); c.fillStyle = wg; c.fill(); ink(c, 10);
    rr(c, -R * 1.32, -10, R * 2.64, 20, 10); c.fillStyle = "#5a5c62"; c.fill(); ink(c, 8); // bibir wajan
    rr(c, R * 1.25, -14, R * 0.75, 26, 12); c.fillStyle = "#6a3e20"; c.fill(); ink(c, 8); // gagang kayu
    c.beginPath(); c.moveTo(0, -R * 0.7); c.lineTo(R * 0.1, -R * 1.35); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); // kawat antena
    c.beginPath(); c.arc(R * 0.1, -R * 1.42, 13, 0, 7); c.fillStyle = "#e8402a"; c.fill(); ink(c, 6);
    c.strokeStyle = "#c0c4cc"; c.lineWidth = 4; for (const k of [-0.5, 0.3]) { c.beginPath(); c.moveTo(R * k, -R * 0.55); c.quadraticCurveTo(R * (k + 0.2), -R * 0.9, R * (k + 0.5), -R * 0.75); c.stroke(); } // selotip
    c.restore();
  }
  c.restore(); // kepala miring
  if (s.mic) lenganKanan();
  if (s.basah) { // basah kuyup: kilap air + tetesan jatuh + rambut/topi menetes
    c.save(); c.fillStyle = "rgba(120,190,255,0.85)"; c.strokeStyle = INK; c.lineWidth = 4;
    const tetes = (x: number, y: number, k: number) => { c.beginPath(); c.moveTo(x, y - 14 * k); c.quadraticCurveTo(x + 9 * k, y, x, y + 8 * k); c.quadraticCurveTo(x - 9 * k, y, x, y - 14 * k); c.closePath(); c.fill(); c.stroke(); };
    for (let i = 0; i < 9; i++) { const ph = (p.bob * 0.1 + i * 0.37) % 1; tetes(cx - 170 + ((i * 97) % 340), top - 60 + ((i * 53) % 260) + ph * 80, 1 + (i % 3) * 0.3); }
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * 70, headCy - R * 0.6); c.lineTo(cx + sx * 76, headCy - R * 0.1); c.strokeStyle = "rgba(160,215,255,0.9)"; c.lineWidth = 6; c.stroke(); }
    c.restore();
  }
  c.restore(); // condong
}

/** kaki telanjang (warna kulit) + sandal jepit opsional */
function kakiTelanjang(c: CanvasRenderingContext2D, x: number, y: number, kulit: string, dir: number, sandal?: string) {
  c.save(); c.translate(x, y);
  if (sandal) { rr(c, -44 + dir * 6, -12, 88 + Math.abs(dir) * 14, 20, 9); c.fillStyle = sandal; c.fill(); ink(c, 7); }
  c.beginPath(); c.moveTo(-12, -60); c.lineTo(12, -60); c.lineTo(14, -24); c.quadraticCurveTo(26 + dir * 18, -26, 34 + dir * 14, -12); c.lineTo(-32 + dir * 6, -12); c.quadraticCurveTo(-24, -26, -14, -26); c.closePath();
  const g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, shade(kulit, 1.08)); g.addColorStop(1, shade(kulit, 0.86)); c.fillStyle = g; c.fill(); ink(c, 7);
  if (sandal) { c.beginPath(); c.moveTo(-20, -14); c.quadraticCurveTo(4 + dir * 10, -34, 26 + dir * 8, -14); c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); c.strokeStyle = "#3a8a5a"; c.lineWidth = 6; c.stroke(); }
  c.restore();
}
/** handuk kecil putih bergaris tersampir di leher, ujung menjuntai di dada */
function handuk(c: CanvasRenderingContext2D, cx: number, y: number, col: string, sway: number) {
  const ujung = (x: number, rot: number, h: number) => {
    c.save(); c.translate(x, y + 6); c.rotate(rot); rr(c, -24, 0, 48, h, 10); c.fillStyle = col; c.fill();
    c.save(); c.clip(); c.fillStyle = "rgba(60,110,170,0.55)"; c.fillRect(-30, h - 36, 60, 9); c.fillRect(-30, h - 22, 60, 5); c.fillStyle = "rgba(0,0,0,0.08)"; c.fillRect(8, 0, 20, h); c.restore();
    rr(c, -24, 0, 48, h, 10); ink(c, 7);
    c.strokeStyle = INK; c.lineWidth = 3; for (let k = -18; k <= 18; k += 9) { c.beginPath(); c.moveTo(k, h); c.lineTo(k, h + 9); c.stroke(); }
    c.restore();
  };
  ujung(cx - 58, 0.1 + sway * 0.1, 150); ujung(cx + 58, -0.1 - sway * 0.08, 120);
  c.beginPath(); c.ellipse(cx, y - 2, 98, 30, 0, Math.PI * 1.02, Math.PI * 1.98, false); c.ellipse(cx, y + 2, 92, 24, 0, Math.PI * 1.98, Math.PI * 1.02, true); c.closePath();
  rr(c, cx - 96, y - 26, 192, 42, 20); c.fillStyle = col; c.fill(); ink(c, 8);
  c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = 4; for (let k = -80; k < 90; k += 22) { c.beginPath(); c.moveTo(cx + k, y - 20); c.lineTo(cx + k + 8, y + 10); c.stroke(); }
}
/** udeng batik Jawa: ikat kepala melingkar + simpul "mondolan" & dua ujung runcing mencuat di belakang */
function udeng(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string) {
  const motif = (path: () => void) => {
    path(); const g = c.createLinearGradient(cx - r, 0, cx + r, 0); g.addColorStop(0, shade(col, 1.2)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, 0.7)); c.fillStyle = g; c.fill();
    c.save(); path(); c.clip(); c.strokeStyle = "#e8c070"; c.lineWidth = 3;
    for (let y = cy - r * 1.4; y < cy; y += 26) for (let x = cx - r * 1.2 + ((y / 26) % 2) * 13; x < cx + r * 1.2; x += 26) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.stroke(); }
    c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 4; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(cx + k * r * 0.28, cy - r * 1.1); c.lineTo(cx + k * r * 0.24 + r * 0.1, cy - r * 0.5); c.stroke(); }
    c.restore(); path(); ink(c, 9);
  };
  // ujung runcing (sungu) di belakang kanan-atas
  for (const [a, l] of [[0.55, 0.62], [0.95, 0.5]] as const) { c.save(); c.translate(cx + r * 0.62, cy - r * 0.88); c.rotate(a); c.beginPath(); c.moveTo(-14, 0); c.lineTo(0, -r * l); c.lineTo(14, 0); c.closePath(); c.fillStyle = shade(col, 0.85); c.fill(); ink(c, 7); c.restore(); }
  motif(() => { c.beginPath(); c.moveTo(cx - r * 1.03, cy - r * 0.32); c.bezierCurveTo(cx - r * 1.12, cy - r * 1.3, cx + r * 1.12, cy - r * 1.3, cx + r * 1.03, cy - r * 0.32); c.quadraticCurveTo(cx, cy - r * 0.58, cx - r * 1.03, cy - r * 0.32); c.closePath(); });
  // lipatan pita di dahi
  c.beginPath(); c.moveTo(cx - r * 1.0, cy - r * 0.45); c.quadraticCurveTo(cx, cy - r * 0.74, cx + r * 1.0, cy - r * 0.45); c.lineTo(cx + r * 1.03, cy - r * 0.32); c.quadraticCurveTo(cx, cy - r * 0.58, cx - r * 1.03, cy - r * 0.32); c.closePath(); c.fillStyle = shade(col, 0.6); c.fill(); ink(c, 6);
}
/** caping bambu petani: kerucut lebar berbilah anyaman */
function caping(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const k = () => { c.beginPath(); c.moveTo(cx - r * 1.75, cy - r * 0.5); c.lineTo(cx, cy - r * 1.45); c.lineTo(cx + r * 1.75, cy - r * 0.5); c.quadraticCurveTo(cx, cy - r * 0.3, cx - r * 1.75, cy - r * 0.5); c.closePath(); };
  k(); const g = c.createLinearGradient(cx - r * 1.7, 0, cx + r * 1.7, 0); g.addColorStop(0, "#f0d48a"); g.addColorStop(0.5, "#d8b064"); g.addColorStop(1, "#a8823c"); c.fillStyle = g; c.fill();
  c.save(); k(); c.clip(); c.strokeStyle = "rgba(90,60,20,0.5)"; c.lineWidth = 3; for (let t = -1; t <= 1.001; t += 0.125) { c.beginPath(); c.moveTo(cx, cy - r * 1.45); c.lineTo(cx + t * r * 1.75, cy - r * 0.42); c.stroke(); } c.restore();
  k(); ink(c, 9);
}

/* ---------------------------------------------------------------- penutup kepala 3D (toon + garis tinta) */
const HR = 142 * PX; // jari-jari kepala (m)
const ramp3 = (() => { const d = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const INK3 = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const ribTex = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const cv = document.createElement("canvas"); cv.width = 64; cv.height = 16; const c = cv.getContext("2d")!; c.fillStyle = "#ffffff"; c.fillRect(0, 0, 64, 16); for (let x = 0; x < 64; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, "#9a9a9a"); g.addColorStop(0.5, "#ffffff"); g.addColorStop(1, "#9a9a9a"); c.fillStyle = g; c.fillRect(x, 0, 16, 16); } t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
const toon3Cache = new Map<string, THREE.Material>();
const toon3 = (col: string, rib = 0) => { const k = col + rib; if (!toon3Cache.has(k)) { const m = new THREE.MeshToonMaterial({ color: col, gradientMap: ramp3 }); if (rib) { const t = ribTex().clone(); t.repeat.set(rib, 1); t.needsUpdate = true; m.map = t; } toon3Cache.set(k, m); } return toon3Cache.get(k)!; };
const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * HR, y * HR)), seg);
const G3 = (() => {
  const capT = Math.acos(0.3); // tutup kepala sampai 0,3R di atas pusat (alis tetap terlihat)
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = (i % 2 ? 0.42 : 1) * HR * 0.16; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const vis = new THREE.Shape(); const a0 = -1.15, a1 = 1.15;
  vis.absarc(0, 0, HR * 1.34, a0, a1, false); vis.absarc(0, 0, HR * 1.0, a1, a0, true);
  const pom = new THREE.IcosahedronGeometry(HR * 0.24, 3); { const p = pom.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const n = 1 + 0.18 * Math.sin(v.x * 140) * Math.sin(v.y * 130) * Math.sin(v.z * 150); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); } pom.computeVertexNormals(); }
  return {
    dome: new THREE.SphereGeometry(HR * 1.05, 40, 20, 0, Math.PI * 2, 0, capT),
    band: lathe([[1.0, 0.24], [1.12, 0.26], [1.15, 0.38], [1.13, 0.52], [1.02, 0.55]]),
    pom,
    crown: lathe([[1.0, 0.42], [1.03, 0.7], [1.32, 0.98], [1.34, 1.05], [0.0, 1.08]]),
    capBand: lathe([[1.0, 0.4], [1.06, 0.42], [1.07, 0.66], [1.02, 0.68]]),
    cord: new THREE.TorusGeometry(HR * 1.095, HR * 0.035, 8, 48),
    visor: new THREE.ExtrudeGeometry(vis, { depth: HR * 0.06, bevelEnabled: true, bevelSize: HR * 0.02, bevelThickness: HR * 0.02, bevelSegments: 2, curveSegments: 24 }),
    star: new THREE.ExtrudeGeometry(star, { depth: HR * 0.05, bevelEnabled: true, bevelSize: HR * 0.015, bevelThickness: HR * 0.015, bevelSegments: 2 }),
    hair: new THREE.SphereGeometry(HR * 1.04, 40, 20, 0, Math.PI * 2, 0, Math.acos(0.42)),
    beret: new THREE.SphereGeometry(HR * 1.15, 32, 16),
    stalk: new THREE.CylinderGeometry(HR * 0.04, HR * 0.05, HR * 0.2, 8),
    helm: new THREE.SphereGeometry(HR * 1.13, 40, 20, 0, Math.PI * 2, 0, Math.acos(0.05)),
    rim: new THREE.TorusGeometry(HR * 1.13, HR * 0.07, 10, 48),
  };
})();
const M3: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; k?: number; p?: Vec3; r?: Vec3; s?: Vec3 }> = ({ g, m, k = 1.05, p, r, s }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh geometry={g} material={m} castShadow />
    <mesh geometry={g} material={INK3} scale={[k, k, k]} />
  </group>
);
const Topi3D: React.FC<{ s: Soldier }> = ({ s }) => {
  const hc = s.hatColor;
  if (s.hat === "kupluk") {
    const col = hc ?? "#c8463a";
    return (
      <group>
        <M3 g={G3.dome} m={toon3(col, 28)} k={1.045} s={[1, 1.14, 0.96]} />
        <M3 g={G3.band} m={toon3(new THREE.Color(col).multiplyScalar(0.86).getStyle(), 48)} k={1.04} s={[1, 1, 0.92]} />
        <M3 g={G3.pom} m={toon3("#f6efe2")} k={1.06} p={[0, HR * 1.28, -HR * 0.05]} />
      </group>
    );
  }
  if (s.hat === "polisi") {
    const col = hc ?? "#22283a";
    return (
      <group>
        <M3 g={G3.crown} m={toon3(col)} k={1.035} s={[1, 1, 0.92]} />
        <M3 g={G3.capBand} m={toon3(new THREE.Color(col).multiplyScalar(0.55).getStyle())} k={1.03} s={[1, 1, 0.93]} />
        <mesh geometry={G3.cord} position={[0, HR * 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.93, 1]}><meshStandardMaterial color="#e0bf5a" metalness={0.7} roughness={0.3} /></mesh>
        <M3 g={G3.visor} m={new THREE.MeshStandardMaterial({ color: "#0c0d10", metalness: 0.4, roughness: 0.18 })} k={1.04} p={[0, HR * 0.43, 0]} r={[Math.PI / 2 + 0.12, 0, Math.PI / 2]} s={[0.9, 0.62, 1]} />
        <mesh geometry={G3.star} position={[0, HR * 0.84, HR * 1.12]} rotation={[-0.3, 0, 0]}><meshStandardMaterial color="#e8c050" metalness={0.75} roughness={0.25} /></mesh>
      </group>
    );
  }
  if (s.hat === "rambut") return <M3 g={G3.hair} m={toon3(hc ?? "#4a3020", 40)} k={1.04} s={[1.02, 1.08, 0.95]} />;
  if (s.hat === "beret") {
    const col = hc ?? "#2a2b26";
    return (
      <group position={[HR * 0.12, HR * 0.68, 0]} rotation={[0.08, 0, -0.18]}>
        <M3 g={G3.beret} m={toon3(col)} k={1.04} s={[1, 0.3, 0.96]} />
        <M3 g={G3.stalk} m={toon3(col)} k={1.1} p={[0, HR * 0.38, 0]} />
      </group>
    );
  }
  if (s.hat === "helm") {
    const col = hc ?? "#556142";
    return (
      <group>
        <M3 g={G3.helm} m={toon3(col)} k={1.04} s={[1, 1, 0.95]} />
        <M3 g={G3.rim} m={toon3(col)} k={1.04} p={[0, HR * 0.05, 0]} r={[Math.PI / 2, 0, 0]} s={[1, 0.95, 1]} />
      </group>
    );
  }
  return null;
};

/* ---------------------------------------------------------------- komponen kartu */
export const Kapsul: React.FC<{ s: Warga & { remot?: boolean }; position: Vec3; rotY?: number; bob?: number; tint?: string; bayangan?: boolean }> = ({ s, position, rotY = 0, bob = 0, tint = "#ffffff", bayangan = true }) => {
  const camera = useThree((st) => st.camera);
  const { cv, tex, mat, depth } = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    return { cv, tex, mat, depth };
  }, []);
  const key = useRef("");
  const grp = useRef<THREE.Group>(null);
  const bobPx = useRef(0);
  // dihitung saat render frame (setelah Rig memperbarui kamera): arah billboard + lirikan mata
  const gambar = () => {
    const toCam = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
    let rel = rotY - toCam; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const look = Math.max(-1, Math.min(1, Math.sin(rel) * 1.4));
    const w = s.walk ?? -1, sw = w >= 0 ? Math.sin(w) * 0.42 : 0, arm = s.wave ?? 0;
    const pose: Pose = {
      legL: sw, legR: -sw, armL: -sw * 0.6 - 0.02, armR: sw * 0.6 + arm * 1.9,
      elbowL: 0.25, elbowR: s.siku ?? (s.mug ? 1.1 : -0.25 - arm * 0.3), bob: w >= 0 ? -Math.abs(Math.cos(w)) * 8 : 0, look,
    };
    bobPx.current = pose.bob;
    const k = JSON.stringify([s, pose.legL.toFixed(2), pose.armR.toFixed(2), pose.armL.toFixed(2), pose.look.toFixed(2), pose.bob.toFixed(1)]);
    if (k !== key.current) { key.current = k; gambarTokoh(cv.getContext("2d")!, s, pose); tex.needsUpdate = true; }
    if (grp.current) grp.current.rotation.y = toCam;
  };
  gambar();
  useFrame(gambar, 0);
  mat.color.set(tint);
  const H = CH * PX, Wd = CW * PX, sc = s.scale ?? 1;
  return (
    <group ref={grp} position={[position[0], position[1] + bob, position[2]]} scale={sc}>
      <mesh material={mat} customDepthMaterial={depth} position={[0, H / 2 - 20 * PX, 0]} castShadow>
        <planeGeometry args={[Wd, H]} />
      </mesh>
      {TOPI_3D && <group position={[0, (796 - bobPx.current) * PX, 0]}><Topi3D s={s} /></group>}
      {!s.half && bayangan && (
        <>
          {/* bayangan kontak tepat di bawah telapak (sedikit di belakang bidang kartu) agar kaki menapak */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.05]} scale={[1.25, 0.6, 1]}>
            <circleGeometry args={[0.3, 28]} />
            <meshBasicMaterial color="#2a1c10" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, -0.02]} scale={[1.6, 0.45, 1]}>
            <circleGeometry args={[0.12, 20]} />
            <meshBasicMaterial color="#1a1008" transparent opacity={0.45} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  );
};
