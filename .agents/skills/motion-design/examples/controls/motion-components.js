/* Motion Controls — dependency-free DOM components. MIT, 2026. */
(()=>{'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
class Spring{
 constructor(x,draw){this.x=x;this.v=0;this.target=x;this.draw=draw;this.raf=0;this.last=0;this.stiffness=180;this.damping=26;draw(x)}
 stop(){cancelAnimationFrame(this.raf);this.raf=0;this.last=0}
 set(x){this.stop();this.x=this.target=x;this.v=0;this.draw(x)}
 to(x,v=this.v){this.target=x;this.v=v;if(reduce()){this.set(x);return}if(!this.raf){this.last=performance.now();this.raf=requestAnimationFrame(t=>this.step(t))}}
 step(t){const dt=Math.min((t-this.last)/1000,.032);this.last=t;let n=Math.ceil(dt/.008),h=dt/n;for(let i=0;i<n;i++){this.v+=(-this.stiffness*(this.x-this.target)-this.damping*this.v)*h;this.x+=this.v*h}this.draw(this.x);if(Math.abs(this.x-this.target)<.0005&&Math.abs(this.v)<.004){this.set(this.target)}else this.raf=requestAnimationFrame(t=>this.step(t))}
}
const rubber=(x,min,max)=>x<min?min-1.4*(1-Math.exp((x-min)/1.4)):x>max?max+1.4*(1-Math.exp((max-x)/1.4)):x;
const project=v=>(v/1000)*.998/(1-.998);
function gesture(el,spring,{axis='y',scale=58,min=0,max=10,step=1,change=()=>{},start=()=>{}}={}){
 let down=false,prev=0,last=0,v=0,raw=0,moved=0,wheelTimer=0,pointer=null;
 const coord=e=>axis==='y'?e.clientY:e.clientX;
 const snap=()=>{const target=clamp(Math.round((spring.x+project(v))/step)*step,min,max);spring.to(target,v);change(target)};
 const pd=e=>{if(e.button!==0&&e.pointerType==='mouse')return;start();clearTimeout(wheelTimer);spring.stop();down=true;pointer=e.pointerId;el.setPointerCapture(pointer);prev=coord(e);last=e.timeStamp;raw=spring.x;v=0;moved=0};
 const pm=e=>{if(!down||e.pointerId!==pointer)return;const cur=coord(e),delta=cur-prev,dt=Math.max(1,e.timeStamp-last);raw-=delta/scale;v=.35*v+.65*(-delta/scale)*1000/dt;moved+=Math.abs(delta);spring.x=rubber(raw,min,max);spring.draw(spring.x);prev=cur;last=e.timeStamp};
 const pu=e=>{if(!down||e.pointerId!==pointer)return;down=false;if(el.hasPointerCapture(pointer))el.releasePointerCapture(pointer);if(e.timeStamp-last>90)v=0;if(e.type==='pointercancel')v=0;snap()};
 const wh=e=>{e.preventDefault();start();spring.stop();v=0;const multiplier=e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1;const delta=(axis==='x'&&Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*multiplier;spring.x=clamp(spring.x+delta/scale,min,max);spring.draw(spring.x);clearTimeout(wheelTimer);wheelTimer=setTimeout(snap,110)};
 const key=e=>{let next=null;const cur=Math.round(spring.x/step)*step;if(['ArrowDown','ArrowRight'].includes(e.key))next=cur+step;if(['ArrowUp','ArrowLeft'].includes(e.key))next=cur-step;if(e.key==='Home')next=min;if(e.key==='End')next=max;if(next!==null){e.preventDefault();start();next=clamp(next,min,max);spring.to(next);change(next)}};
 for(const [event,fn]of Object.entries({pointerdown:pd,pointermove:pm,pointerup:pu,pointercancel:pu,lostpointercapture:pu,keydown:key}))el.addEventListener(event,fn);el.addEventListener('wheel',wh,{passive:false});
 return()=>{clearTimeout(wheelTimer);for(const [event,fn]of Object.entries({pointerdown:pd,pointermove:pm,pointerup:pu,pointercancel:pu,lostpointercapture:pu,keydown:key}))el.removeEventListener(event,fn);el.removeEventListener('wheel',wh)};
}
class WheelPicker{
 constructor(el,{items=['Думать','Писать','Создавать','Проверять','Отправлять'],value=2,label='Выбор действия',onChange=()=>{},onInteract=()=>{}}={}){
 if(!items.length)throw Error('WheelPicker requires items');this.el=el;this.items=items.map(String);this.change=onChange;el.classList.add('mc-wheel');el.tabIndex=0;el.setAttribute('role','spinbutton');el.setAttribute('aria-label',label);el.setAttribute('aria-valuemin',0);el.setAttribute('aria-valuemax',items.length-1);
 el.innerHTML='<div class="mc-wheel-window" aria-hidden="true"></div><div class="mc-wheel-marker" aria-hidden="true"></div>';this.nodes=this.items.map(text=>{let n=document.createElement('div');n.className='mc-wheel-item';n.textContent=text;n.setAttribute('aria-hidden','true');el.append(n);return n});
 this.spring=new Spring(clamp(value,0,items.length-1),x=>this.draw(x));this.cleanup=gesture(el,this.spring,{max:items.length-1,change:x=>onChange(items[x],x),start:onInteract});
 }
 draw(x){this.position=x;let selected=clamp(Math.round(x),0,this.items.length-1);this.el.setAttribute('aria-valuenow',selected);this.el.setAttribute('aria-valuetext',this.items[selected]);this.nodes.forEach((n,i)=>{const d=i-x,a=clamp(d*.40,-1.53,1.53),y=Math.sin(a)*145,opacity=Math.max(0,1-Math.abs(d)*.29);n.style.transform=`translateY(${y}px) rotateX(${-a*180/Math.PI}deg) scale(${1-Math.min(Math.abs(d),3)*.055})`;n.style.opacity=Math.abs(d)>2.65?0:opacity;n.style.color=Math.abs(d)<.5?'var(--mc-ink)':'var(--mc-muted)';n.style.fontWeight=Math.abs(d)<.5?'600':'500'})}
 setValue(index,{animate=true}={}){index=clamp(index,0,this.items.length-1);animate?this.spring.to(index):this.spring.set(index)}
 renderAt(position){this.spring.set(position)}get value(){return clamp(Math.round(this.position),0,this.items.length-1)}destroy(){this.cleanup();this.spring.stop();this.el.replaceChildren()}
}
class RollingNumber{
 constructor(el,{value=247,digits=3,label='Количество'}={}){this.el=el;this.digits=digits;el.classList.add('mc-odometer');el.setAttribute('role','img');this.label=label;this.nodes=Array.from({length:digits},()=>{const n=document.createElement('div');n.className='mc-digit';n.setAttribute('aria-hidden','true');for(let k=0;k<3;k++)n.append(document.createElement('span'));el.append(n);return [...n.children]});this.spring=new Spring(value,x=>this.draw(x))}
 draw(x){x=clamp(x,0,10**this.digits-1);this.position=x;this.el.setAttribute('aria-label',`${this.label}: ${Math.round(x)}`);this.nodes.forEach((nodes,j)=>{const base=10**(this.digits-1-j),q=x/base,n=Math.floor(q),f=q-n;/* Carry only in the final unit before a higher digit turns. */const travel=base===1?f:clamp((x%base)-(base-1),0,1);nodes.forEach((node,k)=>{node.textContent=((n+k-1)%10+10)%10;node.style.transform=`translateY(${(k-1-travel)*100}%)`})})}
 setValue(n,{animate=true}={}){n=clamp(n,0,10**this.digits-1);animate?this.spring.to(n):this.spring.set(n)}renderAt(n){this.spring.set(n)}destroy(){this.spring.stop();this.el.replaceChildren()}
}
class SegmentedControl{
 constructor(el,{items=['Текст','Аудио','Видео'],value=0,label='Формат',onChange=()=>{},onInteract=()=>{}}={}){this.el=el;this.items=items;this.onChange=onChange;this.onInteract=onInteract;el.classList.add('mc-segments');el.setAttribute('role','radiogroup');el.setAttribute('aria-label',label);this.thumb=document.createElement('div');this.thumb.className='mc-segment-thumb';this.thumb.setAttribute('aria-hidden','true');el.append(this.thumb);this.buttons=items.map((text,i)=>{const b=document.createElement('button');b.textContent=text;b.type='button';b.setAttribute('role','radio');b.onclick=()=>{onInteract();this.setValue(i);onChange(text,i)};b.onkeydown=e=>{let n=e.key==='ArrowRight'?(i+1)%items.length:e.key==='ArrowLeft'?(i-1+items.length)%items.length:e.key==='Home'?0:e.key==='End'?items.length-1:null;if(n!==null){e.preventDefault();this.buttons[n].focus();this.buttons[n].click()}};el.append(b);return b});this.spring=new Spring(value,x=>this.draw(x))}
 draw(x){this.position=x;this.thumb.style.width=`calc((100% - 10px) / ${this.items.length})`;this.thumb.style.transform=`translateX(${x*100}%)`;this.buttons.forEach((b,i)=>{let active=i===Math.round(x);b.setAttribute('aria-checked',active);b.tabIndex=active?0:-1})}
 setValue(n,{animate=true}={}){n=clamp(n,0,this.items.length-1);animate?this.spring.to(n):this.spring.set(n)}renderAt(n){this.spring.set(n)}destroy(){this.spring.stop();this.el.replaceChildren()}
}
class RulerPicker{
 constructor(el,{value=60,min=0,max=120,unit='fps',label='Частота кадров',onChange=()=>{},onInteract=()=>{}}={}){this.el=el;this.min=min;this.max=max;this.unit=unit;el.classList.add('mc-ruler-wrap');this.output=document.createElement('div');this.output.className='mc-ruler-value';this.num=document.createElement('span');this.output.append(this.num);const small=document.createElement('small');small.textContent=unit;this.output.append(small);el.append(this.output);this.track=document.createElement('div');this.track.className='mc-ruler';this.track.tabIndex=0;for(const[k,v]of Object.entries({role:'slider','aria-label':label,'aria-valuemin':min,'aria-valuemax':max}))this.track.setAttribute(k,v);this.ticks=[];for(let i=min;i<=max;i++){const n=document.createElement('div');n.className='mc-tick'+(i%10===0?' major':'');n.setAttribute('aria-hidden','true');if(i%10===0){let label=document.createElement('span');label.textContent=i;n.append(label)}this.track.append(n);this.ticks.push([i,n])}const indicator=document.createElement('div');indicator.className='mc-ruler-pointer';indicator.setAttribute('aria-hidden','true');this.track.append(indicator);el.append(this.track);this.spring=new Spring(value,x=>this.draw(x));this.cleanup=gesture(this.track,this.spring,{axis:'x',scale:14,min,max,change:x=>onChange(x),start:onInteract})}
 draw(x){this.position=x;this.num.textContent=Math.round(x);this.track.setAttribute('aria-valuenow',clamp(Math.round(x),this.min,this.max));this.track.setAttribute('aria-valuetext',`${clamp(Math.round(x),this.min,this.max)} ${this.unit}`);this.ticks.forEach(([i,n])=>n.style.transform=`translateX(${(i-x)*14}px)`)}setValue(n,{animate=true}={}){n=clamp(n,this.min,this.max);animate?this.spring.to(n):this.spring.set(n)}renderAt(n){this.spring.set(n)}destroy(){this.cleanup();this.spring.stop();this.el.replaceChildren()}
}
window.MotionControls={WheelPicker,RollingNumber,SegmentedControl,RulerPicker,Spring,project};
})();
