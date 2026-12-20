import {WaterCaustics as Before} from './reference/caustics-before';
import {WaterCaustics as After} from '../src/world/caustics';
import {SUN_DIRECTION} from '../src/engine/solar';
SUN_DIRECTION.set(-.3,.8,.45).normalize();
const results:any={};for(const mobile of [true,false]){const out:any={};for(const [name,C] of [['before',Before],['after',After]] as const){const c=new C(mobile) as any;for(let n=0;n<4;n++)c.fill(c.a,n*.125,false);const samples=[];for(let r=0;r<9;r++){const start=performance.now();for(let n=0;n<8;n++)c.fill(c.a,(n+r)*.125,false);samples.push((performance.now()-start)/8)}samples.sort((a,b)=>a-b);out[name]=samples[4]}results[mobile?'mobile':'desktop']=out}(window as any).result=results;
