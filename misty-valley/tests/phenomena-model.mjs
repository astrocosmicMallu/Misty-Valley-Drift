import fs from 'node:fs';import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
execFileSync('./node_modules/.bin/tsc',['src/world/phenomenaModel.ts','--outDir','/home/user/phenomena-model-test','--module','esnext','--target','es2022','--skipLibCheck','--ignoreConfig']);
const code=fs.readFileSync('/home/user/phenomena-model-test/phenomenaModel.js','utf8');
const {eligibility,OccurrenceModel,eventRules,showerAt}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const base={day:183,latitude:62,sun:-10,moon:10,phase:.8,coverage:.1,cirrus:.4,humidity:.45,temperature:-20,stratosphere:186,mesopause:142,ice:.95,alignment:.95,wind:2,geomagnetic:.7};
const report={eligibility:{},rates:eventRules,encounters:{}};
for(const [name,c] of Object.entries({summer:base,winter:{...base,day:15},day:{...base,sun:25},southernArc:{...base,latitude:50,sun:65},overcast:{...base,coverage:1},warmPillar:{...base,temperature:8},warmStratosphere:{...base,day:15,stratosphere:210}}))report.eligibility[name]=eligibility(c);
assert.equal(report.eligibility.summer.arc,0);assert.ok(report.eligibility.southernArc.arc>0);assert.ok(report.eligibility.summer.noctilucent>.1);assert.ok(report.eligibility.winter.nacreous>.1);assert.equal(report.eligibility.day.aurora,0);assert.equal(report.eligibility.overcast.nacreous,0);assert.equal(report.eligibility.warmPillar.pillar,0);assert.equal(report.eligibility.warmStratosphere.nacreous,0);
assert.ok(showerAt(224).weight>.99);assert.ok(showerAt(265).weight<.001);
// Identical fully eligible inputs isolate occurrence hazards, not weather bias.
for(const [name,c] of Object.entries({summer:base,winter:{...base,day:15},night:{...base,day:224,sun:-20},arc:{...base,latitude:50,sun:65},belt:{...base,sun:-3}})){
 const m=new OccurrenceModel(81644);let maxStep=0,prev={...m.strengths};for(let t=1;t<=3600*100;t+=2){m.update(t,c);for(const k in prev){maxStep=Math.max(maxStep,Math.abs(m.strengths[k]-prev[k]));prev[k]=m.strengths[k];assert.ok(m.strengths[k]>=0&&m.strengths[k]<=1)}}report.encounters[name]={counts:m.counts,maxStep};
}
assert.ok(report.encounters.night.counts.aurora>report.encounters.winter.counts.nacreous);assert.ok(eventRules.nacreous.rate<eventRules.arc.rate&&eventRules.arc.rate<eventRules.noctilucent.rate);
// A long eligible polar-winter run proves the exceptional event isn't a dead branch.
const polar=new OccurrenceModel(731);const polarWinter={...base,latitude:70,day:15,sun:-6,moon:-10,temperature:0};for(let t=0;t<=3600*2000;t+=20)polar.update(t,polarWinter);report.extremeRarity={eligibleHours:2000,nacreousEncounters:polar.counts.nacreous};assert.ok(polar.counts.nacreous>0&&polar.counts.nacreous<30);
const deterministicA=new OccurrenceModel(100),deterministicB=new OccurrenceModel(100);for(let t=0;t<10000;t+=2){deterministicA.update(t,base);deterministicB.update(t,base)}assert.deepEqual(deterministicA.counts,deterministicB.counts);
fs.writeFileSync('tests/phenomena-model-report.json',JSON.stringify(report,null,2));console.log('PASS eligibility, rarity ordering, seasonal exclusion, bounded intensity, seeded replay',JSON.stringify(report.encounters));
