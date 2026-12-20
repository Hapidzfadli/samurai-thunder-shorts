/* Salinan CinePost (grade, vignette, envMap) khusus klip uji acuan — mandiri agar tidak mengubah engine bersama. */
/**
 * Pasca-proses sinematik: tone mapping ACES Filmic, IBL (RoomEnvironment),
 * ambient occlusion (N8AO halfRes), bloom lampu, depth of field opsional,
 * SMAA, vignette, sorot cahaya volumetrik palsu (LightShaft), dan debu (Dust).
 */
import React, { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BlendFunction, BloomEffect, DepthOfFieldEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass, SMAAEffect, VignetteEffect } from "postprocessing";
// @ts-expect-error n8ao tanpa deklarasi tipe
import { N8AOPostPass } from "n8ao";
import type { Vec3 } from "../../engine/types";

export type CineLook = {
  exposure?: number;      // 1.0 netral
  env?: number;           // kekuatan IBL (0 = mati)
  ao?: number;            // intensitas ambient occlusion (0 = mati)
  aoRadius?: number;      // meter
  bloom?: number;         // intensitas bloom (0 = mati)
  dof?: { focus: Vec3; range?: number; blur?: number }; // fokus pada titik dunia
  ink?: { strength?: number; contrast?: number; saturation?: number }; // gaya ilustrasi: garis tinta + kontras/saturasi
  vignette?: { offset?: number; darkness?: number }; // bawaan {0.3, 0.35}
  /** grading sinematik split-toning: warna bayangan & sorotan (hex), amount 0..1, plus lift/gain halus. Opsional. */
  grade?: { shadows: string; highlights: string; amount?: number };
  /** peta lingkungan sendiri (mis. langit golden hour) menggantikan RoomEnvironment untuk IBL & pantulan. Opsional. */
  envMap?: THREE.Texture | null;
  /** motion blur kamera (gaya acuan): pose kamera frame sebelumnya; tiap piksel direproyeksi lewat depth. null/undefined = mati (mis. di frame potongan). */
  blur?: { prev: { pos: Vec3; look: Vec3; fov: number; roll?: number }; shutter?: number } | null;
};

/** Garis tinta dari deteksi tepi kedalaman + grading kontras/saturasi (gaya ilustrasi tegas). */
const INK_FRAG = `
uniform float uStr; uniform float uCon; uniform float uSat;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  float zc = abs(getViewZ(readDepth(uv)));
  vec2 px = texelSize * 2.6;
  float e = 0.0;
  float z1 = abs(getViewZ(readDepth(uv + vec2(px.x, 0.0))));
  float z2 = abs(getViewZ(readDepth(uv - vec2(px.x, 0.0))));
  float z3 = abs(getViewZ(readDepth(uv + vec2(0.0, px.y))));
  float z4 = abs(getViewZ(readDepth(uv - vec2(0.0, px.y))));
  float m = max(max(abs(z1 - zc), abs(z2 - zc)), max(abs(z3 - zc), abs(z4 - zc)));
  e = smoothstep(0.006, 0.03, m / max(zc, 0.001));
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uSat);
  c = (c - 0.5) * uCon + 0.5;
  vec3 ink = vec3(0.07, 0.10, 0.16);
  c = mix(c, ink, e * uStr);
  outputColor = vec4(c, inputColor.a);
}`;
/** Motion blur kamera: rekonstruksi posisi dunia dari depth, proyeksi ulang ke kamera frame sebelumnya → vektor kecepatan per piksel. */
const BLUR_FRAG = `
uniform mat4 uInvPV; uniform mat4 uPrevPV; uniform float uShutter;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 w = uInvPV * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  w /= w.w;
  vec4 pp = uPrevPV * w;
  vec2 prev = pp.xy / max(pp.w, 1e-4) * 0.5 + 0.5;
  vec2 v = (uv - prev) * uShutter;
  float L = length(v);
  if (pp.w <= 0.0 || L < 0.0006) { outputColor = inputColor; return; }
  v *= min(1.0, 0.03 / L);
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 12; i++) { float t = float(i) / 11.0 - 0.5; acc += texture2D(inputBuffer, uv + v * t); }
  outputColor = vec4((acc / 12.0).rgb, inputColor.a);
}`;
class BlurEffect extends Effect {
  constructor() {
    super("CamBlurEffect", BLUR_FRAG, {
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([["uInvPV", new THREE.Uniform(new THREE.Matrix4())], ["uPrevPV", new THREE.Uniform(new THREE.Matrix4())], ["uShutter", new THREE.Uniform(0)]]),
    });
  }
}
const PREV_CAM = new THREE.PerspectiveCamera();
/** Split-toning sinematik: bayangan & sorotan diberi rona berbeda (opsional per adegan/shot). */
const GRADE_FRAG = `
uniform vec3 uSh; uniform vec3 uHi; uniform float uAmt;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 tint = mix(uSh, uHi, smoothstep(0.15, 0.85, l));
  // bobot dibatasi: piksel HDR (l > 1) dulu memberi bobot negatif → kanal minus → noda merah/biru
  c = mix(c, c * (0.55 + tint), uAmt * (0.35 + 0.65 * (1.0 - min(abs(l - 0.5) * 2.0, 1.0))));
  outputColor = vec4(c, inputColor.a);
}`;
class GradeEffect extends Effect {
  constructor(o: { shadows: string; highlights: string; amount: number }) {
    super("GradeEffect", GRADE_FRAG, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uSh", new THREE.Uniform(new THREE.Color(o.shadows))],
        ["uHi", new THREE.Uniform(new THREE.Color(o.highlights))],
        ["uAmt", new THREE.Uniform(o.amount)],
      ]),
    });
  }
}
class InkEffect extends Effect {
  constructor(o: { strength: number; contrast: number; saturation: number }) {
    super("InkEffect", INK_FRAG, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ["uStr", new THREE.Uniform(o.strength)],
        ["uCon", new THREE.Uniform(o.contrast)],
        ["uSat", new THREE.Uniform(o.saturation)],
      ]),
    });
  }
}

