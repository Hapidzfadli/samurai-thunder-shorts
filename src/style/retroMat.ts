/* ================================================================== */
/* retroMat: material STANDAR untuk bangunan & barang gaya "retro".     */
/* Meniru render ilustrasi referensi:                                   */
/*   - gradasi vertikal per benda (atas terang → bawah gelap)          */
/*   - bayangan cel lembut berwarna (ungu-hangat), bukan hitam          */
/*   - kilap tepi hangat (fresnel) di sisi terang                       */
/*   - butiran kertas halus agar tidak terlihat "plastik 3D"            */
/* Tetap menerima lampu, bayangan nyata, IBL & lightmap three.js.       */
/* ================================================================== */
import { useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";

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

/** Material PBR semi-realistis untuk dunia 3D Hybrid (logam/kuningan mengilap, rel basah, aspal/bata bertekstur PBR lengkap). */

const pbrCache = new Map<string, THREE.MeshStandardMaterial>();
const texSetCache = new Map<string, Promise<PbrTextureSet>>();
const texSetResolved = new Map<string, PbrTextureSet>();

export type PbrTextureSet = {
  map: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
  aoMap: THREE.Texture | null;
};

export type PbrMatOpts = {
  color?: string;
  map?: THREE.Texture | null;
  normalMap?: THREE.Texture | null;
  normalScale?: number | [number, number];
  roughnessMap?: THREE.Texture | null;
  aoMap?: THREE.Texture | null;
  aoMapIntensity?: number;
  aoChannel?: number;
  metalnessMap?: THREE.Texture | null;
  bumpMap?: THREE.Texture | null;
  bumpScale?: number;
  alphaMap?: THREE.Texture | null;
  alphaTest?: number;
  repeat?: number | [number, number];
  offset?: [number, number];
  rough?: number;
  metal?: number;
  emissive?: string;
  ei?: number;
  envIntensity?: number;
  side?: THREE.Side;
  transparent?: boolean;
  opacity?: number;
};

const toVec2 = (v: number | [number, number] | undefined, fallback: [number, number]): [number, number] =>
  typeof v === "number" ? [v, v] : v ?? fallback;

/** Menyetel RepeatWrapping + UV repeat/offset secara aman tanpa menimpa tekstur dasar milik pemanggil lain. */
export const applyUvRepeat = (
  tex: THREE.Texture | null | undefined,
  repeat?: number | [number, number],
  offset?: [number, number],
): THREE.Texture | null => {
  if (!tex) return null;
  const rep = toVec2(repeat, [tex.repeat.x, tex.repeat.y]);
  const off = offset ?? [tex.offset.x, tex.offset.y];
  const needsClone =
    tex.wrapS !== THREE.RepeatWrapping ||
    tex.wrapT !== THREE.RepeatWrapping ||
    Math.abs(tex.repeat.x - rep[0]) > 1e-4 ||
    Math.abs(tex.repeat.y - rep[1]) > 1e-4 ||
    Math.abs(tex.offset.x - off[0]) > 1e-4 ||
    Math.abs(tex.offset.y - off[1]) > 1e-4;
  const target = needsClone ? tex.clone() : tex;
  target.wrapS = THREE.RepeatWrapping;
  target.wrapT = THREE.RepeatWrapping;
  target.repeat.set(rep[0], rep[1]);
  target.offset.set(off[0], off[1]);
  target.anisotropy = Math.max(target.anisotropy || 1, 4);
  if (needsClone) target.needsUpdate = true;
  return target;
};

export const pbrMat = (o: PbrMatOpts = {}): THREE.MeshStandardMaterial => {
  const rep = o.repeat ? toVec2(o.repeat, [1, 1]) : null;
  const off = o.offset ?? null;
  const ns = toVec2(o.normalScale, [1, 1]);
  const aoChan = o.aoChannel ?? 0;
  const k = `pbr|${o.color}|${o.map?.uuid ?? ""}|${o.normalMap?.uuid ?? ""}|${ns.join(",")}|${o.roughnessMap?.uuid ?? ""}|${o.aoMap?.uuid ?? ""}|${o.aoMapIntensity ?? ""}|${aoChan}|${o.metalnessMap?.uuid ?? ""}|${o.bumpMap?.uuid ?? ""}|${o.bumpScale ?? ""}|${o.alphaMap?.uuid ?? ""}|${o.alphaTest ?? ""}|${rep ? rep.join(",") : ""}|${off ? off.join(",") : ""}|${o.rough}|${o.metal}|${o.emissive}|${o.ei}|${o.envIntensity}|${o.side}|${o.transparent}|${o.opacity}`;
  if (pbrCache.has(k)) return pbrCache.get(k)!;

  const prep = (t: THREE.Texture | null | undefined) => (rep || off ? applyUvRepeat(t, rep ?? undefined, off ?? undefined) : t ?? null);
  const map = prep(o.map);
  const normalMap = prep(o.normalMap);
  const roughnessMap = prep(o.roughnessMap);
  let aoMap = prep(o.aoMap);
  if (aoMap && aoMap.channel !== aoChan) {
    aoMap = aoMap === o.aoMap ? aoMap.clone() : aoMap;
    aoMap.channel = aoChan;
    aoMap.needsUpdate = true;
  }
  const metalnessMap = prep(o.metalnessMap);
  const bumpMap = prep(o.bumpMap);
  const alphaMap = prep(o.alphaMap);

  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? "#ffffff",
    map,
    normalMap,
    normalScale: new THREE.Vector2(ns[0], ns[1]),
    roughnessMap,
    aoMap,
    aoMapIntensity: o.aoMapIntensity ?? 1.0,
    metalnessMap,
    bumpMap,
    bumpScale: o.bumpScale ?? 0.02,
    alphaMap,
    alphaTest: o.alphaTest ?? 0,
    roughness: o.rough ?? (roughnessMap ? 1.0 : 0.45),
    metalness: o.metal ?? 0.15,
    emissive: o.emissive ?? "#000000",
    emissiveIntensity: o.ei ?? 0,
    envMapIntensity: o.envIntensity ?? 1.25,
    side: o.side ?? THREE.FrontSide,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
  });
  pbrCache.set(k, m);
  return m;
};

