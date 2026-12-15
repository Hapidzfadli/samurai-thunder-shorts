/* ================================================================== */
/* DUNIA 3D & PROPERTI KHUSUS "NYAMUK HILANG" v2 (semua ber-bevel!)    */
/* Interior Kamar Tidur (bukan luar rumah!), Raket Nyamuk, Nyamuk 3D,  */
/* Monster Serangga RAKSASA (4-5m), Kolam Ikan, Bunga Liar, Burung +   */
/* Kelelawar, dan Papan Data Diegetik 3D.                              */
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

/** Interior Kamar Tidur 3D lengkap (dinding, lantai kayu, jendela malam berbintang,
 *  ranjang kayu, kasur, bantal, selimut yang bisa menutupi/tersibak, lampu nakas, jam, poster). */
export const KamarTidur: React.FC<{
  position: Vec3;
  f: number;
  selimutTutup: boolean;
}> = ({ position, f, selimutTutup }) => {
  const posterTex = useMemo(
    () =>
      kanvas(256, 320, (c, W, H) => {
        c.fillStyle = "#1f3354";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#f7d463";
        c.beginPath();
        c.arc(W * 0.5, H * 0.36, 48, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#1f3354";
        c.beginPath();
        c.arc(W * 0.62, H * 0.31, 42, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffffff";
        c.font = "900 32px Arial, sans-serif";
        c.textAlign = "center";
        c.fillText("TIM TIDUR", W / 2, H * 0.78);
        c.font = "700 20px Arial, sans-serif";
        c.fillStyle = "#9fd3ff";
        c.fillText("8 JAM / MALAM", W / 2, H * 0.9);
      }),
    []
  );
  const jamTex = useMemo(
    () =>
      kanvas(256, 256, (c, W, H) => {
        c.fillStyle = "#fff8eb";
        c.beginPath();
        c.arc(W / 2, H / 2, 118, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#4b3624";
        c.lineWidth = 14;
        c.stroke();
        c.strokeStyle = "#222";
        c.lineWidth = 10;
        c.beginPath();
        c.moveTo(W / 2, H / 2);
        c.lineTo(W / 2, H / 2 - 64);
        c.moveTo(W / 2, H / 2);
        c.lineTo(W / 2 + 48, H / 2 + 12);
        c.stroke();
      }),
    []
  );
  const bintangTex = useMemo(
    () =>
      kanvas(384, 320, (c, W, H) => {
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, "#0b1430");
        g.addColorStop(1, "#1e325c");
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        // bulan sabit hangat
        c.fillStyle = "#ffe89a";
        c.beginPath();
        c.arc(W * 0.72, H * 0.28, 34, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#101e42";
        c.beginPath();
        c.arc(W * 0.78, H * 0.24, 30, 0, Math.PI * 2);
        c.fill();
        // bintang
        c.fillStyle = "#fff8dc";
        for (let i = 0; i < 42; i++) {
          const x = ((i * 83 + 19) % 360) + 12;
          const y = ((i * 59 + 11) % 210) + 12;
          const r = i % 5 === 0 ? 3.2 : 1.8;
          c.beginPath();
          c.arc(x, y, r, 0, Math.PI * 2);
          c.fill();
        }
        // siluet atap rumah & pohon malam di luar jendela
        c.fillStyle = "#0a1020";
        c.fillRect(0, H * 0.78, W, H * 0.22);
        c.beginPath();
        c.moveTo(20, H * 0.78);
        c.lineTo(95, H * 0.58);
        c.lineTo(170, H * 0.78);
        c.fill();
        c.beginPath();
        c.arc(280, H * 0.74, 46, 0, Math.PI * 2);
        c.fill();
      }),
    []
  );

  // Napas pelan di selimut saat tokoh tidur nyenyak
  const napas = selimutTutup ? Math.sin(f * 0.14) * 0.018 : 0;

  return (
    <group position={position}>
      {/* Lantai kayu kamar tidur */}
      <Bev s={[7.0, 0.12, 7.0]} at={[0, 0.02, 0]} c="#9b6e44" r={0.01} rough={0.72} />
      {/* Karpet lembut di depan ranjang */}
      <Bev s={[2.8, 0.03, 1.55]} at={[-0.2, 0.095, 0.45]} c="#476c8c" r={0.015} rough={0.92} />

      {/* Dinding belakang, kiri, kanan, plafon */}
      <Bev s={[7.0, 3.6, 0.18]} at={[0, 1.8, -3.1]} c="#efe3cf" r={0.01} rough={0.88} />
      <Bev s={[0.18, 3.6, 7.0]} at={[-3.4, 1.8, 0]} c="#e4d6be" r={0.01} rough={0.88} />
      <Bev s={[0.18, 3.6, 7.0]} at={[3.4, 1.8, 0]} c="#e4d6be" r={0.01} rough={0.88} />
      <Bev s={[7.0, 0.16, 7.0]} at={[0, 3.55, 0]} c="#f5efe2" r={0.01} rough={0.9} />
      {/* Lis kayu bawah dinding */}
      <Bev s={[6.8, 0.16, 0.05]} at={[0, 0.14, -2.99]} c="#6d4a2c" r={0.01} rough={0.75} />

      {/* Jendela malam berbintang di dinding belakang (tengah-kanan) */}
      <group position={[0.45, 2.02, -2.97]}>
        <Bev s={[1.85, 1.32, 0.08]} at={[0, 0, 0]} c="#6b482a" r={0.02} rough={0.75} />
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[1.64, 1.12]} />
          <meshBasicMaterial map={bintangTex} />
        </mesh>
        {/* palang kusen jendela */}
        <Bev s={[0.06, 1.16, 0.04]} at={[0, 0, 0.055]} c="#6b482a" r={0.01} rough={0.75} />
        <Bev s={[1.68, 0.06, 0.04]} at={[0, 0, 0.055]} c="#6b482a" r={0.01} rough={0.75} />
        {/* gorden kiri & kanan */}
        <Bev s={[0.32, 1.56, 0.09]} at={[-0.95, -0.06, 0.08]} c="#3d5f82" r={0.03} rough={0.9} />
        <Bev s={[0.32, 1.56, 0.09]} at={[0.95, -0.06, 0.08]} c="#3d5f82" r={0.03} rough={0.9} />
        <Bev s={[2.35, 0.05, 0.05]} at={[0, 0.74, 0.1]} c="#4a3524" r={0.01} rough={0.6} />
      </group>

      {/* Poster & Jam Dinding di dinding belakang kiri */}
      <group position={[-1.45, 2.15, -2.98]}>
        <Bev s={[0.72, 0.9, 0.04]} at={[0, 0, 0]} c="#3d2b1c" r={0.01} rough={0.7} />
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[0.64, 0.82]} />
          <meshStandardMaterial map={posterTex} roughness={0.6} />
        </mesh>
      </group>
      <mesh position={[-2.35, 2.35, -2.97]}>
        <circleGeometry args={[0.24, 24]} />
        <meshStandardMaterial map={jamTex} roughness={0.5} />
      </mesh>

      {/* Ranjang Kayu Besar di Tengah-Kiri (sejajar sumbu X: kepala di kiri, kaki di kanan) */}
      <group position={[-0.35, 0.08, -1.25]}>
        {/* rangka ranjang */}
        <Bev s={[2.35, 0.24, 1.38]} at={[0, 0.34, 0]} c="#7c4e29" r={0.03} rough={0.74} />
        {/* headboard di ujung kiri */}
        <Bev s={[0.14, 1.28, 1.44]} at={[-1.16, 0.64, 0]} c="#683f20" r={0.035} rough={0.72} />
        {/* footboard rendah di ujung kanan */}
        <Bev s={[0.12, 0.62, 1.42]} at={[1.16, 0.31, 0]} c="#683f20" r={0.03} rough={0.74} />
        {/* 4 kaki ranjang */}
        {[[-1.08, -0.6], [1.08, -0.6], [-1.08, 0.6], [1.08, 0.6]].map(([x, z], i) => (
          <Bev key={i} s={[0.12, 0.24, 0.12]} at={[x, 0.12, z]} c="#543218" r={0.02} rough={0.8} />
        ))}
        {/* kasur empuk */}
        <Bev s={[2.16, 0.24, 1.26]} at={[0, 0.56, 0]} c="#f5efe2" r={0.06} rough={0.88} />
        {/* sprei biru lembut */}
        <Bev s={[2.18, 0.14, 1.28]} at={[0, 0.62, 0]} c="#6ea2c4" r={0.05} rough={0.9} />
        {/* bantal putih empuk di kiri (tempat kepala tokoh!) */}
        <Bev s={[0.48, 0.19, 0.78]} at={[-0.78, 0.75, -0.04]} c="#ffffff" r={0.08} rough={0.86} />
        {/* guling di sisi belakang */}
        <mesh position={[0.18, 0.75, -0.44]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.11, 0.78, 8, 12]} />
          <meshStandardMaterial color="#e8eef5" roughness={0.88} />
        </mesh>
        {/* SELIMUT: menutupi badan tokoh dari dada ke kaki saat tidur, menyisakan kepala & wajah jelas di bantal! */}
        {selimutTutup ? (
          <group position={[0.48, 0.86 + napas, 0.16]}>
            {/* badan selimut tebal menutupi tubuh dari dada sampai kaki */}
            <Bev s={[1.24, 0.44 + napas, 1.18]} at={[0, 0, 0]} c="#2d5f94" r={0.12} rough={0.86} />
            {/* lipatan putih atas selimut di dada/leher */}
            <Bev s={[0.22, 0.46 + napas, 1.2]} at={[-0.56, 0.01, 0]} c="#edf4fc" r={0.08} rough={0.85} />
            {/* lipatan samping selimut turun ke sisi depan kasur */}
            <Bev s={[1.22, 0.42, 0.1]} at={[0, -0.24, 0.56]} c="#265282" r={0.04} rough={0.88} />
          </group>
        ) : (
          <group position={[0.72, 0.76, 0.12]} rotation={[0.08, -0.22, -0.12]}>
            {/* selimut tersibak kusut di ujung kanan karena tokoh baru melompat bangun */}
            <Bev s={[0.68, 0.22, 1.12]} at={[0, 0, 0]} c="#2d5f94" r={0.08} rough={0.88} />
            <Bev s={[0.18, 0.23, 1.1]} at={[-0.3, 0.02, 0]} c="#edf4fc" r={0.06} rough={0.86} />
          </group>
        )}
      </group>

      {/* Meja Nakas + Lampu Tidur Hangat di kanan ranjang */}
      <group position={[1.42, 0.08, -1.65]}>
        <Bev s={[0.62, 0.62, 0.56]} at={[0, 0.31, 0]} c="#7d502b" r={0.03} rough={0.75} />
        <Bev s={[0.5, 0.18, 0.04]} at={[0, 0.44, 0.28]} c="#916038" r={0.015} rough={0.75} />
        <Bev s={[0.5, 0.18, 0.04]} at={[0, 0.2, 0.28]} c="#916038" r={0.015} rough={0.75} />
        {/* lampu tidur meja */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.2, 12]} />
          <meshStandardMaterial color="#3c4654" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.96, 0]}>
          <cylinderGeometry args={[0.13, 0.21, 0.28, 16]} />
          <meshStandardMaterial color="#ffe4a3" emissive="#ffb948" emissiveIntensity={1.4} roughness={0.4} />
        </mesh>
        {/* cahaya hangat lampu tidur */}
        <pointLight position={[0, 1.05, 0.25]} color="#ffd082" intensity={6.5} distance={9} decay={1.6} />
      </group>

      {/* Lemari / rak kecil di kiri belakang */}
      <group position={[-2.55, 0.08, -1.85]}>
        <Bev s={[0.92, 1.65, 0.58]} at={[0, 0.825, 0]} c="#784d2a" r={0.03} rough={0.78} />
        <Bev s={[0.8, 0.05, 0.5]} at={[0, 1.67, 0]} c="#623d1e" r={0.015} rough={0.75} />
      </group>

      {/* Lampu plafon lembut supaya interior tidak terlalu gelap */}
      <pointLight position={[0, 3.1, 0.6]} color="#ffe2b5" intensity={3.2} distance={11} decay={1.5} />
    </group>
  );
};

