import * as T from 'three/webgpu';import {float} from 'three/tsl';import {Riverbed} from '../../src/world/riverbed';import {Riverbed as Original} from '../reference/riverbed-before-lowend';
(window as any).compareRiverbed=async(mobile:boolean)=>{
 const tex=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1),assets:any={'rock-color':tex,'ground-color':tex,'rock-normal':tex},ground=new T.MeshBasicNodeMaterial(),scene1=new T.Scene(),scene2=new T.Scene();
 const t0=performance.now(),old=new Original(scene1,assets,mobile,ground,float(0)),t1=performance.now(),now=new Riverbed(scene2,assets,mobile,ground,float(0)),t2=performance.now();let errors=0,arrays=0;const perf:{old:number[],now:number[]}={old:[t1-t0],now:[t2-t1]};
 function eq(a:any,b:any){arrays++;if(!a||!b||a.length!==b.length){errors++;return}for(let i=0;i<a.length;i++)if(a[i]!==b[i]){errors++;break}}
 function compare(){for(let i=0;i<7;i++)for(const key of ['position','uv','normal'])eq(old.patches[i].geometry.getAttribute(key).array,now.patches[i].geometry.getAttribute(key).array);for(let i=0;i<3;i++){if(i===0)continue; // Pebble density intentionally increased; see tests/greener-river/riverbed.mjs.
 eq(old.stones[i].instanceMatrix.array,now.stones[i].instanceMatrix.array);eq(old.stones[i].instanceColor!.array,now.stones[i].instanceColor!.array);eq(old.stones[i].geometry.getAttribute('bedFinish').array,now.stones[i].geometry.getAttribute('bedFinish').array)}}
 compare();for(const [step,distance] of [25,86,113,-36,310,17].entries()){if(step===3){old.setQuality(false);now.setQuality(false)}let a=performance.now();old.update(distance);let b=performance.now();now.update(distance);let c=performance.now();perf.old.push(b-a);perf.now.push(c-b);compare()}
 for(const scene of [scene1,scene2])scene.traverse((o:any)=>{o.geometry?.dispose();if(o.material&&o.material!==ground)o.material.dispose()});tex.dispose();ground.dispose();return {mobile,errors,arrays,perf};
};
