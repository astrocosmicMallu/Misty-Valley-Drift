import {chromium} from '@playwright/test';import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,args:['--no-sandbox']});
try{const p=await b.newPage();await p.goto('http://localhost:5173/tests/performance/fixture.html');await p.waitForFunction(()=>window.perf);
const result=await p.evaluate(async()=>{
 const {profile,bank}=window.perf,{journeyAt}=await import('/src/world/journey.ts');const {center,halfWidth,rand,groundY,groundYInChannel}=profile;
 // The original bank evaluation, just before this optimization.
 function oldBank(s,side,offset){const c=center(s),width=halfWidth(s),x=c+side*(width+offset),y=groundYInChannel(x,s,c,width),d=.35;const across=(groundYInChannel(x+side*d,s,c,width)-groundYInChannel(x-side*d,s,c,width))/(2*d);const along=(groundY(x,s+d)-groundY(x,s-d))/(2*d);const slope=Math.hypot(across,along),chapter=journeyAt(s);const gentle=1-Math.min(1,Math.max(0,(slope-.35)/1.15));return(1-chapter.canyon*.84)*gentle}
 function sample(i,start,optimized){const base=rand(i+428)*420,s=base+Math.ceil((start-base)/420)*420,side=i%2?1:-1;let x,h,fit,y;
 if(optimized){const c=center(s),width=halfWidth(s),chapter=journeyAt(s);x=c+side*(width+rand(i+555)*8);const patch=.35+.65*Math.pow(.5+.5*Math.sin(s*.11+Math.sin(x*.6)*2),2);h=(.32+rand(i+401)*.8)*(1-chapter.canyon*.85)*patch;const site=bank.bankHabitat(s,side,Math.abs(x-c)-width,c,width,chapter);fit=h*Math.sqrt(site.soil);y=groundYInChannel(x,s,c,width,chapter)-.05}
 else{x=center(s)+side*(halfWidth(s)+rand(i+555)*8);const patch=.35+.65*Math.pow(.5+.5*Math.sin(s*.11+Math.sin(x*.6)*2),2);h=(.32+rand(i+401)*.8)*(1-journeyAt(s).canyon*.85)*patch;fit=h*Math.sqrt(oldBank(s,side,Math.abs(x-center(s))-halfWidth(s)));y=groundY(x,s)-.05}
 return [x,y,s,fit,rand(i+251)*6.28]}
 let max=0,sink=0;for(const start of [-70,190,710,1300])for(let i=0;i<14000;i++){const a=sample(i,start,false),c=sample(i,start,true);for(let k=0;k<a.length;k++)max=Math.max(max,Math.abs(a[k]-c[k]))}
 function measure(optimized){const times=[];for(let j=0;j<8;j++){const t=performance.now();for(let i=0;i<14000;i++){const v=sample(i,195,optimized);sink+=v[0]+v[1]+v[3]}if(j>1)times.push(performance.now()-t)}return times.sort((a,b)=>a-b)[Math.floor(times.length/2)]}
 return {max,uncachedMs:measure(false),cachedMs:measure(true),instances:14000,sink};
});assert.equal(result.max,0);assert.ok(Number.isFinite(result.sink));console.log('PASS exact grass rebuild equivalence',result)}finally{await b.close()}
