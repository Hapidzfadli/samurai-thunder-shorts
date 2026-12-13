/* ================================================================== */
/* Lembar Pemeran, Putaran 4-6 Arah (Depan, Samping Kanan, Belakang,  */
/* Samping Kiri, 3/4), & 9 Ekspresi "TERBANG 4.900 M PAKAI KURSI TAMAN"*/
/* ================================================================== */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { INK } from "../../engine/primitives";
import { RETRO_EXPRS, RETRO_VIEWS, RetroExpr, RetroParams, drawRetro, retroHead } from "../../characters/drawRetro";
import { CAROL, KOPILOT, LARRY, PENGUNJUNG, PILOT, POLISI, WARTAWAN } from "./cast";

export const CAST_KURSI_BALON: [string, string, string, RetroParams][] = [
  ["Larry", "DODI · kurus · sopir truk 1982", "Rompi pelampung oranye, jaket denim, kacamata bulat, kumis tipis", LARRY],
  ["Carol", "ARA · pir · kru darat halaman", "Blus kuning retro, topi merah bundar, rambut bob cokelat", CAROL],
  ["Pilot", "DODI · kekar · kapten maskapai", "Seragam kapten putih, dasi bergaris emas, topi kapten, lencana", PILOT],
  ["Kopilot", "figuran · sedang · kokpit", "Seragam penerbang putih, kacamata bulat, topi kapten", KOPILOT],
  ["Polisi LB", "DODI · gendut · polisi Long Beach", "Seragam polisi California biru tua, kumis, topi polisi, lencana", POLISI],
  ["Wartawan", "ARA · pir · reporter TV 1982", "Blazer merah karang, kartu pers, pena di saku, mikrofon", WARTAWAN],
  ["Pengunjung", "figuran · sedang · museum", "Sweter toska, kacamata bulat, kamera blitz", PENGUNJUNG],
];

const Cv: React.FC<{ w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; style?: React.CSSProperties }> = ({ w, h, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, w, h);
    draw(c);
  }, [draw, w, h]);
  return <canvas ref={ref} width={w} height={h} style={style} />;
};

const EXPR_LABELS: Partial<Record<RetroExpr, string>> = {
  senang: "Senang",
  nyengir: "Nyengir",
  licik: "Licik",
  datar: "Datar",
  kaget: "Kaget",
  takut: "Takut",
  meringis: "Meringis",
  marah: "Marah",
  sedih: "Sedih",
};

