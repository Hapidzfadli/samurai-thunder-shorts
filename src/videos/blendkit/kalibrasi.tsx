/* Lembar kalibrasi aset Blendkit standar: model berderet (3/4 view) + manusia 1,75 m sebagai pembanding skala; tekstur & langit 2D. */
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig } from "../../camera";
import { Box, Kit3DProvider, KitProp, OutlineCtx, ToonRes, Tex, label } from "../../engine";
import { RetroCard, CARD } from "../../characters";
import { DIMAS_POLOS } from "../hacker-gagal/cast";
import katalog from "../../../public/models/kit/blendkit/KATALOG.json";

type Item = { judul: string; kategori: string; dim?: number[]; tris?: number; maps?: Record<string, string>; px?: number[] | number };
const KAT = katalog as Record<string, Item>;
export const namaDi = (kat: string) => Object.keys(KAT).filter((k) => KAT[k].kategori === kat && k.startsWith(kat + "/") && KAT[k].dim);
const CARD_PBR = { ...CARD, faceCam: true, tint: "#fffdf8", shade: "#b8b4cc", rim: "#ffe4a8", lightSide: 1 };

export const KalibrasiBlendkitModel: React.FC<{ kat?: string }> = ({ kat = "mobil" }) => {
  const names = namaDi(kat);
  const gap = 1.6;
  const widths = names.map((n) => Math.max(KAT[n].dim![0], KAT[n].dim![2]) + gap);
  const total = widths.reduce((a, b) => a + b, 0) + 2.5;
  const maxH = Math.max(2, ...names.map((n) => KAT[n].dim![1]));
  let x = -total / 2 + 3;
  const pos = widths.map((w) => { const c = x + w / 2; x += w; return c; });
  const dist = Math.max(6, total * 1.05, maxH * 3.2);
  return (
    <AbsoluteFill style={{ background: "#8fa0b0" }}>
      <ThreeCanvas width={2200} height={1100} camera={{ fov: 30, near: 0.1, far: 600, position: [0, maxH * 0.55 + 2, dist] }}>
        <OutlineCtx.Provider value={false}>
          <Kit3DProvider urls={names.map((n) => "blendkit/" + n)}>
            <Rig cam={{ pos: [0, maxH * 0.5 + 2, dist], look: [0, maxH * 0.42, 0], fov: 30, roll: 0 }} />
            <color attach="background" args={["#8fa0b0"]} />
            <ToonRes />
            <hemisphereLight args={["#ffffff", "#8a8a9a", 1.6]} />
            <directionalLight position={[-8, 14, 16]} intensity={2.4} />
            <Box s={[total + 8, 0.1, 9]} c="#5a6070" p={[0, -0.05, 0]} o={false} />
            <RetroCard p={DIMAS_POLOS} position={[-total / 2 + 1, 0, 2.2]} height={1.75} card={CARD_PBR} />
            {names.map((n, i) => (
              <group key={n} position={[pos[i], 0, 0]} rotation={[0, kat === "karakter" ? 0 : -0.55, 0]}>
                <KitProp name={"blendkit/" + n} s={1} />
              </group>
            ))}
            {names.map((n, i) => (
              <Tex key={`l${n}`} w={Math.min(widths[i] - 0.2, 6)} h={0.55} k={`lb-${n}`} px={512} o={false} basic p={[pos[i], 0.35, 3.2]} draw={label(KAT[n].judul.slice(0, 26) + `  ${KAT[n].dim!.join("×")} m`, "#1a1d26", "#ffffff", "700 30px sans-serif", "#1a1d26")} />
            ))}
          </Kit3DProvider>
        </OutlineCtx.Provider>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** tekstur PBR (albedo + normal + roughness) & langit: lembar 2D */
export const KalibrasiBlendkitTekstur: React.FC = () => {
  const tek = Object.keys(KAT).filter((k) => k.startsWith("tekstur/"));
  const lang = Object.keys(KAT).filter((k) => k.startsWith("langit/"));
  const base = (p: string) => staticFile(`models/kit/blendkit/${p}`);
  const t: React.CSSProperties = { color: "#fff", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 22 };
  return (
    <AbsoluteFill style={{ background: "#14171f", padding: 24, ...t }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {tek.map((k) => (
          <div key={k} style={{ width: 400 }}>
            <div style={{ display: "flex", gap: 6 }}>
              {["albedo", "normal", "rough"].map((m) => <img key={m} src={base(`${k}/${m}.jpg`)} style={{ width: 130, height: 130, objectFit: "cover", borderRadius: 6 }} />)}
            </div>
            <div style={{ width: 400, height: 80, margin: "6px 0", backgroundImage: `url(${base(`${k}/albedo.jpg`)})`, backgroundSize: "100px 100px", borderRadius: 6 }} />
            <div>{KAT[k].judul}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 18 }}>
        {lang.map((k) => (
          <div key={k}><img src={base(`${k}.jpg`)} style={{ width: 640, height: 320, objectFit: "cover", borderRadius: 8 }} /><div>{KAT[k].judul}</div></div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
