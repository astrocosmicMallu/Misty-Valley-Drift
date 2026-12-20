import * as T from 'three/webgpu';
/** Seeded periodic, smoothly interpolated noise. No network assets or runtime regeneration. */
export function cloudNoise(){
 const size=256,data=new Uint8Array(size*size*4);let seed=9317;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const grids=[8,16,32,64,128].map(n=>({n,a:Float32Array.from({length:n*n},random)}));
 const smooth=(v:number)=>v*v*(3-2*v);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 let sum=0,weight=0;
 grids.forEach(({n,a},i)=>{const fx=x/size*n,fy=y/size*n,ix=Math.floor(fx),iy=Math.floor(fy),u=smooth(fx-ix),v=smooth(fy-iy),w=2**(-i);const at=(dx:number,dy:number)=>a[((iy+dy)%n)*n+(ix+dx)%n];const f=(at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v;sum+=f*w;weight+=w});
 const j=(y*size+x)*4;data[j]=Math.round(sum/weight*255);data[j+1]=data[j];data[j+2]=data[j];data[j+3]=255;
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;tex.name='Seeded periodic cloud density';return tex;
}
