/* ================================================================== */
/* DUNIA 3D & PROPERTI KHUSUS "NYAMUK HILANG" (semua ber-bevel!)       */
/* Raket nyamuk, gerombolan nyamuk, monster serangga, kolam ikan,      */
/* rumpun bunga liar, burung di kabel, dipan teras, papan data 3D.     */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Bev } from "../../kits/kampung-modern";
import type { Vec3 } from "../../engine/types";

const kanvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

/** Raket nyamuk listrik 3D ber-bevel (running gag: dibuang ke sampah → diambil lagi!) */
export const RaketNyamuk: React.FC<{
  position: Vec3;
  rotation?: Vec3;
  scale?: number;
  daun?: boolean;
}> = ({ position, rotation = [0, 0, 0], scale = 1, daun = false }) => (
  <group position={position} rotation={rotation} scale={scale}>
    {/* gagang plastik ber-bevel */}
    <mesh position={[0, 0.14, 0]} castShadow>
      <cylinderGeometry args={[0.022, 0.026, 0.28, 12]} />
      <meshStandardMaterial color="#e04a32" roughness={0.35} />
    </mesh>
    {/* tombol setrum */}
    <Bev s={[0.032, 0.05, 0.018]} at={[0, 0.16, 0.022]} c="#ffe04a" r={0.006} rough={0.3} />
    {/* leher */}
    <mesh position={[0, 0.31, 0]} castShadow>
      <cylinderGeometry args={[0.016, 0.02, 0.08, 10]} />
      <meshStandardMaterial color="#2a2e36" roughness={0.4} />
    </mesh>
    {/* bingkai oval raket */}
    <mesh position={[0, 0.49, 0]} scale={[0.82, 1.05, 1]} castShadow>
      <torusGeometry args={[0.14, 0.014, 10, 24]} />
      <meshStandardMaterial color="#e04a32" roughness={0.3} />
    </mesh>
    {/* jaring kawat */}
    <mesh position={[0, 0.49, 0]} scale={[0.8, 1.02, 1]}>
      <circleGeometry args={[0.132, 20]} />
      <meshStandardMaterial color="#cfd6de" metalness={0.65} roughness={0.25} wireframe />
    </mesh>
    {/* daun nempel saat baru dikorek dari tong sampah! */}
    {daun && (
      <group position={[0.07, 0.56, 0.015]} rotation={[0.2, 0.3, -0.5]}>
        <mesh scale={[1.4, 0.7, 0.15]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#5c9e38" roughness={0.75} />
        </mesh>
      </group>
    )}
  </group>
);

/** Seekor nyamuk stylized (mini di hook & makro di bunga) */
export const Nyamuk3D: React.FC<{
  position: Vec3;
  f: number;
  seed?: number;
  scale?: number;
  jantan?: boolean;
}> = ({ position, f, seed = 1, scale = 1, jantan = false }) => {
  const flap = Math.sin(f * 2.6 + seed * 3.1) * 0.75;
  const bob = Math.sin(f * 0.35 + seed) * 0.04;
  return (
    <group position={[position[0], position[1] + bob, position[2]]} scale={scale}>
      {/* badan ramping */}
      <mesh rotation={[0, 0, Math.PI / 2 - 0.15]} castShadow>
        <capsuleGeometry args={[0.032, 0.12, 6, 10]} />
        <meshStandardMaterial color={jantan ? "#4b5a36" : "#242228"} roughness={0.45} />
      </mesh>
      {/* kepala + mata */}
      <mesh position={[0.09, 0.02, 0]}>
        <sphereGeometry args={[0.036, 10, 10]} />
        <meshStandardMaterial color="#1d1b20" roughness={0.4} />
      </mesh>
      {/* belalai */}
      <mesh position={[0.15, 0.0, 0]} rotation={[0, 0, -Math.PI / 2 - 0.2]}>
        <coneGeometry args={[0.008, 0.09, 6]} />
        <meshStandardMaterial color={jantan ? "#e6c44a" : "#b82828"} roughness={0.35} />
      </mesh>
      {/* sayap kiri & kanan */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.01, 0.045, s * 0.06]} rotation={[s * (0.4 + flap), 0, -0.15]} scale={[1.6, 0.08, 0.65]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial color="#e8f2ff" transparent opacity={0.62} roughness={0.15} />
        </mesh>
      ))}
    </group>
  );
};

