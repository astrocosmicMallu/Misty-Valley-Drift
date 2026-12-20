import {center,halfWidth} from '../world/riverProfile';
export type Obstacle={x:number;s:number;r:number;kind?:'rock'|'log';top?:number};
export type ImpactKind='rock'|'log'|'bank';
export interface HullState{x:number;s:number;heading:number;vx:number;vs:number;angular:number}
export const HULL_PROBES=[[-.77,.035],[-.62,.14],[-.18,.31],[.42,.40],[1.1,.44],[1.85,.39],[2.55,.30],[3.12,.18],[3.48,.07],[3.61,.04]] as const;
/** Variable-width swept-hull proxy: ten overlapping sections, finite-mass
 * contact impulses and Coulomb-limited tangential friction. Not a mesh solver. */
export function resolveHullContacts(b:HullState,obstacles:readonly Obstacle[],notify:(kind:ImpactKind,closing:number,x:number,s:number)=>void){
 const sn=Math.sin(b.heading),c=Math.cos(b.heading),mass=95,inertia=115;let strongest=0,hitX=b.x,hitS=b.s,kind:ImpactKind='rock',contacts=0;
 const solve=(nx:number,ns:number,penetration:number,l:number,px:number,ps:number,k:ImpactKind)=>{
 if(penetration<=0)return;contacts++;
 // Full geometric projection (no kinetic energy injection from penetration).
 b.x+=nx*(penetration+.0002);b.s+=ns*(penetration+.0002);
 const rx=px-(b.x+sn*.7),rs=ps-(b.s+c*.7),pvx=b.vx+b.angular*rs,pvs=b.vs-b.angular*rx,vn=pvx*nx+pvs*ns;
 if(vn>=0)return;const lever=rs*nx-rx*ns,inv=1/mass+lever*lever/inertia;
 const restitution=k==='bank'?.015:k==='log'?.035:.07;
 const j=-(1+restitution)*vn/inv;
 b.vx+=nx*j/mass;b.vs+=ns*j/mass;b.angular+=lever*j/inertia;
 const tx=-ns,ts=nx,vt=(b.vx+b.angular*rs)*tx+(b.vs-b.angular*rx)*ts,lt=rs*tx-rx*ts;
 const friction=Math.max(-j*.32,Math.min(j*.32,-vt/(1/mass+lt*lt/inertia)));
 b.vx+=tx*friction/mass;b.vs+=ts*friction/mass;b.angular+=lt*friction/inertia;
 if(-vn>strongest){strongest=-vn;hitX=px;hitS=ps;kind=k}
 };
 for(let iteration=0;iteration<4;iteration++)for(const [l,r] of HULL_PROBES){
 let px=b.x+sn*l,ps=b.s+c*l;const c0=center(ps),hw=halfWidth(ps)-.12;
 if(Math.abs(px-c0)+r>hw){const side=Math.sign(px-c0)||1,slope=(center(ps+.2)+side*halfWidth(ps+.2)-center(ps-.2)-side*halfWidth(ps-.2))/.4,mag=Math.hypot(1,slope);solve(-side/mag,side*slope/mag,(Math.abs(px-c0)+r-hw)/mag,l,px+side*r,ps,'bank')}
 for(const o of obstacles){if(o.top!==undefined&&o.top<-.22)continue;px=b.x+sn*l;ps=b.s+c*l;let dx=px-o.x,ds=ps-o.s;const radius=o.r+r;if(Math.abs(dx)>=radius||Math.abs(ds)>=radius)continue;let d=Math.hypot(dx,ds);if(d>=radius)continue;
 if(d<.00001){const speed=Math.hypot(b.vx,b.vs);dx=speed>.01?-b.vx/speed:1;ds=speed>.01?-b.vs/speed:0;d=1;solve(dx,ds,radius,l,px,ps,o.kind||'rock')}else solve(dx/d,ds/d,radius-d,l,o.x+dx/d*o.r,o.s+ds/d*o.r,o.kind||'rock');
 }
 }
 b.angular=Math.max(-1.2,Math.min(1.2,b.angular));if(strongest>.025)notify(kind,strongest,hitX,hitS);return contacts;
}
