import * as T from 'three/webgpu';
/** Nonvisual paddle stroke envelope. Kept separate from character rendering
 * because changing this envelope would change blade contact/propulsion.
 * No meshes, materials, textures, skinning or character assets are used. */
export class PaddleMotion{
 readonly anchors:T.Group[]=[];
 diagnostics={maxReachRatio:0,gripError:0};
 private inversePaddle=new T.Quaternion();private foreDirection=new T.Vector3();
 private shoulder=new T.Vector3();private wrist=new T.Vector3();private elbow=new T.Vector3();private axis=new T.Vector3();private bend=new T.Vector3();private delta=new T.Vector3();
 readonly upperLength=.38;readonly foreLength=.37;
 constructor(paddle:T.Group){for(const sign of [-1,1]){const anchor=new T.Group();anchor.name=sign<0?'Left nonvisual paddle anchor':'Right nonvisual paddle anchor';anchor.position.x=sign*.37;paddle.add(anchor);this.anchors.push(anchor)}this.alignGrips(paddle,1,1);this.update(paddle,1,1,0,0)}
 constrain(paddle:T.Group,phase:number,side:number){
 const prior=this.anchors.map(h=>h.rotation.x);
 const sm=(v:number)=>{v=T.MathUtils.clamp(v,0,1);return v*v*(3-2*v)};
 const immersed=sm(phase/.18)*(1-sm((phase-.64)/.18));
 this.alignGrips(paddle,phase,side);
 for(let iteration=0;iteration<5;iteration++){this.alignGrips(paddle,phase,side);for(let i=0;i<2;i++){
 const sign=i===0?-1:1,lean=Math.sin(phase*Math.PI);
 this.shoulder.set(sign*.23-lean*side*.04,.90-lean*.065,.28-lean*.09);
 paddle.updateMatrix();this.wrist.set(0,.023,.115).applyMatrix4(this.anchors[i].matrix).applyMatrix4(paddle.matrix);
 this.delta.copy(this.wrist).sub(this.shoulder);const d=this.delta.length(),limit=this.upperLength+this.foreLength-.008;
 if(d>limit)paddle.position.addScaledVector(this.delta,(limit/d-1));
 }}
 // Grip rolls under load instead of snapping to the next stroke's solution.
 for(let i=0;i<2;i++){const hand=this.anchors[i],delta=Math.atan2(Math.sin(hand.rotation.x-prior[i]),Math.cos(hand.rotation.x-prior[i]));hand.rotation.x=prior[i]+T.MathUtils.clamp(delta,-.14,.14);hand.updateMatrix()}
 for(let iteration=0;iteration<5;iteration++)for(let i=0;i<2;i++){const sign=i===0?-1:1,lean=Math.sin(phase*Math.PI);this.shoulder.set(sign*.23-lean*side*.04,.90-lean*.065,.28-lean*.09);paddle.updateMatrix();this.wrist.set(0,.023,.115).applyMatrix4(this.anchors[i].matrix).applyMatrix4(paddle.matrix);this.delta.subVectors(this.wrist,this.shoulder);const d=this.delta.length(),limit=this.upperLength+this.foreLength-.008;if(d>limit)paddle.position.addScaledVector(this.delta,limit/d-1)}
 }
 private alignGrips(paddle:T.Group,phase:number,side:number){
 paddle.updateMatrix();this.inversePaddle.copy(paddle.quaternion).invert();
 for(let i=0;i<2;i++){const sign=i===0?-1:1,lean=Math.sin(phase*Math.PI);this.shoulder.set(sign*.23-lean*side*.04,.90-lean*.065,.28-lean*.09);
 for(let it=0;it<3;it++){const hand=this.anchors[i];hand.updateMatrix();this.wrist.set(0,.023,.115).applyMatrix4(hand.matrix).applyMatrix4(paddle.matrix);this.axis.subVectors(this.wrist,this.shoulder);const d=T.MathUtils.clamp(this.axis.length(),.06,this.upperLength+this.foreLength-.0001);this.axis.normalize();this.bend.set(sign*.9,-.65,.3).addScaledVector(this.axis,-this.bend.dot(this.axis)).normalize();const along=(this.upperLength**2-this.foreLength**2+d*d)/(2*d),out=Math.sqrt(Math.max(0,this.upperLength**2-along*along));this.elbow.copy(this.shoulder).addScaledVector(this.axis,along).addScaledVector(this.bend,out);this.foreDirection.subVectors(this.elbow,this.wrist).applyQuaternion(this.inversePaddle);const angle=Math.atan2(-this.foreDirection.y,this.foreDirection.z);hand.rotation.x=angle;hand.updateMatrix()}
 }
 }
 update(paddle:T.Group,phase:number,side:number,_load:number,_time:number){
 paddle.updateMatrix();this.diagnostics.maxReachRatio=0;
 for(let i=0;i<2;i++){const sign=i===0?-1:1;this.shoulder.set(sign*.23-Math.sin(phase*Math.PI)*side*.04,.90-Math.sin(phase*Math.PI)*.065,.28-Math.sin(phase*Math.PI)*.09);this.anchors[i].updateMatrix();this.wrist.set(0,.023,.115).applyMatrix4(this.anchors[i].matrix).applyMatrix4(paddle.matrix);this.diagnostics.maxReachRatio=Math.max(this.diagnostics.maxReachRatio,this.wrist.distanceTo(this.shoulder)/(this.upperLength+this.foreLength))}
 }
}