/** Serangga penggigit pengganti raksasa (kartun stylized, lucu tapi bikin panik!) */
export const MonsterSerangga: React.FC<{
  position: Vec3;
  rotY?: number;
  f: number;
  seed?: number;
  scale?: number;
}> = ({ position, rotY = 0, f, seed = 0, scale = 1 }) => {
  const flap = Math.sin(f * 2.2 + seed * 2) * 0.65;
  const bob = Math.sin(f * 0.3 + seed) * 0.09;
  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotY, 0]} scale={scale}>
      {/* abdomen belang oranye-hitam */}
      <mesh position={[-0.14, -0.02, 0]} rotation={[0, 0, Math.PI / 2 + 0.15]} castShadow>
        <capsuleGeometry args={[0.11, 0.22, 8, 12]} />
        <meshStandardMaterial color="#2b262a" roughness={0.4} />
      </mesh>
      <mesh position={[-0.14, -0.02, 0]} rotation={[0, 0, Math.PI / 2 + 0.15]}>
        <torusGeometry args={[0.105, 0.024, 8, 16]} />
        <meshStandardMaterial color="#e87a24" roughness={0.35} />
      </mesh>
      {/* dada */}
      <mesh position={[0.06, 0.02, 0]} castShadow>
        <sphereGeometry args={[0.125, 12, 12]} />
        <meshStandardMaterial color="#36323a" roughness={0.45} />
      </mesh>
      {/* kepala + mata merah besar */}
      <mesh position={[0.2, 0.04, 0]} castShadow>
        <sphereGeometry args={[0.095, 12, 12]} />
        <meshStandardMaterial color="#252228" roughness={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.25, 0.07, s * 0.055]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#e83228" emissive="#8a1410" emissiveIntensity={0.45} roughness={0.18} />
        </mesh>
      ))}
      {/* moncong penggigit */}
      <mesh position={[0.33, 0.0, 0]} rotation={[0, 0, -Math.PI / 2 - 0.25]} castShadow>
        <coneGeometry args={[0.025, 0.16, 8]} />
        <meshStandardMaterial color="#1a1618" metalness={0.4} roughness={0.25} />
      </mesh>
      {/* sayap lebar transparan */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.02, 0.12, s * 0.22]} rotation={[s * (0.35 + flap), -s * 0.2, -0.1]} scale={[1.7, 0.06, 0.72]}>
          <sphereGeometry args={[0.24, 10, 10]} />
          <meshStandardMaterial color="#dbeeff" transparent opacity={0.58} roughness={0.15} />
        </mesh>
      ))}
    </group>
  );
};

