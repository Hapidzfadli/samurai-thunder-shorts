/* Ekspor kejadian aksi (SFX/efek) dari data/aksi.json + timing.json → data/aksi_events.json, untuk skrip audio.
 *   bash scripts/naskah/aksi_events.sh src/videos/<slug>/data
 * Sumber tunggal: daftar aksi yang sama dipakai adegan (`aksiAt`) dan audio, jadi SFX jatuh di frame kontak. */
import fs from "node:fs";
import path from "node:path";
import { aksiDariData, aksiEvents, type AksiRow, type TimingLike } from "../../src/characters/aksi";

const dir = process.argv[2];
if (!dir) throw new Error("pakai: aksi_events <folder data video>");
const rows = JSON.parse(fs.readFileSync(path.join(dir, "aksi.json"), "utf8")) as AksiRow[];
const T = JSON.parse(fs.readFileSync(path.join(dir, "timing.json"), "utf8")) as TimingLike & { fps?: number };
const per = aksiDariData(rows, T);
const out = Object.entries(per).flatMap(([tokoh, list]) => aksiEvents(list, T.fps ?? 30).map((e) => ({ ...e, tokoh })));
out.sort((a, b) => a.frame - b.frame);
fs.writeFileSync(path.join(dir, "aksi_events.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`${out.length} kejadian → ${path.join(dir, "aksi_events.json")}`);
