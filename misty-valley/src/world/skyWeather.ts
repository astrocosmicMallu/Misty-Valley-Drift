import {CLOUD_PROFILES,randomCloud,nextCloud,cloudHash,type CloudKind} from './cloudProfiles';
import * as T from 'three/webgpu';
import {Fn,uniform,texture,vec2,float,mix,sin,vec3,cos,dot,fract,If} from 'three/tsl';
import type {Node} from 'three/webgpu';

/** One packed density volume surrogate, generated once. Independent channels
 * and incommensurate domain warps prevent the old single sliding-noise look. */
function densityTexture(){
 const size=256,data=new Uint8Array(size*size*4);let seed=107391;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let channel=0;channel<4;channel++){
 const grids=[4,8,16,32,64,128].map(n=>({n,a:Float32Array.from({length:n*n},random)}));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 let sum=0,weight=0;for(let octave=0;octave<grids.length;octave++){
 const {n,a}=grids[octave],fx=x/size*n,fy=y/size*n,ix=Math.floor(fx),iy=Math.floor(fy);let u=fx-ix,v=fy-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);const at=(dx:number,dy:number)=>a[((iy+dy)%n)*n+(ix+dx)%n],w=2**(-octave);sum+=((at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v)*w;weight+=w;
 }data[(y*size+x)*4+channel]=Math.round(sum/weight*255);
 }
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.name='Shared evolving atmosphere density RGBA';tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
export type WeatherPreset='auto'|'clear'|'partly'|'overcast';
export class SkyWeather{
 readonly seed:number;readonly initialKind:CloudKind;cloudKind:CloudKind;cloudMode:CloudKind|'auto'='auto';
 readonly layeredBlend=uniform(0);
 readonly lowCloud=uniform(new T.Vector4());readonly middleCloud=uniform(new T.Vector4());readonly highCloud=uniform(0);readonly cloudBase=uniform(1500);readonly cloudDepth=uniform(500);readonly middleHeight=uniform(3600);
 private nextChange=180;private changeIndex=1;
 constructor(seed=crypto.getRandomValues(new Uint32Array(1))[0]){this.seed=seed;this.initialKind=this.cloudKind=randomCloud(seed);this.nextChange=150+cloudHash(seed,2)*130;this.lowOffset.value.set(cloudHash(seed,3)*18000,cloudHash(seed,4)*18000);this.middleOffset.value.set(cloudHash(seed,5)*22000,cloudHash(seed,6)*22000);this.highOffset.value.set(cloudHash(seed,7)*40000,cloudHash(seed,8)*40000);this.applyProfile(1);this.coverage.value=this.targetCoverage(0)}
 setCloudType(kind:CloudKind|'auto',immediate=false){this.cloudMode=kind;if(kind!=='auto')this.cloudKind=kind;this.preset='auto';this.nextChange=this.last+180+cloudHash(this.seed,this.changeIndex++)*120;if(immediate){this.applyProfile(1);this.coverage.value=this.targetCoverage(this.last)}}
 randomizeSky(){this.cloudKind=randomCloud(this.seed,this.changeIndex++);this.cloudMode='auto';this.preset='auto';this.nextChange=this.last+150+cloudHash(this.seed,this.changeIndex)*180;this.applyProfile(1);this.coverage.value=this.targetCoverage(this.last);return this.cloudKind}
 shuffleCloud(){this.cloudKind=nextCloud(this.cloudKind,this.seed,this.changeIndex++);this.cloudMode='auto';this.preset='auto';this.nextChange=this.last+180;return this.cloudKind}
 hybridCloud=0;hybridWind=1;private profileLow=new T.Vector4();private profileMiddle=new T.Vector4();private stormLow=new T.Vector4();private stormMiddle=new T.Vector4();
 private applyProfile(alpha:number){this.layeredBlend.value=T.MathUtils.lerp(this.layeredBlend.value,this.cloudKind==='layered'?1-this.hybridCloud:0,alpha);const p=CLOUD_PROFILES[this.cloudKind],storm=CLOUD_PROFILES.stratocumulus,b=this.hybridCloud;this.lowCloud.value.lerp(this.profileLow.set(...p.low).lerp(this.stormLow.set(...storm.low),b),alpha);this.middleCloud.value.lerp(this.profileMiddle.set(...p.middle).lerp(this.stormMiddle.set(...storm.middle),b),alpha);this.highCloud.value=T.MathUtils.lerp(this.highCloud.value,T.MathUtils.lerp(p.high,storm.high,b),alpha);this.cloudBase.value=T.MathUtils.lerp(this.cloudBase.value,T.MathUtils.lerp(p.base,storm.base,b),alpha);this.cloudDepth.value=T.MathUtils.lerp(this.cloudDepth.value,T.MathUtils.lerp(p.depth,storm.depth,b),alpha);this.middleHeight.value=T.MathUtils.lerp(this.middleHeight.value,T.MathUtils.lerp(p.middleHeight,storm.middleHeight,b),alpha)}
 get diagnostics(){return {seed:this.seed,initial:this.initialKind,kind:this.cloudKind,mode:this.cloudMode,coverage:this.coverage.value,layeredBlend:this.layeredBlend.value,low:this.lowCloud.value.toArray(),middle:this.middleCloud.value.toArray(),high:this.highCloud.value,base:this.cloudBase.value,depth:this.cloudDepth.value,middleHeight:this.middleHeight.value,clock:this.clock.value,offset:this.lowOffset.value.toArray()}}