/** Dipan kayu ber-bevel + bantal di teras rumah (adegan tidur nyenyak) */
export const DipanTeras: React.FC<{ position: Vec3; rotY?: number }> = ({ position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <Bev s={[1.85, 0.12, 0.95]} at={[0, 0.42, 0]} c="#8a5a32" r={0.03} rough={0.75} />
    {[[-0.82, -0.38], [0.82, -0.38], [-0.82, 0.38], [0.82, 0.38]].map(([x, z], i) => (
      <Bev key={i} s={[0.1, 0.42, 0.1]} at={[x, 0.21, z]} c="#6e4422" r={0.02} rough={0.8} />
    ))}
    {/* kasur tipis + bantal */}
    <Bev s={[1.72, 0.1, 0.84]} at={[0, 0.52, 0]} c="#3d7ea6" r={0.04} rough={0.88} />
    <Bev s={[0.42, 0.14, 0.56]} at={[-0.6, 0.62, 0]} c="#f6f2e8" r={0.06} rough={0.85} />
  </group>
);

/** Tumpukan kardus obat nyamuk di depan warung */
export const KardusObatNyamuk: React.FC<{ position: Vec3 }> = ({ position }) => (
  <group position={position}>
    <Bev s={[0.52, 0.38, 0.42]} at={[0, 0.19, 0]} c="#c4945a" r={0.02} rough={0.85} />
    <Bev s={[0.48, 0.34, 0.38]} at={[0.54, 0.17, 0.06]} c="#b8844c" r={0.02} rough={0.85} />
    <Bev s={[0.44, 0.32, 0.36]} at={[0.24, 0.52, 0.02]} c="#cfa066" r={0.02} rough={0.85} />
  </group>
);

/** Kolam ikan kampung + tepian batu bulat halus + ikan & katak lapar */
export const KolamIkan: React.FC<{ position: Vec3; f: number; sepi?: boolean }> = ({ position, f, sepi = false }) => {
  const batu = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        return {
          x: Math.cos(a) * 2.55,
          z: Math.sin(a) * 1.95,
          sx: 0.35 + ((i * 17) % 10) * 0.02,
          sy: 0.22 + ((i * 7) % 5) * 0.025,
          c: ["#7c8082", "#8e8c84", "#6e7274", "#989288"][i % 4],
        };
      }),
    []
  );
  return (
    <group position={position}>
      {/* dasar lumpur */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[1.28, 0.96, 1]}>
        <circleGeometry args={[2.0, 28]} />
        <meshStandardMaterial color="#4a3e2c" roughness={0.95} />
      </mesh>
      {/* permukaan air mengilap */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} scale={[1.25, 0.94, 1]} receiveShadow>
        <circleGeometry args={[1.95, 28]} />
        <meshStandardMaterial color={sepi ? "#3b5e68" : "#2f7a8a"} roughness={0.14} metalness={0.2} transparent opacity={0.82} />
      </mesh>
      {/* tepi batu bulat halus */}
      {batu.map((b, i) => (
        <mesh key={i} position={[b.x, b.sy * 0.65, b.z]} scale={[b.sx, b.sy, b.sx * 0.85]} castShadow receiveShadow>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={b.c} roughness={0.85} />
        </mesh>
      ))}
      {/* ikan-ikan kecil menengok ke atas */}
      {[-0.75, 0.15, 0.85].map((x, i) => {
        const y = 0.12 + Math.sin(f * 0.12 + i * 2) * 0.03;
        return (
          <group key={i} position={[x, y, (i - 1) * 0.55]} rotation={[0, f * 0.02 + i, 0]}>
            <mesh scale={[1.5, 0.8, 0.6]} castShadow>
              <sphereGeometry args={[0.14, 10, 8]} />
              <meshStandardMaterial color={i === 1 ? "#f07c2a" : "#e6a83a"} roughness={0.3} />
            </mesh>
            <mesh position={[-0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.09, 0.14, 6]} />
              <meshStandardMaterial color="#f07c2a" roughness={0.35} />
            </mesh>
          </group>
        );
      })}
      {/* katak hijau duduk di batu tepi */}
      <group position={[1.9, 0.34, 1.15]} rotation={[0, -2.3, 0]}>
        <mesh scale={[1.15, 0.85, 1]} castShadow>
          <sphereGeometry args={[0.17, 10, 10]} />
          <meshStandardMaterial color="#4f9a38" roughness={0.45} />
        </mesh>
        {[-0.07, 0.07].map((z, i) => (
          <mesh key={i} position={[0.08, 0.12, z]}>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshStandardMaterial color="#f4f2d0" roughness={0.2} />
          </mesh>
        ))}
      </group>
      {/* bangku kayu pemancing */}
      <Bev s={[1.1, 0.08, 0.42]} at={[-2.9, 0.46, 0.6]} c="#8a5a32" r={0.02} rough={0.8} />
      <Bev s={[0.1, 0.46, 0.36]} at={[-3.32, 0.23, 0.6]} c="#6e4422" r={0.02} rough={0.85} />
      <Bev s={[0.1, 0.46, 0.36]} at={[-2.48, 0.23, 0.6]} c="#6e4422" r={0.02} rough={0.85} />
    </group>
  );
};

