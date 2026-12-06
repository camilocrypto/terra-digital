const activities=Object.freeze({
 compra:['Compra','Botella en tienda'],
 visita:['Visita','Recorrido por el viñedo'],
 cata:['Cata','Degustación en bodega'],
 evento:['Evento','Encuentro en el viñedo']
});
export function tier(n){
 if(n>=6)return {level:'Reserva',max:6,next:'Alcanzaste el nivel más alto de esta demo.',reward:'Visita privada a la bodega'};
 const first=n<3, max=first?3:6, left=max-n;
 return {level:first?'Explorador':'De la casa',max,next:left+' '+(left===1?'actividad':'actividades')+' para desbloquear '+(first?'una cata especial.':'una visita privada.'),reward:first?'Acceso anticipado a la agenda':'Invitación a una cata especial'};
}
export function start(doc=document,env=window,load=()=>import('./book.mjs')){
 const id=s=>doc.getElementById(s), viewer=id('viewer'), toggle=id('book-toggle'), flip=id('page'), plain=id('plain');
 let keys=['compra'],open=false,chapter='history',model=null,loading=false,failed=false,wants3d=!env.navigator?.connection?.saveData;
 function openBook(value){open=value;viewer.dataset.open=String(open);toggle.textContent=open?'Cerrar libro':'Abrir libro';toggle.setAttribute('aria-pressed',String(open));}
 function render(flipPage=false,notice=''){
   const n=keys.length,t=tier(n),items=keys.slice(-4).reverse().map(k=>activities[k]);
   id('level').textContent=t.level;
   id('count').textContent=n+' '+(n===1?'actividad':'actividades');
   id('progress').max=t.max;id('progress').value=Math.min(n,t.max);
   id('next').textContent=t.next;id('reward').textContent=t.reward;
   const rows=items.map(([type,detail])=>{const li=doc.createElement('li'),b=doc.createElement('b'),span=doc.createElement('span');b.textContent=type;span.textContent=detail;li.append(b,span);return li;});
   id('history').replaceChildren(...rows);
   flip.textContent=chapter==='history'?'Ver beneficios':'Ver historial';
   id('flat-label').textContent=chapter==='history'?'ÚLTIMO REGISTRO':'NIVEL ACTUAL';
   id('flat-title').textContent=chapter==='history'?items[0][0]:t.level;
   id('flat-sub').textContent=chapter==='history'?items[0][1]:t.reward;
   if(model&&wants3d)model.update({open,chapter,items,t,n},flipPage);
   if(notice)id('live').textContent=notice+' Nivel: '+t.level+'. '+t.next;
 }
 const showMode=()=>{viewer.dataset.render=(wants3d&&model)?'webgl':'flat';plain.textContent=wants3d?'Vista liviana':'Activar 3D';plain.setAttribute('aria-pressed',String(!wants3d));};
 async function enable(){
   if(model||loading||failed)return;
   loading=true;
   try{
     const m=await load();model=m.createBook(id('scene'),id('canvas-slot'),()=>{model=null;failed=true;wants3d=false;plain.hidden=true;showMode();});
     showMode();render();
   }catch(error){console.debug('Terrua usa la vista liviana:',error?.message);failed=true;wants3d=false;plain.hidden=true;showMode();}
   finally{loading=false;}
 }
 toggle.addEventListener('click',()=>{openBook(!open);render();});
 flip.addEventListener('click',()=>{const already=open;openBook(true);chapter=chapter==='history'?'benefits':'history';render(already,chapter==='benefits'?'Página de beneficios.':'Página de historial.');});
 id('start').addEventListener('click',()=>{openBook(true);render();});
 plain.addEventListener('click',()=>{wants3d=!wants3d;if(!wants3d)model?.pause();showMode();if(wants3d){enable();render();}});
 id('reset').addEventListener('click',()=>{id('stamp').hidden=true;keys=['compra'];chapter='history';openBook(false);render(false,'Demo reiniciada.');});
 doc.querySelectorAll('[data-add]').forEach(btn=>btn.addEventListener('click',()=>{
   const k=btn.dataset.add;if(!Object.hasOwn(activities,k))return;
   const already=open;keys.push(k);openBook(true);chapter='history';render(already,activities[k][0]+' registrada.');
   const stamp=id('stamp');id('stamp-text').textContent='Sello de '+activities[k][0].toLowerCase()+' agregado';stamp.hidden=false;stamp.getAnimations?.().forEach(a=>a.cancel());
   if(!env.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)stamp.animate?.([{transform:'scale(1.14) rotate(-3deg)',opacity:.35},{transform:'scale(1) rotate(0)',opacity:1}],{duration:260,easing:'ease-out'});
 }));
 plain.hidden=false;showMode();render();
 if(wants3d){if(typeof env.requestIdleCallback==='function')env.requestIdleCallback(enable,{timeout:700});else env.setTimeout(enable,160);}
}
if(typeof document!=='undefined')start();
