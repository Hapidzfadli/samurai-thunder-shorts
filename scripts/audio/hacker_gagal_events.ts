/* Ekspor frame peristiwa video Hacker Gagal -> data/events.json (dipakai build_hacker_gagal.py untuk SFX sinkron).
   Jalankan: npx tsx scripts/audio/hacker_gagal_events.ts */
import { writeFileSync } from "fs";
import { SEGS, DENIED, FULL_AT, WA_FROM, BLACKOUT_AT, BERHASIL_AT, JATUH_AT, BANTING_AT, PAGAR_AT, HG_FRAMES, HG_SCENES } from "../../src/videos/hacker-gagal/world";
import { SHOTS_HACKER } from "../../src/videos/hacker-gagal/latar";

const typing = SEGS.filter((s) => [0, 3, 4].includes(s.shot)).map((s) => [s.a, s.b]);
const out = {
  fps: 60, total: HG_FRAMES, scenes: HG_SCENES,
  segments: SEGS.map((s) => ({ a: s.a, b: s.b, set: SHOTS_HACKER[s.shot].set })),
  cuts: SEGS.map((s) => s.a).filter((a) => a > 0),
  denied: DENIED, full: FULL_AT, hud: FULL_AT, typing,
  wa: [WA_FROM, WA_FROM + 14, WA_FROM + 30, WA_FROM + 48],
  blackout: BLACKOUT_AT, jatuh: JATUH_AT, banting: BANTING_AT, pagar: PAGAR_AT, berhasil: BERHASIL_AT,
};
writeFileSync("src/videos/hacker-gagal/data/events.json", JSON.stringify(out, null, 1));
console.log("events.json: segmen", out.segments.length, "ditolak", out.denied.length, "total", out.total);
