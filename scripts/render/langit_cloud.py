"""Generate lit turbulent cloud billboards, atmospheric backgrounds and radial glow."""
import numpy as np
from PIL import Image
from pathlib import Path
from scipy.ndimage import gaussian_filter
dst=Path('public/langit')
r=np.random.default_rng(2053)
def fbm(w,h):
 v=np.zeros((h,w),'f')
 for k in range(2,11):
  n=2**k
  v+=np.array(Image.fromarray(r.standard_normal((n,n),dtype='f')).resize((w,h),Image.Resampling.BICUBIC))*(n/4)**-.76
 return v
def sat(a):return np.clip(a,0,1)
def rgb(a):return np.array(a,'f')
def mix(a,b,t):return rgb(a)+(rgb(b)-rgb(a))*sat(t)[...,None]
for j in range(4):
 w,h=768,512
 y,x=np.mgrid[-1:1:512j,-1:1:768j].astype('f')
 v=fbm(w,h);d=1-(x*x+y*y)**.55+v*.18
 rim=sat(1-abs(x)**5-abs(y)**5)
 shade=sat(.36-y*.22+(.9*(d-np.roll(d,(18,-5),(0,1))))+.2*v)
 light=sat(.36+shade*.68-y*.18)
 c=mix([18,26,46],[193,218,245],light)
 c+=mix([0,0,0],[77,62,46],np.exp(-abs(d-.23)*7)*sat(.4-y))
 a=255*sat((d-.15)*4.8)*rim
 Image.fromarray(np.uint8(np.clip(np.dstack((c,a)),0,255))).save(dst/f'cloud{j}.png')
y,x=np.mgrid[-1:1:256j,-1:1:256j]
d=np.hypot(x,y)
Image.fromarray(np.uint8(np.dstack([np.ones_like(x)*255]*3+[255*sat(1-d)**3]))).save(dst/'glow.png')
for j in range(2):
 w,h=1600,1920
 y,x=np.mgrid[-1:1:1920j,-1:1:1600j].astype('f')
 v=fbm(w,h)
 d=np.hypot((x-.12)*.88,(y-.09))
 n=v*.24+d-.23
 sun=sat(1-d)**3
 sky=mix([6,16,46],[255,152,59] if j else [32,161,222],sat(1-d*.84))
 sky+=mix([0,0,0],[255,213,148] if j else [112,134,157],sun)
 light=sat(.28+sun*.5+(n-np.roll(n,(21,17),(0,1)))*1.9)
 c=mix([6,15,40],[98,123,168] if j else [57,102,151],light)
 c+=mix([0,0,0],[255,143,77] if j else [86,172,209],np.exp(-abs(n-.02)*4.6)*(.54+light))
 img=mix(sky,c,sat(n*8))
 img+=mix([0,0,0],[211,134,74] if j else [18,68,88],sun**2)
 Image.fromarray(np.uint8(np.clip(img,0,255))).save(dst/f'front{j}.jpg',quality=95)

