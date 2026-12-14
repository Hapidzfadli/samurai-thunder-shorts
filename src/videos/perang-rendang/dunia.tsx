/* ================================================================== */
/* Dunia "Perang Rendang": perbatasan berumput, dua kubu setara.       */
/* Benda dibuat prosedural ber-bevel + tekstur kanvas lukis.           */
/* Bendera: Merah Putih & Jalur Gemilang digambar sesuai proporsi resmi */
/* (Jalur Gemilang 1:2, 14 jalur merah-putih, kanton biru 8 jalur,     */
/* bulan sabit + bintang 14 sudut kuning).                              */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { canvasTex, blotch, rnd, smooth, clamp01, lerp } from "../uji-acuan/kit";

/* ---------------------------------------------------------------- bendera */
const gambarBendera = (c: CanvasRenderingContext2D, W: number, H: number, jenis: "id" | "my") => {
  if (jenis === "id") {
    c.fillStyle = "#ce1126"; c.fillRect(0, 0, W, H / 2);
    c.fillStyle = "#f6f4ef"; c.fillRect(0, H / 2, W, H / 2);
    return;
  }
  const sh = H / 14;
  for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? "#f6f4ef" : "#cc0001"; c.fillRect(0, i * sh, W, sh + 1); }
  const cw = W / 2, ch = sh * 8;
  c.fillStyle = "#010066"; c.fillRect(0, 0, cw, ch);
  // bulan sabit
  const cy = ch / 2, r = ch * 0.38, cx = cw * 0.38;
  c.fillStyle = "#ffcc00"; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#010066"; c.beginPath(); c.arc(cx + r * 0.27, cy, r * 0.86, 0, Math.PI * 2); c.fill();
  // bintang 14 sudut
  const sx = cw * 0.72, sr = ch * 0.3;
  c.fillStyle = "#ffcc00"; c.beginPath();
  for (let k = 0; k < 28; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 14, rr = k % 2 ? sr * 0.42 : sr; c.lineTo(sx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  c.closePath(); c.fill();
};

export const Bendera: React.FC<{ position: Vec3; jenis: "id" | "my"; f: number; tinggi?: number; lebar?: number; angin?: number }> = ({ position, jenis, f, tinggi = 5.2, lebar = 1.9, angin = 1 }) => {
  const H = jenis === "id" ? lebar * (2 / 3) : lebar / 2;
  const tex = useMemo(() => canvasTex(512, Math.round(512 * (H / lebar)), (c) => gambarBendera(c, 512, Math.round(512 * (H / lebar)), jenis)), [jenis, H, lebar]);
  const geo = useMemo(() => new THREE.PlaneGeometry(lebar, H, 24, 6).translate(lebar / 2, 0, 0), [lebar, H]);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  // kibaran deterministik per frame
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1], u = x / lebar;
    pos.setXYZ(i, x - u * u * 0.06, y - u * 0.06, Math.sin(f * 0.22 - x * 3.2 + y * 0.8) * 0.16 * u * angin + Math.sin(f * 0.37 - x * 5.1) * 0.05 * u * angin);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group position={position}>
      <mesh position={[0, tinggi / 2, 0]} castShadow><cylinderGeometry args={[0.045, 0.06, tinggi, 10]} /><meshStandardMaterial color="#d8d8d4" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, tinggi + 0.06, 0]}><sphereGeometry args={[0.09, 12, 8]} /><meshStandardMaterial color="#e8c050" metalness={0.7} roughness={0.3} /></mesh>
      <mesh position={[0.04, tinggi - H / 2 - 0.05, 0]} geometry={geo} castShadow>
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.32, 0.4, 0.24, 14]} /><meshStandardMaterial color="#bdb8ae" roughness={0.9} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- karung pasir */
const karungTex = () => canvasTex(256, 256, (c) => {
  c.fillStyle = "#b89a62"; c.fillRect(0, 0, 256, 256);
  c.globalAlpha = 0.25; c.strokeStyle = "#8a7444";
  for (let i = 0; i < 256; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); }
  c.globalAlpha = 1; blotch(c, 40, ["#b89c66", "#d8c08a", "#a88e5a"], 8, 30, 4, 0.3);
});
/** dinding karung pasir sepanjang z di x tetap; `bangun` 0..1 = karung bagian ujung (z > zBangun) jatuh satu per satu */
export const DindingKarung: React.FC<{ x: number; z0: number; z1: number; baris?: number; seed?: number; bangun?: number; zBangun?: number; warna?: string }> = ({ x, z0, z1, baris = 3, seed = 1, bangun = 1, zBangun = 99, warna = "#ffffff" }) => {
  const tex = useMemo(karungTex, []);
  const bags = useMemo(() => {
    const out: { p: Vec3; r: number; s: Vec3; late: number }[] = [];
    const L = 0.62;
    for (let b = 0; b < baris; b++) {
      const off = b % 2 ? L / 2 : 0;
      for (let z = z0 + off; z < z1 - 0.2; z += L) {
        const k = out.length;
        out.push({ p: [x + (rnd(k + seed) - 0.5) * 0.05, 0.15 + b * 0.29, z + L / 2], r: (rnd(k * 3 + seed) - 0.5) * 0.12, s: [0.2, 0.13, 0.31], late: z + L / 2 > zBangun ? 1 : 0 });
      }
    }
    // urutan jatuh untuk bagian yang sedang dibangun
    const late = out.filter((o) => o.late);
    late.forEach((o, i) => { o.late = (i + 1) / (late.length + 1); });
    return out;
  }, [x, z0, z1, baris, seed, zBangun]);
  return (
    <group>
      {bags.map((o, i) => {
        if (o.late > 0 && bangun < o.late) return null;
        const drop = o.late > 0 ? Math.max(0, 1 - (bangun - o.late) * 8) : 0;
        return (
          <mesh key={i} position={[o.p[0], o.p[1] + drop * 1.2, o.p[2]]} rotation={[0, o.r, 0]} scale={o.s} castShadow receiveShadow>
            <boxGeometry args={[1.9, 1.8, 1.9]} />
            <meshStandardMaterial map={tex} color={warna} roughness={0.95} />
          </mesh>
        );
      })}
    </group>
  );
};
/** satu karung di tangan (dibawa Raka) */
export const Karung: React.FC = () => {
  const tex = useMemo(karungTex, []);
  return <mesh scale={[0.3, 0.17, 0.22]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial map={tex} roughness={0.95} /></mesh>;
};

/* ---------------------------------------------------------------- patok batas negara */
export const Patok: React.FC<{ position: Vec3 }> = ({ position }) => {
  const tex = useMemo(() => canvasTex(128, 256, (c) => {
    c.fillStyle = "#eeeae2"; c.fillRect(0, 0, 128, 256); blotch(c, 30, ["#d8d2c6", "#f6f2ea"], 4, 16, 2, 0.4);
    c.fillStyle = "#c0392b"; c.fillRect(0, 0, 128, 40);
    c.fillStyle = "#2a2a30"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.fillText("BATAS", 64, 120); c.fillText("NEGARA", 64, 156);
  }), []);
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.32, 0.9, 0.32]} /><meshStandardMaterial map={tex} roughness={0.85} /></mesh>
      <mesh position={[0, 0.94, 0]} castShadow><coneGeometry args={[0.24, 0.16, 4]} /><meshStandardMaterial color="#c0392b" roughness={0.7} /></mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- tungku + kuali rendang */
