import {currentAt,currentAtPrepared,type CurrentRow} from './current';
/** Shared, bounded environmental state. Coordinates use world x and downstream s
 * (rendered world z = -s). This is an authored approximation, not CFD. */
export const riverConditions={storm:0,rain:0,fog:0,windX:1,windZ:0,windSpeed:0};
export function setRiverConditions(wind:number,rain:number,fog:number,x:number,z:number,speed:number){
 const c=riverConditions;c.storm=Math.max(0,Math.min(1,wind));c.rain=Math.max(0,Math.min(1,rain));c.fog=Math.max(0,Math.min(1,fog));const n=Math.hypot(x,z);if(n>1e-6){c.windX=x/n;c.windZ=z/n}c.windSpeed=Math.max(0,Math.min(25,speed));
}
// Two long, wind-aligned waves resolve on the actual water mesh and buoyancy
// probes. Their vertical and horizontal orbital velocities share the phase.
export const STORM_WAVES=[[.085,1.15,-1.55,0],[.035,2.05,-2.25,1.4]] as const;
export function stormWave(x:number,z:number,t:number){const c=riverConditions;if(c.storm<=0)return {height:0,vx:0,vz:0,vy:0};let height=0,vx=0,vz=0,vy=0;for(const [a,k,w,p] of STORM_WAVES){const phase=(x*c.windX+z*c.windZ)*k+t*w+p,amplitude=a*c.storm; height+=amplitude*Math.sin(phase);vy+=amplitude*w*Math.cos(phase);const u=-amplitude*w*Math.sin(phase);vx+=c.windX*u;vz+=c.windZ*u}return {height,vx,vz,vy}}
/** Surface transport is shared by hull, blade, leaves and local foam. The
 * orbital component oscillates; wind-driven surface drift is deliberately small. */
export function waterVelocityAt(x:number,s:number,t:number,row?:CurrentRow,ground?:number){const f=row?currentAtPrepared(x,row,t,ground):currentAt(x,s,t),c=riverConditions;if(c.storm<=0||f.kind==='Solid obstacle')return {...f,vertical:0};const w=stormWave(x,-s,t),gust=.75+.25*Math.sin(t*.53-x*.035+s*.02);const drift=c.storm*Math.min(0.22,c.windSpeed*.014)*gust;const vx=f.x+w.vx+c.windX*drift,vs=f.s-w.vz-c.windZ*drift;return {...f,x:vx,s:vs,vertical:w.vy,speed:Math.hypot(vx,vs),turbulence:Math.min(1,f.turbulence+c.storm*.17)} }
