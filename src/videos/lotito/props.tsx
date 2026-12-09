/* ================================================================== */
/* PROPERTI "DIA MAKAN SATU PESAWAT": toon (retroMat + P/Box/G).       */
/* Cessna dapat dipotong bertahap lewat `cut` (0..1).                  */
/* ================================================================== */
import React from "react";
import { G, P, Box, Tex, label } from "../../engine";
import type { Vec3 } from "../../engine";

type PR = { p?: Vec3; r?: Vec3; s?: number };
const W: React.FC<PR & { children: React.ReactNode }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, children }) => (
  <group position={p} rotation={r} scale={s}>{children}</group>
);
const INKC = "#1b1410";

/** Cessna 150 toon: badan putih + garis merah, sayap tinggi, ekor, baling-baling. cut: 0 utuh → 1 tinggal rangka */
export const Cessna: React.FC<PR & { cut?: number; spin?: number }> = ({ cut = 0, spin = 0, ...pr }) => {
  if (cut >= 0.97) return <RongsokanCessna {...pr} />;
  const nose = cut < 0.18, wingL = cut < 0.32, wingR = cut < 0.5, tail = cut < 0.68, wheels = cut < 0.82;
  const len = cut < 0.9 ? 4.2 : 2.2;
  return (
    <W {...pr}>
      <P g={G.cyl(0.62, 0.45, len, 20)} c="#f2f2ee" position={[(4.2 - len) / 2 * -0.5, 1.5, 0]} rotation={[0, 0, Math.PI / 2]} />
      <Box s={[len * 0.96, 0.12, 1.26]} c="#c8453a" p={[(4.2 - len) / 2 * -0.5, 1.45, 0]} o={false} />
      {nose && <P g={G.cone(0.62, 0.9, 18)} c="#dcdcd6" position={[2.5, 1.5, 0]} rotation={[0, 0, -Math.PI / 2]} />}
      {nose && spin === 0 && (
        <group position={[2.98, 1.5, 0]}>
          <Box s={[0.1, 1.8, 0.16]} c="#3a3a3e" p={[0, 0, 0]} />
          <Box s={[0.1, 0.16, 1.8]} c="#3a3a3e" p={[0, 0, 0]} />
        </group>
      )}
      {nose && spin !== 0 && (
        <group position={[2.98, 1.5, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.95, 28]} /><meshBasicMaterial color="#5a5a62" transparent opacity={0.22} side={2} depthWrite={false} /></mesh>
          <P g={G.cone(0.2, 0.34, 12)} c="#c8453a" position={[0.16, 0, 0]} rotation={[0, 0, -Math.PI / 2]} />
        </group>
      )}
      <P g={G.box(1.9, 0.9, 0.55)} c="#bfe0f4" position={[0.55, 1.95, 0]} />
      {wingL && <Box s={[1.1, 0.14, 3.4]} c="#e8e8e2" p={[0.3, 2.62, -1.9]} />}
      {wingR && <Box s={[1.1, 0.14, 3.4]} c="#e8e8e2" p={[0.3, 2.62, 1.9]} />}
      {tail && <Box s={[0.9, 1.1, 0.12]} c="#c8453a" p={[-1.9, 2.15, 0]} />}
      {tail && <Box s={[0.7, 0.1, 1.9]} c="#e8e8e2" p={[-1.9, 1.7, 0]} />}
      {wheels && (
        <group>
          {[-0.7, 0.7].map((z) => (
            <group key={z}>
              <Box s={[0.1, 0.8, 0.1]} c="#555" p={[0.6, 0.55, z]} />
              <P g={G.cyl(0.32, 0.32, 0.18, 14)} c="#2a2a2e" position={[0.6, 0.3, z]} rotation={[Math.PI / 2, 0, 0]} />
            </group>
          ))}
          <P g={G.cyl(0.2, 0.2, 0.14, 12)} c="#2a2a2e" position={[2.0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} />
        </group>
      )}
    </W>
  );
};

export const Sepeda: React.FC<PR> = (pr) => (
  <W {...pr}>
    {[-0.8, 0.8].map((x) => <P key={x} g={G.tor(0.5, 0.07, 8, 22)} c="#2a2a2e" position={[x, 0.5, 0]} />)}
    <Box s={[1.4, 0.08, 0.08]} c="#d0452a" p={[0, 0.78, 0]} r={[0, 0, 0.18]} />
    <Box s={[0.08, 0.7, 0.08]} c="#d0452a" p={[-0.15, 0.85, 0]} r={[0, 0, -0.2]} />
    <Box s={[0.9, 0.08, 0.08]} c="#d0452a" p={[0.45, 0.62, 0]} r={[0, 0, -0.55]} />
    <Box s={[0.08, 0.6, 0.08]} c="#d0452a" p={[0.7, 0.95, 0]} r={[0, 0, 0.1]} />
    <Box s={[0.5, 0.06, 0.06]} c="#2a2a2e" p={[0.78, 1.28, 0]} />
    <Box s={[0.34, 0.08, 0.2]} c="#2a2a2e" p={[-0.38, 1.28, 0]} />
  </W>
);

export const Troli: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[1.5, 0.05, 0.8]} c="#b8bcc4" p={[0, 0.5, 0]} />
    {[0.5, 0.8, 1.1].map((y) => <Box key={y} s={[1.5 + (y - 0.5) * 0.3, 0.05, 0.8 + (y - 0.5) * 0.3]} c="#b8bcc4" p={[0, y, 0]} o={false} />)}
    {[[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.4], [0.75, 0.4]].map(([x, z], i) => <Box key={i} s={[0.05, 0.7, 0.05]} c="#b8bcc4" p={[x * 1.15, 0.8, z * 1.15]} />)}
    <Box s={[0.1, 0.1, 1.0]} c="#d0452a" p={[-0.95, 1.2, 0]} />
    {[[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].map(([x, z], i) => <P key={i} g={G.cyl(0.1, 0.1, 0.06, 10)} c="#2a2a2e" position={[x, 0.12, z]} rotation={[Math.PI / 2, 0, 0]} />)}
  </W>
);

