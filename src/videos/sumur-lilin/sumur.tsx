/* ================================================================== */
/* Sumur kampung "Sumur Lilin": bibir batu + kerekan kayu + tali,      */
/* lubang 9 m bertanda meter, air di dasar, kodok, papan penutup +     */
/* tulisan kapur, lilin ber-api (menyala → miring → mengecil → padam + */
/* asap), lapisan CO₂ ("air tak terlihat"), dan mode POTONGAN          */
/* melintang (cutaway) agar isi sumur terlihat dari samping.           */
/* Koordinat lokal: pusat sumur (0,0,0), tanah y=0, garis potong z=0,  */
/* sisi potong menghadap −z (kamera potongan ada di z<0).              */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { canvasTex, fontFamily, rnd } from "../uji-acuan/kit";

export const R_DALAM = 0.68;
export const R_LUAR = 0.86;
export const TINGGI_BIBIR = 0.78;
export const DALAM = 9.0; // kedalaman lubang dari tanah (m)
export const AIR_Y = -DALAM + 0.25;
export const KATROL_Y = 2.25;

/* ---------------------------------------------------------------- tekstur lukis */
const texBatu = (gelap = 0) => canvasTex(512, 512, (c) => {
  c.fillStyle = gelap ? "#3a352e" : "#6f675a"; c.fillRect(0, 0, 512, 512);
  const cols = gelap ? ["#5a5248", "#4e473e", "#625a4e", "#544c42"] : ["#a89c86", "#9a8e78", "#b4a88f", "#8e836e", "#a09480"];
  const bh = 46;
  for (let r = 0; r < 512 / bh + 1; r++) {
    let x = -rnd(r * 7) * 60;
    while (x < 512) {
      const w = 56 + rnd(r * 13 + x) * 60;
      c.fillStyle = cols[Math.floor(rnd(r * 3 + x * 0.1) * cols.length)];
      c.beginPath(); c.roundRect(x + 3, r * bh + 3, w - 6, bh - 6, 12); c.fill();
      c.fillStyle = "rgba(255,240,210,0.13)"; c.beginPath(); c.roundRect(x + 7, r * bh + 6, w - 16, (bh - 10) * 0.35, 8); c.fill();
      c.fillStyle = "rgba(20,14,8,0.22)"; c.beginPath(); c.roundRect(x + 5, r * bh + bh * 0.62, w - 10, bh * 0.28, 8); c.fill();
      if (rnd(r * 5 + x) > 0.7) { c.fillStyle = gelap ? "rgba(60,90,50,0.55)" : "rgba(90,120,60,0.45)"; c.beginPath(); c.ellipse(x + w * 0.5, r * bh + bh * 0.8, w * 0.3, 5, 0, 0, 7); c.fill(); }
      x += w;
    }
  }
}, [1, 1]);
const texTanahPotong = () => canvasTex(512, 1024, (c) => {
  // lapisan: tanah humus (atas) → tanah liat oranye → pasir → batuan abu (bawah), garis bergelombang lukis
  const lap = [[0, "#5a3e26"], [0.07, "#7a4e2c"], [0.3, "#a8683a"], [0.55, "#b8925e"], [0.72, "#7d7468"], [1, "#5e5850"]] as const;
  const g = c.createLinearGradient(0, 0, 0, 1024); lap.forEach(([t, col]) => g.addColorStop(t, col)); c.fillStyle = g; c.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 9; i++) {
    const y0 = [70, 160, 300, 420, 560, 640, 760, 860, 960][i];
    c.strokeStyle = `rgba(40,24,12,${0.18 + (i % 3) * 0.06})`; c.lineWidth = 6 + (i % 3) * 3;
    c.beginPath(); for (let x = 0; x <= 512; x += 16) c.lineTo(x, y0 + Math.sin(x * 0.02 + i) * 10 + Math.sin(x * 0.07 + i * 3) * 4); c.stroke();
  }
  for (let i = 0; i < 160; i++) { const y = rnd(i * 3.3) * 1024; c.fillStyle = y > 700 ? "rgba(150,145,135,0.8)" : "rgba(60,40,24,0.5)"; c.beginPath(); c.ellipse(rnd(i) * 512, y, 4 + rnd(i * 5) * (y > 700 ? 22 : 9), 3 + rnd(i * 7) * (y > 700 ? 14 : 6), rnd(i * 9) * 3, 0, 7); c.fill(); }
  // akar di lapisan atas
  c.strokeStyle = "rgba(70,46,26,0.8)"; c.lineWidth = 3; for (let i = 0; i < 14; i++) { let x = rnd(i * 11) * 512, y = 10; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd(i * 13 + k) - 0.5) * 30; y += 8 + rnd(i + k) * 10; c.lineTo(x, y); } c.stroke(); }
});
const texKayu = () => canvasTex(256, 64, (c) => {
  c.fillStyle = "#8a6038"; c.fillRect(0, 0, 256, 64);
  for (let k = 0; k < 9; k++) { c.strokeStyle = `rgba(50,30,14,${0.2 + (k % 3) * 0.1})`; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 5 + k * 7); c.bezierCurveTo(80, 2 + k * 7, 170, 10 + k * 7, 256, 5 + k * 7); c.stroke(); }
  c.fillStyle = "rgba(255,230,190,0.15)"; c.fillRect(0, 4, 256, 10);
  c.fillStyle = "#3a2412"; [[40, 20], [190, 40]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 7, 4, 0, 0, 7); c.fill(); });
});
const texTulisan = (teks: string[]) => canvasTex(512, 256, (c) => {
  c.fillStyle = "#3e3a34"; c.fillRect(0, 0, 512, 256);
  c.fillStyle = "rgba(255,255,255,0.06)"; for (let i = 0; i < 40; i++) c.fillRect(rnd(i) * 512, rnd(i * 3) * 256, 40, 2);
  c.strokeStyle = "#7a5230"; c.lineWidth = 16; c.strokeRect(8, 8, 496, 240);
  c.fillStyle = "#f4efe2"; c.textAlign = "center"; c.textBaseline = "middle";
  teks.forEach((t, i) => { c.font = `${i === 0 ? 74 : 60}px ${fontFamily}`; c.save(); c.translate(256, 256 / (teks.length + 1) * (i + 1)); c.rotate((i % 2 ? 1 : -1) * 0.02); c.fillText(t, 0, 0); c.restore(); });
});
const texAngka = (n: number) => canvasTex(128, 64, (c) => {
  c.clearRect(0, 0, 128, 64); c.fillStyle = "rgba(245,240,226,0.88)"; c.font = `44px ${fontFamily}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`${n} M`, 64, 34);
});
/** nyala api lilin (gradasi tetes) */
const texApi = () => canvasTex(64, 128, (c) => {
  c.clearRect(0, 0, 64, 128);
  const g = c.createRadialGradient(32, 92, 2, 32, 80, 46); g.addColorStop(0, "rgba(255,255,240,1)"); g.addColorStop(0.25, "rgba(255,226,120,1)"); g.addColorStop(0.6, "rgba(255,140,40,0.9)"); g.addColorStop(1, "rgba(255,90,20,0)");
  c.fillStyle = g; c.beginPath(); c.moveTo(32, 4); c.bezierCurveTo(60, 60, 58, 118, 32, 120); c.bezierCurveTo(6, 118, 4, 60, 32, 4); c.fill();
  c.fillStyle = "rgba(90,140,255,0.55)"; c.beginPath(); c.ellipse(32, 110, 9, 8, 0, 0, 7); c.fill();
});
const texPendar = () => canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,200,120,0.55)"); g.addColorStop(1, "rgba(255,160,60,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });

let _tex: Record<string, THREE.Texture> | null = null;
const T = () => {
  if (_tex) return _tex;
  const batu = texBatu(0), batuG = texBatu(1), potong = texTanahPotong(), kayu = texKayu();
  batu.wrapS = batu.wrapT = batuG.wrapS = batuG.wrapT = THREE.RepeatWrapping; batu.repeat.set(4, 1); batuG.repeat.set(4, 12);
  kayu.wrapS = kayu.wrapT = THREE.RepeatWrapping;
  _tex = { batu, batuG, potong, kayu, api: texApi(), pendar: texPendar() };
  return _tex;
};

/* ---------------------------------------------------------------- lilin + api */
export type KeadaanApi = { nyala: number; miring?: number; asap?: number };
export const Lilin: React.FC<{ p: Vec3; api: KeadaanApi; f: number; tali?: number; lampu?: boolean }> = ({ p, api, f, tali = 0, lampu = true }) => {
  const t = T();
  const k = Math.max(0, api.nyala);
  const kedip = 1 + Math.sin(f * 1.7) * 0.08 + Math.sin(f * 2.9 + 1) * 0.05;
  const s = k * kedip;
  return (
    <group position={p}>
      {/* lilin putih + sumbu + kaitan tali */}
      <mesh position={[0, -0.06, 0]} castShadow><cylinderGeometry args={[0.024, 0.026, 0.12, 14]} /><meshStandardMaterial color="#f4eee0" roughness={0.5} emissive="#ffb060" emissiveIntensity={0.35 * k} /></mesh>
      <mesh position={[0, 0.005, 0]}><cylinderGeometry args={[0.003, 0.003, 0.02, 5]} /><meshBasicMaterial color="#201810" /></mesh>
      <mesh position={[0, -0.13, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.032, 0.006, 6, 16]} /><meshStandardMaterial color="#6a5a40" /></mesh>
      {tali > 0 && <mesh position={[0, tali / 2 + 0.06, 0]}><cylinderGeometry args={[0.004, 0.004, tali, 5]} /><meshStandardMaterial color="#c8b48a" roughness={0.9} /></mesh>}
      {s > 0.02 && (
        <group position={[0, 0.012, 0]} rotation={[0, 0, (api.miring ?? 0) + Math.sin(f * 0.9) * 0.05 * k]}>
          <sprite position={[0, 0.035 * s, 0]} scale={[0.04 * s, 0.085 * s, 1]}><spriteMaterial map={t.api} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
          <sprite position={[0, 0.03, 0]} scale={[0.5 * s, 0.5 * s, 1]}><spriteMaterial map={t.pendar} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.8} toneMapped={false} /></sprite>
        </group>
      )}
      {lampu && <pointLight position={[0, 0.06, 0]} color="#ffb060" intensity={s * 2.4} distance={2.6 * Math.max(0.3, k)} decay={1.6} />}
      {/* asap tipis setelah padam: pita meliuk naik */}
      {(api.asap ?? 0) > 0 && Array.from({ length: 12 }, (_, i) => {
        const a = api.asap!; const y = 0.02 + i * 0.035 * (0.5 + a);
        return <mesh key={i} position={[Math.sin(i * 0.8 + f * 0.15) * 0.02 * i * 0.3, y, 0]}><sphereGeometry args={[0.008 + i * 0.002, 6, 5]} /><meshBasicMaterial color="#d8d4cc" transparent opacity={Math.max(0, 0.45 * (1 - i / 12) * Math.min(1, a * 2) * (1 - Math.max(0, a - 1)))} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- kodok tergeletak (telentang) */
export const Kodok: React.FC<{ p: Vec3; rot?: number }> = ({ p, rot = 0 }) => {
  const hijau = "#6a8a3a", perut = "#d8d0a0";
  return (
    <group position={p} rotation={[0, rot, 0]} scale={1.3}>
      <mesh rotation={[Math.PI, 0, 0]} position={[0, 0.03, 0]} scale={[1, 0.55, 1.25]} castShadow><sphereGeometry args={[0.05, 14, 10]} /><meshStandardMaterial color={hijau} roughness={0.35} /></mesh>
      <mesh position={[0, 0.052, 0]} scale={[0.85, 0.25, 1.1]}><sphereGeometry args={[0.05, 14, 10]} /><meshStandardMaterial color={perut} roughness={0.5} /></mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * 0.05, 0.06, sz * 0.05]} rotation={[sz * 0.6, 0, sx * 0.9]}><capsuleGeometry args={[0.009, 0.05, 4, 6]} /><meshStandardMaterial color={hijau} roughness={0.4} /></mesh>
      ))}
      {[-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.022, 0.03, 0.06]}><sphereGeometry args={[0.012, 8, 6]} /><meshStandardMaterial color="#e8e4c8" /></mesh>)}
    </group>
  );
};

/* ---------------------------------------------------------------- papan penutup + tulisan kapur */
export const Papan: React.FC<{ k: number; tulisan?: number }> = ({ k, tulisan = 0 }) => {
  // k: 0 = tidak ada, 0..1 = papan jatuh berurutan, 1 = tertutup rapat. Papan ke-i jatuh pada k = i/4 .. i/4+0.25
  const t = T();
  const tulis = useMemo(() => texTulisan(["DITUTUP", "3 HARI"]), []);
  if (k <= 0) return null;
  return (
    <group position={[0, TINGGI_BIBIR + 0.02, 0]}>
      {[0, 1, 2, 3, 4].map((i) => {
        const u = Math.max(0, Math.min(1, (k - i * 0.16) / 0.2));
        if (u <= 0) return null;
        const y = (1 - u * u) * 0.9, r = (1 - u) * (i % 2 ? 0.5 : -0.5);
        return <mesh key={i} position={[0, y + (i % 2) * 0.004, (i - 2) * 0.36]} rotation={[r * 0.3, (i - 2) * 0.03, r]} castShadow receiveShadow><boxGeometry args={[2.0, 0.045, 0.34]} /><meshStandardMaterial map={t.kayu} roughness={0.85} /></mesh>;
      })}
      {tulisan > 0 && (
        <group position={[0.15, 0.06, 0.05]} rotation={[-Math.PI / 2, 0, Math.PI + 0.12]} scale={tulisan}>
          <mesh><planeGeometry args={[0.9, 0.45]} /><meshStandardMaterial map={tulis} roughness={0.9} /></mesh>
        </group>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- CO₂: "air tak terlihat" di dasar sumur */
export const LapisanCO2: React.FC<{ atas: number; tampak: number; f: number; potong: boolean }> = ({ atas, tampak, f, potong }) => {
  if (tampak <= 0.01) return null;
  const tinggi = atas - AIR_Y;
  return (
    <group>
      <mesh position={[0, AIR_Y + tinggi / 2, 0]}>
        <cylinderGeometry args={[R_DALAM - 0.01, R_DALAM - 0.01, tinggi, 40, 1, true, potong ? -Math.PI / 2 : 0, potong ? Math.PI : Math.PI * 2]} />
        <meshStandardMaterial color="#9ad8b0" transparent opacity={0.28 * tampak} side={THREE.DoubleSide} depthWrite={false} roughness={0.2} emissive="#4a9a70" emissiveIntensity={0.25 * tampak} />
      </mesh>
      {/* permukaan bergelombang pelan */}
      <mesh position={[0, atas + Math.sin(f * 0.08) * 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {potong ? <circleGeometry args={[R_DALAM - 0.01, 40, Math.PI, Math.PI]} /> : <circleGeometry args={[R_DALAM - 0.01, 40]} />}
        <meshStandardMaterial color="#c8f0d8" transparent opacity={0.45 * tampak} side={THREE.DoubleSide} depthWrite={false} roughness={0.05} metalness={0.2} emissive="#6ac090" emissiveIntensity={0.3 * tampak} />
      </mesh>
      {/* gelembung/kabut melayang lambat di dalam lapisan */}
      {Array.from({ length: 26 }, (_, i) => {
        const a = rnd(i) * Math.PI * (potong ? 1 : 2) + (potong ? 0 : 0), r = Math.sqrt(rnd(i * 3)) * (R_DALAM - 0.08);
        const y = AIR_Y + ((rnd(i * 5) * tinggi + f * 0.004 * (1 + rnd(i * 7))) % tinggi);
        return <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r * (potong ? 1 : 1)]}><sphereGeometry args={[0.03 + rnd(i * 9) * 0.04, 8, 6]} /><meshBasicMaterial color="#d8ffe8" transparent opacity={0.22 * tampak} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- sumur lengkap */
export const Sumur: React.FC<{ potong: boolean; f: number; sandal?: boolean; taliKedua?: boolean; tali?: { bawah: number; x?: number } | null; udeng?: boolean }> = ({ potong, f, sandal, taliKedua, tali, udeng }) => {
  const t = T();
  const theta = potong ? { s: -Math.PI / 2, l: Math.PI } : { s: 0, l: Math.PI * 2 }; // potong: hanya separuh sisi +z
  const angka = useMemo(() => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => texAngka(n)), []);
  const potongTex = useMemo(() => { const x = t.potong.clone(); x.needsUpdate = true; x.wrapS = x.wrapT = THREE.ClampToEdgeWrapping; return x; }, [t]);
  const muka = useMemo(() => {
    // bidang potong (z=0) menghadap −z: tanah 10×(DALAM+1.5) dengan lubang sumur
    const W = 10, H = DALAM + 1.5;
    const sh = new THREE.Shape(); sh.moveTo(-W / 2, -H); sh.lineTo(W / 2, -H); sh.lineTo(W / 2, 0); sh.lineTo(-W / 2, 0); sh.closePath();
    const h = new THREE.Path(); h.moveTo(-R_DALAM, AIR_Y); h.lineTo(R_DALAM, AIR_Y); h.lineTo(R_DALAM, 0); h.lineTo(-R_DALAM, 0); h.closePath(); sh.holes.push(h);
    const g = new THREE.ShapeGeometry(sh); const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, 1 + pos.getY(i) / H);
    return g;
  }, []);
  return (
    <group>
      {/* dinding lubang (batu basah, makin gelap ke bawah) */}
      <mesh position={[0, -DALAM / 2, 0]} receiveShadow>
        <cylinderGeometry args={[R_DALAM, R_DALAM, DALAM, 48, 1, true, theta.s, theta.l]} />
        <meshStandardMaterial map={t.batuG} roughness={0.35} metalness={0.05} side={THREE.BackSide} color="#d8d0c4" />
      </mesh>
      {/* gradasi gelap ke dasar (cincin gelap transparan) */}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[0, -1.2 - i * 1.0, 0]}>
          <cylinderGeometry args={[R_DALAM - 0.004, R_DALAM - 0.004, 1.0, 48, 1, true, theta.s, theta.l]} />
          <meshBasicMaterial color="#0c0a08" transparent opacity={Math.min(0.75, 0.08 + i * 0.09)} side={THREE.BackSide} depthWrite={false} />
        </mesh>
      ))}
      {/* tanda meter dicat kapur di dinding (sisi belakang, terlihat dari potongan & dari atas) */}
      {angka.map((tx, i) => (
        <mesh key={i} position={[0, -(i + 1), R_DALAM - 0.012]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.26, 0.13]} />
          <meshBasicMaterial map={tx} transparent depthWrite={false} toneMapped={false} opacity={0.85} />
        </mesh>
      ))}
      {/* air gelap mengilap + batu pijakan di dasar */}
      <mesh position={[0, AIR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {potong ? <circleGeometry args={[R_DALAM, 40, Math.PI, Math.PI]} /> : <circleGeometry args={[R_DALAM, 40]} />}
        <meshStandardMaterial color="#1a2a2a" roughness={0.04} metalness={0.35} />
      </mesh>
      <mesh position={[0.25, AIR_Y + 0.04, 0.32]} scale={[1.2, 0.5, 0.8]} castShadow receiveShadow><dodecahedronGeometry args={[0.18, 0]} /><meshStandardMaterial color="#4e483e" roughness={0.7} /></mesh>
      {/* bibir sumur: cincin batu + tutup semen */}
      <mesh position={[0, TINGGI_BIBIR / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[R_LUAR, R_LUAR + 0.03, TINGGI_BIBIR, 48, 1, true, theta.s, theta.l]} />
        <meshStandardMaterial map={t.batu} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, TINGGI_BIBIR / 2, 0]}>
        <cylinderGeometry args={[R_DALAM, R_DALAM, TINGGI_BIBIR, 48, 1, true, theta.s, theta.l]} />
        <meshStandardMaterial map={t.batu} roughness={0.8} side={THREE.BackSide} color="#b0a898" />
      </mesh>
      <mesh position={[0, TINGGI_BIBIR + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <ringGeometry args={[R_DALAM - 0.01, R_LUAR + 0.06, 48, 1, potong ? Math.PI : 0, potong ? Math.PI : Math.PI * 2]} />
        <meshStandardMaterial color="#c4bcaa" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {potong && (
        <group>
          {/* muka potong tanah berlapis + potongan bibir */}
          <mesh geometry={muka} position={[0, 0, -0.001]} rotation={[0, Math.PI, 0]} scale={[-1, 1, 1]} receiveShadow>
            <meshStandardMaterial map={potongTex} roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * (R_DALAM + R_LUAR) / 2, TINGGI_BIBIR / 2 + 0.01, -0.002]}>
              <boxGeometry args={[R_LUAR - R_DALAM + 0.06, TINGGI_BIBIR + 0.04, 0.004]} />
              <meshStandardMaterial color="#8e8574" roughness={0.9} />
            </mesh>
          ))}
          {/* garis tebal permukaan tanah */}
          <mesh position={[0, -0.04, -0.004]}><boxGeometry args={[10, 0.08, 0.006]} /><meshStandardMaterial color="#4a6a2a" roughness={1} /></mesh>
          {/* dinding & dasar parit agar latar potongan tidak bolong */}
          {[-5, 5].map((x) => <mesh key={x} position={[x, -(DALAM + 1.5) / 2, -4.5]}><boxGeometry args={[0.05, DALAM + 1.5, 9]} /><meshStandardMaterial color="#5e4630" roughness={1} /></mesh>)}
          <mesh position={[0, -DALAM - 1.5, -4.5]}><boxGeometry args={[10, 0.05, 9]} /><meshStandardMaterial color="#4e3a28" roughness={1} /></mesh>
        </group>
      )}
      {/* kerekan kayu: 2 tiang, palang, roda katrol */}
      {[-1, 1].map((sx) => <mesh key={sx} position={[sx * 1.0, KATROL_Y / 2 + 0.1, 0]} castShadow><boxGeometry args={[0.12, KATROL_Y + 0.2, 0.12]} /><meshStandardMaterial map={t.kayu} roughness={0.85} /></mesh>)}
      <mesh position={[0, KATROL_Y + 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.05, 0.05, 2.25, 10]} /><meshStandardMaterial map={t.kayu} roughness={0.85} /></mesh>
      <group position={[0, KATROL_Y, 0]} rotation={[0, Math.PI / 2, f * (tali ? 0.0 : 0)]}>
        <mesh rotation={[0, 0, 0]} castShadow><torusGeometry args={[0.11, 0.03, 8, 20]} /><meshStandardMaterial color="#5a4a3a" roughness={0.6} metalness={0.3} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.06, 8]} /><meshStandardMaterial color="#3a3028" /></mesh>
      </group>
      {/* tali utama: dari katrol turun ke beban (lilin/ember) */}
      {tali && (() => { const x0 = 0.11, x1 = tali.x ?? 0.11, L = Math.hypot(KATROL_Y - tali.bawah, x1 - x0); return <mesh position={[(x0 + x1) / 2, (KATROL_Y + tali.bawah) / 2, 0]} rotation={[0, 0, Math.atan2(x1 - x0, KATROL_Y - tali.bawah)]}><cylinderGeometry args={[0.009, 0.009, L, 6]} /><meshStandardMaterial color="#c8b48a" roughness={0.95} /></mesh>; })()}
      {/* ending: tali kedua terikat ke tiang, tegang menjulur ke dalam sumur + sepasang sandal di bibir */}
      {taliKedua && (
        <group>
          <mesh position={[-1.0, 0.55, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.08, 0.018, 6, 14]} /><meshStandardMaterial color="#9a8458" roughness={0.95} /></mesh>
          <mesh position={[-0.58, 0.7, 0.05]} rotation={[0, 0, -1.05]}><cylinderGeometry args={[0.011, 0.011, 0.85, 6]} /><meshStandardMaterial color="#9a8458" roughness={0.95} /></mesh>
          <mesh position={[-0.42, (TINGGI_BIBIR + AIR_Y + 0.2) / 2, 0.1]}><cylinderGeometry args={[0.011, 0.011, TINGGI_BIBIR - AIR_Y - 0.2, 6]} /><meshStandardMaterial color="#9a8458" roughness={0.95} /></mesh>
        </group>
      )}
      {udeng && (
        <group position={[-0.38, AIR_Y + 0.13, 0.2]} rotation={[0.3, 0.8, 0.15]}>
          <mesh scale={[1, 0.45, 1]} castShadow><torusGeometry args={[0.1, 0.035, 8, 20]} /><meshStandardMaterial color="#7a4a22" roughness={0.8} /></mesh>
          <mesh position={[0.12, -0.02, 0.04]} rotation={[0, 0.4, 0.3]}><boxGeometry args={[0.12, 0.01, 0.05]} /><meshStandardMaterial color="#9a6a32" roughness={0.8} /></mesh>
        </group>
      )}
      {sandal && [[-1.35, -0.55, 0.3], [-1.18, -0.75, -0.2]].map(([x, z, r], i) => (
        <group key={i} position={[x, 0.015, z]} rotation={[0, r, 0]}>
          <mesh scale={[0.6, 0.12, 1.4]} castShadow><cylinderGeometry args={[0.09, 0.09, 0.12, 16]} /><meshStandardMaterial color="#3a2a1e" roughness={0.8} /></mesh>
          <mesh position={[0, 0.02, 0.03]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.04, 0.008, 6, 12, Math.PI]} /><meshStandardMaterial color="#8a2a22" /></mesh>
        </group>
      ))}
    </group>
  );
};
