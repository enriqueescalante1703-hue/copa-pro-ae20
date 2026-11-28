import assert from 'node:assert/strict';
import {textSpring,cameraSpring,quint,phase,bezier,meshRow} from './motion-core.mjs';
let tp=0,cp=0;
for(let n=0;n<=1000;n++){
 const t=n/1000,a=textSpring(t),b=cameraSpring(t);
 assert.ok(Number.isFinite(a)&&Number.isFinite(b));tp=Math.max(tp,a);cp=Math.max(cp,b);
}
assert.equal(textSpring(0),0);assert.equal(textSpring(1),1);
assert.equal(cameraSpring(0),0);assert.equal(cameraSpring(1),1);
assert.ok(tp>1.10&&tp<1.14);assert.ok(cp>1.03&&cp<1.05);
assert.equal(phase(-1,0,1),0);assert.equal(phase(2,0,1),1);
assert.equal(quint(0),0);assert.equal(quint(1),1);
assert.equal(bezier(1,2,3,4,0),1);assert.equal(bezier(1,2,3,4,1),4);
for(let i=0;i<28;i++){const r=meshRow(i,28,560,0);assert.equal(r.y,0);assert.equal(r.z,0);assert.equal(r.rotateX,0)}
assert.equal(textSpring(.4),textSpring(.4));
console.log(JSON.stringify({passed:true,textOvershoot:tp,cameraOvershoot:cp,meshRows:28}));
