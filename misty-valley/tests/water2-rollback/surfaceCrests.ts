import * as T from 'three/webgpu';
import {attribute} from 'three/tsl';
/** Explicit, fixed-allocation surface ribbons: supplements the water's optical
 * normal field so wakes and paddle rings are visible at a grazing camera angle.
 * A procedural crest model, not a numerical fluid simulation or foam particles. */
export class SurfaceCrests{
 mesh:T.Mesh;private positions:Float32Array;private alphas:Float32Array;
 readonly rings=48;readonly ringSegments=48;readonly wakeRows=96;private vertexCount:number;
 constructor(scene:T.Scene){
 this.vertexCount=this.rings*(this.ringSegments+1)*2+6*(this.wakeRows+1)*2;this.positions=new Float32Array(this.vertexCount*3);this.alphas=new Float32Array(this.vertexCount);const indices:number[]=[];
 let base=0;for(let r=0;r<this.rings+6;r++){const count=r<this.rings?this.ringSegments:this.wakeRows;for(let i=0;i<count;i++){const n=base+i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3)}base+=(count+1)*2}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));g.setAttribute('crestAlpha',new T.BufferAttribute(this.alphas,1).setUsage(T.DynamicDrawUsage));const across=new Float32Array(this.vertexCount);for(let i=0;i<this.vertexCount;i++)across[i]=i%2?1:-1;g.setAttribute('crestAcross',new T.BufferAttribute(across,1));g.setIndex(indices);g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(this.vertexCount*3),3));const normals=g.attributes.normal;for(let i=0;i<this.vertexCount;i++)normals.setXYZ(i,0,1,0);
 const m=new T.MeshPhysicalNodeMaterial({color:'#a9bdb5',transparent:true,depthWrite:false,roughness:.19,clearcoat:1,clearcoatRoughness:.12,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});m.opacityNode=attribute('crestAlpha','float').mul(attribute('crestAcross','float').abs().oneMinus().pow(.8));
 this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=3;this.mesh.name='Visible water crests';this.mesh.userData.skipSurfaceTrace=true;scene.add(this.mesh);
 }
 update(t:number,x:number,s:number,speed:number,heading:number,events:T.Vector4[],heightEvents=events){
 let v=0;const put=(px:number,pz:number,alpha:number,raise=0)=>{const y=Math.sin(px*.62+pz*.29+t*.55)*.009+Math.sin(pz*1.7-t*.9)*.003;let perturb=0;for(const e of heightEvents){const age=Math.max(0,t-e.z),radius=Math.hypot(px-e.x,pz-e.y),front=radius-age*1.1;perturb+=Math.sin(front*16)*Math.exp(-front*front*3.5)*Math.exp(-age*.38)*e.w*T.MathUtils.smoothstep(age,0,.05)*.028}
 const k=2*Math.PI/6,short=.014*Math.sin(k*(4*px+3*pz)-t*.9)+.010*Math.sin(k*(-3*px+7*pz)-t*1.3)+.006*Math.sin(k*(9*px-5*pz)+t*1.9);
 this.positions[v*3]=px;this.positions[v*3+1]=y+short+perturb+.035+raise;this.positions[v*3+2]=pz;this.alphas[v]=alpha;v++};
 for(let r=0;r<this.rings;r++){const e=events[Math.floor(r/3)%events.length];const age=t-e.z,offset=r%3;let radius=.075+age*1.1-offset*.16;const fade=age>0&&age<6&&radius>.04?Math.exp(-age*.38)*e.w*(1-offset*.2):0;if(!fade)radius=.01;
  for(let i=0;i<=this.ringSegments;i++){const angle=i/this.ringSegments*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle);for(const side of [-1,1]){const rr=Math.max(.01,radius+side*(.016+.009*Math.max(age,0)));put(e.x+dx*rr,e.y+dz*rr,fade*.60*(.78+.22*Math.sin(angle*7+age*1.4)),.006*(1-side*side))}}
 }
 const fx=Math.sin(heading),fz=-Math.cos(heading),rx=Math.cos(heading),rz=Math.sin(heading),drive=T.MathUtils.smoothstep(Math.abs(speed),.08,1.5);
 for(let r=0;r<6;r++){const side=r<3?-1:1,trail=r%3;for(let i=0;i<=this.wakeRows;i++){const along=i/this.wakeRows*10;const spread=side*(.08+along*.3+trail*.17);const pulse=.65+.35*Math.sin(along*8-t*5+trail);const alpha=drive*Math.sin(Math.min(1,along/.7)*Math.PI/2)*Math.exp(-along*.23)*(1-trail*.22)*pulse*.35;for(const edge of [-1,1]){const lateral=spread+edge*(.024+.002*along);put(x+fx*(4.1-along)+rx*lateral,-s+fz*(4.1-along)+rz*lateral,alpha,.008*Math.sin(along*4-t*3))}}}
 (this.mesh.geometry.attributes.position as T.BufferAttribute).needsUpdate=true;(this.mesh.geometry.attributes.crestAlpha as T.BufferAttribute).needsUpdate=true;
 }
}
