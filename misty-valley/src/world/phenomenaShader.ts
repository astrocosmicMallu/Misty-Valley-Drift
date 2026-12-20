import type {Node} from 'three/webgpu';
import {Fn,If,vec2,vec3,float,color,texture,sin,cos,mix,fwidth} from 'three/tsl';
import {skyPhenomena as fx} from './skyPhenomena';
import {skyWeather} from './skyWeather';
import {LIVE_SUN} from '../engine/solar';
import {moonDirection,moonRadiance,dayLight} from '../engine/celestial';
const gaussian=(x:Node<'float'>,width:number)=>x.div(width).pow(2).negate().exp();
/** All radiance is evaluated in sky directions, behind normal cloud extinction
 * and foreground geometry; it also enters the existing planar water reflector. */
export const atmosphericRadiance=Fn(([dir]:[Node<'vec3'>])=>{
 const out=vec3(0).toVar(),h=dir.y.max(0),t=skyWeather.clock;
 const p=dir.xz.div(h.add(.18)),n=(q:Node<'vec2'>)=>texture(skyWeather.noise,q);
 // Optional optical families remain environmentally gated, even when enabled.
 If(fx.iceOptics.greaterThan(.00001),()=>{
 for(const source of [{d:LIVE_SUN,strength:dayLight},{d:moonDirection,strength:moonRadiance.r.mul(12)}]){
 const angle=dir.dot(source.d).clamp(-.99999,.99999).acos();
 const ring=vec3(gaussian(angle.sub(.379),.007),gaussian(angle.sub(.385),.009),gaussian(angle.sub(.393),.010));
 const sameHeight=gaussian(dir.y.sub(source.d.y),.015),parhelia=ring.mul(sameHeight).mul(float(1).sub(source.d.y.smoothstep(.35,.60))).mul(2.5);
 out.addAssign(ring.mul(.22).add(parhelia).mul(source.strength).mul(fx.iceOptics).mul(.65));
 }
 });
 If(fx.corona.greaterThan(.00001),()=>{
 const source=LIVE_SUN,angle=dir.dot(source).clamp(-.99999,.99999).acos();
 const density=n(p.mul(.24).add(vec2(t.mul(.0001),0))).a.smoothstep(.30,.62);
 const rings=vec3(gaussian(angle.sub(.032),.006),gaussian(angle.sub(.026),.006),gaussian(angle.sub(.021),.005)).add(vec3(gaussian(angle.sub(.065),.007),gaussian(angle.sub(.055),.007),gaussian(angle.sub(.047),.006)).mul(.25));
 out.addAssign(rings.mul(fx.corona).mul(density).mul(dayLight).mul(.5));
 });
 If(fx.zodiacal.greaterThan(.00001),()=>{
 const plane=gaussian(dir.dot(fx.eclipticPole),.085),sunward=dir.dot(LIVE_SUN).smoothstep(.05,.90).pow(2);
 out.addAssign(color('#bdb7a1').mul(plane).mul(sunward).mul(fx.zodiacal).mul(h.smoothstep(.02,.12)).mul(.022));
 });
 // Mesospheric airglow: broad, extremely faint, non-magnetic gravity waves.
 const waves=sin(h.mul(68).add(n(p.mul(.09).add(vec2(t.mul(.00004),0))).b.mul(5)).add(t.mul(.006))).mul(.5).add(.5);
 out.addAssign(mix(color('#64332e'),color('#43825d'),h.smoothstep(.12,.42)).mul(waves.mul(.55).add(.45)).mul(fx.airglow).mul(.006).mul(h.smoothstep(.01,.14)));
 If(fx.belt.greaterThan(.0001),()=>{
 const anti=dir.xz.normalize().dot(LIVE_SUN.xz.normalize()).negate().smoothstep(.40,.98);
 const depression=LIVE_SUN.y.negate().max(0),shadowHeight=depression.mul(.65).add(.025);
 const earth=gaussian(h.sub(shadowHeight.mul(.4)),.065).mul(anti).mul(fx.belt);
 const band=gaussian(h.sub(shadowHeight.add(.065)),.044).mul(anti).mul(fx.belt);
 out.addAssign(color('#d78799').mul(band).mul(.24));out.subAssign(color('#20283b').mul(earth).mul(.055));
 });
 If(fx.noctilucent.greaterThan(.0001),()=>{
 const q=p.mul(vec2(.17,.58)).add(skyWeather.highOffset.mul(.000008)).add(vec2(t.mul(.00015),t.mul(-.00009)));
 const warp=n(q.mul(.7)).g;
 const grain=n(q.mul(7.37).add(vec2(t.mul(.00013),0))).b;
 const wave=sin(q.y.mul(95).add(warp.mul(23)).add(grain.mul(9)).add(sin(q.x.mul(23)).mul(2.6)).add(t.mul(.018))).mul(.5).add(.5).pow(4);
 const crossed=sin(q.x.mul(63).add(grain.mul(14)).sub(q.y.mul(21)).add(t.mul(.011))).mul(.5).add(.5).pow(6);
 const filaments=n(q.mul(vec2(1.7,3.1))).a.smoothstep(.43,.67).mul(wave.mul(.60).add(crossed.mul(.3)).add(.10));
 const sunward=dir.xz.normalize().dot(LIVE_SUN.xz.normalize()).smoothstep(-.35,.8);
 out.addAssign(mix(color('#2684c7'),color('#afdef2'),wave).mul(filaments).mul(fx.noctilucent).mul(sunward.mul(.8).add(.2)).mul(h.smoothstep(.02,.10)).mul(float(1).sub(h.smoothstep(.38,.7))).mul(.32));
 });
 If(fx.nacreous.greaterThan(.0001),()=>{
 const q=p.mul(vec2(.18,.40)).add(skyWeather.highOffset.mul(.000007)).add(vec2(t.mul(.00007),t.mul(.00003)));
 const warp=n(q).b,body=n(q.add(vec2(warp.mul(.11),0))).a.smoothstep(.49,.64);
 const lens=sin(q.y.mul(21).add(warp.mul(6))).mul(.5).add(.5).pow(2);
 const phase=dir.dot(LIVE_SUN).mul(28).add(warp.mul(12)).add(t.mul(.009));
 const iridescent=vec3(cos(phase),cos(phase.add(2.09)),cos(phase.add(4.18))).mul(.26).add(.52);
 out.addAssign(iridescent.mul(body).mul(lens).mul(fx.nacreous).mul(h.smoothstep(.025,.12)).mul(float(1).sub(h.smoothstep(.55,.82))).mul(.75));
 });
 If(fx.pillar.greaterThan(.0001),()=>{
 const sources=[{direction:LIVE_SUN,radiance:mix(color('#ffb96c'),color('#fff1cf'),dayLight).mul(dayLight.mul(.7).add(.05))},{direction:moonDirection,radiance:moonRadiance.mul(1.5)},...fx.artificial];
 for(const source of sources){
 const d=source.direction,az=dir.xz.normalize().sub(d.xz.normalize()).length();
 const shimmer=sin(h.mul(150).add(t.mul(.31))).mul(sin(t.mul(.17)).mul(.07)).add(.93);
 const vertical=h.sub(d.y).abs().div(.12).negate().exp().mul(float(1).sub(h.smoothstep(.55,.85)));
 const column=gaussian(az,.007).add(gaussian(az,.020).mul(.15)).mul(vertical).mul(shimmer).mul(fx.pillar);
 out.addAssign(source.radiance.mul(column).mul(.50));
 }
 });
 for(const meteor of fx.meteors){If(meteor.head.w.greaterThan(.00001),()=>{
 const head=meteor.head.xyz,tail=meteor.tail.xyz,segment=head.sub(tail),length2=segment.dot(segment).max(.00000001);
 const along=dir.sub(tail).dot(segment).div(length2).clamp(0,1),closest=tail.add(segment.mul(along)).normalize();
 const distance=dir.sub(closest).length(),width=meteor.tail.w.max(fwidth(dir).length().mul(.35));
 const streak=distance.div(width).pow(2).negate().exp().mul(along.mul(.85).add(.15));
 const glow=distance.div(width.mul(3.5)).pow(2).negate().exp().mul(.12);
 out.addAssign(mix(color('#dda47d'),color('#d9ecff'),along).mul(streak.add(glow)).mul(meteor.head.w));
 })}
 return out;
});
/** Prism refraction: horizontal plate ice, red on top, violet below. The
 * emerging elevation follows sin²(e)=sin²(sun elevation)-(n²-1). */
