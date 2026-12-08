/* ================================================================== */
/* Tokoh 2.5D "Dimas Genteng": badan, baju, lengan, kaki & aksesori    */
/* = objek 3D shading toon 3 tingkat + garis tinta (lambung terbalik); */
/* wajah = gambar 2D ekspresif (kanvas) di permukaan kepala bola,      */
/* kepala menoleh ke kamera (dibatasi ±80° dari badan).                */
/* Ciri khas: Dimas (kurus tinggi, hoodie bertudung, headphone,        */
/* kacamata hitam), Pak RT (buncit, kumis, peci, batik+sarung, sandal, */
/* peluit), Bu Ijah (rol rambut, sanggul, daster, ember cucian).       */
/* ================================================================== */
import React, { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Vec3 } from "../../engine/types";
import type { Soldier } from "../uji-acuan/kit";
import { wajah } from "../uji-acuan/tokoh2d";

export type Jenis = "dimas" | "rt" | "ijah";
export type Tokoh = Soldier & { jenis: Jenis; kaleng?: boolean; ember?: boolean };

const INK_C = "#15100c";
/** garis tinta tebal tetap (±1,4 cm dunia): lambung terbalik digeser sepanjang normal di ruang dunia */
const INK = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { uW: { value: 0.014 }, uC: { value: new THREE.Color(INK_C) } },
  vertexShader: `uniform float uW;
    void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vec3 wn = normalize(mat3(modelMatrix) * normal);
      wp.xyz += wn * uW; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor = vec4(uC,1.0); }`,
});
const RAMP = (() => { const d = new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const RAMP_KULIT = (() => { const d = new Uint8Array([200, 200, 200, 255, 236, 236, 236, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mc = new Map<string, THREE.Material>();
const toon = (c: string, map?: THREE.Texture, kulit = false) => { const k = c + (map?.uuid ?? "") + kulit; if (!mc.has(k)) mc.set(k, new THREE.MeshToonMaterial({ color: c, map, gradientMap: kulit ? RAMP_KULIT : RAMP })); return mc.get(k)!; };
const kilap = (c: string) => { const k = "k" + c; if (!mc.has(k)) mc.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.4 })); return mc.get(k)!; };
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
const kanvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------------------------------------------------------------- tekstur baju (u=0.5 = depan) */
const texCache = new Map<string, THREE.Texture>();
const tx = (k: string, f: () => THREE.Texture) => { if (!texCache.has(k)) texCache.set(k, f()); return texCache.get(k)!; };
const T = {
  hoodie: (base: string, aksen: string) => tx("hoodie" + base, () => kanvas(1024, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
    c.fillStyle = shade(base, 0.8); c.fillRect(0, 470, 1024, 42); // rib bawah
    c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 3; for (let x = 0; x < 1024; x += 10) { c.beginPath(); c.moveTo(x, 474); c.lineTo(x, 512); c.stroke(); }
    c.fillStyle = shade(base, 0.86); c.beginPath(); c.moveTo(410, 455); c.lineTo(430, 330); c.lineTo(594, 330); c.lineTo(614, 455); c.closePath(); c.fill(); // saku kanguru
    c.strokeStyle = INK_C; c.lineWidth = 6; c.stroke();
    c.font = "800 70px monospace"; c.fillStyle = aksen; c.textAlign = "center"; c.fillText("</>", 512, 250);
    c.strokeStyle = "#f2ecdc"; c.lineWidth = 7; c.lineCap = "round"; for (const x of [488, 536]) { c.beginPath(); c.moveTo(x, 10); c.quadraticCurveTo(x + (x > 512 ? 4 : -4), 90, x, 150); c.stroke(); }
    c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 4; for (const x of [256, 768]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 470); c.stroke(); } // jahitan samping
  })),
  batik: (base: string, aksen: string, kerah: string) => tx("batik" + base, () => kanvas(1024, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
    for (let y = 20; y < 512; y += 54) for (let x = (y / 54) % 2 ? 0 : 27; x < 1024; x += 54) {
      c.fillStyle = aksen; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * Math.PI / 2) * 11, y + Math.sin(k * Math.PI / 2) * 11, 11, 6, k * Math.PI / 2, 0, 7); c.fill(); }
      c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = kerah; c.fill();
      c.strokeStyle = shade(base, 0.6); c.lineWidth = 2; c.beginPath(); c.arc(x + 27, y + 27, 8, 0, 7); c.stroke();
    }
    c.fillStyle = shade(base, 0.75); c.fillRect(498, 60, 28, 452); c.strokeStyle = INK_C; c.lineWidth = 4; c.strokeRect(498, 60, 28, 452); // plaket kancing
    for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(512, 110 + k * 80, 7, 0, 7); c.fillStyle = "#f2ead8"; c.fill(); }
    c.fillStyle = shade(base, 0.85); c.fillRect(380, 120, 80, 70); c.strokeStyle = INK_C; c.lineWidth = 4; c.strokeRect(380, 120, 80, 70); // saku
    c.fillStyle = "#1c1c20"; c.fillRect(392, 96, 26, 40); c.fillRect(402, 70, 5, 30); // HT di saku
  })),
  daster: (base: string, aksen: string) => tx("daster" + base, () => kanvas(1024, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
    for (let y = 22; y < 512; y += 58) for (let x = (y / 58) % 2 ? 0 : 29; x < 1024; x += 58) {
      for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 1.257) * 10, y + Math.sin(k * 1.257) * 10, 10, 6, k * 1.257, 0, 7); c.fillStyle = aksen; c.fill(); }
      c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = "#ffffff"; c.fill();
    }
    c.fillStyle = shade(base, 0.8); c.fillRect(0, 0, 1024, 14);
  })),
  sarung: (base: string) => tx("sarung" + base, () => kanvas(1024, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
    c.globalAlpha = 0.45; for (let x = 0; x < 1024; x += 64) { c.fillStyle = shade(base, 0.55); c.fillRect(x, 0, 22, 512); } for (let y = 0; y < 512; y += 64) { c.fillStyle = shade(base, 1.45); c.fillRect(0, y, 1024, 18); }
    c.globalAlpha = 0.7; c.fillStyle = "#e8c040"; for (let y = 30; y < 512; y += 64) c.fillRect(0, y, 1024, 4); c.globalAlpha = 1;
    c.fillStyle = shade(base, 0.6); c.fillRect(0, 0, 1024, 26); // gulungan pinggang
  })),
};

