"""Generate original procedural cloud banks with turbulent density and backlighting."""
import numpy as np
from PIL import Image
from pathlib import Path
p=Path('public/langit')
p.mkdir(exist_ok=True)
w,h=1800,1680
y,x=np.mgrid[:h,:w].astype('f')
r=np.random.default_rng(410)
v=np.zeros_like(x)
for k in range(2,11):
 n=2**k
 v+=np.array(Image.fromarray(r.normal(size=(n,max(4,int(n*.82)))).astype('f')).resize((w,h),Image.Resampling.BICUBIC))*(n/4)**-.69
def sat(a):return np.clip(a,0,1)
def ramp(a,b,z):return np.array(a)+(np.array(b)-a)*sat(z)[...,None]
for i in range(2):
 d=np.hypot((x-1010)*.87,y-1150)
 a=v*.44+(d-410)/255
 light=sat(.5+(np.roll(v,(16,-9),(0,1))-v)*1.5)
 s=sat(1-d/1300)
 sky=ramp([4,15,39],[255,145,75] if i else [56,169,203],s**1.7)
 sky+=ramp([0,0,0],[232,218,154] if i else [104,123,131],s**7)
 cloud=ramp([7,19,43],[120,116,145] if i else [55,107,143],light*.63+s*.36)
 cloud+=ramp([0,0,0],[237,137,78] if i else [66,165,195],np.exp(-np.maximum(0,a)*2.1)*(.5+light))
 img=sky+(cloud-sky)*sat(a*9)[...,None]+v[...,None]*4
 Image.fromarray(np.clip(img,0,255).astype('uint8')).save(p/f'sky{i}.jpg',quality=94)
