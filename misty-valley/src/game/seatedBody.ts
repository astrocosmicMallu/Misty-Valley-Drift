import * as T from 'three/webgpu';

interface Surface {position:number[];uv:number[];index:number[]}
let legs:T.BufferGeometry|null=null,torso:T.BufferGeometry|null=null;
let garment:T.MeshPhysicalNodeMaterial,shirt:T.MeshPhysicalNodeMaterial,boots:T.MeshPhysicalNodeMaterial;
function geometry(data:Surface){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.position,3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));g.setIndex(data.index);g.computeVertexNormals();g.computeBoundingSphere();return g}
/** Seated clothes/legs only. No arm, hand, skin or skeletal assets are loaded. */
export async function loadSeatedBody(){
 if(legs)return;const l=new T.TextureLoader();const [legData,torsoData,fabric]=await Promise.all([fetch('/assets/body/seated-legs.json').then(r=>r.json()),fetch('/assets/body/seated-torso.json').then(r=>r.json()),l.loadAsync('/assets/body/woven-normal.webp')]);
 legs=geometry(legData);torso=geometry(torsoData);
 fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(8,8);const fabricMaterial={roughness:.95,normalMap:fabric,normalScale:new T.Vector2(.14,.14),sheen:.16,sheenRoughness:.85};garment=new T.MeshPhysicalNodeMaterial({...fabricMaterial,color:'#334049'});shirt=new T.MeshPhysicalNodeMaterial({...fabricMaterial,color:'#414c50',side:T.FrontSide});boots=new T.MeshPhysicalNodeMaterial({color:'#202827',roughness:.88});
}
export function buildSeatedBody(){
 const group=new T.Group();group.name='Seated body without arms or hands';if(!legs||!torso)return group;
 const upper=new T.Mesh(torso,shirt);upper.name='Seated paddling shirt torso';upper.castShadow=upper.receiveShadow=true;group.add(upper);
 const g=legs.clone(),p=g.attributes.position,ix=g.index!;g.clearGroups();let current=-1,start=0;
 for(let i=0;i<ix.count;i+=3){const boot=p.getZ(ix.getX(i))<-.77&&p.getZ(ix.getX(i+1))<-.77&&p.getZ(ix.getX(i+2))<-.77?1:0;if(boot!==current){if(current>=0)g.addGroup(start,i-start,current);start=i;current=boot}}
 g.addGroup(start,ix.count-start,current);const lower=new T.Mesh(g,[garment,boots]);lower.name='Seated anatomical legs with paddling trousers and boots';lower.castShadow=lower.receiveShadow=true;group.add(lower);return group;
}
