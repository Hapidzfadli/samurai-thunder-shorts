/** "Mercusuar di lautan": demo kemampuan Remotion (three.js prosedural, tanpa model/teks tekstur dari luar).
 *  Gelombang laut shader, langit senja → malam, bintang & bulan, awan, mercusuar berlampu putar dengan berkas cahaya,
 *  pantulan cahaya di air, camar, kamera sinematik (spline), bloom, judul animasi, audio ambience. 12 detik, 1080x1920, 30 fps. */
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CinePost } from "./cinePost";
import { Watermark } from "./Watermark";

export const TOTAL_FRAMES_MERCUSUAR = 360;
const FPS = 30;
const LAMP: [number, number, number] = [0, 20.2, 0];
const MOON_DIR = new THREE.Vector3(-0.5, 0.32, -0.8).normalize();
const SUN_DIR = new THREE.Vector3(0.7, 0.04, -0.7).normalize();
const lerpC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const rnd = (i: number, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------------------------------------------------------------- kamera */
const CAM_POS = new THREE.CatmullRomCurve3([[-46, 3.4, 58], [-30, 6, 44], [-12, 11, 30], [12, 15, 22], [20, 14, 12], [9, 11, 11]].map((p) => new THREE.Vector3(...p)));
const CAM_LOOK = new THREE.CatmullRomCurve3([[0, 9, 0], [0, 11, 0], [0, 13, 0], [0, 16, 0], [0, 19, 0], [0, 24, 0]].map((p) => new THREE.Vector3(...p)));
const Rig: React.FC<{ pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number }> = ({ pos, look, fov, roll }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.copy(pos);
    c.fov = fov;
    c.up.set(Math.sin(roll), Math.cos(roll), 0);
    c.lookAt(look);
    c.updateProjectionMatrix();
  });
  return null;
};

/* ---------------------------------------------------------------- langit, bintang, bulan, awan */
const Sky: React.FC<{ top: THREE.Color; horizon: THREE.Color; glow: THREE.Color; glowK: number }> = ({ top, horizon, glow, glowK }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uGlowK: { value: 0 }, uSun: { value: SUN_DIR.clone() } },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGlow; uniform float uGlowK; uniform vec3 uSun; varying vec3 vD; void main(){ float h = clamp(vD.y,0.0,1.0); vec3 c = mix(uHor, uTop, pow(h,0.45)); float a = max(dot(normalize(vec3(vD.x,0.0,vD.z)), normalize(vec3(uSun.x,0.0,uSun.z))),0.0); float g = pow(a,6.0)*exp(-h*6.0)*uGlowK; c += uGlow*g; c += uGlow*0.25*exp(-h*14.0)*uGlowK; gl_FragColor = vec4(c,1.0); }",
  }), []);
  mat.uniforms.uTop.value.copy(top); mat.uniforms.uHor.value.copy(horizon); mat.uniforms.uGlow.value.copy(glow); mat.uniforms.uGlowK.value = glowK;
  return <mesh material={mat} renderOrder={-10}><sphereGeometry args={[900, 32, 16]} /></mesh>;
};
const Stars: React.FC<{ k: number }> = ({ k }) => {
  const geo = useMemo(() => {
    const n = 1600, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const y = 0.06 + rnd(i, 1) * 0.94, a = rnd(i, 2) * Math.PI * 2, r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * 800, y * 800, Math.sin(a) * r * 800], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  return <points geometry={geo}><pointsMaterial color="#ffffff" size={2.2} sizeAttenuation={false} transparent opacity={k} depthWrite={false} /></points>;
};
const glowTex = (inner: string, outer: string) => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner); g.addColorStop(0.22, inner); g.addColorStop(0.3, outer); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
};
const Moon: React.FC<{ k: number }> = ({ k }) => {
  const tex = useMemo(() => glowTex("rgba(255,252,235,1)", "rgba(190,210,255,0.35)"), []);
  const p = MOON_DIR.clone().multiplyScalar(700);
  return <sprite position={p} scale={[170, 170, 1]}><spriteMaterial map={tex} transparent opacity={k} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
};
const Clouds: React.FC<{ frame: number; tint: THREE.Color; k: number }> = ({ frame, tint, k }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 160;
    const x = c.getContext("2d")!;
    for (let i = 0; i < 26; i++) {
      const px = 70 + rnd(i, 3) * 380, py = 80 + (rnd(i, 4) - 0.5) * 50, r = 26 + rnd(i, 5) * 40;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 512, 160);
    }
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <>
      {Array.from({ length: 9 }).map((_, i) => {
        const x = ((rnd(i, 7) * 700 - 350 + frame * (0.35 + rnd(i, 8) * 0.3) + 350) % 700) - 350;
        return <sprite key={i} position={[x, 55 + rnd(i, 9) * 60, -260 - rnd(i, 10) * 220]} scale={[260 + rnd(i, 11) * 160, 70 + rnd(i, 12) * 30, 1]}>
          <spriteMaterial map={tex} color={tint} transparent opacity={k * (0.55 + rnd(i, 13) * 0.35)} depthWrite={false} />
        </sprite>;
      })}
    </>
  );
};