/* ---------------------------------------------------------------- geometri */
const lathe = (prof: [number, number][], seg = 40) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI);
const G = {
  bola: new THREE.SphereGeometry(1, 32, 24),
  sepatu: new RoundedBoxGeometry(0.13, 0.1, 0.24, 3, 0.045),
  sol: new RoundedBoxGeometry(0.14, 0.03, 0.26, 2, 0.012),
  sandal: new RoundedBoxGeometry(0.12, 0.025, 0.25, 2, 0.01),
  silinder: new THREE.CylinderGeometry(1, 1, 1, 24),
  torus: new THREE.TorusGeometry(1, 0.12, 10, 32),
};
const gc = new Map<string, THREE.BufferGeometry>();
const cg = (k: string, f: () => THREE.BufferGeometry) => { if (!gc.has(k)) gc.set(k, f()); return gc.get(k)!; };
/** mesh + garis tinta */
const Ink: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; k?: number; p?: Vec3; r?: Vec3; s?: Vec3 | number; bayang?: boolean }> = ({ g, m, k = 1.045, p, r, s, bayang = true }) => (
  <group position={p} rotation={r} scale={s as never}>
    <mesh geometry={g} material={m} castShadow={bayang} />
    <mesh geometry={g} material={INK} scale={k > 1.2 ? k : 1} />
  </group>
);
/** anggota badan bersendi: tabung melalui pangkal -> sendi -> ujung (+ tinta) */
const Ruas: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; r: number; m: THREE.Material; r2?: number; m2?: THREE.Material; potong?: number }> = ({ a, b, c, r, m, r2, m2, potong = 1 }) => {
  const key = [a, b, c].map((v) => v.toArray().map((x) => x.toFixed(3)).join()).join("|") + r + potong;
  const geo = useMemo(() => {
    const crv = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5), b, b.clone().lerp(c, 0.5), c], false, "catmullrom", 0.2);
    const full = new THREE.TubeGeometry(crv, 20, r, 10, false);
    const ink = full;
    let bawah: THREE.TubeGeometry | null = null, bInk: THREE.TubeGeometry | null = null;
    if (r2 && potong < 1) { // lengan baju pendek: sisa (kulit) lebih ramping
      const pts = crv.getPoints(40).slice(Math.floor(potong * 40));
      const c2 = new THREE.CatmullRomCurve3(pts);
      bawah = new THREE.TubeGeometry(c2, 16, r2, 10, false); bInk = bawah;
      const pts1 = crv.getPoints(40).slice(0, Math.floor(potong * 40) + 2);
      const c1 = new THREE.CatmullRomCurve3(pts1);
      const atas = new THREE.TubeGeometry(c1, 12, r, 10, false); return { atas, atasInk: atas, bawah, bInk };
    }
    return { atas: full, atasInk: ink, bawah, bInk };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <group>
      <mesh geometry={geo.atas} material={m} castShadow />
      <mesh geometry={geo.atasInk} material={INK} />
      {geo.bawah && <mesh geometry={geo.bawah} material={m2 ?? m} castShadow />}
      {geo.bInk && <mesh geometry={geo.bInk} material={INK} />}
      <mesh position={b} scale={r * 1.02} geometry={G.bola} material={m} />
    </group>
  );
};

