import * as T from 'three/webgpu';
import {uniform,positionLocal} from 'three/tsl';
import {forestBend,updateForestWind} from '../src/world/forestWind';
(async()=>{
 const r=new T.WebGPURenderer({forceWebGL:!location.search.includes('gpu'),antialias:true,preserveDrawingBuffer:true});r.setSize(256,256);await r.init();document.body.append(r.domElement);
 const scene=new T.Scene();scene.background=new T.Color('#768c9a');const cam=new T.PerspectiveCamera(45,1,.1,100);cam.position.set(0,3,9);cam.lookAt(0,2,0);
 const clock=uniform(0),mat=new T.MeshStandardNodeMaterial({color:'#5d8340',roughness:1});mat.positionNode=positionLocal.add(forestBend(clock,4,1.4,.06));
 // A branch/tip probe, not claimed to be production foliage geometry.
 const geo=new T.ConeGeometry(1,3,8,16);geo.translate(0,2,0);const mesh=new T.InstancedMesh(geo,mat,3);const o=new T.Object3D();for(let i=0;i<3;i++){o.position.set((i-1)*2,0,-i);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}scene.add(mesh,new T.HemisphereLight('#ffffff','#24352b',2));const sun=new T.DirectionalLight('#fff4d0',3);sun.position.set(-3,6,5);scene.add(sun);updateForestWind(0,0,0,new T.Vector2(7,2));
 const output=new T.RenderTarget(256,256);const capture=async(t:number)=>{clock.value=t;r.setRenderTarget(output);r.render(scene,cam);r.setRenderTarget(null);const bytes=await r.readRenderTargetPixelsAsync(output,0,0,256,256);return Array.from(new Uint8Array(bytes.buffer));};
 const a=await capture(0),b=await capture(4);let difference=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)difference++;
 (window as any).result={difference,backend:r.backend.constructor.name};
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(b),256,256),0,0);(window as any).proof=canvas.toDataURL();output.dispose();geo.dispose();mat.dispose();r.dispose();
})().catch(e=>{console.error(e);(window as any).failure=String(e)});
