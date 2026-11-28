import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig } from "./three/objects";
import { BeanCard, BeanParams, BeanExpr, poseCrawl, poseRunSide } from "./three/objectsBean";

/* ================================================================== */
/* CAST "TEBUSAN KEPALA SUKU MERAH" (adaptasi The Ransom of Red Chief, */
/* O. Henry 1910, domain publik). Latar asli: Summit, Alabama ±1900.   */
/* ================================================================== */
export const SAM: BeanParams = {
  skin: "#f0cfae", torso: "#e8e0cc", sleeves: "#e8e0cc", coat: true, tie: "#6a2a2a", pants: "#5a4a3a",
  hat: "bowler", hatColor: "#3a2e26", hair: "#3a2416", sideHair: "#3a2416", belt: "#2a1e16", boots: "#2a1e16", seed: 81,
};
export const BILL: BeanParams = {
  skin: "#eec4a0", torso: "#a8382e", sleeves: "#a8382e", pants: "#3e4a5e", wide: 1.22,
  hat: "none", hair: "#6a4426", sideHair: "#6a4426", belt: "#3a2616", boots: "#2e2218", seed: 82,
};
export const BILL_LUSUH: BeanParams = { ...BILL, soot: 0.35, tired: true, seed: 83 };
export const RED_CHIEF: BeanParams = {
  skin: "#f6d6b6", torso: "#3a6aa8", sleeves: "#3a6aa8", pants: "#6a5a3e",
  hat: "headband", hatColor: "#c83a2a", hair: "#c8642a", sideHair: "#c8642a", barefoot: true, soot: 0.2, seed: 84,
};
export const DORSET: BeanParams = {
  skin: "#f2d4b8", torso: "#2a2a34", coat: true, tie: "#e8e0cc", pants: "#2a2a34",
  hat: "tophat", hatColor: "#1c1c22", hair: "#9a9a9a", sideHair: "#9a9a9a", mustache: true, boots: "#141414", seed: 85,
};
export const WARGA: BeanParams = {
  skin: "#e2bc94", torso: "#8a7a4a", sleeves: "#8a7a4a", pants: "#4a4a5a", apron: "#e8e0cc",
  hat: "cap", hatColor: "#5a4a3a", boots: "#2a1e16", seed: 86,
};

const LABELS: [string, string, string, string][] = [
  ["Sam", "DODI · pria · narator + penculik", "Otak rencana. Merasa pintar, lama-lama putus asa.", "Kemeja krem, jas pendek, dasi tali, topi bowler, sepatu bot."],
  ["Bill", "DODI (gaya panik) · pria", "Penculik bertubuh besar, jadi 'kuda' & korban utama bocah.", "Kemeja flanel merah, celana biru, badan lebar; makin lusuh tiap hari."],
  ["Johnny / Kepala Suku Merah", "ARA · anak laki-laki ±10 th", "Bocah super nakal yang menikmati 'diculik'.", "Rambut jahe, ikat kepala merah + bulu, kaos biru, celana pendek, tanpa alas kaki, ketapel."],
  ["Ebenezer Dorset", "DODI (tegas) · ayah Johnny", "Orang kaya kota. Balasan suratnya jadi pukulan telak.", "Topi tinggi, jas hitam, kumis, rambut uban."],
  ["Warga Summit", "Figuran ×2-3", "Toko kelontong & jalan kota.", "Topi pet, celemek, baju kerja."],
];

