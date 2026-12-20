import * as T from 'three/webgpu';
import {billboarding,cameraPosition,instanceIndex,uv,vec3,sin,uniform,mix,color,normalWorld,positionWorld,float} from 'three/tsl';
import type {Landscape} from './landscape';

/** Lazy snow material variants, shared scalar only. Baseline materials and
 * geometry are put back unchanged when snow melts or the feature is disabled. */
export class SnowCover {
 readonly amount=uniform(0);private active=false;private entries:{mesh:T.Mesh;original:T.MeshStandardNodeMaterial;snow:T.MeshStandardNodeMaterial}[]=[];
 constructor(private land:Landscape){}
 show(){if(this.active)return;if(!this.entries.length){const l=this.land;const targets:[T.Mesh,boolean,boolean][]=[[l.terrain,false,true],[l.rocks,false,true],[l.pebbles,false,true],[l.trees,true,false],[l.birches.crown,true,false],[l.birches.trunks,false,true],[l.grass,true,false],[l.ferns,true,false],[l.riparian.willows,true,false],[l.riparian.sedges,true,false]];
 for(const [mesh,leaf,aboveWater] of targets){const original=mesh.material as T.MeshStandardNodeMaterial;if(!original?.isNodeMaterial||!original.colorNode)continue;const snow=original.clone();let mask=normalWorld.y.smoothstep(.32,.8);if(leaf)mask=mask.max(uv().y.smoothstep(.50,.97).mul(.62));if(aboveWater)mask=mask.mul(positionWorld.y.smoothstep(.03,.4));const grain=sin(positionWorld.x.mul(3.1).add(positionWorld.z.mul(2.3))).mul(.025).add(.94);snow.colorNode=mix(vec3(original.colorNode as T.Node<'vec3'>),color('#dce7e9').mul(grain),mask.mul(this.amount).mul(.90));snow.needsUpdate=true;this.entries.push({mesh,original,snow})}}
 for(const e of this.entries)e.mesh.material=e.snow;this.active=true}
 hide(){if(!this.active)return;for(const e of this.entries)if(e.mesh.material===e.snow)e.mesh.material=e.original;this.active=false;this.amount.value=0}
}

/** GPU animation of a capped camera-centered box. Each instanced billboard is
 * deterministic and wraps without per-frame buffer or matrix uploads. */
export class FallingSnow {
 readonly clock=uniform(0);readonly density=uniform(0);readonly wind=uniform(new T.Vector2());readonly mesh:T.InstancedMesh;
 constructor(scene:T.Scene,mobile:boolean){const material=new T.MeshBasicNodeMaterial({color:0xe9f3ff,transparent:true,depthWrite:false,side:T.DoubleSide});const id=instanceIndex.toFloat();const hash=(n:number)=>sin(id.mul(n).add(n)).mul(43758.5453).fract();const a=hash(12.9898),b=hash(78.233),c=hash(35.719),d=hash(91.17);const t=this.clock;const x=a.add(t.mul(this.wind.x).mul(.001)).fract().sub(.5).mul(30).add(sin(t.mul(.47).add(id)).mul(.38));const y=b.sub(t.mul(.035).mul(d.mul(.45).add(.7))).fract().mul(18).sub(6);const z=c.add(t.mul(this.wind.y).mul(.001)).fract().sub(.5).mul(30).add(sin(t.mul(.31).add(id.mul(.1))).mul(.3));material.vertexNode=billboarding({position:cameraPosition.add(vec3(x,y,z)),horizontal:true,vertical:true});const r=uv().sub(.5).length();const sparkle=sin(t.mul(.75).add(id.mul(4))).mul(.08).add(.87);material.opacityNode=r.smoothstep(.20,.5).oneMinus().mul(this.density).mul(sparkle);material.colorNode=mix(color('#c9d9e9'),color('#ffffff'),d);this.mesh=new T.InstancedMesh(new T.PlaneGeometry(.10,.10),material,mobile?650:1400);this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.name='Optional GPU snowflakes';this.mesh.renderOrder=2;scene.add(this.mesh)}
 update(t:number,density:number,wind?:T.Vector2){this.clock.value=t;if(wind)this.wind.value.copy(wind);this.density.value=Math.min(1,Math.max(0,density));this.mesh.visible=density>.015}
}
