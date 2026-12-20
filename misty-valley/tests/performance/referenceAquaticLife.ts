import {vec4} from 'three/tsl';
import {currentAt} from '../../src/world/current';
import {underwaterCaustic} from '../../src/world/riverLighting';
import * as T from 'three/webgpu';
import {attribute,positionGeometry,positionLocal,positionWorld,sin,vec3,uniform,mix,color} from 'three/tsl';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {center,groundY,rand,halfWidth,bedHabitat} from '../../src/world/riverProfile';
/** Regional growth-form approximations: attached Fontinalis-style moss and
 * finely divided submerged water-buttercup foliage; not a botanical survey. */
function fronds(moss:boolean){const gs:T.BufferGeometry[]=[];for(let stem=0;stem<5;stem++){const angle=stem*2.399;for(let j=1;j<12;j++){const h=j/12;const spread=(moss?.16:.28)*(1-h*.4);for(const side of [-1,1]){const g=new T.PlaneGeometry(spread,.035,2,1);g.rotateZ(side*.5);g.rotateX(-.35);g.translate(side*spread*.45,h,-h*h*.3);g.rotateY(angle);gs.push(g)}}}const g=mergeGeometries(gs)!;gs.forEach(g=>g.dispose());return g}
export class AquaticLife{
 clock=uniform(0);moss:T.InstancedMesh;flora:T.InstancedMesh;private flowTime=-1;larvae:T.InstancedMesh;adults:T.InstancedMesh;covers=Array.from({length:24},()=>new T.Vector3());private obj=new T.Object3D();private slot=-9999;
 constructor(scene:T.Scene,mobile:boolean){
 const create=(isMoss:boolean,count:number)=>{const g=fronds(isMoss);const motion=new T.InstancedBufferAttribute(new Float32Array(count*2),2);g.setAttribute('floraMotion',motion);g.setAttribute('floraFlow',new T.InstancedBufferAttribute(new Float32Array(count*2),2));const m=new T.MeshStandardNodeMaterial({color:isMoss?'#355b28':'#4d7338',side:T.DoubleSide,roughness:.82});const a=attribute('floraMotion','vec2'),flow=attribute('floraFlow','vec2'),h=positionGeometry.y.clamp(0,1).pow(2),speed=flow.length();
 const flex=sin(this.clock.mul(speed.mul(1.7).add(.8)).add(a.y).add(positionGeometry.y.mul(5))).mul(.08).add(.17).mul(h).mul(a.x);
 m.positionNode=positionLocal.add(vec3(flow.x.mul(flex).add(flow.y.mul(sin(this.clock.mul(.73).add(a.y))).mul(h).mul(a.x).mul(.025)),0,flow.y.mul(flex).sub(flow.x.mul(sin(this.clock.mul(.73).add(a.y))).mul(h).mul(a.x).mul(.025))));m.colorNode=vec4(mix(color(isMoss?'#233e20':'#294a28'),color(isMoss?'#5e7836':'#7e9753'),positionGeometry.y.clamp(0,1)).mul(underwaterCaustic(scene)),1);const out=new T.InstancedMesh(g,m,count);out.receiveShadow=true;out.frustumCulled=false;scene.add(out);return out};
 this.moss=create(true,mobile?180:340);this.flora=create(false,mobile?100:180);
 // Millimetre/centimetre-scale cases and emerging adults, not oversized microbes.
 const body=new T.CapsuleGeometry(.0028,.014,3,6);body.rotateX(Math.PI/2);const legs=new T.CylinderGeometry(.0006,.0006,.015,3);legs.rotateZ(Math.PI/2);const insect=mergeGeometries([body.toNonIndexed(),legs.toNonIndexed()])!;body.dispose();legs.dispose();
 const mat=new T.MeshStandardNodeMaterial({color:'#49412c',roughness:.9});this.larvae=new T.InstancedMesh(insect,mat,mobile?24:48);this.larvae.frustumCulled=false;scene.add(this.larvae);
 const wing=new T.SphereGeometry(1,6,4);const wm=new T.MeshStandardNodeMaterial({color:'#7d8069',roughness:.85});this.adults=new T.InstancedMesh(wing,wm,mobile?8:14);this.adults.frustumCulled=false;scene.add(this.adults);scene.userData.aquaticLife=this;this.update(0,0);
 }
 update(s:number,t:number){this.clock.value=t;const slot=Math.floor(s/24)*24;
 if(slot!==this.slot){this.slot=slot;for(const [kind,mesh] of [this.moss,this.flora].entries()){const motion=mesh.geometry.getAttribute('floraMotion') as T.InstancedBufferAttribute;for(let i=0;i<mesh.count;i++){let station=slot-8+rand(i+kind*801)*90;const side=i%2?1:-1;let x=0;for(let attempt=0;attempt<7;attempt++){station=slot-8+rand(i+kind*801+attempt*93)*90;x=center(station)+side*halfWidth(station)*(.48+rand(i+41+attempt*72)*.40);const zone=bedHabitat(x,station);if(kind?zone.sand>.12&&zone.riffle<.65:zone.moss>.23)break}const bed=groundY(x,station),zone=bedHabitat(x,station);const scale=kind?(.22+rand(i+72)*.38)*(1-zone.riffle*.55):(.09+rand(i+38)*.18)*(.6+zone.moss);this.obj.position.set(x,bed+.035,-station);this.obj.rotation.set(0,rand(i+180)*Math.PI*2,0);this.obj.scale.set(scale,scale,scale);this.obj.updateMatrix();mesh.setMatrixAt(i,this.obj.matrix);motion.setXY(i,scale,rand(i+92)*6.28)}mesh.instanceMatrix.needsUpdate=true;motion.needsUpdate=true}
 for(let i=0;i<this.covers.length;i++){const station=slot+2+i*3.4,x=center(station)+(i%2?1:-1)*(3.2+rand(i+84)*3);this.covers[i].set(x,groundY(x,station)+.19,-station)}
 for(let i=0;i<this.larvae.count;i++){const c=this.covers[i%this.covers.length];this.obj.position.copy(c);this.obj.position.y-=.11;this.obj.position.x+=(rand(i+63)-.5)*.35;this.obj.rotation.set(0,rand(i+4)*6.28,0);this.obj.scale.setScalar(.8+rand(i+17)*.7);this.obj.updateMatrix();this.larvae.setMatrixAt(i,this.obj.matrix)}this.larvae.instanceMatrix.needsUpdate=true;
 }
 if(t-this.flowTime>.5||t<this.flowTime){this.flowTime=t;const matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();for(const mesh of [this.moss,this.flora]){const flow=mesh.geometry.getAttribute('floraFlow') as T.InstancedBufferAttribute;for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);matrix.decompose(p,q,scale);const f=currentAt(p.x,-p.z,t);flow.setXY(i,f.x,-f.s)}flow.needsUpdate=true}}
 for(let i=0;i<this.adults.count;i++){const d=2+rand(i+32)*17;this.obj.position.set(center(s+d)+(rand(i+71)-.5)*9+Math.sin(t*.8+i)*.18,.05+rand(i+15)*.3+Math.sin(t*2+i)*.025,-s-d+Math.sin(t+i)*.13);this.obj.rotation.set(0,t*.4+i,0);this.obj.scale.set(.003,.0012,.009);this.obj.updateMatrix();this.adults.setMatrixAt(i,this.obj.matrix)}this.adults.instanceMatrix.needsUpdate=true;
 }
}
