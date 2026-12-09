/* Ekspor daftar peristiwa adegan Roy (frame) dari world.tsx -> data/events.json.
   Dipakai build_roy.py agar SFX tepat sinkron dengan sambaran/beat di animasi.
   Jalankan: npx tsx scripts/audio/roy_events.ts */
import { writeFileSync } from "fs";
import { BEATS, STRIKES, ZAPS, COUNT_AT, ROY_FRAMES, ROY_SCENES, L, PRE } from "../../src/videos/roy-sullivan/world";

const last = L("s05_klimaks", 4);
const punchFrom = last.words[Math.max(0, last.words.length - 3)].from;
const out = {
  fps: 60,
  total: ROY_FRAMES,
  scenes: ROY_SCENES,
  beats: BEATS,
  strikes: STRIKES.map((s) => ({ f: s.f, set: s.set, n: s.n ?? 0, thick: s.thick ?? 1, to: s.to })),
  zaps: ZAPS,
  pre: PRE,
  countAt: COUNT_AT,
  punchFrom,
};
writeFileSync("src/videos/roy-sullivan/data/events.json", JSON.stringify(out, null, 1));
console.log("events.json: strikes", out.strikes.length, "zaps", out.zaps.length, "beats", out.beats.length, "total", out.total);
