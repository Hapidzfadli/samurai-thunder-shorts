import subprocess
cmd = r'''
mkdir -p /content/repo && cd /content/repo && tar xzf /content/proj_ta.tgz
(apt-get update -qq; apt-get install -y -qq ffmpeg) >/dev/null 2>&1
for p in libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2; do apt-get install -y -qq "$p" >/dev/null 2>&1 || apt-get install -y -qq "${p}t64" >/dev/null 2>&1; done
node -v || (curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y -qq nodejs) >/dev/null 2>&1
npm ci --no-audit --no-fund --loglevel=error
npx remotion browser ensure >/dev/null
echo SETUP_SELESAI
s=$(date +%s)
npx remotion render src/index.ts Tarantula out/colab_part.mp4 --frames=0-949 --gl=angle-egl --concurrency=$(nproc) --muted --crf=20 --timeout=180000 > /content/render.log 2>&1
echo "RENDER_EXIT $? $(( $(date +%s)-s ))s" >> /content/render.log
'''
open('/content/run.sh','w').write(cmd)
subprocess.Popen(["bash", "-c", "nohup bash /content/run.sh > /content/setup.log 2>&1 &"])
print("dimulai")