export const KualiRendang: React.FC<{ position: Vec3; f: number; malam: number; panas?: number }> = ({ position, f, malam, panas = 0 }) => {
  const kerak = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ p: [(rnd(i) - 0.5) * 0.42, 0.42 + rnd(i * 3) * 0.04, (rnd(i * 7) - 0.5) * 0.42] as Vec3, s: 0.05 + rnd(i * 5) * 0.035 })), []);
  const nyala = 0.8 + 0.2 * Math.sin(f * 0.9) + 0.1 * Math.sin(f * 2.3) + panas * 0.6;
  return (
    <group position={position}>
      {/* tiga batu tungku */}
      {[0, 2.1, 4.2].map((a, i) => <mesh key={i} position={[Math.cos(a) * 0.3, 0.13, Math.sin(a) * 0.3]} castShadow><dodecahedronGeometry args={[0.15, 0]} /><meshStandardMaterial color="#5a5450" roughness={0.95} /></mesh>)}
      {/* kayu bakar + api */}
      {[0.4, -0.5, 1.6].map((a, i) => <mesh key={`k${i}`} position={[0, 0.07, 0]} rotation={[0, a, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.04, 0.6, 6]} /><meshStandardMaterial color="#4a3020" roughness={1} /></mesh>)}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={`a${i}`} position={[(rnd(i) - 0.5) * 0.14, 0.18, (rnd(i + 4) - 0.5) * 0.14]} scale={[1, nyala * (0.8 + 0.3 * Math.sin(f * 0.7 + i)), 1]}>
          <coneGeometry args={[0.07, 0.28, 8]} />
          <meshBasicMaterial color={i % 2 ? "#ffb020" : "#ff6a1a"} transparent opacity={0.85} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[0, 0.5, 0.1]} color="#ff9a40" intensity={(2 + malam * 10) * nyala} distance={6} decay={2} />
      {/* kuali hitam + gagang */}
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI, 0, 0]} castShadow><sphereGeometry args={[0.34, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.6]} /><meshStandardMaterial color="#1e1c1c" metalness={0.05} roughness={0.7} side={THREE.DoubleSide} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.36, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.05, 0.012, 6, 12, Math.PI]} /><meshStandardMaterial color="#1e1c1c" /></mesh>)}
      {/* kuah rendang + daging */}
      <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.29, 24]} /><meshStandardMaterial color="#5a2a14" roughness={0.35} /></mesh>
      {kerak.map((k, i) => <mesh key={`d${i}`} position={k.p} scale={k.s} castShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={i % 3 ? "#4a2210" : "#6a3418"} roughness={0.55} /></mesh>)}
    </group>
  );
};

