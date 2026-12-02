import subprocess
cmd = r'''
mkdir -p /content/repo && cd /content/repo && tar xzf /content/proj_full.tgz
(apt-get update -qq; apt-get install -y -qq ffmpeg) >/dev/null 2>&1
for p in libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2; do apt-get install -y -qq "$p" >/dev/null 2>&1 || apt-get install -y -qq "${p}t64" >/dev/null 2>&1; done
npm ci --no-audit --no-fund --loglevel=error
npx remotion browser ensure >/dev/null
echo SETUP_SELESAI
mkdir -p out/parts
for r in "0 259" "260 519" "520 779" "780 1039" "1040 1299" "1300 1559"; do
  set -- $r
  s=$(date +%s)
  for try in 1 2 3; do
    npx remotion render src/index.ts UjiKompleks out/parts/p_$1.mp4 --frames=$1-$2 --gl=swangle --concurrency=6 --muted --crf=14 --timeout=240000 > /content/render_$1.log 2>&1 && break
  done
  echo "PART $1-$2 exit=$? $(( $(date +%s)-s ))s" >> /content/progress.log
done
echo SEMUA_SELESAI >> /content/progress.log
'''
open('/content/run.sh','w').write(cmd)
subprocess.Popen(["bash", "-c", "nohup bash /content/run.sh > /content/setup.log 2>&1 &"])
print("dimulai")
