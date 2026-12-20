import * as T from 'three/webgpu';
import {pass,vec4} from 'three/tsl';
import {RiverWater} from '../../src/world/water';
import {setRiverConditions} from '../../src/world/riverConditions';
import {WaterCaustics} from '../../src/world/caustics';
import {underwaterCaustic} from '../../src/world/riverLighting';
import {LIVE_SUN,SUN_DIRECTION} from '../../src/engine/solar';
import {dayLight,solarPower} from '../../src/engine/celestial';
(async()=>{
 const gpu=location.search.includes('gpu'),r=new T.WebGPURenderer({forceWebGL:!gpu,antialias:true});r.setSize(384,256);await r.init();r.shadowMap.enabled=true;document.body.append(r.domElement);
 const scene=new T.Scene();scene.background=new T.Color('#a8c3d1');const sun=new T.DirectionalLight('#fff0d8',3);sun.position.set(-30,45,20);sun.castShadow=true;sun.shadow.mapSize.setScalar(128);scene.add(sun,new T.HemisphereLight('#becedc','#363d2a',1));LIVE_SUN.value.copy(sun.position).normalize();SUN_DIRECTION.copy(LIVE_SUN.value);dayLight.value=solarPower.value=1;
 const tex=await new T.TextureLoader().loadAsync('/assets/water-normal.png');tex.wrapS=tex.wrapT=T.RepeatWrapping;const a:any={'water-normal':tex};const c=new WaterCaustics(true);scene.userData.riverCaustics=c;c.update(2,0,0);
 const bedM=new T.MeshStandardNodeMaterial({color:'#b4a07b'});bedM.colorNode=underwaterCaustic(scene).mul(new T.Color('#b4a07b'));const bed=new T.Mesh(new T.PlaneGeometry(70,120,1,1),bedM);bed.rotation.x=-Math.PI/2;bed.position.set(0,-1.4,-40);scene.add(bed);
 for(let i=0;i<20;i++){const rock=new T.Mesh(new T.SphereGeometry(.4,8,6),new T.MeshStandardNodeMaterial({color:'#85866a'}));rock.position.set((i%5-2)*3,-1.2,-Math.floor(i/5)*6-3);scene.add(rock)}
 const water=new RiverWater(scene,a,true);water.update(0,0,2);const camera=new T.PerspectiveCamera(60,1.5,.12,1000);camera.position.set(0,2.7,7);camera.lookAt(0,-.4,-14);const pipeline=new T.RenderPipeline(r);const scenePass=pass(scene,camera);pipeline.outputNode=vec4(scenePass.getTextureNode('output').rgb,1);const target=new T.RenderTarget(384,256);const render=async()=>{r.setRenderTarget(target);pipeline.render();const pixels=await r.readRenderTargetPixelsAsync(target,0,0,384,256);r.setRenderTarget(null);const canvas=document.createElement('canvas');canvas.width=384;canvas.height=256;const arr=new Uint8ClampedArray(pixels.length);for(let y=0;y<256;y++)arr.set(pixels.subarray(y*1536,(y+1)*1536),(gpu?y:255-y)*1536);canvas.getContext('2d')!.putImageData(new ImageData(arr,384,256),0,0);return canvas.toDataURL()};
 async function pixels(){r.setRenderTarget(target);pipeline.render();const a=await r.readRenderTargetPixelsAsync(target,0,0,384,256);r.setRenderTarget(null);return a}
 setRiverConditions(0,0,0,1,0,14);water.update(0,0,2);const h0=water.buoyancyHeightAt(1,-3,2),first=await pixels();setRiverConditions(.85,1,.44,1,0,14);water.update(0,0,2);const h1=water.buoyancyHeightAt(1,-3,2),second=await pixels();let changed=0;for(let i=0;i<first.length;i+=4)if(Math.abs(first[i]-second[i])+Math.abs(first[i+1]-second[i+1])+Math.abs(first[i+2]-second[i+2])>5)changed++;setRiverConditions(0,0,0,1,0,14);water.update(0,0,2);const h2=water.buoyancyHeightAt(1,-3,2);(window as any).result={changed,h0,h1,h2,backend:r.backend.constructor.name};
})().catch(e=>{console.error(e);(window as any).failure=String(e)});
