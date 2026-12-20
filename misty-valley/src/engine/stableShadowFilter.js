// Based on Three.js PCFShadowFilter (MIT). Rotate the five-tap disk by the
// shadow-map coordinate, not screen pixels: panning the camera then cannot
// drag the randomized filter pattern over an otherwise stationary shadow.
import { Fn, texture, vec2, reference, renderGroup, interleavedGradientNoise, vogelDiskSample } from 'three/tsl';

export const stableShadowFilter = Fn(({depthTexture,shadowCoord,shadow,depthLayer})=>{
 const size=reference('mapSize','vec2',shadow).setGroup(renderGroup);
 const radius=reference('radius','float',shadow).setGroup(renderGroup);
 const scale=vec2(1).div(size).mul(radius);
 const phi=interleavedGradientNoise(shadowCoord.xy.mul(size)).mul(6.28318530718);
 const sample=(i)=>{let depth=texture(depthTexture,shadowCoord.xy.add(vogelDiskSample(i,5,phi).mul(scale)));if(depthTexture.isArrayTexture)depth=depth.depth(depthLayer);return depth.compare(shadowCoord.z)};
 return sample(0).add(sample(1)).add(sample(2)).add(sample(3)).add(sample(4)).mul(.2);
});
