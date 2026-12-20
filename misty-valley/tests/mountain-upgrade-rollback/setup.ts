import {SUN_DIRECTION,SCENE_SOLAR} from './solar';
import * as THREE from 'three/webgpu';
import { fog,color,densityFogFactor,exponentialHeightFogFactor,float,uniform } from 'three/tsl';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { progress } from '../ui/hud';
export const mobile=navigator.maxTouchPoints>0||innerWidth<700;
export const quality={high:!mobile,manual:false};
export type Assets=Record<string,THREE.Texture>;
export async function setup(){
 const renderer=new THREE.WebGPURenderer({antialias:true,alpha:false,powerPreference:mobile?'low-power':'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:2));renderer.setSize(innerWidth,innerHeight);
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 document.querySelector('#app')!.prepend(renderer.domElement);await renderer.init();
 const backend=(renderer.backend as unknown as {isWebGPUBackend?:boolean}).isWebGPUBackend?'WEBGPU':'WEBGL2 FALLBACK';
 document.querySelector('#engine-tag')!.textContent=backend+' · REAL-TIME WILDERNESS';
 const scene=new THREE.Scene();scene.background=new THREE.Color('#b8c7cb');const fogDensity=uniform(.0039),fogTint=uniform(new THREE.Color('#adbebc')),heightDensity=uniform(.0014);scene.userData.journeyFog={fogDensity,fogTint,heightDensity};scene.fogNode=fog(fogTint,densityFogFactor(fogDensity).max(exponentialHeightFogFactor(heightDensity,float(3.6)) as unknown as ReturnType<typeof float>));
 const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.12,650);camera.position.set(0,1.6,0);camera.lookAt(0,1,-60);
 const manager=new THREE.LoadingManager();manager.onProgress=(_url,loaded,total)=>progress(loaded/total*95);
 const loader=new THREE.TextureLoader(manager);const assets:Assets={};
 await Promise.all(['rock','ground','bark'].flatMap(type=>['color','normal','rough'].map(async channel=>{const t=await loader.loadAsync(`/assets/${type}-${channel}.webp`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(channel==='color')t.colorSpace=THREE.SRGBColorSpace;assets[`${type}-${channel}`]=t})));
 for(const channel of ['color','normal','rough']){const t=await loader.loadAsync(`/assets/riverbed/${channel}.webp`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(channel==='color')t.colorSpace=THREE.SRGBColorSpace;assets['riverbed-'+channel]=t}
 assets['water-normal']=await loader.loadAsync('/assets/water-normal.png');assets['water-normal'].wrapS=assets['water-normal'].wrapT=THREE.RepeatWrapping;assets['water-normal'].anisotropy=8;
 await Promise.all(['color','normal','rough'].map(async channel=>{const t=await loader.loadAsync(`/assets/boat/${channel}.webp`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(channel==='color')t.colorSpace=THREE.SRGBColorSpace;assets['boat-'+channel]=t}));
 const scans=await new GLTFLoader(manager).loadAsync('/assets/scans/rocks.gltf');

 assets['cedar-frond']=await loader.loadAsync('/assets/cedar-frond.webp');assets['cedar-frond'].colorSpace=THREE.SRGBColorSpace;assets['cedar-frond'].anisotropy=4;
 assets['birch-canopy']=await loader.loadAsync('/assets/birch-canopy.webp');assets['birch-canopy'].colorSpace=THREE.SRGBColorSpace;assets['birch-canopy'].anisotropy=4;
 assets.trees=await loader.loadAsync('/assets/trees.webp');assets.trees.colorSpace=THREE.SRGBColorSpace;assets.trees.anisotropy=4;
 const fern=await new GLTFLoader(manager).loadAsync('/assets/fern/fern.gltf');
 const hdr=await new HDRLoader(manager).loadAsync('/assets/forest.hdr');hdr.mapping=THREE.EquirectangularReflectionMapping;
 const pmrem=new THREE.PMREMGenerator(renderer);await pmrem.compileEquirectangularShader();const env=pmrem.fromEquirectangular(hdr);scene.environment=env.texture;scene.environmentIntensity=.85;hdr.dispose();pmrem.dispose();
 const ambient=new THREE.HemisphereLight('#c6dce8','#27372c',.85);scene.add(ambient);
 const sun=new THREE.DirectionalLight('#ffdfaf',3.8);sun.position.copy(SUN_DIRECTION).multiplyScalar(260);sun.userData.solar=SCENE_SOLAR;sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);sun.shadow.camera.left=-34;sun.shadow.camera.right=34;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;sun.shadow.camera.near=1;sun.shadow.camera.far=600;sun.shadow.normalBias=.035;sun.shadow.bias=-.00008;sun.shadow.radius=2.5;scene.add(sun,sun.target);
 return {renderer,scene,camera,assets,sun,backend,fern,scans};
}
export function pbr(a:Assets,name:string,color=0xffffff){return new THREE.MeshStandardNodeMaterial({map:a[name+'-color'],normalMap:a[name+'-normal'],roughnessMap:a[name+'-rough'],color,roughness:.95,normalScale:new THREE.Vector2(.65,.65)})}