/** bau rendang: pita asap hangat yang melayang ke dua kubu (gambar lucu "aroma") */
export const BauRendang: React.FC<{ dari: Vec3; f: number; t0: number; arah: -1 | 1; kuat?: number }> = ({ dari, f, t0, arah, kuat = 1 }) => {
  const tex = useMemo(() => canvasTex(256, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, "rgba(255,220,160,0)"); g.addColorStop(0.3, "rgba(255,214,150,0.95)"); g.addColorStop(1, "rgba(255,200,130,0)");
    c.strokeStyle = g; c.lineWidth = 10; c.lineCap = "round"; c.beginPath();
    for (let x = 10; x <= 246; x += 4) c.lineTo(x, 32 + Math.sin(x * 0.06) * 16);
    c.stroke();
  }), []);
  const t = f - t0;
  if (t < 0) return null;
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => {
        const u = ((t * 0.012 + i * 0.2) % 1);
        const a = clamp01(Math.min(u * 5, (1 - u) * 3)) * kuat * clamp01(t / 20);
        return (
          <sprite key={i} position={[dari[0] + arah * u * 5.5, dari[1] + 0.4 + u * 1.6 + Math.sin(f * 0.08 + i) * 0.15, dari[2] + Math.sin(i * 2.1) * 0.6]} scale={[1.3, 0.34, 1]}>
            <spriteMaterial map={tex} transparent opacity={a} depthWrite={false} rotation={arah * 0.1} />
          </sprite>
        );
      })}
    </group>
  );
};

