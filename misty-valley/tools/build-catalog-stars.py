# Input: stars.6.json from https://github.com/ofrohn/d3-celestial/tree/master/data
# Run from project root; requires numpy and Pillow.
import gzip,json,numpy as np
from PIL import Image
W,H=4096,2048
im=np.zeros((H,W,3),np.float32)
stars=json.load(gzip.open('tools/stars-source.json.gz','rt',encoding='utf-8'))['features']
for s in stars:
 ra,dec=s['geometry']['coordinates'];m=s['properties']['mag'];bv=float(s['properties']['bv'] or .65)
 x=(.5-ra/360)*W%W;y=(.5-dec/180)*H
 # B-V based warm/cool tint; flux compressed for a display, not a radiometer.
 c=np.array([1,.9,.78]) if bv>.7 else np.array([.72,.84,1]) if bv<.1 else np.array([.96,.97,1])
 amp=min(1,10**(-.16*(m-0.0)));sigma=.46+max(0,3-m)*.17
 for iy in range(max(0,int(y)-5),min(H,int(y)+6)):
  for ix in range(int(x)-5,int(x)+6):
   v=amp*np.exp(-((ix+.5-x)**2+(iy+.5-y)**2)/(2*sigma*sigma));im[iy,ix%W]+=c*v
Image.fromarray(np.uint8(np.clip(im,0,1)**(1/2.2)*255)).save('public/assets/sky/stars-catalog.webp',lossless=True)
print(len(stars),'catalog stars')
