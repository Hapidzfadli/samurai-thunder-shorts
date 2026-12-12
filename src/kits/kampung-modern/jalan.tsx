/* ================================================================== */
/* KIT KAMPUNG MODERN — permukaan & tata letak "jalan kampung modern". */
/* Jalan paving/aspal + marka, trotoar, got beton bertutup, deretan    */
/* rumah minimalis, warung, tiang + kabel, mobil parkir, spanduk,      */
/* jemuran. `KampungModern` = set siap pakai 3 lapis (depan/tengah/    */
/* belakang) dengan zona kosong `kosong` untuk area aksi tokoh.        */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../engine/types";
import { Bev, Spanduk, TiangBeton, Kabel, LampuJalan, Warung, PagarMinimalis, Jemuran, MotorMatic, TongSampah, KursiPlastik, MejaPlastik, Ember, PotTanaman } from "./props";
import { RumahMinimalis, MobilKenney } from "./latar";
import { Glb } from "../../videos/uji-acuan/kit";

const kanvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
};
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Jalan aspal mulus (sumbu x) + marka putus-putus + trotoar paving kedua sisi + got beton bertutup. */
export const JalanModern: React.FC<{ z?: number; panjang?: number; lebar?: number; x?: number }> = ({ z = 0, panjang = 80, lebar = 5, x = 0 }) => {
  const aspal = useMemo(() => kanvas(512, 512, (c) => { c.fillStyle = "#55585e"; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${rnd(i) > 0.5 ? "255,255,255" : "0,0,0"},${0.04 + rnd(i + 9) * 0.06})`; c.fillRect(rnd(i + 3) * 512, rnd(i + 7) * 512, 2, 2); } }, [panjang / 4, lebar / 4]), [panjang, lebar]);
  const paving = useMemo(() => kanvas(256, 256, (c) => { c.fillStyle = "#b9b2a6"; c.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) { const o = r % 2 ? 32 : 0; c.fillStyle = ["#c8c0b2", "#b0a898", "#bdb4a4", "#a89c8a"][(r * 3 + k) % 4]; c.fillRect(k * 64 + o + 2, r * 32 + 2, 60, 28); } }, [panjang / 2, 1]), [panjang]);
  return (
    <group position={[x, 0, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow><planeGeometry args={[panjang, lebar]} /><meshStandardMaterial map={aspal} roughness={0.75} /></mesh>
      {Array.from({ length: Math.floor(panjang / 3) }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-panjang / 2 + 1.5 + i * 3, 0.025, 0]}><planeGeometry args={[1.5, 0.12]} /><meshStandardMaterial color="#f4f0e0" roughness={0.6} /></mesh>)}
      {[-1, 1].map((s) => <group key={s} position={[0, 0, s * (lebar / 2 + 0.75)]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]} receiveShadow><planeGeometry args={[panjang, 1.5]} /><meshStandardMaterial map={paving} roughness={0.85} /></mesh>
        <Bev s={[panjang, 0.15, 0.14]} at={[0, 0.075, -s * 0.75]} c="#e8e4dc" r={0.03} rough={0.8} shadow={false} />
        {/* got beton bertutup grill di tepi luar */}
        <Bev s={[panjang, 0.16, 0.5]} at={[0, 0.08, s * 1.0]} c="#a8a398" r={0.03} rough={0.9} shadow={false} />
        {Array.from({ length: Math.floor(panjang / 4) }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-panjang / 2 + 2 + i * 4, 0.165, s * 1.0]}><planeGeometry args={[0.8, 0.36]} /><meshStandardMaterial color="#3a3e46" metalness={0.5} roughness={0.5} /></mesh>)}
      </group>)}
    </group>
  );
};

/** Lapisan BELAKANG: deretan rumah Kenney suburban (CC0, ×7 = skala nyata) + pohon,
 *  di z = `z` (dan baris kedua lebih jauh). Mengisi cakrawala agar tidak ada tanah kosong. */
export const LatarJauh: React.FC<{ z?: number; x0?: number; x1?: number; hadap?: number; seed?: number; tanah?: (x: number, z: number) => number }> = ({ z = -20, x0 = -40, x1 = 40, hadap = 0, seed = 0, tanah = () => 0 }) => {
  const tipe = "abcdefghijklmnopqrstu";
  const n = Math.floor((x1 - x0) / 9.5);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const x = x0 + i * 9.5 + (rnd(i + seed) - 0.5) * 2, t = tipe[Math.floor(rnd(i * 3 + seed) * 21)];
        return <React.Fragment key={i}>
          <Glb path={`models/kit/kenney/city-kit-suburban/building-type-${t}.glb`} position={[x, tanah(x, z), z]} rotation={[0, hadap, 0]} scale={7} />
          {rnd(i * 5 + seed) > 0.35 && <Glb path={`models/kit/kenney/city-kit-suburban/tree-${rnd(i + 2 + seed) > 0.5 ? "large" : "small"}.glb`} position={[x + 4.6, tanah(x + 4.6, z + (hadap ? -2.5 : 2.5)), z + (hadap ? -2.5 : 2.5)]} scale={7} />}
        </React.Fragment>;
      })}
    </group>
  );
};

export type Kotak = [number, number, number, number]; // xmin, xmax, zmin, zmax
const bebas = (x: number, z: number, kosong: Kotak[]) => !kosong.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);

/**
 * Set "kampung modern" siap pakai di sekitar titik asal: jalan pada z = `jalanZ`,
 * deretan rumah minimalis di belakang (sisi -z) dan depan (sisi +z, membelakangi kamera
 * jauh), warung, tiang beton + kabel melintang, lampu jalan, mobil parkir, spanduk,
 * jemuran & perabot teras. `kosong` = kotak area aksi yang tidak boleh diisi properti.
 */
export const KampungModern: React.FC<{ f: number; jalanZ?: number; kosong?: Kotak[]; spanduk?: { teks: string; sub?: string; at: Vec3; rotY?: number }[]; warung?: Vec3 | null; mobil?: { jenis: Parameters<typeof MobilKenney>[0]["jenis"]; at: Vec3; rotY?: number }[]; jauh?: boolean }> = ({ f, jauh = true, jalanZ = 6, kosong = [], spanduk = [], warung = [9, 0, -1], mobil }) => {
  const rumah: { at: Vec3; rot: number; cat: string; aksen: string; lantai: 1 | 2; no: string }[] = [
    { at: [-14, 0, -6], rot: 0, cat: "#eceae4", aksen: "#8a5a32", lantai: 2, no: "7" },
    { at: [16, 0, -6], rot: 0, cat: "#e4e8ec", aksen: "#5a3a2a", lantai: 1, no: "15" },
    { at: [-8, 0, jalanZ + 9], rot: Math.PI, cat: "#f0e8dc", aksen: "#6a4a2a", lantai: 2, no: "8" },
    { at: [1, 0, jalanZ + 9], rot: Math.PI, cat: "#e8ecea", aksen: "#9a6a3e", lantai: 1, no: "10" },
    { at: [10, 0, jalanZ + 9], rot: Math.PI, cat: "#ece4e0", aksen: "#4a3a2a", lantai: 2, no: "12" },
  ];
  const tiang: Vec3[] = [[-16, 0, jalanZ - 3.3], [-4.6, 0, jalanZ - 3.3], [6.8, 0, jalanZ - 3.3], [18, 0, jalanZ - 3.3]];
  const atas = tiang.map(([x, , z]) => [x, 7.1, z] as Vec3);
  const mob = mobil ?? [{ jenis: "sedan" as const, at: [-9, 0, jalanZ + 4.2] as Vec3, rotY: Math.PI / 2 }, { jenis: "suv" as const, at: [13.5, 0, jalanZ + 4.2] as Vec3, rotY: -Math.PI / 2 }];
  return (
    <group>
      <JalanModern z={jalanZ} />
      {jauh && <><LatarJauh z={-17} /><LatarJauh z={jalanZ + 22} hadap={Math.PI} seed={7} /></>}
      {rumah.filter((r) => bebas(r.at[0], r.at[2], kosong)).map((r, i) => <RumahMinimalis key={i} position={r.at} rotY={r.rot} cat={r.cat} aksen={r.aksen} lantai={r.lantai} nomor={r.no} f={f} detail={i < 2} />)}
      {[[-10.2, -3.2], [12.6, -3.2]].filter(([x, z]) => bebas(x, z, kosong)).map(([x, z], i) => <PagarMinimalis key={i} position={[x, 0, z]} panjang={6.5} />)}
      {tiang.filter(([x, , z]) => bebas(x, z, kosong)).map((p, i) => <TiangBeton key={i} position={p} />)}
      <Kabel pts={atas} sag={0.55} />
      {/* kabel cabang ke rumah (sambungan rumah) */}
      <Kabel pts={[[-4.6, 6.6, jalanZ - 3.3], [-4.6, 3.9, -6.5]]} sag={0.4} jalur={1} />
      {[[1.2, jalanZ - 2.6], [-11, jalanZ + 2.6]].filter(([x, z]) => bebas(x, z, kosong)).map(([x, z], i) => <LampuJalan key={i} position={[x, 0, z]} rotY={i ? Math.PI : 0} />)}
      {warung && bebas(warung[0], warung[2], kosong) && <>
        <Warung position={warung} rotY={0} f={f} />
        <KursiPlastik position={[warung[0] - 1.9, 0, warung[2] + 1.1]} rotY={0.5} warna="#d8342a" />
        <KursiPlastik position={[warung[0] + 1.9, 0, warung[2] + 1.0]} rotY={-0.5} warna="#2f6db5" />
        <MejaPlastik position={[warung[0] + 2.3, 0, warung[2] + 1.9]} />
        <MotorMatic position={[warung[0] - 2.6, 0, warung[2] + 2.2]} rotY={0.25} warna="#1c1b22" />
      </>}
      {mob.filter((m) => bebas(m.at[0], m.at[2], kosong)).map((m, i) => <MobilKenney key={i} jenis={m.jenis} position={m.at} rotY={m.rotY ?? 0} />)}
      {spanduk.map((s, i) => <Spanduk key={i} f={f} teks={s.teks} sub={s.sub} position={s.at} rotY={s.rotY ?? 0} />)}
      {bebas(-6, -2.5, kosong) && <Jemuran f={f} position={[-6.6, 0, -2.8]} />}
      {[[5.4, -2.6, "#2f7ad8"], [-12, jalanZ - 2.5, "#3aa860"]].filter(([x, z]) => bebas(x as number, z as number, kosong)).map(([x, z, c], i) => <TongSampah key={i} position={[x as number, 0, z as number]} warna={c as string} />)}
      {[[-3.2, -2.4], [3.6, -2.7]].filter(([x, z]) => bebas(x, z, kosong)).map(([x, z], i) => <Ember key={i} position={[x, 0, z]} warna={i ? "#e04a3a" : "#2f8ad8"} />)}
      {[[-1.6, jalanZ - 2.4], [4.2, jalanZ - 2.4], [-7.4, jalanZ - 2.4]].filter(([x, z]) => bebas(x, z, kosong)).map(([x, z], i) => <PotTanaman key={i} position={[x, 0.15, z]} jenis={(["bunga", "palem", "lidah"] as const)[i]} pot={["#2a2e36", "#e8e4dc", "#c8673a"][i]} scale={1.3} />)}
    </group>
  );
};
