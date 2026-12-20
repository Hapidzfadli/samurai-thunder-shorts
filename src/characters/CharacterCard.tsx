/* ================================================================== */
/* Kartu karakter 2D Retro di ruang 3D (BeanCard, RetroCard,          */
/* RetroInHand, beanCanvasToWorld, preset CARD).                      */
/* Menggunakan ulang satu DataTexture + ShaderMaterial per instance   */
/* demi efisiensi VRAM & kecepatan render GPU Colab T4.               */
/* ================================================================== */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Vec3 } from "../engine/types";
import { RetroParams, drawRetro, retroHandCanvas } from "./drawRetro";
import { drawProp } from "./props2d";
import type { Prop } from "./retroMotion";

export const BW = 600;
export const BH = 1000;

/** Preset kartu standar untuk dunia satu-shot (kamera lurus, kartu tetap tegak lurus -Z). */
export const CARD = {
  tint: "#fff0e4",
  shade: "#e6cfd2",
  rim: "#ffc890",
  lightSide: -1,
  realShadow: true,
  faceCam: false,
  yaw: 0,
};

let _softShadowTex: THREE.CanvasTexture | null = null;
export function getSoftShadowTex(): THREE.CanvasTexture {
  if (_softShadowTex) return _softShadowTex;
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 2, 64, 64, 58);
  g.addColorStop(0.0, "rgba(255,255,255,1.0)");
  g.addColorStop(0.35, "rgba(255,255,255,0.62)");
  g.addColorStop(0.68, "rgba(255,255,255,0.18)");
  g.addColorStop(1.0, "rgba(255,255,255,0.0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  _softShadowTex = new THREE.CanvasTexture(cv);
  _softShadowTex.needsUpdate = true;
  return _softShadowTex;
}

export type BeanCardProps = {
  position: Vec3;
  height?: number;
  drawFn: (c: CanvasRenderingContext2D) => void;
  flip?: boolean;
  roll?: number;
  shadow?: boolean;
  contactShadow?: boolean;
  contactShadowOpacity?: number;
  contactShadowScale?: number;
  contactShadowColor?: string;
  tint?: string;
  faceCam?: boolean;
  yaw?: number;
  realShadow?: boolean;
  rim?: string;
  shade?: string;
  lightSide?: number;
  res?: number;
  /** RELIEF (uji, opsional): peta permukaan otomatis dari gambar tokoh → disinari matahari dunia 3D.
   *  sun = arah KE matahari (dunia), mis. SUN_DIR; amt 0..1 kekuatan; sunCol/sky = warna sisi terang/bayangan. */
  relief?: { sun: Vec3; amt?: number; sunCol?: string; sky?: string; rim?: number };
};

/* ---- RELIEF: tinggi permukaan = kubah dari alfa yang diburamkan (badan bulat) + alur tinta (tiap potongan
 *      kain/kantong yang bergaris tinta jadi sedikit menonjol). Dihitung di kanvas kecil tiap frame. */
