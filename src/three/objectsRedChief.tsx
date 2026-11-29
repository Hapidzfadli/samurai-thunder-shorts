/** Benda 3D terpisah untuk "Tebusan Kepala Suku Merah": dipegang lewat InHand (beanHandWorld), bisa berpindah tangan.
 *  Titik (0,0,0) tiap benda = bagian yang digenggam. */
import React, { useMemo } from "react";
import * as THREE from "three";

type Vec3 = [number, number, number];
const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const INK = new THREE.MeshBasicMaterial({ color: "#241726", side: THREE.BackSide });
const Inked: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; pos?: Vec3; rot?: Vec3; s?: number | Vec3; ink?: number }> = ({ geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], s = 1, ink = 0.08 }) => (
  <group position={pos} rotation={rot} scale={s}>
    <mesh geometry={geo} material={mat} castShadow />
    <mesh geometry={geo} material={INK} scale={1 + ink} />
  </group>
);

/** Ketapel kayu bercabang + karet; pull 0..1 = karet ditarik ke belakang (-Z) */
export const Slingshot: React.FC<{ s?: number; pull?: number; stone?: boolean }> = ({ s = 1, pull = 0, stone = true }) => {
  const g = useMemo(() => ({ stick: new THREE.CylinderGeometry(0.014, 0.016, 0.14, 8), fork: new THREE.CylinderGeometry(0.011, 0.013, 0.09, 8), stone: new THREE.IcosahedronGeometry(0.022, 0) }), []);
  const m = useMemo(() => ({ wood: std("#8a5a32", { roughness: 0.9 }), band: std("#c8402a"), rock: std("#8a8478", { roughness: 1 }) }), []);
  const pz = -0.02 - pull * 0.16;
  const band = (x: number) => {
    const a = new THREE.Vector3(x, 0.15, 0);
    const b = new THREE.Vector3(0, 0.12, pz);
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    return <mesh key={x} position={mid} quaternion={q} material={m.band}><cylinderGeometry args={[0.005, 0.005, len, 6]} /></mesh>;
  };
  return (
    <group scale={s}>
      <Inked geo={g.stick} mat={m.wood} pos={[0, 0.0, 0]} />
      <Inked geo={g.fork} mat={m.wood} pos={[-0.028, 0.1, 0]} rot={[0, 0, 0.5]} />
      <Inked geo={g.fork} mat={m.wood} pos={[0.028, 0.1, 0]} rot={[0, 0, -0.5]} />
      {band(-0.05)}
      {band(0.05)}
      {stone && <Inked geo={g.stone} mat={m.rock} pos={[0, 0.12, pz]} />}
    </group>
  );
};

/** Batu kerikil / pecahan bata (brick = true) */
export const Stone: React.FC<{ s?: number; brick?: boolean }> = ({ s = 1, brick = false }) => {
  const g = useMemo(() => (brick ? new THREE.BoxGeometry(0.09, 0.05, 0.06) : new THREE.IcosahedronGeometry(0.04, 0)), [brick]);
  const m = useMemo(() => std(brick ? "#a8503c" : "#8a8478", { roughness: 1 }), [brick]);
  return <Inked geo={g} mat={m} s={s} rot={[0.3, 0.5, 0.2]} />;
};

/** Permen tongkat bergaris merah-putih (pegangan di bawah) */
export const Candy: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ stick: new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10), hook: new THREE.TorusGeometry(0.035, 0.012, 8, 16, Math.PI), ring: new THREE.CylinderGeometry(0.0135, 0.0135, 0.014, 10) }), []);
  const m = useMemo(() => ({ white: std("#f6f2ea"), red: std("#d02a2a") }), []);
  return (
    <group scale={s}>
      <Inked geo={g.stick} mat={m.white} pos={[0, 0.07, 0]} />
      <Inked geo={g.hook} mat={m.white} pos={[-0.035, 0.16, 0]} />
      {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={g.ring} material={m.red} position={[0, 0.0 + i * 0.028, 0]} rotation={[0.3, 0, 0]} />)}
    </group>
  );
};

/** Koran terlipat dua (open = 1 terbuka lebar) */
export const Newspaper: React.FC<{ s?: number; open?: number }> = ({ s = 1, open = 0 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 320;
    const x = c.getContext("2d")!;
    x.fillStyle = "#efe6cf";
    x.fillRect(0, 0, 256, 320);
    x.fillStyle = "#2a2420";
    x.font = "bold 30px serif";
    x.fillText("SUMMIT GAZETTE", 6, 36);
    x.fillRect(6, 44, 244, 3);
    x.font = "bold 18px serif";
    x.fillText("DORSET: RICHEST MAN", 10, 74);
    for (let i = 0; i < 18; i++) x.fillRect(10 + (i % 2) * 124, 90 + Math.floor(i / 2) * 24, 110, 5);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const g = useMemo(() => new THREE.BoxGeometry(0.2, 0.26, 0.004), []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), [tex]);
  const a = (1 - open) * 1.2;
  return (
    <group scale={s}>
      <group rotation={[0, -a / 2, 0]}><Inked geo={g} mat={m} pos={[-0.1, 0.08, 0]} ink={0.03} /></group>
      <group rotation={[0, a / 2, 0]}><Inked geo={g} mat={m} pos={[0.1, 0.08, 0]} ink={0.03} /></group>
    </group>
  );
};

