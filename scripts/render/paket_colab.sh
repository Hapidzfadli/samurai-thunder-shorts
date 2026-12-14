#!/usr/bin/env bash
# Bungkus repo untuk render di Colab: hanya yang dibutuhkan Remotion + satu audio master,
# lalu pecah per 30 MB (colab upload menolak berkas ±100 MB dengan 400 Bad Request).
#   bash scripts/render/paket_colab.sh public/audio/pawang_hujan_master.mp3 [keluaran_dir]
# Di Colab: cat /content/part_* > /content/pkg.tgz && mkdir -p /content/repo && tar xizf /content/pkg.tgz -C /content/repo
set -euo pipefail
cd "$(dirname "$0")/../.."
AUDIO="${1:?audio master, mis. public/audio/<slug>_master.mp3}"
OUT="${2:-out/paket}"
[ -f "$AUDIO" ] || { echo "audio tidak ada: $AUDIO" >&2; exit 1; }
mkdir -p "$OUT" && rm -f "$OUT"/part_* "$OUT"/pkg.tgz
# dua arsip gzip disambung (tar -i membaca keduanya): audio master tidak kena pola --exclude
tar czf "$OUT/a.tgz" --exclude='public/audio' --exclude='public/sprites' \
  src scripts voices package.json package-lock.json tsconfig.json remotion.config.ts public
tar czf "$OUT/b.tgz" "$AUDIO"
cat "$OUT/a.tgz" "$OUT/b.tgz" > "$OUT/pkg.tgz" && rm "$OUT/a.tgz" "$OUT/b.tgz"
split -b 30m "$OUT/pkg.tgz" "$OUT/part_"
ls -la "$OUT"/part_*
