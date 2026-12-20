import {dayLight,moonDirection,moonRadiance} from '../engine/celestial';
import {LocalWater} from './localWater';
import {SURFACE_WAVES,spectrumHeight} from './waveField';
import type {FlowObstacle} from './current';
import {FlowCues} from './flowCues';
import {SUN_DIRECTION,LIVE_SUN} from '../engine/solar';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three/webgpu';
import { positionWorld,positionLocal,sin,cos,vec2,vec3,uniform,texture,screenUV,viewportOpaqueMipTexture,viewportDepthTexture,viewportLinearDepth,linearDepth,cameraFar,cameraPosition,mix,reflector,float,vec4 } from 'three/tsl';
import {SurfaceCrests} from './surfaceCrests';
import type { Assets } from '../engine/setup';

/** Dielectric water: integrable wind-wave normals, optical path absorption and
 * real scene reflection. No blue base colour and no stone texture used as waves. */
export class RiverWater{
 local:LocalWater;private obstacles:readonly FlowObstacle[]=[];localOrigin=uniform(new THREE.Vector2());solarRadiance=uniform(new THREE.Color(1,.89,.69));private sunlight:THREE.DirectionalLight|undefined;
 flowCues:FlowCues;patch:THREE.Mesh;crests:SurfaceCrests;speed=uniform(0);heading=uniform(0);ripples=Array.from({length:6},()=>uniform(new THREE.Vector4(0,0,-100,0)));visibleRipples=Array.from({length:16},()=>new THREE.Vector4(0,0,-100,0));visibleIndex=0;rippleIndex=0;contactCount=0;clock=uniform(0);mesh:THREE.Mesh;boat=uniform(new THREE.Vector2());stroke=uniform(new THREE.Vector3(0,0,-100));
 constructor(scene:THREE.Scene,a:Assets,mobile:boolean){
 this.local=new LocalWater(mobile);this.sunlight=scene.children.find(o=>(o as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight|undefined;scene.userData.riverWater=this;
 this.flowCues=new FlowCues(scene,mobile);this.crests=new SurfaceCrests(scene);this.crests.surfaceHeight=(x,z,t)=>this.surfaceHeightAt(x,z,t);const time=this.clock;const material=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:true,side:THREE.FrontSide});
 const reflection=reflector({resolutionScale:mobile?.45:.85,bounces:false,generateMipmaps:true});
 const wp=positionWorld.xz;
 // Random-phase spectral normal field, advected in two incommensurate directions.
 const detailA=texture(a['water-normal'],wp.mul(.115).add(vec2(time.mul(.006),time.mul(.021)))).xy.mul(2).sub(1);
 const detailB=texture(a['water-normal'],vec2(wp.y,wp.x.negate()).mul(.29).add(vec2(time.mul(-.009),time.mul(.013)))).xy.mul(2).sub(1);
 // Analytic gradients of exactly the same resolved spectrum used by geometry.
 let resolvedHeight=float(0).add(0),resolvedSlope=vec2(0,0).add(0);
 for(const [amplitude,kx,kz,omega,phase] of SURFACE_WAVES){const p=wp.x.mul(kx).add(wp.y.mul(kz)).add(time.mul(omega)).add(phase);resolvedHeight=resolvedHeight.add(sin(p).mul(amplitude));resolvedSlope=resolvedSlope.add(vec2(kx,kz).mul(cos(p).mul(amplitude)))}
 const localUV=wp.sub(this.localOrigin).div(vec2(20,32));
 const localEdge=localUV.x.smoothstep(0,.05).mul(localUV.y.smoothstep(0,.05)).mul(localUV.x.oneMinus().smoothstep(0,.05)).mul(localUV.y.oneMinus().smoothstep(0,.05));
 const local=texture(this.local.texture,localUV.clamp(0,1));
 const localSlope=local.rg.sub(128/255).mul(.8).mul(localEdge);
 const localHeight=local.b.sub(128/255).mul(.25).mul(localEdge);
 const localFoam=local.a.mul(localEdge);
 const fromBoat=wp.sub(this.boat);const forward=vec2(sin(this.heading),cos(this.heading).negate());const lateral=vec2(cos(this.heading),sin(this.heading));
 const behind=fromBoat.dot(forward).negate().add(3.45);const across=fromBoat.dot(lateral);const drive=this.speed.abs().smoothstep(.08,1.8);
 const back=behind.max(0);const arm=across.abs().sub(back.mul(.27).add(.08)).abs();const wakeEnvelope=behind.smoothstep(0,.7).mul(back.mul(-.18).exp()).mul(arm.mul(-4).exp()).mul(drive);
 const wakePhase=across.abs().mul(5).sub(back.mul(2)).sub(time.mul(2.6));
 const wakeSign=across.abs().sub(back.mul(.27).add(.08)).sign();
 const wakeA=cos(wakePhase).mul(5).sub(sin(wakePhase).mul(wakeSign).mul(4)).mul(wakeEnvelope).mul(.025);
 const wakeRamp=back.div(.7).clamp(0,1),rampDerivative=wakeRamp.mul(wakeRamp.oneMinus()).mul(6/.7).mul(behind.greaterThan(0).select(1,0)).mul(behind.lessThan(.7).select(1,0));
 const wakeB=cos(wakePhase).mul(-2).add(sin(wakePhase).mul(wakeSign.mul(1.08).sub(.18))).mul(wakeEnvelope).add(sin(wakePhase).mul(rampDerivative).mul(back.mul(-.18).sub(arm.mul(4)).exp()).mul(drive)).mul(.025);
 const hullSlope=lateral.mul(across.sign()).mul(wakeA).sub(forward.mul(wakeB));
 const bowDelta=fromBoat.sub(forward.mul(3.45)),bowD=bowDelta.length().max(.025),bowPhase=bowD.mul(11).sub(time.mul(5));
 const bowEnvelope=bowD.mul(-1.4).exp().mul(drive).mul(.009),bowHeight=sin(bowPhase).mul(bowEnvelope);
 const bowSlope=bowDelta.div(bowD).mul(cos(bowPhase).mul(11).sub(sin(bowPhase).mul(1.4))).mul(bowEnvelope);
 let rippleSlope=vec2(0,0).add(0);let crest=float(0).add(0);let rippleHeight=float(0).add(0);
 for(const event of this.ripples){const delta=wp.sub(event.xy);const radius=delta.length().max(.025);const age=time.sub(event.z).max(0);const front=radius.sub(age.mul(1.1));const envelope=front.mul(front).mul(-3.5).exp().mul(age.mul(-.38).exp()).mul(event.w).mul(age.smoothstep(0,.05));const wave=sin(front.mul(16)).mul(envelope);rippleSlope=rippleSlope.add(delta.div(radius).mul(cos(front.mul(16)).mul(16).sub(sin(front.mul(16)).mul(front).mul(7))).mul(envelope).mul(.028));crest=crest.add(wave.abs().pow(5).mul(.12));rippleHeight=rippleHeight.add(wave.mul(.028));}
 const microStrength=float(1).sub(localFoam.mul(.30));
 const slope=resolvedSlope.add(localSlope).add(detailA.mul(.085).mul(microStrength)).add(detailB.mul(.035).mul(microStrength)).add(hullSlope).add(bowSlope).add(rippleSlope);
 const normal=vec3(slope.x.negate(),1,slope.y.negate()).normalize();const view=cameraPosition.sub(positionWorld).normalize();const ndv=view.dot(normal).clamp(.001,1);
 // Schlick approximation at IOR 1.333: F0 = ((1 - 1.333) / (1 + 1.333))².
 const fresnel=float(.02037).add(float(.97963).mul(float(1).sub(ndv).pow(5)));
 const opticalPath=viewportLinearDepth.sub(linearDepth()).mul(cameraFar).max(0).min(35);
 const edgeFade=screenUV.x.mul(screenUV.y).mul(screenUV.oneMinus().x).mul(screenUV.oneMinus().y).mul(60).clamp();
 const candidateUV=screenUV.add(slope.mul(.020).mul(edgeFade).mul(opticalPath.smoothstep(.03,.8))).clamp(.002,.998);
 const candidatePath=linearDepth(viewportDepthTexture(candidateUV)).sub(linearDepth()).mul(cameraFar);
 const boundaryGuard=candidatePath.smoothstep(.02,.22).mul(candidatePath.sub(opticalPath).abs().mul(-.55).exp());
 const refractionUV=mix(screenUV,candidateUV,boundaryGuard);
 const refracted=viewportOpaqueMipTexture(refractionUV,float(0)) as unknown as ReturnType<typeof vec4>;
 // Slightly tannin-rich alpine water: red attenuates first, not luminous cyan.
 const extinction=vec3(.18,.075,.105);const transmittance=extinction.mul(opticalPath).negate().exp();
 const inScatter=vec3(.012,.027,.021).mul(dayLight.mul(.97).add(.03)).mul(vec3(1).sub(transmittance));
 const transmission=refracted.rgb.mul(transmittance).add(inScatter);
 reflection.uvNode=screenUV.flipX().add(vec2(slope.x.negate(),slope.y).mul(.065).mul(edgeFade)).clamp(.002,.998);
 // GGX dielectric direct-light BRDF, lit by the existing live scene sun.
 // Finite solar-disc broadening bounds the highlight; no emissive light source.
 const sunDir=LIVE_SUN,halfVector=view.add(sunDir).normalize();
 const ndl=normal.dot(sunDir).max(0),ndh=normal.dot(halfVector).max(0),vdh=view.dot(halfVector).max(0);
 const roughness=localFoam.mul(.09).add(.18),alpha2=roughness.pow(4).add(.000022);
 const denominator=ndh.mul(ndh).mul(alpha2.sub(1)).add(1);
 const distribution=alpha2.div(denominator.mul(denominator).mul(Math.PI));
 const smithK=roughness.add(1).pow(2).mul(.125);
 const geometryV=ndv.div(ndv.mul(smithK.oneMinus()).add(smithK));
 const geometryL=ndl.div(ndl.mul(smithK.oneMinus()).add(smithK).max(.001));
 const solarFresnel=float(.02037).add(vdh.oneMinus().pow(5).mul(.97963));
 const sunlight=this.solarRadiance.mul(distribution.mul(geometryV).mul(geometryL).mul(solarFresnel).div(ndv.mul(4).max(.04)));
 const reflected=reflection.level(roughness.mul(3));
 const mh=view.add(moonDirection).normalize(),ml=normal.dot(moonDirection).max(0),mn=normal.dot(mh).max(0),mv=view.dot(mh).max(0);
 const mden=mn.mul(mn).mul(alpha2.sub(1)).add(1);
 const moonlight=moonRadiance.mul(alpha2.div(mden.mul(mden).mul(Math.PI))).mul(geometryV).mul(ml.div(ml.mul(smithK.oneMinus()).add(smithK).max(.001))).mul(float(.02037).add(mv.oneMinus().pow(5).mul(.97963))).div(ndv.mul(4).max(.04));
 const surface=mix(transmission,reflected.rgb,fresnel).add(sunlight).add(moonlight);
 material.colorNode=mix(surface,vec3(.44,.48,.42).mul(dayLight.mul(.95).add(.05)),localFoam.smoothstep(.10,.60).mul(.48)).add(vec3(.19,.23,.20).mul(dayLight.mul(.97).add(.03)).mul(crest.mul(.12)));
 const hullWave=sin(across.abs().mul(5).sub(back.mul(2)).sub(time.mul(2.6))).mul(wakeEnvelope).mul(.025);
 material.positionNode=positionLocal.add(vec3(0,0,resolvedHeight.add(hullWave).add(bowHeight).add(rippleHeight).add(localHeight)));
 // A fine near-boat surface is necessary: the old ~2m grid could not
 // geometrically resolve sub-metre paddle waves. Coarse outer strips leave a
 // real opening (no coplanar overdraw) for a 20 x 32m moving water patch.
 const strips:THREE.BufferGeometry[]=[];const plane=(w:number,h:number,x:number,y:number,sx:number,sy:number)=>{const g=new THREE.PlaneGeometry(w,h,sx,sy);g.translate(x,y,0);strips.push(g)};
 plane(112.5,480,-66.25,0,28,100);plane(112.5,480,66.25,0,28,100);plane(20,98,0,-191,10,35);plane(20,350,0,65,10,100);
 const outer=mergeGeometries(strips)!;strips.forEach(g=>g.dispose());this.mesh=new THREE.Mesh(outer,material);this.mesh.rotation.x=-Math.PI/2;this.mesh.position.set(0,0,-130);this.mesh.renderOrder=2;this.mesh.add(reflection.target);scene.add(this.mesh);
 this.patch=new THREE.Mesh(new THREE.PlaneGeometry(20,32,mobile?96:160,mobile?160:256),material);this.patch.rotation.x=-Math.PI/2;this.patch.position.set(0,0,-4);this.patch.renderOrder=2;this.patch.name='Resolved near-field water waves';scene.add(this.patch);

 }
 update(x:number,s:number,t:number,speed=0,heading=0,obstacles?:readonly FlowObstacle[]){if(obstacles)this.obstacles=obstacles;this.local.update(x,s,t,speed,heading,this.obstacles);this.localOrigin.value.copy(this.local.origin);if(this.sunlight)this.solarRadiance.value.copy(this.sunlight.color).multiplyScalar(this.sunlight.intensity);this.flowCues.update(x,s,t);this.mesh.position.set(x,0,-s-130);this.patch.position.set(x,0,-s-4);this.boat.value.set(x,-s);this.clock.value=t;this.speed.value=speed;this.heading.value=heading;this.crests.update(t,x,s,speed,heading,this.visibleRipples,this.ripples.map(e=>e.value))}
 buoyancyHeightAt(x:number,z:number,t:number){return spectrumHeight(x,z,t,false)+this.local.sampleHeight(x,z)*.45}
 surfaceHeightAt(x:number,z:number,t=this.clock.value){let h=spectrumHeight(x,z,t)+this.local.sampleHeight(x,z);for(const event of this.ripples){const e=event.value,age=t-e.z;if(age<0||age>12)continue;const front=Math.hypot(x-e.x,z-e.y)-age*1.1;h+=Math.sin(front*16)*Math.exp(-front*front*3.5-age*.38)*e.w*THREE.MathUtils.smoothstep(age,0,.05)*.028}
 const dx=x-this.boat.value.x,dz=z-this.boat.value.y,fx=Math.sin(this.heading.value),fz=-Math.cos(this.heading.value),back=Math.max(0,3.45-dx*fx-dz*fz),across=dx*Math.cos(this.heading.value)+dz*Math.sin(this.heading.value),arm=Math.abs(Math.abs(across)-back*.27-.08),env=THREE.MathUtils.smoothstep(back,0,.7)*Math.exp(-back*.18-arm*4)*THREE.MathUtils.smoothstep(Math.abs(this.speed.value),.08,1.8);const bd=Math.hypot(dx-fx*3.45,dz-fz*3.45);return h+Math.sin(Math.abs(across)*5-back*2-t*2.6)*env*.025+Math.sin(bd*11-t*5)*Math.exp(-bd*1.4)*THREE.MathUtils.smoothstep(Math.abs(this.speed.value),.08,1.8)*.009}
 splash(x:number,s:number,t:number,exit=false){this.local.impulse(x,-s,exit?-.10:.20,exit?.30:.38);this.stroke.value.set(x,-s,t);this.visibleRipples[this.visibleIndex].set(x,-s,t,exit?.45:1);this.visibleIndex=(this.visibleIndex+1)%this.visibleRipples.length;this.ripples[this.rippleIndex].value.set(x,-s,t,exit?.45:1);this.rippleIndex=(this.rippleIndex+1)%this.ripples.length;this.contactCount++}
}
