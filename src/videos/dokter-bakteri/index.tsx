/* ================================================================== */
/* Komposisi Shorts 60 fps "DOKTER MINUM BAKTERI?"                    */
/* Kisah nyata Dr. Barry Marshall (1984 → Hadiah Nobel Kedokteran 2005)*/
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, atSceneOf, buildWordTrack } from "../../engine";
import type { SceneSpan, TimingWord } from "../../engine";
import { INK } from "../../engine/primitives";
import { RETRO_EXPRS, RETRO_VIEWS, type RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { ARA_LAB, BARRY, FIGURAN, PROF_RIVAL, ROBIN, TOKO_ANALOGI } from "./cast";
import { DOKTER_BAKTERI_FPS, DOKTER_BAKTERI_FRAMES, KompleksDokterBakteri } from "./world";
import timing from "./data/timing.json";

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES_LIST = timing.lines as { scene: string; idx: number; words: TimingWord[]; from: number; to: number; text: string }[];
const WORDS = buildWordTrack(LINES_LIST, 8);

const SUBTITLE_HIGHLIGHTS: Record<string, string> = {
  bakteri: "#a3e635",
  kuman: "#a3e635",
  asam: "#a3e635",
  koloni: "#a3e635",
  muntah: "#a3e635",
  menenggak: "#f87171",
  ditolak: "#ef4444",
  pedas: "#ef4444",
  radang: "#ef4444",
  maag: "#fbbf24",
  stres: "#fbbf24",
  kelinci: "#fde047",
  percobaan: "#fde047",
  nekat: "#fb7185",
  antasida: "#60a5fa",
  biopsi: "#38bdf8",
  payung: "#38bdf8",
  antibiotik: "#38bdf8",
  karpet: "#fb923c",
  lendir: "#f472b6",
  sembuh: "#4ade80",
  nobel: "#facc15",
  kedokteran: "#facc15",
  prof: "#fb923c",
};

export const SubtitelDokterBakteri: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={
      <>
        DOKTER MINUM
        <br />
        BAKTERI?
      </>
    }
    titleFrames={[0, 10, 115, 145]}
    titleSlideFrames={14}
    titleSlideY={24}
    titleTop={390}
    titleSize={74}
    wordTop={1500}
    wordSize={82}
    wordPadX={24}
    popScaleMin={0.88}
    highlights={SUBTITLE_HIGHLIGHTS}
    highlightScale={1.12}
    highlightNumbers
    useSpringPop
    popTilt
    fps={DOKTER_BAKTERI_FPS}
  />
);

export const DokterBakteri: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({
  withAudio = true,
  clean = false,
}) => (
  <AbsoluteFill style={{ background: "#0b1120" }}>
    {withAudio && <Audio src={staticFile("audio/dokter_bakteri_master.mp3")} />}
    <KompleksDokterBakteri />
    <Watermark />
    {!clean && <SubtitelDokterBakteri />}
  </AbsoluteFill>
);

const lineAt = (scene: string, idx: number, frac: number) => {
  const ln = LINES_LIST.find((l) => l.scene === scene && l.idx === idx);
  if (!ln) return atSceneOf(SCENES, scene, frac);
  return Math.round(ln.from + (ln.to - ln.from) * frac);
};

