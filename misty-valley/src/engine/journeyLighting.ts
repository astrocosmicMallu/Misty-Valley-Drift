import {stableShadowFilter} from './stableShadowFilter.js';
import {CLOUD_PROFILES} from '../world/cloudProfiles';
import {skyPhenomena} from '../world/skyPhenomena';
import {skyWeather,cloudLightTransmission} from '../world/skyWeather';
import * as T from 'three/webgpu';
import {positionWorld,uniform,pmremTexture} from 'three/tsl';
import {SUN_DIRECTION,SCENE_SOLAR,solarPosition} from './solar';
import {dayLight,nightLight,solarPower,moonVisibility,lunarIllumination,moonDirection,moonRadiance,auroraActivity,smooth,lunarPosition} from './celestial';
import {journeyAt} from '../world/journey';
import type {Atmosphere} from '../world/atmosphere';
// Immutable color targets avoid allocating a palette of temporary Color objects
// every animation frame. The colors being animated remain separate instances.
const lightColors={warm:new T.Color('#ffb36f'),ambientTwilight:new T.Color('#d5afad'),ambientNight:new T.Color('#879abb'),groundNight:new T.Color('#253147'),overcast:new T.Color('#adb6c4'),environmentDay:new T.Color('#e0ecff'),environmentTwilight:new T.Color('#ffb4a0'),backgroundDay:new T.Color('#b8c7cb'),fogDay:new T.Color('#adbebc'),fogTwilight:new T.Color('#c4a18d'),skyLowDay:new T.Color('#d1e3eb'),skyLowTwilight:new T.Color('#d38a79'),skyHighDay:new T.Color('#6598c4'),skyHighTwilight:new T.Color('#55416e')};
/** Continuous simulated civil time, independent of river distance. 6 minutes/day
 * by default; hidden tab and Studio use the game's paused simulation clock. */
