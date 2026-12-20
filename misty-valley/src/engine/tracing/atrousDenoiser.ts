// @ts-nocheck
import {EventDispatcher,Vector2} from 'three/webgpu';
import {textureStore,uniform,globalId} from 'three/tsl';
import {wgslTagFn} from 'three-mesh-bvh/webgpu';
import {ComputeKernel} from 'three-gpu-pathtracer/src/webgpu/compute/ComputeKernel.js';
import {createOutputTarget,createAuxTarget} from 'three-gpu-pathtracer/src/webgpu/compute/targets.js';
import {unpackAuxAlbedoFn,unpackAuxNormalFn} from 'three-gpu-pathtracer/src/webgpu/nodes/aux.wgsl.js';
/** Three edge-avoiding B3-spline wavelet passes, bounded dispatches and no CPU
 * radiance readback, AI weights or downloads. Filters linear HDR before tone mapping. */
export class AtrousDenoiser extends EventDispatcher{
 useAuxiliaryBuffers=true;complete=false;running=false;texture=null;enabled=true;raf=0;generation=0;
 constructor(backend,edge){
  super();this.backend=backend;this.edge=edge;this.targets=[createOutputTarget('Atrous A'),createOutputTarget('Atrous B')];
  const p={input:textureStore(createOutputTarget()).toReadOnly(),output:textureStore(createOutputTarget()).toWriteOnly(),aux:textureStore(createAuxTarget()).toReadOnly(),offset:uniform(new Vector2()),span:uniform(new Vector2()),step:uniform(1,'uint'),globalId};
  const fn=wgslTagFn`fn atrous(globalId:vec3u)->void{
   if(any(globalId.xy>=vec2u(${p.span}))){return;}
   let pos=vec2i(globalId.xy+vec2u(${p.offset}));let dims=vec2i(textureDimensions(${p.input}));
   if(any(pos>=dims)){return;}
   var packed:vec3u;for(var l=0u;l<3u;l++){packed[l]=textureLoad(${p.aux},pos,l).r;}
   let n=normalize(${unpackAuxNormalFn}(packed)*2.0-1.0+vec3f(0.000001));let a=${unpackAuxAlbedoFn}(packed);
   let z=bitcast<f32>(textureLoad(${p.aux},pos,3u).r);let c=textureLoad(${p.input},pos);
   var total=vec4f(0);var weight=0.0;
   for(var y=-2;y<=2;y++){for(var x=-2;x<=2;x++){
    let q=pos+vec2i(x,y)*i32(${p.step});if(any(q<vec2i(0))||any(q>=dims)){continue;}
    var pk:vec3u;for(var l=0u;l<3u;l++){pk[l]=textureLoad(${p.aux},q,l).r;}
    let nn=normalize(${unpackAuxNormalFn}(pk)*2.0-1.0+vec3f(0.000001));let aa=${unpackAuxAlbedoFn}(pk);let zz=bitcast<f32>(textureLoad(${p.aux},q,3u).r);
    let v=textureLoad(${p.input},q);let kx=select(select(1.0,4.0,abs(x)==1),6.0,x==0);let ky=select(select(1.0,4.0,abs(y)==1),6.0,y==0);
    let normalWeight=select(pow(max(0.0,dot(n,nn)),32.0),1.0,z==0.0&&zz==0.0);
    let depthWeight=exp(-abs(z-zz)/max(0.02,0.015*max(z,zz)));
    let albedoWeight=exp(-dot(a-aa,a-aa)*24.0);
    let colorWeight=exp(-length(c.rgb-v.rgb)/max(0.25,length(c.rgb)*0.7));
    let w=kx*ky*normalWeight*depthWeight*albedoWeight*colorWeight;
    total+=v*w;weight+=w;
   }}
   textureStore(${p.output},pos,select(c,total/max(weight,0.00001),weight>0.0));
  }`;
  this.filter=new ComputeKernel(fn(p)).setWorkgroupSize(8,8,1);this.filter.defineUniformAccessors(p);
 }
 init(renderer){this.renderer=renderer;}
 reset(){cancelAnimationFrame(this.raf);this.generation++;this.running=false;this.complete=false;this.texture=null;}
 update(input,aux){
  if(this.running||this.complete)return;
  if(!this.enabled){this.complete=true;return;}
  this.running=true;const generation=this.generation;
  const w=input.width,h=input.height;this.targets.forEach(t=>t.setSize(w,h));
  const k=this.filter;k.aux=aux;
  let pass=0,x=0,y=0;const nx=Math.ceil(w/this.edge),ny=Math.ceil(h/this.edge);
  const run=()=>{
   if(generation!==this.generation)return;
   try{
    k.input=pass===0?input:this.targets[(pass-1)%2];k.output=this.targets[pass%2];k.step=1<<pass;
    const tw=Math.min(this.edge,w-x*this.edge),th=Math.min(this.edge,h-y*this.edge);
    k.offset.set(x*this.edge,y*this.edge);k.span.set(tw,th);
    this.renderer.compute(k.kernel,k.getDispatchSize(tw,th));
    x++;if(x===nx){x=0;y++;}if(y===ny){y=0;pass++;}
    this.dispatchEvent({type:'progress',progress:(pass*nx*ny+y*nx+x)/(3*nx*ny)});
    if(pass===3){this.texture=this.targets[0];this.running=false;this.complete=true;return;}
    this.raf=requestAnimationFrame(run);
   }catch(e){this.running=false;this.complete=true;this.texture=null;console.error('Studio denoise failed',e);}
  };
  this.raf=requestAnimationFrame(run);
 }
 dispose(){this.reset();this.targets.forEach(t=>t.dispose());this.filter.dispose();}
}
