/* ================================================================== */
/* SUMUR LILIN — pemeran gaya Retro (mesin drawRetro, seperti Hacker   */
/* Gagal): 4 tampak (depan, ¾, samping kiri/kanan, belakang) dipilih   */
/* otomatis dari arah hadap tokoh terhadap kamera, ekspresi faceAt,    */
/* gerak hidup bodyAt, pose aksi dari nama lembar sprite lama.         */
/*  Raka : pemuda kampung — kaos oblong mustard bertambal, handuk leher,*/
/*         rambut acak, celana zaitun, sandal jepit.                   */
/*  Karso: sesepuh penjaga sumur — udeng batik, uban, kumis abu,       */
/*         kerut, baju lurik abu-biru, celana hitam, sandal, gulungan  */
/*         tali di bahu.                                               */
/*  Bu Ijah: daster bunga, sanggul · Pak RT: peci, batik, sarung kotak */
/*  · pemuda tani: caping, kaos biru, sandal.                          */
/* ================================================================== */
import type { RetroExpr, RetroParams } from "../../characters/drawRetro";
import { bodyAt } from "../../characters/bodyLife";
import { faceAt, type Mood } from "../../characters/faceLife";
import { walkFront, walkSide } from "../../characters/retroMotion";
import type { Hewan } from "../uji-acuan/hewan2d";

export const RAKA: RetroParams = {
  build: "sedang", shirt: "#d9a22a", pants: "#5f6d36", pantsFrac: 0.2, hair: "cap", hairColor: "#1d1511",
  towel: "#f6f2e8", patch: "#a8741c", sandal: "#2f2f33", skin: "#e3ab7c", expr: "datar",
};
export const KARSO: RetroParams = {
  build: "kurus", shirt: "#5d6f86", motif: { kind: "lurik", col: "#4a5a6e" }, pants: "#26231f", pantsFrac: 0.24, lapel: "#ece6d6",
  hair: "bald", hairColor: "#bdb8b0", mustache: true, wrinkles: true, hat: "udeng", hatColor: "#6e3c1c", coil: "#c09a5c",
  sandal: "#5a3c22", skin: "#c98d5e", buttons: true, expr: "datar",
};
export const IJAH: RetroParams = {
  build: "pir", shirt: "#ea6a8c", motif: { kind: "bunga", col: "#ffe27a" }, hair: "bun", hairColor: "#2a1a12",
  sandal: "#c84a3a", skin: "#ecbc94", expr: "datar",
};
export const RT: RetroParams = {
  build: "gendut", shirt: "#9a4a22", motif: { kind: "batik", col: "#f0b040" }, pants: "#2f7a62", pantsFrac: 0.34, pantsMotif: "kotak",
  hat: "cap", hatColor: "#1c1a1e", hair: "flat", hairColor: "#241810", mustache: true, sandal: "#5a3a22", skin: "#d8a070", expr: "datar",
};
export const PEMUDA: RetroParams = {
  build: "kurus", shirt: "#4f87b8", motif: { kind: "lurik", col: "#3d6f9c" }, pants: "#2f3138", pantsFrac: 0.18,
  hat: "caping", hatColor: "#d8b064", hair: "flat", hairColor: "#221812", sandal: "#2a2a2a", skin: "#d89a66", expr: "datar",
};
/** tinggi kartu (m) per tokoh — tinggi badan nyata ±1,55–1,7 m */
export const TINGGI: Record<string, number> = { raka: 1.9, karso: 1.78, ijah: 1.8, rt: 1.88, dimas: 1.85 };
export const KAMBING: Hewan = { jenis: "kambing", warna: "#f1e8d6", belang: "#8a5a32" };
export const AYAM: Hewan = { jenis: "ayam", warna: "#c8682a" };

type A2 = [number, number];
export type HasilRetro = { p: RetroParams; h: number; tali: boolean; siapa: string } | { hewan: Hewan; rotY?: number } | null;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * n = nama frame lembar sprite lama (mis. "raka_jalan_depan3"),
 * hadap = arah hadap/gerak tokoh di dunia (rad, atan2(dx,dz)); undefined = menghadap kamera,
 * keKam = arah dari tokoh ke kamera (rad), sisiCahaya = +1 bila matahari dari kanan layar.
 */
