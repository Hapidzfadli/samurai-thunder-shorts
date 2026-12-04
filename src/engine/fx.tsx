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
