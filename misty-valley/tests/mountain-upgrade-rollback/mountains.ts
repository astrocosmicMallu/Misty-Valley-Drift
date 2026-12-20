import * as T from 'three/webgpu';
import {positionWorld,positionGeometry,normalLocal,cameraPosition,texture,mix,color,attribute,float,bumpMap} from 'three/tsl';
import type {Assets} from '../engine/setup';
// Geology-inspired authored relief, not a surveyed DEM or an erosion simulation.
// All landform/detail work is baked once into the ORIGINAL vertex/index budget.
const hash=(x:number,z:number,seed:number)=>{const n=Math.sin(x*127.1+z*311.7+seed*73.7)*43758.5453;return n-Math.floor(n)};
function noise(x:number,z:number,seed:number){const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return T.MathUtils.lerp(T.MathUtils.lerp(hash(i,j,seed),hash(i+1,j,seed),u),T.MathUtils.lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v)}
const profiles:number[][][]=[
 [[-540,65],[-447,117],[-395,91],[-346,171],[-319,135],[-281,151],[-229,88],[-186,138],[-158,117],[-119,174],[-98,126],[-59,75],[-12,18],[35,7],[79,34],[121,94],[151,144],[174,112],[191,130],[218,184],[237,150],[266,117],[294,141],[314,116],[344,172],[366,137],[407,102],[449,143],[484,112],[540,64]],
 [[-540,82],[-470,112],[-421,183],[-392,151],[-368,165],[-326,109],[-291,141],[-255,98],[-217,195],[-195,145],[-162,132],[-128,78],[-83,49],[-27,10],[32,15],[70,59],[107,126],[137,110],[173,174],[194,144],[225,161],[253,117],[288,206],[310,171],[332,149],[376,181],[405,128],[444,158],[487,97],[540,79]],
 [[-540,76],[-486,144],[-451,120],[-409,158],[-368,116],[-337,202],[-316,164],[-283,178],[-252,133],[-213,154],[-181,112],[-139,82],[-91,34],[-28,14],[37,11],[90,64],[132,143],[154,116],[183,199],[209,156],[240,177],[272,132],[312,163],[347,119],[386,186],[410,152],[452,134],[490,156],[540,90]]
];
function crestHeight(x:number,layer:number){const points=profiles[layer];x=T.MathUtils.clamp(x,-540,540);for(let i=0;i<points.length-1;i++){const [x0,y0]=points[i],[x1,y1]=points[i+1];if(x>=x0&&x<=x1){const u=(x-x0)/(x1-x0);return T.MathUtils.lerp(y0,y1,u)}}return 0}
export function buildMountains(scene:T.Scene,a:Assets,mobile:boolean){const out:T.Mesh[]=[];
 for(let layer=0;layer<3;layer++){
 const nx=mobile?192:360,nz=mobile?44:80,g=new T.PlaneGeometry(1040,180,nx,nz);g.rotateX(-Math.PI/2);const p=g.attributes.position,colors=new Float32Array(p.count*3),habitat=new Float32Array(p.count*2);
 const height=new Float32Array(p.count),shelter=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),z=p.getZ(i),seed=layer*19+7;
 const crest=-31+(noise(x*.010,0,seed)-.5)*32+(noise(x*.037,0,seed+1)-.5)*8;
 const dx=z-crest,front=Math.max(0,dx),distance=Math.abs(dx);
 // A narrow arete above a widening apron; avoids the old rounded extrusion.
 const width=(dx<0?49:44)+(noise(x*.018,0,seed+2)-.5)*19;
 const wall=Math.exp(-Math.pow(distance/width,.91));
 const warp=(noise(x*.018,z*.012,seed+3)-.5)*34;
 const flowX=x+warp+(noise(x*.042,z*.017,seed+4)-.5)*front*.33;
 const macro=noise(flowX*.031,z*.019,seed+5);
 const branches=1-Math.abs(noise(flowX*.073,z*.028,seed+6)*2-1);
 const crags=noise(flowX*.16,z*.11,seed+7)-.5;
 const peak=crestHeight(x+(noise(x*.035,z*.018,seed+8)-.5)*distance*.22,layer);
 const relief=((macro-.5)*27+(branches-.5)*13+crags*5)*Math.sqrt(wall);
 const channels=Math.pow(1-branches,2.2)*Math.min(18,front*.48)*wall;
 // Unequal glacial hollows: cuts are confined to the face, not repeated rings.
 const bowlCenters=layer===0?[-293,-151,179,302]:layer===1?[-354,-175,132,344]:[-409,-248,241,403];
 let hollow=0;for(let k=0;k<bowlCenters.length;k++){const bx=(x-bowlCenters[k])/(24+k%2*10),bz=(dx-25-k%2*11)/31;hollow+=Math.exp(-bx*bx-bz*bz)*(13+k*2)}
 const apron=(1-wall)*Math.exp(-distance/105)*12;
 const y=peak*wall+relief-channels-hollow+apron-19;
 height[i]=y;shelter[i]=channels+hollow*.32;p.setY(i,y);
 }
 g.computeVertexNormals();const normals=g.attributes.normal;
 for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
 const i=j*(nx+1)+k,h=height[i],slope=normals.getY(i),x=p.getX(i),z=p.getZ(i),seed=layer*19+7;
 let cavity=0;if(j>0&&j<nz&&k>0&&k<nx){const neighbour=(height[i-1]+height[i+1]+height[i-nx-1]+height[i+nx+1])*.25;cavity=T.MathUtils.clamp((neighbour-h)*.20,0,.30)}
 // Broad lithology and fracture staining; no equally spaced horizontal stripes.
 const mineral=noise(x*.019,z*.025,seed+11),fracture=noise(x*.075+z*.032,z*.041,seed+12);
 const stain=T.MathUtils.smoothstep(fracture,.55,.88)*.13;
 const scree=T.MathUtils.smoothstep(slope,.48,.85)*(1-T.MathUtils.smoothstep(h,40,100));
 const shade=(1-cavity)*(1-Math.min(.20,shelter[i]*.012));
 colors[i*3]=(.43+mineral*.26+stain+scree*.06)*shade;
 colors[i*3+1]=(.44+mineral*.23+stain*.32+scree*.035)*shade;
 colors[i*3+2]=(.44+mineral*.20-stain*.20)*shade;
 const patch=noise(x*.055,z*.066,seed+13),wind=noise(x*.16,z*.12,seed+14);
 // Snow survives in high retaining shelves and sheltered cuts, not every summit.
 const snow=T.MathUtils.smoothstep(h+patch*24+shelter[i]*1.1,135+layer*4,173+layer*4)*T.MathUtils.smoothstep(slope,.29,.78)*T.MathUtils.smoothstep(patch+wind*.3,.22,.65);
 const forest=(1-T.MathUtils.smoothstep(h+patch*13,14,54))*T.MathUtils.smoothstep(slope,.40,.84);
 habitat[i*2]=snow;habitat[i*2+1]=forest;
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('mountainHabitat',new T.BufferAttribute(habitat,2));
 const mat=new T.MeshStandardNodeMaterial({roughness:.94,envMapIntensity:1.05,fog:false});
 const q=positionGeometry,weights=normalLocal.abs().pow(4),w=weights.div(weights.x.add(weights.y).add(weights.z));
 // Reuse existing triplanar rock: same three texture samples as before.
 const rock=texture(a['rock-color'],q.yz.mul(.043)).rgb.mul(w.x).add(texture(a['rock-color'],q.xz.mul(.043)).rgb.mul(w.y)).add(texture(a['rock-color'],q.xy.mul(.043)).rgb.mul(w.z));
 const rockTint=rock.mul(1.65).mul(attribute('color','vec3'));
 mat.normalNode=bumpMap(rock.r,float(.65));
 const habitatNode=attribute('mountainHabitat','vec2');
 const forest=mix(color('#293c2d'),color('#53634a'),rock.r.clamp(0,1));
 const land=mix(rockTint,forest,habitatNode.y.mul(.78));
 const snow=mix(color('#a3b7c3'),color('#e1e4df'),normalLocal.y.clamp(0,1));
 const surface=mix(land,snow,habitatNode.x);
 const haze=positionWorld.distance(cameraPosition).mul(-.00085).exp().oneMinus().clamp(0,.66);
 mat.colorNode=mix(surface,scene.userData.journeyFog.fogTint,haze);
 const mesh=new T.Mesh(g,mat);mesh.name=`Glacial ridge massif ${layer+1}`;mesh.position.set(0,0,-300-layer*65);mesh.userData.relief=true;mesh.userData.features=['distinct-aretes','branching-gullies','cirque-hollows','scree','fracture-staining','sheltered-snow','triplanar-rock'];g.computeBoundingBox();scene.add(mesh);out.push(mesh);
 }return out;
}
