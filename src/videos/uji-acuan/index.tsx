/* ================================================================== */
/* UJI GAYA ACUAN "Tank Doormat" — klip 10 dtk @30 fps.                */
/* Menguji standar baru (rules/README.md 12 syarat, gaya-sinematik.md): */
/* frame 0 in medias res, kamera terbang + banking + guncangan hanya   */
/* saat benturan, golden hour + IBL langit + AO + kabut, aset gaya     */
/* acuan (.glb dari blender/), tokoh kapsul bergaris tinta + wajah 2D, */
/* cipratan lumpur, gag teks diegetik, subtitle pop 1–3 kata.          */
/* ================================================================== */
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Rig } from "../../camera";
import { CinePost } from "./cinepost";
import { useGlbScene } from "../../engine/glbLoader";
import { getSoftPuffTex } from "../../engine/fx";
import { Watermark } from "../../engine/ui/Watermark";
import type { Vec3 } from "../../engine/types";
import TIMING from "./data/timing.json";
import { FPS, Glb, Kapsul, Cipratan, Mahkota, Gelombang, Debu, blotch, SUN_DIR, skyMat, useSkyEnv, spline, smooth, lerp, rnd, canvasTex, SubtitlePop, buildSubs, makeToDesign, type Soldier, type Timing } from "./kit";
import { AirParit, Awan, Bunga, Genangan, JejakRantai, Kerikil, Pohon, Riak, Rumput, Semak, Tebing, tataAlam, texTanahHD, texTebingHD } from "./alam";


export const UJI_ACUAN_FRAMES: number = TIMING.total;
const toDesign = makeToDesign(TIMING as Timing);
const K = "models/kit/gaya-acuan/";
const SUBS = buildSubs(TIMING as Timing, ["sengaja", "rencananya", "jembatan", "keset"]);
const Subtitle: React.FC = () => <SubtitlePop subs={SUBS} />;
const IMPACT = 28; // hidung tank menghantam lumpur (0,93 dtk)
const REAR_DROP = 37; // ekor tank jatuh
const DECK_Y = -2.2 + 1.55; // tinggi spatbor tank di parit = jalan pasukan

const texTanah = () => canvasTex(1024, 1024, (c) => {
  c.fillStyle = "#c99b5f";
  c.fillRect(0, 0, 1024, 1024);
  blotch(c, 140, ["#b9884e", "#d8ae72", "#a97c46", "#cfa468"], 40, 160, 3);
  blotch(c, 400, ["#9a7344", "#e2bd85"], 3, 9, 11, 0.6); // kerikil lukis
}, [10, 10]);
const texTebing = () => canvasTex(512, 512, (c) => {
  const bands = ["#a8693c", "#b87c4a", "#9c6038", "#c08c58", "#946038", "#ad7446", "#8a5634"];
  let y = 0, i = 0;
  while (y < 512) { const hh = 30 + rnd(i) * 60; c.fillStyle = bands[i % bands.length]; c.fillRect(0, y, 512, hh + 2); y += hh; i++; }
  blotch(c, 120, ["#6e3a1c", "#e0a060"], 2, 7, 5, 0.7);
}, [12, 1]);
const texWelcome = () => canvasTex(1024, 256, (c) => {
  c.clearRect(0, 0, 1024, 256);
  c.font = "900 170px Arial Black, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "rgba(240,236,220,0.92)";
  c.fillText("WELCOME", 512, 136);
  c.globalCompositeOperation = "destination-out"; // cat terkelupas
  for (let i = 0; i < 260; i++) { c.globalAlpha = 0.5; c.fillRect(rnd(i) * 1024, rnd(i * 2.3) * 256, 3 + rnd(i * 5) * 10, 2 + rnd(i * 9) * 5); }
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
});
const texRumput = () => canvasTex(128, 128, (c) => {
  c.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) {
    const x = 20 + rnd(i) * 88, h = 50 + rnd(i * 3) * 70, lean = (rnd(i * 7) - 0.5) * 40;
    c.strokeStyle = ["#8f8a3c", "#a59c4a", "#7a7a34", "#b8a85a"][i % 4];
    c.lineWidth = 3 + rnd(i * 2) * 3;
    c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h); c.stroke();
  }
});



/* ---------------------------------------------------------------- tank A: jatuh ke parit (in medias res) */
const TANK_KEYS = [
  [0, -0.05, -5.6, 13],
  [16, -1.0, -3.0, 21],
  [IMPACT, -2.05, -0.6, 7],
  [REAR_DROP, -2.25, -0.15, -2.5],
  [46, -2.2, 0, 0.6],
  [56, -2.2, 0, 0],
];
const tankPose = (f: number) => { const [y, z, pitch] = spline(TANK_KEYS, f); return { y, z, pitch: (pitch * Math.PI) / 180 }; };

