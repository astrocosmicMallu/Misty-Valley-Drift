import * as T from 'three/webgpu';
import {currentAt} from './current';
import {bedHabitat} from './riverProfile';
import {skyWeather} from './skyWeather';
/** Low-resolution hydrological shelter lookup. Never changes flow, contact,
 * wave geometry or buoyancy; only unresolved capillary optics are reduced. */
export class CalmWaterField{
 readonly origin=new T.Vector2();readonly data=new Uint8Array(32*64*4);readonly texture=new T.DataTexture(this.data,32,64,T.RGBAFormat);private last=-10;
 constructor(){this.texture.name='Backwater optical shelter';this.texture.minFilter=this.texture.magFilter=T.LinearFilter;this.texture.needsUpdate=true}
 sampleShelter(x:number,z:number){const u=(x-this.origin.x)/48,v=(z-this.origin.y)/96;if(u<0||u>1||v<0||v>1)return 0;const smooth=T.MathUtils.smoothstep,edge=smooth(u,0,.06)*smooth(v,0,.06)*smooth(1-u,0,.06)*smooth(1-v,0,.06),px=T.MathUtils.clamp(u*32-.5,0,31),py=T.MathUtils.clamp(v*64-.5,0,63),ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy,at=(a:number,b:number)=>this.data[(Math.min(b,63)*32+Math.min(a,31))*4]/255;return ((at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy)*edge}
 update(x:number,s:number,t:number){if(t-this.last<1&&Math.hypot(x-this.origin.x-24,-s-this.origin.y-48)<3)return;this.last=t;this.origin.set(x-24,-s-48);
 for(let y=0;y<64;y++)for(let ix=0;ix<32;ix++){const f=currentAt(this.origin.x+(ix+.5)/32*48,-(this.origin.y+(y+.5)/64*96),t),wind=skyWeather.wind.value.length()*.4*(1-f.eddy*.8),calm=(1-T.MathUtils.smoothstep(f.speed,.12,.62))*(1-f.turbulence)*(1-T.MathUtils.smoothstep(wind,1.5,4));const px=this.origin.x+(ix+.5)/32*48,station=-(this.origin.y+(y+.5)/64*96),habitat=bedHabitat(px,station),sediment=T.MathUtils.clamp(.035+f.turbulence*.34+habitat.sand*f.speed*.075+skyWeather.coverage.value**3*.18,0,.8),at=(y*32+ix)*4;this.data[at]=Math.round(calm*255);this.data[at+1]=Math.round((f.x/4.8+.5)*255);this.data[at+2]=Math.round((f.s/4.8+.5)*255);this.data[at+3]=Math.round(sediment*255)}this.texture.needsUpdate=true;
 }
}
