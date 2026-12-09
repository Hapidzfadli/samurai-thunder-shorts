/* ================================================================== */
/* Komposisi Shorts 60 fps "BOM DI BAWAH BANTAL" (`baterai-bantal`)   */
/* Rahasia Baterai Hape Kembung, Dendrit & Thermal Runaway 900°C      */
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, atSceneOf, buildWordTrack } from "../../engine";
import type { SceneSpan, TimingWord } from "../../engine";
import { INK } from "../../engine/primitives";
import { RETRO_EXPRS, RETRO_VIEWS, type RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { BIMA, RIKO } from "./cast";
import { BATERAI_BANTAL_FPS, BATERAI_BANTAL_FRAMES, KompleksBateraiBantal } from "./world";
import timing from "./data/timing.json";

export { BATERAI_BANTAL_FPS, BATERAI_BANTAL_FRAMES };

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES_LIST = timing.lines as { scene: string; idx: number; words: TimingWord[]; from: number; to: number; text: string }[];
const WORDS = buildWordTrack(LINES_LIST, 8);

const SUBTITLE_HIGHLIGHTS: Record<string, string> = {
  bantal: "#fb923c",
  bom: "#ef4444",
  api: "#ef4444",
  baterai: "#38bdf8",
  rambut: "#facc15",
  mabar: "#fb923c",
  panas: "#f97316",
  gas: "#facc15",
  terbakar: "#ef4444",
  terangkat: "#fb923c",
  kembung: "#ef4444",
  jarum: "#fde047",
  menusuk: "#ef4444",
  korslet: "#fef08a",
  meledak: "#ef4444",
  sembilan: "#ef4444",
  ratus: "#ef4444",
  keripik: "#facc15",
  oksigen: "#4ade80",
  chip: "#22c55e",
  menutup: "#4ade80",
  mengunci: "#4ade80",
  terbuka: "#38bdf8",
  jempol: "#fb923c",
};

export const SubtitelBateraiBantal: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={
      <>
        BOM DI BAWAH
        <br />
        BANTAL!
      </>
    }
    titleFrames={[0, 10, 118, 148]}
    titleSlideFrames={14}
    titleSlideY={24}
    titleTop={220}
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
    fps={BATERAI_BANTAL_FPS}
  />
);

export const BateraiBantal: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({
  withAudio = true,
  clean = false,
}) => (
  <AbsoluteFill style={{ background: "#0b1120" }}>
    {withAudio && <Audio src={staticFile("audio/baterai_bantal_master.mp3")} />}
    <KompleksBateraiBantal />
    <Watermark />
    {!clean && <SubtitelBateraiBantal />}
  </AbsoluteFill>
);

const lineAt = (scene: string, idx: number, frac: number) => {
  const ln = LINES_LIST.find((l) => l.scene === scene && l.idx === idx);
  if (!ln) return atSceneOf(SCENES, scene, frac);
  return Math.round(ln.from + (ln.to - ln.from) * frac);
};

/** 18 Titik Pratinjau Terpilih Sepanjang 9 Scene (100% memakai Sequence, bukan Freeze) */
export const BATERAI_BANTAL_PICKS: number[] = [
  lineAt("s01_hook", 0, 0.55),     // #01 Hook bantal di kasur + kabel menyala + asap merayap
  lineAt("s01_hook", 1, 0.58),     // #02 Bantal terpental + ledakan mini + api & Riko kaget
  lineAt("s02_xray", 0, 0.55),     // #03 Cutaway X-Ray sel lithium-ion & aliran ion
  lineAt("s02_xray", 1, 0.62),     // #04 Skala rambut 80um vs separator 20um + Bima senter X-Ray
  lineAt("s03_mabar", 0, 0.52),    // #05 Riko mabar santai di kasur + charger KW memercik + powerbank gag
  lineAt("s04_tahap1", 0, 0.65),   // #06 Tahap 1: bantal menindih hape, panas memantul + termometer
  lineAt("s04_tahap1", 1, 0.58),   // #07 Gelembung gas mendidih di elektrolit
  lineAt("s05_tahap2", 0, 0.62),   // #08 Tahap 2: baterai kembung mengangkat layar retak KREK!
  lineAt("s05_tahap2", 1, 0.58),   // #09 Riko hendak tekan layar -> Bima melompat menahan tangan
  lineAt("s06_tahap3", 0, 0.66),   // #10 Tahap 3: 5 jarum dendrit menusuk menembus separator + petir
  lineAt("s06_tahap3", 1, 0.36),   // #11 Puncak ledakan 900°C! bola api + bara + asap pekat
  lineAt("s06_tahap3", 1, 0.78),   // #12 Api menyembur + Riko loncat + Bima semprot busa APAR
  lineAt("s07_analogi", 0, 0.64),  // #13 Studio terang: kompor & keripik POP! berhamburan
  lineAt("s07_analogi", 1, 0.65),  // #14 Tudung kaca turun + gelembung O2 internal tetap terbakar
  lineAt("s08_bms", 0, 0.65),      // #15 Chip BMS memutus arus KLIK!
  lineAt("s08_bms", 1, 0.68),      // #16 Pori separator shutdown menutup mengunci listrik
  lineAt("s08_bms", 2, 0.62),      // #17 Meja pagi terbuka aman 34°C + kotak daur ulang
  lineAt("s09_callback", 0, 0.65), // #18 Callback: Riko menenteng powerbank gendut -> disemprot APAR Bima!
];

