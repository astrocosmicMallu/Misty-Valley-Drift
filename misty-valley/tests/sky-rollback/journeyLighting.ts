import * as T from 'three/webgpu';
import {SUN_DIRECTION,SCENE_SOLAR,solarPosition} from './solar';
import {journeyAt} from '../world/journey';
import type {Atmosphere} from '../world/atmosphere';
/** Reuses astronomical solar directions at an accelerated route-dependent hour.
 * Travel-driven scenic time is explicit; no claim of a literal weather forecast. */
export class JourneyLighting{
 private last=Infinity;chapter=journeyAt(0);currentSolar={...SCENE_SOLAR};
 constructor(private scene:T.Scene,private sun:T.DirectionalLight,private atmosphere:Atmosphere,private rays:{density:{value:number};sunDirection:{value:T.Vector3}}){}
 update(s:number){if(Math.abs(s-this.last)<.10)return;this.last=s;const j=this.chapter=journeyAt(s);
 const date=new Date(Date.UTC(2026,8,22,7)+j.hour*3600000),solar=solarPosition(date,SCENE_SOLAR.latitude,SCENE_SOLAR.longitude);
 this.currentSolar={...SCENE_SOLAR,...solar,date:date.toISOString()};const az=(solar.azimuth-90)*Math.PI/180,alt=solar.apparentElevation*Math.PI/180;SUN_DIRECTION.set(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt)).normalize();this.rays.sunDirection.value.copy(SUN_DIRECTION);
 const fog=this.scene.userData.journeyFog;fog.fogDensity.value=j.fog;fog.heightDensity.value=.0014*j.mist;fog.fogTint.value.set('#adbebc').lerp(new T.Color('#b6c8d0'),j.birch).lerp(new T.Color('#c1a48a'),j.canyon);
 this.rays.density.value=.10+.90*j.mist;this.atmosphere.mistStrength=j.mist;
 this.atmosphere.skyLow.value.set('#d7dedb').lerp(new T.Color('#bbd8df'),j.birch).lerp(new T.Color('#e3b68b'),j.canyon);
 this.atmosphere.skyHigh.value.set('#7495ac').lerp(new T.Color('#5899bf'),j.birch).lerp(new T.Color('#7295a5'),j.canyon);
 this.sun.color.set('#ffdfaf').lerp(new T.Color('#fff5df'),j.birch).lerp(new T.Color('#ffc17c'),j.canyon);this.sun.intensity=3.8*j.cedar+4.4*j.birch+3.1*j.canyon;
 const biome=document.querySelector('#biome');if(biome)biome.textContent=j.name;
 const weather=document.querySelector('.weather small');if(weather)weather.textContent='ACCELERATED SCENIC TIME';
 const clock=document.querySelector('#journey-clock');if(clock){const h=Math.floor(j.hour),m=Math.floor(j.hour%1*60);clock.textContent=`${String(h%12||12).padStart(2,'0')}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'} PDT`}
 }
}
