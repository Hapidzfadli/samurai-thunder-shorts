/* ================================================================== */
/* Properti 3D & HUD SVG khusus "TERBANG 4.900 M PAKAI KURSI TAMAN":  */
/*   - LawnChairProp (kursi taman aluminium 1982 + jeriken air)       */
/*   - BalloonCluster42 (42 balon cuaca helium yang bisa meledak 1-1) */
/*   - AirlinerJetProp (pesawat komersial 3D + kokpit berkaca)        */
/*   - Properti tangan: BbPelletGun, CbRadioHandset, ScissorsProp,    */
/*     WaterJugProp, SodaCanProp, ReporterMicProp, RulebookProp,      */
/*     RetroCameraProp, ElectricSpark3D                               */
/*   - HUD SVG murni: AltimeterHud, RadarHud, ElectricZapOverlay      */
/* ================================================================== */
import React from "react";
import { AbsoluteFill } from "remotion";
import { G, P, Box, stdMat, rnd } from "../../engine";
import type { Vec3 } from "../../engine";

const BALLOON_COLORS = ["#fff2cf", "#f4c848", "#e85d44", "#56b6c2", "#f29446", "#f8e4a8"];

// 42 posisi tetap deterministik membentuk buket balon cuaca raksasa di atas kursi
const BALLOON_LAYOUT: { x: number; y: number; z: number; r: number; col: string; phase: number }[] = (() => {
  const rand = rnd(1982);
  const out: { x: number; y: number; z: number; r: number; col: string; phase: number }[] = [];
  // 4 lapis ketinggian: bawah (8), tengah-bawah (12), tengah-atas (13), puncak (9) = 42 balon!
  const tiers: [number, number, number, number][] = [
    [8, 2.35, 0.72, 0.34],
    [12, 3.05, 1.15, 0.38],
    [13, 3.80, 1.10, 0.39],
    [9, 4.50, 0.65, 0.36],
  ];
  let idx = 0;
  for (const [count, yBase, rad, br] of tiers) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + yBase * 0.7 + (rand() - 0.5) * 0.25;
      const rr = rad * (0.68 + rand() * 0.42);
      out.push({
        x: Math.cos(a) * rr,
        y: yBase + (rand() - 0.5) * 0.32,
        z: Math.sin(a) * rr * 0.72,
        r: br * (0.90 + rand() * 0.22),
        col: BALLOON_COLORS[idx % BALLOON_COLORS.length],
        phase: rand() * Math.PI * 2,
      });
      idx++;
    }
  }
  return out;
})();

/* ---------------------------------------------------------------- Kursi Taman Aluminium 1982 */
const CHAIR_ALU = stdMat("#d8e0e8", 0.25, 0.82);

