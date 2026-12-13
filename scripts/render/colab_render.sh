#!/usr/bin/env bash
# ============================================================================
# STANDAR RENDER COLAB (wajib untuk semua video): GPU NVIDIA aktif + terverifikasi.
#
#   bash scripts/render/colab_render.sh <Komposisi> <keluar.mp4> [argumen remotion tambahan...]
#   contoh: bash scripts/render/colab_render.sh KambingKabur /content/kk.mp4
#           bash scripts/render/colab_render.sh KambingKabur /content/klip.mp4 --frames=0-539
#
# Yang dilakukan (urut):
#  1. Node 20 + `npm ci` (dilewati bila node_modules sudah ada di runtime ini).
#  2. Aktifkan driver NVIDIA bawaan Colab untuk Chromium (EGL + Vulkan ICD) -> colab_setup_gpu.sh.
#     Driver TIDAK perlu diinstal: sudah ada di /usr/lib64-nvidia, hanya belum didaftarkan.
#  3. VERIFIKASI: `remotion gpu --gl=angle-egl` harus menyebut NVIDIA. Bila Chromium jatuh ke CPU
#     (SwiftShader/Mesa/llvmpipe = 10-20x lebih lambat), render DIBATALKAN (kecuali IZINKAN_CPU=1).
#  4. Render: --gl=angle-egl, konkurensi = min(vCPU, 5)  (T4 2 vCPU -> 2; L4 -> 5; >5 tab
#     menghabiskan memori GPU -> "WebGL context lost"), crf 19, timeout 600 dtk/frame.
#  5. Encode akhir (STANDAR 13 Des 2026): x264 2-pass 7000k (maks 11000k) + AAC 192k, faststart.
#     AUDIO=<mp3>  -> render bisu (--muted) lalu audio master digabung (alimiter level=false:
#                     TIDAK menaikkan volume; master sudah -14 LUFS dari build_<slug>.py).
#     Tanpa AUDIO  -> audio dari komposisi Remotion dipakai.
#  6. QA otomatis: python3 scripts/qa/qa_video.py (resolusi, fps, <100 MB, -14 LUFS ±0,5,
#     true peak <= -1, layar polos/kamera di dalam benda, kedip, lembar kontak bernomor frame).
#     FORMAT=komedi|panduan|misteri|panjang -> cek durasi target. QA_GAGAL -> RENDER_GAGAL.
#  7. PRATINJAU=1 -> render cepat skala 1/4 TANPA encode/audio, lalu QA gambar
#     saja. Wajib sebelum render penuh video baru: menangkap kamera menembus benda dalam 2-3 menit.
#  Log ke /content/render_<Komposisi>.log; baris terakhir "RENDER_SELESAI" atau "RENDER_GAGAL".
#  SLUG=<slug>  -> jalankan scripts/qa/cek_kamera.sh dulu; batal bila kamera menembus benda.
#  contoh penuh   : SLUG=x AUDIO=public/audio/x_master.mp3 FORMAT=komedi bash scripts/render/colab_render.sh X /content/x.mp4 --props='{"withAudio":false}'
#  contoh pratinjau: PRATINJAU=1 bash scripts/render/colab_render.sh X /content/x_pratinjau.mp4
# Jalankan terlepas dari kernel (lihat rules/render-colab.md §2):
#   python: subprocess.Popen(["bash","-c","cd /content/r && bash scripts/render/colab_render.sh X /content/x.mp4"], start_new_session=True)
# ============================================================================
set -uo pipefail
KOMP="${1:?Komposisi wajib}"; KELUAR="${2:?file keluaran wajib}"; shift 2
LOG="/content/render_${KOMP}.log"
[ -d /content ] || LOG="./render_${KOMP}.log"
exec > >(tee -a "$LOG") 2>&1
t0=$(date +%s)
echo "== $(date '+%F %T') render $KOMP -> $KELUAR"

# 1. Node + dependensi
if ! command -v node >/dev/null 2>&1; then
  echo "-- pasang Node 20"; curl -fsSL https://deb.nodesource.com/setup_20.x | bash - >/dev/null 2>&1; apt-get install -y -qq nodejs >/dev/null 2>&1
fi
if [ ! -d node_modules/@remotion/cli ]; then
  echo "-- npm ci"; npm ci --no-audit --no-fund >/dev/null 2>&1 || { echo "npm ci gagal"; echo RENDER_GAGAL; exit 1; }
