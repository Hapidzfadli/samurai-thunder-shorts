/* ================================================================== */
/* KIT 3D (Kenney/Quaternius/Poly Haven) untuk Remotion + R3F.         */
/* - Satu <Kit3DProvider urls={[...]}> memuat semua aset sekali         */
/*   (satu delayRender) beserta animasinya.                            */
/* - <KitProp> : model statis (clone ringan, material dibagi).         */
/* - <KitActor>: karakter ber-rig; animasi DIATUR per frame            */
/*   (deterministik: waktu klip = fungsi frame, bukan jam dinding),    */
/*   bisa blend 2 klip (crossfade) dan klip dari file animasi lain.    */
/* ================================================================== */
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import type { Vec3 } from "./types";

export type KitAsset = { scene: THREE.Group; clips: THREE.AnimationClip[] };
const cache = new Map<string, Promise<KitAsset>>();

/** path relatif terhadap public/, mis. "models/kit/kenney/mini-characters/character-male-a.glb" */
export function loadKitAsset(path: string): Promise<KitAsset> {
  let p = cache.get(path);
  if (!p) {
    p = new Promise<KitAsset>((resolve, reject) => {
      new GLTFLoader().load(
        staticFile(path),
        (g) => {
          g.scene.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh) return;
            m.castShadow = true;
            m.receiveShadow = true;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mt) => {
              const s = mt as THREE.MeshStandardMaterial;
              if (s.map) { s.map.colorSpace = THREE.SRGBColorSpace; s.map.anisotropy = 4; }
            });
          });
          resolve({ scene: g.scene, clips: g.animations });
        },
        undefined,
        reject,
      );
    });
    cache.set(path, p);
  }
  return p;
}

/** singkatan: "kenney/mini-characters/character-male-a" → path lengkap (.glb default) */
export const kitPath = (k: string) => (k.startsWith("models/") ? k : `models/kit/${k}${/\.(glb|gltf)$/.test(k) ? "" : ".glb"}`);

const Ctx = createContext<Map<string, KitAsset> | null>(null);

/** Pratmuat semua aset kit sekali (satu delayRender) lalu render anak-anak. */
export const Kit3DProvider: React.FC<{ urls: string[]; children: React.ReactNode }> = ({ urls, children }) => {
  const { invalidate, advance } = useThree();
  const key = urls.join("|");
  const [handle] = useState(() => delayRender(`kit3d ${urls.length} aset`, { timeoutInMilliseconds: 120000 }));
  const [map, setMap] = useState<Map<string, KitAsset> | null>(null);
  useEffect(() => {
    let dead = false;
    Promise.all(urls.map((u) => loadKitAsset(kitPath(u)).then((a) => [u, a] as const)))
      .then((list) => { if (!dead) setMap(new Map(list)); })
      .catch((e) => { console.error("kit3d gagal", e); continueRender(handle); });
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (!map) return;
    invalidate();
    requestAnimationFrame(() => requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }));
  }, [map, handle, invalidate, advance]);
  if (!map) return null;
  return <Ctx.Provider value={map}>{children}</Ctx.Provider>;
};

export const useKit = (name: string): KitAsset => {
  const m = useContext(Ctx);
  const a = m?.get(name);
  if (!a) throw new Error(`Aset kit belum dipratmuat: ${name} (tambahkan ke Kit3DProvider urls)`);
  return a;
};

type Xf = { p?: Vec3; r?: Vec3; s?: number | Vec3 };
const scl = (s: number | Vec3 = 1): Vec3 => (typeof s === "number" ? [s, s, s] : s);

