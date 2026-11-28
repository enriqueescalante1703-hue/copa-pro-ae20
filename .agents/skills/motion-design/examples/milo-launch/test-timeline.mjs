import assert from 'node:assert/strict';import {stateAt,uiState,taps,DURATION} from './timeline.mjs';
const vals=[];for(let t=0;t<=22;t+=.01){const s=stateAt(t);for(const k of ['x','y','scale','yaw','pitch','roll'])assert(Number.isFinite(s[k]));assert(s.camera.z>6);assert(s.camera.focus>=0&&s.camera.focus<=1.00001);assert(s.y-2.3*s.scale>-2.93);vals.push(s)}
for(const a of taps.slice(0,3)){assert(uiState(a.t-.001).count<uiState(a.t+.001).count)}
assert.equal(uiState(9.64).count,3);assert.equal(uiState(15.24).walking,false);assert.equal(uiState(15.26).walking,true);assert.equal(uiState(10.8).map,1);
for(const t of [0,2,4.6,7.15,9.65,12.5,15.25,17.5,22]){const a=JSON.stringify(stateAt(t));stateAt(20);stateAt(.5);assert.equal(a,JSON.stringify(stateAt(t)))}
for(let i=1;i<vals.length;i++){assert(Math.abs(vals[i].camera.z-vals[i-1].camera.z)<.2);assert(Math.abs(vals[i].camera.v-vals[i-1].camera.v)<.025)}
console.log('Pure timeline: 2200+ states, finite values, stable seeks, causal UI, no floor intersections, continuous camera: PASS');
