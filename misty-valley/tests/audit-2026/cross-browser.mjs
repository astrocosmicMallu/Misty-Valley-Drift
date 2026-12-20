import {chromium,firefox,webkit} from '@playwright/test';import assert from 'node:assert/strict';
for(const [name,type] of Object.entries({chromium,firefox,webkit})){
 const browser=await type.launch({headless:true,...(name==='chromium'?{args:['--no-sandbox']}: {})});try{
  for(const [width,height] of [[320,480],[360,740],[568,320],[1280,720]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await p.goto('http://localhost:5173/tests/cinematic-upgrade/fixture.html');await p.waitForFunction(()=>window.extended);
   for(const id of ['start','opening-settings','opening-about','opening-credits','opening-guide','opening-gallery']){const r=await p.locator('#'+id).boundingBox();assert.ok(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=width+1&&r.y+r.height<=height+1,`${name} ${width}x${height} ${id}: ${JSON.stringify(r)}`)}
   for(const id of ['opening-about','opening-credits','opening-guide','opening-gallery']){await p.locator('#'+id).click();const dialog=p.locator('dialog[open]');assert.equal(await dialog.count(),1);await dialog.locator('.opening-close').first().click();assert.equal(await p.locator('dialog[open]').count(),0)}
   await p.locator('#opening-settings').click();await p.locator('#opening-sensitivity').fill('1.7');await p.locator('#opening-large-text').check();await p.locator('#opening-apply').click();await p.reload();await p.waitForFunction(()=>window.extended);assert.equal(await p.evaluate(()=>extended.input.sensitivity),1.7);assert.ok(await p.evaluate(()=>document.body.classList.contains('large-ui-text')));assert.deepEqual(errors,[]);await p.close();console.log('PASS',name,width,height,'menu/dialogs/settings/reload, no console errors');
  }
 }finally{await browser.close()}
}