/* ---------------------------------------------------------------- dunia: parit, tanah, latar */
const TRENCH_HALF = 4.4, TRENCH_DEPTH = 2.4;
const Dunia: React.FC<{ f: number }> = ({ f }) => {
  const tanah = useMemo(texTanahHD, []);
  const tebing = useMemo(texTebingHD, []);
  const sky = useMemo(() => skyMat(4.0), []);
  const L = useMemo(() => tataAlam(TRENCH_HALF), []);
  return (
    <group>
      <mesh material={sky} scale={400}><sphereGeometry args={[1, 32, 16]} /></mesh>
      <Awan f={f} />
      {/* tanah dua sisi parit: tekstur lukis 2K + bump */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, s * (TRENCH_HALF + 0.3 + 100)]} receiveShadow>
          <planeGeometry args={[400, 200]} />
          <meshStandardMaterial map={tanah.col} bumpMap={tanah.bump} bumpScale={2.5} roughness={0.93} />
        </mesh>
      ))}
      <JejakRantai x={[-1.33, 1.33]} z0={-40} z1={-TRENCH_HALF - 0.4} />
      <Genangan spots={L.genangan} />
      <Kerikil spots={L.kerikil} />
      {/* tebing parit tak rata, basah di bawah */}
      <Tebing side={-1} half={TRENCH_HALF} depth={TRENCH_DEPTH} tex={tebing} />
      <Tebing side={1} half={TRENCH_HALF} depth={TRENCH_DEPTH} tex={tebing} />
      {/* air parit berlumpur: pantulan nyata + riak bergerak */}
      <AirParit f={f} y={-1.92} width={TRENCH_HALF * 2 + 0.8} sun={SUN_DIR} />
      <Rumput f={f} spots={L.ilalang} ilalang />
      {/* vegetasi: pohon bulat + cemara, semak, rumput, bunga */}
      <Pohon trees={L.trees} />
      <Semak spots={L.semak} />
      <Rumput f={f} spots={L.rumput} />
      <Bunga spots={L.bunga} />
      {[-70, -20, 35, 90].map((x, i) => (
        <mesh key={i} position={[x, -6, -120 - i * 10]} scale={[60, 16 + i * 3, 20]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#8d9a6a" roughness={1} /></mesh>
      ))}
      {[-50, 10, 70].map((x, i) => (
        <mesh key={`n${i}`} position={[x, -7, 130 + i * 8]} scale={[55, 15 + i * 2, 20]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#93a070" roughness={1} /></mesh>
      ))}
      {/* properti gaya acuan di bibir parit */}
      <Glb path={K + "karung_pasir.glb"} position={[-6.5, 0, -TRENCH_HALF - 0.9]} />
      <Glb path={K + "karung_pasir.glb"} position={[-4.6, 0, -TRENCH_HALF - 0.9]} rotation={[0, 0.1, 0]} />
      <Glb path={K + "karung_pasir.glb"} position={[5.2, 0, -TRENCH_HALF - 0.9]} rotation={[0, -0.05, 0]} />
      <Glb path={K + "karung_pasir.glb"} position={[6.2, 0, TRENCH_HALF + 0.9]} rotation={[0, Math.PI, 0]} />
      <Glb path={K + "peti_kayu.glb"} position={[-3.2, 0, -TRENCH_HALF - 2.4]} rotation={[0, 0.3, 0]} />
      <Glb path={K + "peti_kayu.glb"} position={[-3.0, 0.68, -TRENCH_HALF - 2.4]} rotation={[0, 0.1, 0]} />
      <Glb path={K + "kotak_amunisi.glb"} position={[-2.2, 0, -TRENCH_HALF - 1.6]} rotation={[0, -0.5, 0]} />
      <Glb path={K + "drum.glb"} position={[3.4, 0, -TRENCH_HALF - 2.0]} />
      <Glb path={K + "drum.glb"} position={[4.1, 0, -TRENCH_HALF - 2.3]} rotation={[0, 1, 0]} />
      <Glb path={K + "batu.glb"} position={[2.2, 0, TRENCH_HALF + 1.6]} rotation={[0, 2, 0]} />
      <Glb path={K + "batu.glb"} position={[-5.5, 0, TRENCH_HALF + 2.8]} rotation={[0, 0.7, 0]} scale={1.4} />
      <Glb path={K + "peti_kayu.glb"} position={[-2.6, 0, TRENCH_HALF + 2.0]} rotation={[0, -0.4, 0]} />
      {[-9, -7.6, -6.2, -4.8].map((x, i) => <Glb key={i} path={K + "tiang_pagar.glb"} position={[x + 7.5, 0, -14 - i * 0.1]} rotation={[0, 0.05 * i, 0]} />)}
    </group>
  );
};

