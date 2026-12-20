import {stableShadowFilter} from './stableShadowFilter.js';
import {readGraphicsChoice,readResolutionChoice,renderPixelRatio,autoStartTier} from './graphics';
import {SUN_DIRECTION,SCENE_SOLAR} from './solar';
import * as THREE from 'three/webgpu';
import { fog,color,densityFogFactor,exponentialHeightFogFactor,float,uniform } from 'three/tsl';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { progress,loadingStage } from '../ui/hud';
export const mobile=navigator.maxTouchPoints>0||innerWidth<700;
const savedGraphics=readGraphicsChoice();
export const quality={high:savedGraphics==='high'||savedGraphics==='very-high',manual:savedGraphics!=='auto'};
export type Assets=Record<string,THREE.Texture>;
export async function setup(){
 const renderer=new THREE.WebGPURenderer({antialias:true,alpha:false,powerPreference:mobile?'low-power':'high-performance'});
 renderer.setPixelRatio(renderPixelRatio(savedGraphics==='auto'?autoStartTier(mobile):savedGraphics,mobile,devicePixelRatio,readResolutionChoice()));renderer.setSize(innerWidth,innerHeight);
 renderer.toneMapping=THREE.AgXToneMapping;renderer.toneMappingExposure=1.0;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 document.querySelector('#app')!.prepend(renderer.domElement);await renderer.init();
 const backend=(renderer.backend as unknown as {isWebGPUBackend?:boolean}).isWebGPUBackend?'WEBGPU':'WEBGL2 FALLBACK';
 document.querySelector('#engine-tag')!.textContent=backend+' · REAL-TIME WILDERNESS';
 const scene=new THREE.Scene();scene.background=new THREE.Color('#b8c7cb');const fogDensity=uniform(.0039),fogTint=uniform(new THREE.Color('#adbebc')),heightDensity=uniform(.0014);scene.userData.journeyFog={fogDensity,fogTint,heightDensity};scene.fogNode=fog(fogTint,densityFogFactor(fogDensity).max(exponentialHeightFogFactor(heightDensity,float(3.6)) as unknown as ReturnType<typeof float>));
 const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.12,10000);camera.position.set(0,1.6,0);camera.lookAt(0,1,-60);
 loadingStage('Gathering the forest, river and sky…');const manager=new THREE.LoadingManager(),mountainPath='/assets/mountain/gray-rocks-color.webp';let assetFailed=false;manager.onStart=(_url,loaded,total)=>progress(loaded,total);manager.onError=url=>{if(url===mountainPath)return;assetFailed=true;loadingStage('A scene file could not be loaded…')};manager.onProgress=(_url,loaded,total)=>{if(!assetFailed)progress(loaded,total)};
 const loader=new THREE.TextureLoader(manager);const assets:Assets={};
 // Fetch/decode independent scene assets concurrently instead of serial groups.
 const configure=(t:THREE.Texture,color:boolean,repeat:boolean,anisotropy:number)=>{if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=anisotropy;if(color)t.colorSpace=THREE.SRGBColorSpace;return t};
 const textureJobs:Promise<void>[]=[];
 const add=(key:string,path:string,color=false,repeat=false,anisotropy=4)=>{textureJobs.push(loader.loadAsync(path).then(t=>{assets[key]=configure(t,color,repeat,anisotropy)}))};
 for(const type of ['rock','ground','bark'])for(const channel of ['color','normal','rough'])add(`${type}-${channel}`,`/assets/${type}-${channel}.webp`,channel==='color',true);
 for(const channel of ['color','normal','rough']){add(`riverbed-${channel}`,`/assets/riverbed/${channel}.webp`,channel==='color',true,8);add(`boat-${channel}`,`/assets/boat/${channel}.webp`,channel==='color',true,8)}
 add('water-normal','/assets/water-normal.png',false,true,8);
 for(const name of ['moon-lroc.jpg','milkyway-nasa.webp','stars-catalog.webp'])add(name,`/assets/sky/${name}`,true,true);
 for(const [name,path] of [['cedar-frond','cedar-frond.webp'],['birch-canopy','birch-canopy.webp'],['trees','trees.webp']])add(name,`/assets/${path}`,true);
 // A missing optional visual detail must not prevent the game from starting.
 // It remains in measured loading progress; failure does not mark core assets failed.
 const mountainImage=loader.loadAsync(mountainPath).then(t=>{assets['mountain-color']=configure(t,true,true,4)}).catch(error=>console.warn('Mountain texture unavailable; using bundled rock:',error));
 const gltf=new GLTFLoader(manager),hdrLoader=new HDRLoader(manager);
 const [,scans,fern,hdr]=await Promise.all([Promise.all([...textureJobs,mountainImage]),gltf.loadAsync('/assets/scans/rocks.gltf'),gltf.loadAsync('/assets/fern/fern.gltf'),hdrLoader.loadAsync('/assets/forest.hdr')]);
 loadingStage('Preparing the environmental light and paddler…');hdr.mapping=THREE.EquirectangularReflectionMapping;const pmrem=new THREE.PMREMGenerator(renderer);await pmrem.compileEquirectangularShader();const env=pmrem.fromEquirectangular(hdr);scene.environment=env.texture;scene.environmentIntensity=.85;hdr.dispose();pmrem.dispose();
 const ambient=new THREE.HemisphereLight('#c6dce8','#27372c',.85);scene.add(ambient);
 const sun=new THREE.DirectionalLight('#ffdfaf',3.8);sun.position.copy(SUN_DIRECTION).multiplyScalar(260);sun.userData.solar=SCENE_SOLAR;sun.castShadow=true;Object.assign(sun.shadow,{filterNode:stableShadowFilter});sun.shadow.mapSize.setScalar(mobile?1024:2048);sun.shadow.camera.left=-34;sun.shadow.camera.right=34;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;sun.shadow.camera.near=1;sun.shadow.camera.far=600;sun.shadow.normalBias=.035;sun.shadow.bias=-.00008;sun.shadow.radius=2.5;scene.add(sun,sun.target);
 return {renderer,scene,camera,assets,sun,backend,fern,scans};
}
export function pbr(a:Assets,name:string,color=0xffffff){return new THREE.MeshStandardNodeMaterial({map:a[name+'-color'],normalMap:a[name+'-normal'],roughnessMap:a[name+'-rough'],color,roughness:.95,normalScale:new THREE.Vector2(.65,.65)})}
