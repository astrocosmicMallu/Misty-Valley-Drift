"""Download and resize embedded textures; preserve mesh, skin, and animation bytes."""
import hashlib,io,json,struct,urllib.request
from PIL import Image
source='https://media.animalanimator.com/free-3d-animated-darter-dragonfly/model/darter-dragonfly-rigged-animated.glb?v1=1'
data=urllib.request.urlopen(source,timeout=90).read()
assert hashlib.sha256(data).hexdigest()=='eabe63e8fa29f00c236e3b4b1ecda12cb5460887389cef20660ae3e6fa7f29a6'
n,typ=struct.unpack_from('<II',data,12); assert typ==0x4e4f534a
j=json.loads(data[20:20+n]); binary=data[28+n:]; image_views={im['bufferView']:im for im in j['images']}; result=bytearray()
for i,view in enumerate(j['bufferViews']):
 b=binary[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]
 if i in image_views:
  im=image_views[i]; img=Image.open(io.BytesIO(b));img.thumbnail((1024,1024),Image.Resampling.LANCZOS);out=io.BytesIO()
  if im['mimeType']=='image/png':img.save(out,format='PNG',optimize=True)
  else:img.convert('RGB').save(out,format='JPEG',quality=85,optimize=True)
  b=out.getvalue()
 while len(result)%4:result.append(0)
 view['byteOffset']=len(result);view['byteLength']=len(b);result.extend(b)
while len(result)%4:result.append(0)
j['buffers'][0]['byteLength']=len(result)
jb=json.dumps(j,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4)
output=struct.pack('<III',0x46546c67,2,12+8+len(jb)+8+len(result))+struct.pack('<II',len(jb),0x4e4f534a)+jb+struct.pack('<II',len(result),0x004e4942)+result
path='public/optional/dragonfly-v1/dragonfly.glb';open(path,'wb').write(output)
sha=hashlib.sha256(output).hexdigest(); manifest={'version':1,'file':'dragonfly.glb','bytes':len(output),'sha256':sha};open('public/optional/dragonfly-v1/manifest.json','w').write(json.dumps(manifest,indent=2)+'\n');print('source',len(data),'optimized',len(output),'sha256',sha,'skin',len(j['skins']),'animations',[x['name'] for x in j['animations']]);print('extensions',j.get('extensionsUsed'))
