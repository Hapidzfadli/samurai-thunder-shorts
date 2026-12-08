/* ================================================================== */
/* Alam gaya acuan: air parit berpantulan + riak, tanah bertekstur     */
/* (bump, jejak roda, kerikil, genangan), tebing tak rata basah di     */
/* bawah, awan lukis, pohon tajuk bulat, cemara, semak, rumput padat,  */
/* bunga, ilalang. Semua deterministik per frame (Remotion).           */
/* ================================================================== */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import type { Vec3 } from "../../engine/types";

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number], srgb = true) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}
const blob = (c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.globalAlpha = a;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
};
/** gambar berulang mulus di tepi (tileable) */
const wrapDraw = (W: number, H: number, x: number, y: number, r: number, fn: (x: number, y: number) => void) => {
  for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) if (x + dx > -r && x + dx < W + r && y + dy > -r && y + dy < H + r) fn(x + dx, y + dy);
};

/* ---------------------------------------------------------------- tekstur */
export const texTanahHD = () => {
  const S = 2048;
  const col = canvasTex(S, S, (c) => {
    c.fillStyle = "#c69760";
    c.fillRect(0, 0, S, S);
    for (let i = 0; i < 160; i++) { const x = rnd(i) * S, y = rnd(i * 3.1) * S, r = 80 + rnd(i * 7.7) * 260; wrapDraw(S, S, x, y, r, (a, b) => blob(c, a, b, r, ["#b6834c", "#d9b078", "#a57745", "#cda166", "#9c8a54"][i % 5], 0.45)); }
    // tambalan rumput kering kehijauan
    for (let i = 0; i < 40; i++) { const x = rnd(i * 5.5) * S, y = rnd(i * 9.1) * S, r = 60 + rnd(i * 2.2) * 140; wrapDraw(S, S, x, y, r, (a, b) => blob(c, a, b, r, "#8f8a4a", 0.35)); }
    // retakan tanah kering
    c.strokeStyle = "rgba(110,72,38,0.45)";
    c.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      let x = rnd(i * 1.3) * S, y = rnd(i * 4.4) * S;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rnd(i * 10 + k) - 0.5) * 70; y += (rnd(i * 20 + k) - 0.5) * 70; c.lineTo(x, y); }
      c.stroke();
    }
    // kerikil lukis: titik terang dengan bayangan bawah
    for (let i = 0; i < 2600; i++) {
      const x = rnd(i * 0.37) * S, y = rnd(i * 0.91) * S, r = 2 + rnd(i * 1.9) * 5;
      c.fillStyle = "rgba(90,60,32,0.5)"; c.beginPath(); c.ellipse(x + 1, y + 2, r, r * 0.7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = ["#e6c690", "#bfa078", "#d8bb8a", "#a89070"][i % 4]; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); c.fill();
    }
  }, [14, 14]);
  const bump = canvasTex(1024, 1024, (c) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 260; i++) { const x = rnd(i * 2.1) * 1024, y = rnd(i * 6.3) * 1024, r = 20 + rnd(i) * 90; wrapDraw(1024, 1024, x, y, r, (a, b) => blob(c, a, b, r, rnd(i * 3) > 0.5 ? "#a8a8a8" : "#585858", 0.5)); }
    for (let i = 0; i < 1400; i++) { const x = rnd(i * 0.53) * 1024, y = rnd(i * 0.77) * 1024; c.fillStyle = "#d0d0d0"; c.beginPath(); c.arc(x, y, 1.5 + rnd(i) * 3, 0, Math.PI * 2); c.fill(); }
  }, [14, 14], false);
  return { col, bump };
};
export const texTebingHD = () => canvasTex(1024, 512, (c) => {
  const bands = ["#a8693c", "#b87c4a", "#9c6038", "#c08c58", "#946038", "#ad7446", "#8a5634", "#b5804e"];
  let y = 0, i = 0;
  while (y < 512) {
    const hh = 18 + rnd(i) * 46;
    c.fillStyle = bands[i % bands.length];
    c.beginPath(); c.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x * 0.012 + i) * 4 + (rnd(i * 31 + x) - 0.5) * 3);
    c.lineTo(1024, y + hh + 6); c.lineTo(0, y + hh + 6); c.fill();
    y += hh; i++;
  }
  for (let k = 0; k < 500; k++) { const x = rnd(k) * 1024, yy = rnd(k * 2.7) * 512, r = 2 + rnd(k * 5) * 7; c.fillStyle = ["#6e3a1c", "#d9a26a", "#7a5a3a"][k % 3]; c.beginPath(); c.ellipse(x, yy, r, r * 0.7, 0, 0, Math.PI * 2); c.fill(); }
  // akar & retakan tipis
  c.strokeStyle = "rgba(60,36,18,0.55)"; c.lineWidth = 2;
  for (let k = 0; k < 40; k++) { let x = rnd(k * 3.3) * 1024, yy = rnd(k * 8.1) * 200; c.beginPath(); c.moveTo(x, yy); for (let s = 0; s < 5; s++) { x += (rnd(k * 9 + s) - 0.5) * 30; yy += 12 + rnd(k + s) * 18; c.lineTo(x, yy); } c.stroke(); }
  // pita basah gelap di bawah (dekat air)
  const g = c.createLinearGradient(0, 330, 0, 512);
  g.addColorStop(0, "rgba(40,24,12,0)");
  g.addColorStop(1, "rgba(40,24,12,0.75)");
  c.fillStyle = g;
  c.fillRect(0, 330, 1024, 182);
}, [10, 1]);
const texRumputHD = () => canvasTex(256, 256, (c) => {
  c.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const x = 30 + rnd(i) * 196, h = 90 + rnd(i * 3) * 150, lean = (rnd(i * 7) - 0.5) * 80;
    const g = c.createLinearGradient(0, 256, 0, 256 - h);
    const top = ["#c4b25e", "#a9a24a", "#d2bf6a", "#8f9a44", "#b8b058"][i % 5];
    g.addColorStop(0, "#5f6a2c");
    g.addColorStop(1, top);
    c.strokeStyle = g;
    c.lineWidth = 3 + rnd(i * 2) * 4;
    c.lineCap = "round";
    c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x + lean * 0.25, 256 - h * 0.6, x + lean, 256 - h); c.stroke();
  }
});
const texIlalang = () => canvasTex(128, 256, (c) => {
  c.clearRect(0, 0, 128, 256);
  for (let i = 0; i < 22; i++) {
    const x = 20 + rnd(i * 4) * 88, h = 150 + rnd(i * 2) * 100, lean = (rnd(i * 9) - 0.5) * 30;
    c.strokeStyle = ["#5d6a30", "#6f7a38", "#4e5a28"][i % 3];
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, 256); c.lineTo(x + lean, 256 - h); c.stroke();
    if (i % 3 === 0) { c.fillStyle = "#8a6a3a"; c.beginPath(); c.ellipse(x + lean, 256 - h + 10, 4, 14, 0, 0, Math.PI * 2); c.fill(); }
  }
});
const texAwan = (seed: number) => canvasTex(512, 256, (c) => {
  c.clearRect(0, 0, 512, 256);
  // gumpalan cumulus: bagian bawah hangat-teduh, atas terang
  for (let i = 0; i < 26; i++) {
    const x = 90 + rnd(seed + i) * 330, y = 150 - rnd(seed + i * 3) * 70 * Math.sin(((x - 90) / 330) * Math.PI), r = 40 + rnd(seed + i * 5) * 50;
    const g = c.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, "rgba(255,248,236,1)");
    g.addColorStop(0.6, "rgba(246,226,204,0.95)");
    g.addColorStop(1, "rgba(230,200,175,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const s = c.createLinearGradient(0, 120, 0, 220);
  s.addColorStop(0, "rgba(200,160,150,0)");
  s.addColorStop(1, "rgba(190,150,140,0.45)");
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = s;
  c.fillRect(0, 0, 512, 256);
  c.globalCompositeOperation = "source-over";
});
/** normal map air berulang dari jumlah gelombang sinus (frekuensi bulat = mulus di tepi) */
const texNormalAir = () => {
  const S = 256;
  const h = new Float32Array(S * S);
  const waves = Array.from({ length: 14 }, (_, i) => ({ kx: Math.round((rnd(i) - 0.5) * 16), ky: Math.round((rnd(i * 2) - 0.5) * 16) || 1, a: 1 / (1 + i * 0.4), p: rnd(i * 3) * 6.28 }));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0;
    for (const w of waves) v += w.a * Math.sin(((w.kx * x + w.ky * y) / S) * Math.PI * 2 + w.p);
    h[y * S + x] = v;
  }
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)];
    const dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
    const n = new THREE.Vector3(-dx * 0.9, -dy * 0.9, 1).normalize();
    const o = (y * S + x) * 4;
    data[o] = (n.x * 0.5 + 0.5) * 255; data[o + 1] = (n.y * 0.5 + 0.5) * 255; data[o + 2] = (n.z * 0.5 + 0.5) * 255; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
};

