import {riverConditions} from './riverConditions';
import {vec4} from 'three/tsl';
import {currentAt} from './current';
import {underwaterCaustic} from './riverLighting';
import {texture,uv} from 'three/tsl';
import * as T from 'three/webgpu';
import {attribute,positionGeometry,positionLocal,sin,vec3,uniform} from 'three/tsl';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {center,halfWidth,groundY,rand} from './landscape';

/** Small, deliberately sparse temperate-river assemblage. Population counts
 * are art-direction budgets, not a measured ecological stocking density. */
type Fish={p:T.Vector3;v:T.Vector3;home:T.Vector3;heading:number;length:number;phase:number;swimPhase:number;fear:number;mode:string;school:number;cooldown:number;cover:T.Vector3|null};
function skin(minnow:boolean){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d')!;x.fillStyle='#565d45';x.fillRect(0,0,2048,1024);
 // Circumferential UV: dark dorsal surface, bronze/silver flanks, pale abdomen.
 const gradient=x.createLinearGradient(0,0,0,717);for(const [p,col] of (minnow?[[0,'#344e46'],[.23,'#a2b2a7'],[.5,'#d9d8c1'],[.77,'#a2b2a7'],[1,'#344e46']]:[[0,'#344449'],[.17,'#6a7e83'],[.34,'#a3b0ae'],[.5,'#c1cbc5'],[.66,'#a3b0ae'],[.83,'#6a7e83'],[1,'#344449']]) as [number,string][])gradient.addColorStop(p,col);x.fillStyle=gradient;x.fillRect(0,0,2048,717);
 for(let row=0;row<58;row++)for(let col=0;col<145;col++){const xx=col*14.2+(row%2)*7.1,yy=row*12.4;x.strokeStyle=`rgba(232,229,201,${.05+rand(col+row*145)*.14})`;x.lineWidth=.65;x.beginPath();x.ellipse(xx,yy,8,6,0,-1.4,1.4);x.stroke();}
 if(!minnow){for(let i=0;i<215;i++){const xx=100+rand(i+77)*1700,yy=rand(i+800)*717;const a=yy/717*Math.PI*2;if(Math.cos(a)<-.3||xx>1775)continue;const r=3+rand(i+39)*5;const red=false;x.fillStyle=red?'#c1b38d':'#a5a487';x.beginPath();x.ellipse(xx,yy,r*1.65,r*1.3,0,0,Math.PI*2);x.fill();x.fillStyle=red?'#80432e':'#343c2e';x.beginPath();x.ellipse(xx,yy,r,r*.8,0,0,Math.PI*2);x.fill()}}else{
  for(const yy of [192,515]){const stripe=x.createLinearGradient(0,yy-30,0,yy+30);stripe.addColorStop(0,'rgba(183,107,112,0)');stripe.addColorStop(.5,'rgba(83,105,94,.45)');stripe.addColorStop(1,'rgba(183,107,112,0)');x.fillStyle=stripe;x.fillRect(40,yy-30,1780,60)}
  for(let i=0;i<0;i++)for(const yy of [178,535]){x.fillStyle='rgba(43,72,76,.36)';x.beginPath();x.ellipse(180+i*175,yy,24,66,0,0,Math.PI*2);x.fill()}
  for(let i=0;i<100;i++){x.fillStyle='#354d45';x.beginPath();x.ellipse(80+rand(i+67)*1710,rand(i+124)*717,2+rand(i+33)*2,2,0,0,Math.PI*2);x.fill()}
 }


 // Fin membrane atlas: real triangular geometry gives the silhouette; rays remain subtle.
 x.fillStyle=minnow?'#8b9378':'#67677b';x.fillRect(0,748,1500,210);for(let i=0;i<70;i++){x.strokeStyle=i%3?'#b2a780':'#5d6048';x.lineWidth=1;x.beginPath();x.moveTo(i*22,748);x.lineTo(i*22+15,960);x.stroke()}
 x.fillStyle='#272e24';x.fillRect(1536,768,512,256);x.fillStyle='#b1a360';x.fillRect(1610,790,110,110);x.fillStyle='#080e0b';x.fillRect(1790,790,110,110);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function anatomy(minnow=false){
 const parts:T.BufferGeometry[]=[];const p:number[]=[],uv:number[]=[],ix:number[]=[];const rows=64,cols=24;
 const profile=(z:number)=>{const t=(z+.5);const head=T.MathUtils.smoothstep(t,.74,1);return Math.pow(Math.sin(Math.PI*T.MathUtils.clamp(t,.002,.998)),.57)*(1-head*.34)};
 for(let j=0;j<=rows;j++){const z=-.5+j/rows;const f=profile(z);const tail=T.MathUtils.smoothstep(z,-.48,-.3);const w=(.012+.058*f)*(.52+.48*tail),h=.012+.097*f;for(let k=0;k<=cols;k++){const a=k/cols*Math.PI*2;p.push(Math.sin(a)*w,Math.cos(a)*h,z);uv.push((z+.5)*.92,k/cols*.7);if(j<rows&&k<cols){const n=j*(cols+1)+k;ix.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();parts.push(g);
 const fin=(base:T.Vector3,tips:T.Vector3[])=>{const pp=[...base.toArray()],uu=[.36,.74],ii:number[]=[];tips.forEach((v,i)=>{pp.push(...v.toArray());uu.push(.02+i/(tips.length-1)*.68,.93);if(i)ii.push(0,i,i+1)});const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(pp,3));f.setAttribute('uv',new T.Float32BufferAttribute(uu,2));f.setIndex(ii);f.computeVertexNormals();parts.push(f)};
 // Softly forked caudal fin, dorsal, adipose, anal and paired pelvic/pectoral fins.
 fin(new T.Vector3(0,0,-.45),[new T.Vector3(0,.018,-.46),new T.Vector3(0,.115,-.63),new T.Vector3(0,.065,-.645),new T.Vector3(0,.0,-.594),new T.Vector3(0,-.065,-.645),new T.Vector3(0,-.105,-.625),new T.Vector3(0,-.018,-.46)]);
 fin(new T.Vector3(0,.085,.02),[new T.Vector3(0,.093,.17),new T.Vector3(0,minnow?.16:.27,.06),new T.Vector3(0,minnow?.15:.25,-.01),new T.Vector3(0,.105,-.13)]);
 if(!minnow)fin(new T.Vector3(0,.055,-.32),[new T.Vector3(0,.06,-.28),new T.Vector3(0,.09,-.31),new T.Vector3(0,.085,-.35),new T.Vector3(0,.05,-.37)]);
 fin(new T.Vector3(0,-.06,-.24),[new T.Vector3(0,-.085,-.16),new T.Vector3(0,-.15,-.25),new T.Vector3(0,-.11,-.35)]);
 for(const s of [-1,1]){
  fin(new T.Vector3(s*.045,-.032,.22),[new T.Vector3(s*.047,-.035,.27),new T.Vector3(s*.14,-.065,.1),new T.Vector3(s*.115,-.075,.055),new T.Vector3(s*.05,-.045,.16)]);
  fin(new T.Vector3(s*.035,-.075,-.05),[new T.Vector3(s*.034,-.075,-.01),new T.Vector3(s*.09,-.13,-.12),new T.Vector3(s*.05,-.12,-.17)]);
  for(const [radius,dx,region] of [[.016,0,.81],[.009,.009,.9]] as const){const eye=new T.SphereGeometry(radius,12,8);eye.scale(.38,1,1);eye.translate(s*(.042+dx),.026,.36);const u=eye.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,region,.82);parts.push(eye)}
  const line=(points:T.Vector3[])=>{const line=new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.0012,4,false);const u=line.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.78,.83);parts.push(line)};
  line([new T.Vector3(s*.046,.067,.28),new T.Vector3(s*.061,.025,.245),new T.Vector3(s*.056,-.039,.275)]);
  line([new T.Vector3(s*.006,-.002,.499),new T.Vector3(s*.026,-.013,.447),new T.Vector3(s*.037,-.012,.4)]);
 }
 const flat=parts.map(p=>p.index?p.toNonIndexed():p);const result=mergeGeometries(flat)!;const atlasUV=result.attributes.uv;for(let i=0;i<atlasUV.count;i++)atlasUV.setY(i,1-atlasUV.getY(i));parts.forEach(p=>p.dispose());flat.forEach(p=>p.dispose());return result;
}
export class RiverFish{
 meshes:T.InstancedMesh[]=[];animals:Fish[][]=[];clock=uniform(0);time=0;tick=0;recycles=0;private obj=new T.Object3D();private base:T.BufferGeometry[];private target=new T.Vector3();private align=new T.Vector3();private cohere=new T.Vector3();private temp=new T.Vector3();private hold=new T.Vector3();
 constructor(scene:T.Scene,mobile:boolean){
 this.base=[anatomy(),anatomy(true)];
 for(let species=0;species<2;species++){
  const count=species===0?8:(mobile?18:28),geometry=this.base[species].clone();const swim=new T.InstancedBufferAttribute(new Float32Array(count*3),3);geometry.setAttribute('fishSwim',swim);geometry.setAttribute('fishAxis',new T.InstancedBufferAttribute(new Float32Array(count*3),3));
  const material=new T.MeshPhysicalNodeMaterial({map:skin(species===1),roughness:species?.43:.4,metalness:.06,clearcoat:.32,clearcoatRoughness:.2,side:T.DoubleSide});
  const motion=attribute('fishSwim','vec3');const tail=positionGeometry.z.negate().add(.19).max(0).pow(2);const bend=sin(motion.x.add(motion.y).add(positionGeometry.z.mul(9))).mul(tail).mul(motion.z);
  const finMask=positionGeometry.x.abs().smoothstep(.072,.125).mul(positionGeometry.z.smoothstep(-.04,.12));const finFlutter=sin(motion.x.mul(.48).add(motion.y)).mul(finMask).mul(.023).mul(attribute('fishAxis','vec3').length());
  material.colorNode=vec4(texture(material.map!,uv()).rgb.mul(underwaterCaustic(scene)),1);
  material.positionNode=positionLocal.add(attribute('fishAxis','vec3').mul(bend)).add(vec3(0,finFlutter,0));
  const mesh=new T.InstancedMesh(geometry,material,count);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=species?'Native lake chub shoal':'Resident Arctic grayling';mesh.userData.skipFishTrace=true;
  scene.add(mesh);this.meshes.push(mesh);const list:Fish[]=[];
  for(let i=0;i<count;i++){const f:Fish={p:new T.Vector3(),v:new T.Vector3(),home:new T.Vector3(),heading:0,length:species?.12+rand(i+109)*.065:.30+rand(i+17)*.12,phase:rand(i+59)*Math.PI*2,swimPhase:rand(i+59)*Math.PI*2,fear:0,mode:'hold',school:i%3,cooldown:rand(i+43)*6,cover:null};this.place(f,i,species,0);list.push(f);swim.setXYZ(i,f.swimPhase,0,.12)}this.animals.push(list);
 }
 this.meshes[0].userData.covers=scene.userData.aquaticLife?.covers||[];scene.userData.riverFish=this;this.update(1/60,0,center(0),0,0,[]);
 }
 private place(f:Fish,i:number,species:number,s:number){
  // Deterministic homes keep trout separated and small fish in three loose groups.
  const ahead=species?3.8+(i%3)*12+rand(i+420)*1.8:4.3+i*6.2;
  const station=s+ahead,offset=species?(i%3===0?-3:((i%3-1)*3))+(rand(i+830)-.5)*1.3:(i%2?1:-1)*(2.05+rand(i+4)*.35);
  f.home.set(center(station)+offset,0,-station);f.home.y=T.MathUtils.clamp(groundY(f.home.x,station)+(species?.6:.5)+rand(i+31)*.3,-2,-.3);f.p.copy(f.home);f.v.set(0,0,0);f.heading=0;f.fear=0;f.cover=null;
 }
 update(dt:number,t:number,bx:number,s:number,speed:number,obstacles:{x:number,s:number,r:number,top?:number}[]){
 this.time=t;this.clock.value=t;dt=Math.min(dt,.05);this.tick++;
 for(let species=0;species<2;species++){
  const mesh=this.meshes[species],swim=mesh.geometry.getAttribute('fishSwim') as T.InstancedBufferAttribute,list=this.animals[species],axis=mesh.geometry.getAttribute('fishAxis') as T.InstancedBufferAttribute;
  for(let i=0;i<list.length;i++){
   const f=list[i];if(f.p.z> -s+14||f.p.z< -s-85){this.place(f,i,species,s+12);this.recycles++}
   const dx=f.p.x-bx,dz=f.p.z+s,d=Math.hypot(dx,dz);const threat=d<1.65+Math.abs(speed)*.45;if(f.fear<=.05&&riverConditions.storm<=.25&&riverConditions.rain<=.55)f.cover=null;
   f.fear=threat?1:Math.max(0,f.fear-dt*.22);f.cooldown-=dt;
   const target=this.target.set(0,0,0);const flow=currentAt(f.p.x,-f.p.z,t);
   if(f.fear>.05){
    const covers=(this.meshes[0].userData.covers as T.Vector3[]|undefined)||[];
    if(!f.cover&&covers.length){let best=64;for(const cover of covers){const dd=f.p.distanceToSquared(cover);if(dd<best){best=dd;f.cover=cover.clone()}}}
    if(f.cover){target.subVectors(f.cover,f.p).multiplyScalar(1.1);f.mode=f.p.distanceToSquared(f.cover)<.16?'hide':'seek-cover'}else{target.set(dx/(d||1),-.25,dz/(d||1)).multiplyScalar((species?.7:1.45)*f.fear);f.mode='escape'}
   }
   else if(riverConditions.storm>.25||riverConditions.rain>.55){
    // Heavy weather favours nearby cover or deeper, slower water. This is a
    // simplified behaviour, not a claim about any specific species' ecology.
    const covers=(this.meshes[0].userData.covers as T.Vector3[]|undefined)||[];
    if(!f.cover&&covers.length){let best=225;for(const cover of covers){const dd=f.p.distanceToSquared(cover);if(dd<best){best=dd;f.cover=cover.clone()}}}
    if(f.cover){target.subVectors(f.cover,f.p).multiplyScalar(.65);f.mode=f.p.distanceToSquared(f.cover)<.5?'weather-shelter':'weather-seek-cover'}else{const station=-f.p.z,bank=center(station)+(f.p.x<center(station)?-1:1)*halfWidth(station)*.62;target.set((bank-f.p.x)*.20,Math.min(0,(-1.15-f.p.y)*.45),0);f.mode='weather-seek-shelter'}
   }
   else if(species){
    let n=0;const align=this.align.set(0,0,0),cohere=this.cohere.set(0,0,0);for(const other of list){if(other===f)continue;const dd=f.p.distanceToSquared(other.p);if(dd<.1)target.addScaledVector(this.temp.subVectors(f.p,other.p),.12/(dd+.01));if(dd<5&&f.school===other.school){align.add(other.v);cohere.add(other.p);n++}}
    for(const predator of this.animals[0]||[]){const dd=f.p.distanceToSquared(predator.p);if(dd<1.4)target.addScaledVector(this.temp.subVectors(f.p,predator.p),.32/(dd+.08))}
    if(n){target.addScaledVector(align, .5/n);target.addScaledVector(cohere.multiplyScalar(1/n).sub(f.p),.3)}target.addScaledVector(this.temp.subVectors(f.home,f.p),.12);target.addScaledVector(this.temp.set(flow.x,0,-flow.s),.13);target.x+=Math.sin(t*.6+f.phase+Math.sin(t*.037+i)*2)*.035;f.mode='shoal';
   }else{
    const hold=this.hold.copy(f.home);hold.x+=Math.sin(t*.19+f.phase)*.18;hold.y+=Math.sin(t*.5+f.phase)*.05;
    if(f.cooldown<0){f.cooldown=6+rand(i+Math.floor(t))*12;const drift=rand(i*71+Math.floor(t)*3);f.home.x+=Math.sin(f.phase+t*.11)*.15;f.home.y=T.MathUtils.clamp(groundY(f.home.x,-f.home.z)+.5+drift*.4,-2,-.3)}
    if(f.cooldown<.7){hold.z+=.4;hold.y+=.16;f.mode='feed'}else f.mode='hold';target.subVectors(hold,f.p).multiplyScalar(.7);
    for(const other of list){if(other===f)continue;const dd=f.p.distanceToSquared(other.p);if(dd<1.2)target.addScaledVector(this.temp.subVectors(f.p,other.p),.08/(dd+.08))}
   }
   for(const o of obstacles){const ox=f.p.x-o.x,oz=f.p.z+o.s,rr=o.r+.45,dd=Math.hypot(ox,oz);if(dd<rr+.5&&f.p.y<(o.top??.3)+.12)target.add(this.temp.set(ox/(dd||1),-.15,oz/(dd||1)).multiplyScalar((rr+.5-dd)*1.4))}
   const hw=halfWidth(-f.p.z)-1.2,off=f.p.x-center(-f.p.z);if(Math.abs(off)>hw)target.x-=Math.sign(off)*(Math.abs(off)-hw)*2;
   const bed=groundY(f.p.x,-f.p.z),safe=Math.max(bed+.22,-2.1);if(f.p.y<safe+.1)target.y+=(safe+.1-f.p.y)*3;if(f.p.y>-.3)target.y-= (f.p.y+.3)*3;
   target.clampLength(0,f.fear>.05?(species?.85:1.65):(species?.25:.4));f.v.lerp(target,1-Math.exp(-dt*(f.fear>.05?8:2)));f.p.addScaledVector(f.v,dt);f.p.y=T.MathUtils.clamp(f.p.y,safe,-.22);
   const heading=f.v.lengthSq()>.015||f.fear>.05?Math.atan2(f.v.x,f.v.z):.65+Math.sin(t*.17+f.phase)*.4;const delta=Math.atan2(Math.sin(heading-f.heading),Math.cos(heading-f.heading));f.heading+=T.MathUtils.clamp(delta,-dt*3.7,dt*3.7);
   this.obj.position.copy(f.p);this.obj.rotation.set(-Math.atan2(f.v.y,Math.max(.3,Math.hypot(f.v.x,f.v.z)))*.25,f.heading,-delta*.045);this.obj.scale.setScalar(f.length/(1.145));if(species)this.obj.scale.y*=.77;this.obj.updateMatrix();mesh.setMatrixAt(i,this.obj.matrix);const e=this.obj.matrix.elements;axis.setXYZ(i,e[0],e[1],e[2]);
   const effort=f.v.length()+.16;f.swimPhase+=dt*(5+effort*10);swim.setXYZ(i,f.swimPhase,0,.11+effort*.12);
  }
  axis.needsUpdate=true;swim.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;
 }
 }
 /** Bake the exact current body wave into physical geometry for the paused tracer. */
 freeze(ultra=true){const group=new T.Group();group.userData.ownedTextures=[];const matrix=new T.Matrix4();for(const [species,mesh] of this.meshes.entries()){const swim=mesh.geometry.getAttribute('fishSwim');const src=mesh.material as T.MeshPhysicalNodeMaterial;let map=src.map;if(!ultra&&map){const canvas=document.createElement('canvas');canvas.width=species?512:1024;canvas.height=canvas.width/2;canvas.getContext('2d')!.drawImage(map.image as HTMLCanvasElement,0,0,canvas.width,canvas.height);map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;group.userData.ownedTextures.push(map)}const material=new T.MeshPhysicalMaterial({map,roughness:src.roughness,metalness:src.metalness,clearcoat:src.clearcoat,clearcoatRoughness:src.clearcoatRoughness,side:T.DoubleSide});for(let i=0;i<mesh.count;i++){const g=this.base[species].clone();const p=g.attributes.position;for(let v=0;v<p.count;v++){const z=p.getZ(v);const xx=p.getX(v);const mask=T.MathUtils.smoothstep(Math.abs(xx),.072,.125)*T.MathUtils.smoothstep(z,-.04,.12);p.setY(v,p.getY(v)+Math.sin(swim.getX(i)*.48+swim.getY(i))*mask*.023);p.setX(v,xx+Math.sin(swim.getX(i)+swim.getY(i)+z*9)*Math.max(0,.19-z)**2*swim.getZ(i))}g.computeVertexNormals();const fish=new T.Mesh(g,material);mesh.getMatrixAt(i,matrix);fish.matrixAutoUpdate=false;fish.matrix.copy(matrix);group.add(fish)}}return group}
 disturb(x:number,s:number){for(const f of this.animals.flat())if(Math.hypot(f.p.x-x,f.p.z+s)<2.8)f.fear=1}
 get diagnostics(){return {nativeSpecies:['Thymallus arcticus','Couesius plumbeus'],arcticGrayling:this.animals[0].length,lakeChub:this.animals[1].length,trout:this.animals[0].length,minnows:this.animals[1].length,recycles:this.recycles,states:this.animals.flat().map(f=>f.mode),positions:this.animals.flat().map(f=>({x:f.p.x,y:f.p.y,z:f.p.z,bed:groundY(f.p.x,-f.p.z)}))}}
}
