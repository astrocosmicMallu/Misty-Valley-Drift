/** Count rendered frames over wall time; no timer or extra animation loop. */
export class FpsMeter{
 private start:number|null=null;private frames=0;
 reset(){this.start=null;this.frames=0}
 sample(now:number):number|null{if(!Number.isFinite(now))return null;if(this.start===null||now<this.start){this.start=now;this.frames=1;return null}const elapsed=now-this.start;if(elapsed>=1000){const fps=Math.round(this.frames*1000/elapsed);this.start=now;this.frames=1;return fps}this.frames++;return null}
}
