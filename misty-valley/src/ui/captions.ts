/** Optional text cues for physical paddle / collision events. Not a full sound transcript. */
export function installSoundCues(){
 const region=document.createElement('div');region.id='sound-cues';region.setAttribute('role','status');region.setAttribute('aria-live','polite');region.hidden=true;document.querySelector('#app')!.append(region);let timer=0,last='',lastTime=0;
 return (text:string)=>{if(!document.body.classList.contains('show-sound-cues'))return;const now=performance.now();if(text===last&&now-lastTime<1800)return;last=text;lastTime=now;region.textContent=text;region.hidden=false;clearTimeout(timer);timer=window.setTimeout(()=>{region.hidden=true},2500)};
}