/** Raket nyamuk listrik 3D ber-bevel (running gag: dibuang ke sampah → diambil lagi!) */
export const RaketNyamuk: React.FC<{
  position: Vec3;
  rotation?: Vec3;
  scale?: number;
  daun?: boolean;
}> = ({ position, rotation = [0, 0, 0], scale = 1, daun = false }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, 0.14, 0]} castShadow>
      <cylinderGeometry args={[0.024, 0.028, 0.28, 12]} />
      <meshStandardMaterial color="#e04a32" roughness={0.35} />
    </mesh>
    <Bev s={[0.034, 0.05, 0.02]} at={[0, 0.16, 0.024]} c="#ffe04a" r={0.006} rough={0.3} />
    <mesh position={[0, 0.31, 0]} castShadow>
      <cylinderGeometry args={[0.018, 0.022, 0.08, 10]} />
      <meshStandardMaterial color="#2a2e36" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.49, 0]} scale={[0.82, 1.05, 1]} castShadow>
      <torusGeometry args={[0.15, 0.016, 10, 24]} />
      <meshStandardMaterial color="#e04a32" roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.49, 0]} scale={[0.8, 1.02, 1]}>
      <circleGeometry args={[0.142, 20]} />
      <meshStandardMaterial color="#cfd6de" metalness={0.65} roughness={0.25} wireframe />
    </mesh>
    {daun && (
      <group position={[0.07, 0.56, 0.015]} rotation={[0.2, 0.3, -0.5]}>
        <mesh scale={[1.4, 0.7, 0.15]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#5c9e38" roughness={0.75} />
        </mesh>
      </group>
    )}
  </group>
);

