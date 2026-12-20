import {skyPhenomena} from './skyPhenomena';
import {skyWeather,cloudLightTransmission} from './skyWeather';
import * as T from 'three/webgpu';
import {positionWorld,positionGeometry,normalLocal,normalWorld,modelPosition,cameraPosition,texture,mix,color,attribute,float,bumpMap,vec2,vec3,vec4,output,sin,uv,uniform} from 'three/tsl';
import {LIVE_SUN} from '../engine/solar';
import {dayLight} from '../engine/celestial';
import {mountainHorizonA,mountainHorizonB,mountainHorizonInverseWeight,mountainHorizonElevation,updateMountainLighting} from './mountainLighting';
import {mountainNoise,mountainTriplanar,mountainBandlimit,mountainGrain} from './mountainSurface';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const time=skyWeather.clock;
import type {Assets} from '../engine/setup';

// Authored alpine terrain, not a surveyed DEM. Distances are metres. Geometry,
// drainage, talus and horizon occlusion are baked once, never rebuilt per frame.
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const hash=(x:number,z:number,s:number)=>{const v=Math.sin(x*127.1+z*311.7+s*73.7)*43758.5453;return v-Math.floor(v)};
function noise(x:number,z:number,s:number){const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v)}
function fbm(x:number,z:number,s:number,n=4){let sum=0,a=.57;for(let i=0;i<n;i++){sum+=a*(noise(x,z,s+i)*2-1);x=x*2.07+3.1;z=z*2.03-1.7;a*=.48}return sum}
/** Ridged multifractal feedback sharpens coherent divides instead of merely
 * adding absolute fBm scratches. Octaves respect each range's mesh spacing. */
function ridged(x:number,z:number,s:number,n:number){let sum=0,amplitude=.58,weight=1,total=0;for(let i=0;i<n;i++){const ridge=1-Math.abs(noise(x,z,s+i)*2-1);const signal=ridge*ridge*weight;sum+=signal*amplitude;total+=amplitude;weight=clamp(signal*2.1,0,1);x=x*2.03+5.7;z=z*2.07-3.1;amplitude*=.5;}return sum/total;}
const configs=[
 {width:3400,depth:1500,distance:1120,height:590,nx:520,nz:180,valley:15,seed:17},
 {width:5600,depth:2400,distance:2850,height:960,nx:320,nz:100,valley:-610,seed:73},
 {width:8800,depth:3300,distance:4900,height:1430,nx:192,nz:64,valley:1100,seed:137}
];
function relief(x:number,z:number,layer:number){
 const c=configs[layer],s=c.seed;
 const wx=x+fbm(x*.0014,z*.0018,s,3)*135,wz=z+fbm(x*.0016+7,z*.0017,s+9,3)*105;
 // A wandering spine and tributary divides occupy a full 2-D massif, not an
 // extruded skyline. Unequal buttresses, horns and broad weathered shoulders.
 const spine=-c.depth*.12+fbm(wx*.0018,0,s+12,3)*c.depth*.17;
 const dz=wz-spine,side=dz>0?1:-1;
 const ridgeWidth=c.depth*(layer===0?.25:.28)*(1+fbm(wx*.002,0,s+15,2)*.24);
 const envelope=Math.exp(-Math.pow(Math.abs(dz)/ridgeWidth,1.28));
 const along=.53+.37*noise(wx*.003,0,s+20)+.17*noise(wx*.007,0,s+21);
 const sharp=ridged(wx*.0028,wz*.0026,s+30,layer===0?3:2);
 const tributary=1-Math.abs(Math.sin(wx*.009+fbm(wx*.002,wz*.003,s+31,3)*3+side*Math.pow(Math.abs(dz)/100,.72)));
 const notch=Math.pow(tributary,5)*Math.min(85,Math.abs(dz)*.33)*envelope;
 let y=c.height*(along*.74+sharp*.42)*envelope-notch;
 // Glacial trough through the nearest range, offset passes behind it.
 const valley=c.valley+Math.sin(wz*.002+s)*75;
 const trough=Math.exp(-Math.pow(Math.abs((wx-valley)/(layer===0?175:245)),3.2));
 y*=1-trough*(layer===0?.92:.56);
 // Asymmetrical cirques excavate the upper faces, leave projecting aretes.
 for(let k=0;k<5;k++){
 const bx=(hash(k,2,s)-.5)*c.width*.8,bz=spine+60+hash(k,3,s)*160;
 const dx=(wx-bx)/(70+hash(k,4,s)*90),zz=(wz-bz)/(85+hash(k,5,s)*70);
 y-=Math.exp(-dx*dx-zz*zz)*c.height*(.09+hash(k,6,s)*.10);
 }
 const crag=fbm(wx*.023,wz*.026,s+45,layer===0?2:1);
 const cliff=noise(wx*.005,wz*.008,s+48);
 y+=crag*(layer===0?19:27)*Math.sqrt(envelope);
 // Tilted, broken lithological benches, strongest on the rocky buttresses.
 y+=Math.sin((y+wx*.13+wz*.08)*.115+fbm(wx*.01,wz*.012,s+51,2)*2)*3.3*clamp((cliff-.45)*4,0,1)*envelope;
 const edgeX=clamp((c.width*.5-Math.abs(x))/(c.width*.12),0,1),edgeZ=clamp((c.depth*.5-Math.abs(z))/(c.depth*.12),0,1);
 return Math.max(-30,y*(edgeX*edgeX*(3-2*edgeX))*edgeZ-34);
}

