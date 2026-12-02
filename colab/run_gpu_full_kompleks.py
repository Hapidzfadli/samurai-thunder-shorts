import subprocess

cmd = r'''
set -e
cd /content/repo
bash scripts/colab_setup_gpu.sh
mkdir -p out/parts
rm -f /content/progress_v6.log
npx remotion bundle src/index.ts --out-dir=/content/bundle_v6 > /content/bundle_v6.log 2>&1
echo "BUNDLE_OK" >> /content/progress_v6.log

# 1. Lembar kontak QA 18 frame kunci aksi (PratinjauKotakV6)
s=$(date +%s)
npx remotion render /content/bundle_v6 PratinjauKotakV6 out/qa_v6.mp4 --gl=angle-egl --concurrency=4 --muted --crf=16 --x264-preset=fast --timeout=180000 > /content/qa_v6.log 2>&1
ffmpeg -y -v error -i out/qa_v6.mp4 -vf "scale=360:-1,tile=6x3" -frames:v 1 out/kotak-v6-kontak.jpg
echo "QA_OK $(( $(date +%s)-s ))s" >> /content/progress_v6.log

# 2. Render video utuh KotakKomputer (1560 frame, 3 potongan paralel GPU-optimal)
for r in "0 519" "520 1039" "1040 1559"; do
  set -- $r
  s=$(date +%s)
  npx remotion render /content/bundle_v6 KotakKomputer out/parts/v6_$1.mp4 --frames=$1-$2 --gl=angle-egl --concurrency=4 --muted --crf=18 --x264-preset=fast --timeout=240000 > /content/gr_$1.log 2>&1
  echo "PART $1-$2 exit=$? $(( $(date +%s)-s ))s" >> /content/progress_v6.log
done

printf "file '%s'\n" /content/repo/out/parts/v6_0.mp4 /content/repo/out/parts/v6_520.mp4 /content/repo/out/parts/v6_1040.mp4 > /content/v6_list.txt
ffmpeg -y -v error -f concat -safe 0 -i /content/v6_list.txt -c copy out/v6_silent.mp4
ffmpeg -y -v error -i out/v6_silent.mp4 -i public/audio/kompleks_master.mp3 -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/kotak-komputer-v6.mp4
ls -lh out/kotak-komputer-v6.mp4 out/kotak-v6-kontak.jpg >> /content/progress_v6.log
echo SEMUA_SELESAI >> /content/progress_v6.log
'''
open("/content/run_v6.sh", "w").write(cmd)
subprocess.Popen(["bash", "-c", "nohup bash /content/run_v6.sh > /content/run_v6_setup.log 2>&1 &"])
print("dimulai")
