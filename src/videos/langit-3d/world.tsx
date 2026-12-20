import React, { useMemo } from "react";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const { cos: C, sin: S } = Math;
const n = (i: number) => {
  const a = S(i * 718.44 + 7.54) * 15839;
  return a - Math.floor(a);
};
// Static architecture is merged by material so windows and runway lights take one draw call per set.
export function District({
  kind,
  black = false,
}: {
  kind: "city" | "hangar" | "control" | "ruins" | "rice";
  black?: boolean;
}) {
  const layers = useMemo(() => {
    const batches: Record<string, T.BufferGeometry[]> = { base: [], neon: [], windows: [], alert: [] };
    function b(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: string,
      layer = "base",
      angle = 0,
    ) {
      const a = new T.BoxGeometry(w, h, d);
      const rgb = new T.Color(c);
      const colors = new Float32Array(72);
      for (let k = 0; k < 24; k++) rgb.toArray(colors, k * 3);
      a.setAttribute("color", new T.BufferAttribute(colors, 3));
      a.rotateY(angle);
      a.translate(x, y, z);
      batches[layer].push(a);
    }
    if (kind === "city") {
      for (let i = 0; i < 108; i++) {
        const x = (n(i) - 0.5) * 152,
          z = -18 - n(i + 415) * 101,
          h = 6 + 41 * n(i + 106),
          w = 4 + 8 * n(i + 350);
        if (Math.abs(x) < 10 && z > -70) continue;
        b(x, h / 2, z, w, h, w, ["#1b2c48", "#354461", "#304062", "#0d233b"][i % 4]);
        b(x, h + 0.45, z, w * 0.71, 0.9, w * 0.8, "#31445d");
        b(x, h + 1.22, z, 0.08, 2.3, 0.08, "#142830");
        b(x, h + 2.44, z, 0.21, 0.23, 0.21, "#ff3620", "alert");
        for (let k = 1; k < h - 1; k += 1.26) {
          if (n(i + k) > 0.74) continue;
          b(x, k, z + w * 0.5, w * 0.92, 0.36, 0.07, n(i + k * 3) > 0.68 ? "#ffad55" : "#6abbe3", "windows");
        }
        for (let k = 1; k < w; k += 1.24) b(x - w / 2 + k, h / 2, z + w * 0.5 + 0.04, 0.21, h, 0.2, "#0c2039");
      }
      // Monas needle, observation deck and gold flame pedestal
      for (let k = 0; k < 23; k++) b(0, k + 1, -14, 2.7 - k * 0.069, 1.03, 2.7 - k * 0.069, "#cdbfab");
      for (let k = 0; k < 5; k++) b(0, k * 0.54, -14, 14 - 1.18 * k, 0.57, 14 - 1.18 * k, "#b5adb0");
      b(0, 23.1, -14, 4, 0.53, 4, "#c5b896");
      b(0, 23.6, -14, 2.74, 0.6, 2.74, "#324158");
      b(0, 24.1, -14, 3.8, 0.48, 3.8, "#ffaf44", "neon");
      for (let k = 0; k < 9; k++)
        b(
          S(k * 0.74) * 0.22,
          24.5 + 0.29 * k,
          -14,
          1.53 - 0.145 * k,
          0.35,
          1.41 - 0.12 * k,
          "#ff961f",
          "neon",
          k * 0.64,
        );
      for (const s of [-1, 1])
        for (let i = 0; i < 10; i++) {
          const z = 24 - 4.4 * i;
          b(s * 6, 2.8, z, 0.13, 5.6, 0.13, "#18344a");
          b(s * 5.4, 5.56, z, 1.35, 0.09, 0.15, "#192a37");
          b(s * 4.9, 5.43, z, 0.6, 0.12, 0.29, "#ff8822", "alert");
          b(s * 2, 0.018, z, 0.103, 0.022, 1.87, "#afbbb1");
        }
    }
    if (kind === "hangar" || kind === "control") {
      let room = kind === "control",
        w = room ? 6 : 13,
        h = room ? 5 : 13;
      b(0, -0.28, 0, w * 2, 0.55, 70, "#26394a");
      b(0, h, 0, w * 2, 0.64, 70, "#172638");
      b(0, h / 2, -28, w * 2, h, 0.5, "#1a2c39");
      for (let s of [-1, 1]) {
        b(w * s, h / 2, 0, 0.43, h, 70, "#1c2c43");
        for (let i = 0; i < 22; i++) {
          const z = 28 - 2.65 * i;
          b((w - 0.33) * s, h / 2, z, 0.78, h, 0.44, "#364856");
          b(w * 0.5 * s, h - 0.45, z, w, 0.52, 0.52, "#3c5164");
          b(w * 0.72 * s, h - 0.78, z, 0.32, 0.14, 2.15, "#c3ffff", "neon");
          b(w * 0.96 * s, h * 0.39, z, 0.45, h * 0.31, 0.16, "#ffa443", "alert");
          b(w * 0.47 * s, 0.013, z, 0.15, 0.019, 1.88, "#ff9936", "neon");
          for (let k = 0; k < 4; k++) b((w * s * k) / 4, 0.012, z, 0.041, 0.022, 2.65, "#0c1324");
        }
      }
      if (room)
        for (let l = 0; l < 3; l++)
          for (let i = 0; i < 6; i++) {
            const x = -5 + i * 2,
              y = 0.8 + l * 1.48;
            b(x, y, -3, 1.92, 1.39, 0.15, "#031029");
            for (let k = 0; k < 14; k++)
              b(
                x - 0.8 + n(i + k) * 1.45,
                y - 0.5 + k * 0.071,
                -2.91,
                n(i + l + k) * 0.84,
                0.029,
                0.018,
                k % 4 ? "#38b5fa" : "#ef7353",
                "windows",
              );
          }
    }
    if (kind === "ruins") {
      for (let k = 0; k < 9; k++) {
        b(0, -k * 1.55, 0, 7 + 3 * k, 1.69, 6 + k * 2, "#16404e");
        b(0, 0.72 - k * 1.55, 0, 7.23 + 3 * k, 0.19, 6.22 + k * 2, "#248491");
        for (let q = -k; q <= k; q++) b(q * 1.5, 1.33 - k * 1.55, 2.77 + k, 0.61, 1.6, 0.82, "#205165");
      }
      for (let i = 0; i < 34; i++) {
        let a = i * 0.184;
        b(12 * S(a), -3, 12 * C(a), 1.44, 6 + 10 * n(i), 1.5, "#134154", "base", a);
      }
    }
    if (kind === "rice") {
      for (let j = 0; j < 21; j++)
        for (let i = 0; i < 9; i++) {
          let x = i * 27 - 108,
            z = 70 - j * 14,
            y = -14 + Math.abs(x) * 0.046 + 0.9 * S(j * 0.54);
          b(x, y, z, 27, 3, 14, ["#5c8b26", "#376a28", "#90a534", "#477735"][Math.floor(n(i + j * 3) * 4)]);
          for (let k = 0; k < 6; k++) b(x, y + 1.54, z + k * 2 - 5.6, 26.7, 0.12, 0.27, "#b8bb48");
          b(x, y + 1.51, z + 6.3, 26, 0.12, 1.23, "#749da4");
        }
    }
    return Object.entries(batches)
      .filter(([, a]) => a.length)
      .map(([name, geo]) => ({ name, geo: mergeGeometries(geo) }));
  }, [kind]);
  return (
    <>
      {layers.map(({ name, geo }) =>
        name === "windows" && black ? null : (
          <mesh key={name} geometry={geo} receiveShadow castShadow={name === "base"}>
            {name === "base" ? (
              <meshStandardMaterial vertexColors roughness={0.41} metalness={0.38} />
            ) : (
              <meshBasicMaterial vertexColors color={name === "neon" ? [2.1, 2.1, 2.1] : [1.45, 1.45, 1.45]} />
            )}
          </mesh>
        ),
      )}
    </>
  );
}
export function Ocean({ t, y, energy = 0, amp = 1 }: { t: number; y: number; energy?: number; amp?: number }) {
  const uniforms = useMemo(() => ({ time: { value: t }, energy: { value: energy }, amp: { value: amp } }), []);
  uniforms.time.value = t;
  uniforms.energy.value = energy;
  uniforms.amp.value = amp;
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[440, 440, 184, 184]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
 varying vec3 v;uniform float time,amp;
 void main(){vec3 p=position;p.z+=(sin(p.x*.43+p.y*.31+time*2.)*.36+sin(p.y*.85+time*1.3)*.22+sin(p.x*.11-p.y*.07+time*.9)*.8*(amp-1.))*amp;
 vec4 w=modelMatrix*vec4(p,1.);v=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`}
        fragmentShader={`
 varying vec3 v;uniform float time,energy;
 float wave(vec2 q){float z=0.;float a=.5;for(int i=0;i<5;i++){z+=a*sin(q.x+time*1.5+sin(q.y+time*.64));q=mat2(1.78,1.36,-1.36,1.78)*q;a*=.59;}return z;}
 void main(){
 vec2 q=v.xz;float f=wave(q*.95);
 vec3 eye=normalize(cameraPosition-v),N=normalize(vec3(.34*wave(q.yx),1.,.56*f));
 float sun=pow(max(0.,dot(reflect(-eye,N),normalize(vec3(-.26,.49,-1.)))),35.);
 vec3 color=mix(vec3(.004,.032,.065),vec3(.052,.23,.32),.54+f*.52)+sun*vec3(1.5,1.,.63);
 color+=smoothstep(.69,.86,f)*.58;
 float ray=abs(sin(atan(q.y,q.x)*7.+.69*f+.19*length(q)));
 color+=vec3(.04,1.7,2.8)*energy*(.13+exp(-ray*20.)+4.*exp(-length(q)*.26));
 gl_FragColor=vec4(mix(color,vec3(.068,.18,.31),smoothstep(48.,220.,length(q))),1.);
 }`}
      />
    </mesh>
  );
}

export function Weather({ t, rain, lightning }: { t: number; rain: boolean; lightning: boolean }) {
  const streaks = useMemo(() => {
    const P = [];
    for (let i = 0; i < 1600; i++) {
      const x = n(i) * 73 - 36,
        y = n(i + 460) * 45 - 12,
        z = n(i + 144) * 68 - 28;
      P.push(x, y, z, x - 0.13, y - 0.68, z);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    return g;
  }, []);
  const bolts = useMemo(() => {
    const pts: T.Vector3[] = [];
    for (let i = 0; i < 28; i++) pts.push(new T.Vector3(-13 + 3.6 * S(i * 6.1) + n(i) * 5, 48 - 2.2 * i, -28));
    return new T.CatmullRomCurve3(pts, false, "chordal");
  }, []);
  return (
    <>
      {rain &&
        [0, 1].map((i) => (
          <lineSegments key={i} geometry={streaks} position={[-7 * (t % 1), 45 * (i - (t % 1)), 0]}>
            <lineBasicMaterial color="#b9edff" transparent opacity={0.31} depthWrite={false} />
          </lineSegments>
        ))}
      {lightning && (
        <mesh>
          <tubeGeometry args={[bolts, 94, 0.108, 5, false]} />
          <meshBasicMaterial color={[5, 9, 18]} />
        </mesh>
      )}
    </>
  );
}