 readonly rainCloud=uniform(0);readonly clock=uniform(0);readonly coverage=uniform(.48);readonly thickness=uniform(1);readonly haze=uniform(1);
 readonly lowOffset=uniform(new T.Vector2());readonly middleOffset=uniform(new T.Vector2(3700,-5200));readonly highOffset=uniform(new T.Vector2(-8200,1700));
 readonly wind=uniform(new T.Vector2(7,2.3));readonly auroraEnvelope=uniform(.8);
 readonly noise=densityTexture();preset:WeatherPreset='auto';windStrength=1;motionRate=3;presentationTime:number|null=null;private motionTime=0;private last=0;
 setPreset(preset:WeatherPreset,immediate=false){this.preset=preset;if(preset==='partly'&&this.cloudKind!=='layered')this.cloudKind='cumulus';else if(preset==='overcast'&&this.cloudKind!=='layered')this.cloudKind='stratocumulus';else if(preset==='auto'&&this.cloudMode!=='auto')this.cloudKind=this.cloudMode;if(immediate)this.applyProfile(1);if(immediate){this.coverage.value=this.targetCoverage(this.last);this.thickness.value=.75+this.coverage.value*.85}}
 private targetCoverage(t:number){let base:number;if(this.preset==='clear')base=0;else if(this.preset==='partly')base=.45;else if(this.preset==='overcast')base=.94;else base=T.MathUtils.clamp(CLOUD_PROFILES[this.cloudKind].coverage+(this.cloudKind==='clear'?0:.035*Math.sin(t/67+this.seed%31)+.025*Math.sin(t/139)),0,.96);return T.MathUtils.lerp(base,Math.max(base,.94),this.hybridCloud)}
 update(t:number){
 t=this.presentationTime??t;if(!Number.isFinite(t))return;t=Math.max(0,t);
 if(t<this.last){this.motionTime=0;this.last=0;this.lowOffset.value.set(cloudHash(this.seed,3)*18000,cloudHash(this.seed,4)*18000);this.middleOffset.value.set(cloudHash(this.seed,5)*22000,cloudHash(this.seed,6)*22000);this.highOffset.value.set(cloudHash(this.seed,7)*40000,cloudHash(this.seed,8)*40000);this.cloudKind=this.cloudMode==='auto'?this.initialKind:this.cloudMode;this.nextChange=180;this.changeIndex=1;this.applyProfile(1);this.coverage.value=this.targetCoverage(0)}
 let remaining=t-this.last;
 // Bounded midpoint integration is deterministic for test jumps as well as
 // ordinary 60 Hz updates. Celestial pause does not pause wind/auroral motion.
 while(remaining>1e-8){if(this.cloudMode==='auto'&&this.preset==='auto'&&this.last>=this.nextChange){this.cloudKind=nextCloud(this.cloudKind,this.seed,this.changeIndex++);this.nextChange=this.last+150+cloudHash(this.seed,this.changeIndex)*180}const dt=Math.min(remaining,4),mid=this.last+dt*.5,angle=.30+.27*Math.sin(mid/193)+.13*Math.sin(mid/719),speed=(6.8+1.8*Math.sin(mid/113)+this.targetCoverage(mid)*2.4)*this.windStrength*this.hybridWind;
 const x=Math.cos(angle)*speed,z=Math.sin(angle)*speed;const motionDt=dt*this.motionRate;this.motionTime+=motionDt;this.wind.value.set(x,z);this.lowOffset.value.x+=x*motionDt;this.lowOffset.value.y+=z*motionDt;this.middleOffset.value.x+=(x*.62-z*.22)*motionDt;this.middleOffset.value.y+=(z*.62+x*.22)*motionDt;this.highOffset.value.x+=(x*1.25+z*.5)*motionDt;this.highOffset.value.y+=(z*1.25-x*.5)*motionDt;
 this.applyProfile(1-Math.exp(-dt/(this.hybridCloud>.2?5:22)));this.coverage.value=T.MathUtils.lerp(this.coverage.value,this.targetCoverage(mid),1-Math.exp(-dt/(this.hybridCloud>.2?4:12)));this.last+=dt;remaining-=dt;
 }
 this.clock.value=this.motionTime;this.thickness.value=.75+this.coverage.value*.85;
 this.haze.value=.82+this.coverage.value*.46+.06*Math.sin(t/163);
 this.auroraEnvelope.value=.78+.12*Math.sin(t*.031)+.07*Math.sin(t*.079+1.8)+.04*Math.sin(t*.013+3.1);
 }
}
export const skyWeather=new SkyWeather();

