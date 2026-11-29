/** Uji aksi "Tebusan Kepala Suku Merah" (still-check filmstrip, bukan video):
 *  1 serah permen, 2 kentang panas ke punggung Bill, 3 Bill jadi kuda (berpindah tempat), 4 serah amplop, 5 Bill lari menjauh. */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Vec3 } from "./three/objects";
import { BeanCard, BeanParams, beanHandWorld, beanWalk, poseCrawl, poseCrouch, poseJump, poseRunSide, poseSit, poseWalkSide } from "./three/objectsBean";
import { CineGrade, CineStage, LIGHT_PRESETS, cineCard, Cam, cl, smoother } from "./cinemaKit";
import { CineLook } from "./cinePost";
import { InHand } from "./three/objectsTerowongan";
import { Candy, HotPotato, MoneyEnvelope, Slingshot } from "./three/objectsRedChief";
import { SAM, BILL, BILL_LUSUH, RED_CHIEF, DORSET } from "./SheetRedChief";
import { Watermark } from "./Watermark";

export const SEG = 60;
export const TOTAL_FRAMES_UJI_RC = SEG * 5;
const bl = (x: number, y: number, z: number, ox = 0): Vec3 => [ox + x, z, -y];
const ease = (f: number, a: number, b: number) => smoother(cl((f - a) / (b - a)));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const LM = (L: "L1" | "L2" | "L3" | "L4", i = 1.6) => [{ prefix: { L1: "L1_Kota", L2: "L2_Dorset", L3: "L3_Gua", L4: "L4_Bukit" }[L], url: `models/redchief_lm_${L}.png`, intensity: i }];
const LUAR: CineLook = { exposure: 1.1, env: 0.6, ao: 2.5, aoRadius: 1.6, bloom: 0.45 };
const MALAM: CineLook = { exposure: 0.62, env: 0, ao: 2.5, aoRadius: 0.9, bloom: 1.0 };
const S = 1.6; // skala benda di tangan (sama dengan pratinjau)
const Label: React.FC<{ t: string }> = ({ t }) => (
  <div style={{ position: "absolute", top: 40, left: 40, right: 40, fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 38, color: "#fff", textShadow: "0 3px 8px #000" }}>{t}</div>
);

/* 1 · Serah permen (depan pagar Dorset): Bill julurkan -> Johnny julurkan -> permen pindah (30-44f) -> Johnny tarik ke dada */
const SerahPermen: React.FC = () => {
  const f = useCurrentFrame();
  const ox = 400;
  const cam: Cam = { pos: bl(-3.25, -6.3, 1.05, ox), look: bl(-3.35, -1.6, 0.85, ox), fov: 50, roll: -2 };
  const card = cineCard(cam, LIGHT_PRESETS.senja);
  const bPos = bl(-3.0, -2.2, 0, ox);
  const jPos = bl(lerp(-4.6, -4.15, ease(f, 8, 26)), -1.9, 0, ox);
  const bReach = ease(f, 0, 14);
  const jReach = ease(f, 18, 30);
  const jPull = ease(f, 44, 56);
  const bill: BeanParams = { ...BILL, ...poseCrouch(true), turn: 0, expr: f < 44 ? "happy" : "smug", armL: [40, -30], armR: [lerp(62, 100, bReach) - ease(f, 44, 54) * 50, lerp(-40, -4, bReach)] };
  const john: BeanParams = { ...RED_CHIEF, ...(f < 26 ? poseWalkSide(f, 1.2) : {}), expr: f < 44 ? "smug" : "laugh", mouthOpen: f >= 44 ? 0.7 : 0,
    armR: [lerp(10, 80, jReach) - jPull * 55, lerp(-20, -5, jReach) - jPull * 90], armL: [-20, -30] };
  const hB = beanHandWorld(bill, "R", bPos, 1.9, cam.pos, true);
  const hJ = beanHandWorld(john, "R", jPos, 1.25, cam.pos);
  const k = ease(f, 30, 44);
  const candyAt = f < 30 ? hB : f < 44 ? lerp3(hB, hJ, k) : hJ;
  return (
    <AbsoluteFill>
      <CineStage cam={cam} glb="models/redchief.glb" visible={(n) => n.startsWith("L2_Dorset") || n.startsWith("Langit")} focus={bl(-3.6, -1.8, 0, ox)} preset="senja" look={LUAR} lightmaps={LM("L2", 1.8)} hemiScale={0.55}>
        <BeanCard position={bPos} height={1.9} params={bill} flip {...card} />
        <BeanCard position={jPos} height={1.25} params={john} {...card} />
        <InHand p={john} position={jPos} height={1.25} cam={cam.pos} hand="L"><group scale={S * 0.66}><Slingshot /></group></InHand>
        <group position={candyAt} rotation={[0, 0, f < 30 ? 0.5 : 0.5 - k * 0.9]}><group scale={S}><Candy /></group></group>
      </CineStage>
      <CineGrade preset="senja" />
      <Label t={`1 SERAH PERMEN · f${f} · ${f < 14 ? "Bill julurkan" : f < 30 ? "Johnny mendekat & julurkan" : f < 44 ? "permen pindah tangan" : "Johnny tarik ke dada"}`} />
    </AbsoluteFill>
  );
};

