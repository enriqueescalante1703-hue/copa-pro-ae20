import {phase,smooth,mix,spring} from './timeline.mjs';
export function createOverlay(config){
 const $=id=>document.getElementById(id);
 const groups={hook:['hook0','hook1'],intro:['intro0','intro1'],route:['route0','route1'],outro:['outro0','outro1']};
 function sync(){for(const [k,ids] of Object.entries(groups))ids.forEach((id,i)=>{$(id).textContent=config[k][i]});$('wordmark').textContent=config.brand;
 const c=document.createElement('canvas').getContext('2d');for(const [k,ids] of Object.entries(groups))for(const id of ids){let max=k==='hook'?132:k==='outro'?87:100;c.font=`600 ${max}px Geist, Arial, sans-serif`;let size=Math.min(max,max*916/Math.max(c.measureText($(id).textContent).width,1));$(id).style.fontSize=Math.max(64,size)+'px'}
 c.font='700 228px Geist';$('wordmark').style.fontSize=Math.min(228,228*900/Math.max(c.measureText(config.brand).width,1))+'px';}
 function set(id,x,y,{s=1,o=1,blur=0}={}){const e=$(id);e.style.transform=`translate3d(${x}px,${y}px,0) scale(${s})`;e.style.opacity=Math.max(0,Math.min(1,o));e.style.filter=`blur(${Math.max(0,blur)}px)`}
 function line(id,t,a,b,y,exit){const p=spring(phase(t,a,b)),out=smooth(phase(t,exit,exit+.45));set(id,80,y+mix(100,0,p)-530*out,{o:smooth(phase(t,a,a+.1))*(1-out),blur:18*(1-smooth(phase(t,a,a+.26)))+12*out,s:mix(.96,1,p)})}
 function paint(t){
 const p=spring(phase(t,.12,.85)),q=spring(phase(t,.95,1.65)),out=smooth(phase(t,1.85,2.3));
 set('hook0',80,780+mix(120,0,p)-70*q-700*out,{o:smooth(phase(t,.12,.22))*(1-out),blur:20*(1-smooth(phase(t,.12,.4)))+12*out,s:mix(.9,1,p)});
 set('hook1',80,940+mix(120,0,q)-700*out,{o:smooth(phase(t,.95,1.07))*(1-out),blur:20*(1-smooth(phase(t,.95,1.24)))+12*out,s:mix(.9,1,q)});
 line('intro0',t,4.25,4.95,148,5.95);line('intro1',t,4.5,5.2,265,5.95);
 line('route0',t,11.2,11.9,148,13.7);line('route1',t,11.42,12.12,265,13.7);
 const w=spring(phase(t,18.65,19.5));set('wordmark',80,130+mix(100,0,w),{o:smooth(phase(t,18.65,18.78)),blur:18*(1-smooth(phase(t,18.65,18.96))),s:mix(.93,1,w)});
 line('outro0',t,19.05,19.8,430,23);line('outro1',t,19.25,20,530,23);
 }
 return{paint,sync};
}
