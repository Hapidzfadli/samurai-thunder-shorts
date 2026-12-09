/* ================================================================== */
/* Dunia kota Łódź (gaya acuan): jalan batu, rel meteran + 2 wesel     */
/* bercabang ke jalan samping, kabel atas + tiang, deretan gedung tua, */
/* halte, kios, lampu jalan, pohon, depo trem di ujung barat.          */
/* Sumbu: jalan utama sepanjang X; rel selatan z=-1 (ke barat),        */
/* rel utara z=+1 (ke timur). Satuan meter.                            */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Glb, canvasTex, rnd } from "../uji-acuan/kit";
import { Awan, Pohon, Rumput, Semak } from "../uji-acuan/alam";
import type { Vec3 } from "../../engine/types";

export const GAUGE = 1.0;
export const RS = -1; // rel selatan (ke barat)
export const RU = 1; // rel utara (ke timur)
export const R_WESEL = 20;
export const J1 = { x: 0, z: RS }; // wesel 1: rel selatan -> belok ke selatan (jalan samping x=-20)
export const J2 = { x: -45, z: RU }; // wesel 2: rel utara -> belok ke utara (jalan samping x=-25)
export const K_LODZ = "models/kit/lodz/";
const X0 = -122, X1 = 95; // batas deretan gedung

/* ---------------------------------------------------------------- lintasan */
export type Pose = { x: number; y: number; z: number; yaw: number; roll: number; pitch: number };
const yawOf = (hx: number, hz: number) => Math.atan2(hx, hz);
/** titik & arah pada cabang wesel. side=-1: J1 (barat→selatan), side=+1: J2 (timur→utara) */
export function cabang(j: 1 | 2, d: number): { x: number; z: number; hx: number; hz: number } {
  const R = R_WESEL, arc = (Math.PI / 2) * R;
  if (j === 1) {
    if (d < 0) return { x: J1.x - d, z: RS, hx: -1, hz: 0 };
    if (d > arc) return { x: -R, z: RS - R - (d - arc), hx: 0, hz: -1 };
    const t = Math.PI / 2 + d / R;
    return { x: R * Math.cos(t), z: RS - R + R * Math.sin(t), hx: -Math.sin(t), hz: Math.cos(t) };
  }
  if (d < 0) return { x: J2.x + d, z: RU, hx: 1, hz: 0 };
  if (d > arc) return { x: J2.x + R, z: RU + R + (d - arc), hx: 0, hz: 1 };
  const t = -Math.PI / 2 + d / R;
  return { x: J2.x + R * Math.cos(t), z: RU + R + R * Math.sin(t), hx: -Math.sin(t), hz: Math.cos(t) };
}
export function lurus(track: number, x: number): Pose {
  return { x, y: 0, z: track, yaw: track === RS ? -Math.PI / 2 : Math.PI / 2, roll: 0, pitch: 0 };
}
/**
 * Trem melaju di cabang wesel lalu anjlok: d = jarak tempuh (m) sejak wesel; setelah dDerail trem lepas dari rel,
 * meluncur lurus (garis singgung), berputar, miring keluar tikungan, roda terbenam ke batu jalan, lalu berhenti.
 */
export function anjlok(j: 1 | 2, d: number, dDerail: number, slideMax = 6, yawKick = 0.3): Pose {
  if (d <= dDerail) {
    const p = cabang(j, d);
    return { x: p.x, y: 0, z: p.z, yaw: yawOf(p.hx, p.hz), roll: 0, pitch: 0 };
  }
  const p = cabang(j, dDerail);
  const s = Math.min(slideMax, (d - dDerail) * 0.85);
  const k = s / slideMax; // 0..1 progres luncur
  const out = j === 1 ? -1 : 1; // sisi luar tikungan
  const bounce = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.12;
  return {
    x: p.x + p.hx * s,
    z: p.z + p.hz * s,
    y: -0.12 * Math.min(1, k * 3) + bounce,
    yaw: yawOf(p.hx, p.hz) + out * yawKick * Math.sin(Math.min(1, k) * Math.PI * 0.5),
    roll: out * (0.17 * Math.min(1, k * 2.2) - 0.05 * Math.max(0, k - 0.6)),
    pitch: 0.03 * Math.sin(k * Math.PI * 2),
  };
}

