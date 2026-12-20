import * as T from 'three/webgpu';
import {texture} from 'three/tsl';
import {WebGPUPathTracer} from 'three-gpu-pathtracer/webgpu';
import {installStudioBackend} from '../src/engine/tracing/studioBackend';
import {AtrousDenoiser} from '../src/engine/tracing/atrousDenoiser';
import {cancellableWorkers} from '../src/engine/tracing/cancellableWorkers';
import {PathStudio} from '../src/engine/pathStudio';
import {compactTraceMaterial} from '../src/engine/compactTraceMaterial';
(async()=>{
 const r=new T.WebGPURenderer();r.setSize(96,64);document.body.append(r.domElement);await r.init();
 const scene=new T.Scene();scene.background=new T.Color(.3,.4,.6);const mesh=new T.Mesh(new T.SphereGeometry(.7,16,12),new T.MeshStandardMaterial({color:'orange'}));scene.add(mesh,new T.HemisphereLight(0xffffff,0x888888,1));const sun=new T.DirectionalLight(0xffffff,3);sun.position.set(3,5,2);scene.add(sun);
 const cam=new T.PerspectiveCamera(50,1.5,.1,100);cam.position.set(0,0,3);cam.lookAt(0,0,0);
 const pt=new WebGPUPathTracer(r),b=installStudioBackend(pt,32),denoise=new AtrousDenoiser(b,32);(pt as any).setMaterial(compactTraceMaterial());(pt as any).setDenoiser(denoise);
 pt.synchronizeRenderSize=false;pt.setSize(96,64);pt.maxSamples=2;pt.maxBounces=4;pt.frameBudget=1024;pt.adaptiveFrameBudget=false;pt.dynamicLowRes=false;pt.adaptiveDynamicRes=false;pt.asyncCompile=false;pt.fadeDuration=0;pt.renderDelay=0;pt.setScene(scene,cam);
 const dispatches:any[]=[];const dispatch=b.dispatch.bind(b);b.dispatch=(k:any,size:any)=>{dispatches.push([k.tileSize.x,k.tileSize.y]);dispatch(k,size)};
 (window as any).harness={pt,b,denoise,dispatches};
 (window as any).readOutput=async()=>{
 const out=new T.RenderTarget(96,64,{depthBuffer:false}),mat=new T.MeshBasicNodeMaterial();mat.colorNode=texture(denoise.texture!);const q=new T.QuadMesh(mat);r.setRenderTarget(out);q.render(r);r.setRenderTarget(null);const bytes=await r.readRenderTargetPixelsAsync(out,0,0,96,64);const a=new Uint8Array(bytes.buffer);let min=255,max=0;const unique=new Set();for(let i=0;i<a.length;i+=4){min=Math.min(min,a[i],a[i+1],a[i+2]);max=Math.max(max,a[i],a[i+1],a[i+2]);unique.add(a[i]+256*a[i+1]+65536*a[i+2])}
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=64;const ctx=canvas.getContext('2d')!;ctx.putImageData(new ImageData(new Uint8ClampedArray(a),96,64),0,0);const png=canvas.toDataURL();out.dispose();mat.dispose();return {min,max,unique:unique.size,png};
 };
 (window as any).checkInteraction=async()=>{
 const studio:any=new PathStudio(r,scene,cam,{} as any,{} as any,{} as any,true,()=>{},()=>{});studio.open();
 const mobile={widths:Array.from(document.querySelector<HTMLSelectElement>('#pt-resolution')!.options).filter(o=>!o.disabled).map(o=>+o.value),samples:document.querySelector<HTMLSelectElement>('#pt-samples')!.value};
 studio.tracer=pt;studio.snapshot={scene,camera:cam,dispose(){}};studio.denoiser=denoise;studio.width=96;studio.height=64;studio.qualityBounces=4;studio.qualitySamples=2;
 const live=new Set();let terminated=0;class FakeWorker{generate(){return new Promise(()=>{})}dispose(){terminated++}}const Worker=cancellableWorkers(FakeWorker,live),worker=new Worker();const cancelled=worker.generate().then(()=>false,()=>true);worker.cancel();worker.dispose();const cancellation={settled:await cancelled,live:live.size,terminated};
 const pngBytes=(await studio.png()).size;let disposed=0;for(const target of [...denoise.targets,b.outputTarget,b.prevOutputTarget,b.auxTarget])target.addEventListener('dispose',()=>disposed++);
 const input=document.querySelector<HTMLInputElement>('#pt-focus')!;input.value='3';input.dispatchEvent(new Event('input'));studio.updateInteractive();
 const preview={size:(pt as any)._size.toArray(),bounces:pt.maxBounces};
 await new Promise(r=>setTimeout(r,270));studio.updateInteractive();const quality={size:(pt as any)._size.toArray(),bounces:pt.maxBounces};
 const sun=scene.children.find((o:any)=>o.isDirectionalLight) as any;studio.rig.lighting(scene);const first=sun.position.toArray();studio.rig.lighting(scene);const stable=first.every((v:number,i:number)=>Math.abs(v-sun.position.toArray()[i])<1e-8);
 studio.close();return {mobile,preview,quality,lightingIdempotent:stable,closed:!studio.active,pngBytes,disposed,cancellation};
 };
 const draw=()=>{try{pt.renderSample();if(denoise.complete){(window as any).result={denoised:!!denoise.texture,dispatches,depth:[b.auxTarget.width,b.auxTarget.height,b.auxTarget.depth]};return;}requestAnimationFrame(draw)}catch(e){(window as any).failure=String(e);console.error(e)}};draw();
})().catch(e=>{(window as any).failure=String(e);console.error(e)});
