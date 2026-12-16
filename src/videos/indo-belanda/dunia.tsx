/* ================================================================== */
/* DUNIA 3D "INDONESIA MENJAJAH BELANDA" — Amsterdam × Nusantara      */
/* Gaya Tank Doormat: aset ber-bevel, golden hour, 3 lapis penuh,     */
/* tata letak terbuka anti-nyangkut (semua di z <= 1.8, kamera >= 5m) */
/* ================================================================== */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Bev } from "../../kits/kampung-modern/props";
import { Pemandangan } from "../../kits/kampung-modern/alam";

type V3 = [number, number, number];

function buatTeksturPapan(
  w: number,
  h: number,
  bg: string,
  border: string,
  lines: { text: string; y: number; size: number; color: string; bold?: boolean }[],
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const l of lines) {
    ctx.font = `${l.bold ? "900" : "700"} ${l.size}px "DejaVu Sans", Arial, sans-serif`;
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, w / 2, l.y);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Kanal Amsterdam + dermaga batu bata hangat */
export const KanalAmsterdam: React.FC<{ f: number }> = ({ f }) => {
  const rippleZ = Math.sin(f * 0.06) * 0.08;
  return (
    <group>
      {/* Air kanal reflektif */}
      <mesh position={[0, -0.18, -5.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[56, 8.2]} />
        <meshStandardMaterial color="#1f5a74" roughness={0.16} metalness={0.22} />
      </mesh>
      {/* Kilau riak air */}
      {[-9, -4, 1, 6, 11].map((x, i) => (
        <mesh key={i} position={[x + Math.sin(f * 0.04 + i) * 0.35, -0.15, -4.5 + (i % 2) * 1.4 + rippleZ]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.2, 0.14]} />
          <meshStandardMaterial color="#7cc4dc" transparent opacity={0.35} roughness={0.1} />
        </mesh>
      ))}
      {/* Dinding tanggul dermaga batu bata */}
      <Bev s={[46, 0.65, 0.45]} at={[0, 0.02, -1.25]} c="#7a4c38" rough={0.85} />
      {/* Promenade / dermaga utama tempat tokoh beraksi (luas & rata!) */}
      <Bev s={[46, 0.24, 10.5]} at={[0, -0.08, 4.1]} c="#8f7a68" rough={0.88} />
      {/* Pinggiran batu terang di tepi dermaga */}
      <Bev s={[46, 0.08, 0.36]} at={[0, 0.06, -1.1]} c="#c8b9a4" rough={0.78} />
      {/* Tonggak tambat kapal (bollard) di tepi dermaga */}
      {[-7, -3.2, 0.8, 4.5, 8.2].map((x, i) => (
        <mesh key={i} position={[x, 0.28, -1.12]} castShadow receiveShadow>
          <cylinderGeometry args={[0.11, 0.14, 0.42, 10]} />
          <meshStandardMaterial color="#2a2d34" roughness={0.55} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
};

/** Kapal Jong Jawa Raksasa (abad ke-16, 3 layar tanja raksasa + bendera Nusantara!) */
export const KapalJong: React.FC<{ f: number; at?: V3; hadir?: number }> = ({ f, at = [-2.4, 0, -4.8], hadir = 1 }) => {
  const bob = Math.sin(f * 0.06) * 0.11;
  const roll = Math.sin(f * 0.045) * 0.025;
  const xShift = (1 - hadir) * -14;
  return (
    <group position={[at[0] + xShift, at[1] + bob, at[2]]} rotation={[0, 0.08, roll]}>
      {/* Lambung kapal Jong raksasa kayu jati */}
      <Bev s={[7.8, 1.55, 2.5]} at={[0, 0.65, 0]} c="#6a3b1e" r={0.14} rough={0.75} />
      {/* Dek atas & buritan menjulang */}
      <Bev s={[8.4, 0.32, 2.75]} at={[0, 1.48, 0]} c="#8a522a" r={0.08} rough={0.72} />
      <Bev s={[2.4, 1.15, 2.55]} at={[-2.9, 2.1, 0]} c="#784220" r={0.08} rough={0.74} />
      {/* Atap kabin ukiran emas Nusantara */}
      <Bev s={[2.6, 0.24, 2.75]} at={[-2.9, 2.75, 0]} c="#a82820" r={0.06} rough={0.62} />
      <Bev s={[7.6, 0.16, 2.65]} at={[0, 1.15, 0]} c="#d4a030" r={0.03} rough={0.45} metal={0.2} />
      {/* Haluan runcing */}
      <Bev s={[1.6, 1.1, 1.7]} at={[4.3, 1.0, 0]} c="#5a3018" r={0.12} rot={[0, 0, 0.25]} rough={0.75} />
      {/* 3 Tiang Layar Tanja raksasa */}
      {[
        { x: -1.6, h: 4.8, sw: 2.0, sh: 2.5 },
        { x: 0.6, h: 5.8, sw: 2.5, sh: 3.1 },
        { x: 2.7, h: 4.4, sw: 1.8, sh: 2.2 },
      ].map((m, i) => (
        <group key={i} position={[m.x, 1.6, 0]}>
          <mesh position={[0, m.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.13, m.h, 8]} />
            <meshStandardMaterial color="#4a2812" roughness={0.8} />
          </mesh>
          {/* Layar tanja miring khas Nusantara */}
          <group position={[0.1, m.h * 0.56, 0.2]} rotation={[0, 0.14, -0.14 + Math.sin(f * 0.08 + i) * 0.03]}>
            <Bev s={[m.sw, m.sh, 0.09]} at={[0, 0, 0]} c="#f2e2c0" r={0.03} rough={0.85} />
            {/* Garis merah-emas Nusantara di layar */}
            <Bev s={[m.sw * 0.92, 0.26, 0.11]} at={[0, 0.35, 0]} c="#b82420" r={0.02} rough={0.7} />
            <Bev s={[m.sw * 0.92, 0.14, 0.11]} at={[0, -0.35, 0]} c="#d4a030" r={0.02} rough={0.6} />
          </group>
          {/* Bendera Merah Putih berkibar di puncak tiang */}
          {i === 1 && (
            <group position={[0.55, m.h - 0.15, 0]} rotation={[0, Math.sin(f * 0.15) * 0.18, 0]}>
              <Bev s={[1.1, 0.28, 0.05]} at={[0, 0.14, 0]} c="#d42020" r={0.01} rough={0.7} />
              <Bev s={[1.1, 0.28, 0.05]} at={[0, -0.14, 0]} c="#f5f5f5" r={0.01} rough={0.7} />
            </group>
          )}
        </group>
      ))}
    </group>
  );
};

/** Kapal Belanda kecil (setengah ukuran Jong Jawa — pembanding visual di hook!) */
export const KapalBelandaKecil: React.FC<{ f: number; at?: V3 }> = ({ f, at = [5.6, 0, -4.6] }) => {
  const bob = Math.sin(f * 0.09 + 1.4) * 0.09;
  return (
    <group position={[at[0], at[1] + bob, at[2]]} rotation={[0, -0.12, Math.sin(f * 0.07) * 0.04]}>
      <Bev s={[2.6, 0.72, 1.1]} at={[0, 0.28, 0]} c="#7c563a" r={0.1} rough={0.8} />
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 2.2, 8]} />
        <meshStandardMaterial color="#583c24" roughness={0.8} />
      </mesh>
      <Bev s={[1.1, 1.25, 0.06]} at={[0.08, 1.55, 0.1]} c="#e8e2d2" r={0.02} rough={0.85} />
      {/* Bendera kecil oranye-putih-biru */}
      <Bev s={[0.55, 0.22, 0.04]} at={[0.3, 2.55, 0]} c="#e86e24" r={0.01} rough={0.7} />
    </group>
  );
};

/** Kincir Angin Belanda Ikonik — baling-baling berputar terus (gerakan latar hidup!) */
export const KincirAngin: React.FC<{ f: number; at?: V3 }> = ({ f, at = [8.4, 0, -2.2] }) => {
  const rotZ = -f * 0.032;
  return (
    <group position={at} rotation={[0, -0.35, 0]}>
      {/* Menara kincir bata kerucut */}
      <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.75, 4.8, 10]} />
        <meshStandardMaterial color="#8c4230" roughness={0.84} />
      </mesh>
      {/* Atap kubah kayu */}
      <mesh position={[0, 5.1, 0]} castShadow>
        <coneGeometry args={[1.22, 1.1, 10]} />
        <meshStandardMaterial color="#3c4a3e" roughness={0.76} />
      </mesh>
      {/* Pintu & jendela */}
      <Bev s={[0.68, 1.2, 0.15]} at={[0, 0.65, 1.55]} c="#3d281a" r={0.03} rough={0.78} />
      <Bev s={[0.5, 0.55, 0.12]} at={[0, 2.8, 1.25]} c="#f4e8c8" r={0.02} rough={0.5} />
      {/* 4 Baling-baling berputar */}
      <group position={[0, 4.35, 1.25]} rotation={[0, 0, rotZ]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.35, 10]} />
          <meshStandardMaterial color="#2c2420" roughness={0.6} />
        </mesh>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a, i) => (
          <group key={i} rotation={[0, 0, a]}>
            <Bev s={[0.14, 3.1, 0.08]} at={[0, 1.55, 0.12]} c="#4c301c" r={0.02} rough={0.78} />
            <Bev s={[0.58, 2.35, 0.04]} at={[0.32, 1.85, 0.14]} c="#f2dfc0" r={0.02} rough={0.85} />
          </group>
        ))}
      </group>
    </group>
  );
};