export class JourneyLighting{
 moonMode:'natural'|'full'|'new'|'hidden'='natural';
 sceneDate='2026-09-22';chapter=journeyAt(0);currentSolar={...SCENE_SOLAR};hour=12;cycleMinutes=6;paused=false;presentationTime:number|null=null;
 moon=new T.DirectionalLight('#b9cffe',.035);private ambient:T.HemisphereLight;private distance=0;private anchor=0;private startHour=12;private elapsed=0;private radiance=uniform(new T.Color());private lunarRadiance=uniform(new T.Color());private environmentTint=uniform(new T.Color(1,1,1));private backgroundTint=new T.Color();
 constructor(private scene:T.Scene,private sun:T.DirectionalLight,private atmosphere:Atmosphere,private rays:{density:{value:number};sunDirection:{value:T.Vector3};visibility:{value:number}}){
 this.ambient=scene.children.find(o=>(o as T.HemisphereLight).isHemisphereLight) as T.HemisphereLight;
 this.moon.name='Moonlight';this.moon.castShadow=true;Object.assign(this.moon.shadow,{filterNode:stableShadowFilter});this.moon.shadow.mapSize.set(1024,1024);Object.assign(this.moon.shadow.camera,{left:-34,right:34,top:45,bottom:-45,near:1,far:600});this.moon.shadow.normalBias=.04;this.moon.shadow.bias=-.00008;scene.add(this.moon,this.moon.target);
 // Shared cloud-plane extinction for direct light, including the moon.
 (sun as T.DirectionalLight & {colorNode:unknown}).colorNode=this.radiance.mul(cloudLightTransmission(positionWorld,atmosphere.sunVector));
 (this.moon as T.DirectionalLight & {colorNode:unknown}).colorNode=this.lunarRadiance.mul(cloudLightTransmission(positionWorld,moonDirection));
 // Retain the forest HDR's local directional detail, but adapt its radiance
 // chromatically to the live sky. Water uses the actual scene reflector instead.
 if(scene.environment)scene.environmentNode=pmremTexture(scene.environment).mul(this.environmentTint);
 scene.userData.dayNight=this;
 this.installControls();
 }
 setMoonMode(mode:typeof this.moonMode){this.moonMode=mode;this.update(this.distance,this.elapsed)}
 setHour(hour:number){this.startHour=((hour%24)+24)%24;this.anchor=this.elapsed;this.update(this.distance,this.elapsed)}
 setEnvironment(environment:T.Texture|null){this.scene.environment=environment;this.scene.environmentNode=environment?pmremTexture(environment).mul(this.environmentTint):null}
 setDate(iso:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||!Number.isFinite(Date.parse(iso)))return;this.sceneDate=iso;this.startHour=this.hour;this.anchor=this.elapsed;this.update(this.distance,this.elapsed)}
 setCycleMinutes(minutes:number){this.startHour=this.hour;this.anchor=this.elapsed;this.cycleMinutes=T.MathUtils.clamp(minutes,1,1440)}
 update(s:number,elapsed=this.elapsed){elapsed=this.presentationTime??elapsed;skyWeather.update(elapsed);this.distance=s;this.elapsed=elapsed;this.chapter=journeyAt(s);const j=this.chapter;
 const unwrapped=this.startHour+(this.paused?0:(elapsed-this.anchor)*24/(this.cycleMinutes*60));this.hour=((unwrapped%24)+24)%24;
 const date=new Date(Date.parse(this.sceneDate+'T07:00:00Z')+unwrapped*3600000),solar=solarPosition(date,SCENE_SOLAR.latitude,SCENE_SOLAR.longitude);
 this.currentSolar={...SCENE_SOLAR,...solar,date:date.toISOString()};const az=(solar.azimuth-90)*Math.PI/180,alt=solar.apparentElevation*Math.PI/180;SUN_DIRECTION.set(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt)).normalize();this.rays.sunDirection.value.copy(SUN_DIRECTION);
 moonDirection.value.copy(lunarPosition(date,SCENE_SOLAR.latitude,SCENE_SOLAR.longitude));
 const elevation=solar.apparentElevation,day=smooth(-7,8,elevation),sunUp=smooth(-.8,3,elevation),night=1-smooth(-16,-5,elevation),gold=1-smooth(3,25,elevation),twilight=smooth(-16,-3,elevation)*(1-smooth(-2,14,elevation));
 dayLight.value=day;nightLight.value=night;this.atmosphere.twilight.value=twilight;this.atmosphere.sidereal.value=((280.46061837+360.98564736629*(date.getTime()/86400000+2440587.5-2451545)+SCENE_SOLAR.longitude)%360)*Math.PI/180;
 this.sun.color.set('#fff5e5').lerp(lightColors.warm,gold*.85);this.sun.intensity=sunUp*(1.5+2.7*smooth(0,55,elevation));this.sun.shadow.autoUpdate=this.sun.intensity>.0001;this.radiance.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);solarPower.value=this.sun.intensity/4.2;
 if(this.moonMode==='full')moonDirection.value.copy(SUN_DIRECTION).negate();
 if(this.moonMode==='new')moonDirection.value.copy(SUN_DIRECTION);
 moonVisibility.value=this.moonMode==='hidden'?0:1;
 const phase=T.MathUtils.clamp((1-SUN_DIRECTION.dot(moonDirection.value))*.5,0,1)*moonVisibility.value;lunarIllumination.value=phase;this.atmosphere.moonPhase=phase;
 skyPhenomena.update(elapsed,date,SCENE_SOLAR.latitude,SCENE_SOLAR.longitude,elevation,Math.asin(moonDirection.value.y)*180/Math.PI,phase,auroraActivity.value);
 this.moon.intensity=.10*phase*smooth(-1,8,moonDirection.value.y*180/Math.PI)*(1-day*.9);this.moon.shadow.autoUpdate=this.moon.intensity>.001;moonRadiance.value.copy(this.moon.color).multiplyScalar(this.moon.intensity);this.lunarRadiance.value.copy(moonRadiance.value);
 this.moon.target.position.copy(this.sun.target.position);this.moon.target.updateMatrixWorld();this.moon.position.copy(this.moon.target.position).addScaledVector(moonDirection.value,260);
 this.ambient.color.set('#b5d2ed').lerp(lightColors.ambientTwilight,twilight*.45).lerp(lightColors.ambientNight,1-day);this.ambient.groundColor.set('#354535').lerp(lightColors.groundNight,1-day);this.ambient.intensity=(.20+day*.72+twilight*.10)*(1-skyWeather.coverage.value*.19);this.ambient.color.lerp(lightColors.overcast,skyWeather.coverage.value*day*.20);this.ambient.color.lerp(skyPhenomena.auroralTint.value,skyPhenomena.auroralLight.value*.08);this.ambient.intensity+=skyPhenomena.auroralLight.value*.025;
 this.environmentTint.value.set('#536b9a').lerp(lightColors.environmentDay,day).lerp(lightColors.environmentTwilight,twilight*.45).lerp(skyPhenomena.auroralTint.value,skyPhenomena.auroralLight.value*.08);
 this.scene.environmentIntensity=(.075+day*.72)*(1-skyWeather.coverage.value*.30);this.backgroundTint.set('#070e22').lerp(lightColors.backgroundDay,day);this.scene.background=this.backgroundTint;
 const fog=this.scene.userData.journeyFog;fog.fogDensity.value=j.fog*(1+gold*sunUp*.22)*skyWeather.haze.value*(1-day*sunUp*.18);fog.heightDensity.value=.0014*j.mist*(1+gold*sunUp*.5)*skyWeather.haze.value;fog.fogTint.value.set('#080f20').lerp(lightColors.fogDay,day).lerp(lightColors.fogTwilight,twilight*.45);
 this.rays.density.value=(.10+.90*j.mist)*(1+gold*.2);this.rays.visibility.value=sunUp*this.sun.intensity/4.2*(1-skyWeather.coverage.value*.65);
 this.atmosphere.mistStrength=j.mist*(.4+.6*day)*(1+gold*sunUp*.6);
 this.atmosphere.skyLow.value.set('#090f24').lerp(lightColors.skyLowDay,day).lerp(lightColors.skyLowTwilight,twilight*.7*(.10+.90*smooth(-12,1,elevation)));
 this.atmosphere.skyHigh.value.set('#020612').lerp(lightColors.skyHighDay,day).lerp(lightColors.skyHighTwilight,twilight*.4*(.10+.90*smooth(-12,2,elevation)));
 // Match broad indirect radiance to the same live sky colors; retain HDR detail.
 this.environmentTint.value.lerp(this.atmosphere.skyLow.value,.24).lerp(this.atmosphere.skyHigh.value,.12);
 const biome=document.querySelector('#biome');if(biome)biome.textContent=j.name;
 const temperature=document.querySelector('#weather-temperature');if(temperature){const text=`${Math.round(skyPhenomena.conditions.temperature)}°C`;if(temperature.textContent!==text)temperature.textContent=text}
 const weather=document.querySelector('.weather small');if(weather){const rain=skyWeather.rainCloud.value,label=rain>.65?'Heavy rain · overcast':rain>.08?'Rain · overcast':(skyWeather.preset==='clear'?'Clear sky':CLOUD_PROFILES[skyWeather.cloudKind].label)+' · LIVING SKY';if(weather.textContent!==label)weather.textContent=label}
 const clock=document.querySelector('#journey-clock');if(clock){const h=Math.floor(this.hour),m=Math.floor(this.hour%1*60+1e-7);clock.textContent=`${String(h%12||12).padStart(2,'0')}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'} UTC−7`}
 const hourControl=document.querySelector<HTMLInputElement>('#world-hour');
 if(hourControl&&document.activeElement!==hourControl){hourControl.value=this.hour.toFixed(2);const readout=document.querySelector<HTMLOutputElement>('output[for="world-hour"]');if(readout){readout.value=`${Math.floor(this.hour).toString().padStart(2,'0')}:${Math.floor(this.hour%1*60+1e-7).toString().padStart(2,'0')}`;hourControl.setAttribute('aria-valuetext',readout.value)}}
 const label=document.querySelector('#world-time-label');if(label)label.textContent=`${Math.floor(this.hour).toString().padStart(2,'0')}:${Math.floor(this.hour%1*60+1e-7).toString().padStart(2,'0')}`;
 }
 private installControls(){
 const panel=document.createElement('details');panel.id='world-time';panel.innerHTML=`<summary>Living sky <span id="world-time-label">12:00</span></summary><div><label>Season / date <input id="world-date" aria-label="Scene date" type="date" value="2026-09-22"></label><label>Time of day <input id="world-hour" aria-label="Time of day" type="range" min="0" max="23.99" step="0.01" value="12"></label><label>Day length <select id="world-speed" aria-label="Day length"><option value="6" selected>6 minutes</option><option value="24">24 minutes</option><option value="60">1 hour</option><option value="1440">Real time</option></select></label><label><input id="world-pause" type="checkbox"> Pause celestial time</label><label>Aurora activity <input id="world-aurora" aria-label="Aurora activity" type="range" min="0" max="1" step=".01" value=".35"></label><label>Weather <select id="world-weather" aria-label="Weather"><option value="auto">Evolving weather</option><option value="clear">Clear</option><option value="partly">Partly cloudy</option><option value="overcast">Overcast</option></select></label><small>62°N · northern mountain wilderness. Aurora activity modulates encounters, not guaranteed displays. Rare discoveries depend on season and weather.</small></div>`;
 document.querySelector('.hud')!.append(panel);
 panel.querySelector<HTMLInputElement>('#world-date')!.onchange=e=>this.setDate((e.target as HTMLInputElement).value);
 panel.querySelector<HTMLSelectElement>('#world-weather')!.onchange=e=>skyWeather.setPreset((e.target as HTMLSelectElement).value as 'auto'|'clear'|'partly'|'overcast');
 panel.querySelector<HTMLInputElement>('#world-hour')!.oninput=e=>this.setHour(Number((e.target as HTMLInputElement).value));
 panel.querySelector<HTMLSelectElement>('#world-speed')!.onchange=e=>this.setCycleMinutes(Number((e.target as HTMLSelectElement).value));
 panel.querySelector<HTMLInputElement>('#world-pause')!.onchange=e=>{this.startHour=this.hour;this.anchor=this.elapsed;this.paused=(e.target as HTMLInputElement).checked};
 panel.querySelector<HTMLInputElement>('#world-aurora')!.oninput=e=>auroraActivity.value=Number((e.target as HTMLInputElement).value);
 }
}