/* ---------------------------------------------------------------- laut */
const Ocean: React.FC<{ t: number; amp: number; deep: THREE.Color; shallow: THREE.Color; horizon: THREE.Color; top: THREE.Color; moonI: number; day: number; beamDir: THREE.Vector2; beamOn: number }> = ({ t, amp, deep, shallow, horizon, top, moonI, day, beamDir, beamOn }) => {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(900, 900, 220, 220); g.rotateX(-Math.PI / 2); return g; }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmp: { value: 1 }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uTop: { value: new THREE.Color() },
      uMoon: { value: MOON_DIR.clone() }, uSun: { value: SUN_DIR.clone() }, uMoonI: { value: 0 }, uDay: { value: 1 }, uBeam: { value: new THREE.Vector2(1, 0) }, uBeamOn: { value: 0 }, uLamp: { value: new THREE.Vector2(0, 0) } },
    vertexShader: `uniform float uTime; uniform float uAmp; varying vec3 vW; varying float vH; varying vec3 vN;
      float H(vec2 p){ float t=uTime; return uAmp*(0.9*sin(dot(p,normalize(vec2(1.0,0.3)))*0.28+t*1.1)+0.5*sin(dot(p,normalize(vec2(-0.6,1.0)))*0.5+t*1.4)+0.22*sin(dot(p,vec2(0.0,1.0))*1.1+t*2.0)+0.1*sin(dot(p,normalize(vec2(0.8,-0.5)))*1.9+t*2.8)); }
      void main(){ vec3 p = position; float e=0.4; float h=H(p.xz); float hx=H(p.xz+vec2(e,0.0)); float hz=H(p.xz+vec2(0.0,e)); p.y += h; vH=h; vN=normalize(vec3(h-hx,e,h-hz)); vW=(modelMatrix*vec4(p,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }`,
    fragmentShader: `uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uHor; uniform vec3 uTop; uniform vec3 uMoon; uniform vec3 uSun; uniform float uMoonI; uniform float uDay; uniform vec2 uBeam; uniform float uBeamOn; uniform vec2 uLamp; uniform float uTime; uniform float uAmp; varying vec3 vW; varying float vH; varying vec3 vN;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vW); float fr=pow(1.0-max(dot(N,V),0.0),3.0); vec3 R=reflect(-V,N);
        vec3 base=mix(uDeep,uShallow,clamp(vH/(uAmp*1.6+0.01)*0.5+0.45,0.0,1.0)); vec3 sky=mix(uHor,uTop,clamp(R.y,0.0,1.0))*0.78;
        vec3 c=mix(base,sky,clamp(fr*0.72+0.04,0.0,1.0));
        c += vec3(1.0,0.97,0.85)*pow(max(dot(R,uMoon),0.0),260.0)*uMoonI*3.0; c += vec3(1.0,0.62,0.28)*pow(max(dot(R,uSun),0.0),260.0)*uDay*1.1;
        float crest=smoothstep(0.78,1.05,vH/(uAmp*1.25+0.01)); float n=0.5+0.5*sin(vW.x*2.7+uTime*1.6)*sin(vW.z*3.3-uTime*1.2); c += vec3(0.85,0.93,1.0)*crest*(0.15+0.35*n)*(0.3+0.4*uDay);
        vec2 rel=vW.xz-uLamp; float d=length(rel); float a=abs(dot(normalize(rel),uBeam)); float path=pow(a,55.0)*exp(-d*0.011); float glint=0.6+0.4*sin(vW.x*1.7+uTime*4.0)*sin(vW.z*2.1-uTime*3.0); c += vec3(1.0,0.86,0.52)*path*glint*uBeamOn*2.2*(0.4+0.6*max(dot(N,vec3(0.0,1.0,0.0)),0.0));
        float dist=length(cameraPosition-vW); float fog=1.0-exp(-pow(dist*0.0034,1.4)); c=mix(c,uHor,fog); gl_FragColor=vec4(c,1.0); }`,
  }), []);
  const u = mat.uniforms;
  u.uTime.value = t; u.uAmp.value = amp; u.uDeep.value.copy(deep); u.uShallow.value.copy(shallow); u.uHor.value.copy(horizon); u.uTop.value.copy(top);
  u.uMoonI.value = moonI; u.uDay.value = day; u.uBeam.value.copy(beamDir); u.uBeamOn.value = beamOn;
  return <mesh geometry={geo} material={mat} position={[0, 0, 0]} />;
};

