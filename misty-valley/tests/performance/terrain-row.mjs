import {chromium} from '@playwright/test';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.goto('http://localhost:5173/tests/performance/fixture.html');await page.waitForFunction(()=>window.perf);
 const result=await page.evaluate(async()=>{
  const {profile}=window.perf;const {journeyAt}=await import('/src/world/journey.ts');let maxError=0,sink=0,bankVertices=0;
  function grid(cached,start){let sum=0;for(let row=0;row<=168;row++){const s=start+row/168*420,c=profile.center(s),w=profile.halfWidth(s),chapter=cached?journeyAt(s):undefined;for(let col=0;col<111;col++){const x=c+(col/110-.5)*220,y=profile.groundYInChannel(x,s,c,w,chapter);sum+=y;if(cached){const expected=profile.groundYInChannel(x,s,c,w);maxError=Math.max(maxError,Math.abs(y-expected))}}}return sum}
  for(const s of [-1440,-70,250,715,1300,7200])grid(true,s);
  // Bench without double-computing the reference inside the timed loop.
  function measure(cached){const times=[];for(let run=0;run<9;run++){const begin=performance.now();for(let row=0;row<=168;row++){const s=-70+row/168*420,c=profile.center(s),w=profile.halfWidth(s),chapter=cached?journeyAt(s):undefined;for(let col=0;col<111;col++){const x=c+(col/110-.5)*220;sink+=profile.groundYInChannel(x,s,c,w,chapter)}}if(run>1)times.push(performance.now()-begin)}return times.sort((a,b)=>a-b)[Math.floor(times.length/2)]}
  for(let row=0;row<=168;row++){const s=-70+row/168*420,c=profile.center(s),w=profile.halfWidth(s);for(let col=0;col<111;col++){const x=c+(col/110-.5)*220;if(Math.abs(x-c)>=w)bankVertices++}}
  const uncached=measure(false),cached=measure(true);return{maxError,uncachedMs:uncached,cachedMs:cached,bankVertices,rowChapterCalculations:169,sink};
 });assert.equal(result.maxError,0);assert.ok(Number.isFinite(result.sink));console.log('PASS exact terrain equality and row benchmark',result);
}finally{await browser.close()}
