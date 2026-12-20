import * as T from 'three/webgpu';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import type {JourneyLighting} from '../engine/journeyLighting';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {forestBend} from './forestWind';
import {positionLocal} from 'three/tsl';
import {center,halfWidth,groundY,rand,type Landscape} from './landscape';
import type {Assets} from '../engine/setup';
import type {GraphicsTier} from '../engine/graphics';

type PackId='25mb'|'100mb'|'300mb'|'200mb'|'400mb'|'600mb'|'800mb';
type AssetFile={name:string;bytes:number;sha256:string;path?:string;key?:string;width?:number;height?:number};
type Manifest={version:number;id:PackId;resolution:number;totalBytes:number;textureGpuEstimate:number;files:AssetFile[]};
const defs:Record<PackId,{label:string;limit:number;resolution:number;memory:number}>={
 '25mb':{label:'25 MB',limit:25_000_000,resolution:1024,memory:44_739_243},
 '100mb':{label:'100 MB',limit:100_000_000,resolution:1536,memory:100_663_296},
 '300mb':{label:'300 MB',limit:300_000_000,resolution:2048,memory:178_956_971},
 '200mb':{label:'200 MB',limit:200_000_000,resolution:1024,memory:44_739_243},
 '400mb':{label:'400 MB',limit:400_000_000,resolution:2048,memory:111_848_100},
 '600mb':{label:'600 MB',limit:600_000_000,resolution:2048,memory:145_402_000},
 '800mb':{label:'800 MB',limit:800_000_000,resolution:2048,memory:145_402_000}
};
const keys=['ground-color','ground-normal','bark-color','bark-normal','rock-color','rock-normal','riverbed-color','riverbed-normal'];
const cacheName=(id:PackId)=>`misty-realism-${id}-v1`;
// The verified 2K HDR is fetched only when the player opts in to 800 MB.
// Keep its original local cache key so existing offline caches still work.
const externalHdrPath='/optional/nature-common/misty-pines-2k.hdr';
const externalHdrURL='https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/misty_pines_2k.hdr';
const externalHdrBytes=7050893,externalHdrSha='3fcc1574bd6b07bddc2c946a7025d47d48aa4ec84e8454b1ffb22c0c996ec5b3';
const url=(id:PackId,name:string)=>`/optional/realism-${id}-v1/${name}`;
/** Explicit downloads only. Existing Texture identities stay stable, so the
 * live TSL materials, water/caustics and renderer bindings keep their nodes. */
