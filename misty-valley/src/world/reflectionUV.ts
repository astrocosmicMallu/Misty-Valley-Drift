import type {Node} from 'three/webgpu';
import {cameraViewMatrix,cameraProjectionMatrix,positionWorld,screenUV,vec2,vec4} from 'three/tsl';
/** Displace the reflected lookup in world space before projecting. Unlike a
 * fixed screen-X/Y offset, this rotates correctly with camera yaw/roll. */
export function reflectionUV(slope:Node<'vec2'>,edge:Node<'float'>){const p=cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(positionWorld,1)));const d=cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(slope.x.negate().mul(.05),0,slope.y.negate().mul(.05),0)));const base=p.xy.div(p.w.max(.001)),shift=p.xy.add(d.xy).div(p.w.add(d.w).max(.001)).sub(base);return screenUV.flipX().add(vec2(shift.x.negate(),shift.y.negate()).mul(.5).clamp(-.012,.012).mul(edge)).clamp(.002,.998)}
