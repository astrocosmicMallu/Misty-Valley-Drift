import * as T from 'three/webgpu';
import {pass,vec4} from 'three/tsl';
import {RiverWater} from '../../src/world/water';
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
 const marker=new T.Mesh(new T.BoxGeometry(2,4,2),new T.MeshBasicMaterial({color:'#ff0000'}));marker.position.set(2,2,-14);scene.add(marker);const records=[];
 async function pixels(){r.setRenderTarget(target);pipeline.render();const a=await r.readRenderTargetPixelsAsync(target,0,0,384,256);r.setRenderTarget(null);return a}
 for(const [shift,roll,pitch] of [[0,0,0],[1.5,.16,.3],[-1,-.12,-.4]]){camera.position.set(shift,2.7,7-shift);camera.lookAt(shift,-.4+pitch,-14-shift);camera.rotateZ(roll);camera.updateMatrixWorld();water.update(shift,shift,2);scene.updateMatrixWorld(true);marker.visible=false;const a=await pixels();marker.visible=true;const b=await pixels();const q=new T.Vector3(2,-2,-14).project(camera);const px=(q.x*.5+.5)*384,py=(gpu?1-(q.y*.5+.5):(q.y*.5+.5))*256;let changed=0,peak=0;for(let y=Math.max(0,Math.floor(py-32));y<Math.min(256,Math.ceil(py+32));y++)for(let x=Math.max(0,Math.floor(px-32));x<Math.min(384,Math.ceil(px+32));x++){const k=(y*384+x)*4,d=b[k]-a[k];if(d>3){changed++;peak=Math.max(peak,d)}}records.push({shift,roll,pitch,changed,peak,px,py})}
 (window as any).result={records,backend:r.backend.constructor.name};
})().catch(e=>{console.error(e);(window as any).failure=String(e)});
