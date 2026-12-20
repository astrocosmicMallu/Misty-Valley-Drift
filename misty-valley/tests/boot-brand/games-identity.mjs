import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base=process.env.PREVIEW_URL||'http://localhost:5180';
const b=await chromium.launch({headless:true,args:['--no-sandbox']});
try {
 for(const [width,height] of [[1280,720],[360,740],[568,320],[240,200]]) {
  const p=await b.newPage({viewport:{width,height}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/\/assets\/index-[A-Za-z0-9_-]+\.js$/,r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
  await p.goto(base+'/',{waitUntil:'domcontentloaded'});
  const mark=p.locator('.boot-mark'); await mark.waitFor({state:'visible'});
  await p.waitForFunction(()=>document.querySelector('.boot-mark').complete && document.querySelector('.boot-mark').naturalWidth>0);
  const data=await mark.evaluate(e=>({src:e.currentSrc,alt:e.alt,width:e.naturalWidth,height:e.naturalHeight,rect:e.getBoundingClientRect().toJSON()}));
  assert.match(data.src,/goldrock-games\.webp$/);assert.match(data.alt,/GoldRock Games/);
  assert.ok(data.rect.x>=0&&data.rect.right<=width&&data.rect.y>=0&&data.rect.bottom<=height,JSON.stringify(data));
  assert.equal(await p.locator('#boot-screen').getAttribute('aria-label'),'GoldRock Games startup');
  assert.ok(await p.locator('link[rel="icon"][sizes="32x32"]').getAttribute('href').then(x=>x.includes('game-favicon-32')));
  for(const path of ['/favicon.ico','/assets/brand/goldrock-games.png','/assets/game-favicon-32.png','/assets/game-icon-192.png','/assets/game-touch-icon-180.png']) assert.ok((await p.request.get(base+path)).ok(),path);
  if(width===1280){fs.mkdirSync('.cache/test-output',{recursive:true});await p.screenshot({path:'.cache/test-output/goldrock-games-splash-check.png'});}
  await p.locator('#boot-warning').waitFor({state:'visible'});await p.locator('#boot-continue').click();await p.locator('#boot-screen').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]); console.log('PASS splash and favicon',width,height);await p.close();
 }
} finally {await b.close()}
