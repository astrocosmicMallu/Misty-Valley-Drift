import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {positionGeometry,normalFlat,positionViewDirection,positionWorld,cameraPosition,vec3} from 'three/tsl';
import {LIVE_SUN} from '../engine/solar';
import {solarPower} from '../engine/celestial';
/** Three cards; canopy normals reuse the existing normal buffer, not a new attribute.
 * Fewer vertical strips keep vertex/triangle storage below the old two-card cedar. */
export function foliageStar(width:number,height:number,cy:number,segments:number){
 const parts:T.BufferGeometry[]=[];
 for(let i=0;i<3;i++){
  const g=new T.PlaneGeometry(width,height,2,segments);g.translate(0,cy,0);g.rotateY(i*Math.PI/3);
  const p=g.attributes.position,n=g.attributes.normal;
  for(let j=0;j<p.count;j++){const v=new T.Vector3(p.getX(j)/(width*.5),(p.getY(j)-cy)/(height*.5),p.getZ(j)/(width*.5));v.y+=.22;if(v.lengthSq()<.01)v.set(0,.22,0);v.normalize();n.setXYZ(j,v.x,v.y,v.z)}
  parts.push(g);
 }
 const result=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return result;
}
/** True card angle from derivatives, independent of the spherical lighting normal.
 * Alpha-to-coverage smooths the fade with MSAA; alpha test remains the fallback. */
export function foliageLighting(m:T.MeshStandardNodeMaterial,rgb:T.Node<'vec3'>,alpha:T.Node<'float'>,height:number){
 const base=positionGeometry.y.div(height).smoothstep(.02,.48).mul(.56).add(.44);
 const grazing=normalFlat.dot(positionViewDirection).abs().smoothstep(.055,.34);
 m.alphaTest=.12;m.alphaToCoverage=true;m.normalMap=null;
 m.colorNode=rgb.mul(base);m.opacityNode=alpha.mul(grazing);
 const towardSun=cameraPosition.sub(positionWorld).normalize().dot(LIVE_SUN.negate()).max(0).pow(3);
 m.emissiveNode=rgb.mul(vec3(1,.64,.30)).mul(towardSun).mul(solarPower).mul(.48).mul(positionGeometry.y.div(height).smoothstep(.12,.65));
}
