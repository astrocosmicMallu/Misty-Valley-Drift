import * as T from 'three/webgpu';
import {attribute,positionGeometry,texture,uv,vec3,vec2,float,mix,color,normalMap,nodeObject} from 'three/tsl';
import type {Assets} from '../engine/setup';
import {center,halfWidth,groundYInChannel,bedHabitat,rand} from './riverProfile';
const BED_PALETTE=['#bcac89','#929689','#7a817c','#cab383','#6b756f','#aa906a','#d0c5a8','#747c82','#bba070','#999d8c','#947d7b','#78958e','#c4b7ad'];
/** Fixed-budget tiled substrate. Texture supplies millimetre gravel; true relief
 * supplies partly embedded cobble/boulder silhouettes and interstitial gaps. */
export class Riverbed{
 readonly tileLength=12;readonly tiles=7;patches:T.Mesh[]=[];stones:T.InstancedMesh[]=[];
 private assigned=Array<number>(7).fill(Infinity);private obj=new T.Object3D();private budgets:number[];private high=true;
 private tint=new T.Color();
 diagnostics={tiles:7,habitats:['cobble-riffle','gravel-run','boulder-pool','sand-margin','moss-shelf'],populated:0,buried:0};
 constructor(scene:T.Scene,a:Assets,private mobile:boolean,ground:T.Material,caustic:ReturnType<typeof float>){
 this.budgets=mobile?[336,96,10]:[720,208,16];
 const light=caustic;
 for(let kind=0;kind<3;kind++){
 const g=new T.SphereGeometry(1,kind===0?8:kind===1?12:16,kind===0?6:kind===1?8:10);const pp=g.attributes.position;
 for(let i=0;i<pp.count;i++){const x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i),shape=1+.075*Math.sin(x*3.5+z*2+kind)*Math.cos(y*3.8)+.035*Math.sin(z*6-x*4);pp.setXYZ(i,x*shape,y*shape,z*shape)}g.computeVertexNormals();
 const count=this.budgets[kind]*this.tiles;g.setAttribute('bedFinish',new T.InstancedBufferAttribute(new Float32Array(count*2),2));
 const finish=attribute('bedFinish','vec2'),top=positionGeometry.y.smoothstep(-.1,.7);
 const mat=new T.MeshPhysicalNodeMaterial({roughness:.72,clearcoat:.12,clearcoatRoughness:.38});
 const grain=texture(a['rock-color'],uv().mul(kind===0?1.1:1.8)).rgb.mul(.75).add(.45);
 const underside=positionGeometry.y.smoothstep(-.8,.25).mul(.42).add(.58);
 const mineral=grain.mul(underside);
 const film=finish.x.mul(top).mul(texture(a['ground-color'],uv().mul(2)).g.mul(.65).add(.3));
 mat.colorNode=mix(mineral,mineral.mul(vec3(.43,.57,.24)),film).mul(float(1).add(light.mul(2.3)));
 mat.normalNode=normalMap(texture(a['rock-normal'],uv().mul(kind===0?1.1:1.8)),vec2(.24));
 mat.roughnessNode=finish.y.add(film.mul(.10)).clamp(.45,.94);
 const mesh=new T.InstancedMesh(g,mat,count);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;mesh.castShadow=kind===2;mesh.frustumCulled=false;mesh.name=['Near-bed gravel','Embedded river cobbles','Pool and riffle boulders'][kind];scene.add(mesh);this.stones.push(mesh);
 }
 for(let tile=0;tile<this.tiles;tile++){
 const geo=new T.PlaneGeometry(1,1,mobile?56:96,mobile?28:48);geo.rotateX(-Math.PI/2);
 const ix=geo.getIndex()!;for(let j=0;j<ix.count;j+=3){const b=ix.getX(j+1);ix.setX(j+1,ix.getX(j+2));ix.setX(j+2,b)}
 const patch=new T.Mesh(geo,ground);patch.receiveShadow=true;patch.name='Resolved habitat substrate tile';scene.add(patch);this.patches.push(patch);
 }
 scene.userData.riverbed=this;this.update(0);
 }
 setQuality(high:boolean){if(this.high!==high){this.high=high;this.assigned.fill(Infinity)}}
 update(s:number){const first=Math.floor(s/12)-1;let changed=false;
 for(let tile=first;tile<first+this.tiles;tile++){
 const slot=(tile%this.tiles+this.tiles)%this.tiles;if(this.assigned[slot]===tile)continue;this.assigned[slot]=tile;changed=true;
 const geo=this.patches[slot].geometry,p=geo.attributes.position,uvs=geo.attributes.uv,nx=this.mobile?56:96,nz=this.mobile?28:48;
 for(let row=0;row<=nz;row++){const st=tile*12+row/nz*12,channelCenter=center(st),width=halfWidth(st);for(let col=0;col<=nx;col++){const i=row*(nx+1)+col,x=channelCenter+(col/nx*2-1)*width*1.006;p.setXYZ(i,x,groundYInChannel(x,st,channelCenter,width)+.012,-st);uvs.setXY(i,x*.18,st*.18)}}p.needsUpdate=true;uvs.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
 for(let kind=0;kind<3;kind++){
 const mesh=this.stones[kind],budget=this.budgets[kind],finish=mesh.geometry.getAttribute('bedFinish') as T.InstancedBufferAttribute;
 const cols=kind===0?(this.mobile?18:26):kind===1?(this.mobile?12:16):4,rows=Math.ceil(budget/cols);
 for(let i=0;i<budget;i++){
 const id=slot*budget+i,seed=tile*9127+i*3.71+kind*701;const st=tile*12+(Math.floor(i/cols)+.1+rand(seed+3)*.8)/rows*12;
 const off=((i%cols+.12+rand(seed+4)*.76)/cols*2-1)*.965;
 const channelCenter=center(st),width=halfWidth(st),x=channelCenter+off*width,h=bedHabitat(x,st,channelCenter,width);
 let radius=kind===0?.06+rand(seed+9)**1.4*.19:kind===1?.20+rand(seed+31)**1.7*.38:.48+rand(seed+71)*.48;
 radius*=kind===0?1:kind===1?.8+h.riffle*.35: .85+h.pool*.22;
 const active=(this.high||i%3!==0)&&rand(seed+12)>h.sand*(kind===0?.65:.88);
 const sx=radius*(.8+rand(seed+18)*.4),sy=radius*(kind===2?.38+rand(seed+19)*.29:.30+rand(seed+19)*.35),sz=radius*(.65+rand(seed+26)*.45);
 this.obj.position.set(x,groundYInChannel(x,st,channelCenter,width)+sy*(.42+rand(seed+15)*.24),-st);this.obj.rotation.set((rand(seed+57)-.5)*.24,rand(seed+8)*Math.PI*2,(rand(seed+68)-.5)*.20);this.obj.scale.set(active?sx:0,active?sy:0,active?sz:0);this.obj.updateMatrix();mesh.setMatrixAt(id,this.obj.matrix);
 this.tint.set(BED_PALETTE[Math.floor(rand(seed+24)*BED_PALETTE.length)]).multiplyScalar(.84+rand(seed+25)*.28);mesh.setColorAt(id,this.tint);
 finish.setXY(id,h.moss*(.3+rand(seed+52)*.6),.58+rand(seed+59)*.23);
 }
 finish.needsUpdate=true;
 }
 }
 if(changed){for(const mesh of this.stones){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}this.diagnostics.populated=this.stones.reduce((n,m)=>n+m.count,0)}
 }
}
