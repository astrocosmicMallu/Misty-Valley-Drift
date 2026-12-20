import {FlowCues} from './flowCues';
import {SUN_DIRECTION,LIVE_SUN} from '../engine/solar';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three/webgpu';
import { positionWorld,positionLocal,sin,cos,vec2,vec3,uniform,texture,screenUV,viewportOpaqueMipTexture,viewportLinearDepth,linearDepth,cameraFar,cameraPosition,mix,reflector,float,vec4 } from 'three/tsl';
import {SurfaceCrests} from './surfaceCrests';
import type { Assets } from '../engine/setup';

/** Dielectric water: integrable wind-wave normals, optical path absorption and
 * real scene reflection. No blue base colour and no stone texture used as waves. */
export class RiverWater{
 flowCues:FlowCues;patch:THREE.Mesh;crests:SurfaceCrests;speed=uniform(0);heading=uniform(0);ripples=Array.from({length:6},()=>uniform(new THREE.Vector4(0,0,-100,0)));visibleRipples=Array.from({length:16},()=>new THREE.Vector4(0,0,-100,0));visibleIndex=0;rippleIndex=0;contactCount=0;clock=uniform(0);mesh:THREE.Mesh;boat=uniform(new THREE.Vector2());stroke=uniform(new THREE.Vector3(0,0,-100));
 constructor(scene:THREE.Scene,a:Assets,mobile:boolean){
 this.flowCues=new FlowCues(scene,mobile);this.crests=new SurfaceCrests(scene);const time=this.clock;const material=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:true,side:THREE.FrontSide});
 const reflection=reflector({resolutionScale:mobile?.45:.85,bounces:false,generateMipmaps:true});
 const wp=positionWorld.xz;
 // Random-phase spectral normal field, advected in two incommensurate directions.
 const detailA=texture(a['water-normal'],wp.mul(.115).add(vec2(time.mul(.006),time.mul(.021)))).xy.mul(2).sub(1);
 const detailB=texture(a['water-normal'],vec2(wp.y,wp.x.negate()).mul(.29).add(vec2(time.mul(-.009),time.mul(.013)))).xy.mul(2).sub(1);
 const p1=wp.x.mul(1.7).add(wp.y.mul(.65)).sub(time.mul(.8));
 const p2=wp.x.mul(-.83).add(wp.y.mul(2.15)).sub(time.mul(1.15));
 const p3=wp.x.mul(4.9).add(wp.y.mul(3.2)).sub(time.mul(1.9));
 const longSlope=vec2(cos(p1).mul(.0085).add(cos(p2).mul(-.0034)),cos(p1).mul(.0032).add(cos(p2).mul(.0088))).add(vec2(cos(p3).mul(.002),cos(p3).mul(.0013)));
 const fromBoat=wp.sub(this.boat);const forward=vec2(sin(this.heading),cos(this.heading).negate());const lateral=vec2(cos(this.heading),sin(this.heading));
 const behind=fromBoat.dot(forward).negate().add(3.45);const across=fromBoat.dot(lateral);const drive=this.speed.abs().smoothstep(.08,1.8);
 const back=behind.max(0);const arm=across.abs().sub(back.mul(.27).add(.08)).abs();const wakeEnvelope=back.smoothstep(-.2,.7).mul(back.mul(-.18).exp()).mul(arm.mul(-4).exp()).mul(drive);
 const wake=sin(across.abs().mul(15).sub(back.mul(4.5)).sub(time.mul(3.6))).mul(wakeEnvelope).mul(.22);
 const bowD=fromBoat.sub(forward.mul(3.45)).length();const bow=sin(bowD.mul(11).sub(time.mul(5))).mul(bowD.mul(-1.4).exp()).mul(drive).mul(.09);
 let rippleSlope=vec2(0,0).add(0);let crest=float(0).add(0);let rippleHeight=float(0).add(0);
 for(const event of this.ripples){const delta=wp.sub(event.xy);const radius=delta.length().max(.025);const age=time.sub(event.z).max(0);const front=radius.sub(age.mul(1.1));const envelope=front.mul(front).mul(-3.5).exp().mul(age.mul(-.38).exp()).mul(event.w).mul(age.smoothstep(0,.05));const wave=sin(front.mul(16)).mul(envelope);rippleSlope=rippleSlope.add(delta.div(radius).mul(wave).mul(.16));crest=crest.add(wave.abs().pow(5).mul(.12));rippleHeight=rippleHeight.add(wave.mul(.028));}
 const k=2*Math.PI/6;const shortP=wp.x.mul(4*k).add(wp.y.mul(3*k)).sub(time.mul(.9)),shortQ=wp.x.mul(-3*k).add(wp.y.mul(7*k)).sub(time.mul(1.3)),shortR=wp.x.mul(9*k).add(wp.y.mul(-5*k)).add(time.mul(1.9));
 const shortHeight=sin(shortP).mul(.014).add(sin(shortQ).mul(.010)).add(sin(shortR).mul(.006));
 const shortSlope=vec2(cos(shortP).mul(.014*4*k).add(cos(shortQ).mul(-.01*3*k)).add(cos(shortR).mul(.006*9*k)),cos(shortP).mul(.014*3*k).add(cos(shortQ).mul(.01*7*k)).add(cos(shortR).mul(-.006*5*k)));
 const flowS=wp.y.negate();const flowX=sin(flowS.mul(.013)).mul(14).add(sin(flowS.mul(.032)).mul(4));
 const flowU=wp.x.sub(flowX).div(sin(flowS.mul(.021)).mul(2).add(11.5).sub(cos(flowS.mul(.025).sub(1.3)).mul(.5).add(.5).pow(8).mul(2.2)));
 const chute=cos(flowS.mul(.025).sub(1.3)).mul(.5).add(.5).pow(8).mul(flowU.sub(sin(flowS.mul(.018)).mul(.10)).div(.32).pow(2).negate().exp());
 const flowSlope=vec2(sin(wp.x.mul(13).add(wp.y.mul(7)).sub(time.mul(5))).mul(.027),cos(wp.y.mul(19).sub(time.mul(7))).mul(.042)).mul(chute);
 const slope=flowSlope.add(detailA.mul(.12)).add(detailB.mul(.055)).add(longSlope).add(shortSlope).add(lateral.mul(wake)).add(forward.mul(wake.mul(.32).add(bow))).add(rippleSlope);
 const normal=vec3(slope.x,1,slope.y).normalize();const view=cameraPosition.sub(positionWorld).normalize();const ndv=view.dot(normal).clamp(.001,1);
 // Schlick approximation at IOR 1.333: F0 = ((1 - 1.333) / (1 + 1.333))².
 const fresnel=float(.02037).add(float(.97963).mul(float(1).sub(ndv).pow(5)));
 const opticalPath=viewportLinearDepth.sub(linearDepth()).mul(cameraFar).max(0).min(35);
 const edgeFade=screenUV.x.mul(screenUV.y).mul(screenUV.oneMinus().x).mul(screenUV.oneMinus().y).mul(60).clamp();
 const refractionUV=screenUV.add(slope.mul(.025).mul(edgeFade)).clamp(.002,.998);
 const refracted=viewportOpaqueMipTexture(refractionUV,float(0)) as unknown as ReturnType<typeof vec4>;
 // Slightly tannin-rich alpine water: red attenuates first, not luminous cyan.
 const extinction=vec3(.18,.075,.105);const transmittance=extinction.mul(opticalPath).negate().exp();
 const inScatter=vec3(.012,.027,.021).mul(vec3(1).sub(transmittance));
 const transmission=refracted.rgb.mul(transmittance).add(inScatter);
 reflection.uvNode=screenUV.flipX().add(vec2(slope.x.negate(),slope.y).mul(.065).mul(edgeFade)).clamp(.002,.998);
 // Small solar source and multi-scale slopes produce a narrow moving glint train.
 const sunDir=LIVE_SUN;const r=view.negate().reflect(normal);
 const solar=r.dot(sunDir).max(0).pow(2200).mul(6);
 const grazingSheen=r.dot(sunDir).max(0).pow(95).mul(.028);
 const surface=mix(transmission,reflection.rgb,fresnel).add(vec3(1,.89,.69).mul(solar.add(grazingSheen)));
 material.colorNode=surface.add(vec3(.26,.3,.27).mul(crest.add(wakeEnvelope.mul(.065))));
 const height=sin(positionWorld.x.mul(.62).add(positionWorld.z.mul(.29)).add(time.mul(.55))).mul(.009).add(sin(positionWorld.z.mul(1.7).sub(time.mul(.9))).mul(.003));
 const hullWave=sin(across.abs().mul(5).sub(back.mul(2)).sub(time.mul(2.6))).mul(wakeEnvelope).mul(.025);material.positionNode=positionLocal.add(vec3(0,0,height.add(hullWave).add(shortHeight).add(rippleHeight)));
 // A fine near-boat surface is necessary: the old ~2m grid could not
 // geometrically resolve sub-metre paddle waves. Coarse outer strips leave a
 // real opening (no coplanar overdraw) for a 20 x 32m moving water patch.
 const strips:THREE.BufferGeometry[]=[];const plane=(w:number,h:number,x:number,y:number,sx:number,sy:number)=>{const g=new THREE.PlaneGeometry(w,h,sx,sy);g.translate(x,y,0);strips.push(g)};
 plane(112.5,480,-66.25,0,28,100);plane(112.5,480,66.25,0,28,100);plane(20,98,0,-191,10,35);plane(20,350,0,65,10,100);
 const outer=mergeGeometries(strips)!;strips.forEach(g=>g.dispose());this.mesh=new THREE.Mesh(outer,material);this.mesh.rotation.x=-Math.PI/2;this.mesh.position.set(0,0,-130);this.mesh.renderOrder=2;this.mesh.add(reflection.target);scene.add(this.mesh);
 this.patch=new THREE.Mesh(new THREE.PlaneGeometry(20,32,mobile?96:160,mobile?160:256),material);this.patch.rotation.x=-Math.PI/2;this.patch.position.set(0,0,-4);this.patch.renderOrder=2;this.patch.name='Resolved near-field water waves';scene.add(this.patch);

 }
 update(x:number,s:number,t:number,speed=0,heading=0){this.flowCues.update(x,s,t);this.mesh.position.set(x,0,-s-130);this.patch.position.set(x,0,-s-4);this.boat.value.set(x,-s);this.clock.value=t;this.speed.value=speed;this.heading.value=heading;this.crests.update(t,x,s,speed,heading,this.visibleRipples,this.ripples.map(e=>e.value))}
 splash(x:number,s:number,t:number,exit=false){this.stroke.value.set(x,-s,t);this.visibleRipples[this.visibleIndex].set(x,-s,t,exit?.45:1);this.visibleIndex=(this.visibleIndex+1)%this.visibleRipples.length;this.ripples[this.rippleIndex].value.set(x,-s,t,exit?.45:1);this.rippleIndex=(this.rippleIndex+1)%this.ripples.length;this.contactCount++}
}
