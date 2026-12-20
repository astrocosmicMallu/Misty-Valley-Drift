from pathlib import Path
from PIL import Image
import json,hashlib
root=Path('public/optional');shared=root/'nature-common'
for id in ('200mb','400mb','600mb','800mb'):
 folder=root/('realism-'+id+'-v1');folder.mkdir(exist_ok=True);files=[]
 def add(name,path,key=None):
  f=root/path;entry={'name':name,'path':'/optional/'+str(path),'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
  if key:
   with Image.open(f) as im:entry.update(key=key,width=im.width,height=im.height)
  files.append(entry)
 ground='leaves' if id in ('600mb','800mb') else 'floor';rocktier='300mb' if id!='200mb' else '25mb'
 for channel in ['color','normal']:
  add('ground-'+channel+'.webp',f'nature-common/{ground}-{channel}.webp','ground-'+channel)
  add('riverbed-'+channel+'.webp',f'nature-common/river-{channel}.webp','riverbed-'+channel)
  for mat in ('rock','bark'):add(mat+'-'+channel+'.webp',f'realism-{rocktier}-v1/{mat}-{channel}.webp',mat+'-'+channel)
 for name in ['moss','fern']:add(name+'.glb','realism-25mb-v1/'+name+'.glb')
 add('boulder.glb','nature-common/boulder.glb')
 if id=='800mb':
  # Exact original CC0 source is fetched on demand, not stored in this workspace.
  files.append({'name':'lighting.hdr','path':'/optional/nature-common/misty-pines-2k.hdr','bytes':7050893,'sha256':'3fcc1574bd6b07bddc2c946a7025d47d48aa4ec84e8454b1ffb22c0c996ec5b3'})
 else:add('lighting.hdr','nature-common/misty-pines.hdr')
 mem=sum(int(f.get('width',0)*f.get('height',0)*4*4/3) for f in files)
 obj={'version':2,'id':id,'totalBytes':sum(f['bytes'] for f in files),'textureGpuEstimate':mem,'files':files}
 (folder/'manifest.json').write_text(json.dumps(obj,indent=2));print(id,obj['totalBytes'],round(mem/1048576,1),'MiB texture estimate')