/** Kentang rebus panas + uap (frame untuk animasi uap) */
export const HotPotato: React.FC<{ s?: number; frame?: number; steam?: boolean }> = ({ s = 1, frame = 0, steam = true }) => {
  const g = useMemo(() => ({ pot: new THREE.SphereGeometry(0.045, 12, 10), puff: new THREE.SphereGeometry(0.02, 8, 6) }), []);
  const m = useMemo(() => ({ skin: std("#b8905a", { roughness: 0.9 }), steam: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5, depthWrite: false }) }), []);
  return (
    <group scale={s}>
      <Inked geo={g.pot} mat={m.skin} s={[1.35, 1, 1]} />
      {steam && [0, 1, 2].map((i) => {
        const t = ((frame / 30 + i / 3) % 1);
        return <mesh key={i} geometry={g.puff} material={m.steam} position={[Math.sin(t * 6 + i) * 0.02, 0.05 + t * 0.14, 0]} scale={0.6 + t * 1.4} />;
      })}
    </group>
  );
};

/** Pisau dapur mainan (kayu dicat perak) */
export const ToyKnife: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ grip: new THREE.BoxGeometry(0.025, 0.08, 0.02), blade: new THREE.BoxGeometry(0.035, 0.13, 0.006) }), []);
  const m = useMemo(() => ({ wood: std("#6a4428"), blade: std("#c8ccd2", { metalness: 0.5, roughness: 0.4 }) }), []);
  return (
    <group scale={s}>
      <Inked geo={g.grip} mat={m.wood} />
      <Inked geo={g.blade} mat={m.blade} pos={[0, 0.105, 0]} />
    </group>
  );
};

/** Bulu (hiasan kepala "suku" / pena bulu): quill = ujung pena hitam */
export const Feather: React.FC<{ s?: number; color?: string; quill?: boolean }> = ({ s = 1, color = "#d84a2a", quill = false }) => {
  const g = useMemo(() => ({ vane: new THREE.SphereGeometry(0.03, 10, 8), shaft: new THREE.CylinderGeometry(0.003, 0.003, 0.22, 6), nib: new THREE.ConeGeometry(0.006, 0.03, 6) }), []);
  const m = useMemo(() => ({ v: std(color, { roughness: 0.9 }), shaft: std("#f4ecd8"), nib: std("#1c1c22") }), [color]);
  return (
    <group scale={s}>
      <Inked geo={g.shaft} mat={m.shaft} pos={[0, 0.06, 0]} ink={0.3} />
      <Inked geo={g.vane} mat={m.v} pos={[0, 0.11, 0]} s={[0.55, 2.6, 0.15]} />
      {quill && <mesh geometry={g.nib} material={m.nib} position={[0, -0.06, 0]} rotation={[Math.PI, 0, 0]} />}
    </group>
  );
};

/** Surat / kertas tebusan (lines: teks di kertas, mis. ["$2.000"]) */
export const Letter: React.FC<{ s?: number; lines?: string[]; envelope?: boolean }> = ({ s = 1, lines = ["Kepada Tn. Dorset,", "Tebusan: $2.000"], envelope = false }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 320;
    const x = c.getContext("2d")!;
    x.fillStyle = envelope ? "#d8c08a" : "#f4ecd8";
    x.fillRect(0, 0, 256, 320);
    x.fillStyle = "#2a2a6a";
    x.font = "italic bold 26px serif";
    if (envelope) {
      x.strokeStyle = "#8a6a3a";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(128, 150);
      x.lineTo(256, 0);
      x.stroke();
      x.fillStyle = "#a8282a";
      x.beginPath();
      x.arc(128, 150, 22, 0, Math.PI * 2);
      x.fill();
    } else lines.forEach((l, i) => x.fillText(l, 14, 50 + i * 44));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [lines.join("|"), envelope]);
  const g = useMemo(() => new THREE.BoxGeometry(0.16, 0.2, 0.003), []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), [tex]);
  return <Inked geo={g} mat={m} s={s} pos={[0, 0.08, 0]} ink={0.03} />;
};

/** Amplop tebal berisi uang */
export const MoneyEnvelope: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ env: new THREE.BoxGeometry(0.18, 0.11, 0.035), note: new THREE.BoxGeometry(0.15, 0.02, 0.025) }), []);
  const m = useMemo(() => ({ env: std("#d8c08a", { roughness: 0.9 }), note: std("#7aa06a", { roughness: 0.9 }) }), []);
  return (
    <group scale={s}>
      <Inked geo={g.env} mat={m.env} pos={[0, 0.04, 0]} />
      <mesh geometry={g.note} material={m.note} position={[0.02, 0.1, 0]} rotation={[0, 0, 0.1]} />
    </group>
  );
};

/** Kapak (pegangan di bawah) */
export const Axe: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ handle: new THREE.CylinderGeometry(0.016, 0.018, 0.5, 8), head: new THREE.BoxGeometry(0.12, 0.07, 0.025) }), []);
  const m = useMemo(() => ({ wood: std("#8a5a32"), steel: std("#9aa0a8", { metalness: 0.7, roughness: 0.35 }) }), []);
  return (
    <group scale={s}>
      <Inked geo={g.handle} mat={m.wood} pos={[0, 0.2, 0]} />
      <Inked geo={g.head} mat={m.steel} pos={[0.05, 0.42, 0]} />
    </group>
  );
};

/** Ranting tombak mainan berhias bulu */
export const ToySpear: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const g = useMemo(() => ({ stick: new THREE.CylinderGeometry(0.012, 0.015, 0.9, 7), tip: new THREE.ConeGeometry(0.025, 0.08, 6) }), []);
  const m = useMemo(() => ({ wood: std("#7a5230"), tip: std("#8a8478") }), []);
  return (
    <group scale={s}>
      <Inked geo={g.stick} mat={m.wood} pos={[0, 0.25, 0]} />
      <Inked geo={g.tip} mat={m.tip} pos={[0, 0.74, 0]} />
      <group position={[0, 0.62, 0]} rotation={[0, 0, 0.5]}><Feather s={0.6} /></group>
    </group>
  );
};