/* ---------------------------------------------------------------- pulau karang + mercusuar */
const Island: React.FC<{ frame: number; light: number }> = ({ frame, light }) => {
  const rocks = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(7.6, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + 0.22 * Math.sin(x * 1.3 + z * 0.9) + 0.14 * Math.sin(z * 2.1 - x * 1.7) + 0.08 * Math.sin(y * 3.1 + x * 2.3);
      p.setXYZ(i, x * n * 1.0, y * n * 0.55 + 0.4, z * n * 1.0);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const small = useMemo(() => Array.from({ length: 9 }).map((_, i) => ({ a: rnd(i, 21) * 6.28, r: 9.5 + rnd(i, 22) * 8, s: 0.8 + rnd(i, 23) * 1.6 })), []);
  const ringS = 1 + 0.06 * Math.sin(frame * 0.09);
  return (
    <group>
      <mesh geometry={rocks} position={[0, 0.2, 0]}><meshStandardMaterial color="#3d3d44" roughness={0.95} flatShading /></mesh>
      <mesh position={[0, 3.1, 0]} scale={[1, 0.38, 1]}><sphereGeometry args={[4.4, 24, 12]} /><meshStandardMaterial color="#3f5a35" roughness={1} flatShading /></mesh>
      {small.map((q, i) => (
        <mesh key={i} position={[Math.cos(q.a) * q.r, 0.1, Math.sin(q.a) * q.r]} scale={[q.s, q.s * 0.7, q.s]}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#34343a" roughness={1} flatShading /></mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} scale={[ringS, ringS, 1]}><ringGeometry args={[7.2, 10.5, 64]} /><meshBasicMaterial color="#e8f4ff" transparent opacity={0.35 + 0.2 * Math.sin(frame * 0.09)} depthWrite={false} /></mesh>
      <Lighthouse light={light} frame={frame} />
    </group>
  );
};
const Lighthouse: React.FC<{ light: number; frame: number }> = ({ light, frame }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 256;
    const x = c.getContext("2d")!;
    const rows = 8;
    for (let i = 0; i < rows; i++) { x.fillStyle = i % 2 ? "#e9e5dc" : "#c4352a"; x.fillRect(0, (i * 256) / rows, 64, 256 / rows + 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const lathe = useMemo(() => new THREE.LatheGeometry([[2.7, 0], [2.5, 3], [2.25, 8], [2.0, 12], [1.82, 15.5], [1.75, 17]].map(([r, y]) => new THREE.Vector2(r, y)), 40), []);
  const flick = 1 + 0.06 * Math.sin(frame * 0.9) + 0.04 * Math.sin(frame * 2.3);
  const glow = light * flick;
  return (
    <group position={[0, 2.4, 0]}>
      <mesh geometry={lathe}><meshStandardMaterial map={tex} roughness={0.7} /></mesh>
      <mesh position={[0, 17.2, 0]}><cylinderGeometry args={[2.7, 2.2, 0.5, 32]} /><meshStandardMaterial color="#26262c" roughness={0.6} metalness={0.4} /></mesh>
      <mesh position={[0, 18.6, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.62, 0.07, 8, 48]} /><meshStandardMaterial color="#1a1a1f" metalness={0.6} roughness={0.5} /></mesh>
      {Array.from({ length: 20 }).map((_, i) => <mesh key={i} position={[Math.cos((i / 20) * 6.283) * 2.62, 18.1, Math.sin((i / 20) * 6.283) * 2.62]}><cylinderGeometry args={[0.05, 0.05, 1.0, 5]} /><meshStandardMaterial color="#1a1a1f" /></mesh>)}
      <mesh position={[0, 19.8, 0]}><cylinderGeometry args={[1.25, 1.25, 2.4, 24, 1, true]} /><meshStandardMaterial color="#bfe4ff" transparent opacity={0.22} emissive="#ffdca0" emissiveIntensity={0.25 * glow} side={THREE.DoubleSide} /></mesh>
      {Array.from({ length: 8 }).map((_, i) => <mesh key={i} position={[Math.cos((i / 8) * 6.283) * 1.25, 19.8, Math.sin((i / 8) * 6.283) * 1.25]}><boxGeometry args={[0.1, 2.4, 0.1]} /><meshStandardMaterial color="#1a1a1f" /></mesh>)}
      <mesh position={[0, 19.8, 0]}><sphereGeometry args={[0.62, 16, 12]} /><meshBasicMaterial color={new THREE.Color(1.9, 1.45, 0.75).multiplyScalar(0.15 + 0.85 * glow)} /></mesh>
      <mesh position={[0, 21.7, 0]}><coneGeometry args={[1.7, 1.6, 24]} /><meshStandardMaterial color="#b3261e" roughness={0.5} /></mesh>
      <mesh position={[0, 22.8, 0]}><sphereGeometry args={[0.22, 10, 8]} /><meshStandardMaterial color="#d8c060" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 4.5, 2.5]} rotation={[0, 0, 0]}><boxGeometry args={[1.0, 1.9, 0.3]} /><meshStandardMaterial color="#4a2e1a" roughness={0.8} /></mesh>
      {[7, 11, 14.2].map((y, i) => <mesh key={i} position={[0, y - 2.4 + 2.4, 2.1 - i * 0.12]}><boxGeometry args={[0.5, 0.8, 0.12]} /><meshStandardMaterial color="#222" emissive="#ffc46a" emissiveIntensity={light * 2.2} /></mesh>)}
      <group position={[-6.8, 1.2, 4.2]}>
        <mesh position={[0, 1.5, 0]}><boxGeometry args={[5.2, 3, 4]} /><meshStandardMaterial color="#d9d1c0" roughness={0.9} /></mesh>
        <mesh position={[0, 3.8, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[3.9, 1.8, 4]} /><meshStandardMaterial color="#6a3a2a" roughness={0.8} /></mesh>
        {[-1.2, 1.2].map((x, i) => <mesh key={i} position={[x, 1.6, 2.05]}><boxGeometry args={[0.9, 0.9, 0.1]} /><meshStandardMaterial color="#222" emissive="#ffc46a" emissiveIntensity={light * 2.0} /></mesh>)}
        <mesh position={[0, 1.0, 2.05]}><boxGeometry args={[0.8, 1.6, 0.1]} /><meshStandardMaterial color="#4a2e1a" /></mesh>
      </group>
    </group>
  );
};

/* ---------------------------------------------------------------- berkas cahaya */
const Beam: React.FC<{ angle: number; on: number }> = ({ angle, on }) => {
  const geo = useMemo(() => { const g = new THREE.ConeGeometry(9, 170, 28, 1, true); g.translate(0, -85, 0); g.rotateZ(Math.PI / 2); return g; }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOn: { value: 0 }, uC: { value: new THREE.Color("#ffe2a0") } },
    vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
    fragmentShader: "uniform float uOn; uniform vec3 uC; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float along=1.0-vUv.y; float a=smoothstep(0.0,0.03,along)*pow(1.0-along,1.35); float e=pow(abs(dot(normalize(vN),normalize(vV))),1.8); gl_FragColor=vec4(uC*a*e*uOn*0.95,1.0); }",
  }), []);
  mat.uniforms.uOn.value = on;
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <group position={LAMP} rotation={[0, angle, 0]}>
      <mesh geometry={geo} material={mat} />
      <mesh geometry={geo} material={mat} rotation={[0, Math.PI, 0]} />
      <primitive object={tgt} position={[40, -10, 0]} />
      <spotLight target={tgt} angle={0.22} penumbra={0.7} intensity={on * 2600} distance={150} decay={1.4} color="#ffdca0" />
    </group>
  );
};
const LampGlow: React.FC<{ on: number; frame: number }> = ({ on, frame }) => {
  const tex = useMemo(() => glowTex("rgba(255,236,190,1)", "rgba(255,190,90,0.35)"), []);
  const s = (8 + 1.6 * Math.sin(frame * 0.7)) * (0.3 + 0.7 * on);
  return <sprite position={LAMP} scale={[s, s, 1]}><spriteMaterial map={tex} transparent opacity={0.4 + 0.6 * on} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
};

/* ---------------------------------------------------------------- camar */
const Gull: React.FC<{ i: number; frame: number; dim: number }> = ({ i, frame, dim }) => {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1.4, 0.2, -0.5, 1.4, 0.1, 0.5]), 3)); g.computeVertexNormals(); return g; }, []);
  const dir = i % 2 ? 1 : -1, a = frame * 0.011 * dir + i * 1.3, r = 20 + i * 3.4, y = 16 + 3.5 * Math.sin(frame * 0.02 + i * 2);
  const flap = Math.sin(frame * 0.42 + i) * 0.7;
  const col = new THREE.Color("#ffffff").multiplyScalar(dim);
  return (
    <group position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[0, -a + (dir > 0 ? Math.PI : 0), 0]} scale={1.1}>
      <mesh geometry={geo} rotation={[0, 0, flap]}><meshBasicMaterial color={col} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo} rotation={[0, Math.PI, -flap]} scale={[1, 1, -1]}><meshBasicMaterial color={col} side={THREE.DoubleSide} /></mesh>
      <mesh><sphereGeometry args={[0.28, 8, 6]} /><meshBasicMaterial color={col} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- overlay 2D */
