/** The user-selected field recording is streamed, rather than decoded into a
 * ten-minute AudioBuffer. Its MediaElementSource uses the existing music and
 * master buses, so menu volume, mute and the limiter still apply. */
export const MENU_RECORDING='https://archive.org/download/calm_music_202612/zehendrew-birds-chirping-calm-173695.mp3';
export class MenuMusic {
 private element:HTMLAudioElement;private wanted=false;private suspended=false;private pending:Promise<void>|null=null;
 status:'idle'|'loading'|'playing'|'unavailable'='idle';
 constructor(ctx:AudioContext,destination:AudioNode){
  const audio=this.element=new Audio();audio.crossOrigin='anonymous';audio.preload='none';audio.loop=true;
  ctx.createMediaElementSource(audio).connect(destination);
  audio.addEventListener('error',()=>{if(this.wanted&&!this.suspended)this.setStatus('unavailable')});
  audio.addEventListener('playing',()=>{if(this.wanted&&!this.suspended)this.setStatus('playing')});
 }
 private setStatus(status:typeof this.status){if(this.status!==status){this.status=status;window.dispatchEvent(new CustomEvent('misty-menu-music-status',{detail:status}))}}
 get playing(){return this.wanted&&!this.element.paused&&!this.element.error}
 async start():Promise<void>{
  this.wanted=true;if(this.suspended||this.playing)return;
  if(this.pending){await this.pending;if(this.wanted&&!this.suspended&&!this.playing)return this.start();return}
  if(!this.element.src)this.element.src=MENU_RECORDING;
  else if(this.status==='unavailable')this.element.load();
  this.setStatus('loading');
  const attempt=this.element.play().then(()=>{if(!this.wanted||this.suspended)this.element.pause()}).catch(()=>{if(this.wanted&&!this.suspended)this.setStatus('unavailable')});
  this.pending=attempt;await attempt;if(this.pending===attempt)this.pending=null;
 }
 stop(){this.wanted=false;this.element.pause();this.setStatus('idle')}
 suspend(){this.suspended=true;this.element.pause()}
 async resume(){this.suspended=false;if(this.wanted)await this.start()}
}
