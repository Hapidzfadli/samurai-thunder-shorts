/* Benda kecil berulang dengan satu geometri & satu draw call (InstancedMesh): kaleng, sticky note, cup mi, dst. */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Vec3 } from "./types";

export type Inst = { p: Vec3; r?: Vec3; s?: number | Vec3; c?: string };

export const Berulang: React.FC<{ g: THREE.BufferGeometry; items: Inst[]; color?: string; rough?: number; emissive?: string; ei?: number; cast?: boolean }> = ({ g, items, color = "#ffffff", rough = 0.7, emissive, ei = 0, cast = false }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: rough, emissive: emissive ?? "#000000", emissiveIntensity: ei }), [rough, emissive, ei]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D(), col = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(...it.p); o.rotation.set(...(it.r ?? [0, 0, 0]));
      const s = it.s ?? 1; if (typeof s === "number") o.scale.setScalar(s); else o.scale.set(...s);
      o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(it.c ?? color));
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [items, color]);
  return <instancedMesh ref={ref} args={[g, mat, items.length]} castShadow={cast} receiveShadow />;
};