/** Seekor nyamuk stylized (mini di kamar & makro di bunga) */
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
      <mesh rotation={[0, 0, Math.PI / 2 - 0.15]} castShadow>
        <capsuleGeometry args={[0.034, 0.13, 6, 10]} />
        <meshStandardMaterial color={jantan ? "#4b5a36" : "#242228"} roughness={0.45} />
      </mesh>
      <mesh position={[0.095, 0.02, 0]}>
        <sphereGeometry args={[0.038, 10, 10]} />
        <meshStandardMaterial color="#1d1b20" roughness={0.4} />
      </mesh>
      <mesh position={[0.16, 0.0, 0]} rotation={[0, 0, -Math.PI / 2 - 0.2]}>
        <coneGeometry args={[0.009, 0.1, 6]} />
        <meshStandardMaterial color={jantan ? "#e6c44a" : "#c82828"} roughness={0.35} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.01, 0.048, s * 0.065]} rotation={[s * (0.4 + flap), 0, -0.15]} scale={[1.6, 0.08, 0.65]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#e8f2ff" transparent opacity={0.68} roughness={0.15} />
        </mesh>
      ))}
    </group>
  );
};

/** MONSTER SERANGGA PENGGIGIT RAKSASA!
 *  Skala bawaan ~2.8m panjang × 3.2m bentang sayap (dengan scale=1.5..1.8 → 4.5-5m,
 *  setinggi rumah 2 lantai!). Dilengkapi abdomen belang oranye-merah, mata merah menyala,
 *  alis garang, belalai penggigit tajam, 6 kaki berbuku panjang, sayap raksasa berurat,
 *  dan bayangan gelap raksasa di tanah. */
