import * as T from 'three/webgpu';
import {uniform} from 'three/tsl';
export const dayLight=uniform(1),nightLight=uniform(0),solarPower=uniform(1);
export const moonDirection=uniform(new T.Vector3(0,1,0));
export const moonVisibility=uniform(1),lunarIllumination=uniform(.5);
export const moonRadiance=uniform(new T.Color(0,0,0));
export const auroraActivity=uniform(.35);
export const smooth=(a:number,b:number,x:number)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
/** Low-precision lunar orbital elements (Schlyter-style); no terrain occultation,
 * nutation, parallax, eclipses or claim of observatory-grade ephemerides. */
export function lunarPosition(date:Date,latitude:number,longitude:number){
 const r=Math.PI/180,d=(date.getTime()-Date.UTC(1999,11,31))/86400000;
 const N=(125.1228-.0529538083*d)*r,i=5.1454*r,w=(318.0634+.1643573223*d)*r,M=(115.3654+13.0649929509*d)*r,e=.0549;
 let E=M+e*Math.sin(M)*(1+e*Math.cos(M));for(let k=0;k<4;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
 const v=Math.atan2(Math.sqrt(1-e*e)*Math.sin(E),Math.cos(E)-e),u=v+w;
 const x=Math.cos(N)*Math.cos(u)-Math.sin(N)*Math.sin(u)*Math.cos(i),y=Math.sin(N)*Math.cos(u)+Math.cos(N)*Math.sin(u)*Math.cos(i),z=Math.sin(u)*Math.sin(i),ob=(23.4393-3.563e-7*d)*r;
 const ye=y*Math.cos(ob)-z*Math.sin(ob),ze=y*Math.sin(ob)+z*Math.cos(ob),ra=Math.atan2(ye,x),dec=Math.atan2(ze,Math.hypot(x,ye));
 const jd=date.getTime()/86400000+2440587.5,lst=(280.46061837+360.98564736629*(jd-2451545)+longitude)*r,H=lst-ra,lat=latitude*r;
 const east=-Math.cos(dec)*Math.sin(H),up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H),north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(H);
 // Game -Z is east, -X is north (matching solar.ts).
 return new T.Vector3(-north,up,-east).normalize();
}
