import {StudioRig} from './studioRig';
import * as T from 'three/webgpu';
import { renderOutput,texture,uv } from 'three/tsl';
import { traceSnapshot,type TraceSnapshot } from './traceSnapshot';
import {clearUltraEnvironment} from './ultraEnvironment';
import type { Assets } from './setup';
import type { Landscape } from '../world/landscape';
import type { Kayak } from '../game/kayak';
import type { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';

export class PathStudio{
 private kernelMode='Compact';private workers=new Set<{cancel:()=>void}>();private safeMobile=false;private tileEdge=256;private qualityBounces=8;private qualitySamples=256;private interactionAt=0;private controlsDirty=false;private interactive=false;private denoiser:any=null;
 rig:StudioRig|null=null;active=false;building=false;tracer:WebGPUPathTracer|null=null;snapshot:TraceSnapshot|null=null;
 width=0;height=0;samples={min:0,max:0,avg:0};error='';private root:HTMLDivElement;private session=0;private raf=0;private started=0;private backend='';private exportBusy=false;private downloadAbort:AbortController|null=null;
 constructor(private renderer:T.WebGPURenderer,private scene:T.Scene,private camera:T.PerspectiveCamera,private land:Landscape,private boat:Kayak,private assets:Assets,private touch:boolean,private pause:()=>void,private resume:()=>void,private preview:()=>void=()=>{},private onExport?:(blob:Blob,name:string,details:{fieldOfView:number;fStop:number;focusMeters:number;samples:number;width:number;height:number;kernel:string})=>Promise<void>){
 addEventListener('unhandledrejection',e=>{if(this.active&&/GPU|mapAsync|Instance dropped/i.test(String(e.reason))){e.preventDefault();cancelAnimationFrame(this.raf);this.fail(new Error('The GPU ran out of memory or rejected the path-tracing kernel. Try Preview size, local 1K assets and the Compact kernel. Reload if the graphics device was lost.'))}});
 const limits=(renderer.backend as any).device?.limits;this.safeMobile=touch||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||!!(limits&&(limits.maxStorageBufferBindingSize<134217728||limits.maxComputeInvocationsPerWorkgroup<256));this.tileEdge=this.safeMobile?128:256;
 this.backend=(renderer.backend as unknown as {isWebGPUBackend?:boolean}).isWebGPUBackend?'WebGPU':'WebGL2';
 this.root=document.createElement('div');this.root.className='pt-studio';this.root.hidden=true;document.body.append(this.root);
 addEventListener('keydown',e=>{if(this.active&&e.key==='Escape'){e.preventDefault();this.close()}});
 addEventListener('resize',()=>{if(this.active&&this.tracer){this.controlsDirty=true;this.interactionAt=performance.now()}});
 }
 private el(id:string){return this.root.querySelector<HTMLElement>('#'+id)!}
 private message(s:string){if(this.active)this.el('pt-status').textContent=s}
 open(){if(this.active)return;if(this.building){alert('The previous BVH build is finishing. Please try again shortly.');return}this.active=true;this.error='';this.samples={min:0,max:0,avg:0};this.pause();document.body.classList.add('tracing');this.root.hidden=false;
 this.root.innerHTML=`<header class="pt-header"><div><span class="pt-eyebrow">MISTY VALLEY · LIGHT TRANSPORT STUDIO</span><h2>A moment, traced.</h2></div><button id="pt-close" class="pt-button">Return to river &nbsp; ×</button></header><section class="pt-setup"><span class="pt-chip">GENUINE PROGRESSIVE PATH TRACING</span><h1>Let the light<br>find its way.</h1><p>Freeze this view. Trace indirect light, soft shadows, canopy reflections and refraction through a closed water volume.</p><label>OUTPUT WIDTH<select id="pt-resolution"><option value="640">Preview · 640 px</option><option value="1280" ${!this.touch?'selected':''}>HD · 1280 px</option><option value="1920">Full HD · 1920 px</option><option value="3840">4K · 3840 px · demanding</option></select></label><div class="pt-pair"><label>SAMPLES PER PIXEL<select id="pt-samples"><option value="64">64 · draft</option><option value="256" selected>256 · refine</option><option value="1024">1024 · final</option><option value="4096">4096 · long render</option></select></label><label>LIGHT BOUNCES<select id="pt-bounces"><option value="4">4 · faster</option><option value="8" selected>8 · quality</option><option value="12">12 · extended</option></select></label></div><label>SURFACE ASSETS<select id="pt-assets"><option value="standard" ${this.touch?'selected':''}>Local 1K · no extra texture download</option><option value="ultra" ${!this.touch?'selected':''}>2K PBR + HDR · ~21 MB total; 7.3 MB from Poly Haven</option></select></label><button type="button" class="pt-button pt-remove-hdr" id="pt-hdr-remove">Remove cached 2K environment</button><label>MATERIAL KERNEL<select id="pt-kernel"><option value="compact">Compact · GGX + dielectric water</option><option value="reference">Reference · layered glTF PBR · more memory</option></select></label><small class="pt-fine">Reference uses more GPU memory and may not work on low-memory devices.</small><button class="pt-primary" id="pt-begin">Build scene & begin tracing &nbsp; ↗</button><p class="pt-fine">${this.backend==='WebGPU'?'Requires accumulation time: seconds to many minutes, depending on resolution and GPU. The world pauses. Trees retain their existing alpha-impostor geometry; tracing does not turn them into scanned trees.':'This browser is using WebGL2. Genuine compute path tracing requires WebGPU. Open this experience in a WebGPU-capable browser with hardware acceleration enabled.'}</p></section><footer class="pt-footer"><div class="pt-meter"><span class="pt-eyebrow" id="pt-stage">READY TO FREEZE THE WORLD</span><div id="pt-status">Choose your render settings. 2K surface maps use about 13.5 MB from this game; the 7.3 MB environment downloads from Poly Haven and may be cached for offline reuse. Normal gameplay remains real-time rasterized.</div><div class="pt-progress"><i id="pt-fill"></i></div></div><div class="pt-actions"><div class="pt-ring" id="pt-ring" role="progressbar" aria-label="Path-trace sample progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="pt-count">— spp</span></div><small id="pt-mode">Compact kernel</small><button class="pt-button" id="pt-pause" disabled>Pause</button><button class="pt-button" id="pt-export" disabled>Export PNG</button></div></footer>`;
 this.rig=new StudioRig(this.root,this.camera,this.scene,this.renderer.domElement,this.preview,()=>{this.controlsDirty=true;this.interactionAt=performance.now()});
 this.el('pt-hdr-remove').onclick=async()=>{try{const removed=await clearUltraEnvironment();this.message(removed?'Cached 2K environment removed. Future use needs a download.':'No cached 2K environment found.')}catch{this.message('Browser storage is unavailable; no cache was removed.')}};this.el('pt-close').onclick=()=>this.close();this.el('pt-begin').onclick=()=>void this.begin();this.el('pt-pause').onclick=()=>{if(this.tracer){this.tracer.pause=!this.tracer.pause;this.el('pt-pause').textContent=this.tracer.pause?'Resume':'Pause'}};this.el('pt-export').onclick=()=>void this.save();
 const denoise=document.createElement('label');denoise.innerHTML='<input id="pt-denoise" type="checkbox" checked> Denoise · edge-aware wavelets';this.root.querySelector('.pt-actions')!.prepend(denoise);denoise.onchange=()=>{if(this.denoiser){this.denoiser.enabled=(this.el('pt-denoise') as HTMLInputElement).checked;this.denoiser.reset()}};
 if(this.safeMobile){for(const id of ['pt-resolution','pt-samples']){const select=this.el(id) as HTMLSelectElement;for(const option of select.options)if(Number(option.value)>(id==='pt-resolution'?1280:128))option.disabled=true;}const sel=this.el('pt-samples') as HTMLSelectElement;sel.add(new Option('128 · mobile quality','128'));sel.value='128';(this.el('pt-assets') as HTMLSelectElement).value='standard';}
 if(this.backend!=='WebGPU')(this.el('pt-begin') as HTMLButtonElement).disabled=true;
 }
 async begin(override?:{width?:number;samples?:number;bounces?:number;ultra?:boolean;frameBudget?:number;compact?:boolean}){
 if(!this.active||this.building||this.backend!=='WebGPU')return;
 const token=++this.session;const controller=this.downloadAbort=new AbortController();this.building=true;this.root.classList.add('pt-building');(this.el('pt-begin') as HTMLButtonElement).disabled=true;
 const value=(id:string)=>Number((this.el(id) as HTMLSelectElement).value);
 this.width=Math.max(16,Math.min(this.safeMobile?1280:3840,override?.width??value('pt-resolution')));this.height=Math.max(16,Math.round(this.width/(innerWidth/innerHeight)));if(this.height>(this.safeMobile?1280:3840)){const scale=(this.safeMobile?1280:3840)/this.height;this.width=Math.max(16,Math.round(this.width*scale));this.height=this.safeMobile?1280:3840;}const maxSamples=Math.max(1,Math.min(this.safeMobile?128:4096,override?.samples??value('pt-samples')));const bounces=override?.bounces??value('pt-bounces');const ultra=override?.ultra??(this.el('pt-assets') as HTMLSelectElement).value==='ultra';
 let local:TraceSnapshot|null=null,pt:WebGPUPathTracer|null=null;
 try{
 this.el('pt-stage').textContent='PREPARING PHYSICAL SCENE';this.message('Loading the optional path tracer module');
 const {WebGPUPathTracer,TRANSMISSIVE_BACKGROUND_ENVIRONMENT}=await import('three-gpu-pathtracer/webgpu');
 if(this.rig&&!await this.rig.rayModelReady())throw new Error('Physical camera ray generation is unavailable in this renderer build.');
 const {GenerateMeshBVHWorker}=await import('three-mesh-bvh/worker');
 local=await traceSnapshot(this.scene,this.rig?.physical()??this.camera,this.land,this.boat,this.assets,ultra,s=>{if(controller.signal.aborted)throw new DOMException('Studio closed','AbortError');this.message(s)},controller.signal);
 if(token!==this.session){local.dispose();return}
 this.rig?.lighting(local.scene);this.snapshot=local;pt=new WebGPUPathTracer(this.renderer);this.tracer=pt;
 const {installStudioBackend}=await import('./tracing/studioBackend');const backend=installStudioBackend(pt,this.tileEdge);
 const {AtrousDenoiser}=await import('./tracing/atrousDenoiser');this.denoiser=new AtrousDenoiser(backend,this.tileEdge);this.denoiser.enabled=(this.el('pt-denoise') as HTMLInputElement).checked;(pt as any).setDenoiser(this.denoiser);this.qualityBounces=bounces;this.qualitySamples=maxSamples;
 const useCompact=override?.compact??(this.el('pt-kernel') as HTMLSelectElement).value==='compact';this.kernelMode=useCompact?'Compact':'Reference';this.el('pt-mode').textContent=useCompact?'Compact kernel':'Reference kernel · higher GPU memory';
 if(useCompact){const {compactTraceMaterial}=await import('./compactTraceMaterial');(pt as unknown as {setMaterial:(m:unknown)=>void}).setMaterial(compactTraceMaterial())}
 pt.maxBounces=bounces;pt.maxTransparentBounces=48;pt.maxSamples=maxSamples;pt.frameBudget=override?.frameBudget??(this.tileEdge*this.tileEdge);pt.adaptiveFrameBudget=false;pt.dynamicLowRes=false;pt.adaptiveDynamicRes=false;pt.renderDelay=0;pt.fadeDuration=0;pt.asyncCompile=false;pt.synchronizeRenderSize=false;pt.setSize(this.width,this.height);pt.transmissiveBackground=TRANSMISSIVE_BACKGROUND_ENVIRONMENT;pt.filterGlossyFactor=.25;const clamp=this.rig?.value('pt-clamp')??10;(pt as unknown as {clampIndirect:number;clampDirect:number}).clampIndirect=clamp;(pt as unknown as {clampIndirect:number;clampDirect:number}).clampDirect=clamp*2;
 const {cancellableWorkers}=await import('./tracing/cancellableWorkers');pt.setBVHWorker(cancellableWorkers(GenerateMeshBVHWorker,this.workers) as any);
 pt.addEventListener('progress',e=>{if(!this.active||token!==this.session)return;this.el('pt-stage').textContent=e.stage==='building'?'BUILDING RAY ACCELERATION STRUCTURES':e.stage==='compiling'?'COMPILING WEBGPU COMPUTE KERNELS':'MONTE CARLO LIGHT ACCUMULATION';if(e.stage==='building')this.message(`Building geometry BVHs${e.progress!==null?' · '+Math.round(e.progress*100)+'%':''}`);if(e.stage==='compiling')this.message('Compiling ray traversal and physical material kernels. First use may take a while.');if(e.samples){this.samples=e.samples;this.el('pt-count').textContent=`${e.samples.avg.toFixed(1)} / ${maxSamples} spp`;this.el('pt-fill').style.width=Math.min(100,e.samples.avg/maxSamples*100)+'%';const percent=Math.max(0,Math.min(100,e.samples.avg/maxSamples*100));this.el('pt-ring').style.setProperty('--progress',percent+'%');this.el('pt-ring').setAttribute('aria-valuenow',String(Math.round(percent)));this.message(`${this.width} × ${this.height} · ${bounces} bounces · ${local!.instances.toLocaleString()} instances · ${Math.round((performance.now()-this.started)/1000)} s elapsed`);(this.el('pt-export') as HTMLButtonElement).disabled=e.samples.min<1}});
 pt.addEventListener('complete',()=>{this.el('pt-stage').textContent='RENDER TARGET REACHED';this.message(`${maxSamples} samples per pixel · ${this.width} × ${this.height} · ready to export`)});
 await pt.setSceneAsync(local.scene,local.camera);
 if(token!==this.session){pt.dispose();local.dispose();return}
 const controls=this.root.querySelector<HTMLDetailsElement>('.pt-camera')!;controls.open=false;controls.classList.add('pt-live-controls');this.root.append(controls);this.root.classList.remove('pt-building');this.root.classList.add('pt-rendering');this.started=performance.now();(this.el('pt-pause') as HTMLButtonElement).disabled=false;
 const draw=()=>{if(!this.active||token!==this.session||!this.tracer)return;if(!document.hidden){try{this.updateInteractive();this.tracer.renderSample()}catch(e){this.fail(e);return}}this.raf=requestAnimationFrame(draw)};
 draw();
 }catch(e){pt?.dispose();local?.dispose();this.tracer=null;this.snapshot=null;if(token===this.session)this.fail(e)}finally{if(this.downloadAbort===controller)this.downloadAbort=null;this.building=false}
 }
 private updateInteractive(){
 const pt=this.tracer,rig=this.rig,snap=this.snapshot;if(!pt||!rig||!snap)return;
 if(this.controlsDirty){
  this.controlsDirty=false;this.interactive=true;this.samples={min:0,max:0,avg:0};
  const physical=rig.physical() as any,cam=snap.camera as any;
  const cap=this.safeMobile?1280:3840;this.height=Math.max(16,Math.round(this.width/physical.aspect));if(this.height>cap){this.width=Math.max(16,Math.round(this.width*cap/this.height));this.height=cap;}
  cam.copy(physical);cam.fStop=physical.fStop;cam.focusDistance=physical.focusDistance;cam.apertureBlades=physical.apertureBlades;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  rig.lighting(snap.scene);pt.updateEnvironment();pt.updateLights();pt.updateCamera();
  const clamp=rig.value('pt-clamp');(pt as any).clampIndirect=clamp;(pt as any).clampDirect=2*clamp;
  this.denoiser.reset();pt.maxBounces=2;pt.maxSamples=1;pt.setSize(Math.max(8,Math.round(this.width/2)),Math.max(8,Math.round(this.height/2)));pt.reset();
  this.el('pt-stage').textContent='INTERACTIVE · HALF RESOLUTION · 2 BOUNCES';(this.el('pt-export') as HTMLButtonElement).disabled=true;
 }
 if(this.interactive&&performance.now()-this.interactionAt>=250){
  this.interactive=false;pt.maxBounces=this.qualityBounces;pt.maxSamples=this.qualitySamples;pt.setSize(this.width,this.height);pt.reset();this.el('pt-stage').textContent='TILED QUALITY · ACCUMULATION RESTARTED';
 }
 }
 private fail(e:unknown){if(this.error)return;cancelAnimationFrame(this.raf);if(this.tracer)this.tracer.pause=true;this.error=String(e);this.el('pt-stage').textContent='PATH TRACING COULD NOT START';this.message(this.error+' · Return to the river to continue normal gameplay.');console.error('Path tracing:',e);this.root.classList.remove('pt-building');}
 /** Tone-map the actual accumulated radiance buffer into an offscreen byte target.
  * PNG export is not a screenshot of the rasterized preview or the studio overlay. */
 async png():Promise<Blob>{
 if(this.interactive)throw new Error('Wait for the full-resolution quality render');
 if(!this.tracer?.target)throw new Error('No accumulated path-traced radiance yet');
 if(this.denoiser?.enabled&&!this.denoiser.texture){
  const pt=this.tracer,denoiser=this.denoiser,wasPaused=pt.pause;pt.pause=true;
  try{denoiser.update(pt.target,(pt as any)._pathTracer.auxTarget);const generation=denoiser.generation;while(!denoiser.complete){if(generation!==denoiser.generation)throw new Error('Render settings changed during export');if(!this.active||denoiser!==this.denoiser)throw new Error('Studio closed during export');await new Promise<void>(r=>requestAnimationFrame(()=>r()));}}finally{if(this.tracer===pt)pt.pause=wasPaused;}
 }
 
 const module=await import('three-gpu-pathtracer/webgpu');
 const {RenderToScreenNodeMaterial}=module as unknown as {RenderToScreenNodeMaterial:new()=>T.MeshBasicNodeMaterial & {texture:T.Texture;fromTexture:T.Texture;transition:number;toneMapping:T.ToneMapping;exposure:number}};
 const material=new RenderToScreenNodeMaterial();material.texture=this.denoiser?.texture??this.tracer.target;material.fromTexture=material.texture;material.transition=1;material.toneMapping=this.renderer.toneMapping;material.exposure=this.renderer.toneMappingExposure;material.transparent=false;
 const output=new T.RenderTarget(this.width,this.height,{type:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:false});output.texture.colorSpace=T.SRGBColorSpace;
 try{const quad=new T.QuadMesh(material);const previous=this.renderer.getRenderTarget();try{this.renderer.setRenderTarget(output);quad.render(this.renderer)}finally{this.renderer.setRenderTarget(previous)}
 const pixels=await this.renderer.readRenderTargetPixelsAsync(output,0,0,this.width,this.height);const canvas=document.createElement('canvas');canvas.width=this.width;canvas.height=this.height;const ctx=canvas.getContext('2d')!;const image=ctx.createImageData(this.width,this.height);const bytes=new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength);const stride=this.width*4;for(let y=0;y<this.height;y++)image.data.set(bytes.subarray(y*stride,(y+1)*stride),(this.height-1-y)*stride);ctx.putImageData(image,0,0);
 return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG encoding failed')),'image/png'));}finally{material.dispose();output.dispose()}
 }
 async save(){if(this.exportBusy)return;this.exportBusy=true;try{const blob=await this.png();const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;const name=`misty-valley-path-traced-${this.width}px-${Math.floor(this.samples.avg)}spp.png`;link.download=name;link.click();if(this.onExport&&this.rig){const details={fieldOfView:this.camera.fov,fStop:this.rig.value('pt-aperture'),focusMeters:this.rig.value('pt-focus'),samples:this.samples.avg,width:this.width,height:this.height,kernel:this.kernelMode};void this.onExport(blob,name,details).catch(()=>this.message('PNG downloaded; gallery storage is full or unavailable.'))}setTimeout(()=>URL.revokeObjectURL(url),3000)}catch(e){this.message(String(e))}finally{this.exportBusy=false}}
 close(){if(!this.active)return;this.active=false;this.downloadAbort?.abort();this.downloadAbort=null;for(const worker of this.workers)worker.cancel();this.workers.clear();this.rig?.dispose();this.rig=null;++this.session;cancelAnimationFrame(this.raf);this.root.hidden=true;this.root.classList.remove('pt-building','pt-rendering');document.body.classList.remove('tracing');if(!this.building){this.tracer?.dispose();this.snapshot?.dispose()}this.tracer=null;this.snapshot=null;this.denoiser=null;this.controlsDirty=false;this.interactive=false;this.resume()}
}
