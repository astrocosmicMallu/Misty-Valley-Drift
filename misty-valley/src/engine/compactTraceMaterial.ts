// @ts-expect-error The pinned BVH package exports this shader builder without a declaration.
import { wgslTagFn } from 'three-mesh-bvh/webgpu';
// These WGSL structs are internal to the pinned path-tracer release.
// @ts-expect-error Third-party internal shader module has no declarations.
import { surfaceRecordStruct,scatterRecordStruct } from 'three-gpu-pathtracer/src/webgpu/nodes/structs.wgsl.js';
// @ts-expect-error Third-party internal shader module has no declarations.
import { rand1,rand2,RNG_INDEX_SCATTER_DIRECTION,RNG_INDEX_SCATTER_TYPE } from 'three-gpu-pathtracer/src/webgpu/nodes/random.wgsl.js';

/** Lower compiler-memory BSDF. Lambert + isotropic GGX/Smith for opaque
 * surfaces; Fresnel-selected delta reflection/refraction for solid water.
 * BVH traversal, shadow rays, environment MIS, attenuation and path accumulation
 * are still performed by the real WebGPU path tracer. No iridescence/sheen/SSS. */
export function compactTraceMaterial(){
 const evaluate=wgslTagFn`
 fn valleyEval( worldWo:vec3f, worldWi:vec3f, surf:${surfaceRecordStruct} )->${scatterRecordStruct}{
  var result:${scatterRecordStruct}; result.direction=worldWi;
  let wo=normalize(surf.normalInvBasis*worldWo);let wi=normalize(surf.normalInvBasis*worldWi);
  if(wi.z<=0.0 || wo.z<=0.0 || surf.transmission>0.5){return result;}
  let h=normalize(wo+wi);let rough=max(0.06,surf.roughness*(1.0-surf.clearcoat*0.55));let a=rough*rough;let a2=a*a;
  let nh=max(h.z,0.0001);let vh=max(dot(wo,h),0.0001);let denom=nh*nh*(a2-1.0)+1.0;
  let D=a2/(3.14159265*denom*denom);let k=(rough+1.0)*(rough+1.0)/8.0;
  let Gv=wo.z/(wo.z*(1.0-k)+k);let Gl=wi.z/(wi.z*(1.0-k)+k);
  let f0=mix(vec3f(0.04+0.02*surf.clearcoat),surf.color,surf.metalness);let F=f0+(vec3f(1.0)-f0)*pow(1.0-vh,5.0);
  let spec=D*Gv*Gl*F/max(4.0*wo.z*wi.z,0.0001);
  let diffuse=(vec3f(1.0)-F)*(1.0-surf.metalness)*surf.color/3.14159265;
  let pSpec=0.18+0.7*surf.metalness;let pdfSpec=D*nh/max(4.0*vh,0.0001);
  result.color=(diffuse+spec)*wi.z;result.pdf=(1.0-pSpec)*wi.z/3.14159265+pSpec*pdfSpec;
  return result;
 }`;
 const sample=wgslTagFn`
 fn valleySample(worldWo:vec3f,surf:${surfaceRecordStruct})->${scatterRecordStruct}{
  var result:${scatterRecordStruct};let wo=normalize(surf.normalInvBasis*worldWo);let u=${rand2}(${RNG_INDEX_SCATTER_DIRECTION});let choice=${rand1}(${RNG_INDEX_SCATTER_TYPE});
  var wi:vec3f;
  if(surf.transmission>0.5){
   let eta=surf.eta;let cosI=clamp(wo.z,0.0,1.0);let sinT2=eta*eta*(1.0-cosI*cosI);
   var F=1.0;if(sinT2<1.0){let ct=sqrt(1.0-sinT2);let rs=(eta*cosI-ct)/(eta*cosI+ct);let rp=(cosI-eta*ct)/(cosI+eta*ct);F=(rs*rs+rp*rp)*0.5;}
   var weight=1.0;var probability=F;
   if(choice<F){wi=vec3f(-wo.x,-wo.y,wo.z);}else{wi=refract(-wo,vec3f(0.0,0.0,1.0),eta);probability=1.0-F;weight=eta*eta;}
   result.direction=normalize(surf.normalBasis*wi);result.pdf=max(probability,0.00001)*1000000.0;result.color=vec3f(max(probability,0.00001)*weight*1000000.0);result.isTransmissive=dot(result.direction,surf.faceNormal)<0.0;return result;
  }
  let pSpec=0.18+0.7*surf.metalness;
  if(choice<pSpec){let rough=max(0.06,surf.roughness*(1.0-surf.clearcoat*0.55));let a=rough*rough;let cz=sqrt((1.0-u.x)/max(1.0+(a*a-1.0)*u.x,0.00001));let sz=sqrt(max(0.0,1.0-cz*cz));let phi=6.2831853*u.y;let h=vec3f(sz*cos(phi),sz*sin(phi),cz);wi=reflect(-wo,h);}else{let r=sqrt(u.x);let phi=6.2831853*u.y;wi=vec3f(r*cos(phi),r*sin(phi),sqrt(1.0-u.x));}
  return ${evaluate}(worldWo,normalize(surf.normalBasis*wi),surf);
 }`;
 return {initialized:false,init(){},getData(){return {bsdfSample:sample,bsdfEvalPdf:evaluate}}};
}
