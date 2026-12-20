import * as T from 'three/webgpu';
import {uniform} from 'three/tsl';
import {buildMountains} from '../../src/world/mountains';
import {buildMountains as buildLocked} from '../mountain-clarity/reference';
import {buildMountains as buildBefore} from '../reference/mountains-before-uniform-optimization';
import {dayLight,moonDirection} from '../../src/engine/celestial';
import {skyWeather} from '../../src/world/skyWeather';
import {LIVE_SUN} from '../../src/engine/solar';
(async()=>{
 const params=new URLSearchParams(location.search),before=params.get('variant')==='before',mobile=params.has('mobile'),gpu=params.has('gpu'),original=params.has('original'),locked=params.has('locked');
 const r=new T.WebGPURenderer({forceWebGL:!gpu});r.setSize(400,256);await r.init();document.body.append(r.domElement);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1;
 const scene=new T.Scene(),tint=uniform(new T.Color('#b3c4cb'));scene.background=tint.value;scene.userData.journeyFog={fogDensity:uniform(.003),fogTint:tint,heightDensity:uniform(.0014)};
 skyWeather.setCloudType('cumulus',true);skyWeather.setPreset('partly',true);skyWeather.lowOffset.value.set(0,0);skyWeather.middleOffset.value.set(0,0);skyWeather.highOffset.value.set(0,0);skyWeather.clock.value=0;
 const loader=new T.TextureLoader(),trees=await loader.loadAsync('/assets/trees.webp');trees.colorSpace=T.SRGBColorSpace;
 const assets:any={trees};assets['rock-color']=await loader.loadAsync('/assets/rock-color.webp');assets['rock-color'].colorSpace=T.SRGBColorSpace;assets['rock-color'].wrapS=assets['rock-color'].wrapT=T.RepeatWrapping;
 if(!original){const rock=await loader.loadAsync('/assets/mountain/gray-rocks-color.webp');rock.colorSpace=T.SRGBColorSpace;rock.wrapS=rock.wrapT=T.RepeatWrapping;assets['rock-color']=rock;assets['mountain-color']=rock;}
 const started=performance.now(),meshes=(before?buildBefore:locked?buildLocked:buildMountains)(scene,assets,mobile),buildMs=performance.now()-started;
 if(params.has('fixed'))meshes[0].position.z=-1400;
 const sun=new T.DirectionalLight('#fff0dc',3.6);sun.position.set(-1000,1400,400);scene.add(sun,new T.HemisphereLight('#c6d9e9','#596652',1.1));LIVE_SUN.value.copy(sun.position).normalize();dayLight.value=1;moonDirection.value.set(.2,1,.3).normalize();
 const camera=new T.PerspectiveCamera(49,400/256,1,16000);camera.position.set(0,80,150);camera.lookAt(100,290,-1650);if(params.has('river')){camera.fov=66;camera.updateProjectionMatrix();camera.position.set(0,1.24,.1);camera.lookAt(0,0,-10)}
 const output=new T.RenderTarget(400,256,{depthBuffer:true});
 const finish=async()=>{const backend:any=r.backend;if(backend.device)await backend.device.queue.onSubmittedWorkDone();else {backend.gl.finish();await r.readRenderTargetPixelsAsync(output,0,0,400,256);}};
 const draw=()=>{r.setRenderTarget(output);r.render(scene,camera);r.setRenderTarget(null);};
 for(let i=0;i<3;i++){draw();await finish();}
 const measurements=[];for(let j=0;j<5;j++){const start=performance.now();for(let i=0;i<2;i++)draw();await finish();measurements.push((performance.now()-start)/2);}
 const capture=async()=>{draw();const bytes=await r.readRenderTargetPixelsAsync(output,0,0,400,256),pixels=new Uint8Array(bytes.buffer);const canvas=document.createElement('canvas');canvas.width=400;canvas.height=256;const ctx=canvas.getContext('2d')!;const image=new Uint8ClampedArray(pixels.length);for(let y=0;y<256;y++)image.set(pixels.subarray(y*1600,(y+1)*1600),(gpu?y:255-y)*1600);ctx.putImageData(new ImageData(image,400,256),0,0);return canvas.toDataURL();};
 const proof=await capture();const baseTint=tint.value.clone();tint.value.set('#b76c80');LIVE_SUN.value.set(.15,.04,.98).normalize();const dusk=await capture();dayLight.value=0;moonDirection.value.set(-.3,.35,-.8).normalize();const night=await capture();tint.value.copy(baseTint);
 let bytes=0,triangles=0,vertices=0,treeCount=0,draws=0;scene.traverse((o:any)=>{if(o.isMesh){const g=o.geometry;for(const a of Object.values(g.attributes) as any[])bytes+=a.array.byteLength;bytes+=g.index?.array.byteLength??0;if(o.isInstancedMesh){bytes+=o.instanceMatrix.array.byteLength;bytes+=o.instanceColor?.array.byteLength??0;treeCount+=o.count;}draws++;triangles+=(g.index?.count??g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);vertices+=g.attributes.position.count;}});
 const geometryDigests=[] as string[];for(const mesh of meshes){const g=mesh.geometry;for(const name of ['position','normal','color','mountainHabitat','terrainHorizonA','terrainHorizonB']){const a=g.getAttribute(name).array;const hash=await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength) as ArrayBuffer);geometryDigests.push(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join(''))}}
 const stats={geometryDigests,variant:before?'before':'after',gpu,mobile,buildMs,measurements,medianMs:[...measurements].sort((a,b)=>a-b)[2],geometryBytes:bytes,triangles,vertices,treeCount,draws,memory:{...r.info.memory},mountains:meshes.map(m=>({vertices:m.geometry.attributes.position.count,triangles:m.geometry.index!.count/3,features:m.userData.features,noise:m.userData.surfaceNoiseEvaluations,surfaceImages:m.userData.surfaceImageSamples}))};
 (window as any).result={stats,proof,dusk,night};
})().catch(e=>{(window as any).failure=String(e);console.error(e)});