/** uap putih dari kuali */
export const Uap: React.FC<{ at: Vec3; f: number; n?: number; kecil?: boolean }> = ({ at, f, n = 5, kecil = false }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const u = ((f * 0.02 + i / n) % 1);
      return (
        <mesh key={i} position={[at[0] + Math.sin(f * 0.05 + i) * 0.12, at[1] + u * 1.1, at[2]]} scale={(0.1 + u * 0.22) * (kecil ? 0.45 : 1)}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#f4f0ea" transparent opacity={(1 - u) * 0.35} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/* ---------------------------------------------------------------- meja makan panjang + hidangan */
export const PiringRendang: React.FC<{ position: Vec3; seed?: number }> = ({ position, seed = 0 }) => (
  <group position={position}>
    <mesh position={[0, 0.012, 0]} receiveShadow><cylinderGeometry args={[0.15, 0.12, 0.024, 20]} /><meshStandardMaterial color="#f6f4ef" roughness={0.3} /></mesh>
    <mesh position={[-0.04, 0.03, 0]} scale={[0.08, 0.05, 0.08]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#fbfaf4" roughness={0.8} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[0.06 + (rnd(i + seed) - 0.5) * 0.05, 0.04, (i - 1) * 0.045]} scale={0.032}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#4a2210" roughness={0.5} /></mesh>)}
  </group>
);
export const GelasTehTarik: React.FC<{ position: Vec3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.04, 0.034, 0.14, 14]} /><meshPhysicalMaterial color="#c8865a" roughness={0.25} transmission={0} /></mesh>
    <mesh position={[0, 0.145, 0]}><cylinderGeometry args={[0.04, 0.04, 0.02, 14]} /><meshStandardMaterial color="#f4e4c8" roughness={0.9} /></mesh>
  </group>
);
export const MejaPanjang: React.FC<{ position: Vec3; w: number; f: number; isi?: number }> = ({ position, w, f, isi = 1 }) => {
  const kain = useMemo(() => canvasTex(512, 128, (c) => {
    c.fillStyle = "#f4ecd8"; c.fillRect(0, 0, 512, 128);
    c.globalAlpha = 0.5; c.fillStyle = "#c0392b"; for (let x = 0; x < 512; x += 32) c.fillRect(x, 0, 16, 128); for (let y = 0; y < 128; y += 32) c.fillRect(0, y, 512, 16);
  }), []);
  const n = Math.floor(w / 0.6);
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.05, 0.9]} /><meshStandardMaterial map={kain} roughness={0.85} /></mesh>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.12), 0.29, sz * 0.36]} castShadow><boxGeometry args={[0.07, 0.58, 0.07]} /><meshStandardMaterial color="#7a5632" roughness={0.8} /></mesh>))}
      {/* bangku di belakang meja */}
      <mesh position={[0, 0.42, -0.72]} castShadow receiveShadow><boxGeometry args={[w, 0.05, 0.32]} /><meshStandardMaterial color="#8a6438" roughness={0.8} /></mesh>
      {[-1, 0, 1].map((k) => <mesh key={k} position={[k * (w / 2 - 0.2), 0.2, -0.72]}><boxGeometry args={[0.06, 0.4, 0.28]} /><meshStandardMaterial color="#6a4a28" /></mesh>)}
      {/* hidangan: piring rendang, gelas teh tarik, kuali besar di tengah */}
      {isi > 0 && Array.from({ length: n }, (_, i) => {
        const x = -w / 2 + 0.3 + i * 0.6;
        return (
          <group key={i}>
            <PiringRendang position={[x, 0.625, -0.15]} seed={i} />
            {isi > 0.5 && <GelasTehTarik position={[x + 0.2, 0.625, 0.1]} />}
          </group>
        );
      })}
      {isi > 0.5 && (
        <group position={[0, 0.86, 0.2]}>
          <mesh rotation={[Math.PI, 0, 0]}><sphereGeometry args={[0.26, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2.6]} /><meshStandardMaterial color="#1e1c1c" metalness={0.05} roughness={0.7} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.22, 20]} /><meshStandardMaterial color="#5a2a14" roughness={0.35} /></mesh>
          <Uap at={[0, 0, 0]} f={f} n={3} kecil />
        </group>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- lapangan penalti */