export const CinePost: React.FC<{ look: CineLook }> = ({ look }) => {
  const { gl, scene, camera, size } = useThree();
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = look.exposure ?? 1.0;
  scene.environment = (look.env ?? 0) > 0 ? (look.envMap ?? env) : null;
  (scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = look.env ?? 0;
  useEffect(() => () => env.dispose(), [env]);

  const lookRef = React.useRef(look);
  lookRef.current = look;
  const hasDof = Boolean(look.dof);

  const { composer, dofEffect, blurFx } = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    c.addPass(new RenderPass(scene, camera));
    if ((look.ao ?? 0) > 0) {
      const ao = new N8AOPostPass(scene, camera, size.width, size.height);
      ao.configuration.aoRadius = look.aoRadius ?? 1.2;
      ao.configuration.distanceFalloff = 1.0;
      ao.configuration.intensity = look.ao;
      ao.configuration.halfRes = true;
      ao.configuration.aoSamples = 8;
      ao.configuration.denoiseSamples = 4;
      ao.configuration.denoiseRadius = 12;
      ao.configuration.gammaCorrection = false;
      c.addPass(ao);
    }
    const fx: unknown[] = [];
    if ((look.bloom ?? 0) > 0) fx.push(new BloomEffect({ intensity: look.bloom, luminanceThreshold: 0.82, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.7 }));
    let d: DepthOfFieldEffect | null = null;
    if (hasDof) {
      d = new DepthOfFieldEffect(camera, {
        worldFocusRange: lookRef.current.dof?.range ?? 5.0,
        bokehScale: lookRef.current.dof?.blur ?? 3.6,
        height: 360,
      });
      d.target = new THREE.Vector3(...(lookRef.current.dof?.focus ?? [0, 0, 0]));
      fx.push(d);
    }
    if (lookRef.current.ink) fx.push(new InkEffect({ strength: lookRef.current.ink.strength ?? 0.85, contrast: lookRef.current.ink.contrast ?? 1.1, saturation: lookRef.current.ink.saturation ?? 1.15 }));
    if (lookRef.current.grade) fx.push(new GradeEffect({ shadows: lookRef.current.grade.shadows, highlights: lookRef.current.grade.highlights, amount: lookRef.current.grade.amount ?? 0.5 }));
    fx.push(new SMAAEffect());
    fx.push(new VignetteEffect({ offset: lookRef.current.vignette?.offset ?? 0.3, darkness: lookRef.current.vignette?.darkness ?? 0.35 }));
    // @ts-expect-error spread efek
    c.addPass(new EffectPass(camera, ...fx));
    const bf = new BlurEffect();
    c.addPass(new EffectPass(camera, bf));
    c.setSize(size.width, size.height);
    return { composer: c, dofEffect: d, blurFx: bf };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, size.width, size.height, look.ao, look.aoRadius, look.bloom, hasDof, Boolean(look.ink), Boolean(look.grade), look.grade?.shadows, look.grade?.highlights, look.grade?.amount, look.vignette?.offset, look.vignette?.darkness]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => {
    const curDof = lookRef.current.dof;
    if (dofEffect && curDof) {
      if (!dofEffect.target) dofEffect.target = new THREE.Vector3();
      dofEffect.target.set(curDof.focus[0], curDof.focus[1], curDof.focus[2]);
      dofEffect.cocMaterial.worldFocusRange = curDof.range ?? 5.0;
      dofEffect.bokehScale = curDof.blur ?? 3.6;
    }
    const bl = lookRef.current.blur;
    const u = blurFx.uniforms;
    if (bl) {
      const cam = camera as THREE.PerspectiveCamera;
      const pc = PREV_CAM;
      pc.fov = bl.prev.fov; pc.aspect = cam.aspect; pc.near = cam.near; pc.far = cam.far; pc.updateProjectionMatrix();
      const rr = (Math.max(-20, Math.min(20, bl.prev.roll || 0)) * Math.PI) / 180;
      pc.position.set(...bl.prev.pos); pc.up.set(Math.sin(rr), Math.cos(rr), 0); pc.lookAt(...bl.prev.look); pc.updateMatrixWorld();
      cam.updateMatrixWorld();
      (u.get("uPrevPV")!.value as THREE.Matrix4).multiplyMatrices(pc.projectionMatrix, pc.matrixWorldInverse);
      (u.get("uInvPV")!.value as THREE.Matrix4).multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
      u.get("uShutter")!.value = bl.shutter ?? 0.5;
    } else u.get("uShutter")!.value = 0;
    composer.render();
  }, 1);
  return null;
};

