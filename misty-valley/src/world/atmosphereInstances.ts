import type {Object3D,Quaternion} from 'three/webgpu';
import {rand,center,halfWidth} from './riverProfile';

// These deterministic seeds do not depend on time, camera or world position.
// Keeping them as JavaScript numbers preserves the original precision.
export type DustSeed={distance:number;lateral:number;height:number;scale:number};
export type MistSeed={distance:number;offset:number;height:number;scaleX:number;scaleY:number};
export const makeDustSeeds=():DustSeed[]=>Array.from({length:160},(_,i)=>({distance:rand(i+2)*150-25,lateral:(rand(i)-.5)*42,height:.4+rand(i+6)*9,scale:.65+rand(i+8)*1.2}));
export const makeMistSeeds=():MistSeed[]=>Array.from({length:24},(_,i)=>({distance:20+rand(i+220)*250,offset:rand(i+111)*4,height:rand(i+44),scaleX:1+rand(i)*1.7,scaleY:.6+rand(i+19)}));
export function setDustPose(o:Object3D,q:Quaternion,seed:DustSeed,i:number,s:number,t:number){const d=seed.distance;o.position.set(center(s+d)+seed.lateral+Math.sin(t*.13+i)*2,seed.height,-s-d+Math.cos(t*.1+i)*2);o.quaternion.copy(q);o.scale.setScalar(seed.scale);o.updateMatrix()}
export function setMistPose(o:Object3D,q:Quaternion,seed:MistSeed,i:number,s:number,t:number,morning:number){const d=seed.distance;o.position.set(center(s+d)+(i%2?1:-1)*(halfWidth(s+d)+seed.offset)*(1-morning*.85)+Math.sin(t*.04+i)*3,.25+seed.height*(.9-morning*.65),-s-d+Math.sin(t*.019+i)*2);o.quaternion.copy(q);o.scale.set(seed.scaleX,seed.scaleY*(1-morning*.70),1);o.updateMatrix()}
