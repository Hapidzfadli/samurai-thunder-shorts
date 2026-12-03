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
  at("s01_hook", 0.35),    // 01: Hook close-up lubang 15 CM + judul
  at("s02_profil", 0.50),  // 02: Choi peregangan yoga di dalam sel Blender
  at("s03_salep", 0.65),   // 03: Serah-terima tube salep lewat lubang 15 CM
  at("s04_tidur", 0.06),   // 04: TRANSISI LORONG MULUS (Sel -> APAR & papan -> Pos Jaga!)
  at("s04_tidur", 0.55),   // 05: 3 polisi tertidur pulas 05:00 + 2 CRT CCTV + Zzz
  at("s05_umpan", 0.36),   // 06: Menyusun 2 bantal umpan di kasur Blender
  at("s05_umpan", 0.78),   // 07: Melumuri bahu & kepala dengan salep berkilau
  at("s06_merayap", 0.60), // 08: Merayap horizontal menembus partisi 15 CM nyata
  at("s07_lolos", 0.28),   // 09: Pinggul nyangkut, meringis berkeringat
  at("s07_lolos", 0.64),   // 10: Celana lepas di dalam sel + meluncur keluar ke lorong!
  at("s08_jinjit", 0.14),  // 11: TRACKING SHOT LORONG (Choi berjinjit lewat APAR menuju Pos Jaga!)
  at("s08_jinjit", 0.56),  // 12: Berjinjit tepat di depan 3 polisi yang mendengkur
  at("s09_geger", 0.68),   // 13: Pagi sirine merah di sel SAMA, Polisi 1 & 3 kaget!
  at("s10_buru", 0.55),    // 14: Helikopter polisi di bukit pinus Miryang + HUD 400 POLISI
  at("s11_ramen", 0.78),   // 15: Gubuk Pak Lee Blender (rak onggi, kalender robek, Pak Lee kaget)
  at("s12_atap", 0.25),    // 16: Atap Miryang Blender (AC outdoor, dispenser, kardus)
  at("s12_atap", 0.72),    // 17: Kardus diangkat -> Choi angkat tangan diapit 2 polisi
  at("s13_epilog", 0.65),  // 18: Sel Khusus 11 CM Blender + 3 polisi melotot minum kopi!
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
