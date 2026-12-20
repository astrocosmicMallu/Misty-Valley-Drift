import type {Soundscape} from './soundscape';
type Cue='navigate'|'confirm'|'back'|'error';

/** Event delegation covers dynamic menu panels without modifying their handlers. */
export function installInterfaceSounds(audio:Soundscape){
 let lastNavigation=0,lastPointer=0;
 const scope='.intro, dialog, #help-panel, .startup-quality';
 const selector='button, a[href], select, input:not([type=hidden]), summary, [role=button], [role=menuitem]';
 const control=(target:EventTarget|null)=>target instanceof Element?target.closest<HTMLElement>(selector):null;
 const inScope=(el:HTMLElement)=>!!el.closest(scope);
 const locked=(el:HTMLElement)=>el.matches(':disabled, [aria-disabled="true"]')||!!el.closest('[inert]');
 const play=(cue:Cue)=>{
  const c=audio.ctx,bus=audio.effectsBus;if(!c||!bus||audio.muted||audio.volume===0||audio.effectsVolume===0||c.state!=='running')return;
  try{
   const params={navigate:[650,510,.055,.012],confirm:[480,690,.115,.025],back:[410,260,.14,.022],error:[150,105,.14,.022]} as const;
   const [from,to,duration,level]=params[cue],osc=c.createOscillator(),gain=c.createGain(),now=c.currentTime;
   osc.type=cue==='error'?'triangle':'sine';osc.frequency.setValueAtTime(from,now);osc.frequency.exponentialRampToValueAtTime(to,now+duration);
   gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(level,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
   osc.connect(gain).connect(bus);osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start(now);osc.stop(now+duration+.005);
  }catch{/* UI remains usable when audio is unsupported. */}
 };
 const navigate=()=>{const now=performance.now();if(now-lastNavigation<90)return;lastNavigation=now;play('navigate')};
 const pointer=(e:PointerEvent)=>{const el=control(e.target);if(!el||!inScope(el))return;lastPointer=performance.now();if(e.isTrusted)audio.primeInterfaceAudio();if(locked(el))play('error')};
 const hover=(e:PointerEvent)=>{if(e.pointerType!=='mouse')return;const el=control(e.target);if(!el||!inScope(el)||locked(el)||el.contains(e.relatedTarget as Node|null))return;navigate()};
 const focus=(e:FocusEvent)=>{const el=control(e.target);if(el&&inScope(el)&&!locked(el)&&performance.now()-lastPointer>350)navigate()};
 const click=(e:MouseEvent)=>{if(!e.isTrusted)return;const el=control(e.target);if(!el||!inScope(el)||locked(el)||el instanceof HTMLSelectElement)return;
  const label=((el.getAttribute('aria-label')||'')+' '+el.id+' '+el.textContent).toLowerCase();
  play(el.classList.contains('opening-close')||/\b(back|cancel|close|resume)\b/.test(label)?'back':'confirm');
 };
 const change=(e:Event)=>{const el=control(e.target);if(e.isTrusted&&el&&inScope(el)&&!locked(el)&&(el instanceof HTMLSelectElement))play('confirm')};
 const key=(e:KeyboardEvent)=>{const el=control(e.target);if(!el||!inScope(el)||e.repeat)return;if(e.isTrusted)audio.primeInterfaceAudio();if(locked(el)&&(e.key==='Enter'||e.key===' ')){play('error');return}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))navigate()};
 const cancel=(e:Event)=>{if(e.target instanceof HTMLDialogElement&&e.target.open)play('back')};
 document.addEventListener('pointerdown',pointer,true);document.addEventListener('pointerover',hover,true);document.addEventListener('focusin',focus,true);document.addEventListener('click',click,true);document.addEventListener('change',change,true);document.addEventListener('keydown',key,true);document.addEventListener('cancel',cancel,true);
 return ()=>{document.removeEventListener('pointerdown',pointer,true);document.removeEventListener('pointerover',hover,true);document.removeEventListener('focusin',focus,true);document.removeEventListener('click',click,true);document.removeEventListener('change',change,true);document.removeEventListener('keydown',key,true);document.removeEventListener('cancel',cancel,true)};
}