export const SheetRedChiefKarakter: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#eef0e4, #c9a87a)" }}>
    <ThreeCanvas width={2000} height={1150} shadows camera={{ fov: 21, near: 0.5, far: 200, position: [0.15, 1.9, 29] }}>
      <CameraRig position={[0.15, 1.9, 29]} lookAt={[0.15, 2.2, 0]} fov={21} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#cdb48c" roughness={1} />
      </mesh>
      {/* Sam: depan, profil jalan, belakang */}
      <BeanCard position={[-7.7, 0, 0]} height={3.55} params={{ ...SAM, expr: "smug", armL: [-20, -30], armR: [55, -70], prop: "paper" }} />
      <BeanCard position={[-6.2, 0, 0]} height={3.55} params={{ ...SAM, back: true }} />
      {/* Bill: depan, lusuh panik, merangkak jadi "kuda" */}
      <BeanCard position={[-4.5, 0, 0]} height={3.75} params={{ ...BILL, expr: "worried", armL: [-25, -30], armR: [25, -30] }} />
      <BeanCard position={[-2.6, 0, 0]} height={3.75} params={{ ...BILL_LUSUH, expr: "scared", sweat: true, armL: [-60, -80], armR: [60, -80] }} />
      <BeanCard position={[-0.5, 0, 0]} height={3.75} params={{ ...BILL_LUSUH, ...poseCrawl(6), expr: "sad", view: "side" }} />
      {/* Johnny */}
      <BeanCard position={[1.6, 0, 0]} height={2.5} params={{ ...RED_CHIEF, expr: "laugh", mouthOpen: 0.7, armL: [-60, -100], armR: [60, -100] }} />
      <BeanCard position={[2.9, 0, 0]} height={2.5} params={{ ...RED_CHIEF, ...poseRunSide(4), expr: "smug", view: "side" }} />
      {/* Dorset + warga */}
      <BeanCard position={[4.9, 0, 0]} height={3.6} params={{ ...DORSET, expr: "smug", prop: "paper", armL: [-15, -20], armR: [40, -60] }} />
      <BeanCard position={[6.5, 0, 0]} height={2.5} params={{ ...RED_CHIEF, back: true }} />
      <BeanCard position={[8.0, 0, 0]} height={3.45} params={{ ...WARGA, expr: "neutral", armL: [-15, -20], armR: [20, -30] }} />
      <hemisphereLight args={["#fff8ea", "#b8928a", 1.7]} />
      <directionalLight position={[-6, 10, 14]} intensity={2.1} color="#fff0d8" castShadow />
    </ThreeCanvas>
    <div style={{ position: "absolute", top: 22, left: 40, fontFamily: "Anton, Impact, sans-serif", fontSize: 50, color: "#241726", letterSpacing: 2 }}>
      KARAKTER · "TEBUSAN KEPALA SUKU MERAH" (O. HENRY, 1910)
    </div>
    <div style={{ position: "absolute", top: 86, left: 40, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 20, color: "#5a3a40" }}>
      Sam: depan · belakang &nbsp;|&nbsp; Bill: biasa · lusuh panik · jadi "kuda" (merangkak) &nbsp;|&nbsp; Johnny: tertawa · berlari &nbsp;|&nbsp; Dorset · Johnny tampak belakang &nbsp;|&nbsp; warga
    </div>
    <div style={{ position: "absolute", bottom: 16, left: 16, right: 16, display: "flex", gap: 12 }}>
      {LABELS.map(([n, r, d, o], i) => (
        <div key={n} style={{ flex: i < 3 ? 3 : 2, textAlign: "center", fontFamily: "Inter, sans-serif" }}>
          <div style={{ fontWeight: 800, fontSize: 24, color: "#241726" }}>{n}</div>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#991b1b" }}>{r}</div>
          <div style={{ fontWeight: 600, fontSize: 14, color: "#4a3340", marginTop: 4, lineHeight: 1.25 }}>{d}</div>
          <div style={{ fontWeight: 500, fontSize: 13, color: "#6a4a50", marginTop: 2, lineHeight: 1.2 }}>{o}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

const EXPRS: [BeanExpr, string][] = [
  ["neutral", "biasa"], ["talk", "bicara"], ["smug", "licik/puas"], ["think", "mikir"], ["shock", "kaget"], ["scared", "panik"], ["angry", "marah"], ["laugh", "tertawa"],
];
const ROWS: [BeanParams, number, string][] = [[SAM, 2.2, "SAM"], [BILL_LUSUH, 2.2, "BILL"], [RED_CHIEF, 1.9, "JOHNNY"]];
export const SheetRedChiefEkspresi: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f2f0f8, #e0c8b0)" }}>
    <ThreeCanvas width={2000} height={1150} camera={{ fov: 22, near: 0.5, far: 200, position: [0, 1.4, 23] }}>
      <CameraRig position={[0, 1.4, 23]} lookAt={[0, 1.4, 0]} fov={22} />
      {ROWS.map(([p, h, k], r) =>
        EXPRS.map(([e], i) => (
          <BeanCard key={`${k}${e}`} position={[-6.1 + i * 1.75, 2.7 - r * 2.35, 0]} height={h} shadow={false}
            params={{ ...p, expr: e, mouthOpen: e === "talk" || e === "laugh" ? 0.7 : 0, sweat: e === "scared" || e === "shock" }} />
        )),
      )}
      <hemisphereLight args={["#fff8ea", "#b8928a", 1.9]} />
    </ThreeCanvas>
    <div style={{ position: "absolute", top: 20, left: 40, fontFamily: "Anton, Impact, sans-serif", fontSize: 46, color: "#241726", letterSpacing: 2 }}>
      EKSPRESI · SAM (ATAS) · BILL (TENGAH) · JOHNNY (BAWAH)
    </div>
    {EXPRS.map(([, lbl], i) => (
      <div key={lbl} style={{ position: "absolute", bottom: 40, left: 216 + i * 225 - 110, width: 220, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 24, color: "#5a2a30" }}>{lbl}</div>
    ))}
  </AbsoluteFill>
);

/* ---------------- Lembar latar & properti (rancangan, model Blender menyusul) ---------------- */
const LATAR: [string, string, string, string][] = [
  ["L1 · Jalan utama Summit", "siang terik, hangat keemasan", "#e8b860",
    "Jalan tanah berdebu + bekas roda, deretan toko papan kayu (papan 'GENERAL STORE', 'BARBER', 'POST OFFICE'), teras beratap seng, tong kayu, karung gandum, kereta kuda + kuda tertambat, pompa air, tiang lampu minyak, pagar kayu, poster lusuh, ayam berkeliaran, figuran warga."],
  ["L2 · Rumah & halaman Dorset", "sore hangat; malam: lampu minyak", "#d89a5a",
    "Rumah kayu dua lantai bercat putih dengan teras & kursi goyang, pagar piket, pohon ek besar, ayunan ban, kotak surat, kebun bunga, jendela berlampu. Interior: ruang tamu, perapian, jam lemari, potret keluarga, meja tulis, karpet."],
  ["L3 · Gua di bukit (markas)", "malam gelap + api unggun oranye; pagi: sorot cahaya mulut gua", "#c86a3a",
    "Mulut gua batu berlumut, api unggun dengan panci & kentang rebus, selimut wol, karung bekal, lentera, kapak, tali, kayu bakar bertumpuk, kaleng kopi, tulang & bulu (mainan 'suku'), tombak ranting, tali jemuran, kelelawar, akar menjuntai."],
  ["L4 · Bukit & hutan pinus", "siang; kabut tipis pagi", "#7a9a5a",
    "Lereng berbatu, pohon pinus & poplar, semak, jalan setapak, pagar batang kayu, pohon tempat surat disembunyikan (lubang batang), tanah lapang tempat Bill jadi 'kuda', bukit jauh berlapis kabut."],
  ["Shot penampang (cutaway)", "malam, gua diiris", "#5a4a6a",
    "Irisan bukit: gua di dalam, Bill tidur gelisah, Johnny mengendap membawa pisau dapur mainan, Sam mengintip dari selimut; di luar bulan & pinus."],
];
export const SheetRedChiefLatar: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#f4efe4, #dcc4a0)", padding: 40, fontFamily: "Inter, sans-serif" }}>
    <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 52, color: "#241726", letterSpacing: 2 }}>LATAR & PROPERTI · SUMMIT, ALABAMA ±1900</div>
    <div style={{ fontWeight: 700, fontSize: 20, color: "#5a3a40", marginBottom: 20 }}>Tiap latar dibangun di Blender (GLB) + bake cahaya pantul, padat properti, 1 sumber cahaya berarah.</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {LATAR.map(([n, mood, col, props]) => (
        <div key={n} style={{ display: "flex", gap: 18, background: "rgba(255,255,255,0.6)", borderRadius: 18, padding: 18, borderLeft: `14px solid ${col}` }}>
          <div style={{ width: 430 }}>
            <div style={{ fontWeight: 900, fontSize: 30, color: "#241726" }}>{n}</div>
            <div style={{ fontWeight: 700, fontSize: 18, color: "#991b1b", marginTop: 6 }}>{mood}</div>
          </div>
          <div style={{ flex: 1, fontWeight: 500, fontSize: 21, color: "#3a2a30", lineHeight: 1.35 }}>{props}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
