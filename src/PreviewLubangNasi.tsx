/* ================================================================== */
/* PRATINJAU VISUAL 3D RETRO (12 PANEL AKSI & LATAR NYATA):           */
/* "KABUR LEWAT LUBANG NASI 15 CM" (Choi Gap-bok, Daegu 2012)         */
/* Menampilkan 6 latar 3D lengkap, gaya Retro, pencahayaan per waktu, */
/* dan seluruh 12 beat aksi karakter sebelum tahap produksi penuh.    */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { G, ToonRes } from "./three/toon";
import { Rig, Cam } from "./cinemaKit";
import { CinePost } from "./cinePost";
import { RetroSky } from "./three/RetroSky";
import { retroMat } from "./three/retroMat";
import { RetroParams } from "./three/drawRetro";
import { P, Box, Tex, rnd, sweep, grain, RetroCard, RetroInHand, Desk, DeskLamp, PaperStack, Mug, Chair, PendantLamp, drawClock, drawCalendar } from "./UjiGayaRetro";
import { CardboardBox, Pillow, Sign, drawPlanks } from "./three/retroProps";
import { BASE_FRONT, BASE_SIDE, life } from "./three/retroMotion";
import { CARD, poseOf, drawConcrete, DF } from "./PratinjauKotak";
import { Watermark } from "./Watermark";
import { CHOI, CHOI_SAMAR, PAK_LEE, POL1, POL2, POL3 } from "./CastLubangNasi";

type Vec3 = [number, number, number];

/* ---------------------------------------------------------------- tekstur kustom */
const drawCellWall: DF = (c, w, h) => {
  c.fillStyle = "#8a929e";
  c.fillRect(0, 0, w, h);
  const r = rnd(19);
  for (let y = 0; y < h; y += 64) {
    c.fillStyle = "rgba(40,48,62,0.16)";
    c.fillRect(0, y, w, 4);
    for (let x = (y % 128 ? 0 : 64); x < w; x += 128) {
      c.fillStyle = "rgba(40,48,62,0.12)";
      c.fillRect(x, y, 4, 64);
    }
  }
  c.strokeStyle = "rgba(35,40,50,0.35)";
  c.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    let x = r() * w, y = r() * h;
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 45; y += r() * 35; c.lineTo(x, y); }
    c.stroke();
  }
  grain(c, w, h, 0.14, 21);
};

const drawTileFloor: DF = (c, w, h) => {
  c.fillStyle = "#6c7480";
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
    c.fillStyle = (x / 64 + y / 64) % 2 ? "rgba(255,255,255,0.06)" : "rgba(20,24,34,0.08)";
    c.fillRect(x, y, 64, 64);
    c.strokeStyle = "rgba(30,34,42,0.25)";
    c.lineWidth = 2;
    c.strokeRect(x, y, 64, 64);
  }
  grain(c, w, h, 0.1, 29);
};

const drawCctvScreen: DF = (c, w, h) => {
  c.fillStyle = "#082214";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#48f078";
  c.lineWidth = 3;
  c.strokeRect(10, 10, w - 20, h - 20);
  c.fillStyle = "#48f078";
  c.font = "bold 22px monospace";
  c.fillText("CAM-04 SEL", 20, 42);
  c.fillText("05:00:12", 20, h - 20);
  for (let i = 0; i < 6; i++) {
    c.strokeStyle = "rgba(72,240,120,0.45)";
    c.beginPath(); c.moveTo(45 + i * 32, 65); c.lineTo(45 + i * 32, h - 50); c.stroke();
  }
  c.beginPath(); c.ellipse(w * 0.52, h * 0.65, 42, 18, 0, 0, 7); c.stroke();
};

const drawClock5: DF = (c, w, h) => {
  c.fillStyle = "#f6ead2"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#22160f"; c.font = "bold 30px Georgia"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; c.fillText(String(i), w / 2 + Math.cos(a) * w * 0.38, h / 2 + Math.sin(a) * h * 0.38); }
  c.lineCap = "round"; c.strokeStyle = "#22160f";
  c.lineWidth = 8; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + w * 0.14, h / 2 + h * 0.22); c.stroke(); // jam 5
  c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2, h / 2 - h * 0.34); c.stroke(); // menit 00
};

const drawCalendar2012: DF = (c, w, h) => {
  c.fillStyle = "#fbf3e2"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#c8382c"; c.fillRect(0, 0, w, h * 0.3);
  c.fillStyle = "#fff"; c.font = "bold 42px Georgia"; c.textAlign = "center"; c.fillText("SEPT 2012", w / 2, h * 0.2);
  c.fillStyle = "#4a3222"; c.font = "22px Georgia";
  for (let i = 0; i < 30; i++) {
    const x = 30 + (i % 7) * ((w - 60) / 7), y = h * 0.38 + Math.floor(i / 7) * 50;
    c.fillText(String(i + 1), x + 20, y + 20);
    if (i === 19) { c.strokeStyle = "#d8382a"; c.lineWidth = 4; c.beginPath(); c.arc(x + 20, y + 13, 20, 0, 7); c.stroke(); }
  }
  // sudut kanan bawah robek (dipakai Choi menulis surat maaf!)
  c.fillStyle = "#8a5a32"; c.beginPath(); c.moveTo(w * 0.58, h); c.lineTo(w, h * 0.62); c.lineTo(w, h); c.closePath(); c.fill();
  grain(c, w, h, 0.1, 43);
};

/* ---------------------------------------------------------------- properti 3D khusus */
const OintmentTube: React.FC<{ p?: Vec3; r?: Vec3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={[s, s, s]}>
    <P g={G.cyl(0.036, 0.044, 0.19, 12)} c="#f4f8f4" position={[0, 0.095, 0]} o={1.2} />
    <P g={G.cyl(0.039, 0.042, 0.07, 12)} c="#2f9a5a" position={[0, 0.10, 0]} o={0.6} cast={false} />
    <P g={G.cyl(0.018, 0.022, 0.035, 10)} c="#207842" position={[0, 0.205, 0]} o={1} />
  </group>
);

