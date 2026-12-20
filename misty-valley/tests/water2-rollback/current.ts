import {center,halfWidth} from './riverProfile';
const smooth=(a:number,b:number,x:number)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v)};
/** Bounded kinematic vector field. Velocities are world x and downstream s.
 * Not incompressible CFD; vortices and channel jets are authored features. */
export function currentAt(x:number,s:number,t=0){const hw=halfWidth(s),off=x-center(s),u=off/hw;
 const derivative=(center(s+.25)-center(s-.25))/.5;
 const chute=(.5+.5*Math.cos(s*.025-1.3))**8;
 const jet=Math.exp(-(((u-.10*Math.sin(s*.018))/.32)**2))*chute;
 let downstream=(.53+.22*(1-Math.min(1,u*u))+jet*.95)*(1-.62*smooth(.60,.98,Math.abs(u)));
 let cross=derivative*downstream;let eddy=0;
 const cell=Math.round((s-55)/105),es=55+cell*105,side=cell%2?1:-1,ex=center(es)+side*halfWidth(es)*.66;
 const dx=x-ex,ds=s-es,r2=(dx/3.2)**2+(ds/9)**2;
 if(r2<8){const e=Math.exp(-r2*1.3);eddy=e;downstream*=1-e*.86;cross+=-side*ds/9*.35*e;downstream+=side*dx/3.2*.48*e}
 cross+=Math.sin(s*.09+x*.4+t*.13)*.015;
 return {x:cross,s:downstream,speed:Math.hypot(cross,downstream),jet,eddy,kind:eddy>.25?'Sheltered eddy':jet>.25?'Fast chute':'Bend-following run'};
}