/** Rumpun bunga liar & anggrek (segar → layu menunduk saat `layu` naik 0..1) */
export const RumpunBungaLiar: React.FC<{ position: Vec3; f: number; layu: number }> = ({ position, f, layu }) => {
  const daftar = [
    [-0.55, 0.1, "#e86aa8", 0.72],
    [0.0, -0.15, "#f0a4e8", 0.85],
    [0.52, 0.18, "#ffd452", 0.68],
    [-0.25, 0.42, "#b574e8", 0.62],
    [0.34, -0.36, "#ff8a65", 0.76],
  ] as [number, number, string, number][];
  return (
    <group position={position}>
      {daftar.map(([x, z, col, h], i) => {
        const sway = Math.sin(f * 0.08 + i * 1.4) * 0.06;
        const droop = layu * 0.85;
        return (
          <group key={i} position={[x, 0, z]} rotation={[droop + sway, i * 0.9, sway * 0.7]}>
            <mesh position={[0, h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.018, 0.026, h, 8]} />
              <meshStandardMaterial color={layu > 0.5 ? "#7a7838" : "#448a34"} roughness={0.75} />
            </mesh>
            {/* mahkota bunga 5 kelopak */}
            <group position={[0, h, 0]}>
              <mesh>
                <sphereGeometry args={[0.065, 8, 8]} />
                <meshStandardMaterial color="#f5d042" roughness={0.5} />
              </mesh>
              {[0, 1, 2, 3, 4].map((k) => {
                const a = (k / 5) * Math.PI * 2;
                return (
                  <mesh key={k} position={[Math.cos(a) * 0.11, -layu * 0.05, Math.sin(a) * 0.11]} scale={[1.2, 0.45, 0.9]}>
                    <sphereGeometry args={[0.068, 8, 6]} />
                    <meshStandardMaterial color={col} roughness={0.55} />
                  </mesh>
                );
              })}
            </group>
          </group>
        );
      })}
    </group>
  );
};

/** Burung & kelelawar bertengger lesu di dahan/tiang */
export const BurungBertengger: React.FC<{ position: Vec3; f: number; rotY?: number }> = ({ position, f, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {/* tiang kayu/palang bertengger */}
    <mesh position={[0, 1.35, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.075, 2.7, 10]} />
      <meshStandardMaterial color="#6e4b2c" roughness={0.85} />
    </mesh>
    <mesh position={[0, 2.55, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.038, 0.038, 2.2, 10]} />
      <meshStandardMaterial color="#7d5634" roughness={0.85} />
    </mesh>
    {[-0.65, 0.0, 0.65].map((x, i) => {
      const nod = Math.sin(f * 0.07 + i * 2) * 0.1;
      return (
        <group key={i} position={[x, 2.68, 0]} rotation={[0.18 + nod, 0, 0]}>
          <mesh scale={[0.9, 1.15, 0.95]} castShadow>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial color={["#5b7aa8", "#c87a42", "#4e5664"][i]} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.16, 0.04]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color={["#4a6894", "#b46834", "#3d4450"][i]} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.15, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.035, 0.09, 6]} />
            <meshStandardMaterial color="#f0b83a" roughness={0.4} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/** Papan teks diegetik 3D bertiang (ikut cahaya golden hour!) */
export const PapanDiegetik: React.FC<{
  position: Vec3;
  rotY?: number;
  size?: [number, number];
  judul: string;
  sub: string;
  bg?: string;
  aksen?: string;
  teks?: string;
}> = ({ position, rotY = 0, size = [2.2, 1.15], judul, sub, bg = "#f7f1df", aksen = "#c83228", teks = "#221810" }) => {
  const tex = useMemo(
    () =>
      kanvas(768, 400, (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.strokeStyle = aksen;
        c.lineWidth = 18;
        c.strokeRect(12, 12, W - 24, H - 24);
        c.fillStyle = aksen;
        c.font = "900 72px Arial, sans-serif";
        c.textAlign = "center";
        c.fillText(judul, W / 2, H * 0.44);
        c.fillStyle = teks;
        c.font = "700 46px Arial, sans-serif";
        c.fillText(sub, W / 2, H * 0.76);
      }),
    [judul, sub, bg, aksen, teks]
  );
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Bev s={[size[0] + 0.1, size[1] + 0.1, 0.09]} at={[0, 1.55, 0]} c="#5a4028" r={0.025} rough={0.8} />
      <mesh position={[0, 1.55, 0.052]}>
        <planeGeometry args={size} />
        <meshStandardMaterial map={tex} roughness={0.62} />
      </mesh>
      <Bev s={[0.09, 1.15, 0.09]} at={[-size[0] * 0.38, 0.58, 0]} c="#4c3620" r={0.02} rough={0.85} />
      <Bev s={[0.09, 1.15, 0.09]} at={[size[0] * 0.38, 0.58, 0]} c="#4c3620" r={0.02} rough={0.85} />
    </group>
  );
};