export const Televisi: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[1.5, 1.1, 0.9]} c="#6a4a34" p={[0, 0.7, 0]} />
    <Box s={[1.1, 0.8, 0.06]} c="#9fd0d8" p={[-0.08, 0.72, 0.47]} o={false} />
    <Box s={[0.2, 0.6, 0.06]} c="#c9a86a" p={[0.58, 0.72, 0.47]} o={false} />
    <Box s={[0.05, 0.5, 0.05]} c="#2a2a2e" p={[-0.2, 1.5, 0]} r={[0, 0, 0.5]} />
    <Box s={[0.05, 0.5, 0.05]} c="#2a2a2e" p={[0.2, 1.5, 0]} r={[0, 0, -0.5]} />
  </W>
);

export const Ranjang: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[2.2, 0.25, 1.2]} c="#6a4a34" p={[0, 0.4, 0]} />
    <Box s={[2.1, 0.3, 1.1]} c="#f2eee0" p={[0, 0.68, 0]} />
    <Box s={[0.18, 0.9, 1.2]} c="#6a4a34" p={[-1.1, 0.8, 0]} />
    <Box s={[0.5, 0.18, 0.7]} c="#ffffff" p={[-0.8, 0.9, 0]} o={false} />
  </W>
);

export const LampuGantung: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.05, 0.8, 0.05]} c="#b8923a" p={[0, 1.4, 0]} />
    <P g={G.sph(0.25, 12, 8)} c="#e8c050" position={[0, 0.95, 0]} />
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <group key={i}>
          <Box s={[0.6, 0.05, 0.05]} c="#b8923a" p={[Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3]} r={[0, -a, 0]} />
          <P g={G.sph(0.1, 8, 6)} c="#ffe8a0" position={[Math.cos(a) * 0.6, 1.0, Math.sin(a) * 0.6]} o={false} />
        </group>
      );
    })}
  </W>
);

export const Komputer: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.9, 0.8, 0.7]} c="#d6d2c2" p={[-0.3, 0.9, 0]} />
    <Box s={[0.7, 0.56, 0.05]} c="#2a4a52" p={[-0.3, 0.92, 0.37]} o={false} />
    <Box s={[0.5, 0.4, 0.5]} c="#c8c4b2" p={[0.8, 0.5, 0]} />
    <Box s={[1.0, 0.06, 0.4]} c="#a8a498" p={[-0.2, 0.44, 0.62]} />
  </W>
);

export const BotolMinyak: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.22, 0.24, 0.8, 14)} c="#d89a3a" position={[0, 0.4, 0]} />
    <P g={G.cyl(0.1, 0.12, 0.2, 10)} c="#d89a3a" position={[0, 0.9, 0]} />
    <P g={G.cyl(0.12, 0.12, 0.1, 10)} c="#c8453a" position={[0, 1.04, 0]} />
    <Box s={[0.42, 0.3, 0.02]} c="#f6ead0" p={[0, 0.45, 0.24]} o={false} />
  </W>
);

export const Gelas: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.3, 0.24, 0.8, 16)} c="#bfe0f0" position={[0, 0.4, 0]} />
    <P g={G.cyl(0.27, 0.22, 0.55, 16)} c="#7fb8e0" position={[0, 0.3, 0]} o={false} />
  </W>
);

export const Plakat: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[1.6, 1.1, 0.12]} c="#c9a03a" p={[0, 0.75, 0]} />
    <Box s={[1.3, 0.8, 0.04]} c="#e8c660" p={[0, 0.75, 0.08]} o={false} />
    <Tex w={1.2} h={0.5} k="plakat" px={512} draw={label("DIET TERANEH", "#5a3a10", "#e8c660", "bold 66px Georgia", "#e8c660")} p={[0, 0.75, 0.11]} o={false} />
    <Box s={[0.5, 0.3, 0.3]} c="#7a5a34" p={[0, 0.15, -0.1]} />
  </W>
);