export function buildMountains(scene:T.Scene,a:Assets,mobile:boolean){
 const out:T.Mesh[]=[];
 const fog=scene.userData.journeyFog;
 const mountainTextureStrength=uniform(1);scene.userData.mountainTextureStrength=mountainTextureStrength;
 for(let layer=0;layer<configs.length;layer++){
 const c=configs[layer],nx=mobile?Math.floor(c.nx*.6):c.nx,nz=mobile?Math.floor(c.nz*.6):c.nz;
 const g=new T.PlaneGeometry(c.width,c.depth,nx,nz);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,N=p.count,h=new Float32Array(N),flow=new Float32Array(N).fill(1),drain=new Int32Array(N).fill(-1),stepX=c.width/nx,stepZ=c.depth/nz;
 const neighborDistance=Array.from({length:9},(_,i)=>Math.hypot((i%3-1)*stepX,(Math.floor(i/3)-1)*stepZ));
 const horizonDirections=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)] as const);
 for(let i=0;i<N;i++)h[i]=relief(p.getX(i),p.getZ(i),layer);
 // Deterministic downslope drainage accumulation: channels meet rather than
 // forming an unrelated noise scratch at every octave. No runtime simulation.
 const order=Array.from({length:N},(_,i)=>i).sort((a,b)=>h[b]-h[a]);
 for(const i of order){const x=i%(nx+1),z=Math.floor(i/(nx+1));let best=0;
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz||x+dx<0||x+dx>nx||z+dz<0||z+dz>nz)continue;const j=i+dz*(nx+1)+dx,slope=(h[i]-h[j])/neighborDistance[(dz+1)*3+dx+1];if(slope>best){best=slope;drain[i]=j}}
 if(drain[i]>=0)flow[drain[i]]+=flow[i];
 }
 for(let i=0;i<N;i++){if(drain[i]>=0){const slope=(h[i]-h[drain[i]])/Math.max(stepX,stepZ);h[i]-=Math.min(23,Math.log1p(flow[i])**1.6*.72)*clamp(slope*2,0,1)} }
 // Limited thermal relaxation softens scree without rounding the whole range.
 for(let pass=0;pass<3;pass++){const delta=new Float32Array(N);for(let j=1;j<nz;j++)for(let k=1;k<nx;k++){const i=j*(nx+1)+k,d=drain[i];if(d<0)continue;const excess=h[i]-h[d]-Math.max(stepX,stepZ)*1.3;if(excess>0){const move=excess*.065;delta[i]-=move;delta[d]+=move}}for(let i=0;i<N;i++)h[i]+=delta[i]}
 for(let i=0;i<N;i++)p.setY(i,h[i]);g.computeVertexNormals();
 const norms=g.attributes.normal,colors=new Float32Array(N*3),habitat=new Float32Array(N*2),horizonA=new Float32Array(N*4),horizonB=new Float32Array(N*4);
 const dirt=new T.Color(),rockA=new T.Color('#797d7d'),rockB=new T.Color('#ac9d88');
 for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
 const i=j*(nx+1)+k,x=p.getX(i),z=p.getZ(i),y=h[i],slope=norms.getY(i),patch=fbm(x*.009,z*.011,c.seed+80,3);
 const layerBand=Math.sin((x*.09+z*.12+y)*.078+patch*1.8)*.5+.5;
 dirt.copy(rockA).lerp(rockB,clamp(noise(x*.005,z*.007,c.seed+81)*.7+layerBand*.18,0,1));
 const cavity=clamp(Math.log1p(flow[i])*.027,0,.22);dirt.multiplyScalar(1-cavity);colors.set([dirt.r,dirt.g,dirt.b],i*3);
 const treeLine=c.height*.48+patch*34;
 const forest=(1-T.MathUtils.smoothstep(y,treeLine-60,treeLine+40))*T.MathUtils.smoothstep(slope,.50,.88)*T.MathUtils.smoothstep(y,0,50);
 const snow=T.MathUtils.smoothstep(y+patch*55,c.height*.72,c.height*.91)*T.MathUtils.smoothstep(slope,.34,.83);
 habitat[i*2]=snow;habitat[i*2+1]=forest;
 // Mobile macro detail is baked into an existing, otherwise-unused terrain UV
 // lane. These are world-metre triplanar samples, NOT image UV coordinates.
 // No added vertex buffer/texture and no per-fragment multi-octave work.
 if(mobile){const ax=norms.getX(i)**4,ay=norms.getY(i)**4,az=norms.getZ(i)**4,weight=ax+ay+az||1;const scale=layer===0?.025:layer===1?.01:.006;const detail=(noise(y*scale,z*scale,c.seed+101)*ax+noise(x*scale,z*scale,c.seed+101)*ay+noise(x*scale,y*scale,c.seed+101)*az)/weight;g.attributes.uv.setX(i,detail);}

 // Eight directional terrain horizons, packed into two attributes. Solar/lunar
 // azimuth and elevation choose the shadow at render time, including dawn.
 for(let dir=0;dir<8;dir++){
 const [dx,dz]=horizonDirections[dir];let horizon=-.1;
 for(let ray=1;ray<=12;ray++){const distance=ray*ray*8,xx=Math.round(k+dx*distance/stepX),zz=Math.round(j+dz*distance/stepZ);if(xx<0||xx>nx||zz<0||zz>nz)break;horizon=Math.max(horizon,(h[zz*(nx+1)+xx]-y-2)/distance)}
 (dir<4?horizonA:horizonB)[i*4+dir%4]=horizon;
 }
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('mountainHabitat',new T.BufferAttribute(habitat,2));g.setAttribute('terrainHorizonA',new T.BufferAttribute(horizonA,4));g.setAttribute('terrainHorizonB',new T.BufferAttribute(horizonB,4));
 const mat=new T.MeshStandardNodeMaterial({roughness:.96,envMapIntensity:.8,fog:false});
 // Reuse all existing vertex buffers. World-aligned procedural coordinates
 // subtract only the recentering origin, not the terrain's real metre scale.
 const q=positionWorld.sub(modelPosition),hab=attribute('mountainHabitat','vec2');
 const slope=normalWorld.y.clamp(0,1),cliff=slope.smoothstep(.48,.82).oneMinus();
 // Desktop distance LOD: 3 value-noise evaluations near/middle, none far.
 // Existing rock images (six triplanar reads) and density image reads are gone.
 const rockNoise=(mobile?attribute('uv','vec2').x:layer<2?mountainTriplanar(q,normalWorld,.045):float(.5)).toVar();
 const grain=layer===0&&!mobile?mountainGrain(q.mul(.42)):rockNoise;
 const grainVisibility=layer===0&&!mobile?mountainBandlimit(q,.42):float(0);
 const folded=q.y.mul(.075).add(q.x.mul(.019)).add(q.z.mul(.011)).add(rockNoise.sub(.5).mul(2.8));
 const strata=sin(folded).mul(.5).add(.5).toVar();
 const seams=strata.smoothstep(.03,.16).mul(strata.smoothstep(.86,.98).oneMinus());
 const granite=mix(color('#777b7b'),color('#afa597'),rockNoise.mul(.65).add(strata.mul(.35)));
 // The nearest range uses a 1K Cell Mode archive rock image, with the
 // previous shared rock texture as a nonfatal fallback. Three samples as before.
 // Larger, contrast-balanced full-colour projections retain visible rock forms
 // at river distance; no additional texture samples or image assets.
 const mountainRock=layer===0?(()=>{const w=normalWorld.abs().pow(4);const sum=w.x.add(w.y).add(w.z).max(.001),rock=a['mountain-color']??a['rock-color'];return texture(rock,q.yz.mul(.0022)).rgb.mul(w.x).add(texture(rock,q.xz.mul(.0022)).rgb.mul(w.y)).add(texture(rock,q.xy.mul(.0022)).rgb.mul(w.z)).div(sum)})():vec3(.20,.17,.14);
 const stone=granite.mul(attribute('color','vec3').mul(.55).add(.7)).mul(seams.mul(.14).add(.86)).mul(grain.sub(.5).mul(grainVisibility).mul(.14).add(1)).mul(mix(vec3(1),mountainRock.sub(vec3(.20,.17,.14)).mul(1.8).add(1).clamp(.58,1.48),mountainTextureStrength));
 const canopyNoise=rockNoise,grassNoise=attribute('color','vec3').g.clamp(0,1);
 const vegetation=mix(color('#182d25'),color('#44533a'),canopyNoise.mul(.72).add(grassNoise.mul(.28)));
 const grass=mix(color('#626450'),color('#818368'),rockNoise);
 const alpineMeadow=slope.smoothstep(.65,.9).mul(hab.y.oneMinus()).mul(q.y.smoothstep(10,120)).mul(q.y.smoothstep(c.height*.55,c.height*.72).oneMinus()).mul(.42);
 let surface=mix(mix(stone,grass,alpineMeadow),vegetation,hab.y.mul(.95));
 // Pale exposed granite below the snow line; snow remains slope/height masked.
 const peakRock=q.y.smoothstep(c.height*.48,c.height*.84).mul(hab.x.oneMinus()).mul(cliff.mul(.5).add(.5));
 surface=mix(surface,mix(color('#a7a7a0'),color('#cbc9bb'),rockNoise),peakRock.mul(.42));
 surface=mix(surface,mix(color('#a6b8c2'),color('#e0e5e3'),slope),hab.x);
 const ha=attribute('terrainHorizonA','vec4'),hb=attribute('terrainHorizonB','vec4');
 const horizon=ha.dot(mountainHorizonA).add(hb.dot(mountainHorizonB)).mul(mountainHorizonInverseWeight);
 const terrainLight=mountainHorizonElevation.sub(horizon).smoothstep(-.04,.055);
 const cloudShade=cloudLightTransmission(positionWorld,LIVE_SUN).oneMinus().mul(.27).mul(dayLight);
 surface=surface.mul(terrainLight.mul(.46).add(.54)).mul(cloudShade.oneMinus());
 // Secondary twilight illumination, strongest on exposed high snowy ridges;
 // not emissive whole-mountain paint. Local horizon still suppresses valleys.
 const summit=q.y.smoothstep(c.height*.42,c.height*.86);
 const orientation=normalLocal.xz.dot(LIVE_SUN.xz.normalize()).mul(.5).add(.5).clamp(0,1);
 const alpine=skyPhenomena.alpenglow.mul(summit).mul(orientation.mul(.7).add(.3)).mul(cloudShade.oneMinus());
 surface=surface.add(mix(color('#bf6659'),color('#edaa80'),LIVE_SUN.y.smoothstep(-.04,.045)).mul(alpine).mul(hab.x.mul(.45).add(.22)));
 surface=surface.add(skyPhenomena.auroralTint.mul(skyPhenomena.auroralLight).mul(summit.mul(.4).add(.15)).mul(hab.x.mul(.75).add(.08)).mul(.035));
 // Shared weather/chapter tint and density, height-dependent valley humidity.
 // Far range extinction is stronger, but summit microdetail is not sharpened.
 const weather=fog.fogDensity.mul(38).add(.36);
 // Bounded height-fog integral: low gaps contain more extinction, while high
 // crests remain readable. Dynamic fogTint is the existing live sky/chapter tint.
 const baseExtinction=float(.00021).mul(weather);
 const lowPool=q.y.max(0).mul(-.009).exp().mul(2.4).add(1);
 const haze=positionWorld.distance(cameraPosition).mul(baseExtinction).mul(lowPool).negate().exp().oneMinus().clamp(0,.90);
 mat.colorNode=surface;
 // Extinction mixes *lit radiance*, not rock albedo: fog must not be relit by
 // the mountain's sun-facing normal, particularly at dusk and in moonlight.
 mat.outputNode=vec4(mix(output.rgb,fog.fogTint,haze),output.a);
 mat.userData.dynamicAerialPerspective=true;
 // Radiance surrogate for very low-angle scattered skylight, not an emitting
 // rock material; tightly masked to exposed high relief and distance extinction.
 mat.emissiveNode=color('#e5a08d').mul(alpine).mul(hab.x.mul(.6).add(.20)).mul(.22).add(skyPhenomena.auroralTint.mul(skyPhenomena.auroralLight).mul(summit).mul(hab.x.mul(.6).add(.08)).mul(.008));
 if(layer===0||(!mobile&&layer===1))mat.normalNode=bumpMap(rockNoise.mul(.24).add(strata.mul(.06)).add(grain.sub(.5).mul(grainVisibility).mul(.035)).mul(cliff.mul(.8).add(.2)),float(layer===0?.32:.14));
 const mesh=new T.Mesh(g,mat);mesh.onBeforeRender=updateMountainLighting;mesh.name=`Alpine eroded massif ${layer+1}`;mesh.position.set(0,0,-c.distance);mesh.userData.distance=c.distance;mesh.userData.relief=true;mesh.userData.proceduralSurface=true;mesh.userData.surfaceImageSamples=layer===0?3:0;mesh.userData.surfaceNoiseEvaluations=!mobile&&layer<2?3:0;mesh.userData.mobileBakedNoise=mobile;mesh.userData.features=['domain-warped-massif','glacial-trough','cirques','drainage-erosion','talus','directional-horizon-shadows','alpine-meadows','slope-treeline','ridged-multifractal','triplanar-archived-rock','bandlimited-grain','height-pooled-mist','live-sky-aerial-perspective'];g.computeBoundingBox();g.computeBoundingSphere();scene.add(mesh);out.push(mesh);
 // Mountain-only tree silhouettes: rooted on the actual terrain; no changes to
 // the approved riverside trees. Sparse near treeline, absent on steep cliffs.
 if(layer===0){
 const tm=new T.MeshStandardNodeMaterial({roughness:1,fog:false,side:T.DoubleSide,alphaTest:.45});const treeSample=texture(a.trees,vec2(uv().x.mul(.5),uv().y));tm.colorNode=treeSample.rgb.mul(.72);tm.outputNode=vec4(mix(output.rgb,fog.fogTint,haze),output.a);tm.opacityNode=treeSample.a;
 const crownA=new T.PlaneGeometry(.65,1);crownA.translate(0,.5,0);const crownB=crownA.clone();crownB.rotateY(Math.PI/2);const cone=mergeGeometries([crownA,crownB]);crownA.dispose();crownB.dispose();
 const trees=new T.InstancedMesh(cone,tm,mobile?1000:2400);trees.name='Mountain slope conifer stands';const dummy=new T.Object3D(),tint=new T.Color();let count=0;
 for(let attempt=0;attempt<24000&&count<trees.instanceMatrix.count;attempt++){
 const k=1+Math.floor(hash(attempt,7,91)*(nx-2)),j=1+Math.floor(hash(attempt,9,91)*(nz-2)),i=j*(nx+1)+k;
 if(habitat[i*2+1]<.35||hash(attempt,11,91)>habitat[i*2+1]*.65||p.getZ(i)<-200)continue;
 const ht=5+hash(attempt,13,91)*8,xx=p.getX(i),zz=p.getZ(i);dummy.position.set(xx,h[i]-1,zz);dummy.scale.set(ht*.19,ht,ht*.19);dummy.rotation.y=hash(attempt,15,91)*6.28;dummy.updateMatrix();trees.setMatrixAt(count,dummy.matrix);tint.setHSL(.28,.10,.62+hash(attempt,17,91)*.20);trees.setColorAt(count,tint);count++;
 }trees.count=count;trees.instanceMatrix.needsUpdate=true;trees.computeBoundingSphere();mesh.add(trees);
 }
 // Procedural, depth-tested wisps live between and inside the 3-D terrain ranges. Rotated
 // billows use one moving arithmetic noise octave with soft radial falloff.
 // These are lightweight layered impostor fog, not volumetric cloud raymarching.
 for(let bank=0;bank<2;bank++){
 const mistMat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false});
 const v=uv().sub(.5),edge=float(1).sub(v.length().mul(2)).clamp(0,1).pow(1.7);
 const drift=vec2(time.mul(.0009),time.mul(-.00032));
 const density=mountainNoise(uv().mul(vec2(7,3)).add(drift.mul(4)).add(layer*3.71+bank*1.91));
 const pool=positionWorld.y.max(0).mul(-.006).exp().mul(.65).add(.35);
 mistMat.opacityNode=density.smoothstep(.39,.64).mul(edge).mul(bank===0?.26:.17).mul(pool).mul(fog.fogDensity.mul(95).add(.55).clamp(.5,1));
 mistMat.colorNode=fog.fogTint;
 const mist=new T.Mesh(new T.PlaneGeometry(c.width*.9,bank===0?210:155),mistMat);mist.name=`Depth-tested mountain cloud ${layer}-${bank}`;mist.position.set(bank===0?-c.width*.12:c.width*.17,c.height*(bank===0?.13:.29),bank===0?c.depth*.25:-c.depth*.13);mist.rotation.z=bank===0?.018:-.035;mist.renderOrder=3+layer;mesh.add(mist);
 }
 }
 return out;
}
