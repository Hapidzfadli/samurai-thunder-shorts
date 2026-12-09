/* ================================================================== */
/* Komposisi Shorts 60 fps "ROKET REL 1.017 KM/JAM"                   */
/* Kisah nyata Kolonel Dr. John Paul Stapp (Holloman AFB, 1954)       */
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Watermark, WordSubtitle, atSceneOf, buildWordTrack } from "../../engine";
import type { SceneSpan, TimingWord } from "../../engine";
import { INK } from "../../engine/primitives";
import { RETRO_EXPRS, RETRO_VIEWS, type RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { KRU, MIRA, RIVAL, STAPP, TOKO_LAB } from "./cast";
import { KompleksRoketRel, ROKET_REL_FPS, ROKET_REL_FRAMES, TurDuniaRoketRel } from "./world";
import timing from "./data/timing.json";

export { ROKET_REL_FPS, ROKET_REL_FRAMES, TurDuniaRoketRel };

const SCENES = timing.scenes as Record<string, SceneSpan>;
const LINES_LIST = timing.lines as { scene: string; idx: number; words: TimingWord[]; from: number; to: number; text: string }[];
const WORDS = buildWordTrack(LINES_LIST, 8);

const SUBTITLE_HIGHLIGHTS: Record<string, string> = {
  roket: "#fb923c",
  sembilan: "#facc15",
  air: "#38bdf8",
  seribu: "#facc15",
  lima: "#facc15",
  hancur: "#ef4444",
  sabuk: "#38bdf8",
  tali: "#38bdf8",
  stapp: "#facc15",
  retak: "#ef4444",
  utuh: "#4ade80",
  puncak: "#fb923c",
  tujuh: "#facc15",
  palung: "#38bdf8",
  empat: "#ef4444",
  pecah: "#ef4444",
  jaring: "#38bdf8",
  ton: "#fbbf24",
  tercepat: "#facc15",
  mobil: "#38bdf8",
  tiga: "#22c55e",
};

export const SubtitelRoketRel: React.FC = () => (
  <WordSubtitle
    words={WORDS}
    title={
      <>
        ROKET REL
        <br />
        1.017 KM/JAM!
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
    fps={ROKET_REL_FPS}
  />
);

export const RoketRel: React.FC<{ withAudio?: boolean; clean?: boolean }> = ({
  withAudio = true,
  clean = false,
}) => (
  <AbsoluteFill style={{ background: "#0b1120" }}>
    {withAudio && <Audio src={staticFile("audio/roket_rel_master.mp3")} />}
    <KompleksRoketRel />
    <Watermark />
    {!clean && <SubtitelRoketRel />}
  </AbsoluteFill>
);

const lineAt = (scene: string, idx: number, frac: number) => {
  const ln = LINES_LIST.find((l) => l.scene === scene && l.idx === idx);
  if (!ln) return atSceneOf(SCENES, scene, frac);
  return Math.round(ln.from + (ln.to - ln.from) * frac);
};

export const ROKET_REL_PICKS: number[] = [
  lineAt("s01_hook", 0, 0.45),      // #01 Stapp di kokpit, Mira tarik tuas, sirene berputar, roket menyala
  lineAt("s01_hook", 1, 0.55),      // #02 Kereta melesat di rel dengan 9 api roket & percikan api
  lineAt("s02_tantangan", 0, 0.55), // #03 Rival pegang papan + Stapp lari cek rel ("18 G")
  lineAt("s02_tantangan", 1, 0.62), // #04 Boneka uji tabrak hancur berantakan + HANCUR!
  lineAt("s03_boneka", 0, 0.52),    // #05 Stapp memamerkan rancangan sabuk 9-tali di sebelah kereta
  lineAt("s03_boneka", 1, 0.58),    // #06 X-Ray sabuk 9-tali menyebar gaya di bahu, dada & pinggul
  lineAt("s04_uji1", 0, 0.42),      // #07 Stapp siap meluncur & palang gerbang turun memantul (12 G)
  lineAt("s04_uji1", 1, 0.52),      // #08 3 roket menyala melesat + kru lambaikan bendera
  lineAt("s05_uji2", 0, 0.55),      // #09 Badai debu 25 G! Helm retak + topi Rival terbang
  lineAt("s05_uji2", 1, 0.52),      // #10 Tight hero Stapp bertahan utuh di balik sabuk
  lineAt("s06_uji3", 0, 0.62),      // #11 9 roket full burn senja 1.017 km/j!
  lineAt("s06_uji3", 1, 0.55),      // #12 Tabrak palung air -> semburan air raksasa + 46,2 G!
  lineAt("s07_analogi", 0, 0.58),   // #13 Studio terang kontras: dua telur uji & pendulum
  lineAt("s07_analogi", 1, 0.64),   // #14 Palu hantam: telur kiri pecah, kanan dibungkus jaring utuh!
  lineAt("s08_fisika", 0, 0.65),    // #15 Macro X-Ray kolong bilah rem menyerok air 3,5 ton
  lineAt("s08_fisika", 1, 0.55),    // #16 X-Ray penyebar beban sabuk ke tulang terkuat
  lineAt("s09_selamat", 0, 0.55),   // #17 Asap menipis -> Stapp melompat turun sendiri di Finish Arch
  lineAt("s09_selamat", 1, 0.60),   // #18 Selebrasi Manusia Tercepat di Bumi + konfeti & kru
  lineAt("s10_sabuk", 0, 0.55),     // #19 Mobil Coupe 1954 + papan SABUK PENGAMAN WAJIB
  lineAt("s10_sabuk", 1, 0.68),     // #20 Callback: Insinyur panik memakai 3 sabuk merah sekaligus!
];

export const PratinjauRoketRel: React.FC = () => {
  const i = useCurrentFrame();
  const idx = Math.min(i, ROKET_REL_PICKS.length - 1);
  const pick = ROKET_REL_PICKS[idx];
  const lineText = LINES_LIST[idx]?.text ?? "";
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <RoketRel withAudio={false} />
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
        #{String(i + 1).padStart(2, "0")} f{pick} ({(pick / ROKET_REL_FPS).toFixed(1)}s) · {lineText.slice(0, 34)}
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== */
/* SheetPemeranRoketRel (2400 x 1200)                                 */
/* ================================================================== */
const CAST_SHEET: [string, string, string, RetroParams][] = [
  ["Kol. John Stapp", "Protagonis · kekar · pilot uji", "Seragam zaitun, topi uji, kacamata bulat, sabuk putih", STAPP],
  ["Insinyur Penolak", "Rival · kurus · setelan abu-abu", "Topi fedora cokelat, kumis tebal, kacamata, dasi merah tua", RIVAL],
  ["Teknisi Mira", "Peluncur · sedang · wearpack biru", "Sanggul gelap, jumpsuit USAF kobalt, nametag, pen emas", MIRA],
  ["Tokoh Analogi Lab", "Studio · pir · kaus kuning cerah", "Belah samping, kaus kuning kontras, celana biru", TOKO_LAB],
  ["Kru Oranye", "Lapangan · gendut · keselamatan", "Helm kerja, rompi oranye terang, celana gelap", KRU[0]],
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
  padding: "10px 12px",
  boxShadow: "0 6px 18px rgba(15,23,42,0.14)",
};

export const SheetPemeranRoketRel: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "linear-gradient(180deg, #ffedd5 0%, #f1f5f9 60%, #dbeafe 100%)",
      fontFamily: "Inter, sans-serif",
      color: INK,
    }}
  >
    <div style={{ position: "absolute", top: 18, left: 28, right: 28, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: -0.5 }}>
        "ROKET REL 1.017 KM/JAM" · Lembar Pemeran (4 Arah · 9 Ekspresi · Siluet)
      </div>
      <div style={{ fontSize: 20, fontWeight: 800, color: "#b91c1c" }}>
        Col. John Paul Stapp · Holloman AFB 1954
      </div>
    </div>

    <div style={{ position: "absolute", top: 72, left: 24, right: 24, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}>
      {CAST_SHEET.map(([name, role, desc, params]) => (
        <div key={name} style={cardStyle}>
          <div style={{ fontSize: 21, fontWeight: 900, color: "#0f172a" }}>{name}</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#b91c1c", marginTop: 2 }}>{role}</div>
          <div style={{ fontSize: 12, opacity: 0.8, marginTop: 2, marginBottom: 6, minHeight: 30 }}>{desc}</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            {RETRO_VIEWS.map((vw) => (
              <div key={vw.id} style={{ textAlign: "center" }}>
                <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...params, view: vw.id, light: 1 })} style={{ width: 100, height: 168 }} />
                <div style={{ fontSize: 11, fontWeight: 800 }}>{vw.label}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>

    <div style={{ position: "absolute", top: 382, left: 24, right: 24, ...cardStyle, padding: "12px 18px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 6 }}>
        9 Ekspresi Baku (diuji pada Stapp, Rival, Mira, Tokoh Lab & Kru)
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
                  { ...CAST_SHEET[i % CAST_SHEET.length][3], view: "front", expr, sweat: expr === "takut" || expr === "kaget", light: 1 },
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

    <div style={{ position: "absolute", top: 688, left: 24, right: 24, bottom: 24, ...cardStyle, padding: "12px 20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <div style={{ fontSize: 22, fontWeight: 900 }}>Barisan Kalibrasi Proporsi & Siluet Lengkap (5 Pemeran + 3 Kru Tambahan)</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#475569" }}>Verifikasi kontras warna & tipe tubuh (kekar / kurus / sedang / pir / gendut)</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: 410 }}>
        {[
          ...CAST_SHEET.slice(0, 4).map(([n, , , p]) => [n.split(" (")[0], p] as [string, RetroParams]),
          ...KRU.map((p, idx) => [`Kru ${idx + 1}`, p] as [string, RetroParams]),
        ].map(([label, params]) => (
          <div key={label} style={{ textAlign: "center" }}>
            <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...params, view: "front", light: 1 })} style={{ width: 215, height: 358 }} />
            <div style={{ fontSize: 17, fontWeight: 900, marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);
