#!/bin/bash
# Render lokal per 300 frame (bisa dilanjutkan bila container restart), lalu gabung + mux.
# Pakai: bash scripts/render_lokal.sh <Komposisi> <total_frame> <audio.mp3> <exports/judul.mp4>
# Contoh: bash scripts/render_lokal.sh Terowongan 2828 public/audio/terowongan_master.mp3 exports/terowongan-ke-brankas.mp4
# Jalankan di latar (nohup ... &). Pantau: tail out/<komp>/progress.log ; tail -c 200 out/<komp>/render.log
# 4 core: ±18-22 menit per 300 frame (--concurrency=3). --timeout besar wajib (adegan GLB + bake lambat dimuat).
set -u
COMP=$1; N=$2; AUDIO=$3; OUT=$4
cd "$(dirname "$0")/.."
D=out/$(echo "$COMP" | tr 'A-Z' 'a-z'); mkdir -p "$D"
echo "--- mulai $(date +%T)" > "$D/progress.log"
for a in $(seq 0 300 $((N-1))); do
  b=$((a+299)); [ $b -ge $N ] && b=$((N-1))
  out=$D/part_$(printf %04d $a).mp4
  [ -s "$out" ] && continue
  npx remotion render src/index.ts "$COMP" "$out.tmp.mp4" --frames=$a-$b --gl=swangle \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=3 --timeout=180000 --muted --crf=20 \
    >> "$D/render.log" 2>&1 && mv "$out.tmp.mp4" "$out" && echo "PART $a-$b OK $(date +%T)" >> "$D/progress.log" \
    || { rm -f "$out.tmp.mp4"; echo "PART $a-$b GAGAL $(date +%T)" >> "$D/progress.log"; }
done
# gabung hanya bila SEMUA bagian ada
need=$(( (N+299)/300 )); have=$(ls "$D"/part_*.mp4 2>/dev/null | grep -vc tmp)
if [ "$have" -ne "$need" ]; then echo "KURANG $have/$need bagian, jalankan ulang skrip $(date +%T)" >> "$D/progress.log"; exit 1; fi
ls "$D"/part_*.mp4 | grep -v tmp | sed "s#^$D/#file '#;s/$/'/" > "$D/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$D/list.txt" -c copy "$D/silent.mp4" && \
ffmpeg -v error -y -i "$D/silent.mp4" -i "$AUDIO" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT" && \
echo "SELESAI $(date +%T)" >> "$D/progress.log"
