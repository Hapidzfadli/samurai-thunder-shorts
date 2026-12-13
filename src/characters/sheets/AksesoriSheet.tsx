/* Lembar QA pakaian & aksesori (13 Des 2026):
 *  A. 29 aksesori × 3 tampak (depan, samping kanan, belakang)
 *  B. 7 motif kain + 5 kondisi kain
 *  C. tulisan kaos + kondisi berubah per alur (kondisiAt)
 *  D. 20 kostum profesi (depan / samping / belakang)
 *  E. kerumunan warga per lokasi (wargaAcak({ lokasi })) */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { INK, drawRetro, type RetroParams } from "../drawRetro";
import { MOTIF, SEMUA_AKS, SLOT_AKS, type Kondisi } from "../pakaian";
import { KOSTUM, NAMA_KOSTUM, kondisiAt, pakaiKostum, type Lokasi } from "../kostum";
import { kerumunanWarga } from "../warga";

const Kv: React.FC<{ p: RetroParams; dw: number }> = ({ p, dw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000); drawRetro(c, { light: 1, ...p }); });
  return <canvas ref={ref} width={600} height={1000} style={{ width: dw, height: dw * 1.667 }} />;
};
const Sel: React.FC<{ t: string; children: React.ReactNode }> = ({ t, children }) => (
  <div style={{ textAlign: "center", background: "rgba(250,248,240,0.78)", border: "2px solid #22160f33", borderRadius: 10, padding: "2px 2px 0" }}>
    <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end" }}>{children}</div>
    <div style={{ fontSize: 15, fontWeight: 800, lineHeight: "18px", paddingBottom: 2 }}>{t}</div>
  </div>
);
const Judul: React.FC<{ t: string; s: string }> = ({ t, s }) => (
  <div style={{ fontSize: 30, fontWeight: 900, margin: "10px 0 4px" }}>{t} <span style={{ fontSize: 18, fontWeight: 600, opacity: 0.7 }}>{s}</span></div>
);
const DASAR: RetroParams = { build: "sedang", shirt: "#6a9ac8", pants: "#3a3a40", pantsFrac: 0.22, hair: "cap", hairColor: "#3a2418", expr: "senang", armL: [-22, 10], armR: [22, -10] };
const TIGA: ["front", "sideR", "back"] = ["front", "sideR", "back"];

export const SheetAksesori: React.FC = () => {
  const kondisi: [string, Kondisi][] = [["basah", { basah: 1 }], ["lumpur ½", { lumpur: 0.5 }], ["lumpur 1", { lumpur: 1 }], ["debu", { debu: 1 }], ["sobek", { sobek: 1 }], ["gosong", { gosong: 1 }]];
  const alur: [number, Kondisi][] = [[0, {}], [40, { lumpur: 0.4 }], [80, { lumpur: 1, sobek: 0.4 }], [120, { lumpur: 1, sobek: 1, basah: 0.8 }]];
  const lokasi: Lokasi[] = ["pasar", "sekolah", "proyek", "pantai"];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#d6e4e0, #eaf1ec 70%, #b8cfc6)", fontFamily: "Inter, sans-serif", color: INK, padding: "4px 18px" }}>
      <Judul t="A · AKSESORI" s="29 jenis × depan / samping / belakang · slot kepala, wajah, leher, badan, pinggang, tangan, kaki, punggung" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 3 }}>
        {SEMUA_AKS.map((a) => (
          <Sel key={a} t={`${a} · ${SLOT_AKS[a]}`}>
            {TIGA.map((v) => <Kv key={v} p={{ ...DASAR, view: v, aksesori: [a], armR: v === "sideR" ? [-25, -40] : DASAR.armR }} dw={92} />)}
          </Sel>
        ))}
      </div>
      <Judul t="B · MOTIF & KONDISI KAIN" s="motif ikut bayangan badan · kondisi 0..1" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(13, 1fr)", gap: 3 }}>
        {MOTIF.map((m) => <Sel key={m} t={m}><Kv p={{ ...DASAR, motif: m, shirt: m === "batik" ? "#7a4a2a" : m === "loreng" ? "#5a6a3a" : DASAR.shirt }} dw={120} /></Sel>)}
        {kondisi.map(([n, k]) => <Sel key={n} t={n}><Kv p={{ ...DASAR, kondisi: k, expr: n === "gosong" ? "kaget" : "meringis" }} dw={120} /></Sel>)}
      </div>
      <Judul t="C · TULISAN KAOS & KONDISI PER ALUR" s="teksKaos (gag diegetik) · kondisiAt(f, kunci): baju makin kotor sesuai cerita" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 3 }}>
        {["SAYA BUKAN BMKG", "TIM\nLOMPAT", "JANGAN TANYA", "100% SANTUY"].map((t, i) => (
          <Sel key={t} t={`teksKaos ${i + 1}`}><Kv p={{ ...DASAR, teksKaos: t, shirt: ["#f2f0e8", "#c0392b", "#2a2a30", "#e2a23a"][i] }} dw={130} /></Sel>
        ))}
        {[0, 30, 60, 90, 120, 150].map((f) => <Sel key={f} t={`frame ${f}`}><Kv p={{ ...DASAR, kondisi: kondisiAt(f, alur), expr: f > 60 ? "sedih" : "senang" }} dw={130} /></Sel>)}
      </div>
      <Judul t="D · KOSTUM PROFESI" s="KOSTUM.<nama> · pakaiKostum(warga, nama) · kostumDariCerita(teks)" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 3 }}>
        {NAMA_KOSTUM.map((k, i) => {
          const dasar: RetroParams = { ...DASAR, umur: KOSTUM[k].anak ? "anak" : undefined, build: (["sedang", "kurus", "gendut", "pir", "kekar"] as const)[i % 5], hair: k === "ibuRumah" ? "bun" : "cap" };
          return (
            <Sel key={k} t={KOSTUM[k].label}>
              {TIGA.map((v) => <Kv key={v} p={{ ...pakaiKostum(dasar, k), view: v }} dw={74} />)}
            </Sel>
          );
        })}
      </div>
      <Judul t="E · KERUMUNAN PER LOKASI" s="wargaAcak(seed, { lokasi }) · kostum lokasi + kulit, umur, hijab, aksesori acak" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
        {lokasi.map((l, j) => (
          <Sel key={l} t={l}>{kerumunanWarga(7, [40, 50, 1, 70][j], { lokasi: l, pKostum: 0.7 }).map((w, i) => <Kv key={i} p={{ ...w, expr: "senang" }} dw={80} />)}</Sel>
        ))}
      </div>
    </AbsoluteFill>
  );
};
