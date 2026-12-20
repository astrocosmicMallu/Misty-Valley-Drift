import {spectrumHeight} from '../world/waveField';
import type {RiverWater} from '../world/water';
import {SUN_DIRECTION} from './solar';
import * as T from 'three/webgpu';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import {loadUltraEnvironment} from './ultraEnvironment';
import type { Assets } from './setup';
import type { Landscape } from '../world/landscape';
import type { Kayak } from '../game/kayak';

export interface TraceSnapshot { scene:T.Scene; camera:T.PerspectiveCamera; geometries:Set<T.BufferGeometry>; materials:Set<T.Material>; textures:Set<T.Texture>; instances:number; dispose():void }

/** Freeze a bounded view of the live world and translate TSL materials to the
 * physical material contract supported by the path tracer. No raster reflection
 * buffers, screen-space AO, fake sun shafts or transparent mist cards are copied. */
export async function traceSnapshot(source:T.Scene,camera:T.PerspectiveCamera,land:Landscape,boat:Kayak,assets:Assets,ultra:boolean,onStatus:(s:string)=>void,signal?:AbortSignal):Promise<TraceSnapshot>{
 const scene=new T.Scene();const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();const clones=new Map<T.BufferGeometry,T.BufferGeometry>();let instances=0;
 const hd:Assets={};
 const environment=ultra?await loadUltraEnvironment(onStatus,signal):await new HDRLoader().loadAsync('/assets/forest.hdr');textures.add(environment);
 if(ultra){onStatus('Loading optional 2K PBR surfaces');const loader=new T.TextureLoader();let n=0;await Promise.all(['ground','riverbed','bark','scan'].flatMap(name=>['color','normal','rough'].map(async channel=>{const t=await loader.loadAsync(`/assets/ultra/${name}-${channel}.webp`);t.wrapS=t.wrapT=T.RepeatWrapping;if(channel==='color')t.colorSpace=T.SRGBColorSpace;hd[name+'-'+channel]=t;textures.add(t);onStatus(`Loading 2K surface maps · ${++n} / 12`)})))}
 onStatus('Loading HDR radiance for importance-sampled lighting');
 environment.mapping=T.EquirectangularReflectionMapping;textures.add(environment);scene.environment=environment;scene.background=(source.background as T.Color)?.isColor?(source.background as T.Color).clone():new T.Color('#b6c7cf');scene.environmentIntensity=source.environmentIntensity;scene.backgroundIntensity=1;
 const geo=(g:T.BufferGeometry)=>{if(!clones.has(g)){const copy=g.clone();geometries.add(copy);clones.set(g,copy)}return clones.get(g)!};
 const own=<M extends T.Material>(m:M)=>{materials.add(m);return m};
 const tiled=(t:T.Texture,repeat:number)=>{const c=t.clone();c.wrapS=c.wrapT=T.RepeatWrapping;c.repeat.setScalar(repeat);c.needsUpdate=true;textures.add(c);return c};
 const tex=(name:string,channel:string)=>hd[name+'-'+channel]||assets[name+'-'+channel];
 const physical=(m:T.Material)=>{const s=m as T.MeshPhysicalMaterial;return own(new T.MeshPhysicalMaterial({color:s.color?.clone()||new T.Color('white'),map:s.map||null,normalMap:s.normalMap||null,normalScale:s.normalScale?.clone()||new T.Vector2(1,1),roughnessMap:s.roughnessMap||null,metalnessMap:s.metalnessMap||null,roughness:s.roughness??1,metalness:s.metalness??0,clearcoat:s.clearcoat??0,clearcoatRoughness:s.clearcoatRoughness??.3,side:s.side,alphaTest:s.alphaTest,opacity:s.opacity,transparent:false}))};
 const soil=own(new T.MeshPhysicalMaterial({map:tiled(tex('ground','color'),1.28),normalMap:tiled(tex('ground','normal'),1.28),roughnessMap:tiled(tex('ground','rough'),1.28),color:0x9bb784,roughness:.93}));
 const bed=own(new T.MeshPhysicalMaterial({map:tiled(tex('riverbed','color'),2.61),normalMap:tiled(tex('riverbed','normal'),2.61),roughnessMap:tiled(tex('riverbed','rough'),2.61),roughness:.6,color:0xd7ded4,normalScale:new T.Vector2(.8,.8)}));
 const terrain=geo(land.terrain.geometry);const indices=terrain.index!;const pos=terrain.attributes.position;const sets=[[] as number[],[] as number[]];for(let i=0;i<indices.count;i+=3){const ia=indices.getX(i),ib=indices.getX(i+1),ic=indices.getX(i+2);const y=(pos.getY(ia)+pos.getY(ib)+pos.getY(ic))/3;sets[y<.08?1:0].push(ia,ib,ic)}
 for(let i=0;i<2;i++){const g=terrain.clone();g.setIndex(sets[i]);g.clearGroups();geometries.add(g);scene.add(new T.Mesh(g,i===0?soil:bed))}
 const rockSource=land.rocks.material as T.MeshPhysicalMaterial;
 const stone=own(new T.MeshPhysicalMaterial({map:hd['scan-color']||rockSource.map,normalMap:hd['scan-normal']||rockSource.normalMap,roughnessMap:hd['scan-rough']||rockSource.roughnessMap,roughness:.75,normalScale:new T.Vector2(1,1),clearcoat:.18,clearcoatRoughness:.2,color:0xc3c9bf}));
 const bark=own(new T.MeshStandardMaterial({map:tex('bark','color'),normalMap:tex('bark','normal'),roughnessMap:tex('bark','rough'),roughness:.95,color:0xb8b4a2}));
 const matrix=new T.Matrix4(),world=new T.Matrix4(),p=new T.Vector3();
 const copyInstances=(src:T.InstancedMesh,material:T.Material,g=geo(src.geometry),predicate=(i:number)=>true)=>{if(!src.visible)return;const selected:T.Matrix4[]=[];const colors:T.Color[]=[];for(let i=0;i<src.count;i++){if(!predicate(i))continue;src.getMatrixAt(i,matrix);world.multiplyMatrices(src.matrixWorld,matrix);p.setFromMatrixPosition(world);const dx=p.x-boat.x,dz=p.z+boat.s;if(dx*dx+dz*dz>210*210||dz>60)continue;selected.push(world.clone());if(src.instanceColor){const c=new T.Color();src.getColorAt(i,c);colors.push(c)}}if(!selected.length)return;const out=new T.InstancedMesh(g,material,selected.length);selected.forEach((m,i)=>{out.setMatrixAt(i,m);if(colors[i])out.setColorAt(i,colors[i])});out.instanceMatrix.needsUpdate=true;out.computeBoundingSphere();scene.add(out);instances+=selected.length};
 source.updateMatrixWorld(true);
 // Original atlas conifers and alpha birch crowns, matching the restored live forest.
 for(let species=0;species<2;species++){const tg=land.trees.geometry.clone();const tuv=tg.attributes.uv;for(let i=0;i<tuv.count;i++)tuv.setX(i,tuv.getX(i)*.5+species*.5);geometries.add(tg);const leaves=own(new T.MeshPhysicalMaterial({map:assets.trees,alphaTest:.4,side:T.DoubleSide,roughness:1,transmission:.025,thickness:.005,ior:1.4}));copyInstances(land.trees,leaves,tg,i=>(i%5===0?1:0)===species)}
 copyInstances(land.birches.crown,physical(land.birches.crown.material as T.Material));copyInstances(land.birches.trunks,physical(land.birches.trunks.material as T.Material));copyInstances(land.trunks,bark);
 const broadLeaves=own(new T.MeshPhysicalMaterial({color:0x708651,side:T.DoubleSide,roughness:.88}));
 copyInstances(land.riparian.willows,broadLeaves);copyInstances(land.riparian.stems,bark);const sedgeLeaves=own(new T.MeshPhysicalMaterial({color:0x697343,side:T.DoubleSide,roughness:.95}));copyInstances(land.riparian.sedges,sedgeLeaves,geo(land.riparian.sedges.geometry),i=>i%2===0);copyInstances(land.riparian.litter,physical(land.riparian.litter.material as T.Material));copyInstances(land.rocks,stone);copyInstances(land.pebbles,physical(land.pebbles.material as T.Material));copyInstances(land.logs,bark);
 const fern=physical(land.ferns.material as T.Material);fern.side=T.DoubleSide;fern.color.set('#406035');copyInstances(land.ferns,fern);
 const grass=physical(land.grass.material as T.Material);grass.color.set('#536d35');grass.normalMap=null;grass.roughnessMap=null;grass.side=T.DoubleSide;copyInstances(land.grass,grass,geo(land.grass.geometry),i=>i%2===0);
 // The optional pack replaces, rather than duplicates, hidden bundled ground cover.
 const riverPack=source.userData.optionalRiverPack as {enabled:boolean;batches:Map<string,T.InstancedMesh>}|undefined;
 if(riverPack?.enabled)for(const mesh of riverPack.batches.values())copyInstances(mesh,physical(mesh.material as T.Material));
 for(const m of land.mountains){
 const mg=geo(m.geometry),vcol=mg.attributes.color,hab=mg.attributes.mountainHabitat;
 // Preserve the authored geology and habitat in the non-TSL Studio snapshot.
 const tint=new T.Color(),forest=new T.Color('#354a35'),snow=new T.Color('#cdd8dc');
 for(let i=0;i<vcol.count;i++){tint.fromBufferAttribute(vcol,i).lerp(forest,hab.getY(i)*.9).lerp(snow,hab.getX(i));vcol.setXYZ(i,tint.r,tint.g,tint.b)}
 const mm=own(new T.MeshStandardMaterial({vertexColors:true,roughness:.96,...(m.userData.proceduralSurface?{}:{map:tiled(assets['rock-color'],42)})}));
 const mountain=new T.Mesh(mg,mm);mountain.matrixAutoUpdate=false;mountain.matrix.copy(m.matrixWorld);scene.add(mountain)
 }
 boat.group.updateMatrixWorld(true);boat.group.traverse(o=>{if(!(o instanceof T.Mesh))return;
 const geometry=geo(o.geometry);if(o instanceof T.SkinnedMesh){o.skeleton.update();const position=geometry.attributes.position,point=new T.Vector3();for(let i=0;i<position.count;i++){o.getVertexPosition(i,point);position.setXYZ(i,point.x,point.y,point.z)}geometry.deleteAttribute('skinIndex');geometry.deleteAttribute('skinWeight');geometry.computeVertexNormals()}
 const material=Array.isArray(o.material)?o.material.map(m=>physical(m)):physical(o.material);const m=new T.Mesh(geometry,material);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);scene.add(m)});
 // Freeze shader-driven fish waves as real triangles for dielectric ray traversal.
 const fishWorld=source.userData.riverFish as import('../world/fish').RiverFish|undefined;
 if(fishWorld){const frozenFish=fishWorld.freeze(ultra);for(const texture of frozenFish.userData.ownedTextures as T.Texture[])textures.add(texture);frozenFish.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);materials.add(o.material as T.Material)}});scene.add(frozenFish)}
 // New river actors and deformed roots must not vanish or return to bind pose
 // in Studio. Raster capillary glints are intentionally not copied as emitters.
 const ecology=source.userData.riverEcology as import('../world/riverEcology').RiverEcology|undefined;
 if(ecology){const frozenEcology=ecology.freeze();frozenEcology.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);materials.add(o.material as T.Material)}});scene.add(frozenEcology)}
 for(const bedMesh of land.bed.stones)copyInstances(bedMesh,physical(bedMesh.material as T.Material),geo(bedMesh.geometry),i=>ultra||i%2===0);
 // Closed refractive water volume: rays enter at the displaced top, travel through
 // a real dielectric, refract at its boundary and attenuate along their path.
 const liveWater=source.userData.riverWater as RiverWater|undefined;const frozenTime=liveWater?.clock.value??0;
 const waterG=new T.BoxGeometry(245,22,480,100,1,180);const wpos=waterG.attributes.position;for(let i=0;i<wpos.count;i++){
 // Redistribute the EXISTING closed-volume grid towards the kayak. No extra
 // triangles or overlapping dielectric sheets; near-field ripples survive freezing.
 const u=wpos.getX(i)/122.5,a=Math.abs(u),localX=Math.sign(u)*(a<.70?a/.70*12:12+(a-.70)/.30*110.5),v=(wpos.getZ(i)+240)/480;
 const localZ=v<.25?-240+v/.25*350:v<.90?110+(v-.25)/.65*40:150+(v-.90)/.10*90;
 wpos.setX(i,localX);wpos.setZ(i,localZ);if(wpos.getY(i)>10){const x=localX+boat.x,z=localZ-boat.s-130;wpos.setY(i,wpos.getY(i)+(liveWater?.surfaceHeightAt(x,z,frozenTime)??spectrumHeight(x,z,frozenTime)))}}