/* ---------------------------------------------------------------- air parit berpantulan */
export const AirParit: React.FC<{ f: number; y: number; width: number; sun: Vec3 }> = ({ f, y, width, sun }) => {
  const water = useMemo(() => {
    const w = new Water(new THREE.PlaneGeometry(300, width, 1, 1), {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: texNormalAir(),
      sunDirection: new THREE.Vector3(...sun).normalize(),
      sunColor: 0xffd29a,
      waterColor: 0x5a3e22,
      distortionScale: 1.6,
      fog: true,
      alpha: 0.6,
    });
    w.rotation.x = -Math.PI / 2;
    (w.material as THREE.ShaderMaterial).transparent = true; // air keruh: lumpur cokelat terlihat di bawah pantulan
    (w.material as THREE.ShaderMaterial).uniforms.size.value = 2.2;
    return w;
  }, [width, sun]);
  (water.material as THREE.ShaderMaterial).uniforms.time.value = (f / 30) * 0.45;
  return (
    <group>
      <primitive object={water} position={[0, y, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y - 0.06, 0]} receiveShadow>
        <planeGeometry args={[300, width]} />
        <meshStandardMaterial color="#5b3f24" roughness={0.55} />
      </mesh>
    </group>
  );
};
/** genangan kecil di tanah: cermin langit kecil bertepi lumpur basah */
export const Genangan: React.FC<{ spots: { x: number; z: number; r: number }[] }> = ({ spots }) => (
  <group>
    {spots.map((s, i) => (
      <group key={i} position={[s.x, 0.012, s.z]} rotation={[-Math.PI / 2, 0, rnd(i) * 3]}>
        <mesh scale={[s.r * 1.25, s.r * 0.95, 1]} position={[0, 0, -0.002]}>
          <circleGeometry args={[1, 28]} />
          <meshStandardMaterial color="#6e4c2c" roughness={0.6} />
        </mesh>
        <mesh scale={[s.r, s.r * 0.7, 1]}>
          <circleGeometry args={[1, 28]} />
          <meshStandardMaterial color="#2c2418" roughness={0.04} metalness={0.2} envMapIntensity={1.4} />
        </mesh>
      </group>
    ))}
  </group>
);
/** riak melingkar berulang di sekitar benda yang terendam */
export const Riak: React.FC<{ f: number; from: number; at: Vec3[]; period?: number }> = ({ f, from, at, period = 40 }) => {
  if (f < from) return null;
  return (
    <group>
      {at.map((p, i) => [0, 1].map((k) => {
        const ph = (((f - from + i * 13 + k * period * 0.5) % period) + period) % period / period;
        const r = 0.4 + ph * 2.2;
        return (
          <mesh key={`${i}${k}`} position={[p[0], p[1] + 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.8, 1]}>
            <ringGeometry args={[0.92, 1.0, 40]} />
            <meshBasicMaterial color="#d9c2a0" transparent opacity={0.35 * (1 - ph)} depthWrite={false} />
          </mesh>
        );
      }))}
    </group>
  );
};