export const DOKTER_BAKTERI_PICKS: number[] = [
  lineAt("s01_minum", 0, 0.56),   // #01 teguk beaker ke bibir
  lineAt("s01_minum", 1, 0.50),   // #02 tanpa izin atasan + foto istri
  lineAt("s02_ditolak", 0, 0.58), // #03 riset ditolak + stempel + BAM!
  lineAt("s02_ditolak", 1, 0.52), // #04 makanan pedas/cabai & dokter stres
  lineAt("s03_dogma", 0, 0.52),   // #05 sodorkan botol ANTASIDA
  lineAt("s03_dogma", 1, 0.52),   // #06 aki pH 1.5 + lambung organik larutkan kuman
  lineAt("s04_hari1", 0, 0.52),   // #07 papan DILARANG UJI MANUSIA + Barry tunjuk dada
  lineAt("s04_hari1", 1, 0.52),   // #08 hari 1 tenang, ranjang terlihat, Prof tertawa
  lineAt("s05_hari5", 0, 0.55),   // #09 membungkuk pegang perut + muntah ke tong
  lineAt("s05_hari5", 1, 0.52),   // #10 macro lambung merah digerogoti bakteri
  lineAt("s06_hari10", 0, 0.52),  // #11 monitor biopsi H. PYLORI POSITIF bebas + Barry
  lineAt("s06_hari10", 1, 0.55),  // #12 Ara tunjuk mikroskop + lensa okuler penuh kuman
  lineAt("s07_analogi", 0, 0.55), // #13 hujan asam hijau deras + tokoh bingung ?
  lineAt("s07_analogi", 1, 0.76), // #14 jongkok ngumpet tepat di bawah KARPET LENDIR
  lineAt("s08_fisika", 0, 0.58),  // #15 perisai urease menetralkan tetes asam
  lineAt("s08_fisika", 1, 0.72),  // #16 bakteri menyelam sembunyi di balik lendir
  lineAt("s09_sembuh", 0, 0.28),  // #17 angkat kapsul antibiotik langsung ke bibir
  lineAt("s09_sembuh", 1, 0.62),  // #18 lambung biru bersih + cheer + 2 minggu sembuh
  lineAt("s10_nobel", 0, 0.75),   // #19 hero Barry angkat Medali Nobel + confetti
  lineAt("s10_nobel", 1, 0.55),   // #20 kembalikan botol Antasida ke depan Prof Rival
];

export const PratinjauDokterBakteri: React.FC = () => {
  const i = useCurrentFrame();
  const idx = Math.min(i, DOKTER_BAKTERI_PICKS.length - 1);
  const pick = DOKTER_BAKTERI_PICKS[idx];
  const lineText = LINES_LIST[idx]?.text ?? "";
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <DokterBakteri withAudio={false} />
      </Sequence>
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          maxWidth: 740,
          padding: "6px 14px",
          borderRadius: 12,
          background: "rgba(15, 23, 42, 0.86)",
          border: "2px solid rgba(251, 191, 36, 0.9)",
          fontFamily: "Inter, sans-serif",
          fontSize: 28,
          fontWeight: 900,
          color: "#fbbf24",
          textShadow: "0 2px 5px #000",
        }}
      >
        #{String(i + 1).padStart(2, "0")} f{pick} ({(pick / DOKTER_BAKTERI_FPS).toFixed(1)}s) · {lineText.slice(0, 34)}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== */
/* SheetPemeranDokterBakteri (2400 x 1200)                            */
/* ================================================================== */
const CAST_SHEET: [string, string, string, RetroParams][] = [
  ["Dr. Barry Marshall", "Protagonis · sedang · jas putih", "Belah samping, jas lab, dasi emas, pen merah, nametag", BARRY],
  ["Prof. Senior (Rival)", "Antagonis · kekar · jas gelap", "Rambut perak, kumis tebal, kacamata bulat, dasi merah", PROF_RIVAL],
  ["Dr. Robin Warren", "Patolog · gendut · biru muda", "Topi bedah/rambut gelap, kacamata bulat, saku lab", ROBIN],
  ["Ara (Asisten Lab)", "Dialog · kurus · toska cerah", "Rambut bob gelap, seragam lab toska, kerah & nametag", ARA_LAB],
  ["Tokoh Analogi Hujan", "Pattern Interrupt · pir · kuning", "Topi, kaus kuning menyala, celana biru terang", TOKO_ANALOGI],
];

const Cv: React.FC<{
  w: number;
  h: number;
  draw: (c: CanvasRenderingContext2D) => void;
  style?: React.CSSProperties;
}> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, w, h);
    draw(c);
  }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};

const cardStyle: React.CSSProperties = {
  background: "rgba(248, 250, 252, 0.92)",
  border: "3px solid #1e293b",
  borderRadius: 16,
  padding: "10px 12px",
  boxShadow: "0 6px 18px rgba(15,23,42,0.14)",
};

