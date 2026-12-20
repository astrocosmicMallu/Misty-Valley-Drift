import type {Node} from 'three/webgpu';
import {cloudNoise} from './cloudNoise';
import {SUN_DIRECTION,LIVE_SUN} from '../engine/solar';
import * as THREE from 'three/webgpu';
import { positionWorld, cameraPosition, mix, color, float, vec3, sin, time, uv, vec4, uniform, texture, vec2, smoothstep } from 'three/tsl';
import { rand,center,halfWidth } from './landscape';
export class Atmosphere{
 clock=uniform(0);cloudTexture=cloudNoise();
 skyLow=uniform(new THREE.Color('#d7dedb'));skyHigh=uniform(new THREE.Color('#7495ac'));mistStrength=1;sky:THREE.Mesh;sun:THREE.Sprite;dust:THREE.InstancedMesh;mist:THREE.InstancedMesh;obj=new THREE.Object3D();
 constructor(scene:THREE.Scene){
 const skyMat=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,fog:false});
 // Analytic scattering-inspired sky; not a multi-scattering atmosphere integrator.
 const dir=positionWorld.sub(cameraPosition).normalize(),h=dir.y.max(0),mu=dir.dot(LIVE_SUN).clamp(-1,1);
 const zenith=h.pow(.38);
 const rayleigh=float(.75).mul(mu.mul(mu).add(1));
 const haze=float(1).sub(h).pow(7);
 const mie=float(.025).div(float(1.64).sub(mu.mul(1.6)).pow(1.5)).min(2.5);
 const warmth=float(1).sub(LIVE_SUN.y.smoothstep(.05,.5));
 const horizon=mix(this.skyLow,color('#e6b994'),warmth.mul(.3));
 const base=mix(horizon,this.skyHigh,zenith).mul(rayleigh.mul(.12).add(.90));
 const halo=mix(color('#fff4de'),color('#ffd49d'),warmth).mul(mie.mul(.16).add(haze.mul(.035)));
 // Two virtual cloud decks with different scales and wind velocities. World anchoring
 // retains parallax without letting the finite sky sphere clip distant mountains.
 const wind=vec2(this.clock.mul(.000011),this.clock.mul(-.000004));
 const p=dir.xz.div(h.add(.13)).mul(.24).add(cameraPosition.xz.mul(.000025)).add(wind);
 const n=(q:Node<'vec2'>)=>texture(this.cloudTexture,q).r;
 const warp=vec2(n(p.mul(.57)),n(p.mul(.57).add(vec2(.37,.61)))).sub(.5).mul(.10);
 const q=p.add(warp);
 const field=n(q).mul(.72).add(n(q.mul(2.71)).mul(.20)).add(n(q.mul(7.3)).mul(.08));
 const density=smoothstep(.49,.66,field);
 const forward=n(q.add(LIVE_SUN.xz.mul(.018))).mul(.8).add(n(q.mul(2.71).add(LIVE_SUN.xz.mul(.035))).mul(.2));
 const edge=field.sub(forward).mul(9).clamp(0,1);
 const thickness=density.mul(1.9),transmittance=thickness.negate().exp();
 const shadow=mix(color('#8595a7'),color('#a29389'),warmth.mul(.45));
 const lit=mix(color('#fff8ec'),color('#ffd4a1'),warmth.mul(.6));
 const cloudColor=mix(shadow,lit,edge.mul(.65).add(float(1).sub(density).mul(.28)).add(.22).clamp(0,1)).add(lit.mul(edge.mul(mu.max(0).pow(12)).mul(.45)));
 const highP=dir.xz.div(h.add(.20)).mul(vec2(.16,.72)).add(cameraPosition.xz.mul(.000009)).add(wind.mul(1.6));
 const wisps=smoothstep(.55,.74,n(highP).mul(.75).add(n(highP.mul(vec2(2,5))).mul(.25))).mul(.32);
 const horizonFade=smoothstep(.015,.16,h);
 const clear=base.add(halo);
 const cirrus=mix(clear,lit,wisps.mul(horizonFade));
 const clouds=mix(cirrus,cloudColor,float(1).sub(transmittance).mul(horizonFade));
 // Angular solar diameter approximately 0.53 degrees, attenuated through cloud.
 const disk=smoothstep(.999986,.999991,mu).mul(12).mul(float(1).sub(density.mul(horizonFade).mul(.98))).mul(float(1).sub(wisps));
 skyMat.colorNode=clouds.add(lit.mul(disk));

 this.sky=new THREE.Mesh(new THREE.SphereGeometry(580,32,16),skyMat);this.sky.renderOrder=-10;scene.add(this.sky);
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;const gr=ctx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,241,190,0.42)');gr.addColorStop(.15,'rgba(255,227,154,0.21)');gr.addColorStop(1,'rgba(255,224,170,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);const tex=new THREE.CanvasTexture(c);this.sun=new THREE.Sprite(new THREE.SpriteNodeMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));this.sun.position.copy(SUN_DIRECTION).multiplyScalar(450);this.sun.scale.set(98,98,1);this.sun.visible=false;scene.add(this.sun);
 const dm=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});dm.colorNode=color('#f1dfab');dm.opacityNode=float(.5).mul(float(1).sub(uv().sub(.5).length().mul(2)).max(0));this.dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(.035,.035),dm,160);this.dust.frustumCulled=false;scene.add(this.dust);
 const mistM=new THREE.MeshBasicNodeMaterial({map:tex,transparent:true,opacity:.075,depthWrite:false,color:0xc2d1d0,side:THREE.DoubleSide});this.mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(22,4),mistM,24);this.mist.frustumCulled=false;scene.add(this.mist);
 }
 update(s:number,t:number,camera:THREE.Camera){this.clock.value=t;(this.mist.material as THREE.Material & {opacity:number}).opacity=.075*this.mistStrength;this.sky.position.set(center(s),0,-s);this.sun.position.copy(SUN_DIRECTION).multiplyScalar(450).add(new THREE.Vector3(center(s),0,-s));for(let i=0;i<160;i++){const d=rand(i+2)*150-25;this.obj.position.set(center(s+d)+(rand(i)-.5)*42+Math.sin(t*.13+i)*2,.4+rand(i+6)*9,-s-d+Math.cos(t*.1+i)*2);this.obj.quaternion.copy(camera.quaternion);this.obj.scale.setScalar(.65+rand(i+8)*1.2);this.obj.updateMatrix();this.dust.setMatrixAt(i,this.obj.matrix)}this.dust.instanceMatrix.needsUpdate=true;
 for(let i=0;i<24;i++){const d=20+rand(i+220)*250;this.obj.position.set(center(s+d)+(i%2?1:-1)*(halfWidth(s+d)+rand(i+111)*4)+Math.sin(t*.04+i)*3,.6+rand(i+44)*1.1,-s-d);this.obj.quaternion.copy(camera.quaternion);this.obj.scale.set(1+rand(i)*1.7,.6+rand(i+19),1);this.obj.updateMatrix();this.mist.setMatrixAt(i,this.obj.matrix)}this.mist.instanceMatrix.needsUpdate=true}
}
