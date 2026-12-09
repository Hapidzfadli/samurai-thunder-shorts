/* ================================================================== */
/* Loader GLB/glTF Ter-Cache + KitProvider + InstancedKit + Animasi   */
/* Deterministik 60 fps untuk Remotion + @react-three/fiber.          */
/* Dilengkapi DRACOLoader (WASM) + MeshoptDecoder, serta otomatis     */
/* memanggil invalidate() + advance() dalam double-rAF sebelum        */
/* continueRender agar frame pertama tidak pernah kosong.             */
/* ================================================================== */
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import type { Vec3 } from "./types";

export type LoadedGlb = {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
};

const gltfCache = new Map<string, Promise<LoadedGlb>>();
const gltfResolved = new Map<string, LoadedGlb>();

let _sharedLoader: GLTFLoader | null = null;
function getGltfLoader(): GLTFLoader {
  if (_sharedLoader) return _sharedLoader;
  const loader = new GLTFLoader();
  try {
    const draco = new DRACOLoader();
    const dracoBase = staticFile("draco");
    draco.setDecoderPath(dracoBase.endsWith("/") ? dracoBase : `${dracoBase}/`);
    draco.setDecoderConfig({ type: "wasm" });
    loader.setDRACOLoader(draco);
  } catch (err) {
    console.warn("DRACOLoader setup skipped:", err);
  }
  try {
    loader.setMeshoptDecoder(MeshoptDecoder);
  } catch (err) {
    console.warn("MeshoptDecoder setup skipped:", err);
  }
  _sharedLoader = loader;
  return loader;
}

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

function configureMeshFlags(root: THREE.Object3D, opts: GlbLoadOptions): void {
  const noCast = opts.noCastMatch ?? DEFAULT_NO_CAST;
  const noReceive = opts.noReceiveMatch ?? ((n) => n.includes("Langit"));
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = !noCast(m.name);
    m.receiveShadow = !noReceive(m.name);
    if (opts.disableFrustumCull) m.frustumCulled = false;
  });
}

/** Memuat file GLB/glTF (Draco + Meshopt) beserta animasinya sekali saja dan menyimpannya di cache Promise. */
export function loadGltfCached(publicRelPath: string, opts: GlbLoadOptions = {}): Promise<LoadedGlb> {
  const key = publicRelPath;
  let promise = gltfCache.get(key);
  if (!promise) {
    promise = (async () => {
      try {
        await MeshoptDecoder.ready;
      } catch {
        // MeshoptDecoder optional jika aset tidak memakai meshopt
      }
      const loader = getGltfLoader();
      return await new Promise<LoadedGlb>((resolve, reject) => {
        loader.load(
          staticFile(publicRelPath),
          (gltf) => {
            configureMeshFlags(gltf.scene, opts);
            const loaded: LoadedGlb = {
              scene: gltf.scene,
              animations: gltf.animations ?? [],
            };
            gltfResolved.set(key, loaded);
            resolve(loaded);
          },
          undefined,
          reject,
        );
      });
    })();
    gltfCache.set(key, promise);
  }
  return promise;
}

/** Memuat scene GLB dari `public/` sekali saja dan menyimpan hasilnya di cache Promise (kompatibel penuh dengan API lama). */
export function loadGlbCached(publicRelPath: string, opts: GlbLoadOptions = {}): Promise<THREE.Group> {
  return loadGltfCached(publicRelPath, opts).then((g) => g.scene);
}

/** Hook internal untuk membebaskan delayRender setelah double-rAF invalidate + advance. */
function useRemotionFlush(ready: boolean, label: string): void {
  const { invalidate, advance } = useThree();
  const [handle] = useState(() => (ready ? null : delayRender(label)));
  const releasedRef = useRef(ready);

  useEffect(() => {
    if (!ready || releasedRef.current || handle === null) return;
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
        if (!releasedRef.current) {
          releasedRef.current = true;
          continueRender(handle);
        }
      });
    });
    return () => {
      dead = true;
      cancelAnimationFrame(id);
    };
  }, [ready, handle, invalidate, advance]);

  useEffect(() => {
    return () => {
      if (!releasedRef.current && handle !== null) {
        releasedRef.current = true;
        continueRender(handle);
      }
    };
  }, [handle]);
}

