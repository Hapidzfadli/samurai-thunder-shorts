"""Perbesar frame sprite di Colab GPU (Real-ESRGAN x4 anime 6B via spandrel), lalu turunkan 1/2 => 2x tajam.

Lokal:  tar czf /tmp/bersih.tgz -C out/sprite bersih
        colab --auth adc upload -s SESI /tmp/bersih.tgz /content/sprite_bersih.tgz
        colab --auth adc exec   -s SESI -f scripts/sprite/upscale_colab.py
        (pantau /content/esr.log sampai ESRDONE, unduh /content/sprite_besar.tgz -> out/sprite/besar)
Piksel transparan diisi warna tinta sebelum diperbesar => tanpa halo putih; alfa diperbesar terpisah (Lanczos).
"""
import subprocess

subprocess.Popen(r"""mkdir -p /content/sp && cd /content/sp && tar xzf /content/sprite_bersih.tgz && pip install -q spandrel > /content/esr.log 2>&1;
wget -q https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth -O m.pth >> /content/esr.log 2>&1;
python3 - >> /content/esr.log 2>&1 <<'PY'
import torch, glob, os, numpy as np
from PIL import Image
from spandrel import ModelLoader
m = ModelLoader().load_from_file('m.pth').cuda().eval().half()
os.makedirs('besar', exist_ok=True)
for f in sorted(glob.glob('bersih/*.png')):
    im = Image.open(f).convert('RGBA'); a = im.getchannel('A')
    bg = Image.new('RGB', im.size, (21, 16, 12)); bg.paste(im, mask=a)
    x = torch.from_numpy(np.asarray(bg)).permute(2, 0, 1)[None].float().div(255).cuda().half()
    with torch.no_grad(): y = m(x).clamp(0, 1)
    out = Image.fromarray((y[0].permute(1, 2, 0).float().cpu().numpy() * 255).round().astype(np.uint8)).convert('RGBA')
    out.putalpha(a.resize(out.size, Image.LANCZOS))
    out = out.resize((out.width // 2, out.height // 2), Image.LANCZOS)
    out.save('besar/' + os.path.basename(f), optimize=True); print('ok', f, out.size, flush=True)
PY
echo ESRDONE >> /content/esr.log; tar czf /content/sprite_besar.tgz besar""", shell=True, start_new_session=True)
print("started")
