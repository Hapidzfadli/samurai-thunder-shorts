/* ================================================================== */
/* "SINYAL DI GENTENG" — komedi eskalasi (format A), ±60 dtk.          */
/* Sinyal hanya ada di genteng Pak Darto, yang cuma kuat satu orang:    */
/* antre → calo → tangga sewaan → menara operator → rumah Pak Darto     */
/* justru satu-satunya yang kehilangan sinyal.                          */
/* STATUS: adegan baru sampai HOOK (baris 0–2, 0–8 dtk). Sesudahnya     */
/* kamera menahan bingkai akhir hook (penanda kerja).                   */
/* Suara: ElevenLabs Hary (linimasa kata di data/timing.json).          */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { CinePost } from "../uji-acuan/cinepost";
import { Watermark } from "../../engine/ui/Watermark";
import { RetroCard, CARD, aksiAt, aksiDariData } from "../../characters";
import type { RetroParams, AksiRow, AksiKey, TimingLike } from "../../characters";
import { faceAt, type Mood } from "../../characters/faceLife";
import { bodyAt, type Stance } from "../../characters/bodyLife";
import { Glb, SUN_DIR, skyMat, useSkyEnv, smooth, lerp, rnd, SubtitlePop, buildSubs, Debu, type Timing } from "../uji-acuan/kit";
import { LangitBiru, Awan } from "../pawang-hujan/dunia";
import { Halaman, Got } from "../biopori/dunia";
import { PapanHidup } from "../kentut-balon/dunia";
import { Pemandangan, tinggiTanah, LatarJauh, Jemuran, MotorMatic, KursiPlastik, Galon, PotTanaman, Ember, Sandal, Pejalan, MotorLewat, AyamKeliling, TongSampah } from "../../kits/kampung-modern";
import { AYAM_JAGO, AYAM_BABON } from "../dimas-genteng/cast";
import { RAKA, WARGA, DARTO, KERUMUNAN } from "./cast";
import AKSI from "./data/aksi.json";
import TIMING from "./data/timing.json";
import { Tangga3D, SinyalIkon } from "./dunia";
import { camAt, L, RUMAH, RAKA_POS, DARTO_POS, PAPAN_POS, IKON_ATAP, KERUMUNAN_POS, KERUMUNAN_MUNCUL, TANGGA_ATAS } from "./kamera";

export const SG_FRAMES: number = TIMING.total;
export const SG_AUDIO = "audio/sinyal_genteng_master.mp3";
const FPS = 30;
const KIT = "models/kit/";
const { ls, wf } = L;
const AKSI_BY = aksiDariData(AKSI as AksiRow[], TIMING as unknown as TimingLike);
const ramp = (f: number, a: number, b: number) => smooth((f - a) / Math.max(1, b - a));
const SUBS = buildSubs(TIMING as Timing, ["sinyal", "genteng", "satu", "kampung", "antre", "lima", "krek", "calo", "ribu", "tangga", "parkir", "menara", "gratis", "penuh", "mangga", "komentar", "like"]);
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#fde68a", lightSide: 1, contactShadow: true };
const KOSONG: [number, number, number, number][] = [[-6.2, 6.2, -9.5, 6], [-32, 32, 6.4, 8.8], [-14.5, -7.5, -8.5, 0.5], [7.5, 14.5, -7.5, 1.5], [-10.5, -1.5, 10.5, 17.5], [4.5, 12.5, 14.5, 21.5]];
const FIGURAN: RetroParams = { ...WARGA[1], shirt: "#3a7ab8", pants: "#2a3a5a", apron: undefined, hair: "bob" };

/** papan "MAKS. 1 ORANG": ikon orang tunggal */
const drawMaks = (c: CanvasRenderingContext2D, W: number, H: number) => {
  const F = "PoppinsXB, Arial Black, sans-serif";
  c.fillStyle = "#fff4cc"; c.fillRect(0, 0, W, H); c.strokeStyle = "#c0392b"; c.lineWidth = 26; c.strokeRect(13, 13, W - 26, H - 26);
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#c0392b"; c.font = `800 150px ${F}`; c.fillText("MAKS.", W / 2, H * 0.2);
  c.fillStyle = "#1c1b22"; c.font = `800 360px ${F}`; c.fillText("1", W / 2, H * 0.55);
  c.font = `800 150px ${F}`; c.fillText("ORANG", W / 2, H * 0.88, W - 80);
};

