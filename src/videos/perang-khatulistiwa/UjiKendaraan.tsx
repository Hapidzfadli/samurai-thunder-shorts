import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { GarudaX, JetAegis, Drone, Kapal, Titan } from "./kendaraan";
import { RetroCard } from "../../characters";
import { Rig } from "../../camera";
import { ARGA, RAKA, NARA, HALE, ANAK, PILOT_AEGIS, PASUKAN, KRU } from "./cast";

export const UjiKendaraan: React.FC<{ mode?: number }> = ({ mode = 0 }) => {
  const f = useCurrentFrame();
  const cam = mode === 0 ? { pos: [24, 14, 34] as [number, number, number], look: [0, 4, 0] as [number, number, number], fov: 40 } : { pos: [-2, -1, 26] as [number, number, number], look: [-2, -2.4, 14] as [number, number, number], fov: 40 };
  return (
    <AbsoluteFill style={{ background: "#8fb4d8" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, near: 0.5, far: 5000, position: [26, 16, 40] }}>
        <Rig cam={{ ...cam, roll: 0 }} />
        <hemisphereLight args={["#bcd4f0", "#806040", 1.2]} />
        <directionalLight position={[-20, 30, 10]} intensity={3} color="#ffd8a0" />
        <GarudaX position={[-8, 6, 0]} rotation={[0.1, 0.6, 0.2]} f={f} />
        <JetAegis position={[10, 6, -6]} rotation={[0.1, -0.6, -0.2]} f={f} />
        <Drone position={[0, 14, 4]} rotation={[0.3, 0.4, 0]} f={f} />
        <Kapal position={[0, -8, -60]} rotY={0.8} f={f} tembak={f - 2} />
        <Titan position={[0, 80, -500]} rotation={[0.5, 0.3, 0]} f={f} />
        {[ARGA, RAKA, NARA, HALE, ANAK, PILOT_AEGIS, PASUKAN[0], KRU[0]].map((p, i) => (
          <RetroCard key={i} p={{ ...p, view: "front", expr: "senang" } as never} position={[-8.2 + (i % 4) * 4.2, i < 4 ? -1.2 : -5.4, 14]} height={3.6} card={{ faceCam: true, contactShadow: false }} />
        ))}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