const NW = 192, NH = 320;
const reliefMat = (map: THREE.Texture, nmap: THREE.Texture) => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, toneMapped: false,
  uniforms: { map: { value: map }, nmap: { value: nmap }, uSun: { value: new THREE.Vector3(0, 1, 1) }, uSunCol: { value: new THREE.Color("#ffe0b0") }, uSky: { value: new THREE.Color("#9aa6d8") }, uAmt: { value: 0.8 }, uTint: { value: new THREE.Color("#ffffff") }, uRim: { value: 0.7 } },
  vertexShader: `varying vec2 vUv; varying vec3 vT; varying vec3 vB; varying vec3 vN;
    void main(){ vUv = uv; vT = normalize(mat3(modelMatrix) * vec3(1.0,0.0,0.0)); vB = normalize(mat3(modelMatrix) * vec3(0.0,1.0,0.0)); vN = normalize(mat3(modelMatrix) * vec3(0.0,0.0,1.0));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D map; uniform sampler2D nmap; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform float uAmt; uniform vec3 uTint; uniform float uRim;
    varying vec2 vUv; varying vec3 vT; varying vec3 vB; varying vec3 vN;
    void main(){
      vec4 c = texture2D(map, vUv);
      if (c.a < 0.05) discard;
      vec3 n = texture2D(nmap, vUv).xyz * 2.0 - 1.0;
      vec3 N = normalize(vT * n.x + vB * n.y + vN * max(n.z, 0.05));
      vec3 L = normalize(uSun);
      float lam = dot(N, L);
      float l = smoothstep(-0.35, 0.65, lam);           // setengah-Lambert bertingkat lembut (toon)
      vec3 lit = c.rgb * mix(uSky, uSunCol, l);
      float edge = smoothstep(0.25, 0.9, 1.0 - n.z);      // tepi kubah
      lit += uSunCol * edge * max(dot(normalize(vec3(N.x, 0.0, N.z)), normalize(vec3(L.x, 0.0, L.z))), 0.0) * uRim * 0.45; // kilau tepi kena matahari
      vec3 col = mix(c.rgb * uTint, lit, uAmt);
      gl_FragColor = vec4(col, c.a);
      #include <colorspace_fragment>
    }`,
});

