/* ================================================================== */
/* GENERATOR WARGA ACAK — figuran beragam untuk dunia ramai.            */
/*  - kepala putih khas "Hacker Gagal" (bawaan, 13 Des 2026 permintaan  */
/*    pengguna); kulit beragam hanya bila `kulit: true`                 */
/*  - umur: anak (kepala besar, badan pendek) / dewasa / lansia         */
/*    (rambut uban, bungkuk, kadang tongkat & kacamata)                 */
/*  - penutup kepala: hijab, peci, caping, topi, atau rambut            */
/* Tokoh UTAMA tetap berkepala putih khas "Hacker Gagal" (tanpa skin);  */
/* warga figuran memakai generator ini. Deterministik per `seed`.       */
/* ================================================================== */
import { KULIT, type RetroBuild, type RetroParams } from "./drawRetro";
import { KOSTUM, KOSTUM_LOKASI, pakaiKostum, type Lokasi, type NamaKostum } from "./kostum";
import type { AksItem, Motif } from "./pakaian";

const rng = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const pilih = <T,>(a: readonly T[], r: number): T => a[Math.min(a.length - 1, Math.floor(r * a.length))];

const KAOS = ["#d8483a", "#2f6db5", "#3c9a5a", "#e2a23a", "#8a4fb0", "#e06a8a", "#3aa0a8", "#f2f0e8", "#5a6170", "#c0622c", "#4a7c3a", "#284a7a"];
const CELANA = ["#2a3550", "#3a3a40", "#5a4a3a", "#26425e", "#6a5a48", "#1f2a3a"];
const HIJAB = ["#3f8a8c", "#c8506a", "#e8c8a0", "#2f4a7a", "#8a6ab0", "#f2ece0", "#6a8a4a", "#b0383a", "#20232a"];
const RAMBUT = ["#2a1a12", "#3a2418", "#1c1410", "#4a3020"];
const UBAN = ["#c8c4be", "#e2ded8", "#a8a49e"];

export type OpsiWarga = {
  /** true = warna kulit beragam (sawo matang → langsat); bawaan false = kepala putih khas */
  kulit?: boolean;
  /** paksa umur tertentu */
  umur?: "anak" | "dewasa" | "lansia";
  /** paksa jenis kelamin (mempengaruhi hijab/peci/rambut) */
  jk?: "l" | "p";
  /** peluang anak & lansia (bawaan 0,2 & 0,15) */
  pAnak?: number;
  pLansia?: number;
  /** lokasi adegan: sebagian warga memakai kostum profesi yang cocok (KOSTUM_LOKASI) */
  lokasi?: Lokasi;
  /** paksa kostum tertentu */
  kostum?: NamaKostum;
  /** peluang memakai kostum lokasi (bawaan 0,55) */
  pKostum?: number;
  /** false = tanpa aksesori/motif acak tambahan */
  hiasan?: boolean;
};

export type Warga = RetroParams & { jk: "l" | "p"; tinggi: number; tinggiBadan: number };

/**
 * Warga acak deterministik.
 *  `tinggi`      = tinggi kartu RetroCard (m), sama untuk semua umur (1,6–1,7): badan anak/lansia
 *                  sudah lebih pendek DI DALAM kanvas, jadi jangan diperkecil lagi.
 *  `tinggiBadan` = tinggi tubuh nyata (anak ±1,0, lansia ±1,45, dewasa ±1,6) untuk `halanganTokoh`.
 */