/** Lembar Master 2400×1880: 7 Pemeran × 4 Arah (Depan, Samping Kanan, Belakang, Samping Kiri) + 9 Ekspresi Depan & Samping */
export const SheetPemeranKursiBalon: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#bde0ff, #ffe8c8 65%, #e2b88a)", fontFamily: "Inter, sans-serif", color: INK }}>
    <div style={{ position: "absolute", top: 18, left: 38, fontSize: 38, fontWeight: 900 }}>
      "TERBANG 4.900 M PAKAI KURSI TAMAN" · Putaran 4 Arah (Depan · Samping Kanan · Belakang · Samping Kiri) & 9 Ekspresi
    </div>

    {/* Bagian 1: 7 Pemeran × 4 Sudut Pandang */}
    <div style={{ position: "absolute", top: 76, left: 20, right: 20, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
      {CAST_KURSI_BALON.map(([n, v, d, p]) => (
        <div
          key={n}
          style={{
            background: "rgba(255,250,242,0.78)",
            border: "3px solid #22160f",
            borderRadius: 16,
            padding: "10px 12px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
            <div style={{ fontSize: 24, fontWeight: 900 }}>{n}</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#8a2a1a" }}>{v}</div>
          </div>
          <div style={{ fontSize: 12, opacity: 0.82, marginBottom: 6 }}>{d}</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            {RETRO_VIEWS.map((vw) => (
              <div key={vw.id} style={{ textAlign: "center" }}>
                <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...p, view: vw.id, light: 1 })} style={{ width: 126, height: 210 }} />
                <div style={{ fontSize: 12, fontWeight: 800 }}>{vw.label}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {/* Kotak ke-8: Sudut 3/4 Kiri, 3/4 Kanan & Lip-Sync Bicara */}
      <div
        style={{
          background: "rgba(255,250,242,0.78)",
          border: "3px solid #22160f",
          borderRadius: 16,
          padding: "10px 12px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
          <div style={{ fontSize: 24, fontWeight: 900 }}>Sudut 3/4 & Aksi Bicara</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#8a2a1a" }}>turn · look · mouthOpen</div>
        </div>
        <div style={{ fontSize: 12, opacity: 0.82, marginBottom: 6 }}>Rotasi wajah tiga-perempat kiri/kanan + sinkronisasi bibir</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          {[
            ["3/4 Kiri", { ...LARRY, turn: -0.65, look: -0.7, expr: "kaget" as RetroExpr }],
            ["3/4 Kanan", { ...LARRY, turn: 0.65, look: 0.7, expr: "nyengir" as RetroExpr }],
            ["Bicara Depan", { ...POLISI, mouthOpen: 0.9, expr: "marah" as RetroExpr, sweat: true }],
            ["Bicara Samping", { ...WARTAWAN, view: "sideR" as const, mouthOpen: 0.9, expr: "senang" as RetroExpr }],
          ].map(([lbl, prm]) => (
            <div key={lbl as string} style={{ textAlign: "center" }}>
              <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...(prm as RetroParams), light: 1 })} style={{ width: 126, height: 210 }} />
              <div style={{ fontSize: 12, fontWeight: 800 }}>{lbl as string}</div>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Bagian 2: 9 Ekspresi Lengkap Tampak Depan + 9 Ekspresi Tampak Samping */}
    <div style={{ position: "absolute", top: 752, left: 24, right: 24, background: "rgba(255,250,242,0.82)", border: "3px solid #22160f", borderRadius: 18, padding: "14px 20px" }}>
      <div style={{ fontSize: 26, fontWeight: 900, marginBottom: 8 }}>
        Pustaka 9 Ekspresi Penuh (Tampak Depan & Tampak Samping Kiri/Kanan)
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
        {RETRO_EXPRS.map((e, i) => {
          const actor = CAST_KURSI_BALON[i % CAST_KURSI_BALON.length][3];
          return (
            <div key={`f-${e}`} style={{ textAlign: "center" }}>
              <Cv
                w={340}
                h={340}
                draw={(c) => retroHead(c, { ...actor, view: "front", expr: e, sweat: e === "takut" || e === "kaget" || e === "meringis", light: 1 }, 170, 200, 118)}
                style={{ width: 162, height: 162 }}
              />
              <div style={{ fontSize: 16, fontWeight: 900 }}>{EXPR_LABELS[e]} (Depan)</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {RETRO_EXPRS.map((e, i) => {
          const actor = CAST_KURSI_BALON[(i + 2) % CAST_KURSI_BALON.length][3];
          const sideMode = i % 2 === 0 ? "sideR" : "sideL";
          return (
            <div key={`s-${e}`} style={{ textAlign: "center" }}>
              <Cv
                w={340}
                h={340}
                draw={(c) => retroHead(c, { ...actor, view: sideMode, expr: e, sweat: e === "takut" || e === "kaget", light: 1 }, 170, 200, 118)}
                style={{ width: 162, height: 162 }}
              />
              <div style={{ fontSize: 15, fontWeight: 800 }}>
                {EXPR_LABELS[e]} ({sideMode === "sideR" ? "Smp Kanan" : "Smp Kiri"})
              </div>
            </div>
          );
        })}
      </div>
    </div>

    {/* Bagian 3: Contoh Pose Aksi 4 Arah */}
    <div style={{ position: "absolute", top: 1250, left: 24, right: 24, background: "rgba(255,250,242,0.82)", border: "3px solid #22160f", borderRadius: 18, padding: "14px 20px" }}>
      <div style={{ fontSize: 26, fontWeight: 900, marginBottom: 8 }}>
        Contoh Gerak Tubuh Penuh 4 Arah di Adegan Video
      </div>
      <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
        {[
          ["Larry Duduk Menembak (Depan)", { ...LARRY, view: "front" as const, expr: "licik" as const, armL: [-96, -32] as [number, number], armR: [124, -26] as [number, number], legL: [-16, 22] as [number, number], legR: [16, -22] as [number, number] }],
          ["Carol Menggunting Tali (Smp Kiri)", { ...CAROL, view: "sideL" as const, expr: "takut" as const, pitch: 20, armL: [68, 12] as [number, number], armR: [48, 18] as [number, number], legL: [28, -44] as [number, number], legR: [18, -32] as [number, number] }],
          ["Polisi Lari Mengejar (Smp Kiri)", { ...POLISI, view: "sideL" as const, expr: "marah" as const, sweat: true, pitch: 14, armL: [52, 85] as [number, number], armR: [-52, 85] as [number, number], legL: [40, -90] as [number, number], legR: [-38, -20] as [number, number] }],
          ["Wartawan Sodorkan Mic (Smp Kanan)", { ...WARTAWAN, view: "sideR" as const, expr: "senang" as const, mouthOpen: 0.9, pitch: 8, armR: [92, 12] as [number, number], armL: [-14, 18] as [number, number] }],
          ["Pengunjung Memotret (Smp Kanan)", { ...PENGUNJUNG, view: "sideR" as const, expr: "senang" as const, armR: [96, 42] as [number, number], armL: [46, 36] as [number, number] }],
          ["Pengunjung Menunjuk Podium (Belakang)", { ...PENGUNJUNG, shirt: "#cf6a3c", hair: "bob" as const, glasses: "none" as const, view: "back" as const, armR: [128, -18] as [number, number], armL: [-18, 10] as [number, number] }],
          ["Warga Menunjuk Kabel (Belakang)", { ...PENGUNJUNG, shirt: "#d49a38", hair: "cap" as const, glasses: "none" as const, view: "back" as const, armR: [142, -14] as [number, number], armL: [-28, 12] as [number, number] }],
        ].map(([lbl, prm]) => (
          <div key={lbl as string} style={{ textAlign: "center", width: 290 }}>
            <Cv w={600} h={1000} draw={(c) => drawRetro(c, { ...(prm as RetroParams), light: 1 })} style={{ width: 215, height: 358 }} />
            <div style={{ fontSize: 15, fontWeight: 800 }}>{lbl as string}</div>
          </div>
        ))}
      </div>
    </div>

    <div style={{ position: "absolute", bottom: 18, left: 36, right: 36, fontSize: 19, fontWeight: 700 }}>
      Seluruh 7 karakter mendukung 4 arah utama (<b>Depan · Samping Kanan · Belakang · Samping Kiri</b>) + rotasi <b>3/4</b> + <b>9 ekspresi wajah</b> + <b>lip-sync</b> + tangan pemegang properti 3D.
    </div>
  </AbsoluteFill>
);

/** Sekuens 7 Frame (1400×920): 1 Kartu Detail per Pemeran (6 Arah Putaran + 9 Ekspresi Lengkap) untuk widget pratinjau interaktif! */
export const KartuPutaranPemeranKursiBalon: React.FC = () => {
  const idx = Math.min(useCurrentFrame(), CAST_KURSI_BALON.length - 1);
  const [name, role, desc, base] = CAST_KURSI_BALON[idx];
  const turnarounds: [string, RetroParams][] = [
    ["Depan", { ...base, view: "front", light: 1 }],
    ["3/4 Kanan", { ...base, view: "front", turn: 0.65, look: 0.65, light: 1 }],
    ["Samping Kanan", { ...base, view: "sideR", light: 1 }],
    ["Belakang", { ...base, view: "back", light: 1 }],
    ["Samping Kiri", { ...base, view: "sideL", light: 1 }],
    ["3/4 Kiri", { ...base, view: "front", turn: -0.65, look: -0.65, light: 1 }],
  ];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #cce8ff 0%, #fff0d8 65%, #e6be90 100%)", fontFamily: "Inter, sans-serif", color: INK, padding: "22px 28px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <div>
          <span style={{ fontSize: 34, fontWeight: 900 }}>{name}</span>
          <span style={{ fontSize: 18, fontWeight: 800, color: "#8a2a1a", marginLeft: 14 }}>{role}</span>
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, opacity: 0.85 }}>{desc}</div>
      </div>

      {/* Baris Atas: 6 Sudut Pandang Putaran Lengkap */}
      <div style={{ background: "rgba(255,252,246,0.82)", border: "3px solid #22160f", borderRadius: 16, padding: "12px 16px", marginBottom: 14 }}>
        <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 6 }}>
          1. Putaran Sudut Pandang Lengkap (Depan · 3/4 Kanan · Samping Kanan · Belakang · Samping Kiri · 3/4 Kiri)
        </div>
        <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
          {turnarounds.map(([lbl, prm]) => (
            <div key={lbl} style={{ textAlign: "center" }}>
              <Cv w={600} h={1000} draw={(c) => drawRetro(c, prm)} style={{ width: 196, height: 326 }} />
              <div style={{ fontSize: 16, fontWeight: 900, marginTop: 2 }}>{lbl}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Baris Bawah: 9 Ekspresi Wajah Lengkap */}
      <div style={{ background: "rgba(255,252,246,0.82)", border: "3px solid #22160f", borderRadius: 16, padding: "12px 16px" }}>
        <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 6 }}>
          2. 9 Ekspresi Wajah {name} (Senang · Nyengir · Licik · Datar · Kaget · Takut · Meringis · Marah · Sedih)
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {RETRO_EXPRS.map((e) => (
            <div key={e} style={{ textAlign: "center" }}>
              <Cv
                w={320}
                h={320}
                draw={(c) => retroHead(c, { ...base, view: "front", expr: e, sweat: e === "takut" || e === "kaget", light: 1 }, 160, 190, 110)}
                style={{ width: 132, height: 132 }}
              />
              <div style={{ fontSize: 15, fontWeight: 800 }}>{EXPR_LABELS[e]}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
