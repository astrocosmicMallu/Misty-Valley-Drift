export class Input{
 hapticsEnabled=true;sensitivity=1;invertY=false;pushHeld=false;padForward=false;padLeft=false;padRight=false;padBrake=false;padPush=false;steer=0;padIndex=-1;rumbleCount=0;private lastRumble=0;private clearTouchControls:(()=>void)[]=[];keys=new Set<string>();left=false;right=false;brake=false;yaw=0;pitch=0;targetYaw=0;targetPitch=0;dragging=false;pointer=-1;lastX=0;lastY=0;onPhoto=()=>{};onReset=()=>{};
 constructor(public canvas:HTMLCanvasElement){
 try{this.invertY=localStorage.getItem('misty-invert-y')==='on';const v=Number(localStorage.getItem('misty-sensitivity'));if(Number.isFinite(v)&&v>=.5&&v<=2)this.sensitivity=v}catch{}
 addEventListener('keydown',e=>{if(!document.body.classList.contains('loaded')||!document.body.classList.contains('playing')||document.body.classList.contains('tracing')||document.body.classList.contains('menu-suspended')||!!document.querySelector('.opening-dialog[open]')||(e.target instanceof HTMLElement&&e.target.matches('input,select,textarea,[contenteditable=true]')))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();this.keys.add(e.key.toLowerCase());if(!e.repeat&&e.key.toLowerCase()==='h')this.onPhoto();if(!e.repeat&&e.key.toLowerCase()==='r')this.onReset()});addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));
 addEventListener('blur',()=>this.clear());document.addEventListener('visibilitychange',()=>this.clear());
 canvas.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('playing')||document.body.classList.contains('tracing')||e.button!==0)return;this.dragging=true;this.pointer=e.pointerId;this.lastX=e.clientX;this.lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(document.pointerLockElement===canvas){this.look(e.movementX,e.movementY);return}if(this.dragging&&e.pointerId===this.pointer){this.look(e.clientX-this.lastX,e.clientY-this.lastY);this.lastX=e.clientX;this.lastY=e.clientY}});
 const up=()=>{this.dragging=false};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('dblclick',()=>{if(!document.body.classList.contains('playing'))return;try{canvas.requestPointerLock()?.catch(()=>{})}catch{/* Drag is always available. */}});
 for(const [id,key] of [['left-paddle','left'],['right-paddle','right'],['brake','brake'],['push-off','pushHeld']] as const){
  const b=document.getElementById(id)!;const pointers=new Set<number>();let keyboard=false;
  const sync=()=>{this[key]=keyboard||pointers.size>0;b.toggleAttribute('data-held',this[key])};
  b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();pointers.add(e.pointerId);sync();try{b.setPointerCapture(e.pointerId)}catch{/* Capture can fail if a pointer has already ended. */}});
  const release=(e:PointerEvent)=>{pointers.delete(e.pointerId);sync()};b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
  b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();keyboard=true;sync()}});
  b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();keyboard=false;sync()}});
  b.addEventListener('blur',()=>{keyboard=false;sync()});this.clearTouchControls.push(()=>{pointers.clear();keyboard=false;sync()});
 }
 }
 look(dx:number,dy:number){this.targetYaw=Math.max(-Math.PI,Math.min(Math.PI,this.targetYaw-dx*.003*this.sensitivity));this.targetPitch=Math.max(-1.6,Math.min(.95,this.targetPitch+dy*.0024*this.sensitivity*(this.invertY?-1:1)))}
 update(dt:number){this.yaw+=(this.targetYaw-this.yaw)*(1-Math.exp(-dt*12));this.pitch+=(this.targetPitch-this.pitch)*(1-Math.exp(-dt*12))}
 get effort(){const pad=this.pads()[this.padIndex];const trigger=Math.max(pad?.buttons[6]?.value||0,pad?.buttons[7]?.value||0);return this.keys.has('shift')?1.22:trigger>.15?.72+trigger*.44:1}
 get forward(){return this.padForward||this.keys.has('w')||this.keys.has('arrowup')||(this.left&&this.right)}
 get leftStroke(){return this.padLeft||this.left||this.keys.has('d')||this.keys.has('arrowright')}
 get rightStroke(){return this.padRight||this.right||this.keys.has('a')||this.keys.has('arrowleft')}
 get reverse(){return this.padBrake||this.brake||this.keys.has('s')||this.keys.has('arrowdown')}
 get pushOff(){return this.pushHeld||this.padPush||this.keys.has('e')}
 private pads(){try{return navigator.getGamepads?.()||[]}catch{return []}}
 pollGamepad(dt:number){const pad=Array.from(this.pads()).find(p=>p?.connected);this.padIndex=pad?.index??-1;this.padForward=this.padLeft=this.padRight=this.padBrake=this.padPush=false;this.steer=0;if(!pad)return;const dead=(v:number)=>Math.abs(v)>.16?v:0;this.steer=dead(pad.axes[0]||0);this.padForward=(pad.axes[1]||0)<-.3||!!pad.buttons[0]?.pressed;this.padBrake=(pad.axes[1]||0)>.4||!!pad.buttons[1]?.pressed;this.padLeft=(pad.buttons[6]?.value||0)>.15||!!pad.buttons[4]?.pressed;this.padRight=(pad.buttons[7]?.value||0)>.15||!!pad.buttons[5]?.pressed;if(this.padLeft&&this.padRight)this.padForward=true;this.padPush=!!pad.buttons[2]?.pressed;this.look(dead(pad.axes[2]||0)*dt*320,dead(pad.axes[3]||0)*dt*260)}
 rumble(strength:number,duration=90){if(!this.hapticsEnabled)return;const now=performance.now();if(now-this.lastRumble<100&&strength<.5)return;const pad=this.pads()[this.padIndex];const actuator=(pad as unknown as {vibrationActuator?:{playEffect:(type:string,effect:Record<string,number>)=>Promise<unknown>}})?.vibrationActuator;if(!actuator?.playEffect)return;this.lastRumble=now;this.rumbleCount++;try{actuator.playEffect('dual-rumble',{startDelay:0,duration:Math.min(180,duration),weakMagnitude:Math.min(.6,Math.max(0,strength)),strongMagnitude:Math.min(.4,strength*.55)}).catch(()=>{})}catch{/* Optional rumble may be blocked by browser policy. */}}
 clear(){for(const clear of this.clearTouchControls)clear();this.pushHeld=false;this.padForward=this.padLeft=this.padRight=this.padBrake=this.padPush=false;this.steer=0;this.keys.clear();this.left=this.right=this.brake=this.dragging=false}
 resetLook(){this.targetYaw=this.targetPitch=this.yaw=this.pitch=0}
}
