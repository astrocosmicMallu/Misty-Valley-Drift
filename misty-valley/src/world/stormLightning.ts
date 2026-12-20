import * as T from 'three/webgpu';

/** One reusable, camera-facing bolt: bounded geometry and no per-frame allocations. */
export class StormLightning {
 readonly mesh:T.Mesh; readonly glow:T.Mesh;
 private corePositions=new Float32Array(96*18); private glowPositions=new Float32Array(96*18);
 private coreGeometry=new T.BufferGeometry(); private glowGeometry=new T.BufferGeometry();
 private coreMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false,depthTest:true,fog:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 private glowMaterial=new T.MeshBasicMaterial({color:0x388dff,transparent:true,opacity:.24,depthWrite:false,depthTest:true,fog:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 private age=1; private duration=.2; private camera=new T.Vector3(); private forward=new T.Vector3(0,0,-1); private angle=0;
 constructor(private scene:T.Scene){
  this.coreGeometry.setAttribute('position',new T.BufferAttribute(this.corePositions,3).setUsage(T.DynamicDrawUsage));
  this.glowGeometry.setAttribute('position',new T.BufferAttribute(this.glowPositions,3).setUsage(T.DynamicDrawUsage));
  this.coreGeometry.setDrawRange(0,0);this.glowGeometry.setDrawRange(0,0);
  this.mesh=new T.Mesh(this.coreGeometry,this.coreMaterial);this.glow=new T.Mesh(this.glowGeometry,this.glowMaterial);
  this.mesh.name='Optional lightning channel';this.glow.name='Optional lightning glow';
  for(const mesh of [this.glow,this.mesh]){mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh)}
 }
 setCamera(camera:T.Camera){camera.getWorldPosition(this.camera);camera.getWorldDirection(this.forward)}
 strike(){
  this.age=0;this.duration=.15+Math.random()*.1;this.angle=Math.atan2(this.forward.z,this.forward.x)+(Math.random()-.5)*.42;
  const radius=300+Math.random()*350, x=this.camera.x+Math.cos(this.angle)*radius,z=this.camera.z+Math.sin(this.angle)*radius;
  this.mesh.position.set(x,0,z);this.glow.position.copy(this.mesh.position);
  const mid=Math.max(45,Math.min(160,this.camera.y+radius*this.forward.y));
  const view=new T.Vector3(this.camera.x-x,this.camera.y-mid,this.camera.z-z).normalize();let count=0;
  const emit=(a:T.Vector3,b:T.Vector3,scale:number)=>{
   if(count>=96)return;
   const side=new T.Vector3().subVectors(b,a).cross(view).normalize();if(side.lengthSq()<.01)side.set(1,0,0);
   const write=(buffer:Float32Array,width:number)=>{const sx=side.x*width*scale,sy=side.y*width*scale,sz=side.z*width*scale,o=count*18;buffer.set([a.x-sx,a.y-sy,a.z-sz,a.x+sx,a.y+sy,a.z+sz,b.x+sx,b.y+sy,b.z+sz,a.x-sx,a.y-sy,a.z-sz,b.x+sx,b.y+sy,b.z+sz,b.x-sx,b.y-sy,b.z-sz],o)};
   write(this.corePositions,.42);write(this.glowPositions,2.4);count++;
  };
  // Recursive midpoint displacement: progressively smaller offsets yield a jagged channel.
  const displace=(a:T.Vector3,b:T.Vector3,depth:number,rough:number,out:T.Vector3[])=>{
   if(depth===0){out.push(b);return}
   const m=a.clone().add(b).multiplyScalar(.5);m.x+=(Math.random()-.5)*rough;m.z+=(Math.random()-.5)*rough*.55;
   displace(a,m,depth-1,rough*.53,out);displace(m,b,depth-1,rough*.53,out);
  };
  const top=new T.Vector3(0,mid+100,0),bottom=new T.Vector3((Math.random()-.5)*18,mid-90,0),main=[top];
  displace(top,bottom,4,35,main);for(let i=1;i<main.length;i++)emit(main[i-1],main[i],1);
  const branches=2+Math.floor(Math.random()*2);
  for(let k=0;k<branches;k++){
   const index=Math.min(14,3+k*4+Math.floor(Math.random()*3)),start=main[index],direction=k%2===0?-1:1;
   const end=start.clone().add(new T.Vector3(direction*(12+Math.random()*20),-18-Math.random()*24,(Math.random()-.5)*14)),fork=[start];
   displace(start,end,3,12,fork);for(let i=1;i<fork.length;i++)emit(fork[i-1],fork[i],.48);
  }
  this.coreGeometry.setDrawRange(0,count*6);this.glowGeometry.setDrawRange(0,count*6);
  this.coreGeometry.getAttribute('position').needsUpdate=true;this.glowGeometry.getAttribute('position').needsUpdate=true;
  this.coreMaterial.opacity=.95;this.glowMaterial.opacity=.24;this.mesh.visible=this.glow.visible=true;
  return {distance:radius,pan:Math.max(-1,Math.min(1,-this.forward.z*Math.cos(this.angle)+this.forward.x*Math.sin(this.angle)))};
 }
 update(dt:number){this.age+=Math.max(0,dt);const fade=Math.max(0,1-this.age/this.duration);this.mesh.visible=this.glow.visible=fade>0;this.coreMaterial.opacity=.95*fade;this.glowMaterial.opacity=.24*fade}
 hide(){this.age=1;this.mesh.visible=this.glow.visible=false}
 dispose(){this.hide();this.scene.remove(this.mesh,this.glow);this.coreGeometry.dispose();this.glowGeometry.dispose();this.coreMaterial.dispose();this.glowMaterial.dispose()}
}