export const LawnChairProp: React.FC<{
  p?: Vec3;
  r?: Vec3;
  s?: number;
  showJugL?: boolean;
  showJugR?: boolean;
  jugSwing?: number;
}> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, showJugL = false, showJugR = false, jugSwing = 0 }) => {
  const webA = "#2e9c96";
  const webB = "#f6f0de";
  return (
    <group position={p} rotation={r} scale={[s, s, s]}>
      {/* Kaki rangka aluminium U kiri & kanan */}
      {[-0.36, 0.36].map((x) => (
        <group key={x}>
          <P g={G.cyl(0.022, 0.022, 0.52, 10)} m={CHAIR_ALU} o={1.4} position={[x, 0.26, 0.28]} />
          <P g={G.cyl(0.022, 0.022, 0.52, 10)} m={CHAIR_ALU} o={1.4} position={[x, 0.26, -0.28]} />
          <P g={G.cyl(0.022, 0.022, 0.62, 10)} m={CHAIR_ALU} o={1.4} position={[x, 0.025, 0]} rotation={[Math.PI / 2, 0, 0]} />
          {/* Sandaran tangan plastik putih & penyangga sandaran */}
          <Box s={[0.065, 0.032, 0.66]} c="#f4efe2" o={1.3} p={[x, 0.72, -0.02]} />
          <P g={G.cyl(0.022, 0.022, 0.72, 10)} m={CHAIR_ALU} o={1.4} position={[x, 0.86, -0.32]} rotation={[-0.14, 0, 0]} />
        </group>
      ))}
      {/* Palang depan & atas sandaran */}
      <P g={G.cyl(0.022, 0.022, 0.74, 10)} m={CHAIR_ALU} o={1.4} position={[0, 0.48, 0.30]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.cyl(0.022, 0.022, 0.74, 10)} m={CHAIR_ALU} o={1.4} position={[0, 1.20, -0.37]} rotation={[0, 0, Math.PI / 2]} />
      {/* Anyaman dudukan belang retro toska-krem */}
      {[-0.22, -0.07, 0.08, 0.22].map((z, i) => (
        <Box key={`s${i}`} s={[0.68, 0.024, 0.11]} c={i % 2 ? webB : webA} o={1.0} p={[0, 0.50, z]} />
      ))}
      {/* Anyaman sandaran belang retro toska-krem */}
      {[0.66, 0.82, 0.98, 1.13].map((y, i) => (
        <Box key={`b${i}`} s={[0.68, 0.11, 0.024]} c={i % 2 ? webA : webB} o={1.0} p={[0, y, -0.30 - i * 0.02]} r={[-0.14, 0, 0]} />
      ))}
      {/* Jeriken air pemberat tergantung berayun realistis dengan tali tambang tebal di bawah sandaran tangan */}
      {showJugL && (
        <group position={[-0.38, 0.72, 0.08]} rotation={[0, 0, jugSwing]}>
          <P g={G.tor(0.042, 0.016, 6, 12)} m={HARNESS_ROPE_MAT} o={1.4} rotation={[0, Math.PI / 2, 0]} cast={false} />
          <P g={G.cyl(0.018, 0.018, 0.30, 7)} m={HARNESS_ROPE_MAT} o={1.4} position={[-0.04, -0.16, 0]} rotation={[0, 0, 0.14]} cast={false} />
          <WaterJugProp p={[-0.06, -0.42, 0]} s={0.95} />
        </group>
      )}
      {showJugR && (
        <group position={[0.38, 0.72, 0.08]} rotation={[0, 0, -jugSwing * 0.85]}>
          <P g={G.tor(0.042, 0.016, 6, 12)} m={HARNESS_ROPE_MAT} o={1.4} rotation={[0, Math.PI / 2, 0]} cast={false} />
          <P g={G.cyl(0.018, 0.018, 0.30, 7)} m={HARNESS_ROPE_MAT} o={1.4} position={[0.04, -0.16, 0]} rotation={[0, 0, -0.14]} cast={false} />
          <WaterJugProp p={[0.06, -0.42, 0]} s={0.95} />
        </group>
      )}
    </group>
  );
};

/* ---------------------------------------------------------------- 42 Balon Cuaca Helium + Harness Tali Tambang Tegas */
const BALLOON_SPH = G.sph(1, 12, 8);
const BALLOON_STR = G.cyl(0.016, 0.016, 1, 6);
const HARNESS_CYL = G.cyl(0.022, 0.022, 1, 8);
const BALLOON_POP_RING = G.tor(1, 0.12, 6, 14);
const BALLOON_MATS = BALLOON_COLORS.map((c) => stdMat(c, 0.55, 0.05));
const BALLOON_CORD_MAT = stdMat("#3a2212", 0.88);
const HARNESS_ROPE_MAT = stdMat("#c85a1c", 0.78);
const BALLOON_POP_MAT = stdMat("#ffe658", 0.35, 0.0, "#ffe658", 0.5);

const HARNESS_ANCHORS: Vec3[] = [
  [-0.36, 1.19, -0.36],
  [0.36, 1.19, -0.36],
  [-0.39, 0.73, 0.12],
  [0.39, 0.73, 0.12],
];
const HUB_POS: Vec3 = [0, 1.82, -0.14];

const RopeSpan: React.FC<{ a: Vec3; b: Vec3; mat: ReturnType<typeof stdMat>; cyl: ReturnType<typeof G.cyl>; o?: number | false }> = ({
  a,
  b,
  mat,
  cyl,
  o = 1.4,
}) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const rx = Math.atan2(dz, Math.hypot(dx, dy));
  const rz = -Math.atan2(dx, Math.max(1e-4, dy));
  return (
    <P
      g={cyl}
      m={mat}
      o={o}
      position={[(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]}
      rotation={[rx, 0, rz]}
      scale={[1, len, 1]}
      cast={false}
    />
  );
};

