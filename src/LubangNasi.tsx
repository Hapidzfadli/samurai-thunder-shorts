/* Komposisi utuh "KABUR LEWAT LUBANG 15 CM" (Choi Gap-bok, Korea Selatan 2012):
 * menggabungkan KompleksLubangNasi (dunia 3D satu-shot 8 zona + HUD) + Audio Master +
 * Watermark PZClip + SubtitelLubangNasi + PratinjauLubangNasiVideo (18 frame kunci QA). */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { KompleksLubangNasi, LUBANG_NASI_FRAMES } from "./KompleksLubangNasi";
import { Watermark } from "./Watermark";
import { SubtitelLubangNasi } from "./SubtitelLubangNasi";
import timing from "./lubang_nasi_timing.json";

type Span = { from: number; to: number };
const S = timing.scenes as Record<string, Span>;
const at = (name: string, frac: number) => Math.round(S[name].from + (S[name].to - S[name].from) * frac);

export const LubangNasi: React.FC<{ withAudio?: boolean }> = ({ withAudio = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {withAudio && <Audio src={staticFile("audio/lubang_nasi_master.mp3")} />}
    <KompleksLubangNasi />
    <Watermark />
    <SubtitelLubangNasi />
  </AbsoluteFill>
);

/** 18 frame kunci aksi mencakup seluruh 13 adegan & semua beat penting untuk QA still lokal */
export const LUBANG_NASI_PICKS: number[] = [
  at("s01_hook", 0.16),    // 01: Hook — Polisi 1 jalan bawa nampan nasi 3D (POV koridor samping!)
  at("s01_hook", 0.56),    // 02: Hook — Polisi 1 jongkok dorong nampan nasi masuk lubang 15 CM & tangan Choi menerima!
  at("s02_profil", 0.45),  // 03: Yoga di dalam sel (POV 3/4 samping)
  at("s03_salep", 0.56),   // 04: POV koridor samping — Polisi 1 jongkok dorong tube salep
  at("s04_tidur", 0.12),   // 05: Glide koridor lebar lewat Sel 04 -> APAR & papan pengumuman
  at("s04_tidur", 0.58),   // 06: High-angle Pos Jaga — 3 polisi tidur + Zzz
  at("s05_umpan", 0.10),   // 07: Choi PEGANG BANTAL 1 berjalan ke kasur!
  at("s05_umpan", 0.78),   // 08: Choi BERJALAN menuju lubang 15 CM!
  at("s05_umpan", 0.94),   // 09: Choi berlutut & memasukkan kepala ke celah 15 CM!
  at("s06_merayap", 0.60), // 10: Low-angle lantai — merayap horizontal 00:09
  at("s07_lolos", 0.64),   // 11: Celana lepas + POP meluncur keluar ke lorong 00:28
  at("s08_jinjit", 0.36),  // 12: Tracking shot — berjinjit lewat depan 3 polisi tidur
  at("s08_jinjit", 0.77),  // 13: KABUR JENDELA 1 — Choi memanjat kusen jendela terbuka berlatar bulan!
  at("s08_jinjit", 0.91),  // 14: KABUR JENDELA 2 — Choi melompat menembus jendela ke malam!
  at("s09_geger", 0.68),   // 15: Pagi sirine merah di sel yang sama
  at("s11_ramen", 0.44),   // 16: Choi berjalan & menyobek pojok kalender SEPT 2012
  at("s12_atap", 0.20),    // 17: High-wide atap apartemen Miryang (AC, dispenser, kardus)
  at("s13_epilog", 0.70),  // 18: Sel 11 CM — 3 polisi melotot mengangkat & menyeruput kopi!
];

export const PratinjauLubangNasiVideo: React.FC = () => {
  const i = useCurrentFrame();
  const pick = LUBANG_NASI_PICKS[Math.min(i, LUBANG_NASI_PICKS.length - 1)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <LubangNasi withAudio={false} />
      </Sequence>
      <div style={{
        position: "absolute", top: 20, left: 20,
        fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900,
        color: "#0f0", textShadow: "0 2px 4px #000",
      }}>
        #{String(i + 1).padStart(2, "0")} f{pick}
      </div>
    </AbsoluteFill>
  );
};

export { LUBANG_NASI_FRAMES };
