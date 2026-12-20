// @ts-nocheck
// Pinned 0.0.28 backend integration. All dispatches of the path kernel are bounded
// per axis, including interactive preview; one tile per update / animation frame.
import {DepthPathKernel} from './DepthPathKernel';
export function installStudioBackend(pt, tileEdge){
 pt.useMegakernel(true);
 const b=pt._pathTracer, old=b.kernel;
 const kernel=new DepthPathKernel().setWorkgroupSize(8,8,1);
 kernel.envInfo=b.envInfo;kernel.backgroundInfo=b.backgroundInfo;kernel.lightsInfo=b.lightsInfo;
 kernel.context={...old.context};kernel.material=old.material;kernel.misEnabled=old.misEnabled;kernel.transmissiveBackground=old.transmissiveBackground;kernel.filterGlossy=old.filterGlossy;kernel.clampDirect=old.clampDirect;kernel.clampIndirect=old.clampIndirect;
 b.kernel=kernel;old.dispose();
 const dispose=b.dispose.bind(b);b.dispose=()=>{b.backgroundInfo.dispose();dispose()};
 b.createRenderTask=function*(){
  const k=this.kernel,w=this.outputTarget.width,h=this.outputTarget.height;
  if(this.auxTarget)this.auxTarget.setSize(w,h,4);
 k.outputTarget=this.outputTarget;k.sampleCountTarget=this.sampleCountTarget;
  k.maxBounces=this.maxBounces;k.maxTransparentBounces=this.maxTransparentBounces;k.maxSubsurfaceBounces=this.maxSubsurfaceBounces;
  pt.camera.getWorldPosition(k.cameraOrigin);pt.camera.getWorldDirection(k.cameraForward);
  yield* this.compileKernels([k]);
  // Tests may choose a smaller area budget; never enlarge the device-safe edge.
  const edge=Math.max(8,Math.min(tileEdge,Math.floor(Math.sqrt(this.frameBudget)/8)*8));
  const nx=Math.ceil(w/edge),ny=Math.ceil(h/edge),count=nx*ny;
  let samples=0;
  while(true){
   if(this.maxSamples && samples>=this.maxSamples){yield;continue;}
   k.maxSamples=this.maxSamples;k.auxTarget=this.auxTarget??this._auxPlaceholder;k.accumulateAux=this.auxTarget?1:0;
   k.seed++;
   this.renderer.copyTextureToTexture(this.outputTarget,this.prevOutputTarget);
   [this.outputTarget,this.prevOutputTarget]=[this.prevOutputTarget,this.outputTarget];
   k.prevOutputTarget=this.prevOutputTarget;k.outputTarget=this.outputTarget;
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const tw=Math.min(edge,w-x*edge),th=Math.min(edge,h-y*edge);
    k.tileSize.set(tw,th);k.offset.set(x*edge,y*edge);
    this.dispatch(k,k.getDispatchSize(tw,th));
    this._completedSamples=samples;this._tileProgress=(y*nx+x+1)/count;
    yield;
   }
   samples++;
  }
 };
 return b;
}
