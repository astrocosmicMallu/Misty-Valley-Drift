// @ts-nocheck
/** Terminate workers immediately on exit and settle the facade's pending await so
 * its finally path disposes the partially built scene and GPU allocations. */
export function cancellableWorkers(Base, live){
 return class StudioBVHWorker extends Base{
  constructor(){super();this.dead=false;this.rejectJob=null;live.add(this);}
  generate(...args){
   const task=super.generate(...args);
   return Promise.race([task,new Promise((_,reject)=>{this.rejectJob=reject})]).finally(()=>{this.rejectJob=null});
  }
  cancel(){this.rejectJob?.(new Error('Studio BVH build cancelled'));this.dispose();}
  dispose(){if(this.dead)return;this.dead=true;live.delete(this);super.dispose();}
 };
}
