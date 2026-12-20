/** Pure CPU model. Rates are artistic, conservative encounter hazards per
 * eligible PLAY hour, not claims of measured climatological frequencies. */
export type EventKind='arc'|'noctilucent'|'nacreous'|'pillar'|'belt'|'aurora'|'shower';
export interface Conditions{day:number;latitude:number;sun:number;moon:number;phase:number;coverage:number;cirrus:number;humidity:number;temperature:number;stratosphere:number;mesopause:number;ice:number;alignment:number;wind:number;geomagnetic:number}
export const eventRules:Record<EventKind,{rate:number;duration:[number,number];cooldown:number}>={
 arc:{rate:.025,duration:[45,140],cooldown:1800},noctilucent:{rate:.30,duration:[120,400],cooldown:1200},nacreous:{rate:.005,duration:[100,300],cooldown:7200},pillar:{rate:.12,duration:[50,180],cooldown:1500},belt:{rate:18,duration:[25,100],cooldown:140},aurora:{rate:8,duration:[90,420],cooldown:70},shower:{rate:.3,duration:[140,480],cooldown:1800}
};
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function hash(n:number){const x=Math.sin(n*127.1+311.7)*43758.5453123;return x-Math.floor(x)}
export function drift(t:number,seed:number){const i=Math.floor(t),f=smooth(0,1,t-i);return hash(i+seed)*(1-f)+hash(i+1+seed)*f}
export function dayOfYear(date:Date){return (date.getTime()-Date.UTC(date.getUTCFullYear(),0,1))/86400000+1}
export function showerAt(day:number){
 const showers=[{name:'Quadrantids',day:3,ra:230,dec:49},{name:'Lyrids',day:112,ra:271,dec:34},{name:'Perseids',day:224,ra:48,dec:58},{name:'Orionids',day:294,ra:95,dec:16},{name:'Geminids',day:348,ra:112,dec:33}];
 let best={...showers[0],weight:0};for(const s of showers){const d=Math.min(Math.abs(day-s.day),365.25-Math.abs(day-s.day)),weight=Math.exp(-.5*(d/(s.name==='Perseids'?5:2.5))**2);if(weight>best.weight)best={...s,weight}}
 return best;
}
export function eligibility(c:Conditions):Record<EventKind,number>{
 const lat=Math.abs(c.latitude),north=c.latitude>=0?c.day:(c.day+182.6)%365.25;
 const summer=Math.exp(-.5*((north-183)/34)**2),winter=Math.exp(-.5*((Math.min(Math.abs(north-15),365.25-Math.abs(north-15)))/48)**2);
 const clear=1-smooth(.55,.94,c.coverage),twilight=smooth(-14,-8,c.sun)*(1-smooth(-1,3,c.sun));
 return {
 // No force-spawn at high latitude: real refractive geometry is mandatory.
 arc:smooth(57.8,61,c.sun)*smooth(.08,.3,c.cirrus)*c.ice*c.alignment*clear,
 noctilucent:smooth(48,60,lat)*summer*smooth(-16,-12,c.sun)*(1-smooth(-7,-6,c.sun))*(1-smooth(145,154,c.mesopause))*smooth(.25,.5,c.humidity)*clear,
 nacreous:smooth(53,68,lat)*winter*(1-smooth(188,195,c.stratosphere))*(.4+.6*c.ice)*twilight*clear,
 pillar:(1-smooth(-14,-8,c.temperature))*c.ice*c.alignment*(1-smooth(4,9,c.wind))*clear*Math.max(smooth(-8,-3,c.sun)*(1-smooth(6,15,c.sun)),c.phase*(1-smooth(-4,0,c.sun))*smooth(0,5,c.moon)*(1-smooth(20,35,c.moon))),
 belt:smooth(-7,-3,c.sun)*(1-smooth(0,3,c.sun))*clear*(1-smooth(.85,1,c.humidity)),
 aurora:smooth(48,65,lat)*(1-smooth(-15,-7,c.sun))*clear*(.35+.65*c.geomagnetic),
 shower:showerAt(c.day).weight*(1-smooth(-15,-8,c.sun))*clear
 };
}
interface Encounter{start:number;end:number;peak:number;coolUntil:number}
export class OccurrenceModel{
 private seed:number;private last=0;private events={} as Record<EventKind,Encounter>;
 strengths={} as Record<EventKind,number>;counts={} as Record<EventKind,number>;
 constructor(seed:number){this.seed=seed>>>0;for(const key of Object.keys(eventRules) as EventKind[]){this.events[key]={start:-1,end:-1,peak:0,coolUntil:0};this.strengths[key]=0;this.counts[key]=0}}
 private random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return (this.seed+.5)/4294967296}
 update(t:number,c:Conditions){if(t<this.last){this.last=t;for(const k of Object.keys(eventRules) as EventKind[])this.events[k]={start:-1,end:-1,peak:0,coolUntil:t+20*this.random()}}
 const eligible=eligibility(c);
 while(this.last<t){const dt=Math.min(2,t-this.last);this.last+=dt;
 const exceptional=(['arc','noctilucent','nacreous','pillar'] as EventKind[]).some(k=>this.events[k].end>this.last);
 for(const k of Object.keys(eventRules) as EventKind[]){const rule=eventRules[k],e=this.events[k],rare=['arc','noctilucent','nacreous','pillar'].includes(k),competition=rare&&exceptional?.035:1;
 if(eligible[k]>.001&&this.last>e.coolUntil&&this.last>e.end&&this.random()<1-Math.exp(-rule.rate*eligible[k]*competition*dt/3600)){
 const duration=rule.duration[0]+this.random()*(rule.duration[1]-rule.duration[0]);e.start=this.last;e.end=this.last+duration;e.coolUntil=e.end+rule.cooldown*(.65+this.random()*.9);e.peak=k==='aurora'?(this.random()<.08?.9:.18+this.random()*.48):.45+this.random()*.55;this.counts[k]++;
 }
 const age=(this.last-e.start)/Math.max(1,e.end-e.start),envelope=e.start>=0&&age<1?smooth(0,.17,age)*(1-smooth(.72,1,age)):0;
 const target=envelope*e.peak*eligible[k];this.strengths[k]+=(target-this.strengths[k])*(1-Math.exp(-dt/4));
 }
 }return this.strengths;
 }
}
