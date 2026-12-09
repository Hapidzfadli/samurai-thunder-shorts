/* ================================================================== */
/* Efek Sinematik Hybrid PBR 3D (Upgrade Segment-Zero / 60 fps):      */
/*   - HeadlightRig : lampu kendaraan 3 lapis (bloom + cone + light)  */
/*   - XRayBox      : cutaway hologram wireframe cyan + isi menyala   */
/*   - XRayPipe     : pipa bercahaya + aliran partikel di sepanjang   */
/*   - SteamWipe    : transisi kepulan uap 3D menembus lensa kamera   */
/*   - SparkStream  : percikan api roda/logam memanjang + bounce      */
/*   - RainStreaks  : hujan miring instanced di sekitar kamera        */
/* ================================================================== */
import React, { useMemo, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import type { Vec3 } from "./types";

/* ------------------------------------------------------------------ 1. HeadlightRig (3 lapis) */
const coneShader = (color: string, opacity: number) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOp: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vUv = uv;
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOp;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        // vUv.y = 1 di pangkal lampu (r0 kecil), 0 di ujung sorot jauh (r1 lebar)
        float along = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float edge = pow(abs(dot(vN, vV)), 1.45);
        gl_FragColor = vec4(uColor * uOp * along * edge, 1.0);
      }
    `,
  });

let _softGlowTex: THREE.CanvasTexture | null = null;
export const getSoftPuffTex = (): THREE.CanvasTexture => {
  if (_softGlowTex) return _softGlowTex;
  const cv = document.createElement("canvas");
  cv.width = 128; cv.height = 128;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.62)");
  g.addColorStop(0.72, "rgba(255,255,255,0.18)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  _softGlowTex = new THREE.CanvasTexture(cv);
  return _softGlowTex;
};

/** Lampu kendaraan/lokomotif 3 lapis: (1) inti lensa emas-putih, (2) sprite halo lembut + kerucut volumetrik, (3) pointLight ke rel. */
export const HeadlightRig: React.FC<{
  position?: Vec3;
  dir?: Vec3; // arah sorot default +X = [1, 0, 0]
  radius?: number;
  beamLen?: number;
  beamSpread?: number;
  color?: string;
  intensity?: number;
  lightDist?: number;
}> = ({
  position = [0, 0, 0],
  dir = [1, 0, 0],
  radius = 0.18,
  beamLen = 10.0,
  beamSpread = 2.0,
  color = "#ffe8a3",
  intensity = 1.0,
  lightDist = 14,
}) => {
  const mat = useMemo(() => coneShader(color, 0.34 * intensity), [color, intensity]);
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const q = useMemo(() => {
    const d = new THREE.Vector3(...dir).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
  }, [dir]);
  const dVec = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);
  const mid = useMemo(() => dVec.clone().multiplyScalar(beamLen * 0.5).toArray() as Vec3, [dVec, beamLen]);
  const lightPos = useMemo(() => dVec.clone().multiplyScalar(1.4).toArray() as Vec3, [dVec]);

  return (
    <group position={position}>
      {/* Lapis 1: Lensa lampu pipih mengilap (bukan bola ping-pong) */}
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[radius, 20]} />
        <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(2.2 * intensity)} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* Lapis 2a: Sprite flare lembut radial */}
      <sprite scale={[radius * 5.2, radius * 5.2, 1]} renderOrder={13}>
        <spriteMaterial map={glowTex} color={color} transparent opacity={0.58 * Math.min(1.4, intensity)} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* Lapis 2b: Kerucut cahaya volumetrik menembus udara/kabut */}
      <mesh position={mid} quaternion={q} material={mat} renderOrder={12}>
        <cylinderGeometry args={[radius * 0.85, beamSpread, beamLen, 24, 1, true]} />
      </mesh>
      {/* Lapis 3: Cahaya dinamis nyata menyinari rel/aspal */}
      <pointLight position={lightPos} color={color} intensity={3.8 * intensity} distance={lightDist} decay={1.9} />
    </group>
  );
};

/* ------------------------------------------------------------------ 2. XRayBox & XRayCylinder (Hologram Cutaway) */
/** Kotak cutaway hologram: sangkar wireframe cyan menyala + isi kargo/tangki berwarna transparan di dalam objek 3D. */
export const XRayBox: React.FC<{
  position?: Vec3;
  size: Vec3;
  fillColor?: string;
  wireColor?: string;
  opacity: number;
  fillRatio?: number;
}> = ({ position = [0, 0, 0], size, fillColor = "#ffd24a", wireColor = "#18e0ff", opacity, fillRatio = 0.72 }) => {
  const edgesGeo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(size[0], size[1], size[2])), [size[0], size[1], size[2]]);
  if (opacity <= 0.01) return null;
  const fh = size[1] * Math.max(0.05, Math.min(1, fillRatio));
  const fy = -size[1] * 0.5 + fh * 0.5;
  return (
    <group position={position} renderOrder={14}>
      <lineSegments geometry={edgesGeo}>
        <lineBasicMaterial color={new THREE.Color(wireColor).multiplyScalar(1.7)} transparent opacity={opacity * 0.92} toneMapped={false} depthTest={false} />
      </lineSegments>
      <mesh>
        <boxGeometry args={size} />
        <meshBasicMaterial color={wireColor} transparent opacity={opacity * 0.12} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, fy, 0]}>
        <boxGeometry args={[size[0] * 0.9, fh * 0.94, size[2] * 0.9]} />
        <meshBasicMaterial color={new THREE.Color(fillColor).multiplyScalar(1.25)} transparent opacity={opacity * 0.55} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Hologram silinder konformal bergradasi lokal (#1E628D -> #40A0AB -> #77D0D2) dengan kontur tipis rapi. */
export const XRayCylinder: React.FC<{
  position?: Vec3;
  rotation?: Vec3;
  radius: number;
  length: number;
  fillColor?: string;
  wireColor?: string;
  opacity: number;
  showFill?: boolean;
  rings?: number;
  fadeBack?: boolean;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  radius,
  length,
  fillColor = "#fff0a6",
  wireColor = "#77D0D2",
  opacity,
  showFill = false,
  rings = 4,
  fadeBack = false,
}) => {
  const fresnelMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uDeep: { value: new THREE.Color("#1E628D") },
          uMid: { value: new THREE.Color("#40A0AB") },
          uHi: { value: new THREE.Color(wireColor) },
          uOp: { value: 1.0 },
          uFadeBack: { value: fadeBack ? 1.0 : 0.0 },
        },
        vertexShader: `
          varying vec3 vN;
          varying vec3 vV;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vN = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uDeep;
          uniform vec3 uMid;
          uniform vec3 uHi;
          uniform float uOp;
          uniform float uFadeBack;
          varying vec3 vN;
          varying vec3 vV;
          varying vec2 vUv;
          void main() {
            float fresnel = pow(1.0 - abs(dot(vN, vV)), 2.4);
            // Gradasi lokal dari belakang (padat/minimal) ke depan (transparan hologram penuh!)
            float axial = mix(1.0, smoothstep(0.08, 0.72, 1.0 - vUv.y), uFadeBack);
            float scan = 0.88 + 0.12 * sin(vUv.y * 70.0);
            vec3 col = mix(uDeep, uMid, smoothstep(0.05, 0.55, fresnel));
            col = mix(col, uHi, smoothstep(0.50, 0.92, fresnel));
            float a = (0.04 + 0.56 * fresnel) * scan * axial * uOp;
            gl_FragColor = vec4(col * (1.1 + fresnel * 0.85), a);
          }
        `,
      }),
    [wireColor, fadeBack],
  );
  fresnelMat.uniforms.uOp.value = opacity;

  if (opacity <= 0.01) return null;
  const ringYs = Array.from({ length: rings }, (_, i) => -length * 0.46 + (i / Math.max(1, rings - 1)) * length * 0.92);

  return (
    <group position={position} rotation={rotation} renderOrder={14}>
      {/* Selubung kaca Fresnel bergradasi (#1E628D -> #40A0AB -> #77D0D2) */}
      <mesh material={fresnelMat}>
        <cylinderGeometry args={[radius, radius, length, 28, 1, true]} />
      </mesh>
      {/* Garis kontur cincin cyan tipis rapi */}
      {ringYs.map((ry, i) => {
        const ringAlpha = fadeBack ? Math.max(0.18, 1 - i / Math.max(1, rings)) : 0.72;
        return (
          <mesh key={i} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius, 0.0075, 8, 32]} />
            <meshBasicMaterial color={new THREE.Color(wireColor).multiplyScalar(1.45)} transparent opacity={opacity * ringAlpha} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
      {/* Isi pasir/komponen inti kuning hangat menyala lembut di dalam kaca */}
      {showFill && (
        <mesh>
          <cylinderGeometry args={[radius * 0.85, radius * 0.85, length * 0.84, 24]} />
          <meshBasicMaterial color={new THREE.Color(fillColor).multiplyScalar(1.16)} transparent opacity={opacity * 0.92} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ 3. XRayPipe (Pipa Melengkung Organik Ramping) */
/** Pipa X-ray ramping bercahaya (lengkung organik mengikuti kontur boiler + inti krem hangat + halo lembut + kabut pasir di roda). */
export const XRayPipe: React.FC<{
  points: Vec3[];
  radius?: number;
  color?: string;
  opacity: number;
  phase: number;
  smooth?: boolean;
}> = ({ points, radius = 0.024, color = "#fff2ba", opacity, phase, smooth = true }) => {
  const curve = useMemo(() => {
    const pts = points.map((p) => new THREE.Vector3(...p));
    if (smooth) {
      return new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    }
    const path = new THREE.CurvePath<THREE.Vector3>();
    const rounded: THREE.Vector3[] = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1], curr = pts[i], next = pts[i + 1];
      const d1 = prev.distanceTo(curr), d2 = curr.distanceTo(next);
      const r = Math.min(0.16, d1 * 0.35, d2 * 0.35);
      const a = curr.clone().addScaledVector(prev.clone().sub(curr).normalize(), r);
      const b = curr.clone().addScaledVector(next.clone().sub(curr).normalize(), r);
      rounded.push(a);
      path.add(new THREE.LineCurve3(rounded[rounded.length - 2], a));
      path.add(new THREE.QuadraticBezierCurve3(a, curr, b));
      rounded.push(b);
    }
    path.add(new THREE.LineCurve3(rounded[rounded.length - 1], pts[pts.length - 1]));
    return path;
  }, [points, smooth]);
  const coreGeo = useMemo(() => new THREE.TubeGeometry(curve, 52, radius, 10, false), [curve, radius]);
  const glowGeo = useMemo(() => new THREE.TubeGeometry(curve, 52, radius * 1.55, 8, false), [curve, radius]);
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const tip = points[points.length - 1];
  if (opacity <= 0.01) return null;
  const grains = [0, 0.2, 0.4, 0.6, 0.8].map((off) => (phase * 2.0 + off) % 1);
  return (
    <group renderOrder={15}>
      <mesh geometry={glowGeo}>
        <meshBasicMaterial color="#ffd978" transparent opacity={opacity * 0.20} depthWrite={false} blending={THREE.AdditiveBlending} depthTest={false} />
      </mesh>
      <mesh geometry={coreGeo}>
        <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.42)} transparent opacity={opacity * 0.96} toneMapped={false} depthTest={false} />
      </mesh>
      {/* Kabut pasir emas lembut tepat di ujung pipa depan roda */}
      <sprite position={[tip[0], tip[1] - 0.10, tip[2]]} scale={[0.38, 0.22, 1]}>
        <spriteMaterial map={glowTex} color="#ffe082" transparent opacity={opacity * 0.62} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {grains.map((g, i) => (
        <mesh key={i} position={[tip[0] + (i % 2 === 0 ? 0.025 : -0.025), tip[1] - g * 0.20, tip[2]]}>
          <sphereGeometry args={[0.014 * (1 - g * 0.3), 6, 5]} />
          <meshBasicMaterial color={new THREE.Color("#ffe580").multiplyScalar(1.5)} transparent opacity={opacity * (1 - g * 0.5)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ 4. SteamWipe (Transisi Uap 3D) */
/** Kepulan uap putih lembut (sprite radial, bukan bola poligon!) melintas lensa kamera. */
export const SteamWipe: React.FC<{
  camPos: Vec3;
  camLook: Vec3;
  progress: number;
  tint?: string;
}> = ({ camPos, camLook, progress, tint = "#eef3f8" }) => {
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const puffs = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const s1 = Math.sin(i * 19.13) * 43758.5453;
        const s2 = Math.sin(i * 47.71) * 19381.231;
        const rx = (s1 - Math.floor(s1) - 0.5) * 2.4;
        const ry = (s2 - Math.floor(s2) - 0.5) * 3.6;
        const rad = 1.6 + ((i * 37) % 10) * 0.18;
        return { rx, ry, rad, off: (i % 5) * 0.06 };
      }),
    [],
  );
  if (progress <= 0.001 || progress >= 0.999) return null;
  const bell = Math.sin(progress * Math.PI);
  const op = Math.min(1, Math.pow(bell, 0.55) * 1.15);
  const pos = new THREE.Vector3(...camPos);
  const fwd = new THREE.Vector3(...camLook).sub(pos).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
  const trueUp = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const base = pos.clone().addScaledVector(fwd, 1.55);
  const sweep = (progress - 0.5) * 3.8;

  return (
    <group renderOrder={40}>
      {puffs.map((pf, i) => {
        const p = base
          .clone()
          .addScaledVector(right, pf.rx + sweep * (0.9 + pf.off))
          .addScaledVector(trueUp, pf.ry + Math.sin(progress * 6 + i) * 0.14);
        const sc = pf.rad * (0.85 + bell * 0.55);
        return (
          <sprite key={i} position={[p.x, p.y, p.z]} scale={[sc, sc, 1]}>
            <spriteMaterial map={glowTex} color={tint} transparent opacity={op * 0.88} depthWrite={false} depthTest={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 5. SparkStream (Kipas Jarum Emas Pucat + Inti Putih) */
/** Semburan kipas garis panjang, rapat, dan emas pucat dari titik kontak roda-rel + inti putih (tanpa halo oranye membanjiri tanah!). */
export const SparkStream: React.FC<{
  origin: Vec3;
  dir?: Vec3;
  count?: number;
  time: number;
  intensity: number;
}> = ({ origin, dir = [-1, 0.14, 0.03], count = 68, time, intensity }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        const highArc = i % 3 === 0;
        return {
          phase: h(12.9898),
          speed: (highArc ? 1.8 : 2.5) + h(78.233) * 3.0,
          spreadY: highArc ? 0.36 + h(39.425) * 0.48 : h(39.425) * 0.14,
          spreadZ: (h(93.117) - 0.5) * 0.14,
          len: 0.34 + h(51.77) * 0.54,
        };
      }),
    [count],
  );
  const baseDir = useMemo(() => new THREE.Vector3(...dir).normalize(), [dir]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || intensity <= 0.01) return;
    const v = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion();
    seeds.forEach((s, i) => {
      const life = (time * 5.2 + s.phase) % 1;
      const dist = life * s.speed * (0.42 + intensity * 0.58);
      v.copy(baseDir).multiplyScalar(dist);
      v.y += life * s.spreadY - life * life * 0.48;
      v.z += life * s.spreadZ;
      dummy.position.set(origin[0] + v.x, Math.max(origin[1] - 0.005, origin[1] + v.y), origin[2] + v.z);
      const vel = baseDir.clone().multiplyScalar(s.speed);
      vel.y += s.spreadY - 0.96 * life;
      vel.z += s.spreadZ;
      q.setFromUnitVectors(up, vel.normalize());
      dummy.quaternion.copy(q);
      const fade = (1 - life) * intensity;
      dummy.scale.set(0.0036 * (0.55 + fade * 0.5), s.len * (0.50 + fade * 0.65), 0.0036 * (0.55 + fade * 0.5));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [origin, baseDir, seeds, time, intensity, dummy]);

  if (intensity <= 0.01) return null;
  const flicker = 0.85 + 0.15 * Math.sin(time * 51.0);
  return (
    <group>
      {/* Jarum percikan panjang rapat emas pucat (#ffeba8) */}
      <instancedMesh ref={ref} args={[undefined, undefined, count]} renderOrder={16}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={new THREE.Color("#ffeba8").multiplyScalar(1.85)} toneMapped={false} transparent opacity={0.96} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      {/* Inti putih panas tajam tepat di titik kontak roda-rel (tanpa halo oranye berlebihan!) */}
      <sprite position={[origin[0] - 0.04, origin[1] + 0.03, origin[2] + 0.04]} scale={[0.38, 0.16, 1]} renderOrder={17}>
        <spriteMaterial map={glowTex} color="#fffdf0" transparent opacity={0.92 * intensity * flicker} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* Kepulan tipis asap gesekan */}
      {[0, 1].map((k) => {
        const lp = (time * 1.9 + k * 0.5) % 1;
        return (
          <sprite key={k} position={[origin[0] - lp * 0.8, origin[1] + 0.08 + lp * 0.30, origin[2] + 0.05]} scale={[0.30 + lp * 0.38, 0.20 + lp * 0.25, 1]} renderOrder={15}>
            <spriteMaterial map={glowTex} color="#d6dde8" transparent opacity={(1 - lp) * 0.22 * intensity} depthWrite={false} />
          </sprite>
        );
      })}
      {/* Cahaya pantul sangat halus & sempit agar tidak mewarnai ballast jadi oranye */}
      <pointLight position={[origin[0] - 0.10, origin[1] + 0.06, origin[2] + 0.08]} color="#ffde8a" intensity={0.14 * intensity * flicker} distance={0.9} decay={2.6} />
    </group>
  );
};

/* ------------------------------------------------------------------ 6. RainStreaks (Hujan Miring Halus) */
/** Garis hujan miring tipis & atmosferik (tidak menutupi fokus roda/percikan di shot makro). */
export const RainStreaks: React.FC<{
  center: Vec3;
  spread?: Vec3;
  count?: number;
  time: number;
  intensity: number; // 0..1
}> = ({ center, spread = [18, 12, 16], count = 160, time, intensity }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        return { x: h(17.13) - 0.5, y: h(53.71), z: h(89.37) - 0.5, sp: 14 + h(29.3) * 6 };
      }),
    [count],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || intensity <= 0.01) return;
    drops.forEach((d, i) => {
      const yFrac = 1 - ((d.y + (time * d.sp) / spread[1]) % 1);
      const x = center[0] + d.x * spread[0] - (1 - yFrac) * 1.4;
      const y = center[1] - spread[1] * 0.35 + yFrac * spread[1];
      const z = center[2] + d.z * spread[2];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, -0.14);
      dummy.scale.set(0.0042, 0.42 + intensity * 0.28, 0.0042);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [center, spread, drops, time, intensity, dummy]);

  if (intensity <= 0.01) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} renderOrder={18}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#cde2ff" transparent opacity={0.22 * intensity} depthWrite={false} />
    </instancedMesh>
  );
};

/* ------------------------------------------------------------------ 7. ImpactBurst & DustBurst */
/** Ledakan/hantaman ring shockwave + kilatan pusat + paku bintang radial deterministik (`progress` 0..1). */
export const ImpactBurst: React.FC<{
  origin: Vec3;
  progress: number;
  scale?: number;
  color?: string;
  ringColor?: string;
  spikes?: number;
}> = ({ origin, progress, scale = 1.0, color = "#fff3b0", ringColor = "#ffffff", spikes = 10 }) => {
  const glowTex = useMemo(() => getSoftPuffTex(), []);
  const p = Math.max(0, Math.min(1, progress));
  const spikeDirs = useMemo(
    () =>
      Array.from({ length: spikes }, (_, i) => {
        const a = (i / spikes) * Math.PI * 2;
        const elev = (i % 2 === 0 ? 0.28 : 0.08);
        return { a, elev, len: (0.45 + (i % 3) * 0.16) * scale };
      }),
    [spikes, scale],
  );
  if (p <= 0.005 || p >= 0.995) return null;
  const easeOut = 1 - Math.pow(1 - p, 3);
  const fade = Math.sin(p * Math.PI) * (1 - p * 0.4);
  const ringR = (0.18 + easeOut * 1.45) * scale;
  const tubeR = Math.max(0.008, (1 - p) * 0.065 * scale);
  const flashSc = (0.45 + Math.sin(Math.min(1, p * 2.2) * Math.PI) * 1.1) * scale;

  return (
    <group position={origin} renderOrder={19}>
      {/* Gelombang kejut torus */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ringR, tubeR, 8, 32]} />
        <meshBasicMaterial color={new THREE.Color(ringColor).multiplyScalar(1.6)} transparent opacity={fade * 0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Kilat inti lembut */}
      <sprite scale={[flashSc * 2.2, flashSc * 2.2, 1]}>
        <spriteMaterial map={glowTex} color={color} transparent opacity={fade * 0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* Jarum ledakan bintang radial */}
      {spikeDirs.map((sp, i) => {
        const dist = (0.15 + easeOut * 1.1) * scale;
        const x = Math.cos(sp.a) * dist;
        const y = Math.sin(sp.elev * Math.PI) * dist * 0.55;
        const z = Math.sin(sp.a) * dist;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[0, -sp.a, Math.PI / 2 - sp.elev]}>
            <coneGeometry args={[0.032 * scale * (1 - p * 0.6), sp.len * (1 - p * 0.45), 5]} />
            <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(1.8)} transparent opacity={fade} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Kepulan debu melingkar di lantai/titik benturan memakai sprite radial lembut (`progress` 0..1). */
export const DustBurst: React.FC<{
  origin: Vec3;
  progress: number;
  count?: number;
  radius?: number;
  rise?: number;
  size?: number;
  color?: string;
  opacity?: number;
  seed?: number;
}> = ({
  origin,
  progress,
  count = 14,
  radius = 1.25,
  rise = 0.65,
  size = 0.72,
  color = "#e6dcc8",
  opacity = 0.68,
  seed = 7,
}) => {
  const puffTex = useMemo(() => getSoftPuffTex(), []);
  const puffs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1 + seed * 13) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        return {
          ang: (i / count) * Math.PI * 2 + (h(19.1) - 0.5) * 0.35,
          distMul: 0.65 + h(43.7) * 0.55,
          riseMul: 0.5 + h(71.3) * 0.8,
          scMul: 0.7 + h(97.9) * 0.65,
        };
      }),
    [count, seed],
  );
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.005 || p >= 0.995) return null;
  const easeOut = 1 - Math.pow(1 - p, 2.5);
  const fade = Math.sin(Math.min(1, p * 3.0) * (Math.PI / 2)) * (1 - p);

  return (
    <group position={origin} renderOrder={15}>
      {puffs.map((pf, i) => {
        const r = easeOut * radius * pf.distMul;
        const y = easeOut * rise * pf.riseMul + 0.12;
        const sc = size * pf.scMul * (0.55 + easeOut * 0.9);
        return (
          <sprite key={i} position={[Math.cos(pf.ang) * r, y, Math.sin(pf.ang) * r]} scale={[sc, sc, 1]}>
            <spriteMaterial map={puffTex} color={color} transparent opacity={opacity * fade} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ 8. DebrisBurst (Serpihan 3D Balistik Instanced) */
/** Semburan serpihan/puing 3D dengan gravitasi, putaran acak, dan pantulan lantai deterministik (`progress` 0..1). */
export const DebrisBurst: React.FC<{
  origin: Vec3;
  progress: number;
  count?: number;
  spread?: number;
  height?: number;
  size?: number;
  floorY?: number;
  color?: string;
  seed?: number;
}> = ({ origin, progress, count = 22, spread = 1.9, height = 2.2, size = 0.09, floorY = 0, color = "#b8966a", seed = 31 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const chunks = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const h = (n: number) => {
          const v = Math.sin((i + 1 + seed * 17) * n) * 43758.5453;
          return v - Math.floor(v);
        };
        const ang = h(13.7) * Math.PI * 2;
        const spd = (0.45 + h(29.1) * 0.75) * spread;
        return {
          vx: Math.cos(ang) * spd,
          vz: Math.sin(ang) * spd,
          vy: (0.55 + h(53.3) * 0.85) * height * 2.2,
          rx: (h(71.9) - 0.5) * 14,
          ry: (h(83.1) - 0.5) * 14,
          rz: (h(97.7) - 0.5) * 14,
          sc: size * (0.55 + h(113.3) * 0.85),
          stretch: 0.6 + h(131.1) * 0.9,
        };
      }),
    [count, spread, height, size, seed],
  );

  const p = Math.max(0, Math.min(1, progress));
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || p <= 0.005 || p >= 0.995) return;
    const g = 9.8 * Math.max(0.6, height * 0.5);
    const shrink = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1;
    chunks.forEach((c, i) => {
      const rawY = origin[1] + c.vy * p - 0.5 * g * p * p;
      const minY = floorY + c.sc * 0.5;
      const y = rawY < minY ? minY + Math.abs(rawY - minY) * 0.35 : rawY;
      dummy.position.set(origin[0] + c.vx * p, y, origin[2] + c.vz * p);
      dummy.rotation.set(c.rx * p, c.ry * p, c.rz * p);
      dummy.scale.set(c.sc * shrink, c.sc * c.stretch * shrink, c.sc * 0.8 * shrink);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [chunks, origin, p, height, floorY, dummy]);

  if (p <= 0.005 || p >= 0.995) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow receiveShadow renderOrder={16}>
      <dodecahedronGeometry args={[0.5, 0]} />
      <meshStandardMaterial color={color} roughness={0.82} metalness={0.08} />
    </instancedMesh>
  );
};

/* ------------------------------------------------------------------ 9. ComicVfx (Simbol Komik 2D di Ruang 3D) */
export type ComicVfxKind = "shock" | "question" | "anger" | "sweat" | "sparkle" | "bam";
const _comicTexCache = new Map<string, THREE.CanvasTexture>();

function getComicVfxTex(kind: ComicVfxKind, color: string, label?: string): THREE.CanvasTexture {
  const key = `${kind}|${color}|${label ?? ""}`;
  const hit = _comicTexCache.get(key);
  if (hit) return hit;

  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 256, 256);
  c.lineJoin = "round";
  c.lineCap = "round";

  if (kind === "shock" || kind === "question") {
    const txt = kind === "shock" ? "?!" : "?";
    c.font = "900 154px Anton, Impact, Arial Black, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = 22;
    c.strokeStyle = "#22160f";
    c.strokeText(txt, 128, 134);
    c.fillStyle = color;
    c.fillText(txt, 128, 134);
  } else if (kind === "anger") {
    c.strokeStyle = "#22160f";
    c.lineWidth = 22;
    const drawVein = () => {
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(128, 128);
        c.rotate((i * Math.PI) / 2 + Math.PI / 4);
        c.beginPath();
        c.moveTo(26, -68);
        c.quadraticCurveTo(26, -26, 68, -26);
        c.stroke();
        c.restore();
      }
    };
    drawVein();
    c.strokeStyle = color;
    c.lineWidth = 11;
    drawVein();
  } else if (kind === "sweat") {
    const drop = (x: number, y: number, sc: number, rot: number) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(sc, sc);
      c.beginPath();
      c.moveTo(0, -48);
      c.quadraticCurveTo(32, 6, 24, 30);
      c.arc(0, 26, 24, 0.15, Math.PI - 0.15);
      c.quadraticCurveTo(-32, 6, 0, -48);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 9;
      c.strokeStyle = "#22160f";
      c.stroke();
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.ellipse(-7, 16, 5, 11, -0.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };
    drop(100, 128, 1.15, -0.25);
    drop(166, 98, 0.72, 0.25);
  } else if (kind === "sparkle") {
    const star = (cx: number, cy: number, r: number) => {
      c.save();
      c.translate(cx, cy);
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * 0.28;
        if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 7;
      c.strokeStyle = "#22160f";
      c.stroke();
      c.restore();
    };
    star(118, 134, 72);
    star(188, 66, 36);
    star(62, 74, 24);
  } else if (kind === "bam") {
    c.beginPath();
    const pts = 14;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rad = i % 2 === 0 ? 112 : 76;
      const x = 128 + Math.cos(a) * rad;
      const y = 128 + Math.sin(a) * rad * 0.78;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 10;
    c.strokeStyle = "#22160f";
    c.stroke();
    c.font = "900 58px Anton, Impact, Arial Black, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = 12;
    c.strokeStyle = "#22160f";
    const txt = label ?? "BAM!";
    c.strokeText(txt, 128, 132);
    c.fillStyle = "#ffffff";
    c.fillText(txt, 128, 132);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _comicTexCache.set(key, tex);
  return tex;
}

/** Efek visual komik 2D tajam di ruang 3D (tanda kejut ?!, tanda marah, keringat, kilau, starburst BAM!). */
export const ComicVfx: React.FC<{
  kind: ComicVfxKind;
  position: Vec3;
  progress?: number;
  size?: number;
  color?: string;
  label?: string;
}> = ({ kind, position, progress = 0.5, size = 0.75, color, label }) => {
  const defaultColor =
    kind === "anger" ? "#ff4d57" : kind === "sweat" ? "#7be3ff" : kind === "bam" ? "#ff7b29" : "#ffe047";
  const c = color ?? defaultColor;
  const tex = useMemo(() => getComicVfxTex(kind, c, label), [kind, c, label]);
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.005 || p >= 0.995) return null;
  const pop = p < 0.25 ? 0.35 + (p / 0.25) * 0.85 : p < 0.45 ? 1.2 - ((p - 0.25) / 0.2) * 0.2 : 1.0;
  const fade = p > 0.82 ? Math.max(0, 1 - (p - 0.82) / 0.18) : Math.min(1, p * 6);
  const floatY = kind === "sweat" ? -p * 0.14 : Math.sin(p * Math.PI) * 0.08;
  const sc = size * pop;
  return (
    <sprite position={[position[0], position[1] + floatY, position[2]]} scale={[sc, sc, 1]} renderOrder={22}>
      <spriteMaterial map={tex} transparent opacity={fade} depthWrite={false} depthTest={false} toneMapped={false} />
    </sprite>
  );
};

/* ------------------------------------------------------------------ 10. World-to-Screen Callout & WorldCallout3D */
export type CamLike = { pos: Vec3; look: Vec3; fov: number };

/** Memproyeksikan titik dunia 3D menjadi koordinat piksel layar 2D (sinkron penuh dengan CameraRig `roll=0`). */
export function projectWorldToScreen(
  worldPos: Vec3,
  cam: CamLike,
  width = 1080,
  height = 1920,
): { x: number; y: number; visible: boolean; depth: number } {
  const camera = new THREE.PerspectiveCamera(cam.fov, width / Math.max(1, height), 0.1, 2000);
  camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  const vertical = Math.abs(cam.look[0] - cam.pos[0]) < 1e-3 && Math.abs(cam.look[2] - cam.pos[2]) < 1e-3;
  camera.up.set(0, vertical ? 0 : 1, vertical ? -1 : 0);
  camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const v = new THREE.Vector3(worldPos[0], worldPos[1], worldPos[2]).project(camera);
  const x = (v.x * 0.5 + 0.5) * width;
  const y = (-v.y * 0.5 + 0.5) * height;
  const visible = v.z >= -1 && v.z <= 1;
  return { x, y, visible, depth: v.z };
}

/** Callout UI 2D (garis penunjuk + titik jangkar + badge pil) yang menempel presisi pada objek 3D. */
export const ScreenCallout: React.FC<{
  worldPos: Vec3;
  cam: CamLike;
  label: React.ReactNode;
  sublabel?: React.ReactNode;
  color?: string;
  textColor?: string;
  offset?: [number, number];
  progress?: number;
  width?: number;
  height?: number;
}> = ({
  worldPos,
  cam,
  label,
  sublabel,
  color = "#fbbf24",
  textColor = "#1f1508",
  offset = [0, -130],
  progress = 1,
  width = 1080,
  height = 1920,
}) => {
  const proj = projectWorldToScreen(worldPos, cam, width, height);
  const p = Math.max(0, Math.min(1, progress));
  if (!proj.visible || p <= 0.01) return null;

  const ax = Math.max(36, Math.min(width - 36, proj.x));
  const ay = Math.max(36, Math.min(height - 36, proj.y));
  const bx = Math.max(130, Math.min(width - 130, ax + offset[0]));
  const by = Math.max(70, Math.min(height - 70, ay + offset[1]));
  const pop = p < 0.35 ? 0.65 + (p / 0.35) * 0.45 : p < 0.6 ? 1.1 - ((p - 0.35) / 0.25) * 0.1 : 1.0;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: p }}>
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#22160f" strokeWidth={7} strokeLinecap="round" />
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
        <circle cx={ax} cy={ay} r={9} fill={color} stroke="#22160f" strokeWidth={3.5} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: bx,
          top: by,
          transform: `translate(-50%, -50%) scale(${pop})`,
          opacity: p,
          background: color,
          color: textColor,
          border: "4px solid #22160f",
          borderRadius: 999,
          padding: "8px 20px",
          fontFamily: "Inter, Arial Black, sans-serif",
          fontWeight: 900,
          fontSize: 28,
          lineHeight: 1.15,
          whiteSpace: "nowrap",
          boxShadow: "0 6px 0 rgba(34,22,15,0.55)",
          textAlign: "center",
        }}
      >
        <div>{label}</div>
        {sublabel && <div style={{ fontSize: 19, fontWeight: 700, opacity: 0.86 }}>{sublabel}</div>}
      </div>
    </div>
  );
};

const _calloutBadgeCache = new Map<string, THREE.CanvasTexture>();
function getCalloutBadgeTex(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}`;
  const hit = _calloutBadgeCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 144;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 512, 144);
  c.fillStyle = bg;
  c.strokeStyle = "#22160f";
  c.lineWidth = 10;
  c.beginPath();
  c.roundRect(12, 14, 488, 116, 58);
  c.fill();
  c.stroke();
  c.fillStyle = fg;
  c.font = "900 48px Inter, Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 256, 74, 440);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _calloutBadgeCache.set(key, tex);
  return tex;
}