/** Deretan Rumah Kanal Amsterdam di seberang kanal (latar belakang 3 lapis) */
export const DeretanRumahAmsterdam: React.FC = () => {
  const rumah = [
    { x: -13, w: 3.1, h: 6.2, c: "#8e3a2d" },
    { x: -9.7, w: 3.0, h: 7.0, c: "#2e485c" },
    { x: -6.5, w: 3.1, h: 5.9, c: "#b87a34" },
    { x: -3.2, w: 3.0, h: 6.7, c: "#4a5c44" },
    { x: 0.0, w: 3.2, h: 7.2, c: "#7c3228" },
    { x: 3.4, w: 3.0, h: 6.1, c: "#344658" },
    { x: 6.6, w: 3.1, h: 6.8, c: "#a6642c" },
    { x: 10.0, w: 3.2, h: 6.0, c: "#584438" },
  ];
  return (
    <group position={[0, 0, -11.8]}>
      {rumah.map((r, i) => (
        <group key={i} position={[r.x, 0, 0]}>
          <Bev s={[r.w, r.h, 3.6]} at={[0, r.h / 2, 0]} c={r.c} r={0.06} rough={0.82} />
          {/* Atap bertingkat khas Amsterdam */}
          <Bev s={[r.w * 0.72, 0.85, 3.5]} at={[0, r.h + 0.4, 0]} c={r.c} r={0.05} rough={0.82} />
          <Bev s={[r.w * 0.42, 0.7, 3.4]} at={[0, r.h + 1.05, 0]} c={r.c} r={0.04} rough={0.82} />
          {/* Kusen putih & jendela */}
          {[1.6, 3.4, 5.0].map((y, j) =>
            y < r.h - 0.5 ? (
              <group key={j}>
                <Bev s={[0.68, 1.05, 0.08]} at={[-0.72, y, 1.82]} c="#f2ece0" r={0.02} rough={0.4} />
                <Bev s={[0.68, 1.05, 0.08]} at={[0.72, y, 1.82]} c="#f2ece0" r={0.02} rough={0.4} />
              </group>
            ) : null,
          )}
        </group>
      ))}
    </group>
  );
};

