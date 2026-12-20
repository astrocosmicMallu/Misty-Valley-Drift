// Let the lightweight, inline boot screen paint before the large 3D engine
// is evaluated. The bounded fallback starts normally in background tabs where
// animation frames can be paused; game loading still has its real progress UI.
let started=false;
const startGame=()=>{
 if(started)return;started=true;clearTimeout(fallback);
 void import('./main').catch(error=>{
  console.error('The game module could not be loaded:',error);
  const recover=(window as Window & {loadingModuleFailed?:()=>void}).loadingModuleFailed;
  if(recover)recover();
  else {document.body.classList.add('loading-failed');const boot=document.querySelector<HTMLElement>('#boot-screen');if(boot)boot.hidden=true;const errorScreen=document.querySelector<HTMLElement>('#bootstrap-error');if(errorScreen)errorScreen.hidden=false}
 });
};
const fallback=window.setTimeout(startGame,250);
if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(startGame));
