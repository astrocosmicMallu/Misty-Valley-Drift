import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Assets} from '../engine/setup';
import * as T from 'three/webgpu';
import {positionLocal,positionGeometry,positionWorld,sin,vec3,uniform} from 'three/tsl';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {rand} from './riverProfile';
type Batch={species:string;lod:number;parts:T.InstancedMesh[];used:number};
/** Compact source-model wood + photographed twig atlases. Three distance tiers,
 * shared geometry/materials and bounded instance pools; no whole-tree near cards. */
export class RealForest{
 meshes:T.InstancedMesh[]=[];batches:Batch[]=[];private last=-Infinity;private stamp='';
 stats={fir:0,broadleaf:0,near:0,far:0};
 constructor(scene:T.Scene,model:GLTF,clock:ReturnType<typeof uniform<'float'>>,assets:Assets){
  const materialCache=new Map<T.Material,T.MeshStandardNodeMaterial>();
  for(const source of model.scene.children){const match=/^(fir-[01]|broadleaf)-lod([012])$/.exec(source.name);if(!match)continue;const species=match[1],lod=Number(match[2]);const batch:Batch={species,lod,parts:[],used:0};
   if(lod===2){const height=species==='broadleaf'?7.5:14,frame=height*1.1,width=frame*.75;const planes:T.BufferGeometry[]=[];for(let side=0;side<2;side++){const plane=new T.PlaneGeometry(width,frame,1,4);plane.translate(0,height/2,0);plane.rotateY(side*Math.PI/2);const coords=plane.attributes.uv;for(let k=0;k<coords.count;k++)coords.setX(k,coords.getX(k)*.5+side*.5);planes.push(plane)}const geometry=mergeGeometries(planes)!;planes.forEach(p=>p.dispose());const material=new T.MeshBasicNodeMaterial({map:assets['impostor-'+species],alphaTest:.38,side:T.DoubleSide,color:0xe5e5db});material.alphaToCoverage=true;material.userData.distantImpostor=true;const mesh=new T.InstancedMesh(geometry,material,species==='broadleaf'?140:128);mesh.name='real-'+source.name+'-baked-distance';mesh.count=0;mesh.castShadow=false;mesh.userData.realTree=true;mesh.userData.distantImpostor=true;batch.parts.push(mesh);this.meshes.push(mesh);scene.add(mesh);this.batches.push(batch);continue}

   source.traverse(o=>{if(!(o instanceof T.Mesh))return;const original=o.material as T.MeshStandardMaterial;let m=materialCache.get(original);if(!m){const foliage=/twigs|leaves/.test(original.name);m=new T.MeshStandardNodeMaterial({name:original.name,map:original.map,normalMap:original.normalMap,normalScale:new T.Vector2(.55,.55),roughnessMap:original.roughnessMap,metalness:0,roughness:.94,side:T.DoubleSide,alphaTest:foliage?.38:0,transparent:false,color:foliage?0xffffff:0xe6dfd3});m.alphaToCoverage=foliage;m.userData.foliage=foliage;
    if(foliage){const height=species==='broadleaf'?7.5:14;const weight=positionGeometry.y.div(height).clamp(0,1).pow(2);const phase=positionWorld.x.mul(.12).add(positionWorld.z.mul(.08));m.positionNode=positionLocal.add(vec3(sin(clock.mul(1.25).add(phase)).mul(weight).mul(.075),0,sin(clock.mul(1.7).add(phase)).mul(weight).mul(.035)))}materialCache.set(original,m)}
    const mesh=new T.InstancedMesh(o.geometry,m,species==='broadleaf'?140:128);mesh.name='real-'+source.name+'-'+original.name;mesh.castShadow=lod<2;mesh.receiveShadow=true;mesh.count=0;mesh.userData.realTree=true;batch.parts.push(mesh);this.meshes.push(mesh);scene.add(mesh);
   });this.batches.push(batch);
  }
  if(this.batches.length!==9)throw new Error('Real tree asset is missing a required species or detail tier.');
 }
 invalidate(){this.last=-Infinity}
 update(distance:number,x:number,conifers:T.InstancedMesh,broadleaf:T.InstancedMesh,high:boolean,farConifers:T.InstancedMesh){
  const stamp=`${conifers.count}/${broadleaf.count}/${high}`;if(Math.abs(distance-this.last)<4&&stamp===this.stamp)return;this.last=distance;this.stamp=stamp;
  for(const b of this.batches)b.used=0;this.stats={fir:0,broadleaf:0,near:0,far:0};
  const matrix=new T.Matrix4(),p=new T.Vector3(),scale=new T.Vector3(),variation=new T.Vector3(),tint=new T.Color();const populate=(src:T.InstancedMesh,limit:number,isBroad:boolean,isFar=false)=>{for(let i=0;i<Math.min(src.count,limit);i++){src.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix);const s=-p.z,range=Math.hypot(p.x-x,s-distance);scale.setFromMatrixScale(matrix);if(range>(isFar?260:205)||s<distance-45||Math.max(scale.x,scale.y,scale.z)<.12)continue;const lod=isFar||range>105?2:range<(high?54:38)?0:1;matrix.scale(variation.set(.84+rand(i+135)*.32,.88+rand(i+491)*.24,.82+rand(i+972)*.36));const species=isBroad?'broadleaf':`fir-${i%2}`;const batch=this.batches.find(b=>b.species===species&&b.lod===lod)!;const slot=batch.used++;tint.setRGB(.91+rand(i+302)*.13,.94+rand(i+614)*.1,.91+rand(i+925)*.12);
    for(const mesh of batch.parts){mesh.setMatrixAt(slot,matrix);mesh.setColorAt(slot,tint)}if(isBroad)this.stats.broadleaf++;else this.stats.fir++;if(lod===0)this.stats.near++;else this.stats.far++;
   }};
  populate(conifers,56,false);populate(broadleaf,high?140:80,true);populate(farConifers,high?192:112,false,true);
  for(const b of this.batches)for(const m of b.parts){m.count=b.used;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere()}
 }
}
