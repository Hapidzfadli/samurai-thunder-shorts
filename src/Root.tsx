import "@fontsource/anton/400.css";
import { UjiAcuan, PratinjauUjiAcuan, UJI_ACUAN_FRAMES, UJI_ACUAN_PICKS } from "./videos/uji-acuan";
import { RumahPintar, PratinjauRumahPintar, RUMAH_PINTAR_FRAMES, RUMAH_PINTAR_PICKS } from "./videos/rumah-pintar";
import "@fontsource/inter/600.css";
import "@fontsource/inter/800.css";
import React from "react";
import { Composition } from "remotion";
import { Watermark } from "./engine";
import { Tacoma, PratinjauTacoma, TACOMA_PICKS, TACOMA_FPS, TACOMA_FRAMES } from "./videos/tacoma";
import { SawahTikus, PratinjauSawah, SAWAH_PICKS, SAWAH_FPS, SAWAH_FRAMES } from "./videos/sawah-tikus";
import { PratinjauLatarSawah, LATAR_PICKS } from "./videos/sawah-tikus/latar";
import { SheetPemeranSawah, SheetPropertiSawah } from "./videos/sawah-tikus/sheets";
import { SheetPemeranTacoma, SheetPropertiTacoma, SheetGerakTacoma } from "./videos/tacoma/sheets";
import { OmbakLiar, OMBAK_FPS, OMBAK_FRAMES } from "./videos/ombak-liar";
import { SheetGayaRetro, UjiGayaRetro } from "./characters/sheets/StyleGuideRetro";
import { UjiBangunanRetro } from "./characters/sheets/BuildingStyleRetro";
import { SheetGerakRetro } from "./characters/sheets/MotionSheetRetro";
import { SheetWajahHidup, StripKedip } from "./characters/sheets/WajahHidupSheet";
import { SheetBadanHidup } from "./characters/sheets/BadanHidupSheet";
import {
  KotakKomputer,
  KOMPLEKS_FRAMES,
  UjiKompleks,
  PratinjauKotakV6,
  KOTAK_V6_PICKS,
  SubtitelKompleks,
  InsertRindu,
  INSERT_FRAMES,
  InsertXray,
  XRAY_FRAMES,
  SheetPemeranKotak,
  SheetAksiKotak,
  SheetPropsKotak,
  LatarKotakA,
  LatarKotakB,
  LatarKotakC,
  LatarKotakD,
  LatarKotakE,
  LatarKotakCAtas,
  UjiKameraKotak,
} from "./videos/kotak-komputer";
import {
  LubangNasi,
  LUBANG_NASI_FRAMES,
  PratinjauLubangNasiVideo,
  LUBANG_NASI_PICKS,
  SheetPemeranLubangNasi,
  PratinjauLubangNasi,
  PRATINJAU_LN_FRAMES,
  PratinjauBlenderLubangNasi,
  PRATINJAU_BLENDER_FRAMES,
} from "./videos/lubang-nasi";
import {
  KursiBalon,
  KURSI_BALON_FRAMES,
  PratinjauKursiBalonVideo,
  KURSI_BALON_PICKS,
  SheetPemeranKursiBalon,
  KartuPutaranPemeranKursiBalon,
} from "./videos/kursi-balon";
import {
  KeretaPasir,
  KERETA_PASIR_FPS,
  KERETA_PASIR_FRAMES,
  PratinjauKeretaPasir,
  KERETA_PASIR_PICKS,
} from "./videos/kereta-pasir";
import {
  DokterBakteri,
  DOKTER_BAKTERI_FPS,
  DOKTER_BAKTERI_FRAMES,
  PratinjauDokterBakteri,
  DOKTER_BAKTERI_PICKS,
  SheetPemeranDokterBakteri,
} from "./videos/dokter-bakteri";
import {
  RoketRel,
  ROKET_REL_FPS,
  ROKET_REL_FRAMES,
  PratinjauRoketRel,
  ROKET_REL_PICKS,
  TurDuniaRoketRel,
  SheetPemeranRoketRel,
} from "./videos/roket-rel";
import { TUR_DUNIA_PICKS } from "./videos/roket-rel/world";
import {
  BateraiBantal,
  BATERAI_BANTAL_FPS,
  BATERAI_BANTAL_FRAMES,
  PratinjauBateraiBantal,
  BATERAI_BANTAL_PICKS,
  SheetPemeranBateraiBantal,
} from "./videos/baterai-bantal";
import { KitCatalog, KIT_CATALOG_FRAMES } from "./kits/KitCatalog";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* ================================================================ VIDEO 7: BOM DI BAWAH BANTAL (60 fps Blender + Blendkit PBR) */}
      <Composition id="BateraiBantal" component={BateraiBantal} durationInFrames={BATERAI_BANTAL_FRAMES} fps={BATERAI_BANTAL_FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauBateraiBantal" component={PratinjauBateraiBantal} durationInFrames={BATERAI_BANTAL_PICKS.length} fps={BATERAI_BANTAL_FPS} width={1080} height={1920} />
      <Composition id="SheetPemeranBateraiBantal" component={SheetPemeranBateraiBantal} durationInFrames={1} fps={30} width={2400} height={1200} />

      {/* ================================================================ VIDEO 6: ROKET REL 1.017 KM/JAM (60 fps Blender + Hybrid PBR) */}
      <Composition id="RoketRel" component={RoketRel} durationInFrames={ROKET_REL_FRAMES} fps={ROKET_REL_FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauRoketRel" component={PratinjauRoketRel} durationInFrames={ROKET_REL_PICKS.length} fps={ROKET_REL_FPS} width={1080} height={1920} />
      <Composition id="TurDuniaRoketRel" component={TurDuniaRoketRel} durationInFrames={TUR_DUNIA_PICKS.length} fps={ROKET_REL_FPS} width={1080} height={1920} />
      <Composition id="SheetPemeranRoketRel" component={SheetPemeranRoketRel} durationInFrames={1} fps={30} width={2400} height={1200} />

      {/* ================================================================ VIDEO 5: DOKTER MINUM BAKTERI? (60 fps Hybrid PBR) */}
      <Composition id="DokterBakteri" component={DokterBakteri} durationInFrames={DOKTER_BAKTERI_FRAMES} fps={DOKTER_BAKTERI_FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauDokterBakteri" component={PratinjauDokterBakteri} durationInFrames={DOKTER_BAKTERI_PICKS.length} fps={DOKTER_BAKTERI_FPS} width={1080} height={1920} />
      <Composition id="SheetPemeranDokterBakteri" component={SheetPemeranDokterBakteri} durationInFrames={1} fps={30} width={2400} height={1200} />

      {/* ================================================================ VIDEO 4: KENAPA KERETA BAWA PASIR? (60 fps Hybrid PBR) */}
      <Composition id="SheetWajahHidup" component={SheetWajahHidup} durationInFrames={1} fps={60} width={1900} height={980} />
      <Composition id="StripKedip" component={StripKedip} durationInFrames={1} fps={60} width={1900} height={520} />
      <Composition id="SheetBadanHidup" component={SheetBadanHidup} durationInFrames={1} fps={60} width={1000} height={1000} />
      <Composition id="KeretaPasir" component={KeretaPasir} durationInFrames={KERETA_PASIR_FRAMES} fps={KERETA_PASIR_FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauKeretaPasir" component={PratinjauKeretaPasir} durationInFrames={KERETA_PASIR_PICKS.length} fps={KERETA_PASIR_FPS} width={1080} height={1920} />

      {/* ================================================================ VIDEO 3: TERBANG 4.900 M PAKAI KURSI TAMAN (v1) */}
      <Composition id="KursiBalon" component={KursiBalon} durationInFrames={KURSI_BALON_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauKursiBalonVideo" component={PratinjauKursiBalonVideo} durationInFrames={KURSI_BALON_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="SheetPemeranKursiBalon" component={SheetPemeranKursiBalon} durationInFrames={1} fps={30} width={2400} height={1880} />
      <Composition id="KartuPutaranPemeranKursiBalon" component={KartuPutaranPemeranKursiBalon} durationInFrames={7} fps={30} width={1400} height={920} />

      {/* ================================================================ VIDEO 1: LUBANG NASI 15 CM (v5) */}
      <Composition id="LubangNasi" component={LubangNasi} durationInFrames={LUBANG_NASI_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauLubangNasiVideo" component={PratinjauLubangNasiVideo} durationInFrames={LUBANG_NASI_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauBlenderLubangNasi" component={PratinjauBlenderLubangNasi} durationInFrames={PRATINJAU_BLENDER_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauLubangNasi" component={PratinjauLubangNasi} durationInFrames={PRATINJAU_LN_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Tacoma" component={Tacoma} durationInFrames={TACOMA_FRAMES} fps={TACOMA_FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="OmbakLiar" component={OmbakLiar} durationInFrames={OMBAK_FRAMES} fps={OMBAK_FPS} width={1080} height={1920} />
      <Composition id="PratinjauTacoma" component={PratinjauTacoma} durationInFrames={TACOMA_PICKS.length} fps={TACOMA_FPS} width={1080} height={1920} />
      <Composition id="SheetPemeranTacoma" component={SheetPemeranTacoma} durationInFrames={1} fps={60} width={2400} height={1620} />
      <Composition id="SheetPropertiTacoma" component={SheetPropertiTacoma} durationInFrames={1} fps={60} width={2400} height={1600} />
      <Composition id="SawahTikus" component={SawahTikus} durationInFrames={SAWAH_FRAMES} fps={SAWAH_FPS} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="PratinjauSawah" component={PratinjauSawah} durationInFrames={SAWAH_PICKS.length} fps={SAWAH_FPS} width={1080} height={1920} />
      <Composition id="PratinjauLatarSawah" component={PratinjauLatarSawah} durationInFrames={LATAR_PICKS} fps={60} width={1080} height={1920} />
      <Composition id="SheetPemeranSawah" component={SheetPemeranSawah} durationInFrames={1} fps={60} width={2400} height={1000} />
      <Composition id="SheetPropertiSawah" component={SheetPropertiSawah} durationInFrames={1} fps={60} width={2400} height={1400} />
      <Composition id="SheetGerakTacoma" component={SheetGerakTacoma} durationInFrames={1} fps={60} width={2400} height={2200} />
      <Composition id="SheetPemeranLubangNasi" component={SheetPemeranLubangNasi} durationInFrames={1} fps={30} width={2400} height={1150} />

      {/* ================================================================ VIDEO 2: KOTAK KOMPUTER ITU BERSIN (v6) */}
      <Composition id="KotakKomputer" component={KotakKomputer} durationInFrames={KOMPLEKS_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="UjiKompleks" component={UjiKompleks} durationInFrames={KOMPLEKS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauKotakV6" component={PratinjauKotakV6} durationInFrames={KOTAK_V6_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="SubtitelKompleks" component={SubtitelKompleks} durationInFrames={KOMPLEKS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="InsertRindu" component={InsertRindu} durationInFrames={INSERT_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="InsertXray" component={InsertXray} durationInFrames={XRAY_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SheetPemeranKotak" component={SheetPemeranKotak} durationInFrames={1} fps={30} width={2400} height={1140} />
      {[0, 1, 2].map((i) => (
        <Composition key={i} id={`SheetAksiKotak${i + 1}`} component={SheetAksiKotak} defaultProps={{ part: i }} durationInFrames={1} fps={30} width={2400} height={1960} />
      ))}
      <Composition id="SheetPropsKotak" component={SheetPropsKotak} durationInFrames={1} fps={30} width={2400} height={1560} />
      {[
        ["A", LatarKotakA],
        ["B", LatarKotakB],
        ["C", LatarKotakC],
        ["D", LatarKotakD],
        ["E", LatarKotakE],
      ].map(([k, C]) => (
        <Composition key={k as string} id={`LatarKotak${k}`} component={C as React.FC} durationInFrames={1} fps={30} width={1080} height={1920} />
      ))}
      <Composition id="LatarKotakCAtas" component={LatarKotakCAtas} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="UjiKameraKotak" component={UjiKameraKotak} durationInFrames={360} fps={30} width={1080} height={1920} />

      {/* ================================================================ PANDUAN GAYA & GERAKAN RETRO */}
      <Composition id="SheetGayaRetro" component={SheetGayaRetro} durationInFrames={1} fps={30} width={2400} height={1140} />
      <Composition id="UjiGayaRetro" component={UjiGayaRetro} durationInFrames={3} fps={30} width={1080} height={1920} />
      <Composition id="UjiBangunanRetro" component={UjiBangunanRetro} durationInFrames={3} fps={30} width={1080} height={1920} />
      {[0, 1, 2, 3].map((i) => (
        <Composition key={i} id={`SheetGerakRetro${i + 1}`} component={SheetGerakRetro} defaultProps={{ part: i }} durationInFrames={1} fps={30} width={2400} height={i < 3 ? 2430 : 980} />
      ))}
      <Composition id="WatermarkSaja" component={Watermark} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="UjiAcuan" component={UjiAcuan} durationInFrames={UJI_ACUAN_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="RumahPintar" component={RumahPintar} durationInFrames={RUMAH_PINTAR_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauRumahPintar" component={PratinjauRumahPintar} durationInFrames={RUMAH_PINTAR_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauUjiAcuan" component={PratinjauUjiAcuan} durationInFrames={UJI_ACUAN_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="KitCatalog" component={KitCatalog} durationInFrames={KIT_CATALOG_FRAMES} fps={60} width={1920} height={1080} />
    </>
  );
};
