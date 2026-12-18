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
  /** 2.5D: geser bidang kartu sejauh ini (m) ke arah kamera, diskala balik agar tetap pas di layar (lapisan lengan di depan properti) */
  toCam?: number;
};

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
  toCam = 0,
}) => {
  const camera = useThree((s) => s.camera);
  const groupRef = useRef<THREE.Group>(null);
  const layerRef = useRef<THREE.Group>(null);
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
    const L = layerRef.current;
    if (L && toCam) {
      // maju ke kamera sepanjang sinar ke pusat kartu lalu diskala (D − t)/D: proyeksi di layar tetap sama
      const pusat = new THREE.Vector3(wp.x, wp.y + height / 2, wp.z);
      const D = Math.max(0.3, camera.position.distanceTo(pusat));
      const t = Math.min(toCam, D * 0.5);
      const k = (D - t) / D;
      const dirW = camera.position.clone().sub(pusat).normalize().multiplyScalar(t);
      const inv = new THREE.Quaternion(); g.getWorldQuaternion(inv); inv.invert();
      const dl = dirW.applyQuaternion(inv);
      L.position.set(dl.x, dl.y + (height / 2) * (1 - k), dl.z);
      L.scale.setScalar(k);
    }
  }, [faceCam, camera, toCam, height]);
  useLayoutEffect(orientToCam);
  useFrame(orientToCam);

  const w = (height * BW) / BH;
  const showContact = contactShadow ?? shadow;
  const csOpacity = contactShadowOpacity ?? (realShadow ? 0.36 : 0.52);
  const csRadius = 0.68 * (height / 2.0) * contactShadowScale;

  return (
    <group ref={groupRef} position={position} rotation={[0, faceCam ? 0 : yaw, 0]}>
      <group ref={layerRef} rotation={[0, 0, roll]}>
        <mesh position={[0, height / 2 - height * 0.025, 0]} scale={[flip ? -1 : 1, 1, 1]} castShadow={realShadow} customDepthMaterial={depthMat ?? undefined}>
          <planeGeometry args={[w, height]} />
          {rimMat ? <primitive object={rimMat} attach="material" /> : <meshBasicMaterial map={tex} transparent alphaTest={0.05} toneMapped={false} color={tint} side={THREE.DoubleSide} />}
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
