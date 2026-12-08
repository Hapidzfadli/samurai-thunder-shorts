/* ================================================================== */
/* Loader GLB Blender ter-cache untuk Remotion + @react-three/fiber.  */
/* Otomatis memanggil invalidate() + advance() dalam double-rAF       */
/* sebelum continueRender agar frame pertama tidak pernah kosong.     */
/* ================================================================== */
import { useEffect, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";

const glbCache = new Map<string, Promise<THREE.Group>>();

export type GlbLoadOptions = {
  noCastMatch?: (meshName: string) => boolean;
  noReceiveMatch?: (meshName: string) => boolean;
  disableFrustumCull?: boolean;
};

const DEFAULT_NO_CAST = (name: string) =>
  name.includes("Floor") ||
  name.includes("Ceiling") ||
  name.includes("Plafon") ||
  name.includes("Deck") ||
  name.includes("Hill") ||
  name.includes("Water") ||
  name.includes("Meadow") ||
  name.includes("Dirt") ||
  name.includes("Langit");

/** Memuat file GLB dari `public/` sekali saja dan menyimpan hasilnya di cache Promise. */
export function loadGlbCached(publicRelPath: string, opts: GlbLoadOptions = {}): Promise<THREE.Group> {
  const key = publicRelPath;
  let promise = glbCache.get(key);
  if (!promise) {
    const loader = new GLTFLoader();
    const noCast = opts.noCastMatch ?? DEFAULT_NO_CAST;
    const noReceive = opts.noReceiveMatch ?? ((n) => n.includes("Langit"));
    promise = new Promise<THREE.Group>((resolve, reject) => {
      loader.load(
        staticFile(publicRelPath),
        (gltf) => {
          gltf.scene.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh) return;
            m.castShadow = !noCast(m.name);
            m.receiveShadow = !noReceive(m.name);
            if (opts.disableFrustumCull) m.frustumCulled = false;
          });
          resolve(gltf.scene);
        },
        undefined,
        reject,
      );
    });
    glbCache.set(key, promise);
  }
  return promise;
}

/** Hook Remotion-safe untuk memuat GLB dengan delayRender + invalidate/advance. */
export function useGlbScene(publicRelPath: string, opts?: GlbLoadOptions): THREE.Group | null {
  const { invalidate, advance } = useThree();
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [handle] = useState(() => delayRender(`load ${publicRelPath}`));

  useEffect(() => {
    loadGlbCached(publicRelPath, opts)
      .then((g) => setScene(g))
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicRelPath, handle]);

  useEffect(() => {
    if (!scene) return;
    invalidate();
    let dead = false;
    const id = requestAnimationFrame(() => {
      if (dead) return;
      invalidate();
      advance(performance.now() / 1000, true);
      requestAnimationFrame(() => {
        if (dead) return;
        invalidate();
        advance(performance.now() / 1000, true);
        continueRender(handle);
      });
    });
    return () => {
      dead = true;
      cancelAnimationFrame(id);
    };
  }, [scene, handle, invalidate, advance]);

  return scene;
}

/** Mengubah opacity sebuah mesh (atau grup material) secara halus untuk dissolve dinding (nol pop). */
export function applyMeshOpacity(mesh: THREE.Mesh, alpha: number): void {
  const a = Math.max(0, Math.min(1, alpha));
  mesh.visible = a > 0.015;
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    if (!m) continue;
    m.transparent = a < 0.995;
    m.opacity = a;
    m.depthWrite = a > 0.65;
  }
}
