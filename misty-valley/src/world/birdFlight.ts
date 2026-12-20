/** Short observed flights separated by quiet absences; no invented landing rig. */
export class BirdFlight {
 private remaining=5+Math.random()*8;private flying=false;
 update(dt:number,weather=0){if(weather>.5){if(this.flying){this.flying=false;this.remaining=18+Math.random()*18}return {flying:false,started:false}}this.remaining-=Math.max(0,Math.min(.1,dt));let started=false;if(this.remaining<=0){this.flying=!this.flying;if(this.flying){this.remaining=9+Math.random()*9;started=true}else this.remaining=45+Math.random()*70}return {flying:this.flying,started}}
 reset(){this.flying=false;this.remaining=5+Math.random()*8}
}