export function circumhorizontalRadiance(dir:Node<'vec3'>,cirrus:Node<'float'>){
 return Fn(()=>{const out=vec3(0).toVar();If(fx.arc.greaterThan(.0001),()=>{
 const sun2=LIVE_SUN.y.pow(2),red=sun2.sub(1.306**2-1).max(0).sqrt(),green=sun2.sub(1.311**2-1).max(0).sqrt(),blue=sun2.sub(1.317**2-1).max(0).sqrt();
 const az=dir.xz.normalize().dot(LIVE_SUN.xz.normalize()).smoothstep(.55,.92);
 const spectrum=vec3(gaussian(dir.y.sub(red),.006),gaussian(dir.y.sub(green),.006),gaussian(dir.y.sub(blue),.006));
 out.assign(spectrum.mul(az).mul(cirrus.mul(6).clamp(0,1)).mul(fx.arc).mul(.6));
 });return out;})();
}

/** Earth shadow is extinction of the base sky, not a luminous blue overlay. */
export function beltSky(base:Node<'vec3'>,dir:Node<'vec3'>){
 const anti=dir.xz.normalize().dot(LIVE_SUN.xz.normalize()).negate().smoothstep(.40,.98);
 const shadowTop=LIVE_SUN.y.negate().max(0).mul(.65).add(.025);
 const mask=float(1).sub(dir.y.smoothstep(shadowTop.sub(.025),shadowTop.add(.025))).mul(anti).mul(fx.belt);
 return mix(base,color('#28374e').mul(dayLight.mul(.4).add(.45)),mask.mul(.8));
}
