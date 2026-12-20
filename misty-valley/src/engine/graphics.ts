export type GraphicsTier='very-low'|'low'|'balanced'|'high'|'very-high';
export type GraphicsChoice=GraphicsTier|'auto';
export const graphicsChoices:GraphicsChoice[]=['auto','very-low','low','balanced','high','very-high'];
export const tierLabels:Record<GraphicsTier,string>={'very-low':'Very Low',low:'Low',balanced:'Medium',high:'High','very-high':'Very High'};
export function readGraphicsChoice():GraphicsChoice{try{const value=localStorage.getItem('misty-valley-graphics');if(graphicsChoices.includes(value as GraphicsChoice))return value as GraphicsChoice}catch{}return 'auto'}
export function persistGraphicsChoice(value:GraphicsChoice){try{localStorage.setItem('misty-valley-graphics',value)}catch{}}
/** Auto's starting tier: low on phones and small-CPU/low-memory devices so the
 * first frames stay smooth. Explicit choices are never overridden, and Auto
 * still steps up when the device proves itself fast. */
export function autoStartTier(mobile:boolean):GraphicsTier{try{const cores=navigator.hardwareConcurrency||8,mem=(navigator as unknown as {deviceMemory?:number}).deviceMemory||8;if(mobile||cores<=4||mem<=4)return 'low'}catch{}return 'balanced'}
export type ResolutionChoice='preset'|'native'|'performance'|'minimum';
export function readResolutionChoice():ResolutionChoice{try{const v=localStorage.getItem('misty-render-resolution');if(v==='native'||v==='performance'||v==='minimum'||v==='preset')return v}catch{}return 'preset'}
export function persistResolutionChoice(v:ResolutionChoice){try{localStorage.setItem('misty-render-resolution',v)}catch{}}
/** Preset caps low tiers at one drawing pixel per CSS pixel. Native is the
 * physical device pixel ratio; Performance is an explicit opt-in fallback. */
export function renderPixelRatio(tier:GraphicsTier,mobile:boolean,dpr:number,choice:ResolutionChoice){const device=Number.isFinite(dpr)&&dpr>0?dpr:1;if(choice==='native')return device;if(choice==='minimum')return Math.min(device,.55);if(choice==='performance')return Math.min(device,.75);return Math.min(device,graphicsProfile(tier,mobile).pixelRatio)}
export function graphicsProfile(tier:GraphicsTier,mobile:boolean){
 const index=(['very-low','low','balanced','high','very-high'] as GraphicsTier[]).indexOf(tier);
 return {tier,detail:index>=3,pixelRatio:[1,1,1,mobile?1.25:1.5,mobile?1.5:2][index],shadow:[256,512,1024,mobile?1024:1536,mobile?1024:2048][index],reflection:[.65,.68,.70,mobile?.72:.78,mobile?.75:.85][index],ao:index>=3,bloom:index>=3,rays:true,rayScale:[.105,.15,.18,.25,mobile?.25:.4][index],raySteps:[10,14,20,32,mobile?32:72][index]};
}
export class AdaptiveGraphics{
 tier:GraphicsTier;private age=0;private duration=0;private samples=0;private cooldown=0;private fastWindows=0;
 constructor(private mobile:boolean){this.tier='balanced'}
 reset(tier=this.tier){this.tier=tier;this.age=0;this.duration=0;this.samples=0;this.cooldown=0;this.fastWindows=0}
 /** Auto only: include long visible-frame stalls, capped to avoid a single
  * pause dominating the average. Three slow samples can trigger a reduction;
  * fast upgrades still require two five-second windows and a cooldown. */
 sample(dt:number):GraphicsTier|null{if(!Number.isFinite(dt)||dt<=0)return null;dt=Math.min(dt,2);this.age+=dt;if(this.age<6)return null;if(this.cooldown>0){this.cooldown-=dt;return null}this.duration+=dt;this.samples++;if(this.duration<5||this.samples<3)return null;const fps=this.samples/this.duration;this.duration=0;this.samples=0;const tiers:GraphicsTier[]=['very-low','low','balanced','high','very-high'];let i=tiers.indexOf(this.tier),next=i;if(fps<27){this.fastWindows=0;next=Math.max(0,i-1)}else if(fps>55){this.fastWindows++;if(this.fastWindows>=2)next=Math.min(this.mobile?2:3,i+1)}else this.fastWindows=0;if(next===i)return null;this.tier=tiers[next];this.cooldown=15;this.fastWindows=0;return this.tier}
}
