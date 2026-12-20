import {center,halfWidth,groundY} from './riverProfile';
export interface FlowObstacle{x:number;s:number;r:number;top?:number;kind?:string}
let nearby:FlowObstacle[]=[];let previous:readonly FlowObstacle[]|undefined;let at=Infinity;
/** A fixed bounded obstacle neighbourhood shared by physics and surface cues. */
export function setCurrentObstacles(obstacles:readonly FlowObstacle[],s:number){if(previous===obstacles&&Math.abs(s-at)<2)return;previous=obstacles;at=s;nearby=obstacles.filter(o=>Math.abs(o.s-s)<42&&(o.top===undefined||o.top>groundY(o.x,o.s)+.15)).sort((a,b)=>Math.abs(a.s-s)-Math.abs(b.s-s)).slice(0,24)}
export function currentObstacleCount(){return nearby.length}
const smooth=(a:number,b:number,x:number)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v)};
/** Reusable cross-section terms for grids that sample many x positions at one s. */
export interface CurrentRow {s:number;center:number;width:number;derivative:number;chute:number;meander:number;eddyS:number;eddySide:number;eddyX:number}
export function prepareCurrentRow(s:number):CurrentRow {
 const c=center(s),width=halfWidth(s),cell=Math.round((s-55)/105),eddyS=55+cell*105,eddySide=cell%2?1:-1;
 return {s,center:c,width,derivative:(center(s+.25)-center(s-.25))/.5,chute:(.5+.5*Math.cos(s*.025-1.3))**8,meander:.10*Math.sin(s*.018),eddyS,eddySide,eddyX:center(eddyS)+eddySide*halfWidth(eddyS)*.66};
}
/** Bounded kinematic vector field. Velocities are world x and downstream s.
 * Not incompressible CFD; vortices and channel jets are authored features. */
export function currentAt(x:number,s:number,t=0){const hw=halfWidth(s),off=x-center(s),u=off/hw;
 const derivative=(center(s+.25)-center(s-.25))/.5;
 const chute=(.5+.5*Math.cos(s*.025-1.3))**8;
 const jet=Math.exp(-(((u-.10*Math.sin(s*.018))/.32)**2))*chute;
 const depth=Math.max(.05,-groundY(x,s)),depthFactor=.88+.15*smooth(.15,2.5,depth);
 let downstream=(.53+.22*(1-Math.min(1,u*u))+jet*1.45)*(1-.62*smooth(.60,.98,Math.abs(u)));
 downstream*=depthFactor;let cross=derivative*downstream;let eddy=0;
 const cell=Math.round((s-55)/105),es=55+cell*105,side=cell%2?1:-1,ex=center(es)+side*halfWidth(es)*.66;
 const dx=x-ex,ds=s-es,r2=(dx/3.2)**2+(ds/9)**2;
 if(r2<8){const e=Math.exp(-r2*1.3);eddy=e;downstream*=1-e*.86;cross+=-side*ds/9*.35*e;downstream+=side*dx/3.2*.48*e}
 cross+=Math.sin(s*.09+x*.4+t*.13)*.015;
 let turbulence=jet*.45;
 // Bounded potential-flow cylinder deflection, then dissipative shedding.
 // Obstacles use circular gameplay footprints, not resolved mesh CFD.
 for(const o of nearby){const ox=x-o.x,os=s-o.s,r=Math.max(.25,o.r),d2=ox*ox+os*os,reach=r*5+3;if(Math.abs(ox)>reach||Math.abs(os)>reach*1.8)continue;
 const top=o.top??.25,submergence=smooth(-.8,.08,top),exposure=.28+.72*submergence;
 const radius=r*(.5+.5*submergence);if(d2<radius*radius&&top>-.08)return {x:0,s:0,speed:0,jet,eddy:0,turbulence:0,kind:'Solid obstacle'};
 const distance=Math.sqrt(Math.max(d2,radius*radius)),nx=ox/Math.max(.001,distance),ns=os/Math.max(.001,distance),ratio=radius*radius/Math.max(radius*radius,d2),radial=cross*nx+downstream*ns;
 cross-=ratio*(2*radial*nx-cross)*exposure;downstream-=ratio*(2*radial*ns-downstream)*exposure;
 const wake=Math.exp(-((ox/(r*.75+Math.max(0,os)*.17))**2))*Math.exp(-Math.max(0,os)/(r*4))*smooth(0,r,os)*exposure;
 const shed=Math.sin(os/(r+.2)*2.2-t*(.45+.15/r));cross+=shed*wake*.11;downstream*=1-wake*.57;
 turbulence=Math.max(turbulence,wake*.85);eddy=Math.max(eddy,wake*.6);
 }
 // Remove any residual inward component from overlapping obstacle fields.
 for(const o of nearby){if((o.top??.2)<-.08)continue;const dx=x-o.x,ds=s-o.s,r=Math.max(.25,o.r);if(Math.abs(dx)>=r*1.15||Math.abs(ds)>=r*1.15)continue;const d=Math.hypot(dx,ds);if(d<r*1.15&&d>.001){const nx=dx/d,ns=ds/d,v=cross*nx+downstream*ns;if(v<0){const w=1-smooth(r,r*1.15,d);cross-=v*nx*w;downstream-=v*ns*w}}}
 const speed=Math.min(2.4,Math.hypot(cross,downstream)),scale=speed/Math.max(.001,Math.hypot(cross,downstream));
 return {x:cross*scale,s:downstream*scale,speed,jet,eddy,turbulence:Math.min(1,turbulence),kind:turbulence>.5?'Obstacle wake':eddy>.25?'Sheltered eddy':jet>.25?'Fast chute':'Bend-following run'};
}

