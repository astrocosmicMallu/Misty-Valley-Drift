/** Shared resolved surface spectrum: [amplitude, kx, kz, angular velocity, phase].
 * World z points upstream. Pure numeric definitions serve raster, caustics,
 * four-probe buoyancy and frozen ray-traced geometry without clock drift. */
export const LONG_WAVES:readonly (readonly number[])[]=[
 [.018,.18,.31,-.38,.7],[.009,.62,.29,.55,0],[.003,0,1.7,-.9,0]
];
const k=2*Math.PI/6;
export const SHORT_WAVES:readonly (readonly number[])[]=[
 [.014,4*k,3*k,-.9,0],[.010,-3*k,7*k,-1.3,0],[.006,9*k,-5*k,1.9,0]
];
export const SURFACE_WAVES=[...LONG_WAVES,...SHORT_WAVES];
export function spectrumHeight(x:number,z:number,t:number,short=true){let h=0;for(const w of short?SURFACE_WAVES:LONG_WAVES)h+=w[0]*Math.sin(x*w[1]+z*w[2]+t*w[3]+w[4]);return h}
export function spectrumSlope(x:number,z:number,t:number,short=true){let dx=0,dz=0;for(const w of short?SURFACE_WAVES:LONG_WAVES){const c=w[0]*Math.cos(x*w[1]+z*w[2]+t*w[3]+w[4]);dx+=c*w[1];dz+=c*w[2]}return {x:dx,z:dz}}
