import {forestBend} from './forestWind';
import {bankHabitat} from './bankHabitat';
import * as T from 'three/webgpu';
import {positionGeometry,positionLocal,positionWorld,sin,vec3,mix,color,uniform,uv,texture} from 'three/tsl';
import {cedarGeometry,broadleafGeometry,broadleafWood,sedgeGeometry} from './vegetationGeometry';
import {center,halfWidth,groundY,rand} from './riverProfile';
import {journeyAt} from './journey';
import {type Assets,pbr} from '../engine/setup';
/** Fixed-budget near-bank layers. No per-frame geometry allocation. */
export class Riparian{
 cedars:T.InstancedMesh;wood:T.InstancedMesh;willows:T.InstancedMesh;stems:T.InstancedMesh;sedges:T.InstancedMesh;litter:T.InstancedMesh;meshes:T.InstancedMesh[];start=-Infinity;
 constructor(scene:T.Scene,a:Assets,clock:ReturnType<typeof uniform<'float'>>){
 const leaf=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.88});leaf.colorNode=mix(color('#183424'),color('#54744a'),uv().y).mul(sin(positionWorld.x.mul(.43).add(positionWorld.z.mul(.27))).mul(.1).add(.95));leaf.positionNode=positionLocal.add(forestBend(clock,14,.32,.035));
 const cedar=cedarGeometry();const cedarMat=leaf.clone();cedarMat.map=a['cedar-frond'];cedarMat.alphaTest=.4;cedarMat.colorNode=texture(a['cedar-frond'],uv()).rgb.mul(.82);cedarMat.opacityNode=texture(a['cedar-frond'],uv()).a;this.cedars=new T.InstancedMesh(cedar.foliage,cedarMat,56);this.cedars.name='near-bank-3d-cedar-foliage';const bark=pbr(a,'bark',0x827766);this.wood=new T.InstancedMesh(cedar.wood,bark,56);this.wood.name='near-bank-cedar-branches';
 const shrub=leaf.clone();shrub.positionNode=positionLocal.add(forestBend(clock,4,.32,.04));shrub.colorNode=mix(color('#354831'),color('#79916b'),uv().y);this.willows=new T.InstancedMesh(broadleafGeometry(true),shrub,120);this.willows.name='riparian-willow-leaves';
 this.stems=new T.InstancedMesh(broadleafWood(),bark.clone(),120);(this.stems.material as T.MeshStandardNodeMaterial).positionNode=positionLocal.add(forestBend(clock,4,.30,0));this.stems.name='riparian-willow-branching';
 const sedge=leaf.clone();sedge.colorNode=mix(color('#253b23'),color('#8d9461'),uv().y);sedge.positionNode=positionLocal.add(forestBend(clock,1,.18,.025));this.sedges=new T.InstancedMesh(sedgeGeometry(),sedge,2400);this.sedges.name='wet-margin-sedge-tussocks';
 const litter=new T.MeshStandardNodeMaterial({color:0x66523a,side:T.DoubleSide,roughness:1});const lg=new T.CircleGeometry(.09,5);lg.rotateX(-Math.PI/2);this.litter=new T.InstancedMesh(lg,litter,1600);this.litter.name='bank-leaf-litter';
 this.meshes=[this.cedars,this.wood,this.willows,this.stems,this.sedges,this.litter];for(const m of this.meshes){m.receiveShadow=true;m.castShadow=m!==this.sedges&&m!==this.litter;scene.add(m)}
 }
 setQuality(high:boolean){this.cedars.count=this.wood.count=high?56:28;this.willows.count=this.stems.count=high?120:60;this.sedges.count=high?2400:1100;this.litter.count=high?1600:700;for(const m of this.meshes)m.boundingSphere=null}
 update(distance:number){const start=Math.floor(distance/65)*65-70;if(start===this.start)return;this.start=start;const o=new T.Object3D(),surfaceUp=new T.Vector3(),turn=new T.Quaternion(),yAxis=new T.Vector3(0,1,0);const put=(m:T.InstancedMesh,i:number,s:number,off:number,scale:number,stretch=1)=>{const x=center(s)+(i%2?1:-1)*(halfWidth(s)+off);o.position.set(x,groundY(x,s)-.025,-s);o.rotation.set(0,rand(i+120)*6.28,0);if(m===this.litter){const site=bankHabitat(s,i%2?1:-1,off);surfaceUp.set(-site.across*(i%2?1:-1),1,site.along).normalize();o.quaternion.setFromUnitVectors(yAxis,surfaceUp);turn.setFromAxisAngle(yAxis,rand(i+120)*6.28);o.quaternion.multiply(turn)}o.scale.set(scale,scale*stretch,scale);o.updateMatrix();m.setMatrixAt(i,o.matrix)};
 const slot=(n:number)=>{const b=rand(n)*420;return b+Math.ceil((start-b)/420)*420};
 for(let i=0;i<56;i++){const s=slot(i+7831),c=journeyAt(s);const scale=(.65+rand(i+24)*.65)*(c.cedar+c.birch*.18);const off=3+rand(i+123)*13;put(this.cedars,i,s,off,scale, .9+rand(i+401)*.35);put(this.wood,i,s,off,scale,.9+rand(i+401)*.35)}
 for(let i=0;i<120;i++){const s=slot(i+9581),c=journeyAt(s);const size=(.22+rand(i+80)*.3)*(1-c.canyon*.75);const off=.65+rand(i+46)*3,site=bankHabitat(s,i%2?1:-1,off),fit=size*Math.sqrt(site.shrub);put(this.willows,i,s,off,fit);put(this.stems,i,s,off,fit)}
 for(let i=0;i<2400;i++){const s=slot(i+12741),c=journeyAt(s);const patch=.5+.5*Math.sin(s*.085+(i%2)*2);const size=(.5+rand(i+79)*.6)*(1-c.canyon*.9)*patch;const off=.18+Math.pow(rand(i+361),2)*2.1,site=bankHabitat(s,i%2?1:-1,off);put(this.sedges,i,s,off,size*Math.sqrt(site.sedge))}
 for(let i=0;i<1600;i++){const s=slot(i+18741);const off=2+rand(i+43)*10,site=bankHabitat(s,i%2?1:-1,off);put(this.litter,i,s,off,(.5+rand(i+130)*1.7)*Math.sqrt(site.litter))}
 for(const m of this.meshes){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere()}
 }
}
