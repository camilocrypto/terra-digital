import * as T from '../vendor/three.module.min.js';
import {scenarios} from './scenarios.mjs';
const PALETTE={grass:0x9da66f,cliff:0xb79978,soil:0x796348,road:0xead4a9,leaf:0x9ab05f,olive:0x697c50,stone:0xf7d9ae,roof:0xc27c70,trunk:0x795840,glass:0x355b55};
function soft(n){return new T.MeshStandardMaterial({color:n,roughness:.93});}
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function texture(kind,gl){
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),r=random(921+kind.length),n=c.width;
 if(!ctx)return null;
 ctx.fillStyle={grass:'#d9d7ae',cliff:'#c9b198',road:'#e1c9a0',stone:'#e3c8a6',roof:'#ba7a6a',wood:'#c8976f'}[kind];ctx.fillRect(0,0,n,n);
 if(kind==='stone'||kind==='roof'){
  const h=kind==='stone'?16:12,w=kind==='stone'?27:13;
  for(let y=0,j=0;y<n;y+=h,j++)for(let x=-(j%2)*w/2;x<n;x+=w){
   ctx.fillStyle=`rgba(83,46,36,${.09+r()*.23})`;ctx.fillRect(x,y,w-1.5,h-1.3);
   ctx.fillStyle='rgba(255,240,190,.35)';ctx.fillRect(x+1,y+1,w-2.5,1);
   if(kind==='roof'){ctx.fillStyle='rgba(64,32,33,.21)';ctx.fillRect(x+w-3,y+1,1.6,h-.7);}
  }
 } else if(kind==='cliff'||kind==='wood'){
  for(let y=0;y<n;y+=kind==='wood'?8:11){
   ctx.strokeStyle=`rgba(69,42,28,${.10+r()*.20})`;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(27,y+r()*6,63,y-r()*8,96,y);ctx.stroke();
   ctx.strokeStyle='rgba(250,229,182,.25)';ctx.beginPath();ctx.moveTo(0,y+1);ctx.quadraticCurveTo(48,y+1+r()*4,96,y+1);ctx.stroke();
  }
 }
 for(let i=0;i<950;i++){
  let x=r()*n,y=r()*n;ctx.fillStyle=r()<.55?'rgba(62,57,35,.13)':'rgba(255,247,208,.21)';
  ctx.fillRect(x,y,kind==='grass'?.6+r()*2:.6+r()*1.5,.55+r()*1.1);
 }
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;
 // ExtrudeGeometry generates planar world-unit UVs; preserve micro-detail while orbiting.
 const repeat={grass:.66,cliff:.65,road:2,stone:1,roof:1.2,wood:1}[kind];tx.repeat.set(repeat,repeat);tx.anisotropy=Math.min(gl.capabilities.getMaxAnisotropy(),4);
 return tx;
}
function contactTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;const a=c.getContext('2d');
 if(!a)return null;
 const g=a.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(31,24,30,.63)');g.addColorStop(.34,'rgba(31,24,30,.49)');g.addColorStop(1,'rgba(31,24,30,0)');a.fillStyle=g;a.fillRect(0,0,64,64);
 return new T.CanvasTexture(c);
}
export function mount(host,slot,pins,onMode){
 let gl;
 try{gl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{onMode(false);return null;}
 gl.setPixelRatio(Math.min(devicePixelRatio||1,1.55));gl.outputColorSpace=T.SRGBColorSpace;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.32;gl.setClearColor(0,0);
 const sc=new T.Scene(), camera=new T.OrthographicCamera(-7,7,5,-5,.1,80);
 sc.add(new T.HemisphereLight(0xffefd2,0x625354,1.36));
 const sun=new T.DirectionalLight(0xffdfa9,2.75);sun.position.set(-5,10,7);sc.add(sun);
 const shade=new T.DirectionalLight(0xdbe5f4,.75);shade.position.set(7,1,-7);sc.add(shade);
 const terrain=new T.Group();sc.add(terrain);
 const m=Object.fromEntries(Object.entries(PALETTE).map(([k,c])=>[k,soft(c)]));
 for(const k of ['grass','cliff','road','stone','roof','trunk']){const kind=k==='trunk'?'wood':k;m[k].map=texture(kind,gl);}
 const shadowMat=new T.MeshBasicMaterial({map:contactTexture(),transparent:true,depthWrite:false,toneMapped:false,opacity:.84,polygonOffset:true,polygonOffsetFactor:-1});
 const shadowGeo=new T.PlaneGeometry(1,1);
 function shadow(x,z,w,h,y=-.014){if(!shadowMat.map)return;const o=new T.Mesh(shadowGeo,shadowMat);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.scale.set(w,h,1);terrain.add(o);}
 shadow(.25,.4,13,9,-.86);
 const terrainGeometry=new T.Shape();[[-5.5,-3.4],[-2.75,-4.0],[4.3,-3.75],[5.55,-2.6],[5.48,2.6],[3.4,4],[-3.9,3.7],[-5.55,2.4]].forEach(([x,z],i)=>i?terrainGeometry.lineTo(x,-z):terrainGeometry.moveTo(x,-z));terrainGeometry.closePath();
 for(const [y,depth,mat] of [[-.78,.52,m.cliff],[-.27,.23,m.grass]]){
  const o=new T.Mesh(new T.ExtrudeGeometry(terrainGeometry,{depth,bevelEnabled:true,bevelThickness:.045,bevelSize:.1,bevelSegments:1,curveSegments:1}),mat);o.rotation.x=-Math.PI/2;o.position.y=y;terrain.add(o);
 }
 const box=(w,h,dep,mat,x,y,z,ry=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,dep),mat);o.position.set(x,y,z);o.rotation.y=ry;terrain.add(o);return o;};
 function path(nodes,width=.29){
  for(let i=1;i<nodes.length;i++){const [a,b]=nodes[i-1],[c,d]=nodes[i];const dx=c-a,dz=d-b,L=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);box(width+.10,.012,L+width*.82,m.soil,(a+c)/2,.001,(b+d)/2,angle);box(width,.022,L+width*.73,m.road,(a+c)/2,.012,(b+d)/2,angle);}
 }
 path([[-4.3,1.2],[-2.9,1.95],[-1.8,1.15],[-.45,1.1],[.0,2.6]]);
 path([[0,2.6],[1.08,1.18],[2.6,.75],[3.7,-.1],[2.45,-1.83]]);
 path([[-.45,1.1],[-1.75,-.48],[-3.4,-1.85],[-2.55,-2.65],[-.7,-2.75],[2.45,-1.83]]);
 const hut=(x,z,w,dep,h,wall,roof)=>{
    shadow(x+.19,z-.08,w*2.05,dep*1.94,.025);
    box(w,h,dep,wall,x,h/2,z);
    const shape=new T.Shape();shape.moveTo(-w*.59,0);shape.lineTo(w*.59,0);shape.lineTo(0,w*.39);shape.closePath();
    const cap=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:dep+.2,bevelEnabled:false,curveSegments:1}),roof);cap.position.set(x,h-.01,z-(dep+.2)/2);terrain.add(cap);
    const slope=Math.hypot(w*.59,w*.39), tilt=Math.atan2(w*.39,w*.59);
    for(const side of [-1,1]){
     const panel=box(slope+.08,.035,dep+.28,roof,x+side*w*.299,h+w*.205,z);
     panel.rotation.z=-side*tilt;
    }
    const ridge=new T.Mesh(new T.CylinderGeometry(.047,.047,dep+.31,9),roof);ridge.rotation.x=Math.PI/2;ridge.position.set(x,h+w*.398,z);terrain.add(ridge);
    box(.27,h*.51,.035,m.glass,x,h*.26,z+dep/2+.019);
    for(const a of [-.29,.29])box(.14,.16,.04,m.glass,x+a*w,h*.68,z+dep/2+.023);
 };
 hut(-2.80,1.95,.98,.72,.61,m.stone,m.roof);hut(2.60,.75,1.22,.93,.80,m.stone,m.roof);
 hut(0,2.55,.78,.6,.48,m.stone,m.roof);
 box(1.03,.115,.76,m.trunk,-3.4,.055,-1.85);
 for(let i=0;i<4;i++)box(.057,.43,.058,m.trunk,-3.86+(i%2)*.92,.22,-2.15+Math.floor(i/2)*.62);
 const banner=soft(0xe9d79c);
 for(const dx of [-.49,.49])for(const dz of [-.38,.38])box(.046,.9,.046,m.trunk,2.45+dx,.45,-1.83+dz);
 box(1.12,.085,.93,banner,2.45,.93,-1.83);
 for(const dx of [-.35,.31])for(const dz of [-.11,.125])box(.19,.17,.19,m.roof,2.45+dx,.095,-1.83+dz);
 const positions=[], trellis=[];
 for(const [start,z,length,rows] of [[-2.8,-2.46,8,3],[.0,-.83,8,3],[-4.9,-.15,6,3],[2.22,1.95,7,2]]){
  for(let row=0;row<rows;row++){
   const rowZ=z+row*.39;
   let end=-1;
   for(let j=0;j<length;j++){const x=start+j*.28,z0=rowZ+j*.065;if(Math.hypot(x+3.4,z0+1.85)<.73||Math.hypot(x-2.45,z0+1.83)<.82)continue;positions.push([x,z0]);if(j%4===0||j===length-1)trellis.push([x,z0]);end=j;}
   if(end>0&&!((start===-2.8&&row>0)||(start===.0&&row<1))){const w=end*.287;box(w,.018,.155,m.soil,start+end*.14,.006,rowZ+end*.0325,-.228);}
  }
 }
 const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(.112,1),m.leaf,positions.length*2);
 const posts=new T.InstancedMesh(new T.BoxGeometry(.043,.30,.043),m.trunk,trellis.length);
 const stalks=new T.InstancedMesh(new T.CylinderGeometry(.024,.029,.217,5),m.trunk,positions.length);
 const dummy=new T.Object3D();
 trellis.forEach(([x,z],i)=>{dummy.position.set(x+.025,.15,z-.029);dummy.rotation.set(0,.17*(i%3),0);dummy.scale.set(1,1,1);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix);});
 positions.forEach(([x,z],i)=>{dummy.position.set(x,.105,z);dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);dummy.updateMatrix();stalks.setMatrixAt(i,dummy.matrix);
  for(let j=0;j<2;j++){dummy.position.set(x+(j-.5)*.115,.19+(i%3)*.019,z+(j-.5)*.052);dummy.rotation.y=(i%9)*.7;dummy.scale.set(1.31,.83+(i%5)*.073,1.04);dummy.updateMatrix();leaves.setMatrixAt(i*2+j,dummy.matrix);leaves.setColorAt(i*2+j,new T.Color([0xa5b86b,0x708348,0xc4a96b,0x88a154][i%4]));}
 });
 terrain.add(leaves,stalks,posts);
 const trees=[[-4.55,-2.64,.7],[-4.92,.55,.62],[-3.12,2.98,.57],[3.86,2.86,.83],[4.58,1.12,.78],[4.5,-2.22,.76],[1.35,-3.07,.57],[-.46,-3.27,.62]];
 for(const [x,z,h] of trees){
  shadow(x+.11,z+.04,h*1.8,h*1.65,.019);
  const t=new T.Mesh(new T.CylinderGeometry(.042,.067,h*.62,6),m.trunk);t.position.set(x,h*.32,z);terrain.add(t);
  const c=new T.Mesh(new T.IcosahedronGeometry(h*.4,1),m.olive);c.scale.set(.84,1.42,.76);c.position.set(x,h*.83,z);terrain.add(c);
  const branch=new T.Mesh(c.geometry,m.olive);branch.scale.set(.76,.92,.71);branch.position.set(x+h*.16,h*.68,z-h*.11);terrain.add(branch);
 }
 const ridges=[[-4.65,-3.14,.57,1.25],[-3.85,-3.12,.75,1.12],[-2.94,-3.37,.96,1.4],[-1.93,-3.52,.48,1.05],[4.69,-2.97,.63,.9]];
 for(const [x,z,y,w] of ridges){const ob=new T.Mesh(new T.DodecahedronGeometry(w*.55,0),soft(0xa38965));ob.scale.set(1.08,y,.7);ob.rotation.y=x;ob.position.set(x,y*.28,z);terrain.add(ob);}
 // Assemble static buildings and paths by material: keep mobile draw calls low.
 const batches=new Map();
 for(const obj of [...terrain.children]){
  if(!obj.isMesh||obj.isInstancedMesh||Array.isArray(obj.material)||obj.material.transparent)continue;
  if(!batches.has(obj.material))batches.set(obj.material,[]);
  batches.get(obj.material).push(obj);
 }
 for(const [material,meshes] of batches){
  if(meshes.length<2)continue;
  const parts=meshes.map(o=>{
   o.updateMatrix();
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   return g.applyMatrix4(o.matrix);
  });
  const merged=new T.BufferGeometry();
  for(const [attr,size] of [['position',3],['normal',3],['uv',2]]){
   const arrays=parts.map(g=>g.getAttribute(attr).array);
   const data=new Float32Array(arrays.reduce((n,a)=>n+a.length,0));
   let offset=0;
   for(const a of arrays){data.set(a,offset);offset+=a.length;}
   merged.setAttribute(attr,new T.BufferAttribute(data,size));
  }
  merged.computeBoundingSphere();
  for(const g of parts)g.dispose();
  terrain.remove(...meshes);terrain.add(new T.Mesh(merged,material));
 }
 const halos={};
 for(const [key,s] of Object.entries(scenarios)){
   const circle=new T.Mesh(new T.RingGeometry(.37,.47,32),new T.MeshBasicMaterial({color:0x883c50,side:T.DoubleSide,transparent:true,opacity:.68}));
   circle.rotation.x=-Math.PI/2;circle.position.set(s.x,.057,s.z);terrain.add(circle);halos[key]=circle;
 }
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let angle=-.54,target=angle,drag=null,raf=0,visible=true,stopped=false,active='cata',w=0,h=0;
 const ball=new T.Vector3();
 function draw(){
  if(!w||!h||stopped)return;
  camera.position.set(Math.sin(angle)*12.4,10.5,Math.cos(angle)*12.4);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  for(const pin of pins){const s=scenarios[pin.dataset.case];ball.set(s.x,1.07,s.z).project(camera);const clamp=(v,l,u)=>Math.max(l,Math.min(u,v));pin.style.setProperty('--x',clamp((ball.x*.5+.5)*100,10,90)+'%');pin.style.setProperty('--y',clamp((.5-ball.y*.5)*100,10,89)+'%');}
  for(const [key,obj] of Object.entries(halos))obj.visible=key===active;
  gl.render(sc,camera);
 }
 function queue(){if(!raf&&visible&&!stopped)raf=requestAnimationFrame(tick);}
 function tick(){raf=0;if(stopped||!visible)return;angle=reduce.matches?target:angle+(target-angle)*.17;if(Math.abs(target-angle)<.002)angle=target;draw();if(angle!==target)queue();}
 function resize(){w=host.clientWidth;h=host.clientHeight;if(!w||!h)return;const a=w/h,v=Math.max(4.1,7.45/a);camera.left=-v*a;camera.right=v*a;camera.top=v;camera.bottom=-v;camera.updateProjectionMatrix();gl.setSize(w,h,false);queue();}
 gl.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:target};gl.domElement.setPointerCapture(e.pointerId);});
 gl.domElement.addEventListener('pointermove',e=>{if(drag){target=Math.max(-1.25,Math.min(1.18,drag.a+(e.clientX-drag.x)*.007));queue();}});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])gl.domElement.addEventListener(ev,()=>{drag=null;});
 const fallback=pins.map(p=>[p,p.style.getPropertyValue('--x'),p.style.getPropertyValue('--y')]);
 const ro=new ResizeObserver(resize),io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)queue();});
 gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stopped=true;ro.disconnect();io.disconnect();gl.domElement.remove();for(const [p,x,y] of fallback){p.style.setProperty('--x',x);p.style.setProperty('--y',y);}onMode(false);},{once:true});
 slot.append(gl.domElement);onMode(true);ro.observe(host);io.observe(host);resize();
 return {select(key){active=key;queue();},rotate(){target=target>.44?-.54:Math.min(1,target+.54);queue();}};
}