waterG.computeVertexNormals();geometries.add(waterG);
 const waterNormal=tiled(assets['water-normal'],36);const water=own(new T.MeshPhysicalMaterial({color:0xffffff,transmission:1,ior:1.333,roughness:.015,thickness:1,attenuationColor:new T.Color(.8353,.9277,.9003),attenuationDistance:1,normalMap:waterNormal,normalScale:new T.Vector2(.12,.12),side:T.DoubleSide}));
 const river=new T.Mesh(waterG,water);river.position.set(boat.x,-11,-boat.s-130);scene.add(river);
 const liveSun=source.children.find(o=>(o as T.DirectionalLight).isDirectionalLight&&o.name!=='Moonlight') as T.DirectionalLight|undefined;const sun=new T.DirectionalLight(liveSun?.color||'#ffe3b6',liveSun?.intensity??2.8);sun.target.position.set(boat.x,0,-boat.s-35);sun.position.copy(sun.target.position).addScaledVector(SUN_DIRECTION,260);scene.add(sun,sun.target);const liveMoon=source.children.find(o=>o.name==='Moonlight') as T.DirectionalLight|undefined;if(liveMoon){const moon=new T.DirectionalLight(liveMoon.color,liveMoon.intensity);moon.position.copy(liveMoon.position);moon.target.position.copy(liveMoon.target.position);scene.add(moon,moon.target)}
 const frozen=camera.clone();frozen.coordinateSystem=T.WebGPUCoordinateSystem;frozen.updateProjectionMatrix();frozen.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 onStatus(`Frozen ${instances.toLocaleString()} instanced objects · building ray acceleration structures`);
 return {scene,camera:frozen,geometries,materials,textures,instances,dispose(){geometries.forEach(g=>{(g as T.BufferGeometry & {boundsTree?:unknown}).boundsTree=undefined;g.dispose()});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());scene.clear()}};
}
