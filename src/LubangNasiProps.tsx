/* ================================================================== */
/* Properti 3D, tekstur kanvas, dan HUD untuk video Shorts            */
/* "KABUR LEWAT LUBANG 15 CM" (Choi Gap-bok, Korea Selatan 2012)      */
/* ================================================================== */
import React from "react";
import { G } from "./three/toon";
import { retroMat } from "./three/retroMat";
import { P, Box, Tex, rnd, sweep, grain } from "./UjiGayaRetro";
import { Pillow, Sign } from "./three/retroProps";
import { DF } from "./PratinjauKotak";

export type Vec3 = [number, number, number];

/* ---------------------------------------------------------------- tekstur kanvas prosedural */
export const drawCellWall: DF = (c, w, h) => {
  c.fillStyle = "#8a929c";
  c.fillRect(0, 0, w, h);
  sweep(c, w, h, "#9aa2ac", 34, 4);
  c.strokeStyle = "rgba(42,48,58,0.34)";
  c.lineWidth = 4;
  for (let y = 0; y < h; y += 76) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    const off = (Math.floor(y / 76) % 2) * 84;
    for (let x = off; x < w; x += 168) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 76); c.stroke();
    }
  }
  const r = rnd(91);
  c.strokeStyle = "rgba(35,38,46,0.45)";
  c.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    let x = r() * w, y = r() * h;
    c.beginPath(); c.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += (r() - 0.5) * 48; y += r() * 34; c.lineTo(x, y); }
    c.stroke();
  }
  grain(c, w, h, 0.14, 13);
};

export const drawTileFloor: DF = (c, w, h) => {
  c.fillStyle = "#948e84";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(48,44,40,0.28)";
  c.lineWidth = 3;
  for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  grain(c, w, h, 0.12, 19);
};

export const drawClock5: DF = (c, w, h) => {
  c.fillStyle = "#f6f0dc";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#22160f";
  c.lineWidth = 10;
  c.beginPath(); c.arc(w / 2, h / 2, w * 0.44, 0, 7); c.stroke();
  c.fillStyle = "#22160f";
  c.font = "bold 22px Georgia";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    c.fillText(String(i), w / 2 + Math.cos(a) * w * 0.33, h / 2 + Math.sin(a) * h * 0.33);
  }
  // 05:00 subuh
  c.lineWidth = 7; c.lineCap = "round";
  c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2, h * 0.2); c.stroke();
  const ha = (5 / 12) * Math.PI * 2 - Math.PI / 2;
  c.lineWidth = 10;
  c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(ha) * w * 0.24, h / 2 + Math.sin(ha) * h * 0.24); c.stroke();
};

export const drawCctvScreen: DF = (c, w, h) => {
  c.fillStyle = "#0e2214";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#36d868";
  c.lineWidth = 3;
  c.strokeRect(8, 8, w - 16, h - 16);
  c.strokeStyle = "rgba(70,240,120,0.45)";
  for (let x = 44; x < w - 30; x += 28) { c.beginPath(); c.moveTo(x, 38); c.lineTo(x, h - 42); c.stroke(); }
  c.beginPath(); c.arc(w * 0.5, h * 0.62, 26, 0, 7); c.stroke();
  c.fillStyle = "#48f078";
  c.font = "bold 20px monospace";
  c.fillText("CAM-04 SEL", 18, 30);
  c.fillText("05:00:12", 18, h - 18);
  for (let y = 0; y < h; y += 6) { c.fillStyle = "rgba(0,0,0,0.22)"; c.fillRect(0, y, w, 2); }
};

export const drawCalendar2012 = (torn: boolean): DF => (c, w, h) => {
  c.fillStyle = "#f7f0dc";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#c8382c";
  c.fillRect(0, 0, w, h * 0.26);
  c.fillStyle = "#fff8e8";
  c.font = "bold 36px Georgia";
  c.textAlign = "center";
  c.fillText("SEPT 2012", w / 2, h * 0.18);
  c.fillStyle = "#2c2218";
  c.font = "bold 20px Georgia";
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 7; col++) {
      const d = r * 7 + col + 1;
      if (d > 28) continue;
      if (torn && r === 3 && col >= 3) continue;
      c.fillText(String(d), 24 + col * 34, h * 0.40 + r * 38);
    }
  }
  c.strokeStyle = "#c8382c";
  c.lineWidth = 4;
  c.beginPath(); c.arc(24 + 5 * 34, h * 0.40 + 2 * 38 - 6, 17, 0, 7); c.stroke();
  if (torn) {
    c.fillStyle = "#8a5a32";
    c.beginPath(); c.moveTo(w * 0.56, h); c.lineTo(w, h * 0.60); c.lineTo(w, h); c.closePath(); c.fill();
  }
  grain(c, w, h, 0.1, 43);
};