/* ---------------------------------------------------------------- sorot cahaya volumetrik palsu */
const shaftMat = (color: string, strength: number) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uS: { value: strength } },
    vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
    fragmentShader:
      "uniform vec3 uColor; uniform float uS; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float along = smoothstep(0.0,0.15,vUv.y)*(1.0-vUv.y*0.65); float edge = pow(abs(dot(vN,vV)),1.6); gl_FragColor = vec4(uColor*uS*along*edge, 1.0); }",
  });

/** kerucut cahaya dari `from` ke `to` (mis. jendela → lantai). */
export const LightShaft: React.FC<{ from: Vec3; to: Vec3; r0?: number; r1?: number; color?: string; strength?: number }> = ({ from, to, r0 = 0.4, r1 = 1.2, color = "#fff1cc", strength = 0.35 }) => {
  const mat = useMemo(() => shaftMat(color, strength), [color, strength]);
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
  return (
    <mesh position={mid.toArray() as Vec3} quaternion={q} material={mat} renderOrder={10}>
      <cylinderGeometry args={[r0, r1, len, 32, 1, true]} />
    </mesh>
  );
};

/** debu melayang (deterministik per frame) di dalam kotak; tampak di sorot cahaya */
export const Dust: React.FC<{ center: Vec3; size: Vec3; n?: number; frame: number; color?: string }> = ({ center, size, n = 160, frame, color = "#fff6dd" }) => {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const seeds = useMemo(() => Array.from({ length: n }, (_, i) => [Math.sin(i * 12.9898) * 43758.5453 % 1, Math.sin(i * 78.233) * 12345.678 % 1, Math.sin(i * 39.425) * 9876.54 % 1].map((v) => Math.abs(v))), [n]);
  const pos = new Float32Array(n * 3);
  seeds.forEach(([x, y, z], i) => {
    const t = frame / 30;
    pos[i * 3] = center[0] + (x - 0.5) * size[0] + Math.sin(t * 0.4 + i) * 0.08;
    pos[i * 3 + 1] = center[1] + (((y + t * 0.015 * (0.5 + z)) % 1) - 0.5) * size[1];
    pos[i * 3 + 2] = center[2] + (z - 0.5) * size[2] + Math.cos(t * 0.3 + i) * 0.08;
  });
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return (
    <points geometry={geo} renderOrder={11}>
      <pointsMaterial size={0.018} color={color} transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
};
