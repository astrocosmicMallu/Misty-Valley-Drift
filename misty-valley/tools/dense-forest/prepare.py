"""Transcode embedded images, preserving source geometry and transparency.
Inputs are the three user-supplied GLBs in /tmp/requested-tree-packs (download
from the archive, verify metadata MD5). No generated or replacement trees."""
from pathlib import Path
from PIL import Image
import io,json,struct,hashlib
src=Path('/tmp/requested-tree-packs');out=Path('public/optional/dense-forest-v1');out.mkdir(parents=True,exist_ok=True)
names={'lodbillboard_summer_trees_pack.glb':'billboard.glb','low_poly_trees_free.glb':'trees.glb','trees_and_bush_pack_lowpoly.glb':'bush.glb'}
expected=['39803cf91fa84c9db8a493d3b7bc27a8','2cff288abcce48ad2c4e93348d575fd9','d81a6466eead3f3993f9abd1fcdfd444']
manifest={'version':1,'files':[]}
for (source,dest),md5 in zip(names.items(),expected):
 data=(src/source).read_bytes();assert hashlib.md5(data).hexdigest()==md5
 size,typ=struct.unpack_from('<II',data,12);j=json.loads(data[20:20+size]);pos=20+size;bs,bt=struct.unpack_from('<II',data,pos);orig=data[pos+8:pos+8+bs];images={x['bufferView']:x for x in j['images']};new=bytearray()
 for i,v in enumerate(j['bufferViews']):
  block=orig[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
  if i in images:
   im=Image.open(io.BytesIO(block));im.thumbnail((512,512),Image.Resampling.LANCZOS);buf=io.BytesIO()
   if im.mode not in ('RGBA','LA'):
    im.convert('RGB').save(buf,format='JPEG',quality=85,optimize=True);images[i]['mimeType']='image/jpeg'
   else:
    im.save(buf,format='PNG',optimize=True);images[i]['mimeType']='image/png'
   block=buf.getvalue()
  while len(new)%4:new.append(0)
  v['byteOffset']=len(new);v['byteLength']=len(block);new.extend(block)
 while len(new)%4:new.append(0)
 j['buffers'][0]['byteLength']=len(new);raw=json.dumps(j,separators=(',',':')).encode();raw+=b' '*((-len(raw))%4);outdata=struct.pack('<III',0x46546c67,2,12+8+len(raw)+8+len(new))+struct.pack('<II',len(raw),0x4e4f534a)+raw+struct.pack('<II',len(new),0x004e4942)+new
 (out/dest).write_bytes(outdata);manifest['files'].append({'name':dest,'bytes':len(outdata),'sha256':hashlib.sha256(outdata).hexdigest()});print(source,'->',dest,len(outdata),flush=True)
manifest['totalBytes']=sum(x['bytes'] for x in manifest['files']);(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
