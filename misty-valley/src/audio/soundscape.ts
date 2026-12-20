import {MenuMusic} from './menuMusic';
import {wildlifeActivity,type AcousticConditions} from './wildlifeModel';
import {forestWind} from '../world/forestWind';
import {ObstacleAudio} from './obstacles';
/** Field-recorded birds, river, water and wind/rustling. No synthesised chirps.
 * Recordings are credited in assets/CREDITS.md; splash is edited water, not a
 * claimed location-specific paddle recording. All URLs are local. */
export class Soundscape{
 obstacles:ObstacleAudio|null=null;ctx:AudioContext|null=null;master:GainNode|null=null;ambienceBus:GainNode|null=null;effectsBus:GainNode|null=null;ambienceVolume=1;effectsVolume=1;musicVolume=.45;pauseOnUnfocus=true;muted=false;volume=.75;loaded=false;error='';contactCount=0;
 constructor(){try{const v=localStorage.getItem('misty-volume');if(v!==null&&Number.isFinite(Number(v)))this.volume=Math.max(0,Math.min(1,Number(v)));this.muted=localStorage.getItem('misty-muted')==='true';this.pauseOnUnfocus=localStorage.getItem('misty-pause-unfocused')!=='off';const music=localStorage.getItem('misty-music-volume');if(music!==null&&Number.isFinite(Number(music)))this.musicVolume=Math.max(0,Math.min(1,Number(music)));for(const kind of ['ambience','effects'] as const){const raw=localStorage.getItem('misty-'+kind+'-volume');if(raw!==null&&Number.isFinite(Number(raw)))this[kind==='ambience'?'ambienceVolume':'effectsVolume']=Math.max(0,Math.min(1,Number(raw)))}}catch{/* Storage is optional. */}}
 private saveAudio(){try{localStorage.setItem('misty-volume',String(this.volume));localStorage.setItem('misty-pause-unfocused',this.pauseOnUnfocus?'on':'off');localStorage.setItem('misty-music-volume',String(this.musicVolume));localStorage.setItem('misty-muted',String(this.muted));localStorage.setItem('misty-ambience-volume',String(this.ambienceVolume));localStorage.setItem('misty-effects-volume',String(this.effectsVolume))}catch{/* Settings remain active for this session. */}}
 setPauseOnUnfocus(value:boolean){this.pauseOnUnfocus=value;this.saveAudio()}
 setVolume(value:number){this.volume=Math.max(0,Math.min(1,Number.isFinite(value)?value:.75));if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.05);this.saveAudio()}
 setChannelVolume(kind:'ambience'|'effects',value:number){const n=Math.max(0,Math.min(1,Number.isFinite(value)?value:1));this[kind==='ambience'?'ambienceVolume':'effectsVolume']=n;const bus=kind==='ambience'?this.ambienceBus:this.effectsBus;if(this.ctx&&bus)bus.gain.setTargetAtTime(n,this.ctx.currentTime,.05);this.saveAudio()}
 setMuted(value:boolean){this.muted=value;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.05);this.saveAudio()}
 environment:AcousticConditions={sun:10,hour:9,day:265,temperature:4,humidity:.6,wind:3,habitat:1};wildlifeCalls={crickets:0,frogs:0,deer:0};private wildlifeSources=new Map<string,{source:AudioBufferSourceNode;gain:GainNode;activity:number}>();private lastEventTime=0;private nextWildlife={crickets:0,frogs:0,deer:0};
 birdDisturbances=0;private birdQuietUntil=0;private lastBirdDisturbance=-Infinity;
 auditionMode='natural';private echo:DelayNode|null=null;
 get acousticActivity(){const c={...this.environment};switch(this.auditionMode){case 'dawn':Object.assign(c,{sun:3,hour:6,temperature:12,wind:1,habitat:1});break;case 'noon':Object.assign(c,{sun:50,hour:12,temperature:16,wind:1,habitat:1});break;case 'dusk':Object.assign(c,{sun:2,hour:19,temperature:12,wind:1,habitat:1});break;case 'night':Object.assign(c,{sun:-12,hour:23,day:205,temperature:18,wind:1,habitat:1});break;case 'frogs':Object.assign(c,{sun:-2,hour:20,day:145,temperature:11,humidity:.8,wind:1,habitat:1});break;case 'deer':Object.assign(c,{sun:0,hour:19,day:265,temperature:8,wind:1,habitat:1});break;}return wildlifeActivity(c)}
 async audition(mode:string){this.auditionMode=mode;await this.unlock();if(this.auditionMode!==mode)return;if(mode==='night'||mode==='frogs'||mode==='deer'){const kind=mode==='night'?'crickets':mode;if(this.buffers.has(kind)&&!this.wildlifeSources.has(kind))this.playWildlife(kind,1)}}
 private loading:Promise<void>|null=null;private buffers=new Map<string,AudioBuffer>();private river:GainNode|null=null;private hull:GainNode|null=null;private birdPan:StereoPannerNode|null=null;private wind:GainNode|null=null;private timer=0;birdCalls=[0,0,0];lapEvents=0;birdDistances=[{name:'near',gain:.46,lowpass:10000},{name:'middle',gain:.20,lowpass:4600},{name:'far',gain:.085,lowpass:2300}];
 private musicWanted=false;private menuMusic:MenuMusic|null=null;private musicBus:GainNode|null=null;
 private ensureContext(){
 if(!this.ctx){const boot=(window as unknown as {mistyBootAudio?:AudioContext}).mistyBootAudio;const c=this.ctx=boot&&boot.state!=='closed'?boot:new AudioContext();const master=this.master=c.createGain();master.gain.value=this.muted?0:this.volume;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-10;limiter.ratio.value=4;master.connect(limiter).connect(c.destination);this.ambienceBus=c.createGain();this.ambienceBus.gain.value=this.ambienceVolume;this.ambienceBus.connect(master);this.effectsBus=c.createGain();this.effectsBus.gain.value=this.effectsVolume;this.effectsBus.connect(master);this.musicBus=c.createGain();this.musicBus.gain.value=this.musicVolume;this.musicBus.connect(master)}
 return this.ctx;
 }
 /** Called only during a menu gesture; does not start ambient recordings. */
 primeInterfaceAudio(){try{const c=this.ensureContext();if(c.state==='suspended')void c.resume().catch(()=>{})}catch{/* Sound is optional. */}}
 setMusicVolume(value:number){this.musicVolume=Math.max(0,Math.min(1,Number.isFinite(value)?value:.45));if(this.ctx&&this.musicBus)this.musicBus.gain.setTargetAtTime(this.musicVolume,this.ctx.currentTime,.05);this.saveAudio()}
 async startMenuMusic(){this.musicWanted=true;const c=this.ensureContext();await c.resume();if(!this.musicWanted)return;if(!this.menuMusic)this.menuMusic=new MenuMusic(c,this.musicBus!);await this.menuMusic.start()}
 get menuMusicStatus(){return this.menuMusic?.status??'idle'}
 stopMenuMusic(){this.musicWanted=false;this.menuMusic?.stop()}
 async unlock(){
 const c=this.ensureContext();
 if(!this.echo){const echo=this.echo=c.createDelay(.8);echo.delayTime.value=.24;const filter=c.createBiquadFilter(),gain=c.createGain();filter.type='lowpass';filter.frequency.value=1300;gain.gain.value=.10;echo.connect(filter).connect(gain).connect(this.ambienceBus!);}
 if(!this.obstacles)this.obstacles=new ObstacleAudio(c,this.effectsBus!);await c.resume();if(this.loading)return this.loading;if(this.loaded)return;
 this.loading=this.load();return this.loading;
 }
 private async load(){try{const c=this.ctx!;await Promise.all(['river','birds','splash','wind-leaves'].map(async name=>{const response=await fetch(`/assets/audio/${name}.mp3`);if(!response.ok)throw new Error(`${name}: HTTP ${response.status}`);this.buffers.set(name,await c.decodeAudioData(await response.arrayBuffer()))}));
 await Promise.allSettled(['crickets','frogs','deer'].map(async name=>{const response=await fetch(`/assets/audio/${name}.mp3`);if(!response.ok)throw new Error(name);this.buffers.set(name,await c.decodeAudioData(await response.arrayBuffer()))}));
 const river=this.river=c.createGain();river.gain.value=.23;river.connect(this.ambienceBus!);
 const pan=this.birdPan=c.createStereoPanner();pan.connect(this.ambienceBus!);
 const hull=this.hull=c.createGain();hull.gain.value=0;const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1800;hull.connect(filter).connect(this.effectsBus!);
 const wind=this.wind=c.createGain();wind.gain.value=.14;wind.connect(this.ambienceBus!);
 const layers=[{name:'wind-leaves',bus:wind,rate:1,next:c.currentTime+.1},{name:'river',bus:river,rate:1,next:c.currentTime+.05},{name:'river',bus:hull,rate:1.14,next:c.currentTime+.1}];
 const schedule=()=>{for(const layer of layers){const b=this.buffers.get(layer.name)!;const duration=b.duration/layer.rate;while(layer.next<c.currentTime+3){const src=c.createBufferSource();src.buffer=b;src.playbackRate.value=layer.rate;const env=c.createGain(),start=Math.max(layer.next,c.currentTime+.01);env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(1,start+1);env.gain.setValueAtTime(1,start+Math.max(1,duration-2));env.gain.linearRampToValueAtTime(0,start+duration);src.connect(env).connect(layer.bus);src.start(start);src.stop(start+duration);src.onended=()=>{src.disconnect();env.disconnect()};layer.next=start+duration-2}}};
 const nextBird=[c.currentTime+.8,c.currentTime+2.6,c.currentTime+4.1];let nextLap=c.currentTime+1.5;
 // Choose energetic recorded passages, independently scheduled at three distances.
 const birdBuffer=this.buffers.get('birds')!,pcm=birdBuffer.getChannelData(0),candidates:{at:number,energy:number}[]=[];
 for(let sec=1;sec<birdBuffer.duration-3;sec+=1.5){let energy=0;for(let j=0;j<birdBuffer.sampleRate;j+=16){const v=pcm[Math.floor(sec*birdBuffer.sampleRate)+j]||0;energy+=v*v}candidates.push({at:Math.max(0,sec-.35),energy})}candidates.sort((a,b)=>b.energy-a.energy);const passages=candidates.slice(0,8);
 const events=()=>{if(c.state!=='running')return;schedule();const activity=this.acousticActivity;const dt=Math.min(.5,Math.max(0,c.currentTime-this.lastEventTime));this.lastEventTime=c.currentTime;this.scheduleWildlife(dt);for(let distance=0;distance<3;distance++)if(c.currentTime>=nextBird[distance]&&Math.random()<1-Math.exp(-activity.rates.birds*(c.currentTime<this.birdQuietUntil?.18:1)*dt/60*[.5,.3,.2][distance])){const config=this.birdDistances[distance];const src=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter(),pan=c.createStereoPanner();src.buffer=birdBuffer;filter.type='lowpass';filter.frequency.value=config.lowpass;pan.pan.value=(distance===1?-.6:.6)+(Math.random()-.5)*.4;const now=c.currentTime,duration=2.4;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(config.gain*(.45+.55*activity.birds),now+.1);gain.gain.setValueAtTime(config.gain*(.45+.55*activity.birds),now+duration-.45);gain.gain.linearRampToValueAtTime(0,now+duration);src.connect(filter).connect(gain).connect(pan).connect(this.ambienceBus!);const offset=passages[(this.birdCalls[distance]*3+distance)%passages.length]?.at||1;src.start(now,offset,duration);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();pan.disconnect()};this.birdCalls[distance]++;nextBird[distance]=now+7+distance*3+Math.random()*7}
 if(c.currentTime>=nextLap){const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),pan=c.createStereoPanner();const buffer=this.buffers.get('splash')!;src.buffer=buffer;src.playbackRate.value=.78+Math.random()*.15;filter.type='lowpass';filter.frequency.value=1550;pan.pan.value=Math.random()>.5?.75:-.75;const now=c.currentTime;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.12,now+.15);gain.gain.exponentialRampToValueAtTime(.001,now+1.6);src.connect(filter).connect(gain).connect(pan).connect(this.ambienceBus!);src.start(now,0,Math.min(buffer.duration,1.6));src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();pan.disconnect()};this.lapEvents++;nextLap=now+3.5+Math.random()*4}}
 this.loaded=true;events();this.timer=window.setInterval(events,250);
 }catch(e){this.error=String(e);console.warn('Local sound recordings could not load:',e)}finally{this.loading=null}}
 private scheduleWildlife(dt:number){
 const c=this.ctx!,now=c.currentTime,activity=this.acousticActivity;
 for(const kind of ['crickets','frogs','deer'] as const){
  const current=this.wildlifeSources.get(kind),level=activity[kind];
  if(current){current.gain.gain.setTargetAtTime(level>.015?current.activity*Math.min(1,level/.3):0,now,kind==='crickets'?2:1);continue;}
  if(level<.015||now<this.nextWildlife[kind]||!this.buffers.has(kind)||Math.random()>=1-Math.exp(-activity.rates[kind]*dt/60))continue;
  this.playWildlife(kind,level);
 }
 }
 private playWildlife(kind:'crickets'|'frogs'|'deer',level:number){
 const c=this.ctx!,buffer=this.buffers.get(kind)!,now=c.currentTime;
 const source=c.createBufferSource(),gain=c.createGain(),fade=c.createGain(),filter=c.createBiquadFilter(),pan=c.createStereoPanner();source.buffer=buffer;
 // No large pitch shifts: these remain recorded animals, not synthetic species.
 source.playbackRate.value=.98+Math.random()*.04;
 const duration=kind==='crickets'?10+Math.random()*8:Math.min(buffer.duration/source.playbackRate.value,kind==='deer'?6.2:3.5+Math.random()*2);
 const peak=(kind==='crickets'?.22:kind==='frogs'?.13:.12)*(.7+Math.random()*.3);
 gain.gain.value=peak*Math.min(1,level/.3);fade.gain.setValueAtTime(0,now);fade.gain.linearRampToValueAtTime(1,now+Math.min(1.5,duration*.18));fade.gain.setValueAtTime(1,now+duration-Math.min(1.8,duration*.2));fade.gain.linearRampToValueAtTime(0,now+duration);
 filter.type='lowpass';filter.frequency.value=kind==='deer'?1800:kind==='frogs'?3800:8500;pan.pan.value=(Math.random()<.5?-1:1)*(.3+Math.random()*.6);
 source.connect(filter).connect(gain).connect(fade).connect(pan).connect(this.ambienceBus!);if(this.echo&&kind!=='crickets')pan.connect(this.echo);
 const offset=kind==='crickets'?Math.random()*Math.max(0,buffer.duration-duration*source.playbackRate.value):0;
 source.start(now,offset);source.stop(now+duration);this.wildlifeSources.set(kind,{source,gain,activity:peak});this.wildlifeCalls[kind]++;
 this.nextWildlife[kind]=now+duration+(kind==='deer'?90+Math.random()*150:kind==='frogs'?25+Math.random()*55:5+Math.random()*13);
 source.onended=()=>{source.disconnect();gain.disconnect();fade.disconnect();filter.disconnect();pan.disconnect();this.wildlifeSources.delete(kind)};
 }
 /** A nearby splash briefly startles the existing generic bird chorus. The short
  * recorded response is not attributed to a particular species. */
 disturbBirds(side:number,strength=1){const c=this.ctx,master=this.ambienceBus,buffer=this.buffers.get('birds');if(!c||!master||!buffer||!this.loaded||c.state!=='running'||strength<.2||c.currentTime-this.lastBirdDisturbance<8)return;const now=c.currentTime;this.lastBirdDisturbance=now;this.birdQuietUntil=now+7;this.birdDisturbances++;const src=c.createBufferSource(),gain=c.createGain(),pan=c.createStereoPanner();src.buffer=buffer;pan.pan.value=-side*.55;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.10*Math.min(1,strength),now+.08);gain.gain.exponentialRampToValueAtTime(.0001,now+1.35);src.connect(gain).connect(pan).connect(master);src.start(now,Math.min(1,Math.max(0,buffer.duration-1.4)),Math.min(1.4,buffer.duration));src.onended=()=>{src.disconnect();gain.disconnect();pan.disconnect()}}
 splash(side:number,exit=false,strength=1){if(!this.ctx||!this.master||!this.loaded||this.ctx.state!=='running')return;const c=this.ctx,b=this.buffers.get('splash')!;const source=c.createBufferSource();source.buffer=b;source.playbackRate.value=exit?1.25: .9+Math.random()*.15;const gain=c.createGain(),pan=c.createStereoPanner(),filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=exit?4400:3300;pan.pan.value=-side*.72;const now=c.currentTime,duration=exit?.36:.9;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime((exit?.2:.72)*Math.min(1.4,Math.max(.2,strength)),now+.015);gain.gain.exponentialRampToValueAtTime(.001,now+duration);source.connect(filter).connect(gain).connect(pan).connect(this.effectsBus!);const offset=Math.min(Math.random()*.35,Math.max(0,b.duration-duration));source.start(now,offset,Math.min(duration,b.duration-offset));source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();pan.disconnect()};this.contactCount++}
 update(speed:number,t:number,turbulence=0,relativeSpeed=Math.abs(speed),bladeLoad=0){if(!this.ctx)return;this.hull?.gain.setTargetAtTime(Math.min(.30,relativeSpeed*.10+bladeLoad*.00012),this.ctx.currentTime,.22);this.river?.gain.setTargetAtTime(.18+turbulence*.24,this.ctx.currentTime,.35);this.wind?.gain.setTargetAtTime(Math.min(.36,forestWind.speed/3*(.045+.17*forestWind.gust)),this.ctx.currentTime,1.1);if(this.birdPan)this.birdPan.pan.setTargetAtTime(Math.sin(t*.025)*.55,this.ctx.currentTime,2)}
 /** Short, low-volume UI accent on the existing master bus. Never creates or
  * resumes audio on hover; browser gesture and mute rules remain intact. */
 uiTone(){const c=this.ctx,m=this.master;if(!c||!m||this.muted||c.state!=='running')return;const osc=c.createOscillator(),gain=c.createGain(),now=c.currentTime;osc.type='sine';osc.frequency.setValueAtTime(510,now);osc.frequency.exponentialRampToValueAtTime(420,now+.09);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.022,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+.12);osc.connect(gain).connect(m);osc.start(now);osc.stop(now+.13);osc.onended=()=>{osc.disconnect();gain.disconnect()}}
 toggle(){this.setMuted(!this.muted);return this.muted}
 pause(){this.menuMusic?.suspend();this.ctx?.suspend()}
 resume(){if(this.ctx)void this.ctx.resume().then(()=>this.menuMusic?.resume()).catch(()=>{})}
}
