"""Offline asset build: Poly Haven CC0 wood skeletons + reconstructed foliage volumes.
Downloads in /tmp/tree-tools/source, outputs only compact local glTF/WebP assets.
Uses numpy/Pillow/requests and MeshoptSimplifier installed in /tmp/tree-tools.
Original foliage is NOT aggressively decimated: textured twig cards are sampled
from the original foliage volume, retaining the original wood architecture.
"""
import os,json,subprocess,copy,shutil
from pathlib import Path
import numpy as np
from PIL import Image
import requests
ROOT='/tmp/tree-tools/source'; OUT='/home/user/misty-valley/public/assets/real-trees';os.makedirs(OUT,exist_ok=True)
# Sources remain temporary; the app needs only the compact outputs below.
os.makedirs('/tmp/tree-tools',exist_ok=True)
shutil.copy(Path(__file__).with_name('simplify-tree.mjs'),'/tmp/tree-tools/simplify.mjs')
for asset in ['fir_sapling_medium','tree_small_02']:
 d=ROOT+'/'+asset
 if not os.path.exists(d+'/'+asset+'.gltf'):
  meta=requests.get('https://api.polyhaven.com/files/'+asset,timeout=30).json()['gltf']['1k']['gltf']
  for filename,entry in [(asset+'.gltf',meta),*meta['include'].items()]:
   path=d+'/'+filename;os.makedirs(os.path.dirname(path),exist_ok=True)
   with requests.get(entry['url'],stream=True,timeout=120) as r:
    r.raise_for_status()
    with open(path,'wb') as f:
     for chunk in r.iter_content(1024*1024):f.write(chunk)

