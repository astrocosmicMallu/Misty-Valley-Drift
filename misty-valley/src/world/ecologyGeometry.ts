import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
/** Anatomical growth-form meshes at real metre scale. Vertex colors and part
 * IDs are baked once; instanced motion is evaluated without rebuilding them. */
export function ecologyGeometry(kind:'strider'|'tadpole'|'amphipod'|'dipper'|'squirrel'|'butterfly'){
 const parts:T.BufferGeometry[]=[];
 const put=(g:T.BufferGeometry,c:string,part=0)=>{const flat=g.index?g.toNonIndexed():g;const n=flat.attributes.position.count,col=new T.Color(c),colors=new Float32Array(n*3),ids=new Float32Array(n);for(let i=0;i<n;i++){colors.set([col.r,col.g,col.b],i*3);ids[i]=part}flat.setAttribute('color',new T.BufferAttribute(colors,3));flat.setAttribute('ecoPart',new T.BufferAttribute(ids,1));if(!flat.attributes.uv)flat.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));parts.push(flat);if(flat!==g)g.dispose()};
 const ellipsoid=(x:number,y:number,z:number,sx:number,sy:number,sz:number,c:string,part=0)=>{const g=new T.SphereGeometry(1,12,8);g.scale(sx,sy,sz);g.translate(x,y,z);put(g,c,part)};
 const tube=(points:T.Vector3[],radius:number,c:string,part=0)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,radius,5,false),c,part);
 if(kind==='strider'){
 ellipsoid(0,.006,0,.002,.0025,.010,'#3b3d2d');ellipsoid(0,.007,.009,.0028,.0025,.003,'#333929');
 for(let leg=0;leg<3;leg++)for(const side of [-1,1])tube([new T.Vector3(0,.005,.006-leg*.006),new T.Vector3(side*.012,.008,.012-leg*.012),new T.Vector3(side*(leg===0?.018:.032),0,.023-leg*.025)],.00045,'#474c39');
 }else if(kind==='tadpole'){
 ellipsoid(0,0,.005,.0055,.0045,.009,'#464e31');tube([new T.Vector3(0,0,0),new T.Vector3(.001,0,-.014),new T.Vector3(0,0,-.030)],.0018,'#5a6140',3);ellipsoid(-.004,.003,.010,.001,.001,.001,'#0d1711');ellipsoid(.004,.003,.010,.001,.001,.001,'#0d1711');
 }else if(kind==='amphipod'){
 for(let i=0;i<8;i++)ellipsoid(Math.sin(i*.24)*.003,Math.sin(i/7*Math.PI)*.003,(i-3.5)*.0024,.0025,.0024,.0018,i%2?'#766d4e':'#968460',3);
 for(let i=0;i<5;i++)for(const side of [-1,1])tube([new T.Vector3(0,0,(i-2)*.003),new T.Vector3(side*.004,-.002,(i-2)*.003),new T.Vector3(side*.006,-.003,(i-2)*.003-.002)],.0003,'#8a815b',5);
 }else if(kind==='dipper'){
 ellipsoid(0,.095,0,.050,.065,.074,'#4e5855');ellipsoid(0,.150,.047,.038,.039,.038,'#525c59',1);
 ellipsoid(-.033,.159,.062,.003,.003,.003,'#101a18',1);ellipsoid(.033,.159,.062,.003,.003,.003,'#101a18',1);
 const bill=new T.ConeGeometry(.009,.036,7);bill.rotateX(Math.PI/2);bill.translate(0,.143,.094);put(bill,'#283532',1);
 for(const side of [-1,1]){ellipsoid(side*.043,.104,-.013,.015,.048,.056,'#3d4946',2);tube([new T.Vector3(side*.020,.055,0),new T.Vector3(side*.020,.018,.004),new T.Vector3(side*.022,.005,.026)],.0023,'#665b48',5)}
 ellipsoid(0,.078,-.074,.020,.014,.025,'#37413d',3);
 }else if(kind==='squirrel'){
 ellipsoid(0,.125,0,.054,.065,.105,'#845b3d');ellipsoid(0,.154,.100,.040,.041,.050,'#986442',1);ellipsoid(0,.125,.118,.025,.018,.028,'#c6ac83',1);
 for(const side of [-1,1]){ellipsoid(side*.027,.195,.082,.014,.023,.010,'#765038',1);ellipsoid(side*.033,.165,.127,.004,.004,.004,'#17201a',1);for(const z of [-.055,.065])ellipsoid(side*.038,.045,z,.016,.048,.023,'#6b5036',5)}
 for(let i=0;i<10;i++){const a=i/9;ellipsoid(Math.sin(a*3)*.012,.14+Math.sin(a*Math.PI*.85)*.22,-.09-a*.14,.032+Math.sin(a*Math.PI)*.015,.045,.037,i%2?'#9b714c':'#715139',3)}
 }else{
 ellipsoid(0,0,0,.0018,.002,.013,'#2c2c21');for(const side of [-1,1]){const g=new T.CircleGeometry(1,14);g.scale(.021,.031,1);g.rotateX(-Math.PI/2);g.translate(side*.018,0,.001);put(g,'#422b25',2);const edge=new T.CircleGeometry(1,14);edge.scale(.018,.027,1);edge.rotateX(-Math.PI/2);edge.translate(side*.019,.0003,.001);put(edge,'#c5ac72',2);const patch=new T.CircleGeometry(1,14);patch.scale(.015,.024,1);patch.rotateX(-Math.PI/2);patch.translate(side*.018,.0005,.003);put(patch,'#402a29',2)}}
 const result=mergeGeometries(parts)!;for(const p of parts)p.dispose();return result;
}
