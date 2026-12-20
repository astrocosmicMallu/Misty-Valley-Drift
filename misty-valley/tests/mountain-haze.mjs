import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const reports=[];
for(const gpu of [false,true]){
 const b=await chromium.launch({headless:true,args:gpu?['--no-sandbox','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=swiftshader','--disable-vulkan-surface']:['--no-sandbox','--disable-webgpu','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:800,height:550}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto('http://localhost:5173/?test=1');await p.waitForFunction(()=>document.body.classList.contains('loaded'),null,{timeout:120000});
 const samples=[];
 for(const s of [0,520,990]){
 const data=await p.evaluate(async s=>{const v=window.valley;v.setDistance(s);v.advance(.02);await new Promise(resolve=>v.renderer.setAnimationLoop(()=>{v.renderCurrent();v.renderer.setAnimationLoop(null);resolve()}));if(v.renderer.backend.device)await v.renderer.backend.device.queue.onSubmittedWorkDone();const fog=v.scene.userData.journeyFog.fogTint;return {s,backend:v.backend,fog:fog.value.getHexString(),mountains:v.land.mountains.map(m=>({sharedFog:m.material.colorNode.bNode===fog||m.material.userData.dynamicAerialPerspective===true,vertices:m.geometry.attributes.position.count,triangles:m.geometry.index.count/3})),trees:[v.land.trees.count,v.land.birches.crown.count]};},s);
 assert.ok(data.mountains.every(m=>m.sharedFog));assert.equal(data.mountains.length,3);assert.deepEqual(data.trees,[620,420]);assert.ok(gpu?data.backend.toLowerCase().includes('webgpu'):data.backend.toLowerCase().includes('webgl'));
 samples.push(data);
 }
 assert.equal(new Set(samples.map(s=>s.fog)).size,3);assert.deepEqual(errors,[]);reports.push({gpu,samples,errors});console.log('PASS',gpu?'WebGPU shader submission and chapter uniform':'WebGL rendering and chapter uniform');
 }finally{await b.close()}
}
fs.writeFileSync('tests/mountain-haze-report.json',JSON.stringify({reports,note:'Software rendering; WebGPU queue completion, not visual or hardware FPS validation. No additional geometry, textures, passes or draw calls introduced by source change.'},null,2));