export const PratinjauBateraiBantal: React.FC = () => {
  const i = useCurrentFrame();
  const idx = Math.min(i, BATERAI_BANTAL_PICKS.length - 1);
  const pick = BATERAI_BANTAL_PICKS[idx];
  const line = LINES_LIST.find((l) => pick >= l.from && pick <= l.to) ?? LINES_LIST[Math.min(idx, LINES_LIST.length - 1)];
  const lineText = line?.text ?? "";
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <BateraiBantal withAudio={false} />
      </Sequence>
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          maxWidth: 740,
          padding: "6px 14px",
          borderRadius: 12,
          background: "rgba(15, 23, 42, 0.88)",
          border: "2px solid rgba(56, 189, 248, 0.9)",
          fontFamily: "Inter, sans-serif",
          fontSize: 28,
          fontWeight: 900,
          color: "#38bdf8",
          textShadow: "0 2px 5px #000",
        }}
      >
        #{String(i + 1).padStart(2, "0")} f{pick} ({(pick / BATERAI_BANTAL_FPS).toFixed(1)}s) · {lineText.slice(0, 32)}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== */
/* SheetPemeranBateraiBantal (2400 x 1200)                            */
/* ================================================================== */
const CAST_SHEET: [string, string, string, RetroParams][] = [
  ["Bima", "Teknisi · sedang · lab safety", "Kemeja biru, kacamata bulat, nametag, termometer/APAR", BIMA],
  ["Riko", "Gamer · kurus · kasual", "Hoodie oranye, topi cap gelap, headset mabar", RIKO],
];

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({
  w,
  h,
  draw,
  style,
}) => {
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
  padding: "12px 16px",
  boxShadow: "0 6px 18px rgba(15,23,42,0.14)",
};

export const SheetPemeranBateraiBantal: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "linear-gradient(180deg, #ffedd5 0%, #f1f5f9 60%, #dbeafe 100%)",
      fontFamily: "Inter, sans-serif",
      color: INK,
    }}
  >
    <div style={{ position: "absolute", top: 20, left: 28, right: 28, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <div style={{ fontSize: 36, fontWeight: 900 }}>
        "BOM DI BAWAH BANTAL" · Lembar Pemeran (4 Arah · 9 Ekspresi)
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, color: "#dc2626" }}>
        baterai-bantal · 60 fps
      </div>
    </div>

    <div style={{ position: "absolute", top: 82, left: 28, right: 28, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 20 }}>
      {CAST_SHEET.map(([name, role, desc, params]) => (
        <div key={name} style={cardStyle}>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>{name}</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#2563eb", marginTop: 2 }}>{role}</div>
          <div style={{ fontSize: 14, opacity: 0.85, marginTop: 2, marginBottom: 10 }}>{desc}</div>
          <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
            {RETRO_VIEWS.map((vw) => (
              <div key={vw.id} style={{ textAlign: "center" }}>
                <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...params, view: vw.id, light: 1 })} style={{ width: 145, height: 242 }} />
                <div style={{ fontSize: 13, fontWeight: 800 }}>{vw.label}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>

    <div style={{ position: "absolute", top: 470, left: 28, right: 28, ...cardStyle }}>
      <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 10 }}>9 Ekspresi Wajah (Bima & Riko)</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {RETRO_EXPRS.map((expr, i) => (
          <div key={expr} style={{ textAlign: "center" }}>
            <Cv
              w={340}
              h={340}
              draw={(c) =>
                retroHead(
                  c,
                  { ...CAST_SHEET[i % CAST_SHEET.length][3], view: "front", expr, sweat: expr === "takut" || expr === "kaget", light: 1 },
                  170,
                  200,
                  118,
                )
              }
              style={{ width: 200, height: 200 }}
            />
            <div style={{ fontSize: 18, fontWeight: 900, marginTop: 2 }}>{expr}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);
