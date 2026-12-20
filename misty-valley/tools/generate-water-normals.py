"""Generate the authored periodic wind-wave normal field. Requires numpy, pillow."""
from pathlib import Path
import numpy as np
from PIL import Image
rng=np.random.default_rng(2027)
n=512
kx,ky=np.meshgrid(np.fft.fftfreq(n)*n,np.fft.fftfreq(n)*n)
k=np.hypot(kx,ky);k[0,0]=1
phase=rng.normal(size=(n,n))+1j*rng.normal(size=(n,n))
spectrum=np.exp(-(.9/k)**2)*np.exp(-(k/55)**2)/k**1.7
height=np.fft.ifft2(phase*spectrum).real
sx=np.fft.ifft2(np.fft.fft2(height)*1j*kx).real
sy=np.fft.ifft2(np.fft.fft2(height)*1j*ky).real
scale=max(sx.std(),sy.std())
sx=sx/scale*.12;sy=sy/scale*.12
normals=np.stack((-sx,-sy,np.ones_like(sx)),axis=2)
normals/=np.linalg.norm(normals,axis=2)[:,:,None]
path=Path(__file__).resolve().parent.parent/'public/assets/water-normal.png'
Image.fromarray(np.uint8(np.clip(normals*.5+.5,0,1)*255)).save(path)
print(path)
