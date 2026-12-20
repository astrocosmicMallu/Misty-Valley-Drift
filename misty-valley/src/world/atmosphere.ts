import {skyPhenomena} from './skyPhenomena';
import {atmosphericRadiance,circumhorizontalRadiance,beltSky} from './phenomenaShader';
import {dayLight,nightLight,moonDirection,moonVisibility,lunarIllumination,auroraActivity} from '../engine/celestial';
import type {Node} from 'three/webgpu';
import {skyWeather,cloudUV,cloudDensity,originalCloudDensity} from './skyWeather';
import {SUN_DIRECTION,LIVE_SUN,SCENE_SOLAR} from '../engine/solar';
import * as THREE from 'three/webgpu';
import { positionWorld, cameraPosition, mix, color, float, vec3, sin, uv, vec4, uniform, texture, vec2, smoothstep, cos, dot, fract, floor, fwidth, Fn, If, atan, asin, viewportLinearDepth, linearDepth, cameraFar, materialOpacity } from 'three/tsl';
import {center} from './riverProfile';
import {makeDustSeeds,makeMistSeeds,setDustPose,setMistPose} from './atmosphereInstances';
export class Atmosphere{
 bodyScale=uniform(2.2);nightExposure=uniform(1.7);auroraPlacement=uniform(new THREE.Vector2((skyWeather.seed%1009)/1009*1.1-.55,(skyWeather.seed%307)/307));
 phenomena=skyPhenomena;sidereal=uniform(0);sunVector=LIVE_SUN;twilight=uniform(0);moonPhase=.5;clock=skyWeather.clock;weather=skyWeather;cloudTexture=skyWeather.noise;
 private dustSeeds=makeDustSeeds();private mistSeeds=makeMistSeeds();private mistDayColor=new THREE.Color('#c2d1d0');
 skyLow=uniform(new THREE.Color('#d7dedb'));skyHigh=uniform(new THREE.Color('#7495ac'));mistStrength=1;sky:THREE.Mesh;sun:THREE.Sprite;dust:THREE.InstancedMesh;mist:THREE.InstancedMesh;obj=new THREE.Object3D();
 constructor(scene:THREE.Scene,assets:Record<string,THREE.Texture>){
 const skyMat=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,fog:false});
 // Analytic scattering-inspired sky; not a multi-scattering atmosphere integrator.
 const dir=positionWorld.sub(cameraPosition).normalize(),h=dir.y.max(0),mu=dir.dot(LIVE_SUN).clamp(-1,1);
 const zenith=h.pow(.38);
 const rayleigh=float(.75).mul(mu.mul(mu).add(1));
 const haze=float(1).sub(h).pow(7).mul(skyWeather.haze);
 const mie=float(.025).div(float(1.64).sub(mu.mul(1.6)).pow(1.5)).min(2.5);
 const warmth=float(1).sub(LIVE_SUN.y.smoothstep(.05,.5));
 const horizon=mix(this.skyLow,color('#e6b994'),warmth.mul(.3).mul(dayLight));
 const base=mix(horizon,this.skyHigh,zenith).mul(rayleigh.mul(.12).add(.90));
 const duskBand=color('#dd785d').mul(this.twilight).mul(float(1).sub(h).pow(5)).mul(mu.mul(.4).add(.6)).mul(.12);
 const halo=mix(color('#fff4de'),color('#ffd49d'),warmth).mul(mie.mul(.16).add(haze.mul(.035))).mul(dayLight);
 // World-space virtual layers: low cumulus, mid-level stratus, high cirrus.
 // Density advection and independent domain erosion share one simulation clock.
 const p=cloudUV(cameraPosition,dir,skyWeather.cloudBase,0),q=p;
 const horizonFade=smoothstep(.015,.15,h);
 const moonUp=moonDirection.y.smoothstep(-.02,.15).mul(moonVisibility);
 const shadow=mix(color('#060b16'),mix(color('#61758c'),color('#947c80'),warmth.mul(.48)),dayLight);
 const lit=mix(color('#23324e').mul(moonUp.mul(.45).add(.35)),mix(mix(color('#fff8ec'),color('#ffd4a1'),warmth.mul(.6)),color('#efae9c'),this.twilight.mul(.4)),dayLight);
 // Bounded analytic volume integration for the low-cloud genera.
 // This is not full volumetric multiple scattering or a voxel simulation.
 // Analytic chord integration through irregular overlapping ellipsoidal
 // lobes avoids the visible horizontal slices of a coarse height ray march.
 // It is a bounded volume proxy, not a multiple-scattering atmosphere solver.
 const integrated=Fn(()=>{const optical=float(0).toVar(),weighted=vec3(0).toVar();
 If(skyWeather.lowCloud.x.greaterThan(.001).and(skyWeather.coverage.greaterThan(.005)).and(skyWeather.layeredBlend.lessThan(.9999)),()=>{
 const style=skyWeather.lowCloud,span=float(6500).div(style.y.max(.1)),base=skyWeather.cloudBase,depth=skyWeather.cloudDepth;
 const hash=(id:Node<'vec2'>,salt:number)=>fract(sin(dot(id,vec2(127.1+salt,311.7-salt))).mul(43758.5453));
 for(let lobe=0;lobe<3;lobe++){
 const layerHeight=base.add(depth.mul([.15,.45,.68][lobe])),point=cameraPosition.xz.add(dir.xz.mul(layerHeight.sub(cameraPosition.y).max(1).div(dir.y.max(.025)))).add(skyWeather.lowOffset).div(span),grid=point.floor();
 for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
 const id=grid.add(vec2(x,z)),r=hash(id,0),r2=hash(id,43),top=r2.mul(.42).add(.56).add(texture(this.cloudTexture,id.mul(.13).add(this.clock.mul(.0003))).r.sub(.5).mul(.12)),center2=id.add(vec2(r,r2).mul(.84).add(.08)).mul(span).sub(skyWeather.lowOffset);
 const erosion=texture(this.cloudTexture,id.mul(.19).add(vec2(this.clock.mul(.00041),this.clock.mul(-.00027)))).g.mul(.28).add(.86);
 const surfaceNoise=texture(this.cloudTexture,point.mul(.63).add(vec2(lobe*.173,this.clock.mul(.00017))));
 const radius=skyWeather.coverage.mul(.28).add(.18).add(style.z.mul(.12)).mul(r.mul(.25).add(.85)).mul(span).mul(erosion).mul(surfaceNoise.r.mul(.64).add(.65));
 const lateral=vec2(sin(r.mul(19).add(lobe*2)),cos(r2.mul(17).add(lobe*2))).mul(radius).mul(lobe===0?0:.24);
 const centre=vec3(center2.x.add(lateral.x),base.add(depth.mul([.15,.45,.68][lobe]).mul(top)),center2.y.add(lateral.y));
 const axes=vec3(radius.mul([1,.82,.57][lobe]),depth.mul([.48,.39,.25][lobe]).mul(top).max(80),radius.mul([.87,.75,.55][lobe]));
 const origin=cameraPosition.sub(centre).div(axes),ray=dir.div(axes),aa=ray.dot(ray).max(.000000000001),bb=origin.dot(ray),cc=origin.dot(origin).sub(1),disc=bb.mul(bb).sub(aa.mul(cc));
 const root=disc.max(0).sqrt(),entry=bb.negate().sub(root).div(aa).max(base.sub(cameraPosition.y).div(dir.y.max(.025))).max(0),exit=bb.negate().add(root).div(aa),length=exit.sub(entry).max(0);
 const hit=cameraPosition.add(dir.mul(entry)),normal=hit.sub(centre).div(axes.mul(axes)).normalize();
 const detailUV=hit.xz.add(skyWeather.lowOffset).add(vec2(hit.y.mul(.37),hit.y.mul(-.23))).div(span).mul(1.7);
 const detail=texture(this.cloudTexture,detailUV.add(vec2(this.clock.mul(.00013),0)));
 const roughNormal=normal.add(vec3(detail.r.sub(.5),detail.g.sub(.5),detail.b.sub(.5)).mul(.8)).normalize();
 const lambert=roughNormal.dot(LIVE_SUN).mul(.5).add(.5).clamp(.08,1),edgeLight=mu.max(0).pow(24).mul(float(1).sub(normal.dot(dir).abs()).pow(2)).mul(.85).mul(dayLight);
 const shade=mix(shadow,lit,lambert.mul(.70).add(.10).mul(detail.a.mul(.6).add(.55))).add(mix(lit,color('#ffcf96'),.32).mul(edgeLight));
 const presence=float(1).sub(r.smoothstep(skyWeather.coverage.mul(.8).add(.10),skyWeather.coverage.mul(.8).add(.26))),present=disc.greaterThan(0).and(dir.y.greaterThan(.01));
 const tau=present.select(length.div(radius.max(1)).mul(1.65).mul(detail.a.mul(1.2).add(.45)).mul(presence).mul(style.x).mul(skyWeather.thickness).mul(horizonFade).mul(skyWeather.layeredBlend.oneMinus()),0).min(4);
 optical.addAssign(tau);weighted.addAssign(shade.mul(tau));
 }
 }
 });
 If(skyWeather.layeredBlend.greaterThan(.0001).and(skyWeather.coverage.greaterThan(.005)),()=>{for(let slice=0;slice<4;slice++){
 const sampleP=cloudUV(cameraPosition,dir,1800+slice*180,0),body=originalCloudDensity(sampleP,0).sub(slice===0?.06:slice===3?.20:0).max(0),shadowBody=originalCloudDensity(sampleP.add(LIVE_SUN.xz.mul(.058)),0,false),direct=shadowBody.mul(-2.7).exp().mul(.8).add(.12),silver=mu.max(0).pow(19).mul(float(1).sub(body).pow(2)).mul(.4),sampleColor=mix(shadow,lit,direct.mul(.68).add(slice*.055)).add(lit.mul(silver)),tau=body.mul(.95).mul(skyWeather.thickness).mul(horizonFade).div(h.mul(.65).add(.35)).mul(skyWeather.layeredBlend);optical.addAssign(tau);weighted.addAssign(sampleColor.mul(tau));
 }});const scatter=weighted.div(optical.max(.001)).mul(float(1).sub(optical.negate().exp()));return vec4(scatter,optical)})();
 const transmittance=integrated.a.negate().exp(),cloudColor=integrated.rgb;
 const wisps=cloudDensity(cloudUV(cameraPosition,dir,8500,2),2).toVar();
 const stratus=cloudDensity(cloudUV(cameraPosition,dir,skyWeather.middleHeight,1),1).mul(.78).toVar();
 const n=(q:Node<'vec2'>)=>texture(this.cloudTexture,q).r;
 // Horizontal -> equatorial frame, with NASA maps centered at RA 0, increasing left.
 const latitude=SCENE_SOLAR.latitude*Math.PI/180,declination=asin(dir.y.mul(Math.sin(latitude)).sub(dir.x.mul(Math.cos(latitude))).clamp(-1,1));
 const hourAngle=atan(dir.z,dir.y.mul(Math.cos(latitude)).add(dir.x.mul(Math.sin(latitude))));
 const rightAscension=this.sidereal.sub(hourAngle),catalogUV=vec2(float(.5).sub(rightAscension.div(Math.PI*2)).fract(),declination.div(Math.PI).add(.5));
 const moonWash=lunarIllumination.mul(moonUp).mul(.85),darkAdapt=nightLight.pow(2).mul(float(1).sub(moonWash));
 const starTex=texture(assets['stars-catalog.webp'],catalogUV).rgb;
 const scintillation=sin(this.clock.mul(1.7).add(rightAscension.mul(431))).mul(sin(this.clock.mul(.73).add(declination.mul(991)))).mul(float(1).sub(h).pow(2).mul(.13).add(.015)).add(1);
 const stars=starTex.mul(5).mul(scintillation).mul(darkAdapt).mul(h.smoothstep(.005,.14)).mul(this.nightExposure);
 const milkyWay=texture(assets['milkyway-nasa.webp'],catalogUV).rgb.mul(darkAdapt.pow(2)).mul(h.smoothstep(.005,.20)).mul(.65).mul(this.nightExposure);
 // Angular lunar surface, phase illuminated by the real solar direction.
 const md=dir.dot(moonDirection).clamp(-1,1),mr=this.bodyScale.mul(.00465);
 const moonDistance=dir.sub(moonDirection).length(),moonAA=fwidth(moonDistance).max(.0002);
 const tangent=dir.sub(moonDirection.mul(md)).div(mr);
 const diskMask=float(1).sub(smoothstep(float(mr).sub(moonAA),float(mr).add(moonAA),moonDistance));
 const moonNormal=tangent.sub(moonDirection.mul(float(1).sub(tangent.dot(tangent)).max(0).sqrt()));
 const moonDiffuse=moonNormal.dot(LIVE_SUN).max(0).sqrt();
 const moonEast=vec3(0,1,0).cross(moonDirection).normalize(),moonNorth=moonDirection.cross(moonEast).normalize();
 const mx=tangent.dot(moonEast).clamp(-1,1),my=tangent.dot(moonNorth).clamp(-1,1),mz=float(1).sub(mx.mul(mx).add(my.mul(my))).max(0).sqrt();
 const lunarUV=vec2(atan(mx,mz).div(Math.PI*2).add(.5),asin(my).div(Math.PI).add(.5));
 const craters=texture(assets['moon-lroc.jpg'],lunarUV).rgb;
 const lunar=craters.mul(moonDiffuse.mul(2.6).add(.008)).mul(diskMask).mul(moonUp);
 const lunarHalo=color('#829bc7').mul(md.max(0).pow(1500)).mul(.025).mul(nightLight).mul(moonUp);
 // Emissive sheets sampled as curved magnetic field curtains, not billboards.
 // Longitude-dependent footpoints give naturally vertical, correlated rays;
 // each layer has independent drift, travelling folds and non-periodic erosion.
 const t=this.clock,heading=this.auroraPlacement.x.add(sin(t.mul(.0031).add(this.auroraPlacement.y.mul(6.28))).mul(.24)),magneticX=dir.x.mul(cos(heading)).sub(dir.z.mul(sin(heading))),magneticZ=dir.z.mul(cos(heading)).add(dir.x.mul(sin(heading)));
 const along=magneticZ.div(magneticX.negate().max(.12)).add(this.auroraPlacement.y.mul(17));
 const northMask=magneticX.negate().smoothstep(.03,.4);
 const aurN=(v:Node<'vec2'>)=>texture(this.cloudTexture,v);
 const broad=aurN(vec2(along.mul(.043).add(t.mul(.00071)),t.mul(.00029))).g;
 let aurora:Node<'vec3'>=vec3(0);
 for(let layer=0;layer<3;layer++){
 const offset=layer*.43;
 const drift=along.add(t.mul(.019+layer*.004));
 const warp=aurN(vec2(drift.mul(.12).add(layer*.31),t.mul(.0011))).b.sub(.5);
 const bend=sin(drift.mul(1.17).add(offset)).mul(.27)
 .add(sin(drift.mul(3.83).sub(t.mul(.077)).add(offset*4)).mul(.10))
 .add(warp.mul(.40)).add(broad.sub(.5).mul(.32));
 const foot=float(.13+layer*.105).add(bend.mul(.20)).add(sin(t.mul(.008).add(this.auroraPlacement.y.mul(9))).mul(.065));
 const height=h.sub(foot);
 const sheet=height.max(0).div(.13+layer*.028).negate().exp().mul(northMask);
 const fringe=height.sub(.02).abs().mul(-26).exp().mul(.10).mul(northMask);
 const rayUV=vec2(along.mul(1.7).add(warp.mul(.22)).add(t.mul(.011+layer*.003)),t.mul(.0033).add(layer*.23));
 const rayNoise=aurN(rayUV).a.mul(.65).add(aurN(rayUV.mul(vec2(3.17,.71))).g.mul(.35));
 const fine=sin(along.mul(93).add(warp.mul(11)).add(t.mul(.32)).add(offset)).mul(.5).add(.5).pow(3).mul(.08);
 const rays=rayNoise.smoothstep(.23,.75).pow(1.5).mul(.95).add(.15).add(fine);
 const lower=foot.add(warp.mul(.012));
 const length=float(.24).add(rayNoise.mul(.32)).add(skyPhenomena.aurora.mul(.17));
 const vertical=h.smoothstep(lower,lower.add(.035+layer*.008)).mul(float(1).sub(h.smoothstep(lower.add(length.mul(.48)),lower.add(length))));
 const baseEdge=h.sub(lower).div(.034).pow(2).negate().exp();
 const upper=h.sub(lower).div(length).clamp(0,1);
 const green=mix(color('#32ec89'),color('#37bfc9'),upper.smoothstep(.08,.4));
 const tint=mix(green,color('#7152b1'),upper.smoothstep(.27,.74)).add(color('#e451a8').mul(baseEdge).mul(skyPhenomena.aurora.smoothstep(.4,1)).mul(.42)).add(color('#a34360').mul(upper.pow(3)).mul(skyPhenomena.aurora.smoothstep(.55,1)).mul(.4));
 const pulse=sin(t.mul(.13).add(along.mul(.7)).add(offset*3)).mul(.10).add(.90);
 aurora=aurora.add(tint.mul(sheet.add(fringe)).mul(rays).mul(vertical).mul(pulse).mul(1/(1+layer*.65)));
 }
 const dark=nightLight.pow(1.4);
 aurora=aurora.mul(dark).mul(skyPhenomena.aurora).mul(skyWeather.auroraEnvelope).mul(1.10);
 const clear=beltSky(base,dir).add(halo).add(duskBand).add(stars).add(milkyWay).add(lunar).add(lunarHalo).add(aurora).add(atmosphericRadiance(dir));
 const cirrusTransmission=wisps.mul(1.7).add(stratus.mul(2.3)).mul(horizonFade).negate().exp();
 const cirrus=mix(lit.mul(.77),clear,cirrusTransmission).add(circumhorizontalRadiance(dir,wisps));
 const clouds=cloudColor.add(cirrus.mul(transmittance));
 // All luminous sky phenomena, including the lunar halo, are behind clouds.
 const sunDistance=dir.sub(LIVE_SUN).length(),sunAA=fwidth(sunDistance).max(.0002);
 const disk=float(1).sub(smoothstep(this.bodyScale.mul(.00465).sub(sunAA),this.bodyScale.mul(.00465).add(sunAA),sunDistance)).mul(12).mul(transmittance).mul(cirrusTransmission).mul(LIVE_SUN.y.smoothstep(-.015,.015));
 const sunRadius=this.bodyScale.mul(.00465),solarHalo=sunDistance.div(sunRadius.mul(2.7)).pow(2).negate().exp().mul(2.4).add(sunDistance.div(sunRadius.mul(10)).pow(2).negate().exp().mul(.055)).mul(transmittance).mul(cirrusTransmission).mul(LIVE_SUN.y.smoothstep(-.015,.03));
 const clearOrCloudy=clouds.add(lit.mul(disk)).add(mix(color('#fff3d2'),color('#ffac65'),warmth).mul(solarHalo));
 // Precipitation obscures the bright sky with a broad, diffuse grey cloud deck.
 // Reuse the existing noise map; no extra geometry or texture assets.
 skyMat.colorNode=Fn(()=>{const result=clearOrCloudy.toVar();If(skyWeather.rainCloud.greaterThan(.001),()=>{const sheet=texture(this.cloudTexture,q.mul(.35)).a;const gloom=mix(color('#172130'),color('#82909b'),dayLight).mul(sheet.mul(.23).add(.67));const cover=skyWeather.rainCloud.smoothstep(.05,.35).mul(h.smoothstep(.005,.08));result.assign(mix(result,gloom,cover))});return result})();

 this.sky=new THREE.Mesh(new THREE.SphereGeometry(580,32,16),skyMat);this.sky.name='Dynamic cloud genera and astronomical sky';this.sky.renderOrder=-10;scene.add(this.sky);
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;const gr=ctx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,241,190,0.42)');gr.addColorStop(.15,'rgba(255,227,154,0.21)');gr.addColorStop(1,'rgba(255,224,170,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);const tex=new THREE.CanvasTexture(c);this.sun=new THREE.Sprite(new THREE.SpriteNodeMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));this.sun.position.copy(SUN_DIRECTION).multiplyScalar(450);this.sun.scale.set(98,98,1);this.sun.visible=false;scene.add(this.sun);
 const dm=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});dm.colorNode=color('#f1dfab');dm.opacityNode=dayLight.mul(.5).mul(float(1).sub(uv().sub(.5).length().mul(2)).max(0));this.dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(.035,.035),dm,160);this.dust.frustumCulled=false;scene.add(this.dust);
 const mistM=new THREE.MeshBasicNodeMaterial({map:tex,transparent:true,opacity:.075,depthWrite:false,color:0xc2d1d0,side:THREE.DoubleSide});const mistUV=uv().sub(.5).mul(2);mistM.opacityNode=mistUV.mul(mistUV).dot(vec2(1)).oneMinus().max(0).pow(2).mul(viewportLinearDepth.sub(linearDepth()).mul(cameraFar).smoothstep(0,1.8)).mul(materialOpacity);this.mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(22,4),mistM,24);this.mist.frustumCulled=false;this.mist.renderOrder=3;scene.add(this.mist);
 }
 update(s:number,t:number,camera:THREE.Camera){skyWeather.update(t);skyPhenomena.updateSources(camera.position);const conditions=skyPhenomena.conditions,dawn=SUN_DIRECTION.z<0?Math.max(0,1-Math.abs(conditions.sun-2)/10):0;const morning=dawn*(.6+conditions.humidity*.4);(this.mist.material as THREE.Material & {opacity:number}).opacity=(.045+morning*.11)*this.mistStrength;(this.mist.material as THREE.MeshBasicNodeMaterial).color.set('#1c2943').lerp(this.mistDayColor,dayLight.value);this.sky.position.copy(camera.position);this.sun.position.copy(SUN_DIRECTION).multiplyScalar(450);this.sun.position.x+=center(s);this.sun.position.z-=s;for(let i=0;i<160;i++){setDustPose(this.obj,camera.quaternion,this.dustSeeds[i],i,s,t);this.dust.setMatrixAt(i,this.obj.matrix)}this.dust.instanceMatrix.needsUpdate=true;
 for(let i=0;i<24;i++){setMistPose(this.obj,camera.quaternion,this.mistSeeds[i],i,s,t,morning);this.mist.setMatrixAt(i,this.obj.matrix)}this.mist.instanceMatrix.needsUpdate=true}
}
