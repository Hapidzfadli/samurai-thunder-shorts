"""Run from repository root. Cache per-cue Indonesian speech in out/."""
from pathlib import Path
import json, subprocess as sp, asyncio, edge_tts, sys
out=Path('out/langit')
out.mkdir(exist_ok=True,parents=True)
lines=[
(0,2.3,'Tahun 2047.'),
(2.3,7,'Saat dunia kehabisan energi, langit Indonesia dipenuhi armada terbesar di khatulistiwa.'),
(7,12,'Amerika memberikan ultimatum. Serahkan Arunika dari dasar Laut Banda,'),
(12,15.5,'atau seluruh jalur laut akan ditutup.'),
(16,17.7,'Indonesia menolak.'),
(18.3,23,'Saat ratusan pesawat mendekat, gunung-gunung di Nusantara terbuka.'),
(24,26.6,'Seluruh Garuda... terbang!'),
(27,31.8,'Dari dalamnya, skuadron Garuda X melesat menembus awan.'),
(32,36.6,'Di tengah badai, langit berubah menjadi lautan api.'),
(37,40,'Petir menyambar. Drone berjatuhan.'),
(40.4,45,'Dan Kapten Arga dikejar enam pesawat sekaligus.'),
(46,49.7,'Bukan mengejar. Mereka ikut denganku.'),
(50,54,'Di bawahnya, kapal perang bertempur di antara ombak.'),
(54.5,56.5,'Jakarta padam.'),
(57.5,62.6,'Pasukan bertahan di balik hujan dan gedung-gedung yang terbakar.'),
(63.1,67.9,'Lalu Aegis Titan muncul. Pesawat komando sebesar kota kecil.'),
(68,71.5,'Pertahanan Indonesia runtuh satu demi satu.'),
(71.6,73.7,'Arga diperintahkan mundur.'),
(74,75.6,'Arga, kembali!'),
(76,79,'Di belakang kita bukan hanya ibu kota.'),
(79.1,80.9,'Di belakang kita ada...'),
(81.35,82.1,'rumah.'),
(82.3,83.9,'Laut Banda menyala.'),
(84,85.45,'Semua mesin mati.'),
(85.5,87.2,'Seluruh pesawat jatuh.'),
(87.2,89.95,'Dan sesuatu di bawah sana... membuka mata.')]
async def get(i):
 a,b,s=lines[i]
 p=out/f'vo{i}.mp3'
 if not p.exists() or p.stat().st_size<500:
  for n in range(4):
   try:
    await edge_tts.Communicate(s.replace('2047','dua ribu empat puluh tujuh').replace('Aegis Titan','Ejis Taitan'),'id-ID-ArdiNeural',pitch=('+4Hz' if i in [11,19,20,21] else '-10Hz' if i in [6,18] else '-5Hz')).save(str(p))
    break
   except Exception:
    if n==3:raise
    await asyncio.sleep(2)
 print(i,p.stat().st_size,flush=True)
async def voices():
 for i in range(0,len(lines),3):await asyncio.gather(*(get(k) for k in range(i,min(i+3,len(lines)))))
if __name__=='__main__':asyncio.run(voices())

import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
R=24000
mix=np.zeros(90*R)
def put(a,x,vol):
 i=round(a*R);n=min(len(x),len(mix)-i)
 if n<=0:return
 mix[i:i+n]+=x[:n]*(vol/max(.0001,abs(x).max()))
def read(p,af='anull'):
 return np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-af',af,'-f','f32le','-ac','1','-ar',str(R),'-']),np.float32)
def tone(a,d,f,v,hit=False):
 t=np.arange(int(d*R))/R
 w=np.sin(6.28318*f*t+(9*(1-np.exp(-40*t)) if hit else .15*np.sin(13*t)))+.28*np.sin(12.567*f*t)
 put(a,w*(np.exp(-6*t/d) if hit else np.sin(np.pi*t/d)**.7),v)
