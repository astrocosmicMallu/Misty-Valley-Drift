import * as T from 'three/webgpu';
import {positionWorld,texture,vec2,uniform} from 'three/tsl';
import {SUN_DIRECTION,SCENE_SOLAR,solarPosition} from './solar';
import {dayLight,nightLight,solarPower,moonDirection,moonRadiance,auroraActivity,smooth,lunarPosition} from './celestial';
import {journeyAt} from '../world/journey';
import type {Atmosphere} from '../world/atmosphere';
/** Continuous simulated civil time, independent of river distance. 24 minutes/day
 * by default; hidden tab and Studio use the game's paused simulation clock. */
export class JourneyLighting{
 chapter=journeyAt(0);currentSolar={...SCENE_SOLAR};hour=7.5;cycleMinutes=24;paused=false;
 moon=new T.DirectionalLight('#b9cffe',.035);private ambient:T.HemisphereLight;private distance=0;private anchor=0;private startHour=7.5;private elapsed=0;private radiance=uniform(new T.Color());
 constructor(private scene:T.Scene,private sun:T.DirectionalLight,private atmosphere:Atmosphere,private rays:{density:{value:number};sunDirection:{value:T.Vector3};visibility:{value:number}}){
 this.ambient=scene.children.find(o=>(o as T.HemisphereLight).isHemisphereLight) as T.HemisphereLight;
 this.moon.name='Moonlight';this.moon.castShadow=true;this.moon.shadow.mapSize.set(1024,1024);Object.assign(this.moon.shadow.camera,{left:-34,right:34,top:45,bottom:-45,near:1,far:600});this.moon.shadow.normalBias=.04;this.moon.shadow.bias=-.00008;scene.add(this.moon,this.moon.target);
 // Advected solar extinction projected from a virtual 2.2 km cloud deck.
 // A modulation of actual direct irradiance, not a dark transparent ground card.
 const uv=positionWorld.xz.add(atmosphere.sunVector.xz.mul(positionWorld.y.negate().add(2200).div(atmosphere.sunVector.y.max(.12)))).mul(.24/2200).add(vec2(atmosphere.clock.mul(.00012),atmosphere.clock.mul(-.00004)));
 const field=texture(atmosphere.cloudTexture,uv).r.mul(.72).add(texture(atmosphere.cloudTexture,uv.mul(2.71)).r.mul(.20)).add(texture(atmosphere.cloudTexture,uv.mul(7.3)).r.mul(.08));
 const attenuation=field.smoothstep(.49,.66).mul(-.70).add(1);
 (sun as T.DirectionalLight & {colorNode:unknown}).colorNode=this.radiance.mul(attenuation);
 scene.userData.dayNight=this;
 this.installControls();
 }
 setHour(hour:number){this.startHour=((hour%24)+24)%24;this.anchor=this.elapsed;this.update(this.distance,this.elapsed)}
 setCycleMinutes(minutes:number){this.startHour=this.hour;this.anchor=this.elapsed;this.cycleMinutes=T.MathUtils.clamp(minutes,1,1440)}
 update(s:number,elapsed=this.elapsed){this.distance=s;this.elapsed=elapsed;this.chapter=journeyAt(s);const j=this.chapter;
 const unwrapped=this.startHour+(this.paused?0:(elapsed-this.anchor)*24/(this.cycleMinutes*60));this.hour=((unwrapped%24)+24)%24;
 const date=new Date(Date.UTC(2026,8,22,7)+unwrapped*3600000),solar=solarPosition(date,SCENE_SOLAR.latitude,SCENE_SOLAR.longitude);
 this.currentSolar={...SCENE_SOLAR,...solar,date:date.toISOString()};const az=(solar.azimuth-90)*Math.PI/180,alt=solar.apparentElevation*Math.PI/180;SUN_DIRECTION.set(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt)).normalize();this.rays.sunDirection.value.copy(SUN_DIRECTION);
 moonDirection.value.copy(lunarPosition(date,SCENE_SOLAR.latitude,SCENE_SOLAR.longitude));
 const elevation=solar.apparentElevation,day=smooth(-7,8,elevation),sunUp=smooth(-.8,3,elevation),night=1-smooth(-16,-5,elevation),gold=1-smooth(3,25,elevation),twilight=smooth(-16,-3,elevation)*(1-smooth(-2,14,elevation));
 dayLight.value=day;nightLight.value=night;this.atmosphere.twilight.value=twilight;this.atmosphere.sidereal.value=((280.46061837+360.98564736629*(date.getTime()/86400000+2440587.5-2451545)+SCENE_SOLAR.longitude)%360)*Math.PI/180;
 this.sun.color.set('#fff5e5').lerp(new T.Color('#ffb36f'),gold*.85);this.sun.intensity=sunUp*(1.5+2.7*smooth(0,55,elevation));this.sun.shadow.autoUpdate=this.sun.intensity>.0001;this.radiance.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);solarPower.value=this.sun.intensity/4.2;
 const phase=(1-SUN_DIRECTION.dot(moonDirection.value))*.5;this.atmosphere.moonPhase=phase;
 this.moon.intensity=.10*phase*smooth(-1,8,moonDirection.value.y*180/Math.PI)*(1-day*.9);this.moon.shadow.autoUpdate=this.moon.intensity>.001;moonRadiance.value.copy(this.moon.color).multiplyScalar(this.moon.intensity);
 this.moon.target.position.copy(this.sun.target.position);this.moon.target.updateMatrixWorld();this.moon.position.copy(this.moon.target.position).addScaledVector(moonDirection.value,260);
 this.ambient.color.set('#b5d2ed').lerp(new T.Color('#d5afad'),twilight*.45).lerp(new T.Color('#879abb'),1-day);this.ambient.groundColor.set('#354535').lerp(new T.Color('#253147'),1-day);this.ambient.intensity=.20+day*.585+twilight*.10;
 this.scene.environmentIntensity=.075+day*.67;this.scene.background=new T.Color('#070e22').lerp(new T.Color('#b8c7cb'),day);
 const fog=this.scene.userData.journeyFog;fog.fogDensity.value=j.fog*(1+gold*sunUp*.22);fog.heightDensity.value=.0014*j.mist*(1+gold*sunUp*.5);fog.fogTint.value.set('#080f20').lerp(new T.Color('#adbebc'),day).lerp(new T.Color('#c4a18d'),twilight*.45);
 this.rays.density.value=(.10+.90*j.mist)*(1+gold*.2);this.rays.visibility.value=sunUp*this.sun.intensity/4.2;
 this.atmosphere.mistStrength=j.mist*(.4+.6*day)*(1+gold*sunUp*.6);
 this.atmosphere.skyLow.value.set('#090f24').lerp(new T.Color('#c8d7de'),day).lerp(new T.Color('#d38a79'),twilight*.7);
 this.atmosphere.skyHigh.value.set('#020612').lerp(new T.Color('#5283b2'),day).lerp(new T.Color('#55416e'),twilight*.4);
 const biome=document.querySelector('#biome');if(biome)biome.textContent=j.name;
 const weather=document.querySelector('.weather small');if(weather)weather.textContent='24-HOUR LIVING SKY';
 const clock=document.querySelector('#journey-clock');if(clock){const h=Math.floor(this.hour),m=Math.floor(this.hour%1*60);clock.textContent=`${String(h%12||12).padStart(2,'0')}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'} PDT`}
 const label=document.querySelector('#world-time-label');if(label)label.textContent=`${Math.floor(this.hour).toString().padStart(2,'0')}:${Math.floor(this.hour%1*60).toString().padStart(2,'0')}`;
 }
 private installControls(){
 const panel=document.createElement('details');panel.id='world-time';panel.innerHTML=`<summary>Living sky <span id="world-time-label">07:30</span></summary><div><label>Time of day <input id="world-hour" aria-label="Time of day" type="range" min="0" max="23.99" step="0.01" value="7.5"></label><label>Day length <select id="world-speed" aria-label="Day length"><option value="6">6 minutes</option><option value="24" selected>24 minutes</option><option value="60">1 hour</option><option value="1440">Real time</option></select></label><label><input id="world-pause" type="checkbox"> Pause celestial time</label><label>Aurora activity <input id="world-aurora" aria-label="Aurora activity" type="range" min="0" max="1" step=".01" value=".35"></label><small>Aurora is an artistic geomagnetic-activity setting; visible only under dark skies.</small></div>`;
 document.querySelector('.hud')!.append(panel);
 panel.querySelector<HTMLInputElement>('#world-hour')!.oninput=e=>this.setHour(Number((e.target as HTMLInputElement).value));
 panel.querySelector<HTMLSelectElement>('#world-speed')!.onchange=e=>this.setCycleMinutes(Number((e.target as HTMLSelectElement).value));
 panel.querySelector<HTMLInputElement>('#world-pause')!.onchange=e=>{this.startHour=this.hour;this.anchor=this.elapsed;this.paused=(e.target as HTMLInputElement).checked};
 panel.querySelector<HTMLInputElement>('#world-aurora')!.oninput=e=>auroraActivity.value=Number((e.target as HTMLInputElement).value);
 }
}
