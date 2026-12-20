import '../../src/ui/style.css';import {createHUD,progress,loadingStage,ready} from '../../src/ui/hud';
const source=new DOMParser().parseFromString(await (await fetch('/')).text(),'text/html');document.head.append(source.querySelector('style')!.cloneNode(true));document.body.append(source.querySelector('#loading-screen')!.cloneNode(true));document.querySelector<HTMLElement>('#loading-screen')!.inert=false;createHUD(true);
const {installStartupQuality}=await import('../../src/ui/startupQuality');(window as any).qualityReloads=0;installStartupQuality(true,()=>{(window as any).qualityReloads++});
(window as any).loadingFixture={progress,loadingStage,ready};