/** Hook Remotion-safe untuk memuat GLB dengan delayRender + invalidate/advance. */
export function useGlbScene(publicRelPath: string, opts?: GlbLoadOptions): THREE.Group | null {
  const cached = gltfResolved.get(publicRelPath)?.scene ?? null;
  const [scene, setScene] = useState<THREE.Group | null>(cached);
  const { invalidate, advance } = useThree();
  const [handle] = useState(() => (cached ? null : delayRender(`load ${publicRelPath}`)));
  const releasedRef = useRef(Boolean(cached));

  useEffect(() => {
    if (gltfResolved.has(publicRelPath)) {
      setScene(gltfResolved.get(publicRelPath)!.scene);
      return;
    }
    let alive = true;
    loadGlbCached(publicRelPath, opts)
      .then((g) => {
        if (alive) setScene(g);
      })
      .catch((e) => {
        console.error(e);
        if (handle !== null && !releasedRef.current) {
          releasedRef.current = true;
          continueRender(handle);
        }
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicRelPath]);

  useEffect(() => {
    if (!scene || handle === null || releasedRef.current) return;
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
        if (!releasedRef.current) {
          releasedRef.current = true;
          continueRender(handle);
        }
      });
    });
    return () => {
      dead = true;
      cancelAnimationFrame(id);
    };
  }, [scene, handle, invalidate, advance]);

  useEffect(() => {
    return () => {
      if (!releasedRef.current && handle !== null) {
        releasedRef.current = true;
        continueRender(handle);
      }
    };
  }, [handle]);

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

/* ================================================================== */
/* Shared KitProvider + KitCtx + KitAsset                             */
/* ================================================================== */
export const KitCtx = createContext<Record<string, LoadedGlb>>({});

function normalizeAssetMap(assets: Record<string, string> | string[]): [string, string][] {
  if (Array.isArray(assets)) {
    return assets.map((p) => {
      const base = p.split("/").pop() ?? p;
      const key = base.replace(/\.(glb|gltf)$/i, "");
      return [key, p];
    });
  }
  return Object.entries(assets);
}

/** Memuat seluruh daftar aset kit GLB/glTF SEKALI (satu delayRender) lalu membagikannya lewat KitCtx. */
export const KitProvider: React.FC<{
  assets: Record<string, string> | string[];
  opts?: GlbLoadOptions;
  children: React.ReactNode;
}> = ({ assets, opts, children }) => {
  const parentLib = useContext(KitCtx);
  const entries = useMemo(() => normalizeAssetMap(assets), [assets]);
  const keySig = useMemo(() => entries.map(([k, v]) => `${k}=${v}`).join("|"), [entries]);

  const initialSync = useMemo(() => {
    const out: Record<string, LoadedGlb> = {};
    for (const [k, p] of entries) {
      const hit = gltfResolved.get(p);
      if (!hit) return null;
      out[k] = hit;
    }
    return out;
  }, [entries]);

  const [lib, setLib] = useState<Record<string, LoadedGlb> | null>(initialSync);
  const ready = entries.length === 0 || lib !== null;
  useRemotionFlush(ready, `kit-provider:${entries.length}`);

  useEffect(() => {
    if (entries.length === 0) {
      setLib({});
      return;
    }
    if (initialSync) {
      setLib(initialSync);
      return;
    }
    let alive = true;
    Promise.all(entries.map(([k, p]) => loadGltfCached(p, opts).then((g) => [k, g] as const)))
      .then((loaded) => {
        if (alive) setLib(Object.fromEntries(loaded));
      })
      .catch((err) => {
        console.error("KitProvider load error:", err);
        if (alive) setLib({});
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keySig]);

  const merged = useMemo(() => ({ ...parentLib, ...(lib ?? {}) }), [parentLib, lib]);
  return <KitCtx.Provider value={merged}>{children}</KitCtx.Provider>;
};

export const useKit = () => useContext(KitCtx);
export const useKitItem = (name: string): LoadedGlb | undefined => useContext(KitCtx)[name];

const toScaleTuple = (s: number | Vec3 | undefined): Vec3 =>
  typeof s === "number" ? [s, s, s] : s ?? [1, 1, 1];

/** Menempatkan satu instance aset dari KitProvider (aman untuk mesh statis maupun berskeleton). */
export const KitAsset: React.FC<{
  name: string;
  position?: Vec3;
  rotation?: Vec3;
  scale?: number | Vec3;
  toonRough?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}> = ({ name, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, toonRough = false, castShadow = true, receiveShadow = true }) => {
  const item = useKitItem(name);
  const cloned = useMemo(() => {
    if (!item) return null;
    const c = SkeletonUtils.clone(item.scene);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      if (toonRough) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          if (std && "roughness" in std) {
            std.roughness = 1;
            std.metalness = 0;
          }
        });
      }
    });
    return c;
  }, [item, castShadow, receiveShadow, toonRough]);

  if (!cloned) return null;
  return (
    <group position={position} rotation={rotation} scale={toScaleTuple(scale)}>
      <primitive object={cloned} />
    </group>
  );
};

