import * as T from 'three/webgpu';
import {uniform} from 'three/tsl';
import {LIVE_SUN} from '../engine/solar';
import {dayLight,moonDirection} from '../engine/celestial';

/** The sun/moon direction and eight horizon weights are uniform across all
 * fragments and mountain ranges. Calculate them once when lighting changes,
 * instead of repeating eight powers for every mountain pixel. */
export const mountainHorizonA=uniform(new T.Vector4());
export const mountainHorizonB=uniform(new T.Vector4());
export const mountainHorizonInverseWeight=uniform(0);
export const mountainHorizonElevation=uniform(0);
const direction=new T.Vector3(),weights=new Float64Array(8);
const angles=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)] as const);
let previous=[NaN,NaN,NaN,NaN,NaN,NaN,NaN];
export function updateMountainLighting(){
 const a=moonDirection.value,b=LIVE_SUN.value,t=dayLight.value;
 if(previous[0]===a.x&&previous[1]===a.y&&previous[2]===a.z&&previous[3]===b.x&&previous[4]===b.y&&previous[5]===b.z&&previous[6]===t)return;
 previous[0]=a.x;previous[1]=a.y;previous[2]=a.z;previous[3]=b.x;previous[4]=b.y;previous[5]=b.z;previous[6]=t;
 direction.set(a.x*(1-t)+b.x*t,a.y*(1-t)+b.y*t,a.z*(1-t)+b.z*t).normalize();
 let sum=.0001;for(let i=0;i<8;i++){const [x,z]=angles[i];const w=Math.max(0,direction.x*x+direction.z*z)**12;weights[i]=w;sum+=w}
 mountainHorizonA.value.set(weights[0],weights[1],weights[2],weights[3]);mountainHorizonB.value.set(weights[4],weights[5],weights[6],weights[7]);
 mountainHorizonInverseWeight.value=1/sum;mountainHorizonElevation.value=direction.y/Math.max(.02,Math.hypot(direction.x,direction.z));
}