/* ---------------------------------------------------------------- tebing parit tak rata */
export const Tebing: React.FC<{ side: 1 | -1; half: number; depth: number; tex: THREE.Texture }> = ({ side, half, depth, tex }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(300, depth + 0.5, 600, 10);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const n = Math.sin(x * 0.9 + side) * 0.08 + Math.sin(x * 2.7 + y * 3.1) * 0.05 + Math.sin(x * 0.23) * 0.12 + (rnd(i * 0.13) - 0.5) * 0.03;
      p.setZ(i, n);
    }
    g.computeVertexNormals();
    return g;
  }, [depth, side]);
  return (
    <mesh geometry={geo} position={[0, -depth / 2 + 0.05, side * (half + 0.2)]} rotation={[side * 0.17, side > 0 ? Math.PI : 0, 0]} receiveShadow castShadow>
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  );
};

/* ---------------------------------------------------------------- instancing umum */
type Inst = { p: Vec3; r?: Vec3; s: Vec3; c?: string };
const Instanced: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; items: Inst[]; shadow?: boolean; update?: (i: number, it: Inst) => Inst }> = ({ geo, mat, items, shadow = true, update }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    items.forEach((it0, i) => {
      const it = update ? update(i, it0) : it0;
      e.set(...(it.r ?? [0, 0, 0]));
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(...it.p), q, new THREE.Vector3(...it.s));
      im.setMatrixAt(i, m);
      if (it.c) im.setColorAt(i, col.set(it.c));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} castShadow={shadow} receiveShadow />;
};

