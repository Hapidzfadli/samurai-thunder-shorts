import "@fontsource/anton/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/800.css";
import "@fontsource/noto-serif-jp/900.css";
import { Composition } from "remotion";
import { ApacheDetailed, TOTAL_FRAMES_APACHE } from "./ApacheDetailed";
import { CharacterShowcase } from "./CharacterShowcase";
import { RailroadExpansion, TOTAL_FRAMES_RAILROAD } from "./RailroadExpansion";
import { CHARACTER_PRESETS } from "./three/characters";
import { SamuraiThunder, TOTAL_FRAMES } from "./SamuraiThunder";
import { SamuraiThunderPart2, TOTAL_FRAMES_P2 } from "./SamuraiThunderPart2";
import { TOTAL_FRAMES_WEWE, WeweGombel } from "./WeweGombel";
import { Genderuwo, TOTAL_FRAMES_GEN } from "./Genderuwo";
import { Rani, TOTAL_FRAMES_RANI } from "./Rani";
import { Nyamuk, TOTAL_FRAMES_NYAMUK } from "./Nyamuk";
import { Level30, TOTAL_FRAMES_L30 } from "./Level30";
import { Soda, TOTAL_FRAMES_SODA } from "./Soda";
import { Paket, TOTAL_FRAMES_PAKET } from "./Paket";
import { Kos, TOTAL_FRAMES_KOS } from "./Kos";
import { Lift, TOTAL_FRAMES_LIFT } from "./Lift";
import { SheetLift, SheetLiftExpr } from "./SheetLift";
import { SheetKaraoke } from "./SheetKaraoke";
import { SheetMisi } from "./SheetMisi";
import { MotionTest, MOTION_TEST_FRAMES } from "./MotionTest";
import { RigTest, RIG_TEST_FRAMES } from "./RigTest";
import { Misi, TOTAL_FRAMES_MISI } from "./Misi";
import { SheetWar } from "./SheetWar";
import { SheetSehat } from "./SheetSehat";
import { Hamil, TOTAL_FRAMES_HAMIL } from "./Hamil";
import { SheetAncol } from "./SheetAncol";
import { Ancol3DTest } from "./Ancol3DTest";
import { Ancol3D, TOTAL_FRAMES_A3 } from "./Ancol3D";
import { Molase, TOTAL_FRAMES_M } from "./Molase";
import { SheetSadap } from "./SheetSadap";
import { Kabayan, TOTAL_FRAMES_KBY } from "./Kabayan";
import { StyleEmuA, StyleEmuB } from "./StyleEmu";
import { Kelompok, TOTAL_FRAMES_KEL } from "./Kelompok";
import { SheetKelompok, SheetKelompokExpr, SheetKelompokProps } from "./SheetKelompok";
import { SheetNawas, SheetNawasExpr, SheetNawasProps } from "./SheetNawas";
import { Nawas, TOTAL_FRAMES_NW } from "./Nawas";
import { SheetAwan, SheetAwanProps } from "./SheetAwan";
import { Awan, TOTAL_FRAMES_AW } from "./Awan";
import { SheetSurabaya, SheetSurabayaInggris, SheetSurabayaWajah } from "./SheetSurabaya";
import { Surabaya, TOTAL_FRAMES_SB } from "./Surabaya";
import { Emu, TOTAL_FRAMES_EMU } from "./Emu";
import { H_KBY, SheetKabayan, SheetKabayanExpr, SheetKabayanPropDapur, SheetKabayanPropKampung, SheetKabayanPropSawah, SheetKabayanSawah } from "./SheetKabayan";
import { AbuNawas, TOTAL_FRAMES_ABU } from "./AbuNawas";
import { H_ABU, SheetAbu, SheetAbuAula, SheetAbuCerita, SheetAbuExpr, SheetAbuIstana, SheetAbuRumah } from "./SheetAbu";
import { Sadap, TOTAL_FRAMES_S } from "./Sadap";
import { H_SADAP, SheetSadapBareskrim, SheetSadapIstana, SheetSadapKerja, SheetSadapServer, SheetSadapWarung } from "./SheetSadapProps";
import { SheetPropsDapur, SheetPropsKantor, SheetPropsLuar, SheetPropsSidang, SheetPropsTangki } from "./SheetMolaseProps";
import { Ancol, TOTAL_FRAMES_ANCOL } from "./Ancol";
import { Perang, TOTAL_FRAMES_PERANG } from "./Perang";
import { Karaoke, TOTAL_FRAMES_KARAOKE } from "./Karaoke";
import { Bandung, TOTAL_FRAMES_BANDUNG } from "./Bandung";
import { SheetBandungKarakter, SheetBandungProperti } from "./SheetBandung";
import { Kelelawar, TOTAL_FRAMES_KELELAWAR } from "./Kelelawar";
import { Napoleon, TOTAL_FRAMES_NAPOLEON } from "./Napoleon";
import { UjiSinema, TOTAL_FRAMES_UJI } from "./UjiSinema";
import { UjiKejar, TOTAL_FRAMES_KEJAR } from "./UjiKejar";
import { SheetNapoleonKarakter, SheetNapoleonEkspresi } from "./SheetNapoleon";
import { RedChief, TOTAL_FRAMES_REDCHIEF } from "./RedChief";
import { UjiAksiRedChief, TOTAL_FRAMES_UJI_RC } from "./UjiAksiRedChief";
import { PratinjauRedChief, TOTAL_FRAMES_PRATINJAU_RC } from "./PratinjauRedChief";
import { PratinjauEureka, TOTAL_FRAMES_PRATINJAU_EU } from "./PratinjauEureka";
import { PratinjauTarantula, TOTAL_FRAMES_PRATINJAU_TA } from "./PratinjauTarantula";
import { StoryboardTarantula, TOTAL_FRAMES_STORYBOARD_TA } from "./StoryboardTarantula";
import { Tarantula, TOTAL_FRAMES_TA, PratinjauVideoTarantula, TA_PICKS } from "./Tarantula";
import { UjiGerakEureka, TOTAL_UJI_GERAK } from "./UjiGerakEureka";
import { Eureka, TOTAL_FRAMES_EU } from "./Eureka";
import { PratinjauTerowongan, TOTAL_FRAMES_PRATINJAU_T } from "./PratinjauTerowongan";
import { Terowongan, TOTAL_FRAMES_TEROWONGAN } from "./Terowongan";
import { UjiAksiTerowongan, TOTAL_FRAMES_UJI_AKSI } from "./UjiAksiTerowongan";
import { SheetBentukTubuh } from "./SheetBentukTubuh";
import { SheetArchimedes } from "./SheetArchimedes";
import { SheetTarantula } from "./SheetTarantula";
import { SheetGayaRetro, UjiGayaRetro } from "./UjiGayaRetro";
import { UjiBangunanRetro } from "./UjiBangunanRetro";
import { SheetGerakRetro } from "./SheetGerakRetro";
import { SheetPemeranKotak } from "./SheetPemeranKotak";
import { Watermark } from "./Watermark";
import { SubtitelKompleks } from "./SubtitelKompleks";
import { InsertRindu, INSERT_FRAMES } from "./InsertRindu";
import { InsertXray, XRAY_FRAMES } from "./InsertXray";
import { SheetAksiKotak } from "./SheetAksiKotak";
import { UjiKompleks, KOMPLEKS_FRAMES } from "./KompleksKotak";
import { KotakKomputer, PratinjauKotakV6, KOTAK_V6_PICKS } from "./KotakKomputer";
import { LatarKotakA, LatarKotakB, LatarKotakC, LatarKotakD, LatarKotakE, LatarKotakCAtas, SheetPropsKotak, UjiKameraKotak } from "./PratinjauKotak";
import { VideoUjiRetro, VIDEO_UJI_RETRO_FRAMES } from "./VideoUjiRetro";
import { UjiLucu, TOTAL_UJI_LUCU } from "./UjiLucu";
import { SheetWajah } from "./SheetWajah";
import { SheetPoseBlob } from "./SheetPoseBlob";
import { SheetRedChiefKarakter, SheetRedChiefEkspresi, SheetRedChiefLatar } from "./SheetRedChief";
import { SheetTerowonganKarakter, SheetTerowonganEkspresi, SheetTerowonganLatar, SheetTerowonganPose } from "./SheetTerowongan";
import { SheetKelelawarKarakter, SheetKelelawarEkspresi, SheetKelelawarProperti } from "./SheetKelelawar";
import { Mie, TOTAL_FRAMES_MIE } from "./Mie";
import { SheetMieKarakter, SheetMieProperti } from "./SheetMie";
import { ThumbMieShorts, ThumbMieYoutube } from "./ThumbMie";
import { SheetBuburKarakter, SheetBuburProperti } from "./SheetBubur";
import { Bubur, TOTAL_FRAMES_BUBUR } from "./Bubur";
import { ThumbBuburShorts, ThumbBuburYoutube } from "./ThumbBubur";
import { SheetHororKarakter, SheetHororProperti } from "./SheetHoror";
import { Horor, TOTAL_FRAMES_HOROR } from "./Horor";
import { ThumbHororShorts, ThumbHororYoutube } from "./ThumbHoror";
import { SchoolFlythrough, TOTAL_FRAMES_SCHOOL } from "./SchoolFlythrough";
import { Dantzig, TOTAL_FRAMES_DANTZIG } from "./Dantzig";
import { Whatsapp, TOTAL_FRAMES_WHATSAPP } from "./Whatsapp";
import { SheetEmberKarakter, SheetEmberEkspresi, SheetEmberAdegan } from "./SheetEmber";
import { Ember, TOTAL_FRAMES_EMBER } from "./Ember";
import { SheetPemeranLubangNasi } from "./SheetLubangNasi";
import { PratinjauLubangNasi, PRATINJAU_LN_FRAMES } from "./PreviewLubangNasi";
import { LubangNasi, LUBANG_NASI_FRAMES, PratinjauLubangNasiVideo, LUBANG_NASI_PICKS } from "./LubangNasi";
import { PratinjauBlenderLubangNasi, PRATINJAU_BLENDER_FRAMES } from "./PreviewBlenderLubangNasi";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="PratinjauBlenderLubangNasi" component={PratinjauBlenderLubangNasi} durationInFrames={PRATINJAU_BLENDER_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="LubangNasi" component={LubangNasi} durationInFrames={LUBANG_NASI_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="PratinjauLubangNasiVideo" component={PratinjauLubangNasiVideo} durationInFrames={LUBANG_NASI_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="SheetPemeranLubangNasi" component={SheetPemeranLubangNasi} durationInFrames={1} fps={30} width={2400} height={1150} />
      <Composition id="PratinjauLubangNasi" component={PratinjauLubangNasi} durationInFrames={PRATINJAU_LN_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Ember" component={Ember} durationInFrames={TOTAL_FRAMES_EMBER} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="SheetEmberKarakter" component={SheetEmberKarakter} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetEmberEkspresi" component={SheetEmberEkspresi} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetEmberAdegan" component={SheetEmberAdegan} durationInFrames={1} fps={30} width={2160} height={1920} />
      <Composition id="Whatsapp" component={Whatsapp} durationInFrames={TOTAL_FRAMES_WHATSAPP} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="Dantzig" component={Dantzig} durationInFrames={TOTAL_FRAMES_DANTZIG} fps={30} width={1080} height={1920} defaultProps={{ withAudio: true }} />
      <Composition id="SchoolFlythrough" component={SchoolFlythrough} durationInFrames={TOTAL_FRAMES_SCHOOL} fps={30} width={1080} height={1920} />
      <Composition id="ApacheDetailed" component={ApacheDetailed} durationInFrames={TOTAL_FRAMES_APACHE} fps={30} width={1080} height={1920} />
      <Composition id="RailroadExpansion" component={RailroadExpansion} durationInFrames={TOTAL_FRAMES_RAILROAD} fps={30} width={1080} height={1920} />
      <Composition id="CharacterShowcase" component={CharacterShowcase} durationInFrames={CHARACTER_PRESETS.length} fps={30} width={1920} height={1080} />
      <Composition id="Kelelawar" component={Kelelawar} durationInFrames={TOTAL_FRAMES_KELELAWAR} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="Napoleon" component={Napoleon} durationInFrames={TOTAL_FRAMES_NAPOLEON} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="UjiSinema" component={UjiSinema} durationInFrames={TOTAL_FRAMES_UJI} fps={30} width={1080} height={1920} />
      <Composition id="UjiKejar" component={UjiKejar} durationInFrames={TOTAL_FRAMES_KEJAR} fps={30} width={1080} height={1920} />
      <Composition id="Terowongan" component={Terowongan} durationInFrames={TOTAL_FRAMES_TEROWONGAN} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="UjiAksiTerowongan" component={UjiAksiTerowongan} durationInFrames={TOTAL_FRAMES_UJI_AKSI} fps={30} width={1080} height={1920} />
      <Composition id="RedChief" component={RedChief} durationInFrames={TOTAL_FRAMES_REDCHIEF} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="UjiAksiRedChief" component={UjiAksiRedChief} durationInFrames={TOTAL_FRAMES_UJI_RC} fps={30} width={1080} height={1920} />
      <Composition id="Eureka" component={Eureka} durationInFrames={TOTAL_FRAMES_EU} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="UjiGerakEureka" component={UjiGerakEureka} durationInFrames={TOTAL_UJI_GERAK} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauTarantula" component={PratinjauTarantula} durationInFrames={TOTAL_FRAMES_PRATINJAU_TA} fps={30} width={1080} height={1920} />
      <Composition id="StoryboardTarantula" component={StoryboardTarantula} durationInFrames={TOTAL_FRAMES_STORYBOARD_TA} fps={30} width={1080} height={1920} />
      <Composition id="Tarantula" component={Tarantula} durationInFrames={TOTAL_FRAMES_TA} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="PratinjauVideoTarantula" component={PratinjauVideoTarantula} durationInFrames={TA_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauEureka" component={PratinjauEureka} durationInFrames={TOTAL_FRAMES_PRATINJAU_EU} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauRedChief" component={PratinjauRedChief} durationInFrames={TOTAL_FRAMES_PRATINJAU_RC} fps={30} width={1080} height={1920} />
      <Composition id="PratinjauTerowongan" component={PratinjauTerowongan} durationInFrames={TOTAL_FRAMES_PRATINJAU_T} fps={30} width={1080} height={1920} />
      <Composition id="SheetPoseBlob" component={SheetPoseBlob} durationInFrames={1} fps={30} width={1980} height={1120} />
      <Composition id="SheetWajah" component={SheetWajah} durationInFrames={1} fps={30} width={1780} height={1380} />
      <Composition id="UjiLucu" component={UjiLucu} durationInFrames={TOTAL_UJI_LUCU} fps={30} width={1080} height={1920} />
      <Composition id="SheetGayaRetro" component={SheetGayaRetro} durationInFrames={1} fps={30} width={2400} height={1140} />
      <Composition id="VideoUjiRetro" component={VideoUjiRetro} durationInFrames={VIDEO_UJI_RETRO_FRAMES} fps={30} width={1080} height={1920} />
      {[0, 1, 2, 3].map((i) => <Composition key={i} id={`SheetGerakRetro${i + 1}`} component={SheetGerakRetro} defaultProps={{ part: i }} durationInFrames={1} fps={30} width={2400} height={i < 3 ? 2430 : 980} />)}
      <Composition id="SheetPemeranKotak" component={SheetPemeranKotak} durationInFrames={1} fps={30} width={2400} height={1140} />
      {[0, 1, 2].map((i) => <Composition key={i} id={`SheetAksiKotak${i + 1}`} component={SheetAksiKotak} defaultProps={{ part: i }} durationInFrames={1} fps={30} width={2400} height={1960} />)}
      {[["A", LatarKotakA], ["B", LatarKotakB], ["C", LatarKotakC], ["D", LatarKotakD], ["E", LatarKotakE]].map(([k, C]) => <Composition key={k as string} id={`LatarKotak${k}`} component={C as React.FC} durationInFrames={1} fps={30} width={1080} height={1920} />)}
      <Composition id="LatarKotakCAtas" component={LatarKotakCAtas} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="UjiKameraKotak" component={UjiKameraKotak} durationInFrames={360} fps={30} width={1080} height={1920} />
      <Composition id="UjiKompleks" component={UjiKompleks} durationInFrames={KOMPLEKS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KotakKomputer" component={KotakKomputer} durationInFrames={KOMPLEKS_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ withAudio: false }} />
      <Composition id="PratinjauKotakV6" component={PratinjauKotakV6} durationInFrames={KOTAK_V6_PICKS.length} fps={30} width={1080} height={1920} />
      <Composition id="SubtitelKompleks" component={SubtitelKompleks} durationInFrames={KOMPLEKS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="WatermarkSaja" component={Watermark} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="InsertRindu" component={InsertRindu} durationInFrames={INSERT_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="InsertXray" component={InsertXray} durationInFrames={XRAY_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SheetPropsKotak" component={SheetPropsKotak} durationInFrames={1} fps={30} width={2400} height={1560} />
      <Composition id="UjiBangunanRetro" component={UjiBangunanRetro} durationInFrames={3} fps={30} width={1080} height={1920} />
      <Composition id="UjiGayaRetro" component={UjiGayaRetro} durationInFrames={3} fps={30} width={1080} height={1920} />
      <Composition id="SheetTarantula" component={SheetTarantula} durationInFrames={1} fps={30} width={2400} height={1140} />
      <Composition id="SheetArchimedes" component={SheetArchimedes} durationInFrames={1} fps={30} width={2400} height={1120} />
      <Composition id="SheetBentukTubuh" component={SheetBentukTubuh} durationInFrames={1} fps={30} width={2400} height={1100} />
      <Composition id="SheetRedChiefKarakter" component={SheetRedChiefKarakter} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetRedChiefEkspresi" component={SheetRedChiefEkspresi} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetRedChiefLatar" component={SheetRedChiefLatar} durationInFrames={1} fps={30} width={2000} height={860} />
      <Composition id="SheetTerowonganPose" component={SheetTerowonganPose} durationInFrames={1} fps={30} width={2000} height={1500} />
      <Composition id="SheetTerowonganKarakter" component={SheetTerowonganKarakter} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetTerowonganEkspresi" component={SheetTerowonganEkspresi} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetTerowonganLatar" component={SheetTerowonganLatar} durationInFrames={1} fps={30} width={2000} height={1440} />
      <Composition id="SheetNapoleonKarakter" component={SheetNapoleonKarakter} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetNapoleonEkspresi" component={SheetNapoleonEkspresi} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetKelelawarKarakter" component={SheetKelelawarKarakter} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetKelelawarEkspresi" component={SheetKelelawarEkspresi} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetKelelawarProperti" component={SheetKelelawarProperti} durationInFrames={1} fps={30} width={2000} height={1440} />
      <Composition id="SheetBandungKarakter" component={SheetBandungKarakter} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetBandungProperti" component={SheetBandungProperti} durationInFrames={1} fps={30} width={2000} height={1440} />
      <Composition
        id="Karaoke"
        component={Karaoke}
        durationInFrames={TOTAL_FRAMES_KARAOKE}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Misi"
        component={Misi}
        durationInFrames={TOTAL_FRAMES_MISI}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Perang"
        component={Perang}
        durationInFrames={TOTAL_FRAMES_PERANG}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition id="Hamil" component={Hamil} durationInFrames={TOTAL_FRAMES_HAMIL} fps={30} width={1080} height={1920} />
      <Composition id="Ancol" component={Ancol} durationInFrames={TOTAL_FRAMES_ANCOL} fps={30} width={1080} height={1920} />
      <Composition id="SheetPropsLuar" component={SheetPropsLuar} durationInFrames={1} fps={30} width={2000} height={1732} />
      <Composition id="SheetPropsTangki" component={SheetPropsTangki} durationInFrames={1} fps={30} width={2000} height={1245} />
      <Composition id="SheetPropsDapur" component={SheetPropsDapur} durationInFrames={1} fps={30} width={2000} height={1245} />
      <Composition id="SheetPropsSidang" component={SheetPropsSidang} durationInFrames={1} fps={30} width={2000} height={1245} />
      <Composition id="SheetPropsKantor" component={SheetPropsKantor} durationInFrames={1} fps={30} width={2000} height={1245} />
      <Composition id="SheetSadapIstana" component={SheetSadapIstana} durationInFrames={1} fps={30} width={2000} height={H_SADAP.Istana} />
      <Composition id="SheetSadapKerja" component={SheetSadapKerja} durationInFrames={1} fps={30} width={2000} height={H_SADAP.Kerja} />
      <Composition id="SheetSadapServer" component={SheetSadapServer} durationInFrames={1} fps={30} width={2000} height={H_SADAP.Server} />
      <Composition id="SheetSadapWarung" component={SheetSadapWarung} durationInFrames={1} fps={30} width={2000} height={H_SADAP.Warung} />
      <Composition id="SheetSadapBareskrim" component={SheetSadapBareskrim} durationInFrames={1} fps={30} width={2000} height={H_SADAP.Bareskrim} />
      <Composition id="Sadap" component={Sadap} durationInFrames={TOTAL_FRAMES_S} fps={30} width={1080} height={1920} />
      <Composition id="AbuNawas" component={AbuNawas} durationInFrames={TOTAL_FRAMES_ABU} fps={30} width={1080} height={1920} />
      <Composition id="SheetAbu" component={SheetAbu} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetAbuExpr" component={SheetAbuExpr} durationInFrames={1} fps={30} width={2000} height={900} />
      <Composition id="SheetAbuIstana" component={SheetAbuIstana} durationInFrames={1} fps={30} width={2000} height={H_ABU.Istana} />
      <Composition id="SheetAbuAula" component={SheetAbuAula} durationInFrames={1} fps={30} width={2000} height={H_ABU.Aula} />
      <Composition id="SheetAbuRumah" component={SheetAbuRumah} durationInFrames={1} fps={30} width={2000} height={H_ABU.Rumah} />
      <Composition id="SheetAbuCerita" component={SheetAbuCerita} durationInFrames={1} fps={30} width={2000} height={H_ABU.Cerita} />
      <Composition id="Kabayan" component={Kabayan} durationInFrames={TOTAL_FRAMES_KBY} fps={30} width={1080} height={1920} />
      <Composition id="Emu" component={Emu} durationInFrames={TOTAL_FRAMES_EMU} fps={30} width={1080} height={1920} />
      <Composition id="Kelompok" component={Kelompok} durationInFrames={TOTAL_FRAMES_KEL} fps={30} width={1080} height={1920} />
      <Composition id="Nawas" component={Nawas} durationInFrames={TOTAL_FRAMES_NW} fps={30} width={1080} height={1920} />
      <Composition id="SheetSurabayaInggris" component={SheetSurabayaInggris} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="Surabaya" component={Surabaya} durationInFrames={TOTAL_FRAMES_SB} fps={30} width={1080} height={1920} />
      <Composition id="SheetSurabayaWajah" component={SheetSurabayaWajah} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetSurabaya" component={SheetSurabaya} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="Awan" component={Awan} durationInFrames={TOTAL_FRAMES_AW} fps={30} width={1080} height={1920} />
      <Composition id="SheetAwan" component={SheetAwan} durationInFrames={1} fps={30} width={2000} height={1000} />
      <Composition id="SheetAwanProps" component={SheetAwanProps} durationInFrames={1} fps={30} width={2000} height={2000} />
      <Composition id="SheetNawas" component={SheetNawas} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetNawasExpr" component={SheetNawasExpr} durationInFrames={1} fps={30} width={2000} height={800} />
      <Composition id="SheetNawasProps" component={SheetNawasProps} durationInFrames={1} fps={30} width={2000} height={2000} />
      <Composition id="SheetKelompok" component={SheetKelompok} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetKelompokExpr" component={SheetKelompokExpr} durationInFrames={1} fps={30} width={2000} height={800} />
      <Composition id="SheetKelompokProps" component={SheetKelompokProps} durationInFrames={1} fps={30} width={2000} height={2000} />
      <Composition id="StyleEmuA" component={StyleEmuA} durationInFrames={60} fps={30} width={1080} height={1920} />
      <Composition id="StyleEmuB" component={StyleEmuB} durationInFrames={60} fps={30} width={1080} height={1920} />
      <Composition id="SheetKabayan" component={SheetKabayan} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="SheetKabayanExpr" component={SheetKabayanExpr} durationInFrames={1} fps={30} width={2000} height={900} />
      <Composition id="SheetKabayanSawah" component={SheetKabayanSawah} durationInFrames={1} fps={30} width={2000} height={1100} />
      <Composition id="SheetKabayanPropSawah" component={SheetKabayanPropSawah} durationInFrames={1} fps={30} width={2000} height={H_KBY.Sawah} />
      <Composition id="SheetKabayanPropKampung" component={SheetKabayanPropKampung} durationInFrames={1} fps={30} width={2000} height={H_KBY.Kampung} />
      <Composition id="SheetKabayanPropDapur" component={SheetKabayanPropDapur} durationInFrames={1} fps={30} width={2000} height={H_KBY.Dapur} />
      <Composition id="SheetSadap" component={SheetSadap} durationInFrames={1} fps={30} width={2000} height={1150} />
      <Composition id="Molase" component={Molase} durationInFrames={TOTAL_FRAMES_M} fps={30} width={1080} height={1920} />
      <Composition id="Ancol3D" component={Ancol3D} durationInFrames={TOTAL_FRAMES_A3} fps={30} width={1080} height={1920} />
      <Composition id="Ancol3DTest" component={Ancol3DTest} durationInFrames={1} fps={30} width={1080} height={1080} />
      <Composition id="SheetAncol" component={SheetAncol} durationInFrames={1} fps={30} width={2000} height={1080} />
      <Composition id="SheetSehat" component={SheetSehat} durationInFrames={1} fps={30} width={2000} height={1080} />
      <Composition id="SheetWar" component={SheetWar} durationInFrames={1} fps={30} width={2000} height={1080} />
      <Composition id="RigTest" component={RigTest} durationInFrames={RIG_TEST_FRAMES} fps={30} width={1080} height={1080} />
      <Composition id="MotionTest" component={MotionTest} durationInFrames={MOTION_TEST_FRAMES} fps={30} width={1080} height={1080} />
      <Composition id="SheetMisi" component={SheetMisi} durationInFrames={1} fps={30} width={2000} height={1080} />
      <Composition id="SheetKaraoke" component={SheetKaraoke} durationInFrames={1} fps={30} width={2000} height={1080} />
      <Composition id="SheetLift" component={SheetLift} durationInFrames={1} fps={30} width={2000} height={1080} />
      <Composition id="SheetLiftExpr" component={SheetLiftExpr} durationInFrames={1} fps={30} width={2000} height={1080} />
      <Composition
        id="Lift"
        component={Lift}
        durationInFrames={TOTAL_FRAMES_LIFT}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Kos"
        component={Kos}
        durationInFrames={TOTAL_FRAMES_KOS}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Paket"
        component={Paket}
        durationInFrames={TOTAL_FRAMES_PAKET}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Soda"
        component={Soda}
        durationInFrames={TOTAL_FRAMES_SODA}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Level30"
        component={Level30}
        durationInFrames={TOTAL_FRAMES_L30}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Nyamuk"
        component={Nyamuk}
        durationInFrames={TOTAL_FRAMES_NYAMUK}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Rani"
        component={Rani}
        durationInFrames={TOTAL_FRAMES_RANI}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Genderuwo"
        component={Genderuwo}
        durationInFrames={TOTAL_FRAMES_GEN}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="WeweGombel"
        component={WeweGombel}
        durationInFrames={TOTAL_FRAMES_WEWE}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SamuraiThunder"
        component={SamuraiThunder}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SamuraiThunderPart2"
        component={SamuraiThunderPart2}
        durationInFrames={TOTAL_FRAMES_P2}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
