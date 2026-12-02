import subprocess
cmd = r'''
cd /content/repo; mkdir -p out/parts; rm -f /content/progress2.log
for r in "0 519" "520 1039" "1040 1559"; do
  set -- $r
  s=$(date +%s)
  npx remotion render src/index.ts UjiKompleks out/parts/g_$1.mp4 --frames=$1-$2 --gl=angle-egl --concurrency=4 --muted --crf=14 --timeout=240000 > /content/gr_$1.log 2>&1
  echo "PART $1-$2 exit=$? $(( $(date +%s)-s ))s" >> /content/progress2.log
done
echo SEMUA_SELESAI >> /content/progress2.log
'''
open('/content/run2.sh','w').write(cmd)
subprocess.Popen(["bash", "-c", "nohup bash /content/run2.sh > /content/run2_setup.log 2>&1 &"])
print("dimulai")