type G = [number, "emph" | "shrug" | "cheer" | "wave" | "think" | "tunjuk" | "pegang", number];
const Adegan: React.FC<{ f: number; uji?: string }> = ({ f, uji = "" }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const sky = useMemo(() => skyMat(4.0), []);
  const stand = (base: RetroParams, st: Stance, moods: [number, Mood][], seed: number, hits: [number, "nod" | "shake" | "tilt", number][] = [], gestures: G[] = [], extra: Partial<RetroParams> = {}) =>
    ({ ...base, ...bodyAt(f, { stances: [[0, st]], fps: FPS, seed, gestures }), ...faceAt(f, { moods, fps: FPS, seed: seed + 5, hits }), ...extra }) as RetroParams;
  const kerja = (p: RetroParams, daftar: AksiKey[]) => { const a = aksiAt(f, p, daftar, FPS); return { p: a.p, props: a.props }; };

  const raka = kerja(stand(RAKA, "santai", [[0, "nyengir"], [ls(1), "curiga"], [wf(2, 3), "kaget"]], 3, [], [[wf(2, 3), "think", 1]]), AKSI_BY["raka"] ?? []);
  const darto = kerja(stand(DARTO, "tegak", [[0, "datar"], [wf(1, 5), "curiga"]], 7, [], [[wf(1, 5), "emph", 1]]), AKSI_BY["darto"] ?? []);
  const kerumunMuncul = ramp(f, KERUMUNAN_MUNCUL(), KERUMUNAN_MUNCUL() + 12);
  const krek = wf(1, 4);
  const ikonAtap = ramp(f, wf(0, 4), wf(0, 5) + 6);
  const grade = { shadows: "#3c4c70", highlights: "#ffd49a", amount: 0.3 };

  return (
    <>
      <Rig cam={cam} />
      <fogExp2 attach="fog" args={["#f0c999", 0.012]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.95]} />
      <directionalLight
        position={[cam.look[0] + SUN_DIR[0] * 40, SUN_DIR[1] * 40, cam.look[2] + SUN_DIR[2] * 40]}
        target-position={[cam.look[0], 0, cam.look[2]]}
        intensity={4.0} color="#ffc98c"
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12}
        shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={4}
      />
      <group position={[cam.pos[0], 0, cam.pos[2]]}>
        <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
        <LangitBiru strength={1} />
      </group>
      <Awan cx={cam.pos[0]} cz={cam.pos[2]} dark={0} f={f} />

      <Halaman wet={0} rumput={false} />
      {!uji.includes("noalam") && <Pemandangan f={f} datar={30} kosong={KOSONG} uji={uji}
        pohon={[{ jenis: "kelapa", at: [13.5, 0, 6.5], rotY: 2.4 }, { jenis: "kelapa", at: [-13, 0, 8.5], rotY: 0.6 }, { jenis: "pisang", at: [-7.6, 0, -2.2] }, { jenis: "pisang", at: [7.4, 0, -2.6] },
          { jenis: "stylized", at: [-17, 0, -11] }, { jenis: "stylized", at: [18, 0, -10] }, { jenis: "tropis", at: [15, 0, 12.5] }, { jenis: "palem", at: [-16, 0, 2] }]} />}

      {/* rumah Pak Darto + tetangga */}
      <Glb path={KIT + "kampung/rumah_a.glb"} position={RUMAH} />
      <Glb path={KIT + "kampung/rumah_b.glb"} position={[-11, 0, -4]} rotation={[0, Math.PI / 2, 0]} />
      <Glb path={KIT + "kampung/rumah_c.glb"} position={[11, 0, -3]} rotation={[0, -Math.PI / 2, 0]} />
      <Glb path={KIT + "kampung/rumah_dimas.glb"} position={[-1, 0, -17]} />
      <Glb path={KIT + "kampung/rumah_rt.glb"} position={[8.5, 0, 18]} rotation={[0, Math.PI, 0]} />
      <Glb path={KIT + "kampung/tiang_listrik.glb"} position={[-4.6, 0, 8.6]} />
      {[[-5.4, -3.5, "PalmTree_1.glb"], [5.6, -4.2, "CommonTree_2.gltf"], [-6.5, 3.5, "Bush_Large.glb"], [6.2, 3.6, "Bamboo_Crop.glb"], [-9, 9.5, "CommonTree_3.gltf"], [10, 10, "PalmTree_2.glb"]].map(([x, z, nm], i) => (
        <Glb key={i} path={KIT + `nature/${nm}`} position={[x as number, 0, z as number]} rotation={[0, rnd(i) * 6, 0]} />
      ))}
      <Got level={0.15} f={f} />
      <Tangga3D />

      {/* ikon sinyal penuh di atas bubungan (muncul di kata "genteng") */}
      <SinyalIkon at={IKON_ATAP} ok size={1.2} f={f} show={ikonAtap} seed={1} />
      {/* papan MAKS. 1 ORANG di kaki tangga */}
      <PapanHidup position={PAPAN_POS} rotY={-0.25} w={0.75} h={0.95} legs={0.6} draw={drawMaks} show={ramp(f, ls(1) - 4, ls(1) + 6)} />
      {/* genteng "krek": debu jatuh dari tepi atap */}
      <Debu f={f} t0={krek} at={[TANGGA_ATAS[0] + 0.4, TANGGA_ATAS[1], TANGGA_ATAS[2]]} n={14} size={0.5} color="#d8c8a8" seed={5} />

      {/* ===== kit kampung modern: 3 lapis + latar hidup ===== */}
      <LatarJauh z={-24} tanah={(x, z) => tinggiTanah(x, z, [0, 0], 30)} />
      <LatarJauh z={30} hadap={Math.PI} seed={7} tanah={(x, z) => tinggiTanah(x, z, [0, 0], 30)} />
      <Jemuran f={f} position={[-6.3, 0, -1.2]} rotY={0.35} />
      <MotorMatic position={[4.9, 0, -0.4]} rotY={-0.5} warna="#1c1b22" />
      <KursiPlastik position={[3.2, 0, -1.2]} rotY={-0.2} warna="#2f8a6a" tumpuk={3} />
      <Galon position={[-3.0, 0, -1.4]} />
      <PotTanaman position={[-2.4, 0, -1.2]} jenis="bunga" pot="#e8e4dc" />
      <PotTanaman position={[2.0, 0, -1.3]} jenis="lidah" />
      <Sandal position={[-1.0, 0, -1.2]} />
      <Ember position={[4.0, 0, 1.6]} warna="#2f8ad8" />
      <TongSampah position={[-7.6, 0, 6.2]} warna="#3aa860" />
      <AyamKeliling f={f} h={AYAM_JAGO} pusat={[5.8, 0, 2.2]} />
      <AyamKeliling f={f} h={AYAM_BABON} pusat={[-5.8, 0, 1.4]} seed={4} r={0.5} />
      <Pejalan f={f} j={{ who: FIGURAN, dari: [-9, 0, 7.4], ke: [9, 0, 7.4], mulai: 0, durasi: 420, seed: 61 }} />
      <MotorLewat f={f} z={10.9} x0={-16} x1={16} mulai={40} durasi={110} jeda={190} pengendara={WARGA[0]} sisi={-1} />

      {/* tokoh hook: Raka menunjuk atap, Pak Darto di samping papan */}
      <RetroCard {...raka} position={[RAKA_POS[0], 0.05, RAKA_POS[2]]} height={1.74} card={CARD_PBR} />
      <RetroCard {...darto} position={[DARTO_POS[0], 0.05, DARTO_POS[2]]} height={1.55} card={CARD_PBR} />
      {/* kerumunan butuh sinyal: hape diacungkan, ikon tanpa sinyal di atas kepala (baris 2) */}
      {kerumunMuncul > 0.01 && KERUMUNAN.map((w, i) => {
        const P = KERUMUNAN_POS[i], at = ls(2) + 10 + i * 3, hadap: "sideR" | "sideL" = P[0] < 0 ? "sideR" : "sideL";
        const k = kerja(stand(w, "tegak", [[0, i % 2 ? "curiga" : "kaget"]], 20 + i), [{ at, id: "angkat_hape", ulang: 8, view: hadap }]);
        return (
          <group key={i} scale={[kerumunMuncul, kerumunMuncul, kerumunMuncul]} position={[P[0], 0, P[1]]}>
            <RetroCard {...k} position={[0, 0.05, 0]} height={w.tinggi ?? 1.6} card={CARD_PBR} />
            <SinyalIkon at={[0, (w.tinggi ?? 1.6) + 0.5, 0]} ok={false} size={0.55} f={f} show={ramp(f, at + 6, at + 14)} seed={i} />
          </group>
        );
      })}

      <CinePost
        look={{ exposure: 1.1, env: 0.5, envMap: env, ao: uji.includes("noao") ? 0 : 1.5, aoRadius: 1.0, bloom: 0.2, dof: { focus: cam.look, range: 10, blur: 1.4 }, vignette: { offset: 0.32, darkness: 0.38 }, grade }}
      />
    </>
  );
};

export const SinyalGenteng: React.FC<{ withAudio?: boolean; uji?: string }> = ({ withAudio = true, uji = "" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.05, far: 900, position: [2, 3.4, 2.6] }} gl={{ antialias: false }}>
        <Adegan f={f} uji={uji} />
      </ThreeCanvas>
      <SubtitlePop subs={SUBS} />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile(SG_AUDIO)} />}
    </AbsoluteFill>
  );
};

/** lembar kontak QA hook (baris 0–2): frame tiap ±0,3 dtk */
export const SG_PICKS = [0, 18, 36, 56, 76, 96, 120, 150, 180, 205, 225, 238];
export const PratinjauSinyalGenteng: React.FC<{ uji?: string }> = ({ uji = "" }) => (
  <AbsoluteFill>
    {SG_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={SG_FRAMES} layout="none">
        <SeqGate i={i}>
          <SinyalGenteng withAudio={false} uji={uji} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === SG_PICKS[i] ? <>{children}</> : null;
};
