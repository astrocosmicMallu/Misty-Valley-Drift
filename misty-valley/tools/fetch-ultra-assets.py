import requests,json,os,io,concurrent.futures
from PIL import Image
from pathlib import Path
root=str(Path(__file__).resolve().parent.parent/'public/assets/ultra')
os.makedirs(root,exist_ok=True)
jobs=[]
for asset,alias in [('ganges_river_pebbles','riverbed'),('forest_ground_04','ground'),('bark_willow','bark')]:
 j=requests.get('https://api.polyhaven.com/files/'+asset).json()
 for k,suffix in [('Diffuse','color'),('nor_gl','normal'),('Rough','rough')]:jobs.append((j[k]['2k']['jpg']['url'],f'{alias}-{suffix}.webp'))
j=requests.get('https://api.polyhaven.com/files/rock_moss_set_01').json()['gltf']['2k']['gltf']
for path,v in j['include'].items():
 if path.endswith('.jpg'):
  suffix='color' if '_diff_' in path else 'normal' if '_nor_gl_' in path else 'rough'
  jobs.append((v['url'],'scan-'+suffix+'.webp'))
j=requests.get('https://api.polyhaven.com/files/sunset_forest').json()['hdri']['2k']['hdr'];jobs.append((j['url'],'forest-2k.hdr'))
def download(job):
 url,name=job;r=requests.get(url);r.raise_for_status()
 if name.endswith('.webp'):Image.open(io.BytesIO(r.content)).save(root+'/'+name,quality=90)
 else:open(root+'/'+name,'wb').write(r.content)
 print(name,len(r.content))
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:list(ex.map(download,jobs))
print('Total optional ultra MB',sum(os.path.getsize(root+'/'+p) for p in os.listdir(root))/1e6)
