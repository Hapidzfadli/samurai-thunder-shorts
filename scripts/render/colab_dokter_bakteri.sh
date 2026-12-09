#!/usr/bin/env bash
# ==============================================================================
# Pipeline produksi final 60 fps "DOKTER MINUM BAKTERI?" di GPU Google Colab T4
# Menjalankan:
#   1. VoxCPM2 voice-over multi-emosi (dodi + ara) -> voice.json
#   2. build_dokter_bakteri.py (vo_polish + 3-lapis spatial SFX + -14 LUFS)
#   3. Validasi TypeScript (npx tsc --noEmit)
#   4. Aktivasi NVIDIA EGL GPU (colab_setup_gpu.sh)
#   5. Render Remotion ThreeCanvas 60 fps (--gl=angle-egl)
#   6. Mux audio AAC 192k + faststart -> exports/dokter-bakteri-60fps.mp4
#   7. Ekstrak lembar kontak QA 18 frame + verifikasi ffprobe & ebur128
# ==============================================================================
set -euo pipefail

cd "$(dirname "$0")/../.."
mkdir -p out exports/qa

echo "=== [1/7] VoxCPM2 Multi-Emosi Voice-Over (60 fps, CUDA) ==="
if [ -f .venv/bin/activate ]; then
  # shellcheck disable=SC1091
  source .venv/bin/activate
fi
export VOX_DEVICE="${VOX_DEVICE:-cuda}"
export VOX_FPS=60
export VOX_STEPS="${VOX_STEPS:-20}"
python3 scripts/audio/voice_vox.py scripts/naskah/dokter_bakteri.json dokter_bakteri

echo "=== [2/7] Build Audio Master (-14 LUFS) & Timing 60 fps ==="
python3 scripts/audio/build_dokter_bakteri.py

echo "=== [3/7] Validasi TypeScript ==="
npx tsc --noEmit

echo "=== [4/7] Konfigurasi NVIDIA EGL / Vulkan ICD untuk GPU Colab ==="
bash scripts/render/colab_setup_gpu.sh

echo "=== [5/7] Render Video 60 fps Tanpa Audio (--gl=angle-egl) ==="
npx remotion render src/index.ts DokterBakteri out/silent.mp4 \
  --gl=angle-egl \
  --concurrency="$(nproc)" \
  --muted \
  --crf=19 \
  --x264-preset=fast

echo "=== [6/7] Mux Video + Audio Master AAC 192k + Faststart ==="
FINAL_MP4="exports/dokter-bakteri-60fps-v1.mp4"
ffmpeg -y -v error \
  -i out/silent.mp4 \
  -i public/audio/dokter_bakteri_master.mp3 \
  -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart \
  "$FINAL_MP4"

SIZE_BYTES=$(stat -c%s "$FINAL_MP4")
if [ "$SIZE_BYTES" -gt 99614720 ]; then
  echo "Ukuran $FINAL_MP4 ($SIZE_BYTES byte) > 95 MB, re-encode CRF 21..."
  ffmpeg -y -v error \
    -i "$FINAL_MP4" \
    -c:v libx264 -crf 21 -preset fast -pix_fmt yuv420p -c:a copy -movflags +faststart \
    "${FINAL_MP4}.tmp.mp4"
  mv "${FINAL_MP4}.tmp.mp4" "$FINAL_MP4"
fi

echo "=== [7/7] Ekstrak Lembar Kontak 18 Frame + Audit ffprobe & ebur128 ==="
DUR_SEC=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$FINAL_MP4")
ffmpeg -y -v error -i "$FINAL_MP4" \
  -vf "fps=18/${DUR_SEC},scale=360:640,tile=6x3" \
  -frames:v 1 -q:v 3 \
  exports/qa/dokter-bakteri-qa.jpg

echo "--- Stream & Container Info ---"
ffprobe -v error -show_format -show_streams -of compact=p=0:nk=0 "$FINAL_MP4"

echo "--- Audit Loudness EBU R128 ---"
ffmpeg -hide_banner -nostats -i "$FINAL_MP4" -af ebur128=framelog=verbose -f null - 2>&1 | tail -n 15

rm -f out/silent.mp4
echo "SELESAI: $FINAL_MP4 (dan exports/qa/dokter-bakteri-qa.jpg)"
