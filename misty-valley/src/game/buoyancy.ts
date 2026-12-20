/** Shared world-space long-wave displacement used by the raster surface and
 * the four-probe rigid-body spring approximation. This is not a fluid solver. */
import {spectrumHeight} from '../world/waveField';
export function waterHeight(x:number,z:number,t:number){return spectrumHeight(x,z,t,false)}
export class BuoyancyBody{
 surface=waterHeight;
 readonly mass=95;readonly pitchInertia=68;readonly rollInertia=18;
 height=.12;verticalVelocity=0;pitch=0;roll=0;pitchVelocity=0;rollVelocity=0;
 step(x:number,s:number,heading:number,t:number,dt:number,strokeTorque:number,yawTorque:number,bladeLift=0){
 const spring=380,damper=100,g=9.81;let lift=bladeLift,torqueX=0,torqueZ=strokeTorque+yawTorque;
 const c=Math.cos(heading),sn=Math.sin(heading);
 for(const rx of [-.3,.3])for(const rz of [-1.15,1.15]){
  const localZ=rz-.7;const wx=x+c*rx-sn*localZ,wz=-s+sn*rx+c*localZ;
  const pointY=this.height-rz*Math.sin(this.pitch)+rx*Math.sin(this.roll);
  const pointV=this.verticalVelocity-rz*this.pitchVelocity+rx*this.rollVelocity;
  const displacement=this.surface(wx,wz,t)+.12-pointY;
  // Damping opposes motion relative to the moving surface, not the world.
  const waterV=(this.surface(wx,wz,t+.01)-this.surface(wx,wz,t-.01))/.02;
  const force=Math.max(0,this.mass*g/4+spring*displacement-damper*(pointV-waterV));
  lift+=force;torqueX-=rz*(force-this.mass*g/4);torqueZ+=rx*(force-this.mass*g/4);
 }
 this.verticalVelocity+=(lift-this.mass*g)/this.mass*dt;
 this.pitchVelocity+=torqueX/this.pitchInertia*dt;this.rollVelocity+=torqueZ/this.rollInertia*dt;
 this.height+=this.verticalVelocity*dt;this.pitch+=this.pitchVelocity*dt;this.roll+=this.rollVelocity*dt;
 if(Math.abs(this.pitch)>.28){this.pitch=Math.sign(this.pitch)*.28;this.pitchVelocity*=.6}if(Math.abs(this.roll)>.33){this.roll=Math.sign(this.roll)*.33;this.rollVelocity*=.6}
 }
 reset(){this.height=.12;this.verticalVelocity=this.pitch=this.roll=this.pitchVelocity=this.rollVelocity=0}
}