export function retroDari(n: string, f: number, hadap: number | undefined, keKam: number, sisiCahaya: 1 | -1, bicara = false): HasilRetro {
  const m = /^([a-z]+)_(.*?)(\d)$/.exec(n);
  if (!m) return null;
  const [, siapa, aksiNama, nomor] = m;
  const i = +nomor;
  if (siapa === "kambing") return { hewan: { ...KAMBING, walk: -1, mbek: f % 120 < 10 ? 0.6 : 0 }, rotY: hadap };
  if (siapa === "ayam") return { hewan: { ...AYAM, walk: f % 60 < 30 ? f * 0.45 : -1 }, rotY: hadap };
  const dasar = siapa === "raka" ? RAKA : siapa === "karso" ? KARSO : siapa === "ijah" ? IJAH : siapa === "rt" ? RT : siapa === "dimas" ? PEMUDA : null;
  if (!dasar) return null;
  const seed = siapa.length * 7 + (siapa === "karso" ? 3 : 0);
  const aksi = aksiNama === "jalan_depan" || aksiNama === "jalan_belakang" ? "jalan" : aksiNama;

  // ---- pilih tampak: depan / ¾ / samping / belakang dari arah hadap vs kamera
  const rel = hadap === undefined ? 0 : wrap(hadap - keKam);
  const ar = Math.abs(rel), kanan = Math.sin(rel) >= 0;
  type Tampak = "depan" | "tiga" | "samping" | "belakang";
  let tampak: Tampak = ar < 0.35 ? "depan" : ar < 0.85 ? "tiga" : ar < 2.3 ? "samping" : "belakang";
  const paksaDepan = ["turun_tali", "naik_tali", "lemas", "ditarik"].includes(aksi);
  const sukaSamping = ["batuk", "turunkan_lilin", "tarik_tali", "buka_papan", "tutup_papan"].includes(aksi);
  if (paksaDepan) tampak = "depan";
  else if (sukaSamping && tampak !== "belakang") tampak = "samping";
  const sisi = tampak === "samping" ? (kanan ? "sideR" : "sideL") : undefined;
  const view: RetroParams["view"] = sisi ?? (tampak === "belakang" ? "back" : "front");
  const turn = tampak === "tiga" ? (kanan ? 0.9 : -0.9) : 0;

  // ---- wajah
  const moodOf: Record<string, Mood> = { tertawa: "tertawa", buka_papan: "marah", tutup_papan: "datar", tarik_tali: "marah", bingung: "curiga", turun_tali: "datar", naik_tali: "datar", batuk: "kaget", jalan: siapa === "raka" ? "senang" : "datar" };
  let mood: Mood = moodOf[aksi] ?? "datar";
  if (siapa === "raka" && aksi === "putar" && i >= 2) mood = i === 8 ? "kaget" : "curiga";
  const talk = bicara ? Math.abs(Math.sin(f * 0.75)) * (0.5 + 0.5 * Math.abs(Math.sin(f * 0.23))) : 0;
  const wajah = faceAt(f, { moods: [[0, mood]], seed, fps: 30, talk });
  let exprPaksa: RetroExpr | undefined;
  let lid: number | undefined;
  const napas = Math.sin(f * 0.11 + seed);

  // ---- badan
  let pose: Partial<RetroParams> = bodyAt(f, { stances: [[0, siapa === "rt" ? "santai" : "tegak"]], seed, fps: 30 });
  const bebas = (o: Partial<RetroParams>) => { pose = { ...pose, ...o }; };
  const ph = f / 30 * 0.95;
  if (aksi === "jalan") {
    pose = sisi ? walkSide(ph) : walkFront(ph, tampak === "belakang");
  } else if (aksi === "tertawa") {
    const g = Math.sin(f * 0.9);
    if (sisi) bebas({ armL: [28, 100], armR: [40, 95], pitch: -10 + g * 4, legL: [6, -4], legR: [-6, 4] });
    else bebas({ armL: [-28, 118], armR: [28, -118], lean: g * 2.5 });
    bebas({ squash: Math.max(0, g) * 0.04, bob: Math.abs(g) * 6 });
    exprPaksa = sisi ? "senang" : undefined;
  } else if (aksi === "buka_papan" || aksi === "tutup_papan") {
    const buka = aksi === "buka_papan";
    const jongkok = buka ? i <= 4 : i >= 3 && i <= 6;
    const angkat = buka ? i >= 5 && i <= 7 : i < 3;
    if (jongkok) bebas(sisi ? { legL: [88, -125], legR: [62, -105], pitch: 34, armL: [72, 8], armR: [58, 14], headTilt: 6 } : { legL: [-55, 100], legR: [55, -100], armL: [-6, 12], armR: [6, -12] });
    else if (angkat) bebas(sisi ? { armL: [148, 12], armR: [138, 18], pitch: -6, legL: [12, -4], legR: [-10, 8] } : { armL: [-158, -8], armR: [158, 8] });
    if (jongkok || angkat) exprPaksa = "meringis";
  } else if (aksi === "turun_tali" || aksi === "naik_tali" || aksi === "lemas" || aksi === "ditarik") {
    const lemas = aksi === "lemas";
    const s = Math.sin(f * (lemas ? 0.07 : 0.3));
    const kaki: A2 = aksi === "ditarik" ? [-40, 75] : [-28 - s * 10, 55 + s * 12];
    bebas({ armLen: 1.75, armL: [172 + s * 3, -6], armR: [-172 + s * 3, 6], legL: kaki, legR: [-kaki[0], -kaki[1]], lean: lemas ? Math.sin(f * 0.05) * 4 : 0, bob: 0, squash: 0, headTilt: lemas ? 10 + Math.sin(f * 0.05) * 5 : aksi === "turun_tali" ? 6 : -4 });
    if (lemas) { exprPaksa = "sedih"; lid = 0.55 + 0.25 * Math.max(0, Math.sin(f * 0.06)); }
    else if (aksi === "ditarik") { exprPaksa = "sedih"; lid = 0.6; }
    else if (aksi === "naik_tali") exprPaksa = undefined;
  } else if (aksi === "batuk") {
    const c = Math.max(0, Math.sin(f * 0.55)) ** 3;
    bebas({ legL: [84, -72], legR: [70, -58], pitch: 14 + c * 14, armR: [32, 118], armL: [62, 22], headTilt: c * 8, squash: c * 0.03, bob: 0 });
    exprPaksa = c > 0.3 ? "meringis" : "sedih";
  } else if (aksi === "turunkan_lilin") {
    const h = Math.sin(f * 0.18);
    bebas(sisi ? { armL: [58 + h * 12, 22], armR: [46 - h * 12, 30], pitch: 12, headTilt: 14 } : { armL: [-4 + h * 6, 30], armR: [4 + h * 6, -30] });
  } else if (aksi === "tarik_tali") {
    const t = Math.sin(f * 0.35);
    bebas(sisi ? { pitch: -16 + t * 3, legL: [30, -8], legR: [-24, 20], armL: [80 + t * 8, 6], armR: [70 + t * 8, 12] } : { armL: [-60, 20], armR: [60, -20] });
  } else if (aksi === "bicara") {
    const g = Math.sin(f * 0.09);
    bebas(sisi ? { armR: [55 + g * 12, 60] } : { armR: [40 + g * 10, -95 - g * 15] });
  } else if (aksi === "bingung") {
    bebas({ armLen: 1.3, armR: [-165, 60], headTilt: 8 + Math.sin(f * 0.05) * 4 });
  } else if (aksi === "putar" && napas > 2) {
    bebas({});
  }
  const p: RetroParams = {
    ...dasar, ...pose, ...wajah,
    headTilt: (pose.headTilt ?? 0) + (wajah.headTilt ?? 0), squash: (pose.squash ?? 0) + (wajah.squash ?? 0),
    view, back: view === "back", turn: turn || (wajah.turn ?? 0), light: sisiCahaya,
    ...(turn ? { look: turn * 0.8 } : {}),
    ...(exprPaksa ? { expr: exprPaksa } : {}), ...(lid !== undefined ? { lidL: lid, lidR: lid } : {}),
  } as RetroParams;
  if (view !== "front" && view !== "back") p.pitch = p.pitch ?? 0;
  return { p, h: TINGGI[siapa] ?? 2.1, tali: paksaDepan, siapa };
}
