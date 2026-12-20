import {Fn,vec3,fract,dot,mix,floor,vec2,float,fwidth} from 'three/tsl';
import type {Node} from 'three/webgpu';
/** Arithmetic-only value noise. No generated textures, samplers or downloads. */
const hash2=Fn(([p]:[Node<'vec2'>])=>{
 const h=fract(vec3(p.x,p.y,p.x).mul(.1031)).toVar();
 h.addAssign(dot(h,h.yzx.add(33.33)));
 return fract(h.x.add(h.y).mul(h.z));
});
export const mountainNoise=Fn(([p]:[Node<'vec2'>])=>{
 const cell=floor(p),f=fract(p),u=f.mul(f).mul(float(3).sub(f.mul(2)));
 return mix(mix(hash2(cell),hash2(cell.add(vec2(1,0))),u.x),mix(hash2(cell.add(vec2(0,1))),hash2(cell.add(vec2(1,1))),u.x),u.y);
});
/** World-aligned projections; coordinates are floating-origin relative so the
 * distant ranges can recenter with the kayak without textures swimming. */
export function mountainTriplanar(p:Node<'vec3'>,normal:Node<'vec3'>,scale:number){
 const squared=normal.mul(normal),a=squared.mul(squared),w=a.div(a.x.add(a.y).add(a.z).max(.0001));
 return mountainNoise(p.yz.mul(scale)).mul(w.x).add(mountainNoise(p.xz.mul(scale)).mul(w.y)).add(mountainNoise(p.xy.mul(scale)).mul(w.z));
}
/** Suppress subpixel frequencies instead of shimmering high-contrast grain. */
export function mountainBandlimit(p:Node<'vec3'>,scale:number){return fwidth(p.mul(scale)).length().smoothstep(.3,1.1).oneMinus();}

/** One cheap world-space micrograin hash, only visible above pixel footprint. */
export const mountainGrain=Fn(([p]:[Node<'vec3'>])=>{
 const h=fract(floor(p).mul(.1031)).toVar();h.addAssign(dot(h,h.zyx.add(31.32)));return fract(h.x.add(h.y).mul(h.z));
});
