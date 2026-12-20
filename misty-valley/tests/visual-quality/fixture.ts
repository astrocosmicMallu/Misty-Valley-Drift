import {WaterCaustics} from '../../src/world/caustics';
import {WaterCaustics as Reference} from './caustics-reference';
import {LocalWater} from '../../src/world/localWater';
import {CalmWaterField} from '../../src/world/calmWater';
import {setRiverConditions} from '../../src/world/riverConditions';
import {SUN_DIRECTION} from '../../src/engine/solar';
import {Vector4} from 'three/webgpu';
import {graphicsProfile,renderPixelRatio} from '../../src/engine/graphics';
const calm=new CalmWaterField();calm.origin.set(-24,-48);for(let i=0;i<calm.data.length;i+=4)calm.data[i]=(i*13>>>3)%255;
const water=new LocalWater(true);water.update(0,0,0,1,.3,[]);water.impulse(0,0,.2,.5);water.update(0,0,.1,1,.3,[]);
const compare=(a:Uint8Array,b:Uint8Array)=>{let changed=0,max=0,total=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(d)changed++;max=Math.max(max,d);total+=d}return {changed,max,total}};
function run(){const output=[];for(const mobile of [true,false])for(const storm of [false,true]){setRiverConditions(storm?9:0,storm?1:0,0,.6,.8,9);SUN_DIRECTION.set(.3,.6,-.74).normalize();const a=new WaterCaustics(mobile) as any,b=new Reference(mobile) as any;for(const c of [a,b]){c.localSurface=water;c.windDamping=(x:number,z:number)=>1-.84*calm.sampleShelter(x,z);c.origin.value.set(-6,-12);c.boat.set(0,0,1.2,.3);c.events=[new Vector4(-2,-2,.4,1),new Vector4(1,-3,.8,.5)]}const compares=[];for(const t of [1,2.5])for(const local of [false,true]){a.fill(a.a,t,local);b.fill(b.a,t,local);compares.push(compare(a.a.image.data,b.a.image.data))}for(let i=0;i<3;i++){a.fill(a.a,i*.1,true);b.fill(b.a,i*.1,true)}const sample=(c:any)=>{const start=performance.now();for(let i=0;i<6;i++)c.fill(c.a,1+i*.1,true);return (performance.now()-start)/6};const first=sample(b),second=sample(a),third=sample(b),fourth=sample(a);output.push({mobile,storm,compares,referenceMs:(first+third)/2,optimizedMs:(second+fourth)/2})}setRiverConditions(0,0,0,0,1,1);return output}
(window as any).qualityTest={run,profiles:['very-low','low','balanced','high','very-high'].map((tier:any)=>graphicsProfile(tier,true)),ratios:{low1:renderPixelRatio('low',true,1,'preset'),veryLow2:renderPixelRatio('very-low',true,2,'preset'),native:renderPixelRatio('low',true,2,'native'),performance:renderPixelRatio('low',true,2,'performance'),minimum:renderPixelRatio('low',true,2,'minimum')}};
