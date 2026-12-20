import type {WaterCaustics} from './caustics';
import * as T from 'three/webgpu';
import {float,shadow,nodeObject,texture,mix,vec2,Fn,sin,cos} from 'three/tsl';
import {cloudLightTransmission} from './skyWeather';
import {LIVE_SUN} from '../engine/solar';
import {positionWorld} from 'three/tsl';
const cache=new WeakMap<T.Scene,T.Node<'float'>>();
/** One shared node for custom water/underwater radiance. Reuses the scene's
 * real sun shadow map and actual forest casters, never a projected leaf card. */
export function riverSunVisibility(scene:T.Scene){let node=cache.get(scene);if(!node){const sun=scene.children.find(o=>(o as T.DirectionalLight).isDirectionalLight) as T.DirectionalLight|undefined;const receiver=sun?(nodeObject(shadow(sun)) as unknown as T.Node<'float'>):float(1);node=Fn((builder)=>{if((builder.material as T.Material & {isShadowPassMaterial?:boolean}).isShadowPassMaterial)return float(1);return receiver.mul(cloudLightTransmission(positionWorld,LIVE_SUN))})();cache.set(scene,node)}return node}

/** Shared receiver caustics on submerged plants and animals; the same moving
 * Snell receiver maps as the existing bed, rather than a separate sine grid. */
export function underwaterCaustic(scene:T.Scene):T.Node<'float'>{
 const c=scene.userData.riverCaustics as WaterCaustics|undefined;if(!c)return float(1);
 const q=positionWorld.xz.sub(c.origin).div(vec2(12,16)),edge=q.x.smoothstep(.02,.13).mul(q.y.smoothstep(.02,.13)).mul(q.x.oneMinus().smoothstep(.02,.13)).mul(q.y.oneMinus().smoothstep(.02,.13));
 const broad=mix(texture(c.a,causticUV()).r,texture(c.b,causticUV()).r,c.blend),local=mix(texture(c.localA,q).r,texture(c.localB,q).r,c.blend);
 const submerged=riverReceiverMask();
 return mix(broad,local,edge).sub(.07).max(0).mul(submerged).mul(c.strength).mul(riverSunVisibility(scene)).mul(1.5).add(1);
}

/** Channel footprint AND shallow submerged depth: no caustics on dry banks. */
export function riverReceiverMask(){
 const s=positionWorld.z.negate(),cx=sin(s.mul(.013)).mul(14).add(sin(s.mul(.032)).mul(4));
 const hw=sin(s.mul(.021)).mul(2).add(11.5).sub(cos(s.mul(.025).sub(1.3)).mul(.5).add(.5).pow(8).mul(2.2));
 const bank=positionWorld.x.sub(cx).abs().div(hw),depth=positionWorld.y.negate();
 return depth.smoothstep(.06,.38).mul(depth.max(0).mul(-.32).exp()).mul(bank.smoothstep(.90,1).oneMinus());
}

/** Slowly varying receiver distortion disrupts repetition of the existing six-metre tile.
 * The near-boat map is not warped, preserving direct wake/paddle response there. */
export function causticUV(){const p=positionWorld.xz;return p.add(vec2(sin(p.y.mul(.17)),sin(p.x.mul(.13))).mul(.65)).div(6)}
