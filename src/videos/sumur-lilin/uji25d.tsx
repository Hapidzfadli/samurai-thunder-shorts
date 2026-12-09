/* Lembar uji pemeran kartu 2D Sumur Lilin (QA cepat, tanpa dunia) */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { Kapsul } from "./kartu";
import { KartuHewan } from "../uji-acuan/hewan2d";
import { kartuDari } from "./pemeran";

const DAFTAR: string[] = [
  "raka_putar1", "raka_jalan_depan1", "raka_tertawa1", "raka_buka_papan2", "raka_turun_tali1", "raka_lemas1",
  "raka_batuk1", "raka_bingung1", "karso_putar1", "karso_turunkan_lilin2", "karso_tutup_papan4", "karso_tarik_tali1",
  "karso_bicara1", "karso_naik_tali1", "ijah_jalan1", "rt_jalan1", "dimas_jalan_depan1", "kambing_makan1",
];
export const Uji25D: React.FC = () => {
  const f = useCurrentFrame() + 20;
  return (
    <AbsoluteFill style={{ background: "#eadcc2" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 30, position: [0, 0, 20], near: 0.1, far: 100 }}>
        <Rig cam={{ pos: [0, 0.2, 22], look: [0, 0.2, 0], fov: 30, roll: 0 }} />
        <ambientLight intensity={1} />
        {DAFTAR.map((n, i) => {
          const x = (i % 3 - 1) * 1.9, y = 4.6 - Math.floor(i / 3) * 1.95;
          const h = kartuDari(n, f, undefined, n.includes("bicara"));
          if (!h) return null;
          if ("h" in h) return <KartuHewan key={n} h={h.h} position={[x, y - 0.9, 0]} rotY={1.2} />;
          return <Kapsul key={n} s={h.s} position={[x, y - 0.9, 0]} rotY={0} bayangan={!h.tali} />;
        })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
