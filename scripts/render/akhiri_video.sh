#!/usr/bin/env bash
# ============================================================================
# Encode akhir + QA otomatis (STANDAR 13 Des 2026). Dipanggil colab_render.sh setelah render,
# atau manual (mis. setelah menggabung bab video panjang):
#   AUDIO=public/audio/<slug>_master.mp3 FORMAT=komedi bash scripts/render/akhiri_video.sh <mentah.mp4> <keluar.mp4> [--tanpa-durasi]
#  - x264 2-pass 7000k (maks 11000k) -> 100 dtk ≈ 90 MB (< 100 MB), AAC 192k, faststart.
#  - AUDIO diisi: audio master digabung; alimiter level=false (TIDAK menaikkan volume —
#    bawaan ffmpeg level=1 menaikkan ±1,5 dB, bug Lompat Bareng v1). Kosong: audio mentah dipakai.
#  - Lalu scripts/qa/qa_video.py; baris terakhir QA_LOLOS / QA_GAGAL, kode keluar 1 bila gagal.
# ============================================================================
set -uo pipefail
MENTAH="${1:?mentah.mp4}"; KELUAR="${2:?keluar.mp4}"; shift 2
DIR="$(cd "$(dirname "$0")/../.." && pwd)"
PL="$(mktemp -d)/x264"
V=(-c:v libx264 -preset slow -b:v 7000k -maxrate 11000k -bufsize 16000k -pix_fmt yuv420p -passlogfile "$PL")
ffmpeg -y -loglevel error -i "$MENTAH" "${V[@]}" -pass 1 -an -f null /dev/null || { echo "encode pass 1 gagal"; exit 3; }
if [ -n "${AUDIO:-}" ]; then
  AUD="$AUDIO"; [[ "$AUD" = /* ]] || AUD="$DIR/$AUD"
  ffmpeg -y -loglevel error -i "$MENTAH" -i "$AUD" -map 0:v -map 1:a "${V[@]}" -pass 2 \
    -c:a aac -b:a 192k -af alimiter=limit=0.89:level=false -movflags +faststart -shortest "$KELUAR" || { echo "encode pass 2 gagal"; exit 3; }
else
  ffmpeg -y -loglevel error -i "$MENTAH" "${V[@]}" -pass 2 -c:a aac -b:a 192k -movflags +faststart "$KELUAR" || { echo "encode pass 2 gagal"; exit 3; }
fi
rm -rf "$(dirname "$PL")"
echo "== encode selesai: $KELUAR ($(du -h "$KELUAR" | cut -f1))"
QARG=("$@"); [ -n "${FORMAT:-}" ] && QARG+=(--format "$FORMAT")
python3 "$DIR/scripts/qa/qa_video.py" "$KELUAR" "${QARG[@]}"
