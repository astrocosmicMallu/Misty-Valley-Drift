import fs from 'node:fs';import assert from 'node:assert/strict';
const text=fs.readFileSync('src/world/optionalRiverPack.ts','utf8'),a=text.indexOf(' sample(dt:number)'),b=text.indexOf('\n private disposePrepared',a),method=text.slice(a,b).replace('sample(dt:number)','sample(dt)');
const Guard=new Function(`return class {constructor(){this.enabled=false;this.busy=false;this.baseline=0;this.baselineSamples=0;this.warmup=0;this.sampleDuration=0;this.samples=0;this.slowWindows=0;this.status={value:''}}setEnabled(value){this.enabled=value}${method}}`)();
const make=()=>{const g=new Guard;for(let i=0;i<300;i++)g.sample(1/60);g.enabled=true;return g};
const fast=make();for(let i=0;i<1800;i++)fast.sample(1/60);assert.ok(fast.enabled);
const slow=make();for(let i=0;i<900;i++)slow.sample(.1);assert.equal(slow.enabled,false);assert.match(slow.status.value,/Performance guard/);
const verySlow=make();for(let i=0;i<60;i++)verySlow.sample(.5);assert.equal(verySlow.enabled,false,'Persistent 2 FPS is not mistaken for isolated shader stalls');
const busy=make();busy.busy=true;for(let i=0;i<900;i++)busy.sample(.1);assert.ok(busy.enabled);
console.log('PASS optional pack performance guard: stable, sustained slow, 2 FPS and installation cases');
