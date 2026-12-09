/* ================================================================== */
/* PROPERTI "DIA SENGAJA MINUM KUMAN": toon (retroMat + P/Box/G).      */
/* ================================================================== */
import React from "react";
import * as THREE from "three";
import { G, P, Box, Tex, label } from "../../engine";
import type { Vec3 } from "../../engine";

type PR = { p?: Vec3; r?: Vec3; s?: number };
const W: React.FC<PR & { children: React.ReactNode }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, children }) => (
  <group position={p} rotation={r} scale={s}>{children}</group>
);

/** Gelas kaldu keruh (kaca tembus pandang, isi hijau-cokelat berbuih) — properti pemicu hook */
const KACA = new THREE.MeshStandardMaterial({ color: "#d6eef4", transparent: true, opacity: 0.38, roughness: 0.15, depthWrite: false });
export const GelasKaldu: React.FC<PR & { level?: number }> = ({ level = 1, ...pr }) => (
  <W {...pr}>
    <P g={G.cyl(0.3, 0.25, 0.72 * level, 18)} c="#8a9a3a" position={[0, 0.07 + 0.36 * level, 0]} o={false} />
    <P g={G.cyl(0.34, 0.28, 0.95, 18)} m={KACA} c="#cfe6ee" position={[0, 0.48, 0]} o={false} cast={false} />
    <P g={G.tor(0.34, 0.02, 6, 20)} c="#e8f6fa" position={[0, 0.955, 0]} rotation={[Math.PI / 2, 0, 0]} o={false} />
    {[[-0.1, 0.62, 0.1], [0.12, 0.5, -0.05], [0.0, 0.74, -0.12], [0.16, 0.8, 0.1]].map((b, i) => (
      <P key={i} g={G.sph(0.05 + i * 0.008, 8, 6)} c="#c5d27a" position={b as Vec3} o={false} />
    ))}
  </W>
);

export const Mikroskop: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.9, 0.12, 0.7]} c="#3a3a42" p={[0, 0.06, 0]} />
    <Box s={[0.14, 1.15, 0.14]} c="#4a4a54" p={[-0.28, 0.65, 0]} />
    <P g={G.cyl(0.11, 0.11, 0.8, 12)} c="#c8c8cc" position={[0.02, 1.05, 0]} rotation={[0, 0, 0.25]} />
    <P g={G.cyl(0.07, 0.07, 0.25, 10)} c="#2a2a30" position={[0.22, 1.5, 0]} rotation={[0, 0, 0.25]} />
    <Box s={[0.6, 0.06, 0.4]} c="#9a9aa2" p={[0.12, 0.5, 0]} />
    <P g={G.cyl(0.05, 0.05, 0.22, 8)} c="#d8c050" position={[-0.18, 0.78, 0]} rotation={[0, 0, 0.25]} o={false} />
  </W>
);

export const CawanPetri: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.7, 0.7, 0.14, 28)} c="#dff0f4" position={[0, 0.07, 0]} />
    <P g={G.cyl(0.62, 0.62, 0.08, 28)} c="#d8b86a" position={[0, 0.13, 0]} o={false} />
    {[[0.2, 0.18, 0.15], [-0.25, 0.18, -0.1], [0.05, 0.18, -0.3], [-0.1, 0.18, 0.3], [0.35, 0.18, -0.2]].map((c, i) => (
      <P key={i} g={G.sph(0.07 + (i % 3) * 0.02, 8, 6)} c="#f4f0d0" position={c as Vec3} scale={[1, 0.4, 1]} o={false} />
    ))}
  </W>
);

/** Endoskop: gagang + selang lentur (rantai bola, melengkung S) + ujung kamera */
export const Endoskop: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.5, 0.9, 0.35]} c="#3a3a42" p={[0, 0.5, 0]} />
    <Box s={[0.36, 0.2, 0.2]} c="#c8453a" p={[0, 1.05, 0]} o={false} />
    {Array.from({ length: 14 }, (_, i) => {
      const t = i / 13;
      return <P key={i} g={G.sph(0.075, 8, 6)} c="#2a2a30" position={[0.3 + t * 1.7, 0.3 - t * 0.2 + 0.28 * Math.sin(t * 6.0), 0]} o={false} />;
    })}
    <P g={G.cyl(0.1, 0.1, 0.2, 10)} c="#c8c8cc" position={[2.05, 0.1 + 0.28 * Math.sin(6.0), 0]} rotation={[0, 0, Math.PI / 2]} />
    <P g={G.sph(0.05, 8, 6)} c="#9fe0ff" position={[2.17, 0.1 + 0.28 * Math.sin(6.0), 0]} o={false} />
  </W>
);

export const PapanKlip: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.9, 1.2, 0.07]} c="#8a5a34" p={[0, 0.8, 0]} />
    <Box s={[0.75, 1.0, 0.03]} c="#f6f2e4" p={[0, 0.8, 0.05]} o={false} />
    <Box s={[0.36, 0.1, 0.06]} c="#aaaaae" p={[0, 1.36, 0.06]} />
    {[0, 1, 2, 3].map((i) => <Box key={i} s={[0.55, 0.03, 0.02]} c="#6a6a70" p={[0, 1.05 - i * 0.18, 0.08]} o={false} />)}
  </W>
);