/* ================================================================== */
/* InstancedKit: Instancing Massal Multi-Mesh dari Aset GLB           */
/* ================================================================== */
export type KitInstance = {
  position: Vec3;
  rotation?: Vec3;
  scale?: number | Vec3;
  color?: string;
  seed?: number;
};

type SubMeshPart = {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  localMatrix: THREE.Matrix4;
};

/** Merender puluhan/ratusan instance model GLB dari KitProvider (atau `source`) dengan InstancedMesh. */
export const InstancedKit: React.FC<{
  name?: string;
  source?: THREE.Group | null;
  instances: KitInstance[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  frustumCulled?: boolean;
  toonRough?: boolean;
  frame?: number;
  fps?: number;
  sway?: number;
}> = ({
  name,
  source,
  instances,
  castShadow = true,
  receiveShadow = true,
  frustumCulled = false,
  toonRough = false,
  frame = 0,
  fps = 60,
  sway = 0,
}) => {
  const ctxItem = useContext(KitCtx)[name ?? ""];
  const rootScene = source ?? ctxItem?.scene ?? null;

  const parts = useMemo<SubMeshPart[]>(() => {
    if (!rootScene) return [];
    rootScene.updateWorldMatrix(true, true);
    const invRoot = new THREE.Matrix4().copy(rootScene.matrixWorld).invert();
    const list: SubMeshPart[] = [];
    rootScene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const localMatrix = new THREE.Matrix4().multiplyMatrices(invRoot, m.matrixWorld);
      let mat: THREE.Material | THREE.Material[] = m.material;
      if (toonRough) {
        const cloneMat = (src: THREE.Material) => {
          const c = src.clone();
          const std = c as THREE.MeshStandardMaterial;
          if ("roughness" in std) {
            std.roughness = 1;
            std.metalness = 0;
          }
          return c;
        };
        mat = Array.isArray(m.material) ? m.material.map(cloneMat) : cloneMat(m.material);
      }
      list.push({ geometry: m.geometry, material: mat, localMatrix });
    });
    return list;
  }, [rootScene, toonRough]);

  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const hasColors = useMemo(() => instances.some((it) => Boolean(it.color)), [instances]);

  useLayoutEffect(() => {
    if (parts.length === 0 || instances.length === 0) return;
    const dummy = new THREE.Object3D();
    const finalM = new THREE.Matrix4();
    const col = new THREE.Color();
    const t = frame / Math.max(1, fps);

    parts.forEach((part, pIdx) => {
      const im = meshRefs.current[pIdx];
      if (!im) return;
      for (let i = 0; i < instances.length; i++) {
        const it = instances[i];
        const rx = it.rotation?.[0] ?? 0;
        const ry = it.rotation?.[1] ?? 0;
        const rz = it.rotation?.[2] ?? 0;
        const sw = sway > 0 ? Math.sin(t * 1.35 + it.position[0] * 0.4 + (it.seed ?? i) * 0.7) * sway : 0;
        dummy.position.set(it.position[0], it.position[1], it.position[2]);
        dummy.rotation.set(rx + sw, ry, rz + sw * 0.5);
        const sc = toScaleTuple(it.scale);
        dummy.scale.set(sc[0], sc[1], sc[2]);
        dummy.updateMatrix();
        finalM.multiplyMatrices(dummy.matrix, part.localMatrix);
        im.setMatrixAt(i, finalM);
        if (hasColors) {
          im.setColorAt(i, col.set(it.color ?? "#ffffff"));
        }
      }
      im.instanceMatrix.needsUpdate = true;
      if (hasColors && im.instanceColor) {
        im.instanceColor.needsUpdate = true;
      }
    });
  }, [parts, instances, frame, fps, sway, hasColors]);

  if (parts.length === 0 || instances.length === 0) return null;
  return (
    <group>
      {parts.map((part, pIdx) => (
        <instancedMesh
          key={pIdx}
          ref={(el) => {
            meshRefs.current[pIdx] = el;
          }}
          args={[part.geometry, part.material, instances.length]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
          frustumCulled={frustumCulled}
        />
      ))}
    </group>
  );
};

/* ================================================================== */
/* Pemutar Animasi glTF Deterministik (60 fps, Remotion-Safe)         */
/* ================================================================== */
function resolveClip(clips: THREE.AnimationClip[], ref?: string | number): THREE.AnimationClip | null {
  if (!clips.length) return null;
  if (typeof ref === "number") return clips[Math.max(0, Math.min(clips.length - 1, ref))] ?? clips[0];
  if (typeof ref === "string" && ref.length > 0) {
    const exact = clips.find((c) => c.name === ref);
    if (exact) return exact;
    const low = ref.toLowerCase();
    const partial = clips.find((c) => c.name.toLowerCase().includes(low));
    if (partial) return partial;
  }
  return clips[0];
}