/** Callout penunjuk langsung di ruang 3D (garis + jangkar + sprite badge) untuk ikut terhalang/depth 3D. */
export const WorldCallout3D: React.FC<{
  anchor: Vec3;
  offset?: Vec3;
  label: string;
  color?: string;
  textColor?: string;
  scale?: number;
  opacity?: number;
}> = ({ anchor, offset = [0, 0.85, 0], label, color = "#fbbf24", textColor = "#1f1508", scale = 1.0, opacity = 1.0 }) => {
  const tex = useMemo(() => getCalloutBadgeTex(label, color, textColor), [label, color, textColor]);
  const lineGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([anchor[0], anchor[1], anchor[2], anchor[0] + offset[0], anchor[1] + offset[1], anchor[2] + offset[2]], 3));
    return g;
  }, [anchor[0], anchor[1], anchor[2], offset[0], offset[1], offset[2]]);
  if (opacity <= 0.01) return null;
  return (
    <group renderOrder={21}>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
      </lineSegments>
      <mesh position={anchor}>
        <sphereGeometry args={[0.045 * scale, 10, 8]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
      </mesh>
      <sprite position={[anchor[0] + offset[0], anchor[1] + offset[1], anchor[2] + offset[2]]} scale={[1.35 * scale, 0.38 * scale, 1]}>
        <spriteMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