/** A world-anchored cloud plane; same coordinates in sky, illumination and water. */
export function cloudUV(world:Node<'vec3'>,direction:Node<'vec3'>,height:number|Node<'float'>,layer:number){
 const offset=layer===0?skyWeather.lowOffset:layer===1?skyWeather.middleOffset:skyWeather.highOffset;
 const altitude=typeof height==='number'?float(height):height;return world.xz.add(direction.xz.mul(altitude.sub(world.y).max(10).div(direction.y.max(.025)))).add(offset).mul(layer===2?1/42000:1/6500);
}
function modernCloudDensity(p:Node<'vec2'>,layer:number,detailed=true,vertical=.25):Node<'float'>{
 const n=skyWeather.noise,t=skyWeather.clock;
 const hash=(v:Node<'vec2'>,salt:number)=>fract(sin(dot(v,vec2(127.1+salt,311.7-salt))).mul(43758.5453));
 if(layer===0){
 // A world-space field of irregular rounded cloud volumes. The same cell
 // geometry is evaluated along the view ray and in the light footprint.
 const style=skyWeather.lowCloud,q=p.mul(style.y),cell=q.floor();let shape:Node<'float'>=float(100);
 for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
 const id=cell.add(vec2(x,z)),r=hash(id,0),r2=hash(id,43),center=id.add(vec2(r,r2).mul(.84).add(.08));
 const top=r2.mul(.42).add(.56).add(texture(n,id.mul(.13).add(t.mul(.0003))).r.sub(.5).mul(.12));
 const bend=sin(float(vertical*5).add(r.mul(6.28)).add(t.mul(.002))).mul(.035).mul(style.z.oneMinus());
 const delta=q.sub(center).add(vec2(bend,bend.mul(-.7))),radius=skyWeather.coverage.mul(.28).add(.18).add(style.z.mul(.12)).mul(r.mul(.25).add(.85));
 const height=float(vertical).sub(.10).div(top.sub(.10).max(.25)),radial=delta.dot(delta).div(radius.pow(2));
 const bulb=radial.add(height.pow(2).mul(.92));shape=shape.min(bulb.add(r.greaterThan(skyWeather.coverage.mul(.8).add(.20)).select(8,0)));
 }
 const edge=texture(n,q.mul(5.3).add(vec2(t.mul(.0007),vertical*.31))).g.sub(.5).mul(detailed?.36:.15);
 return float(1).sub(shape.add(edge).smoothstep(.58,1.18)).mul(style.x).mul(skyWeather.coverage.smoothstep(.01,.15));
 }
 if(layer===1){
 const style=skyWeather.middleCloud,q=p.mul(style.y).add(vec2(.31,.73)).add(vec2(t.mul(-.00012),t.mul(.00009)));
 const warp=vec2(texture(n,q.mul(.23)).g,texture(n,q.mul(.27)).b).sub(.5),cell=q.add(warp.mul(1.6)),base=cell.floor();let nearest:Node<'float'>=float(100);
 for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){const id=base.add(vec2(x,z)),r=hash(id,17),r2=hash(id,67),point=id.add(vec2(r,r2).mul(.92).add(.04)),delta=cell.sub(point),radius=r.mul(.15).add(.15);nearest=nearest.min(delta.dot(delta).div(radius.pow(2)))}
 const puff=float(1).sub(nearest.smoothstep(.35,1.6)),broken=texture(n,q.mul(.31)).a.smoothstep(.32,.62);
 const field=texture(n,q.mul(.46)).a.mul(.8).add(texture(n,q.mul(vec2(2.37,.83))).b.mul(.2));
 const threshold=float(.73).sub(skyWeather.coverage.mul(.28)),sheet=field.smoothstep(threshold,threshold.add(.16));
 return mix(sheet,puff.mul(broken),style.z).mul(style.x).mul(skyWeather.coverage.smoothstep(.01,.15));
 }
 const warp=texture(n,p.mul(.37).add(vec2(t.mul(.00008),0))).gb.sub(.5),q=p.mul(vec2(.72,5.5)).add(warp.mul(vec2(.45,2.7))).add(vec2(t.mul(.00019),0));
 const field=texture(n,q).b.mul(.65).add(texture(n,q.mul(vec2(2.71,1.13)).add(.37)).g.mul(.35));
 const filaments=float(1).sub(texture(n,q.mul(vec2(.7,1.9))).a.mul(2).sub(1).abs()).pow(7);
 return field.smoothstep(.43,.66).mul(filaments.mul(.7).add(.3)).mul(.43).mul(skyWeather.highCloud).mul(skyWeather.coverage.smoothstep(.01,.15));
}
/** Restored pre-atlas three-layer density functions. They reuse the existing
 * packed noise, wind offsets and clock, without extra assets or a second sky. */