export class RealismPack{
 active:PackId|null=null;busy=false;private request=0;private abort:AbortController|null=null;
 private originals=new Map<string,any>();private images:ImageBitmap[]=[];private group=new T.Group();private models=new Map<string,T.InstancedMesh>();private ownedTextures=new Set<T.Texture>();private stamp='';
 private hdrTarget:T.RenderTarget|null=null;private previousEnvironment:T.Texture|null=null;
 private baseline=0;private baselineSamples=0;private warmup=0;private duration=0;private samples=0;private slowWindows=0;
 private status:HTMLOutputElement;private buttons:HTMLButtonElement[];private disable:HTMLButtonElement;
 constructor(private scene:T.Scene,private renderer:T.WebGPURenderer,private assets:Assets,private land:Landscape,private lighting?:Pick<JourneyLighting,'setEnvironment'>){
  this.group.name='Optional photoreal nature details';const card=document.createElement('article');card.className='field-card realism-packs';
  card.innerHTML=`<h3>Whole-scene realism packs · optional</h3><p>The original three separately downloadable packs add photographic ground, bark, rock and riverbed maps plus lightweight moss and fern models. They retain your tree cards, sky, water, waves and caustics. Only one realism pack can be active at a time.</p><p>Download limits are maximums, not padded file sizes. Estimated texture memory excludes existing assets and model textures. Devices reporting under 4 GB are blocked from these packs; under 8 GB can use only the smallest. Reported memory is approximate.</p><button class="panel-button" data-pack="25mb">25 MB limit · 1K · download 4.52 MB</button><button class="panel-button" data-pack="100mb">100 MB limit · 1.5K · download 9.29 MB</button><button class="panel-button" data-pack="300mb">300 MB limit · 2K · download 15.95 MB</button><h3>Nature archive packs · optional</h3><p>Four alternatives use the supplied CC0 archive: forest-floor and riverbed textures, a simplified boulder and a misty-pines HDRI for environmental lighting. The procedural sky and river remain unchanged. Only one realism or nature pack can be active at once. <a href="/optional/NATURE_CREDITS.md" target="_blank" rel="noopener">Nature pack source credits</a>.</p><button class="panel-button" data-pack="200mb">200 MB limit · 1K · 7.16 MB</button><button class="panel-button" data-pack="400mb">400 MB limit · mixed 1K/2K · 12.43 MB</button><button class="panel-button" data-pack="600mb">600 MB limit · 2K forest · 16.09 MB</button><button class="panel-button" data-pack="800mb">800 MB limit · 2K forest + HDRI · 21.34 MB</button><small>The 800 MB option downloads its 2K HDRI from Poly Haven (7.05 MB) when not already cached; it requires an internet connection for the first download.</small><p>Approximate texture memory: 43 / 107 / 139 / 139 MiB respectively, plus the HDRI, model textures and existing resources. 400–800 MB options require a device reporting at least 8 GB; 200 MB requires at least 4 GB. Limits cannot prevent all GPU failures.</p><button class="panel-button" data-action="disable" disabled>Restore bundled scene</button><button class="panel-button" data-action="remove">Remove all realism downloads</button><output class="resource-status" aria-live="polite">Bundled scene active. No realism pack downloaded.</output><small>Approximate texture memory while active: 43 / 96 / 171 MiB, plus model textures and existing resources. Installation and performance can vary; the guard restores the bundled scene after sustained slow frames. It cannot guarantee FPS or prevent every GPU memory failure. Installation is temporary until you load it again. <a href="/optional/REALISM_CREDITS.md" target="_blank" rel="noopener">Source credits</a>.</small>`;
  document.querySelector('#sky-section-resources')!.append(card);this.status=card.querySelector('output')!;this.buttons=[...card.querySelectorAll<HTMLButtonElement>('[data-pack]')];this.disable=card.querySelector<HTMLButtonElement>('[data-action=disable]')!;
  window.addEventListener('remote-nature-activate',()=>{++this.request;this.abort?.abort();this.abort=null;this.restore(false);this.controls(false);this.message('A nature material library was selected; prior downloads remain cached.')} );
  window.addEventListener('nature-hdr-override',()=>{if(this.hdrTarget){this.releaseEnvironment();this.message('Custom lighting selected; nature textures and models remain active.')}});
  this.buttons.forEach(b=>b.onclick=()=>void this.install(b.dataset.pack as PackId));this.disable.onclick=()=>this.restore();card.querySelector<HTMLButtonElement>('[data-action=remove]')!.onclick=()=>void this.remove();
 }
 private message(s:string){this.status.value=s}
 private controls(busy:boolean){this.busy=busy;this.buttons.forEach(b=>b.disabled=busy);this.disable.disabled=busy||!this.active}
 private validate(m:Manifest,id:PackId){const d=defs[id],nature=m.version===2;if((!nature&&m.version!==1)||m.id!==id||(!nature&&m.resolution!==d.resolution)||m.totalBytes>d.limit||m.files.length!==(nature?12:10)||m.files.reduce((a,f)=>a+f.bytes,0)!==m.totalBytes)throw Error('Unsupported or oversized manifest');
  const found=new Set<string>();for(const f of m.files){if(!/^[a-z0-9-]+\.(webp|glb|hdr)$/.test(f.name)||f.bytes<1||f.bytes>d.limit||!/^[a-f0-9]{64}$/.test(f.sha256)||found.has(f.name))throw Error('Invalid asset entry');found.add(f.name);if(nature&&!/^\/optional\/(nature-common|realism-(25mb|100mb|300mb)-v1)\/[a-z0-9-]+\.(webp|glb|hdr)$/.test(f.path||''))throw Error('Invalid source path');if(!nature&&f.path)throw Error('Invalid source path');if(f.key&&(!keys.includes(f.key)||f.name!==f.key+'.webp'||!f.width||!f.height||f.width>2048||f.height>2048||(!nature&&(f.width!==d.resolution||f.height!==d.resolution))))throw Error('Invalid texture entry')}
  for(const k of keys)if(!m.files.some(f=>f.key===k))throw Error('Missing texture '+k);for(const k of ['moss.glb','fern.glb',...(nature?['boulder.glb','lighting.hdr']:[])])if(!found.has(k))throw Error('Missing asset '+k);
 }
 private async loadManifest(id:PackId,cache:Cache|null,signal:AbortSignal){
  const resource=url(id,'manifest.json'),stored=await cache?.match(resource);if(stored){try{const m=await stored.json() as Manifest;this.validate(m,id);return m}catch{await cache?.delete(resource);this.message('Repairing a damaged cached pack manifest…')}}
  let response:Response;try{response=await fetch(resource,{signal,cache:'no-store'})}catch(e){if(signal.aborted)throw e;throw Error('Could not download pack manifest; check your connection and retry')}
  if(!response.ok)throw Error(`Manifest download failed (${response.status})`);let m:Manifest;try{m=await response.json() as Manifest;this.validate(m,id)}catch{throw Error('Pack manifest is invalid; retry the download')}if(cache)try{await cache.put(resource,new Response(JSON.stringify(m),{headers:{'Content-Type':'application/json'}}))}catch{}return m;
 }
 private async checkedFile(id:PackId,f:AssetFile,cache:Cache|null,signal:AbortSignal){
  const resource=f.path||url(id,f.name),isExternal=id==='800mb'&&resource===externalHdrPath&&f.name==='lighting.hdr';if(isExternal&&(f.bytes!==externalHdrBytes||f.sha256!==externalHdrSha))throw Error('Untrusted 2K HDRI manifest');const check=async(data:ArrayBuffer)=>{if(data.byteLength!==f.bytes)return false;if(!globalThis.crypto?.subtle)return true;const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');return hash===f.sha256};
  const stored=await cache?.match(resource);if(stored){const data=await stored.arrayBuffer();if(await check(data))return data;await cache?.delete(resource);this.message('Repairing damaged cached asset: '+f.name)}
  // These two pack copies are byte-identical to the 25 MB models. Keep the
  // original per-pack cache key for existing installations, but fetch the
  // shared file when a validated cached copy is unavailable.
  const shared=(id==='100mb'||id==='300mb')&&!f.path&&(f.name==='moss.glb'||f.name==='fern.glb')?url('25mb',f.name):resource;
  if(isExternal&&!globalThis.crypto?.subtle)throw Error('Secure browser context required to verify the external HDRI');
  let response:Response;try{response=await fetch(isExternal?externalHdrURL:shared,{signal,cache:'no-store',...(isExternal?{credentials:'omit' as RequestCredentials,referrerPolicy:'no-referrer' as ReferrerPolicy}:{})})}catch(e){if(signal.aborted)throw e;throw Error('Could not download '+f.name+'; check your connection and retry')}
  if(!response.ok)throw Error(`Download failed: ${f.name} (${response.status})`);
  // Bound the external response to the exact manifest size before allocating or
  // parsing it. The hash below validates the complete received bytes.
  let data:ArrayBuffer;if(isExternal&&response.body){const length=Number(response.headers.get('content-length'));if(length>f.bytes)throw Error('Downloaded HDRI is larger than expected');const reader=response.body.getReader(),out=new Uint8Array(f.bytes);let offset=0;try{while(true){const part=await reader.read();if(part.done)break;if(offset+part.value.length>out.length){await reader.cancel();throw Error('Downloaded HDRI is larger than expected')}out.set(part.value,offset);offset+=part.value.length}}finally{reader.releaseLock()}if(offset!==out.length)throw Error('Downloaded HDRI has unexpected length');data=out.buffer}else data=await response.arrayBuffer();
  if(!await check(data))throw Error('Downloaded asset failed verification: '+f.name+'; retry the download');if(cache)try{await cache.put(resource,new Response(data,{headers:{'Content-Type':f.name.endsWith('.webp')?'image/webp':'application/octet-stream'}}))}catch{}return data;
 }
 async install(id:PackId){if(this.busy||!defs[id])return;if(this.active===id){this.message('This pack is already active.');return}const token=++this.request,controller=this.abort=new AbortController();this.controls(true);let cache:Cache|null=null;let images:ImageBitmap[]=[];const staged=new Map<string,ImageBitmap>();const group=new T.Group(),models=new Map<string,T.InstancedMesh>(),owned=new Set<T.Texture>();let committed=false;let mutationStarted=false;let stagedEnvironment:T.RenderTarget|null=null;
 try{
  if('caches' in window)try{cache=await caches.open(cacheName(id))}catch{}
  this.message('Checking pack and device limits…');const manifest=await this.loadManifest(id,cache,controller.signal);
  const backend=this.renderer.backend as any,gl=backend.gl;const max=backend.device?.limits?.maxTextureDimension2D??(gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):undefined);if(max&&defs[id].resolution>max)throw Error('Texture resolution exceeds GPU limit');
  const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory;if(memory&&((memory<4)||(memory<8&&id!=='25mb'&&id!=='200mb')))throw Error(memory<4?'This device reports less than 4 GB of memory; use bundled scenery':'This device reports less than 8 GB of memory; choose a 1K pack');
  // Release the old pack before decoding a different one to limit peak memory.
  window.dispatchEvent(new Event('realism-pack-activate'));
  if(this.active)this.restore(false);
  let received=0;const modelData=new Map<string,ArrayBuffer>();
  for(const f of manifest.files){if(token!==this.request)throw Error('Cancelled');const data=await this.checkedFile(id,f,cache,controller.signal);
   if(f.key){const image=await createImageBitmap(new Blob([data],{type:'image/webp'}),{colorSpaceConversion:'none'});if(image.width!==f.width||image.height!==f.height){image.close();throw Error('Invalid image dimensions')}images.push(image);staged.set(f.key,image)}else modelData.set(f.name,data);
   received+=data.byteLength;this.message(`Downloading and checking ${Math.round(received/manifest.totalBytes*100)}%…`);
  }
  const loader=new GLTFLoader();for(const kind of manifest.version===2?['moss','fern','boulder']:['moss','fern']){const gltf=await loader.parseAsync(modelData.get(kind+'.glb')!,'');let source:T.Mesh|undefined;gltf.scene.traverse(o=>{if(o instanceof T.Mesh&&!source)source=o});if(!source)throw Error('Missing model '+kind);const old=source.material as T.MeshStandardMaterial;
   const mat=new T.MeshStandardNodeMaterial({map:old.map,normalMap:old.normalMap,roughnessMap:old.roughnessMap,roughness:.9,side:kind==='boulder'?T.FrontSide:T.DoubleSide,alphaTest:kind==='boulder'?0:.4,normalScale:new T.Vector2(.4,.4)});mat.alphaToCoverage=kind!=='boulder';for(const item of Object.values(mat))if(item instanceof T.Texture)owned.add(item);const geo=source.geometry;geo.computeBoundingBox();const h=Math.max(.02,geo.boundingBox!.max.y);if(kind!=='boulder')mat.positionNode=positionLocal.add(forestBend(this.land.windClock,h,kind==='fern'?.035:.004,.002));old.dispose();const mesh=new T.InstancedMesh(geo,mat,kind==='boulder'?4:kind==='fern'?72:96);mesh.castShadow=false;mesh.receiveShadow=true;mesh.name=`Realism ${kind}`;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);models.set(kind,mesh);
  }
  if(manifest.version===2){if(!this.lighting)throw Error('Environmental lighting is unavailable');const hdrData=modelData.get('lighting.hdr')!;const header=new TextDecoder().decode(hdrData.slice(0,8192)),dimensions=header.match(/[-+]Y\s+(\d+)\s+[-+]X\s+(\d+)/);if(!dimensions||Number(dimensions[1])>1024||Number(dimensions[2])>2048)throw Error('Unsupported HDR dimensions');
   this.message('Preparing optional HDR lighting…');const objectURL=URL.createObjectURL(new Blob([hdrData],{type:'application/octet-stream'}));let source:T.Texture|undefined;let generator:T.PMREMGenerator|undefined;try{source=await new HDRLoader().loadAsync(objectURL);source.mapping=T.EquirectangularReflectionMapping;generator=new T.PMREMGenerator(this.renderer);await generator.compileEquirectangularShader();if(token!==this.request)throw Error('Cancelled');stagedEnvironment=generator.fromEquirectangular(source)}finally{generator?.dispose();source?.dispose();URL.revokeObjectURL(objectURL)}
  }
  if(token!==this.request)throw Error('Cancelled');
  // Only commit after every download, hash, decode and model parse succeeded.
  this.restore(false);mutationStarted=true;for(const key of keys){const tex=this.assets[key];this.originals.set(key,tex.image);tex.image=staged.get(key)!;tex.needsUpdate=true}
  if(stagedEnvironment){this.previousEnvironment=this.scene.environment;this.hdrTarget=stagedEnvironment;this.lighting!.setEnvironment(stagedEnvironment.texture);stagedEnvironment=null}
  this.images=images;images=[];this.group=group;this.models=models;this.ownedTextures=owned;this.scene.add(group);this.active=id;this.stamp='';this.warmup=this.duration=this.samples=this.slowWindows=0;committed=true;this.disable.disabled=false;this.message(`${defs[id].label} limit · ${manifest.version===2?'nature':manifest.resolution+'px'} pack active · ${(manifest.totalBytes/1e6).toFixed(2)} MB pack. Bundled water, sky and trees retained.`);
 }catch(e){if(mutationStarted&&!committed)this.restore(false);if(token===this.request){if(cache&&/manifest|JSON/i.test((e as Error).message))try{await cache.delete(url(id,'manifest.json'))}catch{}this.message('Pack not applied: '+(e as Error).message+(this.active?'. Previous pack retained.':'. Bundled scene retained.'))}}
 finally{if(!committed){stagedEnvironment?.dispose();for(const img of images)img.close();this.disposeGroup(group,models,owned)}if(token===this.request){this.abort=null;this.controls(false)}}
 }
 private disposeGroup(group:T.Group,models:Map<string,T.InstancedMesh>,textures:Set<T.Texture>){this.scene.remove(group);for(const mesh of models.values()){mesh.dispose();mesh.geometry.dispose();(mesh.material as T.Material).dispose()}for(const t of textures)t.dispose();models.clear();textures.clear();group.clear()}
 private releaseEnvironment(){if(this.hdrTarget){if(this.scene.environment===this.hdrTarget.texture)this.lighting?.setEnvironment(this.previousEnvironment);this.hdrTarget.dispose();this.hdrTarget=null;this.previousEnvironment=null}}
 restore(announce=true){this.releaseEnvironment();for(const [key,image] of this.originals){this.assets[key].image=image;this.assets[key].needsUpdate=true}this.originals.clear();for(const image of this.images)image.close();this.images=[];this.disposeGroup(this.group,this.models,this.ownedTextures);this.group=new T.Group();this.models=new Map();this.ownedTextures=new Set();this.active=null;this.disable.disabled=true;this.stamp='';if(announce)this.message('Bundled scene restored; cached realism downloads remain available.')}
 async remove(){++this.request;this.abort?.abort();this.restore(false);for(const id of Object.keys(defs) as PackId[])if('caches' in window)try{await caches.delete(cacheName(id))}catch{}this.controls(false);this.message('Bundled scene restored; cached realism downloads removed.')}
 update(distance:number,x:number,tier:GraphicsTier){if(!this.active)return;const stamp=`${Math.floor(distance/12)}:${tier}`;if(this.stamp===stamp)return;this.stamp=stamp;const detail=tier==='very-low'?.3:tier==='low'?.45:tier==='balanced'?.65:1;const o=new T.Object3D();for(const [kind,mesh] of this.models){const count=kind==='boulder'?Math.max(1,Math.floor(4*detail)):Math.floor((kind==='fern'?54:72)*detail);for(let i=0;i<count;i++){const seed=i+(kind==='fern'?1000:kind==='boulder'?7200:3000),s=Math.floor(distance/12)*12-12+rand(seed)*90,side=i%2?1:-1,off=kind==='boulder'?1.5+rand(seed+1)*3:.8+rand(seed+1)*(kind==='fern'?5:2);const px=center(s)+side*(halfWidth(s)+off),size=kind==='boulder'?.6+rand(seed+3)*.8:kind==='fern'?.8+rand(seed+3)*.6:1.1+rand(seed+3)*.8;o.position.set(px,groundY(px,s)-.015,-s);o.rotation.set(0,rand(seed+7)*Math.PI*2,0);o.scale.setScalar(size);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}mesh.count=count;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}}
 sample(dt:number){if(this.busy||!Number.isFinite(dt)||dt<=0||dt>10)return;dt=Math.min(dt,1);if(!this.active){if(this.baselineSamples<300){this.baseline=this.baseline?this.baseline*.97+dt*.03:dt;this.baselineSamples++}return}this.warmup+=dt;if(this.warmup<8)return;this.duration+=dt;this.samples++;if(this.duration<6||this.samples<12)return;const avg=this.duration/this.samples;this.slowWindows=avg>Math.max(.025,this.baseline*1.25)?this.slowWindows+1:0;this.duration=0;this.samples=0;if(this.slowWindows>=2){this.restore(false);this.message('Performance guard restored bundled scenery after sustained slow frames. Cached download retained.')}}
}