/** Papan Diegetik 1: KOPERASI REMPAH NUSANTARA — AMSTERDAM + karung pala */
export const PapanKoperasi: React.FC<{ at?: V3; muncul?: number }> = ({ at = [-3.4, 0, -0.4], muncul = 1 }) => {
  const tex = useMemo(
    () =>
      buatTeksturPapan(512, 256, "#8c1d18", "#f2c860", [
        { text: "KOPERASI REMPAH", y: 76, size: 42, color: "#ffe994", bold: true },
        { text: "NUSANTARA", y: 136, size: 52, color: "#ffffff", bold: true },
        { text: "CABANG AMSTERDAM • EST. 1596", y: 202, size: 22, color: "#f6d88a" },
      ]),
    [],
  );
  if (muncul <= 0.01) return null;
  return (
    <group position={[at[0], at[1] - (1 - muncul) * 2.2, at[2]]} scale={[muncul, muncul, muncul]}>
      <Bev s={[0.14, 2.2, 0.14]} at={[-1.05, 1.1, 0]} c="#4a2b14" rough={0.8} />
      <Bev s={[0.14, 2.2, 0.14]} at={[1.05, 1.1, 0]} c="#4a2b14" rough={0.8} />
      <Bev s={[2.55, 1.32, 0.12]} at={[0, 1.95, 0]} c="#5a2e16" r={0.04} rough={0.7} />
      <mesh position={[0, 1.95, 0.07]}>
        <planeGeometry args={[2.42, 1.2]} />
        <meshStandardMaterial map={tex} roughness={0.45} />
      </mesh>
      {/* Karung pala Maluku di bawah papan */}
      {[-0.55, 0.05, 0.62].map((x, i) => (
        <mesh key={i} position={[x, 0.34, 0.35]} scale={[1.1, 0.85, 0.9]} castShadow receiveShadow>
          <sphereGeometry args={[0.36, 12, 10]} />
          <meshStandardMaterial color="#b89460" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
};

/** Kebun Tanam Paksa Tulip + Tumpukan Peti Keju "KE BATAVIA" */
export const KebunTulipKeju: React.FC<{ at?: V3; muncul?: number }> = ({ at = [1.8, 0, 0.9], muncul = 1 }) => {
  const texKeju = useMemo(
    () =>
      buatTeksturPapan(256, 128, "#b07c44", "#4a2c14", [
        { text: "KEJU EKSPOR", y: 44, size: 28, color: "#2a1608", bold: true },
        { text: "KE BATAVIA", y: 88, size: 26, color: "#8c1d18", bold: true },
      ]),
    [],
  );
  if (muncul <= 0.01) return null;
  const warnaTulip = ["#e63228", "#f5c426", "#f06824", "#e63228", "#f5c426"];
  return (
    <group position={at} scale={[muncul, muncul, muncul]}>
      {/* Bedengan tanah kebun tulip */}
      <Bev s={[2.6, 0.22, 1.35]} at={[-0.7, 0.11, 0]} c="#4e3422" r={0.05} rough={0.94} />
      {[-1.55, -1.12, -0.7, -0.28, 0.15].map((x, i) => (
        <group key={i}>
          {[-0.32, 0.32].map((z, j) => (
            <group key={j} position={[x, 0.22, z]}>
              <mesh position={[0, 0.22, 0]} castShadow>
                <cylinderGeometry args={[0.03, 0.035, 0.44, 6]} />
                <meshStandardMaterial color="#3c7a32" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.48, 0]} castShadow>
                <sphereGeometry args={[0.13, 8, 8]} />
                <meshStandardMaterial color={warnaTulip[(i + j) % warnaTulip.length]} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* Peti kayu ekspor + roda keju Gouda kuning */}
      <group position={[1.35, 0, -0.1]}>
        <Bev s={[1.05, 0.72, 0.85]} at={[0, 0.36, 0]} c="#a87640" r={0.04} rough={0.82} />
        <mesh position={[0, 0.38, 0.44]}>
          <planeGeometry args={[0.92, 0.46]} />
          <meshStandardMaterial map={texKeju} roughness={0.6} />
        </mesh>
        {/* 2 roda keju kuning khas Belanda di atas peti */}
        <mesh position={[-0.22, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.24, 14]} />
          <meshStandardMaterial color="#f5c636" roughness={0.45} />
        </mesh>
        <mesh position={[0.24, 0.84, 0.05]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.22, 14]} />
          <meshStandardMaterial color="#e8a620" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
};

/** Pos Ronda Jawa di sebelah kincir angin Belanda! */
export const PosRonda: React.FC<{ at?: V3; muncul?: number }> = ({ at = [4.9, 0, -0.1], muncul = 1 }) => {
  const texRonda = useMemo(
    () =>
      buatTeksturPapan(384, 112, "#1c4a2e", "#f4d03f", [
        { text: "POS RONDA AMSTERDAM", y: 58, size: 28, color: "#ffffff", bold: true },
      ]),
    [],
  );
  if (muncul <= 0.01) return null;
  return (
    <group position={at} scale={[muncul, muncul, muncul]}>
      {/* Lantai kayu panggung */}
      <Bev s={[2.1, 0.24, 1.7]} at={[0, 0.12, 0]} c="#7c502c" r={0.04} rough={0.84} />
      {/* 4 tiang bambu/kayu */}
      {[
        [-0.92, -0.72],
        [0.92, -0.72],
        [-0.92, 0.72],
        [0.92, 0.72],
      ].map(([x, z], i) => (
        <Bev key={i} s={[0.12, 2.25, 0.12]} at={[x, 1.24, z]} c="#9e7440" r={0.02} rough={0.82} />
      ))}
      {/* Atap limasan merah genteng */}
      <mesh position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.75, 0.95, 4]} />
        <meshStandardMaterial color="#b44228" roughness={0.78} />
      </mesh>
      {/* Kentongan gantung */}
      <mesh position={[0.72, 1.65, 0.62]} castShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.65, 10]} />
        <meshStandardMaterial color="#6a421e" roughness={0.8} />
      </mesh>
      {/* Papan POS RONDA AMSTERDAM */}
      <mesh position={[0, 2.22, 0.8]}>
        <planeGeometry args={[1.85, 0.52]} />
        <meshStandardMaterial map={texRonda} roughness={0.5} />
      </mesh>
    </group>
  );
};

/** Warung Tenda "PECEL LELE VAN AMSTERDAM" + spanduk khas + wajan soto/rendang */
export const WarungPecel: React.FC<{ at?: V3; muncul?: number }> = ({ at = [-5.4, 0, 0.5], muncul = 1 }) => {
  const texSpanduk = useMemo(
    () =>
      buatTeksturPapan(512, 220, "#f5d428", "#d42020", [
        { text: "PECEL LELE", y: 58, size: 50, color: "#c41818", bold: true },
        { text: "VAN AMSTERDAM", y: 118, size: 42, color: "#123468", bold: true },
        { text: "SOTO • RENDANG • SAMBAL TERASI", y: 176, size: 22, color: "#1c5a2c", bold: true },
      ]),
    [],
  );
  if (muncul <= 0.01) return null;
  return (
    <group position={at} scale={[muncul, muncul, muncul]}>
      {/* Tenda terpal biru-oranye khas pecel lele */}
      <Bev s={[2.9, 0.16, 2.0]} at={[0, 2.38, 0]} c="#1e64a8" r={0.04} rough={0.72} />
      {[-1.35, 1.35].map((x, i) => (
        <group key={i}>
          <Bev s={[0.1, 2.38, 0.1]} at={[x, 1.19, -0.9]} c="#666a70" rough={0.5} />
          <Bev s={[0.1, 2.38, 0.1]} at={[x, 1.19, 0.9]} c="#666a70" rough={0.5} />
        </group>
      ))}
      {/* Spanduk kuning-merah terang di atas */}
      <mesh position={[0, 2.02, 0.96]}>
        <planeGeometry args={[2.72, 1.05]} />
        <meshStandardMaterial map={texSpanduk} roughness={0.45} />
      </mesh>
      {/* Meja gerobak + wajan rendang/sambal */}
      <Bev s={[2.4, 0.88, 0.92]} at={[0, 0.44, 0.15]} c="#9c5a2e" r={0.04} rough={0.78} />
      <mesh position={[-0.35, 0.96, 0.15]} castShadow>
        <cylinderGeometry args={[0.38, 0.28, 0.18, 14]} />
        <meshStandardMaterial color="#2a2d34" roughness={0.35} metalness={0.7} />
      </mesh>
      {/* Mangkuk soto & piring rendang */}
      <mesh position={[0.45, 0.95, 0.25]} castShadow>
        <cylinderGeometry args={[0.18, 0.12, 0.12, 12]} />
        <meshStandardMaterial color="#f5f2e8" roughness={0.3} />
      </mesh>
      <mesh position={[0.45, 1.01, 0.25]}>
        <cylinderGeometry args={[0.15, 0.15, 0.04, 12]} />
        <meshStandardMaterial color="#c43818" roughness={0.4} />
      </mesh>
    </group>
  );
};

/** Spanduk Demo Warga Belanda: "BEBASIN RESEP RENDANG!" */
export const SpandukDemo: React.FC<{ at?: V3; muncul?: number; f: number }> = ({ at = [0.2, 2.15, 1.1], muncul = 0, f }) => {
  const tex = useMemo(
    () =>
      buatTeksturPapan(512, 160, "#fff8dc", "#d42020", [
        { text: "BEBASIN RESEP", y: 54, size: 42, color: "#c41818", bold: true },
        { text: "RENDANG & SAMBAL!", y: 112, size: 40, color: "#1c2434", bold: true },
      ]),
    [],
  );
  if (muncul <= 0.01) return null;
  const goyang = Math.sin(f * 0.22) * 0.08;
  return (
    <group position={[at[0], at[1] + Math.abs(Math.sin(f * 0.22)) * 0.1, at[2]]} rotation={[0, 0, goyang]} scale={[muncul, muncul, muncul]}>
      <Bev s={[0.08, 1.8, 0.08]} at={[-1.15, -0.65, 0]} c="#6a4420" rough={0.8} />
      <Bev s={[0.08, 1.8, 0.08]} at={[1.15, -0.65, 0]} c="#6a4420" rough={0.8} />
      <Bev s={[2.55, 0.86, 0.07]} at={[0, 0.18, 0]} c="#ffffff" r={0.02} rough={0.6} />
      <mesh position={[0, 0.18, 0.045]}>
        <planeGeometry args={[2.46, 0.78]} />
        <meshStandardMaterial map={tex} roughness={0.45} />
      </mesh>
    </group>
  );
};

/** Komposisi Dunia Lengkap Amsterdam × Nusantara */
export const DuniaIndoBelanda: React.FC<{
  f: number;
  jongHadir: number;
  koperasiOn: number;
  tulipOn: number;
  rondaOn: number;
  warungOn: number;
  demoOn: number;
}> = ({ f, jongHadir, koperasiOn, tulipOn, rondaOn, warungOn, demoOn }) => {
  return (
    <group>
      <Pemandangan
        f={f}
        pusat={[0, 0]}
        datar={28}
        kosong={[[-24, -15, 24, 14]]}
        rumput={1800}
        pohon={[
          { jenis: "tropis", at: [-14.5, 0, -1.5], scale: 1.1 },
          { jenis: "tropis", at: [14.0, 0, -1.0], scale: 1.15 },
          { jenis: "tropis", at: [-15.5, 0, 5.0], scale: 1.0 },
          { jenis: "tropis", at: [15.0, 0, 5.5], scale: 1.05 },
          { jenis: "tropis", at: [11.5, 0, -12.0], scale: 1.2 },
        ]}
      />
      <KanalAmsterdam f={f} />
      <DeretanRumahAmsterdam />
      <KapalJong f={f} hadir={jongHadir} />
      <KapalBelandaKecil f={f} />
      <KincirAngin f={f} />
      <PapanKoperasi muncul={koperasiOn} />
      <KebunTulipKeju muncul={tulipOn} />
      <PosRonda muncul={rondaOn} />
      <WarungPecel muncul={warungOn} />
      <SpandukDemo f={f} muncul={demoOn} />
    </group>
  );
};
