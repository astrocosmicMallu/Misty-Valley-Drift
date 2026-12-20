import {execFileSync} from 'node:child_process';
import {chromium} from '@playwright/test';import fs from 'node:fs';const b=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto('http://localhost:5173/tools/bake-tree-impostors.html');await p.waitForFunction(()=>window.bakeReady,{timeout:90000});const outputs=await p.evaluate(()=>window.bakeTrees());const metadata={};for(const o of outputs){const suffix=o.angle===0?'front':'side';fs.writeFileSync(`/tmp/tree-tools/${o.species}-${suffix}.png`,Buffer.from(o.png.split(',')[1],'base64'));metadata[o.species]={width:o.width,height:o.height,bottom:o.bottom}}fs.writeFileSync('public/assets/real-trees/impostors.json',JSON.stringify(metadata,null,2));console.log('Baked',outputs.length,'views');await b.close();
execFileSync('python',['-c',`from PIL import Image
for name in ['fir-0','fir-1','broadleaf']:
 a=Image.open('/tmp/tree-tools/'+name+'-front.png').convert('RGBA')
 b=Image.open('/tmp/tree-tools/'+name+'-side.png').convert('RGBA')
 out=Image.new('RGBA',(1536,1024));out.paste(a,(0,0));out.paste(b,(768,0))
 out.save('public/assets/real-trees/impostor-'+name+'.webp',quality=90,method=6)
`]);console.log('Encoded matched two-view RGBA WebP atlases');