/* ---------------------------------------------------------------- properti 3D khusus */
export const OintmentTube: React.FC<{ p?: Vec3; r?: Vec3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <P g={G.cyl(0.036, 0.044, 0.19, 12)} c="#f4f8f4" position={[0, 0.095, 0]} o={1.2} />
    <P g={G.cyl(0.039, 0.042, 0.07, 12)} c="#2f9a5a" position={[0, 0.10, 0]} o={0.6} cast={false} />
    <P g={G.cyl(0.018, 0.022, 0.035, 10)} c="#207842" position={[0, 0.205, 0]} o={1} />
  </group>
);

export const RiceTrayProp: React.FC<{ p?: Vec3; r?: Vec3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    {/* Nampan baja tahan karat */}
    <Box s={[0.42, 0.03, 0.28]} c="#c2cad4" p={[0, 0.015, 0]} o={1.2} />
    <Box s={[0.44, 0.045, 0.02]} c="#98a2ae" p={[0, 0.025, 0.14]} o={0.8} />
    <Box s={[0.44, 0.045, 0.02]} c="#98a2ae" p={[0, 0.025, -0.14]} o={0.8} />
    {/* Mangkuk nasi putih penuh */}
    <P g={G.cyl(0.085, 0.062, 0.068, 14)} c="#d8dfe8" position={[-0.09, 0.06, 0.02]} o={1.2} />
    <P g={G.sph(0.080, 12, 8)} c="#fffdf6" position={[-0.09, 0.095, 0.02]} scale={[1, 0.55, 1]} o={0.9} cast={false} />
    {/* Mangkuk sup / kimchi merah */}
    <P g={G.cyl(0.072, 0.056, 0.055, 14)} c="#d8dfe8" position={[0.095, 0.052, 0.02]} o={1.2} />
    <P g={G.cyl(0.064, 0.064, 0.015, 12)} c="#d8422a" position={[0.095, 0.078, 0.02]} o={false} cast={false} />
    {/* Sendok logam */}
    <Box s={[0.16, 0.012, 0.022]} c="#e4ebf2" p={[0.02, 0.036, -0.08]} r={[0, 0.12, 0]} o={0.7} />
  </group>
);

export const CellCot: React.FC<{
  p: Vec3;
  pil1?: number; // 0..1: 1 = tersusun di ranjang
  pil2?: number;
  blanketCover?: number; // 0 = terlipat di ujung, 1 = menutupi bantal umpan
  blanketPulled?: number; // 0..1: ditarik polisi saat geger
}> = ({ p, pil1 = 1, pil2 = 1, blanketCover = 1, blanketPulled = 0 }) => (
  <group position={p}>
    <Box s={[1.65, 0.12, 0.85]} c="#444c58" p={[0, 0.24, 0]} />
    {[[-0.75, -0.35], [0.75, -0.35], [-0.75, 0.35], [0.75, 0.35]].map(([x, z], i) => (
      <Box key={i} s={[0.07, 0.24, 0.07]} c="#323842" p={[x, 0.12, z]} />
    ))}
    <Box s={[1.56, 0.14, 0.78]} c="#d8d4c8" p={[0, 0.36, 0]} o={1.4} />
    {pil1 > 0.01 && <Pillow p={[-0.45, 0.49 + (1 - pil1) * 0.55, 0]} r={[0, 0.1, (1 - pil1) * 0.5]} />}
    {pil2 > 0.01 && <Pillow p={[0.12, 0.49 + (1 - pil2) * 0.65, 0.04]} r={[0, -0.15, -(1 - pil2) * 0.5]} />}
    {blanketPulled < 0.05 ? (
      <group position={[0.05 + (1 - blanketCover) * 0.42, 0.52, 0]} scale={[0.35 + 0.65 * blanketCover, 1, 1]}>
        <Box s={[1.15, 0.22, 0.72]} c="#3f628a" p={[0, 0, 0]} o={1.6} />
        <Box s={[1.16, 0.04, 0.74]} c="#d8e4f0" p={[0, 0.10, 0]} o={0.6} cast={false} />
      </group>
    ) : (
      <Box
        s={[0.58, 0.30, 0.72]}
        c="#3f628a"
        p={[0.15 + 0.55 * blanketPulled, 0.54 + 0.25 * Math.sin(Math.PI * blanketPulled), 0.15 * blanketPulled]}
        r={[0.35 * blanketPulled, 0.2 * blanketPulled, -0.5 * blanketPulled]}
        o={1.6}
      />
    )}
  </group>
);

