import requests,json,pathlib,concurrent.futures
ids={'ground':['forest_floor','forest_leaves_02','brown_mud_leaves_01','forest_ground_04','forest_ground_05','forest_ground_06','forest_leaves_03','forest_leaves_04','grass_ground','grass_path_2','leafy_grass','leaf_scattered_gravel','dry_decay_leaves','forrest_ground_01','dirt_floor','farm_soil','brown_mud_02','brown_mud_03'], 'riverbed':['dry_river_pebbles','ganges_river_pebbles','clean_pebbles','gravel','gravel_stones'], 'rock':['rock_04','gray_rocks'], 'bark':['pine_bark']}
idsall=sum(ids.values(),[])
def get(id):
 s=requests.get('https://api.polyhaven.com/files/'+id,timeout=30);s.raise_for_status();j=s.json()
 return id,j
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex: result=dict(ex.map(get,idsall))
out={}
for cat,items in ids.items():
 out[cat]=[]
 for id in items:
  j=result[id];imgs=[]
  for typ in ['Diffuse','nor_gl']:
   try:
    f=j[typ]['2k']['jpg'];imgs.append({'url':f['url'],'bytes':f['size'],'md5':f['md5']})
   except KeyError: break
  if len(imgs)==2:
   out[cat].append({'id':id,'label':id.replace('_',' ').title(),'maps':imgs,'resolution':2048});print(cat,id,round(sum(x['bytes'] for x in imgs)/1e6,2))
pathlib.Path('/home/user/remote-candidates.json').write_text(json.dumps(out,indent=2))
# Pack choices are meaningful interchangeable real 2K materials, not filler.
h={'id':'misty_pines','label':'Misty Pines','url':'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/misty_pines_2k.hdr','bytes':7050893,'md5':'537d41bdb35b92952ee371b7ed7953b2'}
hdrs=[{'id':'forest_grove','label':'Forest Grove','url':'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/forest_grove_2k.hdr','bytes':7632285,'md5':'2720267c902baed37a1bbb6decdf6dea'},{'id':'sunset_forest','label':'Sunset Forest','url':'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/sunset_forest_2k.hdr','bytes':7301510,'md5':'e64eb5db0b0ed8b6cb63ac1025f31af6'}]
base={cat:[out[cat][0]] for cat in out};basebytes=sum(f['bytes'] for group in base.values() for item in group for f in item['maps'])+h['bytes'];print('base',basebytes)
choices=[('hdr',e,e['bytes']) for e in hdrs]+[(cat,e,sum(f['bytes'] for f in e['maps'])) for cat,arr in out.items() for e in arr[1:]]
# Dynamic programming approximates a target by 0.01 MB buckets; every candidate is an in-game choice.
dp={0:0}
for i,(_,_,n) in enumerate(choices):
 for x,mask in list(dp.items())[::-1]:
  k=x+round(n/10000)
  if k<=15000 and k not in dp:dp[k]=mask|(1<<i)
for target in [40,60,80,100,140,180]:
 key=min(dp,key=lambda k:abs(k*10000+basebytes-target*1_000_000)); mask=dp[key]
 groups={cat:list(arr) for cat,arr in base.items()};selected=[h]
 for i,(cat,item,_) in enumerate(choices):
  if mask>>i&1:
   if cat=='hdr':selected.append(item)
   else:groups[cat].append(item)
 size=sum(f['bytes'] for group in groups.values() for item in group for f in item['maps'])+sum(f['bytes'] for f in selected)
 data={'version':1,'targetMB':target,'bytes':size,'materials':groups,'environments':selected}
 folder=pathlib.Path('public/optional/remote-nature');folder.mkdir(exist_ok=True);(folder/f'{target}.json').write_text(json.dumps(data,indent=2));print(target,size,'material choices',sum(map(len,groups.values())),'hdrs',len(selected))
