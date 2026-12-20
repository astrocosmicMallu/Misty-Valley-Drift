import * as T from 'three/webgpu';
import {texture,uv,vec3,vec2,uniform,viewportLinearDepth,linearDepth,cameraFar,materialOpacity} from 'three/tsl';
import {foliageStar,foliageLighting} from '../src/world/foliage';
import {buildBirches} from '../src/world/birch';
import {WaterCaustics} from '../src/world/caustics';
import {underwaterCaustic} from '../src/world/riverLighting';
import {LIVE_SUN,SUN_DIRECTION} from '../src/engine/solar';
import {solarPower} from '../src/engine/celestial';
(async()=>{
 const gpu=new URLSearchParams(location.search).has('gpu');const renderer=new T.WebGPURenderer({forceWebGL:!gpu,antialias:true});renderer.setSize(480,320);await renderer.init();renderer.shadowMap.enabled=true;document.body.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color('#9dafb5');scene.add(new T.HemisphereLight('#cfdfed','#172519',1.5));const sun=new T.DirectionalLight('#ffe1ab',3);sun.castShadow=true;sun.shadow.mapSize.setScalar(256);sun.position.set(-14,20,-12);scene.add(sun);LIVE_SUN.value.copy(sun.position).normalize();SUN_DIRECTION.copy(LIVE_SUN.value);solarPower.value=1;
 const l=new T.TextureLoader(),atlas=await l.loadAsync('/assets/trees.webp'),birch=await l.loadAsync('/assets/birch-canopy.webp');atlas.colorSpace=birch.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:1});foliageLighting(m,texture(atlas,vec2(uv().x.mul(.5),uv().y)).rgb,texture(atlas,vec2(uv().x.mul(.5),uv().y)).a,14);
 const g=foliageStar(8,14,7,6),trees=new T.InstancedMesh(g,m,32),o=new T.Object3D();for(let i=0;i<32;i++){o.position.set((i%2?1:-1)*(13+(i%4)*3),.1,-Math.floor(i/2)*6);o.rotation.y=i*2.399;o.scale.setScalar(i%5===0?.45:.85+(i%3)*.16);o.updateMatrix();trees.setMatrixAt(i,o.matrix)}scene.add(trees);
 const b=buildBirches(scene,uniform(0),birch);b.crown.count=b.trunks.count=6;for(let i=0;i<6;i++){o.position.set((i%2?1:-1)*13,0,-i*9-3);o.scale.setScalar(1.3);o.updateMatrix();b.crown.setMatrixAt(i,o.matrix);b.trunks.setMatrixAt(i,o.matrix)}
 const c=new WaterCaustics(false);scene.userData.riverCaustics=c;c.update(1,0,12);const bedM=new T.MeshStandardNodeMaterial({color:'#a49d82',roughness:.85});bedM.colorNode=vec3(.38,.33,.24).mul(underwaterCaustic(scene));const bed=new T.Mesh(new T.PlaneGeometry(110,180),bedM);bed.rotation.x=-Math.PI/2;bed.position.set(0,-.9,-55);scene.add(bed);
 const bankM=new T.MeshStandardNodeMaterial({color:'#1e2c19'});for(const x of [-28,28]){const bank=new T.Mesh(new T.BoxGeometry(32,2,180),bankM);bank.position.set(x,-.9,-55);scene.add(bank)}
 const mistM=new T.MeshBasicNodeMaterial({color:'#cedcdb',transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});const mistUV=uv().sub(.5).mul(2);mistM.opacityNode=mistUV.mul(mistUV).dot(vec2(1)).oneMinus().max(0).pow(2).mul(viewportLinearDepth.sub(linearDepth()).mul(cameraFar).smoothstep(0,1.8)).mul(materialOpacity);const mist=new T.Mesh(new T.PlaneGeometry(58,5),mistM);mist.position.set(0,1,-20);mist.renderOrder=3;scene.add(mist);
 const camera=new T.PerspectiveCamera(54,1.5,.1,400);camera.position.set(0,4,14);camera.lookAt(0,2,-32);
 const rt=new T.RenderTarget(480,320);const capture=async()=>{renderer.setRenderTarget(rt);renderer.render(scene,camera);const bytes=await renderer.readRenderTargetPixelsAsync(rt,0,0,480,320);renderer.setRenderTarget(null);const c=document.createElement('canvas');c.width=480;c.height=320;const d=new Uint8ClampedArray(bytes.length);for(let y=0;y<320;y++)d.set(bytes.subarray(y*1920,(y+1)*1920),(gpu?y:319-y)*1920);c.getContext('2d')!.putImageData(new ImageData(d,480,320),0,0);return c.toDataURL()};await renderer.compileAsync(scene,camera);const proof=await capture();camera.position.set(18,4,4);camera.lookAt(12,5,-26);const angle=await capture();
 const data=c.a.image.data as Uint8Array;let min=255,max=0,sum=0;for(let i=0;i<data.length;i+=4){min=Math.min(min,data[i]);max=Math.max(max,data[i]);sum+=data[i]}
 (window as any).result={proof,angle,stats:{gpu,backend:renderer.backend.constructor.name,memory:renderer.info.memory,cedarVertices:g.attributes.position.count,cedarTriangles:g.index!.count/3,birchVertices:b.crown.geometry.attributes.position.count,caustic:{min,max,mean:sum/(data.length/4),textures:4,bytes:data.byteLength*4}}};
})().catch(e=>{(window as any).failure=String(e);console.error(e)});
