import subprocess
cmd = r'''
mkdir -p /content/repo && cd /content/repo && tar xzf /content/proj_full.tgz
(apt-get update -qq; apt-get install -y -qq ffmpeg) >/dev/null 2>&1
for p in libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 libvulkan1 mesa-vulkan-drivers libegl1 libgl1; do apt-get install -y -qq "$p" >/dev/null 2>&1 || apt-get install -y -qq "${p}t64" >/dev/null 2>&1; done
npm ci --no-audit --no-fund --loglevel=error
npx remotion browser ensure >/dev/null
echo SETUP_SELESAI >> /content/bench.log
nvidia-smi -L >> /content/bench.log; nproc >> /content/bench.log
for gl in angle-egl angle swangle; do
  for c in 8 4; do
    s=$(date +%s)
    (while true; do nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader >> /content/gpu_$gl_$c.txt; sleep 2; done) & W=$!
    timeout 900 npx remotion render src/index.ts UjiKompleks out/b_${gl}_$c.mp4 --frames=1150-1189 --gl=$gl --concurrency=$c --muted --crf=18 --timeout=240000 > /content/b_${gl}_$c.log 2>&1
    kill $W
    echo "GL=$gl conc=$c exit=$? $(( $(date +%s)-s ))s maxgpu=$(sort -n /content/gpu_$gl_$c.txt 2>/dev/null | tail -1)" >> /content/bench.log
  done
done
echo BENCH_SELESAI >> /content/bench.log
'''
open('/content/bench.sh','w').write(cmd)
import subprocess
subprocess.Popen(["bash", "-c", "nohup bash /content/bench.sh > /content/bench_setup.log 2>&1 &"])
print("dimulai")