/* ---------------------------------------------------------------- sosok per tokoh */
type Sosok = {
  tinggiPinggul: number; tinggiBahu: number; rKepala: number; lebarBahu: number;
  badan: [number, number][]; // profil lathe (jari-jari, y relatif pinggul)
  pipih: number; // skala z badan
  baju: () => THREE.Texture; warnaBaju: string; lengan: { r: number; potong: number; warna: string };
  celana: string; kulit: string; kaki: "sepatu" | "sandal"; warnaSepatu: string;
  rok?: { prof: [number, number][]; tex: () => THREE.Texture };
};
const SOSOK: Record<Jenis, (s: Tokoh) => Sosok> = {
  dimas: (s) => ({
    tinggiPinggul: 0.8, tinggiBahu: 0.6, rKepala: 0.25, lebarBahu: 0.2,
    badan: [[0.001, -0.04], [0.17, -0.04], [0.185, 0.04], [0.17, 0.3], [0.165, 0.5], [0.14, 0.6], [0.06, 0.64], [0.001, 0.645]],
    pipih: 0.72, baju: () => T.hoodie(s.body, s.outfit?.kerah ?? "#9cff57"), warnaBaju: s.body,
    lengan: { r: 0.052, potong: 1, warna: s.body }, celana: s.outfit?.pants ?? "#2a2a36", kulit: s.outfit?.gloves ?? "#e8b48a", kaki: "sepatu", warnaSepatu: s.outfit?.shoes ?? "#ece6da",
  }),
  rt: (s) => ({
    tinggiPinggul: 0.6, tinggiBahu: 0.62, rKepala: 0.27, lebarBahu: 0.23,
    badan: [[0.001, -0.02], [0.24, -0.02], [0.3, 0.12], [0.31, 0.26], [0.27, 0.44], [0.2, 0.58], [0.08, 0.63], [0.001, 0.64]],
    pipih: 0.85, baju: () => T.batik(s.body, s.outfit?.accent ?? "#f0b040", s.outfit?.shirt ?? "#f6dca0"), warnaBaju: s.body,
    lengan: { r: 0.06, potong: 0.42, warna: s.body }, celana: s.outfit?.sarung ?? "#2f7a62", kulit: s.outfit?.gloves ?? "#d8a070", kaki: "sandal", warnaSepatu: s.outfit?.shoes ?? "#5a3a22",
    rok: { prof: [[0.001, -0.5], [0.2, -0.5], [0.215, -0.3], [0.235, -0.05], [0.25, 0.04], [0.001, 0.05]], tex: () => T.sarung(s.outfit?.sarung ?? "#2f7a62") },
  }),
  ijah: (s) => ({
    tinggiPinggul: 0.66, tinggiBahu: 0.58, rKepala: 0.26, lebarBahu: 0.19,
    badan: [[0.001, -0.02], [0.19, -0.02], [0.2, 0.14], [0.185, 0.36], [0.16, 0.52], [0.06, 0.58], [0.001, 0.585]],
    pipih: 0.8, baju: () => T.daster(s.body, s.outfit?.accent ?? "#ffe27a"), warnaBaju: s.body,
    lengan: { r: 0.055, potong: 0.35, warna: s.body }, celana: s.body, kulit: s.outfit?.gloves ?? "#ecbc94", kaki: "sandal", warnaSepatu: s.outfit?.shoes ?? "#c84a3a",
    rok: { prof: [[0.001, -0.58], [0.3, -0.58], [0.27, -0.3], [0.22, -0.05], [0.2, 0.04], [0.001, 0.05]], tex: () => T.daster(s.body, s.outfit?.accent ?? "#ffe27a") },
  }),
};

