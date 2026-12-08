/* ================================================================== */
/* retroMat: material STANDAR untuk bangunan & barang gaya "retro".     */
/* Meniru render ilustrasi referensi:                                   */
/*   - gradasi vertikal per benda (atas terang → bawah gelap)          */
/*   - bayangan cel lembut berwarna (ungu-hangat), bukan hitam          */
/*   - kilap tepi hangat (fresnel) di sisi terang                       */
/*   - butiran kertas halus agar tidak terlihat "plastik 3D"            */
/* Tetap menerima lampu, bayangan nyata, IBL & lightmap three.js.       */
/* ================================================================== */
import * as THREE from "three";

export type RetroLook = {
  shadow: string; // warna bayangan (dikalikan ke albedo)
  rim: string; // warna kilap tepi
  celMid: number; // ambang terang/gelap (intensitas cahaya)
  celSoft: number; // kelembutan batas cel
  grad: number; // kekuatan gradasi vertikal
  rimK: number; // kekuatan kilap tepi
  grain: number; // butiran kertas
};
export const RETRO_LOOKS: Record<"senja" | "siang" | "malam", RetroLook> = {
  senja: { shadow: "#c0a0c4", rim: "#ffc890", celMid: 0.36, celSoft: 0.14, grad: 0.22, rimK: 0.35, grain: 0.05 },
  siang: { shadow: "#b0b4d8", rim: "#fff0d0", celMid: 0.36, celSoft: 0.14, grad: 0.18, rimK: 0.25, grain: 0.04 },
  malam: { shadow: "#3a3a6a", rim: "#9ab0ff", celMid: 0.5, celSoft: 0.25, grad: 0.25, rimK: 0.35, grain: 0.05 },
};
export let RETRO_LOOK: RetroLook = RETRO_LOOKS.senja;
export const setRetroLook = (l: RetroLook) => { RETRO_LOOK = l; cache.clear(); };

const cache = new Map<string, THREE.MeshStandardMaterial>();

export type RetroMatOpts = { color?: string; map?: THREE.Texture | null; y0?: number; y1?: number; rough?: number; metal?: number; emissive?: string; ei?: number; grad?: number; side?: THREE.Side; key?: string };

export const retroMat = (o: RetroMatOpts = {}): THREE.MeshStandardMaterial => {
  const L = RETRO_LOOK;
  const y0 = o.y0 ?? -0.5, y1 = o.y1 ?? 0.5;
  const k = o.map ? null : `${o.color}|${y0.toFixed(2)}|${y1.toFixed(2)}|${o.rough}|${o.metal}|${o.emissive}|${o.ei}|${o.grad}|${o.side}`;
  if (k && cache.has(k)) return cache.get(k)!;
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? "#ffffff", map: o.map ?? null, roughness: o.rough ?? 0.92, metalness: o.metal ?? 0,
    emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 0, side: o.side ?? THREE.FrontSide,
  });
  const uni = {
    uY0: { value: y0 }, uY1: { value: y1 },
    uShadow: { value: new THREE.Color(L.shadow) }, uRimC: { value: new THREE.Color(L.rim) },
    uMid: { value: L.celMid }, uSoft: { value: L.celSoft }, uGrad: { value: o.grad ?? L.grad }, uRimK: { value: L.rimK }, uGrain: { value: L.grain },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uY0; uniform float uY1; varying float vRY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRY = clamp((position.y - uY0) / max(uY1 - uY0, 1e-4), 0.0, 1.0);");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vRY; uniform vec3 uShadow; uniform vec3 uRimC; uniform float uMid; uniform float uSoft; uniform float uGrad; uniform float uRimK; uniform float uGrain;\nfloat rHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }",
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        {
          vec3 alb = max(diffuseColor.rgb, vec3(0.03));
          vec3 Lc = outgoingLight / alb;                       // warna & kuat cahaya yang diterima
          float f = dot(Lc, vec3(0.3333));
          float s = smoothstep(uMid - uSoft, uMid + uSoft, f); // 0 = sisi bayangan, 1 = sisi terang
          vec3 hue = Lc / max(f, 1e-3);
          vec3 lit = hue * max(f, uMid + uSoft * 0.5);
          vec3 shd = uShadow * (0.82 + 0.25 * clamp(f / uMid, 0.0, 1.0)) * mix(vec3(1.0), hue, 0.3);
          vec3 Lr = mix(shd, lit, s);
          Lr *= mix(1.0 - uGrad, 1.0 + uGrad * 0.55, vRY);  // gradasi vertikal benda
          vec3 col = alb * Lr;
          float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
          col += uRimC * fr * uRimK * s;                       // kilap tepi hangat
          col *= 1.0 + (rHash(floor(gl_FragCoord.xy * 0.5)) - 0.5) * uGrain; // butiran kertas
          outgoingLight = col;
        }
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => "retroMat1";
  if (k) cache.set(k, m);
  return m;
};

/** rentang tinggi lokal geometri (untuk gradasi per benda) */
export const yRange = (g: THREE.BufferGeometry): [number, number] => {
  if (!g.boundingBox) g.computeBoundingBox();
  return [g.boundingBox!.min.y, g.boundingBox!.max.y];
};

/** tekstur kerai jendela untuk lampu sorot (pola belang cahaya di dinding/lantai) */
let BLINDS: THREE.CanvasTexture | null = null;
export const blindsGobo = (slats = 9, gap = 0.45) => {
  if (BLINDS) return BLINDS;
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#000"; c.fillRect(0, 0, 256, 256);
  const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
  g.addColorStop(0, "#fff"); g.addColorStop(0.75, "#fff"); g.addColorStop(1, "#000");
  // jendela persegi dengan bilah kerai horizontal + kusen tengah
  const pad = 30, h = (256 - pad * 2) / slats;
  for (let i = 0; i < slats; i++) { c.fillStyle = g; c.fillRect(pad, pad + i * h, 256 - pad * 2, h * (1 - gap)); }
  c.fillStyle = "#000"; c.fillRect(124, 0, 8, 256);
  BLINDS = new THREE.CanvasTexture(cv);
  BLINDS.colorSpace = THREE.SRGBColorSpace;
  return BLINDS;
};

/** Material PBR semi-realistis untuk dunia 3D Hybrid (logam/kuningan mengilap, rel basah, aspal bertekstur) dipadukan dengan karakter 2D RetroCard. */
const pbrCache = new Map<string, THREE.MeshStandardMaterial>();
export type PbrMatOpts = {
  color?: string;
  map?: THREE.Texture | null;
  rough?: number;
  metal?: number;
  emissive?: string;
  ei?: number;
  envIntensity?: number;
  side?: THREE.Side;
  transparent?: boolean;
  opacity?: number;
};
export const pbrMat = (o: PbrMatOpts = {}): THREE.MeshStandardMaterial => {
  const k = o.map
    ? null
    : `pbr|${o.color}|${o.rough}|${o.metal}|${o.emissive}|${o.ei}|${o.envIntensity}|${o.side}|${o.transparent}|${o.opacity}`;
  if (k && pbrCache.has(k)) return pbrCache.get(k)!;
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? "#ffffff",
    map: o.map ?? null,
    roughness: o.rough ?? 0.45,
    metalness: o.metal ?? 0.15,
    emissive: o.emissive ?? "#000000",
    emissiveIntensity: o.ei ?? 0,
    envMapIntensity: o.envIntensity ?? 1.25,
    side: o.side ?? THREE.FrontSide,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
  });
  if (k) pbrCache.set(k, m);
  return m;
};