fi

# 2. Aktifkan GPU NVIDIA untuk Chromium
bash "$(dirname "$0")/colab_setup_gpu.sh"
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>/dev/null || echo "(nvidia-smi tidak ada)"

# 3. Verifikasi Chromium benar-benar memakai GPU NVIDIA
GPUINFO=$(timeout 180 npx remotion gpu --gl=angle-egl 2>&1 || true)
if echo "$GPUINFO" | grep -q "chrome://gpu"; then
  # chrome://gpu kadang ditolak (ERR_FAILED) -> tanya renderer WebGL langsung
  GPUINFO=$(timeout 180 node scripts/render/cek_webgl.mjs angle-egl 2>&1 | grep WEBGL_RENDERER || true)
  echo "-- cadangan cek WebGL: $GPUINFO"
fi
if echo "$GPUINFO" | grep -qi "nvidia"; then
  echo "-- OK: Chromium memakai GPU NVIDIA ($(echo "$GPUINFO" | grep -io 'nvidia[^,)]*' | head -1))"
else
  echo "$GPUINFO" | grep -iE "renderer|vendor|webgl|swiftshader|llvmpipe|mesa" | head -8
  if [ "${IZINKAN_CPU:-0}" != "1" ]; then
    echo "!! Chromium TIDAK memakai GPU NVIDIA (jatuh ke CPU). Render dibatalkan."
    echo "   Cek: runtime harus GPU (T4/L4), colab_setup_gpu.sh sukses, flag --gl=angle-egl. IZINKAN_CPU=1 untuk paksa."
    echo RENDER_GAGAL; exit 2
  fi
  echo "!! peringatan: render CPU (IZINKAN_CPU=1)"
fi

# 3b. QA jalur kamera sebelum render (SLUG=<slug> -> src/videos/<slug>/kamera.ts)
if [ -n "${SLUG:-}" ]; then
  bash "$(dirname "$0")/../qa/cek_kamera.sh" "$SLUG" || { echo "!! cek kamera gagal: perbaiki kunci kamera dulu"; echo RENDER_GAGAL; exit 4; }
fi

# 4. Render
N=$(nproc); C=$(( N > 5 ? 5 : N ))
DIR="$(cd "$(dirname "$0")/../.." && pwd)"
SEGMEN=0; for x in "$@"; do case "$x" in --frames=*) SEGMEN=1;; esac; done
if [ "${PRATINJAU:-0}" = "1" ]; then
  echo "-- PRATINJAU skala 1/4, konkurensi $C (memori GPU sama dengan render penuh: jangan nproc)"
  npx remotion render src/index.ts "$KOMP" "$KELUAR" --gl=angle-egl --concurrency="$C" --scale=0.25 --crf=28 --muted --timeout=600000 "$@"
  rc=$?
  echo "== render pratinjau $(( $(date +%s) - t0 )) dtk (kode $rc)"
  [ $rc -eq 0 ] || { echo RENDER_GAGAL; exit $rc; }
  python3 "$DIR/scripts/qa/qa_video.py" "$KELUAR" --pratinjau; q=$?
  [ $q -eq 0 ] && echo RENDER_SELESAI || echo RENDER_GAGAL
  exit $q
fi
echo "-- konkurensi $C (vCPU $N)"
MENTAH="${KELUAR%.mp4}_mentah.mp4"
BISU=(); [ -n "${AUDIO:-}" ] && BISU=(--muted)
npx remotion render src/index.ts "$KOMP" "$MENTAH" --gl=angle-egl --concurrency="$C" --crf=16 --timeout=600000 "${BISU[@]}" "$@"
rc=$?
echo "== render selesai dalam $(( $(date +%s) - t0 )) dtk (kode $rc)"
[ $rc -eq 0 ] || { echo RENDER_GAGAL; exit $rc; }

# 5-6. Encode akhir + QA otomatis
QARG=(); [ $SEGMEN -eq 1 ] && QARG+=(--tanpa-durasi)
bash "$DIR/scripts/render/akhiri_video.sh" "$MENTAH" "$KELUAR" "${QARG[@]}"; q=$?
echo "== total $(( $(date +%s) - t0 )) dtk"
[ $q -eq 0 ] && echo RENDER_SELESAI || echo RENDER_GAGAL
exit $q