/* ---------------------------------------------------------------- vegetasi */
const G = {
  blob: new THREE.IcosahedronGeometry(1, 2),
  trunk: new THREE.CylinderGeometry(0.12, 0.2, 1, 8).translate(0, 0.5, 0),
  card: new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0),
  peb: new THREE.IcosahedronGeometry(1, 1),
  dot: new THREE.SphereGeometry(1, 8, 6),
};
const M = {
  leaf: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }),
  bark: new THREE.MeshStandardMaterial({ color: "#6a4a2e", roughness: 0.95 }),
  peb: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }),
  flower: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }),
};
const LEAF = ["#6f7c3c", "#7f8a44", "#5e6c34", "#8c9450", "#6a7440", "#93934e"];

/** pohon tajuk bulat berlapis (gumpalan 3–5 bola dua nada) + cemara ramping, deretan latar */
export const Pohon: React.FC<{ trees: { x: number; z: number; h: number; type: "bulat" | "cemara"; seed: number }[] }> = ({ trees }) => {
  const { trunks, blobs } = useMemo(() => {
    const trunks: Inst[] = [], blobs: Inst[] = [];
    trees.forEach((t) => {
      trunks.push({ p: [t.x, 0, t.z], s: [1, t.h * (t.type === "cemara" ? 0.25 : 0.45), 1] });
      if (t.type === "cemara") {
        blobs.push({ p: [t.x, t.h * 0.55, t.z], s: [t.h * 0.13, t.h * 0.48, t.h * 0.13], c: LEAF[t.seed % LEAF.length] });
      } else {
        const n = 3 + (t.seed % 3);
        for (let k = 0; k < n; k++) {
          const a = rnd(t.seed * 7 + k) * 6.28, d = k === 0 ? 0 : t.h * 0.18;
          const r = t.h * (k === 0 ? 0.3 : 0.2 + rnd(t.seed + k) * 0.08);
          blobs.push({ p: [t.x + Math.cos(a) * d, t.h * (0.62 + (k === 0 ? 0.08 : rnd(t.seed * 3 + k) * 0.12)), t.z + Math.sin(a) * d], s: [r, r * 0.9, r], c: LEAF[(t.seed + k) % LEAF.length] });
        }
      }
    });
    return { trunks, blobs };
  }, [trees]);
  return (
    <group>
      <Instanced geo={G.trunk} mat={M.bark} items={trunks} />
      <Instanced geo={G.blob} mat={M.leaf} items={blobs} />
    </group>
  );
};
/** semak: gumpalan 4–6 bola kecil rendah */
export const Semak: React.FC<{ spots: { x: number; z: number; s: number }[] }> = ({ spots }) => {
  const items = useMemo(() => spots.flatMap((sp, i) => Array.from({ length: 4 + (i % 3) }, (_, k) => {
    const a = rnd(i * 11 + k) * 6.28, d = sp.s * 0.45 * rnd(i * 5 + k);
    const r = sp.s * (0.35 + rnd(i * 3 + k) * 0.25);
    return { p: [sp.x + Math.cos(a) * d, r * 0.7, sp.z + Math.sin(a) * d] as Vec3, s: [r, r * 0.85, r] as Vec3, c: LEAF[(i + k) % LEAF.length] };
  })), [spots]);
  return <Instanced geo={G.blob} mat={M.leaf} items={items} />;
};
/** rumput kartu alfa silang, warna bervariasi, bergoyang angin per frame */
export const Rumput: React.FC<{ f: number; spots: { x: number; y?: number; z: number; s: number }[]; ilalang?: boolean }> = ({ f, spots, ilalang = false }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: ilalang ? texIlalang() : texRumputHD(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), [ilalang]);
  const items = useMemo(() => spots.flatMap((s, i) => [0, Math.PI / 2].map((rot) => ({
    p: [s.x, s.y ?? 0, s.z] as Vec3,
    r: [0, rnd(i * 3.3) * 3 + rot, 0] as Vec3,
    s: [s.s * (ilalang ? 0.7 : 1.1), s.s * (ilalang ? 1.6 : 1), s.s] as Vec3,
    c: ["#ffffff", "#f2ead0", "#e6f0c8", "#fff2d8"][i % 4],
  }))), [spots, ilalang]);
  const wind = (i: number, it: Inst): Inst => {
    const sw = Math.sin(f * 0.11 + it.p[0] * 0.35 + it.p[2] * 0.2) * 0.09 + Math.sin(f * 0.27 + i) * 0.025;
    return { ...it, r: [sw, it.r![1], sw * 0.6] };
  };
  return <Instanced geo={G.card} mat={mat} items={items} shadow={false} update={wind} />;
};
export const Bunga: React.FC<{ spots: { x: number; z: number }[] }> = ({ spots }) => {
  const items = useMemo(() => spots.map((s, i) => ({ p: [s.x, 0.18 + rnd(i) * 0.12, s.z] as Vec3, s: [0.032, 0.026, 0.032] as Vec3, c: ["#efe8d8", "#e8c860", "#c8664a", "#efe8d8", "#d9d0b0"][i % 5] })), [spots]);
  return <Instanced geo={G.dot} mat={M.flower} items={items} shadow={false} />;
};
export const Kerikil: React.FC<{ spots: { x: number; y?: number; z: number; s: number }[] }> = ({ spots }) => {
  const items = useMemo(() => spots.map((s, i) => ({ p: [s.x, (s.y ?? 0) + s.s * 0.25, s.z] as Vec3, r: [rnd(i) * 3, rnd(i * 2) * 3, rnd(i * 3) * 3] as Vec3, s: [s.s, s.s * 0.6, s.s * 0.85] as Vec3, c: ["#b9a68a", "#9c8a70", "#cdb894", "#8a7a64", "#a8936f"][i % 5] })), [spots]);
  return <Instanced geo={G.peb} mat={M.peb} items={items} />;
};

