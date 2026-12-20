/** Two alternating, validated local checkpoints. A failed write never deletes the previous slot. */
export const CHECKPOINT_KEYS=['misty-journey-checkpoint-a-v1','misty-journey-checkpoint-b-v1'] as const;
export type JourneyCheckpoint={version:1;savedAt:number;x:number;s:number;heading:number;distance:number;hour:number};
export type CheckpointRead={checkpoint:JourneyCheckpoint|null;slot:number;damaged:boolean;unavailable:boolean};
const validNumber=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export function validateCheckpoint(v:unknown):v is JourneyCheckpoint{
 if(!v||typeof v!=='object'||Array.isArray(v))return false;
 const p=v as Record<string,unknown>;
 if(p.version!==1||!validNumber(p.savedAt,0,9e15)||!validNumber(p.x,-100,100)||!validNumber(p.s,-1e7,1e7)||!validNumber(p.heading,-Math.PI,Math.PI)||!validNumber(p.distance,0,1e7)||!validNumber(p.hour,0,24))return false;
 const c=Math.sin(p.s*.013)*14+Math.sin(p.s*.032)*4;
 const w=11.5+Math.sin(p.s*.021)*2-2.2*(.5+.5*Math.cos(p.s*.025-1.3))**8;
 return Math.abs(p.x-c)<=w+3;
}
export function readCheckpoint(storage:Storage|null):CheckpointRead{
 if(!storage)return {checkpoint:null,slot:-1,damaged:false,unavailable:true};
 let best:JourneyCheckpoint|null=null,slot=-1,damaged=false;
 try{for(let i=0;i<CHECKPOINT_KEYS.length;i++){const raw=storage.getItem(CHECKPOINT_KEYS[i]);if(raw===null)continue;try{const candidate:unknown=JSON.parse(raw);if(!validateCheckpoint(candidate)){damaged=true;continue}if(!best||candidate.savedAt>best.savedAt){best=candidate;slot=i}}catch{damaged=true}}}catch{return {checkpoint:null,slot:-1,damaged,unavailable:true}}
 return {checkpoint:best,slot,damaged,unavailable:false};
}
export function writeCheckpoint(storage:Storage|null,checkpoint:JourneyCheckpoint):boolean{
 if(!storage||!validateCheckpoint(checkpoint))return false;
 const previous=readCheckpoint(storage);if(previous.unavailable)return false;
 // Several saves can land in the same millisecond, or the system clock can move
 // backwards. Ensure the newly written slot remains the newest on the next read.
 const savedAt=previous.checkpoint?Math.max(checkpoint.savedAt,previous.checkpoint.savedAt+1):checkpoint.savedAt;
 if(!validNumber(savedAt,0,9e15))return false;
 const slot=previous.slot===0?1:0;
 try{storage.setItem(CHECKPOINT_KEYS[slot],JSON.stringify({...checkpoint,savedAt}));return true}catch{return false}
}
