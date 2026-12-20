export type AcousticConditions={sun:number;hour:number;day:number;temperature:number;humidity:number;wind:number;habitat:number};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));const smooth=(a:number,b:number,x:number)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
/** Eligibility precedes event probability. Rates are calls/bouts per REAL minute,
 * not per simulated day: changing the accelerated sky does not machine-gun calls. */
export function wildlifeActivity(c:AcousticConditions){
 const dawn=(1-smooth(5,30,c.sun))*smooth(-9,1,c.sun),daylight=smooth(-7,2,c.sun),night=1-smooth(-7,0,c.sun);
 const calm=1-smooth(2.5,9,c.wind)*.85,forest=clamp(c.habitat),summer=smooth(115,155,c.day)*(1-smooth(245,280,c.day));
 const birds=daylight*(.12+.88*dawn)*calm*(.35+.65*forest)*(c.temperature< -10?.2:1);
 // Northern wood frogs breed around thaw, not throughout autumn or winter.
 const spring=smooth(95,125,c.day)*(1-smooth(175,195,c.day));
 const frogs=spring*smooth(3,9,c.temperature)*smooth(.35,.7,c.humidity)*forest*calm*(.25+.75*(1-smooth(-2,15,c.sun)));
 const crickets=summer*smooth(9,16,c.temperature)*night*calm*forest;
 // The recorded elk (deer family) bellow is a sparse autumn rut event.
 const rut=smooth(225,245,c.day)*(1-smooth(290,310,c.day));
 const deer=rut*forest*(.10+.9*Math.max(dawn,night*.5))*calm;
 return {birds,crickets,frogs,deer,night,dawn,rates:{birds:birds*12,crickets:crickets*2.7,frogs:frogs*.8,deer:deer*.32}};
}
