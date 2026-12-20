/* ================================================================== */
/* Kendaraan prosedural "Perang Khatulistiwa" (fiksi, tanpa lambang     */
/* militer nyata). Semua menghadap -Z (hidung ke -Z), satuan meter.     */
/*  GarudaX   — jet siluman sayap delta, biru tua + emas, mesin biru    */
/*  JetAegis  — jet sayap sapu, abu baja, ekor kembar, lampu merah      */
/*  Drone     — sayap terbang kecil abu, mata merah                     */
/*  Kapal     — kapal perang bergaya (lambung ber-bevel)                */
/*  Titan     — pesawat komando raksasa "Aegis Titan" (bentang 760 m)   */
/*  Ledakan, Jejak (peluru jejak), ArmadaJauh (ratusan siluet)          */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/* ---------------------------------------------------------------- geometri dasar */
/** badan pesawat: profil putar (hidung runcing ke -Z) lalu dipipihkan */
const badanGeo = (len: number, r: number, pipih = 0.62) => {
  const pts: THREE.Vector2[] = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const t = i / N; // 0 = ekor, 1 = hidung
    const rad = r * (t < 0.12 ? 0.78 + t * 1.8 : t < 0.62 ? 1 : Math.pow(Math.max(0, (1 - t) / 0.38), 0.72));
    pts.push(new THREE.Vector2(Math.max(0.001, rad), (t - 0.5) * len));
  }
  const g = new THREE.LatheGeometry(pts, 20);
  g.rotateX(-Math.PI / 2);
  g.scale(1, pipih, 1);
  g.computeVertexNormals();
  return g;
};
/** pelat datar ber-bevel dari titik (x, z) — tebal ke atas/bawah */
const pelatGeo = (pts: [number, number][], tebal: number, bevel = 0.08) => {
  const s = new THREE.Shape();
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  g.rotateX(Math.PI / 2);
  g.translate(0, tebal / 2, 0);
  g.computeVertexNormals();
  return g;
};
/** sirip tegak (dalam bidang YZ), pangkal di y = 0 */
const siripGeo = (pts: [number, number][], tebal: number) => {
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
  g.translate(0, 0, -tebal / 2);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
};