export const CellDoorWithSlot: React.FC<{
  p: Vec3;
  slotH?: number;
  slotLabel?: string;
  bars?: boolean;
  openFlap?: boolean;
}> = ({ p, slotH = 0.28, slotLabel = "15 CM", bars = true, openFlap = true }) => (
  <group position={p}>
    <Box s={[0.14, 2.5, 0.16]} c="#2c323c" p={[-0.78, 1.25, 0]} />
    <Box s={[0.14, 2.5, 0.16]} c="#2c323c" p={[0.78, 1.25, 0]} />
    <Box s={[1.7, 0.16, 0.16]} c="#2c323c" p={[0, 2.48, 0]} />
    <Box s={[0.42, slotH + 0.18, 0.12]} c="#485262" p={[-0.50, (slotH + 0.18) / 2, 0]} />
    <Box s={[0.42, slotH + 0.18, 0.12]} c="#485262" p={[0.50, (slotH + 0.18) / 2, 0]} />
    <Box s={[0.62, 0.12, 0.12]} c="#485262" p={[0, 0.06, 0]} />
    <Box s={[0.64, 0.04, 0.15]} c="#e8b838" p={[0, 0.12 + slotH, 0]} o={1.2} />
    <Box s={[0.64, 0.04, 0.15]} c="#e8b838" p={[0, 0.12, 0]} o={1.2} />
    {openFlap && <Box s={[0.60, 0.04, slotH]} c="#5a6474" p={[0, 0.10, slotH / 2 + 0.06]} o={1.1} />}
    <Box s={[1.44, 0.72 - slotH, 0.12]} c="#485262" p={[0, 0.14 + slotH + (0.72 - slotH) / 2, 0]} />
    {bars ? (
      <>
        {[-0.55, -0.33, -0.11, 0.11, 0.33, 0.55].map((x) => (
          <P key={x} g={G.cyl(0.025, 0.025, 1.55, 10)} c="#262c36" position={[x, 1.65, 0]} o={1.2} />
        ))}
        <Box s={[1.44, 0.08, 0.08]} c="#2c323c" p={[0, 1.65, 0]} />
      </>
    ) : (
      <>
        <Box s={[1.44, 0.72, 0.12]} c="#525c6c" p={[0, 1.24, 0]} />
        <Box s={[1.44, 0.44, 0.12]} c="#525c6c" p={[0, 2.24, 0]} />
        <Box s={[0.42, 0.44, 0.12]} c="#525c6c" p={[-0.51, 1.82, 0]} />
        <Box s={[0.42, 0.44, 0.12]} c="#525c6c" p={[0.51, 1.82, 0]} />
        <Box s={[0.64, 0.04, 0.15]} c="#2c323c" p={[0, 2.02, 0]} />
        <Box s={[0.64, 0.04, 0.15]} c="#2c323c" p={[0, 1.62, 0]} />
      </>
    )}
    <Sign p={[0, bars ? 0.18 + slotH + 0.22 : 1.38, 0.08]} w={0.76} h={0.22} txt={slotLabel} font="bold 64px Impact" bg="#f4c430" fg="#1c1410" />
  </group>
);