/* ---------------------------------------------------------------- wajah: kanvas 2D ditempel di tudung muka kepala */
const wajahGeo = (r: number) => {
  const g = new THREE.SphereGeometry(r * 1.004, 40, 30, Math.PI / 2 - 1.05, 2.1, 0.55, 1.75);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r * 0.98) + 0.5, p.getY(i) / (2 * r * 0.98) + 0.5);
  return g;
};
const gambarWajah = (c: CanvasRenderingContext2D, s: Tokoh, look: number) => {
  c.clearRect(0, 0, 512, 512);
  c.save(); c.translate(256, 256); c.scale(1.85, 1.85); c.translate(-256, -256);
  wajah(c, 256, 256 + 8, s.expr, s.mouth ?? 0, !!s.blink, look);
  c.restore();
  if (s.jenis === "rt") { // kumis tebal melengkung
    c.fillStyle = INK_C; c.beginPath(); c.moveTo(256, 338); c.bezierCurveTo(214, 316, 150, 324, 136, 366); c.bezierCurveTo(184, 350, 224, 362, 256, 354); c.bezierCurveTo(288, 362, 328, 350, 376, 366); c.bezierCurveTo(362, 324, 298, 316, 256, 338); c.fill();
  }
  if (s.kacamata) { // kacamata hitam: lensa membulat + kilau
    const ey = 256 + (8 - 8) * 1.85 - 2, lx = look * 22;
    for (const sx of [-1, 1]) {
      c.beginPath(); c.roundRect(256 + sx * 82 + lx - 66, ey - 46, 132, 92, 34);
      const g = c.createLinearGradient(0, ey - 38, 0, ey + 40); g.addColorStop(0, "#2a3040"); g.addColorStop(1, "#08090c"); c.fillStyle = g; c.fill();
      c.strokeStyle = INK_C; c.lineWidth = 12; c.stroke();
      c.save(); c.clip(); c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.moveTo(256 + sx * 82 + lx - 34, ey - 52); c.lineTo(256 + sx * 82 + lx - 6, ey - 52); c.lineTo(256 + sx * 82 + lx - 50, ey + 52); c.lineTo(256 + sx * 82 + lx - 78, ey + 52); c.fill(); c.restore();
    }
    c.beginPath(); c.moveTo(256 - 12 + lx, ey - 10); c.quadraticCurveTo(256 + lx, ey - 24, 256 + 12 + lx, ey - 10); c.strokeStyle = INK_C; c.lineWidth = 12; c.stroke();
  }
  if (s.basah) { c.fillStyle = "rgba(140,200,255,0.9)"; for (const [x, y] of [[170, 170], [350, 190], [300, 120]]) { c.beginPath(); c.moveTo(x, y - 16); c.quadraticCurveTo(x + 10, y, x, y + 9); c.quadraticCurveTo(x - 10, y, x, y - 16); c.fill(); } }
};

