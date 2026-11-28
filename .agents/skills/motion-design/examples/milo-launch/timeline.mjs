export const DURATION=22;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,p)=>a+(b-a)*p;
export const phase=(t,a,b)=>clamp((t-a)/(b-a));
export const smooth=p=>{p=clamp(p);return p*p*p*(p*(p*6-15)+10)};
export function spring(p,z=.66,w=11){p=clamp(p);const d=Math.sqrt(1-z*z),v=1-Math.exp(-z*w*p)*(Math.cos(w*d*p)+z/d*Math.sin(w*d*p));return mix(v,1,smooth(phase(p,.82,1)))}
export const taps=[{t:7.15,x:338,y:382,kind:'coffee'},{t:7.95,x:338,y:530,kind:'books'},{t:8.75,x:338,y:630,kind:'park'},{t:9.65,x:195,y:748,kind:'route'},{t:15.25,x:195,y:771,kind:'walk'}];
export function routePoint(p){const pts=[[92,302],[246,302],[246,460],[273,460],[273,559]];let d=clamp(p)*438;for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],n=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=n)return {x:mix(a[0],b[0],d/n),y:mix(a[1],b[1],d/n)};d-=n}return{x:273,y:559}}
export function uiState(t){return{selected:taps.slice(0,3).map(tap=>t>=tap.t),count:taps.slice(0,3).filter(tap=>t>=tap.t).length,map:smooth(phase(t,9.86,10.66)),route:smooth(phase(t,11.2,12.65)),walking:t>=15.25,walker:routePoint(smooth(phase(t,15.55,17.9))*.68),tap:taps.find(a=>t>=a.t-.18&&t<=a.t+.43)||null}}
export function stateAt(seconds){
 const t=clamp(Number(seconds)||0,0,DURATION),p=smooth(phase(t,1.95,4.6));
 const end=Math.PI*2+.055,tail=Math.max(0,t-4.6);
 let yaw=t<=4.6?mix(.055,end-.075,p):end-.075*Math.exp(-7*tail)*(Math.cos(10*tail)+.7*Math.sin(10*tail));
 let y=mix(-.9,-.65,smooth(phase(t,1.95,4))),scale=mix(.54,.78,smooth(phase(t,1.95,4.6))),pitch=mix(-.16,.015,p),roll=mix(.16,-.035,p),x=0;
 const focusIn=smooth(phase(t,6.18,7.06)),focusOut=smooth(phase(t,10.22,11.16)),focus=focusIn*(1-focusOut);
 const start=smooth(phase(t,14.1,14.92)),endOut=smooth(phase(t,18,19.3)),walkCamera=start*(1-endOut);
 const readUV={u:.5,v:mix(.58,.72,smooth(phase(t,7.15,8.9)))+.10*smooth(phase(t,9,9.58))};
 const ui=uiState(t),walkFollow=smooth(phase(t,15.55,16.35));
 const walkUV={u:mix(.5,ui.walker.x/390,walkFollow),v:mix(.84,ui.walker.y/844,walkFollow)};
 const camera={z:13.5+(6.6-13.5)*focus+(7.2-13.5)*walkCamera,focus:focus+walkCamera,u:mix(readUV.u,walkUV.u,walkCamera),v:mix(readUV.v,walkUV.v,walkCamera)};
 const steady=smooth(phase(t,6.18,7.06));yaw=mix(yaw,Math.PI*2+.015,steady);roll=mix(roll,0,steady);
 const outro=smooth(phase(t,18.2,19.5));x=mix(x,.35,outro);y=mix(y,-.95,outro);scale=mix(scale,.72,outro);yaw=mix(yaw,Math.PI*2-.18,outro);roll=mix(roll,-.08,outro);
 return{t,x,y,scale,yaw,pitch,roll,opacity:smooth(phase(t,1.96,2.22)),camera,ui,chapter:t<2?'hook':t<6.2?'introduce':t<10.5?'select':t<14.1?'route':t<18.2?'walk':'brand'};
}
