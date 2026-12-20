from pathlib import Path
import json,requests,os
from PIL import Image
base=Path(os.environ.get('RIVER_ASSET_SOURCE','/home/user/river-assets-source'));out=Path('public/optional/river-bank-v1');out.mkdir(parents=True,exist_ok=True)
report=[]
for name in ['moss_01','grass_medium_01','weed_plant_02','fern_02']:
 root=next(base.glob(name+'_*'));j=json.load(open(next(root.glob('*.gltf'))));meta=requests.get('https://api.polyhaven.com/files/'+name,timeout=30).json();alpha=requests.get(meta['Alpha']['1k']['png']['url'],timeout=30).content;ap=Path('/home/user')/(name+'-alpha.png');ap.write_bytes(alpha)
 im=Image.open(next((root/'textures').glob('*diff*'))).convert('RGBA').resize((1024,1024),Image.Resampling.LANCZOS);im.putalpha(Image.open(ap).convert('L').resize((1024,1024),Image.Resampling.LANCZOS));im.save(out/(name+'-color.webp'),quality=88)
 for typ,pat in [('normal','*nor_gl*'),('arm','*arm*')]:
  img=Image.open(next((root/'textures').glob(pat))).convert('RGB');img=img.resize((512,512),Image.Resampling.LANCZOS);img.save(out/(name+'-'+typ+'.webp'),quality=86)
# Real material textures, not the 107,390-triangle preview spheres.
for name in ['dry_river_pebbles','coast_sand_rocks_02']:
 root=next(base.glob(name+'_*'))
 for typ,pat in [('color','*diff*'),('normal','*nor_gl*'),('arm','*arm*' if name=='dry_river_pebbles' else '*rough*')]:
  img=Image.open(next((root/'textures').glob(pat))).convert('RGB').resize((512,512),Image.Resampling.LANCZOS);img.save(out/(name+'-'+typ+'.webp'),quality=87)
print('Textures prepared',sum(p.stat().st_size for p in out.glob('*.webp')))
