import {vec4} from 'three/tsl';
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {positionGeometry,positionLocal,positionWorld,attribute,vec3,mix,color,texture,uv} from 'three/tsl';
import {center,halfWidth,groundY,rand} from './riverProfile';
import {underwaterCaustic} from './riverLighting';
import type {Assets} from '../engine/setup';
/** Exposed cut-bank roots are a separate near-water layer, not edits to any
 * approved tree model, trunk, crown, density or placement. */
export class BankRoots{
 mesh:T.InstancedMesh;private slot=Infinity;private obj=new T.Object3D();
 constructor(scene:T.Scene,a:Assets,mobile:boolean){
 const parts:T.BufferGeometry[]=[];for(let branch=0;branch<9;branch++){const side=branch%2?1:-1,spread=(branch/9)*.65,points=[];for(let j=0;j<6;j++){const t=j/5;points.push(new T.Vector3(t*1.5,Math.sin(t*Math.PI)*(.08+branch*.005),side*spread*t+Math.sin(t*5+branch)*.035))}parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),14,branch<2?.035:.009+branch*.001,5,false))}
 const geometry=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());const n=mobile?20:36;geometry.setAttribute('rootDrop',new T.InstancedBufferAttribute(new Float32Array(n),1));
 const m=new T.MeshStandardNodeMaterial({roughness:.85});const wet=positionWorld.y.smoothstep(-.10,.35),moss=texture(a['ground-color'],positionWorld.xz.mul(1.9)).g.smoothstep(.25,.65).mul(positionWorld.y.smoothstep(-.3,.15)).mul(positionWorld.y.smoothstep(.7,1.3).oneMinus());
 m.colorNode=vec4(mix(texture(a['bark-color'],uv().mul(vec3(2,1,1).xy)).rgb.mul(mix(color('#3b3021'),color('#a58c62'),wet)),color('#506c2c'),moss.mul(.55)).mul(underwaterCaustic(scene)),1);m.roughnessNode=mix(wet.mul(.55).add(.27),wet.mul(.25).add(.68),moss);
 m.positionNode=positionLocal.add(vec3(0,positionGeometry.x.div(1.5).clamp(0,1).pow(.9).mul(attribute('rootDrop','float')).negate(),0));
 this.mesh=new T.InstancedMesh(geometry,m,n);this.mesh.name='Exposed cut-bank submerged root networks';this.mesh.frustumCulled=false;this.mesh.receiveShadow=true;this.mesh.castShadow=true;scene.add(this.mesh);
 }
 update(s:number){const slot=Math.floor(s/48)*48;if(slot===this.slot)return;this.slot=slot;const drops=this.mesh.geometry.getAttribute('rootDrop') as T.InstancedBufferAttribute;for(let i=0;i<this.mesh.count;i++){const st=slot-20+rand(i+971)*145,side=i%2?1:-1,x=center(st)+side*(halfWidth(st)+.06),base=groundY(x,st)+.025,drop=base-groundY(x-side*1.5,st)-.025;this.obj.position.set(x,base,-st);this.obj.rotation.set(0,side>0?Math.PI:0,0);this.obj.scale.set(1,.85+rand(i+523)*.3,.7+rand(i+635)*.6);this.obj.updateMatrix();this.mesh.setMatrixAt(i,this.obj.matrix);drops.setX(i,Math.max(0,drop))}drops.needsUpdate=true;this.mesh.instanceMatrix.needsUpdate=true}
}
