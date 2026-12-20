import * as T from 'three/webgpu';
import {uniform} from 'three/tsl';
import {skyWeather} from './skyWeather';
import {OccurrenceModel,eligibility,dayOfYear,drift,showerAt,smooth,type Conditions,type EventKind} from './phenomenaModel';

export function equatorial(ra:number,dec:number,date:Date,latitude:number,longitude:number){
 const r=Math.PI/180,jd=date.getTime()/86400000+2440587.5,H=(280.46061837+360.98564736629*(jd-2451545)+longitude-ra)*r,lat=latitude*r,d=dec*r;
 const east=-Math.cos(d)*Math.sin(H),north=Math.sin(d)*Math.cos(lat)-Math.cos(d)*Math.cos(H)*Math.sin(lat),up=Math.sin(d)*Math.sin(lat)+Math.cos(d)*Math.cos(H)*Math.cos(lat);
 return new T.Vector3(-north,up,-east).normalize();
}
interface Meteor{start:number;life:number;speed:number;width:number;brightness:number;origin:T.Vector3;velocity:T.Vector3}
export class SkyPhenomena{
 readonly optional={ice:false,corona:false,zodiacal:false};
 readonly iceOptics=uniform(0);readonly corona=uniform(0);readonly zodiacal=uniform(0);readonly eclipticPole=uniform(new T.Vector3(0,1,0));
 readonly arc=uniform(0);readonly noctilucent=uniform(0);readonly nacreous=uniform(0);readonly pillar=uniform(0);readonly belt=uniform(0);readonly aurora=uniform(0);readonly airglow=uniform(0);readonly alpenglow=uniform(0);
 readonly auroralTint=uniform(new T.Color('#3cba9b'));readonly auroralLight=uniform(0);
 readonly meteors=Array.from({length:4},()=>({head:uniform(new T.Vector4(0,1,0,0)),tail:uniform(new T.Vector4(0,1,0,.0004))}));
 readonly artificial=Array.from({length:2},()=>({direction:uniform(new T.Vector3(0,1,0)),radiance:uniform(new T.Color(0,0,0))}));
 private sources:{position:T.Vector3;color:T.Color;intensity:number}[]=[];
 readonly seed=typeof crypto!=='undefined'?crypto.getRandomValues(new Uint32Array(1))[0]:3291204;
 readonly model=new OccurrenceModel(this.seed);private last=0;private randomSeed=this.seed;private shooting:Meteor[]=[];
 private preview:Partial<Record<EventKind|'airglow'|'alpenglow'|'iceOptics'|'corona'|'zodiacal',number>>|null=null;
 conditions:Conditions={day:265,latitude:62,sun:10,moon:0,phase:.5,coverage:.5,cirrus:.2,humidity:.6,temperature:4,stratosphere:210,mesopause:150,ice:.2,alignment:.3,wind:3,geomagnetic:.3};
 diagnostics:{eligible:ReturnType<typeof eligibility>;shower:string;showerWeight:number;active:string[];meteorCount:number}={eligible:eligibility(this.conditions),shower:'',showerWeight:0,active:[],meteorCount:0};
 /** Explicit, labelled user preview. Null restores natural occurrence rules. */
 setPreview(values:typeof this.preview){this.preview=values}
 registerLight(source:{position:T.Vector3;color:T.Color;intensity:number}){if(this.sources.length>=2)throw new Error('Atmospheric local-source budget is two');this.sources.push(source);return ()=>{this.sources=this.sources.filter(x=>x!==source)}}
 updateSources(camera:T.Vector3){this.artificial.forEach((u,i)=>{const s=this.sources[i];if(!s){u.radiance.value.setRGB(0,0,0);return}const distance=camera.distanceTo(s.position);u.direction.value.copy(s.position).sub(camera).normalize();u.radiance.value.copy(s.color).multiplyScalar(Math.min(.4,s.intensity/Math.max(10,distance*distance)))})}
 private random(){this.randomSeed=(Math.imul(this.randomSeed,1664525)+1013904223)>>>0;return (this.randomSeed+.5)/4294967296}
 update(t:number,date:Date,latitude:number,longitude:number,sun:number,moon:number,phase:number,activity:number){
 const day=dayOfYear(date),summer=Math.cos((day-172)/365.25*Math.PI*2)*(latitude>=0?1:-1),noise=(period:number,s:number)=>drift(t/period,this.seed%8192+s);
 const temperature=-6+16*summer+8*(noise(500,3)-.5),geomagnetic=noise(370,17)**1.8;
 const c=this.conditions={day,latitude,sun,moon,phase,coverage:skyWeather.coverage.value,cirrus:.12+.42*noise(600,8),humidity:.35+skyWeather.coverage.value*.5,temperature,stratosphere:208-13*(1-summer)/2-12*noise(850,10),mesopause:158-14*(1+summer)/2-5*noise(710,9),ice:(.2+.8*noise(760,4)),alignment:noise(630,5)**2,wind:skyWeather.wind.value.length()*.4,geomagnetic};
 this.eclipticPole.value.copy(equatorial(270,66.56,date,latitude,longitude));
 const opticalWindow=smooth(.72,.94,noise(970,45)),thin=(1-smooth(.55,.86,c.coverage));
 this.iceOptics.value=this.optional.ice?opticalWindow*c.ice*c.alignment*c.cirrus*thin:0;
 this.corona.value=this.optional.corona?smooth(.65,.88,noise(430,46))*(1-smooth(.3,.7,c.coverage))*c.humidity*.35:0;
 this.zodiacal.value=this.optional.zodiacal?(1-smooth(-24,-16,sun))*(1-c.coverage)*(1-phase*smooth(0,20,moon))*(.5+.5*Math.abs(Math.sin(day/365.25*Math.PI*2))):0;
 for(const k of ['iceOptics','corona','zodiacal'] as const)if(this.preview?.[k]!==undefined)this[k].value=this.preview[k]!;
 const result=this.model.update(t,c),dt=Math.max(0,t-this.last);if(t<this.last)this.shooting=[];this.last=t;
 for(const k of ['arc','noctilucent','nacreous','pillar','belt','aurora'] as const)this[k].value=this.preview?.[k]??result[k];
 // Existing activity slider modulates the encounter intensity, never forces occurrence.
 if(this.preview?.aurora===undefined)this.aurora.value*=activity/.35;this.aurora.value=Math.min(1,this.aurora.value);
 this.airglow.value=this.preview?.airglow??((.45+.55*noise(430,22))*(1-smooth(-18,-10,sun)));
 this.alpenglow.value=this.preview?.alpenglow??(smooth(-6,-2.5,sun)*(1-smooth(1,5,sun))*(1-c.coverage*.8));
 this.auroralLight.value=this.aurora.value*(1-smooth(-14,-7,sun))*(1-c.coverage*.85)*(.6+.4*skyWeather.auroraEnvelope.value);
 const shower=showerAt(day),radiant=equatorial(shower.ra,shower.dec,date,latitude,longitude),dark=(1-smooth(-16,-8,sun))*(1-smooth(.65,.95,c.coverage));
 const rate=(.004+result.shower*.085*shower.weight*Math.max(0,radiant.y))*dark;
 this.shooting=this.shooting.filter(m=>t-m.start<m.life);
 if(dt>0&&this.shooting.length<4&&this.random()<1-Math.exp(-rate*Math.min(dt,5)))this.spawnMeteor(t,result.shower>.01?radiant:undefined);
 this.meteors.forEach((u,i)=>{const m=this.shooting[i];if(!m){u.head.value.w=0;return}const age=t-m.start,head=m.origin.clone().addScaledVector(m.velocity,age*m.speed).normalize(),tail=m.origin.clone().addScaledVector(m.velocity,Math.max(0,age-.17)*m.speed).normalize();u.head.value.set(head.x,head.y,head.z,m.brightness*smooth(0,.07,age)*(1-smooth(m.life*.65,m.life,age)));u.tail.value.set(tail.x,tail.y,tail.z,m.width)});
 this.diagnostics={eligible:eligibility(c),shower:shower.name,showerWeight:shower.weight,active:Object.keys(result).filter(k=>result[k as EventKind]>.03),meteorCount:this.shooting.length};
 }
 spawnMeteor(t:number,radiant?:T.Vector3){const az=this.random()*Math.PI*2,y=.22+this.random()*.65,r=Math.sqrt(1-y*y),origin=new T.Vector3(Math.cos(az)*r,y,Math.sin(az)*r),velocity=radiant?origin.clone().multiplyScalar(origin.dot(radiant)).sub(radiant).normalize():new T.Vector3(this.random()-.5,-.3-this.random()*.5,this.random()-.5).normalize();this.shooting.push({start:t,life:.45+this.random()*.9,speed:.28+this.random()*.55,width:.00025+this.random()*.00035,brightness:.9+this.random()*3,origin,velocity});if(this.shooting.length>4)this.shooting.shift()}
}
export const skyPhenomena=new SkyPhenomena();
