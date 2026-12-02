#!/bin/bash
# Render lokal bagian akhir video: pakai bersama Colab (Colab 0-849, lokal 850-1529).
# Pakai: bash scripts/render_lokal_bagian.sh <Komposisi> "850 1019" "1020 1189" ...
set -u
COMP=$1; shift
cd "$(dirname "$0")/.."
D=out/lokal_$(echo "$COMP" | tr 'A-Z' 'a-z'); mkdir -p "$D"
for r in "$@"; do
  set -- $r; a=$1; b=$2; f=$D/part_$(printf %04d $a).mp4
  [ -s "$f" ] && continue
  npx remotion render src/index.ts "$COMP" "$f.tmp.mp4" --frames=$a-$b --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=3 --timeout=300000 --muted --crf=18 --log=error >> "$D/render.log" 2>&1 \
    && mv "$f.tmp.mp4" "$f" && echo "PART $a-$b OK $(date +%T)" >> "$D/progress.log" || echo "PART $a-$b GAGAL $(date +%T)" >> "$D/progress.log"
done
echo SEMUA_SELESAI >> "$D/progress.log"
