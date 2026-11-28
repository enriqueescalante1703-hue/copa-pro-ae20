import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
const ASSETS=window.__ASSETS;
const $=id=>document.getElementById(id);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,p)=>a+(b-a)*p;
const smooth=p=>{p=clamp(p);return p*p*p*(p*(p*6-15)+10)};
const phase=(t,a,b)=>clamp((t-a)/(b-a));
const CONFIG={width:1080,height:1920,duration:6,spinDuration:2.65,turns:1,background:'#f1f1f2',screenMesh:'Front_Screen',modelAuthor:'extraakash / Aakash Mansukhani',modelLicense:'Sketchfab Free Standard'};
let scene,camera,renderer,rig,model,screen,appTexture,customImage=null,playing=false,time=0,last=0,ready=false;
let appCanvas=document.createElement('canvas');appCanvas.width=1170;appCanvas.height=2532;const ctx=appCanvas.getContext('2d');
const photos={};
function rounded(x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
function text(s,x,y,size=16,color='#25382d',weight=400){ctx.font=`${weight} ${size}px Geist, Arial, sans-serif`;ctx.fillStyle=color;ctx.fillText(s,x,y)}
function line(points,color='#2b4533',w=2){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.stroke()}
function photo(img,x,y,w,h,r){ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.clip();const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale;ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);ctx.restore()}
function drawApp(t){
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,1170,2532);
 if(customImage){const im=customImage,s=Math.max(1170/im.width,2532/im.height);ctx.drawImage(im,(1170-im.width*s)/2,(2532-im.height*s)/2,im.width*s,im.height*s);appTexture.needsUpdate=true;return;}
 ctx.scale(3,3);ctx.fillStyle='#f6f6ed';ctx.fillRect(0,0,390,844);
 text('9:41',27,31,13,'#26382c',600);line([[309,30],[309,27],[314,30],[314,24],[319,30],[319,21]],'#26382c',2.4);rounded(336,21,25,12,3,'#26382c');rounded(361,25,2,4,1,'#26382c');rounded(338,23,18,8,1,'#f6f6ed');
 text('milo',26,91,31,'#294433',700);rounded(324,60,40,40,20,'#e7ebdf');text('А',337,86,16,'#50674f',600);
 text('Куда сегодня?',26,141,32,'#253b2b',600);text('Хороший день начинается с прогулки.',27,169,13,'#6c7c66');
 photo(photos.coffee,26,196,338,225,24);const grad=ctx.createLinearGradient(0,270,0,421);grad.addColorStop(0,'#10241a00');grad.addColorStop(1,'#10241ac9');ctx.save();ctx.beginPath();ctx.roundRect(26,196,338,225,24);ctx.clip();ctx.fillStyle=grad;ctx.fillRect(26,270,338,151);ctx.restore();
 rounded(43,213,89,27,13,'#f7f7edf0');text('Рядом с тобой',54,231,10,'#314832',500);text('За кофе и',44,363,28,'#ffffff',600);text('новыми историями',44,396,28,'#ffffff',600);
 text('Твои места',27,464,20,'#2d422f',600);text('Все',334,463,13,'#6d7e61',500);
 const picked=t>=3.75;
 for(let i=0;i<2;i++){const y=486+i*100;rounded(26,y,338,88,18,'#e9eddf');photo(photos[i?'park':'books'],36,y+10,68,68,12);text(i?'Зелёный час':'Между строк',117,y+32,17,'#2b412f',600);text(i?'Парк · 12 мин пешком':'Книжный · 5 мин пешком',117,y+55,12,'#73816a');rounded(324,y+28,28,28,14,picked?'#d3f277':'#f7f8f0');if(picked)line([[332,y+42],[337,y+47],[345,y+37]],'#2a4430',2);else {line([[332,y+42],[344,y+42]],'#607454',1.6);line([[338,y+36],[338,y+48]],'#607454',1.6)}}
 const press=1-.025*Math.sin(Math.PI*phase(t,4.5,4.8));ctx.save();ctx.translate(195,724);ctx.scale(press,press);rounded(-169,-26,338,56,20,'#d5f47a');text(t>=4.8?'Маршрут готов':'Собрать прогулку',-144,9,17,'#273f2b',600);line([[128,3],[145,3],[139,-3],[145,3],[139,9]],'#273f2b',2);ctx.restore();
 if(t>=4.8){let a=smooth(phase(t,4.8,5.2));ctx.globalAlpha=a;rounded(85,652+(1-a)*10,220,34,17,'#2c4734');text('3 места · 32 минуты пешком',103,674+(1-a)*10,12,'#f4f8e8',500);ctx.globalAlpha=1}
 // In-app navigation, not decorative film chrome.
 line([[57,788],[57,779],[67,770],[77,779],[77,788],[69,788],[69,782],[65,782],[65,788],[57,788]],'#47623c',1.7);ctx.beginPath();ctx.arc(195,780,10,0,Math.PI*2);ctx.strokeStyle='#9ba68e';ctx.lineWidth=1.7;ctx.stroke();line([[199,775],[193,778],[190,785],[196,782],[199,775]],'#9ba68e',1.4);line([[320,771],[320,790],[327,785],[334,790],[334,771],[320,771]],'#9ba68e',1.7);rounded(142,827,106,4,2,'#263a2b');
 appTexture.needsUpdate=true;
}
function stateAt(seconds){const t=clamp(seconds,0,CONFIG.duration),p=smooth(phase(t,0,CONFIG.spinDuration));
 const tail=Math.max(0,t-CONFIG.spinDuration),final=Math.PI*2*CONFIG.turns+.055;
 const end=final-.075;
 const yaw=t<=CONFIG.spinDuration?mix(.055,end,p):final-.075*Math.exp(-7*tail)*(Math.cos(10*tail)+.7*Math.sin(10*tail));
 return {t,yaw,pitch:mix(-.16,.015,p),roll:mix(.16,-.035,p),y:mix(-.58,0,smooth(phase(t,0,1.7))),scale:mix(.85,1,smooth(phase(t,0,2.3))),app:pickedAt(t)};
}
const pickedAt=t=>t>=4.8?'route':t>=3.75?'selected':'saved';
function paint(seconds){if(!ready)return;time=clamp(Number(seconds)||0,0,CONFIG.duration);const s=stateAt(time);rig.rotation.set(s.pitch,s.yaw,s.roll,'YXZ');rig.position.set(0,s.y,0);rig.scale.setScalar(s.scale);drawApp(time);renderer.render(scene,camera);$('progress').value=String(time);$('time').textContent=time.toFixed(1)+' / '+CONFIG.duration.toFixed(1);window.__state={...s,screenTextureVersion:appTexture.version};return s;}
function frame(now){if(playing){const dt=Math.min((now-last)/1000,.1);paint(time+dt);if(time>=CONFIG.duration){playing=false;$('play').textContent='Воспроизвести'}}last=now;requestAnimationFrame(frame)}
function play(){if(!ready)return;if(time>=CONFIG.duration)paint(0);playing=!playing;$('play').textContent=playing?'Пауза':'Воспроизвести';last=performance.now()}
function resize(){if(!renderer)return;const r=$('stage').getBoundingClientRect();renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(r.width,r.height,false);camera.aspect=9/16;camera.updateProjectionMatrix();if(ready)renderer.render(scene,camera)}
function pixelsBounds(){model.updateWorldMatrix(true,true);const box=new THREE.Box3().setFromObject(model);const pts=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])pts.push(new THREE.Vector3(x,y,z).project(camera));return {minX:Math.min(...pts.map(p=>p.x)),maxX:Math.max(...pts.map(p=>p.x)),minY:Math.min(...pts.map(p=>p.y)),maxY:Math.max(...pts.map(p=>p.y))}}
async function setScreen(source){if(!source){customImage=null;paint(time);return}const im=new Image();im.src=source;await im.decode();customImage=im;paint(time)}
async function init(){try{
 await Promise.all([document.fonts.load('400 16px Geist'),document.fonts.load('500 16px Geist'),document.fonts.load('600 16px Geist'),document.fonts.load('700 16px Geist')]);
 for(const n of ['coffee','books','park']){const im=new Image();im.src=ASSETS[n];await im.decode();photos[n]=im;}
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:true});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0,0);$('stage').prepend(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(27,9/16,.1,80);camera.position.set(0,.05,13.5);camera.lookAt(0,0,0);
 // Real reflection sources: large luminous cards in a neutral studio environment.
 const studio=new THREE.Scene();studio.background=new THREE.Color(.055,.055,.055);
 function card(w,h,x,y,z,power){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(power,power,power),side:THREE.DoubleSide}));mesh.position.set(x,y,z);mesh.lookAt(0,0,0);studio.add(mesh)}
 card(2.0,9,-5,2.5,3,7);card(1.35,8,4.5,1.5,-2.5,10);card(5,2.5,0,5,1,4);card(5,5,.7,1,6,.8);card(1.6,6,-3,0,-5,3.5);
 const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(studio,.025,.1,50).texture;scene.environmentIntensity=1;studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});pmrem.dispose();
 RectAreaLightUniformsLib.init();
 function area(w,h,x,y,z,intensity){const l=new THREE.RectAreaLight('#ffffff',intensity,w,h);l.position.set(x,y,z);l.lookAt(0,0,0);scene.add(l)}
 area(4,7,-4,3,5,5);area(2,6,4,1,-3,6);area(5,3,0,6,0,3);
 const key=new THREE.DirectionalLight('#ffffff',1.35);key.position.set(-3,7,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:24});key.shadow.bias=-.0002;key.shadow.normalBias=.014;key.shadow.radius=5;scene.add(key);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#f1f1f2',roughness:1,metalness:0}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.93;floor.receiveShadow=true;scene.add(floor);
 const buf=Uint8Array.from(atob(ASSETS.model),c=>c.charCodeAt(0)).buffer;const gltf=await new GLTFLoader().parseAsync(buf,'');model=gltf.scene;
 rig=new THREE.Group();scene.add(rig);rig.add(model);const inventory={meshes:0,triangles:0};model.traverse(o=>{if(o.isMesh){inventory.meshes++;inventory.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 const box=new THREE.Box3().setFromObject(model),sz=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(center);model.scale.multiplyScalar(4.6/sz.y);model.position.multiplyScalar(4.6/sz.y);
 screen=model.getObjectByName(CONFIG.screenMesh);if(!screen?.isMesh)throw Error('Screen mesh not found');
 // Preserve the original geometry, including the actual screen outline and cutouts.
 model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=false;const m=o.material;if(!m)return;if(m.normalScale)m.normalScale.multiplyScalar(.2);
  if(/Side_Panel|Aniso/.test(m.name)){m.roughness=Math.max(.22,m.roughness);m.metalness=1;}
  if(m.name==='COLOUR_Black_Backpanel'){m.transparent=false;m.opacity=1;m.depthWrite=true;m.roughness=.4;m.needsUpdate=true;}
  if(m.name==='BASE_Glass'){o.material=new THREE.MeshPhysicalMaterial({name:'Optical glass',color:'#ffffff',roughness:.025,metalness:0,transmission:.98,thickness:.02,ior:1.52,envMapIntensity:1,iridescence:.18,iridescenceIOR:1.35,iridescenceThicknessRange:[80,180]});o.castShadow=false;}
 });
 const geo=screen.geometry.clone(),pos=geo.attributes.position;geo.computeBoundingBox();const b=geo.boundingBox,uv=new Float32Array(pos.count*2);for(let i=0;i<pos.count;i++){uv[i*2]=(pos.getX(i)-b.min.x)/(b.max.x-b.min.x);uv[i*2+1]=(pos.getY(i)-b.min.y)/(b.max.y-b.min.y)}geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));screen.geometry=geo;
 appTexture=new THREE.CanvasTexture(appCanvas);appTexture.colorSpace=THREE.SRGBColorSpace;appTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());screen.material=new THREE.MeshPhysicalMaterial({name:'Milo OLED under cover glass',color:'#020202',emissive:'#ffffff',emissiveMap:appTexture,emissiveIntensity:1.05,metalness:0,roughness:.12,clearcoat:1,clearcoatRoughness:.035,ior:1.5,specularIntensity:.45,side:THREE.FrontSide});screen.castShadow=false;
 ready=true;window.__ready=true;window.iPhonePreset={config:CONFIG,paint,seek:paint,setScreen,resetScreen:()=>setScreen(null),getState:()=>stateAt(time),getBounds:pixelsBounds,getInfo:()=>({triangles:inventory.triangles,meshes:inventory.meshes,renderedTriangles:renderer.info.render.triangles,screen:screen.name,webgl:renderer.getContext().getParameter(renderer.getContext().VERSION),size:sz.toArray(),screenUV:!!screen.geometry.attributes.uv}),pause:()=>{playing=false;$('play').textContent='Воспроизвести'},getMatrix:()=>{model.updateWorldMatrix(true,true);return screen.matrixWorld.toArray()}};
 $('loading').hidden=true;$('play').disabled=false;$('replay').disabled=false;resize();const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;paint(reduced?6:0);if(!reduced)play();requestAnimationFrame(frame);
 }catch(e){window.__error=String(e);$('loading').textContent='Не удалось открыть 3D: '+e.message+'. Нужен браузер с WebGL 2.';console.error(e)}}
$('play').onclick=play;$('replay').onclick=()=>{if(!ready)return;paint(0);playing=false;play()};$('progress').oninput=e=>{playing=false;$('play').textContent='Воспроизвести';paint(e.target.value)};
$('upload').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!f.type.startsWith('image/'))return;const fr=new FileReader();fr.onload=()=>setScreen(fr.result);fr.readAsDataURL(f)};$('reset').onclick=()=>setScreen(null);
new ResizeObserver(resize).observe($('stage'));init();
