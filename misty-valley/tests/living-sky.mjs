import {chromium} from '@playwright/test';import fs from 'node:fs';import assert from 'node:assert/strict';
const gpu=process.argv.includes('--gpu');const report={gpu,errors:[],frames:[],retiredRequests:[]};const b=await chromium.launch({headless:true,args:gpu?['--no-sandbox','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=swiftshader','--disable-vulkan-surface']:['--no-sandbox','--disable-webgpu','--use-angle=swiftshader']});
try{const p=await b.newPage({viewport:{width:640,height:440}});p.setDefaultTimeout(120000);p.on('request',r=>{if(/\/assets\/(hands|arms)\/|\/assets\/body\/(anatomical-arm|body-skin|body-normal)/.test(r.url()))report.retiredRequests.push(r.url())});p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
if(gpu)await p.addInitScript(()=>{const c=GPUCanvasContext.prototype.configure;GPUCanvasContext.prototype.configure=function(o){window.gpuFormat=o.format;return c.call(this,{...o,usage:(o.usage??GPUTextureUsage.RENDER_ATTACHMENT)|GPUTextureUsage.COPY_SRC})};const g=GPUCanvasContext.prototype.getCurrentTexture;GPUCanvasContext.prototype.getCurrentTexture=function(){const t=g.call(this);window.gpuTexture=t;return t}});
await p.goto('http://localhost:5173/?test=1');await p.waitForFunction(()=>document.body.classList.contains('loaded'),null,{timeout:120000});

await p.evaluate(()=>{const v=window.valley;v.renderer.setSize(640,440,false);v.journeyLighting.paused=true;v.camera.position.set(0,1.6,0);v.camera.up.set(0,1,0);v.__visibility=v.scene.children.map(o=>[o,o.visible]);for(const o of v.scene.children)if(o!==v.atmosphere.sky)o.visible=false;v.scene.background=null;});
const cases=[
 {name:'day-0',hour:12,t:10,weather:'partly',direction:[0,.5,-1],freezeWind:false},
 {name:'day-12',hour:12,t:22,weather:'partly',direction:[0,.5,-1]},
 {name:'day-evolved',hour:12,t:95,weather:'partly',direction:[0,.5,-1],freezeWind:true},
 {name:'day-evolved-2',hour:12,t:125,weather:'partly',direction:[0,.5,-1],freezeWind:true},
 {name:'clear',hour:12,t:130,weather:'clear',direction:[0,.5,-1]},
 {name:'overcast',hour:12,t:135,weather:'overcast',direction:[0,.5,-1]},
 {name:'sunset',hour:19.1,t:140,weather:'partly',direction:[1,.20,0]},
 {name:'aurora-0',hour:0,t:150,weather:'clear',direction:[-1,.45,0],activity:1},
 {name:'aurora-6',hour:0,t:156,weather:'clear',direction:[-1,.45,0],activity:1},
 {name:'aurora-18',hour:0,t:168,weather:'clear',direction:[-1,.45,0],activity:1},
 {name:'aurora-off',hour:0,t:168,weather:'clear',direction:[-1,.45,0],activity:0},
 {name:'aurora-overcast',hour:0,t:168,weather:'overcast',direction:[-1,.45,0],activity:1},
 {name:'moon',hour:21,t:180,weather:'clear',direction:[0,.5,-1],moon:true},
 {name:'river-day',hour:12,t:185,weather:'partly',direction:[0,.12,-1],full:true},
 {name:'river-night',hour:0,t:190,weather:'clear',direction:[-1,.18,-.6],activity:.8,full:true}
];
for(const c of cases){
 const result=await p.evaluate(async({c,gpu})=>{const v=window.valley,w=v.atmosphere.weather;w.windStrength=c.freezeWind?0:1;v.atmosphere.phenomena.setPreview({aurora:c.name.startsWith('aurora')?1:0});v.journeyLighting.setHour(c.hour);v.journeyLighting.update(0,c.t);w.setPreset(c.weather,true);const activity=document.querySelector('#world-aurora');activity.value=String(c.activity??.35);activity.dispatchEvent(new Event('input'));v.journeyLighting.update(0,c.t);v.camera.lookAt(v.camera.position.clone().add(c.moon?v.journeyLighting.moon.position.clone().sub(v.journeyLighting.moon.target.position):v.camera.position.clone().set(...c.direction)));v.atmosphere.sky.position.copy(v.camera.position);
 return new Promise((resolve,reject)=>v.renderer.setAnimationLoop(async()=>{v.renderer.setAnimationLoop(null);try{if(c.full){for(const [o,visible] of v.__visibility)o.visible=visible;v.water.update(0,0,c.t);v.camera.position.set(0,1.6,0);v.atmosphere.sky.position.copy(v.camera.position);}const begin=performance.now();if(c.full)v.renderCurrent();else v.renderer.render(v.scene,v.camera);const renderMs=performance.now()-begin;
 let png;if(gpu){const t=window.gpuTexture,d=v.renderer.backend.device,w=t.width,h=t.height,stride=Math.ceil(w*4/256)*256,buf=d.createBuffer({size:stride*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),e=d.createCommandEncoder();e.copyTextureToBuffer({texture:t},{buffer:buf,bytesPerRow:stride},{width:w,height:h});d.queue.submit([e.finish()]);await buf.mapAsync(GPUMapMode.READ);const a=new Uint8Array(buf.getMappedRange()),out=new Uint8ClampedArray(w*h*4),bgra=window.gpuFormat.startsWith('bgra');for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*stride+x*4,j=(y*w+x)*4;out[j]=a[i+(bgra?2:0)];out[j+1]=a[i+1];out[j+2]=a[i+(bgra?0:2)];out[j+3]=255}buf.unmap();buf.destroy();const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(out,w,h),0,0);png=c.toDataURL()}else png=v.renderer.domElement.toDataURL();
 resolve({png,backend:v.backend,hour:v.journeyLighting.hour,t:w.clock.value,coverage:w.coverage.value,offset:w.lowOffset.value.toArray(),renderMs});}catch(e){reject(String(e))}}))},{c,gpu});
 const {png,...stats}=result;fs.writeFileSync(`tests/living-sky-${gpu?'gpu':'gl'}-${c.name}.png`,Buffer.from(png.split(',')[1],'base64'));report.frames.push({name:c.name,...stats});console.log('FRAME',c.name,JSON.stringify(stats));
}
// Pixel differences are measured in Python after rendering. Fixed camera and
// frozen civil time mean no apparent animation can come from camera/sun motion.
assert.deepEqual(report.errors,[]);assert.ok(report.frames.every(f=>gpu?f.backend==='WEBGPU':f.backend.includes('WEBGL')));
const a=report.frames.find(f=>f.name==='day-evolved'),z=report.frames.find(f=>f.name==='day-evolved-2');assert.deepEqual(a.offset,z.offset);assert.equal(a.hour,z.hour);
report.continuity=await p.evaluate(()=>{const v=window.valley,w=v.atmosphere.weather;w.windStrength=1;w.setPreset('auto',true);w.update(0);let prev=w.coverage.value,maxCoverageStep=0,min=1,max=0;for(let t=1;t<=1200;t++){w.update(t);maxCoverageStep=Math.max(maxCoverageStep,Math.abs(w.coverage.value-prev));prev=w.coverage.value;min=Math.min(min,prev);max=Math.max(max,prev)}let maxColorStep=0,maxSunStep=0,last;for(let h=0;h<=24;h+=.02){v.journeyLighting.setHour(h);const c=v.atmosphere.skyLow.value.toArray(),sun=v.rays.sunDirection.value.clone();if(last){maxColorStep=Math.max(maxColorStep,...c.map((x,i)=>Math.abs(x-last.c[i])));maxSunStep=Math.max(maxSunStep,sun.distanceTo(last.sun))}last={c,sun}}return {maxCoverageStep,min,max,maxColorStep,maxSunStep}});assert.ok(report.continuity.maxCoverageStep<.01);assert.ok(report.continuity.maxColorStep<.015);assert.ok(report.continuity.maxSunStep<.02);
console.log('PASS sky shader backend, frozen-camera/frozen-wind setup, weather and 24-hour continuity',report.continuity);
}catch(e){report.failure=String(e);process.exitCode=1;console.error(e)}finally{fs.writeFileSync(`tests/living-sky-${gpu?'gpu':'gl'}-report.json`,JSON.stringify(report,null,2));await b.close()}
