import subprocess
print(subprocess.run("tail -c 300 /content/setup.log; tail -c 200 /content/render.log | tr '\\r' '\\n' | tail -2; ls -la /content/repo/out/colab_part.mp4 2>/dev/null", shell=True, capture_output=True, text=True).stdout.encode('ascii','replace').decode())
