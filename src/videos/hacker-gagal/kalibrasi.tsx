/* Alat kalibrasi skala kit CC0: tiap aset skala 1, sejajar, dibandingkan dengan Dimas (tinggi 2,2). */
import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { Box, Kit3DProvider, KitProp, OutlineCtx, ToonRes } from "../../engine";
import { RetroCard, CARD } from "../../characters";
import { DIMAS_POLOS } from "./cast";

const F = "kenney/furniture-kit/", FO = "kenney/food-kit/", SU = "kenney/city-kit-suburban/", RD = "kenney/city-kit-roads/", NA = "kenney/nature-kit/", CA = "kenney/car-kit/", RU = "kenney/retro-urban-kit/", MS = "kenney/mini-shop/";
const ROWS: string[][] = [
  [F + "desk", F + "computerScreen", F + "computerKeyboard", F + "chairDesk", F + "bookcaseOpen", F + "trashcan", F + "laptop", F + "loungeSofa", F + "table", F + "lampSquareFloor", F + "wall"],
  [FO + "soda-can", FO + "soda-can-crushed", FO + "pizza-box", FO + "cup-coffee", MS + "shelf-boxes", MS + "display-cans", RU + "detail-cables-type-a", RU + "detail-dumpster-closed", RU + "pallet", F + "pottedPlant", F + "kitchenFridge"],
  [SU + "building-type-a", SU + "building-type-h", SU + "fence", SU + "planter", SU + "tree-large", RD + "electricity-pole", RD + "light-square", CA + "sedan", CA + "van", NA + "pot_large", NA + "plant_bushDetailed"],
];
export const KAL_KIT = ROWS.flat();
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };

export const KalibrasiKit: React.FC = () => (
  <AbsoluteFill style={{ background: "#7a8a9a" }}>
    <ThreeCanvas width={2200} height={1500} camera={{ fov: 30, near: 0.1, far: 400, position: [0, 6, 30] }}>
      <OutlineCtx.Provider value={false}>
        <Kit3DProvider urls={KAL_KIT}>
          <Rig cam={{ pos: [0, 6.2, 30], look: [0, 6.2, 0], fov: 30, roll: 0 }} />
          <color attach="background" args={["#8fa0b0"]} />
          <ToonRes />
          <hemisphereLight args={["#ffffff", "#8a8a9a", 1.5]} />
          <directionalLight position={[-6, 12, 14]} intensity={2.2} />
          <Box s={[40, 0.1, 6]} c="#5a6070" p={[0, -0.05, 0]} o={false} />
          <RetroCard p={DIMAS_POLOS} position={[-17.5, 0, 1.2]} height={2.2} card={CARD_PBR} />
          {ROWS.map((row, r) => row.map((n, i) => <KitProp key={`${r}${i}`} name={n} p={[-14 + i * 2.9, r * 5.6, 0]} s={1} />))}
        </Kit3DProvider>
      </OutlineCtx.Provider>
    </ThreeCanvas>
  </AbsoluteFill>
);
