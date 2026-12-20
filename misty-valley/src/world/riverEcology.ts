import {riverConditions} from './riverConditions';
import {vec4} from 'three/tsl';
import * as T from 'three/webgpu';
import {attribute,positionGeometry,positionLocal,vec3,sin,cos,uniform} from 'three/tsl';
import {ecologyGeometry} from './ecologyGeometry';
import {BankRoots} from './bankRoots';
import {underwaterCaustic} from './riverLighting';
import {center,halfWidth,groundY,rand,bedHabitat} from './riverProfile';
import {currentAt} from './current';
import {dayLight} from '../engine/celestial';
import {skyPhenomena} from './skyPhenomena';
import type {RiverWater} from './water';
import type {Assets} from '../engine/setup';
type Kind='strider'|'tadpole'|'amphipod'|'dipper'|'squirrel'|'butterfly';
interface Agent{p:T.Vector3;v:T.Vector3;target:T.Vector3;phase:number;timer:number;state:string;life:number;visible:boolean;homeS:number;side:number}
/** Fixed-budget, habitat-conditioned agents, not looping flight paths. Small
 * anatomically modelled growth-form approximations, not scanned wildlife. */
export class RiverEcology{
 roots:BankRoots;clock=uniform(0);meshes:Partial<Record<Kind,T.InstancedMesh>>={};agents:Partial<Record<Kind,Agent[]>>={};private last=0;private slot=Infinity;private obj=new T.Object3D();private seed=skyPhenomena.seed^0x27513b;private footTime=-20;disturbances=0;visits=0;
 constructor(scene:T.Scene,private water:RiverWater,a:Assets,mobile:boolean){
 this.roots=new BankRoots(scene,a,mobile);
 for(const [kind,count] of Object.entries({strider:mobile?8:14,tadpole:mobile?14:24,amphipod:mobile?20:36,dipper:2,squirrel:1,butterfly:mobile?3:6}) as [Kind,number][]){
 const geometry=ecologyGeometry(kind);geometry.setAttribute('ecoMotion',new T.InstancedBufferAttribute(new Float32Array(count*4),4));for(const axis of ['X','Y','Z'])geometry.setAttribute('ecoAxis'+axis,new T.InstancedBufferAttribute(new Float32Array(count*3),3));
 const m=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:kind==='strider'?.44:.86,side:kind==='butterfly'?T.DoubleSide:T.FrontSide});const motion=attribute('ecoMotion','vec4'),part=attribute('ecoPart','float'),p=positionGeometry;
 const head=part.equal(1).select(1,0),wing=part.equal(2).select(1,0),tail=part.equal(3).select(1,0),leg=part.equal(5).select(1,0);
 const nod=sin(this.clock.mul(3.7).add(motion.w)).mul(motion.y),cy=cos(nod),sy=sin(nod),oy=p.y.sub(.12),oz=p.z.sub(.06);
 const dy=oy.mul(cy).sub(oz.mul(sy)).sub(oy).mul(head).add(p.x.abs().mul(sin(this.clock.mul(kind==='butterfly'?28:15).add(motion.w))).mul(motion.x).mul(wing)).add(sin(this.clock.mul(12).add(p.z.mul(30))).mul(leg).mul(motion.z).mul(.012));
 const dz=oy.mul(sy).add(oz.mul(cy)).sub(oz).mul(head);
 const dx=sin(this.clock.mul(kind==='tadpole'?12:3).add(p.z.mul(45)).add(motion.w)).mul(tail).mul(kind==='tadpole'?.006:kind==='amphipod'?.001:.014);
 m.positionNode=positionLocal.add(attribute('ecoAxisX','vec3').mul(dx)).add(attribute('ecoAxisY','vec3').mul(dy)).add(attribute('ecoAxisZ','vec3').mul(dz));
 if(kind==='tadpole'||kind==='amphipod'){// Retain baked vertex colors while adding the shared projected caustic radiance.
 m.colorNode=vec4(vec3(1).mul(underwaterCaustic(scene)),1);}
 const mesh=new T.InstancedMesh(geometry,m,count);mesh.name='River ecology · '+kind;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=kind==='dipper'||kind==='squirrel'||kind==='tadpole'||kind==='strider';this.meshes[kind]=mesh;scene.add(mesh);this.agents[kind]=Array.from({length:count},(_,i)=>({p:new T.Vector3(),v:new T.Vector3(),target:new T.Vector3(),phase:rand(i+kind.length*21)*6.28,timer:20+rand(i+kind.length*412)*100,state:'absent',life:0,visible:false,homeS:0,side:i%2?1:-1}));
 }
 scene.userData.riverEcology=this;
 }
 private random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return (this.seed+.5)/4294967296}
 disturb(x:number,s:number,strength=1){this.disturbances++;for(const [kind,list] of Object.entries(this.agents) as [Kind,Agent[]][]){for(const a of list){const d=Math.hypot(a.p.x-x,a.p.z+s);if(!a.visible||d>(kind==='strider'?1.6:kind==='dipper'||kind==='squirrel'?6:2.5)*strength)continue;a.state=kind==='dipper'||kind==='squirrel'?'depart':'flee';a.timer=2+this.random()*2;a.v.set((a.p.x-x)/(d||1),kind==='dipper'?.3:0,(a.p.z+s)/(d||1)).multiplyScalar(kind==='strider'?.25:.6)}}}
 private place(a:Agent,kind:Kind,i:number,s:number){a.homeS=s+3+rand(i*7+kind.length*81)*54;a.side=i%2?1:-1;const u=kind==='amphipod'?.70+rand(i+628)*.23:kind==='tadpole'?.94+rand(i+372)*.04:kind==='strider'?.60+rand(i+289)*.26:1.015;a.p.set(center(a.homeS)+a.side*halfWidth(a.homeS)*u,0,-a.homeS);a.p.y=kind==='tadpole'||kind==='amphipod'?groundY(a.p.x,a.homeS)+(kind==='amphipod'?.012:.065):.01;a.v.set(0,0,0);a.target.copy(a.p);a.timer=1+rand(i+453)*4;a.state='rest';}
 update(x:number,s:number,t:number,speed:number){const dt=Math.min(.08,Math.max(0,t-this.last));this.last=t;this.clock.value=t;this.roots.update(s);const slot=Math.floor(s/32),recycle=slot!==this.slot;this.slot=slot;
 const c=skyPhenomena.conditions,summer=c.day>125&&c.day<255,warm=c.temperature>5,day=dayLight.value>.35;
 let featured:Agent|undefined;
 for(const [kind,list] of Object.entries(this.agents) as [Kind,Agent[]][]){const mesh=this.meshes[kind]!,motion=mesh.geometry.getAttribute('ecoMotion') as T.InstancedBufferAttribute;
 for(let i=0;i<list.length;i++){const a=list[i],visitor=kind==='dipper'||kind==='squirrel';if(!visitor&&(recycle||Math.abs(-a.p.z-s)>70||!Number.isFinite(a.p.x)))this.place(a,kind,i,s);
 a.timer-=dt;const distance=Math.hypot(a.p.x-x,a.p.z+s),f=currentAt(a.p.x,-a.p.z,t),hab=bedHabitat(a.p.x,-a.p.z);
 let flap=0,nod=0,gait=0;
 if(visitor){
 if(!a.visible){if(a.timer<0){a.timer=15+this.random()*45;if((kind!=='dipper'||Math.max(riverConditions.storm,riverConditions.rain*.75)<.5)&&day&&c.temperature>-15&&Math.abs(speed)<1.8&&this.random()<(kind==='dipper'?.18:.035)){this.place(a,kind,i,s+10+this.random()*25);const off=kind==='dipper'?-.05:.08;a.target.set(center(a.homeS)+a.side*(halfWidth(a.homeS)+off),0,-a.homeS);a.p.copy(a.target).add(new T.Vector3(a.side*(kind==='dipper'?3:2),kind==='dipper'?1.2:0,4));a.state='approach';a.visible=true;a.timer=10;a.life=16+this.random()*28;this.visits++}}}
 else{
 if((distance<(kind==='dipper'?5:7)+Math.abs(speed)*1.3||(kind==='dipper'&&Math.max(riverConditions.storm,riverConditions.rain*.75)>.5))&&a.state!=='depart'){a.state='depart';a.timer=4;this.disturbances++}
 if(a.state==='approach'){const delta=a.target.clone().sub(a.p);a.v.lerp(delta.clampLength(0,kind==='dipper'?1.1:.35),1-Math.exp(-dt*4));a.p.addScaledVector(a.v,dt);flap=kind==='dipper'?1:0;gait=kind==='squirrel'?1:0;if(Math.hypot(a.p.x-a.target.x,a.p.z-a.target.z)<.15){a.state=this.random()<.48&&kind==='dipper'?'bathe':'drink';a.v.set(0,0,0);a.timer=a.life}}
 else if(a.state==='depart'){a.v.set(a.side*(kind==='dipper'?1.5:.65),kind==='dipper'?.7:0,-.8);a.p.addScaledVector(a.v,dt);flap=kind==='dipper'?1.3:0;gait=1;if(a.timer<0){a.visible=false;a.timer=70+this.random()*150;a.state='absent'}}
 else{nod=a.state==='drink'?.55:.16;flap=a.state==='bathe'?.45:0;if(a.state==='bathe'&&Math.floor(t*3)!==Math.floor((t-dt)*3)){const event=this.water.ecologyRipples[6+i%2];event.value.set(a.p.x,a.p.z,t,.35)}if(a.timer<0){a.state='depart';a.timer=4}}
 if(kind==='squirrel'||a.state!=='depart'&&a.state!=='approach')a.p.y=groundY(a.p.x,-a.p.z)+(kind==='squirrel'?.01:0);
 if(a.state==='bathe')a.p.y-=.024+Math.sin(t*17)*.006;
 }
 }else{
 a.visible=(kind==='butterfly'&&(riverConditions.rain>.45||riverConditions.storm>.4))?false:kind==='amphipod'?groundY(a.p.x,-a.p.z)<-.10:kind==='tadpole'?summer&&warm&&f.speed<.42:kind==='strider'?warm&&summer&&f.speed<.58:summer&&warm&&day;
 if(kind==='butterfly'){if(a.timer<0){a.timer=.8+this.random()*2;a.target.set(center(-a.p.z)+a.side*(halfWidth(-a.p.z)+.4+this.random()*1.5),.6+this.random()*.6,a.p.z+(this.random()-.5)*2)}a.v.lerp(a.target.clone().sub(a.p).clampLength(0,.5),1-Math.exp(-dt*2));a.p.addScaledVector(a.v,dt);a.p.y=groundY(a.p.x,-a.p.z)+.5+Math.sin(t*.8+a.phase)*.16;flap=4}
 else if(kind==='strider'){
 if(distance<1.6+Math.abs(speed)*.5&&a.state!=='flee'){a.state='flee';a.timer=1.1;a.v.set((a.p.x-x)/(distance||1)*.25,0,(a.p.z+s)/(distance||1)*.25);this.disturbances++}
 if(a.timer<0){a.timer=.8+this.random()*2.2;a.state=this.random()<.45?'glide':'rest';const angle=this.random()*6.28;a.v.set(Math.sin(angle)*.12,0,Math.cos(angle)*.12)}
 if(a.state==='glide'||a.state==='flee')a.p.addScaledVector(a.v,dt);a.p.x+=f.x*dt*.15;a.p.z-=f.s*dt*.15;a.p.y=this.water.surfaceHeightAt(a.p.x,a.p.z,t);if(a.visible&&(!featured||distance<Math.hypot(featured.p.x-x,featured.p.z+s)))featured=a;
 }else{
 if(distance<1.3&&a.state!=='flee'){a.state='flee';a.timer=1.7;a.v.set((a.p.x-x)/(distance||1)*.12,0,(a.p.z+s)/(distance||1)*.12);this.disturbances++}
 if(a.timer<0){a.timer=1+this.random()*4;a.state=this.random()<.4?'rest':'forage';const angle=this.random()*6.28;a.v.set(Math.sin(angle)*(kind==='amphipod'?.009:.025),0,Math.cos(angle)*(kind==='amphipod'?.009:.025))}
 if(a.state!=='rest')a.p.addScaledVector(a.v,dt);a.p.y=groundY(a.p.x,-a.p.z)+(kind==='amphipod'?.012:.065+Math.sin(t*1.7+a.phase)*.008);gait=a.state==='rest'?0:1;
 }
 const off=Math.abs(a.p.x-center(-a.p.z))/halfWidth(-a.p.z);if(kind!=='butterfly'&&(off>.995||off<.4||f.kind==='Solid obstacle'))this.place(a,kind,i,s);if(groundY(a.p.x,-a.p.z)>-.03&&kind!=='butterfly')a.visible=false;
 }
 const heading=a.v.lengthSq()>.00001?Math.atan2(a.v.x,a.v.z):a.side*Math.PI/2;this.obj.position.copy(a.p);this.obj.rotation.set(0,heading,0);if(kind==='strider'&&a.visible){const d=.025,sx=(this.water.surfaceHeightAt(a.p.x+d,a.p.z,t)-this.water.surfaceHeightAt(a.p.x-d,a.p.z,t))/(2*d),sz=(this.water.surfaceHeightAt(a.p.x,a.p.z+d,t)-this.water.surfaceHeightAt(a.p.x,a.p.z-d,t))/(2*d),align=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-sx,1,-sz).normalize()),turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),heading);this.obj.quaternion.copy(align).multiply(turn)}this.obj.scale.setScalar(a.visible?1:0);this.obj.updateMatrix();mesh.setMatrixAt(i,this.obj.matrix);const e=this.obj.matrix.elements;for(const [axis,k] of [['X',0],['Y',4],['Z',8]] as const)(mesh.geometry.getAttribute('ecoAxis'+axis) as T.InstancedBufferAttribute).setXYZ(i,e[k],e[k+1],e[k+2]);motion.setXYZW(i,flap,nod,gait,a.phase);
 }
 mesh.instanceMatrix.needsUpdate=true;motion.needsUpdate=true;for(const axis of ['X','Y','Z'])(mesh.geometry.getAttribute('ecoAxis'+axis) as T.InstancedBufferAttribute).needsUpdate=true;
 }
 // Six sub-millimetre capillary contacts around the closest visible strider.
 // These affect optical normals, not the centimetre-scale buoyancy solver.
 if(featured&&featured.state!=='rest'&&t-this.footTime>.55){this.footTime=t;const a=featured,angle=Math.atan2(a.v.x,a.v.z);for(let leg=0;leg<3;leg++)for(const side of [-1,1]){const lx=side*(leg===0?.018:.032),lz=.023-leg*.025,index=leg*2+(side>0?1:0);this.water.ecologyRipples[index].value.set(a.p.x+lx*Math.cos(angle)+lz*Math.sin(angle),a.p.z-lx*Math.sin(angle)+lz*Math.cos(angle),t,.16)}}
 }
 /** Bake the same shader poses into owned real triangles for the paused Studio. */
 freeze(){const group=new T.Group(),matrix=new T.Matrix4(),t=this.clock.value;
 for(const [kind,list] of Object.entries(this.agents) as [Kind,Agent[]][]){const source=this.meshes[kind]!,motion=source.geometry.getAttribute('ecoMotion');for(let i=0;i<list.length;i++){if(!list[i].visible)continue;const g=source.geometry.clone(),p=g.attributes.position,part=g.attributes.ecoPart;const wing=motion.getX(i),head=motion.getY(i),gait=motion.getZ(i),phase=motion.getW(i),angle=Math.sin(t*3.7+phase)*head,cy=Math.cos(angle),sy=Math.sin(angle);
 for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),id=part.getX(j),oy=y-.12,oz=z-.06,dy=(id===1?oy*cy-oz*sy-oy:0)+(id===2?Math.abs(x)*Math.sin(t*(kind==='butterfly'?28:15)+phase)*wing:0)+(id===5?Math.sin(t*12+z*30)*gait*.012:0),dz=id===1?oy*sy+oz*cy-oz:0,dx=id===3?Math.sin(t*(kind==='tadpole'?12:3)+z*45+phase)*(kind==='tadpole'?.006:kind==='amphipod'?.001:.014):0;p.setXYZ(j,x+dx,y+dy,z+dz)}g.computeVertexNormals();const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:kind==='butterfly'?T.DoubleSide:T.FrontSide}),mesh=new T.Mesh(g,mat);source.getMatrixAt(i,matrix);mesh.matrixAutoUpdate=false;mesh.matrix.multiplyMatrices(source.matrixWorld,matrix);group.add(mesh)}}
 const root=this.roots.mesh,drop=root.geometry.getAttribute('rootDrop'),base=root.geometry.attributes.position;
 for(let i=0;i<root.count;i++){root.getMatrixAt(i,matrix);matrix.premultiply(root.matrixWorld);const g=root.geometry.clone(),p=g.attributes.position;g.applyMatrix4(matrix);for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)-Math.pow(T.MathUtils.clamp(base.getX(j)/1.5,0,1),.9)*drop.getX(i));g.computeVertexNormals();const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:'#69563c',roughness:.8}));group.add(mesh)}return group;
 }
 get diagnostics(){return {visits:this.visits,disturbances:this.disturbances,counts:Object.fromEntries(Object.entries(this.agents).map(([k,a])=>[k,{budget:a.length,visible:a.filter(x=>x.visible).length,states:a.map(x=>x.state)}])),nativeSpecies:['Gerridae growth form','Lithobates sylvaticus growth form','Gammarus growth form','Cinclus mexicanus','Tamiasciurus hudsonicus','Nymphalis antiopa']}}
}
