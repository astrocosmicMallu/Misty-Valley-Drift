import {chromium} from '@playwright/test';import fs from 'node:fs';import assert from 'node:assert/strict';
const gpu=process.argv.includes('--gpu');const report={gpu,errors:[],frames:[],retiredRequests:[]};const b=await chromium.launch({headless:true,args:gpu?['--no-sandbox','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=swiftshader','--disable-vulkan-surface']:['--no-sandbox','--disable-webgpu','--use-angle=swiftshader']});
try{const p=await b.newPage({viewport:{width:640,height:440}});p.setDefaultTimeout(120000);p.on('request',r=>{if(/\/assets\/(hands|arms)\/|\/assets\/body\/(anatomical-arm|body-skin|body-normal)/.test(r.url()))report.retiredRequests.push(r.url())});p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
if(gpu)await p.addInitScript(()=>{const c=GPUCanvasContext.prototype.configure;GPUCanvasContext.prototype.configure=function(o){window.gpuFormat=o.format;return c.call(this,{...o,usage:(o.usage??GPUTextureUsage.RENDER_ATTACHMENT)|GPUTextureUsage.COPY_SRC})};const g=GPUCanvasContext.prototype.getCurrentTexture;GPUCanvasContext.prototype.getCurrentTexture=function(){const t=g.call(this);window.gpuTexture=t;return t}});
await p.goto('http://localhost:5173/?test=1');await p.waitForFunction(()=>document.body.classList.contains('loaded'),null,{timeout:120000});

await p.evaluate(()=>{const v=window.valley;v.renderer.setSize(640,440,false);v.journeyLighting.paused=true;v.camera.position.set(0,1.6,0);v.camera.up.set(0,1,0);v.__visibility=v.scene.children.map(o=>[o,o.visible]);for(const o of v.scene.children)if(o!==v.atmosphere.sky)o.visible=false;v.scene.background=null;});
const cases=[
 {name:'ordinary-night',date:'2026-09-22',hour:0,t:10,fx:{},dir:[-1,.32,0]},
 {name:'airglow',date:'2026-09-22',hour:0,t:15,fx:{airglow:1},dir:[-1,.25,0]},
 {name:'aurora-0',date:'2026-09-22',hour:0,t:20,fx:{aurora:.9},dir:[-1,.42,0]},
 {name:'aurora-8',date:'2026-09-22',hour:0,t:28,fx:{aurora:.9},dir:[-1,.42,0]},
 {name:'noctilucent',date:'2026-07-15',hour:1,t:35,fx:{noctilucent:1},sunward:true},
 {name:'noctilucent-8',date:'2026-07-15',hour:1,t:43,fx:{noctilucent:1},sunward:true},
 {name:'nacreous',date:'2026-01-15',hour:17,t:50,fx:{nacreous:1},sunward:true},
 {name:'nacreous-8',date:'2026-01-15',hour:17,t:58,fx:{nacreous:1},sunward:true},
 {name:'belt',date:'2026-09-22',hour:19.5,t:48,fx:{belt:1},anti:true},
 {name:'pillar',date:'2026-01-15',hour:15,t:55,fx:{pillar:1},sunward:true},
 {name:'arc-optical-model',date:'2026-06-21',hour:12,t:57,fx:{arc:1},arcGeometry:true,dir:[0,.42,-1]},
 {name:'artificial-pillar',date:'2026-01-15',hour:0,t:58,fx:{pillar:1},artificial:true,dir:[0,.1,-1]},
 {name:'meteor',date:'2026-08-12',hour:0,t:60,fx:{},meteor:true,dir:[-1,.6,0]},
 {name:'river-alpenglow',date:'2026-09-22',hour:19.4,t:65,fx:{alpenglow:1},dir:[0,.1,-1],full:true},
 {name:'river-aurora',date:'2026-09-22',hour:0,t:70,fx:{aurora:1},dir:[-1,.2,-.4],full:true}
];
for(const [caseIndex,c] of cases.entries()){c.t=10+caseIndex*8;const result=await p.evaluate(async({c,gpu})=>{const v=window.valley,w=v.atmosphere.weather,fx=v.atmosphere.phenomena;w.setPreset('clear',true);v.journeyLighting.setDate(c.date);const zero={arc:0,noctilucent:0,nacreous:0,pillar:0,belt:0,aurora:0,shower:0,airglow:0,alpenglow:0};fx.setPreview({...zero,...c.fx});v.journeyLighting.setHour(c.hour);v.journeyLighting.update(0,c.t);w.update(c.t);w.setPreset('clear',true);
 if(c.arcGeometry)v.atmosphere.sunVector.value.set(0,.94,-.341).normalize();if(c.artificial)fx.registerLight({position:v.camera.position.clone().add(v.camera.position.clone().set(0,1,-10)),color:v.sun.color.clone().set('#ffcb80'),intensity:100});fx.updateSources(v.camera.position);let direction=v.camera.position.clone().set(...(c.dir??[0,.23,-1]));if(c.sunward||c.anti){direction=v.rays.sunDirection.value.clone();direction.y=0;direction.normalize();if(c.anti)direction.negate();direction.y=.18;}
 if(c.meteor){fx.spawnMeteor(c.t-.3);fx.update(c.t,v.journeyLighting.currentSolar.date?new Date(v.journeyLighting.currentSolar.date):new Date(c.date),62,-125,-20,20,.7,.35);const m=fx.meteors[0].head.value;direction.set(m.x,m.y,m.z)}
 v.camera.lookAt(v.camera.position.clone().add(direction));v.atmosphere.sky.position.copy(v.camera.position);if(c.full){for(const [o,visible] of v.__visibility)o.visible=visible;v.water.update(0,0,c.t)}else for(const o of v.scene.children)if(o!==v.atmosphere.sky)o.visible=false;
 return new Promise((resolve,reject)=>v.renderer.setAnimationLoop(async()=>{v.renderer.setAnimationLoop(null);try{if(c.full)v.renderCurrent();else v.renderer.render(v.scene,v.camera);
 let png;if(gpu){const t=window.gpuTexture,d=v.renderer.backend.device,w=t.width,h=t.height,stride=Math.ceil(w*4/256)*256,buf=d.createBuffer({size:stride*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),e=d.createCommandEncoder();e.copyTextureToBuffer({texture:t},{buffer:buf,bytesPerRow:stride},{width:w,height:h});d.queue.submit([e.finish()]);await buf.mapAsync(GPUMapMode.READ);const a=new Uint8Array(buf.getMappedRange()),out=new Uint8ClampedArray(w*h*4),bgra=window.gpuFormat.startsWith('bgra');for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*stride+x*4,j=(y*w+x)*4;out[j]=a[i+(bgra?2:0)];out[j+1]=a[i+1];out[j+2]=a[i+(bgra?0:2)];out[j+3]=255}buf.unmap();buf.destroy();const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(out,w,h),0,0);png=c.toDataURL()}else png=v.renderer.domElement.toDataURL();
 
 resolve({png,backend:v.backend,sunElevation:v.journeyLighting.currentSolar.apparentElevation,conditions:fx.conditions,diagnostics:fx.diagnostics});}catch(e){reject(String(e))}}))},{c,gpu});const {png,...stats}=result;fs.writeFileSync(`tests/phenomena-${gpu?'gpu':'gl'}-${c.name}.png`,Buffer.from(png.split(',')[1],'base64'));report.frames.push({name:c.name,...stats});console.log('FRAME',c.name,stats.backend);}
assert.deepEqual(report.errors,[]);assert.ok(report.frames.every(f=>gpu?f.backend==='WEBGPU':f.backend.includes('WEBGL')));console.log('PASS phenomena rendering (explicit diagnostic previews, not natural event frequency)');
}catch(e){report.failure=String(e);process.exitCode=1;console.error(e)}finally{fs.writeFileSync(`tests/phenomena-${gpu?'gpu':'gl'}-report.json`,JSON.stringify(report,null,2));await b.close()}
