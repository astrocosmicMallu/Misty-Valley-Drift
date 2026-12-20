import {autoStartTier,readGraphicsChoice,persistGraphicsChoice,tierLabels,type GraphicsChoice} from '../engine/graphics';
/** A real persisted preset selector; no benchmark or simulated progress. */
export function installStartupQuality(mobile:boolean,reload=()=>location.reload()){
 const panel=document.createElement('section');panel.className='startup-quality';panel.setAttribute('aria-labelledby','startup-quality-heading');
 panel.innerHTML=`<div class="startup-heading"><span class="startup-kicker">YOUR EXPERIENCE</span><h2 id="startup-quality-heading">Graphics quality</h2></div><div class="startup-controls"><label for="startup-quality-select">Starting preset</label><select id="startup-quality-select" aria-label="Graphics while loading" aria-describedby="startup-quality-note"><option value="auto">Auto · adaptive</option><option value="very-low">Very Low</option><option value="low">Low</option><option value="balanced">Medium</option><option value="high">High</option><option value="very-high">Very High</option></select></div><small id="startup-quality-note" class="startup-note" role="status"></small>`;
 (document.querySelector('#loading-screen')??document.querySelector('#app'))!.append(panel);
 const select=panel.querySelector<HTMLSelectElement>('select')!,note=panel.querySelector<HTMLElement>('.startup-note')!;
 const selected=readGraphicsChoice();select.value=selected;
 const update=()=>{const choice=select.value as GraphicsChoice;note.textContent=choice==='auto'?`Auto starts at ${tierLabels[autoStartTier(mobile)]} and adapts during play. Changes restart loading.`:'Changes restart loading. You can adjust this later in Settings.'};update();
 select.addEventListener('change',()=>{const value=select.value as GraphicsChoice;if(value===readGraphicsChoice()){update();return}persistGraphicsChoice(value);if(readGraphicsChoice()!==value){select.value=readGraphicsChoice();note.textContent='Preference could not be saved. Change graphics in Settings after loading.';return}reload()});
 return panel;
}