export const Gawang: React.FC<{ position: Vec3; f: number; goyang?: number }> = ({ position, f, goyang = 0 }) => {
  const jaring = useMemo(() => canvasTex(256, 128, (c) => {
    c.clearRect(0, 0, 256, 128); c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 2;
    for (let x = 0; x <= 256; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke(); }
    for (let y = 0; y <= 128; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
  }), []);
  const W = 5.2, H = 2.0, D = 1.1;
  const g = Math.sin(f * 0.8) * goyang * 0.12;
  const tiang = <meshStandardMaterial color="#f6f6f2" roughness={0.3} metalness={0.2} />;
  return (
    <group position={position}>
      {[-1, 1].map((s) => <mesh key={s} position={[s * W / 2, H / 2, 0]} castShadow><cylinderGeometry args={[0.06, 0.06, H, 12]} />{tiang}</mesh>)}
      <mesh position={[0, H, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.06, 0.06, W, 12]} />{tiang}</mesh>
      <mesh position={[0, H / 2, -D + g]}><planeGeometry args={[W, H]} /><meshStandardMaterial map={jaring} transparent side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {[-1, 1].map((s) => <mesh key={`s${s}`} position={[s * W / 2, H / 2, -D / 2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[D, H]} /><meshStandardMaterial map={jaring} transparent side={THREE.DoubleSide} depthWrite={false} /></mesh>)}
      <mesh position={[0, H, -D / 2]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[W, D]} /><meshStandardMaterial map={jaring} transparent side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>
  );
};
export const GarisLapangan: React.FC<{ gawangZ: number; titikZ: number }> = ({ gawangZ, titikZ }) => {
  const m = <meshBasicMaterial color="#f4f4ee" transparent opacity={0.85} />;
  const seg = (x0: number, z0: number, x1: number, z1: number, k: string) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    return <mesh key={k} position={[(x0 + x1) / 2, 0.025, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, -Math.atan2(z1 - z0, x1 - x0)]}><planeGeometry args={[L, 0.09]} />{m}</mesh>;
  };
  const bx = 8, bz = gawangZ + 9;
  return (
    <group>
      {seg(-14, gawangZ, 14, gawangZ, "g")}
      {seg(-bx, gawangZ, -bx, bz, "a")}{seg(bx, gawangZ, bx, bz, "b")}{seg(-bx, bz, bx, bz, "c")}
      <mesh position={[0, 0.026, titikZ]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.12, 16]} />{m}</mesh>
    </group>
  );
};
export const Bola: React.FC<{ position: Vec3; putar: number }> = ({ position, putar }) => {
  const tex = useMemo(() => canvasTex(256, 128, (c) => {
    c.fillStyle = "#f8f8f4"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#1e1e22";
    for (let i = 0; i < 12; i++) { const x = (i % 6) * 44 + (i >= 6 ? 22 : 0) + 10, y = i >= 6 ? 92 : 36; c.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); } c.fill(); }
  }), []);
  return <mesh position={position} rotation={[putar, putar * 0.3, 0]} castShadow><sphereGeometry args={[0.11, 18, 12]} /><meshStandardMaterial map={tex} roughness={0.5} /></mesh>;
};

const gambarSkor = (skor: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = "#14161c"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#f2c230"; c.lineWidth = 10; c.strokeRect(8, 8, W - 16, H - 16);
  c.fillStyle = "#f2c230"; c.font = "bold 44px Arial"; c.textAlign = "center"; c.fillText("ADU PENALTI • LANGSUNG", W / 2, 70);
  // mini bendera
  const bendera = (x: number, jenis: "id" | "my") => { c.save(); c.translate(x, 110); gambarBendera(c, 120, jenis === "id" ? 80 : 60, jenis); c.restore(); };
  bendera(70, "id"); bendera(W - 190, "my");
  c.fillStyle = "#ffffff"; c.font = "bold 64px Arial"; c.fillText("INA", 130, 250); c.fillText("MAS", W - 130, 250);
  c.fillStyle = "#ff5a3a"; c.font = "bold 150px Courier New"; c.fillText(`${skor} - ${skor}`, W / 2, H - 70);
};
export const PapanSkor: React.FC<{ position: Vec3; skor: number }> = ({ position, skor }) => {
  const W = 1024, H = 470;
  const tex = useMemo(() => canvasTex(W, H, (c) => gambarSkor(skor)(c, W, H)), [skor]);
  const w = 3.2, h = (w * H) / W;
  return (
    <group position={position}>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (w / 2 - 0.15), 0.9, -0.05]} castShadow><boxGeometry args={[0.12, 1.8, 0.12]} /><meshStandardMaterial color="#3a3a40" metalness={0.5} roughness={0.5} /></mesh>)}
      <mesh position={[0, 1.8 + h / 2, 0]} castShadow><boxGeometry args={[w + 0.12, h + 0.12, 0.14]} /><meshStandardMaterial color="#2a2a30" /></mesh>
      <mesh position={[0, 1.8 + h / 2, 0.075]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};