/* ---------------------------------------------------------------- penutup kepala & ciri khas (bagian grup kepala) */
const KepalaCiri: React.FC<{ s: Tokoh; r: number; f: number }> = ({ s, r }) => {
  if (s.jenis === "dimas") {
    const hood = s.hatColor ?? s.body;
    return (
      <group>
        {/* tudung: cangkang belakang + bibir tudung melingkari muka */}
        <Ink g={cg("tudung" + r, () => new THREE.SphereGeometry(r * 1.2, 32, 20, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 0, 2.15))} m={toon(hood)} p={[0, 0.01, -0.02]} />
        <Ink g={G.torus} m={toon(shade(hood, 0.85))} p={[0, 0.0, r * 0.62]} s={[r * 1.02, r * 1.18, r * 0.55]} r={[0.25, 0, 0]} k={1.06} />
        {s.wajan !== undefined && (
          <group position={[0, r * 0.95, 0]} rotation={[0, 0, s.wajan * 0.22]}>
            <Ink g={cg("wajan" + r, () => new THREE.SphereGeometry(r * 1.25, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2))} m={kilap("#3a3c42")} s={[1, 0.55, 1]} />
            <Ink g={G.silinder} m={kilap("#5a5c62")} s={[r * 1.32, 0.03, r * 1.32]} />
            <Ink g={G.silinder} m={toon("#6a3e20")} p={[r * 1.7, 0.0, 0]} r={[0, 0, Math.PI / 2]} s={[0.035, r * 1.0, 0.035]} />
            <Ink g={G.silinder} m={toon("#202020")} p={[0.03, r * 1.0, 0]} s={[0.008, r * 0.9, 0.008]} />
            <Ink g={G.bola} m={toon("#e8402a")} p={[0.03, r * 1.48, 0]} s={0.04} />
          </group>
        )}
      </group>
    );
  }
  if (s.jenis === "rt") {
    return (
      <group>
        <Ink g={G.silinder} m={toon("#1c1a1e")} p={[0, r * 0.78, -0.01]} s={[r * 0.82, r * 0.58, r * 0.74]} />
        <mesh position={[0, r * 0.78 + r * 0.06, r * 0.73]} rotation={[0, 0, 0]}><planeGeometry args={[r * 0.9, r * 0.05]} /><meshBasicMaterial color="#e0b040" /></mesh>
        <Ink g={G.bola} m={toon("#2a2420")} p={[-r * 0.86, r * 0.15, -0.04]} s={[0.05, r * 0.3, r * 0.34]} />
        <Ink g={G.bola} m={toon("#2a2420")} p={[r * 0.86, r * 0.15, -0.04]} s={[0.05, r * 0.3, r * 0.34]} />
      </group>
    );
  }
  // Bu Ijah: rambut disisir + sanggul + rol rambut warna-warni
  return (
    <group>
      <Ink g={cg("rambut" + r, () => new THREE.SphereGeometry(r * 1.05, 32, 20, Math.PI / 2 + 1.05, Math.PI * 2 - 2.1, 0, 2.0))} m={toon("#2a1a12")} />
      <Ink g={cg("ubun" + r, () => new THREE.SphereGeometry(r * 1.05, 32, 12, 0, Math.PI * 2, 0, 0.75))} m={toon("#2a1a12")} />
      <Ink g={G.bola} m={toon("#2a1a12")} p={[0, r * 0.75, -r * 0.75]} s={r * 0.42} />
      {[-0.42, -0.14, 0.14, 0.42].map((x, i) => (
        <Ink key={i} g={G.silinder} m={toon(["#ff7ab0", "#5ad0ff", "#ffd23a", "#9cff57"][i])} p={[x * r, r * 0.92, r * 0.32]} r={[0, 0, Math.PI / 2]} s={[0.045, 0.12, 0.045]} />
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- komponen utama */
export const Tokoh25: React.FC<{ s: Tokoh; position: Vec3; rotY?: number; f?: number }> = ({ s, position, rotY = 0, f = 0 }) => {
  const camera = useThree((st) => st.camera);
  const so = useMemo(() => SOSOK[s.jenis](s), [s.jenis, s.body]); // eslint-disable-line react-hooks/exhaustive-deps
  const kepala = useRef<THREE.Group>(null);
  const { cv, tex, faceMat } = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 512;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return { cv, tex, faceMat: new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.3, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) };
  }, []);
  const kunci = useRef("");
  const arahKepala = () => {
    const toCam = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
    let rel = Math.atan2(Math.sin(toCam - rotY), Math.cos(toCam - rotY));
    const lim = 1.4; const putar = Math.max(-lim, Math.min(lim, rel));
    rel -= putar;
    const look = Math.max(-1, Math.min(1, -Math.sin(rel) * 1.6));
    const k = JSON.stringify([s.expr, s.mouth ?? 0, !!s.blink, s.kacamata, s.basah, s.jenis, look.toFixed(1)]);
    if (k !== kunci.current) { kunci.current = k; gambarWajah(cv.getContext("2d")!, s, look); tex.needsUpdate = true; }
    if (kepala.current) kepala.current.rotation.y = putar;
  };
  arahKepala();
  useFrame(arahKepala, 0);

  const duduk = !!s.half;
  const w = s.walk ?? -1, sw = w >= 0 ? Math.sin(w) * 0.5 : 0, bob = w >= 0 ? Math.abs(Math.cos(w)) * 0.035 : 0;
  const hipY = (duduk ? 0.5 : so.tinggiPinggul) + bob;
  const shY = hipY + so.tinggiBahu - 0.06;
  const headY = hipY + so.tinggiBahu + so.rKepala * 0.92;
  const kulit = toon(so.kulit, undefined, true);
  const bajuM = toon("#ffffff", so.baju());
  const lenganM = toon(so.lengan.warna);
  const nafas = Math.sin(f * 0.12) * 0.006;

  // lengan: pangkal bahu, siku, pergelangan (koordinat badan)
  const lengan = (sx: number, angkat: number, siku: number, ayun: number) => {
    const a = new THREE.Vector3(sx * so.lebarBahu, shY, 0);
    const up = 0.42, low = 0.36;
    const t1 = 0.22 + angkat * 1.25; // sudut buka dari bawah
    const d1 = new THREE.Vector3(sx * Math.sin(t1), -Math.cos(t1), 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), -ayun - angkat * 0.25).normalize();
    const b = a.clone().addScaledVector(d1, up);
    const d2 = d1.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), -sx * siku).applyAxisAngle(new THREE.Vector3(1, 0, 0), -Math.abs(siku) * 0.4).normalize();
    const c = b.clone().addScaledVector(d2, low);
    return { a, b, c, d2 };
  };
  const angkatR = s.wave ?? 0, angkatL = s.armL ?? 0;
  const L = lengan(-1, angkatL, 0.25 + angkatL * 0.3, -sw * 0.6);
  const R = lengan(1, angkatR, s.siku !== undefined ? s.siku * 0.6 : 0.25 + angkatR * 0.35, sw * 0.6);
  // kaki
  const kaki = (sx: number, ayun: number) => {
    const a = new THREE.Vector3(sx * 0.09, hipY + 0.02, 0);
    if (duduk) { const b = new THREE.Vector3(sx * 0.11, hipY - 0.02, 0.4); return { a, b, c: new THREE.Vector3(sx * 0.11, 0.08, 0.45), tel: new THREE.Vector3(sx * 0.11, 0.05, 0.5) }; }
    const b = new THREE.Vector3(sx * 0.095, hipY * 0.5 + 0.02, Math.sin(ayun) * hipY * 0.25);
    const c = new THREE.Vector3(sx * 0.095, 0.09, Math.sin(ayun) * hipY * 0.45 - Math.max(0, -ayun) * 0.05);
    return { a, b, c, tel: c.clone().add(new THREE.Vector3(0, -0.04, 0.05)) };
  };
  const KL = kaki(-1, sw), KR = kaki(1, -sw);
  const celanaM = toon(so.celana);
  const sepatuM = toon(so.warnaSepatu);

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* kaki + alas kaki */}
      {[KL, KR].map((k, i) => (
        <group key={i}>
          <Ruas a={k.a} b={k.b} c={k.c} r={s.jenis === "dimas" ? 0.058 : 0.05} m={so.rok ? kulit : celanaM} />
          {so.kaki === "sepatu" ? (
            <group position={k.tel} rotation={[duduk ? 0 : 0, 0, 0]}>
              <Ink g={G.sepatu} m={sepatuM} p={[0, 0.03, 0.03]} />
              <Ink g={G.sol} m={toon("#3a3a3a")} p={[0, -0.02, 0.03]} />
              <mesh position={[0, 0.082, 0.07]} rotation={[-1.2, 0, 0]}><planeGeometry args={[0.07, 0.08]} /><meshBasicMaterial color="#c8402a" /></mesh>
            </group>
          ) : (
            <group position={[k.tel.x, 0.012, k.tel.z + 0.02]}>
              <Ink g={G.sandal} m={sepatuM} />
              <Ink g={G.bola} m={kulit} p={[0, 0.04, 0.04]} s={[0.05, 0.035, 0.09]} />
            </group>
          )}
        </group>
      ))}
      {/* rok/sarung */}
      {so.rok && !duduk && <Ink g={cg("rok" + s.jenis, () => lathe(so.rok!.prof))} m={toon("#ffffff", so.rok.tex())} p={[0, hipY, 0]} s={[1, 1, so.pipih]} k={1.035} />}
      {/* badan + napas */}
      <Ink g={cg("badan" + s.jenis, () => lathe(so.badan))} m={bajuM} p={[0, hipY, 0]} s={[1 + nafas, 1 + nafas, so.pipih]} k={1.035} />
      {s.jenis === "dimas" && ( // headphone melingkar di leher
        <group position={[0, shY + 0.07, 0.01]} rotation={[Math.PI / 2 - 0.15, 0, 0]}>
          <Ink g={G.torus} m={toon("#1e1e24")} s={[0.13, 0.12, 0.6]} />
          {[-1, 1].map((sx) => <Ink key={sx} g={G.silinder} m={toon("#ff3a5a")} p={[sx * 0.13, 0.02, 0]} r={[0, 0, Math.PI / 2]} s={[0.055, 0.05, 0.055]} />)}
        </group>
      )}
      {s.jenis === "rt" && ( // tali peluit + peluit perak
        <group>
          <mesh position={[0, shY - 0.04, 0.17]} rotation={[0.35, 0, 0]}><torusGeometry args={[0.1, 0.008, 6, 24, Math.PI]} /><meshToonMaterial color="#e8c020" gradientMap={RAMP} /></mesh>
          <Ink g={G.silinder} m={kilap("#cfd4d8")} p={[0.02, shY - 0.18, 0.25]} r={[0, 0, Math.PI / 2]} s={[0.022, 0.06, 0.022]} />
        </group>
      )}
      {/* lengan + tangan */}
      {[L, R].map((A, i) => (
        <group key={i}>
          <Ruas a={A.a} b={A.b} c={A.c} r={so.lengan.r} m={lenganM} r2={0.04} m2={kulit} potong={so.lengan.potong < 1 ? so.lengan.potong : 1} />
          {so.lengan.potong >= 1 && <Ink g={G.silinder} m={toon(shade(so.lengan.warna, 0.82))} p={A.c.clone().addScaledVector(A.d2, -0.02).toArray() as Vec3} s={[0.056, 0.05, 0.056]} />}
          <group position={A.c.clone().addScaledVector(A.d2, 0.05).toArray() as Vec3}>
            <Ink g={G.bola} m={kulit} s={[0.058, 0.064, 0.05]} />
            <Ink g={G.bola} m={kulit} p={[(i ? -1 : 1) * 0.045, 0.02, 0.02]} s={[0.022, 0.03, 0.022]} />
            {i === 1 && s.mic && (
              <group rotation={[0.6, 0, 0.4]}>
                <Ink g={G.silinder} m={toon("#22222a")} p={[0, 0.08, 0]} s={[0.022, 0.14, 0.022]} />
                <Ink g={G.bola} m={kilap("#9aa0a8")} p={[0, 0.17, 0]} s={0.045} />
              </group>
            )}
            {i === 0 && s.kaleng && <Ink g={G.silinder} m={kilap("#2ad06a")} p={[0, 0.06, 0.03]} s={[0.034, 0.12, 0.034]} />}
            {i === 0 && s.ember && (
              <group position={[0, -0.16, 0]}>
                <Ink g={cg("ember", () => lathe([[0.001, 0], [0.12, 0], [0.16, 0.22], [0.001, 0.22]], 24))} m={toon("#3a8ad8")} />
                <Ink g={G.bola} m={toon("#f2ece0")} p={[0, 0.22, 0]} s={[0.13, 0.06, 0.13]} />
              </group>
            )}
          </group>
        </group>
      ))}
      {/* kepala: bola kulit + wajah 2D + ciri khas; menoleh ke kamera */}
      <group ref={kepala} position={[0, headY, 0]}>
        <Ink g={G.bola} m={toon("#f8f4ec", undefined, true)} s={so.rKepala} k={1.035} />
        <mesh geometry={cg("wajah" + so.rKepala, () => wajahGeo(so.rKepala))} material={faceMat} />
        {/* telinga */}
        {s.jenis !== "dimas" && [-1, 1].map((sx) => <Ink key={sx} g={G.bola} m={toon("#f2ece2", undefined, true)} p={[sx * so.rKepala * 0.98, 0, -0.01]} s={[0.035, 0.06, 0.045]} />)}
        <KepalaCiri s={s} r={so.rKepala} f={f} />
      </group>
      {/* tetes air saat basah */}
      {s.basah && Array.from({ length: 8 }, (_, i) => { const t = ((f * 0.06 + i * 0.37) % 1); return <mesh key={i} position={[Math.sin(i * 2.4) * 0.25, headY + 0.2 - t * headY, Math.cos(i * 2.4) * 0.18 + 0.05]} scale={[0.018, 0.03, 0.018]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#bfe6ff" roughness={0.05} transparent opacity={0.85} /></mesh>; })}
      {/* bayangan kontak */}
      {!duduk && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.02]} scale={[1.3, 0.9, 1]}><circleGeometry args={[0.26, 28]} /><meshBasicMaterial color="#2a1c10" transparent opacity={0.35} depthWrite={false} /></mesh>}
    </group>
  );
};

