/* Kit CC0 (Quaternius Stylized Nature) untuk "Dia Makan Satu Pesawat" — muat sekali, bagikan via context */
import React, { useContext, useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import { useThree } from "@react-three/fiber";
import { loadGlbCached } from "../../engine";
import type { Vec3 } from "../../engine";

/* ---------------- aset kit CC0 (Quaternius Stylized Nature MegaKit) ---------------- */
const KIT_NAMES = ["Fern_1", "Pebble_Round_1", "CommonTree_1", "CommonTree_2", "CommonTree_3", "CommonTree_4", "Bush_Common", "Bush_Common_Flowers", "Grass_Common_Short", "Grass_Common_Tall", "Grass_Wispy_Tall", "Clover_1", "Rock_Medium_1", "Rock_Medium_2", "Rock_Medium_3", "Flower_3_Group", "Flower_4_Group", "Plant_1_Big", "Plant_7_Big"];
const KitCtx = React.createContext<Record<string, THREE.Group>>({});

/** Memuat semua aset kit SEKALI (satu delayRender) lalu membagikannya lewat context. */
export const KitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { invalidate, advance } = useThree();
  const [lib, setLib] = useState<Record<string, THREE.Group>>({});
  const [handle] = useState(() => delayRender("kit nature"));
  useEffect(() => {
    Promise.all(KIT_NAMES.map((n) => loadGlbCached(`models/kit/nature/${n}.gltf`).then((g) => [n, g] as const)))
      .then((e) => setLib(Object.fromEntries(e)))
      .catch((err) => { console.error(err); continueRender(handle); });
  }, [handle]);
  useEffect(() => {
    if (!Object.keys(lib).length) return;
    invalidate();
    const id = requestAnimationFrame(() => { invalidate(); advance(performance.now() / 1000, true); requestAnimationFrame(() => { invalidate(); advance(performance.now() / 1000, true); continueRender(handle); }); });
    return () => cancelAnimationFrame(id);
  }, [lib, handle, invalidate, advance]);
  return <KitCtx.Provider value={lib}>{children}</KitCtx.Provider>;
};

export const Kit: React.FC<{ n: string; p: Vec3; s?: number; r?: number; sway?: number; f?: number }> = ({ n, p, s = 1, r = 0, sway = 0, f = 0 }) => {
  const sc = useContext(KitCtx)[n];
  const obj = useMemo(() => {
    if (!sc) return null;
    const c = sc.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      const x = (m.material as THREE.MeshStandardMaterial);
      x.roughness = 1; x.metalness = 0;
    });
    return c;
  }, [sc]);
  if (!obj) return null;
  return <group position={p} rotation={[Math.sin(f / 60 * 1.3 + p[0]) * sway, r, 0]} scale={s}><primitive object={obj} /></group>;
};
