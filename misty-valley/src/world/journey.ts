const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
/** Continuous, repeating 1440m scenic chapters; lighting is intentionally
 * accelerated with travel, not a real-time astronomical clock. */
export function journeyAt(s:number){const d=((s%1440)+1440)%1440;let cedar=1,birch=0,canyon=0,hour=7.5;
 if(d<180){}else if(d<480){const t=smooth((d-180)/300);cedar=1-t;birch=t;hour=7.5+6*t}
 else if(d<650){cedar=0;birch=1;hour=13.5}
 else if(d<950){const t=smooth((d-650)/300);cedar=0;birch=1-t;canyon=t;hour=13.5+4.5*t}
 else if(d<1130){cedar=0;canyon=1;hour=18}
 else{const t=smooth((d-1130)/310);cedar=t;canyon=1-t;hour=18-10.5*t}
 return {cedar,birch,canyon,hour,name:cedar>=birch&&cedar>=canyon?'Misty cedar valley':birch>=canyon?'Sunlit birch gorge':'Golden canyon',fog:.0039*cedar+.00145*birch+.0020*canyon,mist:cedar+birch*.15+canyon*.25};
}