export const KameraTV: React.FC<{ position: Vec3; rotY?: number; f: number }> = ({ position, rotY = 0, f }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {[0, 2.1, 4.2].map((a, i) => <mesh key={i} position={[Math.cos(a) * 0.22, 0.62, Math.sin(a) * 0.22]} rotation={[Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]}><cylinderGeometry args={[0.02, 0.02, 1.3, 6]} /><meshStandardMaterial color="#2a2a30" /></mesh>)}
    <mesh position={[0, 1.38, 0]} castShadow><boxGeometry args={[0.26, 0.26, 0.5]} /><meshStandardMaterial color="#26262c" roughness={0.4} /></mesh>
    <mesh position={[0, 1.38, -0.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.1, 0.16, 16]} /><meshStandardMaterial color="#111" metalness={0.6} roughness={0.2} /></mesh>
    <mesh position={[0.1, 1.55, 0.18]}><sphereGeometry args={[0.03, 8, 6]} /><meshBasicMaterial color={Math.floor(f / 15) % 2 ? "#ff2a2a" : "#5a0a0a"} toneMapped={false} /></mesh>
  </group>
);

/* ---------------------------------------------------------------- pagar rebutan (hook) */
export const PagarRebutan: React.FC<{ z0: number; z1: number; f: number; goyang: number }> = ({ z0, z1, f, goyang }) => {
  const n = Math.round((z1 - z0) / 0.18);
  const tilt = Math.sin(f * 0.55) * 0.09 * goyang;
  return (
    <group rotation={[0, 0, tilt]}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[0, 0.6, z0 + i * 0.18]} castShadow><boxGeometry args={[0.04, 1.2, 0.1]} /><meshStandardMaterial color={i % 2 ? "#e8e4dc" : "#dcd6ca"} roughness={0.7} /></mesh>
      ))}
      {[0.3, 1.0].map((y) => <mesh key={y} position={[0, y, (z0 + z1) / 2]} castShadow><boxGeometry args={[0.06, 0.07, z1 - z0]} /><meshStandardMaterial color="#9a7a52" roughness={0.8} /></mesh>)}
    </group>
  );
};

/** asap konyol dari laras tank ("pof") */
export const AsapLaras: React.FC<{ at: Vec3; f: number; t0: number; arah: -1 | 1 }> = ({ at, f, t0, arah }) => {
  const t = f - t0;
  if (t < 0 || t > 50) return null;
  return (
    <group>
      {Array.from({ length: 7 }, (_, i) => {
        const u = clamp01((t - i * 1.5) / 40);
        if (u <= 0) return null;
        return (
          <mesh key={i} position={[at[0] + arah * (0.3 + u * (1.4 + i * 0.25)), at[1] + u * 0.6 + Math.sin(i * 2) * 0.15, at[2] + Math.cos(i * 2.4) * 0.3 * u]} scale={0.2 + smooth(u) * (0.45 + i * 0.05)}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={i % 2 ? "#e8e4dc" : "#cfcac0"} transparent opacity={(1 - u) * 0.85} roughness={1} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** konfeti merah-putih-kuning-biru (payoff) */
export const Konfeti: React.FC<{ f: number; t0: number; pusat: Vec3; n?: number }> = ({ f, t0, pusat, n = 120 }) => {
  const parts = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: (rnd(i) - 0.5) * 7, z: (rnd(i * 3) - 0.5) * 4, y0: 4 + rnd(i * 5) * 3, v: 0.03 + rnd(i * 7) * 0.025, c: ["#ce1126", "#f6f4ef", "#ffcc00", "#2a3a9a"][i % 4], r: rnd(i * 11) * 6 })), [n]);
  const t = f - t0;
  if (t < 0) return null;
  return (
    <group position={pusat}>
      {parts.map((p, i) => {
        const y = p.y0 - t * p.v;
        if (y < 0.02) return null;
        return <mesh key={i} position={[p.x + Math.sin(t * 0.1 + p.r) * 0.3, y, p.z]} rotation={[t * 0.2 + p.r, t * 0.13, p.r]}><planeGeometry args={[0.06, 0.1]} /><meshBasicMaterial color={p.c} side={THREE.DoubleSide} /></mesh>;
      })}
    </group>
  );
};

export { lerp };