export const BalloonCluster42: React.FC<{
  f: number;
  poppedCount?: number;
  popFlashIdx?: number;
  swayAmp?: number;
}> = ({ f, poppedCount = 0, popFlashIdx = -1, swayAmp = 0.08 }) => {
  const hubX = Math.sin(f * 0.14) * swayAmp * 0.35;
  const hub: Vec3 = [HUB_POS[0] + hubX, HUB_POS[1], HUB_POS[2]];
  return (
    <group>
      {/* Cincin simpul utama + 4 tali harness tambang tebal yang mengikat balon ke 4 sudut kursi taman */}
      <P g={G.tor(0.085, 0.028, 7, 14)} m={HARNESS_ROPE_MAT} o={1.6} position={hub} rotation={[Math.PI / 2, 0, 0]} cast={false} />
      {HARNESS_ANCHORS.map((anc, i) => (
        <group key={`h${i}`}>
          <RopeSpan a={anc} b={hub} mat={HARNESS_ROPE_MAT} cyl={HARNESS_CYL} o={1.5} />
          <P g={G.tor(0.042, 0.016, 6, 10)} m={HARNESS_ROPE_MAT} o={1.3} position={anc} rotation={[0, Math.PI / 2, 0]} cast={false} />
        </group>
      ))}
      {BALLOON_LAYOUT.map((b, idx) => {
        if (idx < poppedCount) {
          // Tampilkan percikan karet singkat tepat pada balon yang baru saja meledak!
          if (idx === popFlashIdx) {
            const rs = b.r * 1.15;
            return (
              <group key={idx} position={[b.x, b.y, b.z]}>
                <P g={BALLOON_POP_RING} m={BALLOON_POP_MAT} o={1.0} scale={[rs, rs, rs]} cast={false} />
                {[0, 1.2, 2.4, 3.6, 4.8].map((a) => (
                  <Box key={a} s={[0.16, 0.07, 0.07]} m={BALLOON_MATS[idx % BALLOON_MATS.length]} o={1.0} p={[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0]} r={[0, 0, a]} cast={false} />
                ))}
              </group>
            );
          }
          return null;
        }
        const dx = Math.sin(f * 0.14 + b.phase) * swayAmp;
        const dy = Math.cos(f * 0.11 + b.phase) * swayAmp * 0.6;
        const bx = b.x + dx;
        const by = b.y + dy;
        const bz = b.z;
        const neckY = by - b.r * 0.98;
        return (
          <group key={idx}>
            {/* Tali tambang gelap bergaris tinta dari simpul utama ke leher setiap balon (jelas terlihat!) */}
            <RopeSpan a={hub} b={[bx, neckY, bz]} mat={BALLOON_CORD_MAT} cyl={BALLOON_STR} o={0.85} />
            <P
              g={BALLOON_SPH}
              m={BALLOON_MATS[idx % BALLOON_MATS.length]}
              o={1.5}
              position={[bx, by, bz]}
              scale={[b.r * 0.94, b.r * 1.08, b.r * 0.94]}
            />
          </group>
        );
      })}
    </group>
  );
};

/* ---------------------------------------------------------------- Pesawat Komersial 3D + Kokpit + Jejak Mesin Jet */
const JET_METAL = stdMat("#cfd6de", 0.28, 0.72);
const JET_TRAIL = stdMat("#f2f8ff", 0.9);

