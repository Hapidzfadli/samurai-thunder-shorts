"""Periksa file hasil render dan ekspor lembar kontak serta SRT."""
from pathlib import Path
import subprocess as sp
import json,sys
import numpy as np
from PIL import Image
version=next((a[2:] for a in sys.argv if a in ('--v2','--v3')),'v1')
video=Path(f'exports/langit-nusantara-{version}.mp4')
qa=Path('exports/qa')
qa.mkdir(parents=True,exist_ok=True)
def stamp(s):
    sec,ms=divmod(round(s*1000),1000)
    return f'00:{sec//60:02}:{sec%60:02},{ms:03}'
caps=json.loads(Path('src/videos/langit-nusantara/captions.json').read_text())
video.with_suffix('.srt').write_text(''.join(
    f'{i}\n{stamp(a)} --> {stamp(b)}\n{line}\n\n'
    for i,(a,b,line) in enumerate(caps,1)), encoding='utf-8')
info=json.loads(sp.check_output(['ffprobe','-v','error','-of','json','-show_streams',str(video)]))
v,a=info['streams'][:2]
print(v['width'],v['height'],v['r_frame_rate'],v['nb_frames'],a['codec_name'],a['duration'])
assert (v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==(1080,1920,'24/1',2160)
assert abs(float(a['duration'])-90)<.05
cmd=['ffmpeg','-v','error','-xerror','-i',str(video),'-vf','scale=144:256:flags=fast_bilinear','-f','rawvideo','-pix_fmt','rgb24','-']
frames=np.frombuffer(sp.check_output(cmd),np.uint8).reshape(-1,256,144,3)
assert len(frames)==2160
light=frames[:,::4,::4].mean(axis=(1,2,3))
delta=np.abs(np.diff(frames[:,::4,::4].astype('f'),axis=0)).mean(axis=(1,2,3))
print('black',np.flatnonzero(light<3),'min mean movement/sec',min(delta[:2136].reshape(-1,24).mean(axis=1)))
assert all(light[:2155]>3)
sheet=Image.new('RGB',(1440,2304))
for i in range(90):
    sheet.paste(Image.fromarray(frames[i*24+12]),(i%10*144,i//10*256))
sheet.save(qa/(video.stem+'.jpg'),quality=94)
picks=[.7,4.6,10,16,21,26,29,34,39,47,51,56,60.8,66,70,74,79.7,84,87.3,89.6]
small=Image.new('RGB',(720,1024))
for i,t in enumerate(picks):
    small.paste(Image.fromarray(frames[round(t*24)]),(i%5*144,i//5*256))
small.save(qa/(f'langit-preview-{version}.jpg' if version!='v1' else 'langit-preview.jpg'),quality=96)