export const ShortsProp: React.FC<{ p: Vec3; r?: Vec3; s?: number }> = ({ p, r = [0.2, 0.3, 0.65], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <Box s={[0.32, 0.22, 0.14]} c="#2b384c" p={[0, 0.08, 0]} o={1.4} />
    <Box s={[0.13, 0.18, 0.13]} c="#2b384c" p={[-0.09, -0.08, 0]} o={1.2} />
    <Box s={[0.13, 0.18, 0.13]} c="#2b384c" p={[0.09, -0.08, 0]} o={1.2} />
  </group>
);

export const PoliceHelicopter: React.FC<{ p: Vec3; rotY?: number; s?: number; f?: number }> = ({ p, rotY = 0, s = 1, f = 0 }) => (
  <group position={p} rotation={[0.08, rotY, -0.06]} scale={[s, s, s]}>
    <P g={G.sph(1.0, 20, 14)} c="#294880" scale={[1.65, 0.92, 0.92]} o={1.5} />
    <P g={G.sph(0.88, 18, 12)} c="#7ac8f4" position={[-0.55, 0.12, 0]} scale={[1.0, 0.72, 0.85]} o={1.2} />
    <Sign p={[0.15, -0.06, 0.92]} w={1.15} h={0.32} txt="POLICE" font="bold 56px Impact" bg="#f6f2e2" fg="#1a2c4e" />
    <Box s={[2.3, 0.22, 0.22]} c="#f4f2ea" p={[2.15, 0.1, 0]} />
    <Box s={[0.28, 0.85, 0.12]} c="#d9382e" p={[3.25, 0.34, 0]} r={[0, 0, -0.24]} />
    <P g={G.cyl(0.08, 0.1, 0.45, 10)} c="#22262e" position={[0, 0.96, 0]} />
    <group position={[0, 1.18, 0]} rotation={[0, f * 0.85, 0]}>
      <Box s={[4.2, 0.05, 0.16]} c="#2c3038" p={[0, 0, 0]} />
      <Box s={[0.16, 0.05, 4.2]} c="#2c3038" p={[0, 0, 0]} />
    </group>
    <Box s={[2.2, 0.07, 0.07]} c="#2a2e36" p={[0, -1.02, 0.65]} />
    <Box s={[2.2, 0.07, 0.07]} c="#2a2e36" p={[0, -1.02, -0.65]} />
    {[-0.55, 0.55].map((x) => (
      <React.Fragment key={x}>
        <Box s={[0.07, 0.45, 0.07]} c="#2a2e36" p={[x, -0.80, 0.55]} r={[0.25, 0, 0]} />
        <Box s={[0.07, 0.45, 0.07]} c="#2a2e36" p={[x, -0.80, -0.55]} r={[-0.25, 0, 0]} />
      </React.Fragment>
    ))}
  </group>
);

export const RamenPotStove: React.FC<{ p: Vec3; f?: number }> = ({ p, f = 0 }) => (
  <group position={p}>
    <Box s={[0.62, 0.12, 0.46]} c="#4c525c" p={[0, 0.06, 0]} />
    <P
      g={G.cyl(0.16 + 0.015 * Math.sin(f * 0.8), 0.18, 0.05, 14)}
      m={retroMat({ color: "#48c0ff", emissive: "#38a8ff", ei: 1.5 })}
      position={[0, 0.14, 0]}
      o={false}
      cast={false}
    />
    <P g={G.cyl(0.19, 0.16, 0.19, 16)} c="#e0b848" position={[0, 0.25, 0]} o={1.3} />
    <P g={G.cyl(0.175, 0.175, 0.02, 16)} c="#f4c852" position={[0, 0.34, 0]} o={false} cast={false} />
    {[0, 1, 2].map((i) => {
      const cy = ((f * 0.02 + i * 0.33) % 1);
      const y = 0.42 + cy * 0.46;
      const x = Math.sin(cy * 6 + i * 2) * 0.08;
      const r = 0.045 + cy * 0.05;
      return (
        <P
          key={i}
          g={G.sph(r, 10, 8)}
          m={retroMat({ color: "#fff8ee", emissive: "#fff4e4", ei: 0.45 })}
          position={[x, y, 0]}
          o={false}
          cast={false}
        />
      );
    })}
  </group>
);

export const WaterDispenser: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[0.56, 1.05, 0.52]} c="#e8ecf0" p={[0, 0.52, 0]} />
    <Box s={[0.38, 0.26, 0.05]} c="#b8c4d0" p={[0, 0.68, 0.25]} />
    <Box s={[0.06, 0.08, 0.08]} c="#d8382e" p={[-0.08, 0.72, 0.29]} />
    <Box s={[0.06, 0.08, 0.08]} c="#2d74c8" p={[0.08, 0.72, 0.29]} />
    <P g={G.cyl(0.21, 0.22, 0.52, 16)} c="#84c8f2" position={[0, 1.32, 0]} o={1.3} />
    <P g={G.cyl(0.09, 0.18, 0.12, 14)} c="#6ab4e6" position={[0, 1.62, 0]} o={1.1} />
  </group>
);

