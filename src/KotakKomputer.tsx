/* Komposisi utuh "KOTAK KOMPUTER ITU BERSIN" v6 (1560 frame = 52 dtk):
 * menggabungkan UjiKompleks (dunia 3D + HUD penerbangan) + InsertRindu (real f=130..202,
 * tepat setelah 5 paku selesai dipalu) + InsertXray (real f=1130..1205) + Watermark + SubtitelKompleks.
 * Dilengkapi PratinjauKotakV6 (18 frame kunci aksi) untuk QA lembar kontak cepat sebelum render penuh. */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { UjiKompleks, KOMPLEKS_FRAMES } from "./KompleksKotak";
import { InsertRindu, INSERT_FRAMES } from "./InsertRindu";
import { InsertXray } from "./InsertXray";
import { Watermark } from "./Watermark";
import { SubtitelKompleks } from "./SubtitelKompleks";

export const RINDU_FROM = 130;
export const XRAY_FROM = 1130;
export const XRAY_DUR = 75;

export const KotakKomputer: React.FC<{ withAudio?: boolean }> = ({ withAudio = false }) => {
  const f = useCurrentFrame();
  const inOverlay = (f >= RINDU_FROM && f < RINDU_FROM + INSERT_FRAMES) || (f >= XRAY_FROM && f < XRAY_FROM + XRAY_DUR);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {withAudio && <Audio src={staticFile("audio/kompleks_master.mp3")} />}
      <UjiKompleks overlayActive={inOverlay} />
      <Sequence from={RINDU_FROM} durationInFrames={INSERT_FRAMES} name="InsertRindu">
        <InsertRindu />
      </Sequence>
      <Sequence from={XRAY_FROM} durationInFrames={XRAY_DUR} name="InsertXray">
        <InsertXray />
      </Sequence>
      <Watermark />
      <SubtitelKompleks />
    </AbsoluteFill>
  );
};

/** 18 frame kunci (real frame) yang mencakup seluruh 10 perbaikan aksi v6 untuk QA lembar kontak */
export const KOTAK_V6_PICKS: number[] = [
  20,   // Bryn melempar bekal masuk peti
  62,   // Bryn mengintip + acung jempol di peti
  86,   // Palu #1 + percikan + Dara menstensil
  104,  // Palu #3 (Seamus bergeser)
  122,  // Palu #5 (semua 5 paku masuk sebelum InsertRindu!)
  180,  // InsertRindu (TERLALU MAHAL)
  206,  // Seamus & Dara jongkok mengangkat peti
  285,  // Membawa peti ke bandara
  372,  // Dialog loket Bu Marla ("Isinya apa, Pak?") + Seamus gugup berkeringat
  408,  // Forklift + operator mengangkat & mendorong peti ke ramp
  550,  // Palka: Bryn memegang & menyapukan senter
  588,  // Palka: Bryn minum botol air
  625,  // Palka: turbulensi (peti + isi berguncang)
  785,  // Terbang: pesawat di awan + HUD HARI 3
  1100, // Bea Cukai: alarm sinar-X & reaksi kaget menunjuk monitor
  1228, // Linggis: Hank menarik kuat + paku tercabut melesat keluar
  1390, // FBI: Agen 1 maju mengacungkan lencana emas ("FBI. Anda kami periksa.")
  1518, // First Class: Bryn mengangkat gelas bersulang + pengawal melirik kesal
];

export const PratinjauKotakV6: React.FC = () => {
  const i = useCurrentFrame();
  const pick = KOTAK_V6_PICKS[Math.min(i, KOTAK_V6_PICKS.length - 1)];
  return (
    <AbsoluteFill>
      <Sequence from={i - pick}>
        <KotakKomputer withAudio={false} />
      </Sequence>
      <div style={{ position: "absolute", top: 20, left: 20, fontFamily: "Inter, sans-serif", fontSize: 38, fontWeight: 900, color: "#0f0", textShadow: "0 2px 4px #000" }}>
        f{pick}
      </div>
    </AbsoluteFill>
  );
};

export { KOMPLEKS_FRAMES };