/** Kartu karakter 2D di ruang 3D dengan dukungan bayangan nyata, contact shadow lembut, rim light, & billboard Y dunia anti-gepeng. */
export const BeanCard: React.FC<BeanCardProps> = ({
  position,
  height = 2.0,
  drawFn,
  flip = false,
  roll = 0,
  shadow = true,
  contactShadow,
  contactShadowOpacity,
  contactShadowScale = 1.0,
  contactShadowColor = "#140e24",
  tint = "#fff1e0",
  faceCam = true,
  yaw = 0,
  realShadow = false,
  rim,
  shade,
  lightSide = 1,
  res = 1,
  relief,
}) => {
  const camera = useThree((s) => s.camera);
  const groupRef = useRef<THREE.Group>(null);
  const shadowTex = useMemo(() => getSoftShadowTex(), []);
  const { ctx, tex, buf } = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = BW * res;
    cv.height = BH * res;
    const ctx = cv.getContext("2d", { willReadFrequently: true })!;
    const buf = new Uint8Array(BW * BH * res * res * 4);
    const tex = new THREE.DataTexture(buf, BW * res, BH * res, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = true;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    return { ctx, tex, buf };
  }, [res]);
  useEffect(() => () => tex.dispose(), [tex]);

  const hasRelief = Boolean(relief);
  const rel = useMemo(() => {
    if (!hasRelief) return null;
    const mk = () => { const cv = document.createElement("canvas"); cv.width = NW; cv.height = NH; return { cv, x: cv.getContext("2d", { willReadFrequently: true })! }; };
    const big = mk(), small = mk();
    const nbuf = new Uint8Array(NW * NH * 4);
    const ntex = new THREE.DataTexture(nbuf, NW, NH, THREE.RGBAFormat, THREE.UnsignedByteType);
    ntex.flipY = true; ntex.minFilter = THREE.LinearFilter; ntex.magFilter = THREE.LinearFilter; ntex.generateMipmaps = false;
    const h = new Float32Array(NW * NH);
    return { big, small, nbuf, ntex, h, mat: reliefMat(tex, ntex) };
  }, [hasRelief, tex]);
  useEffect(() => () => { rel?.ntex.dispose(); rel?.mat.dispose(); }, [rel]);

  const depthMat = useMemo(
    () => (realShadow ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }) : null),
    [realShadow, tex],
  );
  useEffect(() => () => depthMat?.dispose(), [depthMat]);

  const hasRim = Boolean(rim);
  const rimMat = useMemo(
    () =>
      hasRim
        ? new THREE.ShaderMaterial({
            transparent: true,
            side: THREE.DoubleSide,
            toneMapped: false,
            uniforms: {
              map: { value: tex },
              uTint: { value: new THREE.Color(tint) },
              uShade: { value: new THREE.Color(shade ?? tint).multiplyScalar(0.8) },
              uRim: { value: new THREE.Color(rim) },
              uSide: { value: lightSide * (flip ? -1 : 1) },
            },
            vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
            fragmentShader: /* glsl */ `
              uniform sampler2D map; uniform vec3 uTint; uniform vec3 uShade; uniform vec3 uRim; uniform float uSide; varying vec2 vUv;
              void main(){
                vec4 c = texture2D(map, vUv);
                if (c.a < 0.05) discard;
                float u = uSide > 0.0 ? vUv.x : 1.0 - vUv.x;
                vec3 col = c.rgb * mix(uShade, uTint, smoothstep(0.15, 0.85, u));
                col += uRim * smoothstep(0.8, 1.0, u) * 0.5;
                gl_FragColor = vec4(col, c.a);
                #include <colorspace_fragment>
              }`,
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hasRim, tex],
  );
  useEffect(() => () => rimMat?.dispose(), [rimMat]);

  if (rimMat) {
    rimMat.uniforms.map.value = tex;
    rimMat.uniforms.uTint.value.set(tint);
    rimMat.uniforms.uShade.value.set(shade ?? tint).multiplyScalar(0.8);
    rimMat.uniforms.uRim.value.set(rim!);
    rimMat.uniforms.uSide.value = lightSide * (flip ? -1 : 1);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, BW * res, BH * res);
  ctx.scale(res, res);
  drawFn(ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  buf.set(ctx.getImageData(0, 0, BW * res, BH * res).data);
  tex.needsUpdate = true;

  if (rel && relief) {
    const src = ctx.canvas;
    const { big, small, nbuf, ntex, h } = rel;
    big.x.clearRect(0, 0, NW, NH); big.x.filter = "blur(16px)"; big.x.drawImage(src, 0, 0, NW, NH); big.x.filter = "none";
    small.x.clearRect(0, 0, NW, NH); small.x.filter = "blur(1.2px)"; small.x.drawImage(src, 0, 0, NW, NH); small.x.filter = "none";
    const A = big.x.getImageData(0, 0, NW, NH).data, S = small.x.getImageData(0, 0, NW, NH).data;
    for (let i = 0, j = 0; i < NW * NH; i++, j += 4) {
      const a = A[j + 3] / 255, sa = S[j + 3] / 255;
      const lum = (S[j] + S[j + 1] + S[j + 2]) / 765;
      h[i] = Math.sqrt(a) * 1.0 + sa * Math.min(1, lum * 2.2) * 0.12; // kubah + tonjolan antar garis tinta
    }
    const k = 16;
    for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) {
      const i = y * NW + x;
      const hx = h[y * NW + Math.min(NW - 1, x + 1)] - h[y * NW + Math.max(0, x - 1)];
      const hy = h[Math.min(NH - 1, y + 1) * NW + x] - h[Math.max(0, y - 1) * NW + x];
      let nx = -hx * k, ny = hy * k; const nz = 1; const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L;
      const o = i * 4; nbuf[o] = (nx * 0.5 + 0.5) * 255; nbuf[o + 1] = (ny * 0.5 + 0.5) * 255; nbuf[o + 2] = (nz / L * 0.5 + 0.5) * 255; nbuf[o + 3] = 255;
    }
    ntex.needsUpdate = true;
    const u = rel.mat.uniforms;
    u.uSun.value.set(relief.sun[0], relief.sun[1], relief.sun[2]);
    u.uAmt.value = relief.amt ?? 0.8; u.uRim.value = relief.rim ?? 0.7;
    u.uSunCol.value.set(relief.sunCol ?? "#ffe2b4").multiplyScalar(1.18); u.uSky.value.set(relief.sky ?? "#c8c2e0"); u.uTint.value.set(tint);
  }

  // Billboard tegak lurus Y-dunia menghadap posisi kamera aktual (bekerja akurat meski di dalam kereta bergerak/menanjak!)
  const orientToCam = useCallback(() => {
    const g = groupRef.current;
    if (!g || !faceCam) return;
    g.updateWorldMatrix(true, false);
    const wp = new THREE.Vector3();
    g.getWorldPosition(wp);
    const worldYaw = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z);
    const parentQ = new THREE.Quaternion();
    if (g.parent) g.parent.getWorldQuaternion(parentQ);
    const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), worldYaw);
    g.quaternion.copy(parentQ.invert().multiply(targetQ));
  }, [faceCam, camera]);
  useLayoutEffect(orientToCam);
  useFrame(orientToCam);

  const w = (height * BW) / BH;
  const showContact = contactShadow ?? shadow;
  const csOpacity = contactShadowOpacity ?? (realShadow ? 0.36 : 0.52);
  const csRadius = 0.68 * (height / 2.0) * contactShadowScale;

  return (
    <group ref={groupRef} position={position} rotation={[0, faceCam ? 0 : yaw, 0]}>
      <group rotation={[0, 0, roll]}>
        <mesh position={[0, height / 2 - height * 0.025, 0]} scale={[flip ? -1 : 1, 1, 1]} castShadow={realShadow} customDepthMaterial={depthMat ?? undefined}>
          <planeGeometry args={[w, height]} />
          {rel ? <primitive object={rel.mat} attach="material" /> : rimMat ? <primitive object={rimMat} attach="material" /> : <meshBasicMaterial map={tex} transparent alphaTest={0.05} toneMapped={false} color={tint} side={THREE.DoubleSide} />}
        </mesh>
      </group>
      {showContact && (
        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.25, 0.58, 1]} renderOrder={1}>
          <circleGeometry args={[csRadius, 32]} />
          <meshBasicMaterial
            map={shadowTex}
            color={contactShadowColor}
            transparent
            opacity={csOpacity}
            alphaTest={0.01}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-4}
          />
        </mesh>
      )}
    </group>
  );
};

