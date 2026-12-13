/* ================================================================== */
/* Peta TAG EKSPRESI narasi ElevenLabs (`eleven_v4`) → ekspresi tokoh.  */
/* Naskah JSON (`scripts/naskah/<slug>.json`) menyimpan `tag` per baris  */
/* (rules/audio-voice.md §0a). Dengan peta ini wajah tokoh otomatis     */
/* mengikuti nada narator: [laughs] → tertawa, [surprised] → kaget,     */
/* [deadpan] → datar, [sighs] → lega, [curious] → bingung, dst.          */
/* ================================================================== */
import type { RetroExpr } from "./drawRetro";
import type { Mood } from "./faceLife";

/** tag ElevenLabs (tanpa kurung siku, huruf kecil) → mood rig wajah (faceAt). */
export const TAG_KE_MOOD: Record<string, Mood> = {
  laughs: "tertawa", laughing: "tertawa", chuckles: "tertawa", giggles: "tertawa", "laughs harder": "tertawa",
  surprised: "kaget", gasps: "kaget", shocked: "kaget", amazed: "kaget",
  deadpan: "datar", flat: "datar", serious: "datar", calm: "datar",
  sighs: "lega", relieved: "lega", exhales: "lega",
  curious: "bingung", confused: "bingung", wondering: "bingung", thoughtful: "bingung", hesitant: "bingung",
  confident: "bangga", proud: "bangga", triumphant: "bangga",
  smug: "sombong", sarcastic: "sombong",
  playful: "senang", cheerful: "senang", happy: "senang", excited: "senang", warm: "senang", softly: "senang",
  mischievously: "nyengir", teasing: "nyengir", grinning: "nyengir",
  mysterious: "curiga", whispers: "curiga", suspicious: "curiga",
  nervous: "takut", scared: "takut", fearful: "takut", anxious: "takut",
  sad: "sedih", sorrowful: "sedih", disappointed: "sedih",
  angry: "marah", frustrated: "marah", annoyed: "marah", shouting: "marah",
};

/** mood rig → ekspresi diskret drawRetro (tokoh tanpa rig wajah, tampak samping, figuran). */
export const MOOD_KE_EXPR: Record<Mood, RetroExpr> = {
  datar: "datar", sombong: "licik", nyengir: "nyengir", tertawa: "tertawa", kaget: "kaget", curiga: "licik",
  marah: "marah", senang: "senang", bingung: "bingung", bangga: "bangga", lega: "lega", sedih: "sedih", takut: "takut",
};

const bersih = (tag?: string) => (tag ?? "").toLowerCase().replace(/[[\]]/g, "").trim();

/** Mood dari tag narasi; tag tak dikenal → `cadangan` (bawaan "senang"). */
export const moodDariTag = (tag?: string, cadangan: Mood = "senang"): Mood => TAG_KE_MOOD[bersih(tag)] ?? cadangan;

/** Ekspresi diskret drawRetro dari tag narasi. */
export const ekspresiDariTag = (tag?: string, cadangan: RetroExpr = "senang"): RetroExpr => {
  const m = TAG_KE_MOOD[bersih(tag)];
  return m ? MOOD_KE_EXPR[m] : cadangan;
};

/**
 * Daftar mood per baris narasi untuk `faceAt({ moods })`.
 * `lineStarts` = frame awal tiap baris (timing.json), `tags` = tag per baris (naskah).
 * `ganti` menimpa baris tertentu ({ 7: "marah" }) bila adegan butuh reaksi lain dari nada narator.
 */
export const moodsDariTag = (lineStarts: number[], tags: (string | undefined)[], ganti: Record<number, Mood> = {}, cadangan: Mood = "senang"): [number, Mood][] => {
  const out: [number, Mood][] = [];
  lineStarts.forEach((f, i) => {
    const m = ganti[i] ?? moodDariTag(tags[i], cadangan);
    if (!out.length || out[out.length - 1][1] !== m) out.push([i === 0 ? 0 : f, m]);
  });
  return out.length ? out : [[0, cadangan]];
};
