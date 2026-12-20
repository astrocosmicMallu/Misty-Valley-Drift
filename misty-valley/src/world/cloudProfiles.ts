/** Visual genera, not a meteorological forecast or precipitation simulator. */
export type CloudKind='layered'|'clear'|'cirrus'|'cirrocumulus'|'altocumulus'|'cumulus'|'cumulonimbus'|'stratocumulus'|'humilis';
export interface CloudProfile{label:string;description:string;coverage:number;low:[number,number,number,number];middle:[number,number,number,number];high:number;base:number;depth:number;middleHeight:number}
// low: amount, spatial scale, sheetness, convection. middle: amount, scale,
// cellular structure, sheet fraction. Heights are metres above the river datum.
export const CLOUD_PROFILES:Record<CloudKind,CloudProfile>={
 layered:{label:'Original layered sky',description:'The earlier mixed sky: low cumulus-like clouds, mid-level stratus-like sheets and high cirrus-like wisps, evolving together.',coverage:.49,low:[1,1,0,0],middle:[1,1,0,1],high:1,base:1800,depth:540,middleHeight:3400},
 clear:{label:'Clear sky',description:'No cloud layer; unobstructed sky except for terrain.',coverage:0,low:[0,1,0,0],middle:[0,1,0,0],high:0,base:1500,depth:450,middleHeight:3600},
 cirrus:{label:'Cirrus · Ci',description:'High, thin, wind-stretched ice filaments.',coverage:.33,low:[0,1,0,0],middle:[0,1,0,0],high:1.5,base:1800,depth:500,middleHeight:6500},
 cirrocumulus:{label:'Cirrocumulus · Cc',description:'Fine high-altitude ripples and small cloudlets.',coverage:.49,low:[0,1,0,0],middle:[1,12.5,1,.05],high:.12,base:1800,depth:500,middleHeight:6800},
 altocumulus:{label:'Altocumulus · Ac',description:'Mid-level rounded patches, larger than cirrocumulus.',coverage:.54,low:[0,1,0,0],middle:[1.2,4.2,.9,.12],high:.10,base:1800,depth:500,middleHeight:3600},
 cumulus:{label:'Cumulus · Cu',description:'Separate sunlit heaps with darker bases and rounded tops.',coverage:.56,low:[1,3.8,.08,.58],middle:[0,1,0,0],high:.10,base:1450,depth:1800,middleHeight:3600},
 cumulonimbus:{label:'Cumulonimbus · Cb',description:'Deep convective towers and a spreading upper anvil. This cloud selection alone does not trigger rain or lightning; hybrid weather is controlled separately.',coverage:.77,low:[1.3,1.35,0,1],middle:[.65,.37,0,.82],high:.42,base:1150,depth:7900,middleHeight:9200},
 stratocumulus:{label:'Stratocumulus · Sc',description:'Low, broad, lumpy sheets with gaps and a grey underside.',coverage:.84,low:[1.15,4,.93,.08],middle:[.15,1,0,.7],high:0,base:1050,depth:520,middleHeight:2200},
 humilis:{label:'Fair-weather cumulus · Cu humilis',description:'Sparse, small, shallow puffs with gently flattened bases.',coverage:.35,low:[.88,5,.65,.12],middle:[0,1,0,0],high:.05,base:1600,depth:480,middleHeight:3600}
};
export const CLOUD_KINDS=Object.keys(CLOUD_PROFILES) as CloudKind[];
export function cloudHash(seed:number,index:number){let x=(seed^Math.imul(index+1,0x9e3779b9))>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return ((x^(x>>>15))>>>0)/4294967296}
/** Ordinary conditions dominate; deep convective appearance is uncommon. */
export function randomCloud(seed:number,index=0):CloudKind{const raw=cloudHash(seed,index);if(raw<.12)return 'layered';const r=(raw-.12)/.88;return r<.19?'clear':r<.33?'cirrus':r<.42?'cirrocumulus':r<.55?'altocumulus':r<.73?'cumulus':r<.77?'cumulonimbus':r<.88?'stratocumulus':'humilis'}
/** Evolving weather follows neighbouring visual regimes, not unrelated hard cuts. */
export function nextCloud(kind:CloudKind,seed:number,index:number):CloudKind{const edges:Record<CloudKind,CloudKind[]>={layered:['clear','cirrus','cumulus','stratocumulus'],clear:['cirrus','humilis','layered'],cirrus:['clear','cirrocumulus','altocumulus'],cirrocumulus:['cirrus','altocumulus'],altocumulus:['cirrocumulus','stratocumulus','cumulus'],cumulus:['humilis','altocumulus','cumulonimbus','layered'],cumulonimbus:['cumulus','stratocumulus'],stratocumulus:['altocumulus','cumulus','humilis'],humilis:['clear','cumulus','cirrus']};const a=edges[kind];return a[Math.min(a.length-1,Math.floor(cloudHash(seed,index)*a.length))]}
