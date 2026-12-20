import {riverReceiverMask,causticUV} from './riverLighting';
import {forestBend} from './forestWind';
import {cloudLightTransmission} from './skyWeather';
import {LIVE_SUN} from '../engine/solar';
import {bankHabitat} from './bankHabitat';
import {Riparian} from './riparian';
import {buildBirches} from './birch';
import {journeyAt} from './journey';
import {Riverbed} from './riverbed';
import {buildMountains} from './mountains';
import {WaterCaustics} from './caustics';
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { positionLocal, positionGeometry, positionWorld, sin, cos, time, vec3, float, mix, color, normalWorld, texture, uv, instanceIndex, uniform, vec2, normalMap, attribute } from 'three/tsl';
import { type Assets,pbr } from '../engine/setup';
import {center,halfWidth,rand,groundY,groundYInChannel} from './riverProfile';
export {center,halfWidth,rand,groundY} from './riverProfile';
const obj=new THREE.Object3D();
const PEBBLE_PALETTE=['#8b8d7d','#aaa28a','#6c746c','#8e7b67','#b2b0a0','#5c6867'].map(c=>new THREE.Color(c));
const GRASS_CAPACITY=15500;
function matrix(mesh:THREE.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy=sx,sz=sx,rot=0){obj.position.set(x,y,z);obj.rotation.set(0,rot,0);obj.scale.set(sx,sy,sz);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)}
function pineGeometry(){const gs:THREE.BufferGeometry[]=[];for(let i=0;i<2;i++){const g=new THREE.PlaneGeometry(8,14,2,10);g.translate(0,7,0);g.rotateY(i*Math.PI/2);gs.push(g)}const out=mergeGeometries(gs)!;gs.forEach(g=>g.dispose());return out}
/** Eleven curved, tapered blades per tuft, with stable per-blade colour.
 * Wider blades hold their shape at a distance without more triangles or draws. */
