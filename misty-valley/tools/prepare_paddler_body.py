"""Derive CC0 MakeHuman anatomical arm and seated clothed lower body.
No MakeHuman application code is imported. Geometry/UVs only; see asset credits.
"""
import gzip, json, math, pathlib, numpy as np
from PIL import Image,ImageFilter,ImageOps
ROOT=pathlib.Path(__file__).resolve().parents[1];src=ROOT/'tools/body-source';out=ROOT/'public/assets/body';out.mkdir(exist_ok=True)
if not (src/'skin-source.webp').is_file():
 raise SystemExit('Retired offline skin source is not stored locally. Run python3 tools/restore-retired-skin.py to restore it first.')
v=[];uv=[];faces=[];group=''
for line in gzip.open(src/'base.obj.gz', 'rt', encoding='utf-8').read().splitlines():
 a=line.split()
 if not a:continue
 if a[0]=='v':v.append(list(map(float,a[1:4])))
 elif a[0]=='vt':uv.append(list(map(float,a[1:3])))
 elif a[0]=='g':group=a[1]
 elif a[0]=='f' and group=='body':faces.append([(int(t.split('/')[0])-1,int(t.split('/')[1])-1) for t in a[1:]])
v=np.array(v)*.1;uv=np.array(uv);sk=json.loads(gzip.open(src/'default.mhskel.gz', 'rt', encoding='utf-8').read());weights=json.loads(gzip.open(src/'default_weights.mhw.gz', 'rt', encoding='utf-8').read())['weights']
def joint(b,part):return v[sk['joints'][sk['bones'][b][part]]].mean(0)
def norm(a):return a/max(np.linalg.norm(a),1e-10)
def weight(names):
 w=np.zeros(len(v))
 for name in names:
  for i,a in weights.get(name,[]):w[i]+=a
 return w
# Smooth original quads with Catmull-Clark, retaining UV seams as split topology.
def subdiv(pos,tex,fs):
 P=np.array(pos);U=np.array(tex);fp=[P[f].mean(0) for f in fs];fu=[U[f].mean(0) for f in fs];edges={};adj=[[] for _ in P];ve=[[] for _ in P]
 for fi,f in enumerate(fs):
  for a in f:adj[a].append(fi)
  for a,b in zip(f,f[1:]+f[:1]):edges.setdefault(tuple(sorted((a,b))),[]).append(fi)
 result=P.copy();eids={};p=list(P);t=list(U)
 for edge,ff in edges.items():
  a,b=edge;ve[a].append(edge);ve[b].append(edge);eids[edge]=len(p)
  p.append((P[a]+P[b]+sum((fp[f] for f in ff),np.zeros(3)))/(2+len(ff)) if len(ff)>1 else (P[a]+P[b])*.5);t.append((U[a]+U[b])*.5)
 for i in range(len(P)):
  boundary=[e[1] if e[0]==i else e[0] for e in ve[i] if len(edges[e])==1]
  if boundary:result[i]=P[i]*.75+P[boundary].mean(0)*.25
  elif adj[i]:
   n=len(adj[i]);F=np.mean([fp[f] for f in adj[i]],0);R=np.mean([(P[a]+P[b])*.5 for a,b in ve[i]],0);result[i]=(F+2*R+(n-3)*P[i])/n
 p[:len(P)]=list(result);new=[]
 for fi,f in enumerate(fs):
  center=len(p);p.append(fp[fi]);t.append(fu[fi])
  for j,a in enumerate(f):new.append([a,eids[tuple(sorted((a,f[(j+1)%len(f)])))],center,eids[tuple(sorted((f[j-1],a)))]])
 return np.array(p),np.array(t),new

