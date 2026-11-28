// Load local GSAP first. Supply a deterministic paint(seconds) and font preparation.
async function registerMotionTimeline({id,duration,paint,prepare=async()=>{}}){
 await prepare();
 let time=0;const clock={};
 Object.defineProperty(clock,'time',{enumerable:true,get:()=>time,set:v=>{time=v;paint(v)}});
 const timeline=gsap.timeline({paused:true});
 timeline.fromTo(clock,{time:0},{time:duration,duration,ease:'none',immediateRender:false},0);
 window.__timelines=window.__timelines||{};
 window.__timelines[id]=timeline;
 paint(0);return timeline;
}
