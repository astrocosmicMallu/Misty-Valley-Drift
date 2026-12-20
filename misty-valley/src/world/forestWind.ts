import {Vector2} from 'three/webgpu';
import type {Node} from 'three/webgpu';
import {uniform,positionWorld,positionGeometry,vec3,sin} from 'three/tsl';
import {skyWeather} from './skyWeather';
export const forestWind={direction:uniform(new Vector2(1,0)),strength:uniform(1),speed:0,gust:0};
/** Same advected, broad gust envelope used by CPU rustling and GPU bending. */
export function windEnvelope(t:number,x:number,z:number){const phase=x*.043+z*.027;return .58+.23*Math.sin(t*.29-phase)+.14*Math.sin(t*.071-phase*.47)+.23*Math.max(0,Math.sin(t*.13-phase*.7))**4;}
export function updateForestWind(t:number,x:number,z:number,v=skyWeather.wind.value){const speed=v.length()*.4;forestWind.speed=speed;forestWind.strength.value=Math.min(2.5,speed/3);if(speed>.001)forestWind.direction.value.copy(v).normalize();forestWind.gust=windEnvelope(t,x,z);return {speed,gust:forestWind.gust};}
/** Root-pinned bending; world-space travelling gusts and smaller tip flutter.
 * Existing instanced geometry budgets are unchanged. No per-frame CPU matrices. */
export function forestBend(clock:Node<'float'>,height:number,amplitude:number,flutter=.035){
 const phase=positionWorld.x.mul(.043).add(positionWorld.z.mul(.027));
 const gust=sin(clock.mul(.29).sub(phase)).mul(.23).add(sin(clock.mul(.071).sub(phase.mul(.47))).mul(.14)).add(sin(clock.mul(.13).sub(phase.mul(.7))).max(0).pow(4).mul(.23)).add(.58);
 const spring=sin(clock.mul(1.05).add(phase)).mul(.22).add(.72);
 const tips=sin(clock.mul(3.6).add(positionGeometry.x.mul(2.2)).add(phase)).mul(flutter);
 const mask=positionGeometry.y.div(height).clamp(0,1).pow(2);
 const bend=gust.mul(spring).mul(amplitude).add(tips).mul(mask).mul(forestWind.strength);
 return vec3(bend.mul(forestWind.direction.x),0,bend.mul(forestWind.direction.y));
}
