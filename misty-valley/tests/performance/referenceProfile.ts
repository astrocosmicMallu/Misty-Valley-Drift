import {journeyAt} from '../../src/world/journey';
/** Shared deterministic river bathymetry / habitat fields. These approximate
 * connected stream habitats, not a measured sediment or flow simulation. */
export const center=(s:number)=>Math.sin(s*.013)*14+Math.sin(s*.032)*4;
export const halfWidth=(s:number)=>11.5+Math.sin(s*.021)*2-2.2*(.5+.5*Math.cos(s*.025-1.3))**8;
export const rand=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function bedHabitat(x:number,s:number){const u=Math.abs(x-center(s))/halfWidth(s),riffle=(.5+.5*Math.cos(s*.036))**3,pool=(.5+.5*Math.sin(s*.023-1))**3;
 const patch=.5+.5*Math.sin(x*.39+s*.083+Math.sin(s*.027)*2);
 const sand=smooth(.42,.86,u)*(.25+.75*patch)*(1-riffle*.65);
 const moss=smooth(.42,.86,u)*(1-smooth(.92,1,u))*(.5+.5*Math.sin(s*.092+x*.23))*(1-sand*.7);
 return {riffle,pool,sand,moss,u,zone:sand>.34?'sand-margin':moss>.32?'moss-shelf':riffle>.48?'cobble-riffle':pool>.35?'boulder-pool':'gravel-run'};
}
export const groundY=(x:number,s:number)=>{const offset=Math.abs(x-center(s)),hw=halfWidth(s),edge=offset-hw;
 if(edge>=0){const j=journeyAt(s);return .12+edge*.075+Math.sin(x*.24+s*.09)*Math.min(edge*.09,1.6)+Math.max(0,edge-28)*.18+(j.birch*.50+j.canyon*1.9)*Math.max(0,edge-3)**.92;}
 const b=bedHabitat(x,s),u=offset/hw;
 const depth=2.55-b.riffle*.95+b.pool*.55;
 const bar=.19*Math.sin(s*.13+x*.42)*Math.sin(x*.37-s*.052)*(1-u*u);
 return -depth*(1-u**3)+bar;
};
