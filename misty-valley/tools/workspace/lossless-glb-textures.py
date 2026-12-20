"""Losslessly encode selected embedded GLB PNG textures as required EXT_texture_webp.
Does not alter non-image buffer views (meshes, joints, inverse binds, animation).
Uses Pillow with WebP. Run before regenerating the corresponding pack manifest.
"""
import sys, os, struct, json, hashlib, io
from PIL import Image

def convert(path):
 original=open(path,'rb').read(); magic,version,total=struct.unpack_from('<III',original,0)
 assert (magic,version,total)==(0x46546c67,2,len(original))
 jlen,kind=struct.unpack_from('<II',original,12);assert kind==0x4e4f534a
 j=json.loads(original[20:20+jlen]);blen,bkind=struct.unpack_from('<II',original,20+jlen);assert bkind==0x004e4942
 binary=original[28+jlen:28+jlen+blen];assert len(j['buffers'])==1
 views=j['bufferViews'];original_views=[binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in views]
 images={im['bufferView']:i for i,im in enumerate(j.get('images',[])) if im.get('mimeType')=='image/png' and 'bufferView' in im};converted=set();image_report=[];chunks=[]
 for i,(v,raw) in enumerate(zip(views,original_views)):
  if i in images:
   source=Image.open(io.BytesIO(raw));img=source.convert('RGBA');out=io.BytesIO();source.save(out,'WEBP',lossless=True,method=6,exact=True);new=out.getvalue();decoded=Image.open(io.BytesIO(new)).convert('RGBA');assert decoded.size==img.size and decoded.tobytes()==img.tobytes(),(path,i,'pixel mismatch')
   if len(new)<len(raw):
    image_id=images[i];j['images'][image_id]['mimeType']='image/webp';converted.add(image_id);image_report.append({'image':image_id,'size':list(img.size),'original_bytes':len(raw),'webp_bytes':len(new),'rgba_sha256':hashlib.sha256(img.tobytes()).hexdigest()});raw=new
  while len(chunks)%4:chunks.append(0)
  v['byteOffset']=len(chunks);v['byteLength']=len(raw);chunks.extend(raw)
 for texture in j.get('textures',[]):
  if texture.get('source') in converted:
   image_id=texture.pop('source');texture.setdefault('extensions',{})['EXT_texture_webp']={'source':image_id}
 if converted:
  for key in ('extensionsUsed','extensionsRequired'):
   if 'EXT_texture_webp' not in j.setdefault(key,[]):j[key].append('EXT_texture_webp')
 while len(chunks)%4:chunks.append(0)
 j['buffers'][0]['byteLength']=len(chunks);text=json.dumps(j,separators=(',',':')).encode();text+=b' '*((-len(text))%4)
 result=struct.pack('<III',0x46546c67,2,12+8+len(text)+8+len(chunks))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(chunks),0x004e4942)+bytes(chunks)
 # Verify every non-image buffer view is byte-identical, including geometry,
 # skinning and animation streams (offsets are allowed to move).
 for i,v in enumerate(views):
  if i not in images or images[i] not in converted:assert bytes(chunks[v['byteOffset']:v['byteOffset']+v['byteLength']])==original_views[i]
 if len(result)>=len(original):raise ValueError('No saving: '+path)
 with open(path+'.tmp','wb') as f:f.write(result)
 os.replace(path+'.tmp',path)
 return {'path':path,'original_bytes':len(original),'new_bytes':len(result),'original_sha256':hashlib.sha256(original).hexdigest(),'new_sha256':hashlib.sha256(result).hexdigest(),'unchanged_non_image_views':len(views)-len(converted),'images':image_report}

if __name__=='__main__':
 result=[convert(p) for p in sys.argv[1:]]
 print(json.dumps(result,indent=2))