/* 2 · Kentang panas (gua malam): Johnny mengendap dari belakang -> angkat kentang -> jatuh ke kerah Bill (32-40f) -> Bill melonjak */
const KentangPanas: React.FC = () => {
  const f = useCurrentFrame();
  const ox = 800;
  const cam: Cam = { pos: bl(1.0, -4.4, 1.2, ox), look: bl(1.05, 0.3, 1.15, ox), fov: 56, roll: 2 };
  const card = cineCard(cam, LIGHT_PRESETS.malam);
  const jx = lerp(2.9, 1.75, ease(f, 0, 26));
  const jPos = bl(jx, -0.75, 0, ox);
  const jump = Math.sin(Math.PI * cl((f - 40) / 18));
  const bPos = bl(1.05, -0.55, 0.0 + (f >= 40 ? jump * 0.55 : 0), ox);
  const lift = ease(f, 24, 31);
  const john: BeanParams = { ...RED_CHIEF, ...(f < 26 ? poseWalkSide(f, 0.8, 0.6) : { view: "side" as const }), pitch: f < 26 ? 14 : 0, expr: f < 40 ? "smug" : "laugh", mouthOpen: f >= 40 ? 0.7 : 0,
    armR: [lerp(30, 150, lift) - ease(f, 34, 42) * 120, lerp(-20, -10, lift) - ease(f, 34, 42) * 20], armL: [-10 - ease(f, 40, 46) * 40, -20] };
  const bill: BeanParams = f < 40 ? { ...BILL_LUSUH, ...poseCrouch(true), expr: "neutral", armR: [70, -20] } : { ...BILL_LUSUH, ...poseJump(true), expr: "shock", sweat: true, mouthOpen: 0.8 };
  const hJ = beanHandWorld(john, "R", jPos, 1.25, cam.pos, true);
  const neck: Vec3 = [bPos[0] + 0.18, bPos[1] + 1.25, bPos[2]];
  const drop = ease(f, 32, 40);
  const potAt = f < 32 ? hJ : f < 40 ? [lerp(hJ[0], neck[0], drop), lerp(hJ[1], neck[1], drop) + Math.sin(Math.PI * drop) * 0.25, lerp(hJ[2], neck[2], drop)] as Vec3 : neck;
  return (
    <AbsoluteFill>
      <CineStage cam={cam} glb="models/redchief.glb" visible={(n) => n.startsWith("L3_Gua") || n.startsWith("Langit")} focus={bl(0.2, 0.3, 0, ox)} preset="malam" interior look={MALAM}
        pts={[{ p: bl(0, 0.4, 0.8, ox), i: 24 }, { p: bl(1.4, 3.0, 0.4, ox), i: 5 }]} lightmaps={LM("L3", 1.4)} hemiScale={0.55}>
        <BeanCard position={jPos} height={1.25} params={john} flip {...card} />
        <BeanCard position={bPos} height={1.9} params={bill} flip {...card} />
        {f < 46 && <group position={potAt}><group scale={S}><HotPotato frame={f * 7} /></group></group>}
      </CineStage>
      <CineGrade preset="malam" />
      <Label t={`2 KENTANG PANAS · f${f} · ${f < 26 ? "Johnny mengendap" : f < 32 ? "angkat kentang" : f < 40 ? "kentang masuk kerah" : "Bill melonjak!"}`} />
    </AbsoluteFill>
  );
};