/** Model statis. `tint` mengganti warna dasar semua material (opsional). */
export const KitProp: React.FC<Xf & { name: string; tint?: string; noShadow?: boolean }> = ({ name, p = [0, 0, 0], r = [0, 0, 0], s = 1, tint, noShadow }) => {
  const a = useKit(name);
  const obj = useMemo(() => {
    const o = a.scene.clone(true);
    if (tint || noShadow) o.traverse((x) => {
      const m = x as THREE.Mesh;
      if (!m.isMesh) return;
      if (noShadow) m.castShadow = false;
      if (tint) { const mt = (m.material as THREE.MeshStandardMaterial).clone(); mt.color = new THREE.Color(tint); m.material = mt; }
    });
    return o;
  }, [a, tint, noShadow]);
  return <primitive object={obj} position={p} rotation={r} scale={scl(s)} />;
};

export type ClipRef = { clip: string; t: number; from?: string; loop?: boolean };
/**
 * Karakter ber-rig. `play` = klip utama (waktu t detik), `mix` = klip kedua + bobot (crossfade).
 * Klip dicari di aset model sendiri, atau di aset `from` (file animasi terpisah).
 * Hasil deterministik: waktu klip diatur langsung lalu mixer.update(0).
 */
export const KitActor: React.FC<Xf & { name: string; play: ClipRef; mix?: ClipRef & { w: number }; skin?: string; onBones?: (root: THREE.Object3D) => void }> = ({
  name, p = [0, 0, 0], r = [0, 0, 0], s = 1, play, mix, skin, onBones,
}) => {
  const a = useKit(name);
  const m = useContext(Ctx)!;
  const { obj, mixer } = useMemo(() => {
    const o = skClone(a.scene) as THREE.Object3D;
    o.traverse((x) => { const mm = x as THREE.Mesh; if (mm.isMesh) mm.frustumCulled = false; });
    return { obj: o, mixer: new THREE.AnimationMixer(o) };
  }, [a]);
  useMemo(() => {
    if (!skin) return;
    const tex = new THREE.TextureLoader().load(staticFile(kitPath(skin).replace(/\.glb$/, "")));
    tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace;
    obj.traverse((x) => { const mm = x as THREE.Mesh; if (mm.isMesh) { const mt = (mm.material as THREE.MeshStandardMaterial).clone(); mt.map = tex; mm.material = mt; } });
  }, [obj, skin]);
  const findClip = (c: ClipRef) => (c.from ? m.get(c.from)?.clips : a.clips)?.find((k) => k.name === c.clip);
  useLayoutEffect(() => {
    mixer.stopAllAction();
    const set = (c: ClipRef, w: number) => {
      const clip = findClip(c);
      if (!clip) { console.warn("klip tidak ada", c.clip); return; }
      const act = mixer.clipAction(clip);
      act.enabled = true; act.setEffectiveWeight(w); act.play();
      const d = clip.duration || 1;
      act.time = c.loop === false ? Math.min(c.t, d - 1e-3) : ((c.t % d) + d) % d;
    };
    set(play, mix ? 1 - mix.w : 1);
    if (mix && mix.w > 0) set(mix, mix.w);
    mixer.update(0);
    onBones?.(obj);
  });
  return <primitive object={obj} position={p} rotation={r} scale={scl(s)} />;
};

/** helper: klip ber-crossfade dari jadwal [[frameMulai, klip], ...] pada fps tertentu */
export const clipAt = (sched: [number, string, boolean?][], f: number, fps = 60, blendF = 12): { play: ClipRef; mix?: ClipRef & { w: number } } => {
  let i = 0;
  for (let k = 0; k < sched.length; k++) if (f >= sched[k][0]) i = k;
  const [f0, c, loop] = sched[i];
  const cur: ClipRef = { clip: c, t: (f - f0) / fps, loop: loop !== false };
  if (i > 0 && f - f0 < blendF) {
    const [pf0, pc, ploop] = sched[i - 1];
    const w = (f - f0) / blendF, ws = w * w * (3 - 2 * w);
    return { play: { clip: pc, t: (f - pf0) / fps, loop: ploop !== false }, mix: { ...cur, w: ws } };
  }
  return { play: cur };
};