export const AirlinerJetProp: React.FC<{
  p: Vec3;
  rotY?: number;
  bank?: number;
  s?: number;
  children?: React.ReactNode;
}> = ({ p, rotY = 0, bank = 0, s = 1, children }) => {
  return (
    <group position={p} rotation={[bank, rotY, 0]} scale={[s, s, s]}>
      {/* Badan pesawat memanjang di sumbu X (hidung ke -X agar melaju dari kanan ke kiri melewati Larry!) */}
      <P g={G.cyl(1.18, 1.18, 11.2, 22)} c="#f4efe4" o={2.0} position={[0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.sph(1.18, 18, 12)} c="#f4efe4" o={2.0} position={[-5.2, 0, 0]} scale={[1.65, 0.96, 0.96]} />
      <P g={G.cone(1.16, 3.6, 18)} c="#f4efe4" o={2.0} position={[7.8, 0.12, 0]} rotation={[0, 0, -Math.PI / 2]} />
      {/* Garis maskapai retro merah + biru tua */}
      <Box s={[12.4, 0.18, 2.39]} c="#cc382c" o={false} p={[0.3, -0.04, 0]} cast={false} />
      <Box s={[12.4, 0.12, 2.38]} c="#223e68" o={false} p={[0.3, -0.22, 0]} cast={false} />
      {/* Kokpit gelap terbuka di sisi depan (+Z) agar Pilot & Kopilot terlihat jelas melotot kaget! */}
      <Box s={[2.1, 0.78, 0.12]} c="#182230" o={1.4} p={[-4.55, 0.36, 1.14]} cast={false} />
      {/* Bingkai kaca kokpit */}
      <Box s={[2.22, 0.09, 0.16]} c="#e8e2d4" o={1.2} p={[-4.55, 0.76, 1.16]} />
      <Box s={[2.22, 0.09, 0.16]} c="#e8e2d4" o={1.2} p={[-4.55, -0.02, 1.16]} />
      {/* Deretan jendela penumpang */}
      {Array.from({ length: 10 }, (_, i) => (
        <Box key={i} s={[0.32, 0.38, 0.08]} c="#7cc4ee" o={1.0} p={[-2.2 + i * 0.76, 0.30, 1.16]} cast={false} />
      ))}
      {/* Sayap utama + mesin jet kembar + jejak uap kondensasi */}
      <Box s={[2.8, 0.16, 13.8]} c="#e6e0d4" o={2.0} p={[0.8, -0.35, 0]} r={[0, 0.18, 0]} />
      <P g={G.cyl(0.42, 0.38, 1.85, 16)} m={JET_METAL} o={1.6} position={[0.1, -0.82, 3.3]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.cyl(0.42, 0.38, 1.85, 16)} m={JET_METAL} o={1.6} position={[0.1, -0.82, -3.3]} rotation={[0, 0, Math.PI / 2]} />
      <P g={G.cyl(0.16, 0.32, 9.5, 10)} m={JET_TRAIL} o={false} position={[5.8, -0.82, 3.3]} rotation={[0, 0, Math.PI / 2]} cast={false} />
      <P g={G.cyl(0.16, 0.32, 9.5, 10)} m={JET_TRAIL} o={false} position={[5.8, -0.82, -3.3]} rotation={[0, 0, Math.PI / 2]} cast={false} />
      {/* Sirip ekor tinggi */}
      <Box s={[2.1, 3.1, 0.18]} c="#cc382c" o={2.0} p={[7.4, 1.65, 0]} r={[0, 0, -0.24]} />
      <Box s={[1.4, 0.14, 4.6]} c="#e6e0d4" o={1.6} p={[7.6, 0.35, 0]} />
      {/* Anak (Pilot & Kopilot) di dalam area kokpit */}
      {children}
    </group>
  );
};

/* ---------------------------------------------------------------- Properti Tangan 3D */
export const BbPelletGun: React.FC<{ p?: Vec3; r?: Vec3; s?: number; firing?: boolean }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, firing = false }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <Box s={[0.34, 0.11, 0.06]} c="#8a4e26" o={1.3} p={[-0.14, -0.02, 0]} r={[0, 0, -0.18]} />
    <P g={G.cyl(0.022, 0.024, 0.62, 10)} m={stdMat("#2c3038", 0.35, 0.78)} o={1.2} position={[0.26, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} />
    <Box s={[0.22, 0.05, 0.045]} c="#6a3a1c" o={1.1} p={[0.14, 0.0, 0]} />
    {firing && (
      <group position={[0.62, 0.03, 0]}>
        <P g={G.sph(0.11, 10, 8)} c="#fff068" o={false} cast={false} />
        <P g={G.cone(0.09, 0.28, 8)} c="#ff8c28" o={false} position={[0.12, 0, 0]} rotation={[0, 0, -Math.PI / 2]} cast={false} />
      </group>
    )}
  </group>
);

export const CbRadioHandset: React.FC<{ p?: Vec3; r?: Vec3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <Box s={[0.10, 0.16, 0.06]} c="#282c34" o={1.3} p={[0, 0, 0]} />
    <Box s={[0.07, 0.06, 0.015]} c="#687280" o={0.8} p={[0, 0.03, 0.035]} />
    <P g={G.cyl(0.008, 0.008, 0.22, 6)} m={stdMat("#cfd6de", 0.2, 0.8)} o={0.8} position={[0.03, 0.16, 0]} />
  </group>
);

