/* Overlay & efek layar Hacker Gagal: glitch deterministik per frame, HUD GAGAL, stempel DITOLAK, panel WA, BERHASIL: 0 */
import React from "react";

const rnd = (a: number, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const F = "Inter, sans-serif";

/** pembungkus glitch CSS: t = frame sejak penolakan (0..~6). Deterministik, aman di Colab. */
export const GlitchWrap: React.FC<{ t: number; amp?: number; children: React.ReactNode }> = ({ t, amp = 1, children }) => {
  if (t < 0 || t > 6) return <>{children}</>;
  const dx = (rnd(t, 1) - 0.5) * 34 * amp * (1 - t / 7), dy = (rnd(t, 2) - 0.5) * 12 * amp * (1 - t / 7);
  const filter = t < 2 ? "invert(1) hue-rotate(180deg) contrast(1.25)" : t % 2 === 0 ? "saturate(1.5) contrast(1.12)" : "hue-rotate(35deg)";
  return <div style={{ position: "absolute", inset: 0, transform: `translate(${dx}px, ${dy}px) scale(1.02)`, filter }}>{children}</div>;
};

/** pil penghitung GAGAL: kuning → oranye → merah, bergetar bila ≥40 */
export const HudGagal: React.FC<{ n: number; since: number; f: number }> = ({ n, since, f }) => {
  const col = n >= 40 ? "#ff4a4a" : n >= 20 ? "#ff9a3a" : "#ffd84a";
  const pop = since >= 0 && since < 12 ? 1 + 0.3 * Math.sin((since / 12) * Math.PI) : 1;
  const shake = n >= 40 ? (rnd(f, 3) - 0.5) * 7 : 0;
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", fontFamily: F }}>
      <div style={{ transform: `translate(${shake}px, ${shake * 0.6}px) scale(${pop})`, padding: "6px 34px", borderRadius: 40, border: "4px solid #1a0d0d", background: "rgba(20,10,16,0.82)", color: col, fontSize: 64, fontWeight: 900, letterSpacing: 2, textShadow: `0 0 18px ${col}88` }}>GAGAL: {n}</div>
    </div>
  );
};

/** stempel DITOLAK menghantam layar (hanya di percobaan penting) */
export const StempelDenied: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0 || t > 34) return null;
  const k = Math.min(1, t / 6), sc = 2.2 - 1.2 * k, op = t > 26 ? 1 - (t - 26) / 8 : 1;
  const sh = t < 10 ? (rnd(t, 5) - 0.5) * 16 * (1 - t / 10) : 0;
  return (
    <div style={{ position: "absolute", top: 560, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: op, transform: `translate(${sh}px, ${sh}px) scale(${sc}) rotate(-8deg)` }}>
      <div style={{ padding: "4px 36px", border: "10px solid #e22", borderRadius: 18, color: "#e22", fontFamily: F, fontWeight: 900, fontSize: 112, letterSpacing: 4, background: "rgba(255,255,255,0.12)" }}>DITOLAK</div>
    </div>
  );
};

/** panel WhatsApp keluarga (teks saja, tanpa suara/logo asli) */
const CHAT: [number, string, boolean][] = [
  [0, "kode rahasia: ayam123!", true],
  [14, "Dimas, ini apa nak? 😮", false],
  [30, "Tante: kok kirim password ke grup?", false],
  [48, "Om Budi: wifi siapa itu?", false],
];
export const WaPanel: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0) return null;
  return (
    <div style={{ position: "absolute", top: 1010, right: 28, width: 400, fontFamily: F, filter: "drop-shadow(0 8px 18px rgba(0,0,0,0.5))", transform: `translateY(${Math.max(0, 1 - t / 8) * -40}px)`, opacity: Math.min(1, t / 6) }}>
      <div style={{ background: "#1f6f5c", color: "#fff", fontWeight: 800, fontSize: 26, padding: "10px 16px", borderRadius: "18px 18px 0 0" }}>Grup Keluarga Besar</div>
      <div style={{ background: "#e9e2d4", padding: 14, borderRadius: "0 0 18px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
        {CHAT.filter(([a]) => t >= a).map(([a, txt, me], i) => {
          const k = Math.min(1, (t - a) / 6);
          return <div key={i} style={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: 400, padding: "10px 16px", borderRadius: 16, background: me ? "#cdeea8" : "#fff", color: "#222", fontSize: 23, fontWeight: 600, transform: `scale(${0.7 + 0.3 * k})`, opacity: k }}>{txt}</div>;
        })}
      </div>
    </div>
  );
};

/** callback akhir: BERHASIL: 0 */
export const BerhasilNol: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0) return null;
  const k = Math.min(1, t / 10);
  return (
    <div style={{ position: "absolute", top: 520, left: 0, right: 0, textAlign: "center", fontFamily: F, fontWeight: 900, fontSize: 100, color: "#7dff9a", WebkitTextStroke: "7px #0b2a14", paintOrder: "stroke", transform: `scale(${0.6 + 0.4 * k}) rotate(-3deg)`, opacity: k }}>BERHASIL: 0</div>
  );
};
