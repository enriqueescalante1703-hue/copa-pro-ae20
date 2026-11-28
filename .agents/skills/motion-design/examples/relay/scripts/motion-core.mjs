export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const phase=(t,a,b)=>clamp((t-a)/(b-a));
export const quint=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)};
export function spring(t,{damping=.56,frequency=11,settleFrom=.82}={}){
 t=clamp(t);const d=Math.sqrt(1-damping*damping);
 const v=1-Math.exp(-damping*frequency*t)*(Math.cos(frequency*d*t)+damping/d*Math.sin(frequency*d*t));
 return mix(v,1,quint(phase(t,settleFrom,1)));
}
export const textSpring=t=>spring(t);
export const cameraSpring=t=>spring(t,{damping:.72,frequency:10,settleFrom:.8});
export const bezier=(a,b,c,d,p)=>{const q=1-p;return q*q*q*a+3*q*q*p*b+3*q*p*p*c+p*p*p*d};
export function meshRow(index,rows,height,curve){
 const s=((index+.5)/rows-.5),angle=curve*s;
 return {y:curve>.00001?Math.sin(angle)/curve*height-s*height:0,z:curve>.00001?(1-Math.cos(angle))/curve*height:0,rotateX:curve>.00001?angle*180/Math.PI:0};
}
