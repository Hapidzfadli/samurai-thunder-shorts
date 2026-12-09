/* Lembar uji pemeran Retro Sumur Lilin: tiap tokoh 4 tampak + aksi kunci (QA cepat 2D) */
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { drawRetro } from "../../characters/drawRetro";
import { retroDari } from "./pemeran";

const Cv: React.FC<{ n: string; hadap?: number; f: number; label: string; bicara?: boolean }> = ({ n, hadap, f, label, bicara }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, 600, 1000);
    const h = retroDari(n, f, hadap, 0, 1, bicara);
    if (h && "p" in h) drawRetro(c, h.p);
  });
  return (
    <div style={{ width: 180, textAlign: "center", fontFamily: "sans-serif", fontSize: 15, color: "#3a2a1a" }}>
      <canvas ref={ref} width={600} height={1000} style={{ width: 180, height: 300 }} />
      <div>{label}</div>
    </div>
  );
};
const H = Math.PI / 2;
const DAFTAR: [string, number | undefined, string, boolean?][] = [
  ["raka_putar1", undefined, "Raka depan"], ["raka_putar1", 0.7, "Raka ¾"], ["raka_jalan1", H, "Raka samping"], ["raka_jalan1", Math.PI, "Raka belakang"], ["raka_tertawa1", -H, "tertawa"], ["raka_tertawa1", undefined, "tertawa depan"],
  ["raka_buka_papan2", -H, "buka papan"], ["raka_buka_papan6", -H, "angkat papan"], ["raka_turun_tali1", undefined, "turun tali"], ["raka_lemas1", undefined, "lemas"], ["raka_batuk1", -H, "batuk"], ["raka_bingung1", undefined, "bingung"],
  ["karso_putar1", undefined, "Karso depan"], ["karso_bicara1", 0.7, "Karso ¾ bicara", true], ["karso_jalan1", -H, "Karso samping"], ["karso_jalan1", Math.PI, "Karso belakang"], ["karso_turunkan_lilin2", H, "turunkan lilin"], ["karso_tarik_tali1", H, "tarik tali"],
  ["karso_tutup_papan4", H, "tutup papan"], ["karso_naik_tali1", undefined, "naik tali"], ["ijah_jalan1", 0.6, "Bu Ijah"], ["ijah_jalan1", Math.PI, "Bu Ijah blk"], ["rt_jalan1", -0.6, "Pak RT"], ["dimas_jalan1", H, "pemuda tani"],
];
export const Uji25D: React.FC = () => {
  const f = useCurrentFrame() + 20;
  return (
    <AbsoluteFill style={{ background: "#eadcc2", flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", padding: 10 }}>
      {DAFTAR.map(([n, h, l, b], i) => <Cv key={i} n={n} hadap={h} f={f} label={l} bicara={b} />)}
    </AbsoluteFill>
  );
};
