import {Rainfall} from './rainfall';
import {RainFallback} from '../audio/rainFallback';
import {FallingSnow,SnowCover} from './snowEffects';
import {StormLightning} from './stormLightning';
import {WeatherThunder} from '../audio/weatherThunder';
import {skyPhenomena} from './skyPhenomena';
import type {Landscape} from './landscape';
import {center,halfWidth} from './riverProfile';
import * as T from 'three/webgpu';
import {skyWeather} from './skyWeather';
import type {Soundscape} from '../audio/soundscape';
import type {Kayak} from '../game/kayak';
import type {RiverWater} from './water';

type Condition='clear'|'rain'|'heavy-rain'|'fog'|'thunderstorm'|'storm'|'snow';
type Mode='auto'|Condition;
type WeatherValues={rain:number;fog:number;cloud:number;wind:number;lightning:boolean};
const CONDITIONS:Record<Condition,WeatherValues>={
 clear:{rain:0,fog:0,cloud:0,wind:0,lightning:false},
 rain:{rain:.38,fog:.16,cloud:1,wind:.12,lightning:false},
 'heavy-rain':{rain:.8,fog:.32,cloud:1,wind:.35,lightning:true},
 fog:{rain:0,fog:.9,cloud:.35,wind:0,lightning:false},
 thunderstorm:{rain:.72,fog:.23,cloud:1,wind:.45,lightning:true},
 storm:{rain:1,fog:.44,cloud:1,wind:.85,lightning:true},
 snow:{rain:0,fog:.58,cloud:1,wind:.22,lightning:false}
};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
/** Optional atmospheric overlay: baseline sky and weather selections remain owned
 * by SkyWeather. One bounded instanced precipitation batch and bounded ripple events. */
