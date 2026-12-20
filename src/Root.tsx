import { UjiKendaraan } from "./videos/perang-khatulistiwa/UjiKendaraan";
import "@fontsource/anton/400.css";
import { PawangHujan, PratinjauPawangHujan, PH_FRAMES, PH_PICKS } from "./videos/pawang-hujan";
import { LeleSumur, PratinjauLeleSumur, LS_FRAMES, LS_PICKS } from "./videos/lele-sumur";
import { LompatBareng, PratinjauLompatBareng, LB_FRAMES, LB_PICKS } from "./videos/lompat-bareng";
import { PohonAsam, PratinjauPohonAsam, PA_FRAMES, PA_PICKS } from "./videos/pohon-asam";
import { RumahJalanKaki, PratinjauRumahJalanKaki, RJK_FRAMES, RJK_PICKS } from "./videos/rumah-jalan-kaki";
import { PerangKhatulistiwa, PratinjauPerangKhatulistiwa, PK_FRAMES, PK_PICKS } from "./videos/perang-khatulistiwa";
import { PerangRendang, PratinjauPerangRendang, PR_FRAMES, PR_PICKS } from "./videos/perang-rendang";
import { MobilJemuran, PratinjauMobilJemuran, MJ_FRAMES, MJ_PICKS } from "./videos/mobil-jemuran";
import { Biopori, PratinjauBiopori, BP_FRAMES, BP_PICKS } from "./videos/biopori";
import { KentutBalon, PratinjauKentutBalon, KB_FRAMES, KB_PICKS } from "./videos/kentut-balon";
import { SungaiBambu, ThumbSungaiBambu, PratinjauSungaiBambu, SB_FRAMES, SB_PICKS } from "./videos/sungai-bambu";
import { UjiAcuan, PratinjauUjiAcuan, UJI_ACUAN_FRAMES, UJI_ACUAN_PICKS } from "./videos/uji-acuan";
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
import { PratinjauLatarLotito } from "./videos/lotito/latar";
import { KatalogKarakter, KatalogKit, KIT_LIST } from "./kit/katalog";
import { Lotito, PratinjauLotito, StripLotito, LOTITO_FRAMES, LOTITO_PICKS } from "./videos/lotito";
import { SheetPemeranLotito, SheetGerakLotito, SheetPropertiLotito } from "./videos/lotito/sheets";
import { SheetPemeranMarshall, SheetPropertiMarshall } from "./videos/marshall/sheets";
import { SheetBadanHidup } from "./characters/sheets/BadanHidupSheet";
import { SheetPemeranHacker, SheetGerakHacker, SheetPropertiHacker } from "./videos/hacker-gagal/sheets";
import { KalibrasiKit } from "./videos/hacker-gagal/kalibrasi";
import { KalibrasiBlendkitModel, KalibrasiBlendkitTekstur } from "./videos/blendkit/kalibrasi";
import { PratinjauLatarHacker, LATAR_HACKER_PICKS } from "./videos/hacker-gagal/latar";
import { HackerGagal, PratinjauHacker, HG_PICKS, HG_FRAMES } from "./videos/hacker-gagal";
import { LembarTokohLodz } from "./videos/trem-lodz/lembar";
import { LembarDimasGenteng } from "./videos/dimas-genteng/lembar";
import { LembarAsetKampung } from "./videos/dimas-genteng/lembar-aset";
import { LembarTokoh25 } from "./videos/dimas-genteng/lembar25";
import { DimasGenteng, PratinjauDimasGenteng, DIMAS_GENTENG_FRAMES, DG_PICKS } from "./videos/dimas-genteng";
import { KambingKabur, PratinjauKambingKabur, KAMBING_KABUR_FRAMES, KK_PICKS } from "./videos/kambing-kabur";
import { LembarGerakan, GERAKAN_DASAR, MENCUCI } from "./videos/uji-acuan/gerakan2d";
import { DIMAS as DIMAS_2D, BU_IJAH as BU_IJAH_2D } from "./videos/dimas-genteng/cast";
import { TremLodz, PratinjauTremLodz, TREM_LODZ_FRAMES, TREM_PICKS } from "./videos/trem-lodz";
import { UjiBadanHidup, UJI_BADAN_FRAMES, UjiWajahHidup, UJI_FRAMES } from "./videos/marshall/uji";
import { SheetWajahHidup, StripKedip } from "./characters/sheets/WajahHidupSheet";
import { SheetUpgradeTokoh } from "./characters/sheets/UpgradeTokohSheet";
import { SheetUjiDetail, SheetUjiDetailZoom } from "./characters/sheets/UjiDetailSheet";
import { UjiDetailKlip, UJI_DETAIL_FRAMES } from "./characters/sheets/UjiDetailKlip";
import { SheetAksesori } from "./characters/sheets/AksesoriSheet";
import { SheetGayaKacang, SheetBaju3d } from "./characters/sheets/GayaKacangSheet";
import { UjiRelief } from "./characters/sheets/UjiRelief";
import { RoySullivan, PratinjauRoy, PratinjauCepatRoy, PRATINJAU_STEP, ROY_PICKS, ROY_FRAMES } from "./videos/roy-sullivan";
import { SheetGerakRetro } from "./characters/sheets/MotionSheetRetro";
import { SheetAksiKerja } from "./characters/sheets/AksiSheet";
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
import { QaKampungModern, QA_KM_FRAMES } from "./kits/kampung-modern/QaKampungModern";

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
      <Composition id="SheetAksesori" component={SheetAksesori} durationInFrames={1} fps={30} width={2400} height={1960} />
      <Composition id="SheetUpgradeTokoh" component={SheetUpgradeTokoh} durationInFrames={1} fps={30} width={2400} height={1760} />
      <Composition id="SheetUjiDetail" component={SheetUjiDetail} durationInFrames={1} fps={30} width={1200} height={1560} />
      <Composition id="SheetUjiDetailZoom" component={SheetUjiDetailZoom} durationInFrames={1} fps={30} width={1990} height={800} />
      <Composition id="SheetBaju3d" component={SheetBaju3d} durationInFrames={1} fps={30} width={1320} height={1660} />
      <Composition id="UjiRelief" component={UjiRelief} durationInFrames={90} fps={30} width={1080} height={1080} />
      <Composition id="SheetGayaKacang" component={SheetGayaKacang} durationInFrames={1} fps={30} width={1300} height={1560} />
      <Composition id="UjiDetailKlip" component={UjiDetailKlip} durationInFrames={UJI_DETAIL_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="UjiKacangKlip" component={UjiDetailKlip} durationInFrames={UJI_DETAIL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ kacang: true }} />
      <Composition id="UjiKendaraanPK" component={UjiKendaraan} durationInFrames={30} fps={30} width={1080} height={1920} defaultProps={{ mode: 0 }} />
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
      <Composition id="SheetPemeranHacker" component={SheetPemeranHacker} durationInFrames={1} fps={60} width={2400} height={1100} />
      <Composition id="SheetGerakHacker" component={SheetGerakHacker} durationInFrames={1} fps={60} width={1600} height={900} />
      <Composition id="SheetPropertiHacker" component={SheetPropertiHacker} durationInFrames={1} fps={60} width={2400} height={1500} />
      <Composition id="HackerGagal" component={HackerGagal} durationInFrames={HG_FRAMES} fps={60} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="PratinjauHacker" component={PratinjauHacker} durationInFrames={HG_PICKS.length} fps={60} width={1080} height={1920} />
      <Composition id="PratinjauLatarHacker" component={PratinjauLatarHacker} durationInFrames={LATAR_HACKER_PICKS} fps={60} width={1080} height={1920} />
      <Composition id="KalibrasiBlendkitModel" component={KalibrasiBlendkitModel} durationInFrames={1} fps={60} width={2200} height={1100} defaultProps={{ kat: "mobil" }} />
      <Composition id="KalibrasiBlendkitTekstur" component={KalibrasiBlendkitTekstur} durationInFrames={1} fps={60} width={2200} height={1500} />
      <Composition id="KalibrasiKit" component={KalibrasiKit} durationInFrames={1} fps={60} width={2200} height={1500} />
      <Composition id="UjiBadanHidup" component={UjiBadanHidup} durationInFrames={UJI_BADAN_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="LembarTokohLodz" component={LembarTokohLodz} durationInFrames={1} fps={30} width={2400} height={1100} />
      <Composition id="TremLodz" component={TremLodz} durationInFrames={TREM_LODZ_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauTremLodz" component={PratinjauTremLodz} durationInFrames={TREM_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="LembarDimasGenteng" component={LembarDimasGenteng} durationInFrames={1} fps={30} width={3000} height={1100} />
      <Composition id="LembarAsetKampung" component={LembarAsetKampung} durationInFrames={1} fps={30} width={3000} height={1500} />
      <Composition id="LembarTokoh25" component={LembarTokoh25} durationInFrames={1} fps={30} width={3000} height={1300} />
      <Composition id="DimasGenteng" component={DimasGenteng} durationInFrames={DIMAS_GENTENG_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauDimasGenteng" component={PratinjauDimasGenteng} durationInFrames={DG_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="LembarGerakanDasar" component={() => <LembarGerakan judul="Lembar Gerakan — Dimas (gerakan dasar)" tokoh={DIMAS_2D} gerakan={GERAKAN_DASAR} />} durationInFrames={1} fps={30} width={1800} height={2150} />
      <Composition id="LembarGerakanContoh" component={() => <LembarGerakan judul="Lembar Gerakan — Bu Ijah (contoh gerakan khusus)" tokoh={BU_IJAH_2D} gerakan={[MENCUCI]} />} durationInFrames={1} fps={30} width={1800} height={480} />
      <Composition id="KambingKabur" component={KambingKabur} durationInFrames={KAMBING_KABUR_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauKambingKabur" component={PratinjauKambingKabur} durationInFrames={KK_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="PawangHujan" component={PawangHujan} durationInFrames={PH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauPawangHujan" component={PratinjauPawangHujan} durationInFrames={PH_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="LompatBareng" component={LompatBareng} durationInFrames={LB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauLompatBareng" component={PratinjauLompatBareng} durationInFrames={LB_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="PohonAsam" component={PohonAsam} durationInFrames={PA_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauPohonAsam" component={PratinjauPohonAsam} durationInFrames={PA_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="RumahJalanKaki" component={RumahJalanKaki} durationInFrames={RJK_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauRumahJalanKaki" component={PratinjauRumahJalanKaki} durationInFrames={RJK_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="PerangKhatulistiwa" component={PerangKhatulistiwa} durationInFrames={PK_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauPerangKhatulistiwa" component={PratinjauPerangKhatulistiwa} durationInFrames={PK_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="PerangRendang" component={PerangRendang} durationInFrames={PR_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauPerangRendang" component={PratinjauPerangRendang} durationInFrames={PR_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="MobilJemuran" component={MobilJemuran} durationInFrames={MJ_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauMobilJemuran" component={PratinjauMobilJemuran} durationInFrames={MJ_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="LeleSumur" component={LeleSumur} durationInFrames={LS_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauLeleSumur" component={PratinjauLeleSumur} durationInFrames={LS_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="Biopori" component={Biopori} durationInFrames={BP_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauBiopori" component={PratinjauBiopori} durationInFrames={BP_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="KentutBalon" component={KentutBalon} durationInFrames={KB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="SungaiBambu" component={SungaiBambu} durationInFrames={SB_FRAMES} fps={30} width={1920} height={1080} defaultProps={{ withAudio: true, uji: "" }} />
      <Composition id="PratinjauSungaiBambu" component={PratinjauSungaiBambu} durationInFrames={SB_PICKS.length} fps={30} width={1920} height={1080} />
      <Composition id="ThumbSungaiBambu" component={ThumbSungaiBambu} durationInFrames={1} fps={30} width={1280} height={720} />
      <Composition id="PratinjauKentutBalon" component={PratinjauKentutBalon} durationInFrames={KB_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="UjiAcuan" component={UjiAcuan} durationInFrames={UJI_ACUAN_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauUjiAcuan" component={PratinjauUjiAcuan} durationInFrames={UJI_ACUAN_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="UjiWajahHidup" component={UjiWajahHidup} durationInFrames={UJI_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="SheetPemeranMarshall" component={SheetPemeranMarshall} durationInFrames={1} fps={60} width={2400} height={1100} />
      <Composition id="SheetPropertiMarshall" component={SheetPropertiMarshall} durationInFrames={1} fps={60} width={2400} height={1180} />
      <Composition id="SheetPemeranLotito" component={SheetPemeranLotito} durationInFrames={1} fps={60} width={2400} height={1160} />
      <Composition id="SheetPropertiLotito" component={SheetPropertiLotito} durationInFrames={1} fps={60} width={2400} height={1500} />
      <Composition id="Lotito" component={Lotito} durationInFrames={LOTITO_FRAMES} fps={60} width={1080} height={1920} />
      <Composition id="PratinjauLotito" component={PratinjauLotito} durationInFrames={LOTITO_PICKS.length} fps={60} width={1080} height={1920} />
      <Composition id="RoySullivan" component={RoySullivan} durationInFrames={ROY_FRAMES} fps={60} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="PratinjauCepatRoy" component={PratinjauCepatRoy} durationInFrames={Math.ceil(ROY_FRAMES / PRATINJAU_STEP)} fps={60 / PRATINJAU_STEP} width={1080} height={1920} />
      <Composition id="PratinjauRoy" component={PratinjauRoy} durationInFrames={ROY_PICKS.length} fps={60} width={1080} height={1920} />
      <Composition id="StripLotito" component={StripLotito} durationInFrames={12} fps={60} width={1080} height={1920} defaultProps={{ start: 0, step: 6 }} />
      {KIT_LIST.map((k) => <Composition key={k} id={`Katalog-${k}`} component={KatalogKit} defaultProps={{ kit: k }} durationInFrames={1} fps={60} width={1080} height={1920} />)}
      <Composition id="KatalogKarakter" component={KatalogKarakter} durationInFrames={240} fps={60} width={1080} height={1920} />
      <Composition id="PratinjauLatarLotito" component={PratinjauLatarLotito} durationInFrames={6} fps={60} width={1080} height={1920} />
      <Composition id="SheetGerakLotito" component={SheetGerakLotito} durationInFrames={1} fps={60} width={2400} height={2200} />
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
      <Composition id="SheetPropsKotak" component={SheetPropsKotak} durationInFrames={1} fps={30} width={2400} height={1760} />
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
      <Composition id="SheetAksiKerja" component={SheetAksiKerja} defaultProps={{ part: 0 }} durationInFrames={1} fps={30} width={2120} height={5700} />
      <Composition id="SheetAksiSinkron" component={SheetAksiKerja} defaultProps={{ part: 1 }} durationInFrames={1} fps={30} width={2660} height={1460} />
      <Composition id="WatermarkSaja" component={Watermark} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="QaKampungModern" component={QaKampungModern} durationInFrames={QA_KM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KitCatalog" component={KitCatalog} durationInFrames={KIT_CATALOG_FRAMES} fps={60} width={1920} height={1080} />
    </>
  );
};