let _texLoader: THREE.TextureLoader | null = null;
function loadSingleTex(relPath: string, srgb: boolean): Promise<THREE.Texture | null> {
  if (!_texLoader) _texLoader = new THREE.TextureLoader();
  return new Promise((resolve) => {
    _texLoader!.load(
      staticFile(relPath),
      (t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        t.needsUpdate = true;
        resolve(t);
      },
      undefined,
      () => resolve(null),
    );
  });
}

/** Memuat paket tekstur PBR (`textures/pbr/<slug>/albedo|normal|roughness|ao.jpg`) sekali dengan cache Promise. */
export function loadPbrTextureSetCached(setPath: string, hasAo = true): Promise<PbrTextureSet> {
  const clean = setPath.replace(/\/+$/, "");
  const key = `${clean}|ao=${hasAo ? 1 : 0}`;
  let p = texSetCache.get(key);
  if (!p) {
    p = Promise.all([
      loadSingleTex(`${clean}/albedo.jpg`, true),
      loadSingleTex(`${clean}/normal.jpg`, false),
      loadSingleTex(`${clean}/roughness.jpg`, false),
      hasAo ? loadSingleTex(`${clean}/ao.jpg`, false) : Promise.resolve(null),
    ]).then(([map, normalMap, roughnessMap, aoMap]) => {
      const res: PbrTextureSet = { map, normalMap, roughnessMap, aoMap };
      texSetResolved.set(key, res);
      return res;
    });
    texSetCache.set(key, p);
  }
  return p;
}

/** Hook Remotion-safe untuk memuat set tekstur PBR dengan repeat UV opsional + delayRender. */
export function usePbrTextures(
  setPath: string,
  opts?: { repeat?: number | [number, number]; offset?: [number, number]; hasAo?: boolean },
): PbrTextureSet {
  const clean = setPath.replace(/\/+$/, "");
  const hasAo = opts?.hasAo ?? true;
  const key = `${clean}|ao=${hasAo ? 1 : 0}`;
  const cached = texSetResolved.get(key) ?? null;
  const [baseSet, setBaseSet] = useState<PbrTextureSet | null>(cached);
  const { invalidate, advance } = useThree();
  const [handle] = useState(() => (cached ? null : delayRender(`pbr ${clean}`)));
  const releasedRef = useRef(Boolean(cached));

  useEffect(() => {
    if (texSetResolved.has(key)) {
      setBaseSet(texSetResolved.get(key)!);
      return;
    }
    let alive = true;
    loadPbrTextureSetCached(clean, hasAo).then((s) => {
      if (alive) setBaseSet(s);
    });
    return () => {
      alive = false;
    };
  }, [clean, hasAo, key]);

  useEffect(() => {
    if (!baseSet || handle === null || releasedRef.current) return;
    invalidate();
    let dead = false;
    const id = requestAnimationFrame(() => {
      if (dead) return;
      invalidate();
      advance(performance.now() / 1000, true);
      requestAnimationFrame(() => {
        if (dead) return;
        invalidate();
        advance(performance.now() / 1000, true);
        if (!releasedRef.current) {
          releasedRef.current = true;
          continueRender(handle);
        }
      });
    });
    return () => {
      dead = true;
      cancelAnimationFrame(id);
    };
  }, [baseSet, handle, invalidate, advance]);

  useEffect(() => {
    return () => {
      if (!releasedRef.current && handle !== null) {
        releasedRef.current = true;
        continueRender(handle);
      }
    };
  }, [handle]);

  const rep = opts?.repeat;
  const off = opts?.offset;
  return useMemo<PbrTextureSet>(() => {
    if (!baseSet) return { map: null, normalMap: null, roughnessMap: null, aoMap: null };
    if (!rep && !off) return baseSet;
    return {
      map: applyUvRepeat(baseSet.map, rep, off),
      normalMap: applyUvRepeat(baseSet.normalMap, rep, off),
      roughnessMap: applyUvRepeat(baseSet.roughnessMap, rep, off),
      aoMap: applyUvRepeat(baseSet.aoMap, rep, off),
    };
  }, [baseSet, rep, off]);
}

