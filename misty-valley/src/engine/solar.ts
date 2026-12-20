import {uniform} from 'three/tsl';
import {Vector3} from 'three/webgpu';
/** NOAA/Meeus geometric solar coordinates plus standard approximate refraction.
 * Fictional scene date/time is explicit, not the user's current location/time.
 * River forward (-Z) is declared east (90° bearing). No terrain-horizon model. */
export function solarPosition(date:Date,latitude:number,longitude:number){
 const rad=Math.PI/180,deg=180/Math.PI;const jd=date.getTime()/86400000+2440587.5,t=(jd-2451545)/36525;
 const l=(280.46646+t*(36000.76983+t*.0003032))%360,m=357.52911+t*(35999.05029-.0001537*t),e=.016708634-t*(.000042037+.0000001267*t);
 const c=Math.sin(m*rad)*(1.914602-t*(.004817+.000014*t))+Math.sin(2*m*rad)*(.019993-.000101*t)+Math.sin(3*m*rad)*.000289;
 const omega=125.04-1934.136*t,lambda=l+c-.00569-.00478*Math.sin(omega*rad);
 const eps=23+(26+(21.448-t*(46.815+t*(.00059-t*.001813)))/60)/60+.00256*Math.cos(omega*rad);
 const dec=Math.asin(Math.sin(eps*rad)*Math.sin(lambda*rad));const y=Math.tan(eps*rad/2)**2;
 const eq=4*deg*(y*Math.sin(2*l*rad)-2*e*Math.sin(m*rad)+4*e*y*Math.sin(m*rad)*Math.cos(2*l*rad)-.5*y*y*Math.sin(4*l*rad)-1.25*e*e*Math.sin(2*m*rad));
 const minutes=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;const h=(((minutes+eq+4*longitude)%1440+1440)%1440/4-180)*rad,lat=latitude*rad;
 const elevation=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(h))*deg;
 const azimuth=(Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))*deg+180)%360;
 const tan=Math.tan(elevation*rad);let refraction=0;if(elevation<85){if(elevation>5)refraction=(58.1/tan-.07/tan**3+.000086/tan**5)/3600;else if(elevation>-.575)refraction=(1735-518.2*elevation+103.4*elevation**2-12.79*elevation**3+.711*elevation**4)/3600;else refraction=-20.774/tan/3600}
 return {elevation,apparentElevation:elevation+refraction,azimuth,declination:dec*deg,equationOfTimeMinutes:eq};
}
export const SCENE_SOLAR={date:'2026-09-22T12:00:00-07:00',latitude:62,longitude:-125,forwardBearing:90,timezone:'UTC-07:00',...solarPosition(new Date('2026-09-22T12:00:00-07:00'),62,-125)};
const az=(SCENE_SOLAR.azimuth-SCENE_SOLAR.forwardBearing)*Math.PI/180,alt=SCENE_SOLAR.apparentElevation*Math.PI/180;
export const SUN_DIRECTION=new Vector3(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt)).normalize();

// Shared live lighting direction: shader and CPU refraction see the same sun.
export const LIVE_SUN=uniform(SUN_DIRECTION);