/* 3 · Bill jadi kuda (bukit): merangkak maju 4 m, Johnny menunggang + ketapel, kamera tracking samping */
const JadiKuda: React.FC = () => {
  const f = useCurrentFrame();
  const ox = 1200;
  const x = lerp(-4.6, -0.8, f / SEG);
  const cam: Cam = { pos: bl(x + 0.3, -2.3, 0.85, ox), look: bl(x + 0.1, 1.5, 0.75, ox), fov: 56, roll: -3 };
  const card = cineCard(cam, LIGHT_PRESETS.siang);
  const bPos = bl(x, 0.4, 0, ox);
  const bob = Math.abs(Math.sin(f * 0.25)) * 0.04;
  const jPos = bl(x - 0.1, 0.38, -0.05 + bob, ox);
  const pull = cl(Math.sin(f * 0.12) * 1.2);
  const john: BeanParams = { ...RED_CHIEF, ...poseSit(true), ground: false, expr: "laugh", mouthOpen: 0.4 + 0.3 * Math.abs(Math.sin(f * 0.3)), armR: [-130, -20], armL: [60, -20] };
  return (
    <AbsoluteFill>
      <CineStage cam={cam} glb="models/redchief.glb" visible={(n) => n.startsWith("L4_Bukit") || n.startsWith("Langit")} focus={bl(x, 0.4, 0, ox)} preset="siang" look={LUAR} lightmaps={LM("L4")} hemiScale={0.55}>
        <BeanCard position={bPos} height={1.9} params={{ ...BILL_LUSUH, ...poseCrawl(f, 1.2), expr: "sad", sweat: true }} {...card} />
        <BeanCard position={jPos} height={1.25} params={john} {...card} />
        <InHand p={john} position={jPos} height={1.25} cam={cam.pos} hand="R"><group scale={S * 0.66}><Slingshot pull={pull} /></group></InHand>
      </CineStage>
      <CineGrade preset="siang" />
      <Label t={`3 JADI KUDA · f${f} · maju ${(x + 4.6).toFixed(1)} m`} />
    </AbsoluteFill>
  );
};