def extract(keep,transform,filename,levels=1):
 selected=[f for f in faces if all(keep(i) for i,_ in f)];lookup={};P=[];U=[];F=[]
 for f in selected:
  row=[]
  for i,ti in f:
   key=(i,ti)
   if key not in lookup:lookup[key]=len(P);P.append(transform(i));U.append(uv[ti])
   row.append(lookup[key])
  F.append(row)
 for _ in range(levels):P,U,F=subdiv(P,U,F)
 idx=[]
 for f in F:
  for j in range(1,len(f)-1):idx.extend([f[0],f[j],f[j+1]])
 data={'position':np.array(P).round(7).flatten().tolist(),'uv':np.array(U).round(7).flatten().tolist(),'index':idx}
 (out/filename).write_text(json.dumps(data,separators=(',',':')));print(filename,len(P),len(idx)//3)

S=joint('upperarm01.L','head');E=joint('lowerarm01.L','head');W=joint('wrist.L','head');upper=norm(E-S);lower=norm(W-E);plane=norm(np.cross(upper,lower));L1=np.linalg.norm(E-S);L2=np.linalg.norm(W-E)
aw=weight(['upperarm01.L','upperarm02.L','lowerarm01.L','lowerarm02.L','wrist.L']);
def armCoord(i):
 p=v[i];tu=np.dot(p-S,upper)/L1;tf=np.dot(p-E,lower)/L2
 pu=S+upper*np.clip(tu,0,1)*L1;pf=E+lower*np.clip(tf,0,1)*L2
 if np.linalg.norm(p-pu)<np.linalg.norm(p-pf):axis=upper;base=S;u=tu;z=u*.38
 else:axis=lower;base=E;u=tf;z=.38+u*.37
 residual=p-(base+axis*np.dot(p-base,axis));x=np.dot(residual,plane);y=np.dot(residual,np.cross(axis,plane));return np.array([x,y,z])
coords=np.array([armCoord(i) for i in range(len(v))]);
extract(lambda i:aw[i]>.48 and coords[i,2]<.745 and coords[i,2]>-.03,lambda i:coords[i],'anatomical-arm.json',2)
# Lower-body LBS baked into a relaxed sit-in-kayak pose. Cloth material, no nude body.
matrices={};legNames=[]
for side,sign in [('L',-1),('R',1)]:
 H=joint('upperleg01.'+side,'head');K=joint('lowerleg01.'+side,'head');A=joint('foot.'+side,'head');T=joint('foot.'+side,'tail')
 hip=np.array([sign*.125,.135,.28]);knee=np.array([sign*.205,.205,-.31]);ankle=np.array([sign*.145,.09,-.82]);toe=np.array([sign*.145,.075,-1.02])
 for names,a,b,c,d in [(['upperleg01','upperleg02'],H,K,hip,knee),(['lowerleg01','lowerleg02'],K,A,knee,ankle),(['foot','toe1-1','toe1-2','toe2-1','toe2-2','toe3-1','toe3-2','toe4-1','toe4-2','toe5-1','toe5-2'],A,T,ankle,toe)]:
  z=norm(b-a);x=norm(np.cross([0,0,1],z));y=np.cross(z,x);Z=norm(d-c);X=norm(np.cross([0,1,0],Z));Y=np.cross(Z,X);M=np.column_stack([X,Y,Z])@np.diag([1.03,1.03,np.linalg.norm(d-c)/np.linalg.norm(b-a)])@np.column_stack([x,y,z]).T
  for name in names:matrices[name+'.'+side]=(a,c,M);legNames.append(name+'.'+side)
lw=weight(legNames+['pelvis','spine04','spine03','spine02','spine01']);acc=np.zeros_like(v);total=np.zeros(len(v))
for name in ['pelvis','spine04','spine03','spine02','spine01']:
 for i,w in weights.get(name,[]):
  acc[i]+=np.array([-v[i,0]*1.13,.135+(v[i,1]-.0486)*1.1,.28-(v[i,2]-.0123)])*w;total[i]+=w
for name,(a,c,M) in matrices.items():
 for i,w in weights.get(name,[]):acc[i]+=((M@(v[i]-a))+c)*w;total[i]+=w
for i in range(len(v)):
 if total[i]>0:acc[i]/=total[i]
extract(lambda i:lw[i]>.50 and v[i,1]<.14,lambda i:acc[i],'seated-legs.json',1)
extract(lambda i:.135<v[i,1]<.58 and abs(v[i,0])<.213,lambda i:np.array([-v[i,0]*1.36,.235+(v[i,1]-.14)*1.62,.30-(v[i,2]-.0123)*1.05]),'seated-torso.json',1)
im=Image.open(src/'skin-source.webp').convert('RGB');im.resize((2048,2048),Image.Resampling.LANCZOS).save(out/'body-skin.webp',quality=94)
# Restrained photo-derived microrelief, not measured scan displacement.
g=ImageOps.grayscale(im.resize((1024,1024)));a=np.array(g,dtype=float)/255;detail=a-np.array(g.filter(ImageFilter.GaussianBlur(2)),dtype=float)/255;dy,dx=np.gradient(detail);n=np.dstack([-dx*.45,dy*.45,np.ones_like(a)]);n/=np.linalg.norm(n,axis=2,keepdims=True);Image.fromarray(np.uint8((n*.5+.5)*255)).save(out/'body-normal.webp',quality=94)