const CellCot: React.FC<{ p: Vec3; blanketPulled?: boolean; decoy?: boolean }> = ({ p, blanketPulled = false, decoy = true }) => (
  <group position={p}>
    <Box s={[1.65, 0.12, 0.85]} c="#444c58" p={[0, 0.24, 0]} />
    {[[-0.75, -0.35], [0.75, -0.35], [-0.75, 0.35], [0.75, 0.35]].map(([x, z], i) => (
      <Box key={i} s={[0.07, 0.24, 0.07]} c="#323842" p={[x, 0.12, z]} />
    ))}
    <Box s={[1.56, 0.14, 0.78]} c="#d8d4c8" p={[0, 0.36, 0]} o={1.4} />
    {decoy && (
      <>
        <Pillow p={[-0.45, 0.49, 0]} r={[0, 0.1, 0]} />
        <Pillow p={[0.1, 0.49, 0.04]} r={[0, -0.15, 0]} />
      </>
    )}
    {!blanketPulled ? (
      <group>
        <Box s={[1.15, 0.22, 0.72]} c="#3f628a" p={[0.05, 0.52, 0]} o={1.6} />
        <Box s={[1.16, 0.04, 0.74]} c="#d8e4f0" p={[0.05, 0.62, 0]} o={0.6} cast={false} />
      </group>
    ) : (
      <Box s={[0.55, 0.32, 0.72]} c="#3f628a" p={[0.62, 0.54, 0.15]} r={[0.35, 0.2, -0.45]} o={1.6} />
    )}
  </group>
);

const CellDoorWithSlot: React.FC<{ p: Vec3; slotH?: number; slotLabel?: string; bars?: boolean; openFlap?: boolean }> = ({
  p, slotH = 0.28, slotLabel = "15 CM", bars = true, openFlap = true,
}) => (
  <group position={p}>
    <Box s={[0.14, 2.5, 0.16]} c="#2c323c" p={[-0.78, 1.25, 0]} />
    <Box s={[0.14, 2.5, 0.16]} c="#2c323c" p={[0.78, 1.25, 0]} />
    <Box s={[1.7, 0.16, 0.16]} c="#2c323c" p={[0, 2.48, 0]} />
    <Box s={[0.42, slotH + 0.18, 0.12]} c="#485262" p={[-0.50, (slotH + 0.18) / 2, 0]} />
    <Box s={[0.42, slotH + 0.18, 0.12]} c="#485262" p={[0.50, (slotH + 0.18) / 2, 0]} />
    <Box s={[0.62, 0.12, 0.12]} c="#485262" p={[0, 0.06, 0]} />
    <Box s={[0.64, 0.04, 0.15]} c="#e8b838" p={[0, 0.12 + slotH, 0]} o={1.2} />
    <Box s={[0.64, 0.04, 0.15]} c="#e8b838" p={[0, 0.12, 0]} o={1.2} />
    {openFlap && <Box s={[0.60, 0.04, slotH]} c="#5a6474" p={[0, 0.10, slotH / 2 + 0.06]} o={1.1} />}
    <Box s={[1.44, 0.72 - slotH, 0.12]} c="#485262" p={[0, 0.14 + slotH + (0.72 - slotH) / 2, 0]} />
    {bars ? (
      <>
        {[-0.55, -0.33, -0.11, 0.11, 0.33, 0.55].map((x) => (
          <P key={x} g={G.cyl(0.025, 0.025, 1.55, 10)} c="#262c36" position={[x, 1.65, 0]} o={1.2} />
        ))}
        <Box s={[1.44, 0.08, 0.08]} c="#2c323c" p={[0, 1.65, 0]} />
      </>
    ) : (
      <>
        <Box s={[1.44, 0.72, 0.12]} c="#525c6c" p={[0, 1.24, 0]} />
        <Box s={[1.44, 0.44, 0.12]} c="#525c6c" p={[0, 2.24, 0]} />
        <Box s={[0.42, 0.44, 0.12]} c="#525c6c" p={[-0.51, 1.82, 0]} />
        <Box s={[0.42, 0.44, 0.12]} c="#525c6c" p={[0.51, 1.82, 0]} />
        <Box s={[0.64, 0.04, 0.15]} c="#2c323c" p={[0, 2.02, 0]} />
        <Box s={[0.64, 0.04, 0.15]} c="#2c323c" p={[0, 1.62, 0]} />
      </>
    )}
    <Sign p={[0, bars ? 0.18 + slotH + 0.22 : 1.38, 0.08]} w={0.76} h={0.22} txt={slotLabel} font="bold 64px Impact" bg="#f4c430" fg="#1c1410" />
  </group>
);

const PoliceHelicopter: React.FC<{ p: Vec3; rotY?: number; s?: number }> = ({ p, rotY = 0, s = 1 }) => (
  <group position={p} rotation={[0.08, rotY, -0.06]} scale={[s, s, s]}>
    <P g={G.sph(1.15, 18, 14)} c="#244882" position={[0, 0.6, 0]} scale={[1.7, 0.95, 0.9]} />
    <P g={G.sph(1.0, 16, 12)} c="#8ed4f0" position={[-0.75, 0.72, 0]} scale={[1.1, 0.78, 0.84]} o={1.2} />
    <Box s={[3.2, 0.24, 0.24]} c="#f4f0e4" p={[2.4, 0.82, 0]} />
    <Box s={[0.3, 1.15, 0.16]} c="#e04034" p={[3.9, 1.05, 0]} r={[0, 0, -0.25]} />
    <Box s={[5.4, 0.06, 0.26]} c="#22242c" p={[0, 1.85, 0]} r={[0, 0.4, 0]} o={1} />
    <Box s={[0.26, 0.06, 5.4]} c="#22242c" p={[0, 1.85, 0]} r={[0, 0.4, 0]} o={1} />
    <P g={G.cyl(0.08, 0.08, 0.4, 10)} c="#3a3e48" position={[0, 1.65, 0]} />
    {[-0.65, 0.65].map((z) => (
      <group key={z}>
        <Box s={[2.4, 0.08, 0.08]} c="#3a3e48" p={[0, -0.55, z]} />
        <Box s={[0.07, 0.55, 0.07]} c="#3a3e48" p={[-0.6, -0.25, z * 0.85]} />
        <Box s={[0.07, 0.55, 0.07]} c="#3a3e48" p={[0.6, -0.25, z * 0.85]} />
      </group>
    ))}
    <Sign p={[0.25, 0.52, 1.05]} w={1.3} h={0.32} txt="POLICE" font="bold 64px Impact" bg="#f4f0e4" fg="#1d3560" />
  </group>
);

