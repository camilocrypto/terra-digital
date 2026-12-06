import * as T from './vendor/three.module.min.js';
const W=2.44,H=3.18,edge=-W/2;
const color={gold:'#e7bb85',paper:'#f4e3c5',ink:'#603e3a',red:'#723349'};
const ink=(c,t,x,y,f,col)=>{c.font=f;c.fillStyle=col;c.fillText(t,x,y);};
const line=(c,x,y,x2,y2,col,wide=1)=>{c.beginPath();c.strokeStyle=col;c.lineWidth=wide;c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();};
const ring=(c,x,y,r,col,wide=2)=>{c.beginPath();c.strokeStyle=col;c.lineWidth=wide;c.arc(x,y,r,0,Math.PI*2);c.stroke();};
function sigil(c,x,y,r,col){
 ring(c,x,y,r,col,2);c.setLineDash([3,4]);ring(c,x,y,r*.83,col,1.6);c.setLineDash([]);
 c.beginPath();c.moveTo(x-r*.74,y+r*.25);c.lineTo(x-r*.31,y-r*.2);c.lineTo(x-r*.05,y+r*.01);c.lineTo(x+r*.34,y-r*.45);c.lineTo(x+r*.77,y+r*.25);c.closePath();c.strokeStyle=col;c.stroke();
 line(c,x-r*.72,y+r*.42,x+r*.72,y+r*.42,col,1.5);ring(c,x-r*.31,y-r*.47,r*.105,col,1.5);
}
function surface(fn){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=672;
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 const paint=(...args)=>{ctx.clearRect(0,0,512,672);fn(ctx,...args);map.needsUpdate=true;};
 return {map,paint};
}
function cover(c){
 const fill=c.createLinearGradient(0,0,512,672);fill.addColorStop(0,'#934b5e');fill.addColorStop(.45,'#74364a');fill.addColorStop(1,'#522333');c.fillStyle=fill;c.fillRect(0,0,512,672);
 c.fillStyle='#4f2339';c.fillRect(0,0,44,672);line(c,46,0,46,672,'#ad6571',2);
 c.strokeStyle=color.gold;c.lineWidth=2;c.strokeRect(61,34,420,604);c.globalAlpha=.55;c.lineWidth=1;c.strokeRect(71,44,400,584);c.globalAlpha=1;
 sigil(c,271,228,77,color.gold);
 c.textAlign='center';ink(c,'Terrua',270,408,'100px Georgia',color.gold);
 ink(c,'B I T Á C O R A   D E L   V I Ñ E D O',270,457,'16px system-ui',color.gold);
 line(c,210,517,330,517,color.gold,1.2);ink(c,'V I Ñ E D O   D E   E J E M P L O',270,580,'14px system-ui',color.gold);
}
function paper(c,left=false){
 const fill=c.createLinearGradient(0,0,512,0);
 if(left){fill.addColorStop(0,'#f0ddbc');fill.addColorStop(.72,'#faedcf');fill.addColorStop(1,'#d6b593');}
 else{fill.addColorStop(0,'#d8bb9b');fill.addColorStop(.18,'#f6e8c7');fill.addColorStop(1,'#f2e0bd');}
 c.fillStyle=fill;c.fillRect(0,0,512,672);
 c.strokeStyle='#b79372';c.lineWidth=1.5;c.strokeRect(28,28,456,616);
}
function inside(c){
 paper(c,true);c.textAlign='center';sigil(c,255,245,91,'#a47558');
 ink(c,'Cuaderno del viñedo',256,412,'43px Georgia',color.ink);ink(c,'V I Ñ E D O   D E   E J E M P L O',256,455,'16px system-ui',color.ink);
 line(c,190,497,322,497,'#b48a69',1.8);ink(c,'SOCIO  ·  TR-024',256,544,'bold 18px system-ui',color.ink);
}
function content(c,s){
 paper(c);c.textAlign='left';ink(c,'B I T Á C O R A   /   T R - 0 2 4',60,80,'bold 15px system-ui',color.red);
 if(!s)return;
 const benefits=s.chapter==='benefits';
 ink(c,benefits?'Beneficios':'Historial',58,150,'65px Georgia',color.ink);
 line(c,62,171,450,171,'#b28b6e',1.5);
 if(benefits){
   ink(c,'NIVEL ACTUAL',62,228,'bold 16px system-ui',color.red);ink(c,s.t.level,60,280,'49px Georgia',color.ink);
   const words=s.t.reward.split(' ');let part='',y=356;
   for(const word of words){const next=part?part+' '+word:word;c.font='28px Georgia';if(c.measureText(next).width>390&&part){ink(c,part,62,y,'28px Georgia',color.ink);part=word;y+=37;}else part=next;}
   if(part)ink(c,part,62,y,'28px Georgia',color.ink);
   sigil(c,382,510,57,'#a67857');
 }else{
   s.items.forEach(([type,detail],i)=>{const y=223+i*88;ring(c,75,y-8,9,'#9f5e53',2);ink(c,type,101,y,'34px Georgia',color.ink);ink(c,detail,103,y+30,'20px system-ui',color.ink);line(c,61,y+46,449,y+46,'#c6a98b');});
 }
 ink(c,s.n+(s.n===1?' ACTIVIDAD':' ACTIVIDADES'),62,618,'bold 16px system-ui',color.red);
}
const paperEdge=(()=>{let m;return ()=>{if(m)return m;const c=document.createElement('canvas');c.width=128;c.height=48;const x=c.getContext('2d');x.fillStyle='#ead1a5';x.fillRect(0,0,128,48);for(let i=1;i<48;i+=3)line(x,0,i,128,i,i%2?'#ae8966':'#c29d78',1);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;m=new T.MeshStandardMaterial({map:tx,roughness:.89});return m;};})();
export function createBook(host,slot,onLost){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0x000000,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.1,30),book=new T.Group();
 scene.add(book);camera.position.set(.02,.86,8);camera.lookAt(0,0,0);
 scene.add(new T.HemisphereLight(0xffe1cc,0x624256,1.55));
 const key=new T.DirectionalLight(0xffe0ba,2.1);key.position.set(-4,6,7);scene.add(key);
 const rim=new T.DirectionalLight(0xe5abc4,1.1);rim.position.set(5,-2,-2);scene.add(rim);
 function std(c,roughness=.82){return new T.MeshStandardMaterial({color:c,roughness});}
 function box(parent,w,h,d,mat,x,y,z){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);parent.add(o);return o;}
 function face(parent,w,h,tex,x,z,back=false){
   const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
   p.position.set(x,0,z);if(back)p.rotateY(Math.PI);parent.add(p);return p;
 }
 const leather=std(0x693145),pages=std(0xe5cc9f),title=surface(cover),endpaper=surface(inside),sheet=surface(content),previous=surface(content);
 title.paint();endpaper.paint();sheet.paint();previous.paint();
 const back=box(book,W+.13,H+.13,.13,leather,.015,0,-.21);
 const stack=box(book,W-.06,H-.09,.32,[paperEdge(),paperEdge(),paperEdge(),paperEdge(),pages,pages],.02,0,.005);
 face(book,W-.06,H-.09,sheet.map,.02,.171);
 const binding=new T.Mesh(new T.CylinderGeometry(.135,.135,H+.11,22),leather);binding.position.set(edge+.014,0,-.07);book.add(binding);
 const spine=std(0xa26862,.8);
 for(const y of [-1.35,-.9,.9,1.35]){const band=new T.Mesh(new T.CylinderGeometry(.142,.142,.034,22),spine);band.position.set(binding.position.x,y,binding.position.z);book.add(band);}
 const coverHinge=new T.Group();coverHinge.position.set(edge,0,.247);book.add(coverHinge);
 box(coverHinge,W+.08,H+.12,.095,leather,W/2-.012,0,0);
 face(coverHinge,W+.006,H+.058,title.map,W/2-.005,.050);
 face(coverHinge,W-.027,H-.035,endpaper.map,W/2,-.052,true);
 const turning=new T.Group();turning.position.set(edge+.022,0,.18);book.add(turning);turning.visible=false;
 face(turning,W-.082,H-.093,previous.map,(W-.082)/2,.005);
 face(turning,W-.082,H-.093,endpaper.map,(W-.082)/2,-.005,true);
 const ribbonMesh=box(book,.14,.54,.023,std(0xa85c45),.77,-1.45,.15);ribbonMesh.rotation.z=-.105;
 const lowMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let current=null,f=0,openTarget=0,spin=0,turnStart=-1,raf=0,paused=false,aspect=1,width=0,height=0;
 function size(){
   const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
   width=w;height=h;aspect=w/h;renderer.setSize(w,h,false);draw();
 }
 function draw(){
   const viewW=4.05+2.05*f, viewH=Math.max(3.94,viewW/aspect);
   camera.left=-viewH*aspect/2;camera.right=-camera.left;camera.top=viewH/2;camera.bottom=-camera.top;camera.updateProjectionMatrix();
   coverHinge.rotation.y=-Math.PI*f;book.position.x=1.2*f;
   book.rotation.set(.15-.06*f,(-.27+.19*f)+spin,-.15+.135*f);
   if(width&&height)renderer.render(scene,camera);
 }
 function go(){if(!raf&&!paused)raf=requestAnimationFrame(frame);}
 function frame(now){
   raf=0;if(paused)return;
   f+=(openTarget-f)*.17;if(Math.abs(openTarget-f)<.002)f=openTarget;
   if(turnStart>=0){
     const v=Math.min(1,(now-turnStart)/570),ease=v*v*(3-2*v);
     turning.rotation.y=-Math.PI*ease;turning.visible=v<1;if(v>=1)turnStart=-1;
   }
   draw();if(f!==openTarget||turnStart>=0)go();
 }
 function update(state,animate){
   paused=false;
   if(!width||!height)size();
   if(animate&&current&&f>.86&&!lowMotion.matches){previous.paint(current);turnStart=performance.now();turning.rotation.y=0;turning.visible=true;}else if(turnStart>=0){turnStart=-1;turning.visible=false;}
   current=state;sheet.paint(state);openTarget=state.open?1:0;
   if(lowMotion.matches){f=openTarget;draw();}else go();
 }
 let drag=null;
 renderer.domElement.addEventListener('pointerdown',e=>{if(lowMotion.matches)return;drag={x:e.clientX,start:spin};renderer.domElement.setPointerCapture(e.pointerId);});
 renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;spin=T.MathUtils.clamp(drag.start+(e.clientX-drag.x)*.0035,-.36,.36);go();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(type,()=>{drag=null;});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();observer.disconnect();onLost();},{once:true});
 function pause(){paused=true;if(raf)cancelAnimationFrame(raf);raf=0;}
 renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.style.touchAction='pan-y';renderer.domElement.style.cursor='grab';
 slot.append(renderer.domElement);const observer=new ResizeObserver(size);observer.observe(host);size();
 return {update,pause};
}
