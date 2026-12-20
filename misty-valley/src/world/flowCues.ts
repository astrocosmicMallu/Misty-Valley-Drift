import {dayLight} from '../engine/celestial';
import * as T from 'three/webgpu';
import {uv,float,attribute,color} from 'three/tsl';
import {currentAt} from './current';
import {center,halfWidth,rand} from './riverProfile';
/** Sparse surface flecks/elongated glints advected by the gameplay field.
 * Visual cues only: not a fluid foam or sediment simulation. */
export class FlowCues{
 mesh:T.InstancedMesh;private points:T.Vector2[]=[];private obj=new T.Object3D();private last=-1;
 constructor(scene:T.Scene,mobile:boolean){const count=mobile?64:128,g=new T.PlaneGeometry(.025,.4);g.rotateX(-Math.PI/2);g.setAttribute('flowOpacity',new T.InstancedBufferAttribute(new Float32Array(count),1));const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});m.colorNode=color('#ceddd3').mul(dayLight.mul(.92).add(.08));m.opacityNode=uv().x.sub(.5).abs().mul(2).oneMinus().max(0).mul(uv().y.mul(float(1).sub(uv().y)).mul(4)).mul(attribute('flowOpacity','float'));this.mesh=new T.InstancedMesh(g,m,count);this.mesh.frustumCulled=false;this.mesh.renderOrder=3;this.mesh.name='Advected current surface cues';scene.add(this.mesh);for(let i=0;i<count;i++)this.points.push(new T.Vector2(Infinity,0));}
 update(_x:number,s:number,t:number){const dt=this.last<0?0:Math.min(.05,Math.max(0,t-this.last));this.last=t;const opacity=this.mesh.geometry.getAttribute('flowOpacity') as T.InstancedBufferAttribute;
 for(let i=0;i<this.points.length;i++){const p=this.points[i];if(!Number.isFinite(p.x)||p.y<s-8||p.y>s+55||Math.abs(p.x-center(p.y))>halfWidth(p.y)){p.y=s-5+rand(i+51)*56;p.x=center(p.y)+(rand(i+96)*2-1)*halfWidth(p.y)*.85}const f=currentAt(p.x,p.y,t);if(f.kind==='Solid obstacle'){p.x=Infinity;opacity.setX(i,0);continue}p.x+=f.x*dt;p.y+=f.s*dt;this.obj.position.set(p.x,.047+Math.sin(t+i)*.003,-p.y);this.obj.rotation.set(0,-Math.atan2(f.x,f.s),0);this.obj.scale.set(.65+f.jet,1,.25+f.speed*.80);this.obj.updateMatrix();this.mesh.setMatrixAt(i,this.obj.matrix);opacity.setX(i,(.020+f.jet*.12+f.turbulence*.12)*(.45+.55*Math.sin(t*.6+i)**2))}this.mesh.instanceMatrix.needsUpdate=true;opacity.needsUpdate=true;
 }
}