/* ---------------------------------------------------------------- jadwal kamera (frame, pos xyz, look xyz, fov, roll) */
const CAM: number[][] = [
  // hook: kamera di depan-samping parit, tank menukik ke arah kamera; miring karena kamera berbelok
  [0, 6.5, 1.6, 6.5, 0, -0.2, -4.2, 38, -10],
  [IMPACT, 5.5, 3.2, 8.5, 0, -1.5, 2.5, 38, -4],
  [50, 5.0, 2.4, 7.4, -0.2, -0.6, 0.8, 34, 0],
  // dorong masuk ke komandan di palka (close-up, tanpa miring)
  [95, 0.8, 1.4, 2.6, -0.42, 1.25, -0.05, 26, 0],
  [120, 0.6, 1.45, 2.2, -0.42, 1.25, -0.05, 26, 0],
  // crane naik + orbit: gag WELCOME di dek & pasukan datang
  [165, 6.5, 7.5, 6.0, 0, -0.6, -1.5, 38, 10],
  [205, 4.5, 10.5, -7.5, 0.3, -0.6, -2.6, 38, 6],
  // rendah di depan pasukan yang menyeberang, lalu naik 3/4 untuk punchline (diam ±1 dtk)
  [245, 4.0, 1.0, 2.2, 1.3, -0.3, -2.8, 34, -5],
  [262, 5.0, 4.8, 4.8, 0.7, -0.5, -1.2, 40, 0],
  [300, 4.7, 4.6, 4.4, 0.7, -0.4, -1.2, 39, 0],
];
const camAt = (f: number) => {
  const [px, py, pz, lx, ly, lz, fov, roll] = spline(CAM, f);
  return { pos: [px, py, pz] as Vec3, look: [lx, ly, lz] as Vec3, fov, roll };
};
/** guncangan hanya saat benturan: ±3–5% tinggi frame, meluruh 0,2–0,4 dtk */
const shakeAt = (f: number): Vec3 => {
  let x = 0, y = 0;
  for (const [t0, amp] of [[IMPACT, 0.16], [REAR_DROP, 0.08]] as const) {
    const d = f - t0;
    if (d < 0 || d > 12) continue;
    const e = amp * Math.exp(-d / 3.2);
    x += Math.sin(d * 2.7) * e;
    y += Math.cos(d * 3.4) * e;
  }
  return [x, y, 0];
};

/* ---------------------------------------------------------------- pasukan menyeberang */
const SQUAD: Soldier[] = [
  { body: "#6f7b4a", hat: "helm", expr: "senang" },
  { body: "#7b7550", hat: "beret", expr: "datar" },
  { body: "#66744a", hat: "helm", expr: "senang" },
  { body: "#7a8250", hat: "beret", expr: "datar" },
];
const squadPos = (f: number, i: number) => {
  const t = (f - 150 - i * 24) / FPS;
  const z = -7.8 + Math.max(0, t) * 1.7;
  // papan titian dari bibir parit turun ke spatbor tank, naik lagi di seberang
  const y = Math.abs(z) > 4.6 ? 0 : Math.abs(z) < 3.4 ? DECK_Y : lerp(DECK_Y, 0, (Math.abs(z) - 3.4) / 1.2);
  return { pos: [1.33 + Math.sin(i * 2) * 0.05, y, z] as Vec3, walk: t > 0 ? t * 9.2 + i : -1, bob: t > 0 ? Math.abs(Math.sin(t * 9.2 + i)) * 0.03 : 0 };
};