export class HybridWeather {
 enabled=false;lightningEnabled=true;mode:Mode='auto';condition:Condition='clear';rain=0;fog=0;cloud=0;wind=0;flash=0;
 snow=0;snowpack=0;private until=0;private lightningIn=18;private rippleIn=0;private time=0;private thunder:WeatherThunder;private bolt:StormLightning|null=null;private flakes:FallingSnow|null=null;private cover:SnowCover|null=null;private lastCamera:T.Camera|null=null;private readonly coldFog=new T.Color(0x9aabbc);
 private droplets:Rainfall|null=null;private rainAudio:RainFallback;
 private readonly mobile:boolean;private readonly ambient:T.HemisphereLight|undefined;private output:HTMLOutputElement|null=null;private select:HTMLSelectElement|null=null;private checkbox:HTMLInputElement|null=null;
 constructor(private scene:T.Scene,private audio:Soundscape,mobile:boolean){this.mobile=mobile;try{this.lightningEnabled=localStorage.getItem('misty-lightning-enabled')!=='off'}catch{}this.thunder=new WeatherThunder(audio);this.rainAudio=new RainFallback(audio);this.ambient=scene.children.find(o=>(o as T.HemisphereLight).isHemisphereLight) as T.HemisphereLight|undefined}
 attach(){const section=document.querySelector('#sky-section-optional');if(!section)return;const card=document.createElement('article');card.className='field-card hybrid-weather';card.innerHTML=`<h3>Hybrid weather</h3><label><input id="hybrid-weather-enabled" type="checkbox" role="switch"> Enable optional weather</label><p>Off by default. Automatic weather is sparse; manual choices stay until changed.</p><label>Weather <select id="hybrid-weather-mode" disabled><option value="auto">Automatic · natural and occasional</option><option value="clear">Clear / normal sky</option><option value="rain">Rain</option><option value="heavy-rain">Heavy rain</option><option value="fog">Fog</option><option value="thunderstorm">Thunderstorm</option><option value="storm">Storm</option><option value="snow">Snowfall</option></select></label><label><input id="hybrid-lightning-enabled" type="checkbox"> Enable lightning flashes and thunder</label><output class="resource-status" aria-live="polite">Off · original sky and weather</output><small>Snow settles visually on selected surfaces. Heavy rain and storms have lightning flashes, a crackle and delayed thunder. Disable lightning to avoid flashes while keeping the rain. Thunder downloads a small CC0 recording automatically when needed; a synthesized fallback works offline. Wind and waves affect the kayak; rain reduces visibility and wildlife seeks shelter. These are simplified effects, not a weather or ecology forecast. <a href="/assets/audio/WEATHER-SOUNDS.md" target="_blank" rel="noopener">Thunder source and privacy</a>.</small><button class="panel-button" data-action="remove-thunder">Remove cached thunder recording</button>`;section.prepend(card);this.checkbox=card.querySelector('input')!;this.select=card.querySelector('select')!;this.output=card.querySelector('output')!;this.checkbox.onchange=()=>this.setEnabled(this.checkbox!.checked);this.select.onchange=()=>this.setMode(this.select!.value as Mode);const lightning=card.querySelector<HTMLInputElement>('#hybrid-lightning-enabled')!;lightning.checked=this.lightningEnabled;lightning.onchange=()=>this.setLightningEnabled(lightning.checked);card.querySelector<HTMLButtonElement>('[data-action=remove-thunder]')!.onclick=()=>void this.thunder.remove().then(()=>{if(this.output)this.output.value='Thunder cache removed; synthesized fallback until weather is changed.'});}
 private status(){if(this.checkbox)this.checkbox.checked=this.enabled;if(this.select){this.select.disabled=!this.enabled;this.select.value=this.mode}if(this.output)this.output.value=!this.enabled?'Off · original sky and weather':this.mode==='auto'?`Automatic · ${this.condition.replace('-', ' ')} (conditions change occasionally)`:`Manual · ${this.condition.replace('-', ' ')}`}
 setEnabled(on:boolean){if(this.enabled===on)return;this.enabled=on;if(on){this.ensureRain();this.condition=this.mode==='auto'?'clear':this.mode;this.until=90+Math.random()*150;this.lightningIn=5+Math.random()*8}else{this.rain=this.fog=this.cloud=this.wind=this.flash=this.snow=this.snowpack=0;this.cover?.hide();this.flakes?.update(this.time,0);this.bolt?.hide();skyWeather.hybridCloud=0;skyWeather.rainCloud.value=0;skyWeather.hybridWind=1;this.rippleIn=0;this.droplets?.update(this.time,0,skyWeather.wind.value);this.thunder.stop()}this.status()}
 setLightningEnabled(on:boolean){this.lightningEnabled=on;const control=document.querySelector<HTMLInputElement>('#hybrid-lightning-enabled');if(control)control.checked=on;try{localStorage.setItem('misty-lightning-enabled',on?'on':'off')}catch{}if(!on){this.flash=0;this.bolt?.hide();this.thunder.stop()}}
 setMode(mode:Mode){if(!(mode==='auto'||mode in CONDITIONS))return;this.mode=mode;this.condition=mode==='auto'?'clear':mode;if(this.condition==='snow'){this.rain=0;this.droplets?.update(this.time,0,skyWeather.wind.value)}else{this.snow=0;this.snowpack=0;this.cover?.hide();this.flakes?.update(this.time,0)}if(!CONDITIONS[this.condition].rain){this.rain=0;skyWeather.rainCloud.value=0;this.droplets?.update(this.time,0,skyWeather.wind.value)}if(!CONDITIONS[this.condition].lightning){this.flash=0;this.bolt?.hide();this.thunder.stop()}this.until=90+Math.random()*150;this.lightningIn=5+Math.random()*8;this.status()}
 setLandscape(land:Landscape){this.cover=new SnowCover(land)}
 private ensureRain(){if(!this.droplets)this.droplets=new Rainfall(this.scene,this.mobile)}
 private chooseAutomatic(){if(this.condition!=='clear'){this.condition='clear';this.until=240+Math.random()*360}else{const r=Math.random();this.condition=r<.34?(skyPhenomena.conditions.temperature<2?'snow':'rain'):r<.53?'fog':r<.72?(skyPhenomena.conditions.temperature<2?'snow':'heavy-rain'):r<.91?'thunderstorm':'storm';this.until=100+Math.random()*150;if(CONDITIONS[this.condition].lightning)this.lightningIn=12+Math.random()*15}if(this.condition==='snow'){this.rain=0;this.droplets?.update(this.time,0,skyWeather.wind.value)}else{this.snow=0;this.snowpack=0;this.cover?.hide();this.flakes?.update(this.time,0)}if(!CONDITIONS[this.condition].rain)this.rain=0;if(!CONDITIONS[this.condition].lightning){this.flash=0;this.bolt?.hide();this.thunder.stop()}this.status()}
 /** Update before the existing sky/lighting update. Real seconds, not accelerated day clock. */
 update(dt:number,playing:boolean,boat:Kayak,water:RiverWater){if(!this.enabled||!playing)return;dt=Math.max(0,Math.min(dt,.1));this.time+=dt;if(this.mode==='auto'){this.until-=dt;if(this.until<=0)this.chooseAutomatic()}const target=CONDITIONS[this.condition],blend=1-Math.exp(-dt/5);const targetSnow=this.condition==='snow'?1:0;this.snow+=(targetSnow-this.snow)*blend;this.snowpack+=(targetSnow-this.snowpack)*(1-Math.exp(-dt/(targetSnow?32:90)));if(this.snow>.005&&!this.flakes)this.flakes=new FallingSnow(this.scene,this.mobile);if(this.snowpack>.003){this.cover?.show();if(this.cover)this.cover.amount.value=this.snowpack}else if(this.cover)this.cover.hide();this.flakes?.update(this.time,this.snow,skyWeather.wind.value);this.rain+=(target.rain-this.rain)*blend;skyWeather.rainCloud.value=this.rain;this.fog+=(target.fog-this.fog)*blend;this.cloud+=(target.cloud-this.cloud)*blend;this.wind+=(target.wind-this.wind)*blend;skyWeather.hybridCloud=this.cloud;skyWeather.hybridWind=1+this.wind;
 this.bolt?.update(dt);if(target.lightning&&this.lightningEnabled){void this.thunder.prepare();if(this.cloud>.45){this.lightningIn-=dt;if(this.lightningIn<=0){if(!this.bolt){this.bolt=new StormLightning(this.scene);if(this.lastCamera)this.bolt.setCamera(this.lastCamera)}const strike=this.bolt.strike();this.flash=1;this.thunder.crackle(strike.pan);this.thunder.play(strike.distance,strike.pan);this.lightningIn=18+Math.random()*48}}}this.flash=Math.max(0,this.flash-dt*4.5);
 if(this.rain>.1){this.rippleIn-=dt;if(this.rippleIn<=0){this.rippleIn=.13+(1-this.rain)*.45;const s=boat.s+1+Math.random()*12,x=center(s)+(Math.random()-.5)*Math.min(10,halfWidth(s)*1.4);water.rainImpact(x,s,this.time,.06*this.rain)}}
 }
 /** Called after the regular day/night lighting has been calculated. */
 applyAtmosphere(){if(!this.enabled)return;const f=this.scene.userData.journeyFog;f.fogDensity.value+=this.fog*.012;f.heightDensity.value+=this.fog*.002;if(f.fogTint?.value)f.fogTint.value.lerp(this.coldFog,Math.min(.35,this.fog*.30+this.snow*.1));if(this.ambient)this.ambient.intensity=this.ambient.intensity*(1-this.rain*.28)+this.flash*.5;this.scene.environmentIntensity=this.scene.environmentIntensity*(1-this.rain*.35)+this.flash*.12}
 /** Update bounded GPU instances and existing audio master. */
 render(dt:number,camera:T.Camera){this.lastCamera=camera;this.bolt?.setCamera(camera);this.droplets?.update(this.time,this.enabled?this.rain:0,skyWeather.wind.value)}
 updateAudio(dt:number,recorded:boolean){this.rainAudio.update(dt,this.enabled?this.rain:0,recorded)}
}
