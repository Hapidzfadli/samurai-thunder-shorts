#!/bin/bash
# Render lokal per bagian dengan percobaan ulang bila halaman browser crash (kurang memori).
# Pakai: CONC=2 bash scripts/render_lokal_bagian.sh <Komposisi> "0 119" "120 239" ...
set -u
COMP=$1; shift
cd "$(dirname "$0")/.."
D=out/lokal_$(echo "$COMP" | tr 'A-Z' 'a-z'); mkdir -p "$D"
CONC=${CONC:-2}
for r in "$@"; do
  set -- $r; a=$1; b=$2; f=$D/part_$(printf %04d $a).mp4
  [ -s "$f" ] && continue
  ok=0
  for c in $CONC 1; do
    npx remotion render src/index.ts "$COMP" "$f.tmp.mp4" --frames=$a-$b --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=$c --timeout=300000 --muted --crf=18 --log=error >> "$D/render.log" 2>&1 \
      && mv "$f.tmp.mp4" "$f" && echo "PART $a-$b OK conc=$c $(date +%T)" >> "$D/progress.log" && ok=1 && break
    echo "PART $a-$b GAGAL conc=$c $(date +%T)" >> "$D/progress.log"; rm -f "$f.tmp.mp4"
  done
done
echo SEMUA_SELESAI >> "$D/progress.log"
