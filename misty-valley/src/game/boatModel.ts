import * as T from 'three/webgpu';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import type {Assets} from '../engine/setup';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Touring-kayak geometry with locally bundled CC0 photographic wood PBR. */
export function buildBoat(group:T.Group,paddle:T.Group,assets:Assets){
 const cedar=new T.MeshPhysicalNodeMaterial({map:assets['boat-color'],normalMap:assets['boat-normal'],normalScale:new T.Vector2(.11,.11),roughnessMap:assets['boat-rough'],roughness:.55,clearcoat:1,clearcoatRoughness:.095,ior:1.5});
 const trim=new T.MeshPhysicalNodeMaterial({color:'#6b4128',roughness:.3,clearcoat:.85,clearcoatRoughness:.2});
 const rubber=new T.MeshPhysicalNodeMaterial({color:'#222723',roughness:.83});
 const metal=new T.MeshPhysicalNodeMaterial({color:'#9ca7aa',metalness:.95,roughness:.28});
 const weave=document.createElement('canvas');weave.width=weave.height=256;const wc=weave.getContext('2d')!;wc.fillStyle='#343936';wc.fillRect(0,0,256,256);
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){const horizontal=(i+j)%4<2;const gradient=horizontal?wc.createLinearGradient(0,j*8,0,j*8+8):wc.createLinearGradient(i*8,0,i*8+8,0);gradient.addColorStop(0,'#292e2b');gradient.addColorStop(.5,'#434944');gradient.addColorStop(1,'#303530');wc.fillStyle=gradient;wc.fillRect(i*8,j*8,8,8);wc.strokeStyle='rgba(140,149,137,.12)';for(let n=1;n<8;n+=2){wc.beginPath();if(horizontal){wc.moveTo(i*8,j*8+n);wc.lineTo(i*8+8,j*8+n)}else{wc.moveTo(i*8+n,j*8);wc.lineTo(i*8+n,j*8+8)}wc.stroke()}}
 const carbonMap=new T.CanvasTexture(weave);carbonMap.colorSpace=T.SRGBColorSpace;carbonMap.wrapS=carbonMap.wrapT=T.RepeatWrapping;carbonMap.repeat.set(3,12);carbonMap.anisotropy=4;
 const carbon=new T.MeshPhysicalNodeMaterial({map:carbonMap,color:'#a8b0ab',roughness:.34,metalness:.12,clearcoat:.65,clearcoatRoughness:.22});
 const cloth=new T.MeshPhysicalNodeMaterial({color:'#343b35',roughness:.97});
 const add=(g:T.BufferGeometry,m:T.Material,parent=group)=>{const o=new T.Mesh(g,m);parent.add(o);return o};
 const tube=(points:T.Vector3[],radius:number,m:T.Material,parent=group,closed=false)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),Math.max(12,points.length*3),radius,6,closed),m,parent);
 const width=(t:number)=>Math.max(.004,Math.sin(Math.PI*Math.pow(t,.72))*.495);
 const deckY=(x:number,z:number)=>{const t=T.MathUtils.clamp((.8-z)/4.45,0,1);const w=width(t);const crown=.13*Math.pow(Math.max(0,1-(x/w)**2),.72);const cockpit=Math.sqrt((x/.39)**2+((z-.02)/.68)**2);const recess=.063*Math.exp(-Math.pow((cockpit-1)/.29,2));return .185+t*.095+crown-recess};
 const pos:number[]=[],uv:number[]=[],ix:number[]=[];const rows=100,cols=40;
 for(let j=0;j<=rows;j++){const t=j/rows,z=.8-4.45*t,w=width(t);for(let k=0;k<=cols;k++){const a=k/cols*Math.PI;pos.push(Math.cos(a)*w,.185+t*.095-Math.sin(a)*(.24+.055*Math.sin(t*Math.PI)),z);uv.push(k/cols,t*2);if(j<rows&&k<cols){const i=j*(cols+1)+k;ix.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1)}}}
 const hull=new T.BufferGeometry();hull.setAttribute('position',new T.Float32BufferAttribute(pos,3));hull.setAttribute('uv',new T.Float32BufferAttribute(uv,2));hull.setIndex(ix);hull.computeVertexNormals();add(hull,cedar);
 // Triangulated deck with a real cockpit opening, rather than a black disk over a solid hull.
 const shape=new T.Shape();for(let j=0;j<=100;j++){const t=j/100,x=width(t),y=-(.8-4.45*t);j?shape.lineTo(x,y):shape.moveTo(x,y)}for(let j=100;j>=0;j--){const t=j/100;shape.lineTo(-width(t),-(.8-4.45*t))}shape.closePath();
 const opening=new T.Path();opening.absellipse(0,-.02,.335,.59,0,Math.PI*2,true,0);shape.holes.push(opening);const hatchCut=new T.Path();hatchCut.absellipse(0,2.57,.163,.243,0,Math.PI*2,true,0);shape.holes.push(hatchCut);
 const flatDeck=new T.ShapeGeometry(shape,72);const deck=new TessellateModifier(.065,9).modify(flatDeck);flatDeck.dispose();deck.rotateX(-Math.PI/2);const dp=deck.attributes.position,duv=deck.attributes.uv;
 for(let i=0;i<dp.count;i++){const x=dp.getX(i),z=dp.getZ(i);dp.setY(i,deckY(x,z));const localWidth=width(T.MathUtils.clamp((.8-z)/4.45,0,1));duv.setXY(i,x/(localWidth*2)*.5+.5,(.8-z)/4.45*2)}deck.computeVertexNormals();const dn=deck.attributes.normal;for(let i=0;i<dp.count;i++){const x=dp.getX(i),z=dp.getZ(i),e=.0002;const n=new T.Vector3(-(deckY(x+e,z)-deckY(x-e,z))/(2*e),1,-(deckY(x,z+e)-deckY(x,z-e))/(2*e)).normalize();dn.setXYZ(i,n.x,n.y,n.z)}add(deck,cedar);
 const oval=(rx:number,rz:number,z:number,y:number)=>Array.from({length:65},(_,i)=>{const a=i/64*Math.PI*2;return new T.Vector3(Math.cos(a)*rx,y,Math.sin(a)*rz+z)});
 // Raised laminated coaming and inset cockpit sidewall.
 const coaming=(rx:number,rz:number,raise:number)=>oval(rx,rz,.02,0).map(p=>p.setY(deckY(p.x,p.z)+raise));
 tube(coaming(.346,.607,.025),.012,trim,group,true);tube(coaming(.355,.616,.039),.009,trim,group,true);
 const lipPoints=coaming(.339,.596,.008);tube(lipPoints,.018,trim,group,true);
 // Closed cockpit well: the deck opening is intentional on a sit-in kayak,
 // but it must reveal an interior, not the water/empty backfaces below it.
 const wp:number[]=[],wu:number[]=[],wi:number[]=[];
 for(let ring=0;ring<2;ring++)for(let j=0;j<=96;j++){const angle=j/96*Math.PI*2,x=Math.cos(angle)*(.335-ring*.018),z=Math.sin(angle)*(.59-ring*.025)+.02;wp.push(x,ring===0?deckY(x,z)-.004:.035,z);wu.push(j/96,ring);if(ring===0&&j<96){const k=j;wi.push(k,k+97,k+1,k+1,k+97,k+98)}}
 const wall=new T.BufferGeometry();wall.setAttribute('position',new T.Float32BufferAttribute(wp,3));wall.setAttribute('uv',new T.Float32BufferAttribute(wu,2));wall.setIndex(wi);wall.computeVertexNormals();add(wall,rubber);rubber.side=T.DoubleSide;
 const floor=new T.CircleGeometry(1,96);floor.rotateX(-Math.PI/2);const fp=floor.attributes.position;for(let i=0;i<fp.count;i++)fp.setXYZ(i,fp.getX(i)*.321,.035,fp.getZ(i)*.574+.02);floor.computeVertexNormals();add(floor,rubber);
 const footwell=add(new T.BoxGeometry(.46,.11,.65,4,1,5),rubber);footwell.position.set(0,.025,-.68);

 const seat=add(new T.SphereGeometry(1,32,16),cloth);seat.scale.set(.28,.045,.32);seat.position.set(0,.055,.14);
 const back=add(new T.BoxGeometry(.5,.18,.055,4,2,1),cloth);back.position.set(0,.15,.49);back.rotation.x=-.18;
 for(const side of [-1,1]){
  const points=Array.from({length:65},(_,j)=>{const t=j/64;return new T.Vector3(side*width(t),.185+t*.095,.8-4.45*t)});tube(points,.0045,trim);
  for(const z of [-.94,-1.36,-1.78,-2.2]){const x=side*width((.8-z)/4.45)*.79,y=deckY(x,z)+.015;const fitting=add(new T.SphereGeometry(1,10,6),rubber);fitting.scale.set(.022,.008,.034);fitting.position.set(x,y,z);const screw=add(new T.CylinderGeometry(.007,.007,.006,8),metal);screw.position.set(x,y+.013,z)}
 }
 for(let i=0;i<3;i++){const a=-.94-i*.42,b=a-.42;for(const side of [-1,1]){const x1=side*width((.8-a)/4.45)*.79,x2=-side*width((.8-b)/4.45)*.79;tube([new T.Vector3(x1,deckY(x1,a)+.028,a),new T.Vector3((x1+x2)/2,deckY(0,(a+b)/2)+.025,(a+b)/2),new T.Vector3(x2,deckY(x2,b)+.028,b)],.0028,rubber)}}
 // Oval flush hatch with two lips and a recessed handle.
 const hatchZ=-2.57;const hg=new T.CircleGeometry(1,64);hg.rotateX(-Math.PI/2);const hp=hg.attributes.position,hu=hg.attributes.uv;for(let i=0;i<hp.count;i++){const x=hp.getX(i)*.159,z=hp.getZ(i)*.239+hatchZ;hp.setXYZ(i,x,deckY(x,z)+.003,z);hu.setXY(i,x/(width((.8-z)/4.45)*2)*.5+.5,(.8-z)/4.45*2)}hg.computeVertexNormals();add(hg,cedar);const hatchSeal=oval(.162,.242,hatchZ,0).map(p=>p.setY(deckY(p.x,p.z)+.001));tube(hatchSeal,.0025,rubber,group,true);
 tube([new T.Vector3(-.035,deckY(0,hatchZ)+.021,hatchZ),new T.Vector3(0,deckY(0,hatchZ)+.038,hatchZ),new T.Vector3(.035,deckY(0,hatchZ)+.021,hatchZ)],.006,rubber);
 tube([new T.Vector3(-.06,.29,-3.23),new T.Vector3(0,.35,-3.3),new T.Vector3(.06,.29,-3.23)],.009,rubber);
 const handle=add(new T.CylinderGeometry(.018,.018,.12,12),rubber);handle.rotation.z=Math.PI/2;handle.position.set(0,.34,-3.3);
 // Slim carbon shaft and feathered, curved spoon blades with a tapered perimeter.
 const shaft=add(new T.CylinderGeometry(.014,.014,1.42,24),carbon,paddle);shaft.rotation.z=Math.PI/2;
 for(const side of [-1,1]){
  const pp:number[]=[],tt:number[]=[],ii:number[]=[];const n=32,m=12;
  for(let j=0;j<=n;j++){const t=j/n;const w=.008+.088*Math.pow(Math.sin(Math.PI*t),.7);for(let k=0;k<=m;k++){const u=k/m*2-1;pp.push(side*(.68+t*.44),.014*(1-u*u)*Math.sin(t*Math.PI)+.018*t*t,u*w+.014*Math.sin(t*Math.PI));tt.push(k/m,t);if(j<n&&k<m){const v=j*(m+1)+k;ii.push(v,v+1,v+m+1,v+1,v+m+2,v+m+1)}}}
  const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute(pp,3));blade.setAttribute('uv',new T.Float32BufferAttribute(tt,2));blade.setIndex(ii);blade.computeVertexNormals();const mesh=add(blade,carbon,paddle);mesh.rotation.x=side*.10;
  const ferrule=add(new T.CylinderGeometry(.016,.016,.035,16),metal,paddle);ferrule.rotation.z=Math.PI/2;ferrule.position.x=side*.55;
 }
 // Split-shaft joint and rubber drip rings, at real touring-paddle scale (2.24m).
 for(const side of [-1,1]){const ring=add(new T.TorusGeometry(.023,.004,8,24),rubber,paddle);ring.rotation.y=Math.PI/2;ring.position.x=side*.61}
 const join=add(new T.CylinderGeometry(.0155,.0155,.12,24),carbon,paddle);join.rotation.z=Math.PI/2;
 carbon.side=T.DoubleSide;paddle.position.set(0,.58,-.54);paddle.rotation.y=-.18;group.add(paddle);
 // One draw per material, preserving the separate animated paddle transform.
 for(const parent of [paddle,group]){
  const batches=new Map<T.Material,T.BufferGeometry[]>();for(const child of [...parent.children]){if(!(child instanceof T.Mesh))continue;child.updateMatrix();let g=child.geometry.clone().applyMatrix4(child.matrix);if(g.index)g=g.toNonIndexed();for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name);const mat=child.material as T.Material;if(!batches.has(mat))batches.set(mat,[]);batches.get(mat)!.push(g);child.geometry.dispose();parent.remove(child)}
  for(const [mat,gs] of batches){const g=mergeGeometries(gs)!;gs.forEach(g=>g.dispose());const o=add(g,mat,parent);o.castShadow=o.receiveShadow=true;}
 }
}