/* ---------------------------------------------------------------- tekstur */
const texBatu = () => canvasTex(1024, 1024, (c) => {
  c.fillStyle = "#5e5348";
  c.fillRect(0, 0, 1024, 1024);
  const cols = ["#8f8273", "#9c8e7c", "#7e7264", "#a59683", "#887a6a", "#b09f88"];
  const S = 64; // batu 64px = ±19 cm pada pengulangan 3 m
  for (let row = 0; row < 1024 / S; row++) {
    const off = (row % 2) * S * 0.5;
    for (let col = -1; col < 1024 / S + 1; col++) {
      const x = col * S + off + (rnd(row * 41 + col) - 0.5) * 8, y = row * S + (rnd(row * 7 + col * 3) - 0.5) * 6;
      const w = S - 7 - rnd(row + col * 5) * 6, h = S - 8 - rnd(row * 3 + col) * 6;
      c.fillStyle = cols[(row * 7 + col * 3) % cols.length];
      c.beginPath();
      c.roundRect(x + 3, y + 3, w, h, 14);
      c.fill();
      c.fillStyle = "rgba(255,240,215,0.18)"; // sorot atas batu
      c.beginPath(); c.roundRect(x + 7, y + 6, w - 12, h * 0.35, 10); c.fill();
    }
  }
}, [1, 1]);
const texTrotoar = () => canvasTex(512, 512, (c) => {
  c.fillStyle = "#b9ad98";
  c.fillRect(0, 0, 512, 512);
  c.strokeStyle = "rgba(90,78,62,0.55)";
  c.lineWidth = 4;
  for (let i = 0; i <= 512; i += 128) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(512, i); c.stroke(); }
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${rnd(i) > 0.5 ? "70,60,48" : "230,220,200"},0.18)`; c.beginPath(); c.arc(rnd(i * 2) * 512, rnd(i * 3) * 512, 2 + rnd(i * 5) * 8, 0, 7); c.fill(); }
}, [1, 1]);

/* ---------------------------------------------------------------- jalan */
const Jalan: React.FC = () => {
  const batu = useMemo(() => { const t = texBatu(); t.repeat.set(140, 6); return t; }, []);
  const batuS = useMemo(() => { const t = texBatu(); t.repeat.set(6, 40); return t; }, []);
  const trot = useMemo(() => { const t = texTrotoar(); t.repeat.set(100, 2); return t; }, []);
  const trotS = useMemo(() => { const t = texTrotoar(); t.repeat.set(2, 40); return t; }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(X0 + X1) / 2 - 40, -0.01, 0]} receiveShadow>
        <planeGeometry args={[X1 - X0 + 80, 15.4]} />
        <meshStandardMaterial map={batu} roughness={0.85} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(X0 + X1) / 2 - 40, 0.12, s * 8.85]} receiveShadow>
            <planeGeometry args={[X1 - X0 + 80, 2.9]} />
            <meshStandardMaterial map={trot} roughness={0.9} />
          </mesh>
          <mesh position={[(X0 + X1) / 2 - 40, 0.06, s * 7.72]} receiveShadow castShadow>
            <boxGeometry args={[X1 - X0 + 80, 0.14, 0.18]} />
            <meshStandardMaterial color="#a59a88" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* jalan samping: J1 ke selatan (x=-20), J2 ke utara (x=-25) */}
      {([[-20, -1], [-25, 1]] as const).map(([x, s]) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.0, s * 60]} receiveShadow>
          <planeGeometry args={[14, 104]} />
          <meshStandardMaterial map={batuS} roughness={0.85} />
        </mesh>
      ))}
      {/* tanah & rumput di luar kota (latar jauh) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial color="#8c8a5a" roughness={1} />
      </mesh>
    </group>
  );
};

/* ---------------------------------------------------------------- rel */
const MAT_REL = new THREE.MeshStandardMaterial({ color: "#c9c3b8", metalness: 0.85, roughness: 0.28 });
const MAT_ALUR = new THREE.MeshStandardMaterial({ color: "#2a2520", roughness: 0.9 });
const railGeo = new THREE.BoxGeometry(1, 0.035, 0.075);
const grooveGeo = new THREE.BoxGeometry(1, 0.012, 0.16);
/** satu rel lurus/lengkung dari daftar titik (x,z) */
const RelGaris: React.FC<{ pts: [number, number][] }> = ({ pts }) => (
  <group>
    {pts.slice(1).map((p, i) => {
      const a = pts[i], dx = p[0] - a[0], dz = p[1] - a[1], L = Math.hypot(dx, dz);
      const ang = -Math.atan2(dz, dx);
      return (
        <group key={i} position={[(a[0] + p[0]) / 2, 0, (a[1] + p[1]) / 2]} rotation={[0, ang, 0]}>
          <mesh geometry={grooveGeo} material={MAT_ALUR} position={[0, 0.0, 0]} scale={[L + 0.02, 1, 1]} receiveShadow />
          <mesh geometry={railGeo} material={MAT_REL} position={[0, 0.012, 0]} scale={[L + 0.01, 1, 1]} receiveShadow />
        </group>
      );
    })}
  </group>
);
const offsetPts = (pts: { x: number; z: number; hx: number; hz: number }[], o: number): [number, number][] => pts.map((p) => [p.x + p.hz * o * -1, p.z + p.hx * o]);
export const Rel: React.FC<{ blade1: number; blade2: number }> = ({ blade1, blade2 }) => {
  const garis = useMemo(() => {
    const out: [number, number][][] = [];
    for (const z of [RS, RU]) for (const o of [-GAUGE / 2, GAUGE / 2]) out.push([[X0 - 60, z + o], [X1 + 60, z + o]]);
    for (const j of [1, 2] as const) {
      const pts = Array.from({ length: 64 }, (_, i) => cabang(j, (i / 63) * (Math.PI / 2) * R_WESEL + 0.001));
      const tail = Array.from({ length: 12 }, (_, i) => cabang(j, (Math.PI / 2) * R_WESEL + i * 5 + 0.01));
      for (const o of [-GAUGE / 2, GAUGE / 2]) out.push(offsetPts([...pts, ...tail], o));
    }
    return out;
  }, []);
  return (
    <group>
      {garis.map((g, i) => <RelGaris key={i} pts={g} />)}
      {/* lidah wesel: rel pendek yang bergeser saat "klik" (0 = lurus, 1 = belok) */}
      {([[1, blade1], [2, blade2]] as const).map(([j, b]) => {
        const p = j === 1 ? J1 : J2, dir = j === 1 ? -1 : 1, side = j === 1 ? -1 : 1;
        return (
          <group key={j} position={[p.x + dir * 2.2, 0.03, p.z + side * (GAUGE / 2 - 0.08 * (1 - b))]} rotation={[0, side * dir * (0.035 * b), 0]}>
            <mesh material={MAT_REL} castShadow><boxGeometry args={[4.4, 0.04, 0.08]} /></mesh>
          </group>
        );
      })}
      {/* kotak motor wesel di samping rel (target sinar remot) */}
      {[J1, J2].map((p, i) => (
        <mesh key={i} position={[p.x + (i ? 3.4 : -3.4), 0.25, p.z + (i ? 1.3 : -1.3)]} castShadow>
          <boxGeometry args={[0.6, 0.5, 0.45]} />
          <meshStandardMaterial color="#3e4a3a" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- kabel atas + tiang */
export const KabelAtas: React.FC = () => {
  const tiang = useMemo(() => { const a: number[] = []; for (let x = X0; x <= X1; x += 25) a.push(x); return a; }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2c2a28", metalness: 0.5, roughness: 0.5 }), []);
  const kawat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1c1a18" }), []);
  return (
    <group>
      {[RS, RU].map((z) => (
        <mesh key={z} position={[(X0 + X1) / 2 - 30, 5.75, z]} rotation={[0, 0, Math.PI / 2]} material={kawat}>
          <cylinderGeometry args={[0.012, 0.012, X1 - X0 + 120, 4]} />
        </mesh>
      ))}
      {tiang.map((x) => (
        <group key={x}>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[x, 3.6, s * 7.9]} material={mat} castShadow><cylinderGeometry args={[0.1, 0.14, 7.2, 12]} /></mesh>
              <mesh position={[x, 7.25, s * 7.9]} material={mat}><sphereGeometry args={[0.13, 10, 8]} /></mesh>
            </group>
          ))}
          <mesh position={[x, 5.95, 0]} rotation={[Math.PI / 2, 0, 0]} material={kawat}><cylinderGeometry args={[0.01, 0.01, 15.8, 4]} /></mesh>
        </group>
      ))}
      {/* kabel cabang mengikuti lengkung wesel */}
      {[1, 2].map((j) => Array.from({ length: 16 }, (_, i) => {
        const a = cabang(j as 1 | 2, i * 2.2), b = cabang(j as 1 | 2, i * 2.2 + 2.2);
        const L = Math.hypot(b.x - a.x, b.z - a.z);
        return (
          <mesh key={`${j}${i}`} position={[(a.x + b.x) / 2, 5.75, (a.z + b.z) / 2]} rotation={[0, -Math.atan2(b.z - a.z, b.x - a.x), Math.PI / 2]} material={kawat}>
            <cylinderGeometry args={[0.012, 0.012, L, 4]} />
          </mesh>
        );
      }))}
    </group>
  );
};

/* ---------------------------------------------------------------- deretan gedung, properti, pohon */
const GEDUNG: { nama: string; w: number }[] = [
  { nama: "gedung_a", w: 14 }, { nama: "gedung_b", w: 16.6 }, { nama: "gedung_c", w: 11.4 }, { nama: "gedung_d", w: 14 },
];
export function tataGedung() {
  const out: { nama: string; x: number; z: number; rot: number }[] = [];
  for (const side of [-1, 1]) {
    let x = X0, i = side > 0 ? 1 : 0;
    const gap = side < 0 ? [-28, -12] : [-33, -17];
    while (x < X1) {
      const g = GEDUNG[i % 4];
      if (x + g.w > gap[0] && x < gap[1]) { x = gap[1]; continue; }
      out.push({ nama: g.nama, x: x + g.w / 2, z: side * 15.3, rot: side > 0 ? Math.PI : 0 });
      x += g.w + 0.15;
      i += side > 0 ? 3 : 1;
    }
  }
  // gedung di jalan samping (menutup ujung pandang)
  out.push({ nama: "gedung_b", x: -20, z: -75, rot: 0 }, { nama: "gedung_d", x: -25, z: 75, rot: Math.PI });
  for (let k = 0; k < 4; k++) {
    out.push({ nama: GEDUNG[k % 4].nama, x: -36, z: -30 - k * 14.5, rot: Math.PI / 2 }, { nama: GEDUNG[(k + 2) % 4].nama, x: -4, z: -30 - k * 14.5, rot: -Math.PI / 2 });
    out.push({ nama: GEDUNG[(k + 1) % 4].nama, x: -41, z: 30 + k * 14.5, rot: Math.PI / 2 }, { nama: GEDUNG[(k + 3) % 4].nama, x: -9, z: 30 + k * 14.5, rot: -Math.PI / 2 });
  }
  return out;
}
const LampuJalan: React.FC<{ p: Vec3; nyala: number }> = ({ p, nyala }) => (
  <group position={p}>
    <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.06, 0.09, 4.4, 10]} /><meshStandardMaterial color="#2e3a34" metalness={0.4} roughness={0.5} /></mesh>
    <mesh position={[0, 4.55, 0]}><sphereGeometry args={[0.22, 14, 10]} /><meshStandardMaterial color="#fff2c8" emissive="#ffd890" emissiveIntensity={nyala * 2.2} roughness={0.3} /></mesh>
  </group>
);

export const Kota: React.FC<{ f: number; blade1: number; blade2: number; lampu: number }> = ({ f, blade1, blade2, lampu }) => {
  const gedung = useMemo(tataGedung, []);
  const pohon = useMemo(() => {
    const t: { x: number; z: number; h: number; type: "bulat" | "cemara"; seed: number }[] = [];
    for (let x = X0 + 6; x < X1; x += 11) for (const s of [-1, 1]) {
      if ((s < 0 && x > -30 && x < -10) || (s > 0 && x > -35 && x < -15)) continue;
      if (s < 0 && x > 1 && x < 18) continue; // ruang pandang si bocah di trotoar selatan
      t.push({ x: x + rnd(x) * 2, z: s * 9.2, h: 4.2 + rnd(x * 3 + s) * 1.6, type: "bulat", seed: Math.round(x * 3 + s * 7 + 100) });
    }
    for (let i = 0; i < 60; i++) t.push({ x: -200 + rnd(i) * 400, z: (i % 2 ? 1 : -1) * (95 + rnd(i * 3) * 60), h: 8 + rnd(i * 5) * 6, type: rnd(i * 9) > 0.6 ? "cemara" : "bulat", seed: 300 + i });
    return t;
  }, []);
  const semak = useMemo(() => Array.from({ length: 30 }, (_, i) => ({ x: X0 + rnd(i * 2.2) * (X1 - X0), z: (i % 2 ? 1 : -1) * (9.6 + rnd(i) * 0.3), s: 0.35 + rnd(i * 4) * 0.3 })).filter((s) => !(s.x > -35 && s.x < -10)), []);
  const rumput = useMemo(() => Array.from({ length: 260 }, (_, i) => ({ x: X0 + rnd(i * 1.7) * (X1 - X0), z: (rnd(i * 3.3) > 0.5 ? 1 : -1) * (9.0 + rnd(i * 5.1) * 0.6), s: 0.18 + rnd(i * 2.9) * 0.15 })).filter((s) => !(s.x > -35 && s.x < -10)), []);
  return (
    <group>
      <Awan f={f} />
      <Jalan />
      <Rel blade1={blade1} blade2={blade2} />
      <KabelAtas />
      {gedung.map((g, i) => <Glb key={i} path={K_LODZ + g.nama + ".glb"} position={[g.x, 0.12, g.z]} rotation={[0, g.rot, 0]} />)}
      <Glb path={K_LODZ + "halte.glb"} position={[14, 0.12, -8.9]} rotation={[0, Math.PI, 0]} />
      <Glb path={K_LODZ + "halte.glb"} position={[-60, 0.12, 8.9]} />
      <Glb path={K_LODZ + "kios.glb"} position={[-6, 0.12, 9.0]} rotation={[0, Math.PI, 0]} />
      <Glb path={K_LODZ + "kios.glb"} position={[30, 0.12, -9.0]} />
      {Array.from({ length: 10 }, (_, i) => X0 + 10 + i * 22).flatMap((x) => [-1, 1].map((s) => <LampuJalan key={`${x}${s}`} p={[x + 5, 0.12, s * 7.5]} nyala={lampu} />))}
      <Pohon trees={pohon} />
      <Semak spots={semak} />
      <Rumput f={f} spots={rumput} />
      <Depo />
    </group>
  );
};

/* ---------------------------------------------------------------- depo trem (ujung barat) */
export const DEPO_X = -150;
export const Depo: React.FC = () => {
  const dinding = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a8644a", roughness: 0.9 }), []);
  const atap = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a5f62", roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }), []);
  const L = 44, W = 18, H = 7;
  return (
    <group position={[DEPO_X, 0, 0]}>
      {/* dinding belakang & samping */}
      <mesh material={dinding} position={[-L / 2, H / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.6, H, W]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={dinding} position={[0, H / 2, s * W / 2]} castShadow receiveShadow><boxGeometry args={[L, H, 0.6]} /></mesh>)}
      {/* muka depan dengan 3 pintu besar (jalur z = -4, 0, 4) */}
      {[-7.5, -2, 2, 7.5].map((z, i) => <mesh key={i} material={dinding} position={[L / 2, H / 2, z]} castShadow><boxGeometry args={[0.6, H, i === 0 || i === 3 ? 3 : 1]} /></mesh>)}
      <mesh material={dinding} position={[L / 2, H - 0.8, 0]} castShadow><boxGeometry args={[0.6, 1.6, W]} /></mesh>
      {/* atap lengkung */}
      <mesh material={atap} position={[0, H, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.45, 1, 1]} castShadow receiveShadow>
        <cylinderGeometry args={[W / 2 + 0.4, W / 2 + 0.4, L + 1, 28, 1, true, 0, Math.PI]} />
      </mesh>
      {/* lantai dalam + rel depo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow><planeGeometry args={[L, W]} /><meshStandardMaterial color="#6a645a" roughness={0.9} /></mesh>
      {[-4, 0, 4].map((z) => [-GAUGE / 2, GAUGE / 2].map((o) => (
        <mesh key={`${z}${o}`} material={MAT_REL} position={[8, 0.04, z + o]}><boxGeometry args={[L + 30, 0.035, 0.075]} /></mesh>
      )))}
      {/* lampu gantung hangat */}
      {[-14, 0, 14].map((x) => (
        <group key={x} position={[x, H - 0.6, 0]}>
          <mesh><coneGeometry args={[0.4, 0.3, 16, 1, true]} /><meshStandardMaterial color="#2a2a2a" side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, -0.12, 0]}><sphereGeometry args={[0.12, 10, 8]} /><meshStandardMaterial color="#fff0c0" emissive="#ffcf80" emissiveIntensity={3} /></mesh>
          <pointLight color="#ffc77a" intensity={18} distance={16} decay={1.6} />
        </group>
      ))}
      {/* trem diparkir di dalam depo */}
      {[-4, 0, 4].map((z, i) => <Glb key={z} path={K_LODZ + "trem.glb"} position={[-6 + i * 3, 0.04, z]} rotation={[0, -Math.PI / 2, 0]} />)}
    </group>
  );
};