/** Medali emas Nobel (callback punchline): cakram emas bergaris + pita biru di dudukan */
export const MedaliNobel: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.9, 0.12, 0.6]} c="#4a3220" p={[0, 0.06, 0]} />
    <Box s={[0.1, 0.6, 0.1]} c="#4a3220" p={[0, 0.42, -0.1]} />
    <P g={G.cyl(0.46, 0.46, 0.08, 32)} c="#e8c050" position={[0, 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} />
    <P g={G.cyl(0.36, 0.36, 0.1, 32)} c="#f6d870" position={[0, 0.95, 0.01]} rotation={[Math.PI / 2, 0, 0]} o={false} />
    <Box s={[0.14, 0.55, 0.03]} c="#2a62b8" p={[0, 1.55, -0.02]} o={false} />
  </W>
);

/** Kuman spiral (H. pylori, versi toon): batang lilin melingkar + bulu cambuk. Skala besar untuk X-ray */
export const Kuman: React.FC<PR & { t?: number }> = ({ t = 0, ...pr }) => (
  <W {...pr}>
    {Array.from({ length: 9 }, (_, i) => {
      const a = i * 0.9 + t * 1.5, y = (i - 4) * 0.13;
      return <P key={i} g={G.sph(0.11, 10, 8)} c={i % 2 ? "#a86ad8" : "#c28af0"} position={[Math.cos(a) * 0.2, y, Math.sin(a) * 0.2]} />;
    })}
    {[0, 1, 2, 3].map((i) => (
      <P key={i} g={G.cyl(0.012, 0.012, 0.42, 5)} c="#6a3a98" position={[-0.15 + i * 0.1, -0.7, 0.1]} rotation={[0, 0, 0.4 + i * 0.15]} o={false} />
    ))}
    <P g={G.sph(0.04, 6, 5)} c="#1b1410" position={[0.08, 0.5, 0.2]} o={false} />
  </W>
);

/** Lambung toon (penampang): kantung merah muda, dinding meradang opsional (inflame 0..1) */
export const Lambung: React.FC<PR & { inflame?: number }> = ({ inflame = 0, ...pr }) => {
  const wall = inflame < 0.5 ? "#f0a8a8" : "#d84a4a";
  return (
    <W {...pr}>
      <P g={G.sph(0.9, 24, 16)} c={wall} position={[0, 0.9, 0]} scale={[1.0, 0.85, 0.7]} />
      <P g={G.sph(0.78, 24, 16)} c="#f6d6c8" position={[0, 0.9, 0.12]} scale={[0.95, 0.8, 0.62]} o={false} />
      <P g={G.cyl(0.18, 0.18, 0.8, 12)} c={wall} position={[-0.45, 1.65, 0]} rotation={[0, 0, 0.3]} />
      <P g={G.cyl(0.16, 0.16, 0.7, 12)} c={wall} position={[0.8, 0.55, 0]} rotation={[0, 0, -1.2]} />
      {[[-0.3, 0.8], [0.15, 1.05], [0.35, 0.65], [-0.1, 0.55]].map((c, i) => (
        <P key={i} g={G.sph(0.07, 8, 6)} c={inflame > 0.5 ? "#7a1a1a" : "#c28af0"} position={[c[0], c[1], 0.38]} o={false} />
      ))}
    </W>
  );
};

/** Anak babi (percobaan 1984 yang gagal): badan merah muda, telinga, moncong */
export const AnakBabi: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cap(0.3, 0.5, 14)} c="#f0b0b0" position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]} />
    <P g={G.sph(0.26, 14, 10)} c="#f0b0b0" position={[0.55, 0.6, 0]} />
    <P g={G.cyl(0.11, 0.12, 0.12, 10)} c="#e08a9a" position={[0.78, 0.55, 0]} rotation={[0, 0, Math.PI / 2]} o={false} />
    {[-0.1, 0.1].map((z) => <P key={z} g={G.cone(0.1, 0.18, 6)} c="#e8909a" position={[0.5, 0.88, z * 1.6]} rotation={[0.2 * Math.sign(z), 0, 0]} />)}
    {[[-0.3, 0.14], [-0.3, -0.14], [0.25, 0.14], [0.25, -0.14]].map((l, i) => <P key={i} g={G.cyl(0.06, 0.05, 0.3, 8)} c="#e8909a" position={[l[0], 0.16, l[1]]} />)}
    <P g={G.sph(0.03, 6, 5)} c="#1b1410" position={[0.7, 0.7, 0.14]} o={false} />
    <P g={G.sph(0.03, 6, 5)} c="#1b1410" position={[0.7, 0.7, -0.14]} o={false} />
  </W>
);

export const Jurnal: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.95, 1.2, 0.16]} c="#2e4a7a" p={[0, 0.7, 0]} />
    <Box s={[0.05, 1.2, 0.18]} c="#1e3258" p={[-0.5, 0.7, 0]} o={false} />
    <Tex w={0.8} h={0.55} k="jurnal" px={512} draw={label("MJA\n1985", "#e8c660", "#2e4a7a", "bold 110px Georgia", "#e8c660")} p={[0.02, 0.8, 0.09]} o={false} />
  </W>
);

/** Meja periksa + lampu (set ruang endoskopi) */
export const MejaEndoskopi: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[2.2, 0.3, 1.0]} c="#c8d4d8" p={[0, 0.55, 0]} />
    <Box s={[2.0, 0.14, 0.9]} c="#9fc8b4" p={[0, 0.75, 0]} o={false} />
    <Box s={[0.5, 0.16, 0.5]} c="#ffffff" p={[-0.8, 0.9, 0]} o={false} />
    {[-0.9, 0.9].map((x) => <Box key={x} s={[0.1, 0.5, 0.1]} c="#7a8288" p={[x, 0.25, 0]} />)}
  </W>
);