export const wargaAcak = (seed: number, o: OpsiWarga = {}): Warga => {
  const r = (k: number) => rng(seed * 13.37 + k * 7.1);
  const jk = o.jk ?? (r(1) < 0.5 ? "l" : "p");
  const umurR = r(2);
  const umur = o.umur ?? (umurR < (o.pAnak ?? 0.2) ? "anak" : umurR > 1 - (o.pLansia ?? 0.15) ? "lansia" : "dewasa");
  const skin = o.kulit === true ? pilih(Object.values(KULIT), r(3)) : undefined;
  const build: RetroBuild = umur === "anak" ? pilih(["kurus", "sedang"] as const, r(4)) : pilih(["kurus", "sedang", "sedang", "gendut", "pir", "kekar"] as const, r(4));
  const hairColor = umur === "lansia" ? pilih(UBAN, r(5)) : pilih(RAMBUT, r(5));
  const p: Warga = {
    jk, umur, skin, build, tinggi: 1.62 + r(6) * 0.08, tinggiBadan: umur === "anak" ? 1.0 : umur === "lansia" ? 1.45 : 1.55 + r(6) * 0.08,
    shirt: pilih(KAOS, r(7)), pants: pilih(CELANA, r(8)), pantsFrac: 0.22 + r(9) * 0.1,
    hairColor, look: (r(10) - 0.5) * 0.8, seed,
  };
  if (jk === "p") {
    // perempuan: dewasa/lansia sering berhijab, anak kadang
    const hijab = r(11) < (umur === "anak" ? 0.25 : 0.6);
    if (hijab) { p.hat = "hijab"; p.hatColor = pilih(HIJAB, r(12)); }
    else p.hair = pilih(["bob", "bun", "bob"] as const, r(12));
  } else {
    const h = r(11);
    if (umur === "lansia") { p.hat = h < 0.55 ? "peci" : h < 0.75 ? "caping" : "none"; p.hair = pilih(["bald", "flat", "cap"] as const, r(12)); }
    else if (umur === "anak") { p.hat = h < 0.15 ? "peci" : h < 0.3 ? "cap" : "none"; p.hair = pilih(["cap", "side", "flat"] as const, r(12)); }
    else { p.hat = h < 0.22 ? "peci" : h < 0.32 ? "cap" : h < 0.38 ? "caping" : "none"; p.hair = pilih(["cap", "side", "flat", "bald"] as const, r(12)); if (r(13) < 0.2) p.mustache = true; }
    if (p.hat === "cap") p.hatColor = pilih(["#c0392b", "#2f6db5", "#3a3a40", "#e2a23a"] as const, r(14));
    if (p.hat === "caping") p.hatColor = "#d9b878";
  }
  if (umur === "lansia") {
    if (r(15) < 0.6) { p.tongkat = "#8a5a32"; p.armR = [10, -14]; }
    if (r(16) < 0.45) p.glasses = "round";
    if (jk === "l" && r(17) < 0.4) p.collar = true;
  }
  if (umur === "dewasa" && jk === "l" && r(18) < 0.25) { p.collar = true; p.buttons = true; }
  // hiasan acak: motif kain & aksesori kecil sehari-hari
  if (o.hiasan !== false) {
    if (r(19) < 0.3) p.motif = pilih(["garis", "kotak", "bunga", "batik", "garis"] as Motif[], r(20));
    const aks: AksItem[] = [];
    if (umur !== "anak" && r(21) < 0.25) aks.push("jamTangan");
    if (r(22) < 0.12) aks.push(umur === "anak" ? "ransel" : "tasSelempang");
    if (umur === "dewasa" && r(23) < 0.06) aks.push("kacamataHitam");
    if (r(24) < 0.05) aks.push("masker");
    if (r(25) < 0.3) aks.push({ jenis: "sandal", warna: pilih(["#2f6db5", "#c0392b", "#3a3a40", "#3c9a5a"], r(26)) });
    if (jk === "p" && umur !== "anak" && r(27) < 0.25) aks.push("gelang");
    if (aks.length) p.aksesori = aks;
  }
  // kostum profesi sesuai lokasi/cerita
  let kos = o.kostum;
  if (!kos && o.lokasi && r(28) < (o.pKostum ?? 0.55)) {
    const cocok = KOSTUM_LOKASI[o.lokasi].filter((k) => Boolean(KOSTUM[k].anak) === (umur === "anak"));
    if (cocok.length) kos = pilih(cocok, r(29));
  }
  if (kos) {
    return pakaiKostum(p, kos);
  }
  return p;
};

/** n warga acak berurutan dari `seed0` (kerumunan). */
export const kerumunanWarga = (n: number, seed0 = 1, o: OpsiWarga = {}): Warga[] => Array.from({ length: n }, (_, i) => wargaAcak(seed0 + i, o));