/* ---------------------------------------------------------------- tekstur panel */
const panelTex = (base: string, garis: string, seed: number) => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.02 + rnd(seed + i) * 0.04})`; x.fillRect(rnd(seed + i * 3) * 256, rnd(seed + i * 5) * 256, 20 + rnd(i) * 60, 10 + rnd(i + 9) * 40); }
  x.strokeStyle = garis; x.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, i * 32 + rnd(seed + i) * 6); x.lineTo(256, i * 32 + rnd(seed + i + 1) * 6); x.stroke(); }
  for (let i = 0; i < 7; i++) { const xx = rnd(seed + 50 + i) * 256; x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, 256); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};

/* ---------------------------------------------------------------- nyala mesin (aditif) */
const GLOW_TEX = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();
export const Glow: React.FC<{ position?: Vec3; size: number; color: string; opacity?: number }> = ({ position = [0, 0, 0], size, color, opacity = 1 }) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: GLOW_TEX(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), [color]);
  mat.opacity = opacity;
  if (opacity <= 0.01) return null;
  return <sprite material={mat} position={position} scale={[size, size, size]} />;
};
/** lidah api pembakar lanjut: kerucut aditif ke +Z */
const Semburan: React.FC<{ at: Vec3; r: number; len: number; color: string; k: number; f: number }> = ({ at, r, len, color, k, f }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), [color]);
  if (k <= 0.02) return null;
  mat.opacity = 0.55 * k;
  const fl = 1 + 0.12 * Math.sin(f * 2.3 + at[0]);
  return (
    <group position={at}>
      <mesh material={mat} position={[0, 0, (len * k * fl) / 2]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[r, len * k * fl, 14, 1, true]} /></mesh>
      <mesh material={mat} position={[0, 0, (len * 0.5 * k * fl) / 2]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[r * 0.55, len * 0.5 * k * fl, 12, 1, true]} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- GARUDA-X */
export type JetProps = { position?: Vec3; rotation?: Vec3; mesin?: number; f?: number; skala?: number; children?: React.ReactNode; kanopiBuka?: number; roda?: boolean };
export const GarudaX: React.FC<JetProps> = ({ position = [0, 0, 0], rotation = [0, 0, 0], mesin = 1, f = 0, skala = 1, children, kanopiBuka = 0, roda = false }) => {
  const R = useMemo(() => {
    const tex = panelTex("#1d2846", "rgba(10,14,26,0.55)", 3);
    tex.repeat.set(2, 3);
    return {
      badan: badanGeo(15, 1.15),
      sayap: pelatGeo([[0, -3.2], [6.4, 4.6], [6.2, 5.4], [0, 5.0], [-6.2, 5.4], [-6.4, 4.6]], 0.22, 0.1),
      kanard: pelatGeo([[0, -0.5], [2.1, 0.9], [0, 0.7], [-2.1, 0.9]], 0.1, 0.05),
      sirip: siripGeo([[3.6, 0], [6.6, 0], [7.0, 2.7], [6.0, 2.8]], 0.12),
      lis: pelatGeo([[0, -3.25], [6.45, 4.55], [6.2, 4.72], [0, -2.9], [-6.2, 4.72], [-6.45, 4.55]], 0.26, 0.04),
      mat: new THREE.MeshStandardMaterial({ color: "#ffffff", map: tex, metalness: 0.55, roughness: 0.38 }),
      emas: new THREE.MeshStandardMaterial({ color: "#d9a640", metalness: 0.85, roughness: 0.28 }),
      kaca: new THREE.MeshPhysicalMaterial({ color: "#4a4630", metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.26, clearcoat: 1, depthWrite: false }),
      gelap: new THREE.MeshStandardMaterial({ color: "#10131a", metalness: 0.6, roughness: 0.5 }),
      merah: new THREE.MeshStandardMaterial({ color: "#c8302c", roughness: 0.5 }),
      putih: new THREE.MeshStandardMaterial({ color: "#eeeeea", roughness: 0.5 }),
    };
  }, []);
  const glow = clamp01(mesin);
  return (
    <group position={position} rotation={rotation as unknown as THREE.Euler} scale={skala}>
      <mesh geometry={R.badan} material={R.mat} castShadow />
      <mesh geometry={R.sayap} material={R.mat} position={[0, -0.15, 0]} castShadow />
      <mesh geometry={R.lis} material={R.emas} position={[0, -0.16, -0.02]} scale={[1.002, 0.95, 1]} />
      <mesh geometry={R.kanard} material={R.mat} position={[0, 0.15, -4.8]} castShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.15, 0.45, 0]} rotation={[0, 0, -s * 0.38]}>
          <mesh geometry={R.sirip} material={R.mat} castShadow />
          {/* pita merah-putih abstrak di sirip (bukan lambang) */}
          <mesh position={[0, 1.9, 6.4]} material={R.merah}><boxGeometry args={[0.16, 0.22, 0.9]} /></mesh>
          <mesh position={[0, 1.68, 6.36]} material={R.putih}><boxGeometry args={[0.16, 0.22, 0.9]} /></mesh>
        </group>
      ))}
      {/* kanopi */}
      <group position={[0, 0.55, -2.6]} rotation={[-kanopiBuka * 0.7, 0, 0]}>
        <mesh material={R.kaca} scale={[0.62, 0.5, 1.9]}><sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh material={R.emas} position={[0, 0.01, 0]} scale={[0.64, 0.1, 1.92]}><torusGeometry args={[1, 0.04, 6, 24]} /></mesh>
      </group>
      {/* saluran udara */}
      {[-1, 1].map((s) => <mesh key={`in${s}`} position={[s * 1.05, -0.2, -1.5]} material={R.gelap}><boxGeometry args={[0.55, 0.6, 2.2]} /></mesh>)}
      {/* nosel + nyala biru */}
      {[-0.52, 0.52].map((x) => (
        <group key={x} position={[x, 0, 7.4]}>
          <mesh material={R.gelap} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.46, 0.4, 0.9, 16, 1, true]} /></mesh>
          <mesh position={[0, 0, 0.3]}><circleGeometry args={[0.38, 16]} /><meshBasicMaterial color={new THREE.Color("#4fb8ff").multiplyScalar(0.4 + glow * 3)} toneMapped={false} /></mesh>
          <Glow position={[0, 0, 0.8]} size={2.4 + glow * 1.6} color="#58c0ff" opacity={glow * 0.9} />
          <Semburan at={[0, 0, 0.4]} r={0.34} len={4.5} color="#5ab4ff" k={glow} f={f} />
        </group>
      ))}
      {/* lampu navigasi */}
      <Glow position={[-6.4, -0.1, 4.6]} size={0.9} color="#ff4040" opacity={0.6 + 0.4 * Math.sin(f * 0.4)} />
      <Glow position={[6.4, -0.1, 4.6]} size={0.9} color="#40ff80" opacity={0.6 + 0.4 * Math.sin(f * 0.4)} />
      {roda && [[0, -4.2], [-1.6, 1.4], [1.6, 1.4]].map(([x, z], i) => (
        <group key={`r${i}`} position={[x, -0.9, z]}>
          <mesh material={R.gelap}><cylinderGeometry args={[0.06, 0.06, 0.9, 6]} /></mesh>
          <mesh material={R.gelap} position={[0, -0.5, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.32, 0.32, 0.26, 16]} /></mesh>
        </group>
      ))}
      {children}
    </group>
  );
};

/* ---------------------------------------------------------------- JET AEGIS */
export const JetAegis: React.FC<JetProps> = ({ position = [0, 0, 0], rotation = [0, 0, 0], mesin = 1, f = 0, skala = 1, children }) => {
  const R = useMemo(() => {
    const tex = panelTex("#868e98", "rgba(40,46,54,0.45)", 7);
    tex.repeat.set(2, 3);
    return {
      badan: badanGeo(14, 0.95, 0.7),
      sayap: pelatGeo([[0, -1.6], [5.6, 2.4], [5.6, 3.6], [0, 2.6], [-5.6, 3.6], [-5.6, 2.4]], 0.18, 0.08),
      ekor: pelatGeo([[0, 4.6], [2.6, 6.6], [2.6, 7.2], [0, 6.9], [-2.6, 7.2], [-2.6, 6.6]], 0.12, 0.05),
      sirip: siripGeo([[4.4, 0], [6.8, 0], [7.2, 2.3], [6.2, 2.4]], 0.12),
      mat: new THREE.MeshStandardMaterial({ color: "#ffffff", map: tex, metalness: 0.6, roughness: 0.32 }),
      kaca: new THREE.MeshPhysicalMaterial({ color: "#3a4050", metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.26, clearcoat: 1, depthWrite: false }),
      gelap: new THREE.MeshStandardMaterial({ color: "#2a2e34", metalness: 0.6, roughness: 0.5 }),
      merah: new THREE.MeshStandardMaterial({ color: "#d8282c", roughness: 0.4, emissive: new THREE.Color("#5a0808") }),
    };
  }, []);
  const glow = clamp01(mesin);
  return (
    <group position={position} rotation={rotation as unknown as THREE.Euler} scale={skala}>
      <mesh geometry={R.badan} material={R.mat} castShadow />
      <mesh geometry={R.sayap} material={R.mat} position={[0, -0.12, 0]} castShadow />
      <mesh geometry={R.ekor} material={R.mat} position={[0, -0.05, 0]} castShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.9, 0.4, 0]} rotation={[0, 0, -s * 0.22]}>
          <mesh geometry={R.sirip} material={R.mat} castShadow />
          <mesh position={[0, 2.25, 6.9]} material={R.merah}><boxGeometry args={[0.15, 0.16, 0.7]} /></mesh>
        </group>
      ))}
      <mesh material={R.kaca} position={[0, 0.45, -2.8]} scale={[0.5, 0.42, 1.6]}><sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 0, 7.05]} material={R.gelap} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.5, 0.42, 0.9, 16, 1, true]} /></mesh>
      <mesh position={[0, 0, 7.4]}><circleGeometry args={[0.4, 16]} /><meshBasicMaterial color={new THREE.Color("#ffb070").multiplyScalar(0.4 + glow * 2.6)} toneMapped={false} /></mesh>
      <Glow position={[0, 0, 7.9]} size={2.6 + glow * 1.4} color="#ff9a50" opacity={glow * 0.85} />
      <Semburan at={[0, 0, 7.4]} r={0.38} len={4.0} color="#ff9450" k={glow} f={f} />
      <Glow position={[-5.6, -0.1, 3]} size={1.0} color="#ff2a2a" opacity={0.5 + 0.5 * Math.max(0, Math.sin(f * 0.5))} />
      <Glow position={[5.6, -0.1, 3]} size={1.0} color="#ff2a2a" opacity={0.5 + 0.5 * Math.max(0, Math.sin(f * 0.5 + 1))} />
      {children}
    </group>
  );
};

/* ---------------------------------------------------------------- DRONE */
export const Drone: React.FC<{ position: Vec3; rotation?: Vec3; f: number; skala?: number }> = ({ position, rotation = [0, 0, 0], f, skala = 1 }) => {
  const R = useMemo(() => ({
    sayap: pelatGeo([[0, -1.6], [3.4, 1.2], [3.0, 1.6], [0, 0.9], [-3.0, 1.6], [-3.4, 1.2]], 0.3, 0.12),
    mat: new THREE.MeshStandardMaterial({ color: "#6e757e", metalness: 0.5, roughness: 0.4 }),
  }), []);
  return (
    <group position={position} rotation={rotation as unknown as THREE.Euler} scale={skala}>
      <mesh geometry={R.sayap} material={R.mat} castShadow />
      <mesh position={[0, 0.22, -0.4]} material={R.mat} scale={[0.6, 0.3, 1.1]}><sphereGeometry args={[1, 14, 8]} /></mesh>
      <mesh position={[0, 0.1, -1.4]}><sphereGeometry args={[0.16, 10, 8]} /><meshBasicMaterial color={new THREE.Color("#ff2a20").multiplyScalar(2.5)} toneMapped={false} /></mesh>
      <Glow position={[0, 0.1, -1.5]} size={1.1} color="#ff3020" opacity={0.6 + 0.3 * Math.sin(f * 0.6)} />
    </group>
  );
};

/* ---------------------------------------------------------------- KAPAL PERANG */
export const Kapal: React.FC<{ position: Vec3; rotY?: number; warna?: string; f: number; oleng?: number; tembak?: number }> = ({ position, rotY = 0, warna = "#55626e", f, oleng = 1, tembak = -1 }) => {
  const R = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -60); s.quadraticCurveTo(9, -30, 9, 0); s.lineTo(8.5, 50); s.lineTo(-8.5, 50); s.lineTo(-9, 0); s.quadraticCurveTo(-9, -30, 0, -60);
    const lambung = new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 2 });
    lambung.rotateX(Math.PI / 2); lambung.translate(0, 5, 0); lambung.computeVertexNormals();
    return {
      lambung,
      mat: new THREE.MeshStandardMaterial({ color: warna, metalness: 0.35, roughness: 0.55 }),
      dek: new THREE.MeshStandardMaterial({ color: "#3c444c", roughness: 0.8 }),
      kaca: new THREE.MeshStandardMaterial({ color: "#1a222c", roughness: 0.2, metalness: 0.5, emissive: new THREE.Color("#203040") }),
      merah: new THREE.MeshStandardMaterial({ color: "#7a2a24", roughness: 0.7 }),
    };
  }, [warna]);
  const roll = oleng * 0.03 * Math.sin(f * 0.05 + position[0]), pitch = oleng * 0.015 * Math.sin(f * 0.037 + position[2]);
  const k = tembak >= 0 ? f - tembak : -1;
  return (
    <group position={[position[0], position[1] + 0.8 * Math.sin(f * 0.06 + position[2]), position[2]]} rotation={[pitch, rotY, roll]}>
      <mesh geometry={R.lambung} material={R.mat} castShadow receiveShadow position={[0, -6, 0]} />
      <mesh position={[0, -5.6, 2]} material={R.merah}><boxGeometry args={[17.4, 1.6, 98]} /></mesh>
      <mesh position={[0, 3.3, 5]} material={R.dek}><boxGeometry args={[16, 0.4, 88]} /></mesh>
      {/* bangunan atas bertingkat */}
      <mesh position={[0, 8, 10]} material={R.mat} castShadow><boxGeometry args={[11, 9, 22]} /></mesh>
      <mesh position={[0, 14.5, 6]} material={R.mat} castShadow><boxGeometry args={[8, 5, 12]} /></mesh>
      <mesh position={[0, 15, 0.2]} material={R.kaca}><boxGeometry args={[7.6, 1.6, 0.4]} /></mesh>
      <mesh position={[0, 24, 8]} material={R.dek}><cylinderGeometry args={[0.4, 0.6, 14, 8]} /></mesh>
      <mesh position={[0, 28, 8]} material={R.dek}><boxGeometry args={[6, 0.4, 0.4]} /></mesh>
      <mesh position={[0, 9, 30]} material={R.mat} castShadow><boxGeometry args={[7, 6, 10]} /></mesh>
      {/* meriam depan */}
      <group position={[0, 5, -30]}>
        <mesh material={R.mat} castShadow><cylinderGeometry args={[3, 3.4, 2.6, 16]} /></mesh>
        <mesh material={R.dek} position={[0, 0.6, -5]} rotation={[Math.PI / 2 - 0.12, 0, 0]}><cylinderGeometry args={[0.35, 0.45, 9, 10]} /></mesh>
        {k >= 0 && k < 8 && <Glow position={[0, 1.2, -10.5]} size={14 * (1 - k / 8)} color="#ffc070" opacity={1 - k / 8} />}
      </group>
      <Glow position={[0, 31, 8]} size={2.2} color="#ff3030" opacity={0.5 + 0.5 * Math.max(0, Math.sin(f * 0.3))} />
    </group>
  );
};

/* ---------------------------------------------------------------- AEGIS TITAN */
const TITAN_PTS: [number, number][] = [[0, -260], [120, -160], [380, 60], [380, 110], [260, 150], [150, 110], [60, 160], [0, 140], [-60, 160], [-150, 110], [-260, 150], [-380, 110], [-380, 60], [-120, -160]];
const dalamPoli = (pts: [number, number][], x: number, z: number) => {
  let inn = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inn = !inn;
  }
  return inn;
};
/** perut Titan seperti kota/benteng terbalik: blok bertingkat berjendela amber, zigurat tengah, garis cyan di tepi */
const TitanBawah: React.FC<{ pts: [number, number][]; f: number; lampu: number }> = ({ pts, f, lampu }) => {
  const R = useMemo(() => {
    const el = document.createElement("canvas"); el.width = 128; el.height = 128;
    const c = el.getContext("2d")!;
    c.fillStyle = "#26323b"; c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#56636c"; for (let y = 0; y < 128; y += 32) c.fillRect(0, y, 128, 3);
    for (let y = 6; y < 128; y += 10) for (let x = 4; x < 128; x += 9) { const r = rnd(x * 13 + y); if (r < 0.42) { c.fillStyle = r < 0.06 ? "#31bfe4" : "#e8a84a"; c.fillRect(x, y, 5, 5); } }
    const tex = new THREE.CanvasTexture(el); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.NearestFilter;
    const blok: { x: number; z: number; w: number; d: number; h: number }[] = [];
    for (let i = 0; blok.length < 90 && i < 600; i++) {
      const x = (rnd(i * 3.3 + 1) - 0.5) * 720, z = -240 + rnd(i * 7.1 + 2) * 390;
      const w = 14 + rnd(i + 5) * 34, d = 14 + rnd(i + 8) * 34;
      if (!dalamPoli(pts, x - w / 2, z - d / 2) || !dalamPoli(pts, x + w / 2, z + d / 2) || !dalamPoli(pts, x + w / 2, z - d / 2) || !dalamPoli(pts, x - w / 2, z + d / 2)) continue;
      const pusat = 1 - Math.min(1, Math.hypot(x / 380, (z + 40) / 200));
      blok.push({ x, z, w, d, h: 8 + rnd(i + 11) * 26 + pusat * 70 });
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.6 });
    const im = new THREE.InstancedMesh(geo, mat, blok.length);
    const o = new THREE.Object3D();
    blok.forEach((b, i) => { o.position.set(b.x, -13 - b.h / 2, b.z); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true;
    // garis cyan menyusuri tepi perut
    const tepi = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; const dx = q[0] - p[0], dz = q[1] - p[1]; return { m: [(p[0] + q[0]) / 2 * 0.94, (p[1] + q[1]) / 2 * 0.94] as [number, number], L: Math.hypot(dx, dz) * 0.94, a: Math.atan2(dx, dz) }; });
    return { im, mat, tex, tepi, gelap: new THREE.MeshStandardMaterial({ color: "#26323b", map: tex, metalness: 0.5, roughness: 0.55 }) };
  }, [pts]);
  R.mat.emissiveIntensity = 0.25 + 0.5 * lampu;
  const cyan = new THREE.Color("#31bfe4").multiplyScalar(0.4 + 1.6 * lampu);
  return (
    <group>
      <primitive object={R.im} />
      {/* zigurat terbalik di tengah perut */}
      {[[220, 40, 200, -20], [150, 36, 140, -58], [90, 30, 86, -91], [44, 26, 40, -119]].map(([w, h, d, y], i) => (
        <mesh key={i} material={R.gelap} position={[0, y, -40]} scale={[w, h, d]} castShadow><boxGeometry args={[1, 1, 1]} /></mesh>
      ))}
      {[[-20, 222], [-58, 152], [-91, 92], [-119, 46]].map(([y, w], i) => (
        <group key={`c${i}`} position={[0, y - 1, -40]}>
          {[0, 1, 2, 3].map((k) => <mesh key={k} rotation={[0, (k * Math.PI) / 2, 0]} position={[Math.sin((k * Math.PI) / 2) * w / 2, 0, Math.cos((k * Math.PI) / 2) * w / 2]}><boxGeometry args={[w, 2.2, 1.2]} /><meshBasicMaterial color={cyan} toneMapped={false} /></mesh>)}
        </group>
      ))}
      <Glow position={[0, -134, -40]} size={90} color="#45c7f2" opacity={0.35 + 0.45 * lampu * (0.8 + 0.2 * Math.sin(f * 0.15))} />
      {R.tepi.map((e, i) => <mesh key={`t${i}`} position={[e.m[0], -14.5, e.m[1]]} rotation={[0, e.a, 0]}><boxGeometry args={[2.4, 1.6, e.L]} /><meshBasicMaterial color={cyan} toneMapped={false} /></mesh>)}
    </group>
  );
};

export const Titan: React.FC<{ position: Vec3; rotation?: Vec3; f: number; lampu?: number; mesin?: number }> = ({ position, rotation = [0, 0, 0], f, lampu = 1, mesin = 1 }) => {
  const R = useMemo(() => {
    const tex = panelTex("#5a626c", "rgba(20,24,30,0.6)", 21);
    tex.repeat.set(10, 6);
    const pts = TITAN_PTS;
    const lamp: Vec3[] = [];
    for (let i = 0; i < 70; i++) { const u = rnd(i) * 2 - 1; const x = u * 350; const z = 70 + Math.abs(u) * -30 + (rnd(i + 3) - 0.5) * 30 - (1 - Math.abs(u)) * 120 * rnd(i + 9); lamp.push([x, -14, z]); }
    return {
      badan: pelatGeo(pts, 26, 9),
      punggung: badanGeo(330, 34, 0.45),
      mat: new THREE.MeshStandardMaterial({ color: "#ffffff", map: tex, metalness: 0.55, roughness: 0.45 }),
      gelap: new THREE.MeshStandardMaterial({ color: "#23272d", metalness: 0.5, roughness: 0.6 }),
      lamp,
    };
  }, []);
  return (
    <group position={position} rotation={rotation as unknown as THREE.Euler}>
      <mesh geometry={R.badan} material={R.mat} castShadow receiveShadow />
      <mesh geometry={R.punggung} material={R.mat} position={[0, 12, -20]} castShadow />
      {/* jendela anjungan */}
      <mesh position={[0, 22, -175]} rotation={[-0.35, 0, 0]}><boxGeometry args={[46, 4, 12]} /><meshBasicMaterial color={new THREE.Color("#ffd8a0").multiplyScalar(0.3 + lampu * 1.4)} toneMapped={false} /></mesh>
      {/* deretan mesin di tepi belakang */}
      {[-300, -220, -140, -70, 70, 140, 220, 300].map((x, i) => (
        <group key={x} position={[x, -4, 120 - Math.abs(x) * 0.05]}>
          <mesh material={R.gelap} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[12, 13, 40, 18, 1, true]} /></mesh>
          <mesh position={[0, 0, 20.5]}><circleGeometry args={[11, 18]} /><meshBasicMaterial color={new THREE.Color("#ffa060").multiplyScalar(0.3 + mesin * 2)} toneMapped={false} /></mesh>
          <Glow position={[0, 0, 26]} size={40 + 10 * Math.sin(f * 0.2 + i)} color="#ff9a50" opacity={mesin * 0.8} />
        </group>
      ))}
      <TitanBawah pts={TITAN_PTS} f={f} lampu={lampu} />
      {/* lampu perut & lampu alarm merah */}
      {R.lamp.map((p, i) => <Glow key={i} position={p} size={6} color={i % 5 ? "#e8f0ff" : "#ff3030"} opacity={lampu * (i % 5 ? 0.7 : 0.4 + 0.6 * Math.max(0, Math.sin(f * 0.25 + i)))} />)}
      {[-380, 380].map((x) => <Glow key={x} position={[x, 0, 85]} size={22} color="#ff2a2a" opacity={lampu * (0.3 + 0.7 * Math.max(0, Math.sin(f * 0.2)))} />)}
    </group>
  );
};

/* ---------------------------------------------------------------- ledakan (bola api → asap) */
export const Ledakan: React.FC<{ at: Vec3; f: number; t0: number; besar?: number; seed?: number }> = ({ at, f, t0, besar = 6, seed = 1 }) => {
  const u = (f - t0) / 40;
  const mats = useMemo(() => ({
    api: new THREE.MeshBasicMaterial({ color: "#ffb050", transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    asap: new THREE.MeshStandardMaterial({ color: "#2e2a2a", roughness: 1, transparent: true, depthWrite: false }),
  }), []);
  if (u < 0 || u > 1.6) return null;
  const r = besar * (0.3 + Math.pow(Math.min(1, u * 2.5), 0.5));
  mats.api.opacity = clamp01(1 - u * 1.6);
  mats.api.color.setRGB(3.2 - u * 1.5, 1.6 - u, 0.5);
  mats.asap.opacity = 0.75 * clamp01(u * 3) * clamp01((1.6 - u) / 0.8);
  return (
    <group position={at}>
      <mesh material={mats.api} scale={r}><icosahedronGeometry args={[1, 2]} /></mesh>
      {Array.from({ length: 7 }, (_, i) => {
        const a = rnd(seed * 10 + i) * Math.PI * 2, e = (rnd(seed * 10 + i + 50) - 0.3) * 1.4;
        const d = besar * (0.4 + u * 1.3) * (0.6 + rnd(seed + i * 7) * 0.6);
        return <mesh key={i} material={mats.asap} position={[Math.cos(a) * d, e * d * 0.6 + u * besar * 0.6, Math.sin(a) * d]} scale={besar * (0.35 + u * 0.7) * (0.7 + rnd(i + seed) * 0.6)}><icosahedronGeometry args={[1, 1]} /></mesh>;
      })}
      {u < 0.3 && <Glow size={besar * 7} color="#ffb060" opacity={1 - u / 0.3} />}
      {Array.from({ length: 10 }, (_, i) => {
        const a = rnd(seed + i * 13) * Math.PI * 2, b = rnd(seed + i * 17) * 2 - 1, d = besar * u * 3 * (0.6 + rnd(i) * 0.8);
        return <mesh key={`p${i}`} position={[Math.cos(a) * d, b * d - u * u * besar * 2, Math.sin(a) * d]} scale={0.25 * besar * (1 - u * 0.6)}><boxGeometry args={[1, 0.6, 0.8]} /><meshStandardMaterial color="#2a2a2e" /></mesh>;
      })}
    </group>
  );
};

/** peluru jejak: garis terang dari `dari` sepanjang `arah` */
export const Jejak: React.FC<{ dari: Vec3; arah: Vec3; f: number; t0: number; warna?: string; n?: number; laju?: number }> = ({ dari, arah, f, t0, warna = "#ffd070", n = 6, laju = 18 }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(3), toneMapped: false }), [warna]);
  const d = new THREE.Vector3(...arah).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const age = f - t0 - i * 3;
    if (age < 0 || age > 14) continue;
    const s = age * laju;
    out.push(<mesh key={i} material={mat} quaternion={q} position={[dari[0] + d.x * s, dari[1] + d.y * s, dari[2] + d.z * s]}><cylinderGeometry args={[0.09, 0.09, 6, 5]} /></mesh>);
  }
  return <>{out}</>;
};

/** ratusan siluet pesawat jauh (instanced) dalam formasi V berkelompok 12, bergerak ke arah `arah` */
export const ArmadaJauh: React.FC<{ pusat: Vec3; ukuran: Vec3; n: number; f: number; arah: Vec3; laju: number; warna?: string; seed?: number; kedip?: string; skala?: number }> = ({ pusat, ukuran, n, f, arah, laju, warna = "#2c3038", seed = 1, kedip = "#ff4040", skala = 1 }) => {
  const { im, lampu } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    // siluet jet: badan + sayap delta + ekor (×1.8)
    const v = [0, 0, -7, 0.7, 0, 5, -0.7, 0, 5, 0, 0, -2, 6, 0, 3, -6, 0, 3, 0, 0, 4, 0, 2.4, 6.5, 0, 0, 6.5].map((x) => x * 1.8);
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    geo.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: warna, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, m, n);
    const lampu = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 6, 4), new THREE.MeshBasicMaterial({ color: kedip }), n);
    im.frustumCulled = false; lampu.frustumCulled = false;
    return { im, lampu };
  }, [n, warna, kedip]);
  const yaw = Math.atan2(-arah[0], -arah[2]);
  const o = new THREE.Object3D();
  const G = 12;
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / G), j = i % G;
    const sisi = j === 0 ? 0 : j % 2 ? 1 : -1, pangkat = Math.ceil(j / 2);
    const gx = pusat[0] + (rnd(seed + g) - 0.5) * ukuran[0];
    const gy = pusat[1] + (rnd(seed + g + 1000) - 0.5) * ukuran[1];
    const gz = pusat[2] + (rnd(seed + g + 2000) - 0.5) * ukuran[2];
    const x = gx + sisi * pangkat * 22 * skala + arah[0] * laju * f;
    const y = gy - pangkat * 2 + Math.sin(f * 0.03 + i) * 1.2;
    const z = gz + pangkat * 20 * skala + arah[2] * laju * f;
    o.position.set(x, y, z); o.rotation.set(0, yaw, Math.sin(i) * 0.08); o.scale.setScalar(skala);
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    o.position.set(x, y - 0.6, z + 6); o.scale.setScalar((0.4 + 0.6 * Math.max(0, Math.sin(f * 0.3 + i))) * skala); o.updateMatrix(); lampu.setMatrixAt(i, o.matrix);
  }
  im.instanceMatrix.needsUpdate = true; lampu.instanceMatrix.needsUpdate = true;
  return <><primitive object={im} /><primitive object={lampu} /></>;
};
