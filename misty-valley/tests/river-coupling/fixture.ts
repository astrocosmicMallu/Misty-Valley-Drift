import * as T from 'three/webgpu';
import {Kayak} from '../../src/game/kayak';
import {RiverFish} from '../../src/world/fish';
import {HybridWeather} from '../../src/world/hybridWeather';
import {setRiverConditions,riverConditions,waterVelocityAt,stormWave} from '../../src/world/riverConditions';
import {center} from '../../src/world/riverProfile';
import {BirdFlight} from '../../src/world/birdFlight';
import {resolveHullContacts,HULL_PROBES} from '../../src/game/hullContacts';
const scene=new T.Scene();scene.userData.journeyFog={fogDensity:{value:.004},heightDensity:{value:.001}};scene.userData.aquaticLife={covers:[new T.Vector3(center(6)+1,-1,-6)]};
const boat=new Kayak(scene,{} as any),fish=new RiverFish(scene,true),weather=new HybridWeather(scene,{ctx:null,master:null} as any,true),water={rainImpact(){}};
weather.attach();const input={pollGamepad(){},forward:false,reverse:false,leftStroke:false,rightStroke:false,pushOff:false,steer:0,effort:1};
function set(w:number,r:number,f:number){setRiverConditions(w,r,f,1,0,14)}
function simulated(storm:number){set(storm,storm,storm*.4);boat.reset();boat.body.surface=(x,z,t)=>stormWave(x,z,t).height;boat.bladeSurface=(x,z,t)=>stormWave(x,z,t).height;let min=10,max=-10;for(let i=0;i<900;i++){boat.step(1/60,i/60,input as any,true,[]);if(i>120){min=Math.min(min,boat.height);max=Math.max(max,boat.height)}}return {x:boat.x-center(0),s:boat.s,heading:boat.heading,range:max-min,finite:[boat.x,boat.s,boat.roll,boat.pitch,boat.vx,boat.vs].every(Number.isFinite)}}
(window as any).fixture={boat,fish,weather,water,set,simulated,riverConditions,waterVelocityAt,stormWave,center,BirdFlight,resolveHullContacts,HULL_PROBES};