export const GunungNasi: React.FC<PR & { eaten?: number }> = ({ eaten = 0, ...pr }) => (
  <W {...pr}>
    <P g={G.sph(1.5, 20, 12)} c="#fbf6e6" position={[0, 0.2, 0]} scale={[1, 0.8 - eaten * 0.5, 1]} />
    <P g={G.cone(1.1, 1.5 * (1 - eaten * 0.7), 18)} c="#f4efdc" position={[0, 1.3 - eaten * 0.5, 0]} />
    <P g={G.cyl(1.9, 1.9, 0.2, 28)} c="#4a7a8a" position={[0, -0.9, 0]} />
  </W>
);

export const Sendok: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.12, 1.6, 0.08]} c="#c8ccd4" p={[0, 0.8, 0]} />
    <P g={G.sph(0.34, 14, 10)} c="#c8ccd4" position={[0, 1.7, 0]} scale={[1, 1.2, 0.5]} />
  </W>
);

export const MejaPeriksa: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[2.6, 0.2, 1.1]} c="#d8dee0" p={[0, 0.9, 0]} />
    <Box s={[2.5, 0.14, 1.0]} c="#7fb39a" p={[0, 1.06, 0]} o={false} />
    <Box s={[0.5, 0.14, 0.7]} c="#ffffff" p={[-1.0, 1.2, 0]} o={false} />
    {[-1.1, 1.1].map((x) => <Box key={x} s={[0.12, 0.9, 0.9]} c="#a8b0b4" p={[x, 0.45, 0]} />)}
  </W>
);

/** garpu raksasa 3D (running gag) */
export const GarpuRaksasa: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.12, 1.6, 0.08]} c="#c8ccd4" p={[0, 0.8, 0]} />
    <Box s={[0.6, 0.12, 0.08]} c="#c8ccd4" p={[0, 1.65, 0]} />
    {[-0.24, -0.08, 0.08, 0.24].map((x) => <Box key={x} s={[0.07, 0.6, 0.06]} c="#c8ccd4" p={[x, 2.0, 0]} />)}
  </W>
);

void INKC;

/** sisa pesawat yang sudah "habis": hanya roda, baut & serpihan di lantai */
export const RongsokanCessna: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.32, 0.32, 0.18, 14)} c="#2a2a2e" position={[0.6, 0.18, 0.7]} rotation={[0.2, 0, Math.PI / 2 - 0.3]} />
    <P g={G.cyl(0.2, 0.2, 0.14, 12)} c="#2a2a2e" position={[-0.9, 0.1, -0.4]} rotation={[Math.PI / 2, 0, 0.4]} />
    {[[-0.3, 0.6], [0.4, -0.5], [1.2, 0.1], [-1.2, 0.4], [0.1, 1.1]].map(([x, z], i) => (
      <Box key={i} s={[0.35 - i * 0.04, 0.05, 0.22]} c={i % 2 ? "#e8e8e2" : "#c8453a"} p={[x, 0.03, z]} r={[0, i * 1.3, 0]} />
    ))}
  </W>
);

/** peti mati kayu (toon) */
export const PetiMati: React.FC<PR> = (pr) => (
  <W {...pr}>
    <Box s={[0.75, 0.5, 2.0]} c="#6b4226" p={[0, 0.25, 0]} />
    <Box s={[0.8, 0.12, 2.06]} c="#8a5a34" p={[0, 0.56, 0]} />
    <Box s={[0.1, 0.02, 0.7]} c="#e8c660" p={[0, 0.63, -0.3]} o={false} />
    <Box s={[0.45, 0.02, 0.1]} c="#e8c660" p={[0, 0.63, -0.45]} o={false} />
  </W>
);

/** galon air biru */
export const Galon: React.FC<PR> = (pr) => (
  <W {...pr}>
    <P g={G.cyl(0.32, 0.32, 0.9, 18)} c="#7fc0ea" position={[0, 0.45, 0]} />
    <P g={G.cyl(0.12, 0.3, 0.22, 14)} c="#7fc0ea" position={[0, 1.0, 0]} />
    <P g={G.cyl(0.1, 0.1, 0.1, 10)} c="#2f6fb0" position={[0, 1.16, 0]} />
  </W>
);

/** piring berisi potongan logam sekecil kerikil */
export const PiringKerikil: React.FC<PR & { n?: number }> = ({ n = 14, ...pr }) => (
  <W {...pr}>
    <P g={G.cyl(0.5, 0.38, 0.08, 24)} c="#f4f1ea" position={[0, 0.04, 0]} />
    {Array.from({ length: n }, (_, i) => {
      const a = i * 2.4, r = 0.08 + (i % 5) * 0.06;
      return <Box key={i} s={[0.08, 0.05, 0.07]} c={["#9aa0ab", "#c8453a", "#e8e8e2", "#6d7380"][i % 4]} p={[Math.cos(a) * r, 0.11 + (i % 3) * 0.02, Math.sin(a) * r]} r={[i, i * 0.7, 0]} o={false} />;
    })}
  </W>
);