const RamenPotStove: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[0.62, 0.12, 0.46]} c="#444a54" p={[0, 0.06, 0]} />
    <P g={G.cyl(0.14, 0.14, 0.03, 16)} m={retroMat({ color: "#4ac8ff", emissive: "#38b6ff", ei: 1.5 })} position={[0, 0.13, 0]} o={false} cast={false} />
    <P g={G.cyl(0.18, 0.16, 0.16, 18)} c="#d8b848" position={[0, 0.23, 0]} />
    <P g={G.cyl(0.165, 0.165, 0.02, 16)} c="#e86a2c" position={[0, 0.30, 0]} o={false} cast={false} />
    {[0, 1, 2].map((i) => (
      <P key={i} g={G.sph(0.06 + i * 0.02, 10, 8)} c="#fffaf2" o={false} cast={false} position={[(i - 1) * 0.05, 0.45 + i * 0.14, 0]} />
    ))}
  </group>
);

const WaterDispenser: React.FC<{ p: Vec3 }> = ({ p }) => (
  <group position={p}>
    <Box s={[0.42, 0.96, 0.42]} c="#e8edf2" p={[0, 0.48, 0]} />
    <Box s={[0.34, 0.26, 0.04]} c="#2c3644" p={[0, 0.68, 0.21]} o={1} />
    <P g={G.cyl(0.16, 0.16, 0.44, 16)} m={retroMat({ color: "#7cc8f0", rough: 0.2, y0: -0.2, y1: 0.2 })} position={[0, 1.18, 0]} />
  </group>
);

