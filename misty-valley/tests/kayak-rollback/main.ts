import {TactileWater} from './world/tactileWater';
import {JourneyLighting} from './engine/journeyLighting';
import {currentAt,setCurrentObstacles} from './world/current';
import {bedHabitat} from './world/riverProfile';
import './ui/style.css';
import {SUN_DIRECTION,SCENE_SOLAR} from './engine/solar';
import * as THREE from 'three/webgpu';
import { pass,screenUV,float,vec4,vec3,positionWorld,texture,mix,uniform } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
// @ts-expect-error Local MIT-derived JavaScript node has no declaration file.
import { godrays } from './engine/riverGodrays.js';
import { bilateralBlur } from 'three/addons/tsl/display/BilateralBlurNode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { createHUD,toast,ready,progress,icons } from './ui/hud';
import { mobile,quality,setup } from './engine/setup';
import { Landscape,center } from './world/landscape';
import {AquaticLife} from './world/aquaticLife';
import { RiverFish } from './world/fish';
import { RiverWater } from './world/water';
import { Atmosphere } from './world/atmosphere';
import { Input } from './game/input';
import { Kayak } from './game/kayak';
import { Soundscape } from './audio/soundscape';
createHUD(mobile);
async function boot(){
 const {renderer,scene,camera,assets,sun,backend,fern,scans}=await setup();
 const land=new Landscape(scene,assets,mobile,backend!=='WEBGPU');const firstFern=fern.scene.children[0] as THREE.Mesh;land.ferns.geometry.dispose();land.ferns.geometry=firstFern.geometry;land.ferns.material=firstFern.material;
 // Photogrammetric moss-covered granite replaces the generic deformed sphere.
 const scanned=scans.scene.children[2] as THREE.Mesh;const scanGeometry=scanned.geometry.clone();scanGeometry.computeBoundingBox();const box=scanGeometry.boundingBox!;const mid=box.getCenter(new THREE.Vector3());const size=box.getSize(new THREE.Vector3());scanGeometry.translate(-mid.x,-mid.y,-mid.z);const scanScale=2/Math.max(size.x,size.z);scanGeometry.scale(scanScale,scanScale,scanScale);
 const sourceMaterial=scanned.material as THREE.MeshStandardMaterial;
 const scanMat=new THREE.MeshPhysicalNodeMaterial({map:sourceMaterial.map,normalMap:sourceMaterial.normalMap,roughnessMap:sourceMaterial.roughnessMap,roughness:.95,normalScale:new THREE.Vector2(1,1),clearcoat:.22,clearcoatRoughness:.19});
 const wetness=positionWorld.y.smoothstep(-.12,.65);scanMat.colorNode=texture(sourceMaterial.map!).rgb.mul(mix(float(.36),float(.9),wetness));scanMat.roughnessNode=mix(float(.16),texture(sourceMaterial.roughnessMap!).g.max(.65),wetness);scanMat.clearcoatNode=float(1).sub(wetness).mul(.5);
 land.rocks.geometry.dispose();land.rocks.geometry=scanGeometry;land.rocks.material=scanMat;land.rocks.computeBoundingSphere();
 const atmosphere=new Atmosphere(scene);const water=new RiverWater(scene,assets,mobile);const boat=new Kayak(scene,assets);const aquatic=new AquaticLife(scene,mobile);const fish=new RiverFish(scene,mobile);const input=new Input(renderer.domElement);const audio=new Soundscape();const tactile=new TactileWater(scene,mobile);let lastHaptic=0;setCurrentObstacles(land.obstacles,0);boat.body.surface=(x,z,t)=>water.buoyancyHeightAt(x,z,t);land.caustics.localSurface=water.local;
 // Low-cost HDR bloom plus a subtle lens vignette, composed in linear space.
 const pipeline=new THREE.RenderPipeline(renderer);const scenePass=pass(scene,camera);const base=scenePass.getTextureNode('output');const glow=bloom(base,.12,.35,1.5);const vignette=float(1).sub(screenUV.sub(.5).length().pow(2).mul(.38));
 const depthTexture=scenePass.getTextureNode('depth');
 const contact=ao(depthTexture,null as unknown as Parameters<typeof ao>[1],camera);contact.resolutionScale=.5;contact.radius.value=.65;contact.thickness.value=.24;contact.scale.value=.7;contact.samples.value=12;
 const rays=godrays(depthTexture,camera,sun);rays.resolutionScale=mobile?.25:.4;rays.raymarchSteps.value=mobile?32:72;rays.density.value=1;rays.maxDensity.value=.5;rays.distanceAttenuation.value=1;
 rays.sunDirection.value.copy(SUN_DIRECTION);const journeyLighting=new JourneyLighting(scene,sun,atmosphere,rays);journeyLighting.update(0);
 const shafts=bilateralBlur(rays.getTextureNode());
 const postQuality=uniform(quality.high?1:0);
 const detailedBeauty=base.rgb.mul(contact.getTextureNode().r.mul(.48).add(.52)).add(glow.rgb);
 pipeline.outputNode=vec4(mix(base.rgb,detailedBeauty,postQuality).add(shafts.rgb.mul(vec3(1,.86,.67)).mul(.75)).mul(vignette),1);
 const makePost=()=>{postQuality.value=quality.high?1:0;contact.resolutionScale=quality.high?.5:.25;contact.samples.value=quality.high?12:4;glow.setResolutionScale(quality.high?.5:.25)};makePost();
 let traceActive=false;let studio:import('./engine/pathStudio').PathStudio|null=null;
 let riverView=false;let active=false,hidden=false,photo=false,capture=false,acc=0,elapsed=0,last=performance.now(),frames=0,fpsTime=0,perfFrames=0,adapted=false;const fixed=1/60;
 const openStudio=async()=>{if(studio?.active){studio.close();return}if(!studio){const {PathStudio}=await import('./engine/pathStudio');studio=new PathStudio(renderer,scene,camera,land,boat,assets,mobile,()=>{traceActive=true;input.clear();if(document.pointerLockElement)document.exitPointerLock();audio.pause()},()=>{traceActive=false;input.clear();last=performance.now();acc=0;if(active)audio.resume();renderer.setAnimationLoop(frame)},()=>pipeline.render());(window as unknown as {valley:Record<string,unknown>}).valley.studio=studio}studio.open()};
 const toggleRiverView=()=>{riverView=!riverView;input.resetLook();camera.fov=riverView?46:62;camera.updateProjectionMatrix();toast(riverView?'River-life view · Look beside the left bow · F to return':'Forward view')};document.querySelector('#river-life')!.addEventListener('click',toggleRiverView);addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.repeat&&!traceActive)toggleRiverView()});
 document.querySelector('#pathtrace')!.addEventListener('click',()=>void openStudio());addEventListener('keydown',e=>{if(e.key.toLowerCase()==='p'&&!e.repeat)void openStudio()});
 const start=document.querySelector('#start')!;start.addEventListener('click',()=>{active=true;document.body.classList.add('playing');audio.unlock().catch(()=>toast('Sound is unavailable. You can still enjoy the river.'));toast(mobile?'Hold both paddles to drift forward. Swipe to look.':'W to paddle · Drag to look · Take your time.');if(backend!=='WEBGPU')setTimeout(()=>toast('WebGPU unavailable — running the WebGL2 compatibility renderer.'),3600)});
 function setQuality(high:boolean,manual=true){quality.high=high;quality.manual=manual;land.setQuality(high);renderer.setPixelRatio(Math.min(devicePixelRatio,high?(mobile?1.5:2):1));sun.shadow.mapSize.setScalar(high&&!mobile?2048:1024);makePost();document.querySelector('#quality')!.textContent=high?'High':'Balanced';toast(high?'High quality · Full forest detail':'Balanced quality · Lighter on your device')}
 document.querySelector('#quality')!.textContent=quality.high?'High':'Balanced';document.querySelector('#quality')!.addEventListener('click',()=>setQuality(!quality.high));document.querySelector('#quality-help')!.addEventListener('click',()=>setQuality(!quality.high));
 function reset(){boat.reset();input.resetLook();land.start=-9999;land.update(0);toast('A fresh beginning. The river is yours.')}
 function photoMode(){photo=!photo;document.body.classList.toggle('photo',photo);if(photo){capture=true;if(document.pointerLockElement)document.exitPointerLock()}else toast('Back to the river.');if(testMode)renderer.setAnimationLoop(frame)}
 input.onPhoto=photoMode;input.onReset=reset;document.querySelector('#photo')!.addEventListener('click',photoMode);document.querySelector('#reset')!.addEventListener('click',reset);
 renderer.domElement.addEventListener('pointerdown',()=>{if(photo&&!capture)photoMode()});
 document.querySelector('#sound')!.addEventListener('click',()=>{audio.unlock().catch(()=>{});const muted=audio.toggle();document.querySelector('#sound')!.innerHTML=muted?icons.mute:icons.sound;toast(muted?'Nature sounds muted':'Listen to the wilderness')});
 document.querySelector('#help')!.addEventListener('click',()=>document.querySelector('#help-panel')!.classList.toggle('open'));
 const bindEffect=(id:string,readout:string,target:{value:number})=>{const control=document.querySelector<HTMLInputElement>(id)!;const apply=()=>{target.value=Number(control.value);document.querySelector(readout)!.textContent=target.value.toFixed(2)+'×'};control.addEventListener('input',apply);control.addEventListener('change',apply)};
 bindEffect('#shaft-visibility','#shaft-value',rays.visibility);bindEffect('#caustic-visibility','#caustic-value',land.caustics.strength);
 // Opening the panel also releases captured mouse look so sliders receive input.
 document.querySelector('#help')!.addEventListener('click',()=>{if(document.pointerLockElement)document.exitPointerLock();input.clear()});
 boat.onStroke=side=>{input.rumble(.14,70);if(boat.velocity>1.4)tactile.burst(boat.x+Math.sin(boat.heading)*3.4,boat.s+Math.cos(boat.heading)*3.4,.35)};boat.onImpact=(kind,strength,x,s)=>{audio.obstacles?.impact(kind,strength);water.local.impulse(x,-s,.1+strength*.2,.45);input.rumble(.2+strength*.4,140);tactile.burst(x,s,.4+strength*.6);if(strength>.25)tactile.droplets(strength*.6)};boat.onPushOff=success=>{if(success){input.rumble(.23,100);toast('Paddle brace · pushing clear')}else toast('Move within paddle reach of a rock or bank')};boat.onPaddleContact=(x,s,side,exit)=>{fish.disturb(x,s);audio.splash(side,exit);tactile.burst(x,s,exit?.10:.19+Math.min(.12,Math.abs(boat.velocity)*.05));water.splash(x,s,elapsed,exit)};
 const hapticsControl=document.querySelector<HTMLInputElement>('#haptics-enabled')!;
 try{input.hapticsEnabled=localStorage.getItem('misty-haptics')!=='off'}catch{/* Storage can be blocked in embedded/private browsers. */}hapticsControl.checked=input.hapticsEnabled;
 hapticsControl.addEventListener('change',()=>{input.hapticsEnabled=hapticsControl.checked;try{localStorage.setItem('misty-haptics',input.hapticsEnabled?'on':'off')}catch{/* Preference still applies for this session. */}});
 const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)};addEventListener('resize',resize);screen.orientation?.addEventListener('change',resize);
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;last=performance.now();acc=0;if(hidden)audio.pause();else if(active&&!traceActive)audio.resume()});
 const camQ=new THREE.Quaternion(),euler=new THREE.Euler(0,0,0,'YXZ');
 const updateCamera=(dt:number)=>{input.update(dt);const idle=active?0:Math.sin(elapsed*.085)*.035;euler.set((riverView?-.67:-.18)-input.pitch*(riverView?.35:1)+boat.pitch,-boat.heading+input.yaw+idle+(riverView?.33:0),boat.roll*.55,'YXZ');camQ.setFromEuler(euler);camera.quaternion.slerp(camQ,1-Math.exp(-dt*10));camera.position.set(boat.x+(riverView?-.6:0),boat.height+(riverView?.84:1.17),-boat.s+(riverView?-.55:.3))};
 // Diagnostics intentionally exposed for reproducible browser tests, not used by gameplay.
 (window as unknown as {valley:unknown}).valley={renderer,scene,camera,assets,boat,land,fish,aquatic,water,tactile,audio,atmosphere,sun,rays,journeyLighting,currentAt,renderCurrent:()=>pipeline.render(),solar:SCENE_SOLAR,backend,input,get state(){return {active,photo,distance:boat.distance,quality:quality.high?'High':'Balanced',calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}},setDistance:(s:number)=>{boat.s=s;boat.x=center(s);land.update(s);setCurrentObstacles(land.obstacles,s)}};
 const testMode=new URLSearchParams(location.search).has('test');
 (window as unknown as {valley:Record<string,unknown>}).valley.advance=(seconds:number)=>{for(let t=0;t<seconds;t+=fixed){elapsed+=fixed;boat.step(fixed,elapsed,input,active,land.obstacles);fish.update(fixed,elapsed,boat.x,boat.s,boat.velocity,land.obstacles)}journeyLighting.update(boat.s,elapsed);const flow=currentAt(boat.x,boat.s,elapsed);document.querySelector('#flow')!.textContent=flow.kind+' · '+flow.speed.toFixed(2)+' m/s';document.querySelector('#habitat')!.textContent=bedHabitat(boat.x,boat.s).zone.replaceAll('-',' ');land.update(boat.s);setCurrentObstacles(land.obstacles,boat.s);aquatic.update(boat.s,elapsed);rays.clock.value=elapsed;land.windClock.value=elapsed;water.update(boat.x,boat.s,elapsed,boat.velocity,boat.heading,land.obstacles);land.caustics.update(elapsed,boat.x,boat.s,boat.velocity,boat.heading,water.visibleRipples);audio.update(boat.velocity,elapsed);sun.target.position.set(boat.x,0,-boat.s-35);sun.position.copy(sun.target.position).addScaledVector(SUN_DIRECTION,260);sun.target.updateMatrixWorld();updateCamera(.05);atmosphere.update(boat.s,elapsed,camera);tactile.update(boat.x,boat.s,elapsed,camera,land.obstacles,boat.velocity);audio.obstacles?.update(boat.x,boat.s,boat.heading,land.obstacles,currentAt(boat.x,boat.s,elapsed).speed);if(elapsed-lastHaptic>.5&&boat.velocity>.8){lastHaptic=elapsed;input.rumble(.04+currentAt(boat.x,boat.s,elapsed).jet*.12,65)}document.querySelector('#distance')!.textContent=Math.floor(boat.distance).toString().padStart(3,'0');document.querySelector('#speed')!.textContent=(Math.abs(boat.velocity)*3.6).toFixed(1);pipeline.render()};
 let first=true;
 const frame=()=>{
  if(hidden||traceActive)return;const now=performance.now();const rawDt=(now-last)/1000;const dt=Math.min(rawDt,.05);last=now;elapsed+=dt;acc+=dt;while(acc>=fixed){boat.step(fixed,elapsed,input,active,land.obstacles);acc-=fixed}
  journeyLighting.update(boat.s,elapsed);const flow=currentAt(boat.x,boat.s,elapsed);document.querySelector('#flow')!.textContent=flow.kind+' · '+flow.speed.toFixed(2)+' m/s';document.querySelector('#habitat')!.textContent=bedHabitat(boat.x,boat.s).zone.replaceAll('-',' ');land.update(boat.s);setCurrentObstacles(land.obstacles,boat.s);aquatic.update(boat.s,elapsed);rays.clock.value=elapsed;land.windClock.value=elapsed;water.update(boat.x,boat.s,elapsed,boat.velocity,boat.heading,land.obstacles);land.caustics.update(elapsed,boat.x,boat.s,boat.velocity,boat.heading,water.visibleRipples);fish.update(dt,elapsed,boat.x,boat.s,boat.velocity,land.obstacles);audio.update(boat.velocity,elapsed);updateCamera(dt);atmosphere.update(boat.s,elapsed,camera);tactile.update(boat.x,boat.s,elapsed,camera,land.obstacles,boat.velocity);audio.obstacles?.update(boat.x,boat.s,boat.heading,land.obstacles,currentAt(boat.x,boat.s,elapsed).speed);if(elapsed-lastHaptic>.5&&boat.velocity>.8){lastHaptic=elapsed;input.rumble(.04+currentAt(boat.x,boat.s,elapsed).jet*.12,65)}
  sun.target.position.set(boat.x,0,-boat.s-35);sun.position.copy(sun.target.position).addScaledVector(SUN_DIRECTION,260);sun.target.updateMatrixWorld();
  renderer.info.reset();pipeline.render();
  if(testMode)renderer.setAnimationLoop(null);
  if(first){first=false;progress(100);ready()}
  if(capture){capture=false;renderer.domElement.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`misty-valley-${Math.floor(boat.distance)}m.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)},'image/png')}
  if(frames%12===0){document.querySelector('#distance')!.textContent=Math.floor(boat.distance).toString().padStart(3,'0');document.querySelector('#speed')!.textContent=(Math.abs(boat.velocity)*3.6).toFixed(1)}
  frames++;if(frames>90){fpsTime+=rawDt;perfFrames++;if(fpsTime>8&&!adapted){adapted=true;if(!quality.manual&&perfFrames/fpsTime<28&&quality.high)setQuality(false,false)}}
 };renderer.setAnimationLoop(frame);
 renderer.onDeviceLost=()=>{renderer.setAnimationLoop(null);audio.pause();document.body.classList.remove('photo');toast('Graphics connection lost. Reload the page to return to the river.');document.querySelector('#start')!.innerHTML='Reload to return to the river';(document.querySelector('#start') as HTMLButtonElement).disabled=false;document.body.classList.remove('playing');document.querySelector('#start')!.addEventListener('click',()=>location.reload(),{once:true})};
}
boot().catch(error=>{console.error(error);document.querySelector('#app')!.insertAdjacentHTML('beforeend',`<div class="unsupported"><div class="eyebrow">THE RIVER WILL BE HERE</div><h1>A little more graphics<br>power is needed.</h1><p>This experience needs WebGPU or WebGL2 with hardware acceleration.<br>Try a current Chrome, Edge, or Safari browser with graphics acceleration enabled.</p><small id="error-detail"></small></div>`);document.querySelector('#error-detail')!.textContent=String(error)});