rng=np.random.default_rng(721)
g={'asset':{'version':'2.0','generator':'River tree asset pipeline — Poly Haven derivatives'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'materials':[],'images':[],'textures':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'extensionsUsed':['EXT_texture_webp'],'extensionsRequired':['EXT_texture_webp']};binary=bytearray();report=[]
def acc(a,typ,index=False):
 a=np.asarray(a,dtype='<u4' if index else '<f4');data=a.tobytes();offset=len(binary);binary.extend(data);binary.extend(b'\x00'*((-len(binary))%4));vi=len(g['bufferViews']);g['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(data),'target':34963 if index else 34962});i=len(g['accessors']);d={'bufferView':vi,'componentType':5125 if index else 5126,'count':len(a),'type':typ}
 if typ=='VEC3':d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 g['accessors'].append(d);return i
def primitive(p,n,uv,ix,mat):
 return {'attributes':{'POSITION':acc(p,'VEC3'),'NORMAL':acc(n,'VEC3'),'TEXCOORD_0':acc(uv,'VEC2')},'indices':acc(ix.reshape(-1),'SCALAR',True),'material':mat}
def addtex(path,name,alpha=None):
 im=Image.open(path).convert('RGB');im.thumbnail((1024,1024) if '_diff_' in path else (512,512))
 if alpha:im.putalpha(Image.open(alpha).convert('L').resize(im.size))
 im.save(OUT+'/'+name+'.webp',quality=88,method=6);i=len(g['images']);g['images'].append({'uri':name+'.webp','mimeType':'image/webp'});t=len(g['textures']);g['textures'].append({'sampler':0,'extensions':{'EXT_texture_webp':{'source':i}}});return t
for asset,selected,height in [('fir_sapling_medium',[0,1],14),('tree_small_02',[0],7.5)]:
 d=ROOT+'/'+asset;j=json.load(open(d+'/'+asset+'.gltf'));buf=open(d+'/'+j['buffers'][0]['uri'],'rb').read()
 def get(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.frombuffer(buf,dtype=dt,count=a['count']*w,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,w).copy()
 # Keep photographed diffuse, normals and ARM; supply the official matching alpha.
 foliage='twigs' if asset.startswith('fir') else 'leaves';alpha=d+'/alpha.png'
 if not os.path.exists(alpha):
  meta=requests.get('https://api.polyhaven.com/files/'+asset,timeout=30).json();u=meta[foliage+'_alpha']['1k']['png']['url'];r=requests.get(u,timeout=60);r.raise_for_status();open(alpha,'wb').write(r.content)
 mats=[]
 for mi,m in enumerate(j['materials']):
  mm=copy.deepcopy(m);mm.pop('extensions',None);texmap={}
  for channel in ['baseColorTexture','metallicRoughnessTexture']:
   t=m['pbrMetallicRoughness'][channel]['index'];texmap[t]=None
  texmap[m['normalTexture']['index']]=None
  for t in texmap:
   image=j['textures'][t]['source'];path=d+'/'+j['images'][image]['uri'];isfol=mi==1 and '_diff_' in path;texmap[t]=addtex(path,asset+'-'+str(image),alpha if isfol else None)
  for ch in ['baseColorTexture','metallicRoughnessTexture']:mm['pbrMetallicRoughness'][ch]['index']=texmap[mm['pbrMetallicRoughness'][ch]['index']];mm['pbrMetallicRoughness'][ch].pop('extensions',None)
  mm['normalTexture']['index']=texmap[mm['normalTexture']['index']];mm['normalTexture'].pop('extensions',None)
  mm['normalTexture']['scale']=.65
  if mi==1:mm['alphaMode']='MASK';mm['alphaCutoff']=.38
  mats.append(len(g['materials']));g['materials'].append(mm)
 for variant in selected:
  source=j['meshes'][variant];allp=np.concatenate([get(p['attributes']['POSITION']) for p in source['primitives']]);base=allp[:,1].min();scale=height/(allp[:,1].max()-base);wood=[];woodLow=[];fol=None
  for pr in source['primitives']:
   p=get(pr['attributes']['POSITION']);p[:,1]-=base;p*=scale;n=get(pr['attributes']['NORMAL']);uv=get(pr['attributes']['TEXCOORD_0']);ix=get(pr['indices']).ravel().astype(np.uint32)
   if pr['material']==1:fol=(p,n,uv,ix);continue
   # Baked UV transforms allow standard physical/node materials to match the source.
   tx=j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture'].get('extensions',{}).get('KHR_texture_transform',{});uv=uv*np.array(tx.get('scale',[1,1]))+np.array(tx.get('offset',[0,0]))
   target=min(len(ix), (3200 if asset.startswith('fir') else 3500)*3)
   p.astype('<f4').tofile('/tmp/tree-tools/pos.bin');ix.tofile('/tmp/tree-tools/ix.bin');subprocess.run(['node','/tmp/tree-tools/simplify.mjs',str(target)],check=True)
   si=np.fromfile('/tmp/tree-tools/out.bin',dtype='<u4');used,inv=np.unique(si,return_inverse=True);wood.append(primitive(p[used],n[used],uv[used],inv.astype(np.uint32),mats[pr['material']]))
   targetLow=min(len(ix),(700 if asset.startswith('fir') else 900)*3);subprocess.run(['node','/tmp/tree-tools/simplify.mjs',str(targetLow)],check=True);si=np.fromfile('/tmp/tree-tools/out.bin',dtype='<u4');used,inv=np.unique(si,return_inverse=True);woodLow.append(primitive(p[used],n[used],uv[used],inv.astype(np.uint32),mats[pr['material']]))
  p,n,uv,ix=fol;tris=ix.reshape(-1,3);areas=np.linalg.norm(np.cross(p[tris[:,1]]-p[tris[:,0]],p[tris[:,2]]-p[tris[:,0]]),axis=1);prob=areas/areas.sum()
  # Source-volume sampling preserves real canopy gaps and asymmetry. Two folded cards per spray.
  full=1600 if asset.startswith('fir') else 1500;choices=rng.choice(len(tris),full,p=prob);a=rng.random((full,1));b=rng.random((full,1));a=np.sqrt(a);centres=(1-a)*p[tris[choices,0]]+a*(1-b)*p[tris[choices,1]]+a*b*p[tris[choices,2]]
  rects=[(.17,.025,.45,.34),(.63,.03,.97,.37),(.31,.45,.64,.79),(.63,.45,.99,.86)] if asset.startswith('fir') else [(.005,.02,.39,.98),(.48,.02,.85,.69)]
  for lod,count in [(0,full),(1,600 if asset.startswith('fir') else 500),(2,180 if asset.startswith('fir') else 200)]:
   ps=[];ns=[];us=[];ids=[]
   for k,c in enumerate(centres[:count]):
    direction=c.copy();direction[1]=.3 if asset.startswith('fir') else .8;direction/=np.linalg.norm(direction)+1e-9
    yaw=rng.uniform(-.7,.7);direction=np.array([direction[0]*np.cos(yaw)-direction[2]*np.sin(yaw),direction[1],direction[0]*np.sin(yaw)+direction[2]*np.cos(yaw)]);direction/=np.linalg.norm(direction)
    side=np.cross(direction,[0,1,0]);side/=np.linalg.norm(side)+1e-9;normal=np.cross(side,direction)
    length=rng.uniform(.85,1.4) if asset.startswith('fir') else rng.uniform(.65,1.1)
    if lod:length*=1.3
    width=length*(.8 if asset.startswith('fir') else .55);r=rects[k%len(rects)];left,top,right,bottom=r
    for plane in range(2):
     xx=side if plane==0 else normal;nn=np.cross(xx,direction);start=len(ps);points=[c-xx*width*.5-direction*length*.4,c+xx*width*.5-direction*length*.4,c-xx*width*.5+direction*length*.6,c+xx*width*.5+direction*length*.6]
     ps.extend(points);ns.extend([nn]*4);us.extend([(left,bottom),(right,bottom),(left,top),(right,top)]);ids.extend([start,start+1,start+2,start+2,start+1,start+3])
   prims=(woodLow if lod==2 else wood)+[primitive(np.array(ps),np.array(ns),np.array(us),np.array(ids,dtype=np.uint32),mats[1])];name=('fir-'+str(variant) if asset.startswith('fir') else 'broadleaf')+'-lod'+str(lod);mesh=len(g['meshes']);g['meshes'].append({'name':name,'primitives':prims});node=len(g['nodes']);g['nodes'].append({'name':name,'mesh':mesh});g['scenes'][0]['nodes'].append(node);report.append({'name':name,'triangles':sum(g['accessors'][pr['indices']]['count']//3 for pr in prims),'height':height,'source':asset,'sprays':count})
g['buffers']=[{'uri':'trees.bin','byteLength':len(binary)}];open(OUT+'/trees.bin','wb').write(binary);json.dump(g,open(OUT+'/trees.gltf','w'),separators=(',',':'));json.dump(report,open(OUT+'/build-report.json','w'),indent=2);print(json.dumps(report,indent=2));print('Binary bytes',len(binary))