function grassGeometry(){const p:number[]=[],uv:number[]=[],tone:number[]=[],ix:number[]=[];for(let b=0;b<11;b++){const a=b*2.399;const x=Math.sin(a)*.22,z=Math.cos(a)*.22,h=.55+rand(b)*.65,w=.021+rand(b+8)*.016;const tint=rand(b+144);const base=p.length/3;for(let j=0;j<4;j++){const t=j/3;const bend=t*t*(.12+rand(b+39)*.35),width=w*Math.pow(1-t,.7);p.push(x+Math.cos(a)*(-width)+Math.sin(a)*bend,t*h,z+Math.sin(a)*(-width)+Math.cos(a)*bend,x+Math.cos(a)*width+Math.sin(a)*bend,t*h,z+Math.sin(a)*width+Math.cos(a)*bend);uv.push(0,t,1,t);tone.push(tint,tint);if(j<3){const i=base+j*2;ix.push(i,i+1,i+2,i+1,i+3,i+2)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('grassTone',new THREE.Float32BufferAttribute(tone,1));g.setIndex(ix);g.computeVertexNormals();return g}
function fernGeometry(){const gs:THREE.BufferGeometry[]=[];for(let b=0;b<7;b++){const a=b*2.399;for(let j=1;j<10;j++){const t=j/10;for(const side of [-1,1]){const len=Math.sin(t*Math.PI)*.25;const g=new THREE.PlaneGeometry(len,.065,2,1);const lp=g.attributes.position;for(let k=0;k<lp.count;k++)lp.setY(k,lp.getY(k)*(1-Math.abs(lp.getX(k))/(len*.51)));g.computeVertexNormals();g.rotateZ(side*.4);g.rotateX(-Math.PI*.45);g.translate(side*len*.4,t*.48+Math.sin(t*Math.PI)*.3,t*.78);g.rotateY(a);gs.push(g)}}}return mergeGeometries(gs)}
export class Landscape{
 private canyonLeafTint=new THREE.Color('#c6a66c');private instanceTint=new THREE.Color();
 riparian:Riparian;birches:ReturnType<typeof buildBirches>;bankRock=uniform(0);bed:Riverbed;caustics:WaterCaustics;windClock=uniform(0);terrain:THREE.Mesh;trees:THREE.InstancedMesh;trunks:THREE.InstancedMesh;rocks:THREE.InstancedMesh;grass:THREE.InstancedMesh;ferns:THREE.InstancedMesh;logs:THREE.InstancedMesh;pebbles:THREE.InstancedMesh;mountains:THREE.Mesh[]=[];start=-9999;obstacles:{x:number,s:number,r:number,kind?:'rock'|'log',top?:number}[]=[];high=true;
 constructor(public scene:THREE.Scene,a:Assets,mobile:boolean,private compatibility:boolean){
 this.riparian=new Riparian(scene,a,this.windClock);this.caustics=new WaterCaustics(mobile);scene.userData.riverCaustics=this.caustics;this.birches=buildBirches(scene,this.windClock,a['birch-canopy']);
 const ground=pbr(a,'ground',0x899b63);ground.roughness=.95;
 const shoreline=positionWorld.y.smoothstep(-.04,.32);const groundUV=positionWorld.xz.mul(.23);const bedUV=positionWorld.xz.mul(.47);
 const baseFocused=mix(texture(this.caustics.a,causticUV()).r,texture(this.caustics.b,causticUV()).r,this.caustics.blend);
 const localUV=positionWorld.xz.sub(this.caustics.origin).div(vec2(12,16));
 const localWeight=localUV.x.smoothstep(.02,.13).mul(localUV.x.oneMinus().smoothstep(.02,.13)).mul(localUV.y.smoothstep(.02,.13)).mul(localUV.y.oneMinus().smoothstep(.02,.13));
 const localFocused=mix(texture(this.caustics.localA,localUV).r,texture(this.caustics.localB,localUV).r,this.caustics.blend);
 const habitat=sin(positionWorld.x.mul(.19).add(positionWorld.z.mul(.07))).mul(.2).add(.8);
 const depthScale=positionWorld.y.negate().max(.25).clamp(.25,3.5).mul(-.17).exp();
 const focused=mix(baseFocused,localFocused,localWeight).mul(habitat).mul(depthScale).mul(cloudLightTransmission(positionWorld,LIVE_SUN));const submerged=riverReceiverMask();
 const st=positionWorld.z.negate(),cx=sin(st.mul(.013)).mul(14).add(sin(st.mul(.032)).mul(4));
 const bank=positionWorld.x.sub(cx).abs().div(sin(st.mul(.021)).mul(2).add(11.5).sub(cos(st.mul(.025).sub(1.3)).mul(.5).add(.5).pow(8).mul(2.2)));
 const riffle=cos(st.mul(.036)).mul(.5).add(.5).pow(3);
 const sedimentPatch=sin(positionWorld.x.mul(.39).add(st.mul(.083)).add(sin(st.mul(.027)).mul(2))).mul(.5).add(.5);
 const sand=bank.smoothstep(.42,.86).mul(sedimentPatch.mul(.75).add(.25)).mul(float(1).sub(riffle.mul(.65)));
 const moss=bank.smoothstep(.42,.86).mul(bank.smoothstep(.92,1).oneMinus()).mul(sin(st.mul(.092).add(positionWorld.x.mul(.23))).mul(.5).add(.5)).mul(sand.mul(.7).oneMinus());
 const gravelTex=texture(a['riverbed-color'],bedUV).rgb;
 const broadGravel=texture(a['riverbed-color'],positionWorld.xz.mul(.137).add(vec2(.31,.67))).rgb;
 const mixedGravel=mix(gravelTex,broadGravel,.2).mul(vec3(.97,.9,.73));
 const sandGrain=texture(a['rock-color'],positionWorld.xz.mul(3.2)).r.mul(.14).add(.78);
 const sandWaves=sin(st.mul(6).add(sin(positionWorld.x.mul(.8)).mul(2))).mul(sand);
 const sandColor=vec3(.46,.40,.28).mul(sandGrain).mul(sin(st.mul(6).add(sin(positionWorld.x.mul(.8)).mul(2))).mul(.035).add(.965));
 const bedBase=mix(mix(mixedGravel,sandColor,sand.smoothstep(.15,.7)),mixedGravel.mul(vec3(.43,.58,.29)),moss.mul(.4));
 const bankN=normalWorld.abs().pow(4),bankW=bankN.div(bankN.x.add(bankN.y).add(bankN.z));
 const bankTexture=texture(a['rock-color'],positionWorld.yz.mul(.18)).rgb.mul(bankW.x).add(texture(a['rock-color'],positionWorld.xz.mul(.18)).rgb.mul(bankW.y)).add(texture(a['rock-color'],positionWorld.xy.mul(.18)).rgb.mul(bankW.z));
 const wetBank=float(1).sub(positionWorld.y.smoothstep(.015,.38));
 ground.colorNode=mix(bedBase,mix(texture(a['ground-color'],groundUV).rgb.mul(vec3(.43,1.05,.31)),bankTexture.mul(vec3(1.12,.80,.52)),this.bankRock),shoreline).mul(mix(float(1),float(.65),wetBank)).mul(float(1).add(focused.sub(.07).max(0).pow(.85).mul(submerged).mul(2.7).mul(this.caustics.strength)));
 ground.normalNode=normalMap(mix(mix(texture(a['riverbed-normal'],bedUV).xyz,texture(a['rock-normal'],positionWorld.xz.mul(3.2)).xyz,sand.smoothstep(.15,.7)),texture(a['ground-normal'],groundUV).xyz,shoreline),vec2(.55));
 ground.normalNode=(ground.normalNode as THREE.Node<'vec3'>).add(vec3(sandWaves.mul(.025),0,0)).normalize();
 ground.roughnessNode=mix(mix(float(.76).add(sand.mul(.15)),texture(a['ground-rough'],groundUV).r,shoreline),float(.22),wetBank.mul(.8));
 this.bed=new Riverbed(scene,a,mobile,ground,float(focused.mul(submerged).mul(this.caustics.strength)));
 // Caustic energy modulates the receiving PBR albedo; old glowing sine-grid removed.

 // Geometry UVs retain meter-scaled detail across every recycled strip.
 const geo=new THREE.PlaneGeometry(220,420,110,168);geo.rotateX(-Math.PI/2);
 // Stream rows run downstream (-Z), opposite PlaneGeometry's original row order.
 // Reverse winding once so the riverbed and banks face upward, not into the earth.
 const indices=geo.getIndex()!;for(let i=0;i<indices.count;i+=3){const b=indices.getX(i+1);indices.setX(i+1,indices.getX(i+2));indices.setX(i+2,b)}
 this.terrain=new THREE.Mesh(geo,ground);this.terrain.castShadow=true;this.terrain.receiveShadow=true;scene.add(this.terrain);
 const bark=pbr(a,'bark',0x8c8571);const trunkG=new THREE.CylinderGeometry(.11,.25,2.5,8,4);trunkG.translate(0,1.25,0);
 const branches:THREE.BufferGeometry[]=[trunkG];for(let j=0;j<0;j++){const g=new THREE.CylinderGeometry(.015,.075,2.3,5);g.rotateZ(1.12);g.rotateY(j*2.4);g.translate(Math.sin(j*2.4)*.65,3+j*.85,Math.cos(j*2.4)*.65);branches.push(g)}
 this.trunks=new THREE.InstancedMesh(mergeGeometries(branches),bark,620);this.trunks.castShadow=true;this.trunks.receiveShadow=true;
 const leaf=new THREE.MeshStandardNodeMaterial({map:a.trees,alphaTest:.45,side:THREE.DoubleSide,roughnessMap:a['ground-rough'],normalMap:a['ground-normal'],normalScale:new THREE.Vector2(.02,.02),roughness:1,color:0xffffff});
 const treeUV=vec2(uv().x.mul(.5).add(instanceIndex.mod(5).equal(0).select(.5,0)),uv().y);const treeTex=texture(a.trees,treeUV);leaf.colorNode=treeTex.rgb.mul(.96);leaf.opacityNode=treeTex.a;
 // Instance transforms are already in positionLocal here: use geometry height to
 // pin roots, not transformed world height. Broad gusts plus crown flutter.
 leaf.positionNode=positionLocal.add(forestBend(this.windClock,14,.82,.06));

 this.trees=new THREE.InstancedMesh(pineGeometry(),leaf,620);this.trees.castShadow=true;this.trees.receiveShadow=true;
 const rock=pbr(a,'rock',0x737e65);rock.roughness=.66;rock.colorNode=texture(a['rock-color'],uv()).mul(mix(color('#68786a'),color('#d2d8b4'),positionWorld.y.smoothstep(-.2,2))).mul(float(1).add(focused.pow(.85).mul(submerged).mul(3).mul(this.caustics.strength)));
 const rockG=new THREE.IcosahedronGeometry(1,3);const rp=rockG.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i);const k=1+Math.sin(x*7+y*4)*Math.cos(z*6+x)*.14;rp.setXYZ(i,x*k,y*k,z*k)}rockG.computeVertexNormals();
 this.rocks=new THREE.InstancedMesh(rockG,rock,240);this.rocks.castShadow=true;this.rocks.receiveShadow=true;
 const pebbleG=new THREE.SphereGeometry(1,16,12);const pp=pebbleG.attributes.position;for(let i=0;i<pp.count;i++){const x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i);const f=1+.055*Math.sin(x*3+z*2)*Math.cos(y*4);pp.setXYZ(i,x*f,y*f,z*f)}pebbleG.computeVertexNormals();const pebbleM=new THREE.MeshPhysicalNodeMaterial({roughness:.38,clearcoat:.65,clearcoatRoughness:.23,normalMap:a['rock-normal'],normalScale:new THREE.Vector2(.12,.12)});pebbleM.colorNode=vec3(1).mul(float(1).add(focused.pow(.85).mul(submerged).mul(3.5).mul(this.caustics.strength)));this.pebbles=new THREE.InstancedMesh(pebbleG,pebbleM,650);this.pebbles.receiveShadow=true;
 const grassMat=new THREE.MeshStandardNodeMaterial({roughness:.9,color:0x687c38});grassMat.side=THREE.DoubleSide;grassMat.colorNode=mix(color('#31512a'),mix(color('#72a64d'),color('#a0ae67'),attribute('grassTone','float').mul(.48)),positionGeometry.y.smoothstep(0,1.05)).mul(sin(positionWorld.z.mul(.5).add(positionWorld.x)).mul(.10).add(.90));grassMat.positionNode=positionLocal.add(forestBend(this.windClock,1.2,.19,.025));
 this.grass=new THREE.InstancedMesh(grassGeometry(),grassMat,GRASS_CAPACITY);this.grass.receiveShadow=true;
 const fernMat=grassMat.clone();fernMat.colorNode=mix(color('#27532c'),color('#8ab754'),positionGeometry.y);this.ferns=new THREE.InstancedMesh(fernGeometry(),fernMat,1400);this.ferns.receiveShadow=true;
 const logGeo=new THREE.CylinderGeometry(.26,.34,7,10);logGeo.rotateZ(Math.PI/2);this.logs=new THREE.InstancedMesh(logGeo,bark,12);this.logs.castShadow=true;this.logs.receiveShadow=true;
 scene.add(this.trunks,this.trees,this.rocks,this.pebbles,this.grass,this.ferns,this.logs);
 this.mountains=buildMountains(scene,a,mobile);
 // Original trees restored; experimental near conifers are no longer drawn.
 for(const retired of [this.riparian.cedars,this.riparian.wood]){retired.visible=false;retired.castShadow=false}
 this.setQuality(!mobile);this.update(0);
 }
 setQuality(high:boolean){this.high=high;this.riparian.setQuality(high);this.birches.crown.count=this.birches.trunks.count=high?420:240;this.trees.count=this.trunks.count=high?620:360;this.grass.count=high?GRASS_CAPACITY:7200;this.ferns.count=high?1400:650;this.bed.setQuality(high);if(this.compatibility){this.riparian.cedars.count=this.riparian.wood.count=high?28:16;this.riparian.willows.count=this.riparian.stems.count=high?70:40;this.riparian.sedges.count=high?1000:500;this.riparian.litter.count=high?700:350;this.grass.count=high?7800:3900;this.ferns.count=high?700:350}for(const m of [this.trees,this.trunks,this.grass,this.ferns,this.birches.crown,this.birches.trunks,...this.riparian.meshes])m.boundingSphere=null}
 update(distance:number){
 this.riparian.update(distance);this.bed.update(distance);const chapter=journeyAt(distance);this.bankRock.value=chapter.birch*.28+chapter.canyon*.86;this.birches.leafTint.value.set('#b5c5a0').lerp(this.canyonLeafTint,chapter.canyon);
 const mountainX=center(distance)*.5;for(let i=0;i<this.mountains.length;i++){this.mountains[i].position.z=-distance-(this.mountains[i].userData.distance??(300+i*65));this.mountains[i].position.x=mountainX}
 const start=Math.floor(distance/65)*65-70;if(start===this.start)return;this.start=start;this.obstacles=[];
 const slot=(seed:number)=>{const base=rand(seed)*420;return base+Math.ceil((start-base)/420)*420};
 const pos=this.terrain.geometry.attributes.position;const uv=this.terrain.geometry.attributes.uv;const cols=111;
 for(let row=0;row<=168;row++){const s=start+row/168*420,channelCenter=center(s),width=halfWidth(s),rowChapter=journeyAt(s);for(let col=0;col<cols;col++){const i=row*cols+col,x=channelCenter+(col/110-.5)*220;pos.setXYZ(i,x,groundYInChannel(x,s,channelCenter,width,rowChapter)-(Math.abs(x-channelCenter)<width? .14:0),-s);uv.setXY(i,x*.18,s*.18)}}pos.needsUpdate=true;uv.needsUpdate=true;this.terrain.geometry.computeVertexNormals();this.terrain.geometry.computeBoundingSphere();
 for(let i=0;i<620;i++){const s=slot(i+8),side=i%2?1:-1;const off=halfWidth(s)+3+Math.pow(rand(i+90),1.5)*70;const x=center(s)+side*off;const chapter=journeyAt(s);const scale=(.65+rand(i+182)*1.05)*Math.max(.68,chapter.cedar+chapter.birch*.17);const y=groundY(x,s)-.15;const rot=rand(i+24)*6.28;matrix(this.trees,i,x,y,-s,scale,scale*(1+rand(i+33)*.25),scale,rot);matrix(this.trunks,i,x,y,-s,scale,scale*(1+rand(i+33)*.25),scale,rot);this.instanceTint.setHSL(.17,.05,.80+rand(i+4)*.18);this.trees.setColorAt(i,this.instanceTint)}
 for(let i=0;i<420;i++){const s=slot(i+3178),chapter=journeyAt(s);const x=center(s)+(i%2?1:-1)*(halfWidth(s)+2+rand(i+823)*37);const scale=(.75+rand(i+521)*.65)*(chapter.cedar*.10+chapter.birch+chapter.canyon*.30*Math.exp(-Math.max(0,Math.abs(x-center(s))-halfWidth(s)-9)*.2));const y=groundY(x,s),rot=rand(i+671)*6.28;matrix(this.birches.crown,i,x,y,-s,scale,scale,scale,rot);matrix(this.birches.trunks,i,x,y,-s,scale,scale,scale,rot)}
 this.birches.crown.instanceMatrix.needsUpdate=true;this.birches.trunks.instanceMatrix.needsUpdate=true;this.birches.crown.computeBoundingSphere();this.birches.trunks.computeBoundingSphere();
 for(let i=0;i<240;i++){const s=slot(i+2000);let x=center(s)+(i%2?1:-1)*(halfWidth(s)-1+rand(i+900)*12);if(i%11===0&&s>30)x=center(s)+(rand(i+831)-.5)*15;const r=.5+rand(i+500)*2;const y=groundY(x,s)+r*.22;matrix(this.rocks,i,x,y,-s,r,r*(.5+rand(i+700)*.5),r*.85,rand(i+1000)*6.28);if(Math.abs(x-center(s))<halfWidth(s)+r*.6)this.obstacles.push({x,s,r:r*.9,kind:'rock',top:y+r*.85})}
 for(let i=0;i<650;i++){const s=slot(i+1781);const x=center(s)+(rand(i+42)-.5)*halfWidth(s)*2;const r=.08+rand(i+623)*.35;matrix(this.pebbles,i,x,groundY(x,s)+.04,-s,r,r*(.38+rand(i+6)*.35),r*(.7+rand(i+9)*.35),rand(i)*6);this.pebbles.setColorAt(i,PEBBLE_PALETTE[i%PEBBLE_PALETTE.length])}
 for(let i=0;i<GRASS_CAPACITY;i++){const s=slot(i+428);const side=i%2?1:-1,c=center(s),width=halfWidth(s),chapter=journeyAt(s);const x=c+side*(width+rand(i+555)*8);const patch=.35+.65*Math.pow(.5+.5*Math.sin(s*.11+Math.sin(x*.6)*2),2);const h=(.32+rand(i+401)*.8)*(1-chapter.canyon*.85)*patch;const site=bankHabitat(s,side,Math.abs(x-c)-width,c,width,chapter),fit=h*Math.sqrt(site.soil);matrix(this.grass,i,x,groundYInChannel(x,s,c,width,chapter)-.05,-s,fit,fit,fit,rand(i+251)*6.28)}
 for(let i=0;i<1400;i++){const s=slot(i+6428);const x=center(s)+(i%2?1:-1)*(halfWidth(s)+.25+rand(i+555)*7.5);const h=(1.4+rand(i+9401)*1.8)*(1-journeyAt(s).canyon*.93);matrix(this.ferns,i,x,groundY(x,s),-s,h,h,h,rand(i+8251)*6.28)}
 for(let i=0;i<12;i++){const s=slot(i+984);const x=center(s)+(i%2?1:-1)*(halfWidth(s)+.5);matrix(this.logs,i,x,.05,-s,1,1,1,(i%2?1:-1)*.5);this.obstacles.push({x,s,r:1.1,kind:'log',top:.32})}
 for(const m of [this.trees,this.trunks,this.rocks,this.pebbles,this.grass,this.ferns,this.logs]){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere()}if(this.trees.instanceColor)this.trees.instanceColor.needsUpdate=true;
 for(let i=0;i<this.mountains.length;i++){this.mountains[i].position.z=-distance-(this.mountains[i].userData.distance??(300+i*65));this.mountains[i].position.x=center(distance)*.5}
 }
}