/* ---------------------------------------------------------------- HUD 2D (inline SVG, bebas tofu!) */
export const StopwatchHud: React.FC<{ sec: number; highlight?: boolean }> = ({ sec, highlight = false }) => {
  const s = Math.max(0, Math.min(34, Math.floor(sec)));
  const txt = `00:${String(s).padStart(2, "0")}`;
  return (
    <div style={{ position: "absolute", top: 200, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 18,
        background: highlight ? "#c82e24" : "#181410",
        border: `8px solid ${highlight ? "#fff4c8" : "#f4c430"}`,
        borderRadius: 24, padding: "14px 40px",
        boxShadow: "0 12px 0 rgba(0,0,0,0.45)",
      }}>
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="13" r="8" stroke={highlight ? "#fff4c8" : "#f4c430"} strokeWidth="2.6" />
          <path d="M12 9V13L15 15M9 2H15" stroke={highlight ? "#fff4c8" : "#f4c430"} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 82, color: highlight ? "#fff4c8" : "#ffd850", letterSpacing: 4, lineHeight: 1 }}>
          {txt}
        </span>
      </div>
    </div>
  );
};

export const ChaseHud: React.FC<{ day: number; scale?: number }> = ({ day, scale = 1 }) => (
  <div style={{ position: "absolute", top: 205, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
    <div style={{
      transform: `scale(${scale})`,
      background: "#f8efd6", border: "10px solid #22160f", borderRadius: 24,
      padding: "18px 46px", textAlign: "center", boxShadow: "0 12px 0 rgba(34,22,15,0.4)",
    }}>
      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 32, color: "#c8382e", letterSpacing: 3 }}>
        BURON HARI KE-{day} · MIRYANG
      </div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 102, color: "#22160f", lineHeight: 1.02 }}>
        400 POLISI
      </div>
    </div>
  </div>
);

export const ApologyNoteHud: React.FC<{ opacity: number }> = ({ opacity }) => {
  if (opacity <= 0.01) return null;
  return (
    <div style={{ position: "absolute", top: 225, right: 56, opacity, transform: `rotate(2deg) scale(${0.92 + 0.08 * opacity})`, pointerEvents: "none" }}>
      <div style={{
        background: "#fbf4de", border: "6px solid #22160f", borderRadius: 12,
        padding: "18px 26px", maxWidth: 420, boxShadow: "0 10px 0 rgba(0,0,0,0.38)",
        fontFamily: "Georgia, serif", fontSize: 28, fontWeight: 700, color: "#22160f", lineHeight: 1.32,
      }}>
        "Maafkan saya, Pak.<br />Saya cuma difitnah."
        <div style={{ fontSize: 22, color: "#9a2a20", marginTop: 8, fontFamily: "Inter, sans-serif", fontWeight: 900 }}>— Choi Gap-bok</div>
      </div>
    </div>
  );
};

export const ZzzOverlay: React.FC<{ phase: number }> = ({ phase }) => {
  const bob = (k: number) => Math.sin(phase * 0.14 + k * 2.1) * 14;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {[
        { x: 248, y: 660, s: 52, k: 0 },
        { x: 516, y: 640, s: 58, k: 1 },
        { x: 786, y: 675, s: 50, k: 2 },
      ].map((z, i) => (
        <div key={i} style={{
          position: "absolute", left: z.x, top: z.y + bob(z.k),
          fontFamily: "Anton, Impact, sans-serif", fontSize: z.s, color: "#e6f2ff",
          WebkitTextStroke: "4px #182238", paintOrder: "stroke",
          transform: "rotate(-10deg)", opacity: 0.94,
        }}>
          Zzz
        </div>
      ))}
    </div>
  );
};