/* ---------------------------------------------------------------- 6 LATAR 3D BERCAHAYA KHAS */
const SelDaeguScene: React.FC<{ mode: "hook" | "salep" | "umpan" | "merayap" | "lolos" | "geger" }> = ({ mode }) => {
  const morning = mode === "geger";
  const cCard = morning ? CARD : { ...CARD, tint: "#dfeaff", shade: "#9aa8cc" };

  // Pose tokoh per panel
  const choiHookHead: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(20, 1), light: -1, expr: "licik", sweat: true, armR: [122, 42], armL: [-122, -42] };
  const choiSalep: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(30, 1), light: -1, expr: "meringis", armL: [52, 84], armR: [58, 22], headTilt: -8 };
  const polSalep: RetroParams = { ...POL1, ...BASE_SIDE, ...life(30, 2), light: -1, expr: "datar", pitch: 26, armR: [68, 18], armL: [24, 14] };
  const choiUmpan: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(40, 1), light: -1, expr: "licik", armR: [118, 72], armL: [-54, -84], headTilt: 8 };
  // Pose merayap HORIZONTAL datar di lantai (diputar -90° mengelilingi Z agar tubuh memanjang menembus celah 15 CM!)
  const choiFlatCrawl: RetroParams = { ...CHOI, ...BASE_SIDE, ...life(50, 1), light: -1, expr: "meringis", sweat: true, pitch: 0, armR: [162, 14], armL: [145, 22], legR: [-10, 14], legL: [12, 16] };
  const choiFlatPop: RetroParams = { ...CHOI, ...BASE_SIDE, ...life(60, 1), light: -1, expr: "nyengir", sweat: true, pitch: 0, armR: [152, 24], armL: [132, 26], legR: [-18, 22], legL: [18, 22] };
  const polGeger1: RetroParams = { ...POL1, ...BASE_FRONT, ...life(80, 2), light: -1, expr: "kaget", mouthOpen: 0.95, sweat: true, armR: [124, 24], armL: [-110, -28], headTilt: -8 };
  const polGeger3: RetroParams = { ...POL3, ...BASE_FRONT, ...life(80, 4), light: -1, expr: "kaget", mouthOpen: 0.75, sweat: true, armR: [95, 22], armL: [-82, -20] };

  return (
    <group>
      <Tex w={7} h={6} px={512} k="sel-fl" draw={drawTileFloor} p={[0, 0, -2.5]} r={[-Math.PI / 2, 0, 0]} rep={[2, 2]} />
      <Tex w={7} h={3.6} px={512} k="sel-bk" draw={drawCellWall} p={[0, 1.8, -5.2]} />
      <Tex w={6} h={3.6} px={512} k="sel-l" draw={drawCellWall} p={[-3.2, 1.8, -2.5]} r={[0, Math.PI / 2, 0]} />
      <Tex w={6} h={3.6} px={512} k="sel-r" draw={drawCellWall} p={[3.2, 1.8, -2.5]} r={[0, -Math.PI / 2, 0]} />
      <Box s={[7, 0.14, 6]} c="#4c5460" p={[0, 3.6, -2.5]} />
      <group position={[-1.15, 2.55, -5.14]}>
        <Box s={[1.0, 0.68, 0.08]} m={retroMat({ color: morning ? "#b8e0ff" : "#3a5a9a", emissive: morning ? "#cceeff" : "#4a78c8", ei: 1.2 })} o={1.4} cast={false} />
        {[-0.28, 0, 0.28].map((x) => <Box key={x} s={[0.04, 0.68, 0.12]} c="#22262e" p={[x, 0, 0.03]} />)}
      </group>
      <Sign p={[0.9, 2.62, -5.14]} w={1.65} h={0.38} txt="SEL 04 · DAEGU" font="bold 50px Georgia" bg="#1e2d44" fg="#f2d888" />
      <group position={[2.25, 0, -4.5]}>
        <P g={G.cyl(0.24, 0.18, 0.44, 14)} c="#b8c0c8" position={[0, 0.22, 0]} />
        <Box s={[0.42, 0.48, 0.22]} c="#c4ccd4" p={[0, 0.62, -0.18]} />
      </group>
      <P g={G.cyl(0.18, 0.14, 0.30, 14)} c="#4a74a8" position={[1.45, 0.15, -4.6]} />
      <CellCot p={[-1.25, 0, -4.35]} blanketPulled={mode === "geger"} decoy={true} />
      <PendantLamp p={[0, 3.15, -3.2]} on={0} />

      {(mode === "hook" || mode === "salep") && (
        <CellDoorWithSlot p={[0, 0, -2.4]} slotH={0.28} slotLabel="15 CM" bars={true} openFlap={true} />
      )}
      {(mode === "merayap" || mode === "lolos") && (
        <group position={[0.1, 0, -3.1]} rotation={[0, Math.PI / 2, 0]}>
          <CellDoorWithSlot p={[0, 0, 0]} slotH={0.30} slotLabel="15 CM" bars={true} openFlap={true} />
        </group>
      )}

      {/* Panel 1 HOOK: Choi merayap tengkurap menyembul tepat keluar dari lubang 15 CM di bawah pintu! */}
      {mode === "hook" && (
        <>
          <group position={[0, -0.44, -2.28]} rotation={[-0.45, 0, 0]}>
            <RetroCard p={choiHookHead} position={[0, 0, 0]} height={1.08} card={cCard} />
          </group>
          <OintmentTube p={[-0.65, 0.02, -2.05]} r={[Math.PI / 2, 0.3, 0.8]} s={1.35} />
          {[[-0.24, 0.32, -2.02], [0.24, 0.30, -2.02], [0.02, 0.40, -2.02]].map((q, i) => (
            <P key={i} g={G.sph(0.032, 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#a8f8ff", ei: 0.9 })} position={q as Vec3} o={false} cast={false} />
          ))}
        </>
      )}

      {mode === "salep" && (
        <>
          <RetroCard p={choiSalep} position={[-0.25, 0, -3.25]} height={1.72} card={cCard} />
          <RetroCard p={polSalep} position={[0.98, 0, -1.85]} height={1.82} card={{ ...cCard, flip: true }} />
          <RetroInHand p={polSalep} position={[0.98, 0, -1.85]} height={1.82} cam={[0.2, 1.3, 1.8]} hand="R" flip off={[-0.08, -0.02, 0.06]} rot={[0, 0, 1.1]}>
            <OintmentTube s={1.5} />
          </RetroInHand>
        </>
      )}

      {mode === "umpan" && (
        <>
          <RetroCard p={choiUmpan} position={[0.62, 0, -3.6]} height={1.76} card={cCard} />
          <RetroInHand p={choiUmpan} position={[0.62, 0, -3.6]} height={1.76} cam={[0, 1.3, 0.4]} hand="R" off={[0, 0.02, 0.06]} rot={[0, 0, 2.3]}>
            <OintmentTube s={1.45} />
          </RetroInHand>
          {[[0.42, 1.02, -3.45], [0.55, 1.14, -3.45], [0.74, 1.06, -3.45]].map((q, i) => (
            <P key={i} g={G.sph(0.03, 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#98f4ff", ei: 1.0 })} position={q as Vec3} o={false} cast={false} />
          ))}
        </>
      )}

      {/* Panel 5 MERAYAP: Choi tengkurap horizontal menembus celah 15 CM kepala + bahu keluar duluan! */}
      {mode === "merayap" && (
        <>
          <group position={[-0.58, 0.28, -3.02]} rotation={[0, 0, -Math.PI / 2]}>
            <RetroCard p={choiFlatCrawl} position={[0, 0, 0]} height={1.48} card={cCard} />
          </group>
          <OintmentTube p={[-0.85, 0.02, -2.75]} r={[Math.PI / 2, 0, 0.7]} s={1.3} />
          {[[0.22, 0.34, -2.92], [0.42, 0.28, -2.92]].map((q, i) => (
            <P key={i} g={G.sph(0.032, 10, 8)} m={retroMat({ color: "#e8fff8", emissive: "#98f4ff", ei: 1.0 })} position={q as Vec3} o={false} cast={false} />
          ))}
        </>
      )}

      {/* Panel 6 LOLOS 00:34: Choi meluncur horizontal keluar celah + celana pendek tertinggal di belakang! */}
      {mode === "lolos" && (
        <>
          <group position={[0.18, 0.30, -3.02]} rotation={[0, 0, -Math.PI / 2 + 0.14]}>
            <RetroCard p={choiFlatPop} position={[0, 0, 0]} height={1.48} card={cCard} />
          </group>
          <group position={[-0.48, 0.36, -2.95]} rotation={[0.2, 0.3, 0.65]}>
            <Box s={[0.32, 0.22, 0.14]} c="#2b384c" p={[0, 0.08, 0]} o={1.4} />
            <Box s={[0.13, 0.18, 0.13]} c="#2b384c" p={[-0.09, -0.08, 0]} o={1.2} />
            <Box s={[0.13, 0.18, 0.13]} c="#2b384c" p={[0.09, -0.08, 0]} o={1.2} />
          </group>
        </>
      )}

      {mode === "geger" && (
        <>
          <RetroCard p={polGeger1} position={[-0.35, 0, -3.55]} height={1.82} card={CARD} />
          <RetroCard p={polGeger3} position={[0.88, 0, -3.35]} height={1.72} card={CARD} />
          <Box s={[0.24, 0.24, 0.24]} m={retroMat({ color: "#ff3020", emissive: "#ff2a1a", ei: 2.0 })} p={[0, 2.95, -5.05]} o={1} cast={false} />
          <pointLight position={[0, 2.8, -4.4]} intensity={4.5} distance={8} decay={1.4} color="#ff4030" />
        </>
      )}

      {morning ? (
        <>
          <hemisphereLight args={["#e8f2ff", "#8a7a6a", 1.05]} />
          <pointLight position={[0, 2.9, -2.5]} intensity={3.2} distance={10} decay={1.4} color="#fff2d8" />
        </>
      ) : (
        <>
          <hemisphereLight args={["#7a9cd8", "#3a3e54", 0.72]} />
          <pointLight position={[0, 2.95, -3.1]} intensity={2.8} distance={9} decay={1.4} color="#ffc272" />
          <pointLight position={[-1.4, 2.4, -4.2]} intensity={2.2} distance={8} decay={1.5} color="#689eff" />
          <pointLight position={[0.2, 1.4, -0.8]} intensity={1.6} distance={7} decay={1.4} color="#b8d4ff" />
        </>
      )}
    </group>
  );
};

const MejaJagaScene: React.FC<{ tiptoe?: boolean }> = ({ tiptoe = false }) => {
  const cCard = { ...CARD, tint: "#e6eeff", shade: "#a4b0d0" };
  const p1Sleep: RetroParams = { ...POL1, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 22, armR: [42, 86], armL: [-42, -86], light: -1 };
  const p2Sleep: RetroParams = { ...POL2, ...BASE_FRONT, expr: "datar", blink: true, headTilt: -20, armR: [38, 82], armL: [-38, -82], light: -1 };
  const p3Sleep: RetroParams = { ...POL3, ...BASE_FRONT, expr: "datar", blink: true, headTilt: 18, armR: [36, 78], armL: [-36, -78], light: -1 };
  const choiTip: RetroParams = { ...CHOI, ...BASE_SIDE, ...life(70, 1), light: -1, expr: "licik", pitch: 18, armR: [76, 48], armL: [-28, 36], legR: [28, -22], legL: [-24, 18], bob: 24 };

  return (
    <group>
      <Tex w={8} h={7} px={512} k="jg-fl" draw={drawTileFloor} p={[0, 0, -3]} r={[-Math.PI / 2, 0, 0]} rep={[3, 3]} />
      <Tex w={8} h={3.8} px={512} k="jg-bk" draw={(c, w, h) => { c.fillStyle = "#c8c2b2"; c.fillRect(0, 0, w, h); sweep(c, w, h, "#dcd6c4", 30, 7); grain(c, w, h, 0.1, 9); }} p={[0, 1.9, -5.8]} />
      <Box s={[8, 0.95, 0.04]} c="#5a6a7e" p={[0, 0.48, -5.76]} />
      <Box s={[8, 0.14, 7]} c="#68707e" p={[0, 3.8, -3]} />
      <Sign p={[-0.1, 3.05, -5.72]} w={2.15} h={0.40} txt="POS JAGA · DAEGU" font="bold 40px Georgia" bg="#1e3254" fg="#f6d880" />
      <group position={[-1.45, 2.38, -5.72]}>
        <P g={G.cyl(0.28, 0.28, 0.05, 24)} c="#3a3228" rotation={[Math.PI / 2, 0, 0]} />
        <Tex w={0.46} h={0.46} px={256} k="jam-05" draw={drawClock5} p={[0, 0, 0.03]} />
      </group>
      {/* 2 monitor CCTV hijau dipasang di dinding belakang atas meja agar tidak menutupi wajah 3 polisi tidur! */}
      {[-0.45, 0.35].map((x, i) => (
        <group key={i} position={[x, 2.35, -5.62]}>
          <Box s={[0.64, 0.46, 0.18]} c="#2c3038" p={[0, 0, 0]} />
          <Tex w={0.54} h={0.36} px={256} k={`cctv-${i}`} draw={drawCctvScreen} basic p={[0, 0, 0.10]} />
        </group>
      ))}
      <group position={[1.55, 2.25, -5.72]}>
        <Box s={[1.15, 1.05, 0.08]} m={retroMat({ color: "#1c2c52", emissive: "#263c70", ei: 1.0 })} o={1.5} cast={false} />
        {[-0.32, 0, 0.32].map((x) => <Box key={x} s={[0.04, 1.05, 0.12]} c="#22262e" p={[x, 0, 0.04]} />)}
      </group>
      {/* meja jaga panjang + lampu meja + kopi */}
      <Box s={[4.4, 0.84, 0.95]} c="#7a5434" p={[0, 0.42, -3.5]} />
      <Box s={[4.55, 0.08, 1.06]} c="#986c44" p={[0, 0.86, -3.5]} />
      <DeskLamp p={[-1.55, 0.90, -3.35]} on={1.5} />
      <Mug p={[-0.95, 0.90, -3.18]} /><Mug p={[0.52, 0.90, -3.18]} /><PaperStack p={[-0.25, 0.90, -3.28]} n={6} />
      <Chair p={[-1.08, 0, -4.35]} r={0} /><Chair p={[0.0, 0, -4.35]} r={0} /><Chair p={[1.08, 0, -4.35]} r={0} />
      {/* 3 polisi tertidur pulas terlihat jelas wajah & bahunya di atas meja! */}
      <RetroCard p={p1Sleep} position={[-1.08, 0.04, -4.15]} height={1.74} card={cCard} />
      <RetroCard p={p2Sleep} position={[0.0, 0.04, -4.15]} height={1.72} card={cCard} />
      <RetroCard p={p3Sleep} position={[1.08, 0.04, -4.15]} height={1.68} card={cCard} />
      {tiptoe && <RetroCard p={choiTip} position={[0.68, 0, -2.15]} height={1.68} card={cCard} />}
      <PendantLamp p={[0, 3.35, -3.3]} on={0} />
      <hemisphereLight args={["#7a96cc", "#3e3a4a", 0.76]} />
      <pointLight position={[-1.5, 1.85, -2.9]} intensity={3.0} distance={8} decay={1.4} color="#ffbf68" />
      <pointLight position={[0, 2.1, -4.4]} intensity={1.8} distance={6} decay={1.5} color="#5aff8a" />
      <pointLight position={[1.8, 2.2, -4.0]} intensity={2.2} distance={8} decay={1.4} color="#78a6ff" />
    </group>
  );
};

const MiryangSkyScene: React.FC = () => (
  <group>
    <RetroSky at={[0, 12, 0]} pal="siang" sunU={0.35} />
    <hemisphereLight args={["#cfe6ff", "#789860", 1.0]} />
    <directionalLight position={[-16, 22, 12]} intensity={3.2} color="#fff2d6" />
    {[[-14, 1.5, -26, 16, 6], [4, 2.5, -30, 20, 8], [18, 1.8, -24, 16, 6.5], [-2, 0.5, -18, 14, 4.5]].map(([x, y, z, w, h], i) => (
      <P key={i} g={G.sph(1, 18, 12)} c={i % 2 ? "#4f8a48" : "#629c56"} position={[x, y, z]} scale={[w, h, 8]} o={1.2} cast={false} />
    ))}
    {[[-5, 16.5, -18, 2.8], [5.5, 15.2, -20, 3.2], [-2, 9.2, -16, 2.2]].map(([x, y, z, s], i) => (
      <group key={i} position={[x, y, z]} scale={[s, s * 0.55, s * 0.65]}>
        <P g={G.sph(1, 14, 10)} c="#fffaf4" o={1.1} cast={false} />
        <P g={G.sph(0.75, 12, 8)} c="#fffaf4" position={[0.9, -0.1, 0]} o={1.1} cast={false} />
        <P g={G.sph(0.7, 12, 8)} c="#fffaf4" position={[-0.85, -0.1, 0]} o={1.1} cast={false} />
      </group>
    ))}
    <PoliceHelicopter p={[-0.95, 11.4, -12.5]} rotY={0.18} s={0.76} />
  </group>
);

const GubukRamenScene: React.FC = () => {
  const planks: DF = (c, w, h) => drawPlanks(c, w, h * 2, 17);
  const choiEat: RetroParams = { ...CHOI_SAMAR, ...BASE_FRONT, ...life(100, 1), light: -1, expr: "senang", mouthOpen: 0.8, armR: [96, 68], armL: [-54, -22], headTilt: 6 };
  const pakLee: RetroParams = { ...PAK_LEE, ...BASE_FRONT, ...life(100, 5), light: -1, expr: "kaget", sweat: true, mouthOpen: 0.7, armR: [82, 24], armL: [-68, -20], turn: -0.25 };
  return (
    <group>
      <Tex w={7} h={6} px={512} k="gb-fl" draw={planks} p={[0, 0, -2.5]} r={[-Math.PI / 2, 0, 0]} rep={[2, 2]} />
      <Tex w={7} h={3.6} px={512} k="gb-bk" draw={planks} p={[0, 1.8, -5.0]} />
      <Tex w={6} h={3.6} px={512} k="gb-l" draw={planks} p={[-3.2, 1.8, -2.5]} r={[0, Math.PI / 2, 0]} />
      <Tex w={6} h={3.6} px={512} k="gb-r" draw={planks} p={[3.2, 1.8, -2.5]} r={[0, -Math.PI / 2, 0]} />
      <Box s={[7, 0.14, 6]} c="#6a482c" p={[0, 3.6, -2.5]} />
      <Tex w={0.62} h={0.82} px={256} k="kal-2012" draw={drawCalendar2012} p={[-1.22, 2.02, -4.94]} o={1.4} />
      <Sign p={[0.55, 2.65, -4.94]} w={2.15} h={0.40} txt="GUBUK PAK LEE" font="bold 42px Georgia" bg="#4a341e" fg="#f6e09a" />
      <Box s={[2.1, 0.78, 0.9]} c="#8a5a32" p={[-0.35, 0.39, -3.2]} />
      <Box s={[2.22, 0.08, 1.0]} c="#a67242" p={[-0.35, 0.80, -3.2]} />
      <RamenPotStove p={[-0.85, 0.84, -3.15]} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[-0.18, 0.87, -2.95]} r={[0, 0.25, 0]} o={1} />
      <Box s={[0.24, 0.05, 0.30]} c="#d83428" p={[0.14, 0.87, -3.02]} r={[0, -0.18, 0]} o={1} />
      <Box s={[0.34, 0.02, 0.42]} c="#faf2dc" p={[0.42, 0.86, -2.95]} r={[0, -0.12, 0]} o={0.9} />
      <P g={G.sph(0.42, 12, 10)} c="#b84a32" position={[-2.2, 0.36, -4.3]} scale={[1.1, 0.9, 1]} />
      <P g={G.sph(0.36, 12, 10)} c="#c8a060" position={[2.2, 0.32, -4.3]} scale={[1.0, 0.9, 1]} />
      <RetroCard p={choiEat} position={[-0.45, 0, -3.85]} height={1.78} card={CARD} />
      <RetroInHand p={choiEat} position={[-0.45, 0, -3.85]} height={1.78} cam={[0, 1.35, 0.6]} hand="R" off={[0.02, 0.0, 0.06]} rot={[0, 0, -0.5]}>
        <Box s={[0.025, 0.34, 0.025]} c="#e0b068" p={[0, 0.1, 0]} o={0.8} />
      </RetroInHand>
      <RetroCard p={pakLee} position={[1.18, 0, -3.45]} height={1.78} card={CARD} />
      <PendantLamp p={[0, 3.15, -3.2]} on={0} />
      <hemisphereLight args={["#ffe8c8", "#7a5838", 0.92]} />
      <pointLight position={[-0.2, 2.7, -2.6]} intensity={3.2} distance={10} decay={1.4} color="#ffc474" />
      <pointLight position={[-0.85, 1.15, -2.9]} intensity={1.6} distance={4} decay={1.6} color="#58c8ff" />
    </group>
  );
};

const AtapMiryangScene: React.FC = () => {
  const choiCaught: RetroParams = { ...CHOI_SAMAR, ...BASE_FRONT, ...life(110, 1), light: -1, expr: "meringis", sweat: true, mouthOpen: 0.7, armR: [148, 12], armL: [-148, -12] };
  const polA: RetroParams = { ...POL1, ...BASE_FRONT, ...life(110, 2), light: -1, expr: "marah", turn: 0.3, armR: [88, 16], armL: [-28, -12] };
  const polB: RetroParams = { ...POL2, ...BASE_FRONT, ...life(110, 3), light: -1, expr: "marah", turn: -0.3, armL: [-92, -16], armR: [24, 14] };
  return (
    <group>
      <RetroSky at={[0, 1.6, 1.5]} pal="siang" sunU={0.28} />
      <hemisphereLight args={["#d8ecff", "#9a8e7e", 0.95]} />
      <directionalLight position={[-12, 16, 10]} intensity={3.4} color="#fff2d8" />
      <Tex w={14} h={12} px={512} k="atap-fl" draw={drawConcrete} p={[0, 0, -4]} r={[-Math.PI / 2, 0, 0]} rep={[4, 4]} />
      <Box s={[12, 1.05, 0.14]} c="#8a8e98" p={[0, 0.52, -7.2]} />
      <Box s={[12, 0.08, 0.22]} c="#5a5e68" p={[0, 1.08, -7.2]} />
      {[[-4.5, -14, 2.2, 6], [-1.2, -16, 2.4, 7.5], [2.4, -15, 2.2, 6.8], [5.5, -14, 2.4, 5.5]].map(([x, z, w, h], i) => (
        <Box key={i} s={[w, h, 2]} c={i % 2 ? "#c8b8a4" : "#a8b8c8"} p={[x, h / 2 - 2, z]} />
      ))}
      <PoliceHelicopter p={[1.6, 5.4, -15]} rotY={-0.35} s={0.78} />
      <WaterDispenser p={[-1.45, 0, -4.4]} />
      <CardboardBox p={[-0.05, 1.55, -4.2]} s={[1.05, 0.85, 0.95]} r={0.18} />
      <RetroCard p={choiCaught} position={[-0.05, 0, -4.2]} height={1.72} card={CARD} />
      <RetroCard p={polA} position={[-1.12, 0, -3.55]} height={1.82} card={CARD} />
      <RetroCard p={polB} position={[1.12, 0, -3.55]} height={1.80} card={CARD} />
    </group>
  );
};

const SelBaru11CmScene: React.FC = () => {
  const choiPasrah: RetroParams = { ...CHOI, ...BASE_FRONT, ...life(120, 1), light: -1, expr: "sedih", headTilt: -10, armR: [12, 8], armL: [-12, -8] };
  const p1Awake: RetroParams = { ...POL1, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [76, 48], armL: [-42, -24], light: -1 };
  const p2Awake: RetroParams = { ...POL2, ...BASE_FRONT, expr: "kaget", sweat: true, armR: [74, 46], armL: [-40, -22], light: -1 };
  const p3Awake: RetroParams = { ...POL3, ...BASE_FRONT, expr: "marah", sweat: true, armR: [74, 46], armL: [-40, -22], light: -1 };
  return (
    <group>
      <Tex w={8} h={7} px={512} k="s11-fl" draw={drawTileFloor} p={[0, 0, -3]} r={[-Math.PI / 2, 0, 0]} rep={[3, 3]} />
      <Tex w={8} h={3.8} px={512} k="s11-bk" draw={drawCellWall} p={[0, 1.9, -5.8]} />
      <Box s={[8, 0.14, 7]} c="#cfd6e0" p={[0, 3.8, -3]} />
      <Box s={[3.2, 0.08, 0.24]} m={retroMat({ color: "#f6fcff", emissive: "#eef8ff", ei: 1.6 })} p={[0, 3.68, -3.4]} o={false} cast={false} />
      <Sign p={[0, 3.02, -5.72]} w={2.15} h={0.38} txt="SEL KHUSUS · 11 CM" font="bold 38px Georgia" bg="#c83024" fg="#fff6d8" />
      <CellDoorWithSlot p={[0, 0, -4.65]} slotH={0.14} slotLabel="11 CM" bars={false} openFlap={false} />
      <RetroCard p={choiPasrah} position={[0, 0.42, -5.05]} height={1.68} card={CARD} />
      {/* Meja jaga depan: 3 polisi duduk tegak melotot terlihat penuh + 6 gelas kopi + termos di kanan! */}
      <Box s={[3.8, 0.70, 0.72]} c="#7a5434" p={[0, 0.35, -2.05]} />
      <Box s={[3.95, 0.07, 0.82]} c="#986c44" p={[0, 0.72, -2.05]} />
      {[-1.35, -0.82, -0.32, 0.28, 0.82, 1.25].map((x, i) => <Mug key={i} p={[x, 0.76, -1.94]} />)}
      <P g={G.cyl(0.085, 0.085, 0.34, 14)} c="#d8382c" position={[1.58, 0.92, -2.08]} />
      <RetroCard p={p1Awake} position={[-1.08, -0.02, -2.65]} height={1.68} card={CARD} />
      <RetroCard p={p2Awake} position={[0.0, -0.02, -2.65]} height={1.66} card={CARD} />
      <RetroCard p={p3Awake} position={[1.08, -0.02, -2.65]} height={1.64} card={CARD} />
      <hemisphereLight args={["#eef6ff", "#8a929e", 1.1]} />
      <pointLight position={[0, 3.3, -2.6]} intensity={3.2} distance={10} decay={1.3} color="#f4faff" />
    </group>
  );
};

/* ---------------------------------------------------------------- 12 PANEL KONFIGURASI */
type PanelCfg = {
  badge: string;
  sub: string;
  cam: Cam;
  hook?: boolean;
  timer?: string;
  hud?: "chase" | "note";
  zzz?: boolean;
  render: () => React.ReactNode;
};

const PANELS: PanelCfg[] = [
  {
    badge: "01 · HOOK (0–3 DTK)",
    sub: "Lubang cuma 15 cm!",
    cam: { pos: [0, 0.90, 1.15], look: [0, 0.74, -4], fov: 56, roll: 0 },
    hook: true,
    render: () => <SelDaeguScene mode="hook" />,
  },
  {
    badge: "02 · MINTA SALEP",
    sub: "Pura-pura gatal, terima salep",
    cam: { pos: [0.35, 1.25, 1.85], look: [0.35, 1.15, -4], fov: 58, roll: 0 },
    render: () => <SelDaeguScene mode="salep" />,
  },
  {
    badge: "03 · JAM 05:00 TIDUR",
    sub: "3 polisi jaga tertidur pulas",
    cam: { pos: [0, 1.48, 1.15], look: [0, 1.38, -5], fov: 62, roll: 0 },
    zzz: true,
    render: () => <MejaJagaScene tiptoe={false} />,
  },
  {
    badge: "04 · UMPAN & OLES",
    sub: "Susun bantal, lumuri bahu",
    cam: { pos: [-0.15, 1.32, 0.95], look: [-0.15, 1.22, -5], fov: 60, roll: 0 },
    render: () => <SelDaeguScene mode="umpan" />,
  },
  {
    badge: "05 · MERAYAP 00:08",
    sub: "Kepala & bahu meliuk",
    cam: { pos: [0.10, 1.05, 0.95], look: [0.10, 0.95, -5], fov: 58, roll: 0 },
    timer: "00:08",
    render: () => <SelDaeguScene mode="merayap" />,
  },
  {
    badge: "06 · LOLOS 00:34!",
    sub: "Nyangkut → lepas celana → POP!",
    cam: { pos: [0.20, 1.05, 1.05], look: [0.20, 0.95, -5], fov: 58, roll: 0 },
    timer: "00:34",
    render: () => <SelDaeguScene mode="lolos" />,
  },
  {
    badge: "07 · JINJIT LEWAT",
    sub: "Lewat di depan 3 polisi tidur",
    cam: { pos: [0.10, 1.48, 1.65], look: [0.10, 1.38, -5], fov: 62, roll: 0 },
    zzz: true,
    render: () => <MejaJagaScene tiptoe={true} />,
  },
  {
    badge: "08 · PAGI GEGER!",
    sub: "Lho—?! Cuma bantal?!",
    cam: { pos: [-0.05, 1.35, 1.25], look: [-0.05, 1.25, -5], fov: 60, roll: 0 },
    render: () => <SelDaeguScene mode="geger" />,
  },
  {
    badge: "09 · 400 POLISI",
    sub: "Helikopter sisir Miryang",
    cam: { pos: [0, 11.8, 0.8], look: [0, 11.4, -12], fov: 58, roll: 0 },
    hud: "chase",
    render: () => <MiryangSkyScene />,
  },
  {
    badge: "10 · MASAK RAMEN",
    sub: "Masak 2 ramen + surat maaf",
    cam: { pos: [0.15, 1.35, 1.25], look: [0.15, 1.25, -5], fov: 62, roll: 0 },
    hud: "note",
    render: () => <GubukRamenScene />,
  },
  {
    badge: "11 · ATAP KARDUS",
    sub: "Hari ke-6: ketahuan di kardus!",
    cam: { pos: [0, 1.45, 1.55], look: [0, 1.35, -5], fov: 62, roll: 0 },
    render: () => <AtapMiryangScene />,
  },
  {
    badge: "12 · LUBANG 11 CM",
    sub: "Tak ada lagi yang berani tidur!",
    cam: { pos: [0, 1.45, 2.35], look: [0, 1.35, -5], fov: 64, roll: 0 },
    render: () => <SelBaru11CmScene />,
  },
];

export const PRATINJAU_LN_FRAMES = PANELS.length;

export const PratinjauLubangNasi: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const idx = Math.min(f, PANELS.length - 1);
  const p = PANELS[idx];

  return (
    <AbsoluteFill style={{ background: "#141a26" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: p.cam.fov, near: 0.05, far: 1400, position: p.cam.pos }}>
        <ToonRes />
        <Rig cam={p.cam} />
        {p.render()}
        <CinePost look={{ exposure: 1.06, env: 0.22, ao: 1.15, aoRadius: 0.8, bloom: 0.45 }} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 30% 35%, rgba(255,215,160,0.08), rgba(20,24,48,0.22))", mixBlendMode: "soft-light" }} />

      {p.hook && (
        <div style={{ position: "absolute", top: 210, left: 40, right: 40, textAlign: "center", fontFamily: "Anton, Impact, sans-serif", fontSize: 84, lineHeight: 1.02, color: "#fff5d2", WebkitTextStroke: "4px #22160f", textShadow: "0 10px 0 rgba(20,14,10,0.65)" }}>
          KABUR LEWAT<br />LUBANG 15 CM
        </div>
      )}

      {p.zzz && (
        <div style={{ position: "absolute", top: 820, left: 0, right: 0, display: "flex", justifyContent: "space-around", padding: "0 120px", pointerEvents: "none", fontFamily: "Anton, Impact, sans-serif", fontSize: 54, color: "#d4ebff", WebkitTextStroke: "3px #1c2438" }}>
          <span style={{ transform: "rotate(-10deg)" }}>Zzz</span>
          <span style={{ transform: "translateY(-18px) rotate(8deg)" }}>Zzz</span>
          <span style={{ transform: "rotate(-6deg)" }}>Zzz</span>
        </div>
      )}

      {/* Timer 34 detik di panel 5 & 6 */}
      {p.timer && (
        <div style={{ position: "absolute", top: 200, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, background: "#1c1816", border: "8px solid #f4c430", borderRadius: 24, padding: "14px 38px", boxShadow: "0 10px 0 rgba(0,0,0,0.45)" }}>
            <svg width="54" height="54" viewBox="0 0 54 54" fill="none">
              <circle cx="27" cy="29" r="19" stroke="#f4c430" strokeWidth="6" />
              <path d="M27 29V18M27 29L35 33M21 6H33" stroke="#f4c430" strokeWidth="6" strokeLinecap="round" />
            </svg>
            <span style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 84, color: "#ffea70", letterSpacing: 3 }}>{p.timer}</span>
          </div>
        </div>
      )}

      {/* HUD 400 polisi di panel 9 */}
      {p.hud === "chase" && (
        <div style={{ position: "absolute", top: 200, left: 60, right: 60, display: "flex", justifyContent: "center" }}>
          <div style={{ background: "#f8efd6", border: "10px solid #22160f", borderRadius: 24, padding: "18px 42px", boxShadow: "0 12px 0 rgba(34,22,15,0.4)", textAlign: "center" }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 32, color: "#c83024", letterSpacing: 3 }}>BURON 6 HARI · MIRYANG</div>
            <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 88, color: "#22160f", lineHeight: 1.05 }}>400 POLISI</div>
          </div>
        </div>
      )}

      {/* Surat maaf mini di panel 10 */}
      {p.hud === "note" && (
        <div style={{ position: "absolute", top: 220, right: 54, background: "#fbf3da", border: "6px solid #22160f", borderRadius: 16, padding: "16px 24px", transform: "rotate(3deg)", boxShadow: "0 10px 0 rgba(34,22,15,0.38)", maxWidth: 420 }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 28, color: "#22160f", lineHeight: 1.25 }}>
            "Maafkan saya,<br />saya cuma difitnah."<br /><span style={{ color: "#b83224" }}>— Choi</span>
          </div>
        </div>
      )}

      <Watermark />

      {/* Label panel preview & contoh subtitle */}
      <div style={{ position: "absolute", top: 24, left: 24, background: "rgba(18,22,30,0.86)", border: "3px solid #f4c430", borderRadius: 12, padding: "8px 18px", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 30, color: "#ffea70" }}>
        {p.badge}
      </div>
      <div style={{ position: "absolute", bottom: 320, left: 32, right: 32, textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 900, fontSize: 56, color: "#fff", WebkitTextStroke: "3px #141010", textShadow: "0 6px 14px rgba(0,0,0,0.75)" }}>
        {p.sub}
      </div>
    </AbsoluteFill>
  );
};