export type UseGlbAnimationOpts = {
  path?: string;
  kitName?: string;
  clip?: string | number;
  frame: number;
  fps?: number;
  startFrame?: number;
  speed?: number;
  loop?: boolean;
  timeOffset?: number;
  prevClip?: string | number;
  blendProgress?: number; // 0 = prevClip penuh, 1 = clip utama penuh
  opts?: GlbLoadOptions;
};

/** Hook deterministik 60 fps untuk menggerakkan model GLB beranimasi (AnimationMixer.setTime sinkron frame). */
export function useGlbAnimation({
  path,
  kitName,
  clip,
  frame,
  fps = 60,
  startFrame = 0,
  speed = 1,
  loop = true,
  timeOffset = 0,
  prevClip,
  blendProgress = 1,
  opts,
}: UseGlbAnimationOpts): { scene: THREE.Object3D | null; clips: string[] } {
  const ctxLib = useContext(KitCtx);
  const fromKit = kitName ? ctxLib[kitName] : undefined;
  const cachedDirect = path ? gltfResolved.get(path) : undefined;
  const [directLoaded, setDirectLoaded] = useState<LoadedGlb | undefined>(cachedDirect);
  const loaded = fromKit ?? directLoaded;

  const needsWait = Boolean(path && !fromKit && !loaded);
  useRemotionFlush(!needsWait, `anim-glb:${path ?? kitName ?? "none"}`);

  useEffect(() => {
    if (!path || fromKit) return;
    if (gltfResolved.has(path)) {
      setDirectLoaded(gltfResolved.get(path));
      return;
    }
    let alive = true;
    loadGltfCached(path, opts)
      .then((g) => {
        if (alive) setDirectLoaded(g);
      })
      .catch(console.error);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, Boolean(fromKit)]);

  const rig = useMemo(() => {
    if (!loaded) return null;
    const cloned = SkeletonUtils.clone(loaded.scene);
    cloned.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.frustumCulled = false;
      m.castShadow = true;
      m.receiveShadow = true;
    });
    const mixer = new THREE.AnimationMixer(cloned);
    return { cloned, mixer, clips: loaded.animations };
  }, [loaded]);

  useEffect(() => {
    return () => {
      rig?.mixer.stopAllAction();
    };
  }, [rig]);

  useLayoutEffect(() => {
    if (!rig || rig.clips.length === 0) return;
    const { cloned, mixer, clips } = rig;
    const mainClip = resolveClip(clips, clip);
    if (!mainClip) return;

    mixer.stopAllAction();
    const w = Math.max(0, Math.min(1, blendProgress));
    const secElapsed = Math.max(0, (frame - startFrame) / Math.max(1, fps)) * speed + timeOffset;

    const mainAction = mixer.clipAction(mainClip);
    mainAction.reset();
    mainAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    mainAction.clampWhenFinished = !loop;
    mainAction.setEffectiveTimeScale(1);
    mainAction.setEffectiveWeight(prevClip && w < 0.999 ? w : 1);
    mainAction.play();

    if (prevClip && w < 0.999) {
      const pClip = resolveClip(clips, prevClip);
      if (pClip && pClip !== mainClip) {
        const prevAction = mixer.clipAction(pClip);
        prevAction.reset();
        prevAction.setLoop(THREE.LoopRepeat, Infinity);
        prevAction.setEffectiveTimeScale(1);
        prevAction.setEffectiveWeight(1 - w);
        prevAction.play();
      }
    }

    const dur = Math.max(1e-4, mainClip.duration);
    const seekSec = loop ? secElapsed : Math.min(secElapsed, Math.max(0, dur - 1e-4));
    mixer.setTime(seekSec);
    cloned.updateMatrixWorld(true);
  }, [rig, clip, prevClip, blendProgress, frame, fps, startFrame, speed, loop, timeOffset]);

  const clipNames = useMemo(() => loaded?.animations.map((a) => a.name) ?? [], [loaded]);
  return { scene: rig?.cloned ?? null, clips: clipNames };
}

export type AnimatedGlbProps = UseGlbAnimationOpts & {
  position?: Vec3;
  rotation?: Vec3;
  scale?: number | Vec3;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

/** Komponen deklaratif untuk merender karakter/hewan GLB beranimasi deterministik pada 60 fps. */
export const AnimatedGlb: React.FC<AnimatedGlbProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  castShadow = true,
  receiveShadow = true,
  ...animOpts
}) => {
  const { scene } = useGlbAnimation(animOpts);
  useLayoutEffect(() => {
    if (!scene) return;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
    });
  }, [scene, castShadow, receiveShadow]);

  if (!scene) return null;
  return (
    <group position={position} rotation={rotation} scale={toScaleTuple(scale)}>
      <primitive object={scene} />
    </group>
  );
};