/* ---------------------------------------------------------------- kambing 2.5D (toon + tinta, kaki beranimasi) */
const texKambing = (lumpur: number) => tx("kambing" + lumpur.toFixed(1), () => kanvas(512, 256, (c) => {
  c.fillStyle = "#f2eadb"; c.fillRect(0, 0, 512, 256);
  c.fillStyle = "#8a5a32"; for (const [x, y, rx, ry] of [[120, 90, 70, 50], [300, 150, 60, 40], [420, 70, 50, 36], [40, 170, 40, 30]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0.4, 0, 7); c.fill(); }
  c.strokeStyle = "rgba(0,0,0,0.08)"; c.lineWidth = 3; for (let x = 0; x < 512; x += 14) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 8, 128, x - 4, 256); c.stroke(); }
  if (lumpur > 0) { c.globalAlpha = lumpur; c.fillStyle = "#5e4024"; c.fillRect(0, 150, 512, 106); for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse((i * 97) % 512, 60 + ((i * 53) % 120), 18 + (i % 4) * 8, 12 + (i % 3) * 6, i, 0, 7); c.fill(); } c.globalAlpha = 1; }
}));
export const Kambing25: React.FC<{ position: Vec3; rotY?: number; walk?: number; lumpur?: number; mbek?: number; f?: number; lompat?: number }> = ({ position, rotY = 0, walk = -1, lumpur = 0, mbek = 0, f = 0 }) => {
  const badanM = toon("#ffffff", texKambing(Math.round(lumpur * 2) / 2));
  const putih = toon(lumpur > 0.5 ? "#b8a088" : "#f2eadb");
  const coklat = toon("#8a5a32"), tanduk = toon("#b8a07a"), hitam = toon("#22201c");
  const sw = walk >= 0 ? Math.sin(walk) * 0.55 : 0, bob = walk >= 0 ? Math.abs(Math.cos(walk)) * 0.04 : 0;
  const by = 0.62 + bob, napas = Math.sin(f * 0.15) * 0.008;
  const kaki = (x: number, z: number, ayun: number) => {
    const a = new THREE.Vector3(x, by - 0.12, z), b = new THREE.Vector3(x, by * 0.5, z + Math.sin(ayun) * 0.12), c = new THREE.Vector3(x, 0.06, z + Math.sin(ayun) * 0.2);
    return { a, b, c };
  };
  const K = [kaki(-0.11, 0.26, sw), kaki(0.11, 0.26, -sw), kaki(-0.11, -0.26, -sw), kaki(0.11, -0.26, sw)];
  const hornGeo = cg("tanduk", () => { const crv = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, -0.04), new THREE.Vector3(0, 0.14, -0.14), new THREE.Vector3(0, 0.08, -0.22)]); return new THREE.TubeGeometry(crv, 16, 0.022, 8, false); });
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {K.map((k, i) => (
        <group key={i}>
          <Ruas a={k.a} b={k.b} c={k.c} r={0.035} m={i < 2 ? putih : toon(lumpur > 0.3 ? "#6a4a2a" : "#e8dcc8")} />
          <Ink g={G.silinder} m={hitam} p={[k.c.x, 0.035, k.c.z]} s={[0.04, 0.07, 0.045]} />
        </group>
      ))}
      {/* badan bulat + ekor tegak */}
      <Ink g={G.bola} m={badanM} p={[0, by, 0]} s={[0.2 + napas, 0.21 + napas, 0.4]} />
      <Ink g={cg("ekor", () => new THREE.ConeGeometry(0.035, 0.12, 10))} m={putih} p={[0, by + 0.16, -0.38]} r={[-0.6, 0, 0]} />
      {/* leher + kepala */}
      <group position={[0, by + 0.14, 0.34]} rotation={[-0.5 + (mbek > 0.5 ? -0.25 : 0), 0, 0]}>
        <Ink g={G.bola} m={putih} p={[0, 0.12, 0.02]} s={[0.09, 0.17, 0.1]} />
        <group position={[0, 0.27, 0.05]} rotation={[0.9, 0, 0]}>
          <Ink g={G.bola} m={putih} s={[0.1, 0.11, 0.17]} />
          <Ink g={G.bola} m={toon("#e8c8b0")} p={[0, -0.02, 0.15]} s={[0.075, 0.07, 0.07]} />
          {/* rahang (embik = terbuka) */}
          <Ink g={G.bola} m={putih} p={[0, -0.06 - mbek * 0.03, 0.1]} r={[mbek * 0.5, 0, 0]} s={[0.07, 0.035, 0.1]} />
          {mbek > 0.3 && <mesh position={[0, -0.045, 0.2]}><sphereGeometry args={[0.03, 10, 8]} /><meshBasicMaterial color="#4a1810" /></mesh>}
          {/* mata: bola putih + pupil mendatar */}
          {[-1, 1].map((sx) => (
            <group key={sx} position={[sx * 0.085, 0.045, 0.06]}>
              <Ink g={G.bola} m={toon("#fff6d8")} s={0.032} />
              <mesh position={[sx * 0.012, 0, 0.022]}><boxGeometry args={[0.03, 0.01, 0.012]} /><meshBasicMaterial color="#111" /></mesh>
            </group>
          ))}
          {/* telinga terkulai + tanduk + janggut */}
          {[-1, 1].map((sx) => <Ink key={sx} g={G.bola} m={coklat} p={[sx * 0.12, 0.02, -0.04]} r={[0, 0, sx * 0.9]} s={[0.035, 0.09, 0.05]} />)}
          {[-1, 1].map((sx) => <Ink key={"t" + sx} g={hornGeo} m={tanduk} p={[sx * 0.05, 0.08, -0.05]} r={[0, sx * 0.25, 0]} />)}
          <Ink g={cg("janggut", () => new THREE.ConeGeometry(0.03, 0.1, 8))} m={toon("#d8ccb8")} p={[0, -0.1, 0.12]} r={[Math.PI, 0, 0]} />
        </group>
      </group>
      {lumpur > 0.3 && Array.from({ length: 6 }, (_, i) => { const t = ((f * 0.05 + i * 0.29) % 1); return <mesh key={i} position={[Math.sin(i * 2.1) * 0.17, by - 0.18 - t * 0.4, Math.cos(i * 1.7) * 0.3]} scale={[0.02, 0.035, 0.02]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#5e4024" roughness={0.2} /></mesh>; })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={[0.9, 1.6, 1]}><circleGeometry args={[0.3, 24]} /><meshBasicMaterial color="#2a1c10" transparent opacity={0.35} depthWrite={false} /></mesh>
    </group>
  );
};
