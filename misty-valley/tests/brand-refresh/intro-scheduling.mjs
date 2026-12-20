import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({reducedMotion:'no-preference'});
 await page.goto('http://localhost:5173/tests/opening/fixture.html');
 const stats=await page.evaluate(async()=>{
  sessionStorage.clear();let queue=[],id=0;window.requestAnimationFrame=f=>{queue.push(f);return ++id};window.cancelAnimationFrame=()=>{queue=[]};
  let hidden=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
  const calls=[];const {showCinematicIntro}=await import('/src/ui/cinematicIntro.ts');
  showCinematicIntro({muted:false,unlock:async()=>{}},{world:{start(){},render(p){calls.push(p)},end(){}}});
  const tick=t=>{let q=queue;queue=[];q.forEach(f=>f(t))};tick(0);tick(1);
  for(let t=17;t<=2400;t+=16)tick(t);
  const before=calls.length;tick(2450);const first=calls[0];
  hidden=true;const atHidden=calls.length;for(let t=2466;t<3466;t+=16)tick(t);const afterHidden=calls.length;
  return {before,first,atHidden,afterHidden};
 });
 assert.equal(stats.before,0,'no costly scene renders behind the fully opaque image');
 assert.ok(stats.first>=.22&&stats.first<.23,'render the aerial before the image becomes transparent');
 assert.equal(stats.afterHidden,stats.atHidden,'no scene renders when hidden');
 console.log('PASS intro render scheduling',JSON.stringify(stats));
}finally{await browser.close()}
