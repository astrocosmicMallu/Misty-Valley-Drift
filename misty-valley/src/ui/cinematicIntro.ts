import type {Soundscape} from '../audio/soundscape';
export type IntroWorld={start:()=>void;render:(progress:number)=>void;end:()=>void};
/** A single local landscape dissolves into the optional live-world camera.
 * The world is supplied by the game; standalone UI fixtures keep a still intro. */
export function showCinematicIntro(audio:Soundscape,options:{force?:boolean;world?:IntroWorld}={}){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('reduce-motion');
 if(!options.force){try{if(localStorage.getItem('misty-intro-enabled')==='off')return false}catch{}if(reduce)return false;try{if(sessionStorage.getItem('misty-intro-seen'))return false;sessionStorage.setItem('misty-intro-seen','1')}catch{}}
 if(document.querySelector('.cinematic-intro[open]'))return false;
 const world=reduce?undefined:options.world;const intro=document.createElement('dialog');intro.className='cinematic-intro opening-dialog'+(world?' world-intro':'');intro.setAttribute('aria-label','Misty Valley Drift introduction');
 intro.innerHTML=`<div class="cinematic-landscape" aria-hidden="true"></div><div class="cinematic-content"><div class="cinematic-overline">A QUIETER KIND OF ADVENTURE</div><h1 id="cinematic-title">MISTY VALLEY <small>DRIFT</small></h1><p>Some journeys are best experienced in silence.</p><button type="button" class="cinematic-sound">Listen to the river</button></div><button class="cinematic-skip" type="button">Skip intro <span aria-hidden="true">→</span></button>`;
 document.body.append(intro);let done=false,timer=0,raf=0,started=false,last=0,age=0;const duration=world?11000:24000;
 const image=intro.querySelector<HTMLElement>('.cinematic-landscape')!,title=intro.querySelector<HTMLElement>('.cinematic-content')!;
 const key=(event:KeyboardEvent)=>{if(event.key===' '&&event.target!==intro.querySelector('.cinematic-sound')){event.preventDefault();event.stopPropagation();finish()}};
 const finish=()=>{if(done)return;done=true;clearTimeout(timer);cancelAnimationFrame(raf);document.removeEventListener('keydown',key,true);if(started)try{world!.end()}catch(error){console.error('Intro camera restore failed:',error)}intro.classList.add('cinematic-exit');setTimeout(()=>{if(intro.open)intro.close();intro.remove();if(!document.body.classList.contains('playing'))document.querySelector<HTMLButtonElement>('#start')?.focus({preventScroll:true})},reduce?0:450)};
 intro.querySelector<HTMLButtonElement>('.cinematic-skip')!.onclick=finish;intro.querySelector<HTMLButtonElement>('.cinematic-sound')!.onclick=()=>{if(audio.muted)document.querySelector<HTMLButtonElement>('#sound')?.click();else void audio.unlock().catch(()=>{});intro.querySelector<HTMLButtonElement>('.cinematic-sound')!.textContent='River ambience on'};
 intro.addEventListener('cancel',event=>{event.preventDefault();finish()});document.addEventListener('keydown',key,true);intro.showModal();intro.querySelector<HTMLButtonElement>('.cinematic-skip')!.focus({preventScroll:true});
 if(world){try{started=true;world.start();const frame=(now:number)=>{if(done)return;if(!last)last=now;if(!document.hidden)age+=Math.max(0,Math.min(now-last,1000));last=now;try{const progress=Math.min(1,age/duration);
 // Do not render a full world while an opaque still completely covers it,
 // or while the tab is hidden. Render before exposing the first live pixel.
 if(!document.hidden&&progress>=.22)world.render(progress);
 // Keep the dissolve on the same timeline as the actual 3D frame. CSS
 // wall-clock animations can run ahead of a slow GPU and reveal a frozen view.
 const fade=Math.max(0,Math.min(1,(progress-.22)/.20)),smooth=fade*fade*(3-2*fade);image.style.transform=`scale(${1+Math.min(progress/.42,1)*.14})`;image.style.opacity=String(1-smooth);const titleFade=Math.max(0,Math.min(1,(progress-.14)/.17));title.style.opacity=String(1-titleFade*titleFade*(3-2*titleFade));title.style.pointerEvents=titleFade>.8?'none':'';
 }catch(error){console.error('Intro render unavailable:',error);finish();return}if(age>=duration)finish();else raf=requestAnimationFrame(frame)};raf=requestAnimationFrame(()=>{raf=requestAnimationFrame(frame)})}catch(error){console.error('Intro unavailable:',error);finish()}}else timer=window.setTimeout(finish,duration);
 return true;
}
