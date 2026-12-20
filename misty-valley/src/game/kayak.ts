import {waterVelocityAt,riverConditions} from '../world/riverConditions';
import * as THREE from 'three/webgpu';
import {buildBoat} from './boatModel';
import {center,halfWidth} from '../world/landscape';
import {groundY} from '../world/riverProfile';
import {BuoyancyBody} from './buoyancy';
import {PaddleMotion} from './paddleMotion';
import {buildSeatedBody} from './seatedBody';
import {resolveHullContacts,type Obstacle,type ImpactKind} from './hullContacts';
import type {Assets} from '../engine/setup';
import type {Input} from './input';
const smooth=(v:number)=>{v=THREE.MathUtils.clamp(v,0,1);return v*v*(3-2*v)};
/** Fixed-step blade/hull rigid-body approximation. Blade pressure is computed
 * from its rendered trajectory relative to local water, not a drive timer. */
export class Kayak{
 impactCount=0;pushCount=0;impactCooldown=0;pushCooldown=0;
 onImpact=(kind:ImpactKind,strength:number,x:number,s:number)=>{};onScrape=(kind:ImpactKind,strength:number)=>{};onPushOff=(success:boolean)=>{};
 onHullSlap=(x:number,s:number,strength:number)=>{};onStroke=(side:number)=>{};onPaddleContact=(x:number,s:number,side:number,exit:boolean)=>{};
 flowAt=waterVelocityAt;body=new BuoyancyBody();bladeSurface=(x:number,z:number,t:number)=>this.body.surface(x,z,t);group=new THREE.Group();paddle=new THREE.Group();person:THREE.Group;paddleMotion:PaddleMotion;
 s=0;x=center(0);velocity=0;heading=0;angular=0;height=.1;heave=0;roll=0;pitch=0;cooldown=0;strokeAge=2;strokeSide=1;nextSide=1;distance=0;
 vx=0;vs=0;strokeDuration=.84;strokeDirection=1;bladeLoad=0;contactSpeed=0;
 cameraOffset=new THREE.Vector3();cameraPitch=0;cameraRoll=0;
 diagnostics={contacts:0,wetFraction:0,force:0,strokeImpulse:0,totalImpulse:0,lastStrokeImpulse:0,slip:0,turbulence:0,relativeSpeed:0,flowX:0,flowS:0,jet:0,eddy:0,flowKind:'Bend-following run'};
 private waveCooldown=0;private lastBowClearance=0;private bladeWet=false;private history=false;private previous=new THREE.Vector3();private bladePoint=new THREE.Vector3();private normal=new THREE.Vector3();private force=new THREE.Vector3();private localTip=new THREE.Vector3();private target=new THREE.Vector3();private targetQuaternion=new THREE.Quaternion();private targetEuler=new THREE.Euler();private feather=new THREE.Quaternion();private shaftAxis=new THREE.Vector3(1,0,0);private lastVelocity=0;private scrapeCooldown=0;private cameraKick=0;private cameraKickVelocity=0;private impactRoll=0;private savedX=0;private savedS=0;private samples=[.80,.95,1.075];
 constructor(scene:THREE.Scene,assets:Assets){buildBoat(this.group,this.paddle,assets);this.paddleMotion=new PaddleMotion(this.paddle);this.person=buildSeatedBody();this.group.add(this.person);scene.add(this.group)}
 get lateralVelocity(){return this.vx*Math.cos(this.heading)-this.vs*Math.sin(this.heading)}
 step(dt:number,t:number,input:Input,active:boolean,obstacles:Obstacle[]){
 dt=Math.min(.025,Math.max(.0001,dt));input.pollGamepad(dt);this.impactCooldown-=dt;this.pushCooldown-=dt;this.scrapeCooldown-=dt;this.cooldown-=dt;this.waveCooldown-=dt;this.strokeAge+=dt;
 // Preserve external reset/test velocity assignments; ordinary motion lives in world space.
 if(Math.abs(this.velocity-this.lastVelocity)>.00001){const l=this.lateralVelocity;this.vx=Math.sin(this.heading)*this.velocity+Math.cos(this.heading)*l;this.vs=Math.cos(this.heading)*this.velocity-Math.sin(this.heading)*l}
 if(Math.hypot(this.x-this.savedX,this.s-this.savedS)>2)this.history=false;
 const flow=this.flowAt(this.x,this.s,t);this.diagnostics.flowX=flow.x;this.diagnostics.flowS=flow.s;this.diagnostics.jet=flow.jet;this.diagnostics.eddy=flow.eddy;this.diagnostics.flowKind=flow.kind;this.diagnostics.turbulence=flow.turbulence;this.diagnostics.relativeSpeed=Math.hypot(this.vx-flow.x,this.vs-flow.s);
 let side=0;
 if(active&&this.cooldown<=0){
 if(input.reverse||input.forward){if(Math.abs(input.steer)>.25)side=Math.sign(input.steer);else if(input.leftStroke&&!input.rightStroke)side=1;else if(input.rightStroke&&!input.leftStroke)side=-1;else{side=this.nextSide;this.nextSide*=-1}}else if(input.leftStroke)side=1;else if(input.rightStroke)side=-1;else if(Math.abs(input.steer)>.25)side=Math.sign(input.steer);
 if(side){this.diagnostics.lastStrokeImpulse=this.diagnostics.strokeImpulse;this.diagnostics.strokeImpulse=0;this.strokeSide=side;this.nextSide=-side;this.strokeDirection=input.reverse?-1:1;const effort=input.effort;this.strokeDuration=THREE.MathUtils.clamp(.84/effort,.67,1.12)*(1+.015*Math.sin(t*1.73+side));this.strokeAge=0;this.cooldown=this.strokeDuration;this.history=false;if(this.bladeWet)this.onPaddleContact(this.bladePoint.x,-this.bladePoint.z,-side,true);this.bladeWet=false;this.onStroke(side)}
 }
 this.pose(dt,t);this.paddleMotion.constrain(this.paddle,Math.min(1,this.strokeAge/this.strokeDuration),this.strokeSide);this.syncGroup();
 let fx=0,fs=0,fy=0,torque=0,rollTorque=0;
 this.bladePoint.set(-this.strokeSide*.95,0,0).applyMatrix4(this.paddle.matrixWorld);
 const phase=this.strokeAge/this.strokeDuration;
 let immersion=0,waterX=0,waterS=0,waterY=0;
 if(phase<1)for(const u of this.samples){this.localTip.set(-this.strokeSide*u,0,0).applyMatrix4(this.paddle.matrixWorld);const surface=this.bladeSurface(this.localTip.x,this.localTip.z,t),depth=surface-this.localTip.y,bed=groundY(this.localTip.x,-this.localTip.z);if(bed>=surface-.01||this.localTip.y<bed+.01)continue;let blocked=false;for(const o of obstacles)if(this.localTip.y<(o.top??.25)&&Math.hypot(this.localTip.x-o.x,-this.localTip.z-o.s)<o.r){blocked=true;break}if(!blocked){const wetPart=smooth((depth+.025)/.08)/3;immersion+=wetPart;if(wetPart>0){const f=this.flowAt(this.localTip.x,-this.localTip.z,t);waterX+=f.x*wetPart;waterS+=f.s*wetPart;waterY+=('vertical' in f?Number(f.vertical):0)*wetPart}}}
 this.contactSpeed=this.history?Math.min(6,this.bladePoint.distanceTo(this.previous)/dt):0;
 const wet=phase<1&&immersion>(this.bladeWet?.025:.10);
 if(wet&&!this.bladeWet){this.onPaddleContact(this.bladePoint.x,-this.bladePoint.z,this.strokeSide,false);this.history=false}
 if(!wet&&this.bladeWet)this.onPaddleContact(this.bladePoint.x,-this.bladePoint.z,this.strokeSide,true);
 this.bladeWet=wet;this.bladeLoad=0;
 if(active&&wet&&this.history){
 const bf=this.flowAt(this.bladePoint.x,-this.bladePoint.z,t);
 this.force.copy(this.bladePoint).sub(this.previous).multiplyScalar(1/dt).sub(this.target.set(waterX/immersion,waterY/immersion,-waterS/immersion));
 this.force.clampLength(0,6);this.normal.set(0,1,0).applyQuaternion(this.paddle.getWorldQuaternion(this.targetQuaternion));
 const speed=this.force.dot(this.normal),pressure=-31.6*immersion*speed*Math.abs(speed)*(1-bf.turbulence*.18);
 this.force.multiplyScalar(-2.2*immersion).addScaledVector(this.normal,pressure).clampLength(0,300);
 fx=this.force.x;fs=-this.force.z;fy=THREE.MathUtils.clamp(this.force.y,-55,55);
 const rx=this.bladePoint.x-this.x-Math.sin(this.heading)*.7,rs=-this.bladePoint.z-this.s-Math.cos(this.heading)*.7;
 torque=THREE.MathUtils.clamp(rs*fx-rx*fs,-150,150);rollTorque=THREE.MathUtils.clamp((rx*Math.cos(this.heading)-rs*Math.sin(this.heading))*fy,-28,28);
 this.bladeLoad=this.force.length();this.diagnostics.strokeImpulse+=Math.hypot(fx,fs)*dt;this.diagnostics.totalImpulse+=Math.hypot(fx,fs)*dt;
 }
 this.previous.copy(this.bladePoint);this.history=true;this.diagnostics.wetFraction=immersion;this.diagnostics.force=this.bladeLoad;
 if(active){
 const sn=Math.sin(this.heading),c=Math.cos(this.heading),along=(this.vx-flow.x)*sn+(this.vs-flow.s)*c;
 const drag=-19*along-14*Math.abs(along)*along;fx+=sn*drag;fs+=c*drag;
 // Distributed cross-flow resistance at bow and stern creates yaw from shear,
 // rather than instantly translating the hull sideways with the current.
 for(const l of [-1.05,1.05]){const f=this.flowAt(this.x+sn*(l+.7),this.s+c*(l+.7),t);const lateral=(this.vx-f.x)*c-(this.vs-f.s)*sn+this.angular*l;
 const resistance=-(45*lateral+36*Math.abs(lateral)*lateral)*.5;fx+=c*resistance;fs-=sn*resistance;torque+=l*resistance;}
 // Wind pushes exposed hull at two stations. Force is relative to the hull,
 // with a small travelling gust and realistic bounded arcade-scale coefficients.
 const weather=riverConditions;if(weather.storm>0){for(const l of [-.9,1.25]){const gust=.72+.28*Math.sin(t*.53-(this.x+sn*l)*.035+(this.s+c*l)*.02);const wx=weather.windX*weather.windSpeed*gust-this.vx,ws=-weather.windZ*weather.windSpeed*gust-this.vs;const lateral=wx*c-ws*sn,forward=wx*sn+ws*c;const sideForce=THREE.MathUtils.clamp(.13*weather.storm*lateral*Math.abs(lateral),-28,28),forwardForce=THREE.MathUtils.clamp(.035*weather.storm*forward*Math.abs(forward),-8,8);fx+=c*sideForce+sn*forwardForce;fs+=-sn*sideForce+c*forwardForce;torque+=l*sideForce*.7}}
 torque-=this.angular*(18+12*Math.abs(along));
 if(input.pushOff&&this.pushCooldown<=0){this.pushCooldown=.65;let px=this.x-center(this.s),ps=0,gap=halfWidth(this.s)-Math.abs(px);px=-(Math.sign(px)||1);for(const o of obstacles){if(o.top!==undefined&&o.top<-.22)continue;const dx=this.x-o.x,ds=this.s-o.s,d=Math.hypot(dx,ds);if(d-o.r<gap){gap=d-o.r;px=dx/(d||1);ps=ds/(d||1)}}if(gap<1.45){this.vx+=px*.50;this.vs+=ps*.50;this.angular+=px*.09;this.pushCount++;this.onPushOff(true)}else this.onPushOff(false)}
 this.vx+=fx/this.body.mass*dt;this.vs+=fs/this.body.mass*dt;this.angular+=torque/115*dt;this.angular=THREE.MathUtils.clamp(this.angular,-1.2,1.2);
 const speed=Math.hypot(this.vx,this.vs);if(speed>4.8){this.vx*=4.8/speed;this.vs*=4.8/speed}
 this.heading+=this.angular*dt;this.heading=Math.atan2(Math.sin(this.heading),Math.cos(this.heading));this.x+=this.vx*dt;this.s+=this.vs*dt;
 this.diagnostics.contacts=resolveHullContacts(this,obstacles,(kind,closing,x,s)=>{const strength=Math.min(1,closing/2.5);if(this.impactCooldown<=0&&closing>.10){this.impactCooldown=.32;this.impactCount++;this.onImpact(kind,strength,x,s);this.cameraKickVelocity+=Math.min(.35,closing*.12);this.impactRoll+=Math.sign(this.angular||this.strokeSide)*strength*.035;this.body.pitchVelocity+=Math.min(.13,closing*.04)}else if(this.scrapeCooldown<=0){this.scrapeCooldown=.23;this.onScrape(kind,Math.min(.7,closing*.5+Math.hypot(this.vx,this.vs)*.08))}});
 this.distance=Math.max(this.distance,this.s);
 }
 this.velocity=this.vx*Math.sin(this.heading)+this.vs*Math.cos(this.heading);this.lastVelocity=this.velocity;this.diagnostics.slip=this.lateralVelocity;
 this.body.step(this.x,this.s,this.heading,t,dt,rollTorque,-this.body.mass*this.velocity*this.angular*.17,fy);
 this.height=this.body.height-.7*Math.sin(this.body.pitch);this.heave=this.body.verticalVelocity;this.pitch=this.body.pitch;this.roll=this.body.roll;
 const bx=this.x+Math.sin(this.heading)*2.7,bs=this.s+Math.cos(this.heading)*2.7;
 const bowClearance=this.body.surface(bx,-bs,t)-(this.body.height-1.6*Math.sin(this.pitch)-.12),closingWave=(bowClearance-this.lastBowClearance)/dt;
 if(active&&flow.jet>.25&&closingWave>.09&&bowClearance>.015&&this.waveCooldown<=0){this.waveCooldown=.40;const strength=Math.min(.7,.10+closingWave*.6+flow.turbulence*.25);this.onHullSlap(bx,bs,strength);this.cameraKickVelocity+=strength*.025}
 this.lastBowClearance=bowClearance;
 // Damped seated-body response, not uncorrelated camera noise.
 this.cameraKickVelocity+=(-95*this.cameraKick-16*this.cameraKickVelocity)*dt;this.cameraKick+=this.cameraKickVelocity*dt;this.impactRoll*=Math.exp(-dt*7);
 const lean=phase<1?Math.sin(Math.PI*THREE.MathUtils.clamp(phase,0,1)):0;
 this.cameraOffset.set(-this.strokeSide*lean*.012,lean*-.009-this.cameraKick*.12,lean*-.018);
 this.cameraPitch=lean*.012+this.cameraKick*.28;this.cameraRoll=-this.strokeSide*lean*.006+this.impactRoll;
 this.syncGroup();this.paddleMotion.update(this.paddle,Math.min(1,phase),this.strokeSide,this.bladeLoad,t);this.savedX=this.x;this.savedS=this.s;
 }
 private syncGroup(){this.group.position.set(this.x,this.height,-this.s);this.group.rotation.set(this.pitch,-this.heading,this.roll);this.group.updateMatrixWorld(true)}
 private pose(dt:number,t:number){
 const phase=Math.min(1,this.strokeAge/this.strokeDuration),side=this.strokeSide,draw=smooth((phase-.12)/.52),recover=smooth((phase-.73)/.27),immersed=smooth(phase/.18)*(1-smooth((phase-.64)/.18));
 const angle=side*(.40+.43*immersed),yaw=-side*(.24-.48*draw)*(1-recover)*this.strokeDirection;
 this.targetEuler.set(.06,yaw,angle);this.targetQuaternion.setFromEuler(this.targetEuler).multiply(this.feather.setFromAxisAngle(this.shaftAxis,1.15*immersed));
 this.localTip.set(-side*1.065,0,0).applyQuaternion(this.targetQuaternion);
 const z=this.strokeDirection>0?THREE.MathUtils.lerp(-.72,.18,draw):THREE.MathUtils.lerp(.18,-.72,draw);
 this.target.set(-side*(1.02+.018*Math.sin(phase*Math.PI)),.43-.66*immersed,z*(1-recover)-.65*recover).sub(this.localTip);
 if(phase>=1){this.targetEuler.set(.06,-.08,0);this.targetQuaternion.setFromEuler(this.targetEuler);this.target.set(0,.72,-.55)}
 const blend=1-Math.exp(-dt*32);this.paddle.position.lerp(this.target,blend);this.paddle.quaternion.slerp(this.targetQuaternion,blend);
 }
 reset(){this.body.reset();this.waveCooldown=this.lastBowClearance=0;this.height=.12;this.heave=this.pitch=this.roll=0;this.s=this.distance=0;this.x=center(0);this.velocity=this.lastVelocity=this.vx=this.vs=this.heading=this.angular=0;this.impactCooldown=this.pushCooldown=this.cooldown=0;this.strokeAge=2;this.history=this.bladeWet=false;this.cameraKick=this.cameraKickVelocity=this.impactRoll=0;this.cameraOffset.set(0,0,0);this.cameraPitch=this.cameraRoll=0;this.savedX=this.x;this.savedS=this.s;this.nextSide=1;this.bladeLoad=0;this.paddle.position.set(0,.72,-.55);this.paddle.rotation.set(.06,-.08,0);this.diagnostics.totalImpulse=this.diagnostics.strokeImpulse=0;}
}