export const SheetPemeranDokterBakteri: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "linear-gradient(180deg, #dbeafe 0%, #f1f5f9 60%, #e2e8f0 100%)",
      fontFamily: "Inter, sans-serif",
      color: INK,
    }}
  >
    {/* Header */}
    <div style={{ position: "absolute", top: 18, left: 28, right: 28, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: -0.5 }}>
        "DOKTER MINUM BAKTERI?" · Lembar Pemeran (4 Arah · 9 Ekspresi · Kontras Siluet)
      </div>
      <div style={{ fontSize: 20, fontWeight: 800, color: "#1d4ed8" }}>
        Dr. Barry Marshall (1984 → Nobel 2005)
      </div>
    </div>

    {/* Row 1: 5 Pemeran Utama x 4 Arah */}
    <div
      style={{
        position: "absolute",
        top: 72,
        left: 24,
        right: 24,
        display: "grid",
        gridTemplateColumns: "repeat(5, 1fr)",
        gap: 12,
      }}
    >
      {CAST_SHEET.map(([name, role, desc, params]) => (
        <div key={name} style={cardStyle}>
          <div style={{ fontSize: 21, fontWeight: 900, color: "#0f172a" }}>{name}</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#b91c1c", marginTop: 2 }}>{role}</div>
          <div style={{ fontSize: 12, opacity: 0.8, marginTop: 2, marginBottom: 6, minHeight: 30 }}>{desc}</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            {RETRO_VIEWS.map((vw) => (
              <div key={vw.id} style={{ textAlign: "center" }}>
                <Cv
                  w={600}
                  h={1000}
                  draw={(c) => drawRetro(c, { ...params, view: vw.id, light: 1 })}
                  style={{ width: 100, height: 168 }}
                />
                <div style={{ fontSize: 11, fontWeight: 800 }}>{vw.label}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>

    {/* Row 2: 9 Ekspresi */}
    <div style={{ position: "absolute", top: 382, left: 24, right: 24, ...cardStyle, padding: "12px 18px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 6 }}>
        9 Ekspresi Baku (diuji bergantian pada Barry, Rival, Robin, Ara, & Tokoh Analogi)
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {RETRO_EXPRS.map((expr, i) => (
          <div key={expr} style={{ textAlign: "center" }}>
            <Cv
              w={340}
              h={340}
              draw={(c) =>
                retroHead(
                  c,
                  {
                    ...CAST_SHEET[i % CAST_SHEET.length][3],
                    view: "front",
                    expr,
                    sweat: expr === "takut" || expr === "kaget",
                    light: 1,
                  },
                  170,
                  200,
                  118,
                )
              }
              style={{ width: 196, height: 196 }}
            />
            <div style={{ fontSize: 16, fontWeight: 900, marginTop: 2 }}>{expr}</div>
          </div>
        ))}
      </div>
    </div>

    {/* Row 3: Lineup Skala Kontras Utama + 4 Figuran */}
    <div style={{ position: "absolute", top: 688, left: 24, right: 24, bottom: 24, ...cardStyle, padding: "12px 20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <div style={{ fontSize: 22, fontWeight: 900 }}>
          Barisan Kalibrasi Proporsi & Siluet Lengkap (5 Pemeran + 4 Figuran Kongres/Nobel)
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#475569" }}>
          Verifikasi kejelasan kontras warna baju & tipe tubuh (sedang / kekar / gendut / kurus / pir)
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: 410 }}>
        {[
          ...CAST_SHEET.map(([n, , , p]) => [n.split(" (")[0], p] as [string, RetroParams]),
          ...FIGURAN.map((p, idx) => [`Figuran ${idx + 1}`, p] as [string, RetroParams]),
        ].map(([label, params]) => (
          <div key={label} style={{ textAlign: "center" }}>
            <Cv
              w={600}
              h={1000}
              draw={(c) => drawRetro(c, { ...params, view: "front", light: 1 })}
              style={{ width: 215, height: 358 }}
            />
            <div style={{ fontSize: 16, fontWeight: 900, marginTop: -4 }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

export { DOKTER_BAKTERI_FPS, DOKTER_BAKTERI_FRAMES };