export const ScissorsProp: React.FC<{ p?: Vec3; r?: Vec3; s?: number; open?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, open = 0.35 }) => {
  const steel = stdMat("#d8dee6", 0.2, 0.88);
  return (
    <group position={p} rotation={r} scale={[s, s, s]}>
      <Box s={[0.28, 0.028, 0.016]} m={steel} o={1.1} p={[0.12, 0.02, 0]} r={[0, 0, open]} />
      <Box s={[0.28, 0.028, 0.016]} m={steel} o={1.1} p={[0.12, -0.02, 0.012]} r={[0, 0, -open]} />
      <P g={G.tor(0.045, 0.012, 6, 12)} c="#d6382c" o={1.0} position={[-0.06, 0.04, 0]} />
      <P g={G.tor(0.045, 0.012, 6, 12)} c="#d6382c" o={1.0} position={[-0.06, -0.04, 0]} />
    </group>
  );
};

export const WaterJugProp: React.FC<{ p?: Vec3; r?: Vec3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <Box s={[0.20, 0.30, 0.18]} c="#d4ecfa" o={1.4} p={[0, 0, 0]} />
    <Box s={[0.19, 0.16, 0.17]} c="#68b6e6" o={false} p={[0, -0.06, 0]} cast={false} />
    <P g={G.cyl(0.036, 0.04, 0.06, 10)} c="#e04636" o={1.0} position={[0, 0.17, 0]} />
  </group>
);

export const SodaCanProp: React.FC<{ p?: Vec3; r?: Vec3 }> = ({ p = [0, 0, 0], r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <P g={G.cyl(0.042, 0.042, 0.13, 14)} c="#d8362e" o={1.2} />
    <P g={G.cyl(0.043, 0.043, 0.035, 14)} c="#f4efe4" o={false} cast={false} />
  </group>
);

export const ReporterMicProp: React.FC<{ p?: Vec3; r?: Vec3 }> = ({ p = [0, 0, 0], r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <P g={G.cyl(0.018, 0.015, 0.24, 10)} c="#262a32" o={1.1} position={[0, 0, 0]} />
    <Box s={[0.075, 0.075, 0.075]} c="#e83a2e" o={1.2} p={[0, 0.11, 0]} />
    <P g={G.sph(0.045, 10, 8)} c="#2a2e36" o={1.1} position={[0, 0.17, 0]} />
  </group>
);

export const RulebookProp: React.FC<{ p?: Vec3; r?: Vec3 }> = ({ p = [0, 0, 0], r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <Box s={[0.24, 0.30, 0.05]} c="#203c68" o={1.4} />
    <Box s={[0.21, 0.27, 0.056]} c="#f8f2e2" o={false} cast={false} />
  </group>
);

export const RetroCameraProp: React.FC<{ p?: Vec3; r?: Vec3; flash?: boolean }> = ({ p = [0, 0, 0], r = [0, 0, 0], flash = false }) => (
  <group position={p} rotation={r}>
    <Box s={[0.18, 0.12, 0.08]} c="#2c3038" o={1.3} />
    <P g={G.cyl(0.04, 0.042, 0.06, 12)} m={stdMat("#cfd6de", 0.25, 0.8)} o={1.1} position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} />
    {flash && <P g={G.sph(0.16, 10, 8)} c="#fffbe0" o={false} position={[0.06, 0.09, 0.05]} cast={false} />}
  </group>
);

export const ElectricSpark3D: React.FC<{ p: Vec3; f: number }> = ({ p, f }) => {
  const sc = 0.75 + 0.55 * Math.abs(Math.sin(f * 2.1));
  return (
    <group position={p} scale={[sc, sc, sc]} rotation={[0, 0, f * 0.6]}>
      {[0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6].map((a, i) => (
        <Box key={i} s={[0.68, 0.075, 0.075]} c={i % 2 ? "#6ee6ff" : "#fff878"} o={false} p={[Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0]} r={[0, 0, a]} cast={false} />
      ))}
      <P g={G.sph(0.22, 10, 8)} c="#e8fcff" o={false} cast={false} />
    </group>
  );
};

/* ---------------------------------------------------------------- HUD SVG Murni (Nol Tofu!) */
export const AltimeterHud: React.FC<{ meters: number; tempC: number; warning?: boolean }> = ({ meters, tempC, warning = false }) => {
  const txt = `${Math.round(meters).toLocaleString("id-ID")} M`;
  return (
    <div
      style={{
        position: "absolute",
        top: 122,
        left: 36,
        padding: "14px 24px",
        borderRadius: 18,
        background: "rgba(18, 24, 38, 0.84)",
        border: `4px solid ${warning ? "#ff5242" : "#ffd35a"}`,
        boxShadow: "0 8px 0 rgba(16, 12, 10, 0.55)",
        fontFamily: "Inter, Arial Black, sans-serif",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        gap: 14,
      }}
    >
      <svg width="36" height="44" viewBox="0 0 36 44">
        <path d="M18 4 L32 20 L23 20 L23 40 L13 40 L13 20 L4 20 Z" fill={warning ? "#ff5242" : "#ffd35a"} stroke="#18120e" strokeWidth="2.5" />
      </svg>
      <div>
        <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1.5, color: warning ? "#ff988a" : "#ffe296" }}>KETINGGIAN</div>
        <div style={{ fontSize: 46, fontWeight: 900, lineHeight: 1.0 }}>{txt}</div>
        <div style={{ fontSize: 22, fontWeight: 800, color: tempC <= 0 ? "#8ce0ff" : "#d8f0c8", marginTop: 2 }}>SUHU {Math.round(tempC)}°C</div>
      </div>
    </div>
  );
};