/** Grid specialization: mirrored equations avoid adding row checks and allocations
 * to ordinary per-agent currentAt calls. Keep both paths covered by equivalence tests. */
export function currentAtPrepared(x:number,row:CurrentRow,t=0,ground?:number){const s=row.s,hw=row.width,off=x-row.center,u=off/hw;
 const derivative=row.derivative;
 const chute=row.chute;
 const jet=Math.exp(-(((u-row.meander)/.32)**2))*chute;
 const depth=Math.max(.05,-(ground??groundY(x,s))),depthFactor=.88+.15*smooth(.15,2.5,depth);
 let downstream=(.53+.22*(1-Math.min(1,u*u))+jet*1.45)*(1-.62*smooth(.60,.98,Math.abs(u)));
 downstream*=depthFactor;let cross=derivative*downstream;let eddy=0;
 const es=row.eddyS,side=row.eddySide,ex=row.eddyX;
 const dx=x-ex,ds=s-es,r2=(dx/3.2)**2+(ds/9)**2;
 if(r2<8){const e=Math.exp(-r2*1.3);eddy=e;downstream*=1-e*.86;cross+=-side*ds/9*.35*e;downstream+=side*dx/3.2*.48*e}
 cross+=Math.sin(s*.09+x*.4+t*.13)*.015;
 let turbulence=jet*.45;
 // Bounded potential-flow cylinder deflection, then dissipative shedding.
 // Obstacles use circular gameplay footprints, not resolved mesh CFD.
 for(const o of nearby){const ox=x-o.x,os=s-o.s,r=Math.max(.25,o.r),d2=ox*ox+os*os,reach=r*5+3;if(Math.abs(ox)>reach||Math.abs(os)>reach*1.8)continue;
 const top=o.top??.25,submergence=smooth(-.8,.08,top),exposure=.28+.72*submergence;
 const radius=r*(.5+.5*submergence);if(d2<radius*radius&&top>-.08)return {x:0,s:0,speed:0,jet,eddy:0,turbulence:0,kind:'Solid obstacle'};
 const distance=Math.sqrt(Math.max(d2,radius*radius)),nx=ox/Math.max(.001,distance),ns=os/Math.max(.001,distance),ratio=radius*radius/Math.max(radius*radius,d2),radial=cross*nx+downstream*ns;
 cross-=ratio*(2*radial*nx-cross)*exposure;downstream-=ratio*(2*radial*ns-downstream)*exposure;
 const wake=Math.exp(-((ox/(r*.75+Math.max(0,os)*.17))**2))*Math.exp(-Math.max(0,os)/(r*4))*smooth(0,r,os)*exposure;
 const shed=Math.sin(os/(r+.2)*2.2-t*(.45+.15/r));cross+=shed*wake*.11;downstream*=1-wake*.57;
 turbulence=Math.max(turbulence,wake*.85);eddy=Math.max(eddy,wake*.6);
 }
 // Remove any residual inward component from overlapping obstacle fields.
 for(const o of nearby){if((o.top??.2)<-.08)continue;const dx=x-o.x,ds=s-o.s,r=Math.max(.25,o.r);if(Math.abs(dx)>=r*1.15||Math.abs(ds)>=r*1.15)continue;const d=Math.hypot(dx,ds);if(d<r*1.15&&d>.001){const nx=dx/d,ns=ds/d,v=cross*nx+downstream*ns;if(v<0){const w=1-smooth(r,r*1.15,d);cross-=v*nx*w;downstream-=v*ns*w}}}
 const speed=Math.min(2.4,Math.hypot(cross,downstream)),scale=speed/Math.max(.001,Math.hypot(cross,downstream));
 return {x:cross*scale,s:downstream*scale,speed,jet,eddy,turbulence:Math.min(1,turbulence),kind:turbulence>.5?'Obstacle wake':eddy>.25?'Sheltered eddy':jet>.25?'Fast chute':'Bend-following run'};
}