def build():
 rng=np.random.default_rng(7)
 # Original score, low strings and drum pulses
 for a,b,f in [(0,7,55),(7,12,49),(12,17.5,46.25),(18,23,55),(23,26,65.41),(27,32,73.42),(32,37,55),(37,43,58.27),(43,50,49),(50,54,55),(56,63,46.25),(63,72,36.71),(76,79,55),(79,82.3,65.41)]:
  for ratio in (1,1.005,1.5,2,2.997,4.01):tone(a,b-a,f*ratio,.039 if ratio<2 else .017)
  for k,t in enumerate(np.arange(a,b-.15,.36 if 32<=a<54 else .7)):
   tone(t,.5,52,.15 if k%2==0 else .07,True)
   if 23<=a<54 or a>=76:tone(t,.47,f*[4,6,8,9][k%4],.037)
 for a in [72,72.25,73,73.25,74,74.25,75,75.25,89.05]:tone(a,.65,46,.24,True)
 for f in [146.83,293.66,440,587.33]:tone(82.4,4.3,f,.046)
 noise=rng.normal(size=len(mix))
 for a,b,hz,v in [(0,7,580,.13),(18,32,430,.19),(32,63,950,.14),(63,82,220,.19),(86,90,440,.064)]:
  put(a,sosfilt(butter(2,hz,fs=R,output='sos'),noise[int(a*R):int(b*R)]),v)
 for a in [2.5,5.4,23,27,29.3,32,34.5,37.6,40,43,46.8,49.7,58,61,63,76.3,80]:
  t=np.arange(R*2)/R
  put(a,sosfilt(butter(2,580,fs=R,output='sos'),noise[:len(t)])*np.exp(-6*(t-.6)**2)+.04*np.sin(6.28*(210*t-41*t*t))*np.sin(np.pi*t/2),.26)
 files={p.stem:p for p in Path('public/sfx').rglob('*.wav')}
 for name,times in {'ombak':[0,50],'petir_retak':[3,32,39,45,64],'hud':[7,12,68],'bip':[9,10,11,69,70,71],'statis_naik':[7,15,54,74],'sub_drop':[16.9,63,82,89],'logam_mengerang':[18,64],'beton_runtuh':[18.1,59],'melesat':[23.6,27,30,35,38,43,48,58,76],'ledakan':[36,38.6,42,50.6,52,60,62,69],'hujan_deras':[54,58],'listrik_sengat':[54,55,68,70],'guntur':[33,43,63]}.items():
  x=read(files[name])
  for a in times:put(a,x[:max(0,int((82.3-a)*R))] if a<82 else x,.21)
 caps=[]
 for i,(a,b,s) in enumerate(lines):
  p=out/f'vo{i}.mp3'
  raw=read(p)
  idx=np.where(abs(raw)>.008)[0]
  start=max(0,idx[0]/R-.04);end=idx[-1]/R+.08
  rate=max(.89,(end-start)/(b-a))
  print(i,round(rate,2),flush=True)
  x=read(p,f'atrim=start={start}:end={end},asetpts=PTS-STARTPTS,atempo={rate},highpass=f=85,acompressor=threshold=0.06:ratio=3:attack=5:release=90')
  x=x[:round((b-a)*R)].copy()
  x[-240:]*=np.linspace(1,0,240)
  put(a,x,.72)
  words=s.split()
  pieces=[words[k:k+3] for k in range(0,len(words),3)]
  if len(pieces)>1 and len(pieces[-1])==1:pieces[-2].extend(pieces[-1]);pieces.pop()
  for j,part in enumerate(pieces):
   caps.append([a+3*j/len(words)*len(x)/R, b if j==len(pieces)-1 else a+3*(j+1)/len(words)*len(x)/R,' '.join(part)])
 Path('src/videos/langit-nusantara').mkdir(exist_ok=True)
 Path('src/videos/langit-nusantara/captions.json').write_text(json.dumps(caps,indent=1))
 wavfile.write(out/'mix.wav',R,np.tanh(mix).astype('float32'))
 sp.run(['ffmpeg','-v','error','-y','-i',str(out/'mix.wav'),'-af','loudnorm=I=-14:TP=-2:LRA=9,volume=0.75dB','-ar','48000','-b:a','192k','public/audio/langit_master.mp3'],check=True)
if __name__=='__main__':build()


