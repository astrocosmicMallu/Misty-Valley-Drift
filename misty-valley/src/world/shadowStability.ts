import {Vector3, type DirectionalLight} from 'three/webgpu';
const axisX=new Vector3(),axisY=new Vector3(),axisZ=new Vector3(),up=new Vector3(0,1,0),target=new Vector3();
/** Quantize the moving shadow-camera center in its own light-space texel grid.
 * Light direction and world objects are unchanged. This reduces shadow-map
 * swimming as the kayak moves without changing resolution or allocating maps. */
export function stabilizeSunShadow(sun:DirectionalLight,x:number,z:number,direction:Vector3){
 axisZ.copy(direction).normalize();axisX.crossVectors(up,axisZ);if(axisX.lengthSq()<1e-8)axisX.set(1,0,0);else axisX.normalize();axisY.crossVectors(axisZ,axisX).normalize();
 const cam=sun.shadow.camera,stepX=Math.abs(cam.right-cam.left)/Math.max(1,sun.shadow.mapSize.x),stepY=Math.abs(cam.top-cam.bottom)/Math.max(1,sun.shadow.mapSize.y);target.set(x,0,z);const u=target.dot(axisX),v=target.dot(axisY);target.addScaledVector(axisX,Math.round(u/stepX)*stepX-u).addScaledVector(axisY,Math.round(v/stepY)*stepY-v);sun.target.position.copy(target);sun.position.copy(target).addScaledVector(direction,260);sun.target.updateMatrixWorld();
}
