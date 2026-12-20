import requests, pathlib, concurrent.futures, hashlib, json, io, shutil
from PIL import Image
root=pathlib.Path('public/optional');tmp=pathlib.Path('/home/user/realism-source');tmp.mkdir(exist_ok=True)
materials={'ground':'forest_ground_04','bark':'pine_bark','rock':'rock_04','riverbed':'river_small_rocks'}
choices=[('25mb',1024),('100mb',1536),('300mb',2048)]
def download(pair):
 name,asset,kind=pair
 meta=requests.get('https://api.polyhaven.com/files/'+asset,timeout=40).json();entry=meta['Diffuse' if kind=='color' else 'nor_gl']['2k']['jpg'];r=requests.get(entry['url'],timeout=180);r.raise_for_status();data=r.content
 if len(data)!=entry['size'] or hashlib.md5(data).hexdigest()!=entry['md5']: raise RuntimeError('Source integrity failed '+entry['url'])
 Image.open(io.BytesIO(data)).convert('RGB').save(tmp/(name+'-'+kind+'.png'))
 return name,asset,kind,entry['url']
jobs=[(name,asset,k) for name,asset in materials.items() for k in ['color','normal']]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: sources=list(pool.map(download,jobs))
for pack,size in choices:
 dst=root/('realism-'+pack+'-v1');dst.mkdir(parents=True,exist_ok=True);files=[]
 for name,asset,kind,url in sources:
  im=Image.open(tmp/(name+'-'+kind+'.png'));im.thumbnail((size,size),Image.Resampling.LANCZOS);f=dst/(name+'-'+kind+'.webp');im.save(f,'WEBP',quality=91 if kind=='color' else 95,method=5)
  files.append({'name':f.name,'key':name+'-'+kind,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'width':size,'height':size,'source':url})
 for k in ['moss','fern']:
  f=root/'realism-25mb-v1'/(k+'.glb');
  if pack=='25mb': shutil.copyfile(root/'river-bank-v1'/(k+'.glb'),f)
  files.append({'name':f.name,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
 m={'version':1,'id':pack,'resolution':size,'totalBytes':sum(f['bytes'] for f in files),'textureGpuEstimate':int(8*size*size*4*4/3),'files':files};(dst/'manifest.json').write_text(json.dumps(m,indent=2));print(pack,'bytes',m['totalBytes'],'GPU estimated texture bytes',m['textureGpuEstimate'],flush=True)
shutil.rmtree(tmp)
