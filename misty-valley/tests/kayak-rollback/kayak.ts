import {currentAt} from '../world/current';
import * as THREE from 'three/webgpu';
import { buildBoat } from './boatModel';
import { center,halfWidth } from '../world/landscape';
import { BuoyancyBody } from './buoyancy';
import type {Assets} from '../engine/setup';
import type { Input } from './input';
export class Kayak{
 impactCount=0;pushCount=0;impactCooldown=0;pushCooldown=0;onImpact=(kind:'rock'|'log',strength:number,x:number,s:number)=>{};onPushOff=(success:boolean)=>{};body=new BuoyancyBody();group=new THREE.Group();paddle=new THREE.Group();s=0;x=center(0);velocity=0;heading=0;angular=0;height=.1;heave=0;roll=0;pitch=0;cooldown=0;strokeAge=2;strokeSide=1;nextSide=1;distance=0;onStroke=(side:number)=>{};onPaddleContact=(x:number,s:number,side:number,exit:boolean)=>{};private bladeWet=false;private bladePoint=new THREE.Vector3();
 constructor(scene:THREE.Scene,assets:Assets){buildBoat(this.group,this.paddle,assets);scene.add(this.group)}

 step(dt:number,t:number,input:Input,active:boolean,obstacles:{x:number,s:number,r:number,kind?:'rock'|'log',top?:number}[]){
 input.pollGamepad(dt);this.impactCooldown-=dt;this.pushCooldown-=dt;this.cooldown-=dt;this.strokeAge+=dt;let side=0;if(active&&this.cooldown<=0){if(input.forward){side=this.nextSide;this.nextSide*=-1}else if(input.leftStroke)side=1;else if(input.rightStroke)side=-1;if(side){this.strokeSide=side;this.bladeWet=false;this.strokeAge=0;this.cooldown=.68;this.onStroke(side)}}
 const drivePhase=this.strokeAge/.56;const drive=drivePhase<1?200*Math.sin(drivePhase*Math.PI)**2:0;
 if(active){this.angular+=input.steer*dt*.65;if(input.pushOff&&this.pushCooldown<=0){this.pushCooldown=.65;let px=this.x-center(this.s),ps=0,nearest=halfWidth(this.s)-Math.abs(px);px=-(Math.sign(px)||1);for(const o of obstacles){if(o.top!==undefined&&o.top<-.35)continue;const dx=this.x-o.x,ds=this.s-o.s,d=Math.hypot(dx,ds),gap=d-o.r;if(gap<nearest){nearest=gap;px=dx/(d||1);ps=ds/(d||1)}}if(nearest<1.45){this.x+=px*.28;this.s+=ps*.28;this.angular+=px*.22;this.velocity+=Math.sin(this.heading)*px*.35+Math.cos(this.heading)*ps*.35;this.pushCount++;this.strokeSide=px>0?1:-1;this.strokeAge=.18;this.onPushOff(true)}else this.onPushOff(false)}this.velocity+=drive/this.body.mass*dt;this.angular+=this.strokeSide*drive*.26/90*dt;const deriv=(center(this.s+1)-center(this.s-1))*.5;const target=Math.atan(deriv);this.angular+=(target-this.heading)*.1*dt;this.angular*=Math.exp(-dt*2.5);this.heading+=this.angular*dt;this.heading=Math.max(-.95,Math.min(.95,this.heading));const flow=currentAt(this.x,this.s,t);const along=flow.x*Math.sin(this.heading)+flow.s*Math.cos(this.heading);const relative=this.velocity-along;const dragForce=-25*relative-13*Math.abs(relative)*relative-(input.reverse?110:0);this.velocity+=dragForce/this.body.mass*dt;this.velocity=Math.max(-.75,Math.min(3.6,this.velocity));this.s+=Math.cos(this.heading)*this.velocity*dt;this.x+=Math.sin(this.heading)*this.velocity*dt;const lateral=flow.x*Math.cos(this.heading)-flow.s*Math.sin(this.heading);this.x+=lateral*Math.cos(this.heading)*dt;this.s-=lateral*Math.sin(this.heading)*dt;this.distance=Math.max(this.distance,this.s);
 const hw=halfWidth(this.s)-1;const c=center(this.s);if(Math.abs(this.x-c)>hw){this.x=c+Math.sign(this.x-c)*hw;this.velocity*=.97;this.angular-=Math.sign(this.x-c)*dt*.2}
 for(const o of obstacles){if(o.top!==undefined&&o.top<-.22)continue;const dx=this.x-o.x,dz=this.s-o.s;const r=o.r+.45;const l=Math.hypot(dx,dz);if(l<r){const closing=Math.max(0,-(Math.sin(this.heading)*dx+Math.cos(this.heading)*dz)/(l||1)*this.velocity);if(this.impactCooldown<=0&&closing>.08){this.impactCooldown=.4;this.impactCount++;this.onImpact(o.kind||'rock',Math.min(1,closing/2),o.x+dx/(l||1)*o.r,o.s+dz/(l||1)*o.r)}this.x+=dx/(l||1)*(r-l)*.4;this.s+=dz/(l||1)*(r-l)*.4;this.velocity*=.98;this.angular+=Math.sign(dx)*dt*.3}}
 }
 this.body.step(this.x,this.s,this.heading,t,dt,active?this.strokeSide*drive*.022:0,-this.body.mass*this.velocity*this.angular*.17);
 this.height=this.body.height-.7*Math.sin(this.body.pitch);this.heave=this.body.verticalVelocity;this.pitch=this.body.pitch;this.roll=this.body.roll;
 this.group.position.set(this.x,this.height,-this.s);this.group.rotation.set(this.pitch,-this.heading,this.roll);
 // Explicit catch / draw / extraction / aerial return. Blade target stays
 // outside the gunwale; the shaft is solved from it, not swung through the deck.
 const phase=Math.min(1,this.strokeAge/.68),sideNow=this.strokeSide;
 const smooth=(v:number)=>{v=THREE.MathUtils.clamp(v,0,1);return v*v*(3-2*v)};
 const draw=smooth((phase-.10)/.57),recover=smooth((phase-.74)/.26);
 const immersed=smooth(phase/.16)*(1-smooth((phase-.65)/.16));
 const angle=sideNow*(.46+.39*immersed);
 this.paddle.rotation.set(.10*(draw-.5),sideNow*(.30-.55*draw)*(1-recover),angle);
 this.paddle.quaternion.normalize();
 const tipLocal=new THREE.Vector3(-sideNow*1.065,0,0).applyQuaternion(this.paddle.quaternion);
 const target=new THREE.Vector3(-sideNow*(1.02+.045*Math.sin(phase*Math.PI)),.42-.64*immersed,THREE.MathUtils.lerp(-1.12,.05,draw)*(1-recover)-1.12*recover);
 if(this.strokeAge>=.68){this.paddle.rotation.set(.06,-.08,0);this.paddle.position.set(0,.72,-.72)}
 else this.paddle.position.copy(target).sub(tipLocal);
 this.group.updateMatrixWorld(true);this.bladePoint.set(-sideNow*1.065,0,0).applyMatrix4(this.paddle.matrixWorld);
 const wet=this.strokeAge<.68&&this.bladePoint.y<this.body.surface(this.bladePoint.x,this.bladePoint.z,t)+.018;
 if(wet&&!this.bladeWet)this.onPaddleContact(this.bladePoint.x,-this.bladePoint.z,this.strokeSide,false);
 if(!wet&&this.bladeWet)this.onPaddleContact(this.bladePoint.x,-this.bladePoint.z,this.strokeSide,true);
 this.bladeWet=wet;

 }
 reset(){this.body.reset();this.height=.12;this.heave=this.pitch=this.roll=0;this.s=this.distance=0;this.x=center(0);this.velocity=this.heading=this.angular=0;this.impactCooldown=this.pushCooldown=0;this.strokeAge=2}
}