/* ---------------------------------------------------------------- adegan 3D */
const Adegan: React.FC<{ f: number }> = ({ f }) => {
  const env = useSkyEnv();
  const cam = camAt(f);
  const tp = tankPose(f);
  const welcome = useMemo(texWelcome, []);
  const blink = Math.floor(f) % 97 > 92;
  const fv = useCurrentFrame();
  const talk = (TIMING.words as { from: number; to: number }[]).some((w, i) => i >= 7 && i <= 10 && fv >= w.from && fv < w.to) ? Math.abs(Math.sin(fv * 1.3)) * 0.9 : 0;
  // grading per babak: netral dingin di hook -> keemasan saat reveal
  const warm = smooth((f - 40) / 110);
  const nose: Vec3 = [0, -1.9, 3.3];
  const rear: Vec3 = [0, -1.9, -3.7];
  return (
    <>
      <Rig cam={cam} shake={shakeAt(f)} />
      <fogExp2 attach="fog" args={["#f0c999", 0.0072]} />
      <hemisphereLight args={["#9cc4e8", "#a8844f", 0.9]} />
      <directionalLight
        position={[SUN_DIR[0] * 40, SUN_DIR[1] * 40, SUN_DIR[2] * 40]}
        intensity={4.0}
        color="#ffc98c"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <Dunia f={f} />
      {/* tank A + komandan + gag teks diegetik */}
      <group position={[0, tp.y, tp.z]} rotation={[tp.pitch, 0, 0]}>
        <Glb path={K + "tank.glb"}>
          <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[0, 2.035, -2.0]}>
            <planeGeometry args={[2.0, 0.55]} />
            <meshStandardMaterial map={welcome} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-2} depthWrite={false} />
          </mesh>
          <Kapsul s={{ body: "#6a6e48", hat: "beret", expr: f < IMPACT + 6 ? "kaget" : f > 262 ? "senang" : "sombong", mouth: talk, blink, mug: true, half: true, wave: f > 262 ? smooth((f - 262) / 8) : 0 }} position={[-0.42, 2.1, -0.05]} rotY={0.5} />
        </Glb>
      </group>
      <Cipratan f={f} t0={IMPACT} at={nose} n={180} power={6.4} seed={3} />
      <Mahkota f={f} t0={IMPACT} at={[0, -1.92, 3.4]} size={1.3} />
      <Mahkota f={f} t0={REAR_DROP} at={[0, -1.92, -3.6]} size={0.8} />
      <Riak f={f} from={REAR_DROP + 14} at={[[1.75, -1.92, -1.8], [-1.75, -1.92, 1.4], [0.4, -1.92, 3.95], [-0.5, -1.92, -3.85]]} period={42} />
      <Cipratan f={f} t0={REAR_DROP} at={rear} n={90} power={4.0} seed={17} />
      <Gelombang f={f} t0={IMPACT} at={[0, -1.95, 3.6]} />
      <Debu f={f} t0={IMPACT - 1} at={[0, -1.7, 3.2]} n={14} size={2.0} color="#cdb08a" seed={5} />
      <Debu f={f} t0={0} at={[0, 0, -8.5]} n={8} size={1.8} seed={9} />
      {/* papan titian kayu bibir parit -> spatbor tank */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[1.33, DECK_Y / 2 - 0.04, sd * 4.0]} rotation={[sd * Math.atan2(-DECK_Y, 1.2), 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.06, 1.36]} />
          <meshStandardMaterial color="#9b7248" roughness={0.85} />
        </mesh>
      ))}
      {/* pasukan menyeberangi "jembatan" */}
      {SQUAD.map((s, i) => {
        const p = squadPos(f, i);
        const near = Math.abs(p.pos[2]) < TRENCH_HALF;
        return <Kapsul key={i} s={{ ...s, walk: p.walk, blink: (f + i * 31) % 89 > 84, expr: near && f > 255 ? "senang" : s.expr }} position={p.pos} bob={p.bob} />;
      })}
      <CinePost
        look={{
          exposure: 1.1,
          env: 0.55,
          envMap: env,
          ao: 1.7,
          aoRadius: 1.1,
          bloom: 0.22,
          dof: { focus: cam.look, range: cam.fov < 28 ? 3.2 : 9, blur: cam.fov < 28 ? 4.2 : 2.6 },
          vignette: { offset: 0.32, darkness: 0.38 },
          grade: { shadows: "#3c4c70", highlights: warm > 0.5 ? "#ffd49a" : "#f4e6cc", amount: 0.18 + warm * 0.22 },
        }}
      />
    </>
  );
};

export const UjiAcuan: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const f = toDesign(useCurrentFrame());
  return (
    <AbsoluteFill style={{ background: "#e9cfa6" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 34, near: 0.1, far: 900, position: [7.5, 0.6, -9.5] }} gl={{ antialias: false }}>
        <Adegan f={f} />
      </ThreeCanvas>
      <Subtitle />
      <Watermark corner="tl" opacity={0.6} />
      {withAudio && <Audio src={staticFile("audio/uji_acuan.wav")} />}
    </AbsoluteFill>
  );
};

export const UJI_ACUAN_PICKS = [0, 14, 28, 31, 40, 70, 110, 150, 185, 215, 245, 285];
export const PratinjauUjiAcuan: React.FC = () => (
  <AbsoluteFill>
    {UJI_ACUAN_PICKS.map((p, i) => (
      <Sequence key={i} from={i - p} durationInFrames={UJI_ACUAN_FRAMES} layout="none">
        <SeqGate i={i}>
          <UjiAcuan withAudio={false} />
        </SeqGate>
      </Sequence>
    ))}
  </AbsoluteFill>
);
/** hanya tampilkan urutan ke-i saat frame komposisi pratinjau = i */
const SeqGate: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => {
  const f = useCurrentFrame();
  return f === UJI_ACUAN_PICKS[i] ? <>{children}</> : null;
};
