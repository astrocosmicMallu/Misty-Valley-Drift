import {riverConditions,STORM_WAVES} from './riverConditions';
import {solarPower} from '../engine/celestial';
import {LONG_WAVES,SHORT_WAVES,spectrumHeight} from './waveField';
import type {LocalWater} from './localWater';
import * as T from 'three/webgpu';
import {uniform} from 'three/tsl';
import {SUN_DIRECTION} from '../engine/solar';
/** Snell-refracted rays: periodic background plus a world-space near-boat
 * receiver with bow-wake and paddle-normal perturbations. Representative depth,
 * not full path-traced transport or a coupled fluid simulation. */
export class WaterCaustics{
 localSurface?:LocalWater;windDamping?:(x:number,z:number)=>number;
 readonly size=128;readonly period=6;readonly depth=1.7;readonly step=.125;
 a:T.DataTexture;b:T.DataTexture;localA:T.DataTexture;localB:T.DataTexture;
 origin=uniform(new T.Vector2(-6,-12));blend=uniform(0);strength=uniform(1);userStrength=uniform(1);
 private rays:number;private jitterX:Float64Array;private jitterZ:Float64Array;private accumulation=new Float32Array(128*128);private nextTime=.125;
 private boat=new T.Vector4();private events:T.Vector4[]=[];
 constructor(mobile:boolean){
 this.rays=mobile?80:128;
 // The stratification is static across every refresh. Cache it once instead
 // of hashing every ray for both evolving receiver maps eight times a second.
 this.jitterX=new Float64Array(this.rays*this.rays);this.jitterZ=new Float64Array(this.rays*this.rays);
 for(let j=0;j<this.rays;j++)for(let i=0;i<this.rays;i++){let hash=Math.imul(i+1,73856093)^Math.imul(j+1,19349663);hash^=hash>>>13;hash=Math.imul(hash,1274126177);const at=j*this.rays+i;this.jitterX[at]=(i+.18+(hash>>>0)/4294967296*.64)/this.rays;this.jitterZ[at]=(j+.18+((Math.imul(hash,1597334677)>>>0)/4294967296)*.64)/this.rays}
 const make=(repeat=true)=>{const tex=new T.DataTexture(new Uint8Array(this.size*this.size*4),this.size,this.size,T.RGBAFormat);tex.wrapS=tex.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;return tex};
 this.a=make();this.b=make();this.localA=make(false);this.localB=make(false);this.fill(this.a,0);this.fill(this.b,this.step);this.fill(this.localA,0,true);this.fill(this.localB,this.step,true);
 }
 private fill(texture:T.DataTexture,t:number,local=false){
 if(SUN_DIRECTION.y<.015){(texture.image.data as Uint8Array).fill(0);texture.needsUpdate=true;return}
 const n=this.rays,size=this.size,acc=this.accumulation;acc.fill(0);const k=2*Math.PI/this.period,eta=1/1.333,ix=-SUN_DIRECTION.x,iy=-SUN_DIRECTION.y,iz=-SUN_DIRECTION.z;
 const flatA=eta*SUN_DIRECTION.y-Math.sqrt(1-eta*eta*(1-SUN_DIRECTION.y**2));const flatY=eta*iy+flatA;
 const flatX=eta*ix*this.depth/-flatY,flatZ=eta*iz*this.depth/-flatY;
 const width=local?12:this.period,height=local?16:this.period,ox=local?this.origin.value.x:0,oz=local?this.origin.value.y:0;
 const hx=Math.sin(this.boat.w),hz=-Math.cos(this.boat.w),rx0=Math.cos(this.boat.w),rz0=Math.sin(this.boat.w),drive=T.MathUtils.smoothstep(Math.abs(this.boat.z),.08,1.8);
 const shortHeights=new Float64Array(SHORT_WAVES.length),needHeight=local&&!!this.windDamping,fastClearMobile=needHeight&&n===80&&riverConditions.storm<=0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const at=j*n+i,x=ox+this.jitterX[at]*width-(local?flatX:0),z=oz+this.jitterZ[at]*height-(local?flatZ:0);
  // Unequal, phase-offset spectral components shared with the actual water.
  // No regular three-wave hexagonal interference grid.
  let dx=0,dz=0;let wi=0;for(const [amp,kx,kz,omega,phase] of SHORT_WAVES){const angle=x*kx+z*kz+t*omega+phase,c=amp*Math.cos(angle);dx+=c*kx;dz+=c*kz;if(needHeight&&!fastClearMobile)shortHeights[wi++]=amp*Math.sin(angle)}
  if(local){
   let waveHeight=0,stormHeight=0;
   for(const [amp,kx,kz,omega,phase] of LONG_WAVES){const angle=x*kx+z*kz+t*omega+phase,c=amp*Math.cos(angle);dx+=c*kx;dz+=c*kz;if(needHeight&&!fastClearMobile)waveHeight+=amp*Math.sin(angle)}
   if(needHeight&&!fastClearMobile)for(const h of shortHeights)waveHeight+=h;
   if(riverConditions.storm>0)for(const [amp,k,omega,phase] of STORM_WAVES){const angle=(x*riverConditions.windX+z*riverConditions.windZ)*k+t*omega+phase,c=amp*riverConditions.storm*k*Math.cos(angle);dx+=c*riverConditions.windX;dz+=c*riverConditions.windZ;if(needHeight)stormHeight+=amp*riverConditions.storm*Math.sin(angle)}
   if(this.windDamping){const d=.15,atten=this.windDamping(x,z),height=fastClearMobile?spectrumHeight(x,z,t):waveHeight+stormHeight,gx=(this.windDamping(x+d,z)-this.windDamping(x-d,z))/(2*d),gz=(this.windDamping(x,z+d)-this.windDamping(x,z-d))/(2*d);dx=dx*atten+height*gx;dz=dz*atten+height*gz}
   if(this.localSurface){const d=.18;dx+=(this.localSurface.sampleHeight(x+d,z)-this.localSurface.sampleHeight(x-d,z))/(2*d);dz+=(this.localSurface.sampleHeight(x,z+d)-this.localSurface.sampleHeight(x,z-d))/(2*d)}
   const bx=x-this.boat.x,bz=z-this.boat.y,behind=3.45-(bx*hx+bz*hz),across=bx*rx0+bz*rz0;
   if(behind>0&&behind<14){const arm=Math.abs(Math.abs(across)-behind*.27-.08),env=Math.exp(-behind*.18-arm*4)*drive;const c=Math.cos(Math.abs(across)*5-behind*2-t*2.6)*env*.025;dx+=c*(Math.sign(across)*5*rx0+2*hx);dz+=c*(Math.sign(across)*5*rz0+2*hz)}
   for(const e of this.events){const age=t-e.z;if(age<0||age>6||e.w===0)continue;const ex=x-e.x,ez=z-e.y,d=Math.max(.02,Math.hypot(ex,ez)),f=d-age*1.1;if(Math.abs(f)>1.5)continue;const env=Math.exp(-3.5*f*f-age*.38)*e.w;const dh=.028*env*(16*Math.cos(16*f)-7*f*Math.sin(16*f));dx+=dh*ex/d;dz+=dh*ez/d}
  }
  const inv=1/Math.hypot(dx,1,dz),nx=-dx*inv,ny=inv,nz=-dz*inv,cosI=-(ix*nx+iy*ny+iz*nz);if(cosI<=0)continue;
  const a=eta*cosI-Math.sqrt(1-eta*eta*(1-cosI*cosI)),rx=eta*ix+a*nx,ry=eta*iy+a*ny,rz=eta*iz+a*nz;
  let u=(x+rx*this.depth/-ry-ox)/width*size,v=(z+rz*this.depth/-ry-oz)/height*size;
  if(local){if(u<0||v<0||u>=size-1||v>=size-1)continue}else{u=(u%size+size)%size;v=(v%size+size)%size}
  const u0=Math.floor(u),v0=Math.floor(v),fu=u-u0,fv=v-v0,weight=cosI/Math.max(.05,SUN_DIRECTION.y);
  acc[v0*size+u0]+=weight*(1-fu)*(1-fv);acc[v0*size+(u0+1)%size]+=weight*fu*(1-fv);acc[((v0+1)%size)*size+u0]+=weight*(1-fu)*fv;acc[((v0+1)%size)*size+(u0+1)%size]+=weight*fu*fv;
 }
 const data=texture.image.data as Uint8Array,expected=n*n/(size*size);
 for(let i=0;i<acc.length;i++){
  const x=i%size,y=Math.floor(i/size),left=y*size+(x+size-1)%size,right=y*size+(x+1)%size,up=((y+size-1)%size)*size,down=((y+1)%size)*size;
  const smooth=acc[i]*.25+(acc[left]+acc[right]+acc[up+x]+acc[down+x])*.125+(acc[up+(x+size-1)%size]+acc[up+(x+1)%size]+acc[down+(x+size-1)%size]+acc[down+(x+1)%size])*.0625;
  const value=T.MathUtils.clamp((smooth/expected-.45)/2.4,0,1),b=Math.round(value*255);data[i*4]=data[i*4+1]=data[i*4+2]=b;data[i*4+3]=255}
 texture.needsUpdate=true;
 }
 update(t:number,x=this.boat.x,s=-this.boat.y,speed=this.boat.z,heading=this.boat.w,events=this.events){
 this.strength.value=solarPower.value*this.userStrength.value;this.boat.set(x,-s,speed,heading);this.events=events;
 const ox=Math.floor(x/4)*4-6,oz=Math.floor(-s/4)*4-12,changed=ox!==this.origin.value.x||oz!==this.origin.value.y;
 if(changed){this.origin.value.set(ox,oz);this.fill(this.localA,t,true)}
 if(t>this.nextTime||changed){(this.a.image.data as Uint8Array).set(this.b.image.data as Uint8Array);this.a.needsUpdate=true;if(!changed){(this.localA.image.data as Uint8Array).set(this.localB.image.data as Uint8Array);this.localA.needsUpdate=true}this.nextTime=Math.floor(t/this.step)*this.step+this.step;this.fill(this.b,this.nextTime);this.fill(this.localB,this.nextTime,true)}
 this.blend.value=T.MathUtils.clamp((t-(this.nextTime-this.step))/this.step,0,1);
 }
}