/* 4 · Serah amplop (teras malam): Sam julurkan -> Dorset julurkan -> amplop pindah (24-38f) -> Dorset tarik ke dada */
const SerahAmplop: React.FC = () => {
  const f = useCurrentFrame();
  const ox = 400;
  const cam: Cam = { pos: bl(-0.2, 4.4, 1.55, ox), look: bl(-0.2, 8.0, 1.4, ox), fov: 46, roll: -2 };
  const card = cineCard(cam, LIGHT_PRESETS.malam);
  const sPos = bl(0.3, 7.3, 0.6, ox);
  const dPos = bl(-0.7, 7.8, 0.6, ox);
  const sR = ease(f, 0, 14);
  const dR = ease(f, 10, 24);
  const dPull = ease(f, 38, 50);
  const sam: BeanParams = { ...SAM, expr: f < 38 ? "worried" : "sad", turn: -0.5, armL: [lerp(-15, -78, sR) + ease(f, 38, 48) * 60, lerp(-30, -8, sR)] };
  const dor: BeanParams = { ...DORSET, expr: "smug", turn: 0.4, armR: [lerp(15, 75, dR) - dPull * 50, lerp(-30, -8, dR) - dPull * 80] };
  const hS = beanHandWorld(sam, "L", sPos, 1.9, cam.pos);
  const hD = beanHandWorld(dor, "R", dPos, 1.9, cam.pos);
  const k = ease(f, 24, 38);
  return (
    <AbsoluteFill>
      <CineStage cam={cam} glb="models/redchief.glb" visible={(n) => n.startsWith("L2_Dorset") || n.startsWith("Langit")} focus={bl(-0.2, 7.8, 0, ox)} preset="malam" look={{ ...MALAM, exposure: 0.55 }}
        pts={[{ p: bl(-1.4, 8.6, 1.3, ox), i: 2.5 }, { p: bl(-0.2, 6.6, 1.7, ox), i: 2.0 }]}>
        <BeanCard position={sPos} height={1.9} params={sam} {...card} />
        <BeanCard position={dPos} height={1.9} params={dor} {...card} />
        <group position={f < 24 ? hS : f < 38 ? lerp3(hS, hD, k) : hD}><group scale={S}><MoneyEnvelope /></group></group>
      </CineStage>
      <CineGrade preset="malam" />
      <Label t={`4 SERAH AMPLOP · f${f} · ${f < 14 ? "Sam julurkan" : f < 24 ? "Dorset julurkan" : f < 38 ? "amplop pindah" : "Dorset tarik ke dada"}`} />
    </AbsoluteFill>
  );
};

/* 5 · Bill lari menjauh di jalan Summit senja (tampak belakang, benar-benar berpindah 9 m), Sam menyusul */
const LariMenjauh: React.FC = () => {
  const f = useCurrentFrame();
  const ox = 0;
  const cam: Cam = { pos: bl(-8, 0.6, 1.5, ox), look: bl(2, 0.2, 1.1, ox), fov: 46, roll: 2 };
  const card = cineCard(cam, LIGHT_PRESETS.senja);
  const bx = lerp(-4.2, 5.0, ease(f, 0, 60) * 0.3 + (f / SEG) * 0.7);
  const sx = lerp(-6.8, 1.5, f / SEG);
  return (
    <AbsoluteFill>
      <CineStage cam={cam} glb="models/redchief.glb" visible={(n) => n.startsWith("L1_Kota") || n.startsWith("Langit")} focus={bl(0, 0, 0, ox)} preset="senja" look={LUAR} lightmaps={LM("L1")} hemiScale={0.55}>
        <BeanCard position={bl(bx, 0.6, 0, ox)} height={1.9} params={{ ...BILL_LUSUH, ...beanWalk(f * 0.07, 1.6), back: true, hair: BILL.hair, sweat: true }} {...card} />
        <BeanCard position={bl(sx, -0.4, 0, ox)} height={1.9} params={{ ...SAM, ...beanWalk(f * 0.06 + 0.3, 1.3), back: true, hair: SAM.hair }} {...card} />
      </CineStage>
      <CineGrade preset="senja" />
      <Label t={`5 LARI MENJAUH · f${f} · Bill ${(bx + 4.2).toFixed(1)} m`} />
    </AbsoluteFill>
  );
};

export const UjiAksiRedChief: React.FC = () => (
  <AbsoluteFill style={{ background: "black" }}>
    <Sequence from={0} durationInFrames={SEG}><SerahPermen /></Sequence>
    <Sequence from={SEG} durationInFrames={SEG}><KentangPanas /></Sequence>
    <Sequence from={SEG * 2} durationInFrames={SEG}><JadiKuda /></Sequence>
    <Sequence from={SEG * 3} durationInFrames={SEG}><SerahAmplop /></Sequence>
    <Sequence from={SEG * 4} durationInFrames={SEG}><LariMenjauh /></Sequence>
    <Watermark />
  </AbsoluteFill>
);