export const RadarHud: React.FC<{ f: number }> = ({ f }) => {
  const deg = (f * 9) % 360;
  const blink = Math.floor(f / 6) % 2 === 0;
  return (
    <div
      style={{
        position: "absolute",
        top: 295,
        right: 36,
        width: 260,
        padding: "12px 14px",
        borderRadius: 18,
        background: "rgba(6, 26, 14, 0.88)",
        border: "4px solid #48f07a",
        boxShadow: "0 8px 0 rgba(8, 16, 10, 0.6)",
        fontFamily: "Courier New, monospace",
        color: "#5aff86",
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: 1 }}>RADAR LONG BEACH</div>
      <svg width="170" height="170" viewBox="0 0 170 170" style={{ display: "block", margin: "6px auto" }}>
        <circle cx="85" cy="85" r="76" fill="#04180c" stroke="#48f07a" strokeWidth="3" />
        <circle cx="85" cy="85" r="50" fill="none" stroke="rgba(72,240,122,0.35)" strokeWidth="2" />
        <circle cx="85" cy="85" r="24" fill="none" stroke="rgba(72,240,122,0.35)" strokeWidth="2" />
        <line x1="85" y1="9" x2="85" y2="161" stroke="rgba(72,240,122,0.28)" strokeWidth="2" />
        <line x1="9" y1="85" x2="161" y2="85" stroke="rgba(72,240,122,0.28)" strokeWidth="2" />
        <line x1="85" y1="85" x2="85" y2="12" stroke="#6aff98" strokeWidth="4" transform={`rotate(${deg} 85 85)`} />
        <circle cx="114" cy="58" r={blink ? 9 : 6} fill="#ff3c32" stroke="#fff" strokeWidth="2" />
      </svg>
      <div style={{ fontSize: 19, fontWeight: 900, color: blink ? "#ff5248" : "#ffe066" }}>OBJEK: KURSI TAMAN!</div>
    </div>
  );
};

export const ElectricZapOverlay: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0.01) return null;
  const op = Math.max(0, Math.min(1, Math.sin(Math.min(1, k) * Math.PI) * 1.4));
  const sc = 0.72 + 0.36 * Math.sin(Math.min(1, k * 2.5) * Math.PI * 0.6);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: op }}>
      <AbsoluteFill style={{ background: "rgba(130, 230, 255, 0.28)" }} />
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <g transform={`translate(540, 490) scale(${sc.toFixed(3)})`}>
          <polygon
            points="0,-138 38,-72 114,-108 76,-34 156,-8 82,28 122,94 42,64 12,136 -28,68 -108,98 -72,32 -152,2 -76,-34 -112,-104 -36,-70"
            fill="#66e6ff"
            stroke="#161420"
            strokeWidth="12"
            strokeLinejoin="round"
          />
          <text x="0" y="24" textAnchor="middle" fontFamily="Inter, Arial Black, sans-serif" fontWeight="900" fontSize="82" fill="#ffe638" stroke="#161420" strokeWidth="10" paintOrder="stroke">
            BZZZT!
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const CameraFlashOverlay: React.FC<{ strength: number }> = ({ strength }) =>
  strength > 0.02 ? <AbsoluteFill style={{ pointerEvents: "none", background: `rgba(255,252,238,${(strength * 0.55).toFixed(3)})` }} /> : null;