const Title: React.FC<{ frame: number }> = ({ frame }) => {
  const word = "MERCUSUAR".split("");
  const fade = interpolate(frame, [92, 118], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", opacity: fade }}>
      <div style={{ display: "inline-flex", gap: 6 }}>
        {word.map((ch, i) => {
          const s = spring({ frame: frame - 8 - i * 3, fps: FPS, config: { damping: 11, stiffness: 150 } });
          return <span key={i} style={{ display: "inline-block", fontFamily: "Anton, Impact, sans-serif", fontSize: 150, color: "#fff7e0", letterSpacing: 4, transform: `translateY(${(1 - s) * 70}px) scale(${0.6 + 0.4 * s})`, opacity: s, textShadow: "0 8px 0 rgba(30,12,10,0.55), 0 0 40px rgba(255,190,100,0.45)" }}>{ch}</span>;
        })}
      </div>
      <div style={{ marginTop: 6, fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 40, color: "#ffd9a0", letterSpacing: 6, opacity: interpolate(frame, [34, 56], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), textShadow: "0 3px 10px rgba(0,0,0,0.6)" }}>DI LAUTAN LEPAS</div>
    </div>
  );
};
const FeatureTag: React.FC<{ frame: number }> = ({ frame }) => {
  const tags: [number, number, string][] = [[40, 125, "Gelombang laut prosedural (shader)"], [125, 215, "Langit senja → malam, bintang & bulan"], [215, 300, "Berkas cahaya berputar + pantulan di air"], [300, 360, "Bloom, kamera spline, audio — semua kode"]];
  return (
    <>
      {tags.map(([a, b, t], i) => {
        const o = interpolate(frame, [a, a + 10, b - 10, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return o > 0 ? <div key={i} style={{ position: "absolute", left: 50, right: 50, bottom: 150, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * 18}px)` }}>
          <span style={{ display: "inline-block", fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 38, color: "#fff", padding: "12px 26px", borderRadius: 999, background: "rgba(8,14,30,0.55)", border: "2px solid rgba(255,255,255,0.35)", textShadow: "0 2px 6px rgba(0,0,0,0.6)" }}>{t}</span>
        </div> : null;
      })}
    </>
  );
};

/* ---------------------------------------------------------------- komposisi utama */
export const Mercusuar: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const ph = interpolate(frame, [0, TOTAL_FRAMES_MERCUSUAR - 1], [0, 1], { easing: Easing.inOut(Easing.sin) });
  const night = interpolate(ph, [0.05, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const top = lerpC("#2b3f7a", "#03071a", night), horizon = lerpC("#ff9c5c", "#16264a", Math.min(1, night * 1.15)), glow = new THREE.Color("#ff7a3a");
  const deep = lerpC("#0a2a46", "#020b18", night), shallow = lerpC("#1a5a78", "#08304a", night);
  const lampOn = interpolate(frame, [30, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const beamOn = lampOn * (0.45 + 0.55 * night);
  const angle = frame * 0.055 + 0.4;
  const beamDir = new THREE.Vector2(Math.cos(angle), -Math.sin(angle));
  const u = Easing.inOut(Easing.cubic)(frame / (TOTAL_FRAMES_MERCUSUAR - 1));
  const sh = (n: number) => Math.sin(frame * 0.17 + n) * 0.05 + Math.sin(frame * 0.41 + n * 2) * 0.03;
  const pos = CAM_POS.getPoint(u).add(new THREE.Vector3(sh(1) * 0.6, sh(2) * 0.5, sh(3) * 0.6));
  const look = CAM_LOOK.getPoint(u);
  const fov = interpolate(u, [0, 1], [54, 64]);
  const roll = interpolate(u, [0, 0.5, 1], [0.0, -0.05, 0.07]);
  const amp = interpolate(ph, [0, 1], [0.8, 1.35]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {withAudio && <Audio src={staticFile("audio/mercusuar_ambience.mp3")} />}
      <ThreeCanvas width={width} height={height} camera={{ fov: 55, near: 0.5, far: 2000, position: [-46, 3.4, 58] }}>
        <Rig pos={pos} look={look} fov={fov} roll={roll} />
        <Sky top={top} horizon={horizon} glow={glow} glowK={1 - night} />
        <Stars k={interpolate(night, [0.35, 0.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
        <Moon k={interpolate(night, [0.3, 0.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
        <Clouds frame={frame} tint={lerpC("#ffb48a", "#1c2c4c", night)} k={0.9 - 0.3 * night} />
        <ambientLight intensity={0.55 - 0.3 * night} color={lerpC("#ffd2b0", "#6f88c8", night)} />
        <directionalLight position={[40, 18, -40]} intensity={1.3 * (1 - night) + 0.25} color={lerpC("#ff9c5c", "#9bb4ff", night)} />
        <Ocean t={t} amp={amp} deep={deep} shallow={shallow} horizon={horizon} top={top} moonI={night} day={1 - night} beamDir={beamDir} beamOn={beamOn} />
        <Island frame={frame} light={lampOn} />
        <Beam angle={angle} on={beamOn} />
        <LampGlow on={lampOn} frame={frame} />
        {Array.from({ length: 6 }).map((_, i) => <Gull key={i} i={i} frame={frame} dim={0.25 + 0.75 * (1 - night)} />)}
        <CinePost look={{ exposure: 1.05, env: 0, ao: 0, bloom: 0.9 }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)", pointerEvents: "none" }} />
      <Title frame={frame} />
      <FeatureTag frame={frame} />
      <div style={{ position: "absolute", left: 40, right: 40, bottom: 70, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.18)" }}>
        <div style={{ width: `${(frame / (TOTAL_FRAMES_MERCUSUAR - 1)) * 100}%`, height: "100%", borderRadius: 3, background: "linear-gradient(90deg,#ffb86b,#ffe9b0)" }} />
      </div>
      <Watermark />
    </AbsoluteFill>
  );
};