/* ---------------------------------------------------------------- jejak rantai tank di tanah */
export const JejakRantai: React.FC<{ x: number[]; z0: number; z1: number }> = ({ x, z0, z1 }) => {
  const tex = useMemo(() => canvasTex(128, 512, (c) => {
    c.clearRect(0, 0, 128, 512);
    for (let y = 0; y < 512; y += 22) {
      c.fillStyle = "rgba(70,44,22,0.55)";
      c.fillRect(10, y, 108, 11);
      c.fillStyle = "rgba(235,200,150,0.25)";
      c.fillRect(10, y + 11, 108, 3);
    }
    const g = c.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.08, "rgba(0,0,0,1)"); g.addColorStop(0.92, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = g; c.fillRect(0, 0, 128, 512);
  }, [1, Math.abs(z1 - z0) / 2.4]), []);
  return (
    <group>
      {x.map((xx, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[xx, 0.006, (z0 + z1) / 2]}>
          <planeGeometry args={[0.62, Math.abs(z1 - z0)]} />
          <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.95} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- awan lukis */
export const Awan: React.FC<{ f: number }> = ({ f }) => {
  const clouds = useMemo(() => Array.from({ length: 16 }, (_, i) => {
    const a = -1.9 + (i / 16) * 3.6 + rnd(i) * 0.2; // sebaran sudut di sekitar arah pandang utama
    const d = 260 + rnd(i * 3) * 80;
    return { a, d, y: 40 + rnd(i * 5) * 70, w: 90 + rnd(i * 7) * 90, tex: texAwan(i * 17) };
  }), []);
  return (
    <group>
      {clouds.map((c, i) => {
        const a = c.a + f * 0.00012;
        return (
          <sprite key={i} position={[Math.sin(a) * c.d, c.y, -Math.cos(a) * c.d]} scale={[c.w, c.w * 0.5, 1]}>
            <spriteMaterial map={c.tex} transparent depthWrite={false} fog={false} opacity={0.95} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- tata letak alam di sekitar parit */
export function tataAlam(half: number) {
  const trees: { x: number; z: number; h: number; type: "bulat" | "cemara"; seed: number }[] = [];
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1;
    const z = side * (16 + rnd(i * 3) * 70);
    trees.push({ x: -90 + rnd(i) * 180, z, h: 5 + rnd(i * 5) * 5, type: rnd(i * 9) > 0.65 ? "cemara" : "bulat", seed: i });
  }
  // deretan cemara rapi di kejauhan (seperti batas ladang)
  for (let i = 0; i < 24; i++) trees.push({ x: -60 + i * 5, z: -48, h: 9 + rnd(i) * 2, type: "cemara", seed: 200 + i });
  const semak = Array.from({ length: 46 }, (_, i) => {
    const side = rnd(i * 2.2) > 0.5 ? 1 : -1;
    return { x: -30 + rnd(i * 1.1) * 60, z: side * (half + 1.5 + rnd(i * 4.4) * 12), s: 0.6 + rnd(i * 6.6) * 0.8 };
  }).filter((s) => Math.abs(s.x - 1.3) > 2.2 || Math.abs(s.z) > 16);
  const rumput = Array.from({ length: 950 }, (_, i) => {
    const side = rnd(i * 1.7) > 0.5 ? 1 : -1;
    const z = side * (half + 0.35 + Math.pow(rnd(i * 2.3), 1.6) * 22);
    return { x: -30 + rnd(i) * 60, z, s: 0.28 + rnd(i * 4.1) * 0.42 };
  }).filter((s) => Math.abs(s.x - 1.33) > 0.8 && Math.abs(s.x + 1.33) > 0.8 || Math.abs(s.z) > 30); // jalur jejak rantai bersih
  const ilalang = Array.from({ length: 140 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return { x: -30 + rnd(i * 3.7) * 60, y: -1.95, z: side * (half - 0.35 - rnd(i * 5.1) * 0.3), s: 0.6 + rnd(i * 2.9) * 0.5 };
  }).filter((s) => Math.abs(s.x) > 2.4);
  const bunga = Array.from({ length: 220 }, (_, i) => {
    const side = rnd(i * 3.9) > 0.5 ? 1 : -1;
    return { x: -24 + rnd(i * 1.9) * 48, z: side * (half + 0.6 + rnd(i * 7.3) * 14) };
  });
  const kerikil = Array.from({ length: 700 }, (_, i) => {
    const side = rnd(i * 5.3) > 0.5 ? 1 : -1;
    return { x: -26 + rnd(i * 2.9) * 52, z: side * (half + 0.2 + Math.pow(rnd(i * 6.1), 2) * 18), s: 0.03 + Math.pow(rnd(i * 8.7), 3) * 0.22 };
  });
  const genangan = [
    { x: -3.5, z: -8.2, r: 0.9 }, { x: 4.6, z: -11.5, r: 1.3 }, { x: -1.8, z: 7.6, r: 0.8 }, { x: 6.5, z: 9.5, r: 1.1 }, { x: 1.4, z: -16.5, r: 1.0 },
  ];
  return { trees, semak, rumput, ilalang, bunga, kerikil, genangan };
}

export { lerp };
