import type {Soundscape} from './soundscape';
/** Quiet rain fallback only if the field-recorded details are unavailable. */
export class RainFallback {
 private source:AudioBufferSourceNode|null=null;private gain:GainNode|null=null;private tick=0;
 constructor(private audio:Soundscape){}
 update(dt:number,rain:number,recorded:boolean){const c=this.audio.ctx,master=this.audio.ambienceBus??this.audio.master;if(!c||!master||c.state!=='running')return;this.tick+=dt;if(this.tick<.35)return;this.tick=0;if(!this.source&&rain>.02&&!recorded){const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*.3;const src=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();filter.type='bandpass';filter.frequency.value=2400;filter.Q.value=.5;g.gain.value=0;src.buffer=b;src.loop=true;src.connect(filter).connect(g).connect(master);src.start();this.source=src;this.gain=g}this.gain?.gain.setTargetAtTime(recorded?0:Math.max(0,rain)*.12,c.currentTime,.8)}
}
