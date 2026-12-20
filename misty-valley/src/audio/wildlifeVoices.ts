import type {Soundscape} from './soundscape';
import type {Wildlife} from '../world/wildlife';
import type {MoreWildlife} from '../world/moreWildlife';

type Kind='deer'|'rabbit'|'boar'|'raven';
type Voice={source:AudioBufferSourceNode;gain:GainNode;pan:StereoPannerNode;pack:'wildlife'|'more'};
/** Calls belong to visible animals, not the ambient loop. No fetching until a pack is active. */
export class WildlifeVoices {
 private buffers=new Map<Kind,AudioBuffer>();private pending=new Set<Kind>();private failed=new Set<Kind>();private voices=new Map<Kind,Voice>();
 private clock=0;private tick=0;private next:Record<Kind,number>={deer:0,rabbit:0,boar:0,raven:8};
 readonly calls:Record<Kind,number>={deer:0,rabbit:0,boar:0,raven:0};
 constructor(private audio:Soundscape){}
 private load(kind:Kind){const ctx=this.audio.ctx;if(!ctx||this.buffers.has(kind)||this.pending.has(kind)||this.failed.has(kind))return;this.pending.add(kind);void fetch(`/assets/audio/wildlife/${kind}.mp3`).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>this.buffers.set(kind,b)).catch(e=>{this.failed.add(kind);console.warn('Optional wildlife sound unavailable:',kind,e)}).finally(()=>this.pending.delete(kind))}
 private stop(kind:Kind){const v=this.voices.get(kind);if(!v)return;this.voices.delete(kind);try{v.source.stop()}catch{}v.source.disconnect();v.gain.disconnect();v.pan.disconnect()}
 private play(kind:Kind,pack:Voice['pack'],x:number,distance:number){const c=this.audio.ctx,master=this.audio.ambienceBus??this.audio.master,buffer=this.buffers.get(kind);if(!c||!master||!buffer||c.state!=='running'||this.voices.has(kind))return;const source=c.createBufferSource(),gain=c.createGain(),pan=c.createStereoPanner();source.buffer=buffer;pan.pan.value=Math.max(-.85,Math.min(.85,x/20));const level=(kind==='raven'?.15:kind==='deer'?.14:kind==='boar'?.12:.09)*Math.max(.12,1-distance/65);const now=c.currentTime;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(level,now+.08);gain.gain.setValueAtTime(level,now+Math.max(.09,buffer.duration-.18));gain.gain.linearRampToValueAtTime(0,now+buffer.duration);source.connect(gain).connect(pan).connect(master);const voice={source,gain,pan,pack};this.voices.set(kind,voice);source.onended=()=>{if(this.voices.get(kind)===voice)this.voices.delete(kind);source.disconnect();gain.disconnect();pan.disconnect()};source.start(now);this.calls[kind]++;this.next[kind]=this.clock+(kind==='raven'?55:kind==='rabbit'?100:75)+Math.random()*40}
 update(dt:number,boatX:number,boatS:number,playing:boolean,wildlife:Wildlife|undefined,more:MoreWildlife|undefined){
  if(!playing||!wildlife?.active){this.stop('deer')}if(!playing||!more?.active){this.stop('rabbit');this.stop('boar');this.stop('raven')}
  if(!playing||!this.audio.ctx||this.audio.ctx.state!=='running')return;
  this.clock+=Math.max(0,Math.min(dt,.25));this.tick+=dt;if(this.tick<.25)return;this.tick=0;
  if(wildlife?.active)this.load('deer');if(more?.active){this.load('rabbit');this.load('boar');this.load('raven')}
  const deer=wildlife?.journalSubjects.deer;if(deer&&deer.state==='alert'&&this.clock>=this.next.deer){const p=deer.position,dx=p.x-boatX,d=Math.hypot(dx,-p.z-boatS);if(d<40)this.play('deer','wildlife',dx,d)}
  if(!more?.active)return;const subjects=more.journalSubjects;for(const a of subjects.animals){if(a.state!=='alert'||this.clock<this.next[a.kind])continue;const dx=a.position.x-boatX,d=Math.hypot(dx,-a.position.z-boatS);if(d<35)this.play(a.kind,'more',dx,d)}
  if(subjects.bird&&this.clock>=this.next.raven){const p=subjects.bird.position,dx=p.x-boatX,d=Math.hypot(dx,-p.z-boatS);if(d<55)this.play('raven','more',dx,d)}
 }
}
