/* ================================================================== */
/* Inti geometri ter-cache (G), shader garis tepi inverted hull       */
/* dengan tebal piksel konstan, langit gradasi, dan cache tekstur 2D. */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vec3 } from "./types";

export type { Vec3 };

/* ---------------- geometri (di-cache supaya tidak dibuat ulang tiap frame) ---------------- */
const gcache = new Map<string, THREE.BufferGeometry>();
const memo = (k: string, f: () => THREE.BufferGeometry) => {
  let g = gcache.get(k);
  if (!g) {
    g = f();
    gcache.set(k, g);
  }
  return g;
};

export const G = {
  box: (w: number, h: number, d: number) => memo(`box${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  cyl: (rt: number, rb: number, h: number, s = 18, open = false, t0 = 0, tl = Math.PI * 2) =>
    memo(`cyl${rt},${rb},${h},${s},${open},${t0},${tl}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, open, t0, tl)),
  sph: (r: number, w = 28, h = 18) => memo(`sph${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h)),
  dome: (r: number, th: number, w = 28) => memo(`dome${r},${th},${w}`, () => new THREE.SphereGeometry(r, w, 12, 0, Math.PI * 2, 0, th)),
  cap: (r: number, len: number, s = 16) => memo(`cap${r},${len},${s}`, () => new THREE.CapsuleGeometry(r, len, 6, s)),
  cone: (r: number, h: number, s = 14) => memo(`cone${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s)),
  tor: (R: number, r: number, rs = 8, ts = 28, arc = Math.PI * 2) => memo(`tor${R},${r},${rs},${ts},${arc}`, () => new THREE.TorusGeometry(R, r, rs, ts, arc)),
  ico: (r: number, d = 0) => memo(`ico${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  dodec: (r: number) => memo(`dod${r}`, () => new THREE.DodecahedronGeometry(r, 0)),
  annulus: (rIn: number, rOut: number, t0 = 0, tl = Math.PI * 2, depth = 0.03) =>
    memo(`ann${rIn},${rOut},${t0},${tl},${depth}`, () => {
      const sh = new THREE.Shape();
      sh.absarc(0, 0, rOut, t0, t0 + tl, false);
      sh.absarc(0, 0, rIn, t0 + tl, t0, true);
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 32 });
      g.translate(0, 0, -depth / 2);
      g.rotateX(Math.PI / 2);
      return g;
    }),
  rbox: (w: number, h: number, d: number, rr = 0.25) =>
    memo(`rbox${w},${h},${d},${rr}`, () => {
      const g = new THREE.BoxGeometry(w, h, d, 6, 4, 6);
      const p = g.attributes.position as THREE.BufferAttribute;
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const n = new THREE.Vector3(v.x / (w / 2), v.y / (h / 2), v.z / (d / 2));
        const k = Math.pow(Math.max(Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)), 1);
        const s = n.clone().normalize().multiplyScalar(k);
        n.lerp(s, rr);
        p.setXYZ(i, (n.x * w) / 2, (n.y * h) / 2, (n.z * d) / 2);
      }
      g.computeVertexNormals();
      return g;
    }),
};

/* ---------------- garis tepi (inverted hull, tebal piksel konstan di layar) ---------------- */
export const OUTLINE_RES = { value: new THREE.Vector2(1080, 1920) };
const outlineMats = new Map<string, THREE.ShaderMaterial>();

export const outlineMat = (px = 3, color = "#14121a") => {
  const k = `${px}|${color}`;
  let m = outlineMats.get(k);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uPx: { value: px }, uRes: OUTLINE_RES, uColor: { value: new THREE.Color(color) } },
      vertexShader: /* glsl */ `
        uniform float uPx; uniform vec2 uRes;
        void main(){
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * normal);
          vec2 dir = (projectionMatrix * vec4(n, 0.0)).xy;
          float l = length(dir);
          if (l > 1e-5) clip.xy += (dir / l) * uPx * 2.0 / uRes * clip.w;
          gl_Position = clip;
        }`,
      fragmentShader: /* glsl */ `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0); }`,
    });
    outlineMats.set(k, m);
  }
  return m;
};

const hulls = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
export const hullOf = (g: THREE.BufferGeometry) => {
  let h = hulls.get(g);
  if (!h) {
    const c = g.clone();
    for (const k of Object.keys(c.attributes)) if (k !== "position") c.deleteAttribute(k);
    h = mergeVertices(c, 1e-4);
    h.computeVertexNormals();
    hulls.set(g, h);
  }
  return h;
};

export const ToonRes: React.FC = () => {
  const size = useThree((s) => s.size);
  OUTLINE_RES.value.set(size.width, size.height);
  return null;
};

/* ---------------- langit gradasi (warna sRGB benar) ---------------- */
export const ToonSky: React.FC<{ top: string; horizon: string; bottom?: string; r?: number }> = ({ top, horizon, bottom, r = 300 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uHor: { value: new THREE.Color(horizon) },
          uBot: { value: new THREE.Color(bottom ?? horizon) },
        },
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot; varying vec3 vP;
          void main(){ float h = normalize(vP).y;
            vec3 c = h > 0.0 ? mix(uHor, uTop, pow(clamp(h*1.8, 0.0, 1.0), 0.7)) : mix(uHor, uBot, clamp(-h*4.0, 0.0, 1.0));
            gl_FragColor = vec4(pow(c, vec3(1.0/2.2)), 1.0); }`,
      }),
    [top, horizon, bottom],
  );
  return (
    <mesh material={mat}>
      <sphereGeometry args={[r, 32, 16]} />
    </mesh>
  );
};

/* ---------------- tekstur kanvas (reuse DataTexture demi hemat VRAM & kecepatan GPU) ---------------- */
type CvSlot = { cv: HTMLCanvasElement; tex: THREE.DataTexture; buf: Uint8Array; key: string };
export const useCanvasTex = (w: number, h: number, key: string, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const slot = useMemo<CvSlot>(() => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const buf = new Uint8Array(w * h * 4);
    const tex = new THREE.DataTexture(buf, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = true;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    return { cv, tex, buf, key: "" };
  }, [w, h]);
  if (slot.key !== key) {
    const ctx = slot.cv.getContext("2d", { willReadFrequently: true })!;
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
    slot.buf.set(ctx.getImageData(0, 0, w, h).data);
    slot.key = key;
    slot.tex.needsUpdate = true;
  }
  return slot.tex;
};