/** Konversi titik kanvas 600×1000 (mis. ujung tangan) ke koordinat dunia 3D. */
export const beanCanvasToWorld = (cx: number, cy: number, position: Vec3, height: number, camPos: Vec3, flip = false, toCam = 0.04): Vec3 => {
  const w = (height * BW) / BH;
  const lx = (cx / BW - 0.5) * w * (flip ? -1 : 1);
  const ly = height * (0.975 - cy / BH);
  const face = Math.atan2(camPos[0] - position[0], camPos[2] - position[2]);
  return [position[0] + lx * Math.cos(face) + Math.sin(face) * toCam, position[1] + ly, position[2] - lx * Math.sin(face) + Math.cos(face) * toCam];
};

/** Kartu karakter gaya Retro (`res=2`) di ruang 3D. */
export const RetroCard: React.FC<{ p: RetroParams; position: Vec3; height: number; card: Partial<BeanCardProps>; props?: Prop[] }> = ({ p, position, height, card, props }) => (
  <BeanCard
    position={position}
    height={height}
    drawFn={(c) => {
      // alat kerja (aksiAt): lapisan belakang → tokoh → lapisan depan, di kanvas yang sama sehingga selalu di tangan
      props?.filter((q) => q.layer === "back").forEach((q) => drawProp(c, q));
      drawRetro(c, p);
      props?.filter((q) => q.layer !== "back").forEach((q) => drawProp(c, q));
    }}
    res={2}
    {...card}
  />
);

/** Menempelkan properti 3D nyata tepat di tangan kiri atau kanan tokoh Retro. */
export const RetroInHand: React.FC<{
  p: RetroParams;
  position: Vec3;
  height: number;
  cam: Vec3;
  hand: "L" | "R";
  off?: Vec3;
  rot?: Vec3;
  flip?: boolean;
  children: React.ReactNode;
}> = ({ p, position, height, cam, hand, off = [0, 0, 0], rot = [0, 0, 0], flip = false, children }) => {
  const [cx, cy] = retroHandCanvas(p, hand);
  const h = beanCanvasToWorld(cx, cy, position, height, cam, flip, 0.06);
  const face = Math.atan2(cam[0] - position[0], cam[2] - position[2]);
  return (
    <group position={[h[0] + off[0], h[1] + off[1], h[2] + off[2]]} rotation={[0, face, 0]}>
      <group rotation={rot}>{children}</group>
    </group>
  );
};
