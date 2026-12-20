import * as T from 'three/webgpu';
import {cameraPosition,cameraViewMatrix,cameraProjectionMatrix,instanceIndex,positionGeometry,uv,vec3,vec4,sin,uniform} from 'three/tsl';
/** Camera-centred GPU streaks: varied speeds, phases, lengths and soft tapered
 * opacity. Positions wrap without uploading vertex buffers every frame. */
export class Rainfall {
 readonly clock=uniform(0);readonly density=uniform(0);readonly wind=uniform(new T.Vector2());readonly mesh:T.InstancedMesh;readonly maximum:number;
 constructor(scene:T.Scene,mobile:boolean){this.maximum=mobile?700:1500;const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});m.forceSinglePass=true;const id=instanceIndex.toFloat(),hash=(n:number)=>sin(id.mul(n).add(n)).mul(43758.5453).fract();const a=hash(12.9898),b=hash(78.233),c=hash(35.719),d=hash(91.17),t=this.clock;
 const x=a.add(t.mul(this.wind.x).mul(.001)).fract().sub(.5).mul(28),z=c.add(t.mul(this.wind.y).mul(.001)).fract().sub(.5).mul(28),y=b.sub(t.mul(.40).mul(d.mul(.45).add(.75))).fract().mul(15).sub(4);
 const view=cameraViewMatrix.mul(vec4(cameraPosition.add(vec3(x,y,z)),1)),viewWind=cameraViewMatrix.mul(vec4(this.wind.x,0,this.wind.y,0));const width=positionGeometry.x.mul(d.mul(.7).add(.65)).add(positionGeometry.y.mul(viewWind.x).mul(.015));const height=positionGeometry.y.mul(d.mul(.9).add(.55));m.vertexNode=cameraProjectionMatrix.mul(view.add(vec4(width,height,0,0)));
 const p=uv().sub(.5);const taper=p.x.abs().mul(2).smoothstep(.25,1).oneMinus().mul(p.y.abs().mul(2).smoothstep(.18,1).oneMinus());const aboveSurface=cameraPosition.y.add(y).smoothstep(-.15,.45);m.opacityNode=taper.mul(aboveSurface).mul(this.density).mul(d.mul(.25).add(.24)).mul(1.45).min(.8);m.colorNode=vec3(.68,.77,.83);
 this.mesh=new T.InstancedMesh(new T.PlaneGeometry(.045,.50),m,this.maximum);this.mesh.name='Optional rain droplets';this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.renderOrder=3;scene.add(this.mesh)}
 update(t:number,density:number,wind:T.Vector2){this.clock.value=t;this.density.value=Math.max(0,Math.min(1,density));this.wind.value.copy(wind);this.mesh.count=Math.ceil(this.maximum*this.density.value);this.mesh.visible=density>.015}
}