export const MonsterSerangga: React.FC<{
  position: Vec3;
  rotY?: number;
  f: number;
  seed?: number;
  scale?: number;
  groundY?: number;
}> = ({ position, rotY = 0, f, seed = 0, scale = 1, groundY = 0.03 }) => {
  const flap = Math.sin(f * 1.9 + seed * 2.1) * 0.58;
  const bob = Math.sin(f * 0.24 + seed) * 0.14;
  const legWig = Math.sin(f * 0.45 + seed) * 0.15;
  const curY = position[1] + bob;

  return (
    <group>
      {/* Bayangan raksasa gelap di tanah tepat di bawah monster! */}
      <mesh position={[position[0], groundY, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.55 * scale, 28]} />
        <meshBasicMaterial color="#120d16" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      <group position={[position[0], curY, position[2]]} rotation={[0, rotY, 0]} scale={scale}>
        {/* Abdomen belakang besar bersegmen belang hitam-oranye-merah */}
        <mesh position={[-0.75, -0.14, 0]} rotation={[0, 0, Math.PI / 2 + 0.26]} castShadow>
          <capsuleGeometry args={[0.38, 0.85, 10, 16]} />
          <meshStandardMaterial color="#241e26" roughness={0.38} />
        </mesh>
        {[-0.42, -0.72, -1.02].map((x, idx) => (
          <mesh key={idx} position={[x, -0.06 - idx * 0.09, 0]} rotation={[0, Math.PI / 2, 0.26]}>
            <torusGeometry args={[0.36 - idx * 0.035, 0.065, 10, 20]} />
            <meshStandardMaterial color={idx === 1 ? "#ff4a2a" : "#f58a1f"} emissive="#661c00" emissiveIntensity={0.25} roughness={0.32} />
          </mesh>
        ))}
        {/* Sengat ekor tajam */}
        <mesh position={[-1.38, -0.34, 0]} rotation={[0, 0, Math.PI / 2 + 0.35]} castShadow>
          <coneGeometry args={[0.11, 0.42, 8]} />
          <meshStandardMaterial color="#181218" metalness={0.5} roughness={0.25} />
        </mesh>

        {/* Dada / Thorax berotot */}
        <mesh position={[0.12, 0.08, 0]} scale={[1.15, 0.96, 0.95]} castShadow>
          <sphereGeometry args={[0.46, 16, 14]} />
          <meshStandardMaterial color="#342d3b" roughness={0.42} />
        </mesh>
        {/* Punggung duri/cangkang */}
        <mesh position={[0.08, 0.48, 0]} rotation={[0, 0, -0.25]}>
          <coneGeometry args={[0.16, 0.36, 8]} />
          <meshStandardMaterial color="#d94626" roughness={0.4} />
        </mesh>

        {/* Kepala monster besar */}
        <mesh position={[0.72, 0.12, 0]} castShadow>
          <sphereGeometry args={[0.36, 16, 14]} />
          <meshStandardMaterial color="#211c26" roughness={0.38} />
        </mesh>
        {/* 2 Mata Majemuk Merah Menyala BESAR + Alis Garang */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0.92, 0.22, s * 0.21]}>
              <sphereGeometry args={[0.17, 14, 12]} />
              <meshStandardMaterial color="#ff2420" emissive="#ff1a10" emissiveIntensity={1.15} roughness={0.14} />
            </mesh>
            {/* kilau mata */}
            <mesh position={[1.05, 0.28, s * 0.24]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshBasicMaterial color="#fff4cc" />
            </mesh>
            {/* alis hitam marah tebal */}
            <Bev s={[0.26, 0.065, 0.14]} at={[0.92, 0.4, s * 0.19]} rot={[s * 0.2, 0, -0.35]} c="#120e16" r={0.015} rough={0.5} />
            {/* antena melengkung */}
            <mesh position={[0.92, 0.48, s * 0.12]} rotation={[s * 0.35, 0, -0.6]}>
              <cylinderGeometry args={[0.018, 0.03, 0.48, 8]} />
              <meshStandardMaterial color="#1a1620" roughness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Belalai / Moncong Penggigit RAKSASA tajam mengilap + taring samping */}
        <mesh position={[1.38, -0.08, 0]} rotation={[0, 0, -Math.PI / 2 - 0.28]} castShadow>
          <coneGeometry args={[0.095, 0.85, 10]} />
          <meshStandardMaterial color="#1c1822" metalness={0.55} roughness={0.22} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[1.08, -0.08, s * 0.16]} rotation={[s * 0.25, 0, -Math.PI / 2 - 0.45]}>
            <coneGeometry args={[0.045, 0.28, 8]} />
            <meshStandardMaterial color="#e8ded0" roughness={0.3} />
          </mesh>
        ))}

        {/* 6 Kaki Serangga Berbuku Panjang menggantung ke bawah */}
        {[-0.18, 0.12, 0.42].map((x, idx) =>
          [-1, 1].map((s) => (
            <group key={`${idx}-${s}`} position={[x, -0.22, s * 0.32]} rotation={[s * (0.28 + legWig * (idx % 2 ? 1 : -1)), 0, -0.15 + idx * 0.12]}>
              <mesh position={[0, -0.28, s * 0.12]} rotation={[s * 0.35, 0, 0]} castShadow>
                <cylinderGeometry args={[0.036, 0.028, 0.62, 8]} />
                <meshStandardMaterial color="#221c28" roughness={0.45} />
              </mesh>
              <mesh position={[0.06, -0.68, s * 0.26]} rotation={[s * -0.22, 0, 0.22]} castShadow>
                <cylinderGeometry args={[0.026, 0.015, 0.56, 8]} />
                <meshStandardMaterial color="#1a1520" roughness={0.45} />
              </mesh>
            </group>
          ))
        )}

        {/* Sepasang Sayap Raksasa Transparan Berurat (bentang lebar dramatis!) */}
        {[-1, 1].map((s) => (
          <group key={s} position={[0.06, 0.38, s * 0.32]} rotation={[s * (0.28 + flap), -s * 0.24, -0.08]}>
            {/* sayap utama depan */}
            <mesh position={[-0.15, 0, s * 0.88]} scale={[1.15, 0.04, 2.05]}>
              <sphereGeometry args={[0.64, 14, 10]} />
              <meshStandardMaterial color="#d8ecff" transparent opacity={0.62} roughness={0.14} metalness={0.12} />
            </mesh>
            {/* tulang rangka depan sayap */}
            <mesh position={[0.25, 0.02, s * 0.85]} rotation={[Math.PI / 2, 0, -s * 0.18]}>
              <cylinderGeometry args={[0.028, 0.016, 1.75, 8]} />
              <meshStandardMaterial color="#3c4b5c" roughness={0.4} />
            </mesh>
            {/* sayap belakang sekunder */}
            <mesh position={[-0.58, -0.04, s * 0.52]} scale={[0.9, 0.035, 1.35]}>
              <sphereGeometry args={[0.45, 10, 8]} />
              <meshStandardMaterial color="#c4e0ff" transparent opacity={0.5} roughness={0.18} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[1.28, 0.96, 1]}>
        <circleGeometry args={[2.0, 28]} />
        <meshStandardMaterial color="#4a3e2c" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} scale={[1.25, 0.94, 1]} receiveShadow>
        <circleGeometry args={[1.95, 28]} />
        <meshStandardMaterial color={sepi ? "#3b5e68" : "#2f7a8a"} roughness={0.14} metalness={0.2} transparent opacity={0.82} />
      </mesh>
      {batu.map((b, i) => (
        <mesh key={i} position={[b.x, b.sy * 0.65, b.z]} scale={[b.sx, b.sy, b.sx * 0.85]} castShadow receiveShadow>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={b.c} roughness={0.85} />
        </mesh>
      ))}
      {[-0.75, 0.15, 0.85].map((x, i) => {
        const y = 0.12 + Math.sin(f * 0.12 + i * 2) * 0.03;
        return (
          <group key={i} position={[x, y, (i - 1) * 0.55]} rotation={[0, f * 0.02 + i, 0]}>
            <mesh scale={[1.5, 0.8, 0.6]} castShadow>
              <sphereGeometry args={[0.15, 10, 8]} />
              <meshStandardMaterial color={i === 1 ? "#f07c2a" : "#e6a83a"} roughness={0.3} />
            </mesh>
            <mesh position={[-0.23, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.095, 0.15, 6]} />
              <meshStandardMaterial color="#f07c2a" roughness={0.35} />
            </mesh>
          </group>
        );
      })}
      <group position={[1.85, 0.35, 1.1]} rotation={[0, -2.3, 0]}>
        <mesh scale={[1.15, 0.85, 1]} castShadow>
          <sphereGeometry args={[0.19, 10, 10]} />
          <meshStandardMaterial color="#4f9a38" roughness={0.45} />
        </mesh>
        {[-0.075, 0.075].map((z, i) => (
          <mesh key={i} position={[0.09, 0.13, z]}>
            <sphereGeometry args={[0.052, 8, 8]} />
            <meshStandardMaterial color="#f4f2d0" roughness={0.2} />
          </mesh>
        ))}
      </group>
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
            <group position={[0, h, 0]}>
              <mesh>
                <sphereGeometry args={[0.068, 8, 8]} />
                <meshStandardMaterial color="#f5d042" roughness={0.5} />
              </mesh>
              {[0, 1, 2, 3, 4].map((k) => {
                const a = (k / 5) * Math.PI * 2;
                return (
                  <mesh key={k} position={[Math.cos(a) * 0.115, -layu * 0.05, Math.sin(a) * 0.115]} scale={[1.2, 0.45, 0.9]}>
                    <sphereGeometry args={[0.072, 8, 6]} />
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
    <mesh position={[0, 1.35, 0]} castShadow>
      <cylinderGeometry args={[0.065, 0.08, 2.7, 10]} />
      <meshStandardMaterial color="#6e4b2c" roughness={0.85} />
    </mesh>
    <mesh position={[0, 2.55, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.042, 0.042, 2.6, 10]} />
      <meshStandardMaterial color="#7d5634" roughness={0.85} />
    </mesh>
    {/* 3 burung lesu di atas palang */}
    {[-0.85, 0.0, 0.85].map((x, i) => {
      const nod = Math.sin(f * 0.07 + i * 2) * 0.1;
      return (
        <group key={i} position={[x, 2.7, 0]} rotation={[0.18 + nod, 0, 0]}>
          <mesh scale={[0.95, 1.18, 0.95]} castShadow>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color={["#5b7aa8", "#c87a42", "#4e5664"][i]} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.18, 0.04]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color={["#4a6894", "#b46834", "#3d4450"][i]} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.17, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.038, 0.1, 6]} />
            <meshStandardMaterial color="#f0b83a" roughness={0.4} />
          </mesh>
        </group>
      );
    })}
    {/* 2 kelelawar menggantung terbalik di bawah palang */}
    {[-0.44, 0.44].map((x, i) => {
      const sway = Math.sin(f * 0.09 + i * 2.5) * 0.08;
      return (
        <group key={i} position={[x, 2.34, 0.02]} rotation={[0, 0, sway]}>
          <mesh scale={[0.75, 1.25, 0.65]} castShadow>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial color="#2a2634" roughness={0.7} />
          </mesh>
          {/* telinga runcing di bawah (karena terbalik!) */}
          {[-0.05, 0.05].map((ex, j) => (
            <mesh key={j} position={[ex, -0.18, 0.02]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.028, 0.08, 6]} />
              <meshStandardMaterial color="#2a2634" roughness={0.7} />
            </mesh>
          ))}
          {/* mata kuning kecil */}
          {[-0.035, 0.035].map((ex, j) => (
            <mesh key={j} position={[ex, -0.1, 0.085]}>
              <sphereGeometry args={[0.018, 6, 6]} />
              <meshBasicMaterial color="#ffe266" />
            </mesh>
          ))}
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
