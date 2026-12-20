from pathlib import Path
import requests, soundfile as sf, numpy as np, scipy.signal as sig, hashlib, json, io
root=Path(__file__).resolve().parents[2];out=root/'public/assets/audio';audit=[]
sources=[('crickets','https://opengameart.org/sites/default/files/cricketsounds090613_0.mp3',12,24,1400,9000,'syncopika','CC0','https://opengameart.org/content/cricket-sounds'),('deer','https://upload.wikimedia.org/wikipedia/commons/9/96/Elkbellow.ogg',0,6.3,90,4200,'U.S. Fish and Wildlife Service','Public domain US federal work','https://commons.wikimedia.org/wiki/File:Elkbellow.ogg'),('frogs','https://www.umesc.usgs.gov/terrestrial/amphibians/armi/frog_calls/woodfrog.wav',0,6,180,6500,'USGS Upper Midwest Environmental Sciences Center','Public domain US federal work','https://www.umesc.usgs.gov/terrestrial/amphibians/armi/frog_calls.html')]
for name,url,start,duration,lo,hi,author,license,page in sources:
 r=requests.get(url,headers={'User-Agent':'MistyValley/1.0 asset preparation'},timeout=60);r.raise_for_status();data,rate=sf.read(io.BytesIO(r.content),always_2d=True);data=data.mean(axis=1);data=data[int(start*rate):int((start+duration)*rate)];data=sig.sosfilt(sig.butter(3,[lo,hi],btype='bandpass',fs=rate,output='sos'),data);data=sig.resample_poly(data,32000,rate);rate=32000
 # Keep crest factor; remove recording rumble, not the natural call envelope.
 peak=max(.0001,float(np.abs(data).max()));data=data/peak*.8;n=min(len(data)//4,int(.16*rate));data[:n]*=np.linspace(0,1,n);data[-n:]*=np.linspace(1,0,n)
 path=out/(name+'.mp3');sf.write(path,data,rate,format='MP3',subtype='MPEG_LAYER_III');audit.append(dict(name=name,url=url,page=page,author=author,license=license,source_sha256=hashlib.sha256(r.content).hexdigest(),runtime_sha256=hashlib.sha256(path.read_bytes()).hexdigest(),bytes=path.stat().st_size,duration=len(data)/rate,changes=f'mono, excerpt from {start}s, {lo}-{hi}Hz bandpass, 32kHz, peak level, edge fades, MP3'))
 print(name,path.stat().st_size)
(root/'tools/seasonal-audio/provenance.json').write_text(json.dumps(audit,indent=2))
