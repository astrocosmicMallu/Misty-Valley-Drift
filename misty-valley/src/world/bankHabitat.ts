import {center,halfWidth,groundY,groundYInChannel} from './riverProfile';
import {journeyAt} from './journey';
/** Artistic site suitability, NOT a groundwater or erosion simulation. */
export function bankHabitat(s:number,side:number,offset:number,c=center(s),width=halfWidth(s),chapter=journeyAt(s)){
 const x=c+side*(width+offset),y=groundYInChannel(x,s,c,width,chapter),d=.35;
 const across=(groundYInChannel(x+side*d,s,c,width,chapter)-groundYInChannel(x-side*d,s,c,width,chapter))/(2*d);
 const along=(groundY(x,s+d)-groundY(x,s-d))/(2*d);
 const slope=Math.hypot(across,along);
 const patch=.5+.5*Math.sin(s*.071+Math.sin(s*.019)*2.3+side*1.8);
 const gentle=1-Math.min(1,Math.max(0,(slope-.35)/1.15));
 const moisture=Math.exp(-Math.max(0,y-.12)*1.5)*Math.exp(-offset*.19);
 const soil=(1-chapter.canyon*.84)*gentle;
 return {x,y,slope,moisture,patch,soil,across,along,sedge:soil*moisture*(.18+.82*patch),shrub:soil*(.42+.58*patch),litter:soil*(.45+.55*(1-patch))};
}