export function originalCloudDensity(p:Node<'vec2'>,layer:number,detailed=true):Node<'float'>{
 const n=skyWeather.noise,t=skyWeather.clock;
 if(layer===0){const evolve=vec2(t.mul(.00052),t.mul(-.00031)),a=texture(n,p.mul(.77).add(evolve)).g,b=texture(n,p.mul(.59).sub(evolve.mul(.73)).add(vec2(.41,.19))).b,q=p.add(vec2(a,b).sub(.5).mul(.63)),rotated=vec2(q.x.mul(.8).add(q.y.mul(.6)),q.y.mul(.8).sub(q.x.mul(.6)));let field:Node<'float'>=texture(n,q).r.mul(.56).add(texture(n,rotated.mul(2.137).add(evolve.mul(1.7))).g.mul(.44));if(detailed)field=field.mul(.85).add(texture(n,q.mul(6.319).sub(evolve)).b.mul(.15));const threshold=float(.68).sub(skyWeather.coverage.mul(.38));return field.smoothstep(threshold,threshold.add(.14)).mul(skyWeather.coverage.smoothstep(.01,.15))}
 if(layer===1){const q=p.mul(.46).add(vec2(.31,.73)).add(vec2(t.mul(-.00012),t.mul(.00009))),field=texture(n,q).a.mul(.8).add(texture(n,q.mul(vec2(2.37,.83))).b.mul(.2)),threshold=float(.79).sub(skyWeather.coverage.mul(.39));return field.smoothstep(threshold,threshold.add(.16)).mul(skyWeather.coverage.smoothstep(.30,.90))}
 const q=p.mul(vec2(.57,2.8)).add(vec2(t.mul(.00019),0)),field=texture(n,q).b.mul(.72).add(texture(n,q.mul(vec2(2.71,3.13)).add(.37)).g.mul(.28));return field.smoothstep(.48,.69).mul(.22).mul(skyWeather.coverage.mul(.65).add(.35)).mul(skyWeather.coverage.smoothstep(.01,.15));
}
export function cloudDensity(p:Node<'vec2'>,layer:number,detailed=true,vertical=.25):Node<'float'>{return Fn(()=>{const value=float(0).toVar(),blend=skyWeather.layeredBlend;If(blend.lessThan(.9999),()=>{value.addAssign(modernCloudDensity(p,layer,detailed,vertical).mul(blend.oneMinus()))});If(blend.greaterThan(.0001),()=>{value.addAssign(originalCloudDensity(p,layer,detailed).mul(blend))});return value})()}

/** Low-frequency optical shadow footprint. Fine silhouette erosion is kept in
 * the sky only; no shadow cards or extra terrain geometry are introduced. */
export const cloudLightTransmission=Fn(([world,direction]:[Node<'vec3'>,Node<'vec3'>])=>{
 const low=cloudDensity(cloudUV(world,direction,skyWeather.cloudBase,0),0,false).toVar();
 const mid=cloudDensity(cloudUV(world,direction,skyWeather.middleHeight,1),1,false).toVar();
 return low.mul(2.1).add(mid.mul(1.25)).mul(skyWeather.thickness).negate().exp().mul(.89).add(.11).mul(float(1).sub(skyWeather.rainCloud.mul(.72)));
});
