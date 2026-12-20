import * as T from 'three/webgpu';
import {pass,vec4,vec3} from 'three/tsl';
import {bilateralBlur} from 'three/addons/tsl/display/BilateralBlurNode.js';
import {godrays} from '../../src/engine/riverGodrays.js';
import {graphicsProfile,type GraphicsTier} from '../../src/engine/graphics';
const gpu=location.search.includes('gpu');
const r=new T.WebGPURenderer({forceWebGL:!gpu,antialias:false,preserveDrawingBuffer:true});r.setSize(256,256);r.shadowMap.enabled=true;await r.init();document.body.append(r.domElement);
const scene=new T.Scene();scene.background=new T.Color('#24302a');const camera=new T.PerspectiveCamera(65,1,.1,150);camera.position.set(0,3,14);camera.lookAt(0,2,-10);
const sun=new T.DirectionalLight('#fff4dd',3);sun.position.set(-12,20,8);sun.castShadow=true;sun.shadow.mapSize.set(256,256);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:100});scene.add(sun,sun.target);scene.add(new T.HemisphereLight('white','#334433',1));
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardNodeMaterial({color:'#48734b'}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const blockers:T.Mesh[]=[];for(let i=-2;i<=2;i++){const box=new T.Mesh(new T.BoxGeometry(1.7,7,2),new T.MeshStandardNodeMaterial({color:'#324c31'}));box.position.set(i*3,3.5,-3);box.castShadow=true;box.receiveShadow=true;scene.add(box);blockers.push(box)}
r.render(scene,camera);
const scenePass=pass(scene,camera,gpu?{samples:0}:{}),base=scenePass.getTextureNode('output');const rays=godrays(scenePass.getTextureNode('depth'),camera,sun);rays.density.value=1;rays.visibility.value=1;rays.sunDirection.value.copy(sun.position).normalize();const blur=bilateralBlur(rays.getTextureNode());const pipeline=new T.RenderPipeline(r);pipeline.outputNode=vec4(base.rgb.add(blur.rgb.mul(vec3(1,.86,.67)).mul(.75)),1);
const output=new T.RenderTarget(256,256);
async function capture(tier:GraphicsTier,visibility:number){const p=graphicsProfile(tier,false);rays.resolutionScale=p.rayScale;rays.raymarchSteps.value=p.raySteps;rays.userVisibility.value=visibility;await new Promise<void>(resolve=>r.setAnimationLoop(()=>{r.setAnimationLoop(null);r.setRenderTarget(output);pipeline.render();r.setRenderTarget(null);resolve()}));if(r.backend.device)await r.backend.device.queue.onSubmittedWorkDone();return Array.from(new Uint8Array((await r.readRenderTargetPixelsAsync(output,0,0,256,256)).buffer))}
async function shadowCompare(){blockers.forEach(b=>b.castShadow=true);await capture('low',1);let target=rays._godraysRenderTarget;const a=Array.from(new Uint8Array((await r.readRenderTargetPixelsAsync(target,0,0,target.width,target.height)).buffer));blockers.forEach(b=>b.castShadow=false);await capture('low',1);target=rays._godraysRenderTarget;const b=Array.from(new Uint8Array((await r.readRenderTargetPixelsAsync(target,0,0,target.width,target.height)).buffer));let pixels=0,total=0;for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i]);if(d>0)pixels++;total+=d}return {pixels,total}}
(window as any).shaftTest={capture,shadowCompare,rays,backend:r.backend.constructor.name};
