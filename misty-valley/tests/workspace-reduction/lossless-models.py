import json,struct,hashlib,io
from PIL import Image
ref=json.load(open('tests/workspace-reduction/lossless-model-reference.json'))
for item in ref:
 b=open(item['path'],'rb').read();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);data=b[28+n:]
 assert hashlib.sha256(b).hexdigest()==item['new_sha256']
 for field,h in item['geometry_metadata'].items():assert hashlib.sha256(json.dumps(j.get(field),sort_keys=True,separators=(',',':')).encode()).hexdigest()==h,(item['path'],field)
 for record in item['buffer_hashes']:
  v=j['bufferViews'][record['index']];raw=data[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];assert len(raw)==record['bytes'] and hashlib.sha256(raw).hexdigest()==record['sha256'],(item['path'],record['index'])
 for im in item['images']:
  image=j['images'][im['image']];assert image['mimeType']=='image/webp';v=j['bufferViews'][image['bufferView']];raw=data[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];img=Image.open(io.BytesIO(raw)).convert('RGBA');assert list(img.size)==im['size'] and hashlib.sha256(img.tobytes()).hexdigest()==im['rgba_sha256'],(item['path'],im['image'])
 assert 'EXT_texture_webp' in j['extensionsRequired'];print('PASS original RGBA pixels, geometry, skinning, animation and materials:',item['path'])
