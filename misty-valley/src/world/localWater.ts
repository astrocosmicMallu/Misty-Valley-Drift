import {waterVelocityAt} from './riverConditions';
import * as T from 'three/webgpu';
import {prepareCurrentRow,type FlowObstacle} from './current';
import {groundYInChannel} from './riverProfile';
/** Fixed-grid, damped 2-D wave equation for near-field displacement, with
 * semi-Lagrangian foam transport. Not shallow-water momentum or full CFD.
 * CFL: c*dt*sqrt(1/dx²+1/dz²) < 0.2 at the fixed 60Hz step.
 * Packed RG = dh/dx,dh/dz; B = displacement; A = breaking/foam potential. */
export class LocalWater{
 readonly nx:number;readonly nz:number;readonly width=20;readonly length=32;readonly step=1/60;
 readonly texture:T.DataTexture;readonly origin=new T.Vector2();
 private h:Float32Array;private v:Float32Array;private foam:Float32Array;private temp:Float32Array;private rendered:Float32Array;
 private vx:Float32Array;private vz:Float32Array;private target:Float32Array;private energy:Float32Array;private wet:Float32Array;
 private last=-1;private heading=0;private remainder=0;private fieldTime=-1;private cached:readonly FlowObstacle[]|undefined;private oldX=Infinity;private oldZ=Infinity;
 diagnostics={steps:0,resets:0,impulses:0,maxHeight:0,maxVelocity:0};
 constructor(mobile:boolean){this.nx=mobile?33:49;this.nz=mobile?49:81;const n=this.nx*this.nz;
 this.h=new Float32Array(n);this.v=new Float32Array(n);this.foam=new Float32Array(n);this.temp=new Float32Array(n);this.rendered=new Float32Array(n);this.vx=new Float32Array(n);this.vz=new Float32Array(n);this.target=new Float32Array(n);this.energy=new Float32Array(n);this.wet=new Float32Array(n);
 const data=new Uint8Array(n*4);for(let i=0;i<n;i++){data[i*4]=data[i*4+1]=data[i*4+2]=128}
 this.texture=new T.DataTexture(data,this.nx,this.nz,T.RGBAFormat);this.texture.minFilter=this.texture.magFilter=T.LinearFilter;this.texture.generateMipmaps=false;this.texture.needsUpdate=true;
 }
 private sample(a:Float32Array,x:number,z:number){x=T.MathUtils.clamp(x,0,this.nx-1);z=T.MathUtils.clamp(z,0,this.nz-1);const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,k=j*this.nx+i,i1=Math.min(i+1,this.nx-1),j1=Math.min(j+1,this.nz-1);return (a[k]*(1-u)+a[j*this.nx+i1]*u)*(1-v)+(a[j1*this.nx+i]*(1-u)+a[j1*this.nx+i1]*u)*v}
 private shift(a:Float32Array,ix:number,iz:number){this.temp.fill(0);for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){const x=i+ix,z=j+iz;if(x>=0&&z>=0&&x<this.nx&&z<this.nz)this.temp[j*this.nx+i]=a[z*this.nx+x]}a.set(this.temp)}
 impulse(x:number,z:number,strength=.12,radius=.35){if(!Number.isFinite(this.oldX))return;this.diagnostics.impulses++;const dx=this.width/(this.nx-1),dz=this.length/(this.nz-1),cx=(x-this.origin.x)/dx,cz=(z-this.origin.y)/dz,reach=Math.ceil(radius*3/Math.min(dx,dz));
 for(let j=Math.max(1,Math.floor(cz)-reach);j<Math.min(this.nz-1,cz+reach);j++)for(let i=Math.max(1,Math.floor(cx)-reach);i<Math.min(this.nx-1,cx+reach);i++){const d=((i-cx)*dx)**2+((j-cz)*dz)**2,q=d/(radius*radius),k=j*this.nx+i;this.v[k]=T.MathUtils.clamp(this.v[k]+strength*(1-q)*Math.exp(-q)*this.wet[k],-.6,.6);this.foam[k]=Math.min(.7,this.foam[k]+Math.abs(strength)*Math.exp(-q)*.25)}
 }
 sampleHeight(x:number,z:number){if(!Number.isFinite(this.oldX)||x<this.origin.x||z<this.origin.y||x>this.origin.x+this.width||z>this.origin.y+this.length)return 0;return this.sample(this.rendered,(x-this.origin.x)/this.width*(this.nx-1),(z-this.origin.y)/this.length*(this.nz-1))}
 update(x:number,s:number,t:number,speed:number,heading:number,obstacles:readonly FlowObstacle[]){const dx=this.width/(this.nx-1),dz=this.length/(this.nz-1),ox=Math.floor((x-10)/dx)*dx,oz=Math.floor((-s-20)/dz)*dz;
 const ix=Math.round((ox-this.oldX)/dx),iz=Math.round((oz-this.oldZ)/dz),moved=ox!==this.oldX||oz!==this.oldZ;
 if(moved){if(!Number.isFinite(this.oldX)||Math.abs(ix)>=this.nx||Math.abs(iz)>=this.nz){this.h.fill(0);this.v.fill(0);this.foam.fill(0);this.diagnostics.resets++}else{this.shift(this.h,ix,iz);this.shift(this.v,ix,iz);this.shift(this.foam,ix,iz)}this.origin.set(ox,oz);this.oldX=ox;this.oldZ=oz}
 if(moved||t-this.fieldTime>.25||this.cached!==obstacles){this.fieldTime=t;this.cached=obstacles;const nearby=obstacles.filter(o=>Math.abs(o.x-x)<16&&Math.abs(o.s-s)<28&&(o.top===undefined||o.top>-.18)).slice(0,20);
 for(let j=0;j<this.nz;j++){const pz=oz+j*dz,station=-pz,row=prepareCurrentRow(station);for(let i=0;i<this.nx;i++){const k=j*this.nx+i,px=ox+i*dx,ground=groundYInChannel(px,station,row.center,row.width),f=waterVelocityAt(px,station,t,row,ground);this.vx[k]=f.x;this.vz[k]=-f.s;this.energy[k]=f.turbulence*f.speed;this.wet[k]=T.MathUtils.smoothstep(-ground,.02,.45);let target=0;
 for(const o of nearby){const rx=px-o.x,rs=-pz-o.s,r=Math.max(.3,o.r),ex=T.MathUtils.smoothstep(o.top??.2,-.18,.2);if(Math.abs(rx)>r*4||Math.abs(rs)>r*6)continue;
 const nose=Math.exp(-((rx/(r*.85))**2+((rs+r*.85)/(r*.5))**2));const tail=T.MathUtils.smoothstep(rs,0,r)*Math.exp(-rs/(r*2.5))*Math.exp(-((rx/(r*.65+Math.max(0,rs)*.16))**2));target+=(nose*.022-tail*.012)*f.speed*f.speed*ex}
 this.target[k]=T.MathUtils.clamp(target,-.035,.045)*this.wet[k];}}
 }
 const turn=T.MathUtils.clamp(heading-this.heading,-.08,.08);this.heading=heading;if(Math.abs(turn)>.0001){const rx=Math.cos(heading),rz=Math.sin(heading);this.impulse(x+rx*.5,-s+rz*.5,turn*.22,.4);this.impulse(x-rx*.5,-s-rz*.5,-turn*.22,.4)}
 const dt=this.last<0?0:Math.min(.0667,Math.max(0,t-this.last));this.last=t;this.remainder=Math.min(.067,this.remainder+dt);
 while(this.remainder>=this.step){this.remainder-=this.step;
 const drive=T.MathUtils.smoothstep(Math.abs(speed),.2,2.2);if(drive>0){const fx=Math.sin(heading),fz=-Math.cos(heading);this.impulse(x+fx*3.4,-s+fz*3.4,.012*drive,.55);this.impulse(x-fx*.5,-s-fz*.5,-.006*drive,.55)}
 for(let j=1;j<this.nz-1;j++)for(let i=1;i<this.nx-1;i++){const k=j*this.nx+i,lap=(this.h[k-1]+this.h[k+1]-2*this.h[k])/(dx*dx)+(this.h[k-this.nx]+this.h[k+this.nx]-2*this.h[k])/(dz*dz);this.v[k]=T.MathUtils.clamp((this.v[k]+6.25*lap*this.step)*.976,-.6,.6)}
 for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){const k=j*this.nx+i,edge=Math.min(i,j,this.nx-1-i,this.nz-1-j),damp=Math.min(1,edge/4);this.h[k]=T.MathUtils.clamp((this.h[k]+this.v[k]*this.step)*damp*this.wet[k],-.08,.08);this.v[k]*=damp*this.wet[k];this.temp[k]=Math.min(.65,this.sample(this.foam,i-this.vx[k]*this.step/dx,j-this.vz[k]*this.step/dz)*.989+this.energy[k]*.003)*damp*this.wet[k]}
 this.foam.set(this.temp);this.diagnostics.steps++;
 }
 // Resolved flow-aligned medium waves, modulated by the actual sampled velocity.
 for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){const k=j*this.nx+i,px=ox+i*dx,pz=oz+j*dz,vel=Math.hypot(this.vx[k],this.vz[k]),fx=this.vx[k]/Math.max(.1,vel),fz=this.vz[k]/Math.max(.1,vel),edge=T.MathUtils.smoothstep(Math.min(i,j,this.nx-1-i,this.nz-1-j),0,4);const phase=(px*fx+pz*fz)*3.2-t*vel*2.7;this.rendered[k]=T.MathUtils.clamp((this.h[k]+this.target[k]+Math.sin(phase)*(.0015+this.energy[k]*.038))*this.wet[k]*edge,-.115,.115)}
 const data=this.texture.image.data as Uint8Array;let max=0,mv=0;for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){const k=j*this.nx+i,sx=(this.rendered[j*this.nx+Math.min(i+1,this.nx-1)]-this.rendered[j*this.nx+Math.max(0,i-1)])/(2*dx),sz=(this.rendered[Math.min(j+1,this.nz-1)*this.nx+i]-this.rendered[Math.max(0,j-1)*this.nx+i])/(2*dz);data[k*4]=Math.round(T.MathUtils.clamp(sx/.8+.5,0,1)*255);data[k*4+1]=Math.round(T.MathUtils.clamp(sz/.8+.5,0,1)*255);data[k*4+2]=Math.round(T.MathUtils.clamp(this.rendered[k]/.25+.5,0,1)*255);data[k*4+3]=Math.round(this.foam[k]*255);max=Math.max(max,Math.abs(this.h[k]));mv=Math.max(mv,Math.abs(this.v[k]))}this.diagnostics.maxHeight=max;this.diagnostics.maxVelocity=mv;this.texture.needsUpdate=true;
 }
}
